# Cutroom drawings · series-r

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### R1 · Rainy neon city

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Cinematic 1-point perspective rainy cyber alley (no outlines, cold cyan fog + crimson/warm-amber key, dark shuttered foreground)
const act1 = phase(0, 2.0), act2 = phase(1.5, 3.8), act3 = phase(3.4, 5.8)
const camZoom = 0.94 + ease(u) * 0.14
const camPanX = -12 + act2 * 16 - act3 * 6
const camPanY = 10 - act1 * 10 - act3 * 4
const vpX = 480, vpY = 252, wetY = 294

c.save()
c.translate(480, 270); c.scale(camZoom, camZoom); c.translate(-480 - camPanX, -270 - camPanY)

const skyG = c.createLinearGradient(0, -40, 0, wetY + 12)
skyG.addColorStop(0, '#02070c'); skyG.addColorStop(0.45, '#071b26'); skyG.addColorStop(0.8, '#124152'); skyG.addColorStop(1, '#266d80')
bg(skyG)

for (let i = 0; i < 24; i++) {
  const bx = i * 44 - 40, bh = 68 + rand(i * 11 + 3) * 182, bw = 32 + rand(i * 7 + 5) * 28
  const da = 0.25 + Math.abs(bx + bw / 2 - vpX) / 860 * 0.58
  c.fillStyle = 'rgba(6,20,30,' + da.toFixed(2) + ')'
  c.fillRect(bx, wetY - bh, bw, bh + 8)
  for (let w = 0; w < 8; w++) if (rand(i * 23 + w * 5) > 0.72) {
    c.fillStyle = rand(i + w) > 0.8 ? 'rgba(255,158,96,0.24)' : 'rgba(102,232,248,0.2)'
    c.fillRect(bx + 6 + (w % 3) * 8, wetY - bh + 14 + Math.floor(w / 3) * 18, 4, 6)
  }
}

// Bright volumetric cyan-gold fog canyon core at vanishing point
const hazeC = c.createRadialGradient(vpX, vpY + 6, 10, vpX, vpY + 6, 310)
hazeC.addColorStop(0, 'rgba(255,232,174,' + (0.64 + act2 * 0.24).toFixed(2) + ')')
hazeC.addColorStop(0.24, 'rgba(128,244,248,' + (0.48 + act1 * 0.16).toFixed(2) + ')')
hazeC.addColorStop(0.6, 'rgba(30,114,132,0.28)')
hazeC.addColorStop(1, 'rgba(5,16,24,0)')
c.fillStyle = hazeC; c.fillRect(0, 0, 960, wetY + 40)

// Far alley warm lantern shopfront (unstroked luminous golden core)
c.save(); c.globalAlpha = 0.62 + act1 * 0.38
shade(vpX, vpY + 18, 148, '#ffc066bb')
box(vpX - 46, vpY - 14, 92, 56, '#7a2f1e', 2)
box(vpX - 40, vpY - 4, 80, 42, '#f8a846', 2)
for (let k = 0; k < 4; k++) box(vpX - 35 + k * 18, vpY + 2, 13.5, 30, '#fff4cc', 1.5)
box(vpX - 48, vpY - 18, 96, 12, '#3a121b', 1)
c.restore()

// Receding perspective alley facades (far to near) with zero outlines & dark foreground roller shutters
const leftWords = ['@{t1}', '@{t2}', '@{t3}', '@{t4}', '@{t5}', '@{t6}']
const rightWords = ['@{t7}', '@{t8}', '@{t9}', '@{t10}', '@{t11}', '@{t12}']
const signRows = []
for (let depth = 5; depth >= 0; depth--) {
  const f = depth / 5, near = 1 - f
  const spread = 54 + near * near * 340
  const wallH = 74 + near * near * 270, wallTop = wetY - wallH
  for (const side of [-1, 1]) {
    const edgeX = vpX + side * spread
    const outerX = side < 0 ? edgeX - (110 + near * 190) : edgeX + (110 + near * 190)
    const wallW = Math.abs(outerX - edgeX), bx = Math.min(edgeX, outerX)
    const rC = Math.round(16 - near * 11), gC = Math.round(48 - near * 36), bC = Math.round(60 - near * 42)
    c.fillStyle = 'rgb(' + rC + ',' + gC + ',' + bC + ')'
    c.fillRect(bx, wallTop - 16, wallW, wallH + 22)

    const bevelW = Math.max(4, 15 * near), bevelX = side < 0 ? edgeX - bevelW : edgeX
    const bGrad = c.createLinearGradient(bevelX, 0, bevelX + bevelW, 0)
    const rimCol = side < 0 ? 'rgba(66,226,242,' : 'rgba(255,82,136,'
    bGrad.addColorStop(0, side < 0 ? 'rgba(8,22,32,0)' : rimCol + (0.14 + near * 0.28).toFixed(2) + ')')
    bGrad.addColorStop(1, side < 0 ? rimCol + (0.14 + near * 0.28).toFixed(2) + ')' : 'rgba(8,22,32,0)')
    c.fillStyle = bGrad; c.fillRect(bevelX, wallTop, bevelW, wallH)

    // Dark closed corrugated roller shutters on closest 2 facades to suppress foreground brightness
    if (depth <= 1) {
      const shH = 68 + near * 76, shY = wetY - shH, shW = 90 + near * 115
      const shX = side < 0 ? edgeX - shW + 4 : edgeX - 4
      c.fillStyle = '#04090e'; c.fillRect(shX, shY, shW, shH + 6)
      for (let slat = 0; slat < shH; slat += 7) {
        c.fillStyle = slat % 14 === 0 ? '#0d1a24' : '#02060a'
        c.fillRect(shX, shY + slat, shW, 3)
      }
    }

    const word = (side < 0 ? leftWords : rightWords)[depth]
    const delay = 0.2 + (5 - depth) * 0.25 + (side > 0 ? 0.14 : 0)
    const onP = phase(delay, delay + 0.55)
    const flk = onP < 0.99 ? (0.4 + 0.6 * Math.abs(sin(time * 28 + depth * 4))) * onP : (0.9 + 0.1 * sin(time * 8 + depth * 3.1 + side))
    const isHoriz = depth === 0 && side === 1
    const sw = isHoriz ? 102 : Math.max(14, 16 + near * 32)
    const sh = isHoriz ? 64 : Math.max(44, 48 + near * 112)
    const sx = side < 0 ? edgeX - sw * 0.2 : (isHoriz ? edgeX - sw * 0.85 : edgeX - sw * 0.78)
    const sy = wallTop + (isHoriz ? 74 : (depth === 0 ? 64 : 18 + (depth % 2) * 20))
    const isPink = (depth + (side > 0 ? 1 : 0)) % 2 === 0
    const neonCol = isPink ? '#ff336f' : (depth % 3 === 0 ? '#ff8b3d' : '#33eeff')
    const glowCol = isPink ? 'rgba(255,51,111,' : (depth % 3 === 0 ? 'rgba(255,139,61,' : 'rgba(51,238,255,')
    signRows.push({ sx, sy, sw, sh, neonCol, glowCol, near, flk })

    if (flk > 0.05) {
      const hg = c.createRadialGradient(sx + sw / 2, sy + sh / 2, 4, sx + sw / 2, sy + sh / 2, Math.max(sw, sh) * 1.2)
      hg.addColorStop(0, glowCol + (0.46 * flk * (0.45 + near * 0.55)).toFixed(2) + ')')
      hg.addColorStop(1, glowCol + '0)')
      c.fillStyle = hg; c.fillRect(sx - sh, sy - sh, sw + sh * 2, sh * 3)
    }

    c.save(); c.globalAlpha = 0.24 + 0.76 * flk
    box(sx, sy, sw, sh, isPink ? '#3a0d22' : (depth % 3 === 0 ? '#3a1a0d' : '#092a36'), 3)
    c.shadowColor = neonCol; c.shadowBlur = (10 + near * 20) * flk
    box(sx + 2, sy + 2, sw - 4, 2.4, neonCol, 1); box(sx + 2, sy + sh - 4.4, sw - 4, 2.4, neonCol, 1)
    box(sx + 2, sy + 2, 2.4, sh - 4, neonCol, 1); box(sx + sw - 4.4, sy + 2, 2.4, sh - 4, neonCol, 1)
    if (isHoriz) {
      text(word, sx + sw / 2, sy + sh * 0.7, 40, '#ffeef4', 'Songti SC', 800)
    } else {
      const fs = Math.max(8.5, 9 + near * 14)
      for (let ch = 0; ch < word.length; ch++) {
        text(word[ch], sx + sw / 2, sy + (sh / (word.length + 1)) * (ch + 1) + fs * 0.34, fs, '#fff5ee', 'Songti SC', 700)
      }
    }
    c.restore()
  }
  if (depth >= 2) { c.fillStyle = 'rgba(26,84,102,' + (0.14 * f).toFixed(2) + ')'; c.fillRect(0, 0, 960, wetY + 6) }
}

for (let w = 0; w < 5; w++) path('M-20 ' + (22 + w * 28) + 'Q480 ' + (68 + w * 34) + ' 980 ' + (34 + ((w * 37) % 110)), 'rgba(5,14,22,0.72)', 1.2)

// Wet asphalt road surface occupying lower half with shimmering stretched rain-rippled reflections
const roadG = c.createLinearGradient(0, wetY, 0, 560)
roadG.addColorStop(0, '#0c2736'); roadG.addColorStop(0.28, '#081a24'); roadG.addColorStop(0.7, '#051018'); roadG.addColorStop(1, '#03080e')
box(-40, wetY, 1040, 280, roadG)

const curbL = c.createLinearGradient(426, wetY, 40, 540)
curbL.addColorStop(0, 'rgba(72,232,248,0.26)'); curbL.addColorStop(1, 'rgba(72,232,248,0.02)')
path('M426 ' + wetY + 'L22 545L58 545L438 ' + wetY + 'Z', curbL)
path('M534 ' + wetY + 'L938 545L902 545L522 ' + wetY + 'Z', curbL)

for (const s of signRows) {
  if (s.flk < 0.08) continue
  const cx = s.sx + s.sw * 0.5, startY = wetY + 6 + (1 - s.near) * 10, maxLen = 100 + s.near * 155
  for (let k = 0; k < 20; k++) {
    const tR = k / 20, ry = startY + tR * maxLen
    if (ry > 548) break
    const waveOff = sin(time * 4.2 + k * 0.85 + cx * 0.02) * (4 + tR * 12)
    const rw = (s.sw * 0.75 + tR * 28) * (0.65 + 0.55 * rand(k * 13 + cx))
    c.fillStyle = s.glowCol + ((1 - tR) * 0.36 * s.flk).toFixed(2) + ')'
    c.fillRect(cx - rw / 2 + waveOff, ry, rw, 2.5 + tR * 2.2)
  }
}

for (let k = 0; k < 54; k++) {
  const tR = k / 54, ry = wetY + 4 + tR * 246
  const rw = (34 + tR * 165) * (0.55 + 0.6 * rand(k * 9 + 2))
  const shift = sin(time * 3.1 + k * 0.55) * (6 + tR * 18)
  const warmA = (1 - tR * 0.7) * (0.4 + act2 * 0.18)
  c.fillStyle = k % 3 === 0 ? 'rgba(128,244,252,' + (warmA * 0.82).toFixed(2) + ')' : 'rgba(255,196,112,' + warmA.toFixed(2) + ')'
  c.fillRect(vpX - rw / 2 + shift, ry, rw, 2.2 + tR * 2.4)
}

// Passing distant headlight sweep across far fog in Beat 2
const sweepP = phase(1.9, 3.5)
if (sweepP > 0 && sweepP < 1) {
  const hx = 360 + sweepP * 260
  shade(hx, wetY - 12, 102, '#ffe8b066')
  for (let k = 0; k < 12; k++) {
    c.fillStyle = 'rgba(255,230,164,' + ((1 - k / 12) * 0.3 * sin(sweepP * pi)).toFixed(2) + ')'
    c.fillRect(hx - 24 - k * 2, wetY + 6 + k * 10, 48 + k * 4, 2.5)
  }
}

// Drifting street steam billowing from left grate into warm center beam
for (let s = 0; s < 9; s++) {
  const sp = (time * 0.24 + s * 0.13) % 1
  const sx = 310 + sp * 180 + sin(time * 1.4 + s) * 18, sy = wetY + 12 - sp * 92, sr = 26 + sp * 54
  const sg = c.createRadialGradient(sx, sy, 2, sx, sy, sr)
  sg.addColorStop(0, 'rgba(158,242,250,' + (sin(sp * pi) * 0.16).toFixed(2) + ')'); sg.addColorStop(1, 'rgba(158,242,250,0)')
  c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, sr, 0, pi * 2); c.fill()
}

// Lone pedestrian with translucent crimson-lit umbrella walking down wet alley
const walkP = ease((time - 0.9) / 5.1)
const figX = 562 - walkP * 116, figY = 430 - walkP * 86, figScale = 1.08 - walkP * 0.42, stride = sin(time * 6.2)
local(figX, figY + Math.abs(stride) * 2.4, 0, () => {
  c.scale(figScale, figScale)
  c.save(); c.globalAlpha = 0.36; c.scale(1, -0.78)
  path('M-16 0L-11 -64H11L16 0Z', '#07121c'); path('M-46 -68Q0 -116 46 -68Q0 -76 -46 -68Z', '#ff3b6f')
  c.restore()
  const lLeg = stride * 10
  path('M-9 -4L' + (-12 + lLeg) + ' 26L' + (-4 + lLeg) + ' 26L-2 -4Z', '#060c13')
  path('M3 -4L' + (6 - lLeg) + ' 26L' + (14 - lLeg) + ' 26L10 -4Z', '#060c13')
  path('M-17 4L-12 -52Q0 -58 12 -52L19 4Q0 9 -17 4Z', '#09111b')
  path('M-12 -52L-17 4L-12 4L-8 -50Z', 'rgba(84,236,248,0.32)')
  path('M12 -52L19 4L14 4L9 -50Z', 'rgba(255,190,108,0.28)')
  dot(0, -60, 8.5, '#070d14')
  c.save(); c.shadowColor = '#ff2f6a'; c.shadowBlur = 18
  const umbG = c.createRadialGradient(0, -88, 6, 0, -68, 56)
  umbG.addColorStop(0, '#ff80a0'); umbG.addColorStop(0.55, '#eb265e'); umbG.addColorStop(1, '#7a1030')
  path('M-52 -66Q-28 -108 0 -108Q28 -108 52 -66Q22 -74 0 -70Q-22 -74 -52 -66Z', umbG)
  c.restore(); line(0, -72, 0, -24, '#b8d4e0', 1.4)
})

const flG = c.createLinearGradient(80, 0, 880, 0)
flG.addColorStop(0, 'rgba(72,242,255,0)'); flG.addColorStop(0.35, 'rgba(72,242,255,' + (0.11 + 0.05 * sin(time * 2.2)).toFixed(2) + ')')
flG.addColorStop(0.5, 'rgba(255,238,204,' + (0.24 + 0.08 * sin(time * 2.2)).toFixed(2) + ')'); flG.addColorStop(0.65, 'rgba(72,242,255,' + (0.11 + 0.05 * sin(time * 2.2)).toFixed(2) + ')')
flG.addColorStop(1, 'rgba(72,242,255,0)')
box(80, vpY + 8, 800, 3.8, flG)

c.beginPath()
for (let i = 0; i < 300; i++) {
  const spd = i < 110 ? 640 : 420
  const rx = ((rand(i * 5 + 1) * 1160 - time * (spd * 0.16)) % 1160 + 1160) % 1160 - 100
  const ry = ((rand(i * 11 + 19) * 620 + time * spd) % 620) - 40, len = i < 110 ? 28 : 16
  c.moveTo(rx, ry); c.lineTo(rx - len * 0.18, ry + len)
}
c.strokeStyle = 'rgba(170,240,252,0.3)'; c.lineWidth = 1; c.stroke()

many(16, (i, a, b) => {
  const f = (time * 1.9 + a * 5.2) % 1, rx = 110 + b * 740, ry = wetY + 18 + a * 204
  const rad = 3 + f * (12 + (ry - wetY) * 0.08)
  c.strokeStyle = 'rgba(154,240,252,' + ((1 - f) * 0.4).toFixed(2) + ')'; c.lineWidth = 1
  c.beginPath(); c.ellipse(rx, ry, rad, rad * 0.22, 0, 0, pi * 2); c.stroke()
})
c.restore()

const vig = c.createRadialGradient(480, 270, 230, 480, 270, 620)
vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(2,7,12,0.54)')
box(0, 0, 960, 540, vig)
```

### R2 · Retro anime

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// 80s-90s cel-shaded anime night highway chase (flat cel + hard shadow + hard highlight + colored ink + airbrush speed-streaks + VHS bleed)
const act1 = phase(0, 1.8), act2 = phase(1.3, 3.8), act3 = phase(3.6, 5.9)
const dutchAngle = -0.048 + sin(time * 1.2) * 0.008 - act3 * 0.012
const camZoom = 1.03 + act1 * 0.04 + act3 * 0.05
const roadScroll = time * 540

c.save()
c.translate(480, 270); c.scale(camZoom, camZoom); c.rotate(dutchAngle); c.translate(-480, -270)

const sky = c.createLinearGradient(0, -60, 0, 420)
sky.addColorStop(0, '#07141d'); sky.addColorStop(0.42, '#0f2a38'); sky.addColorStop(0.76, '#1e4857'); sky.addColorStop(1, '#346672')
bg(sky)
shade(620, 218, 290, '#4fe6ce2a'); shade(260, 290, 220, '#ff8e5324')

// Low-angle looming skyscrapers scrolling fast horizontally
const towerDefs = [
  [40, 112, 330, -0.045, '#0b1e29', '#193c4d'], [184, 126, 392, -0.032, '#091924', '#163546'],
  [342, 96, 298, -0.015, '#0d222e', '#1e4457'], [472, 138, 416, 0.012, '#081721', '#173849'],
  [646, 118, 368, 0.028, '#0c202c', '#1c4054'], [794, 132, 342, 0.042, '#091822', '#173647'],
  [960, 118, 384, 0.034, '#0b1d28', '#193b4c']
]
for (let pass = 0; pass < 2; pass++) {
  const ox = -((roadScroll * 0.28) % 1120) + pass * 1120
  for (let i = 0; i < towerDefs.length; i++) {
    const [tx, tw, th, tilt, col, lit] = towerDefs[i], bx = tx + ox
    if (bx > 1060 || bx + tw < -140) continue
    local(bx + tw / 2, 410, tilt, () => {
      box(-tw / 2, -th, tw, th, col); box(-tw / 2, -th, 10, th, lit)
      c.strokeStyle = '#040b12'; c.lineWidth = 2; c.strokeRect(-tw / 2, -th, tw, th)
      line(0, -th, 0, -th - 30, '#1f4959', 2)
      if ((Math.floor(time * 2.5 + i)) % 2 === 0) dot(0, -th - 30, 3.2, '#ff4d6d')
      for (let r = 0; r < 14; r++) for (let k = 0; k < 4; k++) {
        const s = i * 71 + r * 13 + k * 3
        if (rand(s) > 0.42) box(-tw / 2 + 16 + k * ((tw - 28) / 4), -th + 18 + r * 22, 11, 10, rand(s + 9) > 0.78 ? '#6ef7ff' : (rand(s + 4) > 0.5 ? '#ffd478' : '#8fd6c8'))
      }
    })
  }
}

// Airbrushed horizontal speed-blur smears drawn OVER background buildings (BEFORE crisp signs!)
for (let i = 0; i < 56; i++) {
  const sy = 20 + rand(i * 17 + 3) * 358
  const sx = ((rand(i * 11 + 5) * 1240 - roadScroll * (1.25 + rand(i) * 0.95)) % 1240 + 1240) % 1240 - 160
  const sw = 100 + rand(i * 7) * 230
  const sg = c.createLinearGradient(sx, sy, sx + sw, sy)
  const sc = i % 3 === 0 ? 'rgba(98,246,236,' : (i % 3 === 1 ? 'rgba(255,220,132,' : 'rgba(255,108,136,')
  sg.addColorStop(0, sc + '0)'); sg.addColorStop(0.5, sc + (0.16 + rand(i + 2) * 0.18).toFixed(2) + ')'); sg.addColorStop(1, sc + '0)')
  c.fillStyle = sg; c.fillRect(sx, sy, sw, 2.2 + rand(i * 3) * 3.4)
}

// Crisp diegetic NEO & highway neon signs drawn AFTER airbrush speed-blur
const neoX = 564 - ((roadScroll * 0.12) % 240) + 110
local(neoX, 138, 0.018, () => {
  line(-48, 28, -48, 232, '#0c1f2b', 6); line(48, 28, 48, 232, '#0c1f2b', 6); line(-48, 86, 48, 124, '#0c1f2b', 3)
  c.save(); c.globalAlpha = 0.88 + 0.12 * sin(time * 12)
  shade(0, 0, 102, '#ffe66d66')
  box(-64, -32, 128, 62, '#ffd84d', 4); box(-58, -26, 116, 50, '#fff29c', 2)
  c.strokeStyle = '#1b1429'; c.lineWidth = 3; c.strokeRect(-64, -32, 128, 62)
  text('NEO', 0, 14, 42, '#181426', 'Impact', 900)
  c.restore()
})
const sign2X = 186 - ((roadScroll * 0.14) % 260) + 120
local(sign2X, 194, -0.02, () => {
  box(-22, -64, 44, 124, '#140c24', 3); c.strokeStyle = '#ff3878'; c.lineWidth = 2.6; c.strokeRect(-22, -64, 44, 124)
  for (let k = 0; k < 3; k++) text('@{t1}'[k], 0, -32 + k * 34, 22, '#ffe8f0', 'PingFang SC', 800)
})

// Sweeping curved elevated highway overpass deck & concrete guardrail
path('M-80 398Q460 356 1060 394L1060 580L-80 580Z', '#12222d')
path('M-80 374Q460 332 1060 370L1060 398Q460 360 -80 402Z', '#223e4d')
path('M-80 374Q460 332 1060 370', '#8ef2e8', 2.6)
path('M-80 400Q460 358 1060 396', '#08121a', 2.4)

for (let i = 0; i < 7; i++) {
  const px = ((i * 210 - roadScroll * 0.95) % 1470 + 1470) % 1470 - 140
  const py = 374 - sin(clamp((px + 80) / 1140) * pi) * 32
  line(px, py, px - 10, py - 118, '#0b1822', 5); line(px - 10, py - 118, px + 26, py - 110, '#0b1822', 4)
  shade(px + 26, py - 108, 44, '#ffe89c66'); dot(px + 26, py - 108, 4.5, '#fff8dc')
}
for (let i = 0; i < 14; i++) {
  const f = ((i / 14) - (time * 0.85) % 1 + 1) % 1
  const lx = -90 + f * 1160, ly = 448 - sin(f * pi) * 24
  line(lx, ly, lx + 74, ly - 1.5, '#ffe59c88', 4.5)
}
for (let i = 0; i < 18; i++) {
  const sx = ((rand(i * 19) * 1160 - roadScroll * 1.45) % 1160 + 1160) % 1160 - 100
  line(sx, 408 + rand(i * 7 + 2) * 130, sx + 96 + rand(i) * 80, 408 + rand(i * 7 + 2) * 130, 'rgba(130,235,245,0.18)', 1.5)
}

// Hero Akira-style cel-shaded cyber motorcycle & leaning helmeted rider (1.2x heroic scale!)
const bikeX = -60 + act1 * 215 + act2 * 355 + act3 * 125 + sin(time * 9) * 4
const bikeY = 432 - sin(clamp((bikeX + 80) / 1140) * pi) * 22 + sin(time * 22) * 1.4
const boostFlame = phase(3.7, 4.4) * (0.75 + 0.25 * sin(time * 36))

// Twin blazing golden-crimson tail-light ribbons arcing behind the motorcycle
if (bikeX > -40) {
  c.save(); c.shadowColor = '#ff2a5f'; c.shadowBlur = 24
  for (const [dy, wO, cO, cC] of [[-18, 12, '#ff2b5e', '#fff2a6'], [-2, 9.5, '#ff7b3b', '#fff9d6']]) {
    const sx = bikeX - 104, sy = bikeY + dy
    c.beginPath(); c.moveTo(sx, sy)
    c.bezierCurveTo(sx - 180, sy + 10 + sin(time * 7) * 5, sx - 420, sy + 28, -120, 446 + dy * 1.3)
    c.strokeStyle = cO; c.lineWidth = wO; c.stroke()
    c.strokeStyle = cC; c.lineWidth = wO * 0.34; c.stroke()
  }
  c.restore()
}

const hlG = c.createLinearGradient(bikeX + 110, bikeY - 14, bikeX + 390, bikeY + 26)
hlG.addColorStop(0, 'rgba(255,246,196,0.56)'); hlG.addColorStop(1, 'rgba(255,246,196,0)')
path('M' + (bikeX + 110) + ' ' + (bikeY - 18) + 'L' + (bikeX + 380) + ' ' + (bikeY - 46) + 'L' + (bikeX + 396) + ' ' + (bikeY + 42) + 'L' + (bikeX + 108) + ' ' + (bikeY + 2) + 'Z', hlG)

local(bikeX, bikeY, -0.025 + act3 * 0.015, () => {
  c.scale(1.2, 1.2)
  const inkC = '#1b1026'
  c.fillStyle = 'rgba(5,10,16,0.68)'; c.beginPath(); c.ellipse(-4, 24, 114, 14, 0, 0, pi * 2); c.fill()

  if (boostFlame > 0.04) {
    c.save(); c.shadowColor = '#3cf4ff'; c.shadowBlur = 16
    const fl = 44 + boostFlame * 58
    path('M-94 -8L' + (-94 - fl) + ' -3L-94 4Z', '#3cf4ff'); path('M-94 -5L' + (-94 - fl * 0.6) + ' -2L-94 2Z', '#ffffff')
    c.restore()
  }

  for (const wx of [-74, 72]) {
    dot(wx, 6, 28, '#171c29'); ring(wx, 6, 28, inkC, 2.8)
    dot(wx, 6, 17, '#344156'); dot(wx, 6, 12, '#e6334c'); dot(wx, 6, 5, '#f8fafc')
    const aSpin = time * 18
    line(wx + cos(aSpin) * 14, 6 + sin(aSpin) * 14, wx - cos(aSpin) * 14, 6 - sin(aSpin) * 14, '#ffffffaa', 2)
  }

  path('M-84 8L-56 -16H52L82 4L56 16H-58Z', '#273042')
  path('M-56 4H54L42 15H-48Z', '#121724')
  path('M-84 8L-56 -16H52L82 4L56 16H-58Z', inkC, 2.6)

  // Flat cel fill + hard shadow + hard highlight + colored ink outline on cyber-bike fairing
  const cowl = 'M-96 -14L-74 -34L-24 -26L14 -42L68 -36L104 -10L92 6L52 -4L-38 -2L-86 4Z'
  path(cowl, '#f2f4f8')
  path('M-90 -2L-38 -10L54 -14L96 -2L92 6L52 -4L-38 -2L-86 4Z', '#9fb3c9')
  path('M-78 -26L-20 -20L18 -36L64 -30L88 -12L42 -14L-26 -10L-88 -8Z', '#e8294c')
  path('M18 -38L62 -33L80 -19L68 -21L22 -32Z', '#ffffff')
  path(cowl, inkC, 2.8)

  const shield = 'M22 -38L52 -56L84 -32L56 -32Z'
  path(shield, '#34d8eb'); path('M36 -42L52 -52L60 -46L44 -37Z', '#e4ffff'); path(shield, inkC, 2.4)
  box(88, -14, 12, 8, '#fff7cc', 2); box(-98, -18, 10, 12, '#ff2658', 2)

  // Leaning cyber-rider
  path('M-46 -12L-18 -26L-4 -4L-30 2Z', '#21293d'); path('M-46 -12L-18 -26L-4 -4L-30 2Z', inkC, 2.4)
  const jkt = 'M-46 -26Q-28 -62 12 -64L34 -46L14 -26L-32 -14Z'
  path(jkt, '#e62e49'); path('M-38 -18L14 -26L26 -38L4 -34L-36 -24Z', '#9c1430')
  path('M-34 -42Q-14 -58 10 -58L18 -52Q-10 -50 -28 -36Z', '#ff8598'); path(jkt, inkC, 2.6)
  path('M6 -52L40 -36L34 -26L-2 -40Z', '#d42240'); path('M6 -52L40 -36L34 -26L-2 -40Z', inkC, 2.2)
  dot(26, -64, 17, '#f4f6fa'); path('M22 -78Q42 -78 44 -60Q34 -54 24 -58Z', '#1b2b42')
  path('M27 -72L38 -70L40 -64L28 -66Z', '#6bf7ff'); ring(26, -64, 17, inkC, 2.6)
})

for (let s = 0; s < 16; s++) {
  const sp = (time * 3.4 + rand(s * 13)) % 1
  const sx = bikeX - 94 - sp * 195, sy = bikeY + 20 - sin(sp * pi) * (12 + rand(s * 7) * 28) + sp * 14
  line(sx, sy, sx - 14 - rand(s) * 14, sy + 2, s % 2 ? '#ffe57a' : '#ff6b4a', 2)
}
c.restore()

// Authentic 1980s VHS chroma bleed, CRT scanlines & slow tracking band
c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.14
box(3, 0, 960, 540, 'rgba(255,36,92,0.12)'); box(-3, 0, 960, 540, 'rgba(46,232,255,0.12)')
c.restore()
for (let y = 0; y < 540; y += 3) {
  c.fillStyle = y % 6 === 0 ? 'rgba(6,4,14,0.24)' : 'rgba(6,4,14,0.1)'
  c.fillRect(0, y, 960, 1.3)
}
const trackY = (time * 74) % 580 - 20
c.fillStyle = 'rgba(255,244,228,0.08)'; c.fillRect(0, trackY, 960, 10)
c.fillStyle = 'rgba(84,244,255,0.07)'; c.fillRect(0, trackY + 12, 960, 3)

const crtV = c.createRadialGradient(480, 270, 260, 480, 270, 610)
crtV.addColorStop(0, 'rgba(0,0,0,0)'); crtV.addColorStop(1, 'rgba(6,5,14,0.44)')
box(0, 0, 960, 540, crtV)
```

### R3 · Comic graffiti

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// American street-graffiti comic panel: strict 4-color flat ink (Yellow, Magenta, Cyan, Blue) + Deep Purple halftone shadow + thick black outlines — ZERO glow, ZERO blur!
const act1 = phase(0, 1.5), act2 = phase(1.3, 3.5), act3 = phase(3.4, 5.4)
const punchHit = phase(2.5, 3.4)
const shake = punchHit > 0.15 && punchHit < 0.92 ? sin(time * 68) * 6 * (1 - punchHit) : sin(time * 10) * 0.8
const camZ = 0.96 + act1 * 0.04 + act2 * 0.07 - act3 * 0.03

c.save()
c.translate(480 + shake, 270 - shake * 0.6); c.scale(camZ, camZ); c.translate(-480, -270)

bg('#ffe12b')

const pSl = ease(act1)
path('M-40 -20H' + (340 * pSl - 20) + 'L' + (175 * pSl - 40) + ' 560H-40Z', '#ff1f7a')
path('M-40 -20H' + (340 * pSl - 20) + 'L' + (175 * pSl - 40) + ' 560', '#0e0d14', 7)
const rX = 980 - 310 * pSl
path('M' + rX + ' -20H1000V560H' + (rX - 150) + 'Z', '#00d4ff')
path('M' + rX + ' -20L' + (rX - 150) + ' 560', '#0e0d14', 7)
path('M-40 448L580 398L520 560H-40Z', '#1f4cff')
path('M-40 448L580 398L520 560', '#0e0d14', 6)

// Deep purple solid shadow slabs + Ben-Day halftone dots
path('M-20 0H185L95 540H-20Z', '#2a0f54')
path('M760 0H980V540H650Z', '#2a0f54')
for (let gx = 0; gx < 34; gx++) for (let gy = 0; gy < 20; gy++) {
  const px = gx * 29 + (gy % 2) * 14, py = gy * 28 + 8, dist = Math.hypot(px - 510, py - 240)
  if (dist > 185) {
    const r = clamp((dist - 185) / 260) * 5.2 + 0.9 * sin(time * 3 + gx * 0.4)
    if (r > 1) dot(px, py, r, px < 220 || px > 680 ? '#ff1f7a' : '#2a0f54')
  }
}

// Explosive radial black comic speedlines
const spSc = 0.55 + act2 * 0.45
local(638, 186, time * 0.06, () => {
  for (let i = 0; i < 46; i++) {
    const a = i * pi * 2 / 46, r0 = (135 + rand(i * 7) * 85) / spSc, wT = 2.5 + rand(i * 3) * 5.5
    local(0, 0, a, () => path('M' + r0 + ' ' + (-wT) + 'L690 0L' + r0 + ' ' + wT + 'Z', '#0e0d14'))
  }
})

// Twin jagged Cyan & Magenta lightning bolts
const bSc = phase(0.3, 1.25)
local(156, 224, -0.06, () => {
  c.scale(bSc, bSc)
  const bL = 'M-64 -240L58 -76L-8 -56L104 120L32 138L114 290L-46 154L14 134L-98 -38L-36 -58Z'
  local(10, 10, 0, () => path(bL, '#2a0f54')); path(bL, '#00d4ff'); path(bL, '#0e0d14', 6.5)
})
local(726, 206, 0.08, () => {
  c.scale(bSc, bSc)
  const bR = 'M72 -230L-42 -58L22 -42L-88 124L-18 142L-104 296L54 156L-8 138L102 -28L38 -48Z'
  local(10, 10, 0, () => path(bR, '#2a0f54')); path(bR, '#ff1f7a'); path(bR, '#0e0d14', 6.5)
})

const splatCols = ['#ff1f7a', '#00d4ff', '#1f4cff', '#0e0d14', '#ffe12b']
many(64, (i, a, b) => {
  const sx = 40 + a * 880 + sin(time * 2 + i) * (act2 * 3), sy = 30 + b * 480, sr = 2.2 + rand(i * 11) * 7.5
  dot(sx, sy, sr, splatCols[i % 5])
  if (i % 9 === 0) box(sx - 2, sy, 4, 16 + rand(i * 5) * 28, splatCols[i % 5], 2)
})

// Left "ZAP!" comic callout ribbon
const zapP = phase(0.5, 1.3)
local(124, 326, -0.18 + sin(time * 4) * 0.025, () => {
  c.scale(zapP, zapP)
  const zP = 'M-82 -34L-30 -24L-12 -52L22 -26L86 -42L62 -2L92 26L26 24L4 52L-24 22L-84 36L-58 -2Z'
  local(7, 7, 0, () => path(zP, '#0e0d14')); path(zP, '#ffe12b'); path(zP, '#0e0d14', 5)
  text('ZAP!', 3, 16, 36, '#0e0d14', 'Impact', 900); text('ZAP!', 0, 13, 36, '#ff1f7a', 'Impact', 900)
  c.strokeStyle = '#0e0d14'; c.lineWidth = 2.4; c.font = '900 36px "Impact"'; c.strokeText('ZAP!', 0, 13)
})

// Hero Street-Comic Fighter leaning hard into a colossal foreshortened punch
const lunge = phase(1.0, 2.7), recoil = phase(3.4, 5.2)
const heroX = 276 + lunge * 120 - recoil * 10, heroY = 448 - lunge * 46 + sin(time * 5) * 4, heroLean = -0.14 + lunge * 0.24

local(heroX, heroY, heroLean, () => {
  const scW = sin(time * 8) * 14
  const scarf = 'M-44 -146Q-130 ' + (-166 + scW) + ' -214 ' + (-112 - scW) + 'L-196 ' + (-72 - scW) + 'Q-114 ' + (-122 + scW) + ' -36 -112Z'
  path(scarf, '#ff1f7a'); path(scarf, '#0e0d14', 6)

  const bArm = 'M-48 -134L-132 -76L-102 -36L-24 -94Z'
  path(bArm, '#1f4cff'); path('M-132 -76L-102 -36L-44 -78L-66 -98Z', '#2a0f54'); path(bArm, '#0e0d14', 6.5)

  const torso = 'M-82 108L-62 -128L46 -156L84 -42L38 118Z'
  path(torso, '#1f4cff'); path('M-82 108L-62 -128L-8 -138L-18 114Z', '#2a0f54')
  // Crisp halftone shadow dots inside deep purple jacket shadow
  for (let d = 0; d < 12; d++) dot(-56 + (d % 3) * 16, -98 + Math.floor(d / 3) * 32, 3.2, '#1f4cff')
  path('M28 -144L46 -156L84 -42L62 -36Z', '#00d4ff')
  const collar = 'M-34 -138L44 -158L54 -120L-24 -98Z'
  path(collar, '#ffe12b'); path(collar, '#0e0d14', 5.5); path(torso, '#0e0d14', 7.5)

  // Stylized comic head tilted aggressively forward with cyan cyber-visor
  local(4, -184, 0.14, () => {
    const hair = 'M-48 -10L-74 -52L-30 -44L-22 -88L10 -52L50 -82L38 -36L68 -26L36 6Z'
    path(hair, '#0e0d14'); path('M-22 -70L8 -48L36 -66L28 -40L-16 -38Z', '#ff1f7a')
    const face = 'M-32 -22Q-34 26 8 34L38 14L42 -16L30 -32H-26Z'
    path(face, '#ffe12b'); path('M-32 -22Q-34 24 -4 32L-6 -26Z', '#ff1f7a'); path(face, '#0e0d14', 6.5)
    const visor = 'M-24 -20L48 -28L52 2L-16 8Z'
    path(visor, '#00d4ff'); path('M-8 -18L12 -20L4 4L-14 6Z', '#ffffff'); path(visor, '#0e0d14', 6)
    path('M0 14L26 10L20 26L-2 24Z', '#2a0f54'); path('M0 14L26 10L20 26L-2 24Z', '#0e0d14', 4)
  })

  // Giant foreshortened punching arm & gloved cyber fist thrusting diagonally upper-right
  const fistReach = phase(1.5, 3.0)
  const fx = 72 + fistReach * 158, fy = -112 - fistReach * 114, fSc = 0.62 + fistReach * 0.56
  path('M38 -124L' + (fx - 40) + ' ' + (fy + 16) + 'L' + (fx + 14) + ' ' + (fy + 68) + 'L72 -62Z', '#1f4cff')
  path('M54 -92L' + (fx - 12) + ' ' + (fy + 44) + 'L' + (fx + 14) + ' ' + (fy + 68) + 'L72 -62Z', '#2a0f54')
  path('M38 -124L' + (fx - 40) + ' ' + (fy + 16) + 'L' + (fx + 14) + ' ' + (fy + 68) + 'L72 -62Z', '#0e0d14', 7)

  if (fistReach > 0.45) {
    local(fx + 22, fy - 14, -0.2 + sin(time * 9) * 0.04, () => {
      const bS = (fistReach - 0.45) / 0.55; c.scale(bS, bS)
      c.beginPath()
      for (let i = 0; i < 20; i++) { const a = i * pi / 10, r = i % 2 ? 128 : 74; i ? c.lineTo(cos(a) * r, sin(a) * r) : c.moveTo(cos(a) * r, sin(a) * r) }
      c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#0e0d14'; c.lineWidth = 6.5; c.stroke()
    })
  }

  local(fx, fy, -0.34, () => {
    c.scale(fSc, fSc)
    const fP = 'M-64 -44Q-56 -88 0 -86L68 -74Q98 -60 92 -8L78 46Q64 86 6 82L-58 64Q-84 42 -64 -44Z'
    local(10, 12, 0, () => path(fP, '#2a0f54')); path(fP, '#ff1f7a')
    path('M-58 18Q12 36 82 14L76 48Q60 84 6 82L-58 64Z', '#2a0f54')
    for (let k = 0; k < 4; k++) {
      box(-44 + k * 30, -72 + k * 4, 22, 30, '#ffe12b', 5)
      c.strokeStyle = '#0e0d14'; c.lineWidth = 5; c.strokeRect(-44 + k * 30, -72 + k * 4, 22, 30)
    }
    path('M-46 16Q6 -14 60 12Q36 52 -38 44Z', '#00d4ff'); path('M-46 16Q6 -14 60 12Q36 52 -38 44Z', '#0e0d14', 6.5)
    path(fP, '#0e0d14', 8)
  })
})

// Lower-right comic onomatopoeia "@{t1}!" popping in Beat 2->3
const sfxP = phase(2.3, 3.25)
const sfxB = sfxP + sin(sfxP * pi) * 0.16 + (sfxP >= 1 ? sin(time * 6) * 0.03 : 0)
local(772, 412, -0.1 + sin(time * 5) * 0.02, () => {
  c.scale(sfxB, sfxB)
  c.beginPath()
  for (let i = 0; i < 18; i++) { const a = i * pi / 9, r = i % 2 ? 124 : 84; i ? c.lineTo(cos(a) * r, sin(a) * r) : c.moveTo(cos(a) * r, sin(a) * r) }
  c.closePath()
  c.save(); c.translate(10, 10); c.fillStyle = '#2a0f54'; c.fill(); c.restore()
  c.fillStyle = '#ffe12b'; c.fill(); c.strokeStyle = '#0e0d14'; c.lineWidth = 7; c.stroke()
  text('@{t1}!', 9, 44, 108, '#0e0d14', 'PingFang SC', 900); text('@{t1}!', 4, 39, 108, '#00d4ff', 'PingFang SC', 900)
  text('@{t1}!', -2, 34, 108, '#ffffff', 'PingFang SC', 900)
  c.strokeStyle = '#0e0d14'; c.lineWidth = 5.5; c.font = '900 108px "PingFang SC"'; c.strokeText('@{t1}!', -2, 34)
})

c.restore()
c.strokeStyle = '#0e0d14'; c.lineWidth = 14; c.strokeRect(7, 7, 946, 526)
```

### R4 · Post-industrial science fiction

```json
{"parts":["brush","paper","extras"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Dystopian brutalist sci-fi megastructure: 7 monochromatic emerald depth planes + sole scarlet backpacker + pitch-black foreground hanging chains
const act1 = phase(0, 2.0), act2 = phase(1.7, 3.9), act3 = phase(3.5, 5.9)
const camX = -32 + ease(u) * 64, camY = -14 + act1 * 16 + act3 * 10
const camZ = 0.95 + act2 * 0.07 + act3 * 0.1

// Layer 1 (Farthest): Pale misty toxic-emerald abyss backdrop
const baseAtm = c.createLinearGradient(0, 0, 0, 540)
baseAtm.addColorStop(0, '#0a1913'); baseAtm.addColorStop(0.32, '#274d3e'); baseAtm.addColorStop(0.64, '#3c6e59'); baseAtm.addColorStop(1, '#08140f')
bg(baseAtm)

// Layer 2: Distant pale-jade colossal reactor ring & monolithic megashafts dissolved in haze
c.save(); c.translate(480, 270); c.scale(camZ, camZ); c.translate(-480 - camX * 0.25, -270 - camY * 0.25)
const rx = 502, ry = 212
shade(rx, ry, 320, '#84e6b874')
local(rx, ry, time * 0.06, () => {
  ring(0, 0, 178, '#2f5c4a', 28); ring(0, 0, 178, '#a6ffd455', 3.5); ring(0, 0, 142, '#214537', 10)
  for (let i = 0; i < 24; i++) { const a = i * pi / 12; line(cos(a) * 148, sin(a) * 148, cos(a) * 204, sin(a) * 204, '#1d3d30', 6) }
})
for (let i = 0; i < 9; i++) box(-40 + i * 126, -20, 38 + rand(i * 5) * 32, 580, '#264a3caa')
c.restore()

// Layer 3: Mid-far brutalist turbine towers, catwalk bridges & recessed giant gears
c.save(); c.translate(480, 270); c.scale(camZ, camZ); c.translate(-480 - camX * 0.48, -270 - camY * 0.48)
gear(216, 208, 108, 16, '#1a382c', time * 0.14); gear(778, 184, 92, 14, '#1a382c', -time * 0.17)
for (let i = 0; i < 7; i++) {
  const px = 14 + i * 154, pw = 48 + rand(i * 11) * 30
  box(px, -30, pw, 600, '#183328')
  for (let y = 20; y < 500; y += 44) box(px - 4, y, pw + 8, 6, '#234a3b')
}
box(-40, 142, 1040, 18, '#162f25'); box(-40, 312, 1040, 24, '#142b22')
c.restore()

// Layer 4: Dramatic volumetric emerald-mint ceiling light shafts opening up in Beat 1 -> Beat 2
c.save(); c.translate(480, 270); c.scale(camZ, camZ); c.translate(-480 - camX * 0.6, -270 - camY * 0.6)
const beamBoost = 0.5 + act2 * 0.55
for (const [i, bx0, bw0, sk, al] of [[0, 182, 102, 138, 0.3], [1, 418, 138, 152, 0.44], [2, 666, 94, 126, 0.28]]) {
  const sx = bx0 + sin(time * 0.45 + i * 1.4) * 16
  const lg = c.createLinearGradient(sx, -20, sx + sk, 520)
  lg.addColorStop(0, 'rgba(198,255,228,' + (al * beamBoost).toFixed(2) + ')')
  lg.addColorStop(0.55, 'rgba(108,216,166,' + (al * 0.55 * beamBoost).toFixed(2) + ')')
  lg.addColorStop(1, 'rgba(34,88,66,0)')
  path('M' + sx + ' -30L' + (sx + bw0) + ' -30L' + (sx + bw0 + sk) + ' 560L' + (sx + sk * 0.45) + ' 560Z', lg)
}
c.restore()

// Layer 5: Mid-near monolithic steel columns, X-bracing, conduits & tiny warm warning lamps
c.save(); c.translate(480, 270); c.scale(camZ, camZ); c.translate(-480 - camX * 0.78, -270 - camY * 0.78)
const pillars = [68, 286, 672, 858]
for (let i = 0; i < pillars.length; i++) {
  const px = pillars[i], pw = i === 0 || i === 3 ? 66 : 46
  box(px, -40, pw, 620, '#0d1f18')
  box(px < 480 ? px + pw - 4.5 : px, -40, 4.5, 620, '#366e57')
  for (let y = 16; y < 510; y += 56) { line(px + 3, y, px + pw - 3, y + 42, '#1a3b2e', 2.2); line(px + pw - 3, y, px + 3, y + 42, '#1a3b2e', 2.2) }
  const lampY = 178 + (i % 2) * 116
  c.save(); c.globalAlpha = 0.65 + 0.35 * sin(time * 3.4 + i * 1.9)
  shade(px + pw / 2, lampY, 32, '#ff683b80'); dot(px + pw / 2, lampY, 3.6, '#ffbc75')
  c.restore()
}
for (let k = 0; k < 4; k++) path('M-60 ' + (26 + k * 24) + 'Q480 ' + (98 + k * 38) + ' 1020 ' + (14 + k * 24), '#08120e', 4.5 - k * 0.7)

const chasmFog = c.createLinearGradient(0, 340, 0, 540)
chasmFog.addColorStop(0, 'rgba(38,88,68,0)'); chasmFog.addColorStop(0.55, 'rgba(30,74,56,0.46)'); chasmFog.addColorStop(1, 'rgba(5,12,9,0.88)')
box(-60, 340, 1080, 220, chasmFog)

many(62, (i, a, b) => {
  const mx = (a * 960 + time * (10 + rand(i) * 12) + sin(time + i) * 10) % 960
  const my = (b * 480 + sin(time * 0.65 + i * 2.1) * 14 + 480) % 480
  dot(mx, my, 1 + rand(i * 5) * 1.9, 'rgba(196,255,228,' + (0.26 + rand(i * 3) * 0.5).toFixed(2) + ')')
})
c.restore()

// Layer 6: Perspective steel catwalk & solitary scarlet-cloaked backpacker seen from behind
c.save(); c.translate(480, 270); c.scale(camZ, camZ); c.translate(-480 - camX, -270 - camY)
box(-40, 446, 1040, 18, '#0b1b15'); box(-40, 444, 1040, 3.5, '#3b785f')
for (let x = 20; x < 960; x += 96) { box(x, 464, 12, 100, '#07110d'); line(x + 12, 464, x + 84, 536, '#0d1e18', 2.5) }
path('M304 560L438 410H526L660 560Z', '#091712'); path('M304 560L438 410H526L660 560Z', '#3b785f', 2)
for (let i = 0; i < 10; i++) { const f = i / 9, y = 410 + f * 150; line(438 - f * 134, y, 526 + f * 134, y, '#1d4233', 1.4) }
line(-40, 418, 434, 418, '#265442', 2); line(530, 418, 1000, 418, '#265442', 2)
for (let x = 10; x < 960; x += 48) if (x <= 420 || x >= 540) line(x, 418, x, 446, '#1e4234', 1.8)
line(304, 514, 438, 384, '#366e57', 2.4); line(660, 514, 526, 384, '#366e57', 2.4)

// Sole vivid crimson-cloaked wanderer with utility backpack
const wP = ease(u), wx = 482 + sin(time * 0.8) * 3, wy = 496 - wP * 52, ws = 1.12 - wP * 0.25, wStep = sin(time * 4.8)
local(wx, wy, 0, () => {
  c.scale(ws, ws)
  shade(0, -36, 52, '#f02e4244')
  c.fillStyle = 'rgba(3,8,6,0.72)'; c.beginPath(); c.ellipse(0, 3, 18, 5, 0, 0, pi * 2); c.fill()
  box(-8, -24 + wStep * 3, 6.5, 25, '#0b1210', 2); box(2, -24 - wStep * 3, 6.5, 25, '#0b1210', 2)
  const hem = sin(time * 3.2) * 3.5
  path('M-13 -64Q0 -72 13 -64L' + (20 + hem) + ' -12Q0 -5 ' + (-20 + hem) + ' -12Z', '#e8263a')
  path('M-13 -64L' + (-20 + hem) + ' -12L-5 -14L-4 -64Z', '#a31424')
  path('M-11 -64Q0 -72 11 -64L12 -59Q0 -66 -12 -59Z', '#ff8590')
  dot(0, -72, 9.5, '#d41d30'); dot(0, -73, 6.5, '#8f111e')
  box(-10, -56, 20, 24, '#27332e', 3); box(-9, -54, 18, 6, '#3b4d45', 2); box(-6, -46, 12, 4, '#e3a246', 1)
  line(-10, -52, -13, -34, '#131a17', 2); line(10, -52, 13, -34, '#131a17', 2)
})
c.restore()

// Layer 7 (Nearest Foreground): Pitch-black massive hanging iron chains & silhouette gantry beams
c.save(); c.translate(480, 270); c.scale(camZ * 1.04, camZ * 1.04); c.translate(-480 - camX * 1.8, -270 - camY * 1.55)
box(-80, -30, 1120, 42, '#020504')
path('M-60 -20H72L36 560H-60Z', '#020504'); path('M888 -20H1020V560H924Z', '#020504')
for (const [cx, len, r, ph] of [[138, 390, 9, 0.4], [214, 250, 7, 1.8], [762, 280, 7.5, 2.9], [836, 430, 10, 0.9]]) {
  local(cx, -10, sin(time * 0.95 + ph) * 0.032, () => {
    const step = r * 2.1
    for (let y = 0; y < len; y += step) {
      if (Math.round(y / step) % 2 === 0) { c.strokeStyle = '#020504'; c.lineWidth = r * 0.62; c.beginPath(); c.ellipse(0, y, r * 0.72, r * 1.25, 0, 0, pi * 2); c.stroke() }
      else box(-r * 0.28, y - r * 1.1, r * 0.56, r * 2.2, '#020504', 2)
    }
  })
}
c.restore()

const endV = c.createRadialGradient(480, 270, 240, 480, 270, 620)
endV.addColorStop(0, 'rgba(0,0,0,0)'); endV.addColorStop(1, 'rgba(2,6,4,0.58)')
box(0, 0, 960, 540, endV)
```

### R5 · Pixel city

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Authentic 480x270 offscreen pixel-art cyberpunk street quantized to 28-color palette with 4x4 Bayer dithering, blitted crisp nearest-neighbor!
if (!canvas._r5) {
  const buf = document.createElement('canvas'); buf.width = 480; buf.height = 270
  const bctx = buf.getContext('2d', { willReadFrequently: true })
  const pal = [
    [6, 5, 18], [13, 10, 34], [24, 17, 56], [42, 27, 88], [68, 42, 126],
    [16, 26, 48], [26, 48, 82], [44, 86, 130], [72, 142, 178], [132, 212, 236],
    [12, 214, 242], [116, 250, 255], [238, 252, 255],
    [76, 12, 48], [148, 20, 82], [236, 38, 118], [255, 102, 168], [255, 188, 220],
    [98, 26, 22], [186, 56, 36], [246, 122, 46], [255, 198, 68], [255, 242, 162],
    [34, 96, 88], [68, 216, 164], [150, 122, 216], [92, 82, 134], [28, 24, 42]
  ]
  const lut = new Uint8Array(4096)
  for (let r = 0; r < 16; r++) for (let g = 0; g < 16; g++) for (let b = 0; b < 16; b++) {
    const R = r * 17, G = g * 17, B = b * 17; let best = 0, bestD = 1e9
    for (let k = 0; k < pal.length; k++) {
      const dr = R - pal[k][0], dg = G - pal[k][1], db = B - pal[k][2], d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11
      if (d < bestD) { bestD = d; best = k }
    }
    lut[(r << 8) | (g << 4) | b] = best
  }
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - 0.5) * 26)
  canvas._r5 = { buf, bctx, pal, lut, bayer }
}

const { buf, bctx: p, pal, lut, bayer } = canvas._r5
const W0 = 480, H0 = 270
const act1 = phase(0, 2.0), act2 = phase(1.5, 3.8), act3 = phase(3.4, 5.8)
const camPush = ease(u) * 14, camPan = -8 + act2 * 14 - act3 * 6
const vpX = 240 + camPan, vpY = 128 + act1 * 4 - act3 * 4, roadY = 150

const skyG = p.createLinearGradient(0, 0, 0, roadY + 20)
skyG.addColorStop(0, '#070618'); skyG.addColorStop(0.45, '#19123a'); skyG.addColorStop(0.82, '#3a246e'); skyG.addColorStop(1, '#1d567c')
p.fillStyle = skyG; p.fillRect(0, 0, W0, H0)

for (let i = 0; i < 20; i++) {
  const bx = i * 26 - 8, bh = 36 + rand(i * 7 + 3) * 84
  p.fillStyle = i % 2 ? '#1c1540' : '#251c54'; p.fillRect(bx, roadY - bh, 22, bh + 6)
  for (let w = 0; w < 6; w++) if (rand(i * 19 + w) > 0.55) {
    p.fillStyle = rand(i + w) > 0.6 ? '#46e8ff' : '#ffd258'
    p.fillRect(bx + 4 + (w % 2) * 8, roadY - bh + 8 + Math.floor(w / 2) * 12, 4, 4)
  }
}

const coreG = p.createRadialGradient(vpX, vpY, 6, vpX, vpY, 132)
coreG.addColorStop(0, 'rgba(92,246,255,0.66)'); coreG.addColorStop(0.42, 'rgba(238,44,126,0.36)'); coreG.addColorStop(1, 'rgba(18,12,42,0)')
p.fillStyle = coreG; p.fillRect(0, 0, W0, H0)

// Giant street-end "@{t1}" LED billboard screen
const scrOn = phase(0.45, 1.45)
p.fillStyle = '#0d0924'; p.fillRect(vpX - 58, 44, 116, 48)
p.fillStyle = '#2a0f4c'; p.fillRect(vpX - 54, 48, 108, 40)
p.strokeStyle = '#ff2e7e'; p.lineWidth = 2; p.strokeRect(vpX - 55, 47, 110, 42)
if (scrOn > 0.1) {
  p.save(); p.globalAlpha = scrOn * (0.9 + 0.1 * sin(time * 14))
  p.font = '900 22px "PingFang SC"'; p.textAlign = 'center'
  p.fillStyle = '#14d8f2'; p.fillText('@{t1}', vpX + 1, 74); p.fillStyle = '#fff4c8'; p.fillText('@{t1}', vpX, 73)
  for (let e = 0; e < 12; e++) {
    const eh = 3 + Math.round(Math.abs(sin(time * 6 + e * 0.7)) * 8)
    p.fillStyle = e % 2 ? '#ff3484' : '#42f2ff'; p.fillRect(vpX - 48 + e * 8, 86 - eh, 5, eh)
  }
  p.restore()
}

// 1-point perspective wet avenue & curbs
const rdG = p.createLinearGradient(0, roadY, 0, H0)
rdG.addColorStop(0, '#162848'); rdG.addColorStop(0.45, '#121836'); rdG.addColorStop(1, '#09071a')
p.fillStyle = rdG; p.fillRect(0, roadY, W0, H0 - roadY)
p.fillStyle = '#1f1942'
p.beginPath(); p.moveTo(0, H0); p.lineTo(0, roadY + 4); p.lineTo(vpX - 44, roadY); p.lineTo(86, H0); p.closePath(); p.fill()
p.beginPath(); p.moveTo(W0, H0); p.lineTo(W0, roadY + 4); p.lineTo(vpX + 44, roadY); p.lineTo(W0 - 86, H0); p.closePath(); p.fill()
p.strokeStyle = '#48d6f0'; p.lineWidth = 1.5
p.beginPath(); p.moveTo(vpX - 44, roadY); p.lineTo(86, H0); p.moveTo(vpX + 44, roadY); p.lineTo(W0 - 86, H0); p.stroke()

for (let d = 0; d < 9; d++) {
  const z = ((d / 9) + (time * 0.55) % 1) % 1, zz = z * z
  const y0 = roadY + zz * (H0 - roadY), y1 = roadY + Math.min(1, (z + 0.06) * (z + 0.06)) * (H0 - roadY), wL = 1 + zz * 3.5
  p.fillStyle = '#72f6ff'; p.fillRect(vpX - wL / 2, y0, wL, Math.max(2, y1 - y0))
}

// Transverse pedestrian skybridge (@{t2}) with smooth-walking umbrella pedestrians
const brY = 104 + camPush * 0.25
p.fillStyle = '#1b153c'; p.fillRect(0, brY, W0, 18); p.fillStyle = '#4c388e'; p.fillRect(0, brY, W0, 3); p.fillStyle = '#ff3880'; p.fillRect(0, brY + 15, W0, 2)
for (let x = 8; x < W0; x += 18) { p.fillStyle = '#312363'; p.fillRect(x, brY + 3, 2, 12) }
const uCols = ['#ff3682', '#3ef4ff', '#ffd64a', '#5ce6aa']
for (let i = 0; i < 6; i++) {
  const ux = ((70 + i * 76 + (i % 2 ? 1 : -1) * time * 26) % 500 + 500) % 500 - 10, uy = brY - 2 + Math.abs(sin(time * 7 + i)) * 1.2
  p.fillStyle = '#0c081f'; p.fillRect(ux - 2, uy - 5, 4, 7)
  p.fillStyle = uCols[i % 4]; p.beginPath(); p.arc(ux, uy - 7, 5, pi, 0); p.fill()
}

// Stacked perspective neon cyber facades & overhanging signs (@{t3}, @{t4}, NIGHT, @{t5}, @{t6}, 24H)
const signsL = ['@{t3}', '@{t4}', '@{t5}', '24H', '@{t6}'], signsR = ['NIGHT', '@{t7}', '@{t8}', '@{t9}', '@{t10}']
const neonRefl = []
for (let d = 4; d >= 0; d--) {
  const near = 1 - d / 4, spread = 46 + near * near * 144 + camPush * near * 0.8
  const wallH = 66 + near * near * 102, wallTop = roadY - wallH + near * 18
  for (const side of [-1, 1]) {
    const edgeX = vpX + side * spread, bw = 60 + near * 110, bx = side < 0 ? edgeX - bw : edgeX
    p.fillStyle = d % 2 ? '#161036' : '#1e1646'; p.fillRect(bx, wallTop - 24, bw, wallH + 64)
    p.fillStyle = side < 0 ? '#2b2064' : '#263468'; p.fillRect(side < 0 ? edgeX - 4 : edgeX, wallTop - 20, 4, wallH + 56)
    for (let r = 0; r < 6; r++) for (let col = 0; col < 3; col++) if (rand(d * 31 + r * 7 + col * 5 + side) > 0.44) {
      const wx = side < 0 ? edgeX - 16 - col * (10 + near * 12) : edgeX + 10 + col * (10 + near * 12)
      p.fillStyle = rand(r + col + d) > 0.65 ? '#48f2ff' : '#ffd052'
      p.fillRect(wx, wallTop + 8 + r * (10 + near * 9), 5 + near * 5, 4 + near * 4)
    }
    const labelTxt = (side < 0 ? signsL : signsR)[d], isH = labelTxt === 'NIGHT' || labelTxt === '24H'
    const sw = isH ? (28 + near * 34) : (12 + near * 16), sh = isH ? (12 + near * 11) : (26 + near * 40)
    const sx = side < 0 ? edgeX - sw * 0.25 : edgeX - sw * 0.75
    const sy = Math.max(10, wallTop + 8 + (d % 2) * 16)
    const delay = 0.15 + (4 - d) * 0.24, on = phase(delay, delay + 0.45), flk = on * (0.86 + 0.14 * sin(time * 13 + d * 4 + side))
    const colN = (d + (side > 0 ? 1 : 0)) % 3 === 0 ? '#ff2c7a' : ((d + side) % 2 === 0 ? '#18e6ff' : '#ffd042')
    neonRefl.push({ x: sx + sw / 2, w: sw, col: colN, near, flk })

    const hg = p.createRadialGradient(sx + sw / 2, sy + sh / 2, 2, sx + sw / 2, sy + sh / 2, Math.max(sw, sh) * 1.15)
    hg.addColorStop(0, colN + '88'); hg.addColorStop(1, colN + '00')
    p.fillStyle = hg; p.fillRect(sx - sh, sy - sh, sw + sh * 2, sh * 3)

    p.save(); p.globalAlpha = 0.22 + 0.78 * flk
    p.fillStyle = '#0e0822'; p.fillRect(sx, sy, sw, sh); p.strokeStyle = colN; p.lineWidth = 1.6; p.strokeRect(sx, sy, sw, sh)
    p.fillStyle = '#fff8e8'; p.textAlign = 'center'
    if (isH) { p.font = '800 ' + Math.round(7 + near * 6) + 'px "Menlo"'; p.fillText(labelTxt, sx + sw / 2, sy + sh * 0.72) }
    else {
      const fs = Math.round(7 + near * 7); p.font = '800 ' + fs + 'px "PingFang SC"'
      for (let k = 0; k < labelTxt.length; k++) p.fillText(labelTxt[k], sx + sw / 2, sy + (sh / (labelTxt.length + 1)) * (k + 1) + fs * 0.35)
    }
    p.restore()
  }
}

// Shimmering Bayer-dithered wet street neon reflections
for (const nr of neonRefl) {
  for (let k = 0; k < 16; k++) {
    const f = k / 16, ry = roadY + 5 + f * (H0 - roadY - 8)
    const rw = (nr.w * 0.85 + f * 22) * (0.6 + 0.5 * rand(k * 7 + nr.x))
    p.fillStyle = nr.col + (k < 7 ? '77' : '38')
    p.fillRect(nr.x - rw / 2 + sin(time * 4.5 + k * 0.9 + nr.x * 0.05) * (2 + f * 6), ry, rw, 2.2)
  }
}

// Smooth perspective street cars
for (let cI = 0; cI < 2; cI++) {
  const dir = cI === 0 ? 1 : -1, prog = (time * 0.32 + cI * 0.52) % 1, z = dir > 0 ? prog : 1 - prog, zz = z * z
  const cy = roadY + 6 + zz * (H0 - roadY - 22), cx = vpX + (dir > 0 ? -1 : 1) * (10 + zz * 48), cw = 12 + zz * 42, ch = 8 + zz * 26
  p.fillStyle = '#09061a'; p.fillRect(cx - cw / 2, cy - ch * 0.1, cw, ch * 0.3)
  p.fillStyle = cI === 0 ? '#ff3278' : '#26d8f2'; p.fillRect(cx - cw / 2, cy - ch, cw, ch * 0.72)
  p.fillStyle = '#10142e'; p.fillRect(cx - cw * 0.34, cy - ch * 0.88, cw * 0.68, ch * 0.34)
  p.fillStyle = dir > 0 ? '#fff2a6' : '#ff2a62'
  p.fillRect(cx - cw * 0.42, cy - ch * 0.44, cw * 0.2, ch * 0.16); p.fillRect(cx + cw * 0.22, cy - ch * 0.44, cw * 0.2, ch * 0.16)
}

// Hovering pixel flying-car streaking horizontally above skybridge
const flyP = (time - 1.0) / 3.8
if (flyP > -0.2 && flyP < 1.35) {
  const fx = -70 + (flyP % 1.35) * 620, fy = 78 + sin(time * 3.5) * 6
  const tg = p.createLinearGradient(fx - 110, fy, fx, fy); tg.addColorStop(0, 'rgba(38,240,255,0)'); tg.addColorStop(1, 'rgba(38,240,255,0.9)')
  p.fillStyle = tg; p.fillRect(fx - 110, fy + 4, 110, 4)
  const tg2 = p.createLinearGradient(fx - 80, fy, fx, fy); tg2.addColorStop(0, 'rgba(255,44,122,0)'); tg2.addColorStop(1, 'rgba(255,44,122,0.88)')
  p.fillStyle = tg2; p.fillRect(fx - 80, fy + 9, 80, 3)
  p.fillStyle = '#ffd24a'; p.fillRect(fx, fy, 32, 12); p.fillStyle = '#48f4ff'; p.fillRect(fx + 8, fy + 2, 16, 6); p.fillStyle = '#ff2c7a'; p.fillRect(fx - 4, fy + 4, 5, 5)
}

// Smooth continuous-skeleton walking umbrella pedestrian
const walkX = 286 - ease(u) * 84, walkY = 238 - ease(u) * 28, wScale = 1.08 - ease(u) * 0.2, stepA = sin(time * 7.2)
p.save(); p.translate(walkX, walkY); p.scale(wScale, wScale)
p.fillStyle = '#090618'; p.fillRect(-4 + stepA * 3, -10, 3, 12); p.fillRect(1 - stepA * 3, -10, 3, 12)
p.fillStyle = '#181434'; p.fillRect(-6, -28, 12, 20); p.fillStyle = '#42f0ff'; p.fillRect(-6, -28, 2, 18)
p.fillStyle = '#ff327e'; p.beginPath(); p.arc(0, -32, 16, pi, 0); p.fill()
p.fillStyle = '#ffb8d8'; p.fillRect(-10, -40, 12, 3)
p.restore()

p.strokeStyle = 'rgba(136,244,255,0.46)'; p.lineWidth = 1; p.beginPath()
for (let i = 0; i < 110; i++) {
  const rx = ((rand(i * 5 + 3) * 520 - time * 54) % 520 + 520) % 520 - 20, ry = ((rand(i * 11 + 7) * 290 + time * 195) % 290) - 10
  p.moveTo(rx, ry); p.lineTo(rx - 3, ry + 11)
}
p.stroke()

// Quantize entire 480x270 canvas to 28-color palette with 4x4 Bayer dithering and blit crisp nearest-neighbor
const img = p.getImageData(0, 0, W0, H0), dArr = img.data
for (let y = 0; y < H0; y++) {
  const by = (y & 3) << 2, rowOff = y * W0
  for (let x = 0; x < W0; x++) {
    const idx = (rowOff + x) << 2, th = bayer[by | (x & 3)]
    let r = dArr[idx] + th; if (r < 0) r = 0; else if (r > 255) r = 255
    let g = dArr[idx + 1] + th; if (g < 0) g = 0; else if (g > 255) g = 255
    let b = dArr[idx + 2] + th; if (b < 0) b = 0; else if (b > 255) b = 255
    const col = pal[lut[((r & 0xf0) << 4) | (g & 0xf0) | (b >> 4)]]
    dArr[idx] = col[0]; dArr[idx + 1] = col[1]; dArr[idx + 2] = col[2]; dArr[idx + 3] = 255
  }
}
p.putImageData(img, 0, 0)
c.save(); c.imageSmoothingEnabled = false; c.drawImage(buf, 0, 0, 960, 540); c.restore()
```

### R6 · Future river town

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Eastern Ink-Wash Cyber Fantasy: Xuan-paper ground, tiered ink washes, vermilion sun & lanterns, selective cyan holo accent, mist-dissolved waterfront, vertical calligraphy & vermilion chop seal
const act1 = phase(0, 2.0), act2 = phase(1.5, 3.8), act3 = phase(3.4, 5.8)
const camZoom = 0.96 + ease(u) * 0.08, camX = -16 + ease(u) * 32, waterY = 368

c.save()
c.translate(480, 270); c.scale(camZoom, camZoom); c.translate(-480 - camX, -270)

const skyG = c.createLinearGradient(0, -30, 0, waterY + 20)
skyG.addColorStop(0, '#eae2d0'); skyG.addColorStop(0.58, '#ddd3be'); skyG.addColorStop(1, '#cfc5b0')
bg(skyG); noise(1800, '#5a4e3e12')

for (let i = 0; i < 6; i++) shade(((110 + i * 170 + time * 8) % 1080) - 60, 78 + (i % 3) * 44, 90 + (i % 2) * 34, '#8d928c26')

// Giant vermilion sun positioned right-of-center behind ink mist
const sunX = 650, sunY = 178 - act1 * 18
shade(sunX, sunY, 136, '#d9382e3a'); dot(sunX, sunY, 68, '#cc2b26'); shade(sunX + 26, sunY + 34, 72, '#e2d9c644')

// Diluted light-ink futuristic megatowers & layered shanshui mountains
for (const [fx, fw, fh] of [[64, 38, 196], [118, 28, 156], [254, 34, 184], [548, 42, 214], [702, 36, 178], [842, 46, 232]]) {
  const tg = c.createLinearGradient(0, waterY - fh, 0, waterY)
  tg.addColorStop(0, 'rgba(62,72,78,0.44)'); tg.addColorStop(0.76, 'rgba(84,94,98,0.22)'); tg.addColorStop(1, 'rgba(210,202,184,0)')
  box(fx, waterY - fh, fw, fh, tg); line(fx + fw / 2, waterY - fh, fx + fw / 2, waterY - fh - 28, 'rgba(56,66,72,0.42)', 1.5)
}
hills(298, 52, 0.2 + camX * 0.001, 'rgba(116,122,122,0.18)')
hills(316, 44, 0.8 + camX * 0.002, 'rgba(84,92,96,0.28)')
hills(342, 28, 2.3 + camX * 0.003, 'rgba(44,54,60,0.46)')

// Tall dark-ink cyber monolith skyscraper on right bank with vertical red-neon sign ("@{t1}")
const monoX = 764, monoW = 68, monoH = 264
const monoG = c.createLinearGradient(0, waterY - monoH, 0, waterY)
monoG.addColorStop(0, '#141a1e'); monoG.addColorStop(0.82, '#222b30'); monoG.addColorStop(1, 'rgba(206,198,180,0)')
box(monoX, waterY - monoH, monoW, monoH, monoG); shade(monoX + monoW / 2, waterY - monoH * 0.65, 68, '#1a222822')

const signOn = phase(1.1, 2.1)
c.save(); c.globalAlpha = 0.25 + 0.75 * signOn; c.shadowColor = '#e62e38'; c.shadowBlur = 16 * signOn
box(monoX + 16, waterY - monoH + 34, 34, 122, '#290d10', 2); c.strokeStyle = '#e8343d'; c.lineWidth = 1.8; c.strokeRect(monoX + 16, waterY - monoH + 34, 34, 122)
c.shadowBlur = 0
for (let k = 0; k < 3; k++) text('@{t1}'[k], monoX + 33, waterY - monoH + 66 + k * 34, 20, '#fff2dc', 'Songti SC', 800)
c.restore()

// V-formation of 6 ink cranes gliding past the vermilion sun
for (let i = 0; i < 6; i++) {
  const bx = 264 + ease(u) * 365 + i * 44 - (i > 2 ? (i - 2) * 14 : 0)
  const by = 112 + Math.abs(i - 2.5) * 16 + sin(time * 2.4 + i) * 5, flap = sin(time * 5.6 + i * 0.9) * 8
  local(bx, by, -0.08, () => { path('M-16 ' + (-4 + flap) + 'Q-6 -10 0 0Q7 -10 17 ' + (-3 + flap), '#182026', 2.2); dot(2, -1, 1.8, '#c92a26') })
}

// Majestic 5-tier upturned-eave waterfront pagoda
const px = 382, baseY = waterY + 6
shade(px, baseY - 120, 150, '#1b242a1e')
for (let lv = 0; lv < 5; lv++) {
  const y = baseY - lv * 42, w = 186 - lv * 24, tierLit = phase(0.25 + lv * 0.24, 0.85 + lv * 0.24)
  box(px - w * 0.43, y - 34, w * 0.86, 35, '#171d22')
  const wc = 5 - Math.floor(lv / 2)
  for (let k = 0; k < wc; k++) {
    const wx = px - (wc - 1) * (w * 0.14) / 2 + k * (w * 0.14) - 4.5
    c.save(); c.globalAlpha = 0.2 + 0.8 * tierLit
    box(wx, y - 26, 9, 18, '#f0a642', 1); box(wx + 2, y - 24, 5, 14, '#ffe9a8', 0.5)
    c.restore()
  }
  const eL = px - w * 0.68, eR = px + w * 0.68
  path('M' + eL + ' ' + (y - 34) + 'Q' + (px - w * 0.36) + ' ' + (y - 24) + ' ' + px + ' ' + (y - 24) + 'Q' + (px + w * 0.36) + ' ' + (y - 24) + ' ' + eR + ' ' + (y - 34) + 'L' + (px + w * 0.44) + ' ' + (y - 47) + 'H' + (px - w * 0.44) + 'Z', '#0e1318')
  // Dry-brush upper eave highlight & selective cyan accent on top tiers
  path('M' + (eL + 4) + ' ' + (y - 35) + 'Q' + px + ' ' + (y - 27) + ' ' + (eR - 4) + ' ' + (y - 35), lv >= 3 ? '#2be8f5' : '#7a8488', lv >= 3 ? 1.5 : 1.1)
}

// Pagoda spire & rotating selective cyan holographic rings
const spireTop = baseY - 258
line(px, baseY - 208, px, spireTop, '#0e1318', 3.6); dot(px, spireTop, 3.8, '#0e1318')
const holoOn = phase(1.4, 2.6)
if (holoOn > 0.05) {
  c.save(); c.globalAlpha = holoOn * (0.86 + 0.14 * sin(time * 7)); c.shadowColor = '#28ecf5'; c.shadowBlur = 16
  c.strokeStyle = '#28ecf5'; c.lineWidth = 2.1
  c.beginPath(); c.ellipse(px, baseY - 234, 48 * holoOn, 11 * holoOn, sin(time * 1.4) * 0.14, 0, pi * 2); c.stroke()
  c.lineWidth = 1.4
  c.beginPath(); c.ellipse(px, baseY - 246, 30 * holoOn, 7 * holoOn, -sin(time * 1.8) * 0.18, 0, pi * 2); c.stroke()
  dot(px + cos(time * 2.4) * 48 * holoOn, baseY - 234 + sin(time * 2.4) * 11 * holoOn, 2.8, '#d4ffff')
  c.restore()
}

// Hanging pagoda vertical sign "@{t2}" + small cyan holo panel
c.save(); c.globalAlpha = 0.25 + 0.75 * holoOn; c.shadowColor = '#28ecf5'; c.shadowBlur = 12
box(px + 68, baseY - 146, 26, 68, '#102129', 2); c.strokeStyle = '#28ecf5'; c.lineWidth = 1.6; c.strokeRect(px + 68, baseY - 146, 26, 68)
c.shadowBlur = 0; text('@{t3}', px + 81, baseY - 118, 16, '#e6ffff', 'Songti SC', 800); text('@{t4}', px + 81, baseY - 92, 16, '#e6ffff', 'Songti SC', 800)
box(px - 32, baseY - 110, 64, 20, 'rgba(40,236,245,0.22)', 2); c.strokeStyle = '#28ecf5'; c.lineWidth = 1.1; c.strokeRect(px - 32, baseY - 110, 64, 20)
c.restore()

// Draped power cables strung with swaying glowing vermilion red lanterns
for (const [x1, y1, cx0, cy0, x2, y2] of [[-20, 146, 150, 224, px - 68, baseY - 148], [px + 72, baseY - 152, 578, 258, monoX + 6, waterY - monoH + 92]]) {
  path('M' + x1 + ' ' + y1 + 'Q' + cx0 + ' ' + cy0 + ' ' + x2 + ' ' + y2, '#1d242b', 1.4)
  for (let k = 1; k <= 5; k++) {
    const f = k / 6, lx = (1 - f) * (1 - f) * x1 + 2 * (1 - f) * f * cx0 + f * f * x2, ly = (1 - f) * (1 - f) * y1 + 2 * (1 - f) * f * cy0 + f * f * y2
    local(lx, ly, sin(time * 2.4 + k * 1.1) * 0.14, () => {
      line(0, 0, 0, 8, '#1d242b', 1); shade(0, 15, 16, '#e6332c55')
      box(-5.5, 8, 11, 14, '#cc2622', 4.5); box(-2, 10, 4, 10, '#ff8e5c', 1.5); line(0, 22, 0, 29, '#cc2622', 1.1)
    })
  }
}

// Calm ink-mirror river with bleeding watercolor reflections
const watG = c.createLinearGradient(0, waterY, 0, 560)
watG.addColorStop(0, '#cfc6b2'); watG.addColorStop(0.45, '#bcb5a3'); watG.addColorStop(1, '#9a9688')
box(-40, waterY, 1040, 200, watG)
for (let i = 0; i < 28; i++) {
  const f = i / 28, ry = waterY + 6 + f * 150, wob = sin(time * 2.2 + i * 0.72) * (6 + f * 16)
  const pw = (168 - f * 104) * (0.78 + 0.32 * rand(i * 5))
  c.fillStyle = 'rgba(24,32,38,' + ((1 - f) * 0.28).toFixed(2) + ')'; c.fillRect(px - pw / 2 + wob, ry, pw, 3.2)
  if (i < 16) { c.fillStyle = 'rgba(240,166,66,' + ((1 - f) * 0.24).toFixed(2) + ')'; c.fillRect(px - 22 + wob * 0.7, ry, 44, 2) }
  if (i < 20) { c.fillStyle = 'rgba(204,43,38,' + ((1 - f) * 0.24).toFixed(2) + ')'; c.fillRect(sunX - 36 + wob * 0.8, ry, 72 - f * 24, 2.4) }
  c.fillStyle = 'rgba(20,26,30,' + ((1 - f) * 0.24).toFixed(2) + ')'; c.fillRect(monoX + wob * 0.5, ry, monoW, 3)
  if (i < 14) { c.fillStyle = 'rgba(232,52,61,' + ((1 - f) * 0.3).toFixed(2) + ')'; c.fillRect(monoX + 20 + wob, ry, 24, 2) }
}

// Misty watercolor band dissolving the waterfront base smoothly into the river
const mistBand = c.createLinearGradient(0, waterY - 26, 0, waterY + 26)
mistBand.addColorStop(0, 'rgba(225,217,199,0)'); mistBand.addColorStop(0.5, 'rgba(225,217,199,0.74)'); mistBand.addColorStop(1, 'rgba(225,217,199,0)')
box(-40, waterY - 26, 1040, 52, mistBand)

// Lone wooden sampan with conical-hatted (@{t5}) boatman rowing across foreground river
const sx = 310 + ease(u) * 310, sy = 456 + sin(time * 2) * 3.5, oarSwing = sin(time * 2.6) * 14
local(sx, sy, 0.025 * sin(time * 2), () => {
  for (let r = 0; r < 5; r++) {
    c.strokeStyle = 'rgba(46,56,64,' + (0.28 - r * 0.05).toFixed(2) + ')'; c.lineWidth = 1.2
    c.beginPath(); c.moveTo(-48 - r * 18, 9 + r * 3); c.quadraticCurveTo(-84 - r * 26, 12 + r * 4, -124 - r * 32, 8 + r * 2); c.stroke()
  }
  c.fillStyle = 'rgba(22,30,36,0.22)'; c.beginPath(); c.ellipse(0, 18, 56, 6, 0, 0, pi * 2); c.fill()
  path('M-64 0Q0 18 68 -4L46 12H-46Z', '#151c22'); path('M-46 12H46L38 15H-38Z', '#0b0f13')
  path('M-10 -2L-4 -32L8 -30L12 -2Z', '#182026'); path('M-22 -30L2 -44L24 -30Q2 -26 -22 -30Z', '#263138')
  line(4, -22, 34 + oarSwing, 20, '#182026', 2)
  shade(-52, -8, 14, '#e6332c55'); dot(-52, -8, 3.2, '#ff7a4a')
})
c.restore()

// Vertical classical calligraphy & vermilion chop seal anchoring upper-left Xuan-paper margin
const sealP = phase(2.4, 3.7)
c.save(); c.globalAlpha = sealP
const poem = '@{t6}'
for (let k = 0; k < poem.length; k++) text(poem[k], 84, 72 + k * 32, 23, '#1a2024', 'Songti SC', 700)
box(72, 224, 24, 24, '#c72824', 2); c.strokeStyle = '#efe7d6'; c.lineWidth = 1.3; c.strokeRect(75, 227, 18, 18)
text('@{t7}', 84, 241, 13, '#efe7d6', 'Songti SC', 800)
c.restore()
```

### R7 · Illustrated rooftop at dusk

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Flat-Vector Dusk Rooftop (P&D Studio inspired): NO outlines, ONLY sky has gradient, everything else flat fills, farther towers blend toward sky hue, glow ONLY on neon sign, string lights & tiny beacons!
const act1 = phase(0, 2.0), act2 = phase(1.5, 3.8), act3 = phase(3.5, 5.8)
const panX = -22 + ease(u) * 44, panY = -12 + act1 * 12 + act3 * 4

const sky = c.createLinearGradient(0, 0, 0, 440)
sky.addColorStop(0, '#1e103d'); sky.addColorStop(0.32, '#4c2069'); sky.addColorStop(0.68, '#b5397b'); sky.addColorStop(0.92, '#ed707c'); sky.addColorStop(1, '#ffb085')
bg(sky)

many(28, (i, a, b) => dot(a * 960, 12 + b * 145, 0.9 + rand(i) * 1.2, 'rgba(255,232,248,' + (0.35 + 0.55 * Math.abs(sin(time * 2.2 + i * 1.7))).toFixed(2) + ')'))

const sunX = 724 - panX * 0.15, sunY = 236 + ease(u) * 26
dot(sunX, sunY, 92, '#ff908028'); dot(sunX, sunY, 64, '#ffce94')

for (const [cx, cy, cw, ch, col] of [[120, 96, 178, 12, '#9c428488'], [456, 78, 214, 14, '#7d337877'], [738, 124, 186, 11, '#d95c8477'], [268, 152, 146, 10, '#cc528266']]) {
  const ox = ((cx + time * 11 - panX * 0.2) % 1140 + 1140) % 1140 - 120
  box(ox, cy, cw, ch, col, ch / 2); box(ox + cw * 0.22, cy - ch * 0.72, cw * 0.56, ch * 0.85, col, ch / 2)
}

function flatCity(yBase, bCol, winCols, seed, hMin, hMax, parallax, winProb, litPhase) {
  c.save(); c.translate(-panX * parallax, -panY * parallax)
  for (let i = 0; i < 20; i++) {
    const bw = 42 + rand(i * 5 + seed) * 44, bh = hMin + rand(i * 11 + seed + 3) * (hMax - hMin), bx = i * 54 - 46, by = yBase - bh
    box(bx, by, bw, bh + 180, bCol)
    if (rand(i * 7 + seed) > 0.52) box(bx + bw * 0.2, by - 14, bw * 0.6, 14, bCol)
    if (rand(i * 13 + seed) > 0.68) {
      box(bx + bw * 0.48, by - 34, 2.2, 34, bCol)
      if (litPhase > 0.3 && i % 3 === 0) { c.save(); c.shadowColor = '#ff4a8d'; c.shadowBlur = 8; dot(bx + bw * 0.49, by - 34, 2.2, '#ff6ea6'); c.restore() }
    }
    if (winCols) {
      const cols = Math.max(2, Math.floor((bw - 12) / 11)), rows = Math.max(3, Math.floor((bh - 18) / 14))
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
        const s0 = seed * 17 + i * 53 + r * 11 + k * 3
        if (rand(s0) > winProb) {
          const onW = clamp((litPhase - rand(s0 + 7) * 0.55) * 2.4)
          if (onW > 0.1) { c.save(); c.globalAlpha = onW; box(bx + 7 + k * 10.5, by + 12 + r * 13.5, 6, 7.5, winCols[Math.floor(rand(s0 + 19) * winCols.length)]); c.restore() }
        }
      }
    }
  }
  c.restore()
}

// 3 flat-filled unstroked city skyline depth planes
flatCity(360, '#783677', null, 11, 58, 134, 0.32, 1.0, 1)
flatCity(402, '#431e5e', ['#ff9b85', '#ffcb8c', '#74e6ff'], 37, 74, 152, 0.58, 0.64, act1 * 0.8 + act2 * 0.2)

// Elevated flat monorail viaduct & passing illuminated light-rail train (@{t1})
c.save(); c.translate(-panX * 0.72, -panY * 0.72)
box(-60, 358, 1080, 11, '#2c1545'); box(-60, 369, 1080, 4, '#1d0d30')
for (let px = 36; px < 980; px += 128) box(px, 369, 14, 110, '#25113b')
const trainX = -320 + ease((time - 0.6) / 5.2) * 1360
for (let ci = 0; ci < 5; ci++) {
  const cx = trainX + ci * 74
  box(cx, 336, 68, 22, '#211138', 4); box(cx + 2, 351, 64, 2.5, '#ff4896')
  c.save(); c.shadowColor = '#ffd480'; c.shadowBlur = 8
  for (let w = 0; w < 4; w++) box(cx + 7 + w * 14.5, 341, 10, 8, '#ffe69e', 1)
  c.restore()
  if (ci < 4) box(cx + 68, 341, 6, 13, '#160b26')
}
c.save(); c.shadowColor = '#84f6ff'; c.shadowBlur = 12; box(trainX + 362, 346, 5, 6, '#e6ffff', 2); c.restore()
c.restore()

flatCity(456, '#23123d', ['#ffbf7a', '#ff649c', '#5ceeff'], 73, 54, 126, 0.84, 0.56, 0.35 + act2 * 0.65)

// Iconic Rooftop Open-Truss Neon Sign "@{t2}" + cleanly spaced "NIGHT CITY" (zero overlap!)
c.save(); c.translate(-panX * 0.96, -panY * 0.96)
const signX = 274, signY = 228
for (const sx of [signX - 150, signX - 54, signX + 54, signX + 150]) box(sx, signY - 46, 5, 226, '#1b0f30')
box(signX - 156, signY - 36, 318, 5, '#1b0f30'); box(signX - 156, signY + 34, 318, 5, '#1b0f30'); box(signX - 156, signY + 86, 318, 5, '#1b0f30')
line(signX - 148, signY + 36, signX - 52, signY + 86, '#1b0f30', 2.6); line(signX + 56, signY + 36, signX + 152, signY + 86, '#1b0f30', 2.6)

const neonOn = phase(0.85, 1.9)
const nFlk = neonOn < 0.95 ? (0.35 + 0.65 * Math.abs(sin(time * 26))) * neonOn : (0.93 + 0.07 * sin(time * 9))
c.save(); c.globalAlpha = Math.max(0.16, nFlk)
shade(signX - 38, signY + 12, 138, '#ff2e8844')
c.shadowColor = '#ff2884'; c.shadowBlur = 28 * nFlk; text('@{t2}', signX - 66, signY + 36, 74, '#ff4898', 'PingFang SC', 900)
c.shadowBlur = 10 * nFlk; text('@{t2}', signX - 66, signY + 36, 74, '#ffeef6', 'PingFang SC', 900)

c.shadowColor = '#32f0ff'; c.shadowBlur = 18 * nFlk; text('NIGHT CITY', signX + 86, signY + 32, 20, '#4ef4ff', 'Helvetica Neue', 800)
c.shadowBlur = 6 * nFlk; text('NIGHT CITY', signX + 86, signY + 32, 20, '#e8ffff', 'Helvetica Neue', 800)
box(signX - 144, signY + 48, 294, 3.5, '#ff4898', 2)
c.restore(); c.restore()

// Foreground flat rooftop terrace, AC machinery, glowing string lights & seated person + cat
c.save(); c.translate(-panX * 1.15, -panY * 1.15)
box(-60, 418, 796, 150, '#130b24'); box(-60, 408, 804, 14, '#21143d', 2)
box(28, 358, 74, 50, '#1b1033', 2); box(36, 368, 58, 6, '#301d54', 1); box(36, 380, 58, 6, '#301d54', 1); box(36, 392, 58, 6, '#301d54', 1)
box(116, 336, 4, 74, '#21143d'); box(462, 344, 4, 66, '#21143d')
path('M118 342Q290 390 464 350', '#2b1b4a', 1.6)
const strOn = phase(1.3, 2.4)
for (let k = 1; k <= 9; k++) {
  const f = k / 10, bx = (1 - f) * (1 - f) * 118 + 2 * (1 - f) * f * 290 + f * f * 464, by = (1 - f) * (1 - f) * 342 + 2 * (1 - f) * f * 390 + f * f * 350
  const bLit = clamp((strOn - k * 0.06) * 2.5)
  if (bLit > 0.05) {
    c.save(); c.globalAlpha = bLit * (0.85 + 0.15 * sin(time * 5 + k))
    c.shadowColor = k % 2 ? '#ffc870' : '#ff569e'; c.shadowBlur = 12; dot(bx, by + 4, 3.6, k % 2 ? '#ffe9a8' : '#ff94c4'); c.restore()
  }
}

// Person & sitting cat silhouette resting calmly on rooftop ledge (1.15x heroic scale)
local(596, 408, 0, () => {
  c.scale(1.15, 1.15)
  path('M-24 2L-14 -56Q2 -66 18 -54L22 2Z', '#0b0617')
  path('M-24 2L-14 -56L-10 -56L-19 2Z', '#5a2359')
  dot(3, -72, 13, '#0b0617')
  const hs = sin(time * 2.6) * 2.5
  path('M-10 -74Q-20 ' + (-72 + hs) + ' -18 ' + (-62 + hs) + 'L-6 -64Z', '#0b0617')
  path('M-12 -46L-32 2L-24 2L-6 -40Z', '#0b0617')
  const sw = sin(time * 2.2) * 5
  path('M6 -2L22 ' + (34 + sw) + 'L30 ' + (32 + sw) + 'L16 -2Z', '#0b0617')
  path('M-4 -2L10 ' + (38 - sw) + 'L18 ' + (36 - sw) + 'L6 -2Z', '#0b0617')
  local(58, 0, 0, () => {
    path('M-11 2Q-13 -22 0 -27Q13 -22 11 2Z', '#0b0617'); dot(0, -34, 8.8, '#0b0617')
    path('M-8 -39L-5 -50L0 -41ZM8 -39L5 -50L0 -41Z', '#0b0617')
    const ts = sin(time * 2.6) * 10
    path('M9 -4Q' + (25 + ts) + ' -14 ' + (19 + ts) + ' -32', '#0b0617', 4.2)
  })
})
c.restore()

for (let b = 0; b < 3; b++) bird(468 + ease(u) * 195 + b * 36, 112 + b * 14 + sin(time * 2 + b) * 4, 0.44 - b * 0.06, '#2b1548')
```
