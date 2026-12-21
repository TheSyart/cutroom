# Cutroom drawings · series-m-03

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### M21 · Mechanical cutaway

```json
{"parts":["brush","paper","extras"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Architectural cutaway mechanism: how a scheduled announcement watcher actually works
const act1 = phase(0, 1.8), act2 = phase(1.65, 3.45), act3 = phase(3.35, 4.42)
const latePulse = phase(4.65, 5.75)
const camZoom = 1.18 - act2 * 0.06 - act3 * 0.12 + latePulse * 0.035
const camX = -78 * (1 - act2) + 46 * act2 * (1 - act3) + latePulse * 24
const camY = -16 * (1 - act3) - latePulse * 6

const paperG = c.createLinearGradient(0, 0, 960, 540)
paperG.addColorStop(0, '#fbfaf7')
paperG.addColorStop(0.55, '#f5f1e8')
paperG.addColorStop(1, '#ebe4d6')
bg(paperG)

// Subtle drafting paper fibers
many(520, (j, rx, ry) => {
  box(rx * 960, ry * 540, 1.4, 1.2, j % 2 ? 'rgba(27,27,27,0.032)' : 'rgba(255,255,255,0.45)')
})

c.save()
c.translate(480, 270)
c.scale(camZoom, camZoom)
c.translate(-480 - camX, -270 - camY)

// Blueprint hairline grid
for (let x = 36; x <= 924; x += 36) line(x, 22, x, 518, 'rgba(27,27,27,0.042)', 1)
for (let y = 36; y <= 504; y += 36) line(22, y, 938, y, 'rgba(27,27,27,0.042)', 1)

// Editorial header (domain-authentic, zero meta labels)
c.textAlign = 'left'
c.fillStyle = '#1b1b1b'
c.font = '800 24px "PingFang SC"'
c.fillText('@{t1}', 46, 54)
c.fillStyle = '#6c665c'
c.font = '600 12px "PingFang SC"'
c.fillText('@{t2} 09:00 @{t3}', 46, 74)
c.textAlign = 'center'

// Live clock pill top-right
const secTick = Math.min(59, Math.floor(time * 9.5))
const clockStr = '09:00:' + (secTick < 10 ? '0' : '') + secTick
box(792, 34, 122, 32, '#1b1b1b', 6)
dot(810, 50, 4, time > 0.25 ? '#e5432b' : '#78716c')
text(clockStr, 862, 55, 13, '#fbfaf7', 'Menlo', 700)

// Main cutaway housing chassis
c.save()
c.shadowColor = 'rgba(27,27,27,0.1)'
c.shadowBlur = 22
c.shadowOffsetY = 8
box(46, 94, 868, 228, '#efeae0', 14)
c.restore()
c.strokeStyle = 'rgba(27,27,27,0.22)'
c.lineWidth = 1.6
c.beginPath(); c.roundRect(46, 94, 868, 228, 14); c.stroke()

// Rivets at chassis corners
for (const [rx, ry] of [[60, 108], [900, 108], [60, 308], [900, 308]]) {
  dot(rx, ry, 3.6, '#c8c0b2')
  ring(rx, ry, 3.6, 'rgba(27,27,27,0.28)', 1)
}

// Section dividers inside cutaway chamber
line(332, 106, 332, 310, 'rgba(27,27,27,0.14)', 1.2)
line(648, 106, 648, 310, 'rgba(27,27,27,0.14)', 1.2)

// Chamber bay captions
c.textAlign = 'left'
c.fillStyle = '#5e584e'
c.font = '700 11px "PingFang SC"'
c.fillText('① @{t4}', 68, 118)
c.fillText('② @{t5}', 350, 118)
c.fillText('③ @{t6}', 666, 118)
c.textAlign = 'center'

// --- BAY 1: Meshing 3-gear clockwork drive + eccentric cam piston ---
const spin = time * 1.15
const gScale = 0.72 + 0.28 * phase(0, 0.7)
// Recessed dark bay backplate
box(66, 130, 248, 174, '#e5dfd2', 8)
line(84, 218, 298, 218, 'rgba(27,27,27,0.12)', 1.5)

// Primary slate gear
local(144, 218, 0, () => {
  c.scale(gScale, gScale)
  gear(0, 0, 58, 16, '#26384d', spin * 0.75)
  dot(0, 0, 20, '#efeae0')
  ring(0, 0, 20, '#1b1b1b', 2.2)
  // Clock hand on drive axle
  line(0, 0, cos(-pi / 2 + spin * 0.9) * 14, sin(-pi / 2 + spin * 0.9) * 14, '#e5432b', 2.4)
  dot(0, 0, 4.5, '#1b1b1b')
})

// Secondary vermilion pinion
local(238, 198, 0, () => {
  c.scale(gScale, gScale)
  gear(0, 0, 40, 12, '#e5432b', -spin * 1.02 + 0.2)
  dot(0, 0, 14, '#efeae0')
  ring(0, 0, 14, '#1b1b1b', 2)
  dot(0, 0, 4, '#1b1b1b')
})

// Eccentric cam driving horizontal piston pushing packets into Bay 2
const camAng = spin * 1.65
const camX0 = 238 + cos(camAng) * 16, camY0 = 266 + sin(camAng) * 10
const pistX = 278 + cos(camAng) * 18
dot(238, 266, 18, '#d49a3a')
ring(238, 266, 18, '#1b1b1b', 1.6)
line(camX0, camY0, pistX, 266, '#1b1b1b', 4.5)
dot(camX0, camY0, 4, '#fbfaf7')
// Piston head & guide sleeve
box(264, 252, 46, 28, '#26384d', 4)
box(pistX - 6, 255, 24, 22, '#e5432b', 3)
// Moving signal packet ejected from Bay 1 into Bay 2
const feedPhase = (time * 0.85) % 1
const feedX = 302 + feedPhase * 52
box(feedX, 259, 14, 14, '#e5432b', 3)
dot(feedX + 7, 266, 3, '#fbfaf7')

// --- BAY 2: Optical Filter Chamber with laser scan & reject chute ---
box(348, 130, 282, 174, '#1b1d22', 8)
// Glass conduit rails
line(362, 178, 616, 178, 'rgba(251,250,247,0.18)', 1.5)
line(362, 232, 616, 232, 'rgba(251,250,247,0.18)', 1.5)

// Sweeping vermilion scanner gate
const scanX = 488 + sin(time * 3.4) * 16
const scanOn = phase(1.1, 1.8)
if (scanOn > 0.05) {
  const beamG = c.createLinearGradient(scanX - 24, 142, scanX + 24, 142)
  beamG.addColorStop(0, 'rgba(229,67,43,0)')
  beamG.addColorStop(0.5, 'rgba(229,67,43,' + (0.28 * scanOn) + ')')
  beamG.addColorStop(1, 'rgba(229,67,43,0)')
  box(scanX - 24, 142, 48, 118, beamG)
  line(scanX, 142, scanX, 260, '#e5432b', 2)
  dot(scanX, 142, 4.5, '#ff9884')
}

// Streaming announcement cards entering optical scanner: matched stay high, noise drops to reject bin
for (let k = 0; k < 6; k++) {
  const p = (time * 0.42 + k * 0.167) % 1
  const isMatch = k % 2 === 0
  const cx = 366 + p * 238
  let cy = 205
  let rot = 0
  let alpha = 1
  if (!isMatch && cx > scanX + 8) {
    const drop = clamp((cx - (scanX + 8)) / 85)
    cy = 205 + drop * drop * 72
    rot = drop * 0.45
    alpha = 1 - drop * 0.72
  }
  c.save()
  c.globalAlpha = alpha * clamp(p * 8) * clamp((1 - p) * 8)
  local(cx, cy, rot, () => {
    const passed = isMatch && cx > scanX
    box(-18, -14, 36, 28, passed ? '#e5432b' : '#fbfaf7', 4)
    box(-12, -7, 24, 3, passed ? '#fbfaf7' : '#8b857b', 1.5)
    box(-12, 0, 16, 3, passed ? 'rgba(251,250,247,0.75)' : '#b4aea3', 1.5)
    box(-12, 7, 20, 2.5, passed ? '#ffd782' : '#c7c1b6', 1.2)
  })
  c.restore()
}

// Reject bin indicator bottom of Bay 2
box(476, 268, 138, 26, 'rgba(255,255,255,0.06)', 5)
c.textAlign = 'left'
c.fillStyle = '#9ca3af'
c.font = '600 10px "PingFang SC"'
c.fillText('@{t7} 125 @{t8}', 488, 285)
c.fillStyle = '#34d399'
c.fillText('@{t9} 3 @{t8}', 572, 285)
c.textAlign = 'center'

// --- BAY 3: Thermal Summary Press & Mobile Dispatch Beacon ---
box(666, 130, 230, 174, '#e5dfd2', 8)
// Press platen compressing when act2->act3 fires
const pressAmt = clamp(sin(clamp((time - 2.6) * 2.2) * pi)) * (time > 2.6 && time < 4.1 ? 1 : 0)
const platenY = 148 + pressAmt * 26
box(684, 138, 92, 12, '#26384d', 3)
line(730, 150, 730, platenY, '#1b1b1b', 5)
box(690, platenY, 80, 16, '#1b1b1b', 4)
box(694, platenY + 12, 72, 4, '#e5432b', 2)

// Printed 3-line summary card emerging on press bed
const cardReady = phase(2.8, 3.9)
box(688, 206, 84, 82, '#fbfaf7', 6)
c.strokeStyle = 'rgba(27,27,27,0.22)'; c.lineWidth = 1.2
c.beginPath(); c.roundRect(688, 206, 84, 82, 6); c.stroke()
box(698, 218, 34, 8, '#e5432b', 3)
for (let ln = 0; ln < 3; ln++) {
  const lw = (ln === 2 ? 42 : 62) * clamp(cardReady * 1.4 - ln * 0.25)
  box(698, 236 + ln * 14, lw, 5, '#1b1b1b', 2)
}

// Right mobile dispatch handset & radiating signal waves
const alertOn = phase(3.55, 4.4)
const delivered = phase(4.75, 5.45)
box(796, 178, 84, 114, '#1b1b1b', 11)
box(802, 188, 72, 92, '#fbfaf7', 6)
// Notification toast popping inside handset
const popY = 198 + (1 - alertOn) * 18
c.save(); c.globalAlpha = alertOn
box(808, popY, 60, 44, delivered > 0.5 ? '#15803d' : '#e5432b', 6)
text(delivered > 0.5 ? '@{t10}' : '@{t11}', 838, popY + 17, 11, '#fbfaf7', 'PingFang SC', 800)
text('3 @{t12}', 838, popY + 34, 10, '#ffe4b5', 'PingFang SC', 700)
box(808, 252, 60, 6, '#d6d0c4', 3)
box(808, 264, 42, 6, '#e3ddd2', 3)
c.restore()

// Radiating transmission arcs above handset
if (alertOn > 0.1) {
  for (let w = 0; w < 3; w++) {
    const wp = (time * 1.2 + w * 0.33) % 1
    c.save()
    c.globalAlpha = (1 - wp) * alertOn * 0.85
    ring(838, 170, 12 + wp * 34, '#e5432b', 2.2, -pi * 0.85, -pi * 0.15)
    c.restore()
  }
}

// --- BOTTOM 5-STAGE CAUSAL PIPELINE (Each output feeds the next input) ---
const stages = [
  { n: '01', title: '@{t13}', out: '09:00 @{t14}', t0: 0.2 },
  { n: '02', title: '@{t15}', out: '128 @{t16}', t0: 1.05 },
  { n: '03', title: '@{t17}', out: '3 @{t18}', t0: 2.0 },
  { n: '04', title: '@{t19}', out: '3 @{t20}', t0: 2.95 },
  { n: '05', title: '@{t21}', out: '@{t22}', t0: 3.85 }
]

const busProgress = phase(0.25, 4.5)
line(124, 384, 836, 384, 'rgba(27,27,27,0.16)', 3.5)
line(124, 384, 124 + 712 * busProgress, 384, '#e5432b', 3.5)

// Travelling energy packet along bottom bus
if (busProgress > 0.08) {
  const px = 124 + 712 * ((time * 0.38) % 1)
  if (px <= 124 + 712 * busProgress) {
    shade(px, 384, 18, '#e5432b')
    dot(px, 384, 4.5, '#fbfaf7')
  }
}

stages.forEach((st, i) => {
  const f = phase(st.t0, st.t0 + 0.78)
  const active = f > 0.72
  const x = 46 + i * 178, w = 156, y = 348 + (1 - f) * 14, h = 148
  c.save()
  c.globalAlpha = 0.24 + 0.76 * f
  box(x, y, w, h, active ? '#1b1b1b' : '#fbfaf7', 10)
  c.strokeStyle = active ? '#e5432b' : 'rgba(27,27,27,0.2)'
  c.lineWidth = active ? 2 : 1.2
  c.beginPath(); c.roundRect(x, y, w, h, 10); c.stroke()

  // Input/Output connector pins on card sides
  if (i > 0) dot(x, y + 36, 4.5, active ? '#e5432b' : '#b8b0a2')
  if (i < 4) dot(x + w, y + 36, 4.5, active ? '#e5432b' : '#b8b0a2')

  // Step pill
  box(x + 14, y + 14, 32, 20, active ? '#e5432b' : '#e8e2d5', 5)
  text(st.n, x + 30, y + 28, 11, active ? '#fbfaf7' : '#1b1b1b', 'Menlo', 800)
  dot(x + w - 18, y + 24, 4, active ? '#34d399' : '#a8a29e')

  c.textAlign = 'left'
  c.fillStyle = active ? '#fbfaf7' : '#1b1b1b'
  c.font = '800 20px "PingFang SC"'
  c.fillText(st.title, x + 14, y + 72)

  // Output token badge feeding next stage
  box(x + 14, y + 88, w - 28, 24, active ? 'rgba(255,255,255,0.09)' : '#f0ebe0', 5)
  c.fillStyle = active ? '#ffd089' : '#6c665c'
  c.font = '600 11px "PingFang SC"'
  c.fillText('@{t23} · ' + st.out, x + 22, y + 104)

  // Bottom bar
  box(x + 14, y + 126, w - 28, 5, active ? 'rgba(255,255,255,0.14)' : 'rgba(27,27,27,0.1)', 3)
  box(x + 14, y + 126, (w - 28) * f, 5, active ? '#e5432b' : '#1b1b1b', 3)
  c.restore()
})

c.restore()
```

### M22 · Recipe steps

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Editorial cocktail recipe step-by-step: Negroni (Equal Parts 30ml x 3)
const camZoom = 1 + phase(3.8, 5.8) * 0.06
const camShiftX = -10 * phase(3.8, 5.8)

const wallG = c.createLinearGradient(0, 0, 960, 540)
wallG.addColorStop(0, '#fbfaf7')
wallG.addColorStop(0.6, '#f4ede0')
wallG.addColorStop(1, '#e8dcc8')
bg(wallG)
many(600, (j, rx, ry) => {
  box(rx * 960, ry * 540, 1.5, 1.2, j % 2 ? 'rgba(110,82,52,0.045)' : 'rgba(255,255,255,0.38)')
})

// Subtle tabletop horizon surface
box(0, 424, 960, 116, '#e6dac6')
line(0, 424, 960, 424, 'rgba(27,27,27,0.16)', 1.2)

c.save()
c.translate(480, 270)
c.scale(camZoom, camZoom)
c.translate(-480 - camShiftX, -270)

// Fine editorial outer frame
frameBox(26, 22, 908, 496, 'rgba(27,27,27,0.14)', 1.2)

// Left-hand apothecary recipe ledger
c.textAlign = 'left'
c.fillStyle = '#1b1b1b'
c.font = '800 32px "PingFang SC"'
c.fillText('@{t1}', 54, 68)
c.fillStyle = '#e5432b'
c.font = '700 13px "PingFang SC"'
c.fillText('@{t2} · @{t3} · 90 ml', 54, 92)
line(54, 108, 412, 108, 'rgba(27,27,27,0.2)', 1.2)

const recipe = [
  { n: '01', name: '@{t4}', dose: '1 @{t5}', col: '#a8c6d8', t0: 0.05, t1: 0.58, h: 0 },
  { n: '02', name: '@{t6}', dose: '30 ml', col: '#d4e4ec', t0: 0.62, t1: 1.55, h: 52 },
  { n: '03', name: '@{t7}', dose: '30 ml', col: '#8f241e', t0: 1.75, t1: 2.75, h: 52 },
  { n: '04', name: '@{t8}', dose: '30 ml', col: '#e5432b', t0: 2.95, t1: 3.9, h: 52 },
  { n: '05', name: '@{t9}', dose: '1 @{t10}', col: '#f29f24', t0: 3.95, t1: 4.55, h: 0 }
]

recipe.forEach((it, i) => {
  const f = phase(it.t0, it.t1)
  const done = f > 0.85
  const active = f > 0.04 && f < 0.96
  const y = 124 + i * 68
  box(54, y, 358, 56, active ? '#ffffff' : done ? '#fbfaf7' : 'rgba(255,255,255,0.45)', 9)
  c.strokeStyle = active ? it.col : done ? 'rgba(27,27,27,0.22)' : 'rgba(27,27,27,0.1)'
  c.lineWidth = active ? 2 : 1.1
  c.beginPath(); c.roundRect(54, y, 358, 56, 9); c.stroke()

  // Swatch index badge
  box(66, y + 12, 32, 32, it.col, 7)
  text(it.n, 82, y + 33, 12, i === 1 ? '#1b1b1b' : '#fbfaf7', 'Menlo', 800)

  c.textAlign = 'left'
  c.fillStyle = '#1b1b1b'
  c.font = '800 18px "PingFang SC"'
  c.fillText(it.name, 112, y + 34)

  // Dosage pill on right of row
  c.textAlign = 'right'
  c.fillStyle = done || active ? '#1b1b1b' : '#8d8476'
  c.font = '700 15px "Menlo"'
  c.fillText(it.dose, 366, y + 34)

  // Check dot
  dot(392, y + 28, 6, done ? '#e5432b' : active ? it.col : 'rgba(27,27,27,0.12)')
  if (done) dot(392, y + 28, 2.2, '#fbfaf7')
})
c.textAlign = 'center'

// --- RIGHT STAGE: Crystal Rocks Glass + Ice + Pouring Jigger + Stir Spoon ---
const gx = 548, gy = 178, gw = 228, gh = 262
const innerBottom = gy + gh - 26

// Soft tabletop glass contact shadow & warm ruby caustic reflection
const mixRatio = phase(3.6, 4.5)
const shadowG = c.createRadialGradient(gx + gw / 2 + 20, gy + gh + 4, 10, gx + gw / 2 + 20, gy + gh + 4, 155)
shadowG.addColorStop(0, mixRatio > 0.2 ? 'rgba(180,42,28,0.28)' : 'rgba(27,27,27,0.22)')
shadowG.addColorStop(1, 'rgba(27,27,27,0)')
c.fillStyle = shadowG
c.beginPath(); c.ellipse(gx + gw / 2 + 18, gy + gh + 4, 148, 22, 0, 0, pi * 2); c.fill()

// Warm sunlight halo behind glass
shade(gx + gw / 2, gy + gh * 0.55, 195, mixRatio > 0.3 ? '#f4a27e' : '#ffe8b8')

// Clipped interior of the rocks glass
c.save()
c.beginPath()
c.roundRect(gx + 10, gy + 8, gw - 20, gh - 30, [4, 4, 18, 18])
c.clip()

// Back interior subtle sheen
box(gx + 10, gy + 8, gw - 20, gh - 30, 'rgba(255,255,255,0.26)')

// Calculate liquid heights for the 3 spirits
const hGin = 52 * phase(0.62, 1.55)
const hVerm = 52 * phase(1.75, 2.75)
const hCamp = 52 * phase(2.95, 3.9)
const totalH = hGin + hVerm + hCamp

// Draw stratified liquid layers that smoothly blend into jewel Negroni crimson during stir
const drawLayer = (yTop, h, col, alpha = 0.92) => {
  if (h <= 0.5) return
  c.save()
  c.globalAlpha = alpha
  box(gx + 8, yTop, gw - 16, h + 1.5, col)
  c.restore()
}

const yGinTop = innerBottom - hGin
const yVermTop = yGinTop - hVerm
const yCampTop = yVermTop - hCamp

if (mixRatio < 0.99) {
  drawLayer(yGinTop, hGin, '#dce9f0', 0.85 * (1 - mixRatio * 0.8))
  drawLayer(yVermTop, hVerm, '#881f1a', 0.92 * (1 - mixRatio * 0.7))
  drawLayer(yCampTop, hCamp, '#e5432b', 0.92 * (1 - mixRatio * 0.5))
}
if (mixRatio > 0.02 && totalH > 2) {
  const jewelG = c.createLinearGradient(gx, innerBottom - totalH, gx + gw, innerBottom)
  jewelG.addColorStop(0, '#ee4b2b')
  jewelG.addColorStop(0.55, '#c42419')
  jewelG.addColorStop(1, '#7c1312')
  drawLayer(innerBottom - totalH, totalH, jewelG, mixRatio * 0.95)
}

// Meniscus top surface ellipse
if (totalH > 2) {
  const surfY = innerBottom - totalH
  c.fillStyle = mixRatio > 0.4 ? 'rgba(255,156,118,0.52)' : 'rgba(255,255,255,0.45)'
  c.beginPath(); c.ellipse(gx + gw / 2, surfY, (gw - 22) / 2, 7, 0, 0, pi * 2); c.fill()
}

// Large hand-carved crystal ice cube dropping & gently floating with buoyancy
const iceIn = phase(0.05, 0.56)
const iceBounce = sin(clamp((time - 0.5) * 5.2) * pi) * 10 * (time > 0.5 && time < 1.1 ? 1 : 0)
const floatOffset = totalH > 68 ? (totalH - 68) * 0.55 + sin(time * 2.2) * 3 : 0
const iceY = (gy - 60) + (innerBottom - 54 - (gy - 60)) * iceIn - iceBounce - floatOffset
if (iceIn > 0.02) {
  local(gx + gw / 2 - 4, iceY, -0.05 + sin(time * 1.4) * 0.03, () => {
    box(-46, -42, 92, 84, 'rgba(235,247,255,0.56)', 10)
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.8
    c.beginPath(); c.roundRect(-46, -42, 92, 84, 10); c.stroke()
    // Internal crystal fracture planes
    path('M-34 -28L12 -18L-6 26L-36 14Z', 'rgba(255,255,255,0.34)')
    path('M18 -30L36 -10L24 32L4 8Z', 'rgba(182,216,232,0.28)')
    line(-30, -32, 32, -32, 'rgba(255,255,255,0.9)', 2)
  })
}

// Clink acoustic ripple when ice lands
if (time > 0.74 && time < 1.4) {
  const dt = (time - 0.74) / 0.66
  c.save(); c.globalAlpha = (1 - dt) * 0.7
  ring(gx + gw / 2, innerBottom - 40, 20 + dt * 74, '#fbfaf7', 2)
  c.restore()
}

// Rising effervescent micro-bubbles inside cocktail
if (totalH > 15) {
  for (let b = 0; b < 12; b++) {
    const bx = gx + 34 + rand(b * 13 + 2) * (gw - 68) + sin(time * 2.5 + b) * 4
    const by = innerBottom - ((time * 22 + b * 23) % Math.max(12, totalH - 8))
    dot(bx, by, 1.8 + rand(b) * 1.6, 'rgba(255,245,230,0.45)')
  }
}

// Swirling brass bar spoon during blend phase (3.65..4.65s)
const stirWindow = phase(3.6, 3.85) * (1 - phase(4.55, 4.85))
if (stirWindow > 0.02) {
  const spX = gx + gw / 2 + sin(time * 9.5) * 46
  c.save(); c.globalAlpha = stirWindow
  line(spX, gy - 48, spX - sin(time * 9.5) * 18, innerBottom - 16, '#d9a14a', 4)
  dot(spX - sin(time * 9.5) * 18, innerBottom - 16, 7, '#f0c472')
  c.restore()
}

c.restore()

// Cut-crystal heavy glass base & walls
box(gx + 10, gy + gh - 24, gw - 20, 18, 'rgba(255,255,255,0.52)', [0, 0, 14, 14])
c.strokeStyle = '#1b1b1b'; c.lineWidth = 3.2
c.beginPath(); c.roundRect(gx, gy, gw, gh, [6, 6, 22, 22]); c.stroke()
// Rim ellipse
c.strokeStyle = 'rgba(27,27,27,0.45)'; c.lineWidth = 1.6
c.beginPath(); c.ellipse(gx + gw / 2, gy + 2, gw / 2 - 2, 7, 0, 0, pi * 2); c.stroke()
// Vertical specular glass reflections
box(gx + 22, gy + 22, 11, gh - 56, 'rgba(255,255,255,0.55)', 5)
box(gx + gw - 28, gy + 34, 5, gh - 78, 'rgba(255,255,255,0.34)', 3)

// Graduated volume markings on right glass edge + callout leader tags
const vols = [
  { ml: '30 ml', lbl: '@{t11}', y: innerBottom - 26, show: phase(0.95, 1.5), col: '#4a7086' },
  { ml: '60 ml', lbl: '@{t12}', y: innerBottom - 78, show: phase(2.05, 2.65), col: '#8f241e' },
  { ml: '90 ml', lbl: '@{t13}', y: innerBottom - 130, show: phase(3.25, 3.85), col: '#e5432b' }
]
vols.forEach(v => {
  line(gx + gw - 16, v.y, gx + gw, v.y, 'rgba(27,27,27,0.45)', 1.5)
  if (v.show > 0.05) {
    c.save(); c.globalAlpha = v.show
    line(gx + gw + 4, v.y, gx + gw + 32, v.y, v.col, 1.8)
    dot(gx + gw + 4, v.y, 3.5, v.col)
    c.textAlign = 'left'
    c.fillStyle = '#1b1b1b'; c.font = '800 13px "PingFang SC"'
    c.fillText(v.lbl, gx + gw + 38, v.y - 2)
    c.fillStyle = v.col; c.font = '700 11px "Menlo"'
    c.fillText(v.ml, gx + gw + 38, v.y + 13)
    c.restore()
  }
})
c.textAlign = 'center'

// --- ANIMATED TILTING COPPER JIGGER & POURING STREAM ---
const activePour = time >= 0.62 && time <= 1.55 ? { col: '#d4e4ec', p: (time - 0.62) / 0.93, endY: yGinTop + 8 }
  : time >= 1.75 && time <= 2.75 ? { col: '#8f241e', p: (time - 1.75) / 1.0, endY: yVermTop + 8 }
  : time >= 2.95 && time <= 3.9 ? { col: '#e5432b', p: (time - 2.95) / 0.95, endY: yCampTop + 8 }
  : null

if (activePour) {
  const tilt = sin(clamp(activePour.p) * pi)
  const jx = gx + gw * 0.72, jy = gy - 68
  // Pour stream arc from jigger lip into glass
  if (tilt > 0.15) {
    c.save()
    c.strokeStyle = activePour.col
    c.lineWidth = 5.5 * tilt
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(jx - 32, jy + 12)
    c.quadraticCurveTo(gx + gw / 2 + 12, jy + 32, gx + gw / 2 + 6, activePour.endY)
    c.stroke()
    // Splash droplets at impact
    for (let d = 0; d < 4; d++) {
      const ang = -0.3 - d * 0.75 + sin(time * 12 + d) * 0.3
      const dist = 8 + ((time * 48 + d * 13) % 24)
      dot(gx + gw / 2 + 6 + cos(ang) * dist, activePour.endY + sin(ang) * dist * 0.6, 2.8, activePour.col)
    }
    c.restore()
  }
  // Double-cone brushed copper jigger
  local(jx, jy, -0.42 - tilt * 0.52, () => {
    path('M-24 -26H24L6 0L18 22H-18L-6 0Z', '#c97b45')
    path('M-18 -26H0L-3 0L-12 22H-18L-6 0Z', '#e4a672')
    c.strokeStyle = '#4a2915'; c.lineWidth = 1.6
    path('M-24 -26H24L6 0L18 22H-18L-6 0Z', '#4a2915', 1.6)
  })
}

// --- ORANGE PEEL GARNISH TWIST & CITRUS OIL MIST (3.95..6.0s) ---
const peelIn = phase(3.95, 4.55)
if (peelIn > 0.02) {
  local(gx + gw - 28, gy + 14 - (1 - peelIn) * 34, -0.22 + sin(time * 1.8) * 0.04, () => {
    c.globalAlpha = peelIn
    path('M-22 18Q-6 -26 24 -12Q40 -2 18 20Q2 8 -14 26Z', '#f29f24')
    path('M-18 16Q-4 -18 20 -8', '#fff0c2', 3)
    // Tiny fragrant citrus oil droplets bursting on arrival
    if (time > 4.05 && time < 5.75) {
      for (let m = 0; m < 7; m++) {
        const md = (time - 4.05) * 28 + m * 6
        const ma = -2.2 + m * 0.34
        c.globalAlpha = clamp(1 - (time - 4.05) / 1.7) * 0.85
        dot(cos(ma) * md, -16 + sin(ma) * md * 0.7, 2.2, '#f5b335')
      }
    }
  })
  c.globalAlpha = 1
}

// Completion vermilion seal stamp
const seal = phase(4.05, 4.52)
if (seal > 0.02) {
  local(232, 478, -0.02, () => {
    c.globalAlpha = seal
    const sc = 1.14 - 0.14 * seal
    c.scale(sc, sc)
    box(-142, -19, 284, 38, '#e5432b', 7)
    text('@{t14} 90 ml · @{t15}', 0, 6, 15, '#fbfaf7', 'PingFang SC', 800)
  })
  c.globalAlpha = 1
}

c.restore()
```

### M23 · Five-act explanation

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// True 5-Act kinetic editorial explainer (1: Problem -> 2: What -> 3: 3 Steps -> 4: Real Proof -> 5: Channel Signoff)
// Palette: warm ivory #fbfaf7, obsidian #1b1b1b, vermilion #e5432b
const actIdx = time < 1.28 ? 0 : time < 2.62 ? 1 : time < 3.92 ? 2 : time < 4.98 ? 3 : 4
const starts = [0, 1.28, 2.62, 3.92, 4.98]
const locT = time - starts[actIdx]
const enter = ease(clamp(locT / 0.42))

// Spring helper for punchy editorial typography
const spring = v => {
  const k = clamp(v)
  return 1 - Math.exp(-6.5 * k) * cos(k * pi * 2.4)
}

if (actIdx === 0) {
  // --- ACT 1 (0.0..1.28s, seen at 0.8s): THE AUDIENCE PROBLEM ---
  bg('#1b1b1b')
  // Subtle kinetic red warning stripes scrolling softly in background
  for (let i = -2; i < 14; i++) {
    const sx = i * 92 + (time * 36) % 92
    line(sx, 0, sx - 120, 540, 'rgba(229,67,43,0.08)', 18)
  }
  // Chaotic fragmented raw-footage timeline tracks trembling below
  for (let r = 0; r < 3; r++) {
    const ry = 318 + r * 44
    box(76, ry, 808, 28, 'rgba(255,255,255,0.06)', 6)
    for (let k = 0; k < 14; k++) {
      const cx = 86 + k * 56 + sin(time * 4 + k + r) * 3
      const isBad = (k + r * 2) % 3 === 0
      const cw = 32 + rand(k * 7 + r) * 18
      box(cx, ry + 5, cw, 18, isBad ? '#e5432b' : '#4a4e57', 4)
    }
  }
  // Bold oversized problem headline
  const sp1 = spring(locT * 2.2), sp2 = spring((locT - 0.18) * 2.2)
  c.textAlign = 'left'
  box(76, 84, 96, 28, '#e5432b', 6)
  text('01 / @{t1}', 124, 103, 13, '#fbfaf7', 'PingFang SC', 800)
  c.textAlign = 'left'
  c.fillStyle = '#fbfaf7'
  c.font = '900 68px "PingFang SC"'
  c.fillText('@{t2}', 74, 186 + (1 - sp1) * 42)
  c.fillStyle = '#e5432b'
  c.fillText('@{t3}', 74, 266 + (1 - sp2) * 42)
  c.textAlign = 'center'
} else if (actIdx === 1) {
  // --- ACT 2 (1.28..2.62s, seen at 2.3s): WHAT IT IS (Speech-Structure Prism) ---
  bg('#fbfaf7')
  // Subtle blueprint dots
  for (let x = 64; x <= 896; x += 64) for (let y = 64; y <= 460; y += 64) dot(x, y, 1.3, 'rgba(27,27,27,0.12)')

  box(66, 56, 98, 28, '#1b1b1b', 6)
  text('02 / @{t4}', 115, 75, 13, '#fbfaf7', 'PingFang SC', 800)

  const sp = spring(locT * 2.1)
  c.textAlign = 'left'
  c.fillStyle = '#1b1b1b'
  c.font = '900 54px "PingFang SC"'
  c.fillText('@{t5}', 66, 146 + (1 - sp) * 28)
  c.fillStyle = '#686259'
  c.font = '600 18px "PingFang SC"'
  c.fillText('@{t6}', 66, 184)
  c.textAlign = 'center'

  // Left incoming raw audio waveform
  box(66, 234, 250, 174, '#f0ece2', 14)
  for (let i = 0; i < 24; i++) {
    const bh = 16 + 56 * Math.abs(sin(i * 0.65 + time * 4.5))
    const bad = i >= 9 && i <= 13
    box(86 + i * 9, 321 - bh / 2, 5, bh, bad ? '#e5432b' : '#1b1b1b', 2.5)
  }
  text('@{t7}', 191, 392, 13, '#5e584e', 'PingFang SC', 700)

  // Center rotating geometric refraction prism
  local(456, 321, (1 - enter) * 0.5, () => {
    shade(0, 0, 96, '#e5432b')
    path('M0 -72L68 54H-68Z', '#1b1b1b')
    path('M0 -42L38 34H-38Z', '#e5432b')
    dot(0, 8, 12, '#fbfaf7')
  })
  // Connecting energy arrows
  line(326, 321, 384, 321, '#1b1b1b', 3)
  line(528, 321, 588, 321, '#e5432b', 3.5)

  // Right structured text cards with struck-out filler
  box(596, 234, 298, 174, '#1b1b1b', 14)
  const cutAnim = phase(1.75, 2.35)
  const linesTxt = [
    { txt: '@{t8}', strike: false },
    { txt: '@{t9}……@{t10}……@{t11}', strike: true },
    { txt: '@{t12}', strike: false }
  ]
  linesTxt.forEach((ln, idx) => {
    const ly = 276 + idx * 46
    c.save()
    c.globalAlpha = ln.strike ? 1 - cutAnim * 0.62 : 1
    box(616, ly - 18, 258, 34, ln.strike ? 'rgba(229,67,43,0.22)' : 'rgba(255,255,255,0.09)', 7)
    c.textAlign = 'left'
    c.fillStyle = ln.strike ? '#ff8975' : '#fbfaf7'
    c.font = '700 15px "PingFang SC"'
    c.fillText(ln.txt, 630, ly + 4)
    if (ln.strike && cutAnim > 0.05) {
      line(626, ly, 626 + 190 * cutAnim, ly, '#e5432b', 3)
    }
    c.restore()
  })
  c.textAlign = 'center'
} else if (actIdx === 2) {
  // --- ACT 3 (2.62..3.92s, seen at 3.8s): HOW TO USE IN 3 STEPS ---
  bg('#f6f3ec')
  box(66, 52, 98, 28, '#e5432b', 6)
  text('03 / @{t13}', 115, 71, 13, '#fbfaf7', 'PingFang SC', 800)

  c.textAlign = 'left'
  c.fillStyle = '#1b1b1b'
  c.font = '900 48px "PingFang SC"'
  c.fillText('@{t14}', 66, 132)
  c.textAlign = 'center'

  const three = [
    { n: '01', t: '@{t15}', s: '@{t16}', col: '#1b1b1b' },
    { n: '02', t: '@{t17}', s: '@{t18}', col: '#e5432b' },
    { n: '03', t: '@{t19}', s: '@{t20}', col: '#1b1b1b' }
  ]
  const beamP = phase(2.85, 3.72)
  line(196, 304, 196 + 568 * beamP, 304, '#e5432b', 4)

  three.forEach((st, i) => {
    const sf = spring(clamp((locT - i * 0.22) * 2.4))
    const x = 66 + i * 286, w = 256, y = 176 + (1 - sf) * 44, h = 256
    c.save()
    c.globalAlpha = clamp((locT - i * 0.18) * 3.5)
    box(x, y, w, h, i === 1 ? '#1b1b1b' : '#ffffff', 16)
    c.strokeStyle = i === 1 ? '#e5432b' : 'rgba(27,27,27,0.16)'
    c.lineWidth = i === 1 ? 2.4 : 1.4
    c.beginPath(); c.roundRect(x, y, w, h, 16); c.stroke()

    text(st.n, x + 46, y + 54, 42, i === 1 ? '#e5432b' : '#d6cfc2', 'Menlo', 900)
    // Iconic minimal vector symbol
    const cx = x + w / 2, cy = y + 122
    if (i === 0) {
      box(cx - 32, cy - 22, 64, 44, '#1b1b1b', 8)
      path('M' + (cx - 8) + ' ' + (cy - 10) + 'L' + (cx + 14) + ' ' + cy + 'L' + (cx - 8) + ' ' + (cy + 10) + 'Z', '#fbfaf7')
    } else if (i === 1) {
      ring(cx, cy, 26, '#e5432b', 4)
      line(cx - 12, cy, cx - 2, cy + 10, '#fbfaf7', 4)
      line(cx - 2, cy + 10, cx + 16, cy - 10, '#fbfaf7', 4)
    } else {
      box(cx - 34, cy - 16, 28, 32, '#e5432b', 6)
      box(cx + 6, cy - 16, 28, 32, '#1b1b1b', 6)
      line(cx - 6, cy, cx + 6, cy, '#1b1b1b', 4)
    }
    text(st.t, cx, y + 194, 28, i === 1 ? '#fbfaf7' : '#1b1b1b', 'PingFang SC', 900)
    text(st.s, cx, y + 226, 13, i === 1 ? '#b8b2a8' : '#6c665c', 'PingFang SC', 600)
    c.restore()
  })
} else if (actIdx === 3) {
  // --- ACT 4 (3.92..4.98s, HERO AT 4.6s!): REAL-WORLD PROOF ---
  bg('#1b1b1b')
  shade(720, 240, 290, '#e5432b')

  box(66, 52, 112, 28, '#e5432b', 6)
  text('04 / @{t21}', 122, 71, 13, '#fbfaf7', 'PingFang SC', 800)

  const sp = spring(locT * 2.2)
  c.textAlign = 'left'
  c.fillStyle = '#fbfaf7'
  c.font = '800 32px "PingFang SC"'
  c.fillText('@{t22} 40 @{t23}', 66, 126)

  // Left card: Before
  const p1 = phase(3.96, 4.35)
  box(66, 162, 386, 268, '#262932', 16)
  c.fillStyle = '#9ca3af'; c.font = '700 14px "PingFang SC"'; c.fillText('@{t24}', 94, 202)
  c.fillStyle = '#fbfaf7'; c.font = '900 72px "Helvetica Neue"'; c.fillText('118', 94, 292)
  c.fillStyle = '#9ca3af'; c.font = '700 22px "PingFang SC"'; c.fillText('@{t25}', 238, 290)
  // Dense grey broken bar
  for (let b = 0; b < 18; b++) {
    box(94 + b * 18, 344, 13, 36, b % 3 === 0 ? '#525866' : '#3a3f4b', 3)
  }
  c.fillStyle = '#8b92a1'; c.font = '600 13px "PingFang SC"'; c.fillText('142 @{t26}', 94, 408)

  // Right hero card: After
  const p2 = spring((locT - 0.16) * 2.3)
  box(494, 162 + (1 - p2) * 24, 400, 268, '#fbfaf7', 16)
  c.strokeStyle = '#e5432b'; c.lineWidth = 3
  c.beginPath(); c.roundRect(494, 162 + (1 - p2) * 24, 400, 268, 16); c.stroke()
  const oy = (1 - p2) * 24
  c.fillStyle = '#e5432b'; c.font = '800 14px "PingFang SC"'; c.fillText('@{t27}', 524, 202 + oy)
  c.fillStyle = '#1b1b1b'; c.font = '900 84px "Helvetica Neue"'; c.fillText('9', 524, 294 + oy)
  c.fillStyle = '#e5432b'; c.font = '800 24px "PingFang SC"'; c.fillText('@{t25}  ·  @{t28} 13×', 586, 290 + oy)

  // Clean consolidated highlight ribbon
  box(524, 344 + oy, 336, 36, '#ebe5d8', 7)
  box(524, 344 + oy, 336 * phase(4.05, 4.55), 36, '#e5432b', 7)
  c.fillStyle = '#1b1b1b'; c.font = '700 13px "PingFang SC"'; c.fillText('@{t29}', 524, 408 + oy)
  c.textAlign = 'center'
} else {
  // --- ACT 5 (4.98..6.0s, seen at 5.6s): CHANNEL END CARD ---
  bg('#e5432b')
  const sp = spring(locT * 2.4)
  // Expanding dark aperture circle framing the channel emblem
  dot(480, 248, 320 * sp, '#1b1b1b')
  ring(480, 248, 132 + sin(time * 2.5) * 4, 'rgba(251,250,247,0.2)', 1.6)
  ring(480, 248, 92, '#e5432b', 3, time * 0.8, time * 0.8 + pi * 1.35)

  // Channel geometric prism mark
  local(480, 204, 0, () => {
    const sc = 0.7 + 0.3 * sp
    c.scale(sc, sc)
    path('M0 -34L32 24H-32Z', '#fbfaf7')
    dot(0, 6, 9, '#e5432b')
  })
  text('@{t30}', 480, 304 + (1 - sp) * 18, 52, '#fbfaf7', 'PingFang SC', 900)
  text('@{t31}', 480, 352, 18, '#e8cfc8', 'PingFang SC', 600)
}

// Persistent sleek 5-act footer progress tracker
const barY = 486
const actNames = ['01 @{t32}', '02 @{t33}', '03 @{t34}', '04 @{t35}', '05 @{t36}']
const lightBg = actIdx === 1 || actIdx === 2
actNames.forEach((nm, i) => {
  const bx = 66 + i * 168, bw = 154
  const done = i < actIdx, cur = i === actIdx
  const fillP = done ? 1 : cur ? clamp(locT / (i === 4 ? 1.02 : 1.3)) : 0
  box(bx, barY, bw, 4, lightBg ? 'rgba(27,27,27,0.14)' : 'rgba(255,255,255,0.2)', 2)
  box(bx, barY, bw * fillP, 4, actIdx === 4 ? '#fbfaf7' : '#e5432b', 2)
  c.textAlign = 'left'
  c.fillStyle = cur ? (lightBg ? '#1b1b1b' : '#fbfaf7') : (lightBg ? 'rgba(27,27,27,0.42)' : 'rgba(255,255,255,0.45)')
  c.font = (cur ? '800' : '600') + ' 11px "PingFang SC"'
  c.fillText(nm, bx, barY + 22)
})
c.textAlign = 'center'
```

### M24 · Four-part launch

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// 4-Stage Product Launch Film (Context -> Pain -> Solution/Benefit -> Geometric Logo Reveal)
// Spring physics + beat-synced word-by-word kinetic choreography
const spring = v => {
  const k = clamp(v)
  return 1 - Math.exp(-7 * k) * cos(k * pi * 2.5)
}

const stage = time < 1.55 ? 0 : time < 2.95 ? 1 : time < 3.98 ? 2 : 3
const sStarts = [0, 1.55, 2.95, 3.98]
const lt = time - sStarts[stage]

if (stage === 0) {
  // --- STAGE 1 (0.0..1.55s, seen at 0.8s): CONTEXT / WHY NOW ---
  bg('#12141c')
  shade(480, 270, 340, '#291d38')

  // Expanding radial coordinate grid
  const expand = ease(clamp(lt / 0.9))
  for (let r = 1; r <= 4; r++) {
    ring(480, 270, r * 92 * expand, 'rgba(251,250,247,0.065)', 1.2)
  }
  // Floating orbiting storyboard frame thumbnails in depth
  for (let i = 0; i < 8; i++) {
    const ang = i * pi / 4 + time * 0.45
    const rx = 480 + cos(ang) * (270 + (i % 2) * 58) * expand
    const ry = 270 + sin(ang) * (145 + (i % 2) * 32) * expand
    c.save()
    c.globalAlpha = 0.35 + 0.35 * expand
    box(rx - 34, ry - 22, 68, 44, '#1e2436', 6)
    c.strokeStyle = i % 3 === 0 ? '#e5432b' : 'rgba(251,250,247,0.22)'; c.lineWidth = 1.2
    c.beginPath(); c.roundRect(rx - 34, ry - 22, 68, 44, 6); c.stroke()
    box(rx - 22, ry - 8, 28, 5, i % 3 === 0 ? '#e5432b' : '#64748b', 2)
    box(rx - 22, ry + 4, 44, 4, 'rgba(251,250,247,0.22)', 2)
    c.restore()
  }

  // Word-by-word spring-animated headline
  const words1 = [
    { w: '@{t1}', x: 344, y: 214, t: 0.08, col: '#94a3b8', sz: 34 },
    { w: '@{t2}', x: 544, y: 214, t: 0.28, col: '#fbfaf7', sz: 34 },
    { w: '@{t3}', x: 326, y: 312, t: 0.48, col: '#fbfaf7', sz: 64 },
    { w: '@{t4}', x: 562, y: 312, t: 0.68, col: '#e5432b', sz: 68 }
  ]
  words1.forEach(item => {
    const f = clamp((lt - item.t) / 0.45)
    if (f <= 0) return
    const sp = spring(f)
    local(item.x, item.y + (1 - sp) * 42, 0, () => {
      c.globalAlpha = clamp(f * 3)
      c.scale(0.86 + 0.14 * sp, 0.86 + 0.14 * sp)
      text(item.w, 0, 0, item.sz, item.col, 'PingFang SC', 900)
    })
    c.globalAlpha = 1
  })
} else if (stage === 1) {
  // --- STAGE 2 (1.55..2.95s, seen at 2.3s): THE FRICTION / PAIN POINT ---
  bg('#fbfaf7')
  for (let x = 48; x < 960; x += 48) line(x, 0, x, 540, 'rgba(27,27,27,0.038)', 1)

  // Left dramatic radial friction gauge snapping to 68%
  const gaugeP = ease(clamp(lt / 0.72))
  local(272, 276, 0, () => {
    dot(0, 0, 126, '#f2ede3')
    ring(0, 0, 102, 'rgba(27,27,27,0.1)', 18)
    ring(0, 0, 102, '#e5432b', 18, -pi / 2, -pi / 2 + pi * 2 * 0.68 * gaugeP)
    text(Math.round(68 * gaugeP) + '%', 0, 14, 58, '#1b1b1b', 'Helvetica Neue', 900)
    text('@{t5}', 0, 52, 15, '#e5432b', 'PingFang SC', 800)
  })

  // Right spring-staggered kinetic pain copy + trembling misaligned blocks
  const spA = spring(clamp(lt / 0.48))
  const spB = spring(clamp((lt - 0.24) / 0.48))
  c.textAlign = 'left'
  c.fillStyle = '#1b1b1b'; c.font = '900 54px "PingFang SC"'
  c.fillText('@{t6}', 462, 194 + (1 - spA) * 32)
  c.fillStyle = '#5c564d'; c.font = '600 20px "PingFang SC"'
  c.fillText('@{t7}', 462, 240 + (1 - spB) * 24)

  // Misaligned colliding track fragments
  const fragLabels = ['@{t8}', '@{t9}', '@{t10}', '@{t11} v9_@{t12}']
  fragLabels.forEach((lb, i) => {
    const jitter = sin(time * 9 + i * 2.1) * 5
    const fx = 462 + (i % 2) * 194 + jitter
    const fy = 282 + Math.floor(i / 2) * 62 + (1 - spB) * 26
    box(fx, fy, 174, 46, i === 3 ? '#e5432b' : '#1b1b1b', 9)
    text(lb, fx + 87, fy + 29, 15, '#fbfaf7', 'PingFang SC', 700)
  })
  c.textAlign = 'center'
} else if (stage === 2) {
  // --- STAGE 3 (2.95..4.12s, seen at 3.8s): SOLUTION & PAYOFF ---
  bg('#141720')
  // Sweeping vermilion accent glow
  shade(480, 260, 320, '#e5432b')

  const snap = spring(clamp(lt / 0.58))
  // Four formerly scattered blocks magnetically snapping into one unified timeline ribbon!
  const unified = [
    { lb: '@{t13}', col: '#38bdf8' },
    { lb: '@{t14}', col: '#fbfaf7' },
    { lb: '@{t15}', col: '#f5b942' },
    { lb: '@{t16}', col: '#e5432b' }
  ]
  box(84, 246, 792, 92, 'rgba(255,255,255,0.06)', 16)
  c.strokeStyle = 'rgba(251,250,247,0.18)'; c.lineWidth = 1.5
  c.beginPath(); c.roundRect(84, 246, 792, 92, 16); c.stroke()

  unified.forEach((seg, i) => {
    const targetX = 100 + i * 192
    const startX = targetX + (i - 1.5) * 95
    const startY = 262 + (i % 2 ? -68 : 68)
    const cx = startX + (targetX - startX) * snap
    const cy = startY + (262 - startY) * snap
    box(cx, cy, 180, 60, seg.col, 10)
    text(seg.lb, cx + 90, cy + 37, 19, i === 1 || i === 2 ? '#1b1b1b' : '#fbfaf7', 'PingFang SC', 900)
  })

  // Top & bottom payoff headlines
  const spTop = spring(clamp((lt - 0.1) / 0.45))
  const spBot = spring(clamp((lt - 0.34) / 0.48))
  text('@{t17}', 480, 146 + (1 - spTop) * 28, 46, '#fbfaf7', 'PingFang SC', 900)

  // Three concise payoff metrics
  const metrics = [
    { v: '3.2×', k: '@{t18}' },
    { v: '0 @{t19}', k: '@{t20}' },
    { v: '1 @{t21}', k: '@{t22}' }
  ]
  metrics.forEach((m, i) => {
    const mx = 220 + i * 260
    c.save(); c.globalAlpha = clamp(spBot)
    text(m.v, mx, 412 + (1 - spBot) * 22, 34, i === 0 ? '#e5432b' : '#fbfaf7', 'Helvetica Neue', 900)
    text(m.k, mx, 444 + (1 - spBot) * 22, 14, '#9aa4b8', 'PingFang SC', 600)
    c.restore()
  })
} else {
  // --- STAGE 4 (4.12..6.0s, HERO AT 4.6s & SETTLE AT 5.6s): RADIAL SUNBURST LOGO REVEAL ---
  bg('#0d1018')
  const fin = spring(clamp(lt / 0.68))
  const tagIn = phase(4.78, 5.42)

  // Warm vermilion core backlight
  shade(480, 224, 240, '#e5432b')

  // Radial sunburst aperture rays (honoring upstream radial emblem aesthetic)
  const rayCount = 28
  for (let i = 0; i < rayCount; i++) {
    const ang = i * pi * 2 / rayCount + time * 0.14
    const innerR = 72 + (1 - fin) * 44
    const rayLen = (i % 2 === 0 ? 54 : 32) * fin
    local(480, 224, ang, () => {
      box(innerR, -2, rayLen, 4, i % 4 === 0 ? '#e5432b' : 'rgba(246,204,116,0.72)', 2)
    })
  }

  // Sculptural geometric KINETA aperture mark assembling with spring bounce
  local(480, 224, 0, () => {
    const sc = 0.68 + 0.32 * fin
    c.scale(sc, sc)
    dot(0, 0, 64, '#141926')
    ring(0, 0, 58, '#fbfaf7', 7, 0.35, pi * 2 - 0.35)
    // Geometric K-prism blades
    path('M-20 -26H-8V26H-20Z', '#fbfaf7')
    path('M-6 0L20 -26H34L8 0L34 26H20Z', '#e5432b')
    dot(-14, 0, 4.5, '#f6cc74')
  })

  // Specular glint sweeping across logo during 4.9..5.7s
  const glint = phase(4.85, 5.65)
  if (glint > 0.02 && glint < 0.98) {
    const gx = 360 + glint * 240
    c.save()
    c.globalAlpha = sin(glint * pi) * 0.5
    line(gx - 24, 154, gx + 24, 294, '#ffffff', 10)
    c.restore()
  }

  // Wordmark springing letter-by-letter (fully locked by t = 4.6s!)
  const brand = 'KINETA'
  Array.from(brand).forEach((ch, i) => {
    const bf = spring(clamp((lt - 0.08 - i * 0.036) / 0.34))
    c.save()
    c.globalAlpha = clamp((lt - 0.06 - i * 0.036) * 5)
    text(ch, 342 + i * 55, 376 + (1 - bf) * 24, 52, '#fbfaf7', 'Helvetica Neue', 900)
    c.restore()
  })

  // Closing one-sentence promise fading in cleanly
  c.save()
  c.globalAlpha = tagIn
  text('@{t23}', 480, 430 + (1 - tagIn) * 14, 20, '#cbd5e1', 'PingFang SC', 600)
  box(424, 456, 112 * tagIn, 3, '#e5432b', 2)
  c.restore()
}

// Top sleek 4-beat chapter rail (visible in stages 0-2, fading away for pure logo finale)
const railAlpha = 1 - phase(3.98, 4.32)
if (railAlpha > 0.02) {
  c.save()
  c.globalAlpha = railAlpha
  const light = stage === 1
  for (let i = 0; i < 4; i++) {
    const rx = 140 + i * 176, rw = 160
    const p = i < stage ? 1 : i === stage ? clamp(lt / 1.35) : 0
    box(rx, 36, rw, 4, light ? 'rgba(27,27,27,0.14)' : 'rgba(255,255,255,0.18)', 2)
    box(rx, 36, rw * p, 4, '#e5432b', 2)
  }
  c.restore()
}
```

### M25 · Lyrics on the beat

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Beat-synced kinetic music-video lyric drop: @{t1} -> @{t2} -> @{t3} (120 BPM)
// Pure artistic lyric cinema (zero meta-labels!)
const scenesData = [
  { pre: '@{t4}', w: '@{t1}', post: '@{t5}', bgCol: '#121528', inkCol: '#fbfaf7', accCol: '#e5432b', hiCol: '#f6c453' },
  { pre: '@{t6}', w: '@{t2}', post: '@{t7}', bgCol: '#e5432b', inkCol: '#fbfaf7', accCol: '#1b1b1b', hiCol: '#ffe28a' },
  { pre: '@{t8}', w: '@{t3}', post: '@{t9}', bgCol: '#fbfaf7', inkCol: '#1b1b1b', accCol: '#e5432b', hiCol: '#f2a93b' }
]

// Stage transitions locked to strong downbeats (0.0s, 2.0s, 3.85s)
const idx = time < 2.0 ? 0 : time < 3.85 ? 1 : 2
const tStart = idx === 0 ? 0 : idx === 1 ? 2.0 : 3.85
const lt = time - tStart
const cur = scenesData[idx]

// 120 BPM kick pulse (every 0.5s)
const beat = (time * 2) % 1
const kick = Math.pow(1 - beat, 3.2)
const cutFlash = Math.pow(clamp(1 - lt * 5), 2)

bg(cur.bgCol)

// Subtle atmospheric radial gradient behind center stage
shade(480, 266, 300 + kick * 36, idx === 0 ? '#272452' : idx === 1 ? '#ff6f47' : '#f5d9a6')

// Stage-specific kinetic geometric background choreography
if (idx === 0) {
  // Beat 1: Wind-streak diagonal slashes & indigo acoustic pulse rings
  for (let i = 0; i < 14; i++) {
    const wx = ((time * 340 + i * 130) % 1200) - 120
    const wy = 50 + (i * 37) % 440
    line(wx, wy, wx + 86 + kick * 45, wy - 24, i % 3 === 0 ? 'rgba(229,67,43,0.34)' : 'rgba(251,250,247,0.12)', i % 3 === 0 ? 3 : 1.5)
  }
} else if (idx === 1) {
  // Beat 2: Expanding cloud-parting diagonal ribbons & bold ink rings
  const part = ease(clamp(lt / 0.85))
  path('M0 0H' + (380 - part * 210) + 'L' + (250 - part * 190) + ' 540H0Z', 'rgba(27,27,27,0.16)')
  path('M960 0H' + (580 + part * 210) + 'L' + (710 + part * 190) + ' 540H960Z', 'rgba(27,27,27,0.16)')
  ring(480, 266, 178 + kick * 24, 'rgba(27,27,27,0.22)', 10)
} else {
  // Beat 3: Dawn horizon sunburst rays blooming across warm ivory
  const bloom = ease(clamp(lt / 0.7))
  for (let i = 0; i < 24; i++) {
    const ang = i * pi * 2 / 24 + time * 0.12
    local(480, 266, ang, () => {
      path('M138 -5L' + (290 + kick * 40) + ' -14V14L138 5Z', i % 2 === 0 ? 'rgba(229,67,43,0.08)' : 'rgba(242,169,59,0.11)')
    })
  }
  // Rising golden dawn horizon arc at bottom
  c.save(); c.globalAlpha = 0.18 * bloom
  dot(480, 620 - bloom * 40, 280, '#f2a93b')
  c.restore()
}

// Radial beat-synced percussion burst ring (faithful to 06.jpg radial lyric ticks!)
const tickCount = 40
for (let i = 0; i < tickCount; i++) {
  const ang = i * pi * 2 / tickCount + (idx === 1 ? -time * 0.25 : time * 0.22)
  const amp = 14 + 42 * kick * (0.4 + 0.6 * Math.abs(sin(i * 1.9 + idx * 2)))
  const baseR = 162 + kick * 10
  local(480 + cos(ang) * baseR, 266 + sin(ang) * baseR, ang, () => {
    box(0, -2.2, amp, 4.4, i % 4 === 0 ? cur.accCol : cur.inkCol + '55', 2.2)
  })
}
ring(480, 266, 146 + kick * 8, cur.accCol + '66', 2)

// Subtle top lead-in vocal phrase gliding cleanly above
const preIn = ease(clamp(lt / 0.35))
c.save()
c.globalAlpha = preIn * 0.78
text(cur.pre, 480, 96 + (1 - preIn) * 14, 22, cur.inkCol, 'PingFang SC', 700)
box(444, 114, 72 * preIn, 2.5, cur.accCol, 1.5)
c.restore()

// Two monumental kinetic characters popping in on consecutive vocal beats
for (let i = 0; i < 2; i++) {
  const charDelay = i === 0 ? 0.04 : (idx === 2 ? 0.36 : 0.52)
  const ct = clamp((lt - charDelay) / 0.36)
  if (ct <= 0) continue
  const sp = 1 - Math.exp(-7.5 * ct) * cos(ct * pi * 2.3)
  const beatBump = 1 + kick * 0.055
  const cx = 382 + i * 196
  const cy = 316 + (1 - sp) * 64
  const tilt = (1 - sp) * (i === 0 ? -0.14 : 0.14)

  local(cx, cy, tilt, () => {
    c.globalAlpha = clamp(ct * 3.5)
    c.scale((0.72 + 0.28 * sp) * beatBump, (0.72 + 0.28 * sp) * beatBump)
    // Offset dimensional shadow
    text(cur.w[i], 8, 8, 162, idx === 2 ? 'rgba(27,27,27,0.1)' : 'rgba(0,0,0,0.28)', 'PingFang SC', 900)
    // Character body
    const charCol = idx === 2 && i === 1 ? '#e5432b' : cur.inkCol
    text(cur.w[i], 0, 0, 162, charCol, 'PingFang SC', 900)
  })
  c.globalAlpha = 1

  // Expanding shockwave ring the instant each character lands
  const landAge = lt - charDelay
  if (landAge > 0 && landAge < 0.55) {
    const p = landAge / 0.55
    c.save(); c.globalAlpha = (1 - p) * 0.65
    ring(cx, 266, 36 + p * 124, i === 1 ? cur.hiCol : cur.accCol, 3 * (1 - p))
    c.restore()
  }
}

// Secondary poetic refrain fading in cleanly below after both characters land
const postIn = ease(clamp((lt - (idx === 2 ? 0.85 : 0.88)) / 0.55))
if (postIn > 0.02) {
  c.save()
  c.globalAlpha = postIn * 0.94
  if (idx === 2) {
    const pillW = 310 * postIn
    box(480 - pillW / 2, 414, pillW, 42, '#1b1b1b', 21)
    text(cur.post, 480, 441 + (1 - postIn) * 8, 20, '#fbfaf7', 'PingFang SC', 700)
  } else {
    text(cur.post, 480, 442 + (1 - postIn) * 14, 18, cur.inkCol, 'PingFang SC', 600)
  }
  c.restore()
}

// Minimalist rhythmic pulse dots along lower horizon (pure visual cadence)
for (let d = 0; d < 24; d++) {
  const dx = 180 + d * 26
  const activeDot = d / 24 <= u
  const dh = 4 + (activeDot ? 14 * kick * (0.4 + 0.6 * Math.abs(sin(d * 0.7 + time * 6))) : 0)
  box(dx, 492 - dh / 2, 4, dh, activeDot ? cur.accCol : cur.inkCol + '33', 2)
}

// Brief white-gold flash on stage cut
if (cutFlash > 0.03) {
  c.save(); c.globalAlpha = cutFlash * 0.28
  bg('#ffffff')
  c.restore()
}
```

### M26 · Rhythm slices

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Audio-transient vertical strip slicer morphing across 3 graphic poster compositions
// Pure avant-garde kinetic poster art (zero meta HUD jargon)
const stripCount = 18
const sx0 = 76, sw = 45, sy0 = 76, sh = 332

// Three musical chapters: 0..2.0s (Poster A), 2.0..3.9s (Poster B), 3.9..6.0s (Poster C)
const chap = time < 2.0 ? 0 : time < 3.9 ? 1 : 2
const cStart = chap === 0 ? 0 : chap === 1 ? 2.0 : 3.9
const cTime = time - cStart

// Transient beat every 0.95s inside each chapter + crisp double-time echo at 5.25s
const beatPeriod = 0.95
const bIdx = Math.floor(time / beatPeriod)
const bLoc = (time % beatPeriod) / beatPeriod
const kick = Math.pow(1 - clamp(bLoc * 2.2), 2.4)
const lateRipple = time > 5.15 ? sin((time - 5.15) * pi * 2.4) * Math.exp(-(time - 5.15) * 2.2) : 0

bg('#0e111b')
// Subtle dark architectural stage frame lines
for (let x = 76; x <= 886; x += 90) line(x, 34, x, 434, 'rgba(255,255,255,0.035)', 1)
line(76, 48, 886, 48, 'rgba(255,255,255,0.14)', 1)
line(76, 434, 886, 434, 'rgba(255,255,255,0.14)', 1)

// Draw helper for each of the 3 full-bleed poster compositions inside clipped strips
function drawPoster(id, oy) {
  if (id === 0) {
    // Poster A: Midnight Obsidian + Vermilion & Ivory Bauhaus Diagonals
    box(sx0, sy0 + oy, stripCount * sw, sh, '#181e30')
    path('M76 ' + (304 + oy) + 'L886 ' + (108 + oy) + 'V' + (226 + oy) + 'L76 ' + (422 + oy) + 'Z', '#e5432b')
    path('M76 ' + (358 + oy) + 'L886 ' + (238 + oy) + 'V' + (286 + oy) + 'L76 ' + (406 + oy) + 'Z', '#fbfaf7')
    dot(480, 242 + oy, 94, '#101421')
    ring(480, 242 + oy, 80, '#f5c249', 5)
    text('01', 480, 266 + oy, 74, '#fbfaf7', 'Helvetica Neue', 900)
  } else if (id === 1) {
    // Poster B: Warm Alabaster + Concentric Obsidian Rings + Amber Beam
    box(sx0, sy0 + oy, stripCount * sw, sh, '#fbfaf7')
    path('M76 ' + (164 + oy) + 'L886 ' + (292 + oy) + 'V' + (356 + oy) + 'L76 ' + (228 + oy) + 'Z', '#f2b63d')
    for (let r = 1; r <= 4; r++) {
      ring(480, 242 + oy, r * 36, r === 3 ? '#e5432b' : '#1b1b1b', r === 3 ? 10 : 5)
    }
    dot(480, 242 + oy, 26, '#e5432b')
    text('@{t1}', 480, 262 + oy, 58, '#1b1b1b', 'PingFang SC', 900)
  } else {
    // Poster C: Hero Climax — Crimson-Gold Geometric Sunburst + @{t2}
    box(sx0, sy0 + oy, stripCount * sw, sh, '#161422')
    shade(480, 242 + oy, 210, '#e5432b')
    for (let k = 0; k < 16; k++) {
      const a = k * pi / 8 + 0.1
      local(480, 242 + oy, a, () => {
        path('M68 -8L240 -22V22L68 8Z', k % 2 === 0 ? 'rgba(229,67,43,0.45)' : 'rgba(245,194,73,0.22)')
      })
    }
    dot(480, 242 + oy, 98, '#12141e')
    ring(480, 242 + oy, 98, '#e5432b', 6)
    ring(480, 242 + oy, 82, '#fbfaf7', 2)
    text('@{t2}', 480, 262 + oy, 64, '#fbfaf7', 'PingFang SC', 900)
  }
}

// Render all 18 vertical strips with travelling wave shear & chapter cascade flip
for (let i = 0; i < stripCount; i++) {
  const normI = i / (stripCount - 1)
  const centerDist = Math.abs(normI - 0.5) * 2

  // Travelling wave offset triggered on each transient
  const waveDelay = clamp((bLoc - i * 0.022) * 1.55)
  const waveSnap = 1 - ease(waveDelay)
  const waveSign = sin(i * 0.68 + bIdx * 1.75)
  let offsetY = waveSnap * 76 * waveSign

  // Add secondary micro-shimmer wave in late third act (5.05..6.0s)
  if (chap === 2 && time > 5.05) {
    const lr = sin((time - 5.05) * pi * 2.1) * Math.exp(-(time - 5.05) * 1.4)
    offsetY += lr * 58 * sin(i * 0.65 + time * 4.5)
  }

  // Cascade horizontal strip flip at chapter change (0..0.55s of chapters 1 and 2)
  const flipP = chap === 0 ? 1 : clamp((cTime - centerDist * 0.22) / 0.36)
  const flipScaleX = chap === 0 ? 1 : Math.abs(cos(pi * (1 - ease(flipP))))
  const showId = chap === 0 ? 0 : (ease(flipP) < 0.5 ? chap - 1 : chap)

  const x = sx0 + i * sw
  const cx = x + sw / 2

  // Subtle vermilion ghost trail behind fast-moving strips
  if (Math.abs(offsetY) > 10) {
    c.save()
    c.globalAlpha = clamp(Math.abs(offsetY) / 90) * 0.28
    box(x + 3, sy0 + offsetY * 1.38, sw - 6, sh, '#e5432b', 5)
    c.restore()
  }

  c.save()
  c.translate(cx, sy0 + sh / 2 + offsetY)
  c.scale(Math.max(0.06, flipScaleX), 1)
  c.translate(-cx, -(sy0 + sh / 2 + offsetY))

  c.beginPath()
  c.roundRect(x + 2.5, sy0 + offsetY, sw - 5, sh, 5)
  c.clip()

  drawPoster(showId, offsetY)

  // Tactile specular slice rim
  c.strokeStyle = showId === 1 ? 'rgba(27,27,27,0.14)' : 'rgba(255,255,255,0.16)'
  c.lineWidth = 1.2
  c.strokeRect(x + 2.5, sy0 + offsetY, sw - 5, sh)
  c.restore()

  // Precision alignment needle ticks above and below each strip
  const aligned = Math.abs(offsetY) < 6 && flipP > 0.9
  dot(cx, sy0 + offsetY - 9, 2.4, aligned ? '#34d399' : '#e5432b')
  box(cx - 1, 418, 2, 10 + Math.abs(offsetY) * 0.14, aligned ? 'rgba(251,250,247,0.28)' : '#e5432b', 1)
}

// Sculptural bottom acoustic transient bar (minimal, zero text clutter)
box(76, 452, 810, 56, '#141928', 10)
line(92, 480, 870, 480, 'rgba(255,255,255,0.1)', 1)
for (let k = 0; k < 64; k++) {
  const bx = 98 + k * 12
  const isMajor = k % 8 === 0
  const amp = isMajor ? 8 + 18 * (0.35 + 0.65 * kick) : 3 + 9 * Math.abs(sin(k * 0.85 + time * 7.5))
  const passed = k / 64 <= u
  box(bx, 480 - amp, 4.5, amp * 2, isMajor ? '#e5432b' : passed ? '#fbfaf7cc' : '#4a5568', 2.2)
}
// Travelling playhead line
const pHead = 98 + 762 * u
line(pHead, 456, pHead, 504, '#f5c249', 2)
dot(pHead, 456, 3.5, '#f5c249')
```

### M27 · Dialogue-free sound story

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Wordless poetic short film: sound tells half the story (ZERO text anywhere on canvas!)
// Beat 1: Dim twilight room + 3 acoustic knocks rippling across door & teacup
// Beat 2: Brass handle turns, oak door opens inward spilling warm golden light onto floor
// Beat 3: Camera pushes gently into sunlit blooming courtyard as a songbird glides past leaving acoustic chimes

const open = phase(1.65, 3.85)
const camPush = phase(3.3, 5.95)
const camScale = 1 + camPush * 0.16
const camY = -camPush * 22

c.save()
c.translate(480, 270)
c.scale(camScale, camScale)
c.translate(-480, -270 - camY)

// Twilight interior wall with subtle warm ambient bounce as door opens
const wallTop = '#1f182d', wallBot = '#141020'
bg(grad(wallTop, wallBot))

// Subtle architectural wainscoting & shadow panels
for (let i = 0; i < 4; i++) {
  const px = i < 2 ? 42 + i * 116 : 694 + (i - 2) * 116
  box(px, 52, 92, 260, 'rgba(255,255,255,0.024)', 5)
  frameBox(px + 8, 60, 76, 244, 'rgba(255,255,255,0.03)', 1)
}
box(0, 336, 960, 12, '#2a2038')
box(0, 428, 960, 112, '#110d19')
// Subtle floorboard perspective seams
for (let i = -3; i <= 3; i++) {
  line(480 + i * 110, 428, 480 + i * 210, 540, 'rgba(255,255,255,0.035)', 1.2)
}

// Soft golden ambient bounce warming room walls as door opens
if (open > 0.02) {
  c.save(); c.globalAlpha = open * 0.24
  shade(480, 260, 460, '#ffcf82')
  c.restore()
}

// Left tall rain-streaked twilight window giving cold quiet atmosphere in Beat 1
box(66, 72, 134, 210, '#131628', 6)
c.save()
c.beginPath(); c.roundRect(72, 78, 122, 198, 4); c.clip()
box(72, 78, 122, 198, grad('#1f2944', '#2e385c', 280))
for (let r = 0; r < 14; r++) {
  const rx = 80 + rand(r * 11 + 3) * 106
  const ry = ((time * (65 + r * 4) + rand(r * 7) * 200) % 210) + 72
  line(rx, ry, rx - 3, ry + 14, 'rgba(190,214,255,0.28)', 1.2)
}
c.restore()
line(133, 78, 133, 276, '#261e34', 4)
line(72, 176, 194, 176, '#261e34', 4)

// Small wooden stool & ceramic teacup on right foreground (ripples on knocks!)
box(756, 366, 96, 12, '#2b1e28', 4)
line(772, 378, 766, 446, '#241822', 6)
line(836, 378, 842, 446, '#241822', 6)
// Ceramic cup
box(784, 336, 40, 30, '#e8dfd4', [3, 3, 12, 12])
ring(826, 350, 7, '#e8dfd4', 3.5, -pi / 2, pi / 2)
// Subtle knock vibration tremor on cup surface
const knockHit = [0.35, 0.85, 1.32].some(kt => time > kt && time < kt + 0.24) ? 1 : 0
if (knockHit) {
  ring(804, 336, 14 + sin(time * 40) * 4, 'rgba(255,235,190,0.45)', 1.5)
}
// Delicate steam wisps from teacup
for (let s = 0; s < 2; s++) {
  c.beginPath()
  for (let k = 0; k <= 14; k++) {
    const sy = 332 - k * 3.5, sx = 798 + s * 12 + sin(time * 2.2 + k * 0.4 + s) * 5
    k ? c.lineTo(sx, sy) : c.moveTo(sx, sy)
  }
  c.strokeStyle = 'rgba(255,244,220,0.22)'; c.lineWidth = 1.6; c.stroke()
}

// --- CENTER HERO DOORWAY ---
const dx = 316, dy = 56, dw = 328, dh = 372

// Dramatic wedge of golden sunlight spilling across the dark floorboards
if (open > 0.01) {
  c.save()
  const floorG = c.createLinearGradient(480, 428, 480, 540)
  floorG.addColorStop(0, 'rgba(255,224,148,' + (0.72 * open) + ')')
  floorG.addColorStop(0.65, 'rgba(255,194,112,' + (0.34 * open) + ')')
  floorG.addColorStop(1, 'rgba(255,180,96,0)')
  c.fillStyle = floorG
  c.beginPath()
  c.moveTo(dx + dw * (1 - open * 0.92), 428)
  c.lineTo(dx + dw, 428)
  c.lineTo(dx + dw + 210 * open, 540)
  c.lineTo(dx + dw * (1 - open * 0.92) - 240 * open, 540)
  c.closePath(); c.fill()
  c.restore()
}

// Heavy wooden door casing & architrave
box(dx - 20, dy - 18, dw + 40, dh + 18, '#3b2630', 6)
frameBox(dx - 14, dy - 12, dw + 28, dh + 12, 'rgba(255,220,170,0.1)', 1.5)

// Sunlit morning courtyard revealed through opening doorway
c.save()
c.beginPath(); c.rect(dx, dy, dw, dh); c.clip()

const skyG = c.createLinearGradient(dx, dy, dx, dy + dh)
skyG.addColorStop(0, '#fff4cf')
skyG.addColorStop(0.45, '#fcdb9c')
skyG.addColorStop(1, '#ed9d6b')
box(dx, dy, dw, dh, skyG)
shade(506, 178, 176, '#fffbe8')

// Soft distant courtyard hills & garden wall
hills(342, 22, 1.4, '#d98c68')
hills(386, 16, 2.8, '#8a5248')

// Graceful silhouetted plum/camellia branches reaching across doorway
path('M308 358Q406 296 492 224Q546 180 634 152', '#512e2c', 8)
path('M444 260Q460 194 428 140', '#512e2c', 4.5)
path('M512 208Q564 222 606 266', '#512e2c', 4)

// Blooming sunlit blossoms unfolding as the door opens
if (open > 0.05) {
  const bl = ease(clamp((open - 0.05) / 0.75))
  flower(428, 140, 30 * bl, 7, '#e5432b', '#ffe694', time * 0.22)
  flower(498, 214, 24 * bl, 7, '#f8a5b2', '#ffe694', -time * 0.18)
  flower(582, 172, 34 * bl, 7, '#fbfaf7', '#f4b072', time * 0.16)
  flower(602, 260, 22 * bl, 7, '#f4c14e', '#fbfaf7', time * 0.25)
  flower(392, 286, 18 * bl, 6, '#e5432b', '#ffe694', -time * 0.2)
}

// Songbird gliding across doorway during Beat 3 (4.0..5.9s) releasing visual chime rings!
const birdP = clamp((time - 4.0) / 1.85)
if (birdP > 0 && birdP < 1) {
  const bx = dx - 24 + birdP * (dw + 68)
  const by = 228 - sin(birdP * pi) * 92 + sin(time * 8) * 4
  bird(bx, by, 0.85, '#3b2428')
  // Visualized musical chime notes / acoustic ripples trailing the bird
  for (const ct of [4.35, 4.78, 5.2]) {
    const dt = time - ct
    if (dt > 0 && dt < 0.75) {
      const p = dt / 0.75
      const rbx = dx - 24 + ((ct - 4.0) / 1.85) * (dw + 68)
      const rby = 228 - sin(((ct - 4.0) / 1.85) * pi) * 92
      c.save(); c.globalAlpha = (1 - p) * 0.85
      ring(rbx, rby, 8 + p * 54, '#fff9e6', 2.2)
      ring(rbx, rby, 4 + p * 32, '#e5432b', 1.5)
      c.restore()
    }
  }
}

// Floating golden pollen & drifting petals in sunbeam
for (let i = 0; i < 20; i++) {
  const mx = dx + 18 + ((rand(i + 5) * 290 + time * 14) % 300)
  const my = dy + 24 + ((rand(i + 23) * 320 + time * 10) % 330)
  dot(mx, my, 1.8 + rand(i) * 2.2, i % 4 === 0 ? 'rgba(248,165,178,' + (0.75 * open) + ')' : 'rgba(255,250,224,' + (0.65 * open) + ')')
}
c.restore()

// Hinged oak door panel swinging inward with perspective thickness
const panelW = Math.max(14, dw * (1 - open * 0.88))
box(dx, dy, panelW, dh, '#794737', 2)
// Warm sunlit bevel edge on opening side
if (open > 0.04) {
  box(dx + panelW - 5, dy, 5, dh, '#d99e6c', 1)
}
// Recessed door panels
if (panelW > 46) {
  const inset = Math.min(20, panelW * 0.14)
  frameBox(dx + inset, dy + 24, panelW - inset * 2, dh * 0.4, 'rgba(42,22,18,0.42)', 2.2)
  frameBox(dx + inset, dy + dh * 0.52, panelW - inset * 2, dh * 0.38, 'rgba(42,22,18,0.42)', 2.2)
}

// Brass lever handle turning cleanly right before door opens (1.35..1.72s)
const turn = phase(1.35, 1.68) * (1 - phase(1.9, 2.25))
const kx = dx + panelW - 22 * Math.max(0.28, 1 - open * 0.72), ky = dy + dh * 0.54
dot(kx, ky, 9.5, '#e8b852')
local(kx, ky, turn * 0.55, () => {
  box(-22 * Math.max(0.3, 1 - open * 0.7), -3, 22 * Math.max(0.3, 1 - open * 0.7), 6, '#f6d27a', 3)
})

// Visualized acoustic knock ripples (t = 0.35s, 0.85s, 1.32s)
for (const kt of [0.35, 0.85, 1.32]) {
  const dt = time - kt
  if (dt > 0 && dt < 0.85) {
    const p = dt / 0.85
    c.save()
    c.globalAlpha = (1 - p) * 0.94
    ring(518, 224, 12 + p * 182, '#fff0bc', 3.4 * (1 - p * 0.45))
    ring(518, 224, 6 + p * 118, '#e5432b', 2.2 * (1 - p * 0.45))
    c.restore()
  }
}

c.restore()

// Delicate ambient soundscape ribbon along bottom edge (pure visual rhythm, zero text)
for (let i = 0; i < 42; i++) {
  const wx = 234 + i * 12
  const kAmp = (time < 2.2 && (time % 0.62) < 0.2) ? 1.85 : 1
  const h = (3 + 11 * Math.abs(sin(i * 0.42 + time * 3.1)) * kAmp) * (1 - 0.35 * open) + 7 * open * Math.abs(sin(i * 0.24 + time * 1.6))
  box(wx, 502 - h / 2, 3.5, h, open > 0.45 ? 'rgba(255,226,154,0.68)' : 'rgba(255,240,188,0.34)', 2)
}
```

### M28 · Symmetrical warm interiors

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Symmetrical warm pastel Wes Anderson train dining car diorama
// Seasons flow smoothly outside the centered arched window; coffee steams on the linen table
const camScale = 1 + phase(0.4, 6.0) * 0.065
const camY = -phase(0.4, 6.0) * 6

c.save()
c.translate(480, 270)
c.scale(camScale, camScale)
c.translate(-480, -270 - camY)

// Warm blush-apricot upper cabin wall
bg('#efc5b2')
many(460, (j, rx, ry) => {
  box(rx * 960, ry * 540, 1.6, 1.2, j % 2 ? 'rgba(130,62,48,0.035)' : 'rgba(255,250,242,0.28)')
})

// Symmetrical crown molding, wainscot paneling & decorative dado rail
box(0, 0, 960, 32, '#c87e68')
box(0, 32, 960, 10, '#8d3c30')
box(0, 318, 960, 14, '#8d3c30')
box(0, 332, 960, 208, '#b55646')
// Subtle recessed wainscoting rectangles
for (const wx0 of [36, 152, 728, 844]) {
  frameBox(wx0, 348, 80, 96, 'rgba(72,26,20,0.3)', 1.5)
}

// Twin symmetrical wall frames & brass-and-opal glass sconces
const lampGlow = 0.65 + 0.35 * phase(4.2, 5.8)
for (const side of [-1, 1]) {
  const px = 480 + side * 378
  box(px - 44, 66, 88, 226, '#e3ad96', 8)
  frameBox(px - 36, 74, 72, 210, 'rgba(141,60,48,0.32)', 1.5)
  // Brass sconce arm & fluted opal shade
  box(px - 6, 114, 12, 24, '#c78c4d', 3)
  line(px, 136, px, 174, '#8d3c30', 4)
  path('M' + (px - 28) + ' 178L' + (px - 16) + ' 136H' + (px + 16) + 'L' + (px + 28) + ' 178Z', '#fff4d6')
  c.save(); c.globalAlpha = lampGlow
  shade(px, 176, 62, '#ffe094')
  c.restore()
}

// --- CENTERED PANORAMIC ARCHED TRAIN WINDOW ---
const wx = 198, wy = 62, ww = 564, wh = 236
box(wx - 16, wy - 16, ww + 32, wh + 32, '#8d3c30', 26)
box(wx - 7, wy - 7, ww + 14, wh + 14, '#d99e62', 19)

// Smooth 4-season RGB interpolation helper
const mixC = (a, b, f) => {
  const k = clamp(f)
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}
const toRgb = col => 'rgb(' + Math.round(col[0]) + ',' + Math.round(col[1]) + ',' + Math.round(col[2]) + ')'

// Season progress across 0..6s: Spring(0..1.7) -> Summer(1.7..3.4) -> Autumn(3.4..4.8) -> Dusk(4.8..6.0)
const s1 = phase(1.3, 2.2), s2 = phase(3.0, 3.9), s3 = phase(4.7, 5.8)
const skyTop = toRgb(mixC(mixC(mixC([247, 181, 166], [152, 207, 214], s1), [227, 144, 110], s2), [78, 66, 108], s3))
const skyBot = toRgb(mixC(mixC(mixC([253, 230, 198], [238, 240, 210], s1), [250, 211, 150], s2), [217, 143, 124], s3))
const hillFar = toRgb(mixC(mixC(mixC([207, 129, 140], [116, 163, 138], s1), [199, 116, 82], s2), [92, 75, 105], s3))
const hillNear = toRgb(mixC(mixC(mixC([145, 88, 106], [74, 115, 94], s1), [139, 70, 54], s2), [59, 46, 71], s3))

c.save()
c.beginPath(); c.roundRect(wx, wy, ww, wh, 14); c.clip()

box(wx, wy, ww, wh, grad(skyTop, skyBot, wy + wh))

// Sun arc descending into golden hour & crescent moon emerging at twilight
const sunX = 330 + u * 290
const sunY = 148 - sin(u * pi) * 44 + s3 * 64
dot(sunX, sunY, 34, s3 > 0.5 ? '#ffba7a' : '#fff4cf')
shade(sunX, sunY, 84, s2 > 0.4 ? '#ffbe78' : '#fff5d4')

// Soft drifting pastel cumulus clouds
for (let i = 0; i < 5; i++) {
  const cx = wx + ((i * 145 + time * 22) % 660) - 70
  const cy = 94 + (i % 3) * 24
  box(cx, cy, 86, 20, s3 > 0.5 ? 'rgba(244,180,164,0.48)' : 'rgba(255,250,240,0.68)', 10)
  dot(cx + 28, cy + 4, 15, s3 > 0.5 ? 'rgba(244,180,164,0.48)' : 'rgba(255,250,240,0.68)')
  dot(cx + 54, cy + 2, 18, s3 > 0.5 ? 'rgba(244,180,164,0.48)' : 'rgba(255,250,240,0.68)')
}

// Multi-plane parallax rolling countryside hills
hills(226, 28, u * 2.2, hillFar)
hills(258, 22, u * 4.4 + 1.1, hillNear)

// Passing miniature cypress/blossom trees along near ridge
for (let t0 = 0; t0 < 8; t0++) {
  const tx = wx + 580 - ((time * 88 + t0 * 92) % 680)
  const ty = 264 + sin(tx * 0.015) * 8
  path('M' + tx + ' ' + (ty - 28) + 'Q' + (tx + 9) + ' ' + ty + ' ' + (tx + 5) + ' ' + (ty + 18) + 'H' + (tx - 5) + 'Q' + (tx - 9) + ' ' + ty + ' ' + tx + ' ' + (ty - 28) + 'Z', s2 > 0.4 && s3 < 0.6 ? '#d96438' : hillNear)
}

// Rhythmic passing telegraph poles & catenary wire
for (let p = 0; p < 3; p++) {
  const px = wx + 580 - ((time * 165 + p * 230) % 690)
  box(px, 118, 4, 190, 'rgba(66,34,30,0.34)')
  box(px - 12, 134, 28, 3, 'rgba(66,34,30,0.34)')
}

// Seasonal drifting particles (spring petals -> autumn leaves)
for (let k = 0; k < 10; k++) {
  const lx = wx + 570 - ((time * 95 + k * 72) % 600)
  const ly = wy + 34 + (k * 23 + sin(time * 3 + k) * 18) % 190
  const pCol = s1 < 0.6 ? 'rgba(255,212,220,0.82)' : s2 > 0.4 ? 'rgba(240,142,68,0.82)' : 'rgba(255,250,230,0.55)'
  dot(lx, ly, 2.6, pCol)
}

// Subtle window glass diagonal reflection
path('M240 62H286L216 298H198Z', 'rgba(255,255,255,0.12)')
c.restore()

// Symmetrical velvet curtains with gold tiebacks framing the window
for (const m of [-1, 1]) {
  const cx = 480 + m * 282
  path('M' + cx + ' 60H' + (cx - m * 68) + 'Q' + (cx - m * 38) + ' 172 ' + (cx - m * 76) + ' 298H' + cx + 'Z', '#943a32')
  path('M' + (cx - m * 14) + ' 60Q' + (cx - m * 32) + ' 172 ' + (cx - m * 18) + ' 298', 'rgba(64,20,18,0.35)', 3)
  // Gold cord tieback
  line(cx, 198, cx - m * 54, 192, '#e8b664', 4)
  dot(cx - m * 54, 194, 5, '#f5d284')
}

// --- FOREGROUND SYMMETRICAL LINEN CAFÉ TABLE ---
box(144, 376, 672, 164, '#fbf5eb', [18, 18, 0, 0])
box(144, 376, 672, 14, '#e5d4be', [18, 18, 0, 0])
line(144, 390, 816, 390, 'rgba(141,60,48,0.18)', 1.2)

// Symmetrical brass napkin rings / table trim
box(164, 396, 632, 3, 'rgba(181,86,70,0.14)', 1.5)

// Left prop: Vintage ticking brass pocket watch
dot(276, 444, 34, '#c78c4d')
dot(276, 444, 29, '#f0cb84')
dot(276, 444, 24, '#fbfaf7')
box(270, 402, 12, 10, '#c78c4d', 3)
ring(276, 398, 7, '#c78c4d', 2.4)
for (let h = 0; h < 12; h++) {
  const a = h * pi / 6
  dot(276 + cos(a) * 19, 444 + sin(a) * 19, 1.3, '#5a4338')
}
line(276, 444, 276 + cos(time * 0.9 - 1.2) * 16, 444 + sin(time * 0.9 - 1.2) * 16, '#1b1b1b', 2.2)
line(276, 444, 276 + cos(time * 0.18 + 0.6) * 11, 444 + sin(time * 0.18 + 0.6) * 11, '#8d3c30', 2.6)
dot(276, 444, 2.8, '#e5432b')

// Right prop: Rose-tinted airmail postcard with vermilion wax seal
box(642, 418, 84, 52, '#f4dac6', 4)
frameBox(648, 424, 72, 40, '#b55646', 1.2)
line(656, 438, 690, 438, 'rgba(141,60,48,0.45)', 1.6)
line(656, 448, 684, 448, 'rgba(141,60,48,0.32)', 1.4)
dot(704, 444, 8, '#e5432b')
dot(704, 444, 4.5, '#c93322')

// Dead-center hero porcelain coffee cup & saucer + sinuous rising steam
c.fillStyle = 'rgba(141,60,48,0.16)'
c.beginPath(); c.ellipse(480, 472, 68, 12, 0, 0, pi * 2); c.fill()
box(422, 458, 116, 12, '#e3d8c9', 6)
box(442, 392, 76, 66, '#fbfaf7', [4, 4, 24, 24])
// Gold rim stripe on porcelain cup
box(442, 402, 76, 4, '#d99e62')
ring(520, 424, 15, '#fbfaf7', 6, -pi / 2, pi / 2)
// Rich espresso surface
c.fillStyle = '#5e3824'
c.beginPath(); c.ellipse(480, 396, 33, 6, 0, 0, pi * 2); c.fill()
c.fillStyle = '#9a6848'
c.beginPath(); c.ellipse(476, 395, 16, 2.5, 0, 0, pi * 2); c.fill()

// Curling warm coffee steam ribbons
for (let s = 0; s < 3; s++) {
  c.beginPath()
  for (let k = 0; k <= 24; k++) {
    const sy = 386 - k * 4.4
    const sx = 464 + s * 16 + sin(time * 2.4 + k * 0.34 + s * 1.3) * (5 + k * 0.25)
    k ? c.lineTo(sx, sy) : c.moveTo(sx, sy)
  }
  c.strokeStyle = 'rgba(255,250,242,' + (0.42 - s * 0.06) + ')'
  c.lineWidth = 2.4
  c.stroke()
}

// Golden-hour volumetric sunlight shaft sweeping gently across cabin
const beamShift = -0.18 + u * 0.36
beam(480, -30, 220, 610, 'rgba(255,230,166,' + (0.14 + 0.08 * sin(u * pi)) + ')', beamShift)

// Floating warm sunlit dust motes inside the dining car
for (let i = 0; i < 18; i++) {
  const dx = 220 + rand(i * 17 + 3) * 520 + sin(time * 0.9 + i) * 14
  const dy = 110 + rand(i * 29 + 5) * 320 - time * 5
  dot(dx, dy, 1.4 + rand(i) * 1.4, 'rgba(255,244,210,0.52)')
}

c.restore()
```

### M29 · Sky at sunset with a line of text

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Cinematic 3D Sunset Skyscape & Reflective Twilight Ocean (Three.js + Procedural CanvasTextures + Keyframed Flight)
const textures = []
function surface(w, h, paint) {
  const cvs = document.createElement('canvas')
  cvs.width = w; cvs.height = h
  const p = cvs.getContext('2d')
  paint(p, w, h)
  const tex = new T.CanvasTexture(cvs)
  tex.colorSpace = T.SRGBColorSpace
  textures.push(tex)
  return tex
}

scene.background = new T.Color(0x1f1333)
scene.fog = new T.FogExp2(0x4b2449, 0.022)

// Tune sunset directional & ambient lights
key.color.setHex(0xff9f59)
key.intensity = 3.6
key.position.set(0, 4.2, -18)
const sunFill = new T.PointLight(0xff6b3d, 6.5, 42)
sunFill.position.set(0, 2.8, -16)
const violetRim = new T.DirectionalLight(0x9a75e8, 1.55)
violetRim.position.set(-7, 9, 8)
scene.add(sunFill, violetRim)

// 1. High-DPI Procedural Sunset Sky Dome CanvasTexture
const skyTex = surface(1024, 512, (p, w, h) => {
  const g = p.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0.0, '#120d26')
  g.addColorStop(0.26, '#2b1946')
  g.addColorStop(0.45, '#612a5e')
  g.addColorStop(0.56, '#b8495c')
  g.addColorStop(0.64, '#f28754')
  g.addColorStop(0.71, '#ffd07d')
  g.addColorStop(0.78, '#51234a')
  g.addColorStop(1.0, '#160e26')
  p.fillStyle = g
  p.fillRect(0, 0, w, h)
  // Painted twilight zenith stars
  for (let i = 0; i < 160; i++) {
    const sx = rand(i * 19 + 3) * w, sy = rand(i * 31 + 7) * h * 0.34
    p.fillStyle = 'rgba(255,244,230,' + (0.25 + rand(i) * 0.65) + ')'
    p.fillRect(sx, sy, 1.6, 1.6)
  }
  // Delicate brushed rose-gold cirrus streaks
  for (let i = 0; i < 24; i++) {
    const cx = rand(i * 11 + 5) * w, cy = h * (0.34 + rand(i * 13) * 0.28)
    const cw = 120 + rand(i * 7) * 260
    const cg = p.createLinearGradient(cx, cy, cx + cw, cy)
    cg.addColorStop(0, 'rgba(255,196,154,0)')
    cg.addColorStop(0.5, 'rgba(255,186,142,0.2)')
    cg.addColorStop(1, 'rgba(255,196,154,0)')
    p.fillStyle = cg
    p.fillRect(cx, cy, cw, 6 + rand(i) * 10)
  }
})
const skyDome = new T.Mesh(
  new T.SphereGeometry(72, 40, 28),
  new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false })
)
group.add(skyDome)

// 2. Soft Procedural Solar Corona Halo Texture (zero hard edges)
const haloTex = surface(512, 512, (p, w, h) => {
  const g = p.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, w * 0.46)
  g.addColorStop(0.0, 'rgba(255,250,224,1)')
  g.addColorStop(0.22, 'rgba(255,210,128,0.85)')
  g.addColorStop(0.55, 'rgba(242,114,72,0.32)')
  g.addColorStop(1.0, 'rgba(180,58,82,0)')
  p.fillStyle = g
  p.fillRect(0, 0, w, h)
})
const sunDisc = mesh(new T.SphereGeometry(2.55, 36, 28), 0xfff0c4, 0, 2.3, -27, {
  emissive: 0xff9e44, emissiveIntensity: 2.2, roughness: 0.15, fog: false
})
const sunHalo = new T.Mesh(
  new T.PlaneGeometry(17.5, 17.5),
  new T.MeshBasicMaterial({ map: haloTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })
)
sunHalo.position.set(0, 2.3, -27.2)
group.add(sunHalo)

// 3. Procedural Reflective Ocean Water Texture + Sun-Path Shimmer Ribbon Array
const waterTex = surface(512, 512, (p, w, h) => {
  const g = p.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#5a2b52')
  g.addColorStop(0.45, '#2b1b42')
  g.addColorStop(1, '#161129')
  p.fillStyle = g
  p.fillRect(0, 0, w, h)
  for (let i = 0; i < 560; i++) {
    const x = rand(i * 17 + 1) * w, y = rand(i * 23 + 9) * h
    const rw = 18 + rand(i * 5) * 66
    p.fillStyle = i % 3 === 0 ? 'rgba(255,172,116,0.12)' : 'rgba(148,116,204,0.09)'
    p.fillRect(x, y, rw, 2)
  }
})
waterTex.wrapS = waterTex.wrapT = T.RepeatWrapping
waterTex.repeat.set(6, 6)

const ocean = new T.Mesh(
  new T.PlaneGeometry(96, 84, 32, 32),
  new T.MeshStandardMaterial({ map: waterTex, color: 0x3b2654, roughness: 0.22, metalness: 0.72, emissive: 0x261436, emissiveIntensity: 0.38 })
)
ocean.rotation.x = -Math.PI / 2
ocean.position.set(0, -2.15, -14)
group.add(ocean)

// Glistening golden sun-path wave facets across the water
const shimmers = []
for (let i = 0; i < 48; i++) {
  const t0 = i / 47
  const z = 8.5 - t0 * 32
  const spread = 0.42 + t0 * 2.1
  const rw = 0.38 + t0 * 2.8
  const bx = (rand(i * 13 + 5) - 0.5) * spread * 2
  const m = mesh(new T.BoxGeometry(rw, 0.028, 0.14 + t0 * 0.16), 0xffcb80, bx, -2.11, z, {
    emissive: 0xff8b42, emissiveIntensity: 1.65 - t0 * 0.4, roughness: 0.12, metalness: 0.35
  })
  shimmers.push({ m, bx, i, t0 })
}

// 4. Sculptural Coastal Headland Silhouettes framing left & right horizon
for (let i = 0; i < 16; i++) {
  const side = i % 2 === 0 ? -1 : 1
  const x = side * (6.2 + rand(i * 7 + 3) * 16)
  const z = -14 - rand(i * 11 + 2) * 14
  const h = 2.0 + rand(i * 13 + 5) * 4.8
  const r = 3.0 + rand(i * 5 + 9) * 4.2
  mesh(new T.ConeGeometry(r, h, 7), i % 3 === 0 ? 0x2a1a3d : 0x3c214a, x, -2.15 + h * 0.42, z, {
    roughness: 0.9, metalness: 0.05, emissive: 0x2b1332, emissiveIntensity: 0.25
  })
}

// 5. Volumetric Sculpted Cumulus Cloud Banks (purple crowns + warm rose-gold lit undersides)
const clouds = []
const cloudMatTop = new T.MeshStandardMaterial({ color: 0x623d7a, emissive: 0x5c2b59, emissiveIntensity: 0.38, roughness: 0.92 })
const cloudMatRim = new T.MeshStandardMaterial({ color: 0xb85e74, emissive: 0xe87b56, emissiveIntensity: 0.48, roughness: 0.88 })

for (let i = 0; i < 24; i++) {
  const cg = new T.Group()
  const side = i % 2 === 0 ? -1 : 1
  const lane = i < 10 ? side * (3.2 + rand(i * 9 + 2) * 6.5) : (rand(i * 11 + 4) - 0.5) * 28
  const cy = i < 10 ? 1.4 + rand(i * 5) * 2.6 : 3.2 + rand(i * 7) * 3.8
  const cz = i < 10 ? 5.5 - i * 2.4 : -6 - rand(i * 17) * 18
  for (let k = 0; k < 5; k++) {
    const rad = 0.65 + rand(i * 7 + k * 3) * 0.85
    const puff = new T.Mesh(new T.IcosahedronGeometry(rad, 2), k < 2 ? cloudMatRim : cloudMatTop)
    puff.position.set((k - 2) * 0.72, (k % 2 ? 0.28 : -0.14) + rand(k + i) * 0.2, (rand(k * 5 + i) - 0.5) * 0.9)
    puff.scale.set(1.35, 0.72, 0.95)
    cg.add(puff)
  }
  cg.position.set(lane, cy, cz)
  group.add(cg)
  clouds.push({ g: cg, bx: lane, by: cy, sp: 0.14 + rand(i * 3) * 0.2 })
}

// 6. Distant gliding silhouette birds in 3D space
const birds3d = []
for (let i = 0; i < 5; i++) {
  const bg0 = new T.Group()
  const wL = mesh(new T.BoxGeometry(0.45, 0.03, 0.14), 0x1a1026, -0.22, 0, 0, { roughness: 0.8 })
  const wR = mesh(new T.BoxGeometry(0.45, 0.03, 0.14), 0x1a1026, 0.22, 0, 0, { roughness: 0.8 })
  bg0.add(wL, wR)
  bg0.position.set(-4.5 + i * 1.1, 1.8 + (i % 2) * 0.55, -8 - i * 1.4)
  group.add(bg0)
  birds3d.push({ g: bg0, wL, wR, bx: bg0.position.x, by: bg0.position.y, i })
}

// Keyframed 3-Act cinematic aerial flight path: [time, cx, cy, cz, tx, ty, tz, roll, fov]
const keys = [
  [0.0, -2.4, 3.85, 13.8, 0.2, 1.1, -18, -0.055, 40],
  [2.0, -0.85, 2.25, 9.4, 0.0, 1.25, -20, -0.028, 37],
  [3.9, 0.55, 1.05, 5.1, 0.0, 1.45, -24, 0.016, 35],
  [4.8, 0.25, 0.82, 3.2, 0.0, 1.55, -26, 0.008, 34],
  [6.0, -0.15, 0.68, 0.8, 0.0, 1.65, -28, 0.0, 33]
]
const smooth = v => { const k = clamp(v); return k * k * k * (10 + k * (-15 + 6 * k)) }

return {
  scene,
  camera,
  update(t0) {
    const s = clamp(t0 * params.speed / 6) * 6
    let idx = 1
    while (idx < keys.length - 1 && s >= keys[idx][0]) idx++
    const a = keys[idx - 1], b = keys[idx]
    const mix = smooth((s - a[0]) / Math.max(0.001, b[0] - a[0]))
    const val = i => a[i] + (b[i] - a[i]) * mix

    camera.fov = val(8) / params.zoom
    camera.updateProjectionMatrix()
    camera.position.set(val(1), val(2) + sin(s * 0.9) * 0.06, val(3))
    const roll = val(7)
    camera.up.set(sin(roll), cos(roll), 0)
    camera.lookAt(val(4), val(5), val(6))

    // Gentle sunset descent & ocean texture scroll
    const sunY = 2.65 - s * 0.14
    sunDisc.position.y = sunY
    sunHalo.position.y = sunY
    sunFill.position.y = sunY
    waterTex.offset.y = -s * 0.08

    clouds.forEach((cl, i) => {
      cl.g.position.x = cl.bx + sin(s * cl.sp + i) * 0.55
      cl.g.position.y = cl.by + cos(s * cl.sp * 0.8 + i) * 0.12
    })
    shimmers.forEach(r => {
      r.m.position.x = r.bx + sin(s * 2.1 + r.i * 0.7) * 0.18
      r.m.scale.x = 0.72 + 0.48 * Math.abs(sin(s * 2.6 + r.i * 0.85))
    })
    birds3d.forEach(bd => {
      bd.g.position.x = bd.bx + s * 1.15
      bd.g.position.y = bd.by + sin(s * 2.4 + bd.i) * 0.18
      const flap = sin(s * 7.5 + bd.i * 1.3) * 0.45
      bd.wL.rotation.z = flap
      bd.wR.rotation.z = -flap
    })
  },
  dispose() {
    textures.forEach(tx => tx.dispose())
  }
}
})

// Crisp 1920x1080 widescreen letterbox matte & restrained single-sentence poetic caption
const quoteIn = phase(2.85, 4.15)
const subGlow = phase(4.4, 5.65)
c.save()
// Cinema letterbox bars
c.fillStyle = '#0a0712'
c.fillRect(0, 0, 1920, 82)
c.fillRect(0, 998, 1920, 82)
c.fillStyle = 'rgba(255,204,132,0.22)'
c.fillRect(0, 82, 1920, 1.5)
c.fillRect(0, 997, 1920, 1.5)

// Soft dark readability gradient behind lower caption
const veil = c.createLinearGradient(0, 740, 0, 996)
veil.addColorStop(0, 'rgba(18,10,28,0)')
veil.addColorStop(1, 'rgba(14,8,24,0.58)')
c.fillStyle = veil
c.fillRect(0, 740, 1920, 256)

// Single poetic Chinese sentence emerging cleanly in Beat 2-3
c.globalAlpha = quoteIn
c.textAlign = 'center'
c.textBaseline = 'middle'
c.shadowColor = 'rgba(18,8,28,0.85)'
c.shadowBlur = 32
c.fillStyle = '#fff5e4'
c.font = '600 66px "Songti SC","PingFang SC",serif'
c.fillText('@{t1}', 960, 886 + (1 - quoteIn) * 26)
c.shadowBlur = 0

// Thin warm golden horizon rule expanding smoothly beneath caption
const barW = 148 * quoteIn + 44 * subGlow
const ruleG = c.createLinearGradient(960 - barW, 0, 960 + barW, 0)
ruleG.addColorStop(0, 'rgba(255,168,94,0)')
ruleG.addColorStop(0.5, 'rgba(255,194,116,0.92)')
ruleG.addColorStop(1, 'rgba(255,168,94,0)')
c.fillStyle = ruleG
c.fillRect(960 - barW, 938, barW * 2, 3)
c.restore()
```

### M30 · East Asian landscape poetry

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Classical Song-Dynasty Mineral Ink-Wash Scroll: Moonlit River & Waterside Pavilion (@{t1})
// Beat 1: Camera starts tighter on rising cinnabar moon & layered celadon ink mountains
// Beat 2: Camera pulls back left revealing lantern-lit pavilion, gnarled pine, gliding skiff & cranes
// Beat 3: Vertical Songti calligraphy blooms down Xuan paper with carved vermilion chop seal

const act1 = phase(0, 2.0), act2 = phase(1.6, 3.9), act3 = phase(3.7, 5.6)
const camScale = 1.14 - act2 * 0.14
const camX = 56 * (1 - act2)
const camY = -18 * (1 - act2)

// Aged silk-mounted Xuan paper backdrop
const scrollG = c.createLinearGradient(0, 0, 960, 540)
scrollG.addColorStop(0, '#f5eee0')
scrollG.addColorStop(0.55, '#ede4d2')
scrollG.addColorStop(1, '#e2d7c2')
bg(scrollG)

// Tactile Xuan paper fibers & horizontal silk-weave micro texture
many(760, (j, rx, ry) => {
  box(rx * 960, ry * 540, 2.4, 1, j % 2 ? 'rgba(92,82,66,0.042)' : 'rgba(255,252,244,0.34)')
})

c.save()
c.translate(480, 270)
c.scale(camScale, camScale)
c.translate(-480 - camX, -270 - camY)

// Cinnabar-vermilion full moon rising subtly out of river mist
const moonY = 178 - act1 * 32 - act3 * 6
const moonX = 638
shade(moonX, moonY, 150, '#e5432b')
dot(moonX, moonY, 64, '#d94834')
// Soft mineral ink-wash ring around moon rim
ring(moonX, moonY, 64, 'rgba(245,238,224,0.35)', 2.5)

// Distant pale celadon-ink mountain silhouettes with drifting mist layers
hills(258, 66, 0.35 + u * 0.15, '#a8bab2')
hills(296, 54, 1.55 + u * 0.25, '#718c8b')

// Floating translucent silk-mist band 1
const mist1 = c.createLinearGradient(0, 250, 0, 355)
mist1.addColorStop(0, 'rgba(245,238,224,0)')
mist1.addColorStop(0.5, 'rgba(245,238,224,0.72)')
mist1.addColorStop(1, 'rgba(245,238,224,0)')
box(-40, 250 + sin(time * 0.6) * 5, 1040, 105, mist1)

// Midground deep slate-pine mountain range
hills(342, 36, 2.7 + u * 0.35, '#34494e')
// Second thinner drifting mist veil at base of mountains
const mist2 = c.createLinearGradient(0, 326, 0, 392)
mist2.addColorStop(0, 'rgba(240,232,216,0)')
mist2.addColorStop(0.55, 'rgba(240,232,216,0.62)')
mist2.addColorStop(1, 'rgba(240,232,216,0)')
box(-40, 326, 1040, 66, mist2)

// --- LEFT CLIFF PROMONTORY & MULTI-TIERED CLASSICAL PAVILION (@{t2}) ---
path('M-20 374Q92 328 214 366Q264 382 308 396H-20Z', '#223136')
path('M-20 388Q110 356 238 386L278 398H-20Z', '#182428')

const lanternGlow = 0.45 + 0.55 * phase(1.4, 2.8) + 0.08 * sin(time * 3.5)
local(136, 356, 0, () => {
  // Stone terrace foundation & balustrade
  box(-62, -14, 124, 16, '#1c282c', 2)
  line(-56, -14, 56, -14, '#8fa19c', 1.4)
  // First story timber columns & warm amber lattice windows
  box(-48, -50, 96, 36, '#1a2529')
  for (const wx0 of [-34, -8, 18]) {
    box(wx0, -42, 16, 22, 'rgba(245,198,108,' + lanternGlow + ')', 1.5)
    line(wx0 + 8, -42, wx0 + 8, -20, '#1a2529', 1.2)
  }
  // Sweeping first upturned eaves
  path('M-78 -48Q-38 -54 0 -64Q38 -54 78 -48Q54 -64 46 -72H-46Q-54 -64 -78 -48Z', '#141d20')
  // Second story gallery & glowing central lantern
  box(-34, -92, 68, 22, '#1a2529')
  box(-14, -86, 28, 14, 'rgba(255,212,126,' + lanternGlow + ')', 1.5)
  // Top upturned pavilion roof & finial spire
  path('M-60 -90Q-28 -98 0 -110Q28 -98 60 -90Q34 -108 0 -126Q-34 -108 -60 -90Z', '#11191c')
  line(0, -126, 0, -138, '#11191c', 2.4)
  dot(0, -138, 2.6, '#d94834')
  // Soft warm lantern aura spilling onto misty rocks
  c.save(); c.globalAlpha = lanternGlow * 0.36
  shade(0, -44, 72, '#f5c26b')
  c.restore()
})

// Gnarled ink-wash cliff pine framing upper-left foreground
path('M-16 84Q78 122 178 108M96 110Q142 78 212 72M142 108Q176 122 224 114', '#1d2b2e', 5.5)
for (const [px, py, r] of [[176, 108, 20], [212, 72, 16], [142, 84, 17], [92, 100, 19], [224, 114, 14], [124, 116, 15]]) {
  dot(px, py, r, '#2c4442')
  dot(px + 9, py - 5, r * 0.72, '#3d5c57')
}

// --- CALM MOONLIT RIVER & MIRRORED CINNABAR REFLECTION ---
box(-40, 388, 1040, 156, grad('#7d9996', '#425b60', 540))

// Warm mirrored pavilion reflection on left river water
c.save(); c.globalAlpha = 0.24 * lanternGlow
for (let i = 0; i < 6; i++) {
  const rw = 44 - i * 4 + sin(time * 2.2 + i) * 5
  box(136 - rw / 2, 404 + i * 14, rw, 3, '#f5c26b', 1.5)
}
c.restore()

// Dancing vermilion-gold moon reflection column on right river water
for (let i = 0; i < 9; i++) {
  const rw = 104 - i * 9 + sin(time * 2.1 + i * 0.9) * 10
  box(moonX - rw / 2 + sin(time * 1.6 + i) * 4, 400 + i * 13, rw, 3.2, 'rgba(232,126,96,' + (0.62 - i * 0.055) + ')', 2)
}
wave(404, 2.4, 'rgba(245,238,224,0.28)', 7)

// --- SOLITARY CANOPIED SKIFF (@{t3}) GLIDING ACROSS MOON REFLECTION ---
const boatX = 248 + u * 238
const boatY = 434 + sin(time * 1.8) * 2.5
// Delicate V-shaped water wake trailing behind skiff
c.save(); c.globalAlpha = 0.42
line(boatX - 24, boatY + 7, boatX - 110, boatY + 2, '#f5eee0', 1.6)
line(boatX - 24, boatY + 9, boatX - 96, boatY + 18, '#f5eee0', 1.2)
c.restore()

local(boatX, boatY, 0.03 * sin(time * 1.9), () => {
  // Curved dark wooden hull
  path('M-46 0Q0 12 52 -2L36 10H-34Z', '#172226')
  // Arched bamboo canopy (@{t4})
  path('M-16 1Q2 -22 22 0Z', '#26363b')
  // Standing boatman silhouette & long bamboo pole
  box(-26, -18, 5, 18, '#172226', 2)
  dot(-23.5, -22, 3.8, '#172226')
  line(-22, -14, -42, 14, '#172226', 1.6)
  // Tiny warm bow lantern glowing on water
  dot(36, -6, 3.2, '#ffd47a')
  shade(36, -6, 18, '#f5b85c')
})

// --- FLOCK OF INK CRANES / GEESE FLYING PAST THE MOON ---
const geese = [
  { x0: 368, y0: 158, sp: 168, sc: 0.72 },
  { x0: 422, y0: 132, sp: 184, sc: 0.56 },
  { x0: 462, y0: 176, sp: 152, sc: 0.48 },
  { x0: 396, y0: 192, sp: 160, sc: 0.42 }
]
geese.forEach((g, idx) => {
  const gx = g.x0 + u * g.sp
  const gy = g.y0 - sin(u * pi) * 18 + sin(time * 2 + idx) * 3
  bird(gx, gy, g.sc, '#1f2d32')
})

c.restore()

// Silk scroll top & bottom mounting borders (screen-locked so scroll frame stays crisp)
box(0, 0, 960, 26, '#dcd1bb')
box(0, 514, 960, 26, '#dcd1bb')
line(32, 26, 928, 26, 'rgba(43,61,68,0.28)', 1.2)
line(32, 514, 928, 514, 'rgba(43,61,68,0.28)', 1.2)

// --- RIGHT-SIDE VERTICAL CLASSICAL CALLIGRAPHY & CARVED VERMILION SEAL ---
const col1 = ['@{t5}', '@{t6}', '@{t7}', '@{t8}', '@{t9}']
const col2 = ['@{t10}', '@{t11}', '@{t12}', '@{t13}', '@{t14}']

col1.forEach((ch, i) => {
  const f = phase(1.65 + i * 0.28, 2.25 + i * 0.28)
  if (f <= 0) return
  c.save()
  c.globalAlpha = f * 0.92
  text(ch, 868, 92 + i * 44 + (1 - f) * 8, 32, '#1b2428', 'Songti SC', 700)
  c.restore()
})

col2.forEach((ch, i) => {
  const f = phase(2.85 + i * 0.26, 3.45 + i * 0.26)
  if (f <= 0) return
  c.save()
  c.globalAlpha = f * 0.84
  text(ch, 818, 120 + i * 40 + (1 - f) * 8, 26, '#2f3f45', 'Songti SC', 600)
  c.restore()
})

// Hand-carved cinnabar chop seal stamping crisply in open Xuan sky at Beat 3 (4.15..4.75s)
const chop = phase(4.15, 4.7)
if (chop > 0.02) {
  local(818, 342, -0.04, () => {
    c.globalAlpha = chop
    const sc = 1.24 - 0.24 * chop
    c.scale(sc, sc)
    box(-16, -16, 32, 32, '#c83a29', 3)
    frameBox(-13, -13, 26, 26, 'rgba(245,238,224,0.45)', 1)
    text('@{t15}', 0, 7, 18, '#f5eee0', 'Songti SC', 800)
  })
  c.globalAlpha = 1
}
```
