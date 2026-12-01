<script setup lang="ts">
/**
 * One prose segment of assistant markdown (useMarkdown + chip links). Once
 * the segment is complete, its local file links are checked against Core
 * (linkStatus): a missing file is marked, a directory gets the folder icon,
 * and the hover title shows the full path. Image files the session owns
 * (Markdown images and links to image files) show inline previews that open
 * in the shared image viewer.
 *
 * The HTML is written block by block (MarkdownBlockView, FIX-04): a growing
 * reply re-renders and re-sanitizes only its last block, and the nodes of
 * the blocks before it stay (a selection in them survives). The element
 * holds exactly the whole-document HTML, as `v-html` would.
 */
import {
  inject,
  onMounted,
  onBeforeUnmount,
  ref,
  shallowRef,
  useId,
  watch,
} from 'vue'
import { MarkdownBlockView } from '../../../composables/markdownBlocks'
import {
  handleMarkdownClick,
  handleMarkdownKeydown,
  restoreRemoteImages,
} from '../../../composables/useMarkdownLinks'
import { useChatFileActions } from '../resources/openChatReference'
import { APP_CONTEXT_KEY } from '../../../composables/useAppContext'
import { LINK_STATUS_KEY, type LinkStatus } from './linkStatus'
import { documentIcon } from '../../../documentIcons'
import { hydrateMarkdownSiteIcons } from '../resources/siteIcons'
import { useChatContext } from '../chatContext'
import {
  openImageViewer,
  updateImageViewerGroup,
  type ViewerImage,
} from '../../ui/imageViewer'

const props = withDefaults(
  defineProps<{
    text: string
    streaming?: boolean
    sourceMessageId?: string
  }>(),
  { streaming: false, sourceMessageId: 'markdown' },
)
const root = ref<HTMLElement | null>(null)
/** Bumps whenever the element's content was rewritten. */
const rendered = shallowRef(0)
let view: MarkdownBlockView | null = null
function render(): void {
  if (root.value === null) return
  view ??= new MarkdownBlockView(root.value)
  if (view.update(props.text)) rendered.value++
}
// Before the link and icon passes below (mount hooks and post watchers run
// in registration order).
onMounted(render)
watch(() => props.text, render, { flush: 'post' })
const links = inject(LINK_STATUS_KEY, null)
const app = inject(APP_CONTEXT_KEY, null)
const { openReference } = useChatFileActions()
const linkOptions = {
  openReference,
  notify: (message: string) => app?.showToast(message),
}
const chat = useChatContext()
let stopSiteIcons = () => {}
function markSiteIcons() {
  stopSiteIcons()
  if (root.value && !props.streaming)
    stopSiteIcons = hydrateMarkdownSiteIcons(
      root.value,
      chat.sessionId(),
      props.sourceMessageId,
    )
}
onBeforeUnmount(() => stopSiteIcons())

let generation = 0
onBeforeUnmount(() => {
  generation++
})

function onClick(event: MouseEvent): void {
  if (openImage(event)) return
  handleMarkdownClick(event, props.sourceMessageId, linkOptions)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Enter' && event.key !== ' ') return
  if (!openImage(event)) handleMarkdownKeydown(event, linkOptions)
}

const groupId = 'markdown:' + useId()
const references = new WeakMap<HTMLImageElement, string>()
function replyImages() {
  return [
    ...(root.value?.querySelectorAll<HTMLImageElement>(
      'img[role="button"][src]:not(.site-icon)',
    ) ?? []),
  ]
}
function viewerItems(nodes: HTMLImageElement[]): ViewerImage[] {
  const owner = chat.sessionId()
  const occurrences = new Map<string, number>()
  return nodes.map((image, index) => {
    const referenceId = references.get(image)
    const source =
      image.dataset.mdImage ||
      image.dataset.mdPreviewHref ||
      referenceId ||
      'image-' + index
    const occurrence = (occurrences.get(source) ?? 0) + 1
    occurrences.set(source, occurrence)
    return {
      id: source + ':' + occurrence,
      src: image.currentSrc || image.src,
      name: image.alt || '图片',
      ...(referenceId
        ? {
            file: {
              owner,
              target: {
                source: 'reference' as const,
                sessionId: owner,
                referenceId,
              },
            },
          }
        : {}),
    }
  })
}
function refreshViewerGroup() {
  updateImageViewerGroup(chat.sessionId(), groupId, viewerItems(replyImages()))
}

function openImage(event: MouseEvent | KeyboardEvent): boolean {
  const nodes = replyImages()
  const image = event.target
  if (!(image instanceof HTMLImageElement) || !nodes.includes(image))
    return false
  event.preventDefault()
  event.stopPropagation()
  openImageViewer({
    owner: chat.sessionId(),
    groupId,
    trigger: image,
    items: viewerItems(nodes),
    index: nodes.indexOf(image),
  })
  return true
}

function enablePreview(image: HTMLImageElement): void {
  if (image.classList.contains('site-icon')) return
  image.tabIndex = 0
  image.setAttribute('role', 'button')
  image.setAttribute('aria-label', `放大预览 ${image.alt || '图片'}`)
  image.title = `放大预览 ${image.alt || '图片'}`
}

onMounted(() => {
  markSiteIcons()
  watch(
    [
      rendered,
      () => props.streaming,
      () => props.sourceMessageId,
      () => chat.sessionId(),
    ],
    markSiteIcons,
    { flush: 'post' },
  )
  void markLinks()
  watch(
    [rendered, () => props.streaming, () => links?.version.value],
    () => void markLinks(),
    { flush: 'post' },
  )
})

async function markLinks(): Promise<void> {
  const current = ++generation
  const element = root.value
  if (!element) return
  restoreRemoteImages(element)
  element.querySelectorAll<HTMLImageElement>('img[src]').forEach(enablePreview)
  if (!links || props.streaming) {
    refreshViewerGroup()
    return
  }
  const anchors = element.querySelectorAll<HTMLAnchorElement>(
    'a.md-link-chip[data-md-link="file"]',
  )
  await Promise.all(
    [...anchors].map(async (anchor) => {
      const status = await links.status(
        anchor.getAttribute('href') ?? '',
        props.sourceMessageId,
      )
      if (status && current === generation && anchor.isConnected)
        mark(anchor, status)
    }),
  )
  if (current !== generation || !links.image) return
  const explicit = [
    ...element.querySelectorAll<HTMLImageElement>('img[data-md-image]'),
  ]
  const files = [...anchors].filter((anchor) =>
    /\.(png|jpe?g|gif|webp)(?:[?#].*)?$/i.test(
      anchor.getAttribute('href') ?? '',
    ),
  )
  await Promise.all(
    [...explicit, ...files].map(async (node) => {
      const href =
        node.getAttribute(
          node instanceof HTMLImageElement ? 'data-md-image' : 'href',
        ) ?? ''
      const resolved = await links.image!(href, props.sourceMessageId)
      if (current !== generation || !node.isConnected) return
      const sibling = node.nextElementSibling
      const previous =
        sibling instanceof HTMLImageElement &&
        sibling.hasAttribute('data-md-preview')
          ? sibling
          : null
      if (!resolved) {
        if (!(node instanceof HTMLImageElement)) previous?.remove()
        if (node instanceof HTMLImageElement) {
          const fallback = document.createElement('a')
          fallback.className = 'md-link-chip'
          fallback.dataset.mdLink = 'file'
          fallback.href = href
          fallback.textContent = `${node.alt || '图片'}（无法预览，打开文件）`
          node.replaceWith(fallback)
        }
        return
      }
      const image =
        node instanceof HTMLImageElement
          ? node
          : (previous ?? document.createElement('img'))
      image.classList.add('md-image-preview')
      image.alt ||= node.textContent || '图片'
      const src = typeof resolved === 'string' ? resolved : resolved.src
      if (typeof resolved !== 'string')
        references.set(image, resolved.referenceId)
      if (image.getAttribute('src') !== src) image.src = src
      enablePreview(image)
      if (!(node instanceof HTMLImageElement)) {
        image.dataset.mdPreview = 'true'
        image.dataset.mdPreviewHref = href
        if (!previous) node.after(image)
      }
    }),
  )
  if (current === generation) refreshViewerGroup()
}

function mark(anchor: HTMLAnchorElement, status: LinkStatus): void {
  const missing = status.state === 'missing'
  anchor.title = missing ? `不存在：${status.path}` : status.path
  if (missing) {
    anchor.dataset.mdState = 'missing'
    anchor.setAttribute('aria-disabled', 'true')
  } else {
    delete anchor.dataset.mdState
    anchor.removeAttribute('aria-disabled')
  }
  if (status.state === 'directory') {
    anchor.dataset.mdIcon = 'folder'
    delete anchor.dataset.mdBadge
    delete anchor.dataset.mdTone
    anchor.dataset.mdCustomIcon = 'folder'
    delete anchor.dataset.mdColor
    anchor.style.removeProperty('--md-link-image')
    anchor.style.setProperty(
      '--md-link-ico',
      `url("${documentIcon(status.path, { directory: true }).mask}")`,
    )
  }
}
</script>

<template>
  <!-- filled by MarkdownBlockView (sanitized per block with DOMPurify) -->
  <div ref="root" class="ds-md-html" @click="onClick" @keydown="onKeydown" />
</template>
