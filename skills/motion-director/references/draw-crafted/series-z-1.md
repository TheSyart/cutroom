# Cutroom drawings · series-z-1

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### Z1 · Ink wash

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z1 · Song/Yuan ink-wash bamboo & mist scroll on aged Xuan paper
const cache = (window.__cutroomZCache = window.__cutroomZCache || {})
if (!cache.z1Paper) {
 const off = document.createElement('canvas')
 off.width = 960; off.height = 540
 const g = off.getContext('2d')
 const bgG = g.createLinearGradient(0, 0, 960, 540)
 bgG.addColorStop(0, '#f4ecd9'); bgG.addColorStop(0.55, '#ede2ca'); bgG.addColorStop(1, '#e1d2b4')
 g.fillStyle = bgG; g.fillRect(0, 0, 960, 540)
 for (let i = 0; i < 16; i++) {
  const px = rand(i * 13 + 1) * 960, py = rand(i * 17 + 3) * 540, pr = 90 + rand(i * 19) * 180
  const rg = g.createRadialGradient(px, py, 8, px, py, pr)
  rg.addColorStop(0, i % 2 ? 'rgba(176,154,116,0.08)' : 'rgba(255,250,238,0.12)')
  rg.addColorStop(1, 'rgba(176,154,116,0)')
  g.fillStyle = rg; g.beginPath(); g.arc(px, py, pr, 0, pi * 2); g.fill()
 }
 for (let i = 0; i < 2200; i++) {
  const fx = rand(i * 7 + 11) * 960, fy = rand(i * 11 + 29) * 540, fl = 4 + rand(i * 13) * 16, fa = rand(i * 19) * pi
  g.strokeStyle = i % 3 === 0 ? 'rgba(255,252,242,0.16)' : 'rgba(116,96,68,0.075)'
  g.lineWidth = 0.65; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + cos(fa) * fl, fy + sin(fa) * fl); g.stroke()
 }
 const vig = g.createRadialGradient(480, 270, 220, 480, 270, 620)
 vig.addColorStop(0, 'rgba(80,62,38,0)'); vig.addColorStop(1, 'rgba(80,62,38,0.15)')
 g.fillStyle = vig; g.fillRect(0, 0, 960, 540)
 cache.z1Paper = off
}

const camZoom = 1.07 - 0.05 * phase(0, 2.2) - 0.02 * phase(3.6, 5.6)
const camX = -24 * phase(0.2, 2.6) + 24 * phase(2.8, 5.4)
const camY = 12 * (1 - phase(0, 2.4)) - 4 * phase(3.8, 5.8)

bg('#ebe0c8')
c.save()
c.translate(480 + camX, 270 + camY); c.scale(camZoom, camZoom); c.translate(-480, -270)
c.drawImage(cache.z1Paper, 0, 0, 960, 540)

// Wet-on-wet ink-wash blooms (@{t1})
const paintWash = (x, y, rx, ry, al, sp, sd) => {
 if (sp <= 0.01) return
 c.save(); c.translate(x, y)
 for (let k = 0; k < 5; k++) {
  const ox = (rand(sd + k * 7) - 0.5) * rx * 0.45, oy = (rand(sd + k * 13) - 0.5) * ry * 0.45
  const r = Math.max(rx, ry) * (0.55 + k * 0.14) * sp
  const rg = c.createRadialGradient(ox, oy, r * 0.08, ox, oy, r)
  rg.addColorStop(0, 'rgba(24,32,40,' + (al * 0.56) + ')')
  rg.addColorStop(0.62, 'rgba(38,48,58,' + (al * 0.28) + ')')
  rg.addColorStop(1, 'rgba(30,39,48,0)')
  c.fillStyle = rg; c.beginPath(); c.ellipse(ox, oy, r * (rx / Math.max(rx, ry)), r * (ry / Math.max(rx, ry)), 0, 0, pi * 2); c.fill()
 }
 c.restore()
}
for (const [bx, by, rx, ry, al, t0, t1, sd] of [
 [540, 345, 220, 135, 0.22, 0.0, 1.8, 10], [725, 295, 235, 148, 0.26, 0.2, 2.1, 20],
 [370, 415, 195, 112, 0.18, 0.4, 2.2, 30], [835, 390, 185, 125, 0.28, 0.6, 2.4, 40],
]) paintWash(bx, by, rx, ry, al, phase(t0, t1), sd)

// Layered distant misty peaks (@{t2}) preserving upper-left negative space
const drawPeak = (baseY, amp, freq, shift, topCol, botCol, rev) => {
 if (rev <= 0.01) return
 c.save(); c.globalAlpha = rev
 c.beginPath(); c.moveTo(-80, 560)
 for (let x = -80; x <= 1040; x += 6) {
  const r = Math.abs(sin(x * freq + shift) + 0.5 * sin(x * freq * 2.2 + shift * 1.5) + 0.22 * cos(x * freq * 4.4)) * amp
  const damp = clamp((x - 40) / 420) * 0.78 + 0.22
  c.lineTo(x, baseY - r * damp)
 }
 c.lineTo(1040, 560); c.closePath()
 const mg = c.createLinearGradient(0, baseY - amp * 1.5, 0, baseY + 95)
 mg.addColorStop(0, topCol); mg.addColorStop(0.68, botCol); mg.addColorStop(1, 'rgba(237,226,202,0)')
 c.fillStyle = mg; c.fill(); c.restore()
}
drawPeak(348, 86, 0.0046, 1.1 + u * 0.24, 'rgba(52,62,72,0.26)', 'rgba(84,92,96,0.06)', phase(0.05, 1.5))
drawPeak(398, 94, 0.0058, 2.8 + u * 0.36, 'rgba(32,40,48,0.38)', 'rgba(64,72,78,0.08)', phase(0.35, 1.9))
drawPeak(454, 68, 0.0074, 4.4 + u * 0.48, 'rgba(20,27,34,0.50)', 'rgba(42,50,56,0.12)', phase(0.75, 2.2))

// Drifting luminous valley mist veils
for (let i = 0; i < 6; i++) {
 const mx = ((i * 220 + time * (20 + i * 3)) % 1220) - 130, my = 330 + i * 24 + sin(time * 0.8 + i) * 8
 const mg = c.createRadialGradient(mx, my, 12, mx, my, 150)
 mg.addColorStop(0, 'rgba(244,236,218,0.54)'); mg.addColorStop(1, 'rgba(244,236,218,0)')
 c.fillStyle = mg; c.beginPath(); c.ellipse(mx, my, 178, 42, 0, 0, pi * 2); c.fill()
}

// Mossy ink rock bank (@{t3}) anchoring lower-right
const rockP = phase(0.6, 1.9)
if (rockP > 0) {
 c.save(); c.globalAlpha = rockP
 const rg = c.createLinearGradient(560, 415, 960, 540)
 rg.addColorStop(0, '#273038cc'); rg.addColorStop(0.5, '#192028ee'); rg.addColorStop(1, '#10151bf5')
 path('M526 548Q590 472 666 458Q734 446 788 422Q860 390 975 436V552H526Z', rg)
 path('M530 544Q594 476 668 462Q736 450 790 426Q856 398 968 438', '#141a21', 2.4)
 for (let i = 0; i < 14; i++) {
  const tx = 602 + i * 24 + sin(i * 3) * 6, ty = 464 - i * 3.6 + cos(i * 2) * 8
  c.fillStyle = i % 2 ? '#12181ecc' : '#25303acc'
  c.beginPath(); c.ellipse(tx, ty, 5 + rand(i) * 4, 2.6 + rand(i + 5) * 2, -0.3 + rand(i + 9) * 0.6, 0, pi * 2); c.fill()
 }
 c.restore()
}

// Expressive Zheng Banqiao style bamboo leaves (@{t4} / @{t5})
const drawLeafSpray = (x, y, dir, sway, col, sc, p) => {
 if (p <= 0.01) return
 local(x, y, dir * (0.56 + sway), () => {
  c.scale(sc * p, sc * p)
  path('M0 0Q' + (dir * 18) + ' -8 ' + (dir * 38) + ' -15', col, 1.5)
  const angs = [-0.56, -0.18, 0.22, 0.58, 0.88]
  const lens = [52, 78, 72, 54, 40]
  for (let k = 0; k < 5; k++) {
   local(dir * (8 + k * 6.5), -2 - k * 2.5, angs[k] + sin(time * 2.4 + k + x * 0.03) * 0.065, () => {
    const L = lens[k], W = 6.2 + (k === 1 ? 2.2 : 0)
    path('M0 0Q' + (dir * L * 0.24) + ' ' + (-W) + ' ' + (dir * L) + ' 3Q' + (dir * L * 0.34) + ' ' + (W * 0.85) + ' 0 0Z', col)
   })
  }
 })
}

// Organic curving node-by-node ink bamboo stalks (@{t6})
const drawStalk = (bx, by, totalH, segs, lean, bend, baseW, stalkCol, leafCol, t0, t1, seed) => {
 const grow = phase(t0, t1)
 if (grow <= 0.01) return
 const wind = sin(time * 1.45 + seed * 1.3) * 0.032 + sin(time * 2.9 + seed) * 0.011
 local(bx, by, lean + wind, () => {
  let cx = 0, cy = 0
  for (let s = 0; s < segs; s++) {
   const sp = clamp(grow * segs - s)
   if (sp <= 0.01) break
   const sl = (totalH / segs) * (1.05 - s * 0.03) * sp
   const w0 = Math.max(2.6, baseW - s * 0.9), w1 = Math.max(2.2, w0 * 0.9)
   const nx = cx + bend * (s + 1) * sp, ny = cy - sl
   const mx = (cx + nx) * 0.5, my = (cy + ny) * 0.5
   path('M' + (cx - w0 * 0.5) + ' ' + cy + 'Q' + (mx - w0 * 0.44) + ' ' + my + ' ' + (nx - w1 * 0.5) + ' ' + ny +
    'L' + (nx + w1 * 0.5) + ' ' + ny + 'Q' + (mx + w0 * 0.44) + ' ' + my + ' ' + (cx + w0 * 0.5) + ' ' + cy + 'Z', stalkCol)
   if (sp > 0.86) {
    path('M' + (nx - w1 * 0.8) + ' ' + (ny + 1.2) + 'Q' + nx + ' ' + (ny - 2.6) + ' ' + (nx + w1 * 0.8) + ' ' + (ny + 1.2), stalkCol, 2.5)
    path('M' + (nx - w1 * 0.62) + ' ' + (ny - 2.8) + 'Q' + nx + ' ' + (ny - 4.4) + ' ' + (nx + w1 * 0.62) + ' ' + (ny - 2.8), stalkCol, 1.2)
   }
   const lp = phase(t0 + 0.5 + s * 0.16, t0 + 1.3 + s * 0.16)
   if (s >= 1 && lp > 0.01) {
    const dir = (s + seed) % 2 === 0 ? -1 : 1
    drawLeafSpray(nx + dir * w1 * 0.4, ny + 2, dir, wind * 2.4, leafCol, 0.88 + (s % 3) * 0.14, lp)
    if (s >= segs - 2) drawLeafSpray(nx - dir * w1 * 0.4, ny + 6, -dir, wind * 2.1, leafCol, 0.78, clamp(lp * 1.1 - 0.1))
   }
   cx = nx; cy = ny
  }
 })
}

// Asymmetric artistic grove: pale mist rear, arching main hero stalk, and foreground dark diagonal accent
drawStalk(566, 520, 395, 5, -0.14, -4.5, 6.0, 'rgba(66,76,84,0.34)', 'rgba(66,76,84,0.32)', 0.35, 2.1, 1)
drawStalk(842, 495, 435, 6, -0.08, -3.5, 6.8, 'rgba(48,58,66,0.48)', 'rgba(48,58,66,0.44)', 0.60, 2.4, 2)
drawStalk(678, 525, 470, 6, -0.06, -6.5, 8.8, 'rgba(28,36,44,0.78)', 'rgba(28,36,44,0.74)', 1.05, 2.85, 3)
drawStalk(768, 512, 510, 6, 0.05, -10.5, 10.6, 'rgba(18,24,30,0.94)', 'rgba(18,24,30,0.90)', 1.35, 3.15, 4)
drawStalk(894, 488, 430, 5, -0.16, -6.0, 9.2, 'rgba(22,29,36,0.86)', 'rgba(22,29,36,0.82)', 1.65, 3.45, 5)
drawStalk(76, 545, 285, 4, 0.18, 4.5, 6.0, 'rgba(44,54,62,0.36)', 'rgba(44,54,62,0.34)', 1.75, 3.35, 6)

// Drifting detached ink bamboo leaves floating across breeze
const driftP = phase(2.3, 3.1)
if (driftP > 0) {
 for (let i = 0; i < 9; i++) {
  const lx = (880 - ((time - 1.5) * (66 + i * 11) + i * 118) % 980 + 980) % 980 - 20
  const ly = 104 + i * 44 + sin(time * 2.2 + i * 1.4) * 26
  c.save(); c.globalAlpha = driftP * (0.30 + (i % 3) * 0.16)
  local(lx, ly, -0.5 + sin(time * 3.1 + i) * 0.45, () => path('M-18 0Q-2 -5 18 1Q-2 5 -18 0Z', '#1d2630'))
  c.restore()
 }
}

// Pair of graceful ink swallows (@{t7}) gliding smoothly through upper negative space
const drawSwallow = (sx, sy, sc, fp, col) => {
 local(sx, sy, -0.08 + sin(fp) * 0.05, () => {
  c.scale(sc, sc)
  const wL = sin(fp) * 14
  path('M-22 3L-38 9L-27 1L-39 -5L-20 -2Q-4 -6 14 -2Q22 -1 26 2Q14 6 -4 5Z', col)
  path('M-2 -1Q-10 ' + (-24 + wL) + ' -28 ' + (-28 + wL * 1.2) + 'Q-12 ' + (-12 + wL * 0.5) + ' 8 0Z', col)
  path('M4 1Q14 ' + (-20 - wL * 0.6) + ' 32 ' + (-18 - wL * 0.8) + 'Q16 ' + (-8 - wL * 0.3) + ' 10 2Z', col)
 })
}
const swP = phase(2.5, 3.1)
if (swP > 0) {
 const ft = clamp((time - 2.5) / 3.5)
 c.save(); c.globalAlpha = swP
 drawSwallow(150 + ft * 410, 148 - sin(ft * pi) * 42, 0.90, time * 7.2, '#182028')
 drawSwallow(220 + ft * 390, 184 - sin(ft * pi) * 34, 0.65, time * 7.8 + 1.5, '#303c4acc')
 c.restore()
}
c.restore()

// Beat 3: Character-by-character Song calligraphy ("@{t8}") & vermilion seal chop
const poem = '@{t8}'
for (let i = 0; i < poem.length; i++) {
 const cp = phase(3.25 + i * 0.24, 3.8 + i * 0.24)
 if (cp <= 0.01) continue
 c.save(); c.globalAlpha = cp * 0.93
 c.beginPath(); c.rect(82, 74 + i * 44, 66, 46 * cp); c.clip()
 text(poem[i], 114, 112 + i * 44, 33, '#1a2128', 'Songti SC', 700)
 c.restore()
}
const colP = phase(4.15, 4.65)
if (colP > 0) {
 c.save(); c.globalAlpha = colP * 0.62
 const note = '@{t9}'
 for (let i = 0; i < note.length; i++) text(note[i], 76, 134 + i * 20, 12, '#3a352c', 'Songti SC', 600)
 c.restore()
}
const sealP = phase(4.25, 4.7)
if (sealP > 0) {
 const pr = 1.24 - 0.24 * sealP
 local(114, 294, -0.03, () => {
  c.scale(pr, pr); c.globalAlpha = sealP * 0.92
  box(-16, -16, 32, 32, '#b82125', 2.5); frameBox(-13, -13, 26, 26, '#efe5cfcc', 1.1)
  text('@{t10}', 0, 1, 12, '#efe5cf', 'Songti SC', 700); text('@{t11}', 0, 13, 12, '#efe5cf', 'Songti SC', 700)
 })
}
frameBox(14, 12, 932, 516, 'rgba(130,108,74,0.22)', 1.2)
```

### Z2 · Fine brush painting

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z2 · Song Imperial Gongbi fine-brushwork mineral peony on antique gold-flecked silk
const cache = (window.__cutroomZCache = window.__cutroomZCache || {})
if (!cache.z2Silk) {
 const off = document.createElement('canvas')
 off.width = 960; off.height = 540
 const g = off.getContext('2d')
 const sg = g.createLinearGradient(0, 0, 960, 540)
 sg.addColorStop(0, '#f4e9cf'); sg.addColorStop(0.5, '#efdfb8'); sg.addColorStop(1, '#e6d3a7')
 g.fillStyle = sg; g.fillRect(0, 0, 960, 540)
 g.strokeStyle = 'rgba(148,120,76,0.065)'; g.lineWidth = 0.8
 for (let x = 0; x < 960; x += 5) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 540); g.stroke() }
 for (let y = 0; y < 540; y += 5) { g.beginPath(); g.moveTo(0, y); g.lineTo(960, y); g.stroke() }
 for (let i = 0; i < 1500; i++) {
  g.fillStyle = i % 19 === 0 ? 'rgba(218,176,84,0.30)' : 'rgba(130,102,60,0.06)'
  g.fillRect(rand(i * 5 + 3) * 960, rand(i * 9 + 7) * 540, i % 19 === 0 ? 2.4 : 1.5, i % 19 === 0 ? 2.4 : 1)
 }
 const vig = g.createRadialGradient(480, 270, 200, 480, 270, 620)
 vig.addColorStop(0, 'rgba(105,78,42,0)'); vig.addColorStop(1, 'rgba(105,78,42,0.18)')
 g.fillStyle = vig; g.fillRect(0, 0, 960, 540)
 cache.z2Silk = off
}

const camZoom = 1.15 - 0.13 * phase(1.6, 3.8) - 0.02 * phase(4.2, 5.8)
const camX = 34 * (1 - phase(0.8, 3.6)) - 10 * phase(3.8, 5.6)
const camY = -14 * (1 - phase(0.8, 3.6)) + 5 * phase(3.8, 5.6)

bg('#efdfb8')
c.save()
c.translate(480 + camX, 270 + camY); c.scale(camZoom, camZoom); c.translate(-480, -270)
c.drawImage(cache.z2Silk, 0, 0, 960, 540)

// Beat 1: Iron-wire ink linework (@{t1}) -> Beat 2 mineral tinting (@{t2})
const b1 = phase(0.05, 1.3), b2 = phase(0.4, 1.6), b3 = phase(0.7, 1.8), brTint = phase(1.5, 2.7)
const drawBranch = (d, p, w) => {
 if (p <= 0.01) return
 if (brTint > 0.01) { c.save(); c.globalAlpha = brTint * 0.85; pen(d, p, '#6e4e35', w * 1.15); c.restore() }
 pen(d, p, '#3b281c', w * 0.42)
 if (brTint > 0.2) { c.save(); c.globalAlpha = brTint * 0.35; local(-1.2, -1.2, 0, () => pen(d, p, '#b89468', w * 0.24)); c.restore() }
}
drawBranch('M74 532Q196 426 340 348Q486 270 638 258Q746 250 832 286', b1, 11)
drawBranch('M316 360Q282 272 246 208Q224 166 196 142', b2, 6.2)
drawBranch('M498 282Q556 194 646 156Q704 132 760 134', b2, 5.8)
drawBranch('M392 322Q426 244 452 214', b3, 5.0)
drawBranch('M604 260Q656 322 722 362', b3, 4.4)

// Malachite Gongbi lobed leaves with fine gold-vein filigree
const drawLeaf = (x, y, ang, sc, tL, tC) => {
 const lp = phase(tL, tL + 0.85)
 if (lp <= 0.01) return
 const cp = phase(tC, tC + 1.15)
 local(x, y, ang + sin(time * 0.9 + x * 0.02) * 0.025, () => {
  c.scale(sc * (0.4 + 0.6 * lp), sc * (0.4 + 0.6 * lp))
  const d = 'M0 0C-18 -18 -34 -34 -32 -60C-30 -74 -18 -72 -12 -64C-16 -82 -8 -98 0 -114C8 -98 16 -82 12 -64C18 -72 30 -74 32 -60C34 -34 18 -18 0 0Z'
  if (cp > 0.01) {
   c.save(); c.globalAlpha = cp
   const lg = c.createLinearGradient(0, 0, 0, -114)
   lg.addColorStop(0, '#184234'); lg.addColorStop(0.45, '#2f6d56'); lg.addColorStop(0.82, '#699e7c'); lg.addColorStop(1, '#b8cca1')
   path(d, lg)
   const tg = c.createRadialGradient(0, -104, 2, 0, -104, 26)
   tg.addColorStop(0, 'rgba(156,74,52,0.42)'); tg.addColorStop(1, 'rgba(156,74,52,0)')
   path(d, tg); c.restore()
  }
  path(d, '#28362a', 1.35)
  const vc = cp > 0.3 ? 'rgba(218,228,186,0.72)' : 'rgba(54,68,54,0.55)'
  line(0, -4, 0, -102, vc, 1.15)
  for (let k = 1; k <= 4; k++) {
   const ly = -k * 20
   path('M0 ' + ly + 'Q-10 ' + (ly - 6) + ' ' + (-22 + k * 2.5) + ' ' + (ly - 14), vc, 0.8)
   path('M0 ' + ly + 'Q10 ' + (ly - 6) + ' ' + (22 - k * 2.5) + ' ' + (ly - 14), vc, 0.8)
  }
 })
}
for (const [lx, ly, la, ls, tl, tc] of [
 [216, 408, -1.05, 0.96, 0.45, 1.75], [326, 366, 2.25, 0.88, 0.55, 1.85], [378, 316, -0.58, 0.92, 0.65, 1.95],
 [532, 276, 0.92, 1.08, 0.72, 2.05], [642, 268, 2.55, 0.94, 0.80, 2.15], [736, 268, 1.35, 0.86, 0.88, 2.22],
 [258, 232, -1.45, 0.76, 0.95, 2.30], [614, 174, 0.42, 0.78, 1.00, 2.35],
]) drawLeaf(lx, ly, la, ls, tl, tc)

// Multi-tier Gongbi Peony: iron-wire outline -> translucent carmine/ivory mineral Fenran -> shimmering gold stamens
const drawPeony = (cx, cy, r, tL, tC, cDeep, cMid, cEdge, seed) => {
 const lp = phase(tL, tL + 1.1)
 if (lp <= 0.01) return
 const cp = phase(tC, tC + 1.45), stP = phase(tC + 0.85, tC + 1.7)
 local(cx, cy, sin(time * 0.75 + seed) * 0.028, () => {
  const sc = 0.52 + 0.48 * lp; c.scale(sc, sc)
  const tiers = [
   [10, r * 1.05, 0.0, cDeep, cMid, cEdge, 0.0], [9, r * 0.80, 0.34, cDeep, cMid, '#ffe6e4', 0.24],
   [7, r * 0.56, 0.16, '#841122', cDeep, '#f9b7be', 0.48], [5, r * 0.34, 0.48, '#660b18', '#b31d33', '#ffd5d9', 0.68],
  ]
  for (const [cnt, pr, aOff, colA, colB, colC, td] of tiers) {
   const tc = clamp((cp - td * 0.45) / (1 - td * 0.45))
   for (let i = 0; i < cnt; i++) {
    local(0, 0, i * (pi * 2 / cnt) + aOff + sin(i * 2.1 + seed) * 0.09, () => {
     const w = pr * 0.49
     const d = 'M0 0C' + (-w * 1.15) + ' ' + (-pr * 0.32) + ' ' + (-w * 1.05) + ' ' + (-pr * 0.78) + ' ' + (-w * 0.46) + ' ' + (-pr * 0.96) +
      'Q' + (-w * 0.18) + ' ' + (-pr * 1.06) + ' 0 ' + (-pr * 0.92) + 'Q' + (w * 0.18) + ' ' + (-pr * 1.06) + ' ' + (w * 0.46) + ' ' + (-pr * 0.96) +
      'C' + (w * 1.05) + ' ' + (-pr * 0.78) + ' ' + (w * 1.15) + ' ' + (-pr * 0.32) + ' 0 0Z'
     if (tc > 0.01) {
      c.save(); c.globalAlpha = tc
      const pg = c.createLinearGradient(0, 0, 0, -pr * 1.04)
      pg.addColorStop(0, colA); pg.addColorStop(0.54, colB); pg.addColorStop(0.90, colC); pg.addColorStop(1, '#fffaf2')
      path(d, pg)
      for (let v = -2; v <= 2; v++) line(0, -6, v * w * 0.24, -pr * (0.76 - Math.abs(v) * 0.08), 'rgba(128,18,36,0.24)', 0.65)
      c.restore()
     }
     path(d, tc > 0.2 ? '#781d2b' : '#423026', 1.05)
    })
   }
  }
  if (stP > 0.01) {
   c.save(); c.globalAlpha = stP
   dot(0, 0, r * 0.13, '#7a1222'); dot(0, 0, r * 0.075, '#d9982b')
   for (let i = 0; i < 22; i++) {
    const a = i * (pi * 2 / 22) + sin(time * 1.6 + i) * 0.04
    const sr = r * (0.19 + rand(i * 3 + seed) * 0.12) * stP, sx = cos(a) * sr, sy = sin(a) * sr
    line(0, 0, sx, sy, '#e5b23a', 1.05)
    c.fillStyle = i % 2 ? '#ffe985' : '#f7cb4f'; c.beginPath(); c.ellipse(sx, sy, 2.7, 1.8, a, 0, pi * 2); c.fill()
   }
   c.restore()
  }
 })
}

const drawBud = (x, y, ang, tL, tC) => {
 const lp = phase(tL, tL + 0.8), cp = phase(tC, tC + 1.0)
 if (lp <= 0.01) return
 local(x, y, ang, () => {
  c.scale(lp, lp)
  const d = 'M0 0C-18 -14 -20 -42 0 -54C20 -42 18 -14 0 0Z'
  if (cp > 0.01) {
   c.save(); c.globalAlpha = cp
   const g2 = c.createLinearGradient(0, 0, 0, -54)
   g2.addColorStop(0, '#a31c30'); g2.addColorStop(0.7, '#eb7c8a'); g2.addColorStop(1, '#fff3ee')
   path(d, g2); c.restore()
  }
  path(d, '#6b1c28', 1.15)
  path('M-10 4Q-22 -14 -16 -28Q-6 -14 0 2Q6 -14 16 -28Q22 -14 10 4Z', cp > 0.1 ? '#2e6a52' : '#3a342a')
  path('M-10 4Q-22 -14 -16 -28Q-6 -14 0 2Q6 -14 16 -28Q22 -14 10 4Z', '#1f3a2e', 1)
 })
}

drawPeony(460, 268, 110, 0.42, 1.80, '#961428', '#df5266', '#ffd2d5', 1)
drawPeony(238, 178, 76, 0.75, 2.15, '#b52840', '#ed7a8b', '#ffe2e4', 2)
drawPeony(664, 166, 70, 0.98, 2.42, '#c94f63', '#f2a2a8', '#fff4e8', 3)
drawBud(766, 134, 0.95, 1.12, 2.50)

// Beat 3: Painted Gongbi gilded & azurite butterflies fluttering in open silk negative space
const drawBfly = (bx, by, rot, sc, wCol, tCol, flT) => {
 local(bx, by, rot, () => {
  c.scale(sc, sc)
  const fl = 0.30 + 0.70 * Math.abs(cos(flT))
  for (const s of [-1, 1]) {
   c.save(); c.scale(s, fl)
   const wg = c.createRadialGradient(14, -12, 2, 18, -10, 32)
   wg.addColorStop(0, '#fff4cf'); wg.addColorStop(0.55, wCol); wg.addColorStop(1, tCol)
   path('M0 -2C14 -34 42 -28 38 -4C34 10 14 10 0 2Z', wg); path('M0 -2C14 -34 42 -28 38 -4C34 10 14 10 0 2Z', '#3e2614', 1.1)
   path('M0 2C14 8 28 24 18 30C8 34 2 18 0 6Z', wg); path('M0 2C14 8 28 24 18 30C8 34 2 18 0 6Z', '#3e2614', 1.0)
   dot(23, -11, 3.8, '#2c4a6b'); dot(23, -11, 1.6, '#fff4d4'); c.restore()
  }
  path('M0 -14L0 18', '#2b1b12', 2.4)
  path('M-1 -12Q-8 -24 -14 -26', '#2b1b12', 0.9); path('M1 -12Q8 -24 14 -26', '#2b1b12', 0.9)
 })
}
const bflyP = phase(3.0, 3.7)
if (bflyP > 0) {
 const ft = clamp((time - 3.0) / 3.0)
 c.save(); c.globalAlpha = bflyP
 drawBfly(742 - ft * 220 + sin(time * 2.2) * 20, 444 - ft * 62 + cos(time * 2.8) * 14, -0.35 + sin(time * 2.2) * 0.16, 1.24, '#eeb444', '#9e4e1c', time * 9.5)
 drawBfly(112 + ft * 165 + cos(time * 1.9) * 14, 294 - ft * 76 + sin(time * 2.6) * 14, 0.36 + cos(time * 2.0) * 0.14, 0.86, '#84bcd0', '#24526e', time * 11 + 1.2)
 c.restore()
}

// Delicate petal & gold-dust pollen drift
const polP = phase(3.4, 4.2)
if (polP > 0) {
 for (let i = 0; i < 14; i++) {
  const px = (120 + i * 64 + sin(time * 1.4 + i) * 28 + time * 16) % 940
  const py = (70 + i * 38 + time * (18 + (i % 3) * 8)) % 520
  c.save(); c.globalAlpha = polP * (0.35 + 0.35 * sin(time * 3 + i))
  if (i % 3 === 0) local(px, py, time + i, () => path('M-7 0Q0 -5 7 0Q0 4 -7 0Z', '#f2a8b2'))
  else dot(px, py, 1.8 + (i % 2), '#e6b84c')
  c.restore()
 }
}
c.restore()

// Slender-gold vertical inscription ("@{t3}") & twin vermilion seals
const title = '@{t3}'
for (let i = 0; i < title.length; i++) {
 const tp = phase(3.4 + i * 0.22, 3.9 + i * 0.22)
 if (tp <= 0.01) continue
 c.save(); c.globalAlpha = tp * 0.9; text(title[i], 876, 114 + i * 42, 30, '#362319', 'Songti SC', 700); c.restore()
}
const sP = phase(4.2, 4.65)
if (sP > 0) {
 const sc = 1.2 - 0.2 * sP
 local(876, 286, 0, () => {
  c.scale(sc, sc); c.globalAlpha = sP * 0.92
  box(-15, -15, 30, 30, '#bf2026', 2); frameBox(-12, -12, 24, 24, '#f3e5c8cc', 1)
  text('@{t4}', 0, 5, 16, '#f3e5c8', 'Songti SC', 700)
 })
 local(876, 326, 0, () => {
  c.scale(sc, sc); c.globalAlpha = sP * 0.85
  frameBox(-14, -14, 28, 28, '#bf2026', 1.8); text('@{t5}', 0, 5, 15, '#bf2026', 'Songti SC', 700)
 })
}
frameBox(16, 14, 928, 512, 'rgba(138,104,58,0.34)', 1.5)
frameBox(22, 20, 916, 500, 'rgba(138,104,58,0.16)', 0.9)
```

### Z3 · Freehand brushwork

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z3 · Expressive Xieyi splashed-ink gnarled winter plum with dry-brush Feibai bristles
const cache = (window.__cutroomZCache = window.__cutroomZCache || {})
if (!cache.z3Paper) {
 const off = document.createElement('canvas')
 off.width = 960; off.height = 540
 const g = off.getContext('2d')
 const bgG = g.createRadialGradient(460, 260, 40, 480, 270, 620)
 bgG.addColorStop(0, '#f0e6d0'); bgG.addColorStop(0.7, '#e6d8bc'); bgG.addColorStop(1, '#d9c7a4')
 g.fillStyle = bgG; g.fillRect(0, 0, 960, 540)
 for (let i = 0; i < 2800; i++) {
  const x = rand(i * 11 + 5) * 960, y = rand(i * 17 + 9) * 540, l = 3 + rand(i * 7) * 14, a = rand(i * 13) * pi
  g.strokeStyle = i % 3 === 0 ? 'rgba(255,250,236,0.14)' : 'rgba(92,74,48,0.08)'
  g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * l, y + sin(a) * l); g.stroke()
 }
 cache.z3Paper = off
}

const camZoom = 1.09 - 0.06 * phase(0.4, 2.8) - 0.03 * phase(3.5, 5.6)
const camX = 32 * (1 - phase(0.2, 2.4)) - 14 * phase(3.2, 5.8)
const camY = -18 * (1 - phase(0.2, 2.4)) + 10 * phase(3.2, 5.8)

bg('#e6d8bc')
c.save()
c.translate(480 + camX, 270 + camY); c.scale(camZoom, camZoom); c.translate(-480, -270)
c.drawImage(cache.z3Paper, 0, 0, 960, 540)

// Beat 1: Expressive splashed-ink atmosphere clouds (@{t1})
const splash = (x, y, r, col, p, sd) => {
 if (p <= 0.01) return
 c.save(); c.translate(x, y)
 for (let k = 0; k < 6; k++) {
  const ox = (rand(sd + k * 5) - 0.5) * r * 0.65, oy = (rand(sd + k * 9) - 0.5) * r * 0.55
  const rr = r * (0.45 + rand(sd + k * 13) * 0.55) * p
  const rg = c.createRadialGradient(ox, oy, rr * 0.1, ox, oy, rr)
  rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(24,30,36,0)')
  c.fillStyle = rg; c.beginPath(); c.ellipse(ox, oy, rr * 1.15, rr * 0.82, rand(sd + k) * 2, 0, pi * 2); c.fill()
 }
 c.restore()
}
splash(470, 310, 185, 'rgba(38,52,54,0.16)', phase(0.05, 1.5), 11)
splash(275, 410, 155, 'rgba(22,28,36,0.18)', phase(0.2, 1.8), 23)
splash(690, 220, 135, 'rgba(46,60,62,0.13)', phase(0.4, 2.0), 37)

// Bold expressive ink Taihu rock (@{t2})
const rockP = phase(0.15, 1.45)
if (rockP > 0.01) {
 c.save(); c.globalAlpha = rockP
 local(162, 508, 0, () => {
  c.scale(0.8 + 0.2 * rockP, 0.8 + 0.2 * rockP)
  path('M-150 48Q-112 -58 -22 -78Q66 -96 150 -18Q194 22 232 48Z', 'rgba(30,42,46,0.80)')
  path('M-96 48Q-48 -28 24 -38Q108 -48 164 48Z', 'rgba(18,24,30,0.90)')
  path('M-112 -24Q-26 -76 86 -52', '#141a20', 7)
  path('M-46 -46Q36 -72 132 -14', 'rgba(20,26,32,0.55)', 3.8)
  for (let i = 0; i < 9; i++) dot(-66 + i * 24, -56 + sin(i * 1.7) * 14, 4 + rand(i) * 3.5, '#12181ecc')
 })
 c.restore()
}

// Authentic dry-brush calligraphic stroke (@{t3})
const xieyiStroke = (d, p, w, col, sd) => {
 if (p <= 0.01) return
 pen(d, p, col, w)
 for (let k = -3; k <= 3; k++) {
  if (k === 0) continue
  const subP = clamp(p * (0.94 + rand(sd + k * 7) * 0.08))
  local(k * w * 0.14, k * w * 0.09, 0, () => {
   pen(d, subP, k % 2 === 0 ? 'rgba(26,32,40,0.44)' : 'rgba(235,223,198,0.42)', Math.max(1.1, w * 0.16))
  })
 }
}

// Dramatic gnarled S-curving plum trunk with angular Wu Changshuo elbow bends (@{t4})
const sBase = phase(0.10, 1.05), sMid = phase(0.75, 1.70), sTip = phase(1.25, 2.25)
const sForkA = phase(1.10, 2.35), sForkB = phase(1.45, 2.75), sTwig1 = phase(1.75, 2.95), sTwig2 = phase(1.95, 3.15)

xieyiStroke('M86 534C144 438 228 408 326 392C382 382 414 344 446 286', sBase, 24, '#151b22', 1)
xieyiStroke('M444 288C486 226 558 212 632 238C690 258 742 214 786 154', sMid, 14, '#1b222b', 2)
xieyiStroke('M784 156C818 118 854 102 894 96', sTip, 7.2, '#222b34', 3)
xieyiStroke('M348 384C312 308 296 226 244 164C224 138 206 112 192 84', sForkA, 11.5, '#1e2730', 4)
xieyiStroke('M536 226C608 262 678 322 764 358C804 374 836 378 866 372', sForkB, 8.8, '#233037', 5)
xieyiStroke('M474 252C504 188 534 142 562 92', sTwig1, 5.2, '#1d262e', 6)
xieyiStroke('M668 242C696 178 722 132 746 84', sTwig2, 4.6, '#233038', 7)

// Flying ink splatter droplets bursting off brush velocity
const splatP = phase(0.6, 1.75)
if (splatP > 0.01) {
 c.save(); c.globalAlpha = splatP
 for (let i = 0; i < 44; i++) {
  const f = rand(i * 11 + 3)
  dot(130 + f * 760 + (rand(i * 17) - 0.5) * 145, 455 - f * 340 + (rand(i * 23) - 0.5) * 135, 0.9 + rand(i * 29) * 3.8, i % 5 === 0 ? 'rgba(196,34,42,0.54)' : 'rgba(22,28,36,0.52)')
 }
 c.restore()
}

// Beat 2: Expressive Dianlu (@{t5}) vermilion plum blossoms & buds popping open along gnarled twigs
const drawPlum = (bx, by, r, t0, v, sd) => {
 const bp = phase(t0, t0 + 0.72)
 if (bp <= 0.01) return
 const sp = bp < 0.75 ? (bp / 0.75) * 1.12 : 1.12 - ((bp - 0.75) / 0.25) * 0.12
 local(bx, by, sd * 1.3 + sin(time * 1.5 + sd) * 0.07, () => {
  c.scale(sp, sp)
  const cM = v === 0 ? '#bd1c27' : v === 1 ? '#d43339' : '#9c1420', cH = v === 0 ? '#e3565b' : '#ee746e'
  if (v === 3) {
   dot(0, 0, r * 0.74, cM); dot(-r * 0.15, -r * 0.15, r * 0.34, cH)
   path('M' + (-r * 0.6) + ' ' + (r * 0.45) + 'Q0 ' + (r * 0.9) + ' ' + (r * 0.6) + ' ' + (r * 0.45), '#171d24', 2.2)
  } else {
   for (let k = 0; k < 5; k++) {
    const a = k * (pi * 2 / 5) + (rand(sd + k) - 0.5) * 0.14
    const px = cos(a) * r * 0.66, py = sin(a) * r * 0.66, pr = r * (0.48 + rand(sd + k * 3) * 0.14)
    const pg = c.createRadialGradient(px * 0.5, py * 0.5, pr * 0.1, px, py, pr)
    pg.addColorStop(0, cM); pg.addColorStop(0.75, cH); pg.addColorStop(1, cM); dot(px, py, pr, pg)
   }
   dot(0, 0, r * 0.22, '#181e24')
   for (let k = 0; k < 7; k++) {
    const sa = k * (pi * 2 / 7) + 0.3, sl = r * (0.52 + rand(sd + k * 5) * 0.26)
    line(0, 0, cos(sa) * sl, sin(sa) * sl, '#1b2026cc', 0.9); dot(cos(sa) * sl, sin(sa) * sl, 1.8, k % 2 ? '#f5cb5c' : '#1b2026')
   }
  }
 })
}
for (const [bx, by, br, bt, bv, bs] of [
 [428, 308, 22, 1.75, 0, 1], [486, 246, 19, 1.92, 1, 2], [556, 226, 24, 2.08, 0, 3],
 [628, 236, 19, 2.22, 2, 4], [704, 224, 22, 2.34, 1, 5], [776, 162, 18, 2.48, 0, 6],
 [844, 110, 15, 2.62, 1, 7], [888, 96, 11, 2.75, 3, 8], [326, 304, 19, 2.10, 1, 9],
 [284, 212, 22, 2.26, 0, 10], [234, 152, 17, 2.42, 2, 11], [198, 92, 11, 2.60, 3, 12],
 [512, 176, 18, 2.38, 1, 13], [556, 104, 12, 2.58, 3, 14], [696, 166, 17, 2.52, 0, 15],
 [742, 92, 11, 2.70, 3, 16], [622, 286, 18, 2.44, 2, 17], [712, 336, 21, 2.62, 0, 18],
 [796, 366, 16, 2.78, 1, 19], [854, 374, 12, 2.90, 3, 20],
]) drawPlum(bx, by, br, bt, bv, bs)

// Beat 3: Winter gust sweeping crimson plum petals diagonally
const gustP = phase(3.15, 3.95)
if (gustP > 0) {
 for (let i = 0; i < 24; i++) {
  const px = (940 - ((time - 2.5) * (95 + (i % 5) * 32) + i * 74) % 1040 + 1040) % 1040 - 40
  const py = (40 + ((time - 2.5) * (42 + (i % 4) * 14) + i * 51) % 520) + sin(time * 3.4 + i) * 18
  c.save(); c.globalAlpha = gustP * (0.46 + (i % 3) * 0.2)
  local(px, py, time * (2.2 + (i % 3)) + i * 1.1, () => {
   const s = 0.72 + (i % 3) * 0.28; c.scale(s, s)
   path('M-8 0C-5 -6 5 -6 8 0C5 5 -5 5 -8 0Z', i % 2 ? '#c9232d' : '#df464c')
  })
  c.restore()
 }
}
c.restore()

// Bold vertical calligraphic colophon ("@{t6}") & vermilion seals
const poem = '@{t6}'
for (let i = 0; i < poem.length; i++) {
 const cp = phase(3.35 + i * 0.24, 3.9 + i * 0.24)
 if (cp <= 0.01) continue
 c.save(); c.globalAlpha = cp * 0.94
 local(98, 114 + i * 50, i % 2 ? 0.04 : -0.04, () => {
  const sc = 1.12 - 0.12 * cp; c.scale(sc, sc); text(poem[i], 0, 12, 40, '#181e26', 'Songti SC', 800)
 })
 c.restore()
}
const sealP = phase(4.3, 4.75)
if (sealP > 0) {
 const st = 1.28 - 0.28 * sealP
 local(98, 336, -0.05, () => {
  c.scale(st, st); c.globalAlpha = sealP * 0.92
  box(-18, -18, 36, 36, '#be1e26', 3); frameBox(-14, -14, 28, 28, '#e8dcc0bb', 1.2)
  text('@{t7}', 0, 1, 14, '#e8dcc0', 'Songti SC', 800); text('@{t8}', 0, 14, 14, '#e8dcc0', 'Songti SC', 800)
 })
}
const cSealP = phase(4.55, 5.0)
if (cSealP > 0) {
 c.save(); c.globalAlpha = cSealP * 0.85
 local(898, 476, 0.04, () => {
  c.fillStyle = '#be1e26'; c.beginPath(); c.ellipse(0, 0, 13, 22, 0, 0, pi * 2); c.fill()
  text('@{t9}', 0, -2, 13, '#e8dcc0', 'Songti SC', 700); text('@{t10}', 0, 13, 13, '#e8dcc0', 'Songti SC', 700)
 })
 c.restore()
}
frameBox(14, 12, 932, 516, 'rgba(110,88,58,0.24)', 1.2)
```

### Z4 · Mountain and water

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z4 · Northern Song Blue-Green Shanshui Handscroll (@{t1} mineral peaks & pavilion)
const cache = (window.__cutroomZCache = window.__cutroomZCache || {})
if (!cache.z4Silk) {
 const off = document.createElement('canvas')
 off.width = 960; off.height = 540
 const g = off.getContext('2d')
 const skyG = g.createLinearGradient(0, 0, 0, 540)
 skyG.addColorStop(0, '#e3d5b2'); skyG.addColorStop(0.55, '#ece1c4'); skyG.addColorStop(1, '#dfd2b0')
 g.fillStyle = skyG; g.fillRect(0, 0, 960, 540)
 g.strokeStyle = 'rgba(132,108,68,0.06)'; g.lineWidth = 0.8
 for (let x = 0; x < 960; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 540); g.stroke() }
 for (let y = 0; y < 540; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(960, y); g.stroke() }
 for (let i = 0; i < 1600; i++) {
  g.fillStyle = i % 2 ? 'rgba(114,92,58,0.06)' : 'rgba(255,248,228,0.10)'
  g.fillRect(rand(i * 7) * 960, rand(i * 11 + 3) * 540, 2, 1)
 }
 cache.z4Silk = off
}

const panWorld = phase(0, 5.8) * 320
const camZoom = 1.08 - 0.08 * phase(1.8, 4.6) + 0.02 * phase(4.6, 6.0)

bg('#e6d9b8')
c.save()
c.translate(480, 270); c.scale(camZoom, camZoom); c.translate(-480, -270)
c.drawImage(cache.z4Silk, 0, 0, 960, 540)

// Luminous antique silk sun disc
const sunX = 744 - panWorld * 0.08, sunY = 104
shade(sunX, sunY, 118, '#fff7dcbb'); dot(sunX, sunY, 32, '#fffaf0')
ring(sunX, sunY, 37, 'rgba(232,196,120,0.35)', 1.5)

// Song angular mineral peak ridges: Azurite blue summits -> Malachite slopes -> Ochre foot + Cunfa shading
const drawRange = (baseY, maxH, freq, pOff, par, az, mal, och, goldR, hasWf) => {
 const shift = pOff + panWorld * par * 0.0054
 c.save()
 const pts = []
 for (let x = -80; x <= 1040; x += 7) {
  const s1 = sin(x * freq + shift), s2 = 0.56 * sin(x * freq * 2.25 + shift * 1.4), s3 = 0.28 * sin(x * freq * 4.8 + shift * 0.9)
  // Asymmetric triangular crag sculpting for authentic Northern Song peak sharpness
  const raw = Math.abs(s1 + s2 + s3) * 0.58
  const peak = Math.pow(Math.max(0.02, raw), 1.32) * maxH
  pts.push([x, baseY - peak])
 }
 c.beginPath(); c.moveTo(-80, 540)
 for (const [px, py] of pts) c.lineTo(px, py)
 c.lineTo(1040, 540); c.closePath()
 const mg = c.createLinearGradient(0, baseY - maxH * 1.25, 0, baseY + 55)
 mg.addColorStop(0, az); mg.addColorStop(0.38, mal); mg.addColorStop(0.76, och); mg.addColorStop(1, '#dfd2b0')
 c.fillStyle = mg; c.fill()
 // Shaded back-facets & Pi-Ma Cun (@{t2}) diagonal relief strokes
 c.strokeStyle = 'rgba(18,38,44,0.24)'; c.lineWidth = 1.05
 for (let i = 3; i < pts.length - 3; i += 3) {
  const [px, py] = pts[i]
  if (py < baseY - maxH * 0.24) {
   c.beginPath(); c.moveTo(px, py + 3); c.quadraticCurveTo(px - 10, py + 28, px - 24, Math.min(baseY + 14, py + 62)); c.stroke()
  }
 }
 if (goldR) {
  c.beginPath(); pts.forEach(([px, py], i) => (i === 0 ? c.moveTo(px, py) : c.lineTo(px, py)))
  c.strokeStyle = goldR; c.lineWidth = 1.9; c.stroke()
 }
 if (hasWf) {
  const wfX = 450 - panWorld * par * 0.55, wfY = baseY - maxH * 0.62, wfH = maxH * 0.72
  const wg = c.createLinearGradient(wfX, wfY, wfX, wfY + wfH)
  wg.addColorStop(0, 'rgba(248,242,226,0.90)'); wg.addColorStop(0.8, 'rgba(242,236,216,0.52)'); wg.addColorStop(1, 'rgba(242,236,216,0)')
  for (let k = -1; k <= 1; k++) {
   path('M' + (wfX + k * 3.5) + ' ' + wfY + 'Q' + (wfX + k * 4 + sin(time * 5 + k * 2) * 1.5) + ' ' + (wfY + wfH * 0.5) + ' ' + (wfX + k * 5.5) + ' ' + (wfY + wfH), wg, 2.3)
  }
  shade(wfX, wfY + wfH - 6, 36, '#f4ecd8aa')
 }
 c.restore()
}

drawRange(248, 134, 0.0044, 0.7, 0.18, '#557e8a', '#7da08e', '#c9b489', 'rgba(232,206,136,0.45)', false)
for (let i = 0; i < 6; i++) {
 const mx = ((i * 210 + time * 12 - panWorld * 0.25) % 1260 + 1260) % 1260 - 150
 shade(mx, 256 + sin(i * 1.6) * 14, 120, '#f2e8ce99')
}
drawRange(296, 162, 0.0056, 2.1, 0.44, '#1e5474', '#39846c', '#c69e63', 'rgba(234,198,112,0.75)', true)
for (let i = 0; i < 6; i++) {
 const mx = ((i * 230 + time * 20 - panWorld * 0.50) % 1300 + 1300) % 1300 - 160, my = 312 + cos(i * 2.1) * 15
 const cg = c.createRadialGradient(mx, my, 10, mx, my, 130)
 cg.addColorStop(0, 'rgba(246,238,214,0.78)'); cg.addColorStop(1, 'rgba(246,238,214,0)')
 c.fillStyle = cg; c.beginPath(); c.ellipse(mx, my, 155, 36, 0, 0, pi * 2); c.fill()
}
drawRange(356, 154, 0.0068, 3.8, 0.74, '#144162', '#266b56', '#b8884f', 'rgba(236,195,98,0.88)', false)

// Shimmering silk river with Song water-ripple lines (@{t3})
const rivY = 382
const rivG = c.createLinearGradient(0, rivY, 0, 540)
rivG.addColorStop(0, '#c8d2bf'); rivG.addColorStop(0.45, '#a8beae'); rivG.addColorStop(1, '#85a398')
box(-60, rivY, 1080, 180, rivG)
for (let r = 0; r < 9; r++) {
 c.beginPath(); const ry = rivY + 12 + r * 16
 for (let x = -40; x <= 1000; x += 10) {
  const y = ry + sin(x * 0.036 + time * 1.9 + r * 1.1) * (1.8 + r * 0.18)
  if (x === -40) c.moveTo(x, y); else c.lineTo(x, y)
 }
 c.strokeStyle = r % 2 === 0 ? 'rgba(34,76,82,0.22)' : 'rgba(244,236,214,0.34)'; c.lineWidth = 1.25; c.stroke()
}

// Foreground right crag + Song double-eave red-pillar pavilion (@{t4}) gliding into hero focus
const cragX = 968 - panWorld * 0.74
local(cragX, 0, 0, () => {
 const cg = c.createLinearGradient(-220, 290, 140, 460)
 cg.addColorStop(0, '#1f5a54'); cg.addColorStop(0.55, '#2b4b43'); cg.addColorStop(1, '#7a5c3c')
 path('M-228 456Q-166 334 -68 310Q38 286 142 332L180 468H-228Z', cg)
 path('M-228 456Q-166 334 -68 310Q38 286 142 332', '#d9b566', 2)
 for (let s = 0; s < 5; s++) box(-138 - s * 10, 344 + s * 11, 24, 5, '#c9ab78', 1)
 local(-48, 308, 0, () => {
  box(-46, -8, 92, 10, '#cbb489', 1.5); line(-44, -8, 44, -8, '#543c28', 1.5)
  for (let rx = -38; rx <= 38; rx += 12) line(rx, -8, rx, -19, '#8c2a24', 1.5)
  line(-40, -19, 40, -19, '#8c2a24', 1.8)
  for (const cx of [-30, -11, 11, 30]) line(cx, -8, cx, -46, '#9c2620', 3.4)
  shade(0, -34, 16, '#ffdc7888'); dot(0, -34, 3.6, '#ffdf78')
  path('M-64 -42Q-26 -46 0 -58Q26 -46 64 -42Q38 -36 0 -38Q-38 -36 -64 -42Z', '#1b2c36')
  path('M-64 -42Q0 -54 64 -42', '#d9b462', 1.5)
  box(-22, -62, 44, 10, '#7a221d')
  path('M-46 -58Q-18 -64 0 -86Q18 -64 46 -58Q20 -53 0 -54Q-20 -53 -46 -58Z', '#16252f')
  path('M-46 -58Q0 -76 46 -58', '#e5be6a', 1.4)
  line(0, -86, 0, -98, '#e8c166', 2); dot(0, -94, 3.2, '#f5d47a')
 })
 const drawPine = (px, py, sc, lean) => {
  local(px, py, lean + sin(time * 1.1 + px) * 0.018, () => {
   c.scale(sc, sc)
   path('M0 0Q-14 -30 6 -66Q16 -84 2 -104M-4 -38Q-32 -44 -52 -56M4 -58Q28 -66 48 -62', '#33241c', 5.2)
   for (const [lx, ly, rx, ry] of [[-50, -58, 28, 11], [-18, -72, 24, 10], [8, -104, 34, 13], [44, -66, 26, 10], [22, -84, 22, 9]]) {
    c.fillStyle = '#1b473a'; c.beginPath(); c.ellipse(lx, ly, rx, ry, 0, 0, pi * 2); c.fill()
    c.fillStyle = '#3c7a62'; c.beginPath(); c.ellipse(lx, ly - 3, rx * 0.72, ry * 0.56, 0, 0, pi * 2); c.fill()
   }
  })
 }
 drawPine(44, 314, 1.05, 0.04); drawPine(-146, 360, 0.76, -0.14)
})

// Left opening reed bank
local(86 - panWorld * 0.80, 468, 0, () => {
 path('M-180 90Q-80 -22 42 -12Q128 -4 196 76Z', '#274c45')
 path('M-180 90Q-80 -22 42 -12Q128 -4 196 76', '#c9a65e', 1.6)
 for (let i = 0; i < 7; i++) {
  const rx = -30 + i * 24, rh = 34 + (i % 3) * 14
  path('M' + rx + ' 0Q' + (rx + sin(time * 2 + i) * 7) + ' ' + (-rh * 0.5) + ' ' + (rx + 8 + sin(time * 2 + i) * 12) + ' ' + (-rh), '#1b3832', 1.8)
 }
})

// Solitary wooden skiff (@{t5}) rowing smoothly across river
const bx = 92 + phase(0.45, 5.95) * 465, by = 456 + sin(time * 2.1) * 3.2
local(bx, by, sin(time * 2.1) * 0.025, () => {
 c.save(); c.globalAlpha = 0.24; path('M-58 8Q0 22 62 6L44 18H-46Z', '#1e3c42'); c.restore()
 path('M-60 -2Q0 16 64 -4L44 12H-44Z', '#261e1a'); path('M-54 2Q0 12 56 0', '#b88e56', 1.4)
 path('M-18 -1Q-2 -30 22 -1Z', '#7c6244'); path('M-18 -1Q-2 -30 22 -1', '#2c221b', 1.5)
 path('M-34 -1L-29 -24L-21 -1Z', '#e8dec4'); path('M-34 -1L-29 -24L-21 -1', '#2a221c', 1.2)
 path('M-40 -23L-28 -33L-16 -23Z', '#b58d4e')
 line(-26, -15, -6 + sin(time * 3.8) * 11, 22, '#2a221c', 2.0)
 for (let w = 0; w < 3; w++) line(-64 - w * 22, 6 + w * 2, -88 - w * 26, 6 + w * 2, 'rgba(244,238,220,0.48)', 1.2)
})

// Distant cranes gliding across sky
const drawCrane = (cx, cy, sc, ph) => {
 local(cx, cy, -0.06, () => {
  c.scale(sc, sc); const lift = sin(ph) * 9
  path('M-18 ' + (-6 + lift) + 'Q-6 ' + (-12 + lift * 0.5) + ' 0 0Q8 ' + (-12 + lift * 0.5) + ' 20 ' + (-5 + lift), '#22363e', 2.4)
  dot(3, -1, 1.8, '#c42428')
 })
}
const crX = 165 + u * 315
drawCrane(crX, 118 - sin(u * pi) * 18, 0.78, time * 5.8)
drawCrane(crX + 38, 134 - sin(u * pi) * 14, 0.64, time * 5.8 + 1.1)
drawCrane(crX - 32, 138 - sin(u * pi) * 12, 0.56, time * 5.8 + 2.2)
c.restore()

// Vertical title ("@{t6}") & vermilion seal
const title = '@{t6}'
for (let i = 0; i < title.length; i++) {
 const tp = phase(3.05 + i * 0.24, 3.6 + i * 0.24)
 if (tp <= 0.01) continue
 c.save(); c.globalAlpha = tp * 0.92; text(title[i], 82, 98 + i * 38, 28, '#1a323d', 'Songti SC', 700); c.restore()
}
const sP = phase(4.05, 4.5)
if (sP > 0) {
 const sc = 1.2 - 0.2 * sP
 local(82, 260, 0, () => {
  c.scale(sc, sc); c.globalAlpha = sP * 0.9
  box(-14, -14, 28, 28, '#c22026', 2); frameBox(-11, -11, 22, 22, '#f0e6ccbb', 1)
  text('@{t7}', 0, -1, 11, '#f0e6cc', 'Songti SC', 700); text('@{t8}', 0, 10, 11, '#f0e6cc', 'Songti SC', 700)
 })
}
box(0, 0, 960, 10, '#cbb486'); box(0, 530, 960, 10, '#cbb486')
line(0, 10, 960, 10, '#8c6d3e', 1.4); line(0, 530, 960, 530, '#8c6d3e', 1.4)
```

### Z5 · Paper cutting

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z5 · Authentic 3-color Chinese Window Papercut (#F1E8D4 paper, #C8102E red, #8F0B22 deep red)
// True destination-out cutouts, zero gold/gradients/glows, and cast paper drop shadows
const PAPER = '#F1E8D4', RED = '#C8102E', DARK = '#8F0B22'
const cache = (window.__cutroomZCache = window.__cutroomZCache || {})

const mulberry32 = (seed) => {
 let a = seed >>> 0
 return () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t0 = Math.imul(a ^ (a >>> 15), 1 | a)
  t0 = (t0 + Math.imul(t0 ^ (t0 >>> 7), 61 | t0)) ^ t0
  return ((t0 ^ (t0 >>> 14)) >>> 0) / 4294967296
 }
}
const cutDrop = (g, y0, y1, w) => {
 const d = y0 - y1
 g.beginPath(); g.moveTo(0, y0)
 g.bezierCurveTo(w, y0 - d * 0.25, w * 0.9, y1 + d * 0.35, 0, y1)
 g.bezierCurveTo(-w * 0.9, y1 + d * 0.35, -w, y0 - d * 0.25, 0, y0); g.fill()
}
const symRing = (g, n, fn) => {
 for (let i = 0; i < n; i++) { g.save(); g.rotate((i * pi * 2) / n); fn(g, i); g.restore() }
}

if (!cache.z5Paper) {
 const off = document.createElement('canvas'); off.width = 1920; off.height = 1080
 const g = off.getContext('2d'); g.fillStyle = PAPER; g.fillRect(0, 0, 1920, 1080)
 const rnd = mulberry32(20260518); g.lineCap = 'round'
 for (let i = 0; i < 2000; i++) {
  const x = rnd() * 1920, y = rnd() * 1080, len = 8 + rnd() * 26, ang = rnd() * pi * 2, al = 0.05 + rnd() * 0.06
  g.strokeStyle = i % 2 === 0 ? 'rgba(185,169,138,' + al.toFixed(3) + ')' : 'rgba(255,250,240,' + al.toFixed(3) + ')'
  g.lineWidth = 1.1 + rnd() * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(ang) * len, y + sin(ang) * len); g.stroke()
 }
 cache.z5Paper = off
}
if (!cache.z5Base) { cache.z5Base = document.createElement('canvas'); cache.z5Base.width = 1080; cache.z5Base.height = 1080 }
if (!cache.z5Top) { cache.z5Top = document.createElement('canvas'); cache.z5Top.width = 1080; cache.z5Top.height = 1080 }
if (!cache.z5Corner) { cache.z5Corner = document.createElement('canvas'); cache.z5Corner.width = 300; cache.z5Corner.height = 300 }

const pBase = phase(0.0, 1.1), pTop = phase(0.32, 1.48), pCorner = phase(0.60, 1.95)
const r48Base = phase(1.00, 1.72), r48Top = phase(1.30, 2.00), r24Drop = phase(1.58, 2.34)
const r12Big = phase(1.85, 2.72), r12Dia = phase(2.22, 2.98), r12Dot = phase(2.52, 3.24)
const r12In = phase(2.82, 3.56), rCenter = phase(3.18, 3.84), pChar = phase(3.70, 4.32)

const introRot = -0.34 * (1 - phase(0.4, 3.8))
const breezeAng = sin((time - 3.6) * 2.1) * 0.085 * phase(3.6, 4.5)
const totalRot = introRot + breezeAng
const breathScale = 1 + 0.022 * sin(time * 2.3) * phase(3.8, 4.8)

// layerBase: deep crimson #8F0B22 outer scalloped rim
const gb = cache.z5Base.getContext('2d')
gb.setTransform(1, 0, 0, 1, 0, 0); gb.clearRect(0, 0, 1080, 1080)
if (pBase > 0.01) {
 gb.save(); gb.translate(540, 540); gb.fillStyle = DARK
 gb.beginPath(); gb.arc(0, 0, 452 * pBase, 0, pi * 2); gb.fill()
 gb.globalCompositeOperation = 'destination-out'
 if (r48Base > 0.01) symRing(gb, 48, (ctx) => { ctx.beginPath(); ctx.arc(0, -428 * pBase, 10 * r48Base, 0, pi * 2); ctx.fill() })
 if (pTop > 0.15) { gb.beginPath(); gb.arc(0, 0, 400 * pBase * clamp((pTop - 0.15) / 0.85), 0, pi * 2); gb.fill() }
 gb.restore()
}

// layerTop: bright crimson #C8102E with 7 concentric destination-out cutout rings & carved "@{t1}"
const gt = cache.z5Top.getContext('2d')
gt.setTransform(1, 0, 0, 1, 0, 0); gt.clearRect(0, 0, 1080, 1080)
if (pTop > 0.01) {
 gt.save(); gt.translate(540, 540); gt.fillStyle = RED
 gt.beginPath(); gt.arc(0, 0, 404 * pTop, 0, pi * 2); gt.fill()
 gt.globalCompositeOperation = 'destination-out'
 if (r48Top > 0.01) symRing(gt, 48, (ctx) => { ctx.beginPath(); ctx.arc(0, -378, 9 * r48Top, 0, pi * 2); ctx.fill() })
 if (r24Drop > 0.01) { const h = 34 * r24Drop; symRing(gt, 24, (ctx) => cutDrop(ctx, -308 - h, -308 + h, 22 * r24Drop)) }
 if (r12Big > 0.01) { const h = 85 * r12Big; symRing(gt, 12, (ctx) => cutDrop(ctx, -159 - h, -159 + h, 50 * r12Big)) }
 if (r12Dia > 0.01) {
  const dw = 16 * r12Dia, dh = 24 * r12Dia
  symRing(gt, 12, (ctx) => {
   ctx.rotate(pi / 12); ctx.beginPath()
   ctx.moveTo(0, -226 - dh); ctx.lineTo(dw, -226); ctx.lineTo(0, -226 + dh); ctx.lineTo(-dw, -226); ctx.closePath(); ctx.fill()
  })
 }
 if (r12Dot > 0.01) symRing(gt, 12, (ctx) => { ctx.rotate(pi / 12); ctx.beginPath(); ctx.arc(0, -170, 12 * r12Dot, 0, pi * 2); ctx.fill() })
 if (r12In > 0.01) { const h = 35 * r12In; symRing(gt, 12, (ctx) => cutDrop(ctx, -113 + h, -113 - h, 26 * r12In)) }
 if (rCenter > 0.01) { gt.beginPath(); gt.arc(0, 0, 66 * rCenter, 0, pi * 2); gt.fill() }
 if (rCenter > 0.25) {
  const discP = clamp((rCenter - 0.25) / 0.75)
  gt.globalCompositeOperation = 'source-over'; gt.fillStyle = RED
  // 12 slender artisanal crimson radial bridges joining inner medallion cleanly
  symRing(gt, 12, (ctx) => { ctx.rotate(pi / 12); ctx.fillRect(-2.4, -70, 4.8, 28) })
  gt.beginPath(); gt.arc(0, 0, 48 * discP, 0, pi * 2); gt.fill()
  if (pChar > 0.01) {
   const chS = 1.18 - 0.18 * pChar
   gt.globalCompositeOperation = 'destination-out'
   gt.save(); gt.scale(chS, chS)
   gt.font = '900 72px "Songti SC", "PingFang SC", serif'; gt.textAlign = 'center'; gt.textBaseline = 'middle'
   gt.fillText('@{t1}', 0, 4); gt.restore()
  }
 }
 gt.restore()
}

// Quarter-circle corner papercut (R=250, 9 arc holes, 4 drops, R=58 circular window)
const gc = cache.z5Corner.getContext('2d')
gc.setTransform(1, 0, 0, 1, 0, 0); gc.clearRect(0, 0, 300, 300)
const cCut = phase(1.55, 2.95)
if (pCorner > 0.01) {
 const cr = 250 * pCorner
 gc.save(); gc.fillStyle = RED
 gc.beginPath(); gc.moveTo(0, 0); gc.arc(0, 0, cr, 0, pi / 2); gc.closePath(); gc.fill()
 gc.globalCompositeOperation = 'destination-out'
 if (cCut > 0.01) {
  for (let i = 0; i < 9; i++) {
   const a = (i + 0.5) * (pi / 18)
   gc.beginPath(); gc.arc(cos(a) * (cr - 22), sin(a) * (cr - 22), 7 * cCut, 0, pi * 2); gc.fill()
  }
  const cd = clamp((cCut - 0.2) / 0.8)
  if (cd > 0.01) {
   for (let i = 0; i < 4; i++) { gc.save(); gc.rotate((i + 0.5) * (pi / 8) + pi / 2); cutDrop(gc, -196, -104, 18 * cd); gc.restore() }
  }
  const cw = clamp((cCut - 0.4) / 0.6)
  if (cw > 0.01) { gc.beginPath(); gc.arc(0, 0, 58 * cw, 0, pi * 2); gc.fill() }
 }
 gc.restore()
}

bg(PAPER)
c.drawImage(cache.z5Paper, 0, 0, 960, 540)
const shX = 2.5 + sin((time - 3.6) * 2.1) * 1.4 * phase(3.6, 4.5)
const shY = 4.5 + cos((time - 3.6) * 2.1) * 1.0 * phase(3.6, 4.5)
const applyShadow = () => { c.shadowColor = 'rgba(70,12,12,0.38)'; c.shadowBlur = 8; c.shadowOffsetX = shX; c.shadowOffsetY = shY }

c.save(); c.translate(480, 270); c.rotate(totalRot); c.scale(breathScale, breathScale)
applyShadow()
c.drawImage(cache.z5Base, -270, -270, 540, 540)
c.drawImage(cache.z5Top, -270, -270, 540, 540)
c.restore()

const cornerS = 1 + 0.028 * sin(time * 2.0 + 0.8) * phase(3.6, 4.6)
for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [960, 0, -1, 1], [0, 540, 1, -1], [960, 540, -1, -1]]) {
 c.save(); applyShadow(); c.translate(cx, cy); c.scale(sx * cornerS, sy * cornerS)
 c.drawImage(cache.z5Corner, 0, 0, 150, 150); c.restore()
}
```

### Z6 · New Year prints

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z6 · Festive Yangliuqing / Taohuawu New Year Woodblock Print (@{t1})
const cache = (window.__cutroomZCache = window.__cutroomZCache || {})
if (!cache.z6Ground) {
 const off = document.createElement('canvas'); off.width = 960; off.height = 540
 const g = off.getContext('2d')
 const rg = g.createRadialGradient(480, 270, 40, 480, 270, 580)
 rg.addColorStop(0, '#ce242a'); rg.addColorStop(0.58, '#b21920'); rg.addColorStop(1, '#7d0e14')
 g.fillStyle = rg; g.fillRect(0, 0, 960, 540)
 for (let i = 0; i < 2200; i++) {
  g.fillStyle = i % 3 === 0 ? 'rgba(255,232,168,0.055)' : 'rgba(66,6,10,0.08)'
  g.fillRect(rand(i * 7 + 2) * 960, rand(i * 11 + 5) * 540, 6 + rand(i * 13) * 26, 1.1)
 }
 cache.z6Ground = off
}

const gold = '#f5c758', goldHi = '#ffea9c', goldDeep = '#c48d28', redDark = '#871016', redBright = '#e0262c'
const camZoom = 1.06 - 0.06 * phase(0.5, 3.2) + 0.015 * phase(4.2, 5.8)

bg('#8f1218')
c.save(); c.translate(480, 270); c.scale(camZoom, camZoom); c.translate(-480, -270)
c.drawImage(cache.z6Ground, 0, 0, 960, 540)

// Radiating auspicious golden sun-rays
const rayP = phase(0.05, 1.35)
local(480, 270, time * 0.14, () => {
 c.globalAlpha = rayP
 for (let i = 0; i < 32; i++) {
  local(0, 0, i * (pi / 16), () => {
   const rL = (i % 2 === 0 ? 440 : 340) * rayP
   path('M58 -4L' + rL + ' -15V15L58 4Z', i % 2 === 0 ? 'rgba(245,199,88,0.14)' : 'rgba(255,234,156,0.07)')
  })
 }
 c.globalAlpha = 1
})

// Gilded woodblock outer frame with corner Ruyi scrolls
c.save(); c.globalAlpha = phase(0.1, 1.0)
frameBox(22, 18, 916, 504, gold, 3.2); frameBox(31, 27, 898, 486, 'rgba(245,199,88,0.62)', 1.3)
for (const [cx, cy, sx, sy] of [[22, 18, 1, 1], [938, 18, -1, 1], [22, 522, 1, -1], [938, 522, -1, -1]]) {
 local(cx, cy, 0, () => { c.scale(sx, sy); path('M0 0H42V11H11V42H0Z', gold); path('M16 16H36V23H23V36H16Z', goldHi); dot(32, 32, 3.2, gold) })
}
c.restore()

// Symmetrical hanging palace lanterns (@{t2})
const lantDrop = phase(0.08, 1.25)
for (const [lx, side] of [[202, -1], [758, 1]]) {
 const ly = 18 - (1 - lantDrop) * 115, sway = sin(time * 2.2 + side * 1.1) * 0.085
 local(lx, ly, sway, () => {
  line(0, 0, 0, 44, gold, 2.6)
  local(0, 26, pi / 4, () => { box(-7, -7, 14, 14, redBright, 2); frameBox(-7, -7, 14, 14, gold, 1.5) })
  path('M-26 42H26L20 52H-20Z', gold); box(-22, 40, 44, 6, goldDeep, 2)
  c.save(); c.shadowColor = '#ffcf54'; c.shadowBlur = 22
  const lg = c.createRadialGradient(0, 92, 8, 0, 96, 54)
  lg.addColorStop(0, '#ffdf75'); lg.addColorStop(0.45, '#f0342e'); lg.addColorStop(1, '#9c1018')
  c.fillStyle = lg; c.beginPath(); c.ellipse(0, 96, 46, 48, 0, 0, pi * 2); c.fill(); c.restore()
  c.strokeStyle = gold; c.lineWidth = 1.9
  c.beginPath(); c.ellipse(0, 96, 46, 48, 0, 0, pi * 2); c.stroke()
  c.beginPath(); c.ellipse(0, 96, 26, 48, 0, 0, pi * 2); c.stroke()
  c.beginPath(); c.ellipse(0, 96, 10, 48, 0, 0, pi * 2); c.stroke()
  line(-44, 96, 44, 96, 'rgba(255,234,156,0.55)', 1.2)
  path('M-20 142H20L26 152H-26Z', gold); dot(0, 158, 5, goldHi)
  for (let k = -3; k <= 3; k++) {
   const tx = k * 4.5 + sin(time * 3.4 + k * 0.4 + side) * 7
   path('M' + (k * 2.2) + ' 160Q' + (k * 3.5 + tx * 0.4) + ' 184 ' + tx + ' 206', k % 2 ? gold : goldHi, 1.8)
  }
 })
}

// Top horizontal scroll (@{t3}: "@{t4}") unfurling from center
const topP = phase(0.55, 1.85)
if (topP > 0.01) {
 const hw = 132 * topP
 box(480 - hw, 38, hw * 2, 44, redDark, 3); frameBox(480 - hw, 38, hw * 2, 44, gold, 2.2)
 box(480 - hw - 8, 33, 8, 54, goldDeep, 3); box(480 + hw, 33, 8, 54, goldDeep, 3)
 if (topP > 0.35) {
  c.save(); c.beginPath(); c.rect(480 - hw + 6, 38, Math.max(0, hw * 2 - 12), 44); c.clip()
  for (let i = 0; i < 4; i++) text('@{t4}'[i], 480 + (i - 1.5) * 58, 70, 26, goldHi, 'Songti SC', 800)
  c.restore()
 }
}

// Vertical Spring Festival couplet scrolls (@{t5}) unrolling smoothly with clean clearance above clouds
const coupP = phase(1.25, 2.95)
for (const [cx, words] of [[84, '@{t6}'], [876, '@{t7}']]) {
 if (coupP <= 0.01) continue
 const topY = 148, curH = 282 * coupP
 box(cx - 38, topY - 7, 76, 9, goldDeep, 3); dot(cx - 38, topY - 2.5, 4.5, gold); dot(cx + 38, topY - 2.5, 4.5, gold)
 box(cx - 30, topY, 60, curH, redDark, 2); frameBox(cx - 30, topY, 60, curH, gold, 2.4)
 frameBox(cx - 25, topY + 5, 50, Math.max(0, curH - 10), 'rgba(245,199,88,0.45)', 1)
 box(cx - 38, topY + curH - 2, 76, 9, goldDeep, 3); dot(cx - 38, topY + curH + 2.5, 4.5, gold); dot(cx + 38, topY + curH + 2.5, 4.5, gold)
 c.save(); c.beginPath(); c.rect(cx - 28, topY, 56, curH); c.clip()
 for (let i = 0; i < 4; i++) text(words[i], cx, topY + 54 + i * 65, 36, goldHi, 'Songti SC', 800)
 c.restore()
}

// Auspicious Xiangyun cloud border billowing across bottom
const cloudP = phase(1.75, 3.25)
if (cloudP > 0.01) {
 for (const [x, y, s, dir] of [[218, 474, 1.0, 1], [346, 492, 0.90, -1], [480, 484, 1.14, 1], [614, 492, 0.90, -1], [742, 474, 1.0, 1]]) {
  local(x + sin(time * 1.4 + x * 0.02) * 10 * dir, y + (1 - cloudP) * 56, 0, () => {
   c.scale(s, s)
   const d = 'M-64 14C-64 -6 -42 -16 -26 -4C-20 -24 8 -28 22 -12C38 -22 64 -10 62 12C60 22 46 22 36 18H-48C-58 20 -64 18 -64 14Z'
   path(d, '#a3151c'); path(d, gold, 2.4)
   path('M-40 6Q-32 -6 -22 4', gold, 1.8); path('M-6 2Q4 -12 16 2', gold, 1.8); path('M28 6Q38 -4 46 6', gold, 1.8)
  })
 }
}

// Central 16-petal gilded lotus rosette & embossed imperial "@{t8}" Doufang medallion
const rosP = phase(1.20, 2.85), fuP = phase(3.15, 4.10)
local(480, 276, 0, () => {
 if (rosP > 0.01) {
  local(0, 0, time * 0.16, () => {
   c.scale(rosP, rosP)
   for (let i = 0; i < 16; i++) {
    local(0, 0, i * (pi / 8), () => {
     const pg = c.createLinearGradient(0, -60, 0, -176)
     pg.addColorStop(0, goldDeep); pg.addColorStop(0.55, gold); pg.addColorStop(1, goldHi)
     path('M0 -50Q-26 -112 0 -176Q26 -112 0 -50Z', pg); path('M0 -50Q-26 -112 0 -176Q26 -112 0 -50Z', redDark, 1.4)
    })
   }
   ring(0, 0, 182, gold, 2.8); ring(0, 0, 190, 'rgba(255,234,156,0.55)', 1.2)
  })
 }
 if (fuP > 0.01) {
  const st = fuP < 0.7 ? (fuP / 0.7) * 1.12 : 1.12 - ((fuP - 0.7) / 0.3) * 0.12
  c.save(); c.scale(st, st)
  c.save(); c.shadowColor = 'rgba(42,4,8,0.55)'; c.shadowBlur = 18; c.shadowOffsetY = 6
  local(0, 0, pi / 4, () => {
   box(-96, -96, 192, 192, redDark, 7); frameBox(-88, -88, 176, 176, gold, 3.6); frameBox(-79, -79, 158, 158, goldHi, 1.4)
   for (const [kx, ky] of [[-70, -70], [70, -70], [-70, 70], [70, 70]]) dot(kx, ky, 4.5, gold)
  })
  c.restore()
  c.save(); c.shadowColor = '#5e0a0f'; c.shadowOffsetY = 4; c.shadowBlur = 6
  const fg = c.createLinearGradient(-56, -64, 56, 64), sw = clamp((time - 3.9) / 1.8)
  fg.addColorStop(0, goldDeep); fg.addColorStop(clamp(sw - 0.18), gold); fg.addColorStop(clamp(sw), '#fff8d4'); fg.addColorStop(clamp(sw + 0.18), gold); fg.addColorStop(1, goldDeep)
  text('@{t8}', 0, 42, 122, fg, 'Songti SC', 900); c.restore(); c.restore()
 }
})

// Festive drifting gold-leaf confetti, plum blossoms & sparkler bursts
const festP = phase(3.3, 4.0)
if (festP > 0) {
 for (let i = 0; i < 28; i++) {
  const fx = (rand(i * 11 + 3) * 920 + 20 + sin(time * 2.1 + i) * 32 + 960) % 960
  const fy = (rand(i * 17 + 7) * 520 + time * (48 + (i % 4) * 18)) % 540
  c.save(); c.globalAlpha = festP * (0.48 + 0.42 * Math.abs(cos(time * 3 + i)))
  local(fx, fy, time * (2.5 + (i % 3)) + i, () => {
   if (i % 3 === 0) path('M0 -6L5 0L0 6L-5 0Z', goldHi)
   else if (i % 3 === 1) { for (let k = 0; k < 5; k++) dot(cos(k * pi * 2 / 5) * 4.5, sin(k * pi * 2 / 5) * 4.5, 3, '#fff0c4'); dot(0, 0, 2, gold) }
   else dot(0, 0, 2.5, goldHi)
  })
  c.restore()
 }
 for (const [sx, sy, off] of [[292, 134, 0], [668, 134, 1.4], [312, 392, 2.6], [648, 392, 3.8]]) {
  const sp = (time * 0.9 + off) % 1
  c.save(); c.globalAlpha = festP * (1 - sp) * 0.65
  for (let k = 0; k < 8; k++) {
   const a = k * pi / 4 + off
   line(sx + cos(a) * (6 + sp * 14), sy + sin(a) * (6 + sp * 14), sx + cos(a) * (12 + sp * 32), sy + sin(a) * (12 + sp * 32), goldHi, 1.8)
  }
  c.restore()
 }
}
c.restore()
```

### Z7 · Shadow puppetry

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z7 · Authentic Shaanxi Backlit Translucent Shadow Puppetry Theatre (@{t1})
const cache = (window.__cutroomZCache = window.__cutroomZCache || {})
if (!cache.z7Screen) {
 const off = document.createElement('canvas'); off.width = 960; off.height = 540
 const g = off.getContext('2d')
 for (let i = 0; i < 2200; i++) {
  const x = rand(i * 7 + 3) * 960, y = rand(i * 13 + 7) * 540, l = 5 + rand(i * 17) * 16, a = rand(i * 19) * pi
  g.strokeStyle = i % 2 ? 'rgba(98,42,14,0.065)' : 'rgba(255,244,196,0.085)'
  g.lineWidth = 0.85; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * l, y + sin(a) * l); g.stroke()
 }
 cache.z7Screen = off
}

const lampOn = 0.48 + 0.52 * phase(0, 1.0)
const flicker = 1 + sin(time * 7.5) * 0.025 + cos(time * 13.2) * 0.015
const glowG = c.createRadialGradient(480 + sin(time * 1.4) * 18, 258 + cos(time * 1.9) * 10, 18, 480, 265, 490)
glowG.addColorStop(0, '#fff7cb'); glowG.addColorStop(0.36, '#f6be62'); glowG.addColorStop(0.72, '#c46026'); glowG.addColorStop(1, '#3d150b')
bg('#240c06')
c.save(); c.globalAlpha = clamp(lampOn * flicker)
bg(glowG); c.drawImage(cache.z7Screen, 0, 0, 960, 540)
c.restore()

// Translucent carved shadow-stage cloud scrolls & stage floor mound
c.save(); c.globalAlpha = phase(0.2, 1.4) * 0.48
for (const [cx, cy, sc] of [[204, 130, 0.95], [762, 126, 1.05], [648, 174, 0.68]]) {
 local(cx + sin(time * 0.9 + cx) * 14, cy, 0, () => {
  c.scale(sc, sc)
  path('M-64 8C-64 -10 -42 -18 -26 -6C-18 -26 10 -28 24 -12C40 -22 64 -10 62 10H-64Z', '#4d1f10')
  path('M-44 2Q-34 -8 -24 2', '#f7c56a', 2.2); path('M-6 -2Q6 -14 18 -2', '#f7c56a', 2.2); path('M30 2Q40 -6 48 2', '#f7c56a', 2.2)
 })
}
// Traditional openwork carved shadow pine crag framing stage right
local(812, 466, 0, () => {
 path('M-76 26Q-36 -38 22 -48Q72 -56 106 26Z', '#3b150b')
 path('M18 -40Q-4 -104 28 -166M6 -104Q-42 -118 -72 -106', '#2a0f08', 7)
 for (const [px, py, rx, ry] of [[-70, -108, 34, 13], [26, -168, 42, 15], [56, -132, 30, 12]]) {
  c.fillStyle = '#2a0f08'; c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, pi * 2); c.fill()
  c.fillStyle = '#279172aa'; c.beginPath(); c.ellipse(px, py - 2, rx * 0.65, ry * 0.45, 0, 0, pi * 2); c.fill()
 }
})
path('M42 478Q178 442 318 456Q480 474 644 452Q790 434 918 478V510H42Z', '#3b150b')
c.restore()

// 3-act theatrical choreography: Beat 1 stride in -> Beat 2 dynamic lunge & overhead flourish -> Beat 3 classic Liangxiang hero freeze-pose with raised crescent halberd!
const enterP = phase(0.10, 1.85), lungeP = phase(2.00, 3.65), poseP = phase(3.70, 4.60)
const heroX = 210 + enterP * 165 + lungeP * 120 - poseP * 12
const heroY = 304 + sin(time * 6.5) * 9 * (1 - poseP * 0.85) - sin(lungeP * pi) * 28 + poseP * 6
const torsoTilt = -0.10 * enterP + 0.22 * sin(lungeP * pi) - 0.06 * poseP + sin(time * 2.4) * 0.025

// Right weapon arm lifts dynamically upward & outward so the halberd blade sweeps cleanly across the bright golden backlight!
const rShoulder = -1.15 - 0.72 * sin(lungeP * pi) - 0.38 * poseP + sin(time * 3.0) * 0.07
const rElbow = -0.35 - 0.35 * sin(lungeP * pi) - 0.20 * poseP
const lShoulder = 0.78 + 0.58 * sin(lungeP * pi) + 0.52 * poseP + cos(time * 2.8) * 0.07
const lElbow = -1.05 + 0.48 * sin(lungeP * pi) - 0.32 * poseP
const legStride = sin(time * 6.5) * 0.48 * (1 - poseP) + 0.40 * poseP
const headNod = sin(time * 2.2) * 0.06 - 0.08 * sin(lungeP * pi) + 0.06 * poseP
const inkCut = '#1b0f0e', crimG = '#d62e26', jadeG = '#279172', goldG = '#f7ca4f', amberH = '#ffefaa'

local(heroX, heroY, torsoTilt, () => {
 c.save(); c.shadowColor = 'rgba(54,14,6,0.55)'; c.shadowBlur = 10; c.shadowOffsetX = 6; c.shadowOffsetY = 4

 // Four radiating back opera battle-flags (@{t2})
 for (let f = 0; f < 4; f++) {
  local(-18, -56, -1.15 - f * 0.22 + sin(time * 3.4 + f * 0.7) * 0.06, () => {
   line(0, 0, 0, -118, inkCut, 3.2)
   const d = 'M0 -114L48 -98L40 -62L0 -74Z'
   path(d, f % 2 === 0 ? crimG : jadeG); path(d, inkCut, 2.8)
   dot(18, -88, 5, goldG); line(8, -104, 34, -92, amberH, 1.5); line(8, -82, 32, -72, amberH, 1.5)
  })
 }

 // Articulated legs & upturned opera boots
 const drawLeg = (hipX, tA, kA, front) => {
  local(hipX, 46, tA, () => {
   path('M-11 -4L11 -4L14 58L-10 58Z', inkCut); path('M-5 6L5 6L7 48L-5 48Z', front ? crimG : jadeG); dot(0, 0, 4.2, goldG)
   local(0, 56, kA, () => {
    dot(0, 0, 4.5, goldG); path('M-10 -2L10 -2L12 52L-8 52Z', inkCut)
    path('M-10 48H14Q28 48 34 38Q28 60 12 62H-12Z', inkCut); dot(2, 54, 3.5, amberH)
   })
  })
 }
 drawLeg(-14, -legStride - 0.14, 0.35 + Math.max(0, legStride) * 0.4, false)
 drawLeg(14, legStride + 0.14, -0.25 - Math.max(0, -legStride) * 0.3, true)

 // Sculpted Shaanxi hourglass openwork armored torso & flared scalloped skirt (@{t3})
 path('M-34 -64Q-22 -14 -28 16L-54 62Q0 50 56 62L30 16Q24 -14 36 -64Z', inkCut)
 path('M-22 -52Q-14 -12 -18 14L-38 48Q0 38 40 48L20 14Q16 -12 24 -52Z', crimG)
 path('M-14 -38H16L22 24H-20Z', jadeG)
 for (let r = 0; r < 4; r++) for (let col = -1; col <= 1; col++) {
  const gx = col * 13, gy = -36 + r * 19
  path('M' + gx + ' ' + (gy - 5) + 'L' + (gx + 5) + ' ' + gy + 'L' + gx + ' ' + (gy + 5) + 'L' + (gx - 5) + ' ' + gy + 'Z', r % 2 === 0 ? goldG : amberH)
 }
 box(-34, 10, 68, 13, inkCut, 3)
 for (let b = -2; b <= 2; b++) dot(b * 13, 16.5, 4, goldG)
 for (let t = -2; t <= 2; t++) {
  const sw = sin(time * 4 + t) * 5
  path('M' + (t * 14) + ' 23Q' + (t * 15 + sw) + ' 54 ' + (t * 16 + sw * 1.4) + ' 82', inkCut, 4.4); dot(t * 16 + sw * 1.4, 82, 4, crimG)
 }

 // Left articulated arm + bamboo rod
 local(-26, -48, lShoulder, () => {
  dot(0, 0, 4.8, goldG); path('M-9 -4L9 -4L11 54L-9 54Z', inkCut); path('M-4 6L4 6L5 44L-4 44Z', jadeG)
  local(0, 52, lElbow, () => {
   dot(0, 0, 4.2, goldG); path('M-8 -2L8 -2L7 48L-7 48Z', inkCut); path('M-6 46Q0 62 12 56Q6 48 6 44Z', inkCut)
   line(2, 52, -74, 260, 'rgba(42,20,12,0.72)', 2.4)
  })
 })

 // Side-profile head, Imperial Crown & sweeping twin pheasant feathers (@{t4})
 local(4, -68, headNod, () => {
  const fSw = sin(time * 4.2) * 20 + sin(lungeP * pi) * 34
  path('M-6 -56Q-76 -142 ' + (-152 + fSw) + ' -106', inkCut, 4.2); path('M-6 -56Q-76 -142 ' + (-152 + fSw) + ' -106', goldG, 1.3)
  path('M6 -56Q82 -146 ' + (158 - fSw * 0.8) + ' -100', inkCut, 4.2); path('M6 -56Q82 -146 ' + (158 - fSw * 0.8) + ' -100', goldG, 1.3)
  dot(-152 + fSw, -106, 5.5, crimG); dot(158 - fSw * 0.8, -100, 5.5, crimG)
  path('M-26 -24L-36 -66L-12 -52L2 -84L18 -50L38 -64L28 -24Z', inkCut)
  dot(2, -58, 6, goldG); dot(-16, -44, 4.5, crimG); dot(18, -44, 4.5, jadeG)
  path('M-22 -26Q-24 2 -4 6L16 4L24 -6L20 -14L25 -22L18 -28Z', inkCut)
  path('M-8 -22Q12 -22 16 -12Q12 0 -6 -2Z', amberH); line(2, -16, 13, -14, inkCut, 2.2)
  path('M14 2Q24 22 18 40Q10 24 8 4Z', inkCut)
 })

 // Right weapon arm wielding high raised Dragon Crescent Halberd (@{t5}) gleaming across the sunlit screen!
 local(26, -48, rShoulder, () => {
  dot(0, 0, 4.8, goldG); path('M-9 -4L9 -4L11 54L-9 54Z', inkCut); path('M-4 6L4 6L5 44L-4 44Z', crimG)
  local(0, 52, rElbow, () => {
   dot(0, 0, 4.2, goldG); path('M-8 -2L8 -2L7 48L-7 48Z', inkCut); dot(0, 50, 7, inkCut)
   // Halberd angled proudly UP-RIGHT into the open amber sky!
   local(0, 50, 2.15 + 0.55 * sin(lungeP * pi) + 0.25 * poseP, () => {
    line(0, 125, 0, -185, inkCut, 5.6)
    path('M0 -226L11 -174L0 -164L-11 -174Z', inkCut); path('M0 -210L5 -178L0 -171L-5 -178Z', amberH)
    path('M4 -168Q42 -162 36 -118Q20 -144 4 -138Z', inkCut); path('M-4 -168Q-42 -162 -36 -118Q-20 -144 -4 -138Z', inkCut)
    const tSw = sin(time * 5.2) * 16
    path('M0 -158Q' + (18 + tSw) + ' -132 ' + (8 + tSw * 1.4) + ' -98', crimG, 4.5)
    path('M0 -158Q' + (-14 + tSw) + ' -128 ' + (-10 + tSw * 1.2) + ' -94', goldG, 2.4)
   })
   line(0, 52, 86, 260, 'rgba(42,20,12,0.72)', 2.4)
  })
 })

 line(0, -12, -12, 275, 'rgba(42,20,12,0.78)', 2.8)
 c.restore()
})

// Crimson silk stage curtains parting open
const curtW = 240 * (1 - phase(0.0, 1.35)) + 52
for (const side of [-1, 1]) {
 const sx = side < 0 ? 44 : 916 - curtW
 const cg = c.createLinearGradient(sx, 0, sx + curtW, 0)
 cg.addColorStop(0, '#591014'); cg.addColorStop(0.5, '#8c1b1f'); cg.addColorStop(1, '#4a0c10')
 box(sx, 42, curtW, 452, cg)
 for (let f = 1; f < 4; f++) line(sx + (curtW / 4) * f, 42, sx + (curtW / 4) * f + side * 6, 494, 'rgba(30,4,6,0.45)', 2.2)
 line(side < 0 ? sx + curtW - 3 : sx + 3, 42, side < 0 ? sx + curtW - 3 : sx + 3, 494, '#e3ad46', 3.5)
}

// Carved mahogany proscenium theatre arch & miniature wooden plaque
box(0, 0, 960, 44, '#240f09'); box(0, 494, 960, 46, '#240f09'); box(0, 0, 46, 540, '#240f09'); box(914, 0, 46, 540, '#240f09')
frameBox(46, 44, 868, 450, '#d99e43', 3.2); frameBox(38, 36, 884, 466, 'rgba(217,158,67,0.42)', 1.2)
for (const [cx, cy, sx, sy] of [[46, 44, 1, 1], [914, 44, -1, 1], [46, 494, 1, -1], [914, 494, -1, -1]]) {
 local(cx, cy, 0, () => {
  c.scale(sx, sy); path('M0 0H76V18H18V76H0Z', '#5e2314'); path('M0 0H76V18H18V76H0Z', '#d99e43', 1.8)
  line(18, 36, 36, 18, '#d99e43', 2); dot(10, 10, 4, '#f5c758')
 })
}
box(426, 6, 108, 32, '#4a180d', 4); frameBox(426, 6, 108, 32, '#e3ad46', 1.8)
text('@{t6}', 480, 28, 17, '#f7d274', 'Songti SC', 800)
```

### Z8 · Dunhuang murals

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z8 · Tang Dynasty Mogao Grottoes Dunhuang Mural: Flying Pipa Apsara, Caisson & Mineral Pigments
const cache = (window.__cutroomZCache = window.__cutroomZCache || {})
if (!cache.z8Wall) {
 const off = document.createElement('canvas'); off.width = 960; off.height = 540
 const g = off.getContext('2d')
 const wg = g.createLinearGradient(0, 0, 0, 540)
 wg.addColorStop(0, '#783422'); wg.addColorStop(0.42, '#994930'); wg.addColorStop(0.82, '#7d3724'); wg.addColorStop(1, '#542115')
 g.fillStyle = wg; g.fillRect(0, 0, 960, 540)
 for (let i = 0; i < 34; i++) {
  const bx = rand(i * 11 + 2) * 960, by = rand(i * 17 + 5) * 540, br = 44 + rand(i * 19) * 115
  const rg = g.createRadialGradient(bx, by, 4, bx, by, br)
  rg.addColorStop(0, i % 3 === 0 ? 'rgba(222,184,132,0.12)' : 'rgba(54,20,12,0.16)'); rg.addColorStop(1, 'rgba(54,20,12,0)')
  g.fillStyle = rg; g.beginPath(); g.arc(bx, by, br, 0, pi * 2); g.fill()
 }
 for (let i = 0; i < 3200; i++) {
  g.fillStyle = i % 2 ? 'rgba(244,210,158,0.09)' : 'rgba(42,16,10,0.11)'
  g.fillRect(rand(i * 7 + 1) * 960, rand(i * 13 + 3) * 540, 1.8, 1.4)
 }
 g.strokeStyle = 'rgba(46,18,12,0.22)'; g.lineWidth = 0.9
 for (let k = 0; k < 14; k++) {
  let x = rand(k * 23) * 960, y = rand(k * 29) * 540
  g.beginPath(); g.moveTo(x, y)
  for (let s = 0; s < 6; s++) { x += (rand(k * 31 + s) - 0.45) * 32; y += (rand(k * 37 + s) - 0.3) * 28; g.lineTo(x, y) }
  g.stroke()
 }
 cache.z8Wall = off
}

const gold = '#e8b654', goldHi = '#fbe094', jade = '#2e7f6e', lapis = '#1e507a', cinnabar = '#c43e2b', cream = '#f5dfb6', ochre = '#d87d42'
const camZoom = 1.08 - 0.08 * phase(1.2, 4.4)
const camY = 18 * (1 - phase(0.4, 3.2))

bg('#5c2518')
c.save(); c.translate(480, 270 + camY); c.scale(camZoom, camZoom); c.translate(-480, -270)
c.drawImage(cache.z8Wall, 0, 0, 960, 540)

// Beat 1: Grand Mogao Lotus Caisson Mandala (@{t1}) positioned slightly higher behind Apsara for crisp figure-ground depth
const caissonP = phase(0.05, 1.75)
if (caissonP > 0.01) {
 local(480, 198, time * 0.14, () => {
  c.globalAlpha = caissonP * 0.56
  c.scale(0.68 + 0.32 * caissonP, 0.68 + 0.32 * caissonP)
  for (let i = 0; i < 16; i++) {
   local(0, 0, i * (pi / 8), () => {
    path('M-22 -148L0 -198L22 -148Z', i % 2 === 0 ? lapis : jade); path('M-22 -148L0 -198L22 -148Z', gold, 1.2)
    path('M-14 -116Q0 -158 14 -116Z', i % 2 === 0 ? cinnabar : ochre)
   })
  }
  ring(0, 0, 148, gold, 3.2); ring(0, 0, 134, jade, 4.5); ring(0, 0, 118, cream, 1.5)
  for (let i = 0; i < 12; i++) {
   local(0, 0, i * (pi / 6), () => {
    path('M0 -34Q-22 -74 0 -114Q22 -74 0 -34Z', i % 2 === 0 ? jade : lapis); path('M0 -34Q-22 -74 0 -114Q22 -74 0 -34Z', gold, 1.3)
    dot(0, -82, 4.5, goldHi)
   })
  }
  c.globalAlpha = 1
 })
}

// Top Mogao cave ceiling lotus valance border
c.save(); c.globalAlpha = phase(0.1, 1.2)
box(0, 0, 960, 44, '#441a12'); line(0, 44, 960, 44, gold, 2.4); line(0, 50, 960, 50, jade, 2)
for (let x = 24; x < 960; x += 48) {
 path('M' + (x - 22) + ' 42Q' + x + ' 6 ' + (x + 22) + ' 42Z', x % 96 < 48 ? jade : lapis)
 path('M' + (x - 22) + ' 42Q' + x + ' 6 ' + (x + 22) + ' 42Z', gold, 1.1)
 path('M' + (x - 10) + ' 42Q' + x + ' 20 ' + (x + 10) + ' 42Z', gold)
 line(x, 44, x, 60, gold, 1.1); dot(x, 62, 2.8, cream)
}
c.restore()

// Tang spiral auspicious clouds (@{t2})
const clP = phase(0.6, 2.0)
if (clP > 0.01) {
 c.save(); c.globalAlpha = clP * 0.85
 for (const [x, y, s, ca, cb] of [[140, 152, 0.95, jade, gold], [826, 146, 1.02, lapis, goldHi], [172, 344, 0.88, cinnabar, cream], [802, 352, 0.92, jade, cream]]) {
  local(x + sin(time * 1.1 + y) * 18, y + cos(time * 0.9 + x) * 6, 0, () => {
   c.scale(s, s)
   path('M-56 10Q-34 -18 -8 -4Q16 -24 42 -6Q62 -12 72 8Q44 18 14 10Q-22 22 -56 10Z', ca)
   path('M-52 8Q-30 -16 -8 -4Q16 -22 40 -6Q58 -10 68 6', cb, 2.4)
   path('M-28 4Q-22 -6 -12 2', goldHi, 1.4); path('M18 0Q28 -10 38 2', goldHi, 1.4)
  })
 }
 c.restore()
}

// Beat 2: Sweeping undulating celestial silk ribbons (@{t3})
const ribP = phase(1.05, 2.95)
const drawRibbon = (idx, y0, col, w, back) => {
 if (ribP <= 0.01) return
 const amp = 42 + idx * 9, ph = time * (1.75 + idx * 0.14) + idx * 0.55
 const d = 'M-40 ' + (y0 + sin(ph) * 26) + 'C200 ' + (y0 + 115 + sin(ph + 0.8) * amp) + ' 340 ' + (y0 - 78 + cos(ph + 1.4) * amp) +
  ' 500 ' + (y0 + 16 + sin(ph + 2.1) * 32) + 'S780 ' + (y0 + 82 + cos(ph + 2.6) * amp) + ' 1000 ' + (y0 - 24 + sin(ph + 3.2) * 38)
 c.save(); c.globalAlpha = back ? 0.65 : 0.92
 pen(d, ribP, col, w)
 if (w >= 6) pen(d, ribP, 'rgba(251,224,148,0.45)', 1.4)
 c.restore()
}
drawRibbon(0, 212, lapis, 9, true); drawRibbon(1, 232, jade, 7.5, true); drawRibbon(2, 250, cinnabar, 6.5, true); drawRibbon(3, 266, gold, 4.5, true)

// Soaring Dunhuang Pipa Apsara (@{t4}) with deep-ochre halo contrast backing for unmistakable sculptural clarity!
const flyIn = phase(1.40, 3.85)
const fx = 232 + flyIn * 252 + sin(time * 1.3) * 14, fy = 342 - flyIn * 98 + cos(time * 1.8) * 10

const haloP = phase(1.75, 3.35)
if (haloP > 0.01) {
 c.save(); c.globalAlpha = haloP
 // Soft dark-ochre inner recess gives crisp figure-ground contrast against the rotating caisson behind!
 const hd = c.createRadialGradient(fx, fy - 18, 12, fx, fy - 18, 108 * haloP)
 hd.addColorStop(0, 'rgba(72,24,16,0.72)'); hd.addColorStop(0.75, 'rgba(130,52,24,0.42)'); hd.addColorStop(1, 'rgba(130,52,24,0)')
 dot(fx, fy - 18, 108 * haloP, hd)
 shade(fx, fy - 18, 148 * haloP, '#f5c76255')
 ring(fx, fy - 18, 98 * haloP, goldHi, 4.4); ring(fx, fy - 18, 86 * haloP, jade, 2.8); ring(fx, fy - 18, 74 * haloP, cream, 1.5)
 for (let i = 0; i < 18; i++) {
  const a = i * (pi / 9) + time * 0.25
  dot(fx + cos(a) * 92 * haloP, fy - 18 + sin(a) * 92 * haloP, 2.8, goldHi)
 }
 c.restore()
}

const apP = phase(1.30, 2.35)
if (apP > 0.01) {
 local(fx, fy, -0.14 + 0.14 * flyIn + sin(time * 1.5) * 0.055, () => {
  c.globalAlpha = apP; c.scale(1.22, 1.22)
  const skSw = sin(time * 2.4) * 11, inkRim = '#2b120c'
  // Sweeping arched jade & cinnabar silk skirt with crisp mineral-ink contour
  path('M-18 18C-64 46 -116 32 -142 ' + (-12 + skSw) + 'C-106 68 -36 86 24 56C46 44 42 18 22 10Z', jade)
  path('M-18 18C-64 46 -116 32 -142 ' + (-12 + skSw) + 'C-106 68 -36 86 24 56', goldHi, 2.2)
  path('M-12 24C-52 52 -96 42 -118 ' + (4 + skSw * 0.7) + 'C-84 62 -28 68 18 42Z', cinnabar)
  path('M-20 34Q-58 48 -98 ' + (14 + skSw * 0.6), goldHi, 1.5)
  // Slender S-curved Tang torso & draped ochre silk shawl
  path('M-16 20Q-24 -8 -4 -26Q18 -20 22 14Q4 24 -16 20Z', '#f2c79a')
  path('M-16 20Q-24 -8 -4 -26Q18 -20 22 14', inkRim, 1.4)
  path('M-18 8Q-4 -4 20 6L24 22Q0 28 -18 20Z', ochre); path('M-18 8Q-4 -4 20 6', goldHi, 1.8)
  // Serene Tang face & high chignon (@{t5})
  dot(4, -44, 15.5, '#f2c79a'); ring(4, -44, 15.5, inkRim, 1.2)
  path('M-12 -46Q-4 -76 14 -68Q24 -56 18 -42Q4 -52 -12 -46Z', '#1e1210')
  path('M-4 -68Q6 -86 16 -66Z', '#1e1210'); dot(6, -74, 5.5, goldHi)
  path('M2 -45Q6 -47 10 -45', inkRim, 1.3); dot(11, -37, 1.6, cinnabar)
  // Curved pear-shaped Tang Pipa (@{t6})
  local(-12, -32, -0.68 + sin(time * 2.1) * 0.05, () => {
   path('M0 -34C18 -22 22 14 0 28C-22 14 -18 -22 0 -34Z', '#d68236')
   path('M0 -34C18 -22 22 14 0 28C-22 14 -18 -22 0 -34Z', goldHi, 1.8)
   box(-3.5, -62, 7, 30, '#4f2212', 2); dot(0, -64, 5, goldHi)
   for (let s = -1; s <= 1; s++) line(s * 3.5, -56, s * 4.5, 18, cream, 0.9)
  })
  // Poised slender arms plucking Pipa strings
  path('M-12 -14Q-42 -36 -38 -56Q-28 -64 -16 -52', '#f2c79a', 6.5)
  path('M18 -12Q46 -32 34 -54Q24 -60 12 -46', '#f2c79a', 6.5)
  dot(-32, -46, 3.6, goldHi); dot(36, -42, 3.6, goldHi)
  c.globalAlpha = 1
 })
}

drawRibbon(4, 294, goldHi, 6.2, false); drawRibbon(5, 316, jade, 4.8, false)

// Lower blooming mineral lotus pedestals (@{t7})
const lotP = phase(1.5, 3.1)
if (lotP > 0.01) {
 for (let i = 0; i < 7; i++) {
  local(78 + i * 134, 488 + (1 - lotP) * 44 + sin(time * 1.4 + i) * 5, 0, () => {
   c.scale(lotP, lotP)
   for (let p = -3; p <= 3; p++) {
    local(0, 0, p * 0.34, () => {
     path('M0 0Q-14 -24 0 -46Q14 -24 0 0Z', Math.abs(p) % 2 === 0 ? (i % 2 ? jade : lapis) : cinnabar)
     path('M0 0Q-14 -24 0 -46Q14 -24 0 0Z', gold, 1.1)
    })
   }
   box(-26, -4, 52, 8, gold, 3); dot(0, -14, 7, goldHi)
  })
 }
}

// Drifting gold-leaf dust motes (@{t8})
const moteP = phase(2.4, 3.6)
if (moteP > 0) {
 for (let i = 0; i < 34; i++) {
  const mx = (rand(i * 11 + 5) * 960 + sin(time * 1.1 + i) * 26 + 960) % 960
  const my = 540 - ((rand(i * 17 + 3) * 540 + time * (26 + (i % 4) * 9)) % 540)
  c.save(); c.globalAlpha = moteP * (0.3 + 0.7 * Math.abs(sin(time * 2.8 + i * 1.7))) * 0.85
  dot(mx, my, 1.3 + (i % 3) * 0.9, i % 2 ? goldHi : cream); c.restore()
 }
}
c.restore()

// Warm cave torchlight flicker & ancient vignette
const torchA = 0.14 + 0.08 * sin(time * 5.4) + 0.04 * cos(time * 9.2)
const tg = c.createRadialGradient(480 + sin(time * 2.3) * 90, 270 + cos(time * 1.7) * 40, 30, 480, 270, 440)
tg.addColorStop(0, 'rgba(255,214,132,' + torchA.toFixed(3) + ')'); tg.addColorStop(0.65, 'rgba(180,82,36,0.03)'); tg.addColorStop(1, 'rgba(28,10,6,0.42)')
bg(tg)
```
