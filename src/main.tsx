import { useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  GitCompareArrows,
  Info,
  Link2,
  LoaderCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { compare, monday, type Snapshot, type Catalog } from '../shared/model.ts'
import { Chart, day } from './chart.tsx'
import { Details, Row, stamp } from './project.tsx'
import {
  catalog,
  defaults,
  encode,
  initial,
  resolve,
  selection,
  snapshot,
  sorts,
  statuses,
  useQuery,
  type View,
} from './state.ts'
import './style.css'

function Select({
  label,
  value,
  change,
  options,
  children,
}: {
  label: string
  value: string
  change: (v: string) => void
  options: string[][]
  children?: ReactNode
}) {
  return (
    <label className="select">
      {children}
      <select aria-label={label} value={value} onChange={(e) => change(e.target.value)}>
        {options.map(([v, text]) => (
          <option value={v} key={v}>
            {text}
          </option>
        ))}
      </select>
      <ChevronDown size={15} />
    </label>
  )
}
function Share({ url }: { url: string }) {
  const [status, set] = useState('')
  useEffect(() => {
    if (!status || status === 'manual') return
    const id = setTimeout(() => set(''), 2200)
    return () => clearTimeout(id)
  }, [status])
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      set('ok')
    } catch {
      set('manual')
    }
  }
  return (
    <div className="share">
      <button className="border" type="button" onClick={copy}>
        {status === 'ok' ? <Check size={16} /> : <Link2 size={16} />}
        <span aria-live="polite">{status === 'ok' ? '복사 완료' : '링크 공유'}</span>
      </button>
      {status === 'manual' && (
        <div className="manual">
          <label>
            <Copy size={14} /> 주소를 선택해 복사하세요
            <input readOnly value={url} onFocus={(e) => e.target.select()} />
          </label>
          <button className="plain" type="button" aria-label="주소 닫기" onClick={() => set('')}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
function Header({ children }: { children?: ReactNode }) {
  return (
    <header>
      <div className="wrap">
        <a className="logo" href="./">
          <img alt="" width="34" height="34" src="./logo.svg" />
          GitTrend Studio
        </a>
        <a
          className="journal"
          href="https://starzzangna.github.io/github-trend-journal/"
          target="_blank"
          rel="noreferrer"
        >
          Trend Journal <ArrowUpRight size={16} />
        </a>
        {children}
      </div>
    </header>
  )
}
function Pending({ failed, retry, empty }: { failed: boolean; retry: () => void; empty?: boolean }) {
  return (
    <div className="pending" role="status">
      {failed || empty ? (
        <>
          <p>{empty ? '아직 주간 목록이 없습니다.' : '주간 자료를 불러오지 못했습니다.'}</p>
          <button type="button" className="border" onClick={retry}>
            <RefreshCw size={15} />
            다시 시도
          </button>
        </>
      ) : (
        <>
          <LoaderCircle className="spin" />
          주간 자료를 불러오는 중입니다.
        </>
      )}
    </div>
  )
}
type Loaded = { key: string; now: Snapshot; base?: Snapshot }
function Studio({ index, retry }: { index: Catalog; retry: () => void }) {
  const { view, go } = useQuery()
  const { current, before, weeks, invalid } = resolve(index, view)
  const [data, set] = useState<Loaded>()
  const [failed, setFailed] = useState('')
  const key = `${current?.version}/${before?.version}`

  useEffect(() => {
    if (!current) return
    const controller = new AbortController()
    const signal = controller.signal
    setFailed('')
    Promise.all([snapshot(current, signal), before ? snapshot(before, signal) : undefined])
      .then(([now, base]) => {
        if (!signal.aborted) set({ key, now, base })
      })
      .catch(() => {
        if (!signal.aborted) setFailed(key)
      })
    return () => controller.abort()
  }, [current, before, key])
  if (!current) return null
  const idx = weeks.indexOf(current.week)
  const selectWeek = (week: string) => go({ ...initial, week })
  const old = current.week < monday(Date.now())
  const issue = index.attempt?.status
  const header = (
    <div className="title">
      <div>
        <h1>주간 트렌드</h1>
        <p>
          {before ? (
            <>
              {day(before.week)} 주차와 비교한 GitHub 인기 프로젝트 상위 {current.count}개입니다.
            </>
          ) : (
            'GitHub 인기 프로젝트 상위 10개를 살펴보세요.'
          )}
        </p>
      </div>
      <div className="calendar">
        <button
          className="plain"
          type="button"
          aria-label="이전 기록"
          disabled={idx === weeks.length - 1}
          onClick={() => selectWeek(weeks[idx + 1])}
        >
          <ChevronLeft size={18} />
        </button>
        <Select
          value={current.week}
          change={selectWeek}
          label="주차 선택"
          options={weeks.map((w) => [w, `${w.replaceAll('-', '.')} 주차`])}
        >
          <CalendarDays size={17} />
        </Select>
        <button
          className="plain"
          type="button"
          aria-label="다음 기록"
          disabled={idx === 0}
          onClick={() => selectWeek(weeks[idx - 1])}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  )
  if (data?.key !== key)
    return (
      <>
        <Header />
        <main className="wrap">
          {header}
          <Pending failed={failed === key} retry={retry} />
        </main>
      </>
    )
  const entries = compare(data.now, data.base)
  const {
    safe,
    picks,
    languages,
    categories,
    filtered,
    count,
    invalid: bad,
  } = selection(view, entries, !!before)
  const state = { ...safe, week: current.week, v: current.version, base: before?.version ?? 'none' }
  const update = (changes: Partial<View>, replace = false) => go({ ...state, ...changes }, replace)
  const toggle = (name: string) => {
    const next = picks.includes(name) ? picks.filter((n) => n !== name) : [...picks, name].slice(0, 3)
    update({ pick: next.join(','), detail: '', compare: '' })
  }
  const find = (name: string) => {
    const entry = entries.find((e) => e.project.name === name)
    if (!entry) throw Error('선택한 프로젝트가 없습니다.')
    return entry
  }
  const peak = Math.max(
    ...entries
      .filter((e) => (e.status === 'out') === (safe.status === 'out'))
      .map((e) => e.project.periodStars),
  )
  const url = new URL(location.pathname, location.origin)
  url.search = encode(state)
  const share = <Share key={url.href} url={url.href} />
  const comparing = !!safe.compare && !safe.detail
  return (
    <>
      <Header>{share}</Header>
      <main className={`wrap ${picks.length ? 'padded' : ''}`}>
        {header}
        {(invalid || bad) && (
          <aside role="alert">
            공유 주소에 유효하지 않은 조건이 있어 사용 가능한 자료로 표시했습니다.{' '}
            <button className="text" type="button" onClick={() => update({}, true)}>
              주소 정리
            </button>
          </aside>
        )}
        {issue && issue !== 'ok' && (
          <aside role="status">
            {index.attempt?.week}{' '}
            {issue === 'empty' ? '원본 목록이 비어 있습니다.' : '원본 수집에 실패했습니다.'} 이전 정상 기록을
            표시합니다.
          </aside>
        )}
        {old && (
          <div className="historic">
            과거 기록 · {current.week} 기준{' '}
            {idx > 0 && (
              <button type="button" className="text" onClick={() => selectWeek(weeks[0])}>
                최신 주차 보기
              </button>
            )}
          </div>
        )}
        <Chart index={index} current={current} before={before} />
        <div className="listHeading">
          <h2>프로젝트 탐색</h2>
          <details className="help">
            <summary>
              <Info size={15} /> 집계 기준
            </summary>
            <div>
              한국 시간 월요일 기준의 주간 Trending 상위 10개입니다. 진입은 지난주 상위 10개에 없던
              프로젝트이며 신규 생성 여부와 무관합니다. 이탈 항목의 수치는 지난주 기준입니다. 주간 스타는 해당
              보고서 기간에 얻은 수이며 누적 수의 차이로 계산하지 않습니다.
            </div>
          </details>
        </div>
        {!before && <aside>비교 자료 부족 · 직전 주 기록이 없어 해당 주의 순위만 표시합니다.</aside>}
        <div className="toolbar">
          <fieldset className="tabs" aria-label="목록 변화">
            {statuses.map(([s, label]) => (
              <button
                type="button"
                key={s}
                disabled={!!s && !before}
                aria-pressed={safe.status === s}
                onClick={() => update({ status: s })}
              >
                {label}
                <b>{!before && s ? '–' : count(s)}</b>
              </button>
            ))}
          </fieldset>
          <div className="filters">
            <label className="search">
              <Search size={17} />
              <input
                aria-label="프로젝트 검색"
                type="search"
                placeholder="프로젝트 검색"
                maxLength={100}
                value={safe.q}
                onChange={(e) => update({ q: e.target.value }, !!safe.q)}
              />
            </label>
            <Select
              label="언어"
              value={safe.lang}
              change={(lang) => update({ lang })}
              options={[['', '모든 언어'], ...languages.map((v) => [v, v])]}
            />
            <Select
              label="용도"
              value={safe.category}
              change={(category) => update({ category })}
              options={[['', '모든 용도'], ...categories.map((v) => [v, v])]}
            />
            <Select label="정렬" value={safe.sort} change={(sort) => update({ sort })} options={sorts} />
          </div>
        </div>
        {(safe.q || safe.lang || safe.category || safe.status === 'out') && (
          <div className="results" role="status">
            {safe.status === 'out' ? `지난주 ${day(before?.week ?? '')} 기준 · ` : ''}
            {filtered.length}개 결과{' '}
            <button type="button" className="text" onClick={() => update(defaults)}>
              필터 초기화
            </button>
          </div>
        )}
        <div className="panel">
          <div className="grid headings">
            <span>비교</span>
            <span>순위</span>
            <span>프로젝트</span>
            <span>언어</span>
            <span>누적 스타</span>
            <span>주간 스타</span>
          </div>
          <ol>
            {filtered.map((e) => (
              <Row
                key={e.project.name}
                entry={e}
                checked={picks.includes(e.project.name)}
                limit={picks.length >= 3}
                toggle={() => toggle(e.project.name)}
                peak={peak}
                detail={() => update({ detail: e.project.name })}
              />
            ))}
          </ol>
          {!filtered.length && (
            <div className="empty">
              <Search size={28} />
              <b>조건에 맞는 프로젝트가 없습니다.</b>
              <button type="button" className="border" onClick={() => update(defaults)}>
                전체 목록 보기
              </button>
            </div>
          )}
        </div>
        <footer>
          <span>
            출처 ·{' '}
            <a href={current.origin} target="_blank" rel="noreferrer">
              GitHub Trend Journal <ArrowUpRight size={13} />
            </a>
          </span>
          <span>한국 시간 기준 · {before ? `${day(before.week)} 주차와 비교` : '비교 자료 부족'}</span>
          <details>
            <summary>데이터 기록</summary>
            {[current, before].map(
              (r) =>
                r && (
                  <p key={r.week}>
                    <a href={r.origin} target="_blank" rel="noreferrer">
                      {r.week}
                    </a>{' '}
                    · 원본 수집 {stamp(r.collectedAt)} · 발행 {stamp(r.publishedAt)} · Studio 조회{' '}
                    {stamp(r.readAt)} · 버전 {r.version}
                  </p>
                ),
            )}
          </details>
        </footer>
      </main>
      {!!picks.length && (
        <div className="tray">
          <div className="wrap">
            <strong aria-live="polite">
              <GitCompareArrows size={19} /> 비교 <b>{picks.length}/3</b>
            </strong>
            <div className="chips">
              {picks.map((name) => (
                <button key={name} type="button" aria-label={`${name} 제거`} onClick={() => toggle(name)}>
                  <span>{name.split('/')[1]}</span>
                  <X size={14} />
                </button>
              ))}
            </div>
            <button
              type="button"
              className="primary"
              disabled={picks.length < 2}
              onClick={() => update({ compare: '1' })}
            >
              {picks.length < 2 ? '1개 더 선택' : '비교하기'}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
      {(safe.detail || comparing) && (
        <Details
          period={before ? `${day(before.week)} → ${day(current.week)}` : current.week}
          rows={comparing ? picks.map(find) : [find(safe.detail)]}
          close={() => update({ compare: '', detail: '' })}
          toggle={toggle}
          picks={picks}
          share={share}
        />
      )}
    </>
  )
}
function App() {
  const [index, set] = useState<Catalog>()
  const [failed, fail] = useState(false)
  const [attempt, reload] = useState(0)
  const retry = () => {
    set(undefined)
    fail(false)
    reload((a) => a + 1)
  }
  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    catalog(signal)
      .then((i) => {
        if (!signal.aborted) set(i)
      })
      .catch(() => {
        if (!signal.aborted) fail(true)
      })
    return () => controller.abort()
  }, [attempt])
  if (!index?.revisions.length)
    return (
      <>
        <Header />
        <Pending
          failed={failed || index?.attempt?.status === 'error'}
          empty={!!index && index.attempt?.status !== 'error'}
          retry={retry}
        />
      </>
    )
  return <Studio index={index} retry={retry} />
}
const root = document.getElementById('root')
if (root) createRoot(root).render(<App />)
