# 图形动效一 · 入场与文字

需要控制观众先看见哪个元素、如何读出一行字时，按主体和阅读顺序选用下列配方。 原型时长 4 秒，30 fps，画布 640 × 360。每段 JSON 是可直接传给 `video_motion_object` 的 `object` 字段。示例中的图形、文字与数字均可替换，时间按本幕局部秒数计算。

### G01 · Pop-in · 弹入

按下收藏时，把书签图标从装订十字线中心弹出。0.4 秒起缩放，越过原尺寸后收住。右上角的小勾迟约一秒到达，两次弹跳共用中心锚点的逻辑，各自落位。

```json
{
  "id": "g01",
  "name": "弹入",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 12,
      "label": "书签弹入"
    },
    {
      "frame": 44,
      "label": "勾选标记跟进"
    },
    {
      "frame": 69,
      "label": "状态落定"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><path d=\"M208 80h20m-10 -10v20 M412 80h20m-10 -10v20 M208 280h20m-10 -10v20 M412 280h20m-10 -10v20\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><g class=\"mark\"><rect x=\"-78\" y=\"-78\" width=\"156\" height=\"156\" rx=\"30\" fill=\"#387B77\" /><path d=\"M-28 -45H28V45L0 27L-28 45Z\" fill=\"#FFFAED\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g><g class=\"badge\"><circle cx=\"0\" cy=\"0\" r=\"28\" fill=\"#C54E32\" /><path d=\"M-12 0L-3 9L13 -10\" fill=\"none\" stroke=\"#FFFAED\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g></svg>",
  "draw": "const lt = cm.localTime;\nconst icon = cm.segment(lt, 0.4, 1.55, cm.ease.backOut);\nconst badge = cm.segment(lt, 1.45, 0.85, cm.ease.backOut);\nroot.querySelector('.mark').setAttribute('transform', `translate(320 180) scale(${icon})`);\nroot.querySelector('.badge').setAttribute('transform', `translate(390 108) scale(${badge})`);"
}
```

### G02 · Stagger · 错峰入场

展示六条样张的用墨柱。每隔 0.36 秒启动一条，全部沿同一基线长高。检查中间帧能同时看到已长满、半高和未启动的柱，定格时保留各柱原始比例。

```json
{
  "id": "g02",
  "name": "错峰入场",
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
      "label": "第一张样张"
    },
    {
      "frame": 41,
      "label": "第四柱起势"
    },
    {
      "frame": 92,
      "label": "六柱可比"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><text x=\"72\" y=\"54\" fill=\"#243238\" text-anchor=\"start\" font-size=\"30\" font-weight=\"700\" >样张用墨</text><path d=\"M72 107H574\" fill=\"none\" stroke=\"#E6DBCA\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M72 170H574\" fill=\"none\" stroke=\"#E6DBCA\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M72 233H574\" fill=\"none\" stroke=\"#E6DBCA\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"96\" y=\"-72\" width=\"48\" height=\"72\" rx=\"5\" fill=\"#387B77\" class=\"bar\"/><rect x=\"174\" y=\"-128\" width=\"48\" height=\"128\" rx=\"5\" fill=\"#387B77\" class=\"bar\"/><rect x=\"252\" y=\"-94\" width=\"48\" height=\"94\" rx=\"5\" fill=\"#387B77\" class=\"bar\"/><rect x=\"330\" y=\"-182\" width=\"48\" height=\"182\" rx=\"5\" fill=\"#C54E32\" class=\"bar\"/><rect x=\"408\" y=\"-150\" width=\"48\" height=\"150\" rx=\"5\" fill=\"#C54E32\" class=\"bar\"/><rect x=\"486\" y=\"-206\" width=\"48\" height=\"206\" rx=\"5\" fill=\"#C54E32\" class=\"bar\"/><path d=\"M72 292H574\" fill=\"none\" stroke=\"#243238\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></svg>",
  "draw": "const lt = cm.localTime;\nroot.querySelectorAll('.bar').forEach((bar, i) => {\n  const growth = cm.stagger(lt, i, 0.3, 0.36, 0.96, cm.ease.power2InOut);\n  bar.setAttribute('transform', `translate(0 292) scale(1 ${growth})`);\n});"
}
```

### G03 · Burst · 放射迸发

用于一次点赞触发。心形先空心待点，1.2 秒时填色并发出一圈短射线。射线从心形边缘向外伸展、缩短、消失，最后只保留亮起的心。

```json
{
  "id": "g03",
  "name": "放射迸发",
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
      "label": "点赞触发"
    },
    {
      "frame": 54,
      "label": "射线向外扩散"
    },
    {
      "frame": 77,
      "label": "只留心形"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><rect x=\"188\" y=\"55\" width=\"264\" height=\"250\" rx=\"28\" fill=\"#FFFAED\" /><path d=\"M178 55h20m-10 -10v20 M442 55h20m-10 -10v20 M178 305h20m-10 -10v20 M442 305h20m-10 -10v20\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><g transform=\"translate(320 180)\"><path d=\"M0 42C-16 29 -61 1 -54 -25C-47 -53 -11 -53 0 -29C12 -54 48 -52 54 -25C61 2 16 29 0 42Z\" fill=\"none\" stroke=\"#C54E32\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"heart\"/></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#C54E32\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#E6AD49\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#C54E32\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#E6AD49\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#C54E32\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#E6AD49\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#C54E32\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#E6AD49\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#C54E32\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#E6AD49\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#C54E32\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g><g class=\"ray\"><path d=\"M0 0V-20\" fill=\"none\" stroke=\"#E6AD49\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"-28\" r=\"4\" fill=\"#E6AD49\" /></g></svg>",
  "draw": "const lt = cm.localTime;\nconst hit = cm.segment(lt, 1.2, 0.25, cm.ease.linear);\nconst travel = cm.segment(lt, 1.2, 1.25, cm.ease.power3Out);\nconst vanish = cm.segment(lt, 1.95, 0.6, cm.ease.linear);\nroot.querySelector('.heart').setAttribute('fill', hit > 0 ? '#C54E32' : 'none');\nroot.querySelectorAll('.ray').forEach((ray, i) => {\n  ray.setAttribute('transform', `translate(320 180) rotate(${30 * i}) translate(0 ${-48 - 70 * travel}) scale(1 ${(0.35 + travel) * (1 - vanish)})`);\n  ray.setAttribute('opacity', hit * (1 - vanish));\n});"
}
```

### G04 · Line draw · 路径描画

按路线出发的顺序解释山口位置。路线按真实弧长在 2.6 秒内绘出，笔尖始终贴着线端走弯道。终点旗固定在原处，笔尖抵达旗脚后停住。

```json
{
  "id": "g04",
  "name": "路径描画",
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
      "label": "出发"
    },
    {
      "frame": 53,
      "label": "描过山谷"
    },
    {
      "frame": 87,
      "label": "抵达旗脚"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><path d=\"M0 220L105 103L166 181L272 72L375 193L470 104L640 242V360H0Z\" fill=\"#E6DBCA\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M0 276L121 175L241 283L330 177L476 272L582 188L640 241V360H0Z\" fill=\"#C7D7C9\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M89 270C154 270 155 154 230 171S306 273 366 185S453 81 535 99\" fill=\"none\" stroke=\"#FFFAED\" stroke-width=\"10\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M89 270C154 270 155 154 230 171S306 273 366 185S453 81 535 99\" fill=\"none\" stroke=\"#387B77\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"route\"/><circle cx=\"89\" cy=\"270\" r=\"9\" fill=\"#243238\" /><path d=\"M535 99V52L564 63L536 74\" fill=\"#E6AD49\" stroke=\"#243238\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"0\" cy=\"0\" r=\"8\" fill=\"#C54E32\" class=\"tip\"/></svg>",
  "draw": "const lt = cm.localTime;\nconst progress = cm.segment(lt, 0.3, 2.6, cm.ease.power2InOut);\nconst route = root.querySelector('.route');\ncm.drawPath(route, progress);\nconst tip = route.getPointAtLength(route.getTotalLength() * progress);\nroot.querySelector('.tip').setAttribute('transform', `translate(${tip.x} ${tip.y})`);"
}
```

### G05 · Mask reveal · 遮罩揭字

在海报开印的重音上揭出主标题。矩形裁切区的位置固定，四个字整体从下缘升起 88 像素。中途能见到字的上半截，基线下方始终干净。

```json
{
  "id": "g05",
  "name": "遮罩揭字",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 17,
      "label": "从裁口起字"
    },
    {
      "frame": 47,
      "label": "字形通过裁口"
    },
    {
      "frame": 77,
      "label": "整行可读"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><path d=\"M52 82h20m-10 -10v20 M568 82h20m-10 -10v20 M52 278h20m-10 -10v20 M568 278h20m-10 -10v20\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><text x=\"85\" y=\"125\" fill=\"#387B77\" text-anchor=\"start\" font-size=\"29\" font-weight=\"700\" >周末展览</text><path d=\"M84 230H556\" fill=\"none\" stroke=\"#C54E32\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><defs><clipPath id=\"g05-window\"><rect x=\"80\" y=\"136\" width=\"480\" height=\"92\" rx=\"0\" fill=\"#FFFAED\" /></clipPath></defs><g clip-path=\"url(#g05-window)\"><text x=\"84\" y=\"212\" fill=\"#243238\" text-anchor=\"start\" font-size=\"76\" font-weight=\"700\" class=\"headline\">开版印刷</text></g></svg>",
  "draw": "const lt = cm.localTime;\nconst reveal = cm.segment(lt, 0.55, 2, cm.ease.power2InOut);\nroot.querySelector('.headline').setAttribute('transform', `translate(0 ${88 * (1 - reveal)})`);"
}
```

### G06 · Typewriter · 逐字打出

在打标机的纸带上输入 PROOF READY。每 0.19 秒增加一个字符，光标只按等宽步长前进。整行完成时，右侧状态灯点亮，光标停在末字后面。

```json
{
  "id": "g06",
  "name": "逐字打出",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 14,
      "label": "第一字"
    },
    {
      "frame": 48,
      "label": "纸带续打"
    },
    {
      "frame": 71,
      "label": "状态灯亮"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#243840\" /><rect x=\"56\" y=\"98\" width=\"528\" height=\"165\" rx=\"18\" fill=\"#45606A\" /><rect x=\"72\" y=\"112\" width=\"496\" height=\"137\" rx=\"11\" fill=\"#FFFAED\" /><rect x=\"73\" y=\"112\" width=\"14\" height=\"137\" rx=\"4\" fill=\"#E6AD49\" /><text x=\"108\" y=\"194\" fill=\"#243238\" text-anchor=\"start\" font-size=\"44\" font-weight=\"700\" class=\"typed\" style=\"font-family:monospace;font-variant-ligatures:none\"></text><rect x=\"0\" y=\"151\" width=\"4\" height=\"51\" rx=\"0\" fill=\"#C54E32\" class=\"cursor\"/><circle cx=\"530\" cy=\"180\" r=\"11\" fill=\"#8D9A93\" class=\"lamp\"/></svg>",
  "draw": "const lt = cm.localTime;\nconst message = 'PROOF READY';\nconst count = Math.min(message.length, Math.max(0, Math.floor((lt - 0.27) / 0.19)));\nconst typed = root.querySelector('.typed');\ntyped.textContent = message.slice(0, count);\nconst cursor = root.querySelector('.cursor');\ncursor.setAttribute('x', 110 + typed.getComputedTextLength());\ncursor.setAttribute('opacity', count === message.length || Math.floor(lt * 3) % 2 === 0 ? 1 : 0.25);\nroot.querySelector('.lamp').setAttribute('fill', count === message.length ? '#387B77' : '#A09E93');"
}
```

### G07 · Count-up · 数字递增

展示印刷批次的示范张数。0.35 秒启动计数，数字与纸堆高度按同一进度增长，末段锁定 240 张并留给观众阅读。制作实片时把终值和单位换成已查证的业务数据。

```json
{
  "id": "g07",
  "name": "数字递增",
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
      "label": "开始计数"
    },
    {
      "frame": 48,
      "label": "数值与纸堆同步"
    },
    {
      "frame": 84,
      "label": "准确终值"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><text x=\"70\" y=\"82\" fill=\"#387B77\" text-anchor=\"start\" font-size=\"30\" font-weight=\"700\" >本批印量</text><text x=\"277\" y=\"216\" fill=\"#243238\" text-anchor=\"end\" font-size=\"108\" font-weight=\"700\" class=\"total\" style=\"font-variant-numeric:tabular-nums\">0</text><text x=\"290\" y=\"212\" fill=\"#243238\" text-anchor=\"start\" font-size=\"34\" font-weight=\"700\" >张</text><path d=\"M61 272H578\" fill=\"none\" stroke=\"#243238\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M370 263l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 258l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 253l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 248l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 243l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 238l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 233l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 228l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 223l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 218l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 213l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 208l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 203l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 198l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 193l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 188l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 183l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/><path d=\"M370 178l54 -16l119 0l-54 16Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"sheet\"/></svg>",
  "draw": "const lt = cm.localTime;\nconst total = 240;\nconst label = root.querySelector('.total');\ncm.counter(label, 0, total, lt, 0.35, 2.45, Math.round, cm.ease.power2InOut);\nconst sheets = root.querySelectorAll('.sheet');\nconst visible = Math.ceil(Number(label.textContent) / total * sheets.length);\nsheets.forEach((sheet, i) => sheet.setAttribute('opacity', i < visible ? 1 : 0));"
}
```

### G08 · Kinetic typography · 语义动态排版

让“拉长”“弹起”“落下”本身表演口令。第一词以左边为轴拉宽，第二词走抛物线弹起，第三词从上方落地。三个词依次受力，最后能在同一条水平线上读全。

```json
{
  "id": "g08",
  "name": "语义动态排版",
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
      "label": "拉长"
    },
    {
      "frame": 53,
      "label": "弹起到顶"
    },
    {
      "frame": 94,
      "label": "落下着地"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><path d=\"M60 239H580\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><g class=\"stretch\"><text x=\"0\" y=\"0\" fill=\"#387B77\" text-anchor=\"start\" font-size=\"47\" font-weight=\"700\" >拉长</text></g><g class=\"hop\"><text x=\"0\" y=\"0\" fill=\"#C54E32\" text-anchor=\"middle\" font-size=\"47\" font-weight=\"700\" >弹起</text></g><g class=\"drop\"><text x=\"0\" y=\"0\" fill=\"#243238\" text-anchor=\"middle\" font-size=\"47\" font-weight=\"700\" >落下</text></g></svg>",
  "draw": "const lt = cm.localTime;\nconst stretch = cm.segment(lt, 0.26, 0.94, cm.ease.power2InOut);\nconst jump = cm.segment(lt, 1.04, 1.55, cm.ease.linear);\nconst fall = cm.segment(lt, 2.15, 0.98, cm.ease.power3In);\nroot.querySelector('.stretch').setAttribute('transform', `translate(66 224) scale(${0.72 + 0.92 * stretch} 1)`);\nroot.querySelector('.hop').setAttribute('transform', `translate(326 ${224 - 98 * Math.sin(Math.PI * jump)})`);\nroot.querySelector('.drop').setAttribute('transform', `translate(504 ${94 + 130 * fall})`);"
}
```
