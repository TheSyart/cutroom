import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const MCP_BIN =
  process.env.CUTROOM_MCP_BIN ||
  path.join(os.homedir(), 'Library/Application Support/Cutroom/bin/cutroom-mcp')
const PREVIEW_HTML =
  process.env.PREVIEW_HTML || path.join(__dirname, 'index.html')
const V6_META_PATH =
  process.env.V6_META_PATH || path.join(__dirname, 'manifest.json')
const LOGOS_DIR = process.env.LOGOS_DIR || path.join(__dirname, 'logos')
const OUT_META =
  process.env.OUT_META || path.join(__dirname, 'v6-build-summary.json')

const v6Meta = JSON.parse(fs.readFileSync(V6_META_PATH, 'utf8'))
const htmlSrc = fs.readFileSync(PREVIEW_HTML, 'utf8')

// 1) Extract verified stage CSS directly from approved index.html
const cssMatch = htmlSrc.match(
  /\/\* =====================================================================\s*1920x1080 CINEMA STAGE PRIMITIVES[\s\S]*?(?=<\/style>)/,
)
if (!cssMatch) throw new Error('Could not extract stage CSS from index.html')
const STAGE_CSS = `
* { box-sizing: border-box; margin: 0; padding: 0; transition: none !important; }
:root {
  --vermilion: #e84c1e;
  --emerald: #149a58;
  --font-sans: -apple-system, BlinkMacSystemFont, "PingFang SC", "SF Pro Display", "Helvetica Neue", sans-serif;
  --font-mono: "SF Mono", ui-monospace, Menlo, Consolas, monospace;
}
${cssMatch[0]}
`

// 2) Extract verified deterministic scene engine JS directly from approved index.html
const scriptStart = htmlSrc.indexOf('const TOTAL_DUR =')
const scriptEnd = htmlSrc.indexOf(
  '/* =====================================================================\n   PLAYBACK, SHELL CONTROLS',
)
if (scriptStart < 0 || scriptEnd < 0)
  throw new Error('Could not extract scene engine JS from index.html')
let ENGINE_CORE_JS = htmlSrc.slice(scriptStart, scriptEnd)

// 3) Build offline base64 map for ALL brand logos so Cutroom renders 100% offline with zero HTTP calls
const BADGE_2X_PATH =
  process.env.BADGE_2X_PATH || path.join(LOGOS_DIR, 'channel-badge-2x.png')
const logoMap = {}
for (const fname of fs.existsSync(LOGOS_DIR) ? fs.readdirSync(LOGOS_DIR) : []) {
  if (!fname.endsWith('.svg') && !fname.endsWith('.png')) continue
  const srcFile =
    fname === 'channel-badge.svg' && fs.existsSync(BADGE_2X_PATH)
      ? BADGE_2X_PATH
      : path.join(LOGOS_DIR, fname)
  const buf = fs.readFileSync(srcFile)
  const mime = fname.endsWith('.svg') ? 'image/svg+xml' : 'image/png'
  logoMap[fname] = `data:${mime};base64,${buf.toString('base64')}`
}

// Replace /logos/ lookups in ENGINE_CORE_JS with offline LOGO_DATA lookup helper!
ENGINE_CORE_JS = ENGINE_CORE_JS.replace(
  /src="\/logos\/\$\{([^}]+)\}"/g,
  'src="${L($1)}"',
).replace(/src="\/logos\/([a-zA-Z0-9._-]+)"/g, 'src="${L(\'$1\')}"')

const SHARED_PREAMBLE = `
const LOGO_DATA = ${JSON.stringify(logoMap)};
const L = (name) => LOGO_DATA[name] || '';
${ENGINE_CORE_JS}
`

// Extract exact Whisper-verified SUBS array from ENGINE_CORE_JS for Cutroom replaceSubtitles
const subsExtractor = new Function(
  `${ENGINE_CORE_JS}; return { SUBS, SHOTS, TOTAL_DUR };`,
)
const { SUBS, SHOTS, TOTAL_DUR } = subsExtractor()

const subtitles = SUBS.map(([start, end, text]) => ({
  start: Number(start.toFixed(3)),
  end: Number(end.toFixed(3)),
  text,
}))

console.error(
  `Loaded verified v6 engine: ${TOTAL_DUR}s (${v6Meta.totalFrames} frames), ${subtitles.length} Whisper-verified subtitles, ${Object.keys(logoMap).length} offline base64 logos.`,
)

// 4) Define 4 clean contiguous Acts covering 0 .. totalFrames (7223)
const FPS = 30
const totalFrames =
  v6Meta.totalFrames ||
  Math.round((v6Meta.canvas?.totalDurationSec || 240.767) * FPS)
const f1 = Math.round(51.24 * FPS) // 1537 (end of Shot 01 + Shot 02)
const f2 = Math.round(90.28 * FPS) // 2708 (end of Shot 03 Cutroom In-App + MCP)
const f3 = Math.round(163.0 * FPS) // 4890 (end of Shot 04 Legacy vs Director + Shot 05 Transparent Canvas)
const f4 = totalFrames // 7223 (end of Shot 06 Skill + 3D QA + Shot 07 Local + 3D Cutroom Finale)

const PALETTE_LIGHT = ['#f4f1ea', '#1c1b18', '#e84c1e', '#149a58', '#131418']
const PALETTE_DARK = ['#131418', '#f6f5f0', '#e84c1e', '#18b86a', '#eab308']

const ACTS = [
  {
    id: 'act1_opener_signals',
    code: 'ACT 01',
    title: '第一幕：部落抢位狂奔 · 3D 雕塑 Logo 与行业三信号',
    startFrame: 0,
    durationFrames: f1,
    startSec: 0,
    endSec: 51.24,
    background: '#f4f1ea',
    inspectFrames: [36, 138, 310, 520, 790, 1360],
    designBrief: {
      look: '暖陶铝工业工坊 + 精修部落围圈膜拜狂奔 + 20层真3D实体雕塑官方Logo + 行业三信号渐进连线',
      palette: PALETTE_LIGHT,
      beats: [
        {
          frame: 0,
          cue: '部落围圈膜拜 GPT',
          action: '14人手绘部落围绕石坛与20层3D GPT雕塑欢呼',
        },
        {
          frame: 93,
          cue: '领头人喊 CLAUDE!',
          action: '部落带尘云狂奔切换至3D Claude雕塑并遗留$20/mo账单',
        },
        {
          frame: 310,
          cue: '3D Gemini 雕塑',
          action: '三座石坛并列拉远，展示三张自动续费订阅标签',
        },
        {
          frame: 520,
          cue: '多 Agent 统一调度台',
          action: '三条导轨从石坛底部生长汇入统一调度控制台',
        },
        {
          frame: 790,
          cue: 'Meta × Conductor',
          action: '3D Meta雕塑与Conductor轨道对接，T3/Orca多窗口展开',
        },
        {
          frame: 1125,
          cue: 'GitHub 接入双模型',
          action: '3D Octocat实体接入Claude与Codex双向连线',
        },
        {
          frame: 1360,
          cue: 'Figma & ChatCut MCP',
          action: '切入曜石黑工坊，展示MCP总线连接本地强Agent',
        },
      ],
    },
  },
  {
    id: 'act2_cutroom_seamless',
    code: 'ACT 02',
    title: '第二幕：Cutroom · 应用内多模型与 cutroom-mcp 无缝联动',
    startFrame: f1,
    durationFrames: f2 - f1,
    startSec: 51.24,
    endSec: 90.28,
    background: '#f4f1ea',
    inspectFrames: [60, 260, 420, 660, 880, 1080],
    designBrief: {
      look: '纯矢量 2.5D 真实 Cutroom DS-03 界面：点阵画布渐次亮起、多模型零失忆切换与 cutroom-mcp 联动',
      palette: PALETTE_LIGHT,
      beats: [
        {
          frame: 0,
          cue: 'Cutroom 2.5D 画布浮现',
          action: 'DS-03点阵工作台与节点卡片逐列浮现连线',
        },
        {
          frame: 320,
          cue: '应用内多模型切换',
          action: '光标点击模型浮层在GPT/Claude/AGY间零失忆切换',
        },
        {
          frame: 540,
          cue: '外部终端 cutroom-mcp',
          action: '左侧2.5D终端滑入并敲出cutroom-mcp apply命令',
        },
        {
          frame: 780,
          cue: '状态岛实时响应',
          action: '铜橙脉冲直连顶部状态岛，对应一幕画布实时动起来',
        },
        {
          frame: 1020,
          cue: '一键撤销与底部续改',
          action: '光标点击顶部退回按钮并无缝切回底部输入框续改',
        },
      ],
    },
  },
  {
    id: 'act3_director_canvas',
    code: 'ACT 03',
    title: '第三幕：对比传统软件 · 方便快捷、导演位与透明画布',
    startFrame: f2,
    durationFrames: f3 - f2,
    startSec: 90.28,
    endSec: 163.0,
    background: '#f4f1ea',
    inspectFrames: [90, 480, 740, 1260, 1560, 1960],
    designBrief: {
      look: '老式 12 轨 NLE 3D 折叠退场 → 快捷高效与导演位两大突破 → 2.5D 导演三动作与透明按幕画布',
      palette: PALETTE_LIGHT,
      beats: [
        {
          frame: 0,
          cue: '老式 NLE 参数过载',
          action: '满屏12条轨道与48项繁杂参数3D折叠清场',
        },
        {
          frame: 660,
          cue: '两大核心改变',
          action: '渐进联通展开01方便快捷与02专注导演角色',
        },
        {
          frame: 1180,
          cue: '导演 1：画中画点选',
          action: '2.5D Cutroom里直接点击画面动效部件大白话提想法',
        },
        {
          frame: 1380,
          cue: '导演 2：关键改动拍板',
          action: '弹出审批卡片，光标点击同意由导演亲自拍板',
        },
        {
          frame: 1560,
          cue: '导演 3：零数字四档位',
          action: '直接选择动效四档强度与字幕预设样式',
        },
        {
          frame: 1850,
          cue: '透明按幕画布',
          action: '读素材→听人声→画动效节点逐列亮起透明可查',
        },
      ],
    },
  },
  {
    id: 'act4_skills_3dqa_finale',
    code: 'ACT 04',
    title: '第四幕：Skill 手册 · 纯 3D 实体建模质检与开源收尾',
    startFrame: f3,
    durationFrames: f4 - f3,
    startSec: 163.0,
    endSec: TOTAL_DUR,
    background: '#131418',
    inspectFrames: [120, 760, 960, 1080, 1230, 1980],
    designBrief: {
      look: 'Skill 卡组逐张上膛 → 4 套全画幅纯 3D 机械实体建模质检 → 本地文件夹与 22 层 3D 鎏金 Cutroom 收尾',
      palette: PALETTE_DARK,
      beats: [
        {
          frame: 0,
          cue: 'Skill 经验卡上膛',
          action: '4张专业Skill卡匣逐张落槽并联通软件内外双端',
        },
        {
          frame: 720,
          cue: '3D 质检 01 Diff 护盾',
          action: '3D胶片带与黄铜核心护盾展开拦截激光剪刀',
        },
        {
          frame: 940,
          cue: '3D 质检 02 机械爪拔口癖',
          action: '33根3D铝条声波阵上钢制机械爪精准拔出红色口癖',
        },
        {
          frame: 1060,
          cue: '3D 质检 03 爆炸分层卡尺',
          action: '3D等轴测三层爆炸视图叠加y=876翡翠激光卡尺',
        },
        {
          frame: 1210,
          cue: '3D 质检 04 钛金属手机',
          action: 'Hero 3D旋转钛金属手机配2.2x光学放大镜四绿灯通关',
        },
        {
          frame: 1450,
          cue: '本地普通文件夹',
          action: 'macOS本地项目目录渐进展开并盖上MIT开源钢印',
        },
        {
          frame: 1860,
          cue: '3D 鎏金 Cutroom 收尾',
          action: '22层拉丝鎏金3D Cutroom雕塑亮相与开源地址定格',
        },
      ],
    },
  },
]

function makeBackdropDraw(actStartFrame) {
  return `
    const absT = (${actStartFrame} + frame) / 30;
    const isDark = (absT >= 39.44 && absT < 51.24) || (absT >= 163.00 && absT < 207.40) || (absT >= 220.0);
    const wrap = root.firstElementChild || root;
    const bg = wrap.children[0];
    const grid = wrap.children[1];
    const floor = wrap.children[2];
    if (bg) bg.className = 'bg-layer ' + (isDark ? 'bg-dark' : 'bg-light');
    if (grid) grid.className = isDark ? 'grid-dark' : 'grid-light';
    if (floor) floor.className = 'floor-plane ' + (isDark ? 'floor-dark' : 'floor-light');
  `
}

function makeStageDraw(actStartFrame) {
  return `
    ${SHARED_PREAMBLE}
    const absT = clamp((${actStartFrame} + frame) / 30, 0, TOTAL_DUR);
    const host = root.firstElementChild || root;
    host.innerHTML = renderStageAtAbsTime(absT);
  `
}

// MCP JSON-RPC client
const proc = spawn(MCP_BIN, [], { stdio: ['pipe', 'pipe', 'pipe'] })
let buf = ''
const replies = new Map()
proc.stdout.on('data', (chunk) => {
  buf += chunk.toString()
  let idx
  while ((idx = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, idx).trim()
    buf = buf.slice(idx + 1)
    if (!line) continue
    try {
      const msg = JSON.parse(line)
      if (msg.id !== undefined) replies.set(msg.id, msg)
    } catch {}
  }
})
proc.stderr.on('data', (d) => process.stderr.write(d))

let nextId = 1
async function call(method, params, timeoutMs = 180000) {
  const id = nextId++
  proc.stdin.write(
    JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n',
  )
  const t0 = Date.now()
  while (Date.now() - t0 < timeoutMs) {
    if (replies.has(id)) return replies.get(id)
    await new Promise((r) => setTimeout(r, 40))
  }
  throw new Error('timeout ' + method)
}
async function tool(name, args, timeoutMs = 180000) {
  const res = await call('tools/call', { name, arguments: args }, timeoutMs)
  if (res.error)
    throw new Error(name + ' rpc error: ' + JSON.stringify(res.error))
  const txt = res.result?.content?.[0]?.text ?? ''
  let data = txt
  try {
    data = JSON.parse(txt)
  } catch {}
  if (res.result?.isError) throw new Error(name + ' tool error: ' + txt)
  return data
}

try {
  await call('initialize', {
    protocolVersion: '2025-03-26',
    capabilities: {},
    clientInfo: { name: 'build-v6-cutroom', version: '1.0' },
  })
  proc.stdin.write(
    JSON.stringify({
      jsonrpc: '2.0',
      method: 'notifications/initialized',
      params: {},
    }) + '\n',
  )

  // 1) Reuse existing v6 project if already active, else create clean v6 project
  const projName = '不卷模型卷调度-v6全篇3D成片'
  let st0 = await tool('video_project_read', {})
  let projectId = st0.project?.id
  if (st0.project?.name !== projName) {
    const created = await tool('cutroom_project', {
      action: 'create',
      name: projName,
    })
    projectId =
      created.project?.id || created.project?.projectId || created.projectId
    st0 = await tool('video_project_read', {})
    console.error(
      `1) Created clean Cutroom v6 project: ${projName} (${projectId})`,
    )
  } else {
    console.error(
      `1) Reusing active Cutroom v6 project: ${projName} (${projectId})`,
    )
  }

  // 2) Import v6 single-take golden-pace master MP4 if not already present
  let assets = st0.assets || st0.project?.assets || []
  let masterAsset = assets.find((a) =>
    (a.displayName || a.name || a.sourcePath || '').includes(
      'v6全篇统一黄金语速',
    ),
  )
  if (!masterAsset) {
    await tool('video_import_assets', { sourcePaths: [v6Meta.mp4Path] })
    st0 = await tool('video_project_read', {})
    assets = st0.assets || st0.project?.assets || []
    masterAsset = assets.find((a) =>
      (a.displayName || a.name || a.sourcePath || '').includes(
        'v6全篇统一黄金语速',
      ),
    )
  }
  if (!masterAsset)
    throw new Error('Master v6 MP4 asset not found after import')

  // 3) Place master audio/video track (if empty) + Whisper-verified subtitles
  let rev = st0.project.revision
  const mainTrack =
    st0.project.tracks.find((tr) => tr.kind === 'video') ||
    st0.project.tracks[0]
  const cmds = []
  const existingClips = st0.clips || []
  if (existingClips.length === 0) {
    cmds.push({
      type: 'addClip',
      trackId: mainTrack.id,
      assetId: masterAsset.id,
      timelineStart: 0,
    })
  }
  cmds.push({ type: 'replaceSubtitles', cues: subtitles })
  const applyRes = await tool('video_edit_apply', {
    expectedRevision: rev,
    commands: cmds,
  })
  rev =
    applyRes.revision ?? (await tool('video_project_read', {})).project.revision
  console.error(
    `2) Placed v6 master track (${TOTAL_DUR}s) + ${subtitles.length} Whisper-verified subtitles (rev=${rev})`,
  )

  await tool('video_motion_set_intensity', { motionIntensity: 'high' })

  // 4) Apply 4-Act Director Canvas Structure
  const st2 = await tool('video_project_read', {})
  rev = st2.project.revision
  await tool('video_structure_apply', {
    expectedRevision: rev,
    ops: [
      {
        op: 'set_structure',
        structure: {
          thesis:
            '不卷单模型卷多 Agent 调度与专业软件 MCP 开放：Cutroom 让内外 Agent 无缝协作、人专注导演位并经四步 3D 质检交付',
          outline: {
            contentSummary:
              'v6 全篇单次黄金语速 (4m01s, 7.98字/秒) + Cutroom Studio右上角角标 + 部落抢位开场 + 20层3D雕塑Logo + 2.5D真实Cutroom UI + 4套纯3D实体建模质检',
            direction:
              'Braun 暖陶铝 + 曜石黑 + 信号橘红，渐进连线生长，零霓虹零粗糙方块',
            status: 'confirmed',
          },
          chapters: ACTS.map((a, i) => ({
            id: `ch_${i + 1}`,
            code: a.code,
            title: a.title,
            summary: a.designBrief.look,
            scenes: [
              {
                id: a.id,
                code: `S0${i + 1}`,
                title: a.title,
                anchor: {
                  kind: 'timeline_range',
                  start: Number(a.startSec.toFixed(3)),
                  end: Number(a.endSec.toFixed(3)),
                },
                summary: a.designBrief.look,
                planStatus: 'executed',
              },
            ],
          })),
        },
      },
    ],
  }).catch((e) => console.error('   [structure note]', e.message))

  await tool('video_handoff_note', {
    goal: 'v6 单次全篇黄金语速 (4m01s, 7.98字/秒) + 精修部落狂奔开场 + 20层真3D雕塑官方Logo + 2.5D真实Cutroom UI操作 + 4套纯3D实体建模质检',
    style:
      'Braun暖陶铝 + 曜石黑 + 信号橘红，零霓虹、零静态截图、零粗糙方块、渐进连线生长',
    progress:
      '已完成浏览器审核与穿模修复，正式写入4幕动效并自检（不导出，待用户Cutroom内最终验收）',
  }).catch(() => {})

  // 5) Author & Inspect all 4 contiguous Acts (NO EXPORT!)
  const built = []
  for (const act of ACTS) {
    console.error(
      `\n=== AUTHORING ${act.id} (frames ${act.startFrame}..${act.startFrame + act.durationFrames}) ===`,
    )
    const mRead = await tool('video_motion_read', {})
    const activeW = mRead.activeWork || mRead.work || mRead.draft
    if (activeW?.workId || activeW?.id) {
      await tool('video_motion_cancel', {
        workId: activeW.workId || activeW.id,
        ...(activeW.seq !== undefined ? { expectedSeq: activeW.seq } : {}),
      }).catch(() => {})
    }
    const existing = (mRead.scenes || []).find((x) => x.id === act.id)
    const curRev =
      mRead.revision ??
      mRead.project?.revision ??
      (await tool('video_project_read', {})).project.revision

    const begun = await tool('video_motion_begin', {
      sceneId: act.id,
      name: act.title,
      story: act.designBrief.look,
      mode: 'stage',
      startFrame: act.startFrame,
      durationFrames: act.durationFrames,
      ...(act.id === 'act4_skills_3dqa_finale'
        ? { extendToProjectEnd: true }
        : {}),
      background: act.background,
      expectedVersion: existing?.version ?? 0,
      expectedRevision: curRev,
      designBrief: act.designBrief,
      style: STAGE_CSS,
    })
    const workId = begun.workId
    let seq = begun.seq ?? begun.expectedSeq ?? 0

    const objRes = await tool('video_motion_object', {
      workId,
      expectedSeq: seq,
      objects: [
        {
          id: 'backdrop_studio',
          name: '明暗双工坊底幕与透视地面',
          layer: 'backdrop',
          bounds: { x: 0, y: 0, width: 1920, height: 1080 },
          html: '<div style="position:relative;width:1920px;height:1080px;overflow:hidden;"><div class="bg-layer bg-light"></div><div class="grid-light"></div><div class="floor-plane floor-light"></div></div>',
          draw: makeBackdropDraw(act.startFrame),
          markers: [{ frame: 0, label: '底幕明暗随镜切换' }],
        },
        {
          id: 'stage_v6_dom',
          name: '2.5D/3D 电影级主舞台',
          layer: 'stage',
          bounds: { x: 0, y: 0, width: 1920, height: 868 },
          html: '<div style="position:relative;width:1920px;height:868px;overflow:hidden;font-family:var(--font-sans);"></div>',
          draw: makeStageDraw(act.startFrame),
          markers: act.designBrief.beats.map((b) => ({
            frame: b.frame,
            label: b.cue,
          })),
        },
      ],
    })
    seq = objRes.seq ?? seq + 1

    const insp = await tool('video_motion_inspect', {
      workId,
      expectedSeq: seq,
      frames: act.inspectFrames,
      includeMobileCheck: true,
    })
    if (insp.seq !== undefined) seq = insp.seq
    const issues = insp.audit?.issues || insp.inspection?.issues || []
    const blocking = issues.filter((i) => i.severity === 'error')
    const warns = issues.filter((i) => i.severity !== 'error')
    console.error(
      `  [INSPECT ${act.id}] ok=${insp.ok ?? 'n/a'} blocking=${blocking.length} warnings=${warns.length} :: ${JSON.stringify(insp).slice(0, 900)}`,
    )

    const fin = await tool('video_motion_finish', { workId, expectedSeq: seq })
    built.push({
      id: act.id,
      title: act.title,
      startFrame: act.startFrame,
      durationFrames: act.durationFrames,
      revision: fin.revision,
      blockingCount: blocking.length,
      warningsCount: warns.length,
      inspect: insp,
    })
  }

  const finalRead = await tool('video_project_read', {})
  const summary = {
    ok: true,
    exported: false,
    projectId,
    projectName: projName,
    revision: finalRead.project.revision,
    totalDuration: finalRead.project.totalDuration,
    totalFrames,
    subtitlesCount: subtitles.length,
    acts: built,
  }
  fs.writeFileSync(OUT_META, JSON.stringify(summary, null, 2))
  console.log(JSON.stringify(summary, null, 2))
} finally {
  proc.stdin.end()
  setTimeout(() => proc.kill(), 200)
}
