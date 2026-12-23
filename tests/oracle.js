import assert from 'node:assert/strict'
import { units } from '../src/catalog.js'
import { sqlInput, sqlStart } from '../src/sql.js'
import { tab } from '../src/model.js'
import { codeOnly } from '../src/oracle.js'
import { writeFileSync } from 'node:fs'
const exercises = Object.values(units).filter((u) => u.id.startsWith('Q'))
assert.equal(exercises.length, 360)
for (const u of exercises) {
  assert.equal(u.start().sql.dialect, 'oracle19')
  for (const c of u.solution) {
    assert.doesNotMatch(
      codeOnly(c),
      /\b(LIMIT|PRAGMA|BEGIN IMMEDIATE|ON CONFLICT|WITH RECURSIVE|EXCEPT|STRFTIME|IFNULL|RELEASE|EXPLAIN QUERY PLAN|CHANGES|AUTOINCREMENT)\b/i,
      u.id,
    )
  }
}
const checks = []
let state
async function run(sql, err) {
  const result = await sqlInput(state, sql)
  assert.equal(result.exitCode, err ? 1 : 0, sql + ' ' + result.stderr)
  if (err) assert.match(result.stderr, err)
  return tab(state).screen.at(-1).table?.values
}
async function scenario(name, body) {
  state = sqlStart({ finance: true })
  await body()
  checks.push(name)
}
const one = 'SELECT balance FROM accounts WHERE id=1'
const lock = one + ' FOR UPDATE NOWAIT'
const all = 'SELECT id,balance FROM accounts ORDER BY id'
const debit = 'UPDATE accounts SET balance=balance-50 WHERE id=1'
await scenario('Oracle syntax and error boundaries', async () => {
  for (const c of [
    'SELECT 1',
    'SELECT * FROM orders LIMIT 3',
    'BEGIN IMMEDIATE',
    'PRAGMA table_info(users)',
    "SELECT strftime('%m',ordered_at) FROM orders",
    'SELECT changes() FROM dual',
    'SELECT * FROM users AS u',
    'INSERT INTO accounts VALUES(5,0),(6,0)',
    'SELECT 1 FROM dual EXCEPT SELECT 1 FROM dual',
    'UPDATE accounts SET balance=4 WHERE id=1 RETURNING balance',
  ])
    await run(c, /ORA-|PLS-/)
  await run('SELECT name,COUNT(*) FROM users GROUP BY city', /00979/)
  await run("SELECT DATE '2025-02-29' FROM dual", /01847/)
  await run("SELECT TO_NUMBER('abc') FROM dual", /01722/)
  await run('SELECT 1/0 FROM dual', /01476/)
  assert.deepEqual(
    await run(
      "SELECT NVL('','x'),NVL(TRIM('  '),'y'),NVL2(NULL,1,2),DECODE(NULL,NULL,8,9),5/2 FROM dual",
    ),
    [['x', 'y', 2, 8, 2.5]],
  )
  assert.deepEqual(await run('SELECT id FROM users ORDER BY email DESC,id FETCH FIRST 3 ROWS ONLY'), [
    [2],
    [5],
    [6],
  ])
  assert.deepEqual(await run('SELECT id FROM users ORDER BY id OFFSET 1 ROW FETCH NEXT 2 ROWS ONLY'), [
    [2],
    [3],
  ])
  assert.deepEqual(
    await run(
      "SELECT ADD_MONTHS(DATE '2024-02-29',1),LAST_DAY(DATE '2025-02-10'),TO_CHAR(SYSDATE,'YYYYMMDD') FROM dual",
    ),
    [['2024-03-31', '2025-02-28', '20250331']],
  )
  assert.deepEqual(await run('SELECT LEVEL FROM dual CONNECT BY LEVEL<=3'), [[1], [2], [3]])
  await run('SELECT LEVEL FROM dual CONNECT BY LEVEL<=500', /250/)
})
await scenario('session visibility, locks, rollback and journal restore', async () => {
  await run(debit)
  state = JSON.parse(JSON.stringify(state))
  await run('.session B')
  assert.deepEqual(await run(one), [[500]])
  await run(lock, /00054/)
  assert.deepEqual(await run(all + ' FOR UPDATE SKIP LOCKED'), [
    [2, 300],
    [3, 100],
  ])
  await run('UPDATE accounts SET balance=balance+50 WHERE id=2')
  await run('COMMIT')
  await run('.session A')
  assert.deepEqual(await run(all), [
    [1, 450],
    [2, 350],
    [3, 100],
  ])
  await run('ROLLBACK')
  assert.deepEqual(await run(all), [
    [1, 500],
    [2, 350],
    [3, 100],
  ])
})
await scenario('read only snapshot with concurrent commit', async () => {
  await run('SET TRANSACTION READ ONLY')
  await run(debit, /01456/)
  await run('.session B')
  await run(debit)
  await run('COMMIT')
  await run('.session A')
  assert.deepEqual(await run(one), [[500]])
  await run('COMMIT')
  assert.deepEqual(await run(one), [[450]])
  await run('DELETE FROM users WHERE id=1', /02292/)
})
await scenario('statement failure, savepoint reuse, DDL auto commit', async () => {
  await run(debit)
  await run('SAVEPOINT v')
  await run('UPDATE accounts SET balance=-1 WHERE id=2', /02290/)
  await run('ROLLBACK TO v')
  await run(debit)
  await run('ROLLBACK TO SAVEPOINT v')
  await run('CREATE TABLE fees(id NUMBER PRIMARY KEY, fee NUMBER(5,2) NOT NULL)')
  await run('ROLLBACK')
  assert.deepEqual(await run(one), [[450]])
  await run('INSERT INTO fees VALUES(1,12.346)')
  assert.deepEqual(await run('SELECT fee FROM fees'), [[12.35]])
  await run('INSERT INTO fees VALUES(2,1000)', /01438/)
  await run('INSERT INTO fees VALUES(1,17)', /00001/)
  await run('ROLLBACK')
  assert.deepEqual(await run('SELECT COUNT(*) FROM fees'), [[0]])
})
await scenario('sequence, quote-safe binds and RETURNING INTO', async () => {
  await run('CREATE SEQUENCE ts START WITH 8 INCREMENT BY 2 NOCACHE')
  await run('SELECT ts.CURRVAL FROM dual', /08002/)
  assert.deepEqual(await run('SELECT ts.NEXTVAL FROM dual'), [[8]])
  await run('ROLLBACK')
  await run('.session B')
  await run('SELECT ts.CURRVAL FROM dual', /08002/)
  assert.deepEqual(await run('SELECT ts.NEXTVAL FROM dual'), [[10]])
  await run('.session A')
  assert.deepEqual(await run('SELECT ts.CURRVAL FROM dual'), [[8]])
  await run('VAR v VARCHAR2(60)')
  await run("EXEC :v := 'O''Brien; note'")
  assert.deepEqual(await run('SELECT :v FROM dual'), [["O'Brien; note"]])
  await run('VAR n NUMBER')
  await run(debit + ' RETURNING balance INTO :n')
  assert.deepEqual(await run('PRINT n'), [[450]])
})
await scenario('PL/SQL, expected failures and financial controls', async () => {
  await run('DECLARE v NUMBER; BEGIN SELECT balance INTO v FROM accounts; END;', /01422/)
  await run('DECLARE v NUMBER; BEGIN SELECT balance INTO v FROM accounts WHERE id=99; END;', /01403/)
  await run("BEGIN RAISE_APPLICATION_ERROR(-20001,'LOW'); END;", /20001: LOW/)
  assert.deepEqual(
    await run("SELECT tx,SUM(DECODE(side,'D',amount,-amount)) FROM ledger GROUP BY tx ORDER BY tx"),
    [
      [1, 0],
      [2, 0],
      [3, 10],
      [4, 20],
    ],
  )
  assert.deepEqual(await run('SELECT ref FROM incoming WHERE batch_id=1 MINUS SELECT ref FROM ledger'), [
    ['R5'],
  ])
})
await scenario('grading rejects comments and unrelated prior operations', async () => {
  const u = units['Q25-1b']
  await run("SELECT NVL(city,'x') FROM users")
  await run("SELECT id,COALESCE(city,'unknown') FROM users ORDER BY id /* NVL */")
  assert.equal(
    (await u.test(state)).every((x) => x.pass),
    false,
  )
  await run("SELECT id,NVL(city,'unknown') FROM users ORDER BY id")
  assert.ok((await u.test(state)).every((x) => x.pass))
})
writeFileSync(
  'verification/oracle.json',
  JSON.stringify(
    {
      model: 'Oracle 19c teaching subset',
      scope: 'offline, no Oracle server',
      exercises: exercises.length,
      checks,
    },
    null,
    2,
  ) + '\n',
)
console.log(
  'PASS Oracle syntax, ' +
    checks.length +
    ' independent scenarios and ' +
    exercises.length +
    ' course scripts',
)
