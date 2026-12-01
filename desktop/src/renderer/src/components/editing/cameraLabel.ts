import { listCameraClips, type VideoProject } from '@emperor/core/editing'

type CameraEntry = ReturnType<typeof listCameraClips>[number]

export function cameraLabel(
  project: VideoProject,
  camera: CameraEntry,
): string {
  if (camera.legacy) return '主视频 · 局部放大'
  const { target, from, to } = camera
  let subject = '主视频'
  if (target.kind === 'presenter') subject = '人物小窗'
  if (target.kind === 'clip') {
    const clip = project.clips.find((item) => item.id === target.clipId)
    subject =
      project.assets.find((item) => item.id === clip?.assetId)?.displayName ??
      '视频片段'
  }
  let move = '调整构图'
  if (to.window) {
    if (to.window.width === 1 && to.window.height === 1) move = '转全屏'
    else if (from.window && from.window.x !== to.window.x)
      move = to.window.x < from.window.x ? '向左移动' : '向右移动'
    else move = '移动窗口'
  } else if (from.window) move = '恢复窗口位置'
  else if (to.tiltY !== from.tiltY)
    move = to.tiltY < from.tiltY ? '向左倾斜' : '向右倾斜'
  else if (to.tiltX !== from.tiltX || to.rotation !== from.rotation)
    move = '旋转'
  else if (to.zoom !== from.zoom || to.zoom !== 1) {
    move =
      (to.zoom >= from.zoom ? '推近 ' : '拉远 ') +
      Number(to.zoom.toFixed(2)) +
      '×'
  }
  return subject + ' · ' + move
}
