import { course, file, protectedFiles } from './track.js'
import { check, guard } from './course.js'
import { input } from './runtime.js'
import { lab } from './model.js'
import { makeScript, scriptGuide } from './automation.js'

const execute = 'bash run.sh'
const contents = (s) => (s ? s + '\n' : '')
const lines = (s) => s.replaceAll(',', '\n')
const start = ({ source, sample, starter, test }) => {
  const s = lab({
    [test ? 'target.sh' : 'data']: contents(sample),
    ...(starter ? { 'run.sh': contents(starter) } : {}),
    note: 'original\n',
  })
  s.hosts.local.mutable = ['/lab/run.sh']
  s.brief =
    source +
    ' ' +
    (starter
      ? '오류가 있는 run.sh가 있습니다. 수정하세요. '
      : test
        ? 'target.sh를 검사할 run.sh를 작성하세요. '
        : 'data를 읽는 run.sh를 작성하세요. ') +
    scriptGuide +
    ' 저장한 뒤 bash run.sh로 실행하세요. 입력 파일과 note는 그대로 두세요.'
  s.panel = {
    title: test ? '검사 대상 · target.sh' : '공개 입력 · data',
    rows: sample.split('\n').map((line, i) => [String(i + 1), line]),
  }
  return s
}
const row = (skill, flags, concept, source, ...rows) => [
  skill,
  flags,
  concept,
  rows.map(([task, code, fixtures, options = {}]) => {
    const [title, goal] = task.split('|')
    const { starter, test, repeat } = options
    const solution = [makeScript(code), execute]
    const wrong = starter ? [execute] : [makeScript(test ? 'exit 0' : 'cat data'), execute]
    const cases = fixtures.map(([sample, expected = '', status = 0]) => ({
      sample: test ? sample : lines(sample),
      expected: contents(lines(expected)),
      status,
    }))
    const example = cases[0]
    return [
      title,
      goal + ' run.sh를 저장하고 bash run.sh로 실행하세요.',
      solution,
      wrong,
      async (s) => {
        const script = file(s, 'run.sh')
        const trial = s.events.findLast(
          (e) => e.type === 'run' && e.name === 'bash' && e.args[0] === 'run.sh',
        )
        const ran = !!trial && trial.code === example.status && trial.out === example.expected
        const ret = [
          check(
            '공개 입력 실행',
            ran,
            trial ? 'exit ' + trial.code + ' · ' + trial.out : '실행 전',
            '현재 파일을 bash run.sh로 실행하고 출력 형식과 종료값을 확인하세요.',
          ),
        ]
        if (!script || !ran) return ret
        for (const [i, c] of cases.entries()) {
          const v = start({ source, sample: c.sample, test })
          v.hosts.local.files['/lab/run.sh'] = script
          const clean = structuredClone(v)
          const label = test
            ? i
              ? '결함 ' + i + ' 검출'
              : '정상 구현 통과'
            : i
              ? '추가 입력 ' + i
              : '저장한 코드 재실행'
          for (let n = 0; n < (repeat ? 2 : 1); n++) {
            const r = await input(v, execute)
            const ok =
              r.exitCode === c.status &&
              r.stdout === c.expected &&
              (!repeat || file(v, 'result') === c.expected)
            ret.push(
              check(
                label + (n ? ' · 다시 실행' : ''),
                ok,
                'exit ' + r.exitCode + ' · ' + (r.stderr || r.stdout || '출력 없음').slice(0, 150),
                test
                  ? '정상 구현은 0, 결함이 있으면 1로 끝내세요.'
                  : '다른 입력에서도 처리되는지와 줄바꿈, 종료 상태를 점검하세요.',
              ),
            )
            ret.push(
              guard(
                '검사 입력 보존',
                protectedFiles(v, clean).pass && file(v, 'run.sh') === script,
                '격리된 복사본',
                '실행 중 원본과 스크립트를 바꾸지 마세요.',
              ),
            )
            if (!ok) return ret
          }
        }
        return ret
      },
      { source, sample: example.sample, starter, test },
      concept,
      title + ' 실습을 마쳤습니다. ' + concept,
    ]
  }),
]
const awk = (body, tail = '') => "awk '" + body + "' data" + tail
const samples = (a, b, c) => [a, b, c]
const mapCases = (input, output) => input.map((x, i) => [x, output[i]])
const records = ['A 5,B 2,A 7,C 2', 'B 3,B 6,D 1,B 2', 'X 7']
const nums = ['8,3,5,3,9', '-4,-3,-9,-7', '0,0,0']
const ops = ['+ A,+ B,-,+ C,-', '-,+ Z,-,-', '+ D,+ E,+ F,-,-,-']
const matrix = ['1 5,2 0,3 -2,4 9', '7 1,9 0,8 -1', '5 0']
const logs = [
  't1 GET 200 40,t2 POST 500 320,t1 DB 200 110,t3 GET 404 25',
  't4 GET 502 500,t4 DB 503 100,t5 GET 200 15',
  't1 GET 200 12',
]
const monitor =
  'data의 각 행은 추적ID, 작업, 상태코드, 소요 밀리초입니다. 각 행의 소요 시간은 겹치지 않습니다.'
const classify = (label, description, target, mutants, inputs, answers) => {
  const checks = inputs.map(
    (x, i) => '[ "$(bash target.sh ' + x + ')" = "' + answers[i] + '" ] || exit 1',
  )
  return [
    label +
      '|' +
      description +
      ' 정상 구현은 0, 하나라도 잘못된 구현은 1로 끝내세요. 표준 출력은 비워 두세요.',
    checks.join('\n') + '\nexit 0',
    [[target], ...mutants.map((m) => [m, '', 1])],
    { test: true },
  ]
}
const branching = (cond, yes, no) =>
  'if [ ' + cond + ' ]; then echo ' + yes + '; else echo ' + no + '; fi'
const branchTests = (task, desc, rule, bad, inputs, answers) =>
  classify(
    task,
    desc,
    branching(rule, 'YES', 'NO'),
    [...bad.map((x) => branching(x, 'YES', 'NO')), 'echo NO', 'echo YES'],
    inputs,
    answers,
  )
const levels = [
  [
    '초급',
    '순회와 경계값',
    'awk에서 조건, 누적과 출력을 연결한다',
    [
      row(
        '조건과 변환',
        'awk · 비교 연산 · 필터',
        '필터 조건을 먼저 적용한 뒤 필요한 열만 변환합니다.',
        'data의 각 행은 id와 정수 값입니다.',
        [
          '양수 선별|값이 양수인 행의 id만 원래 순서로 한 줄씩 출력하세요.',
          awk('$2>0 {print $1}'),
          mapCases(matrix, ['1,4', '7', '']),
        ],
        [
          '0과 음수 분리|값이 0 이하인 행은 id와 값의 절댓값을 공백으로 나눠 한 줄씩 출력하세요.',
          awk('$2<=0 {print $1,0-$2}'),
          mapCases(matrix, ['2 0,3 2', '9 0,8 1', '5 0']),
        ],
        [
          '분기별 라벨|모든 행에 대해 id와 양수 POS, 음수 NEG, 0 ZERO를 공백으로 나눠 출력하세요.',
          awk('{if($2>0) v="POS"; else if($2<0) v="NEG"; else v="ZERO"; print $1,v}'),
          mapCases(matrix, ['1 POS,2 ZERO,3 NEG,4 POS', '7 POS,9 ZERO,8 NEG', '5 ZERO']),
        ],
      ),
      row(
        '한 번의 순회',
        'awk · NR · END · 최댓값',
        '음수만 있는 입력을 고려해 극값을 첫 행에서 초기화합니다.',
        'data에는 한 줄에 정수 하나가 있습니다. 한 행 이상입니다.',
        [
          '개수와 합|전체 개수와 합을 공백으로 구분해 한 줄로 출력하세요.',
          awk('{s+=$1} END{print NR,s}'),
          mapCases(nums, ['5 28', '4 -23', '3 0']),
        ],
        [
          '최솟값과 최댓값|최솟값과 최댓값을 한 줄에 공백으로 구분해 출력하세요.',
          awk('NR==1{a=b=$1} $1<a{a=$1} $1>b{b=$1} END{print a,b}'),
          mapCases(nums, ['3 9', '-9 -3', '0 0']),
        ],
        [
          '최대 위치|최댓값과 그 값이 처음 나온 줄 번호를 공백으로 구분해 출력하세요.',
          awk('NR==1||$1>m{m=$1;i=NR} END{print m,i}'),
          mapCases(nums, ['9 5', '-3 2', '0 1']),
        ],
      ),
      row(
        '입력 유효성',
        'awk · 정규식 · NF · exit',
        '행 전체가 조건을 만족해야 유효합니다. 오류가 있으면 종료 코드로 호출자에게 전달할 수 있습니다.',
        'data는 코드와 수량을 받습니다. 코드는 영문 대문자만, 수량은 양의 정수만 허용하며 앞자리 0은 금지합니다.',
        [
          '잘못된 줄 번호|필드가 두 개가 아니거나 코드나 수량이 잘못된 줄 번호를 한 줄씩 출력하세요.',
          awk('NF!=2||$1!~/^[A-Z]+$/||$2!~/^[1-9][0-9]*$/{print NR}'),
          samples(['A 1,b 2,X 0,Y 3 x', '2,3,4'], ['Z 02,OK 10', '1'], ['AB 1', '']),
        ],
        [
          '유효한 자료만 합산|유효한 행의 개수와 수량 합을 공백으로 구분해 한 줄로 출력하세요.',
          awk('NF==2&&$1~/^[A-Z]+$/&&$2~/^[1-9][0-9]*$/{n++;s+=$2} END{print n+0,s+0}'),
          samples(['A 1,b 2,X 0,Y 3 x', '1 1'], ['Z 02,OK 10', '1 10'], ['A -1', '0 0']),
        ],
        [
          '첫 오류에서 중지|첫 오류의 줄 번호만 출력하고 종료 코드 2로 중지하세요. 모두 유효하면 OK를 출력하고 0으로 끝내세요.',
          awk(
            'NF!=2||$1!~/^[A-Z]+$/||$2!~/^[1-9][0-9]*$/{bad=1;print NR;exit 2} END{if(!bad) print "OK"}',
          ),
          samples(['A 1,b 2,X 0', '2', 2], ['Z 02,OK 10', '1', 2], ['AB 1,C 2', 'OK']),
        ],
      ),
    ],
  ],
  [
    '중급',
    '자료구조와 처리 순서',
    '키별 집계와 스택, 큐의 차이를 구현한다',
    [
      row(
        '연관 배열과 집합',
        'awk · 배열 · 중복 제거 · 키별 집계',
        '키로 직접 접근하면 이전 행을 다시 전부 탐색할 필요가 없습니다. 키 순서가 필요하면 정렬합니다.',
        'data의 각 행은 대문자 코드와 양의 정수입니다.',
        [
          '처음 등장한 키|고유 코드를 처음 나온 순서로 한 줄에 하나씩 출력하세요.',
          awk('!seen[$1]++{print $1}'),
          mapCases(records, ['A,B,C', 'B,D', 'X']),
        ],
        [
          '누적 사전|코드와 그 코드의 누적 합을 매 행 처리 직후 공백으로 나눠 출력하세요.',
          awk('{s[$1]+=$2; print $1,s[$1]}'),
          mapCases(records, ['A 5,B 2,A 12,C 2', 'B 3,B 9,D 1,B 11', 'X 7']),
        ],
        [
          '중복 키 통계|두 번 이상 나온 코드만 코드, 횟수, 총합 순으로 한 줄씩 공백으로 구분해 코드순 출력하세요.',
          awk('{s[$1]+=$2;n[$1]++} END{for(k in n) if(n[k]>1)print k,n[k],s[k]}', ' | sort'),
          mapCases(records, ['A 2 12', 'B 3 11', '']),
        ],
      ),
      row(
        '스택과 큐',
        'awk · LIFO · FIFO · 배열 인덱스',
        '스택은 가장 최근 값, 큐는 가장 오래된 값을 꺼냅니다. 빈 상태에서 꺼내면 크기를 바꾸지 않습니다.',
        'data에서 + 값은 추가, - 는 꺼내기입니다.',
        [
          '작업 취소 스택|각 -에서 마지막에 추가한 값을 꺼내 출력하고 비었으면 EMPTY를 출력하세요.',
          awk('$1=="+"{n++;a[n]=$2} $1=="-"{if(n){print a[n];n--}else print "EMPTY"}'),
          mapCases(ops, ['B,C', 'EMPTY,Z,EMPTY', 'F,E,D']),
        ],
        [
          '도착 순서 큐|각 -에서 가장 먼저 들어온 값을 꺼내 출력하고 비었으면 EMPTY를 출력하세요.',
          awk('$1=="+"{t++;a[t]=$2} $1=="-"{if(h<t){h++;print a[h]}else print "EMPTY"}'),
          mapCases(ops, ['A,B', 'EMPTY,Z,EMPTY', 'D,E,F']),
        ],
        [
          '최대 적체와 빈 요청|처리 중 대기 항목 수의 최댓값과 빈 상태에서 꺼내기를 요청한 횟수를 공백으로 나눠 한 줄로 출력하세요.',
          awk('$1=="+"{n++;if(n>m)m=n} $1=="-"{if(n)n--;else e++} END{print m+0,e+0}'),
          mapCases(ops, ['2 0', '1 2', '3 0']),
        ],
      ),
      row(
        '정렬과 상위 선택',
        'sort -k · head · top K · 동률 처리',
        '숫자 정렬과 문자열 정렬을 구분하고 동률일 때 두 번째 키를 정합니다.',
        'data의 행은 대문자 코드와 양의 정수입니다.',
        [
          '수치 역순|값이 큰 행부터 출력하고 동률은 코드 오름차순으로 정렬하세요.',
          'sort -k2,2nr -k1,1 data',
          samples(['C 2,B 2,A 10', 'A 10,B 2,C 2'], ['Z 3,D 11', 'D 11,Z 3'], ['F 5', 'F 5']),
        ],
        [
          '그룹별 최대|코드별 최댓값을 구해 코드와 최댓값을 공백으로 나눠 코드순으로 출력하세요.',
          awk('$2>m[$1]{m[$1]=$2} END{for(k in m) print k,m[k]}', ' | sort'),
          mapCases(records, ['A 7,B 2,C 2', 'B 6,D 1', 'X 7']),
        ],
        [
          '합계 상위 두 그룹|코드와 합계를 한 줄씩 출력하되 합계 내림차순, 동률은 코드순으로 최대 두 그룹만 출력하세요.',
          awk('{s[$1]+=$2} END{for(k in s) print k,s[k]}', ' | sort -k2,2nr -k1,1 | head -n 2'),
          mapCases(records, ['A 12,B 2', 'B 11,D 1', 'X 7']),
        ],
      ),
    ],
  ],
  [
    '중급',
    '자동 테스트와 결함 검출',
    '정상 구현은 통과시키고 오류가 있는 여러 구현을 검출한다',
    [
      row(
        '경계값 테스트',
        'bash · test · 경계값 · exit',
        '바로 아래, 경계, 바로 위에 있는 입력을 함께 시험하세요.',
        'bash target.sh 정수는 조건을 만족하면 YES, 아니면 NO를 출력합니다.',
        branchTests(
          '이상 조건',
          '10 이상인지 판정하는 구현을 검사하세요.',
          '"$1" -ge 10',
          ['"$1" -gt 10', '"$1" -ge 9'],
          [9, 10, 11],
          ['NO', 'YES', 'YES'],
        ),
        branchTests(
          '미만 조건',
          '0 미만인지 판정하는 구현을 검사하세요.',
          '"$1" -lt 0',
          ['"$1" -le 0', '"$1" -lt -1'],
          [-1, 0, 1],
          ['YES', 'NO', 'NO'],
        ),
        branchTests(
          '절댓값 경계',
          '절댓값이 3 이하인지 판정하는 구현을 검사하세요.',
          '"$1" -ge -3 ] && [ "$1" -le 3',
          ['"$1" -ge -3', '"$1" -le 3', '"$1" -gt -3 ] && [ "$1" -lt 3'],
          [-4, -3, 0, 3, 4],
          ['NO', 'YES', 'YES', 'YES', 'NO'],
        ),
      ),
      row(
        '문자열과 인자',
        '인용 · 빈 문자열 · 인자 수 · 회귀 테스트',
        '공백을 포함하는 값 한 개와 여러 개의 인자를 구별하세요.',
        'bash target.sh에 인자를 전달해 YES 또는 NO 출력을 검사합니다.',
        branchTests(
          '빈 문자열 확인',
          '첫 인자의 길이가 0인지 판정합니다. 공백 한 칸도 시험하세요.',
          '-z "$1"',
          ['-z $1', '"$1" = " "'],
          ['""', '" "', 'abc'],
          ['YES', 'NO', 'NO'],
        ),
        branchTests(
          '대소문자 검사',
          '첫 인자가 대문자 OK와 같은지 판정합니다.',
          '"$1" = OK',
          ['"$1" = ok', '"$1" != NO'],
          ['OK', 'ok', 'NO'],
          ['YES', 'NO', 'NO'],
        ),
        branchTests(
          '두 인자만 허용',
          '인자가 정확히 두 개인지 판정합니다. 공백이 포함된 인자를 시험하세요.',
          '"$#" -eq 2',
          ['"$#" -ge 2', '"$#" -le 2'],
          ['one', '"a b" c', 'one two three'],
          ['NO', 'YES', 'NO'],
        ),
      ),
      row(
        '연산 검증',
        '산술 확장 · 동등 분할 · 테스트 묶음',
        '교환 가능한 값만 사용하면 연산 순서 오류를 놓칠 수 있습니다.',
        'bash target.sh 정수 정수는 계산한 정수 하나를 출력합니다.',
        classify(
          '부호와 합',
          '두 수의 합을 검사하세요.',
          'echo $(($1 + $2))',
          ['echo $(($1 - $2))', 'echo $1', 'echo 0'],
          ['3 2', '-2 2'],
          ['5', '0'],
        ),
        classify(
          '뺄셈 방향',
          '첫 수에서 둘째 수를 뺀 결과를 검사하세요.',
          'echo $(($1 - $2))',
          ['echo $(($2 - $1))', 'echo $(($1 + $2))', 'echo $1'],
          ['2 4', '-2 -3'],
          ['-2', '1'],
        ),
        classify(
          '나머지 연산',
          '첫 수를 둘째 수로 나눈 나머지를 검사하세요. 입력은 양수입니다.',
          'echo $(($1 % $2))',
          ['echo $(($1 / $2))', 'echo $(($2 % $1))', 'echo 0'],
          ['8 3', '5 7', '6 2'],
          ['2', '5', '0'],
        ),
      ),
    ],
  ],

  [
    '중급',
    '결함 재현과 코드 수정',
    '실패하는 스크립트의 조건과 상태를 수정한다',
    [
      row(
        '비교식 디버깅',
        'bash -x · awk · off-by-one',
        '처음과 마지막, 범위에 걸친 값을 대입해 조건이 한 칸 어긋났는지 확인하세요.',
        'data에는 한 줄에 정수 하나가 있습니다.',
        [
          '하한 포함|3 이상인 값만 입력 순으로 한 줄씩 출력하도록 수정하세요.',
          awk('$1>=3'),
          mapCases(nums, ['8,3,5,3,9', '', '']),
          { starter: awk('$1>3') },
        ],
        [
          '구간 양끝|0 이상 5 미만만 입력 순으로 한 줄씩 출력하도록 수정하세요.',
          awk('$1>=0 && $1<5'),
          mapCases(nums, ['3,3', '', '0,0,0']),
          { starter: awk('$1>=0 && $1<=5') },
        ],
        [
          '첫 행 포함|모든 정수의 평균을 소수점 아래 한 자리까지 한 줄로 출력하도록 수정하세요.',
          awk('{s+=$1} END{printf "%.1f\n",s/NR}'),
          mapCases(nums, ['5.6', '-5.8', '0.0']),
          { starter: awk('NR>1{s+=$1} END{printf "%.1f\n",s/NR}') },
        ],
      ),
      row(
        '상태 초기화',
        'awk · 누적기 · 초기값 · 그룹 전환',
        '누적 범위가 전체인지, 같은 키가 연속하는 구간인지, 같은 키의 모든 행인지 구별합니다.',
        'data의 각 행은 코드와 양의 정수입니다.',
        [
          '합계가 덮어써진 경우|전체 값의 합 한 개를 출력하도록 수정하세요.',
          awk('{s+=$2} END{print s}'),
          mapCases(records, ['16', '12', '7']),
          { starter: awk('{s=$2} END{print s}') },
        ],
        [
          '키별 마지막 값|키마다 최종 값만 남겨 코드와 값을 공백으로 나누고 코드순으로 출력하세요.',
          awk('{s[$1]=$2} END{for(k in s)print k,s[k]}', ' | sort'),
          mapCases(records, ['A 7,B 2,C 2', 'B 2,D 1', 'X 7']),
          { starter: awk('{s[$1]+=$2} END{for(k in s)print k,s[k]}', ' | sort') },
        ],
        [
          '연속 구간 합계|같은 키가 연속하는 구간마다 코드와 합계를 공백으로 나눠 구간 순서대로 출력하세요. 마지막 구간도 포함하세요.',
          awk('NR>1&&k!=$1{print k,s;s=0} {k=$1;s+=$2} END{print k,s}'),
          mapCases(records, ['A 5,B 2,A 7,C 2', 'B 9,D 1,B 2', 'X 7']),
          { starter: awk('NR>1&&k!=$1{print k,s;s=0} {k=$1;s+=$2}') },
        ],
      ),
      row(
        '오류 전파',
        'grep -q · 종료 상태 · 파이프라인 · exit',
        '마지막 명령이 앞 단계 실패를 숨길 수 있습니다. 상태를 검사하고 성공과 실패 경로를 나눕니다.',
        'data에는 한 줄마다 OK, WARN, ERROR 중 하나가 있습니다.',
        [
          '오류 감지|ERROR 행이 있으면 FAIL과 종료 1, 없으면 PASS와 종료 0을 반환하세요.',
          'if grep -qx ERROR data; then echo FAIL; exit 1; fi\necho PASS',
          samples(['OK,ERROR', 'FAIL', 1], ['WARN,OK', 'PASS'], ['ERROR,ERROR', 'FAIL', 1]),
          { starter: 'grep ERROR data\necho PASS' },
        ],
        [
          '경고 수 반환|WARN 행 수를 출력하세요. 일치가 없어도 정상 종료해야 합니다.',
          awk('$1=="WARN"{n++} END{print n+0}'),
          samples(['OK,OK', '0'], ['WARN,WARN,ERROR', '2'], ['ERROR', '0']),
          { starter: 'grep -c WARN data' },
        ],
        [
          '가장 높은 심각도|ERROR가 있으면 ERROR와 종료 2, 그 외 WARN이 있으면 WARN과 종료 1, 모두 OK면 OK와 종료 0을 반환하세요.',
          'if grep -qx ERROR data; then echo ERROR; exit 2; fi\nif grep -qx WARN data; then echo WARN; exit 1; fi\necho OK',
          samples(['WARN,ERROR', 'ERROR', 2], ['WARN,OK', 'WARN', 1], ['OK', 'OK']),
          { starter: 'head -n 1 data' },
        ],
      ),
    ],
  ],
  [
    '고급',
    '관측성과 정보 최소화',
    '추적 ID로 요청을 묶고 지연, 실패, 출력 범위를 판단한다',
    [
      row(
        '추적 ID 상관 분석',
        'trace ID · awk · 연관 배열',
        '같은 요청의 단계가 떨어져 기록될 수 있습니다. 줄 위치가 아닌 요청 ID로 모읍니다.',
        monitor,
        [
          '요청별 비용|추적ID와 누적 밀리초를 공백으로 나눠 ID순으로 출력하세요.',
          awk('{s[$1]+=$4} END{for(k in s) print k,s[k]}', ' | sort'),
          mapCases(logs, ['t1 150,t2 320,t3 25', 't4 600,t5 15', 't1 12']),
        ],
        [
          '실패 요청만|500 이상 상태가 한 번이라도 있는 추적ID를 중복 없이 ID순으로 한 줄씩 출력하세요.',
          awk('$3>=500{print $1}', ' | sort -u'),
          mapCases(logs, ['t2', 't4', '']),
        ],
        [
          '가장 느린 요청|전체 단계를 합산한 시간이 가장 큰 추적ID와 합계를 공백으로 나눠 한 줄로 출력하세요. 동률은 ID가 앞선 한 건입니다.',
          awk('{s[$1]+=$4} END{for(k in s) print k,s[k]}', ' | sort -k2,2nr -k1,1 | head -n 1'),
          mapCases(logs, ['t2 320', 't4 600', 't1 12']),
        ],
      ),
      row(
        '서비스 지표',
        'SLI · 오류율 · 임계값 · awk',
        '분모와 집계 단위를 먼저 정합니다. 이 과제의 기준은 개별 단계 한 행입니다.',
        monitor,
        [
          '오류율 산출|전체 중 상태 500 이상인 행의 비율을 백분율로 소수 한 자리까지 숫자만 출력하세요.',
          awk('$3>=500{n++} END{printf "%.1f\n",100*n/NR}'),
          mapCases(logs, ['25.0', '66.7', '0.0']),
        ],
        [
          '지연과 오류 분리|상태 200이면서 100ms 이상인 행 수, 상태 500 이상인 행 수를 이 순서로 공백으로 구분해 출력하세요.',
          awk('$3==200&&$4>=100{n++} $3>=500{m++} END{print n+0,m+0}'),
          mapCases(logs, ['1 1', '0 2', '0 0']),
        ],
        [
          '경보 종료 코드|500 이상인 행이 전체의 절반 이상이면 ALERT를 출력하고 종료 2, 아니면 OK를 출력하고 종료 0으로 끝내세요.',
          awk('$3>=500{n++} END{if(n*2>=NR){print "ALERT";exit 2} print "OK"}'),
          [
            ...mapCases(logs, ['OK', 'ALERT', 'OK']).map((x, i) => [...x, i === 1 ? 2 : 0]),
            ['t7 GET 500 1,t8 GET 200 2', 'ALERT', 2],
          ],
        ],
      ),
      row(
        '로그 최소화',
        'awk · 허용 목록 · 마스킹 · 집계',
        '필요한 필드만 선택하세요. 예상하지 못한 추가 열도 보고서에서 제외합니다.',
        'data의 앞 네 열은 ID, 이름, 이메일, 상태 코드입니다. 뒤에 부가 메모가 올 수 있습니다. 모두 가상 자료입니다.',
        ...['공유용 로그', '메일 주소 가리기', '통계로 대체'].map((t, i) => [
          t +
            '|' +
            [
              '행마다 ID와 상태만 공백으로 구분해 출력하세요.',
              '각 행에서 ID와 이메일의 첫 문자 뒤에 ***를 붙인 값만 공백으로 구분해 출력하세요.',
              '상태별 코드와 횟수만 공백으로 나눠 코드순으로 출력하세요.',
            ][i],
          [
            awk('{print $1,$4}'),
            awk('{print $1,substr($3,1,1)"***"}'),
            awk('{s[$4]++} END{for(k in s) print k,s[k]}', ' | sort'),
          ][i],
          mapCases(
            [
              'u1 Mina m@lab.test 200 ac1,u2 Ian i@lab.test 500',
              'u3 Sol s@lab.test 200 x,u4 Jin j@lab.test 200 y',
              'u8 Ari a@lab.test 404',
            ],
            [
              ['u1 200,u2 500', 'u3 200,u4 200', 'u8 404'],
              ['u1 m***,u2 i***', 'u3 s***,u4 j***', 'u8 a***'],
              ['200 1,500 1', '200 2', '404 1'],
            ][i],
          ),
        ]),
      ),
    ],
  ],
  [
    '고급',
    '배치 자동화와 재실행',
    '검사, 변환, 결과 저장을 반복해도 안전하게 연결한다',
    [
      row(
        '품질 검사 단계',
        'CI · test · awk · exit',
        '후속 단계를 허용할 입력 조건을 먼저 점검하고 실패 코드를 전달합니다.',
        'data는 검사 이름과 상태 PASS 또는 FAIL로 구성됩니다.',
        [
          '단일 검사 통과|test PASS 행이 있으면 READY와 종료 0, 없으면 STOP과 종료 1을 출력하세요.',
          "if grep -qx 'test PASS' data; then echo READY; else echo STOP; exit 1; fi",
          samples(['test PASS,build FAIL', 'READY'], ['test FAIL', 'STOP', 1], ['lint PASS', 'STOP', 1]),
        ],
        [
          '전체 필수 단계 확인|lint와 test에 각각 PASS가 있고 FAIL이 한 줄도 없을 때만 READY와 종료 0, 나머지는 STOP과 종료 1입니다.',
          awk(
            '$1=="lint"{l=1} $1=="test"{t=1} $2=="FAIL"{e=1} END{if(l&&t&&!e)print "READY";else{print "STOP";exit 1}}',
          ),
          [
            ['test PASS,lint PASS', 'READY'],
            ['lint PASS', 'STOP', 1],
            ['lint PASS,test PASS,build FAIL', 'STOP', 1],
          ],
        ],
        [
          '재시도 결과 반영|검사별 마지막 상태만 유효합니다. 최종 실패한 이름을 정렬해 한 줄씩 출력하고 종료 1, 모두 통과하면 READY와 종료 0을 반환하세요.',
          awk('{a[$1]=$2} END{for(k in a)if(a[k]=="FAIL")print k}', ' | sort > failed') +
            '\nif [ -s failed ]; then cat failed; exit 1; fi\necho READY',
          samples(
            ['test FAIL,test PASS', 'READY'],
            ['test FAIL,lint FAIL', 'lint,test', 1],
            ['lint PASS,build FAIL,lint FAIL,lint PASS', 'build', 1],
          ),
        ],
      ),
      row(
        '재개 지점',
        '체크포인트 · 중복 제거 · 정렬',
        '마지막 처리 번호 이하를 제외하고 같은 번호는 한 번만 처리합니다.',
        'data에는 처리할 양의 정수 번호가 한 줄에 하나씩 있습니다. 마지막 처리 번호는 10입니다.',
        ...['다음 번호 모으기', '처리 건수 확인', '다음 묶음 제한'].map((t, i) => [
          t +
            '|10 초과 번호를 중복 제거하고 ' +
            [
              '숫자 오름차순으로 한 줄씩 출력하세요.',
              '개수만 출력하세요.',
              '숫자 오름차순으로 앞의 두 건까지만 한 줄씩 출력하세요.',
            ][i],
          awk('$1>10&&!a[$1]++{print $1}', ' | sort -n' + ['', ' | wc -l', ' | head -n 2'][i]),
          mapCases(
            ['10,11,11,5,100,20', '2,9,10', '22,22,12'],
            [
              ['11,20,100', '', '12,22'],
              ['3', '0', '2'],
              ['11,20', '', '12,22'],
            ][i],
          ),
        ]),
      ),
      row(
        '결과 파일 재생성',
        '멱등성 · 덮어쓰기 · 임시 파일 · mv',
        '이전 결과에 이어 쓰면 재실행 시 값이 중복됩니다. 실습기는 같은 상태에서 두 번 실행해 표준 출력과 result를 대조합니다.',
        'data는 코드와 양의 정수입니다. 같은 스크립트를 두 번 실행해도 result에는 최신 결과 한 벌만 남겨야 합니다.',
        ...['정렬된 고유 키', '최신 값만 발행', '합계 보고서 교체'].map((t, i) => [
          t +
            '|' +
            [
              '코드만 중복 없이 한 줄씩',
              '코드와 마지막 값을 공백으로 나눠 한 줄씩',
              '코드와 값의 합계를 공백으로 나눠 한 줄씩',
            ][i] +
            ' 코드순으로 result에 저장하고 동일한 내용을 출력하세요.',
          [
            awk('{print $1}', ' | sort -u'),
            awk('{v[$1]=$2} END{for(k in v)print k,v[k]}', ' | sort'),
            awk('{v[$1]+=$2} END{for(k in v)print k,v[k]}', ' | sort'),
          ][i] + ' > result.tmp && mv result.tmp result && cat result',
          mapCases(
            records,
            [
              ['A,B,C', 'B,D', 'X'],
              ['A 7,B 2,C 2', 'B 2,D 1', 'X 7'],
              ['A 12,B 2,C 2', 'B 11,D 1', 'X 7'],
            ][i],
          ),
          { repeat: true },
        ]),
      ),
    ],
  ],
]
export function programming() {
  return course({ code: 'T', name: 'terminal', firstLevel: 23, start, levels })
}
