import { levelOf, baseOf, difficulty, grades, keywords } from './levels.js'
import { registerDocker } from './docker-course.js'
import { registerNetwork } from './network-course.js'
import { programming } from './program-course.js'
import { registerSQL } from './sql-course.js'
import { registerSSH } from './ssh-course.js'
import { extraLevels } from './track.js'
import { units, first, order } from './course.js'
import { basics } from './terminal-start.js'
first()
basics()
import { gitStart } from './git-start.js'
gitStart()
import { editing, sessions } from './terminal-interactive.js'
editing()
sessions()
import { automation } from './automation.js'
automation()
import { middle } from './git-middle.js'
middle()
import { advancedTerminal } from './terminal-advanced.js'
advancedTerminal()
import { advancedGit } from './git-advanced.js'
advancedGit()
import { permissions } from './options-permissions.js'
import { copying } from './options-copying.js'
import { search } from './options-search.js'
import { text } from './options-text.js'
import { gitFlags } from './options-git.js'
import { optionLevels } from './option-common.js'
import { register as linksPractice } from './daily-links.js'
import { register as adminPractice } from './daily-admin.js'
import { register as archivePractice } from './daily-archive.js'
import { register as systemPractice } from './daily-system.js'
import { register as shellPractice } from './daily-shell.js'
import { register as dataPractice } from './daily-data.js'
import { register as vimPractice } from './daily-vim.js'
import { register as deployPractice } from './daily-deploy.js'
import { register as gitCleanup } from './daily-git-clean.js'
import { register as gitFlow } from './daily-git-flow.js'
import { register as gitReview } from './daily-git-review.js'
for (const register of [
  linksPractice,
  adminPractice,
  archivePractice,
  systemPractice,
  shellPractice,
  dataPractice,
  vimPractice,
  deployPractice,
  gitCleanup,
  gitFlow,
  gitReview,
])
  register()
permissions()
copying()
search()
text()
gitFlags()
export { units, order }
export const topics = {
  T: {
    name: 'terminal-101',
    title: '터미널',
    desc: '경로 탐색부터 셸 자동화, Vim 편집과 여러 서버의 장애 복구까지 배웁니다. 권한·링크·복사와 백업, 로그 분석도 직접 연습하세요.',
    surface: 'shell',
    level: [
      '프롬프트에 처음 명령을 입력한다',
      '폴더를 오가며 파일을 찾아 읽는다',
      '파일을 복사하고 이름과 위치를 바꾼다',
      '필터와 파이프로 텍스트를 가공한다',
      'Vim에서 검색하고 수정한 결과를 저장한다',
      '세션을 구분해 작업 위치와 로그를 관리한다',
      '변수와 종료 코드로 실행을 제어한다',
      '인자를 받아 여러 파일을 처리하는 스크립트를 짠다',
      '권한과 중단된 작업을 진단하고 복구한다',
      '여러 호스트의 증거로 원인을 좁히고 검증한다',
    ],
  },
  G: {
    name: 'git-101',
    title: 'Git',
    desc: '첫 커밋에서 출발해 브랜치 협업과 충돌 해결, 릴리스 사고 수습까지 익힙니다. 추적 제외와 정리, 변경 이력 조사도 연습하세요.',
    surface: 'shell',
    level: [
      '빈 폴더에서 버전 관리를 시작한다',
      '파일을 선택해 첫 커밋을 만든다',
      '작업 트리와 인덱스의 차이를 설명한다',
      '두 시점의 변경을 찾아 파일을 복원한다',
      '브랜치를 만들고 독립 작업을 병합한다',
      '동료의 변경을 가져와 원격에 반영한다',
      '충돌을 해결하거나 병합 전으로 복구한다',
      '개인 이력을 묶고 필요한 커밋만 옮긴다',
      '유실된 커밋을 찾아 공개 이력을 안전하게 복구한다',
      '회귀 원인을 찾고 여러 릴리스 계열을 검증한다',
    ],
  },
}
topics.S = registerSSH()
topics.D = registerDocker()
topics.N = registerNetwork()
topics.Q = registerSQL()
const ordered = Object.entries(optionLevels).sort(([a], [b]) => Number(a.slice(1)) - Number(b.slice(1)))
for (const [code, [, entry]] of ordered) topics[code[0]].level[Number(code.slice(1)) - 1] = entry
topics.T.level.push(...programming().level)
topics.T.desc += ' 자료구조, 테스트 작성과 디버깅까지 실습합니다.'
export function catalog(md) {
  const titles = {},
    levels = {}
  let topic
  for (const line of md.split(/\r?\n/)) {
    if (line.startsWith('## 4.')) break
    if (line.startsWith('### ')) topic = line.includes('terminal') ? 'T' : 'G'
    const l = line.match(/^#### Lv(\d+) · (.+)/)
    if (l) levels[topic + l[1].padStart(2, '0')] = l[2]
    if (/^\| [TG]\d\d-\d \|/.test(line)) {
      const [, id, ...names] = line.split('|').map((x) => x.trim())
      for (const [n, suffix] of ['', 'a', 'b'].entries()) titles[id + suffix] = names[n]
    }
  }
  for (const [code, [name]] of ordered) levels[code] = name
  Object.assign(levels, extraLevels)
  for (const { id, options } of Object.values(units)) if (options.title) titles[id] = options.title
  const ids = Object.keys(topics)
    .flatMap((c) => Object.keys(levels).filter((l) => l[0] === c))
    .flatMap((l) => order.map((x) => l + '-' + x))
    .filter((id) => units[id])
  const list = ids.map((id, i) => {
    const { setup, goal, concept, focus, hints, explain, options, start } = units[id]
    const level = levelOf(id),
      kind = id.endsWith('b') ? '응용' : id.endsWith('a') ? '변형' : '기준'
    return {
      id,
      level,
      title: titles[id],
      kind,
      goal,
      setup,
      hints,
      explain,
      concept,
      focus,
      prior:
        options.prior ||
        (+level.slice(1) === 1 ? '사전 지식 없음' : topics[id[0]].level[+level.slice(1) - 1]),
      newSkill: options.skill || titles[baseOf(id)],
      guide: options.guide,
      flags: options.flags,
      keywords: options.flags || keywords(id),
      difficulty: difficulty[level],
      initial: start(),
      next: ids[i + 1]?.[0] === id[0] ? ids[i + 1] : null,
    }
  })
  return { topics, levels, titles, list, difficulty, grades }
}
