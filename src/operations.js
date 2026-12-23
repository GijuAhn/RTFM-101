import { ok, err, event, tab, machine, copy, own, path, print } from './model.js'
export function advanceJob(s) {
  const t = tab(s)
  if (!t.job || !t.online) return
  t.job.n++
  if (t.job.follow) {
    const file = t.job.follow,
      line = s.feed?.[file]?.[t.job.n - 1]
    if (line) {
      machine(s).files[file] += line + '\n'
      print(s, 'out', line + '\n')
      event(s, 'followLine', { file, line })
    }
    return
  }
  print(
    s,
    'out',
    t.job.log ? 'log ' + t.job.n + ' ' + machine(s).files['/lab/app.log'].trim() : 'watch · ' + t.job.n,
  )
  event(s, 'tick', { n: t.job.n })
}
export function interrupt(s) {
  const t = tab(s)
  if (t.job) event(s, 'interrupt', { n: t.job.n, file: t.job.follow })
  t.job = null
  t.patch = null
  t.status = 130
  t.draft = ''
  print(s, 'info', '^C')
}
export function operationCommands(s) {
  const c = {}
  if (s.batch)
    c.batch = async (a, ctx) => {
      const b = s.batch
      if (a[0] === 'list')
        return ok(
          b.order
            .map((k) => k + ' ' + (b.done[k] ? 'complete' : b.partial === k ? 'partial' : 'new'))
            .join('\n') + '\n',
        )
      if (!['run', 'resume'].includes(a[0]))
        return err('usage: batch list | batch run [IDs] | batch resume [IDs]')
      let out = ''
      for (const k of a.length > 1 ? a.slice(1) : b.order) {
        if (!b.order.includes(k)) return err('unknown ID ' + k)
        if (a[0] === 'resume' && b.done[k]) {
          out += k + ' skipped\n'
          continue
        }
        await ctx.fs.writeFile('/lab/out/' + k, (await ctx.fs.readFile('/lab/in/' + k)).toUpperCase())
        b.done[k] = (b.done[k] || 0) + 1
        if (b.partial === k) b.partial = null
        event(s, 'batch', { k, count: b.done[k] })
        out += k + ' complete\n'
      }
      return ok(out)
    }
  if (s.incident)
    c.probe = async ([id]) => {
      const target = s.incident[id]
      if (!target || !own(s.incident, id)) return err('usage: probe requestID')
      const status = s.hosts[target].files['/lab/service.conf'] === 'route=ok\n' ? 'OK' : 'ERROR'
      const text = [id, status, 'source=' + target].join(' ')
      event(s, 'probe', { id, status, target, text })
      return ok(text + '\n')
    }
  if (s.fleet)
    c.fleet = async ([op, k, value]) => {
      const f = s.fleet,
        h = f.nodes[k]
      if (op === 'list') return ok(Object.keys(f.nodes).join('\n') + '\n')
      if (op === 'status')
        return ok(
          Object.entries(f.nodes)
            .map(([k, x]) =>
              [k, x.online ? x.value : 'offline', 'rev=' + x.rev, 'backup=' + (f.backup[k] ?? '-')].join(
                ' ',
              ),
            )
            .join('\n') + '\n',
        )
      if (!own(f.nodes, k))
        return err('usage: fleet list | status | read/save/restore/reconnect/rev HOST | set HOST VALUE')
      const report = (type, r) => {
        event(s, 'fleet', { op: type, k, value: h.value, rev: h.rev, code: r.exitCode })
        return r
      }
      if (op === 'reconnect') {
        h.online = true
        return report(op, ok(k + ' connected\n'))
      }
      if (!h.online) return report('offline', err(k + ' unreachable', 2))
      if (op === 'read' || op === 'rev') return report(op, ok((op === 'read' ? h.value : h.rev) + '\n'))
      if (op === 'save') {
        if (own(f.backup, k)) return err('backup already exists')
        f.backup[k] = h.value
        return report(op, ok(k + ' saved ' + h.value + '\n'))
      }
      if (op === 'set' || op === 'restore') {
        const next = op === 'set' ? value : f.backup[k]
        if (!next || !/^[\w.-]+$/.test(next)) return err('missing value or backup')
        if (op === 'set' && k === f.failAt && next === 'new' && !f.failed) {
          f.failed = true
          return report('failure', err(k + ' deploy failed', 5))
        }
        if (op === 'restore' && k === f.dropAt && !f.dropped) {
          f.dropped = true
          h.online = false
          return report('drop', err(k + ' disconnected', 2))
        }
        h.value = next
        h.rev++
        h.writes++
        return report(op, ok(k + ' ' + next + ' rev=' + h.rev + '\n'))
      }
      return err('unknown fleet operation')
    }
  return c
}
export function runSnapshot(s) {
  return { before: copy(s.fleet.nodes), start: s.events.length }
}
export function logRun(s, mark, result) {
  const events = s.events.slice(mark.start)
  const run = events.find(
    (e) => e.type === 'run' && ['bash', 'sh'].includes(e.name) && e.args[0]?.endsWith('.sh'),
  )
  if (run) {
    const writes = events.filter((e) => e.type === 'fleet' && e.op === 'set').map((e) => e.k)
    const reads = events.filter((e) => e.type === 'fleet' && e.op === 'read').map((e) => e.k)
    const body = machine(s).files[path(tab(s).cwd, run.args[0])]
    s.fleet.runs.push({
      body,
      reads,
      writes,
      before: mark.before,
      after: copy(s.fleet.nodes),
      code: result.exitCode,
    })
    s.fleet.runs = s.fleet.runs.slice(-6)
    print(s, 'info', '실행 기록 · 조회 ' + reads.join(', ') + ' · 변경 ' + (writes.join(', ') || '없음'))
  }
}
