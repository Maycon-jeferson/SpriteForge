import { cloneGrid, type PixelGrid } from '../core/sprite/model'
import type { Point, SelectionRect } from './types'

export function selectionFromPoints(start: Point, end: Point): SelectionRect {
  const x = Math.min(start.x, end.x)
  const y = Math.min(start.y, end.y)
  return {
    x,
    y,
    width: Math.abs(end.x - start.x) + 1,
    height: Math.abs(end.y - start.y) + 1,
  }
}

export function moveSelectionPixels(
  grid: PixelGrid,
  selection: SelectionRect,
  delta: Point,
): PixelGrid {
  const result = cloneGrid(grid)
  for (let y = selection.y; y < selection.y + selection.height; y += 1) {
    for (let x = selection.x; x < selection.x + selection.width; x += 1) {
      result[y][x] = '.'
    }
  }
  for (let y = 0; y < selection.height; y += 1) {
    for (let x = 0; x < selection.width; x += 1) {
      result[selection.y + delta.y + y][selection.x + delta.x + x] =
        grid[selection.y + y][selection.x + x]
    }
  }
  return result
}
