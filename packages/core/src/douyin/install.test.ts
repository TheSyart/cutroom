import { afterEach, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import { gzipSync } from 'node:zlib'
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  compareVersions,
  DouyinCliInstaller,
  managedDouyinBinary,
} from './install'

const roots: string[] = []
const servers: Server[] = []
afterEach(async () => {
  for (const server of servers.splice(0))
    await new Promise<void>((done) => server.close(() => done()))
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true })
})

function octal(header: Buffer, offset: number, length: number, value: number) {
  header.write(value.toString(8).padStart(length - 1, '0') + '\0', offset)
}

function tarHeader(name: string, size: number): Buffer {
  const header = Buffer.alloc(512)
  header.write(name, 0, 100, 'utf8')
  octal(header, 100, 8, 0o755)
  octal(header, 108, 8, 0)
  octal(header, 116, 8, 0)
  octal(header, 124, 12, size)
  octal(header, 136, 12, 1)
  header.fill(0x20, 148, 156)
  header[156] = 0x30
  header.write('ustar\0', 257, 'ascii')
  header.write('00', 263, 'ascii')
  let checksum = 0
  for (const byte of header) checksum += byte
  header.write(checksum.toString(8).padStart(6, '0') + '\0 ', 148, 'ascii')
  return header
}

function tarGz(entries: { path: string; data: Buffer }[]): Buffer {
  const parts: Buffer[] = []
  for (const entry of entries) {
    parts.push(tarHeader(entry.path, entry.data.length))
    parts.push(entry.data)
    const padding = (512 - (entry.data.length % 512)) % 512
    if (padding) parts.push(Buffer.alloc(padding))
  }
  parts.push(Buffer.alloc(1024))
  return gzipSync(Buffer.concat(parts))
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

function zip(entries: { path: string; data: Buffer }[]): Buffer {
  const locals: Buffer[] = []
  const centrals: Buffer[] = []
  let offset = 0
  for (const entry of entries) {
    const name = Buffer.from(entry.path)
    const crc = crc32(entry.data)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0x0800, 6)
    local.writeUInt16LE(0, 8)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(entry.data.length, 18)
    local.writeUInt32LE(entry.data.length, 22)
    local.writeUInt16LE(name.length, 26)
    locals.push(local, name, entry.data)
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0x0800, 8)
    central.writeUInt16LE(0, 10)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(entry.data.length, 20)
    central.writeUInt32LE(entry.data.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt32LE(offset, 42)
    centrals.push(central, name)
    offset += local.length + name.length + entry.data.length
  }
  const centralBuffer = Buffer.concat(centrals)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(centralBuffer.length, 12)
  eocd.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, centralBuffer, eocd])
}

function binary(text: string): Buffer {
  return Buffer.concat([Buffer.from(text), Buffer.alloc(2048, 0x20)])
}

async function serve(files: Record<string, Buffer | string>) {
  const server = createServer((request, response) => {
    const path = (request.url ?? '').split('?')[0]!
    const file = files[path]
    if (file === undefined) {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, {
      'content-type': path.endsWith('.json')
        ? 'application/json'
        : 'text/plain',
      'content-length': Buffer.byteLength(file),
    })
    response.end(file)
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  servers.push(server)
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('no address')
  return 'http://127.0.0.1:' + address.port
}

function fixture(
  version: string,
  options: { checksum?: string; platform?: NodeJS.Platform } = {},
) {
  const platform = options.platform ?? 'darwin'
  const suffix = platform === 'win32' ? 'zip' : 'tar.gz'
  const name = `douyin-open-cli-${version}-${platform === 'win32' ? 'windows' : platform}-arm64.${suffix}`
  const bin = platform === 'win32' ? 'douyin-open-cli.exe' : 'douyin-open-cli'
  const data =
    platform === 'win32'
      ? zip([{ path: bin, data: binary('windows') }])
      : tarGz([
          { path: bin, data: binary('#!/bin/sh\nexit 0\n') },
          { path: 'skills/douyin-open-cli/SKILL.md', data: Buffer.from('#') },
        ])
  const hash =
    options.checksum ?? createHash('sha256').update(data).digest('hex')
  return {
    name,
    data,
    files: {
      '/version': JSON.stringify({ data: { latest_version: version } }),
      [`/SHA256SUMS-${version}`]: `${hash}  ${name}\n`,
      [`/${name}`]: data,
    } as Record<string, Buffer | string>,
  }
}

it('compares release versions with prerelease ordering', () => {
  expect(compareVersions('1.0.12', '1.0.13')).toBe(-1)
  expect(compareVersions('1.0.13', '1.0.13')).toBe(0)
  expect(compareVersions('1.0.13-beta.2', '1.0.13')).toBe(-1)
  expect(compareVersions('1.0.13-beta.10', '1.0.13-beta.2')).toBe(1)
})

it('detects the latest version and degrades cleanly when offline', async () => {
  const release = fixture('1.2.3')
  const base = await serve(release.files)
  const root = await mkdtemp(join(tmpdir(), 'douyin-install-'))
  roots.push(root)
  const installer = new DouyinCliInstaller({
    root,
    platform: 'darwin',
    arch: 'arm64',
    versionUrl: base + '/version',
    releaseBaseUrl: base,
    verifyBinary: async () => '1.2.3',
  })
  await expect(installer.checkLatest()).resolves.toEqual({
    latestVersion: '1.2.3',
    checkError: null,
  })
  const offline = new DouyinCliInstaller({
    root,
    versionUrl: 'http://127.0.0.1:1/version',
    releaseBaseUrl: base,
  })
  await expect(offline.checkLatest()).resolves.toEqual({
    latestVersion: null,
    checkError: '无法检查更新，请检查网络后重试。',
  })
})

it('installs with SHA-256 verification and atomically replaces an old binary', async () => {
  const root = await mkdtemp(join(tmpdir(), 'douyin-install-'))
  roots.push(root)
  const target = managedDouyinBinary(root, 'darwin')
  await mkdir(join(root, 'bin'), { recursive: true })
  await writeFile(target, 'old-binary')
  const release = fixture('1.2.3')
  const base = await serve(release.files)
  const installer = new DouyinCliInstaller({
    root,
    platform: 'darwin',
    arch: 'arm64',
    versionUrl: base + '/version',
    releaseBaseUrl: base,
    verifyBinary: async (path) => {
      expect((await lstat(path)).mode & 0o111).not.toBe(0)
      return '1.2.3'
    },
  })
  const stages: string[] = []
  const result = await installer.install('1.2.3', (progress) =>
    stages.push(progress.stage),
  )
  expect(result).toEqual({
    binaryPath: target,
    version: '1.2.3',
    managed: true,
  })
  expect((await readFile(target)).equals(binary('#!/bin/sh\nexit 0\n'))).toBe(
    true,
  )
  expect(await readFile(target, 'utf8')).toContain('#!/bin/sh')
  expect(stages).toEqual(
    expect.arrayContaining([
      'downloading',
      'verifying',
      'extracting',
      'validating',
      'installing',
    ]),
  )
  expect((await lstat(target)).mode & 0o777).toBe(0o755)
})

it('leaves the old binary untouched when the checksum fails', async () => {
  const root = await mkdtemp(join(tmpdir(), 'douyin-install-'))
  roots.push(root)
  const target = managedDouyinBinary(root, 'darwin')
  await mkdir(join(root, 'bin'), { recursive: true })
  await writeFile(target, 'old-binary')
  const release = fixture('1.2.3', { checksum: '0'.repeat(64) })
  const base = await serve(release.files)
  const installer = new DouyinCliInstaller({
    root,
    platform: 'darwin',
    arch: 'arm64',
    versionUrl: base + '/version',
    releaseBaseUrl: base,
    verifyBinary: async () => '1.2.3',
  })
  await expect(installer.install('1.2.3', () => undefined)).rejects.toThrow(
    'SHA-256',
  )
  expect(await readFile(target, 'utf8')).toBe('old-binary')
})

it('reads the official Windows ZIP without a shell', async () => {
  const root = await mkdtemp(join(tmpdir(), 'douyin-install-'))
  roots.push(root)
  const release = fixture('1.2.3', { platform: 'win32' })
  const base = await serve(release.files)
  const installer = new DouyinCliInstaller({
    root,
    platform: 'win32',
    arch: 'arm64',
    versionUrl: base + '/version',
    releaseBaseUrl: base,
    verifyBinary: async () => '1.2.3',
  })
  const result = await installer.install('1.2.3', () => undefined)
  expect(result.binaryPath.endsWith('douyin-open-cli.exe')).toBe(true)
  expect(
    (await readFile(result.binaryPath, 'utf8')).startsWith('windows'),
  ).toBe(true)
})

it('rejects a tar archive with a path traversal entry', async () => {
  const root = await mkdtemp(join(tmpdir(), 'douyin-install-'))
  roots.push(root)
  const archive = tarGz([
    { path: '../escape', data: Buffer.from('bad') },
    { path: 'douyin-open-cli', data: binary('#!/bin/sh\nexit 0\n') },
  ])
  const hash = createHash('sha256').update(archive).digest('hex')
  const name = 'douyin-open-cli-1.2.3-darwin-arm64.tar.gz'
  const base = await serve({
    '/version': JSON.stringify({ data: { latest_version: '1.2.3' } }),
    [`/SHA256SUMS-1.2.3`]: `${hash}  ${name}\n`,
    [`/${name}`]: archive,
  })
  const installer = new DouyinCliInstaller({
    root,
    platform: 'darwin',
    arch: 'arm64',
    versionUrl: base + '/version',
    releaseBaseUrl: base,
    verifyBinary: async () => '1.2.3',
  })
  await expect(installer.install('1.2.3', () => undefined)).rejects.toThrow(
    '越界',
  )
})
