import { cloneGrid, createBlankGrid, MAX_FRAMES, type SpriteFrame, type SpriteProject } from '../sprite/model'

export function createFrame(width: number, height: number, id: string): SpriteFrame {
  return {
    id,
    layers: [
      {
        id: `${id}-layer-1`,
        name: 'Camada 1',
        visible: true,
        locked: false,
        pixels: createBlankGrid(width, height),
      },
    ],
  }
}

export function duplicateFrame(frame: SpriteFrame, id: string): SpriteFrame {
  return {
    id,
    layers: frame.layers.map((layer, index) => ({
      ...layer,
      id: `${id}-layer-${index + 1}`,
      pixels: cloneGrid(layer.pixels),
    })),
  }
}

export function addFrame(project: SpriteProject, frame: SpriteFrame): SpriteProject {
  if (project.frames.length >= MAX_FRAMES) {
    throw new Error(`Uma animação pode conter no máximo ${MAX_FRAMES} frames.`)
  }
  return { ...project, frames: [...project.frames, frame] }
}

export function removeFrame(project: SpriteProject, frameIndex: number): SpriteProject {
  if (project.frames.length === 1) {
    throw new Error('Mantenha pelo menos um frame.')
  }
  if (frameIndex < 0 || frameIndex >= project.frames.length) return project
  return { ...project, frames: project.frames.filter((_, index) => index !== frameIndex) }
}

export function moveFrame(project: SpriteProject, frameIndex: number, targetIndex: number): SpriteProject {
  if (
    frameIndex < 0 ||
    frameIndex >= project.frames.length ||
    targetIndex < 0 ||
    targetIndex >= project.frames.length
  ) {
    return project
  }
  const frames = [...project.frames]
  const [frame] = frames.splice(frameIndex, 1)
  frames.splice(targetIndex, 0, frame)
  return { ...project, frames }
}
