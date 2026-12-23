import { key } from './vim.js'
import { tab } from './model.js'
import { head, files, rootOf, work, changed } from './git.js'
import { esc } from './main.js'
export const helpText = `<h3>지원 범위</h3><p>메모리에서 실행되는 Bash 부분 구현입니다. pwd, cd, ls, cat, mkdir, touch, cp, mv, rm, grep, sed, awk, sort, cut, uniq, chmod, 변수·따옴표·파이프·리다이렉션·조건문·반복문을 지원합니다. ↑ ↓로 기록을 찾습니다. 상단의 옵션 연습에서 명령어로 과제를 찾을 수 있습니다. 명령별 실행 시간과 출력량에 제한이 있습니다. 실제 계정과 네트워크는 사용하지 않습니다.</p><p>기본 계정 user, 보조 그룹 ops로 시작합니다. 일부 소유권 실습은 가상 관리자입니다. chmod, chown과 chgrp로 모드와 소유권을 조정합니다. ls -la, stat -c "%a %Y %n" 경로로 확인합니다. cp, chmod, mkdir에 --help를 붙이면 지원 옵션이 나옵니다. 실제 OS 계정과 ACL은 지원하지 않습니다.</p><p>ln, unlink, readlink, realpath, rmdir, rm, du, df, tar, gzip, gunzip, zcat, sha256sum, jq, rg도 연습할 수 있습니다. tar는 단순 파일·디렉터리의 ustar 및 gzip 형식을 지원합니다. ps, pgrep, kill, free, systemctl, journalctl의 결과는 가상 시스템의 표본입니다. tail -f는 지정된 실습 로그의 추가 행을 보여 줍니다. curl은 해당 과제에 내장된 응답만 읽습니다.</p><p>Vim 연습기는 yy, p, P, dw, ciw, J, :s, :%s, :번호,번호s (단순 문자열 치환), i, a, A, I, o, cc, cw, dd, x, hjkl, 방향키, gg, G, /검색, n, u, Esc, :w, :wq, :q!를 지원합니다. Enter로 명령을 끝냅니다.</p><p>Git은 가상 저장소, 연습용 원격과 동료를 모델링합니다. 전체 Git 명령과 모든 옵션을 제공하지 않습니다. .git은 상태 패널에서 확인합니다.</p>
<h3>Git 실습 명령</h3><p>init, clone, add (-p), status, diff, commit (--amend), restore, reset, rm, log, show, rev-parse, branch, switch, checkout, merge, remote, fetch, pull, push, stash, rebase -i, cherry-pick, revert, reflog, bisect, worktree, tag, cherry, clean, ls-files, check-ignore, grep, blame을 지원합니다. 대화형 rebase 목록은 Vim에서 편집합니다. 과제별 check 등은 연습 전용입니다.</p>
<h3>SecureCRT 실습</h3><p>프로필과 탭, 연결·해제, 로그를 연습합니다. 가상 호스트만 사용하며 실제 제품의 인증, 암호 저장, SSH 접속은 제공하지 않습니다.</p>`
const $ = (s) => document.querySelector(s)
function transcript(row) {
  if (!row.table) return '<pre class="' + row.kind + '">' + esc(row.text.trimEnd()) + '</pre>'
  const { cols, values } = row.table
  return (
    '<div class="sql-grid"><table><caption>' +
    esc(row.text) +
    '</caption><thead><tr>' +
    cols.map((c) => '<th scope="col">' + esc(c) + '</th>').join('') +
    '</tr></thead><tbody>' +
    values
      .map(
        (v) =>
          '<tr>' +
          v.map((x) => '<td>' + (x === null ? '<em>NULL</em>' : esc(String(x))) + '</td>').join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table></div>'
  )
}
function panel(s) {
  const g = s.git,
    root = rootOf(g, tab(s).cwd),
    w = g.trees[root]
  if (!w) return '<div class="repo">저장소 없음 · 현재 폴더에 .git이 없습니다.</div>'
  const id = head(g, w),
    b = files(g, id),
    f = work(s, root)
  return (
    '<div class="repo"><div class="spread"><b>⑂ &nbsp; ' +
    esc(w.branch || 'detached') +
    ' &nbsp; <code>HEAD ' +
    esc(id || '첫 커밋 전') +
    '</code></b><code>' +
    esc(root) +
    '/.git</code></div><div class="stats"><div>인덱스 · 준비됨<br><code>' +
    esc(changed(b, w.index).join(', ') || '—') +
    '</code></div><div>작업 트리 · 미준비<br><code>' +
    esc(changed(w.index, f).join(', ') || '—') +
    '</code></div></div>' +
    (s.compare
      ? '<details class="comparison"><summary>실행 전후 · 브랜치와 원격 비교</summary><div class="stats"><pre>실행 전\n' +
        esc(s.compare.before) +
        '</pre><pre>실행 후\n' +
        esc(s.compare.after) +
        '</pre></div></details>'
      : '') +
    '</div>'
  )
}
export function shellView(s) {
  const t = tab(s)
  const control =
    (s.panel
      ? '<div class="monitor"><b>' +
        esc(s.panel.title) +
        '</b>' +
        s.panel.rows
          .map(([name, val]) => '<div><span>' + esc(name) + '</span> <code>' + esc(val) + '</code></div>')
          .join('') +
        '</div>'
      : '') +
    (s.sessions ? manager(s) : '') +
    (t.job
      ? '<div class="manager">' +
        (t.job.follow ? 'tail -f' : 'watch') +
        ' 실행 중 · <span id="ticks">' +
        t.job.n +
        '</span>회 <button id="tick">진행 확인</button></div>'
      : '')
  if (t.vim)
    return (
      control +
      '<div class="console"><div id="cmd" tabindex="0" role="textbox" aria-label="Vim 편집기">' +
      vimBody(t.vim) +
      '</div><div class="bottom">Vim · 키보드로 편집 &nbsp; <button data-key="Escape">Esc</button><button data-key="Enter">Enter</button></div></div>'
    )
  return (
    control +
    '<div class="console"><div class="top"><i></i><i></i><i></i><b>' +
    esc(s.prompt || t.name) +
    ' &nbsp; / &nbsp; ' +
    esc(s.shellTitle || 'Bash 실습기') +
    '</b><span>격리 모드</span></div><div id="scroll">' +
    t.screen.map(transcript).join('') +
    '<div class="line"><label for="cmd">' +
    (s.sql ? 'sql&gt;' : esc(t.cwd) + ' $') +
    '</label><textarea rows="1" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="' +
    (s.sql ? 'SQL 입력' : '명령 입력') +
    '" id="cmd" placeholder="' +
    (s.sql ? 'SQL을 입력하세요' : '명령을 입력하세요') +
    '">' +
    esc(t.draft) +
    '</textarea></div></div><div class="bottom"><span>↑ ↓ 기록 &nbsp; · &nbsp; Shift+Enter 줄바꿈</span><button id="stop" hidden>중단 ^C</button><button id="run">실행 ↵</button></div></div>' +
    (s.git ? panel(s) : '')
  )
}
export function bindShell(s, { send, stop, focus, persist }) {
  const t = tab(s),
    cmd = $('#cmd'),
    box = $('#scroll')
  if (s.sessions) bindManager(s, send)
  if (t.vim) return bindVim(s, send, persist, focus)
  if (t.job) {
    cmd.readOnly = true
    cmd.placeholder = '실행 중 · Ctrl+C로 중단'
    $('#stop').hidden = false
    $('#run').hidden = true
    $('#tick').onclick = () => send({ type: 'tick' })
  }
  if (!t.online) {
    cmd.placeholder = '연결이 끊겼습니다. 재연결을 누르세요.'
    cmd.disabled = true
    $('#run').disabled = true
    return
  }
  let pos = t.history.length,
    draft = t.draft
  function size() {
    cmd.style.height = 'auto'
    cmd.style.height = Math.min(cmd.scrollHeight, 185) + 'px'
    box.scrollTop = box.scrollHeight
  }
  cmd.oninput = () => {
    t.draft = cmd.value
    persist()
    size()
  }
  cmd.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      $('#run').click()
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (cmd.value.includes('\n') && !e.altKey) return
      e.preventDefault()
      if (pos === t.history.length) draft = cmd.value
      pos = Math.min(t.history.length, Math.max(0, pos + (e.key === 'ArrowUp' ? -1 : 1)))
      cmd.value = t.history[pos] ?? draft
      cmd.oninput()
    }
    if (e.ctrlKey && e.key === 'c' && cmd.selectionStart === cmd.selectionEnd) {
      e.preventDefault()
      cmd.value = ''
      cmd.oninput()
      stop()
    }
  }
  $('#run').onclick = () => {
    if (!cmd.value.trim()) return
    t.draft = ''
    send({ type: 'line', line: cmd.value })
  }
  $('#stop').onclick = stop
  if (focus) cmd.focus({ preventScroll: true })
  size()
}

function manager(s) {
  const t = tab(s)
  return (
    '<div class="manager"><details id="profiles"><summary>세션 관리자 · 프로필 ' +
    Object.keys(s.profiles).length +
    '개</summary><div class="controls"><input id="profile" placeholder="프로필 이름" aria-label="프로필 이름" maxlength="32"><select id="host" aria-label="연습 호스트">' +
    Object.keys(s.hosts)
      .map((n) => '<option>' + esc(n) + '</option>')
      .join('') +
    '</select><input type="number" min="1" max="65535" value="22" id="port" aria-label="포트"><button id="save">저장</button></div><div class="controls">' +
    Object.entries(s.profiles)
      .map(
        ([k, p]) =>
          '<button data-connect="' +
          esc(k) +
          '">' +
          esc(k) +
          ' · ' +
          esc(p.name) +
          ':' +
          p.port +
          ' 연결</button>',
      )
      .join('') +
    '</div></details><div class="controls">' +
    s.tabs
      .map(
        (x, i) =>
          '<button class="' +
          (i === s.active ? 'primary' : '') +
          '" data-tab="' +
          i +
          '">' +
          (i + 1) +
          ' ' +
          esc(x.name) +
          ' ' +
          (x.online ? '●' : '○') +
          (x.log ? ' REC' : '') +
          '</button>',
      )
      .join('') +
    '<button id="connection">' +
    (t.online ? '연결 해제' : '재연결') +
    '</button></div><div class="controls">' +
    (t.log
      ? '<button id="logstop">기록 중지 · ' + esc(t.log) + '</button>'
      : '<input id="logname" placeholder="로그 이름" aria-label="로그 이름"><label><input type="checkbox" id="append"> 이어쓰기</label><button id="record">기록 시작</button>') +
    (Object.keys(s.logs).length
      ? '<details><summary>저장 로그 보기</summary>' +
        Object.entries(s.logs)
          .map(([k, l]) => '<b>' + esc(k) + '</b><pre>' + esc(l.body) + '</pre>')
          .join('') +
        '</details>'
      : '') +
    '</div></div>'
  )
}
function bindManager(s, send) {
  const t = tab(s)
  $('#save').onclick = () =>
    send({
      type: 'profile',
      key: $('#profile').value.trim(),
      name: $('#host').value,
      port: Number($('#port').value),
    })
  document
    .querySelectorAll('[data-tab]')
    .forEach((x) => (x.onclick = () => send({ type: 'tab', index: Number(x.dataset.tab) })))
  document
    .querySelectorAll('[data-connect]')
    .forEach((x) => (x.onclick = () => send({ type: 'connect', key: x.dataset.connect })))
  $('#connection').onclick = () => send({ type: t.online ? 'disconnect' : 'reconnect' })
  if (t.log) $('#logstop').onclick = () => send({ type: 'log', key: '' })
  else
    $('#record').onclick = () => {
      if ($('#logname').value.trim())
        send({ type: 'log', key: $('#logname').value.trim(), append: $('#append').checked })
    }
}
function vimBody(v) {
  return (
    v.lines
      .map(
        (line, i) =>
          '<div class="vrow"><span>' +
          (v.number === false ? '' : i + 1) +
          '</span><pre>' +
          (i === v.row
            ? esc(line.slice(0, v.col)) +
              '<mark>' +
              esc(line[v.col] || ' ') +
              '</mark>' +
              esc(line.slice(v.col + 1))
            : esc(line || ' ')) +
          '</pre></div>',
      )
      .join('') +
    '<div id="mode">' +
    v.mode +
    ' ' +
    esc(v.pending) +
    ' &nbsp; ' +
    esc(v.message) +
    ' · ' +
    esc(v.file) +
    (v.readOnly ? ' [RO]' : '') +
    (v.dirty ? ' [+]' : '') +
    '</div>'
  )
}
function bindVim(s, send, persist, focus) {
  const cmd = $('#cmd'),
    t = tab(s)
  function type(k) {
    const action = key(s, k)
    persist()
    if (!t.vim) {
      send(action || { type: 'keys', keys: [] })
      return
    }
    cmd.innerHTML = vimBody(t.vim)
    cmd.querySelector('mark')?.scrollIntoView({ block: 'nearest' })
  }
  cmd.onkeydown = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.key === 'Tab' || e.isComposing) return
    if (
      e.key.length === 1 ||
      ['Enter', 'Escape', 'Backspace', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)
    ) {
      e.preventDefault()
      type(e.key)
    }
  }
  document.querySelectorAll('[data-key]').forEach(
    (b) =>
      (b.onclick = () => {
        type(b.dataset.key)
        cmd.focus()
      }),
  )
  if (focus) cmd.focus({ preventScroll: true })
}
