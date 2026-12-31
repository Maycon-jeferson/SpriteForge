import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import {
  deleteProject,
  getProject,
  getRecovery,
  listProjects,
  saveProject,
  saveRecovery,
  validateStoredProject,
} from './indexedDb'
import { createInitialProject } from '../sprite/model'

async function clearDatabase() {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('spriteforge-local')
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

afterEach(clearDatabase)

describe('IndexedDB project storage', () => {
  it('saves, lists, opens and deletes projects', async () => {
    const project = createInitialProject('Projeto salvo')
    await saveProject('project-1', project)

    expect((await getProject('project-1'))?.project.name).toBe('Projeto salvo')
    expect(await listProjects()).toHaveLength(1)

    await deleteProject('project-1')
    expect(await listProjects()).toHaveLength(0)
  })

  it('persists recovery snapshots separately', async () => {
    const project = createInitialProject('Recuperação')
    await saveRecovery('project-1', project)
    const recovery = await getRecovery()

    expect(recovery?.projectId).toBe('project-1')
    expect(recovery?.project.name).toBe('Recuperação')
  })

  it('rejects malformed or out-of-bounds project data', () => {
    const invalid = createInitialProject()
    invalid.frames[0].layers[0].pixels[0][0] = 'undefined-symbol'
    expect(() => validateStoredProject(invalid)).toThrow('Pixel salvo usa símbolo não definido.')
  })
})
