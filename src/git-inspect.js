import { path, own, ok, err } from './model.js'
import { history, files, changed } from './git.js'

const inPath = (k, scope) =>
  !scope.length || scope.some((x) => x === '' || k === x || k.startsWith(x + '/'))
function wildcard(pat, name) {
  let i = 0,
    j = 0,
    star = -1,
    base = 0
  while (j < name.length) {
    if (pat[i] === '?' || pat[i] === name[j]) {
      i++
      j++
    } else if (pat[i] === '*') {
      star = i++
      base = j
    } else if (star >= 0) {
      i = star + 1
      j = ++base
    } else return false
  }
  while (pat[i] === '*') i++
  return i === pat.length
}
// Root .gitignore, ordered rules, path components and directory-only patterns.
export function ignored(f, k) {
  const patterns = (f['.gitignore'] || '').split('\n')
  const parts = k.split('/')
  for (let n = 1; n <= parts.length; n++) {
    let match = null
    for (const [i, line] of patterns.entries()) {
      const rule = line.trim()
      if (!rule || rule.startsWith('#') || (rule.endsWith('/') && n === parts.length)) continue
      const raw = rule.replace(/^!/, '').replace(/\/$/, '')
      const components = raw.includes('/') ? parts.slice(0, n) : [parts[n - 1]]
      const glob = raw.replace(/^\//, '').split('/')
      if (glob.length === components.length && glob.every((p, j) => wildcard(p, components[j])))
        match = rule.startsWith('!') ? null : { rule, line: i + 1 }
    }
    if (match) return match
  }
  return null
}
const split = (s) => (s ? s.replace(/\n$/, '').split('\n') : [])
function blame(g, id, k) {
  const chain = []
  for (let oid = id; oid; oid = g.commits[oid].parents[0]) chain.unshift(oid)
  let prev = []
  for (const oid of chain) {
    const lines = split(files(g, oid)[k])
    if ((prev.length + 1) * (lines.length + 1) > 250000) throw Error('blame: file too large')
    const lcs = Array.from({ length: prev.length + 1 }, () => new Uint16Array(lines.length + 1))
    for (let i = prev.length - 1; i >= 0; i--)
      for (let j = lines.length - 1; j >= 0; j--)
        lcs[i][j] =
          prev[i].line === lines[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
    let i = 0,
      j = 0
    const next = lines.map((line) => ({ line, oid }))
    while (i < prev.length && j < lines.length) {
      if (prev[i].line === lines[j]) next[j++] = prev[i++]
      else if (lcs[i + 1][j] >= lcs[i][j + 1]) i++
      else j++
    }
    prev = next
  }
  return prev
}
export function inspect(ctx) {
  const { cmd, a, f, g, w, root, cwd, id, tell, ref } = ctx
  const rel = (x) => {
    const p = path(cwd, x)
    if (p !== root && !p.startsWith(root + '/')) throw Error('outside repository')
    return p.slice(root.length + 1)
  }
  const result = (out, info = {}, code = 0) => {
    tell('inspectGit', { command: cmd, out, ...info, code })
    return { stdout: out, stderr: '', exitCode: code }
  }
  const fail = () => err('git ' + cmd + ': unsupported arguments', 129)
  if (cmd === 'branch' && ['-d', '--delete', '--merged', '--no-merged'].includes(a[0])) {
    const listed = a[0].includes('merged')
    if (a.length > 2 || (!listed && a.length !== 2)) return fail()
    const reachable = history(g, listed && a[1] ? ref(a[1]) : id)
    if (listed) {
      const names = Object.keys(g.refs)
        .filter((n) => reachable.includes(g.refs[n]) === (a[0] === '--merged'))
        .sort()
      return result(names.map((n) => (w.branch === n ? '* ' : '  ') + n + '\n').join(''), {
        names,
        merged: a[0] === '--merged',
      })
    }
    const n = a[1]
    if (
      !own(g.refs, n) ||
      Object.values(g.trees).some((t) => t.branch === n) ||
      !reachable.includes(g.refs[n])
    )
      return err('branch is in use, unknown or not fully merged')
    delete g.refs[n]
    delete g.upstream[n]
    return ok('Deleted branch ' + n + '\n')
  }
  if (cmd === 'check-ignore') {
    if (a.some((x) => x.startsWith('-') && !['--', '-v', '--verbose'].includes(x))) return fail()
    const names = a.filter((x) => !x.startsWith('-')).map(rel)
    if (!names.length) return fail()
    const verbose = a.includes('-v') || a.includes('--verbose')
    let out = ''
    for (const k of names) {
      const rule = ignored(f, k)
      if (rule && !own(w.index, k))
        out += (verbose ? '.gitignore:' + rule.line + ':' + rule.rule + '\t' : '') + k + '\n'
    }
    return result(out, { verbose }, out ? 0 : 1)
  }
  if ((cmd === 'ls-files' && a[0] !== '-u') || cmd === 'clean') {
    const clean = cmd === 'clean'
    const options = new Set(),
      scope = []
    let paths = false
    for (const x of a) {
      if (paths || !x.startsWith('-')) {
        scope.push(rel(x))
        continue
      }
      if (x === '--') {
        paths = true
        continue
      }
      const flags =
        {
          '--others': 'o',
          '--cached': 'c',
          '--deleted': 'd',
          '--modified': 'm',
          '--ignored': 'i',
          '--exclude-standard': 'e',
          '--dry-run': 'n',
          '--force': 'f',
        }[x] || x.slice(1)
      if (!(clean ? /^[ndfxX]+$/ : /^[ocdmie]+$/).test(flags)) return fail()
      for (const ch of flags) options.add(ch)
    }
    const has = (x) => options.has(x)
    if (clean && ((!has('n') && !has('f')) || (has('x') && has('X'))))
      return err('git clean: use -n to preview or -f to remove selected untracked files')
    let names = []
    const untracked = Object.keys(f).filter((k) => !own(w.index, k) && inPath(k, scope))
    if (clean) {
      names = untracked.filter(
        (k) =>
          (has('d') ||
            scope.length ||
            !k.includes('/') ||
            Object.keys(w.index).some((n) => n.startsWith(k.slice(0, k.lastIndexOf('/') + 1)))) &&
          (has('x') || (has('X') ? !!ignored(f, k) : !ignored(f, k))),
      )
      if (!has('n')) for (const k of names) delete f[k]
      return result(
        names
          .sort()
          .map((k) => (has('n') ? 'Would remove ' : 'Removing ') + k + '\n')
          .join(''),
        { names, dry: has('n'), scope },
      )
    }
    if (has('o')) names.push(...untracked.filter((k) => !has('e') || !!ignored(f, k) === has('i')))
    if (has('c') || !has('o'))
      names.push(
        ...Object.keys(w.index).filter(
          (k) =>
            inPath(k, scope) &&
            ((!has('d') && !has('m')) || (has('d') && !own(f, k)) || (has('m') && f[k] !== w.index[k])),
        ),
      )
    return result(
      names
        .sort()
        .map((k) => k + '\n')
        .join(''),
      { names, others: has('o'), ignored: has('i') },
    )
  }
  if (cmd === 'grep') {
    const flags = new Set()
    let i = 0
    while (a[i]?.startsWith('-')) {
      const x = a[i++]
      if (x === '--') break
      if (x === '--cached') flags.add('cached')
      else if (/^-[Filn]+$/.test(x)) for (const c of x.slice(1)) flags.add(c)
      else return fail()
    }
    const pattern = a[i++]
    if (!pattern || (!flags.has('F') && /[.*+?()[\]{}^$\\|]/.test(pattern))) return fail()
    if (a[i] === '--') i++
    const scope = a.slice(i).map(rel),
      cached = flags.has('cached')
    const norm = (x) => (flags.has('i') ? x.toLowerCase() : x)
    const lines = []
    for (const k of Object.keys(w.index).sort())
      if (inPath(k, scope)) {
        const rows = split((cached ? w.index : f)[k])
        for (const [j, line] of rows.entries())
          if (norm(line).includes(norm(pattern))) {
            lines.push(k + (flags.has('l') ? '' : ':' + (flags.has('n') ? j + 1 + ':' : '') + line))
            if (flags.has('l')) break
          }
      }
    return result(lines.map((x) => x + '\n').join(''), { cached, pattern }, lines.length ? 0 : 1)
  }
  if (cmd === 'blame') {
    const args = [...a]
    let first = 1,
      last = Infinity
    if (args[0] === '-L') {
      args.shift()
      const range = args.shift()?.match(/^(\d+),(\d+)$/)
      if (!range || +range[1] < 1 || +range[2] < +range[1]) return fail()
      first = +range[1]
      last = +range[2]
    }
    const oid = args.length > 1 && args[0] !== '--' ? ref(args.shift()) : id
    if (args[0] === '--') args.shift()
    if (args.length !== 1) return fail()
    const k = rel(args[0])
    if (!own(files(g, oid), k)) return err('no such path in revision')
    const rows = blame(g, oid, k).slice(first - 1, last)
    if (!rows.length) return err('invalid line range')
    return result(
      rows
        .map(
          ({ oid, line }, j) =>
            oid + ' (' + g.commits[oid].author + ' ' + (j + first) + ') ' + line + '\n',
        )
        .join(''),
      { k, first, ids: rows.map((x) => x.oid) },
    )
  }
  if (cmd === 'diff' && a.includes('--stat')) {
    const cached = a.includes('--cached') || a.includes('--staged')
    if (a.some((x) => !['--cached', '--staged', '--stat'].includes(x))) return fail()
    const left = cached ? files(g, id) : w.index,
      right = cached ? w.index : f
    const names = changed(left, right).filter((k) => cached || own(left, k))
    let added = 0,
      removed = 0
    const lines = names.map((k) => {
      const before = split(left[k]),
        after = split(right[k])
      let row = new Uint16Array(after.length + 1)
      if (before.length * after.length > 250000) throw Error('diff: file too large')
      for (const old of before) {
        const next = new Uint16Array(row.length)
        for (let j = 0; j < after.length; j++)
          next[j + 1] = old === after[j] ? row[j] + 1 : Math.max(row[j + 1], next[j])
        row = next
      }
      const delta = after.length - row.at(-1),
        del = before.length - row.at(-1)
      added += delta
      removed += del
      return (
        k +
        ' | ' +
        (delta + del) +
        ' ' +
        '+'.repeat(Math.min(delta, 40)) +
        '-'.repeat(Math.min(del, 40)) +
        '\n'
      )
    })
    return result(
      names.length
        ? lines.join('') +
            names.length +
            ' files changed, ' +
            added +
            ' insertions(+), ' +
            removed +
            ' deletions(-)\n'
        : '',
      { cached, names, added, removed },
    )
  }
}
