import { useLayoutEffect, useRef, type ReactNode } from 'react'
import {
  ArrowUpRight,
  type Box,
  Boxes,
  BrainCircuit,
  ChevronRight,
  Database,
  Earth,
  ExternalLink,
  FolderTree,
  Layers3,
  MessageCircleMore,
  Orbit,
  Package,
  Shield,
  Star,
  Terminal,
  X,
} from 'lucide-react'
import { fields, weekMs, type Entry, type Field, type Project, type Proof } from '../shared/model.ts'
import { num } from './chart.tsx'
const icons: Record<string, [typeof Box, string]> = {
  magnitude: [Layers3, '#181923'],
  'context-mode': [Terminal, '#6347df'],
  LangBot: [MessageCircleMore, '#2378ef'],
  'icm-architect': [FolderTree, '#058272'],
  Decepticon: [Shield, '#25253c'],
  basalt: [Boxes, '#394150'],
  worldmonitor: [Earth, '#1763bf'],
  orca: [Orbit, '#2073a0'],
  Strata: [Database, '#c45c26'],
  'locally-uncensored': [BrainCircuit, '#9052cb'],
}
const colors: Record<string, string> = {
  Rust: '#db8356',
  TypeScript: '#3178c6',
  Python: '#3572a5',
  'C++': '#f34b7d',
  JavaScript: '#e7cb32',
  Go: '#00add8',
  Shell: '#76ba53',
  Java: '#b07219',
  HTML: '#e34c26',
  Swift: '#f05138',
}
export function Language({ value }: { value: string }) {
  return (
    <span className="language">
      <i style={{ background: colors[value] ?? '#888fa5' }} />
      {value}
    </span>
  )
}
export function Identity({ name }: { name: string }) {
  const [owner, repo] = name.split('/')
  const [Icon, color] = Object.hasOwn(icons, repo)
    ? icons[repo]
    : [Package, ['#5349bf', '#216bb1', '#345572', '#8f4f80'][owner.length % 4]]
  return (
    <span className="identity">
      <span className="icon" style={{ background: color }}>
        <Icon size={21} />
      </span>
      <span className="repo">
        <span>{owner} / </span>
        <b>{repo}</b>
      </span>
    </span>
  )
}
export function Change({ entry: e }: { entry: Entry }) {
  if (e.delta !== null)
    return (
      <span
        role="img"
        className={`delta ${e.delta > 0 ? 'up' : e.delta < 0 ? 'down' : ''}`}
        aria-label={e.delta ? `${Math.abs(e.delta)}계단 ${e.delta > 0 ? '상승' : '하락'}` : '순위 유지'}
      >
        {e.delta ? (e.delta > 0 ? '▲ ' : '▼ ') + Math.abs(e.delta) : '–'}
      </span>
    )
  return (
    <span className={`badge ${e.status}`}>
      {e.status === 'new' ? '진입' : e.status === 'out' ? '이탈' : '–'}
    </span>
  )
}
export function Row({
  entry: e,
  checked,
  limit,
  toggle,
  detail,
  peak,
}: {
  entry: Entry
  checked: boolean
  limit: boolean
  toggle: () => void
  detail: () => void
  peak: number
}) {
  const p = e.project
  return (
    <li className={`row grid${checked ? ' selected' : ''}`}>
      <label className="check">
        <input
          type="checkbox"
          aria-label={`${p.name} 비교 선택`}
          checked={checked}
          disabled={limit && !checked}
          onChange={toggle}
        />
      </label>
      <span className="rank">
        {e.rank}
        <Change entry={e} />
      </span>
      <button type="button" className="project" onClick={detail} aria-label={`${p.name} 상세 보기`}>
        <Identity name={p.name} />
        <span className="desc">{p.summary}</span>
      </button>
      <Language value={p.language} />
      <span className="stars">
        <span className="sr">누적 스타 </span>
        <Star size={14} />
        {num(p.stars)}
      </span>
      <span className="weekly">
        <span className="sr">주간 획득 스타 </span>+{num(p.periodStars)}
        <i style={{ width: `${(100 * p.periodStars) / Math.max(peak, 1)}%` }} />
      </span>
      <ChevronRight className="more" size={18} />
    </li>
  )
}
export const stamp = (s: string | null) =>
  s
    ? new Intl.DateTimeFormat('ko-KR', {
        timeZone: 'Asia/Seoul',
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(s))
    : '미확인'
function Evidence({ items }: { items: Proof[] }) {
  if (!items.length) return <span className="muted">미확인</span>
  return (
    <details className="evidence">
      <summary>원문 근거 {items.length}건</summary>
      {items.map((e) => (
        <div key={e.id}>
          <a href={e.href} target="_blank" rel="noreferrer">
            {e.path} · L{e.line} <ExternalLink size={12} />
          </a>
          <blockquote>{e.excerpt}</blockquote>
        </div>
      ))}
    </details>
  )
}
function FactCell({ p, field }: { p: Project; field: Field }) {
  const fact = p.facts[field]
  if (!fact) return <span className="muted">미확인</span>
  return (
    <>
      {fact.text}
      <Evidence items={p.proof.filter((e) => fact.refs.includes(e.id))} />
    </>
  )
}
const sections: [string, (e: Entry) => ReactNode][] = [
  [
    '주간 순위',
    (e) => (
      <>
        {e.status === 'out' ? '지난주 ' : ''}
        {e.rank}위 <Change entry={e} /> · 주간 +{num(e.project.periodStars)} · 누적 {num(e.project.stars)}
        {e.prior && e.delta !== null && (
          <p className="prior">
            지난주 {e.rank + e.delta}위 · 주간 +{num(e.prior.periodStars)}
            <br />
            주간 획득 차이 {e.project.periodStars >= e.prior.periodStars ? '+' : ''}
            {num(e.project.periodStars - e.prior.periodStars)}
          </p>
        )}
      </>
    ),
  ],
  [
    '용도',
    ({ project: p }) => (
      <>
        <b>{p.category}</b> · {p.language}
        <p>{p.summary}</p>
      </>
    ),
  ],
  ...Object.entries(fields).map(([key, label]): [string, (e: Entry) => ReactNode] => [
    label,
    ({ project: p }) => <FactCell p={p} field={key as Field} />,
  ]),
  [
    '문서·분석 상태',
    ({ project: p }) => (
      <>
        {p.document} · {p.quality}
        <p className="muted">
          {p.stale || (p.checkedAt && Date.now() - Date.parse(p.checkedAt) > weekMs) ? '오래된 분석 · ' : ''}
          확인 {stamp(p.checkedAt)}
        </p>
      </>
    ),
  ],
  [
    '출처',
    ({ project: p }) => (
      <>
        <a href={`https://github.com/${p.name}`} target="_blank" rel="noreferrer">
          GitHub 저장소 <ArrowUpRight size={14} />
        </a>
        <Evidence items={p.proof} />
      </>
    ),
  ],
]
export function Details({
  rows,
  close,
  toggle,
  picks,
  share,
  period,
}: {
  period: string
  share: ReactNode
  rows: Entry[]
  close: () => void
  toggle: (name: string) => void
  picks: string[]
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  const one = rows.length === 1
  const title = one ? '프로젝트 상세' : '프로젝트 비교'
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={one ? 'single' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="dialogTop">
        <h2>
          {title}
          <span className="period">{period}</span>
        </h2>
        {share}
        <button className="plain" type="button" aria-label="닫기" onClick={close}>
          <X />
        </button>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>비교 항목</th>
              {rows.map(({ project: p }) => (
                <th scope="col" key={p.name}>
                  <Identity name={p.name} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sections.map(([label, render]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {rows.map((e) => (
                  <td key={e.project.name}>{render(e)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="stack">
          {rows.map((e) => (
            <article key={e.project.name}>
              <h3>
                <Identity name={e.project.name} />
              </h3>
              <dl>
                {sections.map(([label, render]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{render(e)}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
        <p className="note">
          용도는 저장소 소개와 Journal 분석을 바탕으로 분류했습니다. 분석 상태는 Journal 기준이며 미확인은
          연결된 문서에서 확인하지 못한 항목입니다. 원문 링크는 현재 파일로 이동하므로 수집 이후 줄 번호가
          바뀔 수 있습니다.
        </p>
      </div>
      {one && (
        <div className="actions">
          <button
            type="button"
            className="primary"
            disabled={picks.length >= 3 && !picks.includes(rows[0].project.name)}
            onClick={() => toggle(rows[0].project.name)}
          >
            {picks.includes(rows[0].project.name)
              ? '비교에서 제거'
              : picks.length === 3
                ? '최대 3개 선택 가능'
                : '비교에 추가'}
          </button>
        </div>
      )}
    </dialog>
  )
}
