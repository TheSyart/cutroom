import { align, clock, editionInfo, time } from './timeline.js'
const el = (id) => document.getElementById(id)
const icons = {
  plus: '<path d="M12 5v14m-7-7h14"/>',
  compare:
    '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 2v20"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20.5 14.3A9 9 0 0 1 9.7 3.5a8.8 8.8 0 1 0 10.8 10.8Z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/>',
  play: '<path fill="currentColor" d="M6 4.5q0-1.4 1.5-.6l12 7.3q1.4.8 0 1.6l-12 7.3Q6 21 6 19.5Z"/>',
  pause: '<path stroke-width="4" d="M7.5 5v14m9-14v14"/>',
  back: '<path d="M4 10a8.5 8.5 0 1 0 2-4l-2 2m0-5v5h5"/><path stroke-width="1.5" d="M14 9h-3.5l-.4 3s4.2-1.1 4.2 1.8c0 2-2.4 2.9-4.2 1.4"/>',
  next: '<path d="M20 10a8.5 8.5 0 1 1-2-4l2 2m0-5v5h-5"/><path stroke-width="1.5" d="M14 9h-3.5l-.4 3s4.2-1.1 4.2 1.8c0 2-2.4 2.9-4.2 1.4"/>',
  sound:
    '<path d="M3 9h4l5-5v16l-5-5H3zM16 8a5.6 5.6 0 0 1 0 8m3-11a9.9 9.9 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5"/>',
  full: '<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  reset: '<path d="M4 9a8.5 8.5 0 1 1-.5 5M4 4v5h5"/>',
}
function icon(key) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    icons[key] +
    '</svg>'
  )
}
document
  .querySelectorAll('[data-icon]')
  .forEach((node) => (node.innerHTML = icon(node.dataset.icon)))
function theme(value) {
  document.documentElement.dataset.theme = value
  el('theme').innerHTML = icon(value === 'dark' ? 'sun' : 'moon')
  try {
    localStorage.setItem('reviewTheme', value)
  } catch {
    /* 受限浏览器可能禁用本地存储，当前页面仍支持切换主题。 */
  }
}
let savedTheme
try {
  savedTheme = localStorage.getItem('reviewTheme')
} catch {
  /* 受限浏览器可能禁用本地存储，当前页面仍支持切换主题。 */
}
theme(savedTheme === 'light' ? 'light' : 'dark')
el('theme').onclick = () =>
  theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')
function notice(msg) {
  el('notice').hidden = !msg
  el('notice').textContent = msg
}
const clamp = (n, max) => Math.min(Math.max(0, n), max)
function append(parent, tag, text, cls) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (cls) node.className = cls
  parent.append(node)
  return node
}
function button(parent, label, fn, cls) {
  const node = append(parent, 'button', label, cls)
  node.onclick = fn
  return node
}

// Only decode posters for visible cards, one at a time. Never reuse the main
// playback element for a thumbnail seek.
const preview = document.createElement('video')
preview.muted = preview.playsInline = true
const visible = new Set()
let drawing = false
function nextPoster() {
  if (drawing || !visible.size) return
  const [canvas] = visible
  visible.delete(canvas)
  if (!canvas.isConnected) return nextPoster()
  drawing = true
  const timer = setTimeout(done, 10000)
  function done() {
    clearTimeout(timer)
    preview.onseeked = preview.onerror = preview.onloadedmetadata = null
    preview.removeAttribute('src')
    preview.load()
    drawing = false
    nextPoster()
  }
  preview.onerror = done
  preview.onloadedmetadata = () => {
    preview.currentTime = Math.min(
      Number(canvas.dataset.at),
      preview.duration * 0.98,
    )
  }
  preview.onseeked = () => {
    if (canvas.isConnected && preview.videoWidth) {
      const scale = Math.min(
        canvas.width / preview.videoWidth,
        canvas.height / preview.videoHeight,
      )
      const w = preview.videoWidth * scale,
        h = preview.videoHeight * scale
      canvas
        .getContext('2d')
        .drawImage(
          preview,
          (canvas.width - w) / 2,
          (canvas.height - h) / 2,
          w,
          h,
        )
    }
    done()
  }
  preview.src = canvas.dataset.file
}
const observer = new IntersectionObserver(
  (entries) => {
    for (const e of entries)
      if (e.isIntersecting) {
        observer.unobserve(e.target)
        visible.add(e.target)
      }
    nextPoster()
  },
  { rootMargin: '320px 0px' },
)
function poster(parent, version, at) {
  const canvas = append(parent, 'canvas')
  canvas.width = 320
  canvas.height = 180
  canvas.dataset.file = version.file
  canvas.dataset.at = at
  observer.observe(canvas)
}
function clearCards(parent) {
  for (const canvas of parent.querySelectorAll('canvas')) {
    observer.unobserve(canvas)
    visible.delete(canvas)
  }
  parent.replaceChildren()
}

async function boot() {
  const v = el('video'),
    scrub = el('scrub'),
    list = el('moments'),
    words = el('words'),
    subject = el('subject')
  const other = document.createElement('video')
  other.id = 'other'
  other.className = 'comparison'
  other.setAttribute('aria-label', '对照样片')
  other.muted = other.playsInline = true
  let state,
    ver,
    ref,
    pinned,
    request,
    rate = 1,
    active = -1,
    waiting = true,
    dragging = false,
    busy = false,
    dead = false,
    independent = false,
    autoScroll = 0,
    subjectsKey = '',
    chapters = []
  const versions = new Map(),
    positions = new Map(),
    drafts = []
  const current = () => versions.get(ver)
  const reference = () => versions.get(ref)
  const local = () => clamp(v.currentTime, current().duration)
  const labels = {
    queued: '已排队',
    working: '处理中',
    review: '待复核',
    resolved: '已解决',
    draft: '草稿',
  }
  const frame = { key: 'frame', label: '整体画面' }
  function updateSubject(pin) {
    const item = versions.get(pin.ver)
    const options = (item.locator?.subjects ?? []).filter(
      (s) =>
        (s.kind !== 'asset' || s.key === pin.subject?.key) &&
        s.start <= pin.t &&
        s.end > pin.t,
    )
    options.push(frame)
    const key = pin.ver + options.map((s) => s.key).join(',')
    if (subjectsKey !== key) {
      const prior = subjectsKey.startsWith(pin.ver) ? subject.value : ''
      subject.replaceChildren(...options.map((s) => new Option(s.label, s.key)))
      if (options.some((s) => s.key === prior)) subject.value = prior
      subjectsKey = key
    }
    if (pin.subject) subject.value = pin.subject.key
    return options.find((s) => s.key === subject.value) ?? frame
  }
  function refreshStamp() {
    if (!ver) return
    const pin = pinned ?? { ver, t: local() }
    const version = versions.get(pin.ver)
    updateSubject(pin)
    el('markTime').textContent = clock(version, pin.t)
    el('stamp').title = pinned ? '改用当前版本与时间' : '使用当前版本与时间'
    el('copyHint').textContent = pinned
      ? version.name + ' · ' + pin.subject.label + ' · 已锁定批注位置'
      : ''
  }
  function pin() {
    v.pause()
    other.pause()
    const t = local()
    pinned = { ver, t, subject: updateSubject({ ver, t }) }
    refreshStamp()
  }
  el('stamp').onclick = () => {
    pin()
    words.focus()
  }
  subject.onfocus = () => v.pause()
  subject.onchange = () => {
    if (pinned) {
      pinned.subject = updateSubject({
        ...pinned,
        subject: { key: subject.value },
      })
      refreshStamp()
    } else pin()
  }
  words.onfocus = () => {
    v.pause()
    other.pause()
    if (!pinned) pin()
  }
  words.oninput = () => {
    if (!words.value.trim()) pinned = null
    else if (!pinned) pin()
    refreshStamp()
    enable()
  }
  words.onblur = () => {
    if (!words.value.trim() && !subject.matches(':focus')) {
      pinned = null
      refreshStamp()
    }
  }

  function paint(t, force = false) {
    if (!dragging) scrub.value = t
    el('progress').style.width = (100 * t) / current().duration + '%'
    el('elapsed').textContent = clock(current(), t)
    scrub.setAttribute('aria-valuetext', clock(current(), t))
    const ix = chapters.findLastIndex((c) => c.at <= t + 0.0001)
    if (active !== ix || force) {
      list.children[active]?.removeAttribute('aria-current')
      active = ix
      const node = list.children[ix]
      node?.setAttribute('aria-current', 'true')
      if (node && Date.now() > autoScroll) {
        const b = node.getBoundingClientRect(),
          l = list.getBoundingClientRect()
        if (b.top < l.top || b.bottom > l.bottom)
          list.scrollTop += b.top - l.top - (l.height - b.height) / 2
      }
    }
    refreshStamp()
    sync(t, force)
  }
  list.addEventListener('wheel', () => (autoScroll = Date.now() + 3000))
  function updateChapters() {
    clearCards(list)
    const version = current()
    chapters = version.chapters.length
      ? version.chapters
      : [{ title: '全片', at: 0 }]
    el('ticks').replaceChildren()
    for (const c of chapters) {
      const node = button(
        list,
        '',
        () => {
          seek(c.at)
          el('deck').scrollIntoView({ block: 'nearest' })
        },
        'scene',
      )
      poster(node, version, c.at + 0.08)
      const title = append(node, 'div')
      append(title, 'strong', c.title)
      append(title, 'small', clock(version, c.at))
      if (c.at > 0)
        append(el('ticks'), 'i').style.left =
          (c.at / version.duration) * 100 + '%'
    }
    document.querySelector('.listHead span').textContent =
      chapters.length + ' 段'
    const event = version.locator?.events[0]
    el('event').hidden = !event
    if (event) {
      el('event').textContent = event.label
      el('event').onclick = () => seek(event.at)
    }
  }
  function quality() {
    const box = el('quality')
    box.replaceChildren()
    for (const version of [current(), reference()].filter(Boolean)) {
      const node = append(box, 'section')
      append(node, 'strong', version.name + ' · ' + version.title)
      const report = version.reports?.at(-1)
      if (report)
        append(
          node,
          'p',
          (report.role === 'independent' ? '独立审片' : '导演复核') +
            ' · ' +
            report.summary,
        )
      for (const issue of version.required ?? [])
        button(
          node,
          clock(version, issue.at) + ' · ' + issue.observation,
          () => jump(version.versionId, issue.at),
          'issue',
        )
      if (version.qc.length)
        append(
          node,
          'p',
          '待修复 · ' + [...new Set(version.qc)].join('、'),
          'issue',
        )
      if (version.gaps?.length)
        append(node, 'p', version.gaps.join(' · '), 'gap')
      if (!report && !version.gaps) append(node, 'p', '尚无视听复核记录', 'gap')
    }
  }
  const latestFilm = (data) =>
    data.versions.findLast((item) => item.representative) ??
    data.versions.at(-1)
  function renderVersions() {
    const bar = el('versions')
    clearCards(bar)
    for (const item of versions.values()) {
      if (
        item.representative === false &&
        item.versionId !== ver &&
        item.versionId !== ref
      )
        continue
      const b = button(bar, '', () => change(item.versionId))
      b.dataset.id = item.versionId
      b.title = item.name + ' · ' + item.title
      poster(
        b,
        item,
        Math.min(item.duration / 2, item.locator?.events[0]?.at ?? 2),
      )
      const label = append(b, 'div')
      append(label, 'small', item.name)
      append(label, 'strong', item.title)
    }
    el('compare').disabled = bar.children.length < 2 || dead
  }
  function selectVersion() {
    for (const b of el('versions').children) {
      b.setAttribute('aria-pressed', String(b.dataset.id === ver))
      b.classList.toggle('reference', b.dataset.id === ref)
      if (b.dataset.id === ver) {
        const bar = el('versions')
        const top =
          b.getBoundingClientRect().top - bar.getBoundingClientRect().top
        if (top < 0 || top + b.offsetHeight > bar.clientHeight)
          bar.scrollTop += top
      }
    }
    el('second').replaceChildren(
      ...[...versions.values()]
        .filter(
          (s) =>
            s.versionId !== ver &&
            (s.representative !== false || s.versionId === ref),
        )
        .map(
          (s) =>
            new Option(
              s.name + ' · ' + s.title,
              s.versionId,
              false,
              s.versionId === ref,
            ),
        ),
    )
    quality()
  }
  function setAlignment(text) {
    if (el('alignment').textContent !== text) el('alignment').textContent = text
  }
  function sync(t, force = false) {
    if (!ref || waiting) return
    const target = !independent && align(current(), reference(), t)
    const linked = !!target
    const wasLinked = el('otherPlay').hidden
    if (!linked && !wasLinked && !force) return
    el('pair').setAttribute('aria-pressed', String(linked))
    el('pair').textContent = independent
      ? '恢复对齐'
      : linked
        ? '独立定位'
        : '未对齐'
    el('pair').disabled = !linked && !independent
    el('otherPlay').hidden = el('otherScrub').hidden = linked
    setAlignment(
      linked
        ? target.label + ' · 单路声音'
        : independent
          ? '已独立定位 · 对照版静音'
          : '无共同锚点 · 请独立定位',
    )
    if (!linked) {
      if (wasLinked) other.pause()
      return
    }
    if (!other.readyState || other.error) return
    const speed = rate * target.rate
    const canPlay = speed >= 0.25 && speed <= 4
    if (canPlay && other.playbackRate !== speed) other.playbackRate = speed
    if (
      Math.abs(other.currentTime - target.at) >
      (force || !canPlay ? 0.001 : 0.08)
    )
      other.currentTime = target.at
    if (!v.paused && canPlay && other.paused) start(other)
    if ((v.paused || !canPlay) && !other.paused) other.pause()
  }
  function compare(key) {
    other.pause()
    if (ref) positions.set(ref, other.currentTime)
    ref = key
    independent = false
    el('duo').hidden = el('reference').hidden = el('primaryName').hidden = !ref
    el('compare').setAttribute('aria-pressed', String(!!ref))
    el('compare').querySelector('span').textContent = ref ? '单版' : '并排对照'
    if (!ref) {
      other.remove()
      other.removeAttribute('src')
      other.load()
      setAlignment('')
    } else {
      el('reference').prepend(other)
      el('referenceName').textContent =
        reference().name + ' · ' + reference().title
      el('primaryName').textContent = current().name + ' · ' + current().title
      el('otherScrub').max = reference().duration
      other.onloadedmetadata = () => {
        if (!ref) return
        other.currentTime = positions.get(ref) ?? 0
        other.playbackRate = rate
        sync(local(), true)
      }
      other.src = reference().file
      other.load()
      sync(local(), true)
    }
    selectVersion()
  }
  el('compare').onclick = () => {
    v.pause()
    if (ref) {
      compare(null)
      return
    }
    const item = current()
    if (item.previous && versions.has(item.previous)) {
      compare(item.previous)
      return
    }
    const otherItem = [...versions.values()].find(
      (x) =>
        x.versionId !== ver &&
        x.representative !== false &&
        (item.round
          ? x.previous === ver
          : Boolean(x.pilotId) === Boolean(item.pilotId) &&
            Boolean(x.reviewRange) === Boolean(item.reviewRange)),
    )
    if (otherItem) compare(otherItem.versionId)
    else notice('没有可核对的前一版。')
  }
  el('second').onchange = () => compare(el('second').value)
  el('pair').onclick = () => {
    v.pause()
    other.pause()
    other.playbackRate = rate
    independent = !independent
    sync(local(), true)
  }
  el('otherScrub').oninput = () => {
    other.currentTime = Number(el('otherScrub').value)
  }
  other.ontimeupdate = () => {
    if (!ref) return
    el('otherScrub').value = other.currentTime
    el('otherTime').textContent = clock(reference(), other.currentTime)
    el('otherScrub').setAttribute('aria-valuetext', el('otherTime').textContent)
  }
  other.onplay = other.onpause = () => {
    el('otherPlay').innerHTML = icon(other.paused ? 'play' : 'pause')
    el('otherPlay').setAttribute(
      'aria-label',
      other.paused ? '播放对照版' : '暂停对照版',
    )
  }
  el('otherPlay').onclick = other.onclick = () => {
    if (el('otherPlay').hidden) toggle()
    else if (other.paused) {
      other.playbackRate = rate
      start(other)
    } else other.pause()
  }
  other.onerror = () => {
    if (ref) {
      compare(null)
      notice('对照样片无法加载，请选择其他版本。')
    }
  }
  function loadVersion(key, t) {
    waiting = true
    const previous = ver
    if (ver) positions.set(ver, v.currentTime)
    v.pause()
    other.pause()
    ver = key
    history.replaceState(null, '', '#' + key)
    const version = current()
    const target = clamp(t, version.duration)
    el('kind').textContent = version.name + ' · ' + version.title
    el('kind').title = el('kind').textContent
    scrub.max = version.duration
    el('duration').textContent = clock(version, version.duration)
    enable()
    updateChapters()
    if (version.previous && versions.has(version.previous))
      compare(version.previous)
    else if (ref) compare(key === ref ? previous : ref)
    else selectVersion()
    v.onloadedmetadata = () => {
      waiting = false
      v.currentTime = target
      v.playbackRate = rate
      paint(target, true)
      enable()
    }
    v.src = version.file
    v.load()
    paint(target, true)
  }
  function change(key) {
    if (key === ver || !ver || dead) return
    const match = align(current(), versions.get(key), local())
    const dest =
      match?.at ?? (key === ref ? other.currentTime : positions.get(key)) ?? 0
    notice('')
    setAlignment(match?.label ?? '无共同锚点 · 已独立定位')
    loadVersion(key, dest)
  }
  function jump(key, at) {
    notice('')
    v.pause()
    other.pause()
    if (key === ver) seek(at)
    else loadVersion(key, at)
    el('deck').scrollIntoView({ block: 'nearest' })
  }
  function seek(n) {
    if (waiting || !ver) return
    notice('')
    v.currentTime = clamp(n, current().duration)
    paint(v.currentTime, true)
  }
  async function start(media = v) {
    if (dead || waiting) return
    try {
      await media.play()
    } catch (e) {
      if (e.name !== 'AbortError') notice('无法自动播放，请点播放按钮重试。')
    }
  }
  const toggle = () => (v.paused ? start() : v.pause())
  el('play').onclick = v.onclick = toggle
  el('reset').onclick = () => seek(0)
  el('rewind').onclick = () => seek(v.currentTime - 5)
  el('forward').onclick = () => seek(v.currentTime + 5)
  el('volume').onclick = () => {
    v.muted = !v.muted
  }
  function cinema(value) {
    el('deck').classList.toggle('cinema', value)
    document.body.classList.toggle('focus', value)
    el('full').setAttribute('aria-label', value ? '退出窗口播放' : '全屏')
    el('full').title = value ? '退出窗口播放（Esc）' : '切换全屏（F）'
  }
  el('full').onclick = async () => {
    if (el('deck').classList.contains('cinema')) {
      cinema(false)
      return
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return
    }
    try {
      if (el('deck').requestFullscreen) await el('deck').requestFullscreen()
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen()
      else cinema(true)
    } catch {
      cinema(true)
    }
  }
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') cinema(false)
  })
  document.addEventListener('fullscreenchange', () =>
    el('full').setAttribute(
      'aria-label',
      document.fullscreenElement ? '退出全屏' : '全屏',
    ),
  )
  el('speed').onclick = () => {
    const rates = [1, 0.5, 0.25, 0.75, 1.25, 1.5, 2]
    rate = rates[(rates.indexOf(rate) + 1) % rates.length]
    other.playbackRate = rate
    if (ref) sync(local(), true)
    v.playbackRate = rate
    el('speed').textContent = rate + '×'
  }
  scrub.onpointerdown = () => {
    dragging = true
  }
  window.addEventListener('pointerup', () => (dragging = false))
  scrub.onpointercancel = () => (dragging = false)
  scrub.oninput = () => seek(Number(scrub.value))
  v.ontimeupdate = () => {
    if (!waiting && !dragging) paint(v.currentTime)
  }
  v.onplay = v.onpause = () => {
    if (ref && !waiting) sync(local(), true)
    el('play').innerHTML = icon(v.paused ? 'play' : 'pause')
    el('play').setAttribute('aria-label', v.paused ? '播放' : '暂停')
  }
  v.onvolumechange = () => {
    el('volume').innerHTML = icon(v.muted ? 'mute' : 'sound')
    el('volume').setAttribute('aria-label', v.muted ? '取消静音' : '静音')
  }
  v.onerror = () => {
    el('copy').disabled = true
    waiting = false
    notice('本机视频无法加载，文件可能已移动或预览已过期。')
  }
  window.addEventListener('keydown', (e) => {
    if (
      !ver ||
      e.target.matches('textarea,input,select,audio,video') ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey
    )
      return
    if (e.code === 'Space' && e.target.matches('button,a')) return
    const actions = {
      Space: toggle,
      Home: el('reset').onclick,
      ArrowLeft: el('rewind').onclick,
      ArrowRight: el('forward').onclick,
      KeyM: el('volume').onclick,
      KeyF: el('full').onclick,
    }
    if (actions[e.code]) {
      e.preventDefault()
      actions[e.code]()
    }
  })
  function enable() {
    const disabled = !!v.error || waiting || dead || !ver
    words.disabled = subject.disabled = el('stamp').disabled = disabled
    el('submit').disabled = busy || dead || !drafts.length
    el('copy').disabled =
      disabled ||
      !words.value.trim() ||
      busy ||
      !!request ||
      drafts.length >= 50
  }
  async function call(route, body) {
    const r = await fetch(
      route,
      body
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }
        : { cache: 'no-store' },
    )
    if (r.status === 410) {
      dead = true
      v.pause()
      other.pause()
      enable()
      throw new Error('链接已失效，请在 Cutroom 重新打开审片。')
    }
    if (!r.ok) throw new Error('请求未确认，请检查连接后重试。')
    return r.json()
  }
  function draw() {
    const box = el('rows')
    box.replaceChildren()
    const rows = [
      ...drafts,
      ...state.feedback.filter((f) => f.batchId !== request?.batchId),
    ]
    el('count').textContent = rows.length || ''
    el('submit').textContent =
      request && !busy
        ? '重试提交'
        : '提交返修' + (drafts.length ? ' · ' + drafts.length : '')
    enable()
    if (!rows.length)
      append(box, 'p', '暂无意见。批注会记住样片、对象与时间点。', 'empty')
    for (const r of rows) {
      const item = append(box, 'article')
      const version = versions.get(r.versionId)
      button(
        item,
        [clock(version, r.at), version.name, r.subject?.label]
          .filter(Boolean)
          .join(' · '),
        () => jump(r.versionId, r.at),
        'goto',
      )
      append(item, 'p', r.text)
      const latest = r.results?.at(-1)
      if (latest)
        append(
          item,
          'p',
          versions.get(latest.versionId).name + ' · ' + latest.summary,
          'result',
        )
      const foot = append(item, 'div', null, 'noteActions')
      append(foot, 'small', labels[r.status])
      if (r.status === 'draft' && !request)
        button(foot, '移除', () => {
          drafts.splice(drafts.indexOf(r), 1)
          draw()
        })
      if (latest?.at != null && !latest.deleted)
        button(foot, '复看返修 ↗', () => jump(latest.versionId, latest.at))
      if (['review', 'resolved'].includes(r.status)) {
        async function vote(action) {
          try {
            await call('feedback', {
              feedbackId: r.feedbackId,
              resultCount: r.results.length,
              action,
            })
            await refresh()
          } catch (e) {
            el('receipt').textContent = e.message
          }
        }
        if (r.status === 'review')
          button(foot, '确认解决', () => vote('resolve'))
        button(foot, '再改一次', () => vote('reopen'))
      }
    }
  }
  el('copy').onclick = () => {
    if (!words.value.trim()) return
    if (!pinned) pin()
    drafts.push({
      versionId: pinned.ver,
      at: pinned.t,
      subject: pinned.subject,
      text: words.value.trim(),
      status: 'draft',
    })
    pinned = null
    words.value = ''
    refreshStamp()
    draw()
    el('receipt').textContent = '草稿仅保留在本页。'
  }
  el('submit').onclick = async () => {
    request ??= {
      batchId: crypto.randomUUID(),
      items: drafts.map(({ versionId, at, subject, text }) => ({
        versionId,
        at,
        subjectKey: subject.key,
        text,
      })),
    }
    busy = true
    draw()
    try {
      await call('batches', request)
      drafts.length = 0
      request = null
      el('receipt').textContent = '已排队，等待 Agent 领取。'
      await refresh()
    } catch (e) {
      el('receipt').textContent = dead
        ? e.message
        : '请求未确认，请重试。原批次会保留。'
    } finally {
      busy = false
      draw()
    }
  }
  function expandProgress(open) {
    el('production').hidden = !open
    el('productionToggle').setAttribute('aria-expanded', String(open))
    if (!open)
      el('production')
        .querySelectorAll('video,audio')
        .forEach((node) => node.pause())
  }
  el('productionToggle').onclick = () => expandProgress(el('production').hidden)
  function showProduction(data) {
    const info = data.progress,
      latest = latestFilm(data)
    if (!info) return
    el('screening').hidden = !latest
    el('compare').hidden = !latest
    el('productionToggle').hidden = !latest
    if (!latest || !state || !state.versions.length)
      expandProgress(
        !latest ||
          (!state && new URLSearchParams(location.hash.slice(1)).has('assets')),
      )
    if (!latest)
      el('kind').textContent = info.awaitingDirection ? '待确认' : '制作中'
    el('productionTitle').textContent = latest
      ? '当前工程'
      : info.awaitingDirection
        ? '拟定制作方向'
        : '制作已开始'
    const models = new Map()
    const cards = []
    for (const asset of info.assets) {
      const match =
        asset.kind === 'image' &&
        asset.preview &&
        /^模型预览 · (.+?) · (.+?)(?:\.(?:png|jpe?g|webp))?$/i.exec(asset.name)
      if (!match) {
        cards.push(asset)
        continue
      }
      if (!models.has(match[1])) models.set(match[1], [])
      models.get(match[1]).push({ ...asset, angle: match[2] })
    }
    for (const record of info.registered ?? []) {
      const title = record.name + ' · ' + record.id
      models.set(
        title,
        Object.entries(record.views).map(([angle, at]) => ({
          id: record.id + '-' + angle,
          angle: { front: '正面', side: '侧面', back: '背面' }[angle],
          at,
          preview: record.preview,
          status: record.status,
        })),
      )
    }
    const sceneCards = info.reviews?.length ? info.reviews : info.scenes
    const count =
      sceneCards.length + ' 幕 · ' + (cards.length + models.size) + ' 项素材'
    el('productionToggle').textContent =
      '素材与进度 · ' + sceneCards.length + ' 幕'
    el('productionCount').textContent = count
    el('direction').textContent =
      info.direction === '仅审片'
        ? latest
          ? ''
          : '正在准备首版样片'
        : info.direction
    const scenes = el('sceneList')
    scenes.replaceChildren()
    const full = data.versions.findLast(
      (item) =>
        item.revision === info.revision && !item.pilotId && !item.reviewRange,
    )
    const labels = {
      self: '待自检',
      independent: '待独立复审',
      repair: '待返修',
      decision: '待你决定',
      complete: '复审通过',
      accepted: '已接受指定瑕疵',
      blocked: '待补核',
      stale: '待更新',
    }
    for (const [i, scene] of sceneCards.entries()) {
      const at =
        scene.at ?? full?.locator?.motion.find((m) => m.id === scene.id)?.start
      const title = String(i + 1).padStart(2, '0') + '　' + scene.name
      const item =
        full && Number.isFinite(at)
          ? button(scenes, title, () => jump(full.versionId, at))
          : append(scenes, 'article', title)
      const names = scene.objects.map((o) =>
        typeof o === 'string' ? o : o.name,
      )
      if (names.length) append(item, 'small', names.join(' · '))
      if (scene.status) {
        const round = scene.rounds
          ? ' · 已返修 ' + scene.rounds + ' / ' + scene.limit + ' 轮'
          : ''
        append(item, 'small', (labels[scene.status] || '待复核') + round)
        if (scene.status === 'decision')
          append(item, 'small', '在宿主中确认接受指定瑕疵、追加返修或更换方案')
        else if (scene.status !== 'complete') append(item, 'small', scene.next)
        for (const issue of scene.issues)
          append(
            item,
            'small',
            time(issue.at) + '　' + issue.problem + ' · ' + issue.fix,
          )
      }
    }
    const list = el('assetList')
    if (
      (state && latestFilm(state)?.versionId) !== latest?.versionId ||
      JSON.stringify(state?.progress?.registered) !==
        JSON.stringify(info.registered) ||
      JSON.stringify(state?.progress?.assets) !== JSON.stringify(info.assets)
    ) {
      const filters = el('assetFilters')
      const selected = filters.querySelector('[aria-pressed=true]')?.dataset
        .kind
      filters.replaceChildren()
      list.replaceChildren()
      function inspect(item, media) {
        const zoom = button(item, '放大查看', () => {
          const open = item.classList.toggle('expanded')
          zoom.textContent = open ? '收起' : '放大查看'
          item.scrollIntoView({ block: 'nearest' })
        })
        media.onclick = () => zoom.click()
      }
      function annotate(item, views) {
        if (!full) return
        const subjects =
          full.locator?.subjects?.filter((s) => s.kind === 'asset') ?? []
        if (!views.some((view) => subjects.some((s) => s.id === view.id)))
          return
        button(item, '批注素材', () => {
          const asset =
            views.find((v) => v.id === item.dataset.view) ?? views[0]
          const target = subjects.find((s) => s.id === asset.id)
          if (!target) return
          if (words.value.trim()) {
            words.focus()
            el('receipt').textContent = '请先保存当前批注。'
            return
          }
          const t = asset.usage?.first ?? (ver === full.versionId ? local() : 0)
          pinned = {
            ver: full.versionId,
            t: Math.max(0, Math.min(t, target.end - 0.001)),
            subject: target,
          }
          list.querySelectorAll('video,audio').forEach((m) => m.pause())
          jump(pinned.ver, pinned.t)
          refreshStamp()
          words.focus()
        })
      }
      for (const [name, views] of models) {
        const item = append(list, 'article')
        item.dataset.kind = 'model'
        const pilot = Number.isFinite(views[0].at)
        const media = append(item, pilot ? 'video' : 'img')
        if (pilot) {
          media.muted = true
          media.playsInline = true
          media.preload = 'metadata'
          media.src = views[0].preview
        } else media.loading = 'lazy'
        append(item, 'strong', name)
        const controls = append(item, 'div', null, 'angles')
        for (const view of views) {
          const change = button(controls, view.angle, () => {
            item.dataset.view = view.id
            if (pilot) {
              media.currentTime = view.at
              media.setAttribute('aria-label', name + ' · ' + view.angle)
            } else {
              media.src = view.preview
              media.alt = name + ' · ' + view.angle
            }
            for (const tab of controls.children)
              tab.setAttribute('aria-pressed', String(tab === change))
          })
          if (view === views[0]) change.click()
          else change.setAttribute('aria-pressed', 'false')
        }
        inspect(item, media)
        if (pilot)
          append(
            item,
            'small',
            { passed: '原件复审通过', rejected: '待返修' }[views[0].status] ||
              '等待独立复审',
          )
        else annotate(item, views)
      }
      for (const asset of cards) {
        const item = append(list, 'article')
        item.dataset.kind = asset.kind
        if (asset.usage) item.dataset.used = 'true'
        if (asset.preview) {
          const media = append(
            item,
            asset.kind === 'image' ? 'img' : asset.kind,
          )
          if (asset.kind === 'image') {
            inspect(item, media)
            media.alt = asset.name
            media.loading = 'lazy'
          } else {
            media.controls = true
            media.preload = 'metadata'
            media.onplay = () => {
              v.pause()
              other.pause()
              for (const otherMedia of list.querySelectorAll('audio,video'))
                if (otherMedia !== media) otherMedia.pause()
            }
          }
          media.onerror = () => {
            media.hidden = true
            append(item, 'small', '本机无法播放此格式')
          }
          media.src = asset.preview
        }
        append(item, 'strong', asset.name)
        append(
          item,
          'small',
          { image: '图片', audio: '音频', video: '视频' }[asset.kind] +
            (asset.duration ? ' · ' + time(asset.duration) : '') +
            (asset.preview ? '' : ' · 仅名称'),
        )
        annotate(item, [asset])
        if (asset.check)
          append(
            item,
            'small',
            { passed: '已复审', rejected: '需返修', pending: '待独立复审' }[
              asset.check
            ],
          )
        if (asset.usage) {
          const label =
            '引用 ' +
            asset.usage.count +
            ' 次 · 首次 ' +
            time(asset.usage.first)
          if (full)
            button(item, label, () => {
              list.querySelectorAll('video,audio').forEach((m) => m.pause())
              jump(full.versionId, asset.usage.first)
            })
          else append(item, 'small', label)
        } else append(item, 'small', '当前剪辑未引用')
      }
      for (const [kind, label] of Object.entries({
        all: '全部',
        used: '剪辑已用',
        model: '模型',
        image: '图片',
        audio: '音频',
        video: '视频',
      })) {
        const matches = (item) =>
          kind === 'all' ||
          (kind === 'used' && item.dataset.used === 'true') ||
          item.dataset.kind === kind
        const total = Array.from(list.children).filter(matches).length
        if (!total) continue
        const tab = button(filters, label + ' ' + total, () => {
          for (const node of filters.children)
            node.setAttribute('aria-pressed', String(node === tab))
          for (const item of list.children) {
            item.hidden = !matches(item)
            if (item.hidden) item.querySelector('audio,video')?.pause()
          }
          list.scrollTop = 0
        })
        tab.dataset.kind = kind
      }
      const preferred =
        selected || new URLSearchParams(location.hash.slice(1)).get('assets')
      ;(
        Array.from(filters.children).find(
          (tab) => tab.dataset.kind === preferred,
        ) || filters.firstChild
      )?.click()
    }
    if (!models.size && info.scenes.length)
      append(scenes, 'p', '暂无独立模型视图，可在对应幕查看合成画面。')
    if (!latest)
      append(
        scenes,
        'p',
        info.awaitingDirection
          ? '请回到发起制作的对话确认方向。首版样片生成后将在此显示。'
          : '样片生成后将自动显示，可以留在此页。',
      )
  }
  async function refresh() {
    try {
      const data = await call('state')
      if (state && data.sequence < state.sequence) return
      const managed = data.mode === 'managed'
      const counts = data.feedback.reduce((s, r) => {
        s[r.status] = (s[r.status] || 0) + 1
        return s
      }, {})
      const last = latestFilm(data)
      const status =
        last?.qc?.length || last?.required?.length
          ? '待返修'
          : last?.revision !== data.progress?.revision && data.progress
            ? '制作中 · 已有新修改'
            : last?.gaps?.length
              ? '样片可看 · 待复审'
              : '样片已就绪'
      el('state').textContent = counts.review
        ? '待复核 · ' + counts.review + ' 条'
        : counts.working
          ? 'Agent 返修中 · ' + counts.working + ' 条'
          : counts.queued
            ? '已排队 · ' + counts.queued + ' 条'
            : data.delivery === 'delivered'
              ? '本机成片已交付'
              : data.versions.length
                ? status
                : data.progress?.awaitingDirection
                  ? '等待确认制作方向'
                  : '制作中 · 等待样片'
      if (
        state?.sequence === data.sequence &&
        state?.progress?.revision === data.progress?.revision
      )
        return
      showProduction(data)
      const arrived = state && data.versions.length > state.versions.length
      if (state?.feedback.some((f, i) => f.status !== data.feedback[i]?.status))
        el('receipt').textContent = ''
      const changed =
        !state ||
        arrived ||
        state.versions.some(
          (s, i) => s.versionId !== data.versions[i]?.versionId,
        )
      state = data
      document.querySelector('h1').textContent = state.name
      el('mode').textContent = managed ? '完全托管' : '普通任务'
      versions.clear()
      state.versions.forEach((r, i) =>
        versions.set(r.versionId, editionInfo(r, i)),
      )
      if (changed) renderVersions()
      const latest = latestFilm(state)?.versionId
      if (!latest) {
        notice('样片生成后会自动出现。')
        enable()
        return
      }
      if (!ver) {
        notice('')
        loadVersion(
          versions.get(location.hash.slice(1))?.versionId ?? latest,
          0,
        )
      } else {
        selectVersion()
        if (arrived && latest !== ver)
          notice('已有更新版本，正在播放的画面和草稿已保留。')
      }
      draw()
    } catch (e) {
      el('state').textContent = dead
        ? e.message
        : '连接中断，正在重连。草稿仍在本页。'
      enable()
    }
  }
  enable()
  await refresh()
  const poll = async () => {
    if (!dead) {
      await refresh()
      setTimeout(poll, 3500)
    }
  }
  setTimeout(poll, 3500)
}
boot().catch(() => notice('无法读取本机审片文件，请检查预览服务。'))
