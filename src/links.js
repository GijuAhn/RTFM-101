import { path, parent, ok, err, tab } from './model.js'
import { leaf, lstat } from './volume.js'
const users = ['user', 'app', 'root'],
  groups = ['user', 'ops', 'app', 'root']
function parse(a, allowed, aliases = {}) {
  const options = new Set(),
    names = []
  let end = false
  for (const v of a) {
    if (v === '--' && !end) {
      end = true
      continue
    }
    if (end || v === '-' || !v.startsWith('-')) names.push(v)
    else
      for (const c of Object.hasOwn(aliases, v) ? aliases[v] : v.slice(1)) {
        if (!allowed.includes(c)) throw Error('invalid option ' + v)
        options.add(c)
      }
  }
  return { names, has: (c) => options.has(c) }
}
async function writable(fs, p) {
  if (!p.startsWith('/lab/') && !p.startsWith('/tmp/')) throw Error('protected path ' + p)
  await fs.accessMode(parent(p), 0o200)
  await fs.accessMode(parent(p), 0o100)
}
async function remove(fs, name, args, cwd) {
  const one = name === 'unlink',
    dir = name === 'rmdir'
  const { names, has } = parse(
    args,
    one ? '' : dir ? 'pv' : 'rfRvd',
    one
      ? {}
      : dir
        ? { '--parents': 'p', '--verbose': 'v' }
        : { '--recursive': 'r', '--force': 'f', '--verbose': 'v', '--dir': 'd' },
  )
  if ((!names.length && !has('f')) || (one && names.length !== 1))
    throw Error('usage: ' + name + ' ' + (one ? '[--] FILE' : '[OPTIONS] PATH...'))
  let out = '',
    errors = ''
  const erase = async (p, recursive) => {
    const st = await lstat(fs, p)
    if (!st) {
      if (has('f')) return
      throw Error(p + ': No such file or directory')
    }
    await writable(fs, p)
    if (st.isDirectory) {
      if (one || (!dir && !recursive && !has('d'))) throw Error(p + ': Is a directory')
      const children = await fs.readdir(p)
      if (children.length && !recursive) throw Error(p + ': Directory not empty')
      for (const k of children) await erase(path(p, k), true)
    } else if (dir) throw Error(p + ': Not a directory')
    await fs.rm(p)
    if (has('v')) out += 'removed ' + (st.isDirectory ? 'directory ' : '') + p + '\n'
  }
  for (const f of names)
    try {
      if (!f || /(^|\/)\.{1,2}\/*$/.test(f)) throw Error('refusing to remove ' + f)
      let p = await leaf(fs, cwd, f)
      if (f.endsWith('/') && !(await lstat(fs, p))?.isDirectory) throw Error(f + ': Not a directory')
      await erase(p, has('R') || has('r'))
      if (dir && has('p')) {
        const stop = f.startsWith('/') ? '/' : cwd
        while (parent(p) !== stop && parent(p) !== '/') {
          p = parent(p)
          await erase(p, false)
        }
      }
    } catch (e) {
      if (!has('f') || !e.message.includes('ENOENT')) errors += name + ': ' + e.message + '\n'
    }
  return { stdout: out, stderr: errors, exitCode: errors ? 1 : 0 }
}
async function create(fs, args, cwd) {
  const { names, has } = parse(args, 'sfnTv', {
    '--symbolic': 's',
    '--force': 'f',
    '--no-dereference': 'n',
    '--no-target-directory': 'T',
    '--verbose': 'v',
  })
  if (!names.length || names.some((n) => !n)) throw Error('usage: ln [-sfnTv] TARGET [LINK]')
  const dest = names.length > 1 ? names.pop() : '.'
  const q = await leaf(fs, cwd, dest)
  const st = await lstat(fs, q)
  const into =
    !has('T') &&
    !(st?.isSymbolicLink && has('n')) &&
    (await fs.exists(q)) &&
    (await fs.stat(q)).isDirectory
  if (!into && names.length > 1) throw Error(dest + ': Not a directory')
  let out = ''
  for (const name of names) {
    const p = path(cwd, name),
      target = into ? path(await fs.realpath(q), p.split('/').at(-1)) : q
    await writable(fs, target)
    if (!has('s') && (!(await lstat(fs, p))?.isFile || p === target))
      throw Error('not a regular file or same path: ' + name)
    const old = await lstat(fs, target)
    if (old) {
      if (!has('f') || old.isDirectory) throw Error(target + ': File exists')
      await fs.rm(target)
    }
    if (has('s')) await fs.symlink(name, target)
    else await fs.link(p, target)
    if (has('v')) out += target + (has('s') ? ' -> ' : ' => ') + name + '\n'
  }
  return ok(out)
}
async function destination(fs, cmd, args, cwd) {
  const { names, has } = parse(args, 'fenm', {
    '--canonicalize': 'f',
    '--canonicalize-existing': 'e',
    '--canonicalize-missing': 'm',
    '--no-newline': 'n',
  })
  if (!names.length) throw Error('missing operand')
  const result = []
  for (const n of names) {
    const p = path(cwd, n)
    if (cmd === 'readlink' && !has('f') && !has('e') && !has('m')) result.push(await fs.readlink(p))
    else if (has('e')) result.push(await fs.realpath(p))
    else {
      const target = fs.resolvePathWithSymlinks(p)
      if (
        !has('m') &&
        (!(await fs.exists(parent(target))) || !(await fs.stat(parent(target))).isDirectory)
      )
        throw Error('No such directory')
      result.push(target)
    }
  }
  return ok(result.join('\n') + (has('n') ? '' : '\n'))
}
async function ownership(fs, cmd, args, cwd) {
  const { names, has } = parse(args, 'Rvc', { '--recursive': 'R', '--verbose': 'v', '--changes': 'c' })
  const spec = names.shift()
  if (!spec || !names.length) throw Error('missing operand')
  const [user, group, extra] = cmd === 'chgrp' ? ['', spec] : spec.split(':')
  if (
    extra !== undefined ||
    (!user && !group) ||
    (user && !users.includes(user)) ||
    (group && !groups.includes(group))
  )
    throw Error('invalid user or group')
  let out = ''
  for (const name of names) {
    const root = await fs.realpath(path(cwd, name))
    const paths = has('R')
      ? fs.getAllPaths().filter((p) => p === root || p.startsWith(root + '/'))
      : [root]
    for (const p of paths) {
      if (!(p.startsWith('/lab/') || p.startsWith('/tmp/'))) throw Error('protected path')
      if ((await fs.lstat(p)).isSymbolicLink) continue
      const [u, g] = fs.owner(p),
        nu = user || u,
        ng = group || g
      if (!fs.admin && (u !== 'user' || nu !== u || !['user', 'ops'].includes(ng)))
        throw Error('Operation not permitted')
      for (const k of fs.peers(p)) {
        if (nu === 'user' && ng === 'user') delete fs.owners[k]
        else fs.owners[k] = [nu, ng]
      }
      if (has('v') || (has('c') && (u !== nu || g !== ng))) out += p + ' ' + nu + ':' + ng + '\n'
    }
  }
  return ok(out)
}
export function linkCommands(s, fs) {
  const result = {}
  for (const cmd of [
    'unlink',
    'rm',
    'rmdir',
    'ln',
    'readlink',
    'realpath',
    'id',
    'groups',
    'whoami',
    'chown',
    'chgrp',
    'history',
  ]) {
    result[cmd] = async (a, c) => {
      try {
        if (a[0] === '--help')
          return ok(
            {
              unlink: 'unlink [--] FILE · 파일 이름 또는 링크 하나만 제거합니다.',
              ln: 'ln [-sfnTv] TARGET LINK',
              rm: 'rm [-rfRvd] [--] PATH...',
              rmdir: 'rmdir [-pv] DIRECTORY...',
              readlink: 'readlink [-fem] LINK',
              chown: 'chown [-R] OWNER[:GROUP] PATH...',
              chgrp: 'chgrp [-R] GROUP PATH...',
            }[cmd] || cmd + ' · 실습실 사용법과 옵션 연습 참조',
          )
        const u = fs.admin ? 'root' : 'user',
          n = fs.admin ? 0 : 1000,
          gs = fs.admin ? 'root' : 'user ops'
        if (cmd === 'history') {
          if (a.length > 1 || (a.length && !/^\d+$/.test(a[0]))) throw Error('usage: history [N]')
          const log = tab(s).history.map((v, i) => String(i + 1).padStart(5, ' ') + '  ' + v + '\n')
          return ok(log.slice(Math.max(0, log.length - Number(a[0] ?? log.length))).join(''))
        }
        if (cmd === 'groups' || cmd === 'whoami')
          return a.length ? err('unsupported arguments') : ok((cmd === 'groups' ? gs : u) + '\n')
        if (cmd === 'id') {
          const spec = a.join('').replaceAll('-', '')
          const values = {
            '':
              'uid=' +
              n +
              '(' +
              u +
              ') gid=' +
              n +
              '(' +
              u +
              ') groups=' +
              n +
              '(' +
              u +
              ')' +
              (fs.admin ? '' : ',1010(ops)'),
            u: n,
            g: n,
            un: u,
            nu: u,
            gn: u,
            ng: u,
            Gn: gs,
            nG: gs,
            G: fs.admin ? '0' : '1000 1010',
          }
          if (!Object.hasOwn(values, spec) || a.some((x) => !x.startsWith('-')))
            throw Error('usage: id [-u|-g|-G] [-n]')
          return ok(values[spec] + '\n')
        }
        if (cmd === 'ln') return await create(fs, a, c.cwd)
        if (cmd === 'readlink' || cmd === 'realpath') return await destination(fs, cmd, a, c.cwd)
        if (cmd === 'chown' || cmd === 'chgrp') return await ownership(fs, cmd, a, c.cwd)
        return await remove(fs, cmd, a, c.cwd)
      } catch (e) {
        return err(cmd + ': ' + e.message)
      }
    }
  }
  return result
}

const modeText = (st) =>
  (st.isSymbolicLink ? 'l' : st.isDirectory ? 'd' : '-') +
  [...'rwxrwxrwx'].map((v, i) => (st.mode & (256 >> i) ? v : '-')).join('')
export async function listLinks(fs, args, c, execute) {
  if (
    !args.some((x) => /^-\w*[lt]/.test(x)) ||
    !args.every((x) => !x.startsWith('-') || /^-[alhAdRtr1SFL]+$/.test(x))
  )
    return execute(args, c)
  const { names, has } = parse(args, 'alhAdRtr1SFL')
  if (!names.length) names.push('.')
  if (!has('t') && !has('S')) {
    let needed = false
    for (const p of fs.getAllPaths())
      if ((await lstat(fs, p))?.isSymbolicLink) {
        needed = true
        break
      }
    if (!needed) return execute(args, c)
  }
  const rows = []
  try {
    const item = async (p, k) => {
      const st = has('L') ? await fs.stat(p) : await fs.lstat(p)
      const link = st.isSymbolicLink ? ' -> ' + (await fs.readlink(p)) : ''
      const size = has('h') && st.size >= 1024 ? (st.size / 1024).toFixed(1) + 'K' : st.size
      const line = has('l')
        ? [
            modeText(st),
            fs.peers(p).length,
            ...fs.owner(p),
            size,
            st.mtime.toISOString().slice(0, 16).replace('T', ' '),
            k + link,
          ].join(' ')
        : k
      return { line, k, p, st }
    }
    const walk = async (p, k, header) => {
      if (header) rows.push(k + ':')
      const entries = (await fs.readdir(p)).filter((x) => has('a') || has('A') || !x.startsWith('.'))
      if (has('a')) entries.unshift('.', '..')
      const items = await Promise.all(entries.map((n) => item(path(p, n), n)))
      items.sort(
        (a, b) =>
          (has('t') ? +b.st.mtime - +a.st.mtime : has('S') ? b.st.size - a.st.size : 0) ||
          a.k.localeCompare(b.k),
      )
      if (has('r')) items.reverse()
      for (const x of items) rows.push(x.line)
      if (has('R'))
        for (const x of items)
          if (x.st.isDirectory && !['.', '..'].includes(x.k) && !(await fs.lstat(x.p)).isSymbolicLink)
            await walk(x.p, k + '/' + x.k, true)
    }
    for (const k of names) {
      const p = path(c.cwd, k),
        x = await item(p, k)
      if (!has('d') && x.st.isDirectory) await walk(p, k, has('R') || names.length > 1)
      else rows.push(x.line)
    }
    return ok(rows.length ? rows.join('\n') + '\n' : '')
  } catch (e) {
    return err('ls: ' + e.message, 2)
  }
}
