import { course, protectedFiles } from './track.js'
import { check, guard } from './course.js'
import { same } from './model.js'
import { networkStart, config } from './network.js'
import { input } from './runtime.js'
// Compare normalized observations and final application state, independent of quoting and option order.
const facts = (s) =>
  s.events
    .filter((x) => x.type === 'net')
    .map(({ op, key, output, info, code }) => {
      if (info?.route === '/transfers' && info.payload) {
        try {
          const value = JSON.parse(info.payload)
          info = { ...info, payload: value }
        } catch {
          /* Keep malformed payloads distinguishable. */
        }
      }
      return { op, key, output, info, code }
    })
const snapshot = (s) => ({
  gateway: s.net.gateway,
  link: s.net.link,
  items: s.net.items,
  transfers: s.net.transfers,
  loseReply: s.net.loseReply,
  session: s.net.session,
  hosts: s.hosts.local.files['/lab/hosts'],
  env: s.hosts.local.files['/lab/server.env'],
})
async function reference(z, sol) {
  const trial = structuredClone(z)
  for (const a of sol) await input(trial, a)
  const files = Object.entries(trial.hosts.local.files).filter(([p]) => p.startsWith('/lab/out/'))
  const observations = facts(trial)
  if (!files.length && !observations.length) throw Error('missing observation ' + sol)
  return { files, observations, state: snapshot(trial) }
}
const expand = (a) =>
  (Array.isArray(a) ? a : [a]).map((x) =>
    x
      .replaceAll('{api}', 'http://api.test')
      .replaceAll('{p}', 'http://proxy.test')
      .replaceAll('{local}', 'http://localhost:8080'),
  )
const R = (name, flags, hint, ...rows) => [
  name,
  flags,
  hint,
  rows.map(([msg, solution, wrong, scene]) => {
    const [title, goal] = msg.split('|')
    const sol = expand(solution),
      bad = wrong ? expand(wrong) : sol.slice(0, -1)
    let cached
    return [
      title,
      goal,
      sol,
      bad,
      async (s, z) => {
        const { files, observations, state } = await (cached ??= reference(z, sol))
        const actual = facts(s)
        let at = 0
        for (const e of actual) if (same(e, observations[at])) at++
        const checks = []
        if (observations.length)
          checks.push(
            check(
              '요청과 관찰 결과',
              at === observations.length,
              at + ' / ' + observations.length + ' · ' + s.net.last,
              '대상·순서·응답 형식과 옵션을 확인하세요. ' + flags,
            ),
          )
        for (const [p, text] of files)
          checks.push(
            check(
              p,
              s.hosts.local.files[p] === text,
              s.hosts.local.files[p] ?? '저장되지 않음',
              '지정한 내용만 줄 단위로 저장하세요.',
            ),
          )
        checks.push(
          guard(
            '설정과 서비스 데이터',
            same(snapshot(s), state),
            same(snapshot(s), state) ? '목표 상태와 일치' : '설정 또는 데이터가 다릅니다.',
            '변경할 항목과 유지할 항목을 다시 확인하세요.',
          ),
        )
        return checks
      },
      scene,
    ]
  }),
]
const route = 'ip route get 198.51.100.20',
  local = 'ip route get 192.0.2.15',
  restore = 'ip route replace default via 192.0.2.1 dev eth0'
const down = { link: false, intro: 'eth0이 내려가 있습니다.' },
  lost = { gateway: '', intro: '기본 경로가 없습니다. 게이트웨이는 192.0.2.1입니다.' }
const ping = 'ping -c 1 192.0.2.1',
  pingapi = 'ping -c 1 api.test',
  ip = 'ip -br -4 address',
  dns = 'dig +short api.test',
  lookup = 'getent hosts api.test',
  wrongHost = {
    hosts: '127.0.0.1 localhost\n198.51.100.21 api.test\n',
    intro: 'hosts에 잘못된 api.test 주소가 있습니다.',
  },
  fixHosts = "sed -i '/api.test/d' hosts"
const ss = 'ss -ltnp',
  udp = 'ss -lunp',
  pid = 'lsof -nP -iTCP:8080 -sTCP:LISTEN'
const health = 'curl {api}/health',
  root = 'curl {api}/',
  loop = 'curl {local}/health',
  external = 'curl http://192.0.2.10:8080/health',
  expose = "sed -i 's/BIND=127.0.0.1/BIND=0.0.0.0/' server.env",
  restrict = "sed -i 's/BIND=0.0.0.0/BIND=127.0.0.1/' server.env",
  open = {
    env: config(['127.0.0.1', '0.0.0.0']),
    intro: '이 실습의 API는 모든 IPv4 인터페이스에 열려 있습니다.',
  }
const head = 'curl -I {api}/health',
  incl = 'curl -i {api}/health',
  silent = 'curl -sS {api}/health',
  verbose = 'curl -v {api}/health'
const json = (method, v, url = '/items/1') =>
  'curl -i -X ' + method + " -H 'Content-Type: application/json' -d '" + v + "' {api}" + url
const items = 'curl {api}/items',
  one = items + '/1',
  post = json('POST', '@payload.json', '/items'),
  put = json('PUT', '{"name":"gold"}'),
  patch = json('PATCH', '{"active":true}'),
  del = 'curl -i -X DELETE {api}/items/1'
const code = (p, host = '{api}') => "curl -o /dev/null -w '%{http_code}\\n' " + host + p
const missing = 'curl -i {api}/missing',
  summary = (p, k) => "curl -L -o /dev/null -w '%{" + k + "}' {api}" + p
const tls = 'curl https://api.test/health',
  ca = 'curl --cacert lab-ca.pem https://ca.test/health',
  badca = 'curl https://ca.test/health',
  wrongcert = 'curl https://old.test/health'
const login = 'curl -c out/jar -X POST {api}/login',
  me = 'curl -b out/jar {api}/me',
  logout = 'curl -b out/jar -X POST {api}/logout',
  token = "curl -i -H 'Authorization: Bearer lab' {api}/private",
  anon = 'curl -i {api}/private',
  denied = token.replace('Bearer lab', 'Bearer guest')
const origin = " -H 'Origin: https://web.test'",
  cross = 'curl -i' + origin + ' {api}/health',
  blocked = cross.replace('web.test', 'blue.test'),
  pre = (method, headers = false) =>
    'curl -i -X OPTIONS' +
    origin +
    " -H 'Access-Control-Request-Method: " +
    method +
    "'" +
    (headers ? " -H 'Access-Control-Request-Headers: Content-Type'" : '') +
    ' {api}/items'
const asset = 'curl -I {api}/asset',
  cond = 'curl -i -H \'If-None-Match: "v1"\' {api}/asset',
  gzip = 'curl --compressed -i {api}/asset'
const proxy = 'curl -i {p}/health',
  slow = 'curl -i {p}/slow',
  broken = {
    env: config(['UPSTREAM=8080', 'UPSTREAM=9090']),
    intro: '프록시가 /health에서 502를 반환합니다.',
  },
  repair = "sed -i 's/UPSTREAM=9090/UPSTREAM=8080/' server.env",
  extend = "sed -i 's/TIMEOUT=2/TIMEOUT=5/' server.env",
  time = (p, host = '{api}') => "curl -o /dev/null -w '%{time_total}\\n' " + host + p
const apiTransfers = 'https://api.test/transfers'
const endpoint = {
  transfers: true,
  intro:
    '가상 이체 접수 API는 https://api.test/transfers입니다. POST는 Content-Type application/json과 Idempotency-Key 헤더를 사용합니다. JSON 필드는 to(2 또는 3)와 amount(정수 1~1000)입니다. 모든 요청은 curl -i로 헤더와 본문을 확인하세요.',
}
const loss = {
  ...endpoint,
  loseReply: true,
  intro: endpoint.intro + ' 첫 정상 접수 직후 응답이 한 번 유실됩니다.',
}
const postTransfer = (key = 'k1', amount = 50, to = 2, media = true, body) =>
  'curl -i ' +
  (media ? "-H 'Content-Type: application/json' " : '') +
  (key ? "-H 'Idempotency-Key: " + key + "' " : '') +
  "-d '" +
  (body ?? JSON.stringify({ to, amount })) +
  "' " +
  apiTransfers
const request = postTransfer(),
  second = postTransfer('k2', 70, 3),
  third = postTransfer('k3', 90)
const queryTransfer = (suffix = '') => "curl -i '" + apiTransfers + suffix + "'"
const viewOne = queryTransfer('/1'),
  listTransfers = queryTransfer()
const apiExercise = (name, flags, hint, ...variants) =>
  R(name, flags, hint, ...variants.map(([msg, sol, scene]) => [msg, sol, null, scene || endpoint]))
const levels = [
  [
    '기초',
    '네트워크 인터페이스',
    '가상 실습망과 터미널의 출력을 확인한다',
    [
      R(
        '주소 표시',
        'ip address · -br · -4 · -6',
        'ip address는 인터페이스의 주소와 접두사를 보여줍니다. -br은 한 줄 요약이고 -4와 -6은 주소 계열을 고릅니다.',
        [
          '전체 주소|모든 인터페이스의 IPv4와 IPv6 주소를 상세 형식으로 표시하세요.',
          'ip address',
          'ip link',
        ],
        ['IPv4 요약|모든 인터페이스의 IPv4 주소만 한 줄씩 표시하세요.', ip, 'ip -br a'],
        [
          'IPv6 기록|eth0의 IPv6 요약에서 주소와 접두사만 out/v6에 저장하세요.',
          "ip -br -6 addr show dev eth0 | awk '{print $3}' > out/v6",
          'ip -br -6 a > out/v6',
        ],
      ),
      R(
        '링크 상태',
        'ip link show · dev · set up',
        '링크의 UP과 DOWN은 주소 존재 여부와 별개입니다. 실습망에서 설정 변경은 해당 과제에만 적용됩니다.',
        ['링크 목록|주소 대신 두 링크의 상태와 MTU를 상세 표시하세요.', 'ip link show', 'ip addr'],
        [
          '인터페이스 지정|eth0 링크만 상세 표시하고 out/link에 저장하세요.',
          'ip link show dev eth0 > out/link',
          'ip link > out/link',
        ],
        [
          '링크 복구|eth0을 올리고 해당 링크의 상세 상태를 다시 확인하세요.',
          ['ip link set eth0 up', 'ip link show eth0'],
          null,
          down,
        ],
      ),
      R(
        '루프백',
        'ip -4 addr · lo · ping -c',
        'lo는 같은 장치 내부 통신에 쓰입니다. 주소를 보고 제한된 횟수의 응답을 확인하세요.',
        ['로컬 주소|lo의 IPv4 주소만 상세 조회하세요.', 'ip -4 addr show lo', 'ip -4 a'],
        ['루프백 응답|127.0.0.1에 한 번만 ping을 보내세요.', 'ping -c 1 127.0.0.1', ping],
        [
          '오프라인 확인|eth0이 내려간 채로 lo의 IPv4 요약을 표시하고 localhost에 두 번 ping을 보내세요.',
          ['ip -br -4 a show lo', 'ping -c 2 localhost'],
          null,
          down,
        ],
      ),
    ],
  ],
  [
    '기초',
    '서브넷과 기본 경로',
    '주소의 접두사와 인터페이스를 읽는다',
    [
      R(
        '라우팅 표',
        'ip route show · default',
        '192.0.2.10/24에서 192.0.2.0/24는 직접 닿는 망입니다. 다른 망에는 기본 경로를 사용할 수 있습니다.',
        ['경로 목록|기본 경로와 직접 연결된 경로를 모두 표시하세요.', 'ip route', 'ip addr'],
        ['기본 경로만|기본 경로 한 줄만 ip로 조회하세요.', 'ip route show default', 'ip route'],
        [
          '게이트웨이 추출|기본 경로만 조회한 결과에서 게이트웨이 주소만 out/gw에 저장하세요.',
          "ip route show default | awk '{print $3}' > out/gw",
          'ip route show default > out/gw',
        ],
      ),
      R(
        '목적지 경로',
        'ip route get · src · via',
        'route get은 한 목적지의 다음 홉, 인터페이스와 출발 주소를 결정합니다.',
        ['같은 망|192.0.2.15로 가는 경로를 조회하세요.', local, route],
        ['다른 망|198.51.100.20으로 가는 경로를 조회하세요.', route, local],
        [
          '경로 비교|192.0.2.15와 198.51.100.20의 경로를 이 순서로 out/path에 남기세요.',
          [local + ' > out/path', route + ' >> out/path'],
          [local + ' > out/path', route + ' > out/path'],
        ],
      ),
      R(
        '도달 확인',
        'ping -c · ip route replace default via',
        '게이트웨이까지 도달하는지 확인한 뒤 외부 목적지를 점검합니다. ping 응답은 HTTP 성공까지 보장하지 않습니다.',
        [
          '게이트웨이 확인|기본 경로를 조회하고 해당 게이트웨이에 한 번 ping을 보내세요.',
          ['ip route show default', ping],
        ],
        ['망 밖 확인|게이트웨이와 api.test에 순서대로 한 번씩 ping을 보내세요.', [ping, pingapi]],
        [
          '경로 복원|198.51.100.20의 경로 조회 실패를 확인하고 기본 경로를 복원한 뒤 api.test에 한 번 ping을 보내세요.',
          [route, restore, pingapi],
          [route, pingapi],
          lost,
        ],
      ),
    ],
  ],
  [
    '초급',
    'TCP와 UDP 소켓',
    '로컬 주소와 서비스 주소를 구분한다',
    [
      R(
        '대기 소켓',
        'ss -ltn · -lun · -tuna',
        '-l은 수신 대기, -t와 -u는 TCP와 UDP, -n은 숫자 주소입니다. -a는 연결 중인 소켓까지 표시합니다.',
        [
          'TCP 대기|ss로 숫자 주소의 TCP 대기 소켓을 헤더와 함께 조회하세요. 프로세스는 생략하세요.',
          'ss -ltn',
          'ss -lun',
        ],
        ['UDP 대기|ss로 UDP 대기 소켓을 헤더와 프로세스 정보까지 표시하세요.', udp, ss],
        [
          '연결 추출|두 프로토콜의 전체 소켓을 조회하고 ESTAB 행만 out/live에 저장하세요. 프로세스는 제외하세요.',
          'ss -tuna | grep ESTAB > out/live',
          'ss -ltn > out/live',
        ],
      ),
      R(
        '포트 소유자',
        'ss -ltnp · -H · sport',
        '-p는 프로세스를 표시합니다. -H로 헤더를 숨기고 sport 필터로 로컬 포트를 좁힙니다.',
        ['프로세스 확인|TCP 대기 소켓을 프로세스와 헤더까지 표시하세요.', ss, 'ss -ltn'],
        [
          'DB 포트 지정|TCP 대기 중 5432만 프로세스 포함, 헤더 없이 ss 자체 필터로 표시하세요.',
          "ss -Hltnp 'sport = :5432'",
          ss,
        ],
        [
          'API 프로세스 추출|8080만 ss 자체 필터로 조회하고 헤더 없이 프로세스 이름만 out/app에 남기세요.',
          "ss -Hltnp 'sport = :8080' | awk '{print $5}' > out/app",
          "ss -Hltnp 'sport = :8080' > out/app",
        ],
      ),
      R(
        '파일과 포트',
        'lsof -iTCP · -iUDP · -nP · -sTCP:LISTEN',
        'lsof로 포트를 연 프로세스와 PID를 찾습니다. TCP와 UDP는 같은 번호라도 별개입니다.',
        ['API 소유자|lsof로 TCP 8080의 수신 프로세스를 확인하세요.', pid, 'lsof -iTCP:5432'],
        ['DNS 소유자|lsof로 UDP 53의 소유자를 확인하세요.', 'lsof -nP -iUDP:53', 'lsof -iTCP:53'],
        [
          '두 도구 대조|TCP 대기 프로세스를 ss로 전체 표시한 뒤 lsof로 8080의 PID만 out/pid에 저장하세요.',
          [ss, pid + " | awk '{print $2}' > out/pid"],
        ],
      ),
    ],
  ],
  [
    '초급',
    'DNS 레코드와 조회',
    'IP와 포트가 나타내는 대상을 구분한다',
    [
      R(
        '주소 레코드',
        'dig A · AAAA · +short',
        'A는 IPv4, AAAA는 IPv6 주소입니다. +short는 값 위주로 표시합니다.',
        ['A 상세 조회|api.test의 A 레코드와 응답 상태, TTL을 표시하세요.', 'dig api.test A', dns],
        ['IPv6 단답|api.test의 IPv6 주소만 표시하세요.', 'dig api.test AAAA +short', dns],
        [
          '두 주소 기록|api.test의 IPv4와 IPv6 주소만 순서대로 out/addr에 저장하세요.',
          [dns + ' > out/addr', 'dig +short api.test AAAA >> out/addr'],
        ],
      ),
      R(
        '다른 레코드',
        'dig CNAME · MX · TXT · +noall +answer',
        'CNAME은 별칭, MX는 메일 수신 대상, TXT는 텍스트 정보입니다. +noall +answer로 답변 행만 표시합니다.',
        [
          '별칭 대상|alias.test가 가리키는 CNAME 값만 확인하세요.',
          'dig +short alias.test CNAME',
          'dig alias.test A',
        ],
        [
          '메일 서버|web.test의 MX 답변 행만 TTL 포함으로 확인하세요.',
          'dig web.test MX +noall +answer',
          'dig +short web.test MX',
        ],
        [
          '환경 확인|api.test의 TXT 답변 행만 조회하고 TTL과 값 두 필드만 out/meta에 남기세요.',
          "dig api.test TXT +noall +answer | awk '{print $2,$5}' > out/meta",
          'dig +short api.test TXT > out/meta',
        ],
      ),
      R(
        '역방향과 오류',
        'dig -x · nslookup · NXDOMAIN',
        '-x는 주소에서 이름을 찾습니다. 존재하지 않는 이름과 해당 종류 레코드만 없는 경우를 응답 상태로 구별합니다.',
        ['역조회|198.51.100.20의 PTR 이름만 확인하세요.', 'dig -x 198.51.100.20 +short', dns],
        [
          '정방향 대조|nslookup으로 blue.test를 찾고 그 주소의 PTR 이름만 dig로 확인하세요.',
          ['nslookup blue.test', 'dig -x 198.51.100.21 +short'],
        ],
        [
          '없음 구분|none.test의 A와 web.test의 AAAA를 상세 조회하고 두 상태 행만 out/status에 순서대로 저장하세요.',
          ['dig none.test A | grep status > out/status', 'dig web.test AAAA | grep status >> out/status'],
        ],
      ),
    ],
  ],
  [
    '초급',
    '이름 해석과 로컬 재정의',
    'DNS 레코드와 실제 접속 주소를 대조한다',
    [
      R(
        '로컬 이름 해석',
        'getent hosts · dig +short',
        'getent는 시스템 이름 해석 경로를 사용합니다. 실습에서는 /lab/hosts를 먼저 보고 DNS를 조회합니다.',
        ['로컬 별칭|시스템 경로로 localhost 주소를 확인하세요.', 'getent hosts localhost', dns],
        [
          '주소 불일치|api.test의 DNS 단답을 보고 시스템이 선택한 주소도 확인하세요.',
          [dns, lookup],
          null,
          wrongHost,
        ],
        [
          '잘못된 재정의 제거|시스템의 api.test 주소를 확인하고 hosts의 해당 줄만 삭제한 뒤 같은 방법으로 다시 확인하세요.',
          [lookup, fixHosts, lookup],
          null,
          wrongHost,
        ],
      ),
      R(
        '주소 계열',
        'curl -4 · -6 · -v',
        '-4와 -6으로 주소 계열을 선택합니다. -v로 실제 연결한 IP와 포트를 함께 관찰합니다.',
        [
          'IPv4 접속|curl로 api.test의 HTTP /health에 IPv4 상세 연결을 확인하세요.',
          'curl -4v {api}/health',
          health,
        ],
        [
          'IPv6 접속|같은 api.test HTTP /health에 IPv6 상세 연결을 확인하세요.',
          'curl -6v {api}/health',
          verbose,
        ],
        [
          '두 주소 증거|api.test의 HTTP /health에 IPv4와 IPv6로 각각 접속해 원격 주소만 out/ips에 순서대로 남기세요.',
          [
            "curl -4 -o /dev/null -w '%{remote_ip}\\n' {api}/health > out/ips",
            "curl -6 -o /dev/null -w '%{remote_ip}\\n' {api}/health >> out/ips",
          ],
        ],
      ),
      R(
        '임시 주소 선택',
        'curl --resolve · getent hosts',
        '--resolve는 해당 요청의 이름과 포트에만 별도 주소를 적용합니다. 영구 설정은 유지됩니다.',
        [
          '임시 연결|api.test의 HTTP /에 한 번만 198.51.100.21로 연결해 blue를 받으세요.',
          'curl --resolve api.test:80:198.51.100.21 {api}/',
          root,
        ],
        [
          '설정 유지|잘못된 시스템 주소는 유지하고 api.test의 HTTP /만 198.51.100.20으로 요청한 뒤 시스템 값을 확인하세요.',
          ['curl --resolve api.test:80:198.51.100.20 {api}/', lookup],
          null,
          wrongHost,
        ],
        [
          '영구 복구|api.test의 HTTP /에서 잘못된 blue 응답을 확인하고 hosts를 수정한 뒤 같은 주소에서 api 응답을 확인하세요.',
          [root, fixHosts, root],
          null,
          wrongHost,
        ],
      ),
    ],
  ],
  [
    '초급',
    '바인딩과 연결 실패',
    '로컬 포트와 주소 조합으로 접근 범위를 판단한다',
    [
      R(
        '루프백 접속',
        'curl localhost · 127.0.0.1 · ss',
        '127.0.0.1에만 바인딩된 서비스는 같은 호스트에서도 다른 인터페이스 주소로 접근할 수 없습니다.',
        ['내부 확인|localhost의 8080에 HTTP /health 요청을 보내세요.', loop, health],
        [
          '다른 주소 비교|192.0.2.10의 8080에서 HTTP /health 거절을 확인한 뒤 같은 포트의 localhost로 요청하세요.',
          [external, loop],
        ],
        [
          '리스너 대조|TCP 대기 프로세스 전체를 ss로 확인하고 127.0.0.1의 8080에 HTTP /health 요청을 보내세요.',
          [ss, 'curl http://127.0.0.1:8080/health'],
        ],
      ),
      R(
        '노출 범위 조정',
        'server.env · BIND · 0.0.0.0',
        '0.0.0.0은 모든 IPv4 인터페이스에 바인딩하는 설정입니다. 실습 파일을 저장하면 서버가 설정을 다시 읽습니다.',
        [
          '실습망 공개|BIND를 모든 IPv4로 바꾼 후 192.0.2.10의 8080에서 HTTP /health를 확인하세요.',
          [expose, external],
        ],
        [
          '로컬로 제한|BIND를 127.0.0.1로 제한한 뒤 192.0.2.10의 8080에서 HTTP /health 거절을 확인하세요.',
          [restrict, external],
          null,
          open,
        ],
        [
          '공개 후 닫기|모든 IPv4에 열어 192.0.2.10의 8080으로 HTTP /health를 확인하고 원래 범위로 복구한 뒤 localhost에서도 확인하세요.',
          [expose, external, restrict, loop],
        ],
      ),
      R(
        '연결 오류 구분',
        'curl --connect-timeout · -m · -sS',
        '이름을 찾지 못하면 6, 연결 거절은 7, 시간 초과는 28입니다. 연결 제한과 전체 요청 제한을 구별하세요.',
        [
          '미사용 포트|localhost의 9090에 HTTP /health를 요청해 연결 거절을 확인하세요.',
          'curl http://localhost:9090/health',
          loop,
        ],
        [
          '연결 시간 제한|drop.test의 HTTP /health에 연결 제한 2초로 요청해 시간 초과를 확인하세요.',
          'curl --connect-timeout 2 http://drop.test/health',
          'curl -m 2 http://drop.test/health',
        ],
        [
          '오류 비교|none.test와 drop.test의 HTTP /health를 순서대로 요청하세요. 둘 다 -sS로 오류를 표시하고 두 번째 연결은 1초로 제한하세요.',
          ['curl -sS http://none.test/health', 'curl -sS --connect-timeout 1 http://drop.test/health'],
        ],
      ),
    ],
  ],

  [
    '초급',
    'HTTP 메시지 읽기',
    'URL과 메서드, 헤더와 본문을 구분한다',
    [
      R(
        '메시지 구분',
        'curl · -I · -i',
        '기본 GET은 본문을 표시합니다. -I는 HEAD, -i는 응답 헤더도 함께 표시합니다.',
        ['본문 확인|/health의 본문만 GET으로 표시하세요.', health, head],
        ['헤더 확인|/health를 HEAD로 조회해 본문 없이 헤더만 확인하세요.', head, health],
        [
          '전체 응답 기록|/health를 GET으로 요청하고 상태 행과 헤더, 본문까지 out/raw에 기록하세요.',
          incl + ' > out/raw',
          head + ' > out/raw',
        ],
      ),
      R(
        '상세 연결 기록',
        'curl -v · 2> · -sS',
        '상세 연결 정보는 표준 오류로 갑니다. -sS는 진행 표시를 줄이면서 오류 메시지는 유지합니다.',
        [
          '요청과 응답|/health 요청의 연결 주소와 요청 헤더를 상세 출력하고 본문도 확인하세요.',
          verbose,
          incl,
        ],
        [
          '오류 유지|/health를 조용히 요청하되 오류 메시지 옵션도 켜세요.',
          silent,
          'curl -s {api}/health',
        ],
        [
          '출력 분리|/health GET 상세 기록은 out/trace에, 본문은 out/body에 분리해서 저장하세요.',
          verbose + ' > out/body 2> out/trace',
          verbose + ' > out/body',
        ],
      ),
      R(
        '응답 헤더 사용',
        'curl -I · grep -i · awk',
        '헤더 이름은 대소문자를 구분하지 않습니다. 상태 행과 요청 ID를 골라 다음 진단의 근거로 남기세요.',
        [
          '상태 행 추출|/health에 HEAD를 보내 첫 행만 out/line에 남기세요.',
          head + ' | head -n 1 > out/line',
          head + ' > out/line',
        ],
        [
          '요청 ID 확인|/health의 HEAD 응답에서 요청 ID 헤더 한 줄만 out/id에 남기세요.',
          head + ' | grep -i ^x-request-id > out/id',
          head + ' > out/id',
        ],
        [
          'ID와 본문|/health를 한 번 GET으로 조회해 전체 응답을 out/raw에 보존하고 요청 ID 값만 out/id에 남기세요.',
          [incl + ' > out/raw', "grep -i ^x-request-id out/raw | awk '{print $2}' > out/id"],
        ],
      ),
    ],
  ],
  [
    '중급',
    'URL과 콘텐츠 협상',
    'HTTP 메시지와 셸 인용 규칙을 적용한다',
    [
      R(
        '쿼리 매개변수',
        'curl -G · -d · --data-urlencode',
        'GET에 -G를 쓰면 데이터가 쿼리로 갑니다. 공백 같은 문자는 URL 인코딩이 필요합니다.',
        [
          '검색 요청|/search에 q=blue를 GET으로 전달하세요.',
          'curl -G -d q=blue {api}/search',
          'curl -d q=blue {api}/search',
        ],
        [
          '공백 포함 검색|/search에 q의 값으로 blue sky를 인코딩해 GET으로 전달하세요.',
          "curl -G --data-urlencode 'q=blue sky' {api}/search",
          'curl -G -d q=blue {api}/search',
        ],
        [
          '조건 결합|/search에 q=blue와 page=2를 순서대로 GET으로 전달하고 응답 본문을 out/search에 남기세요.',
          'curl -G -d q=blue -d page=2 {api}/search > out/search',
          'curl -G -d q=blue {api}/search > out/search',
        ],
      ),
      R(
        '표현 형식',
        'curl -H · Accept · Content-Type',
        'Accept는 원하는 응답 형식이고 Content-Type은 실제 데이터 형식입니다. 응답의 Vary도 확인하세요.',
        [
          '기본 표현|/info를 GET으로 요청해 기본 형식과 본문을 함께 표시하세요.',
          'curl -i {api}/info',
          'curl {api}/info',
        ],
        [
          'JSON 요청|/info에 JSON 응답을 요청해 헤더와 본문을 확인하세요.',
          "curl -i -H 'Accept: application/json' {api}/info",
          "curl -i -H 'Content-Type: application/json' {api}/info",
        ],
        [
          'JSON 추출|/info에서 JSON 본문만 받아 jq로 version 값만 out/version에 남기세요.',
          "curl -H 'Accept: application/json' {api}/info | jq .version > out/version",
          "curl -H 'Accept: application/json' {api}/info > out/version",
        ],
      ),
      R(
        '가상 호스트',
        'curl -H Host · -v · --resolve',
        '동일한 주소도 Host 헤더에 따라 다른 사이트가 응답할 수 있습니다. 연결 주소와 HTTP 호스트를 구별합니다.',
        [
          '기본 사이트|HTTP 198.51.100.20의 /에서 기본 사이트 본문을 확인하세요.',
          'curl http://198.51.100.20/',
          root,
        ],
        [
          '다른 사이트|HTTP 198.51.100.20의 /에 Host를 blue.test로 지정해 응답을 확인하세요.',
          "curl -H 'Host: blue.test' http://198.51.100.20/",
          'curl http://198.51.100.20/',
        ],
        [
          '경로 비교|/ 기본 응답과 같은 URL에 Host를 blue.test로 지정한 응답을 순서대로 out/sites에 기록하세요.',
          [root + ' > out/sites', "curl -H 'Host: blue.test' {api}/ >> out/sites"],
        ],
      ),
    ],
  ],
  [
    '중급',
    'REST와 JSON 변경',
    '메서드에 따른 상태 변화를 관찰한다',
    [
      R(
        '리소스 생성',
        'curl -d · -H Content-Type · @파일',
        '-d를 지정하면 기본 메서드가 POST가 됩니다. JSON은 형식 헤더가 필요합니다. 중복 이름은 409를 반환합니다.',
        [
          '항목 생성|payload.json으로 /items에 blue를 추가하고 201과 본문을 확인하세요.',
          post,
          'curl -i -d @payload.json {api}/items',
        ],
        [
          '생성 후 조회|JSON으로 green을 /items에 추가하고 목록을 GET으로 확인하세요.',
          [json('POST', '{"name":"green"}', '/items'), items],
        ],
        [
          '중복 처리|payload.json으로 /items에 같은 요청을 두 번 보내 201과 409를 확인한 뒤 최종 목록을 out/items에 남기세요.',
          [post, post, items + ' > out/items'],
          [post, items + ' > out/items'],
        ],
      ),
      R(
        '교체와 부분 변경',
        'curl -X PUT · PATCH · -d',
        'PUT은 표현 전체를 교체하고 PATCH는 일부 필드만 고칩니다. 변경 결과를 다시 조회하세요.',
        [
          '전체 교체|/items/1을 name만 gold인 JSON으로 PUT 교체하고 결과와 헤더를 표시하세요.',
          put,
          patch,
        ],
        [
          '속성 추가|/items/1에 기존 이름을 유지하며 active를 true로 PATCH한 뒤 해당 항목을 조회하세요.',
          [patch, one],
          [put, one],
        ],
        [
          '교체 차이 검증|/items/1에 active=true를 PATCH하고 name=gold만 PUT한 후 최종 항목을 out/item에 남기세요.',
          [patch, put, one + ' > out/item'],
          [put, one + ' > out/item'],
        ],
      ),
      R(
        '삭제와 확인',
        'curl -X DELETE · 204 · 404',
        '삭제 성공은 본문 없이 204가 올 수 있습니다. 다시 조회했을 때의 404와 구분하세요.',
        ['삭제 완료|/items/1에 DELETE를 보내고 응답 헤더까지 표시하세요.', del, one],
        [
          '삭제 후 확인|/items/1을 삭제하고 헤더 포함 GET으로 404를 확인하세요.',
          [del, 'curl -i {api}/items/1'],
        ],
        [
          '재요청 관찰|/items/1을 두 번 삭제 요청하고 각 응답 헤더를 확인한 뒤 목록 본문만 out/left에 남기세요.',
          [del, del, items + ' > out/left'],
          [del, items + ' > out/left'],
        ],
      ),
    ],
  ],
  [
    '중급',
    'HTTP 상태와 종료 코드',
    'HTTP 응답과 명령 성공을 구별한다',
    [
      R(
        '상태 분류',
        'curl -i · 404 · 405 · 500',
        '4xx는 요청에 관한 상태이고 5xx는 서버 측 오류입니다. 기본 curl은 HTTP 오류 응답을 받아도 전송에 성공할 수 있습니다.',
        ['없는 경로|/missing을 GET으로 요청해 헤더와 오류 본문을 확인하세요.', missing, head],
        [
          '메서드 오류|/health에 POST를 보내 405를 헤더와 함께 확인하세요.',
          'curl -i -X POST {api}/health',
          incl,
        ],
        [
          '양쪽 오류 기록|/missing과 /error에 GET을 보내 헤더 포함 응답의 첫 행만 out/failures에 순서대로 저장하세요.',
          [missing + ' | head -1 > out/failures', 'curl -i {api}/error | head -1 >> out/failures'],
        ],
      ),
      R(
        '실패 처리',
        'curl -f · --fail-with-body · -sS',
        '-f는 HTTP 오류를 종료 코드 22로 전달하고 본문을 숨깁니다. --fail-with-body는 오류 본문도 남깁니다.',
        [
          '실패로 처리|/missing에서 HTTP 실패 시 본문을 감추고 종료 코드 22를 확인하세요.',
          'curl -f {api}/missing',
          missing,
        ],
        [
          '본문 유지|/missing에서 코드 22와 오류 본문을 모두 확인하세요.',
          'curl --fail-with-body {api}/missing',
          'curl -f {api}/missing',
        ],
        [
          '오류 전달|/error에 -sS와 실패 시 본문 숨김을 적용한 뒤 셸의 종료 코드만 out/exit에 남기세요.',
          ['curl -fsS {api}/error', 'echo $? > out/exit'],
          ['curl -sS {api}/error', 'echo $? > out/exit'],
        ],
      ),
      R(
        '상태 값 추출',
        'curl -w · -o /dev/null · http_code',
        '-w는 전송 뒤의 정보를 표시합니다. 본문을 버리고 상태 숫자만 분리해 기록할 수 있습니다.',
        ['상태만 표시|/health의 HTTP 상태 숫자만 표시하세요.', code('/health'), health],
        [
          '재시도 시간|/busy의 HEAD 응답에서 Retry-After 값만 out/wait에 남기세요.',
          "curl -I {api}/busy | grep -i Retry-After | awk '{print $2}' > out/wait",
          'curl -I {api}/busy > out/wait',
        ],
        [
          '여러 상태 비교|/health, /missing, /error의 상태 숫자만 이 순서로 out/codes에 한 줄씩 기록하세요.',
          [
            code('/health') + ' > out/codes',
            code('/missing') + ' >> out/codes',
            code('/error') + ' >> out/codes',
          ],
        ],
      ),
    ],
  ],
  [
    '중급',
    '이동과 다운로드',
    '응답 경계를 이해하고 필요한 부분만 저장한다',
    [
      R(
        '이동 응답',
        'curl -I · -L · --max-redirs',
        '301과 302 응답의 Location은 다음 URL을 알려줍니다. -L은 이동을 따라갑니다.',
        ['임시 이동|/move의 HEAD 응답에서 이동 위치를 확인하세요.', 'curl -I {api}/move', head],
        [
          '최종 응답|/legacy에서 GET 이동을 따라가 최종 본문만 확인하세요.',
          'curl -L {api}/legacy',
          'curl {api}/legacy',
        ],
        [
          '이동 제한|/move에서 허용 이동 수를 0으로 제한해 실패를 관찰한 뒤 제한 없이 -L로 최종 본문을 확인하세요.',
          ['curl -L --max-redirs 0 {api}/move', 'curl -L {api}/move'],
        ],
      ),
      R(
        '응답 저장',
        'curl -o · -D · -L',
        '-o는 응답 내용을 저장하고 -D는 헤더 블록을 지정한 파일에 남깁니다. 여러 응답을 받으면 헤더가 순서대로 쌓입니다.',
        [
          '본문 다운로드|/asset 본문을 curl 출력 파일 옵션으로 out/asset에 저장하세요.',
          'curl -o out/asset {api}/asset',
          'curl {api}/asset',
        ],
        [
          '헤더 별도 저장|/health 응답 헤더를 out/header에 저장하고 본문만 화면에 출력하세요.',
          'curl -D out/header {api}/health',
          incl,
        ],
        [
          '이동 기록 보존|/legacy의 이동을 따라가 모든 헤더는 out/chain에, 최종 본문은 out/final에 저장하세요.',
          'curl -L -D out/chain -o out/final {api}/legacy',
          'curl -L -o out/final {api}/legacy',
        ],
      ),
      R(
        '최종 위치 확인',
        'curl -w · url_effective · num_redirects',
        '요청한 URL과 마지막 응답 주소를 구별합니다. 전송 요약으로 최종 URL, 이동 횟수, 상태를 함께 확인할 수 있습니다.',
        [
          '최종 URL|/move의 이동을 따라가 본문 없이 최종 URL만 표시하세요.',
          summary('/move', 'url_effective'),
          code('/move'),
        ],
        [
          '이동 횟수|/legacy의 이동을 따라가 본문 없이 이동 횟수만 표시하세요.',
          summary('/legacy', 'num_redirects'),
          summary('/legacy', 'http_code'),
        ],
        [
          '배포 경로 확인|/legacy의 이동을 따라가 최종 상태 숫자와 URL만 공백으로 구분해 out/dest에 저장하세요.',
          "curl -L -o /dev/null -w '%{http_code} %{url_effective}' {api}/legacy > out/dest",
          summary('/legacy', 'url_effective') + ' > out/dest',
        ],
      ),
    ],
  ],

  [
    '중급',
    'HTTPS와 인증서 신뢰',
    '전송 경로와 서비스 이름을 구분한다',
    [
      R(
        'HTTPS 연결',
        'curl https · -v · -I',
        'HTTPS는 인증서의 이름과 신뢰 경로를 확인합니다. 이 실습은 결과를 모델링하며 실제 인증서나 키를 사용하지 않습니다.',
        [
          '인증서 확인|https://api.test/health에 GET 요청을 보내 상세 연결 기록으로 인증서 검증 성공을 확인하세요.',
          tls.replace('curl', 'curl -v'),
          verbose,
        ],
        [
          '헤더 비교|api.test의 /health에 HTTP와 HTTPS로 순서대로 HEAD 요청을 보내세요.',
          [head, 'curl -I https://api.test/health'],
        ],
        [
          '검증 증거|https://api.test/health의 상세 기록에서 인증서 검증 성공 행만 out/tls에 남기세요. 본문은 버리세요.',
          "curl -v -o /dev/null https://api.test/health 2>&1 | grep 'certificate verify' > out/tls",
          tls + ' > out/tls',
        ],
      ),
      R(
        '호스트 일치',
        'curl --resolve · https · Host',
        '인증서의 이름은 URL의 호스트와 대조합니다. HTTP Host 헤더만 바꿔도 TLS에서 검증할 이름은 그대로입니다.',
        ['이름 불일치|https://old.test/health에서 인증서 이름 오류를 확인하세요.', wrongcert, tls],
        [
          '주소와 이름|https://198.51.100.20/health의 실패를 확인하고 같은 주소를 api.test 이름의 HTTPS /health로 요청하세요.',
          ['curl https://198.51.100.20/health', tls],
        ],
        [
          '이름 유지 접속|old.test의 HTTPS /health에 Host만 api.test로 바꿔 실패를 확인하고, api.test의 443을 198.51.100.21에 임시 지정해 HTTPS /health를 요청하세요.',
          [
            "curl -H 'Host: api.test' https://old.test/health",
            'curl --resolve api.test:443:198.51.100.21 https://api.test/health',
          ],
        ],
      ),
      R(
        '실습용 CA',
        'curl --cacert · -sS · -v',
        '실습 서비스 ca.test는 별도 신뢰 루트를 사용합니다. 제공한 lab-ca.pem을 요청에 지정하세요.',
        ['신뢰 경로 오류|https://ca.test/health에서 기본 신뢰 경로 오류를 확인하세요.', badca, wrongcert],
        ['CA 지정|lab-ca.pem을 사용해 https://ca.test/health 본문을 확인하세요.', ca, badca],
        [
          '신뢰 복구 검증|https://ca.test/health에 -sS로 실패를 확인하고 제공된 CA로 상세 검증해 본문만 out/ok에 저장하세요.',
          [badca.replace('curl', 'curl -sS'), ca.replace('curl', 'curl -v') + ' > out/ok'],
        ],
      ),
    ],
  ],
  [
    '중급',
    '인증 상태와 세션',
    '사용자 상태에 따라 달라지는 결과를 확인한다',
    [
      R(
        'Bearer 요청',
        'curl -H Authorization · 401 · 403',
        '/private은 실습 토큰 lab을 사용합니다. 실습에서 누락은 401, 허용되지 않은 guest는 403을 반환합니다.',
        ['익명 요청|/private의 인증 없는 GET 응답을 헤더와 함께 확인하세요.', anon, token],
        ['승인된 요청|실습 Bearer 토큰 lab으로 /private GET 응답과 헤더를 확인하세요.', token, denied],
        [
          '세 상태 비교|/private에 토큰 없음, Bearer guest, Bearer lab 순으로 GET을 보내 헤더 포함 첫 행만 out/auth에 누적하세요.',
          [
            anon + ' | head -1 > out/auth',
            denied + ' | head -1 >> out/auth',
            token + ' | head -1 >> out/auth',
          ],
        ],
      ),
      R(
        '쿠키 파일',
        'curl -c · -b · Set-Cookie',
        '가상 /login에 POST하면 실습 세션이 생깁니다. -c로 쿠키를 저장하고 -b로 다음 요청에 사용합니다.',
        [
          '세션 시작|/login에 POST하고 발급된 쿠키를 out/jar에 저장하세요.',
          login,
          'curl -X POST {api}/login',
        ],
        [
          '로그인 유지|/login POST로 쿠키를 out/jar에 저장하고 이 쿠키를 이용해 /me를 조회하세요.',
          [login, me],
        ],
        [
          '전달 여부 비교|로그인 쿠키를 out/jar에 저장하고 /me를 쿠키 없이, 그다음 쿠키를 사용해 조회하세요. 두 본문을 out/who에 누적하세요.',
          [login, 'curl {api}/me > out/who', me + ' >> out/who'],
        ],
      ),
      R(
        '세션 만료',
        'curl -X POST · -b · /logout',
        '서버에서 세션을 종료하면 이전 쿠키를 파일에 보관하고 있어도 인증 상태가 유지되지 않습니다.',
        ['로그아웃|out/jar에 로그인 쿠키를 받아 그 쿠키로 /logout에 POST하세요.', [login, logout]],
        [
          '종료 후 조회|out/jar로 로그인 후 로그아웃하고 같은 쿠키로 /me에 GET을 보내 본문을 확인하세요.',
          [login, logout, me],
          [login, me],
        ],
        [
          '세션 수명 기록|out/jar로 로그인한 뒤 /me의 본문을 out/session에 남기세요. 로그아웃 후 같은 쿠키로 /me를 조회해 그 파일에 추가하세요.',
          [login, me + ' > out/session', logout, me + ' >> out/session'],
        ],
      ),
    ],
  ],
  [
    '중급',
    '브라우저 출처와 CORS',
    '요청 헤더와 서버의 허용 정책을 대조한다',
    [
      R(
        '출처 구분',
        'Origin · Access-Control-Allow-Origin · Vary',
        'curl은 브라우저의 CORS 읽기 제한을 적용하지 않습니다. HTTP 성공과 브라우저에서 읽을 수 있는 응답은 헤더를 보고 구분하세요.',
        [
          '허용 출처|/health에 Origin을 https://web.test로 지정한 GET을 보내 헤더와 본문을 표시하세요.',
          cross,
          incl,
        ],
        [
          '미허용 출처|같은 /health에 https://blue.test 출처를 보내 헤더와 본문을 확인하세요.',
          blocked,
          cross,
        ],
        [
          '허용 값 추출|https://web.test 출처로 /health를 헤더 포함 GET 요청하고 허용 출처 값만 out/origin에 남기세요.',
          cross + " | grep ^Access-Control-Allow-Origin | awk '{print $2}' > out/origin",
          cross + ' > out/origin',
        ],
      ),
      R(
        '사전 요청',
        'OPTIONS · Access-Control-Request-Method · Access-Control-Request-Headers',
        'OPTIONS 사전 요청에서는 브라우저가 보내려는 메서드와 헤더를 알립니다. 허용 여부는 응답 헤더로 확인합니다.',
        [
          'POST 사전 요청|/items에 https://web.test 출처의 POST 사전 요청을 보내 응답 헤더까지 보세요.',
          pre('POST'),
          'curl -i -X OPTIONS {api}/items',
        ],
        [
          '요청 헤더 예고|/items에 같은 출처 https://web.test로 PATCH와 Content-Type을 예고하고 응답 헤더를 보세요.',
          pre('PATCH', true),
          pre('PATCH'),
        ],
        [
          '허용 메서드 비교|/items에 https://web.test의 DELETE와 POST를 각각 사전 요청하세요. 두 응답 헤더를 확인하고 POST의 허용 메서드 행만 out/methods에 저장하세요.',
          [pre('DELETE'), pre('POST') + ' | grep ^Access-Control-Allow-Methods > out/methods'],
        ],
      ),
      R(
        '정책 적용',
        'server.env · ORIGIN · OPTIONS',
        '실습 서버는 정확히 한 출처만 허용합니다. 출처를 바꿀 때 기존 사이트와 새 사이트 양쪽의 응답을 확인하세요.',
        ...['새 출처 적용', '이전 출처 확인', '사전 요청 재검증'].map((t, i) => [
          t +
            '|허용 출처를 https://blue.test로 변경하세요. ' +
            [
              '새 출처에서 /health를 GET으로 조회하고 헤더까지 확인하세요.',
              '변경 뒤 이전 web.test와 새 blue.test 순서로 HTTPS Origin을 지정해 /health GET의 헤더와 본문을 확인하세요.',
              '새 출처에서 /items의 POST와 Content-Type을 사전 요청해 응답 헤더를 확인하세요.',
            ][i],
          [
            "sed -i 's/web.test/blue.test/' server.env",
            ...[[blocked], [cross, blocked], [pre('POST', true).replace('web.test', 'blue.test')]][i],
          ],
          blocked,
        ]),
      ),
    ],
  ],
  [
    '고급',
    '캐시와 조건부 요청',
    '재사용 가능 여부를 응답 헤더에서 판단한다',
    [
      R(
        '캐시 지시자',
        'Cache-Control · ETag · -I',
        '/asset의 Cache-Control은 재사용 시간을, ETag는 표현의 버전을 나타냅니다. 따옴표까지 보존하세요.',
        ['캐시 확인|/asset의 HEAD 응답을 확인하세요.', asset, 'curl {api}/asset'],
        [
          '캐시 수명|/asset HEAD에서 Cache-Control 행만 out/cache에 저장하세요.',
          asset + ' | grep ^Cache-Control > out/cache',
          asset + ' > out/cache',
        ],
        [
          '검증자 보관|/asset HEAD에서 ETag 값만 따옴표를 포함해 out/tag에 저장하세요.',
          asset + " | grep ^ETag | awk '{print $2}' > out/tag",
          asset + ' | grep ^ETag > out/tag',
        ],
      ),
      R(
        '조건부 조회',
        'If-None-Match · 304 · -i',
        'If-None-Match가 현재 ETag와 일치하면 304로 본문을 생략할 수 있습니다. 오래된 값이면 새 본문을 받습니다.',
        ['같은 버전|/asset에 ETag "v1"으로 조건부 GET을 보내 헤더 포함 응답을 확인하세요.', cond, asset],
        [
          '옛 버전|/asset에 ETag "v0"으로 조건부 GET을 보내 헤더와 새 본문을 확인하세요.',
          cond.replace('v1', 'v0'),
          cond,
        ],
        [
          '조회 후 재검증|/asset HEAD로 버전을 확인한 뒤 그 값으로 조건부 GET을 보내 응답의 상태 행만 out/reuse에 남기세요.',
          [asset, cond + ' | head -1 > out/reuse'],
        ],
      ),
      R(
        '전송 압축',
        'curl --compressed · Content-Encoding',
        '--compressed는 지원하는 압축을 요청하고 받은 본문을 풉니다. 실습은 압축 응답 헤더와 해제 후의 텍스트를 모델링합니다.',
        [
          '압축 응답|/asset을 압축 요청하고 헤더와 해제된 본문을 확인하세요.',
          gzip,
          'curl -i {api}/asset',
        ],
        [
          '압축 방식 확인|/asset 압축 요청에서 헤더 포함 응답의 Content-Encoding 값만 out/encoding에 저장하세요.',
          gzip + " | grep ^Content-Encoding | awk '{print $2}' > out/encoding",
          gzip + ' > out/encoding',
        ],
        [
          '압축 전후 비교|/asset의 기본 GET과 압축 GET 본문을 각각 out/plain, out/decoded에 저장하세요.',
          ['curl {api}/asset > out/plain', 'curl --compressed {api}/asset > out/decoded'],
        ],
      ),
    ],
  ],

  [
    '고급',
    '리버스 프록시와 지연',
    '클라이언트와 중계 서버의 오류를 분리한다',
    [
      R(
        '중계 경로',
        'curl -i · proxy.test · ss -ltnp',
        '실습 프록시는 server.env의 UPSTREAM 포트로 로컬 API에 연결합니다. 수신 포트와 연결 대상이 다르면 502가 발생합니다.',
        ['중계 응답|http://proxy.test/health에 GET을 보내 헤더와 본문을 확인하세요.', proxy, incl],
        [
          '502 진단|http://proxy.test/health의 헤더 포함 GET 실패를 보고 localhost:8080 /health HTTP 본문도 확인하세요.',
          [proxy, loop],
          null,
          broken,
        ],
        [
          '포트 복구|TCP 대기 프로세스를 ss로 모두 확인하고 UPSTREAM을 실제 포트로 수정한 뒤 http://proxy.test/health 응답을 헤더 포함 GET으로 확인하세요.',
          [ss, repair, proxy],
          null,
          broken,
        ],
      ),
      R(
        '시간 제한 경계',
        'curl -m · -w time_total · 504',
        '/slow는 4초로 모델링합니다. 클라이언트의 전체 제한과 프록시 TIMEOUT 중 먼저 도달한 경계에 따라 종료 코드와 상태가 달라집니다.',
        [
          '클라이언트 제한|/slow에 전체 시간 1초로 GET 요청해 클라이언트 시간 초과를 확인하세요.',
          'curl -m 1 {api}/slow',
          'curl --connect-timeout 1 {api}/slow',
        ],
        [
          '중계 제한|http://proxy.test/slow를 GET으로 조회해 헤더와 504 본문을 확인하세요.',
          slow,
          'curl -i {api}/slow',
        ],
        [
          '양쪽 측정|/slow를 원본과 프록시 순서로 요청하고 전체 소요 초만 out/times에 한 줄씩 남기세요.',
          [time('/slow') + ' > out/times', time('/slow', '{p}') + ' >> out/times'],
        ],
      ),
      R(
        '제한값 조정',
        'TIMEOUT · curl --max-time',
        '진단용으로 프록시의 제한을 조정하고 클라이언트 제한도 함께 확인합니다. 실제 운영값은 서비스의 응답 목표를 고려해야 합니다.',
        [
          '프록시 복구|TIMEOUT을 5로 변경하고 http://proxy.test/slow GET의 헤더와 본문을 확인하세요.',
          [extend, slow],
        ],
        [
          '클라이언트 재확인|프록시 제한을 5로 바꾸고 http://proxy.test/slow에 전체 제한 1초, 6초 순서로 GET을 보내세요.',
          [extend, 'curl -m 1 {p}/slow', 'curl -m 6 {p}/slow'],
        ],
        [
          '임시 변경 후 복원|http://proxy.test/slow에서 504를 헤더 포함으로 확인하고 TIMEOUT을 5로 바꿔 같은 방식으로 검증한 뒤 설정을 원복하세요.',
          [slow, extend, slow, "sed -i 's/TIMEOUT=5/TIMEOUT=2/' server.env"],
        ],
      ),
    ],
  ],
  [
    '고급',
    '접근 로그와 지연 분석',
    '로그의 요청 ID와 상태를 조합해 근거를 추출한다',
    [
      R(
        '상태별 선별',
        'awk · grep · access.log',
        'access.log의 필드는 요청 ID, 메서드, 경로, 상태, 초 순서입니다. 헤더가 없으며 원본을 보존합니다.',
        [
          '오류 추출|access.log에서 5xx 전체 행만 원래 순서로 out/server에 저장하세요.',
          "awk '$4>=500' access.log > out/server",
          "awk '$4>=400' access.log > out/server",
        ],
        [
          '클라이언트 오류|access.log의 4xx에 해당하는 요청 ID와 경로만 공백 구분으로 out/client에 남기세요.',
          "awk '$4>=400 && $4<500 {print $1,$3}' access.log > out/client",
          'grep 404 access.log > out/client',
        ],
        [
          '실패 건수|access.log에서 400 이상 건수만 숫자로 out/count에 기록하세요.',
          "awk '$4>=400 {n++} END{print n}' access.log > out/count",
          'grep 502 access.log | wc -l > out/count',
        ],
      ),
      R(
        '요청 추적',
        'grep · app.log · 요청 ID',
        'access.log의 첫 필드와 app.log의 첫 필드를 연결하면 사용자에게 보인 상태와 내부 오류를 대조할 수 있습니다.',
        [
          '502 원인|access.log의 502에 해당하는 app.log 행만 out/cause에 저장하세요.',
          "grep '^r2 ' app.log > out/cause",
          'grep 502 access.log > out/cause',
        ],
        [
          '시간 초과 증거|504의 접근 행을 먼저, 해당 내부 로그를 다음 줄로 out/timeout에 남기세요.',
          ["grep ' 504 ' access.log > out/timeout", "grep '^r3 ' app.log >> out/timeout"],
        ],
        [
          '장애별 근거|5xx 접근 행만 out/errors에 저장하고 해당 내부 로그 두 줄을 원래 순서로 out/detail에 저장하세요.',
          ["awk '$4>=500' access.log > out/errors", "grep -E '^r(2|3) ' app.log > out/detail"],
        ],
      ),
      R(
        '지연 분석',
        'sort -k · -n · awk · time_total',
        '문자열 순서와 수치 순서를 구분하세요. 특정 경로의 값과 현재 요청의 전체 시간을 대조할 수 있습니다.',
        [
          '최장 요청|가장 오래 걸린 access.log 한 행만 out/slow에 저장하세요.',
          'sort -k5,5nr access.log | head -1 > out/slow',
          'head -1 access.log > out/slow',
        ],
        [
          '기준 초과|access.log에서 1초 이상 요청의 ID와 초를 공백으로 구분해 out/long에 기록하세요.',
          "awk '$5>=1 {print $1,$5}' access.log > out/long",
          "awk '$5>=1' access.log > out/long",
        ],
        [
          '과거와 현재|access.log의 /slow 소요 초와 현재 원본 /slow GET의 전체 소요 초를 순서대로 out/compare에 남기세요.',
          ['awk \'$3=="/slow" {print $5}\' access.log > out/compare', time('/slow') + ' >> out/compare'],
        ],
      ),
    ],
  ],
  [
    '고급',
    '연결 장애 종합 복구',
    '관측 결과에 따라 원인만 고치고 재검증한다',
    [
      R(
        '주소와 경로 복원',
        'dig +short · getent · ip route · curl',
        '같은 이름의 DNS 응답, 시스템이 선택한 주소와 실제 목적지 경로를 각각 확인하세요. 정상화된 본문까지 검증합니다.',
        [
          'DNS 대조 복구|api.test의 A 단답과 시스템 결과를 순서대로 확인하고 잘못된 hosts 줄만 삭제한 뒤 HTTP /를 확인하세요.',
          [dns, lookup, fixHosts, root],
          null,
          wrongHost,
        ],
        [
          '기본 경로 단절|/health 요청 실패와 198.51.100.20 경로 조회 실패를 확인하고 기본 경로 복구 뒤 /health에 다시 요청하세요.',
          [health, route, restore, health],
          null,
          lost,
        ],
        [
          '복합 장애|api.test의 시스템 주소 확인 뒤 잘못된 hosts 줄만 삭제하세요. HTTP /의 도달 실패를 보고 기본 경로도 고친 뒤 다시 요청해 본문을 out/restored에 저장하세요.',
          [lookup, fixHosts, root, restore, root + ' > out/restored'],
          null,
          {
            ...wrongHost,
            gateway: '',
            intro:
              'api.test의 로컬 매핑 오류와 기본 경로 누락이 겹쳤습니다. 게이트웨이는 192.0.2.1입니다.',
          },
        ],
      ),
      R(
        '중계 장애 대응',
        '502 · 504 · server.env · curl -i',
        '연결 대상이 잘못된 경우 포트를, 응답 대기가 짧은 경우 시간 제한을 점검합니다. 각 변경 뒤 프록시 응답을 헤더 포함 GET으로 확인하세요.',
        [
          '502 증거와 복구|http://proxy.test/health의 헤더 포함 응답을 out/before에 저장하고 UPSTREAM을 복구해 다시 헤더 포함으로 확인하세요.',
          [proxy + ' > out/before', repair, proxy],
          null,
          broken,
        ],
        [
          '504와 재검증|http://proxy.test/slow의 실패를 헤더 포함으로 확인하고 원본 /slow 전체 초만 출력하세요. TIMEOUT을 5로 수정한 뒤 중계 응답을 헤더 포함으로 재검증하세요.',
          [slow, time('/slow'), extend, slow],
        ],
        [
          '순차 복구|http://proxy.test/slow에 헤더 포함 GET을 보내세요. UPSTREAM을 수정한 뒤 재요청하고 TIMEOUT을 5로 고친 뒤 같은 요청의 전체 응답을 out/recovered에 저장하세요.',
          [slow, repair, slow, extend, slow + ' > out/recovered'],
          null,
          broken,
        ],
      ),
      R(
        '배포 전후 점검',
        'curl -w · -I · -H · -b · -c',
        '정상 응답 외에도 이동, 인증 경계와 캐시 동작을 각각 확인해야 변경이 다른 기능에 준 영향을 알 수 있습니다.',
        [
          '정상과 오류 확인|/health, /private의 익명 GET, /busy의 상태 숫자만 순서대로 out/smoke에 한 줄씩 기록하세요.',
          [
            code('/health') + ' > out/smoke',
            code('/private') + ' >> out/smoke',
            code('/busy') + ' >> out/smoke',
          ],
        ],
        [
          '이동과 캐시|/move의 이동을 따라 최종 URL만 out/url에 저장하세요. /asset HEAD 조회 후 현재 버전의 조건부 GET 상태 행만 out/cache에 기록하세요.',
          [summary('/move', 'url_effective') + ' > out/url', asset, cond + ' | head -1 > out/cache'],
        ],
        [
          '사용자 여정|로그인 쿠키를 out/jar에 받고 /me의 본문을 out/audit에 저장하세요. 로그아웃 뒤 같은 쿠키로 /me의 상태 숫자만 추가하고 마지막에 /health 본문을 덧붙이세요.',
          [
            login,
            me + ' > out/audit',
            logout,
            code('/me').replace('curl ', 'curl -b out/jar ') + ' >> out/audit',
            health + ' >> out/audit',
          ],
        ],
      ),
    ],
  ],

  [
    '중급',
    'API 입력 계약과 오류 응답',
    '전송 형식과 업무 조건 오류를 구분하고 수정한다',
    [
      apiExercise(
        '이체 접수 계약',
        'curl -i · -H · -d · 201 · GET',
        '접수 결과의 id는 이후 조회에 사용합니다. 각 과제는 빈 목록에서 시작합니다.',
        [
          '생성과 단건 조회|키 k1로 2번에 50을 접수한 뒤 GET /transfers/1로 조회하세요.',
          [request, viewOne],
        ],
        [
          '조회 후 생성|먼저 /transfers/1을 조회해 404를 확인하고 키 k2로 3번에 70을 접수한 뒤 같은 주소를 재조회하세요.',
          [viewOne, second, viewOne],
        ],
        [
          '두 건 대조|k1로 2번에 50, k2로 3번에 70을 차례로 접수하고 GET /transfers로 두 건을 확인하세요.',
          [request, second, listTransfers],
        ],
      ),
      apiExercise(
        '형식 오류 판별',
        'Content-Type · 415 · 400 · 오류 코드',
        '미디어 타입, 키 유무, JSON 파싱 오류를 하나씩 수정합니다. 거절된 요청은 목록에 추가되지 않습니다.',
        [
          '미디어 타입 누락|키 k1, 2번에 50을 전송하되 Content-Type 헤더 지정 없이 415를 확인하고 JSON 헤더를 추가해 재전송하세요.',
          [postTransfer('k1', 50, 2, false), request],
        ],
        [
          '요청 키 누락|JSON으로 2번에 50을 요청 키 없이 접수해 400을 확인하고 k1으로 재전송한 뒤 1번 내역을 조회하세요.',
          [postTransfer(''), request, viewOne],
        ],
        [
          '잘못된 JSON 복구|키 k1로 본문 { 만 보내 400을 확인하세요. 전체 목록이 비어 있는지 조회한 뒤 같은 키로 2번에 50을 정상 접수하세요.',
          [postTransfer('k1', 50, 2, true, '{'), listTransfers, request],
        ],
      ),
      apiExercise(
        '업무 검증',
        '422 · 정수 · 범위 검사 · 필수 필드',
        '가상 이체 계약은 숫자 문자열과 정수를 구별하며 1부터 1000까지의 정수만 받습니다.',
        [
          '최소 금액|키 k1로 2번에 금액 0을 요청해 422를 확인하고 같은 키로 1을 접수하세요.',
          [postTransfer('k1', 0), postTransfer('k1', 1)],
        ],
        [
          '최대 금액|키 k1로 2번에 1001을 보내 거절을 확인한 뒤 1000으로 수정하고 1번 내역을 조회하세요.',
          [postTransfer('k1', 1001), postTransfer('k1', 1000), viewOne],
        ],
        [
          '잘못된 타입과 수취인|키 k1로 2번에 문자열 "50"을 보내세요. 다음에는 9번에 숫자 50을 시도한 뒤 2번에 숫자 50으로 고치고 전체 목록을 확인하세요.',
          [postTransfer('k1', '50'), postTransfer('k1', 50, 9), request, listTransfers],
        ],
      ),
    ],
  ],
  [
    '고급',
    '중복 접수 방지와 응답 유실',
    '서버가 처리한 결과와 클라이언트의 관찰을 나눠 판단한다',
    [
      apiExercise(
        '멱등 키',
        'Idempotency-Key · 201 · 200 · 409',
        '이 실습 API에서 같은 키와 같은 내용은 기존 결과를 반환합니다. 같은 키로 내용을 바꾸면 충돌합니다.',
        [
          '같은 요청 반복|k1으로 2번에 50을 두 번 요청하고 201, 200과 재처리 헤더를 확인한 뒤 전체 목록을 조회하세요.',
          [request, request, listTransfers],
        ],
        [
          '충돌 검사|k1로 2번에 50을 접수한 뒤 같은 키로 금액 70을 시도해 409를 확인하고 1번 내역을 조회하세요.',
          [request, postTransfer('k1', 70), viewOne],
        ],
        [
          '독립 요청 구별|k1로 2번에 50을 접수하고 같은 키로 3번에 70을 시도하세요. 충돌 후 새 요청 k2로 3번에 70을 접수하고 전체 목록을 확인하세요.',
          [request, postTransfer('k1', 70, 3), second, listTransfers],
        ],
      ),
      apiExercise(
        '응답 유실 복구',
        'curl exit 28 · 재시도 · 상태 조회',
        '응답을 받지 못한 경우에도 서버 처리가 끝났을 수 있습니다. 접수 목록이나 같은 키를 사용해 실제 반영 여부를 확인하세요.',
        [
          '타임아웃 후 조회|k1로 2번에 50을 접수해 응답 유실을 겪은 뒤 전체 내역을 조회해 접수를 확인하세요.',
          [request, listTransfers],
          loss,
        ],
        [
          '동일 키로 복구|k1로 2번에 50을 접수해 응답이 유실되면 같은 키와 내용으로 재시도하고 1번 내역을 확인하세요.',
          [request, request, viewOne],
          loss,
        ],
        [
          '복구 뒤 후속 요청|k1로 2번에 50을 접수해 응답이 유실되면 전체 목록을 확인한 뒤 같은 요청을 반복하세요. k2로 3번에 70을 접수하고 전체 목록을 다시 조회하세요.',
          [request, listTransfers, request, second, listTransfers],
          loss,
        ],
      ),
      apiExercise(
        '커서 기반 목록',
        'GET · after · limit · next · URL 인용',
        '먼저 k1로 2번에 50, k2로 3번에 70, k3로 2번에 90을 차례로 접수하세요. 목록 조회의 after에는 마지막으로 본 id를 씁니다. 기본 limit은 2이며 허용값은 1과 2입니다.',
        ...['두 페이지 연결', '잘못된 크기 수정', '단건 순차 확인'].map((t, i) => [
          t +
            '|k1로 2번에 50, k2로 3번에 70, k3로 2번에 90을 차례로 접수한 후 ' +
            [
              '목록을 쿼리 없이 조회하고 next에 표시된 번호를 after로 지정해 마지막 내역을 조회하세요.',
              'limit=3으로 목록 조회를 시도하고 400 뒤 limit=2로 수정하세요. 다음 페이지는 after=2와 limit=2 순으로 지정하세요.',
              'limit=1로 목록을 조회한 뒤 next를 따라 다음 두 페이지를 조회하세요. 후속 쿼리는 after를 먼저 쓰고 limit=1을 유지하세요.',
            ][i],
          [
            request,
            second,
            third,
            ...[
              ['', '?after=2'],
              ['?limit=3', '?limit=2', '?after=2&limit=2'],
              ['?limit=1', '?after=1&limit=1', '?after=2&limit=1'],
            ][i].map(queryTransfer),
          ],
        ]),
      ),
    ],
  ],
]
export function registerNetwork() {
  return course({
    code: 'N',
    name: 'network',
    title: 'Network',
    desc: 'DNS부터 HTTP 응답까지 요청 경로를 따라갑니다. 접속 장애와 프록시 오류를 복구하고 API 재시도를 검증하세요.',
    art: '<path d="M45 90V60h105v30M98 60V30"/><rect class="solid" x="69" y="12" width="58" height="30" rx="7"/><rect class="paper" x="18" y="78" width="56" height="34" rx="6"/><rect class="paper" x="120" y="78" width="56" height="34" rx="6"/><path d="M81 27h15m16 0h2M30 94h18m10 0h2m72 0h17m10 0h2"/>',
    start: networkStart,
    preserve: protectedFiles,
    levels,
    help: '<h3>가상 네트워크</h3><p>외부 연결 없이 예약 주소와 .test 실습 서비스만 다룹니다. ip, ss, lsof, dig, nslookup, getent, ping -c 1~5, curl 옵션과 셸 조합을 지원합니다. hosts와 server.env는 /lab 아래에 있으며 변경 시 즉시 적용됩니다. 라우팅과 DNS 출력은 학습용으로 간추렸습니다.</p><p>HTTP 기본 주소는 http://api.test입니다. /health, /search, /info, /items, /items/1, /move, /legacy, /private, /login, /me, /logout, /asset, /busy, /error, /slow와 https://api.test/transfers를 제공합니다. 로컬은 http://localhost:8080, 중계는 http://proxy.test입니다. TLS 검증, 압축 응답, 쿠키, 서버 지연은 가상 동작입니다. 실제 계정 정보는 입력하지 마세요. 요청 기록은 대상과 메서드, 결과, 지정 옵션, 파일, 설정을 함께 확인합니다.</p>',
  })
}
