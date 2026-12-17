export const weekMs = 604800000
export const feed = 'https://starzzangna.github.io/github-trend-journal/reports.json'
export const source = 'https://github.com/trending?since=weekly'
export function monday(time: number) {
  const d = new Date(time + 9 * 3600000)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}
export const previous = (date: string) => monday(Date.parse(date) - weekMs)
export const isWeek = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && monday(Date.parse(s)) === s
export const repoPattern = /^[a-z\d-]+\/[\w.-]+$/i
export type Proof = { id: string; path: string; href: string; excerpt: string; line: number }
export type Fact = { text: string; refs: string[] }
export const fields = { input: '입력', output: '출력', install: '설치·실행 조건', caution: '도입 시 주의점' }
export type Field = keyof typeof fields
export type Project = {
  name: string
  description: string
  summary: string
  language: string
  category: string
  stars: number
  periodStars: number
  quality: string
  document: string
  checkedAt: string | null
  stale: boolean
  facts: Record<Field, Fact | null>
  proof: Proof[]
}
export type Snapshot = { week: string; publishedAt: string; collectedAt: string | null; rows: Project[] }
export type Revision = Omit<Snapshot, 'rows'> & {
  version: string
  origin: string
  readAt: string
  total: number
  count: number
}
export type Catalog = {
  revisions: Revision[]
  attempt?: { week: string; readAt: string; status: 'ok' | 'empty' | 'error' }
}
export const latest = (index: Catalog) => [...new Set(index.revisions.map((r) => r.week))].sort().reverse()
export function revision(index: Catalog, week: string, version?: string) {
  return index.revisions.find((r) => r.week === week && (!version || r.version === version))
}
export function compare(now: Snapshot, base?: Snapshot) {
  const valid = base?.week === previous(now.week) && base.rows.length === now.rows.length
  const old = valid ? base.rows : []
  const ranks = new Map(old.map((r, i) => [r.name.toLowerCase(), i + 1]))
  const current = now.rows.map((project, i) => {
    const before = ranks.get(project.name.toLowerCase())
    return {
      project,
      rank: i + 1,
      status: !valid ? 'unknown' : before ? 'stay' : 'new',
      delta: before ? before - i - 1 : null,
      prior: before ? old[before - 1] : null,
    }
  })
  const names = new Set(now.rows.map((r) => r.name.toLowerCase()))
  return current.concat(
    old.flatMap((project, i) =>
      names.has(project.name.toLowerCase())
        ? []
        : [{ project, rank: i + 1, status: 'out', delta: null, prior: null }],
    ),
  )
}
export type Entry = ReturnType<typeof compare>[number]
