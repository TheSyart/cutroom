# Series X · Code-Video Motion Styles (31 Styles)

> Cutroom Sandbox Note: Adapt every recipe below to Cutroom's deterministic runtime (seeded `mulberry32`, offline `data:` CSP, zero system emojis, subtitle safe band `y <= 868px` on 16:9, and `cm.webgl` for Three.js PBR). Source attribution & free-sharing terms: `references/catalog/attribution.md`.

## Index

- `#X1` 手绘
- `#X2` 品牌动态图形
- `#X3` 沙画
- `#X4` 歌词 MV
- `#X5` 卡点素材剪辑
- `#X6` 界面形变
- `#X7` 英雄漫画
- `#X8` 手账剪贴本
- `#X9` 撕纸拼贴
- `#X10` 粒子
- `#X11` 翻牌显示板
- `#X12` 霓虹灯牌
- `#X13` 16-bit 街机
- `#X14` CRT 终端
- `#X15` 热敏小票
- `#X16` 地铁线路图
- `#X17` 蓝图
- `#X18` 漫画书
- `#X19` 纪录片
- `#X20` 博物馆展览
- `#X21` 突发新闻
- `#X22` 侦探线索板
- `#X23` 绘本
- `#X24` RPG 任务
- `#X25` 天气预报
- `#X26` 电视购物
- `#X27` 体育直播
- `#X28` 组装说明书
- `#X29` 白板讲课
- `#X30` 电影预告片
- `#X31` 数学证明讲课

### X1 · 手绘

#### X1 手绘（Hand-drawn）

- 分类：X code-video · code-video
- 适合：讲解、记录

#### 风格提示词

#### Style: hand-drawn + 8-bit minis (default)

Warm empty paper, a thin ink horizon, and an 8-bit mascot that acts out the story, cut against dark title cards and arcade screens.

Reference frames from the original: `<skill>/docs/styles/handdrawn.jpg`.

#### Signature

| #   | Item                                                                                                                                                                                |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Plain warm off-white paper with no grid; one thin ink horizon with grass tufts; outline clouds                                                                                      |
| 2   | The logo mascot as an 8-bit sprite that acts out the beats: pushes, smashes, stands on top of the winning bar                                                                       |
| 3   | A dark title card: small serif "Introducing", the name typing in a large serif, the accent part (version, product word) in the brand colour with a hand underline, a script subline |
| 4   | Level structure: a small mono `WORLD 1-1` tag in the top-left of each beat and one pixel-font "WORLD 2" interstitial card                                                           |
| 5   | Numbers as serif count-ups with a bold label and a script note; hatched-vs-solid bars; a pixel HI-SCORE board on a dark screen; a price tag struck through                          |
| 6   | One full-bleed brand-colour scene entered with a torn-paper transition                                                                                                              |
| 7   | Ending: the logo mark and the serif name with its underline, a short "available now" line, a spaced list of where to get it, the mascot on the horizon                              |

#### Look

- **Palette**: paper `#f4f2ee`, ink `#2b2a28`, dark `#1c1b1a`, plus the brand accent (Claude orange `#D97757` in the original). Nothing else is coloured.
- **Fonts**: Source Serif 4 (titles, numbers), Caveat (notes, sublines), Press Start 2P (HI-SCORE, WORLD cards), IBM Plex Mono (tags, small values), Geist (bold labels). For Korean use Nanum Myeongjo, Gaegu, Galmuri11, NanumGothicCoding, and Pretendard in the same roles (unicode-range pairs, see kit-api.md).
- **Lines**: thin (2–2.5 px) and calm, with a gentle wobble; this is pen on paper, not a marker.
- **Density**: one idea per beat, lots of empty paper.

### X2 · 品牌动态图形

#### X2 品牌动态图形（Brand motion graphics）

- 分类：X code-video · code-video
- 适合：频道片头

#### 风格提示词

#### Style: brand motion graphics

A clean explainer that looks like an official brand asset: one dark field, thin white hand-drawn line art, bold type with a single accent, scribbled emphasis, and a persuasion arc from pain to call to action. Silent.

Reference frames from the original: `<skill>/docs/styles/motion.jpg`.

#### Signature

| #   | Item                                                                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | One dark field for the whole video (no light scenes), one accent colour, pain words in red                                                                              |
| 2   | Thin white hand-drawn line illustrations of everyday objects that draw themselves on (faucet, manual, clock, eye, wallet, camera, mic)                                  |
| 3   | Bold geometric sans headlines that pop in word by word, the key word in the accent                                                                                      |
| 4   | Hand-drawn emphasis on type: a scribbled oval around a key word, a swoosh under a phrase                                                                                |
| 5   | A thin "frustration" gauge that climbs across the pain beats                                                                                                            |
| 6   | Proof drawn as line art: a bar chart with hatched pain bars and one tiny accent bar; a big accent number; a cloud of outline pill tags with one filled                  |
| 7   | The product shown working: a line-art phone with camera corners, the question in an outline bubble with a mic and a live waveform, the answer in a filled accent bubble |
| 8   | Ending: the wordmark with an accent full stop and swoosh, a glowing pill CTA that the cursor clicks, the free-to-try line and URL                                       |

#### Look

- **Palette**: background `#0c0b1d`, ink `#f2f1f7`, dim `#8f8da8`, pain `#ff5d5d`, camera cyan `#38d6e6`, and the brand's accent (read it from the site CSS or logo pixels; the original used its purple `#7c5cff`). If the brand is light-themed, still keep the dark field and carry the brand in the accent and logo.
- **Fonts**: Poppins SemiBold/Bold (or the brand's geometric sans), IBM Plex Mono for tiny labels. Korean: Pretendard in the same roles.
- **Lines**: white, 2.5–3 px, a slight wobble: a steady hand, not a sketch.

### X3 · 沙画

#### X3 沙画（Sand art）

- 分类：X code-video · code-video
- 适合：回忆、情绪，感受讲解很合适

#### 风格提示词

#### Style: sand art chronicle

Scenes poured in dark sand on a glowing light table, lit by sunbursts and night skies, that break into grains and blow away between eras. Music and sound effects. Suits stories told through time.

Reference frames from the original: `<skill>/docs/styles/sand.jpg`.

#### Signature

| #   | Item                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A parchment light table with visible grain everywhere, dark brown sand with grainy soft edges                                               |
| 2   | Silhouettes, not outlines: buildings, vehicles, people, landscapes as solid shapes, often moving (a train crossing, a plane flying)         |
| 3   | The year in an old-style serif in a top corner with a short italic caption under it; no heavy sans captions                                 |
| 4   | Scene changes where the picture breaks into grains and blows away, or is swept off by hand, then the next is poured in                      |
| 5   | Lighting that changes with the story: a sunburst with rays, a glowing sun, a night sky with a moon and stars cut out of the sand, fireworks |
| 6   | Grain as material: smoke, crowds, water, and dust drawn as scattered specks, not flat fills                                                 |
| 7   | Title and ending built from a ring of stars or an emblem around one big serif number or name, with the dates in serif                       |

#### Look

- **Palette**: table `#f3dcae` → `#9b7648`, sand `#2e2014`. Sand is one colour; the brand shows only in the final logo card and, at most, one accent.
- **Fonts**: Cormorant (medium) for years and titles, Cormorant Italic for captions. Korean: Nanum Myeongjo for both. Captions stay small (22–30 px) and elegant; the picture carries the scene.

#### Rules

- Keep captions and years on a clear patch of the table; grain behind text makes it hard to read.

### X4 · 歌词 MV

#### X4 歌词 MV（Lyric music video）

- 分类：X code-video · code-video
- 适合：金句、配乐段

#### 风格提示词

#### Style: lyric music video

An educational music video that reads like a technical explainer set to a song: a dark grid, a section label in the corner, one diagram per lyric line, and the sung line at the bottom. The engine makes the instrumental; the lyrics are on screen, not sung.

Reference frames from the original: `<skill>/docs/styles/lyric.jpg`.

#### Signature

| #   | Item                                                                                                                                                                                   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A dark navy field with a faint grid and vignette in every scene                                                                                                                        |
| 2   | The song section in a small mono label top-left (`VERSE 1 · how Jev differs from a chat model`), the title top-right, a thin progress line along the top                               |
| 3   | The sung line at the bottom under a hairline: sung words bright, the rest dim                                                                                                          |
| 4   | One diagram per line, centred: node boxes joined by connectors with a travelling pulse, JSON/code cards, probability bars, a stopwatch or a big glowing value, a crossing-curves chart |
| 5   | The chorus repeats the same diagram with a new accent each time it returns (cyan, pink, yellow, green)                                                                                 |
| 6   | Intro and outro: the name in a glowing ring, the subtitle in the accent, "an educational music video", the about line, the song title between ♪ marks                                  |

#### Look

- **Palette**: bg `#0b0f1e`, ink `#e9edf6`, dim `#5e6886`, cards `#121832`, accents cyan `#35d0e6`, pink `#ff5cc8`, yellow `#ffc53a`, green `#4ade80`. If the brand has a strong colour, make it the first accent.
- **Fonts**: IBM Plex Sans (semibold/bold) and IBM Plex Mono. Korean: Pretendard and NanumGothicCoding.
- **Diagrams**: flat, precise, thin 2 px borders, 10 px radius; no hand-drawn wobble, no illustrations of scenery. Each diagram builds on the line's first beat and holds while the line is sung.

#### Rules

- Every lyric line is one researched fact with its own diagram.
- The lyrics are on screen, not sung: do not claim the video has vocals.

### X5 · 卡点素材剪辑

#### X5 卡点素材剪辑（Beat-synced footage）

- 分类：X code-video · code-video
- 适合：快剪

#### 风格提示词

#### Style: beat-synced footage

A high-end, minimal promo cut to a song: a hook that lands word by word on a light stage, the product UI, then real clips on a dark stage as a scanned wall, a 3D carousel, and a phone next to a campaign panel, with stats on push cuts and every cut on a beat.

Reference frames from the original: `<skill>/docs/styles/beat.jpg`.

#### Inputs to ask for

- 8 to 20 clips the user owns (vertical works best), plus 3 to 5 product or UI moments to show
- a song the user may use commercially (their own, or a library track whose licence allows it); if there is none, synthesize one with `audio.py`
- the product name, the one-line promise, one accent colour, and the numbers to show (from the research or the user, never invented)

#### Signature

| #   | Item                                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------- |
| 1   | The hook lands word by word on the beats on a warm light stage, with one word hidden as an accent block                    |
| 2   | The product UI: the masked block grows into a clean window where a cursor types an input and clicks the button             |
| 3   | The drop into a near-black stage with a warm floor glow                                                                    |
| 4   | A wall of real vertical clips scanned by a light bar, all but three winners dimmed, winners framed with a score tag        |
| 5   | The key output as big type or ranked rows with scores                                                                      |
| 6   | A 3D carousel of clips with floor reflections that whips onto one hero clip                                                |
| 7   | The hero clip in a phone next to a settings panel: toggles switch on, the button turns green, the panel flips into results |
| 8   | Big stats on push cuts with motion blur, a three-word ticker with the last word in the accent, then the logo               |

#### Look

- **Palette**: light stage `#f7f3ef` with peach glows `#ffd9c4`, dark stage `#0b0b0c` with an orange floor glow, ink `#151515` / `#f4f4f4`, one accent (the brand's; the original used orange `#ff5a1f`), success green `#22c55e` for the button only.
- **Type**: one clean sans with tight tracking (Geist or Inter), a mono for tiny labels. Korean: Pretendard. No full stops in on-screen text.

#### Rules

- Every cut lands on a downbeat, every UI hit on a beat.

### X6 · 界面形变

#### X6 界面形变（UI morph）

- 分类：X code-video · code-video
- 适合：演示工具

#### 风格提示词

#### Style: UI morph

One interface element that never cuts: a button becomes a loader, a player, a slider, tabs, a chart, a command palette, a toast, and finally the button again, so the video loops. A cursor clicks and drags to cause every change, on the beat. Reference frames are in `docs/styles/uimorph.jpg`.

#### Signature

| #   | Item                                                                                                                                                                  |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A single shape, never cut: every state is the same element changing size, corner radius, and fill                                                                     |
| 2   | Content swaps inside it with a short blur, entering and leaving on its own timing                                                                                     |
| 3   | A cursor causes every change with real clicks and drags; dragged values follow it and spring back on release                                                          |
| 4   | Spring motion with at most a tiny overshoot; tab indicators and knobs stretch because their edges ride different springs                                              |
| 5   | Real UI states the subject would have (its buttons, player, sliders, tabs, chart, command palette, toast), in black and white on a light warm grey, one clean UI font |
| 6   | Something happens on every beat; the camera zooms so each state fills the frame                                                                                       |
| 7   | The last frame is the first frame, cursor included, so it loops                                                                                                       |

#### Look

- **Palette**: canvas `#ecebe7`, ink `#0b0b0b`, cards `#ffffff`, secondary text `#8d8c88`. Colour appears only in content such as album art or the subject's own accent; no gradients or glows on the UI itself.
- **Fonts**: Geist (Pretendard for Hangul), Geist Mono for times and shortcuts.
- **Motion**: springs everywhere; no bouncy easing, particles, or dead time.

### X7 · 英雄漫画

#### X7 英雄漫画（Hero comic）

- 分类：X code-video · code-video
- 适合：热血、转折

#### 风格提示词

#### Style: hero comic

A superhero comic book come to life: newsprint pages, thick ink panels, Ben-Day halftone, yellow narration boxes, speech balloons, burst lettering, and a red title slab over flipping pages.

#### Signature

| #   | Item                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------ |
| 1   | Pages of panels with thick ink borders and white gutters on newsprint; slanted panels for action beats |
| 2   | Ben-Day halftone for shading, skies, and backgrounds                                                   |
| 3   | Yellow narration boxes in uppercase comic lettering                                                    |
| 4   | Speech or thought balloons with tails                                                                  |
| 5   | Sound effects in burst shapes (POW!, ZAP!, BOOM!) on impact beats                                      |
| 6   | Focus lines behind the hero moment                                                                     |
| 7   | Opening: pages flip past under a red title slab; scene changes turn the page                           |

#### Look

- **Palette**: newsprint `#f4ecd6`, ink `#141414`, comic red `#e23b2e`, yellow `#ffd43b`, blue `#2a6fdb`, cyan `#59c3e8`; put the brand colour on the hero's costume or the title slab.
- **Fonts**: Bangers for Latin; pair it with Do Hyeon (or Black Han Sans) for Hangul through `unicode-range`.
- **Characters**: flat bold shapes with 7–9 px ink outlines and halftone shading. A logo mascot can be the hero; a pixel mini drawn large with an ink outline also works.

### X8 · 手账剪贴本

#### X8 手账剪贴本（Scrapbook）

- 分类：X code-video · code-video
- 适合：记录这三个月

#### 风格提示词

#### Style: scrapbook

A making-of journal on a kraft desk: lined notebook pages, polaroids held by washi tape, torn paper labels, die-cut stickers, rubber stamps, and marker doodles.

#### Signature

| #   | Item                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------- |
| 1   | A kraft paper desk and lined notebook pages at slight angles                                               |
| 2   | Polaroids of real images (screenshots, logos, product shots) held by washi tape, with handwritten captions |
| 3   | Handwritten notes and dates in marker or pen                                                               |
| 4   | Torn paper labels for key words                                                                            |
| 5   | Die-cut stickers and a rubber stamp for milestones                                                         |
| 6   | Marker doodles that point and circle: arrows, stars, underlines                                            |
| 7   | Scene changes as a new page sliding over the desk                                                          |

#### Look

- **Palette**: kraft `#cdb38d`, notebook `#fbf8f0`, ink `#2b2622`, red pen `#d94f3d`, blue pen `#3b6fb6`, tape beige and mint. The brand appears in the photos, stickers, and one accent.
- **Fonts**: Caveat / Gaegu for notes, Permanent Marker / Black Han Sans for headings and stamps, IBM Plex Mono for typed labels.
- **Layout**: things overlap and tilt (±2–8°), never on a grid; leave some desk showing.

### X9 · 撕纸拼贴

#### X9 撕纸拼贴（Torn-paper collage）

- 分类：X code-video · code-video
- 适合：回忆、拼凑

#### 风格提示词

#### Style: torn-paper collage

Pictures built from torn scraps of watercolour-tinted paper, laid one by one on a sheet of cold-press paper: skies and seas in long strips, rocks and crowds in small shards, a sun as a torn disc. Calm, handmade, and warm.

#### Signature

| #   | Item                                                                                                           |
| --- | -------------------------------------------------------------------------------------------------------------- |
| 1   | A cold-press paper sheet as the ground, never a flat fill                                                      |
| 2   | Every shape is torn paper: a jagged edge with a white fibre rim and a soft shadow; no clean vector shapes      |
| 3   | Colour as washed, muted tints with visible blotches, like watercolour on paper                                 |
| 4   | Pictures assemble scrap by scrap, back to front: strips for sky, water, and fields; shards for textured masses |
| 5   | The subject's logo or product rebuilt from torn scraps                                                         |
| 6   | Words set in serif ink, each on its own torn strip, landing one after another                                  |
| 7   | Scene changes as a fresh sheet with a torn edge sliding over, or scraps peeling off                            |

#### Look

- **Palette**: paper `#f1ece1`, ink `#3a3833`, and muted tints (sky `#b8c9da`, sea `#6f8dab`, sand `#e2cfa8`, sun `#efc25c`, stone `#8e8b85`, slate `#5f6570`, moss `#8b8d5c`, rust `#c7684e`). Bring the brand in as one or two washed tints and the rebuilt logo; keep everything a little desaturated.
- **Fonts**: Source Serif 4 / Nanum Myeongjo for words on strips, Caveat / Gaegu for a pencil note.
- **Composition**: one picture per scene, filling about two-thirds of the frame with a margin of bare paper around it. Pictures are simple and flat, like a children's book, with pieces that overlap and overshoot their outlines a little. Use scraps a hand could tear: strips 40–90 px tall, shards 60–140 px.

### X10 · 粒子

#### X10 粒子（Particles）

- 分类：X code-video · code-video
- 适合：氛围

#### 风格提示词

#### Style: particles

Thousands of glowing particles drift on a flow field, gather into words, logos, and numbers, then scatter and re-form. The purest "drawn in code" look.

#### Signature

| #   | Item                                                                                 |
| --- | ------------------------------------------------------------------------------------ |
| 1   | A near-black field with thousands of short glowing streaks drifting on a smooth flow |
| 2   | Words and numbers that form out of the drift and hold with a gentle shimmer          |
| 3   | The logo or a symbol formed from particles (sampled from the logo image or a path)   |
| 4   | Morphs from one shape straight into the next                                         |
| 5   | A burst that scatters everything before the next idea                                |
| 6   | Bloom on everything                                                                  |
| 7   | A crisp caption under each formed shape                                              |

#### Look

- **Palette**: background `#05060b`; particles in cyan, violet, white, and pink, with the brand colours among them.
- **Fonts**: Geist (heavy weights sample best) for particle text; Pretendard Black for Hangul.

#### Rules

- Keep particle text at 150–260 px so the particles read as letters.

### X11 · 翻牌显示板

#### X11 翻牌显示板（Split-flap board）

- 分类：X code-video · code-video
- 适合：机场那种翻牌，适合标题和数字

#### 风格提示词

#### Style: split-flap board

A railway departures board: tiles clatter through the alphabet onto each message, amber lamps blink, and a station clock ticks.

#### Signature

| #   | Item                                                                               |
| --- | ---------------------------------------------------------------------------------- |
| 1   | A dark board of individual flap tiles with a hinge line and a split between halves |
| 2   | Messages land by flipping through characters, column after column                  |
| 3   | A departures table: time, destination, gate or code, status                        |
| 4   | Status lamps in amber, green, red; one blinks (BOARDING, NEW, NOW)                 |
| 5   | A header with the board title and a clock                                          |
| 6   | The clatter: flap clicks placed on the flips                                       |

#### Look

- **Palette**: board `#0f0f10`, tiles `#232326`, characters `#f1ede2`, amber `#ffb000`, green `#39d353`, red `#ff5a4f`. The brand shows in one status colour and the final message.
- **Fonts**: Roboto Mono (bold) for Latin; Pretendard Bold for Hangul (Hangul tiles flip through a few letters, then land).
- **Messages**: uppercase, short (tiles are wide); one idea per board change.

### X12 · 霓虹灯牌

#### X12 霓虹灯牌（Neon sign）

- 分类：X code-video · code-video
- 适合：金句

#### 风格提示词

#### Style: neon sign

Glass tubes on a dark brick wall that buzz and flicker on, glow onto the wall, and reflect on a wet floor.

#### Signature

| #   | Item                                                                              |
| --- | --------------------------------------------------------------------------------- |
| 1   | A dark brick wall with a wet floor                                                |
| 2   | Words as neon tubes: coloured halo, glow, white-hot core                          |
| 3   | Tubes flicker and buzz on before they hold steady; unlit tubes show as dark glass |
| 4   | Icons, arrows, and frames bent from tube                                          |
| 5   | Light spilling onto the wall and a reflection in the floor                        |
| 6   | The buzz: a click on each flicker                                                 |

#### Look

- **Palette**: wall `#1b1417`; tubes pink `#ff4fa3`, cyan `#3ff0ff`, yellow `#ffe45c`, green `#6bff8a`, orange `#ff8a3d`, violet `#b56bff`. Make the brand colour the main tube.
- **Fonts**: Tilt Neon for Latin; Pretendard (light weights) for Hangul, drawn as strokes.
- **Composition**: one sign per scene, centred or offset like a shop sign; at most three tube colours at once.

### X13 · 16-bit 街机

#### X13 16-bit 街机（16-bit arcade）

- 分类：X code-video · code-video
- 适合：游戏感

#### 风格提示词

#### Style: 16-bit arcade

A 16-bit console game come to life: a starry violet night, pixel sprites, CRT scanlines, and game UI that turns the story into a run from INSERT COIN to GAME CLEAR.

#### Signature

| Item    | On screen                                                                                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stage   | A deep violet night sky (`#10081f` → `#1b0f3a` → `#5a2a6e`) with twinkling pixel stars and faint CRT scanlines over everything                                      |
| Type    | Press Start 2P for Latin and Galmuri11 Bold for Hangul, kept crisp at multiples of 8 px and 11 px; gold `#ffd23f` titles, white text, soft lilac `#d9ccff` sublines |
| Opening | INSERT COIN, then the lines drop in with a small screen shake                                                                                                       |
| Title   | The game title, a hero sprite, and a blinking PRESS START                                                                                                           |
| Steps   | A STAGE SELECT map where the hero hops from node to node, each node a step or feature, labels on a dark plate                                                       |
| Numbers | HIGH SCORE: the value counts up under its label                                                                                                                     |
| Ending  | GAME CLEAR with a dialog box carrying the call to action                                                                                                            |

### X14 · CRT 终端

#### X14 CRT 终端（CRT terminal）

- 分类：X code-video · code-video
- 适合：讲代码、讲 AI

#### 风格提示词

#### Style: CRT terminal

A green phosphor terminal on an old CRT: commands type themselves out, logs scroll, progress bars fill, and big block-letter banners glow for the name and the numbers.

#### Signature

| Item    | On screen                                                                                                                |
| ------- | ------------------------------------------------------------------------------------------------------------------------ |
| Screen  | Near-black green glass (`#031208`) with phosphor text `#46ff8a`, a soft glow, scanlines, and a slight curvature vignette |
| Type    | Nanum Gothic Coding (regular and bold) for every line, prompt `user@studio:~$`; amber `#ffc24a` for highlights           |
| Opening | A boot line, then the opening lines typed at the prompt with a blinking block cursor                                     |
| Title   | `./intro` runs and prints the name as a large block-letter banner                                                        |
| Steps   | A `make` style log where each step ends in an `[ OK ]` tag, with a progress bar filling underneath                       |
| Numbers | A `stats` command prints the value as a block-letter banner with its label                                               |
| Ending  | The call to action typed as a command, the URL, and `exit`                                                               |

### X15 · 热敏小票

#### X15 热敏小票（Thermal receipt）

- 分类：X code-video · code-video
- 适合：清单、"算一笔账"

#### 风格提示词

#### Style: thermal receipt

A thermal receipt printer on a teal desk: every scene prints a fresh slip that rises out of the printer, gets stamped, and is torn off. Works in 16:9 and 9:16.

#### Signature

| Item    | On screen                                                                                                                                                     |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Desk    | A teal tabletop (`#2e5b5f` / `#3c7277`) with a dark printer at the bottom edge                                                                                |
| Slip    | Off-white thermal paper `#f6f3ea` with dark ink `#2c3038`, a zigzag torn edge, dashed rules, and a barcode; the slip grows up out of the printer line by line |
| Type    | Nanum Gothic Coding for the receipt lines and Black Han Sans for large headings                                                                               |
| Opening | A NOTICE slip with the opening lines                                                                                                                          |
| Title   | A slip with the name printed large                                                                                                                            |
| Steps   | An ORDER slip with checkboxes ticked one by one                                                                                                               |
| Numbers | A TOTAL slip with the value as the total                                                                                                                      |
| Ending  | A thank-you slip with a red stamp `#d23a3a`, then the slip is torn off                                                                                        |

### X16 · 地铁线路图

#### X16 地铁线路图（Transit map）

- 分类：X code-video · code-video
- 适合：讲一路怎么走过来的，适合 04 段

#### 风格提示词

#### Style: transit map

A transit map and station signage: coloured lines are drawn across cream paper, stations light up one by one, a train runs the line, and the ending is the terminus sign.

#### Signature

| Item    | On screen                                                                                                                         |
| ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Ground  | Cream map paper `#f4f0e6`, ink `#1d1d22`, muted `#6f6a60` for small print                                                         |
| Lines   | Thick rounded route lines in the line colours (terracotta `#d9774f`, navy `#23408e`) with white-ringed station dots and 45° bends |
| Signage | Navy station signs `#1f2a44` with white Pretendard (Regular, Bold, Black) text                                                    |
| Opening | A station sign board carrying the opening lines                                                                                   |
| Title   | A logo, the name, and a line drawn across the frame                                                                               |
| Steps   | A line with numbered stations and a train moving from station to station                                                          |
| Numbers | The value in a badge in the line colour                                                                                           |
| Ending  | The terminus sign and a ticket with the call to action                                                                            |

### X17 · 蓝图

#### X17 蓝图（Blueprint）

- 分类：X code-video · code-video
- 适合：讲结构

#### 风格提示词

#### Style: blueprint

A cyanotype engineering drawing: white linework on blueprint blue, dimension lines, numbered balloons, and a title block, as if the product were being specified on a drafting table.

#### Signature

| Item        | On screen                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------- |
| Sheet       | Blueprint blue `#17508c` with a faint grid and a thin border; lines in near-white, construction lines faint    |
| Type        | IBM Plex Mono and Nanum Gothic Coding in capitals, like drafting lettering; yellow `#ffd166` for the highlight |
| Title block | A title block in the lower right with the drawing number, sheet name, and date                                 |
| Opening     | NOTE lines with dashed underlines                                                                              |
| Title       | The name with a dimension line carrying the tagline                                                            |
| Steps       | Process boxes joined by arrows, each tagged with a numbered balloon                                            |
| Numbers     | A huge value dimensioned by its label                                                                          |
| Ending      | A release sheet with a stamp                                                                                   |

### X18 · 漫画书

#### X18 漫画书（Comic book issue）

- 分类：X code-video · code-video
- 适合：分格讲故事

#### 风格提示词

#### Style: comic book issue (cover, page turns, splash pages)

A video that stages its content as a physical vintage comic book being read on camera: a portrait-oriented comic page/spread sits centered in the landscape frame against a near-black vignette background, and a virtual camera pans and pushes into individual panels the way a motion-comic or Ken Burns documentary reveals a print page. The book opens with a magazine-style cover, then turns through several two-page spreads of a 2x2 panel grid, and closes on a colophon-style back cover. Panels are built from flat pop-art color blocks (red, gold/orange, blue), Ben-Day halftone dot textures, and sunburst ray backgrounds, with comic sound-effect bursts and a speech-bubble mascot giving it an energetic, Silver-Age-superhero-comic / 1960s advertising-comic feel. The mood is upbeat, punchy, and declarative, reinforced by a continuously driving instrumental music bed with frequent hard transient hits.

#### Signature

| Item                | On screen                                                                                                                                                                                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Base/ground         | Near-black navy vignette (~~#000010–#101020) fills the canvas outside the page; the comic page/spread itself sits on a cream/off-white paper color (~~#f8f8f0, ~#f0e8d0)                                                                                                                   |
| Panel backgrounds   | Flat color blocks per panel: warm red (~~#e03028), golden-yellow/orange (~~#f8d038, ~~#f8b020), sky/cobalt blue (~~#38b8e0, ~#1848a0, ~~#3068c8), plus a dark maroon (~~#581010, ~#902018) on the "next issue" teaser page                                                                 |
| Texture             | Radiating sunburst/rays behind hero panels, overlaid with small Ben-Day halftone dots; blue "text placeholder" panels use short horizontal line-bars instead of real text to suggest dense copy                                                                                            |
| Shapes and outlines | Every panel, badge, speech bubble, and character has a thick, uniform black outline with rounded corners; comparison bars/columns are flat-filled rectangles with the same outline treatment                                                                                               |
| Palette accents     | Bright cyan starburst price badge, red jagged comic "impact" bursts behind headline numbers, yellow badge with a red circular "call-out" sticker                                                                                                                                           |
| Typography          | Bold, chunky, rounded display lettering (comic-lettering style) in black with a white/cream outline halo and drop shadow, used for headlines and big stat callouts; smaller captions sit in yellow strip banners with black text                                                           |
| Mascot              | A single small orange/terracotta asterisk-flower-shaped blob character wearing a black domino mask and a short red cape, used as a recurring "spokes-character" that reacts, speaks via word balloons, and physically stands on bar-chart columns                                          |
| Composition         | Cover = single portrait panel with a red masthead strip (issue number/date box + logo) over a full-bleed sunburst; interior pages = symmetric two-page spread, each page split into a 2x2 grid of rounded-rect panels separated by a visible book gutter/spine with page-thickness shading |

#### Direction

Design a comic-book / pop-art motion piece: present the content as a physical vintage comic magazine — a cover, then several two-page 2x2-panel spreads, then a colophon back cover — rendered as a portrait page centered in a landscape frame with a plain dark vignette backdrop. Build each panel from flat, saturated primary/secondary color blocks (red, gold-orange, blue, occasional deep maroon), radiating sunburst ray backgrounds, and Ben-Day halftone dot textures. Outline every shape, panel border, badge, and character uniformly in thick black with rounded corners. Use a single small recurring mascot character with a simple, friendly, rounded silhouette (mask/cape optional) that reacts to on-panel data via word balloons and physically interacts with chart elements (e.g., standing on a bar). Render headline numbers and key stats in chunky, rounded, black-outlined comic-lettering type with drop shadows, punctuated by jagged comic "impact" burst shapes and badge stickers for emphasis. Animate primarily through a slow virtual camera (push-ins and pans across a mostly-static page) rather than character animation, revealing one panel's information at a time with quick pop/scale-in beats for each new element (numbers, strikethroughs, bursts, speech bubbles). Transition between spreads with a paper page-turn/curl effect showing page thickness and a shadowed gutter/spine. Score it with a single continuous, bright, driving instrumental track at a brisk up-tempo pace, mixed hot and consistently loud with frequent percussive transient hits, and align at least one musical riser/impact hit to the video's biggest on-screen reveal. Keep the overall tone punchy, declarative, and optimistic, like a vintage superhero-comic advertisement.

### X19 · 纪录片

#### X19 纪录片（Documentary）

- 分类：X code-video · code-video
- 适合：认真讲一件事

#### 风格提示词

#### Style: documentary case file

A piece that reads like a serious investigative-documentary case file rather than a marketing reel: a near-black canvas holding a slowly turning low-poly "network sphere" emblem, chaptered like folder tabs ("Chapter 1 — ...", "Chapter 2 — ..."), with aged paper "evidence cards" laid under a desk lamp, minimal data-journalism bar charts, and one dramatized "witness testimony" segment shot as a backlit, explicitly-labeled graphic silhouette. Everything moves slowly and settles rather than snaps; captions build up phrase by phrase like narration being typed out; a hushed, low ambient bed with a slow recurring pluck tone underscores the whole thing, broken only by a hard opening hit and a bright closing chime. The net effect is hushed, credible, forensic — closer to a true-crime/60-Minutes case-file open than a tech-hype trailer.

#### Signature

| Item                    | On screen                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backdrop                | Pure black canvas (`#000000`) scattered with faint pinpoint "stars" and dim warm embers; a soft diagonal light-wedge/vignette appears only in the reenactment scene, along with a few out-of-focus glowing bokeh orbs (dust-in-a-spotlight look)                                                                                                                                                                              |
| Emblem                  | A translucent low-poly sphere made of thin connecting lines and node-dots ("network globe"), rendered in dim bronze/amber, recurring at the open and close as a logo/chapter device                                                                                                                                                                                                                                           |
| Palette                 | Near-black ground; ivory/cream display type (`#E8DED2`); warm coral-terracotta accent used for dates, the current/highlighted data point, and stamps of emphasis (`#D07152`); muted brick-red "correction ink" used only for strike-through of an old number and a circular rubber stamp (`#96473C`); aged, grain-textured cream paper for evidence cards (`#D5CAB4`); charcoal gray for inactive/comparison bars (`#403D38`) |
| Typography              | Large numerals and section headlines set in a high-contrast serif with bracketed serifs (old-book / editorial feel); dates and percentages set in tabular, fixed-width digits; the chapter tag and bottom-left source line set in a small, letter-spaced sans-serif                                                                                                                                                           |
| Evidence cards          | Flat rectangles of photographed, grain-textured paper that drop in at a slight perspective tilt (as if just placed on a desk under a lamp) and settle flat over about half a second, divided by thin hairline rules, with a hand-drawn-style red line striking an old figure, an arrow pointing to the replacement, and a round ink stamp sealing the change                                                                  |
| Charts                  | Minimal horizontal bar charts directly on the black canvas: faint dotted vertical gridlines, one bar picked out in the coral accent while the rest stay charcoal gray, bar length and its number counting up together as it reveals                                                                                                                                                                                           |
| Chapter/citation system | Every scene carries a tracked-out "chapter N — title" tag top-left (like a case-file folder tab) and a small citation/source line bottom-left, exactly like a documentary lower-third footnote                                                                                                                                                                                                                                |
| Reenactment device      | For the "testimony" chapter, a deliberately abstract, backlit human silhouette (not photographic) stands inside the light-wedge with a small on-screen disclaimer that it is a graphic reconstruction, plus a lower-third name/title card and a quote building up in quotation marks                                                                                                                                          |

#### Direction

Produce a dark documentary/case-file explainer. Canvas is near-black throughout, with a slowly rotating low-poly "network sphere" made of thin connected lines and glowing node-dots as a recurring logo/chapter device, plus faint pinpoint stars and warm embers drifting in the background. Structure the piece as numbered chapters (a small tracked-out "Chapter N — title" tag top-left on every scene, a small source/citation line bottom-left), each chapter cross-dissolving into the next — never a hard cut — with the outgoing scene ghosting under the incoming one for about half a second. Use a warm, restrained palette: near-black ground, ivory/cream serif display type for big numbers and headlines, tabular/monospaced digits for dates and stats, one warm coral-terracotta accent color reserved for the current data point or emphasis, a muted brick-red reserved only for "correction" marks (a strike-through line, a circular ink stamp), and charcoal gray for de-emphasized/comparison elements. Build at least one scene as a flat "evidence card" — an aged, grain-textured paper rectangle that drops in on a slight tilt and settles flat, showing a simple labeled table or figure with an old value struck through in red and a new value beside it. Build at least one scene as a minimal horizontal bar chart directly on the dark canvas, with faint dotted gridlines and exactly one bar in the accent color while the rest stay neutral gray, the bar length and its number counting up together on reveal. Build one "testimony" scene using a deliberately non-photographic, backlit human silhouette in a soft diagonal light-wedge, with a small disclaimer that the figure is a graphic reconstruction, a lower-third name/title card, and a quote that builds up phrase by phrase in quotation marks. Bottom-of-frame narration captions should also build up progressively, clause by clause, holding briefly before being replaced. Score it with a hushed ambient bed (roughly -20 to -25dB, well below dialogue/caption level) carrying a soft plucked/mallet tone with a short ascending harmonic ring that repeats roughly every 1.2-1.5 seconds — a slow, deliberate, heartbeat-like pulse, not a dance beat — plus a sharp low hit at the very open and a brighter swell or chime at the close when the logo returns. Keep the whole thing measured and unhurried: soft fades and settles rather than snaps, generous holds on each data point, and a serious, forensic, credible tone throughout.

### X20 · 博物馆展览

#### X20 博物馆展览（Museum exhibit）

- 分类：X code-video · code-video
- 适合：把东西一件件摆出来讲

#### 风格提示词

#### Style: museum exhibit tour

A piece that plays like a nighttime museum special-exhibit walkthrough: a single visitor moves room to room through a pitch-dark gallery where each "diorama" is picked out by one hanging spotlight, a low-poly artifact on a pedestal, a cream museum wall-label, and a docent's caption bar typing out commentary along the bottom. The overall feeling is hushed, reverent, and slightly theatrical — closer to an after-hours exhibit tour than a tech product demo, with warm sepia light carving objects out of near-total black.

#### Signature

| Item                | On screen                                                                                                                                                                                                                                                                                                                                 |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Background          | Near-black warm charcoal (`#070604`), a faint horizontal-plank floor fading into darkness, heavy vignette; only the spotlight cone and its objects are ever lit.                                                                                                                                                                          |
| Spotlight           | One vertical cone per shot from a small black ceiling fixture (soft halo glow), rendered as a warm sepia/amber beam (`#6A5A43`-ish) with tiny drifting white dust-mote particles inside it; the beam fades down and "searches" to reveal the next scene rather than the camera simply cutting.                                            |
| Hero object         | A faceted low-poly gem/crystal (flat-shaded polygons, hard facet edges, no smooth gradients) floating over a plain cylindrical pedestal, sometimes inside a hairline-outline glass vitrine; lit facets in bright copper-orange (`#FF9C60`), shadowed facets in dark maroon-brown (`#653728`). It rotates slowly in place.                 |
| Museum label card   | A solid cream/parchment plaque (`#DAD2C5`–`#EADEC6`) with a small "No. X.X" eyebrow, a dark warm-gray serif headline, a thin rule divider, plain sans-serif detail lines, and a tiny gray "출처(source):" credit line at the bottom — an exact wall-text layout.                                                                          |
| Data as artifacts   | Numbers are never plain charts: pricing appears as two hanging paper price-tags (hole-punch + string, old price struck through, new price crossfading in below in terracotta), and benchmark comparisons appear as museum-plinth "pillars" of different heights, each topped with its own placard, growing upward as the value counts up. |
| Accent color        | A single coral/terracotta orange runs through every interactive marker — the docent badge pill, the active progress dot, and the "winning" pillar/tag (`#D77552`–`#D88462`), against otherwise gray/silver-neutral competitors.                                                                                                           |
| Progress/wayfinding | Top-right: a small horizontal row of dots-and-dashes (like a museum floor-plan trail), the current room's dot lit and glowing coral, visited dots dim red, unvisited dots gray. Top-left: a fixed two-line small-caps header ("EXHIBIT NAME 특별전" / "Room N · room title"), gold underline beneath sub-labels like "특별전".            |
| Caption bar         | A full-width, dark, rounded "pill" bar pinned along the bottom with a rounded coral "도슨트" (docent) badge on the left and a typewriter-revealed sentence of narration to its right, completing near the end of each room's dwell.                                                                                                       |
| Bookend             | Opens and closes on the same gold-lit triangular spotlight + serif title-card composition (entrance/exit), with the closing shot adding a small illuminated green "출구 →" (exit) sign, like a real building egress sign.                                                                                                                 |

#### Direction

Render a nighttime "special exhibit" walkthrough: a sequence of static, locked-off wide shots, each one a pitch-black gallery room lit by exactly one warm sepia spotlight cone (with faint drifting dust motes) that carves a single low-poly faceted object — flat-shaded, hard facet edges, rotating slowly — out of the darkness on a plain museum pedestal. Beside or below it, place a cream/parchment museum wall-label card: small eyebrow line, serif headline, thin rule, sans-serif detail lines, tiny source credit at the bottom. Whenever you must show a number or comparison, don't draw a normal chart — stage it as a museum artifact instead (a hanging price-tag with the old value struck through and the new one below, or a set of pedestal "pillars" of different heights each capped with its own placard, growing upward as the value counts up). Reserve one warm coral/terracotta accent color for whatever should read as "the highlight" (an active tag, the winning pillar, the current step marker) and keep everything else in neutral grays, warm blacks, and dim gold. Keep a fixed small-caps location header in one corner and a room-trail progress dial (dots joined by short dashes, current one glowing) in the other. Along the bottom, run a full-width dark pill-shaped caption bar with a small rounded "guide" badge and narration text that types itself out. Move between rooms with a slow lateral pan past a dark dividing wall — glimpsing the edge of the last room and the next — never a hard cut, and let the spotlight fade to black and "search" back on rather than snapping instantly. Keep the soundtrack sparse: a quiet, continuous low ambient drone under everything, a soft high tick/click on most transitions, an occasional short bright chime accenting a reveal, and reserve one longer broadband swell for your single biggest "reveal" moment. Open and close on the same gold-triangle-spotlight title-card composition so the piece reads as a matched entrance and exit.

### X21 · 突发新闻

#### X21 突发新闻（Breaking news）

- 分类：X code-video · code-video
- 适合：快讯开场

#### 风格提示词

#### Style: breaking-news broadcast

This clip resembles a cable-news "breaking news" graphics package — the kind of template a 24-hour news channel uses to announce a major story. It opens on a slowly-revealed rotating-globe title card, sweeps a diagonal tri-color ribbon across the screen for the headline stinger, cuts to a flat-vector illustrated news anchor at a desk with a persistent lower-third and scrolling ticker, pushes into a zooming world map (globe → country → city → geolocation pin), then alternates between data/stat cards and the anchor before closing on a minimal logo card. The feeling is urgent, corporate-broadcast, and info-dense: deep navy blues, hard red accents, bold condensed numerals, and a constant on-screen HUD (live clock, channel bug, ticker) that never disappears, evoking authority and immediacy rather than warmth.

#### Signature

| Item                   | On screen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Background             | Deep navy-blue field throughout, `#030e29`–`#051129`, with a faint rectangular grid overlay and soft diagonal light-ray streaks radiating from top corners (visible clearly in the globe intro)                                                                                                                                                                                                                                                                                                       |
| Panel / card fill      | Slightly lighter navy blue boxes for graphic panels and stat cards, `#0c2151`–`#112e72`, edged with a thin bright cyan-blue top border `#36b5fe`                                                                                                                                                                                                                                                                                                                                                      |
| Primary accent (alert) | Saturated red `#d6121c` used for the "속보"/breaking tag, lower-third bar, ticker background, and logo block                                                                                                                                                                                                                                                                                                                                                                                          |
| Secondary accent       | Gold/amber `#ffc02f` used as a thin underline stripe beneath the red lower-third and in the diagonal ribbon band                                                                                                                                                                                                                                                                                                                                                                                      |
| Text                   | Pure white `#ffffff` for headlines and big numerals; muted blue-gray `#4e576e` for secondary/subtitle captions                                                                                                                                                                                                                                                                                                                                                                                        |
| Font feel              | Bold, geometric sans-serif for both Korean and Latin/numeral text (weight and spacing suggest something like Noto Sans KR Bold / a Spoqa Han Sans-style face, unconfirmed) — headlines are large and heavy, captions and source lines are small and medium-weight                                                                                                                                                                                                                                     |
| Layout / composition   | Classic broadcast-chrome template: top-left channel bug (red logo box + pulsing "LIVE" dot), top-right live date/time readout that ticks in real time, a persistent bottom scrolling ticker (red bar of rotating headlines), and a lower-third headline bar (red tab + white/light bar + gold underline) that appears whenever a new fact is introduced                                                                                                                                               |
| Signature visual moves | (1) radar-style concentric dashed rings pulsing around the intro globe; (2) a diagonal three-stripe ribbon (white / red / gold) sweeping across the frame as a scene-change stinger; (3) a map push-in sequence that zooms from full globe to country to city with a pulsing red geolocation pin and radar rings; (4) stat cards where a number appears, then a comparison value shows struck-through with a red percentage-change delta badge; (5) horizontal benchmark bars that read as pre-filled |

#### Direction

Create a mock TV-news 'breaking news' broadcast package, generic-network style (no real logos or people). Background is a deep navy-blue field (~#04102a) with a very subtle grid texture and soft diagonal light rays bleeding in from the top corners. Open (0-1s) on a stylized wireframe globe centered in frame, rendered in mid-blue line-art on the navy background, ringed by pulsing concentric dashed arcs like a radar sweep. At ~1s, wipe a diagonal three-stripe ribbon across the full frame — thin white stripe, thick saturated red stripe, thin gold stripe — carrying a large bold all-caps headline word and a short white subhead beneath it. Cut to a flat, minimal vector-illustrated news anchor (simple geometric human silhouette, business attire, no facial animation needed) seated at a glossy desk in front of a softly lit studio backdrop, with a labeled graphic panel floating top-right (navy card, thin bright cyan-blue top border, bold white/gold headline text). Maintain a persistent broadcast HUD throughout every scene: a small red channel-bug box top-left with a pulsing 'LIVE' dot, a live-updating date/time readout top-right, a red lower-third bar with a bold headline and a thin gold underline, and a continuously scrolling red ticker strip along the very bottom feeding short rotating fact snippets. Around the middle third, push the camera from a full world map down through a country outline to a specific city, ending on a pulsing red geolocation pin with expanding radar rings, holding each zoom level 2-3 seconds. Follow with a sequence of dark navy stat cards: bold oversized white numerals as headline figures, a smaller muted comparison value shown struck-through beside a red percentage-change pill, and horizontal progress/benchmark bars with rounded caps in bright blue filling to different lengths. Close on a plain navy card with a small red-and-white logo lockup centered and a short muted-gray closing line beneath it, ticker and audio fading to silence. Underscore the entire piece with a continuous, evenly-spaced percussive ticking/clicking bed (no melody), swelling slightly louder every ~8 seconds around transitions and fading out completely in the final 1-2 seconds. Typography throughout is bold, heavy, geometric sans-serif; color palette is strictly navy blue, white, saturated red, and gold, with one bright cyan-blue accent line for panel borders.

### X22 · 侦探线索板

#### X22 侦探线索板（Detective board）

- 分类：X code-video · code-video
- 适合：把线索连起来，科普推理

#### 风格提示词

#### Style: detective evidence board

This clip reads like a detective's evidence corkboard being filmed and slowly revealed: a warm, lamp-lit cork bulletin board covered in pinned index cards and handwritten sticky notes, centered on a "mugshot" placeholder card for an unidentified suspect. Instead of cutting between shots, a single camera pans and tracks sideways across the board as new evidence cards appear one by one, each strung to the suspect card with taut red thread, building toward a wide "conspiracy board" pull-back. A camera-flash whiteout is the only hard cut in the video, swapping the mystery card for a clean "identified" result card stamped closed. The pacing feels like a true-crime documentary graphics package: steady ticking/pulsing music under a slow reveal, a stab of sharp hits, one big swell exactly on the flash-cut, then a fade to quiet.

#### Signature

| Item           | On screen                                                                                                                                                                                                                                                              |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backdrop       | tight, textured cork-board surface, warm brown (observed ~~#89552F, #694929, #917350), vignetting to near-black at the frame edges (~~#17100A) as if lit by a single desk lamp                                                                                         |
| Suspect card   | tall grey "mugshot" placeholder: black silhouette bust, a white "?" for a face, faint horizontal height-ruler ticks, and a solid black name-plate bar along the bottom                                                                                                 |
| Evidence cards | cream/off-white lined index cards (~#F0E6CE–#EFE4CE), pinned slightly askew, each with a bold headline, a small numbered tag in the corner, and a tiny citation line along the bottom edge                                                                             |
| Sticky notes   | small handwriting-font notes in muted mustard yellow (~~#A19347 as lit) and dusty pink/lavender (~~#B78F9A as lit), scattered at random tilts around the board edges, carrying half-finished questions                                                                 |
| Red accents    | round red pushpins and taut red string joining them into a web (reds observed roughly #C8271D–#FE5E50), red hand-drawn circles/underlines marking a "found" value, a red strike-through-and-replace on a corrected number, and a red rubber-stamp outline near the end |
| Typography     | a rounded sans-serif for headings and on-card numbers, paired with a casual marker/handwriting font for sticky notes and red hand-annotations; small, thin caption-style type for source lines                                                                         |
| Camera         | fixed distance/angle, only pans, tracks, and slowly zooms across the board — no shot-to-shot cutting except one flash transition                                                                                                                                       |
| Reveal card    | plain white card with a red small-caps eyebrow label, a large centered title, a black name-plate footer, and a red stamped badge, closing on one line of caption text at the very bottom of frame                                                                      |

#### Direction

Style an investigation-corkboard reveal video: a fixed camera looking at a warm, dimly lit cork bulletin board with heavy vignetting toward near-black edges, as if lit by a single desk lamp. Center a tall grey "unidentified subject" placeholder card — silhouette bust, big question mark, faint ruler ticks, black name-plate bar — pinned up with red pushpins. Reveal supporting evidence one card at a time by panning/tracking the camera across the board rather than cutting: cream, slightly tilted lined index cards, each with a bold headline, a small numbered evidence tag, and a thin citation line at the bottom. Build each headline with a fast letter-by-letter typewriter reveal, then animate its numbers in place — cross out and replace a value in red, sweep a dial needle while a percentage counts up, grow a bar in a bar chart and circle the winning one with a red hand-drawn ring. Scatter handwritten sticky notes in muted yellow and dusty pink around the board edges at random tilts, each holding a short half-finished question. About three-quarters through, pull the camera back to a wide shot where every evidence card is connected to the central card by taut red string in a spoke/web pattern, timed to the loudest point of the music. Make the one and only hard cut a full-frame camera-flash whiteout that swaps the placeholder card for a clean white result card: a red small-caps eyebrow label, a bold centered title, a black name-plate footer, and a red stamped badge, with one caption line typing in beneath it before the whole frame fades to black. Score it with a steady, evenly spaced ticking/pulsing rhythm through the build-up, a handful of sharp stabs just before the climax, one dominant swelling hit exactly on the flash-cut, and a smoothly decaying tail to silence afterward — no vocals. Keep the palette to warm cork browns, cream paper, near-black shadow, and a single red accent used for every pin, thread, hand-annotation, and stamp; pair a clean rounded sans-serif for structured text with a casual marker/handwriting font for anything meant to look hand-written.

### X23 · 绘本

#### X23 绘本（Picture storybook）

- 分类：X code-video · code-video
- 适合：温暖地讲故事

#### 风格提示词

#### Style: picture storybook

The video looks like a physical children's picture book filmed lying flat on a wooden desk: a leather-bound cover with gold ornamental corners opens like a real book, then the camera holds a flat, head-on view of each cream-paper spread as it "reads itself" — a circular illustration on the left breathing with small looping motion, and serif body copy typing itself in on the right. The mood is warm, nostalgic, and gentle: soft pastel scene-paintings inside a locket-shaped frame, muted earth-tone data callouts, and a plush round mascot that waves through every scene. It reads as a bedtime-story explainer: cozy rather than corporate, tactile rather than flat-UI.

#### Signature

| Item               | On screen                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base surface       | Dark wood-grain desk background (~#40291a–#4a3320) visible around the book at all times, with faint soft-focus dust/light motes drifting over it                                                                                                                                                                                                                                                                                                                                        |
| Book object        | Closed cover is deep maroon leather (~~#461912 to #632c21) with a thin gold double-rule border (~~#b2965e) and gold diamond corner ornaments; opened pages are matte cream paper (~#f4ead4 family) with a visible center gutter/spine shadow and a small triangular page-fold mark at the bottom center                                                                                                                                                                                 |
| Illustration frame | Every left page holds one circular "locket" window (thin brown ring) framing a single flat-vector scene; two small leaf sprigs pinch the top of the circle like a brooch                                                                                                                                                                                                                                                                                                                |
| Palette per scene  | Each chapter reskins the circle in one soft gradient: indigo night sky (~~#2b2d5a) with cream stars, dawn sky fading to sun-glow (~~#feeeb6) over green hills (~~#9bc278), pale sky blue (~~#a9d9f0) with white clouds and motion streaks, warm orange coin-shower sky (~~#f8cf94) with gold coin icons, mint-green sky (~~#c8e3d1/#dcecd7) with a picket fence and floating hearts, and a dusk gradient (purple ~#7a6485 to rose ~#aa5776 to warm hill ~#d9764f) for the closing scene |
| Mascot             | A single round, blob-bodied chibi character (terracotta-orange body ~#af6648, blushed cheeks, simple dot eyes, one arm always raised waving) stands in every illustration, wearing a small nameplate/badge on its belly and topped with a small pulsing sparkle/star icon over its head                                                                                                                                                                                                 |
| Typography         | Cover title in a gold calligraphic/serif display face on maroon; page headings in a bold dark serif (near-black on cream); a smaller hand-brushed script line beneath each illustration acts as the chapter label; body copy is a plain reading serif; small gray caption line bottom-right credits a source                                                                                                                                                                            |
| Data callouts      | Key numbers/phrases are drawn in a warm terracotta-red accent (~#bc6040) with a hand-drawn underline stroke that draws itself in; comparisons appear as simple flat horizontal bar pairs (muted taupe ~#bda081 vs. accent terracotta ~#bc6040) and small rounded "old value → new value" tag chips with the old value struck through                                                                                                                                                    |
| Ornament           | A thin horizontal rule with a small centered diamond mark separates every page heading from its body text; page numbers sit centered at the bottom of each page in the same brown ink                                                                                                                                                                                                                                                                                                   |

#### Direction

Build the video as a physical picture book lying flat on a warm wood-grain desk, shot straight-on with no camera movement except a brief perspective "lift" when the cover opens. Use a cozy, nostalgic palette: a leather cover (deep maroon or another rich, muted hue) with a thin gold double-line border and diamond corner ornaments, opening onto matte cream paper spreads with a visible center gutter. Give every left-hand page one circular "locket" illustration bordered by a thin ring and two small leaf sprigs, and reskin its background gradient per chapter to match that chapter's mood (e.g. night sky, sunrise, open sky, a themed motif) rendered in soft, flat, pastel vector shapes. Populate every scene with one small recurring plush/blob mascot — simple dot eyes, one arm perpetually raised in a wave, a tiny badge on its body, and a pulsing sparkle above its head — so it functions as the storyteller's constant companion across chapters. On the right-hand page, set a bold serif heading, a thin rule with a centered diamond divider, and body copy that reveals progressively (as if being typed or read aloud); pick one warm accent color (terracotta, coral, or similar) reserved only for key numbers/phrases, drawn with a hand-underline stroke, and reuse that same accent for any simple flat bar-chart comparisons or "old value → new value" tag chips. Add a small brushed-script chapter label under each illustration and centered page numbers at the bottom. Structure the narrative as a fixed sequence of short chapters (roughly 3–5 seconds each), transitioned by a physical page-turn/curl animation rather than a cut or crossfade, and close on a clearly marked "The End"-style page before fading to black. Score it with one continuous, softly rhythmic plucked/bell-like musical loop that fades in at the start and out at the end, and place one bright, full-spectrum chime/whoosh sound effect at every page-turn to punctuate the chapter changes.

### X24 · RPG 任务

#### X24 RPG 任务（RPG quest）

- 分类：X code-video · code-video
- 适合：学习像做任务

#### 风格提示词

#### Style: 16-bit RPG quest

A clip that reads like a cutscene lifted from a 16-bit console RPG (SNES/Game Boy Advance era): a fixed-camera pixel-art diorama, a JRPG dialogue box with typewriter text, a "quest log" stat panel, a sword-and-slime battle vignette, a radial-burst level-up screen, and a loot-pickup card, bookended by a night title card and a sunset "quest clear" card. A thin scanline texture sits over every frame, and a chiptune-style pulsing melody drives the pacing. The overall feeling is nostalgic, toy-like, and gamified — factual/data content (benchmark scores, price changes) is translated one-to-one into RPG game-feel (quest completion bars, "+EXP" pickups, loot cards, stat increases).

#### Signature

| Item                                                   | On screen                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ground truth: fixed low-res pixel-art dioramas         | Every scene is a static illustrated background (starry night skyline with moon and castle silhouette; daytime village with houses/trees/road; dungeon brick corridor with wall torches; sunset hillside) rendered in blocky, low-detail pixel art with no camera pan/zoom |
| Palette: deep indigo night + warm amber accents        | Night/dungeon backdrops sit in `#0C0A22`–`#1B1545`–`#371D5A` indigo-violet; warm points of light in `#E6B85A` (window glow) and `#FDF2D2` (torch flame); daytime scene uses `#5FB3FC` sky and `#54A048` grass; sunset ending blends `#271A50` → `#C65952` → `#F29F6B`     |
| UI chrome: rounded steel-bordered dialogue/panel boxes | Navy-blue fill (`#283267`/`#314292`) boxes with a light-gray beveled border, a tabbed name-plate in the corner (e.g. a small pill reading a speaker name), used for both dialogue and stat panels                                                                         |
| Progress bars as game meters                           | Horizontal bordered bars with a solid orange-terracotta fill (`#BE674C`) over a dark navy track, a white tick mark marking a "previous score" reference point, a percentage readout, and a rotated red/gold "완료!" (complete) stamp ribbon on finish                     |
| Blocky pixel typography with drop shadow               | All text (titles, dialogue, UI labels) uses a chunky, uniform-width pixel font with a hard 1-tone drop shadow; headline words (e.g. "LEVEL UP!") animate in as individually offset/bouncing letters                                                                       |
| Cross-shaped sparkle/particle bursts                   | Small "+"-shaped white/gold sparkles drift and twinkle in night skies, radial-burst screens, and loot-glow beams; green/white square particles burst on "hit" or "+EXP" moments                                                                                           |
| Global scanline overlay                                | A faint, constant horizontal line texture (CRT-style) is visible across every frame, in every scene, at every brightness level                                                                                                                                            |
| Loot/reward cards with struck-through old values       | Item-pickup notifications show an old value with a red strikethrough next to a new value in green, styled like an RPG equipment-acquired popup, with a small gold spotlight beam and glowing ring/key icon                                                                |

#### Direction

Render a fixed-camera, low-resolution pixel-art RPG cutscene in distinct static "cards" cut together with hard black-frame transitions (occasional flash or halftone-dissolve texture on the cut, never a crossfade). Use a blocky pixel font with a flat drop shadow for all text, typewriter-reveal dialogue lines inside a rounded, steel-bordered navy dialogue box with a small tabbed name-plate in the corner. Palette: deep indigo-to-violet night skies with warm amber points of light, a bright daytime sky-blue/grass-green village alternative, and a warm sunset gradient (purple → coral → peach) for a bookend opening/closing card; keep every scene otherwise low-saturation and flat-shaded. Apply a constant, subtle horizontal scanline texture over the whole frame. Translate any factual/quantitative content (scores, comparisons, price or performance changes) into game mechanics: bordered progress-meter bars with a reference tick mark and a percentage label, a rotating "complete!" stamp ribbon on milestones, floating "+"-shaped sparkle particles and score-pop text on gains, and RPG loot-card popups (old value struck through in red, new value in green) for improvements. Include at least one radial-burst "level up" card with a character silhouette centered in rotating light rays and stat lines animating in one by one with up/down arrows. Score it with a continuously pulsing chiptune-style melody that holds a steady mid-level loudness through the first two-thirds, dips into a brief near-silent beat at a dramatic cut, then builds louder toward a final climax before cutting to silence on the last frame — no fade-outs anywhere in picture or sound.

### X25 · 天气预报

#### X25 天气预报（Weather forecast）

- 分类：X code-video · code-video
- 适合：用天气讲情绪，感受讲解很合适

#### 风格提示词

#### Style: TV weather forecast

A short data video styled as a Korean TV nightly-weather-report broadcast graphics package repurposed for a status update. It opens with a satellite/radar-style storm-spiral animation, then cuts through a sequence of "forecast card" scenes — a temperature-style map, thermometers, wind/speed gauges, a multi-day forecast strip, and a sunny sign-off — each dressed with real broadcast chrome: a channel logo pill, a live date badge, and a scrolling breaking-news ticker along the bottom. The screen stays locked-off and flat; all motion lives inside the graphics (falling snow, twinkling stars, drifting wind lines, a fast diagonal wipe between scenes). A bright, plucky instrumental loop runs under it with an accented musical hit landing on every scene change, giving the whole thing a polished, on-air, slightly playful newsroom feel.

#### Signature

| Item           | On screen                                                                                                                                                                                                                                                                     |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Background     | Vertical navy gradient, lighter blue near the top (`#09316b`/`#0a326e`) fading to near-black at the bottom (`#031433`/`#051530`) — same gradient in every scene                                                                                                               |
| Cards / panels | Solid-fill rounded-rectangle panels (`#092348`), no stroke, soft drop shadow, one stat or graphic per card                                                                                                                                                                    |
| Palette        | Navy bg `#09316b`→`#031433`, panel `#092348`, alert/ticker red `#dd2222`–`#df2122` with a brighter dot `#fe4544`, accent yellow `#fdd118`, sun gradient `#fef2a4`(center)→`#fdaf23`/`#fe9d18`(rim), off-white text `#f7ffff`/`#dee4e7`                                        |
| Typography     | Heavy, rounded geometric sans (bold Korean UI/dashboard face); oversized bold stat numbers in yellow/blue/white; smaller muted gray-blue captions and source lines                                                                                                            |
| Iconography    | Flat vector weather icons with a soft gradient + drop shadow (sun, cloud, snowflake, thermometer, wind compass, speedometer gauge, umbrella) — a rounded "fluent"/2.5D icon look                                                                                              |
| Fixed chrome   | Top-left pill logo (circular spiral emblem + wordmark) and top-right rounded status badge with a glowing dot, present unchanged in every scene; full-width ticker bar at the very bottom (colored label block + continuously scrolling headline text, thin bright top border) |
| Layout rhythm  | Title block anchored upper-left: bold headline next to a thin vertical accent bar, plus a smaller subhead; 1–3 card panels laid out horizontally below it; a small citation line bottom-left above the ticker                                                                 |

#### Direction

Build a locked-off "broadcast weather report" data video. Open on a rotating storm-spiral animation made of soft glowing dots over a faint grid backdrop, resolving into a title card. Cut through a sequence of scenes styled as on-air weather-graphics: a fixed top bar with a circular-emblem logo pill on the left and a rounded status/date badge with a glowing dot on the right, present in every scene; a title block at upper-left with a bold headline beside a thin vertical accent bar and a smaller subhead; below it, one to three solid-fill rounded card panels, each holding a single stat or icon graphic (thermometer, gauge, compass, multi-day forecast strip, etc.) drawn in a soft, flat-with-shadow icon style; a small citation line bottom-left; and a full-width ticker bar along the very bottom (colored label block plus continuously scrolling headline text, thin bright top border). Use a deep navy vertical gradient background (lighter/blue near the top, near-black at the bottom) throughout, one saturated accent color (warm yellow) for accent bars, wipes, and highlighted numbers, a saturated red reserved for alert/ticker chrome, and warm sun-gradient colors for a positive/clear payoff scene. Layer mood-appropriate ambient particles at low opacity behind each scene's cards (e.g. falling snow, twinkling stars, drifting streak lines) to match that scene's subject. Cut between scenes with a fast diagonal wipe (bright leading edge) roughly every 4–9 seconds. End on a single centered glowing icon with a short sign-off headline, then fade to black. Score it with a continuous, bright plucked/mallet-style melodic loop over a soft pad, a steady quick pulse, quiet and even overall level that fades in and out at the edges, plus one clearly louder accented musical hit synced to each wipe transition as a broadcast stinger.

### X26 · 电视购物

#### X26 电视购物（Home-shopping infomercial）

- 分类：X code-video · code-video
- 适合：讽刺卖课的，06 段可以试

#### 风格提示词

#### Style: home-shopping infomercial

The video reads as a parody of a Korean late-night TV home-shopping / infomercial broadcast: a flat, rounded-vector cartoon world where each beat of the pitch gets its own full-bleed, single-hue "sunburst" backdrop, a chunky comic-shout headline slams onto the screen, and a persistent lower-third news-ticker bar keeps scrolling bullet claims underneath. A simple blob-shaped mascot character stands in for "the customer," shown gloomy and gray before the pitch and pumped-up and colorful after it. There is no camera movement at all — it behaves like a slide deck of hard graphic cards, each card populated with big bold numbers, price tags, comparison panels, and cartoon icons (a ticking bomb, a ringing phone, a rocket, a green checkmark). The audio is a bright, dense, evenly-pulsing music-and-SFX bed that stays "hot" almost the entire runtime, occasionally spiking with comedic riser/whoosh effects timed to the hard cuts, giving the whole thing a caffeinated, game-show-auction energy.

#### Signature

| Item                   | On screen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Background treatment   | Full-bleed radial "sunburst" rays fill every scene in one saturated hue; the hue itself is the scene-to-scene variable (measured: near-black charcoal `#131313`/`#1F1F1F` for a "gloomy before" beat, golden `#FED84A`/`#FEB812` for a product-reveal beat, alert red `#D80011`/`#DC0111` for a price-drop beat, electric blue `#1C38FF`/`#385BFD` for a comparison/CTA beat, purple-to-magenta `#851C92`/`#5B088A` for a phone-in-now beat, and a dark warm-brown vignette `#130D08`→`#592917` for the closing card) |
| Palette accents        | Ticker tag red `#E70010`/`#E80012`, ticker scroll-bar yellow `#FED300`, stat/progress-bar orange `#FE7A19`, confirmation-badge green `#18B44B`, neutral flat gray `#DDDDDD` for the "before" state and inactive bars, white card fills with heavy black strokes for comparison panels                                                                                                                                                                                                                                 |
| Shapes / icons         | Flat, thick-outlined cartoon props: a bomb with a lit, sparking fuse; a corded phone receiver mid-ring with motion arcs; a cardboard-box product reveal rendered in simple isometric-style panels; a rocket; a circular green checkmark badge; small 4-point sparkle/twinkle accents scattered over every backdrop                                                                                                                                                                                                    |
| Typography / type feel | Oversized, ultra-bold "comic shout" display lettering (rounded slab caps) with heavy black outline and a offset drop shadow, used for headlines in both Latin caps and the local script; a bold rounded sans for body callouts and big price numbers; a plain thin white sans reserved for small print / source-citation footnotes bottom-left                                                                                                                                                                        |
| Composition            | Fixed top-left "LIVE" red pill badge plus a small channel/show-name tag, present in every frame; a permanent lower-third ticker strip (red label chip + yellow scrolling-text bar) running the entire video; comparison beats use two-column or two-row bordered white cards (old value struck through in red, replaced by a bigger new value) with a jagged starburst "percent-off" badge pinned to the corner                                                                                                       |
| Transitions            | Hard cuts only — no dissolves, wipes, or camera moves; each cut is preceded by a 1–2 frame "flash" card (a near-blank pastel field with a small white impact starburst and a short caption) that functions like a whip-flash/impact sting bridging one saturated-hue scene to the next                                                                                                                                                                                                                                |
| Signature flourish     | A cartoon bomb icon with a burning fuse used as a recurring "big number incoming" beat, visually priming a hard cut into the next price/stat card — read as the style's connective tissue between claims                                                                                                                                                                                                                                                                                                              |

#### Direction

Render a fast-cut, static-camera "shopping-channel infomercial parody" in flat, rounded 2D vector illustration. Every beat of the pitch is its own full-bleed scene filled with saturated radial "sunburst" rays in a single bold hue (cycle through moody near-black, hype gold, alert red, confident electric blue, urgent magenta/purple, and a warm dark vignette for the close) — change the hue scene-to-scene rather than blending it. Keep a persistent top-left "LIVE" badge and small show-name tag in every frame, plus a permanent lower-third ticker bar (a colored label chip feeding into a bright scrolling text bar) that runs the whole piece. Use oversized ultra-bold "comic shout" display lettering with heavy black outlines and offset drop shadows for headlines, mixed with a rounded sans for supporting numbers and callouts, and reserve a thin plain sans for small-print attribution text tucked in a corner. Populate scenes with flat, thick-outlined cartoon props appropriate to the new subject (a simple blob-style mascot character shown gloomy/gray in a "before" state and colorful/triumphant in an "after" state; comparison beats as bordered white cards with an old value struck through in red and replaced by a bigger new value, pinned with a jagged starburst badge; at least one "big reveal" icon rendered like a product box or package; a call-to-action icon such as a ringing phone; a confirmation checkmark badge). Cut hard between scenes — no dissolves or camera movement — bridging each cut with a one-or-two-frame flash card (a near-blank pastel field with a small white impact burst) so scenes feel detonated into one another rather than eased. Score it with a bright, dense, evenly-pulsing rhythmic music bed that comes in hot within the first second or two and stays energetic and loud almost throughout, accented with short percussive transient hits and the occasional comedic riser/whoosh timed to the hard cuts; keep one clearly quieter cold-open moment before the energy locks in, and let the single loudest musical/SFX hit land on the most urgent, final call-to-action beat.

### X27 · 体育直播

#### X27 体育直播（Sports broadcast）

- 分类：X code-video · code-video
- 适合：解说感

#### 风格提示词

#### Style: sports broadcast

The clip reads like a cable-TV live-sports broadcast package — a night-match stadium open with floodlights and an LED-dot crowd, cut with the on-screen graphics package a network overlays during a match (score bug, "LIVE" badge, lower-third source ticker) — repurposed to walk through a head-to-head stat comparison instead of a game. Motion is entirely 2D broadcast-graphics motion (nothing pans or dollies; text counts up, bars fill, cards slide and glow) cut into short hard-cut chapters every few seconds. The audio is a rhythmic, plucked/percussive pulse that tightens and loosens with the on-screen drama — quieter during the analytical stat-sheet beat, swelling into a bright, confetti-timed climax at the finale — which together with the broadcast chrome gives it the feel of a TV "match highlights" reel rather than a slide deck.

#### Signature

| Item             | On screen                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backdrop         | Two modes: (1) a night stadium establishing shot — dark navy sky, crossed floodlight beams, a dot-matrix grid of crowd/scoreboard lights, a green turf pitch with center circle at the bottom edge; (2) flat deep-navy card panels with a faint diagonal pinstripe/chevron texture (like jersey fabric) behind data content                                                  |
| Broadcast chrome | Persistent top-left mini score bug (event name + running score), top-right red "LIVE" pill + league/season badge, and a bottom-edge scrolling ticker bar citing the data source — all classic sports-broadcast overlay furniture that stays fixed while the content behind it changes                                                                                        |
| Cards & data viz | Rounded dark cards with a bold solid-color header bar coding the two sides (warm orange vs. cool slate-blue), oversized tabular numerals for the headline stat, thin horizontal comparison bars, a trading-card-style "player card" (jersey silhouette, numbered stat rows), and a lane-track "race" diagram with motion-trail ghost dots standing in for a speed comparison |
| Palette          | Deep navy `#0f172f` (base/panels); darker navy `#0b1224`/`#091330` (backgrounds); pitch green `#0b3318`/`#16442a`; primary orange accent `#fd772c`; burnt-orange gradient `#cc5a28`; muted slate-blue `#586b8b`; muted brick red `#5d1117` (LIVE badge); amber/gold callout `#fec83d`; bright gold `#ffd136` (star badge); white `#ffffff` for numerals/labels               |
| Type             | Bold, condensed, all-caps sans-serif for headlines and card titles; blocky tabular numerals styled like a digital scoreboard for every stat; small tracked-out caps for kicker labels and the ticker                                                                                                                                                                         |
| Layout           | Header row (score bug + LIVE badge) is locked in place across the whole runtime; the frame beneath it swaps between full-bleed stadium shots and dark card panels; a ticker bar anchors the bottom edge once the data section begins                                                                                                                                         |
| Transitions      | No crossfades between chapters — each new "scene" (title card → scorecard → replay/race graphic → player card + stat sheet → pricing banner → final/MVP shot) is a hard cut; a diagonal color-block wipe was observed sliding a panel in from one edge at one cut. Within a scene, elements enter by fade-up, slide, or count-up rather than by cutting                      |
| Signature move   | Headline numbers animate from 0.0 up to their final value as a counting ticker; the winning card then gets a glowing highlighted border, a circled/arrowed delta callout, and a small yellow "lead" pill — the visual grammar of a broadcast graphic revealing who's ahead                                                                                                   |

#### Direction

Design a motion-graphics short that borrows the visual grammar of a live TV sports broadcast to present a head-to-head comparison. Open and close on a night-stadium establishing shot: deep navy sky, crossed floodlight beams, a dot-matrix grid of distant crowd/scoreboard lights, and a turf-green playing surface with a center line/circle at the bottom edge. Keep a persistent broadcast "score bug" locked in the top-left corner and a red "LIVE" pill plus event/season badge locked in the top-right, unchanged across every cut; once data appears, add a scrolling lower-third ticker bar along the bottom citing the source.

Cut hard between short chapters (title card, scorecard, a "replay" comparison graphic, a trading-card-style profile with stat rows, a season-stat sheet, a pricing/cost banner, and a final "MVP" celebration with confetti) roughly every 3–8 seconds — never crossfade between chapters, but animate freely within one: fade/slide elements in, fill horizontal bars, and count numerals up from zero to their final value. Code the two sides being compared with a warm bright-orange header/accent against a cool muted slate-blue one, on a deep-navy base with a faint diagonal pinstripe texture; reserve a bright gold/amber for "lead" callouts and a star-shaped MVP badge. Use bold, condensed, all-caps type with blocky tabular numerals that read like a digital scoreboard. Whichever side is winning a given stat gets a glowing highlighted border, an arrowed or circled delta callout, and a small colored "lead" pill — make the graphics themselves narrate who is ahead.

Score it with a rhythmic, percussive/plucked pulse rather than a sustained melody: keep it dense and driving under the intro and headline comparisons, let it thin out and go quieter under any slower, more analytical/data-dense screen, then build back into a bright full-spectrum swell timed exactly to the climax (trophy/MVP/confetti moment), and let it fade to near-silence at the very end. Layer in a sparse, irregular high-frequency tick or shimmer texture throughout for broadcast-graphic polish, but keep the piece instrumental — no vocals.

### X28 · 组装说明书

#### X28 组装说明书（Assembly manual）

- 分类：X code-video · code-video
- 适合：讲步骤，宜家说明书那种

#### 风格提示词

#### Style: assembly manual

The video reads like a printed IKEA-style product-assembly instruction booklet that has been turned into a motion explainer: flat vector line art on aged cream paper, a giant chapter numeral opening every page, an isometric shipping-box "hero" object, a small stick-figure mascot for scale, and literal hardware metaphors (price tags, coin stacks, a conveyor belt, wall outlets) standing in for abstract data instead of ordinary charts. Pages slide over one another like leaves of a manual being turned rather than cutting, each diagram builds itself piece by piece before its number snaps in, and a steady rhythmic tick-track under occasional synth swells gives the whole thing a calm, deliberate, "assembled and verified" feeling that ends on a stamped checkmark held in a still frame.

#### Signature

| Item                    | On screen                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Background              | Warm cream paper, solid core `#F0EEE4` with a soft vignette toward the edges (`#E1DDD1`); flat, no gradients, same tone on every single page                                                                                                                                                                                                                                    |
| Line and ink            | Uniform bold warm-black outlines (`#191A18`) on every shape; clean flat vector, no soft shadows or gradients except a thin drop-shadow where one page slides over another                                                                                                                                                                                                       |
| Palette accents         | Neutral tan/putty fill for the "old/base" object (`#E4E0D1` lit face, `#CCC6B6` shaded face), a single blush-salmon fill for the "new/better" object (`#F4D7CA`), and one terracotta/burnt-orange (`#D0643A`) reserved only for hero stats, badges, checkmarks and deltas                                                                                                       |
| Typography              | Heavy grotesque bold sans headline (Latin + a matching bold Korean gothic), an oversized numeral leading each chapter like a manual step, a lighter warm-gray subtitle line beneath it, tiny warm-gray footer citation and page number in the bottom corners of every screen                                                                                                    |
| Iconography as metaphor | Abstract stats are shown as literal objects: a price tag for cost, a coin stack for spend, a conveyor belt feeding out of a machine chute for throughput, rows of a small repeated fence/arch icon as an isotype pictogram grid for a ratio, wall electrical outlets for platform availability, an isometric shipping box for the product, a plain stick figure for human scale |
| Comparison layout       | Nearly every page is a strict two-column "before vs after": left = old/neutral tan, right = new/salmon, linked by a thin arrow, a dividing line, or a shared baseline                                                                                                                                                                                                           |
| Change device           | A decrease is never just deleted — the old value gets a diagonal cross-out (X) and the removed portion is left behind as a pale dashed "ghost" outline (dashed coins, dashed pictogram icons, a struck-through price tag)                                                                                                                                                       |
| Hero-stat badge         | The headline number or a completion checkmark sits inside a bold circular ring stamp in the accent orange, like a rubber "approved" stamp on the manual's closing page                                                                                                                                                                                                          |

#### Direction

Design a short explainer video as a flat-vector "assembly manual" infographic: a warm cream-paper background with a subtle edge vignette held constant across every screen, bold warm-black outlines on every shape, and no gradients or soft shadows except a thin drop-shadow where one page slides over the next. Open each section with an oversized numeral acting as a manual step, paired with a bold sans headline and a smaller gray subtitle line, plus a tiny source-citation line and page number in the bottom corners of every screen, like a printed instruction booklet. Represent every abstract stat with a literal physical object or metaphor — tags, stacked coins, a conveyor belt, wall outlets, a shipping box, an isotype pictogram grid of one small repeated icon — instead of plain charts. Keep a strict two-column "before vs after" or "old vs new" comparison on nearly every screen: neutral tan/putty for the baseline side, a single blush-salmon fill for the improved side, and reserve one terracotta/burnt-orange accent exclusively for hero numbers, percentage badges, checkmarks and deltas. Show any decrease by crossing out the old value and leaving a dashed ghost outline of what was removed, never a plain deletion. Animate each screen by building its diagram first (bars, stacks or icon rows growing or populating in), then snapping in the number or label, then optionally stamping a circular orange badge or checkmark for the headline takeaway. Move between sections with a fast horizontal slide/page-wipe — the next page covers the previous one with a shadow at the moving seam — rather than a dissolve or hard cut; open directly on the title with no fade-in and close by holding the final frame still instead of fading to black. Add a small stick-figure mascot somewhere for scale or approval. Score it with a steady, fast, unobtrusive tick/pulse bed that gets noticeably denser under the busiest visual reveals, add a synth swell under the single biggest stat of the piece, and finish with a short descending glitch/sweep tail into the closing stamp before a quick fade to silence.

### X29 · 白板讲课

#### X29 白板讲课（Whiteboard lecture）

- 分类：X code-video · code-video
- 适合：讲道理

#### 风格提示词

#### Style: whiteboard lecture

A static "desk-cam" shot of a physical whiteboard, framed by its own aluminum bezel, on which a hand entering from the bottom-right corner writes, draws, underlines, circles, and erases with dry-erase markers and a block eraser — the classic hand-drawn whiteboard-explainer look. Everything is built stroke-by-stroke in real time rather than fading in, numbers get crossed out and replaced live, and nothing is ever fully wiped clean: every earlier section keeps ghosting through as a barely-visible watermark under the current one, giving the board a used, palimpsest-like texture. The mood is brisk, corporate-friendly, and a little playful (circled step numbers, a green checkmark shield, a red circled callout), riding a continuous, steady percussive beat underneath.

#### Signature

| Item                | On screen                                                                                                                                                                                                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Board & frame       | Warm off-white board (`#F7F7F5`) with faint pre-existing gray cleaning-smudge arcs baked into the texture, bordered by a silver/gray beveled double-frame (`#B4B8C0` outer rim fading to `#F5F5F3` inner bevel) that reads as a physical whiteboard's aluminum edge                           |
| Hand & tool         | A right hand + forearm in a navy sleeve (skin `#F0C3A2`, sleeve `#2F4A77`) enters diagonally from the bottom-right corner every time, holding whichever tool the beat calls for: a capped marker or a blue block eraser (`#2F5BD6`-ish body, gray felt base)                                  |
| Ink palette         | Black `#24262E` for headers/labels, blue `#1B4DC6` for new/updated values and taglines, red `#D5382B` for strikethroughs/alerts/circled callouts, green `#158A45` for a checkmark/safety icon, orange `#DE7426` used sparingly as the sole accent (title underline, one bar series, key stat) |
| Section slug        | Each section opens with a circled sequential numeral (①②③) in black plus a short handwritten headline, top-left, drawn before anything else in that section                                                                                                                                   |
| Data visuals        | Hand-drawn bar charts: a wavy freehand baseline, solid rectangular bars (gray `#99A2AB` = before/old, orange = after/new), value labels hand-lettered above each bar in matching color, category label below in cursive                                                                       |
| Comparison rows     | "label : old value (red strikethrough) → new value (blue)" pattern, sometimes followed by a red hand-drawn circle/oval around a derived percentage                                                                                                                                            |
| Ghost/echo layering | Every prior drawing persists as a near-transparent pale echo behind the current content instead of disappearing — the board never truly resets, it just gets fainter                                                                                                                          |
| Footer              | A small gray italic handwritten citation line, bottom-left, present continuously as a running watermark/source credit                                                                                                                                                                         |

#### Direction

Create a whiteboard-explainer style video: a static, locked-off shot of a physical whiteboard inside a silver aluminum frame, warm off-white surface with faint pre-existing cleaning-smudge texture. A hand and forearm in a plain long sleeve enters from the bottom-right corner holding a dry-erase marker or a block eraser, and writes, draws, underlines, and circles content directly into frame with a simulated handwriting/drawing reveal (stroke order, not a fade-in). Use a small, consistent ink palette: black for headlines and neutral labels, blue for new/updated values or emphasis lines, red for crossed-out old values and alert callouts (circle or underline them by hand), green for a checkmark or positive icon, and one accent color (e.g. orange) reserved for a title underline and the "after" series in any chart. Open each new section with a circled sequential number plus a short handwritten headline at the top-left. Build any data as a simple hand-drawn bar or line chart with a wavy freehand baseline and hand-lettered value labels. Never fully erase the board between sections — let earlier content persist as a faint ghost/watermark behind the new drawing, and only use the eraser tool for small, localized swaps of a single value or word. Keep a small handwritten citation/footer line running continuously in a corner. Score it with a continuous, steady percussive beat with no silent gaps, optionally letting the beat's texture thin briefly at each section change to underline the reveal. Bookend the piece with a matching title-card layout (bold headline + colored underline + short tagline) at both the very start and the very end.

### X30 · 电影预告片

#### X30 电影预告片（Movie trailer）

- 分类：X code-video · code-video
- 适合：下期预告、频道预告，11 段可以试

#### 风格提示词

#### Style: movie trailer

A prestige announcement trailer that reads like a luxury-watch or car-launch teaser borrowed for a tech reveal: an ultra-wide cinematic letterbox holds a near-black, warm vignette sky sprinkled with slow-drifting dust motes, and every idea — a question, then a date, then a run of benchmark numbers, then the product name, then a release date — gets its own held, centered, fully-faded screen. Nothing cuts hard; everything breathes in as a soft bloom of light, holds, and dissolves through black into the next. The mood is confident and expensive rather than energetic: hushed opening, a rhythmic pulse of swelling hits under the numbers, one big flare-and-impact at the name reveal, then a slow decrescendo fade-out.

#### Signature

| Item               | On screen                                                                                                                                                                                                                                                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Background         | Near-black warm umber/brown (~#150B09), soft radial vignette (darker at edges), faint floating dust/particle field (small soft specks, brightest near #FFFAF7) drifting almost imperceptibly                                                                                                    |
| Frame / crop       | The frame letterboxed to an ultra-wide ~2.6:1 window with thick pure-black bars top and bottom, held for the entire runtime                                                                                                                                                                     |
| Palette (hex)      | Near-white warm glow core #FFF9F0 / #FFFAE6 · champagne-gold #FBE6CB / #DDB59B · copper-amber accent #E5AF81 / #E2A882 · bronze divider #9A7562 · muted warm gray (secondary line) #B0A6A5 · dim gray (footer) #807F7D                                                                          |
| Typography         | Two-register serif system: a Western Didone/Times-like serif for big hero numerals and the English wordmark (bold, wide letter-spacing on the wordmark), and a softer Korean serif (myeongjo-style) for sentence lines; small caption/eyebrow words are set in slim, letter-spaced tracked caps |
| Hero-stat template | Every metric screen repeats the same layout: small tracked eyebrow label (amber) → giant glowing serif number/word, centered → thin horizontal bronze rule → one mid-size cream sentence → one smaller muted-gray comparison line beneath it                                                    |
| Glow / flare       | A horizontal lens-flare hairline sits at vertical-center across the full width during bright moments, blooming into a soft radial halo behind hero text; on the biggest reveal the bloom visibly travels across the frame like a light sweep with slight motion blur                            |
| Footer citation    | A small, dim gray source/citation line is anchored bottom-center/bottom-left and persists under nearly every card in the middle section                                                                                                                                                         |
| Composition        | Always dead-center, single column, generous negative space, one statement or one number per screen — never more than a headline + two support lines at once                                                                                                                                     |

#### Direction

Design a static-camera announcement/reveal video in an ultra-wide cinematic letterbox (roughly 2.6:1) inside the frame, with thick permanent black bars top and bottom. Background: a near-black, warm dark-umber vignette sky with a sparse field of soft, slowly drifting dust/light particles — never fully empty, never busy. Build the video as a sequence of fully-centered, single-idea screens (one line of prose, one number, one name, one date) that each fade up from black, hold, and cross-fade back through black into the next — no hard cuts, no camera movement, no wipes. Open quietly with two or three short standalone sentences that build a question or a tension, fading in one at a time over the dust field. Resolve that tension into a bright, glowing reveal (a date, a season, a headline word) lit by a soft radial bloom and a thin horizontal lens-flare hairline across the frame's vertical center. Follow with a rapid-fire run of "hero stat" cards, each using an identical template: a small letter-spaced amber/copper eyebrow label, a giant glowing serif number or word in warm off-white with a soft outer glow, a thin bronze divider rule, one cream-colored sentence of context, and one smaller muted-gray comparison line beneath it — plus a small, dim citation/source line pinned near the bottom that persists across these cards. Give the product/subject name its own dedicated reveal: a wide-tracked serif wordmark (near-white at top of each letter blending to warm gold/champagne at the bottom) that a bright light sweep travels across horizontally before it settles into sharp focus, with a short tracked subtitle beneath it. Close on a final centered card (a release date or availability line, optionally a short list of where/how it's available), then fade the entire frame — including the letterbox bars — uniformly to black. Score it with rhythmic, percussive swells (sharp attack, quick decay) timed to land exactly on each screen change rather than a continuous underscore; keep most hits controlled/warm, reserve one full-spectrum, loudest hit for the name/logo reveal, and taper the loudness down through the closing card so the piece ends in near-silence rather than cutting off. Overall palette: warm near-black background, near-white/cream hero type, copper-amber accents and labels, champagne-gold highlights, muted warm grays for secondary text — a "gilded, hushed-prestige" look rather than a bright, saturated or high-energy one.

### X31 · 数学证明讲课

#### X31 数学证明讲课（Math proof lecture）

- 分类：X code-video · code-video
- 适合：一步步推出结论

#### 风格提示词

#### Style: math proof lecture

A dark, quiet, textbook-like explainer that stages an argument the way a math lecture stages a proof: a title card, a numbered "lemma" per claim, and a closing "therefore" statement with a QED mark. Everything sits on a near-black panel with a faint off-center glow, rendered as flat 2D vector graphics — thin-stroke bar and scatter charts, color-coded equations that build term by term, and small dim citation text in the corner. The mood is restrained and confident rather than flashy: no camera movement, no particle effects, just clean typography and numbers arriving in a steady, metronomic rhythm under a soft ambient pulse.

#### Signature

| Item             | On screen                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Background       | Flat near-black navy (~#0a0b0f) with a faint, slightly off-center radial glow (lighter toward left-of-center, a touch darker in a band on the far right) — subtle, almost imperceptible, never a full gradient                                                                                                                                                                       |
| Palette          | Off-white primary text (~~#c7c7c9); gold/amber for the highlighted subject and positive reveals (~~#fed74b, dot/marker ~#fed74b); cyan/sky-blue for the baseline/reference entity (marker ~#5ac4dc, glass fill ~~#234755); sage green for positive deltas and "better" callouts (~~#8ab679); dusty coral-red for cost or negative values (dashed line ~#ca6f74, glass fill ~#532623) |
| Typography       | A serif display face (Georgia/Playfair-like) for the big title and large numerals; a plain geometric sans (Latin+Hangul mixed) for labels, axis ticks, and body sentences, stepped down in brightness for lower-hierarchy text (title brightest, body mid-gray, footer citation almost invisible dim gray)                                                                           |
| Slide template   | Consistent per-slide anatomy: small serif "series" title top-left, one line of colored subtitle directly under it acting as a step/lemma label (e.g. a numbered "Lemma N." tag in gold), main content centered in the middle of the frame, a single tiny source-citation line in dim gray pinned bottom-left                                                                         |
| Chart idiom      | Thin-outline bar and line charts on faint gridlines: bars are outlined rectangles with a soft vertical glass-gradient fill in the series color, value labels floating just above each mark, brace-and-dashed-line annotations calling out the delta between two marks                                                                                                                |
| Equation staging | Numbers and operators are typeset like a worked proof and build left-to-right in color runs — neutral white/gray for given values, coral for the operation being applied, green for the computed result — with the final result getting a gold-outlined box as a "reveal" frame                                                                                                      |
| Diagram idiom    | XY scatter / quadrant plots with arrow-tipped axes, one colored dot per entity, a directional arrow connecting old→new position, dashed guide lines dropping to each axis, and a faint tinted wash over the "better" quadrant with its own label                                                                                                                                     |
| Open/close marks | Opening title draws on as a hollow outline stroke that then fills solid (like a line being traced before it's colored in), preceded by a single thin drawn stroke/caret; closing slide is a plain "∴ therefore..." statement ending in a small QED box (∎), then the whole frame fades to black                                                                                      |

#### Direction

Design a restrained, textbook-style explainer video: a near-black background (flat, almost no gradient, maybe a whisper of an off-center glow) that stays completely still — no camera movement, only elements fading, drawing on, or growing within a fixed frame. Structure the video like a worked proof: an opening title card whose text draws on as a hollow outline before filling solid, then a sequence of "lemma" slides, each with a small title top-left and a one-line colored subtitle acting as a step label, and a closing "therefore" statement ending in a small QED-style mark before fading to black. Use a disciplined accent-color system on top of off-white body text and dim-gray meta text: one warm color (gold/amber) for the subject being argued for, one cool color (cyan/blue) for the baseline or comparison point, green for positive deltas or "the better outcome," and a dusty red/coral for costs or negative values — apply these consistently across equations, bar charts, and scatter plots. Stage any math or comparison the way a proof is written: numbers and operators typeset in color-coded runs that build left-to-right, with the final result boxed in the highlight color. Prefer minimal, thin-outline data visuals over illustrations — bar charts with soft gradient fills and value labels, XY plots with arrow axes, dashed guide lines, and a directional arrow showing movement from an old value to a new one. Keep a tiny, low-contrast source-citation line pinned in a corner throughout. For sound, use a calm ambient pad with a bright, regular percussive pulse landing on a steady, almost metronomic interval (roughly every bar), occasional soft bass sweeps under transitions, and one clear loud swell near the end that resolves into a synchronized fade to silence and fade to black.
