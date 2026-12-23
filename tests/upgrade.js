import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.js'
import { expectedTotal } from '../tools/expected.js'

const old = resolve(process.argv[2] || '.qa/reopen-225')
const artifact = (dir) =>
  createHash('sha256')
    .update(readFileSync(resolve(dir, 'app.js')))
    .digest('hex')
const before = artifact(old)
const base = [180, 225, 324, 1026].find(
  (n) =>
    JSON.parse(readFileSync('verification/base-' + n + '/chrome-all.json', 'utf8')).artifact === before,
)
assert.ok(base, 'Unrecognized source version')
const { server, url } = await serve()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(8500)
  const el = (q) => page.locator(q)
  const enter = async (line) => {
    await el('#cmd').fill(line)
    await el('#cmd').press('Enter')
    await el('#grade:enabled').waitFor()
  }
  const solve = async (line) => {
    await enter(line)
    await el('#grade').click()
    await el('#result.pass').waitFor()
  }
  // Serve the previous release once at the same origin. All saved progress comes from UI actions.
  const previous = async (route) => {
    const file = new URL(route.request().url()).pathname.slice(1) || 'index.html'
    if (!['index.html', 'style.css', 'app.js'].includes(file)) return route.continue()
    return route.fulfill({ path: resolve(old, file) })
  }
  await page.route(url + '/**', previous)
  await page.goto(url + '/#home')
  assert.equal(await el('.total strong').innerText(), '0 / ' + base)
  await el('.course.T .primary').click()
  await solve('pwd')
  await page.goto(url + '/#G01-1')
  await el('.meta code').filter({ hasText: 'G01-1' }).waitFor()
  await solve('git init')
  const visit = async (id) => {
    await page.goto(url + '/#' + id)
    await el('.meta code').filter({ hasText: id }).waitFor()
  }
  if (base === 1026) {
    await visit('Q01-1')
    await solve('SELECT * FROM users')
    await visit('Q02-1')
    await el('#cmd').fill('select id from users limit 1')
    await el('#hint').click()
  }
  await page.goto(url + '/#T02-1')
  await el('.meta code').filter({ hasText: 'T02-1' }).waitFor()
  await enter('echo prior > saved')
  await el('#cmd').fill('cat saved')
  await el('#hint').click()
  await page.unroute(url + '/**', previous)
  await page.goto(url + '/')
  assert.equal(await el('.meta code').innerText(), 'T02-1')
  assert.equal(await el('#cmd').inputValue(), 'cat saved')
  assert.equal(await el('#hints aside').count(), 1)
  await enter('cat saved')
  assert.equal(await el('#scroll pre').last().innerText(), 'prior')
  await el('.brand').click()
  assert.equal(await el('.total strong').innerText(), '2 / ' + expectedTotal)
  for (const topic of ['T', 'G'])
    assert.match(await el('.course.' + topic + ' .inside code').innerText(), /^1 \//)
  await el('nav a[href="#options"]').click()
  await el('.option-row[href="#T15-1a"]').click()
  await solve('unlink current')
  await page.reload()
  await el('#result.pass').waitFor()
  await el('.brand').click()
  assert.equal(await el('.total strong').innerText(), '3 / ' + expectedTotal)
  const results = [
    base + ' → ' + expectedTotal + ' at same origin',
    'restored T01-1 and G01-1 completion',
    'restored T02-1 file, draft, hint and last exercise',
    'added T15-1a and reloaded',
  ]
  if (base === 1026) {
    assert.match(await el('.course.Q').innerText(), /이전 SQLite 완료 1개/)
    await visit('Q02-1')
    assert.equal(await el('#cmd').inputValue(), '')
    assert.equal(await el('#hints aside').count(), 0)
    await visit('Q01-1')
    assert.equal(await el('#result.pass').count(), 0)
    await solve('SELECT * FROM users ORDER BY id')
    await el('.brand').click()
    assert.equal(await el('.total strong').innerText(), '4 / ' + expectedTotal)
    await page.route(url + '/**', previous)
    await page.reload()
    await visit('Q01-1')
    await el('#result.pass').waitFor()
    await visit('Q02-1')
    assert.equal(await el('#cmd').inputValue(), 'select id from users limit 1')
    assert.equal(await el('#hints aside').count(), 1)
    results.push('old SQL completion, draft and hint preserved separately, Oracle completion verified')
  }
  writeFileSync(
    'verification/upgrade-' + base + '.json',
    JSON.stringify({ version: browser.version(), before, artifact: artifact('dist'), results }, null, 2) +
      '\n',
  )
  console.log('PASS', results.join(', '))
} finally {
  await browser.close()
  server.close()
}
