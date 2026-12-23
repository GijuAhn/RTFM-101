import { lab, machine } from './model.js'
import { check, ran } from './course.js'
import { exercise as task, report, untouched } from './option-common.js'
const payload =
  '[{"name":"api","ready":true,"port":80},{"name":"job","ready":false,"port":20},{"name":"web","ready":true,"port":90}]\n'
const api = () => ({
  ...lab({ notice: 'retain\n' }),
  responses: {
    'https://api.test/status': { status: 200, body: payload },
    'https://api.test/latest': { status: 302, location: 'https://api.test/status', body: 'redirect\n' },
    'https://api.test/old': { status: 404, body: 'not found\n' },
  },
})
const usage = () => lab({ usage: 'web:200:10\napi:500:8\nweb:500:2\napi:200:12\napi:500:5\n' })
export function register() {
  task(
    'T20-1',
    '구분자 로그에서 필요한 열만 출력',
    'awk -F · print',
    usage,
    'usage의 각 행은 서비스:상태코드:처리량입니다.',
    'usage의 서비스 이름과 처리량만 공백으로 구분해 원래 순서대로 amounts에 저장하세요.',
    'awk -F로 열 구분자를 지정합니다. $1은 첫 필드이고 $NF는 마지막 필드입니다.',
    '기본 구분자는 공백입니다. 콜론과 출력 필드 순서를 확인하세요.',
    "awk -F: '{print $1,$3}' usage > amounts",
    "awk -F: '{print $1,$2}' usage > amounts",
    report('amounts', 'web 10\napi 8\nweb 2\napi 12\napi 5\n'),
    '입력의 콜론은 필드를 나누고 print의 쉼표는 기본 출력 구분자인 공백으로 이어 줍니다.',
  )
  task(
    'T20-1a',
    '조건에 해당하는 처리량 합산',
    'awk -F · END · +=',
    usage,
    '상태코드가 500인 행마다 처리량이 다릅니다. 오류 횟수와 처리량 합은 서로 다른 수치입니다.',
    '상태코드가 500인 행만 골라 마지막 열을 합산하고 합계 숫자 한 줄만 failed에 저장하세요.',
    '행 조건을 만족할 때만 누적 변수에 더하고 END 블록에서 한 번 출력할 수 있습니다.',
    'NR은 처리한 행 개수입니다. 처리량을 합산해야 합니다.',
    "awk -F: '$2==500 {s+=$3} END {print s}' usage > failed",
    "awk -F: '$2==500 {s++} END {print s}' usage > failed",
    report('failed', '15\n'),
    '오류 행은 세 건이지만 해당 처리량은 8, 2, 5의 합인 15입니다. 마지막에 한 번만 출력했습니다.',
  )
  task(
    'T20-1b',
    '서비스별 실패 처리량 집계',
    'awk -F · 배열 · sort',
    usage,
    '서비스별 실패 처리량을 비교합니다. api 행은 서로 떨어져 있습니다.',
    '상태코드 500인 행의 처리량을 서비스별로 더하세요. 서비스 이름, 공백, 합계를 이름순으로 by-service에 기록하세요.',
    'awk의 연관 배열은 문자열 키별로 값을 누적합니다. 배열의 출력 순서를 고정하려면 정렬을 추가하세요.',
    '같은 키가 다시 나오면 덮어쓰지 않고 더합니다. 정상 처리량은 제외하세요.',
    "awk -F: '$2==500 {v[$1]+=$3} END {for(k in v) print k,v[k]}' usage | sort > by-service",
    "awk -F: '{v[$1]+=$3} END {for(k in v) print k,v[k]}' usage | sort > by-service",
    report('by-service', 'api 13\nweb 2\n'),
    '행을 상태코드로 거른 뒤 서비스별 누적값만 정렬해 입력 순서의 영향을 없앴습니다.',
  )
  task(
    'T20-2',
    '여러 공백을 접고 대소문자 통일',
    'tr -s · tr [:upper:] [:lower:]',
    () => lab({ names: 'API   Ready\nWEB  IDLE\n' }),
    '입력의 대문자와 연속 공백을 정리합니다.',
    '영문은 모두 소문자로 바꾸고 단어 사이 공백은 한 개로 줄여 normalized에 저장하세요. 줄은 합치지 마세요.',
    'tr은 문자 집합을 변환하고 -s는 지정한 반복 문자를 하나로 줄입니다.',
    '공백만 압축하세요. 개행까지 공백으로 변환하면 두 행이 합쳐집니다.',
    "tr '[:upper:]' '[:lower:]' < names | tr -s ' ' > normalized",
    "tr '[:upper:]' '[:lower:]' < names > normalized",
    report('normalized', 'api ready\nweb idle\n'),
    '같은 문자를 반복한 공백만 압축해 줄마다 두 필드가 남았습니다.',
  )
  task(
    'T20-2a',
    '서로 다른 열 파일을 행별 결합',
    'paste -d, · paste -s',
    () => lab({ hosts: 'web\nmail\njob\n', ports: '80\n25\n90\n' }),
    'hosts와 ports에서 같은 행 번호가 한 쌍입니다.',
    '각 호스트와 해당 포트를 쉼표 한 개로 연결한 세 행을 endpoints에 저장하세요.',
    'paste는 여러 입력의 같은 위치에 있는 행을 묶습니다. -d는 열 구분자를 선택합니다.',
    '-s는 입력 하나의 행을 가로로 모으므로 두 파일의 행끼리 묶을 때는 생략하세요.',
    'paste -d, hosts ports > endpoints',
    'paste -sd, hosts ports > endpoints',
    report('endpoints', 'web,80\nmail,25\njob,90\n'),
    '세 호스트를 행별로 대응시켰습니다. 줄 순서가 다른 두 표라면 공통 키부터 확인해야 합니다.',
  )
  task(
    'T20-2b',
    '목록의 교집합과 한쪽에만 있는 이름 분리',
    'comm -12 · comm -23 · sort -u',
    () => lab({ expected: 'web\nmail\napi\napi\n', online: 'job\napi\nweb\n' }),
    'expected와 online은 순서가 다르고 expected의 api는 중복입니다.',
    '두 목록에 모두 있는 이름은 shared, expected에만 있는 이름은 missing에 오름차순으로 한 번씩 저장하세요. 임시 파일은 남기지 마세요.',
    'comm은 정렬된 두 입력을 비교합니다. -1, -2, -3은 왼쪽 전용, 오른쪽 전용, 공통 열을 각각 숨깁니다.',
    '중복을 제외한 뒤 비교해야 합니다. 중간 파일을 썼다면 정리하세요.',
    [
      'sort -u expected > a',
      'sort -u online > b',
      'comm -12 a b > shared',
      'comm -23 a b > missing',
      'rm a b',
    ],
    ['sort expected > a', 'sort online > b', 'comm -12 a b > shared', 'comm -23 a b > missing', 'rm a b'],
    (s, z) => [
      check(
        '공통 이름',
        machine(s).files['/lab/shared'] === 'api\nweb\n',
        machine(s).files['/lab/shared'],
        '공통 열만 남기세요.',
      ),
      check(
        '누락 이름',
        machine(s).files['/lab/missing'] === 'mail\n',
        machine(s).files['/lab/missing'],
        '예상 목록에서 중복을 먼저 없애세요.',
      ),
      untouched(s, z, ['shared', 'missing']),
    ],
    '정렬과 중복 제거를 거쳐 공통 두 서비스와 누락된 mail을 구분했습니다.',
  )
  task(
    'T20-3',
    '가상 응답을 저장하고 JSON 필드 읽기',
    'curl -sS -o · jq -r',
    api,
    '통신 없이 고정 응답을 제공하는 실습 주소 https://api.test/status가 있습니다. 응답은 객체 배열입니다.',
    'curl로 응답을 status.json에 저장하고 jq로 각 name 값을 따옴표 없이 원래 순서대로 services에 저장하세요.',
    'curl -o는 출력 경로를 지정합니다. jq -r은 문자열 값을 JSON 따옴표 없이 출력합니다.',
    '.[]로 배열을 순회한 뒤 .name을 가져오세요. 원본 JSON 파일도 남아야 합니다.',
    ['curl -sS -o status.json https://api.test/status', "jq -r '.[].name' status.json > services"],
    ['curl -sS -o status.json https://api.test/status', "jq '.[].name' status.json > services"],
    (s, z) => [
      check(
        '원본 응답 저장',
        ran(s, 'curl', (e) => e.args.includes('https://api.test/status')) &&
          machine(s).files['/lab/status.json'] === payload,
        machine(s).files['/lab/status.json'],
        '정확한 응답을 파일에 저장하세요.',
      ),
      check(
        '이름 출력',
        ran(s, 'jq', (e) => e.out === machine(s).files['/lab/services']) &&
          machine(s).files['/lab/services'] === 'api\njob\nweb\n',
        machine(s).files['/lab/services'],
        '문자열 따옴표를 제거하세요.',
      ),
      untouched(s, z, ['status.json', 'services']),
    ],
    '고정 응답의 원문은 보관하고 이름만 별도의 텍스트로 분리했습니다. 실제 네트워크 요청은 발생하지 않습니다.',
  )
  task(
    'T20-3a',
    '리다이렉트 이후 준비된 서비스만 추출',
    'curl -IL · curl -sSL · jq -r select',
    api,
    'https://api.test/latest는 정상 주소로 이동을 지시하는 가상 302 응답입니다.',
    'curl로 latest의 이동 전 헤더를 확인하고 이동을 따라가세요. ready가 참인 서비스명만 응답 순서대로 ready에 저장하세요.',
    '-I는 헤더 조회이고 -L은 이동을 따라갑니다. jq의 select는 조건에 맞는 객체만 통과시킵니다.',
    '처음 응답의 Location을 확인하세요. ready가 false인 job은 제외합니다.',
    [
      'curl -I https://api.test/latest',
      "curl -sSL https://api.test/latest | jq -r '.[] | select(.ready) | .name' > ready",
    ],
    ['curl -I https://api.test/latest', "curl -sSL https://api.test/latest | jq -r '.[].name' > ready"],
    (s, z) => [
      ...report('ready', 'api\nweb\n')(s, z),
      check(
        '302와 이동 후 응답 확인',
        ran(s, 'curl', (e) => e.out.includes('302') && e.out.includes('Location:')) &&
          ran(s, 'curl', (e) => e.out === payload && e.args.includes('https://api.test/latest')),
        'latest 조회',
        '이동 전과 후를 별도로 확인하세요.',
      ),
    ],
    '중간 응답과 최종 배열을 구분했습니다. 준비되지 않은 job은 필터에서 제외됐습니다.',
  )
  task(
    'T20-3b',
    '응답 실패 시 정상 경로로 재시도',
    'curl -fsS · || · jq -r @tsv',
    api,
    'https://api.test/old는 가상 404를 반환합니다. 대체 주소는 https://api.test/status입니다.',
    'curl에서 old 응답이 실패 상태가 되게 처리하고 정상 주소를 다시 요청하세요. 서비스명과 포트를 탭으로 구분한 세 행만 ports에 저장하세요.',
    '-f는 HTTP 오류를 비정상 종료로 전달합니다. jq의 @tsv는 배열을 탭 구분 값으로 만듭니다.',
    '실패한 응답 본문을 정상 JSON과 섞지 마세요. 이름과 포트 순서를 확인하세요.',
    [
      "curl -fsS https://api.test/old || curl -fsS https://api.test/status | jq -r '.[] | [.name,.port] | @tsv' > ports",
    ],
    [
      "curl -sS https://api.test/old || curl -sS https://api.test/status | jq -r '.[] | [.name,.port] | @tsv' > ports",
    ],
    (s, z) => {
      const attempts = s.events.filter((e) => e.name === 'curl'),
        fail = attempts.findIndex((e) => e.code === 22)
      return [
        ...report('ports', 'api\t80\njob\t20\nweb\t90\n')(s, z),
        check(
          'HTTP 오류 감지와 재시도',
          fail >= 0 && attempts.slice(fail + 1).some((e) => !e.code && e.out === payload),
          attempts.map((e) => e.code),
          'HTTP 오류를 종료 상태에 반영하세요.',
        ),
      ]
    },
    '404를 명령 실패로 처리했기 때문에 대체 요청이 실행됐습니다. 정상 JSON만 표로 변환했습니다.',
  )
}
