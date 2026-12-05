import { z } from 'zod'
import { motionIntensitySchema } from '../motion-intensity'
import { PROJECT_PRIVATE_DIR } from '../project-layout'

export const TIMELINE_FILE = 'timeline.json'

// An unbound folder with both files may be an older project with an unrelated timeline.json.
export const VIDEO_PROJECT_MANIFEST_FILES = [
  'video-edit.json',
  TIMELINE_FILE,
] as const

export type ProjectManifestFile = (typeof VIDEO_PROJECT_MANIFEST_FILES)[number]

export const WORKSPACE_DIRECTORY = PROJECT_PRIVATE_DIR

export const WORKSPACE_FILE = `${WORKSPACE_DIRECTORY}/workspace.json`

export const workspaceMetadataSchema = z
  .object({
    schemaVersion: z.literal(1),
    projectId: z.string().min(1).max(128),
    chatSessionId: z.string().min(1).max(256),
    editingPermission: z.enum(['full', 'managed']).optional(),
    motionEnabled: z.boolean().optional(),
    motionIntensity: motionIntensitySchema.optional(),
    manifest: z.enum(VIDEO_PROJECT_MANIFEST_FILES).optional(),
  })
  .strict()

export type WorkspaceMetadata = z.infer<typeof workspaceMetadataSchema>
