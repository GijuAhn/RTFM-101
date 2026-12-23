import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { expectedLevels, expectedTotal, maxLevel } from './expected.js'
import { catalog } from '../src/catalog.js'
const code = process.argv[2]
assert.ok(Object.hasOwn(expectedLevels, code))
const first = code === 'T' ? 23 : 1
const chosen = (x) => x.id.startsWith(code) && Number(x.id.slice(1, 3)) >= first
const get = (name) => JSON.parse(fs.readFileSync('verification/' + name + '.json', 'utf8'))
const ui = get('stage-' + code),
  state = get('lv1-' + maxLevel)
const data = catalog(fs.readFileSync('PROJECT_PROMPT.md', 'utf8'))
const byTrack = state.filter(chosen)
assert.equal(ui.artifact, createHash('sha256').update(fs.readFileSync('dist/app.js')).digest('hex'))
assert.equal(ui.total, expectedTotal)
assert.equal(state.length, expectedTotal)
assert.equal(byTrack.length, (expectedLevels[code] - first + 1) * 9)
assert.deepEqual(
  ui.ids,
  byTrack.map((x) => x.id),
)
assert.equal(ui.passed, ui.ids.length)
assert.equal(ui.initialRejected, ui.ids.length)
assert.equal(ui.wrongRejected, ui.ids.length)
assert.equal(ui.levelReloads, expectedLevels[code] - first + 1)
assert.deepEqual(ui.errors, [])
assert.ok(
  state.every((x) => !x.initial && !x.wrong && x.rejected.length && x.pass && !x.reset && x.replay),
)
const tasks = data.list.filter(chosen)
const stamp = {
  code,
  levels: expectedLevels,
  engineTotal: state.length,
  browser: ui,
  exercises: tasks.map((x, i) => ({ ...byTrack[i], title: x.title, grade: x.difficulty, kind: x.kind })),
}
fs.writeFileSync('verification/checkpoint-' + code + '.json', JSON.stringify(stamp, null, 2) + '\n')
console.log('PASS ' + code + ' ' + tasks.length + ' of ' + expectedTotal + ' verified, ' + ui.artifact)
