# Context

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
- Obstacle: the slab is a clipped piece of a city, not a repeating unit. Buildings, roads and
  paving are cut at its edges, so the seams are real breaks in the street, hidden only when they
  are far away. Curvature would mean bending every vertex in every material, including the
  normal pass, which the ink lines depend on.
- Scale: up to nine renders of the scene per pass, two passes per frame. Copies out of view are
  skipped, but looking along the street at an edge still draws about four. Sound, collision and
  the crowd stay in the central slab: a pedestrian walking off the edge does not reappear.
