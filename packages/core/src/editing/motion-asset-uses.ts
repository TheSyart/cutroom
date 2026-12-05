import { parse, type AnyNode } from 'acorn'
import { parseMotionSvg } from '#motion-svg-tree'
import type { MotionObject } from './types'

function node(value: unknown): value is AnyNode {
  return typeof value === 'object' && value !== null && 'type' in value
}

function staticKey(value: AnyNode | undefined): string | undefined {
  if (value?.type === 'Literal' && typeof value.value === 'string')
    return value.value
  if (value?.type === 'TemplateLiteral' && !value.expressions.length)
    return value.quasis[0]?.value.cooked ?? undefined
  return undefined
}

/** Inspect the same img[data-asset] and cm.asset(key) inputs as the painter.
 * Never evaluate authored draw code during a tree read. */
function inspectMotionAssetKeys(object: MotionObject) {
  const keys = new Set<string>()
  let unresolved: 'dynamicKey' | 'invalidDraw' | undefined
  if (/data-asset/i.test(object.html)) {
    const tree = parseMotionSvg(object.html)
    const pending = Array.from(tree.roots)
    while (pending.length) {
      const element = pending.pop()!
      if (tree.tag(element) === 'img') {
        const key = tree.attr(element, 'data-asset')
        if (key) keys.add(key)
      }
      for (const child of Array.from(tree.children(element)))
        pending.push(child)
    }
  }
  if (object.draw && /cm|\\/.test(object.draw)) {
    try {
      const pending: AnyNode[] = [
        parse(object.draw, {
          ecmaVersion: 'latest',
          allowReturnOutsideFunction: true,
        }),
      ]
      while (pending.length) {
        const current = pending.pop()!
        if (
          current.type === 'CallExpression' &&
          current.callee.type === 'MemberExpression'
        ) {
          const member = current.callee
          const property = member.computed
            ? staticKey(member.property)
            : member.property.type === 'Identifier'
              ? member.property.name
              : undefined
          if (
            member.object.type === 'Identifier' &&
            member.object.name === 'cm' &&
            property === 'asset'
          ) {
            const key = staticKey(current.arguments[0])
            if (key !== undefined) keys.add(key)
            else unresolved = 'dynamicKey'
          }
        }
        for (const value of Object.values(current)) {
          if (node(value)) pending.push(value)
          else if (Array.isArray(value))
            for (const child of value) if (node(child)) pending.push(child)
        }
      }
    } catch {
      unresolved = 'invalidDraw'
    }
  }
  return { keys, unresolved }
}

// A tree rebuild may arrive with fresh object identities but identical source.
// Bound retained source text to one million UTF-16 code units across the cache.
const cache = new Map<string, ReturnType<typeof inspectMotionAssetKeys>>()
let cachedLength = 0
const cacheBudget = 1_000_000

export function motionAssetKeys(object: MotionObject) {
  // Omit irrelevant markup. Preserve the length prefix so keys cannot alias.
  const html = /data-asset/i.test(object.html) ? object.html : ''
  const key = html.length + ':' + html + object.draw
  const found = cache.get(key)
  if (found) return found
  const result = inspectMotionAssetKeys(object)
  if (key.length > cacheBudget) return result
  while (cachedLength + key.length > cacheBudget || cache.size >= 256) {
    const oldest = cache.keys().next().value!
    cachedLength -= oldest.length
    cache.delete(oldest)
  }
  cache.set(key, result)
  cachedLength += key.length
  return result
}
