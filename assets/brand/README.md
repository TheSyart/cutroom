# Cutroom 品牌素材

六片光学快门叶片以 60° 切向旋开，构成 Cutroom 的极简抽象图腾——**「暗房光圈花（Iris Blossom）」**。六道等宽切向光缝象征精准剪接（Cut），中央自然围合出通透的正六边形光之暗房（Room）。整体视觉遵循项目 DS-04 极简黑白灰与分层液态玻璃体系：基础矢量标志统一采用无外框纯色裸符号（`currentColor`），macOS 应用图标则在此六瓣几何基础上由平面折起为严格对称的 **3D 折面棱镜（Faceted 3D Prism）** 雕塑材质。

| 素材                                                                                                  | 用途                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [单色基础符号](cutroom-symbol.svg)                                                                    | 纯 `currentColor` 无底板裸符号（`128×128` 含 10% 安全留白），供内联 SVG 与桌面端 `BrandMark.vue` 随应用内明暗主题实时自适应                                 |
| [常规自适应标志](cutroom-mark.svg)                                                                    | 标准 `96×96` 独立矢量裸符号，内嵌 `prefers-color-scheme` 亮暗自适应（亮底 `#111215` / 暗底 `#F5F6F8`）                                                      |
| [小尺寸自适应标志](cutroom-mark-small.svg) · [Favicon](../../desktop/src/renderer/public/favicon.svg) | 16 / 18 px 小尺寸图标、外部 Agent 插件图标（`assets/logo.svg`）与浏览器 / 窗口标签图标                                                                      |
| [片尾光圈花](outro/film-c.png) · [片尾署名](outro/credit-zh.png)                                      | 最终视频的两张透明图层。光圈花取自纯白 `Iris Blossom` 标志，署名“本片由 Cutroom 制作”采用 Noto Sans SC Medium 预绘，离线导出时直接合成到深曜底色 `0x111215` |
| [几何字标](cutroom-wordmark.svg)                                                                      | 仓库封面与标准品牌排版用透明轮廓 `currentColor` 字标                                                                                                        |
| [花体艺术字标](cutroom-wordmark-script.svg)                                                           | 品牌展示用艺术轮廓字标（`SnellRoundhand-Bold` 轮廓）                                                                                                        |
| [1024 像素 3D 棱镜应用图标](../../desktop/build/icon.png)                                             | macOS 应用包、Dock 与听写组件（824×824 Apple HIG 连续曲率超椭圆方砖，拉丝钛金折面 × 光学晶体立壁 × `--ai-live` `#6E6BFF` 微折射）                           |
| [仓库封面](repository-cover.webp) · [胶片底图](film-leader.webp)                                      | 仓库首页与项目介绍                                                                                                                                          |
| [安装窗口背景](../../desktop/build/background.tiff)                                                   | Finder 1×（660×400）与 2×（1320×800）DMG 安装背景                                                                                                           |

## 色彩与规格规范

- **基础 SVG 标志（`Iris Blossom`）**：全仓统一纯色裸符号，禁止加回旧版 DS-02 暖金渐变或圆角方底框。亮色背景使用曜石黑 `#111215`，暗色背景使用纯净白 `#F5F6F8`，`viewBox="0 0 128 128"` 内图形边界锁定在 `12.82..115.18`（四周精确预留 `10%` 安全留白）。
- **macOS 应用图标（`desktop/build/icon.png`）**：`1024×1024` RGBA 透明底 PNG，主体严格对齐 Apple HIG `824×824` 连续曲率超椭圆（四周 `100px` 透明边距、四角 `alpha=0`），以深曜石墨底 `#0C0E14` 承托由平面折起隆起的 6 重对称 3D 多面体折面棱镜，内缘折射极克制的 `--ai-live`（`#6E6BFF`）电光蓝紫冷光。
