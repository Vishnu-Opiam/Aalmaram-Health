# 10 · Layer plan (2026-12-18)

The first build used one flat painting per scene, so nothing could move against anything else
(the boat floated on the bank, the hornbill slid across as a single still). Every scene is now
rebuilt from depth layers that stack back into one painting, and every animal moves as a
sprite (a wingbeat cycle) along a path, not as a sliding still.

Style for every layer: the approved hornbill (`incoming/AAL-00P_approved.webp`) — hyperrealist
oil painting, fine visible brushwork, warm light, soft painterly edges. Each layer is made in
ChatGPT from the current painting as the composition reference, one layer per request, so the
layers line up.

Rules for each file
- 3:2 landscape at the master size (1536×1024), same framing as the reference, unless noted.
- L0 (sky) is opaque. Every other layer is a cut-out: transparent PNG, or a flat pure green
  (#00FF00) background when transparency fails; the pipeline keys it out.
- A layer extends past what is visible behind the layer in front (overpainting), so parallax
  never opens a hole.
- Depth: how far a layer moves for one screen of scroll. 0 = fixed, 1 = moves with the page.

## K1 · Munnar tea hills at dawn (hero)
| id | layer | depth | motion |
|---|---|---|---|
| 01-L0 | dawn sky, sun glow low on the right | 0.05 | — |
| 01-L1 | far blue-violet ridges | 0.12 | — |
| 01-L2 | low cloud and mist band | 0.2 | drifts sideways on a loop |
| 01-L3 | mid tea hills, silver oaks, rows of tea | 0.35 | — |
| 01-L4 | near tea bushes, bottom edge (existing AAL-03) | 0.8 | — |
| 04-fly | hornbill wingbeat, 8 frames, side view | sprite | flies out of the mist toward the viewer, banks and leaves left |

## K2 · Waterfall
| 06-L0 | sky and far forest haze | 0.05 |
| 06-L1 | cliff with the falls | 0.2 | falling water: a looping masked strip |
| 06-L2 | pool, rocks, spray | 0.4 | spray breathes |
| 06-L3 | pepper vines and cardamom, right edge (existing AAL-07) | 0.9 | passes the lens |

## K3 · Backwaters
| 08-L0 | dawn sky | 0.05 |
| 08-L1 | far palms and paddy horizon | 0.15 |
| 08-L2 | water surface with reflections, no boat, no birds | 0.15 | slow shimmer |
| 08-L3 | near bank palms, left | 0.45 |
| 08-boat | kettuvallam on its own waterline and reflection, transparent | on the water line | drifts left |
| 08-post | wooden stake in the water, right | 0.7 |
| 09-sit / 09-fly | kingfisher sitting; kingfisher wingbeat, 6 frames | sprite | takes off across the water |

## K4 · Old Kochi port
| 10-L0 | golden sky | 0.05 |
| 10-L1 | sea and horizon | 0.1 | ships sail along the horizon line |
| 10-L2 | Chinese fishing nets on the jetty | 0.35 | net lowers slightly with scroll |
| 10-L3 | shoreline, house and tree, left | 0.6 |
| 11a–e | the five ships (existing) | on the horizon |

## K5 · Under the banyan
| 12-L0 | courtyard wall and back trees | 0.05 |
| 12-L1 | banyan trunk and platform | 0.2 |
| 12-L2 | hanging aerial roots, left and right | 0.5 | part as we walk in |
| 12-L3 | canopy leaves along the top | 0.8 |
| 04-land | hornbill landing, 6 frames | sprite | lands on the branch |

## K7 · Varkala cliffs at sunset
| 17-L0 | sunset sky with the sun | 0.03 | sun sinks |
| 17-L1 | sea with sun path | 0.1 |
| 17-L2 | red cliffs and beach | 0.3 |
| 17-L3 | palms, left | 0.6 |

## K8 · After dark
| 18-L0 | empty lamp-lit stage, back wall | 0.05 |
| 18-L1 | the nilavilakku lamp alone | 0.3 | flame flickers |
| 19, 20a, 20b, 21 | performers (existing cut-outs) | 0.4 |
| 23 | mural curtain (existing) | wipe |

## K11 · Lamplight under the banyan
| 22-L0 | night courtyard, sky | 0.05 |
| 22-L1 | banyan at night | 0.2 |
| 22-L2 | lamp on the platform | 0.35 | flickers |
| 22-L3 | hanging roots, front | 0.7 |

## Phones
Portrait versions are not separate paintings any more: the same layers are positioned for a
tall frame (each layer is wide enough to crop to 9:19 around its subject).

## What was built (2026-12-18)

Every scene chapter now stands on layers; the plan above was the brief, this is what shipped.

| chapter | layers (depth) | animals and loops |
|---|---|---|
| K1 hills | 01-L0 sky and ridges (.04), 01-L2 mist (.16, drifts), 01-L3 tea hills (.42), 03 near tea (.9) | 04-fly sweeps in close from the right on load and glides away into the hills, once |
| K2 falls | 06-L0 falls and spray (.06), 06-L2 near tree and rocks (.5), 07 vines | the arrival mist now clears completely |
| K3 backwaters | 08-L0 far bank and water (.05), 08-L2 near palms (.3), 08-boat on the water (.14), 08-post stake (.6) | boat bobs and glides upstream with a painted-in-CSS reflection; 09-sit kingfisher takes off from the stake as 09-fly and skims the water |
| K4 old port | 10-L0 sky and sea (.04), ships on the horizon (.06), 10-L2 nets (.24), 10-L3 shore, house, tree (.5) | camera walks along the shore; five ships cross; title haze where a net pole crosses |
| K5 banyan | 12-L0 courtyard (.05), 12-L1 trunks and roots (.32), 12-L3 canopy (.7) | dolly in under the tree; 04-fly glides in, 04-land steps frame by frame with the scroll and stays perched on the right limb |
| K7 coast | 17-L0 sky, sun, sea (.03), 17-L2 cliffs and palms (.38) | 04-fly crosses in front of the sun |
| K8 art forms | 18-L0 stage (.05), 18-L1 nilavilakku (.28), mirrored | flames breathe |
| K11 lamplight | 22-L0 night courtyard (.05), 22-L2 lamp (.05), 22-L1 banyan (.3) with 04c-night | flame breathes |

How it works (landing.css, "Depth-layer scenes"): a `.scene` is a 3:2 box covering its stage and a
size container, so every layer offset and flight path is in painting units (cqw, cqh). Each `.px`
layer fills it, is scaled up by its depth so parallax never shows an edge, and moves by its depth
times the chapter's camera move (`--px-x0/x1`, `--px-y0/y1`). `focusX` picks the part of the
painting a phone keeps. Sprites are horizontal strips stepped with `steps()`: on time for wingbeats,
on the scroll for the banyan landing.

Pipeline notes: layer sources live in `Downloads/aal/layers/`; `scripts/landing-images.mjs` keys
green-screen sources itself (`scripts/landing-key.mjs`), with `warm: true` for the net cloth and
`warm: "flame"` for lamp flames, which the generator tints with the screen. `scripts/landing-sprites.mjs`
aligns and packs sprite sheets. The flat plates these replace were removed; `01-1200.webp` stays as
the social preview image.

Also fixed on the way: the last chapter (K11) had no screen to be revealed under the paper, so the
footer arrived before the lamplight was ever clear.

## Camera, depth of field and water (2026-12-18, second pass)

- **Camera.** Each scene has one, driven by registered numbers the chapter animates with its scroll
  (`cam-k1` … `cam-k11`, `cam-k8-phone` at the end of landing.css): `--zoom` with `--zx/--zy` (the lens and
  where it looks), `--cx/--cy` (sideways dolly, so near layers travel further), `--cz` (walking forward),
  `--fx` (phones pan by it), `--focus` and `--dof`. Moves run while a chapter is pinned
  (contain 0% to `--S`) and hold their first and last frames either side. Still pages keep each chapter's
  resting values, depth of field included.
- **Depth of field.** `scripts/landing-soft.mjs` writes a 512px blurred copy of every scene layer
  (`<id>-soft.webp`, a few KB each). `Depth` stacks it over the sharp layer and its opacity is
  how far that depth is from `--focus`. Boats, birds and ships on a depth get a matching CSS blur.
- **Water.** `water.ts` redraws the sea below a horizon line through a small WebGL wave shader with
  glitter in the sun's path (coast and port). It runs only on screen, with motion allowed and not in lite
  mode; the painting under it is the fallback.
- **K8 rebuilt.** One courtyard theatre (25-L0) with three full-length performers cut out on green
  (25-kk Kathakali, 25-mo Mohiniyattam, 25-ka Kalaripayattu) at their own depths. The camera starts wide,
  then travels right to left, framing and focusing one performer at a time while its card says what it is,
  where to see it and how long to allow. Phones pan instead of zooming. The old stage, mural curtain and
  Kalari plates are gone.
- **Real photos** in the week windows: see photo-credits.md.
- **Perches** are measured, not eyeballed: the kingfisher's toes on the stake top, the banyan hornbill on the
  limb, and the night hornbill lands on the platform beside the lamp (landing frames, once).
