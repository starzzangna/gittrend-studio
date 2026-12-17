import {
  repoPattern,
  source,
  type Project,
  type Field,
  type Proof,
  type Fact,
  type Snapshot,
} from '../shared/model.ts'
import { notes } from './notes.ts'
type Claim = { body?: string; summaryKo?: string; title?: string; evidenceIds?: string[] }
type Detail = {
  inputs?: Claim[]
  outputs?: Claim[]
  conditions?: Claim[]
  setup?: { installation?: Claim }
  ioScope?: Claim & { kind: string; exempt: string[] }
}
type Usage = {
  sources?: { id: string; path: string; url: string }[]
  evidence?: { id: string; sourceId: string; line: number; excerpt: string }[]
  category?: string
  quality?: { status?: string; io?: { input?: string; output?: string } }
  document?: { status: string; checkedAt?: string }
  stale?: boolean
  article?: { core?: Claim[]; project?: Detail; cautions?: Claim[] }
}
type Raw = Pick<Project, 'name' | 'description' | 'language' | 'stars' | 'periodStars'> & {
  url: string
  usage?: Usage
}
const date = (s: unknown) =>
  typeof s === 'string' && /^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(s) && Number.isFinite(Date.parse(s))
function project(r: Raw): Project {
  const { name, stars, periodStars } = r
  if (
    typeof name !== 'string' ||
    !repoPattern.test(name) ||
    r.url !== `https://github.com/${name}` ||
    ![stars, periodStars].every((s) => Number.isSafeInteger(s) && s >= 0)
  )
    throw Error('저장소 형식 오류')
  const description = typeof r.description === 'string' ? r.description : ''
  const u = r.usage ?? {}
  const proof: Proof[] = []
  for (const item of u.evidence ?? []) {
    const doc = u.sources?.find((s) => s.id === item.sourceId)
    if (
      !doc?.url?.startsWith(`${r.url}/blob/`) ||
      !doc.path ||
      !Number.isInteger(item.line) ||
      item.line < 1 ||
      !item.excerpt?.trim() ||
      !item.id
    )
      continue
    const href = new URL(doc.url)
    if (!href.href.startsWith(`${r.url}/blob/`)) continue
    proof.push({
      id: item.id,
      path: doc.path,
      href: `${href.origin + href.pathname}#L${item.line}`,
      line: item.line,
      excerpt: item.excerpt,
    })
  }
  const extra = notes[name.toLowerCase()]
  const note = extra && description.includes(extra.match) ? extra : null
  const a = u.article,
    p = a?.project,
    scope = p?.ioScope
  function claim(c?: Claim, override?: string): Fact | null {
    const text = override || c?.summaryKo || c?.body
    const refs = c?.evidenceIds
    if (!text || !refs?.length || !refs.every((id) => proof.some((e) => e.id === id))) return null
    return { text, refs }
  }
  function fact(field: Field, raw?: Claim) {
    if (field === 'input' || field === 'output') {
      if (u.quality?.io?.[field] === 'not-applicable')
        return scope?.kind === 'item-specific' && scope.exempt.includes(field)
          ? claim(scope, '해당 없음 · 항목별 입출력이 다른 모음입니다.')
          : null
    }
    const edit = note?.facts?.[field]
    const e = edit && proof.find((x) => x.excerpt.includes(edit[0]))
    if (edit && e) return { text: edit[1], refs: [e.id] }
    const original = claim(raw)
    return original && !/필수 여부는 원문|미확인|해당 없음/.test(original.text) ? original : null
  }
  const core = a?.core?.[0]
  return {
    name,
    stars,
    periodStars,
    description,
    language: (typeof r.language === 'string' && r.language) || '미확인',
    category: note?.category || u.category || '용도 분류 미확정',
    summary: note?.summary || (claim(core) && core?.title) || description || '저장소 소개 미확인',
    quality:
      u.quality?.status === 'complete'
        ? '분석 완료'
        : u.quality?.status === 'partial'
          ? '부분 분석'
          : '분석 미확인',
    document:
      u.document?.status === 'available'
        ? '문서 조회 성공'
        : u.document?.status
          ? '문서 조회 불가'
          : '조회 미확인',
    checkedAt: date(u.document?.checkedAt) ? (u.document?.checkedAt ?? null) : null,
    stale: !!u.stale,
    facts: {
      input: fact('input', p?.inputs?.[0]),
      output: fact('output', p?.outputs?.[0]),
      install: fact('install', p?.setup?.installation ?? p?.conditions?.[0]),
      caution: fact('caution', a?.cautions?.[0]),
    },
    proof,
  }
}
export function normalize(data: unknown, week: string): Snapshot {
  const w = (
    data as {
      reports?: {
        weekly?: {
          period: string
          source: string
          issue: string
          publishedAt: string
          collectedAt?: string
          rows: Raw[]
        }
      }
    }
  )?.reports?.weekly
  if (
    w?.period !== 'weekly' ||
    w.source !== source ||
    w.issue !== `weekly:${week}` ||
    !date(w.publishedAt) ||
    (w.collectedAt != null && !date(w.collectedAt)) ||
    !Array.isArray(w.rows)
  )
    throw Error('주차 또는 보고서 형식 오류')
  const rows = w.rows.map(project)
  if (
    rows.length !== new Set(rows.map((r) => r.name.toLowerCase())).size ||
    (rows.length > 0 && rows.length !== 10)
  )
    throw Error('주간 상위 10개 범위 오류')
  return { week, publishedAt: w.publishedAt, collectedAt: w.collectedAt ?? null, rows }
}
