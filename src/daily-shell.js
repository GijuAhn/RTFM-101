import { lab, machine, tab } from './model.js'
import { check, ran, guard } from './course.js'
import { exercise as task, mode, untouched, view, report } from './option-common.js'
const env = () => {
  const s = lab({
    '.profile': 'export ZONE=west\nexport COLOR=green\n',
    'app.env': 'export ZONE=east\nexport MODE=release\n',
  })
  tab(s).env = { ZONE: 'local', COLOR: 'blue' }
  return s
}
export function register() {
  task(
    'T19-1',
    '이전 작업 폴더로 되돌아가기',
    'cd - · pwd · OLDPWD',
    () => lab({ 'a/work.txt': 'pending\n', 'b/out': 'ready\n' }),
    'a에서 b로 잠시 이동한 뒤 원래 위치로 돌아갈 작업입니다.',
    'a에 들어가고 이웃 폴더 b의 out을 읽으세요. a로 돌아와 현재 위치를 조회하세요. 직전 위치는 b여야 합니다.',
    'cd -는 직전 폴더로 바꿉니다. 현재 위치는 PWD, 직전 위치는 OLDPWD에 들어 있습니다.',
    'b에서 cd ..만 실행하면 /lab에 도착합니다. 마지막 pwd의 출력은 /lab/a입니다.',
    ['cd a', 'cd ../b', 'cat out', 'cd -', 'pwd'],
    ['cd a', 'cd ../b', 'cat out', 'cd ..', 'pwd'],
    (s, z) => [
      check(
        '이웃 폴더 확인과 복귀',
        ran(s, 'cat', (e) => e.cwd === '/lab/b' && e.out === 'ready\n') &&
          tab(s).cwd === '/lab/a' &&
          tab(s).env.OLDPWD === '/lab/b' &&
          ran(s, 'pwd', (e) => e.out === '/lab/a\n'),
        tab(s).cwd,
        '직전 위치와 현재 위치를 비교하세요.',
      ),
      untouched(s, z),
    ],
    '이전 폴더가 저장되어 긴 경로를 다시 입력하지 않고 복귀했습니다. 같은 명령을 한 번 더 쓰면 두 위치가 바뀝니다.',
  )
  task(
    'T19-1a',
    '경로에서 폴더와 확장자 없는 이름 분리',
    'dirname · basename · $(...)',
    () => lab({ 'in box/daily.csv': 'rows\n', target: 'in box/daily.csv\n' }),
    'target에 공백을 포함한 상대 경로가 한 줄 적혀 있습니다.',
    'target을 읽고 첫 줄에는 상위 경로, 둘째 줄에는 .csv를 뺀 파일 이름만 담은 parts를 만드세요.',
    'dirname은 마지막 이름을 제외한 경로를, basename은 디렉터리를 뺀 이름을 돌려줍니다. 두 번째 인자로 접미사를 지울 수 있습니다.',
    '명령 치환 결과가 한 인수로 전달되도록 큰따옴표를 쓰세요.',
    'f="$(cat target)" && dirname "$f" > parts && basename "$f" .csv >> parts',
    'f="$(cat target)" && dirname "$f" > parts && basename "$f" >> parts',
    report('parts', 'in box\ndaily\n'),
    '공백이 포함된 경로를 한 덩어리로 유지하고 마지막 확장자만 제거했습니다.',
  )
  task(
    'T19-1b',
    '고유한 임시 작업 공간 만들기',
    'mktemp -d · cp · 명령 치환',
    () => lab({ plan: 'publish\n' }, ['/tmp/build.keep']),
    '/tmp에 이미 다른 빌드 작업이 있습니다. 새 폴더는 소유자만 접근할 수 있어야 합니다.',
    'mktemp로 /tmp/build. 뒤에 임의 문자 여섯 자가 붙는 임시 폴더를 만들고 plan을 그 아래 복사하세요. 절대 경로 한 줄은 location에 남기세요.',
    'mktemp -d는 X가 들어간 템플릿으로 겹치지 않는 폴더를 만듭니다. 생성 경로는 표준 출력으로 받습니다.',
    '생성 결과를 변수에 담아 파일과 location이 같은 폴더를 가리키게 하세요.',
    'd=$(mktemp -d /tmp/build.XXXXXX) && echo "$d" > location && cp plan "$d/"',
    'd=$(mktemp /tmp/build.XXXXXX) && echo "$d" > location && cp plan "$d/"',
    (s, z) => {
      const h = machine(s),
        d = h.files['/lab/location']?.trim() || ''
      const valid = /^\/tmp\/build\.[a-z0-9]{6}$/i.test(d) && ran(s, 'mktemp', (e) => e.out.trim() === d)
      return [
        check(
          '고유한 700 폴더와 사본',
          valid && h.dirs.includes(d) && mode(h, d) === 0o700 && h.files[d + '/plan'] === 'publish\n',
          d,
          '-d와 템플릿을 확인하세요.',
        ),
        untouched(s, z, valid ? ['location', d, d + '/plan'] : ['location']),
      ]
    },
    'mktemp가 만든 실제 경로로 사본과 기록을 연결했습니다. 미리 고른 고정 이름과 충돌할 위험을 줄입니다.',
  )
  task(
    'T19-2',
    '셸에 내보낸 환경 변수 확인',
    'export · printenv',
    env,
    '현재 ZONE은 local이고 COLOR는 blue입니다.',
    'ZONE을 west로 내보내고 다음 명령의 printenv로 west를 출력하세요. COLOR는 blue로 유지하세요.',
    'export 이름=값은 이후 실행하는 도구가 읽을 수 있게 환경 변수를 설정합니다.',
    'printenv에는 달러 기호 없이 변수 이름을 넘깁니다.',
    ['export ZONE=west', 'printenv ZONE'],
    'env ZONE=west printenv ZONE',
    (s, z) => [
      check(
        '지속적인 ZONE과 조회',
        tab(s).env.ZONE === 'west' && ran(s, 'printenv', (e) => e.out === 'west\n'),
        tab(s).env.ZONE,
        '한 명령에만 값을 주면 이후 환경은 그대로입니다.',
      ),
      guard('COLOR 보존', tab(s).env.COLOR === 'blue', tab(s).env.COLOR),
      untouched(s, z),
    ],
    '현재 셸에서 내보낸 값을 다음 printenv가 읽었습니다. 다른 변수에는 영향이 없습니다.',
  )
  task(
    'T19-2a',
    '한 명령에만 다른 환경 적용',
    'env NAME=value · printenv',
    env,
    '기본 ZONE은 local로 남겨야 하지만 시험 출력에만 east가 필요합니다.',
    'printenv가 일회성 east를 출력한 결과를 trial에 저장하고 나서, 원래 ZONE이 local인지 다시 출력해 확인하세요.',
    'env 이름=값 명령은 그 실행에만 바꾼 환경을 전달합니다.',
    'export로 바꾸고 그대로 두면 다음 명령에도 east가 전달됩니다.',
    ['env ZONE=east printenv ZONE > trial', 'printenv ZONE'],
    ['export ZONE=east', 'printenv ZONE > trial', 'printenv ZONE'],
    (s, z) => {
      const events = s.events.filter((e) => e.type === 'run' && !e.code)
      const i = events.findIndex((e) => ['env', 'printenv'].includes(e.name) && e.out === 'east\n')
      return [
        ...report('trial', 'east\n')(s, z),
        check(
          '시험 후 기본값 재확인',
          i >= 0 &&
            events.slice(i + 1).some((e) => e.name === 'printenv' && e.out === 'local\n') &&
            tab(s).env.ZONE === 'local',
          tab(s).env.ZONE,
          '시험과 원래 환경을 구분하세요.',
        ),
      ]
    },
    '일회성 환경을 사용해 시험 결과를 저장하고 같은 셸의 기본값이 유지됨을 확인했습니다.',
  )
  task(
    'T19-2b',
    '두 설정 파일 병합 후 불필요한 변수 해제',
    'source · . · unset · printenv',
    env,
    '기본 설정 .profile과 앱 설정 app.env의 ZONE이 다릅니다. 앱 설정이 더 우선합니다.',
    '두 설정의 결과를 현재 셸에 반영하세요. COLOR는 기본 설정에서, ZONE은 앱 설정에서 가져오고 MODE는 제거하세요. COLOR와 ZONE 값을 그 순서로 resolved에 저장하세요.',
    'source 또는 점 명령은 현재 셸에서 파일을 읽습니다. 나중 대입이 앞선 값을 덮고 unset은 변수를 없앱니다.',
    'MODE를 빈 문자열로 바꾸는 것과 변수 자체를 해제하는 일은 다릅니다.',
    ['source .profile', 'source app.env', 'unset MODE', 'printenv COLOR ZONE > resolved'],
    ['source app.env', 'source .profile', 'unset MODE', 'printenv COLOR ZONE > resolved'],
    (s, z) => {
      const e = tab(s).env
      return [
        ...report('resolved', 'green\neast\n')(s, z),
        check(
          '우선순위와 MODE 제거',
          e.COLOR === 'green' && e.ZONE === 'east' && !Object.hasOwn(e, 'MODE'),
          [e.COLOR, e.ZONE, e.MODE].join(' '),
          '두 파일의 공통 키와 불필요한 변수를 확인하세요.',
        ),
      ]
    },
    '기본 설정의 COLOR는 살아 있고 ZONE만 앱 설정으로 대체됐습니다. MODE는 현재 셸에서 제거됐습니다.',
  )
  task(
    'T19-3',
    '실행할 명령의 위치 조사',
    'command -v · which · type',
    () => lab({ grep: 'not the command\n' }),
    '현재 폴더에도 grep이라는 파일이 있습니다. 실제 실행 경로를 확인합니다.',
    '셸이 찾는 grep과 sort의 실행 경로를 이 순서로 tools에 저장하세요.',
    'command -v와 which는 검색 경로를 조사합니다. type으로 명령 종류도 볼 수 있습니다.',
    '각 줄에 /usr/bin 아래의 경로만 남겨야 합니다.',
    'command -v grep > tools && command -v sort >> tools',
    'type grep > tools && type sort >> tools',
    report('tools', '/usr/bin/grep\n/usr/bin/sort\n'),
    '작업 폴더의 동명 파일과 검색 경로에서 선택된 명령이 다릅니다. 경로는 가상 실행 환경의 값입니다.',
  )
  task(
    'T19-3a',
    '최근 명령의 순서와 범위 확인',
    'history 3 · pwd · whoami',
    () => lab({ note: 'keep\n' }),
    '명령 기록에는 조회 명령 자체도 포함됩니다. 오래된 입력 하나는 결과에서 제외해야 합니다.',
    'date, pwd, whoami를 차례로 실행한 뒤 history로 최근 세 항목만 출력하세요. 마지막 세 항목은 pwd, whoami, history 조회입니다.',
    'history 뒤의 숫자는 현재 탭에 남은 입력 중 보여 줄 최근 개수입니다.',
    '조회 입력도 한 건입니다. date가 결과에 있으면 범위가 넓습니다.',
    ['date', 'pwd', 'whoami', 'history 3'],
    ['date', 'pwd', 'whoami', 'history 4'],
    (s, z) => [
      ...view(
        'history',
        (e) =>
          Number(e.args[0]) === 3 &&
          /^\s*\d+\s+pwd[ \t]*\n\s*\d+\s+whoami[ \t]*\n\s*\d+\s+history\s+0*3\s*$/.test(e.out) &&
          tab(s).history[parseInt(e.out) - 2]?.trim() === 'date',
        '최근 세 항목',
        '세 명령을 입력한 다음 최근 세 항목을 보세요.',
      )(s, z),
      check(
        '선행 조회',
        ran(s, 'date') && ran(s, 'pwd') && ran(s, 'whoami'),
        tab(s).history.length,
        '최초 조회까지 실행하세요.',
      ),
    ],
    '최근 세 건을 조회하면 첫 명령이 범위에서 빠집니다. 실습실은 탭별로 최근 60개 입력을 저장합니다.',
  )
  task(
    'T19-3b',
    '도구 유무에 따라 대체 명령 선택',
    'command -v · && · || · rg -n',
    () => lab({ events: 'ok\nFAIL upload\nwarn\nFAIL read\n' }),
    '전용 명령 quickscan은 설치돼 있지 않고 rg는 사용 가능합니다.',
    'quickscan을 찾지 못하면 사용 가능한 rg로 FAIL 행과 줄 번호를 fallback에 남기세요. 실행한 대체 명령 경로는 selected에 저장하세요.',
    'command -v의 실패 상태와 ||를 연결하면 없는 명령을 실행하지 않고 대안을 조회할 수 있습니다.',
    'rg -n은 원래 줄 번호를 표시합니다. 경로 기록과 검색 결과를 각자 다른 파일로 보내세요.',
    ['command -v quickscan > selected || command -v rg > selected', 'rg -n FAIL events > fallback'],
    ['command -v quickscan > selected && command -v rg > selected', 'rg FAIL events > fallback'],
    (s, z) => [
      check(
        '대체 경로와 번호가 있는 검색 결과',
        machine(s).files['/lab/selected'] === '/usr/bin/rg\n' &&
          machine(s).files['/lab/fallback'] === '2:FAIL upload\n4:FAIL read\n' &&
          ran(s, 'rg', (e) => e.out === machine(s).files['/lab/fallback']),
        machine(s).files['/lab/fallback'],
        '명령 탐색의 실패와 성공을 구분하세요.',
      ),
      untouched(s, z, ['selected', 'fallback']),
    ],
    '도구 탐색이 실패한 경우에만 대체 경로를 기록하고 실제로 실행 가능한 도구로 줄 번호를 얻었습니다.',
  )
}
