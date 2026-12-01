# 图形动效二 · 速度、材质与纵深

用速度曲线、轮廓变形、运动轨迹或层间位移说明物体的特性。 原型时长 4 秒，30 fps，画布 640 × 360。每段 JSON 是可直接传给 `video_motion_object` 的 `object` 字段。示例中的图形、文字与数字均可替换，时间按本幕局部秒数计算。

### G09 · Easing · 缓动

用两辆校准滑车比较速度曲线。共同走 352 像素、共同用 2.8 秒，上轨匀速，下轨先加速后减速。看四分之一与四分之三程，下轨先落后再领先，两车终点同时对齐。

```json
{
  "id": "g09",
  "name": "缓动",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 9,
      "label": "同步出发"
    },
    {
      "frame": 30,
      "label": "缓动车落后"
    },
    {
      "frame": 72,
      "label": "缓动车领先"
    },
    {
      "frame": 93,
      "label": "同时抵达"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><text x=\"56\" y=\"119\" fill=\"#243238\" text-anchor=\"start\" font-size=\"29\" font-weight=\"700\" >匀速</text><text x=\"56\" y=\"242\" fill=\"#387B77\" text-anchor=\"start\" font-size=\"29\" font-weight=\"700\" >缓动</text><path d=\"M171 110H537\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M176 103v14\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M264 103v14\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M352 103v14\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M440 103v14\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M528 103v14\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M171 233H537\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M176 226v14\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M264 226v14\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M352 226v14\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M440 226v14\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M528 226v14\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><g class=\"linear\"><rect x=\"-26\" y=\"-18\" width=\"52\" height=\"36\" rx=\"8\" fill=\"#243238\" /><circle cx=\"-14\" cy=\"17\" r=\"7\" fill=\"#243238\" /><circle cx=\"14\" cy=\"17\" r=\"7\" fill=\"#243238\" /></g><g class=\"eased\"><rect x=\"-26\" y=\"-18\" width=\"52\" height=\"36\" rx=\"8\" fill=\"#387B77\" /><circle cx=\"-14\" cy=\"17\" r=\"7\" fill=\"#243238\" /><circle cx=\"14\" cy=\"17\" r=\"7\" fill=\"#243238\" /></g></svg>",
  "draw": "const lt = cm.localTime;\nconst uniform = cm.segment(lt, 0.3, 2.8, cm.ease.linear);\nconst eased = cm.segment(lt, 0.3, 2.8, cm.ease.power2InOut);\nroot.querySelector('.linear').setAttribute('transform', `translate(${176 + 352 * uniform} 105)`);\nroot.querySelector('.eased').setAttribute('transform', `translate(${176 + 352 * eased} 228)`);"
}
```

### G10 · Overshoot · 越界回落

压力表的黄色粗刻度是目标。红针先超过目标 22°，随后回摆，最后对准粗刻度。固定表盘和刻度让观众能判断“超过多少、回到哪里”。

```json
{
  "id": "g10",
  "name": "越界回落",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 11,
      "label": "起针"
    },
    {
      "frame": 53,
      "label": "越过粗刻度"
    },
    {
      "frame": 74,
      "label": "回摆"
    },
    {
      "frame": 93,
      "label": "对准设定值"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#243840\" /><path d=\"M189.38 216.46L174.35 210.99\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M199.62 194.5L185.77 186.5\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M213.52 174.65L201.26 164.37\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M230.65 157.52L220.37 145.26\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M250.5 143.62L242.5 129.77\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M272.46 133.38L266.99 118.35\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M295.86 127.11L293.08 111.35\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M320.0 125.0L320.0 109.0\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M344.14 127.11L346.92 111.35\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M367.54 133.38L373.01 118.35\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M389.5 143.62L397.5 129.77\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M409.35 157.52L419.63 145.26\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M426.48 174.65L438.74 164.37\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M440.38 194.5L454.23 186.5\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M450.62 216.46L465.65 210.99\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M406.13 161.35L423.49 140.67\" fill=\"none\" stroke=\"#E6AD49\" stroke-width=\"9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M0 -7L145 0L0 7Z\" fill=\"#C54E32\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"needle\"/><circle cx=\"320\" cy=\"264\" r=\"17\" fill=\"#E6AD49\" /><circle cx=\"320\" cy=\"264\" r=\"7\" fill=\"#243840\" /><text x=\"320\" y=\"324\" fill=\"#FFFAED\" text-anchor=\"middle\" font-size=\"28\" font-weight=\"700\" >压力设定</text></svg>",
  "draw": "const lt = cm.localTime;\nconst swing = cm.segment(lt, 0.35, 1.4, cm.ease.power2InOut);\nconst rebound = cm.segment(lt, 1.75, 0.72, cm.ease.power2InOut);\nconst settle = cm.segment(lt, 2.47, 0.62, cm.ease.power2InOut);\nconst angle = -160 + 132 * swing - 27 * rebound + 5 * settle;\nroot.querySelector('.needle').setAttribute('transform', `translate(320 264) rotate(${angle})`);"
}
```

### G11 · Squash & stretch · 挤压与拉伸

橡皮球触地前纵向拉长，撞到台面时横向摊开，回弹后恢复圆形。以球底为支点，用互为倒数的横纵缩放保持面积；逐帧看接触时球底应与台面齐平。

```json
{
  "id": "g11",
  "name": "挤压与拉伸",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 10,
      "label": "下落拉长"
    },
    {
      "frame": 48,
      "label": "受力压扁"
    },
    {
      "frame": 71,
      "label": "回弹"
    },
    {
      "frame": 89,
      "label": "恢复圆形"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><path d=\"M108 286H532\" fill=\"none\" stroke=\"#243238\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><g class=\"ball\"><circle cx=\"0\" cy=\"0\" r=\"43\" fill=\"#E6AD49\" /><path d=\"M-31 -25Q-11 -5 -25 28M6 -42Q30 -11 24 32\" fill=\"none\" stroke=\"#C54E32\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g></svg>",
  "draw": "const lt = cm.localTime;\nconst drop = cm.segment(lt, 0.32, 1.14, cm.ease.power2InOut);\nconst contact = cm.segment(lt, 1.46, 0.30, cm.ease.linear);\nconst bounce = cm.segment(lt, 1.76, 1.18, cm.ease.linear);\nconst bottom = 112 + 172 * drop - 94 * Math.sin(Math.PI * bounce);\nconst stretch = 1 + 0.34 * Math.sin(Math.PI * drop) - 0.39 * Math.sin(Math.PI * contact) + 0.16 * Math.sin(2 * Math.PI * bounce);\nconst cy = bottom - 43 * stretch;\nroot.querySelector('.ball').setAttribute('transform', `translate(320 ${cy}) scale(${1 / stretch} ${stretch})`);"
}
```

### G12 · Shape morph · 轮廓变形

用同一块模切材料依次演示圆形、方形与齿状印章。40 个轮廓点按相同顺序逐点插值，中心和定位十字线固定。拖到中间任意帧应看到连续的过渡轮廓，内部始终只有一块填色。

```json
{
  "id": "g12",
  "name": "轮廓变形",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 10,
      "label": "圆形模切"
    },
    {
      "frame": 49,
      "label": "方形"
    },
    {
      "frame": 96,
      "label": "齿状封印"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><path d=\"M192 68h20m-10 -10v20 M428 68h20m-10 -10v20 M192 292h20m-10 -10v20 M428 292h20m-10 -10v20\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"\" fill=\"#387B77\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"die\"/><circle cx=\"320\" cy=\"180\" r=\"9\" fill=\"#FFFAED\" /></svg>",
  "draw": "const lt = cm.localTime;\nconst circleToSquare = cm.segment(lt, 0.32, 1.30, cm.ease.power2InOut);\nconst squareToSeal = cm.segment(lt, 1.88, 1.32, cm.ease.power2InOut);\nconst points = [];\nconst square = [[0,-79],[79,-79],[79,0],[79,79],[0,79],[-79,79],[-79,0],[-79,-79]];\nfor (let i = 0; i < 40; i++) {\n  const angle = -Math.PI / 2 + i * Math.PI / 20;\n  const a = square[Math.floor(i / 5)];\n  const b = square[(Math.floor(i / 5) + 1) % 8];\n  const edge = (i % 5) / 5;\n  const radius = i % 4 === 2 ? 65 : i % 2 === 1 ? 79 : 103;\n  const point = [Math.cos(angle), Math.sin(angle)].map((unit, axis) => {\n    const squarePoint = a[axis] + (b[axis] - a[axis]) * edge;\n    return (axis === 0 ? 320 : 180) + 92 * unit * (1 - circleToSquare) + squarePoint * (circleToSquare - squareToSeal) + radius * unit * squareToSeal;\n  });\n  points.push(point.join(' '));\n}\nroot.querySelector('.die').setAttribute('d', 'M' + points.join('L') + 'Z');"
}
```

### G13 · Liquid motion · 液态运动

从左侧墨团抽出一滴印油，送往右侧。滤镜把相邻圆的交界拉成液颈，墨滴离开后断开，在右侧重新并成一滩。中途应依次看到连、断、合，底色持续可见。

```json
{
  "id": "g13",
  "name": "液态运动",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 8,
      "label": "从左团分流"
    },
    {
      "frame": 51,
      "label": "墨滴离断"
    },
    {
      "frame": 86,
      "label": "汇入右团"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><path d=\"M89 262H551\" fill=\"none\" stroke=\"#E6DBCA\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><defs><filter id=\"g13-ink\" x=\"-35%\" y=\"-70%\" width=\"170%\" height=\"240%\" color-interpolation-filters=\"sRGB\"><feGaussianBlur stdDeviation=\"8\"/><feColorMatrix type=\"matrix\" values=\"1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9\"/></filter></defs><g filter=\"url(#g13-ink)\"><circle cx=\"192\" cy=\"184\" r=\"54\" fill=\"#387B77\" class=\"well\"/><circle cx=\"0\" cy=\"0\" r=\"30\" fill=\"#387B77\" class=\"drop\"/><circle cx=\"445\" cy=\"184\" r=\"40\" fill=\"#387B77\" class=\"pool\"/></g></svg>",
  "draw": "const lt = cm.localTime;\nconst transfer = cm.segment(lt, 0.25, 3.0, cm.ease.power2InOut);\nconst lift = Math.sin(Math.PI * transfer);\nroot.querySelector('.well').setAttribute('r', 58 - 9 * transfer);\nroot.querySelector('.pool').setAttribute('r', 40 + 13 * transfer);\nroot.querySelector('.drop').setAttribute('transform', `translate(${204 + 233 * transfer} ${184 - 34 * lift}) scale(${1 + 0.35 * lift} ${1 - 0.16 * lift})`);"
}
```

### G14 · Motion trail · 运动拖影

笔尖走过一条 S 形曲线。后面六个轮廓分别取更早的路径位置，用时间采样得到弯曲尾迹。笔尖停在右端后，尾迹逐个追上并收净；倒拖进度条时尾迹仍在正确的一侧。

```json
{
  "id": "g14",
  "name": "运动拖影",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 11,
      "label": "笔尖出发"
    },
    {
      "frame": 56,
      "label": "路径留下尾迹"
    },
    {
      "frame": 103,
      "label": "尾迹追平"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#243840\" /><g class=\"trail\"><path d=\"M-22 -11L10 -11L31 0L10 11L-22 11Z\" fill=\"#E6AD49\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M11 0H29\" fill=\"none\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"9\" cy=\"0\" r=\"3\" fill=\"#243238\" /></g><g class=\"trail\"><path d=\"M-22 -11L10 -11L31 0L10 11L-22 11Z\" fill=\"#E6AD49\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M11 0H29\" fill=\"none\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"9\" cy=\"0\" r=\"3\" fill=\"#243238\" /></g><g class=\"trail\"><path d=\"M-22 -11L10 -11L31 0L10 11L-22 11Z\" fill=\"#E6AD49\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M11 0H29\" fill=\"none\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"9\" cy=\"0\" r=\"3\" fill=\"#243238\" /></g><g class=\"trail\"><path d=\"M-22 -11L10 -11L31 0L10 11L-22 11Z\" fill=\"#E6AD49\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M11 0H29\" fill=\"none\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"9\" cy=\"0\" r=\"3\" fill=\"#243238\" /></g><g class=\"trail\"><path d=\"M-22 -11L10 -11L31 0L10 11L-22 11Z\" fill=\"#E6AD49\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M11 0H29\" fill=\"none\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"9\" cy=\"0\" r=\"3\" fill=\"#243238\" /></g><g class=\"trail\"><path d=\"M-22 -11L10 -11L31 0L10 11L-22 11Z\" fill=\"#E6AD49\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M11 0H29\" fill=\"none\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"9\" cy=\"0\" r=\"3\" fill=\"#243238\" /></g><g class=\"pen\"><path d=\"M-22 -11L10 -11L31 0L10 11L-22 11Z\" fill=\"#E6AD49\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M11 0H29\" fill=\"none\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"9\" cy=\"0\" r=\"3\" fill=\"#243238\" /></g></svg>",
  "draw": "const lt = cm.localTime;\nconst pose = (time) => {\n  const p = cm.segment(time, 0.35, 2.5, cm.ease.power2InOut);\n  const phase = 2 * Math.PI * p;\n  const x = 78 + 470 * p, y = 182 - 70 * Math.sin(phase);\n  const angle = Math.atan2(-140 * Math.PI * Math.cos(phase), 470) * 180 / Math.PI;\n  return `translate(${x} ${y}) rotate(${angle})`;\n};\nroot.querySelectorAll('.trail').forEach((ghost, i) => {\n  const age = (6 - i) * 0.085;\n  ghost.setAttribute('transform', pose(lt - age));\n  ghost.setAttribute('opacity', lt < 0.35 + age || lt >= 2.85 + age ? 0 : (i + 1) * 0.10);\n});\nroot.querySelector('.pen').setAttribute('transform', pose(lt));"
}
```

### G15 · Particles · 粒子喷散

两支彩纸筒向中央交替喷出纸屑。每片使用固定发射批次、初速度、自转和重力，升起后分散下落。末段彩纸落在桌面上，快进和倒放都能重现相同落点。

```json
{
  "id": "g15",
  "name": "粒子喷散",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 11,
      "label": "左筒发射"
    },
    {
      "frame": 23,
      "label": "右筒跟进"
    },
    {
      "frame": 60,
      "label": "纸屑回落"
    },
    {
      "frame": 106,
      "label": "最后一片落地"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><path d=\"M56 303H584\" fill=\"none\" stroke=\"#E6DBCA\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#E6AD49\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#C54E32\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#387B77\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#243238\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#E6AD49\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#C54E32\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#387B77\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#243238\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#E6AD49\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#C54E32\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#387B77\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#243238\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#E6AD49\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#C54E32\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#387B77\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#243238\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#E6AD49\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#C54E32\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#387B77\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#243238\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#E6AD49\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#C54E32\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#387B77\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#243238\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#E6AD49\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#C54E32\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#387B77\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#243238\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#E6AD49\" class=\"bit\"/><rect x=\"-4\" y=\"-8\" width=\"8\" height=\"16\" rx=\"1\" fill=\"#C54E32\" class=\"bit\"/><path d=\"M82 294L117 246L141 261L108 311Z\" fill=\"#C54E32\" stroke=\"#243238\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M559 294L526 246L502 261L535 311Z\" fill=\"#387B77\" stroke=\"#243238\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></svg>",
  "draw": "const lt = cm.localTime;\nroot.querySelectorAll('.bit').forEach((bit, i) => {\n  const left = i % 2 === 0;\n  const launch = (left ? 0.36 : 0.74) + Math.floor(i / 2) * 0.055;\n  const age = Math.max(0, lt - launch);\n  const vy = 245 + (i * 37) % 115;\n  const gravity = 360;\n  const landing = (vy + Math.sqrt(vy * vy + 2 * gravity * 47)) / gravity;\n  const flight = Math.min(age, landing);\n  const x = (left ? 131 : 510) + (left ? 1 : -1) * (63 + i * 29 % 95) * flight;\n  const y = 251 - vy * flight + gravity * flight * flight / 2;\n  const rotation = i * 43 + flight * (i % 3 === 0 ? -210 : 180);\n  bit.setAttribute('transform', `translate(${x} ${y}) rotate(${rotation})`);\n  bit.setAttribute('opacity', lt >= launch ? 1 : 0);\n});"
}
```

### G16 · Parallax · 分层视差

列车窗外由山脊、林带与近处栏杆组成。横移时三层分别向左移动 36、102、236 像素。太阳固定，比较同一根栏杆越过树木的距离即可辨别深度。

```json
{
  "id": "g16",
  "name": "分层视差",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 5,
      "label": "开始横移"
    },
    {
      "frame": 53,
      "label": "栏杆掠过林带"
    },
    {
      "frame": 104,
      "label": "远近三层落定"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><circle cx=\"477\" cy=\"92\" r=\"40\" fill=\"#E6AD49\" /><g class=\"ridge\"><path d=\"M-55 222L51 160L115 190L225 99L312 188L414 141L491 197L606 129L733 208V360H-55Z\" fill=\"#B3C6B7\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g><g class=\"grove\"><path d=\"M-10 290Q140 237 264 273T541 258T842 267V364H-10Z\" fill=\"#516D60\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M80 265v-37m0 -10l-16 30h32Z\" fill=\"#387B77\" stroke=\"#387B77\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M122 260v-32m0 -10l-16 25h32Z\" fill=\"#387B77\" stroke=\"#387B77\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M381 273v-45m0 -10l-16 38h32Z\" fill=\"#387B77\" stroke=\"#387B77\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M430 260v-32m0 -10l-16 25h32Z\" fill=\"#387B77\" stroke=\"#387B77\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M651 265v-37m0 -10l-16 30h32Z\" fill=\"#387B77\" stroke=\"#387B77\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M710 269v-41m0 -10l-16 34h32Z\" fill=\"#387B77\" stroke=\"#387B77\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g><g class=\"fence\"><path d=\"M-100 282L1020 282M-100 309L1020 309\" fill=\"none\" stroke=\"#243238\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"-30\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"55\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"140\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"225\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"310\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"395\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"480\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"565\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"650\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"735\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"820\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"905\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /><rect x=\"990\" y=\"259\" width=\"13\" height=\"101\" rx=\"3\" fill=\"#243238\" /></g></svg>",
  "draw": "const lt = cm.localTime;\nconst pan = cm.segment(lt, 0.15, 3.3, cm.ease.power2InOut);\n[['.ridge',36],['.grove',102],['.fence',236]].forEach(([selector, distance]) => {\n  root.querySelector(selector).setAttribute('transform', `translate(${-distance * pan} 0)`);\n});"
}
```
