# Progressive Reveals, Live 2.5D UI & Physical Apparatus Craft

Four proven visual-storytelling techniques that permanently eliminate static PowerPoint card walls. Load `#U1`–`#U4` on demand.

## Index

- `#U1` Progressive Conduit (`growPath`) & Empty-Slot Cartridge Drop
- `#U2` Live 2.5D Product Window & Cursor Choreography
- `#U3` Continuous Pan & Zoom World Camera Matrix
- `#U4` 3D Physical Apparatus Metaphor Table

### U1 · Progressive Conduit (`growPath`) & Empty-Slot Cartridge Drop

Never reveal diagrams and arrows all at once — grow each path monotonically with `p ∈ [0, 1]`, then transition to an animated signal pulse once connected:

```js
function growPath(d, len, p, stroke = '#149a58', width = 3, dashFlow = 0) {
  const clamped = Math.max(0, Math.min(1, p))
  if (clamped <= 0.001) return ''
  if (clamped < 0.999) {
    const offset = (len * (1 - clamped)).toFixed(1)
    return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${offset}" />`
  }
  return (
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" opacity="0.32" />` +
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-dasharray="12 10" stroke-dashoffset="${(-dashFlow).toFixed(1)}" />`
  )
}
```

**Anti-card-wall beat sequence**:

1. **`t = 0s`**: Render empty recessed dashed slots (`SLOT 01..04`) to establish spatial expectation.
2. **Spoken beat drops**: As each capability is named, drop its physical hardware cartridge (`translateY(-44px) -> 0`) with crisp settle and light its status LED (`.led.on`).
3. **Connect on seat**: Trigger `growPath` immediately after adjacent modules seat.
4. **Zoom-out bus reveal**: Once all slots lock in, energize the shared bottom bus or pull back to show the full system.

### U2 · Live 2.5D Product Window, Cursor & Clean `sampleCam` Recording Zoom

- **2.5D rebuilt product UI**: Rebuild only the relevant UI slice in crisp HTML/SVG inside a gently tilted 2.5D container (`transform: perspective(1650px) rotateY(-4deg) rotateX(4deg)`). Drive `macCursorSvg(x, y, clicking)` along an eased trajectory to the target button, fire `.click-ripple` on press, and mutate live UI state synchronously.
- **External MCP orchestration**: Position a dark `.term-window` beside the 2.5D app, type the real command character-by-character, shoot a `growPath` signal arc into the app's Activity Island, and illuminate canvas nodes on impact.
- **Real screen recordings (Zero Callout Boxes)**: Never draw red highlight boxes or dark masks over real desktop/mobile recordings; keep footage 100% clean and apply edge-clamped Screen Studio smooth zoom/pan (`addCameraClip` or `sampleCam`, `references/styles/live-ui-product.md#UI3`) verifying paired label + button visibility on actual inspected frames.

### U3 · Continuous Pan & Zoom World Camera Matrix

When presenting 3 sequential peers (e.g., 3 model altars or 3 workflow stages), avoid hard-cutting 3 isolated slides:

- Build one wide continuous world (`width: 5400px`) placing stops at `x = 960`, `2660`, `4360`.
- Pan `camX` smoothly across stops synced to voiceover timestamps, then pull `camScale: 1.0 -> 0.44` at the climax so all 3 stations frame together and converge into the centerpiece via `growPath`.
- Transform every overlay callout and convergence anchor from the SAME `(camX, camScale)` matrix so zoom-outs suffer zero drift or clipping. Note: completely offscreen pan stops (`visibleW === 0`) are automatically exempt from Cutroom's `bounds_overflow` audit.

### U4 · 3D Physical Apparatus Metaphor Table

Whenever a script enumerates "4 rules / 4 checks / 3 advantages", replace bullet cards with full-stage physical mechanisms:

| Abstract Concept                         | Banned Slop                            | Recommended 3D Physical Metaphor                                                                                        |
| ---------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Narrative protection & atomic batch cuts | Text card: "Atomic cuts & story guard" | Perspective 3D filmstrip + gantry laser slicing red blocks + rising brass shields locking protected speech              |
| Filler, stutter & dead-air cleanup       | Text card: "Removes ums and pauses"    | 33 angled machined aluminum 3D acoustic bars + overhead steel claw plucking red filler bars & closing gaps              |
| Multi-layer compositing & safe zones     | Text card: "No subtitle overlap"       | Isometric exploded 3-layer stack (`rotateX(46deg) rotateZ(-20deg)`, `translateZ(-82/0/+108px)`) + emerald laser caliper |
| Narrow mobile readability QA             | Text card: "Clear on phones"           | 10-layer extruded rotating titanium phone (live `390px` preview) + `2.2×` optical loupe + 4 green check LEDs            |
