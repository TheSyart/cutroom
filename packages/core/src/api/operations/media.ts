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
          kind: z.enum(['audio', 'image', 'video']).optional(),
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
  'videoGen.test': operation(
    z.tuple([
      z
        .object({
          provider: z.enum(['minimax_h3', 'volcengine_seedance']),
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
