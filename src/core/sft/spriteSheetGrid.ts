import type { FrameRegion } from './imageConversion'

export interface SpriteSheetGrid {
  frameWidth: number
  frameHeight: number
  gapX: number
  gapY: number
  offsetX: number
  offsetY: number
}

export function spriteSheetGridSize(
  width: number,
  height: number,
  grid: SpriteSheetGrid,
) {
  const { frameWidth, frameHeight, gapX, gapY, offsetX, offsetY } = grid
  if (
    frameWidth < 1 ||
    frameHeight < 1 ||
    gapX < 0 ||
    gapY < 0 ||
    offsetX < 0 ||
    offsetY < 0 ||
    offsetX + frameWidth > width ||
    offsetY + frameHeight > height
  ) {
    return { columns: 0, rows: 0 }
  }
  return {
    columns: Math.floor((width - offsetX + gapX) / (frameWidth + gapX)),
    rows: Math.floor((height - offsetY + gapY) / (frameHeight + gapY)),
  }
}

export function frameRegionsFromGrid(
  width: number,
  height: number,
  grid: SpriteSheetGrid,
): FrameRegion[] {
  const { frameWidth, frameHeight, gapX, gapY, offsetX, offsetY } = grid
  const { columns, rows } = spriteSheetGridSize(width, height, grid)
  if (columns < 1 || rows < 1) return []
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => ({
      x: offsetX + column * (frameWidth + gapX),
      y: offsetY + row * (frameHeight + gapY),
      width: frameWidth,
      height: frameHeight,
    })),
  ).flat()
}
