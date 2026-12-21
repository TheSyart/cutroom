# Cutroom 实时动效库

376 个编号映射到 337 张主卡。正式组件按需编译自内置 Skill 的 references/draw.md 和 references/draw-crafted/ 分卷。缩略图只绘制当前可见项，详情使用 Canvas 或 Three.js，播放时无需 MP4。下载的 .draw.js 是 Cutroom 绘制函数体，宿主提供 root、t、frame、gsap、cm，root 内含 1920×1080 的 canvas。默认 6 秒，共 180 帧。MF1 小克手绘剪辑小剧场为 900 帧，MF2 鱼眼短信为 60 帧。EV1 模型评分柱 270 帧，EV2 帕累托前沿 360 帧。两款评测仅供 Agent 参考改写，示例数据不可直接进入项目。技能返回的 source 指向实际绘制文件，其中精制条目位于 references/draw-crafted/。MF2 在宽屏中居中保留原画幅。可调整 params.zoom 和 params.speed，建议 0.8–1.2。音轨单独存放，项目使用时须单独导入。跨平台字体可能不同。

## 复用

在仓库根目录用 Node 24 加载 scripts/motion-library/library.mjs 中的 recipe('IH1',{speed:1.05,zoom:0.9}).scene 获取已通过 motionSceneSchema 解析的场景。按 video_resource_read 的 detail 回执读取 reference 和 source，再按需读取 references/draw.md 的 #shared 和 parts 各节即可获得相同源码。canDirectPrepare 为 false 时跳过试演和直接套用，改写后记录 designBrief.referenceIds 和 referenceNote。三维配方通过 cm.webgl 执行。插入工程时仍需适配口播、登记对象并复核组合效果。

## 重建和验收

需要项目与 desktop 依赖、Playwright Chromium、Chrome、ffmpeg、ffprobe、Python 3、Pillow 和 NumPy。发行包已包含预览所用的声音，通常无需重新生成音频。下列命令从仓库根运行。render.mjs 默认只重建 16 个试点，也可提供空格分隔的编号。全量重建前请保留先前的审片记录。

```sh
node --test scripts/motion-library/test.mjs
node scripts/motion-library/render.mjs --all
node scripts/motion-library/live.mjs
python3 scripts/motion-library/verify.py
node scripts/motion-library/check.mjs --all
node scripts/motion-library/gallery-test.mjs
npm --prefix desktop run build
node scripts/motion-library/electron-test.cjs
```

verify.py 全帧解码并在 24 个时间点计算缩略图差异哈希。check.mjs 需要宿主独立上下文实际读片后生成的 dist/motion-library/independent.json。它检查意见、时间点和媒体哈希，未提供身份认证。媒体或源码变更后须重新复核。gallery-test.mjs 在 Chrome 挂载正式 Vue 组件。electron-test.cjs 用隔离目录启动本地构建，断网逐个搜索，自动选择临时保存路径并校验源码，不会调用模型。打包启动另用 npm --prefix desktop run package:verify。

node scripts/motion-library/preview.mjs 在 127.0.0.1:18373/live.html 提供单独的审核页。根路径用于视频对照。运行 node scripts/motion-library/live-test.mjs 检查审核页。

## CR-REUSE v1.1

修改配方后运行 `node scripts/motion-library/build-index.mjs`。这一步同时更新索引和主技能文档里的绘制分卷链接。根构建会检查两者与内置源码是否同步。旧编号保留，排序按家族去重。内外 Agent 使用已有的四个资源工具和动效工作流，参数定义见 [contracts.ts](../../packages/core/src/editing/reuse/contracts.ts)。

- 发现候选用 `video_resource_search` 的 `discover`。检索仅发出当前工程、会话及版本有效的引用。待审结果单列。原文件、音色和旧组件的使用沿用各自权限。
- 试演使用同一 queryId、bindings、工程版本或精剪代次。将 `audition` 的回执传给 `compare`。校验通过只表示试片可以检查，选择依据由实际审片者提供。变速和逐段口播对齐分开使用。内置配方按 3 个有序时间点匹配，横屏 stage 以外返回适配提示。
- `prepare` 返回 begin 参数和 instanceId。动效仍需经过 begin、object、inspect、finish。试片本身不写时间线。
- `archive_status` 可读后台作业。仅携带声明式主体动作的场景可生成脱敏试样。用 `nominate` 显式提名，用 `retry` 重试失败的任务。撤回和恢复按 jobId 操作。合格动效默认自动入个人库。入库前校验同一版本的制作自检、独立复审、媒体读取凭据和评分。

运行时设置来自宿主环境。用 `CUTROOM_REUSE_DISCOVER=0`、`CUTROOM_REUSE_AUDITION=0`、`CUTROOM_REUSE_CAPTURE=0` 分别关闭查询入口、试演或归档。用 `CUTROOM_REUSE_AUTO_TRIAL=0` 停止后台中性样片渲染。默认允许已核验的原生包参与新检索，包括之前已经通过审核的版本。`CUTROOM_REUSE_PUBLISH=0` 可关闭并保留凭据，移除设置或设为 1 即可重新启用。

Freesound 仅选 CC0 音效。宿主须确认当前接入免费且适用，设置 CUTROOM_FREESOUND_ACCESS=free。该声明不代替授权，未配置或变为付费时，检索、试听和原件下载均停用。缺少 CUTROOM_FREESOUND_NETWORK=enabled、CUTROOM_FREESOUND_LICENSE_REF 和有效凭据时保持本地。检索使用 CUTROOM_FREESOUND_TOKEN 或 CUTROOM_FREESOUND_OAUTH，取原件另要求 OAuth 和 CUTROOM_FREESOUND_RETENTION=allowed。在线搜索必须显式 localOnly=false 且本地未命中。此路径不发起付费生成。不得把令牌放进工程、工具参数或测试报告。

本地回归先构建桌面端。默认不启用模型。真实宿主语言测试另行显式运行 `node scripts/motion-library/reuse-e2e.mjs --language`，消耗宿主额度。结果分目录保存到 dist/reuse-qa/。

```sh
node scripts/motion-library/build-index.mjs --check
node scripts/motion-library/benchmark.mjs
npm run build
node scripts/motion-library/reuse-e2e.mjs
```

### 原生包与真实宿主验收

- `node scripts/motion-library/internal.mjs` 使用构建后的 3D 运行时、真实 Electron 绘制器和内置工程工具，验证 16 次普通提交与撤销、4 次精剪同步。仅测精剪可加 `--precision`。这些用例不调用模型。
- `CR_MODEL=<本机可用模型> node_modules/.bin/vite-node scripts/motion-library/verify-language.ts` 让 Codex 在普通与精剪工程独立选择只读工具。使用 `CR_MODEL=<本机可用模型> node scripts/motion-library/internal.mjs --compare` 测试带试片画面的自主选择和提交。两者消耗额度，使用隔离工程和临时上下文，不能当作桌面聊天 UI 测试。
- `node scripts/motion-library/blind.mjs` 与 `python3 scripts/motion-library/blind-frames.py` 生成首选样片的匿名对照。复审只读 lines.json 和图片。单独保留 keys.json，复审后再解盲。修改配方后须重新渲染、解码和独立审核发生变化的媒体。
- 使用空的 `dist/reuse-qa/objects-v2` 作为 CUTROOM_REUSE_QA_DIR，运行 `node desktop/tests/reuse.e2e.mjs --corpus`。查看各编号 MP4 后，为每个编号提供 CR_SAMPLE、CR_SELF（包含 scores 与 observations 的 JSON）和 CR_MODEL，运行 `node_modules/.bin/vite-node scripts/motion-library/verify-native.ts`。每次请求一次真实宿主独立复核。仅将首个编号 0 输出的隔离状态目录作为后续 CR_STATE。脚本将源项目改名以验证断源。
- 指定同一 CR_STATE，执行 `node scripts/motion-library/reuse-e2e.mjs --rebound` 验证个人包重放。验收使用隔离库。双审合格但未开放发布时状态为 verified，低分为 needs_revision。已通过的版本仍会在读取时验证签名。请勿将状态目录、签名密钥和候选文件打入发布包。

复查脱敏记录可运行 `node scripts/motion-library/verify-evidence.mjs <证据目录>`。它只比对记录中的分数、摘要、版本、回执、盲审和试点结果，不替代真实媒体读取、商业授权核验和完整制作成本对照。

复用上面的隔离 CR_STATE，运行 `node_modules/.bin/vite-node scripts/motion-library/verify-withdrawal.ts` 在账本快照逐项验证撤回、旧场景回读及恢复。运行 `node scripts/motion-library/reuse-e2e.mjs --language --rebound` 会消耗一次真实 Codex 任务额度，验证外部自主换图与本地音效查找，禁用线上音效、生成和导出。

第四轮验收使用 `node scripts/motion-library/internal.mjs --captions`。它写入三条真实字幕，先故意遮挡，再将动效上移并逐帧校验试片。仅在指定先前隔离的 CR_STATE 和可用 CR_MODEL 后运行 `node scripts/motion-library/internal.mjs --archive`，会消耗一次 Codex 任务额度。它复制已签名账本和源工程，仅向模型提供归档相关的读写操作。结果通过 `node scripts/motion-library/verify-evidence.mjs <证据目录> --closeout` 复查。

## 本机移植版与安装验收

101 项移植版沿用同一批编号。仓库只固定可信的清单和封面哈希（`packages/core/src/editing/reuse/port-lock.json`）。本机文件位于 `~/.cutroom/motion-ports/<清单 SHA-256>/`，含原始代码、适配代码、字体、媒体等。这个目录需要独立备份。打包不会带走这些文件。

主进程按清单读取时长、动作点和音频信息。带本机包的编号由同一个版本驱动预览、源码 ZIP、资源检索和工程合成。Agent 用 `video_resource_read` 的 `detail` 核对 `port.digest`。没有本机包时仍可使用内置演示。已写入工程的移植版依赖指定哈希，不能用同名演示替代。预览音轨和工程音频单独处理。

### 更新前后

从仓库根目录执行。打包后会核对实际 ASAR 内的主进程、预加载桥、图库和版本哈希。安装前运行本机包校验与新包测试。保留旧 App，更新后对 /Applications 中的副本重复验收。一次新的构建可能包含未提交修改，仅凭提交号无法证明内容一致。

```sh
node scripts/motion-library/ports/verify-installed.mjs
npm run build
npm --prefix desktop run package:verify
CUTROOM_VERIFY_MOTION_PORTS=1 node desktop/scripts/run-packaged-smoke.cjs --app /Applications/Cutroom.app
```

全量模式从安装包内打开动效库，按编号检查封面、原时长、音轨加载、三个不同播放位置和画面变化。结果位于 `desktop/dist/packaged-smoke/motion-all.json` 与同名 JPG。普通本机测试只抽查三项移植版和两项 MotionFace。无素材的构建机可运行 `node --test scripts/motion-library/ports/ports.test.mjs` 测试内置版本回退。

### 隔离工程回归

```sh
node scripts/motion-library/electron-test.cjs --ports
node scripts/motion-library/internal.mjs --port-matrix
for n in 0 1 2 3 4 5; do PORT_BATCH=$n node desktop/tests/reuse.e2e.mjs || exit 1; done
python3 scripts/motion-library/ports/verify-app.py
node desktop/tests/motion-installed.e2e.mjs
```

最后一条使用已安装的 App 与临时配置目录。工程验收每项只导出六帧，用于确认版本、渲染和导出路径。全长还原度、音乐匹配和逐片艺术复审另行判断。

## 离线源码预检

在装有本地移植包的机器上，从仓库根目录运行。需要 Node 24、项目与 desktop 依赖和 Chrome。命令只读取本机资源，报告写入 dist。

```sh
mkdir -p dist/gallery-review
node scripts/motion-library/build-index.mjs --check
node scripts/motion-library/ports/verify-installed.mjs --inventory dist/gallery-review/verified.json
node scripts/motion-library/verify-direct.mjs dist/gallery-review/verified.json dist/gallery-review/direct.json
```

第一份报告按唯一编号记录版本、分组、帧数、音轨哈希和渲染入口。第二份记录每款的首帧、末帧及反向定位到约 35% 位置的绘制调用结果。移植包在独立来源的沙箱页面内加载，请求仅从已校验的清单读取。报告的 ms 包含加载和三次绘制，不能当作播放帧率。此项预检无法验证像素正确性、正式 App 交互、音画同步或导出。
