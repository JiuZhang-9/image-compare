import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";

const fixture = (name: string) =>
  fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

test("Tab shows image details and hides them again", async ({ page }) => {
  await page.goto("/");
  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  const overlays = page.locator(".image-info-overlay");
  await expect(overlays.first()).toContainText("64 × 64");
  await expect(overlays.first()).toContainText("1:1");
  await expect(overlays.first()).toContainText("PNG");
  await expect(overlays.nth(1)).toContainText("B");

  await page.keyboard.press("Tab");
  await expect(overlays).toHaveCount(0);

  await page.keyboard.press("Tab");
  await expect(overlays.first()).toBeVisible();
});

test("renames an image from the filmstrip context menu", async ({ page }) => {
  await page.goto("/");
  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  const firstStripItem = page.locator('[data-testid^="filmstrip-"]').first();
  await expect(firstStripItem).toContainText("red.png");
  await firstStripItem.click({ button: "right" });

  await page.getByRole("menuitem", { name: "重命名" }).click();
  const input = page.getByLabel("文件名");
  await expect(input).toHaveValue("red");
  await input.fill("renamed-red");
  await page.getByRole("button", { name: "保存" }).click();

  await expect(firstStripItem).toContainText("renamed-red.png");
  await expect(page.locator(".image-info-overlay").first()).toContainText("renamed-red");
});

test("reorders the filmstrip by dragging", async ({ page }) => {
  await page.goto("/");
  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png"), fixture("transparent.png")]);

  const items = page.locator('[data-testid^="filmstrip-"]');
  await expect(items.nth(0)).toContainText("red.png");
  await items.nth(0).dragTo(items.nth(2), {
    targetPosition: { x: 80, y: 20 },
  });
  await expect(items.nth(0)).toContainText("blue.png");
  await expect(items.nth(2)).toContainText("red.png");
});

test("exports with a custom comparison file name", async ({ page }) => {
  await page.goto("/");
  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  await page.keyboard.press("Control+e");
  await expect(page.getByTestId("export-dialog")).toBeVisible();
  await page.getByLabel("导出文件名").fill("自定义 对比 结果");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出 PNG" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe("自定义 对比 结果.png");
});

test("fullscreen mode hides the chrome and keeps the compare slider", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  await page.getByRole("button", { name: "全屏模式" }).click();

  await expect(page.locator(".wb-topbar")).toBeHidden();
  await expect(page.locator(".viewer-toolbar")).toBeHidden();
  await expect(page.locator(".wb-filmstrip")).toBeHidden();
  await expect(page.locator(".wb-status")).toBeHidden();
  await expect(page.locator(".wb-inspector")).toBeHidden();
  await expect(page.locator(".ab-overlay-stage")).toBeVisible();
  await expect(page.getByRole("separator", { name: "A/B 分隔位置" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.locator(".wb-topbar")).toBeVisible();
  await expect(page.locator(".wb-status")).toBeVisible();
});

test("opens the export dialog from the topbar export button", async ({ page }) => {
  await page.goto("/");
  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  const exportButton = page.getByRole("button", { name: "导出", exact: true });
  await expect(exportButton).toBeEnabled();
  await exportButton.click();
  await expect(page.getByTestId("export-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("export-dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "单图", exact: true }).click();
  await expect(exportButton).toBeDisabled();
});
