import { unit, check, guard } from './course.js'
import { machine, path, own, same } from './model.js'
import { initialTime } from './file-options.js'

import { levelOf, baseOf } from './levels.js'
export const optionLevels = {
  T22: [
    '권한 점검과 배포 사본 검증',
    '소유권, 링크, 파일 크기를 구분해 결과를 검증한다',
    '권한 표기, 재귀 복사, 링크와 파이프',
  ],
  T15: ['파일 삭제와 링크 관리', '원본, 별도 사본과 링크 이름을 구분한다', '상대 경로와 파일 목록'],
  T16: ['소유권·용량·정리 대상 조사', '모드와 소유자, 크기와 날짜를 구별한다', '권한 표기, 목록과 검색'],
  T17: ['압축·백업·무결성 확인', '원본을 보호하며 필요한 항목만 복구한다', '경로, 복사와 리다이렉션'],
  T18: [
    '프로세스·서비스와 로그 진단',
    '장애 증거를 찾고 지정한 서비스만 복구한다',
    '프로세스 ID, 로그 검색과 종료 상태',
  ],
  T19: ['셸 환경과 작업 경로', '작업 폴더와 변수의 적용 범위를 구분한다', '경로, 인용과 셸 변수'],
  T20: ['표·JSON·응답 처리', '필터를 연결해 결과를 다시 사용할 수 있게 저장한다', '파이프, 열과 문자열'],
  T21: ['Vim 반복 편집과 치환', '일반 모드에서 행을 이동하고 변경을 저장한다', 'Vim 모드와 저장·취소'],
  G12: ['추적 제외와 작업 폴더 정리', '인덱스와 미추적 경로를 구분한다', 'git status, add, 경로 지정'],
  G13: [
    '임시 보관·커밋 조정·동기화',
    '브랜치 포인터와 작업 트리의 변화를 예측한다',
    '브랜치, 인덱스와 원격 추적',
  ],
  G14: [
    '코드 검색과 변경 근거 추적',
    '조사할 경로와 비교할 시점을 구분한다',
    'Git 로그, 커밋과 차이 조회',
  ],
  T11: ['권한 확인과 변경', '파일과 폴더를 구분하고 경로를 지정한다', '경로와 ls의 기본 사용'],
  T12: [
    '속성을 보존하는 복사와 생성',
    '파일 모드를 읽고 복사할 대상 경로를 고른다',
    '파일 복사와 권한 표기',
  ],
  T13: [
    '파일 찾기와 로그 검색',
    '표준 출력을 파일로 저장하고 파이프로 연결한다',
    '경로, 리다이렉션과 파이프',
  ],
  T14: [
    '텍스트 편집과 비교',
    '여러 줄의 텍스트에서 원하는 열과 행을 찾는다',
    '텍스트 필터와 입출력 연결',
  ],
  G11: [
    'Git 변경 범위와 이력 조회',
    'HEAD와 인덱스, 작업 트리의 차이를 설명한다',
    'Git의 작업 트리, 인덱스와 커밋',
  ],
}
const intro = {
  'T11-1': 'ls [옵션] 경로로 목록을 봅니다. 긴 형식의 첫 열에 파일 종류와 권한이 있습니다.',
  'T11-2': 'chmod 모드 경로로 권한을 바꿉니다. ls -l로 실행 전후를 비교하세요.',
  'T11-3': 'chmod의 -R은 지정한 폴더와 그 아래 모든 항목에 적용됩니다. 먼저 ls -laR로 범위를 확인하세요.',
  'T12-1':
    'cp [옵션] 원본 대상 순서로 입력합니다. stat -c "%a %Y %n" 경로는 모드, 수정 시각, 이름을 보여 줍니다.',
  'T12-2':
    'cp [옵션] 원본 대상 순서입니다. 대상 폴더가 이미 있는지 ls -ld로 확인하세요. cp --help로 지원 옵션을 볼 수 있습니다.',
  'T12-3':
    'mkdir는 폴더를 만들고 mv는 항목을 옮깁니다. ls -ld 경로로 폴더 자체의 모드를 확인할 수 있습니다.',
  'T13-1': 'find 시작경로 조건으로 탐색합니다. 결과를 저장하기 전에 화면에서 대상 경로를 확인하세요.',
  'T13-2':
    'grep [옵션] 패턴 파일은 조건에 맞는 행을 보여 줍니다. 패턴을 따옴표로 묶어 셸의 해석을 막을 수 있습니다.',
  'T13-3': '줄을 추리는 명령은 |로 연결할 수 있습니다. 첫 명령이 출력한 행이 다음 명령의 입력이 됩니다.',
  'T14-1': 'sed [옵션] 편집식 파일 순서로 입력합니다. 편집식은 작은따옴표로 감싸세요.',
  'T14-2': '열을 고르는 cut과 순서를 정하는 sort는 구분자를 지정할 수 있습니다. 첫 열의 번호는 1입니다.',
  'T14-3': 'diff [옵션] 원본 대상 순서로 비교합니다. 두 파일에 차이가 있으면 종료 코드 1을 반환합니다.',
  'G11-1':
    'git status는 작업 상태를, git diff는 두 상태의 차이를 보여 줍니다. 조회 전후에 아래 인덱스를 대조하세요.',
  'G11-2':
    'git add는 다음 커밋에 담을 범위를 정합니다. git status -s의 첫 칸에서 준비된 변경을 확인하세요.',
  'G11-3': 'git log [옵션] -- 경로로 이력을 좁힐 수 있습니다. 최신 커밋부터 출력됩니다.',
}
export function exercise(
  id,
  title,
  flags,
  start,
  setup,
  goal,
  concept,
  focus,
  solution,
  wrong,
  judge,
  explain,
  extra = {},
) {
  unit(
    id,
    start,
    setup,
    goal,
    concept,
    focus,
    Array.isArray(solution) ? solution : [solution],
    Array.isArray(wrong) ? wrong : [wrong],
    judge,
    explain,
    {
      title,
      flags,
      skill: title,
      prior: optionLevels[levelOf(id)][2],
      guide: id.endsWith('b') ? undefined : intro[baseOf(id)] || '연습 도구 · ' + flags,
      ...extra,
    },
  )
}
export const abs = (name) => path('/lab', name)
export const names = (h) => [...h.dirs, ...Object.keys(h.files), ...Object.keys(h.links || {})]
export const mode = (h, p) =>
  h.modes[p] ?? (h.dirs.includes(p) ? 0o755 : own(h.files, p) ? 0o644 : undefined)
export const stamp = (h, p) => h.mtimes?.[p] ?? initialTime
export const oct = (n) => (n === undefined ? '없음' : n.toString(8).padStart(3, '0'))
export const short = (p) => p.replace(/^\/lab\//, '')
export function untouched(s, z, except = []) {
  const h = machine(s),
    original = machine(z)
  const allowed = new Set(except.map(abs))
  const diff = [...new Set([...names(original), ...names(h)])].filter(
    (p) =>
      !allowed.has(p) &&
      (original.files[p] !== h.files[p] ||
        original.links?.[p] !== h.links?.[p] ||
        original.binary?.[p] !== h.binary?.[p] ||
        !same(original.owners?.[p], h.owners?.[p]) ||
        mode(h, p) !== mode(original, p) ||
        stamp(h, p) !== stamp(original, p)),
  )
  return guard(
    '그 외 파일·폴더와 속성 보존',
    !diff.length,
    diff.length ? diff.map(short).join(', ') : '변경 없음',
    '대상이 아닌 경로의 내용, 권한, 수정 시각이나 새로 생긴 파일을 확인하세요.',
  )
}
export function modes(expected) {
  return (s, z) => {
    const h = machine(s),
      original = machine(z)
    const entries = Object.entries(expected)
    const details = entries.map(([n, m]) => [
      mode(h, abs(n)) === m,
      n + ' ' + oct(mode(h, abs(n))) + ' / 목표 ' + oct(m),
    ])
    const errors = details.filter(([ok]) => !ok)
    const changed = Object.keys(expected).find(
      (n) =>
        original.files[abs(n)] !== h.files[abs(n)] ||
        original.dirs.includes(abs(n)) !== h.dirs.includes(abs(n)) ||
        stamp(original, abs(n)) !== stamp(h, abs(n)),
    )
    return [
      check(
        '대상별 권한',
        !errors.length,
        (errors.length ? errors : details).map((d) => d[1]).join(', '),
        '소유자·그룹·기타 순서로 각 자리의 읽기 4, 쓰기 2, 실행 1을 비교하세요.',
      ),
      guard('내용·종류·수정 시각 유지', !changed, changed || '원본과 동일'),
      untouched(s, z, Object.keys(expected)),
    ]
  }
}
export function view(name, test, label, tip, code = 0) {
  return (s, z) => {
    const runs = s.events.filter((e) => e.type === 'run' && e.name === name)
    const match = runs.find((e) => e.code === code && test(e))
    return [
      check(label, !!match, match?.out || runs.at(-1)?.out || '조회 결과 없음', tip),
      untouched(s, z),
    ]
  }
}
export function report(name, expected, normalize = (x) => x) {
  return (s, z) => {
    const text = machine(s).files[abs(name)]
    return [
      check(
        name + ' 내용',
        text !== undefined && normalize(text) === normalize(expected),
        text === undefined ? '아직 생성되지 않음' : text || '빈 파일',
        '출력 순서와 누락·초과 행, 파일 경로를 확인하세요.',
      ),
      untouched(s, z, [name]),
    ]
  }
}
