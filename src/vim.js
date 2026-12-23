import { tab, machine, event, parent, print, own } from './model.js'
export function openVim(s, file, body, action = null) {
  const t = tab(s)
  t.vim = {
    file,
    lines: body.replace(/\n$/, '').split('\n'),
    row: 0,
    col: 0,
    mode: 'NORMAL',
    pending: '',
    search: '',
    message: '',
    dirty: false,
    undo: [],
    action,
    saved: null,
  }
  event(s, 'open', { file })
}
export function key(s, k) {
  const t = tab(s),
    v = t.vim
  if (!v) return
  const { lines: L, row: r, col: c, mode, file } = v
  const clamp = () => {
    v.row = Math.min(Math.max(0, v.row), v.lines.length - 1)
    v.col = Math.max(0, Math.min(v.col, v.lines[v.row].length - (v.mode === 'INSERT' ? 0 : 1)))
  }
  const snap = () => {
    v.undo.push({ lines: L.slice(), row: r, col: c, dirty: v.dirty })
    if (v.undo.length > 40) v.undo.shift()
    v.dirty = true
  }
  const seek = () => {
    for (let i = 0; i <= L.length; i++) {
      const n = (r + i) % L.length,
        pos = L[n].indexOf(v.search, i === 0 ? c + 1 : 0)
      if (pos >= 0) {
        v.row = n
        v.col = pos
        event(s, 'search', { file, term: v.search, row: n })
        return
      }
    }
    v.message = 'E486: Pattern not found'
  }
  v.message = ''
  if (k === 'Escape') {
    if (mode === 'INSERT') v.col--
    v.mode = 'NORMAL'
    v.pending = ''
    clamp()
    return
  }
  if (mode === ':' || mode === '/') {
    if (k === 'Backspace') {
      v.pending = v.pending.slice(0, -1)
      return
    }
    if (k !== 'Enter') {
      if (k.length === 1) v.pending += k
      return
    }
    const cmd = v.pending
    v.pending = ''
    v.mode = 'NORMAL'
    if (mode === '/') {
      v.search = cmd || v.search
      seek()
      return
    }
    if (['set number', 'set nu', 'set nonumber', 'set nonu'].includes(cmd)) {
      v.number = !cmd.startsWith('set no')
      event(s, 'number', { file, enabled: v.number })
      return
    }
    const sub = cmd.match(/^(%|(\d+)(?:,(\d+))?)?s([/#|])([^\n]+?)\4([^\n]*?)\4(g?)$/)
    if (sub) {
      const [, scope, start, end, delimiter, from, to, all] = sub
      const lo = scope === '%' ? 0 : start ? Number(start) - 1 : r,
        hi = scope === '%' ? L.length - 1 : end ? Number(end) - 1 : lo
      if (
        lo < 0 ||
        hi >= L.length ||
        hi < lo ||
        from.includes(delimiter) ||
        to.includes(delimiter) ||
        /[\\.*^$[\]]/.test(from) ||
        /[\\&]/.test(to)
      ) {
        v.message = '행 범위와 단순 문자열만 지원합니다.'
        return
      }
      let hits = 0
      const next = L.map((line, i) => {
        if (i < lo || i > hi || !line.includes(from)) return line
        hits++
        return all ? line.split(from).join(to) : line.replace(from, () => to)
      })
      if (!hits) {
        v.message = 'E486: Pattern not found'
        return
      }
      if (next.join('\n').length > 64000) {
        v.message = '실습 용량 초과'
        return
      }
      snap()
      v.lines = next
      v.row = hi
      clamp()
      event(s, 'substitute', { file, hits, lo, hi, all: !!all })
      return
    }
    if (/^\d+$/.test(cmd)) {
      v.row = Number(cmd) - 1
      v.col = 0
      clamp()
      return
    }
    if (!['w', 'wq', 'x', 'q', 'q!', 'w!', 'wq!'].includes(cmd)) {
      v.message = 'E492: Not an editor command'
      return
    }
    if (cmd === 'q' && v.dirty) {
      v.message = 'E37: No write since last change'
      return
    }
    if (cmd.startsWith('w') || cmd === 'x') {
      if (v.readOnly && !cmd.includes('!')) {
        v.message = 'E45: readonly option is set'
        return
      }
      const body = L.join('\n') + '\n'
      if (!v.action) {
        const h = machine(s)
        if (
          !h.dirs.includes(parent(file)) ||
          h.dirs.includes(file) ||
          (own(h.modes, file) && !(h.modes[file] & 0o200))
        ) {
          v.message = 'E212: Can’t open file for writing'
          return
        }
        if (!own(h.files, file) && t.mask !== undefined) h.modes[file] = 0o666 & ~t.mask
        h.mtimes ||= {}
        const time = Date.now()
        for (const p of h.hard?.find((g) => g.includes(file)) || [file]) {
          h.files[p] = body
          if (h.binary) delete h.binary[p]
          h.mtimes[p] = time
        }
      }
      v.saved = body
      v.dirty = false
      v.message = L.length + ' lines written'
      event(s, 'save', { file, body: body.slice(0, 4000) })
    }
    if (cmd.includes('q') || cmd === 'x') {
      event(s, 'close', { file, discard: v.dirty })
      t.vim = null
      print(s, 'info', file + (v.dirty ? ' · 저장하지 않은 변경 취소' : ' · 편집 종료'))
      if (v.action && v.saved !== null) return { ...v.action, body: v.saved }
    }
    return
  }
  if (k === 'ArrowUp') v.row--
  else if (k === 'ArrowDown') v.row++
  else if (k === 'ArrowLeft') v.col--
  else if (k === 'ArrowRight') v.col++
  else if (mode === 'INSERT') {
    if (k === 'Backspace') {
      if (c > 0) {
        L[r] = L[r].slice(0, c - 1) + L[r].slice(c)
        v.col--
      } else if (r) {
        v.col = L[r - 1].length
        L[r - 1] += L.splice(r, 1)[0]
        v.row--
      }
    } else if (k === 'Enter') {
      L.splice(r + 1, 0, L[r].slice(c))
      L[r] = L[r].slice(0, c)
      v.row++
      v.col = 0
    } else if (k.length === 1) {
      L[r] = L[r].slice(0, c) + k + L[r].slice(c)
      v.col++
    }
  } else {
    const q = v.pending + k
    v.pending = ''
    if (['g', 'd', 'c', 'ci', 'y', 'Z'].includes(q)) {
      v.pending = q
      return
    }
    if (q === 'yy') {
      v.yank = L[r]
      event(s, 'yank', { file, row: r })
      return
    }
    if (q === 'p' || q === 'P') {
      if (v.yank === undefined) {
        v.message = 'E353: Nothing in register'
        return
      }
      if (L.join('\n').length + v.yank.length > 64000) {
        v.message = '실습 용량 초과'
        return
      }
      snap()
      v.row += q === 'p' ? 1 : 0
      L.splice(v.row, 0, v.yank)
      v.col = 0
      event(s, 'put', { file, row: v.row })
      return
    }
    if (q === 'J' && r + 1 < L.length) {
      snap()
      L[r] = L[r].trimEnd() + ' ' + L.splice(r + 1, 1)[0].trimStart()
      event(s, 'join', { file, row: r })
      return
    }
    if (['w', 'b', 'e', 'dw', 'ciw'].includes(q)) {
      if (q === 'b') {
        const prior = L[r].slice(0, c).match(/\S+\s*$/)
        if (prior) v.col = prior.index
        else if (r > 0) {
          v.row--
          v.col = L[r - 1].search(/\S+\s*$/)
        }
      } else if (q === 'w') {
        const next = L[r].slice(c).match(/^\S*\s+/)
        if (next && c + next[0].length < L[r].length) v.col += next[0].length
        else if (r + 1 < L.length) {
          v.row++
          v.col = L[r + 1].search(/\S/)
        }
      } else if (q === 'e') {
        const next = L[r].slice(c + 1).match(/^\s*\S+/)
        if (next) v.col += next[0].length
        else if (r + 1 < L.length) {
          v.row++
          v.col = (L[r + 1].match(/^\s*\S+/)?.[0].length || 1) - 1
        }
      } else {
        snap()
        const left = q === 'ciw' ? c - (L[r].slice(0, c).match(/\w+$/)?.[0].length || 0) : c
        const tail = L[r].slice(c).replace(q === 'ciw' ? /^\w+|^./ : /^\S+\s*|^\s+/, '')
        L[r] = L[r].slice(0, left) + tail
        v.col = left
        if (q === 'ciw') {
          v.mode = 'INSERT'
          event(s, 'insert', { file, row: r })
        } else event(s, 'delete', { file, row: r })
      }
      clamp()
      return
    }
    if (q === 'ZZ') {
      v.mode = ':'
      v.pending = 'x'
      return key(s, 'Enter')
    }
    if (q === ':' || q === '/') v.mode = q
    else if (q === 'n') seek()
    else if (q === 'j') v.row++
    else if (q === 'k') v.row--
    else if (q === 'l') v.col++
    else if (q === 'h') v.col--
    else if (q === '0') v.col = 0
    else if (q === '$') v.col = L[r].length - 1
    else if (q === 'gg') {
      v.row = 0
      v.col = 0
    } else if (q === 'G') {
      v.row = L.length - 1
      v.col = 0
    } else if (q === 'u' && v.undo.length) {
      Object.assign(v, v.undo.pop())
      event(s, 'undo', { file })
    } else if (['dd', 'x', 'D'].includes(q)) {
      snap()
      if (q === 'dd') {
        v.yank = L[r]
        L.splice(r, 1)
        if (!L.length) L.push('')
        v.col = 0
      } else L[r] = L[r].slice(0, c) + (q === 'x' ? L[r].slice(c + 1) : '')
      event(s, 'delete', { file, row: r })
    } else if (['i', 'a', 'I', 'A', 'o', 'O', 'cc', 'S', 'C', 'cw'].includes(q)) {
      snap()
      v.mode = 'INSERT'
      event(s, 'insert', { file, row: r })
      if (q === 'a') v.col++
      if (q === 'I') v.col = 0
      if (q === 'A') v.col = L[r].length
      if (q === 'o' || q === 'O') {
        v.row += q === 'o' ? 1 : 0
        L.splice(v.row, 0, '')
        v.col = 0
      }
      if (q === 'cc' || q === 'S') {
        L[r] = ''
        v.col = 0
      }
      if (q === 'C') L[r] = L[r].slice(0, c)
      if (q === 'cw') L[r] = L[r].slice(0, c) + L[r].slice(c).replace(/^\w+|^./, '')
    } else v.message = '지원하지 않는 키 또는 동작 불가 · ' + q
  }
  clamp()
}
