import { ok, err, parent, path, tab } from './model.js'

// Keep Unix permission bits and modification times for the virtual users
// across shell calls, including calls that rebuild the in-memory filesystem.
export const initialTime = Date.UTC(2025, 0, 1)
const bits = { u: 0o700, g: 0o070, o: 0o007, a: 0o777 }
const octal = /^0?[0-7]{1,3}$/
const label = (m) => [...'rwxrwxrwx'].map((c, i) => (m & (1 << (8 - i)) ? c : '-')).join('')
export function modeFrom(spec, mode, directory, mask = 0o022) {
  if (octal.test(spec)) return parseInt(spec, 8)
  for (const clause of spec.split(',')) {
    const parts = clause.match(/^([ugoa]*)((?:[+=-](?:[rwxX]*|[ugo]))+)$/)
    if (!parts) throw Error('invalid mode: ' + spec)
    const target = parts[1] ? [...parts[1]].reduce((m, k) => m | bits[k], 0) : 0o777 & ~mask
    for (const [, op, rights] of parts[2].matchAll(/([+=-])([^+=-]*)/g)) {
      let wanted = 0
      if (/^[ugo]$/.test(rights)) wanted = ((mode >> { u: 6, g: 3, o: 0 }[rights]) & 7) * 0o111
      else {
        if (rights.includes('r')) wanted |= 0o444
        if (rights.includes('w')) wanted |= 0o222
        if (rights.includes('x') || (rights.includes('X') && (directory || mode & 0o111))) wanted |= 0o111
      }
      if (op === '=') mode &= ~(parts[1] ? target : 0o777)
      mode = op === '-' ? mode & ~(wanted & target) : mode | (wanted & target)
    }
  }
  return mode
}
function argsFor(name, args) {
  const flags = new Set(),
    names = []
  let end = false,
    reference,
    mode
  const long = {
    cp: {
      recursive: 'r',
      archive: 'a',
      preserve: 'p',
      'no-clobber': 'n',
      verbose: 'v',
      force: 'f',
      update: 'u',
      'no-target-directory': 'T',
    },
    chmod: { recursive: 'R', verbose: 'v', changes: 'c' },
    mkdir: { parents: 'p', verbose: 'v' },
  }[name]
  const allowed = { cp: 'rRapnvfuT', chmod: 'Rvc', mkdir: 'pvm' }[name]
  for (let i = 0; i < args.length; i++) {
    const x = args[i]
    if (end || !x.startsWith('-') || x === '-' || (name === 'chmod' && /^-[rwxXugo]+(?:,|$)/.test(x))) {
      names.push(x)
      continue
    }
    if (x === '--') {
      end = true
      continue
    }
    if (x.startsWith('--')) {
      const [key, value] = x.slice(2).split(/=(.*)/)
      if (key === 'reference' && name === 'chmod') {
        reference = value ?? args[++i]
        if (!reference) throw Error('missing reference')
        continue
      }
      if (key === 'mode' && name === 'mkdir') {
        mode = value ?? args[++i]
        if (!mode) throw Error('missing mode')
        continue
      }
      if (key === 'preserve' && name === 'cp' && value !== undefined) {
        for (const what of value.split(',')) {
          if (!['mode', 'ownership', 'timestamps', 'all'].includes(what))
            throw Error('invalid attribute ' + what)
          flags.add(what === 'all' ? 'p' : what)
        }
        continue
      }
      if (!Object.hasOwn(long, key) || value !== undefined) throw Error('unsupported option ' + x)
      flags.add(long[key])
    } else
      for (let j = 1; j < x.length; j++) {
        const c = x[j]
        if (!allowed.includes(c)) throw Error('invalid option -- ' + c)
        if (c === 'm') {
          mode = x.slice(j + 1) || args[++i]
          if (!mode) throw Error('missing mode')
          break
        }
        flags.add(c)
      }
  }
  return { has: (k) => flags.has(k), names, reference, mode }
}
async function entry(fs, p) {
  if (!(await fs.exists(p))) throw Error(p + ': No such file or directory')
  return fs.stat(p)
}
async function writableParent(fs, p) {
  const dir = await entry(fs, parent(p))
  if (!dir.isDirectory) throw Error(parent(p) + ': Not a directory')
  await fs.accessMode(parent(p), 0o200)
  await fs.accessMode(parent(p), 0o100)
}
function descendants(fs, root) {
  return fs
    .getAllPaths()
    .filter((p) => p === root || p.startsWith(root + '/'))
    .sort()
}
async function chmod(fs, cwd, { has, names, reference }) {
  const spec = reference ? (await entry(fs, path(cwd, reference))).mode.toString(8) : names.shift()
  if (!spec || !names.length) throw Error('usage: chmod [-Rvc] MODE FILE...')
  modeFrom(spec, 0, false, fs.mask)
  let stdout = ''
  for (const name of names) {
    const root = path(cwd, name)
    await entry(fs, root)
    for (const p of has('R') ? descendants(fs, root).reverse() : [root]) {
      if (has('R') && p !== root && (await fs.lstat(p)).isSymbolicLink) continue
      if (!fs.admin && fs.owner(await fs.realpath(p))[0] !== 'user')
        throw Error('Operation not permitted')
      const old = await entry(fs, p)
      const next = modeFrom(spec, old.mode, old.isDirectory, fs.mask)
      await fs.chmod(p, next)
      if (has('v') || (has('c') && old.mode !== next))
        stdout += p + ' ' + old.mode.toString(8) + ' -> ' + next.toString(8) + ' (' + label(next) + ')\n'
    }
  }
  return ok(stdout)
}
async function mkdir(fs, cwd, { has, names, mode }) {
  if (!names.length) throw Error('missing operand')
  let out = ''
  const desired = mode ? modeFrom(mode, 0o777, true, 0) : 0o777 & ~fs.mask
  for (const name of names) {
    const root = path(cwd, name),
      todo = []
    for (let q = root; !(await fs.exists(q)); q = parent(q)) {
      if (!has('p') && q !== root) throw Error(name + ': No such file or directory')
      todo.unshift(q)
    }
    if (!todo.length && (!has('p') || !(await fs.stat(root)).isDirectory))
      throw Error(name + ': File exists')
    for (const p of todo) {
      await writableParent(fs, p)
      await fs.mkdir(p)
      await fs.chmod(p, p === root ? desired : (0o777 & ~fs.mask) | 0o300)
      if (has('v')) out += 'created directory ' + p + '\n'
    }
  }
  return ok(out)
}
async function cp(fs, cwd, { has, names }) {
  if (names.length < 2) throw Error('usage: cp [OPTION]... SOURCE... DEST')
  const target = path(cwd, names.pop())
  const isDir = (await fs.exists(target)) && (await fs.stat(target)).isDirectory
  if (names.length > 1 && (!isDir || has('T'))) throw Error('target is not a directory')
  const recursive = has('r') || has('R') || has('a')
  const preserve = has('p') || has('a'),
    preserveMode = preserve || has('mode'),
    keepTime = preserve || has('timestamps'),
    keepOwner = preserve || has('ownership')
  const copied = new Map()
  function preserveOwner(p, q) {
    if (!keepOwner) return
    const [owner, group] = fs.owner(fs.resolvePathWithSymlinks(p))
    if (!fs.admin && (owner !== 'user' || !['user', 'ops'].includes(group))) return
    for (const dst of fs.peers(fs.resolvePathWithSymlinks(q))) {
      if (owner === 'user' && group === 'user') delete fs.owners[dst]
      else fs.owners[dst] = [owner, group]
    }
  }
  let out = ''
  for (const name of names) {
    const root = path(cwd, name)
    if (root === '/') throw Error('root copy not supported')
    const src = recursive && !name.endsWith('/') ? await fs.lstat(root) : await entry(fs, root)
    const dest =
      isDir && !has('T') && !/(^|\/)\.\/*$/.test(name) ? path(target, root.split('/').at(-1)) : target
    if (src.isDirectory && !recursive) throw Error('-r not specified; omitting directory ' + name)
    if (dest === root || (src.isDirectory && dest.startsWith(root + '/')))
      throw Error('cannot copy onto or into itself')
    const dirs = []
    for (const p of src.isDirectory ? descendants(fs, root) : [root]) {
      const q = dest + p.slice(root.length)
      if (recursive && (p !== root || !name.endsWith('/')) && (await fs.lstat(p)).isSymbolicLink) {
        await writableParent(fs, q)
        if (fs.getAllPaths().includes(q)) {
          if (has('n')) continue
          if ((await fs.lstat(q)).isDirectory) throw Error('cannot overwrite directory')
          await fs.rm(q)
        }
        await fs.symlink(await fs.readlink(p), q)
        continue
      }
      const st = await entry(fs, p)
      const old = (await fs.exists(q)) ? await fs.stat(q) : null
      if (old && old.isDirectory !== st.isDirectory) throw Error('incompatible destination ' + q)
      const mode = preserveMode ? st.mode : (old?.mode ?? st.mode & ~fs.mask)
      if (st.isDirectory) {
        await fs.accessMode(p, 0o400)
        await fs.accessMode(p, 0o100)
        if (!old) {
          await writableParent(fs, q)
          await fs.mkdir(q)
        }
        dirs.unshift({ p, q, mode, mtime: st.mtime })
      } else {
        if (old && (has('n') || (has('u') && old.mtime >= st.mtime))) continue
        const source = fs.resolvePathWithSymlinks(p)
        const peers = fs.peers(source)
        if (old && peers.includes(fs.resolvePathWithSymlinks(q))) throw Error('same file ' + q)
        // -a keeps hard links between the copies, independent of the source tree.
        if (has('a') && copied.has(peers[0])) {
          await writableParent(fs, q)
          if (old) await fs.rm(q)
          await fs.link(copied.get(peers[0]), q)
          if (has('v')) out += "'" + p + "' -> '" + q + "'\n"
          continue
        }
        const content = await fs.readFileBuffer(p)
        if (!old) await writableParent(fs, q)
        if (old && !(old.mode & 0o200) && has('f')) {
          await writableParent(fs, q)
          await fs.rm(q)
        }
        await fs.writeFile(q, content)
        if (has('a') && peers.length > 1) copied.set(peers[0], q)
        preserveOwner(p, q)
        await fs.chmod(q, mode)
        if (keepTime) await fs.utimes(q, st.mtime, st.mtime)
      }
      if (has('v')) out += "'" + p + "' -> '" + q + "'\n"
    }
    // Set directory metadata after its children so restrictive modes never obstruct creation.
    for (const d of dirs) {
      preserveOwner(d.p, d.q)
      await fs.chmod(d.q, d.mode)
      if (keepTime) await fs.utimes(d.q, d.mtime, d.mtime)
    }
  }
  return ok(out)
}
const help = {
  cp: 'cp [-rRpanvfuT] SOURCE... DEST\n-r, -R 재귀 · -p 권한·수정 시각 보존 · -a 재귀 및 보존 · -n 덮어쓰기 방지 · -v 경로 출력 · -u 최신 파일만 · -T 대상 경로 그대로\n--preserve=mode,ownership,timestamps · 허용된 범위에서 소유자와 그룹을 보존합니다.',
  chmod:
    'chmod [-Rvc] MODE FILE... | chmod --reference=FILE TARGET...\n-R 재귀 · -v 전체 출력 · -c 변경만 출력 · 000~777 또는 ugoa와 +-=rwxX 조합',
  mkdir:
    'mkdir [-pv] [-m MODE] DIRECTORY...\n-p 중간 경로 생성 · -m 마지막 폴더 모드 · -v 생성 경로 출력',
}
export function fileCommands(s, fs) {
  return {
    ...Object.fromEntries(
      Object.entries({ cp, chmod, mkdir }).map(([name, fn]) => [
        name,
        async (a, c) => {
          try {
            if (a[0] === '--help') return ok(help[name] + '\n')
            return await fn(fs, c.cwd, argsFor(name, a))
          } catch (e) {
            return err(name + ': ' + e.message)
          }
        },
      ]),
    ),
    umask: async (a) => {
      if (!a.length) return ok(fs.mask.toString(8).padStart(4, '0') + '\n')
      if (a.length !== 1 || !octal.test(a[0])) return err('usage: umask [000..777]')
      tab(s).mask = fs.mask = parseInt(a[0], 8)
      return ok()
    },
  }
}
export async function longListing(fs, cwd, args, r) {
  if (!args.some((x) => /^-\w*l/.test(x) || x === '--format=long')) return
  const paths = args.filter((x) => !x.startsWith('-'))
  const target = path(cwd, paths[0])
  let base = cwd
  if (
    paths.length === 1 &&
    !args.some((x) => /^-\w*d/.test(x)) &&
    (await fs.exists(target)) &&
    (await fs.stat(target)).isDirectory
  )
    base = target
  const rows = r.stdout.split('\n')
  for (const [i, line] of rows.entries()) {
    if (line.endsWith(':') && !/^[d-][rwx-]{9}\s/.test(line)) {
      base = path(cwd, line.slice(0, -1))
      continue
    }
    const parts = line.match(/^([d-])[rwx-]{9}\s+\d+\s+\S+\s+\S+\s+\S+\s+\S+\s+\d+\s+\S+\s+(.+)$/)
    if (!parts) continue
    const p = path(base, parts[2])
    if (await fs.exists(p)) {
      const real = await fs.realpath(p)
      const [u, g] = fs.owner(real)
      rows[i] =
        parts[1] +
        label((await fs.stat(p)).mode) +
        line.slice(10).replace(/^(\s+)\d+\s+\S+\s+\S+/, '$1' + fs.peers(real).length + ' ' + u + ' ' + g)
    }
  }
  r.stdout = rows.join('\n')
}
export async function formatStat(fs, cwd, args, execute, c) {
  const deref = args.includes('-L')
  if (deref) args = args.filter((x) => x !== '-L')
  if (args[0] !== '-c' || !args[1]) return execute(args, c)
  const rows = []
  for (const name of args.slice(2)) {
    const p = path(cwd, name)
    if (!deref && fs.getAllPaths().includes(p) && (await fs.lstat(p)).isSymbolicLink) {
      const link = await fs.readlink(p)
      const fields = {
        a: '777',
        A: 'lrwxrwxrwx',
        n: name,
        N: "'" + name + "' -> '" + link + "'",
        F: 'symbolic link',
        U: 'user',
        G: 'user',
        h: '1',
        s: String(new TextEncoder().encode(link).length),
      }
      rows.push(args[1].replace(/%([aAnNFUGhs])/g, (_, k) => fields[k]) + '\n')
      continue
    }
    if (!(await fs.exists(p))) return err('stat: ' + name + ': No such file or directory')
    const { mtime } = await fs.stat(p)
    const format = args[1]
      .replaceAll('%U', fs.owner(p)[0])
      .replaceAll('%G', fs.owner(p)[1])
      .replaceAll('%h', String(fs.peers(p).length))
      .replaceAll('%Y', String(Math.floor(+mtime / 1000)))
      .replaceAll('%y', mtime.toISOString())
    const row = await execute(['-c', format, name], c)
    if (row.exitCode) return row
    rows.push(row.stdout)
  }
  return rows.length ? ok(rows.join('')) : err('stat: missing operand')
}

// The browser sed implementation accepts a backup suffix but discards the backup.
// Support the usual single-expression form with a suffix within the practice directory.
export async function editWithBackup(fs, args, execute, c) {
  const index = args.findIndex((x) => x.startsWith('-i.') || x.startsWith('--in-place='))
  if (index < 0) return execute(args, c)
  const suffix = args[index].replace(/^(-i|--in-place=)/, '')
  const positional = args.filter(
    (x, i) => i !== index && x !== '-E' && x !== '-n' && x !== '-e' && x !== '--',
  )
  if (!/^\.[\w.-]+$/.test(suffix) || positional.length < 2)
    return err('usage: sed -i.SUFFIX EXPRESSION FILE...')
  const backups = []
  for (const name of positional.slice(1)) {
    const p = path(c.cwd, name)
    if (!(await fs.exists(p)) || !(await fs.stat(p)).isFile) return err('sed: cannot read ' + name)
    const dest = p + suffix
    if (
      (await fs.exists(dest)) &&
      (!(await fs.stat(dest)).isFile || !((await fs.stat(dest)).mode & 0o200))
    )
      return err('sed: cannot create backup ' + dest)
    await writableParent(fs, dest)
    backups.push({ dest, content: await fs.readFileBuffer(p), stat: await fs.stat(p) })
  }
  const result = await execute(
    args.map((x, i) => (i === index ? '-i' : x)),
    c,
  )
  if (!result.exitCode)
    for (const { dest, content, stat } of backups) {
      await fs.writeFile(dest, content)
      await fs.chmod(dest, stat.mode)
      await fs.utimes(dest, stat.mtime, stat.mtime)
    }
  return result
}
