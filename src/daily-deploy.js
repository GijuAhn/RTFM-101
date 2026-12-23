import { lab, machine, absolute, same } from './model.js'
import { ran, check } from './course.js'
import { abs, exercise as task, report, modes } from './option-common.js'
import { replica } from './options-copying.js'

function permissions() {
  return lab(
    {
      'app/.env': 'hidden\n',
      'app/config': 'config\n',
      'app/bin/start': 'go\n',
      'app/help': 'help\n',
      'app/queue': 'write\n',
    },
    ['app/shared'],
    {
      'app/.env': 0o600,
      'app/config': 0o640,
      'app/bin/start': 0o775,
      'app/help': 0o644,
      'app/queue': 0o662,
      'app/shared': 0o777,
    },
  )
}
function team() {
  const s = lab(
    { 'release/.profile': 'prod\n', 'release/bin/run': 'start\n', notes: 'draft\n' },
    ['release/empty'],
    { release: 0o770, 'release/bin/run': 0o750, 'release/.profile': 0o640 },
  )
  machine(s).owners = absolute({
    release: ['user', 'ops'],
    'release/bin/run': ['user', 'ops'],
    'release/.profile': ['user', 'ops'],
  })
  return s
}
function usage() {
  return lab({
    'cache/thumb/a': 'a'.repeat(2048),
    'cache/debug.log': 'x'.repeat(800),
    'cache/data pack': 'x'.repeat(1024),
    'cache/.env': 'x'.repeat(5000),
  })
}
function table(name, text, command) {
  return (s, z) => [
    ...report(name, text)(s, z),
    check(
      command + ' 실행',
      ran(s, command),
      s.events.filter((e) => e.name === command).at(-1)?.out,
      '명령의 출력을 조사한 뒤 결과 파일을 확인하세요.',
    ),
  ]
}
export function register() {
  task(
    'T22-1',
    '지정한 모드와 정확히 일치하는 파일',
    'find -type f -perm 600 · sort',
    permissions,
    'app에는 600, 640, 644 등 여러 모드가 섞여 있습니다. 숨김 설정도 점검합니다.',
    'find로 모드가 정확히 600인 일반 파일만 찾아 경로를 app/부터 private에 한 줄씩 저장하세요.',
    'find 시작경로 -type f -perm 600은 파일 모드 전체가 600일 때만 일치합니다.',
    '600 앞에 -를 붙이면 지정한 비트 외에 다른 비트가 있어도 통과합니다.',
    'find app -type f -perm 600 > private',
    'find app -type f -perm -600 > private',
    table('private', 'app/.env\n', 'find'),
    '숨김 파일도 경로 탐색에 포함됐습니다. 다른 사용자에게 읽기 권한이 있는 설정은 제외했습니다.',
  )
  task(
    'T22-1a',
    '두 부류 중 하나라도 쓰기를 허용한 파일',
    'find -perm /022 · sort',
    permissions,
    '그룹이나 기타 사용자에게 쓰기를 허용한 파일을 모두 조사합니다. 같은 권한을 가진 폴더도 있습니다.',
    'find로 app에서 그룹 또는 기타 사용자 쓰기 비트가 하나라도 있는 일반 파일만 찾아 경로순으로 review에 기록하세요.',
    '/022는 지정 비트 중 하나라도, -022는 지정한 비트가 모두 있을 때 일치합니다.',
    '공유 디렉터리는 대상이 아닙니다. 그룹만 쓸 수 있는 파일도 목록에 있어야 합니다.',
    'find app -type f -perm /022 | sort > review',
    'find app -type f -perm -022 | sort > review',
    table('review', 'app/bin/start\napp/queue\n', 'find'),
    '그룹만 쓸 수 있는 실행 파일과 두 부류 모두 쓸 수 있는 큐를 포함했습니다. 폴더는 제외했습니다.',
  )
  task(
    'T22-1b',
    '기타 사용자 쓰기 권한만 회수',
    'find -perm -002 -exec · chmod o-w',
    permissions,
    '공유 폴더는 협업에 사용 중입니다. 일반 파일의 기타 사용자 쓰기 권한만 잘못 열렸습니다.',
    'find로 app의 대상 일반 파일을 찾고 기타 사용자 쓰기만 해제하세요. 그룹 권한과 실행 비트, 모든 폴더 및 원본 내용을 지키세요.',
    '권한을 지정해 검색한 뒤 -exec로 각 결과에 같은 변경을 적용할 수 있습니다.',
    '하나의 쓰기 비트가 조건입니다. 전체 트리에 권한을 재설정하면 공유 폴더까지 바뀝니다.',
    'find app -type f -perm -002 -exec chmod o-w {} \\;',
    'find app -perm -002 -exec chmod o-w {} \\;',
    (s, z) => [
      ...modes({ 'app/queue': 0o660 })(s, z),
      check(
        '대상 탐색',
        ran(s, 'find'),
        s.events
          .filter((e) => e.name === 'find')
          .at(-1)
          ?.args.join(' '),
        '검색 범위를 확인하세요.',
      ),
    ],
    '기타 사용자에게 열린 쓰기 비트만 닫았습니다. 같은 권한이 있는 폴더는 그대로입니다.',
    { alts: [['find app -type f -perm -002', 'chmod o-w app/queue']] },
  )
  task(
    'T22-2',
    '팀 소유 파일의 그룹까지 보존',
    'cp -pr · cp -a · stat -c %G',
    team,
    'release 폴더와 그 안의 일부 파일은 기본 그룹 user 대신 ops 그룹에 속합니다. 현재 사용자는 두 그룹 모두에 속합니다.',
    'release를 snapshot으로 복제하세요. 그룹, 소유자, 모드, 수정 시각을 경로별로 유지하고 숨김 항목과 빈 폴더를 포함하세요.',
    'cp -pr은 디렉터리를 재귀 복사하며 허용된 소유권과 권한, 시각을 보존합니다.',
    'stat -c "%U:%G %a %Y %n" release snapshot으로 비교하세요. 모드와 시각만 맞춰도 그룹을 빠뜨릴 수 있습니다.',
    'cp -pr release snapshot',
    'cp -r --preserve=mode,timestamps release snapshot',
    replica([['release', 'snapshot']]),
    '새 사본에서도 ops와 user가 파일별로 구분됩니다. 그룹 권한을 실제로 누가 쓰는지까지 유지했습니다.',
    {
      alts: [['cp -a release snapshot'], ['cp -R --preserve=mode,ownership,timestamps release snapshot']],
    },
  )
  task(
    'T22-2a',
    '덮어쓰기 없이 소유권을 선별 복원',
    'cp -pn · cp -p -n · stat -c %U:%G',
    () => {
      const s = lab({ 'in/config': 'new\n', 'in/run': 'run\n', 'live/config': 'approved\n' }, [], {
        'live/config': 0o600,
        'in/run': 0o750,
      })
      const h = machine(s)
      h.admin = true
      h.owners = absolute({
        'in/config': ['app', 'ops'],
        'in/run': ['app', 'ops'],
        'live/config': ['user', 'ops'],
      })
      return s
    },
    '가상 관리자입니다. live/config는 현장에서 승인한 파일입니다. in에는 다른 소유자의 설정과 누락된 실행 파일이 있습니다.',
    'in의 일반 파일을 live에 반영하되 기존 파일은 소유권을 포함해 손대지 마세요. 새 파일은 원본의 소유자·그룹·모드·수정 시각을 보존하세요.',
    'cp -n이 기존 이름을 건너뛰면 -p로 복제할 속성도 그 파일에 적용되지 않습니다.',
    '설정과 실행 파일의 소유자가 다릅니다. live에 원본 디렉터리 자체가 생기지 않게 하세요.',
    'cp -pn in/* live/',
    'cp -p in/* live/',
    replica([['in/run', 'live/run']]),
    '승인된 설정의 소유자와 내용은 유지됐고 누락된 실행 파일만 app:ops로 복원됐습니다.',
    { bad: [['cp -pn in/* live/', 'chown app:ops live/config']] },
  )
  task(
    'T22-2b',
    '원본과 독립된 링크 구조 복제',
    'cp -a · stat -c %h · readlink',
    () => {
      const s = lab({ 'pkg/data': 'index\n', 'pkg/alias': 'index\n', note: 'keep\n' })
      const h = machine(s)
      h.hard = [['/lab/pkg/data', '/lab/pkg/alias']]
      h.links = absolute({ 'pkg/latest': 'data', 'pkg/next': 'future' })
      return s
    },
    'pkg의 data와 alias는 하드 링크입니다. latest는 data로, next는 아직 없는 future로 연결되는 상대 심볼릭 링크입니다.',
    'pkg를 backup으로 복제하세요. 두 상대 링크의 대상 문자열, 하드 링크 관계, 파일 내용과 모드·시각을 유지하세요. 사본의 파일은 원본과 독립적이어야 합니다.',
    'cp -a는 트리 안에서 같은 파일을 가리키던 하드 링크 관계도 복제합니다. 끊어진 심볼릭 링크는 이름과 대상 문자열을 저장할 수 있습니다.',
    'stat -c "%h %n"과 readlink로 검사하세요. 사본과 원본을 같은 파일에 연결하면 백업도 원본 변경에 영향을 받습니다.',
    'cp -a pkg backup',
    'cp -pr pkg backup',
    (s, z) => {
      const hard = machine(s).hard || []
      const linked = (dir) =>
        hard.some((group) => same(group.slice().sort(), [abs(dir + '/alias'), abs(dir + '/data')]))
      return [
        ...replica([['pkg', 'backup']])(s, z),
        check(
          '원본과 사본에 독립된 하드 링크 쌍',
          linked('pkg') && linked('backup'),
          hard.map((g) => g.join(' = ')).join(' / '),
          '각 트리 안에서만 두 이름이 같은 파일이어야 합니다.',
        ),
      ]
    },
    '원본과 복사본에는 각자 두 이름을 가진 파일이 있습니다. 상대 링크는 각 트리 안의 이름을 참조합니다.',
  )
  task(
    'T22-3',
    '단위가 다른 용량을 내림차순 정렬',
    'du -sh · sort -hr · head -n',
    usage,
    'cache 바로 아래에 파일과 폴더가 섞여 있습니다. 이 실습에서는 내용의 바이트 합계를 사용합니다.',
    'du로 cache의 숨김 항목을 제외한 직속 항목을 각각 요약하세요. 사람이 읽는 단위로 큰 순서 상위 두 줄을 top에 저장하세요.',
    'du -sh는 각 경로의 합계를 표시합니다. sort -h는 단위를 반영하고 -r은 순서를 뒤집습니다.',
    '800바이트는 1.0K보다 작습니다. 하위 폴더 안의 개별 파일이 목록에 중복되지 않아야 합니다.',
    'du -sh cache/* | sort -hr | head -n 2 > top',
    'du -sh cache/* | sort -rn | head -n 2 > top',
    table('top', '2.0K\tcache/thumb\n1.0K\tcache/data pack\n', 'du'),
    '단위까지 비교해 800바이트보다 큰 2.0K와 1.0K 항목을 남겼습니다.',
  )
  task(
    'T22-3a',
    '지정 경로의 합계 한 줄만 추출',
    'du -shc · tail -n 1',
    usage,
    'thumb 폴더와 debug.log만 옮길 계획입니다. 숨김 파일과 다른 큰 파일은 이번 견적에서 제외합니다.',
    'du로 cache/thumb과 cache/debug.log 두 경로만 합산하고 사람이 읽는 단위의 total 행 한 줄을 estimate에 저장하세요.',
    'du -c는 지정한 모든 경로의 합계를 마지막에 한 줄 더 붙입니다.',
    '폴더 자체를 요약하더라도 각 경로의 합과 두 경로를 합친 값은 다릅니다.',
    'du -shc cache/thumb cache/debug.log | tail -n 1 > estimate',
    'du -sh cache/thumb cache/debug.log | tail -n 1 > estimate',
    table('estimate', '2.8K\ttotal\n', 'du'),
    '두 경로만 합산한 결과를 추렸습니다. 나머지 항목 때문에 예상 전송량이 커지지 않았습니다.',
  )
  task(
    'T22-3b',
    '숨김 항목과 공백 경로를 포함해 큰 순서로 추출',
    'du -sh · sort -rh · head · cut -f2',
    usage,
    'cache에는 .env 한 개가 숨겨져 있고 공백이 들어간 파일명도 있습니다. 이 목록은 다음 단계에서 경로로 사용합니다.',
    'du로 cache 직속 항목의 사용량을 조사해 숨김 항목을 포함한 상위 세 경로만 큰 순서대로 targets에 한 줄씩 저장하세요. 크기는 빼고 파일명 안의 공백은 유지하세요.',
    '기본 별표 확장에서 숨김 파일은 제외됩니다. du 출력은 크기와 경로가 탭으로 구분됩니다.',
    '공백 단위로 쪼개면 이름의 뒷부분을 잃습니다. 모든 경로를 포함한 뒤 순위를 구하세요.',
    'du -sh cache/* cache/.env | sort -hr | head -n 3 | cut -f2 > targets',
    "du -sh cache/* cache/.env | sort -hr | head -n 3 | awk '{print $2}' > targets",
    table('targets', 'cache/.env\ncache/thumb\ncache/data pack\n', 'du'),
    '숨김 파일과 공백 경로를 온전히 포함했습니다. 크기는 순위 결정에만 쓰고 경로 목록에서 제외했습니다.',
  )
}
