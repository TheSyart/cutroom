import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { isAbsolute, join, resolve } from 'node:path'
import { z } from 'zod'
import { EmperorError } from '../errors'
import type { SecretSealer } from '../security/secret-sealer'
import { declaredVersion } from '../store/persistence'
import {
  CUTROOM_CONFIG_SCHEMA_VERSION,
  LOCAL_MODEL_PROVIDERS,
  loadRepoCutroomDefaults,
  normalizeCutroomCompactionSettings,
  normalizeCutroomModelDefaults,
  type CutroomCompactionSettings,
  type CutroomDefaults,
  type CutroomModelDefaults,
} from './cutroom-defaults'
import {
  cutroomConfigPath,
  hasCutroomConfig,
  mutateCutroomConfigRaw,
  readCutroomConfigRaw,
  withCutroomConfigLock,
  writeCutroomConfigRaw,
} from './cutroom-config-io'
import {
  LEGACY_LOCAL_CONFIG_FILE,
  LOCAL_CONFIG_FILE,
  parseLocalConfig,
  validDownloadDirectory,
} from './local-config'
import {
  MODEL_CONFIG_FILE,
  loadModelConfig,
  type ModelExecutionPolicy,
} from './model-config'
import { WEB_SEARCH_CONFIG_FILE } from './web-search-config'

export {
  BUILTIN_CUTROOM_DEFAULTS,
  CUTROOM_CONFIG_FILE,
  CUTROOM_CONFIG_SCHEMA_VERSION,
  DEFAULT_LOCAL_CONTEXT_WINDOW_TOKENS,
  DEFAULT_LOCAL_MAX_OUTPUT_TOKENS,
  DEFAULT_MODEL_CONTEXT_WINDOW_TOKENS,
  DEFAULT_MODEL_MAX_OUTPUT_TOKENS,
  LOCAL_MODEL_PROVIDERS,
  loadRepoCutroomDefaults,
  normalizeCutroomCompactionSettings,
  normalizeCutroomModelDefaults,
  type CutroomCompactionSettings,
  type CutroomDefaults,
  type CutroomModelDefaults,
} from './cutroom-defaults'
export {
  cutroomConfigPath,
  hasCutroomConfig,
  mutateCutroomConfigRaw,
  readCutroomConfigRaw,
  withCutroomConfigLock,
  writeCutroomConfigRaw,
} from './cutroom-config-io'

export interface CutroomConfigMigrationReceipt {
  migratedAt: string
  files: string[]
  upgradedModelEntries: string[]
}

export interface CutroomConfigSummary {
  path: string
  exists: boolean
  schemaVersion: number
  models: {
    defaults: CutroomModelDefaults
  }
  compaction: CutroomCompactionSettings
  editing: {
    defaultProjectsDir: string | null
  }
  migratedFrom: CutroomConfigMigrationReceipt | null
}

export const cutroomConfigUpdateSchema = z
  .object({
    models: z
      .object({
        defaults: z
          .object({
            contextWindowTokens: z
              .number()
              .int()
              .min(8_192)
              .max(10_000_000)
              .optional(),
            maxTokens: z.number().int().min(512).max(1_000_000).optional(),
            localContextWindowTokens: z
              .number()
              .int()
              .min(4_096)
              .max(2_000_000)
              .optional(),
            localMaxTokens: z.number().int().min(512).max(256_000).optional(),
          })
          .strict()
          .optional(),
      })
      .strict()
      .optional(),
    compaction: z
      .object({
        auto: z.boolean().optional(),
        thresholdRatio: z.number().min(0.5).max(0.95).optional(),
        headroomTokens: z.number().int().min(0).max(262_144).optional(),
        retainRatio: z.number().min(0.05).max(0.4).optional(),
        maxTokens: z.number().int().min(1_024).max(262_144).optional(),
      })
      .strict()
      .optional(),
    editing: z
      .object({
        defaultProjectsDir: z
          .string()
          .trim()
          .min(1)
          .max(4096)
          .nullable()
          .optional(),
      })
      .strict()
      .optional(),
  })
  .strict()

export type CutroomConfigPatch = z.infer<typeof cutroomConfigUpdateSchema>

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

async function readOptionalJson(
  filePath: string,
): Promise<Record<string, unknown> | null> {
  if (!existsSync(filePath)) return null
  try {
    const parsed: unknown = JSON.parse(await readFile(filePath, 'utf8'))
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

function shouldAutoUpgradeContextWindow(
  entry: Record<string, unknown>,
  targetContextWindow: number,
): boolean {
  const provider =
    typeof entry.provider === 'string'
      ? entry.provider.trim().toLowerCase()
      : ''
  if (LOCAL_MODEL_PROVIDERS.has(provider)) return false
  const current = entry.contextWindowTokens
  if (
    typeof current !== 'number' ||
    !Number.isFinite(current) ||
    current >= targetContextWindow
  )
    return false
  const metadata = asRecord(entry.metadata)
  const locked = Array.isArray(metadata.userLocked) ? metadata.userLocked : []
  if (locked.includes('contextWindowTokens')) return false
  return true
}

function buildDefaultCutroomDocument(
  defaults: CutroomDefaults,
): Record<string, unknown> {
  const local = parseLocalConfig({})
  return {
    schemaVersion: CUTROOM_CONFIG_SCHEMA_VERSION,
    models: {
      activeModelId: null,
      defaults: structuredClone(defaults.models.defaults),
      entries: [],
    },
    compaction: structuredClone(defaults.compaction),
    editing: {
      defaultProjectsDir: defaults.editing.defaultProjectsDir,
    },
    media: structuredClone(defaults.media),
    webSearch: {
      enabled: defaults.webSearch.enabled,
      provider: defaults.webSearch.provider,
    },
    imageGeneration: {
      enabled: defaults.imageGeneration.enabled,
      preferredProvider: defaults.imageGeneration.preferredProvider,
      defaultQuality: defaults.imageGeneration.defaultQuality,
    },
    preferences: {
      webui: local.webui,
      desktopPet: local.desktopPet,
      prompt: local.prompt,
      browser: local.browser,
      webFetch: local.webTools.webFetch,
      sessions: local.sessions,
      taskBudget: local.taskBudget,
      updates: local.updates,
    },
  }
}

/**
 * Ensure `<stateRoot>/cutroom.config.json` exists.
 *
 * On first startup where legacy scattered files (`model_config.json`, `settings.json`,
 * `video-analysis.json`, `web-search.json`, `image-generation.json`) exist without
 * `cutroom.config.json`, merges them losslessly (preserving all sealed `el1:` secrets
 * and leaving the original files untouched as read-only backups), and upgrades
 * non-userLocked cloud/subscription models below 1M to the Cutroom default (1,000,000).
 */
export async function ensureCutroomConfig(
  stateRoot: string,
  opts: {
    runtimeRoot?: string
    sealer?: SecretSealer | null
  } = {},
): Promise<{
  path: string
  migrated: boolean
  upgradedModelEntries: string[]
}> {
  const defaults = loadRepoCutroomDefaults(opts.runtimeRoot)
  const targetPath = cutroomConfigPath(stateRoot)
  return withCutroomConfigLock(stateRoot, async () => {
    if (existsSync(targetPath)) {
      return { path: targetPath, migrated: false, upgradedModelEntries: [] }
    }

    // REL-03 safety: never shadow legacy settings.json / model_config.json written
    // by a newer build (they must remain read-only and refuse writes).
    const settingsPath = join(stateRoot, LOCAL_CONFIG_FILE)
    const legacySettingsPath = join(stateRoot, LEGACY_LOCAL_CONFIG_FILE)
    const modelFilePath = join(stateRoot, MODEL_CONFIG_FILE)
    const rawSettingsCheck = await readOptionalJson(settingsPath)
    const rawModelCheck = await readOptionalJson(modelFilePath)
    const settingsVer = rawSettingsCheck
      ? declaredVersion(rawSettingsCheck, 'version')
      : null
    const modelVer = rawModelCheck
      ? declaredVersion(rawModelCheck, 'schemaVersion')
      : null
    if (
      (settingsVer !== null && settingsVer > 1) ||
      (modelVer !== null && modelVer > 2)
    ) {
      return { path: targetPath, migrated: false, upgradedModelEntries: [] }
    }

    const doc = buildDefaultCutroomDocument(defaults)
    const migratedFiles: string[] = []
    const upgradedModelEntries: string[] = []

    // 1. Legacy settings.json (or emperor.local.json)
    const rawSettings =
      rawSettingsCheck ?? (await readOptionalJson(legacySettingsPath))
    if (rawSettings) {
      migratedFiles.push(
        existsSync(settingsPath) ? LOCAL_CONFIG_FILE : LEGACY_LOCAL_CONFIG_FILE,
      )
      const parsed = parseLocalConfig(rawSettings)
      const prefs: Record<string, unknown> = {
        webui: parsed.webui,
        desktopPet: parsed.desktopPet,
        prompt: parsed.prompt,
        browser: parsed.browser,
        webFetch: parsed.webTools.webFetch,
        sessions: parsed.sessions,
        taskBudget: parsed.taskBudget,
        updates: parsed.updates,
      }
      if ('enabledPlugins' in rawSettings) {
        prefs.enabledPlugins = rawSettings.enabledPlugins
      }
      doc.preferences = prefs
      doc.editing = {
        defaultProjectsDir: parsed.editing.defaultProjectsDir,
      }
      const ws = asRecord(doc.webSearch)
      ws.enabled = parsed.webTools.webSearch
      doc.webSearch = ws
      const ig = asRecord(doc.imageGeneration)
      ig.enabled = parsed.mediaTools.imageGeneration
      doc.imageGeneration = ig
    }

    // 2. Legacy model_config.json (preserve sealed el1: keys & migrate v1 if needed)
    if (existsSync(modelFilePath)) {
      migratedFiles.push(MODEL_CONFIG_FILE)
      let rawModel = rawModelCheck
      if (rawModel && rawModel.schemaVersion !== 2) {
        // Trigger v1 -> v2 migration on the legacy file first (creates v1 backup)
        await loadModelConfig(modelFilePath, {
          create: false,
          sealer: opts.sealer,
        }).catch(() => undefined)
        rawModel = await readOptionalJson(modelFilePath)
      }
      if (rawModel && rawModel.schemaVersion === 2) {
        const rawEntries = Array.isArray(rawModel.models)
          ? rawModel.models.map((item) => structuredClone(item))
          : []
        const targetCtx = defaults.models.defaults.contextWindowTokens
        const upgradedEntries = rawEntries.map((item) => {
          if (!item || typeof item !== 'object' || Array.isArray(item))
            return item
          const record = item as Record<string, unknown>
          if (shouldAutoUpgradeContextWindow(record, targetCtx)) {
            const label =
              (typeof record.displayName === 'string' && record.displayName) ||
              (typeof record.modelId === 'string' && record.modelId) ||
              (typeof record.entryId === 'string' && record.entryId) ||
              'unknown'
            upgradedModelEntries.push(label)
            return {
              ...record,
              contextWindowTokens: targetCtx,
            }
          }
          return record
        })
        const modelsSection: Record<string, unknown> = {
          activeModelId:
            typeof rawModel.activeModelId === 'string'
              ? rawModel.activeModelId
              : null,
          defaults: structuredClone(defaults.models.defaults),
          entries: upgradedEntries,
        }
        if (rawModel.policy && typeof rawModel.policy === 'object') {
          modelsSection.policy = rawModel.policy as ModelExecutionPolicy
        }
        doc.models = modelsSection
      }
    }

    // 3. Legacy video-analysis.json
    const analysisPath = join(stateRoot, 'video-analysis.json')
    const rawAnalysis = await readOptionalJson(analysisPath)
    if (rawAnalysis) {
      migratedFiles.push('video-analysis.json')
      doc.media = {
        ...asRecord(doc.media),
        ...rawAnalysis,
      }
    }

    // 4. Legacy web-search.json
    const webSearchPath = join(stateRoot, WEB_SEARCH_CONFIG_FILE)
    const rawWebSearch = await readOptionalJson(webSearchPath)
    if (rawWebSearch) {
      migratedFiles.push(WEB_SEARCH_CONFIG_FILE)
      const ws = asRecord(doc.webSearch)
      if (rawWebSearch.provider === 'deepseek') ws.provider = 'deepseek'
      if (typeof rawWebSearch.sealedDeepSeekApiKey === 'string') {
        ws.sealedDeepSeekApiKey = rawWebSearch.sealedDeepSeekApiKey
      }
      doc.webSearch = ws
    }

    // 5. Legacy image-generation.json
    const imageGenPath = join(stateRoot, 'image-generation.json')
    const rawImageGen = await readOptionalJson(imageGenPath)
    if (rawImageGen) {
      migratedFiles.push('image-generation.json')
      const ig = asRecord(doc.imageGeneration)
      if (
        rawImageGen.preferredProvider === 'auto' ||
        rawImageGen.preferredProvider === 'gemini_subscription' ||
        rawImageGen.preferredProvider === 'gpt_subscription' ||
        rawImageGen.preferredProvider === 'grok_subscription'
      ) {
        ig.preferredProvider = rawImageGen.preferredProvider
      }
      if (
        rawImageGen.defaultQuality === 'standard' ||
        rawImageGen.defaultQuality === 'high'
      ) {
        ig.defaultQuality = rawImageGen.defaultQuality
      }
      doc.imageGeneration = ig
    }

    if (migratedFiles.length > 0) {
      doc.migratedFrom = {
        migratedAt: new Date().toISOString(),
        files: migratedFiles,
        upgradedModelEntries,
      }
    }

    await writeCutroomConfigRaw(stateRoot, doc)
    return {
      path: targetPath,
      migrated: migratedFiles.length > 0,
      upgradedModelEntries,
    }
  })
}

export async function readCutroomModelDefaults(
  stateRoot: string,
  runtimeRoot?: string,
): Promise<CutroomModelDefaults> {
  const base = loadRepoCutroomDefaults(runtimeRoot).models.defaults
  const raw = await readCutroomConfigRaw(stateRoot)
  if (!raw) return base
  const models = asRecord(raw.models)
  return normalizeCutroomModelDefaults(models.defaults, base)
}

export async function readCutroomCompactionSettings(
  stateRoot: string,
  runtimeRoot?: string,
): Promise<CutroomCompactionSettings> {
  const base = loadRepoCutroomDefaults(runtimeRoot).compaction
  const raw = await readCutroomConfigRaw(stateRoot)
  if (!raw) return base
  return normalizeCutroomCompactionSettings(raw.compaction, base)
}

export async function describeCutroomConfig(
  stateRoot: string,
  runtimeRoot?: string,
): Promise<CutroomConfigSummary> {
  const path = cutroomConfigPath(stateRoot)
  const exists = existsSync(path)
  const defaults = loadRepoCutroomDefaults(runtimeRoot)
  const raw = exists ? await readCutroomConfigRaw(stateRoot) : null
  const models = asRecord(raw?.models)
  const editing = asRecord(raw?.editing)
  const migratedRaw = raw?.migratedFrom
  const migratedFrom: CutroomConfigMigrationReceipt | null =
    migratedRaw &&
    typeof migratedRaw === 'object' &&
    !Array.isArray(migratedRaw) &&
    typeof (migratedRaw as Record<string, unknown>).migratedAt === 'string'
      ? {
          migratedAt: String(
            (migratedRaw as Record<string, unknown>).migratedAt,
          ),
          files: Array.isArray((migratedRaw as Record<string, unknown>).files)
            ? (
                (migratedRaw as Record<string, unknown>).files as unknown[]
              ).filter((item): item is string => typeof item === 'string')
            : [],
          upgradedModelEntries: Array.isArray(
            (migratedRaw as Record<string, unknown>).upgradedModelEntries,
          )
            ? (
                (migratedRaw as Record<string, unknown>)
                  .upgradedModelEntries as unknown[]
              ).filter((item): item is string => typeof item === 'string')
            : [],
        }
      : null

  return {
    path,
    exists,
    schemaVersion:
      typeof raw?.schemaVersion === 'number'
        ? raw.schemaVersion
        : CUTROOM_CONFIG_SCHEMA_VERSION,
    models: {
      defaults: normalizeCutroomModelDefaults(
        models.defaults,
        defaults.models.defaults,
      ),
    },
    compaction: normalizeCutroomCompactionSettings(
      raw?.compaction,
      defaults.compaction,
    ),
    editing: {
      defaultProjectsDir: validDownloadDirectory(editing.defaultProjectsDir),
    },
    migratedFrom,
  }
}

export async function updateCutroomConfig(
  stateRoot: string,
  input: CutroomConfigPatch,
  runtimeRoot?: string,
): Promise<CutroomConfigSummary> {
  const patch = cutroomConfigUpdateSchema.parse(input)
  if (!hasCutroomConfig(stateRoot)) {
    await ensureCutroomConfig(stateRoot, { runtimeRoot })
  }
  const defaults = loadRepoCutroomDefaults(runtimeRoot)
  if (patch.editing?.defaultProjectsDir !== undefined) {
    const dir = patch.editing.defaultProjectsDir
    if (dir !== null && !isAbsolute(dir)) {
      throw new EmperorError(
        '默认工作区路径必须是绝对路径。',
        'invalid_project_path',
      )
    }
  }

  await mutateCutroomConfigRaw(stateRoot, (doc) => {
    const models = asRecord(doc.models)
    const currentModelDefaults = normalizeCutroomModelDefaults(
      models.defaults,
      defaults.models.defaults,
    )
    if (patch.models?.defaults) {
      const nextDefaults = normalizeCutroomModelDefaults(
        { ...currentModelDefaults, ...patch.models.defaults },
        defaults.models.defaults,
      )
      doc.models = {
        ...models,
        defaults: nextDefaults,
      }
    }

    const currentCompaction = normalizeCutroomCompactionSettings(
      doc.compaction,
      defaults.compaction,
    )
    if (patch.compaction) {
      doc.compaction = normalizeCutroomCompactionSettings(
        { ...currentCompaction, ...patch.compaction },
        defaults.compaction,
      )
    }

    if (patch.editing?.defaultProjectsDir !== undefined) {
      const editing = asRecord(doc.editing)
      doc.editing = {
        ...editing,
        defaultProjectsDir:
          patch.editing.defaultProjectsDir === null
            ? null
            : resolve(patch.editing.defaultProjectsDir),
      }
    }

    return doc
  })

  return describeCutroomConfig(stateRoot, runtimeRoot)
}
