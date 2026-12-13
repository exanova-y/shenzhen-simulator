# Context

## Instanced street trees

- Initial state — One camphor near Alexey had its own detailed materials and local shadow map.
- Goal state — Keep the same lighting across the default street at LOD 2 and adapt it to the simple LOD 1 geometry.
- Obstacle — Instances have different rotations and change order as the walker moves. A stable index keeps each tree aligned with its shadow tile. Vertical sunlight in the cylinder lets all instances of one species share the same tile.
- Scale — 66 trees across five species. Five cached 1024² maps in cylinder mode. Flat and torus views use 384² tiles per tree. Dense bark is limited to 12 m.

## Camphor leaf offsets

- Initial state — One planar card shared a shadow bias across ten leaves.
- Goal state — Break up streaks crossing separate leaves as the viewer moves.
- Obstacle — The shadow map stays cached. Project the view offset into its coordinates at shading time, keeping the visible mesh and shadow caster aligned.
- Scale — One extra texture lookup per shaded camphor leaf fragment, with 1.9–14 cm of virtual depth.

## Lakeside camphor

- Initial state — Every camphor shared the same instanced model and toon shading.
- Goal state — Compare close bark relief and leaf lighting at one tree beside Alexey.
- Obstacle — WebGL2 lacks the geometry shader used in [GPU Gems 3 chapter 4](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-4-next-generation-speedtree-rendering). Subdivide the lower trunk once and displace its vertices in the shader. Ordered leaf coverage keeps the single-sample ink pass aligned with the colour pass.
- Scale — One 9 m tree, 18,810 bark vertices and a cached 1024 × 1024 shadow map. Measure browser frame time before expanding the experiment.

## Version branches

- Initial state — One scene chose materials, lighting and both postprocessing pipelines inline.
- Goal state — Develop each version on its own branch while sharing gameplay and the palette.
- Obstacle — Branch names disappear in archives and detached CI jobs. Explicit Vite modes keep those builds reproducible.
- Scale — Three startup choices, two rendering backends and one shared street simulation.

## People LOD 2

- Initial state — A lakeside prompt depended on the plant rendering range.
- Goal state — Keep prompts within 5 m while preserving the visibility and aiming rules for each person.
- Obstacle — People can stand on raised walkways or appear across the street seam.
- Scale — Measure to the nearest copy of the upright body axis. The 5 m boundary is inclusive.

## Habitat trees in the playable street

- Initial state — The preview had vertex-painted groves. The game's distant fields were painted into the sky.
- Goal state — Carry the same tree shapes into the default view without loading the static city.
- Obstacle — The sky and street use different coordinates. Each projects the same tree profile into its own frame.
- Scale — Five species share the usual LOD 2 selection. Each uses a habitat batch below LOD 2 and the distant fields use one more batch. Keep all street trees in the species loader so Auto can promote them.

## Water and curvature

- Initial state — Water ripples changed reflections on a flat surface. The Blender snapshot used flat street coordinates.
- Goal state — Move nearby water and let artists inspect the curved street in Blender and Three.js.
- Obstacle — A fine mesh across the flood is expensive. Use matched boundaries and share packed slopes across both renderers. Keep the baked cylinder separate so the game cannot bend it twice.
- Scale — Canal and lake use a 0.4 m grid, flood 4 m. Blender checks 25 positions against game curvature before rendering.

## Ink lighting masks

- Initial state — Normal alpha distinguished foliage from solid objects.
- Goal state — Reuse scene buffers for water reflections and light bouncing onto marble.
- Obstacle — Fractional flags could make stone and water glow like foliage. The glow now tests for alpha near zero.
- Scale — Water uses 0.5 and marble 0.75. The ink shader limits reflection tracing to 65 m and planter lighting to 25 m.

## Disposing in a React effect cleanup must leave the object rebuildable

- Initial state: `Lattice.dispose()` freed every built tile's geometry but kept its "built" mark.
- Goal state: an object handed to `useEffect(() => () => x.dispose())` survives StrictMode's mount → cleanup → mount.
- Obstacle: the dev cleanup ran once at mount; tiles stayed marked built with no position attribute, so the dense grass drew nothing and looked like a shader bug through four shader experiments.
- Scale: any memoised three object disposed in an effect cleanup (the lattice now resets each tile to unbuilt). Check `geometry.attributes` on the live mesh before bisecting a shader.

## Thinning shares vertex buffers between tile geometries

- Initial state: each dense tile needs a per-instance `clumpRoot` attribute; the prop geometry is shared by every tile.
- Goal state: one copy of each prop's vertices, a root buffer per tile.
- Obstacle: three's WebGPU `geometry.dispose()` frees every attribute it holds, shared ones included.
- Scale: `thinning.ts` `unroot()` detaches the shared attributes before disposing. Open question: whether the 7–12 m fade should go wider now there is no edge to hide, traded against ~33 k clumps a tile.

## SEG Plaza reads as one 291.6 m block

- Initial state: OSM maps SEG Plaza as a single outline at tower height, plus
  one `building:part` for the 10-level retail podium. The build skips parts.
- Goal state: low podium along the street (as in the reference photo) with the
  tower set back behind it.
- Obstacle: no tower part is mapped, so the outline cannot be split from data
  alone; it needs a hand-drawn tower footprint or a Simple 3D Buildings edit.
- Scale: one building, but it is the dominant mass at the south-east corner.

## West side is thinly mapped

- Initial state: only 华强电子世界 and 华强广场 have footprints on the west side;
  three footprints are unnamed and fall back to a 20 m default height.
- Goal state: continuous frontage with real heights.
- Obstacle: missing OSM data; would need manual footprints from imagery.
- Scale: roughly half of the west frontage along the mall; across the whole
  slab 22 of 38 buildings are on the default height.

## Street furniture is absent from OSM

- The planters, flower beds, trees and metro entrance canopies in the photo
  are not mapped; later stages must author them by hand on top of the paving.

## Walk mode has no collision

- Initial state: the walker moves freely and is only clamped to the slab.
- Goal state: blocked by building footprints.
- Obstacle: needs point-in-polygon or segment tests against 38 footprints per
  frame; cheap, but sliding along walls takes care to feel right.
- Scale: one module beside WalkControls.

## Ink lines are screen-space

- Initial state: outlines come from a full-screen pass over depth and normals;
  the line drift is noise fixed to the screen, so it shimmers slightly as the
  camera moves.
- Goal state: strokes that stay attached to the objects, and texture-level
  drawing (windows, tiles) on the flat fills.
- Obstacle: object-anchored wobble needs world-space noise or per-mesh
  outlines; texture detail needs UVs on the merged building geometry.
- Scale: one shader for the first, a texture stage for the second.

## Building articulation is rule-based

- Podium height, set-backs and band spacing in `massing.ts` are generic rules
  from footprint and height, not the real facades. Set-backs shrink towards the
  centroid, which is only a true inset for near-convex footprints.

## Named stores are placed by rule, not by address

- Initial state: 12 stores with recorded locations; only 赛格广场 and 华强电子世界
  are mapped buildings on the slab. 新华强广场, 曼哈数码广场, 群星广场, 振兴路 and
  MOI are off the slab or not in OSM.
- Goal state: each store at its real shopfront and unit number.
- Obstacle: unit numbers (赛格广场 4431, E2-013) are inside the markets, not on
  the street wall; off-slab addresses would need the slab moved or enlarged.
- Scale: 7 of 12 stores fall back to an even spread along the mall.

## Plants are one mesh group each

- Initial state: ~170 plants, each its own group with a three-level LOD; a
  full banyan is ~10 k triangles and the models total ~11 MB.
- Goal state: smooth frame rate on modest GPUs with every tree at level 2.
- Obstacle: instancing the models needs their sub-meshes merged per material,
  and the ink pass renders the scene twice.
- Scale: one species at a time; banyan first, since it is the heaviest.

## Banyan foliage is a channel swap

- The twisted-tree model ships red leaves; `toon.ts` swaps red and green in
  the shader. A repainted leaf texture would look better than the swap.

## Weather is one scalar

- Initial state: a flat paper-coloured background, with fixed ambient and sun lights.
- Goal state: weather that changes on its own (a slow Markov chain of clear → cloudy → rain),
  perhaps with a time of day that moves `SUN_POSITION`.
- Obstacle: the ink pass reads depth and normals. The sky dome writes no depth and gives a
  camera-facing normal, so it draws no lines. Clouds are inked in their own shader instead.
  Rain would need particles, and the ink pass would outline each drop.
- Scale: today it is one number (`coverage`, 0–1) that drives sky, clouds and light together.
  A new weather is just a new coverage value plus a light curve.

## Collision is a height field of prisms

- Initial state: the walker passed through everything, and the floor was always z = 0.
- Goal state: true depth everywhere. That means overhangs (porticos, the space under bridges),
  moving solids (the sampans you could ride), and swimming rather than wading if the canal deepens.
- Obstacle: every solid is a prism from the ground up, so nothing can have a gap underneath.
  Overhangs would need a bottom height on each solid. Boats move, so they would need re-indexing
  every frame or a separate list of moving solids.
- Scale: 239 solids in 8 m cells. Each move tests 9 probes against a handful of solids per substep,
  which is negligible at 60 fps. A whole district (thousands of buildings) would still fit this grid.

## Sound is a field, not a set of objects

- Initial state: silence.
- Goal state: sound that tells you where you are without looking. Wind that follows the weather
  (more rustle when cloudy), a one-shot splash when you fall into the canal, footsteps that change
  between paving, planter soil and water, and shop-front noise on the Huaqiangbei side.
- Obstacle: Safari's `decodeAudioData` may not strip MP3 encoder padding, which leaves a click at the
  loop point. Chrome strips it (checked: exact length, no leading or trailing silence). Both clips are
  short (14 s and 8.8 s), so an attentive listener may hear them repeat. The leaves clip is handled
  foliage, not wind in a canopy; the 7 kHz low-pass only softens that.
- Scale: about 600 emitters per frame, summed directly. That is fine for one street. A district
  would want the same 8 m grid as the collision relief.

## Faces show mood, but the mood never changes

- Initial state: every face had the same flat mouth and open eyes.
- Goal state: expressions that respond to what happens. Startled when you land beside someone,
  happy when walking past a bougainvillea bed, smug when watching you wade in the canal.
- Obstacle: a mood is fixed in `Look` when the crowd is generated. A reacting face needs mood as
  per-frame state on the walker. Brows and lids would then have to animate between poses (lift,
  tilt and lid fraction already interpolate well), and arched and straight brows would need a
  single shared shape.
- Scale: three moods on 15 of 30 people. Each extra mood is one entry in the `FACES` table.

## Paving is laid, but not from a survey

- Initial state: one beige 8 m SVG tile repeated over the paving outlines.
- Goal state: the real pattern: where each dark block sits, how wide the bands are, and the tile
  sizes, measured from photographs or the landscape drawings.
- Obstacle: OSM has only the paving outline. The bands and blocks here are placed by rule (offsets
  from the axis, planter gaps), from one photograph. The 1.5 cm joints are thinner than a pixel
  beyond about 30 m, so far paving may shimmer; if it does, the far stones want a plain texture
  level, as the plants have.
- Scale: about 61 000 stones in one draw call, laid in about 0.2 s at load. A district at this
  density would be millions, and would need stones laid per tile of ground near the viewer.

## Crowd clearance

- Initial state: crowd routes were lanes at fixed offsets from the axis, checked only for paving,
  water, buildings and roads, so walkers passed through planters where the lake pushes them out.
- Goal state: no route comes within a body radius of anything the first-person walker collides with.
- Obstacle: routes are fixed polylines, so per-frame avoidance would be wasted work, and a global
  planner (visibility graph, navmesh) is more than lanes need. Shifting each point along the lane
  normal is a 1-D feasibility problem: an exact LP per obstacle, a union of intervals, then the
  smallest |shift|. Non-convex solids (some buildings) are left to the lane test.
- Scale: about 40 ms once at load for 30 walkers, using the 8 m grid; nothing per frame.
  Pedestrians still pass through each other and through the first-person walker.

## The torus is flat, and repeats a slab that was never meant to tile

- Initial state: the street ended at the slab's edge; the walker was held there.
- Goal state: a street that goes on for ever. Possibly a visibly curved one, bending away over a
  horizon like the surface of a torus seen from inside it.
- Obstacle: the map is a clipped piece of a city, not a repeating unit. Along the mall the cell
  is now chosen so the designed rhythm (planters, trees, paving) repeats, but the buildings on
  either side are real ones and change abruptly at each seam; a building cut by a seam shows its
  open inside. Across the mall the seams lie in the district, 250 m out, behind buildings and haze. Curvature would mean bending every vertex in every material, including the
  normal pass, which the ink lines depend on.
- Scale: up to nine renders of the scene per pass, two passes per frame. Copies out of view are
  skipped, but looking along the street at an edge still draws about four. Sound, collision and
  the crowd stay in the central slab: a pedestrian walking off the edge does not reappear.

## LOD 2 was paying for maps the paint never reads

- Initial state: 11.4 MB of plant models, about half of it bark normal maps the toon material
  ignores, and the same three 1024 px textures downloaded separately for camphor, orange and
  orchid. Every tree waited on this before swapping its ball for the model, and each 1024 px map
  was uploaded to the GPU at the moment of the swap.
- Goal state: LOD 2 arrives within the 500 ms budget on a reasonable connection.
- Obstacle: at 1.2 MB it is closer, but the three species with the same textures still embed a
  copy each (about 35 kB each now, so cheap). Geometry is now most of each file. Meshopt
  compression (EXT_meshopt_compression) would roughly halve it again, at the cost of a decoder
  module at runtime. Serving .glb with Brotli on Cloudflare is free and would help as well.
- Scale: six files fetched in parallel. The banyan (364 kB) is the slowest to arrive.

## Gliding stays short near the ground

- Initial state: a running take-off (24 m/s) can only trade its kinetic energy, V²/2g ≈ 29 m,
  for height, so a glide from the street lasts about 9 s and 175 m — half a torus cell.
- Goal state: glides that "stay in the air for a long time", ideally laps of the torus.
- Obstacle: with no thrust, a 15:1 wing loses 1.3 m/s; staying up needs a source of energy.
  Candidates: launching from a roof or a banyan's boughs (already reachable), ridge lift on
  the windward face of the towers, thermals over the sunlit paving, or a slope on the curved
  torus (the bend is only drawn, not felt by the physics — should gravity follow the bend?).
- Scale: one module (aerofoil.ts) gains a vertical air velocity field w(x, y, h); the
  equations already take it if V is made airspeed relative to moving air.

## Ziplines carry speed the walker cannot keep

- Initial state: roofs were reachable only by powered flight, and nothing joined them.
- Goal state: ziplines from one roof in ten (then one in four) to other roofs, ridden under gravity. The request
  ended mid-sentence ("ride along at …"), so the speed is whatever the physics gives:
  10–23 m/s on this map. A fixed speed would be one constant in `trolley.ts`.
- Obstacle: the walker has no horizontal momentum, so letting go mid-span drops straight
  down, and a double tap then spreads the wing from rest instead of at the ride's speed.
  22 of the 38 buildings share the 20 m default height, so only the towers and the 32 m
  blocks can launch a cable that falls; which roofs are "selected" was not specified.
  Riding ignores collision (the cable is checked against roofs when strung, not trees).
  The executives' way back up is not shown: after a rest they appear at the next line's
  high mast. With ten lines wanted, only ten roofs in the torus's cell can launch a falling
  cable at all, so 25 % is the ceiling on this map without launch towers on level roofs.
- Scale: ten spans, five riders at about thirty draw calls each, about 70 ms to string at load (a clearance march per candidate pair);
  the ride is under 50 µs a frame. Should Space Space on the cable hand the ride's speed to
  the wing? Should masts be marked in the overview, or a stair reach the roofs?

## The torus costs about what the flat street does; the flat street is the problem now

- Initial state: on the torus every mesh was drawn in every copy in view (four, typically), twice
  (paint and normals), with three.js's culling off because it tests flat positions: 2500 draw
  calls and 8 M triangles a frame, 88 ms against 38 ms flat (M3, 3716 × 1903 device pixels).
- Goal state: 16.7 ms a frame with the torus on.
- Obstacle: with a 364 m horizon, bent-ball culling and speck culling the torus is within about
  15 % of flat, but flat is itself 35 to 50 ms. Three things remain, in order of likely gain.
  (1) Every frame draws the scene twice, for paint and for normals; one pass writing both to two
  render targets would halve calls and triangles in both modes, but every material in the scene,
  hand-written ones included, must then write the second output. (2) Resolution: at 1× the frame
  drops by about 15 to 20 ms; the 2× floor exists for the ink lines, so rendering paint and
  normals at 1× and inking at 2× is worth trying. (3) Whole-street instanced batches (61 000
  pavers, the ground, plant batches) have one ball round all their copies, so each extra copy of
  the cell redraws about 0.65 M triangles that are then clipped; splitting them into tiles along
  the mall would let them be culled.
- Scale: a draw call costs roughly 20 µs here, so 1300 calls is most of the CPU side. bend() is
  contractive (stretches by under 0.2 %), which is what makes a ball test valid for a bent mesh.
  One level of detail per plant holds for every copy only while the horizon is not much over a
  period (360 m): at 364 m the second copy of a full-detail plant is 82 % dissolved.

## Roof furniture stood on a different roof from the one drawn

- Initial state: `massing.ts` caps every shaft with a 0.9 m roof slab, while relief, masts,
  cables and solar rows used `building.height`; the walker's eye was 0.8 m above the visible
  roof and anything placed there was sunk.
- Goal state: one roof level, `surface(building)`, used by everything that stands on a roof.
- Obstacle: the plant room on top is still not solid, and the relief extrudes the whole
  footprint to the roof, though towers are drawn set back.
- Scale: every roof; noticed at the shacks, where the bench and bottom shelf were buried.

## Seeded randomness must not depend on the engine

- Initial state: `sort(() => random() - 0.5)` with a seeded `random`.
- Goal state: the same seed gives the same layout in Node tests and in every browser.
- Obstacle: how many times a sort calls its comparator is up to the engine, so the stream
  of random draws after it diverges. Any other seeded layouts using this idiom are suspect.
- Scale: placed the shacks up to 15 m apart between Node and Chrome.

## Scooters judge danger along the lane, not the weave

- Initial state: the collision course was predicted from the scooter's instantaneous velocity.
- Goal state: a warning about 2.5 s ahead, the reaction time a rider needs.
- Obstacle: the zigzag swings the velocity ±3 m/s sideways, so a straight-line prediction
  kept missing the walker until about 1 s out. Predicting along the lane's direction fixed it.
- Scale: every scooter, every frame. Open questions: should scooters steer round pedestrians
  and block the walker as people do (needs a `bodies` hook in WalkControls)? Should
  `speechSynthesis` be replaced by recorded shouts, since voices vary by OS?

## Bent slivers turn over

- Initial state: dotted black trails across the canal in torus mode only. A depth-edge gate
  for triangle folds was tried first and made no difference.
- Goal state: the water inks like the flat street.
- Obstacle: the bend is applied per vertex and is non-linear, so a near-degenerate triangle (from
  earcut on a long, thin outline) can change winding and flip from back- to front-facing. Hidden
  surfaces then leak through in slivers. The fix removed the one surface that should never show
  (the basin's lid). Any other capped or earcut shape seen at a grazing angle could do the same: the
  water surface itself, and roofs seen from below. Should `refine.ts` also split triangles whose
  aspect ratio is extreme, not only long edges?
- Scale: the lid was 17 279 triangles out of 28 552 in the large basin. To find the culprit, read
  the normal target back and hide meshes in groups; colour alone cannot tell it, because ink adds
  lines on top of paint that hides nothing.

## The guards' chain has no memory

- Initial state: every row of the guards' matrix is ⅓ ⅓ ⅓, as asked.
- Goal state: if the guards should feel like people, rows could differ: a smoke more often
  followed by TikTok, a call by a smoke. The stationary shares would then no longer be equal.
- Obstacle: what the shares should be is a design question, not a technical one.
- Scale: one table in `street/vigil.ts`; the tests check rows sum to 1 and the stationary
  distribution, so changing it means updating the uniform-share assertions.

## A stale hot-module Mixer blanked the page

- Initial state: after edits to `acoustics/mixer.ts`, the page kept an old Mixer instance while
  Soundscape was hot-replaced, calling a method the old instance lacked every frame (10 000
  exceptions), and the shared dev server on 5199 then stopped answering.
- Goal state: a full reload recovers; the 5199 server needed restarting.
- Obstacle: several sessions edit the same audio files under one dev server.
- Scale: development only; a production build is unaffected.

## Boats and the cell

- Initial state: boats drifted along a straight line from a planned berth, with no check on where
  their hull went. One canal boat drifted across the torus's seam and was cut in two.
- Goal state: every boat stays in its basin and in the cell.
- Obstacle: basins are cut by roads into separate regions, and the cell cuts basin 0 (18 of its 68
  outline points are outside it). The water past the seam is drawn on one side only.
- Scale: three boats, checked by hull corners at 0.25 m steps; settled once at load. Boats still
  move in straight lines; following the curve of the canal would let them use a longer stretch.

## Distant horns: how often, how loud

- Initial state: the street's only horns were the nearby scooters' e-bike beeps; the roads
  round the mall were silent. A first pass at the layer was judged too light.
- Goal state: a city across the block, heard but not intrusive: mostly full-bodied car horns,
  quiet but with their 300–800 Hz body kept, irregular rather than rhythmic.
- Obstacle: Shenzhen has banned honking in most of the city since 2016, so real Huaqiangbei
  is quieter than this; the layer trades accuracy for a sense of traffic. Building occlusion
  is faked by a distance-dependent low-pass and one shared slap, not by the actual towers;
  horns never come from the direction of a real road. No recording is of a Chinese vehicle.
- Scale: one event every ~10 s (about 6 a minute, 30 % answered). If it still reads as too
  light or too busy, `LEVEL` and `MEAN_GAP` in `farfield.ts` are the two knobs; a future pass
  could place sources on the OSM roads and pan from the walker's heading.

## Talking back to the crowd

- Initial state: the walker could bump people and lose points, but not speak to anyone.
- Goal state: a remark to a phone user, answered one of four ways, each worth points.
- Obstacle: who answers how is a fair die for now; it could depend on the person (a reader vs a
  caller, their stature or origin in `looks.ts`) or on the walker's score. The walker's own words
  appear only as the button, not as a bubble in the street, because there is no body to hang it on.
- Scale: one survey of the crowd per frame (a distance per phone user); the answer reuses Shout.

## Falls off trees

- Initial state: climbing a tree was charged, but leaving one was not told apart from climbing down.
- Goal state: "You fell off the tree. Skill issue." +1, only for real falls.
- Obstacle: the walker takes no damage and never slips; every fall is a choice (stepping away or
  off a bough). Should a long climb risk a slip, or a fall from the crown stun the walker?
- Scale: one comparison per frame; up a tree lasts from gripping a trunk until street level
  (floor ≤ 1 m), and a fall is ≥ 2 m of free fall in that time.

## What the phones play

- Initial state: eight synthesised loops, equally likely; five generic, three in Chinese styles.
- Goal state: the Chinese "bangers" heard far more often than the generic loops.
- Obstacle: every song is still written for this project; none is a real Chinese funk or pop
  recording. The CC0 funk recordings found earlier (OpenGameArt: Funky House, Disco Bits, Funked
  Up) were never downloaded. A real C-pop or 抖音 hit would need a licence we do not have.
- Scale: weight 3 against 1 gives 64 %; one constant (`BANGER`) moves it.

## Spotify on the phones

- Initial state: phones played eight synthesised loops through a 15 mm-driver filter chain.
- Goal state: TikTok clips are chops of real 抖音 bangers from the user's Spotify playlist.
- Obstacle: Spotify's embed is cross-origin and DRM-protected, so its audio never reaches Web Audio:
  no phone filter, no distance falloff, no panning, and Web Audio recordings miss it. It plays
  only within 6 m, at the embed's level. Logged out, the embed plays 30 s previews, or nothing
  where Spotify has none. Spotify's terms expect attribution, hence the caption. Other
  routes: local files the user owns, which could go through the speaker chain.
- Scale: one embed for one phone speaker (the nearest clip); a load takes about 1 s of the 5 s clip.

## Store loudspeakers

- Initial state: playlist chops played from TikTok phones.
- Goal state: select stores play the playlist from speakers by the door that visibly vibrate.
- Obstacle: one Spotify embed means one store heard at a time (the nearest within 10 m), at one
  level whatever the distance. Speakers are not solid; walkers and crowds pass through them. All
  34 vibrate to a synthetic kick, not to the song actually playing, which Spotify does not expose.
- Scale: 34 speakers, 3 instanced batches, 102 matrix writes a frame.

## Filtering the Spotify sound

- Initial state: store speakers play through the hidden embed, clean and at one level.
- Goal state: a cheap-loudspeaker sound (band-limited, crushed, distorted) on the Spotify songs.
- Obstacle: the embed's audio is cross-origin and DRM-protected: no Web Audio node can take it,
  and the embed gives no preview files to load instead. The one route left is capturing the tab's
  own audio (getDisplayMedia with suppressLocalAudioPlayback) and re-playing it through a filter
  chain: a share prompt every visit, Chrome only, it filters every sound in the tab, and
  processing Spotify's stream sits badly with its terms.
- Scale: the speaker chain (speaker.ts) would carry over as is; the capture is the open question.
- Resolved 2026-12-03: the songs are now local files, so the filter is an ordinary Web Audio chain.

## Store-speaker propagation

- Initial state: a stereo pan and a 1/r gain; no delay, echoes or spatial cue for front/back.
- Goal state: clean near the speaker, street-PA far; Doppler, facade reflections and distance
  attenuation, each path HRTF-placed.
- Obstacle: Web Audio's per-node costs. Five HRTF panners and a 1.6 s convolver run
  continuously; DelayNode reads fractional delays by linear interpolation (a low-pass), and
  Chrome's HRTF set darkens the treble. Only first-order image sources off footprint edges:
  no occlusion of the direct path by buildings, no second-order bounces, no ground reflection.
  Echoes are chosen per frame, so a ray switching walls jumps its delay from silence.
- Scale: about 1,000 facade edges are tested per frame (cheap); 1 direct + 4 echo rays.
  Open question: occlusion (is the speaker round a corner?) by casting the direct path
  against the same walls, and whether the second nearest speaker should also be heard.

## Buildings cut by the torus seams

_Resolved 2026-12-03 by clipping to a 3 m inset and closing the cut (`street/closure.ts`).
Open: in the flat map a straddling building loses the part beyond the seam; and a narrower
cell would avoid cutting real buildings at the east and west edges altogether._

- Initial state: the cell is as wide as the map, so each north–south seam crosses the whole
  map; 2–7 buildings straddle it wherever the seam is put (5 at the current start, 36 m), and
  the per-fragment cut in `curvature.ts` slices them open.
- Goal state: no building reads as hollow at a seam.
- Obstacle: buildings are real footprints and cannot be moved or dropped. Options: cap the cut
  by drawing back faces in a flat wall colour (needs double-sided materials: double the fill,
  and the ink pass's outlines); or clip a building's footprint to the cell and close the cut
  face with a new wall; or narrow the cell so its east and west seams fall in open ground.
- Scale: off the mall (25–240 m to either side), mostly seen at a distance, but visible from
  the air.

## Crowd across the torus seam

- Initial state: walkers and riders follow flat-map routes that run past the cell's ends;
  past a seam they are cut from the drawing and vanish.
- Goal state: they cross the seam and keep walking, like the viewer.
- Obstacle: only the drawn position is folded. Encounters (giving way, jostling, bumps,
  scooter warnings) still compare positions directly, so two people a metre apart across a
  seam do not notice each other until one crosses. A figure straddling the seam has the part
  beyond the edge cut, since every copy cuts at the same cell.
- Scale: 30 walkers, 9 riders. Minimum-image distances in contact.ts/jostle.ts would fix the
  first; drawing a straddler's second image would fix the second.

## The flautist's tune

- Initial state: the flautist plays a recorded dizi cover of the Butterfly Lovers that the user
  supplied, looped with an 8 s rest. The synthesised by-ear score it replaced is in git history.
- Goal state: a tune that can be published with the site.
- Obstacle: the concerto (1959; He Zhanhao, Chen Gang) is still in copyright, and so is the
  cover's performance; the file's licence is unknown. Both need clearing before a deploy to
  adiabatic.garden, or the deploy should leave the file out. The rest of the soundtrack's
  synthesised songs are original for this reason.
- Scale: one 1.6 MB mp3 decoded at load. The ♪ notes drift on the frame clock, not the audio
  clock, so they keep rising through his rest.

## Recorded speech

- Initial state: 40 ElevenLabs takes (30 lakeside lines, 10 rider shouts). The bubble's time
  stretches to fit its take, but the mouth (`Articulation.tsx`) still moves at PER_CHAR, so a
  slow take outlasts the moving mouth.
- Goal state: mouths that move with the audio, and Jensen voiced too.
- Obstacle: ElevenLabs refuses library voices over the API on a free plan (402
  paid_plan_required); credits alone don't unlock them. Takes are keyed by their text, so
  rewording a line leaves it silent until `pnpm cast` runs again.
- Scale: about 1.7 MB of mp3, all fetched on load. ElevenLabs' TTS with timestamps could drive
  the mouth.

## Reflected sky is 6× the environment map

- Initial state: water and glass reflected scene.environment at environmentIntensity 0.35
  (the shade fill), so a mirror showed a grey sky; even at 1.0 the canal stayed dull, because
  Daylight bakes the map from a dimmer, Rayleigh-heavy twin of the visible dome.
- Goal state: reflected sky radiance equal to the visible dome's, from the same map the
  lighting uses, so an HDRI swap needs no change here.
- Obstacle: the map and the dome are in different units. `REFLECTANCE.sky` = 6 was set by
  eye; it should become map-to-dome ratio measured at bake time (e.g. mean radiance of the
  upper hemisphere of each), so the lighting pass can change the map without retuning.
- Scale: water, shop glass and curtain-wall facades.

## Leaf transmission is shadow-gated, with no transmitted sky

- Transmission uses the direct light after shadowing, so interior leaves stay dark; only the
  sun transmits. Sky light through the canopy (diffuse transmission of the env) is not modelled,
  as it would brighten shade, which the lighting brief rules out. Open: is that the dominant
  missing term under overcast skies?
- Simple crowns (LOD 0/1 balls) and the box hedges are still opaque coats.

## SSR speckle on rippled water

- SSR runs at half resolution; on rippled normals its hits shimmer into sparkle, which
  TRAA only partly settles. Options: full-res SSR on water only, or blur SSR by roughness.

## The sun stands behind the default cameras

- Initial state: `SUN_POSITION` puts the sun south-west and 57° up; both the overview camera and
  the walker's start look roughly away from it, so the scene is front-lit and every cast shadow
  falls behind what casts it. Shadows worked for hours before anyone could see them.
- Goal state: views that show shadow shapes on the paving and the side of each character.
- Obstacle: the sun is shared with the ink look, so moving it is a design choice, not a fix.
  A lower (35–40°), more westerly afternoon sun would cross-light the north–south mall.
- Scale: every default view; one constant in `src/scene/weather.ts`.

## Shadow cost is draw calls, not pixels

- Initial state: 4 cascades × ~600 casters cost ~10 ms each on WebGPU; 55 ms a frame.
- Goal state: under 16.7 ms at a pixel ratio above 0.5.
- Obstacle: redrawing one cascade per frame (`cadence.ts`) gets to ~20 ms. The rest needs fewer
  draws: merge static casters (buildings, planters) per cascade, or cache the far cascades until
  the camera moves a texel. Small meshes are not the cost (most casters are larger than 0.3 m).
- Scale: the whole photoreal frame budget; the governor still sheds to 0.5×.

## Soak test: no slowdown over 15 minutes (toon renderer, production build)

- Initial state: "the game gets slower over time" was reported. A 15-minute run of the production
  build in headless Chromium (NVIDIA GB10 over Vulkan, 1600×900), sampled every 15 s over CDP, held
  steady: JS heap 50–100 MB (garbage-collected, no upward trend), DOM nodes ~5,920, listeners ~2,910,
  renderer process ~900 MB and GPU process ~445 MB resident, live GL textures ~100, programs 36,
  framebuffers 49. Live GL buffers rose 3,500 → 5,900 in the first ~4 min (meshes first drawn as they
  come into view) and then flattened. 57–60 fps; the governor held the pixel ratio at 1–1.25×, never
  its 2× ceiling. Each frame draws 6 torus views: 1,600–2,700 calls, ~7.6 M triangles, 9–13 ms submitting.
- Goal state: find the cause of the slowdown if it is real.
- Obstacle: the probe's walker barely left the canal near the start, so it covered few streets. The
  dev server (5173) was not soaked; fast refresh remounts scene parts on every edit, and anything
  made outside React without a dispose() would pile up there but not in production. A first run hit
  30 fps from the start and lost its page state after 3.5 min, without reproducing; another tab on
  the same GPU is the likeliest cause.
- Scale: if the slowdown is only on the dev server after many edits, a reload clears it. The fixed
  cost is the 6 torus views; the 2× ink-line resolution is never reached on this machine.

## Painted hinterland vs. walkable land (2026-12-11)
- Initial state: in the O'Neill cylinder the street is a third of a turn; the other two thirds (meadow, river, skylight, sea, end windows) are a ray-traced picture on the sky dome, placed relative to the viewer along the mall and to the mall's axis around it.
- Goal state: land one can walk out onto, with things on it ("other visualizers"), and ends that can be approached.
- Obstacle: physics still wraps the walker across the 500 m cell, so stepping off the street's side lands on its other side while the eye sees meadow; the end windows hold 1150 m off like a rainbow because the street repeats along the mall without end; glass that writes depth hides later-drawn copies' opaque things behind it, and all building meshes sit at the origin so three.js cannot sort glass behind glass.
- Scale: wall 1508 m round × 2300 m between windows; street 500 m × 1080 m drawn. Making the meadow real means a ground mesh and relief for ~1000 m of arc, or a non-periodic across axis in torus.ts.

## Dense grass cost (2026-12-05)
- Initial state: pack cut-grass clumps (~4.4 triangles, alpha-tested cards) instanced at 2000/m² within 6 m of the walker; 74 ms/frame.
- Goal state: that density in view at ≤ 20 ms/frame.
- Obstacle: unprofiled. Suspects: alpha-tested overdraw of ~0.5M small triangles per bed, multiplied by each v2 pass that redraws the scene (depth/normal prepass for GTAO, SSR). Candidates: draw the dense layer only in the main pass; blades as a camera-facing shell or a GPU-generated field (compute) instead of instanced cards; fade density with distance inside one patch that follows the camera.
- Scale: one bed ≈ 60 m² of lawn ≈ 120k clumps ≈ 530k triangles.

## World edits vs. the placers' rules (2026-12-05)
- Initial state: placed things live in src/street/world.json, edited in Blender; the placers only generate a fresh snapshot.
- Goal state: edits that stay consistent with the rules the placers enforced.
- Obstacle: nothing checks an edited world. `halfWidth` (water.ts) still describes the canal by formula, so the crowd's lanes and any regenerated planting ignore an edited basin; a shack or guard moved off its roof keeps its old deck height unless moved in z; the torus seam trimming is not reapplied; shop signs and doors are by list order, so a duplicated bay takes the next sign along. A `world.check` (lint for world.json: things on roofs, out of water, off seams) would catch these.
- Scale: ~600 records; a Blender build or read takes ~4 s.
