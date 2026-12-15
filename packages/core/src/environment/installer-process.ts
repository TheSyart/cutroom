import type { EnvironmentStepExecutionContext } from './jobs'
import type {
  EnvironmentProcessResult,
  EnvironmentProcessRequest,
} from './process-runner'

export const INSTALL_TIMEOUT_MS = 30 * 60 * 1_000
export const MAX_INSTALL_OUTPUT_BYTES = 1024 * 1024

export function installerRequest(
  executable: string,
  args: readonly string[],
  env: EnvironmentProcessRequest['env'],
  signal: AbortSignal,
): EnvironmentProcessRequest {
  return {
    executable,
    args: [...args],
    env,
    timeoutMs: INSTALL_TIMEOUT_MS,
    maxOutputBytes: MAX_INSTALL_OUTPUT_BYTES,
    signal,
  }
}

export async function logProcessResult(
  context: EnvironmentStepExecutionContext,
  result: EnvironmentProcessResult,
  rebootIsSuccess = false,
): Promise<void> {
  await context.log({
    level:
      result.status === 'completed' &&
      (result.exitCode === 0 || (rebootIsSuccess && result.exitCode === 3010))
        ? 'info'
        : 'error',
    kind: 'installer_process',
    message: `Installer process ${result.status}.`,
    details: {
      status: result.status,
      exitCode: result.exitCode,
      durationMs: result.durationMs,
      stdout: result.stdout,
      stderr: result.stderr,
    },
  })
}
