// Deterministic monochrome studies. One change per shot, with a reading hold.
export function drawStudy(g, id, progress) {
  const W = 960,
    H = 540,
    p = progress
  const smooth = (a, b) => {
    const x = Math.min(1, Math.max(0, (p - a) / (b - a)))
    return x * x * x * (10 - 15 * x + 6 * x * x)
  }
  const mix = (a, b, t) => a + (b - a) * t
  function rect(x, y, w, h, c, r = 0) {
    g.fillStyle = c
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  function text(t, x, y, size, c, weight = 530) {
    g.font =
      weight + ' ' + size + 'px "Helvetica Neue",Helvetica,Arial,sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = c
    g.fillText(t, x, y)
  }
  function chart(lift = 0, hide = false) {
    rect(-500, -500, 2200, 1600, '#eeefef')
    for (let i = 0; i < 5; i++) rect(104, 108 + i * 82, 752, 1, '#d3d5d8')
    for (const [i, val] of [34, 46, 55, 41].entries()) {
      const x = 210 + i * 180,
        ht = val * 5.08
      g.save()
      if (i !== 2) g.globalAlpha = 1 - 0.75 * lift
      g.shadowColor =
        'rgba(20,23,28,' + (0.08 + (i === 2 ? 0.25 * lift : 0)) + ')'
      g.shadowBlur = 9 + (i === 2 ? 26 * lift : 0)
      g.shadowOffsetY = 5
      rect(x - 56, 432 - ht, 112, ht, i === 2 ? '#34373a' : '#fcfcfc', 6)
      g.shadowColor = 'transparent'
      if (i !== 2 || !hide)
        text(
          String(val),
          x,
          432 - ht + 38,
          41,
          i === 2 ? '#f9f9f9' : '#3e4349',
          560,
        )
      text('ABCD'[i], x, 465, 19, '#565b61', 600)
      g.restore()
    }
  }
  const dial = (x, y, num = true) => {
    rect(-400, -400, 2000, 1600, '#e4e6e8')
    g.save()
    g.translate(x, y)
    g.shadowColor = '#0002'
    g.shadowBlur = 36
    g.shadowOffsetY = 17
    rect(-197, -197, 394, 394, '#f7f7f7', 197)
    g.shadowColor = 'transparent'
    for (let i = 0; i <= 60; i++) {
      g.save()
      g.rotate(-2.26 + (i * 4.52) / 60)
      rect(-1.5, -179, 3, i % 5 ? 9 : 20, i < 34 ? '#3c4044' : '#c9cbcf')
      g.restore()
    }
    g.save()
    g.rotate(0.25)
    rect(-5, -179, 10, 34, '#17191b', 4)
    g.restore()
    text('/ 100', 0, 65, 19, '#656b72', 460)
    if (num) text('55', 0, 0, 99, '#27292b', 560)
    g.restore()
  }
  g.save()
  g.scale(g.canvas.width / W, g.canvas.height / H)
  if (id === 'CAM16') {
    const u = smooth(0.14, 0.83),
      k = 1 + 1.12 * u
    g.translate(mix(570, 480, u), mix(191, 240, u))
    g.scale(k, k)
    g.translate(-570, -191)
    chart()
  } else if (id === 'CAM17') {
    const u = smooth(0.14, 0.7)
    chart(u, true)
    const x = mix(570, 570, u),
      y = 191 - 78 * u
    if (u) {
      g.strokeStyle = '#393d42'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x, 151)
      g.lineTo(x, y + 27)
      g.stroke()
    }
    rect(514, y - 32, 112, 64, '#34373a', 7)
    text('55', x, y, 41 + 12 * u, 'white', 570)
  } else if (id === 'CAM18') {
    const q = smooth(0.08, 0.5),
      k = 1 + q * (99 / 41 - 1)
    if (p < 0.5) {
      g.save()
      g.translate(mix(570, 480, q), mix(191, 270, q))
      g.scale(k, k)
      g.translate(-570, -191)
      chart(0, true)
      g.restore()
    } else dial(480, 270, false)
    text(
      '55',
      mix(570, 480, q),
      mix(191, 270, q),
      41 * k,
      p < 0.5 ? '#fff' : '#27292b',
      560,
    )
  } else {
    const q = smooth(0.21, 0.79),
      x = mix(-445, 1120, q)
    chart()
    g.save()
    g.beginPath()
    g.rect(0, 0, Math.max(0, x + 146), 540)
    g.clip()
    dial(480 + 35 * (1 - smooth(0.37, 0.87)), 270)
    g.restore()
    g.shadowColor = '#0003'
    g.shadowBlur = 37
    g.shadowOffsetX = 7
    rect(x, -40, 302, 620, '#484d51')
    rect(x + 288, -40, 16, 620, '#34373a')
  }
  g.restore()
}
