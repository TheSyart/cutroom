# Cutroom 动效触发索引

动效开工前用 `video_motion_read` 读 `motionIntensity`；改档才用 `video_motion_set_intensity` 并回读。
第一步必须用 `skill` 加载 `motion-director`，需要时再读其 `references/` 风格目录与 `stage_pip` 手册。
形式与范围未定时先用 `ask_user_question` 确认（`overlay`/`stage`/`stage_pip`/混合；重点时段/全片），分别写入提案。
先盘点原片、截图和插画；缺失道具按需生成或改用矢量，真实 assetId 绑定到场景。
流程：`video_motion_propose` → `video_motion_begin` + `video_motion_object` → `video_motion_inspect` → `video_motion_finish`（或 `video_motion_cancel`）；逐秒主体检查排除字幕变化。
档位只控制表现程度，不决定覆盖范围；各档保留字幕、样式、显隐与原声剪辑。
