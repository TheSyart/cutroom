<!-- Cutroom Stable release body, rendered by scripts/release-contract.mjs. -->

**Cutroom {{version}} 安装包未签名，未经 Apple 公证。** 请先用 `SHA256SUMS.txt` 核对下载的文件。把 Cutroom 拖到「应用程序」并打开。如果 macOS 拦截，进入「系统设置 › 隐私与安全性」，对 Cutroom 选择「仍要打开」。

## 这一版可以做什么

- 在一个创作库里搜索素材、动效、镜头和案例。19 种镜头示范覆盖三维运镜、二维平面、分层图形和转场。按表达目的筛选后，把参考交给 Agent。
- 用模型评分柱和帕累托前沿两套案例改数据、重做画面。可以沿用内置动效，也可以接入外部工具渲染，保留工程内的制作源。
- 给旁白设计语气和停顿，先听样片，再局部重录。暂停时微调播放位置也能看到对应画面。
- 让获得工程授权的 Agent 读取相关创作记忆。在创作库中查看和管理本机积累的偏好。

首次使用请在设置里连接本机 CLI，或通过 MCP 把工程交给外部 Agent。导出视频需要本机 FFmpeg 和 ffprobe。升级前请备份工程目录与链接的原片。

## 下载与核验

Apple 芯片选择 `Cutroom-{{version}}-macos-arm64`，Intel Mac 选择 `Cutroom-{{version}}-macos-x64`。每种架构提供 DMG 与 ZIP。按相应文件名核对摘要，运行 `gh attestation verify <文件> --repo TheSyart/cutroom` 核对来源。同批次的依赖清单为 `Cutroom-{{tag}}.cdx.json`。

<!-- emperor-release electron={{electron}} -->
