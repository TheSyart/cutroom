import {
  coverBindingSchema,
  coverGenerateSchema,
  coverRetrySchema,
  coverSetSchema,
  coverSelectionSchema,
  coverExportSchema,
} from '../../editing/cover-brief'
import { creatorChange } from '../../memory/creator'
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

import { reference as caseRef } from '../../editing/reuse/contracts'
export const mediaOperations = {
  'creatorMemory.state': operation(z.tuple([]), (api) =>
    api.creatorMemory.state(),
  ),
  'creatorMemory.change': operation(z.tuple([creatorChange]), (api, [input]) =>
    api.creatorMemory.change(input),
  ),
  'resourceLibrary.creativeCatalog': operation(
    z.tuple([sessionRefSchema.partial()]),
    async (api, [input]) => {
      const snapshot = input.sessionId
        ? await api.videoProject.inspect(input.sessionId)
        : undefined
      await api.resourceScan.ensure()
      const { creativeInventory } = await import('../../editing/reuse/discover')
      const { entries, media, degradedSources } = await creativeInventory(
        api.resourceLibrary,
        snapshot,
      )
      return {
        entries,
        media,
        degradedSources,
      }
    },
  ),
  'resourceLibrary.inspectReference': operation(
    z.tuple([sessionRefSchema.extend({ ref: caseRef })]),
    async (api, [input]) => {
      const snapshot = await api.videoProject.inspect(input.sessionId)
      if (snapshot.readOnlyReason) return
      const { recordVisit, ownerId } = await import('../../editing/reuse/jobs')
      recordVisit(
        api.resourceLibrary.reuseRoot,
        ownerId(snapshot.project),
        [input.ref],
        'inspected',
      )
    },
  ),
  'resourceLibrary.casePreview': operation(z.tuple([caseRef]), (api, [ref]) =>
    api.caseMediaUrl(ref),
  ),
  'resourceLibrary.setCaseListed': operation(
    z.tuple([z.strictObject({ ref: caseRef, listed: z.boolean() })]),
    async (api, [input]) =>
      (await import('../../editing/reuse/cases')).setCaseListed(
        api.resourceLibrary.reuseRoot,
        input.ref,
        input.listed,
      ),
  ),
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
  'videoCover.expand': operation(
    z.tuple([
      coverSetSchema
        .extend({
          baseVariantId: z.string().uuid().optional(),
          instruction: z.string().max(1000).optional(),
          ratios: z
            .array(z.enum(['16:9', '3:4', '9:16', '1:1', '4:3']))
            .min(1)
            .max(5),
        })
        .strict(),
    ]),
    (api, [input]) => api.videoCover.expand(input),
  ),
  'videoCover.cleanupDrafts': operation(
    z.tuple([
      coverBindingSchema.extend({
        setId: z.string().uuid().optional(),
        keepVariantIds: z.array(z.string().uuid()).max(64).optional(),
      }),
    ]),
    (api, [input]) => api.videoCover.cleanupDrafts(input),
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
          seedance: z
            .object({
              apiKey: z.string().max(4096).optional(),
              model: z
                .enum([
                  'doubao-seedance-2-5',
                  'doubao-seedance-2-5-flash',
                  'doubao-seedance-2-0',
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
          volcSpeakerId: z.string().trim().min(1).max(256).optional(),
          sessionId: z.string().trim().min(1).max(128).optional(),
          assetId: z.string().trim().min(1).max(128).optional(),
          start: z.number().finite().min(0).optional(),
          end: z.number().finite().positive().optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.saveLibraryVoice(input),
  ),
  'resourceLibrary.bindVoice': operation(
    z.tuple([
      z
        .object({
          resourceId: libraryId,
          provider: z.enum(['aliyun', 'volcengine']),
          externalVoiceId: z.string().trim().min(1).max(256),
          model: z.string().trim().min(1).max(128).optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.bindLibraryVoice(input),
  ),
  'resourceLibrary.cloneVoice': operation(
    z.tuple([
      z
        .object({
          resourceId: libraryId,
          provider: z.enum(['aliyun', 'volcengine']),
          demoText: z.string().trim().min(1).max(300).optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.cloneLibraryVoice(input),
  ),
  'resourceLibrary.auditionVoice': operation(
    z.tuple([
      z
        .object({
          resourceId: libraryId,
          provider: z.enum(['aliyun', 'volcengine']),
          text: z.string().trim().min(1).max(600),
          styleHint: z.string().trim().max(240).optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.auditionLibraryVoice(input),
  ),
  'resourceLibrary.deleteUnused': operation(
    z.tuple([
      z
        .object({
          resourceIds: z.array(libraryId).min(1).max(200),
        })
        .strict(),
    ]),
    (api, [input]) => api.deleteUnusedResources(input.resourceIds),
  ),
  'resourceLibrary.importToProject': operation(
    z.tuple([
      z
        .object({
          sessionId: z.string().trim().min(1).max(128),
          resourceId: libraryId,
        })
        .strict(),
    ]),
    (api, [input]) => api.importLibraryResourceToProject(input),
  ),
  'mediaSuite.getConfig': operation(z.tuple([]), (api) =>
    api.mediaSuite.getConfig(),
  ),
  'mediaSuite.saveConfig': operation(
    z.tuple([
      z
        .object({
          activeProvider: z.enum(['aliyun', 'volcengine']).optional(),
          routing: z
            .object({
              videoProvider: z.enum(['aliyun', 'volcengine']).optional(),
              ttsProvider: z.enum(['aliyun', 'volcengine']).optional(),
              asrProvider: z.enum(['aliyun', 'volcengine']).optional(),
            })
            .strict()
            .optional(),
          defaultVoiceResourceId: z.string().max(128).optional(),
          offlineSpeech: z.boolean().optional(),
          aliyun: z
            .object({
              apiKey: z.string().max(4096).optional(),
              workspaceId: z.string().max(256).optional(),
              region: z.enum(['cn-beijing', 'ap-southeast-1']).optional(),
              videoModel: z
                .enum([
                  'wan3.0-video',
                  'wan3.0-video-prime',
                  'happywan',
                  'happywan-prime',
                  'wan2.7-t2v',
                  'wan2.7-i2v',
                  'wan2.6-t2v',
                ])
                .optional(),
              imageModel: z
                .enum([
                  'qwen-image-3.0-pro',
                  'qwen-image-3.0',
                  'wan2.7-image-pro',
                  'wanx2.1-t2i-plus',
                ])
                .optional(),
              ttsModel: z
                .enum([
                  'qwen-audio-3.1-tts-plus',
                  'qwen-audio-3.1-tts-flash',
                  'qwen-audio-3.0-tts-plus',
                  'qwen3-tts-flash',
                  'cosyvoice-v3.5-plus',
                  'cosyvoice-v3.5-flash',
                  'cosyvoice-v3',
                  'qwen-tts',
                ])
                .optional(),
              ttsVoice: z.string().trim().max(128).optional(),
              asrModel: z
                .enum(['qwen-audio-3.1-asr-flash-filetrans', 'fun-asr'])
                .optional(),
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
                  'doubao-seedance-2-5',
                  'doubao-seedance-2-5-flash',
                  'doubao-seedance-2-0',
                  'doubao-seedance-2-5-260628',
                  'doubao-seedance-2-0-260128',
                  'doubao-seedance-2-0-fast-260128',
                ])
                .optional(),
              videoRatio: z.enum(['16:9', '9:16', '1:1']).optional(),
              videoDuration: z.number().int().min(1).max(30).optional(),
              imageModel: z
                .enum([
                  'doubao-seedream-5-5',
                  'doubao-seedream-5-0-pro',
                  'doubao-seedream-5-0-flash',
                  'doubao-seedream-4-0-250828',
                  'doubao-seedream-3-0-t2i-250415',
                ])
                .optional(),
              ttsVoiceType: z.string().trim().max(256).optional(),
              asrResourceId: z.string().trim().min(1).max(128).optional(),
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
  'mediaSuite.testConnection': operation(
    z.tuple([
      z
        .object({
          target: z.enum(['aliyun', 'volcengine_ark', 'volcengine_speech']),
        })
        .strict(),
    ]),
    (api, [input]) => api.mediaSuite.testConnection(input.target),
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
          provider: z.enum(['aliyun_wan', 'volcengine_seedance']),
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
