// Phone and desktop screenshots of the seeded member for the README.
import { chromium, devices } from 'playwright'
import { mkdirSync } from 'node:fs'

const BASE = 'http://localhost:8080'
const login = await (await fetch(`${BASE}/api/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'member@example.com', password: 'password123' }),
})).json()
const session = JSON.stringify({ token: login.accessToken, expiresAt: login.expiresAt, user: login.user })
mkdirSync('shots', { recursive: true })
const browser = await chromium.launch()

async function phone(scheme, theme = 'classic') {
  const context = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2, colorScheme: scheme })
  await context.addInitScript(([s, t]) => {
    localStorage.setItem('fittrack.session', s)
    localStorage.setItem('fittrack.theme', t)
  }, [session, theme])
  const page = await context.newPage()
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
  return page
}
const snap = async (page, name) => {
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `shots/${name}.jpg`, type: 'jpeg', quality: 82 })
}

for (const scheme of ['light', 'dark']) {
  const page = await phone(scheme)
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
  await snap(page, `${scheme}-feed`)
  await page.getByRole('button', { name: 'Diet' }).click()
  await snap(page, `${scheme}-diet`)
  await page.goto(`${BASE}/progress`, { waitUntil: 'networkidle' })
  await snap(page, `${scheme}-progress`)
  await page.goto(`${BASE}/log/workouts`, { waitUntil: 'networkidle' })
  await snap(page, `${scheme}-workouts`)
  await page.getByRole('button', { name: /^Push day/ }).first().click()
  await page.waitForURL(/new/)
  await page.getByLabel('Set 1, kg').first().waitFor()
  for (const [i, label] of ['Set 1 done', 'Set 2 done'].entries()) {
    await page.getByRole('button', { name: label }).nth(0).click()
    if (i === 0) await page.getByRole('button', { name: label }).nth(1).click()
  }
  await snap(page, `${scheme}-workout`)
  await page.locator('.exercise-title').first().click()
  await page.waitForTimeout(1500)
  await snap(page, `${scheme}-exercise`)
  await page.keyboard.press('Escape')
  await page.goto(`${BASE}/log/meals`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Add food' }).click()
  await page.getByLabel('What you ate').fill('s')
  await snap(page, `${scheme}-food`)
  await page.context().close()
}

const pink = await phone('light', 'pink')
await pink.goto(`${BASE}/progress`, { waitUntil: 'networkidle' })
await snap(pink, 'pink-progress')
await pink.goto(`${BASE}/log/meals`, { waitUntil: 'networkidle' })
await pink.getByRole('button', { name: 'My foods' }).click()
await snap(pink, 'pink-library')
await pink.context().close()

const wide = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2, colorScheme: 'light' })
await wide.addInitScript((s) => localStorage.setItem('fittrack.session', s), session)
const page = await wide.newPage()
for (const [path, name] of [['/progress', 'desktop-progress'], ['/', 'desktop-feed']]) {
  await page.goto(BASE + path, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `shots/${name}.jpg`, type: 'jpeg', quality: 82 })
}
await browser.close()
