export const copy = structuredClone
export const own = (o, k) => Object.hasOwn(o, k)
export const same = (a, b) =>
  a === b ||
  (!!a &&
    !!b &&
    typeof a === 'object' &&
    typeof b === 'object' &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => own(b, k) && same(a[k], b[k])))
export const keys = (...objects) => [...new Set(objects.flatMap(Object.keys))].sort()
export function path(cwd, name = '.') {
  const parts = []
  for (const x of (name.startsWith('/') ? name : cwd + '/' + name).split('/')) {
    if (x === '..') parts.pop()
    else if (x && x !== '.') parts.push(x)
  }
  return '/' + parts.join('/')
}
export const parent = (p) => path(p, '..')
export const absolute = (files, base = '/lab') =>
  Object.fromEntries(Object.entries(files).map(([k, v]) => [path(base, k), v]))
export function host(files = {}, dirs = [], modes = {}) {
  const h = { files: absolute(files), dirs: [], modes: absolute(modes), port: 22 }
  for (let p of [
    '/lab',
    '/tmp',
    ...dirs.map((d) => path('/lab', d)),
    ...Object.keys(h.files).map(parent),
  ])
    for (; p !== '/'; p = parent(p)) if (!h.dirs.includes(p)) h.dirs.push(p)
  return h
}
export function session(name = 'local', cwd = '/lab', profile = '') {
  return {
    name,
    cwd,
    profile,
    online: true,
    env: {},
    status: 0,
    history: [],
    screen: [],
    events: [],
    log: '',
    draft: '',
  }
}
export function lab(files, dirs, modes) {
  return {
    hosts: { local: host(files, dirs, modes) },
    tabs: [session()],
    active: 0,
    profiles: {},
    logs: {},
    events: [],
  }
}
export const tab = (s) => s.tabs[s.active]
export const machine = (s) => s.hosts[tab(s).name]
export function event(s, type, info = {}) {
  let e = { type, host: tab(s).name, tab: s.active, log: tab(s).log, cwd: tab(s).cwd, ...info }
  s.events.push(e)
  if (s.events.length > 300) s.events.shift()
  return e
}
export const ok = (stdout = '') => ({ stdout, stderr: '', exitCode: 0 })
export const err = (message, exitCode = 1) => ({ stdout: '', stderr: message + '\n', exitCode })
export function print(s, kind, text) {
  const t = tab(s)
  if (!text) return
  t.screen.push({ kind, text: text.slice(0, 12000) })
  while (t.screen.length > 90 || t.screen.reduce((n, r) => n + r.text.length, 0) > 25000) t.screen.shift()
  if (t.log) {
    const l = s.logs[t.log]
    l.body = (l.body + text.trimEnd() + '\n').slice(-24000)
    l.sources.push({ host: t.name, tab: s.active, kind, text: text.slice(0, 1000) })
    l.sources = l.sources.slice(-80)
  }
}
export function manage(s, a) {
  const t = tab(s)
  if (a.type === 'tab' && s.tabs[a.index]) s.active = a.index
  if (a.type === 'profile') {
    if (
      !/^[\w가-힣.-]{1,32}$/.test(a.key) ||
      a.key in Object.prototype ||
      !own(s.hosts, a.name) ||
      !Number.isInteger(a.port) ||
      a.port < 1 ||
      a.port > 65535
    )
      throw Error('프로필 이름과 연습 호스트, 포트를 확인하세요.')
    s.profiles[a.key] = { name: a.name, port: a.port }
    event(s, 'profile', { key: a.key, name: a.name, port: a.port })
  }
  if (['connect', 'reconnect'].includes(a.type)) {
    const k = a.type === 'connect' ? a.key : t.profile,
      p = own(s.profiles, k) && s.profiles[k]
    if (!p || s.hosts[p.name]?.port !== p.port)
      throw Error('Connection refused · 호스트와 포트를 확인하세요.')
    if (a.type === 'connect') {
      if (s.tabs.length >= 12) throw Error('최대 12개 탭을 사용할 수 있습니다.')
      s.active = s.tabs.push(session(p.name, '/lab', k)) - 1
    } else
      Object.assign(t, {
        name: p.name,
        online: true,
        cwd: '/lab',
        env: {},
        mask: 0o022,
        vim: null,
        job: null,
        status: 0,
      })
    event(s, a.type, { key: k, port: p.port })
    print(s, 'info', 'Connected to ' + p.name + ':' + p.port)
  }
  if (a.type === 'disconnect') {
    t.online = false
    t.log = ''
    event(s, 'disconnect')
  }
  if (a.type === 'log') {
    if (!a.key) {
      t.log = ''
      return
    }
    if (!/^[\w가-힣.-]{1,40}$/.test(a.key) || a.key in Object.prototype)
      throw Error('로그 이름을 확인하세요.')
    t.log = a.key
    if (!a.append || !s.logs[t.log]) s.logs[t.log] = { body: '', sources: [] }
    event(s, 'log', { key: t.log, append: a.append })
  }
}
