import { describe, expect, it } from 'vitest'
import { drawLine, drawRectangle, floodFill, flipGrid } from './drawing'
import { createBlankGrid } from './model'

describe('drawing operations', () => {
  it('draws a horizontal line without mutating the source', () => {
    const source = createBlankGrid(5, 5)
    const result = drawLine(source, 1, 2, 3, 2, '1')
    expect(result[2].slice(1, 4)).toEqual(['1', '1', '1'])
    expect(source[2].slice(1, 4)).toEqual(['.', '.', '.'])
  })

  it('draws a filled rectangle', () => {
    const result = drawRectangle(createBlankGrid(4, 4), 1, 1, 2, 2, '2', true)
    expect(result[1].slice(1, 3)).toEqual(['2', '2'])
    expect(result[2].slice(1, 3)).toEqual(['2', '2'])
  })

  it('fills only the connected region', () => {
    const source = createBlankGrid(3, 3)
    const result = floodFill(source, 0, 0, 'a')
    expect(result.flat()).toEqual(Array(9).fill('a'))
  })

  it('flips horizontally and vertically', () => {
    const source = [
      ['1', '.', '.'],
      ['.', '.', '.'],
    ]
    expect(flipGrid(source, 'horizontal')[0]).toEqual(['.', '.', '1'])
    expect(flipGrid(source, 'vertical')[1]).toEqual(['1', '.', '.'])
  })
})
