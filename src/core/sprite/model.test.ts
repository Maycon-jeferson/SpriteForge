import { describe, expect, it } from 'vitest'
import {
  MAX_DIMENSION,
  createBlankGrid,
  createInitialProject,
  assertDimensions,
} from './model'

describe('Sprite project model', () => {
  it('creates an independent 32x32 blank frame', () => {
    const project = createInitialProject()
    const grid = project.frames[0].layers[0].pixels
    expect(project.width).toBe(32)
    expect(project.height).toBe(32)
    expect(grid).toHaveLength(32)
    expect(grid[0]).toHaveLength(32)
  })

  it('rejects dimensions outside the safe limit', () => {
    expect(() => assertDimensions(MAX_DIMENSION + 1, 32)).toThrow()
    expect(() => assertDimensions(32, 0)).toThrow()
  })

  it('creates blank grids as independent row arrays', () => {
    const grid = createBlankGrid(2, 2)
    grid[0][0] = '1'
    expect(grid[1][0]).toBe('.')
  })
})
