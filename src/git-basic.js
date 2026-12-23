import { ignored } from './git-inspect.js'
import { same, own, keys, ok, err, tab, path } from './model.js'
import { resolve, files, changed, set, history, finish } from './git.js'
const lines = (s) => (s === undefined ? [] : s.replace(/\n$/, '').split('\n'))
const match = (k, list) => !list.length || list.some((x) => !x || x === k || k.startsWith(x + '/'))
export function patch(a, b, k) {
  const A = lines(a[k]),
    B = lines(b[k])
  const indexes = Array.from({ length: Math.max(A.length, B.length) }, (_, i) => i).filter(
    (i) => A[i] !== B[i],
  )
  const hunks = []
  for (const i of indexes) {
    const last = hunks.at(-1)
    if (!last || i - last.at(-1) > 6) hunks.push([i])
    else last.push(i)
  }
  return hunks.map((idx) => ({
    k,
    idx,
    text:
      'diff --git a/' +
      k +
      ' b/' +
      k +
      '\n@@ -' +
      (idx[0] + 1) +
      ' +' +
      (idx[0] + 1) +
      ' @@\n' +
      idx
        .flatMap((i) => [A[i] !== undefined ? '-' + A[i] : null, B[i] !== undefined ? '+' + B[i] : null])
        .filter((x) => x !== null)
        .join('\n') +
      '\n',
  }))
}
function nextPatch(s) {
  const p = tab(s).patch
  if (!p.items.length) {
    tab(s).patch = null
    return ok('패치 선택 종료\n')
  }
  return ok(p.items[0].text + 'Stage this hunk [y,n,q,a,d,?]? ')
}
export function choose(s, answer) {
  const p = tab(s).patch,
    w = s.git.trees[p.root]
  if (!['y', 'n', 'q', 'a', 'd'].includes(answer))
    return err('y 선택 · n 건너뛰기 · q 종료 · a 나머지 선택 · d 나머지 건너뛰기')
  do {
    const { k, idx } = p.items.shift()
    if (['y', 'a'].includes(answer)) {
      const l = lines(w.index[k]),
        b = lines(p.target[k])
      for (const i of idx) l[i] = b[i]
      set(
        w.index,
        k,
        p.target[k] === undefined
          ? undefined
          : l.filter((x) => x !== undefined).join('\n') + (p.target[k].endsWith('\n') ? '\n' : ''),
      )
    }
  } while (p.items.length && answer === 'a')
  if (['d', 'q'].includes(answer)) p.items = []
  return nextPatch(s)
}
function decoration(g, w, oid) {
  const labels = []
  for (const [name, id] of Object.entries(g.refs))
    if (id === oid) labels.push(w.branch === name ? 'HEAD -> ' + name : name)
  if (!w.branch && w.detached === oid) labels.unshift('HEAD')
  for (const [name, id] of Object.entries(g.tags)) if (id === oid) labels.push('tag: ' + name)
  for (const [name, id] of Object.entries(g.tracking)) if (id === oid) labels.push(name)
  return labels.length ? ' (' + labels.join(', ') + ')' : ''
}
export function basic(ctx) {
  const { s, g, w, root, cwd, id, base, f, ref, tell, cmd, a } = ctx
  const has = (...args) => args.some((x) => a.includes(x))
  const rel = (x) => {
    const p = path(cwd, x)
    if (p !== root && !p.startsWith(root + '/')) throw Error('outside repository')
    return p.slice(root.length + 1)
  }
  const unsupported = () => err('usage: git ' + cmd + ' · 지원하지 않는 인자입니다.', 129)
  const positional = (flags) => {
    if (a.some((x) => x.startsWith('-') && x !== '--' && !flags.includes(x)))
      throw Error('unsupported option')
    return a.filter((x) => !x.startsWith('-'))
  }
  const pending = w.pending
  if (cmd === 'restore')
    for (const pair of ['-SW', '-WS']) if (a.includes(pair)) a.splice(a.indexOf(pair), 1, '-S', '-W')
  if (cmd === 'status') {
    const list = positional([
      '-s',
      '--short',
      '--porcelain',
      '-sb',
      '-bs',
      '-b',
      '--branch',
      '--ignored',
    ]).map(rel)
    const state = (x, y, k) => (x[k] === y[k] ? ' ' : !own(x, k) ? 'A' : !own(y, k) ? 'D' : 'M')
    const rows = []
    for (const k of keys(base, w.index, f)) {
      if (!match(k, list)) continue
      if (!own(base, k) && !own(w.index, k) && ignored(f, k)) {
        if (has('--ignored')) rows.push('!! ' + k)
        continue
      }
      const c = pending?.conflicts[k]
      let code = c
        ? c.ours === undefined
          ? 'DU'
          : c.theirs === undefined
            ? 'UD'
            : 'UU'
        : !own(w.index, k) && !own(base, k)
          ? '??'
          : state(base, w.index, k) + state(w.index, f, k)
      if (code !== '  ') rows.push(code + ' ' + k)
    }
    const short = has('-s', '--short', '-sb', '-bs', '--porcelain')
    const withBranch = has('-sb', '-bs', '-b', '--branch')
    tell('status', { rows, short, withBranch, branch: w.branch })
    const intro = short
      ? withBranch
        ? '## ' + w.branch + '\n'
        : ''
      : 'On branch ' +
        (w.branch || 'HEAD detached') +
        '\n' +
        (!id ? 'No commits yet\n' : '') +
        (pending ? pending.kind + ' in progress\n' : '') +
        'XY · X index / Y working tree / ?? untracked\n'
    return ok(
      intro +
        (rows.length ? rows.join('\n') + '\n' : short ? '' : 'nothing to commit, working tree clean\n'),
    )
  }
  if (cmd === 'rev-parse') {
    if (a.length !== 1) return unsupported()
    if (has('--show-toplevel')) {
      tell('root')
      return ok(root + '\n')
    }
    return ok(ref(a[0]) + '\n')
  }
  if (
    ['add', 'restore', 'reset', 'rm', 'checkout'].includes(cmd) &&
    !(cmd === 'reset' && (has('--hard', '--soft') || (has('--mixed') && a.length <= 2))) &&
    !(
      cmd === 'checkout' &&
      !has('--', '--ours', '--theirs') &&
      ((a.length === 1 && resolve(g, w, a[0])) || has('-b', '-B'))
    )
  ) {
    let src
    const args = []
    for (let i = 0; i < a.length; i++) {
      const x = a[i]
      if (x.startsWith('--source=')) src = ref(x.slice(9))
      else if (x === '--source' || (x === '-s' && cmd === 'restore')) src = ref(a[++i])
      else if (!x.startsWith('-')) args.push(x)
      else if (!(
        {
          add: ['-A', '--all', '-f', '--force', '-p', '--patch', '-u', '--update'],
          restore: ['--staged', '-S', '--worktree', '-W', '--ours', '--theirs'],
          checkout: ['--ours', '--theirs'],
          reset: ['--mixed'],
          rm: ['--cached', '-f', '-r'],
        }[cmd].includes(x) || x === '--'
      ))
        return unsupported()
    }
    if (['checkout', 'reset'].includes(cmd) && args[0] && resolve(g, w, args[0])) src = ref(args.shift())
    const list = args.map(rel)
    if (!list.length && cmd !== 'reset' && !has('-A', '--all', '-u', '--update', '-p', '--patch'))
      return unsupported()
    const selected = keys(base, w.index, f, files(g, src), pending?.conflicts || {}).filter(
      (k) =>
        match(k, list) &&
        (!has('-u', '--update') || own(w.index, k)) &&
        (cmd !== 'add' || own(w.index, k) || has('-f', '--force') || !ignored(f, k)),
    )
    if (list.some((x) => !selected.some((k) => match(k, [x]))))
      return err('fatal: pathspec did not match any files')
    if (cmd === 'add' && has('-p', '--patch')) {
      const items = selected.filter((k) => own(w.index, k)).flatMap((k) => patch(w.index, f, k))
      if (!items.length) return ok('No changes.\n')
      tab(s).patch = { items, root, target: f }
      return nextPatch(s)
    }
    for (const k of selected) {
      const conflict = pending?.conflicts[k]
      if (cmd === 'add') {
        set(w.index, k, f[k])
        if (conflict) delete pending.conflicts[k]
      } else if (cmd === 'rm') {
        if (!has('--cached')) delete f[k]
        delete w.index[k]
        if (conflict) delete pending.conflicts[k]
      } else if (has('--ours', '--theirs')) {
        if (!conflict) throw Error('path is not unmerged')
        set(f, k, has('--ours') ? conflict.ours : conflict.theirs)
      } else {
        const staged = has('--staged', '-S') || cmd === 'reset' || (cmd === 'checkout' && src)
        const from = src ? files(g, src) : staged ? base : w.index
        if (staged) set(w.index, k, from[k])
        if (!staged || has('-W', '--worktree') || cmd === 'checkout') set(f, k, from[k])
      }
    }
    return ok()
  }
  if (cmd === 'commit') {
    let msg = '',
      all = false
    for (let i = 0; i < a.length; i++) {
      const x = a[i]
      if (['-am', '-m', '--message'].includes(x)) {
        msg = a[++i]
        if (x === '-am') all = true
      } else if (x === '-a' || x === '--all') all = true
      else if (!['--amend', '--no-edit', '--only', '-o'].includes(x)) return unsupported()
    }
    if (all) for (const k of Object.keys(w.index)) set(w.index, k, f[k])
    if (has('--amend')) {
      if (!id || pending) return err('cannot amend')
      const last = g.commits[id]
      if (!msg && has('--no-edit')) msg = last.msg
      if (!msg) return err('supply a message with -m or use --no-edit')
      return ctx.amend(msg, has('--only', '-o') ? base : w.index, last)
    }
    msg ||= pending ? 'Merge changes' : ''
    if (!msg) return err('Aborting commit due to empty commit message. Use -m "message".')
    if (!pending && same(base, w.index)) return err('nothing to commit')
    return ok('[' + w.branch + ' ' + finish(g, w, msg) + '] ' + msg + '\n')
  }
  if (cmd === 'diff') {
    const before = a.includes('--') ? a.slice(0, a.indexOf('--')) : a
    const args = positional([
      '--cached',
      '--staged',
      '--name-only',
      '--name-status',
      '--stat',
      '--ours',
      '--theirs',
    ])
    const refs = [],
      paths = []
    for (const x of args) {
      if (before.includes(x) && x.includes('..')) refs.push(...x.split('..').map((v) => ref(v || 'HEAD')))
      else if (before.includes(x) && resolve(g, w, x)) refs.push(ref(x))
      else paths.push(rel(x))
    }
    if (refs.length > 2) return unsupported()
    const staged = has('--staged', '--cached')
    const left = refs[0] ? files(g, refs[0]) : staged ? base : { ...w.index }
    if (!staged && !refs.length)
      for (const [k, v] of Object.entries(pending?.conflicts || {}))
        set(left, k, has('--theirs') ? v.theirs : v.ours)
    const right = refs[1] ? files(g, refs[1]) : staged ? w.index : f
    const names = changed(left, right).filter(
      (k) => match(k, paths) && (staged || refs[1] || own(left, k) || own(w.index, k)),
    )
    const out = names
      .map((k) =>
        has('--name-only')
          ? k + '\n'
          : has('--name-status', '--stat')
            ? (!own(left, k) ? 'A' : !own(right, k) ? 'D' : 'M') + '\t' + k + '\n'
            : patch(left, right, k)
                .map((h) => h.text)
                .join(''),
      )
      .join('')
    tell('diff', {
      refs,
      staged,
      paths,
      names,
      out,
      nameStatus: has('--name-status'),
      side: has('--theirs') ? 'theirs' : 'ours',
    })
    return ok(out)
  }
  if (cmd === 'show' && a[0]?.includes(':')) {
    const [rev, k] = a[0].split(':')
    const which = { 1: 'base', 2: 'ours', 3: 'theirs' }
    const x = a[0].startsWith(':') ? a[0].slice(1).split(':') : null
    const source =
      x && x.length === 2
        ? pending?.conflicts[x[1]]?.[which[x[0]]]
        : rev
          ? files(g, ref(rev))[k]
          : w.index[k]
    if (source === undefined) return err('fatal: path does not exist in specified revision')
    tell('blob', { rev: rev ? ref(rev) : null, k: x?.[1] || k, side: which[x?.[0]], source })
    return ok(source)
  }
  if (['show', 'log'].includes(cmd)) {
    const opts = [
      '--oneline',
      '--graph',
      '--all',
      '--decorate',
      '--name-only',
      '--name-status',
      '-p',
      '--patch',
      '--follow',
      '--stat',
      '--left-right',
      '--cherry-pick',
      '--reverse',
      '--no-merges',
      '-i',
      '--regexp-ignore-case',
    ]
    const args = [],
      paths = []
    let limit = 100,
      pick = '',
      author = '',
      grep = '',
      inPaths = false
    for (let i = 0; i < a.length; i++) {
      const x = a[i]
      if (x === '--') inPaths = true
      else if (inPaths) paths.push(rel(x))
      else if (x.startsWith('--author=')) author = x.slice(9)
      else if (x.startsWith('--grep=')) grep = x.slice(7)
      else if (x === '--author') author = a[++i]
      else if (x === '--grep') grep = a[++i]
      else if (x === '-n') limit = Number(a[++i])
      else if (/^-n?\d+$/.test(x)) limit = Number(x.replace(/^-n?/, ''))
      else if (x.startsWith('-S')) pick = x.slice(2) || a[++i]
      else if (!x.startsWith('-')) {
        if (resolve(g, w, x) || x.includes('..')) args.push(x)
        else paths.push(rel(x))
      } else if (!opts.includes(x)) return unsupported()
    }
    if (!Number.isInteger(limit) || limit <= 0) return unsupported()
    if (cmd === 'show' && paths.length && !args.length && !a.includes('--'))
      return err('fatal: unknown revision or path')
    if (!id && !args.length) return err('fatal: your current branch does not have any commits yet')
    const spec = args[0] || 'HEAD'
    const [L, R] = spec.split(/\.{2,3}/)
    const left = history(g, ref(L || 'HEAD')),
      right = R === undefined ? [] : history(g, ref(R || 'HEAD'))
    const triple = spec.includes('...')
    let ids = has('--all')
      ? [
          ...new Set(
            [...Object.values(g.refs), ...Object.values(g.tracking)].flatMap((x) => history(g, x)),
          ),
        ]
      : cmd === 'show'
        ? [left[0]]
        : R === undefined
          ? left
          : [
              ...(triple ? left.filter((x) => !right.includes(x)) : []),
              ...right.filter((x) => !left.includes(x)),
            ]
    if (has('--cherry-pick')) ids = ctx.unique(ids, left, right)
    if (has('--reverse')) ids.reverse()
    let out = ''
    const shown = []
    for (const oid of ids) {
      const c = g.commits[oid],
        b = files(g, c.parents[0]),
        f = c.files
      const names = changed(b, f).filter(
        (k) =>
          match(k, paths) &&
          (!pick || (b[k] || '').split(pick).length !== (f[k] || '').split(pick).length),
      )
      const norm = (t) => (has('-i', '--regexp-ignore-case') ? t.toLowerCase() : t)
      if (
        !norm(c.author).includes(norm(author)) ||
        !norm(c.msg).includes(norm(grep)) ||
        (has('--no-merges') && c.parents.length > 1)
      )
        continue
      if (names.length || (!paths.length && !pick)) {
        shown.push(oid)
        out +=
          (has('--left-right') ? (left.includes(oid) ? '<' : '>') : '') +
          (has('--graph') ? '* ' : '') +
          oid +
          (has('--decorate') ? decoration(g, w, oid) : '') +
          ' ' +
          c.msg +
          (has('--graph') ? ' [parents ' + (c.parents.join(' ') || 'root') + ']' : '') +
          '\n'
        if (has('--name-only', '--name-status', '--stat'))
          out += names
            .map(
              (k) =>
                (has('--name-status') ? (!own(b, k) ? 'A' : !own(f, k) ? 'D' : 'M') + '\t' : '') +
                k +
                '\n',
            )
            .join('')
        if (has('-p', '--patch') || (cmd === 'show' && !has('--name-only', '--name-status', '--stat')))
          out += names
            .flatMap((k) => patch(b, f, k))
            .map((h) => h.text)
            .join('')
        if (shown.length >= limit) break
      }
      if (has('--follow') && paths.length === 1 && own(f, paths[0]) && !own(b, paths[0])) {
        const old = Object.keys(b).find((k) => !own(f, k) && b[k] === f[paths[0]])
        if (old) paths[0] = old
      }
    }
    tell('log', {
      shown,
      author,
      grep,
      out,
      spec,
      detail:
        cmd === 'show' ||
        has('-p', '--patch', '--name-only', '--name-status', '--stat') ||
        paths.length > 0,
      unique: has('--cherry-pick'),
      graph: has('--graph'),
      oneline: has('--oneline'),
      patch: has('-p', '--patch'),
      all: has('--all'),
      decorated: has('--decorate'),
      pick,
      paths,
      limit,
    })
    return ok(out)
  }
}
