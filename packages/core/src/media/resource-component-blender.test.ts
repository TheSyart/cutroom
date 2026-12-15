import { execFileSync } from 'node:child_process'
import { mkdtemp, realpath, rm, mkdir, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { portableDigest } from '../editing/project-layout'
import { renderBlender } from '../editing/production/blender'
import { hostTool } from '../editing/production/render-host'
import { storeFile } from '../editing/production/files'
import { digest, type Context } from '../editing/review/task-schema'
import { active, previewTask, loadTasks } from '../editing/review/tasks'
import { reviewFixture, run } from '../editing/review/objects-test-fixture'
import { registerObjects, checkObjects } from '../editing/review/objects'
import { ResourceComponents } from './resource-component'
it.skipIf(process.env.CUTROOM_TEST_BLENDER !== '1')(
  're-renders a detached Blender source and transfers the editable original',
  async () => {
    const root = await realpath(
      await mkdtemp(join(tmpdir(), 'cutroom-component-')),
    )
    try {
      const file = join(root, 'cube.blend')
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
          `import bpy,sys
s=bpy.context.scene
s.render.fps=24
s.cycles.samples=1
s.cycles.use_denoising=False
obj=s.objects['Cube']
obj.scale=(1.4,0.7,1)
for frame,angle in [(1,0),(3,1.5708),(5,3.1416)]:
    obj.rotation_euler.z=angle
    obj.keyframe_insert(data_path='rotation_euler',frame=frame)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])`,
          '--',
          file,
        ],
        { cwd: root, timeout: 60000 },
      )
      const sha256 = (await portableDigest(file))!
      const files = [
        { path: 'cube.blend', sha256, bytes: (await stat(file)).size },
      ]
      const version = digest([files, []])
      const render = { width: 128, height: 96, start: 0, end: 6 / 24 }
      const preview = await renderBlender({
        ...render,
        fps: 24,
        entry: 'cube.blend',
        directory: root,
        output: 'pilot.mp4',
      })
      const pilot = {
        ...render,
        id: 'one',
        sourceId: 'model',
        version,
        sha256: (await portableDigest(preview.output))!,
        duration: render.end,
        concept: '方块',
      }
      const source = {
        id: 'model',
        engine: 'blender',
        entry: 'cube.blend',
        fps: 24,
        versions: [{ id: version, files, bindings: [], note: 'first' }],
        head: version,
      }
      const ctx = {
        projectPath: root,
        sessionId: 'owner',
        project: {
          projectId: 'project',
          revision: 1,
          assets: [],
          clips: [],
          motionScenes: [
            {
              id: 'motion',
              objects: [
                { id: 'scene', draw: 'createObject("Cube")', html: '' },
              ],
            },
          ],
          name: 'project',
          production: { pilots: [pilot], sources: [source] },
        },
      } as unknown as Context
      await storeFile(root, file, sha256)
      await storeFile(root, preview.output, pilot.sha256, true)
      const register = async (s: Context) =>
        run('main', async () => {
          await previewTask(s)
          return registerObjects(s, {
            expectedRevision: 1,
            objects: [
              {
                id: 'cube',
                role: 'subject',
                sceneId: 'motion',
                reference: 'Cube',
                viewPilotId: pilot.id,
                views: { front: 0, side: 2 / 24, back: 4 / 24 },
              },
            ],
          })
        })
      const result = await register(ctx)
      const { proof } = await reviewFixture(ctx, result.objects[0]!, 6, true)
      expect(proof).toBeDefined()
      const components = new ResourceComponents(join(root, 'library'))
      const saved = await components.collect(
        ctx,
        'one',
        proof!.self,
        undefined,
        proof,
      )
      expect((await components.search('方块'))[0]?.verified).toBe(true)
      const target = join(root, 'target')
      await mkdir(target)
      const checkout = await components.use(
        target,
        saved.componentId,
        undefined,
        true,
      )
      const rerendered = await renderBlender({
        ...render,
        fps: 24,
        entry: checkout.entry,
        directory: join(target, checkout.directory),
        output: 'replayed.mp4',
      })
      expect(await portableDigest(rerendered.output)).toBe(pilot.sha256)
      await storeFile(target, rerendered.output, pilot.sha256, true)
      const other = {
        ...ctx,
        projectPath: target,
        project: { ...ctx.project, projectId: 'project-B' },
      }
      await register(other)
      const task = active(await loadTasks(other))!
      expect(task.assetChecks).toBeUndefined()
      await checkObjects(other, task)
      await rm(
        join(
          target,
          '.cutroom',
          'production',
          saved.componentId + '.review.json',
        ),
      )
      await expect(checkObjects(other, task)).rejects.toThrow(/双审/)
      expect(await portableDigest(join(target, checkout.preview))).toBe(
        pilot.sha256,
      )
      expect(
        await portableDigest(join(target, checkout.directory, checkout.entry)),
      ).toBe(sha256)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  },
  120000,
)
