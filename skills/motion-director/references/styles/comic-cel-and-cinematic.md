# Hero Comic, Cel Line-Boil & Cinematic Depth Style Family

High-impact visual storytelling for energetic turnarounds, narrative hooks, expressive hand-drawn warmth, and atmospheric cinema. Load `#CC1`, `#CC2`, or `#CC3`.

## Index

- `#CC1` Hero Comic Slanted Panels, Ben-Day Halftone & Page-Flip Transitions
- `#CC2` Cel Animation & Deterministic 12fps Seeded Line Boil
- `#CC3` Cinematic One-Point Perspective, Atmospheric Fog & Wet Reflections

### CC1 · Hero Comic Slanted Panels, Ben-Day Halftone & Page-Flip Transitions

Bold print comic energy with strict readability discipline:

- **Locked Print Palette**: Newsprint `#F4ECD6`, thick ink `#141414`, comic red `#E23B2E`, narration yellow `#FFD43B`, cobalt `#2A6FDB`, cyan `#59C3E8`. Put brand/topic color strictly on the title slab or hero focal shape.
- **7 Signature Structural Elements**:
  1. Slanted action panels with thick `6–8px` ink borders and crisp white gutters on cached newsprint grain;
  2. Offscreen-cached Ben-Day halftone dot patterns for shading/skies (fixed pitch — never moiré-shimmering);
  3. Uppercase yellow narration boxes (`border: 3px solid #141414; box-shadow: 5px 5px 0 #141414`);
  4. Speech/thought balloons with clean ink tails and `>= 30px` legible lettering;
  5. Impact burst callouts (`BOOM!`, `CRACK!`, `2X!`) triggered strictly on vocal punch beats;
  6. Radial focus speed-lines strictly behind the focal silhouette (never crossing text);
  7. **Page-flip transitions**: Open under a bold red title slab as pages flip past (`rotateY(0 -> -180deg)` with `transform-origin: left center` and `backface-visibility: hidden`), turning pages cleanly between narrative beats.

### CC2 · Cel Animation & Deterministic 12fps Seeded Line Boil

Tactile hand-drawn frame-by-frame warmth without chaotic flicker:

- **12fps Quantized Line Boil**: Compute a discrete boil step `const boilStep = Math.floor(frame / 2.5)` (or `Math.floor(t * 12)`) and perturb SVG/Canvas polygon control points by `±1.8–2.6px` using a deterministic hash `hash2d(pointIndex, boilStep)` (NEVER `Math.random()`). Every re-seek to the same `frame` yields identical hand-drawn micro-wobble.
- **Variable-Width Ink & Two-Tone Cel Shading**: Separate flat matte base fills, hard-edged shadow shapes (zero soft airbrush blur), and crisp dark ink outlines with tapered stroke weights.
- **Timing Discipline**: Animate key poses on twos (`12–15fps` stepped ease) with clear **Anticipation -> Smear/Action -> Overshoot -> Settle**, holding key readable diagrams/titles steady while subtle boil keeps the frame alive.

### CC3 · Cinematic One-Point Perspective, Atmospheric Fog & Wet Reflections

High-craft atmospheric cinema (strictly replacing cheap flat neon glow cards):

- **Fixed Painting Rules**: Zero cartoonish black outlines; build depth via **one-point vanishing perspective** (`vp = (960, 480)`), foreground dark framing silhouettes (closed shutters, pillars, window mullions), cool teal/slate atmospheric fog intensifying exponentially with distance `fog = 1 - Math.exp(-depth * k)`, and one warm vanishing-point key light (`#FF8C42`) contrasting cool ambient shadow (`#0D2430`).
- **Wet-Ground Ripple Reflections**: Vertically mirror key light sources and vertical signage onto the lower half of the canvas, stretch vertically (`scaleY: 1.4`), attenuate alpha with distance, and apply deterministic horizontal sine-wave slices (`dx = Math.sin(y * 0.14 + t * 5.2) * (2.5 + depth * 4)`) to simulate rain-rippled asphalt.
- **Clean Typography Integration**: Float editorial titles in high-contrast negative sky/mist space or grounded architectural lightboxes — never muddy glowing text over busy reflections.
