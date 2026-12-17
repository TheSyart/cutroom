export function createGl(): {
  frame(
    id: string,
    t: number,
    zoom: number,
    preview: boolean,
    resolution?: number,
  ): unknown
  dispose(): void
}
