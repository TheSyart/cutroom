<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import type { CoreOperationResult } from '@emperor/core/api'
import { core } from '../../../api/http'
import Button from '../../ui/Button.vue'
import { errorCode, errorText } from './errors'

type Page = CoreOperationResult<'douyin.videos'>
type Item = Page['items'][number]
const props = defineProps<{ connected: boolean }>()
const emit = defineEmits<{
  recheck: []
  login: []
  lostAuthorization: [state: 'expired' | 'signedOut']
}>()
const source = ref<'published' | 'favorites'>('published')
const page = ref<Page>()
const cursors = ref<(string | undefined)[]>([undefined])
const index = ref(0)
const loading = ref(false)
const listError = ref('')
const listCode = ref('')
const selected = ref<Item>()
const detail = ref<string | null>()
const detailError = ref('')
let listRequest = 0
let textRequest = 0
function clearDetail() {
  textRequest++
  selected.value = undefined
  detail.value = undefined
  detailError.value = ''
}
function authLost(cause: unknown) {
  const code = errorCode(cause)
  if (code === 'douyin_expired' || code === 'douyin_unauthorized') {
    emit(
      'lostAuthorization',
      code === 'douyin_expired' ? 'expired' : 'signedOut',
    )
    return true
  }
  return false
}
async function load(target = index.value) {
  const request = ++listRequest
  clearDetail()
  listError.value = ''
  listCode.value = ''
  page.value = undefined
  loading.value = props.connected
  if (!props.connected) return
  index.value = target
  const cursor = cursors.value[target]
  const args = cursor ? { count: 5, maxTime: cursor } : { count: 5 }
  try {
    const result =
      source.value === 'published'
        ? await core('douyin.videos', args)
        : await core('douyin.favorites', args)
    if (request === listRequest) page.value = result
  } catch (cause) {
    if (request !== listRequest || authLost(cause)) return
    listCode.value = errorCode(cause)
    listError.value = errorText(cause)
  } finally {
    if (request === listRequest) loading.value = false
  }
}
function retryList() {
  if (listCode.value === 'douyin_changed') emit('recheck')
  else if (listCode.value === 'douyin_denied') emit('login')
  else void load()
}
function nextPage() {
  if (!page.value?.nextCursor) return
  cursors.value.splice(index.value + 1, Infinity, page.value.nextCursor)
  void load(index.value + 1)
}
async function readText(item: Item) {
  const request = ++textRequest
  selected.value = item
  detail.value = undefined
  detailError.value = ''
  try {
    const result = await core('douyin.videoText', { videoId: item.videoId })
    if (request === textRequest) detail.value = result.text
  } catch (cause) {
    if (request === textRequest && !authLost(cause))
      detailError.value = errorText(cause)
  }
}
watch(
  [() => props.connected, source],
  () => {
    cursors.value = [undefined]
    void load(0)
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  listRequest++
  textRequest++
})
</script>

<template>
  <section aria-labelledby="douyin-works-heading" class="works">
    <div class="section-head">
      <h3 id="douyin-works-heading">作品与收藏</h3>
      <div class="tabs" role="group" aria-label="查询来源">
        <Button
          size="sm"
          class="source-tab"
          :aria-pressed="source === 'published'"
          @click="source = 'published'"
        >
          已发布
        </Button>
        <Button
          size="sm"
          class="source-tab"
          :aria-pressed="source === 'favorites'"
          @click="source = 'favorites'"
        >
          收藏
        </Button>
      </div>
    </div>
    <div aria-live="polite">
      <p v-if="!connected" class="empty">连接账号后可查询作品与收藏。</p>
      <p v-else-if="loading" class="empty">正在读取列表…</p>
      <div v-else-if="listError" class="empty">
        <strong>{{
          listCode === 'douyin_denied' ? '查询权限不足' : '查询未完成'
        }}</strong>
        <p>{{ listError }}</p>
        <Button size="sm" variant="secondary" @click="retryList">{{
          listCode === 'douyin_denied'
            ? '重新授权'
            : listCode === 'douyin_changed'
              ? '重新检测'
              : '重试查询'
        }}</Button>
      </div>
      <template v-else-if="page">
        <p v-if="!page.items.length" class="empty">
          {{
            source === 'published'
              ? '当前账号没有返回已发布作品。'
              : '当前账号没有返回可读取的收藏。'
          }}
        </p>
        <ul v-else class="card">
          <li v-for="item in page.items" :key="item.videoId" class="row">
            <div>
              <strong>{{ item.title || '无标题作品' }}</strong
              ><small>ID {{ item.videoId }}</small>
            </div>
            <Button size="sm" variant="secondary" @click="readText(item)"
              >查看文本</Button
            >
          </li>
        </ul>
      </template>
      <div v-if="connected && (index || page?.nextCursor)" class="page-nav">
        <small>第 {{ index + 1 }} 页</small>
        <div class="actions">
          <Button
            v-if="index"
            size="sm"
            :disabled="loading"
            @click="load(index - 1)"
            >上一页</Button
          >
          <Button v-if="page?.nextCursor" size="sm" @click="nextPage"
            >下一页</Button
          >
        </div>
      </div>
      <section v-if="selected" class="detail">
        <h4>{{ selected.title || '无标题作品' }} · 作品文本</h4>
        <small>ID {{ selected.videoId }}</small>
        <p>
          {{
            detailError ||
            (detail === undefined
              ? '正在读取作品文本…'
              : detail || '该作品没有返回文本。')
          }}
        </p>
        <Button v-if="detailError" size="sm" @click="readText(selected)"
          >重新获取文本</Button
        >
      </section>
    </div>
  </section>
</template>

<style scoped>
@import './layout.css';
.works {
  margin-top: var(--space-6);
}
.section-head {
  margin-bottom: var(--space-3);
}
.tabs {
  display: flex;
  padding: var(--space-0-5);
  border: 0.5px solid var(--hairline);
  border-radius: var(--r-md);
}
.tabs .source-tab {
  height: auto;
  font: inherit;
  border: 0;
  border-radius: var(--r-sm);
  background: transparent;
  color: rgb(var(--text-3));
  padding: var(--space-1) var(--space-3);
  cursor: pointer;
}
.tabs .source-tab[aria-pressed='true'] {
  background: rgb(var(--editor-accent) / 0.13);
  color: rgb(var(--editor-accent));
}
.tabs .source-tab:focus-visible {
  outline: 2px solid rgb(var(--editor-accent));
}
.card {
  list-style: none;
  margin: 0;
  padding: 0;
}
.row {
  padding: var(--space-3) var(--space-4);
}
.row + .row {
  border-top: 0.5px solid var(--hairline);
}
.row small,
.detail small {
  display: block;
  font-family: var(--font-mono);
  overflow-wrap: anywhere;
}
.empty,
.detail {
  margin: 0;
  padding: var(--space-4);
  border-radius: var(--r-md);
  background: rgb(var(--surface-raised));
  color: rgb(var(--text-3));
}
.detail {
  box-shadow: inset 3px 0 rgb(var(--editor-accent));
  padding-inline-start: calc(var(--space-4) + 0.1875rem);
  margin-top: var(--space-3);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: rgb(var(--text-1));
}
.page-nav {
  padding: var(--space-2) var(--space-1);
}
</style>
