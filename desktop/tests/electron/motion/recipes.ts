import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import MarkdownIt from 'markdown-it'
import {
  motionObjectSchema,
  type MotionObject,
} from '../../../../packages/core/src/editing/motion-schema'

// Original English names and order in the camera-moves and motion-graphics
// NAMES.md files at showheyohtaki/motion-explainer@b2925ba8856e2e7aea1151b05bc3e7f12e283bd8.
export const chapters = [
  [
    'camera-movement',
    [
      'Pan',
      'Tilt',
      'Dolly in',
      'Zoom in',
      'Tracking shot',
      'Orbit (Arc shot)',
      'Crane up',
      'Dolly zoom (Vertigo)',
    ],
  ],
  [
    'camera-time',
    [
      'Rack focus',
      'Handheld',
      'FPV drone shot',
      'Dutch angle',
      'Slow motion',
      'Speed ramp',
      'Time-lapse',
      'Freeze frame',
    ],
  ],
  [
    'camera-cuts',
    [
      'Jump cut',
      'Match cut',
      'Whip pan',
      'Cross dissolve',
      'Wipe',
      'Smash cut',
      'J-cut',
      'L-cut',
    ],
  ],
  [
    'graphics-entrances',
    [
      'Pop-in',
      'Stagger',
      'Burst',
      'Line draw',
      'Mask reveal',
      'Typewriter',
      'Count-up',
      'Kinetic typography',
    ],
  ],
  [
    'graphics-character',
    [
      'Easing',
      'Overshoot',
      'Squash & stretch',
      'Shape morph',
      'Liquid motion',
      'Motion trail',
      'Particles',
      'Parallax',
    ],
  ],
  [
    'graphics-transitions',
    [
      'Mask transition',
      'Shape transition',
      'Liquid transition',
      'Zoom through',
      'Flip',
      'Light sweep',
      'Glitch',
      'Impact shake',
    ],
  ],
] as const

export const fps = 30
export const duration = 4 * fps
export const canvas = { width: 640, height: 360 }
export const markdown = new MarkdownIt({ html: true })
export interface Recipe {
  chapter: string
  id: string
  name: string
  loop: boolean
  object: MotionObject
}

export function readRecipes(skill: string, onlyChapter?: string): Recipe[] {
  return chapters.flatMap(([chapter, names], group) => {
    if (onlyChapter && chapter !== onlyChapter) return []
    const file = join(skill, 'references', chapter + '.md')
    const tokens = markdown.parse(readFileSync(file, 'utf8'), {})
    const starts = tokens.flatMap((t, i) =>
      t.type === 'heading_open' && t.tag === 'h3' ? [i] : [],
    )
    assert.equal(starts.length, names.length, file)
    return starts.map((start, i) => {
      const id =
        (group < 3 ? 'C' : 'G') +
        String((group % 3) * 8 + i + 1).padStart(2, '0')
      const name = names[i]
      const parts = tokens[start + 1].content.split(/\s*·\s*/)
      assert.deepEqual(parts.slice(0, 2), [id, name], file)
      assert.ok(
        parts.length === 3 && /\p{Script=Han}/u.test(parts[2]),
        id + ' needs a Chinese name',
      )
      const body = tokens.slice(start + 2, starts[i + 1])
      const json = body.filter(
        (t) => t.type === 'fence' && t.info.trim() === 'json',
      )
      assert.equal(
        json.length,
        1,
        id + ' needs exactly one fenced JSON motion object',
      )
      const obj = motionObjectSchema.safeParse(JSON.parse(json[0].content))
      assert.ok(obj.success, id + ' ' + obj.error?.message)
      const object = obj.data
      assert.ok(
        object.draw.trim() && object.html.trim(),
        id + ' needs artwork and drawing code',
      )
      assert.ok(
        object.markers.length > 0 &&
          object.markers.every((m) => m.frame < duration),
        id + ' invalid markers',
      )
      const loop = body.some(
        (t) => t.type === 'inline' && /循环[：:]\s*是/.test(t.content),
      )
      return { chapter, id, name, loop, object }
    })
  })
}
