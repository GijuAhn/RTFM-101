# RTFM-101 작업 기록

**현재 통합본은 터미널·Git·SSH·Docker·Network·Oracle SQL 138레벨 1,242개다.** 가장 아래의 통합 검수 결과가 최신 상태다. 이전 단계의 수치와 미완료 표시는 당시 기록으로 보존한다. [전체 과제 ID와 판정](verification/RESULTS.md) · [난이도 및 명령 색인](verification/CURRICULUM.md) · [실행 안내](README.md)

## 재개 방법

PROJECT_PROMPT.md 전체와 이 파일을 읽고 git status --short, npm ci --ignore-scripts, npm test로 실제 상태와 대조한다. 단계별 통과 후에만 다음 단계로 이동한다. 작업 중 파일은 로컬에 유지한다. 커밋, 푸시, 외부 배포는 별도 요청이 필요하다.

## 계획과 최초 상태

원본 PROJECT_PROMPT.md 단독, main에 커밋 없음. 원문 SHA256 0DF53AB07A4C5C2E154861545B1F7481DE2B8BBB5371A2B5E2E3011C57EECF53. 별도 저장소 지침이나 기존 실행 코드 없음. Node 24, Git for Windows, Vim, Chrome, Edge 사용 가능.

1. 가상 파일 공유, 세션 분리, 충돌·취소, 격리 비교 시험
2. T01-1, G01-1의 브라우저 최초 학습과 복원
3. 두 주제 Lv1~3 총 54개
4. 두 주제 Lv4~7 추가 72개
5. 두 주제 Lv8~10 추가 54개
6. 원문 대조, 전체 검수, 재현 가능한 인수인계

착수 당시에는 완료한 과제가 없었고 1단계 위험 시험부터 진행했다. 최신 상태는 마지막 단계와 [검증 대장](verification/RESULTS.md)을 따른다.


### 1단계 통과 · 2026-12-21

- node tools/risk.js 통과. 실제 Git for Windows Vim에서 저장한 파일을 Bash로 읽어 파이프 결과를 대조했고 git merge-file과 충돌 마커가 일치했다. 가상 병합 중단 시 무관한 파일이 남았다. 다른 호스트의 파일과 동일 호스트의 두 탭 위치가 분리됐다. 실제 경로·네트워크 명령 접근 실패, 무한 반복 제한 후 재입력을 확인했다. Windows 샌드박스에서 MSYS가 차단되어 실제 도구 대조만 외부 권한으로 실행했고 Bash의 고정 PATH를 지정했다.
- 네이티브 실행은 초보자 무설치와 호스트 격리 요건 때문에 제외했다. 검토한 @ai-ecoverse/wasm-git은 별도 커널, sh, sed 및 원격 프로세스가 필요하다. 교육에 필요한 인덱스, 커밋 DAG와 충돌 스냅샷을 직렬화 가능한 모형으로 구현한다. 브라우저용 just-bash의 메모리 파일 시스템, 세션별 상태, 키 기반 Vim을 사용한다. 제품 세션 동작 대조 자료는 [세션 관리자](https://www.vandyke.com/products/securecrt/session_management.html)와 [로그](https://www.vandyke.com/support/tips/configure-automated-logging-in-securecrt.html)다. 실제 접속은 없다.
- 과제 0/180. 다음은 2단계 T01-1, G01-1과 전용 Worker, 브라우저 동선이다.


### 2단계 통과

node tools/build.js 및 node tools/browser.js 통과. Chrome에서 T01-1, G01-1 두 과제에 홈으로 진입, 자동 초점, 직접 오답 입력과 판정, 힌트 한 단계, 오답 보존, 재입력, 성공, 새로고침, 초기화 후 재통과, 두 주제 합계 2건을 확인했다. 브라우저 빌드가 참조하던 미지원 zlib는 명시적 오류로 처리했다. 완료 2/180. 다음은 Lv1~3 나머지 52개, 공통 검증 및 복습 복귀다.


### 3단계 통과

T01~T03, G01~G03의 각 1/1a/2/2a/3/3a/1b/2b/3b 총 54개 완료. node tools/check.js 3 → 54/54, ID별 초기·오답·정답·초기화·재풀이 결과는 verification/lv1-3.json. node tools/build.js, node tools/browser.js → Chrome 54/54, T01-1b → T01-1 → T01-1b 복귀와 진도 분리 통과. T03-3a 공백 정렬과 원문 상세 표의 제목 덮어쓰기를 수정했다. 브라우저 검증은 자동 입력으로 진행했고 신규 학습자 대상 사용자 연구는 진행하지 않았다. 다음은 T04~T07, G04~G07 72개다.


### 4단계 통과

T04~T07, G04~G07의 모든 접미사 72개 추가, 누적 126/180. node tools/check.js 7 → 126/126, verification/lv1-7.json 참조. node tools/build.js 이후 node tools/browser.js 'T0[45]', 'T0[67]', 'G0[4567]' 각각 Chrome 18/18, 18/18, 36/36. Vim 실제 키 입력, 탭과 로그, 조건별 숨은 입력 재실행, 충돌·rebase·선별 적용을 확인했다. 화면 전환을 기다리는 테스트를 수정하고 Git 전후 비교 표시를 추가했다. node tools/browser.js '^G06-3$'에서 잘못 작업한 호스트·브랜치 수정 및 충돌 중단·재개 후 재채점 통과. 다음은 T08~T10, G08~G10 54개다.


### 5단계 통과

T08~T10, G08~G10의 각 유형 54개 추가. 전체 180/180의 초기·오답·정답·초기화·재풀이 검사 통과. Chrome에서 node tools/browser.js '^T(08|09|10)' 및 '^G(08|09|10)' 각각 27/27. 실행 중 출력 갱신과 채점의 경합을 수정했고 Git 복구 명령과 검사 도구 등록 후 전체 검사를 다시 통과했다. 호스트별 쓰기 횟수, 백업 및 재실행 로그, bisect 후보, 분리된 작업 트리, 늦게 도착한 동료 커밋과 태그 생성 시점을 대조했다. 다음은 6단계 인수 검수, 회귀, 정적 검사와 README다.


### 6단계 통과 · 최종 인수

**완료 180/180, 미완료 과제 0개.** [완료 ID와 조건별 검증 대장](verification/base-180/RESULTS.md)에서 20개 레벨 전체를 확인한다. terminal-101과 git-101은 각각 기준 30/30, 변형 30/30, 응용 30/30이다. 명세 원본의 SHA256은 최초 대조값과 같다. 로컬에 소스·문서·빌드만 남겼고 커밋, 푸시, 외부 배포는 하지 않았다.

| 확인 범위 | 재현과 실제 결과 |
| --- | --- |
| 정적 검사 및 빌드 | npm run lint, npm run build 통과. 별도 빈 폴더에 패키지 파일과 소스만 복사해 npm ci --ignore-scripts 후 재빌드했다. app.js 바이트 일치 및 180/180 재통과. npm audit --omit=dev 검사 당시 보고 0건 |
| 자동 판정 | npm test 및 node tools/check.js 3, 7 통과. [54개](verification/base-180/lv1-3.json)·[126개](verification/base-180/lv1-7.json)·[180개](verification/base-180/lv1-10.json)의 초기 거절, 오답 거절, 성공, 초기화, 재풀이와 채점 전후 불변성을 검증했다. 변형·응용 120개 포함 |
| 실브라우저 전수 | [Chrome 160.0.8195.19](verification/base-180/chrome-all.json)에서 180개 모두 실제 입력 경로로 초기 거절 → 조건별 오답 거절 → 초기화 → 정답 통과. 새로고침 후 180/180, 주제 각각 90/90. Playwright 임시 프로필과 화면 조작을 사용했으며 정답 상태 직접 주입은 없다 |
| 조작과 격리 | [Chrome](verification/base-180/chrome-edge.json), [Edge 159.0.4402.72](verification/base-180/msedge-edge.json)에서 20개 레벨 탐색, 키보드 진입·이탈, 기록과 편집, 오입력, 긴 실행과 중단·재시작·초기화, 파일 격리, 출력의 HTML 무력화, Vim 및 충돌 상태 복원, 375px 화면, HTML 직접 열기 통과. Edge는 이 추가 검사 8묶음만 집계했다 |
| 기술 대조 | node tools/risk.js 최종 재통과. 실제 Bash·Vim과 Git 충돌 파일에 고정 입력을 사용했다. 실제 장비·SSH·실제 원격 저장소는 호출하지 않았다. 참고 문서와 동작 한계는 [README](README.md)에 정리했다 |
| 인수 파일 | dist/index.html 직접 열기와 로컬 서버 모두 확인했다. dist/RTFM-101.zip의 HTML, JS, CSS, 두 글꼴과 라이선스 3개를 압축 해제 스트림으로 SHA256 대조해 8/8 일치했다. ZIP SHA256 848EE52E1CAAFE9DD06C24AF7C70BAD94E73D865B83AFE8ED31E141A38F4009B |

재검사 중 발견한 G07-3b 취소 이력 오판은 최종 이력에 연결된 선별 적용만 검사하도록 수정했다. 변경된 로그 분포, T05-3 잘못된 호스트, G02-3의 동등 풀이 및 보존 위반, 병합과 선별 적용 재시도, Lv10의 누락된 재검증도 회귀 시험에 포함했다. Edge에서는 Alt+O, Alt+I 직후 홈 이동에 시간이 초과됐다. Tab과 Shift+Tab 경로의 홈 이동과 Alt 단축키의 초점 이동은 각각 통과했다. 두 동작을 연달아 수행한 Edge 경로는 통과로 집계하지 않는다. 실제 초보자 대상 사용성 조사와 모바일 장치 실측은 실시하지 않았다.

재개할 때는 npm run verify로 정적 검사, 상태 검사, 빌드, Chrome 전수·화면 검사와 node tools/report.js의 ID·빌드 일치 검사를 다시 실행한다. 이번 빌드의 ZIP은 별도 묶음이므로 이후 소스가 바뀌면 재빌드 후 새 이름으로 다시 묶고 대조한다. 후속 변경 요청 전까지 남은 구현 단계는 없다.


## 후속 요청 · 고빈도 옵션 실습 확장

기존 T08-1, T08-1a, T08-1b에는 권한 조정이 있었으나 cp -pr 전용 과제가 없었다. 실행 전 대조에서 기본 cp와 cp -p가 같은 권한을 만들고 cp -pr의 디렉터리 모드가 누락되며 chmod -R의 X가 일반 파일까지 실행 가능하게 바꾸는 문제를 확인했다. 이전 180개 대장은 verification/base-180에 보존했다. 기존 진도 ID와 PROJECT_PROMPT.md를 유지한다.

1. 메모리 파일 권한, 재귀 복사와 옵션 동작 보정, 회귀 검증
2. T11~14 및 G11의 각 9개 과제, 직접 선택 가능한 옵션 목록, 확장된 진도·추천 경로와 검증기
3. 225개 전수 채점, 실브라우저, 새 패키지와 기록 갱신


### 확장 1단계 완료 · 파일 동작 및 회귀

가상 볼륨은 항목별 모드와 수정 시각, 세션별 umask를 보존한다. cp 재귀·보존·덮어쓰기 방지, chmod 숫자·기호·참조·재귀, 조건부 X, mkdir -pm, ls -l과 stat, sed -i.bak 및 Git status·log의 관찰 결과를 보강했다. npm run lint, node tools/check.js 10(180/180), node tests/conditions.js, node tests/file-options.js 통과. 재귀 복사 7개 동등 표현과 일반 복사, 기존 대상, 쓰기 후 모드, 잘못된 옵션, 읽기 거부를 포함한다. 사용자와 그룹은 단일 가상 계정으로 고정한다.

다음 작업은 5개 옵션 레벨과 목록·진도 연동이다.


확장 2단계 중간 점검 · T11-1~T11-3b와 T12-1~T12-3b를 입력 경로로 검사해 18/18 통과. cp -pr의 재귀 누락, 속성 누락, 빈 폴더와 숨긴 파일 삭제, 원본 변조, 기존 이름 충돌을 거절하고 cp -rp, cp -R -p, cp -a 및 긴 옵션 표기를 허용했다. 독립 과제 코드와 검사 데이터는 src/options-permissions.js 및 src/options-copying.js에 있다. 이어서 T13, T14, G11, 과제 목록을 연결한다.


### 확장 2단계 완료 · 45개 실습과 과제 탐색

T11~T14 36개와 G11 9개를 기존 과제와 동일한 입력·채점 구조에 연결했다. 상단 옵션 연습에서 ID, 작업명 또는 옵션으로 찾을 수 있다. 기존 T02와 T08에서는 권한 및 복사 실습으로 바로 갈 수 있다. T10-3b와 G10-3b 다음에 새 레벨을 추천하며 기존 완료 키는 유지했다.

npm run lint, npm test, npm run build 통과. verification/lv1-14.json에 225/225의 검사 결과를 기록했다. 25레벨 탐색, 권한 재시도, 복사 결과 재로딩 포함 Chrome 10묶음을 사전 확인했다. 이 과정에서 cp -pr 검색이 --preserve도 포함한 점을 수정했다. T12-2에는 서로 다른 수정 시각을 설정해 모드와 시각을 개별 비교하고, 확장 3단계에서 최종 빌드로 모든 브라우저 검사를 다시 수행한다.


### 확장 3단계 완료 · 225/225 검수 및 오프라인 인수

**완료 225개, 미완료 0개.** 기존 두 주제 180개 ID를 유지하고 T11~T14 및 G11에 각각 기준·변형·응용 3개씩 추가했다. [225개 과제별 대장](verification/base-225/RESULTS.md)은 각 과제의 ID, 오답에서 검출한 조건, 구현 및 통과 수, 빌드 지문을 포함한다. [최초 180개 대장](verification/base-180/RESULTS.md)은 당시 판정을 보존한다.

| 확인 범위 | 검증 근거 |
| --- | --- |
| 터미널 | 14레벨, 기준 42/42 · 변형 42/42 · 응용 42/42, 합계 126/126 |
| Git | 11레벨, 기준 33/33 · 변형 33/33 · 응용 33/33, 합계 99/99 |
| 정적 검사, 상태와 브라우저 전수 | npm run verify 통과. [실행기](verification/base-225/lv1-14.json)는 225개 초기 거절, 조건별 오답 거절, 성공, 초기화 후 재풀이와 불변성을 확인했다. [Chrome 160.0.8195.19](verification/base-225/chrome-all.json)는 225개를 실제 입력과 버튼으로 검사했다. 초기 거절, 오답 거절 및 초기화 후 정답 통과 각각 225개, 새로고침 후 완료 225개 |
| 조작·격리 | [Chrome](verification/base-225/chrome-edge.json)과 [Edge 159.0.4402.72](verification/base-225/msedge-edge.json) 각각 10묶음 통과. 25레벨 탐색, 검색, cp -r 거절과 cp -pr 보존, chmod x와 X의 차이·수동 복구, umask 복원, 중단·격리, 키보드, Vim과 Git 복원, 375px 화면, 파일 직접 열기를 포함한다. Edge는 샌드박스 내부의 TransactNamedPipe 오류 후 승인된 외부 실행에서 일회용 프로필을 사용했다. Edge에서 전체 225개를 순회하지는 않았다 |
| 기존 진도 | [이전 버전에서 갱신](verification/base-225/upgrade.json) 통과. 원본 ZIP을 푼 뒤 node tests/upgrade.js .qa/reopen-180 실행. 같은 주소에서 T01-1과 G01-1 완료, T02-1의 파일·입력 초안·힌트·마지막 과제 복원 후 새 T12-2 완료와 재로딩을 확인했다 |
| 인수 파일 | [225개 ZIP](dist/RTFM-101-225.zip)의 [8개 파일 SHA256](verification/base-225/package-225.json) 일치. ZIP SHA256 0D0CE142CAE3DEA9980610DE02C772DA2971B20EC20A6E559BC804DBD3132033. [압축 해제본](verification/base-225/offline-options.json)을 node tests/offline-options.js .qa/reopen-225로 재검사했다. Chrome 파일 주소에서 신규 45개 모두 옵션 목록으로 진입·통과하고 새로고침 후 45/225 유지, 외부 요청과 페이지 오류 0건. 추가 검사 코드까지 npm run lint 통과 |

권한은 가상 소유자와 그룹 user 고정, 표준 9비트 모드와 수정 시각 범위로 검증했다. ACL·실제 소유권 변경·접근 시각·특수 비트·링크는 다루지 않는다. 실제 장비와 SSH 또는 사용자 브라우저의 학습 기록에는 접근하지 않았다. 기존 180개 ZIP과 PROJECT_PROMPT.md의 지문은 유지했다. 커밋·푸시·외부 배포 없음.

재개 시 [README](README.md)와 이 절을 읽고 npm run verify로 현재 상태를 대조한다. 이전 ZIP과 최신 ZIP을 각각 별도 폴더에 풀면 갱신과 오프라인 재검사를 반복할 수 있다. 소스가 바뀌면 빌드 지문과 ZIP 대장을 다시 대조한다. 이번 요청에 남은 구현 항목은 없다.


## 실무 명령 전수 점검 · 225개 기준선

기존 25레벨 전체의 기준·변형·응용과 대표 풀이를 읽고 실행기와 비교했다. unlink, ln, readlink, id, ps, df의 시험 입력은 명령을 찾지 못해 종료 코드 127을 반환했다. rm, rmdir는 등록돼 있으나 삭제 범위를 고르는 과제가 없었다. 기존 파일 동기화는 stat의 결과만 저장해 심볼릭 링크와 압축 데이터를 명령 사이에 보존할 수 없다. Git 정리·추적 제외와 행별 조사, Vim 복사·치환, 환경 설정·구조화 자료 처리도 추가 실습이 필요하다. 사용 빈도는 실측 순위가 아니라 CLI 파일 관리, 배포·운영, 셸 자동화, Git 협업에서 반복하는 작업을 기준으로 판단한다.

기존 225개 검증 기록을 verification/base-225로 복제했다. 원본 문서와 이전 두 ZIP은 계속 보존한다.

1. 파일·링크·압축·운영·Vim·Git 동작 구현과 독립 회귀 검사
2. T15~T21, G12~G14 총 90개와 전체 명령 검색 및 누락 점검표 구현, 기존 225개 포함 상태 검사
3. 전수 브라우저, 이전 진도와 새 ZIP 검증 후 기록 갱신


### 실무 확장 1단계 통과

파일명과 링크를 분리하고 하드 링크의 쓰기·권한을 동기화했다. unlink, ln, readlink, realpath, rm과 rmdir, 소유권, 이진 파일 저장과 tar·gzip, 가상 프로세스·서비스·로그와 고정 HTTP 응답, Vim 행 복사·치환, Git 추적 제외·정리·조사 동작을 추가했다. npm run lint, npm test의 기존 225/225와 tests/daily.js 통과. tar -tzf .qa/daily.tar.gz와 tar -xOzf .qa/daily.tar.gz tree/a에서 브라우저와 같은 실행기가 만든 트리의 숨김 항목·빈 폴더·본문을 확인했다.

추가 요구를 반영해 레벨 번호와 난이도를 분리한다. src/levels.js에서 기초·초급·중급·고급 네 기준과 레벨별 배지를 정의했다. 홈 추천, 레벨 선택과 과제 제목, 검색, 다음 레벨에서 배지를 표시하고 레벨 목록과 명령 검색에서 난이도를 필터링한다. 다음은 새 90개 과제 연결과 전체 레벨·배지 검사다.


실무 확장 2단계 중간 점검 · T15~T21의 63개가 각자의 초기 거절·오답 거절·정답·보존 검사에 통과했다. tests/daily.js에서 회귀 사례를 별도로 관리한다. 신규 터미널 과제에는 링크의 수명, 제한된 관리자와 일반 사용자, 실제 gzip·tar 파일 복구, 프로세스·서비스 표본과 로그 추적, 셸 경로와 변수, JSON 고정 응답, Vim 행·단어·범위 편집이 있다. 다음은 Git 세 레벨과 난이도 전수 검증이다.


### 실무 확장 2단계 통과 · 중단 지점 재확인

중단 지점에서 원본 문서와 기존 두 ZIP의 SHA256, 작업 트리, 소스와 검증 파일을 대조했다. 직전 Chrome 전수 결과는 225개 버전이라 새 빌드의 증거로 사용하지 않았다. T15~T21과 G12~G14에 90개를 추가했다. 링크를 따라 cd한 뒤 다음 명령이 이전 위치를 쓰던 문제와 du 결과에 sort -hr를 적용할 때 단위를 놓치던 문제를 수정하고 tests/daily.js에 회귀 검사를 넣었다. tar의 분리 옵션과 history 조회의 공백·선행 0을 허용한다.

npm run lint, npm test, npm run build 통과. [실행기](verification/lv1-21.json)에서 전 과제 초기 거절·오답 거절·정답·초기화·재풀이 315/315. [점검표](verification/CURRICULUM.md)를 node tools/audit.js로 생성하며 180개 및 225개 ID의 누락과 상대 순서 변경을 검사했다. 터미널 21레벨 189개, Git 14레벨 126개. 배지별 레벨은 기초 3, 초급 12, 중급 13, 고급 7이다. 처음부터 네 배지를 모든 레벨에 부여하며 학습 순서와 바로가기는 유지한다.

다음 단계는 npm run verify로 최종 빌드의 Chrome 전수 검증, Edge 조작·격리 검사, .qa/reopen-180과 .qa/reopen-225에서 같은 주소의 진도 복원 및 315개 ZIP을 새 경로에서 다시 여는 검사다. 이전 증거는 verification/base-180 및 verification/base-225에 보존했다.


### 실무 확장 보완 · 36레벨과 324개

315개 버전의 Chrome 전수 검사는 T17-2에서 실패했다. Node에서 사용하는 gzip 의존성이 브라우저에서 비활성화돼 있었다. 이 결과는 완주로 집계하지 않았다. tar와 동일하게 용량 제한이 있는 CompressionStream과 DecompressionStream으로 gzip, gunzip, zcat을 처리한다. 이진 리다이렉션, 한글 파이프, 기존 파일 충돌, 압축 검사와 손상 입력 거절을 tests/daily.js로 확인했다.

추가 대조에서 cp -pr의 ops 그룹, 가상 관리자 cp -pn이 건너뛰는 파일의 소유권, cp -a의 독립적인 하드 링크 쌍과 깨진 링크 복제도 수정했다. du -s는 직속 일반 파일을 누락하지 않도록 깊이를 제한했다. [중급] T22에 find -perm, 그룹·하드 링크 보존, 용량 합계와 순위 9개를 추가했다. 225개 이후 총 99개 추가. npm run lint, npm test, npm run build 통과. [실행기](verification/lv1-22.json) 324/324와 node tools/browser.js '^(T17|T18|T19|T20|T21|T22)-' 54/54 통과. 옵션 검색에서 cp -pr이 T22-2까지 4건으로 늘어난 것을 확인하고 검증 목록도 수정했다. 이제 324개 최종 빌드에서 전수 검사와 이전 진도 복원, ZIP 확인을 진행한다.


### 실무 확장 3단계 · 인수 파일 및 복원 검사

- [최종 ZIP](dist/RTFM-101-324.zip)은 PowerShell ./tools/package.ps1로 생성했다. SHA256 43001F56F6ACE64BD6E8B878A7DEBEDD629AEAA2F109302873A610D6BF6237F7. [자산 지문](verification/package-324.json)의 8개 파일 각각과 dist를 비교했다. ZIP을 .qa/reopen-324에 풀어 node tests/offline-options.js .qa/reopen-324 실행. [오프라인 결과](verification/offline-options.json)에서 324개 검색 ID가 모두 일치했고, 확장 과제 전부 144/144를 파일 주소에서 직접 입력·완료했다. 홈 재로딩 후 144/324, 외부 요청 및 페이지 오류 0건. [네 배지](verification/level-badges.png)와 [복사 옵션 검색](verification/option-badges.png)은 이 압축 해제본에서 캡처했다. 각 주제의 네 필터가 실제로 표시한 레벨 수 또한 분류표와 일치했다.
- [이전 180개](verification/upgrade-180.json)와 [이전 225개](verification/upgrade-225.json)를 각각 같은 주소에서 324개로 갱신했다. node tests/upgrade.js .qa/reopen-180, node tests/upgrade.js .qa/reopen-225 통과. T01-1과 G01-1의 완료 이력, T02-1의 파일·입력 초안·힌트·마지막 과제, T15-1a 추가 통과와 새로고침 후 이력을 확인했다. 다른 경로나 브라우저 프로필 간 진도 이동은 검증하지 않았다.
- [Edge 159.0.4402.72](verification/msedge-edge.json) 조작과 격리 12묶음 통과. 샌드박스에서 TransactNamedPipe 오류가 발생해 승인된 외부 실행에서 일회용 프로필로 검사했다. 36개 레벨 진입과 양쪽 네 배지 필터, 키보드·검색·권한과 복사, 링크와 압축 복원, 중단·격리, Vim 및 Git 복원, 375px, 파일 직접 열기 포함. Edge의 과제 전수 검사는 시행하지 않았다.


### 실무 확장 3단계 통과 · 최종 재개 지점 · 2026-12-22

**완료 36레벨 324개, 미완료 0개.** 원본 180개, 기존 옵션 45개, 이번 확장 99개(T15~T22와 G12~G14의 전 유형). 각 레벨에 기준 3개, 변형 3개, 응용 3개. [검증 대장](verification/RESULTS.md)에 전체 완료 ID, 유형과 오답에서 실제로 검출한 조건이 있다. [커리큘럼 점검표](verification/CURRICULUM.md)에는 선정 기준, 배지 기준, 레벨별 명령·옵션과 참조 문서를 기록했다.

| 주제 | 기준 | 변형 | 응용 | 확인 수 |
| --- | ---: | ---: | ---: | ---: |
| 터미널 22레벨 | 66/66 | 66/66 | 66/66 | 198/198 |
| Git 14레벨 | 42/42 | 42/42 | 42/42 | 126/126 |

배지별 레벨과 과제는 [기초] 3개·27개, [초급] 12개·108개, [중급] 14개·126개, [고급] 7개·63개다. 레벨 번호는 기존 진도와 주소를 유지하도록 두고 필요한 판단과 보존·복구 난이도를 배지로 표시한다.

- npm run verify 통과. ESLint, [실행기](verification/lv1-22.json), 조건·권한·복사·실무 회귀, ID 대조, 빌드, [Chrome 160.0.8195.19 전수](verification/chrome-all.json)와 [조작·격리 12묶음](verification/chrome-edge.json)을 순차 실행했다. 직접 조작으로 초기 거절·오답 거절·초기화 후 정답·재로딩 후 완료 각 324/324. 매 과제의 현재 레벨과 다음 레벨 추천 배지도 대조했다.
- 최종 검사 도구 추가 후 npm run lint와 node tools/release-check.js 통과. 화면·전수·복원 결과가 가리키는 app.js SHA256은 16B6EABB78D6C27B7C2F1412D25F548C06DA785B65F0AFC41A4AA013E7CA380E로 일치했다. ZIP 지문, 8개 자산, 이전 두 빌드와 최신 기록, 144개 오프라인 ID, 전체 324개 ID와 36개 배지를 맞춰 확인한다. 원본 PROJECT_PROMPT.md와 이전 ZIP 두 개의 SHA256은 이전 기록과 일치한다.
- 실무 도구는 [README](README.md)의 범위에서 재현한다. 사용자와 관리자, 호스트·프로세스·서비스와 네트워크 응답 및 Git 저장소는 연습용이다. 실제 계정이나 외부 시스템에 접속하지 않는다. 사용 빈도는 작업 유형 기준이며 빈도 통계를 수집하지 않았다. 커밋, 푸시, 외부 배포 없음.

재개 시 이 절과 README, 원문을 읽고 기존 검증 결과가 현재 빌드에 해당하는지 node tools/release-check.js로 확인한다. 소스 변경 시 npm run verify를 다시 실행하고 같은 빌드로 Edge·두 버전 갱신·ZIP 검사를 반복한다. dist와 .qa는 로컬 생성 경로이며 이전 ZIP은 보존한다. 이번 요청의 남은 구현·검증 항목은 없다.


## 트랙 03~06 확장 시작

기존 빌드에 node tools/release-check.js를 적용해 324개 ID와 이전 ZIP, 화면·복원 기록의 일치를 확인했다. verification/base-324에 결과를 보존했다. 원문 PROJECT_PROMPT.md의 독립 과제, 기준·변형·응용, 결과와 보존 조건, 가상 환경 격리, 단계별 검증을 유지한다.

1. S01~S16 SSH 144개. 가상 연결, 키와 설정, 파일 전송과 복구.
2. D01~D20 Docker 180개. 컨테이너, 스토리지, 이미지와 배포.
3. N01~N18 Network 162개. 주소, DNS, 통신 계층과 HTTP 진단.
4. Q01~Q24 SQL 216개. 관계형 데이터 조작, 쿼리와 트랜잭션.

각 단계에서 정적 검사, 전체 누적 실행기, 해당 트랙의 실제 브라우저 입력·오답 및 복원을 검증한 뒤 진행한다. 최종 목표 114레벨 1,026개. 현재 S 트랙 구현 전이다.


### SSH 구현 점검

가상 호스트 6개와 local, 가상 키 전용 에이전트, 세션 전환과 단일 명령, 파일 전송·미리보기·로컬 전달을 연결했다. sshStart와 sshCommands가 브라우저의 가상 파일시스템을 사용한다. S01~S09의 81개를 먼저 점검했고 S10~S16까지 포함한 144개의 초기 상태·오답·정답 총 432판정을 통과했다. 누적 통합, 복원·재풀이와 브라우저 검증은 아직 진행 중이다. 새 저장 형식은 큰 상태를 LZ로 압축하며 기존 JSON도 읽는다. 다음 트랙은 SSH 단계 통과 후 시작한다.


### TRACK 03 SSH 통과 · 16레벨 144개

S13의 전달 설정을 다른 재시도와 공유하던 현상을 수정해 과제별 초기 상태를 복제했다. npm run lint, npm test 누적 468/468, node tests/tracks.js의 대안 풀이·허용 외 대상 거절·호스트 격리·원본 보존·SFTP 복원, npm run build, node tests/track.js S, node tools/stage.js S 통과. [단계 기록](verification/checkpoint-S.json)에 S01~S16 전 ID와 판정 및 빌드 지문을 저장했다. Chrome의 실제 파일 화면에서 144개 초기·오답 거절과 초기화 후 정답, 16개 레벨 완료 재로딩, 네 난이도 필터와 375px을 확인했다. tests/track.js는 화면의 입력란과 버튼을 사용하며 내부 상태를 주입하지 않는다.

[SSH](https://man.openbsd.org/ssh.1), [설정](https://man.openbsd.org/ssh_config.5), [키](https://man.openbsd.org/ssh-keygen.1), [에이전트](https://man.openbsd.org/ssh-add.1), [SCP](https://man.openbsd.org/scp.1), [SFTP](https://man.openbsd.org/sftp.1), [rsync](https://download.samba.org/pub/rsync/rsync.1)의 실습 대상 구문을 대조했다. 실제 네트워크·암호화·키 생성은 하지 않는다. 다음은 Docker 20레벨이다.


### Docker 진행 중

Docker 가상 엔진을 기존 Bash에 연결했다. D01~D13의 117개에서 초기 상태·오답·정답 351판정 통과. 인터랙티브 셸, 읽기 전용 마운트, Dockerfile 빌드, Compose 기본 기동과 종료 후 볼륨 데이터 복원을 별도로 확인했다. D14~D20에 Compose, 레지스트리·다단계 빌드, 준비 확인과 복구를 추가한 뒤 누적 검증 예정.


### Docker 누적 판정

20레벨 180개 전체의 독립 판정 540건에 이어 npm run lint, npm test 누적 648/648, npm run build를 통과했다. 포트 충돌, 허용 외 URL·푸시 거절, 검사 명령 오류, 의존 서비스 기동 차단, JSON 복원, 볼륨 유지와 명시적 삭제, 롤백 뒤 데이터 소실을 추가 검증했다. Docker 명령은 가상 데이터만 사용한다. 이미지와 파일은 텍스트 모형이고 YAML은 동봉한 yaml 패키지로 파싱한다. 실제 데몬·레지스트리나 시간 기반 재시도는 사용하지 않는다.

[run](https://docs.docker.com/engine/containers/run/), [exec](https://docs.docker.com/reference/cli/docker/container/exec/), [Dockerfile](https://docs.docker.com/reference/dockerfile/), [빌드 캐시](https://docs.docker.com/build/cache/invalidation/), [다단계 빌드](https://docs.docker.com/build/building/multi-stage/), [Compose](https://docs.docker.com/compose/gettingstarted/), [기동 순서](https://docs.docker.com/compose/how-tos/startup-order/), [네트워크](https://docs.docker.com/engine/network/), [볼륨](https://docs.docker.com/storage/volumes/)을 참고했다. 현재 파일 주소의 전 과제 브라우저 검증을 기다리는 단계다.


### TRACK 04 Docker 통과 · 20레벨 180개

node tests/track.js D와 node tools/stage.js D 통과. Chrome에서 D01~D20의 초기 상태와 오답 180개씩 거절, 재시작 후 전부 통과, 20개 레벨별 새로고침 완료 상태와 배지·필터·375px을 확인했다. [단계 기록](verification/checkpoint-D.json)에 과제별 결과, 빌드 지문, 누적 648개와 UI 결과를 보존했다. 다음은 Network 18레벨이다.


### Network 진행 중

가상 주소와 라우팅, 소켓, DNS, HTTP 요청 및 세션 상태를 셸에 연결했다. N01~N06의 54개 초기·오답·정답 162판정 통과. 브라우저가 요청할 때마다 과제 상태 전체를 보내므로 작업 중인 경우에만 워커를 종료하고 대기 중이면 재사용한다. 직전 과제 상태가 넘어가지 않는지 전체 브라우저 검증에서도 확인한다.


### Network 18레벨 구현

N01~N18의 162개에서 초기 상태·오답·정답 486판정 통과. 출력 파일을 별도로 확인해 502 → 504 → 200 복구, 로그인 → 로그아웃 → 401, 304 재검증, 요청 상태와 셸 종료 코드 구분을 검증했다. npm run lint와 node tests/tracks.js에서 옵션 순서 변경, 실습망 밖 주소·인증서 검증 해제 거절, 세션 복원과 종료, 프록시 오설정과 보존 조건도 통과했다. 누적 및 브라우저 검증은 진행 중이다.

[경로](https://man7.org/linux/man-pages/man8/ip-route.8.html), [소켓](https://man7.org/linux/man-pages/man8/ss.8.html), [DNS](https://bind9.readthedocs.io/en/latest/manpages.html), [curl](https://curl.se/docs/manpage.html), [출처](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS), [응답 상태](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status), [쿠키](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies), [인증서](https://curl.se/docs/sslcerts.html)에서 실습 구문과 개념을 대조했다. DNS·소켓·인증서 신뢰·세션·압축·지연은 실습 모형이고 외부 패킷과 실시간 대기는 없다.


### TRACK 05 Network 통과 · 18레벨 162개

npm test 누적 810/810, npm run build, node tests/track.js N, node tools/stage.js N 통과. N01~N18의 Chrome 초기·오답 거절과 정답 전부 통과, 18개 레벨 완료 새로고침, 배지·필터·375px 폭과 외부 요청 0건을 [단계 기록](verification/checkpoint-N.json)에 남겼다. 다음은 6번 SQL 24레벨이다.


### SQL 진행 중

SQL 입력, 메모리 SQLite, 표 출력, 세션 전환과 채점을 연결했다. Q01~Q05의 45개 초기·오답·정답 135판정 통과. Chrome에서 Q01-1 입력으로 6행 표와 정답을 확인했다. 명령을 재실행해 현재 자료와 행·잔액을 바꾼 두 번째 표본을 비교한다. SQLite는 sql.js 1.17.0에 동봉된 로컬 asm.js 빌드를 사용한다. 기존 콘텐츠 보안 정책을 그대로 유지하며 이 빌드에 대한 상위 프로젝트의 지원 중단 예정 경고가 있다. Q06~Q24를 이어서 구현할 것. 현재 중간 빌드의 총수는 855개이며 SQL 단계 최종 승인 전이다.


### SQL 중간 점검

Q01~Q15의 135개 과제, 405개 판정 통과. 열·별칭·정렬·NULL·집계, 조회에서 저장과 갱신·삭제, 내부·외부·자기 조인, 집합, 상관 서브쿼리, 재귀 CTE와 윈도 함수까지 연결했다. SQL 표에서 NULL과 빈 값을 구분한다. 남은 범위는 스키마·제약, 실행 계획, 트랜잭션·세션과 복합 과제다.


### 중단 지점 재대조와 SQL 회귀 수정

PROJECT_PROMPT.md SHA256 0DF53AB07A4C5C2E154861545B1F7481DE2B8BBB5371A2B5E2E3011C57EECF53 확인. SSH, Docker, Network까지 완료된 세 단계의 checkpoint별 ID·제목·난이도·유형·판정·레벨별 재로딩 기록을 현재 카탈로그와 비교했다. 현재 등록 114레벨, 중복 없는 1,026개로 트랙별 198 / 126 / 144 / 180 / 162 / 216개다. Q01~Q24의 초기·오답·정답 648판정 통과. SQL 오류를 기록할 때 지역 변수를 찾지 못했던 결함을 수정하고 재실행했다. 실행 계획이 같아도 조회 행이 다르면 거절하며, 제약 위반은 대상 테이블과 오류 종류를 대조한다.

추가 검사에서 설정 변경을 오류로 표시해도 SQLite가 문장을 준비할 때 외래키 검사가 해제되는 현상을 재현했다. 문장 준비 전 읽기용 PRAGMA만 허용하도록 변경하고 단일 입력과 여러 문장 모두에서 회원 삭제 거절·행 수 6 유지 통과. node tests/tracks.js에서 동등한 SQL, 고정값 오답, 파일 DB 연결 거절, 열린 트랜잭션 복원과 잠금 뒤 복구 통과. 현재 npm run lint → npm test → npm run build → node tests/track.js Q → node tools/stage.js Q 진행 중이다. 다음은 여섯 트랙 통합 UI·이전판 이관·오프라인 ZIP과 전체 대장 검증이다.


### TRACK 06 SQL 통과 · 24레벨 216개

npm run lint, npm test 누적 1,026/1,026, npm run build, node tests/track.js Q, node tools/stage.js Q 통과. Q01~Q24의 초기·오답 거절, 초기화 후 전부 통과 및 24개 레벨별 새로고침·배지·필터·375px 검증을 [단계 기록](verification/checkpoint-Q.json)에 저장했다. 전체 난이도는 기초 13, 초급 32, 중급 43, 고급 26레벨이다.

[sql.js](https://sql.js.org/documentation/Database.html), [조회](https://sqlite.org/lang_select.html), [트랜잭션](https://sqlite.org/lang_transaction.html), [저장점](https://sqlite.org/lang_savepoint.html), [격리](https://sqlite.org/isolation.html), [실행 계획](https://sqlite.org/eqp.html), [윈도 함수](https://sqlite.org/windowfunctions.html), [외래키](https://sqlite.org/foreignkeys.html), [UPSERT](https://sqlite.org/lang_upsert.html)를 대조했다. SQLite의 조회·변경·제약과 계획은 메모리 엔진에서 실행한다. 두 세션의 확정 시점과 쓰기 잠금은 스냅숏과 제어 규칙으로 표현하고, 교착은 waits 관계를 조회한다. 실제 운영 서버나 다중 스레드의 시간·잠금은 측정하지 않는다.

네 트랙은 순서대로 각각 승인했다. 다음은 통합본의 명령 검색과 문서 보완, 전체 브라우저 입력과 이관, ZIP 재실행 검사다.


### 통합본 확인 중

옵션 검색에 새 트랙명과 주요 명령을 연결했다. README에 6개 트랙 사용법, SQL 실행과 복원 동작, 각 엔진의 범위와 재검사 명령을 반영했다. 최종 빌드의 npm run lint, 누적 npm test, npm run build 통과. 단계별 기록 4개의 전체 ID·제목·난이도와 현재 1,026개를 다시 대조했다.

- 같은 주소를 유지한 [180](verification/upgrade-180.json)·[225](verification/upgrade-225.json)·[324](verification/upgrade-324.json)판 이관 검사에서 완료 이력, 파일, 초안, 힌트, 마지막 과제, 추가 과제 완료와 재로딩을 확인했다.
- [Chrome](verification/chrome-backend.json)·[Edge](verification/msedge-backend.json)에서 여섯 트랙명 검색과 S08-2, D15-3b, N18-2b, Q24-3b의 중단 후 교차 이동, 힌트·초안·파일·세션 복원과 남은 풀이, SQL 표와 375px 폭을 확인했다. Edge의 샌드박스 통신 파이프가 끊겨 임시 프로필로 승인된 환경에서 재실행했다. [Edge 화면 검사](verification/msedge-edge.json) 12묶음도 통과했다.
- [패키지](dist/RTFM-101-1026.zip) SHA256 8A8766FCF3D4A23A7F086DBA893E1EE75BC5D30E07BAB82E4E4CBBAD30476E19. [8개 자산 지문](verification/package-1026.json) 확인. .qa/reopen-1026에 풀어 실제 화면 4개를 verification에 저장했다. 이전 ZIP은 유지했다.
- 현 시점의 미완료 항목은 npm run verify 후반부, ZIP의 옵션 연습 846개와 새 4개 트랙 오답·정답 재검사, 최종 지문 및 대장 대조다. 과거 버전의 동일한 이름의 증거가 남아 있을 수 있으므로 node tools/release-check.js가 통과한 뒤에만 통합 검증 완료로 기록한다.


### 통합 브라우저 검사 통과

npm run verify 종료 코드 0. Chrome 160.0.8195.19에서 웹 화면 1,026개 모두 초기·오답 거절, 초기화 후 정답, 완료 시 전체 진도 재로딩 통과. 기준·변형·응용 각각 342/342개다. [검증 대장](verification/RESULTS.md)에서 114레벨의 ID별 판정을 조회할 수 있다. Chrome과 Edge 159.0.4402.72는 각각 전체 레벨 목록·난이도·키보드·화면·복원·격리 검사 12묶음과 추가 중단 후 복원을 통과했다. Edge에서 모든 과제의 정오답을 반복하지는 않았다.

ZIP을 푼 파일 주소에서 [SSH 144개](verification/offline-S.json), [Docker 180개](verification/offline-D.json), [Network 162개](verification/offline-N.json), [SQL 216개](verification/offline-Q.json)를 순서대로 다시 실행했다. 702개 각각 초기·오답 거절과 초기화 뒤 정답, 78개 레벨 완료 새로고침, 배지·필터, 375px 폭 통과. 외부 요청·페이지 오류 0건. 4개 단계별 누적 검증 지문은 해당 시점에 저장했고, 최종 검사는 app.js SHA256 783b9860193957f6885ca02099e674d13dae7a3538dd528b58ffa6120604a7a8을 사용한다. 225개·324개 ZIP 원본의 지문도 그대로다.

### 재검증 명령

저장소 루트에서 `npm run verify`로 실행기와 웹 화면을 검사한다. 이전판 ZIP의 압축을 푼 폴더를 지정해 `node tests/upgrade.js .qa/reopen-180`을 실행하고 225와 324에도 반복한다. `./tools/package.ps1`은 이전 ZIP과 같은 이름을 덮어쓰지 않고 자산을 비교한다. 새 ZIP의 압축을 푼 폴더 이름은 아래 예와 같이 지정할 수 있다. 설치된 Edge의 임시 프로필로도 두 UI 스크립트를 실행한다.

```powershell
node tests/backend-ui.js .qa/reopen-1026
node tests/track.js S .qa/reopen-1026
node tests/track.js D .qa/reopen-1026
node tests/track.js N .qa/reopen-1026
node tests/track.js Q .qa/reopen-1026
node tests/offline-options.js .qa/reopen-1026
$previousBrowser = $env:BROWSER
try {
    $env:BROWSER = 'msedge'
    node tests/browser-edge.js
    node tests/backend-ui.js
} finally {
    $env:BROWSER = $previousBrowser
}
node tools/release-check.js
```


## 2026-12-23 통합 검수 완료 · 6개 트랙 114레벨 1,026개

1. 등록·전체 판정·브라우저 직접 입력과 진도 재로딩을 완료했다. 기존 T01~T22 198개와 G01~G14 126개를 유지했다. 추가 S01~S16 144개, D01~D20 180개, N01~N18 162개, Q01~Q24 216개를 모두 구현했다. 각 레벨은 [기초]·[초급]·[중급]·[고급] 중 한 배지와 기준 3개·변형 3개·응용 3개를 사용한다.
2. [옵션 연습 재검사](verification/offline-options.json)에서 ZIP의 전체 1,026개 링크와 ID를 비교하고 확장 846개 모두를 검색 목록에서 열어 직접 입력한 뒤 완료와 새로고침을 확인했다. 오류와 외부 요청은 0건이다. 신규 702개는 이 846개에 포함된다.
3. 최종 npm run lint 및 node tools/release-check.js 통과. ZIP과 여덟 자산, Chrome 전체, 두 브라우저의 화면과 중단 복원, 단계별 4개 기록과 ZIP의 702개, 기존 3개 버전 이관, 옵션 846개, 두 대장의 지문과 ID를 대조했다. 원문 지문은 변경되지 않았다.
4. 요청 범위의 미완료 과제와 보류 중인 검사는 없다. 다음 세션에서는 [실습 홈](dist/index.html)과 [1,026개 ZIP](dist/RTFM-101-1026.zip)을 기준으로 node tools/release-check.js부터 확인한다. 시뮬레이션 범위와 SQL 패키지의 asm.js 빌드 지원 중단 예정 경고는 [실행 환경의 경계](README.md#실행-환경의-경계)를 참고한다. 커밋·푸시·외부 배포는 하지 않았다.


## Oracle 기준 개편 · 작업 시작

기존 1,026개에 대해 node tools/release-check.js 통과. dist/RTFM-101-1026.zip 지문 8A8766FCF3D4A23A7F086DBA893E1EE75BC5D30E07BAB82E4E4CBBAD30476E19를 대조하고 verification/base-1026에 현재 대장·검사 결과·자산 명세 38개를 보존했다. 기존 다른 트랙과 Q01~Q24의 ID를 유지한다. 구버전 SQL의 실행 상태와 완료 표시는 Oracle과 구분한다.

1. Oracle Database 19c 문법 기준으로 Q01~Q24의 과제·힌트·오답·채점과 실행기를 개편한다. 기존 SQLite 전용 LIMIT, 충돌 처리, PRAGMA, 데이터베이스 단위 잠금, 명시적 BEGIN을 학습자 문법에서 제거한다. 두 표본 판정과 오류·재시도 검증 후 확장한다.
2. Q25~Q40에 Oracle 함수·자료형·PL/SQL, 금융 원장·대사와 안전한 변경 과제를 추가하고 전수 판정과 화면 검사를 수행한다.
3. 여섯 트랙의 기술 범위를 대조해 부족한 자료구조·테스트·디버깅·관측성·API 계약과 재시도 실습을 보완한다. 새 레벨도 기술 3개 × 기준·변형·응용과 네 난이도 체계를 유지한다. 각 트랙을 검증한 후 통합본과 ZIP을 검사한다.

설치 없이 오프라인 동작하는 기존 조건을 유지한다. 로컬 SQL*Plus·SQLcl이 경로에 없고 Docker 엔진의 로컬 파이프가 열려 있지 않다. 외부 서비스나 실제 계정은 연결하지 않는다. Oracle 문서와 대조하는 실습용 처리기와 실제 Oracle 서버의 차이를 별도로 명시한다.


### Oracle 재편 단계 1 완료

- Q01~Q24 기존 216개 ID를 유지했다. Oracle 19c 문법, 수동 커밋, SAVEPOINT, 행 잠금, 재시도와 NOCYCLE 대기 경로로 재구성했다. 이전 SQLite 풀이 기록은 별도 보존한다.
- 모든 과제에 초기 상태·대표 오답·정답을 입력한 648건이 통과했다. 재귀 날짜 증가와 인라인 뷰 안의 CONNECT BY를 고쳐 재검사했다. 별도 실험에서 A의 READ ONLY는 B의 커밋 후에도 500을 읽었고 트랜잭션 종료 후 507을 읽었다.
- 다음 단계는 Q25~Q40의 Oracle 전용 함수·개발 도구·PL/SQL·금융 업무 실습과 독립 회귀 검사다. 실습은 브라우저 내 호환 모형이며 Oracle 서버 검증과 구별한다.

### Oracle 재편 단계 2 완료

- Q25~Q40 144개를 추가해 SQL은 40레벨 360개가 되었다. 함수, 바인드, 데이터 사전, 시퀀스, PL/SQL, 읽기 일관성, 분개와 대사, 재처리·마감·보정·복구를 직접 실행한다. 공백 TRIM의 NULL 변환과 비집계 열의 GROUP BY 조건도 보완했다.
- npm test 단계 통합 1,170개 초기·오답·정답·초기화·재풀이 통과. node tests/oracle.js 독립 7시나리오와 360개 문법 검사, node tests/track.js Q 전수 360개 초기·오답 거절, 정답, 40회 재로딩, 배지·375px 검사 통과. node tools/stage.js Q로 [단계 기록](verification/checkpoint-Q.json) 대조 완료. 앱 SHA256 8315f099132fb5af3203d0eea95b242d995c16ef1569420087b6fe0fd50657ee.
- Chrome의 node tests/upgrade.js .qa/reopen-1026에서 이전 SQL 완료·초안·힌트의 별도 보존과 신규 완료, 기존 T/G 진도와 작업 복원 확인. node tests/backend-ui.js에서 네 중간 상태와 마지막 계좌 값 450, 350, 100 확인.
- 다음은 T23~28 프로그래밍 기초 보완과 검증, N19~20 API 계약과 재시도 보완과 검증, 마지막으로 통합 배포 검사다.

### 프로그래밍 기초 보완 · 터미널 완료

- T23~28의 54개를 추가했다. 셸과 awk로 순회, 배열, 스택과 큐, 정렬, 자동 테스트, 오류 수정, 추적·마스킹과 재실행을 구현한다. 원본과 분리한 새 볼륨에서 학습자의 run.sh를 입력·구현을 바꿔 여러 번 실행한다.
- 통합 1,224개 npm test 통과. node tests/program.js에서 고정 출력, 약한 테스트, 실행 뒤 변조, 중복 누적을 거절하고 대안 풀이를 인정했다. node tests/track.js T는 새 54개를 Chrome으로 검사했고 node tools/stage.js T가 [단계 대장](verification/checkpoint-T.json)을 대조했다. 앱 SHA256 88b2e29e5ff3a66a64234f85cf3e391ef7ace1e6b278af6dab4ab933347bd0f7. 기존 T01~22의 Vim과 세션 조작은 전체 브라우저 회귀에 포함한다.
- 다음 단계는 N19~20에서 API 계약, 응답 유실과 중복 처리, 커서 조회를 다루는 것이다.

### Network API와 최종 패키지 생성

- N19~20에 가상 HTTPS 이체 API의 JSON 계약, 400·409·415·422, 요청 키와 응답 유실, 커서 조회 18개를 추가했다. 전송 실패로 보이는 종료 28 후 서버 접수 1건을 유지하고 재시도 200, 다른 본문 충돌 409, 독립 접수 201과 마지막 페이지 next=null을 확인했다. N01~20 전체 180개 Chrome 검사와 [단계 대조](verification/checkpoint-N.json) 통과.
- 통합 138레벨 1,242개. 초기·오답 거절과 정답·초기화·재풀이, 이전 네 버전 ID 대조, 각 기능 회귀 통과. Chrome의 여덟 과제 중간 복원과 375px 검사 통과. 앱 SHA256 5c87c2c1d1891a0971a6712bb1387d8dc239815da8a99e994296c1fe63b7ac80.
- [ZIP](dist/RTFM-101-1242.zip) 생성과 8개 자산 SHA256 대조 완료. ZIP SHA256 5720630F4BACDB4E4B1ABFD911FFD49FA8836229196E8C668AB009B31EB93BB2. .qa/reopen-1242에 새로 풀어 파일 주소 검사 시작. 다음 확인은 전체 Chrome 진도, 옵션 연습 1,062개, ZIP의 T23~28과 S·D·N·Q, 이전 네 버전 진도, Edge, 최종 대장이다.

### 최종 검수 중간 기록 · 2026-12-23

- 이전 180·225·324·1,026개 ZIP별 node tests/upgrade.js .qa/reopen-버전 통과. 마지막 버전은 이전 SQL 완료·초안·힌트를 구버전으로 돌아가 확인했다. 최신 코드로는 Oracle 완료만 새로 집계했다.
- Edge 기본 샌드박스에서 TransactNamedPipe가 끝나 임시 프로필로 재검사했다. msedge에서 node tests/browser-edge.js 12항목, node tests/backend-ui.js .qa/reopen-1242 중간 상태 8개와 375px 화면을 통과했다. ZIP의 T23~28 54개, S 144개, D 180개, N 180개, Q 360개에 대해 node tests/track.js 코드 .qa/reopen-1242로 초기·오답·정답·레벨별 복원을 재검사했다.
- [개발 역량 점검](verification/PROGRAMMER-AUDIT.md), [Oracle 실습 가이드](verification/ORACLE.md), [실행 방법](README.md)을 갱신했다. 남은 검수는 전체 브라우저 대장, ZIP 옵션 연습, 마지막 지문과 문서 대조다.

### 전체 브라우저와 독립 기대값 대조

- npm run verify 성공. Chrome에서 전체 1,242개 실제 입력, 초기 상태와 오답 각각 1,242개 거절, 정답 1,242개 통과, 새로고침 후 완료 1,242개 유지. 레벨 목록 138개와 화면·격리·키보드·복원 12항목 성공. [검증 대장](verification/RESULTS.md)을 현 빌드에서 다시 생성했다.
- node tests/sql-examples.js가 360개의 실행 경로를 순회해 의도한 오류 27개의 단계와 ORA 번호, 독립적으로 정한 결과 집합 35개, Q40의 9개 과제에서 최종 계좌 및 전표를 확인했다. [예제별 결과](verification/sql-examples.json). 정답 입력 배열을 비교해 SQL 360개가 모두 서로 다름을 확인했다.
- node tests/release-screens.js로 압축 해제본의 예시 화면 7개를 저장했다. Q36-3b는 별칭과 조건 순서가 다른 SQL을 입력해 [금액 차이 R2, 외부 누락 R3, 내부 누락 R5](verification/oracle-ledger.png) 값을 별도로 비교했다. [실제 화면 지문](verification/screens.json)도 최종 대조에 포함한다.

## Oracle 개편과 프로그래밍 기초 보완 · 통합 검수 완료 · 2026-12-23

**완료 범위**. T01~28 252개, G01~14 126개, S01~16 144개, D01~20 180개, N01~20 180개, Q01~40 360개. 각 레벨의 1·1a·2·2a·3·3a·1b·2b·3b가 모두 구현·검증되었다. 기준 414개, 변형 414개, 응용 414개다. 기초 14레벨 126개, 초급 34레벨 306개, 중급 53레벨 477개, 고급 37레벨 333개다. 원문 180개와 이후 225·324·1,026개 배포본의 ID와 상대 순서를 보존했다.

- node tests/offline-options.js .qa/reopen-1242가 [파일 주소에서 검색·실행·복원을 검사](verification/offline-options.json)했다. 확장 1,062개 모두 통과했고 외부 요청과 페이지 오류는 0건이다. 백엔드 네 트랙 864개와 터미널 새 단원 54개는 ZIP에서 오답과 초기화, 레벨별 새로고침도 통과했다. Chrome과 Edge 모두 8개 중단 지점 복원과 12항목 검사를 통과했다. 전체 과제 전수 입력은 Chrome에서 수행했다.
- SQL 독립 검사를 npm test에 편입한 뒤 npm run lint, npm test, node tools/report.js, node tools/release-check.js를 다시 통과했다. 배포 ZIP의 8개 자산·실습 대장 1,242개·이전 4개 버전 진도 복원·단계 대장·검수 화면·명령어 점검표 지문이 일치한다. [최종 ZIP](dist/RTFM-101-1242.zip)과 [명세](verification/package-1242.json)를 유지한다. 이전 1,026개 ZIP도 변경하지 않았다.
- 실행은 [실습 홈](dist/index.html)을 열거나 ZIP 전체를 풀고 index.html을 열면 된다. 재현은 README의 새 개발 환경 절을 따른다. 같은 파일들이 있으면 node tools/release-check.js로 먼저 대조한다. 다시 구축할 때는 npm run verify, ./tools/package.ps1, 새 폴더로 압축 해제, tests/track.js의 T·S·D·N·Q 각각과 tests/offline-options.js, tests/backend-ui.js, tests/release-screens.js, 이전 4개 폴더의 tests/upgrade.js, Edge의 tests/browser-edge.js와 tests/backend-ui.js, 마지막으로 tools/release-check.js 순이다.
- 요청 범위에서 미완료 과제는 없다. 실습용 Oracle 19c 처리기는 실제 서버에 연결하지 않는다. 실제 Oracle 옵티마이저 비용·병렬 트랜잭션 대기·고정밀 금액 계산은 미검증이다. sql.js의 asm.js 지원 중단 예고는 남아 있다. [범위와 한계](verification/ORACLE.md), [추가로 훈련할 영역](verification/PROGRAMMER-AUDIT.md)을 함께 참고한다. 커밋·푸시·외부 배포는 하지 않았다.

## GitHub 첫 커밋 전 최종 점검 · 2026-12-23

사용자의 커밋·푸시 요청에 따라 GijuAhn/RTFM-101의 공개 범위와 쓰기 권한, 로컬 main 및 원격 브랜치를 확인했다. 작업 시작 당시 로컬 커밋과 원격 브랜치는 모두 없었다. 중단 후 인덱스와 원격 상태, 마지막 Chrome 검사 완료 여부를 재확인했다.

- 터미널 28, Git 14, SSH 16, Docker 20, Network 20, Oracle SQL 40레벨을 대조했다. 모든 414개 기술 묶음에서 기준·변형·응용별 제목과 목표가 구별되고 난이도 배지가 일치한다. 동일 명령을 사용하는 경우에도 입력 표본·시작 상태·보존 조건을 확인했다.
- npm run lint, npm test, npm run build, node tests/backend-ui.js .qa/reopen-1242, node tests/browser-edge.js, node tools/report.js, node tools/release-check.js 통과. Chrome의 복원 시나리오 8개와 화면·격리 12항목을 재실행하고 기존 1,242개 전수 검사 및 Edge 기록을 같은 빌드 지문으로 대조했다.
- Windows 체크아웃에서 원문과 빌드 지문을 유지하도록 .gitattributes에 LF 규칙을 두고 README에 소스 설치 절차를 명시했다. 스테이징한 218개 파일을 git checkout-index로 새 폴더에 꺼내 npm ci --ignore-scripts --no-audit --no-fund와 npm run build를 실행했다. 원문과 자산 8개의 SHA256이 모두 일치했다. Git 인덱스의 파일 경로, 내용 일치, 민감 정보 패턴과 공백 오류를 검사했다. .gitignore에 따라 dist, .qa, node_modules는 커밋 대상에서 제외했다.
- 커밋·푸시 결과는 git rev-parse HEAD와 git ls-remote origin refs/heads/main을 비교해 확인한다. 재개 시 두 값이 같으면 동일 변경을 다시 커밋하거나 푸시할 필요가 없다.

## GitHub Pages 배포 시작 · 2026-12-25 KST

- 첫 커밋 ca4790af093316ce4551640b6abdce84d2d0cc66이 원격 main과 일치함을 재확인했다. node tools/release-check.js로 1,242개 실습과 배포 자산 8개의 기존 검증 결과를 대조했다.
- 요청에 따라 GijuAhn/RTFM-101에서 Pages를 GitHub Actions 방식으로 활성화했다. HTTPS가 강제되며 공개 주소는 https://gijuahn.github.io/RTFM-101/ 이다. 별도 도메인과 저장소 공개 범위는 변경하지 않았다.
- .github/workflows/pages.yml은 main의 코드·구성·검사 변경 또는 수동 실행 시 Node.js 24로 의존성 설치, lint, 전체 테스트와 빌드 후 dist만 배포한다. 테스트 작업은 소스 읽기 권한만 갖고 배포 권한은 배포 작업만 사용한다. README의 웹 과제 링크 65개를 실제 목록과 대조했다.
- 다음 확인은 Actions 빌드와 배포 성공, 공개 URL의 자산 및 여섯 트랙 입력·채점·진도 복원이다.

## GitHub Pages 배포 완료 · 2026-12-25 KST

- [공개 실습실](https://gijuahn.github.io/RTFM-101/)에서 로그인·설치·로컬 빌드 없이 시작할 수 있다. [과제 검색](https://gijuahn.github.io/RTFM-101/#options)과 개별 과제 링크도 같은 주소에서 동작한다. 진도는 브라우저 프로필별로 저장되며 오프라인 파일과 별개다.
- main의 d8d7b825836033c73cb3da36483ea8e3136b732e를 배포한 [Actions 실행 51618562767](https://github.com/GijuAhn/RTFM-101/actions/runs/51618562767)에서 lint, 1,242개 과제의 초기 상태·오답·정답·초기화·재실행 검사, 기존 ID 보존 검사, 빌드, 업로드 및 배포가 모두 통과했다.
- HTTPS 홈 응답은 200이었다. 공개된 파일 8개의 크기와 SHA-256이 [오프라인 배포본](verification/package-1242.json)과 모두 일치했다. Chrome과 Edge에서 각각 6개 트랙의 검색 결과 1,242건을 대조했다. 공개 사이트의 대표 과제 10개씩에서 오답 거절, 초기화, 풀이와 채점, 새로고침 후 완료 복원을 확인했다.
- 두 브라우저에서 N20-2b와 Q40-3b 중간 입력·힌트 복원, Q36-3b 대사 결과, 새 탭의 Q01-1 완료 표시, 375px 화면 5종의 문서 폭을 확인했다. 검사한 실습 화면에서 사이트 외부 요청과 실행 오류는 없었다. [브라우저 버전·과제 목록·파일 지문](verification/pages.json)을 남겼다.
- 이후 main에 실습 코드나 빌드·검사 구성 변경을 올리면 자동으로 검증 후 배포된다. 이번 결과 기록처럼 PROGRESS.md와 verification/만 갱신하면 재배포하지 않는다.
