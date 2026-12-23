import { absolute, same, lab } from './model.js'
import { unit, check, guard, observed, keysIn } from './course.js'
import { sample, files, record, head, history, work, begin, changed } from './git.js'
import { wt, tip, snap, advance, preserveWork, preserveHistory, inspectOnly } from './git-start.js'
export const includes = (g, id, other) => !!other && history(g, id).includes(other)
export const integrated = (s, id, other, label) =>
  check(
    label,
    includes(s.git, id, other),
    history(s.git, id).join(' → '),
    '커밋 그래프에서 실제로 연결된 이력을 확인하세요.',
  )
export const branchGuard = (s, z, name = 'main') =>
  guard(name + ' 기존 위치 보존', s.git.refs[name] === z.git.refs[name], s.git.refs[name])
export const treeCheck = (s, expected, label = '최종 커밋 내용') =>
  check(
    label,
    same(snap(s), expected),
    Object.keys(snap(s)).join(', ') + ' · 다른 경로 ' + changed(snap(s), expected).join(', '),
    '커밋의 파일별 변경을 확인하세요.',
  )
export function remote(s, base = tip(s)) {
  const g = s.git
  g.remote.main = g.peer.main = g.tracking['origin/main'] = base
  g.upstream.main = 'origin/main'
  return s
}
export function peer(s, delta, msg = 'peer work', known = false) {
  const g = s.git,
    prev = g.remote.main
  const id = record(g, { ...files(g, prev), ...delta }, msg, [prev], 'Peer')
  g.remote.main = g.peer.main = id
  if (known) g.tracking['origin/main'] = id
  return id
}
export function variants(id, fn) {
  for (const v of ['', 'a', 'b']) {
    const { start, setup, goal, concept, focus, sol, bad, judge, why, guide, options } = fn(
      v === 'a',
      v === 'b',
      v,
    )
    unit(id + v, start, setup, goal, concept || guide, focus, sol, bad, judge, why, { guide, ...options })
  }
}
export function middle() {
  variants('G04-1', (a, b) => ({
    start: () => {
      const s = sample({ app: 'base\n' })
      if (a) advance(s, 'main', { app: 'latest\n' }, 'update')
      if (b) s.hosts.local.files['/lab/app'] = 'draft\n'
      return s
    },
    setup: a
      ? 'main에 두 커밋이 있습니다.'
      : b
        ? 'main에 app 미커밋 수정이 있습니다.'
        : 'main에서 시작합니다.',
    goal:
      'feature를 ' +
      (a ? '현재보다 한 단계 전 커밋에서 ' : b ? '현재 미커밋 수정을 가져가도록 ' : '현재 HEAD에서 ') +
      '만들어 전환하세요. main은 유지합니다.',
    guide: 'git switch -c 이름 [시점]은 브랜치를 만들고 전환합니다. git branch 이름은 만들기만 합니다.',
    focus: a
      ? '원하는 시작점은 HEAD~1입니다.'
      : b
        ? '작업을 먼저 main에 커밋하지 마세요.'
        : '브랜치 생성 뒤 현재 브랜치도 바뀌어야 합니다.',
    sol: ['git switch -c feature' + (a ? ' HEAD~1' : '')],
    bad: a
      ? ['git switch -c feature']
      : b
        ? ['git restore app', 'git switch -c feature']
        : ['git branch feature'],
    judge: (s, z) => [
      check(
        'feature 위치와 전환',
        wt(s).branch === 'feature' && tip(s) === (a ? z.git.commits[tip(z)].parents[0] : tip(z)),
        wt(s).branch + ' ' + tip(s),
        '현재 브랜치와 시작 지점을 모두 보세요.',
      ),
      a ? treeCheck(s, { app: 'base\n' }) : preserveWork(s, z),
      branchGuard(s, z),
    ],
    why: a
      ? '브랜치 시작점을 부모로 지정해 최신 변경을 가져오지 않았습니다.'
      : b
        ? '같은 커밋에서 분기해 미커밋 파일이 새 작업 공간에 남았습니다.'
        : '새 참조를 만들고 HEAD가 feature를 가리키게 했습니다.',
  }))
  variants('G04-2', (a, b) => ({
    start: () => {
      const s = sample({ app: 'old\n', doc: 'old\n' })
      s.hosts.local.files['/lab/app'] = 'feature\n'
      if (a) wt(s).index.app = 'feature\n'
      if (b) s.hosts.local.files['/lab/doc'] = 'draft\n'
      return s
    },
    setup: a
      ? 'main에서 app은 이미 준비됐습니다.'
      : b
        ? 'app과 doc 두 기능이 함께 수정됐습니다.'
        : 'main에서 app 수정이 있습니다.',
    goal:
      'app 변경만 feature 새 브랜치의 커밋에 담으세요. ' +
      (a
        ? '기존 준비 내용을 사용합니다.'
        : b
          ? 'doc은 미커밋 상태로 두세요.'
          : 'main 위치를 유지하세요.'),
    guide:
      '같은 시점에서 분기하면 인덱스도 함께 이동합니다. git commit -m "설명"은 현재 브랜치에 기록합니다.',
    focus: b
      ? '전체 추가 대신 app만 선택하세요.'
      : a
        ? '커밋할 때 현재 브랜치가 main이면 안 됩니다.'
        : '커밋 전에 feature로 전환합니다.',
    sol: ['git switch -c feature', ...(a ? [] : ['git add app']), 'git commit -m feature'],
    bad: b
      ? ['git switch -c feature', 'git add .', 'git commit -m all']
      : a
        ? ['git commit -m early', 'git switch -c feature']
        : ['git add app', 'git commit -m wrong'],
    judge: (s, z) => [
      check(
        'feature에 새 커밋',
        wt(s).branch === 'feature' && tip(s) !== tip(z) && includes(s.git, tip(s), tip(z)),
        wt(s).branch + ' ' + tip(s),
        '분기 지점을 확인하세요.',
      ),
      treeCheck(s, { ...snap(z), app: 'feature\n' }),
      preserveWork(s, z),
      branchGuard(s, z),
    ],
    why: b
      ? '두 변경 중 app만 선택했으므로 doc은 다음 작업으로 남았습니다.'
      : a
        ? '원래 인덱스를 새 브랜치에서 기록해 main을 보존했습니다.'
        : 'feature 참조만 앞으로 이동했습니다.',
  }))
  variants('G04-3', (a, b) => ({
    start: () => {
      const s = sample({ base: 'start\n' }),
        g = s.git
      let root = tip(s)
      if (b) {
        g.refs.pre = root
        root = advance(s, 'pre', { pre: 'common\n' }, 'shared')
        g.refs.draft = root
        advance(s, 'draft', { secret: 'no\n' }, 'unapproved')
      }
      for (const k of ['red', 'blue']) {
        g.refs[k] = root
        advance(s, k, { [k]: k + '\n' }, k)
      }
      if (a) advance(s, 'main', { more: 'local\n' }, 'also main')
      return s
    },
    setup: b
      ? 'red와 blue는 pre에서 출발했습니다. draft는 미승인입니다.'
      : a
        ? '분기 후 main에도 별도 변경이 도착했습니다.'
        : 'red와 blue는 독립 커밋입니다.',
    goal:
      'main에 red와 blue를 모두 병합하세요. ' +
      (b
        ? '공통 선행 이력은 포함하되 draft는 제외합니다.'
        : a
          ? 'main 자체의 변경도 유지하세요.'
          : '두 브랜치의 원본을 유지하세요.'),
    guide: 'git merge 이름은 현재 브랜치에 지정한 이력을 통합합니다. git log --graph --all로 확인합니다.',
    focus: b
      ? '승인된 두 가지의 조상에는 pre가 이미 들어 있습니다.'
      : a
        ? 'main의 기존 변경을 덮지 마세요.'
        : '한 번의 병합은 해당 브랜치만 가져옵니다.',
    sol: ['git merge red', 'git merge blue'],
    bad: b
      ? ['git merge red', 'git merge blue', 'git merge draft']
      : a
        ? ['git switch red', 'git merge blue']
        : ['git merge blue'],
    judge: (s, z) => [
      ...['red', 'blue'].map((k) => integrated(s, s.git.refs.main, z.git.refs[k], k + ' 이력 통합')),
      check(
        'main 결과',
        wt(s).branch === 'main' &&
          same(snap(s), { ...snap(z), ...(b ? { pre: 'common\n' } : {}), red: 'red\n', blue: 'blue\n' }),
        Object.keys(snap(s)),
        '병합 대상과 제외할 변경을 보세요.',
      ),
      guard(
        '원래 main과 기능 브랜치 유지',
        includes(s.git, s.git.refs.main, tip(z)) &&
          ['red', 'blue'].every((k) => s.git.refs[k] === z.git.refs[k]),
        s.git.refs.main,
      ),
    ],
    why: b
      ? '공통 조상은 그래프에 한 번만 남고 승인되지 않은 가지는 연결하지 않았습니다.'
      : a
        ? '각 병합의 부모가 main 작업과 양쪽 기능을 보존합니다.'
        : '서로 다른 두 커밋을 main에서 모두 도달할 수 있습니다.',
  }))
  remotes()
  conflicts()
  privateHistory()
}
function remotes() {
  variants('G05-1', (a, b) => {
    const dest = a ? 'client' : 'atlas',
      branch = b ? 'maint' : 'main',
      url = 'lab://team/atlas.git'
    return {
      start: () => {
        const s = remote(sample({ app: 'stable\n' })),
          g = s.git
        g.remote.maint = g.peer.maint = record(g, { app: 'lts\n' }, 'lts', [tip(s)], 'Peer')
        g.trees = {}
        g.refs = {}
        g.tracking = {}
        g.upstream = {}
        s.hosts.local = lab().hosts.local
        return s
      },
      setup: '연습 원격 ' + url + ' · main, maint. 현재 /lab은 비어 있습니다.',
      goal:
        (a
          ? 'client 경로에 복제하고 원격 주소를 조회하세요.'
          : b
            ? 'maint로 기본 경로에 복제하고 실제 추적 브랜치를 확인하세요.'
            : '기본 경로 atlas에 main 브랜치를 복제하세요.') + ' 원격 원본은 유지하세요.',
      guide:
        'git clone [-b 브랜치] 주소 [폴더]를 지원합니다. git remote -v로 주소, git branch -vv로 추적 관계를 봅니다.',
      focus: b
        ? '기본 브랜치만 받으면 maint를 추적하지 않습니다.'
        : a
          ? '목적지와 원격 주소 둘 다 확인하세요.'
          : '저장소 초기화만으로는 원격 이력을 가져올 수 없습니다.',
      sol: [
        'git clone ' + (b ? '-b maint ' : '') + url + (a ? ' client' : ''),
        ...(a || b ? ['cd ' + dest, a ? 'git remote -v' : 'git branch -vv'] : []),
      ],
      bad: a
        ? ['git clone ' + url, 'cd atlas', 'git remote -v']
        : b
          ? ['git clone ' + url, 'cd atlas', 'git branch -vv']
          : ['git init atlas'],
      judge: (s, z) => {
        const root = '/lab/' + dest,
          w = s.git.trees[root],
          id = z.git.remote[branch]
        return [
          check(
            '복제 위치·브랜치·내용',
            w?.branch === branch &&
              head(s.git, w) === id &&
              same(work(s, root), files(z.git, id)) &&
              s.git.upstream[branch] === 'origin/' + branch,
            w?.branch + ' ' + Object.keys(s.git.trees),
            '목적지와 로컬 추적 관계를 확인하세요.',
          ),
          ...(a || b
            ? [
                check(
                  '원격 정보 조회',
                  observed(
                    s,
                    a ? 'remote' : 'branches',
                    (e) => e.root === root && (a ? e.url === url : e.upstream === 'origin/maint'),
                  ),
                  s.git.upstream[branch],
                  '복제한 폴더 안에서 정보를 조회하세요.',
                ),
              ]
            : []),
          guard('원격 원본 유지', same(s.git.remote, z.git.remote), url),
        ]
      },
      why: b
        ? '복제 시 maint를 지정해 origin/maint를 추적하는 로컬 브랜치가 선택됐습니다.'
        : a
          ? '로컬 디렉터리 이름을 바꿔도 origin URL은 같습니다.'
          : '복제는 커밋과 원격 추적 참조, 작업 파일을 함께 준비합니다.',
    }
  })
  variants('G05-2', (a, b) => ({
    start: () => {
      const s = remote(sample({ app: 'base\n' }))
      peer(s, { doc: 'peer\n' })
      if (a) s.hosts.local.files['/lab/app'] = 'unfinished\n'
      if (b) advance(s, 'main', { code: 'local\n' }, 'my work')
      return s
    },
    setup:
      '동료가 origin/main을 갱신했습니다. ' +
      (a
        ? 'app에는 미커밋 수정이 있습니다.'
        : b
          ? 'main에도 로컬 전용 커밋이 있습니다.'
          : '로컬 추적 참조는 예전 상태입니다.'),
    goal:
      '최신 원격 이력을 가져오고 ' +
      (b
        ? '양쪽 고유 커밋을 방향별로 확인하세요.'
        : a
          ? '현재 파일을 건드리지 않고 두 커밋 사이만 비교하세요.'
          : '로컬과 원격의 차이를 조사하세요. 병합은 보류합니다.'),
    guide:
      'git fetch origin은 추적 참조만 갱신합니다. git log A..B는 B에만 있는 커밋, git diff A B는 파일 차이를 보여 줍니다.',
    focus: b
      ? '한 방향의 범위는 반대쪽 커밋을 보여 주지 않습니다.'
      : a
        ? 'pull은 로컬 이력까지 움직일 수 있습니다.'
        : 'fetch 후 새 origin/main과 비교하세요.',
    sol: [
      'git fetch origin',
      ...(b ? ['git log main..origin/main', 'git log origin/main..main'] : ['git diff main origin/main']),
    ],
    bad: b
      ? ['git fetch', 'git log main..origin/main']
      : a
        ? ['git pull', 'git diff main origin/main']
        : ['git diff main origin/main'],
    judge: (s, z) => {
      const p = z.git.remote.main,
        h = tip(z)
      return [
        check(
          '최신 추적 참조',
          s.git.tracking['origin/main'] === p,
          s.git.tracking['origin/main'],
          'origin을 가져오세요.',
        ),
        ...(b
          ? [p, h].map((k) =>
              check(
                '고유 커밋 ' + k,
                observed(
                  s,
                  'log',
                  (e) =>
                    e.shown.includes(k) &&
                    ((e.spec.includes('...') && e.out.includes('<') && e.out.includes('>')) ||
                      (e.spec.includes('..') && e.shown.length === 1)),
                ),
                s.events
                  .filter((e) => e.type === 'log')
                  .map((e) => e.shown)
                  .join(' '),
                '반대 방향까지 확인하세요.',
              ),
            )
          : [
              check(
                '두 이력 비교',
                observed(
                  s,
                  'diff',
                  (e) => e.refs.includes(h) && e.refs.includes(p) && e.names.includes('doc'),
                ) || observed(s, 'log', (e) => e.shown.includes(p) && e.spec.includes('..')),
                p + ' / ' + h,
                '로컬과 추적 브랜치의 차이를 확인하세요.',
              ),
            ]),
        ...inspectOnly(s, z),
      ]
    },
    why: b
      ? '양방향 범위가 양쪽에만 있는 커밋을 구별합니다.'
      : a
        ? '원격 추적 참조만 이동하므로 편집 중인 파일에는 영향이 없습니다.'
        : 'fetch와 비교만으로 동료의 변경을 확인했습니다.',
  }))
  variants('G05-3', (a, b) => ({
    start: () => {
      const s = remote(sample({ app: 'base\n' }))
      if (a || b) {
        advance(s, 'main', { code: 'mine\n' }, 'local')
        peer(s, { doc: 'peer\n' })
      } else {
        peer(s, { doc: 'peer\n' }, 'peer', true)
        s.git.refs.main = s.git.remote.main
        advance(s, 'main', { code: 'mine\n' }, 'local')
      }
      return s
    },
    setup: a
      ? '분기 후 동료가 먼저 원격을 갱신했습니다.'
      : b
        ? '공유 main은 동료 작업을 포함합니다. 로컬 main에는 내 작업이 있습니다.'
        : '동료 커밋 위에 내 변경을 하나 기록했습니다.',
    goal: a
      ? '푸시 거절을 재현하고 양쪽 커밋을 보존해 원격 main에 다시 반영하세요.'
      : b
        ? '내 작업과 최신 동료 작업을 포함한 review만 원격에 올리고 추적 관계를 설정하세요. 원격 main은 유지합니다.'
        : '동료 이력과 내 작업을 원격 main에 반영하세요.',
    guide:
      'git push origin 브랜치로 반영합니다. -u는 추적을 설정합니다. 거절되면 fetch 후 merge로 통합할 수 있습니다.',
    focus: a
      ? '먼저 거절을 관찰하고 새 이력을 통합해야 합니다.'
      : b
        ? '목적지는 review이고 origin/main은 읽기 기준입니다.'
        : '원격에서 로컬 끝 커밋에 도달해야 합니다.',
    sol: a
      ? ['git push', 'git fetch', 'git merge origin/main', 'git push']
      : b
        ? ['git switch -c review', 'git fetch', 'git merge origin/main', 'git push -u origin review']
        : ['git push origin main'],
    bad: a
      ? ['git push', 'git fetch', 'git push']
      : b
        ? ['git switch -c review', 'git push -u origin review']
        : ['git fetch'],
    judge: (s, z) => {
      const id = s.git.remote[b ? 'review' : 'main']
      return [
        integrated(s, id, tip(z), '내 작업 포함'),
        integrated(s, id, z.git.remote.main, '동료 커밋 포함'),
        ...(a
          ? [
              check(
                '거절 후 재시도',
                observed(s, 'rejected') && observed(s, 'push'),
                'push 이력 ' + s.events.filter((e) => ['rejected', 'push'].includes(e.type)).length,
                '첫 거절과 통합 후 성공을 확인하세요.',
              ),
            ]
          : []),
        ...(b
          ? [
              check(
                'review 추적',
                s.git.upstream.review === 'origin/review',
                s.git.upstream.review,
                '-u 옵션을 확인하세요.',
              ),
            ]
          : []),
        guard(
          '공유 이력과 두 파일 보존',
          (!b || s.git.remote.main === z.git.remote.main) &&
            files(s.git, id).doc === 'peer\n' &&
            files(s.git, id).code === 'mine\n',
          s.git.remote.main,
        ),
      ]
    },
    why: a
      ? '거절 뒤 새 원격 커밋을 부모로 포함해 원격 이력을 안전하게 전진시켰습니다.'
      : b
        ? 'review만 보내고 별도 추적 관계를 만들어 공유 main은 유지됐습니다.'
        : '기존 동료 커밋을 포함한 새 이력으로 원격을 전진시켰습니다.',
  }))
}
export function conflictLab(del = false, multi = false) {
  const s = sample({ config: 'port=80\n', file: 'unused\n', ...(multi ? { code: 'port 80\n' } : {}) }),
    g = s.git
  g.refs.side = tip(s)
  advance(
    s,
    'main',
    { config: del ? null : 'port=90\n', ...(multi ? { code: 'port 90\n' } : {}) },
    'ours',
  )
  advance(
    s,
    'side',
    {
      config: del ? 'moved=on\n' : 'port=80\ntls=on\n',
      ...(multi ? { code: 'port 80 secure\n', doc: 'peer auto\n' } : {}),
    },
    'theirs',
  )
  const f = work(s)
  begin(g, wt(s), f, g.refs.side, 'side')
  s.hosts.local.files = absolute(f)
  return s
}
function conflicts() {
  const guide =
    'git status의 UU는 양쪽 수정, DU는 현재 쪽 삭제입니다. git show :2:경로는 현재 쪽, :3:경로는 상대 쪽입니다. git diff --cached는 자동 병합된 내용을 보여 줍니다.'
  variants('G06-1', (a, b) => ({
    start: () => conflictLab(a, b),
    setup: a
      ? 'main은 config를 삭제, side는 내용을 수정했습니다.'
      : b
        ? 'config, code와 doc의 병합 결과가 다릅니다.'
        : 'config에서 포트와 TLS 요구가 충돌했습니다.',
    goal:
      '상태를 조회하고 ' +
      (a
        ? '삭제 표시와 상대가 수정한 내용을 확인하세요.'
        : b
          ? '충돌한 모든 파일의 양쪽 내용과 자동 병합된 파일의 준비된 차이를 확인하세요.'
          : '충돌한 config의 양쪽 원문을 확인하세요.') +
      ' 해결 전 상태를 유지합니다.',
    guide,
    focus: a
      ? '한쪽 단계가 없는 것은 삭제 의도 때문입니다.'
      : b
        ? '자동 병합된 doc도 직접 근거를 보세요.'
        : '인덱스에는 충돌 양쪽 버전이 있습니다.',
    sol: [
      'git status',
      ...(a ? [] : ['git show :2:config']),
      'git show :3:config',
      ...(b ? ['git show :2:code', 'git show :3:code', 'git diff --cached -- doc'] : []),
    ],
    bad: a
      ? ['git status', 'git show :2:config']
      : b
        ? ['git status', 'git show :2:config', 'git show :3:config']
        : ['git status', 'cat config'],
    judge: (s, z) => [
      check(
        '충돌 상태 조회',
        observed(s, 'status', (e) => e.rows.includes((a ? 'DU' : 'UU') + ' config')),
        s.events.find((e) => e.type === 'status')?.rows,
        'git status로 충돌 유형을 확인하세요.',
      ),
      ...Object.entries(wt(z).pending.conflicts).flatMap(([k, v]) =>
        ['ours', 'theirs']
          .filter((side) => v[side] !== undefined)
          .map((side) =>
            check(
              k + ' ' + side,
              observed(s, 'blob', (e) => e.k === k && e.source === v[side]),
              v[side],
              '해당 단계의 저장된 원문을 확인하세요.',
            ),
          ),
      ),
      ...(b
        ? [
            check(
              '자동 병합 근거',
              observed(s, 'diff', (e) => e.staged && e.names.includes('doc')),
              'doc',
              '준비된 doc 차이를 조회하세요.',
            ),
          ]
        : []),
      ...inspectOnly(s, z),
    ],
    why: a
      ? 'DU와 상대 단계 원문을 함께 확인해 삭제·수정 충돌을 구별했습니다.'
      : b
        ? '충돌 단계가 남은 경로와 인덱스에 자동 반영된 doc을 구분했습니다.'
        : '작업 트리의 표시와 별개로 양쪽 원문은 인덱스 단계에 남습니다.',
  }))
  variants('G06-2', (a, b) => ({
    start: () => {
      const s = conflictLab(false, a)
      if (a) {
        delete wt(s).pending.conflicts.config
        wt(s).index.config = s.hosts.local.files['/lab/config'] = 'port=90\ntls=on\n'
      }
      if (b) wt(s).pending.before.file = s.hosts.local.files['/lab/file'] = 'local edit\n'
      return s
    },
    setup: a
      ? 'config는 수동 해결 후 스테이징했고 code는 충돌 중입니다.'
      : b
        ? '병합 전부터 file에 로컬 수정이 있습니다.'
        : 'side를 잘못 병합해 충돌 상태입니다.',
    goal:
      '병합을 중단하고 ' +
      (a
        ? '해결한 항목과 자동 병합까지 시작 전으로 되돌리세요.'
        : b
          ? 'file의 기존 미커밋 작업을 보존하세요.'
          : '시작 전 작업 트리와 인덱스를 회복하세요.'),
    guide: 'git merge --abort는 진행 중인 병합을 중단합니다. git status로 전후를 비교할 수 있습니다.',
    focus: a
      ? '남은 충돌 파일만 복원해서는 준비한 변경이 남습니다.'
      : b
        ? '전체 파일을 HEAD로 덮으면 개인 작업이 사라집니다.'
        : '충돌 표시뿐 아니라 병합 진행 상태도 없어져야 합니다.',
    sol: ['git merge --abort'],
    bad: a
      ? ['git restore --ours code', 'git add code']
      : b
        ? ['git merge --abort', 'git restore file']
        : ['git restore --ours config'],
    judge: (s, z) => [
      check(
        '병합 중단',
        !wt(s).pending && observed(s, 'abort'),
        wt(s).pending?.kind || '종료',
        '진행 중인 병합 자체를 중단하세요.',
      ),
      check(
        '원래 인덱스 복구',
        same(wt(s).index, wt(z).pending.index),
        changed(snap(z), wt(s).index),
        '준비한 일부 해결까지 확인하세요.',
      ),
      guard(
        '시작 전 파일 보존',
        same(work(s), wt(z).pending.before),
        changed(work(s), wt(z).pending.before).join() || '동일',
      ),
      preserveHistory(s, z),
    ],
    why: a
      ? '중단으로 이미 해결한 항목까지 포함해 병합 전 스냅샷을 복원했습니다.'
      : b
        ? '병합 이전부터 있던 수정은 취소 대상에서 제외했습니다.'
        : '병합을 취소해 충돌 전의 브랜치와 인덱스로 돌아왔습니다.',
  }))
  variants('G06-3', (a, b) => {
    const fix = "printf 'port=90\\ntls=on\\n' > config"
    return {
      start: () => conflictLab(a, b),
      setup: a
        ? 'main은 config를 삭제했고 side에는 필요한 설정이 남았습니다.'
        : b
          ? 'config, code는 충돌했고 doc은 자동 병합됐습니다.'
          : '두 요구가 같은 config 파일에서 충돌했습니다.',
      goal:
        (a
          ? '상대 config의 내용을 new.cfg로 옮기고 기존 경로는 삭제하세요.'
          : 'config를 port=90, tls=on 두 줄 순으로 합치세요.' +
            (b ? ' code는 port 90 secure 한 줄, doc은 동료 내용 그대로 둡니다.' : '')) +
        ' 양쪽 부모를 보존해 병합을 완료하세요.',
      guide:
        guide + ' 파일을 편집한 뒤 git add 또는 git rm으로 해결하고 git merge --continue로 마칩니다.',
      focus: a
        ? '삭제를 유지하려면 기존 경로도 해결 처리해야 합니다.'
        : b
          ? '설정을 참조하는 코드와 포트가 일치해야 합니다.'
          : '한쪽 파일 선택만으로는 두 요구가 동시에 충족되지 않습니다.',
      sol: [
        ...(a
          ? ['git show :3:config > new.cfg', 'git rm config', 'git add new.cfg']
          : [fix, ...(b ? ['echo "port 90 secure" > code'] : []), 'git add .']),
        'git merge --continue',
      ],
      bad: a
        ? ['git rm config', 'git merge --continue']
        : b
          ? [fix, 'git restore --ours code', 'git add .', 'git commit -m partial']
          : ['git restore --ours config', 'git add config', 'git commit -m ours'],
      judge: (s, z) => {
        const expected = {
          ...snap(z),
          ...(a ? { 'new.cfg': 'moved=on\n' } : { config: 'port=90\ntls=on\n' }),
          ...(b ? { code: 'port 90 secure\n', doc: 'peer auto\n' } : {}),
        }
        return [
          treeCheck(s, expected),
          check(
            '병합 완료',
            !wt(s).pending && same(s.git.commits[tip(s)]?.parents, [tip(z), z.git.refs.side]),
            s.git.commits[tip(s)]?.parents,
            '양쪽 커밋이 부모여야 합니다.',
          ),
          guard(
            '무관한 파일과 병합 결과 유지',
            same(work(s), expected) && same(wt(s).index, expected),
            changed(work(s), expected).join() || '동일',
          ),
        ]
      },
      why: a
        ? '새 경로에는 동료 내용을 남기고 원래 경로의 삭제 의도도 보존했습니다.'
        : b
          ? '코드와 설정의 합의된 값에 자동 병합 결과까지 함께 커밋했습니다.'
          : '충돌 표시를 없애고 양쪽 요구를 하나의 병합 커밋에 반영했습니다.',
    }
  })
}
function privateHistory() {
  variants('G07-1', (a, b) => ({
    start: () => {
      const s = sample({ app: 'a\n' })
      advance(s, 'main', { app: 'b\n' }, 'typo')
      if (a || b) {
        s.hosts.local.files['/lab/test'] = 'ok\n'
        s.hosts.local.files['/lab/doc'] = 'later\n'
      }
      if (b) wt(s).index.doc = 'later\n'
      return s
    },
    setup: a
      ? '직전 커밋에서 test가 빠졌고 doc은 다음 작업입니다.'
      : b
        ? 'doc은 이미 다음 작업으로 준비됐습니다. test는 미추적입니다.'
        : '비공개 마지막 커밋의 메시지가 typo입니다.',
    goal: a
      ? '마지막 메시지와 부모를 그대로 둔 채 test만 직전 커밋에 추가하세요.'
      : b
        ? 'doc의 인덱스와 모든 파일을 유지하고 직전 메시지만 ready로 고치세요.'
        : '마지막 메시지를 ready로 고치고 커밋 수와 내용은 유지하세요.',
    guide:
      'git commit --amend로 마지막 기록을 대체합니다. --no-edit은 메시지를 유지하고 --only는 준비된 다른 내용을 제외합니다.',
    focus: a
      ? '추가 커밋을 만들지 마세요.'
      : b
        ? '기본 amend는 이미 준비된 변경도 포함합니다.'
        : '같은 부모 아래 메시지만 교체합니다.',
    sol: a
      ? ['git add test', 'git commit --amend --no-edit']
      : ['git commit --amend ' + (b ? '--only ' : '') + '-m ready'],
    bad: a
      ? ['git add .', 'git commit --amend --no-edit']
      : b
        ? ['git commit --amend -m ready']
        : ['git commit -m ready'],
    judge: (s, z) => [
      treeCheck(s, { ...snap(z), ...(a ? { test: 'ok\n' } : {}) }),
      check(
        '직전 커밋 교체',
        tip(s) !== tip(z) &&
          s.git.commits[tip(s)].msg === (a ? 'typo' : 'ready') &&
          same(s.git.commits[tip(s)].parents, z.git.commits[tip(z)].parents),
        s.git.commits[tip(s)].msg,
        '부모와 메시지를 확인하세요.',
      ),
      preserveWork(s, z),
      guard(
        '준비된 다른 작업 보존',
        same(wt(s).index, { ...wt(z).index, ...(a ? { test: 'ok\n' } : {}) }),
        wt(s).index.doc || '유지',
      ),
    ],
    why: a
      ? '필요한 파일만 추가하고 기존 메시지로 직전 스냅샷을 대체했습니다.'
      : b
        ? '--only가 다음 변경을 인덱스에 남겨 메시지만 교체했습니다.'
        : '부모가 같은 새 커밋이 이전 기록을 대체했습니다.',
  }))
  variants('G07-2', (a, b) => {
    const items = b ? ['A', 'B', 'A-test', 'B-test', 'A-fix'] : a ? ['A', 'B', 'A-fix'] : ['A', 'A-fix']
    const groups = b
      ? [
          [0, 2, 4],
          [1, 3],
        ]
      : a
        ? [[0, 2], [1]]
        : [[0, 1]]
    const plan = groups.flatMap((g) => g.map((i, j) => (j ? 'fixup ' : 'pick ') + 'ca1000' + (2 + i)))
    const edit = (lines) =>
      keysIn('dd'.repeat(items.length - 1) + 'cc' + lines.join('<CR>') + '<Esc>:wq<CR>')
    const open = 'git rebase -i HEAD~' + items.length
    return {
      start: () => {
        const s = sample({ base: 'base\n' })
        for (const name of items) advance(s, 'main', { [name]: name + '\n' }, name)
        return s
      },
      setup: '비공개 이력 순서 · ' + items.join(' → '),
      goal:
        (b
          ? '구현·테스트·수정을 A, B 각 한 커밋으로 재구성하세요.'
          : a
            ? '떨어진 A와 A-fix를 합치고 B는 두 번째로 독립 유지하세요.'
            : 'A와 A-fix를 한 커밋으로 묶으세요.') + ' 대화형 rebase로 최종 파일을 유지합니다.',
      guide:
        'git rebase -i HEAD~개수로 Vim 목록을 엽니다. pick은 독립, fixup은 바로 앞에 합칩니다. 행을 옮겨도 ID는 유지하세요. cc로 줄 교체, dd로 삭제, Esc 뒤 :wq로 적용합니다.',
      focus: b
        ? '테스트와 수정도 같은 기능의 구현 직후에 둡니다.'
        : a
          ? 'A-fix의 바로 앞은 B가 아니라 A여야 합니다.'
          : '첫 행의 pick은 그대로 두세요.',
      sol: [open, edit(plan)],
      bad: [
        open,
        edit(items.map((k, i) => (i === 0 || (!a && !b) ? 'pick ' : 'fixup ') + 'ca1000' + (i + 2))),
      ],
      judge: (s, z) => {
        const ids = history(s.git, tip(s)).reverse()
        const expected = groups[0]
          .map((i) => items[i])
          .concat('base')
          .sort()
        return [
          check(
            '대화형 이력 구성',
            observed(s, 'rebase') &&
              ids.length === groups.length + 1 &&
              same(Object.keys(files(s.git, ids[1])).sort(), expected),
            ids.join(' → '),
            '첫 기능 커밋에 포함된 경로와 전체 커밋 수를 보세요.',
          ),
          guard(
            '기준점과 최종 파일 유지',
            ids[0] === 'ca10001' && same(snap(s), snap(z)) && same(work(s), work(z)),
            changed(snap(s), snap(z)).join() || '동일',
          ),
        ]
      },
      why: b
        ? '기능별 구현 뒤에 해당 테스트와 수정을 배치해 두 독립 스냅샷을 만들었습니다.'
        : a
          ? '중간 기능을 보완 커밋 뒤로 옮겨 A만 하나로 묶었습니다.'
          : 'fixup이 이전 구현에 수정 내용을 합치고 최종 파일은 유지했습니다.',
    }
  })
  variants('G07-3', (a, b) => ({
    start: () => {
      const s = sample({ config: 'base\n' })
      s.git.refs.source = tip(s)
      if (a) advance(s, 'source', { lib: 'lib\n' }, 'dependency')
      advance(s, 'source', b ? { config: 'base\nfix=1\n' } : { fix: a ? 'use lib\n' : 'yes\n' }, 'fix')
      advance(s, 'source', { draft: 'later\n' }, 'unapproved')
      if (b) advance(s, 'main', { config: 'local\n' }, 'unique')
      return s
    },
    setup: a
      ? 'source에 dependency, fix, unapproved 순서로 커밋이 있습니다.'
      : b
        ? 'source의 fix는 config를 수정하며 main에는 local 설정이 있습니다.'
        : 'source의 fix 뒤에는 미승인 초안이 있습니다.',
    goal: a
      ? '의존성 다음 fix 순서로 두 변경만 main에 선별 적용하세요.'
      : b
        ? 'fix만 선별 적용하고 충돌한 config를 local과 fix=1 두 줄로 해결해 계속하세요.'
        : 'fix만 main에 선별 적용하고 draft는 제외하세요.',
    guide:
      'git log --oneline source로 ID를 봅니다. git cherry-pick ID로 변경을 옮기고 충돌 시 수정, git add, git cherry-pick --continue로 이어갑니다.',
    focus: a
      ? 'fix 단독으로는 의존 파일이 없습니다.'
      : b
        ? '상대 파일 전체를 택하면 local이 사라집니다.'
        : 'source의 끝 커밋이 목표가 아닙니다.',
    sol: [
      'git log --oneline source',
      'git cherry-pick ' + (a ? 'ca10002 ca10003' : 'ca10002'),
      ...(b
        ? ["printf 'local\\nfix=1\\n' > config", 'git add config', 'git cherry-pick --continue']
        : []),
    ],
    bad: a
      ? ['git cherry-pick ca10003']
      : b
        ? [
            'git cherry-pick ca10002',
            'git restore --theirs config',
            'git add config',
            'git cherry-pick --continue',
          ]
        : ['git merge source'],
    judge: (s, z) => [
      treeCheck(
        s,
        b
          ? { config: 'local\nfix=1\n' }
          : { config: 'base\n', ...(a ? { lib: 'lib\n' } : {}), fix: a ? 'use lib\n' : 'yes\n' },
      ),
      check(
        '선별 순서와 완료',
        !wt(s).pending &&
          wt(s).branch === 'main' &&
          same(
            history(s.git, tip(s))
              .filter((id) => !includes(z.git, tip(z), id))
              .reverse()
              .map((id) => s.git.commits[id].pickedFrom),
            a ? ['ca10002', 'ca10003'] : ['ca10002'],
          ),
        wt(s).pending?.kind || tip(s),
        '해당 변경만 순서대로 선별하세요.',
      ),
      branchGuard(s, z, 'source'),
    ],
    why: a
      ? '의존 커밋부터 적용해 수정이 필요로 하는 기반을 먼저 마련했습니다.'
      : b
        ? '대상 고유 설정을 유지한 해결본으로 선별 적용을 재개했습니다.'
        : '개별 변경만 가져와 뒤따른 초안은 원래 가지에 남겼습니다.',
  }))
}
