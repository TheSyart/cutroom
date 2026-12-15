// Explicit, local execution only. Neither project opening nor MCP calls dispatch
// Python, Swift, arbitrary browser code, package managers or shell commands.
import { createRequire } from 'node:module'
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import {
  mkdir,
  readFile,
  realpath,
  unlink,
  link,
  lstat,
} from 'node:fs/promises'
import { basename, dirname, join, resolve, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { pipeline } from 'node:stream/promises'
import { parseArgs } from 'node:util'
const requireDesktop = createRequire(
  new URL('../desktop/package.json', import.meta.url),
)
async function sha(path) {
  const h = createHash('sha256')
  for await (const bytes of createReadStream(path)) h.update(bytes)
  return h.digest('hex')
}
function ensure(ok, message) {
  if (!ok) throw Error(message)
}
function start(command, args, cwd, signal) {
  const child = spawn(command, args, {
    cwd,
    signal,
    stdio: ['pipe', 'pipe', 'pipe'],
    shell: false,
  })
  let stderr = ''
  child.stderr.on('data', (c) => {
    stderr = (stderr + c).slice(-2800)
  })
  const done = once(child, 'close').then(([code]) =>
    ensure(!code && code !== null, basename(command) + ' failed ' + stderr),
  )
  done.catch(() => {})
  child.stdin.on('error', () => {})
  return { child, done }
}
function frame(t, fps) {
  return Math.ceil(t * fps - 1e-7)
}
async function encode(input, kind, output, signal) {
  const { directory, width, height, fps, first, last, audio } = input
  const source =
    kind === 'web'
      ? ['-f', 'image2pipe', '-vcodec', 'png']
      : ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', width + 'x' + height]
  const audioIn = audio
    ? [
        '-ss',
        String(first / fps),
        '-t',
        String((last - first) / fps),
        '-protocol_whitelist',
        'file,pipe',
        '-i',
        audio,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-c:a',
        'aac',
        '-b:a',
        '256k',
      ]
    : []
  const ff = start(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-nostdin',
      '-n',
      ...source,
      '-r',
      String(fps),
      '-i',
      'pipe:0',
      ...audioIn,
      '-vf',
      'scale=' +
        width +
        ':' +
        height +
        ':out_color_matrix=bt709,format=yuv420p',
      '-colorspace',
      'bt709',
      '-color_trc',
      'bt709',
      '-color_primaries',
      'bt709',
      '-c:v',
      'libx264',
      '-crf',
      '16',
      '-preset',
      'fast',
      '-movflags',
      'faststart',
      output,
    ],
    directory,
    signal,
  )
  ff.child.stdout.resume()
  return ff
}
async function web(input, output, signal) {
  const { chromium } = requireDesktop('playwright-core')
  const { files, entry, width, height, first, last, fps, engine } = input
  ensure(
    /\.html?$/i.test(entry),
    'Browser entry must be a registered HTML file exposing window.renderAt(seconds, frame)',
  )
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    chromiumSandbox: true,
    args: [
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
    ],
  })
  const abort = () => {
    void browser.close()
  }
  signal.addEventListener('abort', abort, { once: true })
  try {
    const ctx = await browser.newContext({
      viewport: { width, height },
      serviceWorkers: 'block',
      acceptDownloads: false,
    })
    const origin = 'https://cutroom.invalid'
    const errors = []
    await ctx.route('**/*', async (r) => {
      const url = new URL(r.request().url())
      const key = decodeURIComponent(url.pathname.slice(1))
      if (url.origin !== origin || !files.has(key)) {
        errors.push(key)
        return r.abort()
      }
      const type = {
        '.mjs': 'text/javascript',
        '.js': 'text/javascript',
        '.html': 'text/html',
        '.json': 'application/json',
      }[extname(key)]
      return r.fulfill({
        path: files.get(key),
        contentType: type,
        headers: {
          'Content-Security-Policy':
            "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; frame-src 'none'; worker-src 'none'",
        },
      })
    })
    await ctx.routeWebSocket('**/*', (socket) => socket.close())
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(origin + '/' + entry)
    const tree = await page.evaluate(async () => {
      await window.ready
      await document.fonts.ready
      if (typeof window.renderAt !== 'function')
        throw Error('missing window.renderAt')
      const objects = []
      window.cutroomScene?.traverse?.((o) =>
        objects.push({
          name: o.name,
          type: o.type,
          parent: o.parent?.name,
          material: o.material?.name,
          texture: o.material?.map?.name,
          instances: o.count,
        }),
      )
      return objects
    })
    ensure(!errors.length, errors.join(', '))
    const ff = await encode(input, 'web', output, signal)
    async function* pictures() {
      for (let i = first; i < last; i++) {
        signal.throwIfAborted()
        const png = await page.evaluate(
          async ([time, n]) => {
            const c = await window.renderAt(time, n)
            if (c?.toDataURL) return c.toDataURL('image/png').split(',')[1]
            return null
          },
          [i / fps, i],
        )
        ensure(!errors.length, errors.join(', '))
        yield png
          ? Buffer.from(png, 'base64')
          : await page.screenshot({ type: 'png' })
      }
    }
    await Promise.all([
      pipeline(pictures(), ff.child.stdin, { signal }),
      ff.done,
    ])
    return { engine, objects: tree }
  } finally {
    signal.removeEventListener('abort', abort)
    await browser.close()
  }
}
async function metal(input, output, signal) {
  const { files, entry, width, height, first, last, fps, directory, python } =
    input
  ensure(
    process.platform === 'darwin' &&
      width === height * 2 &&
      Number.isInteger(first / fps) &&
      Number.isInteger(last / fps),
    'Lens requires Metal and a 2:1 whole-second selection',
  )
  const swift = files.get('source/Lens.swift')
  ensure(
    swift && entry === 'source/director.py' && python,
    'Missing Swift Lens, Python director or runtime',
  )
  const lens = join(directory, 'build', 'lens')
  await mkdir(join(directory, 'build'), { recursive: true })
  await mkdir(join(directory, 'qa'), { recursive: true })
  ensure(
    !(await lstat(lens).catch(() => null)),
    'Checkout already built; use a new working copy',
  )
  const compile = start('swiftc', ['-O', swift, '-o', lens], directory, signal)
  compile.child.stdin.end()
  compile.child.stdout.resume()
  await compile.done
  const draw = start(
    python,
    [
      '-B',
      files.get(entry),
      String(width),
      String(fps),
      String(first / fps),
      String(last / fps),
    ],
    directory,
    signal,
  )
  draw.child.stdin.end()
  const ff = await encode(input, 'metal', output, signal)
  await Promise.all([
    pipeline(draw.child.stdout, ff.child.stdin, { signal }),
    draw.done,
    ff.done,
  ])
  return {
    engine: 'swift-metal',
    camera: 'qa/camera-' + width + '.json',
    binary: await sha(lens),
  }
}
export async function renderTake(options) {
  const { version, sourceId, signal, audio, python } = options
  const directory = await realpath(options.directory)
  const root = dirname(dirname(directory))
  ensure(
    /^take-[a-f0-9-]+$/.test(basename(directory)) &&
      basename(dirname(directory)) === 'production',
    'Select the exact checkout',
  )
  const timeline = JSON.parse(
    await readFile(join(root, 'timeline.json'), 'utf8'),
  )
  const s = timeline.production?.sources.find((s) => s.id === sourceId)
  const v = s?.versions.find((t) => t.id === version)
  ensure(
    v &&
      createHash('sha256')
        .update(JSON.stringify([v.files, v.bindings]))
        .digest('hex') === version,
    'Unrecognized source version',
  )
  const files = new Map()
  const verify = async () => {
    for (const f of v.files) {
      const path = resolve(directory, f.path)
      ensure(
        path.startsWith(directory + '/') &&
          (await realpath(path)) === path &&
          (await sha(path)) === f.sha256,
        'Changed input ' + f.path,
      )
      files.set(f.path, path)
    }
  }
  await verify()
  const { entry, engine, fps } = s
  const width = Number(options.width),
    height = Number(options.height),
    first = frame(Number(options.start), fps),
    last = frame(Number(options.end), fps)
  ensure(
    files.has(entry) &&
      (!audio || files.has(audio)) &&
      first >= 0 &&
      last > first &&
      last <= fps * 86400 &&
      [width, height].every((n) => n >= 2 && n <= 8192 && n % 2 === 0),
    'Check dimensions, selection, entry and audio',
  )
  const input = {
    directory,
    files,
    entry,
    engine,
    width,
    height,
    fps,
    first,
    last,
    audio: files.get(audio),
    python,
  }
  const output = join(directory, 'take.mp4'),
    tmp = join(directory, randomUUID() + '.mp4')
  const stop = new AbortController()
  const life = AbortSignal.any([
    stop.signal,
    AbortSignal.timeout(900000),
    ...(signal ? [signal] : []),
  ])
  try {
    let proof
    if (['web', 'three'].includes(engine)) proof = await web(input, tmp, life)
    else if (engine === 'swift-metal') proof = await metal(input, tmp, life)
    else throw Error('Use the configured renderer for ' + engine)
    life.throwIfAborted()
    await verify()
    const check = start(
      'ffprobe',
      [
        '-v',
        'error',
        '-count_frames',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=nb_read_frames',
        '-of',
        'csv=p=0',
        tmp,
      ],
      directory,
      life,
    )
    let frames = ''
    check.child.stdout.on('data', (b) => (frames += b))
    check.child.stdin.end()
    await check.done
    ensure(Number(frames.trim()) === last - first, 'Incomplete frame range')
    const sha256 = await sha(tmp)
    life.throwIfAborted()
    await link(tmp, output)
    return {
      version,
      sourceId,
      first,
      last,
      fps,
      frames: last - first,
      output,
      sha256,
      proof,
    }
  } finally {
    stop.abort()
    await unlink(tmp).catch(() => {})
  }
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const { values } = parseArgs({
    options: Object.fromEntries(
      [
        'directory',
        'sourceId',
        'version',
        'width',
        'height',
        'start',
        'end',
        'audio',
        'python',
      ].map((name) => [name, { type: 'string' }]),
    ),
  })
  const stop = new AbortController()
  for (const event of ['SIGINT', 'SIGTERM'])
    process.once(event, () => stop.abort())
  const result = await renderTake({ ...values, signal: stop.signal })
  console.log(JSON.stringify(result))
}
