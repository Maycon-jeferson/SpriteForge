import { describe, expect, it } from 'vitest'
import { addLayer, createLayer, duplicateLayer, moveLayer, removeLayer } from './operations'
import { createInitialProject } from '../sprite/model'

describe('layer operations', () => {
  it('creates an independent blank layer', () => {
    const project = createInitialProject()
    const layer = createLayer(project.width, project.height, 'Detalhes', 'layer-2')
    layer.pixels[0][0] = '1'
    expect(project.frames[0].layers[0].pixels[0][0]).toBe('.')
  })

  it('duplicates layer pixels without sharing row arrays', () => {
    const project = createInitialProject()
    const original = project.frames[0].layers[0]
    original.pixels[0][0] = '2'
    const copy = duplicateLayer(original, 'layer-copy')
    copy.pixels[0][0] = '1'
    expect(original.pixels[0][0]).toBe('2')
  })

  it('adds, reorders and removes layers', () => {
    const project = createInitialProject()
    let frame = project.frames[0]
    frame = addLayer(frame, createLayer(project.width, project.height, 'Nova', 'layer-2'))
    frame = moveLayer(frame, 'layer-1', 'up')
    expect(frame.layers[0].id).toBe('layer-2')
    frame = removeLayer(frame, 'layer-2')
    expect(frame.layers).toHaveLength(1)
  })
})
