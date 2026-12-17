import { readFileSync, readdirSync, statSync } from 'node:fs'
import { latest, previous, revision, type Catalog } from '../shared/model.ts'
const dir = 'public/data/'
const size = (name: string) => statSync(dir + name).size
const index: Catalog = JSON.parse(readFileSync(`${dir}index.json`, 'utf8'))
const week = latest(index)[0]
if (!week) throw Error('측정할 주차가 없습니다.')
const load = [week, previous(week)]
  .map((w) => revision(index, w))
  .flatMap((r) => (r ? [`${r.week}-${r.version}.json`] : []))
const all = readdirSync(dir)
  .filter((name) => name.endsWith('.json'))
  .reduce((s, n) => s + size(n), 0)
const initial = load.reduce((s, n) => s + size(n), size('index.json'))
console.log({
  week,
  load,
  initialBytes: initial,
  archiveBytes: all,
  excludedPercent: ((1 - initial / all) * 100).toFixed(1),
})
