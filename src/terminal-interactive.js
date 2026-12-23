import { unit, check, guard, keysIn, observed, ran } from './course.js'
import { tab, lab, host, session, same } from './model.js'
export function editing() {
  const one = 'color=red\n',
    green = 'color=green\n',
    tail = '# keep\n'
  function edit(id, from, to, goal, focus, good, bad, why) {
    const search = id[0] === '2',
      discard = id === '2b'
    const solution = ['vim app.conf', keysIn(good)]
    unit(
      'T04-' + id,
      () => lab({ 'app.conf': from }),
      'app.conf\n' + from,
      goal + ' 편집은 Vim에서 하고 종료하세요.',
      '일반 모드와 입력 모드를 구분하세요. 디스크에는 저장 시점의 내용만 남습니다.',
      focus,
      solution,
      ['vim app.conf', keysIn(bad)],
      (s) => {
        const body = s.hosts.local.files['/lab/app.conf']
        const vim = (type, fn = () => true) =>
          observed(s, type, (e) => e.file === '/lab/app.conf' && fn(e))
        return [
          check('저장된 내용', body === to, body, focus),
          check(
            'Vim 편집·저장·종료',
            vim('save', (e) => e.body === to) &&
              vim('close') &&
              !tab(s).vim &&
              (vim('insert') || vim('delete')),
            tab(s).vim?.mode || '셸',
            ':wq로 저장하고 종료하세요.',
          ),
          ...(search
            ? [
                check(
                  '검색 수행',
                  vim('search'),
                  s.events
                    .filter((e) => e.type === 'search')
                    .map((e) => e.row + 1)
                    .join('행 '),
                  '/검색어 다음 Enter로 찾으세요.',
                ),
                check(
                  discard ? '저장 후 여러 줄 변경 폐기' : '잘못된 편집 취소',
                  discard
                    ? vim('close', (e) => e.discard) &&
                        new Set(
                          s.events
                            .slice(s.events.findLastIndex((e) => e.type === 'save') + 1)
                            .filter((e) => ['insert', 'delete'].includes(e.type))
                            .map((e) => e.row),
                        ).size >= 2
                    : vim('undo'),
                  s.events
                    .slice(-8)
                    .map((e) => e.type)
                    .join(' → '),
                  discard
                    ? '저장 후 두 줄을 잘못 바꾼 상황을 만들고 :q!로 나가세요.'
                    : '일반 모드의 u로 직전 실수만 되돌리세요.',
                ),
              ]
            : []),
          guard(
            '주석과 다른 항목 유지',
            body
              ?.split('\n')
              .filter((x) => x.startsWith('#'))
              .join('\n') ===
              to
                .split('\n')
                .filter((x) => x.startsWith('#'))
                .join('\n') && Object.keys(s.hosts.local.files).length === 1,
            body
              ?.split('\n')
              .filter((x) => x.includes('#'))
              .join(' ') || '다른 파일 없음',
          ),
        ]
      },
      why,
      {
        guide:
          'vim app.conf로 엽니다. 방향키로 이동하고 cc로 한 줄 교체, i로 입력, Esc로 일반 모드, dd로 한 줄 삭제, :wq와 Enter로 저장 후 종료합니다.' +
          (search
            ? ' /문구와 Enter로 검색, n은 다음 일치, x는 문자 삭제, u는 취소, :w는 저장, :q!는 저장하지 않고 종료입니다.'
            : ''),
      },
    )
  }
  edit(
    '1',
    one,
    green,
    'color를 green으로 바꾸세요.',
    'cc를 누르면 줄을 비우고 입력 모드가 됩니다.',
    'cccolor=green<Esc>:wq<CR>',
    'cccolor=green<Esc>:q!<CR>',
    '입력 모드에서 고친 줄을 :wq로 파일에 기록하고 셸로 돌아왔습니다.',
  )
  edit(
    '1a',
    'port=80 # public\n',
    'port=90 # public\n',
    '포트만 90으로 바꾸고 줄 끝 주석을 유지하세요.',
    '설정값 오른쪽 주석도 파일의 일부입니다.',
    'ccport=90 # public<Esc>:wq<CR>',
    'ccport=90<Esc>:wq<CR>',
    '포트가 바뀌어도 줄 끝의 설명은 그대로 남았습니다.',
  )
  edit(
    '1b',
    '[dev]\n' + one + '[prod]\n' + one,
    '[dev]\n' + one + '[prod]\n' + green,
    'prod 구역의 color만 green으로 변경하세요.',
    '같은 키가 dev에도 있습니다.',
    'Gcccolor=green<Esc>:wq<CR>',
    'jcccolor=green<Esc>:wq<CR>',
    '구역을 먼저 구별해 같은 이름의 개발 설정을 보호했습니다.',
  )
  edit(
    '2',
    tail + one + 'mode=ok\n',
    tail + green + 'mode=ok\n',
    'color를 검색해 green으로 바꾸세요. 다음 줄에서 문자 하나를 잘못 지운 뒤 취소하는 상황도 연습하세요.',
    '정상 수정과 잘못된 삭제를 분리해 취소합니다.',
    '/color<CR>cccolor=green<Esc>jxu:wq<CR>',
    '/color<CR>cccolor=green<Esc>jx:wq<CR>',
    'u가 직전 삭제만 되돌려 먼저 바꾼 설정이 남았습니다.',
  )
  edit(
    '2a',
    '# color=red\n' + one + tail,
    '# color=red\n' + green + tail,
    'color를 검색해 주석 다음 활성 항목만 green으로 변경하고 마지막 문자 삭제 실수만 취소하세요.',
    'n으로 주석 다음의 일치 항목을 찾습니다.',
    '/color<CR>ncccolor=green<Esc>xu:wq<CR>',
    '/color<CR>cccolor=green<Esc>xu:wq<CR>',
    '첫 검색 결과를 건너뛰고 활성 줄만 바꾼 뒤 잘못 지운 문자를 되살렸습니다.',
  )
  edit(
    '2b',
    tail + one + 'a=1\nb=2\n',
    tail + green + 'a=1\nb=2\n',
    'color를 검색해 green으로 수정한 결과만 저장하세요. 이후 a와 b 줄을 각각 잘못 편집한 뒤 두 실수를 저장하지 않고 끝내세요.',
    '마지막으로 저장한 시점이 복구 기준입니다.',
    '/color<CR>cccolor=green<Esc>:w<CR>jxjx:q!<CR>',
    '/color<CR>cccolor=green<Esc>jxjx:q!<CR>',
    '중간 저장 이후 버퍼만 폐기했으므로 첫 수정은 디스크에 남았습니다.',
  )
  edit(
    '3',
    one + tail + one + 'x=1\n',
    one + tail + 'x=1\n',
    '둘째 color 선언만 제거하고 첫 선언과 나머지 줄 순서를 보존하세요.',
    '주석 아래의 중복 줄을 선택합니다.',
    'jjdd:wq<CR>',
    'jdd:wq<CR>',
    '줄 삭제로 중복만 제거해 주석과 다른 항목이 남았습니다.',
  )
  edit(
    '3a',
    '# color=red\n' + one + green,
    '# color=red\n' + green,
    'color=green 한 개와 주석 예시만 유지하세요.',
    '활성 red와 주석 예시는 구분해야 합니다.',
    'jdd:wq<CR>',
    'Gdd:wq<CR>',
    '중복 값 중 필요한 값과 주석 예시를 구분했습니다.',
  )
  edit(
    '3b',
    '[a]\n' + one + tail + green + '[b]\n' + green + one,
    '[a]\n' + tail + green + '[b]\n' + one,
    '각 구역에서 마지막 color만 유지하고 구역과 주석 순서를 보존하세요.',
    '구역마다 최종 설정이 다릅니다.',
    'jddGkdd:wq<CR>',
    'jddGdd:wq<CR>',
    '파일 전체의 마지막 선언이 아니라 구역별 마지막 선언을 남겼습니다.',
  )
}
export const switchTo = (index) => ({ type: 'tab', index })
export const connect = (key) => ({ type: 'connect', key })
export const profile = (key, name, port = 22) => ({ type: 'profile', key, name, port })
export const log = (key = '', append = false) => ({ type: 'log', key, append })
export function network(names, active = 0) {
  const s = lab()
  s.hosts = {}
  s.tabs = []
  s.active = active
  s.sessions = true
  for (const n of names) {
    s.hosts[n] = host({ welcome: n + ' ready\n' }, ['work', 'data'])
    s.profiles[n] = { name: n, port: 22 }
    s.tabs.push(session(n, '/lab', n))
  }
  return s
}
const intro =
  '세션 관리자에서 이름, 연습 호스트, 포트를 저장한 뒤 프로필로 연결합니다. 탭의 연결·로그는 각각 독립적입니다. 실제 SSH 인증이나 외부 연결은 없습니다.'
export function sessions() {
  for (const v of ['', 'a', 'b']) {
    const a = v === 'a',
      b = v === 'b',
      port = a ? 2222 : 22
    unit(
      'T05-1' + v,
      () => {
        const s = network(['A', 'B'])
        s.hosts.B.port = port
        s.tabs = s.tabs.slice(0, 1)
        s.profiles = b
          ? { desk: { name: 'A', port: 22 }, ops: { name: 'A', port: 22 } }
          : { desk: { name: 'A', port: 22 } }
        return s
      },
      b
        ? 'ops가 잘못된 A를 가리킵니다. desk로 A에 연결 중입니다.'
        : 'desk로 A에 연결 중입니다. B는 ' + port + '번 포트에서 대기합니다.',
      'ops 프로필을 B:' +
        port +
        '로 ' +
        (b ? '고치고 다시 열어 hostname으로 실제 대상을 확인하세요.' : '저장하고 연결하세요.') +
        ' desk는 유지하세요.',
      intro,
      a
        ? '기본값 22로는 연결할 수 없습니다.'
        : b
          ? '프로필 저장만으로 기존 연결 대상은 바뀌지 않습니다.'
          : '저장 후 프로필로 새 탭을 열어야 합니다.',
      [profile('ops', 'B', port), connect('ops'), ...(b ? ['hostname'] : [])],
      b
        ? [connect('ops'), 'hostname', profile('ops', 'B')]
        : [profile('ops', a ? 'B' : 'A'), ...(a ? [] : [connect('ops')])],
      (s, z) => [
        check(
          'ops 대상과 포트',
          same(s.profiles.ops, { name: 'B', port }),
          JSON.stringify(s.profiles.ops),
          'ops 이름으로 저장하세요.',
        ),
        check(
          'ops에서 B 접속',
          s.tabs.some((t) => t.profile === 'ops' && t.name === 'B' && t.online),
          s.tabs.map((t) => t.name).join(', '),
          '저장한 프로필을 다시 열어 보세요.',
        ),
        ...(b
          ? [
              check(
                '연결 대상 조회',
                ran(
                  s,
                  'hostname',
                  (e) => e.host === 'B' && e.out.trim() === 'B' && s.tabs[e.tab].profile === 'ops',
                ),
                s.events.find((e) => e.name === 'hostname')?.out,
                '새 탭에서 hostname을 실행하세요.',
              ),
            ]
          : []),
        guard(
          'desk 설정 유지',
          same(s.profiles.desk, z.profiles.desk) && s.tabs[0].online,
          JSON.stringify(s.profiles.desk),
        ),
      ],
      a
        ? '연결 프로필에 바른 포트를 저장하면 기본 포트와 다른 대상도 열립니다.'
        : b
          ? '저장한 설정으로 새 연결을 만들고 그 안에서 조회한 이름으로 대상을 검증했습니다.'
          : '프로필이 대상과 포트를 보관하고 연결이 독립된 작업 공간을 엽니다.',
      { guide: intro },
    )
  }
  for (const v of ['', 'a', 'b']) {
    const a = v === 'a',
      b = v === 'b'
    unit(
      'T05-2' + v,
      () => {
        const s = network(['A', 'B'])
        if (b) {
          s.tabs[0].cwd = '/lab/work'
          s.tabs[1].online = false
        } else s.tabs = []
        if (!s.tabs.length) {
          s.tabs = [session('A', '/lab', 'A')]
          s.tabs[0].online = false
        }
        return s
      },
      b
        ? 'A는 /lab/work, B는 연결이 끊겼습니다.'
        : 'A 탭은 연결 해제 상태입니다. A와 B 프로필이 준비돼 있습니다.',
      b
        ? '기존 B 탭만 다시 연결해 /lab/data로 복귀하세요. A의 연결과 위치를 보존하세요.'
        : a
          ? 'A 세션 두 개를 열고 하나는 /lab/work, 다른 하나는 /lab/data에서 각각 현재 위치를 확인하세요.'
          : 'A와 B를 각각 탭으로 연결해 두 탭의 현재 위치를 출력하세요.',
      intro,
      b
        ? '새 탭 추가와 기존 탭 재연결은 다릅니다.'
        : a
          ? '호스트가 같아도 현재 위치는 연결별로 다릅니다.'
          : '두 탭에서 각각 pwd를 실행합니다.',
      b
        ? [switchTo(1), { type: 'reconnect' }, 'cd data']
        : a
          ? [{ type: 'reconnect' }, 'cd work', 'pwd', connect('A'), 'cd data', 'pwd']
          : [{ type: 'reconnect' }, 'pwd', connect('B'), 'pwd'],
      b
        ? [connect('B'), 'cd data']
        : a
          ? [{ type: 'reconnect' }, 'cd work', 'pwd', 'cd ../data', 'pwd']
          : [{ type: 'reconnect' }, 'pwd', connect('B')],
      (s, z) => {
        const live = s.tabs.filter((t) => t.online)
        const visible = (name, p) =>
          s.tabs.some(
            (t, i) =>
              t.online &&
              t.name === name &&
              (!p || t.cwd === p) &&
              ran(s, 'pwd', (e) => e.tab === i && e.out.trim() === t.cwd),
          )
        return [
          check(
            '두 연결과 위치',
            b
              ? s.tabs[1].online &&
                  s.tabs[1].cwd === '/lab/data' &&
                  observed(s, 'reconnect', (e) => e.tab === 1)
              : visible('A', a ? '/lab/work' : null) && visible(a ? 'A' : 'B', a ? '/lab/data' : null),
            live.map((t) => t.name + ' ' + t.cwd).join(' · '),
            '각 탭의 연결과 위치 확인 여부를 점검하세요.',
          ),
          guard(
            b ? '기존 A와 두 탭 유지' : '호스트 파일 유지',
            b ? s.tabs.length === 2 && same(s.tabs[0], z.tabs[0]) : same(s.hosts, z.hosts),
            s.tabs.length + '개 탭',
          ),
        ]
      },
      b
        ? '연결이 끊긴 탭만 다시 열어 정상 세션을 그대로 두었습니다.'
        : a
          ? '한 호스트의 파일은 공유해도 각 세션의 현재 위치는 따로 유지됩니다.'
          : '탭마다 명령을 실행해 두 세션의 위치를 독립적으로 확인했습니다.',
      { guide: intro },
    )
  }
  for (const v of ['', 'a', 'b']) {
    const a = v === 'a',
      b = v === 'b'
    const run = (i, name, what, append = false) => [
      switchTo(i),
      log(name, append),
      'echo ' + what + ' > check',
      'cat check',
      log(),
    ]
    unit(
      'T05-3' + v,
      () => {
        const s = network(['A', 'B'])
        if (a) s.logs['B.log'] = { body: 'previous run\n', sources: [] }
        return s
      },
      'A와 B에 /lab이 있습니다. ' +
        (a ? 'B.log에 previous run이 기록돼 있습니다.' : '로그 기록은 꺼져 있습니다.'),
      (b
        ? 'A에서 check에 disk, B에서 check에 cpu를 한 줄씩 기록하고 각 파일을 읽은 실행 기록을 A.log와 B.log로 분리하세요.'
        : 'B에서만 check에 ok 한 줄을 기록하고 읽은 실행 내역을 B.log에 남기세요. A는 변경하지 마세요.') +
        (a ? ' 기존 기록은 유지하세요.' : ''),
      intro,
      b
        ? '호스트마다 다른 로그 이름과 점검 내용이 필요합니다.'
        : a
          ? '이어쓰기를 선택하지 않으면 과거 기록이 사라집니다.'
          : '현재 탭과 로그 이름을 함께 확인하세요.',
      [...(b ? run(0, 'A.log', 'disk') : []), ...run(1, 'B.log', b ? 'cpu' : 'ok', a)],
      b ? [...run(0, 'B.log', 'disk'), ...run(1, 'B.log', 'cpu', true)] : run(a ? 1 : 0, 'B.log', 'ok'),
      (s, z) => [
        ...(b ? ['A', 'B'] : ['B']).flatMap((n) => {
          const target = (b ? (n === 'A' ? 'disk' : 'cpu') : 'ok') + '\n',
            file = s.hosts[n].files['/lab/check'],
            l = s.logs[n + '.log']
          return [
            check(n + ' check 파일', file === target, file, '작업한 호스트를 확인하세요.'),
            check(
              n + ' 실행 기록',
              l?.sources.some((x) => x.kind === 'out' && x.text === target) &&
                l.sources.every((x) => x.host === n) &&
                observed(
                  s,
                  'run',
                  (e) =>
                    e.host === n &&
                    e.log === n + '.log' &&
                    e.out === target &&
                    !e.code &&
                    e.args.some((k) => k === 'check' || k === '/lab/check' || k === './check'),
                ),
              l?.body,
              '로그를 켠 탭에서 check를 읽으세요.',
            ),
          ]
        }),
        guard(
          b ? '두 호스트 원본 보존' : 'A 호스트 원상태',
          b
            ? ['A', 'B'].every(
                (n) => s.hosts[n].files['/lab/welcome'] === z.hosts[n].files['/lab/welcome'],
              )
            : same(s.hosts.A, z.hosts.A),
          same(s.hosts.A, z.hosts.A) ? 'A 유지' : 'A 파일 변경',
          'A에서 변경한 파일을 확인하세요.',
        ),
        ...(a
          ? [
              guard(
                '기존 B.log 유지',
                s.logs['B.log']?.body.startsWith('previous run\n'),
                s.logs['B.log']?.body,
              ),
            ]
          : []),
      ],
      b
        ? '호스트별 출력이 자신에게 지정된 로그에만 남았습니다.'
        : a
          ? '이어쓰기 모드가 과거 기록과 새 점검 근거를 함께 보존했습니다.'
          : '탭의 대상과 파일, 해당 세션의 출력 기록이 일치합니다.',
      {
        guide:
          '로그 이름을 입력하고 기록 시작을 누릅니다. 명령 실행 뒤 기록 중지로 마칩니다. echo 값 > 파일로 한 줄을 씁니다.',
      },
    )
  }
}
