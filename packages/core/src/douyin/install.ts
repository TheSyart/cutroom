import { createHash, randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  rename,
  rm,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { join } from 'node:path'
import { gunzip, inflateRaw } from 'node:zlib'
import { promisify } from 'node:util'

const gunzipAsync = promisify(gunzip)
const inflateRawAsync = promisify(inflateRaw)

export const DOUYIN_VERSION_URL =
  'https://open.douyin.com/api/douyin/v1/cli/version/'
export const DOUYIN_RELEASE_BASE_URL =
  'https://lf-aihub.douyinpic.com/obj/developer/douyin-open-cli/'

const MAX_MANIFEST_BYTES = 64 * 1024
const MAX_ARCHIVE_BYTES = 128 * 1024 * 1024
const MAX_ENTRIES = 512

export type DouyinInstallStage =
  | 'resolving'
  | 'downloading'
  | 'verifying'
  | 'extracting'
  | 'validating'
  | 'installing'

export interface DouyinInstallProgress {
  stage: DouyinInstallStage
  percent: number
}

export interface DouyinCliInstallerOptions {
  /** Fixed managed directory. The binary lives under `<root>/bin`. */
  root: string
  platform?: NodeJS.Platform
  arch?: string
  versionUrl?: string
  releaseBaseUrl?: string
  fetch?: typeof fetch
  /** Test hook; default runs the staged binary with --version. */
  verifyBinary?: (path: string) => Promise<string>
}

export interface DouyinCliInstallResult {
  binaryPath: string
  version: string
  managed: true
}

function fail(message: string): never {
  throw new Error(message)
}

function semver(value: string): {
  core: [number, number, number]
  prerelease: string[]
} | null {
  const match = value
    .trim()
    .match(
      /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/,
    )
  if (!match) return null
  return {
    core: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease: match[4] ? match[4].split('.') : [],
  }
}

/** Compare two release versions; prerelease sorts before the release. */
export function compareVersions(a: string, b: string): number {
  const left = semver(a)
  const right = semver(b)
  if (!left || !right) fail('无效的版本号。')
  for (let index = 0; index < 3; index++) {
    const delta = left.core[index]! - right.core[index]!
    if (delta !== 0) return delta < 0 ? -1 : 1
  }
  if (!left.prerelease.length && !right.prerelease.length) return 0
  if (!left.prerelease.length) return 1
  if (!right.prerelease.length) return -1
  const length = Math.max(left.prerelease.length, right.prerelease.length)
  for (let index = 0; index < length; index++) {
    const one = left.prerelease[index]
    const two = right.prerelease[index]
    if (one === undefined) return -1
    if (two === undefined) return 1
    if (one === two) continue
    const oneNumeric = /^\d+$/.test(one)
    const twoNumeric = /^\d+$/.test(two)
    if (oneNumeric && twoNumeric) return Number(one) < Number(two) ? -1 : 1
    if (oneNumeric) return -1
    if (twoNumeric) return 1
    return one < two ? -1 : 1
  }
  return 0
}

export function douyinBinaryName(platform: NodeJS.Platform): string {
  return platform === 'win32' ? 'douyin-open-cli.exe' : 'douyin-open-cli'
}

export function managedDouyinBinary(
  root: string,
  platform: NodeJS.Platform = process.platform,
): string {
  return join(root, 'bin', douyinBinaryName(platform))
}

function platformRelease(platform: NodeJS.Platform): string {
  if (platform === 'darwin') return 'darwin'
  if (platform === 'linux') return 'linux'
  if (platform === 'win32') return 'windows'
  fail('当前系统不支持抖音官方 CLI 的一键安装。')
}

function releaseArch(arch: string): 'amd64' | 'arm64' {
  if (arch === 'x64' || arch === 'amd64') return 'amd64'
  if (arch === 'arm64' || arch === 'aarch64') return 'arm64'
  fail('当前 CPU 架构不受抖音官方 CLI 支持。')
}

function safePath(raw: string): string {
  const path = raw.replace(/\\/g, '/').replace(/^\.\/+/, '')
  if (!path || path.startsWith('/') || path.includes('\0'))
    fail('官方发行包包含无效路径。')
  const parts = path.split('/').filter((part) => part !== '')
  if (parts.some((part) => part === '.' || part === '..'))
    fail('官方发行包包含越界路径。')
  return parts.join('/')
}

interface ArchiveEntry {
  path: string
  data: Buffer
}

function parseOctal(data: Buffer, start: number, length: number): number {
  const text = data
    .subarray(start, start + length)
    .toString('ascii')
    .replace(/\0.*$/, '')
    .trim()
  if (!text) return 0
  if (!/^[0-7]+$/.test(text)) fail('官方发行包包含损坏的 tar 头。')
  return parseInt(text, 8)
}

function cString(data: Buffer, start: number, length: number): string {
  const slice = data.subarray(start, start + length)
  const end = slice.indexOf(0)
  return slice.subarray(0, end < 0 ? slice.length : end).toString('utf8')
}

function paxPath(data: Buffer): string | undefined {
  let offset = 0
  while (offset < data.length) {
    const space = data.indexOf(0x20, offset)
    if (space < 0) break
    const length = Number(data.subarray(offset, space).toString('ascii'))
    if (
      !Number.isInteger(length) ||
      length <= 0 ||
      offset + length > data.length
    )
      break
    const record = data
      .subarray(space + 1, offset + length - 1)
      .toString('utf8')
    const equals = record.indexOf('=')
    if (equals > 0 && record.slice(0, equals) === 'path')
      return record.slice(equals + 1)
    offset += length
  }
  return undefined
}

/** Minimal POSIX tar reader: regular files only, no links or device nodes. */
function parseTar(data: Buffer): ArchiveEntry[] {
  const entries: ArchiveEntry[] = []
  const paths = new Set<string>()
  let offset = 0
  let longPath: string | undefined
  while (offset + 512 <= data.length) {
    const header = data.subarray(offset, offset + 512)
    if (header.every((byte) => byte === 0)) break
    const storedChecksum = parseOctal(header, 148, 8)
    let checksum = 0
    for (let index = 0; index < 512; index++)
      checksum += index >= 148 && index < 156 ? 0x20 : header[index]!
    if (storedChecksum !== checksum) fail('官方发行包的 tar 校验和无效。')
    const prefix = cString(header, 345, 155)
    const name = cString(header, 0, 100)
    const size = parseOctal(header, 124, 12)
    const type = String.fromCharCode(header[156] || 0x30)
    if (size > MAX_ARCHIVE_BYTES) fail('官方发行包条目过大。')
    const dataStart = offset + 512
    if (dataStart + size > data.length) fail('官方发行包内容被截断。')
    const body = data.subarray(dataStart, dataStart + size)
    const next = dataStart + Math.ceil(size / 512) * 512
    if (type === 'x') {
      longPath = paxPath(body) ?? longPath
    } else if (type === 'L') {
      longPath = cString(body, 0, body.length).replace(/\0.*$/, '')
    } else if (type === '0' || type === '\0' || type === '') {
      const path = safePath(longPath ?? (prefix ? prefix + '/' + name : name))
      longPath = undefined
      if (paths.has(path)) fail('官方发行包包含重复条目。')
      paths.add(path)
      entries.push({ path, data: Buffer.from(body) })
      if (entries.length > MAX_ENTRIES) fail('官方发行包条目过多。')
    } else if (type === '5') {
      // Directories carry no payload we need.
    } else {
      fail('官方发行包包含不允许的条目类型。')
    }
    offset = next
  }
  return entries
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index++) {
    let value = index
    for (let bit = 0; bit < 8; bit++)
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    table[index] = value >>> 0
  }
  return table
})()

function crc32(data: Buffer): number {
  let value = 0xffffffff
  for (const byte of data)
    value = CRC_TABLE[(value ^ byte) & 0xff]! ^ (value >>> 8)
  return (value ^ 0xffffffff) >>> 0
}

/** Minimal ZIP reader for the official Windows release. */
async function parseZip(data: Buffer): Promise<ArchiveEntry[]> {
  let eocd = -1
  const floor = Math.max(0, data.length - 65_557)
  for (let offset = data.length - 22; offset >= floor; offset--) {
    if (data.readUInt32LE(offset) === 0x06054b50) {
      eocd = offset
      break
    }
  }
  if (eocd < 0) fail('官方 Windows 发行包缺少 ZIP 目录。')
  const count = data.readUInt16LE(eocd + 10)
  const centralOffset = data.readUInt32LE(eocd + 16)
  if (count < 1 || count > MAX_ENTRIES || centralOffset >= data.length)
    fail('官方 Windows 发行包目录无效。')
  const entries: ArchiveEntry[] = []
  const paths = new Set<string>()
  let offset = centralOffset
  for (let index = 0; index < count; index++) {
    if (offset + 46 > data.length || data.readUInt32LE(offset) !== 0x02014b50)
      fail('官方 Windows 发行包目录损坏。')
    const flags = data.readUInt16LE(offset + 8)
    const method = data.readUInt16LE(offset + 10)
    const expectedCrc = data.readUInt32LE(offset + 16)
    const compressed = data.readUInt32LE(offset + 20)
    const uncompressed = data.readUInt32LE(offset + 24)
    const nameLength = data.readUInt16LE(offset + 28)
    const extraLength = data.readUInt16LE(offset + 30)
    const commentLength = data.readUInt16LE(offset + 32)
    const localOffset = data.readUInt32LE(offset + 42)
    if (flags & 1) fail('官方 Windows 发行包包含加密条目。')
    if (uncompressed > MAX_ARCHIVE_BYTES || compressed > MAX_ARCHIVE_BYTES)
      fail('官方 Windows 发行包条目过大。')
    const rawName = data
      .subarray(offset + 46, offset + 46 + nameLength)
      .toString('utf8')
    const path = safePath(rawName.replace(/\/$/, ''))
    if (
      localOffset + 30 > data.length ||
      data.readUInt32LE(localOffset) !== 0x04034b50
    )
      fail('官方 Windows 发行包本地头损坏。')
    const localName = data.readUInt16LE(localOffset + 26)
    const localExtra = data.readUInt16LE(localOffset + 28)
    const start = localOffset + 30 + localName + localExtra
    if (start + compressed > data.length)
      fail('官方 Windows 发行包内容被截断。')
    const payload = data.subarray(start, start + compressed)
    if (method !== 0 && method !== 8)
      fail('官方 Windows 发行包使用了不支持的压缩方式。')
    const body =
      method === 0 ? Buffer.from(payload) : await inflateRawAsync(payload)
    if (body.length !== uncompressed || crc32(body) !== expectedCrc)
      fail('官方 Windows 发行包条目校验失败。')
    if (paths.has(path)) fail('官方 Windows 发行包包含重复条目。')
    paths.add(path)
    entries.push({ path, data: body })
    offset += 46 + nameLength + extraLength + commentLength
  }
  return entries
}

async function download(
  url: string,
  maxBytes: number,
  signal: AbortSignal | undefined,
  fetcher: typeof fetch,
  onBytes?: (received: number, total: number | null) => void,
): Promise<Buffer> {
  if (!/^https?:\/\//i.test(url)) fail('官方下载地址不是 HTTPS。')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 60_000)
  const abort = () => controller.abort(signal?.reason)
  signal?.addEventListener('abort', abort, { once: true })
  try {
    const response = await fetcher(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'user-agent': 'Cutroom' },
    })
    if (!response.ok) fail('下载官方发行包失败。')
    const advertised = Number(response.headers.get('content-length'))
    if (Number.isFinite(advertised) && advertised > maxBytes)
      fail('官方发行包超过大小上限。')
    const reader = response.body?.getReader()
    if (!reader) fail('官方发行包没有可读取的内容。')
    const chunks: Buffer[] = []
    let received = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      received += value.byteLength
      if (received > maxBytes) {
        await reader.cancel().catch(() => undefined)
        fail('官方发行包超过大小上限。')
      }
      chunks.push(Buffer.from(value))
      onBytes?.(
        received,
        Number.isFinite(advertised) && advertised > 0 ? advertised : null,
      )
    }
    return Buffer.concat(chunks, received)
  } catch (error) {
    if (signal?.aborted) throw new Error('安装已取消。')
    if (error instanceof Error && error.message.startsWith('官方')) throw error
    throw new Error('无法下载官方发行包，请检查网络后重试。')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

function checksumFor(manifest: string, archive: string): string {
  const matches = manifest
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/))
    .filter((parts) => parts.length >= 2 && parts[1] === archive)
  if (matches.length !== 1) fail('官方校验文件中没有唯一的发行包记录。')
  const hash = matches[0]![0]!.toLowerCase()
  if (!/^[a-f0-9]{64}$/.test(hash)) fail('官方校验文件格式无效。')
  return hash
}

function archiveEntries(
  archive: Buffer,
  platform: NodeJS.Platform,
): Promise<ArchiveEntry[]> {
  return platform === 'win32'
    ? parseZip(archive)
    : gunzipAsync(archive).then(parseTar)
}

function defaultVerifyBinary(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      path,
      ['--version'],
      {
        timeout: 20_000,
        maxBuffer: 64 * 1024,
        windowsHide: true,
        shell: false,
      },
      (error, stdout) => {
        if (error) {
          reject(new Error('官方 CLI 无法运行。'))
          return
        }
        const version = stdout
          .trim()
          .match(
            /^douyin-open-cli version (\d+\.\d+\.\d+(?:[-+][\w.-]+)?)$/,
          )?.[1]
        if (!version) {
          reject(new Error('官方 CLI 版本输出无法识别。'))
          return
        }
        resolve(version)
      },
    )
  })
}

/**
 * Downloads the official release tile, verifies its published SHA-256, then
 * extracts and replaces the managed binary. Nothing is written to the target
 * before the archive and the staged executable both validate.
 */
export class DouyinCliInstaller {
  private readonly platform: NodeJS.Platform
  private readonly arch: string
  private readonly versionUrl: string
  private readonly releaseBaseUrl: string
  private readonly fetcher: typeof fetch
  private readonly verifyBinary: (path: string) => Promise<string>
  readonly binaryPath: string

  constructor(private readonly options: DouyinCliInstallerOptions) {
    this.platform = options.platform ?? process.platform
    this.arch = options.arch ?? process.arch
    this.versionUrl = options.versionUrl ?? DOUYIN_VERSION_URL
    this.releaseBaseUrl = (
      options.releaseBaseUrl ?? DOUYIN_RELEASE_BASE_URL
    ).replace(/\/+$/, '')
    this.fetcher = options.fetch ?? fetch
    this.verifyBinary = options.verifyBinary ?? defaultVerifyBinary
    this.binaryPath = managedDouyinBinary(options.root, this.platform)
  }

  async latestVersion(signal?: AbortSignal): Promise<string> {
    const payload = await download(
      this.versionUrl,
      MAX_MANIFEST_BYTES,
      signal,
      this.fetcher,
    )
    let json: unknown
    try {
      json = JSON.parse(payload.toString('utf8'))
    } catch {
      fail('官方版本接口返回了无法识别的结果。')
    }
    const version =
      json &&
      typeof json === 'object' &&
      'data' in json &&
      json.data &&
      typeof json.data === 'object' &&
      'latest_version' in json.data &&
      typeof json.data.latest_version === 'string'
        ? json.data.latest_version
        : ''
    if (!semver(version)) fail('官方版本接口没有返回有效版本。')
    return version
  }

  async checkLatest(
    signal?: AbortSignal,
  ): Promise<{ latestVersion: string | null; checkError: string | null }> {
    try {
      return {
        latestVersion: await this.latestVersion(signal),
        checkError: null,
      }
    } catch (error) {
      if (signal?.aborted) throw error
      return {
        latestVersion: null,
        checkError: '无法检查更新，请检查网络后重试。',
      }
    }
  }

  async install(
    expectedVersion: string | null,
    onProgress: (progress: DouyinInstallProgress) => void,
    signal?: AbortSignal,
  ): Promise<DouyinCliInstallResult> {
    const version = expectedVersion ?? (await this.latestVersion(signal))
    if (!semver(version)) fail('官方发行版本无效。')
    const os = platformRelease(this.platform)
    const arch = releaseArch(this.arch)
    const suffix = this.platform === 'win32' ? 'zip' : 'tar.gz'
    const archiveName = `douyin-open-cli-${version}-${os}-${arch}.${suffix}`
    const manifestName = `SHA256SUMS-${version}`
    onProgress({ stage: 'resolving', percent: 2 })
    const manifest = (
      await download(
        `${this.releaseBaseUrl}/${manifestName}`,
        MAX_MANIFEST_BYTES,
        signal,
        this.fetcher,
      )
    ).toString('utf8')
    const expected = checksumFor(manifest, archiveName)
    const archive = await download(
      `${this.releaseBaseUrl}/${archiveName}`,
      MAX_ARCHIVE_BYTES,
      signal,
      this.fetcher,
      (received, total) =>
        onProgress({
          stage: 'downloading',
          percent: total
            ? Math.min(72, 8 + Math.floor((received / total) * 64))
            : 40,
        }),
    )
    signal?.throwIfAborted()
    onProgress({ stage: 'verifying', percent: 74 })
    const actual = createHash('sha256').update(archive).digest('hex')
    if (actual !== expected) fail('官方发行包 SHA-256 校验失败，已终止安装。')
    onProgress({ stage: 'extracting', percent: 80 })
    const entries = await archiveEntries(archive, this.platform)
    const binaryPath =
      this.platform === 'win32' ? 'douyin-open-cli.exe' : 'douyin-open-cli'
    const binaries = entries.filter((entry) => entry.path === binaryPath)
    if (binaries.length !== 1) fail('官方发行包中找不到唯一的 CLI 可执行文件。')
    const binary = binaries[0]!.data
    if (binary.length < 1024 || binary.length > MAX_ARCHIVE_BYTES)
      fail('官方 CLI 可执行文件大小异常。')
    onProgress({ stage: 'validating', percent: 88 })
    await mkdir(this.options.root, { recursive: true, mode: 0o700 })
    const stageRoot = await mkdtemp(join(this.options.root, '.install-'))
    const staged = join(stageRoot, binaryPath)
    try {
      await writeFile(staged, binary, { mode: 0o755 })
      await chmod(staged, 0o755)
      const reported = await this.verifyBinary(staged)
      if (compareVersions(reported, version) !== 0)
        fail('官方 CLI 版本与发行包不一致。')
      signal?.throwIfAborted()
      onProgress({ stage: 'installing', percent: 94 })
      const binDir = join(this.options.root, 'bin')
      await mkdir(binDir, { recursive: true, mode: 0o700 })
      try {
        const target = await lstat(this.binaryPath)
        if (target.isDirectory() || target.isSymbolicLink())
          fail('托管 CLI 路径不是普通文件。')
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
      const backup =
        this.platform === 'win32'
          ? join(binDir, `.douyin-open-cli-backup-${randomUUID()}`)
          : null
      let backedUp = false
      if (backup) {
        try {
          await rename(this.binaryPath, backup)
          backedUp = true
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
        }
      }
      try {
        // Same-filesystem rename replaces the old file atomically on POSIX.
        await rename(staged, this.binaryPath)
      } catch (error) {
        if (backedUp)
          await rename(backup!, this.binaryPath).catch(() => undefined)
        throw error
      }
      if (backedUp) await unlink(backup!).catch(() => undefined)
      await chmod(this.binaryPath, 0o755).catch(() => undefined)
      onProgress({ stage: 'installing', percent: 100 })
      return { binaryPath: this.binaryPath, version, managed: true }
    } finally {
      await rm(stageRoot, { recursive: true, force: true })
    }
  }
}
