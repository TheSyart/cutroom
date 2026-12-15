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
      if (
        width !== 640 ||
        height !== 1138 ||
        pixel.length < 4 ||
        pixel[2]! < 200 ||
        pixel[1]! > 50 ||
        pixel[0]! > 50
      )
        throw new Error('Canvas pixels missing from scaled motion capture')
    }
  } finally {
    surface.close()
  }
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
