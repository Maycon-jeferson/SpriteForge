import { describe, expect, it } from 'vitest'
import { addFrame, createFrame, duplicateFrame, moveFrame, removeFrame } from './operations'
import { createInitialProject } from '../sprite/model'

describe('animation frame operations', () => {
  it('creates a blank frame with an independent layer', () => {
    const project = createInitialProject()
    const frame = createFrame(project.width, project.height, 'frame-2')
    frame.layers[0].pixels[0][0] = '1'
    expect(project.frames[0].layers[0].pixels[0][0]).toBe('.')
  })

  it('duplicates pixels independently', () => {
    const original = createInitialProject().frames[0]
    original.layers[0].pixels[0][0] = '2'
    const copy = duplicateFrame(original, 'frame-copy')
    copy.layers[0].pixels[0][0] = 'a'
    expect(original.layers[0].pixels[0][0]).toBe('2')
  })

  it('adds, reorders and removes frames', () => {
    let project = createInitialProject()
    project = addFrame(project, createFrame(project.width, project.height, 'frame-2'))
    project = moveFrame(project, 1, 0)
    expect(project.frames[0].id).toBe('frame-2')
    project = removeFrame(project, 0)
    expect(project.frames).toHaveLength(1)
  })
})
