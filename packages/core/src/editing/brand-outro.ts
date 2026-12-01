import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { BRAND_OUTRO_SECONDS } from './export-presets'

// The desktop host supplies the unpacked resource directory. Direct Core users
// resolve the same two offline plates relative to src/editing or dist/editing.
export function brandOutroGraph(
  width: number,
  height: number,
  fps: number,
  firstInput: number,
  directory = fileURLToPath(
    new URL('../../../../assets/brand/outro/', import.meta.url),
  ),
) {
  const shortEdge = Math.min(width, height)
  const markWidth = Math.round((shortEdge * 0.205) / 2) * 2
  const creditWidth = Math.round((shortEdge * 0.49) / 2) * 2
  const center = height / 2
  const rise = Math.max(2, Math.round(shortEdge * 0.016))
  // A single decoded PNG supplies every frame of each layer. The credited
  // lettering is raster artwork, so font availability never changes the cut.
  const layer = (
    input: number,
    layerWidth: number,
    start: number,
    fade: number,
  ) =>
    `[${input}:v]scale=${layerWidth}:-2:flags=lanczos,format=rgba,loop=loop=-1:size=1:start=0,trim=end_frame=${fps * BRAND_OUTRO_SECONDS},setpts=N/(${fps}*TB),fade=in:st=${start}:d=${fade}:alpha=1`
  const markTop = Math.round(center - shortEdge * 0.143)
  const creditTop = Math.round(center + shortEdge * 0.061)
  // Follow the actual film from its upper-right tip around the bend to the
  // lower-right tail. The two sides of the fold open before the lettering lands.
  const unfold = `pow(1-clip(on/${fps * 0.7},0,1),2)`
  const perspective = `perspective=sense=destination:eval=frame:x0='W*0.39*${unfold}':y0='H*0.18*${unfold}':x1='W*(1-0.12*${unfold})':y1=0:x2='W*0.39*${unfold}':y2='H*(1-0.18*${unfold})':x3=W:y3=H`
  const alongFilm = 'mod(2*PI-0.27-atan2(Y/H-0.46,X/W-0.58),2*PI)/(2*PI)'
  const reveal = `geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*clip((T/0.72-(${alongFilm}))*24,0,1)'`
  const easedY = (top: number, start: number, duration: number) =>
    `'${top}+${rise}*pow(1-clip((t-${start})/${duration},0,1),3)'`
  return {
    inputs: ['film-c.png', 'credit-zh.png'].flatMap((name) => [
      '-f',
      'image2',
      '-pattern_type',
      'none',
      '-framerate',
      String(fps),
      '-protocol_whitelist',
      'file,pipe',
      '-i',
      join(directory, name),
    ]),
    filters: [
      `color=c=0x242220:s=${width}x${height}:r=${fps}:d=${BRAND_OUTRO_SECONDS}[outrobg]`,
      `${layer(firstInput, markWidth, 0, 0.12)},${reveal},${perspective},format=rgba[outromark]`,
      `${layer(firstInput + 1, creditWidth, 0.55, 0.32)}[outrocredit]`,
      `[outrobg][outromark]overlay=x=(W-w)/2:y=${easedY(markTop, 0, 0.44)}[outrosymbol]`,
      `[outrosymbol][outrocredit]overlay=x=(W-w)/2:y=${easedY(creditTop, 0.55, 0.36)},setsar=1,format=yuv420p[outro]`,
    ],
  }
}
