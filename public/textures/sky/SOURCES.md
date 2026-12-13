# Sky artwork

`xiangyun.webp` contains four digitally painted clouds generated with OpenAI ImageGen
using the supplied INLEE 東方 reference for palette and brushwork. The two rows of
two clouds are read left to right by `src/scene/AuspiciousClouds.tsx`.

## Photographs

Hung in the sky by `src/scene/celestial.glsl.ts`; the black space round each was keyed out by
brightness with ImageMagick (alpha from luminance, soft edge), then trimmed and resized.

| File | Source | Licence |
| --- | --- | --- |
| `moon.png` (510×512) | NASA Scientific Visualization Studio, Dial-A-Moon frame 8581 (the moon on 2026-12-24, 99.6% full), `svs.gsfc.nasa.gov/vis/a000000/a005500/a005587/frames/730x730_1x1_30p/moon.8581.jpg` | Public domain (NASA) |
| `saturn.png` (1024×816) | Voyager 2 false-colour image of Saturn, NASA/JPL (1981), via a copy on people.com | Public domain (NASA/JPL) |
| `pismis24.jpg` (1159×1600) | Pismis 24 and NGC 6357, James Webb Space Telescope NIRCam, "Shining Pismis 24", `www.nasa.gov/image-article/shining-pismis-24`; resized from a copy the user supplied. Seen through the O'Neill cylinder's end windows (`src/scene/endcap.glsl.ts`); not keyed out | NASA, ESA, CSA, STScI. NASA imagery is not copyrighted; ESA/Webb releases are CC BY 4.0, so keep this credit |
| `marble.png` (512×512) | "Gas dwarf exoplanet" illustration, via `eos.org/wp-content/uploads/2023/04/gas-dwarf-exoplanet.png`; watermarked @thecelestialzoo. Cut out as a circle (not keyed: its night side is as dark as space) | An artist's illustration, not public domain: credit The Celestial Zoo, and check the licence before relying on it |
