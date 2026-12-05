import { hasPartAnimation } from './motion-part-animation'
import { parseMotionSvg } from '#motion-svg-tree'
import type { MotionSvgTree } from './motion-svg-tree'
import type {
  MotionObject,
  MotionScene,
  MotionVisualPart,
} from './motion-schema'

export type { MotionVisualPart } from './motion-schema'

type PartTemplate = Pick<MotionVisualPart, 'id' | 'name' | 'selector'>
const safeIdentifier = /^[\p{L}_][\p{L}\p{N}_-]{0,126}$/u
const safeAttribute = /^[\p{L}\p{N}_. -]{1,127}$/u
const nonDrawing = new Set([
  'defs',
  'symbol',
  'mask',
  'clipPath',
  'pattern',
  'marker',
  'filter',
  'foreignObject',
])
const drawable = new Set([
  'g',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'text',
  'image',
  'use',
])
const cache = new Map<string, PartTemplate[]>()

function discoverParts<Element>(tree: MotionSvgTree<Element>): PartTemplate[] {
  const { attr, tag } = tree
  function classes(element: Element) {
    return attr(element, 'class')
      .split(/\s+/)
      .filter((value) => safeIdentifier.test(value))
  }
  function namedSelectors(element: Element) {
    const id = attr(element, 'id')
    const selectors = []
    if (safeIdentifier.test(id)) selectors.push('#' + id)
    else if (safeAttribute.test(id)) selectors.push('[id="' + id + '"]')
    for (const key of ['data-motion-part', 'aria-label']) {
      const value = attr(element, key)
      if (safeAttribute.test(value))
        selectors.push('[' + key + '="' + value + '"]')
    }
    return [
      ...new Set([
        ...selectors,
        ...classes(element).map((value) => '.' + value),
      ]),
    ]
  }
  const counts = new Map<string, number>()
  const candidates: Element[] = []
  // Selector uniqueness includes every descendant of the object, including defs
  // and HTML siblings, exactly as root.querySelectorAll() in the painter does.
  const pending = Array.from(tree.roots, (node) => ({
    node,
    excluded: false,
  })).reverse()
  while (pending.length) {
    const { node, excluded } = pending.pop()!
    for (const selector of namedSelectors(node))
      counts.set(selector, (counts.get(selector) ?? 0) + 1)
    const hidden = excluded || nonDrawing.has(tag(node))
    if (
      !hidden &&
      tree.isSvg(node) &&
      drawable.has(tag(node)) &&
      (tag(node) === 'g' ||
        attr(node, 'data-motion-part') ||
        attr(node, 'aria-label') ||
        tree.title(node))
    )
      candidates.push(node)
    const children = tree.children(node)
    for (let i = children.length - 1; i >= 0; i--)
      pending.push({ node: children[i]!, excluded: hidden })
  }

  const parts: PartTemplate[] = []
  for (const element of candidates) {
    const marker = attr(element, 'data-motion-part')
    const id = attr(element, 'id')
    const label = attr(element, 'aria-label').trim() || tree.title(element)
    const cls = classes(element)
    const parent = tree.parent(element)
    // A group with a real name is independently addressable. An arbitrary graphic
    // leaf needs an explicit part ID or accessible name (e.g. a named needle).
    // A class-only group is accepted when it sits inside another authored group:
    // that is the generic form of the historical galaxy disk's arms/bar groups.
    const nestedGroup =
      tag(element) === 'g' &&
      parent !== null &&
      tag(parent) === 'g' &&
      cls.length > 0 &&
      (attr(parent, 'id') !== '' ||
        attr(parent, 'aria-label') !== '' ||
        attr(parent, 'data-motion-part') !== '' ||
        classes(parent).length > 0)
    if (!marker && !label && !nestedGroup && !(tag(element) === 'g' && id))
      continue
    const selector = namedSelectors(element).find(
      (value) => counts.get(value) === 1,
    )
    if (!selector) continue
    const key =
      marker || id || (selector.startsWith('.') ? selector.slice(1) : label)
    if (!key.trim() || key.length > 128 || key !== key.trim()) continue
    const name = label || key
    parts.push({ id: key, name: name.slice(0, 256), selector })
  }
  // Never assign unstable ordinal suffixes to competing authored IDs.
  const ids = new Map<string, number>()
  for (const part of parts) ids.set(part.id, (ids.get(part.id) ?? 0) + 1)
  return parts.filter((part) => ids.get(part.id) === 1).slice(0, 128)
}

/** Resolve editable elements without mutating old projects. Explicit parts,
 * including an empty list, always take precedence over SVG discovery. */
export function motionVisualParts(
  object: MotionObject,
  scene: MotionScene,
): MotionVisualPart[] {
  if (object.parts) return object.parts
  if (!/<svg\b/i.test(object.html)) return []
  let templates = cache.get(object.html)
  if (!templates) {
    templates = discoverParts(parseMotionSvg(object.html))
    if (cache.size >= 24) cache.delete(cache.keys().next().value!)
    cache.set(object.html, templates)
  }
  return templates.map((part) => ({
    ...part,
    rotationDegrees: 0,
    durationFrames: scene.durationFrames,
    originX: 0,
    originY: 0,
  }))
}

/** Only the separate sun/orbit groups move in these two original disk drawings.
 * Match the actual authored program: a renamed scene keeps this behavior, and
 * a replacement drawing automatically falls back to sampling its real frames. */
export function hasStationaryLegacyDiskPart(
  object: MotionObject,
  part: MotionVisualPart,
) {
  if (
    hasPartAnimation(part) ||
    part.rotationDegrees ||
    object.enter ||
    object.exit ||
    /<(?:animate[\w-]*|set)\b|@keyframes|animation(?:-[\w-]+)?\s*:/i.test(
      object.html,
    )
  )
    return false
  let hash = 2166136261
  for (let i = 0; i < object.draw.length; i++)
    hash = Math.imul(hash ^ object.draw.charCodeAt(i), 16777619)
  // FNV-1a of the shipped locate and orbit drawing bodies, respectively.
  return hash >>> 0 === 1694565273 || hash >>> 0 === 3326844801
}
