import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { input } from '../src/runtime.js'
import { lab, host, tab } from '../src/model.js'
import { sample, record } from '../src/git.js'
// Only fixed comparison fixtures go to native tools. No lab input crosses this boundary.
const cwd = mkdtempSync(join(tmpdir(), 'rtfm-native-'))
const windows = process.platform === 'win32'
const binary = (n) => (windows ? 'C:/Program Files/Git/usr/bin/' + n + '.exe' : n)
const opts = { cwd, encoding: 'utf8' }
const real = (n, ...args) => execFileSync(n, args, opts).replaceAll('\r', '')
writeFileSync(join(cwd, 'demo'), 'old\n')
real(binary('vim'), '-Nu', 'NONE', '-n', '-i', 'NONE', '-es', 'demo', '-c', 'normal! ccnew', '-c', 'wq')
assert.equal(readFileSync(join(cwd, 'demo'), 'utf8').trim(), 'new')
const native = real(
  binary('bash'),
  '--noprofile',
  '--norc',
  '-c',
  'PATH=/usr/bin:/bin; cat demo | tr a-z A-Z',
)
const s = lab({ demo: 'old\n' })
await input(s, 'vim demo')
await input(s, { type: 'keys', keys: [...'ccnew', 'Escape', ...':wq', 'Enter'] })
assert.equal((await input(s, 'cat demo | tr a-z A-Z')).stdout, native)
s.hosts.A = host({}, ['dir'])
s.hosts.B = host()
for (const name of ['A', 'A', 'B']) {
  await input(s, { type: 'profile', key: name, name, port: 22 })
  await input(s, { type: 'connect', key: name })
  if (s.active === 1) await input(s, 'cd dir; echo ping > /lab/shared')
  if (s.active === 2) assert.equal((await input(s, 'cat shared')).stdout, 'ping\n')
  if (s.active === 3) assert.notEqual((await input(s, 'cat shared')).exitCode, 0)
}
assert.equal(s.tabs[1].cwd, '/lab/dir')
assert.equal(s.tabs[2].cwd, '/lab')
for (const name of ['base', 'ours', 'other']) writeFileSync(join(cwd, name), name + '\n')
const conflict = spawnSync(
  'git',
  ['merge-file', '-p', '-L', 'HEAD', '-L', 'base', '-L', 'side', 'ours', 'base', 'other'],
  opts,
)
assert.equal(conflict.status, 1)
const u = sample({ x: 'base\n' }),
  g = u.git,
  origin = g.refs.main
for (const [branch, x] of [
  ['main', 'ours\n'],
  ['side', 'other\n'],
])
  g.refs[branch] = record(g, { x }, branch, [origin])
u.hosts.local.files['/lab/x'] = g.trees['/lab'].index.x = 'ours\n'
await input(u, 'echo keep > local')
assert.equal((await input(u, 'git merge side')).exitCode, 1)
assert.equal(u.hosts.local.files['/lab/x'], conflict.stdout.replaceAll('\r', ''))
assert.equal((await input(u, 'git merge --abort')).exitCode, 0)
assert.equal((await input(u, 'cat x local')).stdout, 'ours\nkeep\n')
for (const c of [
  'cat /lab/PROJECT_PROMPT.md',
  'cat .git/config',
  'curl https://example.invalid',
  'node -v',
  'while true; do :; done',
])
  assert.notEqual((await input(s, c)).exitCode, 0, c)
assert.ok(
  tab(s)
    .screen.map((x) => x.text)
    .join('').length <= 25000,
)
assert.equal((await input(s, 'pwd')).stdout, '/lab\n')
console.log(
  'PASS native Bash/Vim, git merge-file, shared volume, tab isolation, abort, resource limits & recovery',
)
