import { SnapshotBase, type SnapshotReadResult } from './snapshot-base'
import {
  NODE_SYNC_PERSISTENCE_ADAPTER,
  durableReplaceSync,
  quarantineFileSync,
  type SyncDurableWriteOptions,
  type SyncPersistenceAdapter,
} from './sync-io'
import {
  PersistenceCorruptionError,
  PersistenceIoError,
  type PersistenceReceipt,
  type SnapshotCodec,
} from './types'
import {
  DataFileNewerError,
  knownWritable,
  newerVersionOf,
  rememberWritable,
} from './version'

export interface AtomicSnapshotSyncOptions<T> extends SyncDurableWriteOptions {
  readonly path: string
  readonly codec: SnapshotCodec<T>
  readonly corruptionPolicy?: 'quarantine_and_fallback' | 'quarantine_and_throw'
  corruptionBackupPath?(path: string): string
  readonly adapter?: SyncPersistenceAdapter
}

export type SnapshotSyncReadResult<T> = SnapshotReadResult<T>
export class AtomicSnapshotSync<T> extends SnapshotBase<
  T,
  SyncPersistenceAdapter
> {
  constructor(options: AtomicSnapshotSyncOptions<T>) {
    super(options, options.adapter ?? NODE_SYNC_PERSISTENCE_ADAPTER)
  }
  read(options: { fallback: T }): SnapshotSyncReadResult<T> {
    if (!this.adapter.exists(this.path)) return this.missing(options.fallback)
    try {
      const input = JSON.parse(this.adapter.readText(this.path)) as unknown
      return this.decode(input, options.fallback)
    } catch (cause) {
      if (cause instanceof PersistenceIoError) throw cause
      let backup: string
      try {
        backup = quarantineFileSync(
          this.path,
          this.writeOptions(),
          this.corruptionBackupPath?.(this.path),
        )
      } catch (quarantineCause) {
        throw new PersistenceCorruptionError(this.path, null, {
          cause: quarantineCause,
        })
      }
      return this.corrupt(cause, backup, options.fallback)
    }
  }

  write(value: T): PersistenceReceipt {
    const body = this.encode(value)
    this.assertWritable()
    durableReplaceSync(this.path, body, this.writeOptions())
    if (this.codec.versionKey) {
      let stat = null
      try {
        stat = this.adapter.stat(this.path)
      } catch {
        // The next write reads the file again.
      }
      rememberWritable(this.path, stat)
    }
    return this.receipt(this.codec.schemaVersion, 'none', null)
  }

  /** REL-03: never replace a file a newer Emperor wrote. */
  private assertWritable(): void {
    const key = this.codec.versionKey
    if (!key || !this.adapter.exists(this.path)) return
    if (knownWritable(this.path, this.adapter.stat(this.path))) return
    const supported = this.codec.schemaVersion
    const version = newerVersionOf(
      this.adapter.readText(this.path),
      key,
      supported,
    )
    if (version !== null)
      throw new DataFileNewerError(this.path, version, supported)
  }
}
