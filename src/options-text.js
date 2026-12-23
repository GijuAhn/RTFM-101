import { lab, machine } from './model.js'
import { check, ran } from './course.js'
import { exercise, abs, report, view, untouched } from './option-common.js'

export function text() {
  exercise(
    'T14-1',
    '지정 구간만 출력하기',
    "sed -n '2,3p'",
    () => lab({ daily: 'heading\nstart\nready\nskip\nend\n' }),
    'daily 두 번째와 세 번째 줄이 전송 대상입니다. 머리글과 끝의 부록은 제외합니다.',
    'daily의 2~3행만 순서대로 slice에 저장하고 원본을 보존하세요.',
    'sed는 기본적으로 각 줄을 출력합니다. -n으로 기본 출력을 끈 뒤 주소 범위에 p를 붙이면 그 구간만 출력합니다.',
    '줄 번호는 1부터 시작합니다. -n을 생략하면 선택한 줄이 두 번 나옵니다.',
    "sed -n '2,3p' daily > slice",
    "sed '2,3p' daily > slice",
    report('slice', 'start\nready\n'),
    '기본 출력을 끄고 p가 고른 두 줄만 저장했습니다. 원본에는 나머지 행이 그대로 남았습니다.',
  )
  const config = 'upstream=dev,dev\nfallback=dev\nport=80\n'
  exercise(
    'T14-1a',
    '백업을 남기며 한 줄의 모든 항목 치환',
    'sed -i.bak · s/old/new/g',
    () => lab({ 'app.ini': config, 'app.example': config }),
    'app.ini에는 같은 줄에 dev가 여러 번 나옵니다. app.example은 배포본에 포함하지 않습니다.',
    'app.ini의 모든 dev를 prod로 바꾸고 원본 전체를 app.ini.bak에 남기세요. app.example은 보존하세요.',
    'sed -i.확장자는 편집 전 사본을 남기고 원본을 고칩니다. 치환식 끝의 g는 한 줄의 모든 일치 항목을 바꿉니다.',
    '첫 줄의 두 dev와 다음 줄의 한 dev가 모두 바뀌어야 합니다. 사본은 편집 전 버전인지 확인하세요.',
    "sed -i.bak 's/dev/prod/g' app.ini",
    "sed -i.bak 's/dev/prod/' app.ini",
    (s, z) => {
      const f = machine(s).files
      return [
        check(
          '세 곳의 환경명 변경',
          f[abs('app.ini')] === config.replaceAll('dev', 'prod'),
          f[abs('app.ini')],
          '첫 줄의 두 번째 항목도 확인하세요.',
        ),
        check(
          '편집 전 전체 사본',
          f[abs('app.ini.bak')] === config,
          f[abs('app.ini.bak')],
          '다시 편집하면 .bak도 바뀔 수 있습니다. 처음 상태를 복구한 뒤 편집하세요.',
        ),
        untouched(s, z, ['app.ini', 'app.ini.bak']),
      ]
    },
    '백업 접미사와 전체 치환을 조합해 원본을 복구할 수 있고 같은 줄의 반복 항목까지 바뀌었습니다.',
    {
      bad: [["sed -i 's/dev/prod/g' app.ini"]],
      alts: [['cp app.ini app.ini.bak', "sed -i 's/dev/prod/g' app.ini"]],
    },
  )
  exercise(
    'T14-1b',
    '정규식 그룹으로 필드 순서 교체',
    'sed -E · 역참조',
    () => lab({ jobs: 'deploy 42\nscan 7\n# keep this\nretry 108\n' }),
    'jobs의 작업 행 형식은 소문자 이름, 공백 하나, 숫자 ID입니다. 주석 행은 원형 그대로 보존합니다.',
    '작업 행을 “ID: 이름” 형식으로 바꾼 결과를 labels에 저장하세요. 줄 순서와 주석, jobs 원본을 유지하세요.',
    'sed -E에서는 괄호로 그룹을 만들고 바꿀 문자열에서 \\1, \\2로 해당 부분을 다시 쓸 수 있습니다.',
    '이름과 숫자를 따로 묶으세요. 행 전체가 작업 형식과 일치할 때만 바꾸면 주석이 남습니다.',
    "sed -E 's/^([a-z]+) ([0-9]+)$/\\2: \\1/' jobs > labels",
    "sed -E 's/^([a-z]+) ([0-9]+)$/\\1: \\2/' jobs > labels",
    report('labels', '42: deploy\n7: scan\n# keep this\n108: retry\n'),
    '두 번째 그룹인 숫자를 앞으로 옮기고 첫 번째 그룹인 이름을 뒤에 썼습니다. 패턴에 맞지 않은 주석은 자동으로 그대로 출력됩니다.',
  )
  exercise(
    'T14-2',
    '구분자와 여러 열 선택',
    'cut -d, -f1,3',
    () => lab({ 'staff.csv': 'name,team,city\nJi,ops,Seoul\nLee,qa,Busan\n' }),
    'staff.csv는 필드 속에 쉼표가 없는 단순한 표입니다. 팀 열은 공유 대상에서 빼야 합니다.',
    '머리글을 포함해 이름과 도시 두 열만 쉼표로 연결한 결과를 public.csv에 저장하세요.',
    'cut -d는 필드 구분자를, -f는 1부터 세는 필드 번호를 지정합니다. 여러 번호를 쉼표로 나열할 수 있습니다.',
    '연속 범위 1-3은 가운데 팀 열도 포함합니다.',
    'cut -d, -f1,3 staff.csv > public.csv',
    'cut -d, -f1-3 staff.csv > public.csv',
    report('public.csv', 'name,city\nJi,Seoul\nLee,Busan\n'),
    '쉼표를 필드 경계로 읽고 1열과 3열만 골랐습니다. 인용된 필드 안에도 쉼표가 있는 CSV에는 별도의 CSV 파서가 필요합니다.',
  )
  exercise(
    'T14-2a',
    '숫자 내림차순과 동점자 정렬',
    'sort -t, -k2,2nr -k1,1',
    () => lab({ scores: 'beta,9\nzeta,10\nalpha,9\nkilo,2\n' }),
    'scores의 두 번째 열은 숫자이고 첫 번째는 이름입니다. 동점자가 있으며 두 자리 숫자가 섞여 있습니다.',
    '점수가 큰 순서, 동점일 때는 이름 오름차순으로 정렬한 전체 행을 rank에 저장하세요.',
    'sort -t는 구분자, -k는 정렬 키입니다. 특정 키에 붙인 n은 숫자 비교, r은 역순을 뜻합니다.',
    '두 번째 필드만 숫자 역순으로 하고 동점일 때 첫 번째 필드를 오름차순으로 비교하세요.',
    'sort -t, -k2,2nr -k1,1 scores > rank',
    'sort -t, -k2,2r -k1,1 scores > rank',
    report('rank', 'zeta,10\nalpha,9\nbeta,9\nkilo,2\n'),
    '숫자 10이 9보다 앞서고 동점인 alpha와 beta에는 첫 번째 열의 정방향 정렬이 적용됐습니다.',
  )
  exercise(
    'T14-2b',
    '떨어져 있는 중복 항목과 횟수 추출',
    'sort · uniq -c · uniq -d',
    () => lab({ requests: 'pay\nsync\nauth\npay\nauth\npay\n' }),
    'requests에는 같은 이름의 요청이 떨어져 있습니다. 중복된 이름과 전체 횟수 표를 따로 제출합니다.',
    '빈도표 counts에는 횟수와 이름을 공백으로 구분해 이름순으로 쓰세요. repeats에는 두 번 이상 나온 이름만 한 줄에 한 번씩 이름순으로 저장하세요.',
    'uniq는 이웃한 행을 비교합니다. -c는 횟수까지, -d는 중복된 값만 한 번씩 출력합니다.',
    '정렬을 먼저 하면 같은 이름끼리 모입니다. 두 파일에 들어갈 행의 수가 다른 이유를 생각하세요.',
    'sort requests | uniq -c > counts && sort requests | uniq -d > repeats',
    'uniq -c requests > counts && uniq -d requests > repeats',
    (s, z) => {
      const f = machine(s).files
      return [
        check(
          '모든 이름의 횟수',
          f[abs('counts')]
            ?.trim()
            .replace(/[ \t]+/g, ' ')
            .replaceAll('\n ', '\n') === '2 auth\n3 pay\n1 sync',
          f[abs('counts')],
          '떨어진 중복도 합쳐야 합니다.',
        ),
        check(
          '반복 이름만',
          f[abs('repeats')] === 'auth\npay\n',
          f[abs('repeats')],
          '한 번 나온 sync는 제외하세요.',
        ),
        untouched(s, z, ['counts', 'repeats']),
      ]
    },
    '이름을 먼저 정렬해 같은 요청을 이웃하게 했습니다. -c로 전체 빈도를 집계하고 -d로 반복된 이름만 남겼습니다.',
  )
  exercise(
    'T14-3',
    '통합 형식으로 바뀐 줄 비교',
    'diff -u',
    () => lab({ old: 'name=app\nport=80\nmode=prod\n', next: 'name=app\nport=81\nmode=prod\n' }),
    'old에서 next로 포트 설정만 변경했습니다. 주변 줄도 함께 읽어야 합니다.',
    'diff로 old에서 next로의 변경을 통합 형식으로 출력하세요. 이전 줄에 -, 새 줄에 +가 표시돼야 합니다.',
    'diff -u는 원본과 대상의 차이를 한 블록으로 보여 줍니다. 내용이 다르면 종료 코드는 1입니다.',
    '---와 +++ 뒤의 파일 순서와 -port=80, +port=81을 확인하세요. 차이가 있다는 종료 코드 1은 정상 관찰입니다.',
    'diff -u old next',
    'diff -u next old',
    view(
      'diff',
      (e) =>
        /^--- (?:.*\/)?old\n\+\+\+ (?:.*\/)?next\n@@/.test(e.out) &&
        e.out.includes('\n-port=80\n+port=81\n'),
      '통합 비교와 변경 방향',
      '원본 경로를 먼저 지정하고 통합 형식을 선택하세요.',
      1,
    ),
    'old를 첫 인자로 사용해 제거된 값과 새 값을 올바른 방향으로 읽었습니다. diff에서 종료 코드 0은 동일, 1은 차이가 있다는 뜻입니다.',
  )
  exercise(
    'T14-3a',
    '상세 내용을 노출하지 않고 동일 여부 확인',
    'diff -q',
    () => lab({ 'prod.conf': 'flag=on\n', 'copy.conf': 'flag=off\n', 'other.conf': 'flag=on\n' }),
    '운영 설정과 수신본이 같은지 대조해야 합니다. 실제 설정값은 비교 결과에 포함하지 않습니다.',
    'diff로 prod.conf와 copy.conf의 차이가 있는지 경로와 여부만 한 줄로 출력하세요. 파일을 변경하지 마세요.',
    'diff -q는 다른 경우에만 파일 이름과 차이가 있다는 사실을 간단히 알립니다.',
    '비교할 두 파일이 올바른지 확인하세요. 통합 비교에는 설정값이 들어갑니다.',
    'diff -q prod.conf copy.conf',
    'diff prod.conf copy.conf',
    view(
      'diff',
      (e) =>
        /^Files (?:.*\/)?(?:prod|copy)\.conf and (?:.*\/)?(?:prod|copy)\.conf differ$/.test(
          e.out.trim(),
        ) &&
        e.out.includes('prod.conf') &&
        e.out.includes('copy.conf'),
      '값 없는 요약 비교',
      '두 파일의 차이만 요약하도록 하세요.',
      1,
    ),
    '설정값을 출력하지 않고 파일 이름과 차이만 확인했습니다. 종료 코드는 상세 비교와 마찬가지로 1입니다.',
  )
  exercise(
    'T14-3b',
    '기존 기록을 살리면서 저장과 집계 병행',
    'tee -a · grep -i · wc -l',
    () => lab({ journal: 'previous\n', events: 'info ok\nWARN one\nwarn two\ninfo end\n' }),
    'journal에 이전 기록이 있습니다. 새 events의 경고만 추가하고 이번 건수도 따로 남겨야 합니다.',
    '대소문자를 무시해 warn으로 시작하는 행을 원문 그대로 journal 끝에 추가하세요. tee로 그 행들을 다음 처리에 넘기고 이번 추가 건수만 delta에 저장하세요.',
    'tee는 표준 입력을 파일과 표준 출력으로 보냅니다. -a를 쓰면 기존 기록 뒤에 이어집니다.',
    'journal 전체를 세면 이전 행까지 포함됩니다. tee에서 나온 이번 행만 집계하세요.',
    "grep -i '^warn' events | tee -a journal | wc -l > delta",
    "grep -i '^warn' events | tee journal | wc -l > delta",
    (s, z) => {
      const f = machine(s).files
      return [
        check(
          '기존 기록과 새 경고',
          f[abs('journal')] === 'previous\nWARN one\nwarn two\n',
          f[abs('journal')],
          '이어쓰기 옵션과 원래 줄 순서를 확인하세요.',
        ),
        check(
          'tee로 전달한 신규 2건',
          ran(s, 'tee', (e) => e.out === 'WARN one\nwarn two\n') && f[abs('delta')]?.trim() === '2',
          f[abs('delta')],
          'tee 출력 두 줄만 다음 명령으로 보내세요.',
        ),
        untouched(s, z, ['journal', 'delta']),
      ]
    },
    '이전 기록을 유지하면서 새 행을 파일과 다음 명령으로 동시에 전달했습니다. delta에는 이번 경고 두 건만 들어 있습니다.',
  )
}
