# Changelog

## 2026-12-02 — Stage 1: empty street structure

- Scaffolded Vite + React + TypeScript with three, @react-three/fiber, drei.
- OSM import pipeline: `osm:fetch` (raw) and `osm:build` (projected, clipped).
- Scene renders ground slab, pedestrian paving, paths and building massing.

## 2026-12-02 — District map

- Added a 500 m × 500 m 3D district map (`MAP` in `site.ts`, `map.json`).
- `osm:build` now extracts any extent; road classes widened to trunk…service.
- HUD buttons switch between street and district views; site outlined in the map.

## 2026-12-02 — One model, walk controls

- The 500 m × 500 m map is now the street model itself; the separate
  300 m × 100 m site, `map.json` and the view switch are gone.
- Walk mode: WASD to move, arrow keys to turn the head, Shift to run.
- Labels are hidden while walking (DOM overlays show through walls).

## 2026-12-02 — Shops, greenery, mouse look

- Electronics storefronts generated on walls that face pedestrian paving.
- Planters with bougainvillea and box hedges along the mall axis, plus trees.
- `osm:build` keeps the pedestrian centreline as an undrawn `axis` path.
- Walk mode: drag the mouse to look around.

## 2026-12-02 — Jump, sprint, flight

- Space jumps; double-tap W runs until W is released.
- Double-tap Space toggles flight: Space rises, Shift sinks, landing ends it.
- Vertical physics live in `src/scene/motion.ts`.
- Mouse drag inverted on both axes: the view now turns toward the pointer.

## 2026-12-02 — Hand-drawn style

- Ink outline post-process (`InkPass`, `ink.glsl.ts`) with drifting, pressure-varying lines.
- All materials replaced by flat toon `Paint` in the reference palette (`pigment.ts`).
- Buildings articulated into podium, tower, bands, parapets, plant rooms (`massing.ts`).
- Canvas renders at ≥2× device pixels, without tone mapping.

## 2026-12-02 — Named stores

- 12 named stores in `src/street/tenancy.ts`, each with its own sign board.
- Stores whose recorded building is on the slab (赛格广场, 华强电子世界) take
  that building's mall-facing bays; the rest spread evenly along the mall.

## 2026-12-02 — Physics: true g

- Gravity is now standard g = 9.81 m/s² (was 20). Jump speed is 4.2 m/s, so jumps still peak near 0.9 m.
- In flight, Shift is now a free fall: downward speed builds by g each second
  instead of a constant 8 m/s. Releasing Shift or pressing Space ends the fall.

## 2026-12-02 — Stores from AMap

- `pnpm amap:fetch` (`scripts/amap.ts`) pulls the 20 nearest shops and
  restaurants from AMap place/around, shuffles them into `src/street/amap.json`.
- `tenancy.ts` now reads that file; the hand-written 12 stores are gone.
- Signs show the name without the branch suffix and the AMap category.
- `.env.op` references the AMap key in 1Password.

## 2026-12-02 — Textures, species, levels of detail

- `pnpm textures` writes paving, glass, shrub and flowers tiles to `public/textures`.
- Textures applied to mall paving, building walls, hedges, topiary and flower carpets.
- Six species placed as plants; Quaternius CC0 models in `public/models`.
- Plant detail levels 0/1/2 with distance-based `auto`; HUD switch.
- Ink pass swaps normal materials per mesh and inks foliage at 30 % strength.

## 2026-12-03 — Canal, lake, grass and water textures

- `src/street/water.ts` lays a canal along the mall axis with a lake at the centre and footbridges.
- Ground and paving are cut with holes so the water sits below street level.
- New `grass` and `water` tiles; lawns use grass, the shrub tile is denser.
- Banyan foliage desaturated and dimmed. Walk start moved beside the canal.

## 2026-12-03 — Weather: blue sky and clouds

- The flat paper background is replaced by a sky dome (`Atmosphere.tsx`) that follows the camera, so it never ends.
- Clear weather (default): the horizon is pale and the sky deepens to a near-Klein blue overhead.
  A printed sun disc sits where the shadow light stands. There are no clouds.
- Cloudy weather: flat two-tone clouds with ink rims, drifting on a layer overhead.
  Cover eases in with a 4 s time constant, the sunlight drops from 1.9 to 0.45, and the sky goes grey.
- HUD: ☀ Clear / ☁ Cloudy buttons. Scene lights moved from `Scene.tsx` into `Atmosphere`.

## 2026-12-03 — Plain shrubs, boats, two bridges

- Hedges, topiary and green crowns return to plain cel shading; no leaf texture.
- Water animated with a second, transparent `ripples` layer moving against the first.
- Exactly two footbridges; three boats (`Sampan.tsx`), one on the lake.
- Lake narrowed to 18 m and planters step around it, restoring all 24 beds.

## 2026-12-03 — Building entrances

- Named buildings get main entrances (`src/street/entrances.ts`): one per 10
  shop bays, at least one, placed in free bays facing the mall.
- Entrance: dark doors, glazed sides, gilt name plate with 入口, deep portico.
- Bays now record their building and the paving they face (`frontage.ts`).

## 2026-12-03 — Cooler sky

- Sky pigments shifted from violet-blue towards cerulean: less red in the
  zenith, horizon, overcast grey and clouds (`SKY` in `weather.ts`).

## 2026-12-03 — Physics: depth and collision

- New `src/physics/` domain. `motion.ts` moved here from `scene/`.
- `relief.ts` builds solids from the same generators the scene draws. Buildings are prisms up to
  roof height, planters 0.5 m, bridge decks 0.24 m with 0.8 m rails, and trunks of about 3 % of
  tree height. The canal and lake are pits with their bed at −0.6 m.
- `collision.ts`: an 8 m grid index. The walker is a 0.3 m-radius cylinder probed at nine points.
  It can step up 0.35 m. Moves are split into 0.1 m substeps so a sprint cannot pass through a rail,
  and a blocked move is retried along each axis so walkers slide along walls.
- Vertical motion stands on a variable floor: you can land on planters, bridges and roofs,
  fall into the canal under g, and need a jump to climb out.
- `pnpm test` (`node --test`, no new dependencies): 7 tests on the real street.

## 2026-12-03 — Jensen on the lake boat

- `Jensen.tsx`: cartoon figure (grey hair, glasses, leather jacket, graphics card) at the bow of the lake boat.

## 2026-12-03 — Physics: solid shrubs

- Bougainvillea mounds collide with a radius of 0.5 × height, a little inside the drawn crown.
- Topiary collides as its whole ball (0.8 × radius) rather than just its stem, so it stops a
  walker on the planter at head height.
- Box hedges collide as two stepped tiers (tops at 1.4 m and 1.8 m above the paving). A jump from
  the bed reaches the lower tier.
- New test (8 in all). Turning off the hedge solids or the shrub solids makes it fail.

## 2026-12-03 — HUD toggle, key fallback

- Top-right button (or H) hides and shows the HUD text; the choice persists.
- Walk keys fall back to `event.key` when `event.code` is empty, so input
  methods or virtual keyboards that omit it no longer drop D (or any key).

## 2026-12-03 — Pedestrians

- `crowd.ts`, `Cutout.tsx`, `Crowd.tsx`: thirty cutout-style people walking lanes along the mall.

## 2026-12-03 — Model heads, Guzey

- `scripts/heads.ts`, `scripts/glb.ts`: extract six CC0 Quaternius heads to `public/models/heads`.
- `Head.tsx`: pedestrians wear those heads, replacing the ball hair and drawn eyes.
- Alexey Guzey added as a named walker near the walk start.

## 2026-12-03 — Hair only, Guzey aboard

- Whole model heads dropped; cutout faces return with six imported hairstyles (`scripts/hair.ts`, `Hair.tsx`).
- Guzey moved from the towpath to the stern of Jensen's boat, with sweater, grey scarf, coffee and book (`Guzey.tsx`).
- Guzey moved again: seated on the lake coping, facing the water (`Cutout` gained a `seated` pose).
- Yudhister added beside Guzey on the lake coping, holding Récoltes et Semailles (`Yudhister.tsx`).

## 2026-12-03 — Glasses, afros, dreadlocks

- `looks.ts` split from `crowd.ts`; African and Arab pedestrians added (mix 11/6/6/4/3).
- `Coils.tsx`: afro and dreadlocks. `Glasses.tsx`: round or square rims on about a third of people.
- Mohawk hairstyle removed.

## 2026-12-03 — Longer hair for Yudhister

- `Look.hairFall`: optional hair hanging behind the head below the jaw,
  drawn by `Cutout`; the hair models alone stop at the jaw.
- Yudhister's hair now falls past his shoulders (`hairFall: 0.32`).

## 2026-12-03 — Acoustics: water and leaves

- New `src/acoustics/` domain. `field.ts` takes its sources from the street generators: points every
  2 m along the canal and lake edges, and every plant weighted by height. For a listener's position
  and facing it gives a gain and pan per voice. `mixer.ts` loops the clips gaplessly with Web Audio.
- Volume follows a cubic window that is silent at 80 m (the full-detail plant range), multiplied by a
  spreading law: 1/√r for the canal as a line source, 1/r for each tree. Leaves sum with soft
  saturation. The first version summed without spreading and sat at full volume everywhere in the
  mall; a test now requires the rustle to swell under a tree.
- `Soundscape.tsx` runs in Walk mode only, starts on the first click or key, and has a 🔊/🔇 HUD toggle.
- `public/sounds/`: water.mp3 (Brook sound, TwoWings, CC BY 3.0) and leaves.mp3 (Rustling leaves,
  Gravity Sound, CC BY 4.0), crossfade-looped, mono, about −24.5 LUFS. Processing is in SOURCES.md.
- Tests: 13 in all (5 acoustics).
- `Eyes.tsx`: one walker in five tracks the camera with their pupils.

## 2026-12-03 — Short blond hair for Alexey

- New 'crop' hair style (`Hair.tsx`): a close cap over the skull, clear of
  the forehead and down to the nape; shorter than any of the hair models.
- Guzey now wears it in blond (#d9b46a) instead of tousled brown.
- Guzey wears round glasses; his book has a navy PROGRESS STUDIES cover on
  both faces.
