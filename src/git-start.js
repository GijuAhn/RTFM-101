import { lab, same, absolute, copy } from './model.js'
import { database, tree, sample, record, work, head, files, changed } from './git.js'
import { check, guard, unit, observed } from './course.js'
export const wt = (s) => s.git.trees['/lab']
export const tip = (s) => head(s.git, wt(s))
export const snap = (s, id = tip(s)) => files(s.git, id)
export function advance(s, branch, delta, msg, author = 'Learner') {
  const g = s.git,
    prev = g.refs[branch],
    next = { ...files(g, prev), ...delta }
  for (const k in next) if (next[k] === null) delete next[k]
  const id = record(g, next, msg, [prev], author)
  g.refs[branch] = id
  if (wt(s)?.branch === branch) {
    wt(s).index = copy(next)
    s.hosts.local.files = absolute(next)
  }
  return id
}
export const preserveWork = (s, z) =>
  guard(
    '작업 트리 내용 보존',
    same(work(s), work(z)),
    changed(work(s), work(z)).join(', ') || '변경 없음',
    '원래의 미커밋 수정까지 버리지 마세요.',
  )
export const preserveHistory = (s, z) =>
  guard(
    'HEAD와 브랜치 유지',
    same(s.git.refs, z.git.refs) && tip(s) === tip(z) && wt(s).branch === wt(z).branch,
    wt(s).branch + ' ' + (tip(s) || '커밋 전'),
  )
export const inspectOnly = (s, z) => [
  preserveHistory(s, z),
  preserveWork(s, z),
  guard(
    '인덱스 보존',
    same(wt(s).index, wt(z).index),
    changed(wt(s).index, wt(z).index).join(', ') || '동일',
  ),
]
const index = (s, f, focus) =>
  check(
    '인덱스의 경로와 내용',
    same(wt(s).index, f),
    changed(snap(s), wt(s).index).join(', ') || '준비한 변경 없음',
    focus,
  )
const init = (f, repo = true) => {
  const s = lab(f)
  s.git = database()
  if (repo) s.git.trees['/lab'] = tree()
  return s
}
const status = (s) =>
  check(
    '상태 확인',
    observed(s, 'status', (e) => e.rows.length),
    s.events.find((e) => e.type === 'status')?.rows.join(', '),
    'git status로 스테이징 전후 상태를 조사하세요.',
  )
export function gitStart() {
  for (const b of [false, true]) {
    const f = b ? { 'alpha/a': 'a\n', 'beta/b': 'b\n' } : { 'README.md': 'hello\n' }
    const root = b ? '/lab/beta' : '/lab'
    unit(
      b ? 'G01-1b' : 'G01-1a',
      () => init(f, false),
      b ? 'alpha, beta 두 프로젝트가 있습니다.' : '기존 README.md가 있습니다.',
      b
        ? 'beta만 저장소로 만들고 저장소 최상위 경로를 출력하세요. 두 프로젝트의 내용은 유지합니다.'
        : '현재 폴더의 파일을 그대로 두고 저장소로 초기화하세요.',
      '초기화 위치가 추적할 수 있는 경계를 정합니다.',
      b
        ? '상위 폴더를 초기화하면 alpha도 경계 안에 들어옵니다.'
        : '기존 파일을 지우거나 이동할 필요가 없습니다.',
      b ? ['cd beta', 'git init', 'git rev-parse --show-toplevel'] : ['git init'],
      b ? ['git init', 'git rev-parse --show-toplevel'] : ['rm README.md', 'git init'],
      (s, z) => [
        check(
          '지정 저장소 한 곳',
          same(Object.keys(s.git.trees), [root]),
          Object.keys(s.git.trees).join(', '),
          'git init을 실행한 위치를 확인하세요.',
        ),
        ...(b
          ? [
              check(
                '저장소 루트 확인',
                observed(s, 'root', (e) => e.root === root),
                s.events.find((e) => e.type === 'root')?.root,
                'git rev-parse --show-toplevel로 확인하세요.',
              ),
            ]
          : []),
        preserveWork(s, z),
        guard('첫 커밋 전', !Object.keys(s.git.commits).length, Object.keys(s.git.commits).length + '개'),
      ],
      b
        ? '하위 폴더에서 초기화하면 형제 폴더는 관리 범위에서 빠집니다.'
        : '기존 파일을 보존한 채 Git 관리 정보만 준비했습니다.',
      {
        guide:
          'git init [폴더]로 저장소를 만들 수 있습니다. git rev-parse --show-toplevel은 저장소 루트를 보여 줍니다.',
      },
    )
  }
  const notes = { 'notes.txt': 'private\n' }
  const beginners = [
    [
      '2',
      { 'README.md': 'hello\n' },
      ['README.md'],
      'README.md가 미추적 상태입니다.',
      '상태를 확인하고 README.md를 스테이징하세요.',
      '??는 아직 추적하지 않는 파일입니다.',
      ['git status', 'git add README.md'],
      ['git status'],
      'git add는 지금 파일의 내용을 다음 커밋을 위한 인덱스에 복사합니다.',
    ],
    [
      '2a',
      { guide: 'send.txt\n', 'send.txt': 'ok\n', ...notes },
      ['send.txt'],
      'guide와 여러 미추적 파일이 있습니다.',
      '상태와 guide를 확인하고 지정 파일만 스테이징하세요.',
      '안내서 자체는 대상이 아닙니다.',
      ['git status', 'cat guide', 'git add send.txt'],
      ['git status', 'cat guide', 'git add .'],
      '경로를 선택해 안내서와 메모를 제외했습니다.',
    ],
    [
      '2b',
      { 'README.md': 'latest\n', ...notes },
      ['README.md'],
      '한 파일이 준비 후 다시 수정됐습니다. 다른 파일도 남아 있습니다.',
      '상태를 확인하고 이미 준비한 파일만 최신 내용으로 갱신하세요.',
      '두 칸 모두 표시된 파일이 대상입니다.',
      ['git status', 'git add README.md'],
      ['git status', 'git add .'],
      '다시 add해야 최신 파일이 인덱스의 이전 사본을 교체합니다.',
    ],
    [
      '3',
      { app: 'main\n', ...notes },
      ['app'],
      'app과 notes.txt가 있습니다.',
      'app만 포함한 첫 커밋을 만드세요.',
      '커밋 직전 인덱스에 app만 있어야 합니다.',
      ['git add app', 'git commit -m "start"'],
      ['git add .', 'git commit -m all'],
      '준비한 파일만 첫 스냅샷에 들어가고 메모는 작업 트리에 남습니다.',
    ],
    [
      '3a',
      { 'src/app': 'code\n', 'docs/intro': 'guide\n', ...notes },
      ['src/app', 'docs/intro'],
      'src, docs와 개인 메모가 있습니다.',
      'src/app과 docs/intro를 하나의 첫 커밋에 함께 담으세요.',
      '따로 커밋하면 최초 스냅샷에 둘 모두 들어가지 않습니다.',
      ['git add src/app docs/intro', 'git commit -m launch'],
      ['git add src/app', 'git commit -m start', 'git add docs/intro', 'git commit -m docs'],
      '다른 폴더의 두 경로를 한 인덱스에 모아 원자적인 첫 기록을 남겼습니다.',
    ],
    [
      '3b',
      { 'src/app': 'new\n', 'tmp/app': 'draft\n', ...notes },
      ['src/app'],
      'src/app의 예전 사본이 인덱스에 있습니다. tmp/app과 개인 메모도 있습니다.',
      '최신 src/app만 첫 커밋에 담고 나머지 작업을 보존하세요.',
      '경로와 스테이징 시점을 모두 확인하세요.',
      ['git add src/app', 'git commit -m release'],
      ['git commit -m stale'],
      '정확한 경로의 최신 스냅샷으로 인덱스를 갱신한 뒤 기록했습니다.',
    ],
  ]
  for (const [id, f, names, setup, goal, focus, sol, bad, why] of beginners) {
    const stage = id.startsWith('2'),
      expected = Object.fromEntries(names.map((k) => [k, f[k]]))
    unit(
      'G01-' + id,
      () => {
        const s = init(f)
        if (id.endsWith('b')) wt(s).index[names[0]] = 'previous\n'
        return s
      },
      setup,
      goal,
      '작업 트리는 편집 중인 파일, 인덱스는 다음 커밋에 넣을 사본입니다.',
      focus,
      sol,
      bad,
      (s, z) => [
        ...(stage
          ? [status(s), preserveHistory(s, z)]
          : [
              check(
                '첫 커밋의 내용',
                !!tip(s) && same(snap(s), expected) && !s.git.commits[tip(s)].parents.length,
                tip(s),
                focus,
              ),
            ]),
        ...(id === '2a'
          ? [
              check(
                '안내서 조사',
                observed(s, 'run', (e) => e.out === 'send.txt\n' && e.args.includes('guide')),
                'guide',
                'cat guide로 확인하세요.',
              ),
            ]
          : []),
        index(s, expected, focus),
        preserveWork(s, z),
      ],
      why,
      {
        guide: stage
          ? 'git status는 상태를, git add 경로는 준비할 파일을 지정합니다.'
          : 'git add 경로로 준비하고 git commit -m "설명"으로 기록합니다.',
      },
    )
  }
  staging()
  past()
}
function staging() {
  const base = { 'README.md': 'draft\n', 'notes.txt': 'note\n' },
    update = { 'README.md': 'release\n', 'notes.txt': 'secret\n' }
  for (const v of ['', 'a', 'b']) {
    const setup =
      v === 'b'
        ? '추가된 new와 삭제한 notes.txt는 준비됐고 README.md는 추가 수정됐습니다.'
        : v
          ? 'README.md 하나가 준비 후 다시 수정됐습니다.'
          : 'README.md는 준비했고 notes.txt는 작업 트리에서만 수정했습니다.'
    const goal =
      v === 'b'
        ? '추가·삭제·수정이 각각 어디에 남는지 두 비교 결과로 확인하세요.'
        : v
          ? '한 파일의 준비된 변화와 준비 후 수정을 각각 비교하세요.'
          : '다음 커밋에 담길 차이와 아직 준비하지 않은 차이를 각각 확인하세요.'
    unit(
      'G02-1' + v,
      () => {
        const s = sample(base),
          i = wt(s).index
        if (v === 'b') {
          delete i['notes.txt']
          i.new = 'added\n'
        } else i['README.md'] = 'ready\n'
        s.hosts.local.files = absolute({
          ...i,
          ...(v ? { 'README.md': 'final\n' } : { 'notes.txt': 'later\n' }),
        })
        return s
      },
      setup,
      goal,
      'git diff는 인덱스와 작업 트리, git diff --cached는 HEAD와 인덱스를 비교합니다.',
      v === 'b'
        ? '준비한 삭제와 새 파일도 비교 결과에 포함하세요.'
        : v
          ? '같은 경로가 두 비교에 등장합니다.'
          : '두 기준점에서 각각 어떤 파일이 보이는지 확인하세요.',
      ['git diff', 'git diff --staged'],
      v === 'b' ? ['git diff --cached -- new', 'git diff'] : v ? ['git diff HEAD'] : ['git diff'],
      (s, z) => [
        ...[true, false].map((staged) => {
          const expect = staged ? changed(snap(z), wt(z).index) : changed(wt(z).index, work(z))
          const seen = s.events
            .filter((e) => e.type === 'diff' && e.staged === staged && !e.refs.length && e.out)
            .flatMap((e) => e.names)
          return check(
            staged ? '준비된 차이' : '미준비 차이',
            expect.every((k) => seen.includes(k)),
            seen.join(', '),
            '비교 대상 파일이 빠지지 않도록 확인하세요.',
          )
        }),
        ...inspectOnly(s, z),
      ],
      v === 'b'
        ? '인덱스의 추가와 삭제는 커밋에 들어가고 작업 트리 수정은 남습니다.'
        : v
          ? '하나의 파일에도 HEAD, 인덱스, 작업 트리의 세 버전이 공존합니다.'
          : '비교 기준을 바꾸면 준비한 파일과 아직 편집 중인 파일이 분리됩니다.',
    )
  }
  for (const v of ['', 'a', 'b']) {
    const k = v === 'a' ? 'new' : 'notes.txt'
    unit(
      'G02-2' + v,
      () => {
        const s = sample(base),
          x = wt(s).index
        if (v === 'b') {
          delete x[k]
          x['README.md'] = 'ready\n'
        } else x[k] = 'changed\n'
        s.hosts.local.files = absolute(x)
        return s
      },
      v === 'b'
        ? 'README.md 변경과 notes.txt 삭제를 함께 준비했습니다.'
        : k + '의 ' + (v ? '신규 추가' : '수정') + '가 준비됐습니다.',
      v === 'b'
        ? 'notes.txt 삭제만 스테이징 해제하세요. 디스크의 삭제와 README 준비는 유지합니다.'
        : k + '의 ' + (v ? '신규 추가' : '수정') + '만 준비 해제하고 파일 내용은 그대로 두세요.',
      'git restore --staged 경로는 인덱스만 되돌립니다.',
      v === 'b'
        ? '삭제를 취소하는 위치는 인덱스 한 곳입니다.'
        : v
          ? '미추적 파일로 남아야 합니다.'
          : '작업 트리 복원 옵션을 함께 사용하지 마세요.',
      ['git restore --staged ' + k],
      v === 'b'
        ? ['git reset']
        : v
          ? ['git rm new']
          : ['git restore --staged notes.txt', 'git restore notes.txt'],
      (s, z) => [
        index(
          s,
          v === 'b' ? { ...snap(z), 'README.md': 'ready\n' } : snap(z),
          '인덱스에서 잘못 준비한 대상만 취소하세요.',
        ),
        preserveWork(s, z),
        preserveHistory(s, z),
      ],
      v === 'b'
        ? '인덱스에는 파일을 복원해도 작업 트리의 삭제는 남습니다.'
        : v
          ? '새 파일은 HEAD에 없어 인덱스에서만 사라집니다.'
          : '준비 상태를 풀어도 디스크의 수정은 유지됩니다.',
      { guide: 'git restore --staged 파일과 git reset HEAD 파일은 인덱스만 조정합니다.' },
    )
  }
  const gap = Array.from({ length: 10 }, (_, i) => 'body ' + i).join('\n')
  const text = (release, experiment) =>
    (release ? 'Release 2' : 'Release 1') +
    '\n' +
    gap +
    '\n' +
    (experiment ? 'Experiment on' : 'Experiment off') +
    '\n'
  for (const v of ['', 'a', 'b']) {
    const a = v === 'a',
      b = v === 'b'
    unit(
      'G02-3' + v,
      () => {
        const s = sample(
          b ? { 'README.md': text(false, false) } : { ...base, ...(a ? { LICENSE: 'old\n' } : {}) },
        )
        if (a) wt(s).index.LICENSE = 'approved\n'
        s.hosts.local.files = absolute(
          b ? { 'README.md': text(true, true) } : { ...wt(s).index, ...update },
        )
        return s
      },
      b
        ? 'README.md의 맨 위 배포 문구와 맨 아래 실험 메모가 바뀌었습니다.'
        : 'README.md와 notes.txt가 모두 수정됐습니다.' + (a ? ' LICENSE는 이미 준비했습니다.' : ''),
      b
        ? 'README.md의 배포 문구만 준비하세요. 실험 수정과 배포 수정 모두 디스크에는 남겨야 합니다.'
        : (a ? '기존 LICENSE 준비를 유지하고 ' : '') +
            'README.md 변경만 추가하세요. notes.txt 수정과 HEAD는 유지하세요.',
      '작업 트리와 인덱스는 서로 다른 사본입니다.',
      b
        ? '첫 덩어리는 배포, 둘째는 실험입니다.'
        : a
          ? '전체 준비를 풀면 LICENSE도 빠집니다.'
          : '메모는 지우지 말고 커밋 대상에서만 빼세요.',
      b ? ['git add -p README.md', 'y', 'n'] : ['git add README.md'],
      b ? ['git add README.md'] : a ? ['git reset', 'git add README.md'] : ['git add .'],
      (s, z) => {
        const x = wt(s).index
        return [
          check(
            'README.md 배포 준비',
            x['README.md'] === (b ? text(true, false) : update['README.md']),
            x['README.md']?.slice(0, 120),
            b ? '실험 메모를 준비에서 빼세요.' : 'README.md를 인덱스에 추가하세요.',
          ),
          ...(!b
            ? [
                check(
                  'notes.txt는 커밋에서 제외',
                  x['notes.txt'] === base['notes.txt'],
                  x['notes.txt'],
                  'notes.txt도 다음 커밋에 포함됩니다. 메모의 수정 내용은 남기고 커밋 대상에서만 빼 보세요.',
                ),
              ]
            : []),
          ...(a ? [guard('LICENSE 준비 유지', x.LICENSE === 'approved\n', x.LICENSE)] : []),
          guard(
            '다른 경로 추가 없음',
            same(Object.keys(x).sort(), Object.keys(wt(z).index).sort()),
            Object.keys(x).join(', '),
          ),
          preserveWork(s, z),
          preserveHistory(s, z),
        ]
      },
      b
        ? '패치 선택으로 인덱스에는 배포와 이전 실험 설정을, 디스크에는 두 수정을 남겼습니다.'
        : a
          ? '이미 있던 LICENSE 사본을 건드리지 않고 필요한 경로만 추가했습니다.'
          : 'README.md만 준비했고 작업 트리의 메모는 다음 작업을 위해 보존했습니다.',
      b
        ? {
            guide:
              'git add -p 파일은 변경 덩어리마다 y 또는 n을 묻습니다. 각각 입력한 뒤 Enter를 누르세요.',
            bad: [['git add -p README.md', 'y', 'n', 'git restore README.md']],
          }
        : {
            alts: [['git add .', 'git restore --staged notes.txt']],
            bad: [['git add README.md', 'git restore notes.txt']],
          },
    )
  }
}
function past() {
  for (const v of ['', 'a', 'b']) {
    const b = v === 'b',
      a = v === 'a'
    const build = () => {
      const s = sample({ 'old.txt': 'safe\n', memo: 'one\n' })
      advance(s, 'main', { 'old.txt': 'FAULT\n' }, a ? 'edit' : 'risk')
      advance(
        s,
        'main',
        b ? { 'old.txt': null, 'new.txt': 'FAULT\n' } : { memo: 'two\n' },
        a ? 'edit' : 'move',
      )
      advance(s, 'main', { memo: 'three\n' }, 'finish')
      return s
    }
    const k = b ? 'new.txt' : 'old.txt'
    unit(
      'G03-1' + v,
      build,
      b
        ? 'new.txt는 이름이 변경됐습니다.'
        : a
          ? 'edit 제목이 같은 커밋 두 개가 있습니다.'
          : 'old.txt에 문제가 생겼습니다.',
      (a ? '제목이 같은 두 후보를 구별하세요. ' : '') +
        '목록에서 ' +
        k +
        '에 FAULT가 처음 들어온 커밋을 찾아 해당 커밋의 변경을 단독으로 확인하세요.' +
        (b ? ' 이전 경로의 이력도 조회하세요.' : ''),
      'git log --oneline은 ID와 제목, git show ID는 실제 변경을 보여 줍니다.',
      b
        ? '--follow로 이전 이름을 따라가세요.'
        : a
          ? '제목이 같으므로 파일 변경을 대조하세요.'
          : '변경된 행의 + 표시를 찾으세요.',
      [
        b ? 'git log --follow -p -- new.txt' : a ? 'git log --oneline -- old.txt' : 'git log --oneline',
        'git show ca10002',
      ],
      ['git log --oneline', 'git show ' + (v ? 'ca10003' : 'HEAD')],
      (s, z) => [
        check(
          '문제 커밋 이력 조사',
          observed(
            s,
            'log',
            (e) => e.shown.includes('ca10002') && (!b || e.out.includes('old.txt')) && e.spec === 'HEAD',
          ),
          s.events
            .filter((e) => e.type === 'log')
            .map((e) => e.shown)
            .join(' '),
          '명령에서 실제 변경과 이전 경로를 확인하세요.',
        ),
        check(
          '최초 유입 지점 확인',
          observed(s, 'log', (e) => same(e.shown, ['ca10002']) && e.out.includes('+FAULT')),
          s.events.filter((e) => e.type === 'log').at(-1)?.shown,
          'git show로 원인 커밋을 확인하세요.',
        ),
        ...inspectOnly(s, z),
      ],
      b
        ? '이름 변경을 따라가면 이전 이름에서 처음 문구를 추가한 이력이 보입니다.'
        : a
          ? '제목이 같아도 파일과 패치가 실제 변경 지점을 구별합니다.'
          : '목록에서 좁힌 커밋의 패치가 FAULT의 유입을 입증합니다.',
      {
        guide:
          'git log -p -- 경로는 패치를, --follow는 이름 변경 전 이력을 함께 보여 줍니다. git show ID로 한 커밋을 확인합니다.',
      },
    )
    const compare = () => {
      const s = sample({ app: 'start\n' })
      advance(s, 'main', { app: 'beta\n' }, 'beta')
      advance(s, 'main', { app: a ? 'start\n' : 'live\n' }, 'ship')
      if (b) s.hosts.local.files['/lab/app'] = 'local\n'
      return s
    }
    unit(
      'G03-2' + v,
      compare,
      a
        ? '양 끝 내용이 같고 중간에만 차이가 있습니다.'
        : b
          ? 'app에 미커밋 수정이 있습니다.'
          : 'app의 세 버전이 있습니다.',
      'app의 HEAD~2와 HEAD 사이를 비교하세요.' +
        (a
          ? ' 변경과 복원을 각각 두 구간으로 확인합니다.'
          : b
            ? ' 작업 중인 내용은 비교에서 제외하고 그대로 두세요.'
            : ''),
      'git diff A B는 두 커밋의 스냅샷을 비교합니다.',
      a
        ? 'HEAD~1을 경계로 나누세요.'
        : b
          ? '두 번째 시점을 빼면 로컬 수정이 섞입니다.'
          : 'HEAD~2는 두 단계 이전입니다.',
      a ? ['git diff HEAD~2 HEAD~1', 'git diff HEAD~1 HEAD'] : ['git diff HEAD~2 HEAD'],
      [a ? 'git diff HEAD~2 HEAD' : b ? 'git diff HEAD~2' : 'git diff HEAD~1 HEAD'],
      (s, z) => [
        ...(a
          ? [
              [1, 2],
              [2, 3],
            ]
          : [[1, 3]]
        ).map(([x, y]) =>
          check(
            '비교 구간 ' + x + ' → ' + y,
            observed(
              s,
              'diff',
              (e) => same(e.refs, ['ca1000' + x, 'ca1000' + y]) && e.names.includes('app'),
            ),
            s.events
              .filter((e) => e.type === 'diff')
              .map((e) => e.refs)
              .join(' '),
            '비교할 두 커밋을 모두 지정하세요.',
          ),
        ),
        ...inspectOnly(s, z),
      ],
      a
        ? '끝점의 차이가 없어도 중간 패치 두 개가 변경과 복원을 보여 줍니다.'
        : b
          ? '양 끝점을 고정해 작업 트리의 수정은 비교에 들어오지 않았습니다.'
          : '두 커밋의 차이를 조회해 현재 작업 상태는 그대로입니다.',
      { guide: 'HEAD~1은 첫 번째 부모입니다. 두 커밋을 git diff 뒤에 나란히 씁니다.' },
    )
    unit(
      'G03-3' + v,
      () => {
        const s = sample({ old: 'v1\n', memo: 'base\n' })
        advance(
          s,
          'main',
          b ? { old: null, current: 'v2\n' } : a ? { old: null } : { old: 'v2\n' },
          'update',
        )
        s.hosts.local.files['/lab/memo'] = 'editing\n'
        if (b) wt(s).index.memo = 'ready\n'
        return s
      },
      a
        ? 'old가 마지막 커밋에서 삭제됐습니다.'
        : b
          ? 'old가 current로 바뀌었습니다. memo의 준비한 사본과 작업 내용이 다릅니다.'
          : 'old가 v2로 갱신됐고 memo를 편집 중입니다.',
      (b
        ? '부모 커밋의 old 내용을 현재 경로 current에만 복원하세요.'
        : a
          ? '삭제 직전의 old를 작업 트리에 다시 만드세요.'
          : 'old만 부모 커밋의 내용으로 복원하세요.') + ' HEAD, 인덱스, memo는 유지하세요.',
      'git restore --source=시점 파일은 해당 시점의 내용을 가져옵니다.',
      b
        ? 'git show 시점:이전경로의 출력을 현재 파일로 보낼 수 있습니다.'
        : a
          ? '현재 목록에 없어도 과거 경로는 존재합니다.'
          : '복원할 경로 하나만 지정하세요.',
      [b ? 'git show HEAD~1:old > current' : 'git restore --source=HEAD~1 old'],
      [b ? 'git restore --source=HEAD~1 old' : a ? 'git restore old' : 'git restore --source=HEAD~1 .'],
      (s, z) => [
        check(
          '복원한 경로와 내용',
          same(work(s), { ...work(z), [b ? 'current' : 'old']: 'v1\n' }),
          Object.entries(work(s)).join(' '),
          '과거 파일 이름과 복원 위치를 확인하세요.',
        ),
        preserveHistory(s, z),
        guard(
          '인덱스와 memo 보존',
          same(wt(s).index, wt(z).index) && work(s).memo === work(z).memo,
          work(s).memo,
        ),
      ],
      b
        ? '이전 경로의 객체를 읽어 현재 경로에만 기록했으므로 인덱스의 memo는 유지됩니다.'
        : a
          ? '삭제 이전 커밋에서 경로를 읽어 작업 트리에 되살렸습니다.'
          : '한 파일만 복원해 다른 수정은 건드리지 않았습니다.',
      {
        guide:
          'git restore --source=시점 경로로 복원합니다. git show 시점:경로는 저장된 내용만 출력합니다.',
      },
    )
  }
}
