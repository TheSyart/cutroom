import type { ToolExecutionResult } from '../harness/tools/definition'
import type { CutroomMcpHostDelegate } from './cutroom-mcp-contract'
const MAX_MCP_INLINE_IMAGE_BYTES = 4 * 1024 * 1024

export function mcpContentFromResult(
  result: ToolExecutionResult,
  readImageAttachment?: CutroomMcpHostDelegate['readImageAttachment'],
): Array<Record<string, unknown>> {
  const blocks: Array<Record<string, unknown>> = []
  for (const block of result.content) {
    if (block.type === 'text') {
      blocks.push({ type: 'text', text: block.text })
    } else if (block.type === 'image') {
      const loaded = readImageAttachment?.(block.attachment.attachmentId)
      if (loaded && loaded.bytes.length <= MAX_MCP_INLINE_IMAGE_BYTES) {
        blocks.push({
          type: 'image',
          data: loaded.bytes.toString('base64'),
          mimeType: loaded.mime,
        })
      } else {
        blocks.push({
          type: 'text',
          text: `[Image attachment: ${block.attachment.attachmentId} (${block.attachment.mediaType})]`,
        })
      }
    }
  }
  if (blocks.length === 0) {
    blocks.push({
      type: 'text',
      text: result.isError ? 'Tool call failed.' : 'OK',
    })
  }
  return blocks
}
