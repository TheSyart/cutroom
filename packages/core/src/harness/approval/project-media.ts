import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { writeTextAtomic } from '../../store/atomic-json'

/** The project path and ID come from the bound project, never from model arguments. */
export interface ProjectMediaScope {
  projectPath: string
  projectId: string
  recipient: string
}

/** One independently replaceable private receipt per project, operation and destination. */
export class ProjectMediaGrants {
  constructor(private readonly stateRoot: string) {}

  private receipt(scope: ProjectMediaScope, toolName: string) {
    const key = createHash('sha256')
      .update(
        JSON.stringify([
          scope.projectPath,
          scope.projectId,
          toolName,
          scope.recipient,
        ]),
      )
      .digest('hex')
    return join(this.stateRoot, 'project-media-grants', key)
  }

  async has(scope: ProjectMediaScope, toolName: string): Promise<boolean> {
    try {
      return (
        (await readFile(this.receipt(scope, toolName), 'utf8')) === 'allowed\n'
      )
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false
      throw error
    }
  }

  remember(scope: ProjectMediaScope, toolName: string, signal?: AbortSignal) {
    return writeTextAtomic(this.receipt(scope, toolName), 'allowed\n', {
      mode: 0o600,
      signal,
    })
  }
}
