import { copy, own, keys, path, parent, event, ok, err, lab, same } from './model.js'
import { inspect } from './git-inspect.js'
import { recover } from './git-recover.js'
import { team, cloneRepo } from './git-team.js'
import { basic } from './git-basic.js'
export function database() {
  return {
    commits: {},
    refs: {},
    trees: {},
    remote: {},
    peer: {},
    tracking: {},
    tags: {},
    upstream: {},
    stash: [],
    seq: 0,
    url: 'lab://team/atlas.git',
  }
}
export const tree = (branch = 'main', index = {}) => ({
  branch,
  index: copy(index),
  reflog: [],
  pending: null,
})
export const head = (g, w) => (w.branch ? g.refs[w.branch] || null : w.detached)
export const files = (g, id) => g.commits[id]?.files || {}
export const work = (s, root = '/lab') =>
  Object.fromEntries(
    Object.entries(s.hosts.local.files)
      .filter(([p]) => p.startsWith(root + '/'))
      .map(([p, v]) => [p.slice(root.length + 1), v]),
  )
export function record(g, f, msg, parents = [], author = 'Learner', id) {
  id ||= (++g.seq + 0xca10000).toString(16)
  g.commits[id] = { id, msg, parents: parents.filter(Boolean), files: { ...f }, author }
  return id
}
export function sample(f = {}, msg = 'initial') {
  const s = lab(f),
    g = (s.git = database())
  g.refs.main = record(g, f, msg)
  g.trees['/lab'] = tree('main', f)
  return s
}
export function resolve(g, w, ref = 'HEAD') {
  const m = ref.match(/^([^~^]+)((?:[~^]\d*)*)$/)
  if (!m) return null
  const [, base, steps] = m
  const matches = Object.keys(g.commits).filter((id) => id.startsWith(base))
  let id =
    base === 'HEAD' || base === '@'
      ? head(g, w)
      : [g.refs, g.tracking, g.tags].find((o) => own(o, base))?.[base] ||
        (matches.length === 1 && matches[0])
  if (/^HEAD@\{\d+\}$/.test(base)) id = [head(g, w), ...w.reflog][Number(base.slice(6, -1))]
  for (const [, k, n] of steps.matchAll(/([~^])(\d*)/g)) {
    if (k === '^') {
      if (n !== '0') id = g.commits[id]?.parents[Number(n || 1) - 1]
    } else for (let i = 0; i < Number(n || 1) && id; i++) id = g.commits[id]?.parents[0]
  }
  return id || null
}
export function history(g, id) {
  const todo = [id],
    seen = new Set()
  while (todo.length) {
    const x = todo.shift()
    if (!x || seen.has(x)) continue
    seen.add(x)
    todo.push(...g.commits[x].parents)
  }
  return [...seen]
}
export const changed = (a, b) => keys(a, b).filter((k) => a[k] !== b[k])
export function set(o, k, v) {
  if (v === undefined) delete o[k]
  else Object.defineProperty(o, k, { value: v, configurable: true, writable: true, enumerable: true })
}
export function combine(base, ours, theirs, label) {
  const result = { ...ours },
    conflicts = {}
  for (const k of changed(base, theirs)) {
    const a = base[k],
      b = ours[k],
      c = theirs[k]
    if (b === a || b === c) set(result, k, c)
    else {
      let merged = null
      if ([a, b, c].every((v) => v !== undefined)) {
        const [A, B, C] = [a, b, c].map((v) => v.split('\n'))
        if (
          A.length === B.length &&
          A.length === C.length &&
          A.every((v, i) => B[i] === v || C[i] === v || B[i] === C[i])
        )
          merged = A.map((v, i) => (v === B[i] ? C[i] : B[i])).join('\n')
      }
      if (merged !== null) set(result, k, merged)
      else {
        set(conflicts, k, { base: a, ours: b, theirs: c })
        set(
          result,
          k,
          b === undefined
            ? c
            : c === undefined
              ? b
              : '<<<<<<< HEAD\n' +
                b.trimEnd() +
                '\n=======\n' +
                c.trimEnd() +
                '\n>>>>>>> ' +
                label +
                '\n',
        )
      }
    }
  }
  return { result, conflicts }
}
export async function readTree(fs, root) {
  const f = {}
  for (const p of fs.getAllPaths())
    if (p.startsWith(root + '/') && (await fs.lstat(p)).isFile)
      set(f, p.slice(root.length + 1), await fs.readFile(p))
  return f
}
export async function writeTree(fs, root, before, after) {
  for (const k of changed(before, after)) {
    const p = path(root, k)
    if (!p.startsWith(root + '/')) throw Error('invalid path')
    if (own(after, k)) {
      await fs.mkdir(parent(p), { recursive: true })
      await fs.writeFile(p, after[k])
    } else if (await fs.exists(p)) await fs.rm(p)
  }
}
export function move(g, w, id) {
  const old = head(g, w)
  if (old) w.reflog.unshift(old)
  if (w.branch) set(g.refs, w.branch, id)
  else w.detached = id
}
export function begin(g, w, f, id, label, kind = 'merge', baseId) {
  const old = head(g, w),
    a = files(g, old),
    b = files(g, id)
  const base = files(g, baseId || history(g, old).find((x) => history(g, id).includes(x)))
  if (!same(w.index, a) || changed(a, f).some((k) => b[k] !== base[k]))
    throw Error('Your local changes would be overwritten by merge')
  const { result, conflicts } = combine(base, a, b, label)
  w.pending = { kind, id, old, index: copy(w.index), before: copy(f), conflicts }
  w.index = { ...result }
  for (const k of Object.keys(conflicts)) delete w.index[k]
  for (const k of changed(a, result)) set(f, k, result[k])
  return Object.keys(conflicts)
}
export function finish(g, w, msg) {
  const p = w.pending
  if (p && Object.keys(p.conflicts).length)
    throw Error('Committing is not possible because you have unmerged files.')
  const parents = [head(g, w)]
  if (p?.kind === 'merge') parents.push(p.id)
  const next = record(g, w.index, msg, parents)
  if (p?.kind === 'cherry-pick') g.commits[next].pickedFrom = p.id
  move(g, w, next)
  w.pending = null
  return next
}
export function rootOf(g, cwd) {
  return Object.keys(g.trees)
    .filter((k) => cwd === k || cwd.startsWith(k + '/'))
    .sort((a, b) => b.length - a.length)[0]
}
export async function git(s, args, ctx) {
  const { fs } = ctx,
    g = s.git
  const a = args.slice()
  let cwd = ctx.cwd
  if (a[0] === '-C') {
    a.shift()
    cwd = path(cwd, a.shift())
  }
  const cmd = a.shift()
  try {
    if (cmd === 'clone') return await cloneRepo(s, a, cwd, fs)
    if (cmd === 'init') {
      if (a.length > 1 || a[0]?.startsWith('-')) return err('usage: git init [directory]')
      const p = path(cwd, a[0])
      if (p !== '/lab' && !p.startsWith('/lab/')) return err('outside /lab')
      await fs.mkdir(p, { recursive: true })
      const existed = !!g.trees[p]
      g.trees[p] ||= tree()
      return ok(
        (existed ? 'Reinitialized existing' : 'Initialized empty') +
          ' Git repository in ' +
          p +
          '/.git/\n',
      )
    }
    const root = rootOf(g, cwd),
      w = g.trees[root]
    if (!w) return err('fatal: not a git repository (or any of the parent directories): .git', 128)
    const id = head(g, w),
      base = files(g, id),
      f = await readTree(fs, root),
      before = copy(f)
    const ref = (x) => {
      const oid = resolve(g, w, x)
      if (!oid) throw Error('unknown revision ' + x)
      return oid
    }
    const tell = (type, info = {}) => event(s, type, { root, id, ...info })
    const ctx = { s, g, w, root, cwd, id, base, f, ref, tell, cmd, a }
    ctx.amend = (msg, f, last) => {
      const oid = record(g, f, msg, last.parents, last.author)
      move(g, w, oid)
      tell('amend', { oid })
      return ok('[' + w.branch + ' ' + oid + '] ' + msg + '\n')
    }
    ctx.unique = (ids, left, right) => {
      const fingerprint = (oid) => {
        const c = g.commits[oid],
          p = files(g, c.parents[0])
        return JSON.stringify(changed(p, c.files).map((k) => [k, p[k], c.files[k]]))
      }
      return ids.filter(
        (oid) =>
          !(left.includes(oid) ? right : left).some(
            (x) => ids.includes(x) && fingerprint(x) === fingerprint(oid),
          ),
      )
    }
    let res = inspect(ctx) ?? basic(ctx) ?? team(ctx) ?? (await recover(ctx, fs))
    if (res?.merge) {
      a.splice(0, a.length, res.merge)
      res = null
    }
    if (!res && ['merge', 'pull'].includes(cmd) && a.length === 1) {
      if (a[0] === '--abort') {
        if (!w.pending || w.pending.kind !== 'merge') return err('fatal: There is no merge to abort')
        const p = w.pending
        await writeTree(fs, root, f, p.before)
        w.index = p.index
        w.pending = null
        tell('abort', { kind: p.kind })
        return ok()
      }
      if (w.pending) return err('fatal: You have not concluded your merge')
      const other = ref(a[0])
      if (history(g, id).includes(other)) return ok('Already up to date.\n')
      const conflicts = begin(g, w, f, other, a[0])
      if (conflicts.length)
        res = err(
          conflicts.map((k) => 'CONFLICT: Merge conflict in ' + k).join('\n') +
            '\nAutomatic merge failed; fix conflicts and then commit the result.',
        )
      else if (history(g, other).includes(id)) {
        w.pending = null
        move(g, w, other)
        res = ok('Fast-forward\n')
      } else res = ok('Merge made ' + finish(g, w, 'Merge ' + a[0]) + '\n')
    } else if (!res) res = err('git: unsupported command or arguments: ' + [cmd, ...a].join(' '), 129)
    await writeTree(fs, root, before, f)
    if (cmd === 'clean' && !res.exitCode) {
      for (const k of changed(before, f)) {
        let p = parent(path(root, k))
        while (p.startsWith(root + '/') && (await fs.exists(p)) && !(await fs.readdir(p)).length) {
          await fs.rm(p)
          p = parent(p)
        }
      }
    }
    return res
  } catch (e) {
    return err('fatal: ' + e.message, 128)
  }
}
