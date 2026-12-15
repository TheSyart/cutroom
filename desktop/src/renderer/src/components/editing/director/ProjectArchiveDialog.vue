<script setup lang="ts">
import { useEditingWorkspace } from '../editingStore'
import DirectorArchive from './DirectorArchive.vue'
import { useDirectorProject } from './useDirectorProject'
const open = defineModel<boolean>('open', { required: true })
const workspace = useEditingWorkspace()
const { snapshot, locked, busy, failure, execute } =
  useDirectorProject(workspace)
async function openProject(projectPath: string) {
  try {
    if (await workspace.openProject({ projectPath })) open.value = false
  } catch (cause) {
    failure.value = cause instanceof Error ? cause.message : String(cause)
  }
}
</script>
<template>
  <DirectorArchive
    v-if="workspace.state.project"
    v-model:open="open"
    :project-id="workspace.state.project.projectId"
    :revision="workspace.state.project.revision"
    :name="workspace.state.project.name"
    :locked="locked"
    :busy="busy"
    :error="failure"
    :blocked="snapshot?.blocked"
    :execute="execute"
    @open-project="openProject"
  />
</template>
