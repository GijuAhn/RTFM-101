import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { catalog } from '../src/catalog.js'
import { expectedTotal, maxLevel, expectedLevels } from './expected.js'

const read = (file) => readFileSync(file, 'utf8')
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const get = (file) => JSON.parse(read('verification/' + file + '.json'))
const data = catalog(read('PROJECT_PROMPT.md'))
const ids = data.list.map((x) => x.id).sort()
const app = hash('dist/app.js')
const manifest = get('package-' + expectedTotal)
assert.equal(ids.length, expectedTotal)
assert.equal(manifest.archive, 'dist/RTFM-101-' + expectedTotal + '.zip')
assert.equal(hash(manifest.archive), manifest.sha256.toLowerCase())
assert.equal(new Set(manifest.entries.map((x) => x.name)).size, 8)
for (const e of manifest.entries) assert.equal(hash('dist/' + e.name), e.sha256.toLowerCase(), e.name)
const chrome = get('chrome-all')
assert.equal(chrome.artifact, app)
assert.deepEqual(chrome.ids.slice().sort(), ids)
assert.equal(chrome.passed, expectedTotal)
assert.equal(chrome.initialRejected, expectedTotal)
assert.equal(chrome.reloaded, expectedTotal)
assert.equal(chrome.wrong, true)
for (const browser of ['chrome', 'msedge']) {
  const result = get(browser + '-edge')
  assert.equal(result.artifact, app, browser)
  assert.equal(result.results.length, 12)
  assert.deepEqual(result.results, get('chrome-edge').results)
}
for (const old of [180, 225, 324, 1026]) {
  const result = get('upgrade-' + old)
  assert.equal(result.artifact, app)
  assert.equal(result.before, get('base-' + old + '/chrome-all').artifact)
  assert.equal(result.results.length, old === 1026 ? 5 : 4)
}
// Record the actual order of the original builds and the later Oracle revision.
const engine = get('lv1-' + maxLevel)
const stages = {
  S: { T: 22, G: 14, S: 16 },
  D: { T: 22, G: 14, S: 16, D: 20 },
  Q: { T: 22, G: 14, S: 16, D: 20, N: 18, Q: 40 },
  T: { T: 28, G: 14, S: 16, D: 20, N: 18, Q: 40 },
  N: expectedLevels,
}
for (const [code, levels] of Object.entries(stages)) {
  const first = code === 'T' ? 23 : 1
  const n = expectedLevels[code] - first + 1
  const count = Object.values(levels).reduce((s, k) => s + k * 9, 0)
  const saved = get('checkpoint-' + code)
  const actual = get('offline-' + code)
  const tasks = data.list.filter((x) => x.id[0] === code && +x.level.slice(1) >= first)
  assert.equal(saved.code, code)
  assert.deepEqual(saved.levels, levels)
  assert.equal(saved.engineTotal, count)
  assert.equal(saved.browser.total, count)
  assert.equal(actual.total, expectedTotal)
  assert.equal(actual.artifact, app)
  for (const record of [saved.browser, actual]) {
    assert.deepEqual(
      record.ids,
      tasks.map((t) => t.id),
    )
    assert.equal(record.code, code)
    assert.equal(record.passed, n * 9)
    assert.equal(record.initialRejected, n * 9)
    assert.equal(record.wrongRejected, n * 9)
    assert.equal(record.levelReloads, n)
    assert.deepEqual(record.errors, [])
  }
  assert.deepEqual(
    saved.exercises,
    tasks.map((t) => ({
      ...engine.find((e) => e.id === t.id),
      title: t.title,
      grade: t.difficulty,
      kind: t.kind,
    })),
    code + ' curriculum changed since stage',
  )
}
for (const browser of ['chrome', 'msedge']) {
  const record = get(browser + '-backend')
  assert.equal(record.artifact, app)
  assert.deepEqual(record.external, [])
  assert.deepEqual(record.failures, [])
  assert.deepEqual(record.resumed, [
    'S08-2',
    'D15-3b',
    'N18-2b',
    'T25-1b',
    'N20-2b',
    'Q34-1b',
    'Q40-3b',
    'Q24-3b',
  ])
}
const offline = get('offline-options')
assert.equal(offline.archive, manifest.sha256)
assert.equal(offline.entries, 8)
assert.deepEqual(
  offline.ids.slice().sort(),
  data.list
    .filter((x) => x.flags)
    .map((x) => x.id)
    .sort(),
)
assert.equal(offline.passed, expectedTotal - 180)
assert.deepEqual(offline.externalRequestsOrErrors, [])
assert.deepEqual(
  get('lv1-' + maxLevel)
    .map((x) => x.id)
    .sort(),
  ids,
)
assert.equal(get('oracle').exercises, expectedLevels.Q * 9)
assert.equal(get('oracle').checks.length, 7)
assert.equal(get('base-1026/package-1026').sha256.toLowerCase(), hash('dist/RTFM-101-1026.zip'))
const examples = get('sql-examples')
assert.equal(examples.examples, expectedLevels.Q * 9)
assert.equal(Object.keys(examples.plannedErrors).length, 27)
assert.equal(examples.checkedResults.length, 35)
assert.equal(examples.balancesAndPostings.length, 9)
const screens = get('screens')
assert.equal(screens.archive, manifest.sha256)
assert.equal(screens.records.length, 7)
assert.deepEqual(screens.issues, [])
for (const r of screens.records) assert.equal(hash('verification/' + r.name + '.png'), r.hash)
const report = read('verification/RESULTS.md')
for (const p of ['PROJECT_PROMPT.md', 'dist/app.js', 'dist/index.html', 'dist/style.css'])
  assert.ok(report.includes(p + ' SHA256 ' + hash(p)), p)
assert.deepEqual(Array.from(report.matchAll(/^\| ([A-Z]\d+-\d[ab]?) \|/gm), (m) => m[1]).sort(), ids)
const audit = read('verification/CURRICULUM.md')
for (const [code, level] of Object.entries(data.levels)) {
  const prefix = '[' + data.difficulty[code] + '] '
  assert.ok(report.includes('## ' + prefix + code + ' · ' + level), code)
  assert.ok(
    audit.includes(
      prefix + '[Lv' + Number(code.slice(1)) + ' · ' + level + '](../dist/index.html#' + code + ')',
    ),
    code,
  )
}
console.log(
  'PASS same build, ZIP and 8 assets, ' +
    ids.length +
    ' exercises, ' +
    offline.passed +
    ' offline option exercises, 4 full backend tracks and 54 programming exercises rechecked from ZIP, 4 upgrades, Chrome and Edge, both reports',
)
