import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pose, target, radius } from './paths.mjs'
import { diagram } from './diagram.mjs'
import { shots, allShots } from './catalog.mjs'
import { readFileSync } from 'node:fs'
import { bundle } from '../motion-library/library.mjs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
const delta = (a, b) => a.map((x, i) => x - b[i])
const norm = (v) => Math.hypot(...v)
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0)
const path = (id) => Array.from({ length: 150 }, (_, i) => pose(id, i / 149))
const axis = (shot) => delta(shot.at, shot.eye)
const scale = (shot) =>
  radius /
  Math.sqrt(norm(axis(shot)) ** 2 - radius ** 2) /
  Math.tan((shot.fov * Math.PI) / 360)
test('15 white model and 4 flat or transition studies have matching built-in and external reference slices', async () => {
  const mod = {}
  new Function(
    'module',
    'require',
    bundle(
      "export {readResolvedSkillReference} from './packages/core/src/skills/reference-reader';export {compileExternalSkillsFiles} from './packages/core/src/bridge/external-plugin-compiler'",
    ),
  )(mod, createRequire(import.meta.url))
  const root = resolve('skills/camera-and-transitions'),
    ref = 'references/shot-library.md'
  const skill = {
    source: 'builtin',
    root,
    content: readFileSync(root + '/SKILL.md', 'utf8'),
  }
  const pack = mod.exports.compileExternalSkillsFiles(resolve('skills'))
  const copy = pack.files.find(
    (f) => f.relativePath === 'skills/cutroom-camera-and-transitions/' + ref,
  )
  assert.equal(copy?.content, readFileSync(root + '/' + ref, 'utf8'))
  assert.equal(shots.filter((s) => s.category === '基础镜头').length, 9)
  assert.equal(shots.filter((s) => s.category === '场景运镜').length, 6)
  assert.equal(allShots.length, 19)
  for (const shot of allShots) {
    const single = await mod.exports.readResolvedSkillReference(
      skill,
      ref + '#' + shot.id,
    )
    for (const field of ['english', 'guide'])
      assert.ok(single.includes(shot[field]))
    assert.equal((single.match(/^### /gm) ?? []).length, 1)
    assert.ok(!/\p{Script=Han}/u.test(single))
    if (!shot.spatial) continue
    const map = diagram(shot.id)
    assert.equal(map.frames.length, 75)
    assert.ok(map.frames.flat().every(Number.isFinite))
  }
})
test('camera transforms are deterministic on seek and finite on every frame', () => {
  for (const { id } of shots) {
    const poses = path(id)
    for (let i = 149; i >= 0; i--) {
      const { eye, at, fov } = poses[i]
      assert.ok(
        [...eye, ...at, fov].every(Number.isFinite) &&
          eye[1] > 0.1 &&
          fov > 1 &&
          fov < 100,
      )
      assert.ok(norm(delta(eye, at)) > 1)
      assert.deepEqual(poses[i], pose(id, i / 149))
    }
  }
  assert.throws(() => pose('CAM99', 0.5))
})
test('pans and tilts hold position, translation holds sightline, orbit follows the target', () => {
  for (const id of ['CAM01', 'CAM04', 'CAM05', 'CAM09']) {
    const [first, ...rest] = path(id)
    for (const shot of rest) assert.deepEqual(shot.eye, first.eye)
    if (id === 'CAM01' || id === 'CAM09')
      assert.deepEqual(first.at, rest.at(-1).at)
    else assert.notDeepEqual(first.at, rest.at(-1).at)
  }
  for (const id of ['CAM06', 'CAM07']) {
    const [first, ...rest] = path(id)
    for (const shot of rest)
      assert.ok(norm(delta(axis(first), axis(shot))) < 1e-10)
    assert.notDeepEqual(first.eye, rest.at(-1).eye)
  }
  const orbit = path('CAM08')
  for (const p of orbit) assert.deepEqual(p.at, target)
  assert.ok(orbit[0].eye[0] < 0 && orbit.at(-1).eye[0] > 0)
})
test('dolly and zoom share framing at both ends, dolly zoom preserves the sphere', () => {
  const dolly = path('CAM02'),
    zoom = path('CAM09'),
    reverse = path('CAM03')
  for (let i = 0; i < 150; i++)
    assert.ok(Math.abs(scale(dolly[i]) - scale(zoom[i])) < 1e-9)
  for (let i = 0; i < 150; i++)
    assert.ok(norm(delta(dolly[i].eye, reverse[149 - i].eye)) < 1e-10)
  assert.equal(dolly[0].fov, dolly.at(-1).fov)
  assert.notEqual(zoom[0].fov, zoom.at(-1).fov)
  for (const shot of path('CAM15'))
    assert.ok(Math.abs(scale(shot) - 0.433) < 1e-9)
})
test('front and rear tracking move with the car on opposite sides, dive levels off', () => {
  for (const id of ['CAM10', 'CAM11']) {
    const frames = path(id)
    for (let i = 1; i < frames.length; i++) {
      const { eye, car } = frames[i],
        prior = frames[i - 1]
      const velocity = [car.x - prior.car.x, 0, car.z - prior.car.z]
      assert.ok(dot(delta(eye, prior.eye), velocity) > 0)
      assert.equal(
        dot(delta(eye, [car.x, 0, car.z]), velocity) > 0,
        id === 'CAM11',
      )
    }
  }
  const dive = path('CAM14')
  assert.ok(dive[0].eye[1] - dive.at(-1).eye[1] > 9)
  assert.ok(Math.abs(axis(dive.at(-1))[1]) < 0.05)
  for (const shot of path('CAM13'))
    assert.ok(Math.abs(shot.eye[0]) < 2.7 && shot.eye[1] < 4.85)
})
