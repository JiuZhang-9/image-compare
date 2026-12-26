// Capture the running renderer (vite dev server) in key states for visual verification.
// Usage: node docs/design/redesign-02/capture-app.mjs <outDir> [port]
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(process.argv[2] || path.join(here, 'shots', 'app-current'));
const port = process.argv[3] || '8123';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForTimeout(400);

const files = ['pier-golden-1200.jpg', 'pier-golden-v2-1200.jpg', 'starry-sky.jpg', 'beach-hut.jpg', 'lake-view.jpg', 'waterfall.jpg', 'railway.jpg']
  .map((f) => path.join(here, 'assets', f));
await page.locator('input[type="file"]').first().setInputFiles(files);
await page.waitForTimeout(1200);
await page.screenshot({ path: path.join(outDir, '01-compare-dark.png') });

// side-by-side
await page.locator('button[aria-pressed]').filter({ hasText: '左右对比' }).first().click().catch(() => {});
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(outDir, '02-compare-side-dark.png') });
await page.locator('button[aria-pressed]').filter({ hasText: '重叠对比' }).first().click().catch(() => {});
await page.waitForTimeout(400);

// single
await page.getByRole('tab', { name: /单图/ }).click().catch(async () => {
  await page.locator('button[title^="单图"]').first().click().catch(() => {});
});
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(outDir, '03-single-dark.png') });

// grid
await page.locator('button[title^="网格"], button[title^="多图"], [role="tab"]:has-text("网格")').first().click().catch(() => {});
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(outDir, '04-grid-dark.png') });

// back to compare
await page.locator('[role="tab"]:has-text("A/B"), button[title^="A/B"]').first().click().catch(() => {});
await page.waitForTimeout(500);

// library
await page.locator('button[title^="显示/隐藏图集"]').first().click().catch(() => {});
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(outDir, '05-library-dark.png') });
await page.locator('button[title^="显示/隐藏图集"]').first().click().catch(() => {});
await page.waitForTimeout(400);

// settings
await page.locator('button[title^="设置"]').first().click().catch(() => {});
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(outDir, '06-settings-dark.png') });
await page.keyboard.press('Escape');
await page.waitForTimeout(300);

// about
await page.locator('button[title^="关于"]').first().click().catch(() => {});
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(outDir, '07-about-dark.png') });
await page.keyboard.press('Escape');
await page.waitForTimeout(300);

// light theme
await page.locator('button[title*="浅色"], button[title*="深色"]').first().click().catch(() => {});
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(outDir, '08-compare-light.png') });

console.log('saved to', outDir, 'errors:', errors.length, errors.slice(0, 3).join(' | '));
await browser.close();
