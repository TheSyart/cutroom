import { join } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { render } from '../../packages/core/src/editing/reuse/audition'
import { execFileSync } from 'node:child_process'

export async function verifyCaptions({
  service,
  sessionId,
  model,
  root,
  renderer,
  library,
}) {
  const ctx = {
    sessionId,
    scope: model,
    turn: 1,
    signal: AbortSignal.timeout(90000),
  }
  const read = async () => (await service.inspect(sessionId)).project
  const mutate = async (command) =>
    service.mutate({
      sessionId,
      expectedRevision: (await read()).revision,
      command,
    })
  const asset = (await read()).assets[0]
  await mutate({ type: 'addClip', assetId: asset.id, duration: 6 })
  for (const [i, text] of [
    '杂乱的声波里，藏着我们想听的声音。',
    '把背景噪声一点点滤掉，\n让人声慢慢浮现。',
    '现在，声音清晰了。',
  ].entries()) {
    await mutate({ type: 'addSubtitle', start: i * 2, end: i * 2 + 2, text })
  }
  const before = await read()
  assert.equal(before.subtitles.length, 3)
  let step = await service.motion.begin(ctx, {
    sceneId: 'caption-test',
    name: '降噪演示',
    story: '识别、滤除、还原',
    designBrief: {
      look: '深色底上的青色标题，底部留出两行白色字幕',
      palette: ['#111111', '#49dfef', '#ffffff'],
    },
    mode: 'stage',
    startFrame: 0,
    durationFrames: 180,
    expectedVersion: 0,
    expectedRevision: before.revision,
  })
  const frames = [12, 52, 69, 112, 129, 169]
  const next = () => ({ workId: step.workId, expectedSeq: step.seq })
  const checks = {}
  for (const [name, y] of [
    ['overlap', 918],
    ['safe', 410],
  ] as const) {
    step = await service.motion.object(ctx, {
      ...next(),
      object: {
        id: 'label',
        name: '动效标题',
        bounds: { x: 480, y, width: 960, height: 110 },
        html: '<div style="text-align:center;font:700 80px/100px sans-serif;color:#49dfef">识别噪声</div>',
        draw: "root.firstElementChild.textContent=t<2?'识别噪声':t<4?'滤除背景':'还原人声';root.firstElementChild.style.transform='translateX('+Math.round(80*Math.sin(t*Math.PI))+'px)'",
        markers: [
          { frame: 0, label: '识别' },
          { frame: 60, label: '滤除' },
          { frame: 120, label: '还原' },
        ],
      },
    })
    step = await service.motion.inspectWork(ctx, {
      ...next(),
      frames,
      includeMobileCheck: true,
    })
    const report = step.inspection
    writeFileSync(join(root, name + '.jpg'), report.contactSheetJpeg)
    if (report.mobilePreviewJpeg)
      writeFileSync(join(root, name + '-mobile.jpg'), report.mobilePreviewJpeg)
    checks[name] = report.issues
    console.log(
      name,
      report.issues.map((x) => x.code),
    )
    if (name === 'overlap')
      assert(
        frames.every((f) =>
          report.issues.some(
            (x) => x.code === 'subtitle_collision' && x.frame === f,
          ),
        ),
      )
    else
      assert(
        !report.issues.some(
          (x) => x.code.startsWith('subtitle') || x.severity === 'error',
        ),
      )
  }
  await service.motion.finish(ctx, next())
  const snap = await service.inspect(sessionId)
  const project = snap.project
  assert.deepEqual(project.subtitles, before.subtitles)
  const scene = project.motionScenes.find((x) => x.id === 'caption-test')
  assert(!scene.hideProjectCaptions && scene.objects[0].bounds.y === 410)
  const output = await render(
    { snap, library, signal: ctx.signal, owner: 'caption-qa' },
    {
      service,
      agentExport: {
        renderer: { renderMotionFrame: renderer.exportMotionFrame },
      },
    },
    project,
    0,
    6,
    join(root, 'safe.mp4'),
  )
  const ff = execFileSync('ffprobe', [
    '-v',
    'error',
    '-count_frames',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=nb_read_frames',
    '-of',
    'csv=p=0',
    output.path,
  ])
  assert.equal(Number(ff), 180)
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-i',
    output.path,
    '-vf',
    'fps=1,scale=400:224,tile=2x3',
    '-frames:v',
    '1',
    join(root, 'decoded.jpg'),
  ])
  // The controlled fixture has only cyan title pixels and white subtitles.
  const frameSize = 640 * 360 * 3
  const rgb = execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      output.path,
      '-vf',
      'scale=640:360',
      '-pix_fmt',
      'rgb24',
      '-f',
      'rawvideo',
      '-',
    ],
    { maxBuffer: frameSize * 181 },
  )
  assert.equal(rgb.length, 180 * frameSize)
  const gaps = []
  for (let offset = 0; offset < rgb.length; offset += frameSize) {
    let lastTitle = -1,
      firstCaption = 360
    for (let i = offset; i < offset + frameSize; i += 3) {
      const r = rgb[i],
        g = rgb[i + 1],
        b = rgb[i + 2]
      if (g > 140 && b > 150 && g - r > 60)
        lastTitle = Math.floor((i - offset) / 1920)
      if (r > 185 && g > 185 && b > 185 && Math.abs(b - r) < 25)
        firstCaption = Math.min(firstCaption, Math.floor((i - offset) / 1920))
    }
    assert(lastTitle >= 0 && firstCaption < 360 && firstCaption > lastTitle)
    gaps.push(firstCaption - lastTitle - 1)
  }
  const saved = JSON.parse(
    readFileSync(join(snap.projectPath, 'timeline.json'), 'utf8'),
  )
  assert.deepEqual(saved.subtitles, before.subtitles)
  writeFileSync(
    join(root, 'captions.json'),
    JSON.stringify(
      {
        checks,
        frames,
        gaps,
        cues: saved.subtitles,
        sha256: output.sha256,
        decoded: Number(ff),
      },
      null,
      2,
    ),
  )
}
