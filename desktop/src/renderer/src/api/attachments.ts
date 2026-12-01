import type { AttachmentRef } from '../types'
import { invokeCore } from './backend'

export async function uploadAttachment(file: File): Promise<AttachmentRef> {
  const raw = new Uint8Array(await file.arrayBuffer())
  const ref = await invokeCore('attachments.save', {
    raw,
    name: file.name,
    mime: file.type || 'application/octet-stream',
  })
  return {
    id: ref.id,
    name: ref.name,
    mime: ref.mime,
    size: ref.size,
    kind: ref.kind,
    hasText: ref.has_text,
    hasImage: ref.has_image,
    path: ref.rel_path,
    textPath: ref.text_rel_path,
  }
}

export function attachmentRawUrl(id: string): string {
  return `app://attachments/${encodeURIComponent(id)}/raw`
}

/** History stores upload metadata separately from the durable attachment ID. */
export function restoreAttachmentDescriptors(
  descriptors: readonly Record<string, unknown>[],
): AttachmentRef[] {
  return descriptors.flatMap((raw) => {
    if (typeof raw.id !== 'string' || !raw.id) return []
    const mime = typeof raw.mime === 'string' ? raw.mime : ''
    const kind =
      raw.kind === 'image' || mime.startsWith('image/')
        ? 'image'
        : raw.kind === 'text' || mime.startsWith('text/')
          ? 'text'
          : 'document'
    return [
      {
        id: raw.id,
        name: typeof raw.name === 'string' ? raw.name : raw.id,
        mime,
        kind,
        ...(typeof raw.size === 'number' ? { size: raw.size } : {}),
      },
    ]
  })
}
