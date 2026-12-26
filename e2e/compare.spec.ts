import { expect, test } from "@playwright/test";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const fixture = (name: string) =>
  fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

test("switches between single, compare, and grid views", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png"), fixture("transparent.png")]);

  const compareButton = page.getByRole("button", { name: "A/B 对比", exact: true });
  const gridButton = page.getByRole("button", { name: "多图", exact: true });
  const singleButton = page.getByRole("button", { name: "单图", exact: true });

  await compareButton.click();
  await expect(compareButton).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".ab-overlay-view")).toBeVisible();

  await gridButton.click();
  await expect(gridButton).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".multi-compare-shell")).toBeVisible();

  await singleButton.click();
  await expect(page.locator(".single-view")).toBeVisible();
});

test("moves the overlay divider with keyboard and pointer", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  await page.getByRole("button", { name: "A/B 对比", exact: true }).click();
  await page.getByRole("button", { name: "重叠对比", exact: true }).click();

  const divider = page.getByRole("separator", { name: "A/B 分隔位置" });
  await expect(divider).toHaveAttribute("aria-valuenow", "50");

  await divider.focus();
  await divider.press("ArrowRight");
  await divider.press("Shift+ArrowRight");
  await expect(divider).toHaveAttribute("aria-valuenow", "54");

  const box = await divider.boundingBox();
  if (!box) throw new Error("divider not measured");

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 150, box.y + box.height / 2, {
    steps: 5,
  });
  await page.mouse.up();

  await expect(divider).not.toHaveAttribute("aria-valuenow", "53");
});

test("moves the divider with modifiers and external angle control", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  await page.getByRole("button", { name: "A/B 对比", exact: true }).click();
  await page.getByRole("button", { name: "重叠对比", exact: true }).click();

  const stage = await page.locator(".ab-overlay-stage").boundingBox();
  if (!stage) throw new Error("overlay stage not measured");

  const separator = page.getByRole("separator");
  const centerY = stage.y + stage.height / 2;

  await page.mouse.click(stage.x + stage.width * 0.3, centerY, { button: "middle" });
  await page.mouse.move(stage.x + stage.width * 0.3, centerY);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(stage.x + stage.width * 0.7, centerY, { steps: 8 });
  await page.mouse.up({ button: "middle" });
  await expect(separator).toHaveAttribute("aria-valuenow", "70");

  const angleSlider = page.getByRole("slider", { name: "分隔角度" });
  await angleSlider.focus();
  await angleSlider.press("End");
  await expect(page.locator(".overlay-label-b.is-bottom")).toHaveCount(1);
  await expect(separator).toHaveAttribute("aria-orientation", "horizontal");

  await page.keyboard.down("Shift");
  await page.mouse.click(stage.x + stage.width / 2, stage.y + stage.height * 0.3, {
    button: "middle",
  });
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height * 0.3);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height * 0.7, {
    steps: 8,
  });
  await page.mouse.up({ button: "middle" });
  await page.keyboard.up("Shift");
  await expect(separator).toHaveAttribute("aria-valuenow", "70");

  await angleSlider.focus();
  await angleSlider.press("Home");
  await expect(page.locator(".overlay-label-a.is-bottom")).toHaveCount(1);
});

test("rotates the overlay divider by dragging an arc handle", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  await page.getByRole("button", { name: "A/B 对比", exact: true }).click();
  await page.getByRole("button", { name: "重叠对比", exact: true }).click();

  const handles = page.getByRole("slider", { name: "旋转对比条" });
  await expect(handles).toHaveCount(2);

  const stage = await page.locator(".ab-overlay-stage").boundingBox();
  const topHandle = await handles.nth(0).boundingBox();

  if (!stage || !topHandle) throw new Error("divider geometry not measured");

  const pivotX = stage.x + stage.width / 2;
  const pivotY = stage.y + stage.height / 2;
  const radius = Math.hypot(
    topHandle.x + topHandle.width / 2 - pivotX,
    topHandle.y + topHandle.height / 2 - pivotY,
  );

  await page.mouse.move(
    topHandle.x + topHandle.width / 2,
    topHandle.y + topHandle.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    pivotX + radius * Math.sin(Math.PI / 4),
    pivotY - radius * Math.cos(Math.PI / 4),
    { steps: 10 },
  );
  await page.mouse.up();

  await expect(handles.nth(0)).toHaveAttribute("aria-valuenow", "45");
});

test("moves the divider horizontally and vertically with middle drag", async ({
  page,
}) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  const stage = await page.locator(".ab-overlay-stage").boundingBox();
  if (!stage) throw new Error("overlay stage not measured");
  const separator = page.getByRole("separator");
  const center = () => separator.boundingBox();

  const start = await center();
  if (!start) throw new Error("separator not measured");
  const startCenter = {
    x: start.x + start.width / 2,
    y: start.y + start.height / 2,
  };

  await page.mouse.move(startCenter.x, startCenter.y);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(startCenter.x + 120, startCenter.y, { steps: 6 });
  await page.mouse.up({ button: "middle" });

  const horizontal = await center();
  if (!horizontal) throw new Error("separator missing after horizontal drag");
  expect(
    Math.abs(horizontal.x + horizontal.width / 2 - (startCenter.x + 120)),
  ).toBeLessThan(2);
  expect(Math.abs(horizontal.y + horizontal.height / 2 - startCenter.y)).toBeLessThan(2);

  await page.keyboard.down("Shift");
  await page.mouse.move(
    horizontal.x + horizontal.width / 2,
    horizontal.y + horizontal.height / 2,
  );
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(
    horizontal.x + horizontal.width / 2,
    horizontal.y + horizontal.height / 2 + 80,
    { steps: 6 },
  );
  await page.mouse.up({ button: "middle" });
  await page.keyboard.up("Shift");

  const vertical = await center();
  if (!vertical) throw new Error("separator missing after vertical drag");
  expect(
    Math.abs(vertical.x + vertical.width / 2 - (horizontal.x + horizontal.width / 2)),
  ).toBeLessThan(2);
  expect(
    Math.abs(
      vertical.y + vertical.height / 2 - (horizontal.y + horizontal.height / 2 + 80),
    ),
  ).toBeLessThan(2);

  const rotatedStart = {
    x: vertical.x + vertical.width / 2,
    y: vertical.y + vertical.height / 2,
  };
  await page.keyboard.down("Control");
  await page.mouse.move(rotatedStart.x, rotatedStart.y);
  await page.mouse.down();
  await page.mouse.move(rotatedStart.x, rotatedStart.y - 80, { steps: 8 });
  await page.mouse.up();
  await page.keyboard.up("Control");

  const rotated = await center();
  if (!rotated) throw new Error("separator missing after rotation");
  await page.mouse.move(rotated.x + rotated.width / 2, rotated.y + rotated.height / 2);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(
    rotated.x + rotated.width / 2 + 100,
    rotated.y + rotated.height / 2,
    { steps: 6 },
  );
  await page.mouse.up({ button: "middle" });

  const movedAfterRotate = await center();
  if (!movedAfterRotate) throw new Error("separator missing after angled drag");
  expect(
    Math.abs(
      movedAfterRotate.x +
        movedAfterRotate.width / 2 -
        (rotated.x + rotated.width / 2 + 100),
    ),
  ).toBeLessThan(2);
  expect(
    Math.abs(
      movedAfterRotate.y + movedAfterRotate.height / 2 - (rotated.y + rotated.height / 2),
    ),
  ).toBeLessThan(2);
});

test("opens the A/B context menu, swaps images, and exports the current frame", async ({
  page,
}) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  const stage = await page.locator(".ab-overlay-stage").boundingBox();
  if (!stage) throw new Error("overlay stage not measured");

  const before = await page.getByTestId("inspector").textContent();
  const menu = page.getByRole("menu");
  await page.mouse.click(stage.x + stage.width / 2, stage.y + stage.height / 2, {
    button: "right",
  });
  await expect(menu).toBeVisible();

  await page.mouse.click(stage.x + 20, stage.y + 20);
  await expect(menu).toHaveCount(0);

  await page.mouse.click(stage.x + stage.width / 2, stage.y + stage.height / 2, {
    button: "right",
  });
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);

  await page.mouse.click(stage.x + stage.width / 2, stage.y + stage.height / 2, {
    button: "right",
  });
  await page.getByRole("menuitem", { name: "交换 A / B" }).click();
  const after = await page.getByTestId("inspector").textContent();
  expect(after).not.toBe(before);

  await page.mouse.click(stage.x + stage.width / 2, stage.y + stage.height / 2, {
    button: "right",
  });
  const downloadPromise = page.waitForEvent("download", { timeout: 15000 });
  await page.getByRole("menuitem", { name: "导出当前画面" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/\.png$/);
  expect(await download.failure()).toBeNull();
});

test("positions with middle drag and rotates with Ctrl+drag", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  await page.getByRole("button", { name: "A/B 对比", exact: true }).click();
  await page.getByRole("button", { name: "重叠对比", exact: true }).click();

  const stage = await page.locator(".ab-overlay-stage").boundingBox();
  if (!stage) throw new Error("overlay stage not measured");

  await page.mouse.click(stage.x + stage.width * 0.3, stage.y + stage.height / 2, {
    button: "middle",
  });
  await expect(page.getByRole("separator")).toHaveAttribute("aria-valuenow", "30");

  await page.mouse.move(stage.x + stage.width * 0.3, stage.y + stage.height / 2);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(stage.x + stage.width * 0.7, stage.y + stage.height / 2, {
    steps: 10,
  });
  await page.mouse.up({ button: "middle" });
  await expect(page.getByRole("separator")).toHaveAttribute("aria-valuenow", "70");
  const anchorBefore = await page.getByRole("separator").boundingBox();

  await page.keyboard.down("Control");
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2);
  await page.mouse.down();
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2 - 80, {
    steps: 8,
  });
  await page.mouse.up();
  await page.keyboard.up("Control");

  await expect(page.getByRole("slider", { name: "旋转对比条" }).first()).toHaveAttribute(
    "aria-valuenow",
    "45",
  );
  const anchorAfter = await page.getByRole("separator").boundingBox();

  expect(anchorBefore).not.toBeNull();
  expect(anchorAfter).not.toBeNull();
  const beforeCenter = {
    x: anchorBefore!.x + anchorBefore!.width / 2,
    y: anchorBefore!.y + anchorBefore!.height / 2,
  };
  const afterCenter = {
    x: anchorAfter!.x + anchorAfter!.width / 2,
    y: anchorAfter!.y + anchorAfter!.height / 2,
  };
  expect(Math.abs(afterCenter.x - beforeCenter.x)).toBeLessThan(2);
  expect(Math.abs(afterCenter.y - beforeCenter.y)).toBeLessThan(2);
});

test("swaps with C and undoes a reset with Ctrl+Z", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  const before = await page.getByTestId("inspector").textContent();
  await page.keyboard.press("c");
  const after = await page.getByTestId("inspector").textContent();
  expect(after).not.toBe(before);

  const angle = page.getByRole("slider", { name: "分隔角度" });
  const angleBox = await angle.boundingBox();
  if (!angleBox) throw new Error("angle slider not measured");
  await page.mouse.click(
    angleBox.x + angleBox.width * 0.75,
    angleBox.y + angleBox.height / 2,
  );
  const original = await angle.inputValue();
  expect(Number(original)).toBeGreaterThan(0);

  await page.evaluate(() => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "m", ctrlKey: true, bubbles: true }),
    );
  });
  await expect(angle).toHaveValue("0");

  await page.evaluate(() => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }),
    );
  });
  await expect(angle).toHaveValue(original);
});

test("opens export with Ctrl+E and exports GIF and MP4", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  await page.keyboard.press("Control+e");
  const dialog = page.getByTestId("export-dialog");
  await expect(dialog).toBeVisible();
  await page.getByRole("button", { name: "2s", exact: true }).click();
  await page.getByRole("button", { name: "完成", exact: true }).click();
  await expect(dialog).toHaveCount(0);

  const gifDownloadPromise = page.waitForEvent("download", { timeout: 60000 });
  await page.keyboard.press("Control+Shift+e");
  const quickDialog = page.getByRole("dialog", { name: "快速导出 GIF？" });
  await expect(quickDialog).toBeVisible();
  await page.getByRole("button", { name: "开始导出", exact: true }).click();
  const gifDownload = await gifDownloadPromise;
  expect(gifDownload.suggestedFilename()).toMatch(/\.gif$/);
  expect(await gifDownload.failure()).toBeNull();
  const gifPath = await gifDownload.path();
  expect(gifPath).not.toBeNull();
  expect((await fs.stat(gifPath!)).size).toBeGreaterThan(1000);

  await page.keyboard.press("Control+e");
  await expect(dialog).toBeVisible();
  const mp4DownloadPromise = page.waitForEvent("download", { timeout: 60000 });
  await page.getByRole("button", { name: "导出循环动画" }).click();
  const mp4Download = await mp4DownloadPromise;
  expect(mp4Download.suggestedFilename()).toMatch(/\.mp4$/);
  expect(await mp4Download.failure()).toBeNull();
  const mp4Path = await mp4Download.path();
  expect(mp4Path).not.toBeNull();
  expect((await fs.stat(mp4Path!)).size).toBeGreaterThan(1000);
  await expect(dialog.locator("code")).toContainText(".mp4");
});

test("sets an image as A from the filmstrip context menu", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  const strip = page.getByTestId("filmstrip");
  const second = strip.getByRole("button", { name: /blue\.png/ });
  await second.click({ button: "right" });
  const menu = page.getByRole("menu", { name: "blue.png" });
  await expect(menu).toBeVisible();
  await menu.getByRole("menuitem", { name: "设为图片 A" }).click();
  await expect(second.getByText("A", { exact: true })).toBeVisible();
});

test("shows the percentage ruler, divider readout, and sliding filmstrip frame", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png"), fixture("transparent.png")]);
  await page.getByRole("button", { name: "A/B 对比", exact: true }).click();
  await page.getByRole("button", { name: "重叠对比", exact: true }).click();

  await expect(page.getByTestId("canvas-ruler")).toBeVisible();
  const rulerCursor = page.getByTestId("canvas-ruler-cursor");
  const readout = page.getByTestId("divider-readout");
  await expect(rulerCursor).toBeVisible();
  await expect(readout).toHaveText("50.0%");

  const beforeCursor = await rulerCursor.evaluate((el) =>
    parseFloat((el as HTMLElement).style.left),
  );
  const separator = page.getByRole("separator");
  const box = await separator.boundingBox();
  if (!box) throw new Error("separator not measured");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, {
    steps: 6,
  });
  await page.mouse.up();

  const afterCursor = await rulerCursor.evaluate((el) =>
    parseFloat((el as HTMLElement).style.left),
  );
  expect(afterCursor).toBeGreaterThan(beforeCursor + 50);
  await expect(readout).not.toHaveText("50.0%");

  const filmCursor = page.getByTestId("filmstrip-cursor");
  await expect(filmCursor).toBeVisible();
  const beforeFilmLeft = await filmCursor.evaluate((el) =>
    parseFloat((el as HTMLElement).style.left),
  );
  await page.locator('[data-testid^="filmstrip-"]').nth(2).click();
  await expect
    .poll(() => filmCursor.evaluate((el) => parseFloat((el as HTMLElement).style.left)))
    .toBeGreaterThan(beforeFilmLeft + 40);
});
