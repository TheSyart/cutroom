# Cutroom drawings · series-x-02

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### X11 · Split-flap board

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Solari split-flap airport departure board: physical hinged flap folding shadows,
// three-act message cascade (SHANGHAI -> BOARDING -> TOKYO HND), live station clock & status lamps.
const camS = 0.96 + 0.04 * phase(0, 1.4)
const camY = (1 - phase(0, 1.4)) * 12
bg('#0c0d10')
// Subtle dark architectural acoustic wall slats behind housing
for (let x = 0; x < 960; x += 24) {
  box(x, 0, 12, 540, 'rgba(255,255,255,0.018)')
}
shade(480, 90, 520, '#3a342633')

c.save()
c.translate(480, 270)
c.scale(camS, camS)
c.translate(-480, -270 + camY)

// Outer brushed charcoal aluminum Solari housing with beveled metallic frame
c.save()
c.shadowColor = 'rgba(0,0,0,0.65)'
c.shadowBlur = 34
c.shadowOffsetY = 14
box(42, 34, 876, 472, '#1d1e22', 14)
c.restore()
box(46, 38, 868, 464, '#131417', 11)
box(56, 48, 848, 444, '#0b0c0e', 8)
// Corner hex screws on brushed bezel
;[[58, 50], [902, 50], [58, 490], [902, 490]].forEach(([rx, ry]) => {
  dot(rx, ry, 4.5, '#2c2f36')
  dot(rx, ry, 2.2, '#0a0b0d')
  line(rx - 2, ry - 1, rx + 2, ry + 1, '#4b505c', 1)
})

// Header bar: terminal departures title, blinking amber/green beacon & ticking analog+digital station clock
box(72, 60, 816, 48, '#141519', 6)
line(72, 108, 888, 108, 'rgba(255,255,255,0.09)', 1.5)
// Airport departure wing icon
path('M92 88L108 79L122 83L110 74L117 69L100 72L90 67L95 76L84 82Z', '#ffb000')
c.textAlign = 'left'
c.fillStyle = '#f1ede2'
c.font = '800 18px "Menlo", monospace'
c.fillText('DEPARTURES', 134, 86)
c.fillStyle = '#ffb000'
c.font = '700 13px "PingFang SC", sans-serif'
c.fillText('@{t1} · TERMINAL 2', 268, 85)

// Live analog station clock + digital HH:MM:SS readout
const secTick = Math.floor(time * 2)
const secVal = 40 + (secTick % 20)
const minVal = secVal >= 58 ? 42 : 41
const clkStr = '09:' + String(minVal).padStart(2, '0') + ':' + String(secVal % 60).padStart(2, '0')
const acx = 720, acy = 84
dot(acx, acy, 14, '#1d1f24')
ring(acx, acy, 14, '#6b7280', 1.5)
burst(acx, acy, 12, 10, 3, '#9ca3af', 1, 0)
line(acx, acy, acx + cos(-pi / 2 + 0.7) * 7, acy + sin(-pi / 2 + 0.7) * 7, '#f1ede2', 2)
line(acx, acy, acx + cos(-pi / 2 + minVal * pi / 30) * 10, acy + sin(-pi / 2 + minVal * pi / 30) * 10, '#f1ede2', 1.6)
const sAng = -pi / 2 + (secVal % 60) * pi / 30
line(acx, acy, acx + cos(sAng) * 11, acy + sin(sAng) * 11, '#ff5a4f', 1.2)
dot(acx, acy, 2, '#ff5a4f')

c.textAlign = 'right'
c.fillStyle = '#f1ede2'
c.font = '700 16px "Menlo", monospace'
c.fillText(clkStr, 844, 90)
const hdrBlink = Math.floor(time * 3.2) % 2
const hdrCol = time > 2.2 ? '#39d353' : '#ffb000'
dot(864, 84, 5.5, hdrBlink ? hdrCol : '#25292e')
if (hdrBlink) shade(864, 84, 18, hdrCol + '66')

// True mechanical split-flap tile drawer with folded upper/lower shadow physics
const ALPHA = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-'
function drawFlap(x, y, w, h, prevCh, nextCh, foldFrac, fontSize, txtCol = '#f1ede2', bgTop = '#26272b', bgBot = '#1d1e22') {
  const half = h / 2
  const f = clamp(foldFrac)
  // Recessed dark mechanical housing
  box(x, y, w, h, '#0b0c0e', 5)
  // Top static half shows NEXT character (revealed as old top flap folds away)
  c.save()
  c.beginPath()
  c.roundRect(x + 1.5, y + 1.5, w - 3, half - 2, [4, 4, 0, 0])
  c.clip()
  box(x + 1.5, y + 1.5, w - 3, half - 2, bgTop)
  text(nextCh, x + w / 2, y + half + fontSize * 0.34, fontSize, txtCol, 'Menlo', 800)
  // Subtle cast shadow inside revealed upper half during fold start
  if (f > 0 && f < 0.5) {
    box(x + 1.5, y + 1.5, w - 3, half - 2, 'rgba(0,0,0,' + (0.45 * (1 - f * 2)).toFixed(3) + ')')
  }
  c.restore()

  // Bottom static half shows PREV character until fold crosses 0.5
  c.save()
  c.beginPath()
  c.roundRect(x + 1.5, y + half + 0.5, w - 3, half - 2, [0, 0, 4, 4])
  c.clip()
  box(x + 1.5, y + half + 0.5, w - 3, half - 2, bgBot)
  text(prevCh, x + w / 2, y + half + fontSize * 0.34, fontSize, txtCol, 'Menlo', 800)
  // Cast shadow on bottom half as top flap swings down
  if (f > 0 && f < 1) {
    const shA = f < 0.5 ? f * 0.72 : (1 - f) * 0.72
    box(x + 1.5, y + half + 0.5, w - 3, half - 2, 'rgba(0,0,0,' + shA.toFixed(3) + ')')
  }
  c.restore()

  // Active folding mechanical leaf
  if (f > 0.001 && f < 0.999) {
    const isTopPhase = f < 0.5
    const ang = f * pi
    const sy = Math.max(0.04, Math.abs(cos(ang)))
    c.save()
    c.translate(x + w / 2, y + half)
    c.scale(1, sy)
    c.beginPath()
    if (isTopPhase) {
      c.roundRect(-w / 2 + 1.5, -half + 1.5, w - 3, half - 2, [4, 4, 0, 0])
    } else {
      c.roundRect(-w / 2 + 1.5, 0.5, w - 3, half - 2, [0, 0, 4, 4])
    }
    c.clip()
    box(-w / 2 + 1.5, isTopPhase ? -half + 1.5 : 0.5, w - 3, half - 2, isTopPhase ? bgTop : bgBot)
    text(isTopPhase ? prevCh : nextCh, 0, fontSize * 0.34, fontSize, txtCol, 'Menlo', 800)
    // Specular lighting shift across hinge rotation
    box(-w / 2 + 1.5, isTopPhase ? -half + 1.5 : 0.5, w - 3, half - 2,
      isTopPhase ? 'rgba(0,0,0,' + (0.48 * (1 - sy)).toFixed(3) + ')' : 'rgba(255,255,255,' + (0.14 * (1 - sy)).toFixed(3) + ')')
    c.restore()
  }

  // Crisp center hinge gap & metallic side mounting pins
  line(x + 1, y + half, x + w - 1, y + half, '#060708', 2.4)
  box(x, y + half - 4, 3, 8, '#3f434d', 1)
  box(x + w - 3, y + half - 4, 3, 8, '#3f434d', 1)
}

// Compute rolling alphabet state for a multi-stage split-flap tile
function resolveFlap(targetStr, prevStr, idx, startT, dur, stepsCount) {
  const localT = clamp((time - startT - idx * 0.05) / dur)
  const targetCh = targetStr[idx] || ' '
  const oldCh = prevStr[idx] || ' '
  if (localT <= 0) return [oldCh, oldCh, 1]
  if (localT >= 1) return [targetCh, targetCh, 1]
  const raw = localT * stepsCount
  const step = Math.floor(raw)
  const frac = raw - step
  const ti = Math.max(0, ALPHA.indexOf(targetCh))
  const curIdx = (ti + (stepsCount - step) * 3) % ALPHA.length
  const nxtIdx = step >= stepsCount - 1 ? ti : (ti + (stepsCount - step - 1) * 3) % ALPHA.length
  return [step === 0 ? oldCh : ALPHA[curIdx], ALPHA[nxtIdx], frac]
}

// Primary 10-column large mechanical display strip: SHANGHAI -> BOARDING -> TOKYO HND
const w1 = ' SHANGHAI ', w2 = ' BOARDING ', w3 = 'TOKYO HND '
const heroAccent = time > 3.6 ? '#f1ede2' : (time > 1.9 ? '#39d353' : '#ffb000')
box(72, 120, 816, 122, '#111216', 8)
for (let i = 0; i < 10; i++) {
  let prevCh, nextCh, frac
  if (time < 1.9) {
    ;[prevCh, nextCh, frac] = resolveFlap(w1, '          ', i, 0.1, 0.72, 5)
  } else if (time < 3.6) {
    ;[prevCh, nextCh, frac] = resolveFlap(w2, w1, i, 1.92, 0.68, 5)
  } else {
    ;[prevCh, nextCh, frac] = resolveFlap(w3, w2, i, 3.62, 0.42, 4)
  }
  const fx = 86 + i * 79.5
  drawFlap(fx, 132, 73, 98, prevCh, nextCh, frac, 50, heroAccent)
}

// Departures schedule column headers
c.textAlign = 'left'
c.fillStyle = '#7b818c'
c.font = '700 10px "Menlo", monospace'
c.fillText('TIME', 90, 263)
c.fillText('FLIGHT', 180, 263)
c.fillText('DESTINATION', 300, 263)
c.fillText('GATE', 588, 263)
c.fillText('STATUS', 688, 263)
line(72, 270, 888, 270, 'rgba(255,255,255,0.08)', 1)

// 4-row mini split-flap departure timetable with per-character tiles & live status updates
const rows = [
  { tm: '08:40', fl: 'CA981', dest: 'TOKYO HND ', gt: 'G04', st1: 'CHECK IN', st2: 'BOARDING', col1: '#ffb000', col2: '#39d353', flipAt: 2.15, blink: true },
  { tm: '09:15', fl: 'MU512', dest: 'OSAKA KIX ', gt: 'G11', st1: 'ON TIME ', st2: 'ON TIME ', col1: '#f1ede2', col2: '#39d353', flipAt: 1.5, blink: false },
  { tm: '09:42', fl: 'JL086', dest: 'SEOUL ICN ', gt: 'G07', st1: 'GATE OPN', st2: 'BOARDING', col1: '#ffb000', col2: '#ffb000', flipAt: 3.1, blink: true },
  { tm: '10:30', fl: 'SQ827', dest: 'LONDON LHR', gt: 'G18', st1: 'ON TIME ', st2: 'FINAL CL', col1: '#f1ede2', col2: '#ff5a4f', flipAt: 4.85, blink: true },
]

rows.forEach((r, ri) => {
  const ry = 280 + ri * 48
  const rowReveal = clamp((time - 0.25 - ri * 0.22) / 0.9)
  const use2 = time >= r.flipAt
  const curSt = use2 ? r.st2 : r.st1
  const stCol = use2 ? r.col2 : r.col1

  // Helper to draw a tight row of mini mechanical flaps
  function miniStrip(str, prevStr, sx, count, fw, startT, steps) {
    for (let k = 0; k < count; k++) {
      const [pCh, nCh, fr] = resolveFlap(str, prevStr, k, startT, 0.55, steps)
      drawFlap(sx + k * (fw + 2), ry, fw, 36, pCh, nCh, fr, 15, '#f1ede2', '#222429', '#191b1f')
    }
  }
  miniStrip(r.tm, '00:00', 84, 5, 16, 0.15 + ri * 0.18, 4)
  miniStrip(r.fl, '     ', 180, 5, 18, 0.35 + ri * 0.2, 4)
  miniStrip(r.dest, '          ', 298, 10, 24, 0.5 + ri * 0.22, 5)
  miniStrip(r.gt, 'G00', 586, 3, 21, 0.9 + ri * 0.2, 4)

  // Status flap group (re-flips cleanly at flipAt!)
  for (let k = 0; k < 8; k++) {
    const [pCh, nCh, fr] = use2
      ? resolveFlap(r.st2, r.st1, k, r.flipAt, 0.62, 4)
      : resolveFlap(r.st1, '        ', k, 1.05 + ri * 0.22, 0.55, 4)
    drawFlap(686 + k * 21, ry, 19, 36, pCh, nCh, fr, 13, stCol, '#1f2126', '#16181c')
  }

  // Physical status LED indicator on right edge of each row
  const lampOn = rowReveal > 0.6 && (!r.blink || Math.floor(time * 3.8 + ri) % 2 === 0)
  dot(868, ry + 18, 5, lampOn ? stCol : '#22252b')
  if (lampOn) shade(868, ry + 18, 16, stCol + '66')
})

// Bottom brass-accented boarding ticker footer
box(72, 474, 816, 12, '#141519', 4)
const progW = 816 * clamp(time / 6)
box(72, 474, progW, 12, time > 3.7 ? '#39d353' : '#ffb000', 4)
c.restore()
c.textAlign = 'center'
```

### X12 · Neon sign

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Glass neon sign on dark wet brick alley wall: unlit dark glass tubes -> buzzing transformer ignition
// letter-by-letter -> glowing pink/cyan/gold neon halo spill & wet-pavement reflection ripples.
const camS = 0.95 + 0.055 * phase(0, 5.8)
bg('#130d10')

c.save()
c.translate(480, 260)
c.scale(camS, camS)
c.translate(-480, -260)

// Authentic coursed dark brick wall (y: 0..418) with mortar relief & weathered tonal variance
const bw = 64, bh = 26
box(0, 0, 960, 420, '#161013')
for (let row = 0; row < 17; row++) {
  const y = row * bh
  const off = (row % 2) * (bw / 2)
  for (let col = -1; col < 16; col++) {
    const x = col * bw + off
    const v = rand(row * 31 + col * 17)
    const r = Math.round(28 + v * 15)
    const g = Math.round(18 + v * 9)
    const b = Math.round(21 + v * 11)
    box(x + 2, y + 2, bw - 4, bh - 4, 'rgb(' + r + ',' + g + ',' + b + ')', 2)
    // Subtle top bevel catchlight on brick edge
    line(x + 4, y + 3, x + bw - 5, y + 3, 'rgba(255,215,230,0.025)', 1)
  }
}

// Wet asphalt alley pavement at bottom (y: 418..540)
box(0, 418, 960, 122, grad('#0b070a', '#050305', 540))
line(0, 418, 960, 418, 'rgba(255,140,190,0.14)', 2)

// Electrical transformer box, metal conduit pipes & mounting brackets bolted to brick
box(106, 152, 44, 68, '#1e191d', 4)
frameBox(106, 152, 44, 68, '#362d34', 1.5)
line(128, 0, 128, 152, '#282127', 6)
line(150, 186, 188, 186, '#262025', 4)
// Steel support rails behind sign
line(184, 134, 776, 134, '#241d22', 4)
line(184, 344, 776, 344, '#241d22', 4)
;[[212, 134], [480, 134], [748, 134], [212, 344], [480, 344], [748, 344]].forEach(([bx, by]) => {
  dot(bx, by, 5.5, '#332931')
  dot(bx, by, 2.2, '#100c0f')
})

// Deterministic realistic buzzing flicker curve for each circuit
function tubePower(startT, seed) {
  if (time < startT) return 0
  const dt = time - startT
  if (dt < 0.78) {
    // Rapid transformer ignition bursts
    const pulse = sin(dt * 54 + seed * 9) + 0.5 * cos(dt * 87 + seed * 3)
    return pulse > (0.45 - dt * 0.7) ? 0.92 : 0.14
  }
  // Steady hum with occasional authentic neon stutter late in beat 3
  const stutter = (seed === 7 && time > 4.9 && time < 5.35 && sin(time * 68) > 0.35) ? 0.35 : 1
  return (0.94 + 0.06 * sin(time * 19 + seed)) * stutter
}

const PINK = '#ff4fa3', CYAN = '#3ff0ff', GOLD = '#ffe45c'
const pFrame = tubePower(0.35, 1)
const pInner = tubePower(0.95, 2)
const pSub = tubePower(3.45, 7)
const pArrow = tubePower(4.15, 5)

// Ambient light spill onto brick wall & puddles proportional to live circuits
const wordAvg = clamp((time - 1.35) / 1.8)
if (pFrame > 0.1) {
  c.save()
  c.globalAlpha = 0.65 * pFrame
  shade(480, 238, 390, '#ff4fa344')
  shade(480, 238, 290, '#3ff0ff2a')
  c.restore()
}
if (wordAvg > 0) {
  c.save()
  c.globalAlpha = 0.78 * wordAvg
  shade(480, 218, 310, '#ff4fa355')
  c.restore()
}
if (pSub > 0.1) {
  c.save()
  c.globalAlpha = 0.48 * pSub
  shade(480, 310, 240, '#ffe45c36')
  c.restore()
}

// Helper: draw authentic dark unlit glass tube first, then 3-layer glowing gas discharge when powered
function neonStroke(drawFn, col, w, power) {
  // Always draw dark unlit glass tube + specular catchlight
  c.save()
  drawFn('#2b2228', w + 1.5)
  drawFn('rgba(165,145,158,0.22)', Math.max(1.2, w * 0.28))
  c.restore()
  if (power <= 0.02) return
  // Wide atmospheric halo
  c.save()
  c.globalAlpha = 0.78 * power
  c.shadowColor = col
  c.shadowBlur = 34
  drawFn(col, w + 4)
  c.restore()
  // Saturated neon gas glass body
  c.save()
  c.globalAlpha = power
  c.shadowColor = col
  c.shadowBlur = 13
  drawFn(col, w)
  c.restore()
  // White-hot inner plasma core
  c.save()
  c.globalAlpha = 0.94 * power
  drawFn('#fff7fb', Math.max(1.6, w * 0.34))
  c.restore()
}

// Outer bent-tube rounded sign frame (cyan) & inner racing border (pink) with authentic electrode gaps
neonStroke((col, w) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'
  c.beginPath(); c.roundRect(166, 94, 628, 286, 44); c.stroke()
}, CYAN, 6, pFrame)

neonStroke((col, w) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'
  c.beginPath(); c.roundRect(184, 112, 592, 250, 34); c.stroke()
}, PINK, 3.8, pInner)

// Bent-tube crescent moon + star shop emblem on left inside sign
const pIcon = tubePower(1.15, 3)
neonStroke((col, w) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'
  c.beginPath()
  c.arc(248, 214, 28, 0.55, pi * 1.68)
  c.quadraticCurveTo(234, 214, 272, 229)
  c.stroke()
}, CYAN, 4.2, pIcon)
neonStroke((col, w) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'
  line(264, 186, 264, 200, col, w)
  line(257, 193, 271, 193, col, w)
}, GOLD, 3, pIcon)

// Main Hero Wordmark: "MIDNIGHT" igniting letter-by-letter with individual transformer buzz!
const letters = 'MIDNIGHT'.split('')
letters.forEach((ch, i) => {
  const lx = 318 + i * 56
  const ly = 234
  const pLet = tubePower(1.32 + i * 0.22, 10 + i)
  // Unlit dark glass tube glyph silhouette
  c.save()
  c.font = '700 72px "Helvetica Neue", "Arial Rounded MT Bold", sans-serif'
  c.textAlign = 'center'
  c.lineWidth = 4.2
  c.strokeStyle = '#2d232a'
  c.strokeText(ch, lx, ly)
  if (pLet > 0.02) {
    c.globalAlpha = 0.85 * pLet
    c.shadowColor = PINK
    c.shadowBlur = 32
    c.strokeStyle = PINK
    c.lineWidth = 7
    c.strokeText(ch, lx, ly)
    c.shadowBlur = 12
    c.lineWidth = 4.2
    c.strokeText(ch, lx, ly)
    c.shadowBlur = 0
    c.globalAlpha = 0.95 * pLet
    c.strokeStyle = '#fff5fa'
    c.lineWidth = 1.8
    c.strokeText(ch, lx, ly)
  }
  c.restore()
})

// Lower neon sub-slogan ("OPEN 24H · @{t1}") + bent neon arrow pointing right
c.save()
c.font = '700 22px "PingFang SC", "Menlo", sans-serif'
c.textAlign = 'center'
c.fillStyle = '#2c2429'
c.fillText('OPEN ALL NIGHT  ·  @{t1}', 456, 316)
if (pSub > 0.02) {
  c.globalAlpha = pSub
  c.shadowColor = GOLD
  c.shadowBlur = 24
  c.fillStyle = GOLD
  c.fillText('OPEN ALL NIGHT  ·  @{t1}', 456, 316)
  c.shadowBlur = 8
  c.fillStyle = '#fffbe0'
  c.fillText('OPEN ALL NIGHT  ·  @{t1}', 456, 316)
}
c.restore()

// Bent neon arrow tubing to the right of tagline + chasing neon bulb dots
neonStroke((col, w) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(648, 308); c.lineTo(716, 308)
  c.moveTo(698, 294); c.lineTo(718, 308); c.lineTo(698, 322)
  c.stroke()
}, CYAN, 4, pArrow)

// Top marquee indicator dots chasing smoothly after beat 2
many(9, i => {
  const active = time > 2.2 && ((Math.floor(time * 5.5) + i) % 3 !== 0)
  const dx = 336 + i * 36
  dot(dx, 134, 4, active ? GOLD : '#2e242a')
  if (active) shade(dx, 134, 15, '#ffe45c55')
})

// Wet-pavement reflection smear with animated horizontal raindrop ripples
const reflPower = Math.max(pFrame * 0.4, wordAvg * 0.85)
if (reflPower > 0.05) {
  c.save()
  c.beginPath()
  c.rect(0, 420, 960, 120)
  c.clip()
  // Soft vertical reflection pools
  c.globalAlpha = 0.56 * reflPower
  shade(480, 456, 360, '#ff4fa366')
  shade(250, 464, 195, '#3ff0ff52')
  shade(700, 466, 195, '#3ff0ff52')
  if (pSub > 0.1) shade(460, 492, 220, '#ffe45c50')
  // Horizontal wet-asphalt specular streaks shifting slightly with drizzle shimmer
  for (let s = 0; s < 22; s++) {
    const sy = 426 + s * 5.2
    const wob = sin(time * 3.4 + s * 1.7) * 14
    const sw = 190 + (1 - s / 22) * 380 + sin(time * 2.1 + s) * 28
    const sc = s % 3 === 0 ? CYAN : (s % 5 === 0 && pSub > 0.2 ? GOLD : PINK)
    c.globalAlpha = (0.36 - s * 0.012) * reflPower
    box(480 - sw / 2 + wob, sy, sw, 2.5, sc, 1)
  }
  c.restore()
}

// Transformer sparks during Beat 1 ignition
if (time > 0.35 && time < 1.35) {
  many(12, (i, a, b) => {
    const sp = (time * 4 + a) % 1
    dot(154 + sp * 32 * cos(b * 6), 186 + sp * 34 * sin(b * 6) + sp * sp * 28, 1.8, '#ffe45c')
  })
}
c.restore()
c.textAlign = 'center'
```

### X13 · 16-bit arcade

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// 16-bit console space arcade: deep violet starry night, crisp custom pixel-art alien invaders,
// bunker shields, strafing fighter & laser explosions, score tick-up & STAGE CLEAR RPG dialog.
const shake = time < 0.72 ? sin(time * 72) * (1 - time / 0.72) * 5 : 0
c.save()
c.translate(shake, shake * 0.5)

// Deep violet night sky gradient (#10081f -> #1b0f3a -> #5a2a6e)
const skyG = c.createLinearGradient(0, 0, 0, 480)
skyG.addColorStop(0, '#10081f')
skyG.addColorStop(0.58, '#1b0f3a')
skyG.addColorStop(1, '#5a2a6e')
bg(skyG)

// Twinkling crisp pixel stars scrolling gently downward
many(84, (i, a, b) => {
  const sy = Math.floor((b * 460 + time * (18 + a * 34)) % 460)
  const sx = Math.floor(a * 960)
  const sz = a > 0.78 ? 4 : 2
  const tw = (Math.floor(time * 5 + i) % 4 === 0) ? 0.35 : 0.92
  c.save()
  c.globalAlpha = tw
  box(sx, sy, sz, sz, i % 7 === 0 ? '#ffd23f' : (i % 5 === 0 ? '#3ff0ff' : '#d9ccff'))
  c.restore()
})

// Pixelated retro crescent planet & distant stepped violet horizon skyline
const px = (x, y, s, col) => box(Math.round(x), Math.round(y), s, s, col)
function drawSprite(gridRows, cx, cy, ps, paletteMap) {
  const h = gridRows.length, w = gridRows[0].length
  const ox = Math.round(cx - (w * ps) / 2), oy = Math.round(cy - (h * ps) / 2)
  for (let r = 0; r < h; r++) {
    const row = gridRows[r]
    for (let k = 0; k < w; k++) {
      const ch = row[k]
      if (ch !== '.' && paletteMap[ch]) px(ox + k * ps, oy + r * ps, ps, paletteMap[ch])
    }
  }
}

// Stepped 16-bit pixel city skyline silhouette along bottom
for (let i = 0; i < 30; i++) {
  const bh = 24 + Math.floor(rand(i + 11) * 58)
  const bx = i * 32
  box(bx, 468 - bh, 32, bh, i % 2 ? '#221244' : '#180c33')
  for (let wy = 468 - bh + 8; wy < 462; wy += 12) {
    if (rand(i * 19 + wy) > 0.55) box(bx + 6, wy, 6, 6, '#ffd23f55')
    if (rand(i * 23 + wy) > 0.62) box(bx + 18, wy, 6, 6, '#3ff0ff44')
  }
}
box(0, 468, 960, 72, '#0e0720')
line(0, 468, 960, 468, '#3ff0ff', 4)
line(0, 474, 960, 474, '#ff4fa3', 2)

// Custom crisp 2-frame pixel-art sprites
const SQUID = [
  ['...11...', '..1111..', '.111111.', '11211211', '11111111', '..1..1..', '.1.11.1.', '1.1..1.1'],
  ['...11...', '..1111..', '.111111.', '11211211', '11111111', '.1.11.1.', '1......1', '.1....1.'],
]
const CRAB = [
  ['..1.....1..', '...1...1...', '..1111111..', '.112111211.', '11111111111', '1.1111111.1', '1.1.....1.1', '...11.11...'],
  ['..1.....1..', '1..1...1..1', '1.1111111.1', '11121112111', '.111111111.', '..1111111..', '..1.....1..', '.1.......1.'],
]
const SHIP = [
  ['....2....', '...222...', '...121...', '..11111..', '.1122211.', '111111111', '1.11111.1', '1..3.3..1'],
]
const UFO = [
  ['...11111...', '.111111111.', '11212121211', '11111111111', '..11...11..'],
]
const HEART = [
  ['.11.11.', '1111111', '1111111', '.11111.', '..111..', '...1...'],
]
const STAR = [
  ['...1...', '...1...', '1111111', '.11111.', '.11.11.', '1.....1'],
]

// Top 16-bit Arcade HUD bar
box(0, 0, 960, 52, '#0a0518')
line(0, 52, 960, 52, '#ffd23f', 3)
// Calculate score dynamically based on destroyed invaders + UFO bonus + stage clear bonus
const killTimes = [
  1.15, 1.48, 1.82, 2.15, 2.48, 2.76, 3.02, 3.25, 3.45, 3.62, 3.78, 3.92
]
let destroyed = 0
killTimes.forEach(kt => { if (time >= kt) destroyed++ })
const ufoHit = time >= 3.18
const clearBonus = Math.floor(phase(4.45, 5.5) * 5000)
const scoreVal = 12400 + destroyed * 1200 + (ufoHit ? 2500 : 0) + clearBonus
const scoreStr = String(scoreVal).padStart(6, '0')

c.textAlign = 'left'
c.fillStyle = '#ffd23f'; c.font = '800 18px "Menlo", monospace'
c.fillText('1UP  ' + scoreStr, 28, 33)
c.textAlign = 'center'
text('HI-SCORE  048900', 480, 33, 18, '#ffffff', 'Menlo', 800)
c.textAlign = 'right'
c.fillStyle = '#3ff0ff'; c.font = '800 16px "Menlo", monospace'
c.fillText('STAGE 1-4', 824, 33)
for (let h = 0; h < 3; h++) {
  drawSprite(HEART, 858 + h * 30, 26, 3, { '1': '#ff4fa3' })
}

// 4 Pixel Bunker Shields (with gradual plasma chip marks in Beat 2)
const shieldXs = [180, 380, 580, 780]
shieldXs.forEach((sx, si) => {
  for (let gx = 0; gx < 10; gx++) {
    for (let gy = 0; gy < 5; gy++) {
      if ((gy === 0 && (gx === 0 || gx === 9)) || (gy === 4 && gx >= 3 && gx <= 6)) continue
      const chipped = time > 2.2 + si * 0.3 && gy === 0 && gx >= 4 && gx <= 5
      if (!chipped) box(sx - 35 + gx * 7, 366 + gy * 7, 7, 7, '#6bff8a')
    }
  }
})

// Marching 2-row pixel invader formation (6 squids + 6 crabs = 12 targets)
const animFrame = Math.floor(time * 3.5) % 2
const dropY = (1 - phase(0.15, 0.95)) * -120
const marchX = sin(time * 1.8) * 68
const stepDown = Math.floor(clamp((time - 1.0) / 0.85) * 2) * 14
const targetPos = []
for (let i = 0; i < 12; i++) {
  const row = Math.floor(i / 6)
  const col = i % 6
  const ix = 210 + col * 108 + marchX * (row === 0 ? 1 : -0.85)
  const iy = 128 + row * 68 + dropY + stepDown
  targetPos.push([ix, iy])
  const kt = killTimes[i]
  if (time < kt) {
    drawSprite(row === 0 ? SQUID[animFrame] : CRAB[animFrame], ix, iy, 4.5,
      row === 0 ? { '1': '#ff4fa3', '2': '#10081f' } : { '1': '#3ff0ff', '2': '#ffd23f' })
  } else if (time < kt + 0.42) {
    // Pixel shrapnel explosion & floating +1200 popup
    const ep = (time - kt) / 0.42
    many(10, m => {
      const a = m * pi / 5
      const r = ep * 42
      box(ix + cos(a) * r - 3, iy + sin(a) * r - 3, 6, 6, m % 2 ? '#ffd23f' : '#ff4fa3')
    })
    text('+1200', ix, iy - 12 - ep * 24, 14, '#ffd23f', 'Menlo', 800)
  }
}

// Bonus Red UFO streaking across top in Beat 2 (t = 2.0..3.5s)
if (time > 1.95 && time < 3.65) {
  const ufoX = 80 + ((time - 1.95) / 1.7) * 800
  if (!ufoHit) {
    drawSprite(UFO, ufoX, 82, 4, { '1': '#ff5a4f', '2': '#ffd23f' })
  } else if (time < 3.6) {
    const ep = (time - 3.18) / 0.42
    many(12, m => {
      const a = m * pi / 6
      box(ufoX + cos(a) * ep * 54, 82 + sin(a) * ep * 32, 6, 6, '#ffd23f')
    })
    text('+2500 UFO!', ufoX, 74 - ep * 18, 16, '#ffd23f', 'Menlo', 800)
  }
}

// Player starfighter tracking active target smoothly & firing crisp twin pixel laser bolts
const activeIdx = Math.min(11, destroyed)
const aimX = time < 4.05 ? targetPos[activeIdx][0] : 480 + sin(time * 2.4) * 90
const shipX = 480 + (aimX - 480) * phase(0.5, 1.1)
const shipY = 428
drawSprite(SHIP, shipX, shipY, 5, { '1': '#ffffff', '2': '#3ff0ff', '3': '#ffd23f' })
// Thruster flicker
if (Math.floor(time * 12) % 2 === 0) {
  box(shipX - 10, shipY + 20, 6, 10, '#ff8a3d')
  box(shipX + 4, shipY + 20, 6, 10, '#ff8a3d')
}

// Laser bolts & enemy zig-zag bolts during active wave (t = 0.9..4.05s)
if (time > 0.85 && time < 4.05) {
  for (let b = 0; b < 2; b++) {
    const cyc = (time * 3.1 + b * 0.5) % 1
    const ly = 398 - cyc * 276
    box(shipX - 3, ly, 6, 20, '#ffd23f')
    box(shipX - 1, ly + 2, 2, 16, '#ffffff')
  }
  // Enemy plasma bolt descending toward shield
  const eCyc = (time * 1.45) % 1
  const ex = 380 + sin(Math.floor(time * 1.45) * 4) * 180
  const ey = 186 + eCyc * 176
  box(ex - 2, ey, 4, 14, '#ff4fa3')
}

// Beat 1 Opening Title Drop ("INSERT COIN · WAVE 01")
if (time < 1.15) {
  const fOpen = 1 - phase(0.85, 1.15)
  c.save()
  c.globalAlpha = fOpen
  box(260, 212, 440, 108, 'rgba(16,8,31,0.92)', 4)
  frameBox(260, 212, 440, 108, '#ffd23f', 4)
  text('STAR INVADERS', 480, 256, 32, '#ffd23f', 'Menlo', 800)
  text('INSERT COIN  ·  WAVE 01', 480, 294, 15, '#d9ccff', 'Menlo', 700)
  c.restore()
}

// Beat 3 Climax Victory Dialog ("STAGE CLEAR!") with pixel stars & live score tally
const fClear = phase(4.02, 4.45)
if (fClear > 0) {
  c.save()
  c.translate(480, 232)
  c.scale(0.86 + 0.14 * fClear, 0.86 + 0.14 * fClear)
  c.globalAlpha = fClear
  // Crisp double-framed 16-bit console dialog box
  box(-256, -108, 512, 216, 'rgba(14,7,32,0.95)', 6)
  frameBox(-256, -108, 512, 216, '#ffffff', 4)
  frameBox(-248, -100, 496, 200, '#ffd23f', 2)
  text('STAGE CLEAR!', 0, -52, 36, '#ffd23f', 'Menlo', 800)
  text('SCORE  ' + scoreStr + '   ·   COMBO x12', 0, -14, 17, '#3ff0ff', 'Menlo', 800)
  // 3 Pixel Star Rank Medals stamping in sequentially (2 ready by 4.6s, 3rd + fireworks by 5.2s)
  for (let s = 0; s < 3; s++) {
    const sf = phase(4.12 + s * 0.28, 4.38 + s * 0.28)
    if (sf > 0) {
      c.save()
      c.translate(-86 + s * 86, 30)
      c.scale(1.3 - 0.3 * sf, 1.3 - 0.3 * sf)
      drawSprite(STAR, 0, 0, 5.5, { '1': '#ffd23f' })
      c.restore()
    }
  }
  const blinkStart = Math.floor(time * 3.6) % 2
  text(blinkStart ? '> PRESS START FOR NEXT STAGE <' : '  PRESS START FOR NEXT STAGE  ', 0, 82, 14, '#d9ccff', 'Menlo', 700)
  c.restore()
}

// Bottom arcade cabinet status strip
const comboW = 360 * clamp(destroyed / 12)
box(300, 492, 360, 22, '#1b0f3a', 3)
box(300, 492, comboW, 22, time > 4.0 ? '#6bff8a' : '#ff4fa3', 3)
frameBox(300, 492, 360, 22, '#d9ccff', 2)
text(time > 4.0 ? 'WAVE CLEARED · 100%' : 'WAVE PROGRESS · ' + Math.round((destroyed / 12) * 100) + '%', 480, 508, 12, '#ffffff', 'Menlo', 800)

// Crisp CRT scanlines over entire 16-bit viewport
for (let y = 0; y < 540; y += 4) line(0, y, 960, y, 'rgba(0,0,0,0.22)', 1.2)
c.restore()
c.textAlign = 'center'
```

### X14 · CRT terminal

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Vintage curved green phosphor CRT terminal: power-on scanline bloom, command typing,
// glowing block-letter banner, make-style [ OK ] build logs, progress bar & live telemetry.
bg('#0b0f0d')
// Subtle outer studio desk surface & monitor casing shadow
shade(480, 270, 520, '#10241844')

// Molded dark charcoal retro CRT bezel housing
c.save()
c.shadowColor = 'rgba(0,0,0,0.75)'
c.shadowBlur = 32
c.shadowOffsetY = 10
box(22, 16, 916, 508, '#1a201d', 28)
c.restore()
// Inner recessed chamfered monitor lip
box(32, 26, 896, 488, '#111614', 22)
// Top bezel ventilation slots
for (let i = 0; i < 18; i++) box(316 + i * 18, 19, 10, 4, '#0c100e', 1)

// Curved near-black green phosphor glass viewport (#031208)
const sx = 44, sy = 36, sw = 872, sh = 460
box(sx, sy, sw, sh, '#031208', 18)
c.save()
c.beginPath()
c.roundRect(sx, sy, sw, sh, 18)
c.clip()

// Power-on CRT horizontal expansion flash (t = 0..0.48s)
const warm = phase(0.0, 0.48)
if (warm < 1) {
  box(sx, sy + sh / 2 - (sh / 2) * warm, sw, Math.max(4, sh * warm), '#062010')
  box(sx, sy + sh / 2 - 2, sw, 4, 'rgba(134,255,175,' + (1 - warm).toFixed(3) + ')')
}

// Phosphor center ambient bloom
shade(480, 256, 420, '#115e3055')

// Terminal top system bar
box(sx, sy, sw, 34, 'rgba(70,255,138,0.12)')
line(sx, sy + 34, sx + sw, sy + 34, 'rgba(70,255,138,0.32)', 1.2)
c.textAlign = 'left'
c.fillStyle = '#46ff8a'; c.font = '700 13px "Menlo", monospace'
c.fillText('PHOSPHOR-OS 4.2  //  TTY01  //  1920x1080@30', 64, 58)
c.textAlign = 'right'
c.fillStyle = '#ffc24a'
const cpuPct = Math.round(28 + 48 * phase(1.4, 3.8) - 24 * phase(4.2, 5.2) + 4 * sin(time * 9))
c.fillText('CPU ' + cpuPct + '%   MEM 61%   NET OK', 894, 58)

const PHOS = '#46ff8a', AMBER = '#ffc24a', DIM = '#218c4a'
c.shadowColor = '#46ff8a'
c.shadowBlur = 9

// Beat 1 (0.15..1.9s): Prompt command typing + glowing geometric block-letter banner ("PIPELINE")
const cmd1 = 'user@studio:~$ ./run-build --scene=editorial --verify'
const c1Len = Math.max(0, Math.floor((time - 0.18) * 44))
c.textAlign = 'left'
c.fillStyle = PHOS; c.font = '700 16px "Menlo", monospace'
c.fillText(cmd1.slice(0, c1Len), 68, 98)
if (time < 1.55 && Math.floor(time * 4) % 2 === 0) {
  box(68 + Math.min(cmd1.length, c1Len) * 9.65, 83, 10, 18, PHOS)
}

// Crisp ASCII-style block banner rendered as sharp phosphor matrix bars (reveals line-by-line 0.7..1.6s)
const bannerLines = [
  '  ██████   ██████  ███    ███ ██████  ██ ██      ███████ ',
  ' ██       ██    ██ ████  ████ ██   ██ ██ ██      ██      ',
  ' ██       ██    ██ ██ ████ ██ ██████  ██ ██      █████   ',
  '  ██████   ██████  ██  ██  ██ ██      ██ ███████ ███████ ',
]
c.font = '700 13px "Menlo", monospace'
bannerLines.forEach((bl, bi) => {
  const bf = clamp((time - 0.65 - bi * 0.18) / 0.22)
  if (bf > 0) {
    c.fillStyle = bi === 2 ? AMBER : PHOS
    c.fillText(bl.slice(0, Math.floor(bl.length * bf)), 66, 126 + bi * 16)
  }
})

// Beat 2 (1.6..3.9s): make-style build log lines with amber timing & bright green [ OK ] tags
const makeSteps = [
  { t: '[01/04] mount asset graph    /workspace/reel', ms: ' 84ms', s: 1.62 },
  { t: '[02/04] align audio beats    180 frames sync', ms: '142ms', s: 2.12 },
  { t: '[03/04] compile vector pass  2x supersample ', ms: '216ms', s: 2.62 },
  { t: '[04/04] audit contrast & fps zero warnings  ', ms: ' 68ms', s: 3.12 },
]
makeSteps.forEach((st, idx) => {
  const dt = time - st.s
  if (dt <= 0) return
  const y = 216 + idx * 30
  const chars = Math.floor(dt * 72)
  c.textAlign = 'left'
  c.fillStyle = '#82ffad'; c.font = '600 15px "Menlo", monospace'
  c.fillText(st.t.slice(0, chars), 68, y)
  if (dt > 0.42) {
    c.fillStyle = AMBER; c.fillText(st.ms, 492, y)
    c.fillStyle = PHOS; c.font = '800 15px "Menlo", monospace'
    c.fillText('[ OK ]', 562, y)
  } else {
    const spin = ['|', '/', '-', '\\'][Math.floor(time * 12) % 4]
    c.fillStyle = AMBER; c.fillText('[ ' + spin + '  ]', 562, y)
  }
})

// Right-side live phosphor oscilloscope & memory telemetry panel (visible after 1.5s)
const scopeF = phase(1.45, 2.1)
if (scopeF > 0) {
  c.save()
  c.globalAlpha = scopeF
  frameBox(650, 198, 240, 134, 'rgba(70,255,138,0.35)', 1.5)
  c.fillStyle = AMBER; c.font = '700 11px "Menlo", monospace'
  c.textAlign = 'left'; c.fillText('LIVE SIGNAL // BUS 01', 664, 218)
  // Oscilloscope grid
  line(660, 272, 880, 272, 'rgba(70,255,138,0.18)', 1)
  c.beginPath()
  for (let gx = 0; gx <= 216; gx += 4) {
    const amp = time > 3.9 ? 10 : 28
    const gy = 272 + sin(gx * 0.09 + time * 9.5) * amp * sin(gx * 0.015) + cos(gx * 0.17 - time * 6) * (amp * 0.35)
    if (gx === 0) c.moveTo(662 + gx, gy)
    else c.lineTo(662 + gx, gy)
  }
  c.strokeStyle = PHOS; c.lineWidth = 2; c.stroke()
  c.fillStyle = '#82ffad'; c.font = '600 11px "Menlo", monospace'
  c.fillText('LATENCY: 0.42ms   DROP: 0', 664, 322)
  c.restore()
}

// Wide segmented phosphor progress bar filling across 1.65..3.95s
if (time > 1.6) {
  const prog = phase(1.65, 3.92)
  const cells = 34, filled = Math.round(prog * cells)
  c.textAlign = 'left'
  c.fillStyle = AMBER; c.font = '700 14px "Menlo", monospace'
  c.fillText('BUILD', 68, 358)
  frameBox(128, 342, 476, 22, PHOS, 1.5)
  for (let k = 0; k < filled; k++) {
    box(133 + k * 13.8, 346, 10.5, 14, k > 28 ? AMBER : PHOS, 1)
  }
  c.fillStyle = PHOS; c.font = '800 16px "Menlo", monospace'
  c.fillText(String(Math.round(prog * 100)).padStart(3, ' ') + '%', 618, 359)
}

// Beat 3 (3.85..6.0s): `stats` glowing summary metric card + closing `deploy && exit` command
const fStat = phase(3.85, 4.32)
if (fStat > 0) {
  c.save()
  c.globalAlpha = fStat
  box(68, 382, 822, 62, 'rgba(70,255,138,0.09)', 4)
  frameBox(68, 382, 822, 62, AMBER, 1.8)
  c.textAlign = 'left'
  c.fillStyle = AMBER; c.font = '800 28px "Menlo", monospace'
  c.fillText('180 FRAMES', 90, 422)
  line(286, 394, 286, 434, 'rgba(255,194,74,0.35)', 1.5)
  c.fillStyle = PHOS; c.font = '800 28px "Menlo", monospace'
  c.fillText('0.51s RENDER', 310, 422)
  line(542, 394, 542, 434, 'rgba(255,194,74,0.35)', 1.5)
  c.fillStyle = '#ffffff'; c.font = '800 22px "Menlo", monospace'
  c.fillText('STATUS: PASS', 568, 420)
  c.restore()
}

// Final interactive command line typing out across 4.55..5.75s
if (time > 4.45) {
  const cmd2 = 'user@studio:~$ deploy --master out_1080p.mp4 && exit'
  const c2Len = Math.max(0, Math.floor((time - 4.55) * 42))
  c.textAlign = 'left'
  c.fillStyle = PHOS; c.font = '700 16px "Menlo", monospace'
  c.fillText(cmd2.slice(0, c2Len), 68, 476)
  if (Math.floor(time * 3.4) % 2 === 0) {
    box(68 + Math.min(cmd2.length, c2Len) * 9.65, 461, 10, 18, PHOS)
  }
}

c.shadowBlur = 0
// Rolling phosphor vertical refresh beam & dense CRT scanlines
const scanY = sy + ((time * 115) % sh)
box(sx, scanY, sw, 36, 'rgba(70,255,138,0.065)')
for (let y = sy; y < sy + sh; y += 3.5) line(sx, y, sx + sw, y, 'rgba(0,0,0,0.32)', 1.2)

// Slight curved CRT corner vignette + curved glass reflection highlight
const vig = c.createRadialGradient(480, 266, 260, 480, 266, 510)
vig.addColorStop(0, 'rgba(0,0,0,0)')
vig.addColorStop(1, 'rgba(0,0,0,0.52)')
box(sx, sy, sw, sh, vig)
path('M68 56Q260 40 460 48Q240 54 68 122Z', 'rgba(255,255,255,0.045)')
c.restore()

// Hardware power LED & embossed bezel markings
dot(878, 510, 4.5, '#46ff8a')
shade(878, 510, 14, '#46ff8a55')
c.textAlign = 'left'; c.fillStyle = '#4b5a52'; c.font = '700 10px "Menlo", monospace'
c.fillText('TRINITRON-P31  //  PWR', 58, 513)
c.textAlign = 'center'
```

### X15 · Thermal receipt

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Thermal receipt printer on a teal tabletop (#2e5b5f -> #1c3b3f): motorized bottom printer feeds
// serrated thermal paper upward line-by-line, ticks items, stamps bold crimson PAID seal, then tears cleanly!
const deskG = c.createLinearGradient(0, 0, 960, 540)
deskG.addColorStop(0, '#3c7277')
deskG.addColorStop(0.52, '#2e5b5f')
deskG.addColorStop(1, '#1d3d41')
bg(deskG)
// Subtle tabletop matte grain & soft desk lamp glow
shade(480, 180, 420, '#8ad2d626')
for (let x = 0; x < 960; x += 64) line(x, 0, x, 540, 'rgba(255,255,255,0.024)', 1)

// Receipt geometry & 3-beat motorized motion:
// Beat 1-2 (0.15..3.85s): rises upward out of bottom printer slot (y=446) in subtle stepper pulses
// Beat 3 (3.95..4.35s): crimson stamp slams down; (4.9..5.9s): receipt tears off upward with 4.5 deg peel!
const rawFeed = clamp((time - 0.15) / 3.65)
// Add subtle authentic stepper-motor micro-detents while feeding
const stepFeed = rawFeed < 1 ? clamp(rawFeed + sin(rawFeed * 18 * pi) * 0.008) : 1
const feedH = 54 + 344 * ease(stepFeed)

const tearF = phase(4.88, 5.88)
const tearLift = tearF * 48
const tearRot = -tearF * 0.075
const stampF = phase(3.92, 4.24)
const stampBounce = (time > 3.92 && time < 4.42) ? sin((time - 3.92) * 28) * (1 - (time - 3.92) / 0.5) * 2.5 : 0

const slotY = 446
const paperW = 356
const paperX = 480 - paperW / 2

// Draw freshly emerging stub inside slot once torn
if (tearF > 0.12) {
  const stubH = 18 * tearF
  c.beginPath()
  c.moveTo(paperX, slotY)
  c.lineTo(paperX, slotY - stubH)
  for (let x = paperX; x < paperX + paperW; x += 14) {
    c.lineTo(x + 7, slotY - stubH - 5)
    c.lineTo(Math.min(paperX + paperW, x + 14), slotY - stubH)
  }
  c.lineTo(paperX + paperW, slotY)
  c.closePath()
  c.fillStyle = '#ece7da'
  c.fill()
}

// Receipt paper clipped strictly above printer slot (before tearing) and transformed cleanly when torn
c.save()
if (tearF < 0.01) {
  c.beginPath()
  c.rect(0, 0, 960, slotY + 2)
  c.clip()
}
c.translate(480, slotY - tearLift + stampBounce)
c.rotate(tearRot)
c.translate(-480, -slotY)

const topY = slotY - feedH
const botY = slotY

// Soft tabletop cast shadow beneath receipt (widens dynamically as receipt lifts off desk when torn!)
c.save()
c.shadowColor = 'rgba(10,24,26,' + (0.34 + 0.14 * tearF).toFixed(3) + ')'
c.shadowBlur = 18 + 20 * tearF
c.shadowOffsetX = 6 + 10 * tearF
c.shadowOffsetY = 8 + 14 * tearF
c.beginPath()
c.moveTo(paperX, topY + 6)
for (let x = paperX; x < paperX + paperW; x += 14) {
  c.lineTo(x + 7, topY)
  c.lineTo(Math.min(paperX + paperW, x + 14), topY + 6)
}
c.lineTo(paperX + paperW, botY - (tearF > 0 ? 6 : 0))
if (tearF > 0) {
  for (let x = paperX + paperW; x > paperX; x -= 14) {
    c.lineTo(x - 7, botY)
    c.lineTo(Math.max(paperX, x - 14), botY - 6)
  }
} else {
  c.lineTo(paperX, botY)
}
c.closePath()
c.fillStyle = '#f6f3ea'
c.fill()
c.restore()

// Clip all printed ink strictly inside the paper strip so zero text ever overflows!
c.save()
c.beginPath()
c.rect(paperX + 4, topY + 6, paperW - 8, Math.max(0, feedH - 12))
c.clip()

// Subtle thermal paper sheen gradient
const pSheen = c.createLinearGradient(paperX, topY, paperX + paperW, topY)
pSheen.addColorStop(0, 'rgba(44,48,56,0.04)')
pSheen.addColorStop(0.18, 'rgba(255,255,255,0.22)')
pSheen.addColorStop(0.85, 'rgba(255,255,255,0)')
pSheen.addColorStop(1, 'rgba(44,48,56,0.05)')
box(paperX, topY, paperW, feedH, pSheen)

const INK = '#2c3038', MUTED = '#666c75', RED = '#d23a3a'
const y0 = topY + 34

// Receipt header
text('STUDIO TIME LEDGER', 480, y0, 20, INK, 'Helvetica Neue', 800)
text('@{t1}  ·  NO.0428', 480, y0 + 21, 11.5, MUTED, 'PingFang SC', 600)
text('2026-05-18   14:32   TERM #02', 480, y0 + 38, 10.5, MUTED, 'Menlo', 600)

// Dashed rule helper
function dashRule(yy) {
  c.save()
  c.setLineDash([5, 4])
  line(paperX + 24, yy, paperX + paperW - 24, yy, '#9ca3af', 1.3)
  c.restore()
}
dashRule(y0 + 50)

// Itemized checklist rows with animated checkmarks ticking on
const items = [
  { name: '01  @{t2}', price: '120.00', tickAt: 1.05 },
  { name: '02  @{t3}', price: '180.00', tickAt: 1.72 },
  { name: '03  @{t4}', price: '240.00', tickAt: 2.38 },
  { name: '04  @{t5}', price: '-400.00', tickAt: 3.02, save: true },
]
items.forEach((it, idx) => {
  const ry = y0 + 78 + idx * 32
  const ticked = time >= it.tickAt
  // Checkbox box
  frameBox(paperX + 24, ry - 12, 13, 13, INK, 1.4)
  if (ticked) {
    c.strokeStyle = it.save ? RED : INK
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(paperX + 27, ry - 5)
    c.lineTo(paperX + 30, ry - 1)
    c.lineTo(paperX + 36, ry - 10)
    c.stroke()
  }
  c.textAlign = 'left'
  c.fillStyle = INK; c.font = '600 13.5px "PingFang SC", sans-serif'
  c.fillText(it.name, paperX + 46, ry)
  c.textAlign = 'right'
  c.fillStyle = it.save ? RED : INK; c.font = '700 13.5px "Menlo", monospace'
  c.fillText(it.price, paperX + paperW - 24, ry)
})

dashRule(y0 + 196)
dashRule(y0 + 201)

// Total summary line
c.textAlign = 'left'
c.fillStyle = INK; c.font = '800 17px "PingFang SC", sans-serif'
c.fillText('TOTAL @{t6}', paperX + 24, y0 + 230)
c.textAlign = 'right'
c.fillStyle = RED; c.font = '800 22px "Menlo", monospace'
c.fillText('¥ 140.00', paperX + paperW - 24, y0 + 231)

// Crisp thermal barcode at bottom of receipt
const bcY = y0 + 252
for (let i = 0; i < 58; i++) {
  const bw = 1.2 + rand(i * 13 + 5) * 2.8
  if (rand(i * 7 + 2) > 0.25) box(paperX + 42 + i * 4.7, bcY, bw, 36, INK)
}
c.textAlign = 'center'
text('* 0428 - LEDGER - 2026 *', 480, bcY + 52, 10, MUTED, 'Menlo', 600)
text('THANK YOU  ·  @{t7}', 480, bcY + 70, 11, INK, 'PingFang SC', 700)

// Bold crimson rubber PAID stamp slamming onto receipt at t = 3.92s
if (stampF > 0) {
  const sc = 1.55 - 0.55 * stampF
  local(576, y0 + 180, -0.26, () => {
    c.save()
    c.scale(sc, sc)
    c.globalAlpha = 0.88 * stampF
    frameBox(-56, -24, 112, 48, RED, 3)
    frameBox(-51, -19, 102, 38, RED, 1.2)
    text('@{t8}', 0, -1, 16, RED, 'PingFang SC', 800)
    text('PAID · OK', 0, 14, 9.5, RED, 'Menlo', 800)
    c.restore()
  })
}
c.restore() // end ink clip
c.restore() // end receipt transform

// Dark matte thermal receipt printer anchored cleanly along the bottom edge
c.save()
c.shadowColor = 'rgba(0,0,0,0.48)'
c.shadowBlur = 24
c.shadowOffsetY = -6
box(228, 434, 504, 116, '#181c22', [16, 16, 0, 0])
c.restore()
// Beveled top metallic printer cowl & recessed paper exit slot
box(242, 442, 476, 16, '#0a0c10', 6)
// Serrated metallic tear-bar teeth along slot front edge
for (let tx = 298; tx < 662; tx += 10) {
  path('M' + tx + ' 458L' + (tx + 5) + ' 452L' + (tx + 10) + ' 458Z', '#3b424d')
}
// Front control strip with live printer status LEDs
box(252, 474, 456, 36, '#222831', 8)
const isPrinting = time > 0.15 && time < 3.85
const ledGreen = isPrinting ? (Math.floor(time * 8) % 2 ? '#39d353' : '#14532d') : '#39d353'
dot(276, 492, 5, ledGreen)
if (ledGreen === '#39d353') shade(276, 492, 14, '#39d35355')
dot(296, 492, 5, tearF > 0 ? '#ff5a4f' : '#ffb000')
c.textAlign = 'left'
c.fillStyle = '#cbd5e1'; c.font = '700 11.5px "Menlo", monospace'
c.fillText(isPrinting ? 'FEEDING PAPER · 80MM THERMAL' : (tearF > 0.1 ? 'SLIP TORN · READY' : 'PRINT COMPLETE · STAMPED'), 316, 496)
c.textAlign = 'right'
c.fillStyle = '#64748b'; c.font = '700 11px "Menlo", monospace'
c.fillText('PRINTER #04', 690, 496)
c.textAlign = 'center'
```

### X16 · Transit map

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Vignelli / Beck cream-paper transit diagram (#f4f0e6): thick 45-degree rounded lines in terracotta,
// navy & sage teal, capsule interchange hubs, animated metro trains & navy station signage.
const camS = 1.08 - 0.08 * phase(0, 1.7)
const camX = (1 - phase(0, 1.7)) * 75
bg('#f4f0e6')

c.save()
c.translate(480, 270)
c.scale(camS, camS)
c.translate(-480 + camX, -270)

// Faint cartographic coordinate grid & subtle warm paper grain
for (let x = 40; x < 960; x += 40) line(x, 0, x, 540, 'rgba(29,29,34,0.042)', 1)
for (let y = 40; y < 540; y += 40) line(0, y, 960, y, 'rgba(29,29,34,0.042)', 1)
// Subtle river ribbon running diagonally across cream map paper (classic transit map geography)
path('M-20 470L240 470L340 370L560 370L690 500L980 500L980 545L-20 545Z', 'rgba(35,64,142,0.055)')

const TERRA = '#d9774f', NAVY = '#23408e', TEAL = '#2e8b6f', INK = '#1d1d22', MUTED = '#6f6a60'

// Top-left Navy Station Signage Board (#1f2a44)
const fSign = phase(0.05, 0.75)
c.save()
c.translate(0, (1 - fSign) * -28)
c.globalAlpha = fSign
box(36, 28, 324, 86, '#1f2a44', 8)
box(36, 28, 12, 86, TERRA, [8, 0, 0, 8])
c.textAlign = 'left'
c.fillStyle = '#ffffff'; c.font = '800 20px "PingFang SC", sans-serif'
c.fillText('@{t1}', 64, 62)
c.fillStyle = '#cbd5e1'; c.font = '700 11px "Menlo", monospace'
c.fillText('METRO LINE 01  ·  01 ORIGIN -> 06 TERMINUS', 64, 84)
// Compact 3-line legend pills inside sign
;[[TERRA, 'L1 @{t2}', 64], [NAVY, 'L2 @{t3}', 148], [TEAL, 'L3 @{t4}', 232]].forEach(([col, nm, lx]) => {
  box(lx, 96, 16, 6, col, 3)
  c.fillStyle = '#e2e8f0'; c.font = '600 10.5px "PingFang SC", sans-serif'
  c.fillText(nm, lx + 21, 103)
})
c.restore()

// Three Octilinear 45-degree metro route paths drawn progressively across Beat 1 & Beat 2
const pMain = phase(0.2, 2.75)
const pNavy = phase(1.85, 3.65)
const pTeal = phase(2.15, 3.95)

// Soft map shadows underneath tracks for tactile relief
c.save()
c.translate(0, 3)
stroke('M88 228H318L422 332H838', pMain, 'rgba(29,29,34,0.09)', 13, false)
stroke('M178 446L292 332H422L542 212H846', pNavy, 'rgba(29,29,34,0.08)', 11, false)
stroke('M422 126V332L512 422H736', pTeal, 'rgba(29,29,34,0.08)', 10, false)
c.restore()

// Colored transit routes
stroke('M88 228H318L422 332H838', pMain, TERRA, 12, false)
stroke('M178 446L292 332H422L542 212H846', pNavy, NAVY, 10, false)
stroke('M422 126V332L512 422H736', pTeal, TEAL, 9, false)

// Main Line 1 numbered stations (white-ringed dots + crisp labels)
const mainStops = [
  { x: 108, y: 228, num: '01', nm: '@{t5}', sub: 'ORIGIN', dy: -26, d: 0.35 },
  { x: 248, y: 228, num: '02', nm: '@{t6}', sub: 'PROTOTYPE', dy: -26, d: 0.95 },
  { x: 422, y: 332, num: '03', nm: '@{t7}', sub: 'CENTRAL HUB', dy: 42, hub: true, d: 1.65 },
  { x: 576, y: 332, num: '04', nm: '@{t8}', sub: 'ITERATE', dy: 34, d: 2.15 },
  { x: 706, y: 332, num: '05', nm: '@{t9}', sub: 'SYSTEM', dy: -26, d: 2.55 },
  { x: 836, y: 332, num: '06', nm: '@{t10}', sub: 'TERMINUS', dy: -26, term: true, d: 2.9 },
]

// Helper to draw station marker
mainStops.forEach(s => {
  const f = phase(s.d, s.d + 0.5)
  if (f <= 0) return
  c.save()
  c.globalAlpha = f
  if (s.hub) {
    // Classic Vignelli capsule interchange hub connecting L1 + L2 + L3
    box(s.x - 22, s.y - 14, 44, 28, '#ffffff', 14)
    c.strokeStyle = INK; c.lineWidth = 4.2
    c.beginPath(); c.roundRect(s.x - 22, s.y - 14, 44, 28, 14); c.stroke()
    dot(s.x - 9, s.y, 4.5, TERRA); dot(s.x, s.y, 4.5, NAVY); dot(s.x + 9, s.y, 4.5, TEAL)
    // Subtle radar pulse around hub once unlocked
    const pr = 18 + ((time * 22) % 24)
    c.save(); c.globalAlpha = f * (1 - (pr - 18) / 24) * 0.45
    ring(s.x, s.y, pr, TERRA, 2); c.restore()
  } else if (s.term) {
    dot(s.x, s.y, 15, TERRA)
    ring(s.x, s.y, 15, INK, 3.5)
    dot(s.x, s.y, 6, '#ffffff')
  } else {
    dot(s.x, s.y, 9.5, '#ffffff')
    ring(s.x, s.y, 9.5, INK, 3.2)
  }
  // Number badge pill + Chinese/English station name
  const ly = s.y + s.dy
  box(s.x - 42, ly - 12, 22, 16, s.term ? TERRA : '#1f2a44', 4)
  text(s.num, s.x - 31, ly, 10, '#ffffff', 'Menlo', 800)
  c.textAlign = 'left'
  c.fillStyle = INK; c.font = '800 13.5px "PingFang SC", sans-serif'
  c.fillText(s.nm, s.x - 15, ly + 1)
  c.fillStyle = MUTED; c.font = '700 9.5px "Menlo", monospace'
  c.fillText(s.sub, s.x - 42, ly + (s.dy < 0 ? -17 : 15))
  c.restore()
})

// Branch stations on Navy L2 & Teal L3
const branchStops = [
  { x: 214, y: 410, nm: '@{t11}', col: NAVY, dx: 18, dy: 4, d: 2.2 },
  { x: 602, y: 212, nm: '@{t12}', col: NAVY, dx: 0, dy: -18, d: 2.8 },
  { x: 774, y: 212, nm: '@{t13}', col: NAVY, dx: 0, dy: -18, d: 3.3 },
  { x: 422, y: 156, nm: '@{t14}', col: TEAL, dx: 16, dy: 4, d: 2.4 },
  { x: 582, y: 422, nm: '@{t15}', col: TEAL, dx: 0, dy: -16, d: 3.2 },
]
branchStops.forEach(bs => {
  const f = phase(bs.d, bs.d + 0.55)
  if (f <= 0) return
  c.save(); c.globalAlpha = f
  dot(bs.x, bs.y, 7.5, '#ffffff'); ring(bs.x, bs.y, 7.5, bs.col, 3)
  c.textAlign = bs.dx > 0 ? 'left' : 'center'
  c.fillStyle = '#334155'; c.font = '700 12px "PingFang SC", sans-serif'
  c.fillText(bs.nm, bs.x + bs.dx, bs.y + bs.dy)
  c.restore()
})

// Polyline point sampler for smooth train motion
function samplePath(pts, frac) {
  const lens = []
  let total = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
    lens.push(d); total += d
  }
  let target = clamp(frac) * total
  for (let i = 0; i < lens.length; i++) {
    if (target <= lens[i] || i === lens.length - 1) {
      const k = lens[i] > 0 ? target / lens[i] : 0
      const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k
      const y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k
      const ang = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0])
      return { x, y, ang }
    }
    target -= lens[i]
  }
  return { x: pts[0][0], y: pts[0][1], ang: 0 }
}

// Train 1 (Terracotta Express): departs 0.7s, arrives Terminus at 4.25s
const tr1Pts = [[108, 228], [318, 228], [422, 332], [836, 332]]
const tr1F = phase(0.7, 4.25)
const tr1 = samplePath(tr1Pts, tr1F)
local(tr1.x, tr1.y, tr1.ang, () => {
  shade(0, 0, 24, '#d9774f66')
  box(-18, -7, 36, 14, '#1f2a44', 6)
  box(-14, -4, 28, 8, TERRA, 3)
  box(6, -3, 6, 6, '#fff8eb', 2)
})

// Train 2 (Navy Commuter) & Train 3 (Teal Loop) keep moving cleanly through 6.0s!
if (time > 2.4) {
  const tr2 = samplePath([[178, 446], [292, 332], [422, 332], [542, 212], [846, 212]], clamp((time - 2.4) / 3.5))
  local(tr2.x, tr2.y, tr2.ang, () => {
    box(-14, -5.5, 28, 11, '#ffffff', 5)
    box(-11, -3.5, 22, 7, NAVY, 3)
  })
}
if (time > 2.9) {
  const tr3 = samplePath([[422, 126], [422, 332], [512, 422], [736, 422]], clamp((time - 2.9) / 3.1))
  local(tr3.x, tr3.y, tr3.ang, () => {
    box(-12, -5, 24, 10, '#ffffff', 5)
    box(-9, -3, 18, 6, TEAL, 2.5)
  })
}

// Top-right Live Next-Stop Announcement Display
box(666, 28, 258, 52, '#1f2a44', 8)
const curIdx = Math.min(5, Math.floor(tr1F * 5.99))
const arrived = tr1F >= 0.99
const blinkDoor = arrived && Math.floor(time * 3.4) % 2 === 0
dot(686, 54, 5, arrived ? (blinkDoor ? '#39d353' : '#1f2a44') : TERRA)
c.textAlign = 'left'
c.fillStyle = '#94a3b8'; c.font = '700 10px "Menlo", monospace'
c.fillText(arrived ? 'TERMINUS ARRIVED · DOORS OPEN' : 'NEXT STATION · @{t16}', 702, 46)
c.fillStyle = '#ffffff'; c.font = '800 14.5px "PingFang SC", sans-serif'
c.fillText(mainStops[curIdx].num + '  ' + mainStops[curIdx].nm, 702, 67)

// Beat 3 Climax: Commemorative Terminus Ticket Card sliding in at bottom-right (3.95..6.0s)
const fTick = phase(3.95, 4.55)
if (fTick > 0) {
  c.save()
  c.translate((1 - fTick) * 44, 0)
  c.globalAlpha = fTick
  // Physical transit ticket with left/right punch notches
  box(616, 444, 308, 72, '#ffffff', 8)
  frameBox(616, 444, 308, 72, '#1f2a44', 2)
  box(616, 444, 96, 72, TERRA, [8, 0, 0, 8])
  dot(616, 480, 7, '#f4f0e6'); dot(924, 480, 7, '#f4f0e6')
  text('6 STOPS', 664, 476, 17, '#ffffff', 'Menlo', 800)
  text('18 MIN', 664, 497, 12, '#fff1e6', 'Menlo', 700)
  c.textAlign = 'left'
  c.fillStyle = INK; c.font = '800 15px "PingFang SC", sans-serif'
  c.fillText('@{t17} · @{t10}', 728, 474)
  c.fillStyle = MUTED; c.font = '700 10.5px "Menlo", monospace'
  c.fillText('PASS VALID · ALL LINES SYNCED', 728, 496)
  c.restore()
}

c.restore()
c.textAlign = 'center'
```

### X17 · Blueprint

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Cyanotype engineering blueprint (#17508c): architectural double border & grid, concentric CAD
// turbine assembly with rotating inner core, caliper dimensions, 3-step balloon diagram,
// magnified Section A-A loupe & formal engineering title block.
bg('#17508c')
const bgVig = c.createRadialGradient(360, 265, 80, 480, 270, 620)
bgVig.addColorStop(0, 'rgba(46,125,204,0.34)')
bgVig.addColorStop(1, 'rgba(10,36,72,0.58)')
bg(bgVig)

// Fine minor & major cyanotype drafting grid
grid(20, 'rgba(232,244,255,0.065)')
grid(100, 'rgba(232,244,255,0.16)')

const LINE = '#eef6ff', FAINT = 'rgba(232,244,255,0.34)', YEL = '#ffd166', CYAN = '#7dd3fc'

// Architectural double sheet border with alphanumeric drawing zones (A-D, 1-3)
frameBox(22, 18, 916, 504, 'rgba(238,246,255,0.82)', 2)
frameBox(30, 26, 900, 488, 'rgba(238,246,255,0.34)', 1)
;['A', 'B', 'C', 'D'].forEach((ch, i) => {
  const zx = 142 + i * 225
  text(ch, zx, 40, 9.5, 'rgba(238,246,255,0.62)', 'Menlo', 700)
  if (i > 0) line(30 + i * 225, 18, 30 + i * 225, 26, 'rgba(238,246,255,0.6)', 1)
})
;['1', '2', '3'].forEach((ch, i) => {
  const zy = 108 + i * 162
  text(ch, 39, zy, 9.5, 'rgba(238,246,255,0.62)', 'Menlo', 700)
})

// Beat 1 (0.1..2.2s): Main concentric CAD structural assembly on left (cx=286, cy=272)
const cx = 286, cy = 272
const pOuter = phase(0.12, 1.85)
const pInner = phase(0.75, 2.35)
const rotCore = time * 0.28

// Construction centerlines
c.save()
c.setLineDash([10, 5, 2, 5])
line(86, cy, 486, cy, FAINT, 1.2)
line(cx, 74, cx, 470, FAINT, 1.2)
c.restore()

// Concentric CAD rings drafting smoothly with active drafting sweep needle
ring(cx, cy, 142, LINE, 2.5, -pi / 2, -pi / 2 + 2 * pi * pOuter)
ring(cx, cy, 124, CYAN, 1.2, -pi / 2, -pi / 2 + 2 * pi * pOuter)
ring(cx, cy, 94, LINE, 2, 0, 2 * pi * pInner)
ring(cx, cy, 56, CYAN, 1.6, pi * 0.3, pi * 0.3 + 2 * pi * pInner)
ring(cx, cy, 24, YEL, 2.4, 0, 2 * pi * pInner)

// Live drafting compass sweep arm during Beat 1
if (pOuter < 0.99 && pOuter > 0.02) {
  const aSw = -pi / 2 + 2 * pi * pOuter
  line(cx, cy, cx + cos(aSw) * 142, cy + sin(aSw) * 142, YEL, 1.4)
  dot(cx + cos(aSw) * 142, cy + sin(aSw) * 142, 4, YEL)
}

// Rotating internal precision turbine vanes, keyway & 12-bolt pitch circle
c.save()
c.globalAlpha = pInner
// 12 precision bolt holes on R=109 pitch circle
for (let i = 0; i < 12; i++) {
  const a = i * (pi / 6) + rotCore * 0.25
  const bx = cx + cos(a) * 109, by = cy + sin(a) * 109
  dot(bx, by, 5, '#17508c')
  ring(bx, by, 5, LINE, 1.4)
  line(bx - 7, by, bx + 7, by, FAINT, 0.8)
}
// 8 structural radial ribs rotating gently
for (let i = 0; i < 8; i++) {
  const a = i * (pi / 4) + rotCore
  line(cx + cos(a) * 26, cy + sin(a) * 26, cx + cos(a) * 56, cy + sin(a) * 56, YEL, 2.2)
  line(cx + cos(a + 0.14) * 58, cy + sin(a + 0.14) * 58, cx + cos(a + 0.04) * 92, cy + sin(a + 0.04) * 92, LINE, 1.4)
}
// Left mounting flange bracket silhouette with hidden dashed bolt bores
frameBox(82, 222, 62, 100, LINE, 2)
line(82, 248, 144, 248, CYAN, 1.2)
line(82, 296, 144, 296, CYAN, 1.2)
c.save(); c.setLineDash([4, 3])
line(82, 264, 144, 264, FAINT, 1)
line(82, 280, 144, 280, FAINT, 1)
c.restore()
c.restore()

// Caliper dimension extension lines & arrows (Beat 2)
const pDim = phase(1.65, 2.6)
if (pDim > 0) {
  c.save(); c.globalAlpha = pDim
  // Horizontal overall diameter caliper below assembly
  line(cx - 142, cy + 148, cx - 142, cy + 186, FAINT, 1)
  line(cx + 142, cy + 148, cx + 142, cy + 186, FAINT, 1)
  line(cx - 142, cy + 178, cx + 142, cy + 178, YEL, 1.5)
  path('M' + (cx - 142) + ' ' + (cy + 178) + 'l10 -4v8Z', YEL)
  path('M' + (cx + 142) + ' ' + (cy + 178) + 'l-10 -4v8Z', YEL)
  box(cx - 56, cy + 167, 112, 22, '#17508c')
  text('Ø 284.0 mm', cx, cy + 182, 12.5, YEL, 'Menlo', 800)

  // Vertical height dimension on left
  line(54, 130, 270, 130, FAINT, 1)
  line(54, 414, 270, 414, FAINT, 1)
  line(62, 130, 62, 414, CYAN, 1.2)
  local(52, 272, -pi / 2, () => text('H 284.0', 0, 4, 10.5, CYAN, 'Menlo', 700))
  c.restore()
}

// Top-left NOTE header with dashed underlines (faithful to blueprint spec)
c.textAlign = 'left'
c.fillStyle = YEL; c.font = '800 12px "Menlo", monospace'
c.fillText('NOTE // STRUCTURAL ARCHITECTURE', 56, 66)
c.save(); c.setLineDash([4, 4]); line(56, 74, 304, 74, FAINT, 1); c.restore()
c.fillStyle = LINE; c.font = '700 18px "PingFang SC", sans-serif'
c.fillText('@{t1}', 56, 100)

// Beat 2 (2.0..3.85s): Right-side 3-step Process Flow Boxes with numbered yellow callout balloons
const stepsFlow = [
  { num: '01', title: '@{t2}', code: 'TOL ±0.02mm', x: 522, y: 82, d: 1.95 },
  { num: '02', title: '@{t3}', code: 'TORQUE 48Nm', x: 522, y: 174, d: 2.55 },
  { num: '03', title: '@{t4}', code: 'PASS · 99.8%', x: 522, y: 266, d: 3.15 },
]
// Orthogonal connecting arrows between step boxes
stroke('M606 138V174', phase(2.35, 2.75), YEL, 2, false)
stroke('M606 230V266', phase(2.95, 3.35), YEL, 2, false)
// Leader line from CAD core to step 01
stroke('M406 194L476 110H522', phase(1.8, 2.45), YEL, 1.8, false)

stepsFlow.forEach(sf => {
  const f = phase(sf.d, sf.d + 0.52)
  if (f <= 0) return
  c.save()
  c.globalAlpha = f
  c.translate((1 - f) * 18, 0)
  box(sf.x, sf.y, 178, 56, 'rgba(13,44,86,0.72)', 3)
  frameBox(sf.x, sf.y, 178, 56, LINE, 1.5)
  // Numbered yellow engineering callout balloon
  dot(sf.x, sf.y, 13, YEL)
  ring(sf.x, sf.y, 13, '#17508c', 2)
  text(sf.num, sf.x, sf.y + 4, 11, '#103460', 'Menlo', 800)
  c.textAlign = 'left'
  c.fillStyle = LINE; c.font = '700 14px "PingFang SC", sans-serif'
  c.fillText(sf.title, sf.x + 20, sf.y + 25)
  c.fillStyle = CYAN; c.font = '600 10.5px "Menlo", monospace'
  c.fillText(sf.code, sf.x + 20, sf.y + 44)
  c.restore()
})

// Magnified Circular Section A-A Zoom Loupe on far right (t = 2.6..6.0s)
const fZoom = phase(2.65, 3.4)
if (fZoom > 0) {
  const lx = 816, ly = 186, lr = 78
  c.save()
  c.globalAlpha = fZoom
  // Zoom callout ring on main CAD bolt
  ring(cx + 78, cy - 76, 18, YEL, 1.8)
  c.save(); c.setLineDash([4, 4])
  line(cx + 96, cy - 76, lx - lr, ly, YEL, 1.2)
  c.restore()
  // Clipped cross-hatched cutaway detail inside loupe
  dot(lx, ly, lr, '#0f396b')
  c.save()
  c.beginPath(); c.arc(lx, ly, lr - 2, 0, pi * 2); c.clip()
  // 45-degree engineering section hatch lines
  for (let h = -120; h < 120; h += 10) {
    line(lx + h, ly - 80, lx + h + 80, ly + 80, 'rgba(125,211,252,0.22)', 1)
  }
  // Cutaway interlocking gear tooth & bolt profile shifting subtly with tolerance scan
  const scan = sin(time * 2.2) * 4
  path('M' + (lx - 78) + ' ' + (ly - 22) + 'H' + (lx - 18) + 'L' + (lx - 6) + ' ' + (ly - 44) + 'H' + (lx + 18) + 'L' + (lx + 30) + ' ' + (ly - 22) + 'H' + (lx + 78) + 'V' + (ly + 32) + 'H' + (lx - 78) + 'Z', 'rgba(238,246,255,0.12)')
  path('M' + (lx - 78) + ' ' + (ly - 22) + 'H' + (lx - 18) + 'L' + (lx - 6) + ' ' + (ly - 44) + 'H' + (lx + 18) + 'L' + (lx + 30) + ' ' + (ly - 22) + 'H' + (lx + 78), LINE, 2.2)
  line(lx + scan, ly - 74, lx + scan, ly + 74, YEL, 1.2)
  line(lx - 74, ly, lx + 74, ly, FAINT, 1)
  c.restore()
  ring(lx, ly, lr, LINE, 2.2)
  ring(lx, ly, lr + 5, CYAN, 1)
  text('SECTION A-A  ·  2.5x', lx, ly + lr + 20, 11, YEL, 'Menlo', 800)
  c.restore()
}

// Beat 3 (3.7..6.0s): Formal Lower-Right Engineering Title Block + Release Stamp
const fBlock = phase(3.65, 4.35)
c.save()
c.globalAlpha = Math.max(0.28, fBlock)
box(522, 368, 386, 132, 'rgba(10,33,66,0.88)', 2)
frameBox(522, 368, 386, 132, LINE, 1.8)
line(522, 412, 908, 412, FAINT, 1.2)
line(522, 456, 908, 456, FAINT, 1.2)
line(724, 412, 724, 500, FAINT, 1.2)
c.textAlign = 'left'
c.fillStyle = LINE; c.font = '800 16px "PingFang SC", sans-serif'
c.fillText('@{t5} · CORE-A07', 538, 396)
c.fillStyle = CYAN; c.font = '700 11px "Menlo", monospace'
c.fillText('SCALE  1 : 5', 538, 439)
c.fillText('UNIT   MILLIMETERS', 538, 483)
c.fillText('DWG NO. 2026-0418', 740, 439)
const tolScan = (0.018 + 0.004 * sin(time * 3.5)).toFixed(3)
c.fillStyle = YEL
c.fillText('DEV ±' + tolScan + ' mm', 740, 483)
c.restore()

// Engineering release stamp appearing at 4.25s in clean open zone below Section A-A loupe
const fRel = phase(4.2, 4.6)
if (fRel > 0) {
  local(816, 326, -0.14, () => {
    c.save()
    c.globalAlpha = 0.92 * fRel
    c.scale(1.3 - 0.3 * fRel, 1.3 - 0.3 * fRel)
    box(-56, -18, 112, 36, 'rgba(16,52,96,0.85)', 3)
    frameBox(-56, -18, 112, 36, YEL, 2.5)
    text('RELEASED', 0, 5, 13.5, YEL, 'Menlo', 800)
    c.restore()
  })
}
c.textAlign = 'center'
```

### X18 · Comic book issue

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Vintage Silver-Age physical comic book: dark navy vignette table, portrait cover -> real paper
// page-curl turn -> 2-page 3-panel pop-art spread with Ben-Day halftone dots, radiating sunbursts,
// recurring domino-masked terracotta star-mascot & chunky comic lettering.
bg('#080a16')
shade(480, 270, 520, '#1e275244')

const RED = '#e03028', GOLD = '#f8d038', SKY = '#38b8e0', COBALT = '#1e56b5', PAPER = '#f6f1e2', INK = '#111114'

// Recurring Silver-Age mascot helper: orange-terracotta star-head blob with black domino mask & red cape
function drawMascot(x, y, s, mood, capePhase) {
  local(x, y, 0, () => {
    c.scale(s, s)
    // Fluttering short red cape behind character
    const fl = sin(capePhase) * 8
    path('M-24 14Q-56 ' + (24 + fl) + ' -64 ' + (58 - fl * 0.5) + 'L-8 52Z', RED)
    path('M-24 14Q-56 ' + (24 + fl) + ' -64 ' + (58 - fl * 0.5) + 'L-8 52Z', INK, 4)
    // Rounded star/flower mascot body
    c.beginPath()
    for (let i = 0; i < 16; i++) {
      const a = i * (pi / 8) - pi / 2
      const r = i % 2 === 0 ? 44 : 33
      const px = cos(a) * r, py = sin(a) * r
      if (i === 0) c.moveTo(px, py)
      else c.lineTo(px, py)
    }
    c.closePath()
    c.fillStyle = '#eb6b38'; c.fill()
    c.lineWidth = 4.5; c.strokeStyle = INK; c.stroke()
    // Black domino superhero mask
    path('M-26 -8Q0 -15 26 -8Q32 4 20 11Q8 12 0 4Q-8 12 -20 11Q-32 4 -26 -8Z', INK)
    // Expressive white comic eyes inside mask
    dot(-12, -1, mood === 'wow' ? 6.5 : 5, '#ffffff')
    dot(12, -1, mood === 'wow' ? 6.5 : 5, '#ffffff')
    dot(-11, -1, 2.2, INK); dot(13, -1, 2.2, INK)
    // Mouth expression
    if (mood === 'uhoh') {
      ring(0, 17, 6, INK, 3.2)
    } else if (mood === 'wow') {
      path('M-13 13Q0 28 13 13Z', '#ffffff')
      path('M-13 13Q0 28 13 13Z', INK, 3.2)
    } else {
      path('M-14 14Q0 26 14 14', INK, 3.6)
    }
  })
}

// Helper: Ben-Day halftone dot field inside clipped panel
function benday(x, y, w, h, col, step = 14) {
  for (let gx = x + 7; gx < x + w; gx += step) {
    for (let gy = y + 7; gy < y + h; gy += step) {
      dot(gx + ((Math.floor(gy / step) % 2) * step) / 2, gy, 2.1, col)
    }
  }
}

// Helper: chunky comic speech bubble with crisp black outline
function bubble(x, y, w, h, tailX, tailY, msg) {
  box(x + 4, y + 4, w, h, 'rgba(17,17,20,0.28)', 18)
  c.fillStyle = '#ffffff'; c.strokeStyle = INK; c.lineWidth = 3.5
  c.beginPath(); c.roundRect(x, y, w, h, 18); c.fill(); c.stroke()
  // Crisp comic speech tail
  const bx = clamp((tailX - x) / w) * (w - 40) + x + 20
  path('M' + (bx - 10) + ' ' + (y + h - 2) + 'L' + tailX + ' ' + tailY + 'L' + (bx + 12) + ' ' + (y + h - 2) + 'Z', '#ffffff')
  line(bx - 10, y + h - 1, tailX, tailY, INK, 3.5)
  line(tailX, tailY, bx + 12, y + h - 1, INK, 3.5)
  text(msg, x + w / 2, y + h / 2 + 7, 17, INK, 'PingFang SC', 800)
}

// Helper: jagged comic starburst impact sticker
function starburst(cx, cy, r1, r2, spikes, col, labelStr, rot) {
  local(cx, cy, rot, () => {
    c.beginPath()
    for (let i = 0; i < spikes * 2; i++) {
      const a = i * pi / spikes
      const r = i % 2 === 0 ? r2 : r1
      if (i === 0) c.moveTo(cos(a) * r, sin(a) * r)
      else c.lineTo(cos(a) * r, sin(a) * r)
    }
    c.closePath()
    c.fillStyle = col; c.fill()
    c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke()
    text(labelStr, 0, 6, 16, col === RED ? GOLD : INK, 'Helvetica Neue', 900)
  })
}

// Virtual camera subtle push-in during Beat 3 climax (4.6..6.0s)
const camPush = 1 + 0.085 * phase(4.5, 5.95)
const camPanX = -56 * phase(4.5, 5.95)
const camPanY = -28 * phase(4.5, 5.95)

// Page turn transition progress (t = 1.15..1.95s)
const turnF = phase(1.15, 1.95)

// --- STAGE B: OPEN TWO-PAGE 3-PANEL COMIC SPREAD (visible underneath page turn & throughout Acts 2-3) ---
if (time > 1.05) {
  c.save()
  c.translate(480 + camPanX, 270 + camPanY)
  c.scale(camPush, camPush)
  c.translate(-480, -270)

  // Physical comic book spread stack thickness & paper shadow
  c.save()
  c.shadowColor = 'rgba(0,0,0,0.65)'; c.shadowBlur = 32; c.shadowOffsetY = 12
  box(74, 34, 812, 472, '#d8cfb8', 6)
  c.restore()
  box(80, 38, 800, 464, PAPER, 4)

  // Top vintage comic spread header
  c.textAlign = 'left'; c.fillStyle = INK; c.font = '800 12px "Menlo", monospace'
  c.fillText('ISSUE #04  ·  WORKFLOW TALES', 102, 58)
  c.textAlign = 'right'; c.fillStyle = RED; c.font = '800 12px "PingFang SC", sans-serif'
  c.fillText('@{t1} 04 @{t2} · @{t3}', 858, 58)

  // === PANEL 1 (Left Page Full Height: Sky Blue + Ben-Day dots + Puzzled Mascot + Slow Bar) ===
  const f1 = phase(1.55, 2.2)
  const p1x = 102, p1y = 70, p1w = 362, p1h = 412
  c.save()
  c.globalAlpha = f1
  c.beginPath(); c.roundRect(p1x, p1y, p1w, p1h, 8); c.clip()
  box(p1x, p1y, p1w, p1h, SKY)
  benday(p1x, p1y, p1w, p1h, 'rgba(30,86,181,0.22)', 15)
  // Chunky slow-progress workload bars in panel 1
  box(p1x + 34, p1y + 256, 74, 96, COBALT, 4); frameBox(p1x + 34, p1y + 256, 74, 96, INK, 4)
  box(p1x + 124, p1y + 290, 74, 62, '#ffffff', 4); frameBox(p1x + 124, p1y + 290, 74, 62, INK, 4)
  text('3.5h', p1x + 71, p1y + 244, 22, '#ffffff', 'Helvetica Neue', 900)
  // Puzzled mascot standing beside slow bars
  drawMascot(p1x + 272, p1y + 274, 1.05, 'uhoh', time * 3.5)
  bubble(p1x + 28, p1y + 24, 226, 62, p1x + 224, p1y + 144, '@{t4}')
  // Yellow narrator caption strip at bottom
  box(p1x, p1y + p1h - 46, p1w, 46, GOLD)
  line(p1x, p1y + p1h - 46, p1x + p1w, p1y + p1h - 46, INK, 4)
  text('ACT 01 · @{t5}', p1x + p1w / 2, p1y + p1h - 17, 16, INK, 'PingFang SC', 800)
  c.restore()
  if (f1 > 0) {
    c.save(); c.globalAlpha = f1; c.strokeStyle = INK; c.lineWidth = 5
    c.beginPath(); c.roundRect(p1x, p1y, p1w, p1h, 8); c.stroke(); c.restore()
  }

  // === PANEL 2 (Top-Right: Golden Yellow + Speed Rays + Big Red Switch + ZAP!) ===
  const f2 = phase(2.35, 3.05)
  const p2x = 496, p2y = 70, p2w = 362, p2h = 192
  if (f2 > 0) {
    c.save()
    c.globalAlpha = f2
    c.beginPath(); c.roundRect(p2x, p2y, p2w, p2h, 8); c.clip()
    box(p2x, p2y, p2w, p2h, GOLD)
    burst(p2x + 260, p2y + 98, 22, 18, 280, 'rgba(224,48,40,0.18)', 6, time * 0.35)
    // Comic lever switch flipped ON
    box(p2x + 238, p2y + 114, 72, 42, COBALT, 6); frameBox(p2x + 238, p2y + 114, 72, 42, INK, 4)
    line(p2x + 274, p2y + 114, p2x + 298, p2y + 62, INK, 8)
    dot(p2x + 298, p2y + 62, 15, RED); ring(p2x + 298, p2y + 62, 15, INK, 4)
    drawMascot(p2x + 124, p2y + 122, 0.86, 'wow', time * 6)
    starburst(p2x + 242, p2y + 52, 26, 44, 10, RED, 'ZAP!', -0.18 + sin(time * 4) * 0.05)
    // Top-left yellow/white strip
    box(p2x + 14, p2y + 14, 166, 36, '#ffffff', 6)
    c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.roundRect(p2x + 14, p2y + 14, 166, 36, 6); c.stroke()
    text('@{t6}', p2x + 97, p2y + 38, 14, INK, 'PingFang SC', 800)
    c.restore()
    c.save(); c.globalAlpha = f2; c.strokeStyle = INK; c.lineWidth = 5
    c.beginPath(); c.roundRect(p2x, p2y, p2w, p2h, 8); c.stroke(); c.restore()
  }

  // === PANEL 3 (Bottom-Right Climax Hero: Warm Red Sunburst + 10x Soaring Bar + Mascot Victory!) ===
  const f3 = phase(3.35, 4.15)
  const p3x = 496, p3y = 278, p3w = 362, p3h = 204
  if (f3 > 0) {
    c.save()
    c.globalAlpha = f3
    c.beginPath(); c.roundRect(p3x, p3y, p3w, p3h, 8); c.clip()
    box(p3x, p3y, p3w, p3h, RED)
    burst(p3x + 180, p3y + 108, 28, 14, 290, 'rgba(248,208,56,0.34)', 8, time * 0.25)
    benday(p3x, p3y, p3w, p3h, 'rgba(17,17,20,0.12)', 16)
    // Comparison bar soaring skyward with mascot standing proudly on top!
    const barH = 114 * phase(3.55, 4.35)
    box(p3x + 36, p3y + 162 - 28, 46, 28, '#ffffff', 3); frameBox(p3x + 36, p3y + 162 - 28, 46, 28, INK, 3.5)
    box(p3x + 98, p3y + 162 - barH, 68, barH, SKY, 4); frameBox(p3x + 98, p3y + 162 - barH, 68, barH, INK, 4)
    drawMascot(p3x + 132, p3y + 162 - barH - 28, 0.72, 'smile', time * 8)
    // Chunky Silver-Age outlined headline "10x!" with drop shadow
    c.font = '900 58px "Helvetica Neue", sans-serif'; c.textAlign = 'left'
    c.fillStyle = INK; c.fillText('10x!', p3x + 190, p3y + 104)
    c.lineWidth = 8; c.strokeStyle = INK; c.strokeText('10x!', p3x + 185, p3y + 99)
    c.fillStyle = GOLD; c.fillText('10x!', p3x + 185, p3y + 99)
    starburst(p3x + 314, p3y + 52, 22, 36, 9, SKY, 'BOOM!', 0.16)
    // Bottom caption banner
    box(p3x, p3y + p3h - 40, p3w, 40, GOLD)
    line(p3x, p3y + p3h - 40, p3x + p3w, p3y + p3h - 40, INK, 4)
    text('ACT 03 · @{t7}', p3x + p3w / 2, p3y + p3h - 14, 15, INK, 'PingFang SC', 800)
    c.restore()
    c.save(); c.globalAlpha = f3; c.strokeStyle = INK; c.lineWidth = 5
    c.beginPath(); c.roundRect(p3x, p3y, p3w, p3h, 8); c.stroke(); c.restore()
  }

  // Visible physical book spine / center gutter shadow
  const gutG = c.createLinearGradient(458, 0, 502, 0)
  gutG.addColorStop(0, 'rgba(17,17,20,0)')
  gutG.addColorStop(0.48, 'rgba(17,17,20,0.34)')
  gutG.addColorStop(0.52, 'rgba(255,255,255,0.22)')
  gutG.addColorStop(1, 'rgba(17,17,20,0)')
  box(458, 38, 44, 464, gutG)
  c.restore()
}

// --- STAGE A: PHYSICAL VINTAGE COMIC COVER WITH PAGE-CURL TURN (t = 0.0..1.95s) ---
if (turnF < 0.995) {
  c.save()
  const foldScale = Math.max(0.01, cos(turnF * pi / 2))
  // Pivot page-turn cleanly from the spine center
  c.translate(480 - (1 - foldScale) * 200, 270)
  c.scale(foldScale, 1)
  c.translate(-220, -238)

  // Drop shadow cast during page curl
  c.save()
  c.shadowColor = 'rgba(0,0,0,0.68)'; c.shadowBlur = 32; c.shadowOffsetX = 10; c.shadowOffsetY = 12
  box(0, 0, 440, 476, PAPER, 5)
  c.restore()
  // Cover inner frame & full-bleed sunburst
  c.save()
  c.beginPath(); c.roundRect(14, 14, 412, 448, 4); c.clip()
  box(14, 14, 412, 448, GOLD)
  burst(220, 260, 26, 20, 340, 'rgba(224,48,40,0.35)', 12, time * 0.4)
  // Classic red masthead strip with 25c price corner box
  box(14, 14, 412, 86, RED)
  line(14, 100, 426, 100, INK, 5)
  box(14, 14, 72, 86, '#ffffff')
  line(86, 14, 86, 100, INK, 5)
  text('25¢', 50, 56, 24, INK, 'Helvetica Neue', 900)
  text('NO. 04', 50, 82, 12, RED, 'Menlo', 800)
  text('SUPER FLOW', 256, 70, 42, GOLD, 'Helvetica Neue', 900)
  // Cover hero mascot leaping out
  drawMascot(220, 268, 1.55, 'wow', time * 7)
  starburst(344, 174, 28, 46, 10, SKY, 'NEW!', 0.2)
  box(44, 384, 352, 52, '#ffffff', 6)
  c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.roundRect(44, 384, 352, 52, 6); c.stroke()
  text('@{t8}', 220, 417, 22, INK, 'PingFang SC', 800)
  c.restore()
  frameBox(14, 14, 412, 448, INK, 6)
  // Page curl edge highlight sheen as cover flips
  if (turnF > 0.05) {
    box(380, 0, 60, 476, 'rgba(255,255,255,' + (0.32 * turnF).toFixed(3) + ')')
  }
  c.restore()
}
c.textAlign = 'center'
```

### X19 · Documentary

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Investigative documentary case file: obsidian ground (#070606), slowly rotating bronze low-poly
// network globe, tilted aged-paper evidence card with brick-red correction strike-through & stamp,
// forensic bar chart, red evidence string, backlit witness silhouette & clause-by-clause subtitles.
bg('#070606')

const IVORY = '#e8ded2', CORAL = '#d07152', BRICK = '#96473c', CARD = '#d8ceb8', CHAR = '#3f3c37'

// Faint pinpoint stars & warm drifting dust embers across obsidian canvas
many(58, (i, a, b) => {
  const dx = (a * 960 + time * (4 + b * 6)) % 960
  const dy = (b * 430 + sin(time * 0.7 + i) * 10 + 430) % 430
  dot(dx, dy, a > 0.85 ? 1.8 : 1, a > 0.8 ? 'rgba(208,113,82,0.42)' : 'rgba(232,222,210,0.22)')
})

// Translucent low-poly bronze/amber rotating "network sphere" emblem in background center-right
const gx = 520, gy = 210, gr = 128
const gPts = []
for (let lat = -2; lat <= 2; lat++) {
  const phi = lat * 0.42
  const ringR = cos(phi) * gr
  const py = sin(phi) * gr
  const segs = lat === 0 ? 10 : 8
  for (let k = 0; k < segs; k++) {
    const th = (k / segs) * pi * 2 + time * 0.22 + lat * 0.3
    const x3 = cos(th) * ringR
    const z3 = sin(th) * ringR
    gPts.push({ x: gx + x3, y: gy + py * 0.94 + z3 * 0.14, z: z3 })
  }
}
c.save()
c.globalAlpha = 0.28
for (let i = 0; i < gPts.length; i++) {
  for (let j = i + 1; j < gPts.length; j++) {
    const d = Math.hypot(gPts[i].x - gPts[j].x, gPts[i].y - gPts[j].y)
    if (d < 78) line(gPts[i].x, gPts[i].y, gPts[j].x, gPts[j].y, '#a67b54', 0.9)
  }
  dot(gPts[i].x, gPts[i].y, gPts[i].z > 0 ? 2.4 : 1.4, '#d07152')
}
c.restore()

// Top-left tracked-out documentary Chapter folder tab + bottom-left source citation
dot(48, 36, 4, CORAL)
c.textAlign = 'left'
c.fillStyle = IVORY; c.font = '700 11.5px "Menlo", monospace'
c.fillText('CHAPTER 02   —   THE ARCHIVE LEDGER', 62, 40)
line(44, 50, 344, 50, 'rgba(232,222,210,0.16)', 1)

// Beat 1 (0.15..2.0s): Aged grain-textured paper Evidence Card drops under desk lamp & settles
const fCard = phase(0.18, 1.15)
const cardTilt = -0.095 + 0.068 * fCard
const cardScale = 1.08 - 0.08 * fCard
if (fCard > 0) {
  local(216, 212, cardTilt, () => {
    c.save()
    c.scale(cardScale, cardScale)
    c.globalAlpha = fCard
    // Desk lamp warm cast shadow
    c.shadowColor = 'rgba(0,0,0,0.72)'; c.shadowBlur = 28; c.shadowOffsetY = 12
    box(-148, -124, 296, 248, CARD, 3)
    c.shadowBlur = 0
    // Paper texture lines & hairline ledger rules
    for (let k = 0; k < 48; k++) {
      box(-142 + rand(k * 7) * 280, -118 + rand(k * 13) * 236, 18, 1, 'rgba(64,54,42,0.06)')
    }
    c.textAlign = 'left'
    c.fillStyle = BRICK; c.font = '700 10.5px "Menlo", monospace'
    c.fillText('CASE FILE // NO. 1974-08', -126, -94)
    c.fillStyle = '#1b1917'; c.font = '800 20px "Georgia", "Songti SC", serif'
    c.fillText('@{t1}', -126, -64)
    line(-126, -50, 126, -50, 'rgba(27,25,23,0.28)', 1)
    c.fillStyle = '#4a453e'; c.font = '600 12px "Menlo", monospace'
    c.fillText('DISTRICT 04  ·  EAST ARCHIVE', -126, -30)
    c.fillText('ORIGINAL RECORD:', -126, -4)

    // Old figure struck through in brick-red ink, replaced by corrected coral figure
    c.fillStyle = '#57524a'; c.font = '700 24px "Georgia", serif'
    c.fillText('42.8%', -126, 30)
    const fStrike = phase(1.15, 1.65)
    if (fStrike > 0) {
      line(-130, 24, -130 + 78 * fStrike, 16, BRICK, 3.2)
      // Hand-drawn correction arrow & new verified figure
      line(-44, 22, -44 + 26 * fStrike, 22, BRICK, 2)
      c.fillStyle = BRICK; c.font = '800 28px "Georgia", serif'
      c.fillText('78.4%', -10, 32)
    }
    line(-126, 48, 126, 48, 'rgba(27,25,23,0.2)', 1)
    c.fillStyle = '#4a453e'; c.font = '500 11.5px "PingFang SC", sans-serif'
    c.fillText('@{t2}', -126, 72)

    // Circular brick-red rubber seal stamping onto bottom-right of card
    const fSeal = phase(1.65, 2.15)
    if (fSeal > 0) {
      local(82, 82, -0.22, () => {
        c.globalAlpha = 0.85 * fSeal
        ring(0, 0, 28, BRICK, 2.4)
        ring(0, 0, 22, BRICK, 1)
        text('@{t3}', 0, 4, 10, BRICK, 'PingFang SC', 800)
      })
    }
    c.restore()
  })
}

// Beat 2 (1.8..3.8s): Vintage Archival Photograph (top-center) + Minimal Forensic Bar Chart (bottom-center)
const fPhoto = phase(1.85, 2.65)
if (fPhoto > 0) {
  local(486, 148, 0.045 - 0.02 * fPhoto, () => {
    c.save()
    c.globalAlpha = fPhoto
    c.shadowColor = 'rgba(0,0,0,0.68)'; c.shadowBlur = 22; c.shadowOffsetY = 8
    box(-86, -68, 172, 148, '#e3d9c6', 2)
    c.shadowBlur = 0
    // Aged sepia archival building photograph inside frame
    c.save()
    c.beginPath(); c.rect(-74, -56, 148, 102); c.clip()
    box(-74, -56, 148, 102, grad('#8f7b62', '#4a3d30', 102))
    box(-60, -4, 42, 50, '#362d24')
    box(-14, -22, 54, 68, '#2b231c')
    box(44, 6, 30, 40, '#3e3328')
    // Warm sunlit archival windows
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) {
      box(-4 + k * 14, -12 + r * 14, 7, 8, 'rgba(232,208,162,0.45)')
    }
    c.restore()
    text('@{t4} · 1978', 0, 66, 10.5, '#524b42', 'PingFang SC', 600)
    // Red evidence pin
    dot(0, -60, 5.5, BRICK); dot(-1.5, -61.5, 1.8, '#e89b8e')
    c.restore()
  })
}

// Red documentary evidence connector linking Evidence Card -> Archival Photo -> Data Bar
stroke('M300 228L416 184L486 92', phase(2.25, 3.1), BRICK, 2.2, false)

// Minimal Horizontal Data-Journalism Bar Chart directly on obsidian canvas (t = 2.1..3.9s)
const fChart = phase(2.15, 3.45)
if (fChart > 0) {
  const bx = 398, by = 278
  c.save()
  c.globalAlpha = Math.min(1, fChart * 1.4)
  c.textAlign = 'left'
  c.fillStyle = IVORY; c.font = '700 11px "Menlo", monospace'
  c.fillText('VERIFIED RETENTION INDEX', bx, by - 14)
  // Faint dotted vertical gridlines
  c.save(); c.setLineDash([2, 4])
  for (let g = 0; g <= 3; g++) line(bx + g * 68, by, bx + g * 68, by + 114, 'rgba(232,222,210,0.16)', 1)
  c.restore()
  const bars = [
    { yr: '1974', val: 31, hi: false },
    { yr: '1978', val: 44, hi: false },
    { yr: '1982', val: 78, hi: true },
  ]
  bars.forEach((b, i) => {
    const ry = by + 12 + i * 34
    const curVal = b.val * phase(2.2 + i * 0.3, 3.35 + i * 0.3)
    const bw = (curVal / 100) * 215
    c.fillStyle = '#9c9489'; c.font = '600 11px "Menlo", monospace'
    c.fillText(b.yr, bx, ry + 13)
    box(bx + 42, ry, bw, 17, b.hi ? CORAL : CHAR, 2)
    c.fillStyle = b.hi ? CORAL : '#9c9489'; c.font = '700 12px "Menlo", monospace'
    c.fillText(curVal.toFixed(1) + '%', bx + 50 + bw, ry + 13)
  })
  c.restore()
}

// Beat 3 (3.4..6.0s): Diagonal Spotlight Wedge + Backlit Graphic Witness Silhouette + Testimony Quote
const fWit = phase(3.35, 4.35)
if (fWit > 0) {
  c.save()
  c.globalAlpha = fWit
  // Soft diagonal spotlight light-wedge from top-right
  const wedgeG = c.createLinearGradient(880, 0, 680, 420)
  wedgeG.addColorStop(0, 'rgba(214,170,120,0.28)')
  wedgeG.addColorStop(0.65, 'rgba(180,130,86,0.10)')
  wedgeG.addColorStop(1, 'rgba(180,130,86,0)')
  path('M790 0L960 0L960 426L636 426Z', wedgeG)

  // Out-of-focus glowing bokeh dust orbs inside light-wedge
  ;[[716, 134, 14], [866, 98, 10], [898, 224, 18], [692, 268, 9]].forEach(([ox, oy, or], idx) => {
    shade(ox + sin(time * 0.9 + idx) * 6, oy + cos(time * 0.7 + idx) * 5, or, '#e8c49a33')
  })

  // Deliberately graphic backlit human witness silhouette with warm rim edge
  const wx = 804, wy = 286
  shade(wx, wy - 44, 108, '#e8a87848')
  // Rim highlight halo
  path('M' + (wx - 74) + ' 422Q' + (wx - 68) + ' 318 ' + (wx - 24) + ' 302L' + (wx - 14) + ' 276Q' + (wx - 34) + ' 254 ' + (wx - 28) + ' 216Q' + (wx - 22) + ' 174 ' + wx + ' 174Q' + (wx + 24) + ' 174 ' + (wx + 28) + ' 216Q' + (wx + 32) + ' 254 ' + (wx + 14) + ' 276L' + (wx + 24) + ' 302Q' + (wx + 70) + ' 318 ' + (wx + 76) + ' 422Z', '#0b0908')
  // Crisp backlit golden-ivory rim glow on witness profile
  c.strokeStyle = 'rgba(242,208,168,0.72)'; c.lineWidth = 2.4
  c.beginPath()
  c.moveTo(wx + 4, 174)
  c.quadraticCurveTo(wx + 28, 178, wx + 29, 218)
  c.quadraticCurveTo(wx + 29, 255, wx + 15, 276)
  c.lineTo(wx + 26, 302)
  c.quadraticCurveTo(wx + 64, 318, wx + 73, 418)
  c.stroke()

  // Explicit small disclaimer & quote building up phrase-by-phrase
  c.textAlign = 'right'
  c.fillStyle = 'rgba(232,222,210,0.45)'; c.font = '600 9.5px "Menlo", monospace'
  c.fillText('GRAPHIC RECONSTRUCTION · @{t5}', 918, 42)

  // Testimony quote in quotation marks
  const q1 = '“Every ledger entry pointed', q2 = 'to the same turning point.”'
  const qChars = Math.floor(Math.max(0, (time - 3.65) * 30))
  c.textAlign = 'left'
  c.fillStyle = CORAL; c.font = '700 30px "Georgia", serif'
  c.fillText('“', 640, 108)
  c.fillStyle = IVORY; c.font = 'italic 600 15.5px "Georgia", serif'
  c.fillText(q1.slice(0, qChars), 662, 106)
  if (qChars > q1.length) {
    c.fillText(q2.slice(0, qChars - q1.length), 662, 128)
  }
  c.restore()
}

// Documentary bottom narration bar building up clause-by-clause through 5.8s
box(0, 426, 960, 114, 'rgba(9,8,8,0.94)')
line(0, 426, 960, 426, 'rgba(232,222,210,0.14)', 1.2)
const capFull = '@{t6}'
const capLen = Math.floor(clamp((time - 0.5) / 5.1) * capFull.length)
text(capFull.slice(0, capLen), 480, 474, 21, IVORY, 'PingFang SC', 600)

// Bottom-left archival citation footnote & live timecode on bottom-right
c.textAlign = 'left'
c.fillStyle = '#807970'; c.font = '600 10.5px "Menlo", monospace'
c.fillText('SOURCE: MUNICIPAL ARCHIVE LEDGER 1974–1982  ·  EXHIBIT B-04', 44, 514)
c.textAlign = 'right'
c.fillStyle = CORAL; c.font = '700 10.5px "Menlo", monospace'
const tcSec = String(Math.floor(time)).padStart(2, '0')
const tcFrm = String(Math.floor((time % 1) * 30)).padStart(2, '0')
c.fillText('TC  00:04:' + tcSec + ':' + tcFrm, 916, 514)
c.textAlign = 'center'
```

### X20 · Museum exhibit

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Nighttime special-exhibit museum walkthrough: pitch-black warm charcoal gallery (#070604),
// lateral pan past dividing wall, warm sepia spotlight cone with dust motes, flat-shaded 3D-projected
// rotating low-poly copper crystal inside hairline glass vitrine, plinth pillars, museum wall plaque & docent bar.
bg('#070604')

const CORAL = '#d77552', PARCH = '#e5dccb', GOLD = '#c8a96e', INK = '#26221e'

// Smooth lateral gallery pan: slides past left dividing wall in Beat 1 (0..1.55s),
// holds centered hero composition at 4.6s, then pans smoothly toward right EXIT gallery corridor (4.85..5.95s)!
const panIn = (1 - phase(0, 1.55)) * 110
const panOut = phase(4.82, 5.95) * -108
const panX = panIn + panOut

// Faint perspective horizontal-plank museum floor fading into pitch blackness
const flG = c.createLinearGradient(0, 366, 0, 540)
flG.addColorStop(0, '#13100c')
flG.addColorStop(0.5, '#1d1812')
flG.addColorStop(1, '#090705')
box(0, 366, 960, 174, flG)
for (let y = 374; y < 530; y += 16) {
  line(0, y, 960, y, 'rgba(229,220,203,0.032)', 1)
}
line(0, 366, 960, 366, 'rgba(229,220,203,0.08)', 1)

c.save()
c.translate(panX, 0)

// Dark gallery partition wall edge on far left (glimpsed during lateral pan into room)
box(-110, 0, 134, 412, '#0c0a08')
line(24, 0, 24, 412, 'rgba(229,220,203,0.06)', 1.5)

// Spotlight beam power-on & gentle theatrical search sweep (0.15..1.35s) + exit search sweep (4.8..5.95s)
const spotOn = phase(0.12, 1.15)
const spotSway = (1 - phase(0.2, 1.45)) * -0.14 + phase(4.85, 5.95) * 0.22 + sin(time * 0.55) * 0.015

// Ceiling black spotlight fixture & soft warm sepia cone (#6A5A43-ish)
box(462, 0, 36, 18, '#1a1714', 2)
box(468, 18, 24, 14, '#29241f', 3)
if (spotOn > 0.01) {
  c.save()
  c.globalAlpha = spotOn
  // Soft overhead fixture halo
  shade(480, 32, 34, '#ffddb066')
  // Theatrical sepia spotlight cone
  local(480, 28, spotSway, () => {
    const coneG = c.createLinearGradient(0, 0, 0, 415)
    coneG.addColorStop(0, 'rgba(218,184,132,0.34)')
    coneG.addColorStop(0.55, 'rgba(130,108,78,0.16)')
    coneG.addColorStop(1, 'rgba(106,90,67,0.02)')
    path('M-14 0L14 0L210 415L-210 415Z', coneG)
  })
  // Warm oval floor pool beneath central pedestal
  c.save()
  c.translate(480, 424); c.scale(1, 0.28)
  shade(0, 0, 210, '#c89b6244')
  c.restore()
  c.restore()
}

// Left Data-as-Artifacts: Museum Plinth Comparison Pillars growing upward in Beat 2
const fPil = phase(1.65, 3.15)
if (fPil > 0) {
  const pillars = [
    { x: 146, h: 68, val: '1.0x', nm: '@{t1}', win: false },
    { x: 224, h: 148, val: '3.4x', nm: '@{t2}', win: true },
  ]
  pillars.forEach((pl, pi) => {
    const ph = pl.h * phase(1.7 + pi * 0.35, 3.05 + pi * 0.35)
    const py = 408 - ph
    // Faint secondary accent light pool above pillars
    if (pl.win) shade(pl.x + 28, py, 78, '#d7755226')
    box(pl.x, py, 56, ph, pl.win ? '#422c23' : '#262320', 2)
    box(pl.x, py, 56, 7, pl.win ? CORAL : '#5c554e', 2)
    // Mini museum placard perched on top of each pillar
    const pAlpha = phase(2.35 + pi * 0.3, 2.95 + pi * 0.3)
    if (pAlpha > 0) {
      c.save(); c.globalAlpha = pAlpha
      box(pl.x - 6, py - 42, 68, 34, pl.win ? PARCH : '#35312c', 2)
      text(pl.val, pl.x + 28, py - 24, 14, pl.win ? CORAL : '#d6cfc4', 'Menlo', 800)
      text(pl.nm, pl.x + 28, py - 12, 9, pl.win ? INK : '#9c958b', 'PingFang SC', 700)
      c.restore()
    }
  })
}

// Center Hero Plain Cylindrical/Beveled Museum Pedestal
const px = 398, py = 324, pw = 164, ph = 112
const pedG = c.createLinearGradient(px, py, px + pw, py)
pedG.addColorStop(0, '#1d1915')
pedG.addColorStop(0.45, '#3b342c')
pedG.addColorStop(1, '#161310')
box(px, py, pw, ph, pedG, 2)
// Warm lit top surface of plinth
box(px - 4, py - 8, pw + 8, 12, '#625647', 2)
line(px - 4, py - 8, px + pw + 4, py - 8, 'rgba(255,228,184,0.34)', 1.2)
// Brass pedestal index plate
box(444, 356, 72, 22, '#14110e', 2)
frameBox(444, 356, 72, 22, '#8b734b', 1)
text('No. 02.1', 480, 371, 10, GOLD, 'Menlo', 700)

// Hairline Glass Display Vitrine enclosing the levitating low-poly crystal
box(406, 144, 148, 172, 'rgba(255,244,224,0.03)', 2)
frameBox(406, 144, 148, 172, 'rgba(229,220,203,0.22)', 1)
path('M412 150L454 150L412 246Z', 'rgba(255,246,230,0.055)')

// Flat-shaded 3D-projected low-poly copper-orange crystal artifact rotating smoothly!
// Pure 2D canvas projection of an octahedron/bipyramid with crisp hard facet edges
const crysScale = phase(0.45, 1.4)
const crysY = 232 + sin(time * 1.7) * 5
const rotY = time * 0.72
const rotX = 0.28 + sin(time * 0.6) * 0.08
const verts = [
  [0, -68, 0],   // 0 top apex
  [46, -6, 0],   // 1 mid ring
  [14, -6, 44],  // 2
  [-38, -6, 27], // 3
  [-38, -6, -27],// 4
  [14, -6, -44], // 5
  [0, 62, 0],    // 6 bottom apex
]
const proj = verts.map(([vx, vy, vz]) => {
  const x1 = vx * cos(rotY) - vz * sin(rotY)
  const z1 = vx * sin(rotY) + vz * cos(rotY)
  const y2 = vy * cos(rotX) - z1 * sin(rotX)
  const z2 = vy * sin(rotX) + z1 * cos(rotX)
  const s = crysScale * (1 + z2 * 0.0018)
  return [480 + x1 * s, crysY + y2 * s, z2, x1, y2, z2]
})
const faces = []
for (let i = 0; i < 5; i++) {
  const a = 1 + i, b = 1 + ((i + 1) % 5)
  faces.push([0, a, b])
  faces.push([6, b, a])
}
// Painter's depth sort & directional flat-facet shading (#FF9C60 lit -> #653728 shadowed)
const sortedFaces = faces.map(f => {
  const p0 = proj[f[0]], p1 = proj[f[1]], p2 = proj[f[2]]
  const ux = p1[3] - p0[3], uy = p1[4] - p0[4], uz = p1[5] - p0[5]
  const vx = p2[3] - p0[3], vy = p2[4] - p0[4], vz = p2[5] - p0[5]
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
  const nl = Math.hypot(nx, ny, nz) || 1
  nx /= nl; ny /= nl; nz /= nl
  // Light from upper-front-left spotlight
  const lum = clamp(nx * -0.35 + ny * -0.78 + nz * 0.52)
  const zAvg = (p0[2] + p1[2] + p2[2]) / 3
  return { p0, p1, p2, lum, zAvg, nz }
}).filter(f => f.nz > -0.1).sort((a, b) => a.zAvg - b.zAvg)

// Soft contact shadow on plinth top under levitating crystal
c.save(); c.translate(480, 314); c.scale(1, 0.25)
dot(0, 0, 32 * crysScale, 'rgba(0,0,0,0.52)')
c.restore()

sortedFaces.forEach(f => {
  const r = Math.round(101 + f.lum * 154)
  const g = Math.round(55 + f.lum * 106)
  const b = Math.round(40 + f.lum * 58)
  c.beginPath()
  c.moveTo(f.p0[0], f.p0[1]); c.lineTo(f.p1[0], f.p1[1]); c.lineTo(f.p2[0], f.p2[1])
  c.closePath()
  c.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')'
  c.fill()
  c.strokeStyle = 'rgba(255,212,172,0.28)'; c.lineWidth = 0.9; c.stroke()
})

// Right Cream/Parchment Museum Wall-Label Plaque (#e5dccb)
const fPlaque = phase(1.55, 2.55)
if (fPlaque > 0) {
  c.save()
  c.globalAlpha = fPlaque
  c.translate((1 - fPlaque) * 20, 0)
  c.shadowColor = 'rgba(0,0,0,0.65)'; c.shadowBlur = 22; c.shadowOffsetY = 8
  box(626, 152, 248, 198, PARCH, 3)
  c.shadowBlur = 0
  box(626, 152, 248, 5, CORAL, [3, 3, 0, 0])
  c.textAlign = 'left'
  c.fillStyle = '#786e62'; c.font = '700 10.5px "Menlo", monospace'
  c.fillText('NO. 02.1  ·  SPECIAL EXHIBIT', 646, 180)
  c.fillStyle = INK; c.font = '800 20px "Georgia", "Songti SC", serif'
  c.fillText('@{t3}', 646, 212)
  line(646, 226, 854, 226, 'rgba(38,34,30,0.22)', 1)
  c.fillStyle = '#4a433b'; c.font = '500 12.5px "PingFang SC", sans-serif'
  c.fillText('@{t4}', 646, 252)
  c.fillText('@{t5}', 646, 274)
  c.fillText('@{t6}', 646, 296)
  c.fillStyle = '#8b8174'; c.font = '600 9.5px "Menlo", monospace'
  c.fillText('SOURCE: CURATORIAL ARCHIVE 2026', 646, 330)
  c.restore()
}

// Drifting luminous dust motes inside the warm sepia spotlight cone
if (spotOn > 0.2) {
  many(30, (i, a, b) => {
    const mx = 368 + a * 224 + sin(time * 0.8 + i) * 10
    const my = 62 + ((b * 320 + time * 10) % 320)
    dot(mx, my, 1 + a * 1.3, 'rgba(255,238,204,' + (0.42 * spotOn).toFixed(3) + ')')
  })
}

// Illuminated Green Gallery Egress Sign ("EXIT ->") & warm next-room corridor portal in Beat 3 (4.7..6.0s)
const fExit = phase(4.72, 5.45)
if (fExit > 0) {
  c.save()
  c.globalAlpha = fExit
  // Next gallery room doorway glow opening on right wall during exit pan
  const doorG = c.createLinearGradient(918, 120, 1068, 410)
  doorG.addColorStop(0, 'rgba(218,176,120,0.34)')
  doorG.addColorStop(1, 'rgba(57,211,83,0.08)')
  box(922, 134, 136, 274, doorG, 2)
  frameBox(922, 134, 136, 274, 'rgba(229,220,203,0.22)', 1.5)
  shade(968, 108, 48, '#39d35366')
  box(932, 94, 72, 26, '#0d2b15', 3)
  frameBox(932, 94, 72, 26, '#39d353', 1.5)
  text('EXIT ->', 968, 111, 11, '#6bff8a', 'Menlo', 800)
  c.restore()
}
c.restore() // end lateral pan

// Fixed Top-Left Small-Caps Gallery Wayfinding Header
c.textAlign = 'left'
c.fillStyle = PARCH; c.font = '700 11px "Menlo", monospace'
c.fillText('SPECIAL EXHIBIT', 38, 34)
line(38, 40, 146, 40, GOLD, 1.5)
c.fillStyle = '#9c9284'; c.font = '600 11px "PingFang SC", sans-serif'
c.fillText('Room 02  ·  @{t7}', 38, 57)

// Fixed Top-Right Museum Floor-Plan Room Trail (dots joined by dashes)
const activeRoom = time > 5.1 ? 2 : 1
for (let r = 0; r < 4; r++) {
  const rx = 816 + r * 32, ry = 36
  if (r < 3) line(rx + 6, ry, rx + 26, ry, 'rgba(229,220,203,0.22)', 1.5)
  const col = r === activeRoom ? CORAL : (r < activeRoom ? '#7a3f2d' : '#4a453e')
  dot(rx, ry, r === activeRoom ? 5 : 3.5, col)
  if (r === activeRoom) shade(rx, ry, 14, '#d7755266')
}

// Full-width Dark Rounded Docent Caption Pill Bar pinned along the bottom
box(42, 474, 876, 44, 'rgba(18,16,14,0.92)', 22)
c.strokeStyle = 'rgba(229,220,203,0.16)'; c.lineWidth = 1.2
c.beginPath(); c.roundRect(42, 474, 876, 44, 22); c.stroke()
// Coral rounded "@{t8}" docent pill badge on left
box(54, 483, 74, 26, CORAL, 13)
text('@{t8} DOCENT', 91, 500, 9.5, '#ffffff', 'PingFang SC', 800)
// Typewriter-revealed docent narration completing smoothly through Beat 3
const docentText = '@{t9}'
const dChars = Math.floor(clamp((time - 0.85) / 4.7) * docentText.length)
c.textAlign = 'left'
c.fillStyle = PARCH; c.font = '500 14.5px "PingFang SC", sans-serif'
c.fillText(docentText.slice(0, dChars), 144, 501)
c.textAlign = 'center'
```
