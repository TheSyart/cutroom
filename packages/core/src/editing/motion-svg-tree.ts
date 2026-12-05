/** The small set of DOM operations used to address parts in one motion object. */
export interface MotionSvgTree<Element> {
  roots: ArrayLike<Element>
  children(element: Element): ArrayLike<Element>
  parent(element: Element): Element | null
  tag(element: Element): string
  isSvg(element: Element): boolean
  attr(element: Element, name: string): string
  title(element: Element): string
}
