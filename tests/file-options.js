import { input } from '../src/runtime.js'
import { lab, machine, tab } from '../src/model.js'
import assert from 'node:assert/strict'
const setup = () =>
  lab(
    { 'src/bin/run': 'go\n', 'src/file': 'x\n', 'src/.env': 'hidden\n', old: 'keep\n' },
    ['src/empty'],
    {
      src: 0o775,
      'src/bin': 0o750,
      'src/bin/run': 0o771,
      'src/file': 0o664,
      'src/.env': 0o600,
      old: 0o600,
      'src/empty': 0o700,
    },
  )
async function run(s, line) {
  const r = await input(s, line)
  assert.equal(r.exitCode, 0, line + ' ' + r.stderr)
  return r.stdout
}
for (const flags of [
  '-pr',
  '-rp',
  '-p -R',
  '-Rpv',
  '-a',
  '--recursive --preserve',
  '-r --preserve=mode,timestamps',
]) {
  const s = setup()
  machine(s).mtimes = {
    '/lab/src': Date.UTC(2022, 2, 2),
    '/lab/src/.env': Date.UTC(2023, 5, 6),
    '/lab/src/empty': Date.UTC(2024, 0, 1),
  }
  await run(s, 'cp ' + flags + ' src dest')
  for (const name of ['', '/bin', '/bin/run', '/file', '/.env', '/empty']) {
    const stats = (await run(s, 'stat -c "%a %Y" src' + name + ' dest' + name)).trim().split('\n')
    assert.equal(stats.length, 2)
    assert.equal(stats[0], stats[1], flags + ' ' + name)
    assert.equal(machine(s).files['/lab/src' + name], machine(s).files['/lab/dest' + name])
  }
  assert.match(await run(s, 'ls -la dest'), /-rw-------.*\.env/)
  assert.match(await run(s, 'ls -lR dest'), /-rwxrwx--x.*run/)
}
const s = setup()
await run(s, 'cp -r src plain')
assert.equal(await run(s, 'stat -c %a plain plain/file plain/bin/run'), '755\n644\n751\n')
await run(s, 'cp src/file old')
assert.equal(await run(s, 'stat -c %a old'), '600\n')
await run(s, 'cp -p src/file old')
assert.equal(await run(s, 'stat -c %a old'), '664\n')
await run(s, 'cp -n src/.env old')
assert.equal(await run(s, 'cat old'), 'x\n')
await run(s, 'echo recent > old')
await run(s, 'cp -pu src/file old')
assert.equal(await run(s, 'cat old'), 'recent\n')
await run(s, 'cp -pu old src/file')
assert.equal(await run(s, 'cat src/file'), 'recent\n')
await run(s, 'mkdir -p staging/conf')
await run(s, 'echo keep > staging/file')
await run(s, 'cp -prn src/. staging/')
assert.equal(await run(s, 'cat staging/file staging/.env'), 'keep\nhidden\n')
assert.equal(await run(s, 'stat -c %a staging staging/empty'), '775\n700\n')
await run(s, 'chmod -R u=rwX,g=rX,o= src')
assert.equal(
  await run(s, 'stat -c %a src src/file src/bin/run src/.env src/empty'),
  '750\n640\n750\n640\n750\n',
)
await run(s, 'chmod --reference=src/bin/run old')
await run(s, 'chmod g-w,o+r old')
await run(s, 'echo changed > old')
assert.equal(await run(s, 'stat -c %a old'), '754\n')
await run(s, 'umask 027')
await run(s, 'mkdir -pm 700 next/inner')
await run(s, 'touch next/empty')
await run(s, 'echo demo > next/data')
assert.equal(await run(s, 'stat -c %a next next/inner next/empty next/data'), '750\n700\n640\n640\n')
assert.equal(tab(s).mask, 0o027)
await run(s, "sed -i.bak 's/demo/test/g' next/data")
assert.equal(await run(s, 'cat next/data.bak next/data'), 'demo\ntest\n')
for (const line of [
  'cp src dest',
  'cp -x src/file z',
  'cp -pr src src/loop',
  'cp src/file src/file',
  'chmod 999 src',
  'chmod -R bad src',
  'umask 878',
  'mkdir -m invalid tmp',
]) {
  assert.notEqual((await input(s, line)).exitCode, 0, line)
}
assert.equal(await run(s, 'stat -c %a src'), '750\n')
await run(s, 'chmod 000 src/file')
assert.notEqual((await input(s, 'cp -p src/file denied')).exitCode, 0)
assert.equal(machine(s).files['/lab/denied'], undefined)
console.log(
  'PASS cp modes, timestamps, recursive trees, hidden/empty entries, chmod X, umask, mkdir, sed backup, errors',
)
