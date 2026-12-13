import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Trade } from '../street/economics.ts'
import { CHROMA } from '../chroma/gamut.ts'

const TRADE = CHROMA.signs.trade

interface Shop {
  zh: string
  en: string
  color: string
  ink?: string
}

interface Trading extends Shop {
  // Each trade has a row in the tariff, so whatever a sign says, the shop deals in it.
  en: Trade
}

// Generic trades found in the Huaqiangbei markets, one to a bay.
const SHOPS: Trading[] = [
  {
    zh: '手机维修',
    en: 'PHONE REPAIR',
    color: TRADE.phoneRepair.board,
    ink: TRADE.phoneRepair.ink,
  },
  { zh: '电子元器件', en: 'COMPONENTS', color: TRADE.components.board, ink: TRADE.components.ink },
  {
    zh: '数码配件',
    en: 'DIGITAL ACCESSORIES',
    color: TRADE.digitalAccessories.board,
    ink: TRADE.digitalAccessories.ink,
  },
  { zh: '无人机', en: 'DRONES', color: TRADE.drones.board, ink: TRADE.drones.ink },
  {
    zh: '电脑城',
    en: 'COMPUTER MALL',
    color: TRADE.computerMall.board,
    ink: TRADE.computerMall.ink,
  },
  {
    zh: 'LED 显示屏',
    en: 'LED DISPLAYS',
    color: TRADE.ledDisplays.board,
    ink: TRADE.ledDisplays.ink,
  },
  {
    zh: '安防监控',
    en: 'SECURITY CAMERAS',
    color: TRADE.securityCameras.board,
    ink: TRADE.securityCameras.ink,
  },
  {
    zh: '智能手表',
    en: 'SMART WATCHES',
    color: TRADE.smartWatches.board,
    ink: TRADE.smartWatches.ink,
  },
  { zh: '耳机音响', en: 'AUDIO', color: TRADE.audio.board, ink: TRADE.audio.ink },
  {
    zh: '芯片批发',
    en: 'CHIPS WHOLESALE',
    color: TRADE.chipsWholesale.board,
    ink: TRADE.chipsWholesale.ink,
  },
  { zh: '充电宝', en: 'POWER BANKS', color: TRADE.powerBanks.board, ink: TRADE.powerBanks.ink },
  { zh: '开发板', en: 'DEV BOARDS', color: TRADE.devBoards.board, ink: TRADE.devBoards.ink },
]

/** Which trade an unleased bay is given. 5 is coprime with the 12 trades, so neighbours differ. */
export const signOf = (bay: number) => (bay * 5) % SHOPS.length

/** The trade of an unleased bay's shop, which decides what it buys and sells (tariff.ts). */
export const tradeOf = (bay: number): Trade => SHOPS[signOf(bay)].en

// 8:1 matches the sign board of a typical 8 m bay closely enough not to look stretched.
const WIDTH = 1024
const HEIGHT = 128

function paint(shop: Shop): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')!
  context.fillStyle = shop.color
  context.fillRect(0, 0, WIDTH, HEIGHT)
  context.fillStyle = shop.ink ?? CHROMA.signs.ink
  context.textBaseline = 'middle'
  context.font = `bold 76px 'PingFang SC', 'Microsoft YaHei', sans-serif`
  // Long names are squeezed rather than overflowing the board.
  const zhWidth = Math.min(context.measureText(shop.zh).width, WIDTH * 0.6)
  context.fillText(shop.zh, 40, HEIGHT / 2 + 4, zhWidth)
  const offset = 40 + zhWidth + 36
  context.font = `600 44px system-ui, sans-serif`
  context.fillText(shop.en, offset, HEIGHT / 2 + 8, WIDTH - offset - 30)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** One texture per generic trade; the bays cycle through them. */
export function signTextures(): CanvasTexture[] {
  return SHOPS.map(paint)
}

/** Name plate over a building entrance: gilt name on a dark board, 入口 beneath it on the right. */
export function nameplate(name: string): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = WIDTH / 4 // the plate is ~4.5:1 on an 8 m bay
  const context = canvas.getContext('2d')!
  context.fillStyle = CHROMA.signs.nameplateBoard
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.strokeStyle = CHROMA.signs.nameplateFrame
  context.lineWidth = 8
  context.strokeRect(12, 12, canvas.width - 24, canvas.height - 24)
  context.fillStyle = CHROMA.signs.nameplateGilt
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.font = `bold 132px 'PingFang SC', 'Microsoft YaHei', serif`
  context.fillText(name, canvas.width / 2, canvas.height * 0.44, canvas.width - 80)
  context.textAlign = 'right'
  context.font = `600 40px 'PingFang SC', 'Microsoft YaHei', sans-serif`
  context.fillText('入口', canvas.width - 48, canvas.height * 0.84)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
