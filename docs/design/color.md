# 颜色与状态区分

> 文档状态：Active<br>
> 面向读者：设计者、开发者<br>
> 最后核验：2026-12-11<br>
> 事实源：[深色语义](../../desktop/src/renderer/src/theme/semantic.dark.css)、[浅色语义](../../desktop/src/renderer/src/theme/semantic.light.css)、[液态玻璃层](../../desktop/src/renderer/src/components/ui/LiquidGlassLayer.vue)

Cutroom 采用 **DS-04 分层液态玻璃（`@thegw/liquidglass-vue`）+ AI 活体单主色** 体系，不再使用暖影金或高饱和杂色拼贴：

- **画布与内容层（不透明高反差）**：静态画布底色、导演 3 层结构树卡片与 16:9 审片视口严格使用 `--surface-canvas`、`--surface-base`、`--surface-raised` 保持不透明与高反差（深色曜石石墨灰、浅色纯净纸白），确保色彩与字幕零失真。
- **悬浮控制层（WebGL2 液态玻璃）**：顶栏悬浮胶囊、主操作着色按钮、中央灵动岛、画布缩放 HUD、底部对话输入座、Takeover 拍板卡、工作区初始化卡以及 Modal/Popover/Menu/Toast/Tooltip 统一接入原版 `@thegw/liquidglass-vue` `GlassLayer`（异步分包，随 `data-theme` 与 `html.dark` 自适应明暗，并在 `prefers-reduced-transparency` 下自动降级）。
- **AI 活体彩光（亮点突出）**：仅在 AI 实时在场元素（空间光标、卡片边框四周柔和涣散的多色彩光、抽帧扫描光带、声波纹、顶部灵动岛运行指示）使用清透的电光蓝紫极光色系（`--ai-live` / `--ai-live-2`），禁止使用生硬虚线描边流光环，静止后界面回归纯粹黑白灰。
- **克制语义点缀**：成功（绿）、警告/待确认（琥珀）、错误/离线（红）以及结构树内动效（紫）、声音（翡翠）仅用于细小状态点、角标或局部边框，避免整卡染色；所有错误或离线状态必须同时提供清晰文字提示。
