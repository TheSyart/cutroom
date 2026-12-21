# Cutroom 品牌素材

六片光学快门叶片以 60° 切向旋开，构成 Cutroom 的极简抽象图腾——**「暗房光圈花（Iris Blossom）」**。六道等宽切向光缝象征精准剪接（Cut），中央自然围合出通透的正六边形光之暗房（Room）。整体视觉遵循项目 DS-04 极简黑白灰与分层液态玻璃体系：应用内矢量标志、外部插件图标与 macOS 桌面应用图标全部统一为平面纯色矢量风格，保持跨端一致的光学辨识度。

| 素材                                                                                                  | 用途                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [单色基础符号](cutroom-symbol.svg)                                                                    | 纯 `currentColor` 无底板裸符号（`128×128` 含 10% 安全留白），供内联 SVG 与桌面端 `BrandMark.vue` 随应用内明暗主题实时自适应                                 |
| [常规自适应标志](cutroom-mark.svg)                                                                    | 标准 `96×96` 独立矢量裸符号，内嵌 `prefers-color-scheme` 亮暗自适应（亮底 `#111215` / 暗底 `#F5F6F8`）                                                      |
| [小尺寸自适应标志](cutroom-mark-small.svg) · [Favicon](../../desktop/src/renderer/public/favicon.svg) | 16 / 18 px 小尺寸图标、外部 Agent 插件图标（`assets/logo.svg`）与浏览器 / 窗口标签图标                                                                      |
| [平面 SVG 应用图标源文件](cutroom-app-icon.svg) · [1024 像素应用图标](../../desktop/build/icon.png)   | macOS 应用包、Dock 与听写组件（Apple HIG `824×824` 深曜石墨微光泽连续曲率超椭圆方砖 + 纯净白 `#F5F6F8` 平面光圈花 SVG，2× 超采样渲染为 `1024×1024` PNG）    |
| [片尾光圈花](outro/film-c.png) · [片尾署名](outro/credit-zh.png)                                      | 最终视频的两张透明图层。光圈花取自纯白 `Iris Blossom` 标志，署名“本片由 Cutroom 制作”采用 Noto Sans SC Medium 预绘，离线导出时直接合成到深曜底色 `0x111215` |
| [几何字标](cutroom-wordmark.svg)                                                                      | 品牌标准排版用透明轮廓 `currentColor` 字标                                                                                                                  |
| [花体艺术字标](cutroom-wordmark-script.svg)                                                           | 品牌展示用艺术轮廓字标（`SnellRoundhand-Bold` 轮廓）                                                                                                        |
| [仓库首图](readme/cutroom.svg) · [工作台](readme/workspace.webp) · [全部配图](readme/)                | README 使用 1200×220 的透明 SVG 页眉和 7 张 1280×760 的 WebP 客户端截图                                                                                     |
| [历史封面源文件](repository-cover.svg) · [历史封面](repository-cover.webp)                            | 旧版仓库头图，保留供历史版本记录引用                                                                                                                        |
| [胶片底图](film-leader.webp)                                                                          | 项目介绍辅助背景素材                                                                                                                                        |
| [安装窗口背景](../../desktop/build/background.tiff)                                                   | Finder 1×（660×400）与 2×（1320×800）DMG 安装背景                                                                                                           |

## 色彩与规格规范

- **基础 SVG 标志（`Iris Blossom`）**：全仓统一纯色裸符号，禁止加回旧版 DS-02 暖金渐变或圆角方底框。亮色背景使用曜石黑 `#111215`，暗色背景使用纯净白 `#F5F6F8`，`viewBox="0 0 128 128"` 内图形边界锁定在 `12.82..115.18`（四周精确预留 `10%` 安全留白）。
- **macOS 应用图标（`cutroom-app-icon.svg` → `desktop/build/icon.png`）**：以纯矢量 SVG 为唯一事实源，主体严格对齐 Apple HIG `824×824` 连续曲率超椭圆（`n = 4.8`，四周 `100px` 透明边距、四角 `alpha=0`），深曜石墨微光泽底板（`#191C24 → #111319 → #0B0D12` + 顶部极细高光内描边）居中承托纯净白 `#F5F6F8` 平面光圈花，经 2× 超采样渲染输出为 `1024×1024` RGBA 透明底 PNG。
- **README 页眉**沿用光圈花和标准字标的矢量轮廓，两侧连线取自工作台的画布结构。透明背景随页面显示，前景色按明暗主题切换。点击页眉可观看《心跳 Ⅱ》。
- **README 配图**中的三张分镜图由 imagegen 生成。示例工程使用[鼓点](readme/beat.webp)、[分层](readme/layers.webp)和[分镜](readme/library.webp)作为素材。工作台、[插件](readme/plugins.webp)、[技能](readme/roles.webp)、[动效](readme/effects.webp)、[镜头](readme/camera.webp)、[审片](readme/review.webp)和[导出](readme/output.webp)均截自本地客户端，使用隔离的演示配置。更新截图时避免展示个人工程、账户和私有路径。
