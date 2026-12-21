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
      ? await verifyMotionLibrary(win, stateRoot)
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

// Isolated packaged QA only. Capture the visible compositor output for
// comparison; no captured pixels are ever returned to a gallery renderer.
async function verifyMotionLibrary(win: BrowserWindow, root: string) {
  const { projectCaptureCount } = await import('./motion-port')
  const before = projectCaptureCount()
  win.setContentSize(1320, 860)
  win.webContents.setBackgroundThrottling(false)
  const { nativeImage } = await import('electron')
  const { recipes, recipeFrames } =
    await import('../../../packages/core/src/editing/reuse/recipe')
  const { portFor } =
    await import('../../../packages/core/src/editing/reuse/ports')
  const full = process.env.CUTROOM_VERIFY_MOTION_PORTS === '1'
  const run = (body: string) =>
    win.webContents.executeJavaScript(`(async()=>{
 const wait=async fn=>{
 const until=performance.now()+60000
 do{const value=fn();if(value)return value;await new Promise(r=>setTimeout(r,16))}while(performance.now()<until)
 throw Error("预览未就绪 "+document.querySelector('.notice')?.textContent)
 }
 const find=s=>wait(()=>document.querySelector(s))
 const input=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}
 const frame=()=>new Promise(requestAnimationFrame)
 const category=async name=>{
   ;(await find('[data-testid="topbar-utility-group"] button[aria-label*="创作库"]')).click()
   ;(await wait(()=>[...document.querySelectorAll('.cr-creative nav button')].find(b=>b.textContent.trim()===name))).click()
 }
 ${body}
 })()`)
  // Check playback AND seeking inside app://. A file can start normally while
  // a missing Range response silently makes the progress control unusable.
  const shots = await run(`
 ;[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='跳过指引')?.click()
 await category('镜头')
 await find('.shot-screen video')
 const cards = [...document.querySelectorAll('.cr-creative .card[data-id]')]
 const shots = []
 for (const card of cards) {
   const id = card.dataset.id
   card.click()
   const video = await wait(() => {
     const el = document.querySelector('.shot-screen video')
     return el?.currentSrc.endsWith('/' + id + '.mp4') && el.readyState >= 2 && el
   })
   if (video.videoWidth !== 1280 || video.videoHeight !== 720 || video.duration !== 5)
     throw Error('白模预览尺寸或时长错误 ' + id)
   await video.play()
   await wait(() => video.currentTime > .05)
   video.pause()
   input(await find('.shot-controls input[aria-label="预览进度"]'), .64)
   await wait(() => !video.seeking && video.readyState >= 2 && Math.abs(video.currentTime - 3.2) < .1)
   if (!!document.querySelector('[data-testid=shot-diagram]') !== (Number(id.slice(3)) <= 15))
     throw Error('机位轨迹显示错误 ' + id)
   shots.push({ id, at: video.currentTime, duration: video.duration })
 }
 ;(await find('button[aria-label="关闭目录"]')).click()
 await wait(() => !document.querySelector('.cr-creative'))
 return shots
 `)
  const installed: string[] = await run(`
 await category('动效')
 ;(await wait(()=>[...document.querySelectorAll('.cr-creative button')].find(b=>b.textContent.trim()==='浏览系列'))).click()
 await find('[data-testid=motion-style-search]')
 await wait(()=>document.querySelectorAll('[data-style-option]').length===337)
 return Object.entries(await window.emperor.listMotionPorts()).filter(([,r])=>!r.unavailable).map(([id])=>id)
 `)
  const ids = full
    ? [...recipes.keys()]
    : ['EV1', 'EV2', 'MF1', 'MF2', 'K1', 'M3D2', 'V3', 'L1', 'L6', 'L15']
  const checks = []
  const width = 1600,
    height = Math.ceil(ids.length / 10) * 112
  const pixels = Buffer.alloc(width * height * 4, 255)
  const labels: string[] = []
  for (const id of ids) {
    const spec = portFor(id),
      length = recipeFrames(id),
      index = checks.length
    const mode = spec ? 'port' : 'native'
    const start = Date.now()
    try {
      const init = `const id=${JSON.stringify(id)},mode='${mode}'
 const surface=async root=>{
 const box=await find(root+' .motion-surface[data-rendered-id="'+id+'"]')
 if(box.dataset.mode!==mode)throw Error('渲染来源错误 '+id)
 if(mode==='port'&&box.querySelector('iframe')?.src!=='app://'+id.toLowerCase()+'.motion.local/index.html?paused')throw Error('来源不一致 '+id)
 return box
 }`
      await run(
        init +
          `
 input(await find('[data-testid=motion-style-search]'),id)
 const card=await find('[data-style-option="'+id+'"]')
 const box=await surface('.cr-detail-scroll')
 const slider=await find('.cr-detail-scroll [aria-label=预览进度]')
 if(+slider.max!==${length - 1})throw Error('时长错误')
 document.querySelector('.cr-detail-scroll [aria-label=播放预览]')?.click()
 const f=box.dataset.renderedFrame
 await wait(()=>box.dataset.renderedFrame!==f)
 ;(await find('.cr-detail-scroll [aria-label=暂停预览]')).click()
 if(${!!spec?.audio})await wait(()=>document.querySelector('.cr-detail-scroll audio')?.duration>0)
 if(id==='L1'&&mode==='port'){
 const audio=await find('.cr-detail-scroll audio')
 audio.volume=0
 ;(await find('.cr-detail-scroll [aria-label=开启声音]')).click()
 ;(await find('.cr-detail-scroll [aria-label=播放预览]')).click()
 await wait(()=>!audio.muted&&!audio.paused&&audio.currentTime>.2)
 ;(await find('.cr-detail-scroll [aria-label=静音]')).click()
 ;(await find('.cr-detail-scroll [aria-label=暂停预览]')).click()
 await wait(()=>audio.paused)
 }
 `,
      )
      const opened = Date.now() - start
      const samples =
        id === 'G2'
          ? [15, 45, 96]
          : [0.16, 0.51, 0.84].map((t) => Math.floor(t * length))
      const unique = new Set<string>()
      for (const n of samples) {
        const rect = await run(
          init +
            `
 const box=await surface('.cr-detail-scroll')
 input(await find('.cr-detail-scroll [aria-label=预览进度]'),${n})
 await wait(()=>+box.dataset.renderedFrame===${n})
 await frame();await frame()
 const {x,y,width,height}=box.getBoundingClientRect()
 return {x:Math.round(x),y:Math.round(y),width:Math.floor(width),height:Math.floor(height)}
 `,
        )
        if (!rect.width || !rect.height)
          throw Error('预览不可见 ' + JSON.stringify(rect))
        const shot = await win.webContents.capturePage(rect)
        if (shot.isEmpty()) throw Error('窗口采样为空')
        const img = shot
          .resize({ width: 160, height: 90 })
          .toBitmap({ scaleFactor: 1 })
        if (img.length !== 160 * 90 * 4)
          throw Error('样本尺寸异常 ' + img.length)
        unique.add(img.toString('base64'))
        if (n === samples[1]) {
          const x = (index % 10) * 160,
            y = Math.floor(index / 10) * 112
          for (let row = 0; row < 90; row++)
            img.copy(
              pixels,
              ((row + y) * width + x) * 4,
              row * 640,
              (row + 1) * 640,
            )
          labels.push(id)
        }
        if (n === samples[2] && unique.size === 1)
          samples.push(0, Math.floor(length / 3), Math.floor((2 * length) / 3))
      }
      if (unique.size < 2) throw Error('重复画面')

      const views = await run(
        init +
          `
 const card=await find('[data-style-option="'+id+'"]')
 card.dispatchEvent(new MouseEvent('mouseenter'))
 const hover=await surface('.hover-preview')
 const before=hover.dataset.renderedFrame
 await wait(()=>hover.dataset.renderedFrame!==before)
 card.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))
 const big=await surface('.motion-full')
 const slider=await find('.motion-full [aria-label=预览进度]')
 const target=Math.floor(${length}*.28)
 input(slider,target)
 await wait(()=>+big.dataset.renderedFrame===target)
 ;(await find('.motion-full [aria-label=退出全屏]')).click()
 const detail=await surface('.cr-detail-scroll')
 await wait(()=>+detail.dataset.renderedFrame===target&&!document.querySelector('dialog.motion-full'))
 return ['detail','hover','fullscreen']
 `,
      )
      checks.push({
        id,
        mode,
        length,
        samples,
        unique: unique.size,
        audio: !!spec?.audio,
        views,
        opened,
        ms: Date.now() - start,
        version: recipes.get(id)?.version,
        digest: spec?.digest,
      })
      if (full && index % 10 === 0)
        await writeFile(
          join(root, 'progress.json'),
          JSON.stringify({ id, count: checks.length }),
          { mode: 0o600 },
        )
    } catch (error) {
      await writeFile(
        join(root, 'interrupted.json'),
        JSON.stringify({ id, checks }),
        { mode: 0o600 },
      )
      throw Error('动效 ' + id + ' ' + String(error))
    }
  }
  const source = nativeImage
    .createFromBitmap(pixels, { width, height })
    .toJPEG(92)
  const sheet = await run(`
 const img=new Image()
 img.src='data:image/jpeg;base64,${source.toString('base64')}'
 await img.decode()
 const c=document.createElement('canvas')
 c.width=img.width;c.height=img.height
 const g=c.getContext('2d')
 g.drawImage(img,0,0);g.font='13px monospace'
 ;${JSON.stringify(labels)}.forEach((id,i)=>g.fillText(id,(i%10)*160+5,Math.floor(i/10)*112+105))
 return c.toDataURL('image/jpeg',.93)
 `)
  const galleryCaptures = projectCaptureCount() - before
  if (galleryCaptures) throw Error('动效库错误调用工程截图')
  return { installed, checks, sheet, galleryCaptures, shots }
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
