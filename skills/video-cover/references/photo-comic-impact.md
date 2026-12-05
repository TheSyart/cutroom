# `photo-comic-impact` — 真人漫画张力风

Combine a natural photographic subject with expressive comic typography and graphics. The contrast between a real expression and an exaggerated environment creates the pull. Use for vlogs, reactions, everyday stories, or other subjects whose brief calls for strong visual tension; the style is not limited to children or homework.

## Visual Recipe

- **Photographic anchor:** retain the person's real face, round cheeks, skin texture, hair, expression, pose, outfit, and key props from the identity/edit source. Scale proportionally. Keep the face photographic rather than illustrating, slimming, stretching, or beautifying it. A clean white cutout edge separates the person from the graphics.
- **Type hierarchy:** make the main supplied phrase very large, usually yellow with a thick near-black outline; use white for context and secondary lines. Put a red comic burst or compact dark shadow behind the title. Preserve character structure, exact copy, and lowercase/uppercase choices. Keep baselines readable and avoid perspective distortion. Do not automatically add a third line, `vlog`, or a slogan.
- **Color:** red, yellow, white, and near-black form the graphic hierarchy. A deep navy background and warm highlights can support contrast when appropriate to the scene. Retain the photograph's setting cues; this palette does not require turning every scene into nighttime or a fire.
- **Motion accents:** use directional rays, a few lightning shapes, simple pressure marks, or a burst silhouette to connect the title with the expression. Keep them outside the face and letter counters. Make the emotion stronger through the composition, not by changing the person's expression.
- **Depth:** use one coherent topic-specific environment, midground props, and a few larger or softer foreground elements. For a homework brief, books and drifting sheets can form a stack or spiral around a real desk. Choose different relevant props for other subjects; never import the example's homework, clothing, or story automatically.

## Reference Roles

A style reference supplies the photographic/comic contrast, palette, typography, edging, and depth. An identity reference or edit target supplies the actual person. Keep these roles separate: a style-only child's face, outfit, pose, title, and school props do not belong in an unrelated cover.

For an aspect-ratio edit, preserve the existing cover's wording, identity, palette, and subject; rearrange them to fill the new canvas. Do not stretch the face or simply crop a master across all ratios. If multiple source photos are supplied, follow the requested count and photo assignments; do not merge expressions or invent extra people.

## `photo-impact-cover` Layout

These layouts replace the main skill's centered-cover placement and small title-height targets for this style. Ratios and counts still follow the shared output contract. Mirror the suggested sides when the source pose or user's layout makes that more natural.

| Format                  | Title and subject arrangement                                                                                                                                                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `9:16`, `3:4` portrait  | Put a compact title block across the upper portion, often around the upper 30%–45% of the canvas, with the main phrase dominant. Place the face below or beside it, commonly at the right, and retain enough body/context to make the pose clear. Let the desk or relevant foreground anchor the lower part. |
| `16:9`, `4:3` landscape | Put the title block in roughly the left 50%–60% and the photographic face/pose in the remaining area. Spread the scene and foreground across the width; preserve face, hands, and key wording instead of cropping down a portrait.                                                                           |
| `1:1`, when requested   | Use an upper title with a lower subject, or a balanced side-by-side arrangement, according to the face position and copy length.                                                                                                                                                                             |

Treat these proportions as composition guides, not measured acceptance claims. Keep the title readable at phone-thumbnail size and the face unobstructed. Use roughly 5% safe margins around key wording and facial features. For vertical short-video covers, keep essential copy out of the bottom 15% when no platform-specific overlay template is supplied. Background bursts and rays may bleed to the edges.

When the user explicitly requests a centered title, use that placement and position the photographic face outside the text block. If the user requests a multi-feature poster, keep the main skill's `feature-poster` layout and apply only this style's visual treatment.

## Prompt Addition

Append and adapt this to the main skill's shared prompt template; the brief supplies the exact copy, reference roles, and topic-specific scene:

```text
Style: photo-comic-impact / 真人漫画张力风. Natural photographic person with a clean white cutout edge, faithful face shape and round cheeks, original expression, pose, clothes, and key props. Very large readable yellow main lettering and white supporting lettering, thick black outlines, red comic burst backing, a few directional yellow rays and graphic accents. A coherent topic-specific setting with distinct foreground, subject, and background depth. Tension comes from scale, contrast, props, and composition; preserve the real face and expression. Use the specified photo-impact-cover arrangement for this ratio, with a clear title block and an unobstructed face. Preserve the verbatim text allowlist; scene details add no readable copy.
```

## Additional Visual Checks

- Compare the face shape, full cheeks, expression, hands, clothing, and key props with the identity/edit source. A cartoon face or narrower jaw is a mismatch even if the comic graphics look correct.
- At thumbnail size, both the main phrase and the expression are immediately readable. The title may dominate, but must not erase the person.
- Check that white edging, thick type outlines, and burst shapes remain clean; rays and foreground props must not cut through the face or obscure characters.
- Confirm the background and props support this brief rather than copying a previous subject. Decorative papers use non-readable marks, and every title phrase remains in the allowlist.
- Compare the set for identity, typography, and palette consistency while checking each actual aspect ratio independently under the main skill's dimension rules.
