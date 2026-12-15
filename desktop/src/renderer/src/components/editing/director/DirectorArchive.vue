<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  Copy,
  ArrowRightLeft,
  FileCheck2,
  History,
  Lock,
  Package,
  FolderInput,
} from 'lucide-vue-next'
import Button from '../../ui/Button.vue'
import Modal from '../../ui/Modal.vue'
import TextField from '../../ui/TextField.vue'
import type { DirectorAction, DirectorState } from './directorModel'
const props = defineProps<{
  projectId: string
  name: string
  revision: number
  busy: string
  error: string
  locked: boolean
  blocked?: string
  execute: (action: DirectorAction) => Promise<DirectorState | undefined>
}>()
const emit = defineEmits<{ openProject: [path: string] }>()
const open = defineModel<boolean>('open', { required: true })
const stamp = () =>
  new Date()
    .toISOString()
    .replace(/[^0-9]/g, '')
    .slice(0, 14)
const archive = ref(''),
  destination = ref(''),
  mode = ref<'copy' | 'migrate'>('copy')
const restore = ref(false),
  confirmMove = ref(false)
const verified = ref<DirectorState['archive']>(),
  completed = ref('')
const archiveName = computed(() => archive.value.trim())
const target = computed(() => destination.value.trim())
const moving = computed(() => mode.value === 'migrate')
const imported = computed(
  () => !!verified.value && verified.value.projectId !== props.projectId,
)
const unavailable = computed(
  () =>
    !!props.busy ||
    props.locked ||
    !archiveName.value ||
    !!(
      verified.value &&
      (!target.value ||
        target.value === archiveName.value ||
        (moving.value && !imported.value && props.blocked))
    ),
)
function reset() {
  verified.value = undefined
  confirmMove.value = false
  completed.value = ''
}
function initialize(existing = restore.value) {
  restore.value = existing
  reset()
  const name = props.name.replace(/[\\/:]/g, '-').slice(0, 75)
  archive.value = restore.value ? '' : name + '-归档-' + stamp()
  destination.value = name + (moving.value ? '-迁移-' : '-副本-') + stamp()
}
watch(open, (show) => {
  if (show) {
    mode.value = 'copy'
    restore.value = false
    initialize()
  }
})
watch(archiveName, reset)
watch(
  () => [target.value, mode.value, props.revision],
  () => {
    confirmMove.value = false
  },
)
function choose(next: 'copy' | 'migrate') {
  if (next === mode.value) return
  mode.value = next
  destination.value = destination.value.replace(
    next === 'copy' ? '-迁移-' : '-副本-',
    next === 'copy' ? '-副本-' : '-迁移-',
  )
}
async function run() {
  if (unavailable.value) return
  const a = archiveName.value
  if (!verified.value) {
    const result = await props.execute(
      restore.value
        ? { kind: 'verify', archive: a }
        : { kind: 'pack', destination: a },
    )
    if (result?.archive && a === archiveName.value)
      verified.value = result.archive
    return
  }
  if (moving.value && !confirmMove.value) {
    confirmMove.value = true
    return
  }
  const args = {
    archive: a,
    sha256: verified.value.sha256,
    destination: target.value,
  }
  const result = await props.execute(
    moving.value
      ? { kind: 'migrate', ...args, confirmProjectId: verified.value.projectId }
      : { kind: 'copy', ...args },
  )
  if (result?.archive) completed.value = result.archive.path
}
</script>
<template>
  <Modal
    v-model:open="open"
    title="打包与恢复"
    :width="482"
    :closable="!busy"
    :close-on-mask="!busy"
  >
    <div class="archive-body">
      <p v-if="restore">
        将归档文件夹放在当前工程旁边，输入文件夹名称，检查内容后再选择恢复方式。
      </p>
      <p v-else>
        将「{{ name }}」的画面、声音、制作源和审片记录保存在原工程旁边。
      </p>
      <div v-if="!verified" class="modes">
        <Button
          :disabled="!!busy"
          :variant="!restore ? 'secondary' : 'ghost'"
          @click="initialize(false)"
          ><Package :size="16" />新建归档</Button
        >
        <Button
          :disabled="!!busy"
          :variant="restore ? 'secondary' : 'ghost'"
          @click="initialize(true)"
          ><FolderInput :size="16" />打开已有归档</Button
        >
      </div>
      <template v-if="!verified">
        <label
          >同级归档文件夹名称<TextField
            v-model="archive"
            :disabled="!!busy"
            maxlength="120"
            aria-label="归档名称"
        /></label>
        <p>
          <Lock :size="16" /> 不迁移密钥和本机权限。运行环境需在目标设备安装。
        </p>
      </template>
      <template v-else>
        <p class="proof">
          <FileCheck2 :size="16" />已校验 {{ verified.files }} 个文件 ·
          {{ verified.sources }} 项制作源
        </p>
        <p class="path">{{ verified.path }}</p>
        <template v-if="!completed">
          <div class="modes">
            <Button
              :variant="!moving ? 'secondary' : 'ghost'"
              :disabled="!!busy"
              @click="choose('copy')"
              ><Copy :size="16" />另存副本</Button
            >
            <Button
              :variant="moving ? 'secondary' : 'ghost'"
              :disabled="!!busy"
              @click="choose('migrate')"
              ><ArrowRightLeft :size="16" />迁移工程</Button
            >
          </div>
          <p>
            <History :size="16" />{{
              moving
                ? imported
                  ? '无法核实原工程已交接。将恢复任务和批注，暂停执行权，避免两端同时返修。'
                  : '转移任务授权和未完成的返修，旧工程将无法继续写入该任务。'
                : '保留历史意见，新工程独立创作，不继承任务执行权。'
            }}
          </p>
          <label
            >新工程文件夹名称<TextField
              v-model="destination"
              :disabled="!!busy"
              maxlength="120"
              aria-label="新工程文件夹名称"
          /></label>
          <p v-if="moving && !imported && blocked" role="alert">
            {{ blocked }}
          </p>
          <p v-if="confirmMove" role="alert">
            {{ imported ? '将工程和已暂停的任务恢复' : '将执行权转移' }}到「{{
              target
            }}」。此操作无法通过时间线撤销。
          </p>
        </template>
        <template v-else
          ><strong>{{
            moving
              ? imported
                ? '已迁移工程，任务已暂停'
                : '已迁移工程'
              : '已另存副本'
          }}</strong>
          <p class="path">{{ completed }}</p></template
        >
      </template>
      <p v-if="error" role="alert">{{ error }}</p>
    </div>
    <template #footer>
      <Button :disabled="!!busy" @click="open = false">{{
        verified ? '完成' : '取消'
      }}</Button>
      <Button
        v-if="completed"
        variant="primary"
        @click="emit('openProject', completed)"
        >打开新工程</Button
      >
      <Button
        v-else
        :variant="confirmMove ? 'danger' : 'primary'"
        :disabled="unavailable"
        data-testid="director-archive-submit"
        @click="run"
        >{{
          busy ||
          (!verified
            ? restore
              ? '检查归档'
              : '完整打包'
            : moving
              ? confirmMove
                ? imported
                  ? '确认迁移并暂停任务'
                  : '确认迁移并转移授权'
                : '迁移工程'
              : '另存副本')
        }}</Button
      >
    </template>
  </Modal>
</template>
<style scoped>
.archive-body {
  display: grid;
  gap: var(--space-4);
  font: var(--font-s);
  min-width: 0;
}
.archive-body label {
  display: grid;
  gap: var(--space-2);
}
.archive-body p {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  color: rgb(var(--text-2));
  overflow-wrap: anywhere;
}
.archive-body svg {
  flex: none;
}
.archive-body .path {
  font: var(--font-xxs);
  user-select: text;
}
.archive-body [role='alert'] {
  color: rgb(var(--error));
}
.modes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-2);
}
</style>
