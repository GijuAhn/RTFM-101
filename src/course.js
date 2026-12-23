import { tab, lab } from './model.js'
import { database } from './git.js'
export const units = {}
export const order = ['1', '1a', '2', '2a', '3', '3a', '1b', '2b', '3b']
export const check = (label, pass, value, tip = '목표와 현재 상태를 다시 비교하세요.') => ({
  label,
  pass: !!pass,
  value: String(value ?? '없음').slice(0, 280),
  tip,
})
export const guard = (label, pass, value, tip = '유지할 항목을 확인하고 변경한 부분만 되돌리세요.') => ({
  ...check(label, pass, value, tip),
  keep: true,
})
export const observed = (s, type, fn = () => true) => s.events.some((e) => e.type === type && fn(e))
export const ran = (s, name, fn = () => true) =>
  observed(s, 'run', (e) => !e.code && e.name === name && fn(e))
export const keysIn = (str) => ({
  type: 'keys',
  keys: str
    .split(/(<Esc>|<CR>|<BS>|<Up>|<Down>)/)
    .flatMap(
      (p) =>
        ({
          '<Esc>': ['Escape'],
          '<CR>': ['Enter'],
          '<BS>': ['Backspace'],
          '<Up>': ['ArrowUp'],
          '<Down>': ['ArrowDown'],
        })[p] || [...p],
    ),
})
export function showAction(a) {
  if (typeof a === 'string') return a
  if (a.type === 'keys') return a.keys.map((k) => (k.length > 1 ? '‹' + k + '›' : k)).join('')
  if (a.type === 'profile') return '프로필 ' + a.key + '에 ' + a.name + ':' + a.port + ' 저장'
  if (a.type === 'connect') return a.key + ' 연결'
  if (a.type === 'log')
    return a.key ? '로그 ' + a.key + (a.append ? ' 이어쓰기' : ' 기록 시작') : '로그 중지'
  if (a.type === 'tab') return a.index + 1 + '번 탭'
  return (
    { disconnect: '연결 해제', reconnect: '재연결', interrupt: 'Ctrl+C', tick: '진행 확인' }[a.type] ||
    a.type
  )
}
export function unit(
  id,
  start,
  setup,
  goal,
  concept,
  focus,
  solution,
  wrong,
  judge,
  explain,
  options = {},
) {
  if (units[id]) throw Error('duplicate ' + id)
  const hints = [concept, focus, options.hint || solution.map(showAction).join('\n')]
  const test = async (s) => {
    const rows = await judge(s, start())
    if (!rows.length || rows.some((x) => !x?.label)) throw Error('Missing rule ' + id)
    return rows
  }
  units[id] = { id, start, setup, goal, concept, focus, hints, solution, wrong, test, explain, options }
}
export function first() {
  unit(
    'T01-1',
    () => lab(),
    '연습용 셸이 열려 있습니다. $ 뒤에 입력하고 Enter를 누르면 실행됩니다.',
    '현재 폴더의 절대 경로를 출력하세요. /로 시작하는 한 줄을 확인합니다.',
    '프롬프트는 입력을 기다리는 표시입니다. pwd는 현재 작업 위치를 출력합니다.',
    '경로를 직접 타이핑해도 현재 위치를 조회한 기록은 남지 않습니다.',
    ['pwd'],
    ['echo /lab'],
    (s) => [
      check(
        '현재 위치 조회',
        ran(s, 'pwd', (e) => e.out.trim() === e.cwd && e.cwd === '/lab'),
        s.events.find((e) => e.name === 'pwd')?.out,
        '$ 뒤에 pwd를 입력하고 Enter를 누르세요.',
      ),
      guard('시작 폴더 유지', tab(s).cwd === '/lab', tab(s).cwd),
    ],
    'pwd가 셸의 현재 위치를 읽었습니다. /lab은 루트 / 아래의 lab 폴더입니다.',
  )
  unit(
    'G01-1',
    () => ({ ...lab(), git: database() }),
    '빈 /lab에서 시작합니다. 연습용 작성자 Learner가 설정되어 있습니다.',
    '현재 폴더를 Git 저장소로 초기화하세요. 첫 커밋은 만들지 않습니다.',
    'git init은 현재 폴더에 이력을 관리할 .git을 준비합니다.',
    '상태 패널에서 main과 첫 커밋 전 표시를 확인하세요.',
    ['git init'],
    ['git status'],
    (s) => [
      check(
        '/lab 저장소 생성',
        !!s.git.trees['/lab'],
        Object.keys(s.git.trees).join(', ') || '저장소 없음',
        '저장소를 만들 폴더에서 git init을 실행하세요.',
      ),
      guard(
        '빈 작업 트리와 이력 유지',
        !Object.keys(s.git.commits).length &&
          !Object.keys(s.hosts.local.files).length &&
          Object.keys(s.git.trees).length <= 1,
        Object.keys(s.git.commits).length + ' commits',
      ),
    ],
    'git init은 .git을 준비하고 HEAD가 main을 가리키게 합니다. 아직 파일을 기록한 커밋은 없습니다.',
  )
}
