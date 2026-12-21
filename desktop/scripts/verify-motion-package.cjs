// Validate the final artifact, including when electron-builder reuses stale out/.
const { listPackage, extractFile } = require('@electron/asar')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const { createHash } = require('node:crypto')
const pins = require('../../packages/core/src/editing/reuse/port-lock.json')
const { items } = require('../../packages/core/src/editing/reuse/catalog.json')

function verifyMotionPackage(archive) {
  const names = listPackage(archive).map((p) =>
    p.replaceAll('\\', '/').replace(/^\//, ''),
  )
  function code(prefix) {
    return names
      .filter((n) => n.startsWith(prefix) && /\.[cm]?js$/.test(n))
      .map((n) => extractFile(archive, n).toString())
      .join('\n')
  }
  const main = code('out/main/')
  const preload = code('out/preload/index.')
  const renderer = code('out/renderer/')
  const ids = Object.keys(pins)
  const catalog = new Set(items.map((i) => i.id))
  const hashes = new Set(main.match(/[0-9a-f]{64}/g))
  const missing = ids.filter(
    (id) =>
      !catalog.has(id) ||
      !hashes.has(pins[id].digest) ||
      !hashes.has(pins[id].poster),
  )
  if (ids.length < 101 || missing.length)
    throw Error(
      'Incomplete motion ports in packaged app: ' +
        (ids.length - missing.length) +
        '/' +
        ids.length +
        ' available',
    )
  if (
    !main.includes('dataset.cutroomPort') ||
    !main.includes('motion-ports') ||
    !renderer.includes('.motion.local') ||
    !renderer.includes('motion-surface') ||
    main.includes('galleryPlayer.render') ||
    !main.includes('motion.local') ||
    ![
      'video-edit-agent:motion-port',
      'video-edit-agent:motion-port-list',
    ].every((s) => main.includes(s) && preload.includes(s)) ||
    !['motionPort', 'listMotionPorts'].every(
      (s) => renderer.includes(s) && preload.includes(s),
    )
  )
    throw Error('Missing motion host, preload or gallery integration')
  const stale = items.filter((i) => !hashes.has(i.version))
  if (
    catalog.size < 376 ||
    stale.length ||
    !['MF1', 'MF2', 'EV1', 'EV2'].every(
      (id) => catalog.has(id) && renderer.includes(id),
    )
  )
    throw Error(
      'Incomplete or stale built-in motion catalog: ' +
        stale.length +
        ' stale entries',
    )
  // Check the actual ASAR bytes, even when the builder reuses an existing out/.
  const shots = Array.from(
    { length: 19 },
    (_, i) => 'CAM' + String(i + 1).padStart(2, '0'),
  )
  for (const id of shots) {
    if (!renderer.includes(id)) throw Error('Missing shot reference: ' + id)
    for (const ext of ['mp4', 'jpg']) {
      const file = 'shot-library/' + id + '.' + ext
      const media = readFileSync(
        resolve(__dirname, '../src/renderer/public', file),
      )
      if (
        !media.length ||
        !media.equals(extractFile(archive, 'out/renderer/' + file))
      )
        throw Error('Missing or stale shot preview: ' + file)
    }
  }
  return {
    shots: shots.length,
    recipes: catalog.size,
    ports: ids.length,
    asar: createHash('sha256').update(readFileSync(archive)).digest('hex'),
  }
}
module.exports = { verifyMotionPackage }
if (require.main === module)
  console.log(verifyMotionPackage(resolve(process.argv[2])))
