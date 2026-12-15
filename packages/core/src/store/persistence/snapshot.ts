import { SnapshotBase, type SnapshotReadResult } from './snapshot-base'
import {
  NODE_PERSISTENCE_ADAPTER,
  durableReplace,
  quarantineFile,
  type DurableWriteOptions,
  type PersistenceAdapter,
} from './io'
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

export interface AtomicSnapshotOptions<T> extends DurableWriteOptions {
  readonly path: string
  readonly codec: SnapshotCodec<T>
  readonly corruptionPolicy?: 'quarantine_and_fallback' | 'quarantine_and_throw'
  corruptionBackupPath?(path: string): string
  readonly adapter?: PersistenceAdapter
}

export type { SnapshotReadResult }
export class AtomicSnapshot<T> extends SnapshotBase<T, PersistenceAdapter> {
  constructor(options: AtomicSnapshotOptions<T>) {
    super(options, options.adapter ?? NODE_PERSISTENCE_ADAPTER)
  }
  async read(options: { fallback: T }): Promise<SnapshotReadResult<T>> {
    if (!(await this.adapter.exists(this.path)))
      return this.missing(options.fallback)
    try {
      const input = JSON.parse(
        await this.adapter.readText(this.path),
      ) as unknown
      return this.decode(input, options.fallback)
    } catch (cause) {
      if (cause instanceof PersistenceIoError) throw cause
      let backup: string
      try {
        backup = await quarantineFile(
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

  async write(value: T): Promise<PersistenceReceipt> {
    const body = this.encode(value)
    await this.assertWritable()
    await durableReplace(this.path, body, this.writeOptions())
    if (this.codec.versionKey)
      rememberWritable(
        this.path,
        await this.adapter.stat(this.path).catch(() => null),
      )
    return this.receipt(this.codec.schemaVersion, 'none', null)
  }

  /** REL-03: never replace a file a newer Emperor wrote. */
  private async assertWritable(): Promise<void> {
    const key = this.codec.versionKey
    if (!key || !(await this.adapter.exists(this.path))) return
    if (knownWritable(this.path, await this.adapter.stat(this.path))) return
    const supported = this.codec.schemaVersion
    const text = await this.adapter.readText(this.path)
    const version = newerVersionOf(text, key, supported)
    if (version !== null)
      throw new DataFileNewerError(this.path, version, supported)
  }
}
