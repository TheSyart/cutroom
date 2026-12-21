/**
 * Core error codes in Chinese (UI-S10, docs/design/writing.md). What the
 * interface shows for a failed Core call:
 *
 * - Core's own message when it is Chinese — most are, and they name the
 *   exact file, server or branch;
 * - otherwise the text of its code below (MCP, Skills and argument checks
 *   still speak English), followed by the first line of a tool's own output
 *   for git and gh;
 * - otherwise a general sentence. A bare code is never shown.
 *
 * The code, Core's message and the IPC error id stay on the error as
 * `detail`, for copying. errors/messages.test.ts reads every code Core can
 * send from its sources and fails when one is missing here.
 */

export interface CoreErrorFacts {
  readonly code?: string
  readonly message?: string
  readonly errorId?: string
}

export const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  // Core (errors.ts) and IPC
  validation_error: '输入不符合要求，请检查后重试。',
  invalid_core_arguments: '这次请求的参数不正确，请刷新后重试。',
  invalid_edit: '这个剪辑操作无效，请检查片段范围和参数。',
  narrative_preview_required: '请先预演当前版本的结构剪辑，再提交确认。',
  narrative_confirmation_required: '这版结构剪辑还需要你确认。',
  narrative_confirmation_pending:
    '结构剪辑正在等待你在桌面端确认，请查看确认卡。',
  narrative_confirmation_unavailable: '暂时无法显示结构确认卡，请稍后重试。',
  narrative_review_declined: '结构剪辑尚未确认，可以修改剪法后再提交。',
  narrative_repair_required: '候选稿中有需要修复的剪口，请修复后重新预演。',
  motion_anchor_lost: '动效绑定的片段已移除，请重新选择片段。',
  motion_renderer_unavailable: '动效预览暂时无法绘制，请重试。',
  scene3d_exists: '这个三维场景已经存在，请选择它进行修改。',
  scene3d_missing: '找不到这个三维场景，请重新选择。',
  scene3d_part_missing: '找不到这个三维零件，请重新读取场景。',
  edit_reference_invalid: '参考片或所选时段不可用，请核对工程内的文件。',
  edit_reference_scope: '这项编辑超出了已确认的参考片借鉴范围。',
  timeline_reference_session_mismatch: '此时间线引用属于其他工程，请重新添加。',
  project_not_initialized: '这个文件夹还没有剪辑工程，请先初始化。',
  project_migration_blocked: '工程数据迁移受阻，已保留原文件。请查看详情。',
  project_invalid: '剪辑工程无效或已损坏，请检查工程文件。',
  invalid_import: '无法导入所选素材，请核对原片、文件类型和读取权限。',
  resource_candidate_missing: '找不到本工程的生成候选，请重新打开候选列表。',
  resource_delete_pending: '资源原件正在清理，请稍后重试。',
  resource_in_use: '工程正在使用这项资源，暂时无法删除。',
  resource_kind_conflict: '这份原件已登记为其他媒体类型。',
  resource_library_version:
    '当前应用无法读取这个版本的资源库，请更新 Cutroom。',
  resource_logo_origin: '请先登记 Logo 原件，再保存透明版或配色版。',
  reviewer_conflict:
    '审片身份、版本或媒体凭据不符，请由已获授权的独立子会话重新检查。',
  review_unauthorized:
    '这个工程尚未授权宿主子会话查看画面和声音，当前仅可预览。',
  intent_too_late: '该片段已制作，不能事后补充停留理由。',
  user_consent_required: '请在宿主中确认对当前版本的决定。',
  delivery_unverified: '当前版本暂不能交付，请核对审核记录与导出文件。',
  resource_review_required: '该素材仍待复核，通过后才能跨工程复用。',
  resource_review_stale: '素材已变化，请重新检查当前版本。',
  resource_not_found: '找不到这项资源，请重新打开资源库。',
  resource_original_invalid: '资源原件无效或为空，请检查文件。',
  resource_original_mismatch: '资源原件与生成记录不一致，请核对文件。',
  resource_original_unavailable: '无法读取资源原件，请检查文件是否仍在原处。',
  resource_preview_unsupported: '资源库暂时无法预览这种媒体格式。',
  resource_reference_unavailable: '无法读取工程中的资源引用，请检查工程文件。',
  resource_unlisted: '这项资源已下架。',
  reconnect_folder_too_large: '所选文件夹太大，请选择更接近原片的子文件夹。',
  invalid_project_path: '项目或默认工作区路径无效，请选择有效的文件夹。',
  invalid_project_name: '项目名称不能为空，且不能超过 200 个字符。',
  stale_revision: '工程或试演版本已变化，请重新检索后再试。',
  missing_dependency: '动效所需的素材或参数不完整，请检查后再试。',
  memory_unavailable: '暂时无法打开本机创作记忆，请检查数据目录并重试。',
  production_job_conflict:
    '渲染请求与当前任务或工程版本不一致，请先核对制作记录。',
  production_job_missing: '找不到这次渲染，请检查工程中的试片和作业状态。',
  production_queue_full: '正在处理的渲染任务已满，请稍后再试或先取消已有任务。',
  retime_conflict: '这次替换会影响受保护的内容，请先调整衔接或时长安排。',
  revision_conflict: '工程已在其他位置更新，请重新加载后再编辑。',
  analysis_unavailable: '媒体分析服务不可用，请重启应用后重试。',
  analysis_cancelled: '媒体分析已取消。',
  analysis_duration_missing: '无法测量这个素材的时长，请检查文件。',
  analysis_range_invalid: '分析范围超出素材时长，请调整后重试。',
  analysis_config_invalid: '转写设置无法读取。',
  source_visual_coverage_required: '还有源视频画面待查看。',
  invalid_source_notes: '素材认知文件不可读取，请检查 source-notes.json。',
  source_note_asset_unavailable: '素材认知引用的原素材不可用。',
  source_notes_limit: '素材认知记录已达到工程存储上限。',
  invalid_workspace_source_selection: '请在项目文件夹内选择可用的原素材。',
  workspace_source_unavailable: '所选原素材已离线或无法解析。',
  workspace_path_escape: '素材或工程记录位于工作区之外。',
  output_receipt_unavailable: '成片已写入，工程未能登记该导出产物。',
  editing_brief_conflict: '剪辑思路已有新版本，请重新核对。',
  editing_brief_invalid: '剪辑思路文件与已确认版本不一致。',
  preview_source_changed: '素材已更新，请重新生成预览。',
  preview_unavailable: '无法生成兼容预览。',
  draft_visual_coverage_required: '请先回看当前试渲染的全部画面。',
  speech_anchor_evidence_required:
    '找不到证明此次重说的词级转写，请核对源素材和干净起点。',
  speech_anchor_missing: '找不到此范围的原声保护锚点，请重新读取本次复检结果。',
  draft_generation_conflict: '草稿已更新，请重新读取后再编辑。',
  draft_generation_required: '请先读取当前精剪草稿，再向这一版草稿写入素材。',
  generation_target_missing:
    '找不到生成素材要挂载的场景或部件，请重新选择位置。',
  secret_store_unavailable: '本机密钥存储不可用，无法保存 API Key。',
  edit_run_fun_asr_required:
    '请先在「设置 › 媒体引擎」配置阿里云百炼或火山引擎转写凭据。',
  edit_run_local_speech_required:
    '本地离线语音套件已下线，请在「设置 › 媒体引擎」配置阿里云或火山云端语音凭据。',
  tts_voice_model_mismatch:
    '所选音色与当前语音合成模型不匹配，请在「全局资源库 › 角色音色」核对或重新绑定音色。',
  voice_clone_invalid_audio:
    '参考干声音频不符合复刻要求（请提供清晰的 3–30 秒单人人声 WAV/MP3）。',
  voice_clone_permission_missing:
    '当前账号尚未开通该云端声音复刻权限，请先在控制台开通对应声音复刻服务。',
  fun_asr_key_missing: '请在设置中重新填写阿里云北京 API Key。',
  fun_asr_failed: '阿里云 Fun-ASR 请求失败，请检查设置后重试。',
  fun_asr_timeout: '阿里云 Fun-ASR 转写超时。',
  fun_asr_account_unavailable:
    '阿里云拒绝了转写请求，请检查账户余额与服务状态。',
  SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT: '订阅额度已用完或套餐暂不支持生图。',
  invalid_generated_image: '生成结果无法读取为图片，请重试。',
  invalid_image_reference: '参考图不可用，请重新选择工程内的图片。',
  subscription_image_auth_required:
    '订阅授权已失效，请在「设置 › 套餐」重新登录。',
  subscription_image_content_policy:
    '订阅服务拒绝了这次生成请求，请调整图片描述。',
  subscription_image_unavailable:
    '没有可用的订阅生图通道，请在「设置 › 套餐」检查连接。',
  image_generation_disabled: '订阅生图已关闭，可在「设置 › 生图」开启。',
  image_generation_unavailable:
    '当前没有已连接的生图订阅，请在「设置 › 套餐」完成登录。',
  image_generation_failed: '订阅生图失败，请查看服务返回的信息后重试。',
  image_generation_metadata_missing: '素材缺少原始生成记录，无法重绘。',
  image_reference_changed: '工程中的参考图已变化，请重新选择。',
  subscription_image_provider_error: '订阅服务暂时无法生成图片，请稍后重试。',
  web_search_key_missing: '请先在「设置 › 网络搜索」中填写 DeepSeek API Key。',
  web_search_test_failed: 'DeepSeek 联网搜索测试失败，请检查密钥与网络。',
  tts_invalid_input: '配音文案不能为空。',
  tts_failed: '语音配音合成失败，请检查语音设置与网络或本地模型状态。',
  tts_cancelled: '语音配音合成已取消。',
  tts_unavailable: '系统配音需要在 macOS 上运行。',
  tts_voice_unavailable: '这台 Mac 没有选中的声音，请更换声音后重试。',
  local_speech_install_busy: '本地语音模型正在安装中，请稍候。',
  local_speech_python_missing:
    '未检测到 Python 3 或 uv，请先安装 Python 3.10+ 或 uv。',
  local_speech_install_failed:
    '本地语音环境或权重下载失败，可尝试切换国内镜像重试。',
  local_speech_cancelled: '本地语音任务已取消。',
  local_speech_not_installed:
    '尚未安装本地开源 Qwen3 语音套件，请先在「媒体与语音」中点击一键安装。',
  local_speech_failed: '本地开源 Qwen3 语音模型运行失败，请查看设置状态。',
  edit_run_asset_missing: '请先重新定位时间线上的离线素材。',
  edit_run_ffmpeg_required: '自主精剪需要本机 FFmpeg 和 ffprobe。',
  edit_run_whisper_required:
    '请先在「媒体分析」配置 whisper-cli 和 Whisper 模型。',
  ffmpeg_missing: '没有找到 ffmpeg，请先安装或在设置中指定路径。',
  whisper_missing:
    '没有找到 whisper-cli，请先安装 whisper.cpp 或在设置中指定路径。',
  model_missing: '没有找到 Whisper 模型，请在设置中选择 ggml 模型文件。',
  transcription_failed: '语音转写失败，请检查音频与本地模型。',
  transcription_unsupported: '这个素材没有可以转写的语音。',
  frames_failed: '关键帧提取失败，请检查 ffmpeg 与素材。',
  frames_unsupported: '只有视频可以提取关键帧。',
  vision_unavailable: '当前模型不支持图片输入，请切换到支持视觉的模型。',
  invalid_asset_path: '素材路径超出了项目目录。',
  asset_required: '请指定素材或片段。',
  asset_not_found: '找不到这个素材。',
  asset_missing: '素材已离线，请重新定位文件。',
  asset_changed: '素材在分析期间改变，请重试。',
  invalid_analysis_path: '分析缓存目录不可用。',
  empty_video_project: '请先添加需要导出的片段。',
  invalid_generated_audio:
    '这段生成的音频无法处理，请检查原始录音、时间戳和停顿范围。',
  invalid_audio: '这个音频素材没有可用的音轨，请检查文件。',
  media_check_failed: '无法检查媒体，请检查素材与 FFmpeg 后重试。',
  master_peak_exceeded: '编码后的真峰值超过工程上限，请检查混音设置后重试。',
  export_cancelled: '导出已取消。',
  draft_export_mismatch: '交付文件与已审成片不一致，请重新审片。',
  export_asset_missing: '请先重新定位时间线上的离线素材。',
  export_invalid_output: '无法确认导出文件的内容和时长，请检查导出目录。',
  export_job_missing: '当前工程没有此导出作业。',
  export_job_conflict: '作业编号已用于其他导出，请重新启动导出。',
  export_service_closed: '导出服务已关闭，请重新打开工程。',
  invalid_project_directory: '工程记录或交付目录无效，请检查工程文件夹。',
  export_failed: '视频导出失败，请检查素材和 FFmpeg。',
  ffprobe_missing: '未找到 ffprobe，请安装包含 ffprobe 的 FFmpeg。',
  invalid_export_range: '所选审片区间没有画面，请调整起止时间。',
  creative_repair_required: '审片发现必须修改的问题，请返修后重新检查。',
  creative_review_required:
    '当前版本还需要完整观看，请完成独立审片或记录导演复核。',
  invalid_export_options: '请至少选择视频导出或音频导出。',
  invalid_export_destination: '请选择有效的 MP4 导出位置。',
  replacement_too_short:
    '替换视频太短，无法覆盖当前和可撤销片段所需的时间范围。',
  parse_error: '无法解析返回的内容。',
  store_corrupt: '数据文件已损坏，已改用备份或空数据。',
  data_file_newer: '这个数据文件来自更新版本的 Cutroom，当前版本只能读取。',
  operation_retired: '这个操作在当前版本中已停用。',
  context_overflow: '对话超出了模型的上下文长度，请压缩或开始新对话。',
  model_configuration_required: '还没有可用模型，请先配置模型。',
  acp_required:
    '当前版本仅支持通过 ACP 本地官方 CLI（Claude Code / Codex / Antigravity / Grok）执行，请先在设置 › ACP 中配置。',
  model_cost_cap_exceeded: '本轮模型费用上限已用尽，请提高上限或开始新一轮。',
  model_provider_auth: '模型认证失败：API Key 无效或没有权限。',
  model_provider_rate_limit: '模型服务触发限流，请稍后重试。',
  model_provider_transient: '模型服务暂时不可用或网络超时，请稍后重试。',
  model_provider_permanent:
    '模型请求失败，请检查模型 ID、API 地址和提供方配置。',
  model_provider_unknown: '模型调用失败，请检查模型配置或稍后重试。',
  cli_bridge_busy: '官方 CLI 桥接会话正在处理上一轮请求，请稍候再试。',
  cli_bridge_edit_run_conflict:
    '当前会话正在执行自主精剪任务，请等待完成或切换至本地模型后再继续。',
  SESSION_REQUIRED: '请先打开一个会话再试。',
  invalid_session: '会话不存在或已被删除。',
  interaction_not_pending: '这个问题已经回答过或已失效。',
  turn_paused: '这一轮已暂停。',
  turn_busy: '已有一轮正在运行，请等它结束。',
  cancelled: '操作已取消。',
  interrupted: '操作被中断。',
  persistence_conflict: '数据已被其他操作修改，请刷新后重试。',
  persistence_corrupt: '会话数据已损坏，无法读取。',
  persistence_io: '无法读写会话数据，请检查磁盘空间与权限。',
  persistence_terminal: '会话数据已停止写入，请重新打开 Cutroom。',
  process_lease_conflict: '另一个 Cutroom 进程正在使用这份数据。',
  process_owner_invalid: '这个后台进程不属于当前会话。',
  command_parse_error: '命令格式不正确。',
  command_invocation_store_corrupt: '命令记录已损坏，已重新开始记录。',
  containment_refused: '操作系统的执行边界拒绝了这个操作。',

  // 定时任务
  scheduler_closed: '定时任务服务已停止。',
  scheduler_queue_capacity: '待执行的定时任务太多，请稍后再试。',
  scheduler_run_cancelled: '这次定时任务已取消。',
  scheduler_run_duplicate: '这个定时任务正在运行。',

  // 目标

  // 子智能体（DelegationError）
  INTEGRATION_CONFLICT: '工作区或 Git 索引已改变，请重新生成整合预览。',
  STALE_REVISION: '任务状态已经变化，请刷新后重试。',
  ACCEPTANCE_REQUIRED: '成果或预览还没有通过当前的验证，请重新验证。',
  REQUIRED_DELEGATION_UNVERIFIED: '目标还有必需的子任务没有通过验证。',
  PERMISSION_DENIED: '当前会话没有执行这个操作的权限。',
  PERMISSION_REVOKED: '上级任务的权限已收窄，请检查任务详情。',
  PLAN_MODE_UNSUPPORTED: '计划模式下子智能体只能做只读审查。',
  OUTCOME_UNKNOWN: '还不能确认子智能体已经停止，请检查保留的成果与原生历史。',
  DELIVERY_UNKNOWN: '消息是否送达还不确定，请先查看原生历史，避免重复发送。',
  AUTH_REQUIRED:
    'Claude Code 还没有登录，请在「设置 › 子智能体 › Claude Code」点「登录 Claude Code」。',
  AUTH_EXPIRED:
    'Claude Code 的登录已失效或过期，请在「设置 › 子智能体 › Claude Code」重新登录。',
  AUTH_STATUS_FAILED:
    '读不到 Claude Code 的登录状态，请在「设置 › 子智能体」重新检测。',
  AUTH_SIGN_OUT_FAILED: 'Claude Code 没有退出登录，请稍后重试。',
  EXECUTOR_MISSING:
    '找不到 Claude Code / Codex 的命令行程序，请先安装，或在「设置 › 子智能体」更正路径。',
  EXECUTOR_DISABLED: '请先在「设置 › 子智能体」里启用它。',
  EXECUTOR_INCOMPATIBLE: '命令行程序的版本不在支持范围内。',
  EXECUTOR_UPGRADING:
    '它正在升级，升级完成前不接新的子任务；可以改用本地子智能体。',
  EXECUTOR_UPGRADE_UNAVAILABLE:
    '这个版本不能在这里一键升级，请在「设置 › 子智能体」重新检测后再试。',
  EXECUTOR_ROLLBACK_UNAVAILABLE:
    '这个版本不能在这里一键退回，请在「设置 › 子智能体」重新检测后再试。',
  EXECUTOR_SELF_CHECK_FAILED:
    '这个版本自检不兼容，请在「设置 › 子智能体」退回上一个正常版本，或点「重新检查」。',
  CONTAINMENT_UNAVAILABLE:
    '操作系统的执行边界不可用，请在「设置 › 子智能体」查看诊断。',
  PROTOCOL_FRAMING: '子智能体返回了无法识别的数据。',
  SESSION_LOG_UNRECOVERABLE: '子智能体的会话记录已损坏，无法恢复。',
  EXTERNAL_OPERATION_FAILED:
    '子智能体的操作没有成功，请刷新任务详情并检查保留的日志。',
  subagent_worktree_unavailable: '无法为子智能体创建隔离 worktree。',
  subagent_not_live: '这个子智能体已经结束，不能再发消息。',
  mutation_blocked_pending:
    '这个对话有等你回复的提问或计划审批，先处理它再试。',
  mutation_blocked_plan: '这个对话处于计划模式，先批准计划或退出计划模式再试。',
  mutation_forbidden: '这项操作不属于当前对话，已拒绝。',
  mutation_conflict: '当前对话的状态不允许这项操作，请稍后再试。',

  // 工作区与文件
  workspace_project_required: '当前会话没有绑定项目。',
  workspace_session_invalid: '当前会话不拥有这个项目工作区。',
  workspace_path_invalid: '路径必须位于当前项目内。',
  workspace_path_missing: '文件或目录不存在。',
  workspace_path_not_directory: '目标路径不是目录。',
  workspace_path_not_file: '目标路径不是文件。',
  workspace_media_unsupported: '这个位置是目录，没有可以显示的内容。',
  workspace_agent_running: '这个工作区有 Agent 正在运行，等它结束后再试。',
  artifact_not_found: '找不到指定的工程制作资料文件，请核对路径。',
  invalid_artifact_path: '制作资料路径必须在当前工程允许的相对路径范围内。',
  invalid_artifact_format:
    '制作资料仅支持 Markdown、JSON、TXT、SRT 或 VTT 格式。',
  invalid_legacy_export_receipt:
    '旧导出回执无法通过白名单或文件字节校验，未自动登记。',
  tts_invalid_param: '语音合成参数不合法或单位不明确，请按规范传参。',
  turn_already_reverted: '这些改动已经撤销过。',
  turn_file_not_recorded: '这份改动记录里没有这个文件。',
  turn_file_unknown: '这个文件不在这份改动记录里。',
  turn_files_unavailable: '没有可查看或撤销的改动记录。',
  turn_snapshot_dropped: '这份改动记录的快照已经清理。',

  // 终端
  terminal_unavailable: '当前环境不能打开终端。',
  terminal_capacity_reached: '这个会话打开的终端已达上限。',
  terminal_exited: '终端进程已退出。',
  terminal_input_too_large: '一次输入的内容太长。',
  terminal_owner_invalid: '终端不存在或不属于当前会话。',

  // Git
  git_unavailable: '当前环境中没有可用的 Git。',
  git_command_failed: 'Git 命令失败',
  git_argument_invalid: 'Git 参数不合法。',
  git_repository_invalid: '这里不是可用的 Git 仓库。',
  git_active_writer: 'Agent 正在修改项目，Git 操作已暂停。',
  git_confirmation_required: '这个操作需要你明确确认。',
  git_env_not_allowed: 'Git 命令不接受这个环境变量。',
  git_network_not_authorized: '这个 Git 操作需要联网，请先允许。',
  git_output_too_large: 'Git 输出超过安全读取上限，请在终端里处理。',
  git_repository_wide_operation:
    '当前项目是仓库的子目录，不能执行整个仓库范围的操作。',
  git_staged_outside_project:
    '仓库中有当前项目之外的暂存改动，请先在终端里处理。',
  git_status_stale: '仓库状态已变化，请刷新后重试。',
  git_status_too_large: 'Git 状态超过安全读取上限。',
  git_status_truncated: 'Git 状态超过安全读取上限，不能操作 Pull Request。',
  git_transient_state: '仓库正处于未完成的 Git 操作中（例如合并或变基）。',
  git_worktree_already_active: '当前会话已经在临时 worktree 中。',
  git_worktree_has_changes: '临时 worktree 还有未处理的改动，不能删除。',
  git_worktree_lease_corrupt:
    'worktree 租约已损坏，已停止自动操作以免误删目录。',
  git_worktree_not_owned: '只能处理 Cutroom 创建的 worktree。',
  git_worktree_path_invalid: '临时 worktree 路径不可用。',
  git_worktree_unavailable: '当前不能管理 worktree。',
  git_gh_unavailable: '当前环境中没有可用的 GitHub CLI（gh）。',
  git_gh_failed: 'GitHub CLI 命令失败',
  git_gh_invalid_response: 'GitHub CLI 返回了无效数据。',
  git_pr_invalid_state: 'Pull Request 当前的状态不允许这个操作。',

  // 统一媒体引擎、生图、音色复刻与 Seed Audio 1.5
  cloud_image_auth_required:
    '请先在「设置 › 媒体引擎」填写对应云厂商的 API Key。',
  cloud_image_download_failed: '下载云端生成的图片失败，请稍后重试。',
  cloud_image_provider_error:
    '云端生图接口返回错误，请检查额度或切换其他引擎。',
  cloud_image_timeout: '云端生图超时，请稍后重试。',
  invalid_voice_input: '请提供有效的本地音频文件或工程片段作为角色音色样本。',
  minimax_asr_failed: 'MiniMax 语音转写失败，请检查密钥与音频格式。',
  minimax_asr_key_missing: '请先在「设置 › 媒体引擎」填写 MiniMax API Key。',
  seed_audio_download_failed: '下载 Seed Audio 1.5 生成的音频失败，请重试。',
  seed_audio_input_missing: '找不到用于 Seed Audio 1.5 的参考媒体文件。',
  seed_audio_input_too_large: '传给 Seed Audio 1.5 的参考媒体超过大小上限。',
  seed_audio_invalid_input:
    'Seed Audio 1.5 任务参数不符合模式约束，请调整后重试。',
  seed_audio_invalid_output: 'Seed Audio 1.5 未返回有效的 WAV 音频数据。',
  seed_audio_untrusted_host: 'Seed Audio 1.5 返回了不受信任的音频下载域名。',
  tts_key_missing:
    '当前主力媒体厂商缺少语音合成凭据，请在「设置 › 媒体引擎」配置。',
  voice_clone_failed: '角色音色复刻失败，请检查参考人声清晰度与厂商权限。',
  volcengine_asr_failed: '火山豆包语音转写失败，请检查豆包语音凭据与资源 ID。',
  volcengine_asr_key_missing:
    '请先在「设置 › 媒体引擎」填写火山豆包语音 ASR 凭据。',
  git_pr_not_mergeable: 'Pull Request 还不能合并，或必要的检查没有通过。',
  git_pr_push_required: '本地分支还没有完整推送，请先推送。',
  git_pr_result_missing: 'GitHub 没有返回刚创建或更新的 Pull Request。',

  // Pull Request 页
  pull_request_argument_invalid: 'Pull Request 参数不合法。',
  pull_request_not_found: '找不到这个 Pull Request。',
  pull_request_forbidden: '当前账户没有读取这个仓库的权限。',
  pull_request_gh_missing:
    '当前环境中没有可用的 GitHub CLI（gh），请在诊断中安装。',
  pull_request_gh_unauthenticated:
    'GitHub CLI 还没有登录，请在终端运行 gh auth login。',
  pull_request_gh_failed: 'GitHub CLI 命令失败',
  pull_request_invalid_response: 'GitHub CLI 返回了无效数据。',
  pull_request_output_too_large: 'GitHub CLI 返回的数据超过安全读取上限。',
  pull_request_rate_limited: 'GitHub 暂时限流，请稍后再试。',

  // 引用与附件
  reference_unknown: '引用已失效，请重新打开消息。',
  reference_session_mismatch: '当前会话不拥有这个引用。',
  reference_source_invalid: '引用来源无效。',
  reference_target_invalid: '引用目标无效。',
  reference_target_changed: '文件位置已改变，请重新打开引用。',
  reference_outside_project: '引用不能指向项目之外。',
  reference_protocol_denied: '不支持这种引用地址。',
  reference_action_denied: '这个引用不允许这个操作。',
  reference_url_invalid: '网站地址无效。',
  reference_url_credentials_denied: '网站地址不能包含账号或密码。',
  reference_attachment_invalid: '附件引用无效。',
  reference_attachment_unknown: '附件不存在或已被移除。',
  reference_image_unavailable: '图片文件不可用。',
  reference_image_unsupported: '这个文件不能预览为图片。',
  reference_image_outside_workspace: '图片不属于当前会话的工作区。',

  // MCP
  mcp_server_not_found: '没有配置这个 MCP 服务器。',
  mcp_config_invalid: 'MCP 服务器配置不正确。',
  mcp_import_invalid: '无法导入这份 MCP 配置。',
  mcp_unavailable: 'MCP 服务器不可用。',
  mcp_connection_failed: '无法连接 MCP 服务器。',
  mcp_transport_timeout: 'MCP 服务器响应超时。',
  mcp_auth_failed: 'MCP 服务器认证失败。',
  mcp_protocol_error: 'MCP 服务器返回了无法处理的数据。',
  mcp_restart_exhausted: 'MCP 服务器多次重启失败，已停止重试。',
  mcp_aborted: 'MCP 请求已取消。',
  mcp_sandbox_refused: '进程沙箱拒绝启动这个 MCP 服务器。',
  mcp_sandbox_consent_required: '进程沙箱不可用，需要你决定是否继续启动。',

  // Skill
  skill_not_found: '找不到这个 Skill。',
  skill_read_only: '这个 Skill 是只读的，可以复制到个人 Skill 后修改。',
  skill_exists: '同名 Skill 已经存在。',
  skill_invalid: 'Skill 文件不正确，请检查 SKILL.md。',
  skill_import_failed: '无法导入这个 Skill。',
  skill_scope_unavailable: '这个位置现在不能存放 Skill。',

  // 插件

  // 备份
  home_backup_invalid: '备份文件不正确或已损坏。',

  // 检查更新（REL-02）
  update_unsupported: '这个版本不检查更新。',
  update_check_disabled: '检查更新已关闭，可在「设置 › 常规 › 更新」打开。',
  update_feed_invalid: '测试更新源只能指向本机，已忽略。',
  update_network_failed: '连接 GitHub 失败，稍后会自动重试。',
  update_blocked_url: '更新地址不在 GitHub 的发布地址范围内，已拒绝。',
  update_bad_response: 'GitHub 返回的版本列表无法识别。',
  update_too_large: '下载的内容比发布时声明的大，已停止并删除。',
  update_not_available: '现在没有可下载的新版本。',
  update_checksum_missing:
    'SHA256SUMS.txt 里没有这个安装包的校验值，已停止下载。',
  update_checksum_mismatch:
    '安装包的 SHA-256 与 SHA256SUMS.txt 不符，已拒绝并删除下载的文件。',
  update_attestation_failed:
    'GitHub 来源证明核验失败，已拒绝并删除下载的文件。',
  update_download_missing: '下载的安装包已不在原来的位置，请重新下载。',

  // 开发环境配置
  catalog_invalid: '内置环境工具目录校验失败，当前版本无法安全配置环境。',
  unsupported_platform: '当前操作系统不在环境配置的支持范围内。',
  unsupported_arch: '当前处理器架构不在环境配置的支持范围内。',
  unsupported_requirement: '项目需要的工具不在可自动安装的范围内。',
  plan_stale: '环境已经变化，请重新检查后再安装。',
  job_active: '已有一项安装正在进行。',
  confirmation_required: '安装前需要你确认。',
  license_not_accepted: '需要先接受许可协议。',
  network_unavailable: '网络不可用，请检查网络连接。',
  proxy_failed: '代理连接失败，请检查代理设置。',
  disk_space_insufficient: '磁盘空间不足。',
  download_failed: '下载失败，请重试。',
  redirect_blocked: '下载地址跳转到了不受信任的位置，已停止。',
  integrity_failed: '下载的文件校验失败，已丢弃。',
  publisher_mismatch: '安装包的发布者与预期不符，已停止安装。',
  elevation_declined: '没有获得安装所需的权限。',
  installer_failed: '安装程序运行失败，请查看安装日志。',
  post_install_probe_failed: '安装完成后没有检测到这个工具。',
}

/** Codes whose message is a tool's own output: its first line follows the text. */
const TOOL_OUTPUT = new Set([
  'git_command_failed',
  'git_gh_failed',
  'pull_request_gh_failed',
])

const CJK = /[一-鿿]/
const GENERAL = '操作没有完成。错误详情可以复制给开发者。'
const INTERNAL = '发生内部错误，请查看日志。'

/** What the interface shows for a failed Core call. */
export function coreErrorText(error: CoreErrorFacts): string {
  const message = error.message?.trim() ?? ''
  if (CJK.test(message)) return message
  const known = error.code ? ERROR_MESSAGES[error.code] : undefined
  if (known) {
    const first = message.split('\n')[0]?.trim()
    return error.code && TOOL_OUTPUT.has(error.code) && first
      ? `${known}：${first}`
      : known
  }
  return error.code ? GENERAL : INTERNAL
}

/** The copyable detail: the code, Core's own message and the IPC error id. */
export function coreErrorDetail(error: CoreErrorFacts): string {
  return [error.code, error.message, error.errorId]
    .filter((part): part is string => Boolean(part))
    .join(' · ')
}
