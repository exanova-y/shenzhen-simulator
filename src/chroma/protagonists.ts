// The named figures and what they carry.
// Shared colours by name from palette.ts, the rest as #rrggbb; gathered into CHROMA by gamut.ts.
// What the figures wear is the garden's Ancient Greek palette (G); skin, hair and props stay as they are.
import { ANCIENT_GREEK as G, SPRING } from './palette.ts'
export const PROTAGONISTS = {
  jensen: {
    // Jensen Huang's figure (scene/Jensen.tsx); the loader sprite (JensenLoader.tsx) borrows these.
    skin: '#f0c8a0',
    hair: '#cfcfcc',
    ink: '#15161a', // expression.ink
    shoe: G.vanillaBeanBrown,
    cardBoard: '#2b2d31',
    cardPlate: '#76b900',
    // The green shroud plate of the GPU he holds out.
    eyeWhite: '#ffffff', // eyes.white
    brow: '#8b8b88',
  },
  jensenJacket: {
    // Jensen's leather jacket (scene/JensenJacket.tsx).
    hide: G.vanillaBeanBrown,
    seam: '#050506',
    metal: '#b9bcc4',
    // Zip, pull and hem hardware.
  },
  jensenLoader: {
    // The flat SVG Jensen running with a GPU, shown while the scene loads (JensenLoader.tsx).
    ink: '#15161a', // expression.ink
    skin: '#f0c8a0', // jensen.skin
    hair: '#cfcfcc', // jensen.hair
    hide: G.vanillaBeanBrown,
    // The jacket and sleeves: a touch lighter than the 3D hide so the outline still reads.
    metal: '#b9bcc4', // jensenJacket.metal
    seam: '#050506', // jensenJacket.seam
    cardBoard: '#2b2d31', // jensen.cardBoard
    cardPlate: '#76b900', // jensen.cardPlate
    fanCross: '#3a3c42',
    eyeWhite: '#ffffff', // eyes.white
    brow: '#8b8b88', // jensen.brow
    shadow: '#000000',
    // Ground shadow under the runner; its opacity (0x22/255) stays in code.
    dust: '#c9bfa5',
    farLeg: G.vanillaBeanBrown,
    nearLeg: G.westCoast,
    leatherGloss: G.westCoast,
    // The glossy streak down the jacket's leather.
  },
  jensenDecoyCPU: {
    // The AMD FX-9590 swapped into Jensen's hand (scene/JensenDecoyCPU.tsx).
    lid: '#c9ccd1',
    lidLettering: '#1a1a1a',
    wattage: '#c4361b',
    // The red '220W' printed on the lid.
    substrate: '#1f6b3a',
    lidTint: '#ffffff',
    // Material colour under the printed lid texture; white shows the print as drawn.
  },
  flautist: {
    // The street flautist and his dizi (scene/Flautist.tsx).
    white: G.herbalist,
    cardboard: '#b98d56',
    bamboo: '#c9a45c',
    thread: '#8f1d1d',
    // The silk bindings round the dizi.
    skin: '#d8a982',
    hair: '#dcdad4',
    undershirt: '#f1efe8',
    trousers: G.westCoast,
    fingerHoles: '#2a1c10',
    knot: '#c4161c',
    // The 中国结 and tassel hanging from the dizi.
  },
  flautistAlms: {
    // The flautist's pitch: enamel mug, payment code, lettered carton (scene/FlautistAlms.tsx).
    enamel: '#f4f2ec',
    rim: '#2f5fa8',
    ink: '#15161a', // expression.ink
    carton: '#c99d63',
    payCard: '#1aad19',
    // WeChat green behind the QR-like code.
    payPaper: '#ffffff',
    // The code's white margin, finder squares and caption.
    mugLettering: '#c4161c', // flautist.knot
    goldCoin: '#d9b24a',
    silverCoin: '#c9ccd1',
    easelLeg: '#3a3a40',
    textureTint: '#ffffff',
    // Material colour under the code and carton textures; white shows them as drawn.
  },
  flautistNotes: {
    // Music notes rising from the flute (scene/FlautistNotes.tsx).
    ink: '#15161a', // expression.ink
    rim: '#fffdf6', // bubble.paper
  },
  flautistArticulations: {
    // The speaking mouth (scene/FlautistArticulations.tsx).
    ink: '#15161a', // expression.ink
  },
  guzey: {
    // Alexey Guzey's cutout, coffee and book (scene/Guzey.tsx).
    knit: G.honeyHaven,
    rib: G.favouriteAle,
    scarf: G.sageGreenGrey,
    navy: '#1d2b4f',
    // The cover of Gaidar's book.
    coverLettering: '#f2f2ee',
    coverRule: '#e9b44c',
    // The book he pulls out once the first is stolen (scene/GuzeyBook.tsx).
    nextCover: '#7a2320',
    nextLettering: '#f2e6c8',
    skin: '#f2cdb4',
    hair: '#d9b46a',
    trousers: G.westCoast,
    cup: '#f4f1ea',
    cupSleeve: '#9a6a3c',
    cupLid: '#2b2b30',
    pages: '#f2f2ee',
    coverTint: '#ffffff',
    // Material colour under the cover texture; white shows it as drawn.
  },
  narrator: {
    // The walker's own forearms and hands, gesturing at Alexey (scene/NarratorArms.tsx).
    sleeve: G.sageGreenGrey,
    cuff: G.westCoast,
    skin: '#e8c3a2',
    // The string of firecrackers thrown at Alexey (scene/Firecrackers.tsx): red paper tubes with
    // a gold band, the flash each pops with, and the red shreds they leave.
    cracker: '#d3202b',
    crackerBand: '#e9b949',
    crackerFlash: '#fff0b0',
  },
  yudhister: {
    // Yudhister's cutout and his two books (scene/Yudhister.tsx).
    skin: '#b9794f',
    hair: '#17120f',
    shirt: G.sageGreenGrey,
    trousers: G.vanillaBeanBrown,
    wakeCloth: '#2f5a3a',
    wakeLetters: '#efe3bf',
    // Finnegans Wake: green cloth binding and its lettering.
    recoltesPaper: '#f3ead2',
    recoltesInk: '#7a2e22',
    recoltesAuthor: '#2a2a2a',
    coverTint: '#ffffff',
    // Material colour under the cover textures; white shows them as drawn.
  },
  yudkowsky: {
    // Eliezer Yudkowsky's cutout and hat (scene/Yudkowsky.tsx).
    hair: '#4a3426',
    black: G.vanillaBeanBrown,
    // Hat and coat.
    skin: '#f0cdb2',
    hatBand: G.westCoast,
    shirt: G.herbalist,
  },
  bubble: {
    // Speech bubbles drawn on canvas (scene/bubble.ts).
    paper: '#fffdf6',
    outline: '#15161a', // expression.ink
    // The walker's words across the screen (LiveCaption.tsx); was terminal green #39ff14.
    caption: SPRING.freshGreen,
  },
  phone: {
    // Phones in people's hands (scene/Phone.tsx).
    body: '#15161a', // expression.ink
    screen: '#9fd8ff',
  },
  playing: {
    // Debug ring round the loudspeaker being heard (scene/Playing.tsx).
    playing: '#3dff7a',
    // The player is producing the song.
    silent: '#ffb020',
    // A song is due but silent: loading, or blocked by autoplay.
  },
  glider: {
    // The hang-glider (scene/Glider.tsx).
    sail: '#e9e3d2',
    tube: '#3a3d44',
  },
  astride: {
    // The riding pose of a cutout figure. Read by src/scene/Astride.tsx.
    ink: '#15161a', // cutout.ink
  },
}
