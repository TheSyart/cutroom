declare module 'virtual:cutroom-recipes' {
  const recipes: Record<
    string,
    {
      gl: boolean
      source: string
      paint(
        root: HTMLElement,
        t: number,
        frame: number,
        cm: unknown,
        params: { speed: number; zoom: number },
      ): void
    }
  >
  export default recipes
}
