import { course } from './track.js'
import { grader, sqlStart } from './sql.js'

const cmds = (v) => [v].flat(Infinity)
function row(skill, flags, concept, variants, { transaction = false, finance = false } = {}) {
  return [
    skill,
    flags,
    concept,
    variants.map(([message, query, wrong, syntax]) => {
      let [title, goal] = message.split('|')
      const solution = cmds(query)
      const bad = wrong ? cmds(wrong) : solution.slice(0, -1)
      if (
        !transaction &&
        solution.some((v) => /^(INSERT|UPDATE|DELETE|MERGE)\b/i.test(v)) &&
        !solution.includes('COMMIT')
      ) {
        solution.push('COMMIT')
        if (bad.some((v) => /^(INSERT|UPDATE|DELETE|MERGE)\b/i.test(v))) bad.push('COMMIT')
        goal += ' 마지막에 COMMIT을 실행하세요.'
      }
      const options = {
        ordered: solution.some((v) => /\bORDER\s+BY\b/i.test(v)),
        alias: goal.includes('별칭'),
        steps: transaction,
        syntax,
        finance,
      }
      const note = solution.some((x) => /^EXPLAIN/i.test(x))
        ? '계획 생성 뒤 DBMS_XPLAN.DISPLAY로 표시하세요. 표시 결과는 실습 모형입니다.'
        : solution.some((x) => x.startsWith('.session'))
          ? '세션 전환은 별도 줄에 .session A 또는 .session B로 입력하세요.'
          : solution.some((x) => /^BEGIN|DECLARE/i.test(x))
            ? 'PL/SQL 블록은 END;까지 한 번에 입력하세요.'
            : ''
      return [
        title,
        goal,
        solution,
        bad,
        grader(solution, options),
        { finance, note },
        '조건과 결과를 대조하세요. 사용할 구문은 ' + flags + '입니다.',
        title + ' 과제를 해결했습니다. ' + concept,
      ]
    }),
  ]
}
const R = (skill, flags, concept, ...variants) => row(skill, flags, concept, variants)
const X = (skill, flags, concept, ...variants) =>
  row(skill, flags, concept, variants, { transaction: true })
const F = (skill, flags, concept, ...variants) => row(skill, flags, concept, variants, { finance: true })
const FX = (skill, flags, concept, ...variants) =>
  row(skill, flags, concept, variants, { finance: true, transaction: true })
const sel = 'SELECT * FROM users',
  names = 'SELECT name FROM users',
  cities = 'SELECT city FROM users',
  orders = 'SELECT * FROM orders',
  amount = 'SELECT amount FROM orders',
  products = 'SELECT * FROM products'
const byID = ' ORDER BY id',
  paid = " WHERE status='paid'",
  available = ' WHERE stock>0'
const add = "INSERT INTO users(id,name,active) VALUES(20,'Han',1)",
  multi =
    "INSERT ALL INTO users(id,name,active) VALUES(20,'Han',1) INTO users(id,name,active) VALUES(21,'Rin',0) SELECT 1 FROM dual",
  mergeStock = (name = 'Pen', id = 20, qty = 3, match = true) =>
    'MERGE INTO products p USING (SELECT ' +
    id +
    " id, '" +
    name +
    "' name, " +
    (id === 20 ? 15 : 50) +
    ' price, ' +
    qty +
    ' stock FROM dual) s ON (p.name=s.name) ' +
    (match ? 'WHEN MATCHED THEN UPDATE SET p.stock=p.stock+s.stock ' : '') +
    'WHEN NOT MATCHED THEN INSERT (id,name,price,stock) VALUES(s.id,s.name,s.price,s.stock)',
  plus = 'UPDATE products SET stock=stock+5',
  cancel = "UPDATE orders SET status='cancelled'",
  drop = 'DELETE FROM items WHERE order_id=103'
const counts = 'SELECT user_id,count(*) FROM orders',
  group = ' GROUP BY user_id',
  sum = 'SELECT user_id,sum(amount) FROM orders',
  join = ' FROM users u JOIN orders o ON u.id=o.user_id',
  left = join.replace('JOIN', 'LEFT JOIN'),
  lines = ' FROM items i JOIN products p ON p.id=i.product_id',
  detail = lines + ' JOIN orders o ON i.order_id=o.id'
const notes = 'CREATE TABLE notes(id NUMBER PRIMARY KEY, body VARCHAR2(60) NOT NULL)',
  work = notes.replace('notes(', 'drafts('),
  tags = 'CREATE TABLE tags(id NUMBER PRIMARY KEY, label VARCHAR2(60) NOT NULL UNIQUE)',
  labels =
    'CREATE TABLE labels(user_id NUMBER REFERENCES users(id), tag VARCHAR2(60), PRIMARY KEY(user_id,tag))'
const plan = (q) => ['EXPLAIN PLAN FOR ' + q, 'SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY)']
const byUser = 'SELECT * FROM orders WHERE user_id=1',
  idx = 'CREATE INDEX ix_user ON orders(user_id)',
  composite = 'CREATE INDEX ix_pair ON orders(user_id,status)',
  byPair = byUser + " AND status='paid'",
  byDate = "SELECT * FROM orders WHERE ordered_at>=DATE '2025-02-01' AND ordered_at<DATE '2025-03-01'",
  dateIdx = 'CREATE INDEX ix_day ON orders(ordered_at)'
const payView = "CREATE VIEW payments AS SELECT id,user_id,amount FROM orders WHERE status='paid'"
const payIndex = 'CREATE INDEX ix_pay ON orders(user_id,status,amount)'
const commit = 'COMMIT',
  rollback = 'ROLLBACK',
  a = '.session A',
  b = '.session B'
const amount1 = 'SELECT balance FROM accounts WHERE id=1',
  balances = 'SELECT id,balance FROM accounts ORDER BY id'
const credit = (id, n) =>
  'UPDATE accounts SET balance=balance' + (n > 0 ? '+' : '') + n + ' WHERE id=' + id
const debit = credit(1, -50),
  deposit = credit(2, 50),
  transfer = [debit, deposit, commit]
const save = 'SAVEPOINT review',
  undo = 'ROLLBACK TO review'
const reduce = 'UPDATE products SET stock=stock-1 WHERE id=2 AND stock>=1'
const take = reduce.replace('stock-1', 'stock-5').replace('stock>=1', 'stock>=5')
const lock1 = amount1 + ' FOR UPDATE NOWAIT',
  lock2 = lock1.replace('id=1', 'id=2')
const newOrder = "INSERT INTO orders VALUES(200,1,40,'paid',DATE '2025-04-02')",
  newItem = 'INSERT INTO items VALUES(200,2,1)',
  badItem = 'INSERT INTO items VALUES(200,99,1)'
const affected = (q) => 'BEGIN ' + q + '; DBMS_OUTPUT.PUT_LINE(SQL%ROWCOUNT); END;'
const graph =
  'SELECT DISTINCT CONNECT_BY_ROOT waiter AS src,holder AS dst FROM waits CONNECT BY NOCYCLE PRIOR holder=waiter'
const cycles = 'SELECT src FROM (' + graph + ') WHERE src=dst ORDER BY src',
  breakCycle = "DELETE FROM waits WHERE waiter='D' AND holder='E'"
// Each row names an observable deliverable, a working example and a counterexample.
const select = (expr, from = 'dual') => 'SELECT ' + expr + ' FROM ' + from
const fromUsers = (expr) => select('id,' + expr, 'users ORDER BY id')
const orderExpr = (expr) => select('id,' + expr, 'orders ORDER BY id')
const createSeq = 'CREATE SEQUENCE ticket_seq START WITH 100 INCREMENT BY 5 NOCACHE'
const next = select('ticket_seq.NEXTVAL'),
  curr = select('ticket_seq.CURRVAL')
const dict = (table, fields = 'column_name') =>
  select(fields, "user_tab_columns WHERE table_name='" + table + "' ORDER BY column_id")
const bound = ['VARIABLE v NUMBER', 'EXEC :v := 1']
const seek = 'SELECT id,amount FROM orders WHERE user_id=:v ORDER BY id'
const newNote = "INSERT INTO notes VALUES(ticket_seq.NEXTVAL,'draft')"
const importStock = mergeStock('Pen').replace('p.stock+s.stock', 's.stock')
const conditional = (expr, yes, no) =>
  'IF ' +
  expr +
  " THEN DBMS_OUTPUT.PUT_LINE('" +
  yes +
  "'); ELSE DBMS_OUTPUT.PUT_LINE('" +
  no +
  "'); END IF;"
const block = (stmt, decl = '', handler = '') =>
  (decl ? 'DECLARE ' + decl + '; ' : '') +
  'BEGIN ' +
  stmt +
  ' ' +
  (handler ? 'EXCEPTION ' + handler + ' ' : '') +
  'END;'
const out = (expr) => 'DBMS_OUTPUT.PUT_LINE(' + expr + ');'
const lookup = (col, table, filter, tail = out('v'), handler = '') =>
  block(
    'SELECT ' + col + ' INTO v FROM ' + table + ' WHERE ' + filter + '; ' + tail,
    'v ' + table + '.' + col + '%TYPE',
    handler,
  )
const message = (name, s) => 'WHEN ' + name + ' THEN ' + out("'" + s + "'")
const showChanged = (q) => block(q + '; ' + out('SQL%ROWCOUNT'))
const byPart = 'SELECT id,balance FROM accounts ORDER BY id FOR UPDATE SKIP LOCKED'
const only = 'SET TRANSACTION READ ONLY'
const sumBalance = select('SUM(balance)', 'accounts')
const delta = "SUM(CASE WHEN side='D' THEN amount ELSE -amount END)"
const ledgerByTx = ' FROM ledger GROUP BY tx'
const imbalance = 'SELECT tx,' + delta + ledgerByTx + ' HAVING ' + delta + '<>0 ORDER BY tx'
const debits = " FROM ledger WHERE side='D'"
const compareRefs = " FROM ledger l JOIN incoming i ON l.ref=i.ref WHERE l.side='D' AND i.batch_id=1"
const posting = (id, leg, acct, side, n, ref = 'R' + id) =>
  'INSERT INTO ledger VALUES(' +
  [id, leg, acct, "'" + side + "'", n, "DATE '2025-03-31'", "'" + ref + "'"].join(',') +
  ')'
const postD = posting(5, 1, 1, 'D', 50),
  postC = posting(5, 2, 2, 'C', 50),
  postBad = posting(5, 2, 99, 'C', 50)
const confirm5 = 'SELECT tx,' + delta + ' FROM ledger WHERE tx=5 GROUP BY tx'
const remit = [debit, deposit, postD, postC]
const levels = [
  [
    '기초',
    '테이블과 SELECT',
    '상태판의 테이블 이름과 열을 읽는다',
    [
      R(
        '열 선택',
        'SELECT · FROM · *',
        '별표는 모든 열을, 쉼표로 나열한 열은 지정한 순서의 값만 반환합니다.',
        ['전체 회원|users의 모든 열과 행을 조회하세요.', sel, names],
        ['필요한 열|users의 이름과 도시만 이 순서로 조회하세요.', 'SELECT name,city FROM users', sel],
        [
          '응답 열 순서|products에서 가격, 이름, 재고 순으로 전 상품을 조회하세요.',
          'SELECT price,name,stock FROM products',
          'SELECT name,price,stock FROM products',
        ],
      ),
      R(
        '열 이름',
        'AS · 열 별칭',
        '별칭은 조회 결과의 열 이름을 바꿉니다. 원본 열 이름은 그대로입니다.',
        [
          '이름 별칭|users의 name만 member라는 별칭으로 조회하세요.',
          'SELECT name AS member FROM users',
          names,
        ],
        [
          '금액 별칭|orders의 id는 order_no, amount는 total이라는 별칭을 붙여 그 순서로 조회하세요.',
          'SELECT id AS order_no,amount AS total FROM orders',
          'SELECT id,amount AS total FROM orders',
        ],
        [
          '재고 가치|products의 name과 가격 곱하기 재고를 조회하고 계산 열에는 value라는 별칭을 붙이세요.',
          'SELECT name,price*stock AS value FROM products',
          'SELECT name,price AS value FROM products',
        ],
      ),
      R(
        '중복 제거',
        'DISTINCT · 복합 열',
        'DISTINCT는 선택한 열 전체의 조합에서 중복을 제거합니다. NULL도 결과에 남을 수 있습니다.',
        [
          '도시 목록|users의 city를 중복 없이 조회하세요. NULL도 한 번 남기세요.',
          'SELECT DISTINCT city FROM users',
          cities,
        ],
        [
          '주문 회원|orders의 user_id만 중복 없이 조회하세요.',
          'SELECT DISTINCT user_id FROM orders',
          'SELECT user_id FROM orders',
        ],
        [
          '상태 조합|orders의 user_id와 status 조합을 중복 없이 조회하세요.',
          'SELECT DISTINCT user_id,status FROM orders',
          'SELECT user_id,status FROM orders',
        ],
      ),
    ],
  ],
  [
    '기초',
    '조건으로 행 찾기',
    '문자와 숫자 조건을 구분한다',
    [
      R(
        '비교 연산',
        'WHERE · = · >= · <>',
        '문자열은 작은따옴표로 감쌉니다. 경계값을 포함할지 확인하세요.',
        ['활성 회원|active가 1인 회원의 이름만 조회하세요.', names + ' WHERE active=1', names],
        [
          '경계 포함|amount가 120 이상인 주문의 모든 열을 조회하세요.',
          orders + ' WHERE amount>=120',
          orders + ' WHERE amount>120',
        ],
        [
          '취소 제외|취소 상태 cancelled를 제외한 주문의 id와 금액만 조회하세요.',
          "SELECT id,amount FROM orders WHERE status<>'cancelled'",
          "SELECT id,amount FROM orders WHERE status='paid'",
        ],
      ),
      R(
        '여러 조건',
        'AND · OR · 괄호',
        'AND를 OR보다 먼저 평가합니다. 공통 조건을 적용할 그룹을 괄호로 묶으세요.',
        [
          '서울의 활성 회원|Seoul에 살고 active가 1인 회원 이름만 조회하세요.',
          names + " WHERE city='Seoul' AND active=1",
          names + " WHERE city='Seoul'",
        ],
        [
          '두 상태|paid 또는 pending 주문의 금액만 중복을 유지해 조회하세요.',
          amount + " WHERE status='paid' OR status='pending'",
          amount + paid,
        ],
        [
          '한정된 지역|Seoul 또는 Busan에 사는 회원 중 active가 1인 회원의 모든 열을 조회하세요.',
          sel + " WHERE (city='Seoul' OR city='Busan') AND active=1",
          sel + " WHERE city='Seoul' OR city='Busan' AND active=1",
        ],
      ),
      R(
        '집합과 범위',
        'IN · NOT IN · BETWEEN',
        'BETWEEN은 두 경계를 모두 포함하고 IN은 적어 둔 값 중 하나와 일치하는지 검사합니다.',
        [
          '지역 선택|IN으로 Busan, Jeju 회원의 이름을 조회하세요.',
          names + " WHERE city IN ('Busan','Jeju')",
          names + " WHERE city='Busan'",
          /\bIN\b/i,
        ],
        [
          '가격 범위|BETWEEN으로 가격이 30부터 70까지인 상품의 모든 열을 조회하세요.',
          products + ' WHERE price BETWEEN 30 AND 70',
          products + ' WHERE price>30 AND price<70',
          /\bBETWEEN\b/i,
        ],
        [
          '대상 회원 제외|1번과 2번 회원을 제외한 주문 중 금액이 30부터 60까지인 주문의 id만 조회하세요.',
          'SELECT id FROM orders WHERE user_id NOT IN(1,2) AND amount BETWEEN 30 AND 60',
          'SELECT id FROM orders WHERE amount BETWEEN 30 AND 60',
        ],
      ),
    ],
  ],
  [
    '기초',
    '정렬과 페이지 조회',
    '원하는 순서와 경계값을 지정한다',
    [
      R(
        '기본 정렬',
        'ORDER BY · ASC · DESC',
        'ORDER BY를 생략하면 결과 순서는 보장되지 않습니다. DESC는 큰 값부터 정렬합니다.',
        [
          '이름 순서|회원 이름만 오름차순으로 조회하세요.',
          names + ' ORDER BY name',
          names + ' ORDER BY name DESC',
        ],
        [
          '가격 역순|상품 전체를 가격이 높은 순으로 조회하세요.',
          products + ' ORDER BY price DESC',
          products + ' ORDER BY price',
        ],
        [
          '결제일 역순|paid 주문만 모든 열을 최근 주문일 순으로 조회하세요.',
          orders + paid + ' ORDER BY ordered_at DESC',
          orders + ' ORDER BY ordered_at DESC',
        ],
      ),
      R(
        '동률 해소',
        'ORDER BY 여러 열 · DESC',
        '앞선 정렬값이 같으면 다음 정렬 기준으로 순서를 정합니다. 고유한 열을 마지막에 두면 페이지 경계가 안정적입니다.',
        [
          '큰 금액 먼저|주문 전체를 금액 내림차순, 같은 금액은 id 내림차순으로 조회하세요.',
          orders + ' ORDER BY amount DESC,id DESC',
          orders + ' ORDER BY amount DESC,id',
        ],
        [
          '회원별 순서|주문의 user_id, id, amount를 회원 번호 오름차순, 회원별 금액 내림차순, 동률은 id 오름차순으로 조회하세요.',
          'SELECT user_id,id,amount FROM orders ORDER BY user_id,amount DESC,id',
          'SELECT user_id,id,amount FROM orders ORDER BY user_id,id',
        ],
        [
          '도시별 목록|도시가 있는 회원의 city와 name을 도시 오름차순, 같은 도시는 이름 내림차순으로 조회하세요.',
          'SELECT city,name FROM users WHERE city IS NOT NULL ORDER BY city,name DESC',
          'SELECT city,name FROM users ORDER BY city,name DESC',
        ],
      ),
      R(
        '제한과 건너뛰기',
        'FETCH FIRST · OFFSET · ROWS ONLY',
        'OFFSET은 앞에서 건너뛸 행 수입니다. 정렬한 뒤 FETCH NEXT로 표시할 개수를 정합니다.',
        [
          '첫 두 명|회원 전체 열을 id 오름차순으로 처음 두 명만 조회하세요.',
          sel + byID + ' FETCH FIRST 2 ROWS ONLY',
          sel + byID + ' FETCH FIRST 3 ROWS ONLY',
        ],
        [
          '두 번째 페이지|회원 전체 열을 id 오름차순, 페이지 크기 2로 두 번째 페이지만 조회하세요.',
          sel + byID + ' OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY',
          sel + byID + ' OFFSET 1 ROWS FETCH NEXT 2 ROWS ONLY',
        ],
        [
          '최신 결제 다음 목록|paid 주문을 최신순으로 정렬해 맨 앞 한 건을 건너뛰고 다음 두 건의 id와 금액을 조회하세요.',
          "SELECT id,amount FROM orders WHERE status='paid' ORDER BY ordered_at DESC OFFSET 1 ROWS FETCH NEXT 2 ROWS ONLY",
          'SELECT id,amount FROM orders ORDER BY ordered_at DESC OFFSET 1 ROWS FETCH NEXT 2 ROWS ONLY',
        ],
      ),
    ],
  ],
  [
    '초급',
    'NULL과 분기 처리',
    '비어 있는 값과 문자 값을 구분한다',
    [
      R(
        '값의 부재',
        'IS NULL · IS NOT NULL',
        'NULL은 등호로 비교하지 않습니다. IS NULL과 IS NOT NULL로 입력 여부를 구분하세요.',
        [
          '연락처 누락|이메일이 없는 회원의 이름만 조회하세요.',
          names + ' WHERE email IS NULL',
          names + ' WHERE email=NULL',
        ],
        [
          '연락 가능|이메일이 있는 회원의 id와 이메일만 조회하세요.',
          'SELECT id,email FROM users WHERE email IS NOT NULL',
          'SELECT id,email FROM users',
        ],
        [
          '보완 필요|이메일 또는 도시가 누락된 회원 중 활성 회원 이름만 조회하세요.',
          names + ' WHERE active=1 AND (email IS NULL OR city IS NULL)',
          names + ' WHERE active=1 AND city IS NULL',
        ],
      ),
      R(
        '대체 값',
        'COALESCE · NULLIF',
        'COALESCE는 처음 만나는 NULL이 아닌 값을 반환합니다. NULLIF는 두 값이 같으면 NULL을 반환합니다.',
        [
          '도시 기본값|회원 이름과 도시를 조회하되 도시 누락은 Unknown으로 표시하세요.',
          "SELECT name,coalesce(city,'Unknown') FROM users",
          'SELECT name,city FROM users',
        ],
        [
          '0을 빈 값으로|상품 이름과 재고를 조회하되 NULLIF로 재고 0을 NULL로 표시하세요.',
          'SELECT name,nullif(stock,0) FROM products',
          'SELECT name,stock FROM products',
          /\bNULLIF\b/i,
        ],
        [
          '대체 순서|회원 id와 이메일을 조회하세요. 이메일이 없으면 도시, 둘 다 없으면 이름을 사용하세요.',
          'SELECT id,coalesce(email,city,name) FROM users',
          'SELECT id,coalesce(email,city) FROM users',
        ],
      ),
      R(
        '조건 표현식',
        'CASE WHEN · ELSE · END',
        'CASE는 위에서부터 처음 만족한 분기를 선택합니다. 특별한 경우를 먼저 검사하세요.',
        [
          '활성 구분|회원 이름과 active가 1이면 Y, 나머지는 N인 값을 CASE로 조회하세요.',
          "SELECT name,CASE WHEN active=1 THEN 'Y' ELSE 'N' END FROM users",
          'SELECT name,active FROM users',
          /\bCASE\b/i,
        ],
        [
          '주문 구간|주문 id와 금액 100 이상이면 high, 나머지는 low를 조회하세요.',
          "SELECT id,CASE WHEN amount>=100 THEN 'high' ELSE 'low' END FROM orders",
          "SELECT id,CASE WHEN amount>=120 AND amount<150 THEN 'high' ELSE 'low' END FROM orders",
        ],
        [
          '보충 우선순위|상품 이름과 재고 구분을 조회하세요. 0은 empty, 1~5는 low, 그 외는 ok입니다.',
          "SELECT name,CASE WHEN stock=0 THEN 'empty' WHEN stock<=5 THEN 'low' ELSE 'ok' END FROM products",
          "SELECT name,CASE WHEN stock<=5 THEN 'low' ELSE 'ok' END FROM products",
        ],
      ),
    ],
  ],
  [
    '초급',
    '문자열과 수치, 날짜',
    '계산식과 조건을 조합한다',
    [
      R(
        '문자열 검색',
        'LIKE · % · _ · lower · substr',
        '%는 길이가 자유로운 문자열, _는 정확히 한 글자입니다. lower와 substr로 필요한 부분을 골라낼 수 있습니다.',
        [
          '접두사 검색|이름이 J로 시작하는 회원 이름만 조회하세요.',
          names + " WHERE name LIKE 'J%'",
          names + " WHERE name LIKE '%n'",
        ],
        [
          '길이와 끝 글자|세 글자이고 n으로 끝나는 회원 이름만 조회하세요.',
          names + " WHERE name LIKE '__n'",
          names + " WHERE name LIKE '%n' AND name NOT LIKE 'I%'",
        ],
        [
          '코드 생성|상품 id와 이름 앞 두 글자를 소문자로 바꾼 값을 조회하세요.',
          'SELECT id,lower(substr(name,1,2)) FROM products',
          'SELECT id,lower(name) FROM products',
        ],
      ),
      R(
        '수치 계산',
        'ROUND · TRUNC · NUMBER',
        'Oracle에서 NUMBER의 나눗셈은 소수부를 유지합니다. ROUND로 반올림하고 TRUNC로 자릅니다.',
        [
          '할인 가격|상품 이름과 가격을 10% 할인한 값을 조회하세요.',
          'SELECT name,price*0.9 FROM products',
          'SELECT name,price*0.1 FROM products',
        ],
        [
          '삼등분|주문 id와 금액을 3으로 나눈 결과를 소수 둘째 자리까지 반올림해 조회하세요.',
          'SELECT id,round(amount/3.0,2) FROM orders',
          'SELECT id,trunc(amount/3,2) FROM orders',
        ],
        [
          '구성 비율|재고가 있는 상품의 이름과 가격을 재고로 나눈 값을 소수 첫째 자리까지 반올림해 조회하세요.',
          'SELECT name,round(price/stock,1) FROM products' + available,
          'SELECT name,round(price/stock,1) FROM products',
        ],
      ),
      R(
        '기간 처리',
        'DATE 리터럴 · TO_CHAR · 반열린 구간',
        '시작일 이상, 다음 기간 시작일 미만으로 한 달을 표현합니다. Oracle의 DATE는 시각을 포함합니다. DATE 리터럴로 경계를 정하고 TO_CHAR로 월을 표시합니다.',
        [
          '월 단위 조회|2025년 2월 주문의 id만 조회하세요.',
          "SELECT id FROM orders WHERE ordered_at>=DATE '2025-02-01' AND ordered_at<DATE '2025-03-01'",
          "SELECT id FROM orders WHERE ordered_at>DATE '2025-02-01' AND ordered_at<DATE '2025-03-01'",
        ],
        [
          '배송 예정일|주문 id와 주문일 이틀 뒤의 날짜를 YYYY-MM-DD로 조회하세요.',
          "SELECT id,TO_CHAR(ordered_at+2,'YYYY-MM-DD') FROM orders",
          'SELECT id,ordered_at FROM orders',
        ],
        [
          '결제 월 목록|paid 주문이 있는 월만 YYYY-MM 형식으로 중복 없이 오름차순 조회하세요.',
          "SELECT DISTINCT TO_CHAR(ordered_at,'YYYY-MM') FROM orders WHERE status='paid' ORDER BY 1",
          "SELECT TO_CHAR(ordered_at,'YYYY-MM') FROM orders ORDER BY 1",
        ],
      ),
    ],
  ],

  [
    '초급',
    '행 추가와 중복 처리',
    '기본키와 열별 값의 순서를 맞춘다',
    [
      R(
        '데이터 추가',
        'INSERT INTO · INSERT ALL · RETURNING INTO',
        '대상 열을 명시하면 생략한 열에는 기본값이나 NULL이 들어갑니다. 여러 건은 INSERT ALL과 행을 하나 공급하는 SELECT를 조합합니다.',
        [
          '회원 등록|id 20, 이름 Han, active 1인 회원만 추가하세요. 나머지 열은 NULL입니다.',
          add,
          add.replace('1)', '0)'),
        ],
        [
          '두 회원 등록|id 20 Han 활성과 21 Rin 비활성 두 회원을 추가하세요. 나머지 열은 NULL입니다.',
          multi,
          add,
        ],
        [
          '등록 결과 반환|id 20 Han 활성 회원을 등록하며 RETURNING INTO로 id와 이름을 변수에 받아 각각 PRINT로 출력하세요. 나머지는 NULL입니다.',
          [
            'VARIABLE v_id NUMBER',
            'VARIABLE v_name VARCHAR2(60)',
            add + ' RETURNING id,name INTO :v_id,:v_name',
            'PRINT v_id',
            'PRINT v_name',
          ],
          add,
          /\bRETURNING\b/i,
        ],
      ),
      R(
        '조회 결과 저장',
        'CREATE TABLE AS SELECT · INSERT SELECT',
        '조회한 열 순서대로 새 테이블에 저장할 수 있습니다. 원본을 유지하고 복사 범위를 제한하세요.',
        [
          '활성 회원 사본|활성 회원의 id와 name만 담은 active_users 테이블을 만드세요.',
          'CREATE TABLE active_users AS SELECT id,name FROM users WHERE active=1',
          'CREATE TABLE active_users AS SELECT id,name FROM users',
        ],
        [
          '재고 보충 사본|stock이 5 이하인 상품의 id, name, stock만 restock 테이블에 저장하세요.',
          'CREATE TABLE restock AS SELECT id,name,stock FROM products WHERE stock<=5',
          'CREATE TABLE restock AS SELECT * FROM products WHERE stock<=5',
        ],
        [
          '두 번 나눠 등록|id와 name을 가진 roster 테이블을 활성 회원으로 만들고 비활성 회원도 INSERT SELECT로 추가하세요.',
          [
            'CREATE TABLE roster AS SELECT id,name FROM users WHERE active=1',
            'INSERT INTO roster SELECT id,name FROM users WHERE active=0',
          ],
          null,
          /\bINSERT\b.*\bSELECT\b/is,
        ],
      ),
      R(
        '병합과 중복 처리',
        'MERGE INTO · USING · WHEN MATCHED · WHEN NOT MATCHED',
        '이름을 대조해 기존 행의 재고를 조정하거나 새 행을 삽입합니다. USING의 입력은 DUAL로 구성할 수 있습니다.',
        [
          '중복 건너뛰기|상품 (20, Pen, 15, 3)을 이름으로 MERGE하고 일치하면 무시하세요. 전체 상품을 id 순으로 조회하세요.',
          [mergeStock('Pen', 20, 3, false), products + byID],
          products + byID,
          /\bMERGE\b/i,
        ],
        [
          '중복 재고 합산|상품 (20, Pen, 15, 3)을 이름으로 MERGE하세요. 기존 상품이면 재고만 더하고 없으면 추가하세요.',
          mergeStock(),
          mergeStock().replace('p.stock+s.stock', 's.stock'),
          /\bMERGE\b/i,
        ],
        [
          '신규와 기존 처리|이름 기준 MERGE로 (20, Pen, 15, 3), (21, Box, 50, 2)를 반영하세요. 기존 상품은 재고만 더하세요.',
          [mergeStock(), mergeStock('Box', 21, 2)],
          mergeStock(),
          /\bMERGE\b/i,
        ],
      ),
    ],
  ],
  [
    '초급',
    '수정과 삭제 범위',
    '대상을 한정하고 연관 데이터를 보호한다',
    [
      R(
        '일괄 수정',
        'UPDATE · SET · WHERE',
        '수정 전 WHERE와 같은 조건으로 대상을 조회하고 기존 값에 증감을 적용하세요.',
        ['단일 재고 증가|2번 상품의 재고만 5개 늘리세요.', plus + ' WHERE id=2', plus],
        [
          '품절 보충|재고가 0인 상품만 재고를 5개 늘리세요.',
          plus + ' WHERE stock=0',
          plus + ' WHERE stock<=5',
        ],
        [
          '조건부 보충|재고가 1~5이고 가격이 30 이상인 상품의 재고만 5개 늘리고 해당 id와 새 stock을 각각 RETURNING INTO로 받아 PRINT로 출력하세요.',
          [
            'VARIABLE product_no NUMBER',
            'VARIABLE new_stock NUMBER',
            plus +
              ' WHERE stock BETWEEN 1 AND 5 AND price>=30 RETURNING id,stock INTO :product_no,:new_stock',
            'PRINT product_no',
            'PRINT new_stock',
          ],
          plus + ' WHERE stock<=5',
          /\bRETURNING\b/i,
        ],
      ),
      R(
        '상태 전환',
        'UPDATE · AND · 서브쿼리',
        '상태 전환은 이전 상태를 조건에 넣어 예상하지 않은 대상을 바꾸지 않도록 합니다.',
        [
          '보류 주문 취소|pending 상태 전체를 cancelled로 바꾸세요.',
          cancel + " WHERE status='pending'",
          cancel,
        ],
        [
          '기간 한정|2025년 3월 1일 이전의 pending 주문만 cancelled로 바꾸세요.',
          cancel + " WHERE status='pending' AND ordered_at<DATE '2025-03-01'",
          cancel + " WHERE status='pending'",
        ],
        [
          '회원 상태 반영|비활성 회원의 pending 주문만 cancelled로 바꾸세요.',
          cancel + " WHERE status='pending' AND user_id IN(SELECT id FROM users WHERE active=0)",
          cancel + ' WHERE user_id IN(SELECT id FROM users WHERE active=0)',
        ],
      ),
      R(
        '참조를 지키는 삭제',
        'DELETE FROM · WHERE · RETURNING',
        '외래키로 연결된 자료는 참조하는 행을 먼저 처리합니다. 삭제 대상을 잘못 잡으면 연결된 주문이 손상됩니다.',
        [
          '단일 상세 제거|103번 주문의 상세 행만 items에서 삭제하세요. 주문은 유지하세요.',
          drop,
          'DELETE FROM items',
        ],
        [
          '삭제한 항목 반환|101번 주문 상세 중 2번 상품만 삭제하고 RETURNING INTO로 product_id와 qty를 받아 각각 PRINT로 출력하세요.',
          [
            'VARIABLE prod NUMBER',
            'VARIABLE units NUMBER',
            'DELETE FROM items WHERE order_id=101 AND product_id=2 RETURNING product_id,qty INTO :prod,:units',
            'PRINT prod',
            'PRINT units',
          ],
          'DELETE FROM items WHERE order_id=101',
          /\bRETURNING\b/i,
        ],
        [
          '취소 주문 정리|cancelled 주문의 상세와 주문을 모두 정리하세요. 다른 자료는 유지하세요.',
          [
            "DELETE FROM items WHERE order_id IN(SELECT id FROM orders WHERE status='cancelled')",
            "DELETE FROM orders WHERE status='cancelled'",
          ],
          "DELETE FROM orders WHERE status='cancelled'",
        ],
      ),
    ],
  ],
  [
    '초급',
    '집계 함수',
    '행 개수와 값이 있는 열의 개수를 구별한다',
    [
      R(
        '개수 세기',
        'COUNT(*) · COUNT(열) · COUNT(DISTINCT)',
        'COUNT(*)는 모든 행, COUNT(열)은 NULL을 제외한 행, DISTINCT와 조합하면 서로 다른 값의 수를 셉니다.',
        [
          '전체 회원 수|회원 행 수 하나만 구하세요.',
          'SELECT count(*) FROM users',
          'SELECT count(email) FROM users',
        ],
        [
          '이메일 수|전체 회원 수와 이메일이 있는 회원 수를 이 순서로 한 행에 조회하세요.',
          'SELECT count(*),count(email) FROM users',
          'SELECT count(*),count(city) FROM users',
        ],
        [
          '고객 수|paid 주문 건수와 결제한 서로 다른 회원 수를 한 행에 조회하세요.',
          'SELECT count(*),count(DISTINCT user_id) FROM orders' + paid,
          'SELECT count(*),count(user_id) FROM orders' + paid,
        ],
      ),
      R(
        '기초 통계',
        'SUM · MIN · MAX · AVG · ROUND',
        '여러 집계 함수를 한 문장에서 쓰면 조건을 통과한 같은 행 집합을 요약할 수 있습니다.',
        [
          '주문 합계|모든 주문의 금액 합계만 구하세요.',
          'SELECT sum(amount) FROM orders',
          'SELECT sum(amount) FROM orders' + paid,
        ],
        [
          '결제 통계|paid 주문의 최소 금액, 최대 금액, 평균 금액을 순서대로 조회하세요. 평균은 소수 첫째 자리까지 반올림하세요.',
          'SELECT min(amount),max(amount),round(avg(amount),1) FROM orders' + paid,
          'SELECT min(amount),max(amount),avg(amount) FROM orders',
        ],
        [
          '재고 평가|전체 재고 수량 합계와 전체 재고 가치 합계를 순서대로 구하세요. 가치는 수량 곱하기 가격입니다.',
          'SELECT sum(stock),sum(stock*price) FROM products',
          'SELECT sum(stock),sum(price) FROM products',
        ],
      ),
      R(
        '조건 집계',
        'COUNT · CASE · COALESCE',
        '집계 안에 CASE를 쓰면 한 행에 서로 다른 조건의 통계를 낼 수 있습니다. 빈 집합의 합은 NULL이 됩니다.',
        [
          '두 상태 집계|CASE로 paid 건수와 pending 건수를 한 행에 조회하세요.',
          "SELECT COUNT(CASE WHEN status='paid' THEN 1 END),COUNT(CASE WHEN status='pending' THEN 1 END) FROM orders",
          'SELECT count(*),count(*) FROM orders',
          /\bCASE\b/i,
        ],
        [
          '금액 분리|조건 집계로 paid 금액 합과 나머지 금액 합을 한 행에 조회하세요.',
          "SELECT sum(CASE WHEN status='paid' THEN amount ELSE 0 END),sum(CASE WHEN status<>'paid' THEN amount ELSE 0 END) FROM orders",
          'SELECT sum(amount),sum(amount) FROM orders',
        ],
        [
          '빈 집합 보완|상태가 refunded인 주문 수와 금액 합을 구하세요. 금액 합이 NULL이면 0으로 표시하세요.',
          "SELECT count(*),coalesce(sum(amount),0) FROM orders WHERE status='refunded'",
          "SELECT count(*),sum(amount) FROM orders WHERE status='refunded'",
        ],
      ),
    ],
  ],
  [
    '중급',
    '그룹 집계와 HAVING',
    '집계 전 필터와 집계 후 필터를 구분한다',
    [
      R(
        '그룹 기준',
        'GROUP BY · SUM · COUNT',
        'GROUP BY는 같은 키를 가진 행을 묶습니다. 그룹마다 키와 집계값을 함께 표시하세요.',
        [
          '회원별 건수|주문이 있는 회원별 user_id와 주문 수를 구하세요.',
          counts + group,
          'SELECT count(*) FROM orders',
        ],
        [
          '결제액 합계|paid 주문이 있는 회원별 user_id와 paid 금액 합을 구하세요.',
          sum + paid + group,
          sum + group,
        ],
        [
          '두 열 그룹|회원과 상태별 user_id, status, 건수, 금액 합을 조회하세요.',
          'SELECT user_id,status,count(*),sum(amount) FROM orders GROUP BY user_id,status',
          'SELECT user_id,status,count(*),sum(amount) FROM orders GROUP BY user_id',
        ],
      ),
      R(
        '집계 후 필터',
        'HAVING · COUNT · SUM',
        'WHERE는 그룹을 만들기 전에 행을 거르고 HAVING은 집계 뒤에 그룹을 선별합니다.',
        [
          '반복 주문|HAVING으로 주문이 3건 이상인 user_id와 건수를 표시하세요.',
          counts + group + ' HAVING count(*)>=3',
          counts + group,
          /\bHAVING\b/i,
        ],
        [
          '우수 고객|paid 금액 합이 150 이상인 회원의 user_id와 그 합을 조회하세요.',
          sum + paid + group + ' HAVING sum(amount)>=150',
          sum + paid + group + ' HAVING sum(amount)>150',
        ],
        [
          '다중 조건|paid가 2건 이상이고 paid 합계가 200 이상인 user_id, 결제 건수, 합계만 조회하세요.',
          "SELECT user_id,count(*),sum(amount) FROM orders WHERE status='paid' GROUP BY user_id HAVING count(*)>=2 AND sum(amount)>=200",
          'SELECT user_id,count(*),sum(amount) FROM orders GROUP BY user_id HAVING count(*)>=2',
        ],
      ),
      R(
        '요약 리포트',
        'GROUP BY · ORDER BY · FETCH FIRST',
        '보고서의 단위와 순서를 정한 뒤 상위 결과의 개수를 제한하세요. 동률일 때 추가 기준을 둡니다.',
        [
          '상태별 건수|상태와 건수를 건수 내림차순, 동률은 상태 오름차순으로 조회하세요.',
          'SELECT status,count(*) FROM orders GROUP BY status ORDER BY 2 DESC,1',
          'SELECT status,count(*) FROM orders GROUP BY status ORDER BY 1',
        ],
        [
          '도시별 활성 수|도시가 있는 회원만 대상으로 도시와 활성 회원 수를 도시 오름차순으로 구하세요.',
          'SELECT city,sum(active) FROM users WHERE city IS NOT NULL GROUP BY city ORDER BY city',
          'SELECT city,count(*) FROM users GROUP BY city ORDER BY city',
        ],
        [
          '상위 두 고객|paid 기준으로 user_id와 금액 합을 합계 내림차순, 동률은 user_id 오름차순으로 상위 두 명만 조회하세요.',
          sum + paid + group + ' ORDER BY 2 DESC,1 FETCH FIRST 2 ROWS ONLY',
          sum + group + ' ORDER BY 2 DESC,1 FETCH FIRST 2 ROWS ONLY',
        ],
      ),
    ],
  ],
  [
    '중급',
    '내부 조인과 상세 행',
    '키의 연결과 결과 행 수를 이해한다',
    [
      R(
        '키 연결',
        'INNER JOIN · ON · 테이블 별칭',
        'orders.user_id가 users.id를 참조합니다. 두 테이블에 같은 열 이름이 있으면 출처를 붙이세요.',
        [
          '주문자 확인|JOIN으로 주문 id와 회원 이름을 조회하세요.',
          'SELECT o.id,u.name' + join,
          'SELECT o.id,u.name FROM users u JOIN orders o ON o.id=u.id',
          /\bJOIN\b/i,
        ],
        [
          '서울 주문|Seoul 회원 주문의 id, 회원 이름, 주문 금액을 조회하세요.',
          'SELECT o.id,u.name,o.amount' + join + " WHERE u.city='Seoul'",
          'SELECT o.id,u.name,o.amount' + join,
        ],
        [
          '활성 회원 결제|활성 회원의 paid 주문만 회원 이름, 주문 id, 금액을 최근 주문일 순으로 조회하세요.',
          'SELECT u.name,o.id,o.amount' +
            join +
            " WHERE u.active=1 AND o.status='paid' ORDER BY o.ordered_at DESC",
          'SELECT u.name,o.id,o.amount' + join + " WHERE o.status='paid' ORDER BY o.ordered_at DESC",
        ],
      ),
      R(
        '상세 항목 조인',
        'JOIN · 복합키 · 단가 계산',
        '한 주문에는 상세가 여러 행일 수 있습니다. 상품 가격에 개수를 곱한 뒤 주문 단위로 다시 합칩니다.',
        [
          '상세 목록|전체 상세의 order_id, 상품명, qty를 조회하세요.',
          'SELECT i.order_id,p.name,i.qty' + lines,
          'SELECT i.order_id,p.name,i.qty FROM items i JOIN products p ON i.order_id=p.id',
        ],
        [
          '행별 금액|101번 주문의 상품명과 각 행의 수량 곱하기 단가를 조회하세요.',
          'SELECT p.name,i.qty*p.price' + lines + ' WHERE i.order_id=101',
          'SELECT p.name,p.price' + lines + ' WHERE i.order_id=101',
        ],
        [
          '상품별 판매|paid 주문에 판매된 상품별 이름, 판매 수량 합, 판매 금액 합을 조회하세요.',
          'SELECT p.name,sum(i.qty),sum(i.qty*p.price)' +
            detail +
            " WHERE o.status='paid' GROUP BY p.id,p.name",
          'SELECT p.name,sum(i.qty),sum(i.qty*p.price)' + lines + ' GROUP BY p.id',
        ],
      ),
      R(
        '중복 집계 방지',
        'JOIN · COUNT DISTINCT · GROUP BY',
        '일대다 조인에서 주문 금액은 상세 수만큼 반복됩니다. 건수를 셀 때와 매출을 합할 때의 집계 단위를 구분하세요.',
        [
          '결제 주문 수|주문 상세에 연결된 paid 주문 수를 JOIN으로 중복 없이 구하세요.',
          "SELECT count(DISTINCT o.id) FROM orders o JOIN items i ON i.order_id=o.id WHERE o.status='paid'",
          "SELECT count(*) FROM orders o JOIN items i ON i.order_id=o.id WHERE o.status='paid'",
          /\bJOIN\b/i,
        ],
        [
          '주문별 합계 대조|주문 id, 기록된 주문 금액, 상세로 다시 계산한 금액 합을 주문별로 조회하세요.',
          'SELECT o.id,o.amount,sum(i.qty*p.price)' + detail + ' GROUP BY o.id,o.amount',
          'SELECT o.id,sum(o.amount),sum(i.qty*p.price)' + detail + ' GROUP BY o.id',
        ],
        [
          '회원별 실매출|상세의 수량과 상품 가격으로 계산한 paid 매출을 회원 이름과 합계로 조회하세요. 매출 있는 회원만 포함하세요.',
          'SELECT u.name,sum(i.qty*p.price)' +
            detail +
            " JOIN users u ON u.id=o.user_id WHERE o.status='paid' GROUP BY u.id,u.name",
          'SELECT u.name,sum(o.amount)' +
            detail +
            " JOIN users u ON u.id=o.user_id WHERE o.status='paid' GROUP BY u.id,u.name",
        ],
      ),
    ],
  ],

  [
    '중급',
    '외부 조인과 관계 비교',
    '일치하는 행이 없는 경우까지 처리한다',
    [
      R(
        '왼쪽 행 보존',
        'LEFT JOIN · IS NULL',
        '왼쪽 테이블의 행은 연결된 오른쪽 행이 없어도 유지됩니다. 이때 오른쪽 열은 NULL입니다.',
        [
          '전체 회원 주문|주문이 없는 회원도 포함해 회원 이름과 주문 id를 LEFT JOIN으로 조회하세요.',
          'SELECT u.name,o.id' + left,
          'SELECT u.name,o.id' + join,
          /\bLEFT\b/i,
        ],
        [
          '미주문자|LEFT JOIN으로 주문이 없는 회원 이름만 구하세요.',
          'SELECT u.name' + left + ' WHERE o.id IS NULL',
          'SELECT u.name' + join + ' WHERE o.id IS NULL',
          /\bLEFT\b/i,
        ],
        [
          '결제 없는 회원|paid 주문이 한 번도 없는 회원의 id와 이름만 구하세요.',
          'SELECT u.id,u.name' + left + " AND o.status='paid' WHERE o.id IS NULL",
          'SELECT u.id,u.name' + left + " WHERE o.status<>'paid'",
        ],
      ),
      R(
        '집계 기준 보존',
        'LEFT JOIN · ON 조건 · COALESCE',
        '일치하지 않은 행을 살리려면 오른쪽 필터를 ON에 넣으세요. COUNT(*)는 NULL로 채워진 행까지 셉니다.',
        [
          '0건도 포함|모든 회원의 id와 실제 주문 수를 구하세요.',
          'SELECT u.id,count(o.id)' + left + ' GROUP BY u.id',
          'SELECT u.id,count(*)' + left + ' GROUP BY u.id',
        ],
        [
          '결제 없는 회원도 표시|모든 회원의 이름과 paid 주문 금액 합을 조회하세요. 결제 내역이 없으면 0으로 표시하세요.',
          'SELECT u.name,coalesce(sum(o.amount),0)' + left + " AND o.status='paid' GROUP BY u.id,u.name",
          'SELECT u.name,coalesce(sum(o.amount),0)' +
            left +
            " WHERE o.status='paid' GROUP BY u.id,u.name",
        ],
        [
          '보류 현황|모든 회원의 id, pending 건수, pending 금액 합을 id 순으로 조회하세요. 없으면 둘 다 0입니다.',
          'SELECT u.id,count(o.id),coalesce(sum(o.amount),0)' +
            left +
            " AND o.status='pending' GROUP BY u.id ORDER BY u.id",
          'SELECT u.id,count(*),sum(o.amount)' +
            left +
            " AND o.status='pending' GROUP BY u.id ORDER BY u.id",
        ],
      ),
      R(
        '자기 조인',
        'SELF JOIN · CROSS JOIN · 대칭 제거',
        '같은 표를 두 이름으로 참조합니다. 한쪽 id가 더 작은 쌍만 선택하면 자기 자신과 반대 방향 중복을 뺄 수 있습니다.',
        [
          '같은 도시 쌍|도시가 같은 회원의 두 이름을 작은 id부터 한 쌍씩 조회하세요. 같은 사람과 역순 중복은 제외하세요.',
          'SELECT a.name,b.name FROM users a JOIN users b ON a.city=b.city AND a.id<b.id',
          'SELECT a.name,b.name FROM users a JOIN users b ON a.city=b.city AND a.id<>b.id',
        ],
        [
          '가격 조합|모든 서로 다른 상품 쌍을 작은 id부터 한 번씩 구성해 두 이름과 가격 합을 구하세요.',
          'SELECT a.name,b.name,a.price+b.price FROM products a CROSS JOIN products b WHERE a.id<b.id',
          'SELECT a.name,b.name,a.price+b.price FROM products a CROSS JOIN products b',
        ],
        [
          '동일 결제액 찾기|같은 회원의 서로 다른 paid 주문 중 금액이 같은 쌍의 두 주문 id를 작은 id부터 한 번씩 조회하세요.',
          "SELECT a.id,b.id FROM orders a JOIN orders b ON a.user_id=b.user_id AND a.amount=b.amount AND a.id<b.id WHERE a.status='paid' AND b.status='paid'",
          'SELECT a.id,b.id FROM orders a JOIN orders b ON a.amount=b.amount AND a.id<b.id',
        ],
      ),
    ],
  ],
  [
    '중급',
    '서브쿼리와 존재 조건',
    '외부 행과 내부 조회의 범위를 확인한다',
    [
      R(
        '단일 값 서브쿼리',
        'SELECT · AVG · MAX · 서브쿼리',
        '집계 결과를 괄호 안에 넣어 하나의 비교값으로 사용합니다. 비교할 행과 집계에 포함되는 행의 범위를 구별하세요.',
        [
          '평균 초과|전체 주문 평균보다 큰 주문의 id를 조회하세요.',
          'SELECT id FROM orders WHERE amount>(SELECT avg(amount) FROM orders)',
          'SELECT id FROM orders WHERE amount>=120 AND amount<150',
        ],
        [
          '최고가 상품|가장 비싼 상품의 이름과 가격을 모두 조회하세요.',
          'SELECT name,price FROM products WHERE price=(SELECT max(price) FROM products)',
          'SELECT name,price FROM products WHERE price=(SELECT max(price) FROM products WHERE stock>0)',
        ],
        [
          '조건별 평균|전체 paid 주문의 평균 금액을 넘는 paid 주문의 id와 금액을 조회하세요.',
          "SELECT id,amount FROM orders WHERE status='paid' AND amount>(SELECT avg(amount) FROM orders WHERE status='paid')",
          "SELECT id,amount FROM orders WHERE status='paid' AND amount>(SELECT avg(amount) FROM orders)",
        ],
      ),
      R(
        '존재 여부',
        'EXISTS · NOT EXISTS · 상관 서브쿼리',
        'EXISTS는 내부 행이 하나라도 있는지 확인합니다. 외부의 현재 회원과 내부 주문을 연결하세요.',
        [
          '구매 이력|EXISTS로 주문이 있는 회원 이름을 한 번씩 조회하세요.',
          'SELECT name FROM users u WHERE EXISTS(SELECT 1 FROM orders o WHERE o.user_id=u.id)',
          names,
          /\bEXISTS\b/i,
        ],
        [
          '결제 미경험|NOT EXISTS로 paid 이력이 없는 회원의 이름만 구하세요.',
          "SELECT name FROM users u WHERE NOT EXISTS(SELECT 1 FROM orders o WHERE o.user_id=u.id AND o.status='paid')",
          "SELECT name FROM users u WHERE EXISTS(SELECT 1 FROM orders o WHERE o.user_id=u.id AND o.status<>'paid')",
          /\bNOT\s+EXISTS\b/i,
        ],
        [
          '결제 중 보류|paid 이력과 pending 이력이 모두 있는 회원의 id와 이름만 조회하세요.',
          "SELECT id,name FROM users u WHERE EXISTS(SELECT 1 FROM orders o WHERE o.user_id=u.id AND status='paid') AND EXISTS(SELECT 1 FROM orders o WHERE o.user_id=u.id AND status='pending')",
          "SELECT id,name FROM users WHERE id IN(SELECT user_id FROM orders WHERE status IN ('paid','pending'))",
        ],
      ),
      R(
        '그룹 내부 비교',
        '상관 서브쿼리 · MAX · AVG',
        '외부의 user_id를 내부 조건에 사용하면 전체가 아닌 회원별 기준값이 생깁니다.',
        [
          '회원별 최대 주문|회원별 최대 금액인 주문의 id만 동률 포함 조회하세요.',
          'SELECT id FROM orders a WHERE amount=(SELECT max(amount) FROM orders b WHERE b.user_id=a.user_id)',
          'SELECT id FROM orders WHERE amount=(SELECT max(amount) FROM orders)',
        ],
        [
          '개인 평균 초과|각 회원 자신의 평균 금액보다 큰 주문 id를 조회하세요.',
          'SELECT id FROM orders a WHERE amount>(SELECT avg(amount) FROM orders b WHERE b.user_id=a.user_id)',
          'SELECT id FROM orders WHERE amount>(SELECT avg(amount) FROM orders)',
        ],
        [
          '마지막 결제|회원별 가장 최근 paid 주문의 user_id와 주문 id를 조회하세요.',
          "SELECT user_id,id FROM orders a WHERE status='paid' AND ordered_at=(SELECT max(ordered_at) FROM orders b WHERE b.user_id=a.user_id AND status='paid')",
          'SELECT user_id,id FROM orders a WHERE ordered_at=(SELECT max(ordered_at) FROM orders b WHERE b.user_id=a.user_id)',
        ],
      ),
    ],
  ],
  [
    '중급',
    '집합 연산',
    '중복 행과 집합 소속을 구분한다',
    [
      ...[
        [
          '합집합',
          'UNION',
          'UNION은 두 결과의 중복을 제거합니다.',
          'paid',
          'pending',
          'UNION',
          'UNION ALL',
          '또는',
        ],
        [
          '교집합',
          'INTERSECT',
          'INTERSECT는 양쪽에 모두 존재하는 값을 남깁니다.',
          'paid',
          'pending',
          'INTERSECT',
          'UNION',
          '그리고',
        ],
        [
          '차집합',
          'MINUS',
          'MINUS는 앞쪽 결과에서 뒤쪽에 존재하는 값을 뺍니다. 방향에 유의하세요.',
          'paid',
          'pending',
          'MINUS',
          'INTERSECT',
          '에서 제외할 상태',
        ],
      ].map(([label, op, tip, a, b, good, bad, word], i) => {
        const users = (k, field = 'user_id') =>
          'SELECT ' + field + " FROM orders WHERE status='" + k + "'"
        const combine = (x, y, goal) => [x + ' ' + good + ' ' + y, x + ' ' + bad + ' ' + y, goal]
        const u = combine(users(a), users(b), '회원 상태')
        const x = combine('SELECT id FROM users WHERE active=1', users('pending'), '활성 대조')
        const y = combine(
          "SELECT user_id FROM orders WHERE ordered_at<DATE '2025-02-01'",
          "SELECT user_id FROM orders WHERE ordered_at>=DATE '2025-02-01'",
          '기간 비교',
        )
        const variant = (c, msg) => [
          label +
            ' · ' +
            c[2] +
            '|' +
            op +
            ' 연산으로 ' +
            msg +
            '에 해당하는 회원 번호만 중복 없이 조회하세요.',
          c[0],
          c[1],
          new RegExp('\\b' + op + '\\b', 'i'),
        ]
        return R(
          label,
          op,
          tip,
          variant(
            u,
            i === 2
              ? 'paid 주문자 중 pending 주문 이력이 없는 사람'
              : a + ' ' + word + ' ' + b + ' 주문자',
          ),
          variant(
            x,
            [
              '활성 회원 또는 pending 주문자',
              '활성 회원이면서 pending 주문자',
              '활성 회원 중 pending 주문자가 아닌 사람',
            ][i],
          ),
          variant(
            y,
            [
              '2025년 2월 1일 전 또는 그날 이후 주문자',
              '2025년 2월 1일 전과 그날 이후에 모두 주문한 사람',
              '2025년 2월 1일 전에 주문했지만 그날 이후 주문하지 않은 사람',
            ][i],
          ),
        )
      }),
    ],
  ],
  [
    '중급',
    '공통 테이블 식',
    '단계별 조회를 이름으로 연결한다',
    [
      R(
        'CTE 작성',
        'WITH · AS · SELECT',
        'WITH 절의 이름은 한 SQL 문장 안에서만 유효합니다. 중간 집계의 단위와 바깥 조건을 구분하세요.',
        [
          '결제 추출|WITH를 사용해 paid 주문만 뽑은 뒤 id와 금액을 조회하세요.',
          "WITH p AS(SELECT * FROM orders WHERE status='paid') SELECT id,amount FROM p",
          'SELECT id,amount FROM orders',
          /^WITH\b/i,
        ],
        [
          '집계 후 선별|CTE로 회원별 전체 주문 합을 구한 뒤 합이 200 이상인 user_id와 합계를 조회하세요.',
          'WITH x AS(SELECT user_id,sum(amount) v FROM orders GROUP BY user_id) SELECT * FROM x WHERE v>=200',
          sum + group,
          /^WITH\b/i,
        ],
        [
          '집계 재사용|CTE로 회원별 전체 주문 합을 구하고 주문자별 합계의 평균보다 큰 user_id와 합계를 조회하세요.',
          'WITH x AS(SELECT user_id,sum(amount) v FROM orders GROUP BY user_id) SELECT * FROM x WHERE v>(SELECT avg(v) FROM x)',
          sum + group,
          /^WITH\b/i,
        ],
      ),
      R(
        '여러 단계 연결',
        'WITH · 여러 CTE · LEFT JOIN',
        '한 WITH 안에서 쉼표로 단계를 연결합니다. 이미 집계된 결과를 다시 결합하면 중복 계산을 줄일 수 있습니다.',
        [
          '주문 요약|두 CTE로 paid 주문을 골라 회원별로 집계하고 user_id와 결제 수를 조회하세요.',
          "WITH p AS(SELECT * FROM orders WHERE status='paid'), c AS(SELECT user_id,count(*) FROM p GROUP BY user_id) SELECT * FROM c",
          counts + group,
          /\)\s*,\s*\w+\s+AS/i,
        ],
        [
          '차액 확인|CTE로 회원별 paid 합에서 cancelled 합을 뺀 값을 user_id와 함께 구하세요. 주문 있는 회원만 포함하고 누락된 합은 0입니다.',
          "WITH x AS(SELECT user_id,sum(CASE status WHEN 'paid' THEN amount WHEN 'cancelled' THEN -amount ELSE 0 END) FROM orders GROUP BY user_id) SELECT * FROM x",
          sum + paid + group,
          /^WITH\b/i,
        ],
        [
          '활성 고객 보고|CTE를 써서 모든 활성 회원 이름과 paid 합계를 조회하세요. 합계가 없으면 0입니다.',
          "WITH x AS(SELECT user_id,sum(amount) v FROM orders WHERE status='paid' GROUP BY user_id) SELECT u.name,coalesce(v,0) FROM users u LEFT JOIN x ON u.id=x.user_id WHERE u.active=1",
          'SELECT u.name,sum(o.amount)' + join + " WHERE o.status='paid' GROUP BY u.id",
          /^WITH\b/i,
        ],
      ),
      R(
        '재귀 CTE',
        'WITH · UNION ALL · 종료 조건',
        '초기 행과 다음 행을 만드는 규칙을 UNION ALL로 연결하고 재귀가 끝나는 조건을 지정하세요.',
        [
          '수열 생성|재귀 CTE로 1부터 5까지 정수를 한 열에 오름차순으로 생성하세요.',
          'WITH s(n) AS(SELECT 1 FROM dual UNION ALL SELECT n+1 FROM s WHERE n<5) SELECT n FROM s ORDER BY n',
          'SELECT id FROM users',
          /WITH\s+\w+\s*\(/i,
        ],
        [
          '기간 생성|재귀 CTE로 2025-02-01부터 2025-02-04까지 날짜를 한 열에 오름차순으로 생성하세요.',
          "WITH d(x) AS(SELECT DATE '2025-02-01' FROM dual UNION ALL SELECT x+1 FROM d WHERE x<DATE '2025-02-04') SELECT x FROM d ORDER BY x",
          "SELECT ordered_at FROM orders WHERE TO_CHAR(ordered_at,'YYYY-MM')='2025-02'",
          /WITH\s+\w+\s*\(/i,
        ],
        [
          '빈 날짜 채우기|재귀 CTE로 2025-02-01부터 2025-02-04까지 날짜와 일별 주문 건수를 오름차순으로 구하세요. 미발생일도 0건으로 포함하세요.',
          "WITH d(x) AS(SELECT DATE '2025-02-01' FROM dual UNION ALL SELECT x+1 FROM d WHERE x<DATE '2025-02-04') SELECT x,count(o.id) FROM d LEFT JOIN orders o ON x=o.ordered_at GROUP BY x ORDER BY x",
          'SELECT ordered_at,count(*) FROM orders GROUP BY ordered_at',
          /WITH\s+\w+\s*\(/i,
        ],
      ),
    ],
  ],
  [
    '고급',
    '윈도 함수와 순위',
    '행을 유지한 채 그룹 통계를 계산한다',
    [
      R(
        '순위 함수',
        'ROW_NUMBER · RANK · DENSE_RANK · OVER',
        'ROW_NUMBER는 고유한 순번을 부여합니다. RANK는 동률 다음을 건너뛰고 DENSE_RANK는 연속된 순위를 부여합니다.',
        ...['고유 순번', '공동 순위', '연속 순위'].map((t, i) => {
          const fn = ['row_number', 'rank', 'dense_rank'][i]
          const rank = (f) =>
            'SELECT id,' +
            f +
            '() OVER(ORDER BY amount DESC' +
            (i ? '' : ',id') +
            ') FROM orders ORDER BY id'
          return [
            t +
              '|전체 주문을 금액 내림차순' +
              (i ? '' : ', 동률은 id 오름차순') +
              '으로 ' +
              fn +
              '을 적용해 id와 순위를 출력하세요. 최종 표는 id 오름차순입니다.',
            rank(fn),
            i ? rank(i === 1 ? 'dense_rank' : 'rank') : 'SELECT id,id FROM orders',
            new RegExp(fn + '\\s*\\(', 'i'),
          ]
        }),
      ),
      R(
        '그룹별 분석',
        'PARTITION BY · ROW_NUMBER · SUM OVER',
        'PARTITION BY가 바뀔 때마다 계산 범위가 달라집니다. 순위를 조건에 쓰려면 먼저 서브쿼리에서 계산하세요.',
        [
          '회원별 순번|주문 id와 회원별 주문일 오름차순 순번을 ROW_NUMBER로 조회하세요. 최종 표는 id 순입니다.',
          'SELECT id,row_number() OVER(PARTITION BY user_id ORDER BY ordered_at) FROM orders ORDER BY id',
          'SELECT id,row_number() OVER(ORDER BY ordered_at) FROM orders ORDER BY id',
          /PARTITION\s+BY/i,
        ],
        [
          '회원 총액 표시|각 주문의 id, 금액과 그 회원의 전체 주문 금액 합을 윈도 함수로 붙이세요.',
          'SELECT id,amount,sum(amount) OVER(PARTITION BY user_id) FROM orders',
          'SELECT id,amount,sum(amount) OVER() FROM orders',
          /\bOVER\b/i,
        ],
        [
          '상위 두 건|회원별 금액 내림차순, 동률은 id 오름차순으로 최대 두 주문의 user_id와 id를 ROW_NUMBER로 조회하세요. 최종 표는 user_id와 순번 오름차순입니다.',
          'WITH r AS(SELECT user_id,id,row_number() OVER(PARTITION BY user_id ORDER BY amount DESC,id) n FROM orders) SELECT user_id,id FROM r WHERE n<=2 ORDER BY user_id,n',
          'SELECT user_id,id FROM orders ORDER BY amount DESC FETCH FIRST 2 ROWS ONLY',
          /ROW_NUMBER/i,
        ],
      ),
      R(
        '누적과 이전 값',
        'ROWS · UNBOUNDED PRECEDING · LAG',
        '시간 순서의 윈도에서 누적 합계를 구하거나 LAG로 앞 행을 참조합니다. 각 그룹의 첫 행에는 이전 값이 없습니다.',
        [
          '누적 주문|id 오름차순으로 주문 id와 현재까지 누적 금액을 윈도 함수로 조회하세요.',
          'SELECT id,sum(amount) OVER(ORDER BY id ROWS UNBOUNDED PRECEDING) FROM orders ORDER BY id',
          'SELECT id,sum(amount) OVER() FROM orders ORDER BY id',
          /\bOVER\b/i,
        ],
        [
          '직전 금액|주문 id와 해당 회원의 직전 주문 금액을 LAG로 조회하세요. 주문 순서와 최종 출력은 id 오름차순이고 이전 값이 없으면 NULL입니다.',
          'SELECT id,lag(amount) OVER(PARTITION BY user_id ORDER BY id) FROM orders ORDER BY id',
          'SELECT id,lag(amount) OVER(ORDER BY id) FROM orders ORDER BY id',
          /\bLAG\b/i,
        ],
        [
          '결제 변화량|paid 주문만 id 오름차순으로 보며 주문 id와 같은 회원의 직전 paid 금액 대비 증감액을 LAG로 조회하세요. 첫 결제 증감은 0입니다.',
          "SELECT id,amount-lag(amount,1,amount) OVER(PARTITION BY user_id ORDER BY id) FROM orders WHERE status='paid' ORDER BY id",
          'SELECT id,amount-lag(amount) OVER(PARTITION BY user_id ORDER BY id) FROM orders ORDER BY id',
          /\bLAG\b/i,
        ],
      ),
    ],
  ],

  [
    '중급',
    '테이블 설계와 변경',
    '열 이름, 자료형과 기본값을 정의한다',
    [
      R(
        '테이블 생성',
        'CREATE TABLE · NUMBER PRIMARY KEY · NOT NULL',
        'Oracle의 NUMBER 기본키에 식별자를 명시적으로 넣습니다. 값이 꼭 필요한 열에는 NOT NULL을 둡니다.',
        [
          '메모 테이블|notes를 id NUMBER 기본키와 body VARCHAR2(60) 필수 열 순서로 만드세요.',
          notes,
          notes.replace(' NOT NULL', ''),
        ],
        [
          '기본 상태 지정|notes에 id NUMBER 기본키, body VARCHAR2(60) 필수, done NUMBER 필수 기본값 0 순으로 정의하세요.',
          notes.slice(0, -1) + ', done NUMBER DEFAULT 0 NOT NULL)',
          notes,
        ],
        [
          '기본값 검증|notes를 id NUMBER 기본키, body VARCHAR2(60) 필수, done NUMBER 필수 기본값 0으로 정의하세요. id 1, body read를 넣어 전체 열을 조회하세요.',
          [
            notes.slice(0, -1) + ', done NUMBER DEFAULT 0 NOT NULL)',
            "INSERT INTO notes(id,body) VALUES(1,'read')",
            'SELECT * FROM notes',
          ],
        ],
      ),
      R(
        '스키마 변경',
        'ALTER TABLE · ADD · RENAME',
        '기존 행을 보존하며 테이블이나 열 이름을 바꾸고 기본값을 가진 새 열을 추가할 수 있습니다.',
        [
          '열 확장|users 끝에 role VARCHAR2(60) 필수 열을 추가해 기본값을 member로 지정하세요.',
          "ALTER TABLE users ADD role VARCHAR2(60) DEFAULT 'member' NOT NULL",
          "ALTER TABLE users ADD role VARCHAR2(60) DEFAULT 'member'",
        ],
        [
          '열 이름 변경|products의 stock 열을 quantity로 바꾸고 데이터를 보존하세요.',
          'ALTER TABLE products RENAME COLUMN stock TO quantity',
          'ALTER TABLE products ADD quantity NUMBER',
        ],
        [
          '테이블 이관|drafts를 id NUMBER 기본키, body VARCHAR2(60) 필수로 만들고 (1, memo)를 넣으세요. ALTER로 이름을 notes로 바꾸고 전체 행을 조회하세요.',
          [
            work,
            "INSERT INTO drafts VALUES(1,'memo')",
            'ALTER TABLE drafts RENAME TO notes',
            'SELECT * FROM notes',
          ],
          null,
          /\bRENAME\s+TO\b/i,
        ],
      ),
      R(
        '뷰',
        'CREATE VIEW · DROP VIEW',
        '뷰는 조회 정의를 저장합니다. 바탕 테이블의 값이 변하면 다음 조회에 반영됩니다.',
        [
          '결제 뷰|paid 주문의 id, user_id, amount를 그 순서로 제공하는 payments 뷰를 만드세요.',
          payView,
          payView.replace('VIEW', 'TABLE'),
        ],
        [
          '뷰 조회|같은 payments 뷰에 paid 주문의 id, user_id, amount만 담고 뷰에서 총액을 조회하세요.',
          [payView, 'SELECT sum(amount) FROM payments'],
        ],
        [
          '원본 반영|paid 주문의 id, user_id, amount를 제공하는 payments 뷰를 만드세요. 106번 상태를 paid로 바꾼 뒤 뷰에서 이 주문의 모든 열을 확인하세요.',
          [
            payView,
            "UPDATE orders SET status='paid' WHERE id=106",
            'SELECT * FROM payments WHERE id=106',
          ],
          [payView, 'SELECT * FROM payments WHERE id=106'],
        ],
      ),
    ],
  ],
  [
    '중급',
    '제약조건과 참조 무결성',
    '오류를 관찰하고 올바른 데이터만 유지한다',
    [
      R(
        '필수와 유일성',
        'NOT NULL · UNIQUE · 제약 위반',
        '제약 위반으로 실패한 INSERT는 새 행을 남기지 않습니다. 오류를 본 뒤 유효한 값을 다시 제출할 수 있습니다.',
        [
          '고유 태그|tags를 id NUMBER 기본키, label VARCHAR2(60) 필수이면서 유일한 열로 만드세요.',
          tags,
          tags.replace(' UNIQUE', ''),
        ],
        [
          '중복 거절|같은 tags 구조인 id NUMBER 기본키, label VARCHAR2(60) 필수·유일을 만들고 (1, blue)를 넣은 뒤 (2, blue)가 거절되는지 확인하세요.',
          [tags, "INSERT INTO tags VALUES(1,'blue')", "INSERT INTO tags VALUES(2,'blue')"],
        ],
        [
          '누락 값 복구|tags를 id NUMBER 기본키, label VARCHAR2(60) 필수·유일로 만들고 id 1만 넣어 필수값 오류를 확인하세요. 이후 (1, blue)만 남기세요.',
          [tags, 'INSERT INTO tags(id) VALUES(1)', "INSERT INTO tags VALUES(1,'blue')"],
          [tags, "INSERT INTO tags VALUES(1,'blue')"],
        ],
      ),
      R(
        '검사 제약',
        'CHECK · UPDATE · INSERT',
        'stock과 balance에는 음수를 허용하지 않습니다. 오류 발생 뒤에는 기존 자료가 유지되는지 확인하세요.',
        [
          '재고 음수 거절|1번 상품 재고를 -1로 바꾸려 해 CHECK 오류를 확인하고 원본을 유지하세요.',
          'UPDATE products SET stock=-1 WHERE id=1',
          'UPDATE products SET stock=0 WHERE id=1',
        ],
        [
          '잔액 검증|2번 계좌의 잔액을 음수로 바꿔 CHECK 오류를 본 뒤 해당 계좌의 잔액만 조회하세요.',
          ['UPDATE accounts SET balance=-1 WHERE id=2', 'SELECT balance FROM accounts WHERE id=2'],
          'SELECT balance FROM accounts WHERE id=2',
        ],
        [
          '범위 설계|ratings를 id NUMBER 기본키와 score NUMBER 필수, CHECK(score BETWEEN 1 AND 5)로 만드세요. (1, 6) 실패 뒤 (1, 5)를 넣으세요.',
          [
            'CREATE TABLE ratings(id NUMBER PRIMARY KEY,score NUMBER NOT NULL CHECK(score BETWEEN 1 AND 5))',
            'INSERT INTO ratings VALUES(1,6)',
            'INSERT INTO ratings VALUES(1,5)',
          ],
        ],
      ),
      R(
        '참조와 복합키',
        'REFERENCES · FOREIGN KEY · PRIMARY KEY',
        '부모 키가 없는 참조는 거절됩니다. 복합 기본키는 두 열의 조합을 유일하게 유지합니다.',
        [
          '참조 삭제 거절|주문이 있는 1번 회원 삭제를 시도해 외래키 오류를 확인하고 원본을 지키세요.',
          'DELETE FROM users WHERE id=1',
          'DELETE FROM users WHERE id=5',
        ],
        [
          '회원별 태그|labels를 user_id NUMBER가 users(id)를 참조하고 tag VARCHAR2(60)가 뒤에 오는 테이블로 만드세요. 두 열의 조합을 기본키로 지정하세요.',
          labels,
          labels.replace(' REFERENCES users(id)', ''),
        ],
        [
          '복합키 검증|labels를 user_id NUMBER가 users(id)를 참조하고 tag VARCHAR2(60)가 뒤에 오는 복합 기본키로 만드세요. (1, blue)를 두 번 시도해 중복 오류를 보고 (2, blue)를 추가하세요.',
          [
            labels,
            "INSERT INTO labels VALUES(1,'blue')",
            "INSERT INTO labels VALUES(1,'blue')",
            "INSERT INTO labels VALUES(2,'blue')",
          ],
          [
            labels,
            "INSERT ALL INTO labels VALUES(1,'blue') INTO labels VALUES(2,'blue') SELECT 1 FROM dual",
          ],
        ],
      ),
    ],
  ],
  [
    '고급',
    '인덱스와 실행 계획',
    '탐색 경로를 계획 결과에서 읽는다',
    [
      R(
        '인덱스 관리',
        'CREATE INDEX · DROP INDEX · USER_IND_COLUMNS',
        '인덱스는 탐색 경로를 추가합니다. 이름과 열 순서를 확인하고 불필요한 인덱스만 제거하세요.',
        [
          '회원 인덱스|orders의 user_id에 ix_user 인덱스를 만드세요.',
          idx,
          idx.replace('user_id', 'status'),
        ],
        [
          '열 순서 확인|orders의 user_id, status 순서로 ix_pair를 만들고 USER_IND_COLUMNS에서 열 이름과 위치를 위치 순으로 조회하세요.',
          [
            composite,
            "SELECT column_name,column_position FROM user_ind_columns WHERE index_name='IX_PAIR' ORDER BY column_position",
          ],
        ],
        [
          '중복 경로 제거|orders에 ix_user(user_id), ix_pair(user_id,status)를 모두 만들고 USER_INDEXES에서 orders의 명시적으로 생성한 인덱스 이름을 오름차순으로 확인하세요. 단일 열 인덱스만 제거하세요.',
          [
            idx,
            composite,
            "SELECT index_name FROM user_indexes WHERE table_name='ORDERS' ORDER BY index_name",
            'DROP INDEX ix_user',
          ],
          [
            idx,
            composite,
            "SELECT index_name FROM user_indexes WHERE table_name='ORDERS' ORDER BY index_name",
            'DROP INDEX ix_pair',
          ],
        ],
      ),
      R(
        '탐색 방식',
        'EXPLAIN PLAN FOR · DBMS_XPLAN.DISPLAY',
        'EXPLAIN PLAN FOR은 쿼리를 어떻게 읽을지 보여 줍니다. 전체 테이블 읽기와 인덱스 범위 탐색을 구분하세요.',
        ['전체 탐색|user_id가 1인 주문 전체 열 조회의 실행 계획을 확인하세요.', plan(byUser), byUser],
        [
          '인덱스 탐색|orders에 ix_user(user_id)를 만들고 user_id가 1인 주문 전체 열 조회의 실행 계획을 확인하세요.',
          [idx, plan(byUser)],
          [idx, byUser],
        ],
        [
          '계획 전후 비교|user_id가 1인 주문 전체 열 조회의 계획을 확인하고 ix_user(user_id) 생성 후 같은 계획을 다시 조회하세요.',
          [plan(byUser), idx, plan(byUser)],
          [idx, plan(byUser)],
        ],
      ),
      R(
        '복합 인덱스',
        '복합 키 · 왼쪽 접두사 · DBMS_XPLAN',
        '여러 열로 만든 인덱스는 첫 열부터 어떤 조건으로 탐색하는지 확인합니다. 조건이 하나 빠진 계획과 비교하세요.',
        [
          '두 조건 검색|orders에 ix_pair(user_id,status)를 만들고 회원 1의 paid 주문 전체 열 조회 계획을 확인하세요.',
          [composite, plan(byPair)],
          [idx, plan(byPair)],
        ],
        [
          '첫 열 검색|orders에 ix_pair(user_id,status)를 만들고 회원 1의 모든 주문 전체 열 조회 계획을 확인하세요.',
          [composite, plan(byUser)],
          [composite, plan(byPair)],
        ],
        [
          '접두사 비교|orders에 ix_pair(user_id,status)를 만들고 paid 주문 전체 열 조회 계획, 회원 1의 paid 주문 전체 열 조회 계획을 차례로 확인하세요.',
          [composite, plan(orders + paid), plan(byPair)],
        ],
      ),
    ],
  ],
  [
    '고급',
    '조회 최적화 검증',
    '실행 계획과 실제 결과를 함께 비교한다',
    [
      R(
        '날짜 범위 검색',
        'EXPLAIN PLAN FOR · 범위 검색 · TO_CHAR',
        '인덱스 열에 함수를 적용한 조건과 원래 열을 범위로 비교하는 조건의 실행 계획을 대조하세요.',
        [
          '기간 탐색|orders에 ix_day(ordered_at)를 만들고 2025년 2월 주문 전체 열의 날짜 범위 검색 계획을 확인하세요.',
          [dateIdx, plan(byDate)],
          [dateIdx, plan(orders)],
        ],
        [
          '함수와 범위 비교|orders에 ix_day(ordered_at)를 만들고 2025년 2월 주문 전체 열의 계획을 TO_CHAR 월 비교, 원래 날짜 범위 순으로 확인하세요.',
          [dateIdx, plan(orders + " WHERE TO_CHAR(ordered_at,'YYYY-MM')='2025-02'"), plan(byDate)],
          [dateIdx, plan(byDate)],
        ],
        [
          '범위 결과 검증|orders에 ix_day(ordered_at)를 만들고 2025년 2월 주문 전체 열의 범위 검색 계획을 확인한 뒤 실제 주문 전체 열을 조회하세요.',
          [dateIdx, plan(byDate), byDate],
        ],
      ),
      R(
        '커버링 인덱스',
        '인덱스만으로 조회 · SELECT 열 선택',
        '조회에 필요한 열이 모두 인덱스에 있으면 테이블 본문을 추가로 읽지 않는 계획이 가능합니다.',
        [
          '인덱스만 읽기|orders에 ix_pair(user_id,status)를 만들고 회원 1의 status만 조회하는 계획을 확인하세요.',
          [composite, plan('SELECT status FROM orders WHERE user_id=1')],
          [composite, plan(byUser)],
        ],
        [
          '금액까지 포함|orders에 ix_pay(user_id,status,amount)를 만들고 회원 1의 paid 금액만 조회하는 계획을 확인하세요.',
          [payIndex, plan(byPair.replace('*', 'amount'))],
          [composite, plan(byPair.replace('*', 'amount'))],
        ],
        [
          '계획과 값 검증|orders에 ix_pay(user_id,status,amount)를 만들고 회원 1의 paid 금액 합계 조회 계획과 실제 합계를 차례로 확인하세요.',
          [payIndex, plan(byPair.replace('*', 'sum(amount)')), byPair.replace('*', 'sum(amount)')],
        ],
      ),
      R(
        '페이지 최적화',
        'FETCH FIRST · OFFSET · ROWS ONLY · 키셋 페이지네이션',
        '마지막으로 본 고유 키 다음부터 조회하면 앞선 행을 세며 건너뛸 필요가 없습니다. 행의 순서를 명시하세요.',
        [
          '이후 주문 조회|id 103을 마지막으로 본 다음 주문 전체 열 세 건을 id 오름차순으로 조회하세요.',
          orders + ' WHERE id>103 ORDER BY id FETCH FIRST 3 ROWS ONLY',
          orders + ' WHERE id>=103 ORDER BY id FETCH FIRST 3 ROWS ONLY',
        ],
        [
          '역순 목록|id 107보다 앞선 paid 주문 전체 열을 id 내림차순으로 두 건 조회하세요.',
          orders + paid + ' AND id<107 ORDER BY id DESC FETCH FIRST 2 ROWS ONLY',
          orders + ' WHERE id<107 ORDER BY id DESC FETCH FIRST 2 ROWS ONLY',
        ],
        [
          '탐색 결과 대조|id 오름차순으로 주문 전체 열 중 3건을 건너뛰고 다음 3건을 조회하세요. 이어 id 103 초과 정렬 조회의 실행 계획과 같은 3건을 확인하세요.',
          [
            orders + byID + ' OFFSET 3 ROWS FETCH NEXT 3 ROWS ONLY',
            plan(orders + ' WHERE id>103 ORDER BY id FETCH FIRST 3 ROWS ONLY'),
            orders + ' WHERE id>103 ORDER BY id FETCH FIRST 3 ROWS ONLY',
          ],
        ],
      ),
    ],
  ],

  [
    '고급',
    '트랜잭션과 원자성',
    '여러 변경을 같은 작업 단위에 넣는다',
    [
      X(
        '확정과 취소',
        'DML · COMMIT · ROLLBACK',
        '첫 DML부터 누적된 변경을 COMMIT으로 확정하거나 ROLLBACK으로 되돌립니다. 잔액은 현재 값에 더하거나 빼세요.',
        ['변경 확정|1번 계좌에서 50을 차감하고 커밋하세요.', [debit, commit], [debit]],
        ['변경 취소|1번에서 50을 빼고 ROLLBACK으로 원복하세요.', [debit, rollback], [debit, commit]],
        [
          '전후 확인|1번에서 50을 빼고 그 잔액만 확인하세요. 롤백한 뒤 같은 잔액을 다시 확인하세요.',
          [debit, amount1, rollback, amount1],
          [debit, rollback, amount1],
        ],
      ),
      X(
        '계좌 이체',
        'UPDATE · 출금 · COMMIT · SUM',
        '먼저 출금하고 같은 금액을 입금한 뒤 두 변경을 한 번에 커밋합니다. 원래 잔액을 숫자로 덮어쓰지 마세요.',
        ['이체 완료|1번에서 50을 빼고 2번에 50을 더한 뒤 함께 커밋하세요.', transfer, [debit, deposit]],
        [
          '이체 방향 전환|2번에서 30을 빼고 1번에 더한 뒤 함께 커밋하고 모든 계좌의 id와 잔액을 id 순으로 조회하세요.',
          [credit(2, -30), credit(1, 30), commit, balances],
          [...transfer, balances],
        ],
        [
          '총액 불변 확인|전체 잔액 합을 확인한 뒤 1번에서 2번으로 50을 출금·입금 순으로 이체하고 커밋하세요. 전체 합을 다시 확인하세요.',
          ['SELECT sum(balance) FROM accounts', ...transfer, 'SELECT sum(balance) FROM accounts'],
          [...transfer, 'SELECT sum(balance) FROM accounts'],
        ],
      ),
      X(
        '오류 후 원복',
        'CHECK · ROLLBACK · 재시도',
        '문장 하나가 CHECK 위반으로 실패해도 그 전에 성공한 변경은 트랜잭션 안에 남을 수 있습니다. 취소 범위를 명시하세요.',
        [
          '실패 후 취소|3번 계좌에 1000 차감을 시도해 제약 오류를 보고 전체 롤백하세요.',
          [credit(3, -1000), rollback],
          [rollback],
        ],
        [
          '부분 반영 방지|2번에 50을 더하고 3번에서 1000 차감을 시도해 오류를 내세요. 전체 롤백 후 id와 잔액을 id 순으로 조회하세요.',
          [deposit, credit(3, -1000), rollback, balances],
          [deposit, credit(3, -1000), commit, balances],
        ],
        [
          '복구 후 재시도|3번에서 1000 차감 실패를 보고 롤백하세요. 1번에서 2번으로 50을 출금·입금 순으로 이체해 커밋하세요.',
          [credit(3, -1000), rollback, ...transfer],
          transfer,
        ],
      ),
    ],
  ],
  [
    '고급',
    '저장점과 부분 복구',
    '전체 작업과 일부 변경의 경계를 구분한다',
    [
      X(
        '저장점 만들기',
        'SAVEPOINT · ROLLBACK TO',
        'ROLLBACK TO는 지점 이후만 되돌리고 저장점을 남깁니다. 전체 COMMIT 또는 ROLLBACK으로 트랜잭션이 끝나면 저장점도 사라집니다.',
        [
          '추가 작업만 취소|1번에서 50 차감, 저장점 review, 2번에 50 추가 순으로 실행하세요. review까지 되돌린 뒤 커밋하세요.',
          [debit, save, deposit, undo, commit],
          [debit, save, deposit, rollback],
        ],
        [
          '추가 작업 확정|1번에서 50을 빼고 review를 만들고 2번에 50을 더하세요. 되돌림 없이 커밋하세요.',
          [debit, save, deposit, commit],
          transfer,
        ],
        [
          '전체 취소 범위|review를 만들고 2번에 50을 더하세요. 전체 롤백하고 계좌 id와 잔액을 id 순으로 확인하세요.',
          [save, deposit, rollback, balances],
          [save, deposit, commit, balances],
        ],
      ),
      X(
        '중첩 저장점',
        'SAVEPOINT · 중첩 · ROLLBACK TO',
        '가장 안쪽 지점으로 돌아가면 앞 지점의 작업은 남습니다. 바깥 지점으로 돌아가면 그 뒤에 만든 지점까지 사라집니다.',
        ...['안쪽 취소', '바깥쪽 취소', '재작업'].map((t, i) => {
          const start = [save, debit, 'SAVEPOINT inner_step', deposit]
          return [
            t +
              '|review 저장, 1번에서 50 차감, inner_step 저장, 2번에 50 추가 순으로 실행하세요. ' +
              [
                'inner_step으로 돌아가 커밋하세요.',
                'review로 돌아가 커밋하세요.',
                'inner_step으로 돌아가 3번에 50을 추가한 뒤 커밋하세요.',
              ][i],
            [
              ...start,
              ...(i === 1 ? [undo] : ['ROLLBACK TO inner_step', ...(i === 2 ? [credit(3, 50)] : [])]),
              commit,
            ],
            [...start, commit],
          ]
        }),
      ),
      X(
        '저장점과 오류',
        'SAVEPOINT · CHECK · 재시도',
        '실패한 시도를 분리하면 앞서 처리한 변경을 유지한 상태로 취소하거나 다시 처리할 수 있습니다.',
        ...['시도 취소', '다른 금액 재시도', '전체 복구'].map((t, i) => {
          const start = [debit, save, credit(3, -1000)]
          return [
            t +
              '|1번에서 50을 빼고 review를 설정하세요. 3번에서 1000 차감 시도 후 오류를 확인하고 ' +
              [
                'review까지 롤백한 뒤 커밋하세요.',
                'review로 되돌려 3번에서 10만 차감한 뒤 커밋하세요.',
                'review까지 되돌린 뒤 저장점을 전체 롤백하세요.',
              ][i],
            [...start, undo, ...(i === 1 ? [credit(3, -10)] : []), i === 2 ? rollback : commit],
            [...start, commit],
          ]
        }),
      ),
    ],
  ],
  [
    '고급',
    '세션과 격리 관찰',
    '두 연결이 보는 커밋 시점을 확인한다',
    [
      X(
        '세션 전환',
        '.session A · .session B',
        '별도 줄에 .session B 또는 .session A를 입력합니다. 이 교육용 모형에서 다른 세션은 진행 중인 트랜잭션 이전에 확정된 표본을 읽습니다.',
        ['다른 연결 조회|B로 전환하고 1번 계좌 잔액만 조회하세요.', [b, amount1], amount1],
        [
          '변경 공개 전|A에서 1번에서 50을 빼세요. B로 바꿔 1번 잔액을 읽은 뒤 A로 돌아가 롤백하세요.',
          [debit, b, amount1, a, rollback],
          [debit, amount1, rollback],
        ],
        [
          '두 시점 관찰|A에서 1번에서 50을 빼고 B의 1번 잔액을 조회하세요. A로 돌아가 커밋하고 B에서 같은 잔액을 다시 조회하세요.',
          [debit, b, amount1, a, commit, b, amount1],
          [debit, commit, b, amount1],
        ],
      ),
      X(
        '행 잠금 경합',
        'FOR UPDATE NOWAIT · COMMIT · ROLLBACK',
        '같은 행의 쓰기 잠금은 경합합니다. NOWAIT는 획득할 수 없는 경우 즉시 실패하고 다른 행은 독립적으로 변경할 수 있습니다.',
        [
          '같은 계좌 선점|A에서 1번 잔액을 FOR UPDATE NOWAIT로 조회하고 B에서 같은 조회로 잠금 실패를 확인하세요. A가 롤백하세요.',
          [lock1, b, lock1, a, rollback],
        ],
        [
          '해제 후 재시도|A에서 1번 잔액을 FOR UPDATE NOWAIT로 조회하세요. B의 같은 요청 실패 후 A에서 롤백하고 B에서 다시 같은 잠금을 얻어 커밋하세요.',
          [lock1, b, lock1, a, rollback, b, lock1, commit],
        ],
        [
          '서로 다른 계좌|A에서 1번에서 50을 빼고 B에서 2번에 50을 더해 커밋하세요. A가 롤백한 뒤 모든 계좌 id와 잔액을 id 순으로 확인하세요.',
          [debit, b, deposit, commit, a, rollback, balances],
        ],
      ),
      X(
        '읽기 일관성',
        'SELECT · COMMIT · ROLLBACK',
        '소유 세션에서는 방금 쓴 값을 볼 수 있습니다. 다른 세션은 커밋 전 값을 보고 종료 뒤에 새 조회를 합니다.',
        ...['같은 세션 읽기', '다른 세션 읽기', '원복 확인'].map((t, i) => [
          t +
            '|B로 전환해 1번에 20을 더하고 B에서 1번 잔액만 조회하세요. ' +
            [
              'B에서 커밋하세요.',
              'A에서도 같은 잔액 열을 조회한 뒤 B로 돌아와 커밋하세요.',
              'A에서도 같은 잔액 열을 조회하고 B에서 롤백한 다음 A에서 그 잔액을 다시 확인하세요.',
            ][i],
          [
            b,
            credit(1, 20),
            amount1,
            ...(i ? [a, amount1, b] : []),
            i === 2 ? rollback : commit,
            ...(i === 2 ? [a, amount1] : []),
          ],
          [b, credit(1, 20), commit, amount1],
        ]),
      ),
    ],
  ],
  [
    '고급',
    '경합과 교착 상태 분석',
    '동시 요청의 충돌을 데이터로 분석한다',
    [
      X(
        '조건부 재고',
        'UPDATE WHERE · RETURNING INTO · SQL%ROWCOUNT',
        '차감 가능한 조건을 UPDATE에 넣고 변경 행 수나 반환 값으로 성공 여부를 구분합니다.',
        [
          '재고 차감|VARIABLE v NUMBER로 변수를 선언하고 2번 재고가 1 이상이면 1을 빼세요. RETURNING INTO로 새 재고를 v에 담아 PRINT v로 출력하고 커밋하세요.',
          ['VARIABLE v NUMBER', reduce + ' RETURNING stock INTO :v', 'PRINT v', commit],
          null,
          /RETURNING/i,
        ],
        [
          '품절 처리|PL/SQL 블록에서 3번 재고가 1 이상이면 1을 빼고 DBMS_OUTPUT으로 SQL%ROWCOUNT를 출력하세요. 이후 커밋하세요.',
          [affected(reduce.replace('id=2', 'id=3')), commit],
          null,
          /SQL%ROWCOUNT/i,
        ],
        [
          '마지막 수량 경쟁|A에서 2번 재고가 5 이상일 때만 5를 빼고 같은 블록에서 SQL%ROWCOUNT를 출력하세요. 커밋 후 B에서 같은 블록과 커밋을 반복하세요.',
          [affected(take), commit, b, affected(take), commit],
          null,
          /SQL%ROWCOUNT/i,
        ],
      ),
      X(
        '대기 관계',
        'waits · self join · CONNECT BY NOCYCLE',
        'waits의 waiter는 holder를 기다립니다. 대기 표본을 조회해 직접 관계와 여러 단계를 거친 관계를 구별합니다.',
        [
          '대기 상대|waits에서 A가 바로 기다리는 holder만 조회하세요.',
          "SELECT holder FROM waits WHERE waiter='A'",
          "SELECT waiter FROM waits WHERE holder='A'",
        ],
        [
          '두 단계 대기|모든 두 단계 대기를 자기 조인으로 연결해 시작 waiter와 최종 holder를 조회하세요.',
          'SELECT a.waiter,b.holder FROM waits a JOIN waits b ON a.holder=b.waiter',
          'SELECT * FROM waits',
          /\bJOIN\b/i,
        ],
        [
          '도달 집합|CONNECT BY NOCYCLE과 DISTINCT으로 모든 대기 경로의 시작과 끝 쌍을 중복 없이 조회하세요. 순환으로 자신에게 도달하는 쌍도 포함하세요.',
          graph,
          'SELECT * FROM waits',
          /CONNECT\s+BY/i,
        ],
      ),
      X(
        '순환 대기',
        'CONNECT BY NOCYCLE · UNION · ROLLBACK',
        '대기 경로의 시작과 끝이 같으면 순환에 참여합니다. 이 실습은 고정 대기 자료를 분석하며 실제 DB에서 교착을 일으키지 않습니다.',
        [
          '순환 참여자|CONNECT BY NOCYCLE로 자신에게 다시 도달하는 세션 이름만 중복 없이 오름차순으로 조회하세요.',
          cycles,
          'SELECT waiter FROM waits ORDER BY waiter',
          /CONNECT\s+BY/i,
        ],
        [
          '가상 해소|waits에서 D가 E를 기다리는 행만 지운 뒤 CONNECT BY NOCYCLE로 남은 순환 참여자 이름을 오름차순 조회하세요.',
          [breakCycle, cycles],
          cycles,
          /CONNECT\s+BY/i,
        ],
        [
          '해소 영향 실험|D가 E를 기다리는 행만 삭제한 뒤 순환 참여자 이름을 오름차순으로 확인하세요. 전체 롤백 후 같은 계층 조회를 반복하세요.',
          [breakCycle, cycles, rollback, cycles],
          [breakCycle, cycles, commit, cycles],
          /CONNECT\s+BY/i,
        ],
      ),
    ],
  ],
  [
    '고급',
    '백엔드 데이터 종합 실습',
    '정확성, 성능, 복구를 함께 검증한다',
    [
      X(
        '매출 리포트',
        'JOIN · CTE · SUM · ROW_NUMBER',
        '결제 기준과 집계 단위를 먼저 결정하고 최종 출력의 동률 정렬을 명시하세요.',
        [
          '월별 매출|paid 주문만 YYYY-MM, 주문 건수, 금액 합을 월 오름차순으로 조회하세요.',
          "SELECT TO_CHAR(ordered_at,'YYYY-MM'),count(*),sum(amount) FROM orders WHERE status='paid' GROUP BY TO_CHAR(ordered_at,'YYYY-MM') ORDER BY 1",
          "SELECT TO_CHAR(ordered_at,'YYYY-MM'),count(*),sum(amount) FROM orders GROUP BY TO_CHAR(ordered_at,'YYYY-MM') ORDER BY 1",
        ],
        [
          '상위 상품|paid 기준 상세 수량 곱하기 가격으로 상품별 매출을 구해 상품명과 합계를 매출 내림차순, 동률은 이름 오름차순으로 상위 2개만 조회하세요.',
          'SELECT p.name,sum(i.qty*p.price)' +
            detail +
            " WHERE o.status='paid' GROUP BY p.id,p.name ORDER BY 2 DESC,1 FETCH FIRST 2 ROWS ONLY",
          'SELECT p.name,sum(i.qty*p.price)' +
            lines +
            ' GROUP BY p.id,p.name ORDER BY 2 DESC,1 FETCH FIRST 2 ROWS ONLY',
        ],
        [
          '고객별 최고 주문|회원별 가장 큰 paid 주문 한 건씩 회원 이름, 주문 id, 금액을 회원 id 오름차순으로 조회하세요. 동률은 최신 주문을 선택하고 미결제 회원은 제외하세요.',
          "WITH r AS(SELECT orders.*,row_number() OVER(PARTITION BY user_id ORDER BY amount DESC,ordered_at DESC) n FROM orders WHERE status='paid') SELECT u.name,r.id,r.amount FROM users u JOIN r ON r.user_id=u.id WHERE n=1 ORDER BY u.id",
          'SELECT u.name,o.id,o.amount' + join + " WHERE status='paid' ORDER BY u.id",
        ],
      ),
      X(
        '주문 처리',
        'INSERT · UPDATE · COMMIT · ROLLBACK',
        '재고 차감과 주문, 상세 등록은 한 단위로 묶습니다. 중간에 실패했다면 첫 단계 변경도 남기지 마세요.',
        [
          '정상 주문|2번 상품 재고를 1 줄이고 주문 (200, 1, 40, paid, 2025-04-02), 상세 (200, 2, 1) 순으로 넣어 커밋하세요.',
          [reduce, newOrder, newItem, commit],
          [newOrder, newItem, commit],
        ],
        [
          '잘못된 상품|2번 상품 재고를 1 줄이고 주문 (200, 1, 40, paid, 2025-04-02)을 넣으세요. 상세 (200, 99, 1)의 외래키 오류 뒤 전체 롤백하세요.',
          [reduce, newOrder, badItem, rollback],
          [reduce, newOrder, badItem, commit],
        ],
        [
          '부분 복구 후 검증|2번 상품 재고를 1 줄이고 주문 (200, 1, 40, paid, 2025-04-02)을 넣으세요. review를 저장하고 상세 (200, 99, 1) 오류 후 review로 돌아가 (200, 2, 1)을 등록하세요. 커밋 뒤 200번의 상세 전체를 조회하세요.',
          [
            reduce,
            newOrder,
            save,
            badItem,
            undo,
            newItem,
            commit,
            'SELECT * FROM items WHERE order_id=200',
          ],
        ],
      ),
      X(
        '운영 점검',
        'EXPLAIN PLAN · DBMS_XPLAN · 트랜잭션 · 세션 재조회',
        '계획을 점검하고 변경이 확정된 뒤에는 별도 세션에서 같은 조건으로 실제 결과를 확인합니다.',
        [
          '결제 조회 점검|orders에서 회원 1의 paid 주문 전체 열 조회 계획을 확인하세요. ix_pair(user_id,status)를 만들고 계획과 실제 결과를 확인하세요.',
          [plan(byPair), composite, plan(byPair), byPair],
          [composite, plan(byPair), byPair],
        ],
        [
          '이체 감사|A에서 1번에서 50을 빼고 2번에 50을 더하세요. B에서 전체 계좌 id와 잔액을 id 순으로 확인하고 A가 커밋한 뒤 B에서 같은 조회를 반복하세요.',
          [debit, deposit, b, balances, a, commit, b, balances],
          [...transfer, b, balances],
        ],
        [
          '장애 복구와 재개|A에서 1번에서 50 차감 후 B에서 같은 계좌의 잔액을 FOR UPDATE NOWAIT로 조회해 잠김을 확인하세요. A로 돌아가 롤백하고 1번에서 2번으로 50을 출금·입금 순으로 이체해 커밋하세요. B에서 모든 계좌 id와 잔액을 id 순으로 조회하세요.',
          [debit, b, lock1, a, rollback, ...transfer, b, balances],
          [debit, b, lock1, a, commit, b, balances],
        ],
      ),
    ],
  ],
  [
    '기초',
    'Oracle 값과 NULL',
    'DUAL과 회원 표에서 빈값을 판별한다',
    [
      R(
        '한 행 계산',
        'DUAL · NVL · IS NULL',
        'Oracle에서는 길이 0인 문자열을 NULL로 취급합니다. 공백 한 칸과 구별하세요.',
        [
          '빈 문자열 대체|DUAL에서 NVL로 빈 문자열을 missing으로 대체하세요.',
          select("NVL('','missing')"),
          select("NVL(' ','missing')"),
          /\bNVL\b/i,
        ],
        [
          '공백 정리|공백 세 칸을 TRIM한 뒤 NVL로 blank를 반환하세요.',
          select("NVL(TRIM('   '),'blank')"),
          select("TRIM('   ')"),
          /\bTRIM\b/i,
        ],
        [
          '모르는 도시|각 회원 id와 도시를 id 순으로 조회하세요. NULL은 NVL로 unknown으로 표시하세요.',
          fromUsers("NVL(city,'unknown')"),
          fromUsers('city'),
          /\bNVL\b/i,
        ],
      ),
      R(
        '값 유무 분기',
        'NVL2 · COUNT · SUM',
        'NVL2는 첫 인수가 NULL이 아닐 때 두 번째 값, NULL일 때 세 번째 값을 선택합니다.',
        [
          '연락 가능 표시|회원 id와 이메일 유무를 NVL2로 Y 또는 N으로 표시하고 id 순으로 정렬하세요.',
          fromUsers("NVL2(email,'Y','N')"),
          fromUsers('email'),
          /\bNVL2\b/i,
        ],
        [
          '연락처 누락 수|NVL2와 SUM으로 이메일이 없는 회원 수를 구하세요.',
          select('SUM(NVL2(email,0,1))', 'users'),
          select('COUNT(*)', 'users'),
          /\bNVL2\b/i,
        ],
        [
          '지역별 수신 가능자|도시가 있는 회원을 도시별로 묶어 도시와 이메일 보유 인원을 NVL2로 집계하고 도시순으로 표시하세요.',
          select('city,SUM(NVL2(email,1,0))', 'users WHERE city IS NOT NULL GROUP BY city ORDER BY city'),
          cities,
          /\bNVL2\b/i,
        ],
      ),
      R(
        '코드 변환',
        'DECODE · NULLIF · NVL',
        'DECODE에서는 두 NULL이 일치합니다. 분모가 0인 비율은 NULLIF로 계산에서 제외할 수 있습니다.',
        [
          '회원 상태 번역|회원 id와 active 1은 ON, 나머지는 OFF인 값을 DECODE로 id 순 조회하세요.',
          fromUsers("DECODE(active,1,'ON','OFF')"),
          fromUsers('active'),
          /\bDECODE\b/i,
        ],
        [
          '누락 코드 치환|회원 id와 도시를 id 순으로 조회하고 NULL일 때만 DECODE로 NA를 출력하세요.',
          fromUsers("DECODE(city,NULL,'NA',city)"),
          fromUsers('city'),
          /\bDECODE\b/i,
        ],
        [
          '재고별 단가 비율|상품 id와 가격 나누기 재고를 소수 둘째 자리로 반올림해 id 순으로 표시하세요. NULLIF로 0 나누기를 피하고 품절은 0으로 표시하세요.',
          select('id,NVL(ROUND(price/NULLIF(stock,0),2),0)', 'products ORDER BY id'),
          select('id,price/stock', 'products'),
          /\bNULLIF\b/i,
        ],
      ),
    ],
  ],
  [
    '초급',
    '문자 검증과 금액 표현',
    '문자 수와 바이트 수, 금액과 표시 형식을 구별한다',
    [
      R(
        '문자와 바이트',
        'LENGTHB · LPAD · RPAD',
        '실습 문자셋은 UTF-8입니다. 바이트 제한을 검사한 뒤 문서용 고정 길이 필드를 구성합니다.',
        [
          '한글 필드 길이|한글 문자열 입금의 문자 수와 바이트 수를 이 순서로 반환하세요.',
          select("LENGTH('입금'),LENGTHB('입금')"),
          select("LENGTH('입금')"),
          /\bLENGTHB\b/i,
        ],
        [
          '주문번호 정규화|주문 id를 왼쪽에 0을 채운 8자리 문자열로만 조회하고 원래 id 순으로 정렬하세요.',
          select("LPAD(TO_CHAR(id),8,'0')", 'orders ORDER BY id'),
          orders,
          /\bLPAD\b/i,
        ],
        [
          '전문 필드 만들기|계좌 id를 0으로 왼쪽 4자리, 잔액을 공백으로 오른쪽 6자리로 맞춰 이어 붙인 한 열을 id 순 조회하세요.',
          select("LPAD(TO_CHAR(id),4,'0')||RPAD(TO_CHAR(balance),6,' ')", 'accounts ORDER BY id'),
          balances,
          /\bRPAD\b/i,
        ],
      ),
      R(
        '패턴과 숫자 검증',
        'REGEXP_LIKE · TO_NUMBER · MOD',
        '숫자로 변환하기 전에 허용한 문자와 위치를 확인합니다. 이 실습기는 단순 패턴을 지원합니다.',
        [
          '접두 문자 분류|REGEXP_LIKE로 이름이 대문자 M 또는 J로 시작하는 회원 id만 오름차순 조회하세요.',
          select('id', "users WHERE REGEXP_LIKE(name,'^[MJ]') ORDER BY id"),
          names,
          /\bREGEXP_LIKE\b/i,
        ],
        [
          '숫자 필드 환산|DUAL에서 문자열 001275를 TO_NUMBER로 바꾸고 100으로 나눈 결과를 반환하세요.',
          select("TO_NUMBER('001275')/100"),
          select("TO_NUMBER('001275')"),
          /\bTO_NUMBER\b/i,
        ],
        [
          '작업 분할|MOD로 주문 id를 3으로 나눈 나머지와 그룹별 주문 수를 나머지 오름차순으로 조회하세요.',
          select('MOD(id,3),COUNT(*)', 'orders GROUP BY MOD(id,3) ORDER BY 1'),
          orders,
          /\bMOD\b/i,
        ],
      ),
      R(
        '금액 표시 규칙',
        'ROUND · TRUNC · TO_CHAR · FM',
        '반올림과 버림을 구분하고 합산 시점을 먼저 정합니다. 표시용 문자열은 계산이 끝나고 만듭니다.',
        [
          '음수 절사|DUAL에서 -12.348을 소수 둘째 자리로 반올림한 값과 잘라 낸 값을 순서대로 구하세요.',
          select('ROUND(-12.348,2),TRUNC(-12.348,2)'),
          select('ROUND(-12.348,2)'),
          /\bTRUNC\b/i,
        ],
        [
          '금액 양식|12345.6을 천 단위 쉼표와 소수 두 자리, 앞 공백 없는 문자열로 표시하세요.',
          select("TO_CHAR(12345.6,'FM999,990.00')"),
          select("TO_CHAR(12345.6,'FM999990.00')"),
          /\bTO_CHAR\b/i,
        ],
        [
          '수수료 반올림 시점|paid 주문의 금액을 각각 3으로 나눠 소수 둘째 자리 반올림 후 더한 값과 총액을 3으로 나눠 소수 둘째 자리로 반올림한 값을 나란히 표시하세요.',
          select('ROUND(SUM(ROUND(amount/3,2)),2),ROUND(SUM(amount)/3,2)', 'orders' + paid),
          select('SUM(amount)', 'orders' + paid),
          /\bROUND\b/i,
        ],
      ),
    ],
  ],
  [
    '중급',
    '영업일과 결산 경계',
    '기준일과 월말을 명시하고 기간에 포함되는 행을 찾는다',
    [
      R(
        '날짜와 시각',
        'DATE · SYSDATE · TO_DATE · TO_CHAR',
        '환경의 기본 표시 형식에 의존하지 않고 문자열 해석과 출력을 구분합니다.',
        [
          '기준일 표기|실습 SYSDATE를 YYYYMMDD 문자열로 표시하세요.',
          select("TO_CHAR(SYSDATE,'YYYYMMDD')"),
          select('SYSDATE'),
          /\bSYSDATE\b/i,
        ],
        [
          '전문 날짜 파싱|문자열 20250228을 YYYYMMDD 형식의 날짜로 바꾸세요.',
          select("TO_DATE('20250228','YYYYMMDD')"),
          select("'20250228'"),
          /\bTO_DATE\b/i,
        ],
        [
          '마감 직전 시각|2025-03-31 23:59:59 문자열을 TO_DATE로 해석해 HH24:MI:SS만 출력하세요.',
          select("TO_CHAR(TO_DATE('2025-03-31 23:59:59','YYYY-MM-DD HH24:MI:SS'),'HH24:MI:SS')"),
          select('SYSDATE'),
          /\bTO_DATE\b/i,
        ],
      ),
      R(
        '월말 규칙',
        'ADD_MONTHS · LAST_DAY · MONTHS_BETWEEN',
        '월말을 기준으로 달을 이동하면 대상 월말이 됩니다. 두 월말 사이 개월 수도 비교하세요.',
        [
          '월말 이월|DATE 리터럴 2025-01-31에 한 달을 더하세요.',
          select("ADD_MONTHS(DATE '2025-01-31',1)"),
          select("DATE '2025-01-31'+30"),
          /\bADD_MONTHS\b/i,
        ],
        [
          '윤년 마감|2024-02-01과 2025-02-01이 속한 달의 마지막 날짜를 차례로 구하세요.',
          select("LAST_DAY(DATE '2024-02-01'),LAST_DAY(DATE '2025-02-01')"),
          select('SYSDATE'),
          /\bLAST_DAY\b/i,
        ],
        [
          '잔여 개월 수|각 주문 id와 해당 주문 월말부터 실습 SYSDATE까지의 개월 수를 id 순으로 구하세요.',
          orderExpr('MONTHS_BETWEEN(SYSDATE,LAST_DAY(ordered_at))'),
          orderExpr('ordered_at'),
          /\bMONTHS_BETWEEN\b/i,
        ],
      ),
      R(
        '기간 경계',
        'TRUNC · ADD_MONTHS · 반열린 구간',
        '시각이 있는 월말 자료까지 포함하도록 다음 달 첫날을 상한에서 제외합니다.',
        [
          '월초 환산|모든 주문의 id와 해당 월 첫날을 TRUNC로 id 순 조회하세요.',
          orderExpr("TRUNC(ordered_at,'MM')"),
          orderExpr('ordered_at'),
          /\bTRUNC\b/i,
        ],
        [
          '직전 마감월|SYSDATE가 속한 달의 직전 한 달 동안 발생한 주문 id와 금액을 id 순으로 조회하세요. 날짜는 SYSDATE로 계산하세요.',
          select(
            'id,amount',
            "orders WHERE ordered_at>=ADD_MONTHS(TRUNC(SYSDATE,'MM'),-1) AND ordered_at<TRUNC(SYSDATE,'MM') ORDER BY id",
          ),
          byDate,
          /\bSYSDATE\b/i,
        ],
        [
          '결산월별 합계|실습 기준월 말까지의 paid 주문만 월말 날짜와 매출 합으로 묶어 월말순 조회하세요. SYSDATE에서 상한을 계산하세요.',
          select(
            'LAST_DAY(ordered_at),SUM(amount)',
            "orders WHERE status='paid' AND ordered_at<ADD_MONTHS(TRUNC(SYSDATE,'MM'),1) GROUP BY LAST_DAY(ordered_at) ORDER BY 1",
          ),
          amount,
          /\bSYSDATE\b/i,
        ],
      ),
    ],
  ],
  [
    '중급',
    '바인드 변수와 사전 조회',
    '같은 SQL을 값만 바꿔 실행하고 테이블 구조를 조사한다',
    [
      X(
        '숫자 바인드',
        'VARIABLE · EXEC · PRINT · :v',
        'SQL*Plus 형식으로 변수를 만들고 값을 할당한 뒤 SQL에서 콜론으로 참조합니다. 각 명령을 따로 실행하세요.',
        ['변수 확인|숫자 바인드 v를 선언하고 1을 대입한 뒤 PRINT로 출력하세요.', [bound, 'PRINT v']],
        [
          '바인드로 주문 찾기|숫자 변수 v에 1을 대입하고 :v인 회원의 주문 id와 금액을 id 순 조회하세요.',
          [bound, seek],
          null,
          /:v\b/i,
        ],
        [
          '조회 재사용|숫자 변수 v에 1을 넣어 회원의 주문 id와 금액을 id 순 조회한 뒤 2로 바꾸고 동일 SQL을 반복하세요.',
          [bound, seek, 'EXEC :v := 2', seek],
          null,
          /:v\b/i,
        ],
      ),
      X(
        '문자 바인드',
        'VARCHAR2 · EXECUTE · 바인드 조회',
        '따옴표도 값의 일부로 전달합니다. 문자열로 SQL을 조립하는 과정과 구별하세요.',
        ...[
          ['결제 건수', 'paid'],
          ['취소 건수', 'cancelled'],
          ['따옴표 포함 값', "can'cel"],
        ].map(([t, status], i) => [
          t +
            '|VARCHAR2(20) 변수 st를 만들고 ' +
            status +
            ' 값을 넣어 해당 상태인 주문 수를 :st로 조회하세요.' +
            (i === 2 ? ' 이후 pending으로 바꿔 다시 조회하세요.' : ''),
          [
            'VARIABLE st VARCHAR2(20)',
            "EXEC :st := '" + status.replaceAll("'", "''") + "'",
            'SELECT COUNT(*) FROM orders WHERE status=:st',
            ...(i === 2 ? ["EXEC :st := 'pending'", 'SELECT COUNT(*) FROM orders WHERE status=:st'] : []),
          ],
          null,
          /:st\b/i,
        ]),
      ),
      R(
        '데이터 사전',
        'DESC · USER_TABLES · USER_TAB_COLUMNS',
        '따옴표 없이 만든 객체는 데이터 사전에서 대문자 이름으로 찾습니다. COLUMN_ID는 열 순서입니다.',
        ['컬럼 확인|DESC로 orders의 열과 자료형을 확인하세요.', 'DESC orders', 'DESC users'],
        [
          '계좌 열 순서|USER_TAB_COLUMNS에서 ACCOUNTS의 열 이름과 자료형을 열 순서로 조회하세요.',
          dict('ACCOUNTS', 'column_name,data_type'),
          dict('USERS'),
          /USER_TAB_COLUMNS/i,
        ],
        [
          '새 객체 비교|notes(id NUMBER 기본키, body VARCHAR2(60) 필수)를 만들고 USER_TABLES에서 NOTES 이름만 확인한 뒤 열 이름과 NULLABLE을 열 순서로 조회하세요.',
          [
            notes,
            select('table_name', "user_tables WHERE table_name='NOTES'"),
            dict('NOTES', 'column_name,nullable'),
          ],
          null,
          /USER_TABLES/i,
        ],
      ),
    ],
  ],
  [
    '중급',
    '시퀀스와 멱등 적재',
    '발급 번호와 업무 식별자를 구분하고 재실행을 검증한다',
    [
      X(
        '번호 발급',
        'CREATE SEQUENCE · NEXTVAL · CURRVAL',
        '시퀀스 값은 커밋과 독립적으로 소비됩니다. CURRVAL은 해당 세션에서 값을 먼저 발급해야 사용합니다.',
        ...['현재 번호', '롤백 후 다음 번호', '세션별 마지막 번호'].map((t, i) => [
          t +
            '|ticket_seq를 100부터 5씩 증가하도록 NOCACHE로 만드세요. NEXTVAL을 조회한 뒤 ' +
            [
              '같은 세션 CURRVAL을 조회하세요.',
              '롤백하고 NEXTVAL을 다시 조회하세요.',
              'B에서 NEXTVAL을 조회하고 A에서 CURRVAL을 확인하세요.',
            ][i],
          [createSeq, next, ...[[curr], [rollback, next], [b, next, a, curr]][i]],
        ]),
      ),
      X(
        '키로 삽입',
        'NEXTVAL · INSERT · USER_SEQUENCES',
        '시퀀스에 빈 번호가 생길 수 있습니다. 행 수와 번호를 동일하게 해석하지 마세요.',
        ...['행과 키 조회', '취소 후 재등록', '시퀀스 속성 검사'].map((t, i) => [
          t +
            '|notes(id NUMBER 기본키, body VARCHAR2(60) 필수)를 만들고 ticket_seq를 100부터 5씩 증가하도록 NOCACHE로 만드세요. NEXTVAL과 draft를 삽입하고 ' +
            [
              '커밋 후 notes 전체를 조회하세요.',
              '롤백 후 같은 삽입을 반복해 커밋하고 notes 전체를 조회하세요.',
              '커밋 후 USER_SEQUENCES에서 이름과 증가 폭을 조회하세요.',
            ][i],
          [
            notes,
            createSeq,
            newNote,
            ...(i === 1 ? [rollback, newNote] : []),
            commit,
            i === 2 ? 'SELECT sequence_name,increment_by FROM user_sequences' : 'SELECT * FROM notes',
          ],
          null,
          /NEXTVAL/i,
        ]),
      ),
      X(
        '재처리 가능한 MERGE',
        'MERGE INTO · WHEN MATCHED · WHEN NOT MATCHED',
        '증분을 반복해 더하는 요청과 목표 수량으로 맞추는 요청은 재처리 결과가 다릅니다.',
        ...['절대 수량 반영', '중복 전송 검증', '신상품 재전송'].map((t, i) => {
          const cmd = i === 2 ? importStock.replace("'Pen'", "'Ink'") : importStock
          return [
            t +
              '|DUAL에서 (20, ' +
              (i === 2 ? 'Ink' : 'Pen') +
              ', 15, 3)을 받아 상품명으로 MERGE하세요. 일치하면 재고를 3으로 설정하고 없으면 전 열을 삽입하세요. ' +
              (i ? '같은 MERGE를 한 번 더 하고 ' : '') +
              '커밋한 뒤 상품 전체를 id 순으로 확인하세요.',
            [cmd, ...(i ? [cmd] : []), commit, products + byID],
            [mergeStock(), commit, products + byID],
            /\bMERGE\b/i,
          ]
        }),
      ),
    ],
  ],
  [
    '고급',
    '계층 조회와 보고서 순서',
    '행 제한과 계층 탐색의 평가 순서를 구분한다',
    [
      R(
        '상위 행 선택',
        'ROWNUM · 인라인 뷰 · FETCH FIRST',
        '먼저 인라인 뷰에서 정렬한 다음 바깥쪽 ROWNUM으로 개수를 제한합니다. 동률은 id로 풉니다.',
        ...['고액순 두 건', '결제 상위 세 건', '가장 최근 대기 건'].map((t, i) => [
          t +
            '|' +
            [
              '전체 주문에서 고액순으로 두 건',
              'paid 주문에서 고액순으로 세 건',
              'pending 주문에서 주문일이 최신인 한 건',
            ][i] +
            '의 id와 금액을 조회하세요. 동률은 id 오름차순이며 바깥에서 ROWNUM을 사용하세요.',
          'SELECT id,amount FROM (SELECT id,amount FROM orders' +
            ['', paid, " WHERE status='pending'"][i] +
            ' ORDER BY ' +
            (i === 2 ? 'ordered_at' : 'amount') +
            ' DESC,id) WHERE ROWNUM<=' +
            [2, 3, 1][i],
          orders,
          /\bROWNUM\b/i,
        ]),
      ),
      R(
        '순서 있는 목록',
        'LISTAGG · WITHIN GROUP · ORDER BY',
        '목록 안의 순서와 그룹 간 순서를 각각 지정합니다.',
        [
          '이름 목록|LISTAGG로 전체 회원 이름을 이름 오름차순으로 쉼표만 넣어 한 칸에 모으세요.',
          select("LISTAGG(name,',') WITHIN GROUP (ORDER BY name)", 'users'),
          names,
          /LISTAGG/i,
        ],
        [
          '도시별 목록|도시가 있는 회원만 도시와 이름 목록을 도시 순으로 표시하세요. 이름은 역순으로 정렬하고 / 로 연결하세요. 공백은 넣지 마세요.',
          select(
            "city,LISTAGG(name,'/') WITHIN GROUP (ORDER BY name DESC)",
            'users WHERE city IS NOT NULL GROUP BY city ORDER BY city',
          ),
          cities,
          /LISTAGG/i,
        ],
        [
          '결제 이력 묶기|paid 주문을 회원별로 묶어 회원 id와 최신일순 주문 id 목록을 회원 id 순으로 출력하세요. 같은 날은 주문 id 역순이고 구분자는 쉼표입니다.',
          select(
            "user_id,LISTAGG(id,',') WITHIN GROUP (ORDER BY ordered_at DESC,id DESC)",
            'orders' + paid + group + ' ORDER BY user_id',
          ),
          orders,
          /LISTAGG/i,
        ],
      ),
      R(
        '계층 탐색',
        'LEVEL · CONNECT BY · START WITH · NOCYCLE',
        'LEVEL은 시작 행을 1로 셉니다. PRIOR가 붙은 열은 부모 행을 가리킵니다.',
        [
          '일련번호 생성|DUAL과 CONNECT BY로 LEVEL 1부터 5까지를 출력하세요.',
          select('LEVEL', 'dual CONNECT BY LEVEL<=5'),
          select('1'),
          /CONNECT\s+BY/i,
        ],
        [
          '시작점 지정|waits에서 waiter A로 시작해 holder가 다음 waiter인 경로를 NOCYCLE로 찾고 LEVEL, waiter, holder를 깊이순 조회하세요.',
          select(
            'LEVEL,waiter,holder',
            "waits START WITH waiter='A' CONNECT BY NOCYCLE PRIOR holder=waiter ORDER BY LEVEL",
          ),
          'SELECT * FROM waits',
          /START\s+WITH/i,
        ],
        [
          '역방향 추적|waits에서 holder C에서 시작해 현재 waiter를 holder로 가진 행으로 거슬러 가세요. NOCYCLE로 LEVEL, waiter를 깊이순으로 조회하세요.',
          select(
            'LEVEL,waiter',
            "waits START WITH holder='C' CONNECT BY NOCYCLE PRIOR waiter=holder ORDER BY LEVEL",
          ),
          'SELECT * FROM waits',
          /PRIOR\s+waiter/i,
        ],
      ),
    ],
  ],
  [
    '중급',
    'PL/SQL 익명 블록',
    '지역 변수와 단건 조회, 분기 결과를 출력한다',
    [
      R(
        '변수 연산',
        'DECLARE · NUMBER · := · DBMS_OUTPUT.PUT_LINE',
        '지역 변수는 선언부에서 만들고 BEGIN과 END 사이에서 사용합니다. 블록 안의 각 문장 끝에는 세미콜론을 붙입니다.',
        ...['단가 환산', '수수료 차감', '복합 반올림'].map((t, i) => [
          t +
            '|NUMBER 변수 v를 150으로 초기화하세요. ' +
            ['2배로 바꿔', '5를 빼고', '0.125를 곱해 소수 첫째 자리 반올림 후'][i] +
            ' v에 다시 대입하고 DBMS_OUTPUT으로 출력하세요.',
          block('v := ' + ['v*2', 'v-5', 'ROUND(v*0.125,1)'][i] + '; ' + out('v'), 'v NUMBER := 150'),
          block(out('150')),
          /DECLARE[\s\S]+v\s*:=/i,
        ]),
      ),
      R(
        '단건 조회',
        'SELECT INTO · %TYPE · DBMS_OUTPUT',
        '열의 자료형을 %TYPE으로 참조하세요. 단건 SELECT INTO는 결과가 없거나 여러 행이면 예외가 납니다.',
        [
          '계좌 잔액 변수|accounts.balance%TYPE 변수로 1번 잔액을 SELECT INTO하고 출력하세요.',
          lookup('balance', 'accounts', 'id=1'),
          lookup('balance', 'accounts', 'id=2'),
          /%TYPE/i,
        ],
        [
          '상품 가치 계산|products.price%TYPE 변수에 2번 상품의 가격을 조회해 넣고 5배를 출력하세요.',
          lookup('price', 'products', 'id=2', out('v*5')),
          lookup('price', 'products', 'id=2'),
          /%TYPE/i,
        ],
        [
          '두 열 받기|2번 계좌 id와 잔액을 각각 %TYPE 변수에 단번에 조회해 넣으세요. id, 잔액 순으로 각각 한 줄씩 출력하세요.',
          block(
            'SELECT id,balance INTO k,v FROM accounts WHERE id=2; ' + out('k') + out('v'),
            'k accounts.id%TYPE; v accounts.balance%TYPE',
          ),
          lookup('balance', 'accounts', 'id=2'),
          /%TYPE/i,
        ],
      ),
      R(
        '조건별 처리',
        'IF · THEN · ELSE · END IF',
        '조회한 값을 경계값과 비교합니다. 같은 금액일 때 통과하는 조건인지 확인하세요.',
        ...[100, 120, 200].map((n, i) => [
          ['경계 포함', '표본별 판정', '한도 초과'][i] +
            '|3번 계좌 잔액을 SELECT INTO로 조회하고 IF로 ' +
            n +
            ' 이상이면 OK, 아니면 LOW를 출력하세요.',
          lookup('balance', 'accounts', 'id=3', conditional('v>=' + n, 'OK', 'LOW')),
          lookup('balance', 'accounts', 'id=3', conditional('v<' + n, 'OK', 'LOW')),
          /\bIF\b/i,
        ]),
      ),
    ],
  ],
  [
    '고급',
    'PL/SQL 반복과 예외',
    '여러 행을 처리하고 구체적인 예외를 구별한다',
    [
      R(
        '수치 반복',
        'FOR · IN · LOOP · END LOOP',
        '반복 인덱스는 FOR 문에서 자동으로 선언되고 양 끝값이 모두 포함됩니다.',
        ...['연속 출력', '짝수 변환', '누적 합'].map((t, i) => [
          t +
            '|수치 FOR로 1부터 4까지 반복해 ' +
            [
              '각 수를 한 줄씩 출력하세요.',
              '각 수의 두 배를 한 줄씩 출력하세요.',
              '합계 변수에 더한 뒤 최종 합만 출력하세요.',
            ][i],
          block(
            'FOR i IN 1..4 LOOP ' +
              [out('i'), out('i*2'), 'v := v+i;'][i] +
              ' END LOOP; ' +
              (i === 2 ? out('v') : ''),
            i === 2 ? 'v NUMBER := 0' : '',
          ),
          block(out('1')),
          /\bFOR\s+\w+\s+IN\s+1\s*\.\./i,
        ]),
      ),
      R(
        '커서 FOR 루프',
        'FOR r IN (SELECT …) LOOP · r.열',
        '커서 행을 레코드로 받아 각 열을 사용합니다. 출력 순서가 필요하면 조회문에 정렬을 지정합니다.',
        [
          '레코드 출력|커서 FOR 루프로 계좌 id 순으로 각 잔액을 한 줄씩 출력하세요.',
          block('FOR r IN (' + balances + ') LOOP ' + out('r.balance') + ' END LOOP;'),
          block(out('0')),
          /IN\s*\(\s*SELECT/i,
        ],
        [
          '대상 선별|커서 FOR 루프로 paid 주문 id를 금액 역순, 동률은 id 순으로 한 줄씩 출력하세요.',
          block(
            "FOR r IN (SELECT id FROM orders WHERE status='paid' ORDER BY amount DESC,id) LOOP " +
              out('r.id') +
              ' END LOOP;',
          ),
          block(out('0')),
          /IN\s*\(\s*SELECT/i,
        ],
        [
          '계좌 합산|커서 FOR 루프에서 모든 잔액을 변수에 누적한 뒤 총합만 출력하세요.',
          block(
            'FOR r IN (SELECT balance FROM accounts) LOOP v := v+r.balance; END LOOP; ' + out('v'),
            'v NUMBER := 0',
          ),
          block(out('0')),
          /IN\s*\(\s*SELECT/i,
        ],
      ),
      R(
        '예외 구별',
        'EXCEPTION · NO_DATA_FOUND · TOO_MANY_ROWS · DUP_VAL_ON_INDEX',
        '발생 가능한 예외의 이름을 지정하고 각각 의미 있는 메시지를 남깁니다. 예외를 잡았을 때 이전 변경의 커밋 여부도 결정해야 합니다.',
        [
          '없는 계좌|99번 잔액을 단건 조회하고 NO_DATA_FOUND를 잡아 MISSING을 출력하세요.',
          lookup('balance', 'accounts', 'id=99', out('v'), message('NO_DATA_FOUND', 'MISSING')),
          block(out("'MISSING'")),
          /\bWHEN\s+NO_DATA_FOUND/i,
        ],
        [
          '여러 건 조회 오류|모든 계좌(id>0)의 잔액을 단일 변수로 조회하고 TOO_MANY_ROWS를 잡아 MANY를 출력하세요.',
          lookup('balance', 'accounts', 'id>0', out('v'), message('TOO_MANY_ROWS', 'MANY')),
          block(out("'MANY'")),
          /\bWHEN\s+TOO_MANY_ROWS/i,
        ],
        [
          '중복 등록 처리|계좌 (1,0)을 삽입하다 DUP_VAL_ON_INDEX가 나면 DUP를 출력하세요. 블록 밖에서 롤백하세요.',
          [block('INSERT INTO accounts VALUES(1,0);', '', message('DUP_VAL_ON_INDEX', 'DUP')), rollback],
          block(out("'DUP'")),
          /\bWHEN\s+DUP_VAL_ON_INDEX/i,
        ],
      ),
    ],
  ],
  [
    '고급',
    '업무 키와 DDL 경계',
    '자료형, 제약조건, 암시적 커밋을 실험한다',
    [
      X(
        '고정 소수점 저장',
        'NUMBER(p,s) · 정밀도 · ORA-01438',
        'NUMBER(5,2)는 소수점 왼쪽에 최대 세 자리를 허용합니다. 이 실습에서는 작은 금액만 다룹니다.',
        ...[12.346, -12.347, 1000].map((n, i) => [
          ['소수 반올림 저장', '음수 보정 금액', '자릿수 초과 거부'][i] +
            '|fees(id NUMBER 기본키, fee NUMBER(5,2) 필수)를 만들고 (1, ' +
            n +
            ')을 삽입하세요. ' +
            (i === 2 ? '정밀도 오류를 확인한 뒤 롤백하고' : '커밋하고') +
            ' fees 전체를 조회하세요.',
          [
            'CREATE TABLE fees(id NUMBER PRIMARY KEY, fee NUMBER(5,2) NOT NULL)',
            'INSERT INTO fees VALUES(1,' + n + ')',
            i === 2 ? rollback : commit,
            'SELECT * FROM fees',
          ],
        ]),
      ),
      X(
        '정규화와 참조',
        'PRIMARY KEY · UNIQUE · REFERENCES · USER_CONSTRAINTS',
        '중복 가능한 분류명을 별도 테이블로 분리하고 참조 키를 저장합니다. P는 기본키, R은 참조 제약을 뜻합니다.',
        ...['분류코드 분리', '없는 코드 거절', '연결 제약 확인'].map((t, i) => [
          t +
            '|tags(id NUMBER 기본키, label VARCHAR2(60) 필수·유일)를 만들고 links(id NUMBER 기본키, tag_id NUMBER로 tags.id 참조)를 만드세요. tags에 (1,VIP)를 넣고 ' +
            [
              'links에 (2,1)을 등록해 함께 커밋하세요.',
              'links에 (2,9)를 시도해 참조 오류 후 전체 롤백하세요.',
              'links에 (2,1)을 넣어 커밋하고 USER_CONSTRAINTS에서 LINKS의 제약 유형과 상태를 유형순으로 조회하세요.',
            ][i],
          [
            tags,
            'CREATE TABLE links(id NUMBER PRIMARY KEY, tag_id NUMBER REFERENCES tags(id))',
            "INSERT INTO tags VALUES(1,'VIP')",
            'INSERT INTO links VALUES(2,' + (i === 1 ? 9 : 1) + ')',
            i === 1 ? rollback : commit,
            ...(i === 2
              ? [
                  "SELECT constraint_type,status FROM user_constraints WHERE table_name='LINKS' ORDER BY constraint_type",
                ]
              : []),
          ],
        ]),
      ),
      X(
        '암시적 커밋',
        'CREATE TABLE · CREATE INDEX · TRUNCATE TABLE · ROLLBACK',
        'DDL 실행 전에는 진행 중인 변경이 커밋됩니다. DDL과 업무 데이터 변경을 한 트랜잭션으로 취소할 수 있다고 가정하지 마세요.',
        [
          '생성 전 변경|1번 계좌에서 50을 빼고 notes(id NUMBER 기본키, body VARCHAR2(60) 필수)를 만드세요. 롤백 후 1번 잔액만 확인하세요.',
          [debit, notes, rollback, amount1],
        ],
        [
          '인덱스 전후|1번에서 50 차감 후 orders에 ix_user(user_id)를 만드세요. 2번에 50을 더하고 롤백 후 전체 계좌 id와 잔액을 id 순 조회하세요.',
          [debit, idx, deposit, rollback, balances],
        ],
        [
          '비우기와 복구|notes(id NUMBER 기본키, body VARCHAR2(60) 필수)를 만들고 (1,draft)를 삽입하세요. TRUNCATE TABLE 후 롤백하고 남은 행 수를 확인하세요.',
          [
            notes,
            "INSERT INTO notes VALUES(1,'draft')",
            'TRUNCATE TABLE notes',
            rollback,
            'SELECT COUNT(*) FROM notes',
          ],
        ],
      ),
    ],
  ],
  [
    '고급',
    '읽기 일관성과 작업 분배',
    '트랜잭션 단위의 읽기와 경합 처리 전략을 비교한다',
    [
      X(
        '읽기 전용 스냅샷',
        'SET TRANSACTION READ ONLY · COMMIT · ORA-01456',
        '시작 시점을 기준으로 일관된 조회가 필요할 때 읽기 전용 트랜잭션을 사용합니다.',
        [
          '조회 전용 시작|READ ONLY로 트랜잭션을 시작하고 전체 잔액 합계만 조회한 뒤 커밋하세요.',
          [only, sumBalance, commit],
        ],
        [
          '쓰기 시도 거부|READ ONLY로 시작하고 1번에서 50 차감을 시도해 실패한 뒤 롤백하고 1번 잔액을 조회하세요.',
          [only, debit, rollback, amount1],
        ],
        [
          '마감 도중 커밋|A가 READ ONLY로 시작해 1번 잔액을 조회하세요. B가 1번에서 50을 빼고 커밋한 뒤 A로 돌아와 같은 조회를 커밋 전과 후에 한 번씩 실행하세요.',
          [only, amount1, b, debit, commit, a, amount1, commit, amount1],
        ],
      ),
      X(
        '경합 건너뛰기',
        'FOR UPDATE NOWAIT · SKIP LOCKED',
        'SKIP LOCKED는 다른 작업자가 잠근 행을 제외합니다. 전체 건수 확인 용도로 사용하면 일부가 빠집니다.',
        ...['첫 작업자 점유', '여러 행 점유', '해제 후 재수집'].map((t, i) => [
          t +
            '|A에서 ' +
            (i === 1 ? '1번, 2번 순으로 각각' : '1번') +
            ' 잔액을 FOR UPDATE NOWAIT로 조회하세요. B에서 SKIP LOCKED로 전체 계좌 id와 잔액을 id 순으로 잠금 조회하고 커밋하세요. A에서 롤백하세요.' +
            (i === 2 ? ' B에서 같은 SKIP LOCKED 조회와 커밋을 반복하세요.' : ''),
          [
            lock1,
            ...(i === 1 ? [lock2] : []),
            b,
            byPart,
            commit,
            a,
            rollback,
            ...(i === 2 ? [b, byPart, commit] : []),
          ],
          null,
          /SKIP\s+LOCKED/i,
        ]),
      ),
      X(
        '낙관적 변경',
        'UPDATE WHERE · SQL%ROWCOUNT · 재조회',
        '처음 읽은 값이 유지되는지 변경 시 다시 검사합니다. 실패 시 최신 값을 확인하고 업무 조건을 다시 검사합니다.',
        ...['조건 충족', '선행 출금 감지', '최신값으로 재시도'].map((t, i) => {
          const op = 'UPDATE accounts SET balance=balance-10 WHERE id=1 AND balance='
          return [
            t +
              '|A에서 1번 잔액을 읽으세요. ' +
              (i ? 'B가 1번에서 50을 빼고 커밋한 뒤 A로 돌아오세요. ' : '') +
              'A가 1번 잔액이 500일 때만 10을 빼고 같은 블록에서 SQL%ROWCOUNT를 출력하세요. ' +
              (i === 2 ? '1번 잔액을 다시 읽고 450일 때만 같은 차감과 행 수 출력을 반복하세요. ' : '') +
              '커밋하세요.',
            [
              amount1,
              ...(i ? [b, debit, commit, a] : []),
              showChanged(op + 500),
              ...(i === 2 ? [amount1, showChanged(op + 450)] : []),
              commit,
            ],
            null,
            /SQL%ROWCOUNT/i,
          ]
        }),
      ),
    ],
  ],
  [
    '중급',
    '분개장과 차대 검증',
    '거래 한 건과 분개 한 줄의 집계 단위를 구분한다',
    [
      F(
        '분개 단위',
        'ledger · tx · leg · COUNT DISTINCT',
        'tx는 거래 번호이고 leg는 거래 안의 순번입니다. 한 거래를 여러 줄에 기록해도 거래 수는 한 번만 셉니다.',
        [
          '거래 건수와 행 수|ledger의 고유 거래 수와 전체 분개 행 수를 차례로 반환하세요.',
          select('COUNT(DISTINCT tx),COUNT(*)', 'ledger'),
          select('COUNT(*)', 'ledger'),
        ],
        [
          '차변 합계|차변(D)의 계좌 id와 금액 합계를 계좌순으로 조회하세요.',
          'SELECT account_id,SUM(amount)' + debits + ' GROUP BY account_id ORDER BY account_id',
          select('account_id,SUM(amount)', 'ledger GROUP BY account_id'),
        ],
        [
          '한쪽 분개만 있는 거래|차변과 대변 중 한쪽만 있는 거래 번호와 분개 수를 거래순으로 조회하세요.',
          'SELECT tx,COUNT(*)' + ledgerByTx + ' HAVING COUNT(DISTINCT side)=1 ORDER BY tx',
          'SELECT tx,COUNT(*)' + ledgerByTx,
        ],
      ),
      F(
        '차대 균형',
        'SUM · CASE · HAVING · 차변 · 대변',
        '거래별 차변 합에서 대변 합을 뺍니다. 서로 다른 거래에서 같은 크기의 오류가 상쇄되지 않도록 개별적으로 판정합니다.',
        [
          '거래별 차액|모든 거래의 번호와 차변 합 빼기 대변 합을 거래순 조회하세요.',
          'SELECT tx,' + delta + ledgerByTx + ' ORDER BY tx',
          imbalance,
        ],
        [
          '불일치 선별|차변 합과 대변 합이 다른 거래만 거래 번호와 차변에서 대변을 뺀 차액을 거래순으로 구하세요.',
          imbalance,
          'SELECT tx,SUM(amount)' + ledgerByTx,
        ],
        [
          '불일치 규모|거래별 차액이 0이 아닌 거래 수와 그 차액 절댓값의 합을 한 행으로 구하세요.',
          select(
            'COUNT(*),SUM(ABS(diff))',
            '(SELECT tx,' + delta + ' diff' + ledgerByTx + ' HAVING ' + delta + '<>0)',
          ),
          imbalance,
        ],
      ),
      F(
        '계좌별 흐름',
        'DECODE · GROUP BY · 분석 함수',
        '여기서는 계좌 잔액 증감을 대변 입금 양수, 차변 출금 음수로 계산합니다. 거래 균형 검증의 부호와 구분하세요.',
        ...['순증감', '차변과 대변 분리', '계좌별 누적'].map((t, i) => [
          t +
            '|' +
            [
              '계좌 id와 대변 합에서 차변 합을 뺀 순증감을 계좌순으로 구하세요.',
              '계좌 id, 차변 합, 대변 합을 계좌순으로 구하세요. 없는 쪽은 0입니다.',
              '계좌별로 tx, leg 순으로 대변 양수와 차변 음수의 누적 증감을 구하세요. 계좌 id, tx, leg, 누적값을 계좌와 tx, leg 순으로 조회하세요.',
            ][i],
          [
            "SELECT account_id,SUM(DECODE(side,'C',amount,-amount)) FROM ledger GROUP BY account_id ORDER BY account_id",
            "SELECT account_id,SUM(DECODE(side,'D',amount,0)),SUM(DECODE(side,'C',amount,0)) FROM ledger GROUP BY account_id ORDER BY account_id",
            "SELECT account_id,tx,leg,SUM(DECODE(side,'C',amount,-amount)) OVER(PARTITION BY account_id ORDER BY tx,leg ROWS UNBOUNDED PRECEDING) FROM ledger ORDER BY account_id,tx,leg",
          ][i],
          select('account_id,amount', 'ledger'),
        ]),
      ),
    ],
  ],
  [
    '고급',
    '원장과 외부 명세 대사',
    '배치와 참조키를 기준으로 금액 차이와 양쪽 누락을 분리한다',
    [
      F(
        '참조키와 중복',
        'incoming · COUNT · ROW_NUMBER',
        'incoming은 여러 배치에서 같은 참조키를 받을 수 있습니다. 배치별 자료와 최신 한 건을 구별하세요.',
        [
          '배치별 검산|수신 자료의 배치 id와 건수, 금액 합을 배치순으로 조회하세요.',
          select('batch_id,COUNT(*),SUM(amount)', 'incoming GROUP BY batch_id ORDER BY batch_id'),
          select('*', 'incoming'),
        ],
        [
          '재수신된 참조키|전체 수신 내역에서 두 번 이상 수신된 ref와 횟수를 ref 순으로 조회하세요.',
          select('ref,COUNT(*)', 'incoming GROUP BY ref HAVING COUNT(*)>=2 ORDER BY ref'),
          select('ref', 'incoming'),
        ],
        [
          '마지막 배치 채택|ROW_NUMBER로 ref별 가장 큰 배치 한 건만 남겨 ref, 금액, 배치 id를 ref 순 조회하세요. 표본의 배치 안에서는 ref가 유일합니다.',
          select(
            'ref,amount,batch_id',
            '(SELECT i.*,ROW_NUMBER() OVER(PARTITION BY ref ORDER BY batch_id DESC) rn FROM incoming i) WHERE rn=1 ORDER BY ref',
          ),
          select('*', 'incoming'),
          /ROW_NUMBER/i,
        ],
      ),
      F(
        '금액 차이',
        'JOIN · ref · 배치 대사',
        '차변 한 행과 배치 1의 수신 한 행을 ref로 맞춥니다. 이 표본의 ref별 차변은 한 행입니다.',
        ...['양쪽 금액 보기', '차이만 추출', '일치 합계'].map((t, i) => [
          t +
            '|원장 차변과 배치 1을 ref로 연결해 ' +
            [
              'ref, 차변 금액, 수신 금액을 ref 순으로 조회하세요.',
              '금액이 다른 ref와 수신액에서 차변을 뺀 차액을 ref 순으로 조회하세요.',
              '금액이 같은 건의 수와 수신액 합만 조회하세요.',
            ][i],
          [
            'SELECT l.ref,l.amount,i.amount' + compareRefs + ' ORDER BY l.ref',
            'SELECT l.ref,i.amount-l.amount' + compareRefs + ' AND i.amount<>l.amount ORDER BY l.ref',
            'SELECT COUNT(*),SUM(i.amount)' + compareRefs + ' AND i.amount=l.amount',
          ][i],
          select('*', 'incoming'),
        ]),
      ),
      F(
        '누락 방향',
        'NOT EXISTS · MINUS · FULL OUTER JOIN',
        '내부 조인은 한쪽만 있는 행을 숨깁니다. 원장에만 있는 경우와 수신에만 있는 경우를 따로 확인합니다.',
        [
          '외부 누락|전체 원장 차변 ref 중 수신 배치 1에 없는 ref만 MINUS로 조회하세요.',
          'SELECT ref' + debits + ' MINUS SELECT ref FROM incoming WHERE batch_id=1',
          'SELECT ref' + debits,
          /\bMINUS\b/i,
        ],
        [
          '내부 누락|배치 1 중 원장 차변이 없는 ref와 수신액을 NOT EXISTS로 조회하세요.',
          select(
            'ref,amount',
            "incoming i WHERE batch_id=1 AND NOT EXISTS(SELECT 1 FROM ledger l WHERE l.ref=i.ref AND l.side='D')",
          ),
          select('*', 'incoming'),
          /NOT\s+EXISTS/i,
        ],
        [
          '불일치 보고서|FULL OUTER JOIN으로 전체 차변과 배치 1을 ref로 연결해 누락 또는 금액 차이가 있는 ref, 차변액, 수신액을 ref 순으로 구하세요. 없는 금액은 NULL입니다.',
          'SELECT COALESCE(l.ref,i.ref),l.amount,i.amount FROM (SELECT ref,amount' +
            debits +
            ') l FULL OUTER JOIN (SELECT ref,amount FROM incoming WHERE batch_id=1) i ON l.ref=i.ref WHERE l.ref IS NULL OR i.ref IS NULL OR l.amount<>i.amount ORDER BY 1',
          'SELECT l.ref,l.amount,i.amount' + compareRefs,
          /FULL\s+(OUTER\s+)?JOIN/i,
        ],
      ),
    ],
  ],
  [
    '고급',
    '일 마감과 배치 재개',
    '기준 시각과 마지막 처리 키로 작업 범위를 정한다',
    [
      F(
        '마감일 범위',
        'booked_at · TRUNC · DATE · SUM',
        '시작일을 포함하고 다음 날 0시를 제외하는 범위로 마감 대상을 정합니다.',
        ...['하루 마감', '월간 검산', '후속 월 분리'].map((t, i) => [
          t +
            '|' +
            ['2025-03-03 하루', '2025년 3월 전체', '2025-03-04부터 4월 1일까지 양 끝 날짜를 포함한 기간'][
              i
            ] +
            '의 차변만 일자별로 묶어 일자, 건수, 금액 합을 날짜순으로 구하세요.',
          'SELECT TRUNC(booked_at),COUNT(*),SUM(amount)' +
            debits +
            " AND booked_at>=DATE '" +
            ['2025-03-03', '2025-03-01', '2025-03-04'][i] +
            "' AND booked_at<DATE '" +
            ['2025-03-04', '2025-04-01', '2025-04-02'][i] +
            "' GROUP BY TRUNC(booked_at) ORDER BY 1",
          select('*', 'ledger'),
        ]),
      ),
      F(
        '복합 키 재개',
        'tx · leg · FETCH NEXT · 키셋 페이지네이션',
        '한 거래의 분개가 두 페이지에 걸칠 수 있습니다. 마지막으로 처리한 거래와 분개 순번을 함께 저장합니다.',
        ...[
          [1, 1, 2],
          [1, 2, 3],
          [3, 1, 4],
        ].map(([tx, leg, n], i) => [
          ['중간 행 재개', '거래 경계 재개', '마지막 페이지'][i] +
            '|마지막 처리 키 (tx,leg)가 (' +
            tx +
            ',' +
            leg +
            ')입니다. 바로 다음부터 최대 ' +
            n +
            '개의 tx, leg, 금액을 tx와 leg 순으로 조회하세요.',
          select(
            'tx,leg,amount',
            'ledger WHERE tx>' +
              tx +
              ' OR (tx=' +
              tx +
              ' AND leg>' +
              leg +
              ') ORDER BY tx,leg FETCH FIRST ' +
              n +
              ' ROWS ONLY',
          ),
          select('tx,leg,amount', 'ledger ORDER BY tx,leg'),
        ]),
      ),
      F(
        '마감 추이',
        'LAG · SUM OVER · ROWS BETWEEN',
        '하루 단위로 먼저 합산하고 결과 행 사이의 변화를 분석합니다. 여기서 전일은 직전 데이터가 있는 날입니다.',
        ...['직전 합계', '누적 차변', '두 영업일 합산'].map((t, i) => [
          t +
            '|차변을 booked_at 날짜별로 합산하고 날짜와 일 합계, ' +
            ['직전 일 합계(첫 행은 0)', '처음부터의 누적 합', '직전 일과 당일의 합(첫 행은 당일만)'][i] +
            '을 날짜순으로 조회하세요.',
          select(
            'd,total,' +
              [
                'LAG(total,1,0) OVER(ORDER BY d)',
                'SUM(total) OVER(ORDER BY d ROWS UNBOUNDED PRECEDING)',
                'SUM(total) OVER(ORDER BY d ROWS BETWEEN 1 PRECEDING AND CURRENT ROW)',
              ][i],
            '(SELECT TRUNC(booked_at) d,SUM(amount) total' +
              debits +
              ' GROUP BY TRUNC(booked_at)) ORDER BY d',
          ),
          select('booked_at,amount', 'ledger'),
          /\bOVER\b/i,
        ]),
      ),
    ],
  ],
  [
    '중급',
    '최소 조회와 감사 자료',
    '필요한 열과 집계 단위를 선택하고 원문 노출을 줄인다',
    [
      F(
        '식별값 가리기',
        'SUBSTR · RPAD · INSTR · NVL2',
        '실습 데이터에서 식별값 일부만 표시합니다. 화면 가리기만으로 저장 자료의 접근이 통제되지는 않습니다.',
        [
          '회원명 축약|회원 id와 이름 첫 글자에 **를 붙인 표시값을 id 순으로 조회하세요.',
          fromUsers("SUBSTR(name,1,1)||'**'"),
          names,
        ],
        [
          '이메일 도메인만|회원 id와 이메일에서 @ 뒤의 도메인만 id 순으로 구하세요. 이메일이 없으면 NULL입니다.',
          fromUsers("SUBSTR(email,INSTR(email,'@')+1)"),
          fromUsers('email'),
        ],
        [
          '연락처 최소 표시|회원 id와 이메일의 첫 글자, ***, @부터 끝까지를 붙인 한 열을 id 순으로 구하세요. 이메일이 없으면 NONE입니다.',
          fromUsers("NVL2(email,SUBSTR(email,1,1)||'***'||SUBSTR(email,INSTR(email,'@')),'NONE')"),
          fromUsers('email'),
        ],
      ),
      F(
        '보고용 뷰',
        'CREATE VIEW · USER_VIEWS · USER_TAB_COLUMNS',
        '뷰가 노출하는 열을 제한하고 정의한 객체를 확인합니다. 실제 권한 부여는 별도 단계입니다.',
        ...['공개 열 제한', '명세 확인', '집계로 축소'].map((t, i) => {
          const ddl =
            'CREATE VIEW audit_v AS ' +
            (i === 2
              ? 'SELECT tx,COUNT(*) AS legs,SUM(amount) AS total FROM ledger GROUP BY tx'
              : 'SELECT tx,leg,side,amount FROM ledger')
          return [
            t +
              '|ledger로 audit_v 뷰를 만들되 ' +
              (i === 2
                ? 'tx별 tx, 분개 수 legs, 전체 금액 합 total만 포함하세요.'
                : 'tx, leg, side, amount만 포함하세요.') +
              [
                ' 뷰 전체를 tx, leg 순으로 조회하세요.',
                ' USER_VIEWS에서 이 뷰 이름만 확인하고 사전에서 열 이름을 열 순서로 조회하세요.',
                ' 뷰 전체를 tx 순으로 조회하세요.',
              ][i],
            [
              ddl,
              ...(i === 1
                ? ["SELECT view_name FROM user_views WHERE view_name='AUDIT_V'", dict('AUDIT_V')]
                : ['SELECT * FROM audit_v ORDER BY tx' + (i === 2 ? '' : ',leg')]),
            ],
          ]
        }),
      ),
      F(
        '점검 근거 추출',
        '집계 · HAVING · EXISTS · 거래 추적',
        '감사 대상이 되는 참조키와 금액만 제공하고 원문 이름과 이메일은 결과에서 제외합니다.',
        [
          '고액 건 필터|차변이 80 이상인 tx와 금액만 tx 순으로 조회하세요.',
          'SELECT tx,amount' + debits + ' AND amount>=80 ORDER BY tx',
          select('*', 'ledger'),
        ],
        [
          '재수신 근거|여러 배치에 걸쳐 수신된 ref와 최초, 최종 배치 id를 ref 순으로 조회하세요.',
          select(
            'ref,MIN(batch_id),MAX(batch_id)',
            'incoming GROUP BY ref HAVING COUNT(DISTINCT batch_id)>1 ORDER BY ref',
          ),
          select('*', 'incoming'),
        ],
        [
          '수정 대상 근거|차변 합과 대변 합이 다른 거래의 모든 분개에서 tx, leg, side, amount만 tx, leg 순으로 조회하세요.',
          select(
            'tx,leg,side,amount',
            'ledger WHERE tx IN (SELECT tx' + ledgerByTx + ' HAVING ' + delta + '<>0) ORDER BY tx,leg',
          ),
          imbalance,
        ],
      ),
    ],
  ],
  [
    '고급',
    '재처리와 보정 분개',
    '원거래를 보존하고 작업 중 오류를 분리한다',
    [
      FX(
        '중복 방지 키',
        'PRIMARY KEY · ORA-00001 · ROLLBACK TO',
        '같은 (tx,leg)로 다시 들어온 요청은 중복입니다. 충돌한 행을 무조건 덮어쓰면 원본이 달라질 수 있습니다.',
        ...['중복 차단', '다른 금액 충돌', '저장점까지만 복구'].map((t, i) => [
          t +
            '|ledger에 (5,1,1,D,50,2025-03-31,R5)를 넣고 ' +
            (i === 2 ? 'review를 저장하세요. ' : '') +
            '같은 키로 ' +
            (i ? '금액만 99로 바꿔' : '그대로') +
            ' 다시 넣어 오류를 확인하세요. ' +
            [
              '전체 롤백하세요.',
              '전체 롤백한 뒤 tx 5의 행 수를 확인하세요.',
              'review로 돌아가 (5,2,2,C,50,2025-03-31,R5)를 넣고 커밋하세요.',
            ][i],
          [
            postD,
            ...(i === 2 ? [save] : []),
            i ? posting(5, 1, 1, 'D', 99) : postD,
            ...[[rollback], [rollback, 'SELECT COUNT(*) FROM ledger WHERE tx=5'], [undo, postC, commit]][
              i
            ],
          ],
        ]),
      ),
      FX(
        '차액 보정',
        'INSERT · 합계 재검산 · 원본 유지',
        '승인된 보정이라는 가정 아래 기존 분개를 수정하지 않고 새 분개를 더해 차액을 없앱니다.',
        ...['한쪽 누락 보완', '차액만 보완', '보완 실험 취소'].map((t, i) => [
          t +
            '|' +
            (i === 0
              ? '(4,2,2,C,20,2025-03-31,R4)'
              : i === 1
                ? '(3,3,1,C,10,2025-03-31,R3)'
                : '(4,2,2,C,20,2025-03-31,R4)와 (3,3,1,C,10,2025-03-31,R3) 순서') +
            '로 분개를 추가하세요. 전체에서 불균형 거래 번호와 차변 빼기 대변 차액을 거래순으로 조회한 뒤 ' +
            (i === 2 ? '롤백하고 같은 조회를 반복하세요.' : '커밋하세요.'),
          [
            ...(i === 1 ? [] : [posting(4, 2, 2, 'C', 20)]),
            ...(i ? [posting(3, 3, 1, 'C', 10)] : []),
            imbalance,
            ...(i === 2 ? [rollback, imbalance] : [commit]),
          ],
        ]),
      ),
      FX(
        '상쇄 분개',
        '취소 거래 · 원장 보존 · 순증감',
        '1번 거래의 두 분개를 반대 방향으로 상쇄합니다. 원래 ref를 유지하고 취소 거래에 별도 번호를 줍니다.',
        ...['상쇄 후 확인', '가상 취소', '타 세션 검산'].map((t, i) => [
          t +
            '|거래 1 취소로 (6,1,1,C,120,2025-03-31,R1), (6,2,2,D,120,2025-03-31,R1)을 순서대로 넣고 ' +
            ['커밋하세요.', '롤백하세요.', '커밋하고 B로 전환하세요.'][i] +
            ' R1의 계좌별 id와 대변 합 빼기 차변 합을 계좌순으로 구하세요.',
          [
            posting(6, 1, 1, 'C', 120, 'R1'),
            posting(6, 2, 2, 'D', 120, 'R1'),
            i === 1 ? rollback : commit,
            ...(i === 2 ? [b] : []),
            "SELECT account_id,SUM(DECODE(side,'C',amount,-amount)) FROM ledger WHERE ref='R1' GROUP BY account_id ORDER BY account_id",
          ],
        ]),
      ),
    ],
  ],
  [
    '고급',
    '금융 이체와 장애 복구 종합',
    '출금 조건, 이체, 분개, 재검산을 끝까지 연결한다',
    [
      FX(
        '잔액 부족 처리',
        'SQL%ROWCOUNT · IF · RAISE_APPLICATION_ERROR',
        '조건부 출금이 0행이면 성공으로 처리하지 않습니다. 업무 오류를 별도로 알리고 호출자가 작업을 종료합니다.',
        ...[50, 100, 1000].map((n, i) => [
          ['출금 모의실행', '잔액 일치 경계', '한도 초과 오류'][i] +
            '|PL/SQL에서 3번 계좌의 잔액이 ' +
            n +
            ' 이상이면 ' +
            n +
            '을 빼세요. IF로 SQL%ROWCOUNT가 0이면 -20001, LOW 오류를 내고 아니면 OK를 출력하세요. 블록 밖에서 롤백하고 계좌 id와 잔액을 id 순으로 조회하세요.',
          [
            block(
              credit(3, -n) +
                ' AND balance>=' +
                n +
                "; IF SQL%ROWCOUNT=0 THEN RAISE_APPLICATION_ERROR(-20001,'LOW'); ELSE DBMS_OUTPUT.PUT_LINE('OK'); END IF;",
            ),
            rollback,
            balances,
          ],
          [credit(3, -n), rollback, balances],
          /SQL%ROWCOUNT/i,
        ]),
      ),
      FX(
        '전표와 이체 원자성',
        'ROLLBACK · SAVEPOINT · COMMIT · 분개 대사',
        '계좌와 분개를 같은 트랜잭션에서 처리하고 잘못된 계좌가 섞였을 때 양쪽에 남은 행을 확인합니다.',
        ...['정상 전표', '잘못된 대변', '대변 교정 후 확정'].map((t, i) => [
          t +
            '|1번에서 50 차감, 2번에 50 추가, ledger에 (5,1,1,D,50,2025-03-31,R5) 등록 순으로 실행하세요. ' +
            (i === 2 ? 'review를 저장하세요. ' : '') +
            '(5,2,' +
            (i ? 99 : 2) +
            ',C,50,2025-03-31,R5)를 시도하고 ' +
            [
              '커밋하세요.',
              '참조 오류 후 전체 롤백하세요.',
              '오류 후 review로 되돌려 계좌를 2로 고쳐 다시 삽입하고 커밋하세요.',
            ][i] +
            ' 전체 계좌 id와 잔액을 id 순으로 조회한 뒤 tx 5만 tx별로 묶어 tx와 차변 빼기 대변 합계를 확인하세요.',
          [
            debit,
            deposit,
            postD,
            ...(i === 2 ? [save] : []),
            i ? postBad : postC,
            ...(i === 2 ? [undo, postC] : []),
            i === 1 ? rollback : commit,
            balances,
            confirm5,
          ],
        ]),
      ),
      FX(
        '타 세션 사후 검증',
        '세션 전환 · COMMIT · SUM · COUNT · 원장 대사',
        '수신 응답만으로 반영 여부를 결정하지 않습니다. 커밋 경계를 넘어서 계좌 총액과 분개 상태를 대조합니다.',
        ...['검산 후 반영', '진행 중 조회', '중단 후 재개'].map((t, i) => [
          t +
            '|A에서 전체 잔액 합을 먼저 조회하세요. ' +
            (i === 2 ? '1번에서 50을 뺀 뒤 전체 롤백하세요. ' : '') +
            '1번 50 차감, 2번 50 입금 후 ledger에 (5,1,1,D,50,2025-03-31,R5), (5,2,2,C,50,2025-03-31,R5)를 순서대로 넣으세요. ' +
            (i ? 'B에서 tx 5의 행 수를 확인하고 A로 돌아오세요. ' : '') +
            '커밋 후 B에서 잔액 합, tx 5의 행 수, tx 5만 tx별로 묶은 tx와 차변 빼기 대변 합계를 차례로 확인하세요.',
          [
            sumBalance,
            ...(i === 2 ? [debit, rollback] : []),
            ...remit,
            ...(i ? [b, 'SELECT COUNT(*) FROM ledger WHERE tx=5', a] : []),
            commit,
            b,
            sumBalance,
            'SELECT COUNT(*) FROM ledger WHERE tx=5',
            confirm5,
          ],
        ]),
      ),
    ],
  ],
]
export function registerSQL() {
  return course({
    code: 'Q',
    name: 'sql',
    title: 'SQL · Oracle',
    desc: 'Oracle 19c 문법으로 조회하고 데이터를 변경합니다. PL/SQL, 행 잠금, 금융 원장 대사까지 실습하세요.',
    art: '<path class="solid" d="M48 30v62c0 26 100 26 100 0V30"/><path d="M48 51c0 26 100 26 100 0M48 73c0 26 100 26 100 0"/><ellipse class="paper" cx="98" cy="30" rx="50" ry="18"/><path d="M65 50h4m-4 23h4m-4 22h4"/>',
    start: sqlStart,
    levels,
    preserve: () => [],
    help: '<h3>Oracle 19c 문법 실습</h3><p>오프라인 호환 실습기입니다. SQLite 메모리 엔진과 실습용 Oracle 구문·세션 처리기를 사용합니다. 실제 Oracle 서버에 연결하지 않습니다. DESC 테이블명으로 열을 조회하고 SELECT 1 FROM dual로 시작할 수 있습니다. 값은 실습용입니다. SYSDATE는 2025-03-31입니다.</p><p>행 변경은 자동으로 트랜잭션을 시작합니다. COMMIT 또는 ROLLBACK으로 마치세요. DDL은 실행 전후 자동 커밋됩니다. 다른 세션은 별도 입력 .session A 또는 .session B로 전환합니다. 행 잠금 충돌은 기다리지 않고 알려줍니다. 실제 옵티마이저 비용, 서버 대기 시간이나 교착 감지를 측정하지 않습니다.</p><p>VARIABLE v NUMBER, EXEC :v := 1, PRINT v는 각각 한 번씩 실행하세요. PL/SQL은 익명 블록의 제한된 구문과 DBMS_OUTPUT을 지원합니다. 문장은 세미콜론으로 나누며 블록은 END;까지 한 번에 실행합니다. 입력 80회, 문장 140개, 결과 250행으로 제한됩니다. 별칭과 정렬 조건, 변경 범위, 다른 표본에서도 같은 SQL이 동작하는지 확인합니다.</p>',
  })
}
