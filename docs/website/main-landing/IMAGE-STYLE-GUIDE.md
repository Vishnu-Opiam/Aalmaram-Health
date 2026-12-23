# Image style guide (applies to every generated image)

Paste **S** at the start of every prompt, unchanged. Add **K** for cut-outs.

**S.** Photorealistic miniature diorama photographed in a studio-clean way, as if a master model-maker built a
real Kerala landscape by hand at 1:50 scale and a landscape photographer lit it with real morning sun. Real
materials: wet moss, living leaves, laterite stone, weathered teak, terracotta tile, brass. Camera about 12
degrees above eye level, 85 mm lens, everything in sharp focus. Light: clear 9 am sun after rain, from the
UPPER LEFT, about 35 degrees high, soft-edged shadows falling to the right, cool sky fill in the shadows,
tiny water droplets on leaves. Palette: deep forest green #14352A, fresh leaf green, warm cream #F7F1E3,
ochre #C4892E, terracotta, pale aqua water. Natural colour, gentle contrast, no orange-teal grade, no haze
glow, no HDR. No people, no animals unless asked, no text, no letters, no logos, no flags, no religious
figures.

**K.** Isolated on a fully transparent background (PNG with alpha). Only the object described: no ground plane,
no cast shadow outside the object, no backdrop, no frame. The whole object is visible with a clear margin on
every side.

**Islands (I).** The island is one compact, irregular oval of land seen whole, about three times as wide as its
bank is high, with a low mossy laterite bank and a clean, nearly flat waterline along the bottom. No water is
drawn.

## Check every image before accepting it
1. Light from upper left, shadows to the right. 2. Same lens height as the hero island. 3. Nothing melted,
duplicated or impossible (roof tiles, boat hull, net poles, tree joints). 4. No letters or fake writing. 5. No
halo or green fringe on the cut-out at 200 percent on both cream and dark green. 6. Put it beside the hero
island: does it look like the same model-maker and the same morning? If not, regenerate.

## Asset list

These images are modelled and rendered, not generated. Python scripts in `scripts/islands/` build each scene in
Blender 5.1 (Cycles) from procedural geometry and shaders, with one shared sun, lens and set of materials. Nothing is
downloaded. The light, palette, checks and "never show" rules in this guide still apply; the prompt wording above does
not. One rule changed: each island now carries its own pool of real reflecting water that fades to nothing.

An id is done when it appears in `src/components/site/home/images.json`.

1. Follow `D:/f1/renders/GPU_BOARD.md`, then `sh scripts/islands/r.sh <id> <samples> <scale>` (scale 1 = full size).
2. Check the render, then `python scripts/islands/finish.py <id>` writes `masters/<id>.png`.
3. `node scripts/home-images.mjs "D:/f1/renders/aalcare-islands/masters" <id>` writes the web files.

**Building films** (2026-12-23): `scripts/islands/build.py` takes the finished scene apart into its own tiles, stones, branches and
blades and gives each a start time (`PLAN` and `TIMES`), so the last frame is the picture above. `sh scripts/islands/tests.sh <id>`
renders seven small frames to judge the order; `sh scripts/islands/films.sh <id>` renders all 60, resumes if stopped, and packs them with
`scripts/home-builds.mjs`. Change an island's model and its film must be rendered again, or the two will not meet.

| id | Script | Frame | What is modelled |
|----|--------|-------|------------------|
| hero-island | hero.py | 2700x1800 | Banyan with a clumped crown, strand trunk, hanging and rooted aerial roots; round laterite seat with a granite top and steps; brass lantern, clay pots; jetty and stitched canoe; hibiscus, ferns |
| isle-heritage | stories.py | 1700x1275 | Chinese fishing net; limewashed spice store with blue-green shutters and a tiled roof; two sacks, clay jars; frangipani, two coconut palms |
| isle-nature | stories.py | 1700x1275 | Tea hill in contour rows, a stand of silver oaks, small waterfall, moored houseboat |
| isle-fun | stories.py | 1700x1275 | Sand beach, three coconut palms, ochre kayak and paddle, cream parasol and stool, tea stall |
| isle-refresh | stories.py | 1700x1275 | Dyed cloth drying on a line; tiled veranda, dress form in pinned linen, folded cloth and bolts, oval mirror, towels and clay bowl, potted plants |
| isle-ayurveda | stories.py | 1700x1275 | Teak pavilion with a hipped tiled roof and no finial, bench and cream cloth, brass uruli with jasmine, oil bottles, herb beds, rolled mat, banana plants |
| cloud-1, cloud-2, cloud-3 | objects.py | 2000 to 1700 wide | Volumetric clouds: broad, tall, thin wisp |
| far-shore | objects.py | 3400x440 | Distant palms and broad-leaved trees with two small houses; runs off both sides |
| near-left, near-right | objects.py | 1100x1650 | Out-of-focus banyan leaves and ferns; the right one adds a palm frond |
| obj-car | objects.py | 1200x1050 | Not a car: a wooden arrivals board with the banyan mark and no words |
| obj-breakfast | objects.py | 1200x900 | Brass plate, banana leaf, two appams, bowl of stew, steel tumbler of coffee |
| obj-boat | objects.py | 1500x900 | Houseboat, side three-quarter view |
| obj-suitcase | objects.py | 1100x1000 | Tan leather suitcase, blank tag on a green cord, cream cloth with a gold border |
| leaf-1 | objects.py | 1100x800 | One banyan leaf from above. There is no leaf-2: the page does not use it |
| under-tree | objects.py | 2400x1350 | Opaque plate: two cane chairs, teak table with two steel tumblers of tea, lower right; calm water on the left |
| water-1 | objects.py | 2700x900 | Rippled water, solid at the foot, fading out at the top |

Never show or suggest: our clinic, our doctors, our hotels, our staff, patients, medical equipment.
