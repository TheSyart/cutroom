import { isFlow, inspectFlow } from './flow'
import { fail } from '../review/tasks'
import { inScratchCopy, verifyVersion, versionOf } from './files'
import type { Action, Source } from './schema'

// Keep large scenes out of the host's prompt. Paginate the pinned revision,
// never the live source folder which could already be on the next draft.
function page<T>(rows: T[], offset: number) {
  const items = rows.slice(offset, offset + 20)
  return {
    items,
    total: rows.length,
    nextOffset:
      offset + items.length < rows.length ? offset + items.length : null,
  }
}
export async function inspectSource(
  root: string,
  source: Source,
  a: Extract<Action, { kind: 'inspect' }>,
  signal?: AbortSignal,
) {
  const { engine, entry } = source,
    offset = a.offset ?? 0
  const v = versionOf(source, a.version)
  if (isFlow(engine, entry)) {
    return inScratchCopy(root, v, signal, async (directory) => ({
      engine,
      entry,
      preview: a.preview ?? false,
      ...(await inspectFlow({ directory, entry, signal })),
    }))
  }
  if (engine !== 'remotion' && engine !== 'blender')
    return fail(
      '当前引擎请在 production 中读取绑定，使用 checkout 查看实际源文件。',
      'production_engine_missing',
    )
  if (a.preview) {
    await verifyVersion(root, v)
    return { engine, entry, preview: true }
  }
  return inScratchCopy(root, v, signal, async (directory) => {
    const input = { directory, entry, signal }
    if (engine === 'remotion') {
      const { data, sequences } = await (
        await import('./remotion')
      ).readRemotion(input)
      const { layers, ...composition } = data
      return {
        engine,
        ...composition,
        ...page(
          layers.map((layer, i) => ({ ...layer, ...sequences[i] })),
          offset,
        ),
      }
    }
    const { objects, curves, dependencies, ...scene } = await (
      await import('./blender')
    ).readBlender(input)
    const rows: unknown[] = [
      ...objects.map((o) => ({ kind: 'object', ...o })),
      ...curves.flatMap(({ keys, ...curve }) =>
        Array.from(
          { length: Math.max(1, Math.ceil(keys.length / 64)) },
          (_, i) => ({
            kind: 'curve',
            ...curve,
            keyOffset: i * 64,
            keys: keys.slice(i * 64, (i + 1) * 64),
          }),
        ),
      ),
      ...dependencies.map((d) => ({ kind: 'dependency', ...d })),
    ]
    return { engine, ...scene, ...page(rows, offset) }
  })
}
