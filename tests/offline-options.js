import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { expectedTotal } from '../tools/expected.js'
import { units } from '../src/catalog.js'

const dir = resolve(process.argv[2] || '.qa/reopen-' + expectedTotal)
const digest = (p) => createHash('sha256').update(readFileSync(p)).digest('hex')
const manifest = JSON.parse(readFileSync('verification/package-' + expectedTotal + '.json', 'utf8'))
assert.equal(digest(manifest.archive), manifest.sha256.toLowerCase())
for (const asset of manifest.entries) {
  assert.equal(digest(resolve(dir, asset.name)), asset.sha256.toLowerCase())
  assert.equal(digest(resolve('dist', asset.name)), asset.sha256.toLowerCase())
}
const b = await chromium.launch({ channel: 'chrome' })
const ids = []
try {
  const p = await b.newPage()
  const issues = []
  p.setDefaultTimeout(8000)
  p.on('pageerror', (e) => issues.push(e.message))
  p.on('request', (r) => {
    if (!/^(file:|blob:|data:)/.test(r.url())) issues.push(r.url())
  })
  const el = (q) => p.locator(q)
  await p.goto(pathToFileURL(resolve(dir, 'index.html')).href + '#options')
  const links = await el('.option-row span code').allTextContents()
  assert.equal(links.length, expectedTotal)
  assert.deepEqual(links.slice().sort(), Object.keys(units).sort())
  for (const id of links.filter((id) => units[id].options.flags)) {
    await el('.option-row[href="#' + id + '"]').press('Enter')
    await el('.meta code')
      .filter({ hasText: new RegExp('^' + id + '$') })
      .waitFor()
    for (const line of units[id].solution) {
      if (typeof line === 'string') {
        await el('#cmd').fill(line)
        await el('#cmd').press('Enter')
      } else if (line.type === 'keys') {
        await el('#cmd').focus()
        for (const k of line.keys) await p.keyboard.press(k === ' ' ? 'Space' : k)
      } else if (line.type === 'tick') await el('#tick').click()
      else if (line.type === 'interrupt') await el('#cmd').press('Control+c')
      else throw Error('unhandled input ' + line.type)
      await el('#grade:enabled').waitFor()
    }
    await el('#grade').press('Enter')
    await el('#result.pass').waitFor()
    await el('nav a[href="#options"]').press('Enter')
    await el('.option-row[href="#' + id + '"]').waitFor()
    assert.match(await el('.option-row[href="#' + id + '"]').innerText(), /완료/)
    ids.push(id)
    if (ids.length % 90 === 0) console.log('PASS option journey', ids.length, id)
  }
  await el('.brand').click()
  await el('.tracks').waitFor()
  await p.reload()
  assert.equal(ids.length, expectedTotal - 180)
  assert.equal(await el('.total strong').innerText(), ids.length + ' / ' + expectedTotal)
  assert.deepEqual(issues, [])
  writeFileSync(
    'verification/offline-options.json',
    JSON.stringify(
      {
        version: b.version(),
        archive: manifest.sha256,
        entries: manifest.entries.length,
        externalRequestsOrErrors: issues,
        passed: ids.length,
        ids,
      },
      null,
      2,
    ) + '\n',
  )
  console.log(
    'PASS extracted archive, ' +
      ids.length +
      ' option exercises from file URL, progress reloaded, zero external requests or page errors',
  )
} finally {
  await b.close()
}
