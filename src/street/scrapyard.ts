export interface Yard {
  zh: string
  en: string
  color: string
  ink?: string
  stock: { zh: string; en: string }[]
  note: { zh: string; en: string }
}

// Invented rooftop salvage traders. Each specialises in one teardown stream, as the real
// 回收 trade around 华强北 splits by part type rather than by device.
export const YARDS: Yard[] = [
  {
    zh: '老陈电子回收',
    en: 'OLD CHEN E-SALVAGE',
    color: '#c92a2a',
    stock: [
      { zh: '旧手机', en: 'OLD PHONES' },
      { zh: '主板', en: 'MOTHERBOARDS' },
      { zh: '电池', en: 'BATTERIES' },
      { zh: '充电器', en: 'CHARGERS' },
    ],
    note: { zh: '高价回收 旧手机 主板', en: 'TOP PRICE FOR OLD PHONES & BOARDS' },
  },
  {
    zh: '鑫源拆机料',
    en: 'XINYUAN PULLED PARTS',
    color: '#1864ab',
    stock: [
      { zh: '拆机屏', en: 'PULLED SCREENS' },
      { zh: '排线', en: 'FLEX CABLES' },
      { zh: '摄像头', en: 'CAMERA MODULES' },
      { zh: '尾插', en: 'CHARGE PORTS' },
    ],
    note: { zh: '拆机件 批发零售 量大从优', en: 'PULLED PARTS, BULK DISCOUNT' },
  },
  {
    zh: '恒达显示器回收',
    en: 'HENGDA MONITOR SALVAGE',
    color: '#2b8a3e',
    stock: [
      { zh: '旧显示器', en: 'CRT MONITORS' },
      { zh: '显像管', en: 'PICTURE TUBES' },
      { zh: '液晶屏', en: 'LCD PANELS' },
    ],
    note: { zh: '收旧电视 旧显示器 上门拉货', en: 'OLD TVS & MONITORS, WE COLLECT' },
  },
  {
    zh: '金盘数据回收',
    en: 'GOLDEN PLATTER DRIVES',
    color: '#f1c40f',
    ink: '#212529',
    stock: [
      { zh: '硬盘', en: 'HARD DRIVES' },
      { zh: '内存条', en: 'RAM' },
      { zh: '固态硬盘', en: 'SSDS' },
      { zh: '服务器主板', en: 'SERVER BOARDS' },
      { zh: '显卡', en: 'GRAPHICS CARDS' },
    ],
    note: { zh: '硬盘 内存 现金收购', en: 'CASH FOR DRIVES & RAM' },
  },
  {
    zh: '再生线路板',
    en: 'REBORN PCB SCRAP',
    color: '#087f5b',
    stock: [
      { zh: '废旧线路板', en: 'SCRAP PCBS' },
      { zh: '拆机芯片', en: 'PULLED CHIPS' },
      { zh: '镀金脚', en: 'GOLD FINGERS' },
      { zh: '电解电容', en: 'CAPACITORS' },
    ],
    note: { zh: '线路板 按吨收 价格面议', en: 'BOARDS BY THE TONNE, PRICE NEGOTIABLE' },
  },
]

export const CELL_PLATE = { zh: '滑索发电 · 储能柜', en: 'ZIPLINE GENERATOR · STORAGE' }

export const DANGER = { zh: '高压危险', en: 'DANGER HIGH VOLTAGE' }
