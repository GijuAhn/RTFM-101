import { lab, machine, same, absolute } from './model.js'
import { check, ran } from './course.js'
import { abs, exercise as task, untouched, view, report, modes, mode, stamp } from './option-common.js'
function ownership(target, assigned) {
  return (s, z) => {
    const a = machine(s),
      b = machine(z)
    const diff = target.filter((k) => !same(a.owners?.[abs(k)], assigned))
    const ok = target.every(
      (k) =>
        a.files[abs(k)] === b.files[abs(k)] &&
        mode(a, abs(k)) === mode(b, abs(k)) &&
        stamp(a, abs(k)) === stamp(b, abs(k)),
    )
    return [
      check(
        '소유자와 그룹',
        !diff.length,
        diff.join(', ') || assigned.join(':'),
        'stat -c "%U:%G %n" 경로로 각 항목을 확인하세요.',
      ),
      check('모드·내용 유지', ok, ok ? '동일' : '변경됨', '권한 비트와 소유권은 별도 속성입니다.'),
      untouched(s, z, target),
    ]
  }
}
export function register() {
  task(
    'T16-1',
    '현재 계정과 소속 그룹 확인',
    'id -un · id -Gn · groups · whoami',
    () => lab({ 'access.txt': 'required group: ops\n' }),
    '가상 계정으로 접속했습니다. 작업 전에 이름과 보조 그룹을 확인해야 합니다.',
    '계정 이름만 한 줄에, 소속 그룹 이름 전체를 별도 줄에 조회하세요. 숫자 ID는 제외하세요.',
    'id -u는 사용자 ID, -G는 모든 그룹 ID입니다. -n은 숫자를 이름으로 바꿉니다.',
    'user 한 줄과 user ops 한 줄을 각각 조회하세요. whoami와 groups도 같은 정보를 제공합니다.',
    ['id -un', 'id -Gn'],
    ['id -u', 'id -G'],
    (s, z) => [
      ...[
        ['user', 'whoami'],
        ['user ops', 'groups'],
      ].map(([wanted, cmd]) =>
        check(
          cmd + ' 조회',
          ['id', cmd].some((name) => ran(s, name, (e) => e.out.trim() === wanted)),
          s.events
            .filter((e) => ['id', cmd].includes(e.name))
            .map((e) => e.out)
            .join(' '),
          '숫자 대신 이름이 보이는지 확인하세요.',
        ),
      ),
      untouched(s, z),
    ],
    'user가 기본 그룹 user와 보조 그룹 ops에 속함을 확인했습니다. 대상 파일의 그룹을 정할 때 사용할 정보입니다.',
    { alts: [['whoami', 'groups']] },
  )
  task(
    'T16-1a',
    '그룹만 바꾸고 소유자와 모드 보존',
    'chgrp · chown :그룹 · stat -c %U %G',
    () => lab({ release: 'v1\n', private: 'draft\n' }, [], { release: 0o640, private: 0o600 }),
    'user 소유의 release를 ops 팀과 공유합니다. user는 ops의 구성원이고 관리자 권한은 없습니다.',
    'release의 그룹만 ops로 변경하세요. 소유자 user, 모드 640, private의 모든 속성은 유지하세요.',
    'chgrp 그룹 경로는 그룹만 변경합니다. chown :그룹 형식도 같은 효과를 냅니다.',
    'chmod로 그룹 읽기를 추가해도 소속 그룹은 바뀌지 않습니다.',
    'chgrp ops release',
    'chmod g+r release',
    ownership(['release'], ['user', 'ops']),
    '기존 그룹 읽기 비트는 그대로지만 그 비트를 적용할 그룹이 ops로 바뀌었습니다.',
    { alts: [['chown :ops release']] },
  )
  task(
    'T16-1b',
    '서비스 트리의 소유권만 일괄 이관',
    'chown -R · chown -Rv',
    () => {
      const s = lab(
        { 'deploy/.config': 'local\n', 'deploy/bin/start': 'go\n', other: 'draft\n' },
        ['deploy/run'],
        { 'deploy/bin/start': 0o750, 'deploy/.config': 0o600 },
      )
      machine(s).admin = true
      return s
    },
    '이 과제에서는 가상 관리자입니다. deploy 아래에는 실행 파일과 숨김 설정, 빈 실행 폴더가 있습니다.',
    'deploy 전체의 소유자를 app, 그룹을 ops로 이관하세요. 경로별 모드와 내용, other의 소유권을 유지하세요.',
    'chown 소유자:그룹은 두 속성을 함께 바꿉니다. -R은 디렉터리 자체와 하위 항목에 적용합니다.',
    '별표로 시작하면 숨김 파일과 최상위 폴더가 남습니다. -v로 처리 경로를 볼 수 있습니다.',
    'chown -Rv app:ops deploy',
    'chown -R app:ops deploy/*',
    ownership(
      ['deploy', 'deploy/.config', 'deploy/bin', 'deploy/bin/start', 'deploy/run'],
      ['app', 'ops'],
    ),
    '실행할 수 있던 파일의 모드와 비공개 설정의 제한을 보존한 채 서비스 계정에 인계했습니다.',
  )
  task(
    'T16-2',
    '파일시스템 여유 공간과 종류 조회',
    'df -hT · df -Th',
    () => lab({ 'logs/events': 'rotate\n' }),
    '이 실습에서 /lab은 제한된 가상 메모리 파일시스템 위에 있습니다.',
    'df로 /lab이 속한 파일시스템의 종류와 용량, 사용량, 여유 공간을 사람이 읽기 쉬운 단위로 출력하세요.',
    'df는 파일시스템 단위의 공간을 보여 줍니다. -h는 크기 단위, -T는 파일시스템 종류를 표시합니다.',
    '표에 tmpfs와 K 단위의 전체 크기와 여유량이 함께 있어야 합니다.',
    'df -hT /lab',
    'df -h /lab',
    view(
      'df',
      (e) => /memfs tmpfs \d+K \d+K \d+K/.test(e.out),
      '종류와 여유량',
      '-h와 -T의 역할을 구분하세요.',
    ),
    'df에서 실습 볼륨 전체의 여유 공간을 확인했습니다. 각 디렉터리 사용량은 du로 따로 확인합니다.',
  )
  task(
    'T16-2a',
    '두 디렉터리의 크기만 요약',
    'du -sh · du -s -h',
    () =>
      lab({
        'logs/app': 'a'.repeat(2048),
        'logs/old/trace': 'b'.repeat(1024),
        'cache/tmp': 'x'.repeat(1024),
      }),
    'logs 아래에 이전 로그가 있고 cache에도 파일이 있습니다. 여기서는 파일 내용의 바이트 합을 사용합니다.',
    'du로 logs와 cache 두 디렉터리의 크기만 한 번에 K 단위로 출력하세요. 하위 항목별 줄은 제외하세요.',
    'du -s는 각 인수의 합계만 출력하고 -h는 사람이 읽는 단위로 바꿉니다.',
    'logs의 합계에는 old의 파일도 포함됩니다. 결과는 두 줄이어야 합니다.',
    'du -sh logs cache',
    'du -ah logs cache',
    view(
      'du',
      (e) =>
        e.out.trim().split('\n').length === 2 &&
        /^3(?:\.0)?K\s+(\.\/)?logs$/m.test(e.out) &&
        /^1(?:\.0)?K\s+(\.\/)?cache$/m.test(e.out),
      '두 경로의 합계',
      '파일별 출력 대신 경로별 합계만 보세요.',
    ),
    'logs는 하위 로그를 포함해 3K이고 cache는 1K입니다. 실습의 합계는 실제 디스크 할당 블록과 다를 수 있습니다.',
  )
  task(
    'T16-2b',
    '큰 파일과 오래된 파일 구별',
    'ls -lhS · ls -lhtr · ls -lt',
    () => {
      const s = lab({ 'out/a': 'a'.repeat(1024), 'out/b': 'b'.repeat(3072), 'out/c': 'c'.repeat(2048) })
      machine(s).mtimes = absolute({
        'out/a': Date.UTC(2024, 3, 5),
        'out/b': Date.UTC(2024, 5, 5),
        'out/c': Date.UTC(2024, 1, 5),
      })
      return s
    },
    'out 안의 큰 파일과 오래된 파일이 서로 다릅니다. 지우기 전에 정렬 기준을 검토합니다.',
    'ls로 out의 상세 목록을 큰 파일부터 한 번, 오래된 파일부터 한 번 출력하세요. 두 목록 모두 크기를 K 단위로 보이세요.',
    '-S는 크기를 큰 순서로, -t는 수정 시각을 최신순으로 정렬합니다. -r로 순서를 뒤집을 수 있습니다.',
    '크기순 첫 항목은 b, 오래된 순 첫 항목은 c입니다. -l과 -h도 같이 지정하세요.',
    ['ls -lhS out', 'ls -lhtr out'],
    ['ls -lhS out', 'ls -lht out'],
    (s, z) => [
      ...['bca', 'cab'].map((order, i) =>
        check(
          i ? '오래된 순' : '큰 순',
          ran(
            s,
            'ls',
            (e) =>
              e.out.match(/K /g)?.length === 3 &&
              e.out
                .trim()
                .split('\n')
                .map((x) => x.at(-1))
                .join('') === order,
          ),
          s.events.filter((e) => e.name === 'ls').at(-1)?.out,
          '크기와 시각, 역순 여부를 확인하세요.',
        ),
      ),
      untouched(s, z),
    ],
    '가장 큰 b와 가장 오래된 c가 달랐습니다. 정리 기준에 맞는 정렬을 먼저 골라야 합니다.',
  )
  task(
    'T16-3',
    '크기가 임계치를 넘는 일반 파일만 찾기',
    'find -type f -size +Nc',
    () => lab({ 'data/a': 'a'.repeat(100), 'data/b': 'b'.repeat(101), 'data/sub/c': 'c'.repeat(190) }),
    'data 아래 파일 크기는 100, 101, 190바이트입니다.',
    '100바이트 초과인 일반 파일 경로만 data/부터 시작하도록 오름차순으로 large에 기록하세요.',
    'find -size의 c는 바이트입니다. +는 초과, -는 미만이며 부호가 없으면 해당 크기를 뜻합니다.',
    '정확히 100바이트인 항목은 대상에서 제외합니다.',
    'find data -type f -size +100c | sort > large',
    'find data -type f -size 100c | sort > large',
    report('large', 'data/b\ndata/sub/c\n'),
    '크기를 바이트로 비교해 단위 반올림을 피했습니다. 경계값인 100은 제외됐습니다.',
  )
  task(
    'T16-3a',
    '오래된 빈 파일만 분리',
    'find -mtime +7 -empty · touch',
    () => lab({ 'tmp/old': '', 'tmp/current': '', 'tmp/notempty': 'ok\n' }, ['tmp/dir']),
    'tmp의 두 빈 파일은 모두 오래된 상태입니다. 이번 실행에서 current를 갱신하고 오래된 빈 파일만 조사합니다.',
    'touch로 tmp/current의 수정 시각을 갱신하고, tmp에서 수정 후 24시간 단위로 7일을 초과한 빈 일반 파일 경로만 stale에 저장하세요.',
    'touch는 기존 내용을 유지하며 시각을 갱신합니다. find -mtime +7은 온전한 24시간 구간이 7개보다 많은 경우입니다.',
    '빈 디렉터리와 내용이 있는 예전 파일을 제외해야 합니다. -type f와 -empty를 함께 사용하세요.',
    ['touch tmp/current', 'find tmp -type f -mtime +7 -empty > stale'],
    ['touch tmp/current', 'find tmp -type f -mtime +7 > stale'],
    (s, z) => [
      check(
        '갱신과 오래된 빈 파일 목록',
        machine(s).files['/lab/tmp/current'] === '' &&
          stamp(machine(s), '/lab/tmp/current') > stamp(machine(z), '/lab/tmp/current') &&
          machine(s).files['/lab/stale'] === 'tmp/old\n',
        machine(s).files['/lab/stale'],
        '내용과 시각을 모두 확인하세요.',
      ),
      untouched(s, z, ['stale', 'tmp/current']),
    ],
    '같은 크기와 이름 유형이어도 현재 시각에 갱신된 파일은 제외됩니다. 빈 디렉터리도 목록에서 빠졌습니다.',
  )
  task(
    'T16-3b',
    '검색된 파일마다 권한 변경',
    'find -exec · chmod 600 · {}',
    () =>
      lab(
        {
          'in/a.key': 'a\n',
          'in/nested/key file.key': 'b\n',
          'in/a.key.bak': 'copy\n',
          'out/v.key': 'v\n',
        },
        ['in/dir.key'],
      ),
    '서로 다른 깊이의 경로에 공백이 포함된 이름과 확장자가 비슷한 폴더가 섞여 있습니다.',
    'in 아래 이름이 .key로 끝나는 일반 파일의 모드만 600으로 바꾸세요. 백업과 디렉터리, out은 유지하세요.',
    'find의 -exec에서 {} 자리에 발견한 각 경로가 들어갑니다. 마지막 세미콜론은 셸이 해석하지 않도록 이스케이프합니다.',
    '최상위의 별표만으로는 nested 안을 처리하지 못합니다. 폴더 이름은 일치해도 대상에서 빼세요.',
    "find in -type f -name '*.key' -exec chmod 600 {} \\;",
    'chmod 600 in/*.key',
    modes({ 'in/a.key': 0o600, 'in/nested/key file.key': 0o600 }),
    '검색 결과의 경로가 하나씩 인수로 전달되어 중첩 경로와 공백이 있어도 해당 파일만 변경됐습니다.',
    { alts: [["find in -type f -name '*.key' -print0 | xargs -0 chmod 600"]] },
  )
}
