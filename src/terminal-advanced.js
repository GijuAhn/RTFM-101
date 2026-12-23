import { check, guard, observed, ran } from './course.js'
import { lab, machine, path, same } from './model.js'
import { variants } from './git-middle.js'
import { network, switchTo, log } from './terminal-interactive.js'
import { makeScript, scriptGuide, trial } from './automation.js'
import { read } from './terminal-start.js'
const interrupt = { type: 'interrupt' },
  tick = { type: 'tick' }
const view = (s, name, file) => s.hosts[name].files['/lab/' + file]
const sensor = (s, n, k) =>
  observed(
    s,
    'run',
    (e) => e.host === n && !e.code && e.out && e.args.some((x) => path(e.cwd, x) === '/lab/' + k),
  )
export function advancedTerminal() {
  variants('T08-1', (a, b) => {
    const p = a ? 'check' : b ? 'vault' : 'note',
      from = a ? 0o654 : b ? 0o600 : 0o240,
      to = from + (a || b ? 0o100 : 0o400)
    return {
      start: () =>
        lab(a ? { check: 'echo ready\n' } : b ? { 'vault/note': 'inside\n' } : { note: 'data\n' }, [], {
          [p]: from,
        }),
      setup: a
        ? 'check 실행이 거부됩니다. 그룹과 기타 권한은 이미 맞습니다.'
        : b
          ? 'vault/note는 읽기 가능하지만 접근이 거부됩니다.'
          : 'note에 소유자 읽기 권한이 빠졌습니다.',
      goal:
        '실제 모드를 조회하고 ' +
        (a
          ? '소유자의 실행 권한만 복원한 뒤 check를 실행하세요.'
          : b
            ? '상위 폴더의 소유자 탐색 권한만 복원하고 vault/note를 읽으세요.'
            : '소유자 읽기 권한만 추가한 뒤 note를 읽으세요.'),
      guide:
        'stat 경로 또는 ls -ld 경로로 권한을 확인합니다. chmod u+r, u+x는 소유자 비트만 추가합니다. ./파일로 실행합니다.',
      focus: b
        ? '파일 접근에는 디렉터리의 실행 비트도 필요합니다.'
        : a
          ? '일괄 +x는 다른 사용자의 비트도 바꿉니다.'
          : '기존 그룹 읽기 비트를 유지하세요.',
      sol: [
        'stat ' + p,
        'chmod u+' + (a || b ? 'x' : 'r') + ' ' + p,
        a ? './check' : b ? 'cat vault/note' : 'cat note',
      ],
      bad: [
        'stat ' + p,
        'chmod 777 ' + (b ? 'vault/note' : p),
        a ? './check' : b ? 'cat vault/note' : 'cat note',
      ],
      judge: (s, z) => {
        const h = machine(s),
          k = '/lab/' + p,
          m = h.modes[k] ?? (b ? 0o755 : 0o644)
        return [
          check(
            '권한 근거 확인',
            observed(
              s,
              'run',
              (e) =>
                !e.code &&
                ((e.name === 'stat' && e.args.some((x) => path(e.cwd, x) === k)) ||
                  (e.name === 'ls' && e.out.includes(p) && /^[d-][rwx-]{9}/m.test(e.out))),
            ),
            p,
            '해당 경로의 모드를 조회하세요.',
          ),
          check(
            '최소 비트와 접근 검증',
            m === to &&
              (a
                ? observed(s, 'exec', (e) => e.file === '/lab/check' && e.code === 0)
                : read(s, b ? '/lab/vault/note' : '/lab/note')),
            m.toString(8),
            '필요한 비트만 더하고 실제 접근을 시험하세요.',
          ),
          guard(
            '다른 비트와 내용 보존',
            same(h.files, machine(z).files) &&
              Object.keys(h.modes).every((x) => x === k) &&
              (m & from) === from,
            JSON.stringify(h.modes),
          ),
        ]
      },
      why: a
        ? 'u+x만 추가해 소유자 실행을 복원하고 그룹과 기타 사용자의 모드를 유지했습니다.'
        : b
          ? '상위 폴더의 탐색 권한을 복구하니 파일 권한을 바꾸지 않아도 읽을 수 있습니다.'
          : '읽기 비트만 복원해 기존 접근 범위를 그대로 두었습니다.',
    }
  })
  variants('T08-2', (a, b) => ({
    start: () => {
      const s = b ? network(['A', 'B']) : lab(a ? { 'app.log': 'steady\n' } : {})
      for (const t of s.tabs) {
        t.job = { name: 'watch', n: 1, log: a }
        t.screen.push({ kind: 'out', text: a ? 'watch · steady' : 'watch · 1' })
      }
      return s
    },
    setup: b
      ? 'A와 B 양쪽에서 watch가 동작 중입니다. B만 비정상입니다.'
      : a
        ? 'watch가 app.log를 계속 표시합니다.'
        : 'watch가 종료되지 않아 입력을 기다릴 수 없습니다.',
    goal: b
      ? 'B만 중단하고 프롬프트를 확인하세요. 중단 후 A가 계속 진행하는지 확인하세요.'
      : a
        ? '실행만 중단하고 원본 app.log를 읽어 그대로인지 확인하세요.'
        : '실행을 중단하고 pwd로 정상 프롬프트를 확인하세요.',
    guide: 'Ctrl+C는 현재 탭의 실행만 중단합니다. 진행 확인은 다음 출력을 관찰합니다.',
    focus: b
      ? '이름이 같아도 탭은 서로 다른 실행입니다.'
      : a
        ? '원본을 비우지 말고 읽어 확인하세요.'
        : '작업 중단 뒤 명령이 실제로 실행돼야 합니다.',
    sol: b ? [switchTo(1), interrupt, 'pwd', switchTo(0), tick] : [interrupt, a ? 'cat app.log' : 'pwd'],
    bad: b ? [interrupt, 'pwd'] : a ? [interrupt, 'echo > app.log', 'cat app.log'] : [tick],
    judge: (s, z) => [
      check(
        '지정 실행만 중단',
        !s.tabs[b ? 1 : 0].job && observed(s, 'interrupt', (e) => e.tab === (b ? 1 : 0)),
        s.events.filter((e) => e.type === 'interrupt').map((e) => e.host),
        '문제가 있는 탭에서 실행을 중단하세요.',
      ),
      check(
        '입력 복구',
        a ? read(s, '/lab/app.log') : ran(s, 'pwd', (e) => e.tab === (b ? 1 : 0)),
        s.events.find((e) => e.type === 'run')?.out,
        '중단한 탭에서 다시 명령을 실행하세요.',
      ),
      guard(
        b ? 'A의 진행 확인' : '파일 유지',
        same(s.hosts, z.hosts) &&
          (!b ||
            (!!s.tabs[0].job &&
              s.events.findLastIndex((e) => e.type === 'tick' && e.host === 'A') >
                s.events.findIndex((e) => e.type === 'interrupt' && e.host === 'B'))),
        b ? s.tabs[0].job?.n : '원본과 대조',
      ),
    ],
    why: b
      ? '탭마다 별도 실행 상태를 두므로 B 중단 뒤에도 A의 출력 번호가 증가합니다.'
      : a
        ? '로그를 출력하던 실행만 종료해 원본은 남았습니다.'
        : '인터럽트 후 명령을 새로 실행해 제어권이 돌아왔음을 확인했습니다.',
  }))
  variants('T08-3', (a, b) => {
    const order = b ? ['C', 'A', 'D', 'B'] : ['A', 'B', 'C']
    return {
      start: () => {
        const f = { 'out/A': 'A DONE\n' },
          done = { A: 1 }
        for (const k of order) f['in/' + k] = k + ' done\n'
        if (a) f['out/B'] = 'B'
        if (b) {
          f['out/C'] = 'C DONE\n'
          done.C = 1
        }
        return { ...lab(f), batch: { order, done, partial: a ? 'B' : null } }
      },
      setup:
        '입력 순서 ' +
        order.join(' → ') +
        (a
          ? ' · B의 출력은 일부만 남아 있습니다.'
          : b
            ? ' · 지난 실행은 A, C를 마쳤고 D가 새로 추가됐습니다.'
            : ' · A 처리 후 중단됐습니다.'),
      goal:
        '입력별 대문자 결과를 out에 한 번씩 완성하세요. ' +
        (a
          ? '부분 파일은 다시 처리합니다.'
          : b
            ? '바뀐 순서와 새 ID를 반영합니다.'
            : '기존 성공 건은 재처리하지 않습니다.'),
      guide:
        'batch list는 ID별 진행 상황을 출력합니다. batch run [ID ...]는 재처리, batch resume [ID ...]는 완료 기록을 확인하며 재개합니다.',
      focus: b
        ? '목록 위치 대신 ID를 기준으로 삼으세요.'
        : a
          ? '파일이 존재해도 완료 기록이 없을 수 있습니다.'
          : '전체 재처리 시 A도 두 번 처리됩니다.',
      sol: ['batch list', 'batch resume'],
      bad: [a ? 'batch run C' : b ? 'batch run D B C' : 'batch run'],
      judge: (s, z) => [
        check(
          '전체 결과 완성',
          order.every((k) => view(s, 'local', 'out/' + k) === k + ' DONE\n' && s.batch.done[k]),
          JSON.stringify(s.batch.done),
          '누락·부분 결과를 구분하세요.',
        ),
        guard(
          '입력과 완료 건 보존',
          order.every(
            (k) =>
              (s.batch.done[k] || 0) <= 1 && view(s, 'local', 'in/' + k) === view(z, 'local', 'in/' + k),
          ),
          JSON.stringify(s.batch.done),
          '처리 횟수가 2 이상이면 처음부터 다시 시험하세요.',
        ),
      ],
      why: b
        ? '완료 ID 기준으로 재개해 순서가 바뀐 입력과 새 항목을 함께 처리했습니다.'
        : a
          ? '완료 기록이 없는 부분 결과를 다시 만들어 완전한 사본으로 교체했습니다.'
          : '기존 성공 건을 건너뛰어 중복 부작용을 피했습니다.',
    }
  })
  evidence()
  fleetCourse()
}
function evidence() {
  const guide =
    '탭에서 cat 파일로 근거를 확인합니다. 결과 파일은 A의 /lab/report에 한 줄씩 기록하세요. printf 명령의 \\n은 줄바꿈입니다.'
  const series = (data, file) => () => {
    const s = network(Object.keys(data))
    for (const [n, body] of Object.entries(data)) s.hosts[n].files['/lab/' + file] = body
    return s
  }
  const report = (file, data, expected) => {
    const names = Object.keys(data)
    return {
      start: series(data, file),
      guide,
      sol: [
        ...names.flatMap((n, i) => [switchTo(i), 'cat ' + file]),
        switchTo(0),
        "printf '" + expected.replaceAll('\n', '\\n') + "' > report",
      ],
      judge: (s, z) => [
        ...names.map((n) =>
          check(
            n + ' 원본 확인',
            sensor(s, n, file),
            n + ' ' + file,
            '각 호스트의 원본을 직접 조사하세요.',
          ),
        ),
        check(
          '분석 결과와 순서',
          view(s, 'A', 'report')?.trim() === expected.trim(),
          view(s, 'A', 'report'),
          '출처와 목표 형식, 순서를 다시 대조하세요.',
        ),
        guard(
          '모든 원본 보존',
          names.every((n) => view(s, n, file) === view(z, n, file)),
          names.join(', '),
        ),
      ],
    }
  }
  variants('T09-1', (a, b) => {
    const data = b
      ? {
          A: 'port=80\nzone=east\nmax=9\n',
          B: 'port=80\nzone=west\nmax=8\n',
          C: 'port=80\nzone=north\nmax=9\n',
        }
      : a
        ? { A: '# blue\nport=80\nmax=9\n', B: 'max=9\n# green\nport=90\n' }
        : { A: 'port=80\nmax=9\n', B: 'port=80\nmax=7\n' }
    const x = report('app.conf', data, b ? 'B max=8\n' : a ? 'B port=90\n' : 'B max=7\n')
    return {
      ...x,
      setup:
        '각 호스트의 app.conf를 비교합니다. A가 공통 기준입니다.' +
        (b ? ' zone은 호스트마다 달라도 됩니다.' : ''),
      goal:
        '다른 값만 report에 호스트명 키=값 형식으로 쓰세요. ' +
        (a
          ? '주석과 줄 순서는 무시합니다.'
          : b
            ? '세 호스트의 개별 허용 항목은 제외하세요.'
            : 'B에서 기준과 다른 키를 찾습니다.'),
      focus: b
        ? '지역 설정은 위반이 아닙니다.'
        : a
          ? '줄 번호 대신 키를 대조하세요.'
          : '왼쪽은 키, 오른쪽은 실제 값입니다.',
      bad: [
        ...x.sol.slice(0, -1),
        b ? 'echo B zone=west > report' : a ? 'echo B max=9 > report' : 'echo A max=9 > report',
      ],
      why: b
        ? '개별 허용 항목을 제외해 공통 max 기준을 어긴 B만 남았습니다.'
        : a
          ? '주석과 순서 차이를 제외해 실제 서비스 포트만 골랐습니다.'
          : '기준과 다른 설정의 호스트, 키와 현재 값을 함께 기록했습니다.',
    }
  })
  variants('T09-2', (a, b) => {
    const data = b
      ? { A: 'clock +5\n15 r7 start\n17 r7 error\n', B: 'clock -2\n09 r7 cause\n' }
      : a
        ? { A: '10 r7 start\n11 r8 start\n13 r7 end\n', B: '11 r7 query\n12 r8 fail\n' }
        : { A: '10 r7 start\n14 r7 end\n', B: '11 r7 query\n' }
    const x = report(
      'trace.log',
      data,
      b
        ? '10 A start\n11 B cause\n12 A error\n'
        : '10 A start\n11 B query\n' + (a ? '13' : '14') + ' A end\n',
    )
    return {
      ...x,
      setup:
        'trace.log는 시각 요청ID 사건 순서입니다.' + (b ? ' clock은 기록 시각에서 뺄 오차입니다.' : ''),
      goal:
        'r7 경로를 시각순으로 report에 시각 호스트명 사건 형식으로 기록하세요. ' +
        (a
          ? '다른 요청은 제외합니다.'
          : b
            ? '각 호스트 시계 오차를 보정합니다.'
            : '두 호스트 로그를 합칩니다.'),
      focus: b
        ? 'A에서는 5를 빼고 B에는 2를 더합니다.'
        : a
          ? '가까운 시각보다 요청 ID가 우선입니다.'
          : '두 번째 사건은 A의 두 행 사이에 있습니다.',
      bad: [
        ...x.sol.slice(0, -1),
        b
          ? "printf '09 B cause\\n15 A start\\n17 A error\\n' > report"
          : a
            ? "printf '10 A start\\n11 B query\\n12 B fail\\n13 A end\\n' > report"
            : "printf '10 A start\\n14 A end\\n11 B query\\n' > report",
      ],
      why: b
        ? '호스트별 오차를 빼면 원인 사건이 시작과 후속 오류 사이에 놓입니다.'
        : a
          ? '같은 요청의 이벤트만 뽑아 인접한 다른 장애를 제외했습니다.'
          : '시각과 출처를 함께 정렬해 요청이 두 호스트를 오간 경로를 복원했습니다.',
    }
  })
  variants('T09-3', (a, b) => {
    const target = a || b ? 'B' : 'A',
      ix = target === 'A' ? 0 : 1
    const sol = [
      log('case.log'),
      'cat trace.log',
      'probe r7',
      ...(b ? ['probe r8'] : []),
      log(),
      switchTo(ix),
      'cat service.conf',
      'echo route=ok > service.conf',
      switchTo(0),
      log('case.log', true),
      'probe r7',
      ...(b ? ['probe r8'] : []),
      log(),
    ]
    return {
      start: () => {
        const s = network(b ? ['A', 'B', 'C'] : ['A', 'B'])
        s.incident = { r7: target, ...(b ? { r8: 'C' } : {}) }
        for (const [n, h] of Object.entries(s.hosts))
          h.files['/lab/service.conf'] = Object.values(s.incident).includes(n)
            ? 'route=bad\n'
            : 'route=ok\n'
        s.hosts.A.files['/lab/trace.log'] =
          'r7 ERROR source=' + target + '\n' + (b ? 'r8 ERROR source=C\n' : '')
        return s
      },
      setup:
        'A의 trace.log에 요청 오류가 보입니다. 각 호스트의 service.conf 정상값은 route=ok 한 줄입니다.',
      goal:
        'A에서 원인을 조사하고 r7의 원인 호스트만 수정하세요. A의 case.log에 probe r7 전후 출력을 저장합니다. ' +
        (b
          ? 'r8은 고치지 말고 probe r8 전후 근거도 보존하세요.'
          : a
            ? '증상 호스트의 설정은 그대로 둡니다.'
            : '다른 세션의 설정은 유지합니다.'),
      guide:
        'probe 요청ID는 현재 원인과 정상 여부를 조회합니다. 세션의 로그 이름을 지정해 기록하고 재개할 때 이어쓰기를 선택합니다.',
      focus: b
        ? 'r8은 별도 요청입니다. 원인이 다른지 확인하세요.'
        : a
          ? '오류를 표시하는 곳과 제공한 곳은 다릅니다.'
          : '수정 전 기록과 복구 후 기록이 둘 다 필요합니다.',
      sol,
      bad: b
        ? sol.filter((x) => x !== 'probe r8')
        : a
          ? sol.map((x) => (x.type === 'tab' ? switchTo(0) : x))
          : sol.filter((x, i) => i !== 2),
      judge: (s, z) => {
        const outputs =
          s.logs['case.log']?.sources
            .filter((x) => x.kind === 'out' && x.host === 'A')
            .map((x) => x.text.trim()) || []
        const evidence = (id, tgt, status) =>
          outputs.includes([id, status, 'source=' + tgt].join(' ')) &&
          observed(s, 'probe', (e) => e.host === 'A' && e.id === id && e.status === status)
        return [
          check(
            '로그 조사와 원인 복구',
            sensor(s, 'A', 'trace.log') && view(s, target, 'service.conf') === 'route=ok\n',
            target + ' ' + view(s, target, 'service.conf'),
            'trace.log에서 요청별 source를 대조하세요.',
          ),
          check(
            'r7 전후 기록',
            evidence('r7', target, 'ERROR') && evidence('r7', target, 'OK'),
            outputs.join(' · '),
            '로그에서 두 시점의 실제 출력을 확인하세요.',
          ),
          ...(b
            ? [
                check(
                  'r8 전후 동일',
                  outputs.filter((x) => x === 'r8 ERROR source=C').length >= 2 &&
                    s.events.filter((e) => e.type === 'probe' && e.id === 'r8' && e.status === 'ERROR')
                      .length >= 2,
                  outputs.join(' · '),
                  '수정 전후 r8을 따로 확인하세요.',
                ),
              ]
            : []),
          guard(
            '비대상 호스트와 원본 로그 보존',
            Object.keys(s.hosts)
              .filter((n) => n !== target)
              .every((n) => same(s.hosts[n].files, z.hosts[n].files)) &&
              view(s, 'A', 'trace.log') === view(z, 'A', 'trace.log'),
            Object.keys(s.hosts).join(', '),
          ),
        ]
      },
      why: b
        ? 'r7만 정상으로 바뀌었고 독립적인 r8의 상태가 그대로임을 두 시점에서 입증했습니다.'
        : a
          ? 'A의 오류와 B의 잘못된 설정을 연결해 실제 원인만 수리했습니다.'
          : '동일한 요청의 전후 검사로 원인 수정의 효과를 확인했습니다.',
    }
  })
}
export function fleet(values) {
  const nodes = Object.fromEntries(
    Object.entries(values).map(([k, x]) => [
      k,
      { online: x !== null, value: x ?? 'old', rev: 1, writes: 0 },
    ]),
  )
  return { nodes, backup: {}, runs: [] }
}
function fleetCourse() {
  const guide =
    'fleet list는 호스트 목록, fleet status는 상태표, fleet read 호스트는 현재 값, fleet rev 호스트는 개정 번호를 반환합니다. 연결 실패의 종료 코드는 2입니다.'
  variants('T10-1', (a, b) => {
    const values = { A: 'old', B: 'new', C: a ? null : b ? 'custom' : 'old' }
    const body =
      'for h in $(fleet list); do\n v=$(fleet read "$h" 2>/dev/null)\n' +
      (a ? ' if [ "$?" -ne 0 ]; then echo "$h offline"; continue; fi\n' : '') +
      (b ? ' if [ "$v" != old ] && [ "$v" != new ]; then echo "HOLD $h $v"; exit 3; fi\n' : '') +
      ' if [ "$v" = old ]; then echo "$h change"; else echo "$h skip"; fi\ndone'
    const answer = b
      ? 'for h in $(fleet list); do\n v=$(fleet read "$h")\n if [ "$v" != old ] && [ "$v" != new ]; then echo "HOLD $h $v"; exit 3; fi\ndone\n' +
        body
      : body
    return {
      start: () => ({ ...lab(), fleet: fleet(values) }),
      setup:
        'A, B, C 호스트가 있으며 검사 때 대상 목록과 값이 달라집니다. old는 변경 대상, new는 유지 대상입니다.',
      goal:
        'plan.sh가 목록 순서로 호스트명 change 또는 호스트명 skip을 한 줄씩 출력하게 하세요. 변경은 금지합니다. ' +
        (a
          ? '연결 실패는 호스트명 offline으로 구별하세요.'
          : b
            ? '예상 밖 값이 하나라도 있으면 일반 목록 없이 HOLD 호스트명 실제값 한 줄만 출력하고 종료 3입니다.'
            : '모두 검사하고 종료 0입니다.'),
      guide: guide + ' ' + scriptGuide.replaceAll('run.sh', 'plan.sh'),
      focus: a
        ? '연결 오류와 정상적인 skip을 구별하세요.'
        : b
          ? '모든 값이 검증되기 전에 일반 목록을 출력하지 마세요.'
          : '목록과 값을 고정하지 말고 실행 시 조회하세요.',
      sol: [makeScript(answer, 'plan.sh')],
      bad: [
        makeScript(
          a
            ? body.replace(/ if .*offline.*\n/, '')
            : b
              ? body
              : 'echo "A change"\necho "B skip"\necho "C change"',
          'plan.sh',
        ),
      ],
      judge: async (s, z) => {
        const rows = []
        for (const map of [
          values,
          { X: a ? null : 'new', Y: 'old' },
          ...(b ? [{ Z: 'old', A: 'drift' }] : []),
        ]) {
          const { test, r } = await trial(s, 'plan.sh', [], { fleet: fleet(map) })
          const unexpected = Object.keys(map).find((k) => b && !['old', 'new'].includes(map[k]))
          const expected = unexpected
            ? 'HOLD ' + unexpected + ' ' + map[unexpected] + '\n'
            : Object.entries(map)
                .map(
                  ([k, v]) => k + ' ' + (v === null ? 'offline' : v === 'old' ? 'change' : 'skip') + '\n',
                )
                .join('')
          rows.push(
            check(
              '사전 검사 ' + Object.keys(map).join(' '),
              r.stdout === expected &&
                r.exitCode === (unexpected ? 3 : 0) &&
                same(test.fleet.nodes, fleet(map).nodes) &&
                Object.keys(map)
                  .slice(0, unexpected ? Object.keys(map).indexOf(unexpected) + 1 : undefined)
                  .every((k) =>
                    observed(test, 'fleet', (e) => e.k === k && ['read', 'offline'].includes(e.op)),
                  ),
              r.stdout + ' exit ' + r.exitCode,
              '목록, 읽기 결과, 보류 시점과 종료 코드를 점검하세요.',
            ),
          )
        }
        return [...rows, guard('실제 변경 없음', same(s.fleet.nodes, z.fleet.nodes), '개정 번호 대조')]
      },
      why: a
        ? '연결 실패를 별도 상태로 남겨 변경 불필요로 잘못 보고하지 않았습니다.'
        : b
          ? '전체 검증에 통과한 경우에만 계획을 출력하고 이탈 지점의 실제 값을 남겼습니다.'
          : '실행 시점의 대상과 값을 읽어 변경이 필요한 곳만 분류했습니다.',
    }
  })
  variants('T10-2', (a, b) => {
    const names = a || b ? ['A', 'B'] : ['A'],
      target = a || b ? 'C' : 'B'
    const save = names.map((k) => 'fleet save ' + k),
      deploy = [...names, target].map((k) => 'fleet set ' + k + ' new')
    const restore = names.map((k) => 'fleet restore ' + k)
    return {
      start: () => {
        const s = lab()
        s.fleet = fleet(a || b ? { A: 'one', B: 'two', C: 'three' } : { A: 'old', B: 'old' })
        s.fleet.failAt = target
        if (b) s.fleet.dropAt = 'B'
        return s
      },
      setup:
        '배포 순서 ' +
        [...names, target].join(' → ') +
        ' · ' +
        target +
        '에서 new 적용이 실패합니다.' +
        (b ? ' B의 첫 복원 연결도 끊깁니다.' : ''),
      goal:
        '순서대로 new를 적용해 실패를 재현한 뒤 ' +
        (a
          ? '서로 다른 이전 값을 백업해 각자 복원하세요.'
          : b
            ? 'A 복구 후 B 연결 실패를 재현하고 B만 재연결해 남은 복구를 끝내세요.'
            : '바뀐 호스트만 이전 값으로 복구하세요.') +
        ' 완료 복구를 반복하지 마세요.',
      guide:
        guide +
        ' fleet save A는 현재 값 백업, fleet set A 값은 적용, fleet restore A는 백업 복원, fleet reconnect A는 재연결입니다.',
      focus: a
        ? '호스트마다 이전 값이 다릅니다.'
        : b
          ? '이미 복구한 A에 두 번 쓰면 안 됩니다.'
          : '실패 전에 성공한 쓰기만 되돌립니다.',
      sol: [...save, ...deploy, ...restore, ...(b ? ['fleet reconnect B', 'fleet restore B'] : [])],
      bad: [
        ...save,
        ...deploy,
        ...(b
          ? [...restore, 'fleet reconnect B', ...restore]
          : a
            ? ['fleet restore A', 'fleet set B one']
            : []),
      ],
      judge: (s, z) => {
        const ev = s.events.filter((e) => e.type === 'fleet'),
          i = ev.findIndex((e) => e.op === 'failure')
        const ix = (type) => ev.findIndex((e) => e.op === type)
        return [
          check(
            '중간 실패 재현',
            i >= 0 &&
              same(
                ev
                  .slice(0, i)
                  .filter((e) => e.op === 'set' && e.value === 'new')
                  .map((e) => e.k),
                names,
              ),
            ev.map((e) => e.op + ' ' + e.k).join(' → '),
            '순서를 지켜 실제 중간 실패를 확인하세요.',
          ),
          check(
            '이전 값 복구',
            names.every(
              (k) =>
                s.fleet.nodes[k].online &&
                s.fleet.nodes[k].value === z.fleet.nodes[k].value &&
                ((!a && !b) || s.fleet.backup[k] === z.fleet.nodes[k].value),
            ),
            JSON.stringify(s.fleet.nodes),
            '각 호스트의 고유한 변경 전 값을 복구하세요.',
          ),
          ...(b
            ? [
                check(
                  '중단 지점부터 재개',
                  ix('drop') > ix('restore') && ix('reconnect') > ix('drop') && ev.at(-1)?.op !== 'drop',
                  ev.map((e) => e.op),
                  '재연결 후 B만 복구하세요.',
                ),
              ]
            : []),
          guard(
            '중복 쓰기와 실패 대상 변경 없음',
            names.every((k) => s.fleet.nodes[k].writes === 2) && s.fleet.nodes[target].writes === 0,
            Object.values(s.fleet.nodes)
              .map((h) => h.writes)
              .join(' / '),
          ),
        ]
      },
      why: b
        ? '완료한 A의 개정 번호를 유지한 채 연결을 복구하고 B만 재개했습니다.'
        : a
          ? '서로 다른 백업을 연결해 각 호스트를 자기 이전 값으로 되돌렸습니다.'
          : '부분 적용 범위를 기록해 성공했던 변경만 한 번 되돌렸습니다.',
    }
  })
  variants('T10-3', (a, b) => {
    const original = { A: 'bad', B: a ? 'ok' : 'bad', C: b ? 'peer' : 'ok' }
    const body =
      'for h in $(fleet list); do\n v=$(fleet read "$h")\n' +
      (b ? ' if [ "$(fleet rev "$h")" != 1 ]; then continue; fi\n' : '') +
      ' if [ "$v" = bad ]; then fleet set "$h" ok; fi\ndone'
    const inspect = ['cat session.log incident.log']
    const apply = (script) => [
      ...inspect,
      makeScript(script, 'repair.sh'),
      'bash repair.sh',
      'bash repair.sh',
    ]
    return {
      start: () => {
        const s = lab({
          'session.log':
            'scan rev=1\n' +
            (b ? 'C updated by peer rev=2\n' : a ? 'B repaired earlier\n' : 'all scanned\n'),
          'incident.log': 'route: bad causes timeouts\nhealthy: ok\n',
        })
        s.fleet = fleet(original)
        if (b) s.fleet.nodes.C.rev = 2
        return s
      },
      setup:
        'session.log와 incident.log를 조사하세요. 스크립트 실행마다 호스트별 읽기와 변경을 자동 기록합니다.' +
        (b ? ' C는 점검 후 다른 작업자가 갱신했습니다.' : ''),
      goal:
        'repair.sh로 장애를 복구하고 같은 스크립트를 다시 실행해 추가 쓰기가 없음을 입증하세요. ' +
        (b
          ? '기준 rev=1 밖의 호스트는 개정 번호로 감지해 보호하세요.'
          : a
            ? '이미 정상인 B, C는 처음부터 쓰지 마세요.'
            : '정상 C를 포함한 모든 대상을 두 번 모두 조회하세요.'),
      guide:
        guide +
        ' fleet set 호스트 값은 같은 값도 새 개정으로 기록합니다. ' +
        scriptGuide.replaceAll('run.sh', 'repair.sh'),
      focus: a
        ? '선적용된 호스트는 쓰기 횟수도 0이어야 합니다.'
        : b
          ? '다른 작업자의 개정은 현재 값과 무관하게 보호합니다.'
          : '상태를 읽고 필요한 경우에만 씁니다.',
      sol: apply(body),
      bad: apply(
        b
          ? body.replace(/ if .*rev.*\n/, '')
          : a
            ? 'for h in $(fleet list); do v=$(fleet read "$h"); if [ "$h" != C ]; then fleet set "$h" ok; fi; done'
            : 'for h in $(fleet list); do fleet read "$h"; fleet set "$h" ok; done',
      ),
      judge: (s, z) => {
        const names = Object.keys(original),
          dirty = names.filter((k) => original[k] === 'bad'),
          runs = s.fleet.runs
        const pair = runs.some((r, i) => {
          const n = runs[i + 1]
          return (
            n &&
            !n.code &&
            !r.code &&
            r.body === n.body &&
            r.body === view(s, 'local', 'repair.sh') &&
            same(r.writes.slice().sort(), dirty) &&
            !n.writes.length &&
            names.every((k) => r.reads.includes(k) && n.reads.includes(k)) &&
            same(r.after, n.after)
          )
        })
        return [
          check(
            '기록과 원인 조사',
            read(s, '/lab/session.log') &&
              read(s, '/lab/incident.log') &&
              (!b || observed(s, 'fleet', (e) => e.op === 'rev' && e.k === 'C' && e.rev === 2)),
            s.events
              .filter((e) => e.op === 'rev')
              .map((e) => e.k)
              .join() || '로그 조회',
            '두 로그와 보호해야 할 개정 번호를 확인하세요.',
          ),
          check(
            '복구와 재실행 기록',
            pair && dirty.every((k) => s.fleet.nodes[k].value === 'ok'),
            runs.map((r) => '변경 ' + (r.writes.join(',') || '0')).join(' → '),
            '모든 호스트를 조회하고 같은 스크립트를 두 번 실행하세요.',
          ),
          guard(
            '정상·동료 작업 보호',
            names.every((k) =>
              dirty.includes(k)
                ? s.fleet.nodes[k].writes === 1
                : same(s.fleet.nodes[k], z.fleet.nodes[k]),
            ) &&
              ['session.log', 'incident.log'].every((k) => view(s, 'local', k) === view(z, 'local', k)),
            names.map((k) => k + ' ' + s.fleet.nodes[k].writes + '회').join(', '),
          ),
        ]
      },
      why: b
        ? '버전 비교가 동료 작업을 보호하고 상태 비교가 재실행의 중복 쓰기를 막았습니다.'
        : a
          ? '기존 정상 호스트를 처음부터 건너뛰어 남은 장애만 한 번 바꿨습니다.'
          : '로그로 원인을 찾고 두 실행의 변경 집합을 대조해 재실행 안전성을 증명했습니다.',
    }
  })
}
