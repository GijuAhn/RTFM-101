import assert from 'node:assert/strict'
import { units } from '../src/catalog.js'
import { input } from '../src/runtime.js'
import { makeScript } from '../src/automation.js'
const check = async (id, code, pass, extra) => {
  const task = units[id]
  const s = task.start()
  await input(s, makeScript(code))
  await input(s, 'bash run.sh')
  if (extra) await input(s, extra)
  const rows = await task.test(s)
  assert.equal(
    rows.every((x) => x.pass),
    pass,
    id + ' ' + JSON.stringify(rows.filter((x) => !x.pass)),
  )
}
await check('T23-2', 'echo "5 28"', false)
await check('T23-2', "awk '{t=t+$1} END{print NR,t}' data", true)
await check('T23-2', "awk '{t=t+$1} END{print NR,t}' data", false, 'echo changed > data')
await check('T23-2', "awk '{t=t+$1} END{print NR,t}' data", false, 'echo bad > run.sh')
await check('T25-1', '[ "$(bash target.sh 11)" = YES ]', false)
await check('T25-1', '[ "$(bash target.sh 9)" = NO ] && [ "$(bash target.sh 10)" = YES ]', true)
await check('T28-3', "awk '{print $1}' data | sort -u >> result\ncat result", false)
console.log(
  'PASS alternative scripts, fixed outputs, weak tests, post-run edits, original data and repeated execution',
)
