import { lab, machine, tab } from './model.js'
import { check, ran } from './course.js'
import { exercise, abs, names, mode, stamp, short, oct, untouched } from './option-common.js'

// Derive every expected destination from the initial snapshot, independent of the shell copy code.
export function replica(pairs, { skip = [], verbose = false } = {}) {
  return (s, z) => {
    const h = machine(s),
      before = machine(z)
    const paths = pairs
      .flatMap(([from, to]) => {
        const root = abs(from)
        return names(before)
          .filter((p) => p === root || p.startsWith(root + '/'))
          .map((p) => [p, abs(to) + p.slice(root.length)])
      })
      .filter(([, q]) => !skip.includes(short(q)))
    const missing = [],
      wrong = [],
      times = [],
      owners = []
    for (const [p, q] of paths) {
      if (before.links?.[p] !== undefined) {
        if (before.links[p] !== h.links?.[q]) missing.push(short(q))
        continue
      }
      if (h.hard?.some((group) => group.includes(p) && group.includes(q)))
        missing.push(short(q) + ' (원본과 연결됨)')
      if (before.dirs.includes(p) ? !h.dirs.includes(q) : before.files[p] !== h.files[q])
        missing.push(short(q))
      if (
        (h.owners?.[q] || ['user', 'user']).join(':') !==
        (before.owners?.[p] || ['user', 'user']).join(':')
      )
        owners.push(short(q))
      if (mode(h, q) !== mode(before, p))
        wrong.push(short(q) + ' ' + oct(mode(h, q)) + ' / 목표 ' + oct(mode(before, p)))
      if (mode(h, q) === undefined || stamp(h, q) !== stamp(before, p)) times.push(short(q))
    }
    const rows = [
      check(
        '복사 경로와 내용',
        !missing.length,
        missing.join(', ') || paths.length + '개 항목 일치',
        '존재하는 대상 폴더 아래에 원본 이름이 한 번 더 들어갔는지 확인하세요.',
      ),
      check(
        '원본과 같은 권한',
        !wrong.length,
        wrong.join(', ') || '모드 일치',
        '-p가 없으면 새 사본의 모드는 umask의 영향을 받습니다. 기존 파일은 기존 모드를 유지합니다.',
      ),
      check(
        '원본 수정 시각 보존',
        !times.length,
        times.join(', ') || '수정 시각 일치',
        'stat -c "%Y %n"으로 비교해 보세요. 권한만 바꾸면 수정 시각은 복구되지 않습니다.',
      ),
      untouched(
        s,
        z,
        paths.map(([, q]) => q),
      ),
    ]
    if (before.owners || owners.length)
      rows.push(
        check(
          '소유자와 그룹 보존',
          !owners.length,
          owners.join(', ') || '모두 일치',
          'stat -c "%U:%G %n"으로 원본과 복사본의 소유자와 그룹을 확인하세요.',
        ),
      )
    if (verbose) {
      const logs = s.events
        .filter((e) => e.type === 'run' && e.name === 'cp' && !e.code)
        .map((e) => e.out)
        .join('')
      rows.push(
        check(
          '복사한 경로 출력',
          paths.every(([, q]) => logs.includes(q)),
          logs || '기록 없음',
          '실제로 복사된 항목을 출력하는 옵션을 추가하세요.',
        ),
      )
    }
    return rows
  }
}
function kit() {
  const s = lab(
    {
      'src/bin/run': 'start\n',
      'src/team.txt': 'working copy\n',
      'src/.env': 'test\n',
      'src/bin/help': 'help\n',
      outside: 'do not edit\n',
    },
    ['src/empty'],
    {
      src: 0o775,
      'src/bin': 0o750,
      'src/bin/run': 0o771,
      'src/team.txt': 0o664,
      'src/.env': 0o600,
      'src/empty': 0o700,
    },
  )
  machine(s).mtimes = {
    '/lab/src/team.txt': Date.UTC(2024, 6, 1),
    '/lab/src/bin': Date.UTC(2024, 11, 31),
    '/lab/src/bin/run': Date.UTC(2024, 9, 22),
  }
  return s
}
export function copying() {
  exercise(
    'T12-1',
    '파일 권한과 수정 시각 함께 복사',
    'cp -p · cp --preserve',
    () => lab({ 'team.txt': 'shared\n', notes: 'local\n' }, [], { 'team.txt': 0o664 }),
    'team.txt는 그룹 쓰기가 가능한 664이고 새 파일에 적용되는 umask는 022입니다. archive.txt는 아직 없습니다.',
    'team.txt를 archive.txt로 복사하세요. 내용과 모드, 수정 시각이 같아야 합니다. 원본과 notes를 보존하세요.',
    'cp의 -p는 원본 속성을 보존합니다. 이 과제에서는 원본과 사본의 권한과 수정 시각을 비교합니다.',
    'stat -c "%a %Y %n" team.txt archive.txt로 비교하세요. 옵션이 없으면 새 사본에서 그룹 쓰기가 빠집니다.',
    'cp -p team.txt archive.txt',
    'cp team.txt archive.txt',
    replica([['team.txt', 'archive.txt']]),
    '일반 복사로 새 파일을 만들면 664에서 umask 022가 가리는 쓰기 비트가 빠집니다. -p로 664와 원래 수정 시각을 모두 남겼습니다.',
    {
      alts: [['cp --preserve=mode,timestamps team.txt archive.txt']],
      bad: [['cp team.txt archive.txt', 'chmod 664 archive.txt']],
    },
  )
  exercise(
    'T12-1a',
    '이미 있는 대상의 속성도 교체',
    'cp -pv · cp --preserve=mode,timestamps',
    () =>
      lab({ 'gold/config': 'color=blue\n', 'live/config': 'color=red\n', 'live/local': 'mine\n' }, [], {
        'gold/config': 0o640,
        'live/config': 0o666,
      }),
    'live/config는 예전 내용과 666 권한을 갖고 있습니다. gold/config는 승인된 버전입니다.',
    'live/config의 내용·모드·수정 시각을 gold/config와 맞추세요. live/local과 원본은 그대로 두세요.',
    '기존 파일로 일반 복사하면 대상의 모드가 유지됩니다. -p는 원본 모드를 다시 적용하고 -v는 복사 경로를 표시합니다.',
    'live라는 디렉터리를 대상으로 지정해도 같은 이름의 config에 쓸 수 있습니다.',
    'cp -pv gold/config live/',
    'cp gold/config live/config',
    replica([['gold/config', 'live/config']]),
    '기존 대상도 원본의 640으로 교체됐습니다. -v는 결과를 확인하기 위한 옵션이라서 보존 여부에 영향을 주지 않습니다.',
  )
  exercise(
    'T12-1b',
    '충돌 없이 여러 파일 복사하고 경로 출력',
    'cp -pnv · cp -n -p -v',
    () =>
      lab(
        {
          'in/a.csv': 'new\n',
          'in/b.csv': 'b\n',
          'in/c.csv': 'c\n',
          'out/a.csv': 'approved\n',
          'out/info': 'ok\n',
        },
        [],
        { 'out/a.csv': 0o600, 'in/b.csv': 0o664, 'in/c.csv': 0o640 },
      ),
    'in에서 수신한 세 CSV 중 out/a.csv는 이미 승인된 다른 버전입니다.',
    'cp로 out에 없는 CSV만 추가하고 실제 복사된 경로를 출력하세요. 사본의 모드·수정 시각과 기존 out 파일들을 보존하세요.',
    '여러 원본을 복사할 때 마지막 인자는 대상 폴더입니다. -n은 같은 이름의 파일을 건너뛰고 -v는 복사된 경로를 보여 줍니다.',
    '와일드카드에 a.csv도 포함됩니다. 기존 파일을 바꾸지 않는 조건과 속성 보존을 동시에 만족해야 합니다.',
    'cp -pnv in/*.csv out/',
    'cp -pv in/*.csv out/',
    replica(
      [
        ['in/b.csv', 'out/b.csv'],
        ['in/c.csv', 'out/c.csv'],
      ],
      { verbose: true },
    ),
    'a.csv는 기존 승인본이 남고 b.csv와 c.csv만 출력됐습니다. -n은 덮어쓰기를 막고 -p는 새 사본의 속성을 보존합니다.',
    { bad: [['cp -pn in/*.csv out/']] },
  )
  exercise(
    'T12-2',
    '하위 폴더까지 권한을 보존해 백업',
    'cp -pr · cp -rp · cp -R -p · cp -a',
    kit,
    'src에는 실행 파일, 공동 편집 문서, 숨긴 설정과 빈 폴더가 섞여 있습니다. backup은 없습니다.',
    'src 트리를 backup으로 복사하세요. 모든 폴더와 파일의 상대 경로, 내용, 권한과 수정 시각이 같아야 합니다. src와 outside는 유지하세요.',
    'cp의 -r 또는 -R은 폴더 아래까지 복사합니다. -p를 결합하면 하위 항목과 폴더 자체의 권한과 수정 시각도 보존합니다.',
    'ls -laR backup으로 숨김·빈 경로를, stat -c "%a %Y %n" src backup으로 루트 속성을 확인하세요. src/*는 숨긴 항목을 빠뜨립니다.',
    'cp -pr src backup',
    'cp -r src backup',
    replica([['src', 'backup']]),
    '재귀 복사와 속성 보존을 함께 지정했습니다. 예를 들어 src의 775와 team.txt의 664가 새 폴더에서도 유지됩니다. -rp나 -R -p도 같은 결과입니다.',
    {
      alts: ['-rp', '-R -p', '-a', '--recursive --preserve=mode,timestamps'].map((f) => [
        'cp ' + f + ' src backup',
      ]),
      bad: [
        ['cp -p src backup'],
        ['cp -pr src backup', 'rm backup/.env'],
        ['cp -pr src backup', 'rmdir backup/empty'],
        ['cp -pr src backup', 'chmod 777 src'],
        ['cp -pr src backup', 'chmod 755 backup/bin'],
      ],
    },
  )
  exercise(
    'T12-2a',
    '기존 폴더 안에 원본 트리 병합',
    'cp -a 원본/. · cp -prT',
    () =>
      lab(
        {
          'bundle/.label': 'green\n',
          'bundle/conf/app': 'v3\n',
          'active/notes': 'local\n',
          'active/conf/app': 'old\n',
        },
        ['bundle/log'],
        { bundle: 0o750, 'bundle/conf': 0o775, 'bundle/conf/app': 0o660, 'bundle/log': 0o700 },
      ),
    'active는 이미 존재하며 로컬 notes와 옛 conf/app을 갖고 있습니다. bundle 안에 숨긴 파일과 빈 log가 있습니다.',
    'bundle의 내용과 디렉터리 속성을 active에 반영하세요. active/conf/app을 교체하고 active/notes는 유지하세요. active/bundle이 생기면 안 됩니다.',
    '원본/. 은 원본 안의 항목을 현재 대상에 합칩니다. -a는 이 가상 환경에서 재귀와 속성 보존을 함께 수행합니다.',
    '숨김 항목과 폴더 자체의 모드도 비교합니다. 기존 대상에 폴더 이름만 넘기면 한 단계 더 중첩됩니다.',
    'cp -a bundle/. active/',
    'cp -a bundle active/',
    replica([['bundle', 'active']]),
    '기존 active에 bundle의 트리를 바로 겹쳐 쓰고 원본에 없는 notes는 그대로 남겼습니다. -T로 대상을 직접 지정해도 됩니다.',
    { alts: [['cp -prT bundle active']] },
  )
  exercise(
    'T12-2b',
    '기존 설정을 덮지 않고 누락 트리 복구',
    'cp -prn · cp -an',
    () =>
      lab(
        {
          'seed/conf/db': 'defaults\n',
          'seed/conf/queue': 'pending\n',
          'seed/.version': '4\n',
          'site/conf/db': 'custom\n',
          'site/local': 'mine\n',
        },
        ['seed/spool'],
        {
          seed: 0o775,
          'seed/conf': 0o750,
          'seed/conf/queue': 0o660,
          'site/conf/db': 0o600,
          'seed/spool': 0o700,
        },
      ),
    'site에 개별 편집한 conf/db와 local이 있습니다. seed에 같은 이름의 초기 설정과 누락된 경로가 있습니다.',
    'seed의 폴더 모드와 수정 시각을 site에 적용하고 누락 항목을 속성까지 복원하세요. 기존 파일은 동명 파일까지 내용과 속성을 유지하세요.',
    '재귀 복사에서 -n은 이미 있는 파일을 건너뜁니다. 기존 디렉터리 안으로는 계속 내려갑니다.',
    'site/conf/db는 교체하지 말고 site/conf/queue와 숨긴 버전 파일은 추가해야 합니다.',
    'cp -prn seed/. site/',
    'cp -pr seed/. site/',
    replica([['seed', 'site']], { skip: ['site/conf/db'] }),
    '기존 설정의 600과 내용은 남았고 누락된 경로만 채워졌습니다. 폴더를 합치면서 파일 충돌과 속성 복원을 따로 처리한 결과입니다.',
    { alts: [['cp -an seed/. site/']] },
  )
  exercise(
    'T12-3',
    '중간 폴더를 만들고 최종 권한 지정',
    'mkdir -p -m · mkdir -pm',
    () => lab({ readme: 'retain\n' }),
    'build도 build/private도 없습니다. 현재 umask는 022입니다.',
    'build/private를 만드세요. build는 기본 755이고 private만 750이어야 합니다.',
    'mkdir -p는 중간 경로도 만들며 -m은 요청한 마지막 디렉터리의 모드를 정합니다.',
    'ls -ld build build/private로 두 폴더 자체를 각각 점검하세요.',
    'mkdir -p -m 750 build/private',
    'mkdir -p build/private',
    (s, z) => {
      const h = machine(s)
      return [
        ...['build', 'build/private'].map((n, i) =>
          check(
            n + ' 폴더 모드',
            h.dirs.includes(abs(n)) && mode(h, abs(n)) === [0o755, 0o750][i],
            oct(mode(h, abs(n))),
            '부모와 마지막 폴더에 필요한 권한이 다릅니다.',
          ),
        ),
        untouched(s, z, ['build', 'build/private']),
      ]
    },
    '중간 폴더는 기본 마스크로 생성되고 마지막 폴더만 지정한 750으로 제한됐습니다.',
    { alts: [['mkdir -p build/private', 'chmod 750 build/private']] },
  )
  exercise(
    'T12-3a',
    '동명 파일은 남겨 두고 이동 내역 출력',
    'mv -nv · mv -n -v',
    () =>
      lab({ 'in/a': 'revision\n', 'in/b': 'fresh\n', 'done/a': 'approved\n', 'done/notes': 'retain\n' }),
    '정리할 두 파일 중 done/a에 이미 승인본이 있습니다. 충돌하는 원본은 다음 검토를 위해 남겨야 합니다.',
    'mv로 충돌하지 않는 파일만 done에 이동하고 이동 경로를 출력하세요. in/a와 done/a는 각각 보존하세요.',
    'mv도 -n으로 덮어쓰기를 막고 -v로 이동한 경로를 출력할 수 있습니다.',
    '복사와 달리 이동이 끝나면 in/b가 남아 있지 않아야 합니다.',
    'mv -nv in/* done/',
    'mv -v in/* done/',
    (s, z) => {
      const h = machine(s)
      return [
        check(
          'b 이동 및 경로 출력',
          h.files[abs('in/b')] === undefined &&
            h.files[abs('done/b')] === machine(z).files[abs('in/b')] &&
            ran(s, 'mv', (e) => e.out.includes('b') && e.out.includes('done')),
          s.events
            .filter((e) => e.name === 'mv')
            .map((e) => e.out)
            .join('') || '이동 기록 없음',
          '-v로 실제 이동한 경로를 출력하세요.',
        ),
        untouched(s, z, ['in/b', 'done/b']),
      ]
    },
    '동명 승인본과 대기 원본이 유지되고 b만 이동했습니다. 여러 경로를 한 번에 정리할 때 -n과 -v로 확인할 수 있습니다.',
  )
  exercise(
    'T12-3b',
    '이후의 파일·폴더 생성 정책 설정',
    'umask 027 · mkdir -p · touch',
    () => lab({ 'old.txt': 'public\n' }),
    'old.txt는 기존 공개 파일입니다. 이후 생성할 파일은 그룹 읽기, 폴더는 그룹 읽기와 경로 통과만 허용할 예정입니다.',
    '현재 셸의 기본 생성 마스크를 027로 유지하세요. audit/log 폴더와 그 안의 빈 파일 today를 만드세요. 두 폴더는 750, 파일은 640이어야 합니다.',
    'umask는 새 항목에서 제외할 비트를 지정합니다. 기본 파일은 666, 폴더는 777에서 해당 비트를 뺍니다.',
    '이미 만든 파일의 권한을 고쳐도 이후 생성 정책은 바뀌지 않습니다. 인수 없는 umask로 확인할 수 있습니다.',
    'umask 027 && mkdir -p audit/log && touch audit/log/today',
    'mkdir -p audit/log && touch audit/log/today && umask 027',
    (s, z) => {
      const h = machine(s),
        ns = ['audit', 'audit/log', 'audit/log/today'],
        mask = tab(s).mask ?? 0o022
      return [
        check(
          '현재 생성 마스크',
          mask === 0o027,
          oct(mask),
          '이후에도 적용되도록 현재 셸에서 설정하세요.',
        ),
        check(
          '두 디렉터리와 빈 파일',
          ns.every(
            (n, i) =>
              mode(h, abs(n)) === (i === 2 ? 0o640 : 0o750) &&
              (i === 2 ? h.files[abs(n)] === '' : h.dirs.includes(abs(n))),
          ),
          ns.map((n) => n + ' ' + oct(mode(h, abs(n)))).join(', '),
          '생성 시점의 마스크를 확인하세요.',
        ),
        untouched(s, z, ns),
      ]
    },
    '027로 그룹 쓰기와 기타 접근을 차단했습니다. 파일에는 기본 실행 비트가 없어서 640이 되고 폴더는 750이 됩니다.',
  )
}
