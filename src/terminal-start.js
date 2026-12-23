import { unit, check, guard, ran } from './course.js'
import { tab, machine, lab, path, same, absolute } from './model.js'
export const read = (s, p) =>
  ['cat', 'head', 'tail', 'sed', 'grep', 'awk'].some((k) =>
    ran(s, k, (e) => e.args.some((x) => path(e.cwd, x) === p) && !!e.out),
  )
export const sourceSafe = (s, z) =>
  guard(
    '원본 내용 유지',
    Object.entries(machine(z).files).every(([k, v]) => machine(s).files[k] === v),
    Object.keys(machine(z).files)
      .filter((k) => machine(s).files[k] !== machine(z).files[k])
      .join(', ') || '변경 없음',
  )
const listed = (s, cwd) => ['ls', 'tree', 'find'].some((k) => ran(s, k, (e) => e.cwd === cwd && e.out))
export function basics() {
  function route(id, cwd, dirs, f, target, goal, focus, solve, wrong, rules, explain, guide) {
    unit(
      'T01-' + id,
      () => {
        const s = lab(f, dirs)
        tab(s).cwd = '/lab/' + cwd
        return s
      },
      '시작 위치는 /lab/' +
        cwd +
        '입니다. ' +
        (id[0] === '3' ? '폴더 안에 이동 안내가 있습니다.' : '연습용 폴더와 파일은 그대로 두세요.'),
      goal,
      'pwd는 현재 위치, ls는 목록, cd 경로는 위치 변경, cat 파일은 내용 확인에 씁니다.',
      focus,
      solve,
      wrong,
      (s, z) => [
        ...rules(s),
        check('최종 위치', tab(s).cwd === '/lab/' + target, tab(s).cwd, focus),
        sourceSafe(s, z),
      ],
      explain,
      { guide },
    )
  }
  const pwd = (s, p) =>
    check(
      p + ' 절대 경로 확인',
      ran(s, 'pwd', (e) => e.cwd === p && e.out.trim() === p),
      s.events
        .filter((e) => e.name === 'pwd')
        .map((e) => e.out.trim())
        .join(' → '),
      '해당 위치에서 pwd로 조회하세요.',
    )
  const note = (s, p) =>
    check(
      p + ' 안내 읽기',
      read(s, '/lab/' + p),
      read(s, '/lab/' + p) ? '읽음' : '읽지 않음',
      '파일이 있는 위치를 기준으로 cat으로 읽어 보세요.',
    )
  const list = (s, p) =>
    check(
      '목록 조사',
      listed(s, '/lab/' + p),
      s.events.find((e) => e.name === 'ls')?.out,
      'ls로 폴더 목록을 확인하세요.',
    )
  route(
    '1a',
    'work/in',
    [],
    {},
    'work',
    '한 단계 위로 이동하기 전과 후에 각각 현재 절대 경로를 출력하세요.',
    '.. 은 현재 폴더의 부모입니다. 두 위치의 출력 순서도 확인합니다.',
    ['pwd', 'cd ..', 'pwd'],
    ['cd ..', 'pwd'],
    (s) => [
      pwd(s, '/lab/work/in'),
      pwd(s, '/lab/work'),
      check(
        '이동 전후 순서',
        s.events.findIndex((e) => e.name === 'pwd' && e.cwd.endsWith('/in')) <
          s.events.findLastIndex((e) => e.name === 'pwd' && e.cwd === '/lab/work'),
        s.events.filter((e) => e.name === 'pwd').length + '회',
      ),
    ],
    '.. 으로 이동하면 마지막 경로 조각이 사라집니다. 두 출력의 차이가 이동 근거입니다.',
    'cd .. 으로 한 단계 올라갈 수 있습니다.',
  )
  route(
    '1b',
    'blue/in',
    ['red/in'],
    { 'blue/in/guide': 'blue branch\n', 'red/in/guide': 'red branch\n' },
    'blue/in',
    '이름이 in인 두 폴더 중 현재 위치가 속한 상위 경로와 현 위치의 guide 내용을 모두 확인하세요.',
    'in이라는 이름만으로는 red와 blue를 구분할 수 없습니다.',
    ['pwd', 'cat guide'],
    ['pwd', 'cat ../../red/in/guide'],
    (s) => [pwd(s, '/lab/blue/in'), note(s, 'blue/in/guide')],
    '절대 경로의 blue와 해당 폴더의 안내 내용이 같은 대상을 가리킵니다.',
  )
  route(
    '2',
    'hub',
    ['hub/docs', 'hub/temp'],
    {},
    'hub/docs',
    '현재 목록을 조사하고 docs로 이동하세요.',
    '목록의 항목은 현재 폴더에서 바로 접근할 수 있습니다.',
    ['ls', 'cd docs'],
    ['ls', 'cd temp'],
    (s) => [list(s, 'hub')],
    'ls로 확인한 docs를 상대 경로로 사용했습니다.',
    'ls로 목록을 표시하고 cd 폴더명으로 이동합니다.',
  )
  route(
    '2a',
    'hub/temp',
    ['hub/docs', 'hub/temp/docs'],
    {},
    'hub/docs',
    '이웃 폴더 /lab/hub/docs에 도착하세요. 상위 폴더의 목록도 확인합니다.',
    '바로 아래 docs는 다른 폴더입니다.',
    ['ls ..', 'cd ../docs'],
    ['ls', 'cd docs'],
    (s) => [
      check(
        '이웃 목록',
        ran(s, 'ls', (e) => e.out.includes('docs') && e.out.includes('temp')) ||
          ran(s, 'tree', (e) => e.out.includes('temp')),
        s.events.find((e) => e.name === 'ls')?.out,
        '.. 의 목록을 보세요.',
      ),
    ],
    '../docs는 먼저 공통 부모로 올라간 뒤 이웃 폴더를 선택합니다.',
  )
  route(
    '2b',
    'base',
    ['base/public/out', 'base/private/out'],
    {},
    'base/private/out',
    '목록을 조사하고 private 아래의 out에 도착하세요.',
    'public과 private 모두 out을 포함합니다.',
    ['ls', 'cd private/out'],
    ['ls', 'cd public/out'],
    (s) => [list(s, 'base')],
    '상위 폴더까지 함께 지정하면 같은 이름의 목적지를 구별할 수 있습니다.',
  )
  route(
    '3',
    'start',
    ['start/one', 'start/two'],
    { 'start/guide': 'go two\n' },
    'start/two',
    '안내 파일을 찾아 읽고 표시된 폴더로 이동하세요.',
    'go 다음의 단어가 목적지입니다.',
    ['ls', 'cat guide', 'cd two'],
    ['ls', 'cd two'],
    (s) => [note(s, 'start/guide')],
    '안내 파일을 실제로 읽고 상대 경로를 현재 위치에 적용했습니다.',
    'cat 파일명으로 파일 내용을 출력합니다.',
  )
  route(
    '3a',
    'start',
    ['start/one', 'start/two'],
    { 'start/.route': 'go one\n', 'start/guide': 'archived\n' },
    'start/one',
    '점으로 시작하는 숨김 안내를 찾아 읽고 목적지로 이동하세요.',
    '일반 목록에는 숨김 항목이 빠집니다.',
    ['ls -a', 'cat .route', 'cd one'],
    ['ls', 'cat guide', 'cd two'],
    (s) => [note(s, 'start/.route')],
    '숨김 파일의 점도 이름의 일부입니다. ls -a로 확인할 수 있습니다.',
    'ls -a는 점으로 시작하는 항목도 보여 줍니다.',
  )
  route(
    '3b',
    'trip',
    ['trip/part', 'trip/part/end', 'trip/end'],
    { 'trip/first': 'part/next\n', 'trip/part/next': '../end\n' },
    'trip/end',
    'first부터 두 파일을 순서대로 읽고 각 파일이 있는 곳을 기준으로 경로를 해석해 최종 목적지에 도착하세요.',
    '두 번째 파일의 .. 은 part의 부모를 가리킵니다.',
    ['cat first', 'cd part', 'cat next', 'cd ../end'],
    ['cat first', 'cd part', 'cat next', 'cd end'],
    (s) => [
      note(s, 'trip/first'),
      note(s, 'trip/part/next'),
      check(
        '안내 순서',
        s.events.findIndex((e) => e.out === 'part/next\n') <
          s.events.findLastIndex((e) => e.out === '../end\n'),
        s.events.map((e) => e.out).join(' '),
      ),
    ],
    '상대 경로의 기준점을 각 안내 파일의 위치로 갱신하면 part/end를 피할 수 있습니다.',
  )
  function organize(id, f, edits, goal, focus, solve, wrong, why, guide) {
    const expected = { ...f, ...edits }
    for (const k in expected) if (expected[k] === null) delete expected[k]
    unit(
      'T02-' + id,
      () => lab(f),
      '시작 파일 · ' + Object.keys(f).join(', '),
      goal,
      'mkdir로 폴더를 만들고 cp로 복사합니다. mv는 이름이나 위치를 바꿉니다.',
      focus,
      solve,
      wrong,
      (s, z) => {
        const now = machine(s).files
        const keep = Object.keys(f).filter((k) => !(k in edits))
        return [
          check('목표 구조와 내용', same(now, absolute(expected)), Object.keys(now).join(', '), focus),
          guard(
            '다른 파일과 내용 유지',
            keep.every((k) => now['/lab/' + k] === f[k]) &&
              Object.values(f).every((v) => Object.values(now).includes(v)),
            keep.join(', ') || '이동 전 내용과 비교',
          ),
          ...(id === '2b'
            ? [
                check(
                  '안내서 확인',
                  read(s, '/lab/list'),
                  'list',
                  '대상 파일을 안내서에서 직접 확인하세요.',
                ),
              ]
            : []),
        ]
      },
      why,
      { guide },
    )
  }
  organize(
    '1',
    { note: 'v2\n' },
    { 'box/note': 'v2\n' },
    'box 폴더 안에 note 사본을 두고 원본을 보존하세요.',
    '대상 폴더를 먼저 준비해야 합니다.',
    ['mkdir box', 'cp note box/'],
    ['mkdir box', 'mv note box/'],
    '복사 후 같은 내용이 두 곳에 남습니다.',
    'mkdir 이름으로 만들고 cp 원본 폴더/ 로 복사합니다.',
  )
  organize(
    '1a',
    { note: 'v2\n' },
    { 'box/day/note': 'v2\n' },
    '없는 경로 box/day를 만들고 note를 원본과 함께 보관하세요.',
    '중간 경로 box도 없습니다.',
    ['mkdir -p box/day', 'cp note box/day'],
    ['mkdir box/day', 'cp note box/day'],
    'mkdir -p는 빠진 상위 폴더까지 만듭니다.',
    'mkdir -p 경로는 여러 단계를 만듭니다.',
  )
  organize(
    '1b',
    { note: 'v2\n', 'box/note': 'v1\n' },
    { 'box/note': 'v2\n', 'box/old': 'v1\n' },
    '원본 note를 유지하고 box 안의 구버전을 old로, 최신 사본을 note로 보관하세요.',
    '같은 이름으로 바로 복사하면 구버전이 사라집니다.',
    ['mv box/note box/old', 'cp note box'],
    ['cp note box'],
    '덮어쓰기 전에 이전 버전의 이름을 바꿔 두 버전을 구별했습니다.',
  )
  for (const [id, p] of [
    ['2', ''],
    ['2a', 'Team One/'],
  ]) {
    organize(
      id,
      { [p + 'old plan']: 'plan\n', [p + 'memo']: 'x\n' },
      { [p + 'old plan']: null, [p + 'new plan']: 'plan\n' },
      p + 'old plan의 파일명만 new plan으로 변경하세요.',
      p
        ? '상위 폴더에도 공백이 있습니다. 두 경로 모두 폴더를 유지하세요.'
        : '공백을 포함한 이름은 하나의 인자로 전달하세요.',
      ["mv '" + p + "old plan' '" + p + "new plan'"],
      [p ? "mv 'Team One/old plan' 'new plan'" : 'mv old plan new plan'],
      p
        ? '따옴표 안에 상위 폴더와 파일명을 함께 넣으면 폴더가 유지됩니다.'
        : '따옴표가 공백을 파일 이름 안에 유지했습니다.',
      "mv '원래 이름' '새 이름'처럼 입력합니다.",
    )
  }
  organize(
    '2b',
    { list: 'plan 01\n', 'plan 01': 'ok\n', 'plan 1': 'no\n' },
    { 'plan 01': null, 'final plan': 'ok\n' },
    'list가 가리킨 파일만 final plan으로 바꾸세요.',
    '01과 1은 서로 다른 이름입니다.',
    ['cat list', "mv 'plan 01' 'final plan'"],
    ['cat list', "mv 'plan 1' 'final plan'"],
    '안내서의 공백과 앞자리 0을 모두 보존해야 지정한 대상만 바뀝니다.',
  )
  organize(
    '3',
    { 'a/x': 'X', 'b/y': 'Y' },
    { 'out/x': 'X', 'out/y': 'Y' },
    '원본을 유지하고 out 아래에 x, y 두 사본을 모으세요.',
    '마지막 인자가 폴더면 여러 원본을 함께 복사할 수 있습니다.',
    ['mkdir out', 'cp a/x b/y out/'],
    ['mkdir out', 'mv a/x b/y out/'],
    '여러 원본과 대상 폴더를 한 번에 지정해 출처의 파일을 남겼습니다.',
  )
  organize(
    '3a',
    { 'x.log': 'X', 'y.txt': 'Y', temp: 'T' },
    { 'out/log/x.log': 'X', 'out/txt/y.txt': 'Y' },
    '원본을 유지하고 확장자별로 out/log, out/txt에 복사하세요. 확장자가 없으면 제외합니다.',
    '*는 확장자가 없는 이름도 포함합니다.',
    ['mkdir -p out/log out/txt', 'cp *.log out/log', 'cp *.txt out/txt'],
    ['mkdir -p out/log out/txt', 'cp x.log temp out/log', 'cp y.txt out/txt'],
    '*.log와 *.txt로 각각 선택하면 확장자가 없는 파일이 제외됩니다.',
    '*.txt는 .txt로 끝나는 이름을 선택합니다.',
  )
  organize(
    '3b',
    { 'east/a': 'E', 'west/a': 'W' },
    { 'out/east/a': 'E', 'out/west/a': 'W' },
    '원본과 이름을 유지하며 out 아래에 출처별 하위 폴더로 a를 각각 복사하세요.',
    '두 사본을 같은 폴더에 두면 나중 파일이 앞선 파일을 덮습니다.',
    ['mkdir -p out/east out/west', 'cp east/a out/east', 'cp west/a out/west'],
    ['mkdir out', 'cp east/a out', 'cp west/a out'],
    '출처별 폴더를 만들면 파일명과 두 내용 모두 유지할 수 있습니다.',
  )
  logs()
}
export function aggregate(files, variant) {
  const groups = new Map()
  for (const body of Object.values(files)) {
    for (const line of body.trim().split('\n')) {
      const [time, level, code, request] = line.split(/\s+/)
      if (!time || level !== 'ERROR') continue
      if (!groups.has(code)) groups.set(code, new Set())
      const bucket = groups.get(code)
      bucket.add(variant === '3b' ? request : bucket.size)
    }
  }
  return [...groups]
    .sort(([x, a], [y, b]) => (variant === '3a' ? b.size - a.size : 0) || x.localeCompare(y))
    .map(([code, g]) => g.size + ' ' + code)
    .join('\n')
}
function logs() {
  const pipes =
    '| 는 앞 명령의 출력을 다음 입력으로 보냅니다. > 는 파일을 교체하고 >> 는 뒤에 덧붙입니다.'
  function report(id, f, goal, focus, expected, good, bad, why, opt = {}) {
    unit(
      'T03-' + id,
      () => lab(f),
      '공백으로 구분된 행입니다. 입력 파일 · ' +
        Object.keys(f).join(', ') +
        '\n' +
        Object.entries(f)
          .map(([k, v]) => k + '\n' + v.trimEnd())
          .join('\n'),
      goal,
      pipes,
      focus,
      [good],
      [bad],
      (s, z) => {
        delete z.hosts.local.files['/lab/report.txt']
        const v = machine(s).files['/lab/report.txt']
        return [
          check(
            'report.txt의 내용과 순서',
            v !== undefined &&
              v
                .trim()
                .split('\n')
                .map((x) => x.trim().replace(/\s+/g, ' '))
                .join('\n') === (id.startsWith('3') ? aggregate(f, id) : expected),
            v,
            focus,
          ),
          sourceSafe(s, z),
        ]
      },
      why,
      {
        guide:
          pipes +
          ' ' +
          (id[0] === '1'
            ? 'grep 패턴 파일로 일치하는 행을 선택합니다.'
            : 'sort는 행 정렬, uniq -c는 연속된 같은 행의 개수, awk는 $1부터 필드를 다룹니다.'),
        ...opt,
      },
    )
  }
  const f = { 'app.log': '01 INFO boot\n02 ERROR db\n03 ERROR io\n' }
  report(
    '1',
    f,
    '오류 행만 원래 순서로 report.txt에 저장하세요.',
    'ERROR가 있는 두 행을 파일에 기록합니다.',
    '02 ERROR db\n03 ERROR io',
    'grep ERROR app.log > report.txt',
    'grep ERROR app.log',
    'grep이 고른 행을 리다이렉션으로 보관했습니다.',
  )
  report(
    '1a',
    { 'app.log': f['app.log'] + '04 INFO ERROR cleared\n' },
    '두 번째 필드가 ERROR인 행만 report.txt에 저장하세요.',
    '본문에만 있는 ERROR를 제외하세요.',
    '02 ERROR db\n03 ERROR io',
    `awk '$2=="ERROR"' app.log > report.txt`,
    'grep ERROR app.log > report.txt',
    '문자열 전체가 아닌 두 번째 필드를 검사하면 복구 안내가 빠집니다.',
  )
  report(
    '1b',
    { 'app.log': '01 api ERROR disk\n02 web ERROR api\n03 api INFO ERROR\n' },
    '서비스가 api이고 심각도가 ERROR인 행만 report.txt에 저장하세요.',
    '서비스는 두 번째, 심각도는 세 번째 필드입니다.',
    '01 api ERROR disk',
    `awk '$2=="api" && $3=="ERROR"' app.log > report.txt`,
    'grep api app.log | grep ERROR > report.txt',
    '두 필드의 역할을 분리해 다른 서비스의 언급을 제외했습니다.',
  )
  const pair = { 'a.log': '01 OK\n04 OK\n05 NO\n', 'b.log': '02 NO\n03 OK\n' }
  const seq = '01 OK\n04 OK\n03 OK'
  report(
    '2',
    pair,
    'a.log, b.log 순서로 OK 행만 report.txt에 모으세요.',
    '파일 이름 접두사는 넣지 않습니다.',
    seq,
    'cat a.log b.log | grep OK > report.txt',
    'grep OK a.log > report.txt; grep OK b.log > report.txt',
    '두 입력을 먼저 연결하면 앞선 결과가 덮이지 않습니다.',
  )
  report(
    '2a',
    { ...pair, 'report.txt': 'TIME STATUS\n' },
    '기존 report.txt 머리글 아래에 a, b 순서로 OK 행을 추가하세요.',
    '머리글도 보고서 일부입니다.',
    'TIME STATUS\n' + seq,
    'cat a.log b.log | grep OK >> report.txt',
    'cat a.log b.log | grep OK > report.txt',
    '>>는 첫 줄을 보존하고 선택한 행만 뒤에 붙입니다.',
  )
  report(
    '2b',
    pair,
    '두 로그에서 OK 행을 합쳐 시간순으로 report.txt에 저장하세요.',
    '03은 a의 두 번째 결과보다 앞섭니다.',
    '01 OK\n03 OK\n04 OK',
    'cat *.log | grep OK | sort > report.txt',
    'cat *.log | grep OK > report.txt',
    '파일 순서와 발생 순서를 구분해 합친 뒤 정렬했습니다.',
  )
  const log =
    '01 ERROR C\n02 ERROR B\n03 ERROR A\n04 WARN A\n05 ERROR B\n06 ERROR C\n07 ERROR A\n08 ERROR B\n'
  const collect = 'awk \'$2=="ERROR" {print $3}\' app.log | sort | uniq -c'
  const info =
    '시간 심각도 코드 형식입니다. ERROR만 세고 각 행은 건수 코드 형식으로 report.txt에 저장하세요. '
  report(
    '3',
    { 'app.log': log },
    info + '코드 오름차순으로 정렬합니다.',
    'WARN을 제외한 뒤 같은 코드를 붙여 셉니다.',
    null,
    collect + ' > report.txt',
    'cut -d" " -f3 app.log | sort | uniq -c > report.txt',
    '먼저 심각도를 제한하고 코드순으로 정렬해야 떨어져 나온 같은 코드까지 집계됩니다.',
    {
      alts: [["grep ' ERROR ' app.log | cut -d' ' -f3 | sort | uniq -c > report.txt"]],
      bad: [[collect], [collect + ' > report.txt', 'echo x >> app.log']],
    },
  )
  report(
    '3a',
    { 'app.log': log },
    info + '건수 내림차순, 동률은 코드 오름차순입니다.',
    '건수에만 역순을 적용하세요.',
    null,
    collect + ' | sort -k1,1nr -k2,2 > report.txt',
    collect + ' > report.txt',
    '첫 키의 n과 r은 수치 역순입니다. 둘째 키는 기본 오름차순으로 동률을 풉니다.',
    { bad: [[collect + ' | sort -rn > report.txt']] },
  )
  const dual = {
    'a.log': '01 ERROR A r1\n02 ERROR A r2\n',
    'b.log': '03 ERROR A r1\n04 ERROR B r1\n05 WARN A r4\n',
  }
  report(
    '3b',
    dual,
    '시간 심각도 코드 요청ID 형식입니다. 두 로그의 ERROR를 코드·요청ID 조합별로 한 번만 세어 코드순으로 report.txt에 건수 코드 형태로 저장하세요.',
    '시각이 달라도 같은 조합이면 한 번입니다. 다른 코드의 r1은 별개입니다.',
    null,
    "awk '$2==\"ERROR\" {print $3,$4}' *.log | sort -u | cut -d' ' -f1 | uniq -c > report.txt",
    'awk \'$2=="ERROR" {print $3}\' *.log | sort | uniq -c > report.txt',
    '코드와 요청을 함께 투영해 중복을 먼저 제거한 다음 코드별 개수를 구했습니다.',
    { bad: [['awk \'$2=="ERROR" && !seen[$4]++ {print $3}\' *.log | sort | uniq -c > report.txt']] },
  )
}
