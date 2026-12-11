# Mechanical 3D, Teardown & Physical Apparatus Style Family

Exploded product teardowns, isometric architecture cutaways, crafted low-poly dioramas, and tangible 3D device metaphors that replace boring bullet-point lists. Load `#M3D1`, `#M3D2`, or `#M3D3`.

## Index

- `#M3D1` Exploded Teardown, Cutaway & Isometric Layers
- `#M3D2` Crafted Low-Poly, Brick & Isometric Diorama
- `#M3D3` Physical 3D Device & Apparatus Metaphors

### M3D1 · Exploded Teardown, Cutaway & Isometric Layers

- **Shared mechanical axis**: Establish one unified orthographic/isometric coordinate system (`rotateX(46deg) rotateZ(-20deg)` or clean side cutaway) and keep every component aligned to the same assembly axis.
- **Choreography**:
  1. Show the assembled intact unit first (`0–0.4s`);
  2. Separate layers along the assembly axis (`translateZ(-82px / 0 / +108px)`) with crisp dashed alignment guides;
  3. Hold settled (`>= 1.2s`) while callout leaders stay anchored to each moved part;
  4. Reassemble cleanly along the exact reverse vector so every port and datum lines up.
- **Material differentiation**: Distinguish adjacent layers via surface finish (matte ceramic, brushed aluminum, smoked glass, emerald laser line) rather than harsh rainbow colors.

### M3D2 · Crafted Low-Poly, Brick & Isometric Diorama

Distilled from low-poly islands, brick toys, and isometric dioramas:

- **Silhouette first**: Define crisp front and 3/4 silhouettes plus a grounded shadow plane. Separate named parts (base, walls, roof, hero prop) so isometric builds stagger cleanly from foundation upward and land with restrained mechanical settle.
- **Engine choice**: Use CSS `preserve-3d` layered extrusions when crisp HTML/SVG labels must interleave with geometry; use Cutroom's native `scene3d` (Three.js) for standalone pure-geometry turntables and voxel/low-poly blocks (`references/craft-3d-and-logos.md#L3`). Never use hand-rolled Canvas2D painter's-algorithm sorting for multi-part 3D.

### M3D3 · Physical 3D Device & Apparatus Metaphors

Proven physical metaphors for software and editorial concepts (prefer over text cards):

- **Rotating 10-Layer Titanium Phone + Optical Loupe**: Extrude a 10-slice `translateZ` phone housing displaying a real `390px` mobile layout preview, gently yaw-oscillating while a `2.2×` circular glass loupe glides across body copy beside 4 green verification LEDs.
- **Laser Gantry Film Cutter + Brass Shield**: Perspective 3D filmstrip on a precision rail; an overhead gantry laser slices out red defect blocks while translucent machined brass shields rise over protected spoken anchors.
- **Safe-Zone Laser Caliper**: Project a crisp emerald horizontal laser ruler across an isometric exploded canvas at the exact subtitle ceiling (`y = 876px` on 16:9) with live pixel readout confirming zero intrusion.
