# 弹层与操作焦点

> 文档状态：Active<br>
> 面向读者：设计者、开发者<br>
> 最后核验：2026-12-11<br>
> 事实源：[设置弹层](../../desktop/src/renderer/src/components/settings/SettingsModal.vue)、[液态玻璃层](../../desktop/src/renderer/src/components/ui/LiquidGlassLayer.vue)、[共享控件](../../desktop/src/renderer/src/components/ui/)

打开设置、模态框、浮层菜单、提示条与新手指引卡时，浮层承载原版 `@thegw/liquidglass-vue` WebGL2 液态玻璃材质（自动适配明暗主题并在 `prefers-reduced-transparency` 下安全降级），同时保留既有焦点栈与无障碍行为：焦点进入弹层，左栏选择分区，标题区可从子页返回，关闭后回到原先的工作位置。编辑未保存的设置时，离开操作需要经过已有的变更确认逻辑。文件选择与导出位置由系统对话框负责。检查键盘导航、取消、确认及设置关闭后播放头和工程选择是否保留。
