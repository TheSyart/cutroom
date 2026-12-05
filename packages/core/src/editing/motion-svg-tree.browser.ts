import type { MotionSvgTree } from './motion-svg-tree'

export function parseMotionSvg(html: string): MotionSvgTree<Element> {
  const template = document.createElement('template')
  template.innerHTML = html
  return {
    roots: template.content.children,
    children: (element) => element.children,
    parent: (element) => element.parentElement,
    tag: (element) => element.localName,
    isSvg: (element) => element.namespaceURI === 'http://www.w3.org/2000/svg',
    attr: (element, name) => element.getAttribute(name) ?? '',
    title: (element) =>
      Array.from(element.children)
        .find((child) => child.localName === 'title')
        ?.textContent?.trim() ?? '',
  }
}
