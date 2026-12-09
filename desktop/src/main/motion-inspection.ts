import {
  type RenderedPipAssets,
  type MotionAuditIssue,
  type MotionBeatProbe,
  type MotionHoldSample,
  type MotionInspectionResult,
  type MotionInspectionCaption,
} from '@emperor/core/api'
import {
  planMotionInspection,
  motionTimelineFrame,
  resolveMotionZones,
  type MotionCanvasSize,
  type MotionScene,
  type ResolvedPipRect,
} from '@emperor/core/editing'
import { analyzePngPixels, subjectPixelsChanged } from './motion-paint-analysis'
import { checkedScene, checkSourceFrame } from './motion-paint-input'
import { motionSurfaces } from './motion-paint-surface'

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
  const valid = checkedScene(scene)
  const frames = options.frames.slice(0, 6)
  const rendered: Array<{ frame: number; dataUrl: string }> = []
  const allIssues: MotionAuditIssue[] = []
  const hashes = new Set<string>()
  let nonEmptyCount = 0
  let minFont: number | null = null

  const probes = options.probes ?? planMotionInspection(valid).probes
  const baselines = new Map<MotionBeatProbe, Buffer>()
  const changed = new Set<MotionBeatProbe>()
  const sampledCounts = new Map<MotionBeatProbe, number>()
  const holdSamples = new Map<MotionBeatProbe, MotionHoldSample[]>()
  const auditFrames = [
    ...new Set([...frames, ...probes.flatMap((p) => p.frames)]),
  ].sort((a, b) => a - b)
  for (const frame of auditFrames) checkSourceFrame(valid, frame)

  // M6: Render audit frames concurrently across a bounded pool of reusable
  // validating surfaces, then accumulate probe/audit state deterministically in frame order.
  const pool = [
    motionSurfaces.validating,
    motionSurfaces.validatingWorker2,
    motionSurfaces.validatingWorker3,
  ].filter(Boolean)
  const workerCount = Math.min(pool.length, Math.max(1, auditFrames.length))
  type RenderedAudit = {
    frame: number
    index: number
    active: MotionBeatProbe[]
    holds: MotionBeatProbe[]
    res: Awaited<ReturnType<typeof motionSurfaces.validating.render>>
  }
  const resultsByIdx = new Array<RenderedAudit>(auditFrames.length)
  let nextIdx = 0
  await Promise.all(
    Array.from({ length: workerCount }, async (_, workerIndex) => {
      const surface = pool[workerIndex]!
      while (true) {
        const currentIdx = nextIdx++
        if (currentIdx >= auditFrames.length) break
        const frame = auditFrames[currentIdx]!
        const index = frames.indexOf(frame)
        const active = probes.filter((p) => !p.hold && p.frames.includes(frame))
        const subjects = [...new Set(active.map((p) => p.subject ?? null))]
        const holds = probes.filter((p) => p.hold && p.frames.includes(frame))
        const readingSubjects = [
          ...new Set(holds.map((p) => p.subject ?? null)),
        ]
        options.signal?.throwIfAborted()
        const res = await surface.render(valid, frame, 640, options.signal, {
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
        resultsByIdx[currentIdx] = { frame, index, active, holds, res }
      }
    }),
  )

  for (const { frame, index, active, holds, res } of resultsByIdx) {
    const { pixelHash, nonEmptyPixels } = analyzePngPixels(
      res.motionOnly ?? res.png,
    )
    for (const probe of active) {
      const image = res.subjects?.get(probe.subject ?? null)
      if (!image) continue
      sampledCounts.set(probe, (sampledCounts.get(probe) ?? 0) + 1)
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
      const sampledCount = sampledCounts.get(probe) ?? 0
      const status =
        probe.frames.length < 2 || sampledCount < 2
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

  const stitched = await motionSurfaces.utility.runUtility<{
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
  const out = await motionSurfaces.utility.runUtility<{
    mask: string
    frame: string
  }>(w, h, script, signal)
  return {
    maskPng: Buffer.from(out.mask, 'base64'),
    framePng: Buffer.from(out.frame, 'base64'),
  }
}
