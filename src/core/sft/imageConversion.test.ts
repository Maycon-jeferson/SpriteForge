import { describe, expect, it } from 'vitest'
import { convertRgbaToSftSpriteSheet, detectSpriteSheetFrames } from './imageConversion'

function createTwoFrameSheet(): Uint8ClampedArray {
  const width = 5
  const height = 2
  const rgba = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (const x of [0, 1]) {
      const offset = (y * width + x) * 4
      rgba.set([255, 0, 0, 255], offset)
    }
    for (const x of [3, 4]) {
      const offset = (y * width + x) * 4
      rgba.set([0, 0, 255, 255], offset)
    }
  }
  return rgba
}

describe('SFT image conversion', () => {
  it('detects equal-sized cells separated by transparent gutters and converts them to frames', () => {
    const rgba = createTwoFrameSheet()
    const regions = detectSpriteSheetFrames(rgba, 5, 2)
    const result = convertRgbaToSftSpriteSheet(rgba, 5, 2, 'Walk')

    expect(regions).toEqual([
      { x: 0, y: 0, width: 2, height: 2 },
      { x: 3, y: 0, width: 2, height: 2 },
    ])
    expect(result.detectedFrameCount).toBe(2)
    expect(result.project.width).toBe(2)
    expect(result.project.height).toBe(2)
    expect(result.project.frames).toHaveLength(2)
    expect(result.project.frames[0].layers[0].pixels).toEqual([['!', '!'], ['!', '!']])
    expect(result.project.frames[1].layers[0].pixels).toEqual([['"', '"'], ['"', '"']])
  })

  it('keeps an image as one frame when no transparent separator is found', () => {
    const rgba = new Uint8ClampedArray(2 * 2 * 4)
    rgba.set([
      255, 0, 0, 255, 0, 255, 0, 255,
      0, 0, 255, 255, 255, 255, 0, 255,
    ])

    expect(detectSpriteSheetFrames(rgba, 2, 2)).toBeNull()
    expect(convertRgbaToSftSpriteSheet(rgba, 2, 2, 'Single').detectedFrameCount).toBe(1)
  })

  it('does not infer a grid when transparent gaps produce cells with different sizes', () => {
    const rgba = new Uint8ClampedArray(6 * 2 * 4)
    for (let y = 0; y < 2; y += 1) {
      for (const x of [0, 1, 3, 4, 5]) {
        rgba[(y * 6 + x) * 4 + 3] = 255
      }
    }

    expect(detectSpriteSheetFrames(rgba, 6, 2)).toBeNull()
  })
})
