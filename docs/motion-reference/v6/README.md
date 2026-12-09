# Cutroom v6 精制动效参考样板（可独立预览）

> 文档状态：Active<br>
> 面向读者：Cutroom 维护者、Skill 作者、动效开发者<br>
> 最后核验：2026-12-09<br>
> 事实源：[Motion Director v2](../../../skills/motion-director/SKILL.md)、[沙箱运行时契约](../../../skills/motion-director/references/sandbox-runtime-contract.md)、[3D 与 Logo 工艺](../../../skills/motion-director/references/3d-and-logo-craft.md)

本目录归档了「不卷模型卷调度」v6 成片验证通过的 1920×1080 确定性动效预览工坊与 Cutroom 编译模板，全部完成脱敏与相对路径改造，复制到任意目录即可独立运行预览。

## 包含文件

- `index.html`：1920×1080 确定性 4 幕（7 镜头）动效预览工坊，支持时间轴拖拽、安全线开关与 `?stageOnly=1&t=<秒>` 截帧模式。
- `server.mjs`：零依赖 Node.js 本地预览服务器；未提供外部第三方商标 Logo 或本地配音文件时自动生成脱敏占位 SVG 与静音 WAV，零 404 报错。
- `build-v6-cutroom.mjs`：将浏览器工坊中的 CSS、确定性渲染引擎与离线 `data:` Logo 映射编译写入 Cutroom 多幕 `motionScene` 的参考模板。
- `manifest.json`：4 幕结构、色板令牌与素材替换说明。

## 本地独立启动预览

```bash
cd docs/motion-reference/v6
node server.mjs --port 8789
# 浏览器打开 http://127.0.0.1:8789/
# 纯画布确定性截帧：http://127.0.0.1:8789/?stageOnly=1&t=18.5
```

如需替换为真实品牌 SVG Logo 或自定义配音轨，将文件放入同级 `logos/` 或 `audio/full-v6.wav` 后刷新即可（第三方商标文件不随仓库分发）。
