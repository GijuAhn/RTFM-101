import { units, order, catalog } from '../src/catalog.js'
import { levelOf, baseOf } from '../src/levels.js'
import { input } from '../src/runtime.js'
import { copy, same } from '../src/model.js'
import { showAction } from '../src/course.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const data = catalog(fs.readFileSync('PROJECT_PROMPT.md', 'utf8'))
import { expectedLevels, expectedTotal, maxLevel } from './expected.js'
const max = Number(process.argv[2] || maxLevel)
assert.ok(Number.isInteger(max) && max > 0 && max <= maxLevel)
for (const [code, n] of Object.entries(expectedLevels)) assert.equal(data.topics[code].level.length, n)
const allIds = Object.keys(expectedLevels).flatMap((c) =>
  Array.from({ length: expectedLevels[c] }, (_, i) => c + String(i + 1).padStart(2, '0')).flatMap((l) =>
    order.map((k) => l + '-' + k),
  ),
)
const ids = allIds.filter((id) => Number(levelOf(id).slice(1)) <= max)
assert.deepEqual(order, ['1', '1a', '2', '2a', '3', '3a', '1b', '2b', '3b'])
assert.equal(
  new Set(ids).size,
  Object.values(expectedLevels).reduce((n, v) => n + 9 * Math.min(v, max), 0),
)
assert.deepEqual(Object.keys(data.grades), ['기초', '초급', '중급', '고급'])
assert.deepEqual(Object.keys(data.difficulty).sort(), Object.keys(data.levels).sort())
assert.equal(
  data.list.filter((x) =>
    x.level.startsWith('T')
      ? Number(x.level.slice(1)) <= 14
      : x.level.startsWith('G') && Number(x.level.slice(1)) <= 11,
  ).length,
  225,
)
for (const id of allIds) {
  const x = data.list.find((t) => t.id === id)
  assert.ok(
    x?.keywords?.trim() && data.grades[x.difficulty] && x.difficulty === data.difficulty[x.level],
    id + ' keywords/difficulty',
  )
  assert.ok(data.topics[id[0]].level[Number(x.level.slice(1)) - 1])
}
const results = []
assert.equal(Object.keys(data.titles).length, expectedTotal)
assert.equal(data.list.filter((x) => x.flags).length, expectedTotal - 180)
assert.equal(data.list.filter((x) => +x.level.slice(1) <= 10 && !x.flags).length, 180)
assert.deepEqual(Object.keys(data.levels).sort(), [...new Set(allIds.map((id) => levelOf(id)))].sort())
assert.deepEqual(
  data.list.filter((x) => +x.level.slice(1) <= max).map((x) => x.id),
  ids,
)
assert.equal(Object.keys(units).length, expectedTotal)
async function run(u, s, path, pass, mode) {
  const log = []
  for (const action of path) {
    const r = await input(s, action)
    if (r?.exitCode) log.push([showAction(action), r.stderr])
  }
  const before = copy(s),
    rows = await u.test(s)
  assert.ok(same(s, before), 'grade mutated state')
  assert.ok(rows.some((x) => x.keep) && rows.some((x) => !x.keep), 'missing preservation or goal')
  assert.equal(
    rows.every((x) => x.pass),
    pass,
    JSON.stringify({
      mode,
      log,
      failed: rows.filter((x) => !x.pass),
      last: s.tabs[s.active].screen.slice(-4),
    }),
  )
  return rows.filter((x) => !x.pass).map((x) => x.label)
}
for (const id of ids) {
  const u = units[id],
    i = data.list.findIndex((d) => d.id === id),
    d = data.list[i]
  try {
    const next = allIds[allIds.indexOf(id) + 1]
    assert.equal(d.next, next?.[0] === id[0] ? next : null)
    for (const field of [d.title, d.goal, d.setup, d.prior, d.newSkill, d.explain, ...d.hints])
      assert.ok(field?.trim(), id + ' missing content')
    if (d.flags || +d.level.slice(1) > 10)
      assert.ok(u.options.title && d.flags?.trim() && !same(u.wrong, u.solution))
    assert.ok(u.wrong.length && u.solution.length && d.hints.length === 3)
    if (baseOf(id) !== id) {
      const b = units[baseOf(id)]
      assert.notEqual(b.goal, d.goal)
      assert.notEqual(b.focus, u.focus)
      assert.notEqual(b.explain, d.explain)
    }
    assert.equal(d.kind, id.endsWith('b') ? '응용' : id.endsWith('a') ? '변형' : '기준')
    const s = u.start(),
      pristine = copy(s)
    await run(u, s, [], false, 'initial')
    const rejected = await run(u, s, u.wrong, false, 'wrong')
    const reset = u.start()
    assert.ok(same(reset, pristine), 'unstable reset')
    await run(u, reset, u.solution, true, 'solution')
    for (const alt of u.options.alts || []) await run(u, u.start(), alt, true, 'alternative')
    for (const bad of u.options.bad || []) await run(u, u.start(), bad, false, 'counterexample')
    const again = u.start()
    assert.ok(same(again, pristine), 'leak')
    await run(u, again, [], false, 'reset')
    await run(u, again, u.solution, true, 'replay')
    results.push({ id, initial: false, wrong: false, rejected, pass: true, reset: false, replay: true })
  } catch (e) {
    console.log('FAIL', id, e.message.slice(0, 1050))
    process.exitCode = 1
  }
}
console.log('PASS', results.length, '/', ids.length, 'initial, wrong, solution, reset, replay')
if (!process.exitCode) {
  fs.mkdirSync('verification', { recursive: true })
  fs.writeFileSync('verification/lv1-' + max + '.json', JSON.stringify(results, null, 2) + '\n')
}
