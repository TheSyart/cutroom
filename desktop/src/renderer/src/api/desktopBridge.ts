import type { DesktopBridge } from '../../../shared/bridge-contract'

/** Standalone browser previews and tests may provide only the capabilities they exercise. */
export function desktopBridge(): Partial<DesktopBridge> | undefined {
  return (globalThis as { window?: { emperor?: Partial<DesktopBridge> } })
    .window?.emperor
}
