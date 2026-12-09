#!/usr/bin/env node
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const portIdx = process.argv.indexOf('--port')
const PORT =
  portIdx >= 0 && process.argv[portIdx + 1]
    ? Number(process.argv[portIdx + 1])
    : Number(process.env.PORT || 8789)

const HTML_PATH = path.join(__dirname, 'index.html')
const LOGOS_DIR = path.join(__dirname, 'logos')
const AUDIO_DIR = path.join(__dirname, 'audio')

function buildPlaceholderSvg(rawName) {
  const stem = path
    .basename(rawName, path.extname(rawName))
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 12)
  const label = (stem || 'LOGO').toUpperCase().slice(0, 6)
  const isLight = stem.includes('white')
  const bg = isLight ? '#1c1b18' : '#f4f1ea'
  const fg = isLight ? '#f4f1ea' : '#1c1b18'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <rect x="6" y="6" width="116" height="116" rx="24" fill="${bg}" stroke="#e84c1e" stroke-width="5"/>
  <text x="64" y="72" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,sans-serif" font-size="22" font-weight="700" fill="${fg}">${label}</text>
</svg>`
}

function buildSilentWav(seconds = 4, sampleRate = 8000) {
  const numSamples = sampleRate * seconds
  const dataSize = numSamples * 2
  const buf = Buffer.alloc(44 + dataSize)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + dataSize, 4)
  buf.write('WAVE', 8)
  buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(sampleRate, 24)
  buf.writeUInt32LE(sampleRate * 2, 28)
  buf.writeUInt16LE(2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(dataSize, 40)
  return buf
}

const FALLBACK_WAV = buildSilentWav(4, 8000)

function sendBuffer(res, buf, contentType, req) {
  const range = req.headers.range
  if (range) {
    const [startStr, endStr] = range.replace(/bytes=/, '').split('-')
    const start = Math.max(0, parseInt(startStr, 10) || 0)
    const end = Math.min(
      buf.length - 1,
      endStr ? parseInt(endStr, 10) : buf.length - 1,
    )
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${buf.length}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    })
    res.end(buf.subarray(start, end + 1))
    return
  }
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': buf.length,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache',
  })
  res.end(buf)
}

function sendFile(res, filePath, contentType, req) {
  const stat = fs.statSync(filePath)
  const range = req.headers.range
  if (range) {
    const [startStr, endStr] = range.replace(/bytes=/, '').split('-')
    const start = Math.max(0, parseInt(startStr, 10) || 0)
    const end = Math.min(
      stat.size - 1,
      endStr ? parseInt(endStr, 10) : stat.size - 1,
    )
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    })
    fs.createReadStream(filePath, { start, end }).pipe(res)
  } else {
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache',
    })
    fs.createReadStream(filePath).pipe(res)
  }
}

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0]
  if (url === '/' || url === '/index.html') {
    sendFile(res, HTML_PATH, 'text/html; charset=utf-8', req)
  } else if (url === '/manifest.json') {
    sendFile(
      res,
      path.join(__dirname, 'manifest.json'),
      'application/json; charset=utf-8',
      req,
    )
  } else if (url.startsWith('/audio/')) {
    const name = path.basename(url)
    const fp = path.join(AUDIO_DIR, name)
    if (fs.existsSync(fp)) {
      sendFile(res, fp, 'audio/wav', req)
    } else {
      sendBuffer(res, FALLBACK_WAV, 'audio/wav', req)
    }
  } else if (url.startsWith('/logos/')) {
    const name = path.basename(url)
    const fp = path.join(LOGOS_DIR, name)
    if (fs.existsSync(fp)) {
      const ct = name.endsWith('.svg') ? 'image/svg+xml' : 'image/png'
      sendFile(res, fp, ct, req)
    } else {
      const svg = Buffer.from(buildPlaceholderSvg(name), 'utf8')
      sendBuffer(res, svg, 'image/svg+xml; charset=utf-8', req)
    }
  } else {
    res.writeHead(404)
    res.end('Not Found')
  }
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Cutroom v6 Motion Reference Studio: http://127.0.0.1:${PORT}/`)
})
