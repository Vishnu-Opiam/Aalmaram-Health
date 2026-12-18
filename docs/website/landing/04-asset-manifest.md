# Aal Care landing page · 04 · Asset generation manifest

Status: draft v2 for review, 18 December 2026. Not committed.

43 generations, plus reruns. All are hyperrealist paintings in the style of the approved look test, `incoming/AAL-00P_approved.webp`. Every asset has a job in [02](02-storyboard.md); nothing is a placeholder. Things that must be real are listed at the end and are never generated.

## How to generate

1. **Tool settings:** GPT image generation, highest quality, PNG. Native sizes:
   - 1536 × 1024 (3:2)
   - 1024 × 1536 (2:3)
   - 1024 × 1024 (1:1)

   Where a prompt says "transparent", also switch the background setting to transparent.
2. **Attach the style reference.** Attach `incoming/AAL-00P_approved.webp` to every prompt as the style reference, as well as any other reference the prompt names. A prompt that says "attach AAL-00P" means that file.
3. **Portrait versions** (`…M`) are made by attaching the chosen landscape and asking for a vertical recomposition, so the place stays the same.
4. **The same hornbill:** generate AAL-04A first, then attach it for B and C. The same applies to the kingfisher and the Kalaripayattu fighter.
5. **Upscale every shipped image 2×** with a faithful upscaler that keeps the brushwork: Topaz Gigapixel or Real-ESRGAN, or Magnific with creativity at 0, keeping transparency. Zoom to 100% afterwards: if the strokes have turned smooth or new ones have been invented, redo it. I produce all web sizes and formats from those.
6. **Drop files into `docs/website/landing/incoming/`**, named `<ID>_<anything>.png`. For the hero (AAL-01) and the Kathakali performer (AAL-19), send three or four options and we choose together.
7. **Reject and rerun any image that has:**
   - a tourist, traveller or any person other than the stated performer
   - text, letters, logos or signage
   - religious figures or shrines
   - elephants
   - clinic or medical objects
   - heart-shaped (peepal) leaves where banyan leaves are meant
   - light on the wrong side for its time of day
   - a plain photographic look with no brushwork up close, or a cartoon look
   - blur or bokeh (everything should be in focus; depth is added later)

## Consistency bible

### The style: hyperrealist painting (approved 18 Dec 2026)
**The approved style reference is `incoming/AAL-00P_approved.webp`,** the first hornbill test. Attach it to every prompt that says "AAL-00P".

Every image, places and living things alike, is **a hand-painted oil painting aiming for maximum realism**:
- **From a normal viewing distance it reads as a photograph.** Light, anatomy, materials and perspective are exact.
- **Up close it is clearly a painting.** You see visible brushstrokes, layered glazes, impasto in the brightest highlights and softly blended shadows.
- **Toward the outer edges the finish loosens,** with faint traces of charcoal underdrawing.

We tried a cleaner, poster-like version (TechDor-style) and rejected it as more artificial. The references are kept in `incoming/` but are not used.

**Depth of field and motion are added in code.** Every asset is generated **in focus**. I blur layers to taste when preparing them (baked into the files, free at runtime), and the page adds parallax and movement. This is the one change from the approved test, whose background was painted soft.

The 17 Dec test (`AAL-00_lookdev-approved.webp`) still sets two limits:
- **Banyan leaves are broad ovals,** never heart-shaped (that's the peepal).
- **Its warmth is the most orange anything should be.**

### The rules of the painting

| | Rule |
|---|---|
| At viewing distance | Photographically real: correct anatomy, perspective, materials and light. Never simplified, cute or cartoon-like |
| Up close | Visible brushwork everywhere; impasto in highlights (sun on water, flames, gold); thin glazes in shadows and sky |
| Edges of a full plate | Looser strokes and faint charcoal underdrawing in the outer 8 to 10%, never in the centre or under text |
| Focus | Everything in focus; depth of field is added in production |
| Transparent layers | Same brush; the silhouette stays clean so it cuts out well |
| Surface | A subtle linen weave, mainly visible in flat areas (sky, mist, darkness) |
| Never | A plain photograph, a cartoon, airbrushed digital gloss, thick outlines, blur or bokeh |

### Composition and colour language
- **Composition:** composed like a 35 mm or 50 mm film frame. Eye height or lower; never drone, never ultra-wide.
- **Palette:** warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, saturation about 85% of natural, medium-low contrast.
- **Season:** dry season (January to March). Clear mornings, haze by afternoon. No monsoon, no rain, no flooding.

### Light across the day (continuity)
The page travels west, so the morning sun is behind or beside the camera and the evening sun is ahead, over the sea.

| Time | Chapter | Sun | Colour |
|---|---|---|---|
| 06:10 | K1 hills | Rising behind the camera-left ridge, lighting ridge tops | 3600 K apricot on blue-grey mist |
| 08:00 | K2 falls | Low from camera-left, through the forest | 4500 K, spray backlit |
| 10:30 | K3 backwaters | High, slightly behind the camera | 5200 K, soft haze |
| 13:00 to 14:30 | K4 port | High, ahead and to the right, over the sea | 5000 K, bright haze, silhouetted nets |
| 15:00 | K5a banyan | Dappled through the canopy from the right | 4800 K |
| 16:30 | K6 places | Varies by place, always late-day warm | 4300 K |
| 18:00 | K7 coast | Touching the sea horizon, ahead | 2800 to 3000 K, gold and rose |
| 19:30 | K8 stage | Only lamps | 1900 K flame; deep blue-black surround |
| 21:00 | K11 banyan | One brass lamp | 1900 K; near-black canopy |

### Fixed elements (identical wherever they recur)
- **The banyan (K5a, K11):** an old Indian banyan (Ficus benghalensis) in Fort Kochi.
  - A vast canopy, a broad trunk of fused stems, many pillar roots like columns, curtains of thin aerial roots.
  - A low circle of laterite and granite seating around the trunk.
  - Red earth, an old lime-washed wall with a tiled roof at the edge of frame.
  - Leaves are broad ovals with blunt tips.
- **The great hornbill (guide):**
  - Great hornbill (Buceros bicornis): a large yellow-and-black casque and bill, black wings with a broad white band, a white neck tinged yellow, a white tail with a black band.
  - Painted with full realism, calm and graceful. Its colouring must be identical in every pose.
- **Lamps:**
  - The **kalivilakku** (K8): a tall bronze Kathakali lamp with a wide shallow bowl and thick wicks.
  - The **nilavilakku** (K11): a slender brass standing lamp with one wick lit.

### Cultural accuracy
- Costumes and make-up exactly as described in each performer prompt.
- No deities, shrines, temple interiors, flags, religious symbols or ritual objects anywhere, murals included.
- No elephants. No people other than the stated performer.
- Kerala materials correct: laterite, Mangalore tiles, lime wash, granite, teak, brass, bronze, coir, kasavu cloth.

---

## Batch 0 · The look test (before everything else)

### AAL-00P · Hornbill in the banyan · APPROVED
Done. `incoming/AAL-00P_approved.webp` is the style reference for everything below. Nothing to generate.

---

## Batch 1 · K1 Mist on the hills (priority 1)

### AAL-01 · Tea hills at dawn, landscape (hero plate)
- **Depicts:** Munnar's tea slopes and the ridges of the Western Ghats at sunrise, with mist in the valley.
- **Composition:**
  - Rows of tea contour across rounded slopes in the lower third.
  - A few silver oak trees stand among them.
  - Mid-ground: a valley full of mist.
  - Far: four or five ridges fading blue, ridge tops catching apricot light.
  - **The upper-left two thirds is calm sky and haze, for the headline.**
  - Keep subjects out of the top and bottom 6% (the plate is cropped to 16:9).
- **Camera:** eye height on a ridge path, 35 mm, looking west down the valley.
- **Lighting:** dawn, sun behind camera-left, lighting the ridge tops.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048.
- **Transparent:** no. **Layer:** background plate. **Variations:** 4, choose with me.
- **Prompt:**
  > A hyperrealist oil painting, composed like a cinematic wide film still, at sunrise in the tea hills of Munnar, Kerala, India, in the dry season. In the lower third, neat rows of tea bushes follow the contours of rounded green slopes, with a few tall slender silver oak trees standing among them. Below, a deep valley is filled with a soft river of white mist. Beyond it, four or five ridges of the Western Ghats recede into layers of pale blue haze, their tops catching the first warm apricot light of the sun rising behind the camera to the left. The upper left two thirds of the frame is calm, open, softly glowing sky and haze with nothing in it. Camera at eye height on a ridge path, 35 mm lens, looking west down the valley, everything in focus. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no tea pickers, no buildings, no roads, no vehicles, no text, no logos.

### AAL-01M · Tea hills at dawn, portrait
- **Composition:** ridges and sky in the top half, kept calm for the headline; the mist valley across the middle; tea slopes rising from the bottom.
- **Aspect, size:** 2:3, 1024 × 1536. Delivered 1536 × 2304. **Variations:** 3.
- **Prompt:** attach AAL-01.
  > Using the attached image as the exact reference for place, light and painted finish, recompose the same sunrise scene in the tea hills of Munnar as a vertical frame: layered blue ridges of the Western Ghats and calm glowing sky in the top half, kept quiet and empty; a river of white mist across the middle; rows of tea on a rounded slope with one silver oak rising from the bottom third. Same apricot dawn light from behind the camera to the left, same Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no buildings, no roads, no text.

### AAL-02 · Mist bank (on black, for a screen blend)
- **Depicts:** a soft horizontal bank of valley mist with feathered top and bottom edges, slightly denser in the middle.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048.
- **Transparent:** no. **Pure black background.** **Layer:** midground overlay. **Variations:** 2.
- **Prompt:**
  > A hyperrealist oil painting of a soft bank of white valley mist, painted in broad, softly blended strokes with a faint linen texture, drifting horizontally across the middle of the image on a pure black background, denser and brighter in the centre, wispy and feathered at the top and bottom edges, with gentle variations in density like real morning fog over a valley. Subtle warm tint on its upper edge as if touched by dawn light. Nothing else in the image: pure black everywhere outside the mist, no landscape, no text.

### AAL-03 · Foreground tea and silver oak (transparent)
- **Depicts:** close foreground: the top of a tea bush with fresh leaves in the lower right, and a silver oak branch with fine fern-like leaves entering from the top right. Both very close to the lens and soft.
- **Lighting:** dawn rim light from camera-left.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048.
- **Transparent:** yes. **Layer:** foreground. **Variations:** 2.
- **Prompt:** attach AAL-00P.
  > Very close foreground elements painted in the hyperrealist style of the attached reference:, close to the lens and in sharp focus: in the lower right corner, the rounded top of a tea bush with glossy fresh green tea leaves; entering from the top right corner, a branch of silver oak with fine, fern-like silvery-green leaves. Botanically exact. Lit by a low warm dawn sun from the left, with a warm rim light along the leaf edges. The rest of the image is fully transparent. Hyperrealist oil painting: photographically real from a distance, but up close visible brushstrokes, layered glazes and impasto highlights; a few loose strokes may break the outline, but the silhouette stays clean and readable. In sharp focus. Isolated on a transparent background, no sky, no ground, no people, no text.

### AAL-04A · Great hornbill, gliding (transparent)
- **Depicts:** a great hornbill gliding toward the camera at a slight three-quarter angle, wings fully spread. The guide character; it must be right before anything else uses it.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 1536 × 1024.
- **Transparent:** yes. **Layer:** character. **Variations:** 3.
- **Prompt:** attach AAL-00P.
  > A great hornbill (Buceros bicornis), the state bird of Kerala, gliding with wings fully spread, seen at a slight three-quarter angle coming toward the camera, painted in the hyperrealist style of the attached reference: anatomically exact, calm, graceful and dignified, believable, not cartoonish, not cute. Accurate colouring: large curved yellow bill with a broad yellow-and-black casque on top, black face, white neck washed with yellow, black wings crossed by a broad white band with white trailing edges, white tail with a single black band. Lit by soft warm dawn light from the left. Hyperrealist oil painting: photographically real from a distance, but up close visible brushstrokes, layered glazes and impasto highlights; a few loose strokes may break the outline, but the silhouette stays clean and readable. In sharp focus. Isolated on a fully transparent background, no branch, no sky, no text.

### AAL-04B · Great hornbill, wings raised (transparent)
- **Prompt:** attach your chosen AAL-04A.
  > The exact same great hornbill as in the attached image, same style, same colouring, same proportions, now flying to the left with its wings raised high in mid-beat, seen from the side. Warm soft light from the left. Isolated on a fully transparent background, no sky, no text.
- **Aspect, size:** 3:2, 1536 × 1024. **Variations:** 2.

### AAL-04C · Great hornbill, perched (transparent)
- **Prompt:** attach your chosen AAL-04A.
  > The exact same great hornbill as in the attached image, same style, same colouring, now perched calmly on a short section of thick banyan branch, wings folded, three-quarter view facing left, head turned slightly toward the viewer. Soft warm afternoon light from the right. Isolated on a fully transparent background except the short branch section it stands on, no leaves, no sky, no text.
- **Aspect, size:** 1:1, 1024 × 1024. **Variations:** 2.

---

## Batch 2 · K2 Forest and falling water (priority 1)

### AAL-06 · Athirappilly falls, morning (landscape)
- **Depicts:** a broad waterfall falling in several streams over dark rock into a pool, spray backlit by morning sun, dense evergreen forest on both sides.
- **Composition:**
  - The falls in the centre-right.
  - The darker forest mass on the left third, for text.
  - The pool and rocks in the lower fifth.
- **Overscan:** this plate is slowly panned down, so keep the top 10% non-essential.
- **Camera:** from the riverbank, a little below the lip of the falls, 35 mm.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048. **Variations:** 3.
- **Prompt:**
  > A hyperrealist oil painting, composed like a cinematic film still, of a broad waterfall in the Western Ghats forest of Kerala in the dry season, in the style of Athirappilly falls: several white streams pour over a wide ledge of dark rock into a pool below, soft spray rising and glowing in low morning sunlight coming through the trees from the left. Dense, deep green evergreen forest fills both sides, darkest on the left third of the frame. Rocks and moving water in the lower fifth. Seen from the riverbank slightly below the top of the falls, 35 mm lens, everything in focus. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no railings, no viewing platforms, no buildings, no text.

### AAL-06M · Falls, portrait
- **Prompt:** attach AAL-06.
  > Recompose the attached waterfall scene as a vertical frame: the falls in the upper half, the dark pool and rocks in the lower half, forest framing both sides. Same morning light and painted finish. No people, no railings, no text.
- **Aspect, size:** 2:3, 1024 × 1536. **Variations:** 2.

### AAL-07 · Spice vines, foreground (transparent)
- **Depicts:**
  - Pepper vines with heart-shaped pepper leaves and hanging clusters of green peppercorns, entering from the left edge and top.
  - Long, lance-shaped cardamom leaves from the bottom left.
  - Very close to the lens.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048.
- **Transparent:** yes. **Layer:** foreground. **Variations:** 2.
- **Prompt:** attach AAL-00P.
  > Very close foreground spice plants painted in the hyperrealist style of the attached reference:, close to the lens and in sharp focus: black pepper vines with glossy leaves and hanging strings of small green peppercorns entering from the left edge and the top edge, and long, slender, lance-shaped cardamom leaves rising from the bottom left corner. Botanically exact. Low warm morning light from the left, translucent glow through the leaf edges. The rest of the image fully transparent. Hyperrealist oil painting: photographically real from a distance, but up close visible brushstrokes, layered glazes and impasto highlights; a few loose strokes may break the outline, but the silhouette stays clean and readable. In sharp focus. Isolated on a transparent background, no sky, no ground, no people, no text.

---

## Batch 3 · K3 The backwaters (priority 1)

### AAL-08 · Kuttanad backwater, late morning (landscape)
- **Depicts:**
  - A wide backwater, still as glass.
  - A thin line of palms on a narrow earth bund, with green paddy fields beyond, lying lower than the water.
  - Mist lifting off the surface.
  - A wooden stake in the right foreground (for the kingfisher).
- **Composition:**
  - **The horizon at exactly 62% of the frame height from the top**: an asset rule, because it must match AAL-10's horizon (see M-T34).
  - The reflection doubles the sky.
  - The right half of the sky stays calm for text.
- **Camera:** low, near the waterline, 50 mm.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048. **Variations:** 3.
- **Prompt:**
  > A hyperrealist oil painting, composed like a cinematic film still, of a wide backwater in Kuttanad, Kerala, late morning in the dry season: the water perfectly still and mirror-like, reflecting a soft hazy sky; a thin line of coconut palms on a narrow earth bund along the horizon, with bright green paddy fields just visible beyond it, lying lower than the water; wisps of mist lifting off the surface. The horizon sits at 62% of the image height from the top. A single weathered wooden stake rises from the water in the right foreground. The right half of the sky is calm and empty. Camera low near the waterline, 50 mm lens, everything in focus. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no houseboats, no boats, no buildings, no text.

### AAL-08M · Backwater, portrait
- **Prompt:** attach AAL-08.
  > Recompose the attached backwater as a vertical frame: calm sky in the top half, the line of palms and paddy at the middle, the mirror-still water and its reflection in the lower half, the wooden stake in the lower right. Same light and painted finish. No people, no boats, no text.
- **Aspect, size:** 2:3, 1024 × 1536. **Variations:** 2.

### AAL-08b · Country boat, far (transparent)
- **Depicts:** a small traditional Kerala country boat (a narrow wooden vallam with a low curved roof of woven bamboo and coir matting), side-on, facing left, gliding, small and simple.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 1536 × 1024.
- **Transparent:** yes. **Layer:** midground. **Variations:** 2.
- **Prompt:** attach AAL-00P.
  > A small traditional Kerala country boat, a long narrow dark wooden canoe with a low curved roof of woven bamboo and coir matting over its middle, seen exactly side-on facing left, gliding on calm water, painted in the hyperrealist style of the attached reference:, exact and believable, not a houseboat, not a toy. Soft hazy late-morning light from above and behind. Only a faint short reflection directly beneath the hull. Hyperrealist oil painting: photographically real from a distance, but up close visible brushstrokes, layered glazes and impasto highlights; a few loose strokes may break the outline, but the silhouette stays clean and readable. In sharp focus. Isolated on a fully transparent background, no people on board, no water surface, no text.

### AAL-09A · Kingfisher, perched (transparent) and AAL-09B · in flight
- **Depicts:** a white-throated kingfisher. **A:** perched on the top of a wooden stake, facing left. **B:** in flight, wings spread, facing up-left.
- **Aspect, size:** 1:1 (A), 3:2 (B). Delivered at native size.
- **Transparent:** yes. **Variations:** 2 each.
- **Prompt A:** attach AAL-00P.
  > A white-throated kingfisher perched on the flat top of a short weathered wooden stake, facing left, painted in the hyperrealist style of the attached reference: anatomically and materially exact, hand-painted feathers, believable, not cartoonish. Bright turquoise-blue back and wings, chestnut-brown head and belly, white throat and chest, long red beak. Soft late-morning light from above. Hyperrealist oil painting: photographically real from a distance, but up close visible brushstrokes, layered glazes and impasto highlights; a few loose strokes may break the outline, but the silhouette stays clean and readable. In sharp focus. Isolated on a fully transparent background except the stake, no water, no text.
- **Prompt B:** attach your chosen A.
  > The exact same kingfisher as in the attached image, same style and colouring, now taking off in flight up and to the left, wings spread mid-beat, the wing tips painted with a few loose, quick strokes. Isolated on a fully transparent background, no stake, no text.

---

## Batch 4 · K4 The old port (priority 2)

### AAL-10 · Chinese fishing nets, Fort Kochi, afternoon (landscape)
- **Depicts:**
  - Two or three of the great cantilevered Chinese fishing nets of Fort Kochi, with timber frames, ropes and hanging stones, silhouetted against bright hazy sea.
  - The old waterfront at the far left: tiled roofs and big rain trees.
- **Composition:**
  - Nets on the left half.
  - The open sea and horizon across the right half, **empty, for the ships** that pass on it.
  - **The horizon at exactly 62% of the frame height from the top**, matching AAL-08.
  - Text space low on the right, over bright water.
- **Camera:** from the beach path, 50 mm, the nets slightly above eye level.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048. **Variations:** 3.
- **Prompt:**
  > A hyperrealist oil painting, composed like a cinematic film still, of the Chinese fishing nets of Fort Kochi, Kerala, in the golden afternoon of the dry season: two or three great cantilevered fishing nets of teak poles, ropes and hanging counterweight stones stand in silhouette on the left half of the frame, their nets raised above the water; at the far left edge, old waterfront buildings with terracotta tiled roofs and large spreading rain trees. The right half of the frame is open, bright, hazy sea and sky, completely empty, with the horizon at exactly 62% of the image height from the top. The sun is high ahead and to the right, glittering softly on the water. Camera on the beach path, 50 mm lens, nets slightly above eye level. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no fishermen, no boats, no ships, no tourists, no signage, no text.

### AAL-10M · Nets, portrait
- **Prompt:** attach AAL-10.
  > Recompose the attached scene of the Fort Kochi fishing nets as a vertical frame: the nets' silhouettes in the upper half against the bright hazy sky, the open empty sea and horizon across the middle, the shining water below. Same light and painted finish. No people, no boats, no ships, no text.
- **Aspect, size:** 2:3, 1024 × 1536. **Variations:** 2.

### AAL-11a to AAL-11e · Ships of the eras (transparent)
Common to all five:
- **Depicts:** small, exactly side-on, sailing left, hazy and softened, as if far out on the horizon.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 1536 × 1024.
- **Transparent:** yes. **Layer:** midground. **Variations:** 2 each.
- **Style line for every ship prompt:** attach AAL-00P, then append:
  > Exactly side-on, sailing to the left under a warm hazy afternoon sun from the right, softened by distance and atmospheric haze, painted in the hyperrealist style of the attached reference: materially exact, historically believable, not a toy. Hyperrealist oil painting: photographically real from a distance, but up close visible brushstrokes, layered glazes and impasto highlights; a few loose strokes may break the outline, but the silhouette stays clean and readable. In sharp focus. Isolated on a fully transparent background, no sea, no sky, no people visible, no flags with symbols, no text.

| ID | Ship | Prompt opening (then the style line) |
|---|---|---|
| AAL-11a | Roman-era merchant ship | An ancient Roman-era merchant ship of the first century, a broad wooden hull with a single large square sail of pale linen and a small foresail, a curved goose-neck sternpost. |
| AAL-11b | Arab dhow | A traditional Arab dhow, a long wooden hull with a raked bow and one large triangular lateen sail of pale canvas. |
| AAL-11c | Chinese junk | A medieval Chinese junk, a high wooden hull with three masts and battened sails ribbed with bamboo, the sails a deep ochre. |
| AAL-11d | Portuguese carrack | A sixteenth-century Portuguese carrack, a tall rounded hull with high castles fore and aft, square sails on the fore and main masts and a lateen sail aft, sails plain off-white. |
| AAL-11e | Dutch East Indiaman | A seventeenth-century Dutch East Indiaman, a large three-masted wooden sailing ship with full square rig and plain sails, a richly carved but plain-coloured stern. |

---

## Batch 5 · K5a Under the Aalmaram (priority 1)

### AAL-12 · The great banyan of Fort Kochi, afternoon (landscape)
- **Depicts:** a vast old banyan seen from just inside its canopy edge.
  - The trunk is centred.
  - Pillar roots stand like columns, framing left and right.
  - Curtains of thin aerial roots hang down.
  - Dappled afternoon light falls on red earth.
  - A low circle of laterite and granite seating surrounds the trunk.
  - At the edge of the frame, an old lime-washed wall with a tiled roof.
- **Composition:** symmetrical and still. The shaded centre above the trunk is calm, for centred text. One high branch at the upper right is clear, for the perched hornbill.
- **Camera:** standing under the canopy edge, looking in, 35 mm, slightly low.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048. **Variations:** 4, choose with me (it is also the base for AAL-22).
- **Prompt:**
  > A hyperrealist oil painting, composed like a cinematic film still, beneath a vast, ancient Indian banyan tree (Ficus benghalensis) in Fort Kochi, Kerala, on a dry-season afternoon. Seen from just inside the edge of its canopy, looking in: the enormous trunk of many fused stems stands in the centre of the frame; thick pillar roots stand around it like the columns of a great hall, framing the left and right; long curtains of thin aerial roots hang from the branches; the canopy of broad oval, blunt-tipped leathery leaves fills the top of the frame. A low circle of rust-red laterite and worn pale granite seating surrounds the base of the trunk on red earth scattered with fallen leaves. At the edge of the frame, part of an old lime-washed wall with a terracotta tiled roof. Warm afternoon light falls through the canopy from the right in soft dapples and beams. The shaded space above the trunk in the centre is calm and uncluttered, and one high branch at the upper right is clear and open. Symmetrical, still, majestic. Camera standing at the canopy edge, slightly low, 35 mm lens. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no shrines, no idols, no threads or offerings tied to the roots, no signs, no text, no heart-shaped peepal leaves.

### AAL-12M · Banyan, portrait
- **Prompt:** attach AAL-12.
  > Recompose the attached banyan scene as a vertical frame: the great trunk centred and running up the middle, pillar roots framing the sides, the canopy and hanging aerial roots in the upper third with a calm shaded space in it, the laterite and granite seating and red earth at the bottom. Same afternoon light and painted finish. No people, no shrines, no offerings, no text.
- **Aspect, size:** 2:3, 1024 × 1536. **Variations:** 2.

### AAL-13 · Aerial-root curtain (transparent)
- **Used in:** K5a (split into left and right halves that part), K6 (as the fixed frame around the places), and M-T45 (cropped leaves).
- **Depicts:**
  - Dense hanging aerial roots and leaf clusters on the left 28% and right 28% of the image, from top to bottom.
  - A clear gap in the central 44%, with a few thin roots crossing near the top.
  - Clusters of banyan leaves along the top edge.
- **Lighting:** warm afternoon from camera-right, rim light on the right-hand edges.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048.
- **Transparent:** yes. **Layer:** foreground frame. **Variations:** 2.
- **Prompt:** attach AAL-00P.
  > Painted in the hyperrealist style of the attached reference: a dense curtain of hanging banyan aerial roots running from the top edge to the bottom edge of the image, filling the left 28% and the right 28%, leaving a clear open gap in the central 44% with only a few thin roots crossing it near the top; clusters of broad oval, blunt-tipped banyan leaves along the top edge (not heart-shaped). Close to the camera, in sharp focus. Lit by warm afternoon sun from the right, rim highlights along the right-hand edges of the roots. Hyperrealist oil painting: photographically real from a distance, but up close visible brushstrokes, layered glazes and impasto highlights; a few loose strokes may break the outline, but the silhouette stays clean and readable. In sharp focus. Isolated on a fully transparent background, the central gap fully transparent, no ground, no sky, no people, no text.

---

## Batch 6 · K6 The rest of the week (priority 2)

Heritage reuses AAL-10 and Refresh reuses AAL-08, both regraded warmer by me. Three new places:

### AAL-14 · Munnar tea hills, clear afternoon (Nature)
- **Aspect, size:** 2:3, 1024 × 1536. Delivered 1536 × 2304. **Variations:** 2.
- **Prompt:** attach AAL-01.
  > The same tea hills of Munnar as the attached image, now on a clear dry-season afternoon: rolling slopes covered in neat contoured rows of bright tea, a narrow red earth path winding through them, slender silver oaks, distant blue ridges under a soft sky with a few high clouds, warm late-afternoon light from the right. Vertical frame, eye height, 35 mm. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no pickers, no buildings, no text.

### AAL-15 · Marari beach (Fun)
- **Aspect, size:** 2:3, 1024 × 1536. Delivered 1536 × 2304. **Variations:** 2.
- **Prompt:**
  > A hyperrealist oil painting, composed like a cinematic film still, of Marari beach in Kerala on a dry-season late afternoon: a long, quiet golden sand beach curving away into the distance, two or three traditional wooden fishing boats painted in faded colours drawn up on the sand, a soft line of palms behind the beach, gentle waves rolling in long white lines, warm low sun from the right. Vertical frame, eye height, 35 mm lens. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no umbrellas, no sunbeds, no resorts, no text.

### AAL-16 · Courtyard with a lotus pond (Ayurveda)
- **Aspect, size:** 2:3, 1024 × 1536. Delivered 1536 × 2304. **Variations:** 2.
- **Prompt:**
  > A hyperrealist oil painting, composed like a cinematic film still, of the inner courtyard of an old traditional Kerala house (nalukettu) in early morning: a small square pond of pink lotus flowers and round leaves sunk into a laterite floor, surrounded by verandas with carved dark teak pillars and sloping terracotta tiled roofs, soft morning sun falling into the courtyard from above and the left and glowing on the lotus, a brass kindi water vessel on the veranda edge. Calm, natural, beautiful, not a spa. Vertical frame, eye height, 35 mm lens. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no massage tables, no candles, no stones, no orchids, no religious objects, no text.

---

## Batch 7 · K7 The coast at sunset (priority 2)

### AAL-17 · Varkala cliffs at sunset (landscape)
- **Composition:**
  - The red laterite cliff edge runs diagonally from the lower left, with a cliff-top path and a few palms.
  - The sea and the sun touching the horizon fill the right.
  - The upper-left sky stays calm for text.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048. **Variations:** 3.
- **Prompt:**
  > A hyperrealist oil painting, composed like a cinematic wide film still, from the top of the red laterite cliffs at Varkala, Kerala, at sunset in the dry season: the cliff edge, with its striking layered red and ochre rock, runs diagonally down from the lower left, a narrow cliff-top path and a few palms along it; below, the Arabian Sea stretches to the horizon, small waves rolling in long golden lines; the sun is just touching the horizon ahead on the right, the sky glowing amber fading to soft rose and pale blue above. The upper left sky is calm and empty. Camera on the cliff path at eye height, 35 mm, looking west into the sun. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no buildings, no restaurants, no boats, no text.

### AAL-17M · Varkala, portrait
- **Prompt:** attach AAL-17.
  > Recompose the attached Varkala sunset as a vertical frame: calm glowing sky in the top third, the sun on the sea horizon in the upper middle, the red cliff edge rising from the lower left, the golden sea below. Same light and painted finish. No people, no buildings, no text.
- **Aspect, size:** 2:3, 1024 × 1536. **Variations:** 2.

---

## Batch 8 · K8 After dark: Kerala's art forms (priority 1 for AAL-18 and AAL-19, priority 2 for the rest)

### AAL-18 · The stage with the kalivilakku (landscape)
- **Depicts:**
  - An open, simple performance pavilion at night: a laterite floor and dark carved teak pillars.
  - At front centre-left, a tall bronze kalivilakku, its wide bowl holding thick lit wicks, the only light.
  - Two chenda drums rest on stands in the dark at the back.
  - Everything beyond the lamplight falls to near-black.
- **Composition:** the lamp at the left third. **The right half is a lit stage space, kept empty for the performer layer.** The left third above the lamp is dark, for text.
- **Camera:** seated in the front row, a little below standing eye height, 50 mm.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048. **Variations:** 3.
- **Prompt:**
  > A hyperrealist oil painting, composed like a cinematic film still, at night of a simple open performance pavilion in Kerala, set for a Kathakali performance: a polished laterite floor and dark carved teak pillars; at the front, left of centre, a tall traditional bronze kalivilakku lamp with a wide shallow bowl, its thick wicks burning with large warm flames, the only source of light; at the back, in deep shadow, two tall cylindrical chenda drums resting on wooden stands. The right half of the stage is a warm, softly lit, empty performance space. Beyond the lamplight everything falls into deep blue-black darkness. Seated front-row viewpoint, slightly below standing eye height, 50 mm lens. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no performers, no audience, no deities, no religious images, no text.

### AAL-18M · Stage, portrait
- **Prompt:** attach AAL-18.
  > Recompose the attached lamplit Kathakali stage as a vertical frame: the bronze kalivilakku lamp in the lower left, the warm empty performance space in the centre and lower right, darkness above for text. Same light and painted finish. No people, no text.
- **Aspect, size:** 2:3, 1024 × 1536. **Variations:** 2.

### AAL-19 · Kathakali performer, pacha (transparent) · the signature image
- **Depicts:**
  - A Kathakali performer in the green-faced pacha role (the noble hero), framed from mid-thigh up, three-quarter view facing left.
  - One hand raised in a clear mudra, the other low.
  - The eyes wide and expressive, glancing to the side.
- **Costume accuracy:**
  - **Face:** pacha green, red lips, black-lined elongated eyes and eyebrows, and a white chutti (a ridged white frame of rice paste) running from ear to chin along the jaw.
  - **Kireedam:** a large round ornate crown of gilded and red-painted carved wood, with a halo-like back disc.
  - **Costume:** red and gold upper garments with layered ornaments and garlands; a wide, full skirt of white with red bands; long silver nail sheaths on the fingers of the left hand.
- **Lighting:** lit by lamplight from the left (matching AAL-18's lamp), warm, deep shadows on the right side.
- **Aspect, size:** 2:3, 1024 × 1536. Delivered 1536 × 2304.
- **Transparent:** yes. **Layer:** character. **Variations:** 4, choose with me.
- **Prompt:** attach AAL-00P and AAL-18.
  > A Kathakali performer in the green-faced pacha role, framed from mid-thigh up, three-quarter view facing left, painted in the hyperrealist style of the first attached reference: anatomically and materially exact, dignified and beautiful, believable, not cartoonish, not a caricature. Accurate costume and make-up: the face painted bright green, red lips, eyes and eyebrows lined boldly in black and elongated, a white ridged chutti frame of rice paste running from the ears along the jaw to the chin; a large round ornate kireedam crown of gilded and red carved wood with a tall halo-like disc behind the head; red and gold upper garments layered with gold ornaments and garlands; a very wide, full skirt of white with red bands; long silver nail sheaths on the fingers of the left hand. The right hand is raised in a graceful, clear mudra, the left hand held low; the eyes are wide and expressive, glancing to the side. Lit only by warm golden oil-lamp light from the left, matching the lamp in the second attached image, with deep soft shadows on the right side. Hyperrealist oil painting: photographically real from a distance, but up close visible brushstrokes, layered glazes and impasto highlights; a few loose strokes may break the outline, but the silhouette stays clean and readable. In sharp focus. Isolated on a fully transparent background, no stage, no lamp, no other people, no text.

### AAL-20P · The kalari (square plate)
- **Depicts:** the inside of a traditional kalari at night: a rectangular training pit sunk into the ground, a floor of smooth red earth, low laterite walls with small niches holding lit oil lamps, wooden practice weapons (staffs) on a wall rack.
- **Composition:** the right half of the floor is lit and empty, for the fighter. The left is dark.
- **Aspect, size:** 1:1, 1024 × 1024. Delivered 2048 × 2048. **Variations:** 2.
- **Prompt:**
  > A hyperrealist oil painting, composed like a cinematic film still, at night inside a traditional Kalaripayattu kalari in Kerala: a rectangular training pit sunk into the ground with a floor of smooth packed red earth, low walls of rust-red laterite with small niches holding lit oil lamps, a simple wooden rack of long bamboo practice staffs against the back wall. Warm 1900 K lamplight pools on the red earth, the right half of the floor lit and empty, the left side falling into deep shadow. Square frame, seated eye height, 35 mm. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no shrines, no deities, no religious objects, no text.

### AAL-20A and AAL-20B · Kalaripayattu fighter: crouch and leap (transparent)
- **Depicts:** the same practitioner in two poses.
  - **A:** a low lion stance (simha vadivu), weight forward, hands ready.
  - **B:** mid-air at the peak of a high kick, one leg extended up toward head height, the other knee drawn up.
- **Costume:** a long cotton kacha cloth wrapped tightly around the waist and hips, bare upper body with a sheen of oil, no weapons.
- **Lighting:** oil lamps from the left.
- **Aspect, size:** 1:1, 1024 × 1024. Delivered 1536 × 1536.
- **Transparent:** yes. **Variations:** generate B by attaching your chosen A.
- **Prompt A:** attach AAL-00P and AAL-20P.
  > A Kalaripayattu practitioner in a low, powerful lion stance, weight forward on bent knees, hands held ready, side view facing left, painted in the hyperrealist style of the first attached reference: anatomically and materially exact, strong and graceful, believable, not cartoonish. Accurate attire: a long cotton kacha cloth wrapped tightly around the waist and hips in the traditional way, bare upper body with a soft sheen of oil, no weapons. Lit by warm oil-lamp light from the left, matching the second attached image. Hyperrealist oil painting: photographically real from a distance, but up close visible brushstrokes, layered glazes and impasto highlights; a few loose strokes may break the outline, but the silhouette stays clean and readable. In sharp focus. Isolated on a fully transparent background, no floor, no walls, no other people, no text.
- **Prompt B:** attach your chosen A.
  > The exact same Kalaripayattu practitioner, same style, attire and lighting, now in mid-air at the peak of a high leaping kick: one leg extended straight up to head height, the other knee drawn up, arms balancing. Isolated on a fully transparent background, no floor, no text.

### AAL-21 · Mohiniyattam dancer (transparent)
- **Depicts:** a Mohiniyattam dancer in a slow, swaying pose, full figure, three-quarter view.
- **Costume accuracy:** a cream-white saree with a broad gold kasavu border, the front pleats fanned; hair in a round bun worn to the left side of the head, wrapped with white jasmine; gold temple-style jewellery (necklaces, earrings, waist belt) **without any deity figures**; ankle bells; subtle make-up.
- **Lighting:** warm lamplight from the left.
- **Aspect, size:** 2:3, 1024 × 1536. Delivered 1536 × 2304.
- **Transparent:** yes. **Variations:** 3.
- **Prompt:** attach AAL-00P and AAL-18.
  > A Mohiniyattam dancer of Kerala in a slow, graceful swaying pose, full figure, three-quarter view facing left, body gently curved, one hand in a soft mudra at shoulder height, painted in the hyperrealist style of the first attached reference: anatomically and materially exact, elegant, believable, not cartoonish. Accurate costume: a cream-white saree with a broad gold kasavu border, its front pleats fanned out below the waist; hair in a round bun worn to the left side of the head, wrapped with white jasmine flowers; gold jewellery at the neck, ears and waist with plain floral designs and no figures; small ankle bells. Lit only by warm oil-lamp light from the left, matching the second attached image. Hyperrealist oil painting: photographically real from a distance, but up close visible brushstrokes, layered glazes and impasto highlights; a few loose strokes may break the outline, but the silhouette stays clean and readable. In sharp focus. Isolated on a fully transparent background, no stage, no lamp, no other people, no text.

### AAL-23 · Kerala mural band (non-religious)
- **Depicts:**
  - A mural painted in the traditional Kerala mural style on lime plaster: bold, flowing black outlines and the five-colour palette (red ochre, yellow ochre, deep green, white and black).
  - The subjects are only nature: two great hornbills, the branches, roots and leaves of a banyan, lotus flowers and ornamental foliage.
  - Dense and decorative, like a band of wall painting.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048. It must tile left to right; I join two copies into the wide curtain.
- **Transparent:** no. **Layer:** transition. **Variations:** 3.
- **Prompt:**
  > A section of a traditional Kerala mural painting on old lime plaster wall, in the classic Kerala mural style with bold, flowing black outlines and the five traditional natural colours: red ochre, yellow ochre, deep green, white and black. The subject is only nature: two great hornbills with large casques among the spreading branches, hanging aerial roots and broad oval leaves of a banyan tree, with lotus flowers and dense ornamental foliage filling the space. Flat, decorative, richly detailed, with fine cracks and gentle age on the plaster. The left and right edges match so the painting repeats seamlessly side by side. No gods, no human figures, no religious symbols, no text.

### AAL-25 · Lamp flame (transparent)
- **Used in:** K8 (on the kalivilakku) and K11 (on the nilavilakku).
- **Aspect, size:** 1:1, 1024 × 1024. Delivered 512 × 512.
- **Transparent:** yes. **Variations:** 2.
- **Prompt:** attach AAL-00P.
  > A single oil-lamp flame painted in the hyperrealist style of the attached reference: a soft teardrop of warm light with a bright pale-yellow core and a deep orange outer edge, a gentle glow around it, its base narrowing to a point at the bottom centre of the image, calm and still. Hyperrealist oil painting: photographically real from a distance, but up close visible brushstrokes, layered glazes and impasto highlights; a few loose strokes may break the outline, but the silhouette stays clean and readable. In sharp focus. Isolated on a fully transparent background, no wick, no lamp, nothing else.

---

## Batch 9 · K11 Lamplight under the banyan (priority 2)

### AAL-22 · The banyan at night, with the nilavilakku (landscape)
- **Prompt:** attach AAL-12.
  > The exact same banyan tree, camera position and composition as the attached image, now at night: the canopy and pillar roots almost lost in deep blue-black darkness. On the granite seating at the foot of the trunk, at the right third of the frame, stands a slender polished brass nilavilakku, a traditional Kerala standing oil lamp, with a single lit wick. Its warm 1900 K flame casts a small soft pool of golden light on the stone, the nearest roots and the red earth; everything else falls gently into shadow. The upper and left parts of the frame are dark, calm and empty. Painted in oils on fine linen with photographic accuracy of light, form and material: from a distance it reads as a real photograph, but up close confident visible brushstrokes, layered glazes, thick impasto in the brightest highlights and softly blended passages in the shadows show that it is hand painted; toward the outer edges of the frame the finish loosens into freer strokes with faint traces of a charcoal underdrawing. Warm apricot highlights, slightly cool grey-green shadows, softly lifted darks, subtle linen canvas texture, restrained natural saturation. Everything in focus. No people, no other lights, no shrines, no text.
- **Aspect, size:** 3:2, 1536 × 1024. Delivered 3072 × 2048. **Variations:** 3.

### AAL-22M · Banyan at night, portrait
- **Prompt:** attach AAL-12M and AAL-22.
  > Apply the night and the lit brass nilavilakku with its small pool of light from the second attached image to the exact vertical composition of the first attached image. The lamp stands on the stone seating in the lower third; the top half of the frame is dark and calm. No people, no other lights, no text.
- **Aspect, size:** 2:3, 1024 × 1536. **Variations:** 2.

---

## Batch 10 · Transitions and texture (priority 1)

### AAL-24 · Leaf-edge silhouette (vectorised into the shared mask)
- **Aspect, size:** 3:2, 1536 × 1024. Pure black on pure white. **Variations:** 3.
- **Prompt:**
  > A flat graphic silhouette for a mask: a horizontal band of overlapping broad oval, blunt-tipped banyan leaves in pure solid black, forming a gentle, organic, irregular edge running across the full width of the image at about the middle height, the leaf tips rising and falling softly; everything below the edge is pure solid black, everything above it is pure white. Crisp edges, no gradients, no grey, no texture, no shadows. The edge meets the left and right sides at the same height so the band can repeat side by side seamlessly. Nothing else in the image.

### AAL-26 · Lime-wash paper texture (tile)
- **Aspect, size:** 1:1, 1024 × 1024. **Variations:** 2.
- **Prompt:**
  > A seamless tileable texture of a lime-washed wall in warm off-white, extremely subtle: soft cloudy mottling and faint broad brush strokes, very low contrast, evenly lit from the front with no shadows, no cracks, no stains, no dirt, no objects. The left and right edges and the top and bottom edges match so it repeats without seams.

---

## Derived by me (nothing to generate)

| ID | From | For |
|---|---|---|
| AAL-06s | Spray zone of AAL-06 | M-AMB-SPRAY |
| AAL-08r | Reflection strip of AAL-08 | M-AMB-RIPPLE |
| AAL-04C-night | AAL-04C regraded to lamplight | K11 |
| AAL-10w, AAL-08w | AAL-10 and AAL-08 regraded warmer | K6 Heritage and Refresh |
| AAL-13L, AAL-13R | AAL-13 split in two | K5a parting roots |
| OG image | AAL-01 with the headline | Social sharing |

## Real, not generated

| ID | What | Why real | Who | Used in |
|---|---|---|---|---|
| REAL-1 | Coordinator's photograph and first name | The real-face cue; a generated face would be a lie | Nivedith | Next to every button |
| REAL-2 | Photograph of the actual take-home pack (sample report, GP letter) | A generated report would be a fabricated medical record | MediVision via Bibu | K5c (gated) |
| REAL-3 | Banyan mark as vector artwork | A brand mark must be drawn and owned | Designer or us | Header, trust strip, footer |
| REAL-4 | Founders' photographs | Real people | Nivedith, only if approved | K11 (gated) |
| REAL-5 | MediVision logo, with permission | Their brand | Bibu | Optional |

## Per-image check before handing over

- [ ] ID in the file name
- [ ] No stray people, text, logos, religious figures or elephants
- [ ] Light matches the chapter's time of day
- [ ] Recurring elements match their master (the same hornbill, the same banyan, horizons at 62% for AAL-08 and AAL-10)
- [ ] Upscaled 2×, transparency intact where required, PNG, sRGB
