import { readFileSync, statSync } from 'node:fs'
import { feed, monday } from '../shared/model.ts'
import { archive } from './archive.ts'
const history: Record<string, string> = {
  '2026-11-09': 'f897b6707fd4ededb74b23ba4a596a81e0e4b493',
  '2026-11-16': '3acf3dc71bbb5e748f7ccc800059892ae36f512d',
  '2026-11-23': '0c449a56b95da8fce14eb450a3be07dabe72143e',
  '2026-11-30': '6b9efeee9d9ab92cf762e9e232e8a70761ba9f64',
  '2026-12-07': '2a9c11c6dd78c055cf2dce95558e8e5e52feb619',
}
async function collect(week: string, sha?: string) {
  const origin = sha
    ? `https://raw.githubusercontent.com/starzzangna/github-trend-journal/${sha}/content/publication.json`
    : feed
  let data: unknown
  let readAt: string | undefined
  try {
    if (process.argv.includes('--from-cache')) {
      const file = `.cache/${sha || 'reports'}.json`
      data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
      readAt = statSync(file).mtime.toISOString()
    } else {
      const res = await fetch(origin, { signal: AbortSignal.timeout(15000) })
      if (!res.ok) throw Error(`HTTP ${res.status}`)
      data = await res.json()
    }
  } catch {
    console.error(week, '조회 실패')
  }
  const result = archive('public/data', week, origin, readAt ?? new Date().toISOString(), data, !!sha)
  console.log(week, result)
  if (result !== 'ok') process.exitCode = 1
}
if (process.argv.includes('--history')) {
  for (const [week, sha] of Object.entries(history)) await collect(week, sha)
} else await collect(monday(Date.now()))
