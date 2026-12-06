import { realpath } from 'node:fs/promises'
import { z } from 'zod'
import { analysisConfigSchema } from '../../editing/analysis/config'
import { motionIntensitySchema } from '../../editing/motion-intensity'
import { projectResolutionPresetSchema } from '../../editing/project-manifest'
import {
  soundClipCommandSchema,
  videoProjectImportInputSchema,
  videoProjectMetadataInputSchema,
  videoProjectMutateInputSchema,
  videoProjectOpenInputSchema,
  videoProjectReconnectInputSchema,
  videoProjectRelinkInputSchema,
  videoProjectRemoveMissingAssetInputSchema,
  videoProjectRevisionInputSchema,
  videoProjectTranscribeInputSchema,
  videoProjectTranscriptInputSchema,
  videoProjectFramesInputSchema,
} from '../../editing/types'
import {
  playbackHeightSchema,
  previewQualitySchema,
} from '../../editing/preview-quality'
import { idSchema, libraryId, operation } from './definition'

const projectSettingsPatchSchema = z
  .object({
    resolution: z
      .object({
        preset: projectResolutionPresetSchema.optional(),
        width: z.number().int().min(1).max(32_768).optional(),
        height: z.number().int().min(1).max(32_768).optional(),
      })
      .strict()
      .optional(),
    fps: z
      .union([
        z.literal(24),
        z.literal(25),
        z.literal(30),
        z.literal(50),
        z.literal(60),
      ])
      .optional(),
    audioSampleRate: z.union([z.literal(44_100), z.literal(48_000)]).optional(),
    defaultExport: z
      .object({
        codec: z.enum(['h264', 'hevc']).optional(),
        quality: z.enum(['standard', 'recommended', 'high']).optional(),
        format: z.enum(['mp4', 'mov']).optional(),
        resolutionPreset: z
          .enum(['canvas', '720p', '1080p', '2k', '4k'])
          .optional(),
        exportVideo: z.boolean().optional(),
        brandOutro: z.boolean().optional(),
        exportSrt: z.boolean().optional(),
        exportAudio: z.boolean().optional(),
        audioFormat: z.enum(['mp3', 'wav', 'm4a']).optional(),
      })
      .strict()
      .optional(),
    motionEnabled: z.boolean().optional(),
    motionIntensity: motionIntensitySchema.optional(),
  })
  .strict()

export const projectOperations = {
  'projects.list': operation(z.tuple([]), (api) => api.projects.list()),
  'projects.resolve': operation(z.tuple([z.string()]), (api, [path]) =>
    api.projects.resolve(path),
  ),
  'videoProject.addLibraryAsset': operation(
    z.tuple([
      videoProjectRevisionInputSchema.extend({ resourceId: libraryId }),
    ]),
    (api, [input]) => api.videoProject.addLibraryAsset(input),
  ),
  'videoProject.removeLibraryAsset': operation(
    z.tuple([videoProjectRevisionInputSchema.extend({ assetId: idSchema })]),
    (api, [input]) => api.videoProject.removeLibraryAsset(input),
  ),
  'videoProject.listSummaries': operation(
    z.union([
      z.tuple([]),
      z.tuple([
        z
          .object({
            projectPaths: z
              .array(z.string().min(1).max(4096))
              .max(100)
              .optional(),
            includeWorkspace: z.boolean().optional(),
          })
          .strict(),
      ]),
    ]),
    async (api, args) => {
      const requested = args[0]?.projectPaths ?? []
      const includeWorkspace = args[0]?.includeWorkspace ?? true
      const known = api.projects
        .list()
        .map((project) => project.project_path)
        .filter(
          (path): path is string =>
            typeof path === 'string' && path.trim() !== '',
        )
      const discovered = includeWorkspace
        ? await api.videoProject.discoverDefaultWorkspaceProjects()
        : []
      const ordered: string[] = []
      const seenRaw = new Set<string>()
      const seenCanonical = new Set<string>()
      for (const candidate of [...requested, ...known, ...discovered]) {
        const trimmed = candidate.trim()
        if (!trimmed || seenRaw.has(trimmed)) continue
        const canonical = await realpath(trimmed).catch(() => trimmed)
        if (seenCanonical.has(canonical)) continue
        seenRaw.add(trimmed)
        seenCanonical.add(canonical)
        ordered.push(trimmed)
        if (ordered.length >= 100) break
      }
      return api.videoProject.listSummaries(ordered)
    },
  ),
  'videoProject.create': operation(
    z.union([
      z.tuple([]),
      z.tuple([
        z
          .object({
            name: z.string().trim().min(1).max(200).optional(),
            parentDir: z.string().min(1).max(4096).optional(),
            settings: projectSettingsPatchSchema.optional(),
          })
          .strict(),
      ]),
    ]),
    (api, args) => api.videoProject.create(args[0]),
  ),
  'videoProject.rename': operation(
    z.tuple([
      z
        .object({
          sessionId: z.string().min(1).max(256).optional(),
          projectPath: z.string().min(1).max(4096).optional(),
          expectedRevision: z.number().int().nonnegative(),
          name: z.string().trim().min(1).max(200),
        })
        .strict()
        .refine(
          (value) => Boolean(value.sessionId || value.projectPath),
          'sessionId or projectPath is required',
        ),
    ]),
    (api, [input]) => api.videoProject.rename(input),
  ),
  'videoProject.workspaceConfig': operation(z.tuple([]), (api) =>
    api.getVideoWorkspaceConfig(),
  ),
  'videoProject.setWorkspaceConfig': operation(
    z.tuple([
      z
        .object({
          defaultProjectsDir: z.string().min(1).max(4096).nullable(),
        })
        .strict(),
    ]),
    (api, [input]) => api.setVideoWorkspaceConfig(input),
  ),
  'videoProject.getManifest': operation(
    z.tuple([z.object({ sessionId: z.string().min(1).max(256) }).strict()]),
    (api, [input]) => api.videoProject.getProjectManifest(input.sessionId),
  ),
  'videoProject.updateSettings': operation(
    z.tuple([
      z
        .object({
          sessionId: z.string().min(1).max(256),
          settings: projectSettingsPatchSchema,
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.updateProjectSettings(input),
  ),
  'videoProject.open': operation(
    z.tuple([videoProjectOpenInputSchema]),
    async (api, [input]) => {
      const opened = await api.videoProject.open(input)
      if (!opened.readOnlyReason) {
        try {
          await api.videoProject.editRunStatus({ sessionId: opened.sessionId })
        } catch (cause) {
          const code = (cause as { code?: string }).code
          if (
            code &&
            [
              'edit_run_invalid',
              'edit_run_key_invalid',
              'edit_run_missing',
              'draft_project_mismatch',
            ].includes(code)
          )
            opened.editRunRecovery =
              '精剪草稿暂时无法验证。原记录已保留，请恢复对应的工程、会话和签名密钥后重新打开。'
        }
      }
      return opened
    },
  ),
  'videoProject.motionSettings': operation(
    z.tuple([z.object({ sessionId: z.string().min(1).max(256) }).strict()]),
    (api, [input]) => api.videoProject.motionSettings(input),
  ),
  'videoProject.setMotionIntensity': operation(
    z.tuple([
      z
        .object({
          sessionId: z.string().min(1).max(256),
          motionIntensity: motionIntensitySchema,
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.setMotionIntensity(input),
  ),
  'videoProject.setMotionEnabled': operation(
    z.tuple([
      z
        .object({ sessionId: z.string().min(1).max(256), enabled: z.boolean() })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.setMotionEnabled(input),
  ),
  'videoProject.leaveMotionWorkspace': operation(
    z.tuple([z.object({ sessionId: z.string().min(1).max(256) }).strict()]),
    (api, [input]) => api.videoProject.leaveMotionWorkspace(input),
  ),
  'videoProject.processTree': operation(
    z.tuple([
      z
        .object({
          sessionId: idSchema,
          projectId: idSchema,
          target: z.enum(['live', 'draft']).optional(),
          runId: idSchema.optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.sessions.editingProcess(input),
  ),
  'videoProject.motionWork': operation(
    z.tuple([z.object({ sessionId: z.string().min(1).max(256) }).strict()]),
    (api, [input]) => api.videoProject.motionWork(input),
  ),
  'videoProject.mediaCacheUsage': operation(z.tuple([]), (api) =>
    api.videoProject.mediaCache.usage(),
  ),
  'videoProject.clearMediaCache': operation(z.tuple([]), (api) =>
    api.videoProject.mediaCache.usage(true),
  ),
  'videoProject.cacheMediaUrl': operation(
    z.tuple([
      z
        .object({
          sessionId: idSchema,
          handle: z.string().regex(/^[a-f0-9]{32}$/),
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.cacheMediaUrl(input),
  ),
  'videoProject.cachePlayback': operation(
    z.tuple([
      z
        .object({
          sessionId: idSchema,
          handle: z.string().regex(/^[a-f0-9]{32}$/),
          player: idSchema,
          active: z.boolean(),
        })
        .strict(),
    ]),
    (api, [input]) =>
      api.videoProject.mediaCache.playback(
        input.sessionId,
        input.handle,
        input.player,
        input.active,
      ),
  ),
  'videoProject.previewQuality': operation(
    z.tuple([
      z
        .object({
          sessionId: idSchema,
          quality: previewQualitySchema.optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.previewQuality(input),
  ),
  'videoProject.previewMedia': operation(
    z.tuple([
      z
        .object({
          sessionId: idSchema,
          assetId: idSchema,
          kind: z.enum(['playback', 'poster', 'source']),
          height: playbackHeightSchema.optional(),
          posterTime: z.number().nonnegative().max(86400).optional(),
          posterEnd: z.number().nonnegative().max(86400).optional(),
          force: z.boolean().optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.previewMedia(input),
  ),
  'videoProject.editingPermission': operation(
    z.tuple([
      z
        .object({
          sessionId: idSchema,
          mode: z.enum(['full', 'managed']).optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.editingPermission(input),
  ),
  'videoProject.startEditRun': operation(
    z.tuple([
      z
        .object({
          sessionId: idSchema,
          brief: z.string().trim().min(1).max(6000),
          mode: z.enum(['new', 'revision', 'revise_treatment']).optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.startEditRun(input),
  ),
  'videoProject.editRunStatus': operation(
    z.tuple([z.object({ sessionId: idSchema }).strict()]),
    (api, [input]) => api.videoProject.editRunStatus(input),
  ),
  'videoProject.pictureBoundaryPreview': operation(
    z.tuple([
      z
        .object({
          sessionId: idSchema,
          boundaryId: z.string().min(1).max(3200),
          cutFrame: z.number().int().nonnegative(),
          revision: z.number().int().nonnegative(),
          runId: idSchema.optional(),
          generation: z.number().int().nonnegative().optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.pictureBoundaryPreview(input),
  ),
  'videoProject.masterAudio': operation(
    z.tuple([
      z
        .object({ sessionId: idSchema, runId: z.string().uuid().optional() })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.masterAudio(input),
  ),
  'videoProject.editDraftSound': operation(
    z.tuple([
      z
        .object({
          sessionId: idSchema,
          runId: z.string().uuid(),
          generation: z.number().int().nonnegative(),
          command: soundClipCommandSchema,
          confirmedReviewId: z
            .string()
            .regex(/^[a-f0-9]{64}$/)
            .optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.editDraftSound(input),
  ),
  'videoProject.editRunDraft': operation(
    z.tuple([
      z
        .object({ sessionId: idSchema, runId: z.string().uuid().optional() })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.editRunDraft(input),
  ),
  'videoProject.editRunAction': operation(
    z.tuple([
      z
        .object({
          sessionId: idSchema,
          runId: z.string().uuid().optional(),
          action: z.enum(['cancel', 'resume', 'restore', 'adopt']),
          expectedRevision: z.number().int().nonnegative().optional(),
        })
        .strict()
        .refine(
          (input) =>
            input.action !== 'adopt' ||
            (input.runId && input.expectedRevision !== undefined),
          {
            message: '采用草稿需要刚审阅的任务及工程版本。',
          },
        ),
    ]),
    (api, [input]) => api.videoProject.editRunAction(input),
  ),
  'videoProject.importAssets': operation(
    z.tuple([
      videoProjectImportInputSchema.required({ expectedRevision: true }),
    ]),
    (api, [input]) => api.videoProject.importAssets(input),
  ),
  'videoProject.reconnectLinkedVideos': operation(
    z.tuple([videoProjectReconnectInputSchema]),
    (api, [input]) => api.videoProject.reconnectLinkedVideos(input),
  ),
  'videoProject.relinkAsset': operation(
    z.tuple([videoProjectRelinkInputSchema]),
    (api, [input]) => api.videoProject.relinkAsset(input),
  ),
  'videoProject.removeMissingAsset': operation(
    z.tuple([videoProjectRemoveMissingAssetInputSchema]),
    (api, [input]) => api.videoProject.removeMissingAsset(input),
  ),
  'videoProject.updateAssetMetadata': operation(
    z.tuple([videoProjectMetadataInputSchema]),
    (api, [input]) => api.videoProject.updateAssetMetadata(input),
  ),
  'videoProject.mutate': operation(
    z.tuple([videoProjectMutateInputSchema]),
    (api, [input]) => api.videoProject.mutate(input),
  ),
  'videoProject.undo': operation(
    z.tuple([videoProjectRevisionInputSchema]),
    (api, [input]) => api.videoProject.undo(input),
  ),
  'videoProject.redo': operation(
    z.tuple([videoProjectRevisionInputSchema]),
    (api, [input]) => api.videoProject.redo(input),
  ),
  'videoProject.treeDiff': operation(
    z.tuple([z.object({ sessionId: z.string().min(1) }).strict()]),
    (api, [input]) => api.videoProject.treeDiff(input),
  ),
  'videoProject.sceneFilmstrip': operation(
    z.tuple([
      z
        .object({
          sessionId: z.string().min(1),
          assetId: z.string().min(1),
          sourceIn: z.number().finite().nonnegative().max(86_400),
          sourceOut: z.number().finite().positive().max(86_400),
          maxFrames: z.number().int().min(2).max(12).optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.sceneFilmstrip(input),
  ),
  'videoProject.analysisStatus': operation(z.tuple([]), (api) =>
    api.videoProject.analysisStatus(),
  ),
  'videoProject.getAnalysisConfig': operation(z.tuple([]), (api) =>
    api.videoProject.getAnalysisConfig(),
  ),
  'videoProject.setAnalysisConfig': operation(
    z.tuple([analysisConfigSchema]),
    (api, [input]) => api.videoProject.setAnalysisConfig(input),
  ),
  'videoProject.speechHardwareAdvice': operation(
    z.union([
      z.tuple([]),
      z.tuple([z.object({ force: z.boolean().optional() }).strict()]),
    ]),
    (api, args) => api.videoProject.speechHardwareAdvice(args[0]?.force),
  ),
  'videoProject.installLocalSpeech': operation(
    z.union([
      z.tuple([]),
      z.tuple([
        z
          .object({
            tier: z.enum(['0.6b', '1.7b']).optional(),
            mirror: z.enum(['official', 'hf-mirror']).optional(),
            components: z
              .array(z.enum(['runtime', 'asr', 'tts']))
              .min(1)
              .max(3)
              .optional(),
          })
          .strict(),
      ]),
    ]),
    (api, args) => api.videoProject.installLocalSpeech(args[0]),
  ),
  'videoProject.cancelLocalSpeechInstall': operation(z.tuple([]), (api) =>
    api.videoProject.cancelLocalSpeechInstall(),
  ),
  'videoProject.previewTts': operation(
    z.tuple([
      z
        .object({
          text: z.string().trim().min(1).max(300),
          voice: z.string().trim().min(1).max(128).optional(),
          language: z.enum(['auto', 'zh', 'en']).optional(),
          instruct: z.string().trim().min(1).max(300).optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.previewTts(input),
  ),
  'videoProject.generateVoiceover': operation(
    z.tuple([
      z
        .object({
          engine: z.literal('macos-say').optional(),
          expectedRevision: z.number().int().nonnegative().optional(),
          sessionId: z.string().min(1).max(256),
          text: z.string().trim().min(1).max(2000),
          voice: z.string().trim().min(1).max(128).optional(),
          language: z.enum(['auto', 'zh', 'en']).optional(),
          instruct: z.string().trim().min(1).max(300).optional(),
          insertAtTime: z
            .number()
            .finite()
            .nonnegative()
            .max(86_400)
            .optional(),
          trackId: z.string().trim().min(1).max(128).optional(),
          addSubtitle: z.boolean().optional(),
          displayName: z.string().trim().min(1).max(160).optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.videoProject.generateVoiceover(input),
  ),
  'videoProject.transcribe': operation(
    z.tuple([videoProjectTranscribeInputSchema]),
    (api, [input]) => api.videoProject.transcribe(input),
  ),
  'videoProject.waveform': operation(
    z.tuple([videoProjectTranscriptInputSchema]),
    (api, [input]) => api.videoProject.waveform(input),
  ),
  'videoProject.transcript': operation(
    z.tuple([videoProjectTranscriptInputSchema]),
    (api, [input]) => api.videoProject.transcript(input),
  ),
  'videoProject.inspectFrames': operation(
    z.tuple([videoProjectFramesInputSchema]),
    (api, [input]) => api.videoProject.inspectFrames(input),
  ),
} as const
