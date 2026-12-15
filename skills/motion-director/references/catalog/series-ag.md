# Series A–G · Code Samples & One-Take B6 (27 Styles)

> Cutroom Sandbox Note: Adapt every recipe below to Cutroom's deterministic runtime (seeded `mulberry32`, offline `data:` CSP, zero system emojis, subtitle safe band `y <= 868px` on 16:9, and `cm.webgl` for Three.js PBR). Source attribution & free-sharing terms: `references/catalog/attribution.md`.

## Index

- `#A1` 字雨
- `#A2` 光标打字
- `#A3` 大字冲击
- `#A4` 字的隧道
- `#A5` 字散了再聚
- `#B1` 流动的丝线
- `#B2` 萤火光尘
- `#B3` 粒子聚形
- `#B4` 星空连线
- `#B5` 呼吸的圆
- `#C1` 水墨晕开
- `#C2` 一笔画
- `#C3` 心里的等高线
- `#C4` 涟漪
- `#D1` 雨窗
- `#D2` 窗光与尘
- `#D3` 雪与火星
- `#D4` 天亮
- `#E1` 极简几何
- `#E2` 剪纸层叠
- `#E3` 字符画
- `#F1` 图表生长
- `#F2` 关系图
- `#F3` 分屏对比
- `#G1` 老胶片
- `#G2` 信号故障
- `#B6` 光速穿梭·爆炸·重聚

### A1 · 字雨

#### A1 字雨

- 分类：A–G 代码样片 · A 字
- 长什么样：话像雨一样落下来，越积越多。
- 适合：被说教、重复的话、压力
- 关键词：字雨、落下、堆积

#### 风格提示词

用代码（Canvas 2D）画一段"字雨"的动画：话像雨一样落下来，越积越多。
适合讲：被说教、重复的话、压力
关键词：字雨、落下、堆积

下面是我们自己写的参考实现：一个绘制函数 S.A1(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.A1 = (c, w, h, t, s) => {
  if (!s.init) {
    s.init = 1
    s.r = rng(3)
    s.drops = []
    s.pile = []
    for (let i = 0; i < 26; i++) s.drops.push(spawn(true))
  }
  function spawn(first) {
    const r = s.r,
      base = Math.min(w, h) / 17,
      k = [0.55, 0.7, 0.9, 1.2, 1.7][Math.floor(r() * 5)]
    return {
      txt: PARENT[Math.floor(r() * PARENT.length)],
      size: base * k,
      x: r() * w * 0.92 - w * 0.04,
      y: first ? -r() * h * 1.2 : -base * 2,
      v: (h / 300) * (36 + base * k * 3.2),
    }
  }
  const dt = clamp(t - (s.lt ?? t), 0, 0.05)
  s.lt = t
  c.fillStyle = vgrad(c, h, '#0b0e15', '#050608')
  c.fillRect(0, 0, w, h)
  const ground = h - 10 - Math.min(s.pile.length, 60) * h * 0.004
  c.textBaseline = 'alphabetic'
  for (const p of s.pile) {
    c.font = `${p.size}px ${SERIF}`
    c.fillStyle = `rgba(150,164,190,${p.a})`
    c.fillText(p.txt, p.x, p.y)
  }
  for (const d of s.drops) {
    d.y += d.v * dt
    if (d.y >= ground) {
      s.pile.push({
        txt: d.txt,
        size: d.size * 0.9,
        x: d.x,
        y: ground + s.r() * 8,
        a: 0.32,
      })
      Object.assign(d, spawn(false))
    }
    c.font = `${d.size}px ${SERIF}`
    c.fillStyle = `rgba(214,224,242,${0.25 + (d.size / (Math.min(w, h) / 17)) * 0.35})`
    c.fillText(d.txt, d.x, d.y)
  }
  if (s.pile.length > 70) s.pile.splice(0, 8)
  glowDot(
    c,
    w * 0.5,
    h - 14,
    14,
    '#f1b25c',
    0.55 + 0.35 * (Math.sin(t * 5) > 0 ? 1 : 0.2),
  )
}
```

### A2 · 光标打字

#### A2 光标打字

- 分类：A–G 代码样片 · A 字
- 长什么样：黑底一个光标，一字一字打，打了又删。
- 适合：说不出口的话、心里的独白
- 关键词：打字、光标、删掉

#### 风格提示词

用代码（Canvas 2D）画一段"光标打字"的动画：黑底一个光标，一字一字打，打了又删。
适合讲：说不出口的话、心里的独白
关键词：打字、光标、删掉

下面是我们自己写的参考实现：一个绘制函数 S.A2(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.A2 = (c, w, h, t, s) => {
  if (!s.init) {
    s.init = 1
    let tt = 0,
      str = ''
    const st = [[0, '']]
    const ops = [
      ['type', '我其实一直想跟你说'],
      ['wait', 1.1],
      ['del', 6],
      ['wait', 0.5],
      ['type', '没事。'],
      ['wait', 1.6],
      ['del', 3],
      ['wait', 0.4],
      ['type', '……'],
      ['wait', 1.6],
      ['clear'],
    ]
    for (const [k, v] of ops) {
      if (k === 'type')
        for (const ch of v) {
          tt += 0.17
          str += ch
          st.push([tt, str])
        }
      else if (k === 'wait') tt += v
      else if (k === 'del')
        for (let i = 0; i < v; i++) {
          tt += 0.07
          str = str.slice(0, -1)
          st.push([tt, str])
        }
      else {
        tt += 0.4
        str = ''
        st.push([tt, str])
      }
    }
    s.st = st
    s.len = tt + 0.8
  }
  const tm = t % s.len
  let i = 0
  while (i + 1 < s.st.length && s.st[i + 1][0] <= tm) i++
  const str = s.st[i][1],
    since = tm - s.st[i][0]
  c.fillStyle = '#0b0b0c'
  c.fillRect(0, 0, w, h)
  const fs = Math.min(w / 10.5, h / 7)
  c.font = `500 ${fs}px ${SERIF}`
  c.textBaseline = 'middle'
  const x0 = w * 0.1,
    y0 = h * 0.5
  c.fillStyle = '#ece8df'
  c.fillText(str, x0, y0)
  const cx = x0 + c.measureText(str).width + fs * 0.12
  const on = since < 0.45 || Math.floor(tm * 1.8) % 2 === 0
  if (on) {
    c.fillStyle = '#f1b25c'
    c.fillRect(cx, y0 - fs * 0.55, Math.max(2, fs * 0.07), fs * 1.1)
    glowDot(c, cx, y0, fs * 0.9, '#f1b25c', 0.18)
  }
}
```

### A3 · 大字冲击

#### A3 大字冲击

- 分类：A–G 代码样片 · A 字
- 长什么样：一个词一个词砸进画面，跟着节拍。
- 适合：情绪爆发、金句、MV 副歌
- 关键词：大字、砸下来、跟节拍

#### 风格提示词

用代码（Canvas 2D）画一段"大字冲击"的动画：一个词一个词砸进画面，跟着节拍。
适合讲：情绪爆发、金句、MV 副歌
关键词：大字、砸下来、跟节拍

下面是我们自己写的参考实现：一个绘制函数 S.A3(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.A3 = (c, w, h, t, s) => {
  const L = [
    ['你', 0.17, 0.33, 0.3, 0],
    ['懂', 0.4, 0.3, 0.22, 0],
    ['什么', 0.7, 0.33, 0.17, 0],
    ['我', 0.19, 0.64, 0.2, 0],
    ['都是', 0.43, 0.62, 0.14, 0],
    ['为你好', 0.63, 0.84, 0.16, 1],
    ['听话', 0.8, 0.6, 0.13, 0],
    ['！', 0.9, 0.84, 0.22, 1],
  ]
  const beat = 0.4,
    len = L.length * beat + 1.4,
    tm = t % len,
    k = Math.floor(tm / beat),
    age = tm - k * beat
  const m = Math.min(w, h),
    hit = k < L.length ? Math.exp(-age * 9) : 0
  c.fillStyle = mixHex('#08080a', '#2a2a2e', hit * 0.5)
  c.fillRect(0, 0, w, h)
  const sx = Math.sin(t * 91) * 6 * hit,
    sy = Math.cos(t * 77) * 6 * hit
  c.save()
  c.translate(sx, sy)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (let i = 0; i <= Math.min(k, L.length - 1); i++) {
    const [txt, fx0, fy, fz, red] = L[i],
      newest = i === k,
      port = h > w,
      fx = port ? 0.5 + (fx0 - 0.5) * 0.85 : fx0
    const sc = newest ? 1 + 0.9 * Math.exp(-age * 16) : 1
    c.font = `900 ${fz * m * (port ? 0.95 : 1.45) * sc}px ${SANS}`
    c.fillStyle = red
      ? newest
        ? '#ff4a32'
        : '#a3392a'
      : newest
        ? '#ffffff'
        : '#55565c'
    c.fillText(txt, fx * w, fy * h)
  }
  c.restore()
}
```

### A4 · 字的隧道

#### A4 字的隧道

- 分类：A–G 代码样片 · A 字
- 长什么样：字排成一圈一圈，镜头往里钻。
- 适合：想不通、越想越深
- 关键词：隧道、旋转、往里钻

#### 风格提示词

用代码（Canvas 2D）画一段"字的隧道"的动画：字排成一圈一圈，镜头往里钻。
适合讲：想不通、越想越深
关键词：隧道、旋转、往里钻

下面是我们自己写的参考实现：一个绘制函数 S.A4(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.A4 = (c, w, h, t, s) => {
  c.fillStyle = '#04050a'
  c.fillRect(0, 0, w, h)
  const N = 14,
    R = Math.hypot(w, h) * 0.5,
    txt = '为什么是我为什么不能说为什么'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (let i = 0; i < N; i++) {
    const p = (i / N + t * 0.08) % 1,
      r = R * (0.03 + Math.pow(p, 2.6) * 1.6),
      a = Math.sin(Math.PI * p) * 0.9
    if (r < 3) continue
    const n = 20,
      rot = i * 0.37 + t * 0.18 * (i % 2 ? 1 : -1),
      fs = r * 0.15
    c.font = `500 ${fs}px ${SERIF}`
    c.fillStyle = `rgba(${lerp(120, 230, p)},${lerp(140, 225, p)},${lerp(200, 240, p)},${a})`
    for (let j = 0; j < n; j++) {
      const an = rot + (j / n) * TAU
      c.save()
      c.translate(w / 2 + Math.cos(an) * r, h / 2 + Math.sin(an) * r)
      c.rotate(an + Math.PI / 2)
      c.fillText(txt[(i * 3 + j) % txt.length], 0, 0)
      c.restore()
    }
  }
  glowDot(c, w / 2, h / 2, Math.min(w, h) * 0.12, '#7f8fd6', 0.25)
}
```

### A5 · 字散了再聚

#### A5 字散了再聚

- 分类：A–G 代码样片 · A 字
- 长什么样：一句话散成粒子，聚成另一句话。
- 适合：转念、换一种理解
- 关键词：散开、聚成、变成

#### 风格提示词

用代码（Canvas 2D）画一段"字散了再聚"的动画：一句话散成粒子，聚成另一句话。
适合讲：转念、换一种理解
关键词：散开、聚成、变成

下面是我们自己写的参考实现：一个绘制函数 S.A5(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.A5 = (c, w, h, t, s, dpr) => {
  if (!s.init) {
    s.init = 1
    const P = ['都是我的错', '那不是我的错'],
      pts = []
    for (const p of P) {
      const [oc, ox] = offscreen(w, h, 1),
        lines =
          h > w
            ? [
                p.slice(0, Math.ceil(p.length / 2)),
                p.slice(Math.ceil(p.length / 2)),
              ]
            : [p]
      const fs = Math.min(
        (w * 0.82) / Math.max(...lines.map((l) => l.length)),
        (h * 0.34) / lines.length,
      )
      ox.fillStyle = '#fff'
      ox.font = `900 ${fs}px ${SERIF}`
      ox.textAlign = 'center'
      ox.textBaseline = 'middle'
      lines.forEach((l, i) =>
        ox.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.15),
      )
      const d = ox.getImageData(0, 0, oc.width, oc.height).data,
        st = Math.max(2, Math.round(fs / 26)),
        arr = []
      for (let y = 0; y < oc.height; y += st)
        for (let x = 0; x < oc.width; x += st)
          if (d[(y * oc.width + x) * 4 + 3] > 128) arr.push([x, y])
      pts.push(arr)
    }
    const r = rng(9),
      N = Math.min(1800, Math.max(pts[0].length, pts[1].length))
    s.p = []
    for (let i = 0; i < N; i++) {
      const a = pts[0][Math.floor(r() * pts[0].length)],
        b = pts[1][Math.floor(r() * pts[1].length)],
        an = r() * TAU,
        rr = Math.sqrt(r()) * Math.min(w, h) * 0.55
      s.p.push([
        a[0],
        a[1],
        b[0],
        b[1],
        w / 2 + Math.cos(an) * rr * 1.4,
        h / 2 + Math.sin(an) * rr,
        r(),
      ])
    }
  }
  const q = t % 9
  c.fillStyle = '#07070a'
  c.fillRect(0, 0, w, h)
  let col
  for (const p of s.p) {
    let x, y, k
    if (q < 2) {
      x = p[0]
      y = p[1]
      k = 0
    } else if (q < 3.3) {
      const e = eOut((q - 2) / 1.3)
      x = lerp(p[0], p[4], e)
      y = lerp(p[1], p[5], e)
      k = e * 0.5
    } else if (q < 4.9) {
      const e = ss(0, 1, (q - 3.3) / 1.6 - p[6] * 0.15)
      x = lerp(p[4], p[2], e)
      y = lerp(p[5], p[3], e)
      k = 0.5 + e * 0.5
    } else if (q < 7.4) {
      x = p[2]
      y = p[3]
      k = 1
    } else {
      const e = ss(7.4, 9, q)
      x = lerp(p[2], p[0], e)
      y = lerp(p[3], p[1], e)
      k = 1 - e
    }
    const j = 1.2
    x += Math.sin(t * 2 + p[6] * 40) * j
    y += Math.cos(t * 1.7 + p[6] * 30) * j
    col = mixHex('#9aa9c4', '#f6be72', k)
    c.fillStyle = col
    c.fillRect(x, y, 1.6, 1.6)
  }
}
```

### B1 · 流动的丝线

#### B1 流动的丝线

- 分类：A–G 代码样片 · B 粒子
- 长什么样：无数细线跟着看不见的风流动。
- 适合：思绪、情绪在流、平静下来
- 关键词：流动、丝线、风

#### 风格提示词

用代码（Canvas 2D）画一段"流动的丝线"的动画：无数细线跟着看不见的风流动。
适合讲：思绪、情绪在流、平静下来
关键词：流动、丝线、风

下面是我们自己写的参考实现：一个绘制函数 S.B1(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.B1 = (c, w, h, t, s, dpr) => {
  if (!s.init) {
    s.init = 1
    ;[s.bc, s.bx] = offscreen(w, h, dpr)
    s.bx.fillStyle = '#05080d'
    s.bx.fillRect(0, 0, w, h)
    const r = rng(5)
    s.r = r
    s.p = []
    for (let i = 0; i < 800; i++) s.p.push([r() * w, r() * h, r() * 200, r()])
  }
  const b = s.bx,
    sc = 3.2 / Math.min(w, h)
  b.fillStyle = 'rgba(5,8,13,.07)'
  b.fillRect(0, 0, w, h)
  b.lineWidth = 0.8
  for (const p of s.p) {
    const a = nz(p[0] * sc, p[1] * sc, t * 0.12) * Math.PI,
      sp = Math.min(w, h) / 260
    const nx = p[0] + Math.cos(a) * sp,
      ny = p[1] + Math.sin(a) * sp
    b.strokeStyle = `hsla(${195 + p[3] * 40},60%,${62 + p[3] * 25}%,.4)`
    b.beginPath()
    b.moveTo(p[0], p[1])
    b.lineTo(nx, ny)
    b.stroke()
    p[0] = nx
    p[1] = ny
    p[2]--
    if (p[2] < 0 || nx < 0 || nx > w || ny < 0 || ny > h) {
      p[0] = s.r() * w
      p[1] = s.r() * h
      p[2] = 80 + s.r() * 200
    }
  }
  c.drawImage(s.bc, 0, 0, w, h)
}
```

### B2 · 萤火光尘

#### B2 萤火光尘

- 分类：A–G 代码样片 · B 粒子
- 长什么样：暖色光点慢慢往上飘，有远有近。
- 适合：温暖、回忆、找回光
- 关键词：萤火、光尘、暖

#### 风格提示词

用代码（Canvas 2D）画一段"萤火光尘"的动画：暖色光点慢慢往上飘，有远有近。
适合讲：温暖、回忆、找回光
关键词：萤火、光尘、暖

下面是我们自己写的参考实现：一个绘制函数 S.B2(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.B2 = (c, w, h, t, s) => {
  if (!s.init) {
    s.init = 1
    const r = rng(7)
    s.p = []
    for (let i = 0; i < 70; i++)
      s.p.push({
        x: r() * w,
        y: r() * h,
        z: r(),
        ph: r() * TAU,
        f: 0.5 + r() * 1.5,
      })
  }
  const g = c.createRadialGradient(
    w * 0.5,
    h * 0.7,
    0,
    w * 0.5,
    h * 0.7,
    Math.hypot(w, h) * 0.7,
  )
  g.addColorStop(0, '#231409')
  g.addColorStop(1, '#060403')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  c.globalCompositeOperation = 'lighter'
  const m = Math.min(w, h) / 300
  for (const p of s.p) {
    const z = p.z,
      size = (1.2 + z * z * 24) * m,
      vy = (5 + z * 16) * m
    const y = ((((p.y - t * vy) % (h + 60)) + h + 60) % (h + 60)) - 30,
      x = p.x + Math.sin(t * 0.4 * p.f + p.ph) * 18 * m
    const fl = 0.55 + 0.45 * Math.sin(t * p.f * 2.2 + p.ph),
      a = (z > 0.8 ? 0.13 : 0.55) * fl
    glowDot(
      c,
      x,
      y,
      size * (z > 0.8 ? 1.6 : 1),
      z > 0.5 ? '#ffb664' : '#ffd79a',
      a,
    )
    if (z < 0.8) {
      c.fillStyle = `rgba(255,236,200,${0.8 * fl})`
      c.beginPath()
      c.arc(x, y, Math.max(0.6, size * 0.12), 0, TAU)
      c.fill()
    }
  }
  c.globalCompositeOperation = 'source-over'
}
```

### B3 · 粒子聚形

#### B3 粒子聚形

- 分类：A–G 代码样片 · B 粒子
- 长什么样：粒子聚成心、房子、人，再散开。
- 适合：讲具体的东西：家、关系、一个人
- 关键词：聚成、形状、散开

#### 风格提示词

> 这一条的提示词是重新写过的详细版：画面规则、颜色、时间轴都写死了，DeepSeek 和 Opus 5.5 都能直接用。{{ }} 里是要你自己填的内容。

你是一位前端动效工程师。请写**一个完整的 index.html 文件**：只用原生 HTML + JavaScript + Canvas 2D，不要任何外部库、字体文件或图片。做一段"粒子聚形"动画：几千颗发光的小粒子聚成一个形状，停住，散开，沿弧线流向下一个形状再聚拢，循环。

#### 内容

- 四个形状依次是：心 → 房子 → 人 → 一个汉字（{{默认：家}}）。
- 每个形状停住时，画面下方出现一行字幕，四句依次是：{{四句，用｜分开。默认：先有一颗心｜再有一个房子｜里面住进一个人｜合起来叫家}}。

#### 输出要求（必须照做）

1. 只输出一个 html 代码块，不要解释。代码必须完整可运行：不要用省略号，不要写"其余同上""此处略"。
2. canvas 固定 1920×1080；用 CSS 让它在窗口里等比缩放并居中，多出来的部分是黑边。
3. 画面是时间 t（秒）的纯函数 `draw(t)`。不要用 `Math.random`；所有随机都用带种子的 mulberry32(2026)，并且只在启动时生成一次。不要在 draw 里累积状态（不要用"上一帧的残影"）。这样同一个 t 每次画出来都一模一样。
4. 默认循环播放（requestAnimationFrame，t = 已播放的秒数）；按空格暂停/继续；网址带 `?t=3.3` 时只显示第 3.3 秒那一帧（静止）。

#### 常量

N = 5000 颗粒子；每个形状一个周期 PER = 4.8 秒，共 4 个形状，总循环 19.2 秒；形状的缩放 SC = 1080 × 0.36；形状中心在 (960, 520)。

#### 形状（坐标在 [-1,1] 的方块里，y 向下）

```js
const heart = (x, y) => {
  y = -y * 1.15 + 0.1
  x *= 1.15
  return Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y <= 0
}
const house = (x, y) =>
  (Math.abs(x) <= 0.6 &&
    y >= -0.1 &&
    y <= 0.75 &&
    !(Math.abs(x) < 0.14 && y > 0.38)) ||
  (y < -0.1 && y > -0.8 && Math.abs(x) <= (0.8 * (y + 0.8)) / 0.7)
const person = (x, y) =>
  x * x + (y + 0.55) * (y + 0.55) <= 0.05 ||
  (y >= -0.28 && y <= 0.85 && Math.abs(x) <= 0.25 + (y + 0.28) * 0.2)
```

- 心、房子、人：在 [-1,1]² 里用带种子的随机点做"拒绝采样"，落在形状里的留下，凑够 N 个。
- 汉字：用一个 400×400 的离屏 canvas 画白色粗体字（`bold 340px "Noto Serif SC","Songti SC","SimSun",serif`，水平居中，`textBaseline='middle'`，y=210）；`getImageData` 之后每隔 2 个像素取一个 alpha>128 的点，换算到 [-1,1]；用带种子的洗牌后取 N 个（不够就重复取，并加 ±0.004 的抖动）。
- 四组目标点各自洗牌一次。第 i 颗粒子在四个形状里分别去各自的第 i 个目标点——所以看起来是"同一批粒子在换形状"。

#### 每颗粒子的固定参数（启动时生成一次）

角度 `a`（0–2π）、幅度 `m`（0–1）、相位 `ph`（0–2π）、闪烁频率 `f`（0.6–1.6）、大小 `s`（0–1）、是否带光晕 `glow`（20% 为 true）。

#### 位置（核心，照这个算）

设 k = floor(t / PER) % 4（当前形状），n = (k+1) % 4（下一个形状），q = t % PER（形状内的时间）；A = 第 k 个形状里第 i 个目标点，B = 第 n 个形状里的第 i 个目标点。

- 进度 e = smoothstep(2.4, 4.2, q)。q 在 0–2.4 秒时 e=0（停住）；2.4–4.2 秒在变形；4.2–4.8 秒 e=1（落定）。
- 控制点 C = (A+B)/2 + (cos a, sin a) × (0.35 + 0.9·m)。
- 位置 P = (1−e)²·A + 2(1−e)e·C + e²·B（二次贝塞尔，所以粒子走弧线，先炸开再汇聚）。
- 微动：P 再加 (cos(ph + 1.3t), sin(1.7·ph + 1.1t)) × 0.012 × (1 − sin(π·e))。
- 屏幕坐标 = (960 + P.x × SC, 520 + P.y × SC)；整体再以画面中心 (960, 540) 为基准乘 zoom = 1 + 0.015·sin(0.33t)。

#### 怎么画

1. **背景**：#07080C 铺满；中心一个径向渐变（半径 800）从 `rgba(40,46,66,0.30)` 到 `rgba(7,8,12,0)`；再画 220 颗固定位置的暗星点（启动时随机一次，透明度 0.15–0.4，随 t 轻微闪烁）。
2. **粒子**：用 `globalCompositeOperation = 'lighter'` 叠加发光。颜色：心 #F08A8A，房子 #F1C070，人 #A9C6FF，汉字 #F6EBD0；变形时按 e 在"当前形状的颜色"和"下一个形状的颜色"之间线性混合。
3. 每颗粒子的亮度 L = 0.75 + 0.25·sin(f·t + ph)；半径 r = 1.1 + 1.6·s（像素）；基础透明度 0.55·L。
4. **拖尾**：每颗粒子画 3 次，分别在时间 t、t−0.045、t−0.09（用同一个位置函数重新算，不要保存历史）；透明度依次 ×1、×0.5、×0.25，半径依次 ×1、×0.8、×0.6。
5. **光晕**：glow=true 的粒子再多画一个半径 ×3、透明度 0.05 的大圆。
6. **字幕**：每个形状停住时（q 从 0.3 到 1.0 淡入，q 从 2.1 到 2.5 淡出），在 (960, 960) 居中显示该形状对应的那一句，衬线体 46px，颜色 #EDE6D6，最大透明度 0.85。

#### 不要

爆炸的闪光、镜头光晕、彩虹色、第二种背景、实时计时器驱动的随机、在 `draw` 里保存上一帧的状态。

#### 写完后自己过一遍（不要输出）

- 同一个 t 刷新两次，画面是否一模一样？
- t=1.8 时看到的是不是一颗由粒子拼成的心？t=3.3 时是不是正在炸开、向房子流去？
- 一帧画 5000×3 次粒子，会不会卡？卡的话可以把光晕只给 glow 粒子画。

### B4 · 星空连线

#### B4 星空连线

- 分类：A–G 代码样片 · B 粒子
- 长什么样：点和点连成网，中间那颗暖的是你。
- 适合：人和人的关系、联结、孤独
- 关键词：星座、连线、网

#### 风格提示词

用代码（Canvas 2D）画一段"星空连线"的动画：点和点连成网，中间那颗暖的是你。
适合讲：人和人的关系、联结、孤独
关键词：星座、连线、网

下面是我们自己写的参考实现：一个绘制函数 S.B4(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.B4 = (c, w, h, t, s) => {
  if (!s.init) {
    s.init = 1
    const r = rng(13)
    s.n = []
    for (let i = 0; i < 60; i++)
      s.n.push([r() * w, r() * h, (r() - 0.5) * 12, (r() - 0.5) * 12])
  }
  const dt = clamp(t - (s.lt ?? t), 0, 0.05)
  s.lt = t
  c.fillStyle = vgrad(c, h, '#070b18', '#03040a')
  c.fillRect(0, 0, w, h)
  const D = Math.min(w, h) * 0.24,
    me = [
      w * 0.5 + Math.sin(t * 0.3) * w * 0.08,
      h * 0.5 + Math.cos(t * 0.23) * h * 0.08,
    ]
  for (const p of s.n) {
    p[0] += p[2] * dt
    p[1] += p[3] * dt
    if (p[0] < 0 || p[0] > w) p[2] *= -1
    if (p[1] < 0 || p[1] > h) p[3] *= -1
  }
  c.lineWidth = 0.7
  for (let i = 0; i < s.n.length; i++)
    for (let j = i + 1; j < s.n.length; j++) {
      const a = s.n[i],
        b = s.n[j],
        d = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (d < D) {
        c.strokeStyle = `rgba(150,175,230,${(1 - d / D) * 0.45})`
        c.beginPath()
        c.moveTo(a[0], a[1])
        c.lineTo(b[0], b[1])
        c.stroke()
      }
    }
  for (const p of s.n) {
    const d = Math.hypot(p[0] - me[0], p[1] - me[1])
    if (d < D * 1.3) {
      c.strokeStyle = `rgba(241,178,92,${(1 - d / (D * 1.3)) * (0.35 + 0.3 * Math.sin(t * 3 + p[0]))})`
      c.beginPath()
      c.moveTo(p[0], p[1])
      c.lineTo(me[0], me[1])
      c.stroke()
    }
  }
  c.fillStyle = '#dfe6ff'
  for (const p of s.n) {
    c.beginPath()
    c.arc(p[0], p[1], 1.4, 0, TAU)
    c.fill()
  }
  glowDot(c, me[0], me[1], 16, '#f1b25c', 0.7)
  c.fillStyle = '#fff1d8'
  c.beginPath()
  c.arc(me[0], me[1], 2.6, 0, TAU)
  c.fill()
}
```

### B5 · 呼吸的圆

#### B5 呼吸的圆

- 分类：A–G 代码样片 · B 粒子
- 长什么样：一团粒子跟着呼吸胀大、缩小。
- 适合：安抚、慢下来、冥想
- 关键词：呼吸、胀缩、慢

#### 风格提示词

用代码（Canvas 2D）画一段"呼吸的圆"的动画：一团粒子跟着呼吸胀大、缩小。
适合讲：安抚、慢下来、冥想
关键词：呼吸、胀缩、慢

下面是我们自己写的参考实现：一个绘制函数 S.B5(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.B5 = (c, w, h, t, s) => {
  if (!s.init) {
    s.init = 1
    const r = rng(17)
    s.p = Array.from({ length: 750 }, () => [r() * TAU, Math.sqrt(r()), r()])
  }
  const b = 0.5 - 0.5 * Math.cos((TAU * t) / 8),
    R = Math.min(w, h) * 0.33 * (0.55 + 0.45 * b)
  c.fillStyle = '#061213'
  c.fillRect(0, 0, w, h)
  glowDot(c, w / 2, h / 2, R * 1.3, '#4fb7a8', 0.12 + 0.1 * b)
  c.fillStyle = mixHex('#5fbfb0', '#dff3ec', b)
  for (const p of s.p) {
    const a = p[0] + t * 0.05 * (p[2] - 0.5),
      rr = p[1] * R + Math.sin(t * 1.3 + p[2] * 50) * 2
    c.fillRect(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr, 1.4, 1.4)
  }
  const rising = Math.sin((TAU * t) / 8) > 0
  c.font = `500 ${Math.min(w, h) / 20}px ${SERIF}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = 'rgba(220,240,235,.55)'
  c.fillText(rising ? '吸气' : '呼气', w / 2, h / 2 + Math.min(w, h) * 0.42)
}
```

### C1 · 水墨晕开

#### C1 水墨晕开

- 分类：A–G 代码样片 · C 线与墨
- 长什么样：墨在宣纸上一团一团晕开。
- 适合：中国感、回忆、哀伤
- 关键词：水墨、晕开、宣纸

#### 风格提示词

用代码（Canvas 2D）画一段"水墨晕开"的动画：墨在宣纸上一团一团晕开。
适合讲：中国感、回忆、哀伤
关键词：水墨、晕开、宣纸

下面是我们自己写的参考实现：一个绘制函数 S.C1(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.C1 = (c, w, h, t, s, dpr) => {
  if (!s.init) {
    s.init = 1
    s.paper = paperTex(w, h, dpr, '#e9e2d2', 21)
    const r = rng(23)
    s.blobs = [
      [0.3, 0.45, 0.26, 0.2],
      [0.62, 0.38, 0.2, 1.5],
      [0.48, 0.66, 0.16, 3.0],
      [0.78, 0.62, 0.12, 4.2],
    ].map(([x, y, R, t0]) => ({
      x,
      y,
      R,
      t0,
      k: Array.from({ length: 16 }, () => [
        (r() - 0.5) * 0.5,
        (r() - 0.5) * 0.5,
        0.4 + r() * 0.6,
      ]),
    }))
  }
  const tm = t % 10
  c.drawImage(s.paper, 0, 0, w, h)
  const m = Math.min(w, h)
  c.globalCompositeOperation = 'multiply'
  for (const b of s.blobs) {
    const age = tm - b.t0
    if (age <= 0) continue
    const g = 1 - Math.exp(-age * 0.9),
      R = b.R * m * g
    for (const [dx, dy, kk] of b.k) {
      const gr = c.createRadialGradient(
        b.x * w + dx * R,
        b.y * h + dy * R,
        0,
        b.x * w + dx * R,
        b.y * h + dy * R,
        R * kk,
      )
      gr.addColorStop(0, 'rgba(28,28,32,.22)')
      gr.addColorStop(0.7, 'rgba(28,28,32,.08)')
      gr.addColorStop(1, 'rgba(28,28,32,0)')
      c.fillStyle = gr
      c.beginPath()
      c.arc(b.x * w + dx * R, b.y * h + dy * R, R * kk, 0, TAU)
      c.fill()
    }
  }
  c.globalCompositeOperation = 'source-over'
  const sz = m * 0.085,
    sx = w * 0.06,
    sy = h - sz - h * 0.07
  c.fillStyle = '#b3352a'
  c.fillRect(sx, sy, sz, sz)
  c.fillStyle = '#f3e6d6'
  c.font = `700 ${sz * 0.38}px ${SERIF}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('俯仰', sx + sz / 2, sy + sz / 2)
  const f = ss(8.6, 10, tm)
  if (f > 0) {
    c.globalAlpha = f
    c.drawImage(s.paper, 0, 0, w, h)
    c.globalAlpha = 1
  }
}
```

### C2 · 一笔画

#### C2 一笔画

- 分类：A–G 代码样片 · C 线与墨
- 长什么样：一根线慢慢画出山、太阳和一个小人。
- 适合：讲一个人、一件事的轮廓
- 关键词：一笔画、线描、生长

#### 风格提示词

用代码（Canvas 2D）画一段"一笔画"的动画：一根线慢慢画出山、太阳和一个小人。
适合讲：讲一个人、一件事的轮廓
关键词：一笔画、线描、生长

下面是我们自己写的参考实现：一个绘制函数 S.C2(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.C2 = (c, w, h, t, s) => {
  if (!s.init) {
    s.init = 1
    const m = Math.min(w, h),
      P = (x, y) => [x * w, y * h],
      circ = (cx, cy, r, n) =>
        Array.from({ length: n + 1 }, (_, i) => [
          cx * w + Math.cos(-Math.PI / 2 + (i / n) * TAU) * r * m,
          cy * h + Math.sin(-Math.PI / 2 + (i / n) * TAU) * r * m,
        ])
    s.strokes = [
      [
        [0.04, 0.72],
        [0.96, 0.72],
      ].map((p) => P(...p)),
      [
        [0.06, 0.72],
        [0.18, 0.5],
        [0.27, 0.6],
        [0.42, 0.36],
        [0.55, 0.56],
        [0.66, 0.47],
        [0.79, 0.61],
        [0.94, 0.52],
      ].map((p) => P(...p)),
      circ(0.76, 0.27, 0.07, 48),
      circ(0.3, 0.61, 0.02, 20),
      [
        [0.3, 0.633],
        [0.3, 0.68],
        [0.29, 0.72],
      ].map((p) => P(...p)),
      [
        [0.3, 0.68],
        [0.31, 0.72],
      ].map((p) => P(...p)),
      [
        [0.288, 0.665],
        [0.3, 0.645],
        [0.312, 0.665],
      ].map((p) => P(...p)),
    ]
    s.total = 0
    for (const st of s.strokes) {
      st.len = 0
      for (let i = 1; i < st.length; i++)
        st.len += Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1])
      s.total += st.len
    }
  }
  const tm = t % 10,
    p = eOut(clamp(tm / 6.5, 0, 1)) * s.total,
    fade = 1 - ss(8.8, 10, tm)
  c.fillStyle = '#121722'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = `rgba(242,239,232,${fade})`
  c.lineWidth = Math.max(1.4, Math.min(w, h) / 220)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  let left = p,
    tip = null
  for (const st of s.strokes) {
    if (left <= 0) break
    c.beginPath()
    c.moveTo(st[0][0], st[0][1])
    for (let i = 1; i < st.length; i++) {
      const sl = Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1])
      if (left >= sl) {
        c.lineTo(st[i][0], st[i][1])
        left -= sl
        tip = st[i]
      } else {
        const k = left / sl
        tip = [lerp(st[i - 1][0], st[i][0], k), lerp(st[i - 1][1], st[i][1], k)]
        c.lineTo(tip[0], tip[1])
        left = 0
        break
      }
    }
    c.stroke()
  }
  if (tip && tm < 6.6) glowDot(c, tip[0], tip[1], 14, '#f1b25c', 0.8)
}
```

### C3 · 心里的等高线

#### C3 心里的等高线

- 分类：A–G 代码样片 · C 线与墨
- 长什么样：像地图上的等高线，一直在起伏。
- 适合：情绪起伏、心里的地形
- 关键词：等高线、地形、起伏

#### 风格提示词

用代码（Canvas 2D）画一段"心里的等高线"的动画：像地图上的等高线，一直在起伏。
适合讲：情绪起伏、心里的地形
关键词：等高线、地形、起伏

下面是我们自己写的参考实现：一个绘制函数 S.C3(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.C3 = (c, w, h, t, s) => {
  const cols = 60,
    rows = Math.max(8, Math.round((cols * h) / w)),
    cw = w / cols,
    ch = h / rows
  const cen = [0, 1, 2, 3, 4].map((i) => [
    0.5 + 0.32 * Math.sin(t * 0.13 * (1 + i * 0.3) + i * 2),
    0.5 + 0.3 * Math.cos(t * 0.11 * (1 + i * 0.2) + i * 1.3),
    0.16 + 0.05 * i,
  ])
  const f = (x, y) => {
    let v = 0
    for (const [cx, cy, r] of cen) {
      const dx = (x - cx) * (w / Math.min(w, h)),
        dy = (y - cy) * (h / Math.min(w, h))
      v += Math.exp(-(dx * dx + dy * dy) / (r * r))
    }
    return v + 0.08 * Math.sin(x * 9 + t * 0.3) * Math.cos(y * 7)
  }
  const G = []
  for (let j = 0; j <= rows; j++) {
    const row = []
    for (let i = 0; i <= cols; i++) row.push(f(i / cols, j / rows))
    G.push(row)
  }
  c.fillStyle = '#0c120f'
  c.fillRect(0, 0, w, h)
  for (let L = 1; L <= 11; L++) {
    const lv = L * 0.13
    c.strokeStyle =
      L === 6 ? 'rgba(244,196,120,.95)' : `rgba(214,182,128,${0.18 + L * 0.04})`
    c.lineWidth = L === 6 ? 1.6 : 0.8
    c.beginPath()
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = G[j][i],
          b = G[j][i + 1],
          d = G[j + 1][i],
          e = G[j + 1][i + 1]
        const idx =
          (a > lv ? 8 : 0) |
          (b > lv ? 4 : 0) |
          (e > lv ? 2 : 0) |
          (d > lv ? 1 : 0)
        if (idx === 0 || idx === 15) continue
        const x = i * cw,
          y = j * ch,
          T = [x + (cw * (lv - a)) / (b - a), y],
          R = [x + cw, y + (ch * (lv - b)) / (e - b)],
          B = [x + (cw * (lv - d)) / (e - d), y + ch],
          Lf = [x, y + (ch * (lv - a)) / (d - a)]
        const seg = {
          1: [Lf, B],
          2: [B, R],
          3: [Lf, R],
          4: [T, R],
          5: [Lf, T, B, R],
          6: [T, B],
          7: [Lf, T],
          8: [Lf, T],
          9: [T, B],
          10: [T, R, Lf, B],
          11: [T, R],
          12: [Lf, R],
          13: [B, R],
          14: [Lf, B],
        }[idx]
        for (let k = 0; k < seg.length; k += 2) {
          c.moveTo(seg[k][0], seg[k][1])
          c.lineTo(seg[k + 1][0], seg[k + 1][1])
        }
      }
    c.stroke()
  }
}
```

### C4 · 涟漪

#### C4 涟漪

- 分类：A–G 代码样片 · C 线与墨
- 长什么样：一滴落下，一圈圈荡开。
- 适合：一句话的影响、余波
- 关键词：涟漪、水滴、扩散

#### 风格提示词

用代码（Canvas 2D）画一段"涟漪"的动画：一滴落下，一圈圈荡开。
适合讲：一句话的影响、余波
关键词：涟漪、水滴、扩散

下面是我们自己写的参考实现：一个绘制函数 S.C4(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.C4 = (c, w, h, t, s) => {
  c.fillStyle = vgrad(c, h, '#082027', '#020708')
  c.fillRect(0, 0, w, h)
  const r = rng(29),
    per = 1.15,
    k = Math.floor(t / per),
    m = Math.min(w, h)
  c.lineWidth = 1
  for (let i = k - 4; i <= k; i++) {
    if (i < 0) continue
    const rr = rng(i * 7 + 1),
      x = (0.12 + rr() * 0.76) * w,
      y = (0.25 + rr() * 0.6) * h,
      age = t - i * per
    for (let j = 0; j < 4; j++) {
      const a = age - j * 0.2
      if (a <= 0) continue
      const R = a * m * 0.17,
        al = Math.max(0, 1 - age / 4.4) * (1 - j * 0.2) * 0.75
      c.strokeStyle = `rgba(170,225,230,${al})`
      c.beginPath()
      c.ellipse(x, y, R, R * 0.42, 0, 0, TAU)
      c.stroke()
    }
    if (age < 0.25) glowDot(c, x, y, 10, '#cdf3f5', (1 - age / 0.25) * 0.8)
  }
}
```

### D1 · 雨窗

#### D1 雨窗

- 分类：A–G 代码样片 · D 光与天气
- 长什么样：玻璃上的雨滴，后面是虚化的夜灯。
- 适合：等待、夜里、想念
- 关键词：雨窗、夜、虚化灯光

#### 风格提示词

用代码（Canvas 2D）画一段"雨窗"的动画：玻璃上的雨滴，后面是虚化的夜灯。
适合讲：等待、夜里、想念
关键词：雨窗、夜、虚化灯光

下面是我们自己写的参考实现：一个绘制函数 S.D1(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.D1 = (c, w, h, t, s, dpr) => {
  if (!s.init) {
    s.init = 1
    const r = rng(31)
    ;[s.bg, s.bx] = offscreen(w, h, dpr)
    const b = s.bx
    b.fillStyle = vgrad(b, h, '#0b1020', '#05060b')
    b.fillRect(0, 0, w, h)
    const cols = ['#ffb35c', '#ff6a4d', '#6fd1e0', '#fff1cf', '#ffd27a']
    for (let i = 0; i < 46; i++)
      glowDot(
        b,
        r() * w,
        h * (0.25 + r() * 0.7),
        ((8 + r() * 36) * Math.min(w, h)) / 300,
        cols[Math.floor(r() * cols.length)],
        0.28 + r() * 0.25,
      )
    s.dots = Array.from({ length: Math.round((w * h) / 500) }, () => [
      r() * w,
      r() * h,
      0.6 + r() * 2.2,
    ])
    s.sl = Array.from({ length: 9 }, () => ({
      x: r() * w,
      y: r() * h,
      v: 0,
      r: 2 + r() * 2.2,
      ph: r() * 10,
      tr: [],
    }))
  }
  const dt = clamp(t - (s.lt ?? t), 0, 0.05)
  s.lt = t
  c.drawImage(s.bg, 0, 0, w, h)
  for (const [x, y, r] of s.dots) {
    c.fillStyle = 'rgba(190,210,235,.12)'
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.fill()
    c.fillStyle = 'rgba(255,255,255,.35)'
    c.fillRect(
      x - r * 0.3,
      y - r * 0.4,
      Math.max(0.6, r * 0.35),
      Math.max(0.6, r * 0.35),
    )
  }
  for (const d of s.sl) {
    const go = Math.sin(t * 1.3 + d.ph) > 0.2
    d.v = lerp(d.v, go ? (60 * h) / 300 : 2, 0.1)
    d.y += d.v * dt
    d.x += Math.sin(t * 3 + d.ph) * 0.15
    d.tr.push([d.x, d.y])
    if (d.tr.length > 60) d.tr.shift()
    if (d.y > h + 10) {
      d.y = -10
      d.x = Math.random() * w
      d.tr = []
    }
    c.strokeStyle = 'rgba(200,220,240,.12)'
    c.lineWidth = d.r * 0.6
    c.beginPath()
    d.tr.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])))
    c.stroke()
    const g = c.createLinearGradient(d.x, d.y - d.r, d.x, d.y + d.r)
    g.addColorStop(0, 'rgba(255,255,255,.5)')
    g.addColorStop(1, 'rgba(120,140,170,.2)')
    c.fillStyle = g
    c.beginPath()
    c.ellipse(d.x, d.y, d.r, d.r * 1.25, 0, 0, TAU)
    c.fill()
  }
}
```

### D2 · 窗光与尘

#### D2 窗光与尘

- 分类：A–G 代码样片 · D 光与天气
- 长什么样：一束光从窗照进来，灰尘在光里飘。
- 适合：安静、时间、老房子
- 关键词：窗光、灰尘、光束

#### 风格提示词

用代码（Canvas 2D）画一段"窗光与尘"的动画：一束光从窗照进来，灰尘在光里飘。
适合讲：安静、时间、老房子
关键词：窗光、灰尘、光束

下面是我们自己写的参考实现：一个绘制函数 S.D2(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.D2 = (c, w, h, t, s) => {
  if (!s.init) {
    s.init = 1
    const r = rng(37)
    s.p = Array.from({ length: 170 }, () => [
      r() * w,
      r() * h,
      r() * TAU,
      0.4 + r() * 1.4,
    ])
  }
  c.fillStyle = '#0b0806'
  c.fillRect(0, 0, w, h)
  const wx = w * 0.08,
    wy = h * 0.08,
    ww = w * 0.2,
    wh = h * 0.36
  const beam = new Path2D()
  beam.moveTo(wx + ww, wy)
  beam.lineTo(wx, wy + wh)
  beam.lineTo(w * 0.52, h * 1.02)
  beam.lineTo(w * 1.02, h * 0.66)
  beam.closePath()
  const g = c.createLinearGradient(wx, wy, w * 0.8, h)
  g.addColorStop(0, 'rgba(255,222,165,.34)')
  g.addColorStop(1, 'rgba(255,200,140,.03)')
  c.globalCompositeOperation = 'lighter'
  c.fillStyle = g
  c.fill(beam)
  c.fillStyle = 'rgba(255,214,160,.12)'
  c.beginPath()
  c.moveTo(w * 0.52, h)
  c.lineTo(w * 0.7, h * 0.86)
  c.lineTo(w, h * 0.7)
  c.lineTo(w, h)
  c.fill()
  c.globalCompositeOperation = 'source-over'
  c.fillStyle = '#f4e2c2'
  c.fillRect(wx, wy, ww, wh)
  c.fillStyle = '#0b0806'
  c.fillRect(wx + ww / 2 - 2, wy, 4, wh)
  c.fillRect(wx, wy + wh / 2 - 2, ww, 4)
  for (const p of s.p) {
    const x = (p[0] + Math.sin(t * 0.2 + p[2]) * 20 + t * 4) % w,
      y = (p[1] + Math.cos(t * 0.17 + p[2]) * 16 - t * 2 + h * 10) % h
    const lit = c.isPointInPath(
      beam,
      x * c.getTransform().a,
      y * c.getTransform().d,
    )
    c.fillStyle = lit
      ? `rgba(255,236,200,${0.5 + 0.4 * Math.sin(t * 2 + p[2])})`
      : 'rgba(255,220,170,.05)'
    c.beginPath()
    c.arc(x, y, p[3] * (lit ? 1 : 0.7), 0, TAU)
    c.fill()
  }
}
```

### D3 · 雪与火星

#### D3 雪与火星

- 分类：A–G 代码样片 · D 光与天气
- 长什么样：雪往下落，几点火星往上飘。
- 适合：告别、结束、冷里的一点热
- 关键词：雪、火星、往上飘

#### 风格提示词

用代码（Canvas 2D）画一段"雪与火星"的动画：雪往下落，几点火星往上飘。
适合讲：告别、结束、冷里的一点热
关键词：雪、火星、往上飘

下面是我们自己写的参考实现：一个绘制函数 S.D3(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.D3 = (c, w, h, t, s) => {
  if (!s.init) {
    s.init = 1
    const r = rng(41)
    s.f = Array.from({ length: 170 }, () => [r() * w, r() * h, r(), r() * TAU])
    s.e = Array.from({ length: 14 }, () => [r() * w, r() * h, r(), r() * TAU])
  }
  c.fillStyle = vgrad(c, h, '#0e1627', '#04060b')
  c.fillRect(0, 0, w, h)
  const m = Math.min(w, h) / 300
  for (const [x0, y0, z, ph] of s.f) {
    const y = (y0 + t * (8 + z * 26) * m) % (h + 10),
      x = x0 + Math.sin(t * 0.6 + ph) * 10 * m
    c.fillStyle = `rgba(235,242,255,${0.35 + z * 0.55})`
    c.beginPath()
    c.arc(x, y, (0.6 + z * 2.4) * m, 0, TAU)
    c.fill()
  }
  c.globalCompositeOperation = 'lighter'
  for (const [x0, y0, z, ph] of s.e) {
    const y = h - ((h - y0 + t * (20 + z * 30) * m) % (h + 20)),
      x = x0 + Math.sin(t * 1.4 + ph) * 14 * m,
      fl = 0.5 + 0.5 * Math.sin(t * 9 + ph * 5)
    glowDot(c, x, y, 7 * m, '#ff9a3d', 0.45 * fl * (y / h))
    c.fillStyle = `rgba(255,214,150,${fl * (y / h)})`
    c.fillRect(x - 0.8, y - 0.8, 1.6, 1.6)
  }
  c.globalCompositeOperation = 'source-over'
}
```

### D4 · 天亮

#### D4 天亮

- 分类：A–G 代码样片 · D 光与天气
- 长什么样：天从深蓝慢慢变暖，太阳升起来。
- 适合：结尾、希望、重新开始
- 关键词：日出、渐变、天亮

#### 风格提示词

用代码（Canvas 2D）画一段"天亮"的动画：天从深蓝慢慢变暖，太阳升起来。
适合讲：结尾、希望、重新开始
关键词：日出、渐变、天亮

下面是我们自己写的参考实现：一个绘制函数 S.D4(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.D4 = (c, w, h, t, s) => {
  if (!s.init) {
    s.init = 1
    const r = rng(43)
    s.st = Array.from({ length: 90 }, () => [r() * w, r() * h * 0.6, r()])
  }
  const K = [
    ['#04060f', '#0d1430'],
    ['#0c1233', '#3b2e58'],
    ['#26305e', '#d0766a'],
    ['#4f79b5', '#f6c27f'],
  ]
  const p = (t % 12) / 12,
    seg = p < 0.75 ? (p / 0.75) * 3 : 3,
    i = Math.min(2, Math.floor(seg)),
    f = ss(0, 1, seg - i),
    back = ss(0.9, 1, p)
  const top = mixHex(mixHex(K[i][0], K[i + 1][0], f), K[0][0], back),
    bot = mixHex(mixHex(K[i][1], K[i + 1][1], f), K[0][1], back)
  c.fillStyle = vgrad(c, h, top, bot)
  c.fillRect(0, 0, w, h)
  const dawn = clamp(seg / 3, 0, 1) * (1 - back)
  for (const [x, y, z] of s.st) {
    c.fillStyle = `rgba(255,255,255,${(1 - dawn * 1.4) * (0.3 + z * 0.6)})`
    c.fillRect(x, y, 1.2, 1.2)
  }
  const m = Math.min(w, h),
    sy = lerp(h * 0.86, h * 0.5, eOut(dawn))
  glowDot(c, w * 0.62, sy, m * 0.5, '#ffb46a', 0.35 * dawn)
  c.fillStyle = mixHex('#ff8a4a', '#fff1c8', dawn)
  c.beginPath()
  c.arc(w * 0.62, sy, m * 0.07, 0, TAU)
  c.fill()
  const hill = (base, amp, col, ph) => {
    c.fillStyle = col
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= w; x += 6)
      c.lineTo(
        x,
        base +
          Math.sin((x / w) * 5 + ph) * amp +
          Math.sin((x / w) * 13 + ph) * amp * 0.3,
      )
    c.lineTo(w, h)
    c.fill()
  }
  hill(h * 0.74, h * 0.04, mixHex('#0a0f20', '#3a3550', dawn * 0.6), 1)
  hill(h * 0.82, h * 0.03, mixHex('#05070e', '#1d1a28', dawn * 0.5), 3)
}
```

### E1 · 极简几何

#### E1 极简几何

- 分类：A–G 代码样片 · E 图形与纸
- 长什么样：圆、方、半圆在纯色上滚、落、长出来。
- 适合：把复杂的事讲清楚
- 关键词：几何、扁平、色块

#### 风格提示词

用代码（Canvas 2D）画一段"极简几何"的动画：圆、方、半圆在纯色上滚、落、长出来。
适合讲：把复杂的事讲清楚
关键词：几何、扁平、色块

下面是我们自己写的参考实现：一个绘制函数 S.E1(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.E1 = (c, w, h, t, s) => {
  const tm = t % 6.5,
    m = Math.min(w, h),
    ly = h * 0.68,
    out = eOut(ss(4.6, 5.6, tm)) * w * 1.2
  c.fillStyle = '#ebe5d6'
  c.fillRect(0, 0, w, h)
  c.save()
  c.translate(-out * 0, 0)
  c.fillStyle = '#161616'
  c.fillRect(w * 0.06, ly, w * 0.88 * eOut(tm / 0.8), Math.max(2, m * 0.012))
  const cr = m * 0.14,
    cx = lerp(-cr, w * 0.46, eOut((tm - 0.4) / 1.3)) + out
  c.save()
  c.translate(cx, ly - cr)
  c.rotate(cx / cr)
  c.fillStyle = '#d9432f'
  c.beginPath()
  c.arc(0, 0, cr, 0, TAU)
  c.fill()
  c.fillStyle = '#ebe5d6'
  c.fillRect(-cr * 0.08, -cr, cr * 0.16, cr * 0.5)
  c.restore()
  const sq = m * 0.2,
    sqx = w * 0.72 + out,
    sqy = lerp(-sq, ly - sq / 2, eBack((tm - 1.1) / 0.9)),
    rot = (eBack((tm - 3) / 0.7) * Math.PI) / 2
  c.save()
  c.translate(sqx, sqy)
  c.rotate(rot)
  c.fillStyle = '#2047c9'
  c.fillRect(-sq / 2, -sq / 2, sq, sq)
  c.restore()
  const yr = m * 0.18 * eBack((tm - 2) / 0.8)
  if (yr > 0) {
    c.fillStyle = '#f2b630'
    c.beginPath()
    c.arc(w * 0.24 + out, ly, yr, Math.PI, TAU)
    c.fill()
  }
  c.restore()
}
```

### E2 · 剪纸层叠

#### E2 剪纸层叠

- 分类：A–G 代码样片 · E 图形与纸
- 长什么样：一层层纸片有阴影，前快后慢地移动。
- 适合：童年、故事、温柔的段落
- 关键词：剪纸、纸片、层叠

#### 风格提示词

用代码（Canvas 2D）画一段"剪纸层叠"的动画：一层层纸片有阴影，前快后慢地移动。
适合讲：童年、故事、温柔的段落
关键词：剪纸、纸片、层叠

下面是我们自己写的参考实现：一个绘制函数 S.E2(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.E2 = (c, w, h, t, s, dpr) => {
  if (!s.init) {
    s.init = 1
    s.paper = paperTex(w, h, dpr, '#f1e9dc', 47)
  }
  c.fillStyle = vgrad(c, h, '#f4ecdf', '#dcebe5')
  c.fillRect(0, 0, w, h)
  const m = Math.min(w, h)
  c.save()
  c.shadowColor = 'rgba(80,60,30,.25)'
  c.shadowBlur = 14
  c.fillStyle = '#fff8e7'
  c.beginPath()
  c.arc(w * 0.72, h * 0.26, m * 0.1, 0, TAU)
  c.fill()
  c.restore()
  const cols = ['#cfe3df', '#9fc7c1', '#6fa59f', '#43807b', '#235a57']
  cols.forEach((col, i) => {
    const base = h * (0.42 + i * 0.11),
      amp = h * (0.05 + i * 0.012),
      off = (t * (6 + i * 10) * m) / 300
    c.save()
    c.shadowColor = 'rgba(20,40,40,.35)'
    c.shadowBlur = 10
    c.shadowOffsetY = -3
    c.fillStyle = col
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= w + 6; x += 6) {
      const u = (x + off) / w
      c.lineTo(
        x,
        base +
          Math.sin(u * (3 + i) + i * 1.7) * amp +
          Math.sin(u * 11 + i) * amp * 0.25,
      )
    }
    c.lineTo(w, h)
    c.closePath()
    c.fill()
    c.restore()
    if (i === 2) {
      const hx =
          ((((w * 0.3 - off) % (w * 1.3)) + w * 1.3) % (w * 1.3)) - w * 0.15,
        u = (hx + off) / w,
        hy =
          base +
          Math.sin(u * 5 + i * 1.7) * amp +
          Math.sin(u * 11 + i) * amp * 0.25,
        hs = m * 0.07
      c.fillStyle = '#2f6f69'
      c.fillRect(hx - hs / 2, hy - hs * 0.9, hs, hs)
      c.beginPath()
      c.moveTo(hx - hs * 0.65, hy - hs * 0.9)
      c.lineTo(hx, hy - hs * 1.5)
      c.lineTo(hx + hs * 0.65, hy - hs * 0.9)
      c.fill()
      c.fillStyle = '#ffd98a'
      c.fillRect(hx - hs * 0.12, hy - hs * 0.55, hs * 0.24, hs * 0.3)
    }
  })
  c.globalAlpha = 0.5
  c.globalCompositeOperation = 'multiply'
  c.drawImage(s.paper, 0, 0, w, h)
  c.globalCompositeOperation = 'source-over'
  c.globalAlpha = 1
}
```

### E3 · 字符画

#### E3 字符画

- 分类：A–G 代码样片 · E 图形与纸
- 长什么样：画面全是字符拼成的，像老电脑屏幕。
- 适合：科技、冷、记忆碎片
- 关键词：字符画、终端、像素

#### 风格提示词

用代码（Canvas 2D）画一段"字符画"的动画：画面全是字符拼成的，像老电脑屏幕。
适合讲：科技、冷、记忆碎片
关键词：字符画、终端、像素

下面是我们自己写的参考实现：一个绘制函数 S.E3(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.E3 = (c, w, h, t, s) => {
  const cs = Math.max(7, Math.round(Math.min(w, h) / 26)),
    cols = Math.floor(w / (cs * 0.62)),
    rows = Math.floor(h / cs),
    ch = ' .,:;-=+*#%@'
  c.fillStyle = '#0a0703'
  c.fillRect(0, 0, w, h)
  c.font = `500 ${cs}px ${MONO}`
  c.textBaseline = 'top'
  const lx = 0.5 + 0.3 * Math.cos(t * 0.7),
    ly = 0.5 + 0.3 * Math.sin(t * 0.9)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = i / cols,
        y = j / rows,
        ax = ((x - 0.5) * w) / h,
        d = Math.hypot(ax, y - 0.5)
      let v = 0.5 + 0.5 * Math.sin(d * 22 - t * 2.4)
      v *= Math.exp(-d * 1.6)
      v += 0.9 * Math.exp(-((((x - lx) * w) / h) ** 2 + (y - ly) ** 2) / 0.02)
      const k = Math.min(
        ch.length - 1,
        Math.floor(clamp(v, 0, 0.999) * ch.length),
      )
      if (!k) continue
      c.fillStyle = `rgba(255,179,71,${0.35 + v * 0.65})`
      c.fillText(ch[k], i * cs * 0.62, j * cs)
    }
}
```

### F1 · 图表生长

#### F1 图表生长

- 分类：A–G 代码样片 · F 讲解
- 长什么样：柱子一根根长出来，数字跳动，再连成线。
- 适合：讲数据、研究结论
- 关键词：图表、数字、生长

#### 风格提示词

用代码（Canvas 2D）画一段"图表生长"的动画：柱子一根根长出来，数字跳动，再连成线。
适合讲：讲数据、研究结论
关键词：图表、数字、生长

下面是我们自己写的参考实现：一个绘制函数 S.F1(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.F1 = (c, w, h, t, s) => {
  const tm = t % 8.5,
    V = [12, 19, 27, 33, 41, 58],
    N = ['小学', '初中', '高中', '大学', '工作', '现在'],
    fade = 1 - ss(7.6, 8.5, tm)
  c.fillStyle = '#0f1418'
  c.fillRect(0, 0, w, h)
  c.globalAlpha = fade
  const l = w * 0.1,
    r = w * 0.94,
    top = h * 0.2,
    bot = h * 0.8,
    fs = Math.max(9, Math.min(w, h) / 24)
  c.fillStyle = '#8f9aa5'
  c.font = `500 ${fs}px ${SANS}`
  c.textBaseline = 'alphabetic'
  c.textAlign = 'left'
  c.fillText('示例数据：心里那句话想说出口的次数', l, h * 0.11)
  c.strokeStyle = '#2c3640'
  c.lineWidth = 1
  for (let k = 0; k <= 3; k++) {
    const y = lerp(bot, top, k / 3)
    c.beginPath()
    c.moveTo(l, y)
    c.lineTo(r, y)
    c.stroke()
  }
  const bw = (r - l) / V.length,
    pts = []
  V.forEach((v, i) => {
    const e = eOut((tm - 0.2 - i * 0.25) / 0.8),
      bh = (((bot - top) * v) / 60) * e,
      x = l + bw * i + bw * 0.22,
      ww = bw * 0.56
    c.fillStyle = i === V.length - 1 ? '#f1b25c' : '#5d7fa3'
    c.fillRect(x, bot - bh, ww, bh)
    c.fillStyle = '#e8ecef'
    c.textAlign = 'center'
    c.font = `500 ${fs}px ${MONO}`
    if (e > 0) c.fillText(Math.round(v * e), x + ww / 2, bot - bh - fs * 0.5)
    c.fillStyle = '#8f9aa5'
    c.font = `400 ${fs * 0.9}px ${SANS}`
    c.fillText(N[i], x + ww / 2, bot + fs * 1.4)
    pts.push([x + ww / 2, bot - ((bot - top) * v) / 60])
  })
  const lp = clamp((tm - 2.6) / 1.4, 0, 1)
  if (lp > 0) {
    c.strokeStyle = '#f1b25c'
    c.lineWidth = 2
    c.beginPath()
    const n = lp * (pts.length - 1)
    c.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i <= Math.floor(n); i++) c.lineTo(pts[i][0], pts[i][1])
    const fi = Math.floor(n)
    if (fi < pts.length - 1)
      c.lineTo(
        lerp(pts[fi][0], pts[fi + 1][0], n - fi),
        lerp(pts[fi][1], pts[fi + 1][1], n - fi),
      )
    c.stroke()
  }
  c.globalAlpha = 1
}
```

### F2 · 关系图

#### F2 关系图

- 分类：A–G 代码样片 · F 讲解
- 长什么样：人和人之间的箭头一条条画出来，箭头上写着那句话。
- 适合：家里的关系、因果
- 关键词：节点、箭头、关系图

#### 风格提示词

用代码（Canvas 2D）画一段"关系图"的动画：人和人之间的箭头一条条画出来，箭头上写着那句话。
适合讲：家里的关系、因果
关键词：节点、箭头、关系图

下面是我们自己写的参考实现：一个绘制函数 S.F2(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.F2 = (c, w, h, t, s) => {
  const tm = t % 10,
    fade = 1 - ss(9, 10, tm),
    m = Math.min(w, h),
    fs = Math.max(10, m / 20)
  const Nd = {
    我: [0.5, 0.55],
    爸爸: [0.22, 0.3],
    妈妈: [0.78, 0.3],
    奶奶: [0.5, 0.12],
    学校: [0.2, 0.82],
    工作: [0.8, 0.82],
  }
  const E = [
    ['爸爸', '我', '为你好', 1],
    ['妈妈', '我', '听话', 1.8],
    ['奶奶', '爸爸', '吃苦', 2.6],
    ['我', '学校', '要争气', 3.4],
    ['我', '工作', '不能软弱', 4.2],
    ['我', '妈妈', '说不出口', 5.2],
  ]
  c.fillStyle = '#0e1116'
  c.fillRect(0, 0, w, h)
  c.globalAlpha = fade
  const R = m * 0.075,
    at = (k) => [Nd[k][0] * w, Nd[k][1] * h]
  for (const [a, b, lab, t0] of E) {
    const p = eOut((tm - t0) / 0.7)
    if (p <= 0) continue
    const A = at(a),
      B = at(b),
      an = Math.atan2(B[1] - A[1], B[0] - A[0])
    const sx = A[0] + Math.cos(an) * R,
      sy = A[1] + Math.sin(an) * R,
      ex = B[0] - Math.cos(an) * R,
      ey = B[1] - Math.sin(an) * R,
      cx = lerp(sx, ex, p),
      cy = lerp(sy, ey, p)
    const warm = lab === '说不出口'
    c.strokeStyle = warm ? '#f1b25c' : '#7c8798'
    c.lineWidth = 1.4
    if (warm) c.setLineDash([5, 5])
    c.beginPath()
    c.moveTo(sx, sy)
    c.lineTo(cx, cy)
    c.stroke()
    c.setLineDash([])
    c.fillStyle = c.strokeStyle
    c.beginPath()
    c.moveTo(cx, cy)
    c.lineTo(cx - Math.cos(an - 0.4) * 9, cy - Math.sin(an - 0.4) * 9)
    c.lineTo(cx - Math.cos(an + 0.4) * 9, cy - Math.sin(an + 0.4) * 9)
    c.fill()
    c.font = `400 ${fs * 0.8}px ${SANS}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = warm ? '#f1b25c' : '#aab3c0'
    c.globalAlpha = fade * p
    c.fillText(
      lab,
      (sx + ex) / 2 - Math.sin(an) * fs * 0.8,
      (sy + ey) / 2 + Math.cos(an) * fs * 0.8,
    )
    c.globalAlpha = fade
  }
  Object.keys(Nd).forEach((k, i) => {
    const p = eBack((tm - i * 0.12) / 0.5)
    if (p <= 0) return
    const [x, y] = at(k)
    const me = k === '我'
    c.fillStyle = me ? '#f1b25c' : '#161b23'
    c.strokeStyle = me ? '#f1b25c' : '#cfd6e0'
    c.lineWidth = 1.2
    c.beginPath()
    c.arc(x, y, R * p, 0, TAU)
    c.fill()
    c.stroke()
    c.fillStyle = me ? '#14100a' : '#e6e9ee'
    c.font = `500 ${fs * 0.85 * p}px ${SANS}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(k, x, y)
  })
  c.globalAlpha = 1
}
```

### F3 · 分屏对比

#### F3 分屏对比

- 分类：A–G 代码样片 · F 讲解
- 长什么样：左边以前，右边现在，中间一条线。
- 适合：以前和现在、父母和孩子
- 关键词：分屏、对比、左右

#### 风格提示词

用代码（Canvas 2D）画一段"分屏对比"的动画：左边以前，右边现在，中间一条线。
适合讲：以前和现在、父母和孩子
关键词：分屏、对比、左右

下面是我们自己写的参考实现：一个绘制函数 S.F3(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.F3 = (c, w, h, t, s) => {
  if (!s.init) {
    s.init = 1
    const r = rng(53)
    s.rain = Array.from({ length: 90 }, () => [r(), r(), 0.5 + r()])
    s.lit = Array.from({ length: 40 }, () => [r(), r(), r() * TAU, r()])
  }
  const dx = w * 0.5 + Math.sin(t * 0.6) * w * 0.04,
    m = Math.min(w, h),
    fs = Math.max(11, m / 16)
  c.save()
  c.beginPath()
  c.rect(0, 0, dx, h)
  c.clip()
  c.fillStyle = vgrad(c, h, '#1a1e26', '#0b0d11')
  c.fillRect(0, 0, w, h)
  c.strokeStyle = 'rgba(170,185,205,.35)'
  c.lineWidth = 1
  for (const [x, y, v] of s.rain) {
    const yy = ((y * h + t * 220 * v) % (h + 20)) - 10,
      xx = x * w
    c.beginPath()
    c.moveTo(xx, yy)
    c.lineTo(xx - 2, yy + 12 * v)
    c.stroke()
  }
  c.fillStyle = 'rgba(210,218,230,.85)'
  c.font = `700 ${fs}px ${SERIF}`
  c.textAlign = 'left'
  c.textBaseline = 'top'
  c.fillText('以前', m * 0.06, m * 0.06)
  c.restore()
  c.save()
  c.beginPath()
  c.rect(dx, 0, w - dx, h)
  c.clip()
  const g = c.createRadialGradient(
    w * 0.75,
    h * 0.6,
    0,
    w * 0.75,
    h * 0.6,
    w * 0.6,
  )
  g.addColorStop(0, '#3a2410')
  g.addColorStop(1, '#120b05')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  c.globalCompositeOperation = 'lighter'
  for (const [x, y, ph, z] of s.lit) {
    const yy = (((y * h - t * (8 + z * 14)) % h) + h) % h
    glowDot(
      c,
      x * w,
      yy,
      3 + z * 9,
      '#ffb664',
      0.4 + 0.3 * Math.sin(t * 2 + ph),
    )
  }
  c.globalCompositeOperation = 'source-over'
  c.fillStyle = 'rgba(255,226,180,.92)'
  c.font = `700 ${fs}px ${SERIF}`
  c.textAlign = 'right'
  c.textBaseline = 'top'
  c.fillText('现在', w - m * 0.06, m * 0.06)
  c.restore()
  c.fillStyle = 'rgba(255,255,255,.7)'
  c.fillRect(dx - 0.5, 0, 1, h)
}
```

### G1 · 老胶片

#### G1 老胶片

- 分类：A–G 代码样片 · G 质感
- 长什么样：颗粒、闪烁、划痕、边上的漏光。
- 适合：回忆、旧时光、整片的统一质感
- 关键词：胶片、颗粒、漏光

#### 风格提示词

用代码（Canvas 2D）画一段"老胶片"的动画：颗粒、闪烁、划痕、边上的漏光。
适合讲：回忆、旧时光、整片的统一质感
关键词：胶片、颗粒、漏光

下面是我们自己写的参考实现：一个绘制函数 S.G1(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.G1 = (c, w, h, t, s, dpr) => {
  if (!s.init) {
    s.init = 1
    const r = rng(59)
    ;[s.nz, s.nx] = offscreen(256, 256, 1)
    const id = s.nx.createImageData(256, 256)
    for (let i = 0; i < id.data.length; i += 4) {
      const v = r() * 255
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v
      id.data[i + 3] = 255
    }
    s.nx.putImageData(id, 0, 0)
  }
  const jy = (Math.random() - 0.5) * 1.4
  c.save()
  c.translate(0, jy)
  c.fillStyle = vgrad(c, h, '#5b3a63', '#f0a36a')
  c.fillRect(0, -2, w, h + 4)
  const m = Math.min(w, h)
  glowDot(c, w * 0.68, h * 0.58, m * 0.4, '#ffd08a', 0.5)
  c.fillStyle = '#ffe3b0'
  c.beginPath()
  c.arc(w * 0.68, h * 0.58, m * 0.08, 0, TAU)
  c.fill()
  c.fillStyle = '#2a1626'
  c.beginPath()
  c.moveTo(0, h)
  for (let x = 0; x <= w; x += 8)
    c.lineTo(x, h * 0.72 - Math.sin((x / w) * Math.PI) * h * 0.12)
  c.lineTo(w, h)
  c.fill()
  const tx = w * 0.36,
    ty = h * 0.72 - Math.sin(0.36 * Math.PI) * h * 0.12
  c.fillRect(tx - 2, ty - m * 0.22, 4, m * 0.22)
  c.beginPath()
  c.arc(tx, ty - m * 0.24, m * 0.08, 0, TAU)
  c.arc(tx - m * 0.06, ty - m * 0.19, m * 0.06, 0, TAU)
  c.arc(tx + m * 0.06, ty - m * 0.19, m * 0.06, 0, TAU)
  c.fill()
  const px = w * 0.47,
    py = ty + h * 0.01
  c.beginPath()
  c.arc(px, py - m * 0.085, m * 0.016, 0, TAU)
  c.fill()
  c.fillRect(px - m * 0.012, py - m * 0.07, m * 0.024, m * 0.07)
  c.restore()
  c.globalAlpha = 0.22
  c.globalCompositeOperation = 'overlay'
  const ox = Math.random() * 256,
    oy = Math.random() * 256
  c.fillStyle = c.createPattern(s.nz, 'repeat')
  c.save()
  c.translate(-ox, -oy)
  c.fillRect(ox, oy, w, h)
  c.restore()
  c.globalCompositeOperation = 'source-over'
  c.globalAlpha = 1
  c.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`
  c.fillRect(0, 0, w, h)
  const lx = w * (0.1 + 0.08 * Math.sin(t * 0.5))
  glowDot(c, lx, h * 0.3, m * 0.7, '#ff7a2a', 0.22 + 0.1 * Math.sin(t * 1.3))
  if (Math.random() < 0.3) {
    c.fillStyle = 'rgba(255,240,220,.25)'
    c.fillRect(Math.random() * w, 0, 1, h)
  }
  const v = c.createRadialGradient(
    w / 2,
    h / 2,
    m * 0.3,
    w / 2,
    h / 2,
    Math.hypot(w, h) * 0.6,
  )
  v.addColorStop(0, 'rgba(0,0,0,0)')
  v.addColorStop(1, 'rgba(0,0,0,.6)')
  c.fillStyle = v
  c.fillRect(0, 0, w, h)
}
```

### G2 · 信号故障

#### G2 信号故障

- 分类：A–G 代码样片 · G 质感
- 长什么样：画面错位、颜色分离，突然闪一下。
- 适合：崩溃、混乱、话被打断
- 关键词：故障、错位、干扰

#### 风格提示词

用代码（Canvas 2D）画一段"信号故障"的动画：画面错位、颜色分离，突然闪一下。
适合讲：崩溃、混乱、话被打断
关键词：故障、错位、干扰

下面是我们自己写的参考实现：一个绘制函数 S.G2(c, w, h, t, s)，c 是 canvas 的 2D context，w/h 是宽高，t 是秒，s 是给这个函数存状态用的空对象。公共的小工具函数在同一文件夹的 _公共函数.js 里。

```js
S.G2 = (c, w, h, t, s) => {
  const tm = t % 5,
    burst =
      (tm > 1.2 && tm < 1.7) ||
      (tm > 3.1 && tm < 3.3) ||
      (tm > 3.6 && tm < 4.2),
    m = Math.min(w, h),
    fs = Math.min(w / 4.6, h / 3.2)
  c.fillStyle = '#060607'
  c.fillRect(0, 0, w, h)
  const dx = burst ? 4 + Math.random() * 10 : 1.2
  c.font = `900 ${fs}px ${SANS}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.globalCompositeOperation = 'lighter'
  c.fillStyle = '#ff2b2b'
  c.fillText('我没事。', w / 2 - dx, h / 2)
  c.fillStyle = '#00e1ff'
  c.fillText('我没事。', w / 2 + dx, h / 2)
  c.globalCompositeOperation = 'source-over'
  if (burst) {
    for (let k = 0; k < 7; k++) {
      const y = Math.random() * h,
        sh = 4 + Math.random() * h * 0.08,
        off = (Math.random() - 0.5) * w * 0.12
      c.drawImage(
        c.canvas,
        0,
        y * (c.canvas.height / h),
        c.canvas.width,
        sh * (c.canvas.height / h),
        off,
        y,
        w,
        sh,
      )
    }
    c.fillStyle = 'rgba(230,230,235,.8)'
    c.font = `400 ${fs * 0.22}px ${SANS}`
    c.fillText(
      '（其实不是）',
      w / 2 + (Math.random() - 0.5) * 8,
      h / 2 + fs * 0.78,
    )
  }
  c.fillStyle = 'rgba(0,0,0,.22)'
  for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1)
}
```

### B6 · 光速穿梭·爆炸·重聚

#### B6 光速穿梭·爆炸·重聚

> 同一份提示词，分别交给 Opus 5.5（High）和 DeepSeek-V4.1-Flash（1017，High）做出来的结果就在这个文件夹里。{{ }} 里是要你自己填的内容。

你是一位前端动效工程师。请写**一个完整的 index.html 文件**：只用原生 HTML + JavaScript + Canvas 2D，不要任何外部库、字体文件或图片。做一段 12 秒、**一镜到底**的动画：光速穿梭 → 连闯 5 个光环 → 刹车、粒子被吸向中心 → 爆炸 → 碎片旋转着重聚成标题字。整段是一台摄像机在 3D 空间里一直向前飞，**从头到尾不切镜**；同一批 4000 颗粒子先是星光线，后来变成爆炸的碎片，最后拼成标题。

#### 内容

- 标题：{{默认：俯仰观照}}
- 副标：{{默认：于江流见瞬息，于树木见永恒}}

#### 输出要求（必须照做）

1. 只输出一个 html 代码块，不要解释。代码必须完整可运行：不要用省略号，不要写"其余同上""此处略"。
2. canvas 固定 1920×1080；用 CSS 让它在窗口里等比缩放并居中，多出来的部分是黑边。
3. 画面是时间 t（秒）的纯函数 `draw(t)`。不要用 `Math.random`；所有随机都用带种子的 mulberry32(7)，只在启动时生成一次。不要在 draw 里保存上一帧的状态。同一个 t 每次画出来都一模一样。
4. 默认循环播放（requestAnimationFrame，t = 已播放秒数，对 12 取余）；按空格暂停/继续；网址带 `?t=5.7` 时只显示第 5.7 秒那一帧（静止）。

#### 常量

W=1920，H=1080，屏幕中心 (960,540)；N=4000 颗粒子；总长 12 秒；隧道长度 L=6000；基础焦距 F0=900。

#### 镜头（相机沿 z 轴前进。先把这几个函数写对）

```js
const V0 = 80,
  V1 = 2600
const z1 = (t) =>
  V0 * t +
  (V1 - V0) * (3 / 3.2) * Math.pow(Math.min(t, 3) / 3, 3.2) +
  V1 * Math.max(0, t - 3)
const Z5 = z1(5.0),
  zB = Z5 + 780,
  ZC = zB + 900,
  Z3 = z1(3),
  ZT = zB - 700
function camZ(t) {
  if (t <= 5.0) return z1(t) // 加速到光速
  if (t <= 5.6) {
    const u = (t - 5.0) / 0.6
    return Z5 + 2600 * 0.6 * (u - (u * u) / 2)
  } // 急刹车
  if (t <= 8.0) {
    const v = (t - 5.6) / 2.4
    return zB - 2200 * (1 - (1 - v) * (1 - v))
  } // 爆炸后猛地后撤
  return zB - 2200 - 120 * (t - 8.0) // 之后慢慢后撤
}
```

- **5 个光环**：第 k 个（k=0..4）在世界坐标 z = Z3 + 2600·(0.3 + 0.42k)，镜头穿过它的时间 tk = 3.3 + 0.42k；k 为偶数时颜色 (125,249,255)，奇数时 (255,213,154)；半径 R=260。
- **焦距** f(t) = 900 + 对每个 tk≤t 的环加 260·exp(−9(t−tk)) + （t≥5.6 时再加 520·exp(−6(t−5.6))）——每穿过一个环、以及爆炸的瞬间，画面会猛地"顶"一下。
- **翻滚** roll(t) = 0.02·sin(1.7t) + （t≥5.6 时再加 0.12·sin(2π·0.9·(t−5.6))·exp(−2.2(t−5.6))）。
- **抖动**：amp = （t≥5.6 ? 22·exp(−3.2(t−5.6)) : 0），偏移 = (sin(53t)·amp, cos(47t)·amp)。
- 画粒子、光环、核心和冲击波之前：`ctx.translate(960+抖动x, 540+抖动y); ctx.rotate(roll); ctx.translate(-960, -540)`；画完这些再 `restore`，闪白、字幕等不受翻滚和抖动影响。

#### 投影

一个点在"相机空间"的坐标 (X, Y, d)（d 是它到相机的距离）画在屏幕上：`sx = 960 + f·X/d`，`sy = 540 + f·Y/d`。

#### 每颗粒子的固定参数（启动时生成一次）

- `a`（0–2π）；`rho` = 220 + 1280·rand^0.8；`zw` = rand·L（隧道里的世界深度）；`s`（0–1）；`cls`（15% 为 1，其余为 0）；`ph`（0–2π）；`fq`（0.6–1.6）；
- 爆炸方向 `dir`：zz = −0.55 + 1.55·rand，φ = rand·2π，rxy = √(1−zz²)，dir = (rxy·cosφ, rxy·sinφ, zz)；
- 爆炸力度 `mag` = 300 + 2600·rand^1.6；
- 旋转量 `sw` = (1.2 + 2·rand)·（随机正负号）；
- 标题目标点 `(tx, ty)`：见下。

#### 标题的目标点

用 1200×400 的离屏 canvas，白色粗体字（`bold 280px "Noto Serif SC","Songti SC","SimSun",serif`，水平居中，`textBaseline='middle'`，位置 (600, 205)）写出标题；每隔 3 个像素取一个 alpha>128 的点，坐标换算成 ((x−600)·2.093, (y−200)·2.093)；带种子洗牌后取 N 个（不够就重复取，并加 ±3 的抖动）。第 i 颗粒子用第 i 个点。

#### 每颗粒子在时间 t 的相机空间位置（写成函数 `place(p, t)`，返回 X, Y, d）

- **t < 5.6（隧道）**：k = 1 − 0.92·smoothstep(5.0, 5.6, t)（5.0–5.6 秒粒子向画面中心收拢）；X = rho·cos(a)·k，Y = rho·sin(a)·k；d = ((zw − camZ(t)) mod L + L) mod L + 60。
- **5.6 ≤ t ≤ 8（爆炸）**：τ = min(1, (t−5.6)/2.4)，g = 1 − (1−τ)³；世界坐标 X = dir.x·mag·g，Y = dir.y·mag·g，Z = ZC + dir.z·mag·g；d = Z − camZ(t)。
- **t > 8（重聚）**：e = smoothstep(8, 10, t)；起点 E = (dir.x·mag, dir.y·mag, ZC + dir.z·mag)，终点 Tg = (tx, ty, ZT)；Q = E + (Tg − E)·e；再把 (Q.x, Q.y) 绕原点旋转 θ = sin(π·e)·sw；X, Y = 旋转后的结果，Z = Q.z；d = Z − camZ(t)。

#### 每帧怎么画

1. **背景** #05060A；再画一个中心 (960,540)、半径 700 的径向渐变：从 `rgba(30,60,90, 0.28·sf·(t<5.6 ? 1 : 0.4))` 到 `rgba(5,6,10,0)`。sf = 0.45 + 0.55·clamp(speed/2600, 0, 1)，speed 是相机当前速度：t<3 时 80+2520·(t/3)^2.2；3–5 秒 2600；5–5.6 秒 2600·(1−(t−5)/0.6)；其余 0。
2. 下面所有东西用 `globalCompositeOperation='lighter'`，`lineCap='round'`。
3. **粒子**：每颗画成一条线段，从"时间 tp 的屏幕位置"连到"时间 t 的屏幕位置"。tp = max(t − DT, t≥5.6 ? 5.6 : 0)，DT = (t<5.6 ? 0.03 : 0.06 − 0.03·smoothstep(8, 9, t))；tp 时刻用 tp 对应的焦距。只要任一端 d<30，或两端 d 相差超过 500（刚好绕回隧道开头），这一条就不画。
   - **颜色**：t<5.0：cls=1 为 (255,213,154)，否则 (191,232,255)；5.0–5.6：向白色按 smoothstep(5.0, 5.6, t) 混合；5.6–8：τ<0.4 时从白色混到橙 (255,176,74)，之后从橙混到洋红 (255,61,110)；8–10：从洋红混到暖白 (246,235,208)（按 smoothstep(8,10,t)）；t≥10：暖白。
   - **透明度**：t<5.6：(1 − d/L)^1.4·(0.25 + 0.55·s)·sf·1.6，限制在 0–1；t≥5.6：0.9·(0.7 + 0.3·sin(fq·t + ph))·(t<8 ? 1−0.4τ : 0.9)。
   - **线宽**：t<5.6：(0.9 + 1.8·s)·clamp(√(900/d), 0.5, 2.2)；t≥5.6：(2 + 3·s)·clamp(√(900/d), 0.6, 2.2)。
4. **光环（只在 t<5.6 时画！）**：对每个环，d = 环的 z − camZ(t)；d<40 或 d>5200 不画；否则沿半径 R=260 画一个 96 段的圆：点 = (960 + f·R·cosθ/d, 540 + f·R·sinθ/d)；线宽 clamp(6·900/d, 1.5, 16)，透明度 0.6·clamp(1 − d/5200, 0, 1)；画一遍之后，再用 3 倍线宽、1/4 透明度多画一遍当光晕。
5. **核心的光**：t≥4.4 且 dc = ZC − camZ(t) > 40 时，画一个白色径向渐变圆（中心 (960,540)，从 `rgba(255,255,255,0.9)` 到透明），半径 = 140000/dc·(0.4 + 0.6·smoothstep(4.4, 5.6, t))·(f/900)，t≥5.6 时再乘 exp(−3(t−5.6))。
6. **冲击波**：t≥5.6 时，ts = clamp((t−5.6)/1.2, 0, 1)，世界半径 Rw = 3600·(1 − (1−ts)³)；若 ts<1 且 dd = ZC − camZ(t) > 40：画一个白色描边圆，圆心 (960,540)，半径 f·Rw/dd，透明度 0.8·(1−ts)，线宽 1 + 8·(1−ts)。
7. 取消平移/旋转（`restore`），再依次画：
   - **闪白**：全屏白色矩形（lighter），透明度 = (t≥5.6 ? 0.95·exp(−9(t−5.6)) : 0.7·smoothstep(5.4, 5.6, t)) + 每个 t≥tk 的环加 0.3·exp(−14(t−tk)) + (t≥10 ? 0.35·exp(−8(t−10)) : 0)，总和限制到 1；
   - **标题凝固**（source-over）：透明度 0.9·smoothstep(9.7, 10.3, t)·(1 − smoothstep(11.4, 12, t))，在 (960, 545) 居中画标题，`bold 300px` 同样的字体，颜色 #F6EBD0；
   - **副标**：透明度 0.85·smoothstep(9.6, 10.4, t)·(1 − smoothstep(11.4, 12, t))，在 (960, 790) 居中，衬线体 40px，颜色 #EDE6D6；
   - **暗角**：径向渐变，半径 400→1150，从 `rgba(0,0,0,0)` 到 `rgba(0,0,0,0.55)`；
   - **首尾淡入淡出**：黑色全屏矩形，透明度 (1 − smoothstep(0, 0.35, t)) + smoothstep(11.4, 12, t)。

smoothstep(a, b, x)：t = clamp((x−a)/(b−a), 0, 1)，返回 t·t·(3 − 2t)。

#### 不要

`Math.random`；在 `draw` 里保存上一帧的状态；用 DOM 元素做动画；多余的颜色；把光环在爆炸后再画出来（镜头后撤时它们会"迎面"冒出来，必须不画）。

#### 写完后自己过一遍（不要输出）

- 同一个 t 刷新两次，画面是否一模一样？
- t=2.8 看到的是不是向四周拉长的星光线，中间有几个青色/琥珀色的环？
- t=5.3 是不是粒子被吸向中心、中心一团白光？t=5.7 是不是一团白色放射状的爆炸？
- t=9.5 是不是粒子在旋转着收拢？t=10.8 是不是清楚的标题字？
- 一帧画 4000 条线加 5 个环，会不会卡？
