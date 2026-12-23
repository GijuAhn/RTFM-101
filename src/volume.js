import { InMemoryFs } from 'just-bash/browser'
import { parent, path } from './model.js'
import { initialTime } from './file-options.js'

export const virtual = (p) => !/^\/(dev|proc|bin|usr|etc)(\/|$)/.test(p) && p !== '/'
export async function lstat(fs, p) {
  try {
    return await fs.lstat(p)
  } catch {
    return null
  }
}
const decode = (data) => Uint8Array.from(atob(data), (x) => x.charCodeAt(0))
function encode(data) {
  let str = ''
  for (let i = 0; i < data.length; i += 4096) str += String.fromCharCode(...data.subarray(i, i + 4096))
  return btoa(str)
}
// The base volume replaces an inode on write. Keep the other names of a hard link
// synchronized even during a compound command, before the next snapshot is taken.
class Volume extends InMemoryFs {
  hard = []
  owners = {}
  owner(p) {
    return this.owners[p] || ['user', 'user']
  }
  peers(p) {
    return this.hard.find((g) => g.includes(p)) || [p]
  }
  async link(src, dst) {
    await super.link(src, dst)
    const set = this.peers(src)
    if (set.length === 1) this.hard.push(set)
    set.push(dst)
    if (this.owners[src]) this.owners[dst] = this.owners[src]
  }
  forget(p) {
    this.hard = this.hard.map((g) => g.filter((x) => x !== p)).filter((g) => g.length > 1)
    delete this.owners[p]
  }
  async rm(p, opts) {
    await super.rm(p, opts)
    this.forget(p)
  }
  async mv(p, q) {
    if (p === q) return
    const owners = { ...this.owners },
      hard = this.hard.map((g) => g.slice())
    await super.mv(p, q)
    const old = (x) => x === p || x.startsWith(p + '/')
    const moved = (x) => (old(x) ? q + x.slice(p.length) : x)
    this.hard = hard
      .map((g) => [...new Set(g.filter((x) => x !== q).map(moved))])
      .filter((g) => g.length > 1)
    this.owners = Object.fromEntries(
      Object.entries(owners)
        .filter(([x]) => x !== q)
        .map(([x, o]) => [moved(x), o]),
    )
  }
  async chmod(p, m) {
    for (const k of this.peers(this.resolvePathWithSymlinks(p))) await super.chmod(k, m)
  }
  async utimes(p, a, m) {
    for (const k of this.peers(this.resolvePathWithSymlinks(p))) await super.utimes(k, a, m)
  }
  async accessMode(p, bit) {
    if (!this.enforce || !virtual(p) || this.admin) return
    const allowed = async (k, b) => {
      if (!(await super.exists(k))) return true
      const [user, group] = this.owner(k)
      const shift = user === 'user' ? 0 : ['user', 'ops'].includes(group) ? 3 : 6
      return !!((await super.stat(k)).mode & (b >> shift))
    }
    const denied = () => {
      this.denied = p
      throw Object.assign(Error('EACCES: Permission denied, ' + p), { code: 'EACCES' })
    }
    const target = this.resolvePathWithSymlinks(p)
    for (const name of new Set([p, target])) {
      let q = parent(name)
      while (q !== '/') {
        if (!(await allowed(q, 0o100))) denied()
        q = parent(q)
      }
    }
    if (!(await allowed(target, bit))) denied()
  }
  async readFile(p, ...args) {
    await this.accessMode(p, 0o400)
    return super.readFile(p, ...args)
  }
  async readFileBuffer(p, ...args) {
    await this.accessMode(p, 0o400)
    return super.readFileBuffer(p, ...args)
  }
  async writeFile(p, ...args) {
    return this.change(p, false, args)
  }
  async appendFile(p, ...args) {
    return this.change(p, true, args)
  }
  async change(p, append, args) {
    if (!this.enforce || !virtual(p))
      return append ? super.appendFile(p, ...args) : super.writeFile(p, ...args)
    await this.accessMode(p, 0o200)
    const q = this.resolvePathWithSymlinks(p)
    const old = await super.exists(q)
    if (!old) {
      await this.accessMode(parent(q), 0o200)
      await this.accessMode(parent(q), 0o100)
    }
    const mode = old ? (await super.stat(q)).mode : 0o666 & ~this.mask
    if (append) await super.appendFile(q, ...args)
    else await super.writeFile(q, ...args)
    const peers = this.peers(q)
    if (peers.length > 1) {
      const data = await super.readFileBuffer(q)
      const { mtime } = await super.stat(q)
      for (const k of peers)
        if (k !== q) {
          await super.writeFile(k, data)
          await super.utimes(k, mtime, mtime)
        }
    }
    await this.chmod(q, mode)
  }
}
export async function mount(h) {
  const fs = new Volume(h.files)
  for (const p of h.dirs) await fs.mkdir(p, { recursive: true })
  for (const [p, body] of Object.entries(h.binary || {})) await fs.writeFile(p, decode(body))
  for (const [p, mode] of Object.entries(h.modes)) await fs.chmod(p, mode)
  for (const p of fs.getAllPaths().filter(virtual)) {
    const time = new Date(h.mtimes?.[p] ?? initialTime)
    await fs.utimes(p, time, time)
  }
  for (const [p, name] of Object.entries(h.links || {})) await fs.symlink(name, p)
  fs.owners = structuredClone(h.owners || {})
  fs.hard = structuredClone(h.hard || [])
  fs.admin = !!h.admin
  fs.enforce = true
  return fs
}
export async function sync(fs, h) {
  fs.enforce = false
  const files = {},
    dirs = [],
    modes = {},
    mtimes = {},
    links = {},
    binary = {}
  let size = 0,
    n = 0
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  for (const p of fs.getAllPaths().filter(virtual)) {
    const st = await fs.lstat(p)
    if (++n > 350 || (size += st.size) > 160000) throw Error('실습 용량 초과 · 파일 350개, 160 KB')
    if (st.isSymbolicLink) {
      links[p] = await fs.readlink(p)
      continue
    }
    if (+st.mtime !== initialTime) mtimes[p] = +st.mtime
    if (st.isDirectory) dirs.push(p)
    else if (st.isFile) {
      const buffer = await fs.readFileBuffer(p)
      try {
        files[p] = text.decode(buffer)
      } catch {
        files[p] = '[binary ' + buffer.length + ' bytes]'
        binary[p] = encode(buffer)
      }
    }
    if (st.mode !== (st.isDirectory ? 0o755 : 0o644)) modes[p] = st.mode
  }
  Object.assign(h, { files, dirs, modes })
  for (const [key, data] of Object.entries({ mtimes, links, binary, hard: fs.hard, owners: fs.owners })) {
    if (Object.keys(data).length) h[key] = data
    else delete h[key]
  }
}
export async function leaf(fs, cwd, name) {
  const p = path(cwd, name)
  return path(await fs.realpath(parent(p)), p.split('/').at(-1))
}
