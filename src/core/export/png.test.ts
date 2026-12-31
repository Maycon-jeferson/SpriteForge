// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFrameCanvas, createSpritesheet } from './png'
import { createInitialProject } from '../sprite/model'

const fillOperations: Array<{ color: string; x: number; y: number; width: number; height: number }> = []
const context = {
  fillStyle: '',
  imageSmoothingEnabled: true,
  clearRect: vi.fn(),
  fillRect(x: number, y: number, width: number, height: number) {
    fillOperations.push({ color: String(this.fillStyle), x, y, width, height })
  },
}

afterEach(() => {
  fillOperations.length = 0
  vi.restoreAllMocks()
})

describe('PNG export helpers', () => {
  it('exports visible layers with transparency intact', () => {
    const project = createInitialProject()
    project.width = 2
    project.height = 1
    const layer = project.frames[0].layers[0]
    layer.pixels = [['1', '.']]
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    )

    const canvas = createFrameCanvas(project, project.frames[0])

    expect(canvas.width).toBe(2)
    expect(canvas.height).toBe(1)
    expect(fillOperations).toEqual([{ color: '#171717', x: 0, y: 0, width: 1, height: 1 }])
  })

  it('places frames horizontally and vertically at frame-sized offsets', () => {
    const project = createInitialProject()
    project.width = 1
    project.height = 1
    project.frames[0].layers[0].pixels = [['1']]
    const second = structuredClone(project.frames[0])
    second.id = 'frame-2'
    second.layers[0].pixels = [['2']]
    project.frames.push(second)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    )

    const horizontal = createSpritesheet(project, 'horizontal')
    expect(horizontal.width).toBe(2)
    expect(fillOperations.map((operation) => [operation.x, operation.y, operation.color])).toEqual([
      [0, 0, '#171717'],
      [1, 0, '#FACC15'],
    ])

    fillOperations.length = 0
    const vertical = createSpritesheet(project, 'vertical')
    expect(vertical.height).toBe(2)
    expect(fillOperations.map((operation) => [operation.x, operation.y, operation.color])).toEqual([
      [0, 0, '#171717'],
      [0, 1, '#FACC15'],
    ])
  })

  it('rejects invalid scales and export canvases above the safe area limit', () => {
    const project = createInitialProject()
    expect(() => createSpritesheet(project, 'horizontal', 0)).toThrow()
    project.width = 512
    project.height = 512
    expect(() => createFrameCanvas(project, project.frames[0], 32)).toThrow(/limite seguro/)
  })
})
