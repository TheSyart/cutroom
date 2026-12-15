import { imageDimensions } from '../../attachments/image-dimensions'
import { constants } from 'node:fs'
import { open } from 'node:fs/promises'
export const maxImageBytes = 32 * 1024 * 1024

function isValidImageHeader(bytes: Buffer): boolean {
  if (bytes.length < 24) return false
  // PNG
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
    return true
  }
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true
  }
  // WebP
  if (
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true
  }
  return false
}

export async function readVerifiedImage(
  invalid: () => never,
  filePath: string,
  signal?: AbortSignal,
): Promise<Buffer> {
  const handle = await open(
    filePath,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  )
  try {
    const stat = await handle.stat()
    if (
      !stat.isFile() ||
      stat.size < 24 ||
      stat.size > maxImageBytes ||
      stat.nlink !== 1
    ) {
      invalid()
    }
    const bytes = Buffer.alloc(stat.size)
    let offset = 0
    while (offset < bytes.length) {
      signal?.throwIfAborted()
      const read = await handle.read(
        bytes,
        offset,
        bytes.length - offset,
        offset,
      )
      if (!read.bytesRead) invalid()
      offset += read.bytesRead
    }
    const dims = imageDimensions(bytes)
    if (
      !isValidImageHeader(bytes) ||
      !dims ||
      dims.width * dims.height > 24_000_000
    ) {
      invalid()
    }
    return bytes
  } finally {
    await handle.close()
  }
}
