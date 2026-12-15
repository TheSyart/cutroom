const $ = (s) => document.querySelector(s)
const [items, scenes] = await Promise.all(
  ['index.json', 'live.json'].map(async (p) => (await fetch(p)).json()),
)
const view = $('iframe'),
  audio = $('audio'),
  reduce = matchMedia('(prefers-reduced-motion: reduce)')
let active = items[0],
  start = performance.now(),
  playing = !reduce.matches,
  ready = false,
  busy = false,
  dirty = true,
  last = -1,
  elapsed = 0
let samples = 0,
  stamp = 0,
  timer
function select(x) {
  clearTimeout(timer)
  active = x
  dirty = true
  last = -1
  elapsed = 0
  start = performance.now()
  audio.pause()
  audio.currentTime = 0
  audio.muted = true
  const track = scenes.find((s) => s.id === x.id)?.audio
  if (track) audio.src = track
  else audio.removeAttribute('src')
  $('#sound').hidden = !track
  $('#sound').textContent = '开启声音'
  $('h2').textContent = x.id + ' · ' + x.name
  $('p').textContent = x.story
  $('#source').href = x.id + '.json'
  $('nav').replaceChildren()
  const group = items.filter((y) => y.familyId === x.familyId)
  if (group.length > 1)
    for (const y of group) {
      const b = document.createElement('button')
      b.textContent = y.id + ' ' + y.variant
      b.ariaPressed = String(y.id === x.id)
      b.onclick = () => select(y)
      $('nav').append(b)
    }
  for (const b of document.querySelectorAll('section button'))
    b.ariaPressed = String(b.dataset.key === x.familyId)
}
function list() {
  clearTimeout(timer)
  const q = $('input').value.trim().toLowerCase()
  const hits = items
    .filter((x) =>
      [x.id, x.name, x.variant, x.familyName]
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
    .sort(
      (a, b) =>
        Number(b.id.toLowerCase() === q) - Number(a.id.toLowerCase() === q),
    )
  const seen = new Set()
  $('section').replaceChildren()
  for (const x of hits) {
    if (seen.has(x.familyId)) continue
    seen.add(x.familyId)
    const b = document.createElement('button'),
      img = new Image(),
      title = document.createElement('b'),
      ids = document.createElement('small')
    img.src = x.id + '.webp'
    img.alt = ''
    title.textContent = x.familyName || x.name
    ids.textContent = items
      .filter((i) => i.familyId === x.familyId)
      .map((i) => i.id)
      .join(' · ')
    b.dataset.key = x.familyId
    b.append(img, title, ids)
    b.onclick = () => select(x)
    b.onmouseenter = () => {
      if (!reduce.matches) timer = setTimeout(() => select(x), 250)
    }
    b.onmouseleave = () => clearTimeout(timer)
    $('section').append(b)
  }
  $('#counter').textContent = seen.size + ' 组 · ' + hits.length + ' 款'
  $('aside').hidden = !hits.length
  if (hits.length) select(hits[0])
  else audio.pause()
}
$('input').oninput = list
$('#theme').onclick = () => document.body.classList.toggle('dark')
$('#sound').onclick = () => {
  audio.muted = !audio.muted
  $('#sound').textContent = audio.muted ? '开启声音' : '静音'
  if (!audio.muted && playing) {
    audio.currentTime = elapsed / 1000
    audio.play()
  }
}
$('#zoom').oninput = () => {
  dirty = true
}
$('#toggle').onclick = () => {
  playing = !playing
  start = performance.now() - elapsed
  if (!playing) audio.pause()
  else if (!audio.muted) {
    audio.currentTime = elapsed / 1000
    audio.play()
  }
  $('#toggle').textContent = playing ? '暂停' : '播放'
}
$('#toggle').textContent = playing ? '暂停' : '播放'
$('#seek').oninput = (e) => {
  elapsed = (Number(e.target.value) * 1000) / 30
  start = performance.now() - elapsed
  if (!audio.muted) audio.currentTime = elapsed / 1000
}
onmessage = (e) => {
  if (e.source !== view.contentWindow) return
  if (e.data.error) {
    busy = false
    playing = false
    $('#toggle').textContent = '播放'
    $('p').textContent = '渲染失败，请重新选择。' + e.data.error
    return
  }
  if (e.data.ready) ready = true
  else {
    samples++
    view.dataset.frame = e.data.frame
  }
  busy = false
}
new ResizeObserver(() => {
  dirty = true
}).observe(view)
function tick(now) {
  requestAnimationFrame(tick)
  if (!ready || busy || $('aside').hidden) return
  if (playing)
    elapsed = audio.paused
      ? (now - start + 6000) % 6000
      : audio.currentTime * 1000
  const frame = Math.max(0, Math.min(179, Math.floor(elapsed * 0.03)))
  if (now - stamp > 1000) {
    $('#rate').textContent =
      Math.round((samples * 1000) / (now - stamp)) + ' fps'
    samples = 0
    stamp = now
  }
  if (!dirty && last === frame) return
  $('#seek').value = frame
  busy = true
  view.contentWindow.postMessage(
    {
      scene: dirty ? scenes.find((x) => x.id === active.id).scene : null,
      zoom: $('#zoom').value,
      frame,
    },
    '*',
  )
  last = frame
  dirty = false
}
view.src = 'frame.html'
list()
requestAnimationFrame(tick)
