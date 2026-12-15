export function createGl(): {
  frame(id: string, t: number, zoom: number, preview: boolean): unknown
  dispose(): void
}
