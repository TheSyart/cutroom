# Live 2.5D Product UI & Focus Style Family

High-clarity software choreography replacing blurry full-screen screenshots with razor-sharp 2.5D live product interfaces, terminal-to-canvas agent bridges, and restrained focus callouts. Load `#UI1`, `#UI2`, or `#UI3`.

## Index

- `#UI1` 2.5D Live Product Window, Cursor & Spreadsheet Choreography
- `#UI2` Terminal-to-Canvas MCP Arc & Code Execution
- `#UI3` Tactical Telestrator & X-Ray Focus Callout

### UI1 · 2.5D Live Product Window, Cursor & Spreadsheet Choreography

- **Never paste blurry full-screen screenshots**: Rebuild only the relevant UI region as crisp structured HTML/SVG inside a gently tilted 2.5D window (`transform: perspective(1650px) rotateY(-4deg) rotateX(4deg)`), showing real controls (top bar revision counter, dot-grid node canvas, dynamic activity island, bezier links, `@ref` prompt chips, or live data grid cells).
- **Cursor choreography**: Move a crisp `macCursorSvg(x, y, clicking)` along a natural eased curve, pause briefly (`0.12s`) over the real button hotspot, trigger press scale + `.click-ripple`, and immediately mutate the UI state (node lights up, metric updates, row sorts).
- **Spreadsheet / table films**: Highlight one active column/row at a time with bold tabular values (`>= 28px`) and animate row re-ranking via stable row IDs so viewers track which item moved.
- **Audit**: Mute audio and scrub — a viewer must still instantly see what was clicked and what state changed.

### UI2 · Terminal-to-Canvas MCP Arc & Code Execution

- **Split live workspace**: Place a matte dark `.term-window` (crisp monospace prompt, zero fake CRT scanline haze unless intentionally retro) beside the 2.5D application window.
- **Causal beat**: Type the real command/tool call deterministically (`str.slice(0, Math.floor(p * str.length))`), hit Enter, launch a `growPath` emerald or vermilion signal arc straight into the app's Activity Island, then trigger real canvas nodes or timeline updates on impact.
- **Typography**: Keep terminal font `>= 26–30px` at 1080p, maximum 4–6 visible lines (never dump 40 lines of tiny log soup), highlighting the single decisive command or returned metric.

### UI3 · Tactical Telestrator & X-Ray Focus Callout

Distilled from sports telestrators and X-ray reveal callouts (strictly replacing cheap sci-fi neon HUDs):

- **Telestrator annotation**: Draw clean crisp ink/chalk tactical circles, directional movement arrows, and zone highlights over real footage or UI stills; give frame boxes clean breathing padding outside the target so they never hide button labels.
- **X-Ray / Cutaway inspection**: Slide a crisp bounded inspection lens/band across a product window or timeline to expose underlying architecture (e.g., source coordinates, audio waveform, or render layers) and retract cleanly when returning to the main view.
- **Audit**: Every annotation, cursor, and lens mask has an independent ID; labels augment real UI text without replacing it.
