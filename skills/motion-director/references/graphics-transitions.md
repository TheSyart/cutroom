# 图形动效三 · 转场与强调

前三个配方共用同一组昼夜灯塔底图，方便单独比较遮罩、实体遮挡和液态前缘。后五个配方用具体物体呈现穿越、翻面与表面效果。 原型时长 4 秒，30 fps，画布 640 × 360。每段 JSON 是可直接传给 `video_motion_object` 的 `object` 字段。示例中的图形、文字与数字均可替换，时间按本幕局部秒数计算。

### G17 · Mask transition · 遮罩转场

让灯塔先入夜，随后带出整片海湾。以灯室为圆心，半径由 0 增到 500 像素，新景只在圆窗内可见。昼夜海岸线对齐，中间帧清楚保留两种天空与无色遮罩边缘。

```json
{
  "id": "g17",
  "name": "遮罩转场",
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
      "label": "灯室开启圆窗"
    },
    {
      "frame": 52,
      "label": "圆内入夜"
    },
    {
      "frame": 87,
      "label": "全景入夜"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F2DAB5\" /><circle cx=\"125\" cy=\"93\" r=\"38\" fill=\"#D88148\" /><path d=\"M62 134H179M190 89H230\" fill=\"none\" stroke=\"#E8CAAB\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"0\" y=\"218\" width=\"640\" height=\"142\" rx=\"0\" fill=\"#9BBDB5\" /><path d=\"M0 252L88 245L145 257L238 232L346 221L401 203L464 221L539 228L640 223V360H0Z\" fill=\"#506A61\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M362 217L375 143H401L415 217Z\" fill=\"#F8F0D9\" stroke=\"#243238\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M371 164H405L408 185H368Z\" fill=\"#C54E32\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"373\" y=\"123\" width=\"30\" height=\"20\" rx=\"0\" fill=\"#D88148\" stroke=\"#243238\" stroke-width=\"3\"/><path d=\"M368 124L388 108L408 124Z\" fill=\"#243238\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M370 147H405\" fill=\"none\" stroke=\"#243238\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M43 282H106M173 269H217M506 287H568\" fill=\"none\" stroke=\"#ABC5B7\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><defs><clipPath id=\"g17-iris\"><circle cx=\"388\" cy=\"134\" r=\"0\" fill=\"#FFFAED\" class=\"iris\"/></clipPath></defs><g clip-path=\"url(#g17-iris)\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#233A48\" /><path d=\"M122 65A33 33 0 1 0 160 102A34 34 0 0 1 122 65Z\" fill=\"#E9CE87\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"68\" cy=\"119\" r=\"2\" fill=\"#ECDCAD\" /><circle cx=\"208\" cy=\"62\" r=\"3\" fill=\"#ECDCAD\" /><circle cx=\"284\" cy=\"133\" r=\"2\" fill=\"#ECDCAD\" /><circle cx=\"518\" cy=\"49\" r=\"3\" fill=\"#ECDCAD\" /><circle cx=\"543\" cy=\"111\" r=\"2\" fill=\"#ECDCAD\" /><circle cx=\"593\" cy=\"81\" r=\"3\" fill=\"#ECDCAD\" /><path d=\"M394 131L568 102L640 87V143L397 138Z\" fill=\"#C5A771\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" opacity=\".38\"/><rect x=\"0\" y=\"218\" width=\"640\" height=\"142\" rx=\"0\" fill=\"#375564\" /><path d=\"M0 252L88 245L145 257L238 232L346 221L401 203L464 221L539 228L640 223V360H0Z\" fill=\"#243238\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M362 217L375 143H401L415 217Z\" fill=\"#D2C4A2\" stroke=\"#243238\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M371 164H405L408 185H368Z\" fill=\"#785D54\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"373\" y=\"123\" width=\"30\" height=\"20\" rx=\"0\" fill=\"#E9CE87\" stroke=\"#243238\" stroke-width=\"3\"/><path d=\"M368 124L388 108L408 124Z\" fill=\"#243238\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M370 147H405\" fill=\"none\" stroke=\"#243238\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M43 282H106M173 269H217M506 287H568\" fill=\"none\" stroke=\"#79968D\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g></svg>",
  "draw": "const lt = cm.localTime;\nconst open = cm.segment(lt, 0.4, 2.5, cm.ease.power2InOut);\nroot.querySelector('.iris').setAttribute('r', 500 * open);"
}
```

### G18 · Shape transition · 色块转场

用四块不透明印版遮住昼景。色块依次从上方压入，完全覆盖时换成夜景，再按同方向离开。逐帧检查全遮帧，不能看到昼夜两张底图直接跳切。

```json
{
  "id": "g18",
  "name": "色块转场",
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
      "label": "印版压入"
    },
    {
      "frame": 52,
      "label": "完全遮住旧景"
    },
    {
      "frame": 55,
      "label": "遮挡下换景"
    },
    {
      "frame": 99,
      "label": "色块移出"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><g class=\"day\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F2DAB5\" /><circle cx=\"125\" cy=\"93\" r=\"38\" fill=\"#D88148\" /><path d=\"M62 134H179M190 89H230\" fill=\"none\" stroke=\"#E8CAAB\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"0\" y=\"218\" width=\"640\" height=\"142\" rx=\"0\" fill=\"#9BBDB5\" /><path d=\"M0 252L88 245L145 257L238 232L346 221L401 203L464 221L539 228L640 223V360H0Z\" fill=\"#506A61\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M362 217L375 143H401L415 217Z\" fill=\"#F8F0D9\" stroke=\"#243238\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M371 164H405L408 185H368Z\" fill=\"#C54E32\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"373\" y=\"123\" width=\"30\" height=\"20\" rx=\"0\" fill=\"#D88148\" stroke=\"#243238\" stroke-width=\"3\"/><path d=\"M368 124L388 108L408 124Z\" fill=\"#243238\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M370 147H405\" fill=\"none\" stroke=\"#243238\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M43 282H106M173 269H217M506 287H568\" fill=\"none\" stroke=\"#ABC5B7\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g><g class=\"night\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#233A48\" /><path d=\"M122 65A33 33 0 1 0 160 102A34 34 0 0 1 122 65Z\" fill=\"#E9CE87\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"68\" cy=\"119\" r=\"2\" fill=\"#ECDCAD\" /><circle cx=\"208\" cy=\"62\" r=\"3\" fill=\"#ECDCAD\" /><circle cx=\"284\" cy=\"133\" r=\"2\" fill=\"#ECDCAD\" /><circle cx=\"518\" cy=\"49\" r=\"3\" fill=\"#ECDCAD\" /><circle cx=\"543\" cy=\"111\" r=\"2\" fill=\"#ECDCAD\" /><circle cx=\"593\" cy=\"81\" r=\"3\" fill=\"#ECDCAD\" /><path d=\"M394 131L568 102L640 87V143L397 138Z\" fill=\"#C5A771\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" opacity=\".38\"/><rect x=\"0\" y=\"218\" width=\"640\" height=\"142\" rx=\"0\" fill=\"#375564\" /><path d=\"M0 252L88 245L145 257L238 232L346 221L401 203L464 221L539 228L640 223V360H0Z\" fill=\"#243238\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M362 217L375 143H401L415 217Z\" fill=\"#D2C4A2\" stroke=\"#243238\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M371 164H405L408 185H368Z\" fill=\"#785D54\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"373\" y=\"123\" width=\"30\" height=\"20\" rx=\"0\" fill=\"#E9CE87\" stroke=\"#243238\" stroke-width=\"3\"/><path d=\"M368 124L388 108L408 124Z\" fill=\"#243238\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M370 147H405\" fill=\"none\" stroke=\"#243238\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M43 282H106M173 269H217M506 287H568\" fill=\"none\" stroke=\"#79968D\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g><rect x=\"-1\" y=\"-365\" width=\"162\" height=\"366\" rx=\"0\" fill=\"#387B77\" class=\"panel\"/><rect x=\"159\" y=\"-365\" width=\"162\" height=\"366\" rx=\"0\" fill=\"#487F74\" class=\"panel\"/><rect x=\"319\" y=\"-365\" width=\"162\" height=\"366\" rx=\"0\" fill=\"#387B77\" class=\"panel\"/><rect x=\"479\" y=\"-365\" width=\"162\" height=\"366\" rx=\"0\" fill=\"#487F74\" class=\"panel\"/></svg>",
  "draw": "const lt = cm.localTime;\nconst night = lt >= 1.83;\nroot.querySelector('.day').setAttribute('opacity', night ? 0 : 1);\nroot.querySelector('.night').setAttribute('opacity', night ? 1 : 0);\nroot.querySelectorAll('.panel').forEach((band, i) => {\n  const cover = cm.stagger(lt, i, 0.25, 0.14, 1.0, cm.ease.power2InOut);\n  const leave = cm.stagger(lt, i, 1.94, 0.14, 0.94, cm.ease.power2InOut);\n  band.setAttribute('transform', `translate(0 ${364 * cover + 365 * leave})`);\n});"
}
```

### G19 · Liquid transition · 液态转场

让夜景从天空像印油一样流下来。用三段深浅不同的贝塞尔曲线做同一条前缘，先吞没灯室，再没过岩岸。中途能看到相连的墨舌和细亮边，下一张底图始终在前缘上方。

```json
{
  "id": "g19",
  "name": "液态转场",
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
      "label": "墨面流入"
    },
    {
      "frame": 54,
      "label": "墨舌越过灯室"
    },
    {
      "frame": 94,
      "label": "覆盖海岸"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F2DAB5\" /><circle cx=\"125\" cy=\"93\" r=\"38\" fill=\"#D88148\" /><path d=\"M62 134H179M190 89H230\" fill=\"none\" stroke=\"#E8CAAB\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"0\" y=\"218\" width=\"640\" height=\"142\" rx=\"0\" fill=\"#9BBDB5\" /><path d=\"M0 252L88 245L145 257L238 232L346 221L401 203L464 221L539 228L640 223V360H0Z\" fill=\"#506A61\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M362 217L375 143H401L415 217Z\" fill=\"#F8F0D9\" stroke=\"#243238\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M371 164H405L408 185H368Z\" fill=\"#C54E32\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"373\" y=\"123\" width=\"30\" height=\"20\" rx=\"0\" fill=\"#D88148\" stroke=\"#243238\" stroke-width=\"3\"/><path d=\"M368 124L388 108L408 124Z\" fill=\"#243238\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M370 147H405\" fill=\"none\" stroke=\"#243238\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M43 282H106M173 269H217M506 287H568\" fill=\"none\" stroke=\"#ABC5B7\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><defs><clipPath id=\"g19-flow\"><path d=\"\" fill=\"#FFFAED\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"fill-window\"/></clipPath></defs><g clip-path=\"url(#g19-flow)\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#233A48\" /><path d=\"M122 65A33 33 0 1 0 160 102A34 34 0 0 1 122 65Z\" fill=\"#E9CE87\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><circle cx=\"68\" cy=\"119\" r=\"2\" fill=\"#ECDCAD\" /><circle cx=\"208\" cy=\"62\" r=\"3\" fill=\"#ECDCAD\" /><circle cx=\"284\" cy=\"133\" r=\"2\" fill=\"#ECDCAD\" /><circle cx=\"518\" cy=\"49\" r=\"3\" fill=\"#ECDCAD\" /><circle cx=\"543\" cy=\"111\" r=\"2\" fill=\"#ECDCAD\" /><circle cx=\"593\" cy=\"81\" r=\"3\" fill=\"#ECDCAD\" /><path d=\"M394 131L568 102L640 87V143L397 138Z\" fill=\"#C5A771\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" opacity=\".38\"/><rect x=\"0\" y=\"218\" width=\"640\" height=\"142\" rx=\"0\" fill=\"#375564\" /><path d=\"M0 252L88 245L145 257L238 232L346 221L401 203L464 221L539 228L640 223V360H0Z\" fill=\"#243238\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M362 217L375 143H401L415 217Z\" fill=\"#D2C4A2\" stroke=\"#243238\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M371 164H405L408 185H368Z\" fill=\"#785D54\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"373\" y=\"123\" width=\"30\" height=\"20\" rx=\"0\" fill=\"#E9CE87\" stroke=\"#243238\" stroke-width=\"3\"/><path d=\"M368 124L388 108L408 124Z\" fill=\"#243238\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M370 147H405\" fill=\"none\" stroke=\"#243238\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M43 282H106M173 269H217M506 287H568\" fill=\"none\" stroke=\"#79968D\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g><path d=\"\" fill=\"none\" stroke=\"#98A698\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lip\"/></svg>",
  "draw": "const lt = cm.localTime;\nconst flow = cm.segment(lt, 0.28, 2.85, cm.ease.power2InOut);\nconst y = -142 + 591 * flow;\nconst tongue = 36 + 48 * Math.sin(Math.PI * flow);\nconst front = `M-10 ${y} C62 ${y - 42} 74 ${y + tongue} 126 ${y + tongue} S169 ${y - 34} 231 ${y + 2} S305 ${y + 2 * tongue} 373 ${y + tongue} S441 ${y - 38} 498 ${y} S600 ${y + tongue} 650 ${y + 7}`;\nroot.querySelector('.fill-window').setAttribute('d', front + 'V-200H-10Z');\nroot.querySelector('.lip').setAttribute('d', front);"
}
```

### G20 · Zoom through · 穿越推镜

从相机外壳推进镜筒，穿过镜孔，最后抵达相机拍摄的海湾。近处镜圈先扩出画面，孔内照片也在放大。停在中段应看见多层镜圈从边缘掠过，最后整屏只剩海湾。

```json
{
  "id": "g20",
  "name": "穿越推镜",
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
      "label": "对准镜筒"
    },
    {
      "frame": 55,
      "label": "进入孔口"
    },
    {
      "frame": 90,
      "label": "抵达海湾"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><g class=\"photo\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F2DAB5\" /><circle cx=\"125\" cy=\"93\" r=\"38\" fill=\"#D88148\" /><path d=\"M62 134H179M190 89H230\" fill=\"none\" stroke=\"#E8CAAB\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"0\" y=\"218\" width=\"640\" height=\"142\" rx=\"0\" fill=\"#9BBDB5\" /><path d=\"M0 252L88 245L145 257L238 232L346 221L401 203L464 221L539 228L640 223V360H0Z\" fill=\"#506A61\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M362 217L375 143H401L415 217Z\" fill=\"#F8F0D9\" stroke=\"#243238\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M371 164H405L408 185H368Z\" fill=\"#C54E32\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"373\" y=\"123\" width=\"30\" height=\"20\" rx=\"0\" fill=\"#D88148\" stroke=\"#243238\" stroke-width=\"3\"/><path d=\"M368 124L388 108L408 124Z\" fill=\"#243238\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M370 147H405\" fill=\"none\" stroke=\"#243238\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M43 282H106M173 269H217M506 287H568\" fill=\"none\" stroke=\"#ABC5B7\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g><defs><mask id=\"g20-hole\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"640\" height=\"360\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"white\" /><circle cx=\"349\" cy=\"189\" r=\"31\" fill=\"black\" /></mask></defs><g class=\"camera\"><g mask=\"url(#g20-hole)\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><path d=\"M100 123H195L218 94H333L353 123H530Q548 123 548 141V257Q548 273 532 273H104Q87 273 87 257V140Q87 123 100 123Z\" fill=\"#243238\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"101\" y=\"148\" width=\"432\" height=\"97\" rx=\"8\" fill=\"#387B77\" /><rect x=\"118\" y=\"103\" width=\"53\" height=\"20\" rx=\"5\" fill=\"#C54E32\" /><rect x=\"459\" y=\"132\" width=\"48\" height=\"15\" rx=\"4\" fill=\"#FFFAED\" /><circle cx=\"349\" cy=\"189\" r=\"84\" fill=\"#243238\" /><circle cx=\"349\" cy=\"189\" r=\"70\" fill=\"#586E6C\" /><circle cx=\"349\" cy=\"189\" r=\"58\" fill=\"#243840\" /><circle cx=\"349\" cy=\"189\" r=\"44\" fill=\"#71837F\" /><circle cx=\"349\" cy=\"189\" r=\"38\" fill=\"#243238\" /></g></g></svg>",
  "draw": "const lt = cm.localTime;\nconst push = cm.segment(lt, 0.35, 2.65, cm.ease.power2InOut);\nconst near = Math.pow(15, push);\nconst far = 0.45 + 0.55 * push;\nconst scaleAtLens = (scale) => `translate(349 189) scale(${scale}) translate(-349 -189)`;\nroot.querySelector('.camera').setAttribute('transform', scaleAtLens(near));\nroot.querySelector('.photo').setAttribute('transform', scaleAtLens(far));"
}
```

### G21 · Flip · 卡片翻面

围绕检票券的竖直中轴翻面。票面宽度按角度余弦收窄，侧缘经过视线后才显示背面的“已检票”。结束时背面文字向正，前后两面不会重叠。

```json
{
  "id": "g21",
  "name": "卡片翻面",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 18,
      "label": "正面起转"
    },
    {
      "frame": 53,
      "label": "仅侧缘可见"
    },
    {
      "frame": 89,
      "label": "背面落定"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><path d=\"M155 75h20m-10 -10v20 M465 75h20m-10 -10v20 M155 285h20m-10 -10v20 M465 285h20m-10 -10v20\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><g class=\"ticket\"><g class=\"front\"><rect x=\"-128\" y=\"-78\" width=\"256\" height=\"156\" rx=\"12\" fill=\"#387B77\" /><path d=\"M-105 -50h65m-65 99H99\" fill=\"none\" stroke=\"#E6AD49\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><text x=\"0\" y=\"18\" fill=\"#FFFAED\" text-anchor=\"middle\" font-size=\"48\" font-weight=\"700\" >入场券</text></g><g class=\"back\"><rect x=\"-128\" y=\"-78\" width=\"256\" height=\"156\" rx=\"12\" fill=\"#C54E32\" /><path d=\"M-104 -52H104M-104 50H104\" fill=\"none\" stroke=\"#E6AD49\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><text x=\"0\" y=\"19\" fill=\"#FFFAED\" text-anchor=\"middle\" font-size=\"48\" font-weight=\"700\" >已检票</text></g></g><rect x=\"318\" y=\"103\" width=\"4\" height=\"154\" rx=\"2\" fill=\"#E6AD49\" class=\"edge\"/></svg>",
  "draw": "const lt = cm.localTime;\nconst turn = cm.segment(lt, 0.6, 2.35, cm.ease.power2InOut);\nconst angle = Math.PI * turn;\nconst width = Math.abs(Math.cos(angle));\nroot.querySelector('.ticket').setAttribute('transform', `translate(320 180) scale(${width} 1)`);\nroot.querySelector('.front').setAttribute('opacity', turn < 0.5 ? 1 : 0);\nroot.querySelector('.back').setAttribute('opacity', turn >= 0.5 ? 1 : 0);\nroot.querySelector('.edge').setAttribute('opacity', Math.sin(angle) ** 6);"
}
```

### G22 · Light sweep · 表面扫光

单道暖色窄光沿着黄铜标记扫过。光带只落在四条斜切金属表面，条间缝隙和台面保持原色。调整扫过时间或亮度时，仍应看见金属标记的固有颜色。

```json
{
  "id": "g22",
  "name": "表面扫光",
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
      "label": "扫光起势"
    },
    {
      "frame": 55,
      "label": "扫过中心切面"
    },
    {
      "frame": 98,
      "label": "金属回到原色"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#243840\" /><defs><clipPath id=\"g22-metal\"><path d=\"M162 235L226 115H271L207 235ZM233 235L297 115H342L278 235ZM304 235L368 115H413L349 235ZM375 235L439 115H484L420 235Z\" fill=\"#E6AD49\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></clipPath><linearGradient id=\"g22-light\"><stop stop-color=\"#FFF1C6\" stop-opacity=\"0\"/><stop offset=\".5\" stop-color=\"#FFF1C6\" stop-opacity=\".90\"/><stop offset=\"1\" stop-color=\"#FFF1C6\" stop-opacity=\"0\"/></linearGradient></defs><path d=\"M162 235L226 115H271L207 235ZM233 235L297 115H342L278 235ZM304 235L368 115H413L349 235ZM375 235L439 115H484L420 235Z\" fill=\"#E6AD49\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><g clip-path=\"url(#g22-metal)\"><g class=\"beam\"><path d=\"M-70 85H-8L-76 268H-138Z\" fill=\"url(#g22-light)\" stroke=\"none\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g></g></svg>",
  "draw": "const lt = cm.localTime;\nconst sweep = cm.segment(lt, 0, 3.75, cm.ease.linear);\nroot.querySelector('.beam').setAttribute('transform', `translate(${195 + 445 * sweep} 0)`);"
}
```

### G23 · Glitch · 信号错位

将接收器上的 SIGNAL 分成四条可错位的水平扫描带。仅在 0.72–1.12 秒和 2.56–2.98 秒两段时间偏移字片与色边。底色不闪烁，动作后四条扫描带准确复位。

```json
{
  "id": "g23",
  "name": "信号错位",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 22,
      "label": "第一段行错位"
    },
    {
      "frame": 34,
      "label": "行对齐"
    },
    {
      "frame": 83,
      "label": "第二段色散峰值"
    },
    {
      "frame": 90,
      "label": "信号恢复"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#243840\" /><path d=\"M57 83h20m-10 -10v20 M563 83h20m-10 -10v20 M57 273h20m-10 -10v20 M563 273h20m-10 -10v20\" fill=\"none\" stroke=\"#8D9A93\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><defs><clipPath id=\"g23-row0\"><rect x=\"60\" y=\"115\" width=\"520\" height=\"25\" rx=\"0\" fill=\"#FFFAED\" /></clipPath><clipPath id=\"g23-row1\"><rect x=\"60\" y=\"140\" width=\"520\" height=\"25\" rx=\"0\" fill=\"#FFFAED\" /></clipPath><clipPath id=\"g23-row2\"><rect x=\"60\" y=\"165\" width=\"520\" height=\"25\" rx=\"0\" fill=\"#FFFAED\" /></clipPath><clipPath id=\"g23-row3\"><rect x=\"60\" y=\"190\" width=\"520\" height=\"25\" rx=\"0\" fill=\"#FFFAED\" /></clipPath></defs><g clip-path=\"url(#g23-row0)\"><g class=\"strip\"><text x=\"320\" y=\"207\" fill=\"#C54E32\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" class=\"red\">SIGNAL</text><text x=\"320\" y=\"207\" fill=\"#387B77\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" class=\"cyan\">SIGNAL</text><text x=\"320\" y=\"207\" fill=\"#FFFAED\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" >SIGNAL</text></g></g><g clip-path=\"url(#g23-row1)\"><g class=\"strip\"><text x=\"320\" y=\"207\" fill=\"#C54E32\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" class=\"red\">SIGNAL</text><text x=\"320\" y=\"207\" fill=\"#387B77\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" class=\"cyan\">SIGNAL</text><text x=\"320\" y=\"207\" fill=\"#FFFAED\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" >SIGNAL</text></g></g><g clip-path=\"url(#g23-row2)\"><g class=\"strip\"><text x=\"320\" y=\"207\" fill=\"#C54E32\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" class=\"red\">SIGNAL</text><text x=\"320\" y=\"207\" fill=\"#387B77\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" class=\"cyan\">SIGNAL</text><text x=\"320\" y=\"207\" fill=\"#FFFAED\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" >SIGNAL</text></g></g><g clip-path=\"url(#g23-row3)\"><g class=\"strip\"><text x=\"320\" y=\"207\" fill=\"#C54E32\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" class=\"red\">SIGNAL</text><text x=\"320\" y=\"207\" fill=\"#387B77\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" class=\"cyan\">SIGNAL</text><text x=\"320\" y=\"207\" fill=\"#FFFAED\" text-anchor=\"middle\" font-size=\"98\" font-weight=\"700\" >SIGNAL</text></g></g></svg>",
  "draw": "const lt = cm.localTime;\nconst burst = (at, length) => {\n  const phase = cm.segment(lt, at, length, cm.ease.linear);\n  return Math.sin(Math.PI * phase) ** 2;\n};\nconst fault = burst(0.72, 0.40) - burst(2.56, 0.42);\nroot.querySelectorAll('.strip').forEach((row, i) => {\n  const dx = [-29, 17, -12, 24][i] * fault;\n  row.setAttribute('transform', `translate(${dx} 0)`);\n  row.querySelector('.red').setAttribute('transform', `translate(${8 * fault} 0)`);\n  row.querySelector('.cyan').setAttribute('transform', `translate(${-8 * fault} 0)`);\n});"
}
```

### G24 · Impact shake · 冲击震动

校样压印块下落碰到纸叠才引起震动。先看见印块与桌面的明显间距，1.70 秒接触后工作台和印块一起产生衰减的横纵位移。最后两者都回到对准的位置。

```json
{
  "id": "g24",
  "name": "冲击震动",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 16,
      "label": "压印块落下"
    },
    {
      "frame": 51,
      "label": "接触纸面"
    },
    {
      "frame": 54,
      "label": "冲击位移"
    },
    {
      "frame": 78,
      "label": "机台稳定"
    }
  ],
  "html": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"0 0 640 360\" style=\"display:block;font-family:system-ui,sans-serif\"><rect x=\"0\" y=\"0\" width=\"640\" height=\"360\" rx=\"0\" fill=\"#F4ECDD\" /><g class=\"rig\"><path d=\"M54 265H586M112 267L94 360M529 267L548 360\" fill=\"none\" stroke=\"#243238\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><rect x=\"165\" y=\"246\" width=\"310\" height=\"16\" rx=\"2\" fill=\"#E6AD49\" /><path d=\"M180 241L203 235H478L461 241Z\" fill=\"#FFFAED\" stroke=\"#243238\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><g class=\"press\"><rect x=\"-133\" y=\"-76\" width=\"266\" height=\"76\" rx=\"9\" fill=\"#243238\" /><rect x=\"-130\" y=\"-8\" width=\"260\" height=\"8\" rx=\"2\" fill=\"#C54E32\" /><text x=\"0\" y=\"-24\" fill=\"#FFFAED\" text-anchor=\"middle\" font-size=\"44\" font-weight=\"700\" >PROOF</text><path d=\"M-73 -77V-105H73V-77\" fill=\"none\" stroke=\"#243238\" stroke-width=\"13\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g></g></svg>",
  "draw": "const lt = cm.localTime;\nconst fall = cm.segment(lt, 0.53, 1.17, cm.ease.power3In);\nconst dt = Math.max(0, lt - 1.70);\nconst envelope = dt < 0.88 ? Math.exp(-3.8 * dt) * (1 - dt / 0.88) : 0;\nconst dx = 13 * Math.sin(dt * 17) * envelope;\nconst dy = 7 * Math.sin(dt * 13) * envelope;\nroot.querySelector('.press').setAttribute('transform', `translate(320 ${120 + 115 * fall})`);\nroot.querySelector('.rig').setAttribute('transform', `translate(${dx} ${dy})`);"
}
```
