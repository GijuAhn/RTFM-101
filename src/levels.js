export const grades = {
  기초: '안내에 따라 한 가지 도구로 기본 동작을 익힙니다.',
  초급: '경로·옵션·대상을 선택하고 변경 결과를 확인합니다.',
  중급: '여러 조건과 도구를 조합해 필요한 상태만 바꿉니다.',
  고급: '여러 상태의 원인을 진단하고 기존 작업을 지키며 복구합니다.',
}
// Difficulty belongs to the content. The stable level number is only an address.
const groups = {
  기초: 'T01 T02 G01',
  초급: 'T03 T04 T05 T11 T12 T15 T19 G02 G03 G04 G11 G12',
  중급: 'T06 T07 T08 T13 T14 T16 T17 T20 T21 T22 G05 G06 G13 G14',
  고급: 'T09 T10 T18 G07 G08 G09 G10',
}
export const difficulty = {}
for (const [grade, ids] of Object.entries(groups))
  for (const level of ids.split(' ')) {
    if (difficulty[level] || !grades[grade]) throw Error('Invalid difficulty ' + level)
    difficulty[level] = grade
  }
export const levelOf = (id) => id.split('-')[0]
export const baseOf = (id) => id.replace(/[ab]$/, '')
// Search terms describe the operation without exposing exercise answers.
const original = {
  T01: ['pwd · cd', 'ls · cd', 'ls -a · cat · cd'],
  T02: ['mkdir -p · cp', 'mv · 따옴표', 'mkdir · cp · 와일드카드'],
  T03: ['grep · awk · >', 'cat · grep · sort · >>', 'awk · sort · uniq -c'],
  T04: ['Vim i · cc · :wq', 'Vim / · n · u · :q!', 'Vim dd · :wq'],
  T05: ['SecureCRT 프로필 · 연결', 'SecureCRT 탭 · pwd · cd', 'SecureCRT 로그 · hostname · cat'],
  T06: ['셸 변수 · 인용', '표준 오류 · 2> · 리다이렉션', '종료 상태 · && · ||'],
  T07: ['bash · printf · $1', 'for · if · test · "$@"', 'bash · $# · exit'],
  T08: ['stat · chmod u+r · u+x', 'Ctrl+C · 중단', 'batch list · resume'],
  T09: ['SecureCRT · cat · 탭', '로그 · cat · printf', 'probe · 세션 로그'],
  T10: ['bash · fleet · 사전 검사', 'fleet save · restore', 'bash · fleet · 재실행'],
  G01: ['git init · git rev-parse', 'git status · git add', 'git commit -m'],
  G02: ['git diff · --staged', 'git restore --staged', 'git add · git add -p'],
  G03: ['git log · git show', 'git diff · HEAD', 'git restore --source'],
  G04: ['git switch -c', 'git switch · git commit', 'git merge'],
  G05: ['git clone · git remote -v', 'git fetch · git diff', 'git push · git merge'],
  G06: ['git status · git show', 'git merge --abort', 'git add · git rm · git merge --continue'],
  G07: ['git commit --amend', 'git rebase -i · Vim', 'git cherry-pick'],
  G08: ['git stash list · apply', 'git reflog · git branch', 'git revert'],
  G09: ['git bisect', 'git worktree', 'git cherry-pick · check'],
  G10: [
    'git log --left-right · git fetch',
    'git fetch · git merge · git push',
    'git stash · git revert · git tag',
  ],
}
export const keywords = (id) => original[levelOf(id)]?.[Number(baseOf(id).at(-1)) - 1]
