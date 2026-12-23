import { machine, same, copy } from './model.js'
import { check, guard, observed } from './course.js'
import { sample, work, files, record } from './git.js'
import { wt, tip, snap, advance, preserveHistory, preserveWork } from './git-start.js'
import { exercise as task } from './option-common.js'

function edits() {
  const s = sample({ app: 'v1\n', guide: 'draft\n', '.gitignore': '*.tmp\n' })
  wt(s).index.guide = 'ready\n'
  Object.assign(machine(s).files, {
    '/lab/app': 'v2\n',
    '/lab/guide': 'ready\n',
    '/lab/note': 'local\n',
    '/lab/build.tmp': 'ignored\n',
  })
  return s
}
function stash(include) {
  return (s, z) => {
    const saved = work(z),
      left = { ...snap(z), 'build.tmp': 'ignored\n' }
    delete saved['build.tmp']
    if (!include) {
      delete saved.note
      left.note = 'local\n'
    }
    const entry = s.git.stash[0]
    return [
      check(
        '임시 보관 범위와 이름',
        s.git.stash.length === 1 &&
          entry?.msg === 'review' &&
          same(entry.f, saved) &&
          same(entry.index, wt(z).index),
        entry ? Object.keys(entry.f) : '보관 없음',
        '미추적 파일과 제외된 파일을 구분하세요.',
      ),
      check(
        '남아 있는 파일과 인덱스',
        same(work(s), left) && same(wt(s).index, snap(z)),
        Object.keys(work(s)),
        '추적 수정은 보관하고 원래 인덱스를 비우세요.',
      ),
      preserveHistory(s, z),
    ]
  }
}
function series() {
  const s = sample({ app: 'base\n', guide: 'old\n' })
  advance(s, 'main', { app: 'change\n' }, 'private')
  machine(s).files['/lab/guide'] = 'draft\n'
  return s
}
function undo(staged) {
  return (s, z) => {
    const old = z.git.commits[tip(z)].parents[0]
    return [
      check(
        '브랜치 한 단계 이동',
        wt(s).branch === 'main' && tip(s) === old,
        tip(s),
        '직전 커밋의 부모를 선택하세요.',
      ),
      check(
        staged ? '변경을 준비 상태로 유지' : '변경을 준비 해제',
        same(wt(s).index, staged ? snap(z) : snap(z, old)),
        wt(s).index.app,
        'git diff와 git diff --cached로 위치를 구분하세요.',
      ),
      preserveWork(s, z),
      guard('기존 커밋 객체 보존', same(s.git.commits, z.git.commits), Object.keys(s.git.commits)),
    ]
  }
}
function remote() {
  const s = sample({ app: 'base\n', readme: 'keep\n' })
  const next = record(s.git, { ...snap(s), app: 'shared\n' }, 'team', [tip(s)], 'Mina')
  s.git.remote = { main: next }
  s.git.tracking = { 'origin/main': tip(s), 'origin/old': tip(s) }
  s.git.upstream.main = 'origin/main'
  return s
}
export function register() {
  task(
    'G13-1',
    '미추적 메모는 남기고 변경 임시 보관',
    'git stash push -m · git stash list',
    edits,
    'app은 수정됐고 guide는 준비된 상태입니다. note는 미추적, build.tmp는 제외 파일입니다.',
    '추적 중인 변경과 준비 상태를 review 이름으로 임시 보관하세요. note와 build.tmp는 작업 폴더에 두세요.',
    'git stash push에 -m으로 보관 이름을 붙입니다. 기본 대상은 추적 중인 변경입니다.',
    '이 작업에서는 -u를 넣으면 메모까지 사라집니다.',
    'git stash push -m review',
    'git stash push -u -m review',
    stash(false),
    '작업 트리의 추적 변경과 인덱스가 함께 보관됐습니다. 추적하지 않던 두 파일은 그대로입니다.',
  )
  task(
    'G13-1a',
    '미추적 메모까지 함께 보관',
    'git stash push -u -m · --include-untracked',
    edits,
    '이번에는 note가 작업의 일부이고 build.tmp만 현지에 남겨야 합니다.',
    'app과 guide 변경 및 note까지 review로 임시 보관하세요. 제외 파일 build.tmp는 보관 대상에서 빼세요.',
    '-u는 미추적 파일을 포함합니다. 제외 규칙으로 무시된 파일은 이 범위에 들어가지 않습니다.',
    '목록에 이름만 확인하지 말고 작업 폴더에서 note가 정리됐는지도 보세요.',
    'git stash push -u -m review',
    'git stash push -m review',
    stash(true),
    '미추적 메모가 보관본으로 이동했습니다. 무시된 산출물은 남아 있어 다시 만들 필요가 없습니다.',
  )
  task(
    'G13-1b',
    '보관본을 남기면서 인덱스까지 복구',
    'git stash apply --index · git stash list',
    () => {
      const s = edits(),
        f = work(s)
      delete f['build.tmp']
      s.git.stash = [{ branch: 'main', msg: 'review', id: tip(s), f, index: copy(wt(s).index) }]
      wt(s).index = copy(snap(s))
      Object.assign(machine(s).files, { '/lab/guide': 'draft\n', '/lab/app': 'v1\n' })
      delete machine(s).files['/lab/note']
      return s
    },
    'review에는 준비한 guide, 미준비 app과 미추적 note가 들어 있습니다. 작업 폴더에는 build.tmp도 남아 있습니다.',
    'review에서 작업 내용과 준비 상태를 복원하세요. 같은 보관본과 build.tmp를 남기고 커밋은 만들지 마세요.',
    'stash apply는 보관본을 유지하고 --index는 보관 당시 준비 상태의 복원도 시도합니다.',
    'pop은 성공 시 보관본을 지웁니다. --index를 생략하면 guide가 준비 상태로 돌아오지 않습니다.',
    'git stash apply --index stash@{0}',
    'git stash apply stash@{0}',
    (s, z) => [
      check(
        '수정·메모·준비 상태 복구',
        same(work(s), work(edits())) && same(wt(s).index, z.git.stash[0].index),
        wt(s).index.guide,
        '준비 상태와 작업 상태를 따로 확인하세요.',
      ),
      guard('보관본 유지', same(s.git.stash, z.git.stash), s.git.stash.length),
      preserveHistory(s, z),
    ],
    '같은 변경 내용이 작업 트리에 있어도 인덱스 상태는 다를 수 있습니다. 원래 보관본을 남겨 재사용할 수 있습니다.',
    { bad: [['git stash pop --index']] },
  )
  task(
    'G13-2',
    '개인 커밋을 풀고 준비 상태 유지',
    'git reset --soft HEAD~1',
    series,
    'main의 마지막 커밋은 아직 공유하지 않은 app 변경입니다. guide에는 별도 수정이 있습니다.',
    '마지막 커밋 한 개를 풀어 app을 준비 상태로 돌리세요. guide는 미준비로 남기고 두 파일의 내용을 보존하세요.',
    'reset --soft는 브랜치 위치만 움직여 인덱스와 작업 내용을 유지합니다.',
    'HEAD~1은 첫 번째 부모입니다. 주변의 미준비 수정도 그대로 남아야 합니다.',
    'git reset --soft HEAD~1',
    'git reset --mixed HEAD~1',
    undo(true),
    '브랜치만 이전으로 옮겨 app 변경을 즉시 다시 커밋할 수 있는 상태로 남겼습니다.',
  )
  task(
    'G13-2a',
    '개인 커밋을 풀고 변경을 다시 선택할 준비',
    'git reset --mixed HEAD~1',
    series,
    '마지막 app 변경을 세부 검토한 다음 다시 선택해야 합니다. guide의 별도 수정도 필요합니다.',
    '브랜치를 한 단계 이전으로 옮기고 app과 guide 변경을 모두 미준비 상태로 남기세요. 작업 내용은 지우지 마세요.',
    'reset --mixed는 브랜치와 인덱스를 기준 커밋으로 맞추고 작업 트리는 유지합니다.',
    '인덱스에 app이 남으면 아직 준비 상태입니다. --hard는 작업 내용도 덮습니다.',
    'git reset --mixed HEAD~1',
    'git reset --soft HEAD~1',
    undo(false),
    '두 변경 모두 작업 트리에서 다시 고를 수 있습니다. 공개 이력의 취소는 기존 G08에서 다룹니다.',
    { bad: [['git reset --hard HEAD~1']] },
  )
  task(
    'G13-2b',
    '한 파일의 준비와 작업 내용만 과거로 복원',
    'git restore --source --staged --worktree · -SW',
    () => {
      const s = series()
      wt(s).index.guide = 'draft\n'
      machine(s).files['/lab/app'] = 'local\n'
      wt(s).index.app = 'candidate\n'
      return s
    },
    'app에는 HEAD 버전, 준비한 버전, 추가 수정한 버전이 다릅니다. guide는 이미 준비됐습니다.',
    '현재 브랜치 위치는 유지하고 app의 인덱스와 작업 파일만 HEAD~1 내용으로 복원하세요. guide의 기존 준비도 남기세요.',
    'restore --source는 기준을 정하고 --staged와 --worktree는 적용할 위치를 선택합니다.',
    '한쪽에만 적용하면 같은 파일의 다른 버전이 하나 남습니다.',
    'git restore --source=HEAD~1 --staged --worktree app',
    'git restore --source=HEAD~1 app',
    (s, z) => [
      check(
        '두 위치의 app 복원',
        same(work(s), { app: 'base\n', guide: 'draft\n' }) && same(wt(s).index, work(s)),
        wt(s).index.app,
        '두 위치의 내용을 비교하세요.',
      ),
      guard('guide 준비 유지', wt(s).index.guide === wt(z).index.guide, wt(s).index.guide),
      preserveHistory(s, z),
    ],
    '브랜치 전체를 옮기지 않고 app 한 경로에만 과거 버전을 적용했습니다.',
    { alts: [['git restore -SW --source HEAD~1 app']] },
  )
  task(
    'G13-3',
    '원격에서 사라진 추적 참조 정리',
    'git fetch --prune · git fetch -p',
    remote,
    '원격에서는 old 브랜치가 사라졌고 main은 한 단계 전진했습니다. 로컬은 그대로 두어야 합니다.',
    '원격 상태를 가져오고 origin/old 추적 참조를 제거하세요. 로컬 main과 작업 파일은 유지하세요.',
    'fetch --prune은 원격에서 사라진 참조에 대응하는 원격 추적 이름도 정리합니다.',
    '일반 fetch는 새 main을 가져오지만 오래된 추적 이름이 남습니다.',
    'git fetch --prune origin',
    'git fetch origin',
    (s, z) => [
      check(
        '원격 추적 참조 정리',
        same(s.git.tracking, { 'origin/main': z.git.remote.main }),
        Object.keys(s.git.tracking),
        '삭제된 원격 브랜치의 추적 이름까지 정리하세요.',
      ),
      ...[preserveWork(s, z), preserveHistory(s, z)],
      guard('원격 유지', same(s.git.remote, z.git.remote), s.git.remote.main),
    ],
    '로컬 브랜치와 작업 파일은 그대로이고 원격 추적 이름만 현재 원격과 일치합니다.',
  )
  task(
    'G13-3a',
    '병합 커밋 없이 최신 원격 반영',
    'git pull --ff-only',
    remote,
    '로컬 main은 원격보다 정확히 한 커밋 뒤에 있습니다. 두 이력이 갈라진 경우에는 자동 병합을 원하지 않습니다.',
    'fast-forward만 허용하는 pull로 main의 위치와 작업 트리, 인덱스를 원격 최신 버전으로 맞추세요. 새 커밋을 만들지 마세요.',
    '--ff-only는 새 병합 커밋이 필요한 상황에서 진행을 멈추도록 합니다.',
    'fetch만으로는 로컬 작업 내용이 바뀌지 않습니다. 작업 트리에서 shared를 확인하세요.',
    'git pull --ff-only origin main',
    'git fetch origin',
    (s, z) => {
      const dest = z.git.remote.main
      return [
        check(
          '빠른 전진과 파일 반영',
          observed(s, 'fetch', (e) => e.ffOnly && e.pull) &&
            tip(s) === dest &&
            same(work(s), files(z.git, dest)) &&
            same(wt(s).index, work(s)),
          tip(s),
          '빠른 전진만 허용하세요.',
        ),
        guard(
          '새 커밋과 원격 변경 없음',
          same(s.git.commits, z.git.commits) && same(s.git.remote, z.git.remote),
          Object.keys(s.git.commits),
        ),
      ]
    },
    '원격 쪽의 기존 커밋으로 main을 전진시켜 별도 병합 커밋 없이 같은 스냅샷을 사용합니다.',
  )
  task(
    'G13-3b',
    '이미 병합된 로컬 브랜치만 삭제',
    'git branch --merged · git branch -d',
    () => {
      const s = sample({ app: 'v1\n' })
      s.git.refs.done = tip(s)
      s.git.refs.open = tip(s)
      advance(s, 'main', { app: 'v2\n' }, 'ship')
      advance(s, 'open', { app: 'trial\n' }, 'experiment')
      return s
    },
    'main과 두 작업 브랜치가 있습니다. 한 브랜치에는 아직 통합하지 않은 작업이 있습니다.',
    'main에 이미 포함된 브랜치를 조회하고 그중 현재 브랜치가 아닌 것만 삭제하세요. 미병합 이력과 작업 트리는 보존하세요.',
    'git branch --merged는 현재 커밋에서 도달할 수 있는 브랜치를, -d는 병합된 브랜치의 삭제를 지원합니다.',
    '이름만 보고 판단하지 말고 main에서 도달 가능한지 확인하세요. 현재 브랜치는 유지합니다.',
    ['git branch --merged', 'git branch -d done'],
    ['git branch --merged', 'git branch -d open'],
    (s, z) => [
      check(
        '병합 여부 조회와 정리',
        observed(
          s,
          'inspectGit',
          (e) => e.command === 'branch' && e.merged && e.names.includes('done'),
        ) && same(s.git.refs, { main: z.git.refs.main, open: z.git.refs.open }),
        Object.keys(s.git.refs),
        '완료한 로컬 브랜치만 제거하세요.',
      ),
      guard(
        '현재 위치와 이력 유지',
        wt(s).branch === 'main' && same(s.git.commits, z.git.commits),
        wt(s).branch,
      ),
      preserveWork(s, z),
    ],
    '도달 가능한 완료 브랜치의 이름만 제거했습니다. 미병합 브랜치와 모든 커밋은 유지됐습니다.',
  )
}
