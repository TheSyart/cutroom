import { execFileSync } from 'node:child_process'
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { expect, it } from 'vitest'
import { portableDigest } from '../project-layout'
import { probeBlender, readBlender, renderBlender } from './blender'
import { hostTool } from './render-host'

it('refuses project Python and invalid entry paths', async () => {
  const directory = await realpath(
    await mkdtemp(join(tmpdir(), 'blender-entry-')),
  )
  try {
    await writeFile(
      join(directory, 'run.py'),
      'raise Exception("must not run")',
    )
    await expect(readBlender({ directory, entry: 'run.py' })).rejects.toThrow(
      /JSON/,
    )
    await expect(
      readBlender({ directory, entry: '../other.blend' }),
    ).rejects.toThrow()
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
it.skipIf(process.env.CUTROOM_TEST_BLENDER !== '1')(
  'renders a curve edit from a working copy, preserves the source, and reports missing texture owners',
  async () => {
    const version = await probeBlender()
    if (!version.available) throw Error(version.reason)
    const directory = await realpath(
      await mkdtemp(join(tmpdir(), 'blender-real-')),
    )
    try {
      const file = join(directory, 'square.blend')
      const create = `
import bpy,sys
scene=bpy.context.scene
scene.render.fps=24
scene.frame_start=1
scene.frame_end=24
scene.render.film_transparent=True
scene.render.engine="CYCLES"
scene.cycles.samples=1
scene.cycles.use_denoising=False
cube=scene.objects["Cube"]
for f,x in [(1,0),(4,1),(20,0)]:
    cube.location.x=x
    cube.keyframe_insert(data_path="location",index=0,frame=f)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-2])
mat=bpy.data.materials.new(name="paint")
mat.use_nodes=True
node=mat.node_tree.nodes.new("ShaderNodeTexImage")
image=bpy.data.images.new("missing",16,16)
image.filepath="//wall.png"
image.source='FILE'
node.image=image
cube.data.materials.append(mat)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
`
      execFileSync(
        hostTool('blender'),
        [
          '--background',
          '--factory-startup',
          '--offline-mode',
          '--disable-autoexec',
          '--python-exit-code',
          '1',
          '--python-expr',
          create,
          '--',
          file,
          join(directory, 'missing.blend'),
        ],
        { cwd: directory, timeout: 60000 },
      )
      const sha = await portableDigest(file)
      const base = {
        directory,
        entry: 'square.blend',
        width: 128,
        height: 96,
        fps: 24,
        start: 0,
        end: 4 / 24,
        output: 'original.mp4',
      }
      const first = await renderBlender(base)
      expect(first.frames).toBe(4)
      expect(first.details.alpha).toBe(true)
      expect(first.details.curves[0]!.keys[1]).toEqual([4, 1])
      await writeFile(
        join(directory, 'edit.json'),
        JSON.stringify({
          schemaVersion: 1,
          blend: 'square.blend',
          version: version.version,
          changes: [
            {
              object: 'Cube',
              property: 'location',
              axis: 0,
              frame: 4,
              before: 1,
              after: -2,
            },
          ],
        }),
      )
      const next = await renderBlender({
        ...base,
        entry: 'edit.json',
        output: 'edited.mp4',
      })
      expect(next.details.curves[0]!.keys[1]).toEqual([4, -2])
      expect(next.details.camera).toBe(first.details.camera)
      expect(next.details.color).toBe(first.details.color)
      expect(await portableDigest(file)).toBe(sha)
      expect(await portableDigest(first.output)).not.toBe(
        await portableDigest(next.output),
      )
      const sample = (p: string) =>
        execFileSync(hostTool('ffmpeg'), [
          '-v',
          'error',
          '-i',
          p,
          '-pix_fmt',
          'gray',
          '-f',
          'rawvideo',
          '-',
        ])
      const a = sample(first.output),
        b = sample(next.output)
      const diff = (frame: number) =>
        a
          .subarray(frame * 128 * 96, (frame + 1) * 128 * 96)
          .reduce((n, c, i) => n + Math.abs(c - b[frame * 128 * 96 + i]!), 0)
      expect(diff(3)).toBeGreaterThan(diff(0) + 10000)
      const missing = await readBlender({ directory, entry: 'missing.blend' })
      expect(missing.dependencies).toContainEqual({
        path: '//wall.png',
        owners: ['Cube'],
        available: false,
      })
      await expect(
        renderBlender({
          ...base,
          entry: 'missing.blend',
          output: 'blocked.mp4',
        }),
      ).rejects.toThrow(/wall.png.*Cube/)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  },
  120000,
)
