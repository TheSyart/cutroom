import {
  copyFile,
  lstat,
  mkdir,
  readFile,
  realpath,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { extname, isAbsolute, join } from 'node:path'
import { z } from 'zod'
import { fail } from '../review/tasks'
import {
  checkedInput,
  descriptor,
  hostRun,
  hostTool,
  renderInStage,
  type EngineInput,
  type EngineSource,
} from './render-host'

const id = z.string().regex(/^[a-zA-Z0-9-]{1,96}$/)
const color = z.string().regex(/^#[a-f0-9]{6}$/i)
const frame = z.number().int().nonnegative().max(20_736_000)
const coordinate = z.number().min(-32768).max(32768)
const layer = z.strictObject({
  id,
  parent: id.optional(),
  from: frame,
  durationFrames: frame.positive(),
  x: coordinate,
  y: coordinate,
  dx: coordinate.optional(),
  dy: coordinate.optional(),
  width: frame.positive().max(8192),
  height: frame.positive().max(8192),
  background: color.optional(),
  color: color.optional(),
  text: z.string().max(4096).optional(),
  fontSize: frame.min(1).max(1024).optional(),
  image: z.string().optional(),
  audio: z.string().optional(),
})
const format = z.strictObject({
  schemaVersion: z.literal(1),
  remotionVersion: z.string().regex(/^4\.0\.\d+$/),
  composition: id,
  durationFrames: frame.positive(),
  fps: z.number().int().positive().max(240),
  width: frame.positive().max(8192),
  height: frame.positive().max(8192),
  font: z.string().optional(),
  background: color,
  layers: z.array(layer).min(1).max(2048),
})

// The runtime is configured on the host. A source package can never choose a
// binary, a webpack configuration or a Node dependency to import.
async function runtime() {
  const root = process.env.CUTROOM_REMOTION_ROOT
  if (!root || !isAbsolute(root))
    return fail(
      '未配置受信任的本地 Remotion 工具目录。',
      'production_engine_missing',
    )
  const modules = await realpath(join(root, 'node_modules'))
  const versions = await Promise.all(
    [
      'remotion',
      '@remotion/renderer',
      '@remotion/cli',
      '@remotion/bundler',
    ].map(async (p) =>
      z
        .string()
        .regex(/^4\.0\.\d+$/)
        .parse(
          JSON.parse(await readFile(join(modules, p, 'package.json'), 'utf8'))
            .version,
        ),
    ),
  )
  if (new Set(versions).size !== 1) fail('Remotion 组件版本不一致。')
  const platform =
    process.platform === 'darwin'
      ? 'mac'
      : process.platform === 'linux'
        ? 'linux'
        : 'win'
  const arch = process.arch === 'arm64' ? 'arm64' : 'x64'
  const shell = join(
    modules,
    '.remotion',
    'chrome-headless-shell',
    platform + '-' + arch,
    'chrome-headless-shell-' + platform + '-' + arch,
    'chrome-headless-shell',
  )
  if (
    !(await lstat(shell).then(
      (s) => s.isFile(),
      () => false,
    ))
  )
    fail('当前 Remotion 工具缺少本地配套浏览器。', 'production_engine_missing')
  return {
    modules,
    version: versions[0]!,
    node: hostTool('node'),
    cli: join(modules, '@remotion/cli/remotion-cli.js'),
  }
}
export async function probeRemotion() {
  try {
    const { version } = await runtime()
    return { available: true, version }
  } catch (error) {
    return { available: false, reason: String(error) }
  }
}

export async function readRemotion(input: EngineSource) {
  input.signal?.throwIfAborted()
  const root = await realpath(input.directory)
  const data = await descriptor(await checkedInput(root, input.entry), format)
  const index = new Map(data.layers.map((l) => [l.id, l]))
  if (index.size !== data.layers.length) fail('组合实例 ID 重复。')
  const sequences = data.layers.map((l) => {
    let start = l.from
    let parent = l.parent
    const duration = data.durationFrames
    const seen = new Set([l.id])
    while (parent) {
      const ancestor = index.get(parent)
      if (!ancestor || seen.has(parent) || seen.size > 32)
        return fail('组合父级缺失、过深或包含循环。')
      if (start + l.durationFrames > ancestor.durationFrames)
        fail('子序列超出了父级。')
      seen.add(parent)
      start += ancestor.from
      parent = ancestor.parent
    }
    if (start + l.durationFrames > duration) fail('序列超出了组合。')
    return {
      id: l.id,
      parent: l.parent,
      startFrame: start,
      endFrame: start + l.durationFrames,
      localStart: l.from,
    }
  })
  for (const file of [
    data.font,
    ...data.layers.flatMap((l) => [l.image, l.audio]),
  ])
    if (file) await checkedInput(root, file)
  return { data, sequences }
}

// Fixed audited template. All project data enters through JSON props. In
// particular, no source JS/TS, package scripts, config files or plugins run.
const template = `
import React from "react";
import {AbsoluteFill,Audio,Composition,Img,Sequence,registerRoot,staticFile,useCurrentFrame,getInputProps,delayRender,continueRender,cancelRender} from "remotion";
const p=getInputProps();
if(p.font){
  const h=delayRender('Cutroom font');
  new FontFace('Production','url('+staticFile(p.font)+')').load().then(face=>{document.fonts.add(face);continueRender(h)}).catch(cancelRender);
}
function Layer({node}){
  const f=useCurrentFrame();
  const t=Math.min(1,f/Math.max(1,node.durationFrames-1));
  return <div style={{position:'absolute',left:node.x+(node.dx||0)*t,top:node.y+(node.dy||0)*t,width:node.width,height:node.height,background:node.background,color:node.color,fontSize:node.fontSize||32}}>
    {node.image?<Img src={staticFile(node.image)} style={{width:'100%',height:'100%',objectFit:'contain'}}/>:null}
    {node.audio?<Audio src={staticFile(node.audio)}/>:null}
    {node.text}
    {children(node.id)}
  </div>;
}
function children(parent){
 return p.layers.filter(node=>node.parent===parent).map(node=><Sequence key={node.id} name={node.id} from={node.from} durationInFrames={node.durationFrames} layout="none"><Layer node={node}/></Sequence>);
}
const Film=()=> <AbsoluteFill style={{background:p.background,fontFamily:p.font?'Production':'sans-serif'}}>{children(undefined)}</AbsoluteFill>;
registerRoot(()=> <Composition id={p.composition} component={Film} width={p.width} height={p.height} fps={p.fps} durationInFrames={p.durationFrames}/>);
`

export async function renderRemotion(input: EngineInput) {
  const { data, sequences } = await readRemotion(input)
  const runtimeInfo = await runtime()
  if (data.remotionVersion !== runtimeInfo.version)
    fail('本机 Remotion 与组合锁定版本不一致。')
  if (
    (input.composition && input.composition !== data.composition) ||
    input.fps !== data.fps ||
    input.width * data.height !== input.height * data.width
  )
    fail('组合 ID、帧率或画面比例与来源不一致。')
  const root = await realpath(input.directory)
  return renderInStage(input, async (work, first, end) => {
    if (end > data.durationFrames) fail('指定区间超出组合。')
    await symlink(runtimeInfo.modules, join(work, 'node_modules'), 'dir')
    await mkdir(join(work, 'public'))
    const media = new Map<string, string>()
    const add = async (file: string, allowed: RegExp) => {
      const ext = extname(file).toLowerCase()
      if (!allowed.test(ext)) return fail('不支持该组合素材格式。')
      const prior = media.get(file)
      if (prior) return prior
      const name = String(media.size) + ext
      await copyFile(await checkedInput(root, file), join(work, 'public', name))
      media.set(file, name)
      return name
    }
    for (const l of data.layers) {
      if (l.image) l.image = await add(l.image, /^\.(jpe?g|png|webp)$/)
      if (l.audio) l.audio = await add(l.audio, /^\.(wav|mp3|m4a)$/)
    }
    if (data.font) data.font = await add(data.font, /^\.(ttf|otf|woff2?)$/)
    await writeFile(
      join(work, 'package.json'),
      JSON.stringify({
        private: true,
        dependencies: { remotion: runtimeInfo.version },
      }),
    )
    await writeFile(join(work, 'index.jsx'), template)
    await writeFile(join(work, 'props.json'), JSON.stringify(data))
    const hasSound = data.layers.some((l) => l.audio)
    await hostRun(
      runtimeInfo.node,
      [
        runtimeInfo.cli,
        'render',
        'index.jsx',
        data.composition,
        hasSound ? 'intermediate.mov' : 'result.mp4',
        ...(hasSound ? ['--codec=h264', '--audio-codec=pcm-16'] : []),
        '--props=props.json',
        '--frames=' + first + '-' + (end - 1),
        '--scale=' + input.width / data.width,
        '--concurrency=1',
        '--disable-webpack-cache',
        '--is-production=false',
      ],
      work,
      input.signal,
    )
    // AAC padding can make a two-second take appear to last 2.048s. Encode
    // from PCM once and cut the edit list on the exact video boundary.
    if (hasSound) {
      const seconds = String((end - first) / input.fps)
      await hostRun(
        hostTool('ffmpeg'),
        [
          '-nostdin',
          '-v',
          'error',
          '-i',
          'intermediate.mov',
          '-map',
          '0:v:0',
          '-map',
          '0:a:0?',
          '-c:v',
          'copy',
          // Preserve B-frame presentation order while eliminating fractional
          // packet durations introduced by the intermediate container.
          '-video_track_timescale',
          String(input.fps * 1000),
          '-bsf:v',
          `setts=pts=round(PTS*TB*${input.fps})*1000:dts=round(DTS*TB*${input.fps})*1000:duration=1000:time_base=1/${input.fps * 1000}`,
          '-c:a',
          'aac',
          '-b:a',
          '256k',
          '-af',
          'apad,atrim=duration=' + seconds,
          '-movflags',
          '+faststart',
          'result.mp4',
        ],
        work,
        input.signal,
      )
    }
    return {
      engine: 'remotion',
      version: runtimeInfo.version,
      composition: data.composition,
      sequences,
    }
  })
}
