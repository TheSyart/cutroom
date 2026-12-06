# 主题与设计令牌

> 文档状态：Active<br>
> 面向读者：设计者、开发者<br>
> 最后核验：2026-12-06<br>
> 事实源：[主题目录](../../desktop/src/renderer/src/theme/)、[编辑组件](../../desktop/src/renderer/src/components/editing/)

基础中性灰阶、AI 活体光效原语、间距、字号和动效时长定义在 `primitives.css`。浅色和深色语义在 `semantic.light.css` 与 `semantic.dark.css` 严格成对维护（键集合一致，由 `tokens.test.ts` 校验），共享组件令牌在 `components.css`。成片结构树卡片在 `editorialTree.css` 统一遵循黑白灰中性底色加局部细点缀。调整任何主题令牌时须先经浏览器原型核验明暗双主题对比度，再更新正式代码。
