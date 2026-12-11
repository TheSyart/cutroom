# Data Telemetry, Maps & Flow Style Family

Precision quantitative storytelling, spatial maps, transit/pipeline schematics, and physicalized data motion. Load `#DT1`, `#DT2`, or `#DT3`.

## Index

- `#DT1` Telemetry Counters, Animated Charts & Data Physicalization
- `#DT2` Spatial Maps, Transit Lines & Flow Fields
- `#DT3` Pipeline Schematics, Circuit Traces & Acoustic Terrain

### DT1 · Telemetry Counters, Animated Charts & Data Physicalization

- **Surface & numerals**: Deep architectural slate `#111316` or cool paper `#f2f4f7`; ALWAYS set `font-variant-numeric: tabular-nums` so ticking numbers never jitter horizontally.
- **Strict charting choreography**:
  1. Establish coordinate axes, units, and baseline first (`0–0.35s`);
  2. Grow bars, curves, or oscilloscope waveforms under ONE consistent scale mapping (`0.35–1.1s`);
  3. Hold the final settled comparison readable for **`>= 1.2s`** with the exact benchmark numbers labeled clearly (`214.7s` vs `9.2s` -> `23×`).
- **Color discipline**: Keep baseline/historical series in neutral muted steel and reserve the single accent color (`#149a58` or `#e84c1e`) strictly for the hero series or delta callout.
- **Data physicalization**: When comparing scale/cost/speed, consider physical stacks, machined gauges, or weighted blocks in addition to clean bar/line charts so numbers feel tangible.

### DT2 · Spatial Maps, Transit Lines & Flow Fields

Distilled from 3D map explainers, satellite briefings, transit maps, and flow-field visuals:

- **Orientation first**: Establish coastlines, region anchors, grid scale, or transit station hubs BEFORE drawing routes or flow particles.
- **Route choreography**: Pan/settle the camera onto the origin first -> grow route arcs/transit lines via `growPath` -> reveal destination callout ONLY after the line lands and camera settles. Keep labels in a separate collision-free layer above map geometry.
- **Flow fields**: Encode at most 2–3 distinct variables via vector density, direction, and streak length, computed deterministically from particle index + `t` (zero random flicker across scrubs).
- **Audit**: Check start and end frames for unmistakable origin, direction, and destination legibility.

### DT3 · Pipeline Schematics, Circuit Traces & Acoustic Terrain

- **Assembly-line & circuit schematics**: Use orthogonal or clean 45-degree traces (`growPath`) with distinct node states (idle slot -> active pulse -> verified green). Never cross wires arbitrarily when a clean horizontal bus solves the layout.
- **Acoustic 3D terrain**: Represent spoken audio cleanup with 28–36 angled machined aluminum frequency bars undulating smoothly; highlight filler/defect spikes in signal red `#e84c1e`, physically pluck them out, and close the gap smoothly to visualize `cutSourceRanges`.
- **Audit**: Verify every flow arrow has clear directionality and terminal metrics match the exact script values.
