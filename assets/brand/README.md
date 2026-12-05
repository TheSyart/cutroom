# Cutroom 品牌素材

一段显影胶片向前翻折，围出 Cutroom 的首字母 C。深石墨底色衬托香槟米白背面与琥珀暖金正面，正面露出两格画幅与一排方齿孔，右上方暖金剪接片呼应胶片斜切口。整体配色遵循项目 DS-02 暖影金视觉体系。

| 素材                                                                                                | 用途                                                                                                                       |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| [常规彩色方标](cutroom-mark.svg)                                                                    | 工作台首页招牌（32 / 48 / 52 px）与品牌展示                                                                                |
| [小尺寸彩色方标](cutroom-mark-small.svg) · [Favicon](../../desktop/src/renderer/public/favicon.svg) | 16 / 18 px 小尺寸图标与浏览器 / 窗口标签图标                                                                               |
| [单色符号](cutroom-symbol.svg)                                                                      | 可随背景切换颜色的 `currentColor` 矢量胶片 C 标志                                                                          |
| [片尾胶片 C](outro/film-c.png) · [片尾署名](outro/credit-zh.png)                                    | 最终视频的两张透明图层。胶片取自常规彩色标志，署名“本片由 Cutroom 制作”采用 Noto Sans SC Medium 预绘，离线导出时直接合成。 |
| [几何字标](cutroom-wordmark.svg)                                                                    | 仓库封面与标准品牌排版用透明轮廓 `currentColor` 字标                                                                       |
| [花体艺术字标](cutroom-wordmark-script.svg)                                                         | 首页 Hero 暖金鎏金招牌（`SnellRoundhand-Bold` 轮廓）                                                                       |
| [1024 像素应用图标](../../desktop/build/icon.png)                                                   | macOS 应用包、Dock 和听写组件                                                                                              |
| [仓库封面](repository-cover.webp) · [胶片底图](film-leader.webp)                                    | 仓库首页与项目介绍                                                                                                         |
| [安装窗口背景](../../desktop/build/background.tiff)                                                 | Finder 1×（660×400）与 2×（1320×800）DMG 安装背景                                                                          |

主视觉采用深石墨底 `#242220` 与暖金胶片渐变（背面 `#C6A06F` → `#F9E8C8`，正面 `#AF6C2A` → `#EDB967` → `#C38A42`）。标准几何字标与首页花体艺术字标均已转为纯矢量轮廓路径，离线环境渲染一致。

## 封面制作

胶片摄影风格底图由内置 ImageGen 结合应用图标材质参考编辑生成；封面排版叠加项目矢量符号与字标。下方为底图调整提示词。

> Use case: precise-object-edit. Asset type: Cutroom film-editing application repository cover photograph. Keep the clean photograph's 2.5:1 panoramic aspect, exact curl, diagonal splice, quiet charcoal left 44%, raking light and black tabletop. Restore the visual language of a physical piece of exposed cinema negative: translucent deep amber front tongue with two consecutive smoky dark exposure frames, square sprocket perforations, ivory curled film leader back, and pale amber splicing tape at the right seam. No text, symbols, or app icon in the photograph.
