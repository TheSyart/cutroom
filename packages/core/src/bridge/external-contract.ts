// Keep the discoverable MCP surface and the contract shipped with plugins together.
import { DIRECTOR_PROTOCOL } from '../editing/review/director-prompt.js'
export const productionTools: ReadonlySet<string> = new Set([
  'video_project_read',
  'video_tree_read',
  'video_handoff_read',
  'video_handoff_note',
  'video_structure_apply',
  'video_import_assets',
  'video_inspect_frames',
  'video_resource_search',
  'video_resource_collect',
  'video_resource_read',
  'video_resource_use',
  'video_edit_preview',
  'video_edit_apply',
  'video_edit_history',
  'video_export',
  'video_export_settings',
  'video_transcribe',
  'video_speech_audit',
  'video_scene3d_read',
  'video_scene3d_edit',
  'video_motion_read',
  'video_motion_begin',
  'video_motion_object',
  'video_motion_inspect',
  'video_motion_inspect_film',
  'video_motion_finish',
  'video_motion_cancel',
  'video_cover',
  'video_synthesize_speech',
  'video_generate_image',
  'video_generate_sound',
  'platform_list',
  'platform_publish',
])

// The two bootstrap operations are available before binding. Hosts may expose a subset.
export const externalToolCount = productionTools.size + 2

const contract = [
  '## External MCP Execution Contract',
  'Call `cutroom_project({ action: "status" })` first. When unbound, list and then open a key or create a project. Include a brief with status, open or create for task-specific creator context after binding. Read projectSkills and video_handoff_read task and feedback before editing and after a batch.',
  'For explicit continuation use video_handoff_note with taskAction.kind=takeover. On pending_confirmation pause the affected edit, obtain the actual answer in this conversation, pass video_edit_apply(decision={taskId,epoch,questionId,choice,reply}) and preview again. Never self-approve.',
  'Use your host for questions and progress. Follow tools/list for this connection. Use video_edit_preview then video_edit_apply, or video_motion_begin, video_motion_object, video_motion_inspect and video_motion_finish. Use video_motion_inspect_film for timeline evidence. Record major decisions in video_handoff_note for the next editor.',
  'Read a linked references/*.md#ID or data/*.zh-CN.json#ID via cutroom_skill({action:"read",name,reference}) or the bundled file. Keep locale examples separate from instructions.',
  DIRECTOR_PROTOCOL,
  '',
].join('\n')

export function namespacedCutroomSkillName(role: string): string {
  return role.startsWith('cutroom-') ? role : `cutroom-${role}`
}

export function adaptSkillBodyForExternalMcp(body: string): string {
  const rewrittenBody = body.replace(
    /skill\(\s*["']([^"']+)["']\s*,\s*reference\s*=\s*["']([^"']+)["']\s*\)/g,
    'cutroom_skill({ action: "read", name: "$1", reference: "$2" })',
  )

  return contract + '\n' + rewrittenBody
}
