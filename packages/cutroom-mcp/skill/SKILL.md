---
name: cutroom-project
description: 通过本机 Cutroom MCP 直接创建、读取、剪辑、制作 3D 与动效并导出工程；本机凭据即授权，不弹确认卡，所有写入可撤销。
---

1. 调用 `cutroom_project(action="status")`。没有绑定或需要切换时，用 `list` 得到 key，再用 `open` 选择工程。新建有命名要求的工程使用 `create`。本机 `127.0.0.1` 回环连接与 `0600` 的 `runtime/mcp-bridge.json` 凭据就是信任边界，`create` 与 `open` 直接执行，不弹授权卡，也不会返回 `consent_denied`；桌面端会自动切到该项目并实时刷新。
2. 调用 `video_tree_read` 或读取 Resources 列出的本工程结构树 URI，核对目标素材、片段 ID、时间范围与修订。先读取已有转写。付费处理直接按工具流程执行，调用前自行确认范围与目的。
3. 对照工具实际提供的输入 schema，用 `video_edit_preview` 检查命令，再用 `video_edit_apply` 执行。局部操作之后重新读树或读取对象实际值。工程变化后重新读取当前 revision。所有写入进入工程撤销历史，桌面端可随时撤销或重做。
4. 3D 场景先 `video_scene3d_read` 核对零件、相机、材质与当前参数，再用 `video_scene3d_edit` 写入并回读。动效走 `video_motion_read` → `video_motion_begin` → `video_motion_object` → `video_motion_inspect` → `video_motion_finish`；放弃当前制作调用 `video_motion_cancel`。外部本机连接无需先做 `video_motion_propose`，完成前仍必须通过 `video_motion_inspect`，修复报告中的 P0/P1 问题后再提交。
5. 收到导出指令时，调用 `video_export`，传入 `action="start"` 与刚核实的 `expectedRevision`。用 `action="status"` 或 `list` 核查所属工程、jobId、revision、status、availability、输出路径与摘要。只有作业已成功且文件可用时才能报告交付。桌面端会实时显示导入、动效和导出进度。
6. 发布前先调用 `platform_list`，确认目标平台 `state=connected` 与 `capabilities.publish`。用通用 `video_export` 导出 MP4 后，把回执中的本地路径传给 `platform_publish`。若返回 `unavailable=true`，说明当前平台 CLI 没有发布命令：把成片路径、标题与话题交给用户，由用户在平台后台手动发布，绝不调用匿名 OSS 或伪造上传回执。
7. 抖音个人账号查询（`douyin_*`）与精剪私有草稿工具不对外部连接开放；`platform_list` 只返回授权状态与能力边界，不返回账号 token。其余制片工具均直接可用；客户端名称与版本会显示在结构树的实时光标中。
