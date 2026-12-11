# `photo-comic-impact` — Photographic Subject + Comic Tension Style

Pair an authentic, unretouched photographic subject with explosive comic typography and layered graphic depth. Load `#V1` for visual recipe & `photo-impact-cover` layouts and `#V2` for prompt addition and visual checks.

## Index

- `#V1` Visual Recipe & `photo-impact-cover` Layouts
- `#V2` Prompt Addition & Additional Visual Checks

### V1 · Visual Recipe & `photo-impact-cover` Layouts

- **Photographic anchor**: Preserve the real person's exact face shape, cheeks, skin texture, hair, expression, pose, clothing, and props from the identity/edit reference. Keep the face photographic (never illustrate, slim, warp, or over-beautify) and separate it cleanly with a crisp white cutout edge.
- **Type hierarchy**: Dominant yellow main phrase with thick near-black outline; white secondary/context line; compact red comic burst or dark graphic backing. Preserve exact spelling, casing, and readable baselines; never invent extra lines or `"vlog"` tags.
- **Palette & accents**: Red, yellow, white, and near-black graphic accents over a coherent topic-specific setting (deep navy or warm scene contrast as fits the brief). Use restrained directional rays, burst silhouettes, or tension marks strictly outside the face and letter counters.
- **Reference roles**: A style reference provides only comic contrast, edging, and typography energy; an identity/edit reference supplies the real person. Never mix a style-only person into an unrelated brief.

**`photo-impact-cover` layout matrix** (replaces default centered cover placement; mirror left/right if natural to the pose):

| Ratio                   | Placement                                                                                                                                                                                                                           |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `9:16`, `3:4` portrait  | Compact bold title block in the upper 30%–45% of canvas; photographic face/upper body positioned cleanly below or to the side; topic-relevant foreground anchoring the lower frame; keep essential copy above bottom 15% safe area. |
| `16:9`, `4:3` landscape | Title block in ~left 50%–60%; photographic face/pose in remaining 40%–50% with full environmental depth across width (never crop a portrait tightly).                                                                               |
| `1:1` square            | Upper title + lower subject, or balanced left/right split matching face direction and copy length.                                                                                                                                  |

### V2 · Prompt Addition & Additional Visual Checks

```text
Style: photo-comic-impact. Natural photographic person with a crisp white cutout edge preserving true face shape, expression, pose, clothing, and key props. Oversized bold yellow primary lettering and white secondary lettering with thick black outlines, red comic burst backing, and restrained directional rays outside the face and text counters. Coherent topic-specific foreground, subject, and background depth. Follow the ratio-specific photo-impact-cover arrangement with >=5% safe margins and strictly obey the verbatim text allowlist.
```

**Additional visual checks**:

- Compare face proportions, expression, hands, outfit, and props directly against the identity source (a stylized or slimmed face is a failure).
- Both headline and facial expression read immediately at thumbnail scale; no rays or props cut through eyes or letter strokes.
- Background props match the current brief with zero unreadable/unlisted text leaks across papers or signs.
