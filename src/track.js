import { unit, check, guard } from './course.js'
import { difficulty, grades } from './levels.js'
import { tab, same } from './model.js'

export const extraLevels = {}
const steps = (v) => (Array.isArray(v) ? v : v.split(' ⏎ '))
export const seen = (s, kind, test = () => true) => s.events.some((e) => e.type === kind && test(e))
export const read = (s, cmd, value, host) =>
  seen(
    s,
    'run',
    (e) =>
      e.name === cmd &&
      e.code === 0 &&
      (!host || host === e.host) &&
      (typeof value === 'function' ? value(e.out, e) : e.out.trim() === value),
  )
export const file = (s, name, host = 'local') => s.hosts[host].files['/lab/' + name]
export function protectedFiles(s, z) {
  const changed = []
  for (const [host, h] of Object.entries(z.hosts)) {
    const now = s.hosts[host]
    for (const p of Object.keys(h.files)) {
      if (h.mutable?.includes(p)) continue
      if (
        h.files[p] !== now.files[p] ||
        h.modes[p] !== now.modes[p] ||
        !same(h.owners?.[p], now.owners?.[p])
      )
        changed.push(host + ':' + p)
    }
  }
  return guard(
    '기존 파일과 권한 유지',
    !changed.length,
    changed.join(', ') || '변경 없음',
    '지정된 대상 밖의 변경을 되돌리세요.',
  )
}
export function course({
  code,
  name,
  title,
  desc,
  art,
  help,
  start,
  preserve = protectedFiles,
  observe,
  levels,
  firstLevel = 1,
}) {
  const topic = { name: name + '-101', title, desc, art, help, surface: 'shell', level: [] }
  for (const [i, [grade, label, entry, rows]] of levels.entries()) {
    const level = code + String(i + firstLevel).padStart(2, '0')
    if (!grades[grade] || difficulty[level] || rows.length !== 3) throw Error('Invalid level ' + level)
    difficulty[level] = grade
    extraLevels[level] = label
    topic.level.push(entry)
    rows.forEach(([skill, flags, concept, variants], index) => {
      if (variants.length !== 3) throw Error(level + ' ' + skill)
      variants.forEach(([short, goal, solution, wrong, judge, scene, focus, explain, alts], k) => {
        const id = level + '-' + (index + 1) + ['', 'a', 'b'][k]
        const initial = () => start(structuredClone(scene), id)
        const context = initial()
        const tip =
          focus || '현재 상태와 목표의 차이를 확인하세요. 관련 명령과 옵션은 ' + flags + '입니다.'
        const setup = context.brief
        const summary = explain || short + ' 조건을 충족했습니다. ' + concept
        unit(
          id,
          initial,
          setup,
          goal,
          concept,
          short + ' · ' + tip,
          steps(solution),
          steps(wrong),
          async (s, z) => {
            const outcome = await judge(s, z)
            const goals = Array.isArray(outcome)
              ? outcome
              : [
                  check(
                    short,
                    outcome,
                    observe?.(s) ||
                      tab(s)
                        .screen.slice(-3)
                        .map((v) => v.text)
                        .join(' ')
                        .trim() ||
                      '기록 없음',
                    tip,
                  ),
                ]
            const keep = await preserve(s, z)
            return [...goals, ...(Array.isArray(keep) ? keep : [keep])]
          },
          summary,
          {
            title: short,
            prior: i || firstLevel > 1 ? entry : '사전 지식 없음',
            skill,
            flags,
            guide: k === 2 ? undefined : concept,
            alts: alts?.map(steps),
          },
        )
      })
    })
  }
  return topic
}
