import { ignored } from './git-inspect.js'
import { path, copy, own, ok, err, event, same } from './model.js'
import { branchName, arrive } from './git-team.js'
import {
  changed,
  writeTree,
  files,
  head,
  readTree,
  combine,
  tree,
  history,
  rootOf,
  set,
  move,
} from './git.js'
function replaceTree(actual, target) {
  for (const k of changed(actual, target)) set(actual, k, target[k])
}
function stash({ g, w, id, a, f, base, tell }) {
  const args = a.slice()
  const op = args.shift() || 'push'
  if (op === 'list') {
    tell('stashList', { names: g.stash.map((x) => x.msg) })
    return ok(g.stash.map((x, i) => 'stash@{' + i + '}: On ' + x.branch + ': ' + x.msg + '\n').join(''))
  }
  if (['apply', 'pop', 'show', 'drop'].includes(op)) {
    const indexed = args.includes('--index')
    const name = args.filter((x) => x !== '--index')[0] || 'stash@{0}'
    const m = name.match(/^stash@\{(\d+)\}$/)
    if (!m || !g.stash[+m[1]]) return err('error: invalid stash reference')
    const n = +m[1],
      x = g.stash[n]
    if (op === 'show') return ok(changed(files(g, x.id), x.f).join('\n') + '\n')
    if (op !== 'drop') {
      const b = files(g, x.id)
      const combined = combine(b, f, x.f, 'Stashed changes')
      const staged = combine(b, w.index, x.index, 'Stashed changes')
      if (Object.keys(combined.conflicts).length || (indexed && Object.keys(staged.conflicts).length))
        return err('error: stash conflicts with local changes')
      replaceTree(f, combined.result)
      if (indexed) w.index = staged.result
      tell('stashApply', { key: x.msg, indexed })
    }
    if (op !== 'apply') g.stash.splice(n, 1)
    return ok('Dropped or restored ' + name + '\n')
  }
  if (!['push', 'save'].includes(op)) return err('unsupported stash operation')
  const include = args.includes('-u') || args.includes('--include-untracked')
  const msg = args.includes('-m') ? args[args.indexOf('-m') + 1] : 'WIP on ' + w.branch
  const saved = { ...f }
  for (const k of Object.keys(saved))
    if ((!include || ignored(f, k)) && !own(w.index, k) && !own(base, k)) delete saved[k]
  if (same(base, saved) && same(base, w.index)) return ok('No local changes to save\n')
  g.stash.unshift({ id, branch: w.branch, msg, index: copy(w.index), f: saved })
  for (const k of changed(saved, base)) set(f, k, base[k])
  w.index = { ...base }
  tell('stashPush', { msg })
  return ok('Saved working directory and index state ' + msg + '\n')
}
function testResult(g, f) {
  if (g.rule === 'bisect') return f.result === 'skip\n' ? 125 : f.result === 'bad\n' ? 1 : 0
  if (g.rule === 'release') return f.api === 'v2\n' ? +(f.app !== 'safe2\n') : +(f.app !== 'safe\n')
  if (g.rule === 'hot') return +(f.app !== 'fixed\n' || (f.api === 'v2\n' && f.client !== 'v2 fixed\n'))
  if (g.rule === 'incident') return +(f.app !== 'stable\n' || f.compat === 'broken\n')
  return 1
}
export function checker(s) {
  return async (a, c) => {
    const g = s.git,
      root = rootOf(g, c.cwd),
      w = g.trees[root]
    if (!g.rule || !w || a.length) return err('check: no test suite here')
    const id = head(g, w),
      f = await readTree(c.fs, root)
    const code = testResult(g, f),
      clean = same(files(g, id), f) && same(w.index, f)
    event(s, 'check', { id, root, code, clean })
    if (code && g.arrival?.on === 'failure') arrive(s)
    if (code === 125) return err('SKIP: build unavailable', 125)
    if (code)
      return err(
        'FAIL ' +
          id +
          ' · ' +
          (g.rule === 'hot'
            ? 'app / client API mismatch'
            : g.rule === 'incident'
              ? 'app / compat invalid'
              : 'regression'),
      )
    return ok('PASS ' + id + (clean ? '' : ' · working tree differs') + '\n')
  }
}
function bisect(ctx) {
  const { g, w, id, a, ref, tell, f } = ctx
  const [op, ...rest] = a
  if (op === 'start') {
    if (!same(f, files(g, id)) || w.bisect) return err('bisect requires a clean start')
    w.bisect = {
      start: id,
      branch: w.branch,
      bad: rest[0] ? ref(rest[0]) : null,
      good: rest[1] ? ref(rest[1]) : null,
      skipped: [],
      tested: [],
    }
  }
  const b = w.bisect
  if (!b) return err('You need to start by git bisect start')
  const select = (oid) => {
    w.branch = null
    w.detached = oid
    w.index = copy(files(g, oid))
    replaceTree(f, w.index)
  }
  if (op === 'reset') {
    select(b.start)
    w.branch = b.branch
    w.detached = null
    delete w.bisect
    tell('resetBisect')
    return ok('Switched back to ' + w.branch + '\n')
  }
  if (op === 'log') return ok(b.tested.join('\n') + '\n')
  if (['good', 'bad', 'skip'].includes(op)) {
    const oid = rest[0] ? ref(rest[0]) : id
    if (op === 'skip') b.skipped.push(oid)
    else b[op] = oid
    b.tested.push(oid + ' ' + op)
  } else if (op !== 'start' && !(op === 'run' && rest[0] === 'check'))
    return err('usage: git bisect start|good|bad|skip|run check|reset')
  if (!b.bad || !b.good) return ok('waiting for both good and bad commits\n')
  const auto = op === 'run'
  let out = ''
  for (let i = 0; i < 100; i++) {
    const all = history(g, b.bad).reverse()
    if (!all.includes(b.good) || b.good === b.bad) return err('invalid bisect range')
    const possible = all.slice(all.indexOf(b.good) + 1)
    const candidates = possible.slice(0, -1).filter((x) => !b.skipped.includes(x))
    if (!candidates.length) {
      tell('bisect', { possible, auto, skipped: b.skipped.slice(), tests: b.tested.slice() })
      return ok(
        out +
          (possible.length === 1
            ? possible[0] + ' is the first bad commit'
            : 'The first bad commit could be any of:\n' + possible.join('\n')) +
          '\n',
      )
    }
    const oid = candidates[Math.floor((candidates.length - 1) / 2)]
    select(oid)
    if (!auto) return ok('Bisecting: ' + oid + ' ' + g.commits[oid].msg + '\n')
    const code = testResult(g, f),
      verdict = code === 0 ? 'good' : code === 125 ? 'skip' : 'bad'
    out += 'running check ' + oid + ' ' + verdict + '\n'
    b.tested.push(oid + ' ' + verdict)
    if (code === 125) b.skipped.push(oid)
    else b[verdict] = oid
  }
  return err('bisect limit')
}
export async function recover(ctx, fs) {
  const { g, w, cwd, base, id, f, a, cmd, ref, tell } = ctx
  if (cmd === 'stash') return stash(ctx)
  if (cmd === 'reflog') {
    if (a.some((x) => !['show', '--oneline'].includes(x))) return err('unsupported reflog arguments')
    const ids = [id, ...w.reflog].filter(Boolean)
    tell('reflog', { ids })
    return ok(ids.map((x, i) => x + ' HEAD@{' + i + '}: ' + g.commits[x].msg + '\n').join(''))
  }
  if (cmd === 'reset' && ['--hard', '--soft', '--mixed'].includes(a[0])) {
    if (a.length > 2) return err('unsupported reset arguments')
    const dest = ref(a[1] || 'HEAD')
    if (a[0] === '--mixed') w.index = copy(files(g, dest))
    if (a[0] === '--hard') {
      const target = files(g, dest)
      for (const k of new Set([...Object.keys(w.index), ...Object.keys(target), ...Object.keys(base)]))
        set(f, k, target[k])
      w.index = copy(target)
      w.pending = null
    }
    move(g, w, dest)
    return ok('HEAD is now at ' + dest + '\n')
  }
  if (cmd === 'bisect') return bisect(ctx)
  if (cmd === 'worktree') {
    if (a[0] === 'list') {
      tell('worktreeList')
      return ok(
        Object.entries(g.trees)
          .map(([k, t]) => k + ' ' + head(g, t) + ' [' + t.branch + ']\n')
          .join(''),
      )
    }
    if (a[0] !== 'add') return err('usage: git worktree add [-b new] path branch')
    const args = a.slice(1)
    let create
    if (args[0] === '-b') {
      args.shift()
      create = branchName(args.shift())
    }
    const [dir, branch] = args
    if (!dir || !branch || args.length !== 2) return err('specify path and branch')
    const dest = path(cwd, dir),
      oid = ref(branch)
    if (!dest.startsWith('/tmp/') || (await fs.exists(dest)))
      return err('choose an unused path under /tmp/')
    if (create && own(g.refs, create)) return err('branch already exists')
    if (!create && (!own(g.refs, branch) || Object.values(g.trees).some((t) => t.branch === branch)))
      return err('fatal: branch is already checked out or unknown')
    if (create) g.refs[create] = oid
    const ww = tree(create || branch, files(g, oid))
    await fs.mkdir(dest, { recursive: true })
    await writeTree(fs, dest, {}, ww.index)
    g.trees[dest] = ww
    tell('worktree', { dest, branch: ww.branch })
    return ok('Preparing worktree ' + dest + ' [' + ww.branch + ']\n')
  }
  if (cmd === 'tag') {
    if (!a.length || a[0] === '--list' || a[0] === '-l') {
      tell('tagList', { tags: copy(g.tags) })
      return ok(Object.keys(g.tags).sort().join('\n') + '\n')
    }
    const k = branchName(a[0])
    if (a.length > 2) return err('usage: git tag name [revision]')
    if (own(g.tags, k)) return err('fatal: tag already exists')
    const oid = ref(a[1] || 'HEAD')
    g.tags[k] = oid
    tell('tag', { name: k, oid })
    return ok()
  }
  if (cmd === 'cherry') {
    const left = history(g, ref(a[0] || 'origin/main')),
      right = history(g, ref(a[1] || 'main'))
    const ids = right.filter((x) => !left.includes(x))
    const unique = ctx.unique([...ids, ...left.filter((x) => !right.includes(x))], left, right)
    tell('cherry', { ids, unique })
    return ok(ids.map((x) => (unique.includes(x) ? '+ ' : '- ') + x + '\n').join(''))
  }
}
