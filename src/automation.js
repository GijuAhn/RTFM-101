import { unit, check, guard, ran } from './course.js'
import { input } from './runtime.js'
import { lab, tab, machine, ok, err, event, copy, same } from './model.js'
import { sourceSafe } from './terminal-start.js'
export const makeScript = (body, name = 'run.sh') => 'cat > ' + name + " <<'END'\n" + body + '\nEND'
export const scriptGuide =
  "여러 줄은 Shift+Enter로 구분합니다. cat > run.sh <<'END' 다음 줄부터 스크립트를 쓰고 마지막 줄에 END만 입력하세요. bash run.sh 인자로 시험합니다."
export const scriptCommands = (s) =>
  s.gates
    ? {
        inspect: async ([name]) => {
          if (!Object.hasOwn(s.gates, name)) return err('unknown check')
          event(s, 'operation', { op: 'inspect ' + name })
          return s.gates[name] ? ok(name + ' OK\n') : err(name + ' failed')
        },
        publish: async () => {
          event(s, 'operation', { op: 'publish' })
          return ok('published\n')
        },
        diagnose: async ([name]) => {
          event(s, 'operation', { op: 'diagnose ' + name })
          return ok('failed ' + name + '\n')
        },
      }
    : {}
const quote = (x) => "'" + x.replaceAll("'", "'\\''") + "'"
export async function trial(s, name, args, config = {}) {
  const test = lab(
    Object.fromEntries(Object.entries(machine(s).files).filter(([p]) => p.startsWith('/lab/'))),
  )
  Object.assign(test, copy(config))
  const r = await input(test, 'bash ' + name + ' ' + args.map(quote).join(' '))
  return { test, r }
}
export function automation() {
  for (const v of ['', 'a', 'b']) {
    const b = v === 'b',
      a = v === 'a'
    const dir = a ? 'Ops [1]' : 'Ops East',
      name = b ? 'final draft' : 'note'
    const p = dir + '/' + name,
      other = a ? 'Ops 1/note' : b ? dir + '/final' : 'Ops/East/note'
    const env = b ? { DIR: dir, FILE: name } : { DOC: p }
    const start = () => {
      const s = lab({ [p]: 'verified\n', [other]: 'other\n' })
      tab(s).env = copy(env)
      return s
    }
    unit(
      'T06-1' + v,
      start,
      '셸에 ' + JSON.stringify(env) + ' 변수가 있습니다. 비슷한 경로 ' + other + '도 존재합니다.',
      (b
        ? '두 변수 DIR과 FILE을 결합해 '
        : a
          ? '공백과 대괄호가 모두 있는 DOC 변수를 사용해 '
          : 'DOC 변수를 사용해 ') +
        p +
        '만 읽으세요. 다른 파일을 읽거나 수정하지 마세요.',
      '큰따옴표는 변수 값을 확장하면서 공백과 패턴 문자를 보호합니다.',
      b
        ? '두 이름 사이에 /를 넣고 한 경로로 전달하세요.'
        : a
          ? '대괄호가 glob 패턴으로 해석되지 않도록 합니다.'
          : '공백이 인자를 분리하지 않게 하세요.',
      [b ? 'cat "$DIR/$FILE"' : 'cat "$DOC"'],
      [b ? 'cat "$DIR"/final' : a ? 'cat Ops\\ [1]/note' : 'cat $DOC'],
      async (s, z) => {
        const e = s.events.find(
          (e) =>
            e.type === 'run' &&
            ['cat', 'head', 'tail', 'awk', 'sed'].includes(e.name) &&
            e.out === 'verified\n' &&
            !e.code,
        )
        let dynamic = false
        if (e) {
          const probe = start()
          const testName = b ? 'other file' : 'alternate name'
          probe.hosts.local = lab({ ['Probe Dir/' + testName]: 'probe\n' }).hosts.local
          tab(probe).env = b ? { DIR: 'Probe Dir', FILE: testName } : { DOC: 'Probe Dir/' + testName }
          await input(probe, e.line)
          dynamic = ran(probe, e.name, (x) => x.out === 'probe\n')
        }
        return [
          check(
            '변수 확장으로 정확히 읽기',
            dynamic,
            e?.args,
            '지정 변수를 큰따옴표 안에서 참조하세요. 경로를 직접 쓰면 변수 변경을 따라가지 못합니다.',
          ),
          sourceSafe(s, z),
          guard(
            '유사 경로 제외',
            !s.events.some((e) => e.out?.includes('other\n')),
            '읽은 결과 ' + (e?.out || '없음'),
          ),
        ]
      },
      b
        ? '폴더와 파일 변수를 한 인자로 묶어 비슷한 파일과 구별했습니다.'
        : a
          ? '따옴표 안에서는 대괄호가 실제 파일명의 일부로 남습니다.'
          : '따옴표 덕분에 공백이 있는 변수도 한 경로로 전달됐습니다.',
    )
  }
  for (const v of ['', 'a', 'b']) {
    const a = v === 'a',
      b = v === 'b'
    const first = 'cat a missing > good 2' + (a ? '>>' : '>') + ' errors'
    const second = 'cat b absent > second 2>> errors'
    const error = (k) => 'cat: ' + k + ': No such file or directory\n'
    unit(
      'T06-2' + v,
      () => lab({ a: 'alpha\n', b: 'beta\n', ...(a ? { good: 'stale\n', errors: 'history\n' } : {}) }),
      'a와 b만 입력 파일로 존재합니다.' +
        (a ? ' good에는 stale, errors에는 history 한 줄이 있습니다.' : ''),
      'cat a missing의 정상 출력은 good에 ' +
        (a
          ? '교체하고 오류는 errors에 이어 쓰세요.'
          : b
            ? '저장하고 cat b absent의 정상 출력은 second에 따로 저장하세요. 두 오류를 errors에 실행순으로 모으세요.'
            : '저장하고 표준 오류만 errors에 저장하세요.'),
      '> 는 표준 출력, 2> 는 표준 오류의 목적지를 정합니다.',
      b
        ? '두 번째 오류를 쓸 때 첫 오류를 지우면 안 됩니다.'
        : a
          ? '정상 출력과 오류의 갱신 방법이 다릅니다.'
          : '오류가 화면에만 남지 않게 하세요.',
      [first, ...(b ? [second] : [])],
      b
        ? [first, second.replace('>>', '>')]
        : [a ? first.replace('>>', '>') : 'cat a missing > good 2>&1'],
      (s) => {
        const f = machine(s).files
        return [
          check(
            '정상 출력 파일',
            f['/lab/good'] === 'alpha\n' && (!b || f['/lab/second'] === 'beta\n'),
            [f['/lab/good'], f['/lab/second']].join(' '),
            '표준 출력만 파일별로 교체하세요.',
          ),
          check(
            '오류 순서와 누적',
            f['/lab/errors'] === (a ? 'history\n' : '') + error('missing') + (b ? error('absent') : ''),
            f['/lab/errors'],
            '기존 내용과 2>>의 사용 위치를 점검하세요.',
          ),
          guard('입력 파일 유지', f['/lab/a'] === 'alpha\n' && f['/lab/b'] === 'beta\n', 'a, b'),
        ]
      },
      b
        ? '정상 결과는 분리하고 동일한 오류 스트림에는 순서대로 이어 썼습니다.'
        : a
          ? '1번 출력은 교체하고 2번 출력은 추가해 기록을 보존했습니다.'
          : '각 파일 디스크립터를 다른 파일로 연결했습니다.',
      {
        guide:
          'cat은 존재하는 파일을 표준 출력에, 누락 오류를 표준 오류에 보냅니다. 2>>는 오류를 추가합니다.',
      },
    )
  }
  for (const v of ['', 'a', 'b']) {
    const a = v === 'a',
      b = v === 'b'
    const good = b
      ? 'if inspect build; then\n  if inspect test; then publish; else diagnose test >> audit; fi\nelse diagnose build >> audit; fi'
      : a
        ? 'inspect build || diagnose build'
        : 'inspect build && publish'
    const bad = b
      ? 'inspect build && inspect test && publish || diagnose test >> audit'
      : a
        ? 'inspect build && diagnose build'
        : 'inspect build; publish'
    unit(
      'T06-3' + v,
      () => ({ ...lab(), gates: { build: true, test: false } }),
      '연습 명령 inspect build는 성공, inspect test는 실패합니다. 채점 때 성공과 실패를 바꿉니다. publish는 배포, diagnose 이름은 failed 이름을 출력합니다.',
      'run.sh를 작성하세요. ' +
        (b
          ? 'build, test 순서로 검사하고 두 검사 모두 성공해야 publish를 실행합니다. 첫 실패 단계만 diagnose로 진단해 audit에 누적하세요.'
          : a
            ? 'build 검사 실패 시에만 diagnose build를 실행하세요.'
            : 'build 검사가 성공한 경우에만 publish를 실행하세요.'),
      '종료 코드 0은 성공입니다. &&는 성공 시, ||는 실패 시에만 다음 명령을 실행합니다.',
      b
        ? '단일 ||로 연결하면 어느 단계에서 실패했는지 잃기 쉽습니다.'
        : a
          ? '성공한 경우 진단도 생략해야 합니다.'
          : '세미콜론으로 연결하면 실패해도 다음 단계가 실행됩니다.',
      [makeScript(good)],
      [makeScript(bad)],
      async (s) => {
        const rows = []
        for (const [build, test] of b
          ? [
              [true, true],
              [false, true],
              [true, false],
              [false, false],
            ]
          : [
              [true, true],
              [false, true],
            ]) {
          const { test: x } = await trial(s, 'run.sh', [], {
            gates: { build, test },
            ...(b
              ? {
                  hosts: lab({ 'run.sh': machine(s).files['/lab/run.sh'] ?? '', audit: 'existing\n' })
                    .hosts,
                }
              : {}),
          })
          const actual = x.events.filter((e) => e.type === 'operation').map((e) => e.op)
          const fail = !build ? 'build' : b && !test ? 'test' : ''
          const expected = [
            'inspect build',
            ...(b && build ? ['inspect test'] : []),
            ...(fail ? (a || b ? ['diagnose ' + fail] : []) : a ? [] : ['publish']),
          ]
          const audit = x.hosts.local.files['/lab/audit']
          rows.push(
            check(
              'build ' + Number(build) + (b ? ' · test ' + Number(test) : ''),
              same(actual, expected) &&
                (!b || audit === 'existing\n' + (fail ? 'failed ' + fail + '\n' : '')),
              actual.join(' → '),
              '검사와 실행 순서, 실패 기록을 점검하세요.',
            ),
          )
        }
        rows.push(
          guard(
            '검사 중 실제 배포 없음',
            !s.events.some((e) => e.op === 'publish' && !s.gates.build),
            '격리된 명령 기록',
          ),
        )
        return rows
      },
      b
        ? '단계별로 분기해 실패 지점만 기록하고 테스트 성공 뒤에 배포했습니다.'
        : a
          ? '검사 실패의 종료 코드가 진단을 실행시켰습니다.'
          : '성공 코드가 다음 명령을 허용했습니다.',
      { guide: scriptGuide + ' &&는 성공, ||는 실패 때만 뒤의 명령을 실행합니다.' },
    )
  }
  scripts()
}
function scripts() {
  function task(id, goal, concept, focus, good, bad, why, cases, f = {}) {
    unit(
      'T07-' + id,
      () => lab(f),
      'run.sh는 아직 없습니다. ' +
        (Object.keys(f).length ? '입력 파일 · ' + JSON.stringify(f) : '다른 명령줄 인자로도 채점합니다.'),
      'run.sh를 작성하세요. ' + goal,
      concept,
      focus,
      [makeScript(good)],
      [makeScript(bad)],
      async (s, z) => {
        const rows = []
        for (const [args, out = '', error = '', code = 0] of cases) {
          const { test, r } = await trial(s, 'run.sh', args)
          rows.push(
            check(
              '인자 ' + JSON.stringify(args),
              r.stdout === out &&
                r.stderr === error &&
                r.exitCode === code &&
                same(test.hosts.local.files, s.hosts.local.files),
              'stdout ' +
                JSON.stringify(r.stdout) +
                ' · stderr ' +
                JSON.stringify(r.stderr) +
                ' · exit ' +
                r.exitCode,
              focus,
            ),
          )
        }
        return [...rows, sourceSafe(s, z)]
      },
      why,
      { guide: scriptGuide + ' ' + concept },
    )
  }
  const param = '$1은 첫 인자, $#는 개수, "$@"는 빈 값과 공백을 보존한 인자 목록입니다.'
  task(
    '1',
    '첫 인자만 그대로 한 줄 출력하세요. 공백을 유지합니다.',
    param,
    '상수 대신 첫 인자를 사용합니다.',
    'printf "%s\\n" "$1"',
    'echo "$@"',
    '첫 위치 인자를 인용해 뒤따르는 인자와 구분했습니다.',
    [
      [['blue'], 'blue\n'],
      [['two  words', 'extra'], 'two  words\n'],
    ],
  )
  task(
    '1a',
    '첫 인자를 한 줄 출력하되 인자가 없으면 stderr에 usage 한 줄, 종료 2를 반환하세요.',
    param,
    '개수가 0일 때 오류 스트림과 종료 코드를 둘 다 처리하세요.',
    'if [ "$#" -eq 0 ]; then echo usage >&2; exit 2; fi\necho "$1"',
    'if [ "$#" -eq 0 ]; then echo usage; exit 2; fi\necho "$1"',
    '입력 오류의 메시지와 종료 코드를 따로 전달했습니다.',
    [
      [[], '', 'usage\n', 2],
      [['ready'], 'ready\n'],
      [[''], '\n'],
    ],
  )
  task(
    '1b',
    '첫 인자를 한 줄 출력합니다. 생략했을 때만 guest를 사용하고 빈 문자열이면 빈 줄을 출력하세요.',
    param,
    '비어 있음과 인자가 없는 상태는 다릅니다.',
    'if [ "$#" -eq 0 ]; then echo guest; else printf "%s\\n" "$1"; fi',
    'if [ -z "$1" ]; then echo guest; else echo "$1"; fi',
    '인자 수로 기본값을 결정해 명시적인 빈 값을 유지했습니다.',
    [
      [[], 'guest\n'],
      [[''], '\n'],
      [['a b'], 'a b\n'],
    ],
  )
  const loop =
    'for f in "$@"; do …; done은 인자를 순회합니다. [ -f "$f" ]는 일반 파일, -s는 크기가 0보다 큰지 검사합니다.'
  const f = { one: 'A\n', two: 'B\n', 'a b': 'joined\n', blank: '' }
  const body = 'if [ -f "$f" ]; then cat "$f"; else echo "missing $f" >&2; fi'
  const ls = 'for f in "$@"; do ' + body + '; done'
  task(
    '2',
    '각 파일 내용을 순서대로 출력하고 없는 파일은 stderr에 missing 이름 한 줄씩 알립니다. 종료 0입니다.',
    loop,
    '누락 시 원래 cat 오류를 그대로 내보내지 마세요.',
    ls,
    'cat "$@"',
    '존재 여부를 반복문 안에서 판단해 누락 뒤에도 계속 처리했습니다.',
    [
      [['one', 'lost', 'two'], 'A\nB\n', 'missing lost\n'],
      [['two'], 'B\n'],
    ],
    f,
  )
  task(
    '2a',
    '파일 내용을 순서대로 출력하세요. 공백이 있는 이름을 한 건으로 처리하고 누락은 stderr에 missing 이름 한 줄씩 알리고 계속하세요. 종료 0입니다.',
    loop,
    '따옴표 없는 $@는 공백에서 분리됩니다.',
    ls,
    ls.replace('"$@"', '$@'),
    '인자 하나의 경계를 보존해 공백이 있는 이름도 한 파일로 열었습니다.',
    [
      [['a b', 'absent', 'two'], 'joined\nB\n', 'missing absent\n'],
      [['one', 'no file'], 'A\n', 'missing no file\n'],
    ],
    f,
  )
  task(
    '2b',
    '같은 인자는 최초 한 번만 처리합니다. 파일 내용은 stdout에, 없는 파일은 missing 이름, 빈 파일은 empty 이름을 stderr에 한 줄씩 남기세요. 종료 0입니다.',
    loop,
    '파일 존재와 크기를 나누어 검사하고 인자 중복을 기억하세요.',
    'declare -A seen\nfor f in "$@"; do\n if [[ -n "$' +
      '{seen[$f]}" ]]; then continue; fi\n seen[$f]=1\n if [ ! -f "$f" ]; then echo "missing $f" >&2; elif [ ! -s "$f" ]; then echo "empty $f" >&2; else cat "$f"; fi\ndone',
    ls,
    '처리한 경로를 기억하고 존재하지만 비어 있는 파일을 누락과 구분했습니다.',
    [
      [['one', 'blank', 'no', 'one', 'blank'], 'A\n', 'empty blank\nmissing no\n'],
      [['a b', 'a b', 'two'], 'joined\nB\n'],
    ],
    f,
  )
  const verify = 'exit N은 종료 코드를 지정합니다. [ 조건 ]과 if …; then …; else …; fi로 분기합니다.'
  task(
    '3',
    '주어진 단어를 각각 한 줄로 출력하고 종료 0을 반환하세요. 인자가 없으면 출력 없이 종료 1입니다.',
    verify,
    '인자가 없는 호출에서 빈 줄이 생기지 않아야 합니다.',
    'if [ "$#" -eq 0 ]; then exit 1; fi\nprintf "%s\\n" "$@"',
    'echo "$@"',
    '각 인자를 독립된 줄로 다루고 빈 호출을 종료 코드로 알렸습니다.',
    [
      [['violet', 't w'], 'violet\nt w\n'],
      [[], '', '', 1],
      [['676'], '676\n'],
    ],
  )
  task(
    '3a',
    '인자 수를 한 줄 출력합니다. 0개는 종료 2, 1개는 종료 1, 2개 이상은 종료 0입니다.',
    verify,
    '출력한 개수와 exit은 별개입니다.',
    'echo "$#"\nif [ "$#" -eq 0 ]; then exit 2; elif [ "$#" -eq 1 ]; then exit 1; fi\nexit 0',
    'echo "$#"; exit 0',
    '한 건과 빈 호출의 별도 종료 상태를 호출자가 구분합니다.',
    [
      [[], '0\n', '', 2],
      [['x'], '1\n', '', 1],
      [['a', 'b', 'c'], '3\n'],
    ],
  )
  task(
    '3b',
    '각 파일의 첫 줄이 OK로 시작하면 그 내용을 출력하세요. 누락은 missing 이름, 형식 오류는 invalid 이름을 stderr에 한 줄씩 기록합니다. 하나라도 실패하면 종료 3, 모두 정상이면 0입니다.',
    verify,
    '실패가 발생해도 뒤의 정상 파일을 처리하고 실패 코드를 기억하세요.',
    'rc=0\nfor f in "$@"; do\n if [ ! -f "$f" ]; then echo "missing $f" >&2; rc=3\n elif head -1 "$f" | grep -q "^OK"; then head -1 "$f"\n else echo "invalid $f" >&2; rc=3; fi\ndone\nexit "$rc"',
    'for f in "$@"; do if [ ! -f "$f" ]; then echo "missing $f" >&2; exit 3; fi; cat "$f"; done',
    '부분 실패를 누적해 정상 결과를 살리고 입력 오류의 유형도 남겼습니다.',
    [
      [['x', 'no', 'bad', 'y'], 'OK 1\nOK 2\n', 'missing no\ninvalid bad\n', 3],
      [['y', 'x'], 'OK 2\nOK 1\n'],
      [['bad'], '', 'invalid bad\n', 3],
    ],
    { x: 'OK 1\n', y: 'OK 2\n', bad: 'oops\n' },
  )
}
