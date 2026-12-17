import { test, expect, type Page } from '@playwright/test'
const captureDir = process.env.STUDIO_TARGET === 'pages' ? 'test-results' : 'docs'
const start = './?week=2026-12-14&v=691b0aceb439ce17&base=84223509e52c7145'
const box = (page: Page, name: string) => page.getByRole('checkbox', { name: `${name} 비교 선택` })
const context = 'mksglu/context-mode'
const icm = 'RinDig/icm-architect'
async function ready(page: Page) {
  await expect(page.getByRole('checkbox')).toHaveCount(10)
  await page.evaluate(() => document.fonts.ready.then(() => true))
}
async function fit(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        Array.from(document.querySelectorAll('dialog,.scroll')).every(
          (e) => e.scrollWidth <= e.clientWidth + 1,
        ),
    ),
  ).toBeTruthy()
}
test('실제 주간 기록과 검색·언어·용도·정렬', async ({ page }) => {
  await page.goto(start)
  await ready(page)
  await page.screenshot({ path: `${captureDir}/desktop.png` })
  await expect(page.getByText('65,134', { exact: false }).first()).toBeVisible()
  await page.getByRole('button', { name: /연속 등장/ }).click()
  await expect(page.getByRole('checkbox')).toHaveCount(1)
  await expect(page.getByLabel('2계단 하락')).toBeVisible()
  await page.getByRole('button', { name: 'stablyai/orca 상세 보기' }).click()
  await expect(page.locator('article .prior')).toContainText('지난주 6위 · 주간 +15,240')
  await expect(page.locator('article .prior')).toContainText('+4,590')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'stablyai/orca 상세 보기' })).toBeFocused()
  await page.getByRole('button', { name: /목록 이탈/ }).click()
  await expect(page.getByRole('checkbox')).toHaveCount(9)
  await page.getByText('필터 초기화').click()
  await page.getByLabel('정렬').selectOption('periodStars')
  await expect(page.locator('ol li').first()).toContainText('orca')
  await page.getByLabel('언어', { exact: true }).selectOption('C++')
  await page.getByLabel('용도', { exact: true }).selectOption('로컬 추론')
  await expect(page.getByRole('checkbox')).toHaveCount(2)
  await page.getByRole('searchbox').fill('strata')
  await expect(page.getByRole('checkbox')).toHaveCount(1)
  await page.getByRole('searchbox').fill('존재하지 않음')
  await page.getByText('전체 목록 보기').click()
  await ready(page)
})
test('키보드 선택·해제·원문 확인, 공유 후 새 창과 뒤로 가기', async ({ page, context: browser }) => {
  await browser.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(start)
  await ready(page)
  await box(page, context).focus()
  await page.keyboard.press('Space')
  await box(page, icm).press('Space')
  await page.getByRole('button', { name: `${icm} 제거` }).press('Enter')
  await expect(box(page, icm)).not.toBeChecked()
  await page.goBack()
  await expect(box(page, icm)).toBeChecked()
  await box(page, 'stablyai/orca').press('Space')
  await expect(box(page, 'jesdga95/basalt')).toBeDisabled()
  await box(page, 'stablyai/orca').press('Space')
  await page.getByLabel('용도', { exact: true }).selectOption('에이전트 도구')
  await page.getByRole('searchbox').fill('ICM')
  await page.getByText('비교하기').press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('table')).toBeVisible()
  await dialog.locator('table summary').first().press('Enter')
  await expect(dialog.locator('table blockquote').first()).toBeVisible()
  await page.screenshot({ path: `${captureDir}/compare.png` })
  await dialog.getByText('링크 공유').click()
  await expect(dialog.getByText('복사 완료')).toBeVisible()
  const url = await page.evaluate(() => navigator.clipboard.readText())
  expect(url).toContain('base=')
  const fresh = await browser.newPage()
  await fresh.goto(url)
  await expect(fresh.getByRole('dialog').getByRole('table')).toContainText('Node.js 24.15.0')
  await fresh.locator('table summary').first().click()
  await expect(fresh.locator('table blockquote').first()).toContainText('SQLite index')
  await expect(fresh.locator('table details a').first()).toHaveAttribute(
    'href',
    'https://github.com/mksglu/context-mode/blob/main/README.md#L18',
  )
  await fresh.keyboard.press('Escape')
  await expect(fresh.getByRole('searchbox')).toHaveValue('ICM')
  await expect(fresh.getByLabel('용도', { exact: true })).toHaveValue('에이전트 도구')
  await fresh.close()
  await page.goBack()
  await expect(dialog).toHaveCount(0)
  await expect(box(page, icm)).toBeChecked()
})
test('모바일 세로 비교와 상세 화면', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(start)
  await ready(page)
  await fit(page)
  await page.screenshot({ path: `${captureDir}/mobile.png` })
  await page.getByRole('button', { name: `${context} 상세 보기` }).click()
  await page.getByText('비교에 추가').click()
  await box(page, icm).check()
  await page.getByText('비교하기').click()
  await expect(page.getByRole('article')).toHaveCount(2)
  await expect(page.locator('table')).toBeHidden()
  await page.locator('article summary').first().click()
  await expect(page.locator('article blockquote').first()).toBeVisible()
  await fit(page)
  await page.screenshot({ path: `${captureDir}/mobile-compare.png` })
  await page.setViewportSize({ width: 320, height: 700 })
  await fit(page)
  await page.keyboard.press('Escape')
  await fit(page)
})
test('통신 오류 후 선택 보존 및 재시도', async ({ page }) => {
  await page.goto(start)
  await box(page, icm).check()
  await page.route('**/data/2026-12-07-*.json', (route) => route.abort(), { times: 1 })
  await page.reload()
  await page.getByText('다시 시도').click()
  await expect(box(page, icm)).toBeChecked()
})
test('첫 주·중간 결측과 잘못된 URL', async ({ page }) => {
  await page.goto('./?week=2026-11-09')
  await expect(page.locator('aside')).toContainText('비교 자료 부족')
  await page.route('**/data/index.json', async (route) => {
    const res = await route.fetch()
    const data = await res.json()
    data.revisions = data.revisions.filter((r: { week: string }) => r.week !== '2026-12-07')
    await route.fulfill({ json: data })
  })
  await page.goto('./?week=2026-12-14&v=bad&compare=1&pick=fake/xyz&lang=NO&status=new')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: /새로 진입/ })).toBeDisabled()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByText('주소 정리').click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.locator('aside')).toContainText('비교 자료 부족')
})
test('느린 응답이 새 주차를 덮지 않음', async ({ page }) => {
  let release = () => {}
  const wait = new Promise<void>((r) => {
    release = r
  })
  await page.route('**/data/2026-11-23-*.json', async (route) => {
    await wait
    await route.continue()
  })
  const pending = page.waitForRequest('**/data/2026-11-23-*.json')
  await page.goto('./?week=2026-11-23', { waitUntil: 'domcontentloaded' })
  await pending
  await page.getByLabel('주차 선택').selectOption('2026-12-14')
  await ready(page)
  release()
  await page.waitForLoadState('networkidle')
  await expect(box(page, icm)).toBeVisible()
})
test('3개 비교, 클립보드 제한과 링크 수동 복사', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await page.goto(start)
  await ready(page)
  for (const name of [context, icm, 'stablyai/orca']) await box(page, name).check()
  await page.getByText('비교하기').click()
  await expect(page.locator('table thead th')).toHaveCount(4)
  await page.getByRole('dialog').getByText('링크 공유').click()
  await expect(page.locator('dialog input')).toHaveValue(/compare=1/)
  await fit(page)
})
test('수집 오류와 빈 목록을 구분하며 과거 기록과 분석 상태 표시', async ({ page }) => {
  for (const status of ['empty', 'error']) {
    await page.route(
      '**/data/index.json',
      async (route) => {
        const data = await (await route.fetch()).json()
        data.attempt.status = status
        await route.fulfill({ json: data })
      },
      { times: 1 },
    )
    await page.goto('./?week=2026-11-16')
    await ready(page)
    await expect(page.locator('aside')).toContainText(status === 'empty' ? '비어' : '실패')
    await page.getByRole('button', { name: 'anthropics/skills 상세 보기' }).click()
    await expect(page.locator('article')).toContainText('해당 없음')
    await expect(page.locator('article')).toContainText('오래된 분석')
    await expect(page.locator('article')).toContainText('문서 조회 성공 · 부분 분석')
  }
})
test('빈 색인·비정상 색인에서 복구하고 외부 요청 없이 두 주만 로드', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  await page.route('**/data/index.json', (r) => r.fulfill({ json: { revisions: [] } }), { times: 1 })
  await page.goto(start)
  await expect(page.getByText('아직 주간 목록이 없습니다.')).toBeVisible()
  await page.route('**/data/index.json', (r) => r.fulfill({ json: { revisions: [{ week: '?' }] } }), {
    times: 1,
  })
  await page.getByText('다시 시도').click()
  await expect(page.getByText('주간 자료를 불러오지 못했습니다.')).toBeVisible()
  await page.getByText('다시 시도').click()
  await ready(page)
  expect(requests.every((url) => new URL(url).origin === new URL(page.url()).origin)).toBe(true)
  expect(requests.filter((url) => url.includes('/data/2026-'))).toHaveLength(2)
})
