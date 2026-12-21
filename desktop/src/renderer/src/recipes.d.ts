declare module 'virtual:cutroom-shots' {
  export interface Shot {
    id: string
    name: string
    category: '基础镜头' | '场景运镜' | '平面与图层' | '转场'
    purpose: string
    technique: string
    medium: string
    spatial: boolean
    version: string
    guide: string
    english: string
    move: string
    use: string
    check: string
    diagram?: {
      view: '侧视' | '俯视'
      path: string
      frames: number[][]
    }
  }
  const shots: readonly Shot[]
  export default shots
}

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
    'full_port' | 'full_source' | 'crafted' | 'style_guide'
  const tiers: Record<string, MotionCraftTier>
  export default tiers
}
