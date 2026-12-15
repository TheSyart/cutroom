<script setup lang="ts">
/**
 * LiquidGlassLayer — thin verbatim bridge to `@thegw/liquidglass-vue`'s
 * WebGL2 `GlassLayer` physics engine.
 *
 * - Loaded via `liquidGlassKit.ts` so the WebGL2 kit and its stylesheet split
 *   into an async chunk without enlarging initial JS or global CSS budgets.
 * - Automatically disables WebGL2 glass under `prefers-reduced-transparency`
 *   or when WebGL2 is unavailable (e.g. jsdom unit tests), falling back
 *   cleanly to the host's semantic CSS surface.
 * - Presets mirror the official `@thegw/liquidglass-vue` component optics
 *   (`GlassButton`, `GlassInput`, `GlassCard`, `GlassPopover`, `GlassDialog`,
 *   `GlassToaster`).
 */
import { computed } from 'vue'
import type { GlassMaterial, GlassOptics } from '@thegw/liquidglass-vue'
import { AsyncGlassLayer, useLiquidGlassEnabled } from './liquidGlassKit'
import { useTheme } from '../../composables/useTheme'

export type LiquidGlassPreset =
  'pill' | 'tinted' | 'chip' | 'input' | 'card' | 'popover' | 'modal' | 'toast'

const props = withDefaults(
  defineProps<{
    preset?: LiquidGlassPreset
    material?: GlassMaterial
    live?: boolean
    swell?: boolean
    pull?: boolean
    disabled?: boolean
    tint?: number
    blur?: number
    optics?: GlassOptics
  }>(),
  {
    preset: 'pill',
    material: undefined,
    live: false,
    swell: undefined,
    pull: undefined,
    disabled: false,
    tint: undefined,
    blur: undefined,
    optics: undefined,
  },
)

interface PresetConfig {
  material: GlassMaterial
  tint?: number
  blur?: number
  swell: boolean
  pull: boolean
  optics?: GlassOptics
}

const PRESETS: Record<LiquidGlassPreset, PresetConfig> = {
  pill: {
    material: 'clear',
    swell: true,
    pull: false,
  },
  tinted: {
    material: 'tinted',
    swell: true,
    pull: false,
  },
  chip: {
    material: 'clear',
    tint: 0.56,
    blur: 2.5,
    swell: true,
    pull: false,
    optics: {
      borderAlpha: 0.24,
      borderWidth: 0.85,
      rim: 0.9,
      cursorLight: true,
      dark: {
        tint: 0.62,
        borderAlpha: 0.36,
      },
    },
  },
  input: {
    material: 'clear',
    tint: 0.74,
    blur: 3.5,
    swell: false,
    pull: false,
    optics: {
      borderAlpha: 0.22,
      borderWidth: 0.85,
      cursorLight: false,
      shadow: 0.45,
      dark: {
        tint: 0.72,
        borderAlpha: 0.34,
      },
    },
  },
  card: {
    material: 'clear',
    tint: 0.62,
    blur: 3,
    swell: false,
    pull: false,
    optics: {
      bendMode: 'bezel',
      borderAlpha: 0.32,
      borderWidth: 0.95,
      frostMix: 1,
      frostEdge: 1,
      saturation: 1.5,
      refraction: 2.15,
      bendDepth: 0.34,
      bendCurve: 12,
      dispersion: 0.32,
      magnify: 0,
      rimShine: 0.74,
      rim: 0.85,
      inner: 0.55,
      mirror: 1.15,
      cursorLight: false,
      shadow: 0,
      dark: {
        tint: 0.66,
        borderAlpha: 0.45,
        outlineAlpha: 0.17,
      },
    },
  },
  popover: {
    material: 'clear',
    tint: 0.64,
    blur: 6,
    swell: false,
    pull: false,
    optics: {
      bendMode: 'bezel',
      borderAlpha: 0.28,
      borderWidth: 0.9,
      frostMix: 0.94,
      frostEdge: 1.1,
      saturation: 1.45,
      refraction: 1.85,
      bendDepth: 0.28,
      dispersion: 0.24,
      rimShine: 0.65,
      rim: 0.85,
      cursorLight: false,
      dark: {
        tint: 0.74,
        borderAlpha: 0.42,
      },
    },
  },
  modal: {
    material: 'clear',
    tint: 0.72,
    blur: 10.25,
    swell: false,
    pull: false,
    optics: {
      borderAlpha: 0.14,
      borderWidth: 0.5,
      frostMix: 0.92,
      frostEdge: 1.15,
      bendDepth: 0.55,
      bendCurve: 12,
      cursorLight: false,
      dark: {
        tint: 0.8,
        borderAlpha: 0.48,
      },
    },
  },
  toast: {
    material: 'clear',
    tint: 0.64,
    blur: 10.25,
    swell: false,
    pull: false,
    optics: {
      bendMode: 'radial',
      borderAlpha: 0.12,
      borderWidth: 0.5,
      cursorLight: false,
      dark: {
        tint: 0.76,
        borderAlpha: 0.45,
      },
    },
  },
}

const glassEnabled = useLiquidGlassEnabled()
// Recreate only the cached WebGL surface when the palette changes. The
// surrounding control keeps its focus, playback state and keyboard handlers.
const { theme } = useTheme()
const config = computed(() => PRESETS[props.preset])
const effectiveMaterial = computed(
  () => props.material ?? config.value.material,
)
const effectiveTint = computed(() => props.tint ?? config.value.tint)
const effectiveBlur = computed(() => props.blur ?? config.value.blur)
const effectiveSwell = computed(() => props.swell ?? config.value.swell)
const effectivePull = computed(() => props.pull ?? config.value.pull)
const effectiveOptics = computed(() =>
  props.optics
    ? { ...config.value.optics, ...props.optics }
    : config.value.optics,
)
const active = computed(() => glassEnabled.value && !props.disabled)
</script>

<template>
  <AsyncGlassLayer
    v-if="active"
    :key="theme"
    :material="effectiveMaterial"
    :tint="effectiveTint"
    :blur="effectiveBlur"
    :live="live"
    :swell="effectiveSwell"
    :pull="effectivePull"
    :optics="effectiveOptics"
    :disabled="disabled"
  />
</template>
