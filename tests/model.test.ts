import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import {
  compare,
  monday,
  previous,
  source,
  feed,
  revision,
  type Catalog,
  type Snapshot,
  type Project,
} from '../shared/model.ts'
import { normalize } from '../scripts/normalize.ts'
import { archive } from '../scripts/archive.ts'
import { initial, resolve, selection, encode, parse } from '../src/state.ts'

const week = '2026-12-14'
const time = '2026-12-14T14:32:17.108Z'
const index: Catalog = JSON.parse(readFileSync('public/data/index.json', 'utf8'))
function sample(list: string[], date = week): Snapshot {
  return {
    week: date,
    publishedAt: time,
    collectedAt: null,
    rows: list.map((s) => ({ name: `team/${s}` }) as Project),
  }
}
function raw() {
  const rows = Array.from({ length: 10 }, (_, i) => ({
    name: `org/repo${i}`,
    url: `https://github.com/org/repo${i}`,
    stars: 123,
    periodStars: i,
    usage: {} as Record<string, unknown>,
  }))
  return {
    reports: { weekly: { period: 'weekly', source, issue: `weekly:${week}`, publishedAt: time, rows } },
  }
}
test('한국 시간 월요일 경계와 연도 전환', () => {
  assert.equal(monday(Date.parse('2026-12-13T14:59:59Z')), '2026-12-07')
  assert.equal(monday(Date.parse('2026-12-13T15:00:00Z')), week)
  assert.equal(previous('2027-01-04'), '2026-12-28')
})
test('A B C 다음 B D A · 대소문자 처리와 순위 변화', () => {
  const out = compare(sample(['B', 'D', 'A']), sample(['a', 'B', 'C'], previous(week)))
  assert.deepEqual(
    out.map((e) => [e.project.name, e.status, e.delta]),
    [
      ['team/B', 'stay', 1],
      ['team/D', 'new', null],
      ['team/A', 'stay', -2],
      ['team/C', 'out', null],
    ],
  )
})
test('비교 범위가 다르거나 중간 주 누락 시 신규 진입을 추론하지 않음', () => {
  const now = sample(['A', 'B'])
  for (const prior of [undefined, sample(['A'], previous(week)), sample(['A', 'B'], '2026-11-30')]) {
    assert.ok(compare(now, prior).every((e) => e.status === 'unknown' && e.delta === null))
  }
})
test('수집 시각을 임의로 발행 시각으로 대체하지 않음', () => {
  const w = normalize(raw(), week)
  assert.equal(w.collectedAt, null)
  assert.equal(w.publishedAt, time)
  assert.equal(w.rows[0].facts.input, null)
})
test('출처·주차·발행·중복·부분 순위 오류 거부', () => {
  const data = raw(),
    w = data.reports.weekly
  for (const patch of [
    { source: 'https://example.com' },
    { issue: 'weekly:2026-12-07' },
    { period: 'daily' },
    { publishedAt: '?' },
    { rows: w.rows.slice(1) },
    { rows: w.rows.map(() => w.rows[0]) },
  ]) {
    assert.throws(() => normalize({ reports: { weekly: { ...w, ...patch } } }, week))
  }
})
test('모음 공통 계약 제외에는 문서로 연결되는 근거와 명시한 필드가 필요함', () => {
  const data = raw(),
    r = data.reports.weekly.rows[0]
  const doc = { id: 'd', path: 'README.md', url: `${r.url}/blob/main/README.md` }
  const scope = { kind: 'item-specific', exempt: ['input'], evidenceIds: ['a'] }
  r.usage = {
    quality: { io: { input: 'not-applicable', output: 'not-applicable' } },
    article: { project: { ioScope: scope } },
    sources: [doc],
    evidence: [{ id: 'a', sourceId: 'd', line: 3, excerpt: 'Each has its own contract.' }],
  }
  const facts = () => normalize(data, week).rows[0].facts
  assert.match(facts().input?.text ?? '', /해당 없음/)
  assert.equal(facts().output, null)
  scope.kind = 'shared'
  assert.equal(facts().input, null)
  scope.kind = 'item-specific'
  doc.url = 'https://example.com/other'
  assert.equal(facts().input, null)
})
test('빈 자료와 실패는 구분하고 A → B → A 내용은 2개 파일로 보존', () => {
  const dir = mkdtempSync(join(tmpdir(), 'studio-'))
  const save = (data: unknown) => archive(dir, week, feed, time, data)
  const catalog = (): Catalog => JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'))
  const a = raw(),
    b = raw()
  b.reports.weekly.rows[1].stars++
  assert.equal(save(a), 'ok')
  save(a)
  assert.equal(catalog().revisions.length, 1)
  const first = catalog().revisions[0].version
  save(b)
  const second = catalog().revisions[0].version
  assert.notEqual(first, second)
  save(a)
  assert.equal(catalog().revisions.length, 3)
  assert.equal(readdirSync(dir).length, 3)
  assert.equal(revision(catalog(), week)?.version, first)
  assert.equal(resolve(catalog(), { ...initial, week, v: second }).current?.version, second)
  a.reports.weekly.rows = []
  assert.equal(save(a), 'empty')
  assert.equal(catalog().attempt?.status, 'empty')
  assert.equal(save(null), 'error')
  assert.equal(catalog().attempt?.status, 'error')
  assert.equal(revision(catalog(), week)?.version, first)
})
test('실제 색인과 모든 스냅샷의 해시·합계·문서 연결 검증', () => {
  assert.ok(index.revisions.length >= 6)
  for (const r of index.revisions) {
    const body = readFileSync(`public/data/${r.week}-${r.version}.json`, 'utf8')
    assert.equal(createHash('sha256').update(body).digest('hex').slice(0, 16), r.version)
    const s: Snapshot = JSON.parse(body)
    assert.equal(s.week, r.week)
    assert.equal(
      s.rows.reduce((sum, p) => sum + p.periodStars, 0),
      r.total,
    )
    for (const p of s.rows)
      for (const f of Object.values(p.facts))
        if (f) assert.ok(f.refs.length && f.refs.every((id) => p.proof.some((e) => e.id === id)))
  }
})
test('필터가 원래 순위나 비교 후보를 바꾸지 않음', () => {
  const v = {
    ...initial,
    week,
    v: '691b0aceb439ce17',
    base: '84223509e52c7145',
    q: 'ICM',
    pick: 'RinDig/icm-architect,mksglu/context-mode',
    compare: '1',
  }
  assert.deepEqual(parse(encode(v)), v)
  const load = (w: string, id: string): Snapshot =>
    JSON.parse(readFileSync(`public/data/${w}-${id}.json`, 'utf8'))
  const rows = compare(load(week, v.v), load(previous(week), v.base))
  const { safe, filtered, picks } = selection(v, rows, true)
  assert.equal(safe.compare, '1')
  assert.equal(picks.length, 2)
  assert.equal(filtered[0].rank, 4)
  assert.equal(rows.find((e) => e.status === 'stay')?.prior?.periodStars, 15240)
  assert.equal(rows.filter((e) => e.status === 'out').length, 9)
})
