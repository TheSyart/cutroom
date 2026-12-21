# Cinematic technology covers

Read V1 for composition, V2 for ratio changes and V3 for review.

### V1 · Five visual pillars and three compositions

#### Headline

Use a very heavy poster sans with tight spacing and a 9–11 degree right slant. In landscape, keep one line near the top with a 3–6% top margin, 88–95% width and about 25–32% frame height. Solid white #FFFFFF and a soft deep shadow keep the surface bright. Avoid a silver gradient or beveled outline. Place the headline in front of the background and behind the head. Hair can overlap 8–16% of the lower edge of central or right glyphs. Keep numerals, key strokes and abbreviations intact. Adjust position before scale. A small white italic version or year sits at the upper right only when supplied and space allows.

#### Presenter

Use the user's selected portrait or a real project frame with role identity. Preserve hairline, eye spacing, glasses and frame tilt, natural skin texture, clothes and microphone. Keep natural shoulder exits in a close or half-length view. Use a warm gold rim on hair and profile. A reaching hand grips a real edge, paper bends and props cast short contact shadows. Avoid smoothing, face reshaping and a detached portrait column.

#### Scene

Stage a new place specific to the topic. Aim for the selective focus of f/1.8–2.8 with enough context to recognize the setting. Keep highlights clear of the headline. Separate warm skin, rim light and yellow brush from a dark wood study, deep blue sky or cobalt studio through value or temperature.

#### Marks

Use thick glossy white ceramic squircles with broad edge reflections, a hint of environment on the sides, raised colored enamel and a short contact shadow. Verify the brand shape and orientation. Avoid stickers, neon rims, chrome, decorative orbits and fabricated marks.

#### Subtitle

For a requested badge use a rough #FFD800 dry brush turned counterclockwise 5–9 degrees. Set 2–10 characters on one or two short lines of heavy italic #0B0D10, leaving clear padding and broken outer bristles. Avoid the face, gripping fingers and evidence. Mirror the placement according to the weight of the scene.

| Composition | Stage and attention                                                                                                                                      | Marks and badge                                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| A           | A single review or walkthrough in a warm, dark study. The presenter stands slightly left of center and gestures toward the lens.                         | Rest one large tile, 28–35% of landscape width, on a hand. Use a small black corner tag only for an authorized version. Keep the badge to the right. |
| B           | For a collection or savings story, stage the benefit in the foreground of a vivid real setting. Keep the presenter central.                              | Stagger one large and two or three smaller marks on both sides with varied angle and depth. Keep the badge beside the face above the hands.          |
| C           | For a visual demonstration use a cool dark studio. Warm light rims a presenter leaning in from the right as the actual result emerges from a lit device. | Anchor one or two medium tiles to either side of the device. Put the badge under the headline at upper left.                                         |

### V2 · Recompose five ratios and write the prompt

Derive every ratio from the same approved master. Preserve identity, expression, wardrobe, central action, authorized brands, spelling, case and line breaks.

| Ratio | Framing                                                                                         | Secondary elements                                                                                                            |
| ----- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 16:9  | Let the headline span the image. Shift the presenter slightly left for A or B and right for C.  | Allow the gesture and device to extend. Keep open space beside the face.                                                      |
| 4:3   | Retain the hair overlap. Bring face and props toward the center.                                | Compress side space, retain both hands, leave clearance for the badge.                                                        |
| 1:1   | Place the subject off center. Let shoulders exit naturally. Reserve the lower third for action. | Stagger the marks by height and put the badge across the upper middle.                                                        |
| 3:4   | Reserve about a quarter for the title. Move from the face into action at chest or desk level.   | Stack marks on each side. Keep the badge beside the face or below the main mark.                                              |
| 9:16  | Respect status and playback areas. Keep a close face below the headline.                        | Stagger marks around the shoulders. Shift the badge below the gesture or onto a clear chest area away from platform controls. |

Adapt this cinematic-tech brief to the authorized subject.

```text
Compose a full-bleed <RATIO> photograph using composition <A/B/C>.
Stage <specific setting and depth> with <light direction and contrast>.
Set the exact white headline in heavy italic type behind the hair, keeping essential strokes clear.
Match the identity reference and show <expression, hand contact and action>.
Use <verified brands, positions and relative sizes> as raised enamel on glossy white ceramic.
Place the requested yellow brush and short black text in <clear area>.
Render only the following verbatim text, preserving case and line breaks.
<approved headline, optional version, subtitle and authorized prop tag>
Keep critical details inside a five percent safe area. Avoid other text or watermarks.
```

### V3 · Check at two scales and repair

1. Read every file's actual width and height. Allow up to 0.1% relative ratio error from rounding. Explicit pixel dimensions must match exactly.
2. Inspect the original via video_inspect_frames({assetId,times:[0]}) and a feed-size view about 320 pixels wide. Read every glyph. Check headline brightness, key strokes, shadow and upper-right tag. Compare face, glasses, expression, golden rim, anatomy and grip against the reference. Check scene relevance, mark orientation, enamel color, brush texture and overlap.
3. Compare ratios side by side for stretched faces or altered action, clothing and text. Retry the failed ratio alone using video_cover({action:"retry",setId,baseVariantId,ratios:[failedRatio],instruction}). Limit the same defect to two repairs. If it persists present the best candidate and the tradeoff for the user's decision.
