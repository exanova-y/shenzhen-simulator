# Model sources

All models are by Quaternius, licensed CC0 1.0, downloaded from Poly Pizza.
No species-accurate models exist in these packs; each is the closest form.

The plant files are slimmed by `pnpm models:slim` (scripts/slim.ts): normal,
occlusion and roughness maps removed (the toon paint never reads them), colour
maps shrunk to 256 px (bark) and 512 px (leaves) as WebP, and vertices
quantized. Re-running it on a fresh download from the pages below reproduces them.

| File              | Stands for                          | Original            | Page                            |
| ----------------- | ----------------------------------- | ------------------- | ------------------------------- |
| banyan.glb        | Chinese banyan (Ficus microcarpa)   | Twisted Tree 3      | https://poly.pizza/m/8oraKn9m0x |
| camphor.glb       | Camphor tree (Camphora officinarum) | Common Tree 1       | https://poly.pizza/m/qZtx0AHhcy |
| orchid.glb        | Orchid tree (Bauhinia × blakeana)   | Common Tree 5       | https://poly.pizza/m/t9KbsfYdXz |
| orange.glb        | Chinese orange tree (kumquat)       | Common Tree 2       | https://poly.pizza/m/aVOxaHRPWe |
| palm.glb          | Silver date palm (Phoenix sylvestris) | Phoenix_Sylvestris_Small04 | see below |
| bougainvillea.glb | Bougainvillea                       | Bush Common Flowers | https://poly.pizza/m/U1ymDy8tbY |

banyan.glb's leaf cards are re-textured by `pnpm models:banyan` (scripts/leafScatter.ts): 64 leaves from ambientCG LeafSet022 (CC0, https://ambientcg.com/view?id=LeafSet022) scattered into one 1024 px cluster with alpha, plus a normal map. Run it on the poly.pizza original; it refuses a model already re-leafed.

palm.glb is not from Poly Pizza: it is the tallest Phoenix sylvestris that
`blender/palms.py` placed in `blender/scene2.blend`, decimated from 405 k to 8 k
triangles by `blender/palmGlb.py`, then welded and quantized. Source and licence
of the Phoenix download: TODO (not recorded in palms.py).

## Hair

`hair/*.glb` are the hair of Quaternius characters (CC0 1.0), fetched from
Poly Pizza and cut out by `scripts/hair.ts`:

| File     | Source model     | Poly Pizza id |
| -------- | ---------------- | ------------- |
| parted   | Business Man     | JFrLIKqvCH    |
| tousled  | Casual Character | kZ3DmIoGip    |
| ponytail | Beach Character  | DojKLcO34E    |
| long     | Animated Woman   | qJ2gsTUBHL    |
| bob      | Animated Woman   | nIItLV9nxS    |

## Pyrrosia hedge

`pyrrosia.glb` is built by `pnpm models:pyrrosia <obj> <Maps folder>` (scripts/pyrrosia.ts)
from one of the three bushes in a third-party model. Unlike the rest of this folder it is
**not CC0**:

| File         | Stands for                      | Original                                             | Author       | License                          | Page |
| ------------ | ------------------------------- | ---------------------------------------------------- | ------------ | -------------------------------- | ---- |
| pyrrosia.glb | Tongue fern (Pyrrosia lingua), clipped hedge mound | New Plant High detail Pyrrosia Lingua Hedge Sphere (bush 03) | PANDORA-Land | CGTrader Royalty Free (no AI) | https://www.cgtrader.com/free-3d-models/plant/bush/new-plant-high-detail-pyrrosia-lingua-hedge-sphere |

Derived, not copied: bark dropped, ~6k of the 64k leaves kept, each as one card fitted to
it, leaf colour/opacity/normal maps shrunk to 1024 px WebP. The source OBJ and maps are
not committed.

## Rhaphiolepis shrub

`rhaphiolepis.glb` is built by `pnpm models:rhaphiolepis <fbx> <maps folder>`
(scripts/rhaphiolepis.ts, needs Blender) from the larger of the two shrubs in
"Rhaphiolepis_Oriental_Pink" (3ds Max/Corona, 2021), obtained from CGTrader under the
**Royalty Free** licence, as reported by the user; the archive's info.txt names no author.
Not CC0.

Derived, not copied: bark, stems and stamens dropped; ~4.5k of the 18k leaves and ~1.5k of
the 12k blossoms kept as cards. The atlas is redrawn: leaf tiles cut by the model's own
leaf outline, shaded with its vein map in four greens measured from its vertex colours,
and five-petal blossom tiles in its measured pink. The source is not committed.

## Ixora

`ixora.glb` is built by `pnpm models:ixora <obj>` (scripts/ixora.ts) from "Ixora plant set
03" (3ds Max OBJ, 2020), obtained from CGTrader under the **Royalty Free** licence, as
reported by the user; the file names no author. Not CC0. It came without maps or colours:
leaves, florets, tubes and branches are told apart by size, and the atlas (a drawn leaf
outline in four greens, four-petal florets in four scarlets) is made by the script. 414
leaves become three cards each; 1.8k of 2.9k florets are kept. Source not committed.
`ixora-yellow.glb` and `ixora-purple.glb` are the same build with golden or violet florets
(`pnpm models:ixora <obj> yellow|purple`).

`boat.obj` is the skiff every boat uses (scene/Skiff.tsx), used as downloaded: "Boat.obj", obtained
free from CGTrader, as reported by the user; exported from DAZ Studio, no author named.
Not CC0, and its rights are unverified: its material names are texture paths from the game
Black Desert Online, so it may be an asset extracted from that game. Committed at the
user's decision (2026-12-05). It came without its `.mtl` or textures; it is drawn in the
boat's wood colour.

## Meadow

`meadow.glb` is built by `pnpm models:meadow "<grass field.blend>"` (scripts/meadow.ts, needs
Blender) from the "grass field" particle pack (2018; its READ ME is a usage guide and states no
licence terms; the user reports the author is happy for it to be used). Four of its seven
settings are used, its example #1: cutted grass, small plants #1, small plants #2, savage
flowers. Changed: props stood upright as the pack's particle systems stand them, materials
reduced to image colour and alpha, normals bent upward, images squared to 512 px with colour
bled under the cut-out. The pack is not committed.
