import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { units } from '../src/catalog.js'
import { tab } from '../src/model.js'
import { sqlInput } from '../src/sql.js'

// Explicit expected error points. An unrelated ORA error must not serve as a successful example.
const failures = {
  '00001': 'Q17-1a/3 Q17-3b/3 Q39-1/2 Q39-1a/2 Q39-1b/3',
  '01400': 'Q17-1b/2',
  '02290': 'Q17-2/1 Q17-2a/1 Q17-2b/2 Q20-3/1 Q20-3a/2 Q20-3b/1 Q21-3/3 Q21-3a/3 Q21-3b/3',
  '02292': 'Q17-3/1',
  '02291': 'Q24-2a/3 Q24-2b/4 Q33-2a/4 Q40-2a/4 Q40-2b/5',
  '00054': 'Q22-2/3 Q22-2a/3 Q24-3b/3',
  '01438': 'Q33-1b/2',
  '01456': 'Q34-1a/2',
  20001: 'Q40-1b/1',
}
const planned = Object.fromEntries(
  Object.entries(failures).flatMap(([code, where]) => where.split(' ').map((p) => [p, 'ORA-' + code])),
)
const values = {
  'Q25-1a': [['blank']],
  'Q26-1': [[2, 6]],
  'Q26-3': [[-12.35, -12.34]],
  'Q27-2a': [['2024-02-29', '2025-02-28']],
  'Q29-1b': [[100]],
  'Q31-2': [['500']],
  'Q32-1b': [['10']],
  'Q32-2b': [['900']],
  'Q32-3': [['MISSING']],
  'Q32-3a': [['MANY']],
  'Q32-3b': [['DUP']],
  'Q33-1': [[1, 12.35]],
  'Q34-1b': [[450]],
  'Q34-2': [
    [2, 300],
    [3, 100],
  ],
  'Q35-1': [[4, 7]],
  'Q35-2': [
    [1, 0],
    [2, 0],
    [3, 10],
    [4, 20],
  ],
  'Q35-2b': [[2, 30]],
  'Q35-3': [
    [1, -110],
    [2, 70],
    [3, 10],
  ],
  'Q36-1': [
    [1, 4, 285],
    [2, 1, 120],
  ],
  'Q36-1a': [['R1', 2]],
  'Q36-2a': [['R2', 5]],
  'Q36-2b': [[2, 140]],
  'Q36-3': [['R3']],
  'Q36-3a': [['R5', 90]],
  'Q36-3b': [
    ['R2', 50, 55],
    ['R3', 40, null],
    ['R5', null, 90],
  ],
  'Q37-2b': [
    [3, 2, 30],
    [4, 1, 20],
  ],
  'Q37-3b': [
    ['2025-03-01', 120, 120],
    ['2025-03-02', 50, 170],
    ['2025-03-03', 40, 90],
    ['2025-03-04', 20, 60],
  ],
  'Q38-3b': [
    [3, 1, 'D', 40],
    [3, 2, 'C', 30],
    [4, 1, 'D', 20],
  ],
  'Q39-1a': [[0]],
  'Q39-2': [[3, 10]],
  'Q39-2a': [[4, 20]],
  'Q39-2b': [
    [3, 10],
    [4, 20],
  ],
  'Q39-3b': [
    [1, 0],
    [2, 0],
  ],
  'Q40-2a': [],
  'Q40-3b': [[5, 0]],
}
const encountered = {},
  ids = [],
  checked = []
const all = [
    [1, 500],
    [2, 300],
    [3, 100],
  ],
  moved = [
    [1, 450],
    [2, 350],
    [3, 100],
  ]
const successful = new Set(['Q40-2', 'Q40-2b', 'Q40-3', 'Q40-3a', 'Q40-3b'])
for (const u of Object.values(units).filter((t) => t.id[0] === 'Q')) {
  const s = u.start()
  for (const [index, c] of u.solution.entries()) {
    const r = await sqlInput(s, c)
    if (r.exitCode) encountered[u.id + '/' + (index + 1)] = r.stderr.split(':')[0].trim()
  }
  ids.push(u.id)
  if (Object.hasOwn(values, u.id)) {
    const last = tab(s).screen.findLast((x) => x.table)
    assert.deepEqual(last?.table.values, values[u.id], u.id)
    checked.push(u.id)
  }
  if (u.id.startsWith('Q40')) {
    const posted = successful.has(u.id)
    await sqlInput(s, '.session B')
    const r = await sqlInput(s, 'SELECT id,balance FROM accounts ORDER BY id')
    assert.equal(r.exitCode, 0)
    assert.deepEqual(tab(s).screen.at(-1).table.values, posted ? moved : all, u.id + ' balances')
    await sqlInput(s, 'SELECT leg,account_id,side,amount FROM ledger WHERE tx=5 ORDER BY leg')
    assert.deepEqual(
      tab(s).screen.at(-1).table.values,
      posted
        ? [
            [1, 1, 'D', 50],
            [2, 2, 'C', 50],
          ]
        : [],
      u.id + ' postings',
    )
  }
}
assert.equal(ids.length, 360)
assert.deepEqual(encountered, planned)
assert.equal(checked.length, Object.keys(values).length)
const record = {
  scope: 'offline oracle19',
  examples: ids.length,
  plannedErrors: encountered,
  checkedResults: checked,
  balancesAndPostings: ids.filter((id) => id.startsWith('Q40')),
}
writeFileSync('verification/sql-examples.json', JSON.stringify(record, null, 2) + '\n')
console.log(
  'PASS SQL examples',
  ids.length,
  'planned errors',
  Object.keys(planned).length,
  'independent result sets',
  checked.length,
  'final balance and posting checks',
  record.balancesAndPostings.length,
)
