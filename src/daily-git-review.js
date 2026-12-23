import { sample } from './git.js'
import { wt, tip, advance, inspectOnly } from './git-start.js'
import { machine, same } from './model.js'
import { check } from './course.js'
import { exercise as task } from './option-common.js'
function code() {
  const s = sample({
    'src/start': 'boot\nTODO queue\n',
    'src/clean': 'ok\n',
    docs: 'TODO example\n',
    'src/old': 'todo retry\n',
  })
  machine(s).files['/lab/untracked'] = 'TODO personal\n'
  return s
}
function history() {
  const s = sample({ app: 'mode=safe\nport=80\nzone=us\n', docs: 'base\n' })
  advance(s, 'main', { app: 'mode=safe\nport=90\nzone=us\n' }, 'fix port', 'Hana')
  advance(s, 'main', { docs: 'note\n' }, 'fix docs', 'Jin')
  advance(s, 'main', { app: 'mode=safe\nport=90\nzone=kr\n' }, 'ship zone', 'Hana')
  return s
}
function review(cmd, predicate, label, tip) {
  return (s, z) => {
    const runs = s.events.filter((e) =>
      cmd === 'log' ? e.type === 'log' : e.type === 'inspectGit' && e.command === cmd && !e.code,
    )
    const hit = runs.find((e) => predicate(e, z))
    return [check(label, !!hit, hit?.out || runs.at(-1)?.out, tip), ...inspectOnly(s, z)]
  }
}
const stats = () => {
  const s = sample({ app: 'blue\n', docs: 'base\n', untouched: 'same\n' })
  wt(s).index.app = 'blue\ntest\n'
  machine(s).files['/lab/app'] = 'blue\ntest\n'
  machine(s).files['/lab/docs'] = 'new\n'
  return s
}
export function register() {
  task(
    'G14-1',
    '추적 파일 안의 일치 행과 줄 번호 조회',
    'git grep -n',
    code,
    '추적 파일과 개인 메모에 TODO가 섞여 있습니다. 대문자 표식만 조사합니다.',
    'git grep으로 모든 추적 파일의 대문자 TODO 행을 경로와 줄 번호까지 출력하세요. 미추적 파일은 제외하세요.',
    'git grep은 일반적으로 추적 파일의 작업 내용을 검색합니다. -n은 파일별 줄 번호를 추가합니다.',
    'docs와 src/start만 있어야 합니다. 소문자 todo는 이번 대상에서 제외합니다.',
    'git grep -n TODO',
    'git grep -in TODO',
    review(
      'grep',
      (e) => e.out === 'docs:1:TODO example\nsrc/start:2:TODO queue\n',
      '추적 경로와 줄 번호',
      '줄 번호와 대소문자 조건을 확인하세요.',
    ),
    '추적되지 않은 개인 메모는 결과에 들어가지 않습니다. 같은 표식의 실제 코드 위치를 파악했습니다.',
  )
  task(
    'G14-1a',
    '경로를 제한해 일치한 파일 이름만 조회',
    'git grep -il --',
    code,
    'src 내부에서만 표식을 조사합니다. 대소문자가 뒤섞여 있습니다.',
    'git grep으로 src 아래 TODO가 있는 파일 경로만 대소문자를 무시해 출력하세요. 본문은 제외하세요.',
    'git grep의 -i는 대소문자 무시, -l은 경로만 표시합니다. -- 다음에 폴더를 지정합니다.',
    'src/old도 포함하고 docs는 제외하세요.',
    'git grep -il TODO -- src',
    'git grep -l TODO -- src',
    review(
      'grep',
      (e) => e.out === 'src/old\nsrc/start\n',
      '소스 경로 두 개',
      '대소문자 무시와 경로 제한을 함께 적용하세요.',
    ),
    '같은 키워드의 표기가 달라도 소스 폴더로 범위를 좁혀 관련 경로만 얻었습니다.',
  )
  task(
    'G14-1b',
    '커밋 예정 스냅샷의 문자열 조사',
    'git grep --cached -nF',
    () => {
      const s = code()
      wt(s).index['src/start'] = 'boot\nFIX[1] queued\n'
      machine(s).files['/lab/src/start'] = 'boot\nfinished\n'
      return s
    },
    'src/start를 준비한 뒤 작업 트리를 다시 고쳤습니다. 인덱스에 남은 대괄호 포함 문구를 조사합니다.',
    'git grep으로 다음 커밋에 담길 FIX[1] 문자열의 경로, 줄 번호, 본문을 확인하세요. 준비 상태는 그대로 두세요.',
    '--cached는 인덱스를 대상으로 삼습니다. -F는 대괄호도 글자 그대로 찾습니다.',
    '작업 파일에는 해당 문구가 이미 사라졌습니다. git add로 상태를 바꾸면 단서도 사라집니다.',
    "git grep --cached -nF 'FIX[1]'",
    "git grep -nF 'FIX[1]'",
    review(
      'grep',
      (e) => e.cached && e.pattern === 'FIX[1]' && e.out === 'src/start:2:FIX[1] queued\n',
      '인덱스에만 남은 표식',
      '준비한 스냅샷과 일반 문자열 검색을 선택하세요.',
    ),
    '작업 트리에 사라진 행도 인덱스에는 남아 있어서 지금 커밋하면 기록됩니다.',
  )
  task(
    'G14-2',
    '행별 마지막 수정 커밋 확인',
    'git blame',
    history,
    'app의 세 줄은 서로 다른 시점에 바뀌었습니다.',
    'git blame으로 app 전체의 세 행에 대해 마지막 변경 커밋과 작성자를 조회하세요.',
    'blame은 지정한 시점의 각 줄이 어느 커밋에서 왔는지 보여 줍니다. 이 실습은 첫 부모의 텍스트 이력을 비교합니다.',
    '가장 최근 커밋의 작성자가 모든 행을 바꾼 것은 아닙니다.',
    'git blame app',
    'git log --oneline -- app',
    review(
      'blame',
      (e) => e.k === 'app' && same(e.ids, ['ca10001', 'ca10002', 'ca10004']),
      '세 줄의 변경 출처',
      '파일 전체의 줄별 정보를 확인하세요.',
    ),
    '현재의 첫 줄은 초기 커밋에, 나머지 두 줄은 각기 다른 수정에 연결됩니다.',
  )
  task(
    'G14-2a',
    '특정 줄의 작성자만 좁혀 확인',
    'git blame -L',
    history,
    '운영 포트가 바뀐 근거가 필요합니다. 다른 설정은 조사 범위에서 제외합니다.',
    'git blame으로 app의 두 번째 줄만 조회해 포트 변경 커밋과 작성자를 확인하세요.',
    '-L 시작,끝으로 조회할 줄을 양 끝 포함해 제한합니다.',
    '한 줄만 보려면 시작 번호와 끝 번호가 같습니다.',
    'git blame -L 2,2 app',
    'git blame app',
    review(
      'blame',
      (e) => e.k === 'app' && e.first === 2 && same(e.ids, ['ca10002']) && e.out.includes('port=90'),
      '포트 한 줄의 출처',
      '범위가 한 줄인지 확인하세요.',
    ),
    '포트 변경을 문서 수정과 분리해 해당 줄을 마지막으로 바꾼 커밋을 확인했습니다.',
  )
  task(
    'G14-2b',
    '과거와 현재의 같은 행 출처 비교',
    'git blame -L · HEAD~1',
    history,
    '배포 직전과 현재의 zone에 차이가 있습니다. 이전 스냅샷을 작업 폴더에 덮어쓰면 안 됩니다.',
    'git blame으로 직전 커밋과 현재 app의 세 번째 행만 각각 조사하세요. 서로 다른 값과 유래 커밋을 확인하세요.',
    'blame에서 파일 앞에 리비전을 지정하면 해당 과거 시점의 행을 추적합니다.',
    '직전 커밋에서 보이는 행의 출처는 더 과거의 커밋일 수 있습니다.',
    ['git blame -L 3,3 HEAD~1 -- app', 'git blame -L 3,3 HEAD -- app'],
    ['git blame -L 3,3 HEAD -- app'],
    (s, z) => [
      ...[
        ['zone=us', 'ca10001'],
        ['zone=kr', tip(z)],
      ].map(([text, oid]) =>
        check(
          text + '의 출처',
          s.events.some(
            (e) =>
              e.command === 'blame' &&
              e.k === 'app' &&
              e.first === 3 &&
              same(e.ids, [oid]) &&
              e.out.includes(text),
          ),
          s.events
            .filter((e) => e.command === 'blame')
            .map((e) => e.out)
            .join(' '),
          '같은 행을 두 시점에서 대조하세요.',
        ),
      ),
      ...inspectOnly(s, z),
    ],
    'zone의 이전 값은 초기 기록에서, 현재 값은 마지막 배포 커밋에서 왔습니다. 작업 파일을 변경하지 않고 비교했습니다.',
  )
  task(
    'G14-3',
    '준비한 변경의 규모 조사',
    'git diff --cached --stat',
    stats,
    'app에는 준비된 한 줄 추가가 있고 docs는 아직 작업 중입니다.',
    'git diff로 다음 커밋에서 바뀌는 파일별 규모와 전체 추가·삭제 줄 수를 요약해 출력하세요.',
    '--stat은 변경 규모를, --cached는 준비 상태와 HEAD의 차이를 선택합니다.',
    'app 한 경로에서 추가 한 줄, 삭제 0줄입니다. 파일명만 나와서는 규모를 알 수 없습니다.',
    'git diff --cached --stat',
    'git diff --stat',
    review(
      'diff',
      (e) => e.cached && same(e.names, ['app']) && e.added === 1 && e.removed === 0,
      '커밋 예정 통계',
      '준비된 변경의 통계를 선택하세요.',
    ),
    '아직 준비하지 않은 docs를 제외하고 다음 커밋에 실제로 추가되는 줄 수만 확인했습니다.',
  )
  task(
    'G14-3a',
    '작업 내용과 준비 내용의 규모 분리',
    'git diff --stat · git diff --staged --stat',
    () => {
      const s = stats()
      machine(s).files['/lab/app'] = 'blue\ntest\nnext\n'
      return s
    },
    '준비한 app에 다시 한 줄을 추가했습니다. docs에는 한 줄 교체가 있습니다.',
    'git diff로 준비한 변경과 미준비 변경의 통계를 각각 출력하세요. 각 범위의 추가와 삭제를 따로 확인하세요.',
    '기본 비교는 작업 트리와 인덱스, --staged는 인덱스와 HEAD의 차이를 셉니다.',
    '미준비 상태에는 두 파일이 포함됩니다. 한 줄을 교체하면 추가와 삭제에 한 줄씩 집계됩니다.',
    ['git diff --stat', 'git diff --staged --stat'],
    ['git diff --stat', 'git diff --cached --name-only'],
    (s, z) => [
      ...[false, true].map((cached) =>
        check(
          cached ? '준비 통계' : '미준비 통계',
          s.events.some(
            (e) =>
              e.command === 'diff' &&
              e.cached === cached &&
              e.added === (cached ? 1 : 2) &&
              e.removed === (cached ? 0 : 1),
          ),
          s.events.filter((e) => e.command === 'diff' && e.cached === cached).at(-1)?.out,
          '각 범위마다 통계를 요청하세요.',
        ),
      ),
      ...inspectOnly(s, z),
    ],
    'app이 양쪽 범위에 동시에 등장합니다. docs의 교체를 포함하면 미준비 변경은 두 줄 추가와 한 줄 삭제입니다.',
  )
  task(
    'G14-3b',
    '작성자와 메시지로 검토할 이력 선별',
    'git log --author --grep -i --oneline',
    history,
    '두 작성자가 fix로 시작하는 커밋을 남겼고 같은 작성자의 일반 배포 커밋도 있습니다.',
    'Hana의 커밋 중 메시지에 fix가 있는 것만 git log로 한 줄 요약해 확인하세요. 경로는 제한하지 마세요.',
    '--author는 작성자, --grep은 메시지를 좁힙니다. -i를 붙이면 대소문자를 구분하지 않습니다.',
    '작성자만 선택하면 ship zone이 포함되고 메시지만 찾으면 다른 사람의 문서 수정이 섞입니다.',
    'git log --oneline --author=Hana --grep=fix',
    'git log --oneline --grep=fix',
    review(
      'log',
      (e) => e.oneline && e.author && e.grep && !e.paths.length && same(e.shown, ['ca10002']),
      '작성자와 메시지 교집합',
      '두 검색 조건을 같은 조회에 적용하세요.',
    ),
    '작성자와 메시지를 함께 제한해 포트 수정만 남겼습니다. 이력의 규모를 조사할 때 검토 대상을 줄일 수 있습니다.',
    { alts: [['git log --oneline -i --author=hana --grep=FIX']] },
  )
}
