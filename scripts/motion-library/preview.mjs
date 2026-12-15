import { read } from './library.mjs'
import './live.mjs'
import fs from 'node:fs'
import { createServer } from 'node:http'
const dir = 'dist/motion-library/'
const html = read('scripts/motion-library/preview.html')
fs.writeFileSync(dir + 'index.html', html)
fs.writeFileSync(
  dir + 'live.html',
  html
    .split('<script type="module">')[0]
    .replace(
      /<video id="player".*?<\/video>/,
      '<iframe sandbox="allow-scripts" style="width:100%;aspect-ratio:16/9;border:none;border-radius:16px"></iframe><audio loop muted></audio><header><button id="toggle"></button><input type="range" id="seek" aria-label="进度" min="0" max="179"><button id="sound">开启声音</button><span id="rate"></span></header><label>实时缩放 <input id="zoom" type="range" min=".8" max="1.2" step=".01" value="1"></label>',
    )
    .replace('试映版', '源码实时渲染')
    .replace(/<a id="clip".*?<\/a>/, '') +
    '<script type="module" src="live.js"></script></html>',
)
createServer((req, res) => {
  const name = req.url === '/' ? 'index.html' : req.url.slice(1)
  if (
    !/^(?:index\.(html|json)|live\.(html|json|js)|frame\.html|runtime\.js|beat\.wav|[A-Z0-9]+\.(mp4|webp|json))$/.test(
      name,
    ) ||
    !fs.existsSync(dir + name)
  )
    return res.writeHead(404).end()
  const size = fs.statSync(dir + name).size,
    range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
  const start = Number(range?.[1] || 0),
    end = Math.min(size - 1, Number(range?.[2] || size - 1))
  if (start > end) return res.writeHead(416).end()
  res.setHeader(
    'Content-Type',
    {
      html: 'text/html; charset=utf-8',
      js: 'text/javascript',
      wav: 'audio/wav',
      json: 'application/json',
      mp4: 'video/mp4',
      webp: 'image/webp',
    }[name.split('.')[1]],
  )
  res.setHeader('Accept-Ranges', 'bytes')
  res.setHeader('Content-Length', end - start + 1)
  res.setHeader('Cache-Control', 'no-store')
  if (range) {
    res.statusCode = 206
    res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
  }
  fs.createReadStream(dir + name, { start, end }).pipe(res)
}).listen(18373, '127.0.0.1')
