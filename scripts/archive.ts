import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import type { Catalog } from '../shared/model.ts'
import { normalize } from './normalize.ts'

function write(path: string, body: string) {
  const temp = `${path}.${process.pid}.tmp`
  writeFileSync(temp, body)
  renameSync(temp, path)
}
export function archive(
  dir: string,
  week: string,
  origin: string,
  readAt: string,
  data: unknown,
  history = false,
) {
  mkdirSync(dir, { recursive: true })
  const index = join(dir, 'index.json')
  const catalog: Catalog = existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : { revisions: [] }
  function status(value: 'ok' | 'empty' | 'error') {
    if (!history) catalog.attempt = { week, readAt, status: value }
    write(index, `${JSON.stringify(catalog, null, 2)}\n`)
    return value
  }
  let snapshot: ReturnType<typeof normalize>
  try {
    snapshot = normalize(data, week)
  } catch {
    return status('error')
  }
  if (!snapshot.rows.length) return status('empty')
  const body = JSON.stringify(snapshot)
  const version = createHash('sha256').update(body).digest('hex').slice(0, 16)
  const file = join(dir, `${week}-${version}.json`)
  if (!existsSync(file)) write(file, body)
  const prior = catalog.revisions.find((r) => r.week === week)
  if (prior?.version !== version) {
    const { rows, ...meta } = snapshot
    const entry = {
      ...meta,
      version,
      origin,
      readAt,
      count: rows.length,
      total: rows.reduce((s, r) => s + r.periodStars, 0),
    }
    if (history && prior) {
      if (!catalog.revisions.some((r) => r.version === version)) catalog.revisions.push(entry)
    } else catalog.revisions.unshift(entry)
  }
  return status('ok')
}
