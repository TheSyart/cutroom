# 1920×1080 Camera Physics, Particle Morphing & Living Apparatus Patterns

Executable parametric choreography for `1920×1080` stages (main content band `y <= 868px` when 16:9 captions are active). Load `#P1` for one-take camera physics & transitions, `#P2` for seeded particle rejection-sampling & glyph morphs, and `#P3` for physical apparatus & conduit patterns.

## Index

- `#P1` One-Take Camera Physics (`camZ`/`camX`, Focal Kick, Impact Shake) & Transitions
- `#P2` Seeded Particle Rejection-Sampling & Glyph Morphing (`B3`/`B6` Contract)
- `#P3` Living Physical Apparatus, `growPath` Conduits & Empty-Slot Drops

### P1 · One-Take Camera Physics (`camZ`/`camX`, Focal Kick, Impact Shake) & Transitions

#### Hold a subject through a zoom or pullback

Choose the part of the subject that carries the action. Set its desired screen path and projected size at the start, handoff and landing. A moving subject can deliberately travel within the frame. Keeping its center fixed during a fall can hide the fall. Give the eye another stationary reference and leave room in the direction of travel.

For a uniform, unrotated 2D camera, with world coordinates in the same units as the stage at unit zoom, use the following helper once per axis. Both screen endpoints use the same stage coordinates. Update the world anchor and its two extents from the current pose, including any deformation. Use the actual image opening after crops, captions and masks.

```js
function trackAxis(world, before, after, origin, from, to, zoom, u, min, max) {
  if (!(zoom > 0) || !(u >= 0 && u <= 1)) throw Error('Invalid camera move')
  const screen = from + (to - from) * u
  const focus = world - (screen - origin) / zoom
  const low = screen - before * zoom
  const high = screen + after * zoom
  return { focus, low, high, fits: low >= min && high <= max }
}
```

Derive the endpoint coordinates from the respective subject poses and cameras using `screen = origin + zoom * (world - focus)`. Ease the screen path with the action. Solve for camera focus at each time, then transform the entire scene together. Separately interpolating focus and zoom can send the subject outside the picture even when both endpoints are safe. Preserve a deliberate exit by checking its intended handoff interval. For perspective, rotation or nonuniform scale, project the subject silhouette through the actual camera and check the resulting bounds and occlusions.

During development, record the first and last affected frame of unintended cropping, full disappearance and text overlap. Recheck the rendered shot at delivery size and normal speed, including any camera catch-up. Check the cause of motion in world space as well. A correct projection can still show unsupported movement. These measurements help locate problems and cannot certify a film's quality.

#### One-take movement examples

Prefer **continuous spatial camera choreography** over isolated static slides:

1. **One-Take `camZ(t)` Tunnel Acceleration -> Brake -> Pullback** (stateless pure function of `t`):
   ```js
   const V0 = 80,
     V1 = 2600
   const z1 = (t) =>
     V0 * t +
     (V1 - V0) * (3 / 3.2) * Math.pow(Math.min(t, 3) / 3, 3.2) +
     V1 * Math.max(0, t - 3)
   const Z5 = z1(5.0),
     zB = Z5 + 780
   function camZ(t) {
     if (t <= 5.0) return z1(t) // warp acceleration
     if (t <= 5.6) {
       const u = (t - 5.0) / 0.6
       return Z5 + 2600 * 0.6 * (u - (u * u) / 2)
     } // hard brake
     if (t <= 8.0) {
       const v = (t - 5.6) / 2.4
       return zB - 2200 * (1 - (1 - v) * (1 - v))
     } // blast pullback
     return zB - 2200 - 120 * (t - 8.0) // gentle drift
   }
   ```
2. **Exponential Focal Kick, Roll & Damped Impact Shake**:
   - Focal kick on passing ring `tk` or impact `tHit`: `f(t) = 900 + sum(260 * Math.exp(-9 * (t - tk))) + (t >= tHit ? 520 * Math.exp(-6 * (t - tHit)) : 0)`.
   - Damped impact shake: `amp = t >= tHit ? 22 * Math.exp(-3.2 * (t - tHit)) : 0`, driven by deterministic sine harmonics `Math.sin(t * 73)` / `Math.cos(t * 59)` (NEVER `Math.random()`).
3. **Continuous 3D Gallery Flight (`camX(t)`)**: Place 5–12 sculptural stations along `x = 0, 20, 42, 66...` in `cm.webgl` (`THREE`) or a `5400px` CSS world, easing smoothly between stations on voiceover timestamps with subtle continuous breathing motion so the frame NEVER freezes dead.
4. **Match Cut**: Scale and center the outgoing hero shape to `width: 180px` at the end of Act N; open Act N+1 (`0–0.25s`) morphing from the exact same center and size.
5. **Titanium Occlusion Wipe**: Sweep a solid brushed-titanium vertical blade across `x: -120 -> 2040` in `0.28s` (`cubic-bezier(0.76, 0, 0.24, 1)`), swapping light/dark environments cleanly behind full occlusion.
6. **Isometric Explode**: Tilt to `rotateX(46deg) rotateZ(-20deg)` and separate footage, motion, and caption strata along `translateZ(-82px / 0 / +108px)`.

### P2 · Seeded Particle Rejection-Sampling & Glyph Morphing (`B3`/`B6` Contract)

Build stateless `N = 3000–5000` particle shape-morphing scenes that seek identically to any `t`:

- **One-Time Seeded Shape Sampling (Startup Only)**: Generate all `N` particle target coordinates ONCE at initialization using `mulberry32(seed)`:
  - Analytical shapes (heart, house, ring, silhouette): rejection-sample `(x, y) ∈ [-1, 1]²` until `N` interior points are collected.
  - Typography / CJK glyph targets: draw bold white glyph onto a `400×400` offscreen canvas once, scan `getImageData` alpha `> 128` pixels, and deterministically sample `N` target points.
- **Stateless Per-Frame Interpolation**: Never carry previous-frame trails or velocity integration in `draw()`. Compute `cycle = Math.floor(t / PER)`, `u = (t % PER) / PER`:
  - `0.00–0.32`: cubic-out gather along curved arc (`arcOffset * Math.sin(Math.PI * p)`) into shape `cycle`;
  - `0.32–0.68`: living micro-breathe hold (`±3px` deterministic trig drift);
  - `0.68–1.00`: outward swirl scatter into shape `cycle + 1`.

### P3 · Living Physical Apparatus, `growPath` Conduits & Empty-Slot Drops

Proven 1080p physical apparatus patterns replacing static bullet cards:

- **Empty-Slot Cartridge Drop**: Render recessed dashed slots (`SLOT 01..04`) at `t = 0s`; drop machined cartridges (`translateY(-44px) -> 0`) on spoken beats and ignite emerald LEDs (`.led.on`).
- **Growing Signal Conduit (`growPath`)**: Trace bezier wires via `stroke-dashoffset` monotonically from origin to target, then convert to flowing dashed signal pulses on arrival.
- **Live 2.5D App + Terminal MCP Arc**: Left dark terminal types a real command character-by-character, fires an emerald/vermilion `growPath` arc into the tilted 2.5D app's Activity Island, and mutates live nodes on impact.
- **Living Mechanical Metaphors**: Barrier gate with impact sparks (access/policy gate), dual sliding airlock + 6-digit OTP stream (verification), true 6-face rotating CSS 3D sandbox cube + triple laser shield (isolation), hydraulic press crushing 5 logs into 1 emerald crystal (`/compact` & memory compression), meshed 3-gear train (multi-agent teamwork), 31-bar 3D aluminum acoustic terrain + overhead claw (filler cleanup), and 10-layer rotating titanium phone + `2.2×` optical loupe (390px mobile QA).
