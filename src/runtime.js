import { sqlInput } from './sql.js'
import { networkCommands, networkPanel } from './network.js'
import { dockerCommands, dockerPanel } from './docker.js'
import { sshPanel, sshCommands } from './ssh.js'
import { fileCommands, formatStat, longListing, editWithBackup } from './file-options.js'
import { systemCommands, follow } from './system.js'
import { archiveCommand, gzipCommands } from './archive.js'
import { linkCommands, listLinks } from './links.js'
import { Bash, defineCommand } from 'just-bash/browser'
import { own, path, parent, tab, machine, event, print, manage, ok, err } from './model.js'
import { openVim, key } from './vim.js'
import { checker } from './git-recover.js'
import { operationCommands, advanceJob, interrupt, logRun, runSnapshot } from './operations.js'
import { scriptCommands } from './automation.js'
import { applyPlan } from './git-team.js'
import { choose } from './git-basic.js'
import { git, head, rootOf, files, work, changed } from './git.js'
export const commands =
  'pwd ls cd cat head tail grep egrep fgrep cut sed awk wc sort uniq tr tee paste join cp mv rm mkdir rmdir touch chmod stat find tree diff basename dirname seq bash sh echo printf env printenv true false sleep yes clear whoami hostname which expr xargs nl rev tac date od time timeout du mktemp jq comm column file sha256sum rg base64 split'
    .split(' ')
    .filter((x) => x !== 'cd')
export const limits = {
  maxExecutionTimeMs: 1600,
  maxLoopIterations: 800,
  maxCommandCount: 3000,
  maxOutputSize: 24000,
  maxStringLength: 64000,
  maxArrayElements: 3000,
  maxFileSystemBytes: 512000,
  maxLiveBytes: 16000000,
  maxBraceExpansionResults: 2000,
  maxWorkUnits: 100000,
  maxAwkIterations: 5000,
  maxSedIterations: 5000,
  maxSourceBytes: 32000,
  maxCallDepth: 25,
}
import { mount, sync, virtual } from './volume.js'
// just-bash sorts tab-separated du output by the numeric prefix alone.
// Handle the common single-key human-readable ordering, keeping its input and error handling.
function sortSizes(args, result) {
  const flags = args
    .filter((x) => x.startsWith('-'))
    .map((x) => ({ '--human-numeric-sort': '-h', '--reverse': '-r' })[x] || x)
  if (
    result.exitCode ||
    !result.stdout ||
    !flags.some((x) => x.includes('h')) ||
    flags.some((x) => !/^-([hrb]+)?$/.test(x))
  )
    return
  const direction = flags.some((x) => x.includes('r')) ? -1 : 1
  const rows = result.stdout
    .replace(/\n$/, '')
    .split('\n')
    .map((line) => {
      const match = line.match(/^\s*(-?(?:\d+(?:\.\d*)?|\.\d+))([kKMGTPEZYRQ]?)/)
      const n = Number(match?.[1] || 0)
      const rank = match?.[2] ? 1 + 'KMGTPEZYRQ'.indexOf(match[2].toUpperCase()) : 0
      return { line, n, unit: Math.sign(n) * rank }
    })
  rows.sort(
    (a, b) =>
      direction * (a.unit - b.unit || a.n - b.n || (a.line < b.line ? -1 : a.line > b.line ? 1 : 0)),
  )
  result.stdout = rows.map((x) => x.line).join('\n') + '\n'
}
export async function shell(s, line) {
  const t = tab(s),
    h = machine(s),
    fs = await mount(h)
  fs.mask = t.mask ?? 0o022
  const custom = {
    ...fileCommands(s, fs),
    ...linkCommands(s, fs),
    tar: archiveCommand(fs),
    ...gzipCommands(fs),
    ...systemCommands(s, fs),
    ...scriptCommands(s),
    ...operationCommands(s),
    vim: async (a, c) => {
      const argv = a.slice(),
        ro = argv[0] === '-R'
      if (ro) argv.shift()
      const line = /^\+\d+$/.test(argv[0]) ? Number(argv.shift().slice(1)) : 1
      if (argv.length !== 1 || argv[0].startsWith('-')) return err('usage: vim [-R] [+N] file')
      const p = path(c.cwd, argv[0])
      if (!virtual(p) || !(await fs.exists(parent(p)))) return err('No such directory')
      openVim(s, fs.resolvePathWithSymlinks(p), (await fs.exists(p)) ? await fs.readFile(p) : '')
      t.vim.readOnly = ro
      t.vim.row = Math.min(Math.max(0, line - 1), t.vim.lines.length - 1)
      return ok()
    },
    hostname: async () => ok(t.name + '\n'),
    ...(h.user ? { whoami: async () => ok(h.user + '\n') } : {}),
    ...(s.net ? networkCommands(s, fs) : {}),
    ...(s.docker ? dockerCommands(s, fs) : {}),
    ...(s.ssh ? sshCommands(s, fs, shell) : {}),
    ...(s.git ? { git: (a, c) => git(s, a, c), check: checker(s) } : {}),
  }
  const b = new Bash({
    cwd: t.cwd,
    env: { HOME: '/lab', HOSTNAME: t.name, ...t.env },
    fs,
    commands,
    executionLimits: limits,
    customCommands: Object.entries(custom).map(([name, fn]) => defineCommand(name, fn)),
  })
  // Wrap resolved invocations to observe actual arguments and results, including pipelines.
  for (const name of [
    ...(s.ssh ? ['ssh-keygen'] : []),
    'pwd',
    'date',
    'du',
    'mktemp',
    'jq',
    'comm',
    'file',
    'sha256sum',
    'gzip',
    'gunzip',
    'zcat',
    'rg',
    'tr',
    'paste',
    'basename',
    'dirname',
    'printenv',
    'env',
    'rmdir',
    'touch',
    'hostname',
    'ps',
    'pgrep',
    'kill',
    'systemctl',
    'journalctl',
    'df',
    'free',
    ...(s.responses ? ['curl'] : []),
    'tar',
    'ln',
    'unlink',
    'readlink',
    'realpath',
    'id',
    'groups',
    'whoami',
    'chown',
    'chgrp',
    'history',
    'ls',
    'cat',
    'head',
    'tail',
    'grep',
    'stat',
    'umask',
    'mkdir',
    'rm',
    'wc',
    'cut',
    'tee',
    'uniq',
    'xargs',
    'chmod',
    'cp',
    'mv',
    'sort',
    'awk',
    'sed',
    'diff',
    'tree',
    'find',
    'bash',
    'sh',
  ]) {
    const command = b.commands.get(name)
    const execute = command.execute.bind(command)
    command.execute = async (a, c) => {
      if (name === 'sort' && a.some((x) => x.startsWith('-k')) && !a.some((x) => x.startsWith('-t')))
        a = ['-b', ...a]
      // The upstream -s omits explicit regular files. A zero depth includes each operand once.
      let argv = a
      if (
        name === 'du' &&
        a.some((x) => /^-[hcs]*s[hcs]*$/.test(x)) &&
        a.every((x) => !x.startsWith('-') || /^-[hcs]+$/.test(x))
      ) {
        argv = [
          '--max-depth=0',
          ...a.map((x) => (x.startsWith('-') ? x.replaceAll('s', '') : x)).filter((x) => x !== '-'),
        ]
      }
      fs.denied = null
      const r =
        name === 'tail'
          ? await follow(s, fs, a, c, execute)
          : name === 'ls'
            ? await listLinks(fs, a, c, execute)
            : name === 'stat'
              ? await formatStat(fs, c.cwd, a, execute, c)
              : name === 'sed'
                ? await editWithBackup(fs, a, execute, c)
                : await execute(argv, c)
      if (name === 'sort') sortSizes(a, r)
      if (fs.denied && r.exitCode)
        r.stderr = r.stderr.replace('No such file or directory', 'Permission denied')
      if (name === 'ls' && !r.stdout.includes(' -> ')) await longListing(fs, c.cwd, a, r)
      event(s, 'run', {
        name,
        line,
        cwd: c.cwd,
        args: a.slice(0, 40),
        out: r.stdout.slice(0, 2000),
        code: r.exitCode,
      })
      return r
    }
  }
  const r = await b.exec((t.status ? '(exit ' + t.status + ')\n' : '') + line, { rawScript: true })
  const file = path(t.cwd, line.trim().split(/\s+/)[0])
  if (
    line.trim().split(/\s+/)[0].includes('/') &&
    own(h.files, file) &&
    !r.exitCode &&
    r.stdout &&
    h.modes[file] & 0o100
  )
    event(s, 'exec', { file, code: r.exitCode, out: r.stdout })
  await sync(fs, h)
  if (r.env?.PWD && h.dirs.concat(['/']).includes(fs.resolvePathWithSymlinks(r.env.PWD)))
    t.cwd = r.env.PWD
  if (r.env) t.env = r.env
  t.status = r.exitCode
  return r
}
export async function input(s, a) {
  if (typeof a === 'string') a = { type: 'line', line: a }
  const t = tab(s)
  if (a.type === 'interrupt') return interrupt(s)
  if (a.type === 'tick') return advanceJob(s)
  if (a.type === 'rebase') return applyPlan(s, a)
  if (a.type === 'keys') {
    for (const k of a.keys) {
      const action = key(s, k)
      if (action) applyPlan(s, action)
    }
    return
  }
  if (a.type !== 'line') return manage(s, a)
  if (!t.online) throw Error('먼저 세션을 연결하세요.')
  if (t.job) throw Error('실행 중입니다. Ctrl+C로 중단할 수 있습니다.')
  if (t.vim) throw Error('Vim에서 편집을 마치세요.')
  const line = a.line
  if (!line.trim()) return
  if (line.length > 8000) throw Error('입력은 8,000자까지 가능합니다.')
  t.history = [...t.history, line].slice(-60)
  if (s.sql) return sqlInput(s, line)
  print(s, 'in', t.name + ':' + t.cwd + ' $ ' + line)
  const mark = s.fleet && runSnapshot(s)
  const before = s.git ? describe(s) : null
  const volume = machine(s),
    previous = { ...volume },
    oldCwd = t.cwd
  let r
  if (s.ssh && !s.ssh.sftp && t.name !== 'local' && /^(exit|logout)$/.test(line.trim())) {
    event(s, 'ssh', { kind: 'exit', name: t.name })
    s.ssh.switch = 'local'
    r = ok('Disconnected\n')
  } else
    r = t.patch
      ? choose(s, line.trim())
      : await shell(
          s,
          s.docker?.attach ? 'container-shell ' + line : s.ssh?.sftp ? 'sftp-session ' + line : line,
        )
  if (s.net) networkPanel(s)
  if (s.docker) dockerPanel(s)
  if (s.ssh) sshPanel(s)
  if (mark) logRun(s, mark, r)
  if (before) s.compare = { before, after: describe(s) }
  if (line === 'clear') t.screen = []
  print(s, 'out', r.stdout)
  print(s, 'error', r.stderr)
  const changes = [
    ...changed(previous.links || {}, volume.links || {}).map((p) =>
      volume.links?.[p] ? p + ' → ' + volume.links[p] : '− ' + p,
    ),
    ...changed(previous.owners || {}, volume.owners || {}).map(
      (p) => p + ' ' + (volume.owners?.[p] || ['user', 'user']).join(':'),
    ),
    ...changed(previous.files, volume.files).map(
      (k) => (!own(previous.files, k) ? '+ ' : !own(volume.files, k) ? '− ' : '~ ') + k,
    ),
    ...volume.dirs.filter((k) => !previous.dirs.includes(k)).map((k) => '+ ' + k + '/'),
    ...previous.dirs.filter((k) => !volume.dirs.includes(k)).map((k) => '− ' + k + '/'),
    ...changed(previous.modes, volume.modes)
      .filter((k) => own(volume.files, k) || volume.dirs.includes(k))
      .map(
        (k) =>
          '권한 ' +
          k +
          ' ' +
          (volume.modes[k] ?? (volume.dirs.includes(k) ? 0o755 : 0o644)).toString(8).padStart(3, '0'),
      ),
    ...(oldCwd !== t.cwd ? [oldCwd + ' → ' + t.cwd] : []),
  ]
  if (changes.length)
    print(s, 'info', changes.slice(0, 10).join(' · ') + (changes.length > 10 ? ' …' : ''))
  else if (!r.stdout && !r.stderr && !t.vim) print(s, 'info', 'exit ' + r.exitCode + ' · ' + t.cwd)
  return r
}

function describe(s) {
  const g = s.git,
    root = rootOf(g, tab(s).cwd),
    w = g.trees[root]
  if (!w) return '저장소 없음'
  const id = head(g, w),
    f = work(s, root)
  const format = (o) =>
    Object.entries(o)
      .map(([k, v]) => k + ' ' + v)
      .join(', ') || '—'
  return [
    'HEAD  ' + (w.branch || 'detached') + ' ' + (id || '첫 커밋 전'),
    '준비  ' + (changed(files(g, id), w.index).join(', ') || '—'),
    '미준비  ' + (changed(w.index, f).join(', ') || '—'),
    '브랜치  ' + format(g.refs),
    '추적  ' + format(g.tracking),
    '원격  ' + format(g.remote),
    '충돌  ' + (Object.keys(w.pending?.conflicts || {}).join(', ') || '—'),
  ].join('\n')
}
