import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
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

const field = z.enum(['location', 'rotation_euler', 'scale'])
const edit = z.strictObject({
  object: z.string().min(1).max(128),
  property: field,
  axis: z.number().int().min(0).max(2),
  frame: z.number().int(),
  before: z.number(),
  after: z.number().min(-1e6).max(1e6),
})
const format = z.strictObject({
  schemaVersion: z.literal(1),
  blend: z.string().regex(/\.blend$/i),
  version: z
    .string()
    .regex(/^\d+\.\d+\.\d+$/)
    .optional(),
  changes: z.array(edit).max(512),
  audio: z
    .string()
    .regex(/\.(wav|mp3|m4a)$/i)
    .optional(),
})
const info = z.object({
  version: z.string(),
  scene: z.string(),
  camera: z.string().nullable(),
  first: z.number(),
  last: z.number(),
  fps: z.number(),
  color: z.string(),
  alpha: z.boolean(),
  objects: z.array(
    z.object({
      name: z.string(),
      type: z.string(),
      parent: z.string().nullable(),
    }),
  ),
  curves: z.array(
    z.object({
      object: z.string(),
      property: z.string(),
      axis: z.number(),
      keys: z.array(z.tuple([z.number(), z.number()])),
    }),
  ),
  dependencies: z.array(
    z.object({
      path: z.string(),
      owners: z.array(z.string()),
      available: z.boolean(),
    }),
  ),
})
const safeFlags = [
  '--background',
  '--factory-startup',
  '--offline-mode',
  '--disable-autoexec',
  '--python-exit-code',
  '1',
]
export async function probeBlender() {
  try {
    const text = await hostRun(hostTool('blender'), ['--version'], tmpdir())
    const version = /Blender (\d+\.\d+\.\d+)/.exec(text)?.[1]
    if (!version) fail('无法识别 Blender 版本。')
    return { available: true, version }
  } catch (error) {
    return { available: false, reason: String(error) }
  }
}

// Only this host program is executed. Blend scripts, project Python, startup
// preferences, external libraries, drivers and compositor outputs are disabled.
const program = String.raw`
import bpy, json, os, pathlib
P=pathlib.Path
cfg=json.loads(P("request.json").read_text())
root=P(cfg["root"]).resolve()
work=P.cwd()
bpy.ops.wm.open_mainfile(filepath=cfg["file"],load_ui=False,use_scripts=False)
scene=bpy.context.scene
version=".".join(str(n) for n in bpy.app.version)
if cfg.get("version") and cfg["version"]!=version: raise ValueError("Blender version mismatch")
if bpy.data.libraries or bpy.data.texts:
    raise ValueError("Linked libraries and scripts are not supported")
deps=[]
def dependency(item, owners):
    if getattr(item,'packed_file',None): return
    raw=item.filepath
    if not raw or raw=="<builtin>": return
    path=P(bpy.path.abspath(raw)).absolute()
    safe=path.resolve().is_relative_to(root) and path.resolve()==path
    deps.append(dict(path=raw,owners=owners,available=safe and path.is_file()))
for image in bpy.data.images:
    if image.source in ("GENERATED","VIEWER"): continue
    if image.source!="FILE": raise ValueError("Unsupported image sequence or movie")
    owners=[obj.name for obj in scene.objects for slot in obj.material_slots if slot.material and slot.material.node_tree and any(getattr(n,"image",None)==image for n in slot.material.node_tree.nodes)]
    dependency(image,owners)
for font in bpy.data.fonts: dependency(font,[o.name for o in scene.objects if getattr(o.data,"font",None)==font])
if bpy.data.movieclips or bpy.data.volumes or bpy.data.cache_files or bpy.data.sounds: raise ValueError("Unsupported external media. Use an audio sidecar.")
for group in [bpy.data.objects,bpy.data.materials,bpy.data.scenes,bpy.data.cameras,bpy.data.worlds,bpy.data.node_groups]:
    for obj in group:
        anim=getattr(obj,"animation_data",None)
        if anim and anim.drivers: raise ValueError("Drivers are disabled")
        tree=getattr(obj,"node_tree",None) or (obj if hasattr(obj,"nodes") else None)
        if tree and any(n.type in ("SCRIPT","OUTPUT_FILE") for n in tree.nodes): raise ValueError("Unsupported script or file output")
def curves(obj):
    anim=obj.animation_data
    return anim.action.fcurves if anim and anim.action else []
for change in cfg["changes"]:
    obj=scene.objects[change["object"]]
    if obj.animation_data.action.users>1: obj.animation_data.action=obj.animation_data.action.copy()
    fc=next(fc for fc in curves(obj) if fc.data_path==change["property"] and fc.array_index==change["axis"])
    key=next(k for k in fc.keyframe_points if abs(k.co.x-change["frame"])<0.00001)
    if abs(key.co.y-change["before"])>0.00001: raise ValueError("Curve key has changed")
    delta=change["after"]-key.co.y
    key.co.y=change["after"]
    key.handle_left.y+=delta
    key.handle_right.y+=delta
    fc.update()
record=dict(version=version,scene=scene.name,camera=scene.camera.name if scene.camera else None,first=scene.frame_start,last=scene.frame_end,
    fps=scene.render.fps/scene.render.fps_base,color=scene.view_settings.view_transform,alpha=scene.render.film_transparent,dependencies=deps,
    objects=[dict(name=o.name,type=o.type,parent=o.parent.name if o.parent else None) for o in scene.objects],
    curves=[dict(object=o.name,property=f.data_path,axis=f.array_index,keys=[list(k.co) for k in f.keyframe_points]) for o in scene.objects for f in curves(o)])
(work/"scene.json").write_text(json.dumps(record))
if cfg.get("render"):
    if any(not d["available"] for d in deps): raise ValueError("Missing texture: "+repr([d for d in deps if not d["available"]]))
    if abs(record["fps"]-cfg["fps"])>0.00001 or scene.frame_start+cfg["end"]-1>scene.frame_end: raise ValueError("Frame range or rate mismatch")
    r=scene.render
    r.engine="CYCLES"
    scene.cycles.device="CPU"
    scene.cycles.samples=min(16,scene.cycles.samples)
    r.use_compositing=False
    r.use_sequencer=False
    r.use_multiview=False
    r.resolution_x=cfg["width"]
    r.resolution_y=cfg["height"]
    r.resolution_percentage=100
    r.image_settings.file_format="PNG"
    r.image_settings.color_mode="RGBA"
    r.image_settings.color_depth="8"
    r.use_file_extension=True
    for idx,f in enumerate(range(cfg["first"],cfg["end"])):
        scene.frame_set(scene.frame_start+f)
        r.filepath=str(work/("frame-%06d.png"%idx))
        bpy.ops.render.render(write_still=True)
`

async function run(
  input: EngineSource,
  work: string,
  render?: {
    first: number
    end: number
    fps: number
    width: number
    height: number
  },
) {
  const root = await realpath(input.directory)
  const entry = await checkedInput(root, input.entry)
  const data = entry.endsWith('.blend')
    ? format.parse({ schemaVersion: 1, blend: input.entry, changes: [] })
    : await descriptor(entry, format)
  const file = await checkedInput(root, data.blend)
  const audio = data.audio ? await checkedInput(root, data.audio) : undefined
  await writeFile(
    join(work, 'request.json'),
    JSON.stringify({
      file,
      root,
      changes: data.changes,
      version: data.version,
      render: !!render,
      ...render,
    }),
  )
  await writeFile(join(work, 'read.py'), program)
  try {
    await hostRun(
      hostTool('blender'),
      [...safeFlags, '--python', join(work, 'read.py')],
      work,
      input.signal,
    )
  } catch (error) {
    const file = await readFile(join(work, 'scene.json'), 'utf8').catch(
      () => null,
    )
    const missing =
      file &&
      info.parse(JSON.parse(file)).dependencies.find((d) => !d.available)
    if (missing)
      fail(
        '缺少素材 ' + missing.path + '，引用对象 ' + missing.owners.join('、'),
        'production_target_lost',
      )
    throw error
  }
  const scene = info.parse(
    JSON.parse(await readFile(join(work, 'scene.json'), 'utf8')),
  )
  return { scene, audio }
}
export async function readBlender(input: EngineSource) {
  const work = await mkdtemp(join(tmpdir(), 'cutroom-blender-'))
  try {
    return (await run(input, work)).scene
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}
export async function renderBlender(input: EngineInput) {
  return renderInStage(input, async (work, first, end) => {
    const { fps, width, height } = input
    const { scene, audio } = await run(input, work, {
      first,
      end,
      fps,
      width,
      height,
    })
    if (input.composition && input.composition !== scene.scene)
      fail('场景名称不一致。')
    await hostRun(
      hostTool('ffmpeg'),
      [
        '-nostdin',
        '-v',
        'error',
        '-framerate',
        String(fps),
        '-i',
        'frame-%06d.png',
        ...(audio
          ? [
              '-ss',
              String(first / fps),
              '-t',
              String((end - first) / fps),
              '-i',
              audio,
              '-c:a',
              'aac',
            ]
          : []),
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        'result.mp4',
      ],
      work,
      input.signal,
    )
    return {
      engine: 'blender',
      ...scene,
      intermediate: 'RGBA PNG',
      delivery: 'opaque MP4',
    }
  })
}
