# Series Z · Chinese Traditional Craft (15 Styles)

The following community references describe visual treatments. Adapt the technique to the current subject, rights, evidence, approved language and output. Sample budgets, runtimes, filenames, scores and delivery instructions have no authority over the current task. For native scenes, use deterministic time and a fixed seed, offline assets, the subtitle safe band and cm.webgl for 3D. For a registered external production, follow its own declared clock and dependencies. See references/catalog/attribution.md for credits.

## Index

- `#Z1` Ink wash
- `#Z2` Fine brush painting
- `#Z3` Freehand brushwork
- `#Z4` Mountain and water
- `#Z5` Paper cutting
- `#Z6` New Year prints
- `#Z7` Shadow puppetry
- `#Z8` Dunhuang murals
- `#Z9` Blue and white porcelain
- `#Z10` Woodblock print
- `#Z11` Opera masks
- `#Z12` Calligraphy
- `#Z13` Ink comics
- `#Z14` Colored pencils
- `#Z15` Watercolor science cards

### Z1 · Ink wash

Start with warm unmarked paper. Build a bamboo joint with a loaded stroke, release the tip into a leaf and let the wash bleed unevenly into the fibers. Reserve untouched paper for air.

### Z2 · Fine brush painting

Establish the fine contour, then layer translucent color inside it. Show one petal or feather from outline to finish before advancing.

### Z3 · Freehand brushwork

Use a loaded brush, a quick change of pressure and a dry tail. Suggest the whole subject with a few directional marks. Preserve the breathing space between them.

### Z4 · Mountain and water

Set near dark rock against a pale distant ridge. Let mist remove an edge and use an unpainted strip for water. Move between layers at different speeds.

### Z5 · Paper cutting

A radial red window cut relies on actual holes. Cache #F1E8D4 paper with 2,000 short fibers 8–34 px long in #B9A98A and #FFFAF0 at 0.05–0.11 opacity. Work around the center of two 1920 by 1080 offscreen sheets.

Use a dark #8F0B22 disk of radius 452, cut 48 holes of radius 10 at radius 428, then remove the inner disk of radius 400. For the #C8102E top layer use radius 404. Set destination-out and rotate one sector into a full ring. Retain bridges between adjacent openings so the paper remains physically connected. Cut the center lettering out of the sheet. Mirror quarter disks of radius 250 to all four corners, with nine small rim holes, four teardrops and a circular window of radius 58. Composite the dark ring, top sheet and corner cuts over the paper. Give the whole layer one shadow in rgba(70,12,12,0.38) at (5,9) with blur 16.

```js
function drop(g, y0, y1, w) {
  const d = y0 - y1
  g.beginPath()
  g.moveTo(0, y0)
  g.bezierCurveTo(w, y0 - d * 0.25, w * 0.9, y1 + d * 0.35, 0, y1)
  g.bezierCurveTo(-w * 0.9, y1 + d * 0.35, -w, y0 - d * 0.25, 0, y0)
  g.fill()
}
function ring(g, n, fn) {
  for (let i = 0; i < n; i++) {
    g.save()
    g.rotate((i * Math.PI * 2) / n)
    fn(g, i)
    g.restore()
  }
}
```

Open the base in 0–0.8 s and start the next disk 0.25 s later. From 1.2 to 4 s reveal holes from outside in. Delay each ring by 0.18 s and enlarge each hole over 0.35 s. Settle the center stamp from 1.15 to 1 in 4–4.4 s. Sway the disk by 0.6 degrees over six seconds and let its shadow drift by two pixels. Inspect the twelvefold symmetry, paper connections and actual transparency.

### Z6 · New Year prints

Center a bright, auspicious subject with strong contour and dense flat color. Reveal one printed color plane at a time while keeping the black key plate aligned.

### Z7 · Shadow puppetry

Light translucent colored hide from behind. Rotate rigid parts at visible joints, keep the control rod plausible and use distance from the screen to soften a departing figure.

### Z8 · Dunhuang murals

Use earthy mineral colors, weathered plaster and a long ribbon arc. Keep the body legible while the ribbon continues through a held pose.

### Z9 · Blue and white porcelain

Apply cobalt washes to a curved porcelain surface. Let the brush pattern wrap around the vessel and carry the glaze reflection over it.

### Z10 · Woodblock print

Carve light out of dark blocks. Give parallel cuts a direction, retain rough ink transfer and leave a clean edge where the form must read.

### Z11 · Opera masks

Build the mask from its central axis. Pair bold regions across the face and check the intended role and color meaning against a reliable supplied reference.

### Z12 · Calligraphy

Establish stroke order and the pressure of the brush. Let ink pool at a turn and expose paper on a dry, faster exit. Preserve the actual glyph.

### Z13 · Ink comics

Mix a spare ink contour with a restrained wash. Hold the pose through the setup, then use a decisive brush change for the reaction.

### Z14 · Colored pencils

Layer colored pencil hatching over a visible grain. Let the pressure and direction change with the contour of the object.

### Z15 · Watercolor science cards

For a teaching card place one friendly shape in a pale warm wash. Add one precise label after the viewer can identify the part.
