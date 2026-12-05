# 剪辑与转场 · C17–C24

每段 JSON 都是一次 `video_motion_object` 的 `object` 值。用当前 `workId`、最新 `expectedSeq` 包在外层。示例采用 640×360、30 fps、120 帧，每次绘制只读取本幕局部秒数。帧号从 0 起，最后一帧为 119。

下列演示均为无声的局部对象。C23、C24 的彩条用于校对两条编辑线，成片要从独立音轨听到实际的提前或延后。命令中的 A、B 代表已核实的素材。`video_project_read` 读取素材种类、时长、真实 ID 和音画轨，`video_inspect_frames` 核对源秒。时间区间写作左闭右开。

普通编辑使用 `video_edit_apply({command})`，每次添加后回读新片段的 ID。精剪草稿使用 `video_stage_edit({phase:"fine_cut",generation,commands})`，每批使用最新代次，进度保持在同一草稿。以下 A/B 轨示例从空的 4 秒区间开始；落到现有影片应把各 `timelineStart` 加上该区间起点。

C23、C24 共用的实剪准备：在视频轨依次以 `addClip` 放视频 A 的源 [4,6) 于时间线 0，视频 B 的源 [8,10) 于 2。若视频有内嵌声，按两个实际 `clipId` 各发一次 `{"type":"updateClip","clipId":"<实际画面片段ID>","muted":true}`。另准备与视频源钟同起点、同速的音频素材 A 声和 B 声（或核实同步偏移后换算源区间）。音轨只接受音频类素材。按需用 `{"type":"addTrack","kind":"audio","name":"同期声"}` 建轨并读取轨道 ID。下文 JS 数组生成两条真实 `addClip` 命令，`aAudioId`、`bAudioId`、`audioTrackId` 取自当前工程。

### C17 · Jump cut · 跳切

固定机位拍钟表修理桌；略去反复调针的时间，把同一只钟的多个阶段压在一起。

**时序与参数**　每 24 个输出帧跳过一次源片中的 5 秒。小段内部秒针连续走，各段开头出现角度跃迁。

**验收**　比较帧 23→24 和 47→48，钟壳、桌沿与画面背景对齐，只有指针跳越。相邻普通帧只有很小的转角。

**实剪**　在空轨依次放同机位源片的 [0,0.8)、[5.8,6.6)、[11.6,12.4)、[17.4,18.2)、[23.2,24) 秒，时间线起点分别为 0、0.8、1.6、2.4、3.2。命令形如 `{"type":"addClip","assetId":"<同一视频ID>","sourceIn":5.8,"sourceOut":6.6,"timelineStart":0.8}`。按实际动作重取区间，播放剪口检查手部位相与语气。

```json
{
  "id": "c17",
  "name": "跳切",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 24,
      "label": "第一处跳时"
    },
    {
      "frame": 48,
      "label": "第二处跳时"
    },
    {
      "frame": 72,
      "label": "第三处跳时"
    },
    {
      "frame": 96,
      "label": "第四处跳时"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#aa7b5e\" /><rect x=\"-400\" y=\"243\" width=\"1440\" height=\"380\" fill=\"#6d564a\" /><rect x=\"225\" y=\"42\" width=\"190\" height=\"231\" fill=\"#564d41\" /><rect x=\"238\" y=\"57\" width=\"164\" height=\"203\" fill=\"#c1a27c\" /><circle cx=\"320\" cy=\"139\" r=\"67\" fill=\"#544d43\"/><circle cx=\"320\" cy=\"139\" r=\"61\" fill=\"#eddfbe\"/><circle cx=\"320.0\" cy=\"87.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"372.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"320.0\" cy=\"191.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"268.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><g class=\"hand\"><path d=\"M320 139 V93\" fill=\"none\" stroke=\"#ad6345\" stroke-width=\"5\"/></g><path d=\"M320 139 l-21 13\" fill=\"none\" stroke=\"#5b5449\" stroke-width=\"6\"/><circle cx=\"320\" cy=\"139\" r=\"5\" fill=\"#534d42\"/></svg>",
  "draw": "const time = cm.localTime\nconst group = Math.min(4, Math.floor(time * 30 / 24 + 1e-7))\nconst source = time + group * 5\nroot.querySelector('.hand').setAttribute('transform', `rotate(${6 * source} 320 139)`)"
}
```

### C18 · Match cut · 匹配剪辑

把唱片中央的圆标切成山口的月亮。两件物体有相同轮廓、亮色和屏幕落点，所在空间在剪口完全更换。

**时序与参数**　帧 60 硬切。圆心在 (290,174)，半径 37 px；月亮从这一位置继续缓缓升高。

**验收**　逐帧对齐帧 59 和 60，圆外景物全部换了，圆心和直径保持；随后月亮上行。剪口无半透明混合帧。

**实剪**　从两条源素材找到相同轮廓的帧。例：A 源秒 6 附近为圆标，B 源秒 12 为月亮；空轨添加 A [4,6) 于 0，B [12,14) 于 2。第二条命令为 `{"type":"addClip","assetId":"<月亮镜头ID>","sourceIn":12,"sourceOut":14,"timelineStart":2}`；比较输出帧 59/60。若需调整落点，对真实 B 段用 `updateClip.transform` 调整并复看。

```json
{
  "id": "c18",
  "name": "匹配剪辑",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 59,
      "label": "圆标末帧"
    },
    {
      "frame": 60,
      "label": "月面首帧"
    },
    {
      "frame": 114,
      "label": "月升"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><g class=\"player\"><rect width=\"640\" height=\"360\" fill=\"#af835f\"/><rect x=\"114\" y=\"46\" width=\"412\" height=\"265\" fill=\"#5a564c\" rx=\"18\"/><rect x=\"130\" y=\"62\" width=\"380\" height=\"233\" fill=\"#d0b48b\" rx=\"12\"/><circle cx=\"290\" cy=\"174\" r=\"84\" fill=\"#374c4e\"/><circle cx=\"290\" cy=\"174\" r=\"77\" fill=\"#4b6261\"/><circle cx=\"290\" cy=\"174\" r=\"71\" fill=\"#394f50\"/><circle cx=\"290\" cy=\"174\" r=\"37\" fill=\"#f1c174\"/><g class=\"groove\"><circle cx=\"301\" cy=\"154\" r=\"5\" fill=\"#786046\"/></g><path d=\"M462 101 L446 232 355 209\" fill=\"none\" stroke=\"#796d59\" stroke-width=\"9\"/><circle cx=\"462\" cy=\"101\" r=\"15\" fill=\"#685e51\"/></g><g class=\"landscape\"><rect width=\"640\" height=\"360\" fill=\"#465d66\"/><path d=\"M0 253 L120 150 211 225 355 172 530 242 640 180 V360 H0Z\" fill=\"#72908b\" stroke=\"none\" stroke-width=\"1\"/><path d=\"M0 296 Q151 226 295 267 T640 269 V360 H0Z\" fill=\"#344d52\" stroke=\"none\" stroke-width=\"1\"/><g class=\"moon\"><circle cx=\"290\" cy=\"174\" r=\"37\" fill=\"#f1c174\"/></g></g></svg>",
  "draw": "const time = cm.localTime\nconst after = time >= 2\nroot.querySelector('.player').style.display = after ? 'none' : ''\nroot.querySelector('.landscape').style.display = after ? '' : 'none'\nroot.querySelector('.groove').setAttribute('transform', `rotate(${120 * time} 290 174)`)\nroot.querySelector('.moon').setAttribute('transform', `translate(0 ${-19 * Math.max(time - 2, 0)})`)"
}
```

### C19 · Whip pan · 甩镜切换

钟表店向右甩镜，最快时接站台镜头继续同向甩动。用竖直的钟边和站台灯杆观察水平方向拖影。

**时序与参数**　帧 45 起加速，帧 57 换景，帧 69 收住。水平偏移量到 200 px，峰值定向模糊为 14 px。

**验收**　在帧 56→57，A 景物与 B 景物都向左掠过。定向拖影在剪口达到峰值，帧 69 后灯杆轮廓清楚、画边完整。

**实拍接法**　若 A、B 已各自带同向甩动，逐帧找两条片中最模糊且方向相同的帧。例如将 A [4,5.9) 放于 0、B [8,10.1) 放于 1.9，使用 `addClip` 的 `assetId/sourceIn/sourceOut/timelineStart`。实拍没有这段运动时，需先制作带真实双镜头动势的过渡素材再入轨。

```json
{
  "id": "c19",
  "name": "甩镜切换",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 45,
      "label": "开始加速"
    },
    {
      "frame": 57,
      "label": "最模糊处切换"
    },
    {
      "frame": 69,
      "label": "收住"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><defs><filter id=\"c19-sweep\" x=\"-60%\" y=\"-20%\" width=\"220%\" height=\"140%\"><feGaussianBlur class=\"streak\" stdDeviation=\"0 0\"/></filter></defs><g class=\"shot-a\" filter=\"url(#c19-sweep)\"><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#aa7b5e\" /><rect x=\"-400\" y=\"243\" width=\"1440\" height=\"380\" fill=\"#6d564a\" /><rect x=\"225\" y=\"42\" width=\"190\" height=\"231\" fill=\"#564d41\" /><rect x=\"238\" y=\"57\" width=\"164\" height=\"203\" fill=\"#c1a27c\" /><circle cx=\"320\" cy=\"139\" r=\"67\" fill=\"#544d43\"/><circle cx=\"320\" cy=\"139\" r=\"61\" fill=\"#eddfbe\"/><circle cx=\"320.0\" cy=\"87.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"372.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"320.0\" cy=\"191.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"268.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><g class=\"hand\"><path d=\"M320 139 V93\" fill=\"none\" stroke=\"#ad6345\" stroke-width=\"5\"/></g><path d=\"M320 139 l-21 13\" fill=\"none\" stroke=\"#5b5449\" stroke-width=\"6\"/><circle cx=\"320\" cy=\"139\" r=\"5\" fill=\"#534d42\"/></g><g class=\"shot-b\" filter=\"url(#c19-sweep)\"><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#d7c7a6\" /><rect x=\"-440\" y=\"-160\" width=\"1520\" height=\"640\" fill=\"#d7c7a6\" /><path d=\"M-440 174 L-130 165 50 145 190 155 360 115 520 128 770 91 1080 138 V250 H-440Z\" fill=\"#7d9190\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"-440\" y=\"200\" width=\"1520\" height=\"315\" fill=\"#576c70\" /><rect x=\"-440\" y=\"268\" width=\"1520\" height=\"9\" fill=\"#daa361\" /><rect x=\"115\" y=\"155\" width=\"200\" height=\"104\" fill=\"#ded0b1\" /><path d=\"M95 156 L145 119 H295 L329 156Z\" fill=\"#874e3a\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"202\" y=\"190\" width=\"39\" height=\"69\" fill=\"#3f5355\" /><rect x=\"128\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"141\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"264\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"277\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"441\" y=\"87\" width=\"7\" height=\"177\" fill=\"#35484b\" /><path d=\"M414 84 H476 L463 102 H427Z\" fill=\"#34484b\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"421\" y=\"70\" width=\"49\" height=\"15\" fill=\"#f9d693\" /><g class=\"train\"><rect x=\"-252\" y=\"192\" width=\"271\" height=\"49\" fill=\"#b56243\" rx=\"7\"/><rect x=\"-238\" y=\"201\" width=\"216\" height=\"18\" fill=\"#ded7b7\" /><rect x=\"-220\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-192\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-164\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-136\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-108\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-80\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-52\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /></g><rect x=\"-400\" y=\"322\" width=\"1440\" height=\"300\" fill=\"#465d61\" /></g></svg>",
  "draw": "const time = cm.localTime\nconst a = root.querySelector('.shot-a')\nconst b = root.querySelector('.shot-b')\nroot.querySelector('.hand').setAttribute('transform', `rotate(${53 * time} 320 139)`)\nroot.querySelector('.train').setAttribute('transform', `translate(${130 * time + 165} 0)`)\nconst before = time < 1.9\nconst rise = cm.clamp((time - 1.5) / 0.4, 0, 1)\nconst fall = 1 - cm.clamp((time - 1.9) / 0.4, 0, 1)\na.style.display = before ? '' : 'none'\nb.style.display = before ? 'none' : ''\nconst shift = before ? -200 * rise * rise : 200 * fall * fall\nconst active = before ? a : b\nactive.setAttribute('transform', `translate(${shift} 0)`)\nroot.querySelector('.streak').setAttribute('stdDeviation', (14 * (before ? rise : fall)) + ' 0')"
}
```

### C20 · Cross dissolve · 交叉溶解

由旧钟缓缓溶至站台，用两处空间短暂共存表达时间推移。让两景各保留运动，避免仅显黑底。

**时序与参数**　A 始终不透明置底，B 从帧 36 到 84 线性增加不透明度。帧 60 两景各贡献 50%。

**验收**　在帧 60 同时读得到钟面、屋顶和站台线，过渡中途没有黑帧，也没有一道横向分界。

**真实素材**　两帧静图可通过 `video_motion_begin.assets` 绑定后换入示例的 A/B 层。连续实拍需要两路活动画面，`cm.asset` 返回绑定静帧；使用已把 1.6 秒溶解烘焙进画面的实拍片段，再用 `{"type":"addClip","assetId":"<溶解素材ID>","sourceIn":0,"sourceOut":4,"timelineStart":0}` 入轨。`updateClip.fadeIn/fadeOut` 调节音频。

**生成连续实拍过渡**　对已有授权、相同分辨率的本地 A/B 视频，可用 FFmpeg 先输出 4 秒画面素材。此命令只写画面层，成片声轨由工程现有音轨承担。示例 A 从源秒 4、B 从源秒 6 读取；用真实镜头位置替换。

```sh
ffmpeg -n -ss 4 -t 2.8 -i "A.mp4" -ss 6 -t 2.8 -i "B.mp4" \
  -filter_complex '[0:v]setpts=PTS-STARTPTS,setsar=1,format=yuv420p,fps=30[a];[1:v]setpts=PTS-STARTPTS,setsar=1,format=yuv420p,fps=30[b];[a][b]xfade=transition=fade:duration=1.6:offset=1.2[out]' \
  -map "[out]" -an -frames:v 120 -c:v libx264 -pix_fmt yuv420p "C20-dissolve.mp4"
```

```json
{
  "id": "c20",
  "name": "交叉溶解",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 36,
      "label": "开始叠化"
    },
    {
      "frame": 60,
      "label": "两景等权"
    },
    {
      "frame": 84,
      "label": "B 完全显现"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><g class=\"shot-a\" ><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#aa7b5e\" /><rect x=\"-400\" y=\"243\" width=\"1440\" height=\"380\" fill=\"#6d564a\" /><rect x=\"225\" y=\"42\" width=\"190\" height=\"231\" fill=\"#564d41\" /><rect x=\"238\" y=\"57\" width=\"164\" height=\"203\" fill=\"#c1a27c\" /><circle cx=\"320\" cy=\"139\" r=\"67\" fill=\"#544d43\"/><circle cx=\"320\" cy=\"139\" r=\"61\" fill=\"#eddfbe\"/><circle cx=\"320.0\" cy=\"87.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"372.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"320.0\" cy=\"191.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"268.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><g class=\"hand\"><path d=\"M320 139 V93\" fill=\"none\" stroke=\"#ad6345\" stroke-width=\"5\"/></g><path d=\"M320 139 l-21 13\" fill=\"none\" stroke=\"#5b5449\" stroke-width=\"6\"/><circle cx=\"320\" cy=\"139\" r=\"5\" fill=\"#534d42\"/></g><g class=\"shot-b\" ><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#d7c7a6\" /><rect x=\"-150\" y=\"-160\" width=\"940\" height=\"640\" fill=\"#d7c7a6\" /><path d=\"M-130 165 L50 145 190 155 360 115 520 128 770 91 V240 H-130Z\" fill=\"#7d9190\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"-130\" y=\"200\" width=\"920\" height=\"315\" fill=\"#576c70\" /><rect x=\"-100\" y=\"268\" width=\"900\" height=\"9\" fill=\"#daa361\" /><rect x=\"115\" y=\"155\" width=\"200\" height=\"104\" fill=\"#ded0b1\" /><path d=\"M95 156 L145 119 H295 L329 156Z\" fill=\"#874e3a\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"202\" y=\"190\" width=\"39\" height=\"69\" fill=\"#3f5355\" /><rect x=\"128\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"141\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"264\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"277\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"441\" y=\"87\" width=\"7\" height=\"177\" fill=\"#35484b\" /><path d=\"M414 84 H476 L463 102 H427Z\" fill=\"#34484b\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"421\" y=\"70\" width=\"49\" height=\"15\" fill=\"#f9d693\" /><g class=\"train\"><rect x=\"-252\" y=\"192\" width=\"271\" height=\"49\" fill=\"#b56243\" rx=\"7\"/><rect x=\"-238\" y=\"201\" width=\"216\" height=\"18\" fill=\"#ded7b7\" /><rect x=\"-220\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-192\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-164\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-136\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-108\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-80\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-52\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /></g><rect x=\"-400\" y=\"322\" width=\"1440\" height=\"300\" fill=\"#465d61\" /></g></svg>",
  "draw": "const time = cm.localTime\nconst a = root.querySelector('.shot-a')\nconst b = root.querySelector('.shot-b')\nroot.querySelector('.hand').setAttribute('transform', `rotate(${53 * time} 320 139)`)\nroot.querySelector('.train').setAttribute('transform', `translate(${130 * time + 165} 0)`)\nb.style.opacity = String(cm.segment(time, 1.2, 1.6, cm.ease.linear))"
}
```

### C21 · Wipe · 划像

以从左到右的直边把钟表店替换成站台。两景处于同一画幅，边界两侧各有完整清晰的空间。

**时序与参数**　帧 39 至 75，遮罩开口从 0 到 640 px；中点在帧 57，前后加减速。画内主体保持独立运行。

**验收**　帧 57 的画幅左半是站台，右半是钟表店；边界两侧无混色，切到一半时门、钟都没有被拉伸。

**真实素材**　两张绑定静帧可沿用同一遮罩；连续实拍需已有同时含 A/B 运动和划像的过渡素材。注册后用 `{"type":"addClip","assetId":"<实拍划像ID>","sourceIn":0,"sourceOut":4,"timelineStart":0}`，按边界位移审片。

**生成连续实拍过渡**　对已有授权、相同分辨率的本地 A/B 视频，可用 FFmpeg 先输出 4 秒画面素材。此命令只写画面层，成片声轨由工程现有音轨承担。示例 A 从源秒 4、B 从源秒 6 读取；用真实镜头位置替换。实拍示例为匀速横划；本条 SVG 演示使用先慢后快再慢的位移。

```sh
ffmpeg -n -ss 4 -t 2.5 -i "A.mp4" -ss 6 -t 2.7 -i "B.mp4" \
  -filter_complex '[0:v]setpts=PTS-STARTPTS,setsar=1,format=yuv420p,fps=30[a];[1:v]setpts=PTS-STARTPTS,setsar=1,format=yuv420p,fps=30[b];[a][b]xfade=transition=wiperight:duration=1.2:offset=1.3[out]' \
  -map "[out]" -an -frames:v 120 -c:v libx264 -pix_fmt yuv420p "C21-wipe.mp4"
```

```json
{
  "id": "c21",
  "name": "划像",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 39,
      "label": "划像起边"
    },
    {
      "frame": 57,
      "label": "边界过中"
    },
    {
      "frame": 75,
      "label": "边界离开"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><defs><clipPath id=\"c21-wipe\"><rect class=\"opening\" x=\"0\" y=\"0\" width=\"0\" height=\"360\"/></clipPath></defs><g class=\"shot-a\" ><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#aa7b5e\" /><rect x=\"-400\" y=\"243\" width=\"1440\" height=\"380\" fill=\"#6d564a\" /><rect x=\"225\" y=\"42\" width=\"190\" height=\"231\" fill=\"#564d41\" /><rect x=\"238\" y=\"57\" width=\"164\" height=\"203\" fill=\"#c1a27c\" /><circle cx=\"320\" cy=\"139\" r=\"67\" fill=\"#544d43\"/><circle cx=\"320\" cy=\"139\" r=\"61\" fill=\"#eddfbe\"/><circle cx=\"320.0\" cy=\"87.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"372.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"320.0\" cy=\"191.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"268.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><g class=\"hand\"><path d=\"M320 139 V93\" fill=\"none\" stroke=\"#ad6345\" stroke-width=\"5\"/></g><path d=\"M320 139 l-21 13\" fill=\"none\" stroke=\"#5b5449\" stroke-width=\"6\"/><circle cx=\"320\" cy=\"139\" r=\"5\" fill=\"#534d42\"/></g><g class=\"shot-b\" clip-path=\"url(#c21-wipe)\"><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#d7c7a6\" /><rect x=\"-150\" y=\"-160\" width=\"940\" height=\"640\" fill=\"#d7c7a6\" /><path d=\"M-130 165 L50 145 190 155 360 115 520 128 770 91 V240 H-130Z\" fill=\"#7d9190\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"-130\" y=\"200\" width=\"920\" height=\"315\" fill=\"#576c70\" /><rect x=\"-100\" y=\"268\" width=\"900\" height=\"9\" fill=\"#daa361\" /><rect x=\"115\" y=\"155\" width=\"200\" height=\"104\" fill=\"#ded0b1\" /><path d=\"M95 156 L145 119 H295 L329 156Z\" fill=\"#874e3a\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"202\" y=\"190\" width=\"39\" height=\"69\" fill=\"#3f5355\" /><rect x=\"128\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"141\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"264\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"277\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"441\" y=\"87\" width=\"7\" height=\"177\" fill=\"#35484b\" /><path d=\"M414 84 H476 L463 102 H427Z\" fill=\"#34484b\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"421\" y=\"70\" width=\"49\" height=\"15\" fill=\"#f9d693\" /><g class=\"train\"><rect x=\"-252\" y=\"192\" width=\"271\" height=\"49\" fill=\"#b56243\" rx=\"7\"/><rect x=\"-238\" y=\"201\" width=\"216\" height=\"18\" fill=\"#ded7b7\" /><rect x=\"-220\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-192\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-164\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-136\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-108\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-80\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-52\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /></g><rect x=\"-400\" y=\"322\" width=\"1440\" height=\"300\" fill=\"#465d61\" /></g></svg>",
  "draw": "const time = cm.localTime\nconst a = root.querySelector('.shot-a')\nconst b = root.querySelector('.shot-b')\nroot.querySelector('.hand').setAttribute('transform', `rotate(${53 * time} 320 139)`)\nroot.querySelector('.train').setAttribute('transform', `translate(${130 * time + 165} 0)`)\nconst reveal = cm.segment(time, 1.3, 1.2, cm.ease.power2InOut)\nroot.querySelector('.opening').setAttribute('width', String(reveal * 640))"
}
```

### C22 · Smash cut · 反差硬切

从小钟的安静滴答切到工场落锤特写。画面大小、质地、运动幅度及声音在同一拍改变。

**时序与参数**　帧 59 仍是静室，帧 60 完整切到暖色冲击构图；落锤之后震动衰减。

**验收**　帧 59→60 只发生一次整画面替换，无叠影。真实两段回放时，锤击瞬态与新画首帧同拍，随后回落，响度留有峰值余量。

**实剪**　A [4,6) 于 0，B [8,10) 于 2，选 B 源秒 8 的画面和同期声都有锤击的素材；用 `{"type":"addClip","assetId":"<落锤实拍ID>","sourceIn":8,"sourceOut":10,"timelineStart":2}` 紧接 A。检查输出 1.9–2.2 秒的音轨和画面，不靠全屏白闪制造冲击。

```json
{
  "id": "c22",
  "name": "反差硬切",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 59,
      "label": "静室末帧"
    },
    {
      "frame": 60,
      "label": "落锤重拍"
    },
    {
      "frame": 84,
      "label": "余震衰减"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><g class=\"room\"><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#aa7b5e\" /><rect x=\"-400\" y=\"243\" width=\"1440\" height=\"380\" fill=\"#6d564a\" /><rect x=\"225\" y=\"42\" width=\"190\" height=\"231\" fill=\"#564d41\" /><rect x=\"238\" y=\"57\" width=\"164\" height=\"203\" fill=\"#c1a27c\" /><circle cx=\"320\" cy=\"139\" r=\"67\" fill=\"#544d43\"/><circle cx=\"320\" cy=\"139\" r=\"61\" fill=\"#eddfbe\"/><circle cx=\"320.0\" cy=\"87.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"372.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"320.0\" cy=\"191.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"268.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><g class=\"hand\"><path d=\"M320 139 V93\" fill=\"none\" stroke=\"#ad6345\" stroke-width=\"5\"/></g><path d=\"M320 139 l-21 13\" fill=\"none\" stroke=\"#5b5449\" stroke-width=\"6\"/><circle cx=\"320\" cy=\"139\" r=\"5\" fill=\"#534d42\"/></g><g class=\"forge\"><rect width=\"640\" height=\"360\" fill=\"#ba623c\"/><path d=\"M-40 337 L128 77 230 238 349 -22 396 147 572 48 467 255 698 207 585 391Z\" fill=\"#e8b878\" stroke=\"none\" stroke-width=\"1\"/><g class=\"hammer\"><path d=\"M229 76 L289 23 496 165 446 223Z\" fill=\"#31494d\" stroke=\"none\" stroke-width=\"1\"/><path d=\"M329 124 l28 -28 87 224 -29 11Z\" fill=\"#51493f\" stroke=\"none\" stroke-width=\"1\"/></g><path d=\"M115 256 L163 223 M82 212 L144 205 M146 286 L180 245\" fill=\"none\" stroke=\"#73472e\" stroke-width=\"9\"/></g></svg>",
  "draw": "const time = cm.localTime, elapsed = Math.max(0, time - 2)\nroot.querySelector('.room').style.display = time < 2 ? '' : 'none'\nroot.querySelector('.forge').style.display = time < 2 ? 'none' : ''\nroot.querySelector('.hand').setAttribute('transform', `rotate(${18 * time} 320 139)`)\nconst vibration = 21 * Math.exp(-1.6 * elapsed) * Math.cos(18 * elapsed)\nroot.querySelector('.hammer').setAttribute('transform', `translate(0 ${vibration})`)"
}
```

### C23 · J-cut · 声音先入

在观众还看着旧钟时，让站台广播先进入，引出下一空间。选 B 段有可辨声源且画头前有至少 0.5 秒声音余量的素材。

**时序与参数**　画面在帧 60 切 B，原声在帧 45 切 B，提前 15 帧。此例将 A 声在 1.5 秒收束，B 声与随后 B 画保持同步。

**验收**　在输出帧 52 看见 A、听到 B，帧 60 后看见且听到 B。用真实源声的波形/声音事件对齐 B 源秒 8 与时间线 2，试听 1.3–2.2 秒确认广播没有重复、空洞或断字。

**实剪命令**　用本章共用的已静音画面 A/B，将这两段同期声首尾相接放到同一音轨。

```js
;[
  {
    type: 'addClip',
    assetId: aAudioId,
    trackId: audioTrackId,
    sourceIn: 4,
    sourceOut: 5.5,
    timelineStart: 0,
  },
  {
    type: 'addClip',
    assetId: bAudioId,
    trackId: audioTrackId,
    sourceIn: 7.5,
    sourceOut: 10,
    timelineStart: 1.5,
  },
]
```

```json
{
  "id": "c23",
  "name": "声音先入",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 45,
      "label": "先听到 B"
    },
    {
      "frame": 52,
      "label": "A 画搭 B 声"
    },
    {
      "frame": 60,
      "label": "看见 B"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"640\" height=\"360\" fill=\"#394c4b\"/><svg x=\"0\" y=\"0\" width=\"640\" height=\"210\" viewBox=\"0 30 640 210\" preserveAspectRatio=\"xMidYMid slice\"><g class=\"shot-a\"><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#aa7b5e\" /><rect x=\"-400\" y=\"243\" width=\"1440\" height=\"380\" fill=\"#6d564a\" /><rect x=\"225\" y=\"42\" width=\"190\" height=\"231\" fill=\"#564d41\" /><rect x=\"238\" y=\"57\" width=\"164\" height=\"203\" fill=\"#c1a27c\" /><circle cx=\"320\" cy=\"139\" r=\"67\" fill=\"#544d43\"/><circle cx=\"320\" cy=\"139\" r=\"61\" fill=\"#eddfbe\"/><circle cx=\"320.0\" cy=\"87.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"372.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"320.0\" cy=\"191.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"268.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><g class=\"hand\"><path d=\"M320 139 V93\" fill=\"none\" stroke=\"#ad6345\" stroke-width=\"5\"/></g><path d=\"M320 139 l-21 13\" fill=\"none\" stroke=\"#5b5449\" stroke-width=\"6\"/><circle cx=\"320\" cy=\"139\" r=\"5\" fill=\"#534d42\"/></g><g class=\"shot-b\"><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#d7c7a6\" /><rect x=\"-150\" y=\"-160\" width=\"940\" height=\"640\" fill=\"#d7c7a6\" /><path d=\"M-130 165 L50 145 190 155 360 115 520 128 770 91 V240 H-130Z\" fill=\"#7d9190\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"-130\" y=\"200\" width=\"920\" height=\"315\" fill=\"#576c70\" /><rect x=\"-100\" y=\"268\" width=\"900\" height=\"9\" fill=\"#daa361\" /><rect x=\"115\" y=\"155\" width=\"200\" height=\"104\" fill=\"#ded0b1\" /><path d=\"M95 156 L145 119 H295 L329 156Z\" fill=\"#874e3a\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"202\" y=\"190\" width=\"39\" height=\"69\" fill=\"#3f5355\" /><rect x=\"128\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"141\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"264\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"277\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"441\" y=\"87\" width=\"7\" height=\"177\" fill=\"#35484b\" /><path d=\"M414 84 H476 L463 102 H427Z\" fill=\"#34484b\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"421\" y=\"70\" width=\"49\" height=\"15\" fill=\"#f9d693\" /><g class=\"train\"><rect x=\"-252\" y=\"192\" width=\"271\" height=\"49\" fill=\"#b56243\" rx=\"7\"/><rect x=\"-238\" y=\"201\" width=\"216\" height=\"18\" fill=\"#ded7b7\" /><rect x=\"-220\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-192\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-164\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-136\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-108\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-80\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-52\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /></g><rect x=\"-400\" y=\"322\" width=\"1440\" height=\"300\" fill=\"#465d61\" /></g></svg><text x=\"40\" y=\"253\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#f7eaca\">画面</text><rect x=\"150\" y=\"222\" width=\"224\" height=\"43\" fill=\"#9c694f\" /><rect x=\"374\" y=\"222\" width=\"224\" height=\"43\" fill=\"#527875\" /><text x=\"166\" y=\"254\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#fff2d8\">A</text><text x=\"387\" y=\"254\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#f6edda\">B</text><text x=\"40\" y=\"312\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#f7eaca\">原声</text><rect x=\"150\" y=\"281\" width=\"168.0\" height=\"43\" fill=\"#9c694f\" /><rect x=\"318.0\" y=\"281\" width=\"280.0\" height=\"43\" fill=\"#527875\" /><text x=\"166\" y=\"313\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#fff2d8\">A</text><text x=\"331.0\" y=\"313\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#f6edda\">B</text><g class=\"playhead\"><rect x=\"-2\" y=\"217\" width=\"4\" height=\"114\" fill=\"#ffe4a0\" /><path d=\"M-8 210 H8 L0 221Z\" fill=\"#ffe4a0\" stroke=\"none\" stroke-width=\"1\"/></g></svg>",
  "draw": "const time = cm.localTime\nconst a = root.querySelector('.shot-a')\nconst b = root.querySelector('.shot-b')\nroot.querySelector('.hand').setAttribute('transform', `rotate(${53 * time} 320 139)`)\nroot.querySelector('.train').setAttribute('transform', `translate(${130 * time + 165} 0)`)\na.style.display = time < 2 ? '' : 'none'\nb.style.display = time < 2 ? 'none' : ''\nroot.querySelector('.playhead').setAttribute('transform', `translate(${150 + 112 * time} 0)`)"
}
```

### C24 · L-cut · 声音延出

切到站台后保留钟表店主的最后半句，等句尾收住再转到站台声。选 A 画尾后有完整原声余量的素材。

**时序与参数**　画面在帧 60 切到 B，原声在帧 75 才切 B，延后 15 帧。B 声从源秒 8.5 接入，与已播放半秒的 B 画同步。

**验收**　在输出帧 67 看见 B、听到 A，帧 75 后听见 B。试听 1.8–2.7 秒，确认 A 的句尾完整、无 B 声重复；对比 B 源秒 8.5 和输出秒 2.5 的声画事件。

**实剪命令**　用本章共用的已静音画面 A/B，确认 A 原声长于其画面结束点，将两段声音添加到独立音轨。

```js
;[
  {
    type: 'addClip',
    assetId: aAudioId,
    trackId: audioTrackId,
    sourceIn: 4,
    sourceOut: 6.5,
    timelineStart: 0,
  },
  {
    type: 'addClip',
    assetId: bAudioId,
    trackId: audioTrackId,
    sourceIn: 8.5,
    sourceOut: 10,
    timelineStart: 2.5,
  },
]
```

```json
{
  "id": "c24",
  "name": "声音延出",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 60,
      "label": "先看见 B"
    },
    {
      "frame": 67,
      "label": "B 画搭 A 声"
    },
    {
      "frame": 75,
      "label": "听到 B"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"640\" height=\"360\" fill=\"#394c4b\"/><svg x=\"0\" y=\"0\" width=\"640\" height=\"210\" viewBox=\"0 30 640 210\" preserveAspectRatio=\"xMidYMid slice\"><g class=\"shot-a\"><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#aa7b5e\" /><rect x=\"-400\" y=\"243\" width=\"1440\" height=\"380\" fill=\"#6d564a\" /><rect x=\"225\" y=\"42\" width=\"190\" height=\"231\" fill=\"#564d41\" /><rect x=\"238\" y=\"57\" width=\"164\" height=\"203\" fill=\"#c1a27c\" /><circle cx=\"320\" cy=\"139\" r=\"67\" fill=\"#544d43\"/><circle cx=\"320\" cy=\"139\" r=\"61\" fill=\"#eddfbe\"/><circle cx=\"320.0\" cy=\"87.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"372.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"365.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"346.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"320.0\" cy=\"191.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"184.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"165.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"268.0\" cy=\"139.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"275.0\" cy=\"113.0\" r=\"2.6\" fill=\"#6d5c4c\"/><circle cx=\"294.0\" cy=\"94.0\" r=\"2.6\" fill=\"#6d5c4c\"/><g class=\"hand\"><path d=\"M320 139 V93\" fill=\"none\" stroke=\"#ad6345\" stroke-width=\"5\"/></g><path d=\"M320 139 l-21 13\" fill=\"none\" stroke=\"#5b5449\" stroke-width=\"6\"/><circle cx=\"320\" cy=\"139\" r=\"5\" fill=\"#534d42\"/></g><g class=\"shot-b\"><rect x=\"-400\" y=\"-160\" width=\"1440\" height=\"800\" fill=\"#d7c7a6\" /><rect x=\"-150\" y=\"-160\" width=\"940\" height=\"640\" fill=\"#d7c7a6\" /><path d=\"M-130 165 L50 145 190 155 360 115 520 128 770 91 V240 H-130Z\" fill=\"#7d9190\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"-130\" y=\"200\" width=\"920\" height=\"315\" fill=\"#576c70\" /><rect x=\"-100\" y=\"268\" width=\"900\" height=\"9\" fill=\"#daa361\" /><rect x=\"115\" y=\"155\" width=\"200\" height=\"104\" fill=\"#ded0b1\" /><path d=\"M95 156 L145 119 H295 L329 156Z\" fill=\"#874e3a\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"202\" y=\"190\" width=\"39\" height=\"69\" fill=\"#3f5355\" /><rect x=\"128\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"141\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"264\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"277\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"441\" y=\"87\" width=\"7\" height=\"177\" fill=\"#35484b\" /><path d=\"M414 84 H476 L463 102 H427Z\" fill=\"#34484b\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"421\" y=\"70\" width=\"49\" height=\"15\" fill=\"#f9d693\" /><g class=\"train\"><rect x=\"-252\" y=\"192\" width=\"271\" height=\"49\" fill=\"#b56243\" rx=\"7\"/><rect x=\"-238\" y=\"201\" width=\"216\" height=\"18\" fill=\"#ded7b7\" /><rect x=\"-220\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-192\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-164\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-136\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-108\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-80\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /><rect x=\"-52\" y=\"201\" width=\"5\" height=\"18\" fill=\"#8d6c52\" /></g><rect x=\"-400\" y=\"322\" width=\"1440\" height=\"300\" fill=\"#465d61\" /></g></svg><text x=\"40\" y=\"253\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#f7eaca\">画面</text><rect x=\"150\" y=\"222\" width=\"224\" height=\"43\" fill=\"#9c694f\" /><rect x=\"374\" y=\"222\" width=\"224\" height=\"43\" fill=\"#527875\" /><text x=\"166\" y=\"254\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#fff2d8\">A</text><text x=\"387\" y=\"254\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#f6edda\">B</text><text x=\"40\" y=\"312\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#f7eaca\">原声</text><rect x=\"150\" y=\"281\" width=\"280.0\" height=\"43\" fill=\"#9c694f\" /><rect x=\"430.0\" y=\"281\" width=\"168.0\" height=\"43\" fill=\"#527875\" /><text x=\"166\" y=\"313\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#fff2d8\">A</text><text x=\"443.0\" y=\"313\" font-family=\"sans-serif\" font-size=\"30\" font-weight=\"600\" fill=\"#f6edda\">B</text><g class=\"playhead\"><rect x=\"-2\" y=\"217\" width=\"4\" height=\"114\" fill=\"#ffe4a0\" /><path d=\"M-8 210 H8 L0 221Z\" fill=\"#ffe4a0\" stroke=\"none\" stroke-width=\"1\"/></g></svg>",
  "draw": "const time = cm.localTime\nconst a = root.querySelector('.shot-a')\nconst b = root.querySelector('.shot-b')\nroot.querySelector('.hand').setAttribute('transform', `rotate(${53 * time} 320 139)`)\nroot.querySelector('.train').setAttribute('transform', `translate(${130 * time + 165} 0)`)\na.style.display = time < 2 ? '' : 'none'\nb.style.display = time < 2 ? 'none' : ''\nroot.querySelector('.playhead').setAttribute('transform', `translate(${150 + 112 * time} 0)`)"
}
```
