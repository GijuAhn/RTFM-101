import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { catalog } from '../src/catalog.js'
const load = (file) => JSON.parse(fs.readFileSync('verification/' + file + '.json', 'utf8'))
import { expectedTotal, expectedLevels, maxLevel } from './expected.js'
const engine = load('lv1-' + maxLevel)
const browser = load('chrome-all')
assert.equal(load('chrome-edge').results.length, 12)
const hash = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const { list, levels, topics, difficulty } = catalog(fs.readFileSync('PROJECT_PROMPT.md', 'utf8'))
assert.equal(hash('dist/app.js'), browser.artifact)
assert.equal(load('chrome-edge').artifact, browser.artifact)
assert.deepEqual(
  engine.map((x) => x.id),
  list.map((x) => x.id),
)
assert.deepEqual(browser.ids.slice().sort(), list.map((x) => x.id).sort())
assert.ok(
  browser.wrong &&
    browser.initialRejected === expectedTotal &&
    browser.passed === expectedTotal &&
    browser.reloaded === expectedTotal,
)
assert.equal(engine.length, expectedTotal)
const lines = [
  '# 검증 대장',
  '',
  'Chrome ' +
    browser.version +
    ' · ' +
    expectedTotal +
    '개 초기 미통과 · ' +
    expectedTotal +
    '개 오답 거절 · 초기화 후 ' +
    expectedTotal +
    '개 통과 · 새로고침 후 ' +
    expectedTotal +
    '개 유지',
  '',
  '실행기에서 모든 ID의 판정 전후 상태를 대조하고 초기화와 재풀이를 한 번 더 검사했다. 브라우저에서는 실제 명령 입력, Vim 키, 세션 폼과 버튼을 사용했다. 각 행은 실행기와 브라우저의 ID 집합이 일치하고 모든 검사가 통과한 경우에만 기록된다.',
  '',
  '- [난이도와 명령어 전수 점검](CURRICULUM.md)',
  '- [실행기 결과](lv1-' + maxLevel + '.json)',
  '- [Chrome 전체 결과](chrome-all.json)',
  '- [Chrome 화면과 격리 검사](chrome-edge.json)',
  '- [단계별 진행과 재현 절차](../PROGRESS.md)',
  '- 단계 완료 시점의 과제별 기록은 [SSH](checkpoint-S.json), [Docker](checkpoint-D.json), [Network](checkpoint-N.json), [Oracle SQL](checkpoint-Q.json), [터미널 추가 단원](checkpoint-T.json)에 있다.',
  '- [개발 역량 점검](PROGRAMMER-AUDIT.md)과 [Oracle 19c 실습 범위](ORACLE.md)에서 학습 경로와 한계를 설명한다.',
  '- [실습 홈](backend-home.png)과 [SQL 실행 화면](sql-window.png)은 ZIP에서 직접 열어 확인한 예시다.',
  '',
  '| 주제 | 기준 | 변형 | 응용 | 합계 |',
  '| --- | ---: | ---: | ---: | ---: |',
]
for (const [id, topic] of Object.entries(topics)) {
  const counts = ['기준', '변형', '응용'].map(
    (kind) => list.filter((t) => t.id[0] === id && t.kind === kind).length,
  )
  const n = expectedLevels[id] * 9
  assert.deepEqual(counts, [n / 3, n / 3, n / 3])
  lines.push(
    '| ' + topic.name + ' | ' + counts.map((n) => n + '/' + n).join(' | ') + ' | ' + n + '/' + n + ' |',
  )
}
const clean = (text) => text.replaceAll('|', '&#124;').replaceAll('\n', ' ')
for (const code of new Set(list.map((x) => x.level))) {
  const title = levels[code]
  lines.push(
    '',
    '## [' + difficulty[code] + '] ' + code + ' · ' + title,
    '',
    '| 완료 ID | 유형 | 과제 | 오답에서 실제로 미충족한 조건 |',
    '| --- | --- | --- | --- |',
  )
  for (const t of list.filter((x) => x.level === code)) {
    const r = engine.find((x) => x.id === t.id)
    assert.ok(!r.initial && !r.wrong && r.rejected.length && r.pass && !r.reset && r.replay)
    lines.push(
      '| ' +
        t.id +
        ' | ' +
        t.kind +
        ' | ' +
        clean(t.title) +
        ' | ' +
        clean(r.rejected.join(' · ')) +
        ' |',
    )
  }
}
lines.push('', '## 검증한 파일', '')
for (const file of ['PROJECT_PROMPT.md', 'dist/app.js', 'dist/index.html', 'dist/style.css'])
  lines.push('- ' + file + ' SHA256 ' + hash(file))
fs.writeFileSync('verification/RESULTS.md', lines.join('\n') + '\n')
console.log('PASS verified all ' + expectedTotal + ' IDs and app.js against Chrome evidence')
