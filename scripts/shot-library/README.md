# Cutroom 创作库中的镜头

创作者在「创作库 › 镜头」按表达目的、手法和载体比较镜头。选中拍法后，引用留在当前对话，发送时才随需求交给 Agent。工程沿用自己的主体。白模、轨迹和预览路径都不应进入素材库。

## 同一条记录如何分发

- [英文制作指南](../../skills/camera-and-transitions/references/shot-library.md) 与[中文目录](../../skills/camera-and-transitions/data/shots.zh-CN.json) 按稳定编号配对。CAM01 至 CAM15 是白模机位，CAM16 至 CAM19 是截图、二维图表与转场。用 `node scripts/motion-library/build-index.mjs` 同步派生目录，传 `--check` 检查一致性。
- [catalog.mjs](catalog.mjs) 解析条目。[paths.mjs](paths.mjs) 接受编号和归一化播放进度，计算相机、注视点、视场角和运动主体位置。[studio.mjs](studio.mjs) 与 [diagram.mjs](diagram.mjs) 使用相同的轨迹。[flat.mjs](flat.mjs) 按帧绘制平面与转场示范。预览可按任意顺序拖动，不依赖上一帧。
- [桌面插件](../../desktop/recipe-plugin.ts) 将描述和轨迹提供给客户端。视频与封面放在 [shot-library](../../desktop/src/renderer/public/shot-library/) 中。镜头库通过应用内协议播放，需支持字节范围请求。视频只留在桌面端。
- 使用根目录的 `npm run build:marketplace-plugins` 编译和校验外部技能。不要手工改写已安装的宿主副本。

## 修改和复验

从仓库根目录执行。需要根和桌面依赖、Playwright Chromium 及含 libx264 的 FFmpeg。已安装 Chrome 时可设置 `SHOT_CHROME=1`。

```sh
node --test scripts/shot-library/paths.test.mjs
node scripts/shot-library/render.mjs --stills CAM02 CAM09 CAM15 CAM16 CAM17 CAM18 CAM19
node scripts/shot-library/render.mjs CAM02 CAM09 CAM15 CAM16 CAM17 CAM18 CAM19
```

默认输出在 dist/shot-library。省略编号可生成整套。先预览样张，再检查成片的视差、遮挡和起落。每段 5 秒，1280 × 720，30 fps，150 帧，无声。确认后只将相应编号的 CAMxx.mp4 和 CAMxx.jpg 放入桌面资源目录。临时的三张分时样张留在构建目录。

```sh
npm --prefix desktop run build
node desktop/tests/electron/editing/shot-library.mjs "/path/to/self-contained-project" "/path/to/results"
```

验收脚本在临时目录复制自包含工程，使用隔离的 HOME 和本地协议接收端。它验证明暗主题、缩略预览、搜索、窄屏、减少动态效果、拖动、单镜头发送、组合发送及下轮清空。还会回读并比较时间线、镜头、字幕和素材。它不调用在线供应商，也不评价模型本身的创作质量。

打包后将 `CUTROOM_VERIFY_MOTION_PORTS=1` 传给 `node desktop/scripts/run-packaged-smoke.cjs --app "/path/to/Cutroom.app"`，检查成包内的 19 组封面与视频、实际播放和拖动。该模式还验证本机已安装的动效资源。只做应用内抽查时可使用 `CUTROOM_VERIFY_MOTION_LIBRARY=1`。
