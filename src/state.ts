import { useState, useEffect } from 'react'
import {
  latest,
  feed,
  fields,
  previous,
  revision,
  isWeek,
  repoPattern,
  type Catalog,
  type Revision,
  type Snapshot,
  type Entry,
} from '../shared/model.ts'
export type View = {
  week: string
  v: string
  base: string
  q: string
  lang: string
  category: string
  status: string
  sort: string
  pick: string
  compare: string
  detail: string
}
export const defaults = { q: '', lang: '', category: '', status: '', sort: '' }
export const initial: View = { week: '', v: '', base: '', ...defaults, pick: '', compare: '', detail: '' }
export function parse(query: string) {
  const params = new URLSearchParams(query)
  const value = { ...initial }
  for (const key of Object.keys(value) as (keyof View)[]) value[key] = params.get(key) ?? ''
  return value
}
export function encode(view: View) {
  return new URLSearchParams(Object.entries(view).filter(([, v]) => v)).toString()
}
export function useQuery() {
  const [query, set] = useState(location.search)
  useEffect(() => {
    const pop = () => set(location.search)
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [])
  return {
    view: parse(query),
    go: (v: View, replace = false) => {
      const search = encode(v)
      history[replace ? 'replaceState' : 'pushState'](
        null,
        '',
        location.pathname + (search ? `?${search}` : ''),
      )
      set(location.search)
    },
  }
}
export function resolve(index: Catalog, v: View) {
  const weeks = latest(index)
  const week = weeks.includes(v.week) ? v.week : weeks[0]
  const current = revision(index, week, v.v) ?? revision(index, week)
  const before =
    v.base === 'none'
      ? undefined
      : (revision(index, previous(week), v.base) ?? revision(index, previous(week)))
  const invalid = !!(
    (v.week && v.week !== week) ||
    (v.v && current?.version !== v.v) ||
    (v.base && v.base !== 'none' && v.base !== before?.version)
  )
  return { weeks, current, before, invalid }
}
export const statuses = [
  ['', '전체'],
  ['new', '새로 진입'],
  ['stay', '연속 등장'],
  ['out', '목록 이탈'],
]
export const sorts = [
  ['', '순위순'],
  ['periodStars', '주간 스타순'],
  ['stars', '누적 스타순'],
  ['name', '이름순'],
]
export function selection(v: View, rows: Entry[], available: boolean) {
  const values = (key: 'language' | 'category') =>
    [...new Set(rows.map((r) => r.project[key]))].sort((a, b) => a.localeCompare(b, 'ko'))
  const languages = values('language'),
    categories = values('category')
  const exists = (id: string) => rows.some((r) => r.project.name === id)
  const picks = [...new Set(v.pick.split(',').filter(exists))].slice(0, 3)
  const safe = {
    ...v,
    q: v.q.slice(0, 100),
    pick: picks.join(','),
    compare: v.compare === '1' && picks.length >= 2 ? '1' : '',
    detail: exists(v.detail) ? v.detail : '',
    lang: languages.includes(v.lang) ? v.lang : '',
    category: categories.includes(v.category) ? v.category : '',
    status: available && statuses.some(([s]) => s === v.status) ? v.status : '',
    sort: sorts.some(([s]) => s === v.sort) ? v.sort : '',
  }
  const matches = rows.filter(
    ({ project: p }) =>
      (!safe.lang || p.language === safe.lang) &&
      (!safe.category || p.category === safe.category) &&
      [p.name, p.category, p.summary, p.description, p.language]
        .join(' ')
        .toLowerCase()
        .includes(safe.q.trim().toLowerCase()),
  )
  const inTab = (e: Entry, status: string) => (status ? e.status === status : e.status !== 'out')
  const filtered = matches
    .filter((e) => inTab(e, safe.status))
    .sort(({ project: a }, { project: b }) =>
      safe.sort === 'name'
        ? a.name.localeCompare(b.name)
        : safe.sort === 'stars' || safe.sort === 'periodStars'
          ? b[safe.sort] - a[safe.sort]
          : 0,
    )
  return {
    safe,
    picks,
    languages,
    categories,
    filtered,
    count: (status: string) => matches.filter((e) => inTab(e, status)).length,
    invalid: encode(safe) !== encode(v),
  }
}
async function json(file: string, signal: AbortSignal) {
  const res = await fetch(`./data/${file}.json`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
    cache: file === 'index' ? 'no-cache' : 'default',
  })
  if (!res.ok) throw Error(`HTTP ${res.status}`)
  return res.json()
}
export async function catalog(signal: AbortSignal): Promise<Catalog> {
  const data: Catalog = await json('index', signal)
  if (
    !Array.isArray(data.revisions) ||
    !data.revisions.every(
      (r) =>
        (r.origin === feed ||
          /^https:\/\/raw\.githubusercontent\.com\/starzzangna\/github-trend-journal\/[a-f0-9]{40}\/content\/publication\.json$/.test(
            r.origin,
          )) &&
        [r.readAt, r.publishedAt, ...(r.collectedAt ? [r.collectedAt] : [])].every((s) =>
          Number.isFinite(Date.parse(s)),
        ) &&
        isWeek(r.week) &&
        /^[a-f0-9]{16}$/.test(r.version) &&
        Number.isSafeInteger(r.total) &&
        r.count === 10,
    )
  )
    throw Error('목록 형식 오류')
  return data
}
export async function snapshot(r: Revision, signal: AbortSignal): Promise<Snapshot> {
  const data: Snapshot = await json(`${r.week}-${r.version}`, signal)
  if (
    data.week !== r.week ||
    data.rows?.length !== r.count ||
    new Set(data.rows.map((p) => p.name.toLowerCase())).size !== r.count ||
    !data.rows.every(
      (p) =>
        repoPattern.test(p.name) &&
        typeof p.summary === 'string' &&
        typeof p.category === 'string' &&
        typeof p.language === 'string' &&
        p.facts &&
        Array.isArray(p.proof) &&
        (!p.checkedAt || Number.isFinite(Date.parse(p.checkedAt))) &&
        [p.quality, p.document, p.description].every((s) => typeof s === 'string') &&
        Object.keys(fields).every((k) => {
          const fact = p.facts[k as keyof typeof fields]
          return (
            fact === null ||
            (typeof fact?.text === 'string' &&
              Array.isArray(fact.refs) &&
              fact.refs.length > 0 &&
              fact.refs.every((id) => p.proof.some((e) => e.id === id)))
          )
        }) &&
        p.proof.every(
          (e) =>
            typeof e.path === 'string' &&
            typeof e.excerpt === 'string' &&
            e.href.startsWith(`https://github.com/${p.name}/blob/`),
        ) &&
        Number.isSafeInteger(p.stars) &&
        Number.isSafeInteger(p.periodStars),
    ) ||
    data.rows.reduce((s, p) => s + p.periodStars, 0) !== r.total
  )
    throw Error('주차 형식 오류')
  return data
}
