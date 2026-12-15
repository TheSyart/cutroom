import {
  PersistenceCorruptionError,
  PersistenceIoError,
  type PersistenceReceipt,
  type SnapshotCodec,
} from './types'
import { asSupported, declaredVersion } from './version'
export interface SnapshotReadResult<T> {
  readonly found: boolean
  readonly value: T
  readonly receipt: PersistenceReceipt
}

export abstract class SnapshotBase<
  T,
  A extends { readonly directorySync: string },
> {
  readonly path: string
  readonly codec: SnapshotCodec<T>
  protected readonly adapter: A
  private readonly fileMode: number
  private readonly directoryMode: number
  private readonly corruptionPolicy:
    'quarantine_and_fallback' | 'quarantine_and_throw'
  protected readonly corruptionBackupPath?: (path: string) => string

  protected constructor(
    options: {
      path: string
      codec: SnapshotCodec<T>
      fileMode?: number
      directoryMode?: number
      corruptionPolicy?: 'quarantine_and_fallback' | 'quarantine_and_throw'
      corruptionBackupPath?: (path: string) => string
    },
    adapter: A,
  ) {
    this.path = options.path
    this.codec = options.codec
    this.adapter = adapter
    this.fileMode = options.fileMode ?? 0o600
    this.directoryMode = options.directoryMode ?? 0o700
    this.corruptionPolicy =
      options.corruptionPolicy ?? 'quarantine_and_fallback'
    this.corruptionBackupPath = options.corruptionBackupPath
  }

  protected missing(fallback: T): SnapshotReadResult<T> {
    return {
      found: false,
      value: fallback,
      receipt: this.receipt(this.codec.schemaVersion, 'missing_default', null),
    }
  }
  protected decode(input: unknown, fallback: T): SnapshotReadResult<T> {
    const newer = this.newer(input, fallback)
    if (newer) return newer
    const decoded = this.codec.decode(input)
    return {
      found: true,
      value: decoded.value,
      receipt: this.receipt(
        decoded.schemaVersion,
        decoded.migrated ? 'migrated_in_memory' : 'none',
        null,
      ),
    }
  }
  protected corrupt(
    cause: unknown,
    backup: string,
    fallback: T,
  ): SnapshotReadResult<T> {
    if (this.corruptionPolicy === 'quarantine_and_throw')
      throw new PersistenceCorruptionError(this.path, null, {
        cause,
        corruptionBackup: backup,
      })
    return {
      found: false,
      value: fallback,
      receipt: this.receipt(
        this.codec.schemaVersion,
        'quarantined_corrupt_snapshot',
        backup,
      ),
    }
  }
  protected encode(value: T): string {
    try {
      const encoded = JSON.stringify(this.codec.encode(value), null, 2)
      if (encoded === undefined)
        throw new Error('snapshot codec did not produce a JSON document')
      return `${encoded}\n`
    } catch (cause) {
      throw new PersistenceIoError('serialize', this.path, { cause })
    }
  }
  /** A file a newer Emperor wrote: read as well as this build can, as is. */
  private newer(input: unknown, fallback: T): SnapshotReadResult<T> | null {
    const key = this.codec.versionKey
    const version = key ? declaredVersion(input, key) : null
    if (key === undefined || version === null) return null
    const supported = this.codec.schemaVersion
    if (version <= supported) return null
    let value = fallback
    try {
      value = this.codec.decode(asSupported(input, key, supported)).value
    } catch {
      // Nothing this build understands: the fallback, the file untouched.
    }
    return {
      found: true,
      value,
      receipt: this.receipt(version, 'newer_version_read_only', null),
    }
  }

  protected writeOptions() {
    return {
      adapter: this.adapter,
      fileMode: this.fileMode,
      directoryMode: this.directoryMode,
    }
  }

  protected receipt(
    schemaVersion: number,
    recoveryAction: PersistenceReceipt['recoveryAction'],
    corruptionBackup: string | null,
  ): PersistenceReceipt {
    return {
      primitive: 'snapshot',
      schemaVersion,
      lastGoodSeq: null,
      recoveryAction,
      corruptionBackup,
      durability:
        this.adapter.directorySync === 'supported'
          ? 'file_and_directory'
          : 'file_only',
    }
  }
}
