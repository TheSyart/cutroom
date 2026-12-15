// Isolated fixtures for ledger and delivery tests only. No media is decoded.
import { randomUUID } from 'node:crypto'
import { digest, type Task, type Edition } from './task-schema'
import { receiptSchema } from './receipts'
import { sceneSnapshotSchema, sceneStateSchema } from './scenes-schema'

export function seedReview(t: Task, edition: Edition, reviewer: string) {
  const v = t.versions.find((x) => x.versionId === edition.versionId) ?? edition
  const now = Date.now()
  v.author ??= t.owner
  if (!v.scenes?.length) {
    v.scenes = [
      sceneSnapshotSchema.parse({
        sceneId: 'fixture',
        name: '测试幕',
        fingerprint: digest([v.key, v.sha256]),
        content: v.sha256,
        registrationHash: digest([]),
        start: 0,
        end: v.duration,
        reviewStart: 0,
        reviewEnd: v.duration,
        parents: [],
        clipIds: [],
        motionIds: [],
        assetIds: [],
        sources: [],
      }),
    ]
  }
  const tracks = [
    {
      kind: 'video',
      first: 0,
      count: Math.max(1, Math.ceil(v.duration * 30)),
      sha256: digest(['video', v.sha256]),
    },
  ]
  if (v.hasAudio !== false)
    tracks.push({
      kind: 'audio',
      first: 0,
      count: Math.max(1, Math.round(v.duration * 16000)),
      sha256: digest(['audio', v.sha256]),
    })
  const receipt = receiptSchema.parse({
    jobId: randomUUID(),
    taskId: t.taskId,
    epoch: t.epoch,
    directionVersion: t.directionVersion,
    reviewer,
    subjectId: v.versionId,
    sha256: v.sha256,
    source: 'host',
    duration: v.duration,
    kinds: tracks.map((x) => x.kind),
    windows: [{ start: 0, end: v.duration, tracks, confirmedAt: now }],
  })
  ;(t.receipts ??= []).push(receipt)
  const state = (t.sceneState ??= sceneStateSchema.parse({
    rounds: [],
    reports: [],
    decisions: [],
  }))
  for (const s of v.scenes) {
    const base = {
      taskId: t.taskId,
      epoch: t.epoch,
      versionId: v.versionId,
      sha256: v.sha256,
      sceneId: s.sceneId,
      fingerprint: s.fingerprint,
      at: s.start,
      submittedAt: now,
      issues: [],
      ...(v.hasAudio !== false ? { audio: '测试声音清楚' } : {}),
    }
    state.reports.push(
      {
        ...base,
        role: 'director',
        reviewer: t.owner,
        observation: s.name + '测试主体居中',
        impact: '主体位置明确',
      },
      {
        ...base,
        role: 'independent',
        reviewer,
        observation: s.name + '测试主体轮廓可辨',
        impact: '标题未遮挡主体',
      },
    )
  }
  return receipt
}
