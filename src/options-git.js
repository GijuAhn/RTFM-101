import { check, guard } from './course.js'
import { same, absolute } from './model.js'
import { sample, changed, work } from './git.js'
import { advance, wt, snap, tip, inspectOnly, preserveWork, preserveHistory } from './git-start.js'
import { exercise } from './option-common.js'

function setup(base, index, working) {
  const s = sample(base)
  wt(s).index = { ...index }
  s.hosts.local.files = absolute(working)
  return s
}
function read(s, type, fn, label, tip) {
  const events = s.events.filter((e) => e.type === type && e.root === '/lab')
  const hit = events.find(fn)
  const e = hit || events.at(-1)
  return check(label, !!hit, e?.out || e?.rows?.join(', ') || '관찰한 내용 없음', tip)
}
function inspect(type, fn, label, tip) {
  return (s, z) => [read(s, type, (e) => fn(e, z), label, tip), ...inspectOnly(s, z)]
}
function stage(expected) {
  return (s, z) => [
    check(
      '인덱스 대상과 내용',
      same(wt(s).index, expected),
      changed(snap(z), wt(s).index).join(', ') || '준비한 파일 없음',
      'git diff --cached --name-status로 추가·수정·삭제 범위를 비교하세요.',
    ),
    preserveHistory(s, z),
    preserveWork(s, z),
  ]
}
export function gitFlags() {
  exercise(
    'G11-1',
    '현재 브랜치와 두 칸 상태 코드 확인',
    'git status -sb · git status --short --branch',
    () =>
      setup(
        { app: 'v1\n', guide: 'old\n' },
        { app: 'v2\n', guide: 'old\n' },
        { app: 'v2\n', guide: 'rev\n', memo: 'local\n' },
      ),
    'main에서 일부 수정은 커밋 준비를 마쳤고 나머지는 아직 작업 트리에 있습니다.',
    'Git 상태 조회 한 번으로 브랜치 이름과 모든 변경의 두 칸 상태 코드를 짧은 형식으로 출력하세요. 파일과 인덱스는 유지합니다.',
    'git status의 -s는 짧은 형식, -b는 브랜치 표시입니다. 왼쪽 칸은 인덱스, 오른쪽 칸은 작업 트리입니다.',
    '맨 위에 ## main이 있고 app, guide, memo가 각기 다른 상태인지 확인하세요.',
    'git status -sb',
    'git status -s',
    inspect(
      'status',
      (e) =>
        e.branch === 'main' && e.short && e.withBranch && same(e.rows, ['M  app', ' M guide', '?? memo']),
      '브랜치와 세 가지 변경 상태',
      '짧은 형식에 현재 브랜치까지 요청하세요.',
    ),
    'M이 왼쪽인 app은 준비됐고 오른쪽인 guide는 아직 작업 트리에 있습니다. ??는 추적하지 않는 memo입니다.',
    { alts: [['git status -bs'], ['git status --short --branch']] },
  )
  exercise(
    'G11-1a',
    '준비된 추가·수정·삭제 경로만 조사',
    'git diff --cached --name-status · git diff --staged',
    () =>
      setup(
        { app: 'v1\n', old: 'gone\n', notes: 'local\n' },
        { app: 'v2\n', new: 'ok\n', notes: 'local\n' },
        { app: 'v2\n', new: 'ok\n', notes: 'draft\n' },
      ),
    '인덱스에 추가·수정·삭제가 하나씩 있고 notes는 작업 트리에서만 변경됐습니다.',
    'git diff로 다음 커밋에 들어갈 변경을 상태 문자와 파일명만 한 번에 출력하세요. notes는 결과에서 제외하세요.',
    '--cached 또는 --staged는 HEAD와 인덱스를 비교합니다. --name-status는 상태 문자와 경로를 표시합니다.',
    'A, M, D 세 종류가 보여야 합니다. 기본 비교는 아직 준비하지 않은 변경을 보여 줍니다.',
    'git diff --cached --name-status',
    'git diff --name-status',
    inspect(
      'diff',
      (e) => e.staged && e.nameStatus && e.out === 'M\tapp\nA\tnew\nD\told\n',
      '준비된 세 경로와 변경 유형',
      '비교 범위와 출력 형식을 함께 지정하세요.',
    ),
    '준비된 app 수정, new 추가, old 삭제만 확인했습니다. 작업 트리의 notes는 다음 커밋에 들어가지 않습니다.',
    { alts: [['git diff --staged --name-status']], bad: [['git diff --cached --name-only']] },
  )
  const base = { 'src/a': 'a\n', 'src/b': 'b\n', docs: 'read\n', manual: 'old\n' }
  const index = { ...base, 'src/a': 'A\n', docs: 'new\n' }
  exercise(
    'G11-1b',
    '한 디렉터리의 준비·미준비 목록 구분',
    'git diff --name-only -- · git diff --cached --name-only',
    () => setup(base, index, { ...index, 'src/b': 'B\n', manual: 'draft\n' }),
    'src 안과 밖에 준비된 변경과 미준비 변경이 모두 있습니다. 파일 내용은 출력할 필요가 없습니다.',
    'git diff로 src 아래에서 다음 커밋에 들어갈 경로와 작업 트리에만 있는 변경 경로를 구분해 두 목록으로 확인하세요. 파일명만 출력하세요.',
    '-- 뒤에 경로를 넣으면 비교 범위를 제한합니다. --name-only는 상태 코드도 생략합니다.',
    '두 비교의 기준이 다릅니다. 각각 출력에 docs와 manual이 없어야 합니다.',
    'git diff --cached --name-only -- src && git diff --name-only -- src',
    'git diff --cached --name-only && git diff --name-only',
    (s, z) => [
      ...[true, false].map((staged) =>
        read(
          s,
          'diff',
          (e) => !e.refs.length && e.staged === staged && e.out === (staged ? 'src/a\n' : 'src/b\n'),
          staged ? '준비된 경로만' : '미준비 경로만',
          '비교 시점과 src 범위를 함께 확인하세요.',
        ),
      ),
      ...inspectOnly(s, z),
    ],
    'HEAD와 인덱스 간에는 src/a가, 인덱스와 작업 트리 간에는 src/b가 달라졌습니다. 경로 제한으로 문서 수정은 표시되지 않았습니다.',
  )
  const tracked = { app: 'old\n', obsolete: 'legacy\n', keep: 'same\n' }
  const updated = { app: 'new\n', keep: 'same\n' }
  exercise(
    'G11-2',
    '추적 파일의 수정과 삭제만 준비',
    'git add -u · git add --update',
    () => setup(tracked, tracked, { ...updated, scratch: 'local\n' }),
    'app이 수정되고 obsolete가 삭제됐습니다. 새 scratch는 개인 메모입니다.',
    '추적 중인 수정과 삭제만 한꺼번에 커밋 준비하세요. 미추적 scratch와 작업 트리, 기존 이력은 그대로 두세요.',
    'git add -u는 이미 추적하는 경로의 변경을 반영합니다. 작업 트리에서 지운 추적 파일도 포함합니다.',
    'git diff --cached --name-status에서 M과 D를 확인하세요. 새 파일 A는 없어야 합니다.',
    'git add -u',
    'git add -A',
    stage(updated),
    '인덱스가 기존 추적 경로에 맞춰 갱신됐습니다. scratch에는 아직 추적 기록이 없습니다.',
    { alts: [['git add app obsolete']] },
  )
  const sources = { 'src/app': 'old\n', 'src/legacy': 'obsolete\n', 'docs/readme': 'v1\n' }
  const desired = { 'src/app': 'new\n', 'src/new': 'fresh\n', 'docs/readme': 'v1\n' }
  exercise(
    'G11-2a',
    '선택한 폴더 안의 모든 변경 준비',
    'git add -A -- · git add --all',
    () => setup(sources, sources, { ...desired, 'docs/readme': 'draft\n', 'docs/todo': 'personal\n' }),
    'src에 수정·삭제·신규 파일이 모두 있습니다. docs에도 수정과 새 파일이 있습니다.',
    'src 아래의 추가, 수정, 삭제를 모두 준비하고 docs의 변경은 작업 트리에만 남기세요. 커밋은 만들지 마세요.',
    'git add -A는 새 파일까지 포함합니다. -- 다음에 대상 폴더를 주면 그 안에서만 적용합니다.',
    '준비 목록에 src/new가 포함돼야 합니다. docs를 인덱스에 올린 뒤 원문까지 되돌리지 않도록 주의하세요.',
    'git add -A -- src',
    'git add -u -- src',
    stage(desired),
    '새 파일까지 준비한 범위를 src로 제한했습니다. docs의 새 메모와 수정은 보존됐습니다.',
    { alts: [['git add src']], bad: [['git add -A']] },
  )
  const ready = { ...tracked, release: 'signed\n' }
  const target = { ...updated, release: 'signed\n' }
  exercise(
    'G11-2b',
    '준비한 추가와 추적 변경을 한 커밋으로',
    'git commit -am · git commit -a -m',
    () => setup(tracked, ready, { ...target, scratch: 'local\n' }),
    'release는 이미 준비한 새 파일입니다. app 수정과 obsolete 삭제는 아직 준비하지 않았고 scratch는 미추적입니다.',
    '기존 준비분과 추적 파일 수정·삭제를 ship이라는 커밋 하나에 담으세요. scratch는 미추적으로 보존하고 작업 내용을 유지하세요.',
    'git commit -a는 추적 파일 변경을 반영해 커밋하고 -m은 메시지를 지정합니다. 이미 인덱스에 들어간 새 파일도 포함됩니다.',
    '커밋 후 인덱스에 남은 차이가 없어야 하고 scratch까지 담으면 안 됩니다.',
    'git commit -am ship',
    'git commit -m ship',
    (s, z) => {
      const c = s.git.commits[tip(s)]
      return [
        check(
          '기존 이력에 ship 한 건 추가',
          wt(s).branch === 'main' && same(c?.parents, [tip(z)]) && c.msg === 'ship',
          c?.msg,
          'main에서 기존 커밋 다음에 한 건만 만드세요.',
        ),
        check(
          '커밋·인덱스의 세 가지 변경',
          same(snap(s), target) && same(wt(s).index, target),
          changed(snap(z), snap(s)).join(', ') || '변경 없음',
          '준비한 새 파일, 수정, 삭제를 모두 포함하되 scratch는 제외하세요.',
        ),
        preserveWork(s, z),
        guard(
          '개인 메모 미추적',
          work(s).scratch === 'local\n' && !('scratch' in wt(s).index),
          'scratch' in wt(s).index ? '추적됨' : '인덱스 밖',
        ),
      ]
    },
    '미리 준비한 release에 기존 파일 수정과 삭제를 더해 커밋했습니다. -a는 미추적 scratch를 새로 추가하지 않습니다.',
    { alts: [['git add -u', 'git commit -m ship']], bad: [['git add -A', 'git commit -m ship']] },
  )
  exercise(
    'G11-3',
    '특정 파일을 바꾼 최근 두 커밋 조회',
    'git log --oneline -n 2 -- · git log -2',
    () => {
      const s = sample({ app: '1\n', docs: 'a\n' })
      advance(s, 'main', { app: '2\n' }, 'update app')
      advance(s, 'main', { docs: 'b\n' }, 'revise docs')
      advance(s, 'main', { app: '3\n' }, 'ship app')
      advance(s, 'main', { docs: 'c\n' }, 'publish docs')
      return s
    },
    'main에는 app과 docs의 변경이 번갈아 있습니다.',
    'git log에서 app이 바뀐 최근 두 커밋만 최신순으로 한 줄씩 확인하세요. 다른 파일만 바뀐 커밋은 제외하세요.',
    '--oneline은 한 줄 요약, -n은 개수 제한입니다. -- 뒤에서 경로를 지정하면 그 경로에 해당하는 커밋을 대상으로 셉니다.',
    '두 줄에 ship app과 update app이 이 순서로 나타나야 합니다.',
    'git log --oneline -n 2 -- app',
    'git log --oneline -n 2',
    inspect(
      'log',
      (e) =>
        e.oneline &&
        e.limit === 2 &&
        same(e.paths, ['app']) &&
        same(e.shown, ['ca10004', 'ca10002']) &&
        e.out.trim().split('\n').length === 2,
      'app 최근 이력 두 건',
      '경로 제한과 표시 개수, 한 줄 요약을 확인하세요.',
    ),
    '경로를 제한하고 나서 두 건을 세므로 최근 docs 변경을 건너뛰었습니다.',
    { alts: [['git log --oneline -2 -- app'], ['git log -n2 --oneline app']] },
  )
  exercise(
    'G11-3a',
    '특정 문자열이 도입·제거된 패치 찾기',
    'git log -S -p -- · git log --patch',
    () => {
      const s = sample({ app: 'safe\n', docs: 'empty\n' })
      advance(s, 'main', { app: 'safe\nFAST\n' }, 'enable')
      advance(s, 'main', { app: 'safe2\nFAST\n' }, 'rename')
      advance(s, 'main', { docs: 'FAST\n' }, 'document')
      advance(s, 'main', { app: 'safe2\n' }, 'disable')
      return s
    },
    'FAST가 app에 도입됐다가 제거됐습니다. 관련 없는 행 수정과 docs에도 같은 단어가 있습니다.',
    'git log로 app에서 FAST의 등장 횟수가 바뀐 커밋만 찾고 각 커밋의 추가·삭제 줄까지 출력하세요.',
    '-S문자열은 등장 횟수가 바뀐 변경을 찾고 -p는 패치를 표시합니다.',
    'FAST가 여전히 존재하던 중간 수정과 docs의 언급은 제외하고 +FAST와 -FAST를 모두 확인하세요.',
    'git log -SFAST -p -- app',
    'git log -p -- app',
    inspect(
      'log',
      (e) =>
        e.patch &&
        e.pick === 'FAST' &&
        same(e.shown, ['ca10005', 'ca10002']) &&
        e.out.includes('+FAST') &&
        e.out.includes('-FAST'),
      '도입과 제거의 패치',
      '문자열 조건과 app 경로를 함께 지정하세요.',
    ),
    '파일에 문자열이 남아 있던 동안의 무관한 변경은 빠지고 등장 횟수가 증가하거나 감소한 두 시점만 남았습니다.',
  )
  exercise(
    'G11-3b',
    '갈라진 모든 브랜치와 참조 확인',
    'git log --oneline --graph --decorate --all',
    () => {
      const s = sample({ app: 'base\n' })
      s.git.refs.review = tip(s)
      advance(s, 'main', { app: 'main\n' }, 'release')
      const side = advance(s, 'review', { app: 'review\n' }, 'experiment')
      s.git.tracking['origin/review'] = side
      s.git.tags.v1 = tip(s)
      return s
    },
    'main과 review가 갈라졌습니다. v1 태그와 원격 추적 이름도 있으며 현재 브랜치는 main입니다.',
    'git log 하나로 모든 브랜치의 이력을 커밋당 한 줄의 그래프로 보고 HEAD, 브랜치, 태그, 원격 추적 이름을 함께 확인하세요. 체크아웃하지 마세요.',
    '--all은 다른 브랜치도 포함하고 --decorate는 참조를 표시합니다. 이 실습의 --graph는 별표와 부모 ID로 연결을 나타냅니다.',
    'main에서 도달하지 못하는 review 커밋과 두 끝의 공통 부모가 보여야 합니다.',
    'git log --oneline --graph --decorate --all',
    'git log --oneline --graph --decorate',
    inspect(
      'log',
      (e, z) =>
        e.all &&
        e.graph &&
        e.oneline &&
        e.decorated &&
        same([...e.shown].sort(), Object.keys(z.git.commits).sort()) &&
        ['HEAD -> main', 'tag: v1', 'origin/review', 'review'].every((n) => e.out.includes(n)),
      '분기, 부모와 참조 이름',
      '다른 브랜치를 포함하는 옵션과 참조 이름 표시를 확인하세요.',
    ),
    '두 브랜치의 서로 다른 끝과 같은 부모가 보입니다. 원격 추적 이름은 마지막으로 알려진 위치를 의미하며 원격에 접속하지 않았습니다.',
  )
}
