import { createHash, randomUUID } from 'node:crypto'
import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

type Holder = {
  id: string
  ownerHash: string
  canYield(): boolean
  revoke(): void
}
type Entry = { hash: string; holder?: Holder; generation: string }

const digest = (value: string) =>
  createHash('sha256').update(value).digest('hex')

// One registry per desktop bridge. Selection commits synchronously after all
// asynchronous checks so two opens cannot both acquire the same inode.
export class ExternalMcpOwners {
  private entries = new Map<string, Entry>()
  constructor(private root?: string) {}
  private file(identity: string) {
    return this.root && join(this.root, digest(identity))
  }
  private current(identity: string) {
    const existing = this.entries.get(identity)
    const file = this.file(identity)
    if (existing || !file) return existing
    let hash: string
    try {
      hash = readFileSync(file, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
      throw error
    }
    const entry: Entry = { hash, generation: randomUUID() }
    this.entries.set(identity, entry)
    return entry
  }
  conflict(
    identity: string,
    holder: Holder,
    args: Record<string, unknown>,
    name?: string,
  ) {
    const previous = this.current(identity)
    if (previous?.holder === holder) return
    if (previous && previous.hash !== holder.ownerHash) {
      const takeoverId = digest(previous.generation + holder.id)
      if (args.takeoverId !== takeoverId || args.userReply !== '确认接管') {
        return {
          code: 'project_in_use',
          message: JSON.stringify({
            takeoverId,
            name,
            message:
              '工程由其他连接占用。用原 key 和 takeoverId 请求宿主向用户确认接管，否则需原会话释放。',
          }),
        }
      }
    }
    if (previous?.holder && !previous.holder.canYield())
      return { code: 'busy', message: '原连接正在操作，请等待完成。' }
  }
  claim(identity: string, holder: Holder, args: Record<string, unknown>) {
    const conflict = this.conflict(identity, holder, args)
    if (conflict) return conflict
    const previous = this.current(identity)
    if (previous?.holder === holder) return
    const file = this.file(identity)
    if (file && this.root) {
      mkdirSync(this.root, { recursive: true, mode: 0o700 })
      const temp = file + '.' + randomUUID()
      try {
        writeFileSync(temp, holder.ownerHash, { mode: 0o600, flag: 'wx' })
        renameSync(temp, file)
      } finally {
        rmSync(temp, { force: true })
      }
    }
    previous?.holder?.revoke()
    this.entries.set(identity, {
      hash: holder.ownerHash,
      holder,
      generation: randomUUID(),
    })
  }
  detach(identity: string, holder: Holder, release: boolean) {
    const current = this.entries.get(identity)
    if (current?.holder !== holder) return
    if (!release) {
      delete current.holder
      return
    }
    const file = this.file(identity)
    if (file) rmSync(file, { force: true })
    this.entries.delete(identity)
  }
}
