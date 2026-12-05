import { app } from 'electron'
import * as path from 'node:path'
import type { CoreApi } from '@emperor/core/api'
import type { DictationService } from './dictation/dictation-service'
import { type ResolvedConfig } from './config'

/** Values replaced when Core restarts; handlers always consult the active runtime. */
export interface DesktopRuntime {
  config: ResolvedConfig
  legacyRuntimeRoot: string
  packagedRuntimeRevision: string
  coreApi: CoreApi | null
  dictation: DictationService | null
  runtimeReady: boolean
  shutdownRequested: boolean
}

export function brandOutroDirectory(mainDir: string): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'brand-outro')
    : path.resolve(mainDir, '../../../assets/brand/outro')
}

export function errMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  return String(err)
}
