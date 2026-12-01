import {
  cameraMatrix3d,
  cameraPhase,
  evaluateCameraClip,
  CAMERA_IDENTITY,
  type CameraClip,
} from './camera'
import {
  clipWindowFrame,
  presenterCameraFrame,
  type PictureSize,
} from './camera-render'
import type { MotionScene } from './motion'
import type { PixelRect } from './motion-pip'

type Point = { x: number; y: number }
type Project = (x: number, y: number) => Point
const decimal = (n: number) => String(Number(n.toFixed(6)))

function plane(
  state: typeof CAMERA_IDENTITY,
  width: number,
  height: number,
): Project {
  const m = cameraMatrix3d(state, width, height)
  return (x, y) => {
    const w = x * m[3]! + y * m[7]! + m[15]!
    return {
      x: (x * m[0]! + y * m[4]! + m[12]!) / w,
      y: (x * m[1]! + y * m[5]! + m[13]!) / w,
    }
  }
}

// FFmpeg's perspective filter uses one-based 'on' and clamps samples beyond the source
// edge. A two-pixel transparent gutter makes those outside samples transparent.
function corners(canvas: PictureSize, project: Project): number[] {
  const { width, height } = canvas
  return [
    [-2, -2],
    [width + 2, -2],
    [-2, height + 2],
    [width + 2, height + 2],
  ].flatMap(([x, y]) => {
    const p = project(x!, y!)
    return [p.x + 2, p.y + 2]
  })
}

interface KeyPoint {
  frame: number
  value: number
}

// Track the slopes permitted by every sampled frame since the last keypoint. Finish
// a line as soon as the new endpoint would exceed the 0.035 output-pixel error bound.
class CoordinateCurve {
  private keys: KeyPoint[] = []
  private last: KeyPoint | undefined
  private minSlope = -Infinity
  private maxSlope = Infinity

  add(point: KeyPoint) {
    if (!this.last) this.keys.push(point)
    else {
      let start = this.keys[this.keys.length - 1]!
      let distance = point.frame - start.frame
      let slope = (point.value - start.value) / distance
      if (slope < this.minSlope || slope > this.maxSlope) {
        this.keys.push(this.last)
        start = this.last
        distance = point.frame - start.frame
        slope = (point.value - start.value) / distance
        this.minSlope = -Infinity
        this.maxSlope = Infinity
      }
      this.minSlope = Math.max(this.minSlope, slope - 0.035 / distance)
      this.maxSlope = Math.min(this.maxSlope, slope + 0.035 / distance)
    }
    this.last = point
  }

  expression(frame: string): string {
    const points = this.keys.slice()
    if (this.last && this.last !== points.at(-1)) points.push(this.last)
    function branch(lo: number, hi: number): string {
      const a = points[lo]!,
        b = points[hi]!
      if (lo === hi || (hi === lo + 1 && a.value === b.value))
        return decimal(a.value)
      if (hi === lo + 1) {
        // Express slope as a ratio to retain precision across a multi-hour hold/move.
        return `(${decimal(a.value)}+(${decimal(b.value - a.value)})*(${frame}-${a.frame})/${b.frame - a.frame})`
      }
      const mid = (lo + hi) >>> 1
      return `if(lt(${frame},${points[mid]!.frame}),${branch(lo, mid)},${branch(mid, hi)})`
    }
    return branch(0, points.length - 1)
  }
}

class ProjectionProgram {
  private coords = Array.from({ length: 8 }, () => new CoordinateCurve())
  sample(frame: number, canvas: PictureSize, project: Project) {
    corners(canvas, project).forEach((value, i) =>
      this.coords[i]!.add({ frame, value }),
    )
  }
  warp(
    input: string,
    output: string,
    first: number,
    end: number,
    frame = '(on-1)',
  ) {
    const keys = ['x0', 'y0', 'x1', 'y1', 'x2', 'y2', 'x3', 'y3']
    const values = this.coords.map((c) => c.expression(frame))
    const attrs = values.map((v, i) => `${keys[i]}='${v}'`).join(':')
    const evaluation = values.some((v) => v.includes('on')) ? 'frame' : 'init'
    return `${input}format=yuva444p,pad=iw+4:ih+4:2:2:color=black@0,perspective=${attrs}:sense=destination:eval=${evaluation}:enable='between(n,${first},${end - 1})',crop=iw-4:ih-4:2:2${output}`
  }
}

function windowProgram() {
  return {
    fit: new ProjectionProgram(),
    inside: new ProjectionProgram(),
    window: new ProjectionProgram(),
  }
}
function sampleWindow(
  program: ReturnType<typeof windowProgram>,
  frame: number,
  canvas: PictureSize,
  { crop, state, rect }: ReturnType<typeof clipWindowFrame>,
) {
  const W = canvas.width,
    H = canvas.height
  program.fit.sample(frame, canvas, (x, y) => ({
    x: ((x - crop.x) * W) / crop.width,
    y: ((y - crop.y) * H) / crop.height,
  }))
  const project = plane(state, rect.width, rect.height)
  program.inside.sample(frame, canvas, (x, y) => {
    const p = project((x / W) * rect.width, (y / H) * rect.height)
    return { x: (p.x / rect.width) * W, y: (p.y / rect.height) * H }
  })
  program.window.sample(frame, canvas, (x, y) => ({
    x: rect.x + (x * rect.width) / W,
    y: rect.y + (y * rect.height) / H,
  }))
}

export function appendCameraFilters(
  filters: string[],
  input: string,
  id: string,
  cameras: CameraClip[],
  canvas: PictureSize,
  fps: number,
  duration: number,
  sourceBox?: PixelRect,
): string {
  let last = input
  for (const [i, c] of cameras.entries()) {
    const first = Math.ceil((Math.ceil(c.start * 30 - 1e-7) / 30) * fps - 1e-7)
    const end = Math.min(
      Math.ceil((Math.ceil(c.end * 30 - 1e-7) / 30) * fps - 1e-7),
      Math.ceil(duration * fps),
    )
    if (end <= first) continue
    const program = new ProjectionProgram()
    const window =
      sourceBox && (c.from.window || c.to.window) ? windowProgram() : null
    const firstAuthor = Math.floor((first / fps) * 30 + 1e-7)
    const lastAuthor = Math.floor(((end - 1) / fps) * 30 + 1e-7)
    const phase = cameraPhase(c)
    const secondsAt = (phasePosition: number) =>
      c.start +
      ((phasePosition - phase.start) / (phase.end - phase.start)) *
        (c.end - c.start)
    const holdStart = Math.ceil(secondsAt(phase.enter) * 30)
    const holdEnd = Math.floor(secondsAt(1 - phase.exit) * 30)
    for (let f = firstAuthor; f <= lastAuthor; f++) {
      if (window && sourceBox)
        sampleWindow(
          window,
          f,
          canvas,
          clipWindowFrame(c, f / 30, canvas, sourceBox),
        )
      else {
        const state = evaluateCameraClip(c, f / 30) ?? CAMERA_IDENTITY
        program.sample(f, canvas, plane(state, canvas.width, canvas.height))
      }
      if (f >= holdStart && f < holdEnd - 1)
        f = Math.min(lastAuthor, holdEnd) - 1
    }
    const output = `[${id}warp${i}]`
    const frame = fps === 30 ? '(on-1)' : `floor((on-1)*30/${fps}+0.0000001)`
    if (window) {
      const fit = `[${id}fit${i}]`,
        inside = `[${id}inside${i}]`
      filters.push(
        window.fit.warp(last, fit, first, end, frame),
        window.inside.warp(fit, inside, first, end, frame),
        window.window.warp(inside, output, first, end, frame),
      )
    } else filters.push(program.warp(last, output, first, end, frame))
    last = output
  }
  return last
}

export function appendPresenterCamera(
  filters: string[],
  id: string,
  scene: MotionScene,
  cameras: CameraClip[],
  canvas: PictureSize,
  fps: number,
  pictureAt: (seconds: number) => PixelRect,
  input: string,
  stage: string,
  mask: string,
  bezel: string | null,
) {
  const W = canvas.width,
    H = canvas.height
  const first = Math.ceil((scene.startFrame / 30) * fps - 1e-7)
  const end = Math.ceil(
    ((scene.startFrame + scene.durationFrames) / 30) * fps - 1e-7,
  )
  if (end <= first) {
    filters.push(
      `${input}nullsink`,
      `${mask}nullsink`,
      ...(bezel ? [`${bezel}nullsink`] : []),
    )
    return stage
  }
  const program = windowProgram()
  const commands: string[] = []
  let opacity = 1
  for (let frame = first; frame < end; frame++) {
    const seconds = frame / fps
    const { crop, state, rect, pip } = presenterCameraFrame(
      scene,
      cameras,
      seconds,
      canvas,
      pictureAt(seconds),
    )!
    sampleWindow(program, frame, canvas, { crop, state, rect })
    if (Math.abs(pip.opacity - opacity) >= 0.00001) {
      opacity = pip.opacity
      commands.push(
        `${decimal(Math.max(0, seconds - 0.000001))} colorchannelmixer@${id} aa ${decimal(opacity)}`,
      )
    }
  }
  const label = (suffix: string) => `[${id}${suffix}]`
  filters.push(
    program.fit.warp(input, label('fit'), first, end),
    program.inside.warp(label('fit'), label('inside'), first, end),
  )
  filters.push(
    `${label('inside')}split${label('pixels')}${label('alpha')}`,
    `${label('alpha')}alphaextract${label('sourceAlpha')}`,
    `${mask}scale=${W}:${H},format=gray${label('shape')}`,
    `${label('sourceAlpha')}${label('shape')}blend=all_mode=multiply${label('maskedAlpha')}`,
    `${label('pixels')}${label('maskedAlpha')}alphamerge${label('masked')}`,
  )
  let local = label('masked')
  if (bezel) {
    filters.push(
      `${bezel}scale=${W}:${H},setsar=1${label('frame')}`,
      `${local}${label('frame')}overlay=format=auto${label('framed')}`,
    )
    local = label('framed')
  }
  if (commands.length) {
    filters.push(
      `${local}format=rgba,sendcmd=c='${commands.join(';')}',colorchannelmixer@${id}=aa=1${label('fade')}`,
    )
    local = label('fade')
  }
  filters.push(
    program.window.warp(local, label('window'), first, end),
    `${stage}${label('window')}overlay=enable='between(n,${first},${end - 1})':eof_action=pass${label('composed')}`,
  )
  return label('composed')
}
