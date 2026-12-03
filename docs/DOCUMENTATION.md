# 公开文档维护

> 文档状态：Active<br>
> 面向读者：文档作者、维护者<br>
> 最后核验：2026-12-03<br>
> 事实源：[公开文档检查](../scripts/check_public_docs.mjs)、[状态头与设计索引检查](../scripts/lib/design-docs.mjs)、[引用与核验日期检查](../scripts/lib/doc-references.mjs)

从[文档中心](README.md)进入对应页面。操作说明写当前应用的真实入口。设置名称以界面导航为准，跨层路径使用「设置 › API Key」这样的写法。工程与本机配置分开说明，给出迁移前后路径、保存内容与恢复方法。仓库内的链接应指向读者可访问的文件。引用外部接口时注明所依据的厂商资料或测试夹具。

每份用户、架构、开发与设计说明在标题后列出状态、读者、最后核验日期和事实源。新增设计页时，在[文档中心](README.md)和[设计索引](design/README.md)各添加一个直接链接。发布正文模板与版本记录按各自格式维护。

修改正文后，核对实际入口、默认值和操作结果，再填写核验当天的日期。设置路径可查[设置导航](../desktop/src/renderer/src/components/settings/settingsSections.ts)及对应页面，Core 操作名可查[操作注册表](../packages/core/src/api/operations.ts)。历史测试或调研保留原日期，并写清本次核验所用的源码或测试。

在仓库根目录运行 `node scripts/check_public_docs.mjs`，检查链接、状态头、索引、设置路径、Core 操作名和核验日期。需要验证整个桌面端时，运行 `npm --prefix desktop test`。
