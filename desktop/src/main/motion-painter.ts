import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { MotionSegmentCache } from './motion-segment-cache'
import {
  app,
  BrowserWindow,
  nativeImage,
  session,
  type Session,
} from 'electron'
import {
  motionSceneSchema,
  type MotionAuditIssue,
  type MotionBeatProbe,
  type MotionHoldSample,
  type MotionFrameValidationResult,
  type MotionInspectionResult,
  type MotionInspectionCaption,
  type MotionLayerFilter,
  type RenderMotionFrameOptions,
  type RenderedPipAssets,
} from '@emperor/core/api'
import {
  CAPTION_FONT,
  normalizeMotionMode,
  planMotionInspection,
  motionTimelineFrame,
  resolveMotionZones,
  resolveSceneAuthoredCanvas,
  type MotionCanvasSize,
  type MotionScene,
  type ResolvedPipRect,
} from '@emperor/core/editing'
import gsapSource from 'gsap/dist/gsap.min.js?raw'

const blank =
  'data:text/html;charset=utf-8,' +
  encodeURIComponent(`<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-eval'; style-src 'unsafe-inline'; img-src data:; font-src data:; frame-src 'none'; form-action 'none'; base-uri 'none'">
<style>
*{box-sizing:border-box}
html,body{margin:0;overflow:hidden;background:transparent;-webkit-font-smoothing:antialiased;font-family:"PingFang SC","Hiragino Sans GB","Noto Sans SC",-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;font-variant-numeric:tabular-nums}
#stage{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;overflow:hidden}
</style>
<body><svg id="scene-defs-host" width="0" height="0" style="position:absolute;pointer-events:none;overflow:hidden"></svg><div id="stage"></div></body>`)

const LAYER_ORDER: Record<string, number> = {
  backdrop: 0,
  stage: 1,
  foreground: 2,
}

function selectObjects(
  scene: MotionScene,
  layerFilter: MotionLayerFilter = 'all',
) {
  const ordered = scene.objects
    .map((object, index) => ({
      object,
      index,
      rank: LAYER_ORDER[object.layer ?? 'stage'] ?? 1,
    }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((entry) => entry.object)
  if (layerFilter === 'under-pip')
    return ordered.filter(
      (object) => (object.layer ?? 'stage') !== 'foreground',
    )
  if (layerFilter === 'over-pip')
    return ordered.filter((object) => object.layer === 'foreground')
  return ordered
}

// Runs only in the unprivileged drawing document. Every frame reconstructs its
// DOM and resets GSAP, so seeking never depends on a previously played frame.
const prepare = `(objects, config) => {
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
  window.drawCutroomFrame = async (frame, layerFilter = 'all', backgroundOverride) => {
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
      if (layerFilter === 'under-pip' && layer === 'foreground') continue
      if (layerFilter === 'over-pip' && layer !== 'foreground') continue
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
    gsap.ticker.sleep()
    await document.fonts.ready
    await Promise.all([...stage.querySelectorAll('img')].map(i => i.decode().catch(() => {})))
    return stage.getBoundingClientRect().width
  }
  window.auditCutroomFrame = (frame) => {
    const issues = []
    const minFontFloor = Math.round(28 * (height / 1080))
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
    for (const root of roots) {
      const layer = root.dataset.motionLayer || 'stage'
      const objectId = root.id
      const elements = [root, ...root.querySelectorAll('*')]
      for (const el of elements) {
        const cs = getComputedStyle(el)
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue
        const r = el.getBoundingClientRect()
        if (r.width < 1 || r.height < 1) continue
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
              issues.push({
                code: 'text_below_floor',
                severity: 'warning',
                frame,
                objectId,
                message: '对象「' + objectId + '」文字实际字号 ' + Math.round(fs) + 'px 低于手机端清晰红线 ' + minFontFloor + 'px。',
              })
            }
          }
          if (r.left < -4 || r.top < -4 || r.right > width + 4 || r.bottom > height + 4) {
            issues.push({
              code: 'bounds_overflow',
              severity: 'warning',
              frame,
              objectId,
              message: '对象「' + objectId + '」文字超出画布边界（可能被裁切）。',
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

function analyzePngPixels(png: Buffer): {
  pixelHash: string
  nonEmptyPixels: number
} {
  const img = nativeImage.createFromBuffer(png)
  const bitmap = img.toBitmap()
  // Sample every 16th pixel for fast, deterministic non-empty detection & hash
  const hash = createHash('sha1')
  let nonEmptyPixels = 0
  for (let i = 0; i < bitmap.length; i += 64) {
    const a = bitmap[i + 3] ?? 0
    if (a > 6) nonEmptyPixels++
    hash.update(bitmap.subarray(i, Math.min(bitmap.length, i + 4)))
  }
  return {
    pixelHash: hash.digest('hex').slice(0, 16),
    nonEmptyPixels,
  }
}

let motionSandboxSession: Session | undefined

function getMotionSandboxSession(): Session {
  if (motionSandboxSession) return motionSandboxSession
  const isolated = session.fromPartition('cutroom-motion-sandbox', {
    cache: false,
  })
  isolated.setPermissionRequestHandler((_wc, _permission, respond) =>
    respond(false),
  )
  isolated.setPermissionCheckHandler(() => false)
  isolated.setDevicePermissionHandler(() => false)
  isolated.on('will-download', (event) => event.preventDefault())
  isolated.webRequest.onBeforeRequest((request, respond) =>
    respond({
      cancel: !request.url.startsWith('data:') && request.url !== 'about:blank',
    }),
  )
  motionSandboxSession = isolated
  return isolated
}

interface MotionPaintOptions extends RenderMotionFrameOptions {
  audit?: boolean
  inspectionCaption?: MotionInspectionCaption | null
  format?: 'png' | 'jpeg'
  subjects?: (string | null)[]
  readingSubjects?: (string | null)[]
}
interface MotionPaintResult {
  png: Buffer
  motionOnly?: Buffer
  mime: 'image/png' | 'image/jpeg'
  audit?: { issues: MotionAuditIssue[]; minRenderedFontPx: number | null }
  subjects?: Map<string | null, Buffer>
  readings?: Map<string | null, { image: Buffer; visible: boolean }>
}

class PaintSurface {
  private window?: BrowserWindow
  private sceneKey = ''
  private queue: Promise<unknown> = Promise.resolve()
  private idle?: NodeJS.Timeout

  render(
    scene: MotionScene,
    frame: number,
    width: number,
    signal?: AbortSignal,
    options?: MotionPaintOptions,
  ): Promise<MotionPaintResult> {
    const next = this.queue.then(async () => {
      signal?.throwIfAborted()
      clearTimeout(this.idle)
      let timeout: NodeJS.Timeout | undefined
      try {
        return await Promise.race([
          this.paint(scene, frame, width, options),
          new Promise<never>((_, reject) => {
            timeout = setTimeout(() => {
              this.close()
              reject(new Error('动效帧绘制超时，请简化本步绘制。'))
            }, 8000)
          }),
        ])
      } finally {
        clearTimeout(timeout)
        this.idle = setTimeout(() => this.close(), 20000)
      }
    })
    this.queue = next.catch(() => {})
    return next
  }

  runUtility<T>(
    width: number,
    height: number,
    script: string,
    signal?: AbortSignal,
  ): Promise<T> {
    const next = this.queue.then(async () => {
      signal?.throwIfAborted()
      clearTimeout(this.idle)
      try {
        const win = await this.ensureWindow(width, height)
        this.sceneKey = ''
        win.setContentSize(width, height)
        await win.webContents.loadURL(blank)
        return (await win.webContents.executeJavaScript(script)) as T
      } finally {
        this.idle = setTimeout(() => this.close(), 20000)
      }
    })
    this.queue = next.catch(() => {})
    return next
  }

  close() {
    clearTimeout(this.idle)
    this.sceneKey = ''
    const win = this.window
    this.window = undefined
    if (win && !win.isDestroyed()) win.destroy()
  }

  private async ensureWindow(
    width: number,
    height: number,
  ): Promise<BrowserWindow> {
    if (!this.window || this.window.isDestroyed()) {
      const isolated = getMotionSandboxSession()
      this.window = new BrowserWindow({
        width,
        height,
        useContentSize: true,
        show: false,
        transparent: true,
        frame: false,
        focusable: false,
        skipTaskbar: true,
        webPreferences: {
          session: isolated,
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
          webviewTag: false,
          backgroundThrottling: false,
          offscreen: true,
          disableDialogs: true,
          webSecurity: true,
        },
      })
      const wc = this.window.webContents
      wc.setAudioMuted(true)
      wc.setWindowOpenHandler(() => ({ action: 'deny' }))
      wc.on('will-navigate', (event) => event.preventDefault())
      wc.on('will-frame-navigate', (event) => event.preventDefault())
      wc.on('will-attach-webview', (event) => event.preventDefault())
      wc.debugger.attach()
    }
    return this.window
  }

  private async paint(
    scene: MotionScene,
    frame: number,
    width: number,
    options?: MotionPaintOptions,
  ): Promise<MotionPaintResult> {
    const canvas: MotionCanvasSize = options?.canvas ?? {
      width: 1920,
      height: 1080,
    }
    const layerFilter: MotionLayerFilter = options?.layerFilter ?? 'all'
    const normalizedMode = normalizeMotionMode(scene.mode)
    const height = Math.max(
      2,
      Math.round((width * canvas.height) / canvas.width / 2) * 2,
    )
    const win = await this.ensureWindow(width, height)
    const wc = win.webContents
    const allObjects = selectObjects(scene, 'all')
    const baseBackground =
      normalizedMode === 'overlay'
        ? 'transparent'
        : (scene.background ?? scene.designBrief?.palette?.[0] ?? '#121110')
    const background =
      layerFilter === 'over-pip' ? 'transparent' : baseBackground
    const fit = resolveSceneAuthoredCanvas(scene.objects, canvas)
    const zones = resolveMotionZones(scene, {
      width: fit.authoredWidth,
      height: fit.authoredHeight,
    })
    const assetHash = options?.assets
      ? createHash('sha1').update(JSON.stringify(options.assets)).digest('hex')
      : ''
    // Key excludes layerFilter so stage_pip under-pip/over-pip alternate on the
    // same prepared document without reloading blank + GSAP every frame.
    const key = createHash('sha256')
      .update(
        JSON.stringify([
          normalizedMode,
          baseBackground,
          scene.style ?? '',
          scene.defs ?? '',
          scene.sourceInFrame,
          scene.durationFrames,
          Boolean(scene.hideProjectCaptions),
          scene.cues ?? [],
          allObjects,
          zones,
          canvas.width,
          canvas.height,
          fit.authoredWidth,
          fit.authoredHeight,
          fit.scale,
          fit.offsetX,
          fit.offsetY,
          width,
          assetHash,
        ]),
      )
      .digest('hex')
    if (key !== this.sceneKey) {
      this.sceneKey = ''
      win.setContentSize(width, height)
      await wc.loadURL(blank)
      await wc.debugger.sendCommand('Emulation.setDeviceMetricsOverride', {
        width: canvas.width,
        height: canvas.height,
        deviceScaleFactor: width / canvas.width,
        mobile: false,
      })
      await wc.debugger.sendCommand(
        'Emulation.setDefaultBackgroundColorOverride',
        { color: { r: 0, g: 0, b: 0, a: 0 } },
      )
      await wc.executeJavaScript(gsapSource + '\n;void 0')
      await wc.executeJavaScript(
        `(${prepare})(${JSON.stringify(allObjects)},${JSON.stringify({
          width: canvas.width,
          height: canvas.height,
          authoredWidth: fit.authoredWidth,
          authoredHeight: fit.authoredHeight,
          scale: fit.scale,
          offsetX: fit.offsetX,
          offsetY: fit.offsetY,
          duration: scene.durationFrames / 30,
          sourceInFrame: scene.sourceInFrame,
          mode: normalizedMode,
          background: baseBackground,
          style: scene.style ?? '',
          defs: scene.defs ?? '',
          zones,
          assets: options?.assets ?? {},
          cues: scene.cues ?? [],
        })})`,
      )
      this.sceneKey = key
    }
    await wc.executeJavaScript(
      `window.drawCutroomFrame(${frame},${JSON.stringify(layerFilter)},${JSON.stringify(background)})`,
    )
    const useJpeg = options?.format === 'jpeg' && background !== 'transparent'
    const capture = async () => {
      const shot = (await wc.debugger.sendCommand('Page.captureScreenshot', {
        format: useJpeg ? 'jpeg' : 'png',
        ...(useJpeg ? { quality: 88 } : {}),
        fromSurface: true,
        captureBeyondViewport: false,
        optimizeForSpeed: true,
      })) as { data: string }
      return Buffer.from(shot.data, 'base64')
    }
    let motionOnly: Buffer | undefined
    if (options?.inspectionCaption) {
      motionOnly = await capture()
      await wc.executeJavaScript(
        `window.overlayCutroomCaption(${JSON.stringify(options.inspectionCaption)},${JSON.stringify(CAPTION_FONT)})`,
      )
    }
    const audit = options?.audit
      ? ((await wc.executeJavaScript(`window.auditCutroomFrame(${frame})`)) as {
          issues: MotionAuditIssue[]
          minRenderedFontPx: number | null
        })
      : undefined
    const png = await capture()
    const phonePixels = (bytes: Buffer) =>
      nativeImage.createFromBuffer(bytes).resize({ width: 390 }).toBitmap()
    const captureSubject = async (script: string) => {
      try {
        await wc.executeJavaScript(script)
        return phonePixels(await capture())
      } finally {
        await wc.executeJavaScript('window.restoreCutroomSubject()')
      }
    }
    const subjects = new Map<string | null, Buffer>()
    for (const id of options?.subjects ?? []) {
      subjects.set(
        id,
        await captureSubject(
          `window.isolateCutroomSubject(${JSON.stringify(id)})`,
        ),
      )
    }
    const readings = new Map<
      string | null,
      { image: Buffer; visible: boolean }
    >()
    if (options?.readingSubjects?.length) {
      const composite = phonePixels(png)
      for (const id of options.readingSubjects) {
        // Compare the original composite against the very same frame with the
        // subject removed. An occluded or faded subject cannot pass visibility.
        const without = await captureSubject(
          `window.hideCutroomSubject(${JSON.stringify(id)})`,
        )
        const visible = subjectPixelsChanged(composite, without)
        const image = await captureSubject(
          `window.isolateCutroomSubject(${JSON.stringify(id)}, false)`,
        )
        readings.set(id, { image, visible })
      }
    }
    return {
      png,
      subjects,
      readings,
      motionOnly,
      mime: useJpeg ? 'image/jpeg' : 'image/png',
      audit,
    }
  }
}

const thumbnails = new PaintSurface()
const interactive = new PaintSurface()
const prefetchSurface = new PaintSurface()
let playbackCache: MotionSegmentCache | undefined
const validating = new PaintSurface()
const utility = new PaintSurface()
export interface PreviewFrameResult {
  bytes: Buffer
  mime: 'image/png' | 'image/jpeg'
}
const previews = new Map<string, Promise<PreviewFrameResult>>()
let previewBytes = 0
const previewSizes = new Map<string, number>()
// A drawing receipt can arrive while a normal preview is painting at Retina resolution.
// Keep just the audited 640px PNGs in RAM; they are never playback or export inputs.
const validatedFrames = new Map<string, Buffer>()
let validatedBytes = 0
function validatedFrameKey(
  scene: MotionScene,
  frame: number,
  workId: string,
  canvas?: MotionCanvasSize,
  assets?: Record<string, string>,
): string {
  return createHash('sha256')
    .update(
      JSON.stringify([
        workId,
        scene,
        frame,
        canvas?.width ?? 1920,
        canvas?.height ?? 1080,
        'all',
        Object.entries(assets ?? {}).sort(([a], [b]) =>
          a < b ? -1 : a > b ? 1 : 0,
        ),
      ]),
    )
    .digest('hex')
}

const exporting = new PaintSurface()

export function closeMotionPainters() {
  interactive.close()
  prefetchSurface.close()
  validating.close()
  thumbnails.close()
  utility.close()
  exporting.close()
  previews.clear()
  previewSizes.clear()
  previewBytes = 0
  validatedFrames.clear()
  validatedBytes = 0
}

export function previewMotionFrame(
  scene: MotionScene,
  frame: number,
  width: number,
  preflight = false,
  options?: RenderMotionFrameOptions & {
    cacheScope?: string
    validatedWorkId?: string
    prefetch?: boolean
    refresh?: boolean
  },
): Promise<PreviewFrameResult> {
  if (
    !Number.isSafeInteger(frame) ||
    frame < 0 ||
    !Number.isSafeInteger(width) ||
    width < 96 ||
    width > 1920
  )
    throw new Error('无效的动效预览范围。')
  const valid = motionSceneSchema.parse(scene)
  const canvas = options?.canvas ?? { width: 1920, height: 1080 }
  const layerFilter = options?.layerFilter ?? 'all'
  if (
    options?.validatedWorkId &&
    !options.refresh &&
    !options.prefetch &&
    !preflight &&
    layerFilter === 'all'
  ) {
    const png = validatedFrames.get(
      validatedFrameKey(
        valid,
        frame,
        options.validatedWorkId,
        canvas,
        options.assets,
      ),
    )
    if (png) return Promise.resolve({ bytes: png, mime: 'image/png' })
  }
  const normalizedMode = normalizeMotionMode(valid.mode)
  const effectiveBg =
    normalizedMode === 'overlay'
      ? 'transparent'
      : (valid.background ?? valid.designBrief?.palette?.[0] ?? '#121110')
  const useJpeg =
    !preflight &&
    normalizedMode !== 'overlay' &&
    layerFilter !== 'over-pip' &&
    effectiveBg !== 'transparent'
  const assetKey = options?.assets
    ? createHash('sha1').update(JSON.stringify(options.assets)).digest('hex')
    : ''
  const scope = createHash('sha256')
    .update(
      JSON.stringify([
        'painter-20261125-v1',
        options?.cacheScope,
        valid,
        canvas.width,
        canvas.height,
        layerFilter,
        width,
        useJpeg,
        assetKey,
      ]),
    )
    .digest('hex')
  const key = scope + ':' + frame
  const previous = previews.get(key)
  if (previous && !options?.refresh) return previous
  if (previous) {
    previewBytes -= previewSizes.get(key) ?? 0
    previewSizes.delete(key)
  }
  const surface = preflight
    ? validating
    : options?.prefetch
      ? prefetchSurface
      : width <= 320
        ? thumbnails
        : interactive
  const pending = (async () => {
    const disk =
      options?.cacheScope && !options.validatedWorkId && !preflight
        ? (playbackCache ??= new MotionSegmentCache(
            join(
              process.env.CUTROOM_CACHE_DIR || app.getPath('userData'),
              'motion-preview-v1',
            ),
          ))
        : undefined
    const cached = options?.refresh ? undefined : await disk?.get(scope, frame)
    if (cached)
      return {
        bytes: cached,
        mime: useJpeg ? ('image/jpeg' as const) : ('image/png' as const),
      }
    const res = await surface.render(valid, frame, width, undefined, {
      ...options,
      format: useJpeg ? 'jpeg' : 'png',
    })
    if (disk) void disk.put(scope, frame, res.png).catch(() => {})
    return { bytes: res.png, mime: res.mime }
  })()
  previews.set(key, pending)
  void pending.then(
    ({ bytes }) => {
      if (previews.get(key) !== pending) return
      previewSizes.set(key, bytes.length)
      previewBytes += bytes.length
      while (previewBytes > 48 * 1024 * 1024 || previewSizes.size > 512) {
        const oldest = previewSizes.keys().next().value
        if (oldest === undefined) break
        previewBytes -= previewSizes.get(oldest)!
        previewSizes.delete(oldest)
        previews.delete(oldest)
      }
    },
    () => {
      if (previews.get(key) === pending) previews.delete(key)
    },
  )
  return pending
}

export async function validateMotionFrame(
  scene: MotionScene,
  frame: number,
  signal?: AbortSignal,
  options?: {
    canvas?: MotionCanvasSize
    assets?: Record<string, string>
    validatedWorkId?: string
  },
): Promise<MotionFrameValidationResult> {
  const valid = motionSceneSchema.parse(scene)
  const res = await validating.render(valid, frame, 640, signal, {
    canvas: options?.canvas,
    assets: options?.assets,
    audit: true,
  })
  const { pixelHash, nonEmptyPixels } = analyzePngPixels(res.png)
  signal?.throwIfAborted()
  if (options?.validatedWorkId) {
    const key = validatedFrameKey(
      valid,
      frame,
      options.validatedWorkId,
      options.canvas,
      options.assets,
    )
    validatedBytes -= validatedFrames.get(key)?.length ?? 0
    validatedFrames.delete(key)
    validatedFrames.set(key, res.png)
    validatedBytes += res.png.length
    for (const [oldest, png] of validatedFrames) {
      if (validatedBytes <= 4 * 1024 * 1024 && validatedFrames.size <= 8) break
      validatedBytes -= png.length
      validatedFrames.delete(oldest)
    }
  }
  return {
    pixelHash,
    nonEmptyPixels,
    issues: res.audit?.issues ?? [],
  }
}

// Compare premultiplied colour and alpha at actual phone width. Ignore a
// handful of antialiasing pixels and changes imperceptible at this scale.
function subjectPixelsChanged(before: Buffer, after: Buffer): boolean {
  let visibleChanges = 0
  const length = Math.min(before.length, after.length)
  for (let i = 0; i < length; i += 4) {
    if (
      Math.max(
        Math.abs(before[i]! - after[i]!),
        Math.abs(before[i + 1]! - after[i + 1]!),
        Math.abs(before[i + 2]! - after[i + 2]!),
        Math.abs(before[i + 3]! - after[i + 3]!),
      ) >= 24 &&
      ++visibleChanges >= 8
    )
      return true
  }
  return false
}

export async function inspectMotionScene(
  scene: MotionScene,
  options: {
    canvas: MotionCanvasSize
    frames: number[]
    probes?: MotionBeatProbe[]
    captions?: (MotionInspectionCaption | null)[]
    readingCaptions?: Record<number, MotionInspectionCaption>
    assets?: Record<string, string>
    includeMobileCheck?: boolean
    signal?: AbortSignal
  },
): Promise<MotionInspectionResult> {
  const valid = motionSceneSchema.parse(scene)
  const frames = options.frames.slice(0, 6)
  const rendered: Array<{ frame: number; dataUrl: string }> = []
  const allIssues: MotionAuditIssue[] = []
  const hashes = new Set<string>()
  let nonEmptyCount = 0
  let minFont: number | null = null

  const probes = options.probes ?? planMotionInspection(valid).probes
  const baselines = new Map<MotionBeatProbe, Buffer>()
  const changed = new Set<MotionBeatProbe>()
  const holdSamples = new Map<MotionBeatProbe, MotionHoldSample[]>()
  const auditFrames = [
    ...new Set([...frames, ...probes.flatMap((p) => p.frames)]),
  ].sort((a, b) => a - b)
  for (const frame of auditFrames) {
    const index = frames.indexOf(frame)
    const active = probes.filter(
      (p) => !p.hold && p.frames.includes(frame) && !changed.has(p),
    )
    const subjects = [...new Set(active.map((p) => p.subject ?? null))]
    const holds = probes.filter((p) => p.hold && p.frames.includes(frame))
    const readingSubjects = [...new Set(holds.map((p) => p.subject ?? null))]
    options.signal?.throwIfAborted()
    const res = await validating.render(valid, frame, 640, options.signal, {
      canvas: options.canvas,
      assets: options.assets,
      audit: index >= 0,
      subjects,
      readingSubjects,
      inspectionCaption: valid.hideProjectCaptions
        ? null
        : index >= 0 && options.captions
          ? options.captions[index]
          : options.readingCaptions?.[frame],
    })
    const { pixelHash, nonEmptyPixels } = analyzePngPixels(
      res.motionOnly ?? res.png,
    )
    for (const probe of active) {
      const image = res.subjects?.get(probe.subject ?? null)
      if (!image) continue
      const baseline = baselines.get(probe)
      if (!baseline) baselines.set(probe, image)
      else if (subjectPixelsChanged(baseline, image)) changed.add(probe)
    }
    for (const probe of holds) {
      const reading = res.readings?.get(probe.subject ?? null)
      if (!reading) continue
      const baseline = baselines.get(probe)
      const sample = {
        frame,
        projectFrame: motionTimelineFrame(valid, frame) ?? probe.projectFrame,
        visible: reading.visible,
        changed:
          reading.visible &&
          Boolean(baseline && subjectPixelsChanged(baseline, reading.image)),
      }
      if (!baseline && reading.visible) baselines.set(probe, reading.image)
      const samples = holdSamples.get(probe) ?? []
      samples.push(sample)
      holdSamples.set(probe, samples)
    }
    hashes.add(pixelHash)
    if (nonEmptyPixels > 0) nonEmptyCount++
    if (res.audit?.issues?.length) allIssues.push(...res.audit.issues)
    if (
      res.audit?.minRenderedFontPx !== null &&
      res.audit?.minRenderedFontPx !== undefined
    ) {
      minFont =
        minFont === null
          ? res.audit.minRenderedFontPx
          : Math.min(minFont, res.audit.minRenderedFontPx)
    }
    if (index >= 0)
      rendered.push({
        frame,
        dataUrl: 'data:image/png;base64,' + res.png.toString('base64'),
      })
  }

  const staticDetected =
    valid.durationFrames >= 15 && auditFrames.length >= 2 && hashes.size === 1
  const emptyDetected = nonEmptyCount === 0
  if (staticDetected) {
    allIssues.push({
      code: 'static_scene',
      severity: 'error',
      frame: frames[0] ?? 0,
      message: '多帧渲染像素完全一致（静态无变化），请加入真实动态演进。',
    })
  }
  if (emptyDetected) {
    allIssues.push({
      code: 'empty_frame',
      severity: 'error',
      frame: frames[0] ?? 0,
      message: '关键帧渲染均为空白透明，请检查元素定位与样式。',
    })
  }

  const subjectChecks: NonNullable<MotionInspectionResult['subjectChecks']> =
    probes.map((probe) => {
      const subject = probe.subject
        ? '对象「' + probe.subject + '」'
        : '非背景主体'
      if (probe.hold) {
        const samples = holdSamples.get(probe) ?? []
        const missing = samples.find((sample) => !sample.visible)
        const moving = samples.find((sample) => sample.changed)
        for (const [sample, code, message] of [
          [
            missing,
            'hold_subject_missing',
            '在成片中不可辨，请检查透明度、遮挡和位置。',
          ],
          [
            moving,
            'hold_subject_changed',
            '在阅读期间发生明显变化，请延后下一步动作或缩短停留区间。',
          ],
        ] as const) {
          if (sample)
            allIssues.push({
              code,
              severity: 'warning',
              frame: sample.frame,
              projectFrame: sample.projectFrame,
              objectId: probe.subject,
              message: `时间线 ${(sample.projectFrame / 30).toFixed(2)} 秒「${probe.cue}」：${subject}${message}`,
            })
        }
        return {
          ...probe,
          holdSamples: samples,
          status:
            missing || moving
              ? 'review'
              : samples.length < 2 || samples.length !== probe.frames.length
                ? 'insufficient'
                : 'hold',
        }
      }
      const status =
        probe.frames.length < 2
          ? 'insufficient'
          : changed.has(probe)
            ? 'changed'
            : 'review'
      if (status === 'review' && !staticDetected && !emptyDetected) {
        allIssues.push({
          code: 'subject_motion_missing',
          severity: 'warning',
          frame: probe.frame,
          projectFrame: probe.projectFrame,
          objectId: probe.subject,
          message: `时间线 ${(probe.projectFrame / 30).toFixed(2)} 秒「${probe.cue}」：排除背景和运镜后，${subject}在取样帧 ${probe.frames.join('、')} 中未见可辨变化。请核对${probe.action ? '「' + probe.action + '」' : '主体的动作'}，调整动作时点或对象后复检。`,
        })
      }
      return { ...probe, status }
    })
  // Preserve the requested contact-sheet order even when audit frames are sorted.
  rendered.sort((a, b) => frames.indexOf(a.frame) - frames.indexOf(b.frame))
  const zones = resolveMotionZones(valid, options.canvas)
  const cellW = 640
  const cellH = Math.max(
    180,
    Math.round((cellW * options.canvas.height) / options.canvas.width),
  )
  const cols = rendered.length <= 1 ? 1 : 2
  const rows = Math.ceil(rendered.length / cols)
  const pad = 12
  const sheetW = cols * cellW + (cols + 1) * pad
  const sheetH = rows * cellH + (rows + 1) * pad

  const stitchScript = `(async () => {
    const items = ${JSON.stringify(rendered)};
    const zones = ${JSON.stringify(zones)};
    const cw = ${cellW}, ch = ${cellH}, pad = ${pad}, cols = ${cols};
    const sx = cw / zones.canvas.width, sy = ch / zones.canvas.height;
    const canvas = document.createElement('canvas');
    canvas.width = ${sheetW}; canvas.height = ${sheetH};
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0d0d0c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < items.length; i++) {
      const col = i % cols, row = Math.floor(i / cols);
      const ox = pad + col * (cw + pad), oy = pad + row * (ch + pad);
      ctx.fillStyle = '#1a1917';
      ctx.fillRect(ox, oy, cw, ch);
      const img = new Image();
      img.src = items[i].dataUrl;
      await img.decode();
      ctx.drawImage(img, ox, oy, cw, ch);
      // Draw safe zone & PiP guides for visual inspection
      ctx.save();
      if (zones.pipZone) {
        const p = zones.pipZone;
        ctx.fillStyle = 'rgba(214, 180, 108, 0.22)';
        ctx.strokeStyle = 'rgba(214, 180, 108, 0.9)';
        ctx.lineWidth = 2;
        ctx.fillRect(ox + p.x * sx, oy + p.y * sy, p.width * sx, p.height * sy);
        ctx.strokeRect(ox + p.x * sx, oy + p.y * sy, p.width * sx, p.height * sy);
        ctx.fillStyle = '#f3eee6';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('人像小窗禁区', ox + p.x * sx + 8, oy + p.y * sy + 20);
      }
      if (zones.subtitleZone) {
        const s = zones.subtitleZone;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(ox + s.x * sx, oy + s.y * sy, s.width * sx, s.height * sy);
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(ox + 8, oy + 8, 128, 24);
      ctx.fillStyle = '#f3eee6';
      ctx.font = 'bold 12px Menlo, monospace';
      ctx.fillText('f=' + items[i].frame + ' (' + (items[i].frame / 30).toFixed(2) + 's)', ox + 14, oy + 24);
    }
    const sheet = canvas.toDataURL('image/jpeg', 0.86).split(',')[1];
    let mobile = null;
    if (${JSON.stringify(options.includeMobileCheck ?? true)} && items.length) {
      const peak = items[Math.min(items.length - 1, Math.floor(items.length * 0.65))];
      const mw = 390;
      const mh = Math.max(120, Math.round(mw * zones.canvas.height / zones.canvas.width));
      const mc = document.createElement('canvas');
      mc.width = mw; mc.height = mh + 28;
      const mctx = mc.getContext('2d');
      mctx.fillStyle = '#121110';
      mctx.fillRect(0, 0, mc.width, mc.height);
      const mimg = new Image();
      mimg.src = peak.dataUrl;
      await mimg.decode();
      mctx.drawImage(mimg, 0, 0, mw, mh);
      mctx.fillStyle = '#f3eee6';
      mctx.font = 'bold 11px Menlo, monospace';
      mctx.fillText('390px 手机端实测宽 · f=' + peak.frame, 8, mh + 18);
      mobile = mc.toDataURL('image/jpeg', 0.88).split(',')[1];
    }
    return { sheet, mobile };
  })()`

  const stitched = await utility.runUtility<{
    sheet: string
    mobile: string | null
  }>(sheetW, sheetH, stitchScript, options.signal)

  return {
    frames,
    issues: allIssues,
    subjectChecks,
    motionChanged: hashes.size > 1,
    staticDetected,
    emptyDetected,
    minRenderedFontPx: minFont === null ? null : Math.round(minFont),
    contactSheetJpeg: Buffer.from(stitched.sheet, 'base64'),
    ...(stitched.mobile
      ? { mobilePreviewJpeg: Buffer.from(stitched.mobile, 'base64') }
      : {}),
  }
}

export async function renderPipAssets(
  rect: ResolvedPipRect,
  signal?: AbortSignal,
): Promise<RenderedPipAssets> {
  const w = Math.max(2, Math.round(rect.width))
  const h = Math.max(2, Math.round(rect.height))
  const r = Math.min(rect.radius, Math.floor(Math.min(w, h) / 2))
  const bw = Math.max(0, rect.borderWidth)
  const script = `(() => {
    const w = ${w}, h = ${h}, r = ${r}, bw = ${bw}, color = ${JSON.stringify(rect.borderColor)};
    const roundPath = (ctx, x, y, rw, rh, rad) => {
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + rw, y, x + rw, y + rh, rad);
      ctx.arcTo(x + rw, y + rh, x, y + rh, rad);
      ctx.arcTo(x, y + rh, x, y, rad);
      ctx.arcTo(x, y, x + rw, y, rad);
      ctx.closePath();
    };
    const mc = document.createElement('canvas');
    mc.width = w; mc.height = h;
    const mctx = mc.getContext('2d');
    mctx.clearRect(0, 0, w, h);
    mctx.fillStyle = '#ffffff';
    roundPath(mctx, 0, 0, w, h, r);
    mctx.fill();
    const mask = mc.toDataURL('image/png').split(',')[1];

    const fc = document.createElement('canvas');
    fc.width = w; fc.height = h;
    const fctx = fc.getContext('2d');
    fctx.clearRect(0, 0, w, h);
    if (bw > 0) {
      fctx.strokeStyle = color;
      fctx.lineWidth = bw;
      roundPath(fctx, bw / 2, bw / 2, w - bw, h - bw, Math.max(0, r - bw / 2));
      fctx.stroke();
    }
    const frame = fc.toDataURL('image/png').split(',')[1];
    return { mask, frame };
  })()`
  const out = await utility.runUtility<{ mask: string; frame: string }>(
    w,
    h,
    script,
    signal,
  )
  return {
    maskPng: Buffer.from(out.mask, 'base64'),
    framePng: Buffer.from(out.frame, 'base64'),
  }
}

export function exportMotionFrame(
  scene: MotionScene,
  frame: number,
  signal?: AbortSignal,
  options?: RenderMotionFrameOptions,
) {
  const canvas = options?.canvas ?? { width: 1920, height: 1080 }
  return exporting
    .render(scene, frame, canvas.width, signal, options)
    .then((res) => res.png)
}
