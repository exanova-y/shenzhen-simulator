# walking-street

A three.js model of Huaqiangbei walking street (华强路步行街, Shenzhen) and the
blocks around it: a 500 m × 500 m slab centred on the south stretch of the
mall beside SEG Electronics Market. React + TypeScript + react-three-fiber.
Street structure is imported from OpenStreetMap.

### Game versions

| Local branch | Run from any checkout | Version-specific code |
| --- | --- | --- |
| `version/default` | `pnpm dev:default` | `src/rendering/default/` for the paved street's habitat trees |
| `version/photoreal` | `pnpm dev:photoreal` | `src/rendering/photoreal/` for WebGPU lighting, materials and postprocessing |
| `version/ink-v2` | `pnpm dev:ink-v2` | `src/rendering/ink-v2/` for flooded streets, decks and boats |

Run `git worktree list` to locate each checkout. Run `pnpm dev` in `walking-street`,
`walking-street-photoreal` or `walking-street-ink-v2` to follow its branch.
Vite reads the branch at startup. An explicit mode wins, including on a detached checkout
where `pnpm build --mode ink-v2` builds the flooded version. Other branches default to Ink.
Existing `?optics=` links and the developer switch still override the startup choice in the browser.

### Street trees and the camphor near Alexey

In the default version, LOD 2 applies the camphor lighting to banyan, camphor, orchid,
orange and palm trees. LOD 1 uses broad highlights, transmitted sunlight and reflected
paving light on simple geometry. Distant cylinder groves keep their sky renderer.
Shrubs and grass keep their glow.

Run `pnpm dev:default` and open the [side-by-side view](http://localhost:5173/?optics=ink&camphor=study).
The detailed camphor is on the left and its original twin is on the right, 6 m away.
The left tree skips the ink pass’s foliage aura and highlight glow at every detail level. The right tree keeps both effects.
The [original camphor view](http://localhost:5173/?optics=ink&camphor=original) shows the same spot without the twin. Both links start at the same
spot and preserve your saved walk. In Auto or LOD 2, walk within 3 m to see full bark relief.
Bark relief fades to zero by 12 m, where the trunk returns to its original triangle count.
Surface normals fade to the model normals by 24 m. Leaf lighting continues across LOD 2.
Look under the canopy to compare the soft light reflected from the paving onto the lower leaves and trunk. The detailed tree estimates this light from the weather and paving colour.
Move sideways to see per-leaf shadow offsets on the left tree. If the camphor atlas changes,
update the ten seed points and run `node scripts/camphorOffsets.ts` to rebuild `public/textures/camphorOffsets.png`.
Orchid and orange share that atlas. Rebuild the banyan offsets with
`node scripts/leafScatter.ts banyan LeafSet022 --offsets-only`. Palms have modeled fronds.

Blender Cycles references of the game mesh under studio lighting

<img src="examples/camphor-cycles.png" alt="Camphor canopy and trunk" width="300"> <img src="examples/camphor-bark.png" alt="Close view of displaced bark" width="300">

```text
src/rendering/default/
├── TreeModels.tsx      LOD 2 species resources
├── TreeLighting.tsx    LOD 1 crown and trunk lighting
├── treeBatches.ts      Species grouping and instance selection
├── camphorStudy.ts     Specimen selection and comparison camera
├── barkMesh.ts         Lower trunk subdivision
├── camphorBark.ts      Height displacement and surface normals
├── camphorLeaves.ts    Transmission, specular light and leaf edges
├── camphorShadow.ts    Cached shadow atlas per species
├── treeReceiver.ts     Shadow filtering and paving bounce
├── leafOffset.ts       Per-leaf view offsets for shadow sampling
└── habitatGroves.ts    Distant trees in the sky pass
```

Both Ink versions use `src/rendering/ink/`. Shared gameplay stays in `src/scene/`,
`src/street/` and `src/physics/`. Keep common changes in a separate commit so they can
be cherry-picked onto the other branches without bringing along version-specific edits.

Run `pnpm dev` and open [the street](http://localhost:5173/). Look across the canal
from a footbridge for wind ripples and reflections. Look down to see gray tiles
through the water. Walk up to a flower bed to see
black Marble016, beveled edges and shaded foliage. Nearby stone picks up light from
visible surfaces. [WebGPU mode](http://localhost:5173/?optics=v2) uses the same
marble and wave settings with its full-scene lighting passes.

In [default ink mode](http://localhost:5173/?optics=ink), leave **Plant detail** on
**Auto** to see detailed trees up close and the faceted habitat groves farther away.
Look up inside the cylinder to see the sea use the canal's four wave maps at ocean scale.
Select **2** in developer mode to keep the detailed models at every distance.

People have a separate **LOD 2 interaction range of 0–8 m**. Walk toward a phone
reader with the crosshair on them to see the prompt. Step beyond 8 m to hide it.
Changing plant detail leaves this range and face visibility unchanged.

![overview](examples/overview.png)
![walk](examples/walk.png)
![](zipline-sign.png)
![](civic-post.png)
![](examples/jensen-thirty-days.jpg)
![](examples/guard-tiktok.png)
![wallet and inventory](examples/wallet-inventory.png)
![eight-slot hotbar, the GPU in hand bottom right](examples/held-hotbar.png)

| Looking up, clear                    | Cloudy                                 |
| ------------------------------------ | -------------------------------------- |
| ![clear sky](examples/sky-clear.png) | ![cloudy sky](examples/sky-cloudy.png) |

Run `pnpm dev` and look up over the rooftops in either ink mode. Four painted
祥云 (auspicious clouds) drift above the street with lavender shadows and peach-gold edges.

![Four painted cloud shapes](public/textures/sky/xiangyun.webp)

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

The look (ink): a glass city inside an O'Neill cylinder under the stars. Going once round the
inside, a third of the turn is the street, a third meadow (half on each flank) and a third sea,
overhead from the street; down the mall each way the meadow runs into a sea with
islands and ends in seamless glass with a white star at its hub, a cross of light through it,
and planets behind. Bright things bleed a soft glow and plants stand in a faint aura; the planter
lawns carry the grass pieces from the v2 look, sown thinly. Tower
walls, shop windows, awnings, footbridge parapets and the sampan canopy are transparent glass.

| Glass footbridge | Rusted machine plants | Dense lawn | Clumped far trees |
| --- | --- | --- | --- |
| ![glass footbridge](examples/glass-footbridge.png) | ![rust](examples/rusted-machinic-garden.png) | ![lawn](examples/dense-lawn.png) | ![far trees](examples/clumped-far-trees.png) |

| Down the mall: the hub star | Planters: grass, glow | Flat street: open space |
| --- | --- | --- |
| ![hub star](examples/habitat-end-window.png) | ![garden](examples/habitat-garden.png) | ![stars](examples/starry-street.png) |

Overhead from the street, the sea third: ![sea overhead](examples/habitat-meadow.png)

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

Weather: outer space with a printed sun by default (a warm glow at the horizon rising to deep
blue, twinkling stars, a nebula band, four cel-shaded planets; `rendering/ink/celestial.glsl.ts`). The ☀ Clear /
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
- The default ink and photoreal views lay the same pale slabs and dark
  flagstones in two batches (`scene/Pavement.tsx`). Each scan runs continuously
  across its stones and supplies its own grout lines.
- Textures: hand-inked, seamless SVG tiles in `public/textures` — `glass` (building walls), `grass` (planter lawns), `flowers`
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
  drawn anew for each theft. Each card goes into your pockets (1–8 pick the one in hand);
  resell it with the + on any shop window within 4 m (E) and the ¥ cash top left goes up by 9,800. His boat is loaded with what he sells (`Cargo.tsx`): a three-cabinet compute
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
  with blossoms/fruit (and flower texture on bougainvillea), 2 = full model. In default ink,
  `auto` uses the same models as level 2 within 60 m on the repeating street or 80 m on
  the flat map. Faceted habitat trees cover longer distances and stand in during downloads.
- Shops: every wall facing pedestrian paving gets ground-floor electronics
  storefronts in ~8 m bays (87 in all) with window, lit doorway, sign board and
  canopy. The bays cycle through 12 generic trades.
- Entrances: each named building gets a main door (two for 赛格广场 and 华强广场,
  12 in all) in a free bay facing the mall, with a dark name plate in gilt
  lettering (`赛格广场 · 入口`) under a deep portico.
- Greenery: 24 raised planters in two rows down the mall centreline,
  alternating bougainvillea beds (magenta mounds, flower carpet, pink-flowering
  Rhaphiolepis shrubs, one in five a scarlet Ixora; lawns of photographed turf with pack grass, small plants and dandelions in v2) with
  hedges of clipped Pyrrosia lingua mounds (scanned models, ~12k
  triangles each, `pyrrosia.glb`), and shade trees along both sides.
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
  The irresponsibility score and the takings carry over between visits (a reload is
  not an amnesty); swapping Jensen's GPU costs +20.
  Its text, the controls and things to do ordered by irresponsibility points,
  is `src/help.md`: edit it like any Markdown file.
- Two modes; Walk is the default (Overview through developer mode or `/#overview`):
  - Overview — mouse orbit from above, with building name labels.
  - Walk — eye level, starting on the lake's east bank facing Jensen's boat, beside
    Alexey and Yudhister (or wherever the last visit left off).
    W/S forward and back, A/D sidestep, Shift or a double-tapped W
    runs. Space jumps; double-tap Space to fly (Space rises, Shift or S free-falls under g,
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
  or a speck under about three pixels (`cull.ts`). Long, thin things (zipline
  cables and masts) are judged per copy by girth instead (`girth.ts`): drawn whole
  from 2 px across, as a one-pixel hairline from ½ px (cables only), else not at
  all, so far copies no longer break into dashes of ink. Plant detail on the torus:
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
  The world is an O'Neill cylinder by default (◎ in developer mode switches to the torus): the
  mall straight, the street rolled into a 200 m tube across it, so the city
  rises on both sides (`HABITATS` in `physics/bend.ts`). Its radius is 240 m, so the 500 m
  street is a third of the 1508 m way round; it is drawn once across and three cells long
  (`HORIZONS` in `physics/horizon.ts`: haze from 280 m, gone at 560 m). Everything else inside
  the cylinder is painted by the sky dome's shader, which traces each sight line to the tube's
  wall or end (`rendering/ink/endcap.glsl.ts`, distances in `physics/vista.ts`): meadow with copses
  (`hinterland.glsl.ts`) for a third of the turn, sea with islands for the last third and toward
  each end, and the glass ends 1150 m off, each with a star at its hub, which keep their distance as you walk. Walking off
  the street's side still wraps to its other side; the meadow cannot be walked on yet.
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

## V2 surfaces: water, glass, leaves

In v2 optics (`?optics=v2`, WebGPU) three surfaces get their own materials:

- **Canal water** (`rendering/photoreal/water.ts`): dark body, ior 1.333 (F0 ≈ 2 %), with Fresnel doing
  the work: near-black underfoot, sky toward the far bank. SSR adds banks, trees and towers.
  Both renderers adapt [GPU Gems 2, chapter 18](https://developer.nvidia.com/gpugems/gpugems2/part-ii-shading-lighting-and-shadows/chapter-18-using-vertex-texture-displacement).
  Four 128 × 128 maps pack height and slope into about 341 KiB including mipmaps.
  The two longest waves lift the canal and lake, tapering at banks and fading from 12 to 38 m.
  All four tilt reflections, fading from 15 to 120 m. The wide flood uses only the slopes.
  Edit `water.waves` in `src/rendering/rendering.json` and reload. Set `water.ripple` to 0 for calm water.
- **Shop windows** (`rendering/photoreal/glazing.ts`): float glass, ior 1.52, reflecting sky and street,
  with a faint fluorescent interior showing through face-on (weighted by 1 − Fresnel).
  Curtain-wall facades get the same full-strength sky reflection.
- **Leaves** (`rendering/photoreal/translucency.ts`): sun on the far side of a leaf card comes through,
  yellower than it went in, plus a forward-scattering glow looking toward the sun.

Water reflects the painted dome. Glass can read the environment map installed by the lighting pass. The specular is raised to `REFLECTANCE.sky` (6) times the map
while diffuse fill stays as the lighting pass set it (`rendering/photoreal/specular.ts`).
In dev, `__reflection` in the console holds every live uniform.

| Canal                                      | Shop glass                                 |
| ------------------------------------------ | ------------------------------------------ |
| ![water](examples/photoreal-water.jpg)     | ![glass](examples/photoreal-glass.jpg)     |
| **Backlit crown, transmission on**         | **Off**                                    |
| ![on](examples/photoreal-leaves-on.png)    | ![off](examples/photoreal-leaves-off.png)  |

## Rendering pipeline window

[Mermaid frame graph and console rendering comparison](RENDERING.md) covers Ink, flooded Ink and V2.

Open the street with `?optics=v2`, then /pipeline/ in another tab of the same browser (or the
**Pipeline window ↗** button by the shader-graph toggle). The page holds the V2 optics panel and
the shader graph of whatever you click in the street; while it is open the street hides its
own panels. Slider changes apply to the street live; Save and Revert work as before.

![pipeline page](examples/v2-pipeline-page.jpg)

## Stone tone (ink)

Run `pnpm dev`, open `/?optics=ink` and look down at the mall. Compare with
`/?optics=v2` for the photoreal view. The ink material uses the same tile
scale, normals and ambient occlusion with a softer grain and cel shading.
Parallax depth stays in v2. The flooded variant keeps its concrete paving.

![Ink paving material study under simulated lighting](examples/ink-paving-study.png)

## Run

```sh
pnpm install
pnpm dev          # open the printed localhost URL
                  # …/load: the loading screen alone, looping under a pretend load
```

Run `pnpm dev` and choose **Express dissatisfaction** near Alexey. The walker
gestures up and down three times during the recording. When Alexey faints,
Yudhister says “Oh dear.” Alexey sits up on his own.

To hear the explosion, approach Alexey at the lakeside bench and choose
“Blast with a railgun”. The clip starts as “FIRE!” ends. The beam flares
and Alexey lifts off 3 seconds later, at 0:08 in the original recording.
His flight takes the remaining 7 seconds. After 3.5 seconds he is 60.1 m
above the bench and 100 m away horizontally. The loop follows the player's
view with up to 15° of variation either way. He lands back on his seat.
Press **3** again during the flight for an immediate repeat.
Each repeat jumps to the hit in the audio and replaces the previous sound.
After “FIRE!”, other sounds drop to 0% for the full charge and flight. Each repeat
keeps them silent until Alexey lands, then they fade back over 0.3 seconds.

![Pixel art preview of the beam at impact](examples/pixel-beam.png)

At 0:08 in the recording, lift-off and the first glint coincide. The glare sweeps along
the path, growing from 5 m at the player to 50 m at Alexey’s point of impact.
The tall glare starts 150 ms later. A repeat replaces the previous trail.
A five-second wave spreads from the bench. Nearby cranes bank outward and rise
with their loads before settling back onto their routes.

Run `pnpm dev` and press **3** near the bench to see the white and violet
cross, rainbow rings and spray of soil. Two upright rings touch the street as they grow.
Two horizontal rings rise with the center of the glare. The glare, trail, rings, gravel and dust fade together over five seconds from impact. Once the beam clears, the walker backs
into LOD 1 over 0.85 seconds and looks up to frame the 50 m cross. The route
aims for 30 m from the bench and can stop closer to avoid obstacles or water.
WASD, the arrow keys or Space interrupt the move.

In [cosmos.ts](src/chroma/cosmos.ts), set `BLAST_RADII.inner` and `BLAST_RADII.outer`
in metres. Each pair uses 15 m and 41 m. To recolor all four rings, list one or more
palette colors or `#rrggbb` strings in `BLAST_RAINBOW` from the inner edge outward. With `pnpm dev` running, save `cosmos.ts` to update the lower-left stripes and ring colors together. Press **3** near the bench to see them on the rings.

![Concept illustration of the violet blast](examples/violet-blast.png)

![Star rail animation on a plain background](examples/star-rail.gif)

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test` (physics on the real street), `pnpm build`, `pnpm format`.

Ink-v2, the flooded street: open `/?optics=ink-v2`, or press ≋ in developer mode. Water fills the
slab between the buildings (wade it, 0.6 m deep); every lane the crowd walks and the mopeds ride is
a bamboo walkway on stilts, in stretches from 0.15 to 1.4 m high joined by bamboo stairs, with steps
down into the water at lane ends. A sampan of seven vendors (drones, scopes, lithosteppers) is
moored on the old canal. With the torus on, the copies along the mall take turns: boardwalks,
paved Huaqiangbei, boardwalks; walking past a seam ahead or behind steps you into the other street.

V2 optics (WebGPU): open `/?optics=v2`, or press ◐ in developer mode (the choice lasts
for the tab; a new visit opens in ink, the default, which shows no shader graph or pipeline window). Assets: `pnpm pbr` (scanned surfaces; `pnpm pbr foliage` fetches one set) and `pnpm hdri` (the
sky light), both CC0, already in `public/`. Dev-only URL flags: `stage=color|lit|ao|gi|reflected|graded`
shows one pass of the chain, `nopost` skips post-processing; `__optics` in the console holds the passes.
With v2 on, developer mode's **Optics panel** button (hidden by default; the sound panels are too) shows a **V2 optics** panel (top right) that adjusts sun angle and strength, water (ripples, sky reflectance), sky
fill, haze, shadow bias, occlusion, bounce, reflections and the grade live. Edits persist in this
browser as a draft until **Save to rendering.json** writes them to `src/rendering/rendering.json`
(committed; dev server only). **Revert** returns to the file. The field meanings are the `"//"` notes beside each value in rendering.json. Every colour is in `src/chroma/palette.json`.

Edit the world's placed things in Blender: everything that stands still and is not
OpenStreetMap data (beds, dirt strips, plants, canal and lake, bridges, seats, boat
stations, shop bays, zipline masts, solar rows, shacks, guards' posts, chairs, the PSA post,
the flautist). The game reads them from `src/street/world.json`:

```sh
pnpm world:blend     # → blender/world.blend (not committed); OSM buildings and paving as reference
                     #   move, turn, scale, duplicate (Shift+D) or delete objects, then save
pnpm world:read      # blender/world.blend → src/street/world.json; unmoved things stay byte-identical
pnpm world:blend world2   # either takes a file name: a second working copy, blender/world2.blend
pnpm world:snapshot  # start over: rerun every placer into world.json (discards Blender edits)
```

A picture of the whole scene, grass and all, for looking at or rendering in Blender (one way:
nothing is read back). With `pnpm dev` open at `?optics=v2`, set plant detail to 2 in developer
mode, then in the browser console:

```sh
__exportScene()          # → blender/scene.glb: every mesh baked to world space
pnpm scene:blend scene   # → blender/scene.blend (name optional); run again, it keeps what you added in Blender
# the Phoenix palms placed in scene2.blend (blender/palms.py) → the page's palm, decimated to 8 k triangles; then pnpm models:slim
/Applications/Blender.app/Contents/MacOS/Blender -b blender/scene2.blend --python blender/palmGlb.py -- public/models/palm.glb
```

### O’Neill cylinder

Run `pnpm dev` and open the [Three.js preview](http://localhost:5173/habitat.html).
Choose **Canal** or **Axis** to return to the Blender cameras. This static, vertex-coloured
model has the bend baked in. The playable street keeps its dynamic curvature and water.

| Canal | Axis |
| --- | --- |
| ![Under the hub](examples/oneill-cylinder.png) | ![Along the cylinder](examples/oneill-axis.png) |

With the flat Blender scene below in place, `pnpm habitat draft` renders previews in
`/private/tmp`. Run `pnpm habitat` to rebuild `blender/oneill.blend` and both Cycles images.
After editing the curved scene, `pnpm habitat export` regenerates `public/models/habitat.glb`.

### Canal garden in Blender

The current paved street is in `blender/canal-garden.blend` with two cameras and packed textures.
The static export uses flat street coordinates, full plant detail, Cycles water and the Marble016 scan.
The game’s ink outlines, moving sky and curved-world projection are screen effects and stay in the game.

| Canal perspective | Lake overview |
| --- | --- |
| ![Canal garden](examples/canal-cycles.png) | ![Lake overview](examples/canal-cycles-overview.png) |

To render both views again from the local snapshot, run the command below from the project root.
For a fresh export, use `?optics=ink` at plant detail 2, run `await __exportScene()` in the dev console
and substitute `blender/scene.glb` for the input. Choose a new output blend name each time.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 \
  --python scripts/renderCanal.py -- blender/street-current.glb blender/canal-next.blend examples/canal-next.png
```

![The exported scene in Blender](examples/scene-blend.png)

A plant's height is its scale; its species is the model collection it instances. A zipline
is a two-point curve, high end first. Blender is at `BLENDER` or `/Applications/Blender.app`.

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
op run --env-file .env.op -- pnpm octovoice       # the octobots' chirps, voice ocZQ262SsZb9RIxcQBOj → public/sounds/octobot/
op run --env-file .env.op -- pnpm voice "<text>" <name> [voiceId]   # one clip → public/sounds/<name>.mp3
```

Gaussian splat of the walking-street video (`photogrammetry/`, uv; COLMAP on CPU). Stages:
`sampling` → `registration` → `training` → `exporting`. The full-video run is one resumable
script; rerun it after a reboot or crash and it continues where it stopped:

```sh
photogrammetry/work/hd-full.sh   # → work/hd-full/export/splat.ply; progress in work/hd-full/progress.log
cd photogrammetry && uv run python -I acoustic_emission.py   # needs a mic; 3 spectrograms + telemetry → work/acoustics/
```

Publish: the app is served at https://adiabatic.garden/walk/ from the garden repo (`../garden`).

```sh
pnpm deploy:garden --dry-run   # build, replace ../garden/walk with dist/, stage it; no commit
pnpm deploy:garden             # the same, then commit walk/ alone and push the garden's main
pnpm deploy:garden --slot=walkv2  # the same into ../garden/walkv2, served at /walkv2/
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
│       └── auditions/           alternative voice takes, not loaded by the game (the complaint in voice gFcKfxqtoqX7YTZPWDm6)
├── examples/                representative renders (overview, walk, sky, depth)
│   └── audio/               15 s mp3s from the walk: people scrolling, pressing F, a guard on TikTok
├── tests/
│   ├── recital.test.ts      when the flautist plays and rests, how far he is heard, where he sits
│   ├── physics.test.ts      walks the real relief: walls, planters, canal, bridges
│   ├── syncope.test.ts      faint, “Oh dear”, recovery within 10 s; only the complaint; answers once up
│   ├── gesticulation.test.ts three vertical gestures during the complaint, still between, up through the line, down after
│   ├── affordances.test.ts  the movement graph has no dead ends; Alexey's gestures on 1–3
│   ├── guzeyAudience.test.ts nearby gestures, cooldowns and book visibility
│   ├── dialogue.test.ts     the lakeside talk: sometimes on, turns alternate
│   ├── bump.test.ts         a bumped pedestrian looks at you for 2 s, once per bump
│   ├── boresight.test.ts    the crosshair on a figure: straight on, past the shoulder, over the head
│   ├── teardown.test.ts     phone theft, screw sets, parts sold at once
│   ├── burn.test.ts         the stake, ¥45 a day, game over and restart, the objective stages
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
│   ├── worldRoundTrip.test.ts  world.json through Blender objects and back: unchanged, moved, duplicated, deleted
│   └── torus.test.ts        wrapping, nearest-image distance, neighbouring copies
├── scripts/
│   ├── fetch.ts             download raw OSM for the site bounding box
│   ├── build.ts             OSM ways → buildings / surfaces / paths
│   ├── clip.ts              polygon and polyline clipping to the site
│   ├── textures.ts          writes the texture tiles
│   ├── slim.ts              shrinks the plant models for LOD 2 (pnpm models:slim)
│   ├── pyrrosia.ts          builds the hedge mound pyrrosia.glb from the CGTrader OBJ (pnpm models:pyrrosia <obj> <maps>)
│   ├── rhaphiolepis.ts      builds the flowering shrub rhaphiolepis.glb from the CGTrader FBX via Blender (pnpm models:rhaphiolepis <fbx> <maps>)
│   ├── meadow.ts            builds meadow.glb from the grass-field particle pack via Blender (pnpm models:meadow <blend>)
│   ├── worldSnapshot.ts     runs every placer once → src/street/world.json (pnpm world:snapshot)
│   ├── worldBlend.ts        world.json ⇄ blender/world.blend (pnpm world:blend, pnpm world:read)
│   ├── sceneGlb.ts          dev server: receives the page's exported scene → blender/scene.glb
│   ├── renderCanal.py       import the static street, pack textures and render two Cycles views
│   ├── canalCamera.py       daylight and the street and lake cameras
│   ├── canalFinish.py       rebuild water waves and marble roughness
│   ├── habitat.ts           send game curvature and test coordinates to Blender
│   ├── habitat*.py          bend the street, add landscape and windows, render and export
│   ├── habitatPack.ts       compress the preview GLB with Meshopt
│   ├── canalSky.py          camera sky gradient from the game palette
│   ├── sceneBlend.ts        blender/scene.glb → blender/<name>.blend (pnpm scene:blend), with sceneBlend.py
│   ├── worldBlend.py        Blender's side: makes the objects, dumps them back
│   ├── worldObjects.ts      each placed thing as a Blender object: box, arrow, curve or plant model
│   ├── worldRecords.ts      objects back into records; unmoved ones kept exactly
│   ├── ixora.ts             builds ixora.glb (scarlet), ixora-yellow.glb and ixora-purple.glb from its CGTrader OBJ (pnpm models:ixora <obj> [red|yellow|purple])
│   ├── foliageCards.ts      shared by the shrub builders: streams the OBJ, groups parts, lays out and writes the card mesh
│   ├── leafCard.ts          fits one flat card to a curved leaf, or a square to a flat floret
│   ├── blossomAtlas.ts      shrub atlases: outlined leaf tiles, n-petal blossom tiles, their layout
│   ├── deploy.ts            publishes to adiabatic.garden/walk via ../garden (pnpm deploy:garden)
│   ├── ledger.ts            dev-server route that saves the optics panel to rendering.json
│   └── texture/             draw.ts (seamless ink helpers), tiles.ts (the four tiles)
└── src/
    ├── App.tsx              entry, HUD overlay, mode switch
    ├── Echogram.tsx         sound map, heading up: you as a pin, every echo path as dashed white lines, opacity = loudness
    ├── Oscilloscope.tsx     the store song's waveform, as released (faint) and as heard (solid)
    ├── Help.tsx             renders help.md for the current view, filling in {climb}, {bump}, {remark}, {minute}
    ├── Inventory.tsx        no bar on screen; 1–8 or the wheel pick the slot in hand; a sale's takings
    ├── IrresponsibilityScore.tsx the score (top-left block, under the cash) and the notice of what was just charged
    ├── JensenLoader.tsx     its SVG cartoon of Jensen running with a GPU
    ├── Loader.tsx           first-load cover: green progress bar fed by three's loading manager
    ├── MusicSource.tsx      the "♪ title · artist" caption while a store speaker in reach plays
    ├── Meadow.tsx           grass, small plants and dandelions over soil in the planters (v2): sparse everywhere, dense near the walker and thinning out by 12 m
    ├── Soundboard.tsx       the sound panels, bottom left (walk; hidden by the developer-mode Audioscape button, and by default in photoreal): Echogram beside Spectrogram over Oscilloscope
    ├── Spectrogram.tsx      the heard song scrolling, with the released vs heard spectrum drawn over it
    ├── Readout.tsx          debug readout: position (map, cell, nearest seam), sound model, frame time and draw cost (Walk mode)
    ├── Rehearsal.tsx        the /load page: the Loader alone, a pretend load, reloading to loop
    ├── Reticle.tsx          the + crosshair: draws what affordances.ts offers, takes E or 1–4
    ├── RainbowPreview.tsx   lower-left stripes from the live rainbow palette
    ├── LiveCaption.tsx      the walker's words to Alexey, a sentence at a time filling the screen, in step with the take
    ├── liveCaption.css      Courier New, green, no background
    ├── affordances.ts       every player action in one place: the movement graph (walk, run, fly, glide, climb, zipline, lotus, game over) and the crosshair choices
    ├── gameController.ts the page's one game: changes phase, turns store changes into announcements, restart, the living-costs system
    ├── gameState.ts its pure state machine: phases and their legal arrows, typed announcements, the notice, and the System interface with its runner
    ├── listen.ts      a component's ear for one kind of announcement: the latest, a count, optional expiry
    ├── useRaster.ts         a sharp canvas repainted every frame; the sound panels draw with it
    ├── speeches.ts          every word spoken on the street, through one door: JENSEN, LAKESIDE, ALEXEY, CROWD, EXECUTIVES, GUARDS, OCTOBOTS
    ├── speeches/            the words themselves, by who says them (no timing, scoring or state)
    │   ├── protagonists.ts      Jensen's quotes, the lakeside conversations, Alexey's answers to the walker
    │   ├── crowd.ts             the stop-scrolling remark and replies, phone reactions, apologies, outcries
    │   ├── rooftop.ts           executives' small talk and calls, guards' calls
    │   └── octobots.ts          chirps, splashes, quotes, greetings, banter
    ├── useSalience.ts       one prompt at a time: each prompt claims attention, the highest rank is drawn
    ├── usePersisted.ts      an on/off switch remembered in localStorage, with a default until first flipped
    ├── help.css             its layout, scores in a column, and the Ubuntu font for the panel
    ├── help.md              the help panel's text (H): controls and things to do, scored. Edit freely
    ├── index.css
    ├── inventory.css        the takings notice
    ├── load.tsx             the /load page: the Loader alone, a pretend load, reloading to loop
    ├── pipeline.tsx         the /pipeline/ page: the optics panel and shader graph, apart from the street
    ├── PipelinePage.tsx     that page: panel down the left, graph of what is clicked in the street
    ├── pipeline.css
    ├── loader.css           cream page, outlined bar, run cycle keyframes
    ├── main.tsx             entry, HUD overlay, mode switch
    ├── habitatPreview.ts    orbit the exported cylinder from either Blender camera
    ├── musicSource.css      the caption, stacked above the OpenStreetMap line
    ├── soundboard.css       the sound panels: white on indigo, no frames or text
    ├── reticle.css          the crosshair (yellow on someone) and its prompt
    ├── totalCash.css        the cash line's sale pulse
    ├── totalCash.tsx        cash in yuan, top-left block, pulsing on each resale
    ├── chroma/              every colour that sets the world's look
    │   ├── palette.ts           the shared palettes as raw hex (PALETTE, SPRING, SUNSET, PIGMENT …), LUT and PAINTED; imports nothing
    │   ├── environs.ts          sky, buildings, plants, groundcover, water, glazing, pavement, grass
    │   ├── cosmos.ts            the sky dome's paints: space and planets, hinterland, the cylinder's glass end
    │   ├── useBlastPalette.ts   live colors and radii for the preview and rings
    │   ├── populace.ts          the crowd: complexions, hair, clothes, faces, headwear, guards
    │   ├── protagonists.ts      the named figures (Jensen, the flautist, Guzey, Yudhister …) and what they carry
    │   ├── conveyances.ts       e-scooters, boats, mopeds, the sampan
    │   ├── artifacts.ts         props, salvage, shop stock and fittings
    │   ├── signage.ts           signs, placards, loudspeakers, screens
    │   ├── gamut.ts             CHROMA: every group above gathered into one object and hex-checked; SKY, BUILDINGS, PLANTS, GROUNDCOVER
    │   └── lut.ts               the palette LUT's OKLab maths: pulls the frame toward PAINTED
    ├── acoustics/           sound domain (no three.js)
    │   ├── airtime.ts           when the civic announcement is on air; its level and pan for the walker
    │   ├── ambience.ts
    │   ├── approach.ts
    │   ├── bank.ts              recorded takes, replayed at random with a nudge of speed
    │   ├── broadcast.ts         plays the announcement at the right offset, placed by level and pan
    │   ├── catalogue.ts         the eight local tracks (public/sounds/music) the store speakers loop, like a radio
    │   ├── chorus.ts            where cicadas (tree crowns) and crickets (beds, pots) sing; their level and pan for the walker
    │   ├── cues.ts              one-shot cues: the walker’s feet, scooter horns and shouts
    │   ├── dizi.ts              plays the recording at the right offset, placed by level and pan
    │   ├── farfield.ts          distant horns as a Poisson process: vehicle, presses, distance, level
    │   ├── footfall.ts          per frame: what is underfoot → gait → cue and readout
    │   ├── footstep.ts          synthesised step: planks, and a fallback if a recording fails
    │   ├── horn.ts              a scooter’s horn: presses cut from three recorded car-horn tones
    │   ├── hubbub.ts            how loud the distant crowd is: by height above the street, indoors
    │   ├── hum.ts
    │   ├── insects.ts           the cicada and cricket loops, set by the chorus every frame
    │   ├── klaxon.ts            the five rhythms a rider leans on the horn in
    │   ├── lofi.ts              street-PA chain: narrow band, grit, wow and flutter, limiter, crackle
    │   ├── loudspeaker.ts       the store speaker's transport: cue the song at the store's place, start, linger, re-cue
    │   ├── mixer.ts             Web Audio: which sound each cue plays; mute
    │   ├── beamDucking.ts       street volume fades around each beam
    │   ├── motor.ts
    │   ├── murmur.ts            the distant crowd: a looped Chinese pedestrian street, low and dulled
    │   ├── noise.ts             shared noise buffer, jitter and envelope for one-shots
    │   ├── onair.ts             what the store speaker is doing: song, transport, position, level
    │   ├── pop.ts               renders the songbook into 5 s buffers, offline, once
    │   ├── firecrackers.ts      the firecrackers synthesised: fuse fizz, a crack per pop, the big bang
    │   ├── propagation.ts       speaker → ear: clean near, lo-fi far, direct + facade echoes + canyon tail, soft ceiling
    │   ├── ray.ts               one sound path: delay (Doppler), air low-pass, level, HRTF panner
    │   ├── recital.ts           the flautist’s recording, its rounds and rests, how far he carries
    │   ├── reflections.ts       first-order facade echoes by the image-source method; speed of sound, air absorption
    │   ├── scope.ts             analysers on the store song before and after the street, for the sound panels
    │   ├── room.ts
    │   ├── shout.ts             a rider’s shout through the browser’s speech synthesiser, when it has no take
    │   ├── songbook.ts          the eight synthesised songs: chart-pop, disco, 广场舞, Mandopop, 抖音 electro
    │   ├── speaker.ts           a phone loudspeaker: band-limited, limited hard, fades with distance
    │   ├── takes.ts
    │   ├── telemetry.ts         what the sound model believes now, for the readout
    │   ├── traffic.ts           distant car, truck and moped horns across the block, on their own timer
    │   └── voices.ts            recorded speech: the lakeside lines from where the speaker sits; riders’ shouts
    ├── physics/             walker physics domain (no three.js)
    │   ├── aerofoil.ts          glider point mass: lift equation, drag polar, stall, banked turns
    │   ├── bend.ts              where a point of the flat street is drawn on the curved torus
    │   ├── footing.ts           what the crowd and mopeds stand on: the paved street, or kept to the walkways and lifted to them
    │   ├── boresight.ts         whether the crosshair is on a figure: sight line against an upright cylinder
    │   ├── peopleLod.ts         interaction distance to a person on the nearest street copy
    │   ├── clearance.ts         crowd routes steered round obstacles (1-D LP per point)
    │   ├── climb.ts             climbing trunks: up on W, down on S, clinging between
    │   ├── collision.ts         grid index; floor, material, overlap, sliding, wet feet, grip
    │   ├── commute.ts           executives: ride a line, rest, start down the next
    │   ├── contact.ts           collision courses, touch; keeps the walker out of people
    │   ├── courier.ts           delivery drones: shop/sampan trips ≤ 500 m, 20 m up, staircase routes
    │   ├── deck.ts              the sampans as floors: where each is now, its hull, deck and canopy roof, the canopy as a wall
    │   ├── enclosure.ts         shacks and solar rows as solids; which shack the walker is in
    │   ├── flight.ts            a glide in the world: collisions, landing, folding, readout instruments
    │   ├── gait.ts              step and splash cues: per stride while moving, plunge on entry
    │   ├── homing.ts            the beacon, and the flight to it: arc, landing at the point aimed at, gaze steered
    │   ├── cruise.ts            boats on a channel network: along, into side channels, about at dead ends, bow eased round
    │   ├── sightline.ts         what the crosshair rests on across the O'Neill cylinder, and which way that surface faces
    │   ├── firecrackerImpulse.ts the firecrackers' pop times and Alexey's ejection: arc, backflips, landing, sitting up
    │   ├── craneShockwave.ts     travelling gust that deflects nearby cranes
    │   ├── railgunImpulse.ts     Alexey’s seven-second flight and return to the bench
    │   ├── horizon.ts           how far the torus street is drawn, and where it starts to fade
    │   ├── vista.ts             how far the painted meadow and sea reach, and where the cylinder's end window stands
    │   ├── index.ts             the one door: what the scene and the page use of physics, re-exported
    │   ├── itinerary.ts
    │   ├── jolt.ts              the decaying wobble of the view after a hit
    │   ├── jostle.ts
    │   ├── motion.ts            gravity, jump, flight on a variable floor, double tap
    │   ├── pacing.ts            where a pedestrian is on their route at time t
    │   ├── relief.ts            street → solid prisms, sunken pits, paving skins; materials
    │   ├── swerve.ts            the scooter fleet: weave, warn the walker, stop on a hit
    │   ├── excludedVolume.ts    round bodies pushed apart where they overlap (octobots, people, walker)
    │   ├── evasion.ts           stepping off an oncoming moped's path in time
    │   ├── locomotion.ts        an octobot's step: feeling ahead and turning off before a wall
    │   ├── taxis.ts             octobots: latch onto a person or octobot within 18 m for 30 s–2 min
    │   ├── throng.ts            people giving way to people (in progress)
    │   ├── torus.ts             periodic cell along the mall: wrap, nearest image, copies, walls; the cell in force
    │   ├── trolley.ts           riding a zipline: gravity, rolling resistance, drag, brake, arrester
    │   ├── tumble.ts            falling off a tree, as against climbing down it
    │   ├── warning.ts
    │   ├── waypoint.ts
    │   └── wind.ts
    ├── rendering/           shared controls, materials and version-specific rendering
    │   ├── versions.ts          branch defaults, Vite modes and URL aliases
    │   ├── default/
    │   │   ├── HabitatTrees.tsx     street plantings grouped by crown silhouette
    │   │   ├── habitatGroves.ts     distant trees rooted in the sky's meadow coordinates
    │   │   └── habitatTree.ts       vertex-painted trunk and crown from the Blender grove profile
    │   ├── ink/
    │   │   ├── InkPass.tsx          paint + normals + ink composite, owns rendering; fade into the sky
    │   │   ├── Weather.tsx          sky dome on the camera, sun and sky light
    │   │   ├── canal.ts             WebGL water displacement and normals
    │   │   ├── canalReflection.glsl.ts  ink water reflections and sky fallback
    │   │   ├── celestial.glsl.ts    space: dusk gradient, twinkling stars, nebula band, cel-shaded planets
    │   │   ├── endcap.glsl.ts       O'Neill interior past the city: the wall's meadow and sea, glass ends with the hub star's cross flare
    │   │   ├── hubFlare.ts          light falloff shared by the window and the star rail
    │   │   ├── hinterland.glsl.ts   painted land beyond the city: a recursive patchwork of fields and sea tiles (the level of detail), beach, islands
    │   │   ├── ink.glsl.ts          outline shader (depth curvature, normal bends), glow from bright paint and foliage
    │   │   ├── ocean.glsl.ts        the painted sea: slate water shaded by a chop that resolves on approach, a great wave, mist
    │   │   ├── optics.ts
    │   │   ├── pigmentUniforms.ts   a palette group as shader uniforms and their declarations
    │   │   ├── planterLight.glsl.ts indirect light on nearby stone
    │   │   ├── vitreous.ts          the ink look's glass: transparent toon paint, clearer face-on, inked mullions kept
    │   │   └── weather-2.ts         sky dome shader: space, sun disc, toon clouds; land below the horizon; the cylinder's interior
    │   ├── ink-v2/
    │   │   ├── AquaticFlora.tsx     ink-v2: Victoria pads, lotus, reeds (hydrophyteForms/Instances, padVenation)
    │   │   ├── Boardwalks.tsx       ink-v2: the bamboo decks and steps as one mesh, stilts as one batch
    │   │   ├── FleetBatch.tsx       an instanced batch whose copies ride moving boats, rewritten every frame
    │   │   ├── FloatingGardens.tsx  ink-v2: round rafts of soil planted with shrubs
    │   │   ├── Flood.tsx            ink-v2: water over the slab, the walkways, trees, gardens, lotus, water plants
    │   │   ├── GiantLotus.tsx       ink-v2: lotus big enough to sit in
    │   │   ├── RoamingSampans.tsx   flooded street: the vendors' sampans under way on the waterways, turning into side channels
    │   │   ├── StallSampans.tsx     flooded street: every shop a sampan, half moored at its wall, half sailing the main waterway in two lanes
    │   │   ├── VendorSampan.tsx     the vendors' 11 m sampan: canopy, oar, stalls, crew (VendorWares, vendorFigures, quadcopter, benchOscilloscope, lithostepper)
    │   │   ├── VendorWares.tsx
    │   │   ├── benchOscilloscope.tsx
    │   │   ├── boardwalkLayout.ts   flooded walkways, collision surfaces and floating gardens
    │   │   ├── culms.ts             the split-bamboo deck texture
    │   │   ├── flotillaCanvases.ts
    │   │   ├── hawkerAnatomy.ts     the hawkers' bodies: shapes, the two arm poses, haircuts, parts() for batching
    │   │   ├── hydrophyteForms.ts
    │   │   ├── hydrophyteInstances.ts
    │   │   ├── lithostepper.tsx
    │   │   ├── padVenation.ts
    │   │   ├── stallRigging.ts      a stall sampan's hull, canopy, sign and keeper as parts in the boat's own frame
    │   │   └── vendorFigures.tsx
    │   ├── photoreal/
    │   │   ├── Daylight.tsx         sky dome, one sun with cascaded shadows, HDRI fill, haze
    │   │   ├── Pipeline.tsx         takes over drawing with the render pipeline
    │   │   ├── Probe.tsx            click a surface while the shader graph is open: picks its material
    │   │   ├── arcade.ts            what curtain-wall glass reflects: the arcade HDRI (public/hdri/arcade.exr)
    │   │   ├── bark.ts
    │   │   ├── cadence.ts           one shadow cascade redrawn per frame, near one every other
    │   │   ├── chain.ts             MRT G-buffer → GTAO + SSGI → SSR → grade → TRAA → AgX
    │   │   ├── firmament.ts         the visible sky: dark turquoise → turquoise → flamingo, shown past grade and palette
    │   │   ├── foliage.ts           plant models kept physically based; leaf cards take the grass surface (sward.ts)
    │   │   ├── glazing.ts           shop-window glass
    │   │   ├── grade.ts             one colour grade for street and characters alike
    │   │   ├── hdri.ts              loads the HDRI, clips its sun, measures sun/sky balance
    │   │   ├── occlusion.ts         GTAO contact occlusion under feet, kerbs, corners
    │   │   ├── optics.tsx
    │   │   ├── renderer.ts          WebGPURenderer factory for <Canvas gl>
    │   │   ├── skin.ts              v2 skin: light scatters under it; a phone screen as a light on its reader's face
    │   │   ├── specular.ts          mirrors see the sky at full strength
    │   │   ├── sunlight.ts          the one sun, shared by Daylight and the contact shadows
    │   │   ├── sward.ts             grass's scanned surface (Grass004) on leaves, topiary and hedges: relief, gloss, mottling
    │   │   ├── translucency.ts      light through leaves
    │   │   └── water.ts             WebGPU canal water
    │   ├── Paint.tsx            cel-shaded material, one per distinct paint, shared
    │   ├── Rheostat.tsx         developer panel (lil-gui) over tuning.ts
    │   ├── frameCost.ts         what the last frame cost to draw, for the readout
    │   ├── pixelRatioGovernor.ts its pure logic: shed pixels over budget, try more when steady (tested)
    │   ├── pixelRatioSystem.ts  the governor as a frame system, and the page's one governor state
    │   ├── probe.ts             what the shader graph is looking at, shared between canvas and page
    │   ├── regime.ts            which optics: ink (WebGL) or v2 (WebGPU), fixed at load
    │   ├── relief.ts            v2 paving with depth: parallax occlusion over a scan's height map
    │   ├── rendering.json       every rendering value, with "//" notes; the panel's Save writes it
    │   ├── southPark.ts         the same paint as a plain material, tone ramp
    │   ├── scanTone.ts          ink look: a scan kept only as tone over the flat paint (paving stones)
    │   ├── ShaderGraph.tsx      v2: the clicked material as a node graph (React Flow); G toggles
    │   ├── ShaderGraphView.tsx  the graph drawn with React Flow, shared by the street and the pipeline page
    │   ├── opticsLink.ts        BroadcastChannel between the street and /pipeline/: panel values one way, graphs the other
    │   ├── shaderGraph.css
    │   ├── shaderGraph.ts       walks a material's TSL nodes into vertices and wires, laid out left to right
    │   ├── shaderGraphLabels.ts what to write on each kind of node
    │   ├── surfaces.ts          scanned PBR coats behind <Paint surface>
    │   ├── thinning.ts          instanced clumps shrink away one by one with camera distance (dense grass's falloff)
    │   ├── tuning.ts            TUNING: rendering.json typed by inference, plus panel drafts
    │   └── waveMaps.ts          shared wave height and slope textures
    ├── scene/               rendering domain
    │   ├── Astride.tsx
    │   ├── AudioFilers.tsx      store speaker cabinets, cones swelling and cabinets hopping to the beat
    │   ├── Batch.tsx            one geometry drawn many times in one call (static instancing)
    │   ├── Boats.tsx            his boat's load: server racks, graphics cards, circuit boards
    │   ├── lotusPerch.ts        ink-v2: E sits in a lotus within reach; the system holds the seat
    │   ├── OnlyIn.tsx           what one street only has: shown in copies of it, hidden in the other
    │   ├── Buildings.tsx        merged wall / band / roof geometry with name labels
    │   ├── Chairs.tsx           moulded plastic chairs, upright or knocked over, one draw call
    │   ├── Coils.tsx            afro and dreadlocks, balls and rods welded into one geometry
    │   ├── Couriers.tsx         delivery quadcopters with parcels over ink Huaqiangbei
    │   ├── Crowd.tsx            moves each pedestrian out and back along its route
    │   ├── MachinicFlora.tsx    machine plants in the planters: solar ferns, bulbs, gears, pipe arches
    │   ├── Octobots.tsx         amphibious octopus robots following people, crawling or swimming
    │   ├── octobotAnatomy.tsx   one octobot body from src/octobot.py, in centimetres
    │   ├── Cutout.tsx           one cartoon pedestrian, coloured by its look
    │   ├── DoomscrollingIlluminance.tsx a phone screen cutting hue every 1.5–2.4 s, and its light on the face
    │   ├── Executives.tsx       white-collar figures hanging from trolleys on the ziplines
    │   ├── Expression.tsx       brows, upper lids and mouth for a mood
    │   ├── Eyes.tsx             eyes, pupils that can track the camera, glasses
    │   ├── Flautist.tsx          the flautist's pitch: the old man with his dizi raised, both arms, goatee, sway
    │   ├── FlautistAlms.tsx      his sign, payment-code card and enamel mug, with their canvas art
    │   ├── FlautistArticulations.tsx a speaker's mouth: opens on vowels, shuts between words (shared: Jensen, crowd faces)
    │   ├── FlautistNotes.tsx    ♪ ♫ ♩ drifting up from a flute’s end
    │   ├── Gaze.tsx             head pivot: glances, tracks you (Yudhister, Guzey), looks round when bumped
    │   ├── Glasses.tsx          a round or square rim for one eye
    │   ├── Glider.tsx
    │   ├── Greenery.tsx         planters and instanced foliage and trunks
    │   ├── MarbleRims.tsx       beveled stone with contact occlusion
    │   ├── leafExposure.ts      foliage shading from root to tip
    │   ├── GreenerySpecies.tsx  each species as instanced batches, at detail 0, 1 or 2
    │   ├── Umbra.tsx            v2: soft contact-shadow disc at every tree's foot
    │   ├── Ground.tsx           slab, paving, road and footway ribbons
    │   ├── Guards.tsx           the guards: one cutout each, cigarette and smoke, phone, speech and ♪ bubbles
    │   ├── gesticulation.ts     arm timing for the complaint and shorter lines
    │   ├── NarratorArms.tsx     the walker's own forearms and hands, up while they speak to Alexey
    │   ├── pulseSprite.ts       pixel art for the charge, beam and sparks
    │   ├── usePulseOverlay.ts   tracks Alexey’s torso on the walker’s screen
    │   ├── blastRetreat.ts      collision-aware pullback and camera framing
    │   ├── VioletBlast.tsx      ground flare and 50 m cross
    │   ├── blastLight.ts        white and violet light falloff
    │   ├── PrismaticRings.tsx   upright and horizontal rainbow rings
    │   ├── SoilBurst.tsx        airborne soil and dust
    │   ├── StarRail.tsx         draws the trail at impact in one instanced mesh
    │   ├── starGlare.ts         the window's halo and thin crossing rays on a shared mesh
    │   ├── starPath.ts          perspective spacing and timing along the trail
    │   ├── Guzey.tsx            the cutout figure with sweater, scarf, coffee and book
    │   ├── Firecrackers.tsx     the string of firecrackers thrown at Alexey: pops, flashes, red shreds
    │   ├── GuzeyBook.tsx        the book in his hand: Gaidar's Гибель империи, gone when stolen, Долгое время pulled out 40 s later
    │   ├── Hair.tsx             a model hairstyle in a given colour
    │   ├── Headwear.tsx          the one headwear entry: hijab, turban, keffiyeh, yarmulke and cap; re-exports the drapes
    │   ├── HeadwearDrapes.tsx    what hangs from the head: the hijab's shawl, and long hair that twists after the head
    │   ├── Jensen.tsx           paper-cutout cartoon figure for the lake boat
    │   ├── JensenDecoyCPU.tsx   the AMD FX-9590 left in Jensen's hand after a theft, until a new card grows
    │   ├── JensenJacket.tsx     his leather jacket: polished reflective black, biker fittings
    │   ├── JensenNod.tsx        head pivot: two nods when the viewer approaches
    │   ├── Lod.tsx              detail drawn only close to the camera
    │   ├── Moped.tsx
    │   ├── OverviewControls.tsx bird's-eye camera with mouse orbit
    │   ├── Pavement.tsx         paving batches for slabs and flagstones
    │   ├── Phone.tsx            a walker's right arm on their phone: reading it, or a call at the ear
    │   ├── Playing.tsx          debug: a ring spinning at the foot of the store speaker in reach, green while its song is sounding
    │   ├── PsaLoudspeaker.tsx   the civic post: red board, legs, pole and two horn loudspeakers
    │   ├── Sampan.tsx           a bobbing, wandering covered boat, moved by physics/deck.ts
    │   ├── Skiff.tsx            the boats as a model (public/models/boat.obj); the built sampan while it loads
    │   ├── Scene.tsx            canvas, mode switch
    │   ├── Scooters.tsx         the scooter stream: frame, rider, helmet, lean; sends horns and shouts
    │   ├── Shack.tsx            tin walls, lean-to roof, open door, sign, bulb, bench and crates
    │   ├── Shops.tsx            the whole frontage as batches of one cube
    │   ├── Shout.tsx            a scooter rider’s shout in a bubble, unscripted
    │   ├── Soundscape.tsx       plays the walker's step and splash cues
    │   ├── Speech.tsx           speech bubble over a speaker, drawn in-scene so walls hide it
    │   ├── Systems.tsx          the one frame loop for what draws nothing: hands each frame to the game
    │   ├── Stock.tsx            shelves and stock in every shack, batched; tier labels
    │   ├── WalkControls.tsx the input half of walking: keys held, key presses and mouse look into the walker; draws nothing
    │   ├── Water.tsx            sunken basins, animated water, coping, bridges
    │   ├── basinTiles.ts        gray floor tiles aligned with the street paving
    │   ├── waterGrid.ts         indexed water surface with tapered bank edges
    │   ├── Yudhister.tsx        seated cutout with long hair and a lettered textbook
    │   ├── Yudkowsky.tsx        seated cutout in a black hat over cropped hair, coat, beard, sidelocks
    │   ├── Zipline.tsx          zipline cables, roof masts and the trolley that rolls with the rider
    │   ├── beard.ts             Yudkowsky's beard shrink-wrapped onto the jaw, and his sidelocks, all outside the head
    │   ├── bubble.ts            the bubble art shared by Speech and Shout
    │   ├── chassis.ts
    │   ├── cull.ts              per copy, which meshes to draw: in reach, in view once bent, not a speck
    │   ├── curvature.ts         bends every material round the torus and cuts copies at the cell's edges
    │   ├── ferry.ts             riding the boats: carries whoever stands on one, planks underfoot
    │   ├── figure.ts            head and face proportions shared by body and face
    │   ├── flora.ts             every plant colour: per-species crown, bloom, accent and leaf tint; beds, trunks, light through leaves
    │   ├── frameSystems.ts      the systems: shop counters (fence), shack occupancy, the readout's fix, the jolt's shake
    │   ├── Beacon.tsx           O'Neill cylinder: double click marks what the crosshair rests on (dashed ring); Space flies there
    │   ├── geometry.ts          ring → Shape, polyline → ribbon
    │   ├── girth.ts             discrete detail for long, thin things by on-screen width: solid, hairline or none
    │   ├── hardware.ts          canvas-drawn rack fronts and circuit boards
    │   ├── images.ts            plans and draws the torus's copies by moving the camera
    │   ├── variants.ts          which street each copy draws (paved or flooded), the seam crossing, lifting figures to the decks
    │   ├── streetMechanics.ts   the relief for each street, the crowd, the fleet and the walkways, built once
    │   ├── AuspiciousClouds.tsx painted xiangyun drifting down the mall above the roofs
    │   ├── Cranes.tsx           painted cranes ferrying racks and GPUs to the roofs on sine-wave paths
    │   ├── DataCentres.tsx      server halls appearing on the roofs as the cranes lay them
    │   ├── canopy.ts            the far trees' crown: ten lumpy clumps instead of a ball
    │   ├── invitation.ts        the "Swing by anytime!" sign at each launch mast, drawn on canvas
    │   ├── keyboard.ts          physical key codes and held-key axes for walking
    │   ├── keyboardInput.ts     mouse-drag head turning, split out of WalkControls
    │   ├── lodPlants.ts          plant placements, detail levels and their ranges, per species
    │   ├── mangroveGeometry.ts  the flooded street's stilt-rooted mangrove, built in code as model parts
    │   ├── meadowLattice.ts      the dense grass as 4 m tiles of planter bed: built nearest first, one a frame, kept for the walk back
    │   ├── models.ts            repaint and normalise a downloaded model into instanceable parts
    │   ├── placard.ts
    │   ├── psaSlogan.ts         the civic poster texture
    │   ├── refine.ts            cuts large triangles small enough to bend
    │   ├── reflection.ts        the painted surround a polished surface reflects
    │   ├── rooftops.ts          places shacks, guards and chairs in order and gathers their solids
    │   ├── salvage.ts
    │   ├── shelving.ts          where each shelf board, carton, board and screen goes
    │   ├── shopfront.ts         boxes of a storefront and of a building entrance
    │   ├── sight.ts             camera to street axes: eye and the line through the crosshair
    │   ├── signs.ts             sign-board textures drawn on canvas
    │   ├── speakers.ts          the street's store speakers, worked out once for the scene and the sound
    │   ├── storefront.ts        bay frame and shared shopfront dimensions
    │   ├── textures.ts          loads the tiles with their repeats
    │   ├── terrain.ts           what the walker moves through: extent, relief, throng, cell, spans
    │   ├── walkSpawn.ts          where the walker starts, and saving the spot between visits; split out of WalkControls
    │   ├── walker.ts            the update half: the walker's state and one frame of walking, flying, gliding, riding a cable; the walking system
    │   └── weather.ts           clear / cloudy, sky pigments, light vs cover
    └── street/              data domain (no three.js)
        ├── audioFilters.ts      which stores (40 %) stand a speaker by the door, and what it plays now
        ├── buildingSections.ts  building → podium, tower, bands, roof tiers; `surface`, the roof people stand on
        ├── burnRate.ts          the cost of living: ¥45 per 2-minute day, broke at ¥0, restart
        ├── crowd.ts             thirty walkers: lanes cleared of obstacles, speeds
        ├── crowdDemographics.ts who they are: complexion, hair, glasses, clothes
        ├── dialogue.ts          what Yudhister and Guzey say, and when by the lake
        ├── diction.json
        ├── diction.ts           which mp3 holds a recorded line, and how long it runs (diction.json)
        ├── dubbing.ts
        ├── economics.ts         trade × item price matrix (+ paid to the walker, − paid by them), phone parts
        ├── entrances.ts         which bays become building entrances
        ├── escooters.ts         scooter riders, paint and helmets; what they shout
        ├── executiveStateTransition.ts
        ├── executives.ts        the zipline commuters' looks: white shirt, dark trousers, tie
        ├── flautist.ts          where the flautist sits, by an orchid tree out of store-speaker range; his footprint
        ├── gaussian-splat.py
        ├── greenery.ts          planters, shrubs and trees along the mall axis
        ├── octobotChirps.ts     what the octobots say: smileys, hearts and cute emojis, now and then
        ├── octobotBanter.ts     two octobots chatting: taking turns about every 3 s
        ├── octobotVoice.ts      how each octobot chirp sounds aloud, and its clip
        ├── machinicFlora.ts     where each machine plant stands in each planter
        ├── syncope.ts           Alexey fainting after the complaint and recovering within 10 s
        ├── guzeyAudience.ts     Alexey on his seat under the crosshair: greet him, tell him off, or take his book; his answer
        ├── hand.ts              the 8-slot hotbar: which kinds fit, which slot is in hand
        ├── intervals.ts         span sets and polygon scanlines
        ├── irresponsibilityScore.ts the score's ledger: fines, awards, the notice text; kept across visits; and the conscience system that charges it each frame
        ├── jensenAwareness.ts   what the walker carries (cards, phones, tools, parts, cash), kept across visits; shop deals
        ├── jensenMonologue.ts   nine Jensen lines from the boat’s bow
        ├── jensenRestock.ts     Jensen's next card: the CPU for a minute, then a new card grows in
        ├── nonvolatile.ts       a number kept in localStorage between visits: the score, the takings
        ├── pavement.ts          paving stones: pale running bond, dark square bands
        ├── plotter.ts           does a turned rectangle fit on a roof, clear of what stands there
        ├── polygon.ts           containment, distances, stations, seeded random
        ├── outcry.ts            what someone walked into says (哎呀！ and five more)
        ├── posts.ts             where the ten guards stand or sit, their uniforms, the littered chairs
        ├── psa.ts               the loudspeaker post: where it stands, its footprint, its sign's words
        ├── retort.ts            a phone user under the crosshair: told to stop scrolling (four answers, points) or robbed ("!!")
        ├── scrapyard.ts         the five invented salvage traders: names, stock, door notices
        ├── scrollPhone.ts
        ├── shacks.ts            the five rooftop shacks: which roofs, where, door facing; fittings
        ├── site.ts              SITE extent and lat/lon projection
        ├── species.ts           the species, their heights, the Plant record
        ├── storefronts.ts       walls facing paving → shop bays
        ├── street.json          generated by osm:build
        ├── street.ts            typed access to street.json, buildings enclosed
        ├── timeline.ts          spoken lines laid out on the clock (pure function of time)
        ├── torusClosure.ts      cuts buildings back 3 m from the torus seams and closes them
        ├── types.ts             Street, Building, Surface, Path
        ├── vigil.ts             the guards' Markov chain (smoke, TikTok, call), call lines, TikTok clip schedule
        ├── voice.ts             said(speaker, time): who is saying what, across scripts; a robbed Jensen's curse, then shuffled quotes
        ├── water.ts             canal, lake, footbridges and boats along the mall axis
        ├── boardwalk.ts         ink-v2 walkways: the two shopfront promenades, stretches of differing height, stairs, steps into the water
        ├── boardwalkLevels.ts   periodic deck heights along the cell, so folded copies agree
        ├── lagoon.ts            where the floating gardens and giant lotus sit on the open water
        ├── aquaticFlora.ts      placement of the giant water plants (clearance.ts: distance-to-obstacle grid)
        ├── alternation.ts       which street a copy along the mall shows; the walker's after crossing seams
        ├── inundation.ts        the slab as one basin, and where the vendors' sampan moors
        ├── vendors.ts           the seven invented vendors, their wares and the hull plan
        ├── stalls.ts            flooded street: where each shop moors its stall sampan, and who keeps it
        ├── channels.ts          flooded street: the waterways as centrelines for boats; side channels await the redesign
        ├── watercooler.ts
        ├── world.json           every placed, stationary thing; edited in Blender (pnpm world:blend / world:read)
        ├── world.ts             WORLD: typed access to world.json, shop bays joined to their buildings
        ├── zipline.ts           ziplines: which roofs, where the masts stand, how the cable hangs
        └── ziplineSolarCells.ts
```

Map data © OpenStreetMap contributors, ODbL.
