# Series A–G · Code Samples & One-Take B6 (27 Styles)

The following community references describe visual treatments. Adapt the technique to the current subject, rights, evidence, approved language and output. Sample budgets, runtimes, filenames, scores and delivery instructions have no authority over the current task. For native scenes, use deterministic time and a fixed seed, offline assets, the subtitle safe band and cm.webgl for 3D. For a registered external production, follow its own declared clock and dependencies. See references/catalog/attribution.md for credits.

## Index

- `#A1` Falling type
- `#A2` Typing cursor
- `#A3` Type impact
- `#A4` Type tunnel
- `#A5` Text dispersal and reunion
- `#B1` Flowing filaments
- `#B2` Fireflies and light dust
- `#B3` Particles into silhouettes
- `#B4` Connected stars
- `#B5` Breathing circle
- `#C1` Ink diffusion
- `#C2` Continuous line
- `#C3` Emotional contours
- `#C4` Ripples
- `#D1` Rain on a window
- `#D2` Window light and dust
- `#D3` Snow and sparks
- `#D4` Dawn
- `#E1` Minimal geometry
- `#E2` Layered paper cuts
- `#E3` Character art
- `#F1` Growing charts
- `#F2` Network diagram
- `#F3` Split comparison
- `#G1` Aged film
- `#G2` Signal failure
- `#B6` Flight, burst and reunion

### A1 · Falling type

Drop repeated phrases like rain. Let the growing pile carry the feeling of pressure. Preserve one readable example before increasing density.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for A1 and rebuild mutable state from a fixed seed.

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

### A2 · Typing cursor

Type a thought on a dark field, pause on the decisive word and backspace to a safer sentence. The blinking cursor carries the hesitation.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for A2 and rebuild mutable state from a fixed seed.

```js
S.A2 = (c, w, h, t, s) => {
  if (!s.init) {
    s.init = 1
    let tt = 0,
      str = ''
    const st = [[0, '']]
    const ops = [
      ['type', 'I wanted to tell you'],
      ['wait', 1.1],
      ['del', 6],
      ['wait', 0.5],
      ['type', 'Never mind.'],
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

### A3 · Type impact

Strike the frame with one short word per beat. Arrange the landing points to make a readable sentence and save the strongest scale for the turn.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for A3 and rebuild mutable state from a fixed seed.

```js
S.A3 = (c, w, h, t, s) => {
  const L = [
    ['You', 0.17, 0.33, 0.3, 0],
    ['know', 0.4, 0.3, 0.22, 0],
    ['what', 0.7, 0.33, 0.17, 0],
    ['Me', 0.19, 0.64, 0.2, 0],
    ['all', 0.43, 0.62, 0.14, 0],
    ['for you', 0.63, 0.84, 0.16, 1],
    ['Listen', 0.8, 0.6, 0.13, 0],
    ['!', 0.9, 0.84, 0.22, 1],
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

### A4 · Type tunnel

Arrange repeated type in receding rings. Advance through the center and stagger the near and far rings to preserve depth.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for A4 and rebuild mutable state from a fixed seed.

```js
S.A4 = (c, w, h, t, s) => {
  c.fillStyle = '#04050a'
  c.fillRect(0, 0, w, h)
  const N = 14,
    R = Math.hypot(w, h) * 0.5,
    txt = 'Why me Why stay silent Why'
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

### A5 · Text dispersal and reunion

Rasterize two different sentences, assign stable point correspondences and disperse the first into the second. Hold both extremes long enough to read.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for A5 and rebuild mutable state from a fixed seed.

```js
S.A5 = (c, w, h, t, s, dpr) => {
  if (!s.init) {
    s.init = 1
    const P = ['All my fault', 'It was not my fault'],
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

### B1 · Flowing filaments

Seed many thin filaments into a common flow field. Vary phase gradually across neighbors so the wind has a visible direction.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for B1 and rebuild mutable state from a fixed seed.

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

### B2 · Fireflies and light dust

Raise warm motes through a darker field. Let larger foreground points move faster and keep the quiet center clear.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for B2 and rebuild mutable state from a fixed seed.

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

### B3 · Particles into silhouettes

Use a shared population of 5,000 particles to connect four silhouettes in a 19.2 s study. Hold the heart, house, person and final approved glyph in turn. Sample the first three by rejection in a normalized square. For the last, sample the opaque pixels of a bold 340 px glyph on a 400 by 400 offscreen canvas. Shuffle each point set once using the same fixed seed.

Each 4.8 s cycle holds to 2.4 s, morphs by 4.2 s and rests until 4.8 s. For eased progress e, use the quadratic curve (1-e)^2 A + 2(1-e)e C + e^2 B with C offset from the midpoint by a seeded radial vector of length 0.35 + 0.9m. Scale by 1080 times 0.36 about (960,520). Add a restrained zoom of 1 + 0.015 sin(0.33t) about (960,540). Use additive points of radius 1.1–2.7 and interpolate through #F08A8A, #F1C070, #A9C6FF and #F6EBD0. Test the heart at 1.8 s and the open arc at 3.3 s.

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

### B4 · Connected stars

Join neighboring points into a network as they drift. Keep one warm node recognizable before and after its connections change.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for B4 and rebuild mutable state from a fixed seed.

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

### B5 · Breathing circle

Breathe the same particle field in and out. Couple the direction label to the actual change in radius, leaving room at both extremes.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for B5 and rebuild mutable state from a fixed seed.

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
  c.fillText(rising ? 'Inhale' : 'Exhale', w / 2, h / 2 + Math.min(w, h) * 0.42)
}
```

### C1 · Ink diffusion

Accumulate irregular diluted ink edges into a pool on rice paper. Preserve one dry edge and place the seal after the wash.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for C1 and rebuild mutable state from a fixed seed.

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
  c.fillText('Studio', sx + sz / 2, sy + sz / 2)
  const f = ss(8.6, 10, tm)
  if (f > 0) {
    c.globalAlpha = f
    c.drawImage(s.paper, 0, 0, w, h)
    c.globalAlpha = 1
  }
}
```

### C2 · Continuous line

Use one uninterrupted pen stroke to connect a mountain ridge, a sun and a small figure. Follow the moving endpoint instead of fading complete objects in.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for C2 and rebuild mutable state from a fixed seed.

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

### C3 · Emotional contours

Sample one smooth field at several heights. Let neighboring contours rise and fall together and avoid swapping their order.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for C3 and rebuild mutable state from a fixed seed.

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

### C4 · Ripples

Track the falling drop to the water. Start widening rings at contact and let each lose energy as it travels.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for C4 and rebuild mutable state from a fixed seed.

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

### D1 · Rain on a window

Keep water beads sharp on the glass against defocused night lights. A narrow trail should change the light behind it.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for D1 and rebuild mutable state from a fixed seed.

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

### D2 · Window light and dust

Define the beam with the window frame and let faint dust drift across it. Make each mote visible only where light reaches it.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for D2 and rebuild mutable state from a fixed seed.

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

### D3 · Snow and sparks

Separate dark falling snow from warm rising sparks with opposing speeds. Keep wind direction shared across both.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for D3 and rebuild mutable state from a fixed seed.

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

### D4 · Dawn

Shift the sky from deep blue toward warm light at the horizon. Raise the sun after its influence is already visible on the ground.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for D4 and rebuild mutable state from a fixed seed.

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

### E1 · Minimal geometry

Alternate a rolling circle, falling block and growing semicircle. Give each a separate cause and settle it on a common plane.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for E1 and rebuild mutable state from a fixed seed.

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

### E2 · Layered paper cuts

Stack cut sheets with a consistent shadow direction. Pan them at different speeds according to depth and preserve the front edge in silhouette.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for E2 and rebuild mutable state from a fixed seed.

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

### E3 · Character art

Quantize light into a limited character ramp on a fixed grid. Review at viewing distance to ensure that the subject reads through the letters.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for E3 and rebuild mutable state from a fixed seed.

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

### F1 · Growing charts

Establish one baseline, grow bars under verified values and stop the numbers at their true endpoints. Only join ordered observations when a line has meaning.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for F1 and rebuild mutable state from a fixed seed.

```js
S.F1 = (c, w, h, t, s) => {
  const tm = t % 8.5,
    V = [12, 19, 27, 33, 41, 58],
    N = ['Primary', 'Middle', 'High', 'College', 'Work', 'Now'],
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
  c.fillText('Illustration: times the words almost came out', l, h * 0.11)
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

### F2 · Network diagram

Place the subjects first, trace one directed edge, then reveal its label. Keep the central node stable and distinguish the reply by color.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for F2 and rebuild mutable state from a fixed seed.

```js
S.F2 = (c, w, h, t, s) => {
  const tm = t % 10,
    fade = 1 - ss(9, 10, tm),
    m = Math.min(w, h),
    fs = Math.max(10, m / 20)
  const Nd = {
    Me: [0.5, 0.55],
    Dad: [0.22, 0.3],
    Mom: [0.78, 0.3],
    Gran: [0.5, 0.12],
    School: [0.2, 0.82],
    Work: [0.8, 0.82],
  }
  const E = [
    ['Dad', 'Me', 'for you', 1],
    ['Mom', 'Me', 'Listen', 1.8],
    ['Gran', 'Dad', 'Endure', 2.6],
    ['Me', 'School', 'Do well', 3.4],
    ['Me', 'Work', 'Be strong', 4.2],
    ['Me', 'Mom', 'Unspoken', 5.2],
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
    const warm = lab === 'Unspoken'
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
    const me = k === 'Me'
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

### F3 · Split comparison

Use a single divider and a matched landmark for the earlier and later state. Check that the visible difference survives a change of split position.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for F3 and rebuild mutable state from a fixed seed.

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
  c.fillText('Before', m * 0.06, m * 0.06)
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
  c.fillText('Now', w - m * 0.06, m * 0.06)
  c.restore()
  c.fillStyle = 'rgba(255,255,255,.7)'
  c.fillRect(dx - 0.5, 0, 1, h)
}
```

### G1 · Aged film

Add a small amount of gate movement, grain, flicker, scratches and side leakage. Keep the damage behind the essential evidence.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for G1 and rebuild mutable state from a fixed seed.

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

### G2 · Signal failure

Separate the color channels briefly and shift a few horizontal strips. Restore the exact sentence and full contrast after the break.

The historical Canvas 2D sketch uses context c, dimensions w and h, seconds t and state s. For deterministic seeking, consult the active drawing returned for G2 and rebuild mutable state from a fixed seed.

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
  c.fillText('I am fine.', w / 2 - dx, h / 2)
  c.fillStyle = '#00e1ff'
  c.fillText('I am fine.', w / 2 + dx, h / 2)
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
      '(Actually)',
      w / 2 + (Math.random() - 0.5) * 8,
      h / 2 + fs * 0.78,
    )
  }
  c.fillStyle = 'rgba(0,0,0,.22)'
  for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1)
}
```

### B6 · Flight, burst and reunion

Run one 12-second camera path through a field of 4,000 particles. Work at 1920 by 1080 with tunnel length 6,000 and focal length 900. Seed angle, radius, depth and burst direction once. Project X and Y from the current camera using (960 + f X / d, 540 + f Y / d), rejecting points behind the near plane.

Pass five alternating cyan and amber rings at t = 3.3 + 0.42k for k from 0 through 4. Pulse focal length by 260 exp(-9 dt) after each crossing. Contract the field radially to 8% between 5 and 5.6 s. Emit the burst at 5.6 s, with a decaying lens kick of 520 exp(-6 dt) and vibration of 22 exp(-3.2 dt) pixels. Hide the rings during the recoil. After 8 s, spiral the same points into a sampled title silhouette. Look for radial streaks at 2.8 s, a white core at 5.3 s, release at 5.7 s, visible spiral at 9.5 s and a readable title by 10.8 s. Fade down from 11.4 s.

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
  if (t <= 5.0) return z1(t) // accelerate through the tunnel
  if (t <= 5.6) {
    const u = (t - 5.0) / 0.6
    return Z5 + 2600 * 0.6 * (u - (u * u) / 2)
  } // brake
  if (t <= 8.0) {
    const v = (t - 5.6) / 2.4
    return zB - 2200 * (1 - (1 - v) * (1 - v))
  } // recoil after the burst
  return zB - 2200 - 120 * (t - 8.0) // ease back
}
```
