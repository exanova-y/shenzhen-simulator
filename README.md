# walking-street

A three.js model of Huaqiangbei walking street (华强路步行街, Shenzhen) and the
blocks around it: a 500 m × 500 m slab centred on the south stretch of the
mall beside SEG Electronics Market. React + TypeScript + react-three-fiber.
Street structure is imported from OpenStreetMap.

![overview](examples/overview.png)
![walk](examples/walk.png)
![](zipline-sign.png)
![](civic-post.png)
![](examples/jensen-thirty-days.jpg)
![](examples/guard-tiktok.png)

| Looking up, clear                    | Cloudy                                 |
| ------------------------------------ | -------------------------------------- |
| ![clear sky](examples/sky-clear.png) | ![cloudy sky](examples/sky-cloudy.png) |

## Feature: the rooftop security guards (保安)

Ten security guards keep watch over the roofs, one on every salvage shack's roof
and the rest on other roofs. In practice they mostly don't watch. Each wears a dark
uniform and a peaked cap with a gold badge. About half slouch on moulded plastic
chairs (red, blue, green or white), and more chairs lie around the roofs, some
knocked onto their backs. Guards and chairs are solid: you bump into them.

| Smoking                              | On TikTok                               | On a call                             |
| ------------------------------------ | --------------------------------------- | ------------------------------------- |
| ![smoking](examples/guard-smoke.png) | ![on TikTok](examples/guard-tiktok.png) | ![on a call](examples/guard-call.png) |

**What they do is a Markov chain** (`street/vigil.ts`). Every guard holds one of
three postures for 20 s, then draws the next from that posture's row:

| from \ to  | smoke | tiktok | call |
| ---------- | ----- | ------ | ---- |
| **smoke**  | ⅓     | ⅓      | ⅓    |
| **tiktok** | ⅓     | ⅓      | ⅓    |
| **call**   | ⅓     | ⅓      | ⅓    |

Every row is the same, so the next posture doesn't depend on the last one. The
long-run share of each posture is a third, and the test simulates six hours of
shifts to check it. A call is the one exception to the 20 s timer: nobody hangs
up mid-sentence, so a call runs to its last line. The guards start at seeded
postures, part-way through, so they don't all change at once.

- **Smoking**: a lit cigarette between the fingers of the hanging hand, with
  puffs of smoke curling up past the cap.
- **On TikTok**: phone held out, head bowed over it. You can hear the feed:
  three 5 s pop clips with a 1.5 s swipe between them, each drawn from eight
  synthesised songs, then silence until the posture changes. A ♪ ♫ bubble shows
  while a clip plays. The songs are synthesised in the browser
  (`acoustics/songbook.ts`, rendered by `pop.ts`): four-on-the-floor kick,
  backbeat snare and clap, disco open hats on the offbeat, octave-bouncing bass,
  chord stabs or a pumping pad, and a hook on a square, saw, flute or plucked
  lead. Five are chart-pop and disco loops (I–V–vi–IV, vi–IV–I–V, I–vi–IV–V).
  Three are in Chinese pop styles, with original melodies that copy no real
  song: a 广场舞 (square-dance) disco with a dizi-like flute on the gong
  pentatonic scale, a Mandopop disco on the Royal Road progression (王道进行,
  IV–V–iii–vi) with a guzheng-like pluck, and a 抖音-style electro loop with a
  pumping pad. Nothing is recorded or licensed. They
  play through a phone loudspeaker (`acoustics/speaker.ts`): nothing below
  700 Hz or above 4.5 kHz, a presence bump, a hard limiter. You hear the
  nearest phone, fading out by 25 m.
- **On a call**: phone at the ear, one side of the conversation in a speech
  bubble, with pauses while the other end talks, in Mandarin or English: an
  all-clear to the 队长 (team leader), dinner plans with 老婆 (wife),
  reassuring 妈 (mum), a takeaway delivery, or reporting someone who just
  ziplined off the roof (不归我们管吧？, "not our problem, is it?").

To find them, fly up (in Walk mode, double-tap Space) onto any roof with a shack.

## Current state

Street structure from OSM (ground slab, pedestrian paving, roads, footways,
building massing at OSM heights) plus generated street life. No facades above
the ground floor, metro entrances or people yet.

Store loudspeakers: about two stores in five stand a black speaker cabinet on
the paving beside their door (34 on the street). Every one is visibly playing:
the cones swell and push out on the kick and the cabinet hops, then shivers
until the next beat, each store at its own tempo. Each store loops the same
eight-track playlist in `public/sounds/music` like a radio, each song
from its middle, every store from its own place in it. Within 30 m of a speaker
you hear that store's song where the store has got to, with a "♪ title · artist"
caption bottom-left. The sound is modelled on the way to your ear:

- **Near (under 10 m)** it plays as released. **Far (past 25 m)** it is a cheap
  street PA: narrow band, grit, tape wow, crackle.
- **Distance:** level falls with distance, the air dulls the treble, and each path
  arrives late at 343 m/s. Walk or glide toward a speaker and the pitch rises (Doppler).
- **Reflections:** up to four echoes off the nearest tower facades (image sources,
  only where the bounce lands on the wall and below its roof), plus a street-canyon tail.
- **Spatialisation:** every path is placed by an HRTF panner, so a speaker behind
  you sounds behind you.

A green ring spinning at its foot marks the speaker playing (amber while it loads or the browser
blocks autoplay). Hear it: [3 m away](examples/audio/store-speaker-near.mp3),
[19 m away](examples/audio/store-speaker-far.mp3).

![A store speaker beside a phone-repair shop's door](examples/store-speaker.jpg)

Weather: an unbroken deep-blue sky with a printed sun by default. The ☀ Clear /
☁ Cloudy buttons drift the sky to ink-rimmed, cel-shaded clouds over a few
seconds; the sunlight dims and shadows soften with the cover.

- Style: follows `stylereference.jpeg` — flat cel-shaded pigments on warm
  paper with wobbly black ink outlines traced in screen space, rendered at 2×
  or more. Buildings are split into podium, set-back tower, floor bands,
  parapets and rooftop plant so the ink has forms to trace. Surfaces are plain
  colour; textures are a later stage. No people.
- Remembered location: while walking, position and view direction are saved
  every minute and on leaving the page; a reload reopens walk mode there.
- Drawing cost: repeated things are instanced — one base geometry held once
  and drawn at every placement in a single call (`Batch.tsx` for static
  things; `Plants.tsx` moves plants between per-level batches). Level of
  detail is automatic for plants only (model within 80 m, ball with accents
  to 240 m, plain ball beyond) and for faces (hidden past 70 m). Buildings,
  shops and bodies have one level. One material per distinct paint is shared
  by every mesh wearing it (`Paint.tsx`). The debug readout in Walk mode shows
  frame time, renders per pass, draw calls and triangles.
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
- Jensen's jacket is the one polished surface (`Jacket.tsx`): near-black under a clear coat,
  reflecting a small painted studio (`reflection.ts`: dark, with two light panels and a sun), so
  it stays black and carries streaks of light that slide as you move. Lapels, epaulettes, zips
  and a buckle make it a biker jacket.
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
  at the bow of the lake boat (`Jensen.tsx`; no free STL of him was found) and nods when you
  come within 9 m. Steal his graphics card and he curses you ("I wish upon you ample
  doses of pain and suffering"), then goes back to his quotes in a random order,
  drawn anew for each theft. His boat is loaded with what he sells (`Cargo.tsx`): a three-cabinet compute
  cluster with flickering status lights under the canopy, stacks of graphics cards, and circuit boards.
  Alexey Guzey sits on the lake's edge beside it, legs over the water
  (`Guzey.tsx`: sweater, grey scarf, coffee, Gaidar's Гибель империи). Yudhister sits next to
  him with long hair and a copy of Récoltes et Semailles (`Yudhister.tsx`), and Eliezer
  Yudkowsky beside them in a black hat and coat, bearded (`Yudkowsky.tsx`). Alexey and Yudhister
  talk now and then, out loud: every line is a recorded ElevenLabs take, Alexey in a
  Russian-accented voice (Serghei) and Yudhister in the voice chosen for him, heard from where
  each sits and gone by 30 m. A bubble stays up until its take has played; arrive mid-line and
  you hear the rest of it (`acoustics/voices.ts`, `street/diction.ts`). Eight of the thirty
  pedestrians wear something on their heads: turbans, hijabs, white keffiyehs with a black
  cord, and yarmulkes (`Headwear.tsx`). The surface is two texture layers
  sliding at different speeds. Planters step outward around the lake.
- Civic post: about three shopfronts north of the lakeside bench, a red board carries
  two slogans with their English, 文明华强北 (Civilised Huaqiangbei) and 平安你我他 (Safety for
  you, me and everyone), over a brown pictogram of a smiling family of five holding hands (grandmother,
  parents, daughter, son). A pole beside it carries two horn loudspeakers that play Huaqiangbei's own
  public security announcement (a CC0 recording made there) every five minutes, the first
  8 s after sound starts. Loud beneath the post, fading to nothing 120 m off, panned to the
  side it stands on (`civic.ts`, `Loudspeaker.tsx`, `airtime.ts`, `broadcast.ts`).

  ![the civic post](examples/civic-post.png) ![its board](examples/civic-board.png)

- The flautist: on the mall's west side, 37 m from the walk's start, an old man sits with his
  back to an orchid tree, on a flattened carton, playing the dizi (`street/flautist.ts`,
  `scene/Pitch.tsx`, `Grandpa.tsx`). No store speaker reaches him: the nearest is 39 m off,
  past the 30 m their songs carry. White 老头衫 undershirt, grey trousers, cropped white hair,
  a wispy goatee, heavy lids; he sways as he plays and notes drift up from the flute's end.
  The dizi has red silk bindings, six finger holes and the membrane hole, and a red knot and
  tassel. In front of him: an enamel mug lettered 为人民服务 with a few coins, a green
  扫码赞赏 ("scan to tip") code on a stand (it decodes to nothing), and a carton flap brushed
  笛子独奏《梁祝》, "dizi solo: The Butterfly Lovers". He and his things are solid.
  He plays a recorded dizi cover of the Butterfly Lovers theme (`public/sounds/butterfly-lovers.mp3`,
  2 min 14 s, supplied by the user), then rests 8 s, round after round on the clock, so
  walking up mid-tune hears it from where he has got to (`acoustics/recital.ts`, `dizi.ts`).
  Heard within 45 m, loudest within 3 m, panned to his side.

  ![the flautist under the orchid tree](examples/grandpa-dizi.png)

- Scooters: nine electric kick scooters weave down the mall lanes on a wandering sine
  (`swerve.ts`), each replaced on a random lane when it reaches the end. Riders wear
  helmets. One heading at the walker gives a double honk (synthesised, `horn.ts`) and the
  rider shouts a line in Mandarin with English in the bubble: a recorded ElevenLabs take, two
  courier voices taking turns (`acoustics/voices.ts`), or the browser’s speech synthesiser for a
  line with no take (`shout.ts`). A scooter that hits the walker stops and its rider
  complains, and the view wobbles for a second (`jolt.ts`, `Shake.tsx`).

  ![a rider shouting 借过借过！](examples/scooter-warning.png)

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
- A help panel, open on a first visit: a square in the middle of the screen,
  text left-aligned, with the street darkened around it. Help (top right), H or
  a click outside it closes it (remembered). Light grey text with headings and
  scores in #83a1eb, no panel of its own, set in Ubuntu.
  Visitors see the help text (`src/help.md`); developer mode (` key or its
  button) adds the views, plant detail, weather, torus, sound, map facts and
  debug readout.
  Its text, the controls and things to do ordered by irresponsibility points,
  is `src/help.md`: edit it like any Markdown file.
- Two modes; Walk is the default (Overview through developer mode or `/#overview`):
  - Overview — mouse orbit from above, with building name labels.
  - Walk — eye level, starting on the lake's east bank facing Jensen's boat, beside
    Alexey and Yudhister (or wherever the last visit left off).
    W/S forward and back, A/D sidestep, Shift or a double-tapped W
    runs. Space jumps; double-tap Space to fly (Space rises, Shift free-falls under g,
    touching the ground or another double tap drops you). Turn the head with the
    arrow keys or by dragging the mouse (the view turns toward the pointer).
    Climb a tree: face its trunk and hold W; S climbs down, and letting go holds
    on. Banyans, camphors, orchid trees and palms have a floor of boughs in the
    crown to stand on; walk off its edge to drop.
    Each climb costs 6 (ir)responsibility points, counted once as you leave
    the ground.
    Ride a boat: jump onto a sampan's bow or stern from the bank (its deck is
    too far out to step to) and stand there; it carries you as it drifts and
    bobs, with no steering. You can walk about the bow and stern, on planks, but
    not under the low canopy; jump onto the canopy's roof to ride up there.
    Solid ground with depth: buildings, tree trunks, shrubs, topiary, box
    hedges and bridge rails stop
    you, and you slide along them. You can step up 0.35 m without jumping,
    which covers kerbs and the 0.24 m bridge decks. Planters (0.5 m) need a
    jump, and then you stand on them. Walk into the canal and you drop 0.6 m
    under g to wade at its bed; climbing out needs a jump. Flying over a roof
    and sinking lands you on it. You cannot leave the slab.

![wading in the canal](examples/depth-canal.png)

- Ziplines: one building in four (10 of 38, picked by a fixed seed) strings a cable from a
  mast on its roof to a lower roof (`street/ropeway.ts`). The longest runs 276 m from the
  top of 赛格广场 (292 m) down to 华强广场酒店; four cross the mall overhead, such as
  赛格工业大厦 to 华强广场 (94 m). A roof launches one cable but may receive several.
  Get onto the roof (fly up), stand by the mast with the red cap and press E to clip on;
  the readout says when a cable is in reach. Gravity does the rest (`physics/trolley.ts`):
  along the cable dv/dt = g·sin θ − μ·g·cos θ − k·v², with rolling resistance μ = 0.015 and
  air drag k = 0.005 /m, so the rides peak between 10 and 27 m/s and take 6 to 18 s. S is
  the hand brake and can hold you still; E or Space lets go mid-span and you fall. A spring
  arrester slows the last metres to 2 m/s and sets you down on the far roof. A cable can
  also be caught mid-span from the air. Cables descend all the way (the sag is kept under
  an eighth of the drop), clear every roof beneath by 9 m, and stay inside the torus's
  cell, so they are the same with the torus on or off.
  Beside every launch mast stands a sign (`scene/invitation.ts`): an executive on the bar
  saying "Swing by anytime!", and the key, E, to clip on. It reads from both sides.

  ![the sign beside a launch mast](examples/zipline-sign.png)

- Executives: five white-collar commuters (white shirt, dark trousers, a tie) ride the
  ziplines, one for every two lines (`scene/Executives.tsx`, `physics/commute.ts`). Each
  hangs from a trolley by both hands under the same physics as you, rests 4 s at the low
  mast, then starts down the next line. They do not collide with you or each other.

| An executive crossing the mall               | Riding 赛格工业大厦 → 华强广场     |
| -------------------------------------------- | ---------------------------------- |
| ![executive](examples/zipline-executive.png) | ![ride](examples/zipline-ride.png) |

- Rooftop shacks: five corrugated-tin salvage shacks of old electronics, one each on five
  roofs 16–105 m up (`street/shacks.ts`, `scene/Shack.tsx`, `scene/Stock.tsx`). Each is an
  invented 回收 trader (`street/scrapyard.ts`) with one trade: old phones and boards, pulled
  phone parts, CRT monitors, drives and RAM, scrap PCBs. A painted door sign, a hand-lettered
  notice on the open door, a bare bulb, plank floor, a bench and crates, and four labelled
  shelf tiers of stock. Walk in: the walls, lintel, roof and fittings are solid
  (`physics/enclosure.ts`), and steps ring off the tin inside (`acoustics/room.ts`). They keep
  clear of masts and solar-row sites and of the torus seams.

| The monitor yard's door                | Old Chen's phones and boards               |
| -------------------------------------- | ------------------------------------------ |
| ![shack door](examples/shack-door.png) | ![shack inside](examples/shack-phones.png) |

- Gliding (torus only): on the torus, a double tap of Space while in the air —
  hovering in powered flight, falling off a roof, clinging to a trunk — spreads a
  wing instead of dropping (`physics/aerofoil.ts`, `flight.ts` `wingTap`); from the
  ground it does so only off a run. From a 150 m hover the wing dives about 40 m
  to gather speed, then glides for about 100 s and 1.9 km, five laps of the cell. Lift is the lift equation,
  L = ½ρV²S·C_L, with drag C_D = C_D0 + k·C_L²; the wing (3 m², 70 kg walker)
  stalls at 16 m/s, so a walk (6 m/s) only hops while a run (24 m/s) takes off.
  Look up to rotate and climb, look at the horizon to glide (about 15:1, sinking
  1.3 m/s at 19 m/s), look down to dive; the wing banks toward where you look,
  S is the airbrake, another double tap folds it and you fall. A running
  take-off held 14° nose-up for 1.5 s peaks near 9 m and stays up about 9 s over
  175 m. Walls take your speed; touching ground lands. The readout shows
  airspeed, sink, α, bank, lift in g, L/D and the frame time against 16.7 ms.

- Torus (Walk mode, ∞ button): the repeating cell is 360 m of the mall, as
  wide as the map, aligned with its axis; walking off one edge enters at the
  other and the street repeats without end. 360 m is a multiple of the planter
  spacing, the avenue's species cycle and the paving grid, so the mall runs on
  across the seams. The eight neighbouring copies are drawn by re-rendering the
  same meshes from a shifted camera, each clipped to the cell (`images.ts`).
  Nothing planted is cut open by a seam: a planter crossing one is shortened to end
  inside the cell, and a tree or shrub whose crown would cross is left out. The canal
  runs on to the seam instead of stopping a step short (`planting.ts`, `water.ts`).
  Buildings reaching within 3 m of a seam are cut back to that line and closed with a
  wall (`closure.ts`), so across any seam two closed buildings face each other over a
  6 m lane, the same from either side. The debug readout's `point` line gives the
  walker's position on the map and in the cell, and the distance to the nearest seam.
  ![the north seam from above: a closed planter, the canal running on](examples/seam-north.png)
  On by default in Walk mode and remembered.
  Nothing further than 364 m, measured round the bend, is drawn
  (`physics/horizon.ts`): paint and ink dissolve into the sky behind them from
  130 m, and are gone at 364 m, so no edge shows. Copies of the cell beyond that
  or out of view are skipped (usually two to four of the nine are drawn), and
  within each copy so is every mesh that is beyond it, out of view once bent,
  or a speck under about three pixels (`cull.ts`). Plant detail on the torus:
  model within 60 m, ball with accents to 150 m, plain ball to the horizon,
  chosen by distance to the nearest copy; faces likewise.
  The torus is drawn curved, from the inside, like the folded city in
  Inception: every surface is bent in the vertex shader round a circle of
  320 m along the mall and 640 m across it whose centre is overhead, measured
  from where you stand (`curvature.ts`, the sum in `physics/bend.ts`). The
  street climbs away ahead and behind and towers lean in towards the axis.
  Large flat meshes are first cut into triangles of at most 6 m (`refine.ts`),
  since only vertices move. Walking, collision and shadows are worked out on
  the flat street. Each copy is cut at the cell's edges in flat coordinates,
  so the bent copies still meet. The sun's shadow map is drawn once a frame,
  before the copies, leaving out casters smaller than one of its texels.
- Sound (Walk mode): only your own feet. A step per stride at 130 steps a minute
  (180 running) while you move, in the sound of what is underfoot: a recorded
  footstep on the paving, road and roofs, a recorded step on grass on the planter lawns, and
  recorded rustling through bushes on hedge tops and tree crowns; planks are synthesised.
  In the water, a recorded splash when you go in (louder from a jump) and one
  per stride while you wade. Crossing from one surface to another sounds the new
  one once, at once; so does landing from a jump. Standing still or in the air
  is silent. Near the planting the insects sing: cicadas in the crowns of the
  avenue trees (loud, heard 35 m off, louder under a row of them) and crickets
  down in the planter beds and kumquat pots (heard only within about 12 m),
  each panned toward the side they are on (`acoustics/chorus.ts`,
  `insects.ts`). A recorded 6 s loop of each, one of several takes drawn
  at random per visit. A debug readout under the HUD text shows
  the surface, speed, cadence, last sound cued and the audio state. Audio starts
  on your first click or key press, as browsers require. 🔊/🔇 in the HUD mutes
  it. Every 10 s or so (at random) a car, now and then a truck or moped, honks somewhere across
  the block: a tap, a double, an impatient run or a long lean, sometimes answered
  (`acoustics/traffic.ts`). Recordings are public domain / CC0 (one cicada take is
  under the Pixabay Content License), credited in `public/sounds/SOURCES.md`.

## Photoreal surfaces: water, glass, leaves

In photoreal optics (`?optics=photoreal`, WebGPU) three surfaces get their own materials:

- **Canal water** (`rendering/water.ts`): dark body, ior 1.333 (F0 ≈ 2 %), with Fresnel doing
  the work: near-black underfoot, sky toward the far bank. Four travelling wind-ripple waves
  (deep-water speeds) tilt the normal so facets catch the blue sky overhead; they fade past
  ~100 m so they don't alias. SSR adds the banks, trees and towers.
- **Shop windows** (`rendering/glazing.ts`): float glass, ior 1.52, reflecting sky and street,
  with a faint fluorescent interior showing through face-on (weighted by 1 − Fresnel).
  Curtain-wall facades get the same full-strength sky reflection.
- **Leaves** (`rendering/translucency.ts`): sun on the far side of a leaf card comes through,
  yellower than it went in, plus a forward-scattering glow looking toward the sun.

Reflections read the scene's environment map, so they follow whatever sky or HDRI the
lighting pass installs. The specular is raised to `REFLECTANCE.sky` (6) times the map
while diffuse fill stays as the lighting pass set it (`rendering/specular.ts`).
In dev, `__reflection` in the console holds every live uniform.

| Canal                                      | Shop glass                                 |
| ------------------------------------------ | ------------------------------------------ |
| ![water](examples/photoreal-water.jpg)     | ![glass](examples/photoreal-glass.jpg)     |
| **Backlit crown, transmission on**         | **Off**                                    |
| ![on](examples/photoreal-leaves-on.png)    | ![off](examples/photoreal-leaves-off.png)  |

## Run

```sh
pnpm install
pnpm dev          # open the printed localhost URL
                  # …/load: the loading screen alone, looping under a pretend load
```

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test` (physics on the real street), `pnpm build`, `pnpm format`.

Photoreal optics (WebGPU): open `/?optics=photoreal`, or press ◐ in developer mode (the choice is
remembered; `?optics=ink` goes back). Assets: `pnpm pbr` (scanned surfaces) and `pnpm hdri` (the
sky light), both CC0, already in `public/`. Dev-only URL flags: `stage=color|lit|ao|gi|reflected|graded`
shows one pass of the chain, `nopost` skips post-processing; `__optics` in the console holds the passes.
In developer mode (the backtick key) a **Photoreal optics** panel (top right) adjusts sun angle and strength, water (ripples, sky reflectance), sky
fill, haze, shadow bias, occlusion, bounce, reflections and the grade live. Edits persist in this
browser as a draft until **Save to rendering.json** writes them to `src/rendering/rendering.json`
(committed; dev server only). **Revert** returns to the file. The field meanings are in `tuning.ts`.

Refresh from OpenStreetMap (only needed to move or resize `SITE` in
`src/street/site.ts`, or to pick up map edits):

```sh
pnpm osm:fetch    # → data/osm.json (raw)
pnpm osm:build    # → src/street/street.json (local metres, clipped)
```

Record the spoken lines with ElevenLabs (lakeside talk and rider shouts; key via 1Password, library
voices need a paid plan). Only lines with no take are recorded; delete an mp3 to redo it:

```sh
op run --env-file .env.op -- pnpm cast            # → public/sounds/voices/*.mp3, src/street/diction.json
op run --env-file .env.op -- pnpm cast audition   # list candidate library voices
op run --env-file .env.op -- pnpm viraj           # the Indian phone reader's lines → public/sounds/viraj/
op run --env-file .env.op -- pnpm voice "<text>" <name> [voiceId]   # one clip → public/sounds/<name>.mp3
```

Refresh the named stores from AMap (needs a Web 服务 key; `.env.op` holds a
1Password reference to it). Each run reshuffles the order:

```sh
op run --env-file .env.op -- pnpm amap:fetch   # → src/street/amap.json
```

Publish: the app is served at https://adiabatic.garden/walk/ from the garden repo (`../garden`).

```sh
pnpm deploy:garden --dry-run   # build, replace ../garden/walk with dist/, stage it; no commit
pnpm deploy:garden             # the same, then commit walk/ alone and push the garden's main
```

It publishes the working tree as it is, committed or not, and refuses if the garden is off
`main` or has other uncommitted changes. Cloudflare Pages builds the push; the page updates
about a minute later. (`pnpm deploy` is pnpm's own workspace command, hence the name.)

## Tree

```
walking-street/
├── data/osm.json            raw OSM download (site + 150 m margin)
├── public/
│   ├── textures/            glass, grass, water, ripples, flowers, shrub (.svg); leather (.jpg, unused)
│   ├── models/              six .glb plants (1.2 MB, slimmed) and SOURCES.md
│   ├── fonts/               Ubuntu (regular, bold, italic, bold italic) as woff2, and its licence (UFL)
│   └── sounds/              step, grass, bush, splash (four .wav takes each); cicada (3) and cricket (2) loops; car, truck, moped horns; SOURCES.md (+ unused loops)
├── examples/                representative renders (overview, walk, sky, depth)
│   └── audio/               15 s mp3s from the walk: people scrolling, pressing F, a guard on TikTok
├── tests/
│   ├── recital.test.ts      when the flautist plays and rests, how far he is heard, where he sits
│   ├── physics.test.ts      walks the real relief: walls, planters, canal, bridges
│   ├── dialogue.test.ts     the lakeside talk: sometimes on, turns alternate
│   ├── bump.test.ts         a bumped pedestrian looks at you for 2 s, once per bump
│   ├── climb.test.ts        up a banyan into its boughs, clinging, down; walking under crowns
│   ├── wingtap.test.ts      double tap on the torus: hover → glide, glide → fall, walk → hover
│   ├── ropeway.test.ts      ziplines: one roof in four, clear of roofs, every ride arrives, brake holds, executives
│   ├── shacks.test.ts       five shacks on five roofs, clear of masts and rows, walkable doorway
│   ├── vigil.test.ts        guards: ⅓ matrix, uniform long run, calls finish, placement, TikTok clip schedule
│   ├── aerofoil.test.ts     lift equation: walk hops, run takes off, 15:1 glide, cost per frame
│   ├── gait.test.ts         steps and splashes only while moving, 130 bpm, by material
│   ├── tessellation.test.ts lays the real paving: bands, water, overlaps
│   ├── bend.test.ts         the curved torus's shape
│   ├── seam.test.ts         planters, crowns and the canal at the torus's seams
│   └── torus.test.ts        wrapping, nearest-image distance, neighbouring copies
├── scripts/
│   ├── amap.ts              download 20 nearby stores from AMap, shuffled
│   ├── fetch.ts             download raw OSM for the site bounding box
│   ├── build.ts             OSM ways → buildings / surfaces / paths
│   ├── clip.ts              polygon and polyline clipping to the site
│   ├── textures.ts          writes the texture tiles
│   ├── slim.ts              shrinks the plant models for LOD 2 (pnpm models:slim)
│   ├── deploy.ts            publishes to adiabatic.garden/walk via ../garden (pnpm deploy:garden)
│   ├── ledger.ts            dev-server route that saves the optics panel to rendering.json
│   └── texture/             draw.ts (seamless ink helpers), tiles.ts (the four tiles)
└── src/
    ├── main.tsx, App.tsx    entry, HUD overlay, mode switch
    ├── Retort.tsx           the "Stop scrolling your phone!" prompt and how it was taken
    ├── retort.css           the remark button's styles
    ├── Credit.tsx           the "♪ title · artist" caption while a store speaker in reach plays
    ├── credit.css           the caption, stacked above the OpenStreetMap line
    ├── Keycaps.tsx          walk keys tile, bottom left, lit while held (Walk mode)
    ├── keycaps.css          its six caps
    ├── Pockets.tsx          steal Jensen's GPU (G), resell it at a shop (R), inventory (I)
    ├── help.md              the help panel's text (H): controls and things to do, scored. Edit freely
    ├── Loader.tsx           first-load cover: green progress bar fed by three's loading manager
    ├── load.tsx, Rehearsal.tsx  the /load page: the Loader alone, a pretend load, reloading to loop
    ├── Sprinter.tsx         its SVG cartoon of Jensen running with a GPU
    ├── loader.css           cream page, outlined bar, run cycle keyframes
    ├── Help.tsx             renders help.md for the current view, filling in {climb}, {bump}, {remark}, {minute}
    ├── help.css             its layout, scores in a column, and the Ubuntu font for the panel
    ├── pockets.css          their prompts and the inventory panel
    ├── Readout.tsx          debug readout: position (map, cell, nearest seam), sound model, frame time and draw cost (Walk mode)
    ├── index.css
    ├── acoustics/           sound domain (no three.js)
    │   ├── mixer.ts         Web Audio: which sound each cue plays; mute
    │   ├── bank.ts          recorded takes, replayed at random with a nudge of speed
    │   ├── noise.ts         shared noise buffer, jitter and envelope for one-shots
    │   ├── footstep.ts      synthesised step: planks, and a fallback if a recording fails
    │   ├── pop.ts           renders the songbook into 5 s buffers, offline, once
    │   ├── songbook.ts      the eight synthesised songs: chart-pop, disco, 广场舞, Mandopop, 抖音 electro
    │   ├── catalogue.ts     the eight local tracks (public/sounds/music) the store speakers loop, like a radio
    │   ├── onair.ts         what the store speaker is doing: song, transport, position, level
    │   ├── loudspeaker.ts   the store speaker's transport: cue the song at the store's place, start, linger, re-cue
    │   ├── propagation.ts   speaker → ear: clean near, lo-fi far, direct + facade echoes + canyon tail, soft ceiling
    │   ├── ray.ts           one sound path: delay (Doppler), air low-pass, level, HRTF panner
    │   ├── reflections.ts   first-order facade echoes by the image-source method; speed of sound, air absorption
    │   ├── lofi.ts          street-PA chain: narrow band, grit, wow and flutter, limiter, crackle
    │   ├── speaker.ts       a phone loudspeaker: band-limited, limited hard, fades with distance
    │   ├── cues.ts          one-shot cues: the walker’s feet, scooter horns and shouts
    │   ├── horn.ts          a scooter’s horn: presses cut from three recorded car-horn tones
    │   ├── klaxon.ts        the five rhythms a rider leans on the horn in
    │   ├── hubbub.ts        how loud the distant crowd is: by height above the street, indoors
    │   ├── murmur.ts        the distant crowd: a looped Chinese pedestrian street, low and dulled
    │   ├── airtime.ts       when the civic announcement is on air; its level and pan for the walker
    │   ├── broadcast.ts     plays the announcement at the right offset, placed by level and pan
    │   ├── recital.ts       the flautist’s recording, its rounds and rests, how far he carries
    │   ├── dizi.ts          plays the recording at the right offset, placed by level and pan
    │   ├── chorus.ts        where cicadas (tree crowns) and crickets (beds, pots) sing; their level and pan for the walker
    │   ├── insects.ts       the cicada and cricket loops, set by the chorus every frame
    │   ├── farfield.ts      distant horns as a Poisson process: vehicle, presses, distance, level
    │   ├── traffic.ts       distant car, truck and moped horns across the block, on their own timer
    │   ├── shout.ts         a rider’s shout through the browser’s speech synthesiser, when it has no take
    │   ├── voices.ts        recorded speech: the lakeside lines from where the speaker sits; riders’ shouts
    │   ├── footfall.ts      per frame: what is underfoot → gait → cue and readout
    │   └── telemetry.ts     what the sound model believes now, for the readout
    ├── physics/             walker physics domain (no three.js)
    │   ├── motion.ts        gravity, jump, flight on a variable floor, double tap
    │   ├── aerofoil.ts      glider point mass: lift equation, drag polar, stall, banked turns
    │   ├── flight.ts        a glide in the world: collisions, landing, folding, readout instruments
    │   ├── torus.ts         periodic cell along the mall: wrap, nearest image, copies, walls
    │   ├── deck.ts          the sampans as floors: where each is now, its hull, deck and canopy roof, the canopy as a wall
    │   ├── bend.ts          where a point of the flat street is drawn on the curved torus
    │   ├── horizon.ts       how far the torus street is drawn, and where it starts to fade
   ├── waypoint.ts      last location, kept across reloads
    │   ├── gait.ts          step and splash cues: per stride while moving, plunge on entry
    │   ├── pacing.ts        where a pedestrian is on their route at time t
    │   ├── throng.ts        people giving way to people (in progress)
    │   ├── contact.ts       collision courses, touch; keeps the walker out of people
    │   ├── swerve.ts        the scooter fleet: weave, warn the walker, stop on a hit
    │   ├── jolt.ts          the decaying wobble of the view after a hit
    │   ├── relief.ts        street → solid prisms, sunken pits, paving skins; materials
    │   ├── collision.ts     grid index; floor, material, overlap, sliding, wet feet, grip
    │   ├── trolley.ts       riding a zipline: gravity, rolling resistance, drag, brake, arrester
    │   ├── commute.ts       executives: ride a line, rest, start down the next
    │   ├── enclosure.ts     shacks and solar rows as solids; which shack the walker is in
    │   ├── climb.ts         climbing trunks: up on W, down on S, clinging between
    │   ├── tumble.ts        falling off a tree, as against climbing down it
    │   └── clearance.ts     crowd routes steered round obstacles (1-D LP per point)
    ├── rendering/           photoreal optics on WebGPU (?optics=photoreal); the ink look stays in scene/
    │   ├── regime.ts        which optics: ink (WebGL) or photoreal (WebGPU), fixed at load
    │   ├── renderer.ts      WebGPURenderer factory for <Canvas gl>
    │   ├── Daylight.tsx     sky dome, one sun with cascaded shadows, HDRI fill, haze
    │   ├── hdri.ts          loads the HDRI, clips its sun, measures sun/sky balance
    │   ├── cadence.ts       one shadow cascade redrawn per frame, near one every other
    │   ├── Pipeline.tsx     takes over drawing with the render pipeline
    │   ├── chain.ts         MRT G-buffer → GTAO + SSGI → SSR → grade → TRAA → AgX
    │   ├── occlusion.ts     GTAO contact occlusion under feet, kerbs, corners
    │   ├── grade.ts         one colour grade for street and characters alike
    │   ├── rendering.json   saved optics values, written by the panel's Save
    │   ├── tuning.ts        every adjustable optics value, persisted; read each frame
    │   ├── Rheostat.tsx     developer panel (lil-gui) over tuning.ts
    │   ├── surfaces.ts      scanned PBR coats behind <Paint surface>
    │   ├── foliage.ts       plant models kept physically based
    │   ├── translucency.ts  light through leaves
    │   ├── water.ts         canal water
    │   ├── glazing.ts       shop-window glass
    │   └── specular.ts      mirrors see the sky at full strength
    ├── street/              data domain (no three.js)
    │   ├── site.ts          SITE extent and lat/lon projection
    │   ├── types.ts         Street, Building, Surface, Path
    │   ├── polygon.ts       containment, distances, stations, seeded random
    │   ├── massing.ts       building → podium, tower, bands, roof tiers; `surface`, the roof people stand on
    │   ├── ropeway.ts       ziplines: which roofs, where the masts stand, how the cable hangs
    │   ├── executives.ts    the zipline commuters' looks: white shirt, dark trousers, tie
    │   ├── shacks.ts        the five rooftop shacks: which roofs, where, door facing; fittings
    │   ├── scrapyard.ts     the five invented salvage traders: names, stock, door notices
    │   ├── vigil.ts         the guards' Markov chain (smoke, TikTok, call), call lines, TikTok clip schedule
    │   ├── posts.ts         where the ten guards stand or sit, their uniforms, the littered chairs
    │   ├── plot.ts          does a turned rectangle fit on a roof, clear of what stands there
    │   ├── water.ts         canal, lake, footbridges and boats along the mall axis
    │   ├── crowd.ts         thirty walkers: lanes cleared of obstacles, speeds
    │   ├── retort.ts        telling a phone user to stop scrolling: the four answers and their points
    │   ├── custody.ts       what the walker carries: Jensen's cards (a new one manifests after each theft); cash
    │   ├── looks.ts         who they are: complexion, hair, glasses, clothes
    │   ├── fleet.ts         scooter riders, paint and helmets; what they shout
    │   ├── civic.ts         the loudspeaker post: where it stands, its footprint, its sign's words
    │   ├── flautist.ts      where the flautist sits, by an orchid tree out of store-speaker range; his footprint
    │   ├── timeline.ts      spoken lines laid out on the clock (pure function of time)
    │   ├── dialogue.ts      what Yudhister and Guzey say, and when by the lake
    │   ├── monologue.ts     nine Jensen lines from the boat’s bow
    │   ├── diction.ts       which mp3 holds a recorded line, and how long it runs (diction.json)
    │   ├── voice.ts         said(speaker, time): who is saying what, across scripts; a robbed Jensen's curse, then shuffled quotes
    │   ├── species.ts       the six species, their heights, the Plant record
    │   ├── frontage.ts      walls facing paving → shop bays
    │   ├── tenancy.ts       named stores and the bays they lease
    │   ├── amplifiers.ts    which stores (40 %) stand a speaker by the door, and what it plays now
    │   ├── entrances.ts     which bays become building entrances
    │   ├── amap.json        20 AMap stores, shuffled; generated by amap:fetch
    │   ├── planting.ts      planters, shrubs and trees along the mall axis
    │   ├── intervals.ts     span sets and polygon scanlines
    │   ├── tessellation.ts  paving stones: pale running bond, dark square bands
    │   ├── street.json      generated by osm:build
    │   ├── closure.ts       cuts buildings back 3 m from the torus seams and closes them
    │   └── street.ts        typed access to street.json, buildings enclosed
    ├── rendering/           photoreal optics (WebGPU); lighting files belong to the lighting pass
    │   ├── surfaces.ts      Paint's physically based coats; water and glass branch off here
    │   ├── specular.ts      mirror(): sky reflection at REFLECTANCE.sky, diffuse fill untouched
    │   ├── water.ts         canal: Fresnel water, travelling wind ripples
    │   ├── glazing.ts       shop glass: reflections plus a lit interior behind
    │   ├── translucency.ts  LeafMaterial: sunlight through leaf cards
    │   ├── foliage.ts       downloaded plants' own materials; leaf cards use LeafMaterial
    │   └── …                Daylight, Pipeline, chain, grade, hdri, occlusion, cadence, regime, renderer
    └── scene/               rendering domain
        ├── Scene.tsx        canvas, mode switch
        ├── Soundscape.tsx   plays the walker's step and splash cues
        ├── Atmosphere.tsx   sky dome on the camera, sun and sky light
        ├── atmosphere.glsl.ts  sky gradient, sun disc, toon clouds
        ├── weather.ts       clear / cloudy, sky pigments, light vs cover
        ├── OverviewControls.tsx  bird's-eye camera with mouse orbit
        ├── WalkControls.tsx      eye-level camera: WASD, arrow keys, climbing
        ├── resume.ts        walk camera set-up where the last visit left off, split out of WalkControls
        ├── Ropeway.tsx      zipline cables, roof masts and the trolley that rolls with the rider
        ├── Executives.tsx   white-collar figures hanging from trolleys on the ziplines
        ├── Shack.tsx        tin walls, lean-to roof, open door, sign, bulb, bench and crates
        ├── Stock.tsx        shelves and stock in every shack, batched; tier labels
        ├── shelving.ts      where each shelf board, carton, board and screen goes
        ├── Occupancy.tsx    reports whether the walker is inside a shack, for the tin reverb
        ├── Guards.tsx       the guards: one cutout each, cigarette and smoke, phone, speech and ♪ bubbles
        ├── Chairs.tsx       moulded plastic chairs, upright or knocked over, one draw call
        ├── Cap.tsx          the peaked security cap, worn in the head's frame
        ├── rooftops.ts      places shacks, guards and chairs in order and gathers their solids
        ├── invitation.ts    the "Swing by anytime!" sign at each launch mast, drawn on canvas
        ├── dragLook.ts      mouse-drag head turning, split out of WalkControls
        ├── Ground.tsx       slab, paving, road and footway ribbons
        ├── Buildings.tsx    merged wall / band / roof geometry with name labels
        ├── Paint.tsx        cel-shaded material, one per distinct paint, shared
        ├── Pavers.tsx       every paving stone in one batch
        ├── toon.ts          the same paint as a plain material, tone ramp
        ├── textures.ts      loads the tiles with their repeats
        ├── flora.ts         per-species model, colours, detail ranges
        ├── models.ts        repaint and normalise a downloaded model into instanceable parts
        ├── stand.ts         plant placements and level of detail, per species
        ├── Batch.tsx        one geometry drawn many times in one call (static instancing)
        ├── Near.tsx         detail drawn only close to the camera
        ├── Water.tsx        sunken basins, two-layer water surface, coping, bridges
        ├── Sampan.tsx       a bobbing, wandering covered boat, moved by physics/deck.ts
        ├── ferry.ts         riding the boats: carries whoever stands on one, planks underfoot
        ├── Jensen.tsx       paper-cutout cartoon figure for the lake boat
        ├── Nod.tsx          head pivot: two nods when the viewer approaches
        ├── Jacket.tsx       his leather jacket: polished reflective black, biker fittings
        ├── reflection.ts    the painted surround a polished surface reflects
        ├── Cargo.tsx        his boat's load: server racks, graphics cards, circuit boards
        ├── hardware.ts      canvas-drawn rack fronts and circuit boards
        ├── Cutout.tsx       one cartoon pedestrian, coloured by its look
        ├── Phone.tsx        a walker's right arm on their phone: reading it, or a call at the ear
        ├── Glow.tsx         a phone screen cutting hue every 1.5–2.4 s, and its light on the face
        ├── beard.ts         Yudkowsky's beard shrink-wrapped onto the jaw, and his sidelocks, all outside the head
        ├── Fence.tsx        every shop window as a buyer: tells custody when one is within reach
        ├── Playing.tsx      debug: a ring spinning at the foot of the store speaker in reach, green while its song is sounding
        ├── Drape.tsx        long hair that twists after the head, springy at the tips
        ├── Gaze.tsx         head pivot: glances, tracks you (Yudhister, Guzey), looks round when bumped
        ├── Hair.tsx         a model hairstyle in a given colour
        ├── Headwear.tsx     hijab, turban, keffiyeh and yarmulke, built from primitives
        ├── Coils.tsx        afro and dreadlocks, balls and rods welded into one geometry
        ├── Glasses.tsx      a round or square rim for one eye
        ├── Eyes.tsx         eyes, pupils that can track the camera, glasses
        ├── Expression.tsx   brows, upper lids and mouth for a mood
        ├── Articulation.tsx a speaker's mouth: opens on vowels, shuts between words
        ├── Speech.tsx       speech bubble over a speaker, drawn in-scene so walls hide it
        ├── Shout.tsx        a scooter rider’s shout in a bubble, unscripted
        ├── bubble.ts        the bubble art shared by Speech and Shout
        ├── figure.ts        head and face proportions shared by body and face
        ├── Guzey.tsx        the cutout figure with sweater, scarf, coffee and book
        ├── Yudhister.tsx    seated cutout with long hair and a lettered textbook
        ├── Grandpa.tsx      the old man with his dizi raised: both arms, goatee, sway
        ├── Pitch.tsx        his spot on the corner: carton, mug, payment code, lettered sign
        ├── alms.ts          canvas art for the sign, the code card and the enamel mug
        ├── Notes.tsx        ♪ ♫ ♩ drifting up from a flute’s end
        ├── Yudkowsky.tsx    seated cutout in a black hat over cropped hair, coat, beard, sidelocks
        ├── Crowd.tsx        moves each pedestrian out and back along its route
        ├── Scooters.tsx     the scooter stream: frame, rider, helmet, lean; sends horns and shouts
        ├── Loudspeaker.tsx  the civic post: red board, legs, pole and two horn loudspeakers
        ├── proclamation.ts  the civic board's face: two slogans over a smiling family of five
        ├── Shake.tsx        adds the hit wobble after WalkControls has set the view
        ├── Plants.tsx       each species as instanced batches, at detail 0, 1 or 2
        ├── pigment.ts       palette sampled from the style reference
        ├── InkPass.tsx      paint + normals + ink composite, owns rendering; fade into the sky
        ├── images.ts        plans and draws the torus's copies by moving the camera
        ├── cull.ts          per copy, which meshes to draw: in reach, in view once bent, not a speck
        ├── workload.ts      what the last frame cost to draw, for the readout
        ├── curvature.ts     bends every material round the torus and cuts copies at the cell's edges
        ├── refine.ts        cuts large triangles small enough to bend
        ├── keyboard.ts      physical key codes and held-key axes for walking
        ├── Fix.tsx          reports the walker's position each frame, for the readout
        ├── topology.ts      whether the street is a torus, for distance-based detail
        ├── ink.glsl.ts      outline shader (depth curvature, normal bends)
        ├── Shops.tsx        the whole frontage as batches of one cube
        ├── Amplifiers.tsx   store speaker cabinets, cones swelling and cabinets hopping to the beat
        ├── speakers.ts      the street's store speakers, worked out once for the scene and the sound
        ├── shopfront.ts     boxes of a storefront and of a building entrance
        ├── storefront.ts    bay frame and shared shopfront dimensions
        ├── signs.ts         sign-board textures drawn on canvas
        ├── Greenery.tsx     planters, foliage and trunks, all instanced
        └── geometry.ts      ring → Shape, polyline → ribbon
```

Map data © OpenStreetMap contributors, ODbL.
