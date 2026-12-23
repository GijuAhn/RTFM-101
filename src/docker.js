import { parse } from 'yaml'
import { lab, ok, err, event, own, path, copy } from './model.js'
const valid = (v, msg = 'invalid arguments') => {
  if (!v) throw Error(msg)
}
const name = (n) => {
  valid(
    typeof n === 'string' && /^[a-zA-Z0-9][\w.-]*$/.test(n) && !(n in Object.prototype),
    'invalid name',
  )
  return n
}
const tag = (v) => {
  valid(typeof v === 'string' && /^[\w.-]+(\/[\w.-]+)*(:[\w.-]+)?$/.test(v), 'invalid image')
  return v.includes(':') ? v : v + ':latest'
}
const image = (id, port = 0, cmd = [], files = {}) => ({
  id,
  port,
  cmd,
  entry: [],
  cwd: '/',
  env: {},
  files,
  history: [],
})
const catalog = {
  'alpine:3': image('a3', 0, ['sh'], { '/etc/os-release': 'Alpine Linux\n' }),
  'nginx:1': image('w1', 80, ['nginx'], { '/usr/share/nginx/html/index.html': 'Welcome\n' }),
  'api:v1': image('api1', 8000, ['serve'], { '/app/version': 'v1\n' }),
  'api:v2': image('api2', 8000, ['serve'], { '/app/version': 'v2\n' }),
  'api:bad': image('api3', 8000, ['serve'], { '/app/version': 'bad\n' }),
  'db:1': image('db1', 5432, ['database']),
  'redis:7': image('r7', 6379, ['redis-server']),
  'builder:1': image('build1', 0, ['sh'], { '/bin/compiler': 'tools\n' }),
}
for (const k of ['alpine', 'nginx', 'redis'])
  catalog[k + ':latest'] = catalog[Object.keys(catalog).find((x) => x.startsWith(k + ':'))]
const base = 'FROM alpine:3\nWORKDIR /app\nCOPY msg /app/msg\nCMD ["cat","/app/msg"]\n'
export const stack =
  'services:\n  db:\n    image: db:1\n    volumes: [store:/data]\n  cache:\n    image: redis:7\n  api:\n    image: api:v1\n    depends_on: [db, cache]\n    ports: ["8080:8000"]\n    environment:\n      DB_HOST: db\n      CACHE_HOST: cache\nvolumes:\n  store: {}\n'
export function dockerStart(o = {}) {
  const s = lab(
    {
      note: 'original\n',
      msg: 'hello\n',
      next: 'updated\n',
      'site/index.html': 'home\n',
      'app.env': 'ZONE=east\nMODE=prod\n',
      'secret.txt': 'private\n',
      'compose.yaml': o.yaml || stack,
      Dockerfile: o.recipe ?? base,
      ...o.files,
    },
    ['out', 'shared'],
  )
  s.hosts.local.mutable = ['/lab/Dockerfile', '/lab/compose.yaml', '/lab/msg', '/lab/.dockerignore']
  const d = (s.docker = {
    serial: 0,
    images: {},
    boxes: {},
    networks: ['bridge'],
    volumes: {},
    registry: {},
    cache: [],
    ...o.state,
  })
  for (const v of o.images || ['alpine:3', 'nginx:1', 'api:v1']) d.images[tag(v)] = copy(catalog[tag(v)])
  for (const x of o.boxes || []) {
    const [id, ref = 'nginx:1', extra = {}] = typeof x === 'string' ? [x] : x
    d.images[tag(ref)] = copy(catalog[tag(ref)])
    d.boxes[id] = Object.assign(container(d, id, tag(ref)), extra)
  }
  d.keep = o.keep || []
  s.brief =
    (o.intro || 'local의 /lab에서 시작합니다. 상태판과 ls, cat으로 파일과 자원을 확인하세요.') +
    ' 가상 이미지 목록은 사용법에서 확인할 수 있습니다.'
  s.shellTitle = 'Docker 실습기'
  dockerPanel(s)
  return s
}
export function dockerPanel(s) {
  const d = s.docker
  s.prompt = d.attach ? 'sh · ' + d.attach : 'local'
  s.panel = {
    title: 'Docker · 가상 엔진',
    rows: [
      ['이미지', Object.keys(d.images).join(' · ') || '없음'],
      [
        '컨테이너',
        Object.values(d.boxes)
          .map(
            (b) =>
              b.name +
              ' ' +
              b.ref +
              ' ' +
              b.status +
              (b.health ? ' (' + b.health + ')' : '') +
              b.ports.map((x) => ' ' + x).join(''),
          )
          .join('\n') || '없음',
      ],
      ['네트워크', d.networks.join(' · ')],
      ['볼륨', Object.keys(d.volumes).join(' · ') || '없음'],
    ],
  }
}
function container(d, id, ref) {
  const im = d.images[ref]
  valid(im, 'No such image')
  return {
    name: id,
    id: 'c' + ++d.serial,
    ref,
    image: im.id,
    status: 'running',
    env: { ...im.env },
    cwd: im.cwd,
    cmd: [...im.entry, ...im.cmd],
    ports: [],
    nets: ['bridge'],
    mounts: [],
    files: copy(im.files),
    logs: ['created', 'started ' + ref],
    restarts: 0,
    port: im.port,
  }
}
function cli(a, values = '', switches = '', stop = true) {
  const rest = a.slice(),
    args = [],
    opts = {}
  while (rest.length) {
    let x = rest.shift()
    if (x === '--') {
      args.push(...rest)
      break
    }
    if (!x.startsWith('-')) {
      args.push(x)
      if (stop) {
        args.push(...rest)
        break
      }
      continue
    }
    if (!x.startsWith('--') && x.length > 2 && switches.split(' ').includes(x.slice(0, 2))) {
      rest.unshift('-' + x.slice(2))
      x = x.slice(0, 2)
    }
    const [key, assigned] = x.split(/=(.*)/)
    if (values.split(' ').includes(key)) {
      const v = assigned ?? rest.shift()
      valid(v, 'missing value ' + key)
      ;(opts[key] ??= []).push(v)
    } else if (switches.split(' ').includes(key) && assigned === undefined) opts[key] = [true]
    else throw Error('unsupported option ' + x)
  }
  return {
    args,
    all: (...keys) => keys.flatMap((k) => opts[k] || []),
    get: (...keys) => keys.flatMap((k) => opts[k] || []).at(-1),
  }
}
function cmdParts(v) {
  if (v.startsWith('[')) {
    const a = JSON.parse(v)
    valid(Array.isArray(a) && a.every((x) => typeof x === 'string'))
    return a
  }
  return v.trim().split(/\s+/)
}
function variable(env, pair) {
  const [key, v] = pair.split(/=(.*)/)
  valid(v !== undefined && /^[A-Za-z_]\w*$/.test(key) && !(key in Object.prototype), 'use NAME=value')
  env[key] = v
}
async function build(d, a, fs, cwd) {
  const { get, args } = cli(a, '-f --file -t --tag --target', '--no-cache', false)
  valid(args.length === 1, 'build needs context')
  const context = path(cwd, args[0]),
    file = path(cwd, get('-f', '--file') || args[0] + '/Dockerfile')
  const dockerfile = await fs.readFile(file)
  const ignore = (await fs.exists(context + '/.dockerignore'))
    ? (await fs.readFile(context + '/.dockerignore')).trim().split(/\s+/)
    : []
  const stages = {},
    result = [],
    cache = []
  let im,
    prior = '',
    stage = ''
  for (const row of dockerfile.split('\n')) {
    if (!row.trim() || row.trim().startsWith('#')) continue
    const [, keyword, info] = row.trim().match(/^(\S+)\s+(.+)$/) || []
    const op = keyword?.toUpperCase()
    valid(info, 'bad Dockerfile line')
    let key = row
    if (op === 'FROM') {
      if (stage && stage === get('--target')) break
      const [base, as, alias] = info.split(/\s+/)
      valid(!as || as.toUpperCase() === 'AS')
      const origin = stages[base] || d.images[tag(base)] || catalog[tag(base)]
      valid(origin?.files, 'unknown base ' + base)
      im = copy(origin)
      stage = alias ? name(alias) : String(Object.keys(stages).length)
      stages[stage] = im
      prior = im.id
    } else {
      valid(im, 'FROM required')
      if (op === 'WORKDIR') im.cwd = path(im.cwd, info)
      else if (op === 'CMD') im.cmd = cmdParts(info)
      else if (op === 'ENTRYPOINT') {
        im.entry = cmdParts(info)
        im.cmd = []
      } else if (op === 'EXPOSE') {
        valid(/^\d+$/.test(info))
        im.expose = +info
      } else if (op === 'ENV') variable(im.env, info)
      else if (op === 'HEALTHCHECK') {
        valid(info.startsWith('CMD '))
        im.health = info
      } else if (op === 'RUN' || op === 'COPY') {
        const words = info.split(/\s+/)
        const from = words[0].startsWith('--from=') ? words.shift().slice(7) : null
        if (op === 'RUN') valid(words.shift() === 'cp', 'practice RUN supports cp')
        valid(words.length === 2, 'one source and destination')
        const [src, dst] = words
        let body
        if (op === 'RUN') body = im.files[path(im.cwd, src)]
        else if (from !== null) body = stages[from]?.files?.[path('/', src)]
        else {
          const p = path(context, src)
          valid(p.startsWith(context + '/') && !ignore.includes(src), 'excluded or outside context')
          body = await fs.readFile(p)
        }
        valid(body !== undefined, 'file missing ' + src)
        im.files[path(im.cwd, dst.endsWith('/') ? dst + src.split('/').at(-1) : dst)] = body
        key += JSON.stringify(body)
      } else throw Error('unsupported Dockerfile instruction ' + op)
    }
    prior += '|' + key
    valid(prior.length <= 16000, 'context too large')
    const hit = d.cache.includes(prior) && !get('--no-cache')
    result.push((hit ? 'CACHED ' : 'RUN ') + row)
    cache.push(prior)
    im.history.push(row)
  }
  valid(im && (!get('--target') || get('--target') === stage), 'missing stage')
  d.cache = [...new Set([...d.cache, ...cache])].slice(-60)
  im.id = 'img' + ++d.serial
  const ref = tag(get('-t', '--tag') || im.id)
  d.images[ref] = im
  return { ref, output: result.join('\n') + '\nBuilt ' + ref }
}

export function dockerCommands(s, fs) {
  const d = s.docker
  const getBox = (k) => {
    const b = own(d.boxes, k) ? d.boxes[k] : Object.values(d.boxes).find((x) => x.id === k)
    valid(b, 'No such container: ' + k)
    return b
  }
  const picture = (k) => d.images[tag(k)] || Object.values(d.images).find((x) => x.id === k)
  const pull = (k) => {
    const ref = tag(k),
      im = d.registry[ref] || catalog[ref]
    valid(im, 'image unavailable ' + ref)
    d.images[ref] = copy(im)
    return ref
  }
  const record = (op, target, value = '', data = {}) => {
    const output = String(value)
    event(s, 'docker', { op, target, result: output.slice(0, 1400), ...data })
    return ok(output ? output + '\n' : '')
  }
  const getFile = async (b, p, v) => {
    p = path(b.cwd, p)
    const m = b.mounts.find((m) => p.startsWith(m.dest + '/'))
    valid(v === undefined || !m?.ro, 'Read-only file system')
    if (m?.bind) {
      const q = m.src + p.slice(m.dest.length)
      if (v !== undefined) await fs.writeFile(q, v)
      return fs.readFile(q)
    }
    const files = m ? d.volumes[m.src] : b.files
    const k = m ? p.slice(m.dest.length) : p
    if (v !== undefined) files[k] = v
    valid(own(files, k), 'file not found ' + p)
    return files[k]
  }
  const resolve = (b, n) => {
    const dst = d.boxes[n]
    valid(
      dst?.status === 'running' && b.nets.some((k) => k !== 'bridge' && dst.nets.includes(k)),
      'name resolution failed: ' + n,
    )
    return dst
  }
  const response = async (b, route) => {
    valid(b.status === 'running' && b.health !== 'unhealthy', 'upstream unavailable')
    if (b.port === 80)
      return route === '/health' ? 'OK' : (await getFile(b, '/usr/share/nginx/html/index.html')).trim()
    valid(b.port === 8000, 'no HTTP service')
    if (b.env.DB_HOST) resolve(b, b.env.DB_HOST)
    if (b.env.CACHE_HOST) resolve(b, b.env.CACHE_HOST)
    return (await getFile(b, '/app/version')).trim() + ' OK'
  }
  async function execute(b, args) {
    const [cmd, ...v] = args
    if (cmd === 'cat' && v.length === 1) return (await getFile(b, v[0])).trimEnd()
    if (cmd === 'pwd' && !v.length) return b.cwd
    if (cmd === 'hostname' && !v.length) return b.name
    if (cmd === 'echo') return v.join(' ')
    if (cmd === 'printenv' && v.length === 1) {
      valid(own(b.env, v[0]), 'variable unset')
      return b.env[v[0]]
    }
    if (cmd === 'sh' && v[0] === '-c') {
      const match = v[1]?.match(/^echo (.+?)\s*>\s*(\S+)$/)
      valid(match, 'supported: sh -c "echo VALUE > FILE"')
      await getFile(b, match[2], match[1] + '\n')
      return ''
    }
    if (cmd === 'getent' && v[0] === 'hosts') return resolve(b, v[1]).name
    if (cmd === 'curl') {
      const url = v.at(-1)?.match(/^http:\/\/([\w-]+):(\d+)(\/.*)?$/)
      valid(url, 'invalid service URL')
      const dst = resolve(b, url[1])
      valid(dst.port === +url[2], 'port refused')
      return response(dst, url[3] || '/')
    }
    throw Error('unsupported container command: ' + cmd)
  }
  function checkPorts(b) {
    for (const p of b.ports) {
      const parts = p.split(':')
      valid(
        /^(?:127\.0\.0\.1:)?\d+:\d+$/.test(p) && parts.slice(-2).every((n) => +n > 0 && +n <= 65535),
        'invalid published port',
      )
      valid(
        !Object.values(d.boxes).some(
          (x) =>
            x !== b &&
            x.status === 'running' &&
            x.ports.some((y) => y.split(':').at(-2) === parts.at(-2)),
        ),
        'port already allocated',
      )
    }
  }
  const start = async (a, c, project = false) => {
    const { args, get, all } = cli(
      a,
      '--name -p --publish -e --env --env-file -v --volume --network --entrypoint -w --workdir --health-cmd',
      '-d -i -t --rm --detach --interactive --tty',
    )
    const ref = tag(args.shift()),
      id = name(get('--name') || 'lab-' + (d.serial + 1))
    valid(!own(d.boxes, id), 'container name is in use')
    if (!d.images[ref]) pull(ref)
    const im = d.images[ref],
      b = container(d, id, ref)
    b.project = project
    b.ports = all('-p', '--publish')
    checkPorts(b)
    b.detach = !!get('-d', '--detach')
    b.interactive = !!get('-i', '--interactive')
    b.tty = !!get('-t', '--tty')
    b.auto = !!get('--rm')
    b.nets = [get('--network') || 'bridge']
    valid(d.networks.includes(b.nets[0]), 'network not found')
    b.cwd = get('-w', '--workdir') || im.cwd
    for (const f of all('--env-file')) {
      const txt = await fs.readFile(path(c.cwd, f))
      for (const kv of txt.split('\n')) if (kv.trim() && !kv.startsWith('#')) variable(b.env, kv)
    }
    for (const kv of all('-e', '--env')) variable(b.env, kv)
    for (const spec of all('-v', '--volume')) {
      const [src, dest, mode] = spec.split(':')
      valid(
        src && dest?.startsWith('/') && (!mode || ['ro', 'rw'].includes(mode)),
        'expected source:/target[:ro]',
      )
      const bind = src.startsWith('.') || src.startsWith('/')
      if (bind) valid((await fs.stat(path(c.cwd, src))).isDirectory, 'bind directory missing')
      else d.volumes[name(src)] ??= {}
      b.mounts.push({ src: bind ? path(c.cwd, src) : src, dest, bind, ro: mode === 'ro' })
    }
    const entry = get('--entrypoint')
    b.cmd = [...(entry ? [entry] : im.entry), ...(args.length ? args : entry ? [] : im.cmd)]
    if (im.id === 'api3' || b.env.FAIL === '1') {
      b.status = 'exited'
      b.logs.push('ERROR invalid configuration')
      b.health = 'unhealthy'
    } else if (get('--health-cmd') || im.health) {
      const health = get('--health-cmd') || im.health
      const test = health.startsWith('[') ? JSON.parse(health).join(' ') : health
      const cmd = test.replace(/^CMD(?:-SHELL)? /, '').trim()
      valid(
        ['true', 'false'].includes(cmd) || /^test -f \/[\w./-]+$/.test(cmd),
        'use true, false or test -f /path',
      )
      b.check = cmd
      b.health =
        cmd === 'true' || (cmd.startsWith('test ') && own(b.files, cmd.slice(8)))
          ? 'healthy'
          : 'unhealthy'
    }
    let out = b.id
    if (!['nginx', 'serve', 'database', 'redis-server'].includes(b.cmd[0])) {
      if (b.cmd[0] === 'sh' && b.cmd.length === 1) {
        if (b.interactive && b.tty && !b.detach) d.attach = id
        else if (!b.interactive) b.status = 'exited'
      } else {
        const res = await execute(b, b.cmd)
        b.logs.push(res)
        b.status = 'exited'
        out = b.detach ? b.id : res
      }
    }
    if (b.status === 'running' || !b.auto) d.boxes[id] = b
    return record('run', id, out, { ref, status: b.status, auto: b.auto, cmd: b.cmd })
  }
  async function compose(a, c) {
    const [op, ...flags] = a
    const { args, get } = cli(
      op === 'exec' ? [] : flags,
      '',
      '-d -v --volumes --services --no-deps --wait --force-recreate',
      false,
    )
    const raw = await fs.readFile(path(c.cwd, 'compose.yaml'))
    valid(raw.length < 12000, 'compose file too large')
    const doc = parse(raw, { maxAliasCount: 0 })
    valid(doc?.services && typeof doc.services === 'object', 'services required')
    const services = Object.keys(doc.services).map(name)
    valid(services.length && services.length <= 8, 'service count')
    if (op === 'config')
      return record('compose.config', 'project', get('--services') ? services.join('\n') : raw.trim())
    if (op === 'down') {
      for (const b of Object.values(d.boxes)) if (b.project) delete d.boxes[b.name]
      if (get('-v', '--volumes')) for (const key of Object.keys(doc.volumes || {})) delete d.volumes[key]
      if (!Object.values(d.boxes).some((b) => b.nets.includes('lab_default')))
        d.networks = d.networks.filter((x) => x !== 'lab_default')
      return record('compose.down', 'project', 'Removed services')
    }
    if (op === 'ps')
      return record(
        'compose.ps',
        'project',
        Object.values(d.boxes)
          .filter((x) => x.project)
          .map((b) => b.name + ' ' + b.status)
          .join('\n'),
      )
    if (op === 'exec' || op === 'logs' || op === 'stop' || op === 'restart') {
      valid(getBox(flags[0]).project, 'unknown service')
      return docker([op, ...flags], c)
    }
    valid(op === 'up', 'supported compose: config up ps exec logs stop restart down')
    if (!d.networks.includes('lab_default')) d.networks.push('lab_default')
    const active = new Set(),
      done = new Set()
    async function up(k) {
      valid(services.includes(k) && !active.has(k), 'missing or circular dependency')
      if (done.has(k)) return
      active.add(k)
      const item = doc.services[k]
      valid(
        item?.image &&
          Object.keys(item).every((x) =>
            ['image', 'ports', 'environment', 'volumes', 'healthcheck', 'depends_on'].includes(x),
          ),
        'unsupported service field',
      )
      const deps = item.depends_on || []
      if (!get('--no-deps'))
        for (const n of Array.isArray(deps) ? deps : Object.keys(deps)) {
          await up(n)
          if (deps[n]?.condition === 'service_healthy')
            valid(getBox(n).health === 'healthy', 'dependency is not healthy')
        }
      const opt = ['--name', k, '-d', '--network', 'lab_default']
      for (const p of item.ports || []) opt.push('-p', String(p))
      for (const v of item.volumes || []) opt.push('-v', v)
      for (const [key, v] of Object.entries(item.environment || {}))
        opt.push('-e', Array.isArray(item.environment) ? v : key + '=' + v)
      if (item.healthcheck) opt.push('--health-cmd', JSON.stringify(item.healthcheck.test))
      const prior = d.boxes[k]
      valid(!prior || prior.project, 'name is in use')
      const signature = JSON.stringify(item)
      if (prior && prior.signature === signature && !get('--force-recreate')) {
        checkPorts(prior)
        prior.status = 'running'
      } else {
        delete d.boxes[k]
        try {
          await start([...opt, item.image], c, true)
        } catch (e) {
          if (prior) d.boxes[k] = prior
          throw e
        }
        getBox(k).signature = signature
      }
      active.delete(k)
      done.add(k)
    }
    for (const k of args.length ? args : services) await up(k)
    return record('compose.up', 'project', [...done].join('\n'))
  }

  async function docker(args, c) {
    const a = args.slice()
    let op = a.shift()
    if (['container', 'image'].includes(op)) {
      const group = op
      op = a.shift()
      if (op === 'ls') op = group === 'image' ? 'images' : 'ps'
      else if (op === 'rm' && group === 'image') op = 'rmi'
    }
    if (op === 'compose') return compose(a, c)
    if (op === 'run') return start(a, c)
    if (op === 'build') {
      const result = await build(d, a, fs, c.cwd)
      return record('build', result.ref, result.output)
    }
    if (op === 'ps' || op === 'images') {
      const { args, get } = cli(a, '-f --filter --format', '-a -q --quiet --all', false)
      const format = get('--format')
      valid(args.length <= (op === 'images' ? 1 : 0))
      const quiet = get('-q', '--quiet'),
        filter = get('-f', '--filter')
      const rows = []
      for (const [n, b] of Object.entries(op === 'ps' ? d.boxes : d.images)) {
        if (op === 'ps' && b.status !== 'running' && !get('-a', '--all')) continue
        if (args[0] && !(n.startsWith(args[0] + ':') || n === args[0])) continue
        if (filter) {
          const [k, v] = filter.split('=')
          valid(['status', 'name', 'ancestor'].includes(k) && v)
          if (k === 'name' ? !n.includes(v) : k === 'status' ? b.status !== v : b.ref !== tag(v)) continue
        }
        const fields = {
          ID: b.id,
          Names: n,
          Image: b.ref,
          State: b.status,
          Repository: n.split(':')[0],
          Tag: n.split(':')[1],
        }
        rows.push(
          quiet
            ? b.id
            : format
              ? format.replace(/\{\{\.(\w+)\}\}/g, (_, k) => {
                  valid(fields[k], 'unknown field')
                  return fields[k]
                })
              : op === 'ps'
                ? [b.id, b.ref, b.status, n, ...b.ports].join(' ')
                : n + ' ' + b.id,
        )
      }
      return record(op, 'list', rows.join('\n'))
    }
    if (['pull', 'push', 'tag', 'rmi', 'history'].includes(op)) {
      valid(a.length === (op === 'tag' ? 2 : 1))
      const ref = tag(a[0])
      if (op === 'pull') pull(ref)
      else {
        const im = picture(ref)
        valid(im, 'No such image')
        if (op === 'tag') d.images[tag(a[1])] = copy(im)
        if (op === 'push') {
          valid(ref.startsWith('lab/'), 'only lab/ registry')
          d.registry[ref] = copy(im)
        }
        if (op === 'rmi') {
          valid(!Object.values(d.boxes).some((b) => b.ref === ref), 'image in use')
          delete d.images[ref]
        }
        if (op === 'history') return record(op, ref, im.history.slice().reverse().join('\n'))
      }
      return record(
        op,
        ref,
        op + ' ' + ref,
        op === 'tag' ? { alias: tag(a[1]), id: d.images[tag(a[1])].id } : {},
      )
    }
    if (op === 'volume' || op === 'network') {
      const [sub, n, target] = a,
        net = op === 'network'
      const items = () => (net ? d.networks : Object.keys(d.volumes))
      if (sub === 'ls' && !n) return record(op + '.ls', 'list', items().join('\n'))
      name(n)
      if (sub === 'create') {
        if (net) {
          valid(!items().includes(n), 'network exists')
          d.networks.push(n)
        } else d.volumes[n] ??= {}
      } else {
        valid(items().includes(n), 'not found ' + n)
        const attached = Object.values(d.boxes)
          .filter((b) => (net ? b.nets.includes(n) : b.mounts.some((m) => m.src === n)))
          .map((b) => b.name)
        if (sub === 'inspect')
          return record(op + '.inspect', n, JSON.stringify({ Name: n, Containers: attached }))
        if (sub === 'rm') {
          valid(!attached.length && n !== 'bridge', 'resource in use')
          if (net) d.networks = d.networks.filter((x) => x !== n)
          else delete d.volumes[n]
        } else if (net && ['connect', 'disconnect'].includes(sub)) {
          const b = getBox(target)
          valid((sub === 'disconnect') === b.nets.includes(n), 'check network membership')
          b.nets = sub === 'connect' ? [...b.nets, n] : b.nets.filter((x) => x !== n)
        } else throw Error('unsupported operation')
      }
      return record(op + '.' + sub, n, n)
    }
    if (['stop', 'start', 'restart', 'rm'].includes(op)) {
      const { args, get } = cli(a, '', op === 'rm' ? '-f --force' : '')
      valid(args.length)
      for (const k of args) {
        const b = getBox(k)
        if (op === 'rm') {
          valid(b.status === 'exited' || get('-f', '--force'), 'stop container first')
          delete d.boxes[b.name]
        } else if (op === 'stop') {
          b.status = 'exited'
          b.logs.push('stopped')
          if (b.auto) delete d.boxes[b.name]
        } else {
          checkPorts(b)
          if (op === 'restart') b.restarts++
          b.logs.push(op)
          b.status = b.image === 'api3' || b.env.FAIL === '1' ? 'exited' : 'running'
        }
      }
      return record(op, args[0], args.join('\n'))
    }
    if (op === 'port') {
      valid(a.length === 1)
      return record(op, a[0], getBox(a[0]).ports.join('\n'))
    }
    if (op === 'inspect') {
      const { get, args } = cli(a, '-f --format', '', false)
      valid(args.length === 1)
      const n = args[0],
        b = own(d.boxes, n) ? getBox(n) : picture(n)
      valid(b, 'not found')
      const data = {
        Id: b.id,
        Name: b.name,
        Image: b.image,
        State: { Status: b.status, Running: b.status === 'running', Health: { Status: b.health } },
        Config: {
          Image: b.ref,
          WorkingDir: b.cwd,
          Cmd: b.cmd,
          Env: Object.entries(b.env).map((x) => x.join('=')),
          Entrypoint: b.entry,
        },
        Mounts: b.mounts,
        NetworkSettings: { Ports: b.ports, Networks: b.nets },
      }
      let value = data
      if (get('-f', '--format')) {
        const match = get('-f', '--format').match(/^\{\{\s*\.([\w.]+)\s*\}\}$/)
        valid(match, 'unsupported format')
        for (const key of match[1].split('.')) {
          valid(value && own(value, key) && value[key] !== undefined, 'no field ' + key)
          value = value[key]
        }
      }
      return record(op, n, typeof value === 'object' ? JSON.stringify(value) : value)
    }
    if (op === 'logs') {
      const { get, args } = cli(a, '--tail -n', '', false),
        n = get('--tail', '-n') || 'all',
        b = getBox(args[0])
      valid(args.length === 1 && (n === 'all' || /^\d+$/.test(n)))
      return record(
        op,
        b.name,
        (n === 'all' ? b.logs : b.logs.slice(Math.max(0, b.logs.length - Number(n)))).join('\n'),
      )
    }
    if (op === 'exec') {
      const { args, get } = cli(a, '-w --workdir', '-i -t')
      const b = getBox(args.shift())
      valid(b.status === 'running', 'container is not running')
      if (args[0] === 'sh' && args.length === 1 && get('-i') && get('-t')) {
        d.attach = b.name
        d.exec = true
        return record('attach', b.name, 'exec sh · exit')
      }
      const cwd = get('-w', '--workdir') || b.cwd
      return record(op, b.name, await execute({ ...b, cwd }, args), { command: args[0] })
    }
    if (op === 'cp') {
      valid(a.length === 2 && a[0].includes(':') !== a[1].includes(':'))
      const from = a[0].includes(':'),
        [n, p] = a[from ? 0 : 1].split(':')
      const b = getBox(n),
        local = path(c.cwd, a[from ? 1 : 0])
      if (from) await fs.writeFile(local, await getFile(b, p))
      else await getFile(b, p, await fs.readFile(local))
      return record(op, n, '', { from, local, p })
    }
    throw Error('docker: unsupported operation ' + op)
  }
  const safe = (fn) => async (a, c) => {
    try {
      return await fn(a, c)
    } catch (e) {
      event(s, 'docker', { op: 'error', result: e.message })
      return err('docker: ' + e.message, 1)
    }
  }
  return {
    docker: safe(docker),
    curl: safe(async (a) => {
      const url = a.at(-1)?.match(/^http:\/\/(?:localhost|127\.0\.0\.1):(\d+)(\/.*)?$/)
      valid(url && a.slice(0, -1).every((k) => /^-[fsS]+$/.test(k)), 'only local service URLs')
      const b = Object.values(d.boxes).find(
        (x) =>
          x.status === 'running' &&
          x.ports.some((p) => p.split(':').at(-2) === url[1] && +p.split(':').at(-1) === x.port),
      )
      valid(b, 'connection refused')
      return record('http', b.name, await response(b, url[2] || '/'), { port: url[1] })
    }),
    'container-shell': safe(async (a) => {
      const b = getBox(d.attach)
      if (a[0] === 'exit') {
        if (!d.exec) {
          b.status = 'exited'
          if (b.auto) delete d.boxes[b.name]
        }
        delete d.attach
        delete d.exec
        return record('detach', b.name)
      }
      return record('exec', b.name, await execute(b, a), { command: a[0] })
    }),
  }
}
