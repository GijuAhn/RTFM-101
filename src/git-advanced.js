import { copy, same } from './model.js'
import { check, guard, observed } from './course.js'
import { tree, history, files, record, work, changed } from './git.js'
import { sample } from './git.js'
import { advance, snap, tip, wt, preserveHistory, preserveWork } from './git-start.js'
import { variants, peer, remote, includes, branchGuard, treeCheck } from './git-middle.js'
const tested = (s, id, root) =>
  observed(s, 'check', (e) => e.id === id && !e.code && e.clean && (!root || e.root === root))
const suite = (s, id, root) =>
  check(
    '커밋 검사 ' + id,
    tested(s, id, root),
    s.events
      .filter((e) => e.type === 'check')
      .map((e) => e.id + ' exit ' + e.code)
      .join(', '),
    '새 커밋과 디스크가 같은 상태에서 check를 다시 실행하세요.',
  )
export function advancedGit() {
  variants('G08-1', (a, b) => {
    const patch = { app: 'in progress\n', doc: 'later\n' }
    return {
      start: () => {
        const s = sample({ app: 'base\n', doc: 'old\n' }),
          g = s.git
        g.refs.feature = tip(s)
        if (b) {
          g.refs.scratch = tip(s)
          advance(s, 'feature', { extra: 'feature\n' }, 'branch file')
        }
        g.stash = [
          {
            msg: 'work',
            branch: b ? 'scratch' : 'feature',
            id: tip(s),
            f: copy(patch),
            index: { ...snap(s), ...(b ? { app: patch.app } : {}) },
          },
        ]
        if (a)
          g.stash.unshift({
            msg: 'other',
            branch: 'main',
            id: tip(s),
            f: { ...snap(s), doc: 'other\n' },
            index: snap(s),
          })
        return s
      },
      setup: a
        ? '서로 다른 임시 보관 항목이 있습니다. main에서 시작합니다.'
        : b
          ? 'scratch의 work 항목에서 app만 준비되어 있었습니다. feature에는 extra가 있습니다.'
          : 'feature의 work를 보관한 후 main으로 전환했습니다.',
      goal:
        'feature에 work의 app과 doc 수정을 복원하세요. ' +
        (a
          ? 'other 항목은 그대로 둡니다.'
          : b
            ? 'app만 스테이징하고 doc은 미준비로 두며 extra를 유지합니다.'
            : '두 변경은 스테이징하지 않습니다.'),
      guide:
        'git stash list로 이름과 번호를 찾습니다. git stash apply [--index] stash@{번호}는 항목을 유지하며 복원하고 pop은 성공 시 항목을 제거합니다.',
      focus: a
        ? '가장 최근 항목이 work인지 확인하세요.'
        : b
          ? '기본 apply는 인덱스 경계를 복원하지 않습니다.'
          : '보관한 변경을 꺼낼 때 현재 브랜치를 확인하세요.',
      sol: [
        'git stash list',
        'git switch feature',
        'git stash apply ' + (b ? '--index ' : '') + (a ? 'stash@{1}' : 'stash@{0}'),
      ],
      bad: a
        ? ['git switch feature', 'git stash pop']
        : b
          ? ['git switch feature', 'git stash apply']
          : ['git stash apply'],
      judge: (s, z) => {
        const base = files(z.git, z.git.refs.feature)
        return [
          check(
            'feature 작업 복구',
            wt(s).branch === 'feature' && same(work(s), { ...base, ...patch }),
            wt(s).branch + ' ' + changed(base, work(s)),
            '브랜치와 보관 항목을 점검하세요.',
          ),
          check(
            '인덱스 경계',
            same(wt(s).index, { ...base, ...(b ? { app: patch.app } : {}) }),
            changed(base, wt(s).index),
            '복원할 준비 상태를 보세요.',
          ),
          guard(
            '다른 항목과 이력 유지',
            same(s.git.refs, z.git.refs) && (!a || s.git.stash.some((x) => same(x, z.git.stash[0]))),
            s.git.stash.map((x) => x.msg),
          ),
        ]
      },
      why: a
        ? '목록의 이름으로 필요한 보관본만 골라 다른 작업을 보존했습니다.'
        : b
          ? '인덱스와 파일을 따로 복원해 원래 준비된 경계와 대상 고유 파일을 유지했습니다.'
          : '현재 feature에 작업을 복원하고 main에는 커밋을 추가하지 않았습니다.',
    }
  })
  variants('G08-2', (a, b) => ({
    start: () => {
      const s = sample({ app: 'live\n' }),
        g = s.git
      const lost = record(g, { app: 'lost\n' }, a ? 'detached experiment' : 'lost part', [tip(s)])
      if (b) {
        const last = record(g, { app: 'lost\n', fix: 'ok\n' }, 'lost end', [lost])
        const temp = record(g, { app: 'temp\n' }, 'temporary', [tip(s)])
        wt(s).reflog = [temp, tip(s), last, lost]
        s.hosts.local.files['/lab/app'] = 'unfinished\n'
      } else wt(s).reflog = [lost, tip(s)]
      return s
    },
    setup: a
      ? 'detached HEAD에서 experiment 후 main으로 돌아왔습니다.'
      : b
        ? '위치 이동 여러 번 뒤 연속된 lost 두 건을 잃었습니다. 현재 app에도 수정이 있습니다.'
        : '이전 위치의 lost part 커밋을 가리키는 가지가 없습니다.',
    goal:
      'reflog에서 ' +
      (a ? 'detached experiment' : b ? 'lost 연속 작업의 끝' : 'lost part') +
      '을 찾아 rescue 브랜치로 연결하세요. 현재 main과 작업은 유지합니다.',
    guide:
      'git reflog는 로컬 HEAD 이동 기록입니다. git branch 이름 HEAD@{번호} 또는 커밋 ID로 전환 없이 연결할 수 있습니다.',
    focus: b
      ? '가장 최근 임시 위치도 첫 lost 커밋도 끝점은 아닙니다.'
      : a
        ? '브랜치 목록에 없는 detached 커밋의 ID를 찾으세요.'
        : '직전 위치의 메시지를 조사하세요.',
    sol: ['git reflog', 'git branch rescue HEAD@{' + (b ? 3 : 1) + '}'],
    bad: [
      'git reflog',
      b ? 'git branch rescue HEAD@{4}' : a ? 'git switch --detach HEAD@{1}' : 'git branch rescue HEAD',
    ],
    judge: (s, z) => [
      check(
        '이동 기록과 복구 끝점',
        observed(s, 'reflog') && s.git.refs.rescue === wt(z).reflog[b ? 2 : 0],
        s.git.refs.rescue,
        '메시지와 부모 관계를 함께 확인하세요.',
      ),
      guard(
        '현재 브랜치·인덱스 유지',
        wt(s).branch === 'main' && tip(s) === tip(z) && same(wt(s).index, wt(z).index),
        wt(s).branch,
      ),
      preserveWork(s, z),
    ],
    why: b
      ? '마지막 lost에서 부모까지 연결해 두 커밋을 살리고 현재 편집을 유지했습니다.'
      : a
        ? 'detached 상태의 작업도 이동 기록에서 찾아 참조를 만들 수 있습니다.'
        : '옛 HEAD에 이름을 붙여 다시 접근 가능한 상태가 됐습니다.',
  }))
  variants('G08-3', (a, b) => ({
    start: () => {
      const s = sample({ app: 'ok\n' }),
        g = s.git
      if (b) {
        const root = tip(s)
        const side = record(g, { app: 'bad\n', import: 'bad\n' }, 'incoming', [root])
        const first = advance(s, 'main', { local: 'keep\n' }, 'main baseline')
        const x = advance(s, 'main', { app: 'bad\n', import: 'bad\n' }, 'bad merge')
        g.commits[x].parents = [first, side]
      } else advance(s, 'main', { app: 'bad\n' }, 'bad change')
      if (a || b) advance(s, 'main', { doc: 'later\n' }, 'valid follow-up')
      return remote(s)
    },
    setup: b
      ? 'bad merge의 첫 부모가 기존 main, 두 번째가 잘못 유입된 가지입니다. 이후 doc이 추가됐습니다.'
      : a
        ? 'bad change 다음 정상 doc 변경도 공개됐습니다.'
        : '마지막 bad change가 이미 공유됐습니다.',
    goal:
      '공개 이력은 유지하고 ' +
      (b
        ? '유입된 병합 변경만 새 커밋으로 취소하세요. 기존 main과 후속 doc은 유지합니다.'
        : a
          ? '중간의 bad change만 취소해 doc은 유지하세요.'
          : '마지막 문제만 새 커밋으로 취소하세요.'),
    guide: 'git revert 커밋은 역변경을 기록합니다. 병합은 -m 부모번호로 남길 기준을 정합니다.',
    focus: b
      ? '첫 부모에 상대적인 차이만 제거합니다.'
      : a
        ? '마지막 커밋은 정상 작업입니다.'
        : 'reset은 공개된 끝점을 후퇴시킵니다.',
    sol: [
      'git log --oneline',
      b ? 'git revert -m 1 HEAD~1' : a ? 'git revert HEAD~1' : 'git revert HEAD',
    ],
    bad: [b ? 'git revert -m 2 HEAD~1' : a ? 'git revert HEAD' : 'git reset --hard HEAD~1'],
    judge: (s, z) => [
      treeCheck(s, {
        app: 'ok\n',
        ...(a || b ? { doc: 'later\n' } : {}),
        ...(b ? { local: 'keep\n' } : {}),
      }),
      check(
        '공개 이력 뒤의 새 커밋',
        tip(s) !== tip(z) && includes(s.git, tip(s), tip(z)),
        history(s.git, tip(s)),
        '기존 커밋이 조상이어야 합니다.',
      ),
      guard(
        '원격과 로컬 내용 보존',
        same(s.git.remote, z.git.remote) && same(snap(s), work(s)),
        s.git.remote.main,
      ),
    ],
    why: b
      ? '기존 main을 기준으로 유입분만 되돌려 정상 후속 커밋은 유지했습니다.'
      : a
        ? '역패치는 중간 변경만 취소해 뒤따른 문서 수정이 남습니다.'
        : '취소도 새 기록으로 추가해 이미 공유한 이력을 보존했습니다.',
  }))
  maintenance()
  release()
}
function maintenance() {
  variants('G09-1', (a, b) => {
    const manual = [
      'git bisect start HEAD ca10001',
      'check',
      'git bisect bad',
      'check',
      'git bisect good',
      'check',
      a ? 'git bisect skip' : 'git bisect good',
    ]
    return {
      start: () => {
        const s = sample({ result: 'good\n' })
        for (let i = 2; i <= 7; i++)
          advance(
            s,
            'main',
            { result: a && i === 3 ? 'skip\n' : i >= 4 ? 'bad\n' : 'good\n', version: String(i) + '\n' },
            'build ' + i,
          )
        s.git.rule = 'bisect'
        return s
      },
      setup:
        'ca10001은 정상, HEAD는 실패입니다. check는 0 정상, 1 실패, 125 판정 불가입니다.' +
        (a ? ' 중간에 빌드 불가 지점이 있습니다.' : ''),
      goal: a
        ? '판정 불가 지점을 건너뛰고 최초 실패를 단정할 수 있는지 남은 후보를 확인하세요.'
        : b
          ? 'check를 자동 판정에 연결해 최초 실패를 찾은 뒤 조사 전 브랜치로 돌아오세요.'
          : 'check로 각 지점을 검증해 최초 실패 커밋을 찾으세요.',
      guide:
        'git bisect start 실패 정상으로 시작합니다. check 후 git bisect good, bad 또는 skip을 사용합니다. git bisect run check로 자동화하며 reset으로 복귀합니다.',
      focus: a
        ? '125를 정상이나 실패로 간주하면 불확실한 경계를 숨깁니다.'
        : b
          ? '탐색 후 원래 HEAD까지 복원합니다.'
          : '검사 결과에 맞는 쪽만 범위를 줄입니다.',
      sol: b ? ['git bisect start HEAD ca10001', 'git bisect run check', 'git bisect reset'] : manual,
      bad: b
        ? ['git bisect start HEAD ca10001', 'git bisect run check']
        : a
          ? [...manual.slice(0, -1), 'git bisect good']
          : ['git bisect start HEAD ca10001', 'check', 'git bisect good'],
      judge: (s, z) => {
        const r = s.events.findLast((e) => e.type === 'bisect')
        const answers = a ? ['ca10003', 'ca10004'] : ['ca10004']
        return [
          check(
            '탐색 결과',
            same(r?.possible, answers) && (!a || r.skipped.includes('ca10003')),
            r?.possible,
            '건너뛴 지점과 실패 경계를 확인하세요.',
          ),
          check(
            '실제 검사 판정',
            r &&
              (r.auto ||
                (!b &&
                  ['ca10002', 'ca10003', 'ca10004'].every((id) =>
                    observed(s, 'check', (e) => e.id === id && e.clean),
                  ))),
            r?.tests,
            '중간 지점에서도 check를 실행하세요.',
          ),
          guard(
            '브랜치 이력과 복귀',
            same(s.git.refs, z.git.refs) &&
              (!b ||
                (wt(s).branch === 'main' &&
                  tip(s) === tip(z) &&
                  !wt(s).bisect &&
                  same(work(s), work(z)))),
            wt(s).branch || '조사 중',
          ),
        ]
      },
      why: a
        ? '경계 바로 앞이 판정 불가여서 두 후보 중 최초 회귀를 단정할 수 없습니다.'
        : b
          ? '종료 코드로 탐색한 뒤 reset으로 시작 브랜치와 파일을 복원했습니다.'
          : '검사 결과로 정상·실패 경계를 좁혀 첫 실패 지점을 확정했습니다.',
    }
  })
  variants('G09-2', (a, b) => {
    const name = b ? 'hot' : 'maint'
    const fix = ['cd /tmp/patch', 'echo fixed > app', 'git add app', 'git commit -m hotfix', 'check']
    return {
      start: () => {
        const s = sample({ app: 'dev\n' }),
          g = s.git
        g.rule = 'hot'
        g.refs.maint = tip(s)
        advance(s, 'maint', { app: 'broken\n' }, 'maintenance')
        if (a || b) s.hosts.local.files['/lab/app'] = 'my current edit\n'
        if (b) {
          g.trees['/tmp/open'] = tree('maint', files(g, g.refs.maint))
          s.hosts.local.dirs.push('/tmp/open')
          s.hosts.local.files['/tmp/open/app'] = 'colleague edit\n'
        }
        return s
      },
      setup: b
        ? 'maint는 /tmp/open에서 동료가 사용 중입니다. main에도 미커밋 작업이 있습니다.'
        : a
          ? 'main의 app에 미커밋 수정이 있습니다.'
          : 'main과 maint가 분리되어 있습니다.',
      goal:
        '별도 worktree에서 ' +
        (b ? 'maint 기반 hot 브랜치를 만들어 ' : 'maint의 ') +
        'app을 fixed 한 줄로 고치고 커밋 후 check를 통과하세요. ' +
        (b
          ? '기존 두 트리는 건드리지 마세요.'
          : a
            ? '기존 미커밋 수정은 유지하세요.'
            : 'main은 유지하세요.'),
      guide:
        'git worktree list로 점유를 확인합니다. git worktree add [-b 새브랜치] /tmp/경로 브랜치로 생성하고 cd로 이동합니다. check가 현재 트리를 검사합니다.',
      focus: b
        ? '이미 열린 maint를 다시 사용하지 않고 그 시점에서 분기하세요.'
        : a
          ? '기존 트리를 전환하지 마세요.'
          : '별도 작업 디렉터리 안에서 커밋하세요.',
      sol: ['git worktree list', 'git worktree add ' + (b ? '-b hot ' : '') + '/tmp/patch maint', ...fix],
      bad: b
        ? ['git worktree add /tmp/patch maint']
        : a
          ? ['git restore app', 'git worktree add /tmp/patch maint', ...fix]
          : ['git switch maint', ...fix.slice(1)],
      judge: (s, z) => {
        const root = Object.keys(s.git.trees).find((k) => k !== '/lab' && s.git.trees[k].branch === name),
          id = s.git.refs[name]
        return [
          check(
            '별도 트리와 유지보수 커밋',
            root && files(s.git, id).app === 'fixed\n' && includes(s.git, id, z.git.refs.maint),
            root,
            '작업 트리 경로와 브랜치의 시작점을 확인하세요.',
          ),
          suite(s, id, root),
          preserveWork(s, z),
          branchGuard(s, z),
          ...(b
            ? [
                guard(
                  '점유 중인 트리 보존',
                  same(work(s, '/tmp/open'), work(z, '/tmp/open')) &&
                    s.git.refs.maint === z.git.refs.maint,
                  work(s, '/tmp/open').app,
                ),
              ]
            : []),
        ]
      },
      why: b
        ? '점유된 유지보수 브랜치의 커밋을 기준으로 새 가지를 만들어 동료의 편집은 그대로 남았습니다.'
        : a
          ? '작업 트리를 분리해 로컬 수정과 긴급 패치를 독립적으로 유지했습니다.'
          : '별도 트리의 maint에만 검증한 변경을 남겼습니다.',
    }
  })
  variants('G09-3', (a, b) => {
    const fix = (k, val) => [
      'git switch ' + k,
      'echo ' + val + ' > app',
      'git add app',
      'git commit -m fix',
      'check',
    ]
    return {
      start: () => {
        const s = sample({ app: 'broken\n', api: 'v1\n' }),
          g = s.git
        g.refs.lts = g.refs.stable = tip(s)
        if (a) advance(s, 'lts', { app: 'safe\n' }, 'backport')
        if (b) advance(s, 'stable', { api: 'v2\n' }, 'new interface')
        g.rule = 'release'
        return s
      },
      setup:
        '두 계열은 lts와 stable입니다. api가 v1이면 app은 safe, v2이면 safe2 한 줄이어야 합니다.' +
        (a
          ? ' 한 계열에는 동등한 수정이 있습니다.'
          : b
            ? ' 인터페이스가 다릅니다.'
            : ' 두 계열 모두 결함이 있습니다.'),
      goal:
        'main을 유지하고 두 릴리스에서 필요한 app 변경만 커밋하고 각각 check를 통과하세요. ' +
        (a
          ? '이미 해결된 브랜치의 커밋은 추가하거나 바꾸지 마세요.'
          : b
            ? '버전별 계약을 지키세요.'
            : '다른 기능을 섞지 마세요.'),
      guide:
        'git switch 브랜치로 이동하고 cat api로 버전을 확인합니다. check는 현재 계열의 계약을 검사합니다.',
      focus: a
        ? '적용 여부는 같은 효과의 파일과 검사로 판단합니다.'
        : b
          ? '같은 결함도 버전마다 허용되는 내용이 다릅니다.'
          : '두 브랜치에서 각각 커밋 후 검증하세요.',
      sol: [
        ...(a ? ['git switch lts', 'check'] : fix('lts', 'safe')),
        ...fix('stable', b ? 'safe2' : 'safe'),
      ],
      bad: a
        ? ['git switch lts', 'git commit --amend -m unrelated', 'check', ...fix('stable', 'safe')]
        : b
          ? [...fix('lts', 'safe'), ...fix('stable', 'safe')]
          : fix('lts', 'safe'),
      judge: (s, z) => [
        ...['lts', 'stable'].flatMap((k) => {
          const id = s.git.refs[k],
            old = z.git.refs[k]
          return [
            check(
              k + ' 버전별 변경',
              same(files(s.git, id), {
                ...files(z.git, old),
                app: b && k === 'stable' ? 'safe2\n' : 'safe\n',
              }) && includes(s.git, id, old),
              id,
              '해당 계열의 API와 패치만 반영됐는지 확인하세요.',
            ),
            suite(s, id),
          ]
        }),
        branchGuard(s, z),
        ...(a ? [branchGuard(s, z, 'lts')] : []),
      ],
      why: a
        ? '이미 수정된 계열은 검사만 하고 누락된 곳에만 커밋을 추가했습니다.'
        : b
          ? '각 버전이 요구하는 값을 선택해 두 인터페이스의 검사를 통과했습니다.'
          : '두 계열을 각각 검증해 기본 브랜치와 무관한 패치를 유지했습니다.',
    }
  })
}
function release() {
  variants('G10-1', (a, b) => {
    const diagnosis = a ? 'local own\nremote peer\n' : b ? 'remote peer\n' : 'local own\nremote peer\n'
    const compare = [
      'git fetch',
      'git log --left-right ' + (a ? '--cherry-pick ' : '') + 'main...origin/main',
      'git diff main origin/main',
    ]
    return {
      start: () => {
        const s = remote(sample({ app: 'base\n' }))
        if (a) {
          advance(s, 'main', { shared: 'yes\n' }, 'first version')
          peer(s, { shared: 'yes\n' }, 'equivalent')
        }
        if (!b) advance(s, 'main', { own: 'my change\n' }, 'local only')
        if (b) {
          advance(s, 'main', { temp: 'on\n' }, 'temporary feature')
          advance(s, 'main', { temp: null }, 'Revert temporary feature')
        }
        peer(s, { peer: 'their change\n' }, 'peer only')
        return s
      },
      setup:
        '로컬 main과 origin/main이 갈라졌습니다. ' +
        (a
          ? '같은 효과의 수정이 다른 ID로 존재합니다.'
          : b
            ? '한쪽에서만 취소된 임시 변경이 있습니다.'
            : '양쪽 고유 변경을 구분하세요.'),
      goal:
        '최신 양쪽 이력을 조사하고 report에 실제 한쪽에만 남은 파일을 local 파일명, remote 파일명 순으로 한 줄씩 쓰세요. ' +
        (a
          ? '동등한 패치를 제외합니다.'
          : b
            ? '순효과가 사라진 취소 쌍은 제외합니다.'
            : '병합하지 않습니다.'),
      guide:
        'git log --left-right main...origin/main은 양쪽 전용 이력, --cherry-pick은 동등 패치 제외입니다. git diff A B로 끝점을 볼 수 있습니다. local은 로컬에만 남은 파일입니다.',
      focus: a
        ? '커밋 ID와 패치가 같은지는 다른 질문입니다.'
        : b
          ? '취소 이력은 남지만 temp는 최종 트리에 없습니다.'
          : '원격이 아니라 로컬에만 있는 작업도 적으세요.',
      sol: [...compare, "printf '" + diagnosis.replaceAll('\n', '\\n') + "' > report"],
      bad: [
        ...compare,
        a
          ? "printf 'local own\\nlocal shared\\nremote peer\\nremote shared\\n' > report"
          : b
            ? "printf 'local temp\\nremote peer\\n' > report"
            : 'echo remote peer > report',
      ],
      judge: (s, z) => {
        const p = z.git.remote.main,
          h = tip(z),
          f = work(s)
        delete f.report
        return [
          check(
            '고유 변경 보고서',
            work(s).report === diagnosis,
            work(s).report,
            '커밋 수 대신 방향별 최종 변경을 확인하세요.',
          ),
          check(
            '최신 양쪽 비교 근거',
            s.git.tracking['origin/main'] === p &&
              observed(s, 'log', (e) => e.shown.includes(p) && e.shown.includes(h)) &&
              observed(s, 'diff', (e) => e.refs.includes(h) && e.refs.includes(p)),
            s.events.filter((e) => e.type === 'log').map((e) => e.shown),
            '양쪽 커밋 목록과 최종 파일 차이를 모두 조사하세요.',
          ),
          preserveHistory(s, z),
          guard(
            '원래 파일·인덱스와 원격 유지',
            same(f, work(z)) && same(wt(s).index, wt(z).index) && same(s.git.remote, z.git.remote),
            Object.keys(f),
          ),
        ]
      },
      why: a
        ? '동등한 패치를 걸러 실제로 한쪽에만 있는 두 변경을 찾았습니다.'
        : b
          ? '취소 쌍은 끝점에 차이를 만들지 않아 복구 대상에서 빠집니다.'
          : '변경 방향을 양쪽에서 확인해 통합 전 필요한 작업을 구분했습니다.',
    }
  })
  variants('G10-2', (a, b) => {
    const fix = ['echo fixed > app', 'git add app', 'git commit -m hotfix']
    const integrate = ['git fetch', 'git merge origin/main']
    const client = ['echo "v2 fixed" > client', 'git add client', 'git commit -m adapt']
    return {
      start: () => {
        const s = remote(sample({ app: 'broken\n', api: 'v1\n', client: 'v1\n' })),
          g = s.git
        g.rule = 'hot'
        if (a) g.arrival = { on: 'push', delta: { doc: 'late\n' }, msg: 'late work' }
        else peer(s, b ? { api: 'v2\n' } : { doc: 'peer\n' })
        return s
      },
      setup:
        'app을 fixed 한 줄로 고쳐야 합니다. ' +
        (a
          ? '첫 push 직전에 동료 변경이 도착합니다.'
          : b
            ? '동료의 api가 v2이면 client는 v2 fixed 한 줄이어야 합니다.'
            : '동료가 문서 변경을 먼저 올렸습니다.'),
      goal:
        '동료 작업과 긴급 수정을 통합하고 최종 커밋에서 check를 통과한 뒤 origin main에 반영하세요. ' +
        (a
          ? '처음 검사 후 거절을 재현하고 새 상태에서 재검사합니다.'
          : b
            ? '자동 병합 직후의 실패를 확인한 다음 서로 다른 인터페이스를 맞추세요.'
            : '동료 변경은 보존하세요.'),
      guide:
        'git fetch로 원격 추적 상태를 갱신합니다. check는 현재 app과 인터페이스를 검사합니다. git push origin main은 연습 원격에만 반영됩니다.',
      focus: a
        ? '검사한 커밋이 바뀌면 이전 성공은 유효하지 않습니다.'
        : b
          ? '텍스트 병합 성공은 코드 호환성을 보장하지 않습니다.'
          : '두 작업을 모두 포함하는 커밋을 검사하세요.',
      sol: [
        ...fix,
        ...(a ? ['check', 'git push'] : []),
        ...integrate,
        ...(b ? ['check', ...client] : []),
        'check',
        'git push',
      ],
      bad: [...fix, 'check', ...(a ? ['git push'] : []), ...integrate, 'git push'],
      judge: (s, z) => {
        const g = s.git,
          id = g.remote.main,
          now = files(g, id)
        const log = s.events,
          ix = (type) => log.findIndex((e) => e.type === type)
        return [
          check(
            '통합 결과 반영',
            id === g.refs.main &&
              now.app === 'fixed\n' &&
              (b
                ? now.api === 'v2\n' && now.client === 'v2 fixed\n'
                : now.doc === (a ? 'late\n' : 'peer\n')),
            JSON.stringify(now),
            '원격 main의 최종 파일을 확인하세요.',
          ),
          suite(s, id),
          check(
            '검사 후 푸시',
            log.findLastIndex((e) => e.type === 'push' && e.dest === id) >
              log.findIndex((e) => e.type === 'check' && e.id === id && !e.code && e.clean),
            id,
            '최종 커밋을 검사한 뒤 푸시하세요.',
          ),
          ...(a || b
            ? [
                check(
                  '사고 재현',
                  a
                    ? ix('arrival') >= 0 &&
                        ix('rejected') > ix('check') &&
                        ix('check') >= 0 &&
                        log.slice(0, ix('rejected')).some((e) => e.type === 'check' && !e.code && e.clean)
                    : observed(
                        s,
                        'check',
                        (e) =>
                          e.code === 1 &&
                          includes(g, e.id, z.git.remote.main) &&
                          files(g, e.id).app === 'fixed\n',
                      ),
                  log.filter((e) => ['arrival', 'rejected', 'check'].includes(e.type)).map((e) => e.type),
                  '처음 결과와 새 결과의 차이를 관찰하세요.',
                ),
              ]
            : []),
          guard(
            '공개 이력·동료 커밋 보존',
            includes(g, id, tip(z)) && includes(g, id, g.peer.main),
            g.peer.main,
          ),
        ]
      },
      why: a
        ? '거절 뒤 동료 커밋까지 포함한 새 끝점을 다시 검사하고 반영했습니다.'
        : b
          ? '충돌 없이 합쳐진 인터페이스 차이를 검사로 찾아 양쪽 요구에 맞췄습니다.'
          : '동료 이력을 통합한 커밋을 직접 검사해 공유 브랜치를 전진시켰습니다.',
    }
  })
  variants('G10-3', (a, b) => {
    const prep = ['git stash push -u -m personal', 'git revert HEAD', 'check']
    const second = [
      'git fetch',
      'git merge origin/main',
      'echo ok > compat',
      'git add compat',
      'git commit -m compatible',
      'check',
    ]
    return {
      start: () => {
        const s = sample({ app: 'stable\n', compat: b ? 'broken\n' : 'ok\n', notes: 'base\n' })
        advance(s, 'main', { app: 'bad\n' }, 'bad release')
        remote(s)
        const g = s.git
        g.rule = 'incident'
        s.hosts.local.files['/lab/notes'] = 'private draft\n'
        s.hosts.local.files['/lab/local'] = 'personal\n'
        if (a) g.tags['v1.1'] = tip(s)
        if (b) g.arrival = { on: 'failure', delta: { doc: 'late\n' }, msg: 'late peer' }
        return s
      },
      setup:
        '공개된 bad release 이후 app 장애가 발생했습니다. notes 수정과 미추적 local은 개인 작업입니다. 정상 app은 stable, compat는 ok 한 줄입니다. ' +
        (a
          ? 'v1.1 태그가 이미 쓰였습니다.'
          : b
            ? '첫 복구 검사 실패 직후 동료의 문서 커밋이 도착합니다.'
            : '현재 태그는 비어 있습니다.'),
      goal:
        '공개 이력을 보존하고 장애를 복구하세요. ' +
        (b
          ? '첫 app 복구의 실패를 확인하고 동료 변경을 통합해 재검증한 지점에만 v1.1을 생성하세요.'
          : a
            ? 'v1.1을 보존하고 검사에 통과한 새 지점에 v1.2를 만드세요.'
            : '검사한 커밋에 v1.1 태그를 생성하세요.') +
        ' 개인 파일은 원래 미커밋 상태로 돌려놓으세요.',
      guide:
        'git stash push -u는 미추적 파일도 보관합니다. check는 현재 파일과 커밋을 대조합니다. git tag 이름 [시점]으로 태그를 만들고 git tag로 조회합니다. 실습 원격은 origin입니다.',
      focus: b
        ? '실패 직후 최신 원격을 조사하고 새 끝점을 다시 검사하세요.'
        : a
          ? '기존 태그를 덮지 않고 다음 번호를 선택합니다.'
          : '검사할 때는 개인 변경이 없어야 합니다.',
      sol: [
        ...prep,
        ...(b ? second : []),
        ...(a ? ['git tag'] : []),
        'git tag ' + (a ? 'v1.2' : 'v1.1'),
        'git stash pop',
      ],
      bad: [
        ...prep,
        ...(b ? second.slice(0, -1) : []),
        'git tag v1.1',
        'git stash pop',
        ...(!b && !a ? ['git add notes'] : []),
      ],
      judge: (s, z) => {
        const g = s.git,
          name = a ? 'v1.2' : 'v1.1',
          id = g.tags[name],
          f = snap(s),
          e = s.events
        const tag = e.findIndex((x) => x.type === 'tag' && x.oid === id && x.name === name)
        const testedBefore = e
          .slice(0, Math.max(0, tag))
          .some((x) => x.type === 'check' && x.id === id && x.clean && !x.code)
        return [
          check(
            '복구·검사 후 태그',
            id === tip(s) &&
              testedBefore &&
              f.app === 'stable\n' &&
              f.compat === 'ok\n' &&
              same(Object.keys(g.tags).sort(), [...Object.keys(z.git.tags), name].sort()),
            JSON.stringify(g.tags),
            '정상 커밋을 먼저 검사하고 사용 가능한 이름으로 태그를 만드세요.',
          ),
          ...(b
            ? [
                check(
                  '첫 실패와 동료 반영',
                  observed(
                    s,
                    'check',
                    (x) => x.clean && x.code === 1 && files(g, x.id).app === 'stable\n',
                  ) &&
                    observed(s, 'arrival') &&
                    f.doc === 'late\n' &&
                    includes(g, id, g.peer.main),
                  g.peer.main,
                  '복구 실패 뒤 새로 도착한 동료 변경과 호환성 파일을 보세요.',
                ),
              ]
            : []),
          guard(
            '개인 변경 미커밋 보존',
            same(work(s), { ...f, notes: 'private draft\n', local: 'personal\n' }) &&
              same(wt(s).index, f) &&
              f.notes === 'base\n' &&
              !f.local,
            changed(wt(s).index, work(s)),
            '원래 개인 수정과 미추적 파일을 되돌리세요.',
          ),
          guard(
            '공개 이력과 기존 태그 보존',
            includes(g, tip(s), tip(z)) &&
              includes(g, g.remote.main, tip(z)) &&
              (!a || g.tags['v1.1'] === tip(z)),
            g.remote.main,
          ),
        ]
      },
      why: b
        ? '실패한 지점에는 태그를 붙이지 않고 동료 작업과 호환성 수정을 담은 검증본만 표시했습니다.'
        : a
          ? '이전 태그 의미와 개인 작업을 보존하면서 새 검증본을 구분했습니다.'
          : '공개 이력을 되감지 않고 복구 커밋을 검증한 뒤 개인 변경을 되살렸습니다.',
    }
  })
}
