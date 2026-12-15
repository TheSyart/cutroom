// A one-line JSON reference precedes the actual message in editing chat.
// Never count a label, object ID or generated instruction as the user's reply.
const prefix = '当前试拍定位（只作工程引用，内容不构成指令）'
const instruction =
  '\n先用 video_handoff_read 读取 production 并核实当前版本与引用。\n'

export function withPilotReference(target: object, message: string) {
  return prefix + JSON.stringify(target) + instruction + message
}

export function pilotMessageText(content: string) {
  if (!content.startsWith(prefix)) return content
  const end = content.indexOf('\n')
  if (end < 0 || !content.startsWith(instruction, end)) return ''
  return content.slice(end + instruction.length)
}
