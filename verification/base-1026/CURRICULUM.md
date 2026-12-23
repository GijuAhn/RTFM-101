# 커리큘럼 전수 점검

각 주제에서 반복해서 접하는 작업과 실수했을 때 보존해야 하는 상태를 기준으로 선별했다. 사용 빈도 통계는 수집하지 않았다. 검색어는 각 실습에서 연습하거나 결과를 대조할 때 쓰는 대표 명령과 옵션이다. 셸이나 Git의 모든 옵션을 망라하지 않는다.

기존 180개와 두 확장판 225개·324개의 모든 ID와 상대 순서를 대조했다. 현재 114레벨 1026개 중 702개가 324개 이후에 추가됐다. 각 행의 세 가지 기술은 각각 기준·변형·응용으로 나뉜다. 모든 ID에서 초기 상태와 오답 거절, 정답, 초기화와 재풀이를 확인한 뒤 생성한 표다. [실행기 결과](lv1-24.json)와 [브라우저 대장](RESULTS.md)에서 과제별로 확인할 수 있다.

## 백엔드 트랙

| 트랙 | 실습 주제 | 과제 검사 |
| --- | --- | --- |
| SSH | 호스트 신뢰와 키 권한, 원격 명령, SCP·SFTP·rsync, 점프 서버, 로컬 포트 전달 | 접속 대상과 세션, 전송된 파일과 양쪽의 원본 |
| Docker | 컨테이너, 이미지, 볼륨, Dockerfile, Compose, 배포와 복구 | 실행·네트워크 상태, 데이터 유지와 새 버전 응답 |
| Network | 주소와 경로, TCP·UDP, DNS, HTTP와 TLS, 쿠키, CORS, 캐시, 프록시 | 실제로 관찰한 가상 응답, 로그와 설정 |
| SQL | SQLite 조회와 변경, 조인, CTE, 제약조건, 실행 계획, 트랜잭션 | 두 표본의 결과·스키마·행, 실패 원인과 커밋 상태 |

각 단계의 전체 ID·통합 과제 수·검증 결과를 [진행 기록](../PROGRESS.md)에 연결했다. [실습 환경의 경계](../README.md#실행-환경의-경계)에서 실행 방식과 제한을 확인할 수 있다.

## 난이도 분류

레벨 번호는 기존 진도와 바로가기를 유지한다. 배지는 필요한 판단과 복구 책임을 나타낸다. 예를 들어 링크 하나의 대상과 이름을 구분하는 T15는 초급이고 여러 세션의 증거를 대조하는 T09는 고급이다. [옵션 연습](../dist/index.html#options)과 레벨 선택에서 난이도로 좁힐 수 있다.

| 배지 | 시작 기준 | 트랙별 레벨 수 | 전체 레벨 | 과제 |
| --- | --- | --- | ---: | ---: |
| [기초] | 안내에 따라 한 가지 도구로 기본 동작을 익힙니다. | 터미널 2 · Git 1 · SSH 2 · Docker 3 · Network 2 · SQL 3 | 13 | 117 |
| [초급] | 경로·옵션·대상을 선택하고 변경 결과를 확인합니다. | 터미널 7 · Git 5 · SSH 5 · Docker 5 · Network 5 · SQL 5 | 32 | 288 |
| [중급] | 여러 조건과 도구를 조합해 필요한 상태만 바꿉니다. | 터미널 10 · Git 4 · SSH 6 · Docker 8 · Network 7 · SQL 8 | 43 | 387 |
| [고급] | 여러 상태의 원인을 진단하고 기존 작업을 지키며 복구합니다. | 터미널 3 · Git 4 · SSH 3 · Docker 4 · Network 4 · SQL 8 | 26 | 234 |

## 누락과 보완 근거

| 점검한 작업 | 225개에서 확인한 공백 | 보완한 내용 |
| --- | --- | --- |
| 파일 관리 | 삭제 범위 판단과 링크 수명 | T15에서 파일 한 개, 살아 있는 디렉터리 링크, 끊어진 링크를 각각 제거한다. 하드 링크와 심볼릭 링크의 차이, 빈 디렉터리와 재귀 삭제도 구분한다. [unlink](https://www.man7.org/linux/man-pages/man1/unlink.1%40%40coreutils.html) · [ln](https://man7.org/linux/man-pages/man1/ln.1%40%40coreutils.html) |
| 권한과 저장소 | 기존 모드와 복사에 더해 소유자와 용량 조사 필요 | T11·T12의 권한·보존 실습을 유지하고 T16에서 소유권, 사용량, 크기·시각과 정리 대상 선정을 연결했다. T22는 권한 비트 검색, 사본의 소유권과 링크 관계, 단위가 섞인 사용량 순위를 검증한다. [GNU Coreutils](https://www.gnu.org/software/coreutils/manual/coreutils.pdf) |
| 백업 | 복사 후의 압축과 선택 복원 | T17에서 목록 확인, 압축 스트림, 일부 경로 복구, 체크섬 실패와 재검사를 연습한다. [GNU tar](https://www.gnu.org/software/tar/manual/tar.pdf#page=55) |
| 서비스 운영 | 프로세스 식별, 서비스와 로그의 상호 확인 | T18에서 가상 프로세스를 구별하고 일치하는 서비스와 로그를 대조한다. [pgrep](https://man7.org/linux/man-pages/man1/pgrep.1.html) · [journalctl](https://www.freedesktop.org/software/systemd/man/latest/journalctl.html) |
| 셸과 자료 처리 | 경로·환경 변수의 적용 범위, 구조화 응답 | T19·T20에서 임시 경로와 환경, 명령 기록, 표 결합과 JSON 응답을 다룬다. [curl](https://curl.se/docs/manpage.html)은 내장 응답으로만 동작한다. |
| Vim | 행 재사용과 범위 편집 | T21에서 직접 키를 눌러 행과 단어를 변경하고 범위를 한정해 치환한다. [Vim 편집 명령](https://vimhelp.org/change.txt.html) |
| 저장소 정리 | 무시 규칙, 추적 중단, 삭제 전 점검 | G12에서 무시 규칙의 적용 대상을 확인하고 미리보기 후 정리한다. [gitignore](https://git-scm.com/docs/gitignore) · [git clean](https://git-scm.com/docs/git-clean) |
| 협업과 조사 | 작업 상태별 되돌리기, 불필요한 참조 정리와 변경 근거 추적 | G13·G14에서 작업 트리와 인덱스를 구별하고 참조와 행별 변경 이력을 조사한다. [git reset](https://git-scm.com/docs/git-reset) · [git fetch](https://git-scm.com/docs/git-fetch) · [git blame](https://git-scm.com/docs/git-blame) |

## 터미널 · 22레벨 198개

| 난이도와 레벨 | 구분 | 기술 1 | 기술 2 | 기술 3 |
| --- | --- | --- | --- | --- |
| [기초] [Lv1 · 프롬프트와 경로 이해](../dist/index.html#T01) | 원본 | <code>pwd</code> · <code>cd</code> | <code>ls</code> · <code>cd</code> | <code>ls -a</code> · <code>cat</code> · <code>cd</code> |
| [기초] [Lv2 · 파일과 디렉터리 관리](../dist/index.html#T02) | 원본 | <code>mkdir -p</code> · <code>cp</code> | <code>mv</code> · <code>따옴표</code> | <code>mkdir</code> · <code>cp</code> · <code>와일드카드</code> |
| [초급] [Lv3 · 파이프와 입출력 연결](../dist/index.html#T03) | 원본 | <code>grep</code> · <code>awk</code> · <code>&gt;</code> | <code>cat</code> · <code>grep</code> · <code>sort</code> · <code>&gt;&gt;</code> | <code>awk</code> · <code>sort</code> · <code>uniq -c</code> |
| [초급] [Lv4 · 기본 Vim 편집](../dist/index.html#T04) | 원본 | <code>Vim i</code> · <code>cc</code> · <code>:wq</code> | <code>Vim /</code> · <code>n</code> · <code>u</code> · <code>:q!</code> | <code>Vim dd</code> · <code>:wq</code> |
| [초급] [Lv5 · SecureCRT 세션 운용](../dist/index.html#T05) | 원본 | <code>SecureCRT 프로필</code> · <code>연결</code> | <code>SecureCRT 탭</code> · <code>pwd</code> · <code>cd</code> | <code>SecureCRT 로그</code> · <code>hostname</code> · <code>cat</code> |
| [중급] [Lv6 · 셸 변수와 종료 상태 활용](../dist/index.html#T06) | 원본 | <code>셸 변수</code> · <code>인용</code> | <code>표준 오류</code> · <code>2&gt;</code> · <code>리다이렉션</code> | <code>종료 상태</code> · <code>&amp;&amp;</code> · <code>&#124;&#124;</code> |
| [중급] [Lv7 · 반복 작업을 스크립트로 자동화](../dist/index.html#T07) | 원본 | <code>bash</code> · <code>printf</code> · <code>$1</code> | <code>for</code> · <code>if</code> · <code>test</code> · <code>"$@"</code> | <code>bash</code> · <code>$#</code> · <code>exit</code> |
| [중급] [Lv8 · 실행 중 오류 진단과 복구](../dist/index.html#T08) | 원본 | <code>stat</code> · <code>chmod u+r</code> · <code>u+x</code> | <code>Ctrl+C</code> · <code>중단</code> | <code>batch list</code> · <code>resume</code> |
| [고급] [Lv9 · 여러 세션의 증거 분석](../dist/index.html#T09) | 원본 | <code>SecureCRT</code> · <code>cat</code> · <code>탭</code> | <code>로그</code> · <code>cat</code> · <code>printf</code> | <code>probe</code> · <code>세션 로그</code> |
| [고급] [Lv10 · 복합 장애 대응과 안전한 자동화](../dist/index.html#T10) | 원본 | <code>bash</code> · <code>fleet</code> · <code>사전 검사</code> | <code>fleet save</code> · <code>restore</code> | <code>bash</code> · <code>fleet</code> · <code>재실행</code> |
| [초급] [Lv11 · 권한 확인과 변경](../dist/index.html#T11) | 옵션 확장 | <code>ls -la</code> · <code>ls -al</code> · <code>ls -ld</code> · <code>ls -d -l</code> · <code>stat -c %a %n</code> | <code>chmod 640</code> · <code>chmod u=rw,g=r,o=</code> · <code>chmod g+w,o-rwx</code> · <code>chmod -v</code> · <code>chmod --reference</code> · <code>chmod 750</code> | <code>chmod -R g-w</code> · <code>chmod -Rc</code> · <code>chmod -R g+rX</code> · <code>x와 X 비교</code> · <code>chmod -R u=rwX,g=rX,o=</code> |
| [초급] [Lv12 · 속성을 보존하는 복사와 생성](../dist/index.html#T12) | 옵션 확장 | <code>cp -p</code> · <code>cp --preserve</code> · <code>cp -pv</code> · <code>cp --preserve=mode,timestamps</code> · <code>cp -pnv</code> · <code>cp -n -p -v</code> | <code>cp -pr</code> · <code>cp -rp</code> · <code>cp -R -p</code> · <code>cp -a</code> · <code>cp -a 원본/.</code> · <code>cp -prT</code> · <code>cp -prn</code> · <code>cp -an</code> | <code>mkdir -p -m</code> · <code>mkdir -pm</code> · <code>mv -nv</code> · <code>mv -n -v</code> · <code>umask 027</code> · <code>mkdir -p</code> · <code>touch</code> |
| [중급] [Lv13 · 파일 찾기와 로그 검색](../dist/index.html#T13) | 옵션 확장 | <code>find -type f -name</code> · <code>sort</code> · <code>find -maxdepth 1 -iname -type f</code> · <code>find -print0</code> · <code>xargs -0</code> · <code>chmod 640</code> | <code>grep -inw</code> · <code>grep -n -i -w</code> · <code>grep -nFv</code> · <code>grep -F -v</code> · <code>grep -rilE</code> · <code>grep -r -i -l -E</code> | <code>tail -n +2</code> · <code>head -n 2</code> · <code>grep -n -C 1</code> · <code>grep -B 1 -A 1</code> · <code>tail -n 5</code> · <code>grep -w</code> · <code>wc -l</code> |
| [중급] [Lv14 · 텍스트 편집과 비교](../dist/index.html#T14) | 옵션 확장 | <code>sed -n '2,3p'</code> · <code>sed -i.bak</code> · <code>s/old/new/g</code> · <code>sed -E</code> · <code>역참조</code> | <code>cut -d, -f1,3</code> · <code>sort -t, -k2,2nr -k1,1</code> · <code>sort</code> · <code>uniq -c</code> · <code>uniq -d</code> | <code>diff -u</code> · <code>diff -q</code> · <code>tee -a</code> · <code>grep -i</code> · <code>wc -l</code> |
| [초급] [Lv15 · 파일 삭제와 링크 관리](../dist/index.html#T15) | 실무 확장 | <code>unlink</code> · <code>--</code> · <code>ls -ld</code> · <code>readlink</code> · <code>unlink --</code> · <code>readlink -f</code> · <code>ls -la</code> | <code>ln -s</code> · <code>readlink</code> · <code>ln -sfn</code> · <code>ln -sT</code> · <code>readlink -f</code> · <code>realpath</code> · <code>ln</code> · <code>stat -c %h</code> · <code>unlink</code> | <code>rmdir -p</code> · <code>rmdir -v</code> · <code>rm -f --</code> · <code>rm -v</code> · <code>rm -r</code> · <code>rm -rf</code> · <code>ls -la</code> |
| [중급] [Lv16 · 소유권·용량·정리 대상 조사](../dist/index.html#T16) | 실무 확장 | <code>id -un</code> · <code>id -Gn</code> · <code>groups</code> · <code>whoami</code> · <code>chgrp</code> · <code>chown :그룹</code> · <code>stat -c %U %G</code> · <code>chown -R</code> · <code>chown -Rv</code> | <code>df -hT</code> · <code>df -Th</code> · <code>du -sh</code> · <code>du -s -h</code> · <code>ls -lhS</code> · <code>ls -lhtr</code> · <code>ls -lt</code> | <code>find -type f -size +Nc</code> · <code>find -mtime +7 -empty</code> · <code>touch</code> · <code>find -exec</code> · <code>chmod 600</code> · <code>{}</code> |
| [중급] [Lv17 · 압축·백업·무결성 확인](../dist/index.html#T17) | 실무 확장 | <code>tar -czf</code> · <code>tar -czvf</code> · <code>tar -czf -C</code> · <code>tar -tzf</code> · <code>tar -xzf -C</code> | <code>gzip -k</code> · <code>gzip -c</code> · <code>zcat</code> · <code>gzip -dc</code> · <code>grep</code> · <code>gunzip -c</code> · <code>diff -q</code> | <code>sha256sum</code> · <code>&gt;</code> · <code>sha256sum -c</code> · <code>cp -p</code> · <code>chmod</code> |
| [고급] [Lv18 · 프로세스·서비스와 로그 진단](../dist/index.html#T18) | 실무 확장 | <code>ps -eo</code> · <code>--sort=-%cpu</code> · <code>head</code> · <code>pgrep -ax</code> · <code>pgrep -af</code> · <code>ps -ef</code> · <code>kill -TERM</code> · <code>kill -0</code> | <code>systemctl status</code> · <code>systemctl is-active</code> · <code>journalctl -u -p --since -n --no-pager</code> · <code>journalctl -u -n</code> · <code>systemctl restart</code> | <code>free -h</code> · <code>free -m</code> · <code>df -h</code> · <code>tail -n 1 -f</code> · <code>Ctrl+C</code> |
| [초급] [Lv19 · 셸 환경과 작업 경로](../dist/index.html#T19) | 실무 확장 | <code>cd -</code> · <code>pwd</code> · <code>OLDPWD</code> · <code>dirname</code> · <code>basename</code> · <code>$(...)</code> · <code>mktemp -d</code> · <code>cp</code> · <code>명령 치환</code> | <code>export</code> · <code>printenv</code> · <code>env NAME=value</code> · <code>source</code> · <code>.</code> · <code>unset</code> | <code>command -v</code> · <code>which</code> · <code>type</code> · <code>history 3</code> · <code>pwd</code> · <code>whoami</code> · <code>&amp;&amp;</code> · <code>&#124;&#124;</code> · <code>rg -n</code> |
| [중급] [Lv20 · 표·JSON·응답 처리](../dist/index.html#T20) | 실무 확장 | <code>awk -F</code> · <code>print</code> · <code>END</code> · <code>+=</code> · <code>배열</code> · <code>sort</code> | <code>tr -s</code> · <code>tr [:upper:] [:lower:]</code> · <code>paste -d,</code> · <code>paste -s</code> · <code>comm -12</code> · <code>comm -23</code> · <code>sort -u</code> | <code>curl -sS -o</code> · <code>jq -r</code> · <code>curl -IL</code> · <code>curl -sSL</code> · <code>jq -r select</code> · <code>curl -fsS</code> · <code>&#124;&#124;</code> · <code>jq -r @tsv</code> |
| [중급] [Lv21 · Vim 반복 편집과 치환](../dist/index.html#T21) | 실무 확장 | <code>Vim</code> · <code>yy</code> · <code>p</code> · <code>P</code> · <code>G</code> · <code>dd</code> | <code>Vim</code> · <code>w</code> · <code>ciw</code> · <code>vim +3</code> · <code>dw</code> · <code>:3</code> · <code>J</code> | <code>Vim</code> · <code>:s/old/new/</code> · <code>:%s/old/new/g</code> · <code>:2,3s#old#new#g</code> |
| [중급] [Lv22 · 권한 점검과 배포 사본 검증](../dist/index.html#T22) | 실무 확장 | <code>find -type f -perm 600</code> · <code>sort</code> · <code>find -perm /022</code> · <code>find -perm -002 -exec</code> · <code>chmod o-w</code> | <code>cp -pr</code> · <code>cp -a</code> · <code>stat -c %G</code> · <code>cp -pn</code> · <code>cp -p -n</code> · <code>stat -c %U:%G</code> · <code>stat -c %h</code> · <code>readlink</code> | <code>du -sh</code> · <code>sort -hr</code> · <code>head -n</code> · <code>du -shc</code> · <code>tail -n 1</code> · <code>sort -rh</code> · <code>head</code> · <code>cut -f2</code> |

## Git · 14레벨 126개

| 난이도와 레벨 | 구분 | 기술 1 | 기술 2 | 기술 3 |
| --- | --- | --- | --- | --- |
| [기초] [Lv1 · 첫 커밋 만들기](../dist/index.html#G01) | 원본 | <code>git init</code> · <code>git rev-parse</code> | <code>git status</code> · <code>git add</code> | <code>git commit -m</code> |
| [초급] [Lv2 · 작업 트리와 인덱스 구분](../dist/index.html#G02) | 원본 | <code>git diff</code> · <code>--staged</code> | <code>git restore --staged</code> | <code>git add</code> · <code>git add -p</code> |
| [초급] [Lv3 · 이력 조사와 파일 복원](../dist/index.html#G03) | 원본 | <code>git log</code> · <code>git show</code> | <code>git diff</code> · <code>HEAD</code> | <code>git restore --source</code> |
| [초급] [Lv4 · 브랜치로 작업 분리](../dist/index.html#G04) | 원본 | <code>git switch -c</code> | <code>git switch</code> · <code>git commit</code> | <code>git merge</code> |
| [중급] [Lv5 · 원격 저장소와 협업](../dist/index.html#G05) | 원본 | <code>git clone</code> · <code>git remote -v</code> | <code>git fetch</code> · <code>git diff</code> | <code>git push</code> · <code>git merge</code> |
| [중급] [Lv6 · 충돌 해결과 안전한 취소](../dist/index.html#G06) | 원본 | <code>git status</code> · <code>git show</code> | <code>git merge --abort</code> | <code>git add</code> · <code>git rm</code> · <code>git merge --continue</code> |
| [고급] [Lv7 · 개인 작업 이력 정리](../dist/index.html#G07) | 원본 | <code>git commit --amend</code> | <code>git rebase -i</code> · <code>Vim</code> | <code>git cherry-pick</code> |
| [고급] [Lv8 · 유실된 작업과 공유 이력 복구](../dist/index.html#G08) | 원본 | <code>git stash list</code> · <code>apply</code> | <code>git reflog</code> · <code>git branch</code> | <code>git revert</code> |
| [고급] [Lv9 · 회귀 원인 분석과 유지보수](../dist/index.html#G09) | 원본 | <code>git bisect</code> | <code>git worktree</code> | <code>git cherry-pick</code> · <code>check</code> |
| [고급] [Lv10 · 동시 변경과 릴리스 사고 수습](../dist/index.html#G10) | 원본 | <code>git log --left-right</code> · <code>git fetch</code> | <code>git fetch</code> · <code>git merge</code> · <code>git push</code> | <code>git stash</code> · <code>git revert</code> · <code>git tag</code> |
| [초급] [Lv11 · Git 변경 범위와 이력 조회](../dist/index.html#G11) | 옵션 확장 | <code>git status -sb</code> · <code>git status --short --branch</code> · <code>git diff --cached --name-status</code> · <code>git diff --staged</code> · <code>git diff --name-only --</code> · <code>git diff --cached --name-only</code> | <code>git add -u</code> · <code>git add --update</code> · <code>git add -A --</code> · <code>git add --all</code> · <code>git commit -am</code> · <code>git commit -a -m</code> | <code>git log --oneline -n 2 --</code> · <code>git log -2</code> · <code>git log -S -p --</code> · <code>git log --patch</code> · <code>git log --oneline --graph --decorate --all</code> |
| [초급] [Lv12 · 추적 제외와 작업 폴더 정리](../dist/index.html#G12) | 실무 확장 | <code>.gitignore</code> · <code>git status --ignored</code> · <code>!예외</code> · <code>git status -s --ignored</code> · <code>git check-ignore -v</code> · <code>--verbose</code> | <code>git ls-files</code> · <code>--cached</code> · <code>git ls-files -o --exclude-standard</code> · <code>git rm --cached</code> · <code>git status</code> | <code>git clean -n</code> · <code>--dry-run</code> · <code>git clean -nd --</code> · <code>git clean -fd --</code> · <code>git clean -ndX</code> · <code>git clean -fdX</code> |
| [중급] [Lv13 · 임시 보관·커밋 조정·동기화](../dist/index.html#G13) | 실무 확장 | <code>git stash push -m</code> · <code>git stash list</code> · <code>git stash push -u -m</code> · <code>--include-untracked</code> · <code>git stash apply --index</code> | <code>git reset --soft HEAD~1</code> · <code>git reset --mixed HEAD~1</code> · <code>git restore --source --staged --worktree</code> · <code>-SW</code> | <code>git fetch --prune</code> · <code>git fetch -p</code> · <code>git pull --ff-only</code> · <code>git branch --merged</code> · <code>git branch -d</code> |
| [중급] [Lv14 · 코드 검색과 변경 근거 추적](../dist/index.html#G14) | 실무 확장 | <code>git grep -n</code> · <code>git grep -il --</code> · <code>git grep --cached -nF</code> | <code>git blame</code> · <code>git blame -L</code> · <code>HEAD~1</code> | <code>git diff --cached --stat</code> · <code>git diff --stat</code> · <code>git diff --staged --stat</code> · <code>git log --author --grep -i --oneline</code> |

## SSH · 16레벨 144개

| 난이도와 레벨 | 구분 | 기술 1 | 기술 2 | 기술 3 |
| --- | --- | --- | --- | --- |
| [기초] [Lv1 · 로컬과 원격의 구분](../dist/index.html#S01) | 백엔드 | <code>hostname</code> · <code>ssh</code> | <code>pwd</code> · <code>ssh</code> · <code>cd</code> | <code>cat</code> · <code>ssh</code> · <code>&gt;</code> |
| [기초] [Lv2 · 접속과 연결 종료](../dist/index.html#S02) | 백엔드 | <code>ssh</code> · <code>exit</code> | <code>cd</code> · <code>pwd</code> · <code>exit</code> | <code>ssh</code> · <code>touch</code> · <code>cat</code> · <code>exit</code> |
| [초급] [Lv3 · 사용자와 SSH 포트](../dist/index.html#S03) | 백엔드 | <code>ssh -l</code> · <code>user@host</code> · <code>whoami</code> | <code>ssh -p</code> · <code>-l</code> · <code>-v</code> | <code>ssh -G</code> · <code>-p</code> · <code>-l</code> |
| [초급] [Lv4 · 공개키와 개인키](../dist/index.html#S04) | 백엔드 | <code>ssh-keygen -t -f -C</code> | <code>ssh-keygen -l -y -f</code> | <code>ssh -i</code> · <code>-v</code> |
| [초급] [Lv5 · 공개키 등록과 권한](../dist/index.html#S05) | 백엔드 | <code>ssh-copy-id -i</code> · <code>authorized_keys</code> | <code>chmod 600</code> · <code>ssh -i</code> | <code>chmod 700</code> · <code>chmod 600</code> · <code>ssh</code> |
| [초급] [Lv6 · 접속 별칭과 설정](../dist/index.html#S06) | 백엔드 | <code>~/.ssh/config</code> · <code>Host</code> · <code>HostName</code> | <code>User</code> · <code>Port</code> · <code>ssh -G</code> | <code>IdentityFile</code> · <code>ssh -F</code> |
| [초급] [Lv7 · SCP로 파일과 폴더 전송](../dist/index.html#S07) | 백엔드 | <code>scp</code> · <code>-P</code> | <code>scp -p</code> · <code>-i</code> | <code>scp -r</code> · <code>-rp</code> |
| [중급] [Lv8 · SFTP 대화형 전송](../dist/index.html#S08) | 백엔드 | <code>sftp</code> · <code>pwd</code> · <code>lpwd</code> · <code>cd</code> · <code>lcd</code> | <code>sftp</code> · <code>put</code> · <code>mkdir</code> · <code>bye</code> | <code>sftp -P</code> · <code>get</code> · <code>lcd</code> |
| [중급] [Lv9 · rsync 증분 동기화](../dist/index.html#S09) | 백엔드 | <code>rsync -av</code> · <code>--progress</code> | <code>rsync -avn</code> · <code>--dry-run</code> · <code>--delete</code> | <code>rsync --exclude</code> · <code>--ignore-existing</code> |
| [중급] [Lv10 · SSH Agent와 복수 키](../dist/index.html#S10) | 백엔드 | <code>ssh-add</code> · <code>ssh-add -l</code> | <code>ssh-add -d</code> · <code>-D</code> · <code>-L</code> | <code>ssh-add</code> · <code>ssh</code> |
| [중급] [Lv11 · 원격 명령과 결과 수집](../dist/index.html#S11) | 백엔드 | <code>ssh</code> · <code>&gt;</code> · <code>&gt;&gt;</code> | <code>ssh</code> · <code>grep</code> · <code>cut</code> · <code>sort</code> | <code>ssh</code> · <code>$?</code> · <code>&amp;&amp;</code> · <code>&#124;&#124;</code> |
| [중급] [Lv12 · 점프 서버와 경유 경로](../dist/index.html#S12) | 백엔드 | <code>ssh -J</code> · <code>ProxyJump</code> | <code>ProxyJump</code> · <code>ssh -G</code> | <code>scp -J</code> · <code>ssh -J</code> |
| [중급] [Lv13 · 로컬 포트 전달](../dist/index.html#S13) | 백엔드 | <code>ssh -fN -L</code> | <code>curl</code> · <code>ssh -L</code> | <code>ssh -L</code> · <code>curl -f</code> |
| [고급] [Lv14 · 접속 실패 원인 진단](../dist/index.html#S14) | 백엔드 | <code>ssh -v</code> · <code>-G</code> | <code>ssh -v -p</code> · <code>-l</code> | <code>ssh -v -i</code> · <code>ssh-add</code> |
| [고급] [Lv15 · 호스트 신뢰와 서버 이전](../dist/index.html#S15) | 백엔드 | <code>ssh-keygen -F</code> · <code>known_hosts</code> | <code>ssh-keygen -R</code> · <code>-F</code> · <code>grep</code> | <code>ssh-keygen -R</code> · <code>-F</code> · <code>grep</code> |
| [고급] [Lv16 · 여러 서버 배포와 복구](../dist/index.html#S16) | 백엔드 | <code>scp -p</code> · <code>ssh</code> · <code>diff</code> | <code>rsync -avn</code> · <code>--exclude</code> · <code>ssh</code> | <code>scp</code> · <code>ssh</code> · <code>rsync</code> |

## Docker · 20레벨 180개

| 난이도와 레벨 | 구분 | 기술 1 | 기술 2 | 기술 3 |
| --- | --- | --- | --- | --- |
| [기초] [Lv1 · 이미지와 컨테이너](../dist/index.html#D01) | 백엔드 | <code>docker images</code> · <code>image ls</code> · <code>-q</code> | <code>docker run</code> · <code>-d</code> · <code>--name</code> | <code>docker inspect</code> · <code>docker rm</code> · <code>docker images</code> |
| [기초] [Lv2 · 이미지 내려받기와 실행](../dist/index.html#D02) | 백엔드 | <code>docker pull</code> · <code>images</code> | <code>docker run</code> · <code>echo</code> · <code>cat</code> | <code>docker tag</code> · <code>rmi</code> |
| [기초] [Lv3 · 목록과 수명 주기](../dist/index.html#D03) | 백엔드 | <code>docker ps -a</code> · <code>-q</code> · <code>--filter</code> | <code>docker stop</code> · <code>start</code> · <code>restart</code> | <code>docker rm</code> · <code>rm -f</code> · <code>ps -aq</code> |
| [초급] [Lv4 · 실행 옵션과 대화형 셸](../dist/index.html#D04) | 백엔드 | <code>docker run -d</code> · <code>--name</code> | <code>docker run -it</code> · <code>sh</code> · <code>exit</code> | <code>docker run --rm</code> · <code>-it</code> |
| [초급] [Lv5 · 포트 매핑과 접근 범위](../dist/index.html#D05) | 백엔드 | <code>docker run -p</code> · <code>--publish</code> | <code>docker port</code> · <code>inspect</code> · <code>ps</code> | <code>curl</code> · <code>docker port</code> |
| [초급] [Lv6 · 로그와 실행 상태 조사](../dist/index.html#D06) | 백엔드 | <code>docker logs --tail</code> · <code>-n</code> | <code>docker exec -it</code> · <code>-w</code> | <code>docker inspect -f</code> · <code>--format</code> |
| [초급] [Lv7 · 환경 변수와 설정 파일](../dist/index.html#D07) | 백엔드 | <code>docker run -e</code> · <code>--env</code> | <code>docker run --env-file</code> | <code>docker exec printenv</code> · <code>inspect</code> |
| [초급] [Lv8 · 컨테이너 파일 복사](../dist/index.html#D08) | 백엔드 | <code>docker cp</code> · <code>cat</code> | <code>docker cp</code> · <code>exec cat</code> | <code>docker cp</code> · <code>restart</code> · <code>rm</code> |
| [중급] [Lv9 · 볼륨과 바인드 마운트](../dist/index.html#D09) | 백엔드 | <code>docker volume create</code> · <code>ls</code> · <code>inspect</code> · <code>rm</code> | <code>docker run -v</code> · <code>exec sh -c</code> | <code>docker run -v</code> · <code>:ro</code> · <code>curl</code> |
| [중급] [Lv10 · 네트워크와 이름 해석](../dist/index.html#D10) | 백엔드 | <code>docker network create</code> · <code>inspect</code> · <code>rm</code> | <code>--network</code> · <code>getent hosts</code> | <code>docker exec curl</code> · <code>network connect</code> |
| [중급] [Lv11 · Dockerfile 작성](../dist/index.html#D11) | 백엔드 | <code>Dockerfile</code> · <code>FROM</code> · <code>docker build -t</code> | <code>COPY</code> · <code>docker build</code> · <code>docker run</code> | <code>docker build -f</code> · <code>.dockerignore</code> |
| [중급] [Lv12 · 빌드 캐시와 태그](../dist/index.html#D12) | 백엔드 | <code>docker build</code> · <code>--no-cache</code> | <code>docker history</code> · <code>image inspect</code> | <code>docker tag</code> · <code>docker build -t</code> |
| [중급] [Lv13 · 기본 실행 명령과 작업 위치](../dist/index.html#D13) | 백엔드 | <code>WORKDIR</code> · <code>docker run -w</code> | <code>CMD</code> · <code>docker run</code> | <code>ENTRYPOINT</code> · <code>--entrypoint</code> |
| [중급] [Lv14 · Compose로 서비스 관리](../dist/index.html#D14) | 백엔드 | <code>docker compose config</code> · <code>--services</code> | <code>docker compose up -d</code> · <code>--no-deps</code> · <code>ps</code> | <code>compose stop</code> · <code>restart</code> · <code>down</code> · <code>-v</code> |
| [중급] [Lv15 · API와 DB, 캐시 연동](../dist/index.html#D15) | 백엔드 | <code>compose exec</code> · <code>getent hosts</code> · <code>printenv</code> | <code>compose.yaml</code> · <code>up -d</code> · <code>curl</code> | <code>compose down</code> · <code>up --force-recreate</code> · <code>exec</code> |
| [중급] [Lv16 · 레지스트리와 이미지 버전](../dist/index.html#D16) | 백엔드 | <code>docker tag</code> · <code>image tag</code> | <code>docker push</code> · <code>pull</code> · <code>rmi</code> | <code>docker push</code> · <code>inspect</code> · <code>run</code> |
| [고급] [Lv17 · 다단계 빌드와 산출물](../dist/index.html#D17) | 백엔드 | <code>FROM AS</code> · <code>--target</code> · <code>COPY --from</code> | <code>COPY --from=make</code> · <code>RUN cp</code> | <code>FROM alpine:3</code> · <code>COPY --from</code> · <code>docker history</code> |
| [고급] [Lv18 · 상태 검사와 서비스 준비](../dist/index.html#D18) | 백엔드 | <code>--health-cmd</code> · <code>inspect -f</code> | <code>docker inspect</code> · <code>rm</code> · <code>run --health-cmd</code> | <code>depends_on</code> · <code>service_healthy</code> · <code>healthcheck</code> |
| [고급] [Lv19 · 장애 진단과 데이터 복원](../dist/index.html#D19) | 백엔드 | <code>docker ps -a</code> · <code>logs</code> · <code>inspect</code> · <code>rm</code> | <code>volume inspect</code> · <code>run -v</code> · <code>exec cat</code> | <code>compose stop</code> · <code>up -d</code> · <code>curl</code> |
| [고급] [Lv20 · 배포 전환과 롤백](../dist/index.html#D20) | 백엔드 | <code>docker run -p</code> · <code>curl</code> · <code>inspect</code> | <code>run --name</code> · <code>docker port</code> · <code>rm</code> | <code>compose up -d</code> · <code>docker logs</code> · <code>curl</code> |

## Network · 18레벨 162개

| 난이도와 레벨 | 구분 | 기술 1 | 기술 2 | 기술 3 |
| --- | --- | --- | --- | --- |
| [기초] [Lv1 · 네트워크 인터페이스](../dist/index.html#N01) | 백엔드 | <code>ip address</code> · <code>-br</code> · <code>-4</code> · <code>-6</code> | <code>ip link show</code> · <code>dev</code> · <code>set up</code> | <code>ip -4 addr</code> · <code>lo</code> · <code>ping -c</code> |
| [기초] [Lv2 · 서브넷과 기본 경로](../dist/index.html#N02) | 백엔드 | <code>ip route show</code> · <code>default</code> | <code>ip route get</code> · <code>src</code> · <code>via</code> | <code>ping -c</code> · <code>ip route replace default via</code> |
| [초급] [Lv3 · TCP와 UDP 소켓](../dist/index.html#N03) | 백엔드 | <code>ss -ltn</code> · <code>-lun</code> · <code>-tuna</code> | <code>ss -ltnp</code> · <code>-H</code> · <code>sport</code> | <code>lsof -iTCP</code> · <code>-iUDP</code> · <code>-nP</code> · <code>-sTCP:LISTEN</code> |
| [초급] [Lv4 · DNS 레코드와 조회](../dist/index.html#N04) | 백엔드 | <code>dig A</code> · <code>AAAA</code> · <code>+short</code> | <code>dig CNAME</code> · <code>MX</code> · <code>TXT</code> · <code>+noall +answer</code> | <code>dig -x</code> · <code>nslookup</code> · <code>NXDOMAIN</code> |
| [초급] [Lv5 · 이름 해석과 로컬 재정의](../dist/index.html#N05) | 백엔드 | <code>getent hosts</code> · <code>dig +short</code> | <code>curl -4</code> · <code>-6</code> · <code>-v</code> | <code>curl --resolve</code> · <code>getent hosts</code> |
| [초급] [Lv6 · 바인딩과 연결 실패](../dist/index.html#N06) | 백엔드 | <code>curl localhost</code> · <code>127.0.0.1</code> · <code>ss</code> | <code>server.env</code> · <code>BIND</code> · <code>0.0.0.0</code> | <code>curl --connect-timeout</code> · <code>-m</code> · <code>-sS</code> |
| [초급] [Lv7 · HTTP 메시지 읽기](../dist/index.html#N07) | 백엔드 | <code>curl</code> · <code>-I</code> · <code>-i</code> | <code>curl -v</code> · <code>2&gt;</code> · <code>-sS</code> | <code>curl -I</code> · <code>grep -i</code> · <code>awk</code> |
| [중급] [Lv8 · URL과 콘텐츠 협상](../dist/index.html#N08) | 백엔드 | <code>curl -G</code> · <code>-d</code> · <code>--data-urlencode</code> | <code>curl -H</code> · <code>Accept</code> · <code>Content-Type</code> | <code>curl -H Host</code> · <code>-v</code> · <code>--resolve</code> |
| [중급] [Lv9 · REST와 JSON 변경](../dist/index.html#N09) | 백엔드 | <code>curl -d</code> · <code>-H Content-Type</code> · <code>@파일</code> | <code>curl -X PUT</code> · <code>PATCH</code> · <code>-d</code> | <code>curl -X DELETE</code> · <code>204</code> · <code>404</code> |
| [중급] [Lv10 · HTTP 상태와 종료 코드](../dist/index.html#N10) | 백엔드 | <code>curl -i</code> · <code>404</code> · <code>405</code> · <code>500</code> | <code>curl -f</code> · <code>--fail-with-body</code> · <code>-sS</code> | <code>curl -w</code> · <code>-o /dev/null</code> · <code>http_code</code> |
| [중급] [Lv11 · 이동과 다운로드](../dist/index.html#N11) | 백엔드 | <code>curl -I</code> · <code>-L</code> · <code>--max-redirs</code> | <code>curl -o</code> · <code>-D</code> · <code>-L</code> | <code>curl -w</code> · <code>url_effective</code> · <code>num_redirects</code> |
| [중급] [Lv12 · HTTPS와 인증서 신뢰](../dist/index.html#N12) | 백엔드 | <code>curl https</code> · <code>-v</code> · <code>-I</code> | <code>curl --resolve</code> · <code>https</code> · <code>Host</code> | <code>curl --cacert</code> · <code>-sS</code> · <code>-v</code> |
| [중급] [Lv13 · 인증 상태와 세션](../dist/index.html#N13) | 백엔드 | <code>curl -H Authorization</code> · <code>401</code> · <code>403</code> | <code>curl -c</code> · <code>-b</code> · <code>Set-Cookie</code> | <code>curl -X POST</code> · <code>-b</code> · <code>/logout</code> |
| [중급] [Lv14 · 브라우저 출처와 CORS](../dist/index.html#N14) | 백엔드 | <code>Origin</code> · <code>Access-Control-Allow-Origin</code> · <code>Vary</code> | <code>OPTIONS</code> · <code>Access-Control-Request-Method</code> · <code>Access-Control-Request-Headers</code> | <code>server.env</code> · <code>ORIGIN</code> · <code>OPTIONS</code> |
| [고급] [Lv15 · 캐시와 조건부 요청](../dist/index.html#N15) | 백엔드 | <code>Cache-Control</code> · <code>ETag</code> · <code>-I</code> | <code>If-None-Match</code> · <code>304</code> · <code>-i</code> | <code>curl --compressed</code> · <code>Content-Encoding</code> |
| [고급] [Lv16 · 리버스 프록시와 지연](../dist/index.html#N16) | 백엔드 | <code>curl -i</code> · <code>proxy.test</code> · <code>ss -ltnp</code> | <code>curl -m</code> · <code>-w time_total</code> · <code>504</code> | <code>TIMEOUT</code> · <code>curl --max-time</code> |
| [고급] [Lv17 · 접근 로그와 지연 분석](../dist/index.html#N17) | 백엔드 | <code>awk</code> · <code>grep</code> · <code>access.log</code> | <code>grep</code> · <code>app.log</code> · <code>요청 ID</code> | <code>sort -k</code> · <code>-n</code> · <code>awk</code> · <code>time_total</code> |
| [고급] [Lv18 · 연결 장애 종합 복구](../dist/index.html#N18) | 백엔드 | <code>dig +short</code> · <code>getent</code> · <code>ip route</code> · <code>curl</code> | <code>502</code> · <code>504</code> · <code>server.env</code> · <code>curl -i</code> | <code>curl -w</code> · <code>-I</code> · <code>-H</code> · <code>-b</code> · <code>-c</code> |

## SQL · 24레벨 216개

| 난이도와 레벨 | 구분 | 기술 1 | 기술 2 | 기술 3 |
| --- | --- | --- | --- | --- |
| [기초] [Lv1 · 테이블과 SELECT](../dist/index.html#Q01) | 백엔드 | <code>SELECT</code> · <code>FROM</code> · <code>*</code> | <code>AS</code> · <code>열 별칭</code> | <code>DISTINCT</code> · <code>복합 열</code> |
| [기초] [Lv2 · 조건으로 행 찾기](../dist/index.html#Q02) | 백엔드 | <code>WHERE</code> · <code>=</code> · <code>&gt;=</code> · <code>&lt;&gt;</code> | <code>AND</code> · <code>OR</code> · <code>괄호</code> | <code>IN</code> · <code>NOT IN</code> · <code>BETWEEN</code> |
| [기초] [Lv3 · 정렬과 페이지 조회](../dist/index.html#Q03) | 백엔드 | <code>ORDER BY</code> · <code>ASC</code> · <code>DESC</code> | <code>ORDER BY 여러 열</code> · <code>DESC</code> | <code>LIMIT</code> · <code>OFFSET</code> |
| [초급] [Lv4 · NULL과 분기 처리](../dist/index.html#Q04) | 백엔드 | <code>IS NULL</code> · <code>IS NOT NULL</code> | <code>COALESCE</code> · <code>NULLIF</code> | <code>CASE WHEN</code> · <code>ELSE</code> · <code>END</code> |
| [초급] [Lv5 · 문자열과 수치, 날짜](../dist/index.html#Q05) | 백엔드 | <code>LIKE</code> · <code>%</code> · <code>_</code> · <code>lower</code> · <code>substr</code> | <code>ROUND</code> · <code>CAST</code> · <code>실수 나눗셈</code> | <code>date</code> · <code>strftime</code> · <code>반열린 구간</code> |
| [초급] [Lv6 · 행 추가와 중복 처리](../dist/index.html#Q06) | 백엔드 | <code>INSERT INTO</code> · <code>VALUES</code> | <code>CREATE TABLE AS SELECT</code> · <code>INSERT SELECT</code> | <code>ON CONFLICT</code> · <code>DO NOTHING</code> · <code>DO UPDATE</code> · <code>excluded</code> |
| [초급] [Lv7 · 수정과 삭제 범위](../dist/index.html#Q07) | 백엔드 | <code>UPDATE</code> · <code>SET</code> · <code>WHERE</code> | <code>UPDATE</code> · <code>AND</code> · <code>서브쿼리</code> | <code>DELETE FROM</code> · <code>WHERE</code> · <code>RETURNING</code> |
| [초급] [Lv8 · 집계 함수](../dist/index.html#Q08) | 백엔드 | <code>COUNT(*)</code> · <code>COUNT(열)</code> · <code>COUNT(DISTINCT)</code> | <code>SUM</code> · <code>MIN</code> · <code>MAX</code> · <code>AVG</code> · <code>ROUND</code> | <code>FILTER</code> · <code>CASE</code> · <code>COALESCE</code> |
| [중급] [Lv9 · 그룹 집계와 HAVING](../dist/index.html#Q09) | 백엔드 | <code>GROUP BY</code> · <code>SUM</code> · <code>COUNT</code> | <code>HAVING</code> · <code>COUNT</code> · <code>SUM</code> | <code>GROUP BY</code> · <code>ORDER BY</code> · <code>LIMIT</code> |
| [중급] [Lv10 · 내부 조인과 상세 행](../dist/index.html#Q10) | 백엔드 | <code>INNER JOIN</code> · <code>ON</code> · <code>테이블 별칭</code> | <code>JOIN</code> · <code>복합키</code> · <code>단가 계산</code> | <code>JOIN</code> · <code>COUNT DISTINCT</code> · <code>GROUP BY</code> |
| [중급] [Lv11 · 외부 조인과 관계 비교](../dist/index.html#Q11) | 백엔드 | <code>LEFT JOIN</code> · <code>IS NULL</code> | <code>LEFT JOIN</code> · <code>ON 조건</code> · <code>COALESCE</code> | <code>SELF JOIN</code> · <code>CROSS JOIN</code> · <code>대칭 제거</code> |
| [중급] [Lv12 · 서브쿼리와 존재 조건](../dist/index.html#Q12) | 백엔드 | <code>SELECT</code> · <code>AVG</code> · <code>MAX</code> · <code>서브쿼리</code> | <code>EXISTS</code> · <code>NOT EXISTS</code> · <code>상관 서브쿼리</code> | <code>상관 서브쿼리</code> · <code>MAX</code> · <code>AVG</code> |
| [중급] [Lv13 · 집합 연산](../dist/index.html#Q13) | 백엔드 | <code>UNION</code> | <code>INTERSECT</code> | <code>EXCEPT</code> |
| [중급] [Lv14 · 공통 테이블 식](../dist/index.html#Q14) | 백엔드 | <code>WITH</code> · <code>AS</code> · <code>SELECT</code> | <code>WITH</code> · <code>여러 CTE</code> · <code>LEFT JOIN</code> | <code>WITH RECURSIVE</code> · <code>UNION ALL</code> · <code>종료 조건</code> |
| [고급] [Lv15 · 윈도 함수와 순위](../dist/index.html#Q15) | 백엔드 | <code>ROW_NUMBER</code> · <code>RANK</code> · <code>DENSE_RANK</code> · <code>OVER</code> | <code>PARTITION BY</code> · <code>ROW_NUMBER</code> · <code>SUM OVER</code> | <code>ROWS</code> · <code>UNBOUNDED PRECEDING</code> · <code>LAG</code> |
| [중급] [Lv16 · 테이블 설계와 변경](../dist/index.html#Q16) | 백엔드 | <code>CREATE TABLE</code> · <code>INTEGER PRIMARY KEY</code> · <code>NOT NULL</code> | <code>ALTER TABLE</code> · <code>ADD COLUMN</code> · <code>RENAME</code> | <code>CREATE VIEW</code> · <code>DROP VIEW</code> |
| [중급] [Lv17 · 제약조건과 참조 무결성](../dist/index.html#Q17) | 백엔드 | <code>NOT NULL</code> · <code>UNIQUE</code> · <code>제약 위반</code> | <code>CHECK</code> · <code>UPDATE</code> · <code>INSERT</code> | <code>REFERENCES</code> · <code>FOREIGN KEY</code> · <code>PRIMARY KEY</code> |
| [고급] [Lv18 · 인덱스와 실행 계획](../dist/index.html#Q18) | 백엔드 | <code>CREATE INDEX</code> · <code>DROP INDEX</code> · <code>PRAGMA index_info</code> | <code>EXPLAIN QUERY PLAN</code> · <code>SCAN</code> · <code>SEARCH</code> | <code>복합 키</code> · <code>왼쪽 접두사</code> · <code>USING INDEX</code> |
| [고급] [Lv19 · 조회 최적화 검증](../dist/index.html#Q19) | 백엔드 | <code>EXPLAIN QUERY PLAN</code> · <code>범위 검색</code> · <code>strftime</code> | <code>COVERING INDEX</code> · <code>SELECT 열 선택</code> | <code>LIMIT</code> · <code>OFFSET</code> · <code>키셋 페이지네이션</code> |
| [고급] [Lv20 · 트랜잭션과 원자성](../dist/index.html#Q20) | 백엔드 | <code>BEGIN</code> · <code>COMMIT</code> · <code>ROLLBACK</code> | <code>UPDATE</code> · <code>BEGIN</code> · <code>COMMIT</code> · <code>SUM</code> | <code>CHECK</code> · <code>ROLLBACK</code> · <code>재시도</code> |
| [고급] [Lv21 · 저장점과 부분 복구](../dist/index.html#Q21) | 백엔드 | <code>SAVEPOINT</code> · <code>ROLLBACK TO</code> · <code>RELEASE</code> | <code>SAVEPOINT</code> · <code>중첩</code> · <code>ROLLBACK TO</code> | <code>SAVEPOINT</code> · <code>CHECK</code> · <code>재시도</code> |
| [고급] [Lv22 · 세션과 격리 관찰](../dist/index.html#Q22) | 백엔드 | <code>.session A</code> · <code>.session B</code> · <code>BEGIN</code> | <code>BEGIN IMMEDIATE</code> · <code>database is locked</code> | <code>BEGIN</code> · <code>SELECT</code> · <code>COMMIT</code> · <code>ROLLBACK</code> |
| [고급] [Lv23 · 경합과 교착 상태 분석](../dist/index.html#Q23) | 백엔드 | <code>UPDATE WHERE</code> · <code>RETURNING</code> · <code>changes()</code> | <code>waits</code> · <code>self join</code> · <code>WITH RECURSIVE</code> | <code>재귀 CTE</code> · <code>UNION</code> · <code>ROLLBACK</code> |
| [고급] [Lv24 · 백엔드 데이터 종합 실습](../dist/index.html#Q24) | 백엔드 | <code>JOIN</code> · <code>CTE</code> · <code>SUM</code> · <code>ROW_NUMBER</code> | <code>BEGIN</code> · <code>INSERT</code> · <code>UPDATE</code> · <code>COMMIT</code> · <code>ROLLBACK</code> | <code>EXPLAIN QUERY PLAN</code> · <code>트랜잭션</code> · <code>세션 재조회</code> |

검사와 표 생성은 npm test로 재실행한다. [실행 환경과 제한](../README.md#실행-환경의-경계)에서 브라우저 실습의 범위를 확인할 수 있다.
