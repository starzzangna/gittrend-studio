import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, ChartNoAxesCombined } from 'lucide-react'
import { previous, revision, type Catalog, type Revision } from '../shared/model.ts'
export const num = (n: number) => n.toLocaleString('ko-KR')
export const day = (week: string) => week.slice(5).replace('-', '.')
export function Chart({ index, current, before }: { index: Catalog; current: Revision; before?: Revision }) {
  const [hover, set] = useState<number | null>(null)
  const points: (Revision | undefined)[] = [current, before]
  let date = previous(current.week)
  while (points.length < 6) {
    date = previous(date)
    points.push(revision(index, date))
  }
  points.reverse()
  const peak = Math.max(...points.map((p) => p?.total ?? 0), 1)
  const diff = before ? current.total - before.total : null
  const now = hover === null ? 5 : hover
  const x = (i: number) => 3 + 18.8 * i
  const y = (r: Revision) => 94 - (78 * r.total) / peak
  const line = points
    .map((p, i) => {
      if (!p) return ''
      const last = points[i - 1],
        mid = x(i) - 9.4
      return `${(last ? `C${mid} ${y(last)} ${mid} ${y(p)} ` : 'M') + x(i)} ${y(p)}`
    })
    .join('')
  const fill = points
    .map((p, i) =>
      p && points[i - 1]
        ? `M${x(i - 1)} 102 V${y(points[i - 1] ?? p)} C${x(i) - 9.4} ${y(points[i - 1] ?? p)} ${x(i) - 9.4} ${y(p)} ${x(i)} ${y(p)} V102 Z`
        : '',
    )
    .join('')
  return (
    <section className="chart" aria-label="최근 6주 상위 10개 저장소의 주간 획득 스타 합계">
      <div className="stat">
        <strong>
          <ChartNoAxesCombined size={19} />
          주간 획득 스타
        </strong>
        <div className="amount">
          {num(current.total)}
          {before && before.total > 0 && diff !== null ? (
            <span className={diff < 0 ? 'loss' : ''}>
              {diff < 0 ? <ArrowDownRight /> : <ArrowUpRight />}
              {Math.abs((diff * 100) / before.total).toFixed(1)}%
            </span>
          ) : null}
        </div>
        <p>
          상위 {current.count}개 합계{' '}
          {diff !== null ? ` · 지난주 대비 ${diff > 0 ? '+' : ''}${num(diff)}` : ' · 비교 자료 부족'}
        </p>
      </div>
      <div className="graph">
        <svg viewBox="0 0 100 102" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="wash" x2="0" y2="100%">
              <stop stopColor="#8372ff" stopOpacity=".36" />
              <stop offset="1" stopColor="#9583ff" stopOpacity=".02" />
            </linearGradient>
          </defs>
          {[16, 55, 94].map((t) => (
            <path
              key={t}
              d={`M3 ${t} H97`}
              vectorEffect="non-scaling-stroke"
              stroke="#dcddec"
              strokeDasharray="3 4"
            />
          ))}
          <path d={fill} fill="url(#wash)" />
          <path d={line} vectorEffect="non-scaling-stroke" strokeWidth="3" stroke="#6452ee" fill="none" />
        </svg>
        {points.map(
          (p, i) =>
            p && (
              <button
                type="button"
                className="point"
                key={p.week}
                style={{ left: `${x(i)}%`, top: `${y(p) / 1.02}%` }}
                aria-label={`${p.week} 주간 스타 ${num(p.total)}`}
                onFocus={() => set(i)}
                onBlur={() => set(null)}
                onMouseEnter={() => set(i)}
                onMouseLeave={() => set(null)}
                onClick={() => set(i)}
              >
                {i === now && <b>{num(p.total)}</b>}
              </button>
            ),
        )}
        {points.map(
          (p, i) =>
            p && (
              <span key={p.week} style={{ left: `${x(i)}%` }}>
                {day(p.week)}
              </span>
            ),
        )}
      </div>
    </section>
  )
}
