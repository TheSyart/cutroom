// Local review adapter. One input clock, no seeking between portions, no
// speed changes. Keep all frames and PCM from the same decode for the child.
import { execFileSync } from 'node:child_process'
import {
  createReadStream,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
const [file, dir] = process.argv.slice(2)
if (!file || !dir) throw Error('review-av.mjs FILE NEW_DIRECTORY')
async function digest(path) {
  const h = createHash('sha256')
  for await (const chunk of createReadStream(path)) h.update(chunk)
  return h.digest('hex')
}
const sha256 = await digest(file)
const meta = JSON.parse(
  execFileSync('ffprobe', [
    '-v',
    'error',
    '-show_streams',
    '-show_format',
    '-of',
    'json',
    file,
  ]),
)
const v = meta.streams.find((s) => s.codec_type === 'video'),
  a = meta.streams.find((s) => s.codec_type === 'audio')
const duration = Number(meta.format.duration)
if (!v || !a || !Number.isFinite(duration) || duration <= 0)
  throw Error('Need video and audio')
mkdirSync(dir)
const start = Date.now()
const logs = execFileSync(
  'ffmpeg',
  [
    '-nostdin',
    '-hide_banner',
    '-loglevel',
    'error',
    '-xerror',
    '-re',
    '-i',
    file,
    '-map',
    '0:v:0',
    '-vf',
    'scale=90:160:force_original_aspect_ratio=decrease,pad=90:160:(ow-iw)/2:(oh-ih)/2,tile=15x12',
    '-fps_mode',
    'passthrough',
    '-q:v',
    '3',
    '-start_number',
    '0',
    join(dir, 'frames-%03d.jpg'),
    '-map',
    '0:a:0',
    '-af',
    'aresample=16000:async=1:first_pts=0,apad',
    '-t',
    String(duration),
    '-ac',
    '1',
    '-ar',
    '16000',
    '-f',
    's16le',
    join(dir, 'audio.pcm'),
    '-map',
    '0:v:0',
    '-vf',
    'scale=16:16',
    '-fps_mode',
    'passthrough',
    '-f',
    'framehash',
    '-',
  ],
  { encoding: 'utf8', maxBuffer: 64000000 },
)
const elapsed = (Date.now() - start) / 1000
const tb = logs.match(/#tb 0: (\d+)\/(\d+)/)
const pts = logs
  .split('\n')
  .filter((x) => x.startsWith('0,'))
  .map((x) => (Number(x.split(',')[2]) * Number(tb[1])) / Number(tb[2]))
const pcm = readFileSync(join(dir, 'audio.pcm'))
if (
  !pts.length ||
  Math.abs(pts.at(-1) - duration) > 0.15 ||
  Math.abs(pcm.length / 32000 - duration) > 0.05 ||
  elapsed < duration - 0.5 ||
  sha256 !== (await digest(file))
)
  throw Error('incomplete or changed media')
const windows = []
for (let i = 0; i < pts.length; i += 180) {
  const n = String(i / 180).padStart(3, '0'),
    image = 'frames-' + n + '.jpg',
    audio = 'audio-' + n + '.wav'
  const from = i ? pts[i] : 0,
    end = pts[i + 180] ?? duration
  if (end <= from || end - from > 8.001)
    throw Error('invalid frame cadence, use shorter sheets')
  execFileSync(
    'ffmpeg',
    [
      '-nostdin',
      '-loglevel',
      'error',
      '-f',
      's16le',
      '-ar',
      '16000',
      '-ac',
      '1',
      '-i',
      'pipe:0',
      join(dir, audio),
    ],
    {
      input: pcm.subarray(
        Math.round(from * 16000) * 2,
        Math.round(end * 16000) * 2,
      ),
    },
  )
  windows.push({
    start: from,
    end,
    rate: 1,
    first: i,
    count: Math.min(180, pts.length - i),
    image,
    audio,
    imageHash: await digest(join(dir, image)),
    audioHash: await digest(join(dir, audio)),
  })
}
writeFileSync(
  join(dir, 'coverage.json'),
  JSON.stringify(
    { sha256, duration, elapsed, frames: pts.length, windows },
    null,
    2,
  ),
)
