# 拍摄方式与时间 · C09–C16

每段 JSON 都是一次 `video_motion_object` 的 `object` 值。用当前 `workId`、最新 `expectedSeq` 包在外层。示例采用 640×360、30 fps、120 帧，每次绘制只读取本幕局部秒数。帧号从 0 起，最后一帧为 119。

下列剪辑命令作用于真实轨道。把示例里的源区间替换为核对过的素材时间，用当前工程的 ID。普通编辑逐条发 `video_edit_apply({command})`；精剪草稿发 `video_stage_edit({phase:"fine_cut",generation,commands})` 并取回最新代次。速度变化会改变后续时间安排。

### C09 · Rack focus · 转移焦点

用前景钥匙引出后方的门，先读钥匙齿，再读门把手。两层都有可辨认的细边。

**时序与参数**　机位、主体尺寸不变；0.2–3.6 秒近层模糊半径从 0 升至 8 px，远层从 8 降到 0 px。

**验收**　钥匙齿先清后糊，门把手先糊后清；中段两物同时略软。对照轮廓中心，无横移或放大。

```json
{
  "id": "c09",
  "name": "转移焦点",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 6,
      "label": "前景钥匙"
    },
    {
      "frame": 57,
      "label": "移焦途中"
    },
    {
      "frame": 108,
      "label": "门把手清晰"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"640\" height=\"360\" fill=\"#d8cbb2\"/><rect x=\"0\" y=\"228\" width=\"640\" height=\"132\" fill=\"#627773\" /><g class=\"door\"><rect x=\"391\" y=\"68\" width=\"114\" height=\"161\" fill=\"#4c5f5d\" /><rect x=\"402\" y=\"81\" width=\"91\" height=\"148\" fill=\"#ac795a\" /><rect x=\"411\" y=\"92\" width=\"73\" height=\"47\" fill=\"#d2c19d\" /><rect x=\"411\" y=\"147\" width=\"73\" height=\"62\" fill=\"#91654d\" /><circle cx=\"478\" cy=\"154\" r=\"5\" fill=\"#f5cd77\"/></g><g class=\"key\"><path d=\"M125 213 l-40 32 13 16 32 -25 10 9 12-10 -11-9 13-11Z\" fill=\"#9d5b32\" stroke=\"none\" stroke-width=\"1\"/><circle cx=\"159\" cy=\"190\" r=\"44\" fill=\"#d19d51\"/><circle cx=\"159\" cy=\"190\" r=\"25\" fill=\"#4e6663\"/><circle cx=\"159\" cy=\"190\" r=\"14\" fill=\"#d8caaa\"/></g></svg>",
  "draw": "const focus = cm.segment(cm.localTime, 0.2, 3.4, cm.ease.power2InOut)\nroot.querySelector('.key').style.filter = 'blur(' + (8 * focus) + 'px)'\nroot.querySelector('.door').style.filter = 'blur(' + (8 * (1 - focus)) + 'px)'"
}
```

### C10 · Handheld · 手持机位

候车人站在灯下，视点有轻微呼吸起伏。窗框与站台边线提供抖动尺度。

**时序与参数**　4 秒连续叠两种非整数倍横摆与纵向呼吸，平移峰值各不超过 5 px，滚转不超过 0.75°。场景外扩避免露边。

**验收**　看灯杆顶端有小而不规则的位移，站台线只有轻微角度变化，画心没有一帧跳十几像素。来回拖动时，同一时刻得到同一落点。

```json
{
  "id": "c10",
  "name": "手持机位",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 0,
      "label": "呼吸起点"
    },
    {
      "frame": 54,
      "label": "复合横摆"
    },
    {
      "frame": 114,
      "label": "复核边界"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><g class=\"station\"><rect x=\"-150\" y=\"-160\" width=\"940\" height=\"640\" fill=\"#d7c7a6\" /><path d=\"M-130 165 L50 145 190 155 360 115 520 128 770 91 V240 H-130Z\" fill=\"#7d9190\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"-130\" y=\"200\" width=\"920\" height=\"315\" fill=\"#576c70\" /><rect x=\"-100\" y=\"268\" width=\"900\" height=\"9\" fill=\"#daa361\" /><rect x=\"115\" y=\"155\" width=\"200\" height=\"104\" fill=\"#ded0b1\" /><path d=\"M95 156 L145 119 H295 L329 156Z\" fill=\"#874e3a\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"202\" y=\"190\" width=\"39\" height=\"69\" fill=\"#3f5355\" /><rect x=\"128\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"141\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"264\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"277\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"441\" y=\"87\" width=\"7\" height=\"177\" fill=\"#35484b\" /><path d=\"M414 84 H476 L463 102 H427Z\" fill=\"#34484b\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"421\" y=\"70\" width=\"49\" height=\"15\" fill=\"#f9d693\" /><circle cx=\"350\" cy=\"184\" r=\"13\" fill=\"#3e4645\"/><rect x=\"337\" y=\"197\" width=\"26\" height=\"61\" fill=\"#a65f42\" /></g></svg>",
  "draw": "const time = cm.localTime\nconst x = 3.2 * Math.sin(4.1 * time) + 1.5 * Math.sin(11.7 * time)\nconst y = 3.4 * Math.sin(3.2 * time + 1) + Math.sin(8.6 * time)\nconst angle = 0.75 * Math.sin(2.7 * time)\nroot.querySelector('.station').setAttribute('transform', `translate(${x} ${y}) rotate(${angle} 320 180)`)"
}
```

### C11 · FPV drone shot · 第一视角穿越

沿弯折的水下勘测通道连续穿过方形门架。门框从消失点向四边展开，滚转跟随横向航线。

**时序与参数**　机位沿深度每秒前进 3 m，每个门架相距 3 m。固定投影焦距；相机 X、Y 和滚转由连续的正弦航线确定。

**验收**　对着连续帧看同一扇门从远处扩大、掠过画边，再由下一扇接替。图案中心沿路弯偏移，侧倾连续；图形没有突然从画心重新出现。

```json
{
  "id": "c11",
  "name": "第一视角穿越",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 21,
      "label": "穿过第一道门"
    },
    {
      "frame": 51,
      "label": "穿过第二道门"
    },
    {
      "frame": 81,
      "label": "穿过第三道门"
    }
  ],
  "html": "<canvas width=\"640\" height=\"360\" style=\"display:block;width:100%;height:100%\"></canvas>",
  "draw": "const ctx = root.querySelector('canvas').getContext('2d')\nconst time = cm.localTime, distance = 3 * time\nctx.fillStyle = '#233e42'\nctx.fillRect(0, 0, 640, 360)\nctx.save()\nctx.translate(320, 180)\nctx.rotate(0.09 * Math.sin(2.4 * time))\nfor (let gate = 12; gate >= 0; gate--) {\n  const absoluteZ = 2.1 + gate * 3\n  const depth = absoluteZ - distance\n  if (depth <= 0.22) continue\n  const size = 310 / depth\n  const x = 0.85 * (Math.sin(absoluteZ * 0.44) - Math.sin(distance * 0.44)) * size\n  const y = 0.3 * (Math.cos(absoluteZ * 0.34) - Math.cos(distance * 0.34)) * size\n  ctx.lineWidth = Math.max(1.4, 0.13 * size)\n  ctx.strokeStyle = gate % 3 === 0 ? '#e9ae69' : '#a7c4b6'\n  ctx.strokeRect(x - size * 1.7, y - size, size * 3.4, size * 2)\n  ctx.fillStyle = '#f6ddb2'\n  ctx.fillRect(x - size * 1.55, y + size * 0.62, size * 0.28, size * 0.13)\n}\nctx.restore()"
}
```

### C12 · Dutch angle · 荷兰角斜构图

在站台电灯亮起的瞬间让原本稳定的水平线倾斜，制造方向感失衡。使用同一建筑与垂直灯杆。

**时序与参数**　固定镜头位置；0.2–3.4 秒绕画心顺时针滚转 15°，末尾保持 0.6 秒。绘制足够大的背景。

**验收**　站台边和灯杆一起倾斜 15°，两者仍正交；四角未露出底色，灯杆与建筑的相对位置未变。

```json
{
  "id": "c12",
  "name": "荷兰角斜构图",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 6,
      "label": "水平基线"
    },
    {
      "frame": 54,
      "label": "滚转途中"
    },
    {
      "frame": 102,
      "label": "保持斜构图"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><g class=\"station\"><rect x=\"-150\" y=\"-160\" width=\"940\" height=\"640\" fill=\"#d7c7a6\" /><path d=\"M-130 165 L50 145 190 155 360 115 520 128 770 91 V240 H-130Z\" fill=\"#7d9190\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"-130\" y=\"200\" width=\"920\" height=\"315\" fill=\"#576c70\" /><rect x=\"-100\" y=\"268\" width=\"900\" height=\"9\" fill=\"#daa361\" /><rect x=\"115\" y=\"155\" width=\"200\" height=\"104\" fill=\"#ded0b1\" /><path d=\"M95 156 L145 119 H295 L329 156Z\" fill=\"#874e3a\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"202\" y=\"190\" width=\"39\" height=\"69\" fill=\"#3f5355\" /><rect x=\"128\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"141\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"264\" y=\"178\" width=\"30\" height=\"39\" fill=\"#6a8384\" /><rect x=\"277\" y=\"178\" width=\"4\" height=\"39\" fill=\"#d1c49f\" /><rect x=\"441\" y=\"87\" width=\"7\" height=\"177\" fill=\"#35484b\" /><path d=\"M414 84 H476 L463 102 H427Z\" fill=\"#34484b\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"421\" y=\"70\" width=\"49\" height=\"15\" fill=\"#f9d693\" /></g></svg>",
  "draw": "const angle = 15 * cm.segment(cm.localTime, 0.2, 3.2, cm.ease.power2InOut)\nroot.querySelector('.station').setAttribute('transform', `rotate(${angle} 320 180)`)"
}
```

### C13 · Slow motion · 慢动作

拉长掷球的一秒，读清球的缝线旋转与触地瞬间。实拍优先取有足够独立帧的高帧率素材。

**时序与参数**　演示里时间线每过 1 秒，源钟只过 0.25 秒。1 秒动作展开为 4 秒，在 2 秒到达顶点。

**验收**　逐帧观察球的位置与自转平滑地一起减慢；若原素材 120 fps、输出 30 fps，在 0.25× 时每个输出帧可对应一个不同源帧。

**实拍命令**　已在独立空轨添加源区间 [8,9) 的 1 秒镜头时，发送 `{"type":"updateClip","clipId":"<实拍片段ID>","speed":0.25}`。确认时间线为片头至片头 +4 秒、后续片段没有重叠；有同期声时试听伸长后的音色。

```json
{
  "id": "c13",
  "name": "慢动作",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 0,
      "label": "投出"
    },
    {
      "frame": 60,
      "label": "到达顶点"
    },
    {
      "frame": 119,
      "label": "将触地"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"640\" height=\"360\" fill=\"#e8dfc9\"/><rect x=\"0\" y=\"265\" width=\"640\" height=\"95\" fill=\"#697e77\" /><rect x=\"0\" y=\"265\" width=\"640\" height=\"5\" fill=\"#405a55\" /><rect x=\"28\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"60\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"92\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"124\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"156\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"188\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"220\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"252\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"284\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"316\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"348\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"380\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"412\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"444\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"476\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"508\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"540\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"572\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"604\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"636\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><g class=\"ball\"><circle cx=\"0\" cy=\"0\" r=\"20\" fill=\"#bd663e\"/><path d=\"M-17 -7 Q5 -1 15 12 M-8 18 Q-2 -1 11 -15\" fill=\"none\" stroke=\"#ffe5b9\" stroke-width=\"4\"/></g></svg>",
  "draw": "const source = cm.localTime * 0.25\nconst phase = cm.clamp(source / 1, 0, 1)\nconst x = 62 + 516 * phase\nconst y = 244 - 153 * 4 * phase * (1 - phase)\nconst angle = phase * 450\nroot.querySelector('.ball').setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`)"
}
```

### C14 · Speed ramp · 变速坡道

先快速带球入场，再逐渐慢下，使旋转缝线在后半程可辨。连续运动要按速度积分计算位置。

**时序与参数**　输出 0–1 秒为 2×，1–2 秒线性降到 0.5×，2–4 秒保持 0.5×。累计源时长分别为 2、3.25、4.25 秒。

**验收**　在同样长的输出时间窗测量水平位移，前一秒大于最后一秒；1 秒、2 秒两端均连续，球不瞬移、不倒退。

**实拍命令**　原生 `updateClip.speed` 每段恒定。要用剪辑命令做分段近似，将同一素材的源区间 [0,2)、[2,2.8125)、[2.8125,3.25)、[3.25,4.25) 依次用 `{"type":"addClip","assetId":"<视频ID>","sourceIn":0,"sourceOut":2,"timelineStart":0}` 添加到空轨，段的位置依次是 0、1、1.5、2 秒。每添一段即用其真实 clipId 发 `{"type":"updateClip","clipId":"<该段ID>","speed":2}`，各段实际速度填 2、1.625、0.875、0.5。回读段界与 4 秒终点；需要连续加速度的实拍镜头可使用已按该曲线预渲染的素材。

```json
{
  "id": "c14",
  "name": "变速坡道",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 30,
      "label": "开始降速"
    },
    {
      "frame": 60,
      "label": "达到慢速"
    },
    {
      "frame": 119,
      "label": "慢速出口"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"640\" height=\"360\" fill=\"#e8dfc9\"/><rect x=\"0\" y=\"265\" width=\"640\" height=\"95\" fill=\"#697e77\" /><rect x=\"0\" y=\"265\" width=\"640\" height=\"5\" fill=\"#405a55\" /><rect x=\"28\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"60\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"92\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"124\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"156\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"188\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"220\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"252\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"284\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"316\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"348\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"380\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"412\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"444\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"476\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"508\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"540\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"572\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"604\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"636\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><g class=\"ball\"><circle cx=\"0\" cy=\"0\" r=\"20\" fill=\"#bd663e\"/><path d=\"M-17 -7 Q5 -1 15 12 M-8 18 Q-2 -1 11 -15\" fill=\"none\" stroke=\"#ffe5b9\" stroke-width=\"4\"/></g></svg>",
  "draw": "const time = cm.localTime\nconst insideRamp = cm.clamp(time - 1, 0, 1)\nconst source = 2 * Math.min(time, 1) + 2 * insideRamp - 0.75 * insideRamp * insideRamp + 0.5 * Math.max(time - 2, 0)\nconst phase = cm.clamp(source / 4.25, 0, 1)\nconst x = 62 + 516 * phase\nconst y = 244 - 153 * 4 * phase * (1 - phase)\nconst angle = phase * 450\nroot.querySelector('.ball').setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`)"
}
```

### C15 · Time-lapse · 延时摄影

固定机位看堤岸日照翻过半天。以太阳位置、桅杆影长和天空色温同时交代时间流逝。

**时序与参数**　演示把 6:00–18:00 压进 4 秒；每四个输出帧取一次样，整段 30 个状态。太阳高度按弧线，杆影随太阳换边。

**验收**　逐组查看 4 帧：同组的岸线、太阳和阴影静止，跨组后太阳和影端同时移动。正午前后影端分居杆脚两侧，岸线一直稳定。

**实拍取样**　假设已有同机位按 6 分钟间隔拍摄的 120 张连续照片，以 30 fps 按序编码便得到 4 秒。注册该时序视频后发 `{"type":"addClip","assetId":"<延时素材ID>","sourceIn":0,"sourceOut":4,"timelineStart":0}`。验相邻照片 EXIF 或拍摄日志，分清输入采样间隔与导出帧率。

```json
{
  "id": "c15",
  "name": "延时摄影",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 0,
      "label": "晨光长影"
    },
    {
      "frame": 60,
      "label": "正午短影"
    },
    {
      "frame": 116,
      "label": "暮光反向"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><rect class=\"sky\" width=\"640\" height=\"360\"/><g class=\"sun\"><circle cx=\"0\" cy=\"0\" r=\"22\" fill=\"#fff1bb\"/></g><path d=\"M0 191 L125 162 239 182 398 146 510 170 640 153 V360 H0Z\" fill=\"#7a8c82\" stroke=\"none\" stroke-width=\"1\"/><rect x=\"0\" y=\"205\" width=\"640\" height=\"155\" fill=\"#b49a75\" /><path class=\"shadow\" fill=\"#706e5e\"/><rect x=\"312\" y=\"134\" width=\"15\" height=\"123\" fill=\"#514e41\" /><path d=\"M288 138 L319 107 352 138Z\" fill=\"#975d43\" stroke=\"none\" stroke-width=\"1\"/></svg>",
  "draw": "const sample = Math.min(29, Math.floor(cm.localTime * 30 / 4 + 1e-7))\nconst day = sample / 29, altitude = Math.sin(Math.PI * day)\nconst sky = root.querySelector('.sky')\nsky.style.fill = `rgb(${227 - 38 * altitude}, ${164 + 48 * altitude}, ${121 + 95 * altitude})`\nconst x = 58 + 524 * day, y = 176 - 132 * altitude\nroot.querySelector('.sun').setAttribute('transform', `translate(${x} ${y})`)\nconst endX = 320 + 200 * Math.cos(Math.PI * day)\nroot.querySelector('.shadow').setAttribute('d', `M312 254 L${endX} 276 L${endX + 9} 276 L327 254Z`)"
}
```

### C16 · Freeze frame · 定格

在球抵达弧顶时同时冻结位置与自转，让观众辨清缝线；恢复后沿原轨迹继续。

**时序与参数**　源钟先走 1.6 秒，在输出帧 [48,90) 定格 42 帧，再从冻结位置继续。建议在场景 designBrief.holds 登记这一有意停留。

**验收**　第 54 帧和第 84 帧应像素相同。对照帧 47、48、89、90、91，保持期间球心与缝线均不动，恢复时无位置跳跃。

**实拍命令**　在空轨按顺序添加实拍视频 [0,1.6)、取自源秒 1.6 的已注册静帧图片、实拍视频 [1.6,2.6)，放在时间线 0、1.6、3 秒。静帧命令为 `{"type":"addClip","assetId":"<帧图ID>","duration":1.4,"timelineStart":1.6}`。核对前一帧和恢复点，确认环境声的连续素材已有安排；检查画面冻结期间无误播的对白。

```json
{
  "id": "c16",
  "name": "定格",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 48,
      "label": "冻结弧顶"
    },
    {
      "frame": 89,
      "label": "最后保持帧"
    },
    {
      "frame": 90,
      "label": "恢复播放"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"640\" height=\"360\" fill=\"#e8dfc9\"/><rect x=\"0\" y=\"265\" width=\"640\" height=\"95\" fill=\"#697e77\" /><rect x=\"0\" y=\"265\" width=\"640\" height=\"5\" fill=\"#405a55\" /><rect x=\"28\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"60\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"92\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"124\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"156\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"188\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"220\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"252\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"284\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"316\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"348\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"380\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"412\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"444\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"476\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"508\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"540\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"572\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"604\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><rect x=\"636\" y=\"279\" width=\"3\" height=\"10\" fill=\"#9d927c\" /><g class=\"ball\"><circle cx=\"0\" cy=\"0\" r=\"20\" fill=\"#bd663e\"/><path d=\"M-17 -7 Q5 -1 15 12 M-8 18 Q-2 -1 11 -15\" fill=\"none\" stroke=\"#ffe5b9\" stroke-width=\"4\"/></g></svg>",
  "draw": "const time = cm.localTime\nconst source = Math.min(time, 1.6) + Math.max(time - 3, 0)\nconst phase = cm.clamp(source / 3.2, 0, 1)\nconst x = 62 + 516 * phase\nconst y = 244 - 153 * 4 * phase * (1 - phase)\nconst angle = phase * 450\nroot.querySelector('.ball').setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`)"
}
```
