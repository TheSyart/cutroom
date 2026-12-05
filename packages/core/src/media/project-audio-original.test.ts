import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import type { VideoAsset } from '../editing/types'
import { resolveProjectAudioOriginal } from './project-audio-original'

let root: string
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'audio-origin-'))
})
afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

const originalDigest = 'a'.repeat(64)
const editDigest = 'b'.repeat(64)
const asset: VideoAsset = {
  id: 'sound',
  kind: 'audio',
  displayName: '剪辑版',
  path: 'assets/edit.wav',
  width: null,
  height: null,
  duration: 1,
  origin: {
    kind: 'generated',
    operation: '文生音效 / 动作剪辑',
    receiptId: 'receipt',
    provider: 'provider',
    sha256: editDigest,
  },
}
const receipt = {
  receiptId: 'receipt',
  path: asset.path,
  sha256: editDigest,
  provider: 'provider',
  action: '电子转向',
  cloud: {
    ok: true,
    rawPath: 'raw.wav',
    rawSha256: originalDigest,
    prompt: '三个短促的脆点',
  },
}
function resolveReceipt(evidence: unknown) {
  return resolveProjectAudioOriginal({
    projectRoot: root,
    project: { projectId: 'film', name: '科普片', assets: [asset] },
    assetId: asset.id,
    receipt: evidence,
    name: '清脆碰撞声',
    purpose: '标记多次碰撞',
  })
}

it('joins the edited asset to the original digest through its receipt', async () => {
  await writeFile(join(root, 'raw.wav'), 'original')
  const result = await resolveReceipt(receipt)
  expect(result.expectedSha256).toBe(originalDigest)
  expect(result.originalPath).toMatch(/\/raw\.wav$/)
  expect(result.source).toMatchObject({
    usage: '电子转向',
    prompt: '三个短促的脆点',
  })
  await expect(
    resolveReceipt({ ...receipt, receiptId: 'other' }),
  ).rejects.toThrow('不匹配')
  await expect(
    resolveReceipt({ ...receipt, sha256: originalDigest }),
  ).rejects.toThrow('不匹配')
})

it('keeps missing files and paths outside the original project out of the library', async () => {
  await expect(resolveReceipt(receipt)).rejects.toMatchObject({
    code: 'ENOENT',
  })
  await symlink(tmpdir(), join(root, 'outside'))
  await expect(
    resolveReceipt({
      ...receipt,
      cloud: { ...receipt.cloud, rawPath: 'outside' },
    }),
  ).rejects.toThrow('来源工程内')
})
