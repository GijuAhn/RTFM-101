import { ok, err, tab, path, event } from './model.js'
export function systemState() {
  return {
    processes: [
      { pid: 1, name: 'init', user: 'root', args: 'init', cpu: 0 },
      { pid: 101, name: 'worker', user: 'user', args: 'worker queue-a', cpu: 6 },
      { pid: 102, name: 'worker', user: 'user', args: 'worker queue-b', cpu: 74 },
      { pid: 203, name: 'worker-helper', user: 'user', args: 'worker-helper', cpu: 3 },
      { pid: 210, name: 'api', user: 'user', args: 'api --port 8000', cpu: 9 },
    ],
    services: { api: { active: true, pid: 210 }, mail: { active: false, pid: null } },
    next: 301,
    journal: [
      ['08:40', 'mail', 3, 'delivery failed'],
      ['08:50', 'api', 6, 'listening'],
      ['09:01', 'mail', 6, 'retrying'],
      ['09:02', 'mail', 3, 'invalid port'],
      ['09:04', 'api', 3, 'upstream slow'],
      ['09:06', 'mail', 4, 'retry delayed'],
      ['09:09', 'mail', 3, 'startup failed'],
    ],
  }
}
function processes(sys, name, args) {
  if (name === 'kill') {
    const a = args.slice()
    const signal = a[0] === '-s' ? a.splice(0, 2)[1] : a[0]?.startsWith('-') ? a.shift().slice(1) : 'TERM'
    if (
      !['TERM', '15', 'KILL', '9', '0', 'SIGTERM', 'SIGKILL'].includes(signal) ||
      !a.length ||
      a.some((x) => !/^[1-9]\d*$/.test(x))
    )
      return err('usage: kill [-TERM|-KILL|-0] PID...')
    for (const x of a) {
      const p = sys.processes.find((y) => y.pid === +x)
      if (!p) return err('kill: No such process')
      if (p.user !== 'user') return err('kill: Operation not permitted')
      if (signal !== '0') {
        sys.processes = sys.processes.filter((y) => y !== p)
        const svc = sys.services[p.name]
        if (svc?.pid === p.pid) {
          svc.active = false
          svc.pid = null
        }
        sys.stopped ??= []
        sys.stopped.push({ pid: p.pid, signal })
      }
    }
    return ok()
  }
  if (name === 'pgrep') {
    const a = args.slice(),
      pattern = a.pop()
    if (!pattern || !a.every((x) => /^-[afxl]+$/.test(x)) || !/^[\w ./-]+$/.test(pattern))
      return err('usage: pgrep [-afxl] literal')
    const flags = a.join('')
    const rows = sys.processes
      .filter((p) => {
        const val = flags.includes('f') ? p.args : p.name
        return flags.includes('x') ? val === pattern : val.includes(pattern)
      })
      .map((p) => p.pid + (flags.includes('a') ? ' ' + p.args : flags.includes('l') ? ' ' + p.name : ''))
    return rows.length ? ok(rows.join('\n') + '\n') : { stdout: '', stderr: '', exitCode: 1 }
  }
  let fields = ['pid', 'comm'],
    items = [...sys.processes],
    headers = true
  for (let i = 0; i < args.length; i++) {
    const x = args[i]
    if (['aux', '-aux', '-ef', '-eo', '-f'].includes(x)) fields = ['user', 'pid', '%cpu', 'args']
    if (x === '-p') ((items = items.filter((p) => args[i + 1]?.split(',').includes(String(p.pid)))), i++)
    else if (x === '-u') ((items = items.filter((p) => p.user === args[i + 1])), i++)
    else if (x === '-o' || x === '-eo') {
      fields = (args[++i] || '').split(',')
      headers = !fields.every((f) => f.endsWith('='))
      fields = fields.map((f) => f.replace(/=$/, ''))
    } else if (x === '--no-headers') headers = false
    else if (['--sort=-%cpu', '--sort=-pcpu'].includes(x)) items.sort((a, b) => b.cpu - a.cpu)
    else if (!['-e', 'aux', '-aux', '-ef', '-f'].includes(x)) return err('ps: unsupported option ' + x)
  }
  const keys = {
    user: 'user',
    pid: 'pid',
    comm: 'name',
    args: 'args',
    cmd: 'args',
    pcpu: 'cpu',
    '%cpu': 'cpu',
  }
  if (fields.some((x) => !Object.hasOwn(keys, x))) return err('ps: unsupported column')
  const rows = items.map((p) => fields.map((f) => p[keys[f]]).join(' '))
  if (headers) rows.unshift(fields.join(' ').toUpperCase())
  return { stdout: rows.length ? rows.join('\n') + '\n' : '', stderr: '', exitCode: items.length ? 0 : 1 }
}
async function service(sys, fs, args) {
  const [op, n] = args,
    name = n?.replace(/\.service$/, '')
  if (args.length !== 2 || !Object.hasOwn(sys.services, name))
    return err('systemctl: Unknown practice service')
  const svc = sys.services[name]
  if (['status', 'is-active'].includes(op)) {
    const value = svc.active ? 'active' : 'inactive'
    return {
      stdout:
        (op === 'status'
          ? name + '.service\nActive: ' + value + '\nMain PID: ' + (svc.pid || '-')
          : value) + '\n',
      stderr: '',
      exitCode: svc.active ? 0 : 3,
    }
  }
  if (!['start', 'stop', 'restart'].includes(op)) return err('systemctl: unsupported operation')
  if (op === 'start' && svc.active) return ok()
  sys.processes = sys.processes.filter((x) => x.pid !== svc.pid)
  svc.active = false
  svc.pid = null
  if (op === 'stop') return ok()
  if (
    name === 'mail' &&
    (!(await fs.exists('/lab/mail.conf')) || (await fs.readFile('/lab/mail.conf')).trim() !== 'port=25')
  ) {
    sys.journal.push(['10:00', name, 3, 'invalid port'])
    return err('Job for mail.service failed')
  }
  svc.pid = sys.next++
  svc.active = true
  sys.processes.push({ pid: svc.pid, name, user: 'user', args: name, cpu: 0 })
  sys.journal.push(['10:01', name, 6, 'started'])
  return ok()
}
function journal(sys, args) {
  let rows = sys.journal,
    n = Infinity,
    reverse = false
  for (let i = 0; i < args.length; i++) {
    const a = args[i],
      val = args[i + 1]
    if (a === '-u' && val) {
      rows = rows.filter((r) => r[1] === val.replace(/\.service$/, ''))
      i++
    } else if ((a === '--since' || a === '-S') && /^\d\d:\d\d$/.test(val)) {
      rows = rows.filter((r) => r[0] >= val)
      i++
    } else if (a === '-p' && ['err', 'warning', 'info', '3', '4', '6'].includes(val)) {
      rows = rows.filter((r) => r[2] <= ({ err: 3, warning: 4, info: 6 }[val] ?? Number(val)))
      i++
    } else if (a === '-n' && /^\d+$/.test(val)) {
      n = Number(val)
      i++
    } else if (a === '-r') reverse = true
    else if (a !== '--no-pager') return err('journalctl: unsupported argument ' + a)
  }
  const shown = rows.slice(Math.max(0, rows.length - n))
  if (reverse) shown.reverse()
  return ok(shown.map(([when, svc, , msg]) => when + ' ' + svc + ': ' + msg + '\n').join(''))
}
export function systemCommands(s, fs) {
  const result = {}
  for (const cmd of ['ps', 'pgrep', 'kill', 'systemctl', 'journalctl', 'free', 'df']) {
    result[cmd] = async (a, c) => {
      if (cmd === 'df') {
        if (a.some((x) => x.startsWith('-') && !['-h', '-k', '-hT', '-Th'].includes(x)))
          return err('df: unsupported option')
        for (const x of a)
          if (!x.startsWith('-') && !(await fs.exists(path(c.cwd, x))))
            return err('df: No such file or directory')
        let bytes = 0
        for (const p of fs.getAllPaths()) if (/^\/(lab|tmp)\//.test(p)) bytes += (await fs.lstat(p)).size
        const used = Math.ceil(bytes / 1024),
          h = a.some((x) => x.startsWith('-') && x.includes('h')),
          T = a.some((x) => x.startsWith('-') && x.includes('T'))
        const fmt = (x) => x + (h ? 'K' : '')
        return ok(
          'Filesystem ' +
            (T ? 'Type ' : '') +
            (h ? 'Size' : '1K-blocks') +
            ' Used Avail Use% Mounted on\nmemfs ' +
            (T ? 'tmpfs ' : '') +
            fmt(156) +
            ' ' +
            fmt(used) +
            ' ' +
            fmt(Math.max(0, 156 - used)) +
            ' ' +
            Math.ceil(bytes / 1600) +
            '% /\n',
        )
      }
      const sys = (s.system ??= systemState())
      if (cmd === 'free') {
        if (a.length > 1 || (a.length && !['-h', '-m'].includes(a[0]))) return err('free: use -h or -m')
        const mem =
          a[0] === '-h'
            ? ['8Gi', '3Gi', '2Gi', '3Gi', '5Gi']
            : a[0] === '-m'
              ? [8192, 3072, 2048, 3072, 5120]
              : [8388608, 3145728, 2097152, 3145728, 5242880]
        return ok('total used free buff/cache available\nMem: ' + mem.join(' ') + '\n')
      }
      if (cmd === 'systemctl') return service(sys, fs, a)
      if (cmd === 'journalctl') return journal(sys, a)
      return processes(sys, cmd, a)
    }
  }
  if (s.responses)
    result.curl = async (a, c) => {
      let url,
        output,
        flags = ''
      for (let i = 0; i < a.length; i++) {
        const x = a[i]
        if (x === '-o' || x === '--output') {
          output = a[++i]
          if (!output) return err('curl: missing output')
        } else if (/^-[sSfIL]+$/.test(x)) flags += x
        else if (!x.startsWith('-') && !url) url = x
        else return err('curl: unsupported argument')
      }
      if (!Object.hasOwn(s.responses, url))
        return err('curl: only local practice fixtures are supported', 6)
      let r = s.responses[url]
      if (flags.includes('L') && r.location && Object.hasOwn(s.responses, r.location))
        r = s.responses[r.location]
      if (flags.includes('f') && r.status >= 400) return err('curl: (22) HTTP ' + r.status, 22)
      const body = flags.includes('I')
        ? 'HTTP/1.1 ' +
          r.status +
          '\nContent-Type: application/json\n' +
          (r.location ? 'Location: ' + r.location + '\n' : '')
        : r.body
      if (output) {
        await fs.writeFile(path(c.cwd, output), body)
        return ok()
      }
      return ok(body)
    }
  return result
}
export async function follow(s, fs, args, c, execute) {
  if (!args.some((x) => ['-f', '--follow', '-F'].includes(x))) return execute(args, c)
  const rest = args.filter((x) => !['-f', '--follow', '-F'].includes(x))
  const file = path(c.cwd, rest.at(-1))
  if (!(await fs.exists(file)) || !(await fs.stat(file)).isFile) return err('tail: missing file')
  const res = await execute(rest, c)
  if (!res.exitCode) {
    tab(s).job = { n: 0, follow: file }
    event(s, 'follow', { file })
  }
  return res
}
