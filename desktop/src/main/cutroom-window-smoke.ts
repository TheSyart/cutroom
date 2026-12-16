import { mkdir, realpath, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { BrowserWindow } from 'electron'
import type { CoreApi } from '@emperor/core/api'
import { coreOperationKeys } from '@emperor/core/api'

/** Runs only in the packaged smoke's disposable profile. Exercise the shipped UI and its IPC. */
export async function verifyCutroomWindow(
  win: BrowserWindow,
  core: CoreApi,
  stateRoot: string,
  receipt: string,
) {
  if ((await realpath(dirname(receipt))) !== (await realpath(stateRoot)))
    throw new Error('测试回执必须位于临时配置目录')
  const portrait = process.env.CUTROOM_VERIFY_PORTRAIT === '1'
  const projectPath = portrait
    ? join(stateRoot, 'projects', 'portrait')
    : join(stateRoot, '剪辑验收')
  if (
    portrait &&
    (await realpath(projectPath)) !==
      (await realpath(stateRoot)) + '/projects/portrait'
  )
    throw Error('请使用临时工程副本')
  await mkdir(projectPath, { recursive: true })
  const project = await core.videoProject.open({
    projectPath,
    initialize: !portrait,
  })
  if (portrait) await win.loadURL(win.webContents.getURL())
  const result = await win.webContents.executeJavaScript(`(async () => {
    const waitFor = async (query) => {
      const end = Date.now() + 20000
      while (Date.now() < end) {
        const el = document.querySelector(query)
        if (el) return el
        await new Promise(resolve => setTimeout(resolve, 40))
      }
      throw Error('Cutroom UI timed out: ' + query + ' ' + document.body.innerText.slice(0, 220))
    }
    await waitFor('[data-testid="project-switcher-trigger"]')
    // Decode a frame near the end of every packaged movie, including the
    // locale that this machine would not automatically play.
    for (const [movie, duration] of [['Iris-3s',3],['Journey-30s-zh',30],['Journey-30s-en',30]]) {
      const video = document.createElement('video')
      video.muted = true
      const result = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error(movie + ' timed out ' + video.readyState + ' at ' + video.currentTime)), 9000)
        video.onloadedmetadata = () => { video.currentTime = duration - 0.5 }
        video.onseeked = () => {clearTimeout(timer); resolve([video.duration,video.videoWidth])}
        video.onerror = () => {clearTimeout(timer);reject(Error(movie + ': ' + video.error?.message))}
        video.src = '/launch/' + movie + '.mp4'
      })
      video.removeAttribute('src')
      video.load()
      if (Math.abs(result[0]-duration) > 0.05 || result[1] !== 1920) throw Error('Invalid launch movie ' + movie)
    }
    const bridge = window.emperor
    const version = await bridge.appVersion()
    const retired = ['openPet','browserOpen','terminalSubscribe','captureScreenshot','vaultUnlock']
    if (retired.some(key => key in bridge)) throw Error('retired preload bridge')
    const nodeGlobalsAbsent = typeof window.require === 'undefined' && typeof window.process === 'undefined'
    if (!nodeGlobalsAbsent) throw Error('Node globals visible in renderer')
    return {version, home: true, coreBridge: typeof bridge.invokeCore === 'function' && bridge.sandboxed === true, nodeGlobalsAbsent}
  })()`)
  if (process.env.CUTROOM_VERIFY_PORTRAIT === '1')
    await verifyPortraitPlayback(win, stateRoot)
  const motion =
    process.env.CUTROOM_VERIFY_MOTION_LIBRARY === '1'
      ? await verifyMotionLibrary(win)
      : undefined
  await verifyCanvasCapture()
  const keys = coreOperationKeys()
  const retired =
    /^(git|terminal[s]?|mcp|scheduler|computerUse|executors|delegations|desktopPet|pullRequests|browser)\./
  if (keys.some((key) => retired.test(key)))
    throw new Error('退役接口仍然在正式包注册')
  await writeFile(
    receipt,
    JSON.stringify(
      {
        ...result,
        motion,
        canvasCapture: true,
        operations: keys.length,
        projectId: project.project.projectId,
      },
      null,
      2,
    ),
    { flag: 'wx', mode: 0o600 },
  )
}

// Exercise the real Chromium compositor: the DOM and canvas.getImageData()
// can both report correct pixels while the second CDP capture loses the layer.
async function verifyCanvasCapture() {
  const { nativeImage } = await import('electron')
  const { captionLayout, resolveCaptionStyle } =
    await import('@emperor/core/editing')
  const { motionSurfaces } = await import('./motion-paint-surface')
  const canvas = { width: 1080, height: 1920 }
  const style = resolveCaptionStyle()
  const surface = motionSurfaces.validating
  try {
    const result = await surface.render(
      {
        id: 'canvas-smoke',
        name: 'canvas',
        story: '',
        mode: 'stage',
        version: 1,
        startFrame: 0,
        sourceInFrame: 0,
        durationFrames: 60,
        background: '#ffffff',
        objects: [
          {
            id: 'panel',
            name: 'panel',
            bounds: { x: 0, y: 0, ...canvas },
            html: '<canvas width="1080" height="1920"></canvas>',
            draw: "const c=root.querySelector('canvas').getContext('2d');c.fillStyle='red';c.fillRect(0,0,1080,1920)",
            markers: [{ frame: 1, label: 'canvas' }],
          },
        ],
      },
      1,
      640,
      undefined,
      {
        canvas,
        inspectionCaption: {
          cueId: 'caption',
          style,
          layout: captionLayout('字幕', style, canvas),
        },
      },
    )
    for (const capture of [result.motionOnly, result.png]) {
      if (!capture) throw new Error('Missing motion screenshot')
      const image = nativeImage.createFromBuffer(capture)
      const { width, height } = image.getSize()
      const pixel = image
        .crop({ x: 320, y: 569, width: 1, height: 1 })
        .toBitmap()
      // Chromium captures can use the display profile. The fixture's sRGB
      // red is RGB(234, 51, 35) on Display P3. Allow rounding by one byte.
      const red = [
        [0, 0, 255],
        [35, 51, 234],
      ].some((bgr) => bgr.every((value, i) => Math.abs(value - pixel[i]!) <= 1))
      if (width !== 640 || height !== 1138 || pixel[3] !== 255 || !red)
        throw new Error(
          `Canvas pixels missing from scaled motion capture (${capture === result.motionOnly ? 'motion' : 'captioned'}, ${width}×${height}, BGRA ${[...pixel].join(',')})`,
        )
    }
  } finally {
    surface.close()
  }
}

// Exercise the actual bundled gallery without editing a project.
async function verifyMotionLibrary(win: BrowserWindow) {
  const full = process.env.CUTROOM_VERIFY_MOTION_PORTS === '1'
  return win.webContents.executeJavaScript(`(async () => {
    const full = ${full}
    let current = ''
    const wait = async (read) => {
      const end = Date.now() + 60000
      while (Date.now() < end) {
        const value = read()
        if (value) return value
        await new Promise(resolve => setTimeout(resolve, 40))
      }
      throw Error('Motion library timed out ' + current + ': ' + document.querySelector('[role=alert]')?.textContent)
    }
    const find = selector => wait(() => document.querySelector(selector))
    const input = (el, value) => {
      el.value = value
      el.dispatchEvent(new Event('input', {bubbles:true}))
    }
    const skip = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === '跳过指引')
    skip?.click()
    const trigger = await find('[data-testid="topbar-utility-group"] button')
    trigger.click()
    const search = await find('[data-testid="motion-style-search"]')
    const ports = await window.emperor.listMotionPorts()
    const all = Object.keys(ports)
    const checks = []
    const ids = full ? all : ['A5','L1','V15'].filter(id => ports[id])
    const sheet = document.createElement('canvas')
    sheet.width = 1600
    sheet.height = Math.ceil((ids.length + 2) / 10) * 112
    const ink = sheet.getContext('2d')
    ink.fillStyle = '#19191b'
    ink.fillRect(0, 0, sheet.width, sheet.height)
    ink.fillStyle = '#fff'
    ink.font = '13px monospace'
    for (const [id, keyword, length, samples] of [
      ['MF1', '剪视频', 900, [15, 525, 885]],
      ['MF2', '鱼眼', 60, [0, 15, 59]],
      ...ids.map(id => [id, id, ports[id].frames,
        // G2 deliberately holds still between short glitches at 1.2–1.7 and 3.1–3.3 seconds.
        id === 'G2' ? [15,45,96] : [.16,.51,.84].map(t => Math.floor(t * ports[id].frames))])
    ]) {
      current = id
      input(search, keyword)
      const card = await find('[data-style-option="' + id + '"]')
      card.click()
      const canvas = await find('.preview canvas[data-rendered-id="' + id + '"]')
      document.querySelector('[aria-label="暂停预览"]')?.click()
      const slider = await find('[aria-label="预览进度"]')
      if (+slider.max !== length - 1) throw Error('Incorrect duration ' + id)
      if (ports[id]) {
        await find('canvas[data-style-id="' + id + '"][data-rendered-id="' + id + '"]')
        if (ports[id].audio) {
          const audio = await find('[data-testid="motion-style-detail"] audio')
          await wait(() => audio.readyState >= 1 && audio.duration > 0)
        }
      }
      const sample = document.createElement('canvas')
      sample.width = 96
      sample.height = 54
      const ctx = sample.getContext('2d')
      const frames = new Set()
      for (const n of samples) {
        input(slider, n)
        await wait(() => +canvas.dataset.renderedFrame === n)
        ctx.drawImage(canvas, 0, 0, 96, 54)
        frames.add(sample.toDataURL())
        if (ports[id] && n === samples[2] && frames.size === 1)
          samples.push(0, Math.floor(length / 3), Math.floor(2 * length / 3))
        if (n === samples[1]) {
          const x = (checks.length % 10) * 160, y = Math.floor(checks.length / 10) * 112
          ink.drawImage(canvas, x, y, 160, 90)
          ink.fillText(id, x + 4, y + 105)
        }
      }
      if (frames.size < 2 || (!ports[id] && frames.size !== samples.length)) throw Error('Repeated motion frames ' + id)
      checks.push({id, length, samples, unique: frames.size, audio: !!ports[id]?.audio})
    }
    return {installed: all, checks, sheet: sheet.toDataURL('image/jpeg', .9)}
  })()`)
}

// Optional fixture run in the same disposable profile as the packaged smoke.
// Only the normal renderer controls are used. Never inject a project or a script from disk.
async function verifyPortraitPlayback(win: BrowserWindow, root: string) {
  const result = await win.webContents.executeJavaScript(`(async()=>{
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const test=id=>document.querySelector('[data-testid="'+id+'"]')
 for(let n=0;n<100&&!test('fullscreen-trigger-root');n++)await wait(100)
 const trigger=test('fullscreen-trigger-root')
 if(!trigger)throw Error('No portrait fixture opened '+document.body.innerText.slice(0,260))
 ;[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='跳过指引')?.click()
 trigger.click()
 await wait(700)
 const range=document.querySelector('input[aria-label="播放位置"]')
 if(!range||Number(range.max)<3.6)throw Error('Missing playback control')
 range.value='3.60'
 range.dispatchEvent(new Event('input',{bubbles:true}))
 await wait(1500)
 const preview=test('motion-preview')
 const image=preview?.querySelector('img')
 if(test('single-player-host')?.dataset.mode!=='fullscreen'||!image?.naturalWidth||image.naturalWidth>=image.naturalHeight||preview.innerText.trim()||Math.abs(Number(range.value)-3.6)>0.02)throw Error('Portrait preview did not paint: '+preview?.innerText)
 return {at:Number(range.value),width:image.naturalWidth,height:image.naturalHeight}
 })()`)
  const shot = await win.webContents.capturePage()
  if (shot.isEmpty()) throw Error('Empty portrait capture')
  await writeFile(join(root, 'portrait.png'), shot.toPNG(), {
    flag: 'wx',
    mode: 0o600,
  })
  await writeFile(join(root, 'portrait.json'), JSON.stringify(result), {
    flag: 'wx',
    mode: 0o600,
  })
}
