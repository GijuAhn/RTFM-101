import { units } from '../src/catalog.js'
import { input } from '../src/runtime.js'
import { lab, same, copy } from '../src/model.js'
import assert from 'node:assert/strict'
import { aggregate } from '../src/terminal-start.js'
const exec = async (s, line) => await input(s, line)
async function replay(id, actions, pass) {
  const task = units[id],
    s = task.start()
  for (const a of actions) await input(s, a)
  const before = copy(s),
    rows = await task.test(s)
  assert.equal(
    rows.every((r) => r.pass),
    pass,
    id + ' ' + JSON.stringify(rows.filter((r) => !r.pass)),
  )
  assert.ok(same(before, s))
}
const s = lab({ x: 'normal\n' })
await exec(s, 'value="hello world"; mkdir demo; cd demo; false')
assert.equal((await exec(s, 'echo "$? $value $PWD"')).stdout, '1 hello world /lab/demo\n')
assert.equal((await exec(s, 'cat ../x missing >normal 2>errors')).exitCode, 1)
assert.equal(s.hosts.local.files['/lab/demo/normal'], 'normal\n')
assert.match(s.hosts.local.files['/lab/demo/errors'], /No such/)
assert.ok((await exec(s, 'unknown_tool')).exitCode)
assert.ok((await exec(s, 'while true; do echo test; done')).exitCode)
assert.ok((await exec(s, 'pwd')).stdout.includes('demo'))
for (const id of ['T03-3', 'T03-3a']) {
  const task = units[id]
  const runs = [task.solution, ...(task.options.alts || [])]
  for (const actions of runs) {
    const alt = lab({
      'app.log': '11 ERROR Z\n10 ERROR A\n09 WARN X\n08 ERROR Z\n07 ERROR B\n06 ERROR Z\n',
    })
    for (const a of actions) await input(alt, a)
    const normalized = alt.hosts.local.files['/lab/report.txt']
      .trim()
      .split('\n')
      .map((l) => l.trim().replace(/\s+/g, ' '))
      .join('|')
    assert.equal(
      normalized,
      aggregate({ 'app.log': alt.hosts.local.files['/lab/app.log'] }, id.slice(4)).replaceAll('\n', '|'),
    )
    assert.equal(normalized, id === 'T03-3' ? '1 A|1 B|3 Z' : '3 Z|1 A|1 B')
  }
}
await replay('G02-3', ['git add .', 'git reset HEAD notes.txt'], true)
await replay('G02-3', ['git add .', 'git restore --staged notes.txt', 'git restore notes.txt'], false)
await replay('G02-3a', ['git add .', 'git reset', 'git add README.md'], false)
await replay('G02-3b', ['git add -p README.md', 'n', 'y'], false)
await replay('T05-3', [...units['T05-3'].wrong, ...units['T05-3'].solution], false)
await replay('G06-3', ['git merge --abort', 'git merge side', ...units['G06-3'].solution], true)
await replay(
  'G07-3b',
  ['git cherry-pick ca10002', 'git cherry-pick --abort', ...units['G07-3b'].solution],
  true,
)
await replay('G09-2b', ['git worktree add /tmp/wrong maint'], false)
await replay(
  'G10-3b',
  units['G10-3b'].solution.filter((x) => x !== 'git stash pop'),
  false,
)
await replay('T10-3b', units['T10-3b'].solution.slice(0, -1), false)
console.log(
  'PASS alternate data, environment, pipelines, rejection, partial index, host and incident regressions',
)
