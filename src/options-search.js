import { lab } from './model.js'
import { exercise, report, modes, view } from './option-common.js'

export function search() {
  exercise(
    'T13-1',
    '이름과 종류로 파일 찾기',
    'find -type f -name · sort',
    () =>
      lab({ 'logs/z.log': 'ok\n', 'logs/old/a.log': 'old\n', 'logs/txt': 'etc\n' }, ['logs/folder.log']),
    'logs에는 .log로 끝나는 디렉터리와 중첩된 로그 파일이 있습니다.',
    'logs 아래의 이름이 .log로 끝나는 일반 파일 경로만 찾아 오름차순으로 files.txt에 저장하세요. 각 줄은 logs/로 시작합니다.',
    'find는 하위 디렉터리까지 탐색합니다. -type f는 일반 파일, -name은 이름 패턴을 제한합니다.',
    '패턴은 셸이 먼저 펼치지 않도록 따옴표로 감싸고 정렬 결과를 파일로 보내세요.',
    "find logs -type f -name '*.log' | sort > files.txt",
    "find logs -name '*.log' | sort > files.txt",
    report('files.txt', 'logs/old/a.log\nlogs/z.log\n'),
    '디렉터리 이름도 확장자 패턴에 일치할 수 있습니다. -type f로 종류까지 제한해 디렉터리를 제외했습니다.',
  )
  exercise(
    'T13-1a',
    '깊이와 대소문자 조건 조합',
    'find -maxdepth 1 -iname -type f',
    () =>
      lab(
        {
          'inbox/old/z.csv': 'old\n',
          'inbox/a.CSV': 'new\n',
          'inbox/b.csv': 'new\n',
          'inbox/c.csv.bak': 'old\n',
        },
        ['inbox/drop.csv'],
      ),
    'inbox 바로 아래의 새 CSV만 처리합니다. old 아래와 백업 파일은 처리 대상에서 제외합니다.',
    '확장자의 대소문자를 무시하고 inbox 바로 아래에 있는 CSV 일반 파일만 inbox/로 시작하는 경로순으로 queue에 저장하세요.',
    '-maxdepth 1은 시작 경로의 바로 아래까지만 보고 -iname은 대소문자를 구분하지 않습니다.',
    '깊이 제한이나 대소문자 조건 중 하나만 빠져도 누락 또는 초과 항목이 생깁니다.',
    "find inbox -maxdepth 1 -type f -iname '*.csv' | sort > queue",
    "find inbox -type f -iname '*.csv' | sort > queue",
    report('queue', 'inbox/a.CSV\ninbox/b.csv\n'),
    '확장자 대소문자가 다른 두 파일을 함께 선택했습니다. 깊이 제한으로 이전 수신분을 분리했습니다.',
    { bad: [["find inbox -maxdepth 1 -type f -name '*.csv' | sort > queue"]] },
  )
  exercise(
    'T13-1b',
    '공백이 포함된 검색 결과에 권한 적용',
    'find -print0 · xargs -0 · chmod 640',
    () =>
      lab(
        {
          'stage/new bill.csv': 'a\n',
          'stage/Q 1/old copy.csv': 'b\n',
          'stage/memo': 'local\n',
          'stage/memo.csv.bak': 'backup\n',
          'out/next.csv': 'next\n',
        },
        ['stage/more.csv'],
        { 'stage/new bill.csv': 0o666, 'stage/Q 1/old copy.csv': 0o600 },
      ),
    'stage에 공백이 있는 파일명과 폴더명이 있습니다. 밖의 out과 백업 파일은 점검 범위에서 제외합니다.',
    'stage 아래의 .csv 일반 파일은 모두 640으로 바꾸세요. .csv로 끝나는 디렉터리와 다른 항목의 권한 및 내용은 유지하세요.',
    'find -print0과 xargs -0은 경로 사이를 NUL 문자로 구분합니다. 공백도 한 이름 안에 그대로 남습니다.',
    '기본 xargs는 공백에서 인수를 나눕니다. 찾은 결과를 각 파일의 경로 단위로 chmod에 넘기세요.',
    "find stage -type f -name '*.csv' -print0 | xargs -0 chmod 640",
    "find stage -type f -name '*.csv' | xargs chmod 640",
    modes({ 'stage/new bill.csv': 0o640, 'stage/Q 1/old copy.csv': 0o640 }),
    '두 경로의 공백이 별도 인수로 쪼개지지 않아 정확히 두 파일만 변경됐습니다.',
    { alts: [["chmod 640 'stage/new bill.csv' 'stage/Q 1/old copy.csv'"]] },
  )
  exercise(
    'T13-2',
    '대소문자를 무시한 단어 검색과 줄 번호',
    'grep -inw · grep -n -i -w',
    () => lab({ 'app.log': 'ok\neRRoR start\nerrors=3\nno_error\nError!\n' }),
    'app.log에 Error, errors와 no_error가 섞여 있습니다.',
    '대소문자와 관계없이 error가 독립된 단어인 행만 hits에 저장하세요. 각 행은 원래 줄 번호, 콜론, 원문 순서입니다.',
    'grep -i는 대소문자 무시, -w는 단어 단위, -n은 원래 줄 번호를 표시합니다.',
    'errors와 no_error는 제외되고 느낌표가 붙은 Error!는 포함돼야 합니다.',
    'grep -inw error app.log > hits',
    'grep -in error app.log > hits',
    report('hits', '2:eRRoR start\n5:Error!\n'),
    '단어 경계를 지정해 더 긴 식별자 안의 error를 제외했고 번호는 원본 기준으로 남았습니다.',
  )
  exercise(
    'T13-2a',
    '특수문자를 그대로 보고 일치 행 제외',
    'grep -nFv · grep -F -v',
    () => lab({ events: '[ok] saved\nbook\n[o] other\n[ok] sent\nwarn\n' }),
    '표식 [ok]는 대괄호까지 하나의 문자열입니다. book과 [o]는 완료 표시가 아닙니다.',
    '문자열 [ok]가 없는 행만 원래 줄 번호와 콜론을 붙여 pending에 저장하세요.',
    'grep -F는 패턴을 일반 문자열로 보고 -v는 일치하지 않는 행을 선택합니다.',
    '정규식 [ok]는 o 또는 k 중 한 글자와 일치합니다. 대괄호 자체를 찾아야 합니다.',
    "grep -nFv '[ok]' events > pending",
    "grep -nv '[ok]' events > pending",
    report('pending', '2:book\n3:[o] other\n5:warn\n'),
    '고정 문자열을 사용해 대괄호가 있는 완료 표식만 제외했습니다. 원문 속 o와 k는 그대로 남았습니다.',
  )
  exercise(
    'T13-2b',
    '여러 패턴이 발생한 파일만 수집',
    'grep -rilE · grep -r -i -l -E',
    () =>
      lab({
        'logs/z': 'WARN retry\nERROR stop\n',
        'logs/svc/a': 'error open\n',
        'logs/b': 'ok\n',
        'other/c': 'ERROR\n',
      }),
    'logs와 그 하위 폴더에 여러 서비스의 로그가 섞여 있습니다. 같은 파일에 사건이 여러 번 있을 수 있습니다.',
    'logs 안에서 WARN 또는 ERROR가 있는 파일 경로만 대소문자를 무시해 찾으세요. 경로를 중복 없이 오름차순으로 incident에 저장하세요.',
    'grep의 -r은 재귀, -l은 파일명만 출력, -E는 |로 여러 패턴을 조합할 수 있는 확장 정규식입니다.',
    '검색 범위의 시작은 logs입니다. 행 내용이 들어가거나 같은 경로가 반복되면 안 됩니다.',
    "grep -rilE 'warn|error' logs | sort > incident",
    "grep -rlE 'WARN|ERROR' logs | sort > incident",
    report('incident', 'logs/svc/a\nlogs/z\n'),
    '조건이 여러 번 일치한 파일도 -l로 한 번만 출력됩니다. 대소문자 조건까지 반영해 하위 서비스도 포함했습니다.',
  )
  exercise(
    'T13-3',
    '머리글 다음의 첫 두 건만 추출',
    'tail -n +2 · head -n 2',
    () => lab({ 'queue.csv': 'id,task\n7,export\n4,build\n5,copy\n3,close\n' }),
    'queue.csv 첫 행은 머리글입니다. 행을 정렬하면 대기 순서가 바뀝니다.',
    '머리글을 건너뛰고 실제 대기열의 첫 두 줄만 원래 순서로 batch에 저장하세요.',
    'tail -n +숫자는 그 줄부터, head -n 숫자는 앞의 지정 개수만 출력합니다.',
    'tail에 +가 없으면 마지막 몇 줄을 가져옵니다. 출력 두 건이 어느 위치에서 왔는지 확인하세요.',
    'tail -n +2 queue.csv | head -n 2 > batch',
    'tail -n 2 queue.csv | head -n 2 > batch',
    report('batch', '7,export\n4,build\n'),
    '시작 행 번호와 출력 개수를 별도로 정했습니다. 머리글을 제외한 뒤 남은 행의 순서는 그대로입니다.',
    { alts: [["sed -n '2,3p' queue.csv > batch"]] },
  )
  exercise(
    'T13-3a',
    '검색된 한 줄과 앞뒤 맥락 확인',
    'grep -n -C 1 · grep -B 1 -A 1',
    () => lab({ trace: 'start\nqueue\nERROR retry\nbackoff\nfinish\n' }),
    'trace에서 사고 직전과 직후의 맥락이 필요합니다. 전체 파일을 출력하면 불필요한 내용이 섞입니다.',
    'grep으로 ERROR 행과 바로 앞뒤 한 줄을 원본 줄 번호와 함께 출력하세요. 세 줄만 보여야 합니다.',
    '-C는 양쪽 문맥을, -B와 -A는 앞과 뒤 문맥을 따로 지정합니다.',
    '일치 행에는 번호 뒤 콜론, 주변 행에는 하이픈이 표시됩니다.',
    'grep -n -C 1 ERROR trace',
    'grep -n -A 1 ERROR trace',
    view(
      'grep',
      (e) => e.out.trim() === '2-queue\n3:ERROR retry\n4-backoff',
      '전후 한 줄과 일치 행',
      '앞쪽 문맥, 뒤쪽 문맥, 줄 번호를 모두 요청하세요.',
    ),
    '직전 queue와 직후 backoff를 함께 읽을 수 있습니다. -C 1과 -B 1 -A 1은 이 경우 같은 결과입니다.',
    { alts: [['grep -n -B 1 -A 1 ERROR trace']] },
  )
  exercise(
    'T13-3b',
    '마지막 구간의 오류 건수만 집계',
    'tail -n 5 · grep -w · wc -l',
    () =>
      lab({ audit: 'ERROR old\nERROR old2\nINFO start\nERROR open\nERRORS 3\nWARN slow\nERROR end\n' }),
    'audit의 이전 장애와 통계 행 ERRORS는 집계에서 제외해야 합니다.',
    '마지막 다섯 줄 중 첫 단어가 ERROR인 행의 개수만 count에 저장하세요. 파일 이름이나 설명은 넣지 마세요.',
    'tail로 먼저 구간을 정하면 이전 사건을 제외할 수 있습니다. wc -l은 입력의 줄 수를 셉니다.',
    '필터링 뒤 마지막 다섯 건을 고르면 구간이 달라집니다. 줄 시작의 단어와 통계 행의 차이를 확인하세요.',
    "tail -n 5 audit | grep -w '^ERROR' | wc -l > count",
    "grep -w '^ERROR' audit | tail -n 5 | wc -l > count",
    report('count', '2\n', (x) => x.trim()),
    '원래 로그의 마지막 구간에 먼저 범위를 정했습니다. ERROR로 시작하는 두 사건만 집계되고 ERRORS는 빠졌습니다.',
    { alts: [["tail -n 5 audit | grep -c '^ERROR ' > count"]] },
  )
}
