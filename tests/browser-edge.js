import { expectedLevels, expectedTotal } from '../tools/expected.js'
import '../src/catalog.js'
import { difficulty, grades } from '../src/levels.js'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.js'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const { server, url } = await serve()
const channel = process.env.BROWSER || 'chrome'
const b = await chromium.launch({ channel })
const results = []
mkdirSync('.qa', { recursive: true })
try {
  const p = await b.newPage()
  const issues = []
  p.on('request', (req) => {
    if (!req.url().startsWith(url) && !req.url().startsWith('blob:') && !req.url().startsWith('file:'))
      issues.push(req.url())
  })
  p.on('pageerror', (e) => issues.push(e.message))
  p.on('dialog', (d) => {
    issues.push(d.message())
    d.dismiss()
  })
  p.setDefaultTimeout(11000)
  const el = (q) => p.locator(q)
  const press = (k) => p.keyboard.press(k)
  const focused = () => p.evaluate(() => document.activeElement.id)
  const enter = async (line) => {
    await el('#cmd').fill(line)
    await press('Enter')
    await el('#grade:enabled').waitFor()
  }
  const open = async (id) => {
    await p.goto(url + '#' + id)
    await el('.meta code')
      .filter({ hasText: new RegExp('^' + id + '$') })
      .waitFor()
  }
  const ok = (name) => {
    console.log('PASS', name)
    results.push(name)
  }
  await p.goto(url)
  assert.deepEqual(
    await el('.course .badge').allTextContents(),
    Object.keys(expectedLevels).map(() => '[기초]'),
  )
  for (const topic of Object.keys(expectedLevels)) {
    await el('.course.' + topic + ' .btn')
      .last()
      .click()
    await el('.levels').waitFor()
    assert.equal(await el('.levels a').count(), expectedLevels[topic])
    for (let i = 1; i <= expectedLevels[topic]; i++) {
      const key = topic + String(i).padStart(2, '0')
      await el('.levels a[href="#' + key + '"]').press('Enter')
      await el('.sheet a[href="#' + key + '-1"]').waitFor()
      assert.equal(await el('.sheet a').count(), 9)
      assert.equal(await el('.levels a.selected .badge').textContent(), '[' + difficulty[key] + ']')
      assert.equal(await el('.sheet .badge').textContent(), '[' + difficulty[key] + ']')
      assert.ok(
        (await el('.sheet h2').textContent()).startsWith('[' + difficulty[key] + '] Lv' + i + ' · '),
      )
      assert.ok(
        (await el('.levels a.selected b').textContent()).startsWith(
          '[' + difficulty[key] + '] Lv' + i + ' · ',
        ),
      )
      if (key === 'T15') await p.screenshot({ path: '.qa/badges.png', fullPage: true })
    }
    await el('.sheet a').last().press('Enter')
    await el('#cmd').waitFor()
    assert.equal(await focused(), 'cmd')
    await press('Tab')
    assert.equal(await focused(), 'run')
    await press('Shift+Tab')
    assert.equal(await focused(), 'cmd')
    await el('.brand').click()
    await el('.tracks').waitFor()
  }
  ok(Object.values(expectedLevels).reduce((a, b) => a + b, 0) + ' level lists, keyboard start and exit')
  for (const topic of Object.keys(expectedLevels)) {
    await p.goto(url + '#' + topic + '01')
    await el('.sheet a[href="#' + topic + '01-1"]').waitFor()
    for (const label of Object.keys(grades)) {
      await el('#grade-filter').selectOption({ label: '[' + label + ']' })
      await el('.sheet .badge[data-grade="' + label + '"]').waitFor()
      const seen = await el('.levels a:not([hidden]) .badge').allTextContents()
      assert.equal(
        seen.length,
        Object.keys(difficulty).filter((k) => k.startsWith(topic) && difficulty[k] === label).length,
      )
      assert.ok(seen.every((x) => x === '[' + label + ']'))
    }
    await el('#grade-filter').selectOption('')
    assert.equal(await el('.levels a:not([hidden])').count(), expectedLevels[topic])
  }
  ok('both track badges, selected level and difficulty filters')
  await el('nav a[href="#options"]').click()
  await el('#find-option').fill('unlink')
  await el('#grade-filter').selectOption('기초')
  assert.equal(await el('.option-row').count(), 0)
  await el('#grade-filter').selectOption('초급')
  await el('.option-row[href="#T15-1a"]').click()
  await el('.meta code').filter({ hasText: 'T15-1a' }).waitFor()
  assert.equal(await el('.crumb .badge').textContent(), '[초급]')
  await enter('readlink current')
  await enter('unlink current')
  await p.reload()
  await enter('cat rollback/app')
  assert.equal(await el('#scroll pre').last().innerText(), 'stable')
  await el('#grade').click()
  await el('#result.pass').waitFor()
  await open('T17-1')
  await enter('tar -czf backup.tgz pkg')
  await p.reload()
  await enter('tar -tzf backup.tgz')
  assert.match(await el('#scroll pre').last().innerText(), /pkg\/.env/)
  await el('#grade').click()
  await el('#result.pass').waitFor()
  await open('T17-2a')
  await enter('gzip -c audit.log > audit.log.gz')
  await p.reload()
  await enter('gzip -dc audit.log.gz | grep ERROR > errors')
  await el('#grade').click()
  await el('#result.pass').waitFor()
  await el('.brand').click()
  assert.equal(await el('.resume .badge').textContent(), '[중급]')
  ok('difficulty plus keyword, unlink survival, tar and gzip reload, resume badge')
  await el('nav a[href="#options"]').click()
  await el('#find-option').waitFor()
  assert.equal(await el('.option-row').count(), expectedTotal)
  await el('#find-option').fill('chmod')
  assert.ok((await el('.option-row').count()) >= 6)
  await el('#find-option').fill('no-such-option')
  assert.equal(await el('.option-row').count(), 0)
  await el('.shortcuts button').filter({ hasText: 'cp -pr' }).click()
  assert.deepEqual(await el('.option-row span code').allTextContents(), [
    'T12-2',
    'T12-2a',
    'T12-2b',
    'T22-2',
  ])
  await p.screenshot({ path: '.qa/option-search.png', fullPage: true })
  await el('.option-row[href="#T12-2"]').press('Enter')
  await enter('cp -r src backup')
  await el('#grade').click()
  await el('#result.fail').waitFor()
  assert.match(await el('#result').innerText(), /755 .*775/)
  await el('#reset').click()
  await enter('cp -pr src backup')
  await el('#grade').click()
  await el('#result.pass').waitFor()
  await p.reload()
  await el('#result.pass').waitFor()
  await enter('stat -c "%a %Y" backup backup/team.txt backup/empty')
  assert.match(
    await el('#scroll pre').last().innerText(),
    /775 1735689600\s+664 1719792000\s+700 1735689600/,
  )
  await el('nav a[href="#options"]').click()
  await el('#find-option').fill('cp -pr')
  assert.match(await el('.option-row[href="#T12-2"]').innerText(), /완료/)
  ok('option search, cp -r rejection, cp -pr pass and tree metadata reload')
  await open('T11-3a')
  await enter('chmod -R g+rx kit')
  await el('#grade').click()
  await el('#result.fail').waitFor()
  assert.match(await el('#result').innerText(), /kit\/info 650/)
  await enter('chmod g-x kit/info kit/.env')
  await el('#grade').click()
  await el('#result.pass').waitFor()
  await el('#again').click()
  await enter('chmod -R g+rX kit')
  await el('#grade').click()
  await el('#result.pass').waitFor()
  await open('T12-3b')
  await enter('umask 027')
  await p.reload()
  await enter('mkdir -p audit/log && touch audit/log/today')
  await el('#grade').click()
  await el('#result.pass').waitFor()
  ok('chmod x vs X, manual repair, umask after reload')
  await open('T01-1')
  await enter('echo stable > saved')
  await enter('cat saved')
  await press('ArrowUp')
  assert.equal(await el('#cmd').inputValue(), 'cat saved')
  await press('End')
  await p.keyboard.type('x')
  await press('Backspace')
  assert.equal(await el('#cmd').inputValue(), 'cat saved')
  await press('ArrowDown')
  await enter('invalid-rtfm-tool')
  assert.match(await el('#scroll').innerText(), /command not found/)
  await enter('cat ../../.git/config')
  assert.match(await el('#scroll').innerText(), /No such file/)
  await enter('curl https://example.invalid')
  assert.match(await el('#scroll').innerText(), /curl: command not found/)
  await enter("echo '<img src=x onerror=alert(1)>' > data; cat data")
  assert.equal(await el('#scroll img').count(), 0)
  assert.match(await el('#scroll').innerText(), /<img src=x/)
  ok('history, editing, unknown commands, virtual paths, offline and inert markup')
  await el('#cmd').fill('sleep 30')
  await press('Enter')
  await el('#stop').waitFor()
  await press('Control+c')
  await el('#grade:enabled').waitFor()
  assert.match(await el('#notice').innerText(), /중단/)
  await enter('cat saved')
  assert.match(await el('#scroll pre').last().innerText(), /stable/)
  await enter('sleep 30')
  assert.ok(
    (await el('#scroll').innerText()).match(/timeout|timed out|limit|cancel|abort|time|deadline/i) ||
      /시간 제한/.test(await el('#notice').innerText()),
  )
  await enter('while true; do echo z; done')
  assert.ok((await el('#scroll').innerText()).length < 26000)
  await enter('yes | head -n 30000')
  assert.ok((await el('#scroll').innerText()).length < 26000)
  await enter('pwd')
  await el('#grade').click()
  await el('.pass').waitFor()
  await el('#cmd').fill('sleep 15')
  await press('Enter')
  await el('#reset').click()
  await el('#grade:enabled').waitFor()
  assert.equal(await el('#scroll pre').count(), 0)
  assert.match(await el('.meta').innerText(), /완료/)
  ok('interrupt, timeout, output cap, retry, reset while executing')
  await enter('echo taskOne > onlyhere')
  await open('T01-1a')
  await enter('cat /lab/onlyhere')
  assert.match(await el('#scroll').innerText(), /No such file/)
  await open('G01-1')
  await enter('cat /lab/onlyhere')
  assert.match(await el('#scroll').innerText(), /No such file/)
  await open('T01-1')
  await enter('cat onlyhere')
  assert.equal(await el('#scroll pre').last().innerText(), 'taskOne')
  ok('task, suffix and topic isolation')
  await open('T04-1')
  await enter('vim app.conf')
  await p.keyboard.type('cccolor=green')
  await p.reload()
  await el('#mode').waitFor()
  assert.match(await el('#mode').innerText(), /INSERT/)
  await press('Escape')
  await p.keyboard.type(':wq')
  await press('Enter')
  await el('textarea#cmd').waitFor()
  await enter('cat app.conf')
  assert.equal(await el('#scroll pre').last().innerText(), 'color=green')
  ok('Vim buffer and mode restore, shared file')
  await open('G06-3a')
  await enter('git show :3:config > new.cfg')
  await p.reload()
  await enter('git rm config')
  await enter('git add new.cfg')
  await enter('git merge --continue')
  await el('#grade').click()
  await el('#result.pass').waitFor()
  ok('reload during modify/delete conflict')
  await p.goto(url)
  await el('.meta code').filter({ hasText: 'G06-3a' }).waitFor()
  await p.setViewportSize({ width: 375, height: 750 })
  await el('nav a[href="#options"]').click()
  await el('#find-option').fill('git diff')
  assert.ok((await el('.option-row').count()) > 2)
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.screenshot({ path: '.qa/options-mobile.png' })
  for (const id of [
    'T01-1',
    'T05-3b',
    'G10-3b',
    'T10-1b',
    'T12-2a',
    'T14-1b',
    'G11-3b',
    'T15-1b',
    'T18-1',
    'T21-1',
    'T22-2b',
    'G14-3b',
  ]) {
    await open(id)
    await enter('echo mobile')
    await el('#cmd').fill('echo unsent')
    await el('#collapse').click()
    assert.ok(await el('#guide').isHidden())
    assert.equal(await el('#cmd').inputValue(), 'echo unsent')
    assert.equal(await el('#scroll pre').last().innerText(), 'mobile')
    await el('#collapse').click()
    assert.equal(await el('#cmd').inputValue(), 'echo unsent')
    await el('#hint').click()
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      id + ' overflow',
    )
    if (id === 'T05-3b') await p.screenshot({ path: '.qa/mobile.png', fullPage: true })
  }
  ok('last exercise restore and 375px guidance toggle with draft/output')
  await p.goto(pathToFileURL(resolve('dist/index.html')).href + '#G01-1')
  await enter('git init')
  await el('#grade').click()
  await el('#result.pass').waitFor()
  await press('Alt+o')
  assert.equal(await focused(), 'grade')
  await press('Alt+i')
  assert.equal(await focused(), 'cmd')
  assert.deepEqual(issues, [])
  ok('direct file open, no remote requests or script errors')
  writeFileSync(
    'verification/' + channel + '-edge.json',
    JSON.stringify(
      {
        browser: b.version(),
        artifact: createHash('sha256').update(readFileSync('dist/app.js')).digest('hex'),
        results,
      },
      null,
      2,
    ) + '\n',
  )
} catch (err) {
  const page = b.contexts()[0]?.pages()[0]
  if (page)
    console.log('Page at failure', page.url(), (await page.locator('body').innerText()).slice(-700))
  throw err
} finally {
  await b.close()
  server.close()
}
