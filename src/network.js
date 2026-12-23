import { lab, path, event, err, own } from './model.js'
const ip = '192.0.2.10',
  gw = '192.0.2.1',
  api = '198.51.100.20',
  other = '198.51.100.21'
const zone = {
  'api.test': api,
  'blue.test': other,
  'web.test': api,
  'old.test': api,
  'ca.test': api,
  'slow.test': api,
  'drop.test': '203.0.113.9',
  'proxy.test': '192.0.2.15',
  'alias.test': api,
}
const cfg = 'BIND=127.0.0.1\nPORT=8080\nUPSTREAM=8080\nTIMEOUT=2\nORIGIN=https://web.test\n'
const ca = 'LAB-ROOT\n'
export function networkStart(o = {}) {
  const s = lab(
    {
      'server.env': o.env || cfg,
      hosts: o.hosts || '127.0.0.1 localhost\n',
      'lab-ca.pem': ca,
      'payload.json': '{"name":"blue"}\n',
      'access.log':
        'r1 GET /health 200 0.01\nr2 POST /jobs 502 0.02\nr3 GET /slow 504 3.80\nr4 GET /health 200 0.02\nr5 GET /old 404 0.01\n',
      'app.log': 'r2 connect refused 9090\nr3 upstream deadline 2s\n',
      note: 'keep\n',
    },
    ['out'],
  )
  s.hosts.local.mutable = ['/lab/server.env', '/lab/hosts']
  s.net = {
    gateway: o.gateway ?? gw,
    link: o.link ?? true,
    ...(o.transfers ? { transfers: [], loseReply: !!o.loseReply } : {}),
    items: [{ name: 'red' }],
    last: '요청 전',
    session: false,
  }
  s.brief =
    (o.intro || '가상 리눅스의 /lab에서 시작합니다.') +
    ' 기본 URL은 http://api.test, 프록시는 http://proxy.test입니다. hosts와 server.env는 수정 즉시 적용됩니다.'
  s.shellTitle = 'Network 실습기'
  networkPanel(s)
  return s
}
export const config = (...pairs) => pairs.reduce((s, [a, b]) => s.replace(a, b), cfg)
export function networkPanel(s) {
  const n = s.net
  s.panel = {
    title: 'Network · 격리된 실습망',
    rows: [
      ['클라이언트', 'local · eth0 ' + (n.link ? 'UP' : 'DOWN') + ' · lo UP'],
      ['서비스', 'api.test · proxy.test · localhost'],
      ...(n.transfers ? [['실습 이체', n.transfers.length + '건']] : []),
      ['마지막 결과', n.last],
    ],
  }
}
function must(value, message = 'unsupported arguments') {
  if (!value) throw Error(message)
}
const clean = (v) => v.replace(/\.$/, '').toLowerCase()
const validIP = (v) => /^(?:\d{1,3}\.){3}\d{1,3}$/.test(v) && v.split('.').every((x) => +x < 256)
const local = (v) => v.startsWith('192.0.2.')
function options(args) {
  const flags = {},
    urls = []
  const alias = {
    head: 'I',
    include: 'i',
    'show-headers': 'i',
    verbose: 'v',
    location: 'L',
    silent: 's',
    'show-error': 'S',
    fail: 'f',
    output: 'o',
    'dump-header': 'D',
    'write-out': 'w',
    request: 'X',
    header: 'H',
    data: 'd',
    'data-raw': 'd',
    get: 'G',
    cookie: 'b',
    'cookie-jar': 'c',
    'max-time': 'm',
    ipv4: '4',
    ipv6: '6',
  }
  const input = args.slice()
  while (input.length) {
    const a = input.shift()
    if (!a.startsWith('-')) {
      urls.push(a)
      continue
    }
    const long = a.startsWith('--')
    let k = long ? a.slice(2) : a[1]
    if (own(alias, k)) k = alias[k]
    const needs = [
      'o',
      'D',
      'w',
      'X',
      'H',
      'd',
      'b',
      'c',
      'm',
      'resolve',
      'cacert',
      'connect-timeout',
      'data-urlencode',
      'max-redirs',
    ].includes(k)
    must(
      needs ||
        ['I', 'i', 'v', 'L', 's', 'S', 'f', 'G', '4', '6', 'compressed', 'fail-with-body'].includes(k),
      'unsupported curl option ' + a,
    )
    const rem = !long && a.slice(2)
    const v = needs ? rem || input.shift() : true
    must(v !== undefined, 'missing option value')
    if (!needs && rem) input.unshift('-' + rem)
    ;(flags[k] ??= []).push(v)
  }
  must(urls.length === 1, 'specify one URL')
  return { url: new URL(urls[0]), flags, get: (k) => flags[k]?.at(-1) }
}
const status = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  301: 'Moved Permanently',
  302: 'Found',
  304: 'Not Modified',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  415: 'Unsupported Media Type',
  422: 'Unprocessable Content',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  504: 'Gateway Timeout',
}
export function networkCommands(s, fs) {
  const n = s.net
  const read = (p) => fs.readFile(p)
  const settings = async () =>
    Object.fromEntries(
      (await read('/lab/server.env'))
        .trim()
        .split('\n')
        .map((row) => row.split('=')),
    )
  const address = async (host) => {
    if (validIP(host)) return host
    for (const line of (await read('/lab/hosts')).split('\n')) {
      const [v, ...names] = line.split('#')[0].trim().split(/\s+/)
      if (names.includes(host) && validIP(v)) return v
    }
    return own(zone, host) ? zone[host] : null
  }
  const routable = (dst) => dst.startsWith('127.') || (n.link && (local(dst) || n.gateway === gw))
  const record = (op, key, output, info = {}, code = 0, message = '') => {
    const out = output && !output.endsWith('\n') ? output + '\n' : output
    n.last = op + ' · ' + (info.status || key) + ' · exit ' + code
    event(s, 'net', { op, key, output: out.slice(0, 1800), info, code })
    return { stdout: out, stderr: message ? message + '\n' : '', exitCode: code }
  }
  const ipcmd = async (a) => {
    const flags = a
      .filter((x) => x.startsWith('-'))
      .join('')
      .replaceAll('-', '')
    must(/^[46bro]*$/.test(flags))
    const [op = 'address', ...rest] = a.filter((x) => !x.startsWith('-'))
    if (['a', 'addr', 'address', 'link', 'l'].includes(op)) {
      const link = op.startsWith('l')
      if (link && rest[0] === 'set') {
        const r = rest.filter((x) => x !== 'dev')
        must(r[1] === 'eth0' && ['up', 'down'].includes(r[2]) && r.length === 3)
        n.link = r[2] === 'up'
        return record('link', r[2], '')
      }
      const [dev, ...extra] = rest.filter((x) => !['show', 'list', 'dev'].includes(x))
      must(!extra.length && (!dev || ['eth0', 'lo'].includes(dev)))
      const out = ['lo', 'eth0']
        .filter((x) => !dev || dev === x)
        .map((d) => {
          const eth = d === 'eth0',
            state = eth && !n.link ? 'DOWN' : 'UP'
          const addr = eth ? ip + '/24' : '127.0.0.1/8',
            v6 = eth ? '2001:db8::10/64' : '::1/128'
          const brief = flags.includes('b')
          return (
            (brief ? d + ' ' + state : (eth ? '2' : '1') + ': ' + d + ': state ' + state) +
            (link
              ? ' mtu ' + (eth ? 1500 : 65536)
              : (flags.includes('6') ? '' : (brief ? ' ' : '\n    inet ') + addr) +
                (flags.includes('4') ? '' : (brief ? ' ' : '\n    inet6 ') + v6))
          )
        })
      return record('ip', link ? 'link' : 'addr', out.join('\n'))
    }
    must(['route', 'r'].includes(op))
    const [sub, dest, via, v] = rest
    if (sub === 'add' || sub === 'replace' || sub === 'del') {
      must(dest === 'default' && (sub === 'del' || (via === 'via' && local(v || '') && validIP(v))))
      must(sub !== 'add' || !n.gateway, 'default route exists')
      n.gateway = sub === 'del' ? '' : v
      return record('route', n.gateway || 'none', '')
    }
    if (sub === 'get') {
      must(validIP(dest))
      if (!routable(dest)) return record('route.get', dest, '', {}, 2, 'Network is unreachable')
      return record(
        'route.get',
        dest,
        dest +
          (dest.startsWith('127.')
            ? ' dev lo src 127.0.0.1'
            : (local(dest) ? '' : ' via ' + gw) + ' dev eth0 src ' + ip),
      )
    }
    must(!sub || sub === 'show' || sub === 'list')
    return record(
      'ip',
      'route',
      [
        n.gateway ? 'default via ' + n.gateway + ' dev eth0' : '',
        dest === 'default' ? '' : '192.0.2.0/24 dev eth0 scope link src ' + ip,
      ]
        .filter(Boolean)
        .join('\n'),
    )
  }
  const dns = async (op, a) => {
    const short = a.includes('+short'),
      answer = a.includes('+noall') && a.includes('+answer')
    const opts = a.filter((x) => !x.startsWith('+') && !x.startsWith('-type='))
    if (op === 'getent') {
      must(opts.length === 2 && ['hosts', 'ahostsv4'].includes(opts[0]))
      const v = await address(opts[1])
      return record(op, opts[1], v ? v + ' ' + opts[1] : '', {}, v ? 0 : 2)
    }
    const reverse = opts[0] === '-x',
      host = clean(opts[reverse ? 1 : 0] || '')
    const type = reverse
      ? 'PTR'
      : (opts[1] || a.find((x) => x.startsWith('-type='))?.slice(6) || 'A').toUpperCase()
    must(host && ['A', 'AAAA', 'CNAME', 'TXT', 'MX', 'PTR'].includes(type))
    const exists = reverse ? [api, other].includes(host) : own(zone, host)
    const data = {
      A: zone[host],
      AAAA: host === 'api.test' ? '2001:db8::20' : null,
      CNAME: host === 'alias.test' ? 'api.test.' : null,
      TXT: host === 'api.test' ? '"env=lab"' : null,
      MX: host === 'web.test' ? '10 mail.test.' : null,
      PTR: host === api ? 'api.test.' : 'blue.test.',
    }
    const value = exists ? data[type] : null
    const name = reverse ? host.split('.').reverse().join('.') + '.in-addr.arpa' : host
    let out = value ? name + '. 300 IN ' + type + ' ' + value : ''
    if (op === 'nslookup')
      out = exists
        ? 'Server: 192.0.2.53\nName: ' + host + '\nAddress: ' + (value || 'NODATA')
        : 'NXDOMAIN'
    else if (short) out = value || ''
    else if (!answer) out = ';; status: ' + (exists ? 'NOERROR' : 'NXDOMAIN') + '\n' + out
    return record(op, host + ' ' + type, out, {}, !exists && op === 'nslookup' ? 1 : 0)
  }
  const sockets = async (op, a) => {
    const env = await settings()
    const rows = [
      ['tcp', 'LISTEN', env.BIND, env.PORT, 'api', 421],
      ['tcp', 'LISTEN', '127.0.0.1', '5432', 'db', 510],
      ['udp', 'UNCONN', '127.0.0.1', '53', 'dns', 390],
      ['tcp', 'ESTAB', ip, '45000', 'client', 611],
    ]
    const out = []
    if (op === 'ss') {
      const k = a
        .filter((x) => x.startsWith('-'))
        .join('')
        .replaceAll('-', '')
      must(/^[ltunpaH]*$/.test(k))
      const extra = a.filter((x) => !x.startsWith('-')).join(' ')
      const filter = extra.match(/^sport\s*=\s*:(\d+)$/)
      must(!extra || filter)
      if (!k.includes('H')) out.push('Netid State Local Peer' + (k.includes('p') ? ' Process' : ''))
      for (const [proto, state, addr, port, name, pid] of rows) {
        if ((k.includes('t') || k.includes('u')) && !k.includes(proto[0])) continue
        if (filter && port !== filter[1]) continue
        if (!k.includes('a') && (state === 'ESTAB') === k.includes('l')) continue
        out.push(
          proto +
            ' ' +
            state +
            ' ' +
            addr +
            ':' +
            port +
            ' ' +
            (state === 'ESTAB' ? api + ':443' : '*:*') +
            (k.includes('p') ? ' ' + name + ' pid=' + pid : ''),
        )
      }
    } else {
      const port = a.join(' ').match(/-i(?:TCP|UDP)?:(\d+)/i)?.[1]
      must(port, 'use lsof -i:PORT or -iTCP:PORT')
      for (const [proto, state, addr, p, name, pid] of rows)
        if (
          port === p &&
          (!a.includes('-sTCP:LISTEN') || state === 'LISTEN') &&
          (!a.some((x) => x.includes('TCP')) || proto === 'tcp') &&
          (!a.some((x) => x.includes('UDP')) || proto === 'udp')
        )
          out.push(
            name + ' ' + pid + ' ' + proto.toUpperCase() + ' ' + addr + ':' + p + ' (' + state + ')',
          )
    }
    return record(op, 'sockets', out.join('\n'), {}, out.length ? 0 : 1)
  }
  const ping = async (a) => {
    const dst = a.at(-1),
      ip = await address(dst),
      count = Number(a[a.indexOf('-c') + 1])
    must(a.includes('-c') && Number.isInteger(count) && count >= 1 && count <= 5, 'use ping -c 1..5 host')
    const got = ip && routable(ip) && [gw, api, other, '127.0.0.1', '192.0.2.10'].includes(ip)
    return record(
      'ping',
      dst,
      count +
        ' packets transmitted, ' +
        (got ? count : 0) +
        ' received, ' +
        (got ? 0 : 100) +
        '% packet loss',
      {},
      got ? 0 : 1,
    )
  }

  async function curl(a, c) {
    const { url, flags, get } = options(a)
    const base = path.bind(null, c.cwd)
    must(
      ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password,
      'only lab HTTP(S) URLs',
    )
    const env = await settings(),
      headers = {}
    for (const h of flags.H || []) {
      const i = h.indexOf(':')
      must(i > 0)
      const k = h.slice(0, i).trim().toLowerCase()
      must(/^[\w-]+$/.test(k) && !(k in Object.prototype))
      headers[k] = h.slice(i + 1).trim()
    }
    let payload = (
      await Promise.all((flags.d || []).map((x) => (x.startsWith('@') ? read(base(x.slice(1))) : x)))
    )
      .join('&')
      .trim()
    const data = (flags['data-urlencode'] || [])
      .map((x) => {
        const i = x.indexOf('=')
        return x.slice(0, i + 1) + encodeURIComponent(x.slice(i + 1))
      })
      .join('&')
    if (data) payload += (payload ? '&' : '') + data
    if (get('G') && payload) {
      url.search += (url.search ? '&' : '?') + payload
      payload = ''
    }
    let cookie = get('b') || ''
    if (cookie && !cookie.includes('=')) cookie = await read(base(cookie))
    const method = get('X') || (get('I') ? 'HEAD' : payload ? 'POST' : 'GET')
    const key = method + ' ' + url.href,
      info = { method, family: get('4') ? 4 : get('6') ? 6 : 0 }
    const fail = (code, msg) =>
      record(
        'curl',
        key,
        '',
        { ...info, reason: msg },
        code,
        get('s') && !get('S') ? '' : 'curl: (' + code + ') ' + msg,
      )
    const host = url.hostname,
      tls = url.protocol === 'https:',
      port = url.port || (tls ? '443' : '80')
    let target = await address(host)
    if (get('resolve')) {
      const [name, num, dst] = get('resolve').split(':')
      if (host === name && port === num && validIP(dst)) target = dst
    }
    if (get('6')) target = host === 'api.test' ? '2001:db8::20' : null
    if (!target) return fail(6, 'Could not resolve host ' + host)
    info.target = target
    if (!routable(target)) return fail(7, 'Network is unreachable')
    if (get('connect-timeout')) info.connect = Number(get('connect-timeout'))
    if (get('m')) info.limit = Number(get('m'))
    if (target === zone['drop.test']) return fail(28, 'Connection timed out')
    const onLocal = ['127.0.0.1', ip].includes(target)
    if (
      onLocal
        ? port !== env.PORT || (env.BIND !== '0.0.0.0' && target !== env.BIND)
        : ![api, other, zone['proxy.test'], '2001:db8::20'].includes(target) ||
          port !== (tls ? '443' : '80')
    )
      return fail(7, 'Connection refused')
    if (tls) {
      if (!own(zone, host) || host === 'old.test' || validIP(host))
        return fail(60, 'certificate name mismatch')
      if (host === 'ca.test' && (!get('cacert') || (await read(base(get('cacert')))) !== ca))
        return fail(60, 'unknown certificate authority')
    }
    const proxy = target === zone['proxy.test']
    const virtual = clean(headers.host || host)
    const latency = host === 'slow.test' || url.pathname === '/slow' ? 4 : 0.04
    if (info.limit && info.limit < latency && (!proxy || info.limit < +env.TIMEOUT))
      return fail(28, 'Operation timed out')
    let statusCode = 200,
      body = '',
      head = '',
      trace = '',
      route = url.pathname,
      elapsed = latency,
      redirects = 0
    const h = { 'Content-Type': 'text/plain', 'X-Request-Id': 'lab-42' }
    const cors = headers.origin
    if (cors === env.ORIGIN) {
      h['Access-Control-Allow-Origin'] = cors
      h.Vary = 'Origin'
    }
    const send = (code, v) => {
      statusCode = code
      body = v
    }
    if (['/move', '/legacy'].includes(route)) {
      const code = route === '/move' ? 302 : 301
      h.Location = '/health'
      if (get('L')) {
        if (get('max-redirs') === '0') return fail(47, 'Maximum redirects followed')
        head = 'HTTP/1.1 ' + code + ' ' + status[code] + '\nLocation: /health\n\n'
        delete h.Location
        redirects = 1
        route = '/health'
      } else send(code, 'Redirect')
    }
    if (redirects || statusCode === 200) {
      if (proxy && env.UPSTREAM !== env.PORT) send(502, 'Bad upstream')
      else if (proxy && latency > +env.TIMEOUT) {
        elapsed = +env.TIMEOUT
        send(504, 'Upstream timeout')
      } else if (method === 'OPTIONS') {
        h.Allow = 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS'
        if (
          cors === env.ORIGIN &&
          headers['access-control-request-method'] &&
          ['GET', 'POST', 'PATCH'].includes(headers['access-control-request-method'])
        ) {
          h['Access-Control-Allow-Methods'] = 'GET, POST, PATCH'
          if (headers['access-control-request-headers']?.toLowerCase() === 'content-type')
            h['Access-Control-Allow-Headers'] = 'Content-Type'
        }
        send(204, '')
      } else if (route === '/login' && method === 'POST') {
        n.session = true
        h['Set-Cookie'] = 'sid=lab-session; Path=/; HttpOnly'
        send(200, 'signed in')
      } else if (route === '/me') {
        if (n.session && cookie.trim() === 'sid=lab-session') send(200, 'learner')
        else send(401, 'login required')
      } else if (route === '/logout' && method === 'POST') {
        if (n.session && cookie.trim() === 'sid=lab-session') {
          n.session = false
          send(204, '')
        } else send(401, 'login required')
      } else if (route === '/private')
        send(
          headers.authorization === 'Bearer lab' ? 200 : headers.authorization ? 403 : 401,
          headers.authorization === 'Bearer lab' ? 'member' : 'denied',
        )
      else if (route === '/transfers' || /^\/transfers\/\d+$/.test(route)) {
        // Per-exercise fictional service. A lost reply occurs after the row was accepted.
        const rows = (n.transfers ??= [])
        h['Content-Type'] = 'application/json'
        const reply = (code, body) => send(code, JSON.stringify(body))
        const reject = (code, error) => reply(code, { error })
        const id = route.split('/')[2]
        const token = headers['idempotency-key']
        if (!tls || host !== 'api.test') reject(404, 'NOT_FOUND')
        else if (method === 'GET' && id) {
          const row = rows.find((x) => String(x.id) === id)
          if (row) reply(200, row)
          else reject(404, 'NOT_FOUND')
        } else if (method === 'GET') {
          const after = url.searchParams.get('after') ?? '0',
            limit = url.searchParams.get('limit') ?? '2'
          if (!/^\d+$/.test(after) || !Number.isSafeInteger(+after) || !/^[12]$/.test(limit))
            reject(400, 'BAD_PAGE')
          else {
            const found = rows.filter((r) => r.id > Number(after)),
              items = found.slice(0, +limit)
            reply(200, { items, next: found.length > items.length ? items.at(-1).id : null })
          }
        } else if (method !== 'POST' || id) reject(405, 'METHOD')
        else if (!/^application\/json(?:\s*;|$)/i.test(headers['content-type'] || ''))
          reject(415, 'JSON_REQUIRED')
        else if (!/^[A-Za-z0-9_-]{1,32}$/.test(token || '')) reject(400, 'KEY_REQUIRED')
        else {
          let data
          try {
            data = JSON.parse(payload)
          } catch {
            reject(400, 'BAD_JSON')
          }
          if (data !== undefined) {
            if (
              !data ||
              Object.keys(data).sort().join(',') !== 'amount,to' ||
              ![2, 3].includes(data.to) ||
              !Number.isSafeInteger(data.amount) ||
              data.amount <= 0 ||
              data.amount > 1000
            )
              reject(422, 'INVALID_TRANSFER')
            else {
              const prior = rows.find((x) => x.key === token)
              if (prior && (prior.to !== data.to || prior.amount !== data.amount))
                reject(409, 'KEY_CONFLICT')
              else {
                const accepted = prior || {
                  id: rows.length + 1,
                  key: token,
                  to: data.to,
                  amount: data.amount,
                }
                if (!prior) rows.push(accepted)
                if (!prior && n.loseReply) {
                  n.loseReply = false
                  return fail(28, 'Response timed out after processing')
                }
                h['Idempotency-Replayed'] = prior ? 'true' : 'false'
                reply(prior ? 200 : 201, accepted)
              }
            }
          }
        }
      } else if (route === '/items' || route === '/items/1') {
        const item = route.endsWith('/1')
        h['Content-Type'] = 'application/json'
        if (['GET', 'HEAD'].includes(method))
          send(item && !n.items.length ? 404 : 200, JSON.stringify(item ? n.items[0] || null : n.items))
        else if (method === 'DELETE' && item && n.items.length) {
          n.items.shift()
          send(204, '')
        } else if ((method === 'POST' && !item) || (['PATCH', 'PUT'].includes(method) && item)) {
          let obj
          try {
            obj = JSON.parse(payload)
          } catch {
            obj = null
          }
          if (!headers['content-type']?.startsWith('application/json')) send(415, '{}')
          else if (
            !obj ||
            Array.isArray(obj) ||
            typeof obj !== 'object' ||
            (method !== 'PATCH' && !obj.name)
          )
            send(400, '{}')
          else if (item && !n.items.length) send(404, '{}')
          else if (!item && n.items.some((x) => x.name === obj.name)) send(409, '{}')
          else {
            if (item) n.items[0] = method === 'PATCH' ? { ...n.items[0], ...obj } : obj
            else n.items.push(obj)
            send(item ? 200 : 201, JSON.stringify(item ? n.items[0] : obj))
          }
        } else send(405, '{}')
      } else if (!['GET', 'HEAD'].includes(method)) send(405, 'Method Not Allowed')
      else if (route === '/health' || route === '/slow') send(200, route === '/slow' ? 'slow OK' : 'OK')
      else if (route === '/')
        send(200, target === other || virtual === 'blue.test' ? 'blue' : onLocal ? 'local' : 'api')
      else if (route === '/search') {
        h['Content-Type'] = 'application/json'
        send(200, JSON.stringify(Object.fromEntries([...url.searchParams.entries()].sort())))
      } else if (route === '/info') {
        const json = headers.accept === 'application/json'
        h['Content-Type'] = json ? 'application/json' : 'text/plain'
        h.Vary = 'Accept'
        send(200, json ? '{"version":1}' : 'version=1')
      } else if (route === '/asset') {
        h.ETag = '"v1"'
        h['Cache-Control'] = 'public, max-age=60'
        if (get('compressed')) h['Content-Encoding'] = 'gzip'
        const cached = headers['if-none-match'] === '"v1"'
        send(cached ? 304 : 200, cached ? '' : 'bundle')
      } else if (route === '/busy') {
        h['Retry-After'] = '5'
        send(429, 'try later')
      } else if (route === '/error') send(500, 'server error')
      else send(404, 'Not found')
    }
    head +=
      'HTTP/1.1 ' +
      statusCode +
      ' ' +
      status[statusCode] +
      '\n' +
      Object.entries(h)
        .map(([k, v]) => k + ': ' + v)
        .join('\n') +
      '\n\n'
    if (get('v'))
      trace =
        '* Connected to ' +
        host +
        ' (' +
        target +
        ') port ' +
        port +
        '\n' +
        (tls ? '* TLS certificate verify ok\n' : '') +
        '> ' +
        method +
        ' ' +
        route +
        ' HTTP/1.1\n> Host: ' +
        virtual +
        '\n< ' +
        head.trim().replaceAll('\n', '\n< ') +
        '\n'
    if (get('D') && get('D') !== '-') await fs.writeFile(base(get('D')), head)
    if (get('c'))
      await fs.writeFile(base(get('c')), n.session && h['Set-Cookie'] ? 'sid=lab-session\n' : '')
    const error = statusCode >= 400 && (get('f') || get('fail-with-body'))
    let content =
      (get('I') || get('i') ? head : '') +
      (method === 'HEAD' || !body || (error && get('f')) ? '' : body + '\n')
    const output = get('o')
    if (output && output !== '-') {
      if (output !== '/dev/null' && !(error && get('f'))) await fs.writeFile(base(output), content)
      content = ''
    }
    const values = {
      http_code: statusCode,
      response_code: statusCode,
      time_total: elapsed.toFixed(3),
      remote_ip: target,
      num_redirects: redirects,
      url_effective: new URL(route + url.search, url).href,
    }
    const extra = (get('w') || '')
      .replace(/%\{(\w+)\}/g, (_, k) => values[k] ?? '')
      .replaceAll('\\n', '\n')
    Object.assign(info, {
      status: statusCode,
      route,
      redirects,
      headers,
      trace: !!trace,
      compressed: !!get('compressed'),
      silent: !!get('s'),
      show: !!get('S'),
      cookie: cookie.trim(),
      payload,
    })
    const out = record(
      'curl',
      key,
      (get('D') === '-' ? head : '') + content + extra,
      info,
      error ? 22 : 0,
      error && (!get('s') || get('S')) ? 'curl: (22) HTTP ' + statusCode : '',
    )
    out.stderr = trace + out.stderr
    return out
  }
  const handlers = {
    ip: ipcmd,
    ping,
    ss: (a) => sockets('ss', a),
    lsof: (a) => sockets('lsof', a),
    dig: (a) => dns('dig', a),
    nslookup: (a) => dns('nslookup', a),
    getent: (a) => dns('getent', a),
    curl,
  }
  return Object.fromEntries(
    Object.entries(handlers).map(([op, fn]) => [
      op,
      async (a, c) => {
        try {
          return await fn(a, c)
        } catch (e) {
          return err(op + ': ' + e.message, 2)
        }
      },
    ]),
  )
}
