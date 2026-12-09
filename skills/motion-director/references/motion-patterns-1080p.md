# 16 Native 1920×1080 Motion Patterns

All coordinates target a native `1920×1080` stage (main content band `y <= 868px` when 16:9 captions are active). Load `#P1` for camera & transition cuts (1–6) and `#P2` for physical object, UI, and data metaphors (7–16).

## Index

- `#P1` Camera & Transition Patterns (1–6)
- `#P2` Physical Objects, Live UI & Data Metaphors (7–16)

### P1 · Camera & Transition Patterns (1–6)

1. **Match Cut**: Scale and center the outgoing hero shape to `width: 180px` at the end of Act N; open Act N+1 (`0–0.25s`) morphing from the exact same center and dimension into the new structure.
2. **Occlusion Wipe**: Sweep a solid brushed-titanium vertical blade across `x: -120 -> 2040` in `0.28s` (`cubic-bezier(0.76, 0, 0.24, 1)`), swapping light/dark environments precisely behind full occlusion.
3. **Whip Pan**: Translate a wide continuous-world container horizontally by `1700px` in `0.24s` with subtle horizontal stretch/motion-blur cue, landing with a crisp `0.12s` micro-overshoot settle.
4. **Z Push-Through**: Scale the focal window from `1.0 -> 2.8` while fading out as the incoming scene scales `0.86 -> 1.0`, ideal for diving from high-level architecture into live product UI.
5. **Continuous Rail Track**: Place 3 stations (`x = 960 / 2660 / 4360`) inside a `5400px` continuous world, glide smoothly on voiceover timestamps, then pull `camScale: 1.0 -> 0.44` into the full-panorama climax.
6. **Isometric Explode**: Tilt a flat composition to `rotateX(46deg) rotateZ(-20deg)` and separate footage, motion, and caption strata along `translateZ(-82px / 0 / +108px)` to reveal system architecture instantly.

### P2 · Physical Objects, Live UI & Data Metaphors (7–16)

7. **3D Sculpted Brand Logo**: 20-layer `translateZ` official SVG extrusion with gentle breathing yaw `rotY = -20 + Math.sin(t * 1.4) * 8` and soft grounded contact shadow.
8. **Empty-Slot Cartridge Drop**: Show 4 recessed dashed slots first; on each spoken beat drop a hardware cartridge from `translateY(-44px)` into its slot and ignite its emerald status LED (`.led.on`).
9. **Growing Signal Conduit (`growPath`)**: Animate bezier paths via `stroke-dashoffset` from origin to target; on arrival, fire a subtle scale pulse + rim highlight on the target and convert the wire to flowing dashed pulses.
10. **Live 2.5D App + Cursor Click**: Tilted 2.5D app window + eased `macCursorSvg` travel + `0.15s` press & `.click-ripple` + synchronized Activity Island status & revision jump.
11. **Terminal-to-Canvas MCP Arc**: Left dark terminal types a real command character-by-character, fires an emerald/vermilion `growPath` arc into the right app's Activity Island, and triggers live canvas node activation.
12. **Acoustic 3D Terrain Pluck**: 33 angled 3D aluminum audio bars undulating with speech; an overhead mechanical claw extracts red filler bars while adjacent healthy bars close the gap smoothly.
13. **Laser Gantry Cut + Brass Shield**: Perspective 3D filmstrip on a precision track; a gantry laser excises red waste ranges while translucent brass shields rise over protected spoken anchors.
14. **Safe-Zone Laser Caliper**: Project a crisp emerald horizontal laser ruler across an exploded canvas at `y = 876px` with live pixel coordinates proving zero caption intrusion.
15. **Rotating 3D Phone + Optical Loupe**: 10-layer extruded titanium phone gently rotating with a live `390px` mobile preview inside, swept by a `2.2×` glass optical loupe and 4 green verification LEDs.
16. **Editorial Tribe Depth Ring**: Parametric hand-drawn SVG characters orbiting a central monolith in split back/front DOM layers using `depthScale` and phase offset for lively crowd depth without clipping.
