import init from 'sql.js/dist/sql-asm.js'
import { lab, print, tab, ok, err, same } from './model.js'
import { check, guard } from './course.js'

// Each attempt is reconstructed in private SQLite memory. Only the input journal leaves the worker.
import {
  install,
  fail,
  strip,
  codeOnly,
  translate,
  splitSQL,
  parts,
  read,
  metadata,
  explain,
  toOracleError,
  cols,
  tables,
  literal,
} from './oracle.js'
import { plsql } from './plsql.js'
let library
export const schema = [
  [
    'users',
    'id NUMBER PRIMARY KEY, name VARCHAR2(60) NOT NULL, city VARCHAR2(60), active NUMBER NOT NULL, email VARCHAR2(60) UNIQUE',
  ],
  [
    'orders',
    'id NUMBER PRIMARY KEY, user_id NUMBER NOT NULL REFERENCES users(id), amount NUMBER NOT NULL CHECK(amount>=0), status VARCHAR2(60) NOT NULL, ordered_at DATE NOT NULL',
  ],
  [
    'products',
    'id NUMBER PRIMARY KEY, name VARCHAR2(60) NOT NULL UNIQUE, price NUMBER NOT NULL, stock NUMBER NOT NULL CHECK(stock>=0)',
  ],
  [
    'items',
    'order_id NUMBER REFERENCES orders(id), product_id NUMBER REFERENCES products(id), qty NUMBER NOT NULL, PRIMARY KEY(order_id,product_id)',
  ],
  ['accounts', 'id NUMBER PRIMARY KEY, balance NUMBER NOT NULL CHECK(balance>=0)'],
  ['waits', 'waiter VARCHAR2(60), holder VARCHAR2(60), PRIMARY KEY(waiter,holder)'],
]
export const seed =
  schema.map(([t, cols]) => 'CREATE TABLE ' + t + '(' + cols + ');').join('\n') +
  `
INSERT INTO users VALUES
 (1,'Mina','Seoul',1,'mina@lab.test'),(2,'Jun','Busan',1,NULL),(3,'Ari','Seoul',0,'ari@lab.test'),
 (4,'Jin','Jeju',1,'jin@lab.test'),(5,'Sol','Busan',0,NULL),(6,'Ian',NULL,1,NULL);
INSERT INTO orders VALUES
 (101,1,120,'paid','2025-01-03'),(102,2,80,'paid','2025-01-05'),(103,1,40,'cancelled','2025-01-09'),
 (104,3,150,'paid','2025-02-01'),(105,1,120,'paid','2025-02-04'),(106,4,30,'pending','2025-02-08'),
 (107,2,70,'paid','2025-03-01'),(108,3,60,'pending','2025-03-02'),(109,4,30,'paid','2025-03-03');
INSERT INTO products VALUES (1,'Pen',10,12),(2,'Book',40,5),(3,'Bag',70,0),(4,'Cup',30,8);
INSERT INTO items VALUES (101,1,4),(101,2,2),(102,2,2),(103,2,1),(104,2,2),(104,3,1),
 (105,2,3),(106,4,1),(107,3,1),(108,4,2),(109,4,1);
INSERT INTO accounts VALUES (1,500),(2,300),(3,100);
INSERT INTO waits VALUES('A','B'),('B','C'),('D','E'),('E','D');
`
export const extra =
  "INSERT INTO users VALUES (7,'Milo','Seoul',1,NULL),(8,'Eun','Jeju',0,NULL); INSERT INTO orders VALUES (110,7,200,'paid','2025-01-10'),(111,1,80,'pending','2025-04-01'); INSERT INTO products VALUES (5,'Lamp',80,7); INSERT INTO items VALUES(110,5,2),(110,2,1); UPDATE accounts SET balance=balance+50; INSERT INTO waits VALUES('C','F'),('F','A');"
const quote = (v) => '"' + v.replaceAll('"', '""') + '"'
const sorted = (values) => values.map((x) => JSON.stringify(x)).sort()
const query = (db, s) => db.exec(s)[0]?.values || []
const layout = tables
const headings = (db, name) => query(db, 'PRAGMA table_info(' + quote(name) + ')').map((x) => x[1])
const schemaRows = (db) => layout(db).map(([k]) => [k, headings(db, k).join(' · ')])
const key = (x) => JSON.stringify(x)
function dump(db) {
  const rows = {}
  const sort = (a, b) => a[0].localeCompare(b[0])
  for (const [name, type] of layout(db).sort(sort)) {
    const target = quote(name)
    const cols = query(db, 'PRAGMA table_info(' + target + ')').map((x) => [
      x[1].toUpperCase(),
      x[2].toUpperCase(),
      ...x.slice(3),
    ])
    const idx = query(db, 'PRAGMA index_list(' + target + ')')
      .map(([, n, uniq, kind, partial]) => [
        n.toUpperCase(),
        uniq,
        kind,
        partial,
        query(db, 'PRAGMA index_xinfo(' + quote(n) + ')'),
      ])
      .sort(sort)
    const fk = sorted(query(db, 'PRAGMA foreign_key_list(' + target + ')').map((x) => x.slice(1)))
    const ddl =
      query(
        db,
        "SELECT sql FROM sqlite_schema WHERE name='" + name.replaceAll("'", "''") + "'",
      )[0]?.[0] || ''
    const checks = [...ddl.matchAll(/\bcheck\s*\(([^)]+)\)/gi)]
      .map((m) => m[1].toLowerCase().replaceAll(/\s+/g, ''))
      .sort()
    rows['table ' + name.toUpperCase()] = {
      cols,
      idx,
      fk,
      type,
      checks,
      values: sorted(query(db, 'SELECT * FROM ' + target)),
    }
  }
  return rows
}

export const financeSchema = [
  [
    'ledger',
    "tx NUMBER, leg NUMBER, account_id NUMBER REFERENCES accounts(id), side VARCHAR2(1) NOT NULL CHECK(side IN ('D','C')), amount NUMBER(15,2) NOT NULL CHECK(amount>0), booked_at DATE NOT NULL, ref VARCHAR2(20), PRIMARY KEY(tx,leg)",
  ],
  ['incoming', 'ref VARCHAR2(20), amount NUMBER(15,2), batch_id NUMBER'],
]
export const financeSeed =
  financeSchema.map(([t, v]) => 'CREATE TABLE ' + t + '(' + v + ');').join('\n') +
  "INSERT INTO ledger VALUES (1,1,1,'D',120,'2025-03-01','R1'),(1,2,2,'C',120,'2025-03-01','R1'),(2,1,2,'D',50,'2025-03-02','R2'),(2,2,3,'C',50,'2025-03-02','R2'),(3,1,3,'D',40,'2025-03-03','R3'),(3,2,1,'C',30,'2025-03-03','R3'),(4,1,1,'D',20,'2025-03-04','R4'); INSERT INTO incoming VALUES('R1',120,1),('R2',55,1),('R4',20,1),('R5',90,1),('R1',120,2);"
const extraFinance =
  "INSERT INTO ledger VALUES(8,1,2,'D',80,'2025-04-01','R8'),(8,2,1,'C',70,'2025-04-01','R8'); INSERT INTO incoming VALUES('R9',110,2);"
const errors = {
  '00001': 'UNIQUE',
  '01400': 'NOT NULL',
  '02290': 'CHECK',
  '02291': 'FK',
  '02292': 'FK',
  '00054': 'LOCKED',
  '08002': 'CURRVAL',
  '01403': 'NO_DATA_FOUND',
  '01422': 'TOO_MANY_ROWS',
  '01476': 'ZERO_DIVIDE',
  '01438': 'PRECISION',
  12899: 'LENGTH',
  '01456': 'READ_ONLY',
  20001: 'BUSINESS',
  '00060': 'DEADLOCK',
}
const failure = (msg) => errors[msg.match(/ORA-(\d+)/)?.[1]] || 'ERROR'
const session = () => ({
  locks: [],
  log: [],
  points: [],
  binds: new Map(),
  curr: new Map(),
  mode: '',
  plan: null,
  waiting: '',
})
const tableName = (sql) =>
  sql
    .match(/^(?:UPDATE|INSERT(?:\s+ALL)?\s+INTO|DELETE\s+FROM|MERGE\s+INTO)\s+([a-z]\w*)/i)?.[1]
    ?.toLowerCase() || ''
const describe = (db, table) => {
  const defs = cols(db, table)
  if (!defs.length) fail('ORA-00942: table or view does not exist')
  const pk = defs.filter((d) => d[5]).map((d) => d[0])
  const fields = defs.map((x) => x[1])
  const values = query(db, 'SELECT * FROM ' + quote(table))
  return { defs, fields, values, pk }
}
const rowKey = ({ pk }, row) => key(pk.length ? pk.map((i) => row[i]) : row)
function changes(table, source, after) {
  const records = []
  const prior = new Map(source.values.map((v) => [rowKey(source, v), v]))
  for (const row of after.values) {
    const id = rowKey(after, row),
      old = prior.get(id)
    prior.delete(id)
    if (!same(row, old)) records.push({ table, old, row })
  }
  for (const old of prior.values()) records.push({ table, old })
  return records
}
function restore(db, { table, old, row }) {
  const fields = cols(db, table).map((c) => quote(c[1]))
  const where = old && ' WHERE ' + fields.map((x, i) => x + ' IS ' + literal(old[i])).join(' AND ')
  if (!old) db.run('INSERT INTO ' + quote(table) + ' VALUES (' + row.map(literal).join(',') + ')')
  else if (!row) db.run('DELETE FROM ' + quote(table) + where)
  else
    db.run(
      'UPDATE ' +
        quote(table) +
        ' SET ' +
        fields.map((x, i) => x + '=' + literal(row[i])).join(',') +
        where,
    )
}
function validate(db, t) {
  const { defs, values } = describe(db, t)
  for (const row of values)
    for (const [i, , type, , , pk] of defs) {
      const v = row[i],
        spec = type.match(/^(\w+)(?:\((\d+)(?:,\s*(\d+))?\))?/i)
      if (v == null) {
        if (pk) fail('ORA-01400: cannot insert NULL into ' + t.toUpperCase())
        continue
      }
      if (/^VARCHAR2/i.test(type) && new TextEncoder().encode(String(v)).length > +spec[2])
        fail('ORA-12899: value too large for column')
      if (/^NUMBER/i.test(type)) {
        if (typeof v !== 'number') fail('ORA-01722: invalid number')
        if (spec[2] && Math.abs(v) >= 10 ** (+spec[2] - Number(spec[3] || 0)))
          fail('ORA-01438: value larger than specified precision')
      }
      if (/^DATE/i.test(type) && !/^\d{4}-\d\d-\d\d(?: \d\d:\d\d:\d\d)?$/.test(v))
        fail('ORA-01861: literal does not match format string')
    }
}
function decimalTriggers(db, t) {
  for (const [i, c, type] of cols(db, t)) {
    const z = type.match(/^NUMBER\(\d+(?:,\s*(\d+))?\)$/i)
    if (!z) continue
    for (const action of ['INSERT', 'UPDATE']) {
      const field = quote(c),
        rounded = 'round(NEW.' + field + ',' + Number(z[1] || 0) + ')'
      db.run(
        'CREATE TRIGGER ' +
          quote('_scale_' + t + i + action) +
          ' AFTER ' +
          action +
          ' ON ' +
          quote(t) +
          ' WHEN NEW.' +
          field +
          '<>' +
          rounded +
          ' BEGIN UPDATE ' +
          quote(t) +
          ' SET ' +
          field +
          '=' +
          rounded +
          ' WHERE rowid=NEW.rowid; END;',
      )
    }
  }
}
function engine(db, Database) {
  const sessions = { A: session(), B: session() },
    sequences = new Map(),
    events = []
  let current = 'A',
    results = [],
    count = 0
  const here = () => sessions[current],
    other = () => sessions[current === 'A' ? 'B' : 'A']
  const ctx = {
    sequences,
    bind: (n) => {
      const k = n.toUpperCase()
      if (!here().binds.has(k)) fail('ORA-01008: not all variables bound')
      return here().binds.get(k)
    },
    sequence: (name, mode) => {
      const k = name.toUpperCase(),
        seq = sequences.get(k)
      if (!seq) fail('ORA-02289: sequence does not exist')
      if (mode.toUpperCase() === 'NEXTVAL') {
        here().curr.set(k, seq.next)
        seq.next += seq.inc
      }
      if (!here().curr.has(k)) fail('ORA-08002: sequence CURRVAL is not yet defined in this session')
      return here().curr.get(k)
    },
  }
  const compile = (s) => metadata(db, translate(s, ctx), ctx)
  const begin = () => {
    if (!here().mode) {
      db.run('BEGIN')
      here().mode = 'WRITE'
    }
  }
  const finish = (commit) => {
    here().frozen?.close()
    here().frozen = null
    if (here().mode) db.run(commit ? 'COMMIT' : 'ROLLBACK')
    Object.assign(here(), { mode: '', log: [], points: [], locks: [], waiting: '' })
    other().waiting = ''
  }
  const lock = (keys, skip = false, nowait = false) => {
    const conflict = keys.some((k) => other().locks.includes(k))
    if (conflict && !skip) {
      if (nowait) fail('ORA-00054: resource busy · NOWAIT')
      if (other().waiting === current) fail('ORA-00060: deadlock detected while waiting for resource')
      here().waiting = current === 'A' ? 'B' : 'A'
      fail('ORA-00054: resource busy · 실습기는 잠금 대기를 즉시 알립니다.')
    }
    here().waiting = ''
    here().locks = [...new Set([...here().locks, ...keys.filter((k) => !other().locks.includes(k))])]
  }
  function emit(op, sql, data = {}, msg = '') {
    const e = { op, session: current, transaction: here().mode, sql, ...data }
    events.push(e)
    if (e.cols?.length) results.push({ cols: e.cols, values: e.values })
    else if (msg) results.push({ msg })
    return e
  }
  function merge(sql) {
    const spec = sql.match(
      /^MERGE\s+INTO\s+(\w+)\s+(\w+)\s+USING\s*\(([\s\S]+)\)\s+(\w+)\s+ON\s*\((.+?)\)\s+(WHEN\s+.+)$/is,
    )
    if (!spec) fail('MERGE INTO 대상 t USING (SELECT …) s ON (…) 형식이 필요합니다.')
    const [, t, target, source, alias, join, clauses] = spec
    const updates = clauses.match(/WHEN MATCHED THEN UPDATE SET (.+?)(?=\s+WHEN|$)/is)
    const inserts = clauses.match(/WHEN NOT MATCHED THEN INSERT\s*(\([^)]+\))?\s*VALUES\s*(\(.+\))$/is)
    if (!inserts && !updates) fail()
    const input = read(db, compile(source))
    for (const row of input.values) {
      const replace = (v) =>
        v
          .replace(new RegExp('\\b' + target + '\\.', 'gi'), '')
          .replace(new RegExp('\\b' + alias + '\\.(\\w+)', 'gi'), (_, n) => {
            const i = input.cols.indexOf(n.toUpperCase())
            if (i < 0) fail('ORA-00904: invalid identifier')
            return literal(row[i])
          })
      const where = replace(join)
      const found = query(db, compile('SELECT 1 FROM ' + t + ' WHERE ' + where)).length
      if (found && updates)
        db.run(compile('UPDATE ' + t + ' SET ' + replace(updates[1]) + ' WHERE ' + where))
      if (!found && inserts)
        db.run(compile('INSERT INTO ' + t + (inserts[1] || '') + ' VALUES ' + replace(inserts[2])))
    }
  }
  function write(sql, op) {
    if (here().mode === 'READ ONLY')
      fail('ORA-01456: may not perform insert/delete/update operation inside a READ ONLY transaction')
    const t = tableName(sql)
    if (!t || t === 'dual' || /^sqlite_/i.test(t)) fail()
    const before = describe(db, t)
    const ret = sql.match(/\s+RETURNING\s+(.+?)\s+INTO\s+(:\w+(?:\s*,\s*:\w+)*)$/is)
    if (ret) for (const v of parts(ret[2])) ctx.bind(v.slice(1))
    const start = here().mode
    begin()
    db.run('SAVEPOINT _stmt')
    try {
      let n, out
      if (op === 'MERGE') merge(sql.replace(/\s+/g, ' '))
      else if (/^INSERT\s+ALL\b/i.test(sql)) {
        const groups = sql.match(/\bINTO\s+\w+\s*(?:\([^()]+\))?\s*VALUES\s*\([^()]+\)/gi)
        if (
          !groups?.length ||
          !/\bSELECT\s+1\s+FROM\s+DUAL$/i.test(sql) ||
          groups.some((g) => tableName('INSERT ' + g) !== t)
        )
          fail()
        for (const g of groups) db.run(compile('INSERT ' + g))
        n = groups.length
      } else {
        const body = ret ? sql.slice(0, ret.index) : sql
        out = read(db, compile(body) + (ret ? ' RETURNING ' + ret[1] : ''))
        n = db.getRowsModified()
      }
      validate(db, t)
      const after = describe(db, t),
        log = changes(t, before, after)
      if (ret && (out.values.length !== 1 || parts(ret[2]).length !== out.cols.length))
        fail('단일 행 RETURNING INTO만 지원합니다.')
      const ids = log.flatMap(({ old, row }) =>
        [old, row].filter(Boolean).map((r) => t + ':' + rowKey(before, r)),
      )
      if (op === 'UPDATE' && before.pk.length) {
        const where = sql.match(/\bWHERE\s+(.+?)(?=\s+RETURNING\b|$)/is)?.[1]
        const rows = read(db, compile('SELECT * FROM ' + t + (where ? ' WHERE ' + where : ''))).values
        if (rows.length === n) for (const r of rows) ids.push(t + ':' + rowKey(before, r))
      }
      lock(ids)
      if (ret)
        parts(ret[2]).forEach((v, i) => here().binds.set(v.slice(1).toUpperCase(), out.values[0][i]))
      here().log.push(...log)
      db.run('RELEASE _stmt')
      const changed = n ?? log.length
      return emit(
        op,
        sql,
        { changed, target: t, progress: key(after.values) },
        op + ' · ' + changed + '행 처리',
      )
    } catch (e) {
      db.run('ROLLBACK TO _stmt; RELEASE _stmt')
      if (!start) {
        db.run('ROLLBACK')
        here().mode = ''
      }
      if (op === 'DELETE' && /FOREIGN KEY/.test(e.message))
        fail('ORA-02292: integrity constraint violated - child record found')
      throw e
    }
  }

  function run(sql) {
    if (++count > 140) fail('과제당 최대 140문장입니다.')
    const sess = here(),
      op = sql.split(/[\s(;]/)[0].toUpperCase()
    const selectSession = sql.match(/^\.session\s+([ab])$/i)
    if (selectSession) {
      if (sess.mode) db.run('ROLLBACK')
      current = selectSession[1].toUpperCase()
      if (here().mode) {
        db.run('BEGIN')
        for (const change of here().log) restore(db, change)
      }
      return emit('SESSION', sql, {}, '세션 ' + current)
    }
    if (/^(COMMIT|ROLLBACK)( WORK)?$/i.test(sql)) {
      finish(op === 'COMMIT')
      return emit(op, sql, {}, op + ' 완료')
    }
    if (/^SET\s+TRANSACTION\s+READ\s+(ONLY|WRITE)$/i.test(sql)) {
      if (sess.mode) fail('ORA-01453: SET TRANSACTION must be first statement of transaction')
      if (/ONLY$/i.test(sql)) {
        // Export reopens the live handle, so restore connection-local settings and functions.
        sess.frozen = new Database(db.export())
        for (const d of [db, sess.frozen]) {
          d.run('PRAGMA foreign_keys=ON; PRAGMA case_sensitive_like=ON')
          install(d)
        }
      }
      begin()
      sess.mode = /ONLY$/i.test(sql) ? 'READ ONLY' : 'WRITE'
      return emit('SET', sql, {}, 'READ ' + (sess.mode === 'WRITE' ? 'WRITE' : 'ONLY'))
    }
    const point = sql.match(/^(SAVEPOINT|ROLLBACK\s+TO(?:\s+SAVEPOINT)?)\s+(\w+)$/i)
    if (point) {
      const name = point[2].toUpperCase()
      if (op === 'SAVEPOINT') {
        begin()
        sess.points = sess.points.filter((x) => x.name !== name)
        sess.points.push({ name, changes: sess.log.length, locks: sess.locks.length })
      } else {
        const i = sess.points.findIndex((x) => x.name === name)
        if (i < 0) fail('ORA-01086: savepoint never established')
        sess.log.length = sess.points[i].changes
        sess.locks.length = sess.points[i].locks
        sess.points.length = i + 1
        db.run('ROLLBACK; BEGIN')
        for (const change of sess.log) restore(db, change)
      }
      return emit(op === 'SAVEPOINT' ? 'SAVEPOINT' : 'UNDO', sql, { target: name }, point[1] + ' ' + name)
    }
    const variable = sql.match(/^VAR(?:IABLE)?\s+(\w+)\s+(NUMBER|VARCHAR2\(\d+\))$/i)
    if (variable) {
      sess.binds.set(variable[1].toUpperCase(), null)
      return emit('BIND', sql, {}, variable[1] + ' 준비')
    }
    const assign = sql.match(/^EXEC(?:UTE)?\s+:(\w+)\s*:=\s*(.+)$/is)
    if (assign) {
      ctx.bind(assign[1])
      const v = read(db, compile('SELECT ' + assign[2] + ' FROM dual')).values[0][0]
      sess.binds.set(assign[1].toUpperCase(), v)
      return emit('BIND', sql, {}, '변수 설정 완료')
    }
    const output = sql.match(/^PRINT\s+:?(\w+)$/i)
    if (output)
      return emit('PRINT', sql, { cols: [output[1].toUpperCase()], values: [[ctx.bind(output[1])]] })
    const desc = sql.match(/^DESC(?:RIBE)?\s+(\w+)$/i)
    if (desc) {
      const info = describe(db, desc[1])
      return emit('DESC', sql, {
        cols: ['NAME', 'NULL?', 'TYPE'],
        values: info.defs.map(([, c, t, n, , p]) => [
          c.toUpperCase(),
          n || p ? 'NOT NULL' : '',
          t.toUpperCase(),
        ]),
      })
    }
    if (['CREATE', 'ALTER', 'DROP', 'TRUNCATE'].includes(op)) {
      const id = sql.match(
        /^(?:CREATE|DROP|ALTER|TRUNCATE)\s+(?:UNIQUE\s+)?(TABLE|SEQUENCE|INDEX|VIEW)\s+(\w+)/i,
      )
      if (!id || /^(?:dual|sqlite_\w+)$/i.test(id[2])) fail()
      finish(true)
      if (id[1].toUpperCase() === 'SEQUENCE') {
        const spec = sql.match(
          /^(CREATE|DROP)\s+SEQUENCE\s+(\w+)(?:\s+START WITH\s+(\d+))?(?:\s+INCREMENT BY\s+(\d+))?(?:\s+NOCACHE)?$/i,
        )
        if (!spec) fail()
        const name = spec[2].toUpperCase()
        if (op === 'DROP') {
          if (!sequences.delete(name)) fail('ORA-02289: sequence does not exist')
          for (const s of Object.values(sessions)) s.curr.delete(name)
        } else {
          if (sequences.has(name)) fail('ORA-00955: name is already used by an existing object')
          sequences.set(name, { next: Number(spec[3] || 1), inc: Number(spec[4] || 1) })
        }
      } else {
        if (other().locks.some((x) => x.startsWith(id[2].toLowerCase() + ':')))
          fail('ORA-00054: resource busy')
        if (op === 'TRUNCATE') {
          if (!/^TRUNCATE TABLE \w+$/i.test(sql)) fail()
          db.run('DELETE FROM ' + quote(id[2]))
        } else db.run(compile(sql))
        if (/^CREATE\s+TABLE\s+/i.test(sql)) decimalTriggers(db, id[2])
      }
      return emit(op, sql, { target: id[2].toUpperCase() }, op + ' 완료 · DDL 자동 커밋')
    }
    if (['INSERT', 'UPDATE', 'DELETE', 'MERGE'].includes(op)) return write(sql, op)
    const plan = sql.match(/^EXPLAIN\s+PLAN\s+FOR\s+(SELECT\s+.+)$/is)
    if (plan) {
      sess.plan = explain(db, compile(plan[1]))
      return emit(
        'EXPLAIN',
        sql,
        { preview: sorted(sess.plan.preview.values), plan: sess.plan.plan.values },
        '계획 생성 · SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY)로 확인하세요.',
      )
    }
    if (/^SELECT\s+\*\s+FROM\s+TABLE\s*\(\s*DBMS_XPLAN\.DISPLAY\s*(?:\(\s*\))?\s*\)$/i.test(sql)) {
      if (!sess.plan) fail('먼저 EXPLAIN PLAN FOR로 계획을 만드세요.')
      return emit('DISPLAY', sql, sess.plan.plan)
    }
    const locked = sql.match(
      /^SELECT\s+(.+?)\s+FROM\s+(\w+)(.*?)\s+FOR\s+UPDATE(?:\s+(NOWAIT|SKIP\s+LOCKED))?$/is,
    )
    if (locked) {
      if (sess.mode === 'READ ONLY')
        fail('ORA-01456: may not perform insert/delete/update operation inside a READ ONLY transaction')
      const table = locked[2].toLowerCase(),
        meta = describe(db, table),
        skip = /skip/i.test(locked[4] || '')
      if (!meta.pk.length) fail('기본키가 있는 표에서 실습하세요.')
      const keys = meta.pk.map((i) => quote(meta.fields[i]))
      const r = read(
        db,
        compile('SELECT ' + keys.join(',') + ',' + locked[1] + ' FROM ' + table + locked[3]),
      )
      const id = (row) => table + ':' + key(row.slice(0, keys.length))
      const eligible = r.values.filter((row) => !skip || !other().locks.includes(id(row)))
      lock(eligible.map(id), skip, !!locked[4])
      begin()
      return emit('LOCK', sql, {
        cols: r.cols.slice(keys.length),
        values: eligible.map((x) => x.slice(keys.length)),
      })
    }
    if (!['WITH', 'SELECT'].includes(op)) fail()
    if (op === 'WITH' && /\b(INSERT|UPDATE|DELETE|REPLACE|ATTACH)\b/i.test(codeOnly(sql))) fail()
    return emit(op, sql, read(sess.frozen || db, compile(sql), sql))
  }
  function line(raw) {
    results = []
    let attempted = ''
    try {
      const cleaned = strip(raw).replace(/\s*\/\s*$/, '')
      if (/^(BEGIN\b|DECLARE\b)/i.test(cleaned)) {
        attempted = cleaned
        plsql(cleaned, {
          run,
          query: (q) => read(db, compile(q)),
          evalExpr: (expr) => read(db, compile('SELECT ' + expr + ' FROM dual')).values[0][0],
          out: (v) => emit('OUTPUT', cleaned, { cols: ['DBMS_OUTPUT'], values: [[String(v ?? '')]] }),
        })
        emit('PLSQL', cleaned, {}, 'PL/SQL 블록 완료')
      } else {
        for (const stmt of splitSQL(cleaned)) {
          attempted = stmt
          run(stmt)
        }
      }
      if (!results.length) fail()
    } catch (e) {
      const detail = toOracleError(e),
        op = failure(detail)
      results.push({ error: detail })
      events.push({
        op,
        session: current,
        transaction: here().mode,
        target: tableName(attempted),
        attempted,
        detail,
      })
    }
  }
  function snapshot(view) {
    const state = view ? null : dump(db)
    if (state) state.sequences = [...sequences]
    const pending = Object.entries(sessions)
      .filter(([, s]) => s.mode)
      .map(([name, s]) => [name, s.mode, s.points.map((p) => p.name), s.locks.slice().sort(), s.log])
    return {
      events,
      results,
      session: current,
      owner: pending.map((x) => x[0]).join(' · '),
      points: here().points.map((p) => p.name),
      pending,
      state,
      tables: view ? schemaRows(db) : null,
    }
  }
  return {
    line,
    snapshot,
    close() {
      for (const s of Object.values(sessions)) s.frozen?.close()
    },
  }
}
async function replay(lines, alternate = false, view = false, finance = false) {
  const SQL = await (library ??= init()),
    db = new SQL.Database()
  try {
    db.run(
      "PRAGMA foreign_keys=ON; PRAGMA case_sensitive_like=ON; CREATE TABLE dual(dummy TEXT); INSERT INTO dual VALUES('X');" +
        seed +
        (alternate ? extra : '') +
        (finance ? financeSeed + (alternate ? extraFinance : '') : ''),
    )
    install(db)
    if (finance) decimalTriggers(db, 'ledger')
    const app = engine(db, SQL.Database)
    try {
      for (const line of lines) app.line(line)
      return app.snapshot(view)
    } finally {
      app.close()
    }
  } finally {
    db.close()
  }
}
export function sqlStart(o = {}) {
  const s = lab()
  s.sql = { lines: [], session: 'A', dialect: 'oracle19', finance: !!o.finance }
  s.shellTitle = 'Oracle 19c · 호환 실습기'
  s.brief =
    (o.finance
      ? 'ledger는 분개장, incoming은 수신 명세입니다. 금액은 양수이며 D는 차변, C는 대변입니다. '
      : 'users는 회원, orders는 주문, products는 상품, items는 상세, accounts는 계좌, waits는 대기 관계입니다. ') +
    'Oracle 19c 문법으로 입력하세요. DESC 테이블명으로 열을 확인합니다. 정렬 지시가 없으면 행 순서는 자유입니다. ' +
    (o.note || '')
  s.panel = {
    title: '실습 스키마 · DML 수동 커밋',
    rows: (o.finance ? [...schema, ...financeSchema] : schema).map(([t, v]) => [
      t,
      v
        .split(/, (?=[a-z])/)
        .map((x) => x.split(' ')[0])
        .join(' · '),
    ]),
  }
  s.prompt = '세션 A'
  return s
}
export async function sqlInput(s, line) {
  const q = s.sql,
    t = tab(s)
  if (q.lines.length >= 80) throw Error('과제당 입력 80회까지입니다. 초기화로 다시 시작하세요.')
  print(s, 'in', q.session + ' sql> ' + line)
  q.lines.push(line)
  const r = await replay(q.lines, false, true, q.finance)
  q.session = r.session
  s.prompt = '세션 ' + r.session
  s.panel = {
    title:
      '실습 스키마 · ' +
      (r.owner ? r.owner + ' 트랜잭션 진행 중 ' + r.points.join(' → ') : 'DML 수동 커밋'),
    rows: r.tables,
  }
  let text = '',
    error = ''
  for (const v of r.results) {
    if (v.error) {
      error = v.error
      print(s, 'error', error)
    } else if (v.cols) {
      const rows = [v.cols, ...v.values]
        .map((a) => a.map((x) => (x === null ? 'NULL' : String(x))).join(' | '))
        .join('\n')
      print(s, 'out', v.values.length + '행')
      t.screen.at(-1).table = { cols: v.cols, values: v.values }
      text += rows + '\n'
    } else {
      print(s, 'out', v.msg)
      text += v.msg + '\n'
    }
  }
  t.status = error ? 1 : 0
  return error ? err(error) : ok(text)
}

const relevant = (e, strict) => e.cols?.length || e.op === 'EXPLAIN' || !e.sql || strict
const match = (template, actual, order, alias) => {
  if (!actual || template.session !== actual.session || template.transaction !== actual.transaction)
    return false
  if (template.op === 'EXPLAIN')
    return (
      actual.op === 'EXPLAIN' &&
      same(template.preview, actual.preview) &&
      same(template.plan, actual.plan)
    )
  if (template.cols?.length) {
    if (['LOCK', 'DISPLAY', 'OUTPUT', 'PRINT', 'DESC'].includes(template.op) && template.op !== actual.op)
      return false
    if (
      !actual.cols?.length ||
      template.cols.length !== actual.cols.length ||
      (alias && !same(template.cols, actual.cols))
    )
      return false
    return same(
      order ? template.values : sorted(template.values),
      order ? actual.values : sorted(actual.values),
    )
  }
  if (template.op !== actual.op || template.target !== actual.target || template.detail !== actual.detail)
    return false
  if (template.progress !== undefined && template.progress !== actual.progress) return false
  return true
}
function compare(actual, target, options) {
  const { ordered, alias, steps, syntax } = options
  const required = target.events.filter((e) => relevant(e, steps))
  let done = 0
  for (const e of actual.events) if (required[done] && match(required[done], e, ordered, alias)) done++
  const last = target.events.at(-1)
  const goodLast = !last.cols?.length || match(last, actual.events.at(-1), ordered, alias)
  const successful = actual.events.filter((e) => e.sql || e.op === 'BUSINESS')
  const technique =
    !syntax ||
    (last.cols?.length && syntax.test(codeOnly(last.sql))
      ? syntax.test(codeOnly(actual.events.at(-1)?.sql || ''))
      : successful.some((e) => syntax.test(codeOnly(e.sql || e.attempted))))
  const sameData = same(target.state, actual.state)
  const closed =
    target.owner === actual.owner &&
    target.session === actual.session &&
    same(target.pending, actual.pending)
  const observed =
    done === required.length &&
    (!steps || last.op === actual.events.at(-1)?.op) &&
    goodLast &&
    actual.events.at(-1)?.op !== 'ERROR' &&
    (!last.sql || !!actual.events.at(-1)?.sql)
  return {
    observed,
    technique,
    sameData,
    closed,
    pass: observed && technique && sameData && closed,
    done,
    total: required.length,
  }
}
export function grader(solution, options) {
  const templates = []
  const expected = async (index) => {
    if (!templates[index]) {
      const r = await replay(solution, !!index, false, options.finance)
      if (r.events.some((e) => e.op === 'ERROR') || !r.events.length)
        throw Error('기준 SQL 오류 ' + solution + ' ' + key(r.results))
      templates[index] = r
    }
    return templates[index]
  }
  return async (s) => {
    const lines = s.sql.lines
    if (!lines.length)
      return [
        check('SQL 실행', false, '실행 기록 없음', '스키마에서 대상 열을 먼저 확인하세요.'),
        guard('초기 자료 보존', true, '변경 없음'),
      ]
    const goal = await expected(0),
      result = await replay(lines, false, false, options.finance),
      v = compare(result, goal, options)
    const rows = [
      check(
        '조회·작업 결과',
        v.observed && v.technique,
        v.total
          ? v.done + ' / ' + v.total + ' · ' + (result.events.at(-1)?.op || '실행 전')
          : result.events.at(-1)?.op || '실행 전',
        '결과의 열 순서와 조건, 지정한 기능, 마지막 실행을 확인하세요.',
      ),
    ]
    const changes = [...new Set([...Object.keys(result.state), ...Object.keys(goal.state)])].filter(
      (k) => !same(result.state[k], goal.state[k]),
    )
    rows.push(
      guard(
        '테이블과 데이터 보존',
        v.sameData,
        changes.join(', ') || '목표 상태 일치',
        '변경 범위와 키, 인덱스, 유지할 행을 비교하세요.',
      ),
    )
    rows.push(
      guard(
        '세션과 트랜잭션',
        v.closed,
        result.session + ' · ' + (result.owner ? '진행 중' : '미확정 변경 없음'),
        '작업 중인 세션과 커밋·롤백 여부를 확인하세요.',
      ),
    )
    if (v.pass) {
      const other = compare(await replay(lines, true, false, options.finance), await expected(1), options)
      rows.push(
        check(
          '다른 표본에도 적용',
          other.pass,
          other.pass ? '추가 행과 변경된 잔액에서도 일치' : '표본 변경 시 결과가 다릅니다.',
          '출력값을 직접 쓰지 말고 조건과 열을 이용하세요.',
        ),
      )
    }
    return rows
  }
}
