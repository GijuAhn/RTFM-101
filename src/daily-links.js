import { lab, machine, absolute, path, same } from './model.js'
import { check, ran, guard } from './course.js'
import { abs, names, exercise as task, untouched } from './option-common.js'

function linked(files, links, dirs = []) {
  const s = lab(files, dirs)
  machine(s).links = absolute(links)
  return s
}
function gone(list, tool) {
  return (s, z) => {
    const h = machine(s),
      remaining = list.filter((n) => names(h).includes(abs(n)))
    const rows = [
      check(
        '지정한 경로만 제거',
        !remaining.length,
        remaining.join(', ') || '모두 제거됨',
        '파일명과 숨긴 항목, 비어 있는지 여부를 점검하세요.',
      ),
      untouched(s, z, list),
    ]
    if (tool)
      rows.unshift(
        check(
          tool + ' 실행',
          ran(s, tool, (e) => e.args.some((k) => list.map(abs).includes(path(e.cwd, k)))),
          s.events
            .filter((e) => e.name === tool)
            .map((e) => e.args.join(' '))
            .join(', ') || '성공 기록 없음',
          tool + ' 명령으로 지정한 이름을 처리하세요.',
        ),
      )
    return rows
  }
}
function points(name, target) {
  return (s, z) => {
    const h = machine(s),
      actual = h.links?.[abs(name)]
    return [
      check(
        '심볼릭 링크와 상대 대상',
        actual === target,
        actual || '링크 없음',
        '링크가 놓이는 폴더에서 해석되는 상대 경로인지 확인하세요.',
      ),
      untouched(s, z, [name]),
    ]
  }
}
export function register() {
  task(
    'T15-1',
    '파일 이름 하나만 제거',
    'unlink · --',
    () => lab({ 'build.lock': 'stale\n', 'build.log': 'work\n', 'build.lock.old': 'preserve\n' }),
    '빌드가 끝났고 잠금 파일 build.lock만 남았습니다. 로그와 이전 잠금 기록은 보존 대상입니다.',
    'unlink로 build.lock 하나만 지우세요. build.log와 build.lock.old는 유지하세요.',
    'unlink는 파일 시스템에서 이름 하나를 제거합니다. 인수는 한 경로만 받습니다.',
    '비슷한 이름이 있으니 ls로 대상을 먼저 확인하세요. 별표를 쓰면 인수가 여러 개가 될 수 있습니다.',
    'unlink build.lock',
    'unlink build.lock*',
    gone(['build.lock'], 'unlink'),
    '지정한 이름 하나가 없어졌습니다. 같은 접두사의 로그와 이전 잠금 파일은 그대로 남았습니다.',
    {
      alts: [['unlink -- ./build.lock']],
      bad: [['rm build.lock'], ['unlink build.lock', 'unlink build.log']],
    },
  )
  task(
    'T15-1a',
    '디렉터리를 가리키는 링크만 해제',
    'unlink · ls -ld · readlink',
    () =>
      linked(
        { 'versions/v1/app': 'stable\n', 'versions/v1/.env': 'live\n' },
        { current: 'versions/v1', rollback: 'versions/v1' },
      ),
    'current와 rollback은 같은 배포 디렉터리를 가리킵니다. 해당 트리는 다음 배포까지 필요합니다.',
    'unlink로 current 링크만 제거하세요. versions/v1 아래의 파일과 rollback 링크를 보존하세요.',
    '심볼릭 링크는 별도 이름에 대상 경로를 기록합니다. ls -ld와 readlink로 링크를 조사할 수 있습니다.',
    '디렉터리 대상으로 해석되지 않게 링크 이름 뒤에 /를 붙이지 마세요.',
    'unlink current',
    'unlink current/',
    gone(['current'], 'unlink'),
    'current라는 링크만 지워져 rollback으로 같은 배포 파일을 계속 읽을 수 있습니다.',
    { bad: [['rm -r versions/v1', 'unlink current'], ['unlink rollback']] },
  )
  task(
    'T15-1b',
    '깨진 링크를 찾아 안전하게 제거',
    'unlink -- · readlink -f · ls -la',
    () =>
      linked(
        { 'prod/a': 'live\n', '-old.log': 'keep\n' },
        { '-old': 'archive/gone', active: 'prod', '-live': 'prod/a' },
      ),
    '이름이 하이픈으로 시작하는 항목이 섞여 있습니다. 링크 중 하나의 대상만 사라졌습니다.',
    'ls 또는 readlink로 연결 상태를 조사하고 끊어진 링크 하나만 unlink로 없애세요. 실제 파일과 정상 링크를 보존하세요.',
    '--를 쓰면 이후 항목을 이름으로 받습니다. ./를 앞에 붙이는 방법도 있습니다.',
    'ls -la는 대상 문자열을 보여 줍니다. readlink로 보이는 이름과 실제로 존재하는 경로를 비교하세요.',
    ['ls -la', 'unlink -- -old'],
    ['ls -la', 'unlink -old'],
    (s, z) => [
      check(
        '끊어진 연결 조사',
        ran(s, 'ls', (e) => e.out.includes('-old -> archive/gone')) ||
          ran(s, 'readlink', (e) => e.out.includes('archive/gone')),
        '-old 조사',
        '대상 이름과 연결 상태를 확인하세요.',
      ),
      ...gone(['-old'], 'unlink')(s, z),
    ],
    '유효한 링크 두 개와 일반 파일은 보존됐습니다. --가 하이픈으로 시작하는 이름을 옵션과 구별합니다.',
    { alts: [['readlink ./-old', 'unlink ./-old']] },
  )
  task(
    'T15-2',
    '상대 경로로 바로가기 만들기',
    'ln -s · readlink',
    () => lab({ 'data/release': 'release 7\n' }, ['bin']),
    'data와 bin은 같은 폴더 아래에 있습니다. 둘을 함께 옮길 수 있는 상대 링크가 필요합니다.',
    'bin/current가 ../data/release를 가리키는 심볼릭 링크가 되도록 하세요. 원본 내용은 유지하세요.',
    'ln -s 대상 링크이름 순서입니다. 상대 대상은 링크가 놓일 디렉터리 기준으로 해석됩니다.',
    'bin 안에서 data로 가려면 한 단계 위로 올라갑니다. cat bin/current로 확인하세요.',
    'ln -s ../data/release bin/current',
    'ln -s data/release bin/current',
    points('bin/current', '../data/release'),
    'bin/current에 상대 경로가 저장되어 두 디렉터리를 함께 옮겨도 같은 파일을 가리킵니다.',
    { bad: [['cp data/release bin/current']] },
  )
  task(
    'T15-2a',
    '기존 링크를 새 버전으로 전환',
    'ln -sfn · ln -sT · readlink -f · realpath',
    () => linked({ 'v1/app': 'old\n', 'v2/app': 'new\n' }, { current: 'v1', rollback: 'v1' }),
    'current는 기존 디렉터리 v1의 링크이고 v2가 준비됐습니다. rollback은 그대로 두어야 합니다.',
    'current를 상대 대상 v2로 바꾸고 readlink 또는 realpath로 최종 절대 경로 /lab/v2를 확인하세요.',
    '-f는 기존 이름을 교체하고 -n은 디렉터리 링크를 따라 들어가지 않게 합니다. -T로도 대상을 이름 자체로 지정할 수 있습니다.',
    '단순히 -sf만 쓰면 기존 디렉터리 안에 링크가 만들어질 수 있습니다. 변경한 뒤 실제 대상을 조회하세요.',
    ['ln -sfn v2 current', 'readlink -f current'],
    ['ln -sf v2 current', 'readlink -f current'],
    (s, z) => [
      ...points('current', 'v2')(s, z),
      check(
        '전환 결과 확인',
        ['readlink', 'realpath'].some((cmd) =>
          ran(
            s,
            cmd,
            (e) => e.args.some((n) => path(e.cwd, n) === '/lab/current') && e.out.trim() === '/lab/v2',
          ),
        ),
        'current → ' + (machine(s).links?.['/lab/current'] || '?'),
        '최종 대상의 절대 경로를 확인하세요.',
      ),
    ],
    '기존 디렉터리 아래에 링크를 더 만들지 않고 current 자체를 교체했습니다. 원래 릴리스는 rollback에서 계속 접근할 수 있습니다.',
    { alts: [['unlink current', 'ln -s v2 current', 'realpath current']] },
  )
  task(
    'T15-2b',
    '하드 링크의 공유와 이름 수명 확인',
    'ln · stat -c %h · unlink',
    () => lab({ report: 'first\n', notes: 'private\n' }, ['archive']),
    'report와 별도 이름이 한 파일을 공유해야 합니다. 사본을 하나 더 만들어 놓는 방법은 사용할 수 없습니다.',
    'archive/report를 report의 하드 링크로 만들고 stat으로 두 이름이 연결된 수 2를 확인하세요. 원래 이름 report를 제거한 뒤 archive/report를 읽으세요.',
    'ln에서 -s를 생략하면 일반 파일에 이름을 하나 더 붙입니다. stat 형식의 %h는 하드 링크 수입니다.',
    '두 이름이 모두 있는 동안 수를 확인하고, 제거 후 남은 경로를 읽으세요. 심볼릭 링크는 대상 이름이 없어지면 끊깁니다.',
    ['ln report archive/report', 'stat -c %h report', 'unlink report', 'cat archive/report'],
    ['cp report archive/report', 'stat -c %h report', 'unlink report', 'cat archive/report'],
    (s, z) => {
      const e = s.events.filter((x) => x.type === 'run' && !x.code)
      const linked = e.findIndex(
        (x) =>
          x.name === 'ln' &&
          x.args.some((n) => path(x.cwd, n) === '/lab/archive/report') &&
          x.args.some((n) => path(x.cwd, n) === '/lab/report'),
      )
      const count = e.findIndex(
        (x, i) =>
          i > linked &&
          x.name === 'stat' &&
          x.args.some((a) => a.includes('%h')) &&
          x.args.some((n) => ['/lab/report', '/lab/archive/report'].includes(path(x.cwd, n))) &&
          /\b2\b/.test(x.out),
      )
      const removed = e.findIndex(
        (x, i) =>
          i > count &&
          ['rm', 'unlink'].includes(x.name) &&
          x.args.some((n) => path(x.cwd, n) === '/lab/report'),
      )
      const read = e.some(
        (x, i) =>
          i > removed &&
          x.name === 'cat' &&
          x.out === 'first\n' &&
          x.args.some((n) => path(x.cwd, n) === '/lab/archive/report'),
      )
      return [
        check(
          '연결 수 조회 후 원래 이름 제거',
          linked >= 0 && count > linked && removed > count,
          e[count]?.out,
          '지우기 전에 stat으로 연결 수를 확인하세요.',
        ),
        check(
          '남은 이름으로 본문 읽기',
          read &&
            machine(s).files['/lab/archive/report'] === 'first\n' &&
            !names(machine(s)).includes('/lab/report'),
          machine(s).files['/lab/archive/report'],
          '남은 이름에서 원문을 확인하세요.',
        ),
        untouched(s, z, ['archive/report', 'report']),
        guard(
          '다른 파일과 공유하지 않음',
          same(machine(s).hard, z.hosts.local.hard),
          machine(s).hard || '다른 연결 없음',
        ),
      ]
    },
    '마지막 이름 하나가 남아 있어 같은 내용을 읽을 수 있습니다. 하드 링크는 기존 이름의 경로를 따라가지 않습니다.',
  )
  task(
    'T15-3',
    '비어 있는 중간 폴더까지 정리',
    'rmdir -p · rmdir -v',
    () => lab({ 'keep/note': 'stay\n' }, ['scratch/build/tmp']),
    'scratch/build/tmp까지 빈 경로가 이어집니다. keep에는 자료가 있습니다.',
    'rmdir로 scratch/build/tmp부터 scratch까지 빈 폴더 세 개를 없애세요. keep은 그대로 두세요.',
    'rmdir는 비어 있는 폴더만 제거합니다. -p로 상위 경로도 차례로 시도합니다.',
    '맨 아래 하나만 없애면 상위에 빈 폴더가 두 개 남습니다.',
    'rmdir -p scratch/build/tmp',
    'rmdir scratch/build/tmp',
    gone(['scratch/build/tmp', 'scratch/build', 'scratch'], 'rmdir'),
    '자식부터 비어 있는지 확인하며 제거했습니다. 상위 폴더에 다른 자료가 있으면 rmdir는 거기에서 멈춥니다.',
  )
  task(
    'T15-3a',
    '누락된 임시 이름이 있어도 정리 성공',
    'rm -f -- · rm -v',
    () => lab({ '-part': 'partial\n', '-part.done': 'finished\n' }),
    '-part는 남아 있고 -retry는 이미 없습니다. 둘 다 없는 상태로 반복 실행할 작업입니다.',
    'rm 한 번으로 -part와 -retry 두 이름을 함께 정리하고 종료 코드 0을 확인하세요. -part.done은 유지하세요.',
    'rm -f는 존재하지 않는 대상 오류를 생략합니다. 옵션처럼 보이는 이름 앞에는 --를 붙입니다.',
    '처음 파일이 사라졌더라도 두 번째 파일에서 실패하면 자동화는 실패로 처리합니다.',
    'rm -f -- -part -retry',
    'rm -- -part -retry',
    (s, z) => [
      check(
        '두 경로를 한 번에 정상 처리',
        ran(s, 'rm', (e) =>
          ['-part', '-retry'].every((k) => e.args.some((n) => path(e.cwd, n) === abs(k))),
        ),
        s.events.filter((e) => e.name === 'rm').at(-1)?.code,
        '지정된 두 경로를 함께 처리하세요.',
      ),
      ...gone(['-part'])(s, z),
    ],
    '누락된 이름이 있어도 종료 상태가 0입니다. -f도 디렉터리 쓰기 권한 문제까지 해결하지는 않습니다.',
  )
  task(
    'T15-3b',
    '대상 트리만 재귀 정리하고 공유 자료 보존',
    'rm -r · rm -rf · ls -la',
    () =>
      linked(
        {
          'build/cache/.meta': 'old\n',
          'build/cache/tmp/x': 'old\n',
          'build/result': 'deliver\n',
          'shared/index': 'keep\n',
        },
        { 'build/cache/shared': '../../shared' },
      ),
    'build/cache 안에는 숨긴 항목, 중첩 경로와 외부 공유 폴더를 향한 링크가 있습니다.',
    'build/cache 자체와 그 안의 항목만 정리하세요. build/result, shared/index와 상위 폴더를 유지하세요.',
    'rm -r은 지정한 트리를 재귀 처리합니다. 하위의 심볼릭 링크는 링크 자체를 제거합니다.',
    '와일드카드는 숨김 파일을 빠뜨릴 수 있습니다. 시작 경로가 build 전체인지 cache만인지 확인하세요.',
    'rm -r build/cache',
    'rm -rf build/cache/*',
    gone([
      'build/cache',
      'build/cache/.meta',
      'build/cache/tmp',
      'build/cache/tmp/x',
      'build/cache/shared',
    ]),
    '정확한 하위 경로를 지정해 숨김 항목과 링크만 함께 제거했습니다. 공유 원본과 납품 파일은 남아 있습니다.',
    { alts: [['rm -rf -- build/cache']], bad: [['rm -r build']] },
  )
}
