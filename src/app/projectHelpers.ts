import type { SpriteProject } from '../core/sprite/model'

export function cloneProject(project: SpriteProject): SpriteProject {
  return JSON.parse(JSON.stringify(project)) as SpriteProject
}

export function normalizeDefaultImageName(project: SpriteProject): SpriteProject {
  return project.name === 'Projeto sem título'
    ? { ...project, name: 'Imagem sem título' }
    : project
}
