// @vitest-environment jsdom
// MOD-04: the composer's model menu ends with 添加模型…, which asks the
// owner to open the add-model dialog.
import { createApp, h, nextTick, type App } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ModelEntry } from '../../types'
import ModelPicker from './ModelPicker.vue'

let app: App | null = null

afterEach(() => {
  app?.unmount()
  app = null
  document.body.innerHTML = ''
})

async function flush(): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
  }
}

describe('ModelPicker › 添加模型…', () => {
  it('offers 添加模型… under the model list and emits add-model', async () => {
    const onAddModel = vi.fn()
    const host = document.createElement('div')
    document.body.append(host)
    app = createApp(() =>
      h(ModelPicker, {
        entries: [
          {
            entryId: 'main',
            provider: 'deepseek',
            modelId: 'deepseek-flash',
            effectiveDisplayName: 'Main',
          } as ModelEntry,
        ],
        activeId: 'main',
        label: 'Main',
        reasoningLabel: '',
        reasoningValue: '',
        reasoningOptions: [],
        providerOptions: [],
        onAddModel,
      }),
    )
    app.mount(host)
    await flush()
    host.querySelector<HTMLButtonElement>('button')!.click()
    await flush()
    const add = document.querySelector<HTMLElement>('[data-add-model]')
    expect(add?.textContent?.trim()).toBe('添加模型…')
    add!.click()
    await flush()
    expect(onAddModel).toHaveBeenCalledOnce()
  })
})

describe('ModelPicker › effort descriptions (KRN-07)', () => {
  it('shows the note under an effort option', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    app = createApp(() =>
      h(ModelPicker, {
        entries: [
          {
            entryId: 'main',
            provider: 'deepseek',
            modelId: 'deepseek-flash',
            effectiveDisplayName: 'Main',
          } as ModelEntry,
        ],
        activeId: 'main',
        label: 'Main',
        reasoningLabel: 'High',
        reasoningValue: 'high',
        reasoningOptions: [
          { value: null, label: 'Default' },
          { value: 'low', label: 'Low' },
          {
            value: 'high',
            label: 'High',
            description: '选「中」时也按「高」发送',
          },
        ],
        providerOptions: [],
      }),
    )
    app.mount(host)
    await flush()
    host.querySelector<HTMLButtonElement>('button')!.click()
    await flush()
    const effortRow = [
      ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ].find((item) => item.textContent?.includes('思考强度'))!
    effortRow.click()
    await flush()
    const high = [
      ...document.querySelectorAll<HTMLElement>(
        '[aria-label="思考强度"] [role="menuitem"]',
      ),
    ].find((item) => item.textContent?.includes('High'))!
    expect(high.textContent).toContain('选「中」时也按「高」发送')
  })
})

it('puts project motion directly below model effort and changes only the chosen setting', async () => {
  const host = document.createElement('div')
  document.body.append(host)
  const selectMotion = vi.fn()
  const selectReasoning = vi.fn()
  app = createApp(() =>
    h(ModelPicker, {
      entries: [{
        entryId: 'main',
        provider: 'deepseek',
        modelId: 'deepseek-flash',
        effectiveDisplayName: 'Main',
      } as ModelEntry],
      activeId: 'main',
      label: 'Main',
      reasoningLabel: '中',
      reasoningValue: 'medium',
      reasoningOptions: [
        { value: null, label: '默认' },
        { value: 'medium', label: '中' },
        { value: 'high', label: '高' },
      ],
      providerOptions: [],
      motionIntensity: 'low',
      onSelectMotionIntensity: selectMotion,
      onSelectReasoning: selectReasoning,
    }),
  )
  app.mount(host)
  const trigger = host.querySelector<HTMLButtonElement>('button')!
  trigger.click()
  await flush()
  const rows = () =>
    [...document.querySelectorAll<HTMLButtonElement>('[data-pane="root"] [role="menuitem"]')]
  expect(rows().map(row => row.querySelector('.item-label')?.textContent?.trim()))
    .toEqual(['模型', '思考强度', '动效强度'])
  expect(rows()[2]?.textContent).toContain('低')

  rows()[2]!.click()
  await flush()
  document.querySelector('[data-pane="motion"] [role="menuitem"]')!
    .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await flush()
  expect(document.activeElement).toBe(rows()[2])
  rows()[2]!.click()
  await flush()
  document.querySelectorAll<HTMLButtonElement>('[data-pane="motion"] [role="menuitem"]')[3]!.click()
  await flush()
  expect(selectMotion).toHaveBeenCalledWith('high')
  expect(selectReasoning).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(trigger)
})
