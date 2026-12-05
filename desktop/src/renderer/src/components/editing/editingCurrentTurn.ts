import type { ChatNode, ChatSnapshot } from '../../conversation/types'
import { questionItems } from '../conversation/tools/toolModel'

export function currentExchange(snapshot: ChatSnapshot) {
  const turnNumber = snapshot.timeline.turnOrder.at(-1)
  const turn =
    turnNumber === undefined
      ? undefined
      : snapshot.timeline.turns.get(turnNumber)
  const keys: string[] = []
  let requestKey: string | undefined
  for (let i = snapshot.order.length - 1; i >= 0; i--) {
    const key = snapshot.order[i]!
    const node = snapshot.nodes.get(key)
    if (!node) continue
    if (turn?.start && node.anchorSeq < turn.start.seq) break
    if (node.turn !== null && node.turn !== turnNumber) continue
    if (node.kind === 'user') {
      requestKey = key
      break
    }
    if (
      node.kind === 'assistant' ||
      (node.kind === 'tool' && node.data.question) ||
      node.kind === 'turnError'
    )
      keys.push(key)
  }
  keys.reverse()
  return { turn, keys, requestKey }
}

export interface ReplyLine {
  key: string
  role: 'assistant' | 'user'
  text: string
  streaming?: boolean
}

export function replyLines(node: ChatNode): ReplyLine[] {
  const key = node.key
  if (node.kind === 'assistant') {
    const text = node.data.blocks
      .flatMap((block) => (block.kind === 'text' ? [block.text] : []))
      .join('\n\n')
    return text.trim()
      ? [
          {
            key,
            role: 'assistant',
            text,
            streaming: node.data.status === 'running',
          },
        ]
      : []
  }
  if (node.kind === 'turnError')
    return [{ key, role: 'assistant', text: node.data.message }]
  if (node.kind !== 'tool' || node.data.question?.outcome !== 'answered')
    return []
  return questionItems(node.data).flatMap((item) => {
    const answer = [...item.selected, item.custom].filter(Boolean).join('、')
    const lines: ReplyLine[] = [
      { key: key + ':' + item.id, role: 'assistant', text: item.question },
    ]
    if (answer)
      lines.push({
        key: key + ':' + item.id + ':answer',
        role: 'user',
        text: answer,
      })
    return lines
  })
}
