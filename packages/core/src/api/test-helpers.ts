import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CoreApi, type CoreApiCreateOptions } from './core-api'

export const TEMPLATES_DIR = join(
  __dirname,
  '..',
  '..',
  '..',
  '..',
  'templates',
)

export interface ApiFixture {
  api: CoreApi
  events: Array<Record<string, unknown>>
  root: string
  stateRoot: string
}

export function tmp(prefix: string): string {
  return mkdtempSync(join(tmpdir(), prefix))
}

export async function makeApi(
  options: {
    root?: string
    stateRoot?: string
    extra?: Partial<CoreApiCreateOptions>
  } = {},
): Promise<ApiFixture> {
  const root = options.root ?? tmp('emperor-core-api-')
  const stateRoot = options.stateRoot ?? join(root, 'home')
  const events: Array<Record<string, unknown>> = []
  const api = await CoreApi.create({
    root,
    stateRoot,
    stateRootSource: 'explicit',
    emperorHomePrepared: false,
    templatesDir: TEMPLATES_DIR,
    eventSink: (event) => {
      events.push(event)
    },
    previewTools: async () => {
      throw new Error('preview tools are not run in tests')
    },
    ...options.extra,
  })
  return { api, events, root, stateRoot }
}

export async function waitFor(
  check: () => boolean,
  timeoutMs = 5000,
): Promise<void> {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('timed out waiting')
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
}

export function eventOf(
  events: Array<Record<string, unknown>>,
  name: string,
): Record<string, unknown> | undefined {
  return events.find((event) => event.event === name)
}

export function pendingInteractionId(
  events: Array<Record<string, unknown>>,
  name: string,
): string {
  const interaction = eventOf(events, name)?.interaction as
    | { id?: unknown }
    | undefined
  if (typeof interaction?.id !== 'string')
    throw new Error(`no ${name} interaction`)
  return interaction.id
}
