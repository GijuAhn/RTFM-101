import { strip, splitSQL, parts, literal, fail, toOracleError } from './oracle.js'

// A small interpreter for the anonymous PL/SQL blocks used in the course. No dynamic JS execution.
export function plsql(raw, ctx) {
  const block = strip(raw).match(/^(?:DECLARE\s+([\s\S]*?))?\bBEGIN\s+([\s\S]*?)\bEND\s*;$/i)
  if (!block) fail('PLS-00103: 익명 블록은 BEGIN … END; 로 작성하세요.')
  const vars = new Map()
  const expand = (s) =>
    s.replace(/'(?:''|[^'])*'|[a-z_][\w$#]*(?:[.%][a-z_]\w*)?/gi, (v) =>
      vars.has(v.toUpperCase()) ? literal(vars.get(v.toUpperCase())) : v,
    )
  const expr = (s) => ctx.evalExpr(expand(s))
  const put = (k, v) => vars.set(k.toUpperCase(), v)
  for (const def of splitSQL(block[1] || '')) {
    const m = def.match(
      /^(\w+)\s+(?:NUMBER(?:\(\d+(?:,\d+)?\))?|PLS_INTEGER|VARCHAR2\(\d+\)|DATE|\w+\.\w+%TYPE)(?:\s*:=\s*(.+))?$/is,
    )
    if (!m) fail('PLS-00103: 선언부를 확인하세요.')
    put(m[1], m[2] ? expr(m[2]) : null)
  }
  let budget = 150
  function step(stmt) {
    if (--budget < 0) fail('블록 실행 한도를 초과했습니다.')
    const assign = stmt.match(/^(\w+)\s*:=\s*([\s\S]+)$/)
    if (assign) {
      if (!vars.has(assign[1].toUpperCase())) fail('PLS-00201: identifier must be declared')
      return put(assign[1], expr(assign[2]))
    }
    const out = stmt.match(/^DBMS_OUTPUT\.PUT_LINE\s*\(([\s\S]+)\)$/i)
    if (out) return ctx.out(expr(out[1]))
    const into = stmt.match(/^SELECT\s+(.+?)\s+INTO\s+([\w ,]+)\s+FROM\s+(.+)$/is)
    if (into) {
      const r = ctx.query(expand('SELECT ' + into[1] + ' FROM ' + into[3]))
      if (!r.values.length) fail('ORA-01403: no data found')
      if (r.values.length > 1) fail('ORA-01422: exact fetch returns more than requested number of rows')
      const keys = parts(into[2])
      if (keys.length !== r.cols.length || keys.some((k) => !vars.has(k.toUpperCase())))
        fail('PLS-00394: INTO 대상을 확인하세요.')
      keys.forEach((k, i) => put(k, r.values[0][i]))
      put('SQL%ROWCOUNT', 1)
      return
    }
    const raise = stmt.match(/^RAISE_APPLICATION_ERROR\s*\(\s*-(20\d{3})\s*,\s*(.+)\)$/is)
    if (raise) fail('ORA-' + raise[1] + ': ' + expr(raise[2]))
    if (/^NULL$/i.test(stmt)) return
    if (!/^(INSERT|UPDATE|DELETE|MERGE|SAVEPOINT|COMMIT|ROLLBACK)\b/i.test(stmt))
      fail('PLS-00103: 지원하는 블록 구문을 확인하세요.')
    put('SQL%ROWCOUNT', ctx.run(expand(stmt)).changed ?? null)
  }
  function execute(body) {
    const tokens = splitSQL(body)
    for (let i = 0; i < tokens.length; i++) {
      const stmt = tokens[i]
      const branch = stmt.match(/^IF\s+(.+?)\s+THEN\s+(.+)$/is)
      const loop = stmt.match(/^FOR\s+(\w+)\s+IN\s+(.+?)\s+LOOP\s+(.+)$/is)
      if (!branch && !loop) {
        step(stmt)
        continue
      }
      const end = branch ? /^END\s+IF$/i : /^END\s+LOOP$/i
      const chunks = [branch ? branch[2] : loop[3]]
      while (++i < tokens.length && !end.test(tokens[i])) chunks.push(tokens[i])
      if (i >= tokens.length) fail('PLS-00103: END IF 또는 END LOOP가 필요합니다.')
      if (branch) {
        const [yes, no] = chunks.join(';').split(/;\s*ELSE\s+/i)
        const chosen = expr('CASE WHEN ' + branch[1] + ' THEN 1 ELSE 0 END') ? yes : no
        if (chosen) execute(chosen)
      } else {
        const name = loop[1].toUpperCase()
        const range = loop[2].match(/^(.+)\.\.(.+)$/)
        if (range) {
          const a = +expr(range[1]),
            b = +expr(range[2])
          if (!Number.isInteger(a) || !Number.isInteger(b) || b - a > 100) fail('반복 범위를 확인하세요.')
          for (let j = a; j <= b; j++) {
            put(name, j)
            execute(chunks.join(';'))
          }
          vars.delete(name)
        } else {
          if (!/^\(\s*SELECT\b.+\)$/is.test(loop[2])) fail('PLS-00103: FOR IN (SELECT …) LOOP')
          const r = ctx.query(expand(loop[2].slice(1, -1)))
          for (const row of r.values) {
            r.cols.forEach((k, j) => put(name + '.' + k, row[j]))
            execute(chunks.join(';'))
          }
          r.cols.forEach((k) => vars.delete(name + '.' + k))
        }
      }
    }
  }
  const [main, handlers] = block[2].split(/\bEXCEPTION\s+/i)
  try {
    execute(main)
  } catch (error) {
    const msg = toOracleError(error),
      name = {
        '01403': 'NO_DATA_FOUND',
        '01422': 'TOO_MANY_ROWS',
        '00001': 'DUP_VAL_ON_INDEX',
        '01476': 'ZERO_DIVIDE',
      }[msg.match(/ORA-(\d+)/)?.[1]]
    const match = handlers?.match(/^WHEN\s+(\w+)\s+THEN\s+(.+)$/is)
    if (!match || ![name, 'OTHERS'].includes(match[1].toUpperCase())) throw error
    put('SQLERRM', msg)
    execute(match[2])
  }
}
