// @vitest-environment jsdom
// UI-S13: the line under a user message names a delivery only when it
// means something to the reader — 运行中插入 and 定时任务 — and never shows
// the raw source value (`chat`).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, type App } from 'vue'
import type { UserChatData, UserChatNode } from '../../../conversation/types'
import { provideChatContext, createExpansionStore } from '../chatContext'
import { imageViewer, closeImageViewer } from '../../ui/imageViewer'
import UserBubble from './UserBubble.vue'

let app: App | undefined
let element: HTMLDivElement | undefined
afterEach(() => {
  app?.unmount()
  element?.remove()
  app = undefined
  element = undefined
})

function node(patch: Partial<UserChatData>): UserChatNode {
  return {
    key: 'user:m1',
    kind: 'user',
    id: 'm1',
    target: 'chat',
    anchorSeq: 1,
    visibility: 'visible',
    turn: 1,
    step: null,
    data: {
      messageId: 'm1',
      seq: 1,
      time: 0,
      content: [{ type: 'text', text: '派遣子智能体查看项目' }],
      text: '派遣子智能体查看项目',
      attachments: [],
      steering: false,
      ...patch,
    },
  } as UserChatNode
}

async function sourceLine(
  patch: Partial<UserChatData>,
): Promise<string | null> {
  element = document.createElement('div')
  document.body.append(element)
  app = createApp({ render: () => h(UserBubble, { node: node(patch) }) })
  app.mount(element)
  await nextTick()
  return element.querySelector('.source')?.textContent?.trim() ?? null
}

describe('UserBubble source line (UI-S13)', () => {
  it('shows nothing for a plain prompt, whatever its raw source says', async () => {
    expect(await sourceLine({ source: 'chat' })).toBeNull()
    app?.unmount()
    element?.remove()
    expect(await sourceLine({})).toBeNull()
    app?.unmount()
    element?.remove()
    expect(await sourceLine({ source: 'api' })).toBeNull()
  })

  it('names a message inserted into a running turn', async () => {
    expect(await sourceLine({ source: 'chat', steering: true })).toBe(
      '运行中插入',
    )
  })

  it('names a message the scheduler sent', async () => {
    expect(await sourceLine({ source: 'scheduler' })).toBe('定时任务')
  })
})

it('restores legacy timeline spans in the tray, inline skills in the body, and original files on edit', async () => {
  const text = '留【片】删【片】 /review'
  const references = [
    {
      kind: 'timeline' as const,
      id: 'ref-1',
      label: '片',
      start: 5,
      end: 8,
      timeline: {
        sessionId: 'session',
        projectId: 'project',
        projectName: '影片',
        revision: 3,
        target: { kind: 'subtitle' as const, id: 'sub-1' },
        start: 2,
        end: 3,
        excerpt: '对白',
      },
    },
    {
      kind: 'skill' as const,
      id: 'review',
      label: 'Review',
      start: 9,
      end: 16,
    },
  ]
  const attachments = [
    {
      id: 'att_2026-11_12345678',
      name: '参考图.png',
      mime: 'image/png',
      kind: 'image',
      size: 20,
    },
    {
      id: 'att_2026-11_abcdef12',
      name: '分镜.txt',
      mime: 'text/plain',
      kind: 'text',
      size: 32,
    },
  ]
  const editMessage = vi.fn()
  element = document.createElement('div')
  document.body.append(element)
  app = createApp({
    setup() {
      provideChatContext({
        sessionId: () => 'session',
        expansion: createExpansionStore(),
        actions: { editMessage, inspect() {}, openSubagent() {} },
      })
      return () =>
        h(UserBubble, { node: node({ text, references, attachments }) })
    },
  })
  app.mount(element)
  const tray = element.querySelector('.message-attachments')!
  const body = element.querySelector('.user-text')!
  expect(tray.nextElementSibling).toBe(body)
  expect(
    tray.querySelector('[data-kind=timeline]')?.getAttribute('title'),
  ).toContain('对白')
  expect(body.querySelector('[data-kind=timeline]')).toBeNull()
  expect(body.textContent).toBe('留【片】删 Review')
  expect(body.querySelector('[data-kind=skill]')).toBeTruthy()
  expect(tray.querySelector('.attach-file-open')?.textContent).toBe('分镜.txt')
  const photo = tray.querySelector<HTMLButtonElement>(
    '.attach-preview-trigger',
  )!
  photo.click()
  expect(imageViewer.value).toMatchObject({
    owner: 'session',
    trigger: photo,
    index: 0,
    items: [{ name: '参考图.png' }],
  })
  closeImageViewer()
  element
    .querySelector<HTMLButtonElement>('[aria-label="编辑后重新发送"]')!
    .click()
  expect(editMessage).toHaveBeenCalledWith(text, references, attachments)
})

describe('UserBubble CLI attachment delivery (A3)', () => {
  it('shows nothing without a delivery receipt', async () => {
    element = document.createElement('div')
    document.body.append(element)
    app = createApp({ render: () => h(UserBubble, { node: node({}) }) })
    app.mount(element)
    await nextTick()
    expect(
      element.querySelector('[data-testid="user-attachment-deliveries"]'),
    ).toBeNull()
  })

  it('shows per-attachment delivery status pills', async () => {
    element = document.createElement('div')
    document.body.append(element)
    app = createApp({
      render: () =>
        h(UserBubble, {
          node: node({
            attachmentDeliveries: [
              {
                attachmentId: 'att-1',
                kind: 'image',
                mime: 'image/png',
                name: 'code.png',
                status: 'sent',
              },
              {
                attachmentId: 'att-2',
                kind: 'image',
                mime: 'image/png',
                status: 'missing',
              },
            ],
          }),
        }),
    })
    app.mount(element)
    await nextTick()
    const pills = [
      ...element.querySelectorAll<HTMLElement>('.delivery-pill'),
    ].map((pill) => pill.textContent?.replace(/\s+/g, ''))
    expect(pills).toEqual(['code.png已送达', 'att-2附件缺失'])
  })
})
