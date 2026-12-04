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
| palm.glb          | Royal palm (Roystonea regia)        | Palm Tree 1         | https://poly.pizza/m/DsrrAYmucG |
| bougainvillea.glb | Bougainvillea                       | Bush Common Flowers | https://poly.pizza/m/U1ymDy8tbY |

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
