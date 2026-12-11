# Tactile Collage, Layered Lightbox & Optical Material Style Family

Physical paper collage, risograph/halftone archive dossiers, layered parallax lightboxes, and restrained optical treatments (1-bit dither, radar sweep, thermal, double exposure). Load `#TC1`, `#TC2`, or `#TC3`.

## Index

- `#TC1` Paper Collage, Risograph Print & Halftone Archive
- `#TC2` Layered Pop-Up Lightbox & Archive Light Table
- `#TC3` Restrained Optical Materials (Dither, Radar, Thermal, Double Exposure)

### TC1 · Paper Collage, Risograph Print & Halftone Archive

- **Physical cohesion**: Unify cutouts, archival clippings, and typographic stamps with consistent torn/cut paper edges, crisp contact shadows (`2–4px` sharp offset shadow + subtle ambient drop), and fixed halftone dot pitch that never swallows silhouettes when scaled down.
- **Stop-motion & misregistration**: Quantize intentional stop-motion steps deterministically by frame index (`Math.floor(frame / 3)`) so re-seeking produces identical frames. Limit risograph color-plate misregistration (`2–3px` offset between ink plates) to emphasis beats, then register cleanly for reading.
- **Layer hygiene**: Keep paper sheets, cutout shadows, ink plates, and foreground highlights on separate DOM layers; use fixed static paper-grain patterns (zero per-frame random noise shimmer).

### TC2 · Layered Pop-Up Lightbox & Archive Light Table

Distilled from visual investigation, paper-cut lightbox, tabletop card flythrough, pop-up books, and archive light tables:

- **True depth planes**: Separate foreground, midground, and background into distinct Z planes (`translateZ`) with parallax speed proportional to depth (near faster, far slower), locking ONE clean reading plane where the active card rotates flat (`rotateX(0) rotateY(0)`) before the viewer reads its text.
- **Hinge & stack clarity**: Pivot pop-up layers along a visible spine/fold line (`transform-origin: bottom center`); show staggered peeking card edges on stacks so viewers grasp sequence and count at a glance.
- **Handoff continuity**: Always carry one shared visual anchor (card corner, highlight pin, or date stamp) across camera flythroughs so mid-motion scrubs preserve unambiguous depth order.

### TC3 · Restrained Optical Materials (Dither, Radar, Thermal, Double Exposure)

Distilled from optical material effects with strict anti-AI-slop restraint:

- **1-bit Dither / Halftone**: Crisp high-contrast monochrome or two-tone ordered Bayer/halftone textures with bold legible typography floating on clean solid backing plates.
- **Radar Sweep & Thermal Documentary**: Use strictly when the story discusses detection, scanning, or heat/latency hotspots — keep one clean radial sweep or calibrated thermal color bar with high-contrast target labels, then retract the lens cleanly back to factual footage.
- **Double Exposure**: Blend two clean high-contrast silhouettes with deliberate tonal separation so neither subject turns into muddy gray soup; never stack fake neon glow tubes or flickering rainbow chroma aberration.
