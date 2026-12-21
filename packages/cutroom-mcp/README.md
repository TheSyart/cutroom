# Cutroom MCP

外部 MCP 客户端通过本机 Cutroom 读取工程、剪辑并导出成片。需要支持该协议的 Cutroom 宿主。stdio 启动器需要 Node.js 22 或更新版本。含动效的工程导出使用桌面帧绘制器。

## 安装与连接

### 方式一：Cutroom 桌面端一键授权安装插件包（推荐）

打开 Cutroom 桌面端，在首次启动的「外部 Agent 插件授权卡」或「设置 › 外部 Agent 插件」中一键授权即可将完整插件包（`cutroom-mcp` 本地桥接 + 10 项 `cutroom-*` 命名空间专业创作技能 + 路由规则）原子装入本机 **Antigravity、Claude Code、Codex、Cursor 或 Claude Desktop**。Cutroom 会自动与官方商店已安装版本去重，升级后自动同步技能摘要，并支持一键零残留卸载。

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
- `--bootstrap`：当本机尚未安装或尚未打开 Cutroom 桌面端时，不崩溃退出，而是正常完成 MCP 握手并进入优雅引导态提示下载/启动；待 Cutroom 打开后免重启当前 Agent 自动热切入当前宿主工具会话（完整桌面端 35 项，包含两项引导工具）。
- 跨平台默认数据目录：macOS 为 `~/Library/Application Support/Cutroom`，Windows 为 `%APPDATA%\Cutroom`，Linux 为 `$XDG_CONFIG_HOME/Cutroom`（或 `~/.config/Cutroom`）；也可通过 `CUTROOM_DATA_DIR` 指定独立配置目录。

### 方式三：从仓库本地打包调试

在仓库根目录打包并安装到自己的工具目录。

```sh
npm pack ./packages/cutroom-mcp
npm install --prefix "$HOME/.local/cutroom" ./cutroom-mcp-0.3.0.tgz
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

1. 连接后先用 `cutroom_project` 查询 `status`。未绑定时用 `list` 和 `open`，或按需要 `create`。在打开、创建或查询时附带 `brief`，让已授权的制作连接获得相关偏好与允许查看的案例。独立审片连接不接收这些偏好。任务结束时可 `release` 释放独占编辑权。
2. 前台已有其他工程时，默认后台执行。只有希望让目标工程进入前台时才传 `focus: true`。工程被占用时，等待原连接释放或按宿主的确认流程接管。
3. 查看 `initialize.instructions`、`tools/list` 和 `cutroom_skill`。完整桌面端提供两项引导工具与 33 项业务工具。实际能力随宿主变化。十个内置制作角色同源编译，已绑定工程还有可见的私有技能。可按 `references/shot-library.md#CAM08` 读取英文指导，按 `data/shots.zh-CN.json#CAM08` 获取中文展示数据。
4. 用 `video_tree_read`、`video_project_read` 和 `video_handoff_read` 核对工程、任务与反馈。用 `video_resource_search` 的 discover 模式搜索创作库。普通编辑先 `video_edit_preview` 再 `video_edit_apply`，随后读回实际结果。使用 `video_edit_history` 撤销或重做。
5. 制作源操作使用 `video_handoff_note` 的 production 字段。长渲染可用 background 模式，查询制作视图的 renderJobs，按相同请求和 jobId 收取试片。使用 `video_export` 的 review 操作预览。交付需满足当前任务的自检、独立审片与授权条件。在支持的宿主上可通过 `cutroom_project` 的 precision_start 委托托管精剪，随后读取 precision_status。以实际回执为准。
6. 确认已有明确发布指令后，再调用 `platform_list` 查看账号与能力。仅在宿主和平台授权允许时使用 `platform_publish`。

本机回环服务使用仅本地用户可读的 `runtime/mcp-bridge.json` 凭据。保持该文件私有。连接器默认对普通请求使用 960 秒超时，长同步渲染和审片另设等待窗口。宿主可能施加更短的上限。不要盲目重发未确认结果的写操作。需要重试时保留原始参数与 `_meta["cutroom/operationId"]`，先检查当前工程绑定、修订和回执。

分发包内附[连接指南](skill/SKILL.md)。制作步骤和工具参数以当前宿主分发的技能及工具定义为准。
