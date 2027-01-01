import { createInitialProject, type PaletteEntry, type SpriteProject } from '../sprite/model'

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
