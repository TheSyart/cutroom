# Cutroom 文档中心

> 文档状态：Active<br>
> 面向读者：剪辑用户、开发者、维护者<br>
> 最后核验：2026-12-21<br>
> 事实源：[产品与安装](../README.md)、[产品设计](../DESIGN.md)

## 使用与维护

- [剪辑使用手册](user/README.md)与[第一次剪辑](user/getting-started.md)
- [创作库、配音与本地记忆](user/creative-library.md)及[混合制作与后台渲染](architecture/hybrid-production.md)
- [曝光时间双视图文稿示例](examples/曝光时间-双视图文稿.md)
- [跨 Agent 续接、剪辑工具与 Skill](user/cutroom-agent-tools-and-skills.md)
- [常见问题](user/diagnostics-troubleshooting.md)
- [存储、备份与迁移](architecture/global-state-store.md)
- [架构总览](architecture/overview.md)
- [开发与验证](development/README.md)与[CI 入口](development/ci.md)
- [导演试拍与独立审片](development/director-panel.md)
- [未签名预览版核验](release/unsigned-preview-notice.md)、[Preview 流程](release/preview-release-runbook.md)、[Stable 流程](release/stable-release-runbook.md)与[版本记录](release/CHANGELOG.md)
- [安全问题报告](../.github/SECURITY.md)与[文档维护](DOCUMENTATION.md)

## 设计与实现

总体约定见[产品设计](../DESIGN.md)及[设计索引](design/README.md)。

- [剪辑工作区布局](design/layout.md)
- [组件与编辑状态](design/components.md)
- [主题与设计令牌](design/tokens.md)
- [颜色与状态区分](design/color.md)
- [文字与时间读数](design/typography.md)
- [动效风格、画面合成与审片](design/motion.md)
- [弹层与操作焦点](design/overlays.md)
- [剪辑界面文案](design/writing.md)
- [模型元数据与第三方许可](design/model-metadata.md)
- [厂商模型发现接口](design/vendor-model-apis.md)

11 月 25 日的升级范围及其实现核对见[会话缺陷修复与订阅生图升级计划](design/2026-11-25-cutroom-upgrade-plan.md)。
