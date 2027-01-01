import {
  createInitialProject,
  MAX_FRAMES,
  MAX_DIMENSION,
  type PaletteEntry,
  type SpriteProject,
} from '../sprite/model'

export interface FrameRegion {
  x: number
  y: number
  width: number
  height: number
}

interface ColorCount {
  r: number
  g: number
  b: number
  count: number
}

function channelRange(colors: ColorCount[], channel: 'r' | 'g' | 'b'): number {
  let min = 255
  let max = 0
  for (const color of colors) {
    min = Math.min(min, color[channel])
    max = Math.max(max, color[channel])
  }
  return max - min
}

function splitColorBoxes(colors: ColorCount[], maxColors: number): ColorCount[][] {
  const boxes = [colors]
  while (boxes.length < maxColors) {
    let selectedIndex = -1
    let selectedChannel: 'r' | 'g' | 'b' = 'r'
    let selectedScore = -1
    for (let index = 0; index < boxes.length; index += 1) {
      const box = boxes[index]
      if (box.length < 2) continue
      const channel = (['r', 'g', 'b'] as const).reduce((best, candidate) =>
        channelRange(box, candidate) > channelRange(box, best) ? candidate : best,
      'r')
      const score = channelRange(box, channel) * Math.log2(box.reduce((sum, color) => sum + color.count, 0) + 1)
      if (score > selectedScore) {
        selectedScore = score
        selectedIndex = index
        selectedChannel = channel
      }
    }
    if (selectedIndex < 0) break

    const box = boxes[selectedIndex].slice().sort((a, b) => a[selectedChannel] - b[selectedChannel])
    const total = box.reduce((sum, color) => sum + color.count, 0)
    let accumulated = 0
    let splitIndex = 1
    for (; splitIndex < box.length; splitIndex += 1) {
      accumulated += box[splitIndex - 1].count
      if (accumulated >= total / 2) break
    }
    const safeSplitIndex = Math.max(1, Math.min(box.length - 1, splitIndex))
    boxes.splice(selectedIndex, 1, box.slice(0, safeSplitIndex), box.slice(safeSplitIndex))
  }
  return boxes
}

function colorHex({ r, g, b }: ColorCount): string {
  return `#${[r, g, b].map((value) => Math.round(value).toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

function occupiedRanges(length: number, isOccupied: (index: number) => boolean): Array<[number, number]> {
  const ranges: Array<[number, number]> = []
  let start = -1
  for (let index = 0; index <= length; index += 1) {
    if (index < length && isOccupied(index)) {
      if (start < 0) start = index
    } else if (start >= 0) {
      ranges.push([start, index])
      start = -1
    }
  }
  return ranges
}

export function detectSpriteSheetFrames(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): FrameRegion[] | null {
  const columns = occupiedRanges(width, (x) => {
    for (let y = 0; y < height; y += 1) {
      if (rgba[(y * width + x) * 4 + 3] >= 128) return true
    }
    return false
  })
  const rows = occupiedRanges(height, (y) => {
    for (let x = 0; x < width; x += 1) {
      if (rgba[(y * width + x) * 4 + 3] >= 128) return true
    }
    return false
  })

  if (columns.length * rows.length < 2) return null
  const frameWidth = columns[0][1] - columns[0][0]
  const frameHeight = rows[0][1] - rows[0][0]
  if (
    columns.some(([start, end]) => end - start !== frameWidth) ||
    rows.some(([start, end]) => end - start !== frameHeight) ||
    columns.some(([start], index) =>
      index > 0 && start - columns[index - 1][1] !== columns[1][0] - columns[0][1],
    ) ||
    rows.some(([start], index) =>
      index > 0 && start - rows[index - 1][1] !== rows[1][0] - rows[0][1],
    )
  ) {
    return null
  }
  if (columns.length * rows.length > MAX_FRAMES) {
    return null
  }

  return rows.flatMap(([yStart, yEnd]) =>
    columns.map(([xStart, xEnd]) => ({
      x: xStart,
      y: yStart,
      width: xEnd - xStart,
      height: yEnd - yStart,
    })),
  )
}

export function convertRgbaToSftProject(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  name: string,
): SpriteProject {
  const symbols = Array.from({ length: 94 }, (_, index) => String.fromCharCode(index + 33))
    .filter((symbol) => symbol !== '#' && symbol !== '=' && symbol !== '.')
  const maxColors = symbols.length
  const histogram = new Map<number, ColorCount>()
  for (let offset = 0; offset < rgba.length; offset += 4) {
    if (rgba[offset + 3] < 128) continue
    const r = rgba[offset]
    const g = rgba[offset + 1]
    const b = rgba[offset + 2]
    const key = (r << 16) | (g << 8) | b
    const existing = histogram.get(key)
    if (existing) existing.count += 1
    else histogram.set(key, { r, g, b, count: 1 })
  }

  const boxes = histogram.size > maxColors
    ? splitColorBoxes([...histogram.values()], maxColors)
    : [...histogram.values()].map((color) => [color])
  const quantizedColors = boxes.map((box) => {
    const count = box.reduce((sum, color) => sum + color.count, 0)
    return {
      r: box.reduce((sum, color) => sum + color.r * color.count, 0) / count,
      g: box.reduce((sum, color) => sum + color.g * color.count, 0) / count,
      b: box.reduce((sum, color) => sum + color.b * color.count, 0) / count,
      count,
    }
  })
  const palette: PaletteEntry[] = [{ symbol: '.', color: null }, ...quantizedColors.map((color, index) => ({
    symbol: symbols[index],
    color: colorHex(color),
  }))]
  const pixels = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const offset = (y * width + x) * 4
      if (rgba[offset + 3] < 128 || quantizedColors.length === 0) return '.'
      let bestIndex = 0
      let bestDistance = Number.POSITIVE_INFINITY
      for (let index = 0; index < quantizedColors.length; index += 1) {
        const color = quantizedColors[index]
        const rDiff = rgba[offset] - color.r
        const gDiff = rgba[offset + 1] - color.g
        const bDiff = rgba[offset + 2] - color.b
        const distance = rDiff * rDiff + gDiff * gDiff + bDiff * bDiff
        if (distance < bestDistance) {
          bestDistance = distance
          bestIndex = index
        }
      }
      return symbols[bestIndex]
    }),
  )

  const project = createInitialProject(name)
  project.width = width
  project.height = height
  project.palette = palette
  project.frames[0].layers[0].pixels = pixels
  project.frames[0].layers[0].name = 'Imagem'
  return project
}

export function convertRgbaToSftSpriteSheet(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  name: string,
): { project: SpriteProject; detectedFrameCount: number } {
  const regions = detectSpriteSheetFrames(rgba, width, height)
  if (!regions) {
    return {
      project: convertRgbaToSftProject(rgba, width, height, name),
      detectedFrameCount: 1,
    }
  }

  return convertRgbaToSftRegions(rgba, width, height, name, regions)
}

export function convertRgbaToSftRegions(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  name: string,
  regions: FrameRegion[],
): { project: SpriteProject; detectedFrameCount: number } {
  if (regions.length === 0) throw new Error('A grade não contém nenhum frame.')
  if (regions.length > MAX_FRAMES) {
    throw new Error(`Uma animação pode conter no máximo ${MAX_FRAMES} frames.`)
  }
  const frameWidth = regions[0].width
  const frameHeight = regions[0].height
  if (
    frameWidth < 1 ||
    frameHeight < 1 ||
    frameWidth > MAX_DIMENSION ||
    frameHeight > MAX_DIMENSION
  ) {
    throw new Error('As dimensões dos frames devem estar entre 1 e 512 pixels.')
  }
  for (const region of regions) {
    if (
      !Number.isInteger(region.x) ||
      !Number.isInteger(region.y) ||
      !Number.isInteger(region.width) ||
      !Number.isInteger(region.height) ||
      region.x < 0 ||
      region.y < 0 ||
      region.width !== frameWidth ||
      region.height !== frameHeight ||
      region.x + region.width > width ||
      region.y + region.height > height
    ) {
      throw new Error('A grade de frames tem dimensões ou posições inválidas.')
    }
  }

  const converted = convertRgbaToSftProject(rgba, width, height, name)
  const firstLayer = converted.frames[0].layers[0]
  converted.width = frameWidth
  converted.height = frameHeight
  converted.frames = regions.map((region, index) => ({
    id: `frame-${index + 1}`,
    layers: [{
      ...firstLayer,
      id: `frame-${index + 1}-layer-1`,
      pixels: firstLayer.pixels
        .slice(region.y, region.y + region.height)
        .map((row) => row.slice(region.x, region.x + region.width)),
    }],
  }))
  return { project: converted, detectedFrameCount: regions.length }
}
