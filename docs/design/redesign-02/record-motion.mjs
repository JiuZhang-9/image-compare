// Records a scripted walkthrough of proto-hairline.html (v2, full controls) to a WebM video.
// Run: node docs/design/redesign-02/record-motion.mjs
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(path.join(here, 'proto-hairline.html')).href;
const outDir = path.join(here, 'shots', 'motion');
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: outDir, size: { width: 1440, height: 900 } },
});
const page = await context.newPage();
await page.goto(url);
await page.waitForFunction(() => document.getElementById('imgB')?.complete && document.getElementById('imgB')?.naturalWidth > 0);
await page.waitForTimeout(1100); // entry motion settles

const blur = () => page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });

// 1) divider: drag handle, arrow keys, Ctrl+drag rotation, reset
let h = await page.locator('#dividerHandle').boundingBox();
await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
await page.mouse.down();
await page.mouse.move(h.x + h.width / 2 + 130, h.y + h.height / 2, { steps: 14 });
await page.mouse.up();
await page.waitForTimeout(300);
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(200);
const stage = await page.locator('#stageInner').boundingBox();
await page.keyboard.down('Control');
await page.mouse.move(stage.x + stage.width * 0.26, stage.y + stage.height * 0.5);
await page.mouse.down();
await page.mouse.move(stage.x + stage.width * 0.26, stage.y + stage.height * 0.5 + 70, { steps: 14 });
await page.mouse.up();
await page.keyboard.up('Control');
await page.waitForTimeout(450);
await page.keyboard.press('Control+m');
await page.waitForTimeout(400);

// 2) compare layouts: side by side -> overlay
await page.click('[data-cmp="side"]');
await page.waitForTimeout(650);
await page.keyboard.press('v');
await page.waitForTimeout(500);

// 3) operation target + toolbar transforms
await page.click('[data-op="a"]');
await page.click('#zoomIn');
await page.waitForTimeout(350);
await page.click('#flipHBtn');
await page.waitForTimeout(350);
await page.keyboard.press('0');
await page.click('[data-op="sync"]');
await page.waitForTimeout(250);
await page.keyboard.press('r');
await page.waitForTimeout(450);
await page.keyboard.press('0');
await page.waitForTimeout(350);

// 4) views: single -> next image -> grid -> compare
await page.click('.view[data-mode="single"]');
await page.waitForTimeout(450);
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(450);
await page.click('.view[data-mode="multi"]');
await page.waitForTimeout(550);
await page.click('.view[data-mode="compare"]');
await page.waitForTimeout(450);

// 5) filmstrip selection + Space collapse / expand
await page.click('.thumb[data-id="starry"]');
await page.waitForTimeout(500);
await page.click('.thumb[data-id="b"]');
await page.waitForTimeout(450);
await blur();
await page.keyboard.press('Space');
await page.waitForTimeout(650);
await page.keyboard.press('Space');
await page.waitForTimeout(650);

// 6) library open, search, close
await page.click('#libToggle');
await page.waitForTimeout(600);
await page.fill('#libSearch', 'lake');
await page.waitForTimeout(500);
await page.fill('#libSearch', '');
await page.click('#libClose');
await page.waitForTimeout(600);

// 7) inspector collapse + reopen
await page.click('#inspCloseBtn');
await page.waitForTimeout(600);
await page.click('#inspReopen');
await page.waitForTimeout(600);

// 8) settings dialog: light theme, back to dark
await page.click('#settingsBtn');
await page.waitForTimeout(450);
await page.click('#setThemeSeg [data-theme-pref="light"]');
await page.waitForTimeout(700);
await page.click('#setThemeSeg [data-theme-pref="dark"]');
await page.waitForTimeout(450);
await page.click('#settingsDialog [data-close="settingsDialog"].primary');
await page.waitForTimeout(450);

// 9) export -> toast + countdown
await page.click('#exportBtn');
await page.waitForTimeout(1400);
await page.waitForTimeout(2100);

const video = page.video();
await context.close();
if (video) {
  const saved = await video.path();
  const target = path.join(outDir, 'hairline-walkthrough.webm');
  fs.copyFileSync(saved, target);
  try { fs.unlinkSync(saved); } catch {}
  console.log('video:', target, fs.statSync(target).size, 'bytes');
}
await browser.close();
