import { cloneGrid, type PixelGrid } from './model'

export function setPixel(grid: PixelGrid, x: number, y: number, symbol: string): void {
  if (y >= 0 && y < grid.length && x >= 0 && x < grid[0].length) {
    grid[y][x] = symbol
  }
}

export function drawLine(
  grid: PixelGrid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  symbol: string,
): PixelGrid {
  const result = cloneGrid(grid)
  let dx = Math.abs(x1 - x0)
  const sx = x0 < x1 ? 1 : -1
  let dy = -Math.abs(y1 - y0)
  const sy = y0 < y1 ? 1 : -1
  let error = dx + dy

  while (true) {
    setPixel(result, x0, y0, symbol)
    if (x0 === x1 && y0 === y1) break
    const doubled = 2 * error
    if (doubled >= dy) {
      error += dy
      x0 += sx
    }
    if (doubled <= dx) {
      error += dx
      y0 += sy
    }
  }
  return result
}

export function drawRectangle(
  grid: PixelGrid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  symbol: string,
  filled: boolean,
): PixelGrid {
  const result = cloneGrid(grid)
  const left = Math.min(x0, x1)
  const right = Math.max(x0, x1)
  const top = Math.min(y0, y1)
  const bottom = Math.max(y0, y1)

  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      if (filled || x === left || x === right || y === top || y === bottom) {
        setPixel(result, x, y, symbol)
      }
    }
  }
  return result
}

export function floodFill(
  grid: PixelGrid,
  x: number,
  y: number,
  replacement: string,
): PixelGrid {
  const result = cloneGrid(grid)
  const target = result[y]?.[x]
  if (target === undefined || target === replacement) return result

  const stack: Array<[number, number]> = [[x, y]]
  while (stack.length) {
    const [currentX, currentY] = stack.pop()!
    if (
      currentY < 0 ||
      currentY >= result.length ||
      currentX < 0 ||
      currentX >= result[0].length ||
      result[currentY][currentX] !== target
    ) {
      continue
    }
    result[currentY][currentX] = replacement
    stack.push([currentX + 1, currentY], [currentX - 1, currentY], [currentX, currentY + 1], [currentX, currentY - 1])
  }
  return result
}

export function flipGrid(grid: PixelGrid, direction: 'horizontal' | 'vertical'): PixelGrid {
  if (direction === 'horizontal') {
    return grid.map((row) => [...row].reverse())
  }
  return grid.map((row) => [...row]).reverse()
}
