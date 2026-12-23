import { lab, host, tab, path, parent, ok, err, own, event } from './model.js'
import { mount, sync } from './volume.js'

const trust = '/lab/.ssh/known_hosts',
  auth = '/lab/.ssh/authorized_keys',
  config = '/lab/.ssh/config'
const sites = {
  web: ['user', 22],
  blue: ['deploy', 2222],
  vault: ['user', 22],
  gate: ['user', 22],
  db: ['user', 22, 'gate'],
  app: ['user', 22, 'gate'],
}
const pub = (k) => 'ssh-ed25519 LAB-' + k
const identities = Object.keys(sites).map(
  (k) => (k === 'blue' ? '[blue]:2222' : k) + ' ' + pub('host-' + k) + '\n',
)
const home = (p) => path('/lab', p.replace(/^~\//, ''))
export function sshStart(options = {}) {
  const s = lab(
    {
      note: 'local only\n',
      'release/app': 'version 2\n',
      'release/.env': 'local\n',
      'release/lib/util': 'core\n',
      'release/cache.tmp': 'temp\n',
      info: 'laptop\n',
      trusted: identities.join(''),
      '.ssh/known_hosts': identities.join(''),
      '.ssh/team': 'LAB-PRIVATE team\n',
      '.ssh/team.pub': pub('team') + '\n',
      '.ssh/test': 'LAB-PRIVATE test\n',
      '.ssh/test.pub': pub('test') + '\n',
    },
    ['out', 'release/empty'],
    { '.ssh': 0o700, '.ssh/team': 0o600, '.ssh/test': 0o600, 'release/app': 0o750 },
  )
  s.ssh = { agent: [], tunnels: {}, ...options }
  for (const [k, [user, port]] of Object.entries(sites)) {
    const h = host(
      {
        info: k + '\n',
        note: k + ' only\n',
        report: 'ok ' + k + '\n',
        'live/app': 'v1\n',
        'live/.env': 'keep\n',
        'live/old': 'old\n',
        '.ssh/authorized_keys': k === 'vault' ? pub('team') + '\n' : pub('existing') + '\n',
      },
      ['in', 'logs'],
      { '.ssh': 0o700, '.ssh/authorized_keys': 0o600, report: 0o640 },
    )
    Object.assign(h, { user, port, mutable: ['/lab/live/app', '/lab/live/old', auth] })
    s.hosts[k] = h
  }
  const local = s.hosts.local
  local.mutable = [trust, config]
  if (options.broken) {
    local.files['/lab/stable'] = 'v1\n'
    s.hosts.web.files['/lab/live/app'] = 'broken\n'
  }
  if (options.badKey) local.modes['/lab/.ssh/team'] = 0o644
  if (options.badAuth) s.hosts.web.modes[auth] = 0o666
  if (options.badDir) s.hosts.web.modes['/lab/.ssh'] = 0o777
  if (options.keys) s.ssh.agent = options.keys.slice()
  if (options.config) local.files[config] = options.config
  if (options.noTrust)
    local.files[trust] = identities.filter((x) => !x.startsWith(options.noTrust + ' ')).join('')
  if (options.changed)
    local.files[trust] = local.files[trust].replace('host-' + options.changed, 'old-' + options.changed)
  if (options.missing) local.files[trust] = local.files[trust].replace(identities[1], '')
  local.mutable.push('/lab/.ssh/team')
  s.brief =
    (options.intro || 'local의 /lab에서 시작합니다. 파일은 호스트별로 분리됩니다.') +
    ' 접속 표와 현재 위치를 확인하세요. 키와 서버는 실습 전용입니다.'
  sshPanel(s)
  return s
}
export function sshPanel(s) {
  const t = tab(s),
    m = s.ssh
  if (m.switch) {
    const target = m.switch
    delete m.switch
    if (target !== 'local') m.saved = { cwd: t.cwd, env: t.env, mask: t.mask }
    Object.assign(t, target === 'local' ? m.saved : { cwd: '/lab', env: {}, mask: 0o022 }, {
      name: target,
    })
    if (target === 'local') delete m.saved
  }
  s.prompt = m.sftp
    ? 'sftp · ' + m.sftp.name
    : t.name === 'local'
      ? 'local'
      : s.hosts[t.name].user + '@' + t.name
  s.shellTitle = 'SSH 가상 실습'
  s.panel = {
    title: '연결 지도 · 외부 통신 없음',
    rows: [
      ['현재 세션', s.prompt + '  ' + (m.sftp?.cwd || t.cwd)],
      [
        '연습 서버',
        'web · gate · vault(키 필요)  user / 22\nblue  deploy / 2222    db · app  user / 22 via gate',
      ],
      ['에이전트', m.agent.join(', ') || '등록된 키 없음'],
      [
        '로컬 전달',
        Object.entries(m.tunnels)
          .map(([p, v]) => p + ' → ' + v)
          .join(', ') || '없음',
      ],
      ...(m.last ? [['최근 동작', m.last]] : []),
    ],
  }
}
function options(argv, valued, boolean, stop = true) {
  const flags = {},
    args = []
  while (argv.length) {
    let x = argv.shift()
    if (x === '--') {
      args.push(...argv)
      break
    }
    if (!x.startsWith('-') || x === '-') {
      args.push(x)
      if (stop) {
        args.push(...argv)
        break
      }
      continue
    }
    for (let i = 1; i < x.length; i++) {
      const f = x[i]
      if (valued.includes(f)) {
        const v = x.slice(i + 1) || argv.shift()
        if (!v) throw Error('missing operand -' + f)
        flags[f] = v
        break
      }
      if (!boolean.includes(f)) throw Error('unsupported option ' + x)
      flags[f] = true
    }
  }
  return { flags, args }
}
const ensure = (b, msg) => {
  if (!b) throw Error(msg)
}
async function read(fs, p) {
  return (await fs.exists(p)) ? await fs.readFile(p) : ''
}
function settings(raw, target, f) {
  const [name, user] = target.includes('@') ? target.split('@').reverse() : [target]
  const cfg = {}
  let active = true
  for (const line of raw.split('\n')) {
    const [key, ...v] = line.trim().split(/[\s=]+/),
      k = key.toLowerCase()
    if (!key || key.startsWith('#')) continue
    if (k === 'host') {
      active = v.includes(name) || v.includes('*')
      continue
    }
    ensure(
      ['hostname', 'user', 'port', 'identityfile', 'proxyjump', 'identitiesonly'].includes(k) && v.length,
      'Bad configuration option: ' + key,
    )
    if (active && !own(cfg, k)) cfg[k] = v.join(' ')
  }
  return {
    name: cfg.hostname || name,
    user: f.l || user || cfg.user || 'user',
    port: Number(f.p || f.P || cfg.port || 22),
    key: f.i || cfg.identityfile,
    jump: f.J || cfg.proxyjump,
  }
}
function display(x) {
  return (
    'hostname ' +
    x.name +
    '\nuser ' +
    x.user +
    '\nport ' +
    x.port +
    '\n' +
    (x.key ? 'identityfile ' + x.key + '\n' : '') +
    (x.jump ? 'proxyjump ' + x.jump + '\n' : '')
  )
}
export function sshCommands(s, fs, shell) {
  const m = s.ssh
  const record = (kind, info = {}, label = kind) => {
    m.last = label
    event(s, 'ssh', { kind, ...info })
  }
  async function identity(p) {
    const data = await read(fs, p)
    ensure(/^LAB-PRIVATE [\w.-]+\n$/.test(data), 'invalid practice identity: ' + p)
    const st = await fs.stat(p)
    ensure(!(st.mode & 0o077), 'UNPROTECTED PRIVATE KEY FILE! ' + p)
    return data.trim().split(' ')[1]
  }
  async function resolve(target, f, query = false) {
    const raw = await read(fs, home(f.F || config))
    if (f.F) ensure(await fs.exists(home(f.F)), 'configuration missing')
    const x = settings(raw, target, f)
    if (query) return x
    if (x.jump) {
      const jump = settings(raw, x.jump, {})
      ensure(
        jump.name === 'gate' && !jump.jump && jump.port === 22 && jump.user === 'user',
        'invalid jump host',
      )
      await resolve('user@gate', { p: 22 })
    }
    ensure(own(sites, x.name), 'Could not resolve hostname ' + x.name)
    const [user, port, jump] = sites[x.name]
    ensure(!jump || x.jump, 'Connection timed out')
    ensure(x.port === port, 'Connection refused')
    const known = await read(fs, trust)
    const id = identities[Object.keys(sites).indexOf(x.name)].trim()
    ensure(
      known.split('\n').includes(id),
      known.split('\n').some((k) => k.startsWith(id.split(' ')[0] + ' '))
        ? 'REMOTE HOST IDENTIFICATION HAS CHANGED'
        : 'Host key verification failed',
    )
    ensure(user === x.user, 'Permission denied (publickey)')
    const h = s.hosts[x.name]
    if (x.key || x.name === 'vault' || (x.name === 'web' && m.keyOnly)) {
      const keys = x.key ? [await identity(home(x.key))] : m.agent
      ensure(!(h.modes[auth] & 0o022) && !(h.modes['/lab/.ssh'] & 0o022), 'bad ownership or modes')
      x.used = keys.find((key) =>
        h.files[auth]?.split('\n').some((line) => line === pub(key) || line.startsWith(pub(key) + ' ')),
      )
      ensure(x.used, 'Permission denied (publickey)')
    }
    return x
  }
  async function transfer(source, dest, f, rs = false) {
    const local = tab(s).cwd
    const endpoint = async (name) => {
      if (!name.includes(':')) return { name: 'local', p: path(local, name), disk: fs }
      const [who, n] = name.split(':')
      const site = await resolve(who, { ...f, p: undefined })
      return { name: site.name, p: home(n || '.'), disk: await mount(s.hosts[site.name]) }
    }
    const a = await endpoint(source),
      b = await endpoint(dest)
    ensure((a.name === 'local') !== (b.name === 'local'), 'use one local and one remote endpoint')
    const st = await a.disk.lstat(a.p)
    ensure(st.isFile || st.isDirectory, 'unsupported source')
    const tree = st.isDirectory
    ensure(!tree || f.r || f.a, 'not a regular file · use recursive transfer')
    const contents = tree && rs && source.endsWith('/')
    const dir = (await b.disk.exists(b.p)) && (await b.disk.stat(b.p)).isDirectory
    const root = dir && !contents ? path(b.p, a.p.split('/').at(-1)) : b.p
    ensure(
      root.startsWith('/lab/') || (contents && root === '/lab' && !f.delete),
      'outside transfer area',
    )
    ensure(
      (await b.disk.exists(parent(root))) && (!dest.endsWith('/') || dir || tree),
      'No such directory',
    )
    const excluded = (p) =>
      f.exclude &&
      p
        .split('/')
        .some((n) => (f.exclude.startsWith('*') ? n.endsWith(f.exclude.slice(1)) : n === f.exclude))
    const changes = [],
      wanted = new Set()
    for (const p of a.disk
      .getAllPaths()
      .filter((p) => p === a.p || (tree && p.startsWith(a.p + '/')))
      .sort()) {
      const suffix = p.slice(a.p.length)
      if (excluded(suffix)) continue
      const q = root + suffix,
        stat = await a.disk.lstat(p)
      ensure(
        !stat.isSymbolicLink && b.disk.resolvePathWithSymlinks(q) === q,
        'link transfer not supported',
      )
      wanted.add(q)
      const old = (await b.disk.exists(q)) ? await b.disk.stat(q) : null
      ensure(!old || old.isDirectory === stat.isDirectory, 'incompatible destination')
      if (stat.isDirectory) {
        if (!old) {
          changes.push(q + '/')
          if (!f.n) await b.disk.mkdir(q, { recursive: true })
        }
      } else {
        if (old && f.ignore) continue
        const body = await a.disk.readFileBuffer(p)
        if (
          rs &&
          old &&
          (await b.disk.readFile(q)) === (await a.disk.readFile(p)) &&
          (!f.a || old.mode === stat.mode)
        )
          continue
        changes.push(q)
        if (!f.n) await b.disk.writeFile(q, body)
      }
      if (!f.n && (f.a || f.p)) {
        await b.disk.chmod(q, stat.mode)
        await b.disk.utimes(q, stat.mtime, stat.mtime)
      }
    }
    if (f.delete) {
      ensure(tree && contents && root.startsWith('/lab/'), 'use a dedicated destination directory')
      for (const q of b.disk
        .getAllPaths()
        .filter((p) => p.startsWith(root + '/'))
        .sort()
        .reverse()) {
        if (wanted.has(q) || excluded(q.slice(root.length))) continue
        changes.push('deleting ' + q)
        if (!f.n) await b.disk.rm(q)
      }
    }
    if (b.name !== 'local' && !f.n) await sync(b.disk, s.hosts[b.name])
    record(
      rs ? 'sync' : 'copy',
      { from: a.name, to: b.name, root, dry: !!f.n, changes },
      (f.n ? '미리보기 · ' : '') + a.name + ' → ' + b.name + ' · ' + changes.length + '개',
    )
    return ok(
      f.v || f.progress || f.n
        ? changes.map((v) => v + (f.progress && !f.n ? ' 100%' : '') + '\n').join('')
        : '',
    )
  }
  async function handle(cmd, a, c) {
    ensure(tab(s).name === 'local' || cmd === 'whoami', '먼저 exit로 local에 돌아오세요.')
    if (cmd === 'whoami') return ok((s.hosts[tab(s).name].user || 'user') + '\n')
    if (cmd === 'ssh-keygen') {
      const { flags: f, args } = options(a, 'tfCFR', 'ly')
      const p = path(c.cwd, f.f || '/lab/.ssh/id_ed25519')
      ensure(!args.length, 'unexpected argument')
      if (f.F || f.R) {
        const rows = (await read(fs, trust)).trim().split('\n').filter(Boolean)
        const names = rows.filter((v) => v.split(' ')[0] === (f.F || f.R))
        ensure(names.length, 'Host not found')
        if (f.R)
          await fs.writeFile(
            trust,
            rows
              .filter((x) => !names.includes(x))
              .map((x) => x + '\n')
              .join(''),
          )
        record(f.R ? 'forget' : 'known', { target: f.F || f.R })
        return ok(names.join('\n') + '\n')
      }
      if (f.y) return ok(pub(await identity(p)) + '\n')
      if (f.l) {
        const t = await read(fs, p)
        ensure(t.startsWith('ssh-ed25519 '), 'not a public key')
        return ok('256 SHA256:SIM-' + t.split(' ')[1].trim() + ' (ED25519)\n')
      }
      ensure(
        f.t === 'ed25519' && !(await fs.exists(p)) && !(await fs.exists(p + '.pub')),
        'choose ed25519 and a new path',
      )
      const id = p.split('/').at(-1)
      ensure(/^[\w.-]+$/.test(id), 'invalid key name')
      await fs.writeFile(p, 'LAB-PRIVATE ' + id + '\n')
      await fs.chmod(p, 0o600)
      await fs.writeFile(p + '.pub', pub(id) + (f.C ? ' ' + f.C : '') + '\n')
      record('generate', { p })
      return ok('Created virtual key pair ' + p + ' (simulation)\n')
    }
    if (cmd === 'ssh-copy-id') {
      const { flags: f, args } = options(a, 'ip', '')
      ensure(args.length === 1 && f.i, 'use -i public-file host')
      const x = await resolve(args[0], { p: f.p }),
        h = s.hosts[x.name]
      const line = await read(fs, path(c.cwd, f.i))
      ensure(
        line.startsWith('ssh-ed25519 LAB-') && line.trim().split('\n').length === 1,
        'public key required',
      )
      if (!h.files[auth]?.includes(line.trim()))
        h.files[auth] = (h.files[auth] || '') + line.trim() + '\n'
      record('install', { site: x.name, key: line.trim() })
      return ok('authorized_keys updated\n')
    }
    if (cmd === 'ssh-add') {
      const { flags: f, args } = options(a, '', 'lLdD')
      if (f.l || f.L) {
        record('list', { keys: [...m.agent], public: !!f.L })
        return ok(m.agent.map((v) => (f.L ? pub(v) : '256 SHA256:SIM-' + v)).join('\n') + '\n')
      }
      if (f.D) {
        m.agent = []
        return ok()
      }
      ensure(args.length, 'specify a practice identity')
      for (const n of args) {
        const id = await identity(path(c.cwd, n))
        m.agent = m.agent.filter((v) => v !== id)
        if (!f.d) m.agent.push(id)
      }
      return ok()
    }
    if (cmd === 'curl') {
      const url = a.at(-1)?.match(/^http:\/\/(?:127\.0\.0\.1|localhost):(\d+)\/health$/)
      ensure(
        url && a.slice(0, -1).every((x) => /^-[fsS]+$/.test(x)) && m.tunnels[url[1]],
        'no local service',
      )
      const to = m.tunnels[url[1]]
      ensure(/^(web:8080|app:8000|db:8081)$/.test(to), 'upstream unavailable')
      record('probe', { port: url[1], to })
      return ok(to + ' OK\n')
    }
    if (cmd === 'sftp-session') {
      const r = m.sftp,
        h = s.hosts[r.name],
        op = a.shift()
      const p = path(r.cwd, a[0] || '.')
      let out = ''
      if (op === 'bye' || op === 'exit' || op === 'quit') delete m.sftp
      else if (op === 'pwd') out = r.cwd + '\n'
      else if (op === 'lpwd') out = r.local + '\n'
      else if (op === 'cd') {
        ensure(h.dirs.includes(p), 'remote directory missing')
        r.cwd = p
      } else if (op === 'lcd') {
        const q = path(r.local, a[0])
        ensure((await fs.stat(q)).isDirectory, 'missing directory')
        r.local = q
      } else if (op === 'ls' || op === 'lls') {
        const remote = op === 'ls'
        out =
          (await (remote ? await mount(h) : fs).readdir(remote ? p : path(r.local, a[0])))
            .sort()
            .join('\n') + '\n'
      } else if (op === 'put' || op === 'get') {
        ensure(a.length && a.length <= 2, 'specify file')
        const loc = path(r.local, a[op === 'put' ? 0 : 1] || '.')
        const rem = r.target + ':' + path(r.cwd, a[op === 'get' ? 0 : 1] || '.')
        await transfer(...(op === 'put' ? [loc, rem] : [rem, loc]), r.flags)
      } else if (op === 'mkdir' && a.length === 1) {
        ensure(
          p.startsWith('/lab/') && h.dirs.includes(parent(p)) && !h.dirs.includes(p),
          'invalid directory',
        )
        h.dirs.push(p)
      } else throw Error('sftp: pwd lpwd cd lcd ls lls get put mkdir bye')
      record('sftp', { op, name: r.name, out })
      return ok(out)
    }
    if (cmd === 'rsync' || cmd === 'scp') {
      const rs = cmd === 'rsync',
        extra = {}
      const opt = a.filter((x) => {
        if (!rs || !x.startsWith('--')) return true
        if (x.startsWith('--exclude=')) extra.exclude = x.slice(10)
        else if (x === '--ignore-existing') extra.ignore = true
        else if (x === '--dry-run') extra.n = true
        else if (x === '--delete') extra.delete = true
        else if (x === '--progress') extra.progress = true
        else throw Error('unsupported ' + x)
        return false
      })
      const { flags, args } = options(opt, rs ? '' : 'PiJ', rs ? 'arvnp' : 'rpv', false)
      ensure(args.length === 2, 'source and destination required')
      return transfer(args[0], args[1], { ...flags, ...extra }, rs)
    }
    const { flags: f, args } = options(a, cmd === 'ssh' ? 'pliFJL' : 'PiJ', cmd === 'ssh' ? 'vGNf' : '')
    const target = args.shift()
    ensure(target, 'missing destination')
    const x = await resolve(target, f, f.G)
    if (f.G) {
      record('config', { ...x, target })
      return ok(display(x))
    }
    if (cmd === 'sftp') {
      ensure(!args.length, 'unexpected operand')
      m.sftp = { name: x.name, target, cwd: '/lab', local: c.cwd, flags: f }
      return ok('Connected. sftp> pwd · ls · cd · get · put · lcd · bye\n')
    }
    if (f.L) {
      const pair = f.L.match(/^(?:127\.0\.0\.1:)?(\d+):([a-z]+):(\d+)$/)
      ensure(
        pair && f.N && f.f && !args.length && Number(pair[1]) > 0 && Number(pair[1]) <= 65535,
        'use -fN -L LOCAL:HOST:PORT',
      )
      ensure(!m.tunnels[pair[1]], 'Address already in use')
      ensure(
        pair[2] === x.name || (x.name === 'gate' && ['db', 'app'].includes(pair[2])),
        'unknown practice route',
      )
      m.tunnels[pair[1]] = pair[2] + ':' + pair[3]
      record('forward', { ...x, local: pair[1] })
      return ok('Local forwarding on ' + pair[1] + '\n')
    }
    ensure(!f.N && !f.f, 'use -fN with -L')
    const log = f.v ? 'Authenticated to ' + x.name + ' as ' + x.user + '\n' : ''
    if (!args.length) {
      m.switch = x.name
      record('login', { ...x, target, explicit: !!f.l, verbose: !!f.v }, 'local → ' + x.name)
      return ok(log + 'Connected to ' + x.name + '. exit 으로 돌아옵니다.\n')
    }
    const remote = lab()
    remote.hosts = { [x.name]: s.hosts[x.name] }
    tab(remote).name = x.name
    const result = await shell(remote, args.join(' '))
    record(
      'remote',
      {
        ...x,
        target,
        verbose: !!f.v,
        status: result.exitCode,
        out: result.stdout.slice(0, 600),
        runs: remote.events.filter((e) => e.type === 'run').map((e) => e.name),
      },
      x.name + ' · exit ' + result.exitCode,
    )
    return { ...result, stderr: log + result.stderr }
  }
  return Object.fromEntries(
    [
      'ssh',
      'ssh-copy-id',
      'ssh-keygen',
      'ssh-add',
      'scp',
      'sftp',
      'rsync',
      'curl',
      'sftp-session',
      'whoami',
    ].map((name) => [
      name,
      async (a, c) => {
        try {
          return await handle(name, a.slice(), c)
        } catch (e) {
          record('error', { message: e.message, verbose: a.some((x) => /^-v/.test(x)) }, e.message)
          return err(name + ': ' + e.message, 255)
        }
      },
    ]),
  )
}
