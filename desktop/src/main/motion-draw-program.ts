/** Trusted program installed by the painter in its isolated, network-free 2D document. */

export const motionDrawProgram = `(objects, config) => {
  const { width, height, authoredWidth = width, authoredHeight = height, scale = 1, offsetX = 0, offsetY = 0, duration, sourceInFrame = 0, mode, background, style, defs, zones, assets, cues: sceneCues = [] } = config
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  let currentLocalTime = 0
  let currentObjectCues = []
  const ease = {
    linear: (x) => clamp(x, 0, 1),
    expoOut: (x) => { const t = clamp(x, 0, 1); return t === 1 ? 1 : 1 - Math.pow(2, -10 * t) },
    power3Out: (x) => { const t = clamp(x, 0, 1); return 1 - Math.pow(1 - t, 3) },
    power3In: (x) => { const t = clamp(x, 0, 1); return t * t * t },
    power4In: (x) => { const t = clamp(x, 0, 1); return t * t * t * t },
    power2InOut: (x) => { const t = clamp(x, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 },
    backOut: (x, s = 1.55) => { const t = clamp(x, 0, 1) - 1; return 1 + (s + 1) * t * t * t + s * t * t },
  }
  const easeAliases = new Map([
    ...Object.entries(ease),
    ['none', ease.linear], ['expo.out', ease.expoOut],
    ['power3.out', ease.power3Out], ['power3.in', ease.power3In],
    ['power2.inOut', ease.power2InOut], ['back.out', ease.backOut],
  ])
  const unknownEases = new Set()
  const resolveEase = (easeFn, fallback) => {
    if (typeof easeFn === 'function') return easeFn
    if (typeof easeFn !== 'string') return fallback
    const known = easeAliases.get(easeFn)
    if (known) return known
    if (!unknownEases.has(easeFn)) {
      unknownEases.add(easeFn)
      console.warn('未知动效缓动「' + easeFn + '」，已使用 linear。')
    }
    return ease.linear
  }
  const cameraElements = new WeakMap()
  const cm = {
    get localTime() { return currentLocalTime },
    stage: Object.freeze({ width: authoredWidth, height: authoredHeight, fps: 30, duration, mode, ...zones }),
    asset: (key) => (assets && typeof assets[key] === 'string' ? assets[key] : ''),
    clamp,
    ease,
    segment: (t, start, dur, easeFn) => {
      if (dur <= 0) return t >= start ? 1 : 0
      return resolveEase(easeFn, ease.expoOut)(clamp((t - start) / dur, 0, 1))
    },
    stagger: (t, index, start, step, dur, easeFn) => {
      const s = start + index * step
      if (dur <= 0) return t >= s ? 1 : 0
      return resolveEase(easeFn, ease.expoOut)(clamp((t - s) / dur, 0, 1))
    },
    cameraPush: (el, t, dur = duration, maxScale = 1.032) => {
      if (!el) return
      const p = dur > 0 ? clamp(t / dur, 0, 1) : 1
      const sc = 1 + (maxScale - 1) * p
      el.style.transformOrigin = el.style.transformOrigin || '50% 50%'
      el.style.transform = 'scale(' + sc.toFixed(4) + ')'
      cameraElements.set(el, el.style.transform)
    },
    drawPath: (el, progress) => {
      if (!el) return
      const attrLen = Number(el.getAttribute && el.getAttribute('pathLength'))
      const len = Number.isFinite(attrLen) && attrLen > 0
        ? attrLen
        : (typeof el.getTotalLength === 'function' ? el.getTotalLength() || 1 : 1)
      const p = clamp(progress, 0, 1)
      el.style.strokeDasharray = String(len)
      el.style.strokeDashoffset = String(len * (1 - p))
    },
    countUp: (el, from, to, progress, fmt) => {
      if (!el) return
      const p = clamp(progress, 0, 1)
      const v = p >= 0.96 ? to : from + (to - from) * p
      el.textContent = typeof fmt === 'function' ? fmt(v) : Math.round(v).toLocaleString('en-US')
    },
    counter: (el, from, to, t, start, dur, fmt, easeFn) => {
      if (!el) return
      const rawP = dur <= 0 ? (t >= start ? 1 : 0) : clamp((t - start) / dur, 0, 1)
      const p = rawP >= 0.96 ? 1 : resolveEase(easeFn, ease.power2InOut)(rawP)
      const v = p >= 0.96 ? to : from + (to - from) * p
      el.textContent = typeof fmt === 'function' ? fmt(v) : Math.round(v).toLocaleString('en-US')
    },
    focusRelay: (els, activeIndex, dimOpacity = 0.38) => {
      if (!els) return
      const list = Array.from(els)
      for (let idx = 0; idx < list.length; idx++) {
        const el = list[idx]
        if (!el || !el.style) continue
        el.style.opacity = activeIndex < 0 || idx === activeIndex ? '1' : String(dimOpacity)
      }
    },
    clipReveal: (el, dir, progress) => {
      if (!el) return
      const r = (1 - clamp(progress, 0, 1)) * 100
      if (dir === 'right') el.style.clipPath = 'inset(0 0 0 ' + r.toFixed(2) + '%)'
      else if (dir === 'up') el.style.clipPath = 'inset(' + r.toFixed(2) + '% 0 0 0)'
      else if (dir === 'down') el.style.clipPath = 'inset(0 0 ' + r.toFixed(2) + '% 0)'
      else el.style.clipPath = 'inset(0 ' + r.toFixed(2) + '% 0 0)'
    },
    stamp: (el, t, at, containerEl) => {
      if (!el) return
      const dt = t - at
      if (dt < 0) {
        el.style.opacity = '0'
        el.style.transform = 'rotate(-12deg) scale(1.6)'
        return
      }
      const p = ease.power4In(clamp(dt / 0.16, 0, 1))
      const sc = 1.6 - 0.6 * p
      const rot = -12 + 6 * p
      el.style.opacity = String(clamp(dt / 0.04, 0, 1))
      el.style.transform = 'rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')'
      if (containerEl && dt >= 0.16 && dt < 0.24) {
        const frameOffset = Math.floor((dt - 0.16) * 30)
        const dx = frameOffset % 2 === 0 ? 4 : -4
        containerEl.style.transform = 'translateX(' + dx + 'px)'
      }
    },
    cue: (key, fallback = 0) => {
      const local = currentObjectCues && currentObjectCues.find(c => c.key === key)
      if (local && typeof local.localTime === 'number') return local.localTime
      const shared = sceneCues && sceneCues.find(c => c.key === key)
      if (shared && typeof shared.localTime === 'number') return shared.localTime
      return fallback
    },
    enter: (el, kind = 'fade-up', atOrKey = 0, dur = 0.42, distance = 36) => {
      if (!el) return 0
      const at = typeof atOrKey === 'number' ? atOrKey : cm.cue(atOrKey, 0)
      if (currentLocalTime < at) {
        el.style.opacity = '0'
        el.style.visibility = 'hidden'
        return 0
      }
      el.style.visibility = 'visible'
      const easeFn = kind === 'scale-pop' ? ease.backOut : ease.expoOut
      const p = cm.segment(currentLocalTime, at, dur, easeFn)
      if (kind === 'fade-down') {
        el.style.opacity = String(p)
        el.style.transform = 'translateY(' + (-distance * (1 - p)).toFixed(2) + 'px)'
      } else if (kind === 'slide-left') {
        el.style.opacity = String(p)
        el.style.transform = 'translateX(' + (distance * (1 - p)).toFixed(2) + 'px)'
      } else if (kind === 'slide-right') {
        el.style.opacity = String(p)
        el.style.transform = 'translateX(' + (-distance * (1 - p)).toFixed(2) + 'px)'
      } else if (kind === 'wipe-right') {
        el.style.opacity = '1'
        cm.clipReveal(el, 'left', p)
      } else if (kind === 'wipe-up') {
        el.style.opacity = '1'
        cm.clipReveal(el, 'up', p)
      } else if (kind === 'scale-pop') {
        el.style.opacity = String(clamp(p / 0.45, 0, 1))
        el.style.transform = 'scale(' + (0.82 + 0.18 * p).toFixed(4) + ')'
      } else if (kind === 'stamp') {
        cm.stamp(el, currentLocalTime, at)
      } else {
        el.style.opacity = String(p)
        el.style.transform = 'translateY(' + (distance * (1 - p)).toFixed(2) + 'px)'
      }
      return p
    },
    exit: (el, kind = 'fade', atOrKey = 0, dur = 0.28) => {
      if (!el) return 0
      const at = typeof atOrKey === 'number' ? atOrKey : cm.cue(atOrKey, 0)
      if (currentLocalTime < at) return 0
      const p = cm.segment(currentLocalTime, at, dur, ease.power3In)
      if (kind === 'fade-down') {
        el.style.opacity = String(1 - p)
        el.style.transform = 'translateY(' + (24 * p).toFixed(2) + 'px)'
      } else if (kind === 'slide-left') {
        el.style.opacity = String(1 - p)
        el.style.transform = 'translateX(' + (-32 * p).toFixed(2) + 'px)'
      } else {
        el.style.opacity = String(1 - p)
      }
      if (p >= 1) el.style.visibility = 'hidden'
      return p
    },
  }
  Object.freeze(cm)
  const painters = objects.map(o => o.draw && o.draw.trim() ? new Function('root','t','frame','gsap','cm',o.draw) : null)
  const templates = objects.map(o => {
    const layer = o.layer || 'stage'
    const b = o.bounds, root = document.createElement('div')
    Object.assign(root.style,{position:'absolute',left:b.x+'px',top:b.y+'px',width:b.width+'px',height:b.height+'px'})
    root.id = o.id
    root.dataset.motionLayer = layer
    root.innerHTML = o.html
    if (assets) {
      for (const img of root.querySelectorAll('img[data-asset]')) {
        const key = img.getAttribute('data-asset')
        if (key && assets[key]) img.src = assets[key]
      }
    }
    return root
  })
  const stage = document.querySelector('#stage')
  document.documentElement.style.background = background
  document.body.style.background = background
  stage.style.width = authoredWidth + 'px'
  stage.style.height = authoredHeight + 'px'
  stage.style.background = background
  stage.style.transform = scale !== 1 || offsetX !== 0 || offsetY !== 0
    ? 'translate(' + offsetX + 'px, ' + offsetY + 'px) scale(' + scale + ')'
    : ''
  const stageTransform = stage.style.transform
  // Compare the rendered subject on transparent black. Removing the camera
  // before recapturing preserves CSS masks, SVG strokes, canvas and text pixels.
  let restoreSubject = () => {}
  window.isolateCutroomSubject = (subject, normalizeCamera = true) => {
    const saved = new Map()
    const remember = el => { if (!saved.has(el)) saved.set(el, el.style.cssText) }
    restoreSubject = () => { for (const [el, css] of saved) el.style.cssText = css }
    for (const el of [document.documentElement, document.body, stage]) {
      remember(el)
      el.style.setProperty('background', 'transparent', 'important')
    }
    if (normalizeCamera) stage.style.setProperty('transform', stageTransform || 'none', 'important')
    if (inspectionCaption) {
      remember(inspectionCaption.el)
      inspectionCaption.el.style.setProperty('display', 'none', 'important')
    }
    const roots = [...stage.children]
    const active = roots.filter(el => el.dataset.motionLayer !== 'backdrop')
    const common = active.length > 1 ? getComputedStyle(active[0]).transform : 'none'
    const sharedCamera = common !== 'none' && active.every(el => getComputedStyle(el).transform === common)
    for (const root of roots) {
      if (root.dataset.motionLayer === 'backdrop' || subject !== null && root.id !== subject) {
        remember(root)
        root.style.setProperty('opacity', '0', 'important')
        continue
      }
      if (!normalizeCamera) continue
      for (const el of [root, ...root.querySelectorAll('*')]) {
        const fullWrapper = el.children.length > 0 && el.clientWidth >= authoredWidth * 0.9 && el.clientHeight >= authoredHeight * 0.9
        const explicitCamera = cameraElements.get(el) === el.style.transform
        if (!explicitCamera && !fullWrapper && !(el === root && sharedCamera)) continue
        const cs = getComputedStyle(el)
        const m = cs.transform === 'none' ? null : new DOMMatrix(cs.transform)
        // A rotating/spinning full-canvas illustration can be the action itself.
        const panZoom = (!m || m.is2D && Math.abs(m.b) < 0.0001 && Math.abs(m.c) < 0.0001 && Math.abs(m.a-m.d) < 0.0001) && (cs.rotate === 'none' || cs.rotate === '0deg')
        if (!explicitCamera && !panZoom) continue
        remember(el)
        for (const prop of ['transform','translate','scale','rotate'])
          el.style.setProperty(prop, 'none', 'important')
      }
    }
  }
  window.hideCutroomSubject = subject => {
    const saved = []
    for (const root of stage.children) {
      if (root.dataset.motionLayer === 'backdrop' || subject !== null && root.id !== subject) continue
      saved.push([root, root.style.cssText])
      root.style.setProperty('opacity', '0', 'important')
    }
    restoreSubject = () => { for (const [root, css] of saved) root.style.cssText = css }
  }
  window.restoreCutroomSubject = () => restoreSubject()
  const oldStyle = document.getElementById('cutroom-scene-style')
  if (oldStyle) oldStyle.remove()
  if (style) {
    const s = document.createElement('style')
    s.id = 'cutroom-scene-style'
    s.textContent = style
    document.head.append(s)
  }
  const defsHost = document.getElementById('scene-defs-host')
  defsHost.innerHTML = defs ? '<defs>' + defs + '</defs>' : ''
  let inspectionCaption = null
  window.overlayCutroomCaption = (caption, font) => {
    const { layout, style, cueId } = caption
    const el = document.createElement('div')
    el.dataset.captionId = cueId
    Object.assign(el.style, {
      position:'absolute', textAlign:style.align || 'center',
      ...(style.align === 'left' ? {left:layout.safeX+'px'} : style.align === 'right' ? {right:layout.safeX+'px'} : {left:'50%',transform:'translateX(-50%)'}),
      fontFamily:(style.fontFamily || font)+', sans-serif', fontWeight:style.bold?'700':'400', fontSize:style.fontSize+'px', lineHeight:'1.16',
      color:style.color, webkitTextStroke:style.outlineWidth+'px '+style.outlineColor,
      paintOrder:'stroke fill', whiteSpace:'pre', zIndex:'2147483647',
      [style.position]:layout.safeY+'px',
    })
    if (style.backgroundOpacity > 0) {
      el.style.boxSizing = 'border-box'
      el.style.paddingInline = layout.paddingX+'px'
      el.style.minWidth = layout.width+'px'
      el.style.paddingBlock = layout.paddingY+'px'
      el.style.backgroundColor = 'color-mix(in srgb,'+style.backgroundColor+' '+(100*style.backgroundOpacity)+'%,transparent)'
    }
    for (const line of layout.lines) {
      const row = document.createElement('div')
      const span = document.createElement('span')
      span.textContent = line
      row.append(span)
      el.append(row)
    }
    document.body.append(el)
    inspectionCaption = { el, opaqueBox:style.backgroundOpacity > 0 }
  }
  window.drawCutroomFrame = async (frame, layerFilter = 'all', backgroundOverride, scope, partStates) => {
    stage.style.transform = stageTransform
    inspectionCaption?.el.remove()
    inspectionCaption = null
    currentLocalTime = Math.max(0, (frame - sourceInFrame) / 30)
    const activeBg = typeof backgroundOverride === 'string' ? backgroundOverride : background
    document.documentElement.style.background = activeBg
    document.body.style.background = activeBg
    stage.style.background = activeBg
    gsap.globalTimeline.clear()
    gsap.globalTimeline.totalTime(0, true)
    gsap.ticker.sleep()
    stage.replaceChildren()
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i]
      const layer = o.layer || 'stage'
      if (scope && o.id !== scope.objectId) continue
      if (layerFilter === 'under-pip' && layer === 'foreground') continue
      if (layerFilter === 'over-pip' && layer !== 'foreground') continue
      // Clone the authored tree. Arbitrary drawing code can change attributes,
      // text, SVGs and child order; no mutated node survives into the next frame.
      const root = templates[i].cloneNode(true)
      stage.append(root)
      currentObjectCues = o.cues || []
      if (o.enter) cm.enter(root, o.enter.kind, o.enter.at, o.enter.duration, o.enter.distance)
      if (o.exit) cm.exit(root, o.exit.kind, o.exit.at, o.exit.duration)
      if (painters[i]) painters[i](root,frame/30,frame,gsap,cm)
    }
    gsap.globalTimeline.totalTime(frame/30, true)
    for (const animation of stage.getAnimations({subtree:true})) {
      animation.pause()
      animation.currentTime = frame*1000/30
    }
    for (const svg of stage.querySelectorAll('svg')) {
      svg.pauseAnimations()
      svg.setCurrentTime(frame/30)
    }
    // Apply the saved part animation after authored drawing and GSAP seeking.
    // Preserve the authored local transform and its parent projection.
    for (const o of objects) {
      const root = document.getElementById(o.id)
      if (!root || (scope && o.id !== scope.objectId)) continue
      for (const part of o.parts || []) {
        const nodes = root.querySelectorAll(part.selector)
        if (nodes.length !== 1) throw new Error('动效部件必须匹配一个绘制元素：' + part.name)
        const state = partStates?.[JSON.stringify([o.id,part.id])]
        if (state) {
          const node=nodes[0]
          if (!state.visible) {node.style.setProperty('visibility','hidden','important'); continue}
          const style=getComputedStyle(node)
          if (state.opacity !== 1) node.style.setProperty('opacity',String(Number(style.opacity)*state.opacity),'important')
          if (!state.x && !state.y && !state.rotationDegrees && state.scaleX === 1 && state.scaleY === 1) continue
          const origin=style.transformOrigin.split(' ').map(parseFloat)
          const x=part.originX-(origin[0]||0), y=part.originY-(origin[1]||0)
          const basis=style.transform==='none'?'':style.transform
          node.style.setProperty('transform',basis+' translate('+(state.x+x)+'px,'+(state.y+y)+'px) rotate('+state.rotationDegrees+'deg) scale('+state.scaleX+','+state.scaleY+') translate('+(-x)+'px,'+(-y)+'px)','important')
          continue
        }
        if (!part.rotationDegrees) continue
        const node = nodes[0]
        const angle = part.rotationDegrees * clamp(frame / part.durationFrames, 0, 1)
        if (!angle) continue
        const computed = getComputedStyle(node)
        const authored = computed.transform
        if (node instanceof SVGGraphicsElement) {
          const previous = node.getAttribute('transform') || ''
          node.setAttribute('transform', previous + ' rotate(' + angle + ' ' + part.originX + ' ' + part.originY + ')')
          // CSS transform (including authored GSAP) can override the SVG attribute.
          if (computed.transform !== authored) continue
        }
        const origin = computed.transformOrigin.split(' ').map(parseFloat)
        const x = part.originX - (origin[0] || 0), y = part.originY - (origin[1] || 0)
        const basis = authored === 'none' ? '' : authored
        node.style.setProperty('transform', basis + ' translate(' + x + 'px,' + y + 'px) rotate(' + angle + 'deg) translate(' + (-x) + 'px,' + (-y) + 'px)', 'important')
      }
      if (scope && scope.partSelector) {
        const nodes = root.querySelectorAll(scope.partSelector)
        if (nodes.length !== 1) throw new Error('找不到唯一的绘制部件。')
        let node = nodes[0]
        while (node !== root) {
          for (const sibling of node.parentElement.children) {
            if (sibling !== node && !['style','defs'].includes(sibling.localName))
              sibling.style.setProperty('display', 'none', 'important')
          }
          node = node.parentElement
        }
      }
    }
    if (scope) {
      let b = scope.bounds
      if (scope.measureText) {
        const root = document.getElementById(scope.objectId)
        const boxes = []
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
        while (walker.nextNode()) {
          if (!walker.currentNode.textContent.trim()) continue
          const range = document.createRange()
          range.selectNodeContents(walker.currentNode)
          boxes.push(...range.getClientRects())
        }
        const visible = boxes.filter(rect => rect.width > 0 && rect.height > 0)
        if (visible.length) {
          const left = Math.min(...visible.map(r => r.left)), top = Math.min(...visible.map(r => r.top))
          const right = Math.max(...visible.map(r => r.right)), bottom = Math.max(...visible.map(r => r.bottom))
          b = { x:(left-offsetX)/scale, y:(top-offsetY)/scale, width:(right-left)/scale, height:(bottom-top)/scale }
        }
      }
      if (scope.measureSvg) {
        const root = document.getElementById(scope.objectId), svg = root.querySelector('svg')
        const box = svg?.getBBox(), matrix = svg?.getScreenCTM()
        if (box?.width > 0 && box.height > 0 && matrix) {
          const left = new DOMPoint(box.x, box.y).matrixTransform(matrix)
          const right = new DOMPoint(box.x + box.width, box.y + box.height).matrixTransform(matrix)
          if (right.x > left.x && right.y > left.y)
            b = {x:(left.x-offsetX)/scale,y:(left.y-offsetY)/scale,width:(right.x-left.x)/scale,height:(right.y-left.y)/scale}
        }
      }
      const fit = Math.min(width / (b.width * 1.08), height / (b.height * 1.08))
      stage.style.transform = 'translate(' + (width / 2 - (b.x + b.width / 2) * fit) + 'px,' + (height / 2 - (b.y + b.height / 2) * fit) + 'px) scale(' + fit + ')'
    } else stage.style.transform = stageTransform
    gsap.ticker.sleep()
    await document.fonts.ready
    await Promise.all([...stage.querySelectorAll('img')].map(i => i.decode().catch(() => {})))
    return stage.getBoundingClientRect().width
  }
  window.auditCutroomFrame = (frame) => {
    const issues = []
    const shortSide = Math.min(width, height)
    const minFontFloor = Math.max(12, Math.round(28 * (shortSide / 1080)))
    const minFontErrorFloor = Math.max(10, Math.round(minFontFloor * 0.75))
    const severeOverflowPx = Math.max(8, 16 * (shortSide / 1080))
    let minRenderedFontPx = null
    const mapZone = (z) => ({
      left: offsetX + z.x * scale,
      top: offsetY + z.y * scale,
      right: offsetX + (z.x + z.width) * scale,
      bottom: offsetY + (z.y + z.height) * scale,
    })
    const overlapArea = (a, b) => {
      const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
      const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
      return x * y
    }
    const captionRects = !inspectionCaption ? [] : inspectionCaption.opaqueBox
      ? [inspectionCaption.el.getBoundingClientRect()]
      : [...inspectionCaption.el.querySelectorAll('span')].map(span => span.getBoundingClientRect())
    const textBoxes = []
    const roots = [...stage.children]
    const parseBgAlpha = (bg) => {
      if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return 0
      const m = /^rgba?\\(\\s*[\\d.]+\\s*,\\s*[\\d.]+\\s*,\\s*[\\d.]+(?:\\s*,\\s*([\\d.]+))?\\s*\\)/.exec(bg)
      if (!m) return 1
      return m[1] === undefined ? 1 : parseFloat(m[1])
    }
    const canvasArea = Math.max(1, width * height)
    for (const root of roots) {
      const layer = root.dataset.motionLayer || 'stage'
      const objectId = root.id
      const elements = [root, ...root.querySelectorAll('*')]
      let backdropOccluded = false
      for (const el of elements) {
        const cs = getComputedStyle(el)
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue
        const r = el.getBoundingClientRect()
        if (r.width < 1 || r.height < 1) continue
        if (mode === 'overlay' && layer === 'backdrop' && !backdropOccluded) {
          const effOpacity = parseFloat(cs.opacity)
          const hasOpaqueBg = parseBgAlpha(cs.backgroundColor) > 0.85 || (cs.backgroundImage && cs.backgroundImage !== 'none')
          const visW = Math.max(0, Math.min(r.right, width) - Math.max(r.left, 0))
          const visH = Math.max(0, Math.min(r.bottom, height) - Math.max(r.top, 0))
          if (effOpacity > 0.85 && hasOpaqueBg && (visW * visH) / canvasArea >= 0.85) {
            backdropOccluded = true
            issues.push({
              code: 'overlay_backdrop_occludes_video',
              severity: 'warning',
              frame,
              objectId,
              message: 'overlay 模式下底幕对象「' + objectId + '」在本帧不透明覆盖了底层主轨视频画面；如需展示实录运镜请改用 stage_pip + addCameraClip，或在视频片段区间隐藏该底幕。',
            })
          }
        }
        const matrix = cs.transform && cs.transform !== 'none' ? new DOMMatrix(cs.transform) : null
        const scaleX = matrix ? Math.hypot(matrix.a, matrix.b) : 1
        const scaleY = matrix ? Math.hypot(matrix.c, matrix.d) : 1
        if (matrix && matrix.a < -0.05 && (el.tagName === 'IMG' || el.textContent?.trim())) {
          issues.push({
            code: 'mirror_guard',
            severity: 'warning',
            frame,
            objectId,
            message: '对象「' + objectId + '」存在水平镜像翻转，请勿翻转文字或真实素材。',
          })
        }
        const directText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent && n.textContent.trim().length > 0)
        if (captionRects.length && layer !== 'backdrop') {
          const painted = []
          for (const node of el.childNodes) {
            if (node.nodeType !== 3 || !node.textContent.trim()) continue
            const range = document.createRange()
            range.selectNodeContents(node)
            painted.push(...range.getClientRects())
          }
          if (el.matches('img,video,canvas,path,circle,rect,ellipse,line,polygon,polyline'))
            painted.push(r)
          if (painted.some(rect => captionRects.some(caption => overlapArea(rect, caption) > 1))) {
            issues.push({ code:'subtitle_collision', severity:'error', frame, objectId,
              message:'对象「'+objectId+'」与工程字幕「'+inspectionCaption.el.textContent+'」在本帧实际重叠。' })
          }
        }
        if (directText) {
          const fs = parseFloat(cs.fontSize) * Math.min(scaleX, scaleY) * scale
          if (Number.isFinite(fs) && fs > 0) {
            minRenderedFontPx = minRenderedFontPx === null ? fs : Math.min(minRenderedFontPx, fs)
            if (fs < minFontFloor) {
              const severeFont = layer !== 'backdrop' && fs < minFontErrorFloor
              issues.push({
                code: 'text_below_floor',
                severity: severeFont ? 'error' : 'warning',
                frame,
                objectId,
                message: severeFont
                  ? '对象「' + objectId + '」文字实际字号 ' + Math.round(fs) + 'px 低于可读阻断底线 ' + minFontErrorFloor + 'px，请放大字号。'
                  : '对象「' + objectId + '」文字实际字号 ' + Math.round(fs) + 'px 低于手机端清晰建议线 ' + minFontFloor + 'px。',
              })
            }
          }
          const overLeft = Math.max(0, -r.left)
          const overTop = Math.max(0, -r.top)
          const overRight = Math.max(0, r.right - width)
          const overBottom = Math.max(0, r.bottom - height)
          const maxOver = Math.max(overLeft, overTop, overRight, overBottom)
          const visibleW = Math.max(0, Math.min(r.right, width) - Math.max(r.left, 0))
          const visibleH = Math.max(0, Math.min(r.bottom, height) - Math.max(r.top, 0))
          if (maxOver > 4 && visibleW > 0 && visibleH > 0) {
            const totalArea = r.width * r.height
            const clippedRatio = totalArea > 0 ? 1 - (visibleW * visibleH) / totalArea : 0
            const severeOverflow =
              layer !== 'backdrop' && (maxOver > severeOverflowPx || clippedRatio >= 0.15)
            issues.push({
              code: 'bounds_overflow',
              severity: severeOverflow ? 'error' : 'warning',
              frame,
              objectId,
              message: severeOverflow
                ? '对象「' + objectId + '」文字严重超出画布边界 ' + Math.round(maxOver) + 'px（裁切 ' + Math.round(clippedRatio * 100) + '%），请收进画幅安全区。'
                : '对象「' + objectId + '」文字轻微超出画布边界 ' + Math.round(maxOver) + 'px（可能被裁切）。',
            })
          }
          if (zones.subtitleZone) {
            const sub = mapZone(zones.subtitleZone)
            if (overlapArea(r, sub) > 200) {
              issues.push({
                code: 'subtitle_safe_zone',
                severity: 'warning',
                frame,
                objectId,
                message: '对象「' + objectId + '」文字压入底部字幕安全区。',
              })
            }
          }
          textBoxes.push({ objectId, layer, rect: r })
        }
        if (zones.pipZone && layer !== 'backdrop' && (directText || el === root)) {
          const mappedPip = mapZone(zones.pipZone)
          const inset = 8 * scale
          const pip = {
            left: mappedPip.left + inset,
            top: mappedPip.top + inset,
            right: mappedPip.right - inset,
            bottom: mappedPip.bottom - inset,
          }
          if (el !== root && overlapArea(r, pip) > 160) {
            issues.push({
              code: 'pip_intrusion',
              severity: 'error',
              frame,
              objectId,
              message: '对象「' + objectId + '」侵入了人像小窗禁区（x:' + zones.pipZone.x + ', y:' + zones.pipZone.y + '）。',
            })
          }
        }
      }
    }
    for (let i = 0; i < textBoxes.length; i++) {
      for (let j = i + 1; j < textBoxes.length; j++) {
        if (textBoxes[i].objectId === textBoxes[j].objectId) continue
        if (textBoxes[i].layer !== textBoxes[j].layer) continue
        const area = overlapArea(textBoxes[i].rect, textBoxes[j].rect)
        const minArea = Math.min(
          textBoxes[i].rect.width * textBoxes[i].rect.height,
          textBoxes[j].rect.width * textBoxes[j].rect.height,
        )
        if (minArea > 0 && area / minArea > 0.35) {
          issues.push({
            code: 'text_overlap',
            severity: 'warning',
            frame,
            objectId: textBoxes[j].objectId,
            message: '对象「' + textBoxes[i].objectId + '」与「' + textBoxes[j].objectId + '」文字发生重叠。',
          })
        }
      }
    }
    // Deduplicate identical code+objectId pairs per frame
    const seen = new Set()
    const unique = issues.filter((item) => {
      const k = item.code + ':' + (item.objectId || '')
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
    return { issues: unique, minRenderedFontPx }
  }
}`
