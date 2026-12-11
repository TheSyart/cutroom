#!/usr/bin/env npx tsx
/**
 * Standalone Aliyun vs Volcengine TTS A/B Benchmark Harness (Cutroom Batch 1)
 *
 * Uses an isolated temporary `stateRoot` so legacy config migration never interferes.
 * Evaluates 4 arms across 6 standardized prompts:
 *   - A1: Aliyun Qwen3-TTS Flash (`Cherry` / `Ethan`, with & without `instructions`)
 *   - A2: Aliyun CosyVoice v3.5 Plus (enrolled/designed voice ID via `ALIYUN_COSYVOICE_ID`)
 *   - V1: Volcengine Doubao TTS v3 (`X-Api-Key` or `AppID + AccessToken`, verifies WAV header)
 *   - V2: Volcengine Seed Audio 1.5 (`text_to_audio` + `reference_to_audio` + `speechRate` + official SRT/JSONL)
 *
 * Usage:
 *   npx tsx scripts/bench-tts-ab.ts [--out <dir>] [--ref-wav <path>] [--dry-run]
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { synthesizeAliyunTts } from '../packages/core/src/editing/analysis/aliyun-tts'
import { MediaSuiteConfigService } from '../packages/core/src/media-gen/media-suite-config'
import { SeedAudioService } from '../packages/core/src/media-gen/seed-audio-service'
import { VoiceSuiteService } from '../packages/core/src/media-gen/voice-suite-service'
import { GeneratedResourceLibrary } from '../packages/core/src/media/resource-library'

interface CorpusItem {
  id: string
  label: string
  language: 'zh' | 'en' | 'auto'
  text: string
  instruct?: string
}

const CORPUS: CorpusItem[] = [
  {
    id: 'p1_hook',
    label: '15字短钩子',
    language: 'zh',
    text: '三秒看懂这次剪辑升级，效率直接翻倍。',
  },
  {
    id: 'p2_codeswitch',
    label: '95字中英混读',
    language: 'auto',
    text: 'Cutroom 通过 MCP 协议把 Codex 和本地剪辑时间线打通，只需一句自然语言，就能自动完成粗剪、配音和字幕对齐，创作者把精力留在导演判断上。',
  },
  {
    id: 'p3_long',
    label: '260字长段含数字价格',
    language: 'zh',
    text: '过去大家都在卷单个模型的极限能力，但在真实视频生产里，写稿、剪片、配音和做封面各自需要不同的专长。2026年之后，真正拉开差距的不是换一个更贵的订阅，而是把多套外部 Agent 接入同一个可视化工程画布。以 48kHz 配音为例，每分钟成本大约 ¥1.00/分，单次最长支持 360 秒连续输出；配合句级 SRT 字幕与自动响度校准，原本要熬夜折腾十几个小时的工程，现在半小时内就能完成初剪与审片！你觉得下一代剪辑软件最该补齐哪一环？',
  },
  {
    id: 'p4_expressive',
    label: '情绪表演句',
    language: 'zh',
    text: '哇，居然一遍就过审了！哈哈，早知道直接单次生成，哪还用熬到凌晨三点啊。',
    instruct: '语速轻快，略带惊喜和轻松的笑意，句间停顿自然',
  },
  {
    id: 'p5_english',
    label: '40词英文旁白',
    language: 'en',
    text: 'Stop chasing a single model every week. Modern creators orchestrate multiple specialized agents across one shared timeline canvas, keeping human attention focused on narrative structure, pacing, and visual craft while automation handles repetitive assembly.',
  },
  {
    id: 'p6_clone',
    label: '音色复刻一致性',
    language: 'zh',
    text: '别再把时间浪费在重复拉轨道上了，让外部 Agent 接管枯燥的装配工作，我们专注把故事讲好。',
  },
]

interface SampleMetrics {
  armId: string
  armLabel: string
  promptId: string
  status: 'ok' | 'skipped_missing_credentials' | 'error'
  error?: string
  latencyMs?: number
  durationSec?: number
  charsPerSec?: number
  rtf?: number
  validRiffHeader?: boolean
  lufs?: number | null
  truePeakDbtp?: number | null
  silenceRatio?: number | null
  officialSubtitlesSrt?: boolean
  officialSubtitlesJsonl?: boolean
  audioFile?: string
  provider?: string
  model?: string
  voice?: string | null
}

function checkRiffWavHeader(buf: Buffer): boolean {
  return (
    buf.length >= 44 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WAVE'
  )
}

function analyzeAudioWithFfmpeg(filePath: string): {
  durationSec: number
  lufs: number | null
  truePeakDbtp: number | null
  silenceRatio: number | null
} {
  let durationSec = 0
  let lufs: number | null = null
  let truePeakDbtp: number | null = null
  let silenceRatio: number | null = null
  try {
    const out = execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        filePath,
      ],
      { encoding: 'utf8', timeout: 15_000 },
    )
    durationSec = Number.parseFloat(out.trim()) || 0
  } catch {
    // ffprobe optional
  }
  const ff = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-i',
      filePath,
      '-af',
      'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json,silencedetect=noise=-35dB:d=0.3',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8', timeout: 20_000 },
  )
  const log = `${ff.stdout ?? ''}\n${ff.stderr ?? ''}`
  const lufsMatch = log.match(/"input_i"\s*:\s*"(-?\d+(?:\.\d+)?)"/)
  const tpMatch = log.match(/"input_tp"\s*:\s*"(-?\d+(?:\.\d+)?)"/)
  if (lufsMatch) lufs = Number.parseFloat(lufsMatch[1]!)
  if (tpMatch) truePeakDbtp = Number.parseFloat(tpMatch[1]!)
  let silentTotal = 0
  for (const m of log.matchAll(/silence_duration:\s*(\d+(?:\.\d+)?)/g)) {
    silentTotal += Number.parseFloat(m[1]!) || 0
  }
  if (durationSec > 0) {
    silenceRatio = Math.round((silentTotal / durationSec) * 1000) / 1000
  }
  return { durationSec, lufs, truePeakDbtp, silenceRatio }
}

function buildBlindHtml(results: SampleMetrics[]): string {
  const armIds = [...new Set(results.map((r) => r.armId))]
  const shuffled = [...armIds].sort(() => Math.random() - 0.5)
  const blindMap = Object.fromEntries(
    shuffled.map((id, idx) => [id, `引擎 ${String.fromCharCode(65 + idx)}`]),
  )
  const payload = JSON.stringify({ results, blindMap, corpus: CORPUS })
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Cutroom TTS A/B 盲听评测</title>
<style>
  :root { --bg:#121316; --card:#1b1d22; --fg:#f2f3f5; --muted:#9aa0ab; --border:#2b2f38; --accent:#6b8afd; }
  body.light { --bg:#f5f4f0; --card:#ffffff; --fg:#141518; --muted:#5c616c; --border:#dedbd3; --accent:#2d5bff; }
  body { margin:0; font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",sans-serif; background:var(--bg); color:var(--fg); padding:28px; }
  .top { display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; gap:12px; flex-wrap:wrap; }
  button { background:var(--card); color:var(--fg); border:1px solid var(--border); padding:8px 14px; border-radius:8px; cursor:pointer; }
  button.primary { background:var(--accent); color:#fff; border-color:transparent; }
  .prompt { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:16px; margin-bottom:16px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:12px; margin-top:12px; }
  .arm { border:1px solid var(--border); border-radius:10px; padding:12px; }
  .meta { font-size:12px; color:var(--muted); margin-top:6px; }
  audio { width:100%; margin-top:8px; }
  select { background:var(--bg); color:var(--fg); border:1px solid var(--border); border-radius:6px; padding:4px 8px; }
</style>
</head>
<body>
<div class="top">
  <div>
    <h1 style="margin:0;font-size:20px;">Cutroom 阿里云 vs 火山引擎 TTS 盲听评测</h1>
    <div style="color:var(--muted);font-size:13px;margin-top:4px;">先盲听打分（1–5），再点击「揭晓引擎」对比量化指标。</div>
  </div>
  <div style="display:flex;gap:8px;">
    <button onclick="document.body.classList.toggle('light')">明暗主题</button>
    <button class="primary" onclick="toggleReveal()">揭晓 / 隐藏引擎</button>
  </div>
</div>
<div id="app"></div>
<script>
const DATA = ${payload};
let revealed = false;
const scores = {};
function toggleReveal(){ revealed = !revealed; render(); }
function render(){
  const root = document.getElementById('app');
  root.innerHTML = DATA.corpus.map(c => {
    const rows = DATA.results.filter(r => r.promptId === c.id);
    return '<div class="prompt"><strong>' + c.label + '</strong><div style="color:var(--muted);font-size:13px;margin-top:4px;">' + c.text + '</div><div class="grid">' +
      rows.map(r => {
        const title = revealed ? (r.armLabel + ' (' + r.armId + ')') : DATA.blindMap[r.armId];
        const key = r.armId + ':' + r.promptId;
        const body = r.status === 'ok'
          ? '<audio controls src="' + r.audioFile + '"></audio>' +
            '<div class="meta">时长 ' + (r.durationSec ?? 0).toFixed(2) + 's · 耗时 ' + ((r.latencyMs ?? 0)/1000).toFixed(2) + 's · RTF ' + (r.rtf ?? 0).toFixed(2) + ' · LUFS ' + (r.lufs ?? '-') + ' · SRT ' + (r.officialSubtitlesSrt ? '✓' : '-') + '</div>' +
            '<div class="meta">MOS 评分：<select onchange="scores[\\'' + key + '\\']=this.value"><option value="">未评</option><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></div>'
          : '<div class="meta">状态：' + r.status + (r.error ? ' — ' + r.error : '') + '</div>';
        return '<div class="arm"><div><strong>' + title + '</strong></div>' + body + '</div>';
      }).join('') +
      '</div></div>';
  }).join('');
}
render();
</script>
</body>
</html>`
}

async function main() {
  const argv = process.argv.slice(2)
  const dryRun = argv.includes('--dry-run')
  const outIdx = argv.indexOf('--out')
  const refIdx = argv.indexOf('--ref-wav')
  const outDir = resolve(
    outIdx >= 0 && argv[outIdx + 1]
      ? argv[outIdx + 1]!
      : join(tmpdir(), `cutroom-tts-ab-${Date.now()}`),
  )
  const refWav =
    refIdx >= 0 && argv[refIdx + 1] ? resolve(argv[refIdx + 1]!) : undefined

  mkdirSync(join(outDir, 'audio'), { recursive: true })
  const isolatedRoot = mkdtempSync(join(tmpdir(), 'cutroom-tts-ab-state-'))

  const aliyunApiKey = process.env.ALIYUN_DASHSCOPE_API_KEY?.trim() || ''
  const aliyunCosyVoiceId = process.env.ALIYUN_COSYVOICE_ID?.trim() || ''
  const volcArkKey = process.env.VOLC_ARK_API_KEY?.trim() || ''
  const volcSpeechKey = process.env.VOLC_SPEECH_API_KEY?.trim() || ''
  const volcAppId = process.env.VOLC_APP_ID?.trim() || ''
  const volcAccessToken = process.env.VOLC_ACCESS_TOKEN?.trim() || ''

  const results: SampleMetrics[] = []
  try {
    const suite = new MediaSuiteConfigService(isolatedRoot)
    suite.saveConfig({
      activeProvider: 'volcengine',
      offlineSpeech: false,
      aliyun: {
        apiKey: aliyunApiKey,
        ttsModel: 'qwen3-tts-flash',
        ttsVoice: 'Cherry',
      },
      volcengine: {
        arkApiKey: volcArkKey,
        speechAuthMode: volcSpeechKey ? 'api_key' : 'app_token',
        speechApiKey: volcSpeechKey,
        appId: volcAppId,
        accessToken: volcAccessToken,
      },
      seedAudio15: {
        enabled: Boolean(volcArkKey),
        useVolcArkKey: true,
      },
    })
    const library = new GeneratedResourceLibrary(isolatedRoot)
    const seedAudio = new SeedAudioService(isolatedRoot, suite)
    const voiceSuite = new VoiceSuiteService(
      isolatedRoot,
      suite,
      library,
      seedAudio,
    )

    let refVoiceId: string | undefined
    if (refWav && existsSync(refWav)) {
      const rec = await library.importOriginal({
        kind: 'voice',
        name: 'AB-Benchmark-Ref-Voice',
        purpose: 'TTS A/B benchmark reference voice',
        originalPath: refWav,
        source: {
          projectId: 'bench',
          projectName: 'TTS A/B',
          assetId: 'ref',
          provider: 'local_upload',
        },
      })
      refVoiceId = rec.id
    }

    const runArm = async (
      armId: string,
      armLabel: string,
      hasCreds: boolean,
      runner: (
        item: CorpusItem,
        outPath: string,
      ) => Promise<{
        provider: string
        model: string
        voice?: string | null
        subtitlesSrt?: boolean
        subtitlesJsonl?: boolean
      }>,
    ) => {
      for (const item of CORPUS) {
        if (dryRun || !hasCreds) {
          results.push({
            armId,
            armLabel,
            promptId: item.id,
            status: 'skipped_missing_credentials',
            error: dryRun ? 'dry-run mode' : '缺少该引擎凭据',
          })
          continue
        }
        const relFile = `audio/${armId}-${item.id}.wav`
        const absFile = join(outDir, relFile)
        const t0 = Date.now()
        try {
          const meta = await runner(item, absFile)
          const latencyMs = Date.now() - t0
          const buf = readFileSync(absFile)
          const validRiffHeader = checkRiffWavHeader(buf)
          const stats = analyzeAudioWithFfmpeg(absFile)
          const rtf =
            stats.durationSec > 0
              ? Math.round((latencyMs / 1000 / stats.durationSec) * 100) / 100
              : undefined
          const charsPerSec =
            stats.durationSec > 0
              ? Math.round((item.text.length / stats.durationSec) * 100) / 100
              : undefined
          results.push({
            armId,
            armLabel,
            promptId: item.id,
            status: 'ok',
            latencyMs,
            durationSec: stats.durationSec,
            charsPerSec,
            rtf,
            validRiffHeader,
            lufs: stats.lufs,
            truePeakDbtp: stats.truePeakDbtp,
            silenceRatio: stats.silenceRatio,
            officialSubtitlesSrt: meta.subtitlesSrt,
            officialSubtitlesJsonl: meta.subtitlesJsonl,
            audioFile: relFile,
            provider: meta.provider,
            model: meta.model,
            voice: meta.voice ?? null,
          })
        } catch (err) {
          results.push({
            armId,
            armLabel,
            promptId: item.id,
            status: 'error',
            latencyMs: Date.now() - t0,
            error: err instanceof Error ? err.message : String(err),
          })
        }
      }
    }

    await runArm(
      'A1_qwen3_flash',
      '阿里云 Qwen3-TTS Flash (Cherry)',
      Boolean(aliyunApiKey),
      async (item, outPath) => {
        const res = await synthesizeAliyunTts({
          text: item.text,
          apiKey: aliyunApiKey,
          outputPath: outPath,
          voice: item.language === 'en' ? 'Ethan' : 'Cherry',
          model: 'qwen3-tts-flash',
          language: item.language,
          instruct: item.instruct,
        })
        return {
          provider: 'aliyun_tts',
          model: res.model,
          voice: res.voice,
        }
      },
    )

    await runArm(
      'A2_cosyvoice_v35',
      '阿里云 CosyVoice v3.5 Plus (复刻音色)',
      Boolean(aliyunApiKey && aliyunCosyVoiceId),
      async (item, outPath) => {
        suite.saveConfig({
          activeProvider: 'aliyun',
          aliyun: {
            ttsModel: 'cosyvoice-v3.5-plus',
            ttsVoice: aliyunCosyVoiceId,
          },
        })
        const res = await voiceSuite.synthesize({
          text: item.text,
          voice: aliyunCosyVoiceId,
          language: item.language,
          styleHint: item.instruct,
        })
        writeFileSync(outPath, readFileSync(res.savedPath))
        rmSync(res.savedPath, { force: true })
        return {
          provider: res.provider,
          model: res.model,
          voice: res.voiceName,
        }
      },
    )

    await runArm(
      'V1_doubao_tts_v3',
      '火山豆包语音 TTS v3',
      Boolean(volcSpeechKey || (volcAppId && volcAccessToken)),
      async (item, outPath) => {
        suite.saveConfig({ activeProvider: 'volcengine' })
        const res = await voiceSuite.synthesize({
          text: item.text,
          language: item.language,
        })
        writeFileSync(outPath, readFileSync(res.savedPath))
        rmSync(res.savedPath, { force: true })
        return {
          provider: res.provider,
          model: res.model,
          voice: res.voiceName,
        }
      },
    )

    await runArm(
      'V2_seed_audio_15',
      '火山 Seed Audio 1.5 (含原生参数与字幕)',
      Boolean(volcArkKey),
      async (item, outPath) => {
        const useRef = item.id === 'p6_clone' && Boolean(refVoiceId && refWav)
        const outcome = await seedAudio.generate({
          mode: useRef ? 'reference_to_audio' : 'text_to_audio',
          prompt: useRef
            ? `模仿 @音频1 的音色与节奏，自然干练地朗读：“${item.text}”`
            : `${item.instruct ? `（${item.instruct}）` : ''}自然清晰的科技博主口播朗读：“${item.text}”`,
          ...(useRef && refWav
            ? { referenceAudios: [{ pathOrUri: refWav }] }
            : {}),
          speechRate: 10,
          includeSubtitles: true,
          estimatedDurationSec: Math.max(5, Math.ceil(item.text.length / 6)),
        })
        if (!outcome.ok || !outcome.tracks[0]) {
          throw new Error(outcome.message)
        }
        writeFileSync(outPath, readFileSync(outcome.tracks[0].savedPath))
        rmSync(outcome.tracks[0].savedPath, { force: true })
        return {
          provider: outcome.provider,
          model: outcome.model,
          voice: useRef ? 'cloned_ref_1' : null,
          subtitlesSrt: Boolean(outcome.subtitlesSrt),
          subtitlesJsonl: Boolean(outcome.subtitlesJsonl),
        }
      },
    )

    const reportPath = join(outDir, 'benchmark-report.json')
    const htmlPath = join(outDir, 'blind-listening.html')
    writeFileSync(
      reportPath,
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          runId: randomUUID(),
          dryRun,
          results,
        },
        null,
        2,
      ),
    )
    writeFileSync(htmlPath, buildBlindHtml(results))
    console.log(
      JSON.stringify(
        {
          ok: true,
          reportPath,
          htmlPath,
          summary: {
            total: results.length,
            ok: results.filter((r) => r.status === 'ok').length,
            skipped: results.filter(
              (r) => r.status === 'skipped_missing_credentials',
            ).length,
            errors: results.filter((r) => r.status === 'error').length,
          },
        },
        null,
        2,
      ),
    )
  } finally {
    rmSync(isolatedRoot, { recursive: true, force: true })
  }
}

void main()
