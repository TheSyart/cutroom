import { readFile } from 'node:fs/promises'
import {
  blob,
  inScratchCopy,
  verifyVersion,
  versionOf,
} from '../production/files'
import { digest, fail, type Context } from './task-schema'
import { portableDigest } from '../project-layout'

// Never execute untrusted source to inventory a project. Named outputs and
// explicit production bindings are independent sources of ownership evidence.
export function scriptReferences(code: string) {
  const roots = new Set<string>()
  const dynamic = new Set<string>()
  const pattern =
    /(?:\b(?:createObject|addObject|createModel|makeObject|addModel|spawn|object3D|registerObject|makeModel|createCharacter|addCharacter|createActor|addActor|createProp|collection\.objects\.get|objects\.new)\s*\(\s*|\b(?:objectId|modelId|actorId|data-object-id|data-cutroom-object)\s*[:=]\s*|\.name\s*=\s*(?!=)|\b(?:objects|models|actors)\s*\[\s*)/gu
  for (const m of code.matchAll(pattern)) {
    const tail = code.slice(m.index + m[0].length, m.index + m[0].length + 260)
    const name = /^(['"`])([^'"`\n]{1,128})\1[ \t]*(?=[,;)\]}\n>]|$)/u.exec(
      tail,
    )?.[2]
    if (name && !name.includes('${')) roots.add(name)
    else dynamic.add(m[0].trim() + ' @' + m.index)
  }
  for (const m of code.matchAll(
    /\b(?:make|create|build|draw|spawn|add)([A-Z][\w]*)\s*\(/g,
  )) {
    if (
      !/^(?:Object|Model|Character|Actor|Prop|EventListener|Element|ElementNS|Context|Gradient|LinearGradient|RadialGradient|Path|Image|Text|Mesh|Material|Light|Camera|Group|Scene|Frame|Composition)$/.test(
        m[1]!,
      )
    )
      roots.add(m[1]!)
  }
  return { roots: [...roots], dynamic: [...dynamic] }
}
export async function pilotSource(ctx: Context, id: string) {
  const p = ctx.project.production
  const pilot = p?.pilots.find((x) => x.id === id)
  const source = p?.sources.find((x) => x.id === pilot?.sourceId)
  if (!pilot || !source)
    fail('试拍或制作源丢失：' + id, 'resource_review_stale')
  const version = versionOf(source, pilot.version)
  if (
    version.id !== digest([version.files, version.bindings]) ||
    (await portableDigest(blob(ctx.projectPath, pilot.sha256, true))) !==
      pilot.sha256
  )
    fail('试拍或依赖版本已变化：' + id, 'resource_review_stale')
  await verifyVersion(ctx.projectPath, version)
  const { start, end, width, height } = pilot
  const dependency = digest([
    source.engine,
    source.entry,
    source.fps,
    version.id,
    { start, end, width, height },
    pilot.sha256,
  ])
  return { version, pilot, source, dependency }
}
export async function pilotInventory(ctx: Context, id: string) {
  const { version, dependency, source } = await pilotSource(ctx, id)
  const parts = new Map<string, string[]>()
  const content = new Map<string, string>()
  if (source.engine === 'blender' || source.engine === 'remotion') {
    await inScratchCopy(
      ctx.projectPath,
      version,
      undefined,
      async (directory) => {
        const input = { directory, entry: source.entry }
        if (source.engine === 'blender') {
          const { readBlender } = await import('../production/blender')
          const model = await readBlender(input)
          if (model.dependencies.some((x) => !x.available))
            fail('模型依赖缺失。', 'resource_review_stale')
          const nodes = model.objects.filter(
            (x) => !['CAMERA', 'LIGHT', 'SPEAKER'].includes(x.type),
          )
          for (const root of nodes.filter(
            (x) => !nodes.some((y) => y.name === x.parent),
          )) {
            const members = [root]
            for (const x of members)
              members.push(...nodes.filter((y) => y.parent === x.name))
            parts.set(
              root.name,
              members.slice(1).map((x) => x.name),
            )
            // A binary .blend is opaque: retain the whole version when changes
            // cannot be proven local to a particular root.
            content.set(
              root.name,
              digest([
                version.id,
                source.engine,
                source.fps,
                source.entry,
                model.version,
              ]),
            )
          }
        } else {
          const { readRemotion } = await import('../production/remotion')
          const { data } = await readRemotion(input)
          for (const root of data.layers.filter((x) => !x.parent)) {
            const members = [root]
            for (const x of members)
              members.push(...data.layers.filter((y) => y.parent === x.id))
            parts.set(
              root.id,
              members.slice(1).map((x) => x.id),
            )
            const refs = new Set([
              data.font,
              ...members.flatMap((x) => [x.image, x.audio]),
            ])
            const dependencies = version.files.filter((f) => refs.has(f.path))
            const {
              x: _x,
              y: _y,
              dx: _dx,
              dy: _dy,
              from: _from,
              ...shape
            } = root
            content.set(
              root.id,
              digest([
                data.remotionVersion,
                data.fps,
                shape,
                members.slice(1),
                dependencies,
              ]),
            )
          }
        }
      },
    )
    return {
      roots: [...parts.keys()],
      dynamic: [] as string[],
      parts,
      content,
      dependency,
    }
  }
  const roots = new Set(
    version.bindings
      .filter((b) => b.kind === 'object' || b.kind === 'instance')
      .map((b) => b.id),
  )
  const dynamic: string[] = []
  for (const file of version.files) {
    if (!/\.(?:[mct]?[jt]sx?|py|html?|swift)$/i.test(file.path)) continue
    if (file.bytes > 16 * 1024 * 1024) {
      dynamic.push(file.path)
      continue
    }
    const refs = scriptReferences(
      await readFile(blob(ctx.projectPath, file.sha256), 'utf8'),
    )
    refs.roots.forEach((x) => roots.add(x))
    dynamic.push(...refs.dynamic.map((x) => file.path + ':' + x))
  }
  return { roots: [...roots], dynamic, dependency, parts, content }
}

// Decode the declared viewpoints from the immutable review movie. Hashing
// three distinct frames catches frozen placeholders. Pose and occlusion are
// evaluated by the independent reviewer against these same time offsets.
export async function verifyViews(
  ctx: Context,
  id: string,
  reference: string,
  views: number[],
) {
  const { pilot } = await pilotSource(ctx, id)
  const refs = await pilotInventory(ctx, id)
  if (
    refs.dynamic.length ||
    refs.roots.length !== 1 ||
    refs.roots[0] !== reference
  )
    fail('单体试拍需能唯一定位根对象：' + reference, 'resource_review_required')
  const { runMedia, streamInput, strictDecode } =
    await import('../analysis/media-process')
  const { findExecutable } = await import('../analysis/paths')
  const ffmpeg = findExecutable('ffmpeg')
  if (!ffmpeg) fail('无法核对独立试拍画面。', 'resource_review_required')
  const hashes = new Set<string>()
  for (const at of views) {
    const pixels = await runMedia(
      ffmpeg,
      [
        ...strictDecode,
        ...streamInput(blob(ctx.projectPath, pilot.sha256, true)),
        '-ss',
        String(at),
        '-frames:v',
        '1',
        '-vf',
        'scale=96:96',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        'pipe:1',
      ],
      { timeoutMs: 20000, maxOutputBytes: 96 * 96 * 3 },
    )
    if (pixels.length !== 96 * 96 * 3)
      fail('试拍缺少指定视角画面。', 'resource_review_required')
    hashes.add(digest(pixels))
  }
  if (hashes.size !== views.length)
    fail('单体试拍的正、侧、背视角重复。', 'resource_review_required')
}
