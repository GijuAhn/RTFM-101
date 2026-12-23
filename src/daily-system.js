import { lab, machine, tab, same } from './model.js'
import { ran, check, guard, observed } from './course.js'
import { systemState } from './system.js'
import { exercise as task, untouched, view, report, abs } from './option-common.js'
const ops = () => {
  const s = lab({
    'mail.conf': 'port=0\n',
    'api.conf': 'port=8000\n',
    'events.log': 'boot\nready\nwaiting\n',
    'worker.log': 'idle\n',
  })
  s.system = systemState()
  s.feed = { '/lab/events.log': ['WARN delay', 'ERROR timeout'], '/lab/worker.log': ['done'] }
  return s
}
const quiet = (s, z) =>
  guard(
    '서비스와 프로세스 보존',
    same(s.system, z.system),
    '초기 상태와 대조',
    '조사 단계에서는 종료나 시작을 하지 마세요.',
  )
const observe =
  (...args) =>
  (s, z) => [...view(...args)(s, z), quiet(s, z)]
export function register() {
  task(
    'T18-1',
    'CPU 사용량 순으로 프로세스 확인',
    'ps -eo · --sort=-%cpu · head',
    ops,
    '여러 가상 프로세스가 실행 중입니다. CPU 점유율은 이 실습에 주어진 표본입니다.',
    'ps로 PID, 실행 이름, CPU 비율 세 열을 이 순서로 조회하세요. CPU 내림차순으로 정렬해 머리글과 상위 두 건만 top에 저장하세요.',
    'ps -e는 전체, -o는 열 선택입니다. --sort=-%cpu는 큰 값부터 정렬합니다.',
    '머리글도 한 줄입니다. 실행 이름은 comm이고 명령 인자 전체는 args입니다.',
    'ps -eo pid,comm,%cpu --sort=-%cpu | head -n 3 > top',
    'ps -eo pid,comm,%cpu | head -n 3 > top',
    (s, z) => [
      ...report('top', 'PID COMM %CPU\n102 worker 74\n210 api 9\n', (x) =>
        x.trim().replace(/[ \t]+/g, ' '),
      )(s, z),
      quiet(s, z),
    ],
    '동일한 worker 중 PID 102의 점유율이 74%로 높습니다. 열 선택과 내림차순으로 대상 후보를 좁혔습니다.',
  )
  task(
    'T18-1a',
    '이름이 정확히 같은 작업의 인수 확인',
    'pgrep -ax · pgrep -af · ps -ef',
    ops,
    'worker 두 개와 worker-helper 하나가 있습니다. 작업 큐 이름은 인수에 들어 있습니다.',
    'pgrep으로 실행 이름이 worker인 프로세스만 찾아 PID와 전체 인수를 표시하세요. helper는 제외하세요.',
    '-x는 이름 전체 일치, -a는 전체 명령행 표시입니다. -f는 검색 대상도 전체 명령행으로 바꿉니다.',
    '기본 부분 일치는 worker-helper도 찾습니다. 두 큐를 구별할 수 있어야 합니다.',
    'pgrep -ax worker',
    'pgrep -a worker',
    observe(
      'pgrep',
      (e) => e.out === '101 worker queue-a\n102 worker queue-b\n',
      'worker 두 개와 인수',
      '실행 이름 전체를 비교하고 인수까지 출력하세요.',
    ),
    '정확한 이름만 대조해 유사한 helper를 제외했습니다. 각 PID가 담당한 큐도 함께 보입니다.',
  )
  task(
    'T18-1b',
    '대상 확인 후 지정한 작업만 정상 종료',
    'ps -ef · pgrep -af · kill -TERM · kill -0',
    ops,
    'queue-b 작업만 내려야 합니다. queue-a와 helper, API 프로세스는 중단하면 안 됩니다. 실제 프로세스에는 연결되지 않습니다.',
    'ps나 pgrep으로 queue-b의 PID를 확인하고 그 작업에만 TERM을 전달하세요. 종료 뒤 남은 worker를 조회하세요.',
    '명령행으로 대상을 구별하고 kill의 기본 TERM 신호로 정상 종료를 요청합니다. 이 모델에서는 즉시 종료됩니다.',
    'KILL로 강제 종료하면 통과하지 않습니다. 남은 queue-a도 다시 확인하세요.',
    ['pgrep -af worker', 'kill -TERM 102', 'pgrep -ax worker'],
    ['pgrep -af worker', 'kill -9 102', 'pgrep -ax worker'],
    (s, z) => {
      const e = s.events.filter((x) => x.type === 'run' && !x.code),
        i = e.findIndex((x) => x.name === 'kill' && !x.args.includes('-0'))
      return [
        check(
          '종료 전후 PID 확인',
          i > 0 &&
            e.slice(0, i).some((x) => ['ps', 'pgrep'].includes(x.name) && x.out.includes('queue-b')) &&
            e
              .slice(i + 1)
              .some(
                (x) =>
                  ['ps', 'pgrep'].includes(x.name) && x.out.includes('101') && !x.out.includes('102'),
              ),
          e.at(-1)?.out,
          '대상 인수를 확인한 뒤 남은 worker도 조회하세요.',
        ),
        check(
          'queue-b 정상 종료',
          s.system.stopped?.length === 1 &&
            s.system.stopped[0].pid === 102 &&
            ['TERM', '15', 'SIGTERM'].includes(s.system.stopped[0].signal),
          s.system.stopped?.[0]?.signal,
          'TERM만 사용하세요.',
        ),
        guard(
          '다른 프로세스 유지',
          same(
            s.system.processes,
            z.system.processes.filter((p) => p.pid !== 102),
          ) && same(s.system.services, z.system.services),
          s.system.processes.map((x) => x.pid),
        ),
        untouched(s, z),
      ]
    },
    '같은 실행 이름을 쓰는 프로세스 중 큐 인수로 대상을 골랐습니다. TERM 이후 남은 worker를 재확인했습니다.',
    { alts: [['ps -ef', 'kill 102', 'ps -ef']] },
  )
  task(
    'T18-2',
    '실패한 서비스의 상세 상태 확인',
    'systemctl status · systemctl is-active',
    ops,
    '메일 서비스가 응답하지 않습니다. 현재는 상태를 확인하는 단계입니다.',
    'systemctl로 mail 서비스 이름, 활성 상태와 메인 PID를 한 번에 조회하세요. 서비스를 시작하지 마세요.',
    'systemctl status는 서비스 상태와 PID를 함께 표시합니다. 비활성 서비스는 이 실습에서 종료 코드 3을 돌려줍니다.',
    'is-active만으로는 메인 PID를 알 수 없습니다.',
    'systemctl status mail',
    'systemctl is-active mail',
    observe(
      'systemctl',
      (e) => e.out === 'mail.service\nActive: inactive\nMain PID: -\n',
      '비활성 상태와 PID',
      '상세 상태를 조회하세요.',
      3,
    ),
    '비활성 상태라 메인 PID가 없습니다. 실패를 나타내는 종료 코드도 유효한 진단 결과입니다.',
  )
  task(
    'T18-2a',
    '서비스와 시각·우선순위를 조합해 로그 추출',
    'journalctl -u -p --since -n --no-pager',
    ops,
    'mail과 api에 비슷한 시각의 이벤트가 있으며 당직 교대는 09:00입니다.',
    'journalctl로 09:00 이후의 mail 오류 등급 이상만 시간순으로 출력하세요. 경고와 다른 서비스는 제외하세요.',
    '-u는 서비스, -p err는 오류 이상, --since는 시작 시각입니다. -n은 마지막 몇 건만 고릅니다.',
    '08:40의 오래된 오류와 09:06의 경고를 제외한 두 행만 남아야 합니다.',
    'journalctl -u mail -p err --since 09:00 --no-pager',
    'journalctl -u mail --since 09:00',
    observe(
      'journalctl',
      (e) => e.out === '09:02 mail: invalid port\n09:09 mail: startup failed\n',
      '교대 후 메일 오류 두 건',
      '시각, 단위, 등급을 모두 점검하세요.',
    ),
    '운영 구간에서 설정 문제와 시작 실패를 연결할 수 있습니다. 같은 시각대 API 오류는 범위 밖입니다.',
  )
  task(
    'T18-2b',
    '설정 오류 수정 후 메일 서비스 복구',
    'journalctl -u -n · systemctl restart · systemctl is-active',
    ops,
    'mail.conf의 승인 포트는 25입니다. api는 정상 운영 중이며 재시작할 수 없습니다.',
    '메일 로그에서 포트 오류를 조사하고 mail.conf를 port=25 한 줄로 고치세요. mail을 가동하고 활성 상태를 다시 확인하세요. API는 유지하세요.',
    'journalctl로 실패 원인을 확인하고 설정을 바꾼 뒤 systemctl start 또는 restart로 서비스를 올릴 수 있습니다.',
    '파일을 고쳐도 서비스 상태는 자동으로 바뀌지 않습니다. 활성 여부를 반드시 재확인하세요.',
    [
      'journalctl -u mail -n 4',
      'echo port=25 > mail.conf',
      'systemctl restart mail',
      'systemctl is-active mail',
    ],
    ['journalctl -u mail -n 4', 'echo port=25 > mail.conf', 'systemctl is-active mail'],
    (s, z) => {
      const rows = s.events.filter((e) => e.type === 'run' && !e.code),
        i = rows.findIndex(
          (e) =>
            e.name === 'systemctl' &&
            ['restart', 'start'].includes(e.args[0]) &&
            e.args[1]?.split('.')[0] === 'mail',
        )
      return [
        check(
          '원인 확인과 복구 후 조회',
          i > 0 &&
            rows
              .slice(0, i)
              .some((e) => e.name === 'journalctl' && e.out.includes('mail: invalid port')) &&
            rows
              .slice(i + 1)
              .some(
                (e) =>
                  e.name === 'systemctl' &&
                  e.args[1]?.split('.')[0] === 'mail' &&
                  (e.out === 'active\n' || e.out.includes('Active: active')),
              ),
          rows.at(-1)?.out,
          '작업 전 로그와 복구 후 활성 상태를 구분하세요.',
        ),
        check(
          '설정과 실행 상태',
          machine(s).files['/lab/mail.conf'] === 'port=25\n' &&
            s.system.services.mail.active &&
            s.system.processes.some((p) => p.name === 'mail'),
          s.system.services.mail.pid,
          '설정 저장과 가동을 모두 확인하세요.',
        ),
        guard(
          'API와 다른 작업 유지',
          same(
            s.system.processes.filter((x) => x.name !== 'mail'),
            z.system.processes,
          ) && same(s.system.services.api, z.system.services.api),
          s.system.services.api.pid,
        ),
        untouched(s, z, ['mail.conf']),
      ]
    },
    '로그의 오류를 근거로 설정을 수정하고 해당 서비스만 다시 가동했습니다. mail의 새 PID와 API의 기존 PID가 구분됩니다.',
  )
  task(
    'T18-3',
    '메모리에서 사용 가능한 용량 확인',
    'free -h · free -m',
    ops,
    '배포 전 메모리와 디스크 공간을 혼동하지 않도록 가상 메모리 표본을 확인합니다.',
    'free로 총량, 사용량, 남은 공간과 available이 포함된 메모리 표를 Gi 단위로 확인하세요.',
    'free -h는 읽기 쉬운 단위를 사용합니다. available에는 회수 가능한 공간이 반영됩니다.',
    '표본에서 완전히 빈 메모리는 2Gi, 사용 가능 추정치는 5Gi입니다.',
    'free -h',
    'free -m',
    observe(
      'free',
      (e) => e.out.includes('available') && e.out.includes('Mem: 8Gi 3Gi 2Gi 3Gi 5Gi'),
      '메모리와 사용 가능량',
      '단위와 available 열을 확인하세요.',
    ),
    '캐시를 포함해 사용할 수 있는 추정치와 즉시 비어 있는 메모리의 차이를 확인했습니다.',
  )
  task(
    'T18-3a',
    '메모리와 디스크의 서로 다른 지표 구분',
    'free -m · df -h',
    ops,
    '두 지표를 각각 별도 파일로 제출합니다. 메모리는 MiB 숫자, 디스크는 읽기 쉬운 단위가 필요합니다.',
    'free로 MiB 표를 memory에 저장하고 df로 /lab의 K 단위 파일시스템 표를 disk에 저장하세요. 둘 다 머리글을 포함하세요.',
    'free -m은 메모리를 MiB로, df -h는 파일시스템을 보기 쉬운 단위로 표시합니다.',
    '메모리와 파일시스템의 내용이 서로 뒤바뀌거나 같은 파일에 이어지지 않아야 합니다.',
    ['free -m > memory', 'df -h /lab > disk'],
    ['free -h > memory', 'df -h /lab > disk'],
    (s, z) => [
      ...[
        ['free', 'memory', '8192'],
        ['df', 'disk', '156K'],
      ].map(([tool, file, value]) =>
        check(
          file + ' 저장',
          ran(s, tool, (e) => e.out.includes(value) && e.out === machine(s).files[abs(file)]),
          machine(s).files[abs(file)],
          '원본 표와 요청한 단위를 확인하세요.',
        ),
      ),
      untouched(s, z, ['memory', 'disk']),
      quiet(s, z),
    ],
    '메모리 용량과 파일시스템 용량을 독립적으로 저장했습니다. 두 표의 단위와 여유량 계산 방식이 다릅니다.',
  )
  task(
    'T18-3b',
    '로그를 실시간으로 따라가고 안전하게 중단',
    'free -h · tail -n 1 -f · Ctrl+C',
    ops,
    'events.log에는 이전 세 줄이 있습니다. 진행 확인마다 새 로그가 한 줄씩 최대 두 번 도착합니다. worker.log는 별도 작업입니다.',
    'free로 현재 메모리 상태를 확인하고 events.log의 마지막 한 줄에서 추적을 시작하고 새 WARN과 ERROR를 모두 관찰하세요. Ctrl+C로 추적만 끝내고 pwd로 셸이 다시 응답하는지 확인하세요.',
    'tail -f는 파일에 추가되는 줄을 계속 읽습니다. 진행 확인으로 가상 시간을 진행할 수 있습니다.',
    '처음에는 waiting 한 줄만, 그 뒤에는 WARN delay와 ERROR timeout이 보여야 합니다. 두 번째 줄이 도착한 뒤 중단하세요.',
    [
      'free -h',
      'tail -n 1 -f events.log',
      { type: 'tick' },
      { type: 'tick' },
      { type: 'interrupt' },
      'pwd',
    ],
    ['free -h', 'tail -n 1 -f events.log', { type: 'tick' }, { type: 'interrupt' }, 'pwd'],
    (s, z) => {
      const events = s.events,
        stop = events.findIndex((e) => e.type === 'interrupt' && e.file === '/lab/events.log' && e.n >= 2)
      return [
        check(
          '메모리 점검',
          ran(s, 'free', (e) => e.out.includes('available')),
          s.events.find((e) => e.name === 'free')?.out,
          '메모리 표를 확인하세요.',
        ),
        check(
          '추적한 두 사건',
          ran(
            s,
            'tail',
            (e) => e.out === 'waiting\n' && e.args.some((x) => ['-f', '-F', '--follow'].includes(x)),
          ) &&
            observed(s, 'followLine', (e) => e.line === 'ERROR timeout') &&
            machine(s).files['/lab/events.log'] === 'boot\nready\nwaiting\nWARN delay\nERROR timeout\n',
          machine(s).files['/lab/events.log'],
          '진행 확인으로 두 사건을 관찰하세요.',
        ),
        check(
          '중단 후 셸 확인',
          !tab(s).job && stop >= 0 && events.slice(stop + 1).some((e) => e.name === 'pwd' && !e.code),
          tab(s).job ? '추적 중' : '셸',
          'Ctrl+C 뒤에 현재 경로를 확인하세요.',
        ),
        untouched(s, z, ['events.log']),
        quiet(s, z),
      ]
    },
    '추가된 두 행을 실시간으로 읽고 추적만 중단했습니다. 서비스를 종료하지 않고 셸로 돌아왔습니다.',
  )
}
