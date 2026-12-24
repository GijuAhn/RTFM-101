# RTFM-101

**[웹에서 바로 실습하기](https://gijuahn.github.io/RTFM-101/)** · [전체 과제 검색](https://gijuahn.github.io/RTFM-101/#options)

설치나 빌드, 로그인 없이 브라우저에서 시작한다. 첫 방문에는 웹 파일을 불러오며 실습 명령은 브라우저 안의 가상 환경에서 실행된다. 진도는 현재 브라우저에 저장된다.

브라우저에서 터미널, Git, SSH, Docker, Network, SQL을 직접 다루는 한국어 실습장이다. **6개 트랙 138레벨 1,242개**로 구성했다. 각 레벨에서 세 가지 기술을 기준·변형·응용으로 한 번씩 연습한다. 과제마다 독립된 시작 상태, 확인할 결과와 보존 조건이 있다.

| 주제 | 레벨 | 기준 | 변형 | 응용 | 합계 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [terminal-101](https://gijuahn.github.io/RTFM-101/#T01-1) | 28 | 84 | 84 | 84 | 252 |
| [git-101](https://gijuahn.github.io/RTFM-101/#G01-1) | 14 | 42 | 42 | 42 | 126 |
| [ssh-101](https://gijuahn.github.io/RTFM-101/#S01-1) | 16 | 48 | 48 | 48 | 144 |
| [docker-101](https://gijuahn.github.io/RTFM-101/#D01-1) | 20 | 60 | 60 | 60 | 180 |
| [network-101](https://gijuahn.github.io/RTFM-101/#N01-1) | 20 | 60 | 60 | 60 | 180 |
| [sql-101 · Oracle](https://gijuahn.github.io/RTFM-101/#Q01-1) | 40 | 120 | 120 | 120 | 360 |
| 전체 | 138 | 414 | 414 | 414 | 1,242 |

## 학습 시작

위 표에서 원하는 트랙을 누르면 첫 과제가 열린다. [학습 홈](https://gijuahn.github.io/RTFM-101/#home)에서 레벨을 직접 선택할 수도 있다. 같은 브라우저와 프로필에서 웹 주소를 다시 열면 이어서 풀 수 있다. 오프라인 파일과 웹사이트의 진도는 각각 따로 저장된다.

- 학습 홈에서 실습 시작을 선택하거나 레벨 선택으로 이동한다. 모든 레벨이 열려 있다. 다른 문제로 건너뛰면 미완료 기록은 그대로 남는다.
- 예를 들어 terminal-101의 첫 입력은 `pwd`, git-101의 첫 입력은 `git init`이다. 화면의 `$`는 프롬프트이므로 입력에서 제외한다.
- 한 레벨의 추천 순서는 `1 → 1a → 2 → 2a → 3 → 3a → 1b → 2b → 3b`다. 같은 기술 링크로 복습 후 응용 문제로 돌아올 수 있다. 바로 가기는 `#T05`, `#G02-3b`, `#home`처럼 사용한다.
- 결과 확인으로 충족한 조건·남은 조건과 관찰값을 확인한다. 힌트는 개념, 확인할 지점, 조작 예시 순으로 열린다. 해설은 통과 뒤 나타난다. 초기화와 다시 풀기는 현재 문제만 되돌리고 완료 이력은 유지한다.
- Tab과 Enter로 이동·선택한다. Alt+I로 입력 영역에 진입하고 Alt+O로 나온다. ↑와 ↓는 명령 기록, Shift+Enter는 줄바꿈, Ctrl+C 또는 중단은 실행 중단이다. 여러 줄 기록에서는 Alt+↑ 또는 Alt+↓를 사용한다. Vim은 실물 키보드 사용을 권장한다.
- 첫 실행 이후 같은 브라우저의 localStorage에 주제별 완료 ID, 마지막 과제, 과제별 파일과 세션, 셸 입력, Vim 버퍼, Git 상태, 판정과 최근 출력이 남는다. 실행 도중 새로고침하면 직전 완료 명령 상태로 돌아간다. 브라우저 데이터 삭제, 시크릿 창 종료 또는 다른 기기로의 이동 시 복원되지 않을 수 있다. 저장이 차단되거나 용량이 부족하면 현재 탭 메모리에 유지하고 경고한다. 실습에는 가상 데이터만 입력한다.
- Edge 자동화에서 Alt 단축키 직후 학습 홈 링크가 이동하지 않은 경우가 있었다. 일반적인 Tab·Shift+Tab 이동과 홈 이동을 함께 검증했다. 브라우저 예약 단축키가 개입하면 Tab·Shift+Tab을 사용한다.

## 레벨과 난이도

레벨 번호는 바로가기와 진도에 사용한다. 번호 앞에 붙인 배지는 과제에서 필요한 판단과 복구 수준을 나타낸다. 홈 추천·이어서 풀기, 레벨 선택, 실습 화면, 다음 레벨 추천과 옵션 연습에서 같은 배지를 표시한다. **레벨 선택**과 **옵션 연습**의 난이도 필터로 원하는 수준만 볼 수 있다. 모든 레벨은 처음부터 열려 있다.

| 배지 | 학습할 내용 | 레벨 | 과제 |
| --- | --- | ---: | ---: |
| [기초] | 프롬프트·경로, 파일 관리, 첫 커밋처럼 한 가지 도구로 기본 동작 익히기 | 14 | 126 |
| [초급] | 대상 경로와 옵션을 선택하고 변경 결과 확인하기 | 34 | 306 |
| [중급] | 여러 명령과 조건을 조합하고 필요한 상태만 바꾸기 | 53 | 477 |
| [고급] | 여러 상태의 원인을 진단하고 이전 작업을 보호하며 복구하기 | 37 | 333 |

[레벨 선택 화면](verification/level-badges.png)과 [cp -pr 검색 화면](verification/option-badges.png)은 ZIP을 푼 뒤 Chrome에서 직접 연 모습이다.

[전체 레벨과 대표 명령어 점검표](verification/CURRICULUM.md)에 각 레벨의 세 가지 기술과 보완 근거를 기록했다. 원문 180개, 옵션 확장 45개, 실무 확장 99개, 프로그래밍 기본기 54개, 백엔드 네 트랙 864개를 포함한다. [개발 역량 점검표](verification/PROGRAMMER-AUDIT.md)에 각 분야의 연습과 별도 실무 경험이 필요한 영역을 정리했다.

## 프로그래밍 기본기

터미널 [T23](https://gijuahn.github.io/RTFM-101/#T23)부터 스크립트를 작성한다. 입력 조건을 확인하고 `bash run.sh`로 실행한 뒤 결과 확인을 누른다. 공개 입력에 맞춘 고정 출력은 다른 표본으로 다시 검사한다.

- [T23 순회와 경계값](https://gijuahn.github.io/RTFM-101/#T23), [T24 자료구조](https://gijuahn.github.io/RTFM-101/#T24)에서 정수·음수·빈 큐, 동률 정렬과 집계 조건을 바꿔 본다.
- [T25 자동 테스트](https://gijuahn.github.io/RTFM-101/#T25)에서 작성한 테스트는 정상 구현과 결함이 들어간 여러 구현에 각각 적용된다. [T26 디버깅](https://gijuahn.github.io/RTFM-101/#T26)에서 잘못된 스크립트를 읽고 수정한다. [테스트 실행 예시](verification/program-tests.png)를 참고할 수 있다.
- [T27 관측성](https://gijuahn.github.io/RTFM-101/#T27)에서 추적 ID, 지연과 오류를 연결하고 민감한 필드를 줄인다. [T28 배치 자동화](https://gijuahn.github.io/RTFM-101/#T28)에서 검사와 재개 지점을 구현하고 결과 파일이 재실행 시 중복되지 않는지 검증한다.

## 백엔드 트랙 사용법

[학습 홈 화면](verification/backend-home.png)에서 네 트랙을 순서대로 볼 수 있다. 옵션 연습에 `ssh-101`, `docker-101`, `network-101`, `sql-101`을 입력하면 해당 트랙의 과제만 표시된다. `scp`, `compose`, `curl`, `Oracle`, `MERGE`, `PL/SQL` 등으로 좁힌 뒤 난이도 필터를 조합해도 된다.

| 순서 | 시작하기 | 다음에 연습할 내용 | 종합 과제 |
| --- | --- | --- | --- |
| 03 SSH | [S01-1](https://gijuahn.github.io/RTFM-101/#S01-1)에서 `hostname`으로 현재 위치 확인 | 가상 서버 접속과 종료, 포트·계정·키·설정, 전송·동기화, 점프 서버, 로컬 전달 | [S16](https://gijuahn.github.io/RTFM-101/#S16) 여러 서버의 배포와 복구 |
| 04 Docker | [D01-1](https://gijuahn.github.io/RTFM-101/#D01-1)에서 `docker images` | 실행·교체·로그·환경, 마운트와 네트워크, Dockerfile, Compose, 이미지 보관, 서비스 준비 | [D20](https://gijuahn.github.io/RTFM-101/#D20) 버전 전환과 롤백 |
| 05 Network | [N01-1](https://gijuahn.github.io/RTFM-101/#N01-1)에서 `ip address` | 경로·소켓, DNS와 이름 재정의, HTTP·REST, HTTPS·쿠키·CORS·캐시, 중계 장애와 로그, JSON 계약 | [N20](https://gijuahn.github.io/RTFM-101/#N20) 응답 유실 뒤 멱등 처리 |
| 06 Oracle SQL | [Q01-1](https://gijuahn.github.io/RTFM-101/#Q01-1)에서 `SELECT * FROM users` | 조회·변경, 집계·조인, CTE·윈도 함수, 스키마·제약조건, 인덱스·실행 계획, PL/SQL, 행 잠금, 원장 대사 | [Q40](https://gijuahn.github.io/RTFM-101/#Q40) 금융 이체와 장애 복구 |

실습을 중단해도 입력이 끝난 단계부터 이어서 시도할 수 있다. [S08-2](https://gijuahn.github.io/RTFM-101/#S08-2)에서 SFTP에 접속한 상태, [D15-3b](https://gijuahn.github.io/RTFM-101/#D15-3b)에서 프로젝트를 내리고 볼륨을 남긴 상태, [N18-2b](https://gijuahn.github.io/RTFM-101/#N18-2b)에서 502를 해결하고 504를 조사하는 상태, [Q24-3b](https://gijuahn.github.io/RTFM-101/#Q24-3b)에서 A의 트랜잭션을 열고 B의 잠금 요청이 거절된 상태를 복원한다. [T25-1b](https://gijuahn.github.io/RTFM-101/#T25-1b) 테스트 파일, [N20-2b](https://gijuahn.github.io/RTFM-101/#N20-2b) 응답 유실, [Q34-1b](https://gijuahn.github.io/RTFM-101/#Q34-1b) 읽기 전용 조회와 [Q40-3b](https://gijuahn.github.io/RTFM-101/#Q40-3b) 이체 도중의 상태도 반복 검사한다.

[응답 유실 후 재시도 화면](verification/network-retry.png)과 [Oracle 원장과 명세 대사 화면](verification/oracle-ledger.png)에서 한 요청의 접수 상태와 원장 검증을 각각 연습할 수 있다. 두 실습의 데이터는 독립적이다.

### Oracle SQL을 입력하는 방법

[Oracle 실습 가이드](verification/ORACLE.md)에 40레벨 권장 순서, 실행 예제와 대조한 Oracle Database 19c 문서, 실습기가 지원하는 범위를 정리했다. 처음 시작하면 Q01~05에 이어 Q25~27의 전용 함수를 익힌 뒤 다시 Q06으로 돌아오는 순서를 권한다.

1. [SQL 실행 화면](verification/sql-window.png)의 열 목록을 확인한다. `DESC orders`로 자료형을 살펴보고 `SELECT 1 FROM dual`로 첫 식을 실행한다. Shift+Enter로 줄을 바꾸고 Enter로 실행한다.
2. 일반 SQL은 세미콜론으로 구분한다. 한 번의 제출 중 오류가 나면 뒤의 문장은 실행하지 않는다. 변수 선언, `EXEC`, `PRINT`와 세션 전환은 한 번에 하나씩 입력한다. [Q31](https://gijuahn.github.io/RTFM-101/#Q31)부터 PL/SQL 익명 블록은 `END;`까지 한 번에 제출한다.
3. 첫 DML부터 변경 내용을 모아 `COMMIT`이나 `ROLLBACK`으로 마친다. 부분 복구에는 `SAVEPOINT review`와 `ROLLBACK TO review`를 사용한다. DDL은 진행 중인 변경을 커밋한다.
4. [Q22](https://gijuahn.github.io/RTFM-101/#Q22)부터 `.session A`, `.session B`로 세션을 전환한다. [Q23](https://gijuahn.github.io/RTFM-101/#Q23)은 `CONNECT BY NOCYCLE`로 대기 관계를 분석한다. [Q34](https://gijuahn.github.io/RTFM-101/#Q34)는 읽기 전용 거래와 행 잠금을 비교한다.
5. 채점은 열 순서와 값, 지정한 정렬·별칭·기능, 테이블과 제약·인덱스, 보존 데이터, 세션별 진행 상태를 대조한다. 첫 표본 통과 후 데이터가 바뀐 두 번째 표본에 풀이를 재실행한다. 마지막 조회 결과도 유지해야 한다.

## 자주 쓰는 명령과 옵션 연습

[옵션 연습](https://gijuahn.github.io/RTFM-101/#options)에서 1,242개 전체를 명령어·옵션·한국어 제목·ID로 검색하거나 아래 레벨로 바로 이동한다. 예를 들어 `cp -pr`로 검색하면 초급의 세 과제와 중급의 팀 소유권 과제를 함께 볼 수 있다. `unlink`는 아래 순서로 직접 연습할 수 있다.

1. [T15-1](https://gijuahn.github.io/RTFM-101/#T15-1)에서 이름이 비슷한 파일 중 잠금 파일 한 개만 제거한다.
2. [T15-1a](https://gijuahn.github.io/RTFM-101/#T15-1a)에서 배포 디렉터리를 가리키는 이름만 해제하고 다른 링크로 같은 내용을 확인한다.
3. [T15-1b](https://gijuahn.github.io/RTFM-101/#T15-1b)에서 끊어진 링크를 조사하고 하이픈으로 시작하는 이름을 안전하게 처리한다.
4. [T15-2b](https://gijuahn.github.io/RTFM-101/#T15-2b)에서 하드 링크 수를 확인하고 원래 이름을 지운 뒤 남은 이름으로 읽는다.

| 레벨 | 세 가지 연습 주제 | 자주 쓰는 옵션과 조합 |
| --- | --- | --- |
| [초급] [T11 권한](https://gijuahn.github.io/RTFM-101/#T11) | 숨긴 파일과 폴더 권한 조사, 숫자·기호·참조 변경, 재귀 권한 정리 | `ls -la`, `ls -ld`, `stat -c`, `chmod 640`, `chmod g+w,o-rwx`, `--reference`, `-R g+rX` |
| [초급] [T12 복사](https://gijuahn.github.io/RTFM-101/#T12) | 속성 보존, 기존 트리 병합과 충돌 회피, 생성 정책과 이동 | `cp -p`, `-pr`, `-a`, `-n`, `-v`, `-T`, `mkdir -pm`, `mv -nv`, `umask 027` |
| [중급] [T13 검색](https://gijuahn.github.io/RTFM-101/#T13) | 파일명·종류·깊이, 단어·문자열·재귀 검색, 일부 구간과 문맥 | `find -type -name -maxdepth -iname -print0`, `xargs -0`, `grep -inw`, `-nFv`, `-rilE`, `-C`, `head -n`, `tail -n +2`, `wc -l` |
| [중급] [T14 텍스트](https://gijuahn.github.io/RTFM-101/#T14) | 선택 출력과 백업 편집, 필드·정렬·빈도, 변경 비교와 기록 | `sed -n`, `-i.bak`, `-E`, `cut -d -f`, `sort -t -k`, `uniq -c`, `-d`, `diff -u`, `-q`, `tee -a` |
| [초급] [T15 링크](https://gijuahn.github.io/RTFM-101/#T15) | 단일 파일·디렉터리 링크·끊어진 링크 제거, 링크 전환, 정리 범위 판단 | `unlink --`, `ln -sfn`, `readlink -f`, `realpath`, `stat -c %h`, `rmdir -p`, `rm -f`, `rm -r` |
| [중급] [T16 소유권과 용량](https://gijuahn.github.io/RTFM-101/#T16) | 사용자·그룹, 크기·수정 시각, 오래된 파일 조사 | `id -Gn`, `chgrp`, `chown -R`, `df -hT`, `du -sh`, `ls -lhtr`, `find -mtime -empty` |
| [중급] [T17 백업](https://gijuahn.github.io/RTFM-101/#T17) | 트리 보관과 선택 복구, 압축 로그 읽기, 손상 검출과 재검사 | `tar -czf`, `-tzf`, `-xzf -C`, `gzip -k`, `gzip -dc`, `zcat`, `sha256sum -c` |
| [고급] [T18 서비스 진단](https://gijuahn.github.io/RTFM-101/#T18) | 프로세스 식별, 실패 원인 확인과 복구, 자원·로그 관찰 | `ps -eo`, `pgrep -af`, `kill -TERM`, `systemctl`, `journalctl -u -p`, `free -h`, `tail -f` |
| [초급] [T19 셸](https://gijuahn.github.io/RTFM-101/#T19) | 경로 조작, 환경 변수 범위, 명령 조회와 검색 | `cd -`, `dirname`, `basename`, `mktemp -d`, `export`, `printenv`, `env`, `source`, `history`, `rg` |
| [중급] [T20 데이터](https://gijuahn.github.io/RTFM-101/#T20) | 열별 집계, 파일 결합과 집합 비교, 내장 응답에서 JSON 추출 | `awk -F`, `tr -s`, `paste -d`, `comm -12`, `curl -IL`, `-fsS`, `jq -r` |
| [중급] [T21 Vim](https://gijuahn.github.io/RTFM-101/#T21) | 행 복사와 이동, 단어 재편집, 범위 지정 치환 | `yy`, `p`, `P`, `J`, `dw`, `ciw`, `:%s`, `:2,3s` |
| [중급] [T22 배포 사본 검증](https://gijuahn.github.io/RTFM-101/#T22) | 비트 조건에 따른 조사, 소유권·링크 복제, 크기 단위와 경로 보존 | `find -perm`, `-exec`, `cp -pr`, `-pn`, `-a`, `du -shc`, `sort -hr`, `cut -f2` |
| [초급] [G11 Git](https://gijuahn.github.io/RTFM-101/#G11) | 브랜치와 준비 상태 확인, 변경 범위 지정, 경로·문자열·참조 조회 | `status -sb`, `diff --cached --name-status`, `--name-only`, `add -u`, `-A`, `commit -am`, `log --oneline -n`, `-S -p`, `--graph --decorate --all` |
| [초급] [G12 추적과 정리](https://gijuahn.github.io/RTFM-101/#G12) | 무시 규칙, 추적 해제, 미리보기와 정리 | `check-ignore -v`, `status --ignored`, `ls-files -o`, `rm --cached`, `clean -nd`, `-fdX` |
| [중급] [G13 작업 조정](https://gijuahn.github.io/RTFM-101/#G13) | 임시 보관, 커밋 조정과 선택 복구, 원격 동기화 | `stash push -u`, `apply --index`, `reset --soft`, `--mixed`, `restore -SW`, `fetch --prune`, `pull --ff-only`, `branch -d` |
| [중급] [G14 변경 조사](https://gijuahn.github.io/RTFM-101/#G14) | 검색 위치와 작업 상태 비교, 행별 기여와 작성자 조사 | `grep -n`, `--cached`, `blame -L`, `diff --stat`, `log --author --grep -i` |

### 권한과 복사 연습 순서

1. [T11-2](https://gijuahn.github.io/RTFM-101/#T11-2)에서 8진수 권한을 익힌 뒤 [T11-3a](https://gijuahn.github.io/RTFM-101/#T11-3a)에서 소문자 x와 대문자 X를 비교한다. 디렉터리에서 x는 경로 통과, 일반 파일에서는 실행을 뜻한다.
2. [T12-2](https://gijuahn.github.io/RTFM-101/#T12-2)에서 `cp -r src backup`을 실행하고 결과 확인을 누른다. 기본 마스크 022에서 새 폴더는 775에서 755로, team.txt는 664에서 644로 바뀐다.
3. **초기화** 후 `cp -pr src backup`을 실행한다. `ls -laR backup`과 `stat -c "%a %Y %n" src backup src/team.txt backup/team.txt`으로 권한과 수정 시각을 대조한다. 기존 backup이 남은 상태에서 폴더를 다시 복사하면 그 아래에 src가 생길 수 있다.
4. [T12-2a](https://gijuahn.github.io/RTFM-101/#T12-2a)는 이미 있는 폴더에 내용과 속성을 합치고, [T12-2b](https://gijuahn.github.io/RTFM-101/#T12-2b)는 같은 이름의 기존 설정을 덮지 않도록 처리한다. 원본·사본의 파일 내용, 경로, 권한, 수정 시각, 숨긴 파일과 빈 디렉터리를 검사한다.
5. [T16-1a](https://gijuahn.github.io/RTFM-101/#T16-1a)에서 그룹 소유권을 조정한 뒤 [T22-2](https://gijuahn.github.io/RTFM-101/#T22-2)에서 `stat -c "%U:%G %a %Y %n"`으로 소유자·그룹까지 대조한다. [T22-2a](https://gijuahn.github.io/RTFM-101/#T22-2a)는 기존 파일의 보호, [T22-2b](https://gijuahn.github.io/RTFM-101/#T22-2b)는 원본과 독립된 하드 링크 쌍과 상대 심볼릭 링크를 검사한다.

같은 브라우저와 같은 주소를 사용하면 180개·225개·324개 버전의 기존 완료 ID는 유지된다. 1,026개판의 터미널·Git·SSH·Docker·Network 기록은 계속 사용한다. Q01~24의 ID는 유지하되 SQLite 때의 완료와 초안은 구버전용으로 보존한다. 새 Oracle SQL 과제는 별도 기록으로 시작한다. 구버전의 기록이 있으면 홈에서 해당 개수를 확인할 수 있다. 새 경로에서 파일을 열면 브라우저 정책에 따라 다른 저장 공간을 사용할 수 있다. [180개 대장](verification/base-180/RESULTS.md), [225개 대장](verification/base-225/RESULTS.md), [324개 대장](verification/base-324/RESULTS.md), [1,026개 대장](verification/base-1026/RESULTS.md)에 당시 검증 결과를 보존했다.

## 새 개발 환경

[GitHub Pages 배포 설정](.github/workflows/pages.yml)은 `main`의 실습 소스, 빌드 설정이나 테스트가 바뀔 때 실행된다. 정적 검사와 과제 검증을 통과하면 빌드한 `dist` 폴더만 게시한다. [배포 기록](https://github.com/GijuAhn/RTFM-101/actions/workflows/pages.yml)에서 실행 결과를 확인하거나 `main`을 선택해 다시 배포할 수 있다.

Node.js 24와 npm을 사용해 검증했다. 저장소 루트에서 실행한다. 첫 의존성 설치에는 npm 레지스트리 접근이 필요하다.

```sh
npm ci --ignore-scripts
npm run build
npm start
```

[로컬 학습 홈](http://127.0.0.1:4173/#home)에서 연다. 서버는 루프백에 정적 학습 파일만 제공한다. 개발 서버를 쓰지 않아도 생성한 dist 폴더에서 직접 시작할 수 있다. 소스 수정 후 다시 빌드한다.

오프라인으로 쓰려면 빌드 후 `dist/index.html`을 연다. PowerShell에서 `./tools/package.ps1`을 실행하면 `dist/RTFM-101-1242.zip`이 만들어진다. ZIP은 압축을 모두 풀고 같은 폴더에 파일을 둔 채 `index.html`을 연다.

| 명령 | 확인 범위 |
| --- | --- |
| `npm run lint` | 실행기, 콘텐츠, 빌드, 시험 코드 정적 검사 |
| `npm test` | 전체 ID·추천 순서·규칙·채점 불변성 검사와 1,242개 정답·오답·초기화, 대안 풀이, 파일 메타데이터와 실무 명령 회귀, 이전 ID 대조와 점검표 생성 |
| `npm run build` | 웹 자산과 Worker, 로컬 글꼴, 라이선스 생성 |
| `npm run browser` | 설치된 Chrome에서 1,242개 직접 조작과 배지·다음 레벨·화면·격리 검사. 빌드 후 실행 |
| `npm run verify` | 위 네 단계 순차 실행 후 브라우저 결과와 빌드 지문을 대조하고 검증 대장 갱신 |
| `node tools/browser.js '^G10-3'` | 특정 행만 브라우저 재검사. 공통 진입·복귀·재시도 검사 포함 |
| `node tests/file-options.js` | 재귀 복사 7가지 표현, 기존 파일, 모드, 수정 시각, 쓰기·읽기 제한과 잘못된 옵션 |
| `node tests/daily.js` | 링크·소유권·압축·로그·프로세스·내장 응답·Vim과 Git 정리 |
| `node tests/program.js` | 대안 스크립트, 약한 테스트, 원본 변경, 재실행 중복 검사 |
| `node tests/sql-examples.js` | 360개 예제의 오류 지점과 오류 번호, 35개 결과 집합, 마지막 9개 이체의 잔액과 분개를 대조한다 |
| `node tests/oracle.js` | Oracle 실습 문법, 예외, 분개 수치, 두 세션과 롤백, 구문 채점 검사 |
| `node tests/tracks.js` | 네 트랙의 대안 풀이·거절·복원 및 다른 데이터에서의 판정 |
| `node tests/track.js Q .qa/reopen-1242` | ZIP에서 SQL 전 과제의 오답과 정답, 배지·모바일·레벨별 완료 기록 확인. S, D, N도 같은 형식으로 실행 |
| `node tests/backend-ui.js` | 파일 주소에서 여섯 트랙 검색, 서로 다른 여덟 과제의 중단과 복원, SQL 결과 표와 좁은 화면 확인 |
| `node tools/audit.js` | npm test로 생성한 결과와 과거 네 버전의 ID를 대조하고 [커리큘럼 점검표](verification/CURRICULUM.md) 재생성 |
| `./tools/package.ps1` | 빌드 후 PowerShell에서 8개 자산을 압축하고 SHA256 지문을 대조한다. 같은 이름의 ZIP이 이미 있으면 검증만 한다 |
| `node tests/offline-options.js 새배포폴더` | 1,242개 버전 ZIP을 푼 폴더의 자산 지문과 전체 검색 목록을 대조하고 파일 주소에서 확장 1,062개 직접 입력·진도 확인 |
| `node tests/upgrade.js 이전배포폴더` | 180개·225개·324개·1,026개 버전의 ZIP을 푼 폴더에서 이전 빌드 지문을 확인하고 같은 주소에서 진도·작업 복원 검사 |
| `node tests/release-screens.js` | 최종 ZIP을 푼 폴더에서 실습 화면 7개를 저장하고 다른 SQL로 대사 결과값을 검증한다 |
| `node tools/release-check.js` | 단계별 5개 기록을 현재 ID·난이도·유형 및 검증 결과와 대조한다. 최종 ZIP·자산 8개와 Chrome 전수, 두 브라우저 화면 검사, 기존 진도 복원 및 ZIP 안의 T23~28·S·D·N·Q 전수와 옵션 연습 검사 지문을 대조한다 |
| `node tools/risk.js` | 고정된 임시 파일로 실제 Vim, Bash, git merge-file과 비교. Windows에서는 기본 경로에 Git for Windows가 있어야 함 |

Playwright는 일회용 프로필을 사용한다. 기본 채널은 chrome이다. 설치된 Edge는 PowerShell에서 `$env:BROWSER='msedge'` 설정 후 `node tests/browser-edge.js`로 검사한다. 자동 검사에는 학습자의 실제 브라우저 데이터를 사용하지 않는다. 결과 기록은 [PROGRESS.md](PROGRESS.md)와 [과제별 검증 대장](verification/RESULTS.md)에서 확인한다.

## 실행 환경의 경계

- **Bash**는 just-bash의 브라우저 구현과 메모리 볼륨을 사용한다. 파일 조작, 소유자 모드와 경로 탐색, 변수, 인용, 파이프, 리다이렉션, 종료 코드, 위치 인자, 반복·분기와 기본 텍스트 도구를 지원한다. 명령 등록 목록은 [runtime.js](src/runtime.js)에 있다. 동일한 호스트의 탭은 파일을 공유하고 현재 위치·셸 변수·출력은 따로 둔다. 전체 GNU 도구 옵션, 실제 호스트의 프로세스 제어, 실제 ACL과 사용자·그룹 전환, 셸 함수와 별칭의 명령 간 지속은 지원 범위 밖이다.
- **권한과 복사**는 [GNU cp](https://www.gnu.org/software/coreutils/manual/coreutils.pdf#page=123)와 [chmod의 X 조건](https://www.gnu.org/software/coreutils/manual/coreutils.pdf#page=258)을 참고했다. [파일 명령 구현](src/file-options.js)은 000~777 모드와 수정 시각, 가상 사용자·그룹을 구분한다. 기본 계정 user는 user와 ops 그룹에 속하며 일부 실습에서만 가상 관리자 권한을 갖는다. `cp -p`는 모드·수정 시각과 허용된 소유권을 보존한다. `cp -a`는 재귀 복사에 더해 심볼릭 링크와 사본 내부의 하드 링크 관계를 유지한다. 접근 시각·ACL·확장 속성·특수 권한 비트는 모델링하지 않는다. `cp --help`, `chmod --help`, `mkdir --help`로 지원 옵션을 확인한다. `sed -i.bak`은 점으로 시작하는 단순 백업 접미사와 편집식 한 개를 지원한다.
- **파일과 백업**은 [가상 볼륨](src/volume.js)에서 파일 내용, 링크, 소유권, 권한과 수정 시각을 저장한다. `du`는 파일 내용의 바이트 합으로 연습한다. `tar`는 짧은 경로의 일반 파일·디렉터리용 ustar와 gzip만 처리한다. 아카이브 속 링크·절대 경로·상위 디렉터리 참조는 허용하지 않는다. `gzip`, `gunzip`, `zcat`은 브라우저 압축 스트림을 사용한다. 체크섬 검사는 Web Crypto가 제공되는 환경에서 동작한다.
- **프로세스와 응답**은 [가상 시스템](src/system.js)의 프로세스·메모리·서비스·로그 표본으로 동작한다. `pgrep`은 단순 문자열 패턴을 받는다. `tail -f`는 실습에 준비된 로그 행이 추가되는 동안 진행 확인과 중단을 연습한다. 터미널 T20의 `curl`은 해당 과제의 내장 응답과 리다이렉션을 처리한다. Docker와 Network 트랙은 각각의 가상 서비스에 요청한다.
- **Vim**은 일반·입력·검색·명령 모드와 줄 단위 편집을 구현한다. `i a A I o O cc cw dd x u gg G / n :w :wq :q!`와 `yy p P J ciw dw`, 단순 문자열의 행·범위 치환을 지원한다. 정규식 검색, 플러그인, 모든 조합 명령을 구현하지는 않는다. `‹Escape›`와 `‹Enter›`는 해당 키를 누르라는 표시다.
- **SecureCRT**는 [세션 관리](https://www.vandyke.com/products/securecrt/session_management.html)와 [로그 기록](https://www.vandyke.com/support/tips/configure-automated-logging-in-securecrt.html)을 참고한 프로필·탭·재접속·이어쓰기 실습이다. 실제 SSH, 키 관리, 암호 입력, 네트워크 전송은 없다. 끊어진 세션의 재연결은 /lab에서 시작한다.
- **Git**은 연습용 작성자와 결정적인 짧은 ID, 파일 스냅샷, 인덱스, 부모 그래프, 로컬·원격·동료 참조, 진행 중 충돌과 복구 스냅샷으로 동작한다. [부분 스테이징](https://git-scm.com/docs/git-add), [병합과 취소](https://git-scm.com/docs/git-merge), [대화형 이력 정리](https://git-scm.com/docs/git-rebase), [공개 변경 취소](https://git-scm.com/docs/git-revert), [bisect](https://git-scm.com/docs/git-bisect)의 대상 동작을 대조했다. .git은 상태 패널을 통해 관찰한다. 네이티브 객체 형식, 실제 해시와 전송 프로토콜, 복잡한 이름 변경과 바이너리 병합, 임의의 훅은 제외한다. 그래프는 별표와 부모 ID로 나타낸다. 패치 선택은 텍스트 덩어리, rebase는 선형 범위의 pick·fixup·squash·drop, bisect는 선형 이력과 제공된 check, 추가 worktree는 /tmp 아래로 한정한다. 추적 제외는 루트 .gitignore의 기본 패턴과 예외, blame은 첫 부모를 따라가는 텍스트 행 조사로 제한한다.
- **SSH**는 [가상 호스트와 전송 명령](src/ssh.js)으로 접속, 알려진 호스트 확인, 키 권한·에이전트, SFTP, SCP, rsync, 점프와 로컬 전달을 처리한다. 키와 지문은 학습용 표식이다. 실제 키 생성·암호화·소켓 접속을 하지 않는다.
- **Docker**는 [가상 엔진](src/docker.js)에서 이미지와 태그, 컨테이너·포트·볼륨·서비스 상태를 관리한다. Dockerfile과 내부 셸은 사용법에 적힌 명령과 텍스트 파일을 사용한다. Compose는 동봉된 YAML 파서와 실습 필드로 동작한다. 상태 검사는 즉시 한 번 수행한다. 실제 데몬, 외부 저장소, 시간 기반 재시도는 사용하지 않는다.
- **Network**는 [실습망](src/network.js)의 예약 주소와 `.test` 서비스만 사용한다. 주소·경로·수신 포트·DNS·응답과 상태 변화를 간추려 보여 준다. `/lab/hosts`와 `/lab/server.env`는 수정 즉시 적용된다. 인증서 검증, 쿠키 저장, 압축과 지연은 교육용 모형이다. N19~20의 이체 접수 API는 실습별로 분리된 가상 서비스다. 첫 정상 응답을 유실할 수 있고 요청 키로 중복 접수와 본문 충돌을 구별한다. 실제 패킷이 나가거나 브라우저의 외부 로그인 상태를 사용하지 않는다.
- **Oracle SQL**은 [SQL 실행기](src/sql.js), [Oracle 구문 처리기](src/oracle.js), [PL/SQL 실행기](src/plsql.js)와 sql.js의 SQLite 메모리 엔진을 조합한다. 실제 Oracle 서버에 연결하지 않는다. 구문과 함수는 과정에서 다루는 범위로 제한한다. 시퀀스, 행 잠금, 읽기 스냅샷, 트랜잭션과 계획 표시는 교육용 모형이다. 실제 비용·대기나 고정밀 금액을 검증하는 도구로 쓸 수 없다. [상세 차이](verification/ORACLE.md#채점과-한계)를 참고한다. 과제당 입력 80회, 문장 140개, 한 결과 250행까지 허용한다. 기존 콘텐츠 보안 정책과 오프라인 실행을 유지하려고 sql.js 1.17.0의 자체 포함 asm.js 빌드를 사용한다. 이 빌드의 사용 중단 예고가 있으므로 업그레이드 시 재검증한다.
- **연습 명령**인 inspect, diagnose, publish, watch, batch, probe, fleet, check는 각 과제의 상태에 연결된다. 작업 중단과 재개, 부분 실패, 원격 갱신은 반복 재현할 수 있다. 실습 밖의 프로그램을 호출하지 않는다.
- **격리와 제한**을 위해 브라우저 Worker에서 메모리 파일과 등록 명령만 실행한다. 호스트 파일 시스템이나 사용자 인증 정보를 연결하지 않는다. 페이지 정책은 네트워크 연결을 차단한다. 표준 출력과 파일은 텍스트로 표시한다. 단일 입력 8,000자, 셸 실행 1.6초, 출력 24,000바이트, 한 볼륨 350항목·160,000바이트, 화면 최근 90항목·25,000자, 채점 포함 Worker 응답 대기 3.6초를 기준으로 제한한다. 중단하거나 Worker 응답 시간이 초과되면 직전 실습 상태가 유지된다.

## 콘텐츠와 확장

[PROJECT_PROMPT.md](PROJECT_PROMPT.md) 3절의 제목·레벨을 [catalog.js](src/catalog.js)가 읽는다. 추가 레벨은 [옵션 실습 공통 정의](src/option-common.js)의 optionLevels와 주제별 `src/options-*.js`와 `src/daily-*.js`에서 가져온다. [레벨 메타데이터](src/levels.js)에서 배지의 설명과 레벨별 난이도를 관리한다. 기존 과제는 검색어 목록, 확장 과제는 자체 flags 필드로 명령 색인을 구성한다. [프로그래밍 기본기](src/program-course.js)는 공통 등록기의 firstLevel로 T23부터 연결한다. 실행·채점 정의는 [course.js](src/course.js)의 unit으로 등록한다. 주제별 모듈은 초기 상태 팩토리와 채점 함수, 힌트와 실제 조작 경로를 제공한다. 판정은 별도 Worker에서 상태의 복사본으로 수행한다. 셸 스크립트는 별도 인자와 입력을 넣은 새 볼륨에서 다시 실행한다. 공통 화면은 주제의 surface를 통해 실습 화면과 입력 바인딩을 선택한다.

### 새 과제 하나를 등록하는 최소 예시

다음은 T29에 옵션 연습을 한 개 추가할 때의 등록 예시다. 레벨을 추가하기 전 비어 있는 번호인지 먼저 확인한다. `src/extra.js`에 정의하고 `src/catalog.js`에서 `import './extra.js'`로 등록한다.

```js
import { unit, check, guard } from './course.js'
import { lab, tab } from './model.js'

unit(
  'T29-1',
  () => lab({ note: 'blue\n' }),
  '/lab에 note 한 개가 있습니다.',
  '원본은 유지하고 사본 backup을 만드세요.',
  'cp는 파일 내용을 복사합니다.',
  '원본과 사본의 내용을 각각 확인하세요.',
  ['cp -v note backup'],
  ['mv note backup'],
  s => [
    check('사본', s.hosts.local.files['/lab/backup'] === 'blue\n',
      s.hosts.local.files['/lab/backup'], '사본의 이름과 내용을 확인하세요.'),
    guard('원본', s.hosts.local.files['/lab/note'] === 'blue\n', tab(s).cwd)
  ],
  '두 경로에 같은 내용이 남았습니다.',
  { title: '안내서 백업', flags: 'cp -v', prior: '경로 탐색', skill: '파일 복제' }
)
```

이 예시처럼 직접 등록한다면 [레벨 분류](src/levels.js)의 초급 목록에 T29를 추가한다. [목록 등록](src/catalog.js)에서 `topics.T.level.push(...programming().level)` 다음에 `topics.T.level.push('경로를 지정해 파일을 복사한다')`와 `extraLevels.T29 = '백업 연습'`을 추가한다. 같은 방식으로 기준·변형·응용 9개를 채우고 [기대 레벨 수](tools/expected.js)를 새 명세에 맞춘다. 여러 단원을 한 번에 등록한다면 [프로그래밍 기본기](src/program-course.js)처럼 `course`에 `firstLevel`과 레벨별 세 기술을 넘길 수 있다.

다른 도메인은 별도의 surface, 입력 처리기와 상태 모델을 구현한 뒤 주제 등록과 Worker 입력 분기에 연결한다. 신규 트랙은 [공통 등록기](src/track.js)에 세 기술과 각 세 유형의 풀이·검사를 등록한다. [SSH](src/ssh-course.js), [Docker](src/docker-course.js), [Network](src/network-course.js), [SQL](src/sql-course.js)이 그 예시다. 화면은 입력 영역과 상태판을 공유하며 SQL은 별도 실행기와 결과 표를 사용한다.
