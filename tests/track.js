import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { catalog, units } from '../src/catalog.js'
import { expectedLevels, expectedTotal } from '../tools/expected.js'
const data = catalog(readFileSync('PROJECT_PROMPT.md', 'utf8'))
const code = process.argv[2]
const dir = process.argv[3] || 'dist'
assert.ok(expectedLevels[code])
const track = data.list.filter((x) => x.id[0] === code)
assert.equal(track.length, expectedLevels[code] * 9)
// T01–22 use the keyboard, session forms and editor in tools/browser.js.
const first = code === 'T' ? 23 : 1
const tasks = track.filter((t) => Number(t.level.slice(1)) >= first)
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
const errors = []
const ids = []
const url = pathToFileURL(resolve(dir, 'index.html')).href
try {
  const p = await browser.newPage({ viewport: { width: 1380, height: 940 } })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (!/^(file:|blob:|data:)/.test(r.url())) errors.push(r.url())
  })
  const el = (q) => p.locator(q)
  p.setDefaultTimeout(9000)
  await p.goto(url + '#home')
  await el('.course.' + code + ' .primary').click()
  await el('#cmd').waitFor()
  await el('#hint').click()
  await el('#cmd').fill('draft')
  await p.reload()
  assert.equal(await el('#cmd').inputValue(), 'draft')
  assert.equal(await el('#hints aside').count(), 1)
  await el('#reset').click()
  for (const task of tasks) {
    const { id, difficulty } = task
    const u = units[id]
    // Exercise only public controls. No worker, storage or application state access.
    const issue = await p.evaluate(
      async ({ id, difficulty, wrong, solution }) => {
        const $ = (q) => document.querySelector(q)
        const until = (test) =>
          new Promise((ok, fail) => {
            if (test()) return ok()
            const observer = new MutationObserver(() => {
              if (test()) {
                observer.disconnect()
                clearTimeout(timer)
                ok()
              }
            })
            const timer = setTimeout(() => {
              observer.disconnect()
              fail(Error('UI timeout ' + $('#notice').textContent))
            }, 6000)
            observer.observe(document.body, { subtree: true, childList: true, attributes: true })
          })
        const grade = async (pass) => {
          $('#grade').click()
          await until(() => !$('#grade').disabled && $('#result'))
          if (!!$('#result.pass') !== pass)
            throw Error($('#result').innerText + ' ' + $('#scroll').innerText.slice(-300))
        }
        const run = async (actions) => {
          for (const a of actions) {
            if (typeof a !== 'string') throw Error('unhandled action')
            $('#cmd').value = a
            $('#cmd').dispatchEvent(new Event('input', { bubbles: true }))
            $('#run').click()
            await until(() => !$('#grade').disabled)
            if ($('#notice').textContent) throw Error($('#notice').textContent)
          }
        }
        try {
          location.hash = id
          await until(() => $('.meta code')?.textContent === id)
          if ($('.crumb .badge').textContent !== '[' + difficulty + ']') throw Error('badge')
          await grade(false)
          await run(wrong)
          await grade(false)
          $('#reset').click()
          await run(solution)
          await grade(true)
          return ''
        } catch (e) {
          return e.message
        }
      },
      { id, difficulty, wrong: u.wrong, solution: u.solution },
    )
    assert.equal(issue, '', id + ' ' + issue)
    ids.push(id)
    if (id.endsWith('-3b')) {
      await p.reload()
      await el('#result.pass').waitFor()
      assert.equal(await el('.meta code').innerText(), id)
      assert.match(await el('.crumb small').innerText(), /기준 3\/3 · 변형 3\/3 · 응용 3\/3/)
      if (task.next)
        assert.equal(
          await el('#result .badge').textContent(),
          '[' + data.difficulty[task.next.split('-')[0]] + ']',
        )
      if (ids.length === 9 || ids.length === tasks.length) {
        mkdirSync('.qa', { recursive: true })
        await p.screenshot({ path: '.qa/' + id + '.png', fullPage: true })
      }
      if (ids.length % 36 === 0) console.log('PASS', code, ids.length)
    }
  }
  await el('.brand').click()
  await el('.tracks').waitFor()
  await p.reload()
  assert.equal(await el('.total strong').innerText(), ids.length + ' / ' + expectedTotal)
  assert.equal(
    await el('.course.' + code + ' .inside code').innerText(),
    tasks.length + ' / ' + track.length + ' 완료',
  )
  await el('.course.' + code + ' .btn')
    .last()
    .click()
  for (const grade of Object.keys(data.grades)) {
    await el('#grade-filter').selectOption(grade)
    await el('.sheet .badge[data-grade="' + grade + '"]').waitFor()
    assert.equal(
      await el('.levels a:visible').count(),
      track.filter((x) => x.difficulty === grade).length / 9,
    )
  }
  await p.setViewportSize({ width: 375, height: 750 })
  await el('.sheet a').first().click()
  await el('#cmd').waitFor()
  await el('#collapse').click()
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile overflow')
  assert.deepEqual(errors, [])
  const record = {
    code,
    first,
    version: browser.version(),
    artifact: createHash('sha256')
      .update(readFileSync(resolve(dir, 'app.js')))
      .digest('hex'),
    total: expectedTotal,
    initialRejected: ids.length,
    wrongRejected: ids.length,
    passed: ids.length,
    levelReloads: ids.length / 9,
    errors,
    ids,
  }
  writeFileSync(
    'verification/' + (dir === 'dist' ? 'stage-' : 'offline-') + code + '.json',
    JSON.stringify(record, null, 2) + '\n',
  )
  console.log(
    'PASS ' + code + ' ' + ids.length + ' UI, wrong, reset, reloaded, grade selection and phone width',
  )
} finally {
  await browser.close()
}
