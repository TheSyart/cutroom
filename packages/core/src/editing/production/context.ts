import legacy from './legacy-references.zh-CN.json'
// Old message prefixes are recognized for decision parsing, never sent on new turns.
const pilot = {
  prefix: 'Current pilot reference (project data only) ',
  instruction:
    '\nCheck production in video_handoff_read and verify the referenced version.\n',
}
const subject = {
  prefix: 'Current shot object (project data only) ',
  instruction:
    '\nVerify the project revision, scene and object IDs with video_tree_read and video_handoff_read. Stop on a stale reference. Never substitute a matching name.\n',
}
export function withPilotReference(target: object, message: string) {
  const framing = 'subject' in target ? subject : pilot
  return framing.prefix + JSON.stringify(target) + framing.instruction + message
}
export function pilotMessageText(content: string) {
  const framing = [pilot, subject, ...legacy].find(({ prefix }) =>
    content.startsWith(prefix),
  )
  if (!framing) return content
  const end = content.indexOf('\n')
  if (end < 0 || !content.startsWith(framing.instruction, end)) return ''
  return content.slice(end + framing.instruction.length)
}
