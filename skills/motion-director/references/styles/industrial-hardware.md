# Industrial Hardware Style Family

Tactile Braun / Dieter Rams / Teenage Engineering industrial design translated into deterministic HTML/CSS/SVG motion. Best for AI products, hardware teardowns, developer platforms, and architecture explainers. Load `#IH1`, `#IH2`, or `#IH3`.

## Index

- `#IH1` Braun Ceramic, Obsidian & Titanium Hardware System
- `#IH2` Clean Minimal Light & Glass Product Render
- `#IH3` Light/Dark Alternation & Restrained Accent Rules

### IH1 · Braun Ceramic, Obsidian & Titanium Hardware System

Build physical depth through **top specular bevels + solid extruded base rims + grounded contact shadows** — never soft neon blurs.

- **Light Workbench (intros, concepts, architecture slots, payoffs)**: Paper-ceramic surface `#f4f1ea`, primary ink `#16171a`, secondary `#5c606a`, subtle dot grid `radial-gradient(rgba(20,22,26,.11) 1.2px, transparent 1.2px)` at `26px` pitch.
- **Dark Precision Studio (code, terminals, live apps, 3D QA)**: Obsidian graphite `#131418`, crisp white `#f4f5f7`, muted steel `#8e95a3`, dot grid `rgba(255,255,255,.07)`.
- **Executable CSS Material Tokens**:
  ```css
  .hw-ceramic {
    background: linear-gradient(180deg, #ffffff 0%, #f6f3ec 100%);
    border: 1.5px solid #d5d0c3;
    border-radius: 18px;
    box-shadow:
      inset 0 2px 0 rgba(255, 255, 255, 0.95),
      0 12px 0 #d5d0c3,
      0 24px 44px rgba(20, 22, 26, 0.14);
  }
  .hw-obsidian {
    background: linear-gradient(180deg, #22252d 0%, #17191f 100%);
    border: 1.5px solid #353945;
    border-radius: 18px;
    box-shadow:
      inset 0 1.5px 0 rgba(255, 255, 255, 0.14),
      0 12px 0 #0c0d11,
      0 26px 50px rgba(0, 0, 0, 0.45);
  }
  .hw-titanium {
    background: linear-gradient(135deg, #e5e7ec 0%, #c8cdd6 50%, #dfe2e8 100%);
    border: 1px solid #9da3af;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.8),
      0 8px 0 #8a909d;
  }
  .floor-plane {
    position: absolute;
    inset: 0;
    transform: perspective(1200px) rotateX(68deg);
    transform-origin: center 72%;
  }
  ```
- **Motion signature**: Crisp mechanical detents (`power3.out` / `back.out(1.25)`), LED state pips lighting on contact, cartridge slot seating, and physical sliding shutters.

### IH2 · Clean Minimal Light & Glass Product Render

- **Apple Clean Light**: Pure matte `#fafafa`, crisp `1px solid #e4e4e7` borders, soft grounded drop shadow `0 20px 60px rgba(0,0,0,0.08)`, `>= 45%` uncluttered negative space, single centered hero subject, headline `>= 56px`, body strictly `>= 28px`.
- **Optical Glass Product Render (distilled from Glass Product Render)**: Establish one consistent key-light direction; separate crisp object silhouette, specular rim sweep, and readable foreground typography onto distinct layers. Keep sweep highlights tightly masked to the object contour and check contrast at highlight peak so letters never wash out.

### IH3 · Light/Dark Alternation & Restrained Accent Rules

- **Act-level luminance rhythm**: Never sink an entire 3-minute film in flat black. Alternate across narrative turns — e.g., **Light Ceramic Hook -> Dark Obsidian Live Studio -> Light Architecture Slots -> Dark 3D QA -> Light Payoff** — bridged by a `0.25s` clean luminance cross or solid titanium Occlusion Wipe (`references/motion-patterns-1080p.md#P1`).
- **2-Accent Maximum**: Signal Vermilion `#e84c1e` (bottlenecks, defects, alerts, focus transitions) and Engineering Emerald `#149a58` (verified pass, connected conduits, live sync); keep 90%+ of pixels in crisp neutral grayscale.
- **Verification**: Check both light and dark scenes at 1080p and 390px mobile preview; verify extruded bevel edges read cleanly without muddy shadows or blurry glow halos.
