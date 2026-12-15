# Live 2.5D Product UI & Clean Screen-Recording Camera Style Family

High-clarity software choreography: crisp 2.5D live product windows, terminal-to-canvas agent bridges, and zero-box Screen Studio cinema camera zooms on real recordings. Load `#UI1`, `#UI2`, or `#UI3`.

## Index

- `#UI1` 2.5D Live Product Window, Cursor & Spreadsheet Choreography
- `#UI2` Terminal-to-Canvas MCP Arc & Code Execution
- `#UI3` Clean Screen-Recording Cinema Zoom (`sampleCam` & `cameraClips` — Zero Boxes)

### UI1 · 2.5D Live Product Window, Cursor & Spreadsheet Choreography

- **Never paste blurry full-screen screenshots**: Rebuild only the relevant UI region as crisp structured HTML/SVG inside a gently tilted 2.5D window (`transform: perspective(1650px) rotateY(-4deg) rotateX(4deg)`), showing real controls (top bar revision counter, dot-grid node canvas, dynamic activity island, bezier links, `@ref` prompt chips, or live data grid cells).
- **Cursor choreography**: Move a crisp `macCursorSvg(x, y, clicking)` along a natural eased curve, pause briefly (`0.12s`) over the real button hotspot, trigger press scale + `.click-ripple`, and immediately mutate the UI state (node lights up, metric updates, row sorts).
- **Spreadsheet / table films**: Highlight one active column/row at a time with bold tabular values (`>= 28px`) and animate row re-ranking via stable row IDs so viewers track which item moved.
- **Audit**: Mute audio and scrub — a viewer must still instantly see what was clicked and what state changed.

### UI2 · Terminal-to-Canvas MCP Arc & Code Execution

- **Split live workspace**: Place a matte dark `.term-window` (crisp monospace prompt, zero fake CRT scanline haze unless intentionally retro) beside the 2.5D application window.
- **Causal beat**: Type the real command/tool call deterministically (`str.slice(0, Math.floor(p * str.length))`), hit Enter, launch a `growPath` emerald or vermilion signal arc straight into the app's Activity Island, then trigger real canvas nodes or timeline updates on impact.
- **Typography**: Keep terminal font `>= 26–30px` at 1080p, maximum 4–6 visible lines (never dump 40 lines of tiny log soup), highlighting the single decisive command or returned metric.

### UI3 · Clean Screen-Recording Cinema Zoom (`sampleCam` & `cameraClips` — Zero Boxes)

Battle-tested Screen Studio standard replacing error-prone red callout boxes and dark masks over real desktop/mobile recordings:

- **Strict Zero-Box / Zero-Mask Rule**: NEVER draw red highlight rectangles, dark spotlight masks, or floating text arrows over live screen recordings (they constantly misalign when UI scrolls or resolutions vary and clutter the real product). Keep the recording 100% crisp and unobstructed.
- **Edge-Clamped Smooth Camera Zoom (`sampleCam` / `addCameraClip`)**:
  - Use Cutroom native `addCameraClip` (`video_edit_apply`) on real video clips, or in a source animation apply edge-clamped zoom/pan `sampleCam(absT, keyframes)` so the scaled frame NEVER leaks black margins:
    ```js
    const maxTx = ((zoom - 1) * W) / 2,
      maxTy = ((zoom - 1) * H) / 2
    const tx = clamp((0.5 - focusX) * W * zoom, -maxTx, maxTx)
    const ty = clamp((0.5 - focusY) * H * zoom, -maxTy, maxTy)
    ```
  - **Paired-Control Framing Check**: When zooming onto a setting row (e.g. left label `Google One` + right button `Manage`), calibrate `zoom` (`1.35×–2.1×`) and `(focusX, focusY)` by inspecting actual key frames (`video_inspect_frames`) so BOTH the identifying label and the clicked button remain clearly inside the viewport together.
- **Optional X-Ray Cutaway**: Only when explaining internal system architecture (not clicking real UI), slide a clean bounded cutaway band to reveal underlying coordinates/waveforms and retract cleanly.
