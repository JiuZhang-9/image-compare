# 图片对比工具（Image Compare）

完全本地运行的桌面图片查看与 A/B / 多图对比工具。基于 [ZiDongLai/image-compare](https://github.com/ZiDongLai/image-compare)（MIT）的团队 fork，当前版本 `1.3.0-team.11`。

> 公开仓库，用于发布安装包、自动更新与问题反馈。上游代码版权与 MIT 声明见 [`LICENSE`](./LICENSE)、[`NOTICE.md`](./NOTICE.md)。

## 功能

### 单图

- 自适应窗口，缩放 / 拖动 / 旋转 / 复位
- 方向键切换图片
- `Tab` 显示图片信息浮层：文件名、格式、分辨率、画幅比、像素、文件大小、解码内存估算和修改时间

### A/B 对比

- 启动默认进入 A/B 重叠对比；左右并排随时切换
- 分隔条可旋转到 -90°–90°，支持水平平行；检查器提供角度滑杆
- 分隔位置：中键或中心手柄横向拖动；`Shift + 拖动` 改为上下移动
- 分隔角度：拖拽弧形手柄；`Shift` 精细 1°，`Ctrl` 粗调 15°
- 分隔位置范围 0–100%，斜向时也能扫过四个角落
- 中键在画布任意位置按住拖动，默认左右移动分隔杆；按住 `Shift` 改为上下移动
- `Ctrl + 左键上下拖动` 旋转分隔条（粗调）；`Ctrl + Shift + 左键拖动` 以 1° 刻度精确旋转
- `C` 交换 A/B；右键菜单也可交换、导出当前画面、导出图片/动画
- A/B 同步或独立校准
- 缩放、平移、旋转、复位；工具栏支持顺/逆时针 90°

### 导出

- 左右并排 PNG：可选黑底/白底，文件名默认在各自图片右下角，也可放到图片上方
- 重叠 PNG：按滑杆当前位置合成，可直接从右键菜单导出
- 可选显示/隐藏 A/B 标识
- 可自定义导出文件名（留空时使用 `A-vs-B-布局` 自动名称，扩展名自动添加）
- 循环动画：可选 2/4/6/8 秒，格式 GIF / MP4 / WebM；可设置左右或上下扫动
- 视频/GIF 自动裁到图片内容边缘，不再把画布两侧黑边一起导出
- 分割线粗细可选 1/2/4/6px，图片和动画共用
- 导出后可选中复制路径，或直接“打开文件 / 打开所在文件夹”
- 结果浮窗带 3 秒倒计时进度条；点击浮窗后延长到 1 秒再关闭
- `Ctrl+E` 打开导出对话框，`Ctrl+Shift+E` 先确认再按当前设置快速导出 GIF

### 多图

- 最多 3 列，按原始宽高比完整显示，不裁切；90°/270° 旋转时自动换向
- 全局同步变换，`Alt` 单独校准一张
- 单击选中，双击进入单图

### 管理

- 按钮 / 拖拽导入；拖拽与键盘排序；撤销、恢复导入顺序
- 左侧图集和底部图片栏都支持拖动排序
- 图片右键可重命名（应用内显示名称，不修改磁盘文件）
- 文件名筛选、定位当前图片
- 中文 / 英文；浅色 / 深色 / 跟随系统
- 导入上限：100 张、单张 50 MiB、总量 500 MiB

### 桌面

- 设置：动效开关、开机启动、关闭到托盘、UI 缩放 90%–110%
- 自动检查更新、下载并重启安装（GitHub Release）
- 托盘菜单：显示主窗口、设置、检查更新、退出
- 记忆窗口大小、位置和最大化状态
- 启动时询问是否恢复上次导入的图片（仅保存在本机 IndexedDB）
- 左侧图集改为内联滑动面板，顶栏按钮或 `Ctrl+B` 开合
- 属性栏可用顶栏按钮、栏内关闭按钮或 `Ctrl+Shift+B` 开合；图片栏可点击或按 `Space` 收起/展开
- 图片缩略图右键：重命名、复制图片、在文件夹中显示、复制路径；A/B 模式可设为 A 或 B
- `F` 适应窗口（只复位缩放与位置）；“复位变换”复位旋转/镜像；“全部复位”包含单图校准和分隔条
- 清空图集前二次确认；`Tab` 显示/隐藏图片信息浮层

## 快捷键

| 模式     | 操作                                                                  |
| -------- | --------------------------------------------------------------------- |
| 视图     | `1` 单图，`2` A/B（重叠），`3` 多图；A/B 内 `V` 切换左右/重叠         |
| 单图     | `←` / `→` 切图，`C` 下一张 / `Shift+C` 上一张，`+` / `-` 缩放         |
| 镜像     | `D` 水平镜像，`Ctrl+D` 垂直镜像；单图、A/B、多图都可用                |
| 适应     | `F` 适应窗口（只复位缩放与位置，保留旋转/镜像）                       |
| 复位     | `0` 复位当前变换，`Ctrl+M` 全部复位，`Ctrl+Z` 撤销复位                |
| 旋转     | `R` 90°，`Shift+R` 45°，`Ctrl+R` 180°，`Alt+R` 逆时针；分隔条独立旋转 |
| 导出     | A/B 内 `Ctrl+E` 打开导出，`Ctrl+Shift+E` 确认后快速导出 GIF           |
| 信息     | `Tab` 显示/隐藏图片信息浮层                                           |
| 面板     | `Space` 图片栏，`Ctrl+B` 图集，`Ctrl+Shift+B` 属性栏                  |
| 全局     | `Ctrl+Q` 缩小，`Ctrl/Cmd + F` 搜索，`Ctrl/Cmd + ,` 设置               |
| 多图鼠标 | `Ctrl/Cmd + 滚轮` 同步缩放，`Alt + 滚轮/拖动` 调整单图                |

## 隐私

- 图片只在本地内存处理，不上传、无遥测。
- 自动更新只向 GitHub Release 请求版本元数据和安装包，不包含任何图片内容。
- 删除 / 清空 / 关闭时释放 object URL。
- 无法解码的图片会被隔离，不影响其他图片。
- 错误页不显示图片内容、本地路径或堆栈。

## 技术栈

| 层     | 选型                                            |
| ------ | ----------------------------------------------- |
| 运行时 | Electron 44（精确锁定）                         |
| UI     | React 19 + TypeScript 6（strict）               |
| 构建   | Vite 8 + electron-builder 26                    |
| 新样式 | Tailwind CSS 4 + 设计令牌 + `src/ui` primitives |
| 测试   | Vitest 5 + RTL；Playwright 1.65                 |
| 分发   | electron-builder + electron-updater（GitHub）   |
| 质量   | oxlint + Prettier + GitHub Actions              |

旧界面仍使用全局 CSS（5,700+ 行），正在按「Shell → Single → A/B → Multi」逐屏迁移到设计系统。当前设计系统与可交互原型见 `ui-kit.html`。

## 本地开发

需要 **Node.js 24.15+**（`.nvmrc` 已锁定）与 npm 11.6。

```bash
npm run deps     # npm ci + ELECTRON_MIRROR（本机直连 GitHub 会卡）
npm run dev      # Vite + Electron
npm run check    # format / lint / typecheck / UI 规范 / 单测 / build
npm run e2e      # Playwright（浏览器 + Windows Electron shell）
npm run ui       # http://127.0.0.1:5173/ui-kit.html 设计系统与原型
```

常用脚本：

| 命令                         | 说明                                   |
| ---------------------------- | -------------------------------------- |
| `npm run dev:renderer`       | 只起 Vite（浏览器调试 / e2e）          |
| `npm run check:all`          | `check` + e2e + Electron smoke         |
| `npm run coverage`           | 覆盖率（阈值 60%）                     |
| `npm run ui:shots`           | 原型 9 状态截图 → `artifacts/ui/`      |
| `npm run smoke:electron`     | 打包前 Electron 冒烟                   |
| `npm run electron:build:win` | Windows NSIS 安装包                    |
| `npm run electron:build:mac` | macOS ARM64 DMG/ZIP（需在 macOS 构建） |

## 文档

- [AGENTS.md](./AGENTS.md) — AI 开发上下文与硬约束
- [CONTRIBUTING.md](./CONTRIBUTING.md) — 分支、提交、DoD
- [SECURITY.md](./SECURITY.md) — 安全基线、报告方式、已知限制
- [docs/ROADMAP.md](./docs/ROADMAP.md) — 里程碑与任务
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — 进程模型、数据流、样式/测试架构
- [docs/UI_DESIGN.md](./docs/UI_DESIGN.md) — 设计令牌、布局、组件与迁移计划
- [docs/TESTING.md](./docs/TESTING.md) — 测试分层与规则
- [docs/RELEASE.md](./docs/RELEASE.md) — 构建与发布 runbook
- [docs/BASELINE.md](./docs/BASELINE.md) — 版本冻结记录
- [CHANGELOG.md](./CHANGELOG.md)

## 打包与分发

- Windows x64：NSIS 安装包，未签名（SmartScreen 提示属预期）；通过 GitHub Release 自动更新。
- macOS ARM64：ad-hoc 签名、未公证；首次打开需在「隐私与安全性」中确认。DMG 必须由 macOS 生成。
- 更新元数据：`latest.yml`、`.blockmap` 与安装包一并上传到 Release。

## 许可

上游部分采用 [MIT License](./LICENSE)。新增修改版权归 JiuZhang-9，除版权所有者书面同意外，不额外授予复制、修改或再分发新增代码的许可；发布安装包供最终用户使用。详见 [NOTICE.md](./NOTICE.md) 与 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
