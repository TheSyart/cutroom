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

declare module 'virtual:cutroom-craft-tiers' {
  export type MotionCraftTier =
    | 'full_port'
    | 'full_source'
    | 'crafted'
    | 'style_guide'
  const tiers: Record<string, MotionCraftTier>
  export default tiers
}
