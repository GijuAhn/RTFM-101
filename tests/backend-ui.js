import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { units } from '../src/catalog.js'
import { expectedLevels, expectedTotal } from '../tools/expected.js'
const dir = resolve(process.argv[2] || 'dist')
const channel = process.env.BROWSER || 'chrome'
const browser = await chromium.launch({ channel })
const url = pathToFileURL(resolve(dir, 'index.html')).href
const external = [],
  failures = [],
  resumed = []
const cases = [
  ['S08-2', 1],
  ['D15-3b', 3],
  ['N18-2b', 3],
  ['T25-1b', 1],
  ['N20-2b', 1],
  ['Q34-1b', 4],
  ['Q40-3b', 5],
  ['Q24-3b', 4],
]
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 900 } })
  p.setDefaultTimeout(11000)
  p.on('request', (r) => {
    if (!/^(file|data|blob):/.test(r.url())) external.push(r.url())
  })
  p.on('pageerror', (e) => failures.push(e.message))
  const el = (sel) => p.locator(sel)
  const open = async (id) => {
    await p.goto(url + '#' + id)
    await el('.meta code')
      .filter({ hasText: new RegExp('^' + id + '$') })
      .waitFor()
  }
  const issue = async (line) => {
    await el('#cmd').fill(line)
    await el('#cmd').press('Enter')
    await el('#grade:enabled').waitFor()
    assert.equal(await el('#notice').textContent(), '')
  }
  const grade = async (pass) => {
    await el('#grade').press('Enter')
    await el('#result.' + (pass ? 'pass' : 'fail')).waitFor()
  }
  await p.goto(url + '#home')
  assert.deepEqual(await el('.course h2').allTextContents(), [
    'terminal-101',
    'git-101',
    'ssh-101',
    'docker-101',
    'network-101',
    'sql-101',
  ])
  await p.screenshot({ path: '.qa/backend-home.png', fullPage: true })
  await p.goto(url + '#options')
  for (const [code, n] of Object.entries(expectedLevels)) {
    const topic = ['terminal', 'git', 'ssh', 'docker', 'network', 'sql'][
      Object.keys(expectedLevels).indexOf(code)
    ]
    await el('#find-option').fill(topic + '-101')
    assert.equal(await el('.option-row').count(), n * 9)
    assert.ok((await el('.option-row span code').allTextContents()).every((x) => x.startsWith(code)))
  }
  await el('#find-option').fill('Oracle')
  assert.equal(await el('.option-row').count(), expectedLevels.Q * 9)
  for (const [id, n] of cases) {
    await open(id)
    for (const line of units[id].solution.slice(0, n)) await issue(line)
    await grade(false)
    await el('#hint').click()
    await el('#cmd').fill(units[id].solution[n])
  }
  await p.reload()
  for (const [id, n] of cases) {
    await open(id)
    assert.equal(await el('#cmd').inputValue(), units[id].solution[n])
    assert.equal(await el('#hints aside').count(), 1)
    await el('#cmd').press('Enter')
    await el('#grade:enabled').waitFor()
    for (const line of units[id].solution.slice(n + 1)) await issue(line)
    await grade(true)
    await p.reload()
    await el('#result.pass').waitFor()
    resumed.push(id)
  }
  assert.equal(await el('.sql-grid tbody tr').count(), 3)
  assert.deepEqual(await el('.sql-grid tbody td').allTextContents(), ['1', '450', '2', '350', '3', '100'])
  await el('.brand').click()
  assert.equal(await el('.total strong').innerText(), cases.length + ' / ' + expectedTotal)
  await open('Q01-1')
  await issue("SELECT '<b>lab</b>' AS sample, NULL AS missing FROM dual")
  assert.equal(await el('.sql-grid td b').count(), 0)
  assert.equal(await el('.sql-grid tbody td').first().innerText(), '<b>lab</b>')
  await issue('SELECT id, name, city, active, email\nFROM users ORDER BY id')
  await grade(true)
  await p.setViewportSize({ width: 375, height: 800 })
  for (const id of ['Q01-1', ...resumed, 'D20-3b', 'N18-3b']) {
    await open(id)
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      id + ' narrow screen',
    )
  }
  assert.deepEqual(external, [])
  assert.deepEqual(failures, [])
  const data = {
    channel,
    version: browser.version(),
    resumed,
    external,
    failures,
    artifact: createHash('sha256')
      .update(readFileSync(resolve(dir, 'app.js')))
      .digest('hex'),
    scope: [
      'six topic searches',
      'eight interrupted tasks including draft and hint',
      'SFTP, detached Compose volume, partial proxy recovery, test file, lost response, read-only snapshot, transfer and row lock contention',
      'alternate SQL, schema and HTML as text',
      '375px document width',
    ],
  }
  writeFileSync('verification/' + channel + '-backend.json', JSON.stringify(data, null, 2) + '\n')
  console.log('PASS', channel, resumed, 'search, resume, SQL results and mobile')
} finally {
  await browser.close()
}
