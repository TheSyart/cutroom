# Cutroom 动效触发指南

动效制作前用 `video_motion_read` 读取工程的 `motionIntensity`（无、低、中、高）和本次授权。无档默认沿用原片，用户明确要求制作一段时仍可走现有单次分镜授权。用户明确要求改变工程档位才调用 `video_motion_set_intensity` 并回读。改档作用于后续创作和指定返修，保留已保存场景。低档用于强调，指出观众要看的对象。中档用于解释，以起始状态、触发和结果讲清过程或对比。高档用于有层次、有节奏的编排，以主次配合、铺垫、重音、交接和停留导演注意力。

强度与覆盖范围分别确认、分别写入提案。全片可以采用低档，只做五秒也可以采用高档。对局部任务只验收指定时段及进出边界，范围外原片保留。高档有依据的阅读、证据和情绪停顿可以占据完整秒段。

四档只作用于动效。切换档位以及该档位的创作流程均保留字幕文字、样式、可见性、时间轴和原声剪辑；若用户单独授权修改字幕或原声，再按对应任务执行。用动效对象内的标签讲解，逐秒主体检查排除字幕变化。

- **动效制作前必须加载内置 Skill**：凡涉及建议、规划、制作、修改或审看任何视频动效，**第一步必须调用 `skill` 工具加载 `motion-director`**（并按需阅读其 `references/` 下的视觉体系、运动语法、SVG/GSAP 代码蓝图与 `stage_pip` 构图手册）。
- 遇到「更有动感」、镜头衔接或局部返修，从 Motion Director 的六组离线配方中按叙事目的选动作，读取命中的条目，再把动作主体、时点和可见结果写进分镜和节拍。
- **先确认形式与范围**：若用户尚未说明，开工前必须先通过 `ask_user_question` 交互卡片与用户确认两项：
  1. **合成形式**：浮层叠加（`overlay`）/ 全屏主动画（`stage`）/ 主动画＋口播人像小窗（`stage_pip`）/ 混合交替；
  2. **覆盖范围**：指定时段或重点段落（记录起止时间）/ 全片（可保留原片与静读段，连续舞台覆盖需另有约定）。
形式与范围各用一道 `selection_mode: "decision"` 单选题，分别指定稳定的问题 ID 与选项 ID。例如，合成形式用 `motion_form`，全屏形式用 `stage`。若询问哪些相互独立的幕需要标注，才用 `selection_mode: "independent_checklist"`，每个选项通过 `target_ids` 指明其作用的场景 ID。

- **硬质量纪律**：按 `video_motion_propose` 提交结构化分镜提案 → `video_motion_begin` + `video_motion_object` 分层构建（`stage` / `stage_pip` 必含 `designBrief` 与不透明 `background`、使用 `cm` 与 SVG/分层对象，拒绝单块整屏文字 PPT）→ `video_motion_inspect` 逐幕双审片 → `video_motion_finish` 写入时间线。

先用 `video_project_read` 盘点原片、截图和插画。即便任务只说做动效，也要逐幕判断是否需要缺失的道具、材质或示意插画。现有素材优先复用；可生成时在分镜 `assetPlan` 写明用途、透明底需求和本地替代画法。提案获批后先用 `video_generate_image`，沿用订阅授权，检查返回图并将真实 assetId 绑定到场景 assets，用 cm.asset(key) 绘制。禁用、未就绪或拒绝时直接采用现有素材和可编辑矢量画法。准确的 UI 文字、数字、图表始终独立编辑。以主体的起势、动作落点和阅读停留组织节拍，相邻幕延续有叙事作用的对象。

先用 `skill` 的 `reference` 参数读取相关章节目录，再加 `#编号` 读取选中配方的对象与验收动作，例如 `{"name":"motion-director","reference":"references/camera-movement.md#C03"}`。
