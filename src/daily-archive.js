import { lab, machine } from './model.js'
import { archiveEntries } from './archive.js'
import { check, ran } from './course.js'
import { exercise as task, abs, untouched, mode } from './option-common.js'
const bytes = (s, name) =>
  Uint8Array.from(atob(machine(s).binary?.[abs(name)] || ''), (x) => x.charCodeAt(0))
const files = { 'pkg/app': 'release\n', 'pkg/.env': 'zone=blue\n', 'pkg/config/site': 'v2\n' }
const bundle = () =>
  lab({ ...files, notes: 'local\n' }, ['pkg/empty'], { 'pkg/app': 0o775, 'pkg/.env': 0o600 })
async function contents(s, name) {
  const data = bytes(s, name)
  if (data[0] !== 31 || data[1] !== 139) return []
  try {
    return await archiveEntries(data)
  } catch {
    return []
  }
}
function archive(expected, extra = [], file = 'backup.tgz') {
  return async (s, z) => {
    const entries = await contents(s, file)
    const bad = Object.entries(expected).filter(([name, value]) => {
      const e = entries.find((x) => x.name === name)
      return !e || (value === null ? !e.dir : e.dir || new TextDecoder().decode(e.data) !== value)
    })
    return [
      check(
        'gzip 아카이브의 경로와 본문',
        !bad.length && entries.length === Object.keys(expected).length,
        entries.map((e) => e.name).join(', ') || '읽을 수 있는 압축 파일 없음',
        'tar -tzf로 내부 경로, 숨김 항목, 빈 폴더를 확인하세요.',
      ),
      untouched(s, z, [file, ...extra]),
    ]
  }
}
const full = { 'pkg/': null, 'pkg/config/': null, 'pkg/empty/': null, ...files }
const create = 'tar -czf backup.tgz pkg'
async function packed(s, k, source) {
  try {
    const stream = new Blob([bytes(s, k)]).stream().pipeThrough(new DecompressionStream('gzip'))
    const reader = stream.getReader()
    let data = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) return data === source
      data += new TextDecoder().decode(value)
      if (data.length > source.length) {
        await reader.cancel()
        return false
      }
    }
  } catch {
    return false
  }
}
const logs = () =>
  lab({ 'audit.log': 'INFO boot\nERROR slow\nWARN retry\nERROR timeout\n', notes: 'retain\n' })
const compress = 'gzip -k audit.log'
const manifest = () => lab({ 'out/app': 'binary text\n', 'out/data': 'v2\n', private: 'stay\n' })
const sums = 'sha256sum out/app out/data > SHA256SUMS'
async function valid(s, z) {
  const rows = machine(s).files['/lab/SHA256SUMS']?.trim().split('\n') || []
  if (rows.length !== 2) return false
  for (const k of ['out/app', 'out/data']) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(machine(z).files[abs(k)]))
    const hex = [...new Uint8Array(buf)].map((n) => n.toString(16).padStart(2, '0')).join('')
    if (!rows.some((r) => r === hex + '  ' + k)) return false
  }
  return true
}
export function register() {
  task(
    'T17-1',
    '숨김 항목과 빈 폴더까지 묶기',
    'tar -czf · tar -czvf',
    bundle,
    'pkg에 일반 파일, 숨긴 설정, 빈 폴더와 하위 설정이 있습니다. notes는 포장하지 않습니다.',
    'pkg 폴더 자체부터 모든 하위 항목을 gzip 압축 tar 파일 backup.tgz에 담으세요. 원본은 유지하세요.',
    'tar -c는 묶기, -z는 gzip 압축, -f 바로 다음은 아카이브 파일 이름입니다.',
    'pkg/*만 넘기면 숨긴 파일을 놓치고 pkg 자체가 빠집니다.',
    create,
    'tar -czf backup.tgz pkg/*',
    archive(full),
    '폴더를 단위로 묶어 빈 경로와 점으로 시작하는 설정까지 포함했습니다. -v를 더하면 처리한 경로가 보입니다.',
    { alts: [['tar czvf backup.tgz pkg']], bad: [['tar -cf backup.tgz pkg']] },
  )
  task(
    'T17-1a',
    '불필요한 최상위 폴더 없이 묶기',
    'tar -czf -C',
    bundle,
    '수신처는 압축을 풀면 최상위에서 app과 config/를 바로 찾습니다. .env와 empty는 수신 대상이 아닙니다.',
    'backup.tgz에 app과 config/ 및 그 아래 site만 담으세요. 이름 앞에 pkg/가 없어야 합니다.',
    'tar -C 폴더는 그 뒤에 있는 입력 경로를 지정한 폴더 기준으로 해석합니다.',
    'pkg를 저장할 경로의 일부로 넣지 마세요. 선택한 두 항목을 기준 폴더 안에서 지정합니다.',
    'tar -czf backup.tgz -C pkg app config',
    'tar -czf backup.tgz pkg/app pkg/config',
    archive({ app: files['pkg/app'], 'config/': null, 'config/site': files['pkg/config/site'] }),
    '입력 기준만 바꾸어 배포본에서 pkg라는 상위 폴더가 빠졌습니다. 숨긴 환경 설정도 제외됐습니다.',
  )
  task(
    'T17-1b',
    '목록 확인 후 한 설정만 복구',
    'tar -tzf · tar -xzf -C',
    () => lab({ ...files, 'restore/keep': 'local\n' }, ['pkg/empty']),
    'pkg를 통째로 백업하면서 복원 연습도 진행합니다. 기존 restore에는 유지할 로컬 파일이 있습니다.',
    'backup.tgz에 pkg 전체를 담고 tar로 내부 목록을 조회하세요. restore 아래에는 pkg/config/site 한 파일과 그 상위 경로만 복구하세요.',
    '-t는 목록 확인, -x는 풀기입니다. 내부 경로와 -C로 지정하는 복원 시작 경로를 구분하세요.',
    '필요한 내부 멤버만 지정합니다. restore/pkg/app까지 풀면 범위를 벗어납니다.',
    [create, 'tar -tzf backup.tgz', 'tar -xzf backup.tgz -C restore pkg/config/site'],
    [create, 'tar -tzf backup.tgz', 'tar -xzf backup.tgz -C restore'],
    async (s, z) => [
      ...(await archive(full, ['restore/pkg', 'restore/pkg/config', 'restore/pkg/config/site'])(s, z)),
      check(
        '목록 확인과 선택 복원',
        ran(
          s,
          'tar',
          (e) =>
            e.args.some((x) => /^-?[tzvkp]*t[tzvkp]*f?$/.test(x)) && e.out.includes('pkg/config/site'),
        ) && machine(s).files['/lab/restore/pkg/config/site'] === files['pkg/config/site'],
        machine(s).files['/lab/restore/pkg/config/site'],
        '목록을 확인하고 한 파일만 복원하세요.',
      ),
    ],
    '목록에서 확인한 내부 경로만 복구해 기존 로컬 파일은 그대로 남고 다른 배포 파일은 추가되지 않았습니다.',
  )
  task(
    'T17-2',
    '원본을 남기는 단일 파일 압축',
    'gzip -k · gzip -c',
    logs,
    'audit.log는 아직 사용 중이므로 삭제하면 안 됩니다.',
    'audit.log를 그대로 둔 채 같은 내용을 복원할 수 있는 audit.log.gz를 만드세요.',
    'gzip은 기본적으로 입력을 압축본으로 교체합니다. -k는 원본을 유지하며 -c는 표준 출력으로 보냅니다.',
    '파일 이름만 .gz로 바꾸면 실제 압축 데이터를 만들 수 없습니다.',
    compress,
    'gzip audit.log',
    async (s, z) => [
      check(
        '유효한 gzip과 동일 본문',
        await packed(s, 'audit.log.gz', machine(z).files['/lab/audit.log']),
        machine(s).files['/lab/audit.log.gz'],
        '압축 형식과 보관할 원본을 확인하세요.',
      ),
      untouched(s, z, ['audit.log.gz']),
    ],
    '원본을 남기고 별도 압축 스트림을 만들었습니다. zcat으로 별도 파일을 만들지 않고 본문을 출력할 수 있습니다.',
    { alts: [['gzip -c audit.log > audit.log.gz']], bad: [['cp audit.log audit.log.gz']] },
  )
  task(
    'T17-2a',
    '압축 로그에서 오류만 읽기',
    'zcat · gzip -dc · grep',
    logs,
    '전송본 확인을 위해 audit.log와 압축 사본이 모두 필요합니다.',
    '원본을 보존한 채 audit.log.gz를 만들고, 압축본에서 읽은 ERROR 행만 순서대로 errors에 저장하세요. 압축 사본도 남기세요.',
    'zcat이나 gzip -dc는 복원한 본문을 표준 출력으로 보냅니다. 파이프로 검색 명령에 넘길 수 있습니다.',
    '기존 일반 파일을 바로 검색하면 전송할 압축본의 읽기 여부를 확인하지 못합니다.',
    [compress, 'zcat audit.log.gz | grep ERROR > errors'],
    [compress, 'grep ERROR audit.log > errors'],
    async (s, z) => [
      check(
        '압축본 해제 스트림 확인',
        ['zcat', 'gzip', 'gunzip'].some((n) =>
          ran(
            s,
            n,
            (e) => e.args.includes('audit.log.gz') && e.out === machine(z).files['/lab/audit.log'],
          ),
        ) && (await packed(s, 'audit.log.gz', machine(z).files['/lab/audit.log'])),
        machine(s).files['/lab/audit.log.gz'],
        '압축 파일에서 직접 내용을 읽으세요.',
      ),
      check(
        '오류 두 건',
        machine(s).files['/lab/errors'] === 'ERROR slow\nERROR timeout\n',
        machine(s).files['/lab/errors'],
        'WARN과 INFO는 제외하세요.',
      ),
      untouched(s, z, ['errors', 'audit.log.gz']),
    ],
    '압축본을 유지한 채 읽을 수 있다는 점과 필요한 오류 행 두 개를 함께 확인했습니다.',
    { alts: [[compress, 'gzip -dc audit.log.gz | grep ERROR > errors']] },
  )
  task(
    'T17-2b',
    '압축본을 유지하며 다른 이름으로 복구',
    'gunzip -c · gzip -dc · diff -q',
    logs,
    '수신 환경을 흉내 내기 위해 로그를 압축하고 다른 파일명으로 복구합니다. 원본, 압축본, 복구본이 모두 필요합니다.',
    'audit.log.gz를 만들고 restored로 풀어 저장한 뒤 diff로 audit.log와 동일함을 확인하세요. 원본 두 개를 유지하세요.',
    'gunzip -c로 파일명 충돌을 피하고 diff -q로 내용이 같은지 검사합니다.',
    'diff가 아무 차이도 출력하지 않고 종료 상태 0인 경우가 정상입니다.',
    [compress, 'gunzip -c audit.log.gz > restored', 'diff -q audit.log restored'],
    [compress, 'gunzip -c audit.log.gz > restored'],
    async (s, z) => [
      check(
        '원문 복원과 동일성 검사',
        machine(s).files['/lab/restored'] === machine(z).files['/lab/audit.log'] &&
          (await packed(s, 'audit.log.gz', machine(z).files['/lab/audit.log'])) &&
          ran(s, 'diff', (e) => ['audit.log', 'restored'].every((n) => e.args.includes(n))),
        machine(s).files['/lab/restored'],
        '복구 후 두 파일을 diff로 비교하세요.',
      ),
      untouched(s, z, ['audit.log.gz', 'restored']),
    ],
    '표준 출력으로 풀어 압축본을 유지했습니다. diff의 종료 상태를 통해 복구한 파일의 내용이 동일함을 확인했습니다.',
  )
  task(
    'T17-3',
    '배포 대상의 체크섬 목록 생성',
    'sha256sum · >',
    manifest,
    'out 아래에는 app과 data가 있고 폴더 밖의 private은 제외합니다.',
    '두 배포 파일의 SHA-256과 상대 경로를 표준 형식으로 SHA256SUMS에 저장하세요. 파일 내용은 유지하세요.',
    'sha256sum은 각 파일의 체크섬과 경로를 한 줄에 기록합니다. 출력 파일은 대상 폴더 밖에 둡니다.',
    '경로가 out/app과 out/data인 두 행 모두 있어야 합니다.',
    sums,
    'sha256sum out/app > SHA256SUMS',
    async (s, z) => [
      check(
        '두 경로의 실제 체크섬',
        await valid(s, z),
        machine(s).files['/lab/SHA256SUMS'],
        '현재 경로 기준의 파일 이름과 해시를 확인하세요.',
      ),
      untouched(s, z, ['SHA256SUMS']),
    ],
    '두 항목의 실제 바이트에서 만든 체크섬과 경로가 남았습니다. 같은 기준 경로에서 나중에 다시 확인할 수 있습니다.',
  )
  task(
    'T17-3a',
    '체크섬 목록으로 실제 재검사',
    'sha256sum -c',
    manifest,
    '이번에는 체크섬 파일을 만드는 것 외에 정상 판정까지 남겨야 합니다.',
    'out/app, out/data의 SHA256SUMS를 만들고 그 목록을 읽어 두 파일의 일치 여부를 검사하세요.',
    '-c는 입력으로 받은 목록에 적힌 경로와 체크섬으로 각 파일을 검증합니다.',
    '목록 파일 자체의 체크섬을 계산하면 두 대상의 검사 결과를 알 수 없습니다.',
    [sums, 'sha256sum -c SHA256SUMS'],
    [sums, 'sha256sum SHA256SUMS'],
    async (s, z) => [
      check(
        '목록 기반으로 두 항목 OK',
        (await valid(s, z)) &&
          ran(s, 'sha256sum', (e) => e.out.includes('out/app: OK') && e.out.includes('out/data: OK')),
        s.events.filter((e) => e.name === 'sha256sum').at(-1)?.out,
        '두 파일이 OK인지 확인하세요.',
      ),
      untouched(s, z, ['SHA256SUMS']),
    ],
    '둘 다 목록의 값과 일치했습니다. 신뢰할 수 있는 원래 목록을 보존해야 나중의 변경 여부를 비교할 수 있습니다.',
  )
  task(
    'T17-3b',
    '변경 감지 후 사본으로 원상 복구',
    'sha256sum -c · cp -p · chmod',
    () =>
      lab({ 'out/app': 'binary text\n', 'out/data': 'v2\n', master: 'v2\n' }, [], {
        master: 0o640,
        'out/data': 0o640,
      }),
    'out/data의 승인본 master가 있습니다. 전송 오류를 재현한 뒤 승인본과 처음 목록을 사용해 복구합니다.',
    '두 배포 파일의 SHA256SUMS를 만든 뒤 out/data에 다른 내용을 써서 검증 실패를 확인하세요. 처음 목록은 바꾸지 말고 640으로 복구한 뒤 재검사하세요.',
    '검사 실패한 경로를 확인한 다음 승인된 원본으로 복구합니다. 해시 검사는 파일 모드까지 확인하지 않습니다.',
    'out/app은 계속 정상이어야 합니다. 실패 뒤 같은 SHA256SUMS를 사용해 두 파일 모두 OK인지 확인하세요.',
    [
      sums,
      'echo corrupt > out/data',
      'sha256sum -c SHA256SUMS',
      'cp -p master out/data',
      'sha256sum -c SHA256SUMS',
    ],
    [sums, 'echo corrupt > out/data', 'sha256sum -c SHA256SUMS', 'cp -p master out/data'],
    async (s, z) => {
      const runs = s.events.filter((e) => e.name === 'sha256sum' && e.args.includes('SHA256SUMS'))
      const i = runs.findIndex(
        (e) => e.code && e.out.includes('out/data: FAILED') && e.out.includes('out/app: OK'),
      )
      return [
        check(
          '오류 검출 후 정상 재검사',
          i >= 0 &&
            runs
              .slice(i + 1)
              .some((e) => !e.code && e.out.includes('out/data: OK') && e.out.includes('out/app: OK')),
          runs.map((e) => e.out).join(' '),
          '실패한 경로와 복구 후의 정상 출력을 모두 확인하세요.',
        ),
        check(
          '처음 목록과 승인된 내용·모드',
          (await valid(s, z)) &&
            machine(s).files['/lab/out/data'] === 'v2\n' &&
            mode(machine(s), '/lab/out/data') === 0o640,
          machine(s).files['/lab/out/data'],
          '승인본과 처음 체크섬을 유지하세요.',
        ),
        untouched(s, z, ['SHA256SUMS', 'out/data']),
      ]
    },
    '오류 발생과 복원 후의 차이를 같은 두 체크섬에 대조했습니다. 파일 모드는 별도로 원래 값을 확인했습니다.',
  )
}
