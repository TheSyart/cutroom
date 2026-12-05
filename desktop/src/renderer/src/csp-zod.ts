// Configure the renderer's existing Zod instance before any shared schemas are
// constructed. Its default JIT probes Function(), which violates script-src.
import { config } from 'zod/v4'

config({ jitless: true })

export * from 'zod/v4'
export { default } from 'zod/v4'
