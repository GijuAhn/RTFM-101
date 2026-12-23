import { path, parent, ok, err } from './model.js'
import { lstat } from './volume.js'
const bytes = new TextEncoder(),
  text = new TextDecoder('utf-8', { fatal: true })
const pad = (n) => Math.ceil(n / 512) * 512
const limit = 160000
function combine(chunks) {
  const length = chunks.reduce((n, b) => n + b.length, 0)
  if (length > limit) throw Error('archive exceeds practice limit')
  const data = new Uint8Array(length)
  let offset = 0
  for (const b of chunks) {
    data.set(b, offset)
    offset += b.length
  }
  return data
}
async function gzip(data, extract) {
  const format = extract ? new DecompressionStream('gzip') : new CompressionStream('gzip')
  const reader = new Blob([data]).stream().pipeThrough(format).getReader()
  let size = 0
  const chunks = []
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return combine(chunks)
    if ((size += value.length) > limit) {
      await reader.cancel()
      throw Error('archive exceeds practice limit')
    }
    chunks.push(value)
  }
}
function checksum(h) {
  return h.reduce((n, v, i) => n + (i >= 148 && i < 156 ? 32 : v), 0)
}
function header(name, st, size) {
  const h = new Uint8Array(512)
  const write = (i, value) => h.set(bytes.encode(value), i)
  const oct = (n, k) => n.toString(8).padStart(k, '0')
  if (bytes.encode(name).length >= 100) throw Error('member name too long')
  write(0, name)
  write(100, oct(st.mode, 7))
  write(108, '0001750')
  write(116, '0001750')
  write(124, oct(size, 11))
  write(136, oct(Math.floor(+st.mtime / 1000), 11))
  write(156, st.isDirectory ? '5' : '0')
  write(257, 'ustar\0' + '00')
  write(265, 'user')
  write(297, 'user')
  write(148, oct(checksum(h), 6) + '\0 ')
  return h
}
function validate(n) {
  if (!n || n.startsWith('/') || n.split('/').includes('..') || n.includes('\\'))
    throw Error('unsafe archive path')
}
function parse(args) {
  const a = args.slice(),
    flags = new Set(),
    names = []
  let file,
    dir = '.'
  if (/^[cxtzvpf]+$/.test(a[0])) a[0] = '-' + a[0]
  for (let i = 0; i < a.length; i++) {
    const word = a[i]
    if (word === '--') {
      names.push(...a.slice(i + 1))
      break
    }
    if (word === '-C') {
      dir = a[++i]
      continue
    }
    if (!word.startsWith('-')) {
      names.push(word)
      continue
    }
    for (let j = 1; j < word.length; j++) {
      const flag = word[j]
      if (flag === 'f') {
        file = word.slice(j + 1) || a[++i]
        break
      }
      if (!'cxtzvpk'.includes(flag)) throw Error('unsupported option ' + word)
      flags.add(flag)
    }
  }
  if (!file || file === '-' || !dir || [...'cxt'].filter((k) => flags.has(k)).length !== 1)
    throw Error('usage: tar -c|-t|-x [-zvpk] -f FILE [-C DIR] [NAME...]')
  names.forEach(validate)
  return { names, file, dir, has: (k) => flags.has(k) }
}
export async function archiveEntries(data) {
  if (data[0] === 31 && data[1] === 139) data = await gzip(data, true)
  const entries = []
  if (data.length < 1024 || data.length % 512) throw Error('invalid archive')
  for (let i = 0; i + 512 <= data.length;) {
    const h = data.subarray(i, i + 512)
    if (h.every((x) => !x)) return entries
    const field = (a, b) => text.decode(h.subarray(a, b)).split('\0')[0]
    if (field(257, 262) !== 'ustar' || checksum(h) !== parseInt(field(148, 156), 8))
      throw Error('invalid tar header')
    const name = field(0, 100),
      size = parseInt(field(124, 136), 8),
      type = field(156, 157)
    validate(name)
    if (
      !['0', '5', ''].includes(type) ||
      !Number.isSafeInteger(size) ||
      size < 0 ||
      size + i + 512 > data.length
    )
      throw Error('invalid or unsupported member')
    i += 512
    entries.push({
      name,
      dir: type === '5',
      mode: parseInt(field(100, 108), 8) & 0o777,
      time: parseInt(field(136, 148), 8) * 1000,
      data: data.slice(i, i + size),
    })
    i += pad(size)
  }
  throw Error('truncated archive')
}
export function archiveCommand(fs) {
  return async (args, c) => {
    try {
      const { file, dir, names, has } = parse(args),
        base = await fs.realpath(path(c.cwd, dir)),
        dest = path(c.cwd, file)
      if (!(await fs.stat(base)).isDirectory) throw Error('not a directory')
      const output = []
      if (has('c')) {
        if (!names.length) throw Error('refusing empty archive')
        const chunks = []
        const add = async (name) => {
          const p = path(base, name)
          if (p === dest) return
          const st = await fs.lstat(p)
          if (st.isSymbolicLink) throw Error('links are not supported in practice archives')
          const n = st.isDirectory ? name.replace(/\/+$/, '') + '/' : name
          if (has('v')) output.push(n)
          const body = st.isDirectory ? new Uint8Array() : await fs.readFileBuffer(p)
          chunks.push(header(n, st, body.length), body, new Uint8Array(pad(body.length) - body.length))
          if (chunks.length > 1050) throw Error('too many entries')
          if (st.isDirectory) for (const k of (await fs.readdir(p)).sort()) await add(n + k)
        }
        for (const n of names) await add(n)
        chunks.push(new Uint8Array(1024))
        const data = combine(chunks)
        await fs.writeFile(dest, has('z') ? await gzip(data, false) : data)
      } else {
        const data = await fs.readFileBuffer(dest)
        if (has('z') && data[0] !== 31) throw Error('not in gzip format')
        const entries = await archiveEntries(data)
        const match = (e, n) => e.name === n || e.name.startsWith(n.replace(/\/$/, '') + '/')
        if (names.some((n) => !entries.some((e) => match(e, n)))) throw Error('member not found')
        const todo = entries.filter((e) => !names.length || names.some((n) => match(e, n)))
        const dirs = []
        for (const e of todo) {
          if (has('t') || has('v')) output.push(e.name)
          if (has('t')) continue
          const q = path(base, e.name)
          if (q === base && e.dir) continue
          if (!q.startsWith(base + '/') || q === dest) throw Error('unsafe destination')
          for (let k = q; k !== base; k = parent(k))
            if ((await lstat(fs, k))?.isSymbolicLink) throw Error('refusing to extract through a link')
          if (e.dir) {
            await fs.mkdir(q, { recursive: true })
            dirs.unshift([q, e])
            continue
          }
          if (has('k') && (await fs.exists(q))) throw Error('File exists')
          await fs.mkdir(parent(q), { recursive: true })
          await fs.writeFile(q, e.data)
          dirs.push([q, e])
        }
        for (const [q, e] of dirs) {
          await fs.chmod(q, has('p') ? e.mode : e.mode & ~fs.mask)
          await fs.utimes(q, new Date(e.time), new Date(e.time))
        }
      }
      return ok(output.length ? output.join('\n') + '\n' : '')
    } catch (e) {
      return err('tar: ' + e.message, 2)
    }
  }
}

// Use the same bounded CompressionStream implementation for tar and standalone
// gzip in Node and the browser. Shell pipes and redirections carry raw bytes.
export function gzipCommands(fs) {
  return Object.fromEntries(
    ['gzip', 'gunzip', 'zcat'].map((cmd) => [
      cmd,
      async (args, c) => {
        try {
          const flags = new Set(cmd === 'zcat' ? 'dc' : cmd === 'gunzip' ? 'd' : '')
          const names = []
          const aliases = {
            '--decompress': 'd',
            '--uncompress': 'd',
            '--stdout': 'c',
            '--to-stdout': 'c',
            '--keep': 'k',
            '--test': 't',
            '--force': 'f',
          }
          let end = false
          for (const x of args) {
            if (!end && x === '--') {
              end = true
              continue
            }
            if (end || !x.startsWith('-') || x === '-') names.push(x)
            else if (x === '--help') return ok(cmd + ' [-cdkft] [--] [FILE...]\n')
            else if (Object.hasOwn(aliases, x)) flags.add(aliases[x])
            else if (/^-[cdkft]+$/.test(x)) for (const f of x.slice(1)) flags.add(f)
            else throw Error('unsupported option ' + x)
          }
          if (!names.length) names.push('-')
          const extract = flags.has('d') || flags.has('t')
          const out = []
          let total = 0
          for (const n of names) {
            const pipe = n === '-' || flags.has('c') || flags.has('t')
            const p = path(c.cwd, n)
            const st = n === '-' ? null : await fs.lstat(p)
            if (st && !st.isFile) throw Error(n + ': not a regular file')
            const data = st
              ? await fs.readFileBuffer(p)
              : Uint8Array.from(c.stdin, (ch) => ch.charCodeAt(0))
            const result = await gzip(data, extract)
            if ((total += result.length) > limit) throw Error('output exceeds practice limit')
            if (flags.has('t')) continue
            if (pipe) {
              out.push(result)
              continue
            }
            if (extract && !p.endsWith('.gz')) throw Error(n + ': unknown suffix')
            if (!extract && p.endsWith('.gz') && !flags.has('f')) throw Error(n + ': already compressed')
            const dest = extract ? p.slice(0, -3) : p + '.gz'
            if (!dest.startsWith('/lab/') && !dest.startsWith('/tmp/'))
              throw Error('outside practice directory')
            const old = await lstat(fs, dest)
            if (old && (!flags.has('f') || !old.isFile)) throw Error(dest + ': already exists')
            if (!flags.has('k') && fs.peers(p).length > 1 && !flags.has('f'))
              throw Error(n + ': has other links')
            await fs.accessMode(parent(dest), 0o100)
            await fs.accessMode(parent(dest), 0o200)
            if (old) await fs.rm(dest)
            await fs.writeFile(dest, result)
            await fs.chmod(dest, st.mode & 0o777)
            await fs.utimes(dest, st.mtime, st.mtime)
            if (fs.owners[p]) fs.owners[dest] = [...fs.owners[p]]
            if (!flags.has('k')) await fs.rm(p)
          }
          let stdout = ''
          const data = combine(out)
          for (let i = 0; i < data.length; i += 4096)
            stdout += String.fromCharCode(...data.subarray(i, i + 4096))
          return { ...ok(stdout), stdoutKind: 'bytes' }
        } catch (e) {
          return err(cmd + ': ' + e.message)
        }
      },
    ]),
  )
}
