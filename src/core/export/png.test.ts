import { describe, expect, it } from 'vitest'
import { createSpritesheet } from './png'
import { createInitialProject } from '../sprite/model'

describe('PNG export helpers', () => {
  it('rejects invalid sprite sheet scales', () => {
    const project = createInitialProject()
    expect(() => createSpritesheet(project, 'horizontal', 0)).toThrow()
  })
})
