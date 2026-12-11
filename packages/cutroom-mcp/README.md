# Cutroom MCP

外部 MCP 客户端通过本机 Cutroom 读取工程、剪辑并导出成片。需要支持该协议的 Cutroom 宿主。stdio 启动器需要 Node.js 22 或更新版本。含动效的工程导出使用桌面帧绘制器。

## 安装与连接

### 方式一：Cutroom 桌面端一键授权安装插件包（推荐）

打开 Cutroom 桌面端，在首次启动的「外部 Agent 插件授权卡」或「设置 › 外部 Agent 插件」中一键授权即可将完整插件包（`cutroom-mcp` 本地桥接 + 8 项 `cutroom-*` 命名空间专业创作技能 + 路由规则）原子装入本机 **Antigravity、Claude Code、Codex、Cursor 或 Claude Desktop**。Cutroom 会自动与官方商店已安装版本去重，升级后自动同步技能摘要，并支持一键零残留卸载。

### 方式二：商店 / 通用跨平台 `npx` 配置

适用于各 Agent 插件商店以及 Windsurf、OpenClaw 等任意标准 MCP 客户端：

```json
{
  "mcpServers": {
    "cutroom": {
      "command": "npx",
      "args": ["-y", "cutroom-mcp", "--stdio", "--launch", "--bootstrap"]
    }
  }
}
```

- `--launch`：本机已安装 Cutroom 桌面端但尚未启动时自动唤起应用。
- `--bootstrap`：当本机尚未安装或尚未打开 Cutroom 桌面端时，不崩溃退出，而是正常完成 MCP 握手并进入优雅引导态提示下载/启动；待 Cutroom 打开后免重启当前 Agent 自动热切入完整 35 工具会话。
- 跨平台默认数据目录：macOS 为 `~/Library/Application Support/Cutroom`，Windows 为 `%APPDATA%\Cutroom`，Linux 为 `$XDG_CONFIG_HOME/Cutroom`（或 `~/.config/Cutroom`）；也可通过 `CUTROOM_DATA_DIR` 指定独立配置目录。

### 方式三：从仓库本地打包调试

在仓库根目录打包并安装到自己的工具目录。

```sh
npm pack ./packages/cutroom-mcp
npm install --prefix "$HOME/.local/cutroom" ./cutroom-mcp-0.2.1.tgz
cutroom_bin="$HOME/.local/cutroom/node_modules/.bin/cutroom-mcp"
"$cutroom_bin" --version
```

打开支持外部 MCP 的 Cutroom 后，按所用客户端配置 stdio。以下示例由使用者在终端执行。

**Claude Code**

```sh
claude mcp add --scope local cutroom -- "$cutroom_bin" --stdio
claude mcp list
```

**Codex CLI**

```sh
codex mcp add cutroom -- "$cutroom_bin" --stdio
codex mcp get cutroom
```

**Cursor Agent** 使用当前工作区的 `.cursor/mcp.json`。把 `command` 换成上面 `cutroom_bin` 的实际绝对路径，保留已有的其他服务器条目。

```json
{
  "mcpServers": {
    "cutroom": {
      "command": "/absolute/path/to/node_modules/.bin/cutroom-mcp",
      "args": ["--stdio"]
    }
  }
}
```

```sh
cursor-agent mcp enable cutroom
cursor-agent mcp list-tools cutroom
```

**Antigravity CLI**

```sh
agy mcp add --type stdio cutroom -- "$cutroom_bin" --stdio
agy mcp list
```

仅在希望启动器自动打开已安装的 macOS Cutroom 时，为 stdio 代理添加 `--launch`。默认查找当前运行的宿主。

macOS 默认配置目录为 `~/Library/Application Support/Cutroom`。使用独立配置目录时，将客户端命令的 `CUTROOM_DATA_DIR` 指向对应的 Cutroom 配置目录。应用运行期间，支持 Streamable HTTP 的客户端也可读取本机受保护的 `runtime/mcp-bridge.json`，向其中的 `url` 加上 `/mcp`，使用其中的 `token` 通过 HTTP Bearer 连接。进程重启后重新发现 URL、凭据和会话。源码实现和客户端协议使用 MCP 2025-11-25 作为验证版本。[传输规范](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)

## 工程、授权与交付

连接会绑定初始化时的当前工程。使用 `cutroom_project` 的 `list`、`open`、`create` 或 `status` 查看和改变选择（`open` / `create` / `status` 会返回当前工程 `key` 及工程自定义 `.cutroom/skills` 的 `projectSkills` 清单）。

外部 MCP 在 `initialize` 握手时会下发精炼的 `instructions` 总路由，并暴露免绑工程只读工具 **`cutroom_skill`**（`list` / `read`，兼容带或不带 `cutroom-` 前缀的技能名，传入 `reference` 如 `references/styles/industrial-hardware.md#IH1` 可按 `#ID` 切片拉取约 1.5 KB 工艺配方，并动态读取已绑定工程的 `.cutroom/skills`）。

`cutroom-mcp` 本地 stdio 桥接使用 `node:http`（默认 960 秒长任务窗口，规避 300 秒 HTTP headers 超时限制），严禁对超时中的非幂等写工具自动二次重发；若 Cutroom 桌面端中途重启换端口，桥接会自动重连并静默恢复先前绑定的工程 `key`。多比例封面扩图可通过 `video_cover({ action: "expand", background: true })` 后台执行，再轮询 `video_cover({ action: "status", jobId, setId })` 获取各画幅状态与本地文件路径。

信任边界是本机回环 `127.0.0.1` 加上仅当前用户可读（`0600`）的 `runtime/mcp-bridge.json` 凭据。安装并连接 `cutroom-mcp` 后，外部 Agent 直接操作 Cutroom：新建/打开工程、结构修改、剪辑、导入与生成素材、2D/3D 动效、字幕、封面、配音与 `video_export` 都直接执行，不弹阻塞授权卡，空启动的 `create` / `open` 也不会返回 `consent_denied`。所有写入进入工程撤销历史，可随时撤销或重做。

外部 `create` / `open` 若桌面端停在首页或另一个工程，Cutroom 会自动初始化并切入该工程的编辑工作台；结构树、素材导入进度、2D/3D 动效与导出状态实时推送，并显示外部客户端名称与版本光标。

外部客户端可以读取结构树、剪辑、用 `video_scene3d_read` / `video_scene3d_edit` 制作 3D 零件与相机，并通过 `video_motion_read` → `video_motion_begin` → `video_motion_object` → `video_motion_inspect` → `video_motion_finish`（或 `video_motion_cancel`）完成动效场景；本机外部连接无需先提交 `video_motion_propose`。抖音查询（`douyin_*`）与精剪私有草稿工具不对外部连接开放。

需要发布时先调用 `platform_list` 查看平台授权状态和能力边界，再用通用 `video_export` 出片并调用 `platform_publish`。当前抖音官方 CLI 只提供只读查询，工具会如实返回 `unavailable=true`，不会匿名上传或伪造发布回执。

在 Node 宿主中嵌入 Core 时，宿主须自行启动本地 MCP 服务，并保护运行时凭据文件的权限。此分发包提供客户端代理。独立 Node 宿主可完成只读工程操作；普通音视频导出须具备 FFmpeg。

客户端可以通过 Resources 获取选中工程的结构树、已缓存转写和导出记录，或通过 Prompts 获取导演与主题成片指令。调用写入后重新读树或查作业状态。需要重试同一已提交操作时，在同一个 MCP 会话使用相同参数和 `_meta["cutroom/operationId"]`。重新连接后重新检查工程绑定。

分发包内附外部客户端可读的剪辑工作流。可在支持 Skill 的客户端按需手工加载。[Cutroom 本地工程工作流](skill/SKILL.md)
