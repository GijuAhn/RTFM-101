import { own, same, copy, ok, err, path, event } from './model.js'
import {
  head,
  files,
  changed,
  set,
  tree,
  move,
  record,
  history,
  writeTree,
  combine,
  begin,
  finish,
  work,
} from './git.js'
import { openVim } from './vim.js'
export function branchName(name) {
  if (
    !name ||
    !/^[A-Za-z0-9][\w./-]*$/.test(name) ||
    name.includes('..') ||
    name.endsWith('/') ||
    name in Object.prototype ||
    name === 'HEAD'
  )
    throw Error('invalid branch name')
  return name
}
export const cloneRepo = async (s, a, cwd, fs) => {
  const g = s.git
  let branch = 'main'
  if (['-b', '--branch'].includes(a[0])) {
    a.shift()
    branch = a.shift()
  }
  if (a[0] !== g.url || !own(g.remote, branch) || a.length > 2)
    return err('fatal: unknown practice remote or branch')
  const root = path(cwd, a[1] || 'atlas')
  if (!root.startsWith('/lab/') || (await fs.exists(root)))
    return err('fatal: destination path already exists or invalid path')
  const id = (g.refs[branch] = g.remote[branch])
  for (const [k, x] of Object.entries(g.remote)) g.tracking['origin/' + k] = x
  g.upstream[branch] = 'origin/' + branch
  const f = files(g, id)
  g.trees[root] = tree(branch, f)
  await fs.mkdir(root, { recursive: true })
  await writeTree(fs, root, {}, f)
  event(s, 'clone', { root, branch, url: g.url })
  return ok("Cloning into '" + root + "'...\n")
}
export function switchTree({ g, w, id, base, f }, dest, branch) {
  if (w.pending) throw Error('resolve current operation first')
  const target = files(g, dest)
  const changes = changed(base, target)
  if (
    changes.some(
      (k) =>
        (f[k] !== base[k] && f[k] !== target[k]) || (w.index[k] !== base[k] && w.index[k] !== target[k]),
    )
  )
    throw Error('Your local changes would be overwritten by checkout')
  for (const k of changes) {
    set(f, k, target[k])
    set(w.index, k, target[k])
  }
  if (id) w.reflog.unshift(id)
  w.branch = branch
  w.detached = branch ? null : dest
}
export function transfer(ctx, kind) {
  const { a, w, f, g, ref, tell } = ctx
  if (a[0] === '--abort' || a[0] === '--continue') {
    const p = w.pending
    if (p?.kind !== kind) throw Error('no ' + kind + ' in progress')
    if (a[0] === '--abort') {
      for (const k of changed(f, p.before)) set(f, k, p.before[k])
      w.index = p.index
      w.pending = null
      tell('abort', { kind })
      return ok()
    }
    const id = finish(g, w, p.msg || 'Merge changes')
    tell('continue', { kind, source: p.id })
    if (p.rest?.length) return transfer({ ...ctx, a: p.rest }, kind)
    return ok('[' + id + '] ' + kind + ' complete\n')
  }
  let parent = 0
  const args = a.slice()
  if (args[0] === '-m') {
    args.shift()
    parent = Number(args.shift())
  }
  if (args[0] === '--no-edit') args.shift()
  if (args.at(-1) === '--no-edit') args.pop()
  if (!args.length || args.some((x) => x.startsWith('-'))) return err('usage: git ' + kind + ' <commit>')
  const ids = args.flatMap((x) => {
    if (!x.includes('..')) return [ref(x)]
    const [a, b] = x.split('..')
    return history(g, ref(b))
      .filter((k) => !history(g, ref(a)).includes(k))
      .reverse()
  })
  let output = ''
  for (const [i, id] of ids.entries()) {
    const c = g.commits[id]
    if (c.parents.length > 1 && !parent) throw Error('commit is a merge but no -m option was given')
    const previous = c.parents[(parent || 1) - 1]
    if (!previous) throw Error('invalid parent')
    const revert = kind === 'revert'
    const conflicts = begin(g, w, f, revert ? previous : id, id, kind, revert ? id : previous)
    const msg = revert ? 'Revert "' + c.msg + '"' : c.msg
    Object.assign(w.pending, { id, msg, rest: ids.slice(i + 1) })
    tell(kind, { source: id, parent, conflicts })
    if (conflicts.length)
      return err('CONFLICT: ' + conflicts.join(', ') + '\nResolve, git add, git ' + kind + ' --continue')
    if (same(w.index, files(g, head(g, w)))) {
      w.pending = null
      return err('empty ' + kind)
    }
    const n = finish(g, w, msg)
    output += '[' + n + '] ' + msg + '\n'
  }
  return ok(output)
}
export function team(ctx) {
  const { g, w, f, a, base, s, tell, root, cmd, ref, id } = ctx
  if (cmd === 'switch' || cmd === 'checkout' || cmd === 'branch') {
    const args = a.slice(),
      branch = cmd === 'branch'
    if (branch && (!args.length || ['-vv', '-a', '-v', '--list'].includes(args[0]))) {
      const names = Object.keys(g.refs)
      if (args[0] === '-a') names.push(...Object.keys(g.tracking))
      tell('branches', { upstream: g.upstream[w.branch] })
      return ok(
        names
          .map(
            (n) =>
              (w.branch === n ? '* ' : '  ') +
              n +
              (args[0] === '-vv'
                ? ' ' +
                  ref(n) +
                  ' ' +
                  (g.upstream[n] ? '[' + g.upstream[n] + '] ' : '') +
                  g.commits[ref(n)].msg
                : ''),
          )
          .join('\n') + '\n',
      )
    }
    const create = branch || ['-c', '-b', '--create'].includes(args[0])
    if (!branch && create) args.shift()
    const detach = args[0] === '--detach'
    if (detach) args.shift()
    const name = args.shift()
    if (args.length > (create ? 1 : 0) || !name) throw Error('unsupported branch arguments')
    if (create) {
      branchName(name)
      if (own(g.refs, name)) throw Error('branch already exists')
      const dest = ref(args[0] || 'HEAD')
      if (!branch) switchTree(ctx, dest, name)
      g.refs[name] = dest
    } else {
      const dest = ref(name)
      const target = !detach && own(g.refs, name) ? name : null
      if (!target && cmd === 'switch' && !detach) throw Error('a branch is expected, use --detach')
      if (target && Object.values(g.trees).some((t) => t !== w && t.branch === target))
        throw Error('branch is already checked out')
      switchTree(ctx, dest, target)
    }
    tell('branch', { name, create })
    return ok((branch ? 'Created branch ' : 'Switched to ') + name + '\n')
  }
  if (cmd === 'remote' && (a[0] === '-v' || (a[0] === 'get-url' && a[1] === 'origin'))) {
    if (!Object.keys(g.remote).length) return err('No such remote')
    tell('remote', { url: g.url })
    return ok(
      a[0] === '-v' ? 'origin ' + g.url + ' (fetch)\norigin ' + g.url + ' (push)\n' : g.url + '\n',
    )
  }
  if (cmd === 'fetch' || cmd === 'pull') {
    if (
      !Object.keys(g.remote).length ||
      a.some(
        (k) => !['origin', '--all', '--no-rebase', '--ff-only', '-p', '--prune', w.branch].includes(k),
      )
    )
      return err('fatal: unknown remote or unsupported arguments')
    for (const [k, v] of Object.entries(g.remote)) g.tracking['origin/' + k] = v
    if (a.includes('-p') || a.includes('--prune'))
      for (const key of Object.keys(g.tracking))
        if (key.startsWith('origin/') && !own(g.remote, key.slice(7))) delete g.tracking[key]
    tell('fetch', { tracking: copy(g.tracking), pull: cmd === 'pull', ffOnly: a.includes('--ff-only') })
    if (cmd === 'fetch')
      return ok(
        'From ' +
          g.url +
          '\n' +
          Object.entries(g.tracking)
            .map(([k, v]) => v + ' ' + k)
            .join('\n') +
          '\n',
      )
    if (a.includes('--ff-only') && !history(g, g.tracking['origin/' + w.branch]).includes(id))
      throw Error('Not possible to fast-forward')
    return { merge: 'origin/' + w.branch }
  }
  if (cmd === 'push') {
    const upstream = a.includes('-u') || a.includes('--set-upstream')
    const args = a.filter((x) => x !== '-u' && x !== '--set-upstream')
    if (args.length > 2 || (args[0] && args[0] !== 'origin') || !Object.keys(g.remote).length)
      throw Error('only practice origin is supported')
    const name = args[1] === 'HEAD' || !args[1] ? w.branch : args[1]
    if (!own(g.refs, name)) throw Error('src refspec does not match any')
    const dest = g.refs[name]
    if (g.arrival?.on === 'push') arrive(s)
    if (g.remote[name] && !history(g, dest).includes(g.remote[name])) {
      tell('rejected', { name, tip: g.remote[name] })
      return err('! [rejected] ' + name + ' -> ' + name + ' (non-fast-forward)\nhint: fetch first')
    }
    g.remote[name] = g.tracking['origin/' + name] = dest
    if (upstream) g.upstream[name] = 'origin/' + name
    tell('push', { name, dest })
    return ok('To ' + g.url + '\n' + name + ' -> ' + name + '\n')
  }
  if (cmd === 'ls-files' && a[0] === '-u') {
    const rows = Object.entries(w.pending?.conflicts || {}).flatMap(([k, c]) =>
      ['base', 'ours', 'theirs'].flatMap((v, i) =>
        c[v] === undefined ? [] : ['100644 stage ' + (i + 1) + ' ' + k],
      ),
    )
    tell('stages', { rows })
    return ok(rows.join('\n') + '\n')
  }
  if (['cherry-pick', 'revert'].includes(cmd) || (cmd === 'merge' && a[0] === '--continue'))
    return transfer(ctx, cmd)
  if (cmd === 'rebase' && ['-i', '--interactive'].includes(a[0]) && a.length === 2) {
    const baseId = ref(a[1])
    const ids = []
    let cursor = id
    while (cursor !== baseId && cursor) {
      ids.unshift(cursor)
      cursor = g.commits[cursor].parents[0]
    }
    if (!cursor || !ids.length || !same(base, w.index) || !same(f, base))
      return err('rebase requires a clean, linear range')
    openVim(
      s,
      'git-rebase-todo',
      ids.map((x) => 'pick ' + x + ' ' + g.commits[x].msg).join('\n') + '\n',
      { type: 'rebase', ids, baseId, root },
    )
    return ok()
  }
}
export function applyPlan(s, { ids, body, baseId, root }) {
  const g = s.git,
    w = g.trees[root]
  const todo = body
    .split('\n')
    .filter((x) => x.trim() && !x.startsWith('#'))
    .map((x) => x.trim().split(/\s+/))
  if (!todo.length || todo.length !== ids.length || new Set(todo.map((x) => x[1])).size !== ids.length)
    throw Error('각 커밋을 한 번씩 나열하세요. 취소하려면 :q!를 사용하세요.')
  const plan = []
  let current = files(g, baseId)
  for (const [action, oid] of todo) {
    if (!ids.includes(oid) || !['pick', 'p', 'fixup', 'f', 'squash', 's', 'drop', 'd'].includes(action))
      throw Error('invalid rebase todo')
    if (['d', 'drop'].includes(action)) continue
    const c = g.commits[oid]
    const patch = combine(files(g, c.parents[0]), current, c.files, oid)
    if (Object.keys(patch.conflicts).length) throw Error('conflict in rebase plan · 원본 유지')
    current = patch.result
    if (['p', 'pick'].includes(action)) plan.push({ msg: c.msg, f: current })
    else {
      if (!plan.length) throw Error('cannot fixup without a previous commit')
      plan.at(-1).f = current
      if (['s', 'squash'].includes(action)) plan.at(-1).msg += ' + ' + c.msg
    }
  }
  let cursor = baseId
  for (const n of plan) cursor = record(g, n.f, n.msg, [cursor])
  move(g, w, cursor)
  w.index = copy(current)
  for (const k of changed(work(s, root), current)) set(s.hosts.local.files, root + '/' + k, current[k])
  event(s, 'rebase', { ids, root, tip: cursor })
}
export function arrive(s) {
  const g = s.git,
    x = g.arrival
  if (!x) return
  const old = g.remote.main
  const oid = record(g, { ...files(g, old), ...x.delta }, x.msg, [old], 'Peer')
  g.remote.main = g.peer.main = oid
  g.arrival = null
  event(s, 'arrival', { oid })
}
