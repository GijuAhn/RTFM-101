import LZString from 'lz-string'
import { advanceJob } from './operations.js'
import { tab, copy } from './model.js'
import { shellView, bindShell, helpText } from './surface.js'
const { list, levels, topics, difficulty, grades } = CATALOG
const surfaces = { shell: { view: shellView, bind: bindShell, help: helpText } }
const $ = (sel) => document.querySelector(sel)
const main = $('main'),
  dialog = $('dialog')
export const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const labs = new Map(list.map((t) => [t.id, t])),
  ram = new Map()
const prefix = 'rtfm.1.'
let timeout,
  worker,
  t,
  s,
  rows,
  busy = false,
  hints = 0,
  collapsed = false,
  watch
function message(m) {
  $('#notice').textContent = m
  clearTimeout(timeout)
  timeout = setTimeout(() => ($('#notice').textContent = ''), 4200)
}
function load(k, f) {
  if (ram.has(k)) return ram.get(k)
  try {
    const raw = localStorage.getItem(prefix + k)
    return JSON.parse(raw?.startsWith('~') ? LZString.decompressFromUTF16(raw.slice(1)) : raw) ?? f
  } catch {
    return f
  }
}
function save(k, v) {
  ram.set(k, v)
  try {
    const json = JSON.stringify(v)
    localStorage.setItem(prefix + k, json.length > 512 ? '~' + LZString.compressToUTF16(json) : json)
  } catch {
    message('저장 공간 부족 또는 차단 · 현재 창에서만 유지됩니다.')
  }
}
// Keep the earlier SQLite journal and completion list intact for the archived release.
const oracle = (id) => id.startsWith('Q')
const stateKey = (id) => (oracle(id) ? 'oracle19.' + id : id)
const prior = load('done', [])
const legacySQL = prior.filter(oracle)
const done = new Set(
  [...prior.filter((id) => !oracle(id)), ...load('oracle19.done', []).filter(oracle)].filter((id) =>
    labs.has(id),
  ),
)
const group = (code) =>
  list.filter((x) =>
    code.length === 1 ? x.id[0] === code : code.includes('-') ? x.id.startsWith(code) : x.level === code,
  )
const count = (code) => group(code).filter((x) => done.has(x.id)).length
const num = (l) => Number(l.slice(1))
const badge = (l) =>
  '<strong class="badge" data-grade="' +
  difficulty[l] +
  '" title="' +
  esc(grades[difficulty[l]]) +
  '">[' +
  difficulty[l] +
  ']</strong> '
const levelName = (l) => badge(l) + 'Lv' + num(l) + ' · ' + esc(levels[l])
const gradePicker = () =>
  '<label class="grade-filter">난이도 <select id="grade-filter"><option value="">전체</option>' +
  Object.keys(grades)
    .map((x) => '<option value="' + x + '">[' + x + ']</option>')
    .join('') +
  '</select></label>'
const progress = (l) =>
  ['기준', '변형', '응용']
    .map((k) => k + ' ' + group(l).filter((x) => x.kind === k && done.has(x.id)).length + '/3')
    .join(' · ')
const recommended = (code) =>
  Object.keys(levels).find((l) => l[0] === code && count(l) < 9) ||
  code + String(topics[code].level.length).padStart(2, '0')
const resume = (code) => group(recommended(code)).find((x) => !done.has(x.id)) || group(code)[0]
const link = (id, label, cls = '') => '<a class="' + cls + '" href="#' + id + '">' + label + '</a>'
function diagram(code) {
  const node = (x, y, c = '') => '<circle cx="' + x + '" cy="' + y + '" r="8" class="' + c + '"/>'
  return (
    '<svg class="art" aria-hidden="true" viewBox="0 0 196 130" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round">' +
    (code === 'T'
      ? '<rect x="41" y="26" width="119" height="85" rx="10" class="solid"/><rect x="32" y="18" width="119" height="85" rx="10" class="paper"/><path d="M32 40h119M44 29h5m5 0h5m5 0h5"/><path d="M54 55l15 13-15 13m24 0h23" stroke-width="6"/><path d="M166 8v20m-10-10h20M10 91h12m-6-6v12"/>'
      : topics[code].art ||
        '<path d="M18 81h159M40 81C68 81 46 36 85 36h36c32 0 9 45 38 45M68 81q18 0 23 17t29 16h24" stroke-width="4"/>' +
          node(21, 81) +
          node(84, 36, 'paper') +
          node(120, 36) +
          node(69, 81, 'paper') +
          node(165, 81) +
          node(138, 114, 'paper') +
          '<path d="M156 9v18m-9-9h18M35 33v12m-6-6h12"/>') +
    '</svg>'
  )
}
function home() {
  const last = labs.get(load('last', ''))
  main.className = 'home'
  main.innerHTML =
    '<div class="intro"><div><small>INTERACTIVE LABS &nbsp; / &nbsp; 01 — ' +
    String(Object.keys(topics).length).padStart(2, '0') +
    '</small><h1>직접 입력하며 배우는<br>개발 실습실<span>.</span></h1><p>설치 없이 시작하고, 실수해도 같은 자리에서 다시 해보세요.</p></div><div class="total"><small>전체 진도</small><strong>' +
    done.size +
    ' <i>/ ' +
    list.length +
    '</i></strong><progress value="' +
    done.size +
    '" max="' +
    list.length +
    '"></progress></div></div>' +
    (last
      ? link(
          last.id,
          '<b>이어서 풀기</b> ' +
            badge(last.level) +
            '<code>' +
            last.id +
            '</code> ' +
            esc(last.title) +
            ' <span>→</span>',
          'resume',
        )
      : '') +
    '<div class="tracks">' +
    Object.entries(topics)
      .map(([code, x], i) => {
        const next = resume(code)
        return (
          '<article class="course ' +
          code +
          '"><div class="illustration">' +
          diagram(code) +
          '<small>TRACK 0' +
          (i + 1) +
          '</small><h2>' +
          x.name +
          '</h2></div><div class="inside"><p>' +
          x.desc +
          (code === 'Q' && legacySQL.length
            ? ' 이전 SQLite 완료 ' + legacySQL.length + '개는 별도 보존됩니다.'
            : '') +
          '</p><div class="spread"><b>추천 ' +
          badge(next.level) +
          'Lv' +
          num(next.level) +
          '</b><code>' +
          count(code) +
          ' / ' +
          group(code).length +
          ' 완료</code></div><progress value="' +
          count(code) +
          '" max="' +
          group(code).length +
          '"></progress><div class="actions">' +
          link(next.id, (count(code) ? '계속하기' : '실습 시작') + ' &nbsp; →', 'btn primary') +
          link(recommended(code), '레벨 선택', 'btn') +
          '</div></div></article>'
        )
      })
      .join('') +
    '</div><footer>진도와 마지막 과제는 이 브라우저에 저장됩니다. &nbsp; · &nbsp; 실제 서버와 분리된 연습 환경</footer>'
}
function optionList() {
  const extras = list
  const groups = [...new Set(extras.map((x) => x.level))]
  main.className = 'map options'
  main.innerHTML =
    '<div class="crumb">' +
    link('home', '← 학습 홈') +
    ' / 명령어별 실습</div><h1>옵션 연습</h1><p>기본 과정과 확장 과정 전체에서 명령어나 원하는 작업을 찾아보세요. 각 주제의 진도에 함께 기록됩니다.</p>' +
    '<div class="filter">' +
    gradePicker() +
    '<input type="search" id="find-option" aria-label="명령어, 옵션, 과제 검색" placeholder="명령어, 옵션, 과제 검색"><span role="status" id="matches"></span></div>' +
    '<div class="actions shortcuts">' +
    [
      'unlink',
      'ln -s',
      'chmod',
      'cp -pr',
      'find',
      'tar',
      'grep',
      'Vim',
      'git diff',
      'git clean',
      'ssh',
      'scp',
      'docker',
      'compose',
      'curl',
      'Oracle',
      'MERGE',
      'JOIN',
      'BEGIN',
    ]
      .map((x) => '<button>' + x + '</button>')
      .join('') +
    '</div><div id="option-list"></div>'
  const input = $('#find-option')
  const render = () => {
    const terms = input.value.trim().split(/\s+/)
    const matches = extras.filter((x) => {
      if ($('#grade-filter').value && x.difficulty !== $('#grade-filter').value) return false
      const meta =
        topics[x.id[0]].name +
        ' ' +
        topics[x.id[0]].title +
        ' ' +
        x.id +
        ' ' +
        levels[x.level] +
        ' ' +
        x.title +
        ' ' +
        x.keywords
      return terms.every((q) =>
        q.startsWith('-')
          ? x.keywords
              .split(' ')
              .some(
                (f) =>
                  f.startsWith(q) ||
                  (/^-[a-zA-Z]$/.test(q) && /^-[a-zA-Z]+$/.test(f) && f.includes(q[1])),
              )
          : meta.toLowerCase().includes(q.toLowerCase()),
      )
    })
    $('#matches').textContent = matches.length + ' / ' + extras.length + '개'
    $('#option-list').innerHTML = matches.length
      ? groups
          .map((l) => {
            const items = matches.filter((x) => x.level === l)
            if (!items.length) return ''
            return (
              '<section><h2>' +
              link(l, topics[l[0]].title + ' ' + levelName(l)) +
              '</h2>' +
              items
                .map((x) =>
                  link(
                    x.id,
                    '<span><code>' +
                      x.id +
                      '</code> ' +
                      x.kind +
                      '</span><b>' +
                      esc(x.title) +
                      '</b><code>' +
                      esc(x.keywords) +
                      '</code><small>' +
                      (done.has(x.id) ? '✓ 완료' : '시작 →') +
                      '</small>',
                    'option-row',
                  ),
                )
                .join('') +
              '</section>'
            )
          })
          .join('')
      : '<p>일치하는 과제가 없습니다. 검색어를 줄이거나 위의 명령어를 선택하세요.</p>'
  }
  $('#grade-filter').onchange = render
  input.oninput = render
  $('.shortcuts').onclick = (e) => {
    if (e.target.tagName !== 'BUTTON') return
    input.value = e.target.textContent
    render()
    input.focus()
  }
  render()
}
let levelFilter = ''
function level(l) {
  if (difficulty[l] !== levelFilter) levelFilter = ''
  const code = l[0],
    topic = topics[code]
  main.className = 'map'
  main.innerHTML =
    '<div class="crumb">' +
    link('home', '← 학습 홈') +
    ' / ' +
    topic.name +
    '</div><h1>시작 레벨 선택</h1><p>할 수 있는 행동에 맞춰 어디서든 시작하세요. 이전 과제를 건너뛰어도 됩니다. <a href="#options" class="lookup">명령어별 옵션 연습 →</a></p><div class="grade-pick">' +
    gradePicker() +
    '<span id="grade-info"></span></div><div class="split"><section class="levels">' +
    Object.keys(levels)
      .filter((k) => k[0] === code)
      .map((k) =>
        link(
          k,
          '<b>' +
            levelName(k) +
            (recommended(code) === k ? ' <em>추천</em>' : '') +
            '</b><span>' +
            topic.level[num(k) - 1] +
            '</span><small>' +
            progress(k) +
            '</small>',
          k === l ? 'selected' : '',
        ),
      )
      .join('') +
    '</section><section class="sheet"><small>' +
    progress(l) +
    '</small><h2>' +
    levelName(l) +
    '</h2>' +
    group(l)
      .map((x) =>
        link(
          x.id,
          '<code>' +
            x.id +
            '</code><span><small>' +
            x.kind +
            (x.kind === '기준' ? ' · ' + ['', '안내', '활용', '도전'][x.id.split('-')[1][0]] : '') +
            '</small>' +
            esc(x.title) +
            '</span><b>' +
            (done.has(x.id) ? '✓' : '→') +
            '</b>',
          done.has(x.id) ? 'complete' : '',
        ),
      )
      .join('') +
    '</section></div>'
  const picker = $('#grade-filter')
  const show = () => {
    $('#grade-info').textContent =
      grades[levelFilter] || '배지는 필요한 판단과 도구의 난이도를 나타냅니다.'
    for (const a of main.querySelectorAll('.levels a'))
      a.hidden = !!levelFilter && difficulty[a.hash.slice(1)] !== levelFilter
  }
  picker.value = levelFilter
  show()
  picker.onchange = () => {
    levelFilter = picker.value
    show()
    if (levelFilter && difficulty[l] !== levelFilter) location.hash = $('.levels a:not([hidden])').hash
  }
}
function persist() {
  if (t) save(stateKey(t.id), { s, hints, rows })
}
const passed = () => rows?.length && rows.every((r) => r.pass)
function guide() {
  const related = group(t.id.replace(/[ab]$/, '')).filter((x) => x !== t)
  return (
    '<div class="meta"><code>' +
    t.id +
    '</code> <em>' +
    t.kind +
    '</em>' +
    (done.has(t.id) ? ' <em>✓ 완료 기록</em>' : '') +
    '</div><h2>' +
    esc(t.title) +
    '</h2><h3>목표</h3><p>' +
    esc(t.goal) +
    '</p><h3>시작 상태</h3><p>' +
    esc(t.setup) +
    '</p>' +
    (t.guide || (t.kind === '기준' && t.id.endsWith('1'))
      ? '<div class="learn">' + esc(t.guide || t.concept) + '</div>'
      : '') +
    '<details><summary>선수 지식과 새 기술</summary><p>먼저 · ' +
    esc(t.prior) +
    '<br>이번에 · ' +
    esc(t.newSkill) +
    '</p></details>' +
    (related.length
      ? '<div class="related">같은 기술 ' +
        related.map((x) => link(x.id, x.kind + ' ' + x.id)).join(' ') +
        '</div>'
      : '') +
    (['T02', 'T08'].includes(t.level)
      ? '<div class="related">권한·복사 심화 ' +
        link('T11', 'chmod') +
        ' ' +
        link('T12-2', 'cp -pr') +
        '</div>'
      : '') +
    '<div id="hints">' +
    t.hints
      .slice(0, hints)
      .map(
        (h, i) =>
          '<aside><b>' + ['개념', '확인할 지점', '조작 예시'][i] + '</b><p>' + esc(h) + '</p></aside>',
      )
      .join('') +
    '</div><button id="hint" ' +
    (hints === 3 ? 'disabled' : '') +
    '>힌트 보기 &nbsp; ' +
    hints +
    '/3</button>'
  )
}
function verdict() {
  if (!rows) return ''
  return (
    '<section id="result" role="status" class="' +
    (passed() ? 'pass' : 'fail') +
    '"><h3>' +
    (passed() ? '✓ 통과했습니다' : '남은 조건을 확인하세요') +
    '</h3>' +
    rows
      .map(
        (r) =>
          '<p><b>' +
          (r.pass ? '✓ ' : '○ ') +
          esc(r.label) +
          '</b> · <code>' +
          esc(r.value) +
          '</code>' +
          (r.pass ? '' : '<br>' + esc(r.tip)) +
          '</p>',
      )
      .join('') +
    (passed()
      ? '<p>' +
        esc(t.explain) +
        '</p><div class="actions"><button id="again">다시 풀기</button>' +
        (t.next ? link(t.next, '다음 과제 →', 'btn primary') : link('home', '학습 홈', 'btn primary')) +
        '</div>'
      : '') +
    (count(t.level) === 9
      ? '<p>레벨 완료 · ' +
        (num(t.level) < topics[t.id[0]].level.length
          ? link(
              t.id[0] + String(num(t.level) + 1).padStart(2, '0'),
              '다음 레벨 추천 · ' + levelName(t.id[0] + String(num(t.level) + 1).padStart(2, '0')) + ' →',
            )
          : '마지막 레벨까지 해냈습니다.') +
        '</p>'
      : '') +
    '</section>'
  )
}
function reset() {
  cancel()
  s = copy(t.initial)
  rows = null
  hints = 0
  persist()
  lesson()
}
function lesson(focus = true) {
  const view = surfaces[topics[t.id[0]].surface]
  main.className = 'lesson'
  main.innerHTML =
    '<div class="crumb">' +
    link('home', topics[t.id[0]].name) +
    ' / ' +
    link(t.level, levelName(t.level)) +
    '<small>' +
    progress(t.level) +
    '</small></div><div class="toolbar"><button id="collapse" aria-expanded="' +
    !collapsed +
    '">안내 ' +
    (collapsed ? '펼치기' : '접기') +
    '</button>' +
    link(t.level, '과제 목록') +
    '<button id="reset">초기화</button></div><div class="bench ' +
    (collapsed ? 'collapsed' : '') +
    '"><section id="guide">' +
    guide() +
    '</section><div class="workspace"><div id="surface">' +
    view.view(s) +
    '</div><div class="gradebar"><span>브라우저 자동 저장 · ' +
    (s.sql ? 'SQL, 세션, 최근 결과' : '입력, 파일, 탭, 최근 출력') +
    '</span><button class="primary" id="grade" ' +
    (busy ? 'disabled' : '') +
    '>결과 확인 &nbsp; ↵</button></div>' +
    verdict() +
    '</div></div>'
  $('#collapse').onclick = () => {
    collapsed = !collapsed
    lesson(false)
    $('#collapse').focus()
  }
  $('#hint').onclick = () => {
    hints++
    persist()
    lesson(false)
    $('#hints').lastElementChild.scrollIntoView({ block: 'nearest' })
    $('#hint').focus({ preventScroll: true })
  }
  $('#reset').onclick = reset
  $('#grade').onclick = () => send({ type: 'grade' })
  if ($('#again')) $('#again').onclick = reset
  view.bind(s, { send, stop, focus, persist, message, busy })
}
function cancel() {
  clearTimeout(watch)
  // Every request carries its full state. Reuse idle code, cancel in-flight work on navigation.
  if (busy) {
    worker?.terminate()
    worker = null
  }
  busy = false
}
function stop() {
  if (busy) {
    cancel()
    message('실행 중단 · 명령 실행 전 상태를 유지했습니다.')
    lesson()
  } else send({ type: 'interrupt' })
}
const workerURL = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }))
function send(action) {
  if (busy) return
  busy = true
  $('#grade').disabled = true
  const stopBtn = $('#stop')
  if (stopBtn) stopBtn.hidden = false
  worker ||= new Worker(workerURL)
  watch = setTimeout(() => {
    cancel()
    message('실행 시간 제한 · 마지막 명령 취소')
    lesson()
  }, 3600)
  worker.onerror = (e) => {
    cancel()
    message('실습 오류 · ' + e.message)
    lesson()
  }
  worker.onmessage = ({ data }) => {
    busy = false
    clearTimeout(watch)
    if (data.error) message(data.error)
    if (data.state) {
      s = data.state
      rows = null
    }
    if (data.rows) {
      rows = data.rows
      if (passed()) {
        done.add(t.id)
        if (oracle(t.id)) save('oracle19.done', [...done].filter(oracle))
        else save('done', [...legacySQL, ...[...done].filter((id) => !oracle(id))])
      }
    }
    persist()
    lesson(!data.rows)
    if (data.rows) {
      $('#result').scrollIntoView({ block: 'nearest' })
      $('#grade').focus({ preventScroll: true })
    }
  }
  worker.postMessage({ id: t.id, state: s, action })
}
function route() {
  cancel()
  dialog.close()
  const id = location.hash.slice(1) || load('last', 'home')
  collapsed = false
  rows = null
  hints = 0
  t = labs.get(id)
  if (t) {
    const r = load(stateKey(t.id), {})
    s = r.s || copy(t.initial)
    hints = r.hints || 0
    rows = r.rows || null
    save('last', id)
    if (!location.hash) history.replaceState(null, '', '#' + id)
    lesson()
  } else if (Object.hasOwn(levels, id) && group(id).length) level(id)
  else if (id === 'options') optionList()
  else home()
  document.title = (t ? t.id + ' · ' + t.title : '실습실') + ' | RTFM-101'
  window.scrollTo(0, 0)
}
$('#help').onclick = () => {
  dialog.innerHTML =
    '<button id="close">닫기 ×</button><h2>실습실 사용법</h2><p>Tab으로 이동하고 Enter로 선택합니다. Alt+I로 실습에 진입하고 Alt+O로 나옵니다. Ctrl+C로 실행을 중단할 수 있습니다. 과제 목록에서 다른 난이도로 이동하세요.</p><p>같은 브라우저에 완료와 마지막 과제, 과제별 입력·파일·편집·세션·최근 출력이 남습니다. 실행 중에는 직전 명령까지 복원합니다. 초기화는 현재 과제만 다시 시작합니다.</p>' +
    (topics[t?.id[0] || location.hash[1]]?.help || '') +
    ((t?.id[0] || location.hash[1]) === 'Q' ? '' : surfaces[topics[t?.id[0] || 'T'].surface].help)
  $('#close').onclick = () => dialog.close()
  dialog.showModal()
}
window.addEventListener('keydown', (e) => {
  if (dialog.open) return
  if (t && e.altKey && ['i', 'o'].includes(e.key.toLowerCase())) {
    e.preventDefault()
    $(e.key.toLowerCase() === 'i' ? '#cmd' : '#grade')?.focus()
  }
  if (e.key === '?' && !e.target.matches('#cmd') && !e.target.matches('input,textarea,[contenteditable]'))
    $('#help').click()
})
window.onhashchange = route
route()

setInterval(() => {
  if (
    t &&
    s &&
    s.tabs &&
    tab(s)?.job &&
    !busy &&
    !rows &&
    !dialog.open &&
    document.activeElement?.id === 'cmd'
  ) {
    const last = tab(s).screen.at(-1)
    advanceJob(s)
    persist()
    if (last === tab(s).screen.at(-1)) return
    const line = document.createElement('pre')
    line.textContent = tab(s).screen.at(-1).text
    $('#scroll .line').before(line)
    const box = $('#scroll')
    if (box.children.length > 90) box.firstElementChild.remove()
    box.scrollTop = box.scrollHeight
    $('#ticks').textContent = String(tab(s).job.n)
  }
}, 2400)
