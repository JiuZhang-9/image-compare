# 版本冻结记录

> 本文件记录准备期基线的可重复环境与验证结果。每次发版新建对应章节。

## v1.3.0-team.16

| 项       | 值                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 版本     | `1.3.0-team.16`                                                                                                                       |
| Git tag  | `v1.3.0-team.16`（annotated）                                                                                                         |
| Commit   | 以 `v1.3.0-team.16` tag 指向的提交为准                                                                                                |
| 分支     | `main`                                                                                                                                |
| 仓库     | `JiuZhang-9/image-compare`（public）                                                                                                  |
| Release  | https://github.com/JiuZhang-9/image-compare/releases/tag/v1.3.0-team.16                                                               |
| 冻结日期 | 2026-12-28                                                                                                                            |
| 主要变更 | 缩略图/尺寸合并为一次解码、缩略图占位、拖动按帧合并与列表 memo、会话保存/恢复优化、隐藏时暂停缩略图队列、GIF 共享全局调色板与颜色缓存 |

### 验证结果

| 项                       | 结果                                                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run check`          | 通过（format / lint / strict tsc / UI 规范 / 201 单测 / build）                                                                                              |
| `npm run e2e`            | 29/29 通过                                                                                                                                                   |
| `npm run smoke:electron` | 通过                                                                                                                                                         |
| `npm run smoke:packaged` | 通过（打包目录构建于仓库内 `tmp/`，产物已移入 `artifacts/` 并清理）                                                                                          |
| Windows 安装包           | `artifacts/Image-Compare-1.3.0-team.16-Windows-x64-Setup.exe`（113,636,966 字节，SHA256 `367206aee4f11f9962604f164113b49fbdc9a014736403d8e432b1e54e076d80`） |
| 自动更新资产             | `artifacts/latest.yml`、`artifacts/Image-Compare-1.3.0-team.16-Windows-x64-Setup.exe.blockmap`、`artifacts/WINDOWS_SHA256SUMS.txt`                           |

## v1.3.0-team.15

| 项       | 值                                                                                                                            |
| -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 版本     | `1.3.0-team.15`                                                                                                               |
| Git tag  | `v1.3.0-team.15`（随 team.16 一并发布）                                                                                       |
| 分支     | `main`                                                                                                                        |
| 冻结日期 | 2026-12-27                                                                                                                    |
| 主要变更 | 全屏模式、纵向信息浮层、圆形滑杆手柄、复位同步/复位滑杆、导出先选路径、图标放大、画布框选修复、更新日志独立对话框与关于页重排 |
| 验证     | `npm run check`（198 单测）、`npm run e2e`（29/29）、`npm run smoke:electron`、`npm run smoke:packaged` 均通过                |

## v1.3.0-team.14

| 项       | 值                                                                                                          |
| -------- | ----------------------------------------------------------------------------------------------------------- |
| 版本     | `1.3.0-team.14`                                                                                             |
| Git tag  | `v1.3.0-team.14`（annotated）                                                                               |
| Commit   | 以 `v1.3.0-team.14` tag 指向的提交为准                                                                      |
| 分支     | `main`                                                                                                      |
| 仓库     | `JiuZhang-9/image-compare`（public）                                                                        |
| Release  | https://github.com/JiuZhang-9/image-compare/releases/tag/v1.3.0-team.14                                     |
| 冻结日期 | 2026-12-27                                                                                                  |
| 主要变更 | 黄黑主题应用图标（app-logo / favicon / logo.png / tray-icon / build icon.* 全部同步）+ 顶栏标题旁显示版本号 |

### 验证结果

| 项                       | 结果                                                                                                                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run check`          | 通过（format / lint / strict tsc / UI 规范 / 191 单测 / build）                                                                                                                                        |
| `npm run e2e`            | 28/28 通过                                                                                                                                                                                             |
| `npm run smoke:electron` | 通过                                                                                                                                                                                                   |
| `npm run check:all`      | 通过（check + e2e + Electron smoke）                                                                                                                                                                   |
| `npm audit --omit=dev`   | 0 漏洞                                                                                                                                                                                                 |
| Windows 安装包           | 本机构建通过并打包冒烟通过（`D:/Temp/image-compare-release-1.3.0-team.14`，113,622,360 字节，SHA256 `9e1a5ac78a43384b2c534085c0a7846258673449afdb8a133b195f72d863cfcd`）；CI 构建上传 113,622,418 字节 |
| `npm run smoke:packaged` | 通过（`IMAGE_COMPARE_RELEASE_DIR=D:/Temp/image-compare-release-1.3.0-team.14`）                                                                                                                        |
| 自动更新资产             | 已上传 Release：`latest.yml`（1.3.0-team.14）、`.blockmap`、`WINDOWS_SHA256SUMS.txt`；Release 为已发布 Pre-release（`draft=false`）                                                                    |
| GitHub Actions           | main CI 通过（run 51971249148）；tag 的 Windows 发布工作流通过（run 51971258542）；macOS 工作流排队中                                                                                                  |
| 自动更新验证             | `v1.3.0-team.13` 打包版 `updater.check()` 返回 `{"status":"available","version":"1.3.0-team.14"}`（首次尝试受网络 timeout，重试后命中）                                                                |

## v1.3.0-team.13

| 项       | 值                                                                                                       |
| -------- | -------------------------------------------------------------------------------------------------------- |
| 版本     | `1.3.0-team.13`                                                                                          |
| Git tag  | `v1.3.0-team.13`（annotated）                                                                            |
| Commit   | 以 `v1.3.0-team.13` tag 指向的提交为准                                                                   |
| 分支     | `main`                                                                                                   |
| 仓库     | `JiuZhang-9/image-compare`（public）                                                                     |
| Release  | https://github.com/JiuZhang-9/image-compare/releases/tag/v1.3.0-team.13                                  |
| 冻结日期 | 2026-12-26                                                                                               |
| 主要变更 | 补回原型细节：百分比标尺与游标、分隔线 50.0% 读数、胶片条滑动选中框与角点、顶角 A/B 信息卡、椭圆导入按钮 |

### 验证结果

| 项                       | 结果                                                                                                                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run check`          | 通过（format / lint / strict tsc / UI 规范 / 190 单测 / build）                                                                                                                                        |
| `npm run e2e`            | 28/28 通过（含标尺游标、分隔读数、胶片条滑动框新用例）                                                                                                                                                 |
| `npm run smoke:electron` | 通过                                                                                                                                                                                                   |
| `npm run check:all`      | 通过（check + e2e + Electron smoke；e2e 中 MP4 导出用例并行时偶发超时，单独复跑与整套复跑均通过）                                                                                                      |
| `npm audit --omit=dev`   | 0 漏洞                                                                                                                                                                                                 |
| Windows 安装包           | 本机构建通过并打包冒烟通过（`D:/Temp/image-compare-release-1.3.0-team.13`，113,923,901 字节，SHA256 `903730f2eb81c2aa2859d16d3d7341aab79802934a26594639c2e001f05b98f9`）；CI 构建上传 113,923,831 字节 |
| `npm run smoke:packaged` | 通过（`IMAGE_COMPARE_RELEASE_DIR=D:/Temp/image-compare-release-1.3.0-team.13`）                                                                                                                        |
| 自动更新资产             | 已上传 Release：`latest.yml`（1.3.0-team.13）、`.blockmap`、`WINDOWS_SHA256SUMS.txt`；Release 为已发布 Pre-release（`draft=false`）                                                                    |
| GitHub Actions           | main CI 通过（run 51960240487）；tag 的 Windows 发布工作流通过（run 51960298799）；macOS 工作流排队中                                                                                                  |
| 自动更新验证             | `v1.3.0-team.12` 打包版 `updater.check()` 返回 `{"status":"available","version":"1.3.0-team.13"}`（首次尝试命中；后续重试受 GitHub 连线波动报 timeout，属已知网络问题）                                |

## v1.3.0-team.12

| 项       | 值                                                                      |
| -------- | ----------------------------------------------------------------------- |
| 版本     | `1.3.0-team.12`                                                         |
| Git tag  | `v1.3.0-team.12`（annotated）                                           |
| Commit   | 以 `v1.3.0-team.12` tag 指向的提交为准                                  |
| 分支     | `main`                                                                  |
| 仓库     | `JiuZhang-9/image-compare`（public）                                    |
| Release  | https://github.com/JiuZhang-9/image-compare/releases/tag/v1.3.0-team.12 |
| 冻结日期 | 2026-12-26                                                              |
| 主要变更 | UI 重做为「发丝仪器 / Hairline Instrument」，保留全部原版功能与快捷键   |

### 验证结果

| 项                       | 结果                                                             |
| ------------------------ | ---------------------------------------------------------------- |
| `npm run check`          | 通过（format / lint / strict tsc / UI 规范 / 189 单测 / build）  |
| `npm run e2e`            | 27/27 通过（含新增顶栏导出按钮测试）                             |
| `npm run smoke:electron` | 通过                                                             |
| `npm run check:all`      | 通过（check + e2e + Electron smoke）                             |
| Windows 安装包           | 待构建（输出 `D:/Temp/image-compare-release-1.3.0-team.12`）     |
| `npm run smoke:packaged` | 待验证（`IMAGE_COMPARE_RELEASE_DIR=...`）                        |
| 自动更新资产             | 待生成并上传 `latest.yml`、`.blockmap`、`WINDOWS_SHA256SUMS.txt` |
| GitHub Actions           | 待 tag 推送后验证 Windows/macOS 工作流                           |

## v1.3.0-team.11

| 项       | 值                                                                      |
| -------- | ----------------------------------------------------------------------- |
| 版本     | `1.3.0-team.11`                                                         |
| Git tag  | `v1.3.0-team.11`（annotated）                                           |
| Commit   | 以 `v1.3.0-team.11` tag 指向的提交为准                                  |
| 分支     | `main`                                                                  |
| 仓库     | `JiuZhang-9/image-compare`（public）                                    |
| Release  | https://github.com/JiuZhang-9/image-compare/releases/tag/v1.3.0-team.11 |
| 冻结日期 | 2026-12-10                                                              |
| 主要变更 | 底栏排序、Tab 信息浮层、属性栏扩展、右键重命名、导出文件名自定义        |

### 验证结果

| 项                       | 结果                                                            |
| ------------------------ | --------------------------------------------------------------- |
| `npm run check`          | 通过（format / lint / strict tsc / UI 规范 / 188 单测 / build） |
| `npm run e2e`            | 26/26 通过（含新增 workbench 排序/重命名/信息浮层/导出名）      |
| `npm run smoke:electron` | 通过                                                            |
| Windows 安装包           | 构建通过，`D:\Temp\image-compare-release-1.3.0-team.11`         |
| `npm run smoke:packaged` | 通过（约 109 MB 安装包）                                        |
| 自动更新资产             | `latest.yml`、`.blockmap`、`WINDOWS_SHA256SUMS.txt` 已生成      |
| GitHub Actions           | main CI 通过；tag 的 Windows/macOS 工作流均通过并上传 Release   |
| macOS 产物               | `dmg` 与 `zip` 已上传；ad-hoc 签名，未公证                      |

## v1.3.0-team.0 · 准备期基线

## 标识

| 项       | 值                                                                     |
| -------- | ---------------------------------------------------------------------- |
| 版本     | `1.3.0-team.0`                                                         |
| Git tag  | `v1.3.0-team.0`（annotated）                                           |
| Commit   | `1b2d5d8`（`chore: establish engineering, design, and test baseline`） |
| 分支     | `main`                                                                 |
| 仓库     | `JiuZhang-9/image-compare`（private）                                  |
| Release  | https://github.com/JiuZhang-9/image-compare/releases/tag/v1.3.0-team.0 |
| 基线上游 | `baseline-1.2.1` / `ZiDongLai/image-compare@49644e0`                   |
| 冻结日期 | 2026-11-22                                                             |

## 工具链

| 项                | 版本                                                  |
| ----------------- | ----------------------------------------------------- |
| Node（CI）        | 24.15.0                                               |
| Node（本机）      | 24.12.0（低于 engines，jsdom 安装有 EBADENGINE 警告） |
| npm               | 11.6.2                                                |
| Electron          | 44.0.0                                                |
| React / React DOM | 19.2.8                                                |
| TypeScript        | 6.0.3                                                 |
| Vite              | 8.2.2                                                 |
| Vitest            | 5.0.0                                                 |
| Playwright        | 1.65.1                                                |
| Tailwind CSS      | 4.3.5                                                 |
| electron-builder  | 26.15.3                                               |

依赖版本全部精确锁定（`.npmrc` `save-exact=true`），lockfile 提交。

## 验证结果

| 项                           | 结果                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------- |
| `npm run check`              | 通过（format / lint / strict tsc / UI 规范 / 97 单测 / build）                                    |
| `npm run e2e`                | 4/4 通过（导入、视图切换、主题/语言、Electron shell）                                             |
| `npm run coverage`           | 行 62.07% / 语句 62.33% / 分支 56.28% / 函数 62.92%                                               |
| `npm run smoke:electron`     | 通过                                                                                              |
| `npm run ui:shots`           | 9 张状态截图（deep/light × compare/single/grid + about + components ×2）                          |
| `npm run electron:build:win` | 通过（本次输出到 `D:\Temp\image-compare-release`，见下方说明）                                    |
| `npm run smoke:packaged`     | 通过（`IMAGE_COMPARE_RELEASE_DIR=D:/Temp/image-compare-release`）                                 |
| GitHub Actions CI            | 全绿：Ubuntu verify（3 e2e + 1 skip）；Windows smoke（4 e2e + Electron smoke）；run `44935722492` |

Windows 产物：`Image-Compare-1.3.0-team.0-Windows-x64-Setup.exe`（约 109 MB）。

## 已知环境/网络问题

- GitHub Electron 二进制下载在本机停滞：使用 `npm run deps`（注入 `ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/`）。
- Playwright Chromium 1255 在本机下载失败：本地 e2e 使用系统 Edge；CI 使用 `playwright install chromium`。
- 本机工作区的 `release/` 目录被外部句柄锁定（清理后仍复现），electron-builder 无法把 `win-unpacked.tmp` 重命名；改用 `-c.directories.output=D:/Temp/image-compare-release` 验证，产物启动正常。CI 干净 runner 不受影响（Windows job 已通过）。
- `npm audit` 的 20 个漏洞全部来自 devDependencies（electron-builder 工具链）；`npm audit --omit=dev` 为 0。
- 版本注入：Vite `define` 的 `__APP_VERSION__` 在 Vitest 中未替换，AboutModal 回退到 `0.0.0-dev`，测试用正则匹配。

## 复现步骤

```bash
npm run deps
npm run check
npm run e2e
npm run coverage
npm run smoke:electron
npm run ui:shots
npm run electron:build:win
npm run smoke:packaged
```
