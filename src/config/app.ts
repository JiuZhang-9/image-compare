import type { Language } from "@/i18n";

export const REPO_URL = "https://github.com/JiuZhang-9/image-compare";
export const RELEASES_URL = `${REPO_URL}/releases`;
export const CHANGELOG_URL = `${REPO_URL}/blob/main/CHANGELOG.md`;

export const TECH_STACK = [
  "Electron 44",
  "React 19",
  "TypeScript 6",
  "Vite 8",
  "Tailwind CSS 4",
  "Vitest",
  "Playwright",
  "electron-updater",
];

type ChangelogEntry = {
  version: string;
  date: string;
  zh: string[];
  en: string[];
};

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: "1.3.0-team.16",
    date: "2026-12-27",
    zh: [
      "缩略图生成同时记录原图尺寸，移除重复的全量尺寸探测；缩略图未就绪时显示占位块，不再用原图填充小框。",
      "A/B 平移与旋转、单图平移、分隔条拖动改为按帧合并更新；胶片条与图集列表加入 memo，减少拖动时的重渲染。",
      "窗口隐藏到托盘时暂停缩略图队列；会话保存直接复用原始文件对象并按空闲时机写入，启动恢复改为先读元数据、确认后再加载图片。",
      "GIF 导出改用共享全局调色板（首帧采样一次）并缓存导出颜色读取，显著缩短导出耗时。",
    ],
    en: [
      "Thumbnail generation now records source dimensions, removing repeated full-size metadata probes; pending thumbnails show a placeholder instead of decoding the original into a small box.",
      "A/B pan and rotation, single-view pan, and divider drags are coalesced to animation frames; the filmstrip and library list are memoized to avoid needless re-renders while dragging.",
      "The thumbnail queue pauses while the window is hidden to the tray; session saves reuse the original file blob and run when idle, and startup restore reads metadata first and loads images only after confirmation.",
      "GIF export now uses one shared global palette (sampled once) and caches export color lookups, cutting export time noticeably.",
    ],
  },
  {
    version: "1.3.0-team.15",
    date: "2026-12-27",
    zh: [
      "新增全屏模式（F11 / 顶栏按钮）：隐藏顶栏、工具栏、胶片条与状态栏，仅保留画面与对比滑杆，Esc 退出。",
      "图片信息浮层改为纵向列表：分辨率、画幅比、像素、大小、解码内存、修改时间各占一行，文字保持横排。",
      "对比滑杆中心手柄改为圆形，旋转时不再出现方形倾斜。",
      "工具栏新增「复位同步」与「复位滑杆」；右键菜单新增「复位滑杆」。",
      "导出改为先选择保存路径再渲染图片或动画，取消路径选择时不执行导出计算。",
      "放大应用图标主体并重新生成各平台图标；修复画布左键拖动触发文字框选。",
      "关于页重新排序；更新日志拆分为独立对话框，通过按钮打开。",
    ],
    en: [
      "Added fullscreen mode (F11 or topbar button): hides the topbar, toolbar, filmstrip, and status bar, keeps the image and compare slider, and exits with Esc.",
      "The image info overlay is now a vertical list: resolution, aspect ratio, megapixels, size, decoded memory, and modified time each take one line with horizontal text.",
      "The center slider handle is now circular, so rotating no longer tilts a square.",
      "Added Reset sync and Reset slider to the toolbar, plus Reset slider in the right-click menu.",
      "Export now picks the save path before rendering the image or animation; cancelling the path picker skips the export work.",
      "Enlarged the app icon artwork and regenerated platform icons; fixed left-drag on the canvas triggering text selection.",
      "Reordered the About page and moved the changelog into its own dialog opened from a button.",
    ],
  },
  {
    version: "1.3.0-team.14",
    date: "2026-12-26",
    zh: [
      "应用图标改为黄黑（石墨黑 + 酸性青柠）主题，并同步更新网页、托盘与安装包图标。",
      "顶栏标题旁显示版本号。",
    ],
    en: [
      "Switched the app icon to a yellow-black (graphite + acid lime) theme across web, tray, and installer assets.",
      "The app version is now shown next to the topbar title.",
    ],
  },
  {
    version: "1.3.0-team.13",
    date: "2026-12-26",
    zh: [
      "补回原型细节：画布顶部百分比标尺、分隔线顶部读数徽章、胶片条滑动选中框与顶角 A/B 信息卡。",
      "顶栏「导入图片」恢复为胶囊按钮；分隔手柄与弧把手图标改为原型样式。",
    ],
    en: [
      "Restored prototype details: a top percentage ruler, a divider readout badge, the sliding filmstrip selection frame, and top-corner A/B info cards.",
      "Restored the pill import button and matched the divider and arc handle icons to the prototype.",
    ],
  },
  {
    version: "1.3.0-team.12",
    date: "2026-12-26",
    zh: [
      "界面重构为「发丝仪器」主题：石墨/暖白两套中性表面、酸性青柠信号色、1px 发丝边框与 2px 小圆角。",
      "顶栏、画布工具栏、图集、胶片条、检查器、状态栏与对话框统一为新的紧凑密度。",
    ],
    en: [
      "Restyled the interface with the Hairline Instrument theme: graphite/warm-white surfaces, acid lime accents, 1px hairlines, and 2px corners.",
      "Unified topbar, toolbar, library, filmstrip, inspector, status bar, and dialogs with the compact density.",
    ],
  },
  {
    version: "1.3.0-team.11",
    date: "2026-12-10",
    zh: [
      "底部胶片条支持拖动排序；Tab 信息浮层补充分辨率、画幅比、像素、大小、解码内存与修改时间，多图使用紧凑版。",
      "属性栏补充完整图片信息与 A/B 尺寸对比；图集和胶片条右键支持重命名。",
      "导出支持自定义文件名；状态栏在分辨率后显示画幅比。",
    ],
    en: [
      "The filmstrip supports drag reordering; the Tab info overlay now shows resolution, aspect ratio, megapixels, size, decoded memory, and modified time, with a compact variant in grid view.",
      "The inspector shows full file metadata and A/B dimension comparison; library and filmstrip context menus support renaming.",
      "Export accepts a custom file name, and the status bar shows the aspect ratio next to the resolution.",
    ],
  },
  {
    version: "1.3.0-team.10",
    date: "2026-12-06",
    zh: [
      "修复右键“复制图片”：使用 Electron 44 图片剪贴板 API，真实写入系统剪贴板。",
      "会话恢复保留原始路径，修复“在文件夹中显示/复制路径”恢复后变灰；旧会话需重新导入一次。",
    ],
    en: [
      "Fixed thumbnail “Copy image” to use Electron 44's image clipboard API and write a real system clipboard image.",
      "Restored sessions keep source paths, fixing disabled reveal/copy-path actions; older sessions need one re-import.",
    ],
  },
  {
    version: "1.3.0-team.9",
    date: "2026-12-06",
    zh: [
      "对比条旋转枢轴固定，锚点不再跳动；中键默认左右移动，Shift+中键上下移动。",
      "视频/GIF 导出恢复真实图片对比并裁掉图片外黑边；动画方向可选左右/上下。",
      "分割线粗细可设为 1/2/4/6px；快速导出 GIF 增加确认；导出 PNG 更名和倒计时浮窗。",
      "D / Ctrl+D 水平/垂直镜像，三种视图与导出一致。",
      "左侧图集改为带过渡的内联面板；Space 开合图片栏，F 适应窗口。",
      "适应窗口、复位变换、全部复位拆分并补充按钮和说明。",
    ],
    en: [
      "The divider pivot stays fixed while rotating; middle-drag moves sideways and Shift+middle-drag moves vertically.",
      "Video/GIF exports animate the actual comparison and crop empty stage margins; direction is configurable.",
      "Divider width is configurable (1/2/4/6px), quick GIF export asks for confirmation, and the PNG export/toast wording is clearer.",
      "D / Ctrl+D mirror horizontally/vertically across all views and exports.",
      "The library is now an animated inline panel; Space toggles the image strip and F fits to the window.",
      "Fit, reset transform, and reset all are now separate actions with clearer buttons.",
    ],
  },
  {
    version: "1.3.0-team.8",
    date: "2026-12-06",
    zh: [
      "导出完成显示路径，可直接打开文件或所在文件夹。",
      "A/B 模式 Ctrl+E 打开导出，Ctrl+Shift+E 按当前设置快速导出 GIF。",
      "单图 C 下一张、Shift+C 上一张；缩略图右键支持复制图片/路径和设为 A/B。",
      "属性栏支持按钮与 Ctrl+Shift+B 开合；底部图片栏可收起/展开。",
      "MP4 录制改为分片收集，无数据时自动降分辨率重试。",
    ],
    en: [
      "Exports show the saved path with buttons to open the file or its folder.",
      "In A/B, Ctrl+E opens export and Ctrl+Shift+E quick-exports a GIF with current settings.",
      "C cycles to the next single-view image and Shift+C to the previous; thumbnail context menus copy the image/path or set A/B.",
      "The inspector toggles via a button or Ctrl+Shift+B; the image strip can collapse and expand.",
      "MP4 recording now collects chunks and retries at a lower resolution when no data is produced.",
    ],
  },
  {
    version: "1.3.0-team.7",
    date: "2026-12-06",
    zh: [
      "恢复 R / Ctrl+R / Shift+R / Alt+R 旋转图片：90° / 180° / 45° / 逆时针。",
      "复位统一为 0 当前、Ctrl+M 全部，Ctrl+Z 撤销复位。",
      "右键菜单点击空白处、按 Escape、窗口失焦或缩放时自动关闭。",
      "主要按钮悬停提示补充功能名和快捷键。",
    ],
    en: [
      "Restored R / Ctrl+R / Shift+R / Alt+R image rotation: 90° / 180° / 45° / counterclockwise.",
      "Reset is now 0 for current and Ctrl+M for all; Ctrl+Z still undoes a reset.",
      "The context menu closes on outside click, Escape, window blur, or resize.",
      "Primary button tooltips now include the action name and its shortcut.",
    ],
  },
  {
    version: "1.3.0-team.6",
    date: "2026-12-06",
    zh: [
      "C 交换 A/B；R 复位当前，Ctrl+R 全部复位，Ctrl+Z 撤销。",
      "Ctrl+Shift+左键拖动以 1° 刻度精确旋转分隔条。",
      "导出可设置文件名位置（默认右下角或图片上方）与 A/B 标识开关。",
      "启动时询问是否恢复上次导入的图片，数据仅保存在本机 IndexedDB。",
      "窗口最大化状态也会记忆。",
      "修复 MP4 录制完成后不弹保存对话框的问题。",
    ],
    en: [
      "C swaps A/B; R resets the current view, Ctrl+R resets everything, and Ctrl+Z undoes.",
      "Ctrl+Shift+left-drag rotates the divider in precise 1° steps.",
      "Export can place names bottom-right or above each image and toggle A/B badges.",
      "Startup asks whether to restore the last imported images, stored only in local IndexedDB.",
      "The maximized window state is remembered too.",
      "Fixed MP4 export reaching 100% without opening the save dialog.",
    ],
  },
  {
    version: "1.3.0-team.5",
    date: "2026-12-06",
    zh: [
      "中键拖动恢复横向手感：斜向状态下手柄 1:1 跟随横向拖动，接近水平时切换为纵向。",
      "动画导出支持 2/4/6/8 秒时长。",
      "动画导出支持 GIF / MP4 / WebM，默认 MP4；GIF 无限循环。",
    ],
    en: [
      "Middle-drag feels horizontal again: the handle follows horizontal drags at diagonals and switches to vertical near horizontal.",
      "Animation export supports 2/4/6/8 second durations.",
      "Animation export supports GIF / MP4 / WebM, defaulting to MP4; GIF loops forever.",
    ],
  },
  {
    version: "1.3.0-team.4",
    date: "2026-11-23",
    zh: [
      "启动默认进入 A/B 重叠对比。",
      "分隔条拖动：默认自由；Shift 精细慢速；Ctrl 粗调加速。",
      "检查器新增分隔角度滑杆，范围 -90°–90°，支持水平平行状态。",
      "位置沿法线计算，斜向范围扩展到 0–100%，可扫过四个角落。",
      "右键菜单：交换 A/B、导出当前画面、导出图片或 4 秒循环动画。",
      "左右并排 PNG 支持顶部名称与黑/白底。",
    ],
    en: [
      "The app now starts in A/B overlay comparison.",
      "Divider drag modes: free by default, Shift for fine/slow, Ctrl for coarse/fast.",
      "Added an external divider-angle slider from -90° to 90°, including the parallel state.",
      "Position travels along the normal with a 0–100% range, reaching every corner.",
      "Right-click menu: swap A/B, export the current frame, image, or a 4s looping animation.",
      "Side-by-side PNG export supports top labels and black/white backgrounds.",
    ],
  },
  {
    version: "1.3.0-team.3",
    date: "2026-11-23",
    zh: ["A/B 重叠模式中键改为按住拖动，分隔杆实时跟手左右移动，角度保持不变。"],
    en: [
      "Middle-button drag now moves the overlay divider live while held, without changing its angle.",
    ],
  },
  {
    version: "1.3.0-team.2",
    date: "2026-11-23",
    zh: [
      "视图快捷键 1/2/3，A/B 内 V 切换左右/重叠。",
      "重叠模式支持中键定位与 Ctrl+左键拖动旋转；R/Ctrl+R/Shift+R 旋转，Alt 反向。",
      "Ctrl+M 全部复位、Ctrl+Q/E 缩放，工具栏增加逆时针按钮。",
      "Tab 显示/隐藏文件名；清空图片增加二次确认。",
      "记忆窗口大小和位置。",
    ],
    en: [
      "View shortcuts 1/2/3, plus V to switch side-by-side/overlay in A/B.",
      "Overlay supports middle-click positioning and Ctrl+drag rotation, with R variants and Alt reverse.",
      "Ctrl+M reset all and Ctrl+Q/E zoom; counterclockwise toolbar buttons added.",
      "Tab toggles file names; clearing images now asks for confirmation.",
      "Window size and position are remembered.",
    ],
  },
  {
    version: "1.3.0-team.1",
    date: "2026-11-22",
    zh: [
      "新增对比工作台外壳、可拖拽旋转的 A/B 分隔条与 3 列自然比例多图。",
      "新增通用设置：主题跟随系统、动效开关、开机启动、关闭到托盘、UI 缩放。",
      "新增自动检查更新、设置对话框与快捷键 Ctrl+F / Ctrl+, / Ctrl+B。",
      "关于页移除二维码和 QQ 群，补充版本、更新、仓库、技术栈与说明。",
    ],
    en: [
      "Added the comparison workbench shell, rotatable A/B divider, and natural-aspect 3-column grid.",
      "Added general settings: system theme, motion, launch at login, close to tray, and UI scale.",
      "Added auto-update checks, a settings dialog, and Ctrl+F / Ctrl+, / Ctrl+B shortcuts.",
      "Removed QR codes and the QQ group from About; added version, updates, repo, stack, and notes.",
    ],
  },
  {
    version: "1.3.0-team.0",
    date: "2026-11-22",
    zh: ["工程、设计与测试基线；深/浅主题与 Electron 安全配置。"],
    en: [
      "Engineering, design, and test baseline; light/dark themes and hardened Electron setup.",
    ],
  },
];

export function changelogForLanguage(language: Language) {
  return CHANGELOG_ENTRIES.map((entry) => ({
    version: entry.version,
    date: entry.date,
    items: language === "zh" ? entry.zh : entry.en,
  }));
}
