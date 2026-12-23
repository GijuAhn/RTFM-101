import { course, protectedFiles, file } from './track.js'
import { dockerStart, stack } from './docker.js'
import { guard } from './course.js'
import { same } from './model.js'
const pass =
  (...tests) =>
  (d, e, s) =>
    tests.every((fn) => fn(d, e, s))
const act = (op, n, v) => (d, events) =>
  events.some(
    (x) =>
      x.op === op &&
      (!n || n === x.target) &&
      (v === undefined || (typeof v === 'string' ? x.result === v : v(x.result, x))),
  )
const includes = (k) => (v) => v.includes(k)
const before = (op, a, op2, b) => (d, e) => {
  const i = e.findIndex((x) => x.op === op && x.target === a)
  return i >= 0 && e.slice(i + 1).some((x) => x.op === op2 && x.target === b)
}
const img =
  (k, fn = () => true) =>
  (d) =>
    !!d.images[k] && fn(d.images[k])
const box =
  (k, fn = () => true) =>
  (d) =>
    !!d.boxes[k] && fn(d.boxes[k])
const running = (k, ref) => box(k, (b) => b.status === 'running' && (!ref || b.ref === ref))
const gone = (k) => (d) => !d.boxes[k]
const stopped = (k) => box(k, (b) => b.status === 'exited')
const env = (k, v) => box('api', (b) => b.env[k] === v)
const net = (k, n) => box(k, (b) => b.nets.includes(n))
const port = (n, p) => box(n, (b) => b.status === 'running' && b.ports.includes(p))
const local = (p, v) => (d, e, s) => file(s, p) === v + '\n'
const R = (skill, flags, concept, ...variants) => [
  skill,
  flags,
  concept,
  variants.map(([message, sol, bad, test, scene]) => {
    const [title, goal] = message.split('|')
    return [
      title,
      goal,
      sol,
      bad,
      (s) =>
        test(
          s.docker,
          s.events.filter((e) => e.type === 'docker'),
          s,
        ),
      scene,
    ]
  }),
]
const empty = { images: [] }
const web = 'docker run -d --name web nginx:1',
  api = 'docker run -d --name api api:v1'
const pair = { boxes: ['web', ['api', 'api:v1']] }
const off = { boxes: [['web', 'nginx:1', { status: 'exited' }]] }
const mixed = { boxes: [...off.boxes, ['api', 'api:v1']], keep: ['api'] }
const rm = 'docker rm -f web'
const curl = 'curl http://localhost:8080/health',
  probe = 'curl http://localhost:8081/health'
const http = (n, v) => act('http', n, v)
const published = 'docker run -d --name web -p 8080:80 nginx:1'
const publishAPI = 'docker run -d --name api -p 8080:8000 api:v1'
const occupied = { boxes: [['keep', 'nginx:1', { ports: ['8080:80'] }]], keep: ['keep'] }
const first = 'docker run --name job alpine:3 echo ready'
const shell = 'docker run -it --name term alpine:3 sh'
const inspect = (k, n) => "docker inspect -f '{{." + k + "}}' " + n
const logs = { boxes: [['api', 'api:v1', { logs: ['boot', 'WARN retry', 'ERROR missing', 'ready'] }]] }
const data = 'docker run -d --name db -v store:/data db:1'
const write = "docker exec db sh -c 'echo record > /data/key'"
const read = 'docker exec db cat /data/key'
const stored = (d) => d.volumes.store?.['/key'] === 'record\n'
const vol = (d) => !!d.volumes.store
const bind = 'docker run -d --name web -v ./site:/usr/share/nginx/html:ro -p 8080:80 nginx:1'
const build = 'docker build -t demo:1 .',
  run = 'docker run --rm demo:1'
const edit = (value, p = 'Dockerfile') => "printf '%s\\n' '" + value.replaceAll('\n', "' '") + "' > " + p
const recipe = 'FROM alpine:3\nCOPY msg /msg\nCMD ["cat","/msg"]'
const appImage = img('demo:1')
const up = 'docker compose up -d',
  down = 'docker compose down'
const services = pass(running('api', 'api:v1'), running('cache', 'redis:7'), running('db', 'db:1'))
const release = 'docker run -d --name api -p 8080:8000 api:v2'
const old = {
  boxes: [
    ['api', 'api:v1', { ports: ['8080:8000'] }],
    ['db', 'db:1'],
  ],
  keep: ['db'],
}
const failed = {
  boxes: [
    ['api', 'api:bad', { status: 'exited', logs: ['boot', 'ERROR invalid configuration'] }],
    ['db', 'db:1'],
  ],
  keep: ['db'],
}
const update = ['docker rm -f api', release]

const cfg = 'docker compose config',
  ps = 'docker compose ps',
  dbup = up + ' db',
  apiup = up + ' api'
const comp = act('compose.up'),
  all = pass(comp, services)
const ready = pass(all, http('api', 'v1 OK')),
  health = inspect('State.Health.Status', 'api')
const nextImage = "sed -i 's/api:v1/api:v2/' compose.yaml"
const tag1 = 'docker tag api:v1 lab/api:1',
  push1 = 'docker push lab/api:1',
  restore = 'docker pull lab/api:1',
  pull2 = 'docker pull api:v2',
  tag2 = 'docker tag api:v2 lab/api:2',
  push2 = 'docker push lab/api:2'
const reg = (n, id) => (d) => d.registry['lab/api:' + n]?.id === id
const multi =
  'FROM builder:1 AS make\nCOPY msg /src\nRUN cp /src /out\nFROM alpine:3\nCOPY --from=make /out /out\nCMD ["cat","/out"]\n'
const healthy = 'docker run -d --name api -p 8080:8000 --health-cmd true api:v1'
const sick = healthy.replace('true', 'false')
const status = (x) => box('api', (b) => b.health === x)
const depends =
  'services:\n  db:\n    image: db:1\n    healthcheck:\n      test: ["CMD","true"]\n  api:\n    image: api:v1\n    depends_on:\n      db:\n        condition: service_healthy\n    environment:\n      DB_HOST: db\n    ports: ["8080:8000"]\n'
const badDep = {
  yaml: depends.replace('true', 'false'),
  intro: 'DB 검사가 실패하도록 설정된 compose.yaml이 있습니다. cat으로 확인하세요.',
}
const del = 'docker rm -f api',
  back = [del, publishAPI, curl],
  checkLog = 'docker logs api',
  v2 = pass(running('api', 'api:v2'), http('api', 'v2 OK'))
const both = (d) => d.boxes.api?.ref === 'api:v2' && d.boxes.db?.project && d.boxes.cache?.project
const levels = [
  [
    '기초',
    '이미지와 컨테이너',
    '명령 프롬프트에서 목록을 조회한다',
    [
      R(
        '이미지 목록',
        'docker images · image ls · -q',
        'docker images는 로컬에 저장된 이미지와 태그를 보여 줍니다. -q는 식별자만 표시합니다.',
        [
          '로컬 이미지 조사|저장된 전체 이미지 목록을 출력하세요.',
          'docker images',
          'docker ps',
          act('images', null, (v) => v.includes('api:v1') && v.includes('nginx:1')),
        ],
        [
          '저장소 한정|nginx 이미지만 태그와 함께 조회하세요.',
          'docker images nginx',
          'docker images',
          act('images', null, 'nginx:1 w1'),
        ],
        [
          '태그 식별자 기록|api:v1의 ID만 out/id에 기록하세요.',
          'docker images -q api:v1 > out/id',
          'docker images api:v1 > out/id',
          pass(local('out/id', 'api1'), act('images', null, 'api1')),
        ],
      ),
      R(
        '첫 실행',
        'docker run · -d · --name',
        'docker run은 이미지에서 새 컨테이너를 만듭니다. -d는 백그라운드 실행이며 --name으로 이름을 지정합니다.',
        [
          '웹 서버 시작|nginx:1로 web을 실행하세요.',
          web,
          'docker pull nginx:1',
          running('web', 'nginx:1'),
        ],
        [
          '서로 다른 인스턴스|web을 유지하고 같은 이미지로 preview를 하나 더 실행하세요.',
          web.replace('web', 'preview'),
          web,
          running('preview', 'nginx:1'),
          { boxes: ['web'], keep: ['web'] },
        ],
        [
          '두 서비스 구분|web은 nginx:1, api는 api:v1로 실행하세요. 두 컨테이너를 모두 유지하세요.',
          [web, api],
          [web, web.replace('web', 'api')],
          pass(running('web', 'nginx:1'), running('api', 'api:v1')),
        ],
      ),
      R(
        '인스턴스와 원본',
        'docker inspect · docker rm · docker images',
        'inspect는 이미지나 컨테이너 한 개의 상세 정보를 읽습니다. 컨테이너 삭제 후에도 이미지가 남습니다.',
        [
          '이미지 상세|nginx:1의 상세 정보를 조회하세요.',
          'docker inspect nginx:1',
          'docker images',
          act('inspect', 'nginx:1', includes('w1')),
        ],
        [
          '인스턴스 상세|web과 기반 이미지 nginx:1을 각각 inspect로 조사하세요.',
          ['docker inspect web', 'docker inspect nginx:1'],
          'docker inspect web',
          pass(act('inspect', 'web'), act('inspect', 'nginx:1')),
          pair,
        ],
        [
          '컨테이너만 제거|정지된 web만 제거하고 nginx:1이 남았는지 이미지 목록으로 확인하세요.',
          ['docker rm web', 'docker images'],
          ['docker rm web', 'docker rmi nginx:1'],
          pass(gone('web'), img('nginx:1'), before('rm', 'web', 'images', 'list')),
          off,
        ],
      ),
    ],
  ],
  [
    '기초',
    '이미지 내려받기와 실행',
    '이미지와 실행 인스턴스를 구분한다',
    [
      R(
        '태그로 가져오기',
        'docker pull · images',
        'docker pull 이름:태그로 버전을 선택합니다. 실습 레지스트리에서 api:v1, api:v2, redis:7을 제공합니다.',
        [
          '명시한 버전|api:v1을 내려받으세요.',
          'docker pull api:v1',
          'docker pull api:v2',
          pass(act('pull', 'api:v1'), img('api:v1')),
          empty,
        ],
        [
          '버전 공존|기존 api:v1을 남긴 채 v2도 내려받으세요.',
          'docker pull api:v2',
          ['docker rmi api:v1', 'docker pull api:v2'],
          pass(img('api:v1'), img('api:v2')),
        ],
        [
          '필요한 이미지만 준비|빈 저장소에 api:v2와 redis:7만 가져오고 아직 컨테이너는 만들지 마세요.',
          ['docker pull api:v2', 'docker pull redis:7'],
          ['docker pull api:v2', 'docker run -d redis:7'],
          pass(
            img('api:v2'),
            img('redis:7'),
            (d) => Object.keys(d.images).length === 2 && !Object.keys(d.boxes).length,
          ),
          empty,
        ],
      ),
      R(
        '일회성 실행',
        'docker run · echo · cat',
        '이미지 뒤의 명령은 기본 실행 명령을 바꿉니다. 출력 후 종료하는 작업은 exited 상태가 됩니다.',
        [
          '짧은 작업|alpine:3으로 job을 만들어 ready를 한 줄 출력하세요.',
          first,
          first.replace('ready', 'pending'),
          pass(
            act('run', 'job', 'ready'),
            stopped('job'),
            box('job', (b) => b.ref === 'alpine:3'),
          ),
        ],
        [
          '이미지 파일 확인|alpine:3의 /etc/os-release를 일회성 작업으로 읽으세요.',
          'docker run alpine:3 cat /etc/os-release',
          'docker run alpine:3 echo Alpine',
          act('run', null, (v, e) => e.cmd[0] === 'cat' && v === 'Alpine Linux'),
        ],
        [
          '버전 증거 수집|api:v2의 /app/version을 컨테이너 명령으로 읽어 local의 out/version에 남기세요.',
          'docker run api:v2 cat /app/version > out/version',
          'docker run api:v1 cat /app/version > out/version',
          pass(
            local('out/version', 'v2'),
            act('run', null, (v, e) => e.ref === 'api:v2' && e.cmd[0] === 'cat'),
          ),
        ],
      ),
      R(
        '이미지 태그와 정리',
        'docker tag · rmi',
        'docker tag 원본 새이름은 동일한 이미지에 새 참조를 추가합니다. rmi는 태그를 제거합니다.',
        [
          '로컬 별칭|api:v1에 service:stable 태그를 붙이세요.',
          'docker tag api:v1 service:stable',
          'docker tag nginx:1 service:stable',
          pass(
            img('service:stable', (im) => im.id === 'api1'),
            img('api:v1'),
          ),
        ],
        [
          '태그 교체|api:v1에 service:stable을 붙이고 기존 api:v1 태그만 지우세요.',
          ['docker tag api:v1 service:stable', 'docker rmi api:v1'],
          'docker tag api:v1 service:stable',
          pass(
            img('service:stable', (im) => im.id === 'api1'),
            (d) => !d.images['api:v1'],
          ),
        ],
        [
          '실행 버전 고정|v2를 내려받아 service:next 태그를 만들고 이 태그로 api를 실행하세요. 기존 v1은 보존하세요.',
          [
            'docker pull api:v2',
            'docker tag api:v2 service:next',
            'docker run -d --name api service:next',
          ],
          ['docker tag api:v1 service:next', 'docker run -d --name api service:next'],
          pass(
            running('api', 'service:next'),
            box('api', (b) => b.image === 'api2'),
            img('api:v1'),
          ),
        ],
      ),
    ],
  ],
  [
    '기초',
    '목록과 수명 주기',
    '실행 중과 종료 상태를 구별한다',
    [
      R(
        '상태별 조회',
        'docker ps -a · -q · --filter',
        'docker ps는 실행 중인 항목만, -a는 종료된 항목까지 보여 줍니다.',
        [
          '실행 목록|실행 중인 항목만 이름과 함께 표시하세요.',
          'docker ps',
          'docker ps -a',
          act('ps', null, (v) => v.includes('api') && !v.includes('web')),
          mixed,
        ],
        [
          '정지 항목 확인|실행 중인 api와 정지된 web을 한 번에 조회하세요.',
          'docker ps -a',
          'docker ps',
          act('ps', null, (v) => v.includes('running') && v.includes('exited')),
          mixed,
        ],
        [
          '정지 ID만 수집|종료된 컨테이너 ID만 out/stopped에 저장하세요.',
          'docker ps -aq --filter status=exited > out/stopped',
          'docker ps -q > out/stopped',
          pass(act('ps', null, 'c1'), local('out/stopped', 'c1')),
          mixed,
        ],
      ),
      R(
        '중지와 시작',
        'docker stop · start · restart',
        'stop은 상태를 유지하며 멈추고 start는 같은 컨테이너를 살립니다. restart는 재기동합니다.',
        ['서비스 중지|web을 삭제 없이 중지하세요.', 'docker stop web', rm, stopped('web'), pair],
        [
          '동일 인스턴스 시작|정지한 web을 기존 ID 그대로 시작하세요.',
          'docker start web',
          ['docker rm web', web],
          pass(
            running('web'),
            box('web', (b) => b.id === 'c1'),
          ),
          mixed,
        ],
        [
          '선별 재시작|api만 재시작하고 web을 그대로 두세요.',
          'docker restart api',
          'docker restart web',
          box('api', (b) => b.restarts === 1 && b.status === 'running'),
          { ...pair, keep: ['web'] },
        ],
      ),
      R(
        '정리 범위',
        'docker rm · rm -f · ps -aq',
        '기본 rm은 정지한 컨테이너를 제거합니다. 실행 중인 대상은 먼저 중지할 수 있습니다.',
        [
          '종료 항목 삭제|종료된 web을 지우고 api는 유지하세요.',
          'docker rm web',
          'docker stop web',
          gone('web'),
          mixed,
        ],
        [
          '정상 종료 후 삭제|실행 중인 web을 먼저 중지한 뒤 삭제하세요.',
          ['docker stop web', 'docker rm web'],
          rm,
          pass(gone('web'), before('stop', 'web', 'rm', 'web')),
          pair,
        ],
        [
          '정지 항목 일괄 정리|web과 old 두 종료 항목을 제거하고 api와 이미지는 보존하세요.',
          'docker rm $(docker ps -aq -f status=exited)',
          'docker rm web',
          pass(gone('web'), gone('old'), img('nginx:1')),
          { boxes: [...mixed.boxes, ['old', 'nginx:1', { status: 'exited' }]], keep: ['api'] },
        ],
      ),
    ],
  ],
  [
    '초급',
    '실행 옵션과 대화형 셸',
    '실행 작업의 수명을 예측한다',
    [
      R(
        '백그라운드 실행',
        'docker run -d · --name',
        '--name은 고유해야 합니다. -d로 시작하면 바로 다음 명령을 입력할 수 있습니다.',
        [
          '분리 실행|web을 nginx:1로 백그라운드 실행하세요.',
          web,
          web.replace('-d ', ''),
          box('web', (b) => b.detach && b.ref === 'nginx:1'),
        ],
        [
          '이름 충돌 해결|web이 이미 있습니다. 그대로 두고 nginx:1을 alt라는 이름으로 분리 실행하세요.',
          web.replace('web', 'alt'),
          web,
          box('alt', (b) => b.detach && b.ref === 'nginx:1'),
          { boxes: ['web'], keep: ['web'] },
        ],
        [
          '실행 ID 보관|api:v1로 api를 분리 실행하고 반환된 ID를 out/cid에 기록하세요.',
          api + ' > out/cid',
          api,
          pass(
            box('api', (b) => b.ref === 'api:v1' && b.detach),
            (d, e, s) => file(s, 'out/cid') === d.boxes.api.id + '\n',
          ),
        ],
      ),
      R(
        '대화형 모드',
        'docker run -it · sh · exit',
        '-i는 입력을 열어 두며 -t는 터미널을 연결합니다. 실습 셸은 pwd, cat, hostname, exit을 지원합니다.',
        [
          '셸 진입|alpine:3으로 term의 대화형 sh에 들어가세요.',
          shell,
          shell.replace('-it', '-i'),
          (d) => d.attach === 'term',
        ],
        [
          '셸 안의 위치|term의 대화형 셸을 /work에서 시작하고 pwd로 확인하세요.',
          [shell.replace('-it', '-it -w /work'), 'pwd'],
          [shell, 'pwd'],
          pass(act('exec', 'term', '/work'), (d) => d.attach === 'term'),
        ],
        [
          '셸 작업 종료|term 대화형 셸에서 /etc/os-release를 읽고 빠져나오세요. 종료된 term은 남기세요.',
          [shell, 'cat /etc/os-release', 'exit'],
          [shell, 'exit'],
          pass(act('exec', 'term', 'Alpine Linux'), stopped('term'), act('detach', 'term')),
        ],
      ),
      R(
        '자동 삭제',
        'docker run --rm · -it',
        '--rm은 프로세스가 끝나면 컨테이너를 자동 제거합니다. 이미지는 남습니다.',
        [
          '완료 즉시 정리|alpine:3 job이 ready를 출력하고 자동 제거되게 하세요.',
          first.replace('run', 'run --rm'),
          first,
          pass(
            act('run', 'job', (v, e) => v === 'ready' && e.auto),
            gone('job'),
          ),
        ],
        [
          '대화형 임시 작업|term의 임시 sh에서 pwd를 확인하고 종료 시 자동 제거하세요.',
          [shell.replace('run', 'run --rm'), 'pwd', 'exit'],
          [shell, 'pwd', 'exit'],
          pass(
            act('exec', 'term', '/'),
            act('run', 'term', (v, e) => e.auto),
            gone('term'),
          ),
        ],
        [
          '기록만 보존|job을 자동 정리하고 ready 출력은 out/result에 보존하세요. 기존 web도 유지하세요.',
          first.replace('run', 'run --rm') + ' > out/result',
          first + ' > out/result',
          pass(
            local('out/result', 'ready'),
            act('run', 'job', (v, e) => e.auto),
            gone('job'),
          ),
          { boxes: ['web'], keep: ['web'] },
        ],
      ),
    ],
  ],

  [
    '초급',
    '포트 매핑과 접근 범위',
    '호스트와 컨테이너 포트를 구분한다',
    [
      R(
        '포트 공개',
        'docker run -p · --publish',
        '-p 왼쪽은 호스트, 오른쪽은 컨테이너 포트입니다. nginx:1은 80, api:v1은 8000에서 응답합니다.',
        [
          '웹 포트 공개|web을 nginx:1로 실행하고 8080에서 80으로 연결하세요.',
          published,
          published.replace('8080:80', '80:8080'),
          port('web', '8080:80'),
        ],
        [
          '루프백 바인딩|web의 80을 127.0.0.1의 8080에만 공개하세요.',
          published.replace('8080', '127.0.0.1:8080'),
          published,
          port('web', '127.0.0.1:8080:80'),
        ],
        [
          '점유 충돌 피하기|기존 keep의 8080을 유지하고 api:v1을 api로 실행해 8081에서 접속하세요.',
          [publishAPI.replace('8080', '8081'), probe],
          publishAPI,
          pass(port('api', '8081:8000'), http('api', 'v1 OK')),
          occupied,
        ],
      ),
      R(
        '연결 조회',
        'docker port · inspect · ps',
        'docker port 이름으로 게시된 경로를 조회하고 inspect에서 전체 설정을 볼 수 있습니다.',
        ...['매핑 조사', '게시 기록 보관', '쌍방 비교'].map((t, k) => [
          t +
            '|' +
            [
              'web의 포트 매핑을 port로 확인하세요.',
              'web의 port 출력을 out/ports에 저장하세요.',
              'web과 api의 port 출력을 순서대로 out/ports에 남기세요.',
            ][k],
          [
            'docker port web' + (k ? ' > out/ports' : ''),
            ...(k === 2 ? ['docker port api >> out/ports'] : []),
          ],
          k ? 'docker port web' : 'docker ps',
          pass(
            act('port', 'web', '8080:80'),
            k ? local('out/ports', k === 2 ? '8080:80\n8081:8000' : '8080:80') : () => true,
          ),
          {
            boxes: [
              ['web', 'nginx:1', { ports: ['8080:80'] }],
              ['api', 'api:v1', { ports: ['8081:8000'] }],
            ],
          },
        ]),
      ),
      R(
        '응답 확인',
        'curl · docker port',
        'curl http://localhost:포트/health로 서비스에 요청합니다. 잘못된 내부 포트는 재생성해 바로잡을 수 있습니다.',
        [
          '웹 응답 확인|web을 nginx:1로 8080에 공개하고 /health 응답을 확인하세요.',
          [published, curl],
          published,
          http('web', 'OK'),
        ],
        [
          '잘못된 내부 포트|web의 잘못된 내부 포트를 수정해 8080에서 /health를 확인하세요.',
          [rm, published, curl],
          ['docker restart web', curl],
          http('web', 'OK'),
          { boxes: [['web', 'nginx:1', { ports: ['8080:8000'] }]] },
        ],
        [
          '두 서비스 게시|web과 api:v1을 각각 8080과 8081에 공개하고 두 /health를 모두 확인하세요.',
          [published, publishAPI.replace('8080', '8081'), curl, probe],
          [published, publishAPI, curl],
          pass(http('web', 'OK'), http('api', 'v1 OK'), port('api', '8081:8000')),
        ],
      ),
    ],
  ],
  [
    '초급',
    '로그와 실행 상태 조사',
    '목록에서 대상 이름을 찾는다',
    [
      R(
        '로그 조회',
        'docker logs --tail · -n',
        'docker logs 뒤에 이름을 붙입니다. --tail은 마지막 몇 행만 남깁니다.',
        ...['전체 로그', '마지막 두 행', '오류만 저장'].map((t, i) => [
          t +
            '|' +
            [
              'api의 전체 로그를 조회하세요.',
              'api의 마지막 두 로그만 조회하세요.',
              'api 로그에서 ERROR 행만 out/errors에 남기세요.',
            ][i],
          ['docker logs api', 'docker logs --tail 2 api', 'docker logs api | grep ERROR > out/errors'][i],
          i ? 'docker logs api' : 'docker logs --tail 1 api',
          i === 2
            ? pass(act('logs', 'api', includes('ERROR')), local('out/errors', 'ERROR missing'))
            : act('logs', 'api', (i ? '' : 'boot\nWARN retry\n') + 'ERROR missing\nready'),
          logs,
        ]),
      ),
      R(
        '실행 중 명령',
        'docker exec -it · -w',
        'exec는 실행 중인 컨테이너에서 명령을 추가로 실행합니다. -w는 해당 명령의 작업 위치를 지정합니다.',
        [
          '버전 읽기|api의 /app/version을 exec로 읽으세요.',
          'docker exec api cat /app/version',
          'docker exec api pwd',
          act('exec', 'api', 'v1'),
          pair,
        ],
        [
          '위치 지정|api의 기본 위치를 바꾸지 않고 /app에서 pwd를 실행하세요.',
          'docker exec -w /app api pwd',
          'docker exec api pwd',
          pass(
            act('exec', 'api', '/app'),
            box('api', (b) => b.cwd === '/'),
          ),
          pair,
        ],
        [
          '실행 셸만 종료|api의 대화형 exec 셸에서 버전을 확인하고 셸을 닫으세요. API는 계속 실행하세요.',
          ['docker exec -it api sh', 'cat /app/version', 'exit'],
          ['docker exec -it api sh', 'exit'],
          pass(act('attach', 'api'), act('exec', 'api', 'v1'), act('detach', 'api'), running('api')),
          pair,
        ],
      ),
      R(
        '필드 선택',
        'docker inspect -f · --format',
        'inspect -f와 따옴표로 감싼 {{.State.Status}} 또는 {{.Config.Image}}를 사용합니다.',
        [
          '상태 한 필드|web의 상태 문자열만 inspect로 조회하세요.',
          inspect('State.Status', 'web'),
          'docker inspect web',
          act('inspect', 'web', 'exited'),
          off,
        ],
        [
          '이미지 이름만|api의 Config.Image 값만 out/ref에 저장하세요.',
          inspect('Config.Image', 'api') + ' > out/ref',
          'docker inspect api > out/ref',
          pass(act('inspect', 'api', 'api:v1'), local('out/ref', 'api:v1')),
          pair,
        ],
        [
          '기동 전후 상태|web의 State.Status를 시작 전후로 조회해 out/state에 순서대로 남기세요.',
          [
            inspect('State.Status', 'web') + ' > out/state',
            'docker start web',
            inspect('State.Status', 'web') + ' >> out/state',
          ],
          ['docker start web', inspect('State.Status', 'web') + ' > out/state'],
          pass(
            local('out/state', 'exited\nrunning'),
            running('web'),
            act('inspect', 'web', 'exited'),
            act('inspect', 'web', 'running'),
          ),
          off,
        ],
      ),
    ],
  ],
  [
    '초급',
    '환경 변수와 설정 파일',
    'key=value 형식을 이해한다',
    [
      ...[
        [
          '직접 주입',
          'docker run -e · --env',
          '-e 이름=값을 반복하면 여러 변수를 설정합니다.',
          ['-e ZONE=east', '-e ZONE=east -e MODE=prod', '-e ZONE=east -e MODE=prod'],
          ['ZONE=east', 'ZONE=east와 MODE=prod', '두 변수 ZONE=east, MODE=prod'],
        ],
        [
          '파일 적용',
          'docker run --env-file',
          '--env-file은 파일의 각 줄을 환경 설정으로 사용합니다. -e 값이 파일보다 우선합니다.',
          ['--env-file app.env', '--env-file app.env -e MODE=test', '--env-file app.env -e ZONE=west'],
          ['app.env의 두 값', 'app.env에 MODE=test 덮어쓰기', 'app.env에 ZONE=west 덮어쓰기'],
        ],
        [
          '실행 중 검증',
          'docker exec printenv · inspect',
          '이미 실행된 컨테이너의 환경은 재시작만으로 변경되지 않습니다. 새 설정으로 교체하세요.',
          ['-e ZONE=west', '-e ZONE=west -e MODE=prod', '-e ZONE=west -e MODE=test'],
          ['ZONE=west', 'ZONE=west와 MODE=prod', 'ZONE=west와 MODE=test'],
        ],
      ].map(([title, flags, hint, opts, goals], i) =>
        R(
          title,
          flags,
          hint,
          ...opts.map((o, k) => {
            const zone = o.includes('west') ? 'west' : 'east',
              mode = o.includes('test') ? 'test' : i !== 1 && !k ? null : 'prod'
            const steps = [...(i === 2 ? ['docker rm -f api'] : []), api.replace('api:v1', o + ' api:v1')]
            const audit = k === 2 || i === 2
            const check = 'docker exec api printenv ZONE'
            return [
              title +
                ' · ' +
                ['기본값', '설정 조합', '검사 기록'][k] +
                '|api:v1을 api로 실행하세요. 적용 조건은 ' +
                goals[k] +
                '입니다.' +
                (audit
                  ? ' exec로 ZONE을 확인' + (k === 2 ? '하고 out/zone에 남기세요.' : '하세요.')
                  : ''),
              [...steps, ...(audit ? [check + (k === 2 ? ' > out/zone' : '')] : [])],
              k === 2
                ? steps
                : i === 2
                  ? 'docker restart api'
                  : k
                    ? api.replace('api:v1', opts[0] + ' api:v1')
                    : api,
              pass(
                running('api', 'api:v1'),
                env('ZONE', zone),
                mode ? env('MODE', mode) : () => true,
                audit ? act('exec', 'api', zone) : () => true,
                k === 2 ? local('out/zone', zone) : () => true,
              ),
              i === 2
                ? {
                    boxes: [['api', 'api:v1', { env: { ZONE: 'east' } }]],
                    intro: '기존 api의 ZONE은 east입니다.',
                  }
                : undefined,
            ]
          }),
        ),
      ),
    ],
  ],
  [
    '초급',
    '컨테이너 파일 복사',
    '컨테이너 경로와 호스트 경로를 구분한다',
    [
      R(
        '호스트로 추출',
        'docker cp · cat',
        'docker cp 이름:/경로 로컬파일로 컨테이너 본문을 가져옵니다. 중지된 컨테이너에서도 가능합니다.',
        [
          '버전 추출|api의 /app/version을 out/ver로 복사하세요.',
          'docker cp api:/app/version out/ver',
          'docker cp web:/usr/share/nginx/html/index.html out/ver',
          pass(local('out/ver', 'v1'), act('cp', 'api')),
          pair,
        ],
        [
          '중지 후 보관|api를 중지한 뒤 /app/version을 out/ver로 추출하고 정지 상태를 유지하세요.',
          ['docker stop api', 'docker cp api:/app/version out/ver'],
          'docker cp api:/app/version out/ver',
          pass(before('stop', 'api', 'cp', 'api'), stopped('api'), local('out/ver', 'v1')),
          pair,
        ],
        [
          '삭제 전 사본|web의 기본 /usr/share/nginx/html/index.html을 out/home으로 추출한 다음 web만 제거하세요.',
          ['docker cp web:/usr/share/nginx/html/index.html out/home', rm],
          rm,
          pass(local('out/home', 'Welcome'), gone('web'), running('api')),
          pair,
        ],
      ),
      R(
        '컨테이너에 주입',
        'docker cp · exec cat',
        'docker cp 로컬파일 이름:/대상으로 전달합니다. 복사 후 exec로 본문을 대조하세요.',
        ...['단일 복사', '복사 확인', '두 사본 분리'].map((t, i) => [
          t +
            '|msg를 web의 /msg로 복사하세요.' +
            (i ? ' web 내부에서 읽어 확인하세요.' : '') +
            (i === 2 ? ' api의 /msg에는 next를 복사하세요.' : ''),
          [
            'docker cp msg web:/msg',
            ...(i ? ['docker exec web cat /msg'] : []),
            ...(i === 2 ? ['docker cp next api:/msg'] : []),
          ],
          i === 2
            ? ['docker cp msg web:/msg', 'docker exec web cat /msg', 'docker cp msg api:/msg']
            : i
              ? 'docker cp msg web:/msg'
              : 'docker cp next web:/msg',
          pass(
            box('web', (b) => b.files['/msg'] === 'hello\n'),
            i ? act('exec', 'web', 'hello') : () => true,
            i === 2 ? box('api', (b) => b.files['/msg'] === 'updated\n') : () => true,
          ),
          pair,
        ]),
      ),
      R(
        '복제와 원본',
        'docker cp · restart · rm',
        '컨테이너의 쓰기 계층은 재시작 후 남지만 새로 만들면 원본 이미지 상태에서 시작합니다.',
        [
          '재시작 유지|msg를 web:/msg에 넣은 뒤 web을 재시작하고 본문을 읽으세요.',
          ['docker cp msg web:/msg', 'docker restart web', 'docker exec web cat /msg'],
          ['docker cp msg web:/msg', 'docker exec web cat /msg'],
          pass(before('restart', 'web', 'exec', 'web'), act('exec', 'web', 'hello')),
          pair,
        ],
        [
          '컨테이너 간 전달|api의 버전 파일을 out/v를 경유해 web의 /revision에 복제하세요.',
          ['docker cp api:/app/version out/v', 'docker cp out/v web:/revision'],
          'docker cp api:/app/version out/v',
          pass(
            local('out/v', 'v1'),
            box('web', (b) => b.files['/revision'] === 'v1\n'),
          ),
          pair,
        ],
        [
          '백업과 재생성|api 버전을 out/v에 백업하고 api를 api:v2로 교체한 뒤 이전 버전을 /previous로 주입하세요.',
          [
            'docker cp api:/app/version out/v',
            'docker rm -f api',
            api.replace('v1', 'v2'),
            'docker cp out/v api:/previous',
          ],
          [
            'docker rm -f api',
            api.replace('v1', 'v2'),
            'docker cp api:/app/version out/v',
            'docker cp out/v api:/previous',
          ],
          pass(
            local('out/v', 'v1'),
            running('api', 'api:v2'),
            box('api', (b) => b.files['/previous'] === 'v1\n'),
          ),
          pair,
        ],
      ),
    ],
  ],

  [
    '중급',
    '볼륨과 바인드 마운트',
    '복사한 파일과 영구 저장 데이터를 구분한다',
    [
      R(
        '볼륨 수명',
        'docker volume create · ls · inspect · rm',
        '이름 있는 볼륨은 컨테이너와 별개입니다. volume inspect로 연결된 컨테이너를 확인합니다.',
        [
          '이름 있는 볼륨|store를 생성한 뒤 볼륨 목록에서 확인하세요.',
          ['docker volume create store', 'docker volume ls'],
          'docker volume create store',
          pass(vol, act('volume.ls', null, includes('store'))),
        ],
        [
          '연결 관계 확인|db:1을 db로 띄워 store를 /data에 연결하고 볼륨을 inspect로 확인하세요.',
          [data, 'docker volume inspect store'],
          data,
          pass(vol, act('volume.inspect', 'store', includes('db'))),
        ],
        [
          '데이터 남기기|store를 /data에 연결한 db를 실행한 뒤 컨테이너만 제거하고 store는 남기세요.',
          [data, 'docker rm -f db'],
          [data, 'docker rm -f db', 'docker volume rm store'],
          pass(vol, gone('db'), act('run', 'db')),
        ],
      ),
      R(
        '재생성 후 데이터',
        'docker run -v · exec sh -c',
        '-v store:/data로 연결한 뒤 docker exec db sh -c와 따옴표로 감싼 echo record > /data/key를 사용합니다.',
        [
          '볼륨에 기록|db:1을 db로 실행하고 store를 /data에 연결하여 key에 record 한 줄을 남기세요.',
          [data, write],
          ['docker run -d --name db db:1', write],
          stored,
        ],
        [
          '복원 검증|store에 기록한 record를 db 삭제 후 같은 이름과 마운트로 재생성해 읽으세요.',
          [data, write, 'docker rm -f db', data, read],
          [data, write, 'docker restart db', read],
          pass(stored, before('rm', 'db', 'run', 'db'), act('exec', 'db', 'record')),
        ],
        [
          '읽기 전용 공유|store에 record를 기록하고 다른 db:1 인스턴스 reader에 /data로 읽기 전용 연결해 key를 읽으세요.',
          [
            data,
            write,
            'docker run -d --name reader -v store:/data:ro db:1',
            'docker exec reader cat /data/key',
          ],
          [
            data,
            write,
            'docker run -d --name reader -v store:/data db:1',
            'docker exec reader cat /data/key',
          ],
          pass(
            stored,
            act('exec', 'reader', 'record'),
            box('reader', (b) => b.mounts[0]?.ro),
          ),
        ],
      ),
      R(
        '호스트 디렉터리 연결',
        'docker run -v · :ro · curl',
        '-v ./site:/usr/share/nginx/html:ro는 실습 폴더를 읽기 전용으로 공개합니다. nginx 기본 문서 루트에 연결합니다.',
        [
          '웹 문서 준비|web의 8080에서 ./site를 읽기 전용으로 서비스하고 / 본문을 확인하세요.',
          [bind, 'curl http://localhost:8080/'],
          [published, 'curl http://localhost:8080/'],
          pass(
            http('web', 'home'),
            box('web', (b) => b.mounts[0]?.ro),
          ),
        ],
        [
          '쓰기 결과 반영|./shared를 db의 /data로 연결하고 내부에서 key에 record를 써서 로컬에 반영하세요.',
          [data.replace('store', './shared'), write],
          [data, write],
          pass(
            local('shared/key', 'record'),
            box('db', (b) => b.mounts[0]?.bind),
          ),
        ],
        [
          '원본 보호 검증|web의 ./site 읽기 전용 연결에서 index.html 덮어쓰기가 거부됨을 확인하고 8080에서 기존 home 응답을 확인하세요.',
          [
            bind,
            "docker exec web sh -c 'echo bad > /usr/share/nginx/html/index.html'",
            'curl http://localhost:8080/',
          ],
          [bind, 'curl http://localhost:8080/'],
          pass(http('web', 'home'), act('error', null, includes('Read-only'))),
        ],
      ),
    ],
  ],
  [
    '중급',
    '네트워크와 이름 해석',
    '포트 공개와 내부 통신을 구별한다',
    [
      R(
        '네트워크 관리',
        'docker network create · inspect · rm',
        '이름 있는 bridge 네트워크를 만들고 컨테이너를 연결합니다. 기본 bridge는 이 실습에서 이름 해석을 제공하지 않습니다.',
        [
          '네트워크 만들기|team을 만들고 network ls로 확인하세요.',
          ['docker network create team', 'docker network ls'],
          'docker network create team',
          act('network.ls', null, includes('team')),
        ],
        [
          '서비스 연결|team을 만든 뒤 web을 추가 연결하고 network inspect로 확인하세요.',
          [
            'docker network create team',
            'docker network connect team web',
            'docker network inspect team',
          ],
          ['docker network create team', 'docker network inspect team'],
          pass(net('web', 'team'), act('network.inspect', 'team', includes('web'))),
          pair,
        ],
        [
          '연결 해제 후 제거|web과 api를 살려 두고 temp 네트워크만 지우세요.',
          ['docker network disconnect temp web', 'docker network rm temp'],
          'docker network rm temp',
          pass(running('web'), running('api'), (d) => !d.networks.includes('temp')),
          {
            state: { networks: ['bridge', 'temp'] },
            boxes: [
              ['web', 'nginx:1', { nets: ['bridge', 'temp'] }],
              ['api', 'api:v1'],
            ],
            keep: ['api'],
          },
        ],
      ),
      R(
        '이름으로 조회',
        '--network · getent hosts',
        '같은 사용자 정의 네트워크에서 docker exec 출발지 getent hosts 대상이 대상 이름을 해석합니다.',
        ...['공유망 연결', '기존 연결 유지', '불필요한 연결 해제'].map((t, i) => [
          t +
            '|team에서 web이 api를 이름으로 조회하게 하고 web에서 getent로 확인하세요.' +
            ['', ' web의 bridge도 유지하세요.', ' web은 bridge에서 분리하세요.'][i],
          [
            ...(i === 0 ? ['docker network create team', 'docker network connect team api'] : []),
            'docker network connect team web',
            ...(i === 2 ? ['docker network disconnect bridge web'] : []),
            'docker exec web getent hosts api',
          ],
          i === 2
            ? ['docker network connect team web', 'docker exec web getent hosts api']
            : ['docker exec web getent hosts api'],
          pass(
            act('exec', 'web', 'api'),
            net('web', 'team'),
            box('web', (b) => (i === 2 ? !b.nets.includes('bridge') : b.nets.includes('bridge'))),
          ),
          i
            ? {
                state: { networks: ['bridge', 'team'] },
                boxes: ['web', ['api', 'api:v1', { nets: ['team'] }]],
              }
            : pair,
        ]),
      ),
      R(
        '컨테이너 사이 요청',
        'docker exec curl · network connect',
        '다른 컨테이너에서 요청할 때는 서비스 이름과 내부 포트를 사용합니다. web과 api는 team 망에 있습니다.',
        ...['내부 API 요청', '호스트와 내부 비교', '외부 노출 줄이기'].map((t, i) => [
          t +
            '|web에서 api의 /health를 curl로 확인하세요.' +
            [
              '',
              ' 호스트 8080에서도 확인하세요.',
              ' 최종 api는 api:v1으로 유지하고 호스트 포트를 제거하세요.',
            ][i],
          [
            ...(i === 2 ? ['docker rm -f api', api.replace('api:v1', '--network team api:v1')] : []),
            ...(i === 1 ? [curl] : []),
            'docker exec web curl http://api:8000/health',
          ],
          i === 2
            ? 'docker exec web curl http://api:8000/health'
            : 'docker exec web curl http://api:8080/health',
          pass(
            act('exec', 'web', 'v1 OK'),
            i === 1 ? http('api', 'v1 OK') : box('api', (b) => !b.ports.length),
          ),
          {
            state: { networks: ['bridge', 'team'] },
            boxes: [
              ['web', 'nginx:1', { nets: ['team'] }],
              ['api', 'api:v1', { nets: ['team'], ports: i ? ['8080:8000'] : [] }],
            ],
            keep: ['web'],
          },
        ]),
      ),
    ],
  ],
  [
    '중급',
    'Dockerfile 작성',
    '텍스트를 편집하고 빌드 입력을 확인한다',
    [
      R(
        '빌드 정의',
        'Dockerfile · FROM · docker build -t',
        'Dockerfile의 FROM은 기반 이미지입니다. docker build -t demo:1 . 에서 마지막 점은 현재 폴더입니다.',
        ['기본 빌드|기존 Dockerfile로 demo:1을 빌드하세요.', build, 'docker images', appImage],
        [
          '기반 이미지 수정|없는 기반 missing:1을 alpine:3으로 고쳐 demo:1을 빌드하세요.',
          ['sed -i s/missing:1/alpine:3/ Dockerfile', build],
          build,
          img('demo:1', (im) => im.history.includes('FROM alpine:3')),
          {
            recipe: 'FROM missing:1\nCMD ["echo","hello"]\n',
            intro: '현재 기반 이미지가 레지스트리에 없습니다.',
          },
        ],
        [
          '직접 작성|빈 Dockerfile에 alpine:3 기반과 ready 출력 기본 명령을 작성하고 demo:1로 빌드해 실행하세요.',
          [edit('FROM alpine:3\nCMD ["echo","ready"]'), build, run],
          [edit('FROM alpine:3'), build, run],
          pass(
            img('demo:1', (im) => im.cmd.join(' ') === 'echo ready'),
            act('run', null, 'ready'),
          ),
          { recipe: '', intro: '기본 명령 형식은 CMD ["echo","문자열"]입니다.' },
        ],
      ),
      R(
        '파일 포함',
        'COPY · docker build · docker run',
        'COPY 원본 대상은 빌드 시점의 파일을 이미지에 포함합니다. 기본 파일은 msg와 next입니다.',
        [
          '빌드 시점 본문|demo:1을 빌드한 후 /app/msg를 출력하는 기본 명령을 실행하세요.',
          [build, run],
          build,
          pass(appImage, act('run', null, 'hello')),
        ],
        [
          '복사 원본 교체|COPY의 원본만 next로 바꿔 demo:1에서 updated를 출력하세요.',
          ["sed -i 's/COPY msg/COPY next/' Dockerfile", build, run],
          [build, run],
          pass(
            img('demo:1', (i) => i.files['/app/msg'] === 'updated\n'),
            act('run', null, 'updated'),
          ),
        ],
        [
          '두 파일 포함|alpine:3 기반 demo:1에 msg를 /msg, next를 /next로 포함하고 기본 명령으로 /msg를 읽으세요.',
          [edit(recipe + '\nCOPY next /next'), build, run],
          [edit(recipe), build, run],
          pass(
            img('demo:1', (i) => i.files['/msg'] === 'hello\n' && i.files['/next'] === 'updated\n'),
            act('run', null, 'hello'),
          ),
        ],
      ),
      R(
        '빌드 컨텍스트',
        'docker build -f · .dockerignore',
        '-f는 사용할 정의 파일을 지정합니다. .dockerignore의 실습 패턴은 파일명 한 줄입니다.',
        [
          '다른 빌드 파일|Altfile로 demo:1을 빌드하고 기본 출력 alternate를 확인하세요.',
          ['docker build -f Altfile -t demo:1 .', run],
          [build, run],
          pass(
            img('demo:1', (im) => im.cmd[1] === 'alternate'),
            act('run', null, 'alternate'),
          ),
          { files: { Altfile: 'FROM alpine:3\nCMD ["echo","alternate"]\n' } },
        ],
        [
          '제외 규칙|secret.txt를 .dockerignore에 추가하고 demo:1을 빌드하세요.',
          ['echo secret.txt > .dockerignore', build],
          build,
          pass(local('.dockerignore', 'secret.txt'), appImage),
        ],
        [
          '잘못된 제외 복구|secret.txt 제외는 유지하고 msg가 빌드에 들어가게 수정한 뒤 실행하세요.',
          ["sed -i '/^msg$/d' .dockerignore", build, run],
          ['rm .dockerignore', build, run],
          pass(local('.dockerignore', 'secret.txt'), act('run', null, 'hello')),
          { files: { '.dockerignore': 'secret.txt\nmsg\n' }, intro: '필수 본문까지 제외되어 있습니다.' },
        ],
      ),
    ],
  ],
  [
    '중급',
    '빌드 캐시와 태그',
    'COPY와 이미지 버전의 역할을 구별한다',
    [
      R(
        '레이어 재사용',
        'docker build · --no-cache',
        '직전 레이어와 입력이 같으면 CACHED가 나타납니다. --no-cache는 모든 지시를 다시 처리합니다.',
        ...['캐시 재사용', '전체 재빌드', '부분 무효화'].map((t, i) => [
          t +
            '|같은 정의로 demo:1을 두 번 빌드하세요. ' +
            [
              '두 번째는 전체 캐시를 사용하세요.',
              '두 번째만 캐시를 끄세요.',
              '중간에 msg를 updated로 바꾸고 두 번째 빌드에서 COPY부터 다시 실행하세요.',
            ][i],
          [
            build,
            ...(i === 2 ? ['cp next msg'] : []),
            i === 1 ? build.replace('build', 'build --no-cache') : build,
          ],
          i === 0 ? build : [build, build],
          (d, e) => {
            const x = e.filter((r) => r.op === 'build' && r.target === 'demo:1')
            return (
              x.length >= 2 &&
              [4, 0, 2][i] === x.at(-1).result.split('CACHED').length - 1 &&
              (i !== 2 || d.images['demo:1'].files['/app/msg'] === 'updated\n')
            )
          },
        ]),
      ),
      R(
        '빌드 이력',
        'docker history · image inspect',
        'history는 최종 레이어부터 지시를 보여 줍니다. inspect에서는 실행 시 설정을 대조합니다.',
        ...['빌드 이력 조회', '기본 작업 위치', '이력 파일 보관'].map((t, i) => [
          t +
            '|demo:1을 빌드하고 ' +
            [
              'history로 레이어를 확인하세요.',
              'inspect로 Config.WorkingDir 값만 출력하세요.',
              'history의 COPY 행만 local의 out/layer에 저장하세요.',
            ][i],
          [
            build,
            [
              'docker history demo:1',
              inspect('Config.WorkingDir', 'demo:1'),
              'docker history demo:1 | grep COPY > out/layer',
            ][i],
          ],
          i === 2 ? [build, 'docker history demo:1 > out/layer'] : build,
          i === 1
            ? act('inspect', 'demo:1', '/app')
            : pass(
                act('history', 'demo:1', includes('COPY')),
                i === 2 ? local('out/layer', 'COPY msg /app/msg') : () => true,
              ),
        ]),
      ),
      R(
        '버전 보존',
        'docker tag · docker build -t',
        '같은 태그로 다시 빌드하기 전에 기존 이미지에 별도 태그를 붙여 두면 이전 파일도 확인할 수 있습니다.',
        ...['백업 태그', '새 버전 병행', '동일 태그 갱신'].map((t, i) => [
          t +
            '|기본 demo:1을 빌드하고 ' +
            [
              '동일 이미지에 demo:stable을 붙이세요.',
              'msg를 next 내용으로 교체한 뒤 demo:2로 빌드하세요. 기존 demo:1은 유지하세요.',
              '기존 이미지를 demo:stable로 보존하고 msg를 next로 교체해 demo:1만 갱신하세요.',
            ][i],
          [
            build,
            ...(i !== 1 ? ['docker tag demo:1 demo:stable'] : []),
            ...(i ? ['cp next msg', i === 1 ? build.replace(':1', ':2') : build] : []),
          ],
          i === 0 ? build : [build, 'cp next msg', build],
          pass(
            img(i === 1 ? 'demo:1' : 'demo:stable', (im) => im.files['/app/msg'] === 'hello\n'),
            img(
              i === 1 ? 'demo:2' : 'demo:1',
              (im) => im.files['/app/msg'] === (i ? 'updated\n' : 'hello\n'),
            ),
          ),
        ]),
      ),
    ],
  ],
  [
    '중급',
    '기본 실행 명령과 작업 위치',
    '빌드 설정과 실행 옵션을 조합한다',
    [
      ...[
        [
          '작업 위치',
          'WORKDIR · docker run -w',
          'WORKDIR는 기본 위치이고 -w는 해당 실행에서만 위치를 바꿉니다.',
          'FROM alpine:3\nWORKDIR /srv\nCMD ["pwd"]',
          '/srv',
          '-w /tmp ',
          '/tmp',
          'WORKDIR /app',
          '/app',
        ],
        [
          '기본 명령',
          'CMD · docker run',
          '이미지 뒤에 다른 명령을 지정하면 CMD가 교체됩니다.',
          'FROM alpine:3\nCMD ["echo","default"]',
          'default',
          'echo custom',
          'custom',
          'CMD ["echo","updated"]',
          'updated',
        ],
        [
          '실행 진입점',
          'ENTRYPOINT · --entrypoint',
          'ENTRYPOINT는 고정 실행부, CMD는 기본 인자입니다. 실행 시 인자는 CMD를 대체합니다.',
          'FROM alpine:3\nENTRYPOINT ["echo"]\nCMD ["first"]',
          'first',
          'second',
          'second',
          'CMD ["final"]',
          'final',
        ],
      ].map(([t, f, h, recipe, def, opt, val, change, after], i) =>
        R(
          t,
          f,
          h,
          ...['기본 동작', '한 번만 변경', '정의 갱신'].map((label, j) => {
            const override = i === 0 ? run.replace('demo:1', opt + 'demo:1') : run + ' ' + opt
            return [
              t +
                ' · ' +
                label +
                '|제공된 Dockerfile을 demo:1로 빌드하세요. ' +
                [
                  '기본 명령을 실행해 ' + def + ' 출력을 확인하세요.',
                  '기본 정의를 보존한 채 실행 인자를 바꿔 ' + val + ' 출력을 확인하세요.',
                  '끝에 ' + change + '을 추가해 새 기본 출력 ' + after + '을 확인하세요.',
                ][j],
              [
                ...(j === 2 ? ["echo '" + change + "' >> Dockerfile"] : []),
                build,
                j === 1 ? override : run,
              ],
              j ? [build, run] : build,
              pass(
                img('demo:1', (im) =>
                  j === 2 ? im.history.includes(change) : im.history.join('\n') === recipe,
                ),
                act('run', null, (v, e) => v === [def, val, after][j] && e.ref === 'demo:1'),
              ),
              { recipe: recipe + '\n', intro: 'cat Dockerfile로 기존 설정을 먼저 읽을 수 있습니다.' },
            ]
          }),
        ),
      ),
    ],
  ],

  [
    '중급',
    'Compose로 서비스 관리',
    '하나의 이미지에서 여러 서비스로 범위를 넓힌다',
    [
      R(
        '구성 검사',
        'docker compose config · --services',
        'Compose 파일을 검사하고 서비스 이름만 분리하면 자동 점검에도 재사용할 수 있습니다.',
        [
          '구성 읽기|compose.yaml을 Compose로 검증해 서비스 설정 전체를 표시하세요.',
          cfg,
          'cat compose.yaml',
          act('compose.config', null, includes('image: db:1')),
        ],
        [
          '목록 추출|Compose로 서비스 이름만 줄 단위로 표시하세요.',
          cfg + ' --services',
          cfg,
          act('compose.config', null, 'db\ncache\napi'),
        ],
        [
          '대상 선별|Compose 서비스 이름 중 a로 시작하는 이름만 out/services에 남기세요.',
          cfg + ' --services | grep ^a > out/services',
          cfg + ' --services > out/services',
          pass(act('compose.config'), local('out/services', 'api')),
        ],
      ),
      R(
        '의존 서비스',
        'docker compose up -d · --no-deps · ps',
        'up은 요청한 서비스의 의존성도 시작합니다. 격리된 점검은 --no-deps를 사용하세요.',
        [
          'DB만 기동|Compose에서 db만 띄우고 ps로 확인하세요.',
          [dbup, ps],
          [up, ps],
          pass(comp, running('db'), gone('cache'), gone('api'), act('compose.ps', null, 'db running')),
        ],
        [
          '의존성 포함|api를 띄우면서 필요한 서비스까지 실행하고 Compose의 상태 목록을 확인하세요.',
          [apiup, ps],
          [up + ' --no-deps api', ps],
          pass(all, act('compose.ps', null, includes('db running'))),
        ],
        [
          '단독 점검|Compose에서 의존성 없이 api만 띄우고 DB_HOST 설정을 조회하세요.',
          [up + ' --no-deps api', 'docker compose exec api printenv DB_HOST'],
          apiup,
          pass(comp, running('api'), gone('db'), gone('cache'), act('exec', 'api', 'db')),
        ],
      ),
      R(
        '종료와 정리',
        'compose stop · restart · down · -v',
        'stop은 컨테이너를 남기고 down은 프로젝트 컨테이너와 네트워크를 제거합니다. -v는 데이터까지 제거합니다.',
        [
          '일시 정지|Compose 전체를 띄운 뒤 cache만 중지하세요.',
          [up, 'docker compose stop cache'],
          [up, down],
          pass(comp, stopped('cache'), running('db'), running('api')),
        ],
        [
          '재시작|전체 기동 후 Compose api만 재시작하고 상태를 확인하세요.',
          [up, 'docker compose restart api', ps],
          [up, 'docker compose restart db', ps],
          pass(
            all,
            box('api', (b) => b.restarts === 1),
            box('db', (b) => !b.restarts),
            act('compose.ps'),
          ),
        ],
        [
          '정리 범위|전체 기동 후 store는 남기고 Compose 컨테이너와 프로젝트 네트워크를 모두 정리하세요.',
          [up, down],
          [up, down + ' -v'],
          pass(
            comp,
            act('compose.down'),
            vol,
            gone('db'),
            gone('api'),
            gone('cache'),
            (d) => !d.networks.includes('lab_default'),
          ),
        ],
      ),
    ],
  ],
  [
    '중급',
    'API와 DB, 캐시 연동',
    '서비스 이름과 공개 포트를 구분한다',
    [
      R(
        '서비스 발견',
        'compose exec · getent hosts · printenv',
        '서비스 이름은 같은 프로젝트 네트워크 안에서 사용합니다. 포트 공개는 호스트에서 접근할 때 필요합니다.',
        ...['DB 이름 해석', '캐시 설정 확인', '연결 증거'].map((t, i) => [
          t +
            '|전체 기동 후 api 안에서 ' +
            [
              'db의 이름을 해석하세요.',
              'CACHE_HOST의 값을 확인하고 그 이름을 해석하세요.',
              'db와 cache 이름을 각각 해석하고 호스트 8080의 응답을 확인하세요.',
            ][i],
          [
            up,
            ...(i === 1 ? ['docker compose exec api printenv CACHE_HOST'] : []),
            ...(i !== 1 ? ['docker compose exec api getent hosts db'] : []),
            ...(i ? ['docker compose exec api getent hosts cache'] : []),
            ...(i === 2 ? [curl] : []),
          ],
          up,
          pass(
            all,
            i === 1
              ? act('exec', 'api', (v, x) => x.command === 'printenv' && v === 'cache')
              : act('exec', 'api', includes('db')),
            i ? act('exec', 'api', (v, x) => x.command === 'getent' && v === 'cache') : () => true,
            i === 2 ? http('api', 'v1 OK') : () => true,
          ),
        ]),
      ),
      R(
        '설정 오류 수정',
        'compose.yaml · up -d · curl',
        '호스트 이름이나 공개 포트가 어긋나면 설정 파일을 수정하고 적용한 뒤 클라이언트 관점에서 확인하세요.',
        ...['DB 주소 복구', '캐시 주소 복구', '포트 충돌 해소'].map((t, i) => {
          const src = stack,
            a = ['DB_HOST: db', 'CACHE_HOST: cache', '8080:8000'][i],
            b = ['DB_HOST: dbx', 'CACHE_HOST: localhost', '8081:8000'][i]
          return [
            t +
              '|compose.yaml에서 ' +
              [a + '로 복구하고', a + '로 복구하고', '기존 서비스를 유지하며 8081을 공개하고'][i] +
              ' 전체 기동 후 API 응답까지 확인하세요.',
            [
              "sed -i 's/" + (i === 2 ? a : b) + '/' + (i === 2 ? b : a) + "/' compose.yaml",
              up,
              i === 2 ? probe : curl,
            ],
            [up, curl],
            pass(
              ready,
              env('DB_HOST', 'db'),
              env('CACHE_HOST', 'cache'),
              port('api', (i === 2 ? '8081' : '8080') + ':8000'),
            ),
            { yaml: i === 2 ? src : src.replace(a, b), ...(i === 2 ? occupied : {}) },
          ]
        }),
      ),
      R(
        '수명과 데이터',
        'compose down · up --force-recreate · exec',
        '컨테이너를 교체한 뒤에도 같은 볼륨을 다시 연결해 실제 파일을 읽어야 보존을 검증할 수 있습니다.',
        ...['다시 연결', '강제 재생성', '전체 재기동'].map((t, i) => [
          t +
            '|Compose ' +
            (i ? '전체' : 'db') +
            '를 띄워 db의 /data/key에 record 한 줄을 쓰세요. ' +
            [
              '프로젝트 종료 후 db만 다시 올려 그 값을 읽으세요.',
              'db를 강제 재생성한 뒤 값을 읽고 API까지 확인하세요.',
              '프로젝트를 완전히 내린 뒤 전체를 다시 띄워 값을 읽고 API까지 확인하세요.',
            ][i],
          [
            i ? up : dbup,
            write,
            ...(i === 1 ? [up + ' --force-recreate db'] : [down, i ? up : dbup]),
            read,
            ...(i ? [curl] : []),
          ],
          [up, write, read],
          pass(
            stored,
            act('exec', 'db', 'record'),
            (d, e) => e.filter((x) => x.op === 'run' && x.target === 'db').length >= 2,
            i === 1 ? (d) => !!d.boxes.db : act('compose.down'),
            i ? ready : gone('api'),
          ),
        ]),
      ),
    ],
  ],
  [
    '중급',
    '레지스트리와 이미지 버전',
    '로컬 태그와 원격 보관본의 차이를 익힌다',
    [
      R(
        '태그 붙이기',
        'docker tag · image tag',
        '태그는 동일한 이미지 내용을 가리킬 수 있습니다. 이동한 태그와 고정한 태그를 구분하세요.',
        [
          '보존 태그|api:v1을 유지하고 lab/api:1 태그도 붙이세요.',
          tag1,
          'docker tag api:v1 api:1',
          pass(
            img('api:v1'),
            img('lab/api:1', (im) => im.id === 'api1'),
          ),
        ],
        [
          '두 버전 준비|lab/api:1과 lab/api:2가 각각 api:v1, api:v2를 가리키게 하세요.',
          [tag1, pull2, tag2],
          [tag1, 'docker tag api:v1 lab/api:2'],
          pass(
            img('lab/api:1', (im) => im.id === 'api1'),
            img('lab/api:2', (im) => im.id === 'api2'),
          ),
        ],
        [
          '별칭 이동|v1을 lab/api:1에 보존하고 lab/api:stable을 v1에서 v2로 옮기세요.',
          [tag1, 'docker tag api:v1 lab/api:stable', pull2, 'docker tag api:v2 lab/api:stable'],
          [tag1, pull2, 'docker tag api:v2 lab/api:stable'],
          pass(
            img('lab/api:1'),
            img('lab/api:stable', (im) => im.id === 'api2'),
            (d, e) =>
              e
                .filter((x) => x.op === 'tag' && x.alias === 'lab/api:stable')
                .map((x) => x.id)
                .join() === 'api1,api2',
          ),
        ],
      ),
      R(
        '가상 저장소',
        'docker push · pull · rmi',
        'push는 lab/ 저장소에 내용을 남깁니다. 로컬 태그를 지운 다음 다시 받을 수 있습니다.',
        ...['업로드', '로컬 정리', '다운로드 재검증'].map((t, i) => [
          t +
            '|api:v1을 lab/api:1로 올리세요. ' +
            [
              '로컬 태그도 남기세요.',
              '올린 뒤 lab/api:1 로컬 태그만 제거하세요.',
              '로컬 lab/api:1을 지운 뒤 다시 받아 api 이름으로 실행해 /health를 8080에서 확인하세요.',
            ][i],
          [
            tag1,
            push1,
            ...(i ? ['docker rmi lab/api:1'] : []),
            ...(i === 2 ? [restore, publishAPI.replace('api:v1', 'lab/api:1'), curl] : []),
          ],
          i ? [tag1, push1] : tag1,
          pass(
            reg(1, 'api1'),
            img('api:v1'),
            i === 1 ? (d) => !d.images['lab/api:1'] : img('lab/api:1'),
            i === 2
              ? pass(
                  before('rmi', 'lab/api:1', 'pull', 'lab/api:1'),
                  running('api', 'lab/api:1'),
                  http('api', 'v1 OK'),
                )
              : () => true,
          ),
        ]),
      ),
      R(
        '배포 후보 검증',
        'docker push · inspect · run',
        '버전이 명시된 이미지를 올리고 실행 중인 이미지와 HTTP 응답을 함께 확인합니다.',
        ...['새 후보 보관', '병행 보관', '새 후보 실행'].map((t, i) => [
          t +
            '|api:v2를 lab/api:2로 올리세요. ' +
            [
              '올린 로컬 이미지의 Id를 조회하세요.',
              'v1도 lab/api:1로 올리고 두 태그의 로컬 사본을 유지하세요.',
              '올린 태그로 api를 실행하고 8080 응답과 컨테이너의 Config.Image를 확인하세요.',
            ][i],
          [
            pull2,
            tag2,
            push2,
            ...[
              [inspect('Id', 'lab/api:2')],
              [tag1, push1],
              [release.replace('api:v2', 'lab/api:2'), curl, inspect('Config.Image', 'api')],
            ][i],
          ],
          [pull2, tag2, push2],
          pass(
            reg(2, 'api2'),
            [
              act('inspect', 'lab/api:2', 'api2'),
              pass(reg(1, 'api1'), img('lab/api:1'), img('lab/api:2')),
              pass(running('api', 'lab/api:2'), act('inspect', 'api', 'lab/api:2'), http('api', 'v2 OK')),
            ][i],
          ),
        ]),
      ),
    ],
  ],

  [
    '고급',
    '다단계 빌드와 산출물',
    '여러 FROM과 COPY의 경계를 추적한다',
    [
      R(
        '빌드 단계 선택',
        'FROM AS · --target · COPY --from',
        '--target은 중간 단계에서 멈추고 최종 빌드는 실행에 필요한 파일만 가져옵니다.',
        ...['중간 단계', '최종 단계', '두 단계 비교'].map((t, i) => [
          t +
            '|제공된 Dockerfile에서 ' +
            [
              'make 단계만 tools:1로 빌드하고 /bin/compiler를 읽으세요.',
              '최종 demo:1을 빌드하고 컴파일러를 제외한 채 hello를 출력하세요.',
              'make 단계를 tools:1로, 최종을 demo:1로 빌드해 각각 /out을 실행 중 읽으세요.',
            ][i],
          [
            ...(i !== 1
              ? [
                  'docker build --target make -t tools:1 .',
                  'docker run --rm tools:1 cat ' + (i ? '/out' : '/bin/compiler'),
                ]
              : []),
            ...(i ? [build, run] : []),
          ],
          build,
          pass(
            i !== 1
              ? act('run', null, (v, e) => e.ref === 'tools:1' && v === (i ? 'hello' : 'tools'))
              : () => true,
            i
              ? pass(
                  act('run', null, (v, e) => e.ref === 'demo:1' && v === 'hello'),
                  img('demo:1', (im) => !im.files['/bin/compiler']),
                )
              : (d) => !d.images['demo:1'],
          ),
          { recipe: multi },
        ]),
      ),
      R(
        '단계 간 복사',
        'COPY --from=make · RUN cp',
        '단계 별칭, 원본 위치, 최종 위치를 점검하세요. 각 단계의 파일시스템은 독립적입니다.',
        ...['별칭 복구', '원본 복구', '최종 경로 복구'].map((t, i) => {
          const bad = ['from=wrong', 'make /missing', '/output'][i],
            fix = ['from=make', 'make /out', '/out'][i]
          return [
            t +
              '|Dockerfile의 잘못된 ' +
              bad +
              '를 ' +
              fix +
              '으로 바로잡아 demo:1을 빌드하고 hello를 확인하세요.',
            ["sed -i 's#" + bad + '#' + fix + "#' Dockerfile", build, run],
            [build, run],
            pass(
              img('demo:1', (im) => im.files['/out'] === 'hello\n' && !im.files['/src']),
              act('run', null, 'hello'),
            ),
            { recipe: i === 2 ? multi.replace('/out /out', '/out /output') : multi.replace(fix, bad) },
          ]
        }),
      ),
      R(
        '최종 이미지 최소화',
        'FROM alpine:3 · COPY --from · docker history',
        '빌드 도구와 중간 소스는 제외하고 필요한 결과물만 다음 단계로 전달합니다.',
        ...['기반 교체', '산출물만 전달', '신규 산출물 검증'].map((t, i) => {
          const raw = i
            ? multi.split('FROM alpine:3')[0]
            : multi.replace('FROM alpine:3', 'FROM builder:1')
          return [
            t +
              '|' +
              (i
                ? '기존 make 뒤에 alpine:3 단계를 추가해 make의 /out만 /out으로 복사하고 기본 cat 명령으로 출력하세요.'
                : '최종 기반만 alpine:3으로 바꾸세요.') +
              (i === 2 ? ' msg를 next로 교체하고 빌드 뒤 history도 확인하세요.' : '') +
              ' demo:1을 빌드하고 기본 출력을 확인하세요.',
            [
              ...(i === 2 ? ['cp next msg'] : []),
              ...(i ? [edit(multi.trim())] : ["sed -i 's/^FROM builder:1$/FROM alpine:3/' Dockerfile"]),
              build,
              run,
              ...(i === 2 ? ['docker history demo:1'] : []),
            ],
            [build, run],
            pass(
              img(
                'demo:1',
                (im) =>
                  !!im.files['/out'] &&
                  !im.files['/src'] &&
                  !im.files['/bin/compiler'] &&
                  im.history.some((x) => x.includes('--from=make')),
              ),
              act('run', null, i === 2 ? 'updated' : 'hello'),
              i === 2 ? act('history', 'demo:1') : () => true,
            ),
            { recipe: raw },
          ]
        }),
      ),
    ],
  ],
  [
    '고급',
    '상태 검사와 서비스 준비',
    '실행 중인 프로세스와 준비된 서비스를 구별한다',
    [
      R(
        '상태 관찰',
        '--health-cmd · inspect -f',
        '실습기는 검사를 한 번 즉시 수행합니다. true와 false는 결과를 고정하고 test -f는 이미지 파일을 확인합니다.',
        ...['성공 검사', '실패 검사', '파일 기반 검사'].map((t, i) => [
          t +
            '|api:v1을 api로 8080에 공개하고 ' +
            ['true', 'false', 'test -f /app/version'][i] +
            '로 검사하세요. State.Health.Status만 출력하세요.' +
            (i === 2 ? ' 이후 /health도 조회하세요.' : ''),
          [
            [healthy, sick, healthy.replace('true', "'test -f /app/version'")][i],
            health,
            ...(i === 2 ? [curl] : []),
          ],
          [publishAPI, health],
          pass(
            port('api', '8080:8000'),
            status(i === 1 ? 'unhealthy' : 'healthy'),
            act('inspect', 'api', i === 1 ? 'unhealthy' : 'healthy'),
            box('api', (b) => b.check === ['true', 'false', 'test -f /app/version'][i]),
            i === 2 ? http('api', 'v1 OK') : () => true,
          ),
        ]),
      ),
      R(
        '상태 복구',
        'docker inspect · rm · run --health-cmd',
        '실행 중인 컨테이너의 검사 설정을 바꾸려면 올바른 설정으로 새 컨테이너를 생성합니다.',
        ...['오판 복구', '검사 경로 복구', '근거 남기기'].map((t, i) => [
          t +
            '|api를 8080에서 ' +
            (i ? 'test -f /missing' : 'false') +
            ' 검사로 띄워 실패 상태를 조회하세요. ' +
            (i === 2 ? '상태 단어를 out/before에 저장하고 ' : '') +
            (i ? 'test -f /app/version' : 'true') +
            ' 검사로 교체해 API 응답을 확인하세요.',
          [
            i ? sick.replace('false', "'test -f /missing'") : sick,
            health + (i === 2 ? ' > out/before' : ''),
            del,
            i ? healthy.replace('true', "'test -f /app/version'") : healthy,
            curl,
          ],
          [healthy, curl],
          pass(
            act('inspect', 'api', 'unhealthy'),
            status('healthy'),
            http('api', 'v1 OK'),
            box('api', (b) => b.check === (i ? 'test -f /app/version' : 'true')),
            i === 2 ? local('out/before', 'unhealthy') : () => true,
          ),
        ]),
      ),
      R(
        '의존성 대기',
        'depends_on · service_healthy · healthcheck',
        'service_healthy 조건이 있을 때는 DB 검사 성공 뒤에 API가 기동합니다. 실패 원인을 수정한 뒤 다시 적용합니다.',
        [
          '준비 후 기동|제공된 Compose로 db의 healthy 상태를 확인하고 api에 8080 요청을 보내세요.',
          [up, inspect('State.Health.Status', 'db'), curl],
          up,
          pass(comp, act('inspect', 'db', 'healthy'), http('api', 'v1 OK')),
          { yaml: depends },
        ],
        [
          '기동 차단 확인|전체를 올리며 의존성 실패를 확인한 뒤 db의 State.Health.Status만 출력하세요. api는 올라오면 안 됩니다.',
          [up, inspect('State.Health.Status', 'db')],
          dbup,
          pass(
            act('error', null, includes('not healthy')),
            act('inspect', 'db', 'unhealthy'),
            gone('api'),
          ),
          badDep,
        ],
        [
          '검사 수정 후 기동|실패하는 DB의 고정 검사를 true로 수정하고 service_healthy를 유지해 api까지 기동한 뒤 8080을 확인하세요.',
          ['sed -i s/false/true/ compose.yaml', up, curl],
          [up, curl],
          pass(
            comp,
            box('db', (b) => b.health === 'healthy'),
            http('api', 'v1 OK'),
            (d, e, s) => file(s, 'compose.yaml').includes('service_healthy'),
          ),
          badDep,
        ],
      ),
    ],
  ],

  [
    '고급',
    '장애 진단과 데이터 복원',
    '로그와 상태를 대조한 뒤 복구한다',
    [
      R(
        '실패한 배포',
        'docker ps -a · logs · inspect · rm',
        '종료된 컨테이너도 로그와 설정을 남깁니다. 실패 증거를 확보한 뒤 정상 버전으로 교체하세요.',
        ...['실패 로그 조사', '오류 보관', '정상 버전 복원'].map((t, i) => [
          t +
            '|종료된 api의 로그를 확인하고 ' +
            [
              '상태 단어 exited만 inspect로 조회하세요.',
              'ERROR 행만 out/error에 보관하세요.',
              'ERROR 행만 out/error에 남긴 뒤 api를 v1으로 교체하고 8080 응답을 확인하세요.',
            ][i],
          [
            checkLog + (i ? ' | grep ERROR > out/error' : ''),
            ...(i === 0 ? [inspect('State.Status', 'api')] : i === 2 ? back : []),
          ],
          checkLog,
          pass(
            act('logs', 'api', includes('ERROR')),
            i ? local('out/error', 'ERROR invalid configuration') : act('inspect', 'api', 'exited'),
            i === 2 ? pass(running('api', 'api:v1'), http('api', 'v1 OK')) : stopped('api'),
          ),
          failed,
        ]),
      ),
      R(
        '데이터 접근 복원',
        'volume inspect · run -v · exec cat',
        '기존 볼륨 이름과 마운트 경로를 확인하세요. 새 볼륨에 같은 빈 디렉터리를 만들어도 이전 값은 나타나지 않습니다.',
        ...['기존 볼륨 확인', '잘못된 마운트 복구', '복구본 추출'].map((t, i) => [
          t +
            '|store 볼륨을 inspect로 확인하고 ' +
            [
              'db:1을 db로 올려 store를 /data에 연결하고 key를 읽으세요.',
              '잘못 연결한 db를 같은 이름의 db:1로 교체한 뒤 /data/key에서 원래 값을 읽으세요.',
              '읽기 전용으로 db:1의 /data에 연결한 뒤 db에서 key를 out/rescued로 복사하세요.',
            ][i],
          [
            'docker volume inspect store',
            ...(i === 1 ? ['docker rm -f db'] : []),
            i === 2 ? data.replace(':/data', ':/data:ro') : data,
            i === 2 ? 'docker cp db:/data/key out/rescued' : read,
          ],
          ['docker volume inspect store', 'docker volume ls'],
          pass(
            act('volume.inspect', 'store'),
            stored,
            box('db', (b) =>
              b.mounts.some((x) => x.src === 'store' && x.dest === '/data' && (i !== 2 || x.ro)),
            ),
            i === 2 ? local('out/rescued', 'record') : act('exec', 'db', 'record'),
          ),
          {
            state: { volumes: { store: { '/key': 'record\n' }, empty: {} } },
            boxes: i === 1 ? [['db', 'db:1', { mounts: [{ src: 'empty', dest: '/data' }] }]] : [],
          },
        ]),
      ),
      R(
        '서비스 연결 복구',
        'compose stop · up -d · curl',
        'API 로그만으로 원인이 보이지 않으면 의존 서비스의 상태를 확인한 뒤 중지된 대상만 복원합니다.',
        ...['DB 중단', '캐시 중단', '동시 중단'].map((t, i) => {
          const names = [['db'], ['cache'], ['db', 'cache']][i]
          return [
            t +
              '|전체 기동 후 ' +
              names.join(', ') +
              '를 중지해 8080 요청 실패를 확인하세요. Compose ps로 조사하고 중지 서비스를 복구해 응답을 확인하세요.',
            [
              up,
              ...names.map((n) => 'docker compose stop ' + n),
              curl,
              ps,
              up + ' ' + names.join(' '),
              curl,
            ],
            [up, curl],
            pass(
              ready,
              act('error', null, includes('resolution failed')),
              act('compose.ps', null, (v) => names.every((n) => v.includes(n + ' exited'))),
              before('compose.ps', 'project', 'http', 'api'),
            ),
          ]
        }),
      ),
    ],
  ],
  [
    '고급',
    '배포 전환과 롤백',
    '진단과 보존 조건을 배포 절차에 적용한다',
    [
      R(
        '버전 전환',
        'docker run -p · curl · inspect',
        '기존 응답을 기록하고 새 이미지를 같은 서비스 주소에서 검증합니다. 기존 db는 유지합니다.',
        ...['직접 전환', '사전 확인', '전후 증거'].map((t, i) => [
          t +
            '|api를 v1에서 v2로 교체하고 8080에서 결과를 확인하세요. ' +
            [
              '교체 뒤 Config.Image만 조회하세요.',
              '교체 전에 기존 응답도 확인하세요.',
              '기존 응답과 새 응답을 순서대로 out/release에 남기세요.',
            ][i],
          [
            ...(i ? [curl + (i === 2 ? ' > out/release' : '')] : []),
            ...update,
            curl + (i === 2 ? ' >> out/release' : ''),
            ...(!i ? [inspect('Config.Image', 'api')] : []),
          ],
          [...update, curl],
          pass(
            v2,
            i ? http('api', 'v1 OK') : act('inspect', 'api', 'api:v2'),
            i === 2 ? local('out/release', 'v1 OK\nv2 OK') : () => true,
          ),
          old,
        ]),
      ),
      R(
        '병행 배포',
        'run --name · docker port · rm',
        '예비 인스턴스는 다른 호스트 포트로 확인합니다. 검증이 끝나기 전에 기존 서비스가 사라지지 않게 하세요.',
        ...['예비 배포', '예비 정리', '주 서비스 전환'].map((t, i) => {
          const trial = release.replace('--name api', '--name green').replace('8080', '8081')
          return [
            t +
              '|기존 api를 유지하며 v2 green을 8081에 띄워 응답을 확인하세요. ' +
              [
                '두 인스턴스를 유지하세요.',
                '검사 후 green만 제거하고 8080을 확인하세요.',
                '검사 후 api도 v2로 바꾸고 8080을 확인한 뒤 green을 제거하세요.',
              ][i],
            [
              trial,
              probe,
              ...(i === 2 ? [...update, curl] : []),
              ...(i ? ['docker rm -f green'] : []),
              ...(i === 1 ? [curl] : []),
            ],
            i ? [trial, probe] : trial,
            pass(
              http('green', 'v2 OK'),
              i ? gone('green') : port('green', '8081:8000'),
              i === 2 ? pass(v2, before('http', 'green', 'rm', 'api')) : running('api', 'api:v1'),
              i === 1 ? http('api', 'v1 OK') : () => true,
            ),
            old,
          ]
        }),
      ),
      R(
        '롤백 연습',
        'compose up -d · docker logs · curl',
        '변경 전후에 배포 버전과 API 응답, 저장 데이터까지 확인해야 롤백의 범위를 판단할 수 있습니다.',
        [
          '이전 버전 복귀|기존 v1의 api를 v2로 전환해 8080을 확인한 뒤 다시 v1으로 복귀해 응답을 확인하세요.',
          [...update, curl, ...back],
          [...update, curl],
          pass(
            http('api', 'v2 OK'),
            running('api', 'api:v1'),
            http('api', 'v1 OK'),
            before('http', 'api', 'rm', 'api'),
          ),
          old,
        ],
        [
          'Compose 업데이트|Compose 전체를 기동하고 db에 /data/key로 record를 기록하세요. api만 v2로 갱신한 뒤 응답과 기록을 확인하세요.',
          [up, write, nextImage, apiup, curl, read],
          [up, nextImage, up, curl],
          pass(
            both,
            v2,
            stored,
            act('exec', 'db', 'record'),
            (d, e) => e.filter((x) => x.op === 'run' && x.target === 'db').length === 1,
          ),
        ],
        [
          '장애 후 복구|Compose 전체를 올리고 db의 /data/key에 record를 쓰세요. api:bad로 변경해 기동 실패 로그를 확인한 뒤 v1으로 되돌리고 8080 응답과 DB 파일을 확인하세요.',
          [
            up,
            write,
            "sed -i 's/api:v1/api:bad/' compose.yaml",
            up,
            checkLog,
            "sed -i 's/api:bad/api:v1/' compose.yaml",
            up,
            curl,
            read,
          ],
          [up, write, curl, read],
          pass(
            ready,
            act('logs', 'api', includes('ERROR')),
            before('logs', 'api', 'http', 'api'),
            stored,
            act('exec', 'db', 'record'),
          ),
        ],
      ),
    ],
  ],
]
export function registerDocker() {
  return course({
    code: 'D',
    name: 'docker',
    title: 'Docker',
    desc: '이미지에서 서비스를 띄우고 포트와 저장소를 연결합니다. Compose 배포와 롤백을 연습하세요.',
    art: '<rect class="paper" x="24" y="92" width="150" height="20" rx="8"/><path d="M42 102h4m10 0h4m62 0h34"/><rect class="solid" x="32" y="55" width="56" height="31" rx="4"/><rect class="paper" x="94" y="55" width="70" height="31" rx="4"/><rect class="paper" x="60" y="18" width="65" height="31" rx="4"/><path d="M48 63v15m12-15v15m12-15v15m36-15v15m13-15v15m13-15v15m13-15v15M75 26v15m16-15v15m16-15v15"/>',
    help: '<h3>가상 Docker 엔진</h3><p>실습 레지스트리의 alpine:3, nginx:1(80), api:v1·api:v2·api:bad(8000), db:1(5432), redis:7(6379), builder:1을 사용합니다. 실제 데몬과 외부 레지스트리에 연결하지 않습니다. docker run, ps, images, inspect, logs, exec, cp, volume, network, build, compose, tag와 수명 주기 명령을 지원합니다. 파일은 텍스트 단위이며 내부 명령은 cat, pwd, echo, hostname, printenv, getent hosts, curl과 sh의 단순 기록입니다. 대화형 sh는 exit으로 종료합니다. Dockerfile의 RUN은 cp, COPY는 파일 한 개를 지원합니다. Compose는 compose.yaml의 image, ports, environment, volumes, depends_on, healthcheck를 연습합니다. curl은 가상 서비스만 조회합니다.</p>',
    start: dockerStart,
    levels,
    preserve: (s, z) => {
      const diff = z.docker.keep.filter((n) => !same(s.docker.boxes[n], z.docker.boxes[n]))
      return [
        protectedFiles(s, z),
        guard(
          '기존 보호 서비스 유지',
          !diff.length,
          diff.join(', ') || '정상',
          '다른 컨테이너의 설정과 상태를 그대로 유지하세요.',
        ),
      ]
    },
  })
}
