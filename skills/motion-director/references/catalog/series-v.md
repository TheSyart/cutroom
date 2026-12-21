# Series V · MG Motion Graphics Styles (15 Styles)

The following community references describe visual treatments. Adapt the technique to the current subject, rights, evidence, approved language and output. Sample budgets, runtimes, filenames, scores and delivery instructions have no authority over the current task. For native scenes, use deterministic time and a fixed seed, offline assets, the subtitle safe band and cm.webgl for 3D. For a registered external production, follow its own declared clock and dependencies. See references/catalog/attribution.md for credits.

## Index

- `#V1` Hand-drawn line boil
- `#V2` Isometric layers
- `#V3` Flat vectors
- `#V4` Line art
- `#V5` 3D rendering
- `#V6` Morphing
- `#V7` Sticker explanation
- `#V8` Cyberpunk interface
- `#V9` Cutout collage
- `#V10` Aurora and frosted glass
- `#V11` Bauhaus geometry
- `#V12` Synthwave and VHS
- `#V13` Pixel art
- `#V14` Liquid motion
- `#V15` Variety show lettering

### V1 · Hand-drawn line boil

At 24 fps expose each drawing twice. Move to single frames for the strike and triples on a rest. Cycle three or four redrawn contours. Use just one smear at 150–300% length, then let drawn sparks complete the action. Multiply paper grain at 10–15%.

#### Possible production method

HTML Canvas2D: custom variable-width brush renderer (centreline + pressure → outline polygon), boil = 3–4 jitter variants cycled every 2 frames; paper texture multiply

#### Example

Hand-made frame-by-frame magic, Buck/Giant-Ant hybrid (clean shapes + hand-drawn cel FX), animated on 2s at 24 fps.

- Warm paper ground; ink linework that BOILS (lines redrawn with slight variation every 2 frames); fills slightly off-register like hand colouring.
- Story: a matchstick strikes (SMEAR frame, on 1s for the fast action) → a flame spirit character jumps out, anticipation + squash, dances (on 2s) → it bursts into cel FX: smoke puffs curling, sparks, star bursts, speed lines → the FX re-form into hand-lettered title (e.g. "HAND MADE" or Craft) that keeps boiling on a 1s hold (on 3s for the hold).
- Palette 3–4 colours: ink black, tomato red, sunny yellow, cream paper; paper grain multiply 10–15%.
  Sound: playful jazzy pizzicato/xylophone bed + cartoon SFX: strike, fwoosh, pop, poof, sparkle — synced to the frame.

### V2 · Isometric layers

Use a true orthographic isometric camera or scale, skew and rotate flat artwork consistently. Sort by ground depth. Place the footprint before growing each wall. Move the whole field without accidentally changing its projection.

#### Possible production method

HTML: Three.js OrthographicCamera at true isometric angle + soft shadows + AO (three/addons postprocessing), or SVG with SSR matrix faces

#### Example

An isometric miniature city / data campus that builds itself — the School-of-Motion isometric mograph showpiece.

- True isometric camera (orthographic, 35.264° elevation, 45° azimuth), no perspective, pastel studio palette (lavender ground, mint, peach, sky blue, white) with soft shadows + ambient occlusion so it reads like a premium Dribbble/Behance hero.
- 0–2s: ground tiles flip/drop in as a wave from the centre (tiny bounce each);
- 2–5s: buildings GROW — base lands, walls scaleY from 0 with overshoot, roof caps 2–3 frames later; trees pop; windows light up in sequence;
- 5–8s: life — cars loop along roads, a little train, drones carrying packets, glowing data streams pulse between buildings, a wind turbine spins; camera does parallel slides (no rotation) with 1 : 0.8 : 0.6 parallax layers (foreground clouds);
- 8–10s: pull back to reveal the whole island floating in a pastel void; title card set ON the isometric plane (text skewed into iso space) e.g. "SMART CITY OS".
  Sound: bright plucky tech melody (FM marimba/pluck), soft clicks/pops for every tile/building landing, airy whoosh on the pull-back.

### V3 · Flat vectors

Use vector paths with a clear silhouette. Overlap arrivals by a few frames, overshoot once and let smaller attached parts settle last. Retain the direction of motion across the transition.

#### Possible production method

HTML: SVG + GSAP (CustomEase/CustomBounce/MorphSVG); motion blur mb=4 for fast moves

#### Example

One-continuous-shot brand explainer, the canonical Motion-Ocean/Google-explainer form, pushed to showreel polish.

- 0.0–1.2s HOOK: empty bold color field; a single saturated circle drops in with the three-phase anticipation → stretch → squash → overshoot → settle. Immediately readable craft.
- 1.2–3.0s: the circle becomes the sun; a flat city pops up building-by-building with 2–4 frame stagger (each with its own mini overshoot), clouds slide, birds flap.
- 3.0–5.5s: camera pushes into one window → a geometric character at a desk (limb rig with anchor rotations, head bob, blink) reacts; phone pings.
- 5.5–8.0s: the notification bubble expands to fill the frame as a SHAPE WIPE transition; inside, icons burst in a choreographed rhythm (bar chart grows, check mark draws, heart pops, coin flips).
- 8.0–10.0s: element-driven transition — everything collapses/flies into a logo lockup for an invented brand (e.g. "Popwise") + tagline, elastic settle, 1s hold with micro-motion.
  Rules: one hero moves at a time; squash&stretch ~10%; secondary action & follow-through; element-driven transitions (an object flies out and carries the cut); strictly flat (no gradients), bold 5–6 color palette (e.g. ultramarine #2B2BFF, coral #FF5A4E, sunflower #FFC62B, mint #2EE6A8, cream #FFF6E9, ink #151433).
  Sound: upbeat future-bass/pop ~120 BPM; pop/boing/whoosh on each entry, synced to the frame.

### V4 · Line art

Measure each path and reveal it by dash offset. Match the pen tip to length traveled. Use round ends and prevent a connecting line from crossing the silhouette of the next subject.

#### Possible production method

HTML: SVG paths + stroke-dashoffset (getTotalLength) + GSAP; a virtual camera that follows the pen tip

#### Example

One-line narrative for a luxury / architecture brand — the whole film is ONE continuous line.

- Deep midnight ground (#0B1320 or near-black) + a single champagne-gold line (#E9D7A5), constant ~3px, round caps, a softly glowing pen tip that leads the draw.
- Story (continuous path, the tail of each figure is the start of the next): a seed → sprouts into a sapling → branches become the structural lines of a building → the building outline extends into a skyline/horizon → the horizon line lifts and loops into a monogram logo → LINE-TO-FILL moment (logo fills with gold from its anchor) → thin letter-spaced serif wordmark (e.g. "ATELIER LINEA") fades up.
- Draw speed eases into corners (cubic-bezier(0.65,0,0.35,1)); the virtual camera drifts/pushes to keep the tip in frame, then dollies out at the end to reveal the whole drawing composed as a poster; older line segments dim to ~35% as the camera moves on.
  Sound: minimal felt piano + soft string swell; a pen-on-paper whisper whose loudness follows tip speed; delicate chime on the fill.

### V5 · 3D rendering

Light real geometry with broad area sources, a rim and soft contact shadows. Vary roughness and subsurface response by material. Use a long deceleration so the highlight continues to describe the final form.

#### Possible production method

Blender 5.1.2 CLI (bpy script → Cycles on Metal GPU with OIDN denoise, or EEVEE if it holds quality) → PNG sequence → ffmpeg; optional HTML overlay pass for typography

#### Example

The C4D/Octane pastel product-ident look (Maxon demo-reel vibe): soft candy materials, cloner arrays, physics-feel motion.

- Pastel studio: infinite cyc backdrop, big soft area lights + HDRI (see /assets/hdri), shallow DOF (f/1.8 feel), 24 fps, real motion blur.
- A MoGraph-style cloner field (geometry-nodes grid of glossy rounded pills/spheres) ripples with an effector wave; a hero object — inflated/bevelled 3D wordmark (e.g. "SOFT" or an invented brand) or a glossy jelly logo — drops in, squash-and-stretch jiggle (damped spring), collides with and displaces the cloner field.
- Material trio: SSS gummy (candy pink / peach), glossy plastic (cream / lilac), frosted glass or chrome accent — with AO, soft reflections, subtle subsurface glow.
- Camera: long-tail ease (80% of the move in the first 20%), ends on a clean hero composition held ~1s.
  Sound: ASMR-satisfying soft thuds, squishes, bubbly pops, airy cinematic pad; hits frame-synced to impacts.

### V6 · Morphing

Match point count, winding and starting anchors. Collapse a difficult pair to a simpler intermediate silhouette. Pass fastest through the center and add 10–15% stretch along the direction of travel.

#### Possible production method

HTML: SVG + flubber or GSAP MorphSVGPlugin (tune shapeIndex), color-field wipes

#### Example

Apple-keynote-grade morph chain: one hero shape continuously becomes 6–8 meaningful icons, on the beat.

- Chain example: coffee cup → (circle) → sun → sunset over sea → gull → paper plane → location pin → heart → invented brand logo "morphe" with wordmark.
- Every A→B goes through a simple intermediate (circle/capsule) with rotation and 10–15% squash&stretch; sub-parts morph in sync (steam → sun rays → waves).
- Background color fields change with each morph (clean color-block wipes); ease cubic-bezier(0.7,0,0.3,1), 3-frame cushions at start/end; no knotting/tangling ever (check every morph mid-point stills).
  Sound: rhythmic plucky arpeggio; a pitched whoosh per morph landing on the beat.

### V7 · Sticker explanation

Separate each object from its background. Lay the pieces out in one large coordinate space, pan to each spoken comparison and bind numbers to evidence. Keep photographs distinguishable from diagrams.

#### Possible production method

HTML: one huge canvas (e.g. 6000×3000 px) with a camera transform (long eases), SVG charts, photo stickers with 10px white outline

#### Example

The PaperClip-style knowledge-video look: sticker-ized photos + flat icons + precise charts on a giant canvas with continuous camera moves.

- Topic (write your own tight copy), e.g. .
- Calm blue-grey/off-white canvas (#E9EEF2 + slate), 2–3 colours + one accent (e.g. #FF5A36); equal-weight sans typography, strict alignment.
- One continuous camera path: sticker phone photo (white 10px outline, soft shadow) → exploded-parts stickers with leader-line labels → periodic-table grid where element tiles light up → bar chart grows with count-up "70+" → world map with supply routes drawing → pull out to a bold typographic title card in the PaperClip manner (heavy sans, huge number, small caption).
- Every beat introduces a new visual element; charts are exact (bars to scale, numbers consistent).
  Sound: clean tech-explainer bed, UI clicks, ticking during count-up, soft whoosh on camera moves.

### V8 · Cyberpunk interface

Trace linework in sequence. Mask a conic sweep with a circular clip. Close the four brackets onto a real target and settle the readout before the eye arrives. Keep decorative digits out of measured data.

#### Possible production method

HTML: SVG/Canvas FUI layers + Three.js wireframe hologram; seeded random data; glow/scanline post pass

#### Example

Cyberpunk HUD / FUI, film-UI grade (Territory Studio-level density & restraint).

- Deep teal-black; cyan #00E5FF linework with orange/red #FF6A00 alert state; hex grid, concentric rotating rings with ticks, radar sweep (conic) with blips, data columns (monospace numbers rolling 3–5 frames then settling), typewriter status lines with cursor, sparkline graphs, a central Three.js wireframe hologram (globe or drone) with scanlines.
- Layered build-up: lines draw on in hierarchical staggered order → data comes alive → a target is found → lock brackets snap 1.4 → 1.0 (fast-out slow-in) → everything flips to alert orange with 'TARGET LOCKED / Target acquired', coordinates "N31°14′ E121°29′".
- Glow, slight chromatic aberration, scanlines, restrained micro-glitches.
  Sound: darksynth pulse + HUD beeps, scan sweeps, ascending lock-on tone, alarm on lock.

### V9 · Cutout collage

Prepare individual paper cutouts with plausible shoulder, elbow and jaw pivots. Hold figure drawings at twelve exposures per second, vary the torn edges and keep paper grain stationary on its own sheet.

#### Possible production method

HTML: DOM/Canvas with PNG cutouts from /assets/images (rembg), SVG/CSS white-edge + halftone filters; stepped 12 fps (render 30 fps, hold motion on 12 fps grid)

#### Example

Surreal Dada/Monty-Python cutout collage in a modern editorial magazine finish.

- Newsprint/kraft paper ground; a public-domain Victorian portrait cutout with rough white scissor edge + halftone; the top of the head FLIPS OPEN like a lid (Terry Gilliam homage) revealing deep space (NASA PD imagery) from which flowers, birds, planets, pointing hands and a vintage rocket spill out.
- Jaw/mouth on a separate cut flaps with the sound; hands slap elements onto the page; torn-paper strips; bold constructivist red/black diagonal typography (e.g. "THE MIND IS A COLLAGE" / A new idea).
- Motion on 12 fps (even 6 fps for some holds) with ±2px hand-placement jitter; paper-flip / torn-paper transition to the end card.
  Sound: vinyl crackle, jazzy boom-bap bed, paper rustles, scissors snips, slaps and a comic 'pop' when the lid opens.

### V10 · Aurora and frosted glass

Deform a broad field of two or three adjacent colors. Use local blur, a thin highlight and edge refraction for glass. Layer a little noise over smooth gradients to suppress banding. Read the copy against the brightest frame.

#### Possible production method

HTML WebGL: aurora mesh-gradient shader + glass refraction (SDF lens, chromatic dispersion) + DOM/CSS backdrop-filter glass cards

#### Example

2025–26 AI-product-launch aesthetic: slow, translucent, expensive.

- Deep indigo-black base; 4–5 aurora blobs (violet/blue/cyan/magenta, adjacent hues only) drifting on bezier paths, blending into a mesh gradient, 3–5% noise dithering (no banding).
- Frosted glass cards (backdrop blur ~30px, 5–10% white fill, 1px 30% white inner highlight, large radius) float in with parallax depth and slight 3D tilt; micro-UI inside (chat bubble, voice waveform, toggles) animates with opacity + 8px rise.
- WOW: a Liquid-Glass lens (true refraction, chromatic dispersion on the rim, specular edge) glides across and magnifies the aurora and the cards.
- Title (invented product, e.g. "Aurora — think in light") in a light elegant sans; sine/breathing easing everywhere; nothing fast.
  Sound: ambient cinematic pad, soft shimmer, very subtle UI ticks.

### V11 · Bauhaus geometry

Restrict pivots to the grid, center or corner of each geometric shape. Use clean ease-in-out curves and let each accented movement finish before the next group responds.

#### Possible production method

HTML: SVG/Canvas + GSAP on a strict modular grid, beat grid at 120 BPM

#### Example

Bauhaus 1919 kinetic poster — mechanical, rational, musical.

- Cream paper (#F1E9DA), primaries red #E03C31, yellow #F2B705, blue #1E4FA3, black #111; strict modular grid (e.g. 240px modules); every move is an integer number of modules; every landing on a grid line.
- 120 BPM (0.5 s/beat): each beat a module acts — quarter circles rotate 90° about a corner pivot, semicircles slide one module, triangles flip, squares split; rotation pivots alternate (own centre / corner / frame centre).
- 0–2s grid lines draw & the first red circle lands; 2–6s the composition assembles into a Kandinsky/Bauhaus poster; 6–8s phase-shifted cascade wave across the grid on the drop; 8–10s freeze into a perfect poster with Swiss typography: "BAUHAUS" set vertically in heavy geometric sans + small caps "FORM · FARBE · FUNKTION".
- Easing: power2.inOut or linear — NO overshoot; subtle paper tooth + slight print misregistration allowed.
  Sound: minimal techno/click — each flip = a pitched click/blip, kick on quarters.

### V12 · Synthwave and VHS

Drive a perspective grid toward the horizon below a striped sun. Limit channel split, tracking errors and scan lines to a separate aging pass. Keep the highlight bands on the chrome type legible.

#### Possible production method

HTML WebGL (perspective grid, sun, mountains shader) + canvas chrome text + CSS/SVG glow; VHS pass

#### Example

The quintessential 80s synthwave title sequence.

- Starry night, striped retro sun (horizontal band cut-outs, magenta→orange→yellow), wireframe mountains, palm silhouettes, neon magenta/cyan perspective grid rushing toward the camera.
- 0–1s: VHS tracking noise + 'PLAY ▶' OSD; 1–4s: camera flies low over the grid, sun rises; 4–6s: CHROME title (e.g. "NEON DRIVE", multi-stop metallic gradient, bevel highlight, star glint sweeping across) SLAMS in with a lens flare; 6–7.5s: pink neon script word (e.g. "Midnight") writes on like a neon tube with flicker; 7.5–10s: sustained ride, subtle VHS chroma bleed/scanlines, end on the hero frame.
- Double glow (tight ~4px + wide ~30px), deep purple sky gradient.
  Sound: synthwave — gated-reverb snare, arpeggiated saw bass, lush pads, big chord + crash on the title slam.

### V13 · Pixel art

Render at 320 by 180, scale with nearest-neighbor sampling and snap to whole pixels. Step the sprites, then scroll three distinct depth planes at different speeds. Check landmarks through the loop.

#### Possible production method

HTML Canvas at 320×180 internal resolution, integer-scaled ×6 with nearest-neighbour; sprites authored as pixel arrays in code; limited palette

#### Example

A retro side-scroller title/attract sequence.

- Internal 320×180, ×6 nearest-neighbour; limited palette (PICO-8-like 16–32 colours) with dithered sky gradient; 3–4 parallax layers (sky, far mountains, mid forest/city, near ground tiles) moving by whole pixels.
- Hero sprite (hand-authored 16×16–24×24, 6–8 frame run cycle at ~10–12 fps) runs, jumps, collects coins (sparkle), bops a slime; the palette shifts day → sunset; a treasure chest opens with a light burst.
- Dialogue box with pixel CJK font typing ; chunky pixel logo "PIXEL QUEST" drops in with shine sweep; optional CRT pass (scanlines, slight barrel, phosphor glow) that doesn't blur pixels into mush.
- Strictly: nearest-neighbour, integer pixel positions, stepped timing (no smooth easing on sprites).
  Sound: chiptune (pulse lead, triangle bass, noise drums) + jump/coin/chest SFX.

### V14 · Liquid motion

Join distance fields with a smooth minimum. Stretch a neck between masses, break it cleanly and let the small remaining drops recoil. Start quickly and preserve a slow settle after the main form clears.

#### Possible production method

HTML WebGL2 fragment shader: 2D SDF metaballs (smooth-min) + fake 3D lighting from field gradient normals, text SDF for the logo

#### Example

Liquid logo genesis — glossy, organic, high energy.

- Deep plum ground; glossy candy liquid (hot orange → pink → violet) with specular highlights and fresnel rim so it reads like thick 3D liquid, not flat blobs.
- 0–2s: droplets fall and splash with squash on landing; 2–4s: blobs merge via metaball fusion — stretched necks, snap, 2–3 frame rebound; secondary droplets follow 2–3 frames late;
- 4–6s: a big liquid wave floods across the frame as a transition (wavy front with 3–5 phase-offset bulges);
- 6–8.5s: the liquid coalesces into a wordmark (e.g. "FLUX") — text SDF blended with the metaballs;
- 8.5–10s: a last drip falls from the logo and ripples; hold.
  Ease: flung, never uniform (cubic-bezier(0.22,1,0.36,1)).
  Sound: bubbly gloops, pour, splash, drip, deep bass swell under a glossy synth bed.

### V15 · Variety show lettering

Build the caption from fill, outline and offset shadow. Match the shape to the reaction. Hit a brief overshoot on the joke or sound cue and settle away from the face, hands and spoken subtitles.

#### Possible production method

HTML DOM/SVG: multi-layer text-stroke expressive type components + spring pops + SVG burst/sweat/sparkle decorations over a pet-vlog footage layer (CC0 photos with Ken Burns + handheld shake + punch-ins)

#### Example

Variety typography in its native habitat — reactive captions over a pet vlog.

- Base layer that feels like footage: CC0/PD cat or dog photos from /assets/images with slow Ken Burns, subtle handheld shake, snap punch-in zooms on 'moments' (you may also build a stylised scene if photos look weak).
- expressive type moments synced to beats: title "Daily delight" (fill gradient + thick white stroke + coloured outer stroke + drop shadow, rounded heavy font), "???" bouncing question marks, "Surprise!!" inside a radial impact frame with speed lines + rays flash, "(whisper)" small aside, "amazing" with sparkles, sweat drops, a "Cat approved" stamp.
- Motion: pop 0 → 1.15 → 1.0 in ~8 frames, per-character bounce with 2-frame stagger, slight rotation, gentle wiggle while holding; appear 2–3 frames after the audio/visual moment. High-saturation pink/yellow/cyan with white strokes.
  Sound: bouncy variety-show bed (pizzicato/bass/claps) + boing, pop, ding, slide whistle, record scratch on '???'.
