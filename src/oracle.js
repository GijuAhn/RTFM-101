// Oracle 19c teaching subset. Only translated SQL reaches the private in-memory database.
export const fail = (message = 'ORA-00933: SQL command not properly ended') => {
  throw Error(message)
}
export const qid = (v) => '"' + v.replaceAll('"', '""') + '"'
export const literal = (v) =>
  v == null ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replaceAll("'", "''") + "'"
export const strip = (sql) =>
  sql
    .replace(/'(?:''|[^'])*'|"(?:""|[^"])*"|--[^\n]*|\/\*[\s\S]*?\*\//g, (x) =>
      x.startsWith("'") || x.startsWith('"') ? x : ' ',
    )
    .trim()
export const codeOnly = (s) =>
  strip(s).replace(/'(?:''|[^'])*'|"(?:""|[^"])*"/g, (x) => ' '.repeat(x.length))
export function splitSQL(s, separator = ';') {
  const out = []
  let begin = 0,
    depth = 0,
    quote = ''
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quote) {
      if (c === quote) {
        if (s[i + 1] === quote) i++
        else quote = ''
      }
    } else if (c === '"' || c === "'") quote = c
    else if (c === '(') depth++
    else if (c === ')') depth--
    else if (!depth && c === separator) {
      out.push(s.slice(begin, i).trim())
      begin = i + 1
    }
  }
  if (quote || depth) fail('ORA-00907: missing right parenthesis')
  out.push(s.slice(begin).trim())
  return out.filter(Boolean)
}
export const parts = (s) => splitSQL(s, ',')
const iso = (d) => d.toISOString().slice(0, 10)
const date = (v) => {
  const d = new Date(String(v).replace(' ', 'T') + (String(v).length === 10 ? 'T00:00:00Z' : 'Z'))
  if (!Number.isFinite(d.getTime()) || iso(d) !== String(v).slice(0, 10))
    fail('ORA-01847: day of month must be between 1 and last day of month')
  return d
}
const plus = (v, n) => iso(new Date(date(v).getTime() + Number(n) * 86400000))
const last = (v) => {
  const d = date(v)
  d.setUTCMonth(d.getUTCMonth() + 1, 0)
  return iso(d)
}
const addMonths = (v, n) => {
  const d = date(v),
    wasLast = last(v) === v,
    day = d.getUTCDate()
  d.setUTCMonth(d.getUTCMonth() + Number(n), 1)
  const end = last(iso(d))
  return wasLast || day > +end.slice(-2) ? end : plus(iso(d), day - 1)
}
function number(v) {
  if (v == null) return null
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(String(v).trim())) fail('ORA-01722: invalid number')
  return +v
}
function toDate(v, fmt) {
  const f = fmt.toUpperCase()
  let input = v
  if (f === 'YYYYMMDD') input = v.slice(0, 4) + '-' + v.slice(4, 6) + '-' + v.slice(6)
  else if (f === 'YYYY/MM/DD') input = v.replaceAll('/', '-')
  else if (!['YYYY-MM-DD', 'YYYY-MM-DD HH24:MI:SS'].includes(f))
    fail('ORA-01821: date format not recognized')
  if ((f.includes('HH24') ? 19 : 10) !== input.length)
    fail('ORA-01861: literal does not match format string')
  date(input)
  return input
}
function toChar(v, format) {
  const fmt = format.toUpperCase()
  if (/^[0-9]{4}-/.test(String(v))) {
    const d = date(v).toISOString()
    if (!/^(?:YYYY|MM|DD|HH24|MI|SS|[-./ :])+$/i.test(fmt)) fail('ORA-01821: date format not recognized')
    return fmt.replace(
      /YYYY|MM|DD|HH24|MI|SS/g,
      (k) =>
        ({
          YYYY: d.slice(0, 4),
          MM: d.slice(5, 7),
          DD: d.slice(8, 10),
          HH24: d.slice(11, 13),
          MI: d.slice(14, 16),
          SS: d.slice(17, 19),
        })[k],
    )
  }
  if (!/^(?:FM)?[09,]+(?:\.[09]+)?$/.test(fmt)) fail('ORA-01481: invalid number format model')
  const mask = fmt.replace(/^FM/, ''),
    [before, after = ''] = mask.split('.')
  const a = Math.abs(number(v)).toFixed(after.length).split('.')
  if (a[0].length > before.replaceAll(',', '').length) return '#'.repeat(mask.length + 1)
  let chunk = a[0].padStart((before.replaceAll(',', '').match(/0+$/) || [''])[0].length, '0')
  if (before.includes(',')) chunk = chunk.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const result = (v < 0 ? '-' : '') + chunk + (a[1] ? '.' + a[1] : '')
  return fmt.startsWith('FM') ? result : result.padStart(mask.length + 1, ' ')
}
export function install(db) {
  const add = (name, fn, nullable = false) => {
    const f = (...args) => (!nullable && args.includes(null) ? null : fn(...args))
    Object.defineProperty(f, 'length', { value: fn.length })
    db.create_function(name, f)
  }
  add('ora_empty', (v) => (v === '' ? null : v))
  add('nvl', (v, b) => v ?? b, true)
  add('nvl2', (v, b, c) => (v == null ? c : b), true)
  for (let size = 3; size <= 10; size++) {
    const f = (v, ...args) => {
      while (args.length >= 2) {
        const [test, value] = args.splice(0, 2)
        if (v === test) return value
      }
      return args[0] ?? null
    }
    Object.defineProperty(f, 'length', { value: size })
    add('decode', f, true)
  }
  add('to_number', number)
  add('to_char', toChar)
  add('to_char', (v) => String(v))
  add('to_date', toDate)
  add('ora_date', (v) => toDate(v, 'YYYY-MM-DD'))
  add('plus_days', plus)
  add('last_day', last)
  add('add_months', addMonths)
  add('months_between', (a, b) => {
    const x = date(a),
      y = date(b)
    return (
      (x.getUTCFullYear() - y.getUTCFullYear()) * 12 +
      x.getUTCMonth() -
      y.getUTCMonth() +
      (a === last(a) && b === last(b) ? 0 : (x.getUTCDate() - y.getUTCDate()) / 31)
    )
  })
  add('lengthb', (v) => new TextEncoder().encode(String(v)).length)
  add('lpad', (v, n, c) => {
    if (n > 2000 || n <= 0 || !c) fail('LPAD 길이 오류')
    return String(v).slice(0, n).padStart(n, c)
  })
  add('rpad', (v, n, c) => {
    if (n > 2000 || n <= 0 || !c) fail('RPAD 길이 오류')
    return String(v).slice(0, n).padEnd(n, c)
  })
  add('regexp_like', (v, re) => {
    if (re.length > 120 || /[()|{}]/.test(re)) fail('단순 문자 클래스만 지원합니다.')
    return new RegExp(re).test(v) ? 1 : 0
  })
  add('trunc', (v) => (typeof v === 'number' ? Math.trunc(v) : iso(date(v))))
  add('trunc', (v, n) => {
    if (typeof v === 'number') return Math.trunc(v * 10 ** n) / 10 ** n
    const d = iso(date(v))
    const value = { MM: d.slice(0, 7) + '-01', YYYY: d.slice(0, 4) + '-01-01', DD: d }[
      String(n).toUpperCase()
    ]
    return value || fail('ORA-01821: date format not recognized')
  })
  add('mod', (x, y) => (y ? x % y : x))
  add('ora_div', (x, y) => (y === 0 ? fail('ORA-01476: divisor is equal to zero') : x / y))
}
function hierarchy(sql) {
  const nested = sql.match(/^(.+?\bFROM\s*\()(\s*SELECT\b[^()]+\bCONNECT\s+BY\b[^()]+)(\).*)$/is)
  if (nested) return nested[1] + hierarchy(nested[2].trim()) + nested[3]
  const levels = sql.match(/^(SELECT\s+.+?\s+FROM\s+)dual\s+CONNECT\s+BY\s+LEVEL\s*<=\s*(\d+)$/is)
  if (levels) {
    if (+levels[2] > 250 || +levels[2] < 1) fail('LEVEL은 1~250입니다.')
    return (
      'WITH RECURSIVE series(level) AS (SELECT 1 UNION ALL SELECT level+1 FROM series WHERE level<' +
      levels[2] +
      ') ' +
      levels[1] +
      'series'
    )
  }
  const tree = sql.match(
    /^SELECT\s+(.+?)\s+FROM\s+(\w+)(?:\s+START WITH\s+(.+?))?\s+CONNECT BY\s+(?:NOCYCLE\s+)?PRIOR\s+(\w+)\s*=\s*(\w+)(\s+ORDER BY\s+.+)?$/is,
  )
  if (!tree) return sql
  const [, fields, table, start, from, to, order] = tree
  const cols = fields.replace(/\bCONNECT_BY_ROOT\s+(\w+)/gi, '_root')
  const root = fields.match(/\bCONNECT_BY_ROOT\s+(\w+)/i)?.[1] || to
  return (
    'WITH RECURSIVE tree AS (SELECT node.*,1 AS level,' +
    root +
    " AS _root,','||rowid||',' AS _seen FROM " +
    table +
    ' node WHERE ' +
    (start || '1') +
    ' UNION ALL SELECT node.*,tree.level+1,tree._root,tree._seen||node.rowid||' +
    " ',' FROM " +
    table +
    ' node JOIN tree ON tree.' +
    from +
    '=node.' +
    to +
    " WHERE instr(tree._seen,','||node.rowid||',')=0) SELECT " +
    cols +
    ' FROM tree' +
    (order || '')
  )
}
function oracleNulls(sql) {
  // Replace the default null placement in both analytic and outer ORDER BY clauses.
  return sql.replace(
    /\border\s+by\s+((?:\w+(?:\.\w+)?(?:\s+(?:ASC|DESC))?(?:\s+NULLS\s+(?:FIRST|LAST))?\s*,\s*)*\w+(?:\.\w+)?(?:\s+(?:ASC|DESC))?(?:\s+NULLS\s+(?:FIRST|LAST))?)(?![.\w(])/gi,
    (_, cols) =>
      'ORDER BY ' +
      cols
        .split(',')
        .map((c) =>
          /\bNULLS\b/i.test(c) ? c : c + (/\bDESC$/i.test(c) ? ' NULLS FIRST' : ' NULLS LAST'),
        )
        .join(','),
  )
}
export function translate(sql, context) {
  const symbols = []
  const word = (v) => '__literal_' + (symbols.push(v) - 1) + '__'
  let t = strip(sql).replace(/'(?:''|[^'])*'|"(?:""|[^"])*"/g, (v) => (v === "''" ? 'NULL' : word(v)))
  if (
    !/^(?:SELECT|WITH|INSERT|UPDATE|DELETE|CREATE\s+(?:UNIQUE\s+)?(?:TABLE|INDEX|VIEW)|DROP\s+(?:TABLE|INDEX|VIEW)|ALTER\s+TABLE)\b/i.test(
      t,
    )
  )
    fail()
  if (
    /\b(?:ATTACH|DETACH|PRAGMA|VACUUM|VIRTUAL|TEMP|TEMPORARY|LOAD_EXTENSION|READFILE|WRITEFILE|RANDOMBLOB|ZEROBLOB|RANDOM|LIMIT|EXCEPT|RECURSIVE|FILTER|REAL|TEXT|ROWID|STRFTIME|CHANGES|IFNULL|GROUP_CONCAT|ON\s+CONFLICT|RETURNING|SQLITE_\w+)\b/i.test(
      t,
    ) ||
    /\bDATE\s*\(|\bADD\s+COLUMN\b|\bVALUES\s*\([^)]*\)\s*,\s*\(|\b(?:FROM|JOIN)\s+\w+\s+AS\b/i.test(t)
  )
    fail()
  if (/^select\b/i.test(t) && !/\bfrom\b/i.test(t))
    fail('ORA-00923: FROM keyword not found where expected')
  // A bare non-aggregate column cannot be selected just because another column is a key.
  const grouped = t.match(
    /^SELECT\s+(.+?)\s+FROM\s+(.+?)\s+GROUP\s+BY\s+(.+?)(?:\s+(?:HAVING|ORDER|FETCH)\b.*)?$/is,
  )
  if (grouped && !/\bSELECT\b/i.test(grouped[1] + grouped[2])) {
    const groupedCols = parts(grouped[3]).map((v) => v.toUpperCase().replace(/^\w+\./, ''))
    for (const field of parts(grouped[1])) {
      const m = field.match(/^(?:\w+\.)?([a-z]\w*)(?:\s+(?:AS\s+)?\w+)?$/i)
      if (m && !groupedCols.includes(m[1].toUpperCase())) fail('ORA-00979: not a GROUP BY expression')
    }
  }
  if (/\bgroup by\s+\d+\b/i.test(t)) fail('ORA-00979: not a GROUP BY expression')
  if (/\bCONNECT BY\b/i.test(t)) {
    t = hierarchy(t)
    if (/\bCONNECT BY\b/i.test(t)) fail('지원하는 계층 쿼리 구문을 확인하세요.')
  }
  t = t
    .replace(/\bMINUS\b/gi, 'EXCEPT')
    .replace(/\bSYSDATE\b/gi, word("'2025-03-31'"))
    .replace(/\bDATE\s+(__literal_\d+__)/gi, 'ora_date($1)')
    .replace(/\b((?:L?TRIM|RTRIM|SUBSTR)\s*\([^()]+\))/gi, 'ora_empty($1)')
    .replace(
      /\b(?:([\w.]*ordered_at|[a-z]\w*date|ora_date\(__literal_\d+__\))|(\bx))\s*([+-])\s*(\d+|level)\b/gi,
      (v, k, x, sign, n) =>
        x && !/\bDATE\s+__literal/i.test(t) ? v : 'plus_days(' + (k || x) + ',' + sign + n + ')',
    )
    .replace(
      /\bLISTAGG\s*\(([^()]+)\)\s*WITHIN\s+GROUP\s*\(\s*ORDER\s+BY\s+([^)]+)\)/gi,
      'group_concat($1 ORDER BY $2)',
    )
    .replace(/\b(\w+)\.(NEXTVAL|CURRVAL)\b/gi, (_, name, mode) => String(context.sequence(name, mode)))
    .replace(/:([a-z]\w*)/gi, (_, name) => word(literal(context.bind(name))))
    .replace(/(\b[\w.]+)\s*\/\s*([\w.]+)(?![\w.(])/g, 'ora_div($1,$2)')
    .replace(/(\b[\w.]+|\))\s*\/\s*(?=[(\w])/g, '$1 * 1.0 / ')
  if (/\brownum\b/i.test(t)) {
    if (!/\b(?:WHERE|AND)\s+rownum\s*(?:<=|<|=)\s*\d+\s*$/i.test(t))
      fail('이 실습은 바깥 쿼리의 ROWNUM 상한만 지원합니다.')
    t = t.replace(
      /\b(WHERE|AND)\s+rownum\s*(<=|<|=)\s*(\d+)\s*$/i,
      (_, w, op, v) => ' LIMIT ' + (op === '=' && +v !== 1 ? 0 : Math.max(0, +v - (op === '<' ? 1 : 0))),
    )
  }
  t = t
    .replace(
      /(?:\boffset\s+(\d+)\s+rows?\s+)?\bfetch\s+(?:first|next)\s+(\d+)\s+rows?\s+only\b/gi,
      (_, offset, n) => 'LIMIT ' + n + (offset ? ' OFFSET ' + offset : ''),
    )
    .replace(/\bOFFSET\s+(\d+)\s+ROWS?$/i, 'LIMIT -1 OFFSET $1')
    .replace(/\b(ALTER TABLE \w+ ADD)\s*\((.+)\)$/i, '$1 $2')
    .replace(
      /\b(NUMBER|VARCHAR2|CHAR)(\s*\([^)]*\))?\s+DEFAULT\s+(\S+)\s+NOT\s+NULL/gi,
      '$1$2 NOT NULL DEFAULT $3',
    )
  if (/^WITH\s+\w+\s*\([^()]+\)\s+AS\s*\(/i.test(t))
    t = t.replace(/(UNION ALL SELECT .+? FROM \w+ WHERE .+?)(\)\s+SELECT)/i, '$1 LIMIT 251$2')
  if (/^(?:SELECT|WITH)/i.test(t)) t = oracleNulls(t)
  return t.replace(/__literal_(\d+)__/g, (_, i) => symbols[i] ?? fail())
}

const result = (cols, values) => ({ cols, values })
export const read = (db, s, original = '') => {
  const st = db.prepare(s)
  const values = []
  try {
    const cols = st.getColumnNames().map((x) => x.toUpperCase())
    if (/^(?:SELECT|WITH)/i.test(original)) {
      const source = original.match(/^SELECT\s+(?:DISTINCT\s+)?(.+?)\s+FROM\b/is)?.[1]
      if (source && !/\bSELECT\b/i.test(source)) {
        const fields = parts(source)
        if (fields.length === cols.length)
          cols.forEach((c, i) => {
            if (/\b(?:ORA_\w+|PLUS_DAYS|GROUP_CONCAT)\(/.test(c)) cols[i] = fields[i].toUpperCase()
          })
      }
    }
    while (st.step()) {
      const row = st.get()
      if (
        values.length >= 250 ||
        JSON.stringify(row).length > 5000 ||
        row.some((v) => v instanceof Uint8Array)
      )
        fail('한 번에 텍스트와 숫자 250행까지 조회할 수 있습니다.')
      values.push(row)
    }
    return result(cols, values)
  } finally {
    st.free()
  }
}
const rows = (db, q) => read(db, q).values
const pragma = (db, fn, t) => rows(db, 'PRAGMA ' + fn + '(' + qid(t) + ')')
export const tables = (db) =>
  rows(
    db,
    "SELECT name,type FROM sqlite_schema WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' AND name<>'dual' ORDER BY rowid",
  )
export const cols = (db, t) => pragma(db, 'table_info', t)
const indices = (db, t) => pragma(db, 'index_list', t)
export function metadata(db, sql, ctx) {
  const dict = {
    user_tables: ['table_name'],
    user_views: ['view_name'],
    user_tab_columns: ['table_name', 'column_name', 'data_type', 'nullable', 'column_id'],
    user_indexes: ['index_name', 'table_name', 'uniqueness'],
    user_ind_columns: ['index_name', 'table_name', 'column_name', 'column_position'],
    user_constraints: ['table_name', 'constraint_type', 'status'],
    user_sequences: ['sequence_name', 'increment_by'],
  }
  const matches = Object.keys(dict).filter((name) =>
    new RegExp('\\b' + name + '\\b', 'i').test(codeOnly(sql)),
  )
  if (!matches.length) return sql
  const data = Object.fromEntries(matches.map((k) => [k, []]))
  for (const [table, type] of tables(db)) {
    const name = table.toUpperCase()
    if (type === 'table') data.user_tables?.push([name])
    else data.user_views?.push([name])
    for (const [i, k, kind, nn, , pk] of cols(db, table)) {
      data.user_tab_columns?.push([
        name,
        k.toUpperCase(),
        kind.split('(')[0].toUpperCase(),
        nn || pk ? 'N' : 'Y',
        i + 1,
      ])
      if (nn && !pk) data.user_constraints?.push([name, 'C', 'ENABLED'])
    }
    for (const [, , ref] of pragma(db, 'foreign_key_list', table))
      if (ref) data.user_constraints?.push([name, 'R', 'ENABLED'])
    for (const [, idx, unique, origin] of indices(db, table)) {
      if (origin !== 'c') {
        data.user_constraints?.push([name, origin === 'pk' ? 'P' : 'U', 'ENABLED'])
        continue
      }
      data.user_indexes?.push([idx.toUpperCase(), name, unique ? 'UNIQUE' : 'NONUNIQUE'])
      for (const [i, , col] of pragma(db, 'index_info', idx))
        data.user_ind_columns?.push([idx.toUpperCase(), name, col?.toUpperCase(), i + 1])
    }
  }
  for (const [key, v] of ctx.sequences) data.user_sequences?.push([key, v.inc])
  const ctes = matches.map(
    (k) =>
      k +
      '(' +
      dict[k].join(',') +
      ') AS (' +
      (data[k].length
        ? data[k].map((row) => 'SELECT ' + row.map(literal).join(',')).join(' UNION ALL ')
        : 'SELECT ' + dict[k].map(() => 'NULL').join(',') + ' WHERE 0') +
      ')',
  )
  return 'WITH ' + ctes.join(',') + ' ' + sql
}
export function explain(db, sql) {
  const preview = read(db, sql)
  const plan = rows(db, 'EXPLAIN QUERY PLAN ' + sql).map(([, , , raw], i) => {
    const text = raw.toUpperCase()
    const index = text.match(/\bINDEX (\w+)/)?.[1],
      table = text.match(/(?:SEARCH|SCAN) (\w+)/)?.[1] || ''
    const op = index
      ? text.startsWith('SCAN')
        ? 'INDEX FULL SCAN'
        : 'INDEX RANGE SCAN'
      : /TEMP B-TREE/.test(text)
        ? 'SORT'
        : text.startsWith('SEARCH')
          ? 'ROW LOOKUP'
          : 'TABLE ACCESS FULL'
    return [i, op, index || table, text.includes('COVERING') ? 'INDEX ONLY' : null]
  })
  return { preview, plan: result(['ID', 'OPERATION (실습 모형)', 'OBJECT_NAME', 'NOTE'], plan) }
}
export const toOracleError = (err) => {
  const msg = err.message || String(err)
  if (/UNIQUE constraint/.test(msg))
    return 'ORA-00001: unique constraint violated · ' + msg.split(': ')[1].toUpperCase()
  if (/NOT NULL constraint/.test(msg))
    return 'ORA-01400: cannot insert NULL into ' + msg.split(': ')[1].toUpperCase()
  if (/CHECK constraint/.test(msg)) return 'ORA-02290: check constraint violated'
  if (/FOREIGN KEY/.test(msg)) return 'ORA-02291: integrity constraint violated - parent key not found'
  if (/no such table/.test(msg)) return 'ORA-00942: table or view does not exist'
  if (/no such column|no such function/.test(msg)) return 'ORA-00904: invalid identifier'
  if (/already exists/.test(msg)) return 'ORA-00955: name is already used by an existing object'
  if (/syntax error|incomplete input|near "/.test(msg)) return 'ORA-00933: SQL command not properly ended'
  return msg
}
