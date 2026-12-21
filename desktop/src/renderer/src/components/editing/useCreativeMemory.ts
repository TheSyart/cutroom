import { ref, shallowRef } from 'vue'
import type { CoreOperationResult, CoreOperationArgs } from '@emperor/core/api'
import { core } from '../../api/http'

type Memory = CoreOperationResult<'creatorMemory.state'>
type Change = CoreOperationArgs<'creatorMemory.change'>[0]
type Item = Memory['items'][number]
export const sourceLabel = {
  preference: '明确反馈',
  pattern: '多次采用',
  correction: '手动更正',
}
export function useCreativeMemory() {
  const memory = shallowRef<Memory>()
  const edit = ref(''),
    newText = ref(''),
    undoToken = ref(''),
    error = ref(''),
    busy = ref(false)
  async function read() {
    error.value = ''
    try {
      memory.value = await core('creatorMemory.state')
    } catch {
      error.value = '暂时无法读取创作记忆'
    }
  }
  async function change(input: Change) {
    if (busy.value) return
    busy.value = true
    error.value = ''
    try {
      const result = await core('creatorMemory.change', input)
      memory.value = result
      if (input.action === 'forget' || input.action === 'restore')
        undoToken.value = result.undoToken ?? ''
      if (input.action === 'correct' || input.action === 'forget')
        edit.value = ''
    } catch {
      await read()
      if (input.action === 'restore') undoToken.value = ''
      edit.value = ''
      error.value =
        input.action === 'restore'
          ? '已超过撤销时间，或记忆已更新'
          : input.action === 'correct'
            ? '保存失败，请检查内容或重新打开最新记录'
            : '记忆已变化，请重新选择'
    } finally {
      busy.value = false
    }
  }
  function save(m: Item) {
    if (!newText.value.trim()) return
    void change({
      action: 'correct',
      id: m.id,
      revision: m.revision,
      text: newText.value.trim(),
    })
  }
  return { memory, edit, newText, undoToken, error, busy, read, change, save }
}
