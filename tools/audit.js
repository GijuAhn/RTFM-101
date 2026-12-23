import fs from 'node:fs'
import assert from 'node:assert/strict'
import { catalog } from '../src/catalog.js'
import { expectedTotal, maxLevel, expectedLevels } from './expected.js'

const read = (name) => JSON.parse(fs.readFileSync('verification/' + name + '.json', 'utf8'))
const { list, levels, grades, difficulty, topics } = catalog(fs.readFileSync('PROJECT_PROMPT.md', 'utf8'))
const ids = list.map((x) => x.id)
const previous = (total, last) => {
  const before = read('base-' + total + '/lv1-' + last).map((x) => x.id)
  const old = new Set(before)
  assert.equal(old.size, total)
  assert.deepEqual(
    ids.filter((id) => old.has(id)),
    before,
    'Missing or reordered ' + total + ' release IDs',
  )
  return old
}
const original = previous(180, 10),
  prior = previous(225, 14)
const baseline = previous(324, 22),
  backend = previous(1026, 24)
const current = read('lv1-' + maxLevel)
assert.deepEqual(
  current.map((x) => x.id),
  ids,
)
assert.equal(new Set(ids).size, expectedTotal)
for (const x of current) {
  assert.ok(!x.initial && !x.wrong && x.pass && !x.reset && x.replay && x.rejected.length, x.id)
}
const counts = new Map()
const codes = [...new Set(list.map((t) => t.level))]
const lines = [
  '# 커리큘럼 전수 점검',
  '',
  '각 주제에서 반복해서 접하는 작업과 실수했을 때 보존해야 하는 상태를 기준으로 선별했다. 사용 빈도 통계는 수집하지 않았다. 검색어는 각 실습에서 연습하거나 결과를 대조할 때 쓰는 대표 명령과 옵션이다. 셸이나 Git의 모든 옵션을 망라하지 않는다.',
  '',
  '기존 180개와 확장판 225개·324개·1,026개의 모든 ID와 상대 순서를 대조했다. 현재 ' +
    codes.length +
    '레벨 ' +
    ids.length +
    '개 중 ' +
    (ids.length - backend.size) +
    '개가 1,026개 이후에 추가됐다. Q01~Q24는 같은 ID에서 Oracle 문법으로 전면 개편했다. 각 행의 세 가지 기술은 각각 기준·변형·응용으로 나뉜다. 모든 ID에서 초기 상태와 오답 거절, 정답, 초기화와 재풀이를 확인한 뒤 생성한 표다. [실행기 결과](lv1-' +
    maxLevel +
    '.json)와 [브라우저 대장](RESULTS.md)에서 과제별로 확인할 수 있다.',
  '',
  '## 백엔드 트랙',
  '',
  '| 트랙 | 실습 주제 | 과제 검사 |',
  '| --- | --- | --- |',
  '| SSH | 호스트 신뢰와 키 권한, 원격 명령, SCP·SFTP·rsync, 점프 서버, 로컬 포트 전달 | 접속 대상과 세션, 전송된 파일과 양쪽의 원본 |',
  '| Docker | 컨테이너, 이미지, 볼륨, Dockerfile, Compose, 배포와 복구 | 실행·네트워크 상태, 데이터 유지와 새 버전 응답 |',
  '| Network | 주소와 경로, TCP·UDP, DNS, HTTP와 TLS, 쿠키, CORS, 캐시, 프록시, API 계약과 멱등 처리 | 실제로 관찰한 가상 응답, 로그와 설정 |',
  '| SQL | Oracle 19c 문법, 조인, CTE, 실행 계획, 행 잠금, PL/SQL, 금융 원장 대사 | 두 표본의 결과·스키마·행, 실패 원인과 커밋 상태 |',
  '',
  '각 단계의 전체 ID·통합 과제 수·검증 결과를 [진행 기록](../PROGRESS.md)에 연결했다. [실습 환경의 경계](../README.md#실행-환경의-경계)에서 실행 방식과 제한을 확인할 수 있다.',
  '',
  '## 난이도 분류',
  '',
  '레벨 번호는 기존 진도와 바로가기를 유지한다. 배지는 필요한 판단과 복구 책임을 나타낸다. 예를 들어 링크 하나의 대상과 이름을 구분하는 T15는 초급이고 여러 세션의 증거를 대조하는 T09는 고급이다. [옵션 연습](../dist/index.html#options)과 레벨 선택에서 난이도로 좁힐 수 있다.',
  '',
  '| 배지 | 시작 기준 | 트랙별 레벨 수 | 전체 레벨 | 과제 |',
  '| --- | --- | --- | ---: | ---: |',
]
for (const [grade, desc] of Object.entries(grades)) {
  const these = codes.filter((k) => difficulty[k] === grade)
  const n = these.length
  counts.set(grade, n)
  const t = these.filter((k) => k[0] === 'T').length
  assert.ok(t && n > t)
  lines.push(
    '| [' +
      grade +
      '] | ' +
      desc +
      ' | ' +
      Object.entries(topics)
        .map(([key, topic]) => topic.title + ' ' + these.filter((k) => k[0] === key).length)
        .join(' · ') +
      ' | ' +
      n +
      ' | ' +
      n * 9 +
      ' |',
  )
}
assert.equal(
  [...counts.values()].reduce((a, b) => a + b, 0),
  codes.length,
)
lines.push(
  '',
  '## 누락과 보완 근거',
  '',
  '| 점검한 작업 | 225개에서 확인한 공백 | 보완한 내용 |',
  '| --- | --- | --- |',
  '| 파일 관리 | 삭제 범위 판단과 링크 수명 | T15에서 파일 한 개, 살아 있는 디렉터리 링크, 끊어진 링크를 각각 제거한다. 하드 링크와 심볼릭 링크의 차이, 빈 디렉터리와 재귀 삭제도 구분한다. [unlink](https://www.man7.org/linux/man-pages/man1/unlink.1%40%40coreutils.html) · [ln](https://man7.org/linux/man-pages/man1/ln.1%40%40coreutils.html) |',
  '| 권한과 저장소 | 기존 모드와 복사에 더해 소유자와 용량 조사 필요 | T11·T12의 권한·보존 실습을 유지하고 T16에서 소유권, 사용량, 크기·시각과 정리 대상 선정을 연결했다. T22는 권한 비트 검색, 사본의 소유권과 링크 관계, 단위가 섞인 사용량 순위를 검증한다. [GNU Coreutils](https://www.gnu.org/software/coreutils/manual/coreutils.pdf) |',
  '| 백업 | 복사 후의 압축과 선택 복원 | T17에서 목록 확인, 압축 스트림, 일부 경로 복구, 체크섬 실패와 재검사를 연습한다. [GNU tar](https://www.gnu.org/software/tar/manual/tar.pdf#page=55) |',
  '| 서비스 운영 | 프로세스 식별, 서비스와 로그의 상호 확인 | T18에서 가상 프로세스를 구별하고 일치하는 서비스와 로그를 대조한다. [pgrep](https://man7.org/linux/man-pages/man1/pgrep.1.html) · [journalctl](https://www.freedesktop.org/software/systemd/man/latest/journalctl.html) |',
  '| 셸과 자료 처리 | 경로·환경 변수의 적용 범위, 구조화 응답 | T19·T20에서 임시 경로와 환경, 명령 기록, 표 결합과 JSON 응답을 다룬다. [curl](https://curl.se/docs/manpage.html)은 내장 응답으로만 동작한다. |',
  '| Vim | 행 재사용과 범위 편집 | T21에서 직접 키를 눌러 행과 단어를 변경하고 범위를 한정해 치환한다. [Vim 편집 명령](https://vimhelp.org/change.txt.html) |',
  '| 저장소 정리 | 무시 규칙, 추적 중단, 삭제 전 점검 | G12에서 무시 규칙의 적용 대상을 확인하고 미리보기 후 정리한다. [gitignore](https://git-scm.com/docs/gitignore) · [git clean](https://git-scm.com/docs/git-clean) |',
  '| 협업과 조사 | 작업 상태별 되돌리기, 불필요한 참조 정리와 변경 근거 추적 | G13·G14에서 작업 트리와 인덱스를 구별하고 참조와 행별 변경 이력을 조사한다. [git reset](https://git-scm.com/docs/git-reset) · [git fetch](https://git-scm.com/docs/git-fetch) · [git blame](https://git-scm.com/docs/git-blame) |',
)
const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('|', '&#124;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
for (const [topic, n] of Object.entries(expectedLevels)) {
  lines.push(
    '',
    '## ' + topics[topic].title + ' · ' + n + '레벨 ' + n * 9 + '개',
    '',
    '| 난이도와 레벨 | 구분 | 기술 1 | 기술 2 | 기술 3 |',
    '| --- | --- | --- | --- | --- |',
  )
  for (const k of codes.filter((k) => k[0] === topic)) {
    const items = list.filter((t) => t.level === k)
    const first = items[0].id
    const edition = original.has(first)
      ? '원본'
      : prior.has(first)
        ? '옵션 확장'
        : baseline.has(first)
          ? '실무 확장'
          : topic === 'Q'
            ? 'Oracle'
            : backend.has(first)
              ? '백엔드'
              : '개발 기본기'
    const cells = [1, 2, 3].map((i) => {
      const group = items.filter((t) => t.id.startsWith(k + '-' + i))
      assert.deepEqual(
        group.map((x) => x.kind),
        ['기준', '변형', '응용'],
      )
      const words = [...new Set(group.flatMap((t) => t.keywords.split(' · ')))]
      assert.ok(words.every((x) => x.trim()))
      return '<code>' + words.map(escape).join('</code> · <code>') + '</code>'
    })
    lines.push(
      '| [' +
        difficulty[k] +
        '] [Lv' +
        Number(k.slice(1)) +
        ' · ' +
        levels[k] +
        '](../dist/index.html#' +
        k +
        ') | ' +
        edition +
        ' | ' +
        cells.join(' | ') +
        ' |',
    )
  }
}
lines.push(
  '',
  '검사와 표 생성은 npm test로 재실행한다. [실행 환경과 제한](../README.md#실행-환경의-경계)에서 브라우저 실습의 범위를 확인할 수 있다.',
  '',
)
fs.writeFileSync('verification/CURRICULUM.md', lines.join('\n'))
console.log(
  'PASS preserved 180, 225, 324 and 1026 IDs, ' +
    codes.length +
    ' levels, ' +
    ids.length +
    ' graded exercises',
  Object.fromEntries(counts),
)
