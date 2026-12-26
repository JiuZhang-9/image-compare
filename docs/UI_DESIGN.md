# UI 设计规范 · 对比工作台

> 状态：真实应用已接入新 Shell、单图、A/B（左右/重叠）与 3 列多图，并已在 team.12 切换到「发丝仪器」视觉；旧 `01–04` CSS 仍以 `@layer legacy` 保留，待清理。
> 方向：1440×900 横屏、图片优先的桌面工作台；**发丝仪器（Hairline Instrument，2026-12-26 起）**：石墨黑 / 暖纸白两套中性表面 + 单一酸性青柠信号色、1px 发丝线、2px 小圆角；A/B 用角色徽章区分，不用大面积彩色。样式落点：`tokens.css`（色板/布局）+ `hairline.css`（发丝组件覆盖）。
> 主题：深色 + 浅色两套，同一套布局与组件在两个主题下都必须成立。

## 1. 设计原则

1. **图片优先**：顶栏、工具栏、胶片条、检查器都退后；画布是主角，单图/多图不强制裁切。
2. **围绕核心对象组织**：画布是图片，胶片条是图集，检查器只显示当前选中对象的真实属性。
3. **收敛而非堆方案**：同一语义只有一种控件、一种间距、一种圆角；不为了“不同”发明变体。
4. **AI 可维护**：颜色/字号/尺寸只来自令牌；组件行为与样式局部化；禁止裸色值和全局补丁。
5. **低回归**：所有可交互元素有真实语义、可访问名称和稳定测试定位。

## 2. 颜色令牌

唯一来源：`src/styles/tokens.css`。组件里禁止裸色值。

| 令牌                    | 深色                | 浅色                | 用途                       |
| ----------------------- | ------------------- | ------------------- | -------------------------- |
| `--app-bg`              | `#070708`           | `#f2f2ee`           | 应用背景                   |
| `--app-surface`         | `#0b0b0d`           | `#f9f9f6`           | 顶栏/工具栏/检查器/状态栏  |
| `--app-surface-2`       | `#141416`           | `#e8e8e3`           | 选中段、输入底、缩略图底   |
| `--app-surface-raised`  | `#101012`           | `#fbfbf8`           | 浮层/弹窗                  |
| `--app-surface-hover`   | `#17181b`           | `#ecece7`           | hover                      |
| `--app-surface-active`  | `#1d1e22`           | `#e0e0da`           | 按下                       |
| `--app-border`          | `#1c1d20`           | `#d6d6cf`           | 常规发丝边框               |
| `--app-border-strong`   | `#303238`           | `#b2b3ab`           | 分隔线/选中描边            |
| `--app-text`            | `#ecedee`           | `#121314`           | 主文字                     |
| `--app-text-muted`      | `#a3a6ac`           | `#54575c`           | 次要文字                   |
| `--app-text-subtle`     | `#8e9197`           | `#65686d`           | 辅助说明                   |
| `--app-accent`          | `#c8f53f`           | `#c9f03c`           | 酸性青柠：选中面/徽章/开关 |
| `--app-accent-hover`    | `#d6ff55`           | `#b9e12c`           | 强调 hover                 |
| `--app-accent-contrast` | `#0b1200`           | `#0b1200`           | 青柠上的文字               |
| `--app-accent-line`     | `#c8f53f`           | `#557000`           | 分隔线/选中描边/游标（线） |
| `--app-role-a`          | `#c8f53f`           | `#c9f03c`           | 图片 A                     |
| `--app-role-b`          | `#141416`           | `#141416`           | 图片 B                     |
| `--app-role-a-contrast` | `#0b1200`           | `#0b1200`           | A 徽章文字                 |
| `--app-role-b-contrast` | `#ffffff`           | `#ffffff`           | B 徽章文字                 |
| `--app-danger`          | `#ff6b5e`           | `#b3261a`           | 删除/错误                  |
| `--app-canvas`          | `#050506`           | `#e9e9e4`           | 画布底                     |
| `--app-overlay`         | `rgb(8 8 10 / 66%)` | `rgb(8 8 10 / 66%)` | 图片上的信息卡/徽章底      |
| `--app-overlay-text`    | `#ffffff`           | `#ffffff`           | 遮罩上的文字（固定白）     |
| `--app-focus`           | `#c8f53f`           | `#557000`           | `:focus-visible`           |

角色规则：A 永远是酸性青柠，B 永远是中性深灰（`#141416` + 白字）。B 不使用第二强调色；青柠只给 A、选中态、分隔线、focus 与开关；主按钮用文字色反白而不是青柠实底。

## 3. 布局尺寸

| 区域                         | 尺寸     | 说明                                                                                                      |
| ---------------------------- | -------- | --------------------------------------------------------------------------------------------------------- |
| 顶栏 `.wb-topbar`            | 46px     | 品牌标/名称/数量、单图·A/B·多图页签（青柠下划线）、导入、图库、检查器、清空、主题、语言、设置、关于、导出 |
| 模式工具栏 `.viewer-toolbar` | 38px     | A/B：左右/重叠对比 + 操作对象；右侧缩放组 + 图片信息/适应/复位/镜像/旋转/全部复位；窄宽度收成图标         |
| 画布 `.canvas`               | 剩余高度 | 单图 / 左右对比 / 重叠对比 / 多图                                                                         |
| 图集 `.wb-library`           | 300px    | 内联滑入/收起，顶栏按钮或 Ctrl+B；包含筛选、排序撤销、A/B 指定                                            |
| 胶片条 `.wb-filmstrip`       | 86/32px  | 98×54 缩略图，A/B 徽章，选中 1px 青柠描边；可拖动排序；Space 或按钮收起                                   |
| 检查器 `.wb-inspector`       | 252px    | 头部 38px（标题 + 删除当前图 + 关闭）；扁平分组：A/B、对比控制、文件属性、视图状态、提示                  |
| 状态栏 `.wb-status`          | 26px     | 左：张数 / 总大小；右：视图 · 缩放 · 尺寸与画幅比                                                         |
| 窗口最小                     | 1000×650 | Electron 约束；目标 1440×900 横屏                                                                         |

间距：4px 基础，主要 6/8/12/14；控件内边距 6–10px。圆角一律 2px（对话框/浮层 3px、徽章 2px、圆形仅用于弧把手/开关）。

## 4. 字体

- 系统栈：`Inter, "Microsoft YaHei", "PingFang SC", system-ui, -apple-system, "Segoe UI"`；不打包字体。
- 四种字号，不扩层级：
  - `text-display` 20px / 空状态标题
  - `text-ui-md` 13px / 顶栏品牌、检查器标题、页签、行内标题
  - `text-body` 14px / 正文、文件名、属性值
  - `text-caption` 12px / 分组标题、标签、状态栏、快捷键
  - `text-ui` / `text-ui-sm` 11–12px / 等宽读数与工具按钮（发丝仪器下数据用 Consolas 等宽）
- 数字 `tabular-nums`；文件名用 `truncate` + `title` 兜底。

## 5. 组件清单（`src/ui`）

| 组件               | 规则                                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Button`           | primary / secondary / ghost / danger；sm / md；主操作每屏最多 1 个                                                                                                       |
| `IconButton`       | `label` 必填；`active` 仅在需要 `aria-pressed` 时传入                                                                                                                    |
| `SegmentedControl` | 2–4 项；`role="group"` + `aria-pressed`；方向键切换                                                                                                                      |
| `FilePicker`       | 真实 `Button` + 隐藏 input；键盘可触发；不依赖 `<label>`                                                                                                                 |
| `SplitDivider`     | `role="separator"` + `aria-valuemin/max/now`；方向键 ±2%，Shift ±10%；24px 命中带；上下弧形手柄可拖拽旋转 ±60°，也可用方向键 ±5°/Shift ±15°；Ctrl+Shift 拖拽 1° 精确旋转 |
| `InspectorSection` | 扁平分组；标题 12px subtle；不使用卡片                                                                                                                                   |
| `InspectorRow`     | 标签 12px muted，值 14px 右对齐；标签 `shrink-0` 不换行                                                                                                                  |
| `InspectorPairRow` | 对比模式的 A/B 双行值，避免长尺寸串截断                                                                                                                                  |
| `Kbd`              | 快捷键提示；只用于帮助/提示                                                                                                                                              |
| `StatusItem`       | 状态栏紧凑值                                                                                                                                                             |
| `Dialog` / `Panel` | 弹窗 / 卡片容器；检查器不要用 `Panel`                                                                                                                                    |

复合结构：`WorkbenchTopBar` = 品牌 + 模式 + 操作；`Filmstrip` = 缩略图 + 图集面板入口；`Inspector` = 选中对象属性；`WorkbenchStatusBar` = 全局状态。

## 6. 视图规则

### 单图

- 画布内零内边距，`object-fit: contain`；小图保持自然尺寸，大图缩到画布内。
- 图片信息浮层是左下角小胶囊；不占用图片高度。`Tab` 控制显示，包含文件名、格式、分辨率、画幅比、像素、大小、解码内存估算与修改时间；多图卡片用紧凑版。
- 缩放/平移/旋转仍走旧视图逻辑，后续抽 `useTransformGroup`。

### A/B

- 左右对比：A 左、B 右；每侧图片尽量放大但完整显示。
- 重叠对比：A 为底图、B 从分隔位置向右显示；A 在左、B 在右，与标签/胶片条一致。
- 分隔条：贯穿画布，中心双竖线手柄，上下各一个弧形手柄；`role="separator"`；中心枢轴固定，旋转时只改变角度，位置值随枢轴在新法线上的投影重算。
- 位置拖动：中键或中心手柄默认横向移动，`Shift + 拖动` 改为纵向移动；不再用 Shift 做位置刻度。
- 角度拖动：`Shift` 精细 1°，`Ctrl` 粗调 15°；`Ctrl+Shift` 也按 1°。
- 旋转精度：`Ctrl+Shift+左键拖动` 固定 1° 刻度；不依赖是否抓住弧形手柄。
- 中键拖动：在画布任意位置按住中键拖动，默认横向移动整条分隔杆；按住 `Shift` 改为纵向移动。斜向状态下也保持这个屏幕轴语义。
- 快捷旋转：`Ctrl + 左键上下拖动` 按垂直位移旋转分隔条（粗调）；`Ctrl + Shift + 左键拖动` 为 1° 精确旋转，无需精确抓住弧形手柄。
- 旋转：拖拽上/下弧形手柄绕中心手柄旋转，范围 -90°–90°，支持水平平行状态；分割边界用 `clip-path: polygon()` 计算，A/B 区域随角度变化；弧形手柄和中心图标反向旋转保持正立。
- 外部旋转：检查器“分隔角度”提供 -90°–90° 滑杆，可精确定位角度。
- 分隔位置与角度同步到检查器“A/B 对比 / 分隔位置 / 分隔角度”，不再放底部悬浮药丸。
- 文件名：A/B 各自左下/右下小胶囊；标签 A 琥珀、B 中性；旋转超过 ±45° 时 B/A 标签自动换到上/下角。

### 视图与快捷键

- 默认进入 A/B 重叠对比；`1` 单图、`2` A/B（重叠）、`3` 多图。
- A/B 内 `V` 切换左右/重叠。
- 右键菜单：交换 A/B（快捷键 `C`）、导出当前画面、打开导出图片/动画对话框。
- 导出：左右并排 PNG（黑/白底；名称默认各自右下角，也可放图片上方；A/B 标识可关闭）、当前分割 PNG、循环动画（2/4/6/8 秒，GIF/MP4/WebM，左→右→左）。
- 分割线粗细可选 1/2/4/6px，图片和动画统一使用。
- 视频/GIF 自动裁到 A/B 图片内容边缘，避免把画布空边导出成黑边；动画方向可选左右或上下。
- 导出结果：显示可选中复制的路径，桌面版提供“打开文件 / 打开所在文件夹”；`Ctrl+E` 打开导出，`Ctrl+Shift+E` 先确认再按当前设置快速导出 GIF。
- 导出结果浮窗显示 3 秒倒计时进度条，点击浮窗后重置为 1 秒关闭。
- 分隔位置范围 0–100%，斜向旋转时可扫过四个角落。
- `Tab` 显示/隐藏图片信息浮层；输入框、图集面板、弹窗内不拦截。
- 旋转：`R` 顺时针 90°，`Shift+R` 45°，`Ctrl+R` 180°，`Alt+R` 逆时针；工具栏顺/逆时针按钮与分隔条拖拽同样可用。
- 适应：`F` 只复位缩放和位置，保留旋转/镜像；按钮文案“适应窗口”。
- 复位：`0` 复位当前变换（缩放、位置、旋转、镜像），`Ctrl+M` 全部复位（含单图校准和分隔条），`Ctrl+Z` 撤销复位；`Ctrl+Q` 缩小，`+`/`-` 缩放。
- 镜像：`D` 水平、`Ctrl+D` 垂直；单图、A/B、多图工具栏均有“水平/垂直”按钮。
- 单图：`C` 下一张、`Shift+C` 上一张；A/B 内 `C` 仍为交换。
- 面板：`Space` 开合底部图片栏，`Ctrl+B` 开合左侧图集，`Ctrl+Shift+B` 开合右侧属性栏；三者都带宽度/透明度过渡。
- 按钮悬停提示统一包含功能名与对应快捷键；原生 `title` 作为桌面端兜底，不额外引入浮层。
- 清空图集必须二次确认；窗口大小、位置和最大化状态自动记忆。
- 启动时若有上次会话，询问是否恢复；确认后重建图片并进入当前视图，拒绝则清空本地会话。

### 设置与关于

- 设置对话框：外观（浅色/深色/跟随系统、动效）、启动与窗口（开机启动、关闭到托盘、UI 缩放 90%–110%）、快捷键列表；`Ctrl+,` 打开。
- 关于对话框：应用名/版本/简介、自动检查更新开关、检查/下载/重启安装、仓库与 Releases、更新日志、技术栈、使用说明、免责说明。
- 关于页不包含二维码、QQ 群、微信群或收款码；更新状态用 `aria-live` 文本反馈。
- 快捷键：`Ctrl+F` 搜索、`Ctrl+,` 设置、`Ctrl+B` 图集、`Ctrl+Shift+B` 属性栏、`Space` 图片栏、`Ctrl+E`/`Ctrl+Shift+E` 导出；`Ctrl+F` 会先打开图集面板再聚焦搜索框。
- 设置快捷键列表同时展示视图 1/2/3、V、C/Shift+C、D/Ctrl+D、F、Space、Tab、R/Shift+R/Ctrl+R/Alt+R、0、Ctrl+M、Ctrl+Z、Ctrl+Q、Ctrl+E、Ctrl+Shift+E、Ctrl+Shift+B 和分隔条精确旋转。

### 多图

- 桌面最多 3 列，窄窗口按最小 220px 递减到 2/1 列。
- 卡片高度由图片原始宽高比决定（读 `useImageMetadata`），`object-fit: contain`，**不裁切、不强制正方格、最后一张不拉通栏**；旋转 90°/270° 时交换宽高比。
- 内容超过画布时纵向滚动；不压缩图片去硬塞一屏。
- 单击选中（检查器更新），双击进入单图；Alt+双击复位当前图片；拖动平移，Ctrl/Cmd+滚轮同步缩放，Alt+滚轮单图缩放。
- 选中卡片琥珀描边；单图校准卡片显示琥珀“单图校准”徽章。

## 7. 交互与视觉状态

- hover：`app-surface-hover`，文字提升到 `app-text`。
- 选中/激活：`app-surface-2` + `ring-1 ring-app-border-strong`（分段控件、A/B 工具组统一）；不要用琥珀实底当选中态。
- focus：统一 2px `app-focus` 外描边，offset 2px；不要移除 outline。
- disabled：`opacity-45` + 禁止指针。
- 过渡：`transition-colors duration-150`；尊重 `prefers-reduced-motion`。
- 遮罩文字固定 `app-overlay-text`；不得用 `app-text`。
- A/B 徽章：`bg-role-a` / `bg-role-b` + 对应 contrast。

## 8. 无障碍

- 所有图标按钮有 `aria-label`；装饰图标 `aria-hidden`。
- 视图模式/分段控件用 `aria-pressed`；对话框 `aria-modal` + `aria-labelledby`。
- 导入由 `FilePicker` 提供可聚焦按钮 + 隐藏 input。
- 分隔条用 `role="separator"`（不是 slider）；提供 `aria-valuenow` 与方向键。
- 胶片条按钮的可访问名称是文件名；A/B 徽章是视觉补充，不替代文件名。缩略图右键菜单支持重命名、复制图片/路径、在文件夹中显示和设为 A/B；胶片条支持拖动排序。
- 全局快捷键在对话框打开/文本编辑时暂停。
- 对比度目标：正文 ≥ 4.5:1，大字/粗体 ≥ 3:1；触控目标 ≥ 28×28。

## 9. 截图与视觉验收

真实应用截图在 `docs/design/`：

- `app-shell-empty.png`
- `app-single-dark.png` / `app-single-light.png`
- `app-compare-dark.png` / `app-compare-light.png`
- `app-overlay-dark.png` / `app-overlay-light.png`
- `app-overlay-rotated-dark.png` / `app-overlay-rotated-light.png`
- `app-grid-dark.png` / `app-grid-light.png`
- `app-settings-dark.png` / `app-settings-light.png`
- `app-about-dark.png`
- `app-library-search.png`
- `app-divider-90.png` / `app-divider-negative90.png`
- `app-export-dialog.png`
- `export-side-white.png` / `export-overlay-black.png`

原型基线在 `docs/design/prototype-01/`（`shot-dark.png`、`shot-light.png`、`shot-multi.png`、`shot-single.png`、`shot-help.png`）。

验收重点：

- 深/浅主题下文字、图标、焦点对比度
- 中文长文件名截断与英文断词
- A/B 左右语义与标签一致
- 多图完整显示、不裁切、最后一行不拉通栏
- 胶片条 A/B 徽章、选中描边、检查器数据一致
- 无旧蓝色 focus/pressed 光晕、无原生按钮外观残留

## 10. 迁移状态

- ✅ 设计令牌、深/浅主题、旧 CSS `layer(legacy)` 隔离
- ✅ 新 Shell：顶栏、模式工具栏、胶片条、检查器、状态栏
- ✅ A/B：左右/重叠、新分隔条、A 左 B 右、检查器分隔位置与角度、拖拽弧形手柄旋转
- ✅ 单图：去内边距、图片信息胶囊（Tab 展开分辨率/比例/大小/时间等）
- ✅ 多图：3 列自然比例完整显示、选中、双击进入单图
- ✅ 设置/关于：主题跟随系统、动效、开机启动、关闭到托盘、UI 缩放、自动更新、快捷键
- ✅ 桌面：托盘菜单、GitHub Release 自动更新、深/浅/系统主题、窗口大小/位置/最大化记忆、会话恢复提示、图集/属性栏/图片栏开合、缩略图右键重命名、胶片条拖动排序、导出文件名自定义
- ✅ 快捷键：1/2/3、V、C/Shift+C、D/Ctrl+D、F、Space、Tab、R/Shift+R/Ctrl+R/Alt+R、0/Ctrl+M/Ctrl+Z、Ctrl+Q、Ctrl+E/Ctrl+Shift+E、Ctrl+F/`Ctrl+,`/Ctrl+B/Ctrl+Shift+B，中键拖动与 Ctrl/Ctrl+Shift 旋转
- ⏳ 抽取变换/滚轮/拖动 hooks，替换 `document.getElementById` portal 为 slot context
- ⏳ 删除旧 `01–04` CSS、启用 preflight、清理死样式
- ⏳ 导出预设记忆、会话恢复的更多选项（恢复最近一次视图/变换）

## 11. Do / Don't

```tsx
// ✅ 用令牌
<div className="rounded-control border border-app-border bg-app-surface text-app-text" />

// ❌ 裸色值
<div className="rounded-md bg-[#17191d] text-[#e6e7e9]" />

// ✅ 遮罩文字
<span className="bg-app-overlay text-app-overlay-text">hero.png</span>

// ❌ 浅色主题下不可读
<span className="bg-app-overlay text-app-text">hero.png</span>

// ✅ 分段选中
<button className="bg-app-surface-2 text-app-text ring-1 ring-app-border-strong ring-inset" />

// ❌ 琥珀实底选中
<button className="bg-app-accent text-white" />
```
