import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { expectedTotal, expectedLevels } from './expected.js'
import { difficulty, levelOf } from '../src/levels.js'
import { units } from '../src/catalog.js'
import { serve } from './serve.js'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const { server, url } = await serve()
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
const p = await browser.newPage({ viewport: { width: 1360, height: 880 } })
mkdirSync('.qa', { recursive: true })
const issues = []
p.on('pageerror', (e) => {
  issues.push(e.message)
  console.log(e.message)
})
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 400))
})
p.on('request', (req) => {
  if (!req.url().startsWith(url) && !req.url().startsWith('blob:')) issues.push(req.url())
})
p.setDefaultTimeout(5500)
const el = (q) => p.locator(q)
async function enter(line) {
  await el('#cmd').fill(line)
  await el('#cmd').press('Enter')
  await el('#grade:enabled').waitFor()
}
async function action(a) {
  if (typeof a === 'string') return enter(a)
  if (a.type === 'keys') {
    await el('#cmd').focus()
    for (const k of a.keys) await p.keyboard.press(k === ' ' ? 'Space' : k)
  } else if (a.type === 'profile' || a.type === 'connect') {
    if (!(await el('#profiles').evaluate((d) => d.open))) await el('#profiles summary').click()
    if (a.type === 'profile') {
      await el('#profile').fill(a.key)
      await el('#host').selectOption(a.name)
      await el('#port').fill(String(a.port))
      await el('#save').click()
    } else await el('[data-connect="' + a.key + '"]').click()
  } else if (a.type === 'tab') await el('[data-tab="' + a.index + '"]').click()
  else if (a.type === 'log') {
    if (a.key) {
      await el('#logname').fill(a.key)
      if (a.append) await el('#append').check()
      await el('#record').click()
    } else await el('#logstop').click()
  } else if (a.type === 'interrupt') await el('#cmd').press('Control+c')
  else if (a.type === 'tick') await el('#tick').click()
  else await el('#connection').click()
  await el('#grade:enabled').waitFor()
}
async function grade(pass) {
  await el('#grade').press('Enter')
  await el('#result').waitFor()
  assert.equal(await el('#result.pass').count(), +pass, await el('#result').innerText())
}
try {
  await p.goto(url)
  await p.screenshot({ path: '.qa/home.png' })
  for (const [id, wrong, right] of [
    ['T01-1', 'echo /lab', 'pwd'],
    ['G01-1', 'git status', 'git init'],
  ]) {
    await el('.course a[href="#' + id + '"]').click()
    await el('#cmd').waitFor()
    assert.ok(await el('#cmd').evaluate((x) => x === document.activeElement))
    await enter(wrong)
    await grade(false)
    await el('#hint').click()
    assert.equal(await el('#hints aside').count(), 1)
    assert.ok((await el('#scroll').innerText()).includes(wrong))
    await enter(right)
    await grade(true)
    await p.reload()
    assert.equal(await el('.meta code').innerText(), id)
    assert.match(await el('.crumb small').innerText(), /기준 1\/3 · 변형 0\/3 · 응용 0\/3/)
    await el('#again').click()
    await grade(false)
    await enter(right)
    await grade(true)
    await p.screenshot({ path: '.qa/' + id + '.png' })
    await el('.brand').click()
    await el('.course').first().waitFor()
    console.log('PASS first journey ' + id)
  }
  assert.match(await el('.total strong').innerText(), /^2 /)
  if (Object.keys(units).length > 2) {
    async function open(id) {
      await p.goto(url + '#' + id)
      await el('.meta code')
        .filter({ hasText: new RegExp('^' + id + '$') })
        .waitFor()
    }
    await open('T01-1b')
    await enter('pwd')
    await el('.related a[href="#T01-1"]').click()
    await el('.related a[href="#T01-1b"]').click()
    await el('.meta code').filter({ hasText: 'T01-1b' }).waitFor()
    assert.match(await el('#scroll').innerText(), /blue\/in/)
    await enter('cat guide')
    await grade(true)
    assert.match(await el('.crumb small').innerText(), /기준 1\/3 · 변형 0\/3 · 응용 1\/3/)
    console.log('PASS review & return, suffix progress')
    if (units['G07-3b']) {
      await open('T05-3')
      await enter('echo ok > check')
      await grade(false)
      assert.match(await el('#result').innerText(), /A 파일 변경/)
      await enter('rm check')
      for (const a of units['T05-3'].solution) await action(a)
      await grade(true)
      await open('G04-2')
      await enter('git switch -c wrong')
      await enter('git add app')
      await grade(false)
      await enter('git switch main')
      for (const a of units['G04-2'].solution) await action(a)
      await grade(true)
      await open('G06-3')
      await enter('git restore --ours config')
      await enter('git add config')
      await grade(false)
      await enter('git merge --abort')
      await enter('git merge side')
      for (const a of units['G06-3'].solution) await action(a)
      await grade(true)
      console.log('PASS host, branch and merge retries')
    }
    const solved = []
    for (const u of Object.values(units).sort((a, b) => a.id.localeCompare(b.id))) {
      if (process.argv[2] && !new RegExp(process.argv[2]).test(u.id)) continue
      try {
        await open(u.id)
        const level = levelOf(u.id)
        assert.equal(await el('.crumb .badge').textContent(), '[' + difficulty[level] + ']')
        await el('#reset').press('Enter')
        await grade(false)
        if (process.env.TEST_WRONG !== '0') {
          for (const a of u.wrong) await action(a)
          await grade(false)
          await el('#reset').press('Enter')
        }
        for (const a of u.solution) await action(a)
        await grade(true)
        if (!process.argv[2] && u.id.endsWith('-3b')) {
          const next = level[0] + String(Number(level.slice(1)) + 1).padStart(2, '0')
          if (difficulty[next])
            assert.equal(
              await el('#result a[href="#' + next + '"] .badge').textContent(),
              '[' + difficulty[next] + ']',
            )
          else assert.equal(await el('#result .badge').count(), 0)
        }
        solved.push(u.id)
        if (solved.length % 18 === 0) console.log('Verified', solved.length, 'latest', u.id)
      } catch (e) {
        console.error(u.id, e.message.slice(0, 500))
        throw e
      }
    }
    console.log('Browser solved', solved.length)
    if (!process.argv[2]) {
      assert.equal(solved.length, expectedTotal)
      await el('.brand').click()
      await el('.total').waitFor()
      await p.reload()
      assert.equal(await el('.total strong').innerText(), expectedTotal + ' / ' + expectedTotal)
      for (const code of Object.keys(expectedLevels))
        assert.equal(
          await el('.' + code + ' .inside code').innerText(),
          9 * expectedLevels[code] + ' / ' + 9 * expectedLevels[code] + ' 완료',
        )
      assert.deepEqual(issues, [])
      const channel = process.env.BROWSER || 'chrome'
      const artifact = createHash('sha256').update(readFileSync('dist/app.js')).digest('hex')
      writeFileSync(
        'verification/' + channel + '-all.json',
        JSON.stringify(
          {
            channel,
            version: browser.version(),
            artifact,
            actions: 'browser keyboard, textarea, buttons and forms',
            wrong: process.env.TEST_WRONG !== '0',
            initialRejected: solved.length,
            passed: solved.length,
            reloaded: solved.length,
            ids: solved,
          },
          null,
          2,
        ) + '\n',
      )
    }
  }
  assert.deepEqual(issues, [])
} catch (e) {
  console.log((await el('body').innerText()).slice(-1300))
  throw e
} finally {
  await browser.close()
  server.close()
}
