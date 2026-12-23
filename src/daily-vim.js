import { lab, machine, tab } from './model.js'
import { keysIn, observed, check } from './course.js'
import { exercise, untouched } from './option-common.js'
function edit(id, title, flags, body, goal, concept, focus, correct, wrong, expected, why, extra = {}) {
  const actions = (keys) => [extra.open || 'vim guide', keysIn(keys + '<Esc>:wq<CR>')]
  exercise(
    'T21-' + id,
    title,
    'Vim · ' + flags,
    () => lab({ guide: body, reference: body }),
    'guide를 Vim으로 편집합니다. reference는 보관본입니다. ' +
      (extra.setup || '저장 후 편집기를 닫으세요.'),
    goal,
    concept,
    focus,
    actions(correct),
    actions(wrong),
    (s, z) => [
      check(
        'Vim 저장과 종료',
        !tab(s).vim &&
          observed(s, 'save', (e) => e.file === '/lab/guide' && e.body === expected) &&
          observed(s, 'close', (e) => e.file === '/lab/guide'),
        tab(s).vim ? '편집 중' : '셸',
        'guide를 Vim에서 저장하고 종료하세요.',
      ),
      check(
        '수정한 행과 순서',
        machine(s).files['/lab/guide'] === expected,
        machine(s).files['/lab/guide'],
        '남은 공백과 줄 순서, 누락된 행을 비교하세요.',
      ),
      untouched(s, z, ['guide']),
    ],
    why,
    { alts: extra.alt ? [actions(extra.alt)] : [] },
  )
}
export function register() {
  edit(
    '1',
    '한 행을 복사해 바로 아래에 붙이기',
    'yy · p',
    'start\ncheck\nend\n',
    '두 번째 행 check를 한 줄 더 넣어 check가 두 번 연속 나오게 하세요.',
    '일반 모드에서 yy는 행을 복사하고 p는 현재 행 아래에 붙입니다.',
    'j로 두 번째 행에 도착하세요. 마지막 행은 한 번만 있어야 합니다.',
    'jyyp',
    'yyp',
    'start\ncheck\ncheck\nend\n',
    '행 단위로 복사해 check의 내용과 두 줄의 순서를 유지했습니다.',
  )
  edit(
    '1a',
    '지정한 행 위에 복사본 삽입',
    'yy · P · G',
    'header\npayload\nfooter\n',
    '첫 행 header를 복사해 마지막 footer 바로 위에도 넣으세요. 원래 첫 행은 유지하세요.',
    '행을 복사한 뒤 대문자 P를 누르면 커서가 있는 행 위에 붙습니다.',
    'G는 파일 끝으로 이동합니다. footer는 여전히 마지막 행이어야 합니다.',
    'yyGP',
    'yyGp',
    'header\npayload\nheader\nfooter\n',
    '붙이기 위치를 바꿔 마지막 행을 밀어냈습니다. 원래의 header도 그대로 남았습니다.',
  )
  edit(
    '1b',
    '중복 없이 행 위치만 이동',
    'dd · p · P',
    'prepare\ndeploy\ntest\nfinish\n',
    '작업 순서를 prepare, test, deploy, finish로 고치세요. 어느 단계도 삭제하거나 중복하지 마세요.',
    'dd는 현재 행을 지우면서 레지스터에 보관합니다. 이어서 p나 P로 새 위치에 옮길 수 있습니다.',
    '한 행을 지우면 바로 아래 행이 현재 위치에 올라옵니다.',
    'jddp',
    'jyyp',
    'prepare\ntest\ndeploy\nfinish\n',
    '삭제 레지스터에 남은 deploy를 test 아래로 이동해 각 단계가 한 번씩만 남았습니다.',
    { alt: 'jjddkP' },
  )
  edit(
    '2',
    '커서가 있는 단어만 교체',
    'w · ciw',
    'mode debug stable\nowner dev\n',
    '첫 줄의 두 번째 단어 debug만 release로 바꾸세요. 나머지 단어와 공백은 유지하세요.',
    '일반 모드에서 w는 다음 단어로 이동하고 ciw는 현재 단어를 바꾸는 입력 모드를 엽니다.',
    '줄 끝까지 지우는 C를 사용하면 stable도 사라질 수 있습니다.',
    'wciwrelease',
    'wCrelease',
    'mode release stable\nowner dev\n',
    '바꿀 단어만 선택해 앞뒤 공백과 뒤의 stable을 유지했습니다.',
  )
  edit(
    '2a',
    '행 번호로 이동해 불필요한 단어 제거',
    'vim +3 · dw · :3',
    'test draft one\nlive two\nlive draft three\n',
    '세 번째 줄에서만 draft와 뒤의 공백 하나를 제거하세요. 첫 행의 draft는 유지하세요.',
    'vim +숫자 파일로 지정한 줄에서 시작합니다. dw는 현재 위치에서 다음 단어 앞까지 지웁니다.',
    '일반 모드의 :3과 Enter로도 세 번째 행으로 이동할 수 있습니다.',
    'wdw',
    'dw',
    'test draft one\nlive two\nlive three\n',
    '행 위치를 먼저 특정한 뒤 단어와 뒤따르는 공백을 같이 제거했습니다.',
    { open: 'vim +3 guide', setup: '이번에는 세 번째 행에서 시작할 수 있습니다.' },
  )
  edit(
    '2b',
    '분리된 줄을 합치고 일부 단어만 변경',
    'J · w · ciw',
    'mode\ndebug ready\nnote debug\n',
    '첫 두 줄을 mode release ready 한 줄로 합치세요. 마지막 note debug는 바꾸지 마세요.',
    '일반 모드에서 J는 다음 행을 현재 행 뒤에 합칩니다. 필요한 단어를 찾아 부분 변경할 수 있습니다.',
    '현재 행을 합친 다음 공백을 하나만 두고 두 번째 단어를 바꿉니다.',
    'Jwciwrelease',
    'J',
    'mode release ready\nnote debug\n',
    '서로 다른 줄에 있던 설정만 합치고 메모의 같은 단어는 그대로 남겼습니다.',
  )
  edit(
    '3',
    '현재 행에서 첫 일치만 치환',
    ':s/old/new/',
    'dev dev\ndev\n',
    '첫 행의 첫 번째 dev만 prod로 바꾸세요. 나머지 두 dev는 유지하세요.',
    '범위가 없는 :s는 현재 행을 대상으로 하고 g가 없으면 첫 일치만 바꿉니다.',
    '일반 모드에서 콜론을 입력하고 치환 명령 뒤에 Enter를 누릅니다.',
    ':s/dev/prod/<CR>',
    ':s/dev/prod/g<CR>',
    'prod dev\ndev\n',
    '치환 대상은 현재 행과 첫 번째 일치로 한정됐습니다.',
  )
  edit(
    '3a',
    '전체 파일의 모든 일치 치환',
    ':%s/old/new/g',
    'dev dev\nlive\ndev dev\n',
    '모든 행에 있는 dev 네 개를 prod로 바꾸고 live는 유지하세요.',
    '%는 전체 행 범위이고 맨 뒤의 g는 각 행 안에서 반복되는 모든 일치를 처리합니다.',
    '첫 번째와 세 번째 행의 두 번째 dev까지 확인하세요.',
    ':%s/dev/prod/g<CR>',
    ':%s/dev/prod/<CR>',
    'prod prod\nlive\nprod prod\n',
    '전체 행과 행 안의 모든 일치라는 두 범위를 각각 지정해 네 개를 고쳤습니다.',
  )
  edit(
    '3b',
    '특정 줄 범위의 주소만 변경',
    ':2,3s#old#new#g',
    'sample /v1\napi /v1 /v1\njob /v1\nnote /v1\n',
    '2~3행의 /v1만 모두 /v2로 바꾸세요. 예시와 마지막 메모의 경로는 유지하세요.',
    '행 번호 두 개로 범위를 지정합니다. 치환할 문자열에 슬래시가 들어 있을 때는 # 같은 다른 구분자를 쓸 수 있습니다.',
    '두 번째 줄에 주소가 두 번 나옵니다. 변경할 줄의 범위와 반복 여부를 함께 판단하세요.',
    ':2,3s#/v1#/v2#g<CR>',
    ':%s#/v1#/v2#g<CR>',
    'sample /v1\napi /v2 /v2\njob /v2\nnote /v1\n',
    '행 범위로 예시를 보호하고 다른 구분자로 경로를 그대로 입력했습니다.',
  )
}
