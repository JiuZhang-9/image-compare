import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";

const fixture = (name: string) =>
  fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

test("opens settings with Ctrl+, and applies theme/motion preferences", async ({
  page,
}) => {
  await page.goto("/");

  // Ctrl+, is reserved by some Chromium builds, so dispatch the same event
  // the app receives from Electron.
  await page.evaluate(() => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: ",", ctrlKey: true, bubbles: true }),
    );
  });
  await expect(page.getByTestId("settings-dialog")).toBeVisible();

  await page.getByRole("button", { name: "跟随系统", exact: true }).click();
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await page.getByRole("switch", { name: "界面动效" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");

  await page.getByRole("button", { name: "完成" }).click();
  await expect(page.getByTestId("settings-dialog")).toHaveCount(0);
});

test("shows the new About content without QR codes or QQ group", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "关于" }).click();
  const about = page.getByTestId("about-dialog");

  await expect(about).toBeVisible();
  await expect(about.getByRole("heading", { name: "免责说明" })).toBeVisible();
  await expect(about.getByRole("heading", { name: "技术栈" })).toBeVisible();
  await expect(about.getByText("QQ 交流群")).toHaveCount(0);
  await expect(about.getByText("微信支持")).toHaveCount(0);
  await expect(about.getByText("支付宝支持")).toHaveCount(0);

  await about.getByRole("button", { name: "查看更新日志" }).click();
  const changelog = page.getByTestId("changelog-dialog");
  await expect(changelog).toBeVisible();
  await expect(changelog.getByText("v1.3.0-team.16")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(about).toBeVisible();
});

test("opens the library with Ctrl+B and focuses search with Ctrl+F", async ({ page }) => {
  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles([fixture("red.png"), fixture("blue.png")]);

  await page.keyboard.press("Control+b");
  await expect(page.getByRole("searchbox", { name: "筛选图片" })).toBeVisible();
  const library = page.getByTestId("library-panel");
  await expect(library).toHaveAttribute("data-open", "true");
  await page.locator("header").getByRole("button", { name: "显示/隐藏图集" }).click();
  await expect(library).toHaveAttribute("data-open", "false");
  await page.locator("header").getByRole("button", { name: "显示/隐藏图集" }).click();
  await expect(library).toHaveAttribute("data-open", "true");

  await page.getByRole("button", { name: "关闭", exact: true }).click();
  await page.keyboard.press("Control+f");
  await expect(page.getByRole("searchbox", { name: "筛选图片" })).toBeFocused();
});
