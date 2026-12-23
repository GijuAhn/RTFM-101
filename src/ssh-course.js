import { course, seen, read, file, protectedFiles } from './track.js'
import { sshStart } from './ssh.js'
import { tab, path } from './model.js'
import { guard } from './course.js'
const at = (name) => (s) => tab(s).name === name && !s.ssh.sftp
const has =
  (kind, fn = () => true) =>
  (s) =>
    seen(s, 'ssh', (e) => e.kind === kind && fn(e))
const remote = (n, value, cmd = 'hostname', fn = () => true) =>
  has(
    'remote',
    (e) => e.name === n && !e.status && e.runs.includes(cmd) && e.out.trim() === value && fn(e),
  )
const host = (n) => remote(n, n)
const back = (n) => has('exit', (e) => e.name === n)
const all =
  (...tests) =>
  (s) =>
    tests.every((fn) => fn(s))
const output = (n, cmd, v) => (s) => read(s, cmd, v, n)
const body = (n, p, v) => (s) => file(s, p, n) === v + '\n'
const saved = (p, v) => body('local', p, v)
const mode = (n, p, v) => (s) => (s.hosts[n].modes[path('/lab', p)] ?? 0o644) === v
const dir = (n, p) => (s) => s.hosts[n].dirs.includes('/lab/' + p)
const access = (n, key) => (s) => file(s, '.ssh/authorized_keys', n)?.includes('LAB-' + key)
const generated = (k) =>
  all(
    has('generate', (e) => e.p === '/lab/.ssh/' + k),
    saved('.ssh/' + k, 'LAB-PRIVATE ' + k),
    mode('local', '.ssh/' + k, 0o600),
    (s) => file(s, '.ssh/' + k + '.pub')?.startsWith('ssh-ed25519 LAB-' + k),
  )
const keyUsed = (k, n = 'web') => remote(n, n, 'hostname', (e) => e.used === k)
const using = (n, alias) => remote(n, n, 'hostname', (e) => e.target === alias)
const cfg = (alias, n, user = 'user', port = 22) =>
  has('config', (e) => e.target === alias && e.name === n && e.user === user && e.port === port)
const error = (msg) => has('error', (e) => e.message.includes(msg))
const transferred = (from, to, fn) =>
  all(
    has('copy', (e) => e.from === from && e.to === to),
    fn,
  )
const put = (p, v, n = 'web') => transferred('local', n, body(n, p, v))
const get = (p, v, n = 'web') => transferred(n, 'local', saved(p, v))
const tree = (n, p) =>
  all(body(n, p + '/app', 'version 2'), body(n, p + '/lib/util', 'core'), dir(n, p + '/empty'))
const ftp = (op, value) => has('sftp', (e) => e.op === op && (!value || e.out.includes(value)))
const end = (s) => !s.ssh.sftp
const sync = (name, dry = false) => has('sync', (e) => e.to === name && e.dry === dry)
const previewed = (n) => (s) => {
  const actions = s.events.filter((e) => e.kind === 'sync' && e.to === n)
  return actions[0]?.dry && actions.some((e) => !e.dry && e.root === actions[0].root)
}
const clean = (n) => (s) => !file(s, 'live/old', n)
const keys =
  (...list) =>
  (s) =>
    s.ssh.agent.length === list.length && list.every((x) => s.ssh.agent.includes(x))
const listing = (list, publicKeys = false) =>
  has(
    'list',
    (e) =>
      e.public === publicKeys && e.keys.length === list.length && list.every((x) => e.keys.includes(x)),
  )
const tunnel = (p, t) => (s) => s.ssh.tunnels[p] === t
const probe = (p, t) => has('probe', (e) => e.port === String(p) && e.to === t)
const known = (n) => has('known', (e) => e.target === n)
const repair = (n = 'web') => ({
  changed: n,
  intro: n + '의 호스트 키가 교체됐습니다. trusted는 관리자가 확인한 새 키 목록입니다.',
})
const conf = (name, n, rest = '') =>
  "printf 'Host " + name + '\\n  HostName ' + n + '\\n' + rest + "' >> .ssh/config"
const web = conf('www', 'web'),
  blue = conf('prod', 'blue', '  Port 2222\\n  User deploy\\n'),
  vault = conf('safe', 'vault', '  IdentityFile ~/.ssh/team\\n')
const sshBlue = 'ssh -p 2222 deploy@blue',
  sshDB = 'ssh -J gate db'
const vkey = 'ssh -i .ssh/team vault hostname'
const use = 'ssh web hostname',
  fetch = 'ssh web cat report'
const init = 'ssh-keygen -t ed25519 -f .ssh/dev',
  enroll = 'ssh-copy-id -i .ssh/team.pub web'
const forward = 'ssh -fN -L 9000:web:8080 web',
  gateway = 'ssh -fN -L 9001:app:8000 gate'
const test = 'curl http://localhost:9000/health',
  testApp = 'curl http://localhost:9001/health'
const syncWeb = 'rsync -av --exclude=.env release/ web:live/',
  syncBlue = 'rsync -av --exclude=.env release/ prod:live/'
const staged = (n) => all(sync(n), tree(n, 'live'), body(n, 'live/.env', 'keep'))
const restored = (n) => body(n, 'live/app', 'v1')
const timeline = (first, second) => (s) => {
  const i = s.events.findIndex(first)
  return i >= 0 && s.events.slice(i + 1).some(second)
}
const row = (label, flags, hint, ...cases) => [label, flags, hint, cases]
const levels = [
  [
    '기초',
    '로컬과 원격의 구분',
    '터미널에서 명령 한 줄을 입력한다',
    [
      row(
        '호스트 식별',
        'hostname · ssh',
        'hostname은 현재 장비 이름을 표시합니다. ssh 호스트 명령은 지정한 장비에서 그 명령만 실행합니다.',
        [
          '내 컴퓨터 이름',
          'hostname으로 현재 장비의 이름을 확인하세요.',
          'hostname',
          'echo local',
          output('local', 'hostname', 'local'),
        ],
        [
          '원격 장비 이름',
          'web에서 hostname을 한 번 실행하고 local에 남으세요.',
          use,
          'hostname',
          all(host('web'), at('local')),
        ],
        [
          '두 장비 비교',
          'local과 web의 이름을 각각 확인하고 순서대로 hosts에 한 줄씩 남기세요.',
          ['hostname > hosts', use + ' >> hosts'],
          ['hostname > hosts', 'hostname >> hosts'],
          all(output('local', 'hostname', 'local'), host('web'), saved('hosts', 'local\nweb')),
        ],
      ),
      row(
        '작업 위치',
        'pwd · ssh · cd',
        '각 접속의 시작 경로는 /lab입니다. 원격 명령 한 번은 로컬 작업 위치를 바꾸지 않습니다.',
        [
          '로컬 시작 경로',
          '현재 작업 경로를 pwd로 확인하세요.',
          'pwd',
          'ls',
          output('local', 'pwd', '/lab'),
        ],
        [
          '서버의 작업 경로',
          'web에서 pwd를 실행해 시작 경로를 확인하세요.',
          'ssh web pwd',
          'pwd',
          remote('web', '/lab', 'pwd'),
        ],
        [
          '위치 분리',
          'local의 out으로 이동하세요. web의 pwd를 확인하고 local에서 pwd로 out에 남았는지 확인하세요.',
          ['cd out', 'ssh web pwd', 'pwd'],
          ['cd out', 'pwd'],
          all(
            remote('web', '/lab', 'pwd'),
            output('local', 'pwd', '/lab/out'),
            (s) => tab(s).cwd === '/lab/out',
          ),
        ],
      ),
      row(
        '같은 경로의 파일',
        'cat · ssh · >',
        '서버마다 /lab/info가 있습니다. 리다이렉션을 따옴표 밖에 두면 local에 저장됩니다.',
        [
          '이 노트북의 정보',
          'local의 info를 읽으세요.',
          'cat info',
          'cat note',
          output('local', 'cat', 'laptop'),
        ],
        [
          '서버의 정보',
          'web의 info를 원격 명령 한 번으로 읽으세요.',
          'ssh web cat info',
          'cat info',
          remote('web', 'web', 'cat'),
        ],
        [
          '정보 수집',
          'web의 info를 읽어 local의 out/web에 한 줄로 남기세요.',
          'ssh web cat info > out/web',
          'cat info > out/web',
          all(remote('web', 'web', 'cat'), saved('out/web', 'web')),
        ],
      ),
    ],
  ],
  [
    '기초',
    '접속과 연결 종료',
    '현재 호스트와 작업 경로를 구분한다',
    [
      row(
        '대화형 연결',
        'ssh · exit',
        'ssh 뒤에 서버 이름만 주면 연결이 유지됩니다. exit으로 이전 셸에 돌아옵니다.',
        ['첫 세션', 'web에 접속한 채로 두세요.', 'ssh web', use, at('web')],
        [
          '세션에서 이름 확인',
          'web에 접속해 hostname으로 대상을 확인하고 연결을 유지하세요.',
          ['ssh web', 'hostname'],
          'ssh web',
          all(at('web'), output('web', 'hostname', 'web')),
        ],
        [
          '연결 해제 검증',
          'web에 접속해 report를 읽고 종료한 뒤 local의 이름을 확인하세요.',
          ['ssh web', 'cat report', 'exit', 'hostname'],
          ['ssh web', 'cat report', 'exit'],
          all(
            back('web'),
            at('local'),
            output('web', 'cat', 'ok web'),
            timeline(
              (e) => e.kind === 'exit',
              (e) => e.name === 'hostname' && e.host === 'local',
            ),
          ),
        ],
      ),
      row(
        '세션별 디렉터리',
        'cd · pwd · exit',
        '원격 셸의 cd는 해당 접속 안에서 유지됩니다. 다시 접속하면 홈에서 시작합니다.',
        [
          '서버 하위 경로',
          'web에 접속해 live로 이동하고 그 위치에 남으세요.',
          ['ssh web', 'cd live'],
          'ssh web',
          all(at('web'), (s) => tab(s).cwd === '/lab/live'),
        ],
        [
          '로컬 폴더 복귀',
          'local에서 out으로 이동한 뒤 web에 접속하고 종료하세요. 원래 폴더에서 pwd로 확인하세요.',
          ['cd out', 'ssh web', 'exit', 'pwd'],
          ['cd out', 'pwd'],
          all(back('web'), output('local', 'pwd', '/lab/out'), at('local')),
        ],
        [
          '재접속 위치 확인',
          'web에서 live의 pwd를 확인하세요. 종료 후 다시 접속해 홈 경로를 pwd로 확인하세요.',
          ['ssh web', 'cd live', 'pwd', 'exit', 'ssh web', 'pwd'],
          ['ssh web', 'cd live', 'pwd', 'cd ..', 'pwd'],
          all(
            at('web'),
            output('web', 'pwd', '/lab/live'),
            timeline(
              (e) => e.kind === 'exit',
              (e) => e.name === 'pwd' && e.host === 'web' && e.out.trim() === '/lab',
            ),
          ),
        ],
      ),
      row(
        '원격 작업과 복귀',
        'ssh · touch · cat · exit',
        '접속한 동안 파일은 서버 쪽에 생기고 세션을 닫아도 남습니다.',
        [
          '서버 표식',
          'web에 연결해 in/ready를 빈 파일로 만들고 접속을 유지하세요.',
          ['ssh web', 'touch in/ready'],
          'touch ready',
          all(at('web'), (s) => file(s, 'in/ready', 'web') === ''),
        ],
        [
          '호스트 간 분리',
          'web에 접속해 in/tag에 ready 한 줄을 쓰고 종료하세요.',
          ['ssh web', 'echo ready > in/tag', 'exit'],
          ['ssh web', 'echo ready > in/tag'],
          all(at('local'), back('web'), body('web', 'in/tag', 'ready')),
        ],
        [
          '재접속 후 확인',
          'web의 in/token에 green 한 줄을 기록한 뒤 연결을 끊고 다시 접속해 내용을 읽으세요.',
          ['ssh web', 'echo green > in/token', 'exit', 'ssh web', 'cat in/token'],
          ['ssh web', 'echo green > in/token', 'cat in/token'],
          all(
            at('web'),
            body('web', 'in/token', 'green'),
            timeline(
              (e) => e.kind === 'exit',
              (e) => e.host === 'web' && e.name === 'cat' && e.out === 'green\n',
            ),
          ),
        ],
      ),
    ],
  ],

  [
    '초급',
    '사용자와 SSH 포트',
    '대화형 연결과 단일 명령을 구분한다',
    [
      row(
        '접속 계정',
        'ssh -l · user@host · whoami',
        'ssh 사용자@서버와 ssh -l 사용자 서버 모두 계정을 선택합니다. whoami로 확인하세요.',
        [
          '기본 로그인 확인',
          'web의 로그인 사용자를 원격 조회하세요.',
          'ssh web whoami',
          'whoami',
          remote('web', 'user', 'whoami'),
        ],
        [
          '명시적인 사용자',
          'user 계정을 명시해 web에 접속하고 연결을 유지하세요.',
          'ssh user@web',
          'ssh deploy@web',
          all(
            has('login', (e) => e.target === 'user@web' || e.explicit),
            at('web'),
          ),
        ],
        [
          '다른 계정 구분',
          'blue에 대화형 접속한 뒤 로그인 계정을 조회하고 종료하세요.',
          [sshBlue, 'whoami', 'exit'],
          [sshBlue, 'exit'],
          all(back('blue'), output('blue', 'whoami', 'deploy'), at('local')),
        ],
      ),
      row(
        '포트와 대상',
        'ssh -p · -l · -v',
        'SSH는 -p 뒤에 포트 번호를 받습니다. blue는 deploy 계정과 2222 포트를 모두 요구합니다.',
        ['별도 포트', 'blue에 연결해 세션을 열어 두세요.', sshBlue, 'ssh deploy@blue', at('blue')],
        [
          '원격 로그인명 기록',
          'blue의 계정 이름을 원격 조회해 local의 owner에 기록하세요.',
          sshBlue + ' whoami > owner',
          'ssh -p 2222 blue whoami > owner',
          all(remote('blue', 'deploy', 'whoami'), saved('owner', 'deploy')),
        ],
        [
          '포트별 보고서 비교',
          'web과 blue의 report를 각각 읽어 local의 reports에 web부터 순서대로 저장하세요.',
          [fetch + ' > reports', sshBlue + ' cat report >> reports'],
          [fetch + ' > reports', fetch + ' >> reports'],
          all(
            saved('reports', 'ok web\nok blue'),
            remote('blue', 'ok blue', 'cat'),
            remote('web', 'ok web', 'cat'),
          ),
        ],
      ),
      row(
        '유효 설정 조회',
        'ssh -G · -p · -l',
        '-G는 실제 연결 전에 해석한 대상, 포트와 계정을 출력합니다.',
        [
          '기본값 조회',
          '접속하지 않고 web의 기본 구성 값을 조회하세요.',
          'ssh -G web',
          use,
          cfg('web', 'web'),
        ],
        [
          '포트 재지정 조회',
          'blue에 적용할 계정 deploy와 포트 2222 설정을 접속 전에 출력하세요.',
          'ssh -G -p 2222 deploy@blue',
          'ssh -G deploy@blue',
          has('config', (e) => e.name === 'blue' && e.user === 'deploy' && e.port === 2222),
        ],
        [
          '조회 후 접속',
          'blue의 유효 설정을 deploy 계정과 2222 포트로 조회한 뒤 같은 조건으로 hostname을 확인하세요.',
          ['ssh -G -p 2222 deploy@blue', sshBlue + ' hostname'],
          sshBlue + ' hostname',
          all(
            has('config', (e) => e.name === 'blue' && e.user === 'deploy' && e.port === 2222),
            host('blue'),
          ),
        ],
      ),
    ],
  ],
  [
    '초급',
    '공개키와 개인키',
    '사용자와 접속 대상을 지정한다',
    [
      row(
        '연습 키 쌍 만들기',
        'ssh-keygen -t -f -C',
        'ssh-keygen -t ed25519 -f 경로로 가상 키 쌍을 만듭니다. -C는 공개키에 용도 설명을 붙입니다. 실제 키는 사용하지 마세요.',
        [
          '새 키 쌍',
          '.ssh/dev에 ed25519 연습 키 쌍을 만드세요.',
          init,
          init.replace('dev', 'wrong'),
          generated('dev'),
        ],
        [
          '용도 표시',
          'dev 쌍을 만들고 공개키 끝에 backend 설명을 붙이세요.',
          init + ' -C backend',
          init,
          all(generated('dev'), saved('.ssh/dev.pub', 'ssh-ed25519 LAB-dev backend')),
        ],
        [
          '배포용 키 분리',
          'dev와 ship 두 쌍을 별도 경로에 만들고 ship 공개키에 release 설명을 남기세요.',
          [init, init.replace('dev', 'ship') + ' -C release'],
          init,
          all(
            generated('dev'),
            generated('ship'),
            saved('.ssh/ship.pub', 'ssh-ed25519 LAB-ship release'),
          ),
        ],
      ),
      row(
        '공개 정보 확인',
        'ssh-keygen -l -y -f',
        '-l은 공개키 지문을 표시하고 -y는 연습 개인키에서 공개 부분을 추출합니다.',
        [
          '공개 지문',
          '.ssh/team.pub의 연습 지문을 조회하세요.',
          'ssh-keygen -lf .ssh/team.pub',
          'cat .ssh/team.pub',
          output('local', 'ssh-keygen', (v) => v.includes('SIM-LAB-team')),
        ],
        [
          '공개 부분 복구',
          'team 개인키에서 공개 부분을 추출해 out/team.pub에 저장하세요.',
          'ssh-keygen -y -f .ssh/team > out/team.pub',
          'cp .ssh/team out/team.pub',
          all(
            saved('out/team.pub', 'ssh-ed25519 LAB-team'),
            output('local', 'ssh-keygen', 'ssh-ed25519 LAB-team'),
          ),
        ],
        [
          '새 키 지문 대장',
          'dev 쌍을 만든 뒤 공개 지문을 out/id에 기록하세요.',
          [init, 'ssh-keygen -lf .ssh/dev.pub > out/id'],
          [init, 'ssh-keygen -lf .ssh/team.pub > out/id'],
          all(generated('dev'), saved('out/id', '256 SHA256:SIM-LAB-dev (ED25519)')),
        ],
      ),
      row(
        '인증 키 선택',
        'ssh -i · -v',
        'vault에는 team 공개키만 등록돼 있습니다. -i 뒤에는 대응하는 가상 개인키 경로를 지정합니다.',
        [
          '키로 인증',
          'team 키로 vault에서 hostname을 조회하세요.',
          vkey,
          'ssh vault hostname',
          keyUsed('team', 'vault'),
        ],
        [
          '인증 후 보고서',
          '.ssh/team으로 vault의 report를 읽고 local out/vault에 보관하세요.',
          'ssh -i .ssh/team vault cat report > out/vault',
          'ssh -i .ssh/test vault cat report > out/vault',
          all(saved('out/vault', 'ok vault'), remote('vault', 'ok vault', 'cat')),
        ],
        [
          '인증 키 비교',
          'test 키 인증 실패를 확인하고 team 키로 vault의 이름을 조회하세요.',
          ['ssh -i .ssh/test vault hostname', vkey],
          vkey,
          all(error('Permission'), keyUsed('team', 'vault')),
        ],
      ),
    ],
  ],
  [
    '초급',
    '공개키 등록과 권한',
    '키 쌍에서 공개 부분을 구분한다',
    [
      row(
        '공개키 등록',
        'ssh-copy-id -i · authorized_keys',
        'ssh-copy-id -i 공개키 서버로 기존 허용 목록에 공개키를 추가합니다. web의 초기 접속은 별도 허용되어 있습니다.',
        [
          '원격 등록',
          'team 공개키를 web에 등록하세요.',
          enroll,
          'ssh-copy-id -i .ssh/team web',
          access('web', 'team'),
        ],
        [
          '새 키 확인',
          'dev 키를 생성하고 web에 등록한 뒤 dev 키로 hostname을 조회하세요.',
          [init, 'ssh-copy-id -i .ssh/dev.pub web', 'ssh -i .ssh/dev web hostname'],
          [init, 'ssh-copy-id -i .ssh/dev.pub web'],
          all(generated('dev'), keyUsed('dev'), access('web', 'dev')),
        ],
        [
          '두 서버 등록',
          'web과 blue에 team 공개키를 등록하고 blue에서 team 키로 hostname을 확인하세요.',
          [
            enroll,
            'ssh-copy-id -p 2222 -i .ssh/team.pub deploy@blue',
            'ssh -i .ssh/team -p 2222 deploy@blue hostname',
          ],
          enroll,
          all(access('web', 'team'), access('blue', 'team'), keyUsed('team', 'blue')),
        ],
      ),
      row(
        '개인키 권한',
        'chmod 600 · ssh -i',
        '개인키에는 소유자만 접근하도록 설정합니다. stat -c %a로 모드를 읽을 수 있습니다.',
        ...['개인키 제한', '권한 변경 후 인증', '읽기 전용 키 검증'].map((t, k) => [
          t,
          [
            '.ssh/team을 모드 600으로 바꾸세요.',
            'team을 600으로 바꾸고 vault의 이름을 키 인증으로 조회하세요.',
            'team을 소유자 읽기 전용으로 유지하며 vault의 report를 원격으로 읽으세요.',
          ][k],
          [
            'chmod ' + (k === 2 ? '400' : '600') + ' .ssh/team',
            ...(k ? [k === 1 ? vkey : 'ssh -i .ssh/team vault cat report'] : []),
          ],
          k ? ['chmod 600 .ssh/team'] : 'chmod 640 .ssh/team',
          all(
            mode('local', '.ssh/team', k === 2 ? 0o400 : 0o600),
            k === 1
              ? keyUsed('team', 'vault')
              : k === 2
                ? remote('vault', 'ok vault', 'cat')
                : () => true,
          ),
          { badKey: true, intro: 'local의 .ssh/team이 644로 열려 있습니다.' },
        ]),
      ),
      row(
        '서버 권한 복구',
        'chmod 700 · chmod 600 · ssh',
        '원격의 .ssh와 authorized_keys에는 그룹·기타 사용자 쓰기 권한을 남기지 마세요. 초기 관리 연결로 수리할 수 있습니다.',
        ...['등록 파일 복구', '키 디렉터리 복구', '두 권한과 인증 복구'].map((t, k) => [
          t,
          [
            'web의 authorized_keys를 600으로 복구하세요.',
            'web의 .ssh 디렉터리를 700으로 바꿔 접근 범위를 제한하세요.',
            'web의 .ssh는 700, authorized_keys는 600으로 복구한 뒤 team 공개키를 등록하고 키로 hostname을 조회하세요.',
          ][k],
          [
            ...(k !== 0 ? ['ssh web chmod 700 .ssh'] : []),
            ...(k !== 1 ? ['ssh web chmod 600 .ssh/authorized_keys'] : []),
            ...(k === 2 ? [enroll, 'ssh -i .ssh/team web hostname'] : []),
          ],
          k === 2
            ? ['ssh web chmod 700 .ssh', 'ssh web chmod 600 .ssh/authorized_keys']
            : 'chmod 700 .ssh',
          all(
            mode('web', '.ssh', 0o700),
            mode('web', '.ssh/authorized_keys', 0o600),
            k === 2 ? keyUsed('team') : () => true,
          ),
          {
            badAuth: k !== 1,
            badDir: k !== 0,
            intro: 'web의 키 보관 위치를 점검합니다. 기존 공개키를 모두 지키세요.',
          },
        ]),
      ),
    ],
  ],

  [
    '초급',
    '접속 별칭과 설정',
    '자주 쓰는 접속 인자를 식별한다',
    [
      row(
        '별칭 등록',
        '~/.ssh/config · Host · HostName',
        '로컬 .ssh/config에 Host 별칭 다음 줄에 HostName 실제이름을 지정합니다. printf로 여러 줄을 저장할 수 있습니다.',
        [
          '별칭 해석',
          'www가 web을 가리키게 설정하고 -G로 www를 확인하세요.',
          [web, 'ssh -G www'],
          'ssh -G www',
          cfg('www', 'web'),
        ],
        [
          '별칭 접속',
          'www를 web으로 등록하고 www 별칭으로 hostname을 확인하세요.',
          [web, 'ssh www hostname'],
          use,
          using('web', 'www'),
        ],
        [
          '기존 별칭 유지',
          'www를 추가하면서 기존 bastion 별칭도 유지하세요. 두 별칭으로 각각 hostname을 조회하세요.',
          [web, 'ssh www hostname', 'ssh bastion hostname'],
          [web, 'ssh www hostname'],
          all(using('web', 'www'), using('gate', 'bastion')),
          { config: 'Host bastion\n HostName gate\n', intro: '기존 bastion은 gate를 가리킵니다.' },
        ],
      ),
      row(
        '포트와 사용자 기본값',
        'User · Port · ssh -G',
        'Host 블록에 User와 Port를 각 줄에 지정합니다. 같은 옵션은 먼저 적용된 값이 우선합니다.',
        [
          '운영 별칭',
          'prod의 대상을 blue, 계정을 deploy, 포트를 2222로 지정하고 -G로 확인하세요.',
          [blue, 'ssh -G prod'],
          [conf('prod', 'blue'), 'ssh -G prod'],
          cfg('prod', 'blue', 'deploy', 2222),
        ],
        [
          '별칭 파일 수집',
          'prod 설정만으로 blue에서 report를 읽어 out/prod에 남기세요.',
          [blue, 'ssh prod cat report > out/prod'],
          sshBlue + ' cat report > out/prod',
          all(
            remote('blue', 'ok blue', 'cat', (e) => e.target === 'prod'),
            saved('out/prod', 'ok blue'),
          ),
        ],
        [
          '잘못된 포트 수리',
          '기존 prod 블록의 포트만 2222로 고치고 prod로 hostname을 확인하세요.',
          ['sed -i s/2200/2222/ .ssh/config', 'ssh prod hostname'],
          [blue, 'ssh prod hostname'],
          using('blue', 'prod'),
          {
            config: 'Host prod\n HostName blue\n User deploy\n Port 2200\n',
            intro: 'prod 포트 설정이 오래됐습니다.',
          },
        ],
      ),
      row(
        '키 설정 분리',
        'IdentityFile · ssh -F',
        'IdentityFile은 호스트별 개인키 경로입니다. -F는 별도 설정 파일을 선택합니다.',
        [
          '키 경로 지정',
          'safe에 vault와 team 키 경로를 연결하고 safe로 hostname을 확인하세요.',
          [vault, 'ssh safe hostname'],
          [conf('safe', 'vault'), 'ssh safe hostname'],
          using('vault', 'safe'),
        ],
        [
          '별도 설정 파일',
          '기본 설정 파일을 생성하지 말고 temp.conf에 www를 정의해 그 설정으로 hostname을 확인하세요.',
          [web.replace('.ssh/config', 'temp.conf'), 'ssh -F temp.conf www hostname'],
          [web, 'ssh www hostname'],
          all(using('web', 'www'), (s) => !file(s, '.ssh/config')),
        ],
        [
          '설정 공존',
          'safe는 vault와 team 키로, prod는 blue의 지정 계정과 포트로 설정하세요. 두 별칭의 hostname을 각각 조회하세요.',
          [vault, blue, 'ssh prod hostname', 'ssh safe hostname'],
          [vault, blue, 'ssh prod hostname'],
          all(using('blue', 'prod'), using('vault', 'safe')),
        ],
      ),
    ],
  ],
  [
    '초급',
    'SCP로 파일과 폴더 전송',
    '원본과 목적지의 경로를 구분한다',
    [
      row(
        '단일 파일 전송',
        'scp · -P',
        'scp 원본 서버:경로로 업로드합니다. SSH 포트는 대문자 -P로 지정합니다.',
        [
          '업로드',
          'note를 web의 in에 같은 이름으로 보내세요.',
          'scp note web:in/',
          'scp note web:logs/',
          put('in/note', 'local only'),
        ],
        [
          '다른 포트와 이름',
          'note를 blue의 in/memo로 보내세요.',
          'scp -P 2222 note deploy@blue:in/memo',
          'scp -p 2222 note deploy@blue:in/memo',
          put('in/memo', 'local only', 'blue'),
        ],
        [
          '두 대상 분리',
          'note를 web의 in/a로, info를 blue의 in/b로 전송하세요.',
          ['scp note web:in/a', 'scp -P 2222 info deploy@blue:in/b'],
          'scp note web:in/a',
          all(put('in/a', 'local only'), put('in/b', 'laptop', 'blue')),
        ],
      ),
      row(
        '원격 파일 수신',
        'scp -p · -i',
        '원격 경로를 먼저 두면 다운로드합니다. -p는 모드와 시각을 보존합니다.',
        [
          '보고서 다운로드',
          'web의 report를 out에 받으세요.',
          'scp web:report out/',
          'scp web:info out/',
          get('out/report', 'ok web'),
        ],
        [
          '모드 보존 수신',
          'web의 report를 640 모드 그대로 out/log로 받으세요.',
          'scp -p web:report out/log',
          'scp web:report out/log',
          all(get('out/log', 'ok web'), mode('local', 'out/log', 0o640)),
        ],
        [
          '키가 필요한 서버',
          'vault의 report를 team 키로 받아 out/secure에 모드까지 보존하세요.',
          'scp -pi .ssh/team vault:report out/secure',
          'scp -i .ssh/team vault:report out/secure',
          all(get('out/secure', 'ok vault', 'vault'), mode('local', 'out/secure', 0o640)),
        ],
      ),
      row(
        '재귀 복사',
        'scp -r · -rp',
        '-r은 하위 폴더를 포함합니다. 기존 폴더를 대상으로 지정하면 그 아래에 원본 이름이 붙습니다.',
        [
          '폴더 전송',
          'release 트리를 web의 in 아래 이름 그대로 전송하세요.',
          'scp -r release web:in/',
          'scp release web:in/',
          all(tree('web', 'in/release'), body('web', 'in/release/.env', 'local')),
        ],
        [
          '실행 권한 복제',
          'release를 web의 새 경로 bundle로 전송하며 app의 750을 보존하세요.',
          'scp -rp release web:bundle',
          'scp -r release web:bundle',
          all(tree('web', 'bundle'), mode('web', 'bundle/app', 0o750)),
        ],
        [
          '이중 포트 복사 검증',
          'release를 blue의 in에 권한까지 전송하고 원격으로 in/release/app 본문을 읽으세요.',
          ['scp -P 2222 -rp release deploy@blue:in/', sshBlue + ' cat in/release/app'],
          'scp -P 2222 -rp release deploy@blue:in/',
          all(
            tree('blue', 'in/release'),
            mode('blue', 'in/release/app', 0o750),
            remote('blue', 'version 2', 'cat'),
          ),
        ],
      ),
    ],
  ],
  [
    '중급',
    'SFTP 대화형 전송',
    '두 파일시스템과 작업 위치를 구분한다',
    [
      row(
        '두 위치 탐색',
        'sftp · pwd · lpwd · cd · lcd',
        'sftp web으로 연결합니다. l로 시작하는 lpwd, lcd, lls는 로컬 명령입니다.',
        [
          '원격 경로 확인',
          'web의 SFTP에서 pwd로 홈을 확인하세요.',
          ['sftp web', 'pwd'],
          ['sftp web', 'lpwd'],
          ftp('pwd', '/lab'),
        ],
        [
          '로컬 폴더 변경',
          'web의 SFTP에서 로컬을 out으로 이동해 lpwd로 확인하세요.',
          ['sftp web', 'lcd out', 'lpwd'],
          ['sftp web', 'cd out', 'pwd'],
          ftp('lpwd', '/lab/out'),
        ],
        [
          '양쪽 탐색',
          'web에 SFTP로 접속해 원격 live와 로컬 release의 목록을 각각 그 위치로 이동해 확인하세요.',
          ['sftp web', 'cd live', 'ls', 'lcd release', 'lls'],
          ['sftp web', 'cd live', 'ls'],
          all(
            ftp('ls', 'old'),
            ftp('lls', 'lib'),
            (s) => s.ssh.sftp?.cwd === '/lab/live' && s.ssh.sftp.local === '/lab/release',
          ),
        ],
      ),
      row(
        '대화형 업로드',
        'sftp · put · mkdir · bye',
        'put 로컬파일 원격경로 순으로 업로드합니다. mkdir로 서버 폴더를 만들고 bye로 종료합니다.',
        [
          '대화형 전송',
          'web SFTP에서 note를 in으로 보내세요.',
          ['sftp web', 'put note in/'],
          'scp note web:in/',
          all(put('in/note', 'local only'), ftp('put')),
        ],
        [
          '새 경로에 저장',
          'web SFTP에서 drop 폴더를 만들고 info를 drop/tag로 전송한 뒤 종료하세요.',
          ['sftp web', 'mkdir drop', 'put info drop/tag', 'bye'],
          ['sftp web', 'mkdir drop', 'put info drop/tag'],
          all(ftp('mkdir'), ftp('put'), put('drop/tag', 'laptop'), end),
        ],
        [
          '두 방향 교환',
          'web SFTP에서 note를 in에 올리고 report를 out/latest로 받으세요. 종료 후 로컬에서 latest를 읽으세요.',
          ['sftp web', 'put note in/', 'get report out/latest', 'bye', 'cat out/latest'],
          ['sftp web', 'get report out/latest', 'bye', 'cat out/latest'],
          all(
            put('in/note', 'local only'),
            ftp('put'),
            ftp('get'),
            get('out/latest', 'ok web'),
            output('local', 'cat', 'ok web'),
            end,
          ),
        ],
      ),
      row(
        '대화형 다운로드',
        'sftp -P · get · lcd',
        'get 원격파일 로컬경로로 가져옵니다. -P는 접속 포트를 설정합니다.',
        [
          '로컬 이름 변경',
          'web SFTP에서 report를 web.txt로 받으세요.',
          ['sftp web', 'get report web.txt'],
          ['sftp web', 'get report'],
          all(ftp('get'), get('web.txt', 'ok web')),
        ],
        [
          '다른 포트에서 받기',
          'blue SFTP에서 report를 out/report로 받고 종료하세요.',
          ['sftp -P 2222 deploy@blue', 'lcd out', 'get report', 'bye'],
          ['sftp web', 'get report out/', 'bye'],
          all(ftp('get'), get('out/report', 'ok blue', 'blue'), end),
        ],
        [
          '이름 충돌 방지',
          'web과 blue의 report를 SFTP로 각각 out/web, out/blue로 수집하고 두 연결을 닫으세요.',
          [
            'sftp web',
            'get report out/web',
            'bye',
            'sftp -P 2222 deploy@blue',
            'get report out/blue',
            'bye',
          ],
          ['sftp web', 'get report out/web', 'get report out/blue', 'bye'],
          all(
            get('out/web', 'ok web'),
            get('out/blue', 'ok blue', 'blue'),
            ...['web', 'blue'].map((n) => has('sftp', (e) => e.op === 'get' && e.name === n)),
            end,
          ),
        ],
      ),
    ],
  ],
  [
    '중급',
    'rsync 증분 동기화',
    '원본 폴더 자체와 내부 항목을 구분한다',
    [
      row(
        '복제 범위',
        'rsync -av · --progress',
        'rsync -av에서 원본 폴더 끝에 /를 붙이면 내용만 대상에 합칩니다. -a는 속성을 보존합니다.',
        [
          '폴더 단위',
          'release를 web의 in/release로 동기화하세요.',
          'rsync -av release web:in/',
          'rsync -av release/ web:in/',
          all(sync('web'), tree('web', 'in/release')),
        ],
        [
          '내용만 합치기',
          'release 내용을 web의 in 바로 아래에 동기화하고 app 모드를 보존하세요.',
          'rsync -av release/ web:in/',
          'rsync -av release web:in/',
          all(sync('web'), tree('web', 'in'), mode('web', 'in/app', 0o750)),
        ],
        [
          '증분 재검증',
          'web의 in에 release 내용만 복제한 뒤 다시 동기화해 변경할 항목이 0개인지 확인하세요.',
          ['rsync -av --progress release/ web:in/', 'rsync -av release/ web:in/'],
          'rsync -av release/ web:in/',
          all(
            tree('web', 'in'),
            timeline(
              (e) => e.kind === 'sync' && !e.dry && e.changes.length,
              (e) => e.kind === 'sync' && e.root === '/lab/in' && !e.changes.length,
            ),
          ),
        ],
      ),
      row(
        '사전 검토',
        'rsync -avn · --dry-run · --delete',
        '-n은 변경 예정 목록만 보여 줍니다. --delete는 원본에 없는 대상 항목을 삭제하므로 먼저 대상을 확인합니다.',
        [
          '변경만 미리보기',
          'web의 live에 release 내용을 동기화할 때 바뀌는 항목만 미리 보세요. 서버 파일은 그대로 두세요.',
          'rsync -avn release/ web:live/',
          'rsync -av release/ web:live/',
          all(
            has('sync', (e) => e.dry && e.changes.includes('/lab/live/app')),
            restored('web'),
            (s) => !file(s, 'live/lib/util', 'web'),
          ),
        ],
        [
          '삭제 후보 확인',
          'web의 live/old가 삭제 후보인지 미리보기로 확인하고 파일은 남기세요.',
          'rsync -avn --delete release/ web:live/',
          'rsync -avn release/ web:live/',
          all(
            has('sync', (e) => e.dry && e.changes.includes('deleting /lab/live/old')),
            body('web', 'live/old', 'old'),
            restored('web'),
          ),
        ],
        [
          '검토 후 정리',
          'web의 live에서 old를 제거하고 release를 반영하세요. 삭제 후보를 먼저 미리 보고 서버 .env는 보존하세요.',
          [
            'rsync -avn --delete --exclude=.env release/ web:live/',
            'rsync -av --delete --exclude=.env release/ web:live/',
          ],
          'rsync -av --delete --exclude=.env release/ web:live/',
          all(
            previewed('web'),
            has('sync', (e) => e.dry && e.changes.includes('deleting /lab/live/old')),
            clean('web'),
            staged('web'),
          ),
        ],
      ),
      row(
        '전송 제외',
        'rsync --exclude · --ignore-existing',
        '--exclude=패턴은 대상에서 제외합니다. --ignore-existing은 기존 파일을 갱신하지 않습니다.',
        [
          '서버 설정 유지',
          'web live에 release 내용을 합치고 서버 .env를 보존하세요.',
          syncWeb,
          'rsync -av release/ web:live/',
          staged('web'),
        ],
        [
          '임시 파일 제외',
          'web in에 release 내용을 동기화하되 *.tmp 파일은 제외하세요.',
          "rsync -av --exclude='*.tmp' release/ web:in/",
          'rsync -av release/ web:in/',
          all(sync('web'), tree('web', 'in'), (s) => !file(s, 'in/cache.tmp', 'web')),
        ],
        [
          '누락분만 보충',
          'web live의 기존 app과 .env를 그대로 두고 release에서 lib/util과 빈 폴더를 보충하세요.',
          'rsync -av --ignore-existing release/ web:live/',
          syncWeb,
          all(
            restored('web'),
            sync('web'),
            body('web', 'live/.env', 'keep'),
            body('web', 'live/lib/util', 'core'),
            dir('web', 'live/empty'),
          ),
        ],
      ),
    ],
  ],

  [
    '중급',
    'SSH Agent와 복수 키',
    '개인키 파일을 명시해 접속한다',
    [
      row(
        '키 등록',
        'ssh-add · ssh-add -l',
        '이 실습의 가상 에이전트는 이미 실행 중입니다. ssh-add 경로로 등록하고 -l로 지문을 확인합니다.',
        [
          '단일 키 등록',
          '에이전트에 team 키를 추가하세요.',
          'ssh-add .ssh/team',
          'ssh-add .ssh/test',
          keys('team'),
        ],
        [
          '두 키 지문 점검',
          'team과 test를 등록하고 두 지문을 확인하세요.',
          ['ssh-add .ssh/team .ssh/test', 'ssh-add -l'],
          'ssh-add .ssh/team .ssh/test',
          all(keys('team', 'test'), listing(['team', 'test'])),
        ],
        [
          '다른 키 유지',
          '기존 test를 남기고 dev 키 쌍을 새로 만들어 dev도 등록하세요.',
          [init, 'ssh-add .ssh/dev'],
          [init, 'ssh-add -D', 'ssh-add .ssh/dev'],
          all(generated('dev'), keys('dev', 'test')),
          { keys: ['test'] },
        ],
      ),
      row(
        '키 선택 해제',
        'ssh-add -d · -D · -L',
        '-d 파일은 지정한 키를, -D는 모두 내립니다. -L로 공개 부분을 확인할 수 있습니다.',
        [
          '일부만 해제',
          'test만 내리고 team은 유지하세요.',
          'ssh-add -d .ssh/test',
          'ssh-add -D',
          keys('team'),
          { keys: ['team', 'test'] },
        ],
        [
          '비우고 확인',
          '에이전트의 모든 키를 내리고 지문 목록을 조회하세요.',
          ['ssh-add -D', 'ssh-add -l'],
          'ssh-add -D',
          all(keys(), listing([])),
          { keys: ['team', 'test'] },
        ],
        [
          '공개 목록 감사',
          '두 키의 공개 부분을 local의 audit에 남긴 뒤 test만 내리세요.',
          ['ssh-add -L > audit', 'ssh-add -d .ssh/test'],
          ['ssh-add -l > audit', 'ssh-add -d .ssh/test'],
          all(
            keys('team'),
            listing(['team', 'test'], true),
            saved('audit', 'ssh-ed25519 LAB-team\nssh-ed25519 LAB-test'),
          ),
          { keys: ['team', 'test'] },
        ],
      ),
      row(
        '에이전트 인증',
        'ssh-add · ssh',
        '등록한 키는 -i가 없어도 접속에 사용됩니다. vault는 team만 허용합니다.',
        [
          '경로 없이 인증',
          '에이전트로 vault의 hostname을 확인하세요.',
          ['ssh-add .ssh/team', 'ssh vault hostname'],
          vkey,
          all(
            keys('team'),
            remote('vault', 'vault', 'hostname', (e) => e.used === 'team' && !e.key),
          ),
        ],
        [
          '키 교체 후 연결',
          'test를 내리고 team으로 교체한 뒤 vault의 report를 원격 조회하세요.',
          ['ssh-add -d .ssh/test', 'ssh-add .ssh/team', 'ssh vault cat report'],
          ['ssh-add .ssh/team', 'ssh vault cat report'],
          all(
            keys('team'),
            remote('vault', 'ok vault', 'cat', (e) => !e.key),
          ),
          { keys: ['test'] },
        ],
        [
          '일회용 인증 세션',
          '에이전트로 vault의 hostname을 조회한 후 키를 모두 내려 재접속 거절을 확인하세요.',
          ['ssh-add .ssh/team', 'ssh vault hostname', 'ssh-add -D', 'ssh vault hostname'],
          ['ssh-add .ssh/team', 'ssh vault hostname', 'ssh-add -D'],
          all(
            keys(),
            timeline(
              (e) => e.kind === 'remote' && e.name === 'vault' && !e.key && e.used === 'team',
              (e) => e.kind === 'error' && e.message.includes('Permission'),
            ),
          ),
        ],
      ),
    ],
  ],
  [
    '중급',
    '원격 명령과 결과 수집',
    '표준 출력과 파일 리다이렉션을 사용한다',
    [
      row(
        '출력 방향',
        'ssh · > · >>',
        '따옴표 안의 리다이렉션은 원격 셸이, 밖의 리다이렉션은 로컬 셸이 처리합니다.',
        [
          '로컬 수집',
          'web의 report를 단일 원격 명령으로 읽고 local의 latest로 저장하세요.',
          fetch + ' > latest',
          "ssh web 'cat report > latest'",
          all(saved('latest', 'ok web'), remote('web', 'ok web', 'cat')),
        ],
        [
          '서버 내부 기록',
          'web 내부에서 report를 읽어 같은 서버의 logs/check에 저장하세요.',
          "ssh web 'cat report > logs/check'",
          fetch + ' > latest',
          body('web', 'logs/check', 'ok web'),
        ],
        [
          '합본과 원본 분리',
          'web에서 info와 report 순으로 logs/sum을 만들고 같은 본문을 local의 out/sum에도 남기세요.',
          ["ssh web 'cat info report > logs/sum'", 'ssh web cat logs/sum > out/sum'],
          'ssh web cat info report > out/sum',
          all(body('web', 'logs/sum', 'web\nok web'), saved('out/sum', 'web\nok web')),
        ],
      ),
      row(
        '출력 가공',
        'ssh · grep · cut · sort',
        '원격 출력에 로컬 파이프를 연결해 필요한 열이나 행을 골라낼 수 있습니다.',
        [
          '파일명 필터',
          'web live의 목록을 원격으로 받아 이름이 app인 행만 local의 match에 저장하세요.',
          'ssh web ls live | grep app > match',
          'ssh web ls live > match',
          all(
            saved('match', 'app'),
            has('remote', (e) => e.runs.includes('ls')),
          ),
        ],
        [
          '호스트 열 추출',
          'web report에서 호스트 이름만 추출해 local의 name에 저장하세요.',
          fetch + " | cut -d ' ' -f2 > name",
          fetch + ' > name',
          all(
            saved('name', 'web'),
            has('remote', (e) => e.runs.includes('cat')),
          ),
        ],
        [
          '여러 서버 정렬',
          'web과 blue에서 report를 원격 조회해 두 행을 오름차순으로 정렬한 결과만 local의 summary에 저장하세요.',
          [fetch + ' > temp', sshBlue + ' cat report >> temp', 'sort temp > summary'],
          [fetch + ' > summary', sshBlue + ' cat report >> summary'],
          all(
            remote('web', 'ok web', 'cat'),
            remote('blue', 'ok blue', 'cat'),
            saved('summary', 'ok blue\nok web'),
          ),
        ],
      ),
      row(
        '종료 상태',
        'ssh · $? · && · ||',
        '원격 명령이 성공하면 0을 돌려줍니다. 실패한 경우에만 || 오른쪽이 실행됩니다.',
        [
          '실패 코드 기록',
          'web에서 없는 missing을 cat으로 읽고 종료 코드 1을 local의 status에 남기세요.',
          ['ssh web cat missing', 'echo $? > status'],
          [fetch, 'echo $? > status'],
          all(
            has('remote', (e) => e.status === 1),
            saved('status', '1'),
          ),
        ],
        [
          '실패 시 대체 경로',
          'web의 missing을 읽다가 실패하면 원격 report를 대신 읽어 local의 fallback에 저장하세요.',
          'ssh web cat missing || ssh web cat report > fallback',
          fetch + ' > fallback',
          all(
            has('remote', (e) => e.status === 1),
            remote('web', 'ok web', 'cat'),
            saved('fallback', 'ok web'),
          ),
        ],
        [
          '원격 실패 후 재실행',
          'web in/flag 조회 실패를 확인하고 서버에 ready 한 줄을 기록한 후 재조회해 local proof에 저장하세요.',
          ['ssh web cat in/flag', "ssh web 'echo ready > in/flag'", 'ssh web cat in/flag > proof'],
          ["ssh web 'echo ready > in/flag'", 'ssh web cat in/flag > proof'],
          all(
            body('web', 'in/flag', 'ready'),
            saved('proof', 'ready'),
            timeline(
              (e) => e.kind === 'remote' && e.status === 1,
              (e) => e.kind === 'remote' && e.out === 'ready\n',
            ),
          ),
        ],
      ),
    ],
  ],
  [
    '중급',
    '점프 서버와 경유 경로',
    '대상 서버와 중계 서버를 구분한다',
    [
      row(
        '경유 접속',
        'ssh -J · ProxyJump',
        '실습망의 db와 app은 gate를 통해서만 연결됩니다. -J 뒤에 중계 서버를 지정합니다.',
        ['중계 서버 확인', 'gate에서 hostname을 실행하세요.', 'ssh gate hostname', use, host('gate')],
        ['내부 서버 대화형 접속', 'gate를 경유해 db 세션에 머무르세요.', sshDB, 'ssh gate', at('db')],
        [
          '경로 검증',
          'db 직접 연결이 시간 초과되는 것을 확인한 뒤 gate를 통해 db의 이름을 조회하세요.',
          ['ssh db hostname', sshDB + ' hostname'],
          sshDB + ' hostname',
          all(error('timed out'), host('db')),
        ],
      ),
      row(
        '상시 경유 별칭',
        'ProxyJump · ssh -G',
        'Host 블록에 ProxyJump gate를 넣으면 해당 별칭에 자동으로 중계 서버가 붙습니다.',
        [
          '경로 미리보기',
          '-G로 db에 gate 경유가 적용될지 확인하세요.',
          'ssh -G -J gate db',
          'ssh -G db',
          has('config', (e) => e.jump === 'gate' && e.name === 'db'),
        ],
        [
          '내부 별칭 등록',
          'store라는 별칭이 gate를 통해 db에 연결되게 구성하고 별칭으로 hostname을 조회하세요.',
          [conf('store', 'db', ' ProxyJump gate\\n'), 'ssh store hostname'],
          sshDB + ' hostname',
          using('db', 'store'),
        ],
        [
          '공통 규칙',
          'app과 db에 -J를 매번 입력하지 않도록 설정하고 두 이름을 각각 조회하세요.',
          [
            "printf 'Host app db\\n ProxyJump gate\\n' > .ssh/config",
            'ssh app hostname',
            'ssh db hostname',
          ],
          ['ssh -J gate app hostname', sshDB + ' hostname'],
          all(host('app'), host('db'), (s) => file(s, '.ssh/config')?.includes('gate')),
        ],
      ),
      row(
        '중계 파일 전송',
        'scp -J · ssh -J',
        'scp도 -J로 중계를 지정할 수 있습니다. 서버 이름과 목적지 사이에 콜론을 넣습니다.',
        [
          '경유 다운로드',
          'db의 report를 out/db로 전송하세요.',
          'scp -J gate db:report out/db',
          'scp gate:report out/db',
          get('out/db', 'ok db', 'db'),
        ],
        [
          '경유 업로드 검증',
          'app 서버 in에 note를 전송하고 app에서 읽어 확인하세요.',
          ['scp -J gate note app:in/', 'ssh -J gate app cat in/note'],
          'scp -J gate note app:in/',
          all(put('in/note', 'local only', 'app'), remote('app', 'local only', 'cat')),
        ],
        [
          '중계 대상 구분',
          'db와 app에서 report를 out/db, out/app에 각각 내려받고 gate의 보고서는 보존하세요.',
          ['scp -J gate db:report out/db', 'scp -J gate app:report out/app'],
          ['scp -J gate db:report out/db', 'scp gate:report out/app'],
          all(get('out/db', 'ok db', 'db'), get('out/app', 'ok app', 'app')),
        ],
      ),
    ],
  ],
  [
    '중급',
    '로컬 포트 전달',
    '중계 경로와 서비스의 포트를 구분한다',
    [
      row(
        '전달 경로',
        'ssh -fN -L',
        '-fN -L 로컬포트:대상:서비스포트 형식으로 가상 연결을 유지합니다. 실습에서는 루프백에서만 접근합니다.',
        [
          '웹 포트 연결',
          'local의 9000을 web을 통해 web의 8080에 연결하세요.',
          forward,
          forward.replace('8080', '8000'),
          tunnel(9000, 'web:8080'),
        ],
        [
          '내부 서비스 연결',
          'gate를 통해 9001을 app의 8000에 연결하세요.',
          gateway,
          gateway.replace('8000', '8080'),
          tunnel(9001, 'app:8000'),
        ],
        [
          '독립된 두 경로',
          '9000은 web:8080에, 9001은 app:8000에 동시에 연결하세요.',
          [forward, gateway],
          [forward, gateway.replace('9001', '9000')],
          all(tunnel(9000, 'web:8080'), tunnel(9001, 'app:8000')),
        ],
      ),
      row(
        '서비스 응답 확인',
        'curl · ssh -L',
        '전달을 설정한 뒤 curl http://localhost:포트/health로 실제 연결된 가상 서비스의 응답을 관찰합니다.',
        [
          '웹 응답',
          '9000으로 web:8080에 연결하고 /health를 조회하세요.',
          [forward, test],
          forward,
          probe(9000, 'web:8080'),
        ],
        [
          '응답 보관',
          '9001을 app:8000에 연결하고 /health 응답을 local의 result에 저장하세요.',
          [gateway, testApp + ' > result'],
          [gateway, testApp],
          all(probe(9001, 'app:8000'), saved('result', 'app:8000 OK')),
        ],
        [
          '상태 합본',
          'web:8080과 app:8000을 각각 9000, 9001로 열고 /health 응답을 이 순서로 local의 all에 남기세요.',
          [forward, gateway, test + ' > all', testApp + ' >> all'],
          [forward, gateway, test + ' > all', testApp + ' > all'],
          all(probe(9000, 'web:8080'), probe(9001, 'app:8000'), saved('all', 'web:8080 OK\napp:8000 OK')),
        ],
      ),
      row(
        '연결 충돌 진단',
        'ssh -L · curl -f',
        '같은 로컬 번호를 중복 사용할 수 없습니다. 현재 전달 표에서 점유 여부와 최종 대상 포트를 모두 확인하세요.',
        [
          '점유 포트 우회',
          '기존 9000을 유지하고 app:8000을 9001로 연결하세요.',
          gateway,
          gateway.replace('9001', '9000'),
          all(tunnel(9000, 'web:8080'), tunnel(9001, 'app:8000')),
          { tunnels: { 9000: 'web:8080' } },
        ],
        [
          '서비스 포트 교정',
          '이미 있는 9001의 /health 실패를 확인하고 app:8000을 9002로 새로 연결해 조회하세요.',
          [testApp, gateway.replace('9001', '9002'), testApp.replace('9001', '9002')],
          [testApp, gateway.replace('9001', '9002')],
          all(error('upstream'), probe(9002, 'app:8000')),
          { tunnels: { 9001: 'app:8080' } },
        ],
        [
          '기존 연결 보호',
          '기존 두 연결을 지키며 gate를 통해 db:8081을 9002로 연결하고 세 경로의 /health를 모두 확인하세요.',
          ['ssh -fN -L 9002:db:8081 gate', test, testApp, 'curl http://localhost:9002/health'],
          ['ssh -fN -L 9002:db:8081 gate', 'curl http://localhost:9002/health'],
          all(probe(9000, 'web:8080'), probe(9001, 'app:8000'), probe(9002, 'db:8081')),
          { tunnels: { 9000: 'web:8080', 9001: 'app:8000' } },
        ],
      ),
    ],
  ],

  [
    '고급',
    '접속 실패 원인 진단',
    '접속 오류와 원격 명령 실패를 구분한다',
    [
      ...[
        [
          '이름과 경로',
          'ssh -v · -G',
          '-v는 연결 진단을 표시합니다. 이름 해석과 통신 시간 초과는 다른 단계입니다.',
          'ssh -v wbe hostname',
          'resolve hostname',
          use,
          host('web'),
          'wbe 오타를 진단하고 web',
          'web',
        ],
        [
          '포트와 사용자',
          'ssh -v -p · -l',
          '연결 거부는 포트와 서비스부터 점검합니다. 인증 거절은 연결 후 계정과 키를 점검합니다.',
          'ssh -v deploy@blue hostname',
          'refused',
          sshBlue + ' hostname',
          host('blue'),
          'deploy@blue 기본 포트 거절을 확인하고 blue',
          'blue',
        ],
        [
          '키와 인증',
          'ssh -v -i · ssh-add',
          '먼저 계정과 허용된 키를 확인하고 개인키 파일과 에이전트 중 적절한 방법으로 인증하세요.',
          'ssh -v -i .ssh/test vault hostname',
          'Permission',
          vkey,
          keyUsed('team', 'vault'),
          'vault에서 test 인증 거절을 확인하고 team으로 vault',
          'vault',
        ],
      ].map(([title, flags, hint, fail, msg, correct, judge, problem, n], i) => {
        const different = [
          'ssh -v db hostname',
          'ssh -v -p 2222 blue hostname',
          'ssh -v -i .ssh/team vault hostname',
        ][i]
        const fix = [sshDB + ' hostname', sshBlue + ' hostname', vkey][i]
        const issue = ['timed out', 'Permission', 'UNPROTECTED'][i]
        const setup = i === 2 ? { badKey: true, intro: 'team 키의 권한이 과도합니다.' } : {}
        const target = ['db', 'blue', 'vault'][i]
        const correctSteps = [...(i === 2 ? ['chmod 600 .ssh/team'] : []), fix]
        return row(
          title,
          flags,
          hint,
          [
            title + ' 오류 확인',
            problem + '의 hostname을 확인하세요. 첫 실패는 상세 모드로 관찰하세요.',
            [fail, correct],
            correct,
            all(
              has('error', (e) => e.verbose && e.message.includes(msg)),
              judge,
            ),
          ],
          [
            title + ' 조건 변경',
            [
              'db의 직접 접속 시간 초과를 관찰하고 중계로 이름을 조회하세요.',
              'blue의 2222 포트에서 기본 계정의 거절을 확인하고 올바른 계정으로 이름을 조회하세요.',
              'team 파일로 vault 접속 시 권한 거절을 관찰하세요. 600으로 수리한 뒤 이름을 조회하세요.',
            ][i],
            [different, ...correctSteps],
            correctSteps,
            all(error(issue), host(target), i === 2 ? mode('local', '.ssh/team', 0o600) : () => true),
            setup,
          ],
          [
            title + ' 복구 증거',
            problem +
              '의 report를 원격으로 수집하세요. 실패의 종료 코드와 성공한 report를 순서대로 local의 evidence에 남기세요.',
            [fail, 'echo $? > evidence', correct.replace('hostname', 'cat report') + ' >> evidence'],
            [fail, correct.replace('hostname', 'cat report') + ' > evidence'],
            all(error(msg), saved('evidence', '255\nok ' + n), remote(n, 'ok ' + n, 'cat')),
          ],
        )
      }),
    ],
  ],
  [
    '고급',
    '호스트 신뢰와 서버 이전',
    '호스트 키와 로그인 키를 구분한다',
    [
      row(
        '신뢰 목록 조회',
        'ssh-keygen -F · known_hosts',
        'ssh-keygen -F 대상은 로컬 등록 항목을 찾습니다. 기본 외 포트는 [서버]:포트로 조회합니다.',
        [
          '등록 여부 확인',
          'web의 등록 키를 조회하세요.',
          'ssh-keygen -F web',
          'ssh -G web',
          known('web'),
        ],
        [
          '포트 포함 조회',
          'blue의 2222 포트 등록 키를 조회하세요.',
          "ssh-keygen -F '[blue]:2222'",
          'ssh-keygen -F blue',
          known('[blue]:2222'),
        ],
        [
          '교체 전 대조',
          'web의 등록 키와 trusted에서 확인한 web 행을 조회하고 두 행을 이 순서로 diffkeys에 저장하세요.',
          ['ssh-keygen -F web > diffkeys', 'grep "^web " trusted >> diffkeys'],
          'ssh-keygen -F web > diffkeys',
          all(
            known('web'),
            saved('diffkeys', 'web ssh-ed25519 LAB-old-web\nweb ssh-ed25519 LAB-host-web'),
          ),
          repair(),
        ],
      ),
      ...['web', 'blue'].map((n, i) => {
        const id = i ? '[blue]:2222' : 'web',
          remove = "ssh-keygen -R '" + id + "'"
        const append =
          (i ? "grep -F '[blue]:2222 ' trusted" : "grep '^web ' trusted") + ' >> .ssh/known_hosts'
        const command = i ? sshBlue + ' hostname' : use
        const trust = (s) =>
          file(s, '.ssh/known_hosts')
            ?.split('\n')
            .includes(id + ' ssh-ed25519 LAB-host-' + n) &&
          !file(s, '.ssh/known_hosts').includes('LAB-old-' + n)
        const missing = i ? { missing: true } : { noTrust: 'web' }
        return row(
          n + ' 키 갱신',
          'ssh-keygen -R · -F · grep',
          '관리자가 제공한 trusted에서 해당 행만 사용하세요. -R은 지정된 이전 등록을 제거합니다. 나머지 키는 유지합니다.',
          [
            n + ' 첫 등록',
            n + '의 미등록 키를 trusted에서 선별해 추가하고 hostname을 확인하세요.',
            [append, command],
            command,
            all(trust, host(n)),
            { ...missing, intro: n + ' 키가 없습니다. trusted에 검증된 키만 들어 있습니다.' },
          ],
          [
            n + ' 교체 승인 반영',
            n + '의 변경 경고를 먼저 확인한 뒤 이전 항목을 대체하고 hostname을 조회하세요.',
            [command, remove, append, command],
            [command, append, command],
            all(error('CHANGED'), trust, host(n)),
            repair(n),
          ],
          [
            n + ' 이전 후 검증',
            n +
              '의 이전 항목을 -F로 조사하고 교체하세요. 해당 서버에서 report를 조회해 local의 audit에 남기세요.',
            [
              "ssh-keygen -F '" + id + "'",
              remove,
              append,
              command.replace('hostname', 'cat report') + ' > audit',
            ],
            [remove, append, command.replace('hostname', 'cat report') + ' > audit'],
            all(known(id), trust, saved('audit', 'ok ' + n), remote(n, 'ok ' + n, 'cat')),
            repair(n),
          ],
        )
      }),
    ],
  ],
  [
    '고급',
    '여러 서버 배포와 복구',
    '원격 상태를 확인하며 기존 자료를 지킨다',
    [
      row(
        '원격 사본 보관',
        'scp -p · ssh · diff',
        '이전 버전을 서버별로 구분해 로컬 out에 보관합니다. 설정 파일은 전송 대상에서 제외합니다.',
        [
          '기존 버전 보관',
          'web live/app을 out/prev로 내려받고 원격본도 유지하세요.',
          'scp web:live/app out/prev',
          'scp web:info out/prev',
          all(get('out/prev', 'v1'), restored('web')),
        ],
        [
          '두 사본 비교',
          'web과 blue의 live/app을 각각 out/w, out/b에 보관하고 diff로 일치 여부를 확인하세요.',
          ['scp web:live/app out/w', 'scp -P 2222 deploy@blue:live/app out/b', 'diff -q out/w out/b'],
          ['scp web:live/app out/w', 'scp -P 2222 deploy@blue:live/app out/b'],
          all(get('out/w', 'v1'), get('out/b', 'v1', 'blue'), output('local', 'diff', '')),
        ],
        [
          '선행 사본과 교체',
          'web의 기존 live/app을 out/prev에 보관한 뒤 release/app만 web에 실행 권한까지 반영하고 원격으로 읽으세요.',
          ['scp web:live/app out/prev', 'scp -p release/app web:live/', 'ssh web cat live/app'],
          ['scp -p release/app web:live/', 'ssh web cat live/app'],
          all(
            get('out/prev', 'v1'),
            mode('web', 'live/app', 0o750),
            body('web', 'live/app', 'version 2'),
            remote('web', 'version 2', 'cat'),
          ),
        ],
      ),
      row(
        '단계적 배포',
        'rsync -avn · --exclude · ssh',
        'prod 별칭은 blue로 연결됩니다. live/.env는 서버 전용입니다. 이전 파일과 변경 후보를 먼저 살핍니다.',
        [
          '단일 서버 사전 검토',
          'web live에 release를 미리 검토한 후 동기화하세요. 서버 .env와 old는 남겨 두세요.',
          [syncWeb.replace('-av', '-avn'), syncWeb],
          syncWeb,
          all(previewed('web'), staged('web'), body('web', 'live/old', 'old')),
        ],
        [
          '검증 후 확대',
          'web에 동기화하고 원격 live/app 본문을 검증한 뒤 prod에도 동기화하세요. 서버별 .env를 보존하세요.',
          [syncWeb, 'ssh web cat live/app', syncBlue],
          [syncWeb, syncBlue],
          all(
            staged('web'),
            staged('blue'),
            timeline(
              (e) => e.kind === 'remote' && e.name === 'web' && e.out === 'version 2\n',
              (e) => e.kind === 'sync' && e.to === 'blue' && !e.dry,
            ),
          ),
          prodSetup(),
        ],
        [
          '재실행 안정성',
          'web과 prod에 각각 미리보기 후 동기화하고 .env를 보존하세요. 두 곳 모두 재실행 시 전송할 항목이 없음을 확인하세요.',
          [syncWeb, syncBlue].flatMap((x) => [x.replace('-av', '-avn'), x, x]),
          [syncWeb, syncBlue],
          all(
            ...['web', 'blue'].flatMap((n) => [
              staged(n),
              previewed(n),
              has('sync', (e) => !e.dry && e.to === n && !e.changes.length),
            ]),
          ),
          prodSetup(),
        ],
      ),
      row(
        '실패 분리와 복구',
        'scp · ssh · rsync',
        'local의 stable은 이전 정상 버전 v1입니다. 복구 대상만 되돌리고 원격에서 내용을 검증하세요.',
        ...['한 파일 복구', '부분 롤백', '양쪽 버전과 설정 검증'].map((t, i) => {
          const revert = 'scp stable web:live/app',
            verify = 'ssh web cat live/app'
          return [
            t,
            [
              'web의 잘못된 live/app만 정상 버전으로 복구하고 원격에서 읽으세요.',
              'web을 정상 버전으로 복구하고 prod에 release를 동기화하세요. 양쪽 .env를 보존하세요.',
              'web은 v1로 복구하고 prod에는 release를 동기화하세요. 두 live/app의 원격 확인 결과를 web부터 local의 versions에 저장하세요. .env는 유지하세요.',
            ][i],
            [
              revert,
              ...(i ? [syncBlue] : []),
              ...(i === 2 ? [verify + ' > versions', 'ssh prod cat live/app >> versions'] : [verify]),
            ],
            i === 0 ? [revert] : [revert, verify],
            all(
              restored('web'),
              body('web', 'live/.env', 'keep'),
              remote('web', 'v1', 'cat'),
              i ? staged('blue') : restored('blue'),
              i === 2
                ? all(saved('versions', 'v1\nversion 2'), remote('blue', 'version 2', 'cat'))
                : () => true,
            ),
            {
              ...prodSetup(),
              broken: true,
              intro: 'web live/app 버전이 잘못됐습니다. stable은 로컬 복구본이며 prod는 blue 별칭입니다.',
            },
          ]
        }),
      ),
    ],
  ],
]
function prodSetup() {
  return {
    config: 'Host prod\n HostName blue\n Port 2222\n User deploy\n',
    intro: 'prod는 blue에 연결되는 별칭입니다. 배포 원본은 local의 release입니다.',
  }
}

export function registerSSH() {
  return course({
    code: 'S',
    name: 'ssh',
    title: 'SSH',
    desc: '가상 서버에 접속하고 키와 별칭을 설정합니다. 파일을 전송하고 배포 오류를 복구하세요.',
    help: '<h3>SSH 가상 서버</h3><p>이 과정에는 실서버나 실제 인증 정보가 필요 없습니다. 키는 LAB 표시가 있는 가상 식별자입니다. local의 .ssh/team과 .ssh/test가 준비되어 있습니다. ssh, ssh-keygen, ssh-copy-id, ssh-add, scp, sftp, rsync의 실습 옵션을 사용합니다. ssh web은 접속, exit은 복귀, ssh web pwd는 일회 실행입니다. 호스트마다 /lab에서 시작합니다. SFTP는 bye로 종료합니다. -fN 전달과 curl은 등록된 실습 주소에만 연결됩니다. 동기화는 본문과 모드를 비교합니다.</p>',
    art: '<rect x="33" y="34" width="70" height="54" rx="6" class="paper"/><path d="M22 96h94M50 50l10 10-10 10m17 1h14M110 53h21" /><rect x="128" y="17" width="51" height="92" rx="8" class="solid"/><path d="M128 46h51m-51 30h51m-40-44h8m-8 29h8m-8 30h8"/>',
    start: sshStart,
    levels,
    preserve: (s, z) => {
      const lost = Object.keys(z.hosts).filter(
        (n) =>
          n !== 'local' &&
          !file(s, '.ssh/authorized_keys', n)?.includes(file(z, '.ssh/authorized_keys', n).trim()),
      )
      const missing = file(z, '.ssh/known_hosts')
        .trim()
        .split('\n')
        .filter((line) => !line.includes('LAB-old-') && !file(s, '.ssh/known_hosts')?.includes(line))
      return [
        protectedFiles(s, z),
        guard(
          '기존 허용 키와 정상 호스트 보존',
          !lost.length && !missing.length && file(s, '.ssh/team') === file(z, '.ssh/team'),
          [...lost, ...missing].join(' ') || '정상 키 목록',
          '기존 승인 목록은 유지하고 필요한 행만 갱신하세요.',
        ),
      ]
    },
  })
}
