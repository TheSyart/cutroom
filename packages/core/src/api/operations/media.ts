import {
  coverBindingSchema,
  coverGenerateSchema,
  coverRetrySchema,
  coverSelectionSchema,
  coverExportSchema,
} from '../../editing/cover-brief'
import { imageGenerationUpdate } from '../../config/image-generation-config'
import { z } from 'zod'
import { idSchema, sessionRefSchema, libraryId, operation } from './definition'

const libraryRef = z.object({ resourceId: libraryId }).strict()

const libraryLabelPatch = z
  .object({
    name: z.string().trim().min(1).max(512).optional(),
    purpose: z.string().trim().min(1).max(4000).optional(),
  })
  .strict()

export const mediaOperations = {
  'resourceLibrary.search': operation(
    z.tuple([
      z
        .object({
          query: z.string().max(1000).optional(),
          kind: z.enum(['audio', 'image', 'video', 'voice']).optional(),
          availability: z.enum(['listed', 'unlisted', 'all']).optional(),
        })
        .strict(),
    ]),
    async (api, [query]) => {
      await api.resourceScan.ensure()
      return api.resourceLibrary.search(query)
    },
  ),
  'resourceLibrary.get': operation(
    z.tuple([libraryRef]),
    (api, [{ resourceId }]) => api.resourceLibrary.get(resourceId),
  ),
  'resourceLibrary.mediaUrl': operation(
    z.tuple([libraryRef]),
    (api, [{ resourceId }]) => api.libraryMediaUrl(resourceId),
  ),
  'resourceLibrary.waveform': operation(
    z.tuple([libraryRef]),
    async (api, [{ resourceId }]) =>
      api.videoAnalysis.originalWaveform(
        await api.resourceLibrary.originalPath(resourceId),
        resourceId,
      ),
  ),
  'resourceLibrary.update': operation(
    z.tuple([libraryRef.extend(libraryLabelPatch.shape)]),
    (api, [{ resourceId, ...patch }]) =>
      api.resourceLibrary.update(resourceId, patch),
  ),
  'resourceLibrary.setListed': operation(
    z.tuple([libraryRef.extend({ listed: z.boolean() })]),
    (api, [{ resourceId, listed }]) =>
      api.resourceLibrary.setListed(resourceId, listed),
  ),
  'resourceLibrary.uses': operation(
    z.tuple([libraryRef]),
    (api, [{ resourceId }]) => api.resourceLibrary.uses(resourceId),
  ),
  'resourceLibrary.placements': operation(
    z.tuple([libraryRef]),
    (api, [{ resourceId }]) => api.resourceScan.placements(resourceId),
  ),
  'resourceLibrary.delete': operation(
    z.tuple([libraryRef]),
    (api, [{ resourceId }]) => api.resourceLibrary.delete(resourceId),
  ),
  'resourceLibrary.scanReport': operation(z.tuple([]), (api) =>
    api.resourceScan.ensure(),
  ),
  'resourceLibrary.retryScan': operation(z.tuple([]), (api) =>
    api.resourceScan.retry(),
  ),
  'resourceLibrary.candidates': operation(
    z.tuple([sessionRefSchema]),
    async (api, [{ sessionId }]) => {
      const { project } = await api.videoProject.inspect(sessionId)
      return api.resourceCandidates.list(project.projectId)
    },
  ),
  'resourceLibrary.candidateMediaUrl': operation(
    z.tuple([sessionRefSchema.extend({ candidateId: libraryId })]),
    (api, [{ sessionId, candidateId }]) =>
      api.candidateMediaUrl(sessionId, candidateId),
  ),
  'resourceLibrary.collectCandidate': operation(
    z.tuple([
      sessionRefSchema.extend({
        candidateId: idSchema,
        ...libraryLabelPatch.shape,
      }),
    ]),
    async (api, [{ sessionId, candidateId, ...labels }]) => {
      const { project } = await api.videoProject.inspect(sessionId)
      return api.resourceCandidates.collect(
        project.projectId,
        candidateId,
        labels,
      )
    },
  ),
  'resourceLibrary.collect': operation(
    z.tuple([
      sessionRefSchema.extend({
        assetId: idSchema,
        ...libraryLabelPatch.shape,
      }),
    ]),
    async (api, [{ sessionId, ...input }]) => {
      const { projectPath } = await api.videoProject.inspect(sessionId)
      return api.resourceScan.collect({ projectPath, ...input })
    },
  ),
  'videoCover.get': operation(z.tuple([coverBindingSchema]), (api, [input]) =>
    api.videoCover.get(input),
  ),
  'videoCover.generate': operation(
    z.tuple([coverGenerateSchema]),
    (api, [input]) => api.videoCover.generate(input),
  ),
  'videoCover.retry': operation(z.tuple([coverRetrySchema]), (api, [input]) =>
    api.videoCover.retry(input),
  ),
  'videoCover.setMain': operation(
    z.tuple([coverSelectionSchema]),
    (api, [input]) => api.videoCover.setMain(input),
  ),
  'videoCover.export': operation(z.tuple([coverExportSchema]), (api, [input]) =>
    api.videoCover.export(input),
  ),
  'imageGeneration.getConfig': operation(z.tuple([]), (api) =>
    api.imageGeneration.getConfig(),
  ),
  'imageGeneration.setConfig': operation(
    z.tuple([imageGenerationUpdate]),
    (api, [input]) => api.imageGeneration.setConfig(input),
  ),
  'imageGeneration.test': operation(
    z.union([
      z.tuple([]),
      z.tuple([
        z
          .object({ sessionId: z.string().trim().min(1).max(128).optional() })
          .strict(),
      ]),
    ]),
    (api, args) => api.imageGeneration.test(args[0]),
  ),
  'imageGeneration.redraw': operation(
    z.tuple([
      z
        .object({
          sessionId: z.string().trim().min(1).max(128),
          assetId: z.string().trim().min(1).max(128),
          expectedRevision: z.number().int().nonnegative(),
        })
        .strict(),
    ]),
    (api, [input]) => api.imageGeneration.redraw(input),
  ),
  'videoGen.getConfig': operation(z.tuple([]), (api) =>
    api.videoGen.getConfig(),
  ),
  'videoGen.saveConfig': operation(
    z.tuple([
      z
        .object({
          minimax: z
            .object({
              apiKey: z.string().max(4096).optional(),
              model: z
                .enum(['MiniMax-H3', 'MiniMax-H3-Highspeed', 'MiniMax-H3-Lite'])
                .optional(),
              resolution: z.enum(['768P', '2K']).optional(),
              duration: z.number().int().min(1).max(30).optional(),
              generateAudio: z.boolean().optional(),
            })
            .strict()
            .optional(),
          seedance: z
            .object({
              apiKey: z.string().max(4096).optional(),
              model: z
                .enum([
                  'doubao-seedance-2-5-260628',
                  'doubao-seedance-2-0-260128',
                  'doubao-seedance-2-0-fast-260128',
                ])
                .optional(),
              ratio: z.enum(['16:9', '9:16', '1:1']).optional(),
              duration: z.number().int().min(1).max(30).optional(),
            })
            .strict()
            .optional(),
        })
        .strict(),
    ]),
    (api, [patch]) => api.videoGen.saveConfig(patch),
  ),
  'resourceLibrary.saveVoice': operation(
    z.tuple([
      z
        .object({
          name: z.string().trim().min(1).max(160),
          purpose: z.string().trim().min(1).max(512).optional(),
          language: z.string().trim().min(1).max(32).optional(),
          styleTags: z
            .array(z.string().trim().min(1).max(64))
            .max(16)
            .optional(),
          filePath: z.string().trim().min(1).max(4096).optional(),
          sessionId: z.string().trim().min(1).max(128).optional(),
          assetId: z.string().trim().min(1).max(128).optional(),
          start: z.number().finite().min(0).optional(),
          end: z.number().finite().positive().optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.saveLibraryVoice(input),
  ),
  'mediaSuite.getConfig': operation(z.tuple([]), (api) =>
    api.mediaSuite.getConfig(),
  ),
  'mediaSuite.saveConfig': operation(
    z.tuple([
      z
        .object({
          activeProvider: z
            .enum(['aliyun', 'volcengine', 'minimax'])
            .optional(),
          offlineSpeech: z.boolean().optional(),
          aliyun: z
            .object({
              apiKey: z.string().max(4096).optional(),
              workspaceId: z.string().max(256).optional(),
              videoModel: z
                .enum(['wan2.7-t2v', 'wan2.7-i2v', 'wan2.6-t2v'])
                .optional(),
              imageModel: z
                .enum([
                  'wan2.7-image-pro',
                  'qwen-image-3.0-pro',
                  'wanx2.1-t2i-plus',
                ])
                .optional(),
              ttsModel: z
                .enum([
                  'qwen3-tts-flash',
                  'cosyvoice-v3.5-plus',
                  'cosyvoice-v3.5-flash',
                  'cosyvoice-v3',
                  'qwen-tts',
                ])
                .optional(),
              ttsVoice: z.string().trim().min(1).max(128).optional(),
              asrModel: z.string().trim().min(1).max(128).optional(),
            })
            .strict()
            .optional(),
          volcengine: z
            .object({
              arkApiKey: z.string().max(4096).optional(),
              speechAuthMode: z.enum(['app_token', 'api_key']).optional(),
              appId: z.string().max(256).optional(),
              accessToken: z.string().max(4096).optional(),
              speechApiKey: z.string().max(4096).optional(),
              videoModel: z
                .enum([
                  'doubao-seedance-2-5-260628',
                  'doubao-seedance-2-0-260128',
                  'doubao-seedance-2-0-fast-260128',
                ])
                .optional(),
              videoRatio: z.enum(['16:9', '9:16', '1:1']).optional(),
              videoDuration: z.number().int().min(1).max(30).optional(),
              imageModel: z
                .enum([
                  'doubao-seedream-4-0-250828',
                  'doubao-seedream-3-0-t2i-250415',
                ])
                .optional(),
              ttsVoiceType: z.string().trim().min(1).max(256).optional(),
              asrResourceId: z.string().trim().min(1).max(128).optional(),
            })
            .strict()
            .optional(),
          minimax: z
            .object({
              apiKey: z.string().max(4096).optional(),
              region: z.enum(['cn', 'global']).optional(),
              videoModel: z
                .enum(['MiniMax-H3', 'MiniMax-H3-Highspeed', 'MiniMax-H3-Lite'])
                .optional(),
              videoResolution: z.enum(['768P', '2K']).optional(),
              videoDuration: z.number().int().min(1).max(30).optional(),
              generateAudio: z.boolean().optional(),
              imageModel: z.enum(['MiniMax-H3-Image', 'image-01']).optional(),
              ttsModel: z
                .enum([
                  'speech-2.8-hd',
                  'speech-2.8-turbo',
                  'speech-2.6-hd',
                  'speech-2.6-turbo',
                ])
                .optional(),
              ttsVoice: z.string().trim().min(1).max(128).optional(),
              asrModel: z.string().trim().min(1).max(128).optional(),
            })
            .strict()
            .optional(),
          seedAudio15: z
            .object({
              enabled: z.boolean().optional(),
              useVolcArkKey: z.boolean().optional(),
              standaloneArkApiKey: z.string().max(4096).optional(),
              model: z.string().trim().min(1).max(256).optional(),
            })
            .strict()
            .optional(),
        })
        .strict(),
    ]),
    (api, [patch]) => api.mediaSuite.saveConfig(patch),
  ),
  'mediaSuite.testSeedAudio': operation(
    z.union([
      z.tuple([]),
      z.tuple([z.object({ text: z.string().max(2400).optional() }).strict()]),
    ]),
    (api, args) => api.mediaSuite.testSeedAudio(args[0]?.text),
  ),
  'videoGen.test': operation(
    z.tuple([
      z
        .object({
          provider: z.enum(['aliyun_wan', 'minimax_h3', 'volcengine_seedance']),
          prompt: z.string().max(4000).optional(),
          pollOnce: z.boolean().optional(),
        })
        .strict(),
    ]),
    (api, [req]) => api.videoGen.test(req),
  ),
  'audioGen.getConfig': operation(z.tuple([]), (api) =>
    api.audioGen.getConfig(),
  ),
  'audioGen.saveConfig': operation(
    z.tuple([
      z
        .object({
          aliyun: z
            .object({
              apiKey: z.string().max(4096).optional(),
              model: z
                .enum(['qwen-tts', 'qwen3-tts-flash', 'cosyvoice-v3'])
                .optional(),
              voice: z.string().trim().min(1).max(128).optional(),
            })
            .strict()
            .optional(),
          volcengine: z
            .object({
              mode: z.enum(['doubao_tts_v3', 'seed_audio_1_5']).optional(),
              appId: z.string().max(256).optional(),
              accessToken: z.string().max(4096).optional(),
              voiceType: z.string().trim().min(1).max(256).optional(),
              arkApiKey: z.string().max(4096).optional(),
              seedAudioModel: z.string().trim().min(1).max(256).optional(),
            })
            .strict()
            .optional(),
        })
        .strict(),
    ]),
    (api, [patch]) => api.audioGen.saveConfig(patch),
  ),
  'audioGen.test': operation(
    z.tuple([
      z
        .object({
          provider: z.enum([
            'aliyun_dashscope_tts',
            'volcengine_doubao_tts',
            'volcengine_seed_audio',
          ]),
          text: z.string().max(4000).optional(),
        })
        .strict(),
    ]),
    (api, [req]) => api.audioGen.test(req),
  ),
} as const
