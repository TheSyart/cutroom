import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { app, nativeImage } from 'electron'
import type { MotionScene } from '@emperor/core/editing'
import {
  closeMotionPainters,
  exportMotionFrame,
} from '../../../src/main/motion-painter'
import {
  canvas,
  chapters,
  duration,
  fps,
  readRecipes,
  type Recipe,
} from './recipes'
import {
  maxFlashPairs,
  meanPixelDifference,
  regionBrightness,
  type PixelRegion,
} from './recipe-metrics'

const [, , repo, temp, chapter] = process.argv
const out = join(
  repo,
  '.superpowers/motion-explainer-48/recipe-review',
  chapter || '',
)
const skill = join(repo, 'skills/motion-director')
const frameFile = (id: string, frame: number) =>
  join(out, id, String(frame).padStart(3, '0') + '.png')
const digest = (bitmap: Buffer) =>
  createHash('sha256').update(bitmap).digest('hex')
const flashChecks = new Set(['C19', 'C22', 'G22', 'G23', 'G24'])
const focusRegions: Record<string, PixelRegion> = {
  G22: { x: 162, y: 115, width: 323, height: 121 }, // Four gold bars
  G23: { x: 60, y: 115, width: 520, height: 100 }, // Displaced text strips
  G24: { x: 160, y: 115, width: 320, height: 150 }, // Press and contact surface
}
const sceneFor = (recipe: Recipe): MotionScene => ({
  id: recipe.id,
  name: recipe.name,
  mode: 'stage',
  background: '#17191c',
  startFrame: 0,
  sourceInFrame: 0,
  durationFrames: duration,
  version: 1,
  objects: [recipe.object],
  story: '',
})

// Keep each authored cue, including short anticipation / impact frames, and
// show peak pixel movement to make gestures visible between consecutive cues.
function sheetFrames(recipe: Recipe, peakFrame: number) {
  const frames = new Set([
    0,
    ...recipe.object.markers.map((m) => m.frame),
    peakFrame,
    duration - 1,
  ])
  while (frames.size < 5) {
    const slots = [...frames].sort((a, b) => a - b)
    const gaps = slots.slice(1).map((v, i) => v - slots[i])
    const gap = gaps.indexOf(Math.max(...gaps))
    frames.add(Math.floor((slots[gap] + slots[gap + 1]) / 2))
  }
  return [...frames].sort((a, b) => a - b)
}

async function review(recipe: Recipe) {
  const scene = sceneFor(recipe)
  const hashes: string[] = []
  const levels: number[][] = []
  const changes: number[] = []
  let first: Buffer | undefined
  let previous: Buffer | undefined
  mkdirSync(join(out, recipe.id), { recursive: true })
  for (let f = 0; f < duration; f++) {
    const png = await exportMotionFrame(scene, f, undefined, { canvas })
    const img = nativeImage.createFromBuffer(png)
    assert.deepEqual(
      img.getSize(),
      canvas,
      recipe.id + ' unexpected render size',
    )
    const pixels = img.toBitmap()
    hashes.push(digest(pixels))
    writeFileSync(frameFile(recipe.id, f), png)
    if (flashChecks.has(recipe.id))
      levels.push(
        regionBrightness(
          pixels,
          canvas.width,
          canvas.height,
          focusRegions[recipe.id],
        ),
      )
    if (previous) changes.push(meanPixelDifference(pixels, previous))
    first ??= pixels
    previous = pixels
  }
  const maxStep = Math.max(...changes)
  assert.ok(maxStep > 0.005, recipe.id + ' has no visible motion')
  const sample = sheetFrames(recipe, changes.indexOf(maxStep) + 1)
  // Drop the live document before jumping directly to a middle frame.
  closeMotionPainters()
  const seekFrames = [
    sample[Math.floor(sample.length / 2)],
    0,
    duration - 1,
    sample.at(-2)!,
    sample[1],
  ]
  for (const frame of seekFrames) {
    const png = await exportMotionFrame(scene, frame, undefined, { canvas })
    assert.equal(
      digest(nativeImage.createFromBuffer(png).toBitmap()),
      hashes[frame],
      recipe.id + ' diverged seeking frame ' + frame,
    )
  }
  let loopSeam
  if (recipe.loop) {
    loopSeam = meanPixelDifference(first!, previous!)
    assert.ok(
      loopSeam <= maxStep,
      recipe.id + ' loop seam exceeds the largest adjacent step',
    )
  }
  const flashPairsByRegion = levels[0]?.map((_, i) =>
    maxFlashPairs(
      levels.map((frame) => frame[i]),
      fps,
    ),
  )
  if (flashPairsByRegion)
    assert.ok(
      Math.max(...flashPairsByRegion) < 3,
      recipe.id +
        ' flashed three times in a one-second window: ' +
        flashPairsByRegion,
    )
  if (recipe.id === 'C16') {
    assert.equal(
      new Set(hashes.slice(48, 90)).size,
      1,
      'C16 freeze changed between frames 48 and 89',
    )
    assert.notEqual(hashes[0], hashes[54], 'C16 must move before the freeze')
    assert.notEqual(
      hashes[84],
      hashes.at(-1),
      'C16 must resume after the freeze',
    )
  }
  return {
    id: recipe.id,
    name: recipe.name,
    chapter: recipe.chapter,
    objectSha256: digest(Buffer.from(JSON.stringify(recipe.object))),
    uniqueFrames: new Set(hashes).size,
    largestMeanRgbStep: maxStep,
    sheetFrames: sample,
    effectRegion: focusRegions[recipe.id],
    savedFrames: hashes.length,
    seekFrames,
    flashPairsByRegion,
    loopSeam,
  }
}

type Result = Awaited<ReturnType<typeof review>>
async function contactSheet(name: string, rows: Result[]) {
  const width =
      10 + 214 * Math.max(...rows.map((row) => row.sheetFrames.length)),
    height = rows.length * 150
  const objects: MotionScene['objects'] = []
  for (const [i, row] of rows.entries()) {
    const label = i * 150
    objects.push({
      id: row.id,
      name: row.id,
      bounds: { x: 8, y: label, width: 1056, height: 27 },
      markers: [],
      draw: '',
      html:
        '<div style="font:600 18px system-ui;color:#fff">' +
        row.id +
        ' · ' +
        row.name +
        '</div>',
    })
    for (const [j, frame] of row.sheetFrames.entries()) {
      const thumbnail = nativeImage
        .createFromBuffer(readFileSync(frameFile(row.id, frame)))
        .resize({ width: 208, height: 117 })
        .toDataURL()
      objects.push({
        id: row.id + '-' + frame,
        name: String(frame),
        draw: '',
        markers: [],
        bounds: { x: 8 + j * 214, y: label + 26, width: 208, height: 117 },
        html:
          '<img width="208" height="117" src="' +
          thumbnail +
          '"><span style="position:absolute;bottom:2px;right:2px;background:#17191c;color:white;padding:1px 4px;font:11px monospace">f' +
          frame +
          '</span>',
      })
    }
  }
  const scene: MotionScene = {
    id: name,
    name,
    mode: 'stage',
    background: '#242629',
    startFrame: 0,
    sourceInFrame: 0,
    durationFrames: 1,
    version: 1,
    objects,
    story: '',
  }
  const png = await exportMotionFrame(scene, 0, undefined, {
    canvas: { width, height },
  })
  writeFileSync(
    join(out, name + '.jpg'),
    nativeImage.createFromBuffer(png).toJPEG(94),
  )
}

async function main() {
  assert.ok(
    !chapter || chapters.some(([file]) => file === chapter),
    'Unknown recipe chapter: ' + chapter,
  )
  const recipes = readRecipes(skill, chapter)
  mkdirSync(out, { recursive: true })
  const results: Result[] = []
  const report = (status: string, error?: string) =>
    writeFileSync(
      join(out, 'report.json'),
      JSON.stringify(
        {
          status,
          error,
          electron: process.versions.electron,
          chrome: process.versions.chrome,
          canvas,
          fps,
          durationFrames: duration,
          expected: recipes.length,
          verified: results.length,
          flashRegions:
            'whole frame, 4 rows × 4 columns left to right, then effectRegion if present',
          results,
        },
        null,
        2,
      ) + '\n',
    )
  report('running')
  try {
    for (const recipe of recipes) {
      results.push(await review(recipe))
      report('running')
      console.log(recipe.id, recipe.name, 'verified')
      const group = results.filter((row) => row.chapter === recipe.chapter)
      if (group.length === 8) await contactSheet(recipe.chapter, group)
    }
    const current = readRecipes(skill, chapter)
    for (const [i, recipe] of current.entries())
      assert.equal(
        results[i].objectSha256,
        digest(Buffer.from(JSON.stringify(recipe.object))),
        recipe.id + ' changed while review was running',
      )
    report('passed')
    writeFileSync(join(temp, 'completed'), String(results.length))
  } catch (error) {
    report('failed', String(error))
    throw error
  }
}
app.setPath('userData', join(temp, 'profile'))
app.dock?.hide()
// Closing the only offscreen window for a cold seek should keep this review alive.
app.on('window-all-closed', () => {})
app
  .whenReady()
  .then(main)
  .then(
    () => {
      closeMotionPainters()
      app.exit(0)
    },
    (error) => {
      console.error(error)
      closeMotionPainters()
      app.exit(1)
    },
  )
