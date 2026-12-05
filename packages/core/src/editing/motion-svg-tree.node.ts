import { parseFragment, type DefaultTreeAdapterMap } from 'parse5'
import type { MotionSvgTree } from './motion-svg-tree'

type Element = DefaultTreeAdapterMap['element']
const isElement = (node: DefaultTreeAdapterMap['childNode']): node is Element =>
  'tagName' in node

export function parseMotionSvg(html: string): MotionSvgTree<Element> {
  return {
    roots: parseFragment(html).childNodes.filter(isElement),
    children: (element) => element.childNodes.filter(isElement),
    parent: (element) =>
      element.parentNode && 'tagName' in element.parentNode
        ? element.parentNode
        : null,
    tag: (element) => element.tagName,
    isSvg: (element) => element.namespaceURI === 'http://www.w3.org/2000/svg',
    attr: (element, key) =>
      element.attrs.find((attr) => attr.name === key)?.value ?? '',
    title: (element) => {
      const title = element.childNodes.find(
        (node) => isElement(node) && node.tagName === 'title',
      )
      if (!title || !isElement(title)) return ''
      const pending = [...title.childNodes].reverse()
      let text = ''
      while (pending.length) {
        const node = pending.pop()!
        if ('value' in node) text += node.value
        else if (isElement(node)) {
          for (let i = node.childNodes.length - 1; i >= 0; i--)
            pending.push(node.childNodes[i]!)
        }
      }
      return text.trim()
    },
  }
}
