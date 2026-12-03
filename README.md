# walking-street

A three.js model of Huaqiangbei walking street (华强路步行街, Shenzhen) and the
blocks around it: a 500 m × 500 m slab centred on the south stretch of the
mall beside SEG Electronics Market. React + TypeScript + react-three-fiber.
Street structure is imported from OpenStreetMap.

![overview](examples/overview.png)
![walk](examples/walk.png)

| Looking up, clear                    | Cloudy                                 |
| ------------------------------------ | -------------------------------------- |
| ![clear sky](examples/sky-clear.png) | ![cloudy sky](examples/sky-cloudy.png) |

## Current state

Street structure from OSM (ground slab, pedestrian paving, roads, footways,
building massing at OSM heights) plus generated street life. No facades above
the ground floor, metro entrances or people yet.

Weather: an unbroken deep-blue sky with a printed sun by default. The ☀ Clear /
☁ Cloudy buttons drift the sky to ink-rimmed, cel-shaded clouds over a few
seconds; the sunlight dims and shadows soften with the cover.

- Style: follows `stylereference.jpeg` — flat cel-shaded pigments on warm
  paper with wobbly black ink outlines traced in screen space, rendered at 2×
  or more. Buildings are split into podium, set-back tower, floor bands,
  parapets and rooftop plant so the ink has forms to trace. Surfaces are plain
  colour; textures are a later stage. No people.
- Drawing cost: repeated things are instanced — one base geometry held once
  and drawn at every placement in a single call (`Batch.tsx` for static
  things; `Plants.tsx` moves plants between per-level batches). Level of
  detail is automatic for plants only (model within 80 m, ball with accents
  to 240 m, plain ball beyond) and for faces (hidden past 70 m). Buildings,
  shops and bodies have one level. Not yet measured in a browser.
- Paving: gray stone laid stone by stone (`tessellation.ts`, drawn by
  `Pavers.tsx` as one batch of a single unit square, about 61 000 copies).
  Pale 1.2 m × 0.4 m slabs run along the mall in running bond; two dark
  bands either side of the axis (9.6–12 m and 16.8–19.2 m out) and a dark
  block across the aisle at each gap between planters are laid in 0.8 m
  squares of uneven tone. Open 1.5 cm joints show the gray bedding below.
- Textures: hand-inked, seamless SVG tiles in `public/textures` — `glass` (building walls), `grass` (planter lawns), `water`
  and the transparent `ripples` overlay (canal and lake), `flowers`
  (bougainvillea carpet and mounds). Glass, grass and flowers are drawn
  near-white and tinted in the scene. `shrub` is generated but not applied:
  hedges, topiary and tree crowns use plain cel shading. Regenerate with
  `pnpm textures`, or replace a file with a painted one of the same name.
- People: thirty cartoon pedestrians (11 Chinese, 6 Russian, 6 Indian,
  4 African, 3 Arab) in
  the same paper-cutout style pace lanes along the mall — towpath, planter
  walks and shopfront promenades — hopping from foot to foot. They differ
  only in complexion, hair and clothes. Seeded, so the crowd is the same on
  every load. They stay off the road crossing and do not avoid each other.
  Faces are the drawn cutout kind; hair is one of five styles lifted from
  Quaternius's CC0 characters by `pnpm hair` into `public/models/hair` and
  stretched over the ball head in each person's hair colour. Afros and
  dreadlocks are built in the scene (`Coils.tsx`). About a third of people
  wear round or square glasses (`Glasses.tsx`). One in five follows the
  camera with their pupils (`Eyes.tsx`). Half wear an expression
  (`Expression.tsx`), five each:
  - nonchalant: low, level brows on heavy lids, a flat mouth;
  - smug: one brow cocked, lids lowered, a smirk on the cocked side;
  - happy: raised, rounded brows, wide eyes, a smile.

  Brows sit on the eyes' upper rim, a cartoon convention, so no fringe hides them.

  ![nonchalant, smug, happy across every hair style](examples/moods.png)

- Water: an invented canal, 5 m wide, runs down the mall centreline and
  swells into an 18 m lake at the site centre. It is cut into the ground, edged
  with stone coping, and stops short of roads. Two footbridges cross it and
  three covered boats bob and wander on it. A cartoon Jensen Huang stands
  at the bow of the lake boat (`Jensen.tsx`; no free STL of him was found).
  Alexey Guzey sits on the lake's edge beside it, legs over the water
  (`Guzey.tsx`: sweater, grey scarf, coffee, Gaidar's Гибель империи). Yudhister sits next to
  him with long hair and a copy of Récoltes et Semailles (`Yudhister.tsx`). The surface is two texture layers
  sliding at different speeds. Planters step outward around the lake.
- Species: Chinese banyan, camphor, orchid tree and royal palm line the mall;
  potted Chinese orange trees stand at hedge ends; bougainvillea fills the
  flower beds. Models are Quaternius CC0 meshes from Poly Pizza
  (`public/models/SOURCES.md`) — the closest forms available, not
  species-accurate. Orchid blossoms and oranges are added as dots.
- Plant detail, switched in the HUD: 0 = trunk and plain ball, 1 = the same
  with blossoms/fruit (and flower texture on bougainvillea), 2 = full model. `auto` uses 2 within 80 m of
  the camera, 1 to 240 m, 0 beyond.
- Shops: every wall facing pedestrian paving gets ground-floor electronics
  storefronts in ~8 m bays (87 in all) with window, lit doorway, sign board and
  canopy. Up to 20 named stores from AMap (高德), the nearest shops and
  restaurants to the mall, fill mall-facing bays in random order
  (`amap.json` via `tenancy.ts`); the other bays show 12 generic trades.
- Entrances: each named building gets a main door (two for 赛格广场 and 华强广场,
  12 in all) in a free bay facing the mall, with a dark name plate in gilt
  lettering (`赛格广场 · 入口`) under a deep portico.
- Greenery: 24 raised planters in two rows down the mall centreline,
  alternating bougainvillea beds (magenta mounds, flower carpet, clipped
  topiary) with stepped box hedges, and shade trees along both sides.
  Positions are generated from a fixed seed, not surveyed.

- Slab centre 22.54465 N, 114.0816 E; x = east, y = north, metres.
- Everything is clipped to the slab, so buildings are cut at its edge.
- 38 buildings (22 on the 20 m default height), 2 paving surfaces, 52 paths.
- The HUD text top left hides with the top-right button or H (remembered).
- Two modes, switched with the buttons (or open `/#walk`):
  - Overview — mouse orbit from above, with building name labels.
  - Walk — eye level, starting at the south end of the mall facing north.
    W/S forward and back, A/D sidestep, Shift or a double-tapped W
    runs. Space jumps; double-tap Space to fly (Space rises, Shift free-falls under g,
    touching the ground or another double tap drops you). Turn the head with the
    arrow keys or by dragging the mouse (the view turns toward the pointer).
    Solid ground with depth: buildings, tree trunks, shrubs, topiary, box
    hedges and bridge rails stop
    you, and you slide along them. You can step up 0.35 m without jumping,
    which covers kerbs and the 0.24 m bridge decks. Planters (0.5 m) need a
    jump, and then you stand on them. Walk into the canal and you drop 0.6 m
    under g to wade at its bed; climbing out needs a jump. Flying over a roof
    and sinking lands you on it. You cannot leave the slab.

![wading in the canal](examples/depth-canal.png)

- Torus (Walk mode, ∞ button): opposite edges of the 500 m slab are joined,
  so walking off one edge enters at the other and the street repeats without
  end. The eight neighbouring copies are drawn by re-rendering the same meshes
  from a shifted camera (`images.ts`); copies out of view are skipped. Paint
  and ink fade into the horizon colour from 120 m to 470 m, inside the reach
  of the drawn copies, so no edge shows. Plants and faces pick their detail by
  distance to the nearest copy.
- Sound (Walk mode): rustling leaves near trees and shrubs, louder as you
  approach, panned to the ear they are on, and silent beyond 80 m, the range
  where plants are drawn at full detail. Each tree is a point source (1/r), so a
  grove swells as you walk under it. Your feet sound only while you move: a step
  per stride at 110 steps a minute (180 running) in the sound of what is underfoot (stone
  paving, asphalt, bridge planks, planter grass, hedge tops, roofs), switching as
  you cross from one to the next, and one step on landing from a jump. The water
  is silent: a splash when you go in (harder from a jump), then one per stride
  while you wade, and the trees fall silent while you are in it. Standing still,
  or in the air, makes no sound. All synthesised. Audio starts on
  your first click or key press, as browsers require. 🔊/🔇 in the HUD mutes it.
  Clips are CC BY, credited in `public/sounds/SOURCES.md`.

## Run

```sh
pnpm install
pnpm dev          # open the printed localhost URL
```

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test` (physics on the real street), `pnpm build`, `pnpm format`.

Refresh from OpenStreetMap (only needed to move or resize `SITE` in
`src/street/site.ts`, or to pick up map edits):

```sh
pnpm osm:fetch    # → data/osm.json (raw)
pnpm osm:build    # → src/street/street.json (local metres, clipped)
```

Refresh the named stores from AMap (needs a Web 服务 key; `.env.op` holds a
1Password reference to it). Each run reshuffles the order:

```sh
op run --env-file .env.op -- pnpm amap:fetch   # → src/street/amap.json
```

## Tree

```
walking-street/
├── data/osm.json            raw OSM download (site + 150 m margin)
├── public/
│   ├── textures/            glass, grass, water, ripples, flowers, shrub (.svg)
│   ├── models/              six .glb plants and SOURCES.md
│   └── sounds/              leaves.mp3 (seamless loop), water.mp3 (unused) and SOURCES.md
├── examples/                representative renders (overview, walk, sky, depth)
├── tests/
│   ├── physics.test.ts      walks the real relief: walls, planters, canal, bridges
│   ├── dialogue.test.ts     the lakeside talk: sometimes on, turns alternate
│   ├── bump.test.ts         a bumped pedestrian looks at you for 2 s, once per bump
│   ├── acoustics.test.ts    listens to the real sound field: range, swell, pan
│   ├── gait.test.ts         steps and splashes only while moving, 110 bpm, by material
│   ├── tessellation.test.ts lays the real paving: bands, water, overlaps
│   └── torus.test.ts        wrapping, nearest-image distance, neighbouring copies
├── scripts/
│   ├── amap.ts              download 20 nearby stores from AMap, shuffled
│   ├── fetch.ts             download raw OSM for the site bounding box
│   ├── build.ts             OSM ways → buildings / surfaces / paths
│   ├── clip.ts              polygon and polyline clipping to the site
│   ├── textures.ts          writes the texture tiles
│   └── texture/             draw.ts (seamless ink helpers), tiles.ts (the four tiles)
└── src/
    ├── main.tsx, App.tsx    entry, HUD overlay, mode switch
    ├── index.css
    ├── acoustics/           sound domain (no three.js)
    │   ├── field.ts         sources from the street; gain and pan at a listener
    │   ├── mixer.ts         Web Audio: gapless loops, gain and pan per voice, mute
    │   ├── noise.ts         shared noise buffer, jitter and envelope for one-shots
    │   ├── footstep.ts      synthesised step per material: filtered scuff and heel thud
    │   ├── splash.ts        synthesised splash: swept noise burst and a plop
    │   └── cues.ts          one-shot cues from the walker to the soundscape
    ├── physics/             walker physics domain (no three.js)
    │   ├── motion.ts        gravity, jump, flight on a variable floor, double tap
    │   ├── torus.ts         periodic boundaries: wrap, nearest-image distance, copies
    │   ├── gait.ts          step and splash cues: per stride while moving, plunge on entry
    │   ├── pacing.ts        where a pedestrian is on their route at time t
    │   ├── throng.ts        people giving way to people (in progress)
    │   ├── contact.ts       collision courses, touch; keeps the walker out of people
    │   ├── relief.ts        street → solid prisms, sunken pits, paving skins; materials
    │   ├── collision.ts     grid index; floor, material, overlap, sliding, wet feet
    │   └── clearance.ts     crowd routes steered round obstacles (1-D LP per point)
    ├── street/              data domain (no three.js)
    │   ├── site.ts          SITE extent and lat/lon projection
    │   ├── types.ts         Street, Building, Surface, Path
    │   ├── polygon.ts       containment, distances, stations, seeded random
    │   ├── massing.ts       building → podium, tower, bands, roof tiers
    │   ├── water.ts         canal, lake, footbridges and boats along the mall axis
    │   ├── crowd.ts         thirty walkers: lanes cleared of obstacles, speeds
    │   ├── looks.ts         who they are: complexion, hair, glasses, clothes
    │   ├── dialogue.ts      what Yudhister and Guzey say, and when (a pure timeline)
    │   ├── species.ts       the six species, their heights, the Plant record
    │   ├── frontage.ts      walls facing paving → shop bays
    │   ├── tenancy.ts       named stores and the bays they lease
    │   ├── entrances.ts     which bays become building entrances
    │   ├── amap.json        20 AMap stores, shuffled; generated by amap:fetch
    │   ├── planting.ts      planters, shrubs and trees along the mall axis
    │   ├── intervals.ts     span sets and polygon scanlines
    │   ├── tessellation.ts  paving stones: pale running bond, dark square bands
    │   ├── street.json      generated by osm:build
    │   └── street.ts        typed access to street.json
    └── scene/               rendering domain
        ├── Scene.tsx        canvas, mode switch
        ├── Soundscape.tsx   feeds the camera to the sound field each frame
        ├── Atmosphere.tsx   sky dome on the camera, sun and sky light
        ├── atmosphere.glsl.ts  sky gradient, sun disc, toon clouds
        ├── weather.ts       clear / cloudy, sky pigments, light vs cover
        ├── OverviewControls.tsx  bird's-eye camera with mouse orbit
        ├── WalkControls.tsx      eye-level camera: WASD, arrow keys, mouse drag
        ├── Ground.tsx       slab, paving, road and footway ribbons
        ├── Buildings.tsx    merged wall / band / roof geometry with name labels
        ├── Paint.tsx        cel-shaded material used by every surface
        ├── Pavers.tsx       every paving stone in one batch
        ├── toon.ts          the same paint as a plain material, tone ramp
        ├── textures.ts      loads the tiles with their repeats
        ├── flora.ts         per-species model, colours, detail ranges
        ├── models.ts        repaint and normalise a downloaded model into instanceable parts
        ├── stand.ts         plant placements and level of detail, per species
        ├── Batch.tsx        one geometry drawn many times in one call (static instancing)
        ├── Near.tsx         detail drawn only close to the camera
        ├── Water.tsx        sunken basins, two-layer water surface, coping, bridges
        ├── Sampan.tsx       a bobbing, wandering covered boat
        ├── Jensen.tsx       paper-cutout cartoon figure for the lake boat
        ├── Cutout.tsx       one cartoon pedestrian, coloured by its look
        ├── Drape.tsx        long hair that twists after the head, springy at the tips
        ├── Gaze.tsx         head pivot: glances, tracks you (Yudhister, Guzey), looks round when bumped
        ├── Hair.tsx         a model hairstyle in a given colour
        ├── Coils.tsx        afro and dreadlocks, balls and rods welded into one geometry
        ├── Glasses.tsx      a round or square rim for one eye
        ├── Eyes.tsx         eyes, pupils that can track the camera, glasses
        ├── Expression.tsx   brows, upper lids and mouth for a mood
        ├── Articulation.tsx a speaker's mouth: opens on vowels, shuts between words
        ├── Speech.tsx       speech bubble over a speaker, drawn in-scene so walls hide it
        ├── figure.ts        head and face proportions shared by body and face
        ├── Guzey.tsx        the cutout figure with sweater, scarf, coffee and book
        ├── Yudhister.tsx    seated cutout with long hair and a lettered textbook
        ├── Crowd.tsx        moves each pedestrian out and back along its route
        ├── Plants.tsx       each species as instanced batches, at detail 0, 1 or 2
        ├── pigment.ts       palette sampled from the style reference
        ├── InkPass.tsx      paint + normals + ink composite, owns rendering; distance haze
        ├── images.ts        draws the torus's neighbouring copies by moving the camera
        ├── haze.ts          horizon colour distant things fade into
        ├── topology.ts      whether the street is a torus, for distance-based detail
        ├── ink.glsl.ts      outline shader (depth curvature, normal bends)
        ├── Shops.tsx        the whole frontage as batches of one cube
        ├── shopfront.ts     boxes of a storefront and of a building entrance
        ├── storefront.ts    bay frame and shared shopfront dimensions
        ├── signs.ts         sign-board textures drawn on canvas
        ├── Greenery.tsx     planters, foliage and trunks, all instanced
        └── geometry.ts      ring → Shape, polyline → ribbon
```

Map data © OpenStreetMap contributors, ODbL.
