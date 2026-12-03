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
- Guzey's book re-lettered as Gaidar's Гибель империи, a Russian economic history.
- Yudhister's hair falls to the hem of his sweater (`hairFall: 0.53`).
- Guzey switched from the built crop to the loaded 'parted' model, the only
  short one ('tousled' has a ponytail at the back). 'crop' stays available.
- Hair fall reshaped: a straight-sided sheet behind (a tapering ball hid
  behind the back) plus two locks over the shoulders, so the length shows from
  the front, which is how Yudhister is seen across the canal.

## 2026-12-03 — Glances

- Half the pedestrians (`Look.glances`) turn their heads towards the viewer
  when within 12 m: up to ~35° across and a slight nod, eased, for about 3 s
  of every 7, each on its own rhythm (`src/scene/Gaze.tsx`).
- Head, hair, eyes, glasses and mouth turn; body and long hair stay put.
- Guzey glances; Yudhister does not.

## 2026-12-03 — Faces: nonchalant, smug, happy

- `Look.mood` (nonchalant, smug or happy) is set on half the crowd by an index stride (11 mod 6):
  five people per mood, spread across all origin groups. Using the index rather than the random
  stream keeps everyone's existing looks the same.
- `Expression.tsx` draws brows, upper lids and mouth for each mood. Brows alone could not tell
  nonchalant from smug, so the lids and mouth complete each expression. People without a mood keep the
  plain flat mouth.
- Brows first sat on the forehead, where every fringe except crop and long buried them. Floating them
  over the fringe did not help: dark brows vanish on dark hair. They now sit on the eyes' upper rim,
  which was checked across all eight hair styles (`examples/moods.png`).
- `figure.ts` holds the head and face proportions shared by `Cutout`, `Eyes` and `Expression`.

## 2026-12-03 — Instancing

- The frame rate was low because nearly every object was its own draw call, and the ink pass draws
  the scene twice (plus the shadow pass). Counted from the data: about 1,100 blossom and fruit
  balls, 400 shopfront boxes, 190 plant meshes mounted three times over for the level switch, and
  40 tufts on each afro.
- Plants: one instanced mesh per species for trunks, crowns, accents and each mesh of the model.
  The model's geometry is used as loaded, once, for every plant. A plant changes level by moving
  between batches; batches are rewritten only when some plant's level changes.
- Shops and entrances: every fitting is a box, so the frontage is one cube in a batch per paint and
  per sign text (`shopfront.ts` replaces `Entrance.tsx`). Planters, hedges, topiary and trunks use
  the same `Batch`, replacing drei's `Instances`, which recomputed every placement each frame.
- Afro and dreadlocks are welded into one geometry each. Faces are hidden beyond 70 m (`Near.tsx`).
- Levels 0 and 1 of bougainvillea now share one textured crown in automatic mode; the detail
  buttons still show the plain ball at 0.
- Not changed: people's bodies (about ten meshes each), the 4096 px shadow map redrawn every
  frame, and rendering at 2× or more. Not checked in a browser.

## 2026-12-03 — Paving: gray stone, laid stone by stone

- The beige `paving.svg` tile is gone (from `public/textures`, `TEXTURE` and the texture script).
- `street/tessellation.ts` lays every stone by scanline over the paving outlines minus the
  water: pale 1.2 m × 0.4 m slabs along the mall in running bond (half slabs where the bond meets
  an edge or a dark block), and dark 0.8 m squares in two
  bands along each side of the axis and in a block across the aisle at each planter gap.
- `scene/Pavers.tsx` draws them through `Batch`: one unit square, about 61 000 copies, each with
  its own matrix and slightly uneven colour. The paving outline below is now gray bedding
  (`PIGMENT.grout`) that shows in the 1.5 cm joints.
- Span arithmetic and scanlines live in `street/intervals.ts`.
- `tests/tessellation.test.ts`: 5 tests (proportions, stone shapes, nothing in water or off
  paving, dark bands either side, no overlaps).

## 2026-12-03 — Head tracking

- `Look.tracks`: the head stays on the player (camera) for as long as they are
  within 25 m, turning up to ~70° either way and holding at that limit when
  the player goes further round, rather than snapping forward.
- Yudhister and Guzey track, and their pupils follow (`watchful`). Guzey no
  longer uses the occasional glance; the rest of the crowd still does.

## 2026-12-03 — Crowd clearance

- Pedestrians no longer walk through planters, shrubs, hedges, topiary or trunks.
- `physics/clearance.ts`: each route point shifts sideways by the least amount that clears
  every nearby obstacle (each convex solid, grown by a 0.4 m body, blocks one interval of shift:
  a one-dimensional LP solved by Cyrus–Beck clipping). Legs that still clip are split at their
  middle and re-solved, up to four times; impassable stretches end the route.
- `Relief.around(box)` returns the grid's solids near a box; the crowd shares the walker's relief.
- Test: every crowd route stays clear of the walker's collision probes.
- Long hair follows the head turn (`Drape.tsx`, moved out of `Cutout.tsx`):
  the back sheet and front locks twist about the neck axis. They turn fully at
  the scalp and 30 % at the tips. Damped springs (40 → 9 rad/s, ζ 0.45) make
  the ends trail and settle a moment after the head.

## 2026-12-03 — Splashes instead of a brook

- Removed the looped water ambience; `field.ts` now has the leaves voice only.
- `physics/gait.ts`: a plunge cue when the feet go below the water surface (strength from the
  fall speed), then a wading cue every stride at 1.5 Hz while moving faster than 0.5 m/s in water.
- `acoustics/splash.ts` synthesises each splash (band-swept noise and a falling plop, jittered);
  `cues.ts` carries cues from WalkControls to the Soundscape's mixer, so mute silences them.
- `Relief.wet()`; `WATER_LEVEL` moved to `street/water.ts` and shared with the drawn surface.
- Tests: gait cadence and plunge strength; wet in the canal, dry on a bridge.

## 2026-12-03 — Lakeside conversation

- Yudhister and Guzey talk now and then (`street/dialogue.ts`): six short
  exchanges on category theory and the progress of science, with 22 s of
  quiet between them. The first starts 5 s in.
- Speech bubbles (`Speech.tsx`) are canvas-drawn planes that face the camera,
  so walls hide them (unlike the DOM labels). They pop in and out.
- Mouths (`Articulation.tsx`) follow the line letter by letter: open on vowels,
  partly open on consonants, shut at spaces; eased so letters blur into syllables.
- `MOUTH` moved to `figure.ts`; `tests/dialogue.test.ts` checks the timeline.
- Fixed a black box round speech bubbles: the ink pass traced the plane's
  full rectangle. The bubble now cuts out its empty corners (`alphaTest`) and
  gives the ink pass a matching cut-out (`userData.inkMaterial`).

## 2026-12-03 — Footsteps by material

- Steps sound only while moving on a surface: one per stride at 1.5 Hz (3 Hz running), plus
  one on landing faster than 2.5 m/s. Standing still or airborne is silent; water likewise.
- Solids carry a `material`; paving is a new `skin` solid (flat, street level, no collision).
  `Relief.material(p, floor)` names what is underfoot: stone, asphalt, wood, grass, foliage
  or concrete. The step's sound is read each stride, so it switches as the surface changes.
- `acoustics/footstep.ts` synthesises each material; `noise.ts` is shared with splashes.
- Crowd avoidance (`pacing.ts`, `throng.ts`, `contact.ts`) is wired in but paused, not yet
  checked in the browser.

## 2026-12-03 — Torus street

- ∞ Torus toggle in Walk mode: the slab's opposite edges are joined (periodic boundary
  conditions, `physics/torus.ts`). The walker wraps instead of stopping at the edge.
- `scene/images.ts`: InkPass draws the eight neighbouring copies of the scene into both its paint
  and normal targets by moving the camera one slab the other way. No geometry is duplicated; the
  sky is drawn once, the shadow map is reused, and copies out of view or beyond 470 m are skipped.
- The ink composite fades paint and ink into the horizon colour (`haze.ts`, kept in step with the
  weather) from 120 m to 470 m on a torus, measured to the nearest surface around each pixel so
  outlines on the sky fade with their objects.
- Plant level of detail and near-only face detail use the nearest-image distance on a torus.
- `tests/torus.test.ts`: 4 tests.

## 2026-12-03 — Bumping into people

- A pedestrian you bump into turns their head to look at you for 2 s
  (`Agent.heedUntil` in `throng.ts`, read by `Gaze` through `Cutout`'s `heed`).
  The turn is quick (9/s) and as wide as tracking.
- A bump is the start of contact (`touching` in `contact.ts`: 0.75 m between
  centres). Contact ends only 0.3 m further apart, so leaning on someone, or
  separation jostling you both, does not re-trigger it.
- `tests/bump.test.ts`.

## 2026-12-03 — 110 bpm; quiet trees in the river

- Walking cadence is 110 steps a minute (was 1.5 Hz = 90), running 180; wading splashes keep
  the walking pace. `WALK_BPM` and `RUN_BPM` in `gait.ts`.
- The leaves' rustle fades out while the walker stands in the canal or lake (`cues.immerse`).
