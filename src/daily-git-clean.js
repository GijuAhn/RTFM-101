import { same, absolute, machine } from './model.js'
import { check, guard } from './course.js'
import { sample, work } from './git.js'
import { wt, inspectOnly, preserveHistory, preserveWork } from './git-start.js'
import { ignored } from './git-inspect.js'
import { exercise as task } from './option-common.js'
function repo(pattern, other, tracked = {}) {
  const s = sample({ '.gitignore': pattern, app: 'stable\n', ...tracked })
  Object.assign(machine(s).files, absolute(other))
  return s
}
const inventory = () =>
  repo('*.tmp\ncache/\n!keep.tmp\n', {
    'cache/raw': 'cached\n',
    'build.tmp': 'temp\n',
    'keep.tmp': 'explicit\n',
    notes: 'draft\n',
  })
function query(cmd, fn, label, tip) {
  return (s, z) => {
    const list = s.events.filter((e) => e.type === 'inspectGit' && e.command === cmd && e.code === 0)
    const hit = list.find(fn)
    return [check(label, !!hit, hit?.out || list.at(-1)?.out, tip), ...inspectOnly(s, z)]
  }
}
function keepIndex(s, z) {
  return guard(
    '인덱스 유지',
    same(wt(s).index, wt(z).index),
    Object.keys(wt(s).index),
    '변경을 준비하거나 해제할 필요가 없습니다.',
  )
}
function rules(yes, no) {
  return (s, z) => {
    const f = work(s),
      bad = [...yes.filter((k) => !ignored(f, k)), ...no.filter((k) => ignored(f, k))]
    const copy = { ...f, '.gitignore': work(z)['.gitignore'] }
    return [
      check(
        '추적 제외와 예외',
        !bad.length,
        bad.join(', ') || '규칙 일치',
        '패턴을 적용할 폴더와 나중에 다시 포함할 예외를 구분하세요.',
      ),
      guard(
        '파일 본문과 기존 제외 규칙',
        same(copy, work(z)) && !!ignored(f, 'cache/local'),
        f['.gitignore'],
        '기존 cache 규칙과 다른 파일을 보존하세요.',
      ),
      keepIndex(s, z),
      preserveHistory(s, z),
    ]
  }
}
function cleanup(targets) {
  return (s, z) => {
    const expected = work(z)
    for (const k of targets) delete expected[k]
    const events = s.events.filter((e) => e.type === 'inspectGit' && e.command === 'clean')
    const preview = events.findIndex((e) => e.dry && same(e.names, targets))
    return [
      check(
        '정확한 범위 미리보기와 적용',
        preview >= 0 && events.slice(preview + 1).some((e) => !e.dry && same(e.names, targets)),
        events.map((e) => e.out).join(' '),
        '같은 대상 목록으로 -n을 먼저 확인한 뒤 -f를 사용하세요.',
      ),
      check(
        '대상 제거',
        targets.every((k) => !(k in work(s))),
        targets.filter((k) => k in work(s)).join(', ') || '제거됨',
        '미리보기만으로는 변경되지 않습니다.',
      ),
      guard(
        '나머지 작업 파일 유지',
        same(expected, work(s)),
        Object.keys(work(s)),
        '정리할 경로 밖의 메모와 추적 중인 파일을 유지하세요.',
      ),
      keepIndex(s, z),
      preserveHistory(s, z),
    ]
  }
}
export function register() {
  task(
    'G12-1',
    '생성 로그의 추적 제외 규칙 추가',
    '.gitignore · git status --ignored',
    () => repo('cache/\n', { 'debug.log': 'd\n', 'debug.log.txt': 'keep\n', 'src/api.log': 'x\n' }),
    '루트 .gitignore에 cache/ 규칙이 이미 있습니다. 하위 경로에도 로그가 생깁니다.',
    '기존 규칙을 유지하면서 모든 깊이에서 .log로 끝나는 이름을 제외하세요. .log.txt는 포함해야 합니다. 파일은 지우거나 준비하지 마세요.',
    '루트 .gitignore의 슬래시 없는 패턴은 하위의 같은 이름에도 적용됩니다. *는 이름의 여러 글자와 일치합니다.',
    '셸에서 별표가 펼쳐지지 않게 따옴표를 쓰고 기존 파일 뒤에 추가하세요.',
    "echo '*.log' >> .gitignore",
    "echo '/*.log' >> .gitignore",
    rules(['debug.log', 'src/api.log', 'next/other.log'], ['debug.log.txt', 'catalog', 'notes']),
    '확장자를 기준으로 미래의 로그도 제외했습니다. 기존 cache 규칙은 그대로 남아 있습니다.',
  )
  task(
    'G12-1a',
    '공유해야 할 예시 로그만 다시 포함',
    '.gitignore · !예외 · git status -s --ignored',
    () =>
      repo('cache/\n*.log\n', {
        'example.log': 'demo\n',
        'tmp.log': 'x\n',
        'sub/example.log': 'local\n',
      }),
    '모든 .log가 이미 제외됩니다. 루트 example.log만 공유해야 합니다.',
    '루트 example.log만 추적할 수 있게 예외를 추가하세요. 하위의 같은 파일명과 다른 .log는 계속 제외하고 인덱스는 유지하세요.',
    '!로 시작하는 규칙은 예외입니다. 루트 기준의 패턴은 앞에 /를 붙이고 일반 규칙 다음에 둡니다.',
    'example.log라는 동일한 이름이 하위에도 있습니다. 예외가 너무 넓지 않은지 확인하세요.',
    "echo '!/example.log' >> .gitignore",
    "echo '!example.log' >> .gitignore",
    rules(['tmp.log', 'sub/example.log', 'new/test.log'], ['example.log', 'notes']),
    '루트로 한정한 예외가 앞선 일반 규칙을 덮었습니다. 다른 폴더의 예시는 계속 제외됩니다.',
  )
  task(
    'G12-1b',
    '왜 특정 파일이 무시되는지 조사',
    'git check-ignore -v · --verbose',
    inventory,
    'build.tmp와 keep.tmp에 서로 다른 정책이 적용됩니다. cache의 하위 파일도 조사해야 합니다.',
    'git check-ignore로 build.tmp와 cache/raw에 적용된 출처·줄 번호·규칙을 한 번에 조회하세요. 설정과 파일은 유지하세요.',
    '-v는 무시된 경로뿐 아니라 마지막으로 일치한 규칙의 파일, 줄 번호와 패턴도 보여 줍니다.',
    '미추적 파일 목록만으로는 어떤 규칙이 적용됐는지 알 수 없습니다.',
    'git check-ignore -v build.tmp cache/raw',
    'git check-ignore build.tmp cache/raw',
    query(
      'check-ignore',
      (e) =>
        e.verbose &&
        e.out.includes('.gitignore:1:*.tmp\tbuild.tmp') &&
        e.out.includes('.gitignore:2:cache/\tcache/raw'),
      '두 경로의 제외 근거',
      '상세 출력을 확인하세요.',
    ),
    'build.tmp는 첫 줄의 확장자 규칙에, cache/raw는 두 번째 줄의 디렉터리 규칙에 일치합니다.',
  )
  task(
    'G12-2',
    '인덱스에 올라 있는 경로 목록 조회',
    'git ls-files · --cached',
    inventory,
    '추적 파일과 미추적 파일, 규칙으로 제외된 파일이 섞여 있습니다.',
    'git ls-files로 현재 추적 중인 경로만 모두 확인하세요. 작업 폴더와 인덱스는 유지하세요.',
    'git ls-files는 기본적으로 인덱스의 경로를 조회합니다. -o는 다른 파일을 찾는 옵션입니다.',
    '추적 중인 .gitignore도 하나의 파일입니다.',
    'git ls-files',
    'git ls-files -o',
    query(
      'ls-files',
      (e) => same(e.names, ['.gitignore', 'app']),
      '추적 경로 두 개',
      '기본 목록에는 추적 경로가 들어갑니다.',
    ),
    '인덱스에 있는 .gitignore와 app만 나왔습니다. 물리적으로 존재하는 파일 목록과는 다릅니다.',
  )
  task(
    'G12-2a',
    '제외 규칙을 반영한 미추적 목록 확인',
    'git ls-files -o --exclude-standard',
    inventory,
    'untracked 항목 중 다음 커밋 후보만 구분하려 합니다. keep.tmp는 예외로 포함된 이름입니다.',
    'git ls-files로 추적하지 않는 경로 중 제외 규칙에 걸리지 않은 항목만 확인하세요.',
    '-o는 미추적 파일을, --exclude-standard는 표준 제외 규칙을 적용합니다.',
    '규칙을 적용하지 않으면 build.tmp와 cache/raw도 나타납니다.',
    'git ls-files -o --exclude-standard',
    'git ls-files -o',
    query(
      'ls-files',
      (e) => same(e.names, ['keep.tmp', 'notes']),
      '커밋 후보만 조회',
      '제외 규칙까지 적용하세요.',
    ),
    '예외로 되살린 keep.tmp와 notes만 남았습니다. 제외된 파일의 내용은 그대로입니다.',
  )
  task(
    'G12-2b',
    '로컬 설정을 유지하며 추적만 중단',
    'git rm --cached · git status',
    () => repo('local.ini\n', {}, { 'local.ini': 'dev\n', shared: 'public\n' }),
    'local.ini는 추적 중이고 이후에 제외 규칙이 추가됐습니다. 로컬 사용을 위해 파일 자체는 필요합니다.',
    '커밋 전 상태에서 local.ini만 인덱스에서 삭제되도록 준비하세요. 로컬 파일과 기존 커밋, 나머지 인덱스는 그대로 유지하세요.',
    '.gitignore만으로 이미 추적된 파일이 빠지지 않습니다. git rm --cached는 인덱스에서만 경로를 뺍니다.',
    '일반 git rm은 작업 폴더의 파일도 없앱니다. ls와 git status를 구분해 확인하세요.',
    'git rm --cached local.ini',
    'git rm local.ini',
    (s, z) => {
      const expected = { ...wt(z).index }
      delete expected['local.ini']
      return [
        check(
          '설정 경로만 추적 해제',
          same(wt(s).index, expected),
          Object.keys(wt(s).index),
          '인덱스의 local.ini만 제거하세요.',
        ),
        preserveWork(s, z),
        preserveHistory(s, z),
      ]
    },
    '로컬 파일은 남고 다음 커밋에는 삭제만 준비됐습니다. 이후에는 제외 규칙이 다시 추가되는 것을 막습니다.',
  )
  task(
    'G12-3',
    '삭제 후보만 미리보기',
    'git clean -n · --dry-run',
    () => repo('*.tmp\n', { scratch: 'local\n', 'keep.tmp': 'ignored\n', 'new/note': 'draft\n' }),
    '루트의 미추적 파일, 미추적 폴더와 제외된 임시 파일이 있습니다. 아직 삭제하지 않습니다.',
    'git clean으로 루트의 미추적 일반 파일만 삭제 후보로 확인하세요. 모든 파일을 그대로 유지하세요.',
    '-n은 실제로 삭제하지 않고 후보를 표시합니다. -d는 미추적 디렉터리까지 포함합니다.',
    '미추적 폴더와 제외 파일은 후보 목록에도 없어야 합니다.',
    'git clean -n',
    'git clean -nd',
    query(
      'clean',
      (e) => e.dry && same(e.names, ['scratch']),
      '예상 삭제 목록만 확인',
      '미리보기에서 범위를 확인하세요.',
    ),
    '기본 범위의 후보만 확인했습니다. 미리보기라 실제 파일은 하나도 사라지지 않았습니다.',
  )
  task(
    'G12-3a',
    '경로를 제한한 미추적 폴더 정리',
    'git clean -nd -- · git clean -fd --',
    () =>
      repo('*.tmp\n', {
        'build/out': 'out\n',
        'build/nested/a': 'temp\n',
        'build/user.tmp': 'keep\n',
        'else/note': 'local\n',
      }),
    'build 안의 생성물만 정리합니다. 제외 규칙에 걸린 build/user.tmp와 다른 경로의 메모는 남겨야 합니다.',
    'git clean으로 build 안의 일반 미추적 파일 두 개만 미리 본 후 실제로 제거하세요. 제외된 파일과 다른 경로는 유지하세요.',
    '-d는 디렉터리까지, -f는 실행을 뜻합니다. -- 뒤에서 경로를 제한합니다.',
    '범위를 지정하지 않으면 else/note도 대상에 들어갑니다. 미리보기와 실행 대상이 같아야 합니다.',
    ['git clean -nd -- build', 'git clean -fd -- build'],
    ['git clean -nd', 'git clean -fd'],
    cleanup(['build/nested/a', 'build/out']),
    '대상을 build로 제한해 다른 작업의 메모와 제외 규칙에 걸린 로컬 파일을 보존했습니다.',
  )
  task(
    'G12-3b',
    '무시된 산출물만 정리',
    'git clean -ndX · git clean -fdX',
    inventory,
    '일반 미추적 파일에는 아직 저장하지 않은 작업이 있습니다. 제외 규칙으로 무시되는 산출물만 정리합니다.',
    'git clean으로 무시된 파일만 미리 본 뒤 하위 경로까지 제거하세요. 일반 미추적 파일 두 개와 추적 파일은 보존하세요.',
    '대문자 -X는 제외된 파일만, 소문자 -x는 제외 파일까지 포함한 전체를 선택합니다.',
    'keep.tmp는 예외이므로 삭제하지 않습니다. 미리보기에서 notes도 없어야 합니다.',
    ['git clean -ndX', 'git clean -fdX'],
    ['git clean -ndx', 'git clean -fdx'],
    cleanup(['build.tmp', 'cache/raw']),
    '대문자 X로 제외된 파일만 정리했습니다. 추적 전인 작업과 명시적 예외는 남았습니다.',
  )
}
