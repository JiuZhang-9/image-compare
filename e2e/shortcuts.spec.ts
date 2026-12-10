import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";

const fixture = (name: string) =>
  fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

test("switches views with 1/2/3 and toggles filenames with Tab", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png"), fixture("transparent.png")]);

  await page.keyboard.press("2");
  await expect(page.locator(".ab-overlay-view")).toBeVisible();

  await page.keyboard.press("v");
  await expect(page.locator(".ab-side-view")).toBeVisible();

  await page.keyboard.press("3");
  await expect(page.locator(".multi-compare-shell")).toBeVisible();
  await expect(page.locator(".grid-card-name")).toHaveCount(3);

  await page.keyboard.press("Tab");
  await expect(page.locator(".grid-card-name")).toHaveCount(0);

  await page.keyboard.press("Tab");
  await expect(page.locator(".grid-card-name")).toHaveCount(3);

  await page.keyboard.press("1");
  await expect(page.locator(".single-view")).toBeVisible();
});

test("rotates the current image with R and Ctrl+R", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png"), fixture("transparent.png")]);

  await page.keyboard.press("1");
  await expect(page.locator(".single-view")).toBeVisible();

  const transformValue = page.locator(".zoom-value");
  await expect(transformValue).toHaveText("100% · 0°");

  await page.keyboard.press("r");
  await expect(transformValue).toHaveText("100% · 90°");

  await page.keyboard.press("Control+r");
  await expect(transformValue).toHaveText("100% · 270°");

  await page.keyboard.press("0");
  await expect(transformValue).toHaveText("100% · 0°");

  await page.keyboard.press("Shift+r");
  await expect(transformValue).toHaveText("100% · 45°");

  await page.keyboard.press("0");
  await page.keyboard.press("Control+r");
  await expect(transformValue).toHaveText("100% · 180°");

  await page.keyboard.press("2");
  const compareValue = page.locator(".ab-zoom-value");
  await expect(compareValue).toHaveText("100% · 0°");
  await page.keyboard.press("r");
  await expect(compareValue).toHaveText("100% · 90°");
  await page.keyboard.press("Control+r");
  await expect(compareValue).toHaveText("100% · 270°");

  await page.keyboard.press("3");
  const gridValue = page.locator(".multi-zoom-value");
  await expect(gridValue).toHaveText("100% · 0°");
  await page.keyboard.press("r");
  await expect(gridValue).toHaveText("100% · 90°");
});

test("cycles single-view images with C and Shift+C", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png"), fixture("transparent.png")]);

  await page.keyboard.press("1");
  const fileName = page.locator(".single-file-name");
  await expect(fileName).toContainText("red.png");

  await page.keyboard.press("c");
  await expect(fileName).toContainText("blue.png");

  await page.keyboard.press("Shift+c");
  await expect(fileName).toContainText("red.png");

  await page.keyboard.press("Shift+c");
  await expect(fileName).toContainText("transparent.png");
});

test("mirrors, fits, and toggles the strip with shortcuts", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png"), fixture("transparent.png")]);

  await page.keyboard.press("1");
  const image = page.locator(".single-view-image");
  const transformValue = page.locator(".zoom-value");
  const strip = page.getByTestId("filmstrip");

  await page.keyboard.press("d");
  await expect(image).toHaveAttribute("style", /scaleX\(-1\)/);
  await page.keyboard.press("Control+d");
  await expect(image).toHaveAttribute("style", /scaleY\(-1\)/);

  await page.keyboard.press("r");
  await page.keyboard.press("+");
  await expect(transformValue).toHaveText("110% · 90°");
  await page.keyboard.press("f");
  await expect(transformValue).toHaveText("100% · 90°");
  await expect(image).toHaveAttribute("style", /scaleX\(-1\)/);
  await page.keyboard.press("0");
  await expect(transformValue).toHaveText("100% · 0°");

  await expect(strip).toHaveAttribute("data-expanded", "true");
  await page.keyboard.press("Space");
  await expect(strip).toHaveAttribute("data-expanded", "false");
  await page.keyboard.press("Space");
  await expect(strip).toHaveAttribute("data-expanded", "true");

  await page.keyboard.press("2");
  await page.keyboard.press("d");
  await expect(page.locator(".ab-overlay-image").first()).toHaveAttribute(
    "style",
    /scaleX\(-1\)/,
  );

  await page.keyboard.press("3");
  await page.keyboard.press("d");
  await expect(page.locator(".multi-compare-image-area img").first()).toHaveAttribute(
    "style",
    /scaleX\(-1\)/,
  );
});

test("toggles the inspector and filmstrip", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  const inspector = page.getByTestId("inspector");
  const strip = page.getByTestId("filmstrip");

  await expect(inspector).toHaveAttribute("data-open", "true");
  await page.getByRole("button", { name: "显示/隐藏属性栏" }).click();
  await expect(inspector).toHaveAttribute("data-open", "false");
  await page.keyboard.press("Control+Shift+b");
  await expect(inspector).toHaveAttribute("data-open", "true");
  await page.getByRole("button", { name: "关闭属性栏" }).click();
  await expect(inspector).toHaveAttribute("data-open", "false");

  await expect(strip).toHaveAttribute("data-expanded", "true");
  await page.getByRole("button", { name: "收起图片栏" }).click();
  await expect(strip).toHaveAttribute("data-expanded", "false");
  await page.getByRole("button", { name: "展开图片栏" }).click();
  await expect(strip).toHaveAttribute("data-expanded", "true");
});

test("asks for confirmation before clearing all images", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  await page.getByRole("button", { name: "清空图片" }).click();
  const dialog = page.getByRole("dialog", { name: "清空所有图片？" });
  await expect(dialog).toBeVisible();

  await page.getByRole("button", { name: "取消", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("2 张图片").first()).toBeVisible();

  await page.getByRole("button", { name: "清空图片" }).click();
  await page.getByRole("button", { name: "清空", exact: true }).click();
  await expect(page.getByText("0 张图片").first()).toBeVisible();
});
