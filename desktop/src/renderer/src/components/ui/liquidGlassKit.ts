/**
 * Shared async bridge to `@thegw/liquidglass-vue` (Vue 3.5 port of
 * bilalgursen/liquid-glass).
 *
 * - Dynamically loads `@thegw/liquidglass-vue` together with its precompiled
 *   `@thegw/liquidglass-vue/style.css` into an async split chunk so initial
 *   startup JS (`initialJsBytes`) and global CSS (`globalCssBytes`) budgets
 *   stay untouched.
 * - Exposes verbatim async wrappers for native physics components
 *   (`GlassSwitch`, `GlassCheckbox`, `GlassSlider`, `GlassTabs`,
 *   `GlassBadge`, `GlassButtonGroup`, `GlassLayer`) plus `triggerLiquidGlassSweep()`.
 * - Provides `useLiquidGlassEnabled()` which detects WebGL2 support and
 *   reactively honours `prefers-reduced-transparency: reduce`, falling back
 *   cleanly in jsdom unit tests and reduced-transparency environments.
 */
import {
  computed,
  defineAsyncComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  type ComputedRef,
} from 'vue'
import type { SweepFrom } from '@thegw/liquidglass-vue'

type LiquidGlassModule = typeof import('@thegw/liquidglass-vue')

let kitPromise: Promise<LiquidGlassModule> | null = null
let loadedKit: LiquidGlassModule | null = null

export function loadLiquidGlassKit(): Promise<LiquidGlassModule> {
  if (!kitPromise) {
    kitPromise = Promise.all([
      import('@thegw/liquidglass-vue/style.css'),
      import('@thegw/liquidglass-vue'),
    ]).then(([, mod]) => {
      loadedKit = mod
      return mod
    })
  }
  return kitPromise
}

export const AsyncGlassLayer = defineAsyncComponent(() =>
  loadLiquidGlassKit().then((mod) => mod.GlassLayer),
)
export const AsyncGlassSwitch = defineAsyncComponent(() =>
  loadLiquidGlassKit().then((mod) => mod.GlassSwitch),
)
export const AsyncGlassCheckbox = defineAsyncComponent(() =>
  loadLiquidGlassKit().then((mod) => mod.GlassCheckbox),
)
export const AsyncGlassSlider = defineAsyncComponent(() =>
  loadLiquidGlassKit().then((mod) => mod.GlassSlider),
)
export const AsyncGlassTabs = defineAsyncComponent(() =>
  loadLiquidGlassKit().then((mod) => mod.GlassTabs),
)
export const AsyncGlassBadge = defineAsyncComponent(() =>
  loadLiquidGlassKit().then((mod) => mod.GlassBadge),
)
export const AsyncGlassButtonGroup = defineAsyncComponent(() =>
  loadLiquidGlassKit().then((mod) => mod.GlassButtonGroup),
)

const REDUCED_TRANSPARENCY_QUERY = '(prefers-reduced-transparency: reduce)'

function detectWebGL2Support(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false
  }
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    return false
  }
  return typeof WebGL2RenderingContext !== 'undefined'
}

const hasWebGL2 = detectWebGL2Support()
const reducedTransparency = ref(false)
let mediaQuery: MediaQueryList | null = null
let subscribers = 0

function syncReducedTransparency(): void {
  reducedTransparency.value = Boolean(mediaQuery?.matches)
}

function attachMediaListener(): void {
  if (subscribers === 0 && typeof window !== 'undefined' && window.matchMedia) {
    try {
      mediaQuery = window.matchMedia(REDUCED_TRANSPARENCY_QUERY)
      syncReducedTransparency()
      mediaQuery.addEventListener('change', syncReducedTransparency)
    } catch {
      mediaQuery = null
    }
  }
  subscribers += 1
}

function detachMediaListener(): void {
  subscribers = Math.max(0, subscribers - 1)
  if (subscribers === 0 && mediaQuery) {
    mediaQuery.removeEventListener('change', syncReducedTransparency)
    mediaQuery = null
  }
}

export function useLiquidGlassEnabled(): ComputedRef<boolean> {
  onMounted(attachMediaListener)
  onBeforeUnmount(detachMediaListener)
  return computed(() => hasWebGL2 && !reducedTransparency.value)
}

/**
 * Trigger the official `@thegw/liquidglass-vue` refractive wave sweep
 * (`sweepPage` + `sweepFrom`) synchronously when WebGL2 glass is ready,
 * falling back cleanly and synchronously to `change()` in jsdom or
 * reduced-motion/reduced-transparency environments.
 */
export function triggerLiquidGlassSweep(
  origin: Element | null | undefined,
  change: () => void,
  options?: {
    from?: SweepFrom
    work?: Promise<unknown>
  },
): void {
  if (!hasWebGL2 || reducedTransparency.value || !origin || !loadedKit) {
    change()
    return
  }
  try {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      change()
      return
    }
    const played = loadedKit.sweepPage({
      ...loadedKit.sweepFrom(origin, options?.from ?? 'center'),
      under: null,
      work: options?.work ?? Promise.resolve(),
      change,
    })
    if (!played) change()
  } catch {
    change()
  }
}
