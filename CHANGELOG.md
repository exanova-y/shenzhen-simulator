# Changelog

## 2026-12-12 — Sound panel switched off, tab renamed

- The bottom-left sound panel (Echogram, Spectrogram, Oscilloscope) is commented out in `App.tsx`, and the two visualizers inside it in `Soundboard.tsx`. The sound itself is untouched.
- The tab title is “The Garden in the Machine”.

## 2026-12-12 — Live caption colour from the palette

- The walker's on-screen words take `CHROMA.bubble.caption` (`METROPOLITAN.limestone`, set in `chroma/protagonists.ts`) instead of a hard-coded terminal green in `liveCaption.css`.

## 2026-12-12 — Default street trees

- Extended the camphor lighting to all five street tree species at LOD 2. LOD 1 uses a simpler treatment on existing geometry. The comparison twin, distant cylinder groves, grass and shrubs retain their previous rendering.
- Added a 64-leaf banyan offset map, solid palm frond lighting and species-specific bark. High-resolution trunks switch back to the original triangle count at 12 m.

## 2026-12-12 — Blue water over a sandstone bed

- Canal and lake water keeps its blue (`PALETTE.darkTurquoise` in the ink look, `METROPOLITAN.hazeBlue` in v2) and its `water.opacity` (0.58, rendering.json, read on reload). The bed under it is plain `SPRING.sandstone` instead of the procedural tiles. Tried and dropped on the way: a colourless body, opaque water, and beds of Tiles052, the pale `tiles` set, Onyx013 and Rocks022. `scene/basinTiles.ts` and the `tiles` set are unused.

## 2026-12-12 — Slate tiles under the water (trial)

- The canal and lake beds wear ambientCG Tiles052 (set `basin`, 6.4 m tile so each square matches the 0.8 m paving) instead of the procedural grey tiles. v2 shows the scan; the ink look keeps its tone over `PIGMENT.granite`. `scene/basinTiles.ts` is now unused, kept until the trial is settled; the new tiles are not rotated to the paving frame as the old ones were.

## 2026-12-12 — Lakeside camphor

- Excluded the detailed camphor from foliage aura and highlight glow, keeping its lighting, self-shadows and comparison twin unchanged.

- Added displaced bark, two-sided leaf lighting, specular highlights and cached self-shadowing to one tree in the default street.
- Added matched comparison views and Blender Cycles reference renders.
- Placed an original camphor 6 m north of the detailed tree for side-by-side viewing and climbing.
- Limited camphor self-shadowing to direct light and added diffuse paving bounce beneath the crown.
- Increased leaf highlight contrast in the comparison view and removed sun glints from fully shaded leaves.
- Added a 128 × 128 offset map for the ten leaves on each camphor card. Each leaf samples its own virtual depth while sharing the cached shadow map.

## 2026-12-12 — Alexey's menu: no caption for the railgun, no firecrackers

- Blasting Alexey no longer puts the green “FIRE!” and its scream bubble on screen (`LiveCaption.tsx`); the shout is still heard.
- “Happy New Year!” is withheld from the menu (`affordances.ts`), so the railgun moves from key 4 to 3. The firecracker model, scene and sound remain but cannot be reached.

## 2026-12-12 — Separate game versions

- Added branch defaults and explicit Vite modes for Default, Photoreal and Ink-v2. Each page loads the selected rendering pipeline. The flooded scene loads only in Ink-v2.
- Matched the interaction tests to the current menu, restored missing mappings to existing voice clips and included Vite types in the Node check.

## 2026-12-12 — Core-values poster on the PSA board

- The board shows a supplied 社会主义核心价值观 poster (`public/textures/psaCoreValues.jpg`) instead of the canvas-drawn slogans and family. It is now a 2.4 × 1.2 m landscape hoarding; the pole moved out to 1.55 m and the collision footprint follows the legs and pole to stay clear of the adjacent planter. `SIGN` and `CHROMA.psaSlogan` are gone.

## 2026-12-12 — PSA board in the theme palettes

- The civic slogan board and its loudspeaker post (`chroma/signage.ts`) borrow from SUNSET, HILLSIDE and SPRING: terracotta board, autumn-gold lettering, coconut panel, umber family and frame, grey pole, sandstone horns.

## 2026-12-12 — Mopeds in the theme palettes

- The moped fleet, its riders' helmets and jackets, and the moped's fixed parts (`chroma/conveyances.ts`) now borrow from SUNSET, HILLSIDE and SPRING by name instead of raw hex. The courier yellow stays, as `HILLSIDE.marigold` (was `#f2c230`). Riders' jackets are the crowd's ANCIENT_GREEK, bar the marigold one; their trousers already were. No helmet is green (戴绿帽子): the fifth is `SUNSET.lightShellPink`.

## 2026-12-12 — People interaction distance

- Applied a shared 5 m LOD 2 limit to interaction prompts for phone users, Jensen and Guzey. Shop windows keep their 4 m range.

## 2026-12-12 — Concrete roads

- Roads wear ambientCG Concrete019 (set `roadbed`, 2 m tile, estimated) in place of Asphalt025C; the `asphalt` set is removed. `PIGMENT.road` still tints the scan. Footsteps on the road keep the `asphalt` physics material and its sound.

## 2026-12-12 — Habitat trees in the default game

- Fixed Auto skipping LOD 2 for all 66 street trees. Nearby trees use the full species models, with instanced habitat silhouettes farther away. A separate batch adds 387 trees to the distant fields.
- The distant sea reuses the canal wave maps. The canal now tapers displacement and reflections at the ends of each repeated street.

## 2026-12-12 — Layered water and curved Blender preview

- Ink and V2 share four travelling height maps. Canal and lake waves settle at the banks, while the flood uses a coarse grid and animated normals.
- Rebuilt the street inside a cylinder in Blender. Added two Cycles views and a standalone Three.js preview of the compressed export.

## 2026-12-12 — Blender street refresh

- Exported the paved street at plant detail 2. The two-camera Cycles scene uses procedural water, scanned black marble and a palette sky. The exporter preserves instance and vertex tints and skips empty instance batches.

## 2026-12-12 — canal and flower beds

- Both renderers share four travelling waves. The ink pass traces nearby reflections and gathers indirect light on black marble. WebGPU reflections are enabled.
- Marble016 wraps beveled rims. Palette greens vary with leaf exposure. Removed striped streamers from the scene and kept the painted xiangyun.

## 2026-12-12 — streamer clouds

- Two kinds of long ribbon cloud drift among the xiangyun, after the wisps in INLEE's "東方": a thin one, violet giving way to orange, 190–260 m long, and a broad one, orange with violet only at its tail, 130–170 m long. There are 3 of each. Both are painted 4:1 by `scene/streamerCanvas.ts`. Each is a chain of discs along a swaying centreline that hooks into a curl at its head, with a rice-white rim and brush lines combed along it. Drawn by `AuspiciousClouds.tsx`, whose looks now carry an aspect. New `EASTERN.apricot/tangerine/violet` and `COSMOS.STREAMERS`. Not seen in the game.

## 2026-12-12 — the walker speaks to Alexey aloud

- The scream burst behind the live caption is larger: its box runs 14 vmin past every screen edge (`.live-scream`), and its inner points sit further out (radius 36→40, spikes 44→46 of 100), so it fills the screen with only the spikes clipped. Not seen in the game.
- Narrator's hands are plain spheres (5 cm); `NarratorHand.tsx` removed, and the wrist bend with it.
- Faint: Alexey goes over in 0.5 s (was 0.8). Yudhister turns his head to him while he is down (new `toward` on `Gaze`/`Cutout`) and at 0.6 s says "Oh dear." (`YUDHISTER.faint` in `speeches/protagonists.ts`; `audience.aside`, read by `lakeside()`); recorded in his voice by `scripts/cast.ts` (`yudhister-6lw00w.mp3`, 1.0 s). He starts tugging at 2 s.
- Stealing Alexey's book: 40 s later he draws another up from beside him (`audience.book`, `scene/GuzeyBook.tsx`), which can be stolen in turn. The new one is Gaidar's Долгое время: Россия в мире, очерки экономической истории, a stand-in: Anton's Goodreads shelves are behind a login, and nothing on his public profile is Russian. Both books are built once and shown or hidden (Paint shares materials). `phrasing` moved to `street/timeline.ts`. Not seen in the game.
- Narrator's arms reworked again: they come up at the first word (0.4 s) and stay up until the line is done, then drop (0.5 s). Each phrase plays one move of the choreography from a resting pose and back, in order, starting over after the eighth (the complaint has nine phrases); between moves the hands hold still. Moves now carry a wrist bend. Hands rebuilt (`scene/NarratorHand.tsx`): palm, four two-segment fingers fanned and curled at rest, a two-segment thumb; palms turned in toward each other. `armFlips.ts` replaced by `scene/gesticulation.ts`, its test by `tests/gesticulation.test.ts`. Not seen in the game.
- Narrator's arms follow the user's choreography, once through: up-down, left-right (left first), up, up, right, up-right, up-right, down (`CHOREOGRAPHY` in `scene/armFlips.ts`). One move per phrase start, at least 3 s down between; in the complaint at 0, 4.6, 12.6, 17.3, 24.4, 28.7, 42.1 and 46.1 s. Short lines get the first move only.
- Alexey faints after the complaint (`street/syncope.ts`): tips back 1.35 rad over 0.8 s (`Guzey.tsx`); from 1.5 s Yudhister leans 0.4 rad toward him and tugs 2.5 times a second (`Yudhister.tsx`); from 8 s Alexey sits back up, upright by 9 s, and answers at 9.5 s. The lakeside stays hushed throughout. Greeting and the book keep the 3 s silence. Not seen in the game.
- Narrator's arms reworked, by request: no constant 2 Hz beat. At the start of a phrase they flip up and back down, once or twice (0.8 s a flip; two for long phrases and every third), then stay down out of sight at least 3 s; a phrase starting sooner gets none (`scene/armFlips.ts`, tested in `tests/armFlips.test.ts`). The complaint gets six runs (at 0, 4.6, 12.6, 17.3, 24.4 and 42.1 s); hey! and what's that! one flip each, finished even after the line. Phrase timing now shared with the caption (`phrasing` in `guzeyAudience.ts`). Not seen in the game.
- The narrator gestures: `scene/NarratorArms.tsx` draws the walker's forearms (dark sleeves, cuffs) and hands, fixed to the camera, risen into view only while they speak to Alexey (`audience.speaking`) and dropped away after. The hands beat at about 2 Hz, out of step, swelling between wide spreads and jabs, palms flicking toward him. Updated after the walk and before the render (frame priority 0.5) so they do not trail the head. Colours in `chroma/protagonists.ts` `narrator`. Not seen in the game.
- Live caption: no slam, no tremor, no transition in or out; each sentence just appears and is replaced. Text green (#39ff14). The tilt stays.
- After the walker finishes, the lakeside pair keep 3 s of silence before Alexey answers (`DELAY` 0.5 → 3 s in `guzeyAudience.ts`).
- Alexey's faces: deadpan at rest (`mood: 'nonchalant'`: level brows, heavy lids, flat mouth); taken aback, his brows shoot up 9 cm and the lids open with his wide eyes (`Expression.tsx` `aghast`, passed through `Cutout.tsx`).
- Live caption unhinged: each sentence is sized to cover about 70 % of the screen (capped at 60 % of its height a line), thrown at up to ±6°, slammed in and trembling while it is up; still for anyone who has asked for reduced motion.
- Live caption restyled: Courier New, no background (a dark text shadow instead), one whole sentence at a time instead of words typed in; the next sentence replaces it when the voice reaches it.
- Alexey's gestures are offered whenever he is on screen within the level-2 detail radius (80 m; 60 m on the torus and cylinder, `DETAIL_RANGE` in `lodPlants.ts`), not only with the crosshair on him (`Guzey.tsx`: frustum and distance; walls between are not checked). Aimed at, he still comes before Jensen and a counter; only in view, after them (`affordances.ts`).
- The complaint's take is now `public/sounds/voices/raging-at-alexey.mp3` (renamed by the user from `walker-1jtp32e.mp3`); `NAMED` in `street/diction.ts` maps the line to it, for the game and for `scripts/cast.ts`.
- Taken aback: from the walker's first word until Alexey answers (`audience.hushed`), the lakeside talk stops, his and Yudhister's bubbles and their recorded audio (`lakeside()` in `voice.ts`, read by `Speech.tsx`, the mouths and `Soundscape.tsx`), and his eyes go wide: whites 1.35× taller, pupils 0.7× (`Eyes.tsx` `aghast`, passed through `Cutout.tsx`).
- `LiveCaption.tsx`: the walker's words run across the bottom of the screen as the take plays, each word flashing yellow as it is reached, the last 14 on screen; word times spread by length over the recorded length, so the caption ends with the voice. Not seen or heard in the game.
- Audition: the complaint in voice `gFcKfxqtoqX7YTZPWDm6`, `eleven_v3`, `[thick Russian accent] [annoyed] [anxious]`, 52 s, at `public/sounds/auditions/complaint-gFcKfxqtoqX7YTZPWDm6.mp3`. Not loaded by the game; the walker keeps the Russian male takes. Listed in `public/sounds/SOURCES.md`, with the walker takes.
- Each of Alexey's gestures has a `speech` (`speeches/protagonists.ts`, written by the user): what the walker says. Recorded by `scripts/cast.ts` as a new `walker` voice (ElevenLabs `hU3rD0Yk7DoiYULTX1pD`, a Russian voice reading English with `eleven_multilingual_v2`; `VOICE_WALKER` overrides), takes under `public/sounds/voices/walker-*.mp3`, lengths in `street/diction.json` (hey! 0.8 s, the complaint 68.9 s, what's that! 1.1 s). Choosing a gesture plays the take at the ear (`Soundscape.tsx` → `mixer.shout(text, 0, 'walker')`; `Voices.shout` now takes a voice and keeps one source per voice). Alexey answers only after the take has run (`guzeyAudience.ts`). His answers have no takes: bubble only. `pnpm cast` fails on Node 22 (`.ts` extension); run `op run --env-file .env.op -- npx tsx scripts/cast.ts`. Not heard in the game.
- Re-recorded: the multilingual v2 takes had no Russian accent (the voice was cloned from Russian speech; v2 pronounces English natively and takes no direction). Now `eleven_v3` with a `[strong Russian accent]` tag on all three lines, and `[excited] [quick] [anxious]` on the complaint (`scripts/cast.ts`). Lengths: 0.6 s, 53.8 s, 1.4 s. IPA not used: ElevenLabs phoneme tags only work on its older English-only models. Not listened to.

## 2026-12-12 — speeches: every spoken line through one door

- New `src/speeches.ts`, the one door to every spoken line, re-exporting `JENSEN`, `LAKESIDE`, `ALEXEY` (`speeches/protagonists.ts`), `CROWD` (`speeches/crowd.ts`), `EXECUTIVES`, `GUARDS` (`speeches/rooftop.ts`) and `OCTOBOTS` (`speeches/octobots.ts`). Words only; four files because one would pass the 200-line limit. The street modules (`jensenMonologue`, `dialogue`, `retort`, `guzeyAudience`, `scrollPhone`, `outcry`, `octobotBanter`, `octobotChirps`, `watercooler`, `vigil`) keep their timing and scoring and their exported names (`QUOTES`, `EXCHANGES`, `ANSWERS`, `GESTURES`, …), now read from the door, so no importer or script changed. Scores stay beside the rules: `POINTS` in `retort.ts` and `guzeyAudience.ts`. Not moved: the loudspeaker post's sign slogans (`psa.ts`, a sign, not speech) and score notices (`irresponsibilityScore.ts`). `src/affordances.ts` restored under its own name.

## 2026-12-12 — affordances: every player action in one file

- New `src/affordances.ts`. `MOVES` is the movement graph: ten stances (walking, running, airborne, flying, gliding, homing, climbing, riding a zipline, perched in a lotus, game over) and the input for each change between them. It is a map kept by hand; walker.ts and lotusPerch.ts still carry the moves out. The crosshair choices (phone user, Alexey, Jensen, counter deals) moved out of `Reticle.tsx` into `choices()` here; Reticle now only draws the offer and takes the keys. New: nothing is offered at game over. `gameController.ts` points to it. Tests in `tests/affordances.test.ts`: every stance is reachable from walking and leads back to it, game over leaves only by restart. Found while mapping: nothing on the page calls `restart()`, so a game over has no way back yet.

## 2026-12-12 — an audience with Alexey

- With the crosshair on Alexey Guzey within 3 m, the reticle offers three choices (keys 1–3): **Greet Alexey** (+2 credit), **Express dissatisfaction at Alexey** (−3), **Steal Alexey’s book** (+10 irresponsibility, a ledger notice). He answers in his speech bubble, cutting across the lakeside script, and looks at the walker while he does. After a greeting or complaint the two talk choices wait 20 s. The book (new item `book`, sold nowhere) goes in the pocket and disappears from his hand for the rest of the visit; a reload gives it back. New store `street/guzeyAudience.ts`; `Guzey.tsx` surveys the crosshair from where it is drawn; `voice.ts` reads his answer first. Tests in `tests/guzeyAudience.test.ts`. Not checked on screen.

## 2026-12-11 — hold-E phone teardown removed

- `Teardown.tsx` (hold E for 30 s, green bar) and `street/teardown.ts` (the hold timer) deleted, with the `.teardown`/`.bar` CSS, the `teardown` salience rank, and the bar test. A stolen phone in hand no longer shows a prompt; E passes through to the walk controls. `custody.dismantle()` and the parts economy stay, now unreachable from the page.
- End windows: the nebula photograph (`pismis24.jpg`) at 0.1 opacity over the drawn space (`NEBULA_OPACITY` in `scene/endcap.glsl.ts`). Sky horizon glow `spaceLow` flamingo → floraPurple (`chroma/cosmos.ts`), less orange.
- Glass no longer shows the sky where the street beyond should be: the torus/cylinder tiling (`scene/images.ts`) drew each copy's glass with its copy, and glass writes depth, so copies drawn later failed the depth test behind it. Now every copy's opaque paint is drawn first, then the glass, farthest copy first (`show(census, shown, phase)` in `scene/cull.ts`). Twice the render calls per copy; the second pass draws only glass. Not checked on screen.
- Sky cost on the torus/cylinder: the dome's shader ran twice a frame (paint pass and the haze's sky target). Now it runs once, into the sky target, and the paint pass takes that as a flat background (`scene/InkPass.tsx`). In the cylinder (`scene/endcap.glsl.ts`) land and drawn space are each shaded only where they show, and the end window shades space once, not twice. Frame time not measured.
- Cranes fly at half speed: `FERRY.period` 90 → 180 s (`physics/sinusoidalFerry.ts`), same paths, still placed every frame. `FERRY.cranes` 8 → 16, so one still sets off every 11.25 s and the halls go up as before; twice as many birds, kite tails and loads in the air.
- Far trees (levels 0 and 1): the trunk ran only to the foot of the unit ball the clumped crown (`canopy.ts`) is scaled from, but the clumps bottom out about a quarter of the crown's height above it, so trunks ended in air. The trunk now reaches 0.6 of the crown's height into it (`TRUNK_INTO_CROWN` in `scene/lodPlants.ts`), into the core clump. Not checked on screen.
- Cranes no longer fly through the data centres. Each hall now knows its building's `reach` (m from the hall to the building's furthest point) and `crest` (its highest part) (`street/dataCentres.ts`). The last part of each leg (`landing` in `physics/sinusoidalFerry.ts`) climbs to `crest` + 3 m while still 3 m outside that reach, flies level and calm (no sway or arch) to above the hall, then lowers straight onto it; the way back is the same reversed. `route` now takes any chain of points. While lowering, the bird keeps its last level heading (`Cranes.tsx`). New test: inside the reach a crane is never below the roof clearance except directly over its hall.
- Crane loads hang in front of the painted bird. The dish (1.8 m across) and other wide loads hung centred on the beak, so they cut through the flat bird. Each load is now held out toward the viewer, along the picture's normal, by its own half-width measured once from its bounding box plus 0.15 m (`Cranes.tsx`). Not checked on screen.
- The old blue sky is back behind the planets. `OUTER_SPACE = false` in `scene/celestial.glsl.ts` makes `space()` the old gradient again (`SKY.horizon` #8fcdf7 → `SKY.zenith` #0058d6, height^0.45; both restored in `chroma/environs.ts`), with no stars or nebula band. The photographed planets (Saturn, moon, marble) still hang in it, and the cylinder's end window shows the same blue behind its planets and faint nebula. `true` brings the starry space back.
- Reverted to the evening space sky, with the planets kept: `OUTER_SPACE = true`, `spaceLow` back to flamingo, `NEBULA_OPACITY` back to 1 (the pismis24 photograph whole in the end windows). The blue gradient stays in the code behind `OUTER_SPACE = false`.
- Then back to the version before the blue: space sky with `spaceLow` floraPurple (pink, less orange) and the nebula photograph at `NEBULA_OPACITY = 0.1`.
- End window more opaque: `NEBULA_OPACITY` 0.1 → 0.6.
- `PLANET_OPACITY` in `scene/endcap.glsl.ts`: each end-window planet photograph's opacity, beside `NEBULA_OPACITY`. Starts at the values they had (Saturn 0.65, moon 0.8, marble 0.6); the open sky's planets keep MOON/SATURN/MARBLE in `celestial.glsl.ts`.

## 2026-12-11 — starry glass habitat (ink look restyle)

- Sky: the ink sky dome is outer space (`scene/celestial.glsl.ts`): flamingo glow at the horizon up through indigo and violet to near-black blue, two layers of twinkling stars with four-point glints, a nebula band, four cel-shaded planets (a ringed giant and an ember down the mall one way, a moon the other, a colossus high up). Sun disc and cloudy weather kept. Colours in the new `chroma/cosmos.ts`, all by name from `palette.ts`; `SKY.zenith`/`horizon` removed.
- O'Neill cylinder is the default habitat (`oneill` switch now defaults on; a browser that already flipped it keeps its choice). Radius 200 → 240 m, so the 500 m street is exactly a third of a turn. Drawn once across, three cells along (`HORIZONS.oneill`: `rows: 1, columns: 0`; `torus.ts` `images`/`steps` take `columns`).
- The rest of the cylinder is painted by the sky dome (`scene/endcap.glsl.ts`, `hinterland.glsl.ts`, distances in `physics/vista.ts`): about 430 m of meadow on each flank, a river, a 80 m glazed skylight opposite the street showing space, sea with islands toward each end, and a 24-spoke glass end window with a lamp at the hub 1150 m each way.
- Flat street (torus off, overview): below the horizon the same meadow, beach, sea and islands surround the slab.
- Glass (`rendering/vitreous.ts`, via `Paint.tsx` for `surface` glass/facade or the new `glazed` prop; numbers in `rendering.json` `vitreous`): tower and podium walls in five pastel schemes (`BUILDINGS_INK`), shop windows, awnings, footbridge parapets, sampan canopy, glider sail. Glass walls cast no shadow; bands and roofs do. V2 untouched.
- `tests/homing.test.ts`: the across-the-cylinder mark moved from 300 to 360 m, the same 1.5 rad round the wider tube.
- Later the same day: every grid removed (end-window spokes and rings, skylight glazing bars, rim; `mullion` and `hubGlow` paints dropped). The hub lamp is a white star with a cross flare, measured in angle from the hub so its beams cross land and glass alike (`FLARE` in `endcap.glsl.ts`).
- Glow (`scene/ink.glsl.ts`): twelve taps on a spiral add light bled from paint brighter than 0.7 and a pale green aura round foliage (`GROUNDCOVER.aura`), so lamps, the machinic garden's bulbs and plants read as light sources. No scene lights were added.
- Meadow grass in the ink look (`Meadow.tsx`, `Greenery.tsx`): the v2 pack's cut grass, herbs, ferns and flowers on every planter lawn at 14 clumps/m² (v2 keeps 40 plus its dense near layer, which needs WebGPU thinning). Frame cost of the grass not measured.
- Thirds: the skylight strip is gone and `VISTA.meadow` is 250 m, so round the cylinder it is 500 m street, 500 m meadow (250 each flank), 508 m sea opposite the street. Foliage (leaf cards) gets no ink line, including the silhouette line it threw on what stood behind; trunks and the far-off ball crowns keep theirs.
- Trees go without ink too: trunks, bark, the far-off ball crowns and their blossom dots are flagged as foliage in the normal buffer (`unlined` in `models.ts`, set in `GreenerySpecies.tsx`). Planets lose their ink rim. The double-click jump ring is white (`SPRING.coconut`) and 0.22 m thick, was vermilion and 0.7 m; not seen on screen, since the headless check cannot double click.
- Recursive patchwork (`patchwork` in `hinterland.glsl.ts`): farmland and sea are tiles that are either one field or four tiles of half the side, 256 m down to 8 m, each field half its own paint and half its parent's; recursion stops where a tile is under a few pixels, which is the level of detail. Whole fields are ruled with crop rows, lanes between tiles are hedgerows on land and pale seams on water. New paints `cropLeaf`, `cropStraw`, `cropSage`.
- Seam overhead closed: round the wall the coast and islands are drawn from 3D noise of the point in space, and the patchwork wraps at a whole lap of six largest tiles (1536 m, the 1508 m way round stretched 2 %).
- Sea third reworked (`scene/ocean.glsl.ts`, after the ocean in Interstellar): no patchwork on water or islands (recursion is for farmland only), islands plain and without ink. The sea is slate (`shallows`/`sea`/`abyss` now METROPOLITAN mistBlue/duskBlue/harbourTeal, plus `glint`, `spray`), shaded by the tilt of a four-octave chop (4 to 131 m) toward the hub star with gold glints; an octave drops out once a pixel spans it, so detail arrives on approach. A great wave every 384 m and mist over far water. Close-range chop not seen on screen: the sea is at least 250 m from the street.
- Islands have their own paints, darker than the farmland: `HINTERLAND.island` (SPRING.mossLush) and `islandCrown` (PALETTE.darkGreen) in `chroma/cosmos.ts`.
- Footbridges are glass in the ink look, deck and parapets, wearing the inked glass tile at its true 8 m size (`metredBox` in `scene/geometry.ts` gives a box UVs in metres on every face). Paints `waterScene.footbridgeGlass` (SPRING.sky2) and `parapetGlass` (PALETTE.turquoise); the parapets were vermilion glass. They cast no shadow in ink; v2 keeps its stone deck.
- Machinic garden: stems, arches and gears wear ambientCG Rust009 (CC0), fetched by `pnpm pbr rust` into `public/textures/pbr/rust` (new `rust` set in `scripts/pbr.ts`, `surfaces.ts`, `rendering.json` span and finish). The ink look shows the scan in its own colour, cel-shaded, under `machinicFlora.rust` (white); v2 gets the full set. Fronds and bulbs unchanged.
- Lawns in the ink look: the meadow is sown 10× denser (140 cut-grass clumps/m², herbs, ferns and flowers in proportion; `Meadow.tsx`), and the bed under it is plain wash: the inked grass tile, whose strokes read as black crosses, is v2's alone (`Greenery.tsx`). Frame cost not measured; the ink look has no distance thinning, so every lawn in every drawn copy carries the full pile.
- Far trees (levels 0 and 1): the plain ball crown is a cloud of ten lumpy clumps (`scene/canopy.ts`): a low core, six round the waist, three on top, each surface pushed ±16 % so none reads as a sphere. 800 triangles a tree, was 80.
- Gear plants: the stem stops inside the gear's solid ring (its height less 0.6 of the gear's radius) instead of running up to the hub, where it showed through the hole (`MachinicFlora.tsx`).
- End windows show Webb's Pismis 24 / NGC 6357 photograph (`public/textures/sky/pismis24.jpg`, 1159×1600, credit NASA, ESA, CSA, STScI in that folder's SOURCES.md) instead of the drawn stars: fitted to the window by width, mirrored at the far end, with the warm milk only at the glass's foot. The hub star and its flare stay on top. Uniform `nebulaImage` (`Weather.tsx`, `endcap.glsl.ts`).
- The window star and its glare hang 70 m below the hub (`STAR_DROP`, `endcap.glsl.ts`).
- Light in the O'Neill cylinder (`Weather.tsx`): two lights down the mall each way from the window stars (0.5 of the sun each, no shadows) light the faces turned to the ends, and the one shadow-casting light stands straight overhead at 0.55 of the sun, so every person, tree and building leaves a small shadow under itself. Flat street and torus keep the one slanting sun. Chosen over a shadow map per end: half the cost, and long shadows along the mall would streak up the walls once bent.
- Crane kites carry eight kinds of load, one per crane: server racks, graphics cards, and now a stack of silicon wafers, a quantum computer (a dilution refrigerator's gilded chandelier), a satellite dish, a circuit board, an octobot carried by the head with its arms hanging, and a beige CRT monitor with a glowing green screen (`scene/FreightCuriosities.tsx`; colours `AUTOMATA.freight`).
- Auspicious clouds (xiangyun) drift down the mall through the habitat's air, 75 to 150 m up and round the whole tube: painted pictures turned to the viewer like the crane kites, round lobes on a flat base wound into violet spirals, a curled tail, a periwinkle rim and gilt washed underneath (`scene/AuspiciousClouds.tsx`, painted by `scene/xiangyunCanvas.ts`). Colours from INLEE's "東方 Eastern Aesthetics": new `EASTERN` palette, `COSMOS.XIANGYUN`. `wrap` is now exported from `physics/index.ts`.
- Alexey's eyes keep their normal size while he is taken aback: the 1.35× whites and 0.7× pupils are gone from `Eyes.tsx` (its `aghast` prop removed). His brows still shoot up and his lids still open (`Expression.tsx`).
- The narrator's words to Alexey now sit in a big jagged scream bubble filling the screen, at 0.2 opacity, shaking for as long as the caption is up: a 26-point burst, the long point aimed down, in the speech bubbles' paper and outline colours (`LiveCaption.tsx`, `liveCaption.css`).
- A fourth choice on Alexey: **Happy New Year!** (−10 on the ledger). The walker says it and throws a string of sixteen firecrackers at his feet: red tubes on a gold fuse that pop one by one after 0.8 s, each in a flash, throwing red paper shreds that settle on the paving for 30 s; the last, big one ejects him about 7 m straight up in two backflips, and he lands flat on his back on his seat, lies 4 s, sits up and answers (`physics/firecrackerImpulse.ts`, `scene/Firecrackers.tsx`, `audience.flung` / `fuse`; colours `narrator.cracker`, `crackerBand`, `crackerFlash`). Same 20 s cooldown as talking. Tests: `tests/firecrackerImpulse.test.ts`.
- The firecrackers have a sound, synthesised rather than recorded (`acoustics/firecrackers.ts`, `mixer.firecrackers`, triggered in `Soundscape.tsx`): a fizzing fuse, then a sharp band-passed crack on a small thump at each pop's own time (`POPS`, shared with the picture), and a big bang closing to a rumble as he is ejected. `mixer.close()` folded into a loop to stay under 200 lines.
- The figures dress in the garden's Ancient Greek palette (`nova/garden/data/palette.json`, copied into `palette.ts` as `ANCIENT_GREEK`: herbalist, honey haven, favourite ale, sage green grey, west coast, vanilla bean brown). The crowd's tops (a different order per origin, same list lengths so the seeded picks hold), bottoms, kippahs, turbans, hijabs and the guards' caps; the executives' shirts, trousers and ties; and Jensen's jacket and shoes, Alexey's knit, rib, scarf and trousers, Yudhister's shirt and trousers, Yudkowsky's hat, coat and shirt, the flautist's clothes, the narrator's sleeves. Skin, hair, eyes, face ink, the white keffiyeh and props (GPU, phones, books, firecrackers) unchanged.
- Octobots no longer start beside Jensen's lake boat: a start within 30 m of it, or within 3 m of another octobot's, moves to the next planter along (`starts()` in `Octobots.tsx`). The pair that began at its bow and stern now start 35 m south.
- The kites' streamer tail is black (`AUTOMATA.kite.tail`, PIGMENT.ink), not vermilion.
- Crane kites hold their rack or card in the beak and stream the red tail from their tail feathers: both points are read off crane.webp (`beak`, `tail` in `Cranes.tsx`) and carried through the kite's own matrix, so they stay on the bird however it banks or turns over. The kite line is gone.
- The cranes are kites (`scene/KiteRig.tsx`): each carries its rack or card on a 5 m line (pale, `AUTOMATA.kite.line`) and streams a rippling red tail (`kite.tail`, vermilion) behind it, both thin meshes without ink so the cylinder bends them.
- Cranes fly low: only the red-crowned crane (6 m), from roosts 14 m over each end of the mall, every leg skimming 6 m over Jensen's lake boat (`route()` in `sinusoidalFerry.ts`) and climbing only to the low (30–60 m) roofs; sway 6 m, arch 4 m. Freight cut to 1.6 m cards and 1.2 m racks. Supersedes the next entry's birds, heights and roofs.
- Cranes build data centres on the roofs. Eight birds from the garden site (`public/textures/birds`, crane, two sandhill cranes, a heron pair) fly from roosts 120 m over each end of the cell to the roofs and back, weaving side to side and rising and falling on sine waves (`physics/sinusoidalFerry.ts`, positions a pure function of time). Outbound each carries a server rack or a graphics card in the GPU boat's paints (`scene/Freight.tsx`); where it lowers it, a server hall (6 × 2.6 × 3 m, white shell, dark louvres and fans, a lit blue status band; `AUTOMATA.dataCentre`) appears. Halls are sited on five roofs between 30 and 200 m (`street/dataCentres.ts`), clear of shacks, masts and solar rows; 30 % stand at load, one more every 11 s. Birds are camera-facing cut-outs kept facing the viewer through the cylinder's bend (`scene/bentBillboard.ts`). Shacks, chairs, guards and the construction now mount through `scene/Rooftops.tsx`.
- Not verified on screen: footbridge parapets, glider sail, the v2 look, cloudy weather over the new sky.

## 2026-12-11 — help bullets, deploy pager, The Garden in the Machine, O'Neill horizon

- Shop sign boards and their lettering now come from the shared `PALETTE` (`chroma/signage.ts` `signs.trade`: `{ board, ink }` per trade). Cream (`coconut`) lettering on the dark boards, `brown` on the light ones (yellow, lake turquoise, indigo, flamingo, lush green, flora purple).
- The sky's photographs are see-through, so the drawing shows through them and they sit in its style: moon 0.8, Saturn 0.65, marble 0.6 (`MOON`, `SATURN`, `MARBLE` in `celestial.glsl.ts`; `pasted()` and `picture()` take an opacity).
- The sky now holds only three pictures: the moon, Saturn and a marbled gas-dwarf planet (`marble.png`); the painted red planet, the turquoise colossus and `planet()` are gone. Through the O'Neill cylinder's end windows they are laid on the glass over the nebula photograph (`pasted()` in `celestial.glsl.ts`, used by `endcap.glsl.ts`): Saturn the width of the far window so its rings read, the moon and the marble in the near one. In the open sky Saturn is 0.3 rad wide and the marble hangs where the colossus did. No hard edge where the wall meets the glass: the land and water fade into the drawn sky (`space()`, the drawing split out of `celestial()`) over the last half of the run to the end, and in the window the drawing is whole at the rim and thins toward the middle, where the photographs show.
- The sky's pale moon is now a photograph of the full moon (NASA SVS Dial-A-Moon), and the ringed gold giant is Voyager 2's false-colour Saturn (NASA/JPL), each with the black space keyed out (`public/textures/sky/`, credited in its `SOURCES.md`). New `picture()` in `scene/celestial.glsl.ts` hangs an image upright in the sky; `Weather.tsx` loads them as `moonImage` and `saturnImage`. The FIRMAMENT colours `moon*` and `giant`/`giantBand`/`giantShade` in `chroma/cosmos.ts` are no longer drawn (`giantRing` still is, by `planet()`).
- Swimming octobots float higher (`AFLOAT` = waterline 1.8 cm up the model, was 4): the face now peeks out with the arms in the water; before, the water cut through the eyes and from the street a swimmer was a white dome sunk in the water. Measured in a 5-minute simulation of the real paved street: on land none are sunk into or floating above the paving, and about 1% of the time a body overlaps the canal edge.
- Octobots are friendly with each other: one followed by another follows it back (unless it already has an octobot friend) for the same while, and friends stand 1.5 m apart, arms overlapping (was 2 m). Two within 3.5 m chat (`street/octobotBanter.ts`, `Banter`): they take turns, each line starting 2.2–3.8 s (3 s on average) after the other's and shown 2 s, from `BANTER` (6 new voiced lines: "hi friend!", "hehe", "you too!", "🐙💕", "ooh!", "blub :)"; 32 clips in all). The speaker waves an arm. A bump reaction (`reaction` in `octobotChirps.ts`) still comes first. `Taxis.companions` gives the chatting pairs. Tested in `tests/octobotBanter.test.ts`.
- Octobots avoid obstacles before reaching them: `physics/locomotion.ts` (`crawl`) feels 1.2 m and 2.4 m ahead along the heading (never past what it is heading for) and takes the gentlest clear turn, instead of only side-stepping once its next step hit a wall. Boat hulls are now solid to them (`hulled` in `physics/deck.ts`, read from `harbour.boats` at all five body probes), so swimmers go round the sampans. Tested in `tests/locomotion.test.ts`.
- Octobots avoid mopeds: each watches every moving moped's path 2.8 s ahead, and if one will pass within 2.4 m it dashes straight off the path (1.6× its pace, to whichever side it is already on; left of the rider if dead ahead), whatever it was doing (`physics/evasion.ts`, tested in `tests/evasion.test.ts`). Mopeds are also bodies it never overlaps (1 m radius). `excludedVolume.ts` now takes a radius per obstacle, and took over noticing bumps (`bumps`) from `taxis.ts`.
- "uwu I'm octopus!!" is heard as a giggle and "I'm octopus!" (re-recorded); new chirp "yay!!!", voiced (26 clips in all).
- Bumping an octobot gets one of "uwu I'm octopus!!", "ah!" (startled) or ":(" (a sad "owww…"), chosen per bump (`BUMPED` in `street/octobotChirps.ts`); 2 more clips, 25 in all. A bump is now the first touch after half a second apart (`contact` in `taxis.ts`), so staying pressed against one keeps the same reaction instead of re-rolling every frame.
- Octobots quote now and then: a quarter of their chirps on land are one of "born too late to explore the earth, born just in time to explore computers :>", "goodnight moonbeam" or "hey skybeam" (`QUOTES` in `street/octobotChirps.ts`), shown 7 s and voiced like the rest (3 more clips, 23 in all).
- Octobots speak in ElevenLabs voice `ocZQ262SsZb9RIxcQBOj`: each bubble is heard once as it opens, from where the octobot is (full level within 2 m, unheard past 20 m). Emoji and emoticons have spoken versions with eleven_v3 audio tags (🐙 → "[excited] octopus!", :) → a giggle, the bump → "[giggles] uwu, I'm octopus!!"); `street/octobotVoice.ts`. 20 clips recorded by `scripts/octovoice.ts` (`op run --env-file .env.op -- pnpm octovoice`) into `public/sounds/octobot/` (664 KB). New `chirps` cue in `acoustics/cues.ts`, played by `Soundscape.tsx` through the mixer.
- Octobots chirp: now and then one says a smiley, a heart or a cute emoji in a speech bubble (`:)`, `<3`, `^_^`, `🐙`, `💖`, `✨`, `(◕‿◕)` …; bubbles and waves while swimming), and greets whoever it starts following; walked into, it says "uwu I'm octopus!!" for 3.5 s (`taxis.ts` notes the bump before pushing them apart) (`street/octobotChirps.ts`, tested in `tests/octobotChirps.test.ts`). About one chance in 14 s, taken 45 % of the time, shown 2.8 s, staggered per octobot.
- Octobots collide: no octobot overlaps another, a pedestrian or the walker (on foot). After each step, overlapping octobots are pushed apart half each, and an octobot overlapping a person or the walker steps fully out of them; people do not give way, and no push goes into a wall (`physics/excludedVolume.ts`, tested in `tests/excludedVolume.test.ts`). Body radius 0.72 m, a little inside the soft arm tips.
- Octobots 3× bigger: 1.8 m across (`SCALE` 9). They keep 2 m between centres from whoever they follow, and the wall check probes 0.45 m round the body, not just its centre, so the arms stay out of planters.
- Octobots: 10 soft amphibious octopus robots after `src/octobot.py` (head, eight egg arms, two eyes, smile, four sensor windows; 3× the CAD size, 60 cm across). Each picks a person or another octobot within 18 m at random and follows 1.1–1.4 m behind for 30 s to 2 min, then picks again; alone it wanders (`physics/taxis.ts`, tested in `tests/taxis.test.ts`). They crawl on paving and decks (arms lifting in a wave) and swim at the waterline in the canal or the flooded street (arms pulsing down and back); walls, planters and trunks are gone round (`scene/Octobots.tsx`, body in `scene/octobotAnatomy.tsx`).
- Machinic garden in the mall's planters (paved street): solar ferns with photovoltaic fronds, glass bulb flowers on copper stalks, slowly turning brass and copper gear blossoms, and a copper pipe arch across every other planter, after `src/octopus-garden.html` (`street/machinicFlora.ts` placement, `scene/MachinicFlora.tsx` instanced drawing). Colours in `chroma/automata.ts`.
- White page fixed: `src/rendering/rendering.json` had been cut down to 7 of its 24 groups (and lost its "//" notes) just before commit 8f090ab, so `chain.ts` threw on `TUNING.palette.lutSize` at load and nothing mounted, in ink as well as v2. The missing groups were recovered from the bundled copy in the garden's Dec 5 walkv2 build and merged in, keeping every value the cut-down file held. That also clears about 100 of the typecheck errors in `src/rendering`.
- Tab title: "The Garden in the Machine 😇" (`index.html`).
- O'Neill cylinder sees further: the horizon is per habitat (`physics/horizon.ts` `HORIZONS`, swapped by `bend.ts` `inhabit()` beside the curvature). Torus unchanged (130–364 m, one row of copies along); O'Neill haze 280–560 m, so the far side overhead (≤ 400 m, the diameter) shows about three-fifths clear instead of being past the 364 m cut-off. Its straight mall gets two rows of copies each way along (`torus.ts` `images`/`steps` take `rows`; `scene/images.ts` `tile` reads `HORIZON.rows`), else a viewer near a cell end would see the street stop 360 m ahead.

- Help panel lists show bullet markers (accent-coloured discs); `help.css` had `list-style: none`.
- `scripts/deploy.ts`: `git --no-pager diff --stat`, so the deploy no longer stops in `less` waiting for `q` before it commits and pushes.

## 2026-12-07 — ink-v2: open water, floating gardens, giant lotus, bamboo footsteps

- Flooded street: half the shops' stall sampans cast off and trade on the main waterway, each with its own sign and keeper, in two lanes 2.9 m either side of the axis (inside the floating gardens), each keeping to its right at one speed per lane so none runs into the next; they heave gently. The other half stay moored at their walls. The stall parts moved to `scene/stallRigging.ts` (boat-frame parts tagged by boat), drawn by `scene/FleetBatch.tsx` (an instanced batch whose copies follow their boats every frame); `street/channels.ts` gained `lane()` and `STALL_LANES`; `Stall.underway`.
- Flooded street: the canal's two stone copings, and the people sitting on them, are gone; they lay on the flood water as two stripes. They show in the paved street only (`Banks` in `scene/Water.tsx`).
- Vendor sampan: 15 drones instead of 5. Eight more fly demonstration loops, out over the water either side and up to 3.4 m over the canopy, and two more sit on crates on the foredeck (`DISPLAYS` in `street/vendors.ts`).
- Flooded street keeps two walkways, one promenade along the shopfronts on either side (`boardwalk.ts` `shorefronts`, lanes past 21.5 m across), now 2.4 m wide. The crowd (`crowd(street, relief, paths)`) and mopeds keep to them. Deck heights are periodic along the cell (`boardwalkLevels.ts`), and lanes are decked again one cell ahead and behind, so a pedestrian folded across a torus seam stands on the same deck height.
- No planters or shrubs in the water: the flooded copy draws only trees (`inundation.mangroves`), standing in it; Greenery shows only in the paved copy.
- Open water (`street/lagoon.ts`): round floating gardens (raft of culms, soil bed, the street's shrubs, `scene/FloatingGardens.tsx`, walkable at −0.1 m) and giant lotus (`scene/GiantLotus.tsx`, two petal rings round a seed-pod seat on a wide pad). E within reach sits in one (`scene/lotusPerch.ts`, prompt `LotusPrompt.tsx`, salience rank 'perch'); E, WASD or Space stands up.
- Giant water plants, all procedural: Victoria pads, lotus leaves and flowers, seed pods, reeds (`street/aquaticFlora.ts`, `street/clearance.ts`, `scene/AquaticFlora.tsx`, `hydrophyteForms.ts`, `hydrophyteInstances.ts`, `padVenation.ts`; colours `chroma/hydrophytes.ts`), kept off the gardens and lotus.
- Bamboo footsteps: `Material` 'bamboo' for the decks, synthesised as a hollow culm knock with an occasional neighbouring rattle (`acoustics/culmStrike.ts` plan, `culmKnock.ts` playback). Tests: `lagoon`, `aquaticFlora`, `culmStrike`.

## 2026-12-07 — ink is the default on every visit; colours back in TypeScript

- Flooded street: the vendors' sampan no longer lies moored. Three of them, laden with components as Jensen's boat is with GPUs, sail the waterways at 0.9–1.6 m/s: `physics/cruise.ts` steps a boat along a channel network (a periodic main channel down the old canal, across the torus seams; side channels that open off it, which a passing boat turns into one time in three, runs to the dead end, comes about and leaves either way), easing the bow at most 0.6 rad/s so every change of channel is a turn. `street/channels.ts` holds the network; its side channels are empty until the waterway redesign under way says where they run. `scene/RoamingSampans.tsx` carries `VendorSampan`, which still rides its own swell. Tests: `tests/cruise.test.ts`.
- Hawkers hold only two poses: a ware held out level ('offer') or both arms at the sides ('idle'); 'hoist' (overhead) is gone, and its three vendors on the vendor sampan now hold their wares out. The body (shapes, arm poses, haircuts, and `parts()`, every piece of one figure as a list) moved from `vendorFigures.tsx` to `scene/hawkerAnatomy.ts`.
- Flooded street: every shop is a stall sampan moored along its own wall (`street/stalls.ts` places them; `scene/StallSampans.tsx` draws them): 6.2 m hull, canopy over the stern half, the shop's sign board on top, one keeper amidships facing the walkway in one of the two poses. Each boat tries gaps of 0.6–4.2 m from the wall and takes the first clear of the bamboo walkways and its neighbours. 80-odd boats, drawn as instanced batches per part (hull, wood, canopy, ware, four body shapes, one per sign). Storefronts show only in the paved street (`Shops` `trades`); building entrances stay in both. The stalls ride still (no bob).
- `chroma/palette.json` → TypeScript, so editors show swatches. `palette.ts`: the shared palettes (PALETTE, SPRING, METROPOLITAN, SUNSET, HILLSIDE, PIGMENT, LUT) as raw hex, importing nothing. Module groups by domain: environs, populace, protagonists, conveyances, artifacts, signage; they name shared colours (`SUNSET.goldenOlive`) via import, and keep borrowings from other module groups (e.g. `expression.ink`) as hex with the source in a comment. New `gamut.ts` gathers everything as CHROMA (hex-checked at load) and exports SKY, SKY_GRADIENT, BUILDINGS, PLANTS, GROUNDCOVER; it is apart from palette.ts so the domain files can import palette.ts without a cycle. 57 importers of CHROMA now import from gamut.ts. Resolved colours checked identical to the old JSON.
- `regime.ts`: the optics choice is kept in sessionStorage (per tab) rather than localStorage, and the old localStorage key is cleared at load. /walk and /walkv2 share the adiabatic.garden origin, so a v2 pick on either made every later visit open in v2 with the shader graph and pipeline window. v2 is still chosen with ◐ in developer mode or `?optics=v2`; ink never mounts ShaderGraph or Probe.
- Boats float 10 cm higher: `physics/deck.ts` `DRAFT` 0.15 → 0.05 m. The walker's deck height reads the same pose, so riders stay on the boards.
- Zipline cables get three discrete levels of detail (scene/Zipline.tsx), by the on-screen width of each span's nearest stretch: the 6 cm-radius tube from 2 device px, a one-pixel granite line (three.js Line, bent by the torus like any basic material) from 0.5 px, nothing below. The trolley shows only with the tube. Now in v2 too, which kept the tube at every distance. Roughly, at 1080p × 2 dpr: tube within ~90 m, line to ~370 m.
- The same levels per torus copy (the O'Neill-cylinder view). New `scene/girth.ts` holds the rule (`tier`, `focal`, `drawsAs`); a mesh or line tagged `userData.girth` (radius, m; `hairline: true` for the stroke) is judged in `cull.ts` `inView` by girth at the near side of its bent ball, not by `SPECK`. `images.ts` passes the drawing buffer's focal length. Zipline.tsx now switches tube/line with layers rather than `visible`, so the torus survey still finds both. Zipline masts are tagged too (no hairline). `InkPass.tsx` leaves hairlines out of the normal pass: traced, a one-pixel line gave the edge test a broken trail. Far copies' cables were dashed arcs across the sky; now faint continuous lines.
- O'Neill cylinder beacon: double click marks what the crosshair rests on (dashed vermilion ring, `scene/Beacon.tsx`); Space flies there (`physics/homing.ts` launch/home: eased arc along the offset as aimed, landing on the roof or paving at the mark; Space again drops out). The mark is found by `homing.ts` `sight`: step 1 m down the drawn sightline, `bend.ts` `unbend` each step (angle round the axis × R across, distance in from the ground circle as height; not a matrix, the roll is not linear), test against the highest surface there after `confine()` wraps it into the cell, then bisect. A first version intersected the bare ground cylinder only, so aiming at a tower marked the ground behind it and the flight landed elsewhere. The beacon keeps the aim unwrapped (`from`, `offset`) beside the wrapped `target` (ring, landing height): the cylinder is not symmetric about the viewer, so the nearest copy (`image()`) could lie the other way round from the one aimed at; only the steps walked between marking and Space go through `image()`. The march moved to `physics/sightline.ts` and returns the surface's normal: up on a roof or the ground, level off a wall (16 probes 0.4 m round the hit for open air); the ring lies on that surface (upright on a wall). The flight ends at the point aimed at, 0.6 m out from a wall, not on the roof: off a wall that is mid-air, and the walker's own gravity takes over. During the flight the gaze is steered (`homing.ts` steer) onto the mark as drawn from where the walker is, then eased level along the way flown over the last 30 %. Flights pass through buildings. `walker.ts`'s Terrain moved to `scene/terrain.ts` (re-exported) for the 200-line limit.
- Ink look: a zipline cable (and its trolley) is not drawn once its nearest stretch would be under 2 device pixels across (`LEGIBLE` in `scene/Zipline.tsx`), so far cables no longer break into dashes against the sky. Masts and signs stay. v2 is unchanged.
- Irresponsibility score floored at 0 (`street/irresponsibilityScore.ts`): time and good replies lower it only to 0, and a score saved below 0 loads as 0. Still uncapped above.
- Mangroves in the flooded street (ink-v2): `mangroves()` (`street/inundation.ts`) now turns every paved-street tree (banyan, camphor, orchid, orange, palm) into a new `mangrove` species, rooted at the water level, 5–7.5 m tall. Built in code, not downloaded (`scene/mangroveGeometry.ts`): a trunk on 18 arching stilt roots that sink below the surface, six limbs, and a low crown of 14 squashed lumps, as toon parts in the unit frame. `GreenerySpecies` instances them through its `BUILT` table in place of a model file (`FLORA.model` is now optional), so LOD and the ink pass work as for any tree. Colours `PLANTS.mangrove` (with a new `bark` field); collision crown in `physics/relief.ts`. The free CGTrader downloads were untextured crossed-billboard cards, so were not used. Test: `tests/mangrove.test.ts`.
- Delivery drones (ink, paved Huaqiangbei only): `physics/courier.ts` plans trips between stops (shop bays, set 2 m out from the wall, or a sampan's canopy roof, about one trip in four), at most 500 m apart (`RANGE`), and flies them as a function of the clock: 5 s on the stop, a climb to 20 m (`CRUISE`), a map-like staircase of alternating east/north legs about 60 m a pair (`zigzag`), each eased into its corner, then down onto where the stop is now (a sampan has drifted). `Dispatch` hands each of 8 drones its next trip from where the last ended. `scene/Couriers.tsx` draws them with the hawkers' `Quadcopter` at 2.5× (about 1.5 m) with a kraft parcel (`CHROMA.quadcopter.parcel`), leaning into each leg. `deck.ts` now exports `ROOF`. Tests: `tests/courier.test.ts`.
- Bumps are said aloud. Every crowd walker's new bump bubble (`OUTCRIES` 哎呀！/哎哟/看路啊… when the walker runs into them, and a reader's `APOLOGIES` after walking into someone) is emitted on a new `outcries` cue (`acoustics/cues.ts`) and spoken by the browser synthesiser (`acoustics/shout.ts`, now Mandarin or English by script, pitch per walker from `timbre()` in `street/outcry.ts`). Silent when muted and beyond 15 m (`OUTCRY` in `scene/Soundscape.tsx`). The recorded Viraj walker keeps his takes and does not say the Chinese lines. Feed reactions stay as text only.
- Ink look: buildings painted as a circuit board, `BUILDINGS_INK` in `chroma/environs.ts` — solder-mask green walls (one teal), copper/gold trace bands, black chip or white silkscreen roofs, all named palette colours. `scene/Buildings.tsx` picks it unless V2; v2 keeps `BUILDINGS`.
- Torus mode can be drawn as an O'Neill cylinder (developer panel, ◎ button beside ∞, remembered as `oneill`): the mall stays straight and the street rolls into a 200 m-radius tube across it, so the city climbs both sides and arches overhead. `physics/bend.ts` gains `HABITATS` and `inhabit()`; an along radius of 0 means straight, in `bend()` and the vertex shader alike. The 292 m tower is taller than the radius, so its top is held at the core. Worst stretch 1.005, inside cull.ts's 1.01 slack.
- **Ink-v2: the flooded street** (`?optics=ink-v2`, ≋ in developer mode; `FLOODED` in regime.ts). Ink look; water 0.6 m deep over the slab between the buildings and storefronts (`street/inundation.ts`, a slab-wide pit in `relief(street, true)`). Every crowd/moped lane becomes a 1.6 m bamboo walkway on stilts (`street/boardwalk.ts`, `scene/Boardwalks.tsx`): level stretches of 20–40 m at 0.15–1.4 m, joined by flights of 0.2 m risers, and steps on into the water at lane ends where clear (a jump reaches 0.9 m; the bed is −0.6). Crowd and mopeds are kept to the decks and lifted to them through a `Footing` (`physics/footing.ts`; Throng and Fleet take one, or a bare Relief as before). Physics setup moved from Scene.tsx to `scene/streetMechanics.ts`.
- Vendors' sampan (subagent): 11 m hull, woven canopy, seven invented cutout vendors with drones (four hovering), bench oscilloscopes and lithosteppers (`scene/VendorSampan.tsx` and helpers, `street/vendors.ts`, `chroma/flotilla.ts`). Moored on the old canal, clear of bridges and seams.
- With the torus on in ink-v2, the copies round the drum alternate boardwalk street / paved Huaqiangbei (`street/alternation.ts`, `scene/variants.ts`, `OnlyIn.tsx`): each copy's render shows one street's meshes and lifts figures only in flooded copies; crossing a seam across the mall (`seamsAcross` in torus.ts) swaps the walker into the other street and its relief.
- Alternation now runs along the mall instead of round the drum: the copies ahead and behind take turns, and walking past a seam ahead or behind swaps streets (`seamsAlong` replaces `seamsAcross` in torus.ts). Copies round the drum repeat the walker's own street.
- `tests/boardwalk.test.ts`: decks, stride-safe stairs end to end, wading, footing, mooring, alternation. Note: `tsc -p .` checks nothing (the root tsconfig has no files); use `pnpm typecheck`, which still reports pre-existing errors in src/rendering.

## 2026-12-05 — every rendering value in rendering.json, every colour in palette.json

- `src/chroma/palettes.ts` → `palette.json` (all colours, 913 lines with "//" notes) + `palette.ts` (typed door: `CHROMA`, the whole file resolved to hex, and the named palettes). A value is `#rrggbb` or `"GROUP.key"`, borrowing a colour named elsewhere; a bad reference throws at load. Each module that paints owns a group named after its file stem (crowdDemographics, salvage, jensen, glazing …); `water.ts` owns `water`, so `Water.tsx` uses `waterScene`.
- About 450 colour literals moved out of 63 files in src/street, src/scene, src/rendering, JensenLoader and Echogram. Alpha stays in code as a number (`rgba()` helper in scene/hardware.ts). Not moved: CSS colours, world.json.
- `rendering.json` gains groups hdri, firmament, scanTone, southPark, thinning, pixelRatioGovernor, relief, sward, foliage, surfaces, bark, skin, glazing, and keys in sky, shadow, reflection, water, leaf, palette. Values baked into a shader graph take effect on reload; the group notes say which.
- `tuning.ts`: `Tuning` is now `typeof rendering.json`, so a new group needs no TypeScript; the field docs moved to "//" keys in the JSON. `LEAF_LIGHT` moved from the palette to `rendering.json` `leaf.light` (light gains, not a colour). Both JSON imports carry `with { type: 'json' }` so the node tests can load them.
- Slight differences: the shop-light colour is now hex `#e8ecea` (≤0.003 linear from the old vector); `GRADE`, `RIPPLE.strength` and `REFLECTANCE.sky` start from rendering.json instead of dead defaults Pipeline.tsx overwrote each frame. pixelRatioGovernor reads rendering.json directly (not TUNING), so panel drafts reach it only after Save and reload.
- `scripts/ledger.ts` save limit 16 kB → 128 kB.

## 2026-12-05 — banyan leaves from LeafSet022

- New `scripts/ficusLeafScatter.ts` (`pnpm models:banyan`): downloads ambientCG LeafSet022 (1K), cuts its four healthy leaves out of the 3 × 2 atlas, and scatters 64 of them, freely rotated, into a 1024 px cluster with alpha. The cluster replaces the red-blob leaf texture inside `public/models/banyan.glb`, and a normal map is added (its xy turned with each leaf).
- `FLORA.banyan.redLeaves` removed: the leaves are green already. With a normal map, foliage.ts keeps the leaf relief and skips the sward (grassy) surface, as for the Pyrrosia hedge.

## 2026-12-06 — shadows, contact, occlusion and bounce edited in rendering.json

- rendering.json's `shadow`, `contact` (new), `occlusion` and `bounce` groups: each value has a `"//name"` comment beside it (plain JSON strings, kept by the panel's Save). The comments live there only; tuning.ts keeps the types.
- New values, read when the chain is built (an edit to rendering.json reloads the page): `shadow.on/mapSize/cascades/far` (Daylight.tsx), `occlusion.on/samples/thickness/resolution` (occlusion.ts), `bounce.on/slices/steps/resolution` (chain.ts). Defaults are what was hard-coded, so the frame is unchanged.
- `contact`: three's SSSNode, rays marched toward the sun through the depth buffer, multiplied with GTAO. Off by default; `distance/thickness/intensity/quality` follow TUNING each frame.
- `bounce.on: false` replaces the commented-out SSGI line in chain.ts. A pass switched off is left out of the graph, so it costs nothing.
- The sun is shared from `rendering/sunlight.ts`, because the chain is built before Daylight mounts.

## 2026-12-06 — tree contact shadow

- New `scene/Umbra.tsx` (v2 only, mounted in Greenery.tsx): an instanced, transparent black disc at the foot of every tree with a trunk, radius 0.2 × tree height, darkest (0.55) at the trunk with a squared falloff. Adds no light; sun shadows and GTAO are unchanged. GTAO could not draw it: a slim trunk blocks too little sky. Pitfalls met: reversed `smoothstep` edges are undefined in WGSL (came out 0); an `mrtNode` on the material stopped it drawing at all; soil height is below the paving (pavers 0.045, footway 0.06), so the disc is lifted 0.08 m.
- rendering.json occlusion: radius 1.5, strength 1.5 (this browser's saved panel draft, 0.75 / 0.45, still overrides them).

## 2026-12-06 — softer shadows, no new light

- `TUNING.shadow.intensity` (rendering.json 0.6; Rheostat Shadows → darkness): three's `shadow.intensity`, set on every CSM cascade in Daylight.tsx. Set to 0.6: shade keeps 40% of the sun instead of going black; no light is added.
- GTAO contact occlusion strength 0.9 → 0.35.

## 2026-12-06 — sun only

- Lighting cut to the sun (with its cascaded shadows) and GTAO contact shadow, for now. Commented out, with how to restore beside each: the HDRI sky fill (`scene.environment` and `environmentIntensity` in Daylight.tsx), SSGI bounce and SSR reflections (chain.ts). Untouched: the curtain wall's arcade reflection (its own envNode), leaf transmission of sunlight, emissive shop glow, haze. Shade now goes near black.

## 2026-12-06 — saner indirect light

- rendering.json: everything but the sun turned down so paints read as painted. HDRI fill 0.36 → 0.15, haze 0.28 → 0.15, SSGI bounce 10 → 2, SSR reflection 0.46 → 0.2. Sun, exposure and grade unchanged.

## 2026-12-06 — palm fronds

- `foliage.ts`: untextured leaf parts (the palm's fronds) take the `leaf` colour outright instead of at their own lightness, which turned a dark paint near white in the sun. A palm missing after a colour edit was most likely hot reload: it renders after a full reload.

## 2026-12-06 — spring plants

- `PLANTS` leaves, crowns and flowers back on SPRING (moss, fresh green, lawn, willow; cherry blossom and burgundy flowers; the orange keeps HILLSIDE.marigold). SPRING joins `PAINTED` so the LUT keeps those greens.

## 2026-12-06 — exposure

- Grade exposure 4 → 2.8 (rendering.json); the sky is unaffected.

## 2026-12-06 — hillside palette, leaf colours

- `HILLSIDE` (chroma/palettes.ts): twelve colours from a colorpalette.org card (lone tree on a hill at sunset). `PAINTED = { ...SUNSET, ...HILLSIDE }`.
- Plant leaves take a palette colour: `PlantColour.tint` / `Flora.tint` renamed `leaf`. `foliage.ts` no longer multiplies a wash (which could only darken); it gives green texels the leaf colour's hue at their own luminance, leaving flowers in atlases and red stalks alone, and reaches the palm's solid fronds by material name. Crowns of the far-off shapes match their leaves.

## 2026-12-06 — palm bark

- The palm's trunk takes ambientCG Bark014 (`barkPalm`, 1.2 m tile from its metadata, height kept; `pnpm pbr barkPalm`). `bark.ts` gains the kind (bump depth 1.5); `foliage.ts` now scans materials named Bark… or …trunk, since the palm's is `phoenix trunk` (no other model has a trunk-named material). Fronds, stalks and cap are untouched.

## 2026-12-05 — sunset palette

- `SUNSET` (chroma/palettes.ts): six DMC thread colours sampled from a StitchPalettes swatch card (dark violet 327, light shell pink 223, light orange spice 722, light autumn gold 3855, golden olive 832, very dark avocado 936).
- Everything but the sky takes it: `PAINTED = SUNSET` (the LUT; the sky is exempt), `SHADOW` dark violet, `HIGHLIGHT` light autumn gold, `BUILDINGS` walls gold/pink/orange with violet, avocado and olive trim, `PLANTS` crowns olive and avocado with pink and orange flowers, `GROUNDCOVER`. `SKY_GRADIENT`, `SKY` and `PIGMENT` unchanged.

## 2026-12-05 — colours in two files

- New `src/chroma/`: `palettes.ts` holds every world colour (PALETTE, SPRING, METROPOLITAN, PIGMENT, PAINTED, SHADOW/HIGHLIGHT; SKY_GRADIENT, SKY; BUILDINGS; PLANTS, GROUNDCOVER, LEAF_LIGHT); `lut.ts` holds the LUT maths. Removed `rendering/paletteLut.ts` and `rendering/pigment.ts`; SKY left `weather.ts`, the sky stops left `firmament.ts`, SCHEMES left `Buildings.tsx`, plant colours left `flora.ts` (now shapes, models and bark only). `tests/paletteLut.test.ts` → `tests/lut.test.ts`. No colour changed; `METROPOLITAN.hazeBlue` stored as `#94becf` (was `rgb(148, 190, 207)`, which the LUT's hex reader cannot parse).

## 2026-12-05 — plant colours in one file

- `src/scene/flora.ts` now holds every plant colour: `FLORA` (crown, accent, bloom, and a new per-species `tint` over the model's leaves), `GROUNDCOVER` (hedge, shrub bed, soil, far-tree trunk; from Greenery.tsx, GreenerySpecies.tsx) and `LEAF_LIGHT` (light through leaves; from translucency.ts). The banyan's hard-coded olive mute in foliage.ts became its `tint` (`#dae5bc`, same linear gains). No colour changed.

## 2026-12-05 — grass density falls off instead of switching

- Initial state: a whole planter bed switched from sparse (40 clumps/m²) to dense (2000/m²) in one frame when the camera came within 12 m; the bed's 150 k clumps were built in that frame and rebuilt on every return.
- Goal state: no visible edge between grass levels, no hitch when one turns on.
- Obstacle: per-bed granularity: the unit of switching and of work was a 20 m bed.
- Scale: `rendering/thinning.ts`: each dense clump shrinks to its root as camera distance goes 7 → 12 m, at its own hashed rank, so clumps leave one at a time. `scene/meadowLattice.ts`: dense grass in ~4 m tiles (~33 k clumps), built nearest first, one per frame, from 16 m out, hidden past 12 m, freed past 42 m. `Meadow.tsx` `NEAR`/`LEAVE` replaced by `FADE = { inner: 7, outer: 12 }`.

## 2026-12-05 — wider dense grass

- Initial state: planter beds switched to dense cut grass (2000 clumps/m²) only within 6 m of the camera; the sparse layer showed beyond.
- Goal state: the dense lawn reaches further, so the switch from dense to sparse happens further from the walker.
- Obstacle: each dense bed is ~100 k+ instances; a wider radius keeps more beds built at once.
- Scale: `Meadow.tsx` `NEAR` 6 → 12 m (`LEAVE` hysteresis unchanged at 4 m).

## 2026-12-05 — spring palette

- `METROPOLITAN` (paletteLut.ts): twelve colours of a city at golden hour (colorpalette.org). The LUT paints with SPRING + METROPOLITAN (`PAINTED`), so building colours are kept, not pulled to spring paints. Building schemes now all METROPOLITAN: walls limestone, taupe, mistBlue; bands duskBlue, asphaltBlack, harbourTeal, sunsetGold; roofs smokeGrey, charcoal, taupe, slateTeal. Glass wall unchanged.
- Buildings (`Buildings.tsx`): masonry walls are white render, new `plaster` surface (ambientCG Plaster002, `pnpm pbr plaster`), washed `#f1ebe0` so the LUT keeps them near-white (SPRING.sandstone itself was pulled to khaki); bands soilBrown, mossLush, designBrown, soyCocoa; roofs lawn, felt, freshGreen, willowGreen. Glass scheme unchanged.
- Curtain-wall glass reflects a covered arcade (`arcade.ts`, `public/hdri/arcade.exr`, ambientCG IndoorEnvironmentHDRI005 1K) instead of the sky; the LUT paints it with SPRING's new blues (steelBlue, eveningBlue, concreteShadow, concretePurple, parkingLotGray, coconut).
- GroundSubstance001 was tried for sandstone: ambientCG offers it only as .sbsar, which needs Substance tools to render.
- Building schemes (`Buildings.tsx`): the four masonry schemes take SPRING browns and greens (walls willowGreen, lawn, felt, soilBrown; bands soilBrown, lushGreen, barkBrown; roofs lawn, felt, freshGreen, willowGreen). The glass curtain-wall scheme is unchanged. Applies to ink optics too.
- The palette LUT paints with `SPRING` (paletteLut.ts) through one switch, `PAINTED`; set it back to `PALETTE` for the earlier look. Tests check whichever is `PAINTED`.

## 2026-12-05 — turquoise-to-flamingo sky

- v2 sky (`firmament.ts`) is its own gradient, no longer the ink optics' blue: `PALETTE.darkTurquoise` overhead (from ~60°), `PALETTE.turquoise`, `PALETTE.flamingo` below ~3–25°, read straight from `paletteLut.ts`. Ink's `SKY` is unchanged.
- Fixed: distant plants flickered against the sky. The sky was swapped in after TRAA from each frame's jittered depth, while edge history held the graded sky. `chain.ts` now tone-maps, applies the palette and swaps the sky first, then runs TRAA last on display colour.
- New `TUNING.sky.dome` (0.65; optics panel → Sky light → "sky brightness (seen)"): the sky skips the grade, so exposure cannot dim it; this does.

## 2026-12-05 — painted sky, lower sun

- Sun elevation 57° → 35° in `rendering.json` (longer, more directional shadows). A browser with an unsaved optics-panel draft keeps its own value until Revert.
- v2's SkyMesh (white under exposure 4, mauve-grey after the palette LUT) is replaced by `firmament.ts`: the ink optics' gradient (`SKY.horizon` → `SKY.zenith`, greyed by cloud cover). `chain.ts` shows depth-1 pixels (sky only) as painted, skipping grade, AgX and palette. Cloudy weather greys the dome; SkyMesh's clouds and sun disc are gone. The HDRI still lights the street.

## 2026-12-05 — deeper contact shadows

- Initial state: GTAO contact occlusion at strength 0.45; feet and kerbs read faintly on the pale paving.
- Goal state: a darker seam where walkers, kerbs and planters meet the ground.
- Obstacle: too much strength greys façades and corners as well as contacts.
- Scale: `rendering.json` `occlusion.strength` 0.45 → 0.9 (radius unchanged at 0.75 m); still live-adjustable in the Rheostat panel.

## 2026-12-05 — the palms from scene2.blend

- Initial state: the avenue's palms were Quaternius's Palm Tree 1 standing in for a royal palm (3 k triangles).
- Goal state: the Phoenix sylvestris palms placed in `blender/scene2.blend` by `palms.py`, in the page.
- Obstacle: each source tree is ~370–405 k triangles; every palm instance draws a copy.
- Scale: `blender/palmGlb.py` takes the tallest variant (Small04), decimates to 8 k triangles (material seams kept), and `public/models/palm.glb` is 347 kB after weld + quantize (was 76 kB).
- `flora.ts` / `relief.ts`: palm trunk 0.8 → 0.41, spread 0.2 → 0.36 of height (fronds droop low and wide); crown ball colour darker green. `species.ts`: 银海枣 Silver date palm. Heights stay in world.json (7 palms, as placed).

## 2026-12-05 — photoreal opens clean

- In photoreal (`?optics=photoreal`/v2) the sound panels and the V2 optics panel are hidden by default; developer mode switches them (**Audioscape**, new **Optics panel**). The audioscape choice is remembered per optics (`audioscape:photoreal`), so an old 'on' does not carry over.
- Developer mode's optics switch now reads **◐ Photoreal** / **◐ Ink**.
- The cash/score block and the Shader graph (G) / Pipeline window / Close buttons take the Help (H) button's look: faint accent wash, accent outline, light text, Ubuntu.
- `src/usePersisted.ts` replaces App.tsx's per-switch localStorage effects.

## 2026-12-05 — no held item in the corner

- Removed the walker's hand and held item from the bottom-right corner: `src/activeItem.tsx`, `src/activeItem.css` and `src/scene/Viewmodel.tsx` (its 3D models, used nowhere else). `hand.ts` stays: 1–8 and the wheel still pick the slot that is sold or taken apart.

## 2026-12-05 — the whole scene as a .blend

- Initial state: Blender saw only world.json's placed things as boxes, arrows and plant models (`pnpm world:blend`); grass, buildings' faces, shops and people existed only in the page.
- Goal state: a picture of everything the page draws, in Blender.
- Obstacle: node materials do not export (scanned surfaces leave their albedo and tiling in `material.userData.scan`); Blender makes an object per instance, so instances are baked into one mesh each; far plants are balls unless plant detail is 2; `Near` groups are hidden by distance (now marked `userData.near` and taken anyway).
- Scale: 2,970 meshes, 3.47 M triangles, 251 MB .glb, 166 MB .blend; export ≈ 1 min, import 16 s.
- `__exportScene()` (dev console, `src/scene/SceneGltfExport.tsx`, `sceneGltf.ts`) → POST `/__scene` (`scripts/sceneGlb.ts`) → `blender/scene.glb`; `pnpm scene:blend [name]` → `blender/<name>.blend`.
- Paving, marble rims and bed soil carry their scans too: `userData.scan` holds the lay (`repeat`, `planar` frame, or `triplanar` span) and the exporter writes it into the baked UVs; a paving scan's gain rides as a material extra, multiplied in by `sceneBlend.py` (glTF caps a colour factor at 1).
- `pnpm scene:blend` over a .blend it made replaces only what it imported (objects tagged `sceneGltf`): a camera or lights added in Blender stay.
- `pnpm world:blend` and `world:read` take an optional file name (`world2` → `blender/world2.blend`).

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

## 2026-12-03 — Guzey's haircut

- Guzey's hair is now the close `crop` rather than the longer `parted` model.

## 2026-12-03 — Remembered location

- While walking, the position and view direction are saved to the browser every minute and when
  the page is left or reloaded (`physics/waypoint.ts`). Entering walk mode starts there; a saved
  place outside the 500 m × 500 m slab is ignored. Reloading while walking reopens in walk mode.
- Height is not saved: someone who was flying comes back on the ground below.

## 2026-12-03 — Torus without seams along the mall

- The repeating cell is now 360 m of the mall, aligned with its axis and as wide as the map
  (`cellOf` in `physics/torus.ts`), instead of the whole 500 m square. 360 m is a multiple of the
  30 m planter spacing, the 90 m tree-species cycle and the paving's 2.4 m grid, so planters,
  avenue, paving bands and canal carry on across the seams; the cell starts 36 m in, clear of
  the cut-off buildings at the map's north edge.
- Every render on the torus is clipped to the cell (`walls`, renderer clipping planes), so the
  copies meet edge to edge instead of overlapping.
- The walker wraps in the cell's frame; footstep speed is measured before wrapping.
- `scene/keyboard.ts` takes the key helpers out of `WalkControls.tsx`.
- `tests/torus.test.ts`: 6 tests against the real street's cell.

## 2026-12-03 — Domain crossings and a sound readout

- Each surface is a domain. Moving within one steps at 110 bpm; crossing into another sounds
  the new one once, immediately (a plunge for water), then a full stride passes before the next.
  A jump that lands in the domain it left is not a crossing.
- `Readout.tsx` prints the sound model under the HUD in Walk mode: domain, speed, cadence, last
  cue with a running count, leaves gain and audio state (`acoustics/telemetry.ts`).
- `acoustics/footfall.ts` takes the per-frame sound logic out of `WalkControls.tsx`.
- Removed a stray `dddd` line from `Water.tsx` that stopped the app loading.

## 2026-12-03 — Jensen speaks

- Jensen, at the bow of his boat, says one of eight of his well-known lines
  every so often (`street/monologue.ts`), with a speech bubble and a talking
  mouth, as the lakeside pair have.
- Scripts share `street/timeline.ts`; `street/voice.ts` (`said`) answers for
  every speaker, so `Speech` and `Articulation` serve anyone.

## 2026-12-03 — Recorded steps and splashes; no ambience

- Walking cadence 130 steps a minute (was 110).
- Removed the rustling leaves, the sound field (`field.ts`) and its tests: the only sounds
  left are the walker's own.
- Pavement steps (stone, concrete, asphalt) replay four takes cut from a CC0 recording of
  footsteps on concrete slabs; splashes replay four takes from a public-domain recording.
  `acoustics/bank.ts` picks a different take each time and varies its speed by ±6 %.
  A wading stride is a quiet take cut to 0.5 s; a plunge plays whole, louder and lower with
  strength. Planks, grass and leaves are still synthesised. The synthesised splash is gone.
- `leaves.mp3` and `water.mp3` are no longer played but remain in `public/sounds`.

## 2026-12-03 — Finnegans Wake, Jensen's leather

- Yudhister holds Finnegans Wake in his left hand: a smaller green book with a
  hand-lettered cover and a wavy "riverrun" line. Both his books share `Book`.
- Jensen's jacket and sleeves are pebbled black leather, from ambientCG
  Leather 031 (CC0). The colour map is greyed and contrast-stretched so the
  jacket colour tints it, and the normal map breaks the cel bands into grain.
  `Paint` takes a `normalMap`, and `textures.ts` loads photo tiles (`photo`).

## 2026-12-03 — Spawn on the lake shore

- A first visit to walk mode starts on the east shore of the lake, about 6 m south of Alexey and
  Yudhister, looking north along the bank (was the south end of the mall). A remembered location
  still takes precedence.

## 2026-12-03 — Climbing trees

- Face a tree trunk and hold W to climb it (1.4 m/s). S climbs down (2.2 m/s),
  and with neither held you cling (`physics/climb.ts`, `Relief.grip`).
- Trees whose crown clears a walker's head (banyan, camphor, orchid, palm)
  have a floor of boughs in the lower crown: 0.6 of the crown radius up, 0.8
  of it wide. Their trunks end there, so a climb comes out among the leaves.
  Orange trees are climbed to their top.
- Solids can overhang (`Solid.bottom`): a crown is a wall only between your
  feet and the top of your head, so you can still walk beneath it.
- Trunks are now `wood` underfoot; the boughs are `foliage`.
- Mouse-drag look moved to `scene/dragLook.ts`, which brings `WalkControls`
  back under the 200-line limit. `tests/climb.test.ts`: 4 tests.

## 2026-12-03 — Headwear and Yudkowsky

- `Look.headwear` and `scene/Headwear.tsx`: hijab (a shell with a face opening, and a shawl on
  the shoulders), turban (a bulb with two crossing bands), keffiyeh (white cloth over the crown
  falling to the shoulders, under a doubled black cord) and yarmulke (a cap on the hair).
  All but the yarmulke replace the hair. They turn with the head.
- Eight pedestrians wear one, set by index in `crowd.ts` so nobody else's looks changed:
  two yarmulkes, two turbans, two hijabs, two keffiyehs.
- `Yudkowsky.tsx`: a third sitter on the lake's edge (a third seat in `water.ts`) in a black
  wide-brimmed hat, black coat over a white shirt, beard and sidelocks.
- `Paint` takes `doubleSided` for open cloth.
- Jensen gains a ninth line: "My friend, do you have sufficient VRAM?"

## 2026-12-03 — Jensen's boat, jacket and nod

- `Cargo.tsx` fills the lake boat: three server cabinets under the canopy (fronts drawn on a
  canvas in `hardware.ts`, status lights that flicker), graphics cards stacked at the stern,
  bow and on 

, circuit boards leaning on the cabinets and lying on the roof.
- The jacket uses `Leather.tsx`, a lit glossy material instead of flat cel paint, in a lighter
  charcoal with the grain drawn about twice as large and its relief deepened; wider lapels,
  a ribbed hem and slanted pocket zips added.
- `Nod.tsx`: his head dips twice when the viewer comes within 9 m; leaving past 12 m re-arms it.

## 2026-12-03 — Leaf outlines follow the curved torus

- The material that stands in for leaf cards in the ink pass's normal buffer was a hand-written
  shader, which `curvature.ts` skips, so on the curved torus the outlines of modelled trees would
  have been drawn where the trees stood before bending (about 10 m off at 80 m). It is now built
  on a stock material and bends with everything else. Not checked in a browser.

## 2026-12-03 — Flat-style leather; hat over the hair

- Jensen's jacket moved to `Jacket.tsx` and no longer uses a photographed grain or a glossy
  material (`Leather.tsx` removed, leather textures no longer loaded). It is flat black with
  unlit, hard-edged streaks of shine on the chest, shoulders and sleeves, plus epaulettes with
  snaps, cuff seams and a belt buckle: how a flat cartoon shows glossy leather.
- Yudkowsky's hair is cropped (`crop`) and his hat is wider, oval and pulled down over the
  crown, so no hair stands above the brim; it shows below it at the back.

## 2026-12-03 — Faster LOD 2

- The six plant models went from 11.4 MB to 1.2 MB (`scripts/slim.ts`,
  `pnpm models:slim`, glTF-Transform + sharp, dev-only). Normal, occlusion and
  roughness maps are removed (about 5.5 MB the toon paint never read). Bark is
  shrunk to 256 px and leaves to 512 px as WebP (EXT_texture_webp). Vertices
  are quantized (KHR_mesh_quantization). three.js reads both natively.
- Bounds match the originals to within 0.002%. Checked in Chrome: every model
  loads and renders; see `examples/lod2-slim.png`.

## 2026-12-03 — Recorded grass and bushes

- Walking on a planter lawn replays four takes of a CC0 recording of boots on grass; walking
  on hedge tops and tree crowns replays four 0.45 s bursts cut from a CC0 recording of walking
  through dry bushes. Both replace the synthesised sounds; only planks are synthesised now.

## 2026-12-03 — Jensen watches you

- Jensen's head tracks the player within 15 m of him (`Gaze` with
  `mode="track"` and the new `range` prop). It wraps his `Nod`, so a greeting
  nod dips towards you rather than straight ahead.

## 2026-12-03 — Reflective black jacket

- Removed the grey highlight shapes from Jensen's jacket. The hide is now near-black
  (`#08080a`) `meshPhysicalMaterial` with a full clear coat, reflecting `reflection.ts`: a
  canvas-painted panorama that is dark all round with two light panels and a sun. A bright sky
  all round was tried first and turned the jacket silver.
- Body and belt have 28 sides so the reflection is smooth and the two no longer intersect.

## 2026-12-03 — Curved torus: seams, bubbles, culling

- The torus street is drawn bent (320 m along the mall, 640 m across), with large meshes refined
  to 6 m triangles so the ground bends; that work had no entry here.
- Seams: copies were cut by the renderer's clipping planes, which act where a surface is drawn.
  Bending draws far things nearer, so each copy stopped short of its neighbour: a strip about 6 m
  wide at 250 m across, wider along the mall. Curved materials now cut in the fragment shader by
  where the surface is on the flat street.
- A neighbouring copy was skipped when the flat cell was off screen, though its bent shape could
  reach into view. The test now uses a box round the bent cell (`bentBox` in `images.ts`).
- Speech bubbles' ink material is built on a stock material, so bubbles bend with their speakers.
- The bend's sum lives in `physics/bend.ts` with four tests; the shader repeats it.
- Still open: three.js culls each mesh by its flat position, so small things can drop out near
  the top of the screen when looking steeply down. Nothing here was checked in a browser.

## 2026-12-03 — Torus curved inwards

- The bend is inverted: the viewer stands inside the torus, so the street climbs away and curls
  overhead into the haze, as in Inception, instead of falling over a horizon. Same radii (320 m
  along, 640 m across); the tallest tower (292 m) stops short of the axis, and anything taller is
  held 5 m from it rather than turning inside out.
- Per-mesh frustum culling is off while the world is bent and back on when it is flat: it tests
  flat positions, and the bend lifts distant people and trees into view. Whole copies of the cell
  are still skipped when their bent box is off screen.
- Not checked in a browser.

## 2026-12-03 — Phones

- Half the crowd is on their phones (`Look.phone`, assigned by position in
  `crowd.ts`: exactly 15 of 30, spread across the origin groups). Nine are
  reading, with the phone held out below the chin and the head bowed (`Gaze`
  `bow`). Six are on calls, with the phone at the ear inside the head's pivot.
- `Phone.tsx` draws the raised right arm, the mitten hand and a 0.32 m phone
  gripped at its lower end. A life-size phone would vanish in the 17 cm hand.
- People on their phones don't glance at you, but a bump still makes them look up.

## 2026-12-03 — Published at adiabatic.garden/walk

- Built with `pnpm exec vite build --base=/walk/` and copied to `../garden/walk/`, which the garden
  site passes through; pushing that repo deploys it.
- Sound clips and the favicon were addressed from the site root and would have been missing under
  `/walk/`; they now follow the base path like the models and textures.

## 2026-12-03 — Gliding on the torus

- On the torus, double-tap Space spreads a wing (`physics/aerofoil.ts`): a point mass under
  L = ½ρV²S·C_L and D = ½ρV²S·(C_D0 + k·C_L²), integrated in wind axes at 240 Hz substeps.
  Stall speed 16 m/s sits between the walk (6) and the run (24), so only a run takes off.
- Pitch follows the gaze (angle of attack = pitch + 0.1 rad incidence − path angle); heading
  follows by a coordinated bank; S is the airbrake; a second double tap folds the wing.
- `physics/flight.ts` moves the glide through the relief and crowd, takes speed on walls,
  lands on any floor. The readout shows airspeed, α, bank, load factor, L/D and frame time.
- `tests/aerofoil.test.ts`: walk launch hops < 1.5 s; run launch climbs > 5 m, > 6 s, > 120 m;
  steady L/D 10–16; airbrake steepens; turns follow the gaze; < 50 µs per frame.

## 2026-12-03 — Glide from the air

- On the torus, a double tap of Space in the air (hovering, falling, on a trunk) now spreads the
  wing instead of dropping; gliding, it folds the wing and you fall. From the ground a walk's
  double tap is still powered flight and a run's is a take-off (`flight.ts` `wingTap`).
- The wing is pitch-stable: angle of attack is capped at the stall, so a wing spread at zero
  airspeed noses over, dives about 40 m and recovers into a glide rather than falling stalled.
- `tests/wingtap.test.ts`: the four cases, and a 60 m hover glides > 15 s.

## 2026-12-03 — Ziplines between roofs

- `street/ropeway.ts`: one building in ten (seeded) strings a cable to a lower roof 40–320 m
  away at a mean grade of 6–60 %, over the roofs between with 9 m to spare; no roof holds two
  masts; masts stay inside the torus's cell. On this map: four cables, 43 m to 229 m.
- `physics/trolley.ts`: a point mass on the cable under gravity, rolling resistance, air drag,
  a hand brake (S) and a spring arrester at the low mast. E clips on within 1.6 m of raised
  hands and lets go; Space also lets go.
- `scene/Ropeway.tsx` draws cable, masts and a trolley that follows the rider. The walk
  camera's resume-and-save effect moved to `scene/resume.ts` to keep WalkControls under 200 lines.
- `tests/ropeway.test.ts`: count, distinct roofs, monotone descent, clearance, every ride
  arrives at about 2 m/s, the brake holds, < 50 µs per frame.

## 2026-12-03 — Torus on by default, with a horizon

- The torus is on in Walk mode unless switched off, and the choice is remembered.
- Nothing past 364 m (as drawn, round the bend) is rendered; things dissolve from 130 m into the
  sky itself rather than a flat horizon colour (`physics/horizon.ts`, a sky-only target in
  `InkPass.tsx`, a far cut in `curvature.ts`). `haze.ts` is gone. The reach was 470 m.
- Per-mesh culling is back while bent (`cull.ts`): a ball round each mesh is bent with it and
  tested against the frustum, the horizon, and a three-pixel size limit. The decision is made
  once per copy per frame and serves both the paint and the normal pass.
- The shadow map is rendered on its own, once, before the copies, so culling the picture does not
  remove shadows of things behind you; casters under half a shadow texel are left out.
- Plant detail ranges on the torus are 60 m and 150 m (80 m and 240 m flat).
- `Paint` shares one material per distinct paint instead of making one per mesh.
- The Walk readout gained a `drawn` line: renders per pass, draw calls, triangles, submit time.
- Measured in Chrome on an Apple M3, 1689 × 865 at 2.2×, standing on the mall: torus went from
  88 ms a frame (2503 calls, 8.0 M triangles) to about 61 ms (1323 calls, 6.7 M); flat mode was
  38 to 53 ms over the same session, while other work was changing the scene, so read the figures
  as rough. Neither mode reaches 60 fps at this size.

## 2026-12-03 — Help button

- The top-right "Hide/Show text" toggle is now "Help (H)". The HUD (views, detail, weather, sound
  and torus, controls text, debug readout) is closed by default and opens as a black panel at
  30 % transparency with square corners. Its open/closed state is remembered under `help`.

## 2026-12-03 — A quarter of roofs, and executives on the lines

- Share raised from 10 % to 25 %: ten cables. A roof still launches one cable but may now
  receive several. A cable's own buildings block it only at their top decks, which lets the
  292 m 赛格广场 launch a 276 m line. Hand brake raised to 0.8 so it holds on the steepest cable.
- Five executives in white shirts and ties ride the lines (`physics/commute.ts`,
  `street/executives.ts`, `scene/Executives.tsx`); `Cutout` gained a `hanging` pose.
- Checked in a headless browser: clip-on prompt, a ride across the mall, an executive passing
  (`examples/zipline-*.png`).

## 2026-12-03 — "Swing by anytime!"

- A sign beside each zipline's launch mast (`scene/invitation.ts`, mounted in `Ropeway.tsx`):
  a cartoon executive hanging from the trolley bar with a speech bubble, and "E to clip on".
  Unlit, like the shop boards. E was already the key that clips on and lets go.

## 2026-12-03 — Five rooftop shacks

- The five salvage shacks of old electronics are in the scene: `Shacks` mounted in `Scene.tsx`,
  their walls, lintel, roof, floor and fittings added to the relief (`furniture` in
  `physics/enclosure.ts`), and `Occupancy.tsx` sets `ambience.enclosed` so steps take on the tin
  room's reverb inside. Placement keeps off masts, the solar-row sites and the torus seams.
- `scene/Stock.tsx` (was imported but missing) and `scene/shelving.ts`: four shelf tiers on the
  back wall, one line of each trader's stock per tier, labelled; screens as CRT casings with
  glass, boards as textured slabs racked three deep, everything else as cartons in the
  trader's colour. A spare line or a set on test stands on the bench. About nine draw calls
  for all five shacks.
- Fixed: shack spots were shuffled with a random sort comparator, which draws a different
  number of random values per engine, so Node and Chrome placed the shacks differently.
  Now a Fisher–Yates shuffle.
- Fixed: roofs are drawn with a 0.9 m cap slab, but walkers, masts and cables stood at the bare
  building height, 0.9 m inside it. `massing.ts` now exports `CAP` and `surface(building)`;
  relief, ropeway masts and decks (so the solar rows and executives' landings too) and the
  shacks use it.
- `Executives.tsx` caught up with `commute()`'s new signature (all staff at once, with a
  random source), which had left the page blank: hanging while riding or gliding, standing
  on a roof, hidden indoors. `ropeway.test.ts` checks that every executive lands.
- `Substation`'s parameter properties rewritten as fields (`erasableSyntaxOnly`).
- `tests/shacks.test.ts`: five shacks on five roofs, clear of masts and rows, open doorway.
- Screenshots: `examples/shack-door.png`, `examples/shack-phones.png`.

## 2026-12-03 — The executives' Markov chain, seen and tested

- `street/routine.ts` gained `occupancy()`: the long-run share of *time* at each activity
  (πᵢ·hᵢ normalised), alongside `stationary()`, which counts transitions. The stationary
  distribution over ride, roof, chat, office, glide is exactly 7 : 7 : 3 : 14 : 2 out of 33.
- `tests/routine.test.ts`: rows sum to 1, `next()` draws each transition with its probability,
  π = πP and equals the hand-solved 7 : 7 : 3 : 14 : 2 / 33, time shares, and every chat or call
  fits in its 60 s dwell.
- Gliding executives now hang under a drawn wing (`scene/Glider.tsx`, 10.5 m², against
  aerofoil.ts's 10 m²), not under nothing.
- Roof chats and calls are shown: a bubble per line from `watercooler.spoken()` (until now
  unused), and a phone at the ear on a call (a third mounted pose, hidden otherwise).
- A chat's minute and lines start when the two colleagues meet, not while one is still
  walking up to 30 m across the roof (`physics/commute.ts`).
- `Shout` takes a `line()` getter instead of a scooter `Heckle`, so executives can use it too.

## 2026-12-03 — Electric scooters

- Nine helmeted riders on kick scooters weave along the crowd's lanes (`swerve.ts`, `fleet.ts`,
  `Scooters.tsx`). Each one that reaches the end of its lane is replaced on a random lane, so the stream never stops.
- A scooter whose lane passes within 1.3 m of the walker in the next 2.5 s honks twice
  (`horn.ts`) and its rider shouts in Mandarin with English in the bubble (`Shout.tsx`, `shout.ts`). Once per approach.
- A hit stops the scooter for 0.9 s, the rider complains, and the view wobbles for 1 s
  (`jolt.ts`, `Shake.tsx`). WalkControls is untouched; scooters do not block the walker.
- `cues.ts` gains an `alarms` channel; `crowd.ts` exports `routes`; bubble drawing moved to `bubble.ts`.
- `tests/swerve.test.ts`. Screenshot: `examples/scooter-warning.png`.

## 2026-12-03 — No black trails on the river (torus)

- Cause: the basin walls are an inside-out extrusion whose lid (the cap at paving level) faces
  down and was never meant to be seen. Its triangles are long slivers with nearly collinear
  corners. On the torus each corner is bent on its own, which turned some slivers over to face up,
  and they showed through the water as streaks of downward normals that the ink pass traced as
  dotted black lines.
- `Water.tsx` drops the lid (`uncapped`). The basin floor and walls are unchanged.
- Removed the earlier `folds` gate ("lopsided" depth steps) from `ink.glsl.ts` and `InkPass.tsx`:
  with the lid gone it made no visible difference, and it weakened depth lines across the whole torus.

## 2026-12-03 — Stealing Jensen's GPU

- Within 4 m of Jensen's card, "Steal Jensen's GPU (G)" is offered. Taken, the
  card leaves his hand for good and he says only "I wish upon you ample doses of
  pain and suffering.", on repeat (`street/custody.ts`, `voice.ts`, `Jensen.tsx`).
- Within 4 m of any shop window (not a building entrance) with a card on hand,
  "Resell the GPU for ¥9,800 (R)" is offered (`scene/Fence.tsx`).
- I opens the inventory, top right: cards on hand and cash (`src/Pockets.tsx`).
- `tests/custody.test.ts`.

## 2026-12-03 — No outcome line after the phone remark

- `Retort.tsx` no longer prints how the phone user took the remark ("They laugh it off and start
  chatting −3"): their reply shows over their head, and the cost in the irresponsibility score.
  The `summary` field in `retort.ts` and the `.retort .answer` style went with it.

## 2026-12-03 — A louder scooter horn

- The scooter horn is now AmishRob's CC0 small car horn honking twice (`horn-1.wav`) in place of
  the faint e-bike beep, plus two more takes picked at random: etcd_09's car horn honked twice
  (`horn-2.wav`, CC BY 3.0, credited in `public/sounds/SOURCES.md`) and craigsmith's vintage
  "beep beep" (`horn-3.wav`, CC0).
- `horn.ts`: peak gain 0.4 → 0.9, and the full-volume radius 3 m → 8 m, so a warning from 14 m
  plays at about half volume instead of 9 %.

## 2026-12-03 — "You climbed the tree. +6"

- Climbing a tree shows "You climbed the tree. +6" at the bottom centre for 3 s (`Notice.tsx`),
  from a `notice` the ledger now keeps beside the score (`street/conduct.ts`).

## 2026-12-03 — "You fell off the tree. Skill issue."

- After "You climbed the tree.", a free fall of 2 m or more while up a tree (letting go of the
  trunk partway up, or walking off the boughs) lands with the notice "You fell off the tree.
  Skill issue." and +1 on the irresponsibility score (`Ledger.fell`, `FALL`).
- Not a fall: climbing down the trunk, hopping on the boughs, a drop off a planter, gliding off on
  the wing or riding a zipline away.
- `physics/tumble.ts` watches the walker each frame (called from `WalkControls.tsx`);
  `Conscience.tsx` charges each fall. `tests/tumble.test.ts`: 6 tests, driving the real climb and
  gravity.

## 2026-12-03 — Civic loudspeaker post

- A red civic-responsibility board (文明华强北 · 平安你我他) on the lake shore, with a pole carrying
  two horn loudspeakers (`street/civic.ts`, `scene/Loudspeaker.tsx`, `scene/proclamation.ts`).
  It is a solid the walker cannot pass through, placed clear of every crowd and scooter lane.
- The loudspeakers play bodawei's CC0 recording of Huaqiangbei's public security announcement
  (`public/sounds/psa.mp3`) every five minutes, level and pan following the walker
  (`acoustics/airtime.ts`, `acoustics/broadcast.ts`; `Mixer.announce`, called from Soundscape).
- `tests/airtime.test.ts`. Screenshot: `examples/civic-post.png`.

## 2026-12-03 — More TikTok music: disco, and three Chinese pop styles

- The phone songs move to `acoustics/songbook.ts` (plain data; `SONGS` in `street/vigil.ts` is
  its length, now 8). `pop.ts` gained disco voices: octave-bouncing bass, open hats on the
  offbeat, claps, a pumping pad, and flute (dizi-like, with vibrato) and pluck (guzheng-like,
  pressed up into pitch) leads. The five chart loops are now more disco.
- Three new originals in Chinese pop styles: 广场舞 disco (132 bpm, gong-mode flute), a Mandopop
  disco on the Royal Road progression (王道进行) with a plucked hook, and 抖音-style electro
  (minor, pumping pad, saw riff). No melody copies a real song.
- Checked in Chrome: all eight render 5 s of continuous sound at one normalised level.
- Not done: CC0 recordings from OpenGameArt (Funky House, Disco Bits, Funked Up) were approved
  for download, but the download was blocked by this session's permission check.
- The board is pared down to two slogans with their English, 文明华强北 (Civilised Huaqiangbei)
  and 平安你我他 (Safety for you, me and everyone), over a smiling family of four holding hands,
  drawn on the canvas. Screenshot: `examples/civic-board.png`.

## 2026-12-03 — The Chinese bangers play more often

- Songs now carry a `weight` (`acoustics/songbook.ts`); 广场舞, 王道 and 抖音 weigh 3, the five
  generic chart/disco loops 1. `choose(u)` picks by weight, so the three Chinese songs play about
  9 clips in 14 (64 %) instead of 3 in 8 (38 %), on walkers' phones (`street/scroll.ts`) and on
  the rooftop guards' (`street/vigil.ts`).
- `tests/songbook.test.ts`: the weights hold for a draw, for walkers scrolling, and for guards.
- The family is now five (a grandmother joins) and drawn in warm brown instead of red.

## 2026-12-03 — Cicadas in the trees, crickets in the shrubs

- Near the planting the insects sing. Cicadas sit in the avenue trees' crowns (0.7 of height),
  full level within 4 m and gone by 35 m, louder under a row of trees. Crickets sit along the
  whole length of each planter bed and in the kumquat pots, full level within 1.5 m and gone by
  12 m. Each chorus is panned toward its side.
- `acoustics/chorus.ts` (pure: `singers(planting)`, `chorus(...)` → level and pan, summed and
  capped), `acoustics/insects.ts` (two looped layers through gain and stereo panner, one take
  drawn at random per visit), `Mixer.chorus()`, Soundscape (now given `street`). `image()` in
  `physics/torus.ts`: the minimum-image offset as a vector. `tests/chorus.test.ts`.
- Recordings: four CC0 Freesound previews (two cicadas, two crickets) and the user's Pixabay
  cicada, cut to seamless 6 s mono loops; credited in `public/sounds/SOURCES.md`. Checked in
  Chrome: the loops decode and join cleanly; a render panned right is right-only.

## 2026-12-03 — Things to do, in the help panel

- In Walk mode the help panel lists things to do, ordered by what they add to the irresponsibility
  score: climb a tree +6, run into people +5, run into scooters +5, tell someone to stop
  scrolling −3 to +5 (by how they take it), then the unscored ones (find a rooftop shack, swing
  by the offices on a zipline, steal and resell Jensen's GPU), and the 5 a minute that time takes
  off. The scores are read from the ledger's and retort's constants, so they cannot drift.
  `src/Deeds.tsx`, `src/deeds.css`; one mount in `App.tsx`.

## 2026-12-03 — Jensen's GPU manifests again

- After the walker steals Jensen's card, his hand is empty for 2 s, then a new card grows into it
  over 0.8 s, spinning twice and swelling slightly past full size before it settles
  (`manifested` in `street/custody.ts`, `Jensen.tsx`). Once whole it can be stolen again, so
  theft is no longer one-shot; he keeps cursing from the latest theft.
- `tests/custody.test.ts`: no taking from an empty hand; a new card can be taken once whole.

## 2026-12-03 — Yudkowsky's hair outside his head

- His beard was a ball with its back half buried in the jaw and its top cutting
  across the mouth. It is now shrink-wrapped (`scene/beard.ts`): every vertex
  that would sink into the head is pushed out radially to 1.02× the skin, so it
  hugs the chin and jaw, and it sits under the mouth so the mouth shows.
- The sidelock geometry moved to `beard.ts` too. `tests/beard.test.ts` checks that
  no beard vertex and no point of either sidelock is inside the head ellipsoid.
  The cropped hair was already outside (1.07× the head).

## 2026-12-03 — TikTok clips play the Spotify playlist

- `acoustics/catalogue.ts`: the 40 tracks of Spotify playlist 2jiP9YAYCMEQJLhnxmO2ZW (ids,
  titles, artists, lengths, read from its public embed) after the eight synthesised songs. `draw(u)`
  makes 80 % of clips playlist tracks (`SHARE`); `chop(track, key)` picks a fixed 5 s start per
  clip, at least 20 s in. Guards (`street/vigil.ts`) and walkers (`street/scroll.ts`) draw from it.
- `acoustics/relay.ts`: a hidden Spotify embed (iFrame API, loaded on the first clip in reach)
  plays the chop while the walker is within 6 m of the phone, and pauses when the clip ends, the
  walker leaves, a caller is nearer, or sound is muted. `Mixer.feed` routes tracks to it, and plays
  a synthesised stand-in only if the API fails to load.
- `src/Credit.tsx`: "♪ title · artist Spotify" bottom-left while a track plays; it is the
  attribution for the hidden player. Screenshot: `examples/spotify-credit.jpg`.
- Checked in Chrome (logged in to Spotify): full tracks play from the chop point while the player
  is off-screen and pause when the phone goes out of reach. `tests/songbook.test.ts` rewritten.

## 2026-12-03 — Scooter horn rhythms

- Riders now honk in one of five rhythms (`acoustics/klaxon.ts`): a double tap, one long lean,
  an irritated run of 5–7 jabs, beep-beep-BEEEP, and the "shave and a haircut, two bits" knock.
- The three horn takes are now steady ~2 s tones (the same AmishRob, etcd_09 and craigsmith
  recordings, stretched by crossfading their steady middles), so any press length can be cut
  from them; `horn.ts` plays each press with its own attack and release.
- `tests/klaxon.test.ts`.

## 2026-12-03 — Spotify moves from the phones to store loudspeakers

- Phones play only the eight synthesised songs again (`vigil.ts`, `scroll.ts` use `choose`).
- `street/amplifiers.ts`: 40 % of store bays (never building entrances), chosen by a fixed hash,
  get a speaker cabinet 1.5 m beside the door centre and 0.9 m out on the paving. Each has its
  own place in the playlist loop and its own tempo (118–132 bpm). `cue()` picks the nearest
  within 10 m. `scene/speakers.ts` works the list out once per street.
- `acoustics/catalogue.ts` now loops the 40-track playlist end to end (`programme(time)`); each
  store plays from wall-clock time plus its phase, so it keeps its place across reloads.
  `Mixer.amplify(cue)` drives the Spotify relay from `Soundscape.tsx`; `Mixer.feed` is phones only.
- `scene/Amplifiers.tsx`: instanced cabinets, woofers and tweeters. Every frame the cones swell
  18 % and push out 5 cm on each kick, the cabinet hops 2 cm, and it shivers 8 mm sideways at 23 Hz.
- Checked in Chrome: a cabinet stands beside a phone-repair shop's door, its woofer visibly
  swelling between frames; standing 4 m away played "UP" by ATEEZ through the relay, with the
  caption. Screenshot `examples/store-speaker.jpg` (replaces `examples/spotify-credit.jpg`).
  `tests/songbook.test.ts`: phones, the loop, speaker share and placement, nearest cue.

## 2026-12-03 — Distant crowd chatter

- A crowd talking in the distance plays under everything while walking: a 90 s seamless loop cut
  from lastraindrop's CC0 recording of a pedestrian street in Liuzhou, China
  (`public/sounds/crowd.wav`), low-passed at 1.8 kHz so no voice sounds near (`murmur.ts`).
- Its level (`hubbub.ts`) is full at street level, fades as the walker climbs or flies (gone 60 m
  up), and drops to 35 % inside a shack. `Mixer.chatter`, called from Soundscape each frame.
- `tests/hubbub.test.ts`.

## 2026-12-03 — New playlist for the store speakers

- `acoustics/catalogue.ts` now holds playlist 5MAhp5mkVZ9yAP2cv4rA5U: 100 tracks of 抖音 DJ
  remixes (古风 ballads, Mandopop, DJ 沈念 / 名龙 / 默涵 versions), read from its public embed.
  The embed lists at most 100 tracks, so a longer playlist would be cut there.
- None of its tracks has a preview file in the embed, so there is no audio for Web Audio to filter.

## 2026-12-03 — Store speakers: from the middle, louder, and shown

- Every store speaker plays each song from its middle: the playlist loop schedules
  only second halves (`entry()` in `acoustics/catalogue.ts`; `songbook.test.ts` updated).
- Debugging: a beam and spinning ring over the speaker in reach (`scene/Playing.tsx`),
  green while the Spotify embed reports playing, amber while silent; a `speaker` line in
  the readout with store, distance, song, due position and what the embed reports
  (`relay.playback`, from its `playback_update` events).
- Louder: the embed has no volume control and already plays at full, so the game's
  own sound ducks to 30 % while a store speaker is heard (`mixer.ts`).
- Spotify starts only after a click inside its frame. If a due song stays silent
  for 2.5 s, the player card appears bottom right to be pressed once (`relay.ts`).
  Checked in Chrome: after one press, songs started on their own, even after a reload.

## 2026-12-03 — `pnpm deploy:garden`

- `scripts/deploy.ts`: builds with `--base=/walk/`, checks no file exceeds Cloudflare Pages'
  25 MiB limit, replaces `../garden/walk` with `dist/`, commits that folder alone and pushes the
  garden's `main`, which Pages builds to adiabatic.garden/walk/. `--dry-run` stops after staging.
  It refuses if the garden is off `main` or has other uncommitted changes. Named `deploy:garden`
  because `pnpm deploy` is pnpm's own workspace command.

## 2026-12-03 — The help panel's text is a Markdown file

- `src/help.md` holds the help text: the controls and the scored things-to-do list, under
  `# Walk` and `# Overview` (each shown in its view). It's plain Markdown, rendered with `marked`
  (pnpm add marked). Scores are placeholders (`{climb}`, `{bump}`, `{remark}`, `{minute}`) filled
  from `conduct.ts` and `retort.ts`, so editing the text can't make the scores wrong. A comment at
  the top of the file explains this. `Deeds.tsx` and `deeds.css` became `Help.tsx` and `help.css`.
  The buttons (views, detail, weather, sound) stay in `App.tsx`.

## 2026-12-03 — Ride the boats (no steering)

- Stand on a sampan and it carries you as it drifts and bobs. You can't steer it. Its bow and
  stern hold the feet (hull top 0.10 m, deck 0.14 m above the paving), so you board by jumping
  from the bank. The canopy is too low to walk under and stops the body; its roof holds anyone
  who lands on it. Footsteps aboard are planks. Standing still while carried is silent, because
  speed is measured after the carry.
- `physics/deck.ts` (pure: `pose()`, the boat's motion moved out of Sampan.tsx so the drawn boat
  and the floor agree; `floor()`; `walled()`; the hull plan). `scene/ferry.ts` (`Ferry`: carries a
  grounded walker by the boat's change in pose each frame, adds the boats' floors and canopy
  walls, and swaps planks into the footing; `harbour`, the boats afloat, set by Water.tsx).
  WalkControls has three new calls and stays at 198 lines. `footfall` now takes any ground with
  `wet` and `material`. Help lists "Ride a boat" at 0. `tests/deck.test.ts`.
- Checked in Chrome: placed on the stern of Jensen's lake boat, the walker stays on the planks for
  30 s through the boat's turn, carried along the shore with no keys held.

## 2026-12-03 — Store speakers play local files, with modelled propagation

- Spotify is gone (`relay.ts` deleted, `.relay` CSS removed). The eight mp3s in
  `public/sounds/music` play through Web Audio (`catalogue.ts`, `loudspeaker.ts`, `onair.ts`),
  each from its middle; reach is now 30 m. Autoplay blocks are retried on the next click or key.
- `propagation.ts`: clean within 10 m, crossfading to the street-PA chain (`lofi.ts`, with a
  limiter) by 25 m. Direct sound plus up to four first-order facade echoes
  (`reflections.ts`, image-source method, bounce must land on the wall below its roof) plus a
  convolved street-canyon tail, all into a soft tanh ceiling.
- `ray.ts`: each path has a delay at 343 m/s that glides with the walker (Doppler), an air
  low-pass, a distance gain and an HRTF `PannerNode`; the listener turns with the camera.
  The resting delay is rounded to a whole sample (fractional delays cost 2–4 dB above 10 kHz)
  and a +2 dB shelf at 5 kHz evens out Chrome's HRTF treble loss (diffuse-field EQ).
- The rest of the mix ducks only while the speaker is loud at the ear (level > 0.25).
- Readout, beam (`Playing.tsx`) and caption (`Credit.tsx`) read `onAir`.
- `tests/reflections.test.ts` (6). Recordings: `examples/audio/store-speaker-near.mp3` (3 m,
  facing it) and `store-speaker-far.mp3` (19 m): about 20 dB quieter and 7 dB darker above 6 kHz.

## 2026-12-03 — Developer mode

- The help panel (H) now shows only the title, the sound switch and `help.md`'s text. The
  Overview/Walk, plant-detail, weather and torus switches, the map facts and the debug readout
  appear only in developer mode: the ` key or the "Developer mode" button, remembered across reloads.
- `help.md`'s `# Controls` section was not showing in Walk mode (only `# Walk` and `# Overview`
  were matched). Every top-level section other than `# Overview` now shows in Walk mode, heading and all.

## 2026-12-03 — Buttons: translucent grey, square corners

- One rule for every button in `index.css`: translucent grey (`rgb(120 122 128 / 0.55)`, lighter
  on hover), white text, a faint white border, no corner rounding. A pressed one (aria-pressed)
  is a darker, more opaque grey. `.views button` keeps only its size. The speech-bubble prompts
  ("Stop scrolling your phone!" and steal/resell in `pockets.css`) lose their cream fill, heavy
  black border and 22 px rounding and take the same style; their key caps use the text colour.
- The vertical beam over the playing speaker is gone; only the spinning ring at its foot remains.

## 2026-12-03 — Help in Computer Modern; sound switch in developer mode

- The help panel and its button are set in CMU Serif (Computer Modern), from the copy installed on
  the machine, else bundled woff2 in `public/fonts/` (regular, bold, italic, bold italic; about
  770 KB; SIL OFL, `public/fonts/OFL.txt`). Chinese falls back to Songti. The readout stays
  monospace. The score column is widened to 6.5em so "−3 to +5" fits.
- help.md is shown again: text above its first heading now counts as the walk's help (the
  current file starts with no heading, so the panel was empty).
- The panel opens on a first visit (closing it with H is remembered). Sound on/off moved into
  developer mode with the other switches.

## 2026-12-03 — Help panel in Ubuntu instead of Computer Modern

- The help panel and its button are set in Ubuntu, downloaded from Google Fonts' repository and
  bundled as woff2 in `public/fonts/` (four styles, about 0.5 MB; Ubuntu Font Licence 1.0 in
  `public/fonts/UFL.txt`). An installed copy is used first. The title's Chinese falls back to
  PingFang. The CMU files, their OFL.txt and the x-height adjustment are gone. The score column
  is 5.8em.

## 2026-12-03 — Help panel in Catppuccin, purple on green

- The help panel is Mocha green (#a6e3a1, 92 % opaque) instead of translucent black. Its title,
  headings (any level in help.md) and scores are Latte mauve (#8839ef, the deeper purple, which
  reads on light green), and its body text is Mocha base (#1e1e2e). Buttons in the panel and the
  Help toggle keep their square corners but turn translucent mauve, solid mauve when pressed.
  The palette is in CSS variables at the end of `help.css`. Buttons outside the help panel stay
  translucent grey.

## 2026-12-03 — Help as a centred square over a darkened street

- The help panel opens as a square in the middle of the screen (up to 640 px, or 90 % of the
  width or 86 % of the height if smaller), with text left-aligned. It scrolls if help.md grows
  past it. A shade (`.shade`, Catppuccin crust at 60 %) darkens everything outside it,
  including the score and prompts. Clicking the shade closes the help, as do the Help button,
  which stays lit above the shade, and H.

## 2026-12-03 — Default settings

- Walk mode is the default (Overview only via developer mode or `/#overview`); the torus stays on
  by default. A first visit spawns on the lake's east bank level with Jensen's boat, facing it
  (`START` in `scene/resume.ts`); reloads still resume where the walker was.

## 2026-12-03 — Help purple is #7d8eff

- The help panel's title, headings, scores and buttons are #7d8eff instead of Latte mauve.
  Pressed buttons are a solid fill with dark (Mocha base) text, which shows on the lighter
  colour. `--ctp-mauve` in `help.css`.

## 2026-12-03 — Help: transparent, light grey, #83a1eb

- The help has no green panel any more: it is transparent over the darkened street, with light
  grey text (#d4d6dc). The title, headings, scores and buttons are #83a1eb, and pressed buttons
  are solid #83a1eb with dark text. Variables in `help.css` are renamed from `--ctp-*` to
  `--help-accent`, `--help-text` and `--help-ink`. A hand edit had left `--ctp-mauve` without
  its semicolon, which broke the rules after it; that is fixed.

## 2026-12-03 — No scroll bar on the help

- The help square shows no scroll bar (`scrollbar-width: none`, plus `::-webkit-scrollbar` for
  older Safari). It still scrolls with the wheel or a trackpad if help.md outgrows it.

## 2026-12-03 — Robbed, Jensen curses, then goes back to his quotes at random

- Before, once his card was taken, Jensen said nothing but the curse, on repeat. Now he curses
  once (0.6 s after the theft), then goes back to his roster of quotes in a random order: a
  Fisher–Yates shuffle seeded by the moment of the theft, so each theft draws a new order and
  every engine draws the same one. The curse comes round again with the rest. Before any theft
  he keeps his usual fixed round.
- `street/voice.ts` (`aftermath()`, one timeline per theft, kept), `street/monologue.ts` (exports
  `QUOTES` and `QUIET`). The custody test now checks curse first, then every other quote once,
  in an order different from the usual one.

## 2026-12-03 — Yudkowsky's long hair restored

- Long hair again, down the sides and back. No hair model fits inside the hat, so the
  crop stays under it. Below the brim, `MANE` in `Yudkowsky.tsx` adds an open oval shell
  of hair round the sides and back, open at the face, falling to below the ears.
  `hairFall: 0.25` carries the length past the collar.
- The full beard and sidelocks are unchanged. Checked in Chrome: `examples/yudkowsky-hair.png`.

## 2026-12-03 — Music caption above the OpenStreetMap line

- The "♪ title · artist" caption (`Credit.tsx`) now stacks just above "Data from OpenStreetMap"
  at the bottom left, on the same 16 px edge (bottom 30 px), instead of overlapping it.
- `index.css` had passed 200 lines; the caption and the phone-remark styles moved to
  `src/credit.css` and `src/retort.css`, imported by their components. The unused green
  "Spotify" label style is gone.

## 2026-12-03 — Keffiyeh: cap and fall as one piece

- The falling cloth (`scene/Headwear.tsx`) was a 0.43 m round cylinder set 2 cm back, wider than
  the crown's shell where they met. It now starts at exactly the shell's girth at that height,
  is oval like the head, sits centred, and flares 8 % to the shoulders.
- The black cord now lies on the cloth; it had been sized to the bare head, inside the cloth.
- Straight after the curse he now says "Our company is thirty days from going out of business."
  (`RUIN` in `street/monologue.ts`), then the shuffled rest. Recorded in
  `examples/jensen-robbed.gif` / `.mp4` (VRAM line → theft → curse → thirty days, walker in the
  lake) and the still `examples/jensen-thirty-days.jpg`.

## 2026-12-03 — Nothing cut open at the torus seams

- At the cell's north seam a planter (35–55 m along the mall) and the shrubs on its end were
  sliced open, and a tree at 30 m showed half a crown. `plant()` now finds the cell itself:
  beds crossing a seam are shortened a metre at a time to end inside (left out below 10 m),
  their carpets, topiary and kumquats following; a plant whose crown (height × spread from
  `scene/flora.ts`, + 0.5 m) would cross is left out.
- The canal stopped at 394 m, 2 m short of the south seam at 396 m, so a strip of paving lay
  across the water there, facing the canal running on across the north seam. `canal()` now
  carries water that stops just past a seam on to the seam (`exit` in `physics/torus.ts`).
  Its first try, running to the next 4 m station, pushed the outline off the paving surface,
  which broke the paving's hole and laid paving over 240 m of the canal; hence the short step.
- Bridges and boats keep their places. `tests/seam.test.ts`; `examples/seam-north.png`.

## 2026-12-03 — Tab icon

- `public/favicon.svg`: the Vite logo replaced by an NVIDIA-style mark: a swirling white eye on the
  card's green (#76b900), drawn as a likeness rather than NVIDIA's own artwork.

## 2026-12-03 — Pedestrians and riders cross the torus seam

- On the torus every copy of the street draws only the cell, so anyone whose flat-map route
  ran past a seam was cut away and vanished. `fold()` (`physics/torus.ts`) brings a point into
  the cell; `Throng.step` and `Fleet.step` take the cell (from `topology`, via `Crowd.tsx` and
  `Scooters.tsx`) and fold each position, with velocity taken the short way round (`image()`),
  so crossing a seam is a step, not a 360 m leap. Routes and planters stay on the flat map.
- Checked in Chrome: 30 walkers and 9 riders all inside the cell; a walker 222 m north on his
  route (past the cell) is drawn near the south seam, on the canal path. Test in `torus.test.ts`.

## 2026-12-03 — Buildings closed at the torus seams; position in the readout

- `street/closure.ts`: every building reaching within `INSET` = 3 m of the cell's edges is
  cut back to that line (Sutherland–Hodgman against the four inset walls) and extruded with a
  wall on the cut, so the seam no longer slices it open. The same inset on every side makes the
  closure symmetric: across any seam, a 6 m lane between two closed walls. Five buildings at
  the north seam are cut; none is dropped (remnants under 20 m² would be). Buildings wholly
  outside the cell are kept, for the flat map. Applied in `street.ts`, so the scene, collisions,
  shops, rooftops and echoes all see the same footprints.
- Debug readout (developer mode, Walk): `point  E · N · up m · cell across · along m · seam m`,
  from `scene/Fix.tsx` writing `instruments.fix` each frame and `locate` in `physics/torus.ts`.
- `tests/seam.test.ts`: buildings stop `INSET` short of every seam or lie wholly outside.

## 2026-12-04 — The flautist on the corner

- An old man plays the dizi on the south-east corner of the mall and 振中路 (`street/corner.ts`,
  `scene/Pitch.tsx`, `Grandpa.tsx`, `Notes.tsx`, `alms.ts`): seated cutout with both arms raised
  (`Cutout` gains `holding`), dizi with bindings, holes and tassel, carton, enamel mug, tip code,
  lettered sign. Solid footprint added to the relief in `Scene.tsx`.
- He plays the Butterfly Lovers theme on a loop, synthesised (`acoustics/butterfly.ts`,
  `acoustics/dizi.ts`), through `Mixer.pipe` from `Soundscape.tsx`.
- `reception()` in `airtime.ts` takes an optional `Source` (height, peak, near, reach); the horn's
  values are the default, unchanged.
- `tests/butterfly.test.ts`.

## 2026-12-04 — First-load cover

- `Loader.tsx` covers the page while the street loads: the street's Jensen seen from the side
  (`Sprinter.tsx`, flat SVG at the 3D figure's own proportions, hips apart so both legs show)
  runs with a GPU above a rounded, outlined green bar after Anubis' interstitial.
- Progress comes from drei's `useProgress`; the cover fades once loading has been idle 600 ms
  (1.5 s if nothing ever started, as on a cached visit) and then unmounts.
- Title "Sprinting to 华强北 with the GPUs!". Example: `examples/loader-stride.png`.

## 2026-12-04 — Recorded voices (ElevenLabs)

- `scripts/cast.ts` (`pnpm cast`, `pnpm cast audition`) records every lakeside line and rider
  shout that has no take yet into `public/sounds/voices/`, measures each with ffprobe and writes
  `src/street/diction.json`. Alexey: Serghei (Russian accent); Yudhister: the voice the user chose;
  riders: Jay Gage and Jade, alternating, tagged `[shouting]`. 40 takes, about 1,440 characters.
- `src/street/diction.ts`: which file holds a line (an FNV hash of its text) and how long it runs.
- `timeline()` takes `spoken`, so a recorded line holds its slot for the length of its take.
- `src/acoustics/voices.ts` plays each lakeside line from the speaker's seat (`TALK`, 30 m reach),
  joining mid-line at the right offset, and plays the riders' shouts; `Mixer.converse`,
  `Mixer.shout`. A rider's line with no take falls back to the browser's speech synthesiser.
- `Soundscape` takes the lake `seats`.

## 2026-12-04 — The remark and the phone reader, voiced (ElevenLabs)

- `scripts/voice.ts` (`pnpm voice "<text>" <name> [voiceId]`): one clip into `public/sounds/`;
  default voice premade "Adam". Made `stop-scrolling.mp3`, played by `Mixer.remark()` when the
  walker says the remark (F or the bubble).
- `src/street/cast.ts`: the one Indian walker reading a phone (#17) speaks in "Viraj"; his English
  answers, scroll reactions and apologies (20 lines; Chinese and pinyin slang stay silent).
  `scripts/viraj.ts` (`pnpm viraj`) records them into `public/sounds/viraj/`.
- `src/acoustics/takes.ts`: the bank's clip tables, moved out of `mixer.ts`; `Mixer.utter()` plays
  a passer-by's line (full within 2 m, silent past 20 m). `Crowd` emits on the `voices` channel when
  the voiced walker's bubble changes.

## 2026-12-04 — The loading screen alone, at /load

- `load/index.html` → `src/load.tsx` → `Rehearsal.tsx`: the real `Loader`, fed a pretend load of
  the street's asset names through three's `DefaultLoadingManager`, which `useProgress` reads.
  Each run reloads the page (the manager never resets its counts), with a 1.8 s pause on the
  cream page between runs.
- `vite.config.ts`: builds both pages; in dev, `/load` redirects to `/load/` rather than falling
  back to the street.

## 2026-12-04 — The flautist plays a recording, by an orchid tree

- He plays the user's dizi cover of the Butterfly Lovers (`public/sounds/butterfly-lovers.mp3`)
  round after round with an 8 s rest (`acoustics/recital.ts`); `acoustics/dizi.ts` now plays the
  recording at the right offset. The synthesised score (`butterfly.ts`) and its test are gone;
  `tests/recital.test.ts` covers the rounds, the reach and where he sits.
- Moved from the 振中路 corner to the mall's west side, (-14, 28.5), back to an orchid tree,
  facing north, 39 m from the nearest store speaker (their reach is 30 m). `street/corner.ts` is
  now `street/flautist.ts` (`FLAUTIST`).

## 2026-12-04 — Riders yell instead of narrate

- Rider shouts re-recorded in two male Mandarin voices the user chose, Jerry Lin and Yang, with
  `[shouting] [impatient]` and stability 0 (v3's most expressive); the female voices read as
  narration. Takes are now 0.9–2.3 s, against 1.4–3.1 s before.

## 2026-12-04 — PSA post moved off the bench

- `civic.ts` `SPOT` [12.5, 6.3] → [8, 27]: about three shopfronts north, 28 m from Alexey and
  Yudhister's bench instead of 7 m, so the broadcast no longer talks over them. The new spot
  passes the same checks (on paving, nothing else there, 4.3 m off the nearest lane).
- Riders shout only at a viewer they are heading into: one walking the rider's way (faster than
  0.3 m/s along the lane) is overtaken with a honk alone (`oncoming` in `physics/warning.ts`).
  Standing still counts as oncoming. Walkers and the shout after a hit are unchanged.
- Rider takes for 让一让！ (Make way!) and 我赶时间啊！ (I'm in a hurry!) sped up 1.2× with ffmpeg atempo (pitch kept); `TEMPO` in `scripts/cast.ts` reapplies it to any re-recording.
- Store loudspeakers kept out of earshot (REACH, 30 m) of the lakeside seats: the three that stood
  21–26 m from Yudhister and Guzey each move to the nearest store without one beyond 30 m, keeping
  their song and beat (`amplifiers(bays, doors, quiet)`). Nearest cabinet is now 34 m off.
- Yudhister re-voiced as Nathan (g2W4HAjKvdW93AmsjsOx, high-pitched nerd); his 15 takes re-recorded.

## 2026-12-04 — Photoreal optics: sun, shadows, occlusion, HDRI (branch webgpu-photoreal)

- New `src/rendering/` domain: a WebGPU path behind `?optics=photoreal`; the ink look is untouched.
- One sun direction (`SUN_POSITION`) drives the sky disc, the shadow light and the HDRI's rotation.
- Cascaded shadow maps (4 cascades to 1.5 km); cascades redraw in turn (`cadence.ts`), 48 → ~20 ms.
- HDRI fill from Poly Haven `canary_wharf` (CC0, `pnpm hdri`): its sun is clipped and measured,
  the dome is normalised, and it is turned to face the scene's sun. Fill held at 0.35; sun at 6×
  the dome's irradiance (the photograph's own ratio, bounded to 6–10).
- Fixed: the fill sky was a clone sharing the sun disc, which baked a second, shadowless sun.
- GTAO for contact occlusion; SSGI keeps one bounce of light (radius 10 m), its own AO off.
- SSR composited additively (its alpha is ray length, not coverage): black blots on foliage gone.
- AgX tone mapping, one grade over street and characters.

## 2026-12-04 — Photoreal water, glass and leaves (rendering agent 2)

- `rendering/specular.ts`: `mirror(material)` swaps in an EnvironmentNode subclass that adds
  specular sky up to `REFLECTANCE.sky` (6× the map), leaving diffuse fill at the scene's 0.35.
- `rendering/water.ts`: canal is MeshPhysicalNodeMaterial, ior 1.333, body #0b1210, rough 0.03,
  normal tilted by four travelling sine waves (3.1 / 1.7 / 0.9 / 0.45 m), faded 15→120 m.
- `rendering/glazing.ts`: shop glass, ior 1.52, rough 0.02, interior glow × (1 − Fresnel).
- `rendering/translucency.ts`: `LeafMaterial`, a PhysicalLightingModel with diffuse
  transmission (0.6, tint 1/1.15/0.45) and a forward lobe (power 3, ×2); `foliage.ts` uses it for cut-out cards.
- `surfaces.ts`: `Surface` gains `glass`; water and glass return their own materials; facade gets `mirror`.
- `shopfront.ts` / `Shops.tsx`: window panes moved from `flat` into their own `glazing`
  batch (`surface="glass"`); the ink look still paints them PIGMENT.glass.
- Screenshots: `examples/photoreal-{water,glass,leaves-on,leaves-off}`.

## 2026-12-04 — Developer panel for the photoreal optics

- `lil-gui` panel (`Rheostat.tsx`) in developer mode: sun azimuth, elevation, strength, colour;
  sky fill and haze; shadow bias; GTAO radius and strength; SSGI bounce; SSR; grade.
- `tuning.ts` holds every value; Daylight and Pipeline read it each frame, so the panel survives
  pass rebuilds. Edits persist in localStorage (nothing stored while at defaults); Copy / Reset.
- The sun's direction now comes from azimuth/elevation in `tuning.ts`, defaulting to the ink look's
  `SUN_POSITION`; sky disc, shadows and HDRI rotation follow it live.
- `scene/governed.ts`: photoreal pixel ratio pinned at 1× (floor 1, ceiling 1; was ½–1×). The
  governor hunted between steps every few seconds, which showed as the scene blurring and
  re-sharpening, with a TRAA history reset at each resize. Frame rate now floats instead.
- Water and glass folder: ripple strength (`RIPPLE`, water.ts) and sky reflectance
  (`REFLECTANCE.sky`, specular.ts), bound to agent 2's uniforms without editing their files.
- Values now live in `src/rendering/rendering.json` (committed). The panel's "Save to
  rendering.json" writes it via a dev-server route (`scripts/ledger.ts`, POST /__rendering,
  shape-checked against the current file, no page reload); unsaved edits are a localStorage
  draft, "Revert" returns to the file. Copy-as-JSON and Reset removed.

## 2026-12-04 — Walk keys tile

- `src/Keycaps.tsx` + `keycaps.css`: a 3×2 keycap tile bottom left in Walk mode (shift W / fly,
  W, space / rise; A S D), above the song credit. A cap lights while its key is held.

## 2026-12-04 — .gitignore for syncing machines

- Ignored: `.env*` except `.env.op`, `*.tsbuildinfo`, `public/sounds/music/` (commercial, served
  from R2), `public/sounds/butterfly-lovers.mp3` (unlicensed), raw `src/**/*.mp3|aac` downloads.

## 2026-12-04 — S sinks in flight

- While flying (double-tapped Space), S now descends like Shift instead of backing up;
  W/A/D still steer. Walking, ziplining, gliding (S airbrake) and tree-climbing are unchanged.

## 2026-12-04 — One key, a crosshair

- A `+` crosshair sits at the centre of the screen (`Reticle.tsx`). E acts on whoever it
  is on within reach: tell a phone user to stop scrolling (was F, 3 m along the sight line,
  was 2.5 m around you), or steal Jensen's GPU, leaving a CPU from the back of the boat (was G,
  4 m). With nobody under it, E sells at a shop window (was R), else still catches a zipline.
- Aiming is a sight line against an upright cylinder per figure (`physics/boresight.ts`),
  not a ray cast through meshes; no vertical radius, the cylinder's height does that job.
- After a theft Jensen holds an AMD FX-9590, the 220 W "space heater" (`scene/Decoy.tsx`),
  until the next card grows in.

## 2026-12-04 — Tallies that outlive the visit; theft is charged

- The irresponsibility score and the pockets (cards in hand, takings) now carry over
  between visits via localStorage (`street/nonvolatile.ts`); the inventory shows
  "Takings, all visits".
- Swapping Jensen's GPU for a CPU adds 20 to the score, with a notice (`THEFT` in `conduct.ts`).

## 2026-12-04 — Wallet and inventory bar

- Cash in yuan is always shown top left while walking (`Wallet.tsx`); it flashes gold on
  each resale (+¥9,800). The irresponsibility score moves down a row beneath it.
- The inventory is now a bar of eight slots, bottom centre (`Pockets.tsx`), one card icon
  per GPU taken from Jensen; past eight the last slot shows ×N for the rest. The I-key
  panel at the top right is gone.
- Jensen now holds the CPU for a minute (`RESTOCK` 2 → 60 s) before a new card manifests.
  `manifested()` compares elapsed time before dividing, so a card is exactly whole at
  RESTOCK + MANIFEST (at 60 s, (70.8 − 70) / 0.8 rounded to just under 1).

## 2026-12-04 — Phones: lift, tear down, sell for parts

- With the `+` on someone on their phone, two numbered choices: **1** "Stop scrolling your
  phone!" (readers only, so callers are no longer told off) and **2** steal it. Robbed, they
  cry "!!", lower an empty hand and stop reading; +50 irresponsibility (`SNATCH`).
- Several choices are taken with 1, 2…; a single one still with E (`Reticle.tsx`).
- With a phone and no screw set: "Time to tear it down! Look for a screw set". Shops that
  stock one offer it; with one, hold E for 30 s under a green bar (`Dismantle.tsx`,
  `street/teardown.ts`). Letting go resets it. Out come seven parts.
- Shops deal by the trade on their sign: a price matrix of trade × item, + paid to the
  walker, − paid by them (`street/tariff.ts`). Each counter buys everything it deals in at
  once. GPUs now fetch ¥8,600–11,800 depending on the shop; the phone repair row carries the
  DESIGN.MD part prices, with the logic board at ¥600.
- Pockets hold any item (`custody.ts` `stock`), kept between visits; the hotbar has a slot
  per kind (`Glyphs.tsx`).

## 2026-12-04 — Stake, burn rate, objectives

- Newcomers arrive with ¥200 (`STAKE` in `custody.ts`). Cash is now kept under `cash`; a
  returning walker's old takings (`yuan`) are added on top of the stake, so nobody starts broke.
- Living costs ¥45 a day, a day being 2 real minutes, paid a whole yuan at a time while
  walking (`street/burn.ts`, `scene/Expenses.tsx`). At ¥0, a game-over screen ("You can't
  afford Shenzhen") offers a restart with ¥200 and empty pockets (`Broke.tsx`).
- An objective banner, top centre (`Agenda.tsx`, `street/agenda.ts`): the welcome and
  "find Jensen" until his GPU is stolen, then "What can you do with these GPUs?" until the
  first sale. The stage is remembered between visits; a restart shows the welcome again.

## 2026-12-04 — Game prompts in JSON; two-minute days

- A Shenzhen day is now 2 real minutes (¥45 each), so the ¥200 stake lasts about 9 minutes.
- The objective banner, the screw set and teardown hints, and the game-over card read their
  words from `src/street/prompts.json`. `{stake}`, `{daily}` and `{phone}` are filled in from
  the game's own numbers; a test fails on any other `{name}`.

## 2026-12-04 — One prompt at a time

- Prompts claim the player's attention and only the most salient is drawn (`src/salience.ts`):
  game over > crosshair choices > teardown bar mid-hold > score notice > sale takings >
  standing hints (screw set, "hold E") > objective banner. Hidden prompts keep their state
  and reappear when the one above is done; choices' keys only work while they are shown.

## 2026-12-04 — Eight-slot hotbar; the held item in the corner

- The inventory is a hotbar of 8 slots (`street/hand.ts`), one kind of thing to a slot. A
  steal, deal or teardown that would need a ninth kind is refused (`custody.restock` returns
  false) and greyed at the crosshair with "(pockets full)".
- 1–8 or the mouse wheel pick the slot in hand; it is outlined and lifted in the bar.
- The held item is drawn in 3D bottom right (`Held.tsx`, models in `scene/Viewmodel.tsx`),
  in its own canvas so it sits over the street in either rendering regime; it rises into view on each pick.
- "Tear down the iPhone 13" shows only with your own phone in hand and nobody under the
  crosshair, so it no longer appears near pedestrians on their phones. With no room for the
  seven parts, a "pockets full" hint shows instead of a 30 s hold that would fail.

## 2026-12-04 — Sell from the hand; part previews; a ball of a fist

- A shop buys only the item in hand (the selected hotbar slot), every one of it in one sale,
  and only if its trade deals in it (`deals(…, held)` in `tariff.ts`). Picking another slot
  re-reads the counter's offers.
- Inventory slots show a drawing of each part instead of a text chip (`Glyphs.tsx`).
- The held item is gripped by a ball of a fist on top of a sleeve, replacing the mitten (`Held.tsx`).
- Jensen's restock timing moved to `street/manifest.ts` to keep `custody.ts` under 200 lines.

## 2026-12-04 — Selling needs the + on the shop

- A shop deals only when the crosshair is on its window (wall line, 0–5 m up: glass and sign)
  within 4 m, not whenever one stands near it (`intercept()` in `physics/boresight.ts`, used by
  `Fence.tsx`). The crosshair turns yellow over a shop that has a deal.
- A held key no longer jumps to the bottom-right corner: the lit keycap's class `held` collided
  with the held-item panel's `.held` (fixed, bottom right); it is now `lit`.

## 2026-12-04 — File names say what they hold

- Imports repointed after the renames in `src/street` and `src/scene` (268 of them).
  `polygon.ts` and `plotter.ts` are back in `src/street` (the game imports them at run time);
  `tenancy.ts`, `placard.ts` and `Rehearsal.tsx` restored, as they are still imported.
- One file per subject, overflow in a sibling with the same prefix:
  `IrresponsibilityScore.tsx` (score, notice, conscience), `Flautist.tsx` + `FlautistAlms.tsx`
  + `FlautistNotes.tsx`, `Headwear.tsx` + `HeadwearDrapes.tsx`, `PsaLoudspeaker.tsx`,
  `Jensen.tsx` + `JensenJacket.tsx` + `JensenDecoyCPU.tsx` + `JensenNod.tsx`,
  `Lod.tsx` + `lodPlants.ts`, `Greenery.tsx` + `GreenerySpecies.tsx`.
- To `src/rendering`: `Paint.tsx`, `pigment.ts`, `southPark.ts`, the pixel-ratio governor
  (`pixelRatioGovernor.ts`, `PixelRatioGovernor.tsx`) and `frameCost.ts`.
- `scene/topology.ts` folded into `physics/torus.ts` (`torus.cell`); `resume.ts` is `walkSpawn.ts`.
- No behaviour changed.

## 2026-12-04 — A game controller

- `gameState.ts`: the game's phase (`loading`, `playing`, `gameover`), changed only along
  the allowed arrows, and typed announcements (`stole`, `sold`, `bought`, `dismantled`,
  `charged`, `restarted`, `phase`) anything can listen to with `game.on(kind, …)`.
- `gameController.ts`: the one game. It watches the stores in `street/` and announces what
  changed; the stores are untouched. Game over, restart, the notice and the loader's
  "arrived" now go through it. The prompt ranking it used to hold is `useSalience.ts`.
- Living costs are no longer charged while the loader is up.

## 2026-12-04 — Subscribers to the game's announcements

- The objective banner moves on, the cash flashes, the sale message shows, and the remark
  sound plays on hearing `stole` / `sold` / `remarked`; none compares timestamps any more.
  `burnRate` and `agenda` start over on `restarted`. New announcement: `remarked`.
- `useListen(kind, lasting?)` is how a component listens (`listen.ts`).
- `Agenda` no longer watches the pockets: the controller calls `agenda.reach(stage)`.

## 2026-12-04 — Unplugged solar power removed

- Deleted the rooftop power feature that nothing mounted: `physics/dynamo.ts`,
  `physics/substation.ts`, `scene/Solar.tsx`, `scene/Current.tsx`, `tests/dynamo.test.ts`,
  and its leftovers (`cellPlate`, `solarCell`, `cabinetFace`, `CELL_PLATE`, `DANGER`).
  The row sites in `street/ziplineSolarCells.ts` stay: shack placement keeps clear of them.
- `useAnnounced.ts` is `listen.ts` (`useListen`).

## 2026-12-04 — Frame systems, a door to physics, AMap removed

- Systems: what runs each frame and draws nothing is now a `System` with the phases it
  runs in (`gameState.ts`), listed in order in `Scene.tsx` and run by one `<Systems>` loop.
  `Fence`, `Occupancy`, `Shake`, `Fix`, `Expenses` and `PixelRatioGovernor` components are
  gone: see `scene/frameSystems.ts`, `rendering/pixelRatioSystem.ts`, `livingCosts` in
  `gameController.ts`, and `conscience` in `street/irresponsibilityScore.ts`.
  The score, living costs and shop counters now stop at game over and under the loader.
- `physics/index.ts`: the scene and the page import physics only through it (`walls` of a
  shack is `shackWalls`, of the torus cell `cellWalls`). Street data and acoustics still
  import single files, to avoid an import circle.
- AMap named stores removed (`amap.json` was always empty): `tenancy.ts`, `scripts/amap.ts`,
  the `amap:fetch` script. Every bay now shows a generic trade, as it already did.

## 2026-12-04 — Walking is a system

- `WalkControls.tsx` is now only input (keys, mouse look, spawn). The movement step is
  `Walker.step` in `scene/walker.ts`, run as the `walking` system first in the list, in
  `loading` and `playing`: the walker stands still at game over, and keys do nothing then.
  The view's shake runs in the same phases.
- The walker is handed its footstep sound (`Tread`) instead of importing acoustics, so
  `tests/walker.test.ts` walks the real relief without an audio stack.
- Recovered 58 source files overwritten with stale editor buffers at 23:09 from the
  headless browser's cached source maps; no work lost.

## 2026-12-04 — Resumable full-video splat pipeline

- `photogrammetry/work/hd-full.sh` runs the whole 1080p walk (422 s, ~4.2k frames at 10 fps)
  with the `hd-0-5` settings, and skips finished stages on rerun.
- `stages/registration.py` calls COLMAP's extractor and sequential matcher directly with
  ns-process-data's flags, skipping its throwaway mapper (hours at this frame count); caches
  `matched.db` and marks each finished focal prior. The mapper now reads `ns/images`, whose
  1-based names match the database (it was reading 0-based `images/`, one frame off).
- `stages/training.py` resumes splatfacto from its latest checkpoint and trains only the
  missing steps (nerfstudio counts `--max-num-iterations` from the resumed step).

## 2026-12-04 — Outcries when walked into

- `src/street/outcry.ts`: anyone the walker bumps cries out for the 2 s they look round
  (哎呀！, 哎哟, 看路啊, 小心点！, 喂！, 干嘛呀), not only phone readers. `Crowd.tsx` gives every
  walker a speech bubble; a reply to the walker's remark still comes first. Test: `tests/outcry.test.ts`.

## 2026-12-05 — v2 (was photoreal); paper boats and trees; stone tone in ink

- The photoreal optics are now `v2`: `?optics=v2`, `V2` in `regime.ts`, the ◐ button, the
  panel title, comments. `?optics=photoreal` and a remembered `photoreal` still open v2.
  Example image file names (`examples/photoreal-*`) are unchanged.
- The V2 optics panel shows whenever v2 is on, no longer only in developer mode.
- `rendering/substrate.ts`: paper as a material, not a screen filter. `papered()` wraps a
  material's albedo with object-fixed tooth and fibres, maps it between a paper white and an
  ink black, and removes gloss. Worn by the sampans (`<Paint paper>`) and by the five tree
  species (`stature()` in `species.ts`; the bougainvillea shrub is left). New `paper` group
  in `rendering.json` and a **Paper** folder in the panel.
- `rendering/scanTone.ts`: in the ink look `<Paint toned>` keeps a scan's tone (six steps
  about its mean) over the palette colour; used by the paving stones (`Pavement.tsx`).

## 2026-12-05 — Clear blue v2 sky, no keycaps

- `Daylight.tsx`: clear weather now has zero SkyMesh cloud cover (was 0.25 minimum) and turbidity 2 (was 6), so the v2 sky is plain blue; Cloudy still fades clouds in.
- Removed the bottom-left walk keycaps overlay (`Keycaps.tsx`, `keycaps.css`).

## 2026-12-05 — HUD: no inventory bar, cash and score beside Help

- Removed the bottom-centre inventory hotbar and its SVG icons (`InventoryIcons.tsx`); 1–8 and the wheel still pick the item in hand, which `Held` shows.
- Cash (`Wallet`) and irresponsibility score now sit in the Help button's top-right row, as tiles styled like the Help button.

## 2026-12-05 — Burn rate paused; cash and score block top left

- Burn rate paused: `livingCosts` is no longer in the walker's frame systems (`Scene.tsx`), so cash no longer drains and the walker can't go broke. `burnRate.ts` and its tests are unchanged.
- Cash and score moved into one `.tally` block, top left: dark ink on translucent Help indigo (`--help-accent`), thin indigo outline, no bold, no yellow (the gold ¥ and gold sale flash are gone).

## 2026-12-05 — Echogram: a 2D sound map

- `Echogram.tsx` (walk mode, bottom left): a north-up canvas, 40 m around the walker, with the facades, your dot and facing wedge, the store speaker in reach, its direct path, and each first-order echo drawn speaker → bounce → ear, brighter the louder it arrives. Dashed ring = speaker reach (30 m). No text: the caption was removed.
- `reflections.ts` echoes now carry `hit` (the bounce point); `telemetry.field` holds the sound field each frame (Soundscape writes the ear, `propagation.ts` adds speaker and echoes once audio runs).

## 2026-12-05 — v2 skin: subsurface scattering; phone light on faces

- Initial state: in v2 a phone reader's whole face went the flat colour of the feed (green, pink…): the screen's light was an additive shell painted over the head, and skin was plain Lambert, so heads had a hard grey terminator.
- `rendering/skin.ts`: `SkinMaterial` wraps direct light round the terminator, red furthest (`SKIN.reach`), so the lit/unlit edge is soft and warm. `<Paint skin>` selects it; heads, hands, ears and the flautist's skin use it.
- A reader's head gets its own `screenlit()` skin: the screen is an emissive term tinted by the skin, pooled toward the phone, scattered the same way (`SKIN.screen`, 1.2). The wash shell is ink-only now.
- Tune live in the console: `__reflection.skin.reach.value`, `__reflection.skin.screen.value`. Not in the optics panel or `rendering.json` yet.
- Echogram restyled to the mockup: pale indigo wash, white only, no text or frame; the walker is a pin, each echo a white dashed line out to its bounce (opacity by level) with a fainter dash on to the speaker. Walls, reach ring and facing wedge dropped.
- Echogram is heading-up: it turns with the walker, so the way they face is always up.
- Echogram shows every sound path while a store speaker is in reach: the direct sound (solid) and every first-order echo within 45 m, not just the 4 voiced. Paths are traced even before the first click unlocks audio (`Loudspeaker.trace`).

## 2026-12-05 — Soundboard: spectrogram and waveform

- `scope.ts` taps the store-speaker chain with two analysers: `dry` (the song as released) and `wet` (as heard, after street PA, air, echoes). They only listen, so nothing heard changes.
- `Spectrogram.tsx`: the heard song scrolling (log frequency 40 Hz–20 kHz), with the released (faint) and heard (solid) spectra drawn over it, so the filters show as the gap between the curves.
- `Oscilloscope.tsx`: released vs heard waveform.
- `Soundboard.tsx` groups them with the `Echogram` bottom left; `useRaster.ts` is the shared canvas loop. `echogram.css` became `soundboard.css`; the indigo wash is 0.7 so it reads indigo over the paving.
- Fix during build: the spectrogram's scroll used the default blend and piled alpha into solid white; it now copies.

## 2026-12-05 — Grass surface on trees and shrubs (v2 optics)

- Texture library: `foliage` set added to `scripts/pbr.ts` (ambientCG Grass004, CC0, 1.4 m tile, measured). `pnpm pbr <name…>` now fetches only the named sets and keeps the other SOURCES.md rows; only Grass004 was downloaded.
- `sward.ts`: grass's relief (bump from its luminance), roughness (rescaled from the scan's 0.26 to a waxy-leaf 0.55 mean), AO and ±50 % mottling over the plant's own colour. Mapped triplanar in world space, as plant UVs are not in metres.
- Applied to every model's leaf cards (`foliage.ts`; bark and blooms untouched) and, as `<Paint surface="foliage">`, to the planters' topiary balls and hedges. Ink look unchanged.

## 2026-12-05 — v2 paving: brick and flag scans with parallax depth

- Initial state: every paving stone wore the concrete scan, flat, tinted pale or dark.
- `pnpm pbr` gains two ambientCG sets with a height map (`relief: true` → `height.jpg`): `slabs` (Tiles084; first tried Bricks113B) for the pale slabs, `flags` (Tiles140) for the dark bands and crossings.
- `rendering/relief.ts`: parallax occlusion mapping (10 layers, linear refinement) over the height map, so joints sink and stone faces hide them at low angles. The scan is laid in the mall's frame as one sheet (slabs 3.2 m per repeat, 12 mm deep, albedo ×2.2; flags 4.8 m, one scan tile per 0.8 m stone, 8 mm deep, albedo ×1.6). Depth fades out between 15 and 60 m.
- `Pavement.tsx` in v2: one batch per stone kind, untinted, no open joints. The ink look is unchanged.
- Tune live: `__reflection.relief.depth.value` (0 = flat). Footway ribbons and the road still use the old `pavers` and `asphalt` sets.

## 2026-12-05 — Shader graph: the clicked material as a node graph (v2)

- Goal: see what a surface's material is actually doing, in the simulation, as a shader-graph editor would draw it.
- `G` or the bottom-right button opens a panel along the bottom; with it open, a click on any surface (`Probe.tsx`) shows that material's live TSL nodes (`shaderGraph.ts`): textures, maths, uniforms and constants on the left, wired into Base Colour, Normal, Roughness, Metallic, AO, Emission, Opacity, Vertex Position. Plain properties (colour, roughness) stand in where a slot has no node.
- Read-only. Drawn with React Flow (`@xyflow/react` 13, new dependency): pan, zoom, drag boxes.
- Obstacles: an inline `Fn()` (e.g. the paving's parallax march) is one "Function" box, its body is code; graphs stop at 160 nodes; the lighting model (skin scatter, leaf transmission) and the post chain are not drawn yet.

## 2026-12-05 — Pyrrosia hedges replace the box hedges

- New species `pyrrosia` (石韦, tongue fern). Each hedge bed now plants a row of mounds every 2.4 m instead of the two box tiers; size and turn come from a hash, so the shared random sequence (and every other plant's layout) is unchanged. 66 mounds in all. LOD comes free from the species path (simple ball far, model near).
- `pyrrosia.glb` (500 KB, 11.9k triangles, 2.2 × 0.9 m) built by `scripts/pyrrosia.ts` + `leafCard.ts` from PANDORA-Land's CGTrader model (Royalty Free, no AI; not CC0, recorded in models/SOURCES.md; committed at the user's choice). Bark dropped; 6k of 64k leaves kept as cards fitted by least squares to each leaf's UV patch, enlarged ×3.1; normals bent toward the mound's radius.
- Fix during build: sharp's joinChannel lost the opacity channel (leaves rendered as rectangles); alpha is now interleaved by hand and asserted.
- `foliage.ts`: leaves with their own normal map skip the grass surface. `chorus.test.ts` counts pyrrosia as a shrub.

## 2026-12-05 — Rhaphiolepis shrubs replace the topiary balls

- New species `rhaphiolepis` (车轮梅, Indian hawthorn, 0.8–1.1 m): 88 flowering shrubs stand where the clipped green balls on stems stood in the bougainvillea beds. They spend the same three random draws the balls did, so every other plant keeps its place. Balls, stems, their `Blob`/`Trunk` types and their physics solids are gone; the shrubs are solid like the other shrubs.
- `rhaphiolepis.glb` (580 KB, 12k triangles, 1.05 × 0.59 m) built by `scripts/rhaphiolepis.ts` from a CGTrader model (Royalty Free, not CC0; models/SOURCES.md). Blender converts the FBX (the OBJ export lacks vertex colours). Leaves are modelled meshes with no cut-out map, so the atlas is redrawn: the leaf outline from the model's UVs, its vein map, four greens and one pink measured from vertex colours. Grey stamen parts are dropped.
- Converter shared code moved out of `pyrrosia.ts` into `foliageCards.ts`; pyrrosia.glb rebuilds byte-identical.

## 2026-12-05 — v2: Tiles084 pale paving, marble planter rims

- Pale slabs: Bricks113B replaced by Tiles084 (`slabs` set; `bricks` removed).
- Planter rims (`Greenery.tsx`): new `marble` surface (Marble016), mapped by world position from three sides since the rims are boxes of every length; no normal map. The ink look keeps the granite wash.

## 2026-12-05 — Turf lawns; Ixora among the shrubs

- Planter lawns in v2 optics: the scanned Grass004 turf (the base of the downloaded "Fur Setting" SketchUp grass, already in the PBR library as `foliage`) as albedo, mapped by world position at 1.4 m tiles, matte, with blade bump (`sward.ts` `lawn`, surface `'lawn'`). They were flat colour before: the SVG line-art tile is dropped by v2. The ink look is unchanged. The fur itself (a SketchUp plugin effect) and the archive's aerial_grass_rock are not used.
- New species `ixora` (龙船花, 1.0–1.4 m): about one in five of the shrub spots beside the blossom mounds, chosen by a hash (13 Ixora, 75 Rhaphiolepis), so no random draws change.
- `ixora.glb` (2.9k cards, 5.8k triangles) from a CGTrader OBJ with no maps or colours. Parts told apart by size (checked in a Blender render coloured by class). Leaf pairs touching at one stem vertex split by edge-connectivity (`parts(faces, true)`); each leaf becomes three cards along its length; florets become four-petal squares in their own plane (`discCard`). Atlas layout shared in `blossomAtlas.ts`. Pyrrosia and Rhaphiolepis rebuild byte-identical.

## 2026-12-05 — Audioscape switch

- Developer mode (`) gains an "Audioscape shown / hidden" button beside Sound on/off: it hides the sound panels (Echogram, Spectrogram, Oscilloscope), remembered in localStorage `audioscape`. Shown by default.

## 2026-12-05 — Jensen's boat: a modelled skiff, on this machine only

- `scene/Skiff.tsx` loads `public/models/local/Boat.obj` (a rowing skiff with oars), scaled to the sampan's 4.6 m and sunk so its deck boards sit at the built deck's height; `Sampan.tsx` draws it for Jensen's boat in place of the built hull and deck, keeping posts, canopy and cargo. Paper material in v2.
- Obstacle: the file's material names show it comes from a commercial game, so its redistribution rights are unchecked. `public/models/local/` is git-ignored and withheld by `deploy.ts`; without the file (other machines, the published site) the built sampan is drawn.
- The walkable deck (`physics/deck.ts`) is still the built sampan's plan, not the skiff's.

## 2026-12-05 — Jensen's skiff tracked

- At the user's decision the skiff model moved from the local-only folder to `public/models/boat.obj`; the git-ignore and deploy-withhold rules for it are removed. Provenance and the open rights question are in `public/models/SOURCES.md`.

## 2026-12-05 — Grass from Grass.blend

- New texture set `turf` (scripts/turf.ts, `pnpm textures:turf <Grass.blend>`): the .blend's packed lawn photo, extracted by Blender with scripts disabled, its shading flattened and its edges cross-faded into a seamless 1.2 m tile; normal and ORM maps derived from luminance. Planter lawns (`sward.ts` `lawn`) now use it instead of Grass004; shrubs keep Grass004.
- The .blend's hair grass (730 guides × 100 children) is rebuilt as `scene/Tillers.tsx`: tufts of four single-triangle blades, 50 tufts/m², 5–10 cm, normals up, coloured by the turf under them and darker at the root. Clear of flower carpets; v2 only. About 400k triangles in one static mesh; 19.7 ms/frame measured beside a bed (not compared without it).
- Source and licence of Grass.blend still to be recorded (textures/pbr/SOURCES.md).
- Both boats (Jensen's and the empty one) now use the skiff model.

## 2026-12-05 — Paper material removed

- `rendering/substrate.ts` deleted, and with it the `paper` flag on `<Paint>`/`coat()`, the paper argument of `foliage()` and `prepare()`, `stature()` in `species.ts`, the panel's Paper folder, and the `paper` group in `tuning.ts`/`rendering.json`. Boats and trees are drawn as plain v2 materials again. `SHRUBS` is now exported, since `stature()` was its only reader.

## 2026-12-05 — Meadow from the grass-field pack

- `scripts/meadow.ts` (`pnpm models:meadow`): Blender scatters each chosen pack setting (cutted grass, small plants #1 and #2, savage flowers) on a plane; one instance of every prop gives its standing orientation (most props stand on local Y, the dandelions on X) and its own scale, baked into the mesh. The pack's Cycles materials are rewired to image colour + alpha, normals bent upward (`OWN` 0.35, else upright cards lit edge-on go black), images squared to 512 px (thin blade strips kept only 25–42 px across and vanished in the mips) and colour bled under the cut-out. 40 props, 23 textures, 730 KB.
- `scene/Meadow.tsx` replaces `Tillers.tsx`: props instanced over every lawn, clear of the flower carpets, v2 only. The pack's size per setting (particle size × hair length) × 0.32 m per unit; cut grass at 80 clumps/m², the rest at the pack's count ratios; cut-out at 0.3. 120 clumps/m² at 0.35 measured 46.7 ms/frame (possibly during loading); 80 at 0.32 measured 19.2 ms. The pack's cut grass props are mostly single blades, so the lawn reads as stubble over the turf photo, not the pack's dense field (thousands per plane).

## 2026-12-05 — Soil under the meadow, dense grass near the walker

- Planter beds' ground is now ambientCG Ground072 (`soil` in scripts/pbr.ts, CC0, 1.75 m) via `lawn()` in rendering/sward.ts; the turf photo set and `scripts/turf.ts` (`textures:turf`) are removed.
- `scene/Meadow.tsx`: a sparse layer of all four settings on every bed (40 cut clumps/m²), plus a dense cut-grass layer (2000/m², 10× the previous near density) built per bed only when the walker comes within `NEAR` (6 m) of a bed's end and freed past `NEAR + LEAVE`. Built lazily because all beds dense would be ~3.6M instances (~230 MB of matrices). `plant()` no longer copies its matrix lists per sprout (was quadratic).
- Measured: 120/m² far + 2000/m² within 12 m: 98 ms/frame; 40 far + 2000 within 6 m: 74 ms/frame (37 ms at 40 + 200 within 25 m). Too slow; open question in CONTEXT.md.

## 2026-12-05 — Rendering pipeline page (/pipeline/)

- Goal: the optics panel and the shader graph (G) in a window of their own, off the street.
- `pipeline/index.html` → `src/pipeline.tsx` → `PipelinePage.tsx`: the panel (`Rheostat`, now placeable in a container) down the left, the graph (`ShaderGraphView.tsx`, split out of `ShaderGraph.tsx`) filling the rest. Added to the Vite build inputs; `/pipeline` redirects to `/pipeline/` in dev.
- `rendering/opticsLink.ts`: a BroadcastChannel joins the two tabs (same origin, so same port). The page says hello every second and sends TUNING on each edit; the street answers a new page with its TUNING, applies edits live, sends the laid-out graph of each click, and hides its own panel and graph while the page is open (gone 3 s → shown again).
- The graph now refits once its boxes are measured and when its window is shown (`Refit`): one that arrived in a background tab was left zoomed into a corner.

## 2026-12-05 — Dirt strips with three-colour Ixora

- The pink flower carpet down each bougainvillea bed is now a strip of bare earth (`DirtStrip` in scene/Greenery.tsx): the soil scan in v2, an earth wash in the ink look. The meadow already keeps its grass 0.8 m clear of it. The `carpet` flower texture tile is removed from scene/textures.ts.
- `scripts/ixora.ts` takes a bloom colour (`red`, `yellow`, `purple`): red still writes `ixora.glb` byte-identical; the others write `ixora-yellow.glb` and `ixora-purple.glb`. New species `ixoraYellow` (黄龙船花) and `ixoraPurple` (紫龙船花), 1.0–1.4 m like the red.
- street/greenery.ts: an Ixora on the strip halfway (`STRIP_GAP` 1.1 m) between blossom mounds, colour, size and turn by hash so every seeded draw is unchanged: 35 red, 19 yellow, 33 purple on the strips (plus the 13 red beside them as before).

## 2026-12-05 — prompts.json folded into prompts.ts

- The user deleted `src/street/prompts.json`; the objectives, hints and game-over text it held are now a constant in `street/prompts.ts`, word for word, so the agenda, teardown and game-over screens are unchanged.

## 2026-12-05 — Prompts removed

- At the user's request, every prompt is gone: the objective banner (`Agenda.tsx`, `street/agenda.ts`, `agenda.css`), the game-over screen (`Gameover.tsx`), the teardown hints, and `street/prompts.ts` that held their words.
- `Teardown.tsx` now shows only the green bar and its `hold E` key, and only when a phone can be torn down (screw set held, room for the parts). Salience ranks `broke`, `hint` and `objective` removed.
- The game controller still has its `gameover` phase and `restart()`; with the burn rate paused it is unreachable, and nothing is drawn for it now. Tests for the agenda and the prompt names removed (215 → 213).

## 2026-12-05 — The world's placed things, editable in Blender

- `src/street/world.json` (+ `world.ts`, `WORLD`): a snapshot of every stationary thing that is not OpenStreetMap data — 22 beds, 11 dirt strips, 395 plants, canal and lake outlines and copings, 2 bridges, 3 seats, 3 boat stations, 87 shop bays, 10 zipline spans, 18 solar rows, 5 shacks, 10 guards' posts, 23 chairs, the PSA post, the flautist. Written by `scripts/worldSnapshot.ts` (`pnpm world:snapshot`), which runs the placers exactly as the game did at load (inside the torus cell, 5 m seam margin on roofs).
- The game reads only the snapshot: Greenery, Scene (spans, water, PSA, flautist), rooftops (now a constant `ROOFTOPS`), Shops, the fence system, store speakers, Soundscape, Flautist, physics/relief, crowd and pavement. Shop bays store their building and paving by OSM id and are joined back by `bays(street)`. The placers stay, as generators and under test.
- `pnpm world:blend` builds `blender/world.blend` (git-ignored working copy): OSM buildings (wire) and paving as unselectable reference; plants as instances of their GLB models normalised to 1 m; beds, bays, bridges, solar rows and shacks as boxes; seats, boats, guards, chairs, PSA and flautist as arrows; strips, basins, banks and spans as curves. Each object carries its record, its order and its built pose as custom properties.
- `pnpm world:read` writes world.json back. Mapping lives in TypeScript (`worldObjects.ts` out, `worldRecords.ts` back, tested in `tests/worldRoundTrip.test.ts`); `worldBlend.py` only makes and dumps objects. Unmoved objects keep their records byte-for-byte (Blender holds single precision); order is kept so shop signs and doors stay with their bays; a duplicate is a new record, a deleted object is gone; a moved solar row carries its mast foot and battery.
- Verified: build → read is byte-identical; a headless edit (plant moved 3 m, shack duplicated, chair deleted) changed exactly those records.
