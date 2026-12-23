# Oracle SQL 실습 가이드

## 권장 학습 경로

Oracle Database 19c 문법을 기준으로 한 오프라인 연습장이다. 단계별 실습 번호는 이전 버전의 즐겨찾기를 위해 유지했다. Oracle을 처음 접한다면 아래 순서로 초기 단계에 새 단원을 끼워서 풀 수 있다.

| 순서 | 연습 | 확인할 결과 |
| --- | --- | --- |
| 1 | [Q01~05 조회식](../dist/index.html#Q01), [Q25~27 함수와 결산일](../dist/index.html#Q25) | 회원·상품 표의 열, NULL, 날짜 경계, 금액 반올림 |
| 2 | [Q06~07 변경](../dist/index.html#Q06), [Q28~29 바인드와 채번](../dist/index.html#Q28) | 변경 대상과 커밋, 재실행한 MERGE의 결과 |
| 3 | [Q08~15 집계·관계·분석](../dist/index.html#Q08), [Q30 계층과 보고서](../dist/index.html#Q30) | 누락·중복, 순위와 동률, 목록의 정렬, 계층 방향 |
| 4 | [Q16~19 제약과 계획](../dist/index.html#Q16), [Q31~33 PL/SQL과 DDL](../dist/index.html#Q31) | 자료형과 예외, 실행 계획 표시, 암시적 커밋 |
| 5 | [Q20~24 트랜잭션과 복구](../dist/index.html#Q20), [Q34 읽기와 경합](../dist/index.html#Q34) | 세션별 잔액과 커밋 시점, 잠긴 행의 제외, 재시도 |
| 6 | [Q35~40 금융 업무](../dist/index.html#Q35) | 분개 균형, 외부 명세와 원장 대사, 마감, 오류와 취소 이력 보존 |

## 첫 실습

[Q28-1b](../dist/index.html#Q28-1b)에서 아래 다섯 줄을 한 줄씩 실행한다. 두 번의 조회에서 회원 번호가 달라진다. 실습용 명령인 `.session B`로 바꾸면 A에서 선언한 변수를 공유하지 않는다.

```sql
VARIABLE v NUMBER
EXEC :v := 1
SELECT id,amount FROM orders WHERE user_id=:v ORDER BY id
EXEC :v := 2
SELECT id,amount FROM orders WHERE user_id=:v ORDER BY id
```

[Q31-2](../dist/index.html#Q31-2)에서는 다음 블록을 통째로 입력한다. 이 실습기는 DBMS_OUTPUT을 자동 표시한다. 블록 안의 문장 끝에는 세미콜론을 사용한다.

```sql
DECLARE
  v accounts.balance%TYPE;
BEGIN
  SELECT balance INTO v FROM accounts WHERE id=1;
  DBMS_OUTPUT.PUT_LINE(v);
END;
```

## 채점과 한계

- 모든 SQL 과제에서 제출한 명령을 초기 표본으로 실행한다. 첫 검사 통과 후 행과 잔액을 바꾼 두 번째 표본에 똑같이 실행해 하드코딩을 검출한다. 정렬, 별칭, 요구 구문, 표와 인덱스, 변경 범위와 세션을 대조한다. 절차형 문제에서는 오류와 복구 순서도 검사한다. 제한된 두 표본에 대한 판정이므로 모든 입력에 대한 동치 증명은 아니다.
- 두 세션과 잠금은 단일 사용자 교육 모형이다. 첫 DML로 작업이 시작되고 다른 세션에는 확정된 행이 보인다. READ ONLY는 시작 시점 사본을 쓴다. NOWAIT와 SKIP LOCKED를 구별하고 일반 충돌도 대기 시간을 생략한다. 실제 세션 예약, 대기 시간, 교착 감지와 옵티마이저 통계는 Oracle 서버에서 따로 확인해야 한다.
- 저장과 관계 연산은 sql.js의 인메모리 SQLite를 사용한다. 구문 변환기와 별도 세션·PL/SQL 처리기가 교육 범위의 Oracle 동작을 제공한다. 임의 SQL, 복잡한 중첩 구문, 패키지·프로시저, 관리자 권한, 실제 실행 계획과 비용, 전체 데이터 사전, NLS와 시간대 설정은 지원 범위 밖이다. EXPLAIN PLAN 결과는 내부 접근 경로를 교육용 이름으로 표시한다. SQL*Plus 변수는 이 실습기에서만 유지하며 실제 드라이버와 통신하지 않는다.
- 실습 기준일은 2025-03-31이다. 금액은 작은 정수와 소수 표본으로 한정한다. NUMBER(p,s)의 자리 제한과 반올림을 연습할 수 있으나 내부 숫자는 Oracle 고정밀 십진 연산과 차이가 있다. 환율·이자·원장 반영용 계산기로 사용할 수 없다. 원장과 수신 자료는 전부 가상이며 운영 회계 규정이나 은행별 전표 규칙을 재현하지 않는다.
- [독립 검사](oracle.json)는 정상·거절 예시와 원장 대조 결과를 별도로 확인한다. [SQL 예제 교차 검사](sql-examples.json)는 360개 풀이에서 의도한 오류 27개의 위치와 코드를 확인하고, 35개 결과와 Q40 전 과제의 종료 후 계좌·분개를 별도 기대값과 대조한다. [브라우저 단계 검사](checkpoint-Q.json)는 360개 과제의 실행·재생 결과를 담는다. 실제 Oracle 서버의 적합성 검사는 수행하지 않았다.

## 대조한 Oracle Database 19c 문서

- 조회와 표현식은 [SELECT](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/SELECT.html), [NULL](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/Nulls.html), [형식 모델](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/Format-Models.html), [계층 조회](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/Hierarchical-Queries.html), [분석 함수](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/Analytic-Functions.html), [LISTAGG](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/LISTAGG.html)를 참조했다.
- 변경과 동시성은 [MERGE](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/MERGE.html), [시퀀스](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/CREATE-SEQUENCE.html), [커밋](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/COMMIT.html), [저장점](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/SAVEPOINT.html), [트랜잭션 설정](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/SET-TRANSACTION.html), [동시성과 일관성](https://docs.oracle.com/en/database/oracle/oracle-database/19/cncpt/data-concurrency-and-consistency.html)을 참조했다.
- 개발자 도구는 [VARIABLE](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqpug/VARIABLE.html), [SELECT INTO](https://docs.oracle.com/en/database/oracle/oracle-database/19/lnpls/SELECT-INTO-statement.html), [커서 속성](https://docs.oracle.com/en/database/oracle/oracle-database/19/lnpls/implicit-cursor-attribute.html), [예외 처리](https://docs.oracle.com/en/database/oracle/oracle-database/19/lnpls/plsql-error-handling.html), [RETURNING INTO](https://docs.oracle.com/en/database/oracle/oracle-database/19/lnpls/RETURNING-INTO-clause.html), [DBMS_XPLAN](https://docs.oracle.com/en/database/oracle/oracle-database/19/arpls/DBMS_XPLAN.html)을 참조했다.
