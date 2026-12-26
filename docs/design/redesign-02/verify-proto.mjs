// Functional + visual verification for proto-hairline.html (v2, full controls restored)
// Run: node docs/design/redesign-02/verify-proto.mjs
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(path.join(here, 'proto-hairline.html')).href;
const outDir = path.join(here, 'shots', 'proto-states');
fs.mkdirSync(outDir, { recursive: true });

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
const consoleErrors = [];
page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
page.on('pageerror', (err) => consoleErrors.push(String(err)));

await page.goto(url);
await page.waitForFunction(() => document.getElementById('imgB')?.complete && document.getElementById('imgB')?.naturalWidth > 0);
await page.waitForTimeout(900);

const text = (sel) => page.locator(sel).innerText();
const shot = async (name) => page.screenshot({ path: path.join(outDir, name) });
const hasClass = (sel, cls) => page.locator(sel).evaluate((el, c) => el.classList.contains(c), cls);
const transformOf = (sel) => page.locator(sel).evaluate((el) => el.style.transform);
const countImages = () => page.locator('#thumbs .thumb').count();

// 1. restored chrome present
for (const id of ['importBtn', 'libToggle', 'inspTopToggle', 'clearBtn', 'themeBtn', 'langBtn', 'settingsBtn', 'aboutBtn', 'exportBtn']) {
  check(`topbar control #${id} exists`, await page.locator(`#${id}`).count() === 1);
}
for (const id of ['zoomOut', 'zoomValue', 'zoomIn', 'infoToggle', 'fitBtn', 'resetBtn', 'flipHBtn', 'flipVBtn', 'rotCcwBtn', 'rotCwBtn', 'resetAllBtn']) {
  check(`toolbar control #${id} exists`, await page.locator(`#${id}`).count() === 1);
}
check('compare layout controls exist', await page.locator('[data-cmp="side"]').count() === 1 && await page.locator('[data-cmp="overlay"]').count() === 1);
check('operation target controls exist', await page.locator('[data-op="sync"]').count() === 1 && await page.locator('[data-op="a"]').count() === 1 && await page.locator('[data-op="b"]').count() === 1);
check('inspector header has delete + close', await page.locator('#inspDeleteBtn').count() === 1 && await page.locator('#inspCloseBtn').count() === 1);
check('initial mode compare overlay', await hasClass('#stage', 'mode-compare') && await hasClass('#stage', 'cmp-overlay'));
check('initial split 50.0%', (await text('#readout')) === '50.0%', await text('#readout'));
const clip0 = await page.locator('#layerA').evaluate((el) => getComputedStyle(el).clipPath);
check('A layer clipped by polygon', clip0.startsWith('polygon('), clip0.slice(0, 60));
const arcBox = await page.locator('#arcTop').boundingBox();
const stageBox = await page.locator('#stageInner').boundingBox();
check('arc handles fully inside stage', arcBox && stageBox && arcBox.x >= stageBox.x && arcBox.y >= stageBox.y && arcBox.x + arcBox.width <= stageBox.x + stageBox.width + 1 && arcBox.y + arcBox.height <= stageBox.y + stageBox.height + 1);
await shot('01-compare-overlay-dark.png');

// 2. compare layouts
await page.click('[data-cmp="side"]');
await page.waitForTimeout(350);
check('side-by-side layout switches', await hasClass('#stage', 'cmp-side') && await page.locator('#sideView').isVisible() && !(await page.locator('#overlayView').isVisible()));
check('side-by-side images loaded', await page.locator('#imgSideA').evaluate((el) => el.naturalWidth > 0) && await page.locator('#imgSideB').evaluate((el) => el.naturalWidth > 0));
await shot('02-compare-side-dark.png');
await page.keyboard.press('v');
await page.waitForTimeout(300);
check('V toggles back to overlay', await hasClass('#stage', 'cmp-overlay'));
// leaving compare while in side layout must not leak the side panes into single view
await page.click('[data-cmp="side"]');
await page.waitForTimeout(300);
await page.keyboard.press('1');
await page.waitForTimeout(350);
check('single view from side layout hides side panes', !(await page.locator('#sideView').isVisible()) && await page.locator('#overlayView').isVisible() && await page.locator('#imgB').isVisible());
await page.keyboard.press('2');
await page.waitForTimeout(350);
check('2 from single opens compare in overlay layout', await hasClass('#stage', 'mode-compare') && await hasClass('#stage', 'cmp-overlay'));

// 3. operation target transforms
await page.click('[data-op="a"]');
await page.click('#zoomIn');
await page.waitForTimeout(150);
check('adjust A zooms only A', (await transformOf('#imgA')).includes('scale(1.1)') && (await transformOf('#imgB')).includes('scale(1)'), `${await transformOf('#imgA')} | ${await transformOf('#imgB')}`);
check('zoom readout shows operation transform', (await text('#zoomValue')) === '110% · 0°', await text('#zoomValue'));
await page.click('[data-op="b"]');
await page.click('#flipHBtn');
await page.waitForTimeout(150);
check('adjust B flips only B', (await transformOf('#imgB')).includes('scaleX(-1)') && !(await transformOf('#imgA')).includes('scaleX(-1)'));
await page.click('[data-op="sync"]');
await page.click('#rotCwBtn');
await page.waitForTimeout(150);
check('sync rotates both', (await transformOf('#imgA')).includes('rotate(90deg)') && (await transformOf('#imgB')).includes('rotate(90deg)'), `${await transformOf('#imgA')}`);
await page.keyboard.press('Control+m');
await page.waitForTimeout(300);
check('Ctrl+M resets shapes to identity', (await transformOf('#imgA')).includes('scale(1) rotate(0deg)') && (await transformOf('#imgB')).includes('scale(1) rotate(0deg)'), await transformOf('#imgA'));
check('Ctrl+M resets divider', (await text('#readout')) === '50.0%' && (await text('#angle-value')) === '0°');

// toolbar transform buttons & keyboard
await page.click('#zoomIn');
await page.click('#zoomIn');
await page.click('#fitBtn');
check('fit resets zoom only', (await text('#zoomValue')) === '100% · 0°', await text('#zoomValue'));
await page.keyboard.press('r');
await page.waitForTimeout(150);
check('R rotates image 90° (not divider)', (await text('#zoomValue')) === '100% · 90°' && (await text('#angle-value')) === '0°', `${await text('#zoomValue')} / angle ${await text('#angle-value')}`);
await page.keyboard.press('Shift+r');
check('Shift+R rotates 45° more', (await text('#zoomValue')) === '100% · 135°', await text('#zoomValue'));
await page.keyboard.press('Alt+r');
check('Alt+R rotates -90°', (await text('#zoomValue')) === '100% · 45°', await text('#zoomValue'));
await page.keyboard.press('0');
check('0 resets current transform', (await text('#zoomValue')) === '100% · 0°', await text('#zoomValue'));
await page.keyboard.press('Control+z');
await page.waitForTimeout(150);
check('Ctrl+Z undoes reset', (await text('#zoomValue')) === '100% · 45°', await text('#zoomValue'));
await page.keyboard.press('Control+m');
await page.waitForTimeout(200);
await page.keyboard.press('d');
check('D flips horizontal', (await transformOf('#imgB')).includes('scaleX(-1)'));
await page.keyboard.press('Control+d');
check('Ctrl+D flips vertical', (await transformOf('#imgB')).includes('scaleY(-1)'));
const flHActive = await page.locator('#flipHBtn').evaluate((el) => el.classList.contains('is-active'));
check('flip buttons reflect active state', flHActive);
await page.keyboard.press('Control+m');
await page.waitForTimeout(200);

// 4. info toggle
await page.click('#infoToggle');
await page.waitForTimeout(150);
check('info toggle hides info cards', await hasClass('#stage', 'hide-info') && !(await page.locator('#cardA').isVisible()));
await page.keyboard.press('Tab');
await page.waitForTimeout(150);
check('Tab shows info again', !(await hasClass('#stage', 'hide-info')) && await page.locator('#cardA').isVisible());

// 5. filmstrip collapse (Space) + expand button
await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
await page.keyboard.press('Space');
await page.waitForTimeout(320);
check('Space collapses filmstrip', await hasClass('#main', 'film-closed') && !(await page.locator('.film-row').isVisible()) && await page.locator('#filmstrip .film-collapsed').isVisible());
await shot('03-filmstrip-collapsed.png');
await page.click('#filmExpandBtn');
await page.waitForTimeout(320);
check('expand button restores filmstrip', !(await hasClass('#main', 'film-closed')) && await page.locator('.film-row').isVisible());
await page.click('#filmCollapseBtn');
await page.waitForTimeout(320);
await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
await page.keyboard.press('Space');
await page.waitForTimeout(320);
check('Space expands collapsed filmstrip', !(await hasClass('#main', 'film-closed')));

// 6. filmstrip selection, A/B roles
await page.click('.thumb[data-id="starry"]');
await page.waitForTimeout(250);
check('click thumb sets B', (await text('#labelBFile')) === 'starry-sky.jpg', await text('#labelBFile'));
await page.click('.thumb[data-id="lake"]', { modifiers: ['Shift'] });
await page.waitForTimeout(250);
check('shift-click thumb sets A', (await text('#labelAFile')) === 'lake-view.jpg', await text('#labelAFile'));
await page.click('.thumb[data-id="lake"]', { modifiers: ['Shift'] });
await page.waitForTimeout(200);
await page.click('.thumb[data-id="a"]', { modifiers: ['Shift'] });
await page.waitForTimeout(250);
check('shift-click can restore A', (await text('#labelAFile')) === 'pier-golden@2x.jpg', await text('#labelAFile'));
await page.click('.thumb[data-id="b"]');
await page.waitForTimeout(250);

// C swaps in compare; arrows cycle in single; C next in single
await page.keyboard.press('c');
await page.waitForTimeout(200);
check('C swaps A/B in compare', (await text('#labelAFile')) === 'pier-golden-v2@2x.jpg' && (await text('#labelBFile')) === 'pier-golden@2x.jpg', `${await text('#labelAFile')} / ${await text('#labelBFile')}`);
await page.keyboard.press('c');
await page.waitForTimeout(200);
await page.click('.view[data-mode="single"]');
await page.waitForTimeout(300);
check('single mode shows single info', await page.locator('#singleInfo').isVisible());
await shot('04-single-dark.png');
const firstName = await text('#singleName');
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(200);
const afterArrow = await text('#singleName');
check('ArrowRight cycles image in single', afterArrow !== firstName, `${firstName} -> ${afterArrow}`);
await page.keyboard.press('c');
await page.waitForTimeout(200);
const secondName = await text('#singleName');
check('C next image in single', secondName !== afterArrow, `${afterArrow} -> ${secondName}`);
await page.keyboard.press('Shift+c');
await page.waitForTimeout(200);
check('Shift+C previous image in single', (await text('#singleName')) === afterArrow, `${secondName} -> ${await text('#singleName')}`);
await page.click('.view[data-mode="multi"]');
await page.waitForTimeout(350);
check('grid mode shows 7 items', await page.locator('.multi-item').count() === 7, `count=${await page.locator('.multi-item').count()}`);
await shot('05-grid-dark.png');
await page.click('.multi-item:nth-child(3)');
await page.waitForTimeout(300);
check('click grid item opens single', await hasClass('#stage', 'mode-single') && (await text('#singleName')).includes('starry-sky'));
await page.keyboard.press('2');
await page.waitForTimeout(400);
check('2 returns to compare overlay', await hasClass('#stage', 'mode-compare') && await hasClass('#stage', 'cmp-overlay'));

// 7. divider interactions
const handle = await page.locator('#dividerHandle').boundingBox();
const before = await text('#readout');
await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
await page.mouse.down();
await page.mouse.move(handle.x + handle.width / 2 + 160, handle.y + handle.height / 2, { steps: 8 });
await page.mouse.up();
await page.waitForTimeout(150);
const afterDrag = await text('#readout');
check('drag handle moves split horizontally', parseFloat(afterDrag) > 55, `${before} -> ${afterDrag}`);
check('inspector split synced', (await text('#split-value')) === afterDrag, `${await text('#split-value')} vs ${afterDrag}`);
await page.keyboard.press('ArrowLeft');
const afterKey = await text('#readout');
check('ArrowLeft moves split back', parseFloat(afterKey) < parseFloat(afterDrag), `${afterDrag} -> ${afterKey}`);
// Ctrl+drag rotates divider around its fixed pivot (pivot was moved earlier by drag + arrow key)
const sb = await page.locator('#stageInner').boundingBox();
const pivotBeforeRotate = await page.locator('#dividerHandle').boundingBox();
const pivotCentre = { x: pivotBeforeRotate.x + pivotBeforeRotate.width / 2, y: pivotBeforeRotate.y + pivotBeforeRotate.height / 2 };
const cx = sb.x + sb.width * 0.3;
const cy = sb.y + sb.height * 0.5;
await page.keyboard.down('Control');
await page.mouse.move(cx, cy);
await page.mouse.down();
await page.mouse.move(cx, cy + 80, { steps: 6 });
await page.mouse.up();
await page.keyboard.up('Control');
await page.waitForTimeout(150);
const angleAfterDrag = await text('#angle-value');
check('Ctrl+drag rotates divider', angleAfterDrag !== '0°', angleAfterDrag);
const pivotAfterRotate = await page.locator('#dividerHandle').boundingBox();
check('pivot stays fixed during rotation', Math.abs((pivotAfterRotate.x + pivotAfterRotate.width / 2) - pivotCentre.x) < 2 && Math.abs((pivotAfterRotate.y + pivotAfterRotate.height / 2) - pivotCentre.y) < 2, JSON.stringify({ pivotCentre, after: { x: pivotAfterRotate.x + pivotAfterRotate.width / 2, y: pivotAfterRotate.y + pivotAfterRotate.height / 2 } }));
await shot('06-compare-rotated-free.png');
await page.keyboard.press('Control+m');
await page.waitForTimeout(250);
// middle click places divider
await page.mouse.move(sb.x + sb.width * 0.3, sb.y + sb.height * 0.4);
await page.mouse.down({ button: 'middle' });
await page.mouse.move(sb.x + sb.width * 0.3 + 10, sb.y + sb.height * 0.4, { steps: 2 });
await page.mouse.up({ button: 'middle' });
await page.waitForTimeout(150);
check('middle-click places divider near 30%', Math.abs(parseFloat(await text('#readout')) - 30) < 3, await text('#readout'));
await page.keyboard.press('Control+m');
await page.waitForTimeout(200);

// wheel zoom
await page.mouse.move(sb.x + sb.width * 0.4, sb.y + sb.height * 0.4);
await page.mouse.wheel(0, -120);
await page.waitForTimeout(150);
check('wheel zoom in', (await text('#zoomValue')) === '110% · 0°', await text('#zoomValue'));
await page.mouse.wheel(0, 120);
await page.waitForTimeout(100);
check('wheel zoom back', (await text('#zoomValue')) === '100% · 0°', await text('#zoomValue'));

// 8. library panel
await page.click('#libToggle');
await page.waitForTimeout(350);
check('library opens from topbar', await hasClass('#library', 'is-open') && await page.locator('#libSearch').isVisible());
await page.fill('#libSearch', 'lake');
await page.waitForTimeout(150);
check('library search filters', await page.locator('#libList .lib-item').count() === 1, `count=${await page.locator('#libList .lib-item').count()}`);
await shot('07-library-open.png');
await page.click('#libList .lib-item');
await page.waitForTimeout(300);
check('library click sets B', (await text('#labelBFile')) === 'lake-view.jpg', await text('#labelBFile'));
await page.click('.thumb[data-id="b"]');
await page.fill('#libSearch', '');
await page.click('#libClose');
await page.waitForTimeout(300);
check('library closes', !(await hasClass('#library', 'is-open')));
await page.keyboard.press('Control+b');
await page.waitForTimeout(300);
check('Ctrl+B toggles library', await hasClass('#library', 'is-open'));
await page.keyboard.press('Control+f');
await page.waitForTimeout(150);
check('Ctrl+F focuses library search', await page.locator('#libSearch').evaluate((el) => document.activeElement === el));
await page.keyboard.press('Escape');
await page.locator('#libSearch').blur();
await page.keyboard.press('Control+b');
await page.waitForTimeout(300);
check('Ctrl+B closes library', !(await hasClass('#library', 'is-open')));

// 9. inspector panel controls
await page.click('#inspCloseBtn');
await page.waitForTimeout(350);
check('inspector close button collapses', await hasClass('#app', 'insp-collapsed') && await page.locator('#inspReopen').isVisible());
await shot('08-inspector-collapsed.png');
await page.click('#inspReopen');
await page.waitForTimeout(350);
check('inspector reopen tab works', !(await hasClass('#app', 'insp-collapsed')));
await page.keyboard.press('Control+Shift+b');
await page.waitForTimeout(350);
check('Ctrl+Shift+B toggles inspector', await hasClass('#app', 'insp-collapsed'));
await page.click('#inspTopToggle');
await page.waitForTimeout(350);
check('topbar inspector toggle works', !(await hasClass('#app', 'insp-collapsed')));

// 10. settings dialog (theme / motion / language)
await page.click('#settingsBtn');
await page.waitForTimeout(250);
check('settings dialog opens', await page.locator('#settingsDialog').evaluate((el) => el.open));
await shot('09-settings.png');
await page.click('#setThemeSeg [data-theme-pref="light"]');
await page.waitForTimeout(250);
check('settings theme -> light', await page.locator('html').getAttribute('data-theme') === 'light');
await page.click('#setMotionBtn');
check('settings motion toggles', await hasClass('html', 'reduce-motion'));
await page.click('#setLangSeg [data-lang="en"]');
await page.waitForTimeout(250);
check('language switches to English', (await text('#importBtn')).trim() === 'Import' && (await text('.view[data-mode="compare"]')).trim() === 'A/B Compare', `${(await text('#importBtn')).trim()} / ${(await text('.view[data-mode="compare"]')).trim()}`);
await page.click('#setLangSeg [data-lang="zh"]');
await page.click('#setMotionBtn');
await page.click('#setThemeSeg [data-theme-pref="dark"]');
await page.waitForTimeout(250);
check('language switches back to Chinese', (await text('#importBtn')).trim() === '导入');
await page.click('#settingsDialog [data-close="settingsDialog"].primary');
await page.waitForTimeout(250);
check('settings dialog closes', !(await page.locator('#settingsDialog').evaluate((el) => el.open)));
await page.keyboard.press('Control+,');
await page.waitForTimeout(200);
check('Ctrl+, opens settings', await page.locator('#settingsDialog').evaluate((el) => el.open));
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
check('Escape closes settings', !(await page.locator('#settingsDialog').evaluate((el) => el.open)));

// 11. about dialog
await page.click('#aboutBtn');
await page.waitForTimeout(250);
check('about dialog opens', await page.locator('#aboutDialog').evaluate((el) => el.open));
await page.click('#aboutUpdateBtn');
await page.waitForTimeout(200);
check('about check-update shows toast', await page.locator('#toast').evaluate((el) => el.classList.contains('is-on')) && (await text('#toastTitle')).includes('最新版本'), await text('#toastTitle'));
await page.click('#aboutDialog [data-close="aboutDialog"].primary');
await page.waitForTimeout(250);
check('about dialog closes', !(await page.locator('#aboutDialog').evaluate((el) => el.open)));

// 12. help dialog
await page.keyboard.press('?');
await page.waitForTimeout(250);
check('? opens help with shortcut rows', await page.locator('#helpDialog').evaluate((el) => el.open) && (await page.locator('#helpGrid .shortcut-row').count()) >= 15, `rows=${await page.locator('#helpGrid .shortcut-row').count()}`);
await shot('10-help.png');
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
check('Escape closes help', !(await page.locator('#helpDialog').evaluate((el) => el.open)));

// 13. theme button / T
await page.click('#themeBtn');
await page.waitForTimeout(300);
check('theme button toggles light', await page.locator('html').getAttribute('data-theme') === 'light');
await shot('11-compare-light.png');
await page.keyboard.press('t');
await page.waitForTimeout(300);
check('T toggles back to dark', await page.locator('html').getAttribute('data-theme') === 'dark');

// 14. context menu: set B, rename, delete
await page.click('.thumb[data-id="starry"]', { button: 'right' });
await page.waitForTimeout(200);
check('right-click thumb opens context menu', await hasClass('#ctxMenu', 'is-open') && await page.locator('#ctxMenu [data-ctx="setB"]').isVisible());
await page.click('#ctxMenu [data-ctx="setB"]');
await page.waitForTimeout(250);
check('context menu set B', (await text('#labelBFile')) === 'starry-sky.jpg');
await page.click('.thumb[data-id="b"]');
await page.waitForTimeout(200);
await page.click('.thumb[data-id="starry"]', { button: 'right' });
await page.waitForTimeout(150);
await page.click('#ctxMenu [data-ctx="rename"]');
await page.waitForTimeout(250);
check('rename dialog opens', await page.locator('#renameDialog').evaluate((el) => el.open));
await page.fill('#renameInput', 'starfield.jpg');
await page.click('#renameSaveBtn');
await page.waitForTimeout(300);
check('rename updates thumb', (await text('.thumb[data-id="starry"] .thumb-name')) === 'starfield.jpg', await text('.thumb[data-id="starry"] .thumb-name'));
// rename back to keep the set consistent
await page.click('.thumb[data-id="starry"]', { button: 'right' });
await page.waitForTimeout(150);
await page.click('#ctxMenu [data-ctx="rename"]');
await page.fill('#renameInput', 'starry-sky.jpg');
await page.click('#renameSaveBtn');
await page.waitForTimeout(250);
await page.click('.thumb[data-id="railway"]', { button: 'right' });
await page.waitForTimeout(150);
await page.click('#ctxMenu [data-ctx="delete"]');
await page.waitForTimeout(300);
check('context menu delete removes image', await countImages() === 6, `count=${await countImages()}`);
await page.click('.thumb[data-id="starry"]', { button: 'right' });
await page.waitForTimeout(150);
await page.click('#ctxMenu [data-ctx="delete"]');
await page.waitForTimeout(300);
check('deleting more reduces count', await countImages() === 5);

// 15. clear confirm -> empty state -> restore sample set
await page.click('#clearBtn');
await page.waitForTimeout(250);
check('clear opens confirm dialog', await page.locator('#clearDialog').evaluate((el) => el.open));
await shot('12-clear-confirm.png');
await page.click('#clearConfirmBtn');
await page.waitForTimeout(350);
check('clear empties set and shows empty state', await countImages() === 0 && await page.locator('#emptyState').isVisible() && await page.locator('#exportBtn').isDisabled());
await shot('13-empty-state.png');
await page.click('#restoreBtn');
await page.waitForTimeout(400);
check('restore sample set brings 7 images back', await countImages() === 7 && (await text('#labelBFile')) === 'pier-golden-v2@2x.jpg');

// 16. inspector delete active
await page.click('#inspDeleteBtn');
await page.waitForTimeout(300);
check('inspector delete removes current B', await countImages() === 6 && (await text('#labelBFile')) !== 'pier-golden-v2@2x.jpg', await text('#labelBFile'));
await page.click('#clearBtn');
await page.waitForTimeout(200);
await page.click('#clearConfirmBtn');
await page.waitForTimeout(250);
await page.click('#restoreBtn');
await page.waitForTimeout(350);

// 17. export PNG overlay + side
const [download] = await Promise.all([
  page.waitForEvent('download', { timeout: 8000 }),
  page.click('#exportBtn'),
]);
const dlName = download.suggestedFilename();
check('export downloads PNG', /^pier-golden-split-\d+\.png$/.test(dlName), dlName);
const dlPath = path.join(outDir, 'export-overlay.png');
await download.saveAs(dlPath);
check('exported overlay PNG non-trivial', fs.statSync(dlPath).size > 50000, `${fs.statSync(dlPath).size} bytes`);
await page.waitForTimeout(250);
check('toast shown after export', await page.locator('#toast').evaluate((el) => el.classList.contains('is-on')) && (await text('#toastTitle')) === '已导出 PNG', await text('#toastSub'));
await shot('14-export-toast.png');
await page.waitForTimeout(3200);
check('toast auto-dismisses', !(await page.locator('#toast').evaluate((el) => el.classList.contains('is-on'))));
await page.click('[data-cmp="side"]');
await page.waitForTimeout(300);
const [dl2] = await Promise.all([
  page.waitForEvent('download', { timeout: 8000 }),
  page.keyboard.press('Control+e'),
]);
check('Ctrl+E exports side-by-side', dl2.suggestedFilename() === 'pier-golden-side-by-side.png', dl2.suggestedFilename());
const dlPath2 = path.join(outDir, 'export-side.png');
await dl2.saveAs(dlPath2);
check('exported side PNG non-trivial', fs.statSync(dlPath2).size > 80000, `${fs.statSync(dlPath2).size} bytes`);
await page.click('[data-cmp="overlay"]');
await page.waitForTimeout(300);

// 18. import
await page.setInputFiles('#fileInput', path.join(here, 'assets', 'lake-view.jpg'));
await page.waitForTimeout(500);
check('import adds image as B', (await text('#labelBFile')) === 'lake-view.jpg' && await countImages() === 8, `${await text('#labelBFile')} / ${await countImages()}`);

// 19. persistence reload
await page.click('.thumb[data-id="b"]');
await page.waitForTimeout(200);
const h2 = await page.locator('#dividerHandle').boundingBox();
await page.mouse.move(h2.x + h2.width / 2, h2.y + h2.height / 2);
await page.mouse.down();
await page.mouse.move(h2.x + h2.width / 2 + 60, h2.y + h2.height / 2, { steps: 4 });
await page.mouse.up();
await page.waitForTimeout(400);
const savedSplit = await text('#readout');
await page.reload();
await page.waitForFunction(() => document.getElementById('imgB')?.complete && document.getElementById('imgB')?.naturalWidth > 0);
await page.waitForTimeout(700);
const restoredSplit = await text('#readout');
check('reload restores split from localStorage', restoredSplit === savedSplit, `${savedSplit} -> ${restoredSplit}`);

check('no console errors', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 300));

await browser.close();

const failed = results.filter((r) => !r.ok);
fs.writeFileSync(path.join(outDir, 'verify-report.json'), JSON.stringify({ when: new Date().toISOString(), total: results.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
