import { lab } from './model.js'
import { exercise, modes, report, view } from './option-common.js'

export function permissions() {
  exercise(
    'T11-1',
    '숨긴 설정의 권한 읽기',
    'ls -la · ls -al',
    () => lab({ 'conf/.token': 'demo\n', 'conf/readme': 'manual\n' }, [], { 'conf/.token': 0o600 }),
    'conf 안에는 안내 파일과 점으로 시작하는 설정이 있습니다. ls는 파일 목록을 보여 줍니다.',
    'ls로 conf 안의 .token과 readme를 한 목록에 표시하세요. 두 파일의 소유자·그룹·기타 권한이 모두 보여야 합니다.',
    '목록에 -a를 붙이면 숨긴 이름이, -l을 붙이면 상세 정보가 나옵니다. 짧은 옵션은 묶어도 됩니다.',
    '첫 글자는 종류이고 그 뒤 세 글자씩이 소유자, 그룹, 기타의 읽기(r)·쓰기(w)·실행(x)입니다.',
    'ls -la conf',
    'ls -l conf',
    view(
      'ls',
      (e) => /^-rw-------\s.*\.token$/m.test(e.out) && /^-rw-r--r--\s.*readme$/m.test(e.out),
      '일반 파일과 숨김 파일의 모드',
      '숨김 항목과 상세 정보가 한 번에 보이도록 하세요.',
    ),
    '.token은 소유자만 읽고 쓸 수 있습니다. readme는 그룹과 다른 사용자에게도 읽기가 열려 있습니다.',
    { alts: [['cd conf', 'ls -al']], bad: [['echo "-rw------- .token"']] },
  )
  exercise(
    'T11-1a',
    '디렉터리 자체의 접근 권한 읽기',
    'ls -ld · ls -d -l',
    () =>
      lab({ 'vault/index': 'alpha\n', 'vault/keys/id': 'xyz\n' }, [], {
        vault: 0o710,
        'vault/keys': 0o700,
      }),
    'vault 안의 파일 목록과 vault 자체의 권한은 서로 다릅니다.',
    'ls로 vault 디렉터리 자체의 상세 정보만 표시하세요. 내부 항목은 출력에서 제외하세요.',
    '-d는 폴더 안으로 들어가지 않고 그 경로 자체를 보여 줍니다. 디렉터리의 x는 경로 통과를 뜻합니다.',
    '출력에 vault로 끝나는 d 행이 있고 index나 keys는 없는지 확인하세요.',
    'ls -ld vault',
    'ls -l vault',
    view(
      'ls',
      (e) => /^drwx--x---\s.*\s(?:.*\/)?vault\/?$/.test(e.out.trim()),
      'vault 한 행의 권한',
      '-d와 상세 표시를 조합하세요.',
    ),
    'vault의 그룹은 이름을 아는 경로를 통과할 수 있지만 디렉터리 목록을 읽을 수 없습니다.',
  )
  exercise(
    'T11-1b',
    '숫자 권한 감사표 만들기',
    'stat -c %a %n',
    () =>
      lab({ 'bin/start': 'run\n', 'bin/config': 'debug=no\n', 'bin/notes': 'temp\n' }, [], {
        'bin/start': 0o750,
        'bin/config': 0o640,
      }),
    'bin의 실행 파일과 설정 파일 두 개만 점검합니다. 결과를 다음 감사에 사용할 수 있도록 저장해야 합니다.',
    'modes.txt에 bin/start, bin/config 순서로 각 파일의 세 자리 8진수 권한과 상대 경로를 한 줄씩 쓰세요. 필드 사이는 공백 하나입니다.',
    'stat -c는 원하는 속성만 출력합니다. %a는 8진수 모드, %n은 전달한 경로입니다.',
    '형식 전체를 따옴표로 묶고 두 대상만 순서대로 지정하세요. 화면에만 출력하면 보고서가 남지 않습니다.',
    "stat -c '%a %n' bin/start bin/config > modes.txt",
    "stat -c '%A %n' bin/* > modes.txt",
    report('modes.txt', '750 bin/start\n640 bin/config\n'),
    '750은 소유자 rwx와 그룹 r-x를, 640은 소유자 rw-와 그룹 r--를 뜻합니다. 숫자로 저장하면 두 정책을 바로 비교할 수 있습니다.',
  )
  exercise(
    'T11-2',
    '숫자로 설정 파일 접근 제한',
    'chmod 640 · chmod u=rw,g=r,o=',
    () => lab({ 'app.conf': 'port=8080\n', 'app.sample': 'port=0\n' }, [], { 'app.conf': 0o666 }),
    'app.conf가 모든 사용자에게 쓰기 가능하고 app.sample은 공개 예시입니다.',
    'app.conf만 소유자는 읽기·쓰기, 그룹은 읽기만, 그 외는 접근 불가로 바꾸세요. 누구도 실행할 수 없어야 합니다.',
    'chmod에서 모드의 세 자리는 소유자, 그룹, 기타 순서입니다. 읽기 4, 쓰기 2, 실행 1을 더해 한 자리를 만듭니다.',
    '소유자 4+2, 그룹 4, 나머지 0입니다. stat -c %a app.conf로 점검하세요.',
    'chmod 640 app.conf',
    'chmod 644 app.conf',
    modes({ 'app.conf': 0o640 }),
    '640은 소유자의 편집 권한과 그룹의 열람 권한만 남깁니다. 권한을 변경해도 파일 내용과 수정 시각은 그대로입니다.',
    { alts: [['chmod u=rw,g=r,o= app.conf']], bad: [['chmod 640 app.*']] },
  )
  exercise(
    'T11-2a',
    '기존 권한을 유지하며 그룹 쓰기 허용',
    'chmod g+w,o-rwx · chmod -v',
    () => lab({ run: 'start\n', 'run.old': 'archive\n' }, [], { run: 0o755, 'run.old': 0o700 }),
    '실행 파일 run을 팀에서 함께 관리합니다. run.old는 보관용입니다.',
    'run의 그룹에 쓰기를 추가하고 기타 사용자의 권한을 모두 제거하세요. 소유자와 그룹의 기존 읽기·실행 권한을 유지하세요.',
    'u는 소유자, g는 그룹, o는 기타 사용자입니다. +와 -로 일부만 조정하고 여러 조건은 쉼표로 연결합니다.',
    '그룹의 x를 지우면 안 됩니다. -v를 붙이면 변경 전후의 모드가 보입니다.',
    'chmod -v g+w,o-rwx run',
    'chmod g=rw,o= run',
    modes({ run: 0o770 }),
    '상대 변경 g+w로 기존 실행 권한을 남겼습니다. o-rwx 또는 o=는 기타 사용자의 권한을 비웁니다.',
    { alts: [['chmod 770 run']] },
  )
  exercise(
    'T11-2b',
    '기준 파일에 맞춰 두 정책 통일',
    'chmod --reference · chmod 750',
    () =>
      lab(
        {
          policy: 'approved\n',
          'bin/import': 'load\n',
          'bin/export': 'dump\n',
          'bin/example': 'sample\n',
        },
        [],
        { policy: 0o750, 'bin/import': 0o777, 'bin/export': 0o600 },
      ),
    '배포 승인 기준은 policy에 있습니다. bin의 두 작업 파일은 현재 서로 다른 모드입니다.',
    'bin/import와 bin/export의 권한을 policy와 같게 맞추세요. 기준 파일과 bin/example을 보존하고 내용은 복사하지 마세요.',
    'chmod --reference=경로는 그 경로의 권한을 여러 대상에 적용합니다. 파일 내용은 변경하지 않습니다.',
    '적용 전후에 stat으로 네 경로를 비교하세요. bin 전체를 지정하면 예시까지 바뀝니다.',
    'chmod --reference=policy bin/import bin/export',
    'chmod --reference=policy bin/*',
    modes({ 'bin/import': 0o750, 'bin/export': 0o750 }),
    '두 파일은 원래 내용과 수정 시각을 유지하고 승인된 모드만 이어받았습니다. 기준을 숫자로 확인해 직접 지정해도 같은 결과입니다.',
  )
  exercise(
    'T11-3',
    '하위 트리에서 그룹 쓰기만 회수',
    'chmod -R g-w · chmod -Rc',
    () =>
      lab({ 'pub/index': 'site\n', 'pub/sub/page': 'link\n', 'pub/.map': 'v1\n', draft: 'note\n' }, [], {
        pub: 0o775,
        'pub/index': 0o664,
        'pub/sub': 0o770,
        'pub/sub/page': 0o660,
        'pub/.map': 0o660,
        draft: 0o660,
      }),
    '배포 폴더 pub에는 중첩 경로와 숨김 파일이 있습니다. draft는 계속 공동 편집해야 합니다.',
    'pub 자체와 모든 하위 항목에서 그룹 쓰기만 제거하세요. 원래의 읽기, 실행, 기타 사용자 권한을 그대로 두세요.',
    '-R은 지정한 디렉터리와 그 아래를 재귀 처리합니다. -c는 실제 모드가 바뀐 항목만 표시합니다.',
    'pub/*로 시작하면 pub 자체와 숨김 파일이 빠집니다. 기존 모드가 서로 다릅니다.',
    'chmod -Rc g-w pub',
    'chmod -R g-w pub/*',
    modes({ pub: 0o755, 'pub/index': 0o644, 'pub/sub': 0o750, 'pub/sub/page': 0o640, 'pub/.map': 0o640 }),
    '디렉터리를 출발점으로 잡아 숨김 파일까지 적용했습니다. g-w는 각 항목에서 그룹 쓰기 비트만 뺍니다.',
  )
  exercise(
    'T11-3a',
    '디렉터리와 실행 파일만 실행 허용',
    'chmod -R g+rX · x와 X 비교',
    () =>
      lab({ 'kit/info': 'notes\n', 'kit/bin/run': 'go\n', 'kit/.env': 'mode=test\n' }, ['kit/empty'], {
        kit: 0o700,
        'kit/bin': 0o700,
        'kit/bin/run': 0o700,
        'kit/info': 0o600,
        'kit/.env': 0o600,
        'kit/empty': 0o700,
      }),
    '소유자 전용 kit 안에 실행 프로그램, 일반 파일, 빈 디렉터리가 섞여 있습니다.',
    '그룹이 kit 전체를 읽고 모든 폴더를 통과하며 기존 프로그램만 실행하도록 하세요. 일반 파일에는 실행 권한을 주지 마세요.',
    '대문자 X는 디렉터리 또는 이미 누군가에게 실행 권한이 있는 파일에만 실행 비트를 적용합니다.',
    '소문자 x는 .env까지 실행 가능하게 만듭니다. 잘못 적용했다면 일반 파일에서 g-x로 먼저 복구하세요.',
    'chmod -R g+rX kit',
    'chmod -R g+rx kit',
    modes({
      kit: 0o750,
      'kit/bin': 0o750,
      'kit/bin/run': 0o750,
      'kit/info': 0o640,
      'kit/.env': 0o640,
      'kit/empty': 0o750,
    }),
    '폴더와 기존 프로그램은 750이 되고 일반 파일은 640이 됐습니다. X가 실행 여부의 차이를 보존했습니다.',
  )
  exercise(
    'T11-3b',
    '혼재된 배포 권한을 최소 범위로 정리',
    'chmod -R u=rwX,g=rX,o=',
    () =>
      lab(
        {
          'release/bin/job': 'run\n',
          'release/settings': 'dev\n',
          'release/.tag': 'test\n',
          'archive/job': 'old\n',
        },
        ['release/out'],
        {
          release: 0o777,
          'release/bin': 0o755,
          'release/bin/job': 0o771,
          'release/settings': 0o666,
          'release/.tag': 0o600,
          'release/out': 0o700,
        },
      ),
    'release에는 과도하게 열려 있는 경로와 소유자만 읽을 수 있는 파일이 섞여 있습니다. archive는 보존 대상입니다.',
    'release 전체에서 폴더와 기존 프로그램은 750, 일반 파일은 640으로 통일하세요. 숨긴 항목과 빈 폴더도 포함합니다.',
    '대상별 =는 해당 범주의 권한을 교체합니다. X는 원래 실행할 수 있던 파일과 디렉터리를 구분할 때 씁니다.',
    '일괄 숫자 지정은 파일 종류를 구분하지 못합니다. 그룹에는 쓰기를, 기타 사용자에게는 모든 접근을 막아야 합니다.',
    'chmod -R u=rwX,g=rX,o= release',
    'chmod -R 750 release',
    modes({
      release: 0o750,
      'release/bin': 0o750,
      'release/bin/job': 0o750,
      'release/out': 0o750,
      'release/settings': 0o640,
      'release/.tag': 0o640,
    }),
    '허용할 비트를 범주별로 지정해 불필요한 권한을 제거했습니다. 원래 실행 가능한 프로그램과 디렉터리만 x가 남습니다.',
    {
      alts: [
        [
          'chmod -R 640 release',
          'chmod 750 release',
          'chmod 750 release/bin release/out',
          'chmod 750 release/bin/job',
        ],
      ],
    },
  )
}
