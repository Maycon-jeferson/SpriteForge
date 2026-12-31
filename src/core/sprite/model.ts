export type Pixel = string
export type PixelGrid = Pixel[][]

export interface PaletteEntry {
  symbol: string
  color: string | null
}

export interface SpriteProject {
  schemaVersion: 2
  name: string
  width: number
  height: number
  fps: number
  palette: PaletteEntry[]
  frames: SpriteFrame[]
}

export interface SpriteFrame {
  id: string
  layers: SpriteLayer[]
}

export interface SpriteLayer {
  id: string
  name: string
  visible: boolean
  locked: boolean
  pixels: PixelGrid
}

export const MAX_DIMENSION = 512
export const MAX_FRAMES = 500
export const MAX_LAYERS = 64

export function createBlankGrid(width: number, height: number): PixelGrid {
  assertDimensions(width, height)
  return Array.from({ length: height }, () => Array(width).fill('.'))
}

export function cloneGrid(grid: PixelGrid): PixelGrid {
  return grid.map((row) => [...row])
}

export function assertDimensions(width: number, height: number): void {
  if (!Number.isInteger(width) || !Number.isInteger(height)) {
    throw new Error('Largura e altura devem ser números inteiros.')
  }
  if (width < 1 || height < 1 || width > MAX_DIMENSION || height > MAX_DIMENSION) {
    throw new Error(`As dimensões devem estar entre 1 e ${MAX_DIMENSION}.`)
  }
}

export function createInitialProject(name = 'Projeto sem título'): SpriteProject {
  const width = 32
  const height = 32
  const pixels = createBlankGrid(width, height)

  return {
    schemaVersion: 2,
    name,
    width,
    height,
    fps: 6,
    palette: [
      { symbol: '.', color: null },
      { symbol: '1', color: '#171717' },
      { symbol: '2', color: '#FACC15' },
      { symbol: '3', color: '#EA580C' },
      { symbol: 'a', color: '#55AA88' },
    ],
    frames: [
      {
        id: 'frame-1',
        layers: [
          {
            id: 'layer-1',
            name: 'Camada 1',
            visible: true,
            locked: false,
            pixels,
          },
        ],
      },
    ],
  }
}
