import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { units } from '../src/catalog.js'
import { expectedTotal, expectedLevels } from '../tools/expected.js'

const dir = resolve(process.argv[2] || '.qa/reopen-' + expectedTotal)
const url = pathToFileURL(resolve(dir, 'index.html')).href
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const manifest = JSON.parse(readFileSync('verification/package-' + expectedTotal + '.json', 'utf8'))
for (const entry of manifest.entries)
  assert.equal(hash(resolve(dir, entry.name)), entry.sha256.toLowerCase())
const browser = await chromium.launch({ channel: 'chrome' })
const records = [],
  issues = []
try {
  const p = await browser.newPage({ viewport: { width: 1400, height: 980 } })
  p.setDefaultTimeout(15000)
  p.on('pageerror', (e) => issues.push(e.message))
  p.on('request', (r) => {
    if (!/^(file:|blob:|data:)/.test(r.url())) issues.push(r.url())
  })
  const el = (q) => p.locator(q)
  const show = async (name, fullPage = false) => {
    const path = 'verification/' + name + '.png'
    await p.evaluate(() => document.fonts.ready.then(() => true))
    await p.screenshot({ path, fullPage })
    records.push({ name, hash: hash(path), page: new URL(p.url()).hash })
  }
  await p.goto(url + '#home')
  assert.equal(await el('.course').count(), 6)
  assert.equal(await el('.total strong').innerText(), '0 / ' + expectedTotal)
  await show('backend-home', true)
  await p.goto(url + '#T15')
  await el('.sheet a').first().waitFor()
  assert.equal(await el('.levels a').count(), expectedLevels.T)
  await show('level-badges')
  await p.goto(url + '#options')
  await el('#find-option').fill('cp -pr')
  assert.equal(await el('.option-row').count(), 4)
  await show('option-badges')
  const samples = [
    ['Q15-2', 'sql-window'],
    ['Q36-3b', 'oracle-ledger'],
    ['T25-1b', 'program-tests'],
    ['N20-2a', 'network-retry'],
  ]
  for (const [id, name] of samples) {
    await p.goto(url + '#' + id)
    await el('.meta code').filter({ hasText: id }).waitFor()
    // Independent query with readable column labels for the reconciliation example.
    const lines =
      id === 'Q36-3b'
        ? [
            `SELECT COALESCE(l.ref,i.ref) AS ref,
       l.amount AS ledger_amount, i.amount AS incoming_amount
FROM (SELECT ref,amount FROM ledger WHERE side='D') l
FULL OUTER JOIN (SELECT ref,amount FROM incoming WHERE batch_id=1) i
  ON l.ref=i.ref
WHERE l.amount<>i.amount OR l.ref IS NULL OR i.ref IS NULL
ORDER BY 1`,
          ]
        : units[id].solution
    for (const line of lines) {
      await el('#cmd').fill(line)
      await el('#cmd').press('Enter')
      await el('#grade:enabled').waitFor()
    }
    await el('#grade').click()
    await el('#result.pass').waitFor()
    if (id === 'Q36-3b')
      assert.deepEqual(await el('.sql-grid tbody td').allTextContents(), [
        'R2',
        '50',
        '55',
        'R3',
        '40',
        'NULL',
        'R5',
        'NULL',
        '90',
      ])
    await show(name, true)
  }
  assert.deepEqual(issues, [])
  writeFileSync(
    'verification/screens.json',
    JSON.stringify({ version: browser.version(), archive: manifest.sha256, records, issues }, null, 2) +
      '\n',
  )
  console.log('PASS', records.length, 'release views and reconciliation values from ZIP')
} finally {
  await browser.close()
}
