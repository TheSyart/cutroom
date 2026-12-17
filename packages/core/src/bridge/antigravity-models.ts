import { agyVariant, agyFamilyName } from '../model/antigravity-model-id'
import type { CliModelSelection } from '../types/messages'
import type { CliBridgeModel } from './types'

interface ModelOption {
  value: string
  name: string
}

interface SelectOption {
  id: string
  currentValue: string | null
  options: ModelOption[]
}

function selectOption(
  setup: Record<string, unknown>,
  category: string,
): SelectOption | null {
  if (!Array.isArray(setup.configOptions)) return null
  const option = setup.configOptions.find(
    (row) =>
      row?.type === 'select' &&
      (row.id === category || row.category === category),
  )
  if (typeof option?.id !== 'string') return null
  const entries: Array<ModelOption & { options?: ModelOption[] }> =
    Array.isArray(option.options) ? option.options : []
  return {
    id: option.id,
    currentValue:
      typeof option.currentValue === 'string' ? option.currentValue : null,
    options: entries
      .flatMap((entry) =>
        Array.isArray(entry?.options) ? entry.options : [entry],
      )
      .filter((row) => typeof row?.value === 'string')
      .map((row) => ({ value: row.value, name: row.name || row.value })),
  }
}

export function acpModelState(setup: Record<string, unknown>) {
  const legacy = setup.models as
    | {
        currentModelId?: string
        availableModels?: Array<{ modelId: string; name: string }>
      }
    | undefined
  const legacyModels = Array.isArray(legacy?.availableModels)
    ? legacy.availableModels
        .filter((row) => typeof row?.modelId === 'string')
        .map((row) => ({ value: row.modelId, name: row.name || row.modelId }))
    : []
  const model = selectOption(setup, 'model')
  const effort = selectOption(setup, 'thought_level')
  return {
    model,
    effort,
    legacyModels,
    legacyCurrent: legacy?.currentModelId ?? null,
  }
}

const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const

export function groupAgyModels(
  options: readonly ModelOption[],
): CliBridgeModel[] {
  const families = new Map<string, CliBridgeModel>()
  for (const { value, name } of options) {
    const { family, effort } = agyVariant(value)
    let row = families.get(family)
    if (!row) {
      row = {
        slug: family,
        name: agyFamilyName(name, effort),
        description: 'Antigravity CLI 官方账号模型',
        efforts: [],
        defaultEffort: null,
      }
      families.set(family, row)
    }
    if (!effort) row.name = name
    else if (!row.efforts.includes(effort)) row.efforts.push(effort)
  }
  for (const row of families.values()) {
    row.efforts = EFFORTS.filter((effort) => row.efforts.includes(effort))
    row.defaultEffort = row.efforts.includes('high')
      ? 'high'
      : (row.efforts[0] ?? null)
  }
  return [...families.values()]
}

export function acpCatalog(
  setup: ReturnType<typeof acpModelState>,
  cliModels: readonly CliBridgeModel[],
) {
  const cli = new Map(cliModels.map((row) => [row.slug, row]))
  const current = agyVariant(setup.model?.currentValue ?? '').family
  return groupAgyModels([
    ...setup.legacyModels,
    ...(setup.model?.options ?? []),
  ]).map((row) => {
    if (row.slug === current && setup.effort)
      return {
        ...row,
        efforts: setup.effort.options.map((o) => o.value),
        defaultEffort: setup.effort.currentValue,
      }
    return !row.efforts.length && cli.has(row.slug)
      ? { ...cli.get(row.slug)!, name: row.name }
      : row
  })
}

/** Prefer separate ACP selectors. Older servers require the advertised model ID for the requested level. */
export async function selectAcpModel(
  setup: ReturnType<typeof acpModelState>,
  selection: CliModelSelection,
  effort: string | null,
  request: (
    method: string,
    params: Record<string, unknown>,
  ) => Promise<Record<string, unknown>>,
) {
  const { family, effort: suffix } = agyVariant(selection.selected ?? '')
  const level = effort ?? suffix
  let current = setup
  if (!family) {
    selection.confirmed = setup.model?.currentValue ?? setup.legacyCurrent
    selection.source = selection.confirmed ? 'session model state' : null
  } else {
    const listed = setup.model?.options ?? []
    const separate = listed.some((row) => row.value === family)
    const variants = [...listed, ...setup.legacyModels]
    const target = variants.find((row) => {
      const v = agyVariant(row.value)
      return v.family === family && v.effort === level
    })?.value
    const defaultLevel =
      !level &&
      groupAgyModels(variants).find((row) => row.slug === family)?.defaultEffort
    const defaultVariant =
      defaultLevel &&
      variants.find((row) => {
        const variant = agyVariant(row.value)
        return variant.family === family && variant.effort === defaultLevel
      })?.value
    const modelId = separate
      ? family
      : (target ?? (defaultVariant || (!level ? selection.selected : null)))
    if (
      !modelId ||
      (variants.length && !variants.some((row) => row.value === modelId))
    )
      throw new Error(
        `Antigravity 当前会话未提供模型 ${family}${level ? ' 的推理等级 ' + level : ''}`,
      )
    selection.sent = modelId
    if (setup.model && listed.some((row) => row.value === modelId)) {
      current = acpModelState(
        await request('session/set_config_option', {
          configId: setup.model.id,
          value: modelId,
        }),
      )
      selection.confirmed = current.model?.currentValue ?? null
      selection.source = selection.confirmed
        ? 'session/set_config_option'
        : null
      if (selection.confirmed !== modelId)
        throw new Error(
          `Antigravity 未确认模型 ${modelId}（返回 ${selection.confirmed ?? '空'}）`,
        )
      if (!separate) {
        if (level) selection.confirmedEffort = level
        return current
      }
    } else {
      current = acpModelState(await request('session/set_model', { modelId }))
      selection.confirmed = current.legacyCurrent
      selection.source = selection.confirmed
        ? 'session/set_model'
        : 'session/set_model (acknowledged)'
      if (selection.confirmed && selection.confirmed !== modelId)
        throw new Error(`Antigravity 返回了其他模型 ${selection.confirmed}`)
      if (selection.confirmed && level) selection.confirmedEffort = level
      return current
    }
  }
  if (!level) return current
  if (!current.effort?.options.some((row) => row.value === level))
    throw new Error(`Antigravity 当前模型不支持推理等级 ${level}`)
  const readback = acpModelState(
    await request('session/set_config_option', {
      configId: current.effort.id,
      value: level,
    }),
  )
  if (
    readback.effort?.currentValue !== level ||
    (selection.confirmed &&
      readback.model?.currentValue !== selection.confirmed)
  )
    throw new Error(`Antigravity 未确认请求的模型及推理等级 ${level}`)
  selection.confirmedEffort = level
  return readback
}
