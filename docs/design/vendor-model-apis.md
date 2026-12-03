# 厂商模型列表接口规范

> 文档状态：Active<br>
> 面向读者：开发者、维护者<br>
> 最后核验：2026-12-03<br>
> 事实源：[解析器、传输、合并与测试夹具](../../packages/core/src/model/discovery/)、[模型服务](../../packages/core/src/api/services/model-service.ts)、[操作参数](../../packages/core/src/api/operations.ts)、[供应商与协议预设](../../packages/core/src/llm/catalog.ts)、[桌面模型设置](../../desktop/src/renderer/src/components/settings/model/)

在「设置 › API Key」中添加 API 模型时，Cutroom 先测试连接，再读取供应商列表。选择模型时可以查看上下文与输出上限、工具、识图与思考能力、资料来源及生命周期标记，最后确认参数并保存。厂商缺少的字段由[随包模型目录](model-metadata.md)补充。已保存模型的行内编辑器通过 `model.resolveProfile` 预览参数，通过 `model.saveEntry` 保存；重新选择同一连接上的模型时，管理对话框直接读取列表。

## 两个 operation

| operation               | 作用                                                                                                                                                                                                                  |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `model.discoverModels`  | 分页读取厂商列表并与目录合并。使用目录推荐时返回 `source: 'catalog'`。传 `refresh: true` 可跳过已完成请求的缓存。                                                                                                     |
| `model.probeConnection` | 检查连接，成功返回 `{ ok: true, latencyMs, modelCount?, method }`，失败返回 `{ ok: false, code, message, fix?, status? }`。`method: 'list'` 表示读取了列表，`'auth_check'` 表示查询了密钥接口或用空模型请求检查认证。 |

两者读取同一份连接草稿，支持 `provider`、`protocol`、`apiBase`、`apiKey`、`extraHeaders`、百炼的 `workspaceId`，也可用 `entryId` 或 `connectionId` 指定已保存的连接。支持列表发现的协议为 `openai`、`anthropic` 和 `google-genai`。Codex 订阅使用 `model.syncCodexModels`，CLI 桥接使用 `model.refreshCliBridges`。测试和读取列表都不保存模型条目。

**草稿凭据。** 表单填写的 Key 优先。草稿 Key 缺省、为空或以 `***` 开头时，仅在已保存条目的供应商、协议和规范化后的 API 地址都匹配时复用其 Key。`apiKey: null` 明确表示本次不带 Key。提供 `entryId` 时按条目查找，否则按 `connectionId` 取首个匹配条目。同一连接批量保存的模型共享连接 ID。缺省的额外请求头也只从匹配的条目读取，显式传入的请求头覆盖这组旧值。

## 通用规则

| 规则       | 内容                                                                                                                                                                                                     |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 分页       | 最多 100 页。游标重复或需要第 101 页时报 `PAGING_FAILED`。在达到条数上限之前，后续页请求失败会使整次发现失败，错误消息注明页码。                                                                         |
| 条数       | 厂商列表最多返回 2000 个模型。分页收集到超过 2000 个原始条目时提前停止，结果标记 `truncated: true`。`totalCount` 是已读取记录经过解析、过滤和去重后、最终截取前的数量，可能小于厂商完整列表的条数。      |
| 超时与限流 | 单次 HTTP 请求限时 30 秒，含读取响应体。收到 429 时按 `Retry-After`（秒数或 HTTP 日期，缺省 1 秒）退避一次。等待时间超过 10 秒则直接返回限流错误。                                                       |
| 缓存       | 内存保存成功的列表结果 15 分钟，最多 32 项。缓存键包含解析器、供应商、协议、地址、Workspace ID、Key 与额外请求头值的哈希。相同连接的并发查询共享进行中的请求。列表给出修正地址时，也按修正地址缓存结果。 |
| 疑似密钥   | 丢弃含已知 Key 或请求头值（去空白后至少 8 字符）、匹配常见令牌格式或含 32 位及以上大小写字母数字混合段的模型 ID。返回 `droppedSecretLikeIds` 计数。                                                      |
| 去重排序   | 厂商列表保留同一 ID 的首条有效记录，再按 ID 排序。目录推荐也按 ID 排序，并排除已退役模型。                                                                                                               |

### 传输与凭据

- 发现服务默认用进程的 `fetch` 请求配置的 HTTP(S) 地址，支持本机和内网服务（Ollama、LM Studio、自建 vLLM 与网关）。
- 最多跟随 3 次同源重定向，也允许同一主机在默认端口上从 HTTP 升级到 HTTPS。跨主机重定向报 `WRONG_BASE`。
- 响应体边读边计数，上限 16 MiB。HTTP 传输层从厂商错误响应提取消息，遮盖已知凭据和常见令牌后最多保留 300 个字符。Gemini 解析器通过 `x-goog-api-key` 请求头发送 Key。

## 解析器的选择

`resolveParser({ provider, protocol, apiBase, workspaceId? })` 依次应用以下规则，首个命中项决定请求路径。

1. 火山方舟、方舟 Coding Plan、BytePlus（供应商名称或 `*.volces.com`、`*.bytepluses.com` 主机）只用目录。
2. `google-genai` 协议或 `generativelanguage.googleapis.com` 主机使用 Gemini 原生列表。
3. `anthropic` 协议按主机选路。Anthropic 官方主机读原生列表。DeepSeek、Kimi、硅基流动、智谱、MiniMax 和百炼的已知兼容主机在同一主机读 OpenAI 风格列表。其他兼容主机读 Anthropic 列表。
4. 百炼 `dashscope` 使用 OpenAI 协议并填写 Workspace ID 时，读百炼 Workspace 模型目录。
5. DeepSeek、Kimi、xAI、Mistral、OpenRouter、Groq、硅基流动按已知主机或供应商名选择。Together 按 `api.together.xyz` 或 `api.together.ai` 主机选择。
6. Ollama、LM Studio 按供应商名或回环地址的端口（分别为 11434、1234）识别，vLLM 按供应商名识别。
7. 其余连接使用通用 OpenAI 兼容解析器。

**列表缺失时。** 404、405、410 或返回网页等情况可归入 `WRONG_BASE`。第三方 Anthropic 兼容解析器在这类列表错误时可返回目录推荐。通用 OpenAI 兼容、DeepSeek、Kimi、xAI、Mistral、Groq、Together、硅基流动和 vLLM 解析器按供应商预设地址决定是否回退。OpenRouter、Gemini 原生、Anthropic 官方以及百炼 Workspace 目录直接返回错误。本机解析器的行为见下文。

通用 OpenAI 兼容和 vLLM 解析器在地址无版本后缀且返回 404 时，还会尝试 `{base}/v1/models`。重试成功后，列表发现返回模型和 `fix.apiBase`；连接测试返回 `WRONG_BASE` 和同一修正地址，供调用方先修正连接。

## 合并与来源

厂商接口提供的字段优先，缺失值从 `lookupModelFacts` 的快照、覆盖层、家族规则和兜底规则中补充。`fieldSources` 标记各字段的来源（`vendor_api`、`catalog`、`family_rule`、`fallback`）。每个模型的 `source` 在厂商给出任一 token 上限、工具／识图／思考能力或思考选项时为 `vendor_api`，否则沿用目录来源。因此，从厂商取得的列表中也可能有仅靠目录补充资料的模型。

- **能力。** 工具、识图和思考可为支持、不支持或未知。解析器会读取显式布尔值，也会按各厂商的模态或能力列表映射。例如，Ollama 提供 `capabilities` 数组时，缺少 `tools` 表示不支持工具；整个数组缺失时，允许目录补充。
- **思考。** 厂商的强度档位优先。能否关闭思考先看厂商，再看目录。两者都未说明且有强度档位时，按「不能关闭」处理。
- **价格。** OpenRouter 提供的美元价格换算为每百万 token 的美元数。其他解析器从目录补充价格。
- **本机上下文。** Ollama 取模型参数中的 `num_ctx`，LM Studio 原生接口取已加载实例的上下文。合并时，这两家均跳过目录里的上下文和输入上限。
- **vLLM 别名。** 返回服务端的模型 ID，优先用 `root`（权重名）查目录。

## 连接测试与错误码

| code                  | 含义                                                                                 | `fix`                                        |
| --------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------- |
| `AUTH`                | 401/403，或 400 且消息指向凭据或权限问题。需要 Key 的供应商未填写 Key 时也返回此码。 | 已知 Key 前缀与供应商不符时可给出 `provider` |
| `REGION_KEY_MISMATCH` | 一个区域的认证失败，另一区域的探测成功                                               | `apiBase` 为另一区域地址                     |
| `WRONG_BASE`          | 404/405/410、返回网页、非法重定向、地址缺失或无效等                                  | 能确定时给出 `apiBase`                       |
| `NETWORK`             | DNS、TLS、连接、超时错误，或 408/502/503/504                                         | —                                            |
| `RATE_LIMITED`        | 429 且等待时间超限，或退避后仍被限流                                                 | —                                            |
| `NOT_COMPATIBLE`      | 列表响应不能解析为预期的 JSON、缺少模型数组、响应过大或不支持该发现方式              | —                                            |
| `UNKNOWN`             | 其余错误。探测遇到分页错误时也归入此类。                                             | —                                            |

列表接口另有 `PAGING_FAILED`、`CREDENTIAL_REQUIRED`、`MISSING_API_BASE` 三个码。

- **列表探测。** 一般只读列表第一页。Ollama 只取 `/api/tags`，百炼 Workspace 探测只请求一条，OpenRouter 通过 `GET {base}/key` 检查凭据。使用 Anthropic 兼容地址时，DeepSeek、Kimi 和硅基流动先试同一主机上的列表，智谱、MiniMax 和百炼则直接探测对话接口。
- **对话接口探测。** 火山方舟、BytePlus 和部分 Anthropic 兼容连接通过空模型请求检查认证。请求体含 `model: ''`、`messages: []`、`max_tokens: 1`。OpenAI 协议发往 `{base}/chat/completions`，Anthropic 协议发往 `{base}/v1/messages`（地址已有版本后缀时仅追加 `/messages`）。探测接受非 HTML 的 2xx、未归类为认证错误的 JSON 400/422，以及消息提及 model 或 endpoint 的 JSON 404。先校验请求体的网关可能被判为通过，`auth_check` 的成功结果只说明请求符合这些条件。
- **分区 Key。** 解析器遇到 `AUTH` 后，仅对预设的区域主机对用同一 Key 再探测一次。主机对为 Kimi（`api.moonshot.cn` / `api.moonshot.ai`）、智谱（`open.bigmodel.cn` / `api.z.ai`）、MiniMax（`api.minimaxi.com` 或 `api.minimax.cn` / `api.minimax.io`）。另一侧成功才报 `REGION_KEY_MISMATCH` 并给出地址。
- **Anthropic 地址的版本后缀。** Anthropic 原生列表解析器可直接读取以 `/v1` 结尾的地址，成功时附上去掉后缀的 `fix.apiBase`。官方主机的连接探测会先用修正地址读列表，成功后返回 `WRONG_BASE` 提示修正。其他兼容主机按其解析器的探测规则处理。

## 各厂商接口

以下「核对」日期保留当时的外部资料记录。**文档**指官方文档或 SDK 类型，**录制**指 model-center 曾使用有效 Key 录下的响应，**实测**指记录日期的真实请求，其中无效 Key 仅能核对错误响应。2026-11-28 核验的是工作区实现与本地测试。仓库中的 [14 份模型列表夹具](../../packages/core/src/model/discovery/fixtures/model-lists/)按文档或录制样例构造，其 `source` 字段说明了样例来源。

### Anthropic

- `GET {base}/v1/models?limit=1000`，请求头 `x-api-key`、`anthropic-version: 2023-06-01`。
- 分页：`has_more` 为真时用 `last_id` 作为下一页的 `after_id`；`has_more` 为真却没有 `last_id` 报 `NOT_COMPATIBLE`。
- 字段包括 `display_name`、`created_at`、`max_input_tokens`（上下文与输入上限）、`max_tokens`（输出上限），以及 `capabilities` 中的 `image_input`、`pdf_input`、`thinking` 和 `effort`。思考强度从 `low` 到 `max` 的已支持档位中选取。有档位且 `thinking.types.disabled.supported` 为假时，标记为不能关闭；没有档位且支持 `enabled` 时标记为 `budget`。生命周期读取 `lifecycle`、`deprecated_at`、`retires_at`。
- `capabilities` 可为 `null`。工具调用能力由目录补充。
- 核对：2026-10-19 文档（API 参考、`@anthropic-ai/sdk` 的 `ModelInfo`）；无效 Key 返回 401 `invalid x-api-key`，2026-10-19 实测。

### Google Gemini

- 原生 `GET https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000`，请求头 `x-goog-api-key`。
- 分页：`nextPageToken` → `pageToken`。
- 字段包括 `name`（去掉 `models/` 前缀）、`displayName`、`inputTokenLimit`（在 Cutroom 同时记作上下文和输入上限）、`outputTokenLimit` 和 `thinking`。类型优先按 `supportedGenerationMethods` 中的生成、嵌入方法识别，再参考模型 ID 及预测或双向生成方法。
- Google 官方主机的模型发现固定读取原生列表。对话仍遵循所选协议，`openai` 预设走 `/v1beta/openai`，`google-genai` 预设走 `/v1beta` 原生接口。历史实测中，无效 Key 的 400（`API key not valid`）归为 `AUTH`。
- 核对：2026-10-18 文档；无效 Key 的 400 响应 2026-10-19 实测。

### DeepSeek

- 默认请求 `GET https://api.deepseek.com/models`，Bearer。若将 OpenAI 地址配置为 `https://api.deepseek.com/v1`，解析器会请求 `/v1/models`。
- 字段：`context_window`（输入加输出）、`max_output_tokens`、`input_modalities`（含 `image` 为识图）、`output_modalities`、`effort.supported_levels` / `default_level`。
- Anthropic 兼容地址 `https://api.deepseek.com/anthropic` 用同一个 Key 在主机根路径取列表。
- 核对：2026-10-19 文档（list-models 示例：1,048,576 / 393,216）；无效 Key 的 401 2026-10-19 实测（错误信息会带 Key 的末四位）。

### Kimi（月之暗面）

- `GET {base}/models`：`https://api.moonshot.cn/v1`、`https://api.moonshot.ai/v1`、Coding 套餐 `https://api.kimi.com/coding/v1`，Bearer。解析器读取单页，历史样例未给出输出上限和价格。
- 字段：文档列出 `context_length`、`supports_image_in`、`supports_video_in`、`supports_reasoning`；实际还返回 `display_name`、`supports_dynamic_tools`（工具调用）、`supports_thinking_type`（`only` 表示不能关闭思考）、`think_efforts { support, valid_efforts, default_effort }`。`support` 不为真或档位为空时整组不用。
- `-highspeed` 变体按独立 ID 处理。夹具中的 `kimi-k2.7-code-highspeed` 明确报告工具调用为 `false`。Anthropic 兼容地址以 `/anthropic` 结尾时，在同一主机的 `/v1` 取列表。
- 核对：2026-09-19 录制；`.cn` 无效 Key 的 401 `Invalid Authentication` 2026-10-19 实测。

### xAI

- `GET https://api.x.ai/v1/models`，Bearer。
- Cutroom 读取 `context_length`、`capabilities.reasoning_effort[]` 与 `capabilities.default_reasoning_effort`。解析器忽略 `aliases` 和 `prices`（历史文档单位为美分 / 1 亿 token），也不调用 `/v1/language-models`。
- 核对：2026-10-18 文档。

### Mistral

- `GET https://api.mistral.ai/v1/models`，Bearer。
- 字段：`max_context_length`、`capabilities.{completion_chat, function_calling, vision, reasoning, ocr, classification, moderation, audio…}`、`deprecation`（日期）与 `deprecation_replacement_model`、`default_model_temperature`（有数值即接受温度）、`archived`。
- 跳过 `archived: true` 的记录。若供应商为别名（如 `*-latest`）返回独立的列表条目，则保留其 ID。
- 核对：2026-10-18 文档（OpenAPI `BaseModelCard`）。

### OpenRouter

- 默认请求 `GET https://openrouter.ai/api/v1/models`，省略 `offset` 和 `limit`。如响应含 `links.next`，仅跟随同源地址。Cutroom 的 OpenRouter 供应商预设要求填写 Key，连接测试另查密钥接口。
- 字段：`top_provider.context_length`（缺失时用 `context_length`）、`top_provider.max_completion_tokens`、`architecture.input_modalities/output_modalities`、`supported_parameters`（`tools`、`reasoning`、`temperature`；空数组不作判断）、`reasoning.{mandatory, supported_efforts, default_effort}`、`pricing`（美元 / token 的字符串，`-1` 表示浮动价，忽略）、`expiration_date`。
- 连接测试：`GET /api/v1/key`，无效 Key 返回 401。
- 核对：2026-10-19 文档（models 与 get-current-key）；不带 Key 的完整列表 2026-10-19 实测。

### Groq

- `GET https://api.groq.com/openai/v1/models`，Bearer。字段 `context_window`、`active`，部分模型有 `max_completion_tokens`。
- 坑：停用的模型（`active: false`）仍在列表中，跳过。
- 核对：2026-10-18 文档。

### Together

- `GET https://api.together.xyz/v1/models`，Bearer，响应是**裸数组**。
- 字段：`type`（chat、language、code 为对话，另有 image、embedding、rerank、moderation、audio、transcribe、video）、`display_name`、`organization`、`context_length`。`pricing` 没有说明单位与币种，不读。
- 核对：2026-10-18 文档。

### 硅基流动（SiliconFlow）

- 预设请求为 `GET {origin}/v1/models?type=text&sub_type=chat`，Bearer。地址已有版本后缀时直接使用该地址。过滤结果记作对话模型，夹具返回 `id`、`object`、`created`、`owned_by`。
- Anthropic 兼容地址（`https://api.siliconflow.cn`，无路径）在同一主机的 `/v1` 取列表。
- 核对：2026-10-18 文档。

### 百炼（阿里云）

- OpenAI 协议无 Workspace ID 时读兼容列表。预设请求为 `GET https://dashscope.aliyuncs.com/compatible-mode/v1/models`。
- OpenAI 协议填写 Workspace ID 时读北京区目录 `GET https://{workspace}.cn-beijing.maas.aliyuncs.com/api/v1/models?page_no=N&page_size=20`，Bearer。Workspace ID 必须是合法的 DNS 标签。`success` 必须为真，按 `output.total` 翻页；总数中途变化或提前出现空页报 `PAGING_FAILED`。
- 上限从 `model_info.{context_window, max_input_tokens, max_output_tokens}` 读取。`capabilities[]` 中 TG、Reasoning、VU 映射为对话，TR、ME 为嵌入，IG 为图像，ASR、TTS 为音频，视频生成 VG 记作 `other`。还读取 `features[]` 的 `function-calling` 和 `inference_metadata.request_modality`。样例中的人民币价格跳过。
- 核对：2026-09-19 录制。

### 智谱 GLM、MiniMax、阶跃、小米、LongCat、千帆等

- OpenAI 协议请求 `GET {base}/models`。通用解析器接受 `data[]`、`models[]` 或裸数组。仅返回 ID 时由目录补充能力与上限。若网关同时提供 `context_length`、`context_window`、`max_model_len`、`max_output_tokens` 或 `max_completion_tokens` 等上限字段，则使用这些值。
- 智谱 `/api/paas/v4/models` 文档未列出，可能不可用；预设地址下返回 404 时退到目录推荐。智谱与 MiniMax 的 Anthropic 兼容地址在同一主机的 OpenAI 路径（`/api/paas/v4`、`/v1`）取列表，连接测试走认证检查。
- 核对：2026-10-18 文档。

### 火山方舟、BytePlus

- Cutroom 直接返回目录推荐，列表发现不发 HTTP 请求。用户可手动输入接入点 ID（`ep-…`），连接测试走认证检查。历史资料中的控制面 `ListFoundationModels` 使用 AK/SK 签名，本解析器使用推理连接的凭据。
- 核对：2026-10-18 文档。

### Ollama

- `GET {root}/api/tags` 先取模型名，再对收集到的模型调用 `POST {root}/api/show {"model": "<name>"}`，最多 4 个并发。服务根地址由配置地址去掉末尾的 `/vN`、`/api` 或 `/api/vN` 得到。
- 字段：`parameters` 文本里的 `num_ctx N` 作为上下文；`capabilities` 列出 `completion`、`tools`、`vision`、`thinking`、`embedding` 等，没有列出的就是不支持。
- 缺少 `num_ctx` 时，上下文留空。`model_info` 的 `<arch>.context_length` 表示训练上限。单个 `/api/show` 的 HTTP、网络或格式错误只影响该模型的补充字段，其他模型仍可返回。
- 核对：2026-10-19 文档；服务未运行时报 `NETWORK`（`ECONNREFUSED`），2026-10-19 实测。

### LM Studio

- `GET {root}/api/v1/models` → `models[]`：`key`（对话请求使用的 id）、`type`（llm、embedding、decision）、`display_name`、`loaded_instances[].config.context_length`、`max_context_length`、`capabilities.{vision, trained_for_tool_use, reasoning.allowed_options}`。
- 原生接口读取第一个已加载实例的 `config.context_length`，未加载的模型上下文留空。存在思考配置且 `allowed_options` 不含 `off` 时，标记为不能关闭思考。
- 原生列表接口返回 `WRONG_BASE` 时，列表发现依次尝试 `/api/v0/models` 和 `/v1/models`。连接探测则从原生接口直接回退到 `/v1/models`。
- 核对：2026-10-19 文档。

### vLLM

- `GET {base}/models`，`max_model_len` 为实际服务的上下文，`root` 为权重名（用于查目录）。
- 核对：2026-10-18 文档。

## 尚未用真实 Key 核对

- Gemini 兼容地址列表的 id 是否带 `models/` 前缀（原生接口已去掉，影响不大）；
- 百炼 `compatible-mode/v1/models` 是否返回全部模型；
- 智谱 `/api/paas/v4/models` 是否可用；
- DeepSeek、Kimi、智谱、MiniMax 的 Anthropic 兼容地址是否实现 `/v1/models`（目前改走各自的 OpenAI 风格列表）；
- 认证检查在方舟和第三方 Anthropic 兼容地址上的实际状态码；
- OpenRouter `GET /key` 对有效 Key 的响应。

## 新增厂商

1. 在 `discovery/` 新增解析器（OpenAI 风格的列表用 `openAiStyleParser` 并只写字段读取），把厂商给出的值放进 `VendorModel`，没给的字段留空。
2. 在 `registry.ts` 按主机和名称登记，判断列表缺失时是否退到目录。
3. 在 `fixtures/model-lists/` 加一份按文档构造的夹具（写明来源与核对日期），在 `discovery.test.ts` 加解析与选择用例。
4. 在本文补上该厂商的接口、字段、分页、坑和核对日期。
