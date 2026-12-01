import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { isAbsolute, join, resolve } from 'node:path'
import { writeJsonAtomic } from '../store/atomic-json'
import { assertNotNewerSync } from '../store/persistence'
import {
  CUTROOM_CONFIG_FILE,
  CUTROOM_CONFIG_SCHEMA_VERSION,
} from './cutroom-defaults'

const cutroomLocks = new Map<string, Promise<void>>()

export function cutroomConfigPath(
  stateRoot: string,
  opts: { allowEnvOverride?: boolean } = {},
): string {
  if (opts.allowEnvOverride !== false) {
    const override = process.env.CUTROOM_CONFIG_PATH?.trim()
    if (override && isAbsolute(override)) return resolve(override)
  }
  return join(resolve(stateRoot), CUTROOM_CONFIG_FILE)
}

export function hasCutroomConfig(stateRoot: string): boolean {
  return existsSync(cutroomConfigPath(stateRoot))
}

export async function withCutroomConfigLock<T>(
  stateRoot: string,
  fn: () => Promise<T>,
): Promise<T> {
  const key = cutroomConfigPath(stateRoot)
  const prev = cutroomLocks.get(key) ?? Promise.resolve()
  let release!: () => void
  const gate = new Promise<void>((res) => {
    release = res
  })
  const tail = prev.then(() => gate)
  cutroomLocks.set(key, tail)
  await prev
  try {
    return await fn()
  } finally {
    release()
    if (cutroomLocks.get(key) === tail) cutroomLocks.delete(key)
  }
}

export async function readCutroomConfigRaw(
  stateRoot: string,
): Promise<Record<string, unknown> | null> {
  const path = cutroomConfigPath(stateRoot)
  if (!existsSync(path)) return null
  try {
    const parsed: unknown = JSON.parse(await readFile(path, 'utf8'))
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export async function writeCutroomConfigRaw(
  stateRoot: string,
  doc: Record<string, unknown>,
): Promise<string> {
  const path = cutroomConfigPath(stateRoot)
  assertNotNewerSync(path, 'schemaVersion', CUTROOM_CONFIG_SCHEMA_VERSION)
  const payload = {
    schemaVersion: CUTROOM_CONFIG_SCHEMA_VERSION,
    ...doc,
  }
  await writeJsonAtomic(path, payload, { mode: 0o600 })
  return path
}

export async function mutateCutroomConfigRaw(
  stateRoot: string,
  mutate: (
    current: Record<string, unknown>,
  ) => Record<string, unknown> | Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  return withCutroomConfigLock(stateRoot, async () => {
    const current = (await readCutroomConfigRaw(stateRoot)) ?? {
      schemaVersion: CUTROOM_CONFIG_SCHEMA_VERSION,
    }
    const next = await mutate(structuredClone(current))
    await writeCutroomConfigRaw(stateRoot, next)
    return next
  })
}
