# 机位与镜头 · C01–C08

每段 JSON 都是一次 `video_motion_object` 的 `object` 值。用当前 `workId`、最新 `expectedSeq` 包在外层。示例采用 640×360、30 fps、120 帧，每次绘制只读取本幕局部秒数。帧号从 0 起，最后一帧为 119。

示例中的米数和镜头投影距离只定义演示空间。原片能提供的机位、镜头与遮挡关系决定了实拍镜头可否实现相同效果。换成真实素材时，以当前画幅重新计算构图。

### C01 · Pan · 水平摇镜

从码头桩摇向信标，交代两者的水平方位。保留直立的塔柱与至少一座远岸仓库作为参照。

**时序与参数**　机位锁在 (0, 1.75, 0) 米；3.8 秒内偏航从 −0.32 到 +0.32 弧度，重心平滑向右转。

**验收**　塔与远岸同步向画面左侧经过，地平线全程水平。中央特征经过画心时不因深度产生横向视差。

```json
{
  "id": "c01",
  "name": "水平摇镜",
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
      "label": "起幅"
    },
    {
      "frame": 57,
      "label": "半程"
    },
    {
      "frame": 114,
      "label": "落幅"
    }
  ],
  "html": "<canvas width=\"640\" height=\"360\" style=\"display:block;width:100%;height:100%\"></canvas>",
  "draw": "const ctx = root.querySelector('canvas').getContext('2d')\nconst p = cm.segment(cm.localTime, 0, 3.8, cm.ease.power2InOut)\nconst eyeX = 0, eyeY = 1.75, eyeZ = 0\nconst yaw = -0.32 + 0.64 * p, pitch = 0, lens = 500\n// 米制世界坐标转成摄影机坐标，再做透视投影。\nconst project = ([x, y, z]) => {\n  const dx = x - eyeX, dy = y - eyeY, dz = z - eyeZ\n  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw)\n  const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw)\n  const up = dy * Math.cos(pitch) - forward * Math.sin(pitch)\n  const depth = dy * Math.sin(pitch) + forward * Math.cos(pitch)\n  return { x: 320 + lens * side / depth, y: 180 - lens * up / depth, depth }\n}\nctx.fillStyle = '#eae0c7'\nctx.fillRect(0, 0, 640, 360)\nconst horizon = 180 + lens * Math.tan(pitch)\nctx.fillStyle = '#729591'\nctx.fillRect(0, horizon, 640, 500)\nconst faces = []\nconst block = (x, z, base, w, h, d, front, side, roof) => {\n  const low = [[x-w/2,base,z-d/2],[x+w/2,base,z-d/2],[x+w/2,base,z+d/2],[x-w/2,base,z+d/2]]\n  const high = low.map(([u,v,q]) => [u,v+h,q])\n  for (let i = 0; i < 4; i++) {\n    const j = (i + 1) % 4\n    faces.push({ points:[low[i],low[j],high[j],high[i]], color:i % 2 ? side : front })\n  }\n  faces.push({ points:high, color:roof })\n}\n// 远岸仓库，近岸码头和黄铜信标。\nfor (let i = -4; i <= 4; i++) {\n  block(i*6, 37, 0, 4, 3+Math.abs(i%3), 2, '#61757a', '#4f666a', '#9caaa1')\n}\nblock(0, 12, 0, 7, 0.35, 4, '#495c5e', '#394d53', '#b7ad92')\nblock(0, 12, 0.35, 1.2, 2.80, 1.2, '#b1593b', '#864729', '#cf8c63')\nblock(0, 12, 1.65, 1.23, 0.48, 1.23, '#f9ebc8', '#d5c39f', '#f3dfbc')\nblock(0, 12, 3.15, 1.5, 0.68, 1.5, '#ffce73', '#d39a4e', '#f8d894')\nblock(0, 12, 3.83, 1.8, 0.15, 1.8, '#374c50', '#293f43', '#55696b')\nfor (const x of [-6, -3.2, 3.2, 6, 9]) {\n  block(x, 7.1, 0, 0.38, 1.45, 0.38, '#4d5853', '#394b47', '#ccba8c')\n}\nconst visible = faces.map(f => ({ ...f, points:f.points.map(project) }))\n  .filter(f => f.points.every(v => v.depth > 0.2))\nconst meanDepth = f => f.points.reduce((sum,v) => sum + v.depth, 0) / f.points.length\nvisible.sort((a,b) => meanDepth(b) - meanDepth(a))\nfor (const face of visible) {\n  ctx.beginPath()\n  face.points.forEach((pt,i) => i ? ctx.lineTo(pt.x,pt.y) : ctx.moveTo(pt.x,pt.y))\n  ctx.closePath()\n  ctx.fillStyle = face.color\n  ctx.fill()\n}"
}
```

### C02 · Tilt · 垂直摇镜

从水面抬到信标灯头，交代物体高度。取带水平水线和清晰塔顶的构图。

**时序与参数**　固定机位与焦距，俯仰角从 −0.16 到 +0.13 弧度，3.8 秒到顶。

**验收**　地平线向下移动并保持水平，桩脚退出而塔顶显露。停在同一机位抬头时，看不到额外的码头顶面。

```json
{
  "id": "c02",
  "name": "垂直摇镜",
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
      "label": "起幅"
    },
    {
      "frame": 57,
      "label": "半程"
    },
    {
      "frame": 114,
      "label": "落幅"
    }
  ],
  "html": "<canvas width=\"640\" height=\"360\" style=\"display:block;width:100%;height:100%\"></canvas>",
  "draw": "const ctx = root.querySelector('canvas').getContext('2d')\nconst p = cm.segment(cm.localTime, 0, 3.8, cm.ease.power2InOut)\nconst eyeX = 0, eyeY = 1.75, eyeZ = 0\nconst yaw = 0, pitch = -0.16 + 0.29 * p, lens = 500\n// 米制世界坐标转成摄影机坐标，再做透视投影。\nconst project = ([x, y, z]) => {\n  const dx = x - eyeX, dy = y - eyeY, dz = z - eyeZ\n  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw)\n  const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw)\n  const up = dy * Math.cos(pitch) - forward * Math.sin(pitch)\n  const depth = dy * Math.sin(pitch) + forward * Math.cos(pitch)\n  return { x: 320 + lens * side / depth, y: 180 - lens * up / depth, depth }\n}\nctx.fillStyle = '#eae0c7'\nctx.fillRect(0, 0, 640, 360)\nconst horizon = 180 + lens * Math.tan(pitch)\nctx.fillStyle = '#729591'\nctx.fillRect(0, horizon, 640, 500)\nconst faces = []\nconst block = (x, z, base, w, h, d, front, side, roof) => {\n  const low = [[x-w/2,base,z-d/2],[x+w/2,base,z-d/2],[x+w/2,base,z+d/2],[x-w/2,base,z+d/2]]\n  const high = low.map(([u,v,q]) => [u,v+h,q])\n  for (let i = 0; i < 4; i++) {\n    const j = (i + 1) % 4\n    faces.push({ points:[low[i],low[j],high[j],high[i]], color:i % 2 ? side : front })\n  }\n  faces.push({ points:high, color:roof })\n}\n// 远岸仓库，近岸码头和黄铜信标。\nfor (let i = -4; i <= 4; i++) {\n  block(i*6, 37, 0, 4, 3+Math.abs(i%3), 2, '#61757a', '#4f666a', '#9caaa1')\n}\nblock(0, 12, 0, 7, 0.35, 4, '#495c5e', '#394d53', '#b7ad92')\nblock(0, 12, 0.35, 1.2, 2.80, 1.2, '#b1593b', '#864729', '#cf8c63')\nblock(0, 12, 1.65, 1.23, 0.48, 1.23, '#f9ebc8', '#d5c39f', '#f3dfbc')\nblock(0, 12, 3.15, 1.5, 0.68, 1.5, '#ffce73', '#d39a4e', '#f8d894')\nblock(0, 12, 3.83, 1.8, 0.15, 1.8, '#374c50', '#293f43', '#55696b')\nfor (const x of [-6, -3.2, 3.2, 6, 9]) {\n  block(x, 7.1, 0, 0.38, 1.45, 0.38, '#4d5853', '#394b47', '#ccba8c')\n}\nconst visible = faces.map(f => ({ ...f, points:f.points.map(project) }))\n  .filter(f => f.points.every(v => v.depth > 0.2))\nconst meanDepth = f => f.points.reduce((sum,v) => sum + v.depth, 0) / f.points.length\nvisible.sort((a,b) => meanDepth(b) - meanDepth(a))\nfor (const face of visible) {\n  ctx.beginPath()\n  face.points.forEach((pt,i) => i ? ctx.lineTo(pt.x,pt.y) : ctx.moveTo(pt.x,pt.y))\n  ctx.closePath()\n  ctx.fillStyle = face.color\n  ctx.fill()\n}"
}
```

### C03 · Dolly in · 推轨靠近

把视线从整座码头引到信标。用近处木桩、信标及远岸仓库建立三个距离层。

**时序与参数**　镜头投影距离固定 500 px，机位沿 Z 轴前进 4.8 m。信标中心深度从 12 m 收至 7.2 m。

**验收**　对比首末帧，信标中心平面的线性倍率约 1.67，远岸中心仅约 1.15；近桩向边缘让开。与 C04 对读。

```json
{
  "id": "c03",
  "name": "推轨靠近",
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
      "label": "起幅"
    },
    {
      "frame": 57,
      "label": "半程"
    },
    {
      "frame": 114,
      "label": "落幅"
    }
  ],
  "html": "<canvas width=\"640\" height=\"360\" style=\"display:block;width:100%;height:100%\"></canvas>",
  "draw": "const ctx = root.querySelector('canvas').getContext('2d')\nconst p = cm.segment(cm.localTime, 0, 3.8, cm.ease.power2InOut)\nconst eyeX = 0, eyeY = 1.75, eyeZ = 4.8 * p\nconst yaw = 0, pitch = 0, lens = 500\n// 米制世界坐标转成摄影机坐标，再做透视投影。\nconst project = ([x, y, z]) => {\n  const dx = x - eyeX, dy = y - eyeY, dz = z - eyeZ\n  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw)\n  const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw)\n  const up = dy * Math.cos(pitch) - forward * Math.sin(pitch)\n  const depth = dy * Math.sin(pitch) + forward * Math.cos(pitch)\n  return { x: 320 + lens * side / depth, y: 180 - lens * up / depth, depth }\n}\nctx.fillStyle = '#eae0c7'\nctx.fillRect(0, 0, 640, 360)\nconst horizon = 180 + lens * Math.tan(pitch)\nctx.fillStyle = '#729591'\nctx.fillRect(0, horizon, 640, 500)\nconst faces = []\nconst block = (x, z, base, w, h, d, front, side, roof) => {\n  const low = [[x-w/2,base,z-d/2],[x+w/2,base,z-d/2],[x+w/2,base,z+d/2],[x-w/2,base,z+d/2]]\n  const high = low.map(([u,v,q]) => [u,v+h,q])\n  for (let i = 0; i < 4; i++) {\n    const j = (i + 1) % 4\n    faces.push({ points:[low[i],low[j],high[j],high[i]], color:i % 2 ? side : front })\n  }\n  faces.push({ points:high, color:roof })\n}\n// 远岸仓库，近岸码头和黄铜信标。\nfor (let i = -4; i <= 4; i++) {\n  block(i*6, 37, 0, 4, 3+Math.abs(i%3), 2, '#61757a', '#4f666a', '#9caaa1')\n}\nblock(0, 12, 0, 7, 0.35, 4, '#495c5e', '#394d53', '#b7ad92')\nblock(0, 12, 0.35, 1.2, 2.80, 1.2, '#b1593b', '#864729', '#cf8c63')\nblock(0, 12, 1.65, 1.23, 0.48, 1.23, '#f9ebc8', '#d5c39f', '#f3dfbc')\nblock(0, 12, 3.15, 1.5, 0.68, 1.5, '#ffce73', '#d39a4e', '#f8d894')\nblock(0, 12, 3.83, 1.8, 0.15, 1.8, '#374c50', '#293f43', '#55696b')\nfor (const x of [-6, -3.2, 3.2, 6, 9]) {\n  block(x, 7.1, 0, 0.38, 1.45, 0.38, '#4d5853', '#394b47', '#ccba8c')\n}\nconst visible = faces.map(f => ({ ...f, points:f.points.map(project) }))\n  .filter(f => f.points.every(v => v.depth > 0.2))\nconst meanDepth = f => f.points.reduce((sum,v) => sum + v.depth, 0) / f.points.length\nvisible.sort((a,b) => meanDepth(b) - meanDepth(a))\nfor (const face of visible) {\n  ctx.beginPath()\n  face.points.forEach((pt,i) => i ? ctx.lineTo(pt.x,pt.y) : ctx.moveTo(pt.x,pt.y))\n  ctx.closePath()\n  ctx.fillStyle = face.color\n  ctx.fill()\n}"
}
```

### C04 · Zoom in · 变焦推近

在固定观察点放大信标，保留 C03 的初始构图，便于对照近岸和远岸的比例。

**时序与参数**　机位和朝向全程固定，镜头投影距离从 500 变到 833⅓ px。3.8 秒到达与 C03 近似的主体尺寸。

**验收**　信标、仓库、桩各自宽高都变为原来的约 1.67 倍；两岸同一直线上的遮挡关系保持。

```json
{
  "id": "c04",
  "name": "变焦推近",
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
      "label": "起幅"
    },
    {
      "frame": 57,
      "label": "半程"
    },
    {
      "frame": 114,
      "label": "落幅"
    }
  ],
  "html": "<canvas width=\"640\" height=\"360\" style=\"display:block;width:100%;height:100%\"></canvas>",
  "draw": "const ctx = root.querySelector('canvas').getContext('2d')\nconst p = cm.segment(cm.localTime, 0, 3.8, cm.ease.power2InOut)\nconst eyeX = 0, eyeY = 1.75, eyeZ = 0\nconst yaw = 0, pitch = 0, lens = 500 * (1 + 2 * p / 3)\n// 米制世界坐标转成摄影机坐标，再做透视投影。\nconst project = ([x, y, z]) => {\n  const dx = x - eyeX, dy = y - eyeY, dz = z - eyeZ\n  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw)\n  const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw)\n  const up = dy * Math.cos(pitch) - forward * Math.sin(pitch)\n  const depth = dy * Math.sin(pitch) + forward * Math.cos(pitch)\n  return { x: 320 + lens * side / depth, y: 180 - lens * up / depth, depth }\n}\nctx.fillStyle = '#eae0c7'\nctx.fillRect(0, 0, 640, 360)\nconst horizon = 180 + lens * Math.tan(pitch)\nctx.fillStyle = '#729591'\nctx.fillRect(0, horizon, 640, 500)\nconst faces = []\nconst block = (x, z, base, w, h, d, front, side, roof) => {\n  const low = [[x-w/2,base,z-d/2],[x+w/2,base,z-d/2],[x+w/2,base,z+d/2],[x-w/2,base,z+d/2]]\n  const high = low.map(([u,v,q]) => [u,v+h,q])\n  for (let i = 0; i < 4; i++) {\n    const j = (i + 1) % 4\n    faces.push({ points:[low[i],low[j],high[j],high[i]], color:i % 2 ? side : front })\n  }\n  faces.push({ points:high, color:roof })\n}\n// 远岸仓库，近岸码头和黄铜信标。\nfor (let i = -4; i <= 4; i++) {\n  block(i*6, 37, 0, 4, 3+Math.abs(i%3), 2, '#61757a', '#4f666a', '#9caaa1')\n}\nblock(0, 12, 0, 7, 0.35, 4, '#495c5e', '#394d53', '#b7ad92')\nblock(0, 12, 0.35, 1.2, 2.80, 1.2, '#b1593b', '#864729', '#cf8c63')\nblock(0, 12, 1.65, 1.23, 0.48, 1.23, '#f9ebc8', '#d5c39f', '#f3dfbc')\nblock(0, 12, 3.15, 1.5, 0.68, 1.5, '#ffce73', '#d39a4e', '#f8d894')\nblock(0, 12, 3.83, 1.8, 0.15, 1.8, '#374c50', '#293f43', '#55696b')\nfor (const x of [-6, -3.2, 3.2, 6, 9]) {\n  block(x, 7.1, 0, 0.38, 1.45, 0.38, '#4d5853', '#394b47', '#ccba8c')\n}\nconst visible = faces.map(f => ({ ...f, points:f.points.map(project) }))\n  .filter(f => f.points.every(v => v.depth > 0.2))\nconst meanDepth = f => f.points.reduce((sum,v) => sum + v.depth, 0) / f.points.length\nvisible.sort((a,b) => meanDepth(b) - meanDepth(a))\nfor (const face of visible) {\n  ctx.beginPath()\n  face.points.forEach((pt,i) => i ? ctx.lineTo(pt.x,pt.y) : ctx.moveTo(pt.x,pt.y))\n  ctx.closePath()\n  ctx.fillStyle = face.color\n  ctx.fill()\n}"
}
```

### C05 · Tracking shot · 横移跟拍

跟一艘巡检艇沿岸航行；近桩从艇前掠过，远处成排仓库交代方向。

**时序与参数**　摄影机与艇都从 X=−2 m 走到 +2 m，Z 深度恒定。艇舱稍偏右，船体保持在画心。

**验收**　艇舱在画面中的横坐标稳定；近桩相对画框滑得比仓库快，艇跨过不同的码头位置。

```json
{
  "id": "c05",
  "name": "横移跟拍",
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
      "label": "起幅"
    },
    {
      "frame": 57,
      "label": "半程"
    },
    {
      "frame": 114,
      "label": "落幅"
    }
  ],
  "html": "<canvas width=\"640\" height=\"360\" style=\"display:block;width:100%;height:100%\"></canvas>",
  "draw": "const ctx = root.querySelector('canvas').getContext('2d')\nconst p = cm.segment(cm.localTime, 0, 3.8, cm.ease.power2InOut)\nconst eyeX = -2 + 4 * p, eyeY = 1.75, eyeZ = 0\nconst yaw = 0, pitch = 0, lens = 500\n// 米制世界坐标转成摄影机坐标，再做透视投影。\nconst project = ([x, y, z]) => {\n  const dx = x - eyeX, dy = y - eyeY, dz = z - eyeZ\n  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw)\n  const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw)\n  const up = dy * Math.cos(pitch) - forward * Math.sin(pitch)\n  const depth = dy * Math.sin(pitch) + forward * Math.cos(pitch)\n  return { x: 320 + lens * side / depth, y: 180 - lens * up / depth, depth }\n}\nctx.fillStyle = '#eae0c7'\nctx.fillRect(0, 0, 640, 360)\nconst horizon = 180 + lens * Math.tan(pitch)\nctx.fillStyle = '#729591'\nctx.fillRect(0, horizon, 640, 500)\nconst faces = []\nconst block = (x, z, base, w, h, d, front, side, roof) => {\n  const low = [[x-w/2,base,z-d/2],[x+w/2,base,z-d/2],[x+w/2,base,z+d/2],[x-w/2,base,z+d/2]]\n  const high = low.map(([u,v,q]) => [u,v+h,q])\n  for (let i = 0; i < 4; i++) {\n    const j = (i + 1) % 4\n    faces.push({ points:[low[i],low[j],high[j],high[i]], color:i % 2 ? side : front })\n  }\n  faces.push({ points:high, color:roof })\n}\n// 远岸仓库，近岸码头和黄铜信标。\nfor (let i = -4; i <= 4; i++) {\n  block(i*6, 37, 0, 4, 3+Math.abs(i%3), 2, '#61757a', '#4f666a', '#9caaa1')\n}\nblock(0, 12, 0, 7, 0.35, 4, '#495c5e', '#394d53', '#b7ad92')\nconst hullX = eyeX\nblock(hullX, 10, 0.38, 2.1, 0.55, 1.0, '#b85f3f', '#914728', '#e2aa7c')\nblock(hullX+0.2, 10, 0.93, 0.8, 0.65, 0.70, '#f1dbad', '#aa8e70', '#e6c490')\nfor (const x of [-6, -3.2, 3.2, 6, 9]) {\n  block(x, 7.1, 0, 0.38, 1.45, 0.38, '#4d5853', '#394b47', '#ccba8c')\n}\nconst visible = faces.map(f => ({ ...f, points:f.points.map(project) }))\n  .filter(f => f.points.every(v => v.depth > 0.2))\nconst meanDepth = f => f.points.reduce((sum,v) => sum + v.depth, 0) / f.points.length\nvisible.sort((a,b) => meanDepth(b) - meanDepth(a))\nfor (const face of visible) {\n  ctx.beginPath()\n  face.points.forEach((pt,i) => i ? ctx.lineTo(pt.x,pt.y) : ctx.moveTo(pt.x,pt.y))\n  ctx.closePath()\n  ctx.fillStyle = face.color\n  ctx.fill()\n}"
}
```

### C06 · Orbit (Arc shot) · 弧线环绕

围绕码头信标从左前侧看向右前侧。方形灯室和码头顶面能显示侧面的交换。

**时序与参数**　以 (0,12) 为水平圆心，半径 10 m，方位从 −34° 到 +34°；每帧让光轴对准塔心所在的竖线。

**验收**　塔心留在画面中央，灯室侧面先露一侧后露另一侧；远岸在塔后横过，同一侧面的宽度随弧度改变。

```json
{
  "id": "c06",
  "name": "弧线环绕",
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
      "label": "起幅"
    },
    {
      "frame": 57,
      "label": "半程"
    },
    {
      "frame": 114,
      "label": "落幅"
    }
  ],
  "html": "<canvas width=\"640\" height=\"360\" style=\"display:block;width:100%;height:100%\"></canvas>",
  "draw": "const ctx = root.querySelector('canvas').getContext('2d')\nconst p = cm.segment(cm.localTime, 0, 3.8, cm.ease.power2InOut)\nconst angle = (-34 + 68 * p) * Math.PI / 180\nconst eyeX = 10 * Math.sin(angle), eyeY = 1.75, eyeZ = 12 - 10 * Math.cos(angle)\nconst yaw = -angle, pitch = 0, lens = 500\n// 米制世界坐标转成摄影机坐标，再做透视投影。\nconst project = ([x, y, z]) => {\n  const dx = x - eyeX, dy = y - eyeY, dz = z - eyeZ\n  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw)\n  const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw)\n  const up = dy * Math.cos(pitch) - forward * Math.sin(pitch)\n  const depth = dy * Math.sin(pitch) + forward * Math.cos(pitch)\n  return { x: 320 + lens * side / depth, y: 180 - lens * up / depth, depth }\n}\nctx.fillStyle = '#eae0c7'\nctx.fillRect(0, 0, 640, 360)\nconst horizon = 180 + lens * Math.tan(pitch)\nctx.fillStyle = '#729591'\nctx.fillRect(0, horizon, 640, 500)\nconst faces = []\nconst block = (x, z, base, w, h, d, front, side, roof) => {\n  const low = [[x-w/2,base,z-d/2],[x+w/2,base,z-d/2],[x+w/2,base,z+d/2],[x-w/2,base,z+d/2]]\n  const high = low.map(([u,v,q]) => [u,v+h,q])\n  for (let i = 0; i < 4; i++) {\n    const j = (i + 1) % 4\n    faces.push({ points:[low[i],low[j],high[j],high[i]], color:i % 2 ? side : front })\n  }\n  faces.push({ points:high, color:roof })\n}\n// 远岸仓库，近岸码头和黄铜信标。\nfor (let i = -4; i <= 4; i++) {\n  block(i*6, 37, 0, 4, 3+Math.abs(i%3), 2, '#61757a', '#4f666a', '#9caaa1')\n}\nblock(0, 12, 0, 7, 0.35, 4, '#495c5e', '#394d53', '#b7ad92')\nblock(0, 12, 0.35, 1.2, 2.80, 1.2, '#b1593b', '#864729', '#cf8c63')\nblock(0, 12, 1.65, 1.23, 0.48, 1.23, '#f9ebc8', '#d5c39f', '#f3dfbc')\nblock(0, 12, 3.15, 1.5, 0.68, 1.5, '#ffce73', '#d39a4e', '#f8d894')\nblock(0, 12, 3.83, 1.8, 0.15, 1.8, '#374c50', '#293f43', '#55696b')\nfor (const x of [-6, -3.2, 3.2, 6, 9]) {\n  block(x, 7.1, 0, 0.38, 1.45, 0.38, '#4d5853', '#394b47', '#ccba8c')\n}\nconst visible = faces.map(f => ({ ...f, points:f.points.map(project) }))\n  .filter(f => f.points.every(v => v.depth > 0.2))\nconst meanDepth = f => f.points.reduce((sum,v) => sum + v.depth, 0) / f.points.length\nvisible.sort((a,b) => meanDepth(b) - meanDepth(a))\nfor (const face of visible) {\n  ctx.beginPath()\n  face.points.forEach((pt,i) => i ? ctx.lineTo(pt.x,pt.y) : ctx.moveTo(pt.x,pt.y))\n  ctx.closePath()\n  ctx.fillStyle = face.color\n  ctx.fill()\n}"
}
```

### C07 · Crane up · 升降臂上升

由岸边行人视角升到俯看码头。塔脚、码头顶面与近桩是判断升高的三个参照。

**时序与参数**　3.8 秒内机位高度由 1.25 升至 7 m，同步向塔身 1.7 m 高处俯看，焦距固定。

**验收**　码头平面的可见纵深扩大，水面与屋顶逐渐显露；塔身仍在中轴。对比 C02 的地面遮挡关系。

```json
{
  "id": "c07",
  "name": "升降臂上升",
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
      "label": "起幅"
    },
    {
      "frame": 57,
      "label": "半程"
    },
    {
      "frame": 114,
      "label": "落幅"
    }
  ],
  "html": "<canvas width=\"640\" height=\"360\" style=\"display:block;width:100%;height:100%\"></canvas>",
  "draw": "const ctx = root.querySelector('canvas').getContext('2d')\nconst p = cm.segment(cm.localTime, 0, 3.8, cm.ease.power2InOut)\nconst eyeX = 0, eyeY = 1.25 + 5.75 * p, eyeZ = 0\nconst yaw = 0, pitch = Math.atan2(1.7 - eyeY, 12), lens = 500\n// 米制世界坐标转成摄影机坐标，再做透视投影。\nconst project = ([x, y, z]) => {\n  const dx = x - eyeX, dy = y - eyeY, dz = z - eyeZ\n  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw)\n  const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw)\n  const up = dy * Math.cos(pitch) - forward * Math.sin(pitch)\n  const depth = dy * Math.sin(pitch) + forward * Math.cos(pitch)\n  return { x: 320 + lens * side / depth, y: 180 - lens * up / depth, depth }\n}\nctx.fillStyle = '#eae0c7'\nctx.fillRect(0, 0, 640, 360)\nconst horizon = 180 + lens * Math.tan(pitch)\nctx.fillStyle = '#729591'\nctx.fillRect(0, horizon, 640, 500)\nconst faces = []\nconst block = (x, z, base, w, h, d, front, side, roof) => {\n  const low = [[x-w/2,base,z-d/2],[x+w/2,base,z-d/2],[x+w/2,base,z+d/2],[x-w/2,base,z+d/2]]\n  const high = low.map(([u,v,q]) => [u,v+h,q])\n  for (let i = 0; i < 4; i++) {\n    const j = (i + 1) % 4\n    faces.push({ points:[low[i],low[j],high[j],high[i]], color:i % 2 ? side : front })\n  }\n  faces.push({ points:high, color:roof })\n}\n// 远岸仓库，近岸码头和黄铜信标。\nfor (let i = -4; i <= 4; i++) {\n  block(i*6, 37, 0, 4, 3+Math.abs(i%3), 2, '#61757a', '#4f666a', '#9caaa1')\n}\nblock(0, 12, 0, 7, 0.35, 4, '#495c5e', '#394d53', '#b7ad92')\nblock(0, 12, 0.35, 1.2, 2.80, 1.2, '#b1593b', '#864729', '#cf8c63')\nblock(0, 12, 1.65, 1.23, 0.48, 1.23, '#f9ebc8', '#d5c39f', '#f3dfbc')\nblock(0, 12, 3.15, 1.5, 0.68, 1.5, '#ffce73', '#d39a4e', '#f8d894')\nblock(0, 12, 3.83, 1.8, 0.15, 1.8, '#374c50', '#293f43', '#55696b')\nfor (const x of [-6, -3.2, 3.2, 6, 9]) {\n  block(x, 7.1, 0, 0.38, 1.45, 0.38, '#4d5853', '#394b47', '#ccba8c')\n}\nconst visible = faces.map(f => ({ ...f, points:f.points.map(project) }))\n  .filter(f => f.points.every(v => v.depth > 0.2))\nconst meanDepth = f => f.points.reduce((sum,v) => sum + v.depth, 0) / f.points.length\nvisible.sort((a,b) => meanDepth(b) - meanDepth(a))\nfor (const face of visible) {\n  ctx.beginPath()\n  face.points.forEach((pt,i) => i ? ctx.lineTo(pt.x,pt.y) : ctx.moveTo(pt.x,pt.y))\n  ctx.closePath()\n  ctx.fillStyle = face.color\n  ctx.fill()\n}"
}
```

### C08 · Dolly zoom (Vertigo) · 滑动变焦

在信标保持同样高度时放大远岸，表现突然意识到距离的眩晕感。塔中轴上下虚线作尺度尺。

**时序与参数**　机位从 Z=4.8 m 后退到 0，信标中心距离由 7.2 增至 12 m；镜头投影距离按距离同比从 300 增至 500 px。

**验收**　两条参考线的屏幕 Y 坐标不动，塔中轴高度固定，远岸仓库变大。立体灯檐的前缘可有少量透视变化。

```json
{
  "id": "c08",
  "name": "滑动变焦",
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
      "label": "起幅"
    },
    {
      "frame": 57,
      "label": "半程"
    },
    {
      "frame": 114,
      "label": "落幅"
    }
  ],
  "html": "<canvas width=\"640\" height=\"360\" style=\"display:block;width:100%;height:100%\"></canvas>",
  "draw": "const ctx = root.querySelector('canvas').getContext('2d')\nconst p = cm.segment(cm.localTime, 0, 3.8, cm.ease.power2InOut)\nconst eyeX = 0, eyeY = 1.75, eyeZ = 4.8 * (1 - p)\nconst yaw = 0, pitch = 0, lens = 500 * (12 - eyeZ) / 12\n// 米制世界坐标转成摄影机坐标，再做透视投影。\nconst project = ([x, y, z]) => {\n  const dx = x - eyeX, dy = y - eyeY, dz = z - eyeZ\n  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw)\n  const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw)\n  const up = dy * Math.cos(pitch) - forward * Math.sin(pitch)\n  const depth = dy * Math.sin(pitch) + forward * Math.cos(pitch)\n  return { x: 320 + lens * side / depth, y: 180 - lens * up / depth, depth }\n}\nctx.fillStyle = '#eae0c7'\nctx.fillRect(0, 0, 640, 360)\nconst horizon = 180 + lens * Math.tan(pitch)\nctx.fillStyle = '#729591'\nctx.fillRect(0, horizon, 640, 500)\nconst faces = []\nconst block = (x, z, base, w, h, d, front, side, roof) => {\n  const low = [[x-w/2,base,z-d/2],[x+w/2,base,z-d/2],[x+w/2,base,z+d/2],[x-w/2,base,z+d/2]]\n  const high = low.map(([u,v,q]) => [u,v+h,q])\n  for (let i = 0; i < 4; i++) {\n    const j = (i + 1) % 4\n    faces.push({ points:[low[i],low[j],high[j],high[i]], color:i % 2 ? side : front })\n  }\n  faces.push({ points:high, color:roof })\n}\n// 远岸仓库，近岸码头和黄铜信标。\nfor (let i = -4; i <= 4; i++) {\n  block(i*6, 37, 0, 4, 3+Math.abs(i%3), 2, '#61757a', '#4f666a', '#9caaa1')\n}\nblock(0, 12, 0, 7, 0.35, 4, '#495c5e', '#394d53', '#b7ad92')\nblock(0, 12, 0.35, 1.2, 2.80, 1.2, '#b1593b', '#864729', '#cf8c63')\nblock(0, 12, 1.65, 1.23, 0.48, 1.23, '#f9ebc8', '#d5c39f', '#f3dfbc')\nblock(0, 12, 3.15, 1.5, 0.68, 1.5, '#ffce73', '#d39a4e', '#f8d894')\nblock(0, 12, 3.83, 1.8, 0.15, 1.8, '#374c50', '#293f43', '#55696b')\nfor (const x of [-6, -3.2, 3.2, 6, 9]) {\n  block(x, 7.1, 0, 0.38, 1.45, 0.38, '#4d5853', '#394b47', '#ccba8c')\n}\nconst visible = faces.map(f => ({ ...f, points:f.points.map(project) }))\n  .filter(f => f.points.every(v => v.depth > 0.2))\nconst meanDepth = f => f.points.reduce((sum,v) => sum + v.depth, 0) / f.points.length\nvisible.sort((a,b) => meanDepth(b) - meanDepth(a))\nfor (const face of visible) {\n  ctx.beginPath()\n  face.points.forEach((pt,i) => i ? ctx.lineTo(pt.x,pt.y) : ctx.moveTo(pt.x,pt.y))\n  ctx.closePath()\n  ctx.fillStyle = face.color\n  ctx.fill()\n}\nctx.strokeStyle = '#434e45'\nctx.setLineDash([8,6])\nfor (const y of [0.35,3.98]) {\n  const q = project([0,y,12])\n  ctx.beginPath()\n  ctx.moveTo(242,q.y)\n  ctx.lineTo(398,q.y)\n  ctx.stroke()\n}\nctx.setLineDash([])"
}
```
