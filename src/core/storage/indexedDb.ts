import {
  MAX_DIMENSION,
  MAX_FRAMES,
  MAX_LAYERS,
  type SpriteProject,
} from '../sprite/model'

const DATABASE_NAME = 'spriteforge-local'
const DATABASE_VERSION = 1
const PROJECTS_STORE = 'projects'
const RECOVERY_STORE = 'recovery'
const RECOVERY_KEY = 'latest'
const MAX_PROJECT_PIXELS = 16_777_216

export interface StoredProject {
  id: string
  project: SpriteProject
  updatedAt: number
}

export interface RecoverySnapshot {
  key: typeof RECOVERY_KEY
  projectId: string | null
  project: SpriteProject
  savedAt: number
}

export function createProjectId(): string {
  return crypto.randomUUID()
}

function openDatabase(): Promise<IDBDatabase> {
  if (!('indexedDB' in globalThis)) {
    return Promise.reject(new Error('Este navegador não oferece IndexedDB.'))
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(PROJECTS_STORE)) {
        database.createObjectStore(PROJECTS_STORE, { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains(RECOVERY_STORE)) {
        database.createObjectStore(RECOVERY_STORE, { keyPath: 'key' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Falha ao abrir o banco local.'))
    request.onblocked = () => reject(new Error('A atualização do banco local está bloqueada por outra aba.'))
  })
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Falha na operação do banco local.'))
  })
}

export function validateStoredProject(value: unknown): SpriteProject {
  if (!value || typeof value !== 'object') throw new Error('Projeto salvo inválido.')
  const project = value as Partial<SpriteProject>
  const width = project.width
  const height = project.height
  if (project.schemaVersion !== 2) throw new Error('Versão de projeto salva não suportada.')
  if (
    typeof project.name !== 'string' ||
    typeof width !== 'number' ||
    typeof height !== 'number' ||
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > MAX_DIMENSION ||
    height > MAX_DIMENSION
  ) {
    throw new Error('Metadados ou dimensões do projeto salvo são inválidos.')
  }
  if (!Number.isInteger(project.fps) || (project.fps ?? 0) < 1 || (project.fps ?? 0) > 30) {
    throw new Error('FPS do projeto salvo deve estar entre 1 e 30.')
  }
  if (!Array.isArray(project.palette) || project.palette.length < 1 || project.palette.length > 256) {
    throw new Error('Paleta do projeto salvo inválida.')
  }
  const symbols = new Set<string>()
  for (const entry of project.palette) {
    if (
      !entry ||
      typeof entry.symbol !== 'string' ||
      entry.symbol.length !== 1 ||
      symbols.has(entry.symbol) ||
      (entry.color !== null && (typeof entry.color !== 'string' || !/^#[0-9A-F]{6}$/i.test(entry.color)))
    ) {
      throw new Error('Entrada de paleta salva inválida.')
    }
    symbols.add(entry.symbol)
  }
  if (!symbols.has('.')) throw new Error('A paleta salva deve incluir transparência ".".')
  if (!Array.isArray(project.frames) || project.frames.length < 1 || project.frames.length > MAX_FRAMES) {
    throw new Error('Quantidade de frames salva inválida.')
  }
  let pixelCount = 0
  for (const frame of project.frames) {
    if (!frame || typeof frame.id !== 'string' || !Array.isArray(frame.layers) || frame.layers.length < 1 || frame.layers.length > MAX_LAYERS) {
      throw new Error('Frame salvo inválido.')
    }
    for (const layer of frame.layers) {
      if (
        !layer ||
        typeof layer.id !== 'string' ||
        typeof layer.name !== 'string' ||
        typeof layer.visible !== 'boolean' ||
        typeof layer.locked !== 'boolean' ||
        !Array.isArray(layer.pixels) ||
        layer.pixels.length !== height
      ) {
        throw new Error('Camada salva inválida.')
      }
      pixelCount += width * height
      if (pixelCount > MAX_PROJECT_PIXELS) throw new Error('Projeto salvo excede o limite seguro de pixels.')
      for (const row of layer.pixels) {
        if (!Array.isArray(row) || row.length !== width) throw new Error('Dimensões de pixels salvas inválidas.')
        for (const symbol of row) {
          if (typeof symbol !== 'string' || !symbols.has(symbol)) throw new Error('Pixel salvo usa símbolo não definido.')
        }
      }
    }
  }
  return project as SpriteProject
}

export async function listProjects(): Promise<StoredProject[]> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(PROJECTS_STORE, 'readonly')
    const projects = await requestResult(transaction.objectStore(PROJECTS_STORE).getAll()) as StoredProject[]
    return projects
      .map((item) => ({
        id: item.id,
        project: validateStoredProject(item.project),
        updatedAt: item.updatedAt,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt)
  } finally {
    database.close()
  }
}

export async function getProject(id: string): Promise<StoredProject | undefined> {
  const database = await openDatabase()
  try {
    const result = await requestResult(
      database.transaction(PROJECTS_STORE, 'readonly').objectStore(PROJECTS_STORE).get(id),
    ) as StoredProject | undefined
    if (!result) return undefined
    return { ...result, project: validateStoredProject(result.project) }
  } finally {
    database.close()
  }
}

export async function saveProject(id: string, project: SpriteProject): Promise<void> {
  const safeProject = validateStoredProject(project)
  const database = await openDatabase()
  try {
    const transaction = database.transaction(PROJECTS_STORE, 'readwrite')
    transaction.objectStore(PROJECTS_STORE).put({ id, project: safeProject, updatedAt: Date.now() })
    await transactionDone(transaction)
  } finally {
    database.close()
  }
}

export async function saveProjectByTitle(id: string, project: SpriteProject): Promise<string> {
  const safeProject = validateStoredProject(project)
  const database = await openDatabase()
  try {
    const transaction = database.transaction(PROJECTS_STORE, 'readwrite')
    const store = transaction.objectStore(PROJECTS_STORE)
    const records = await requestResult(store.getAll()) as StoredProject[]
    const current = records.find((record) => record.id === id)
    const targetId = current?.project.name === safeProject.name
      ? id
      : createProjectId()

    store.put({ id: targetId, project: safeProject, updatedAt: Date.now() })
    await transactionDone(transaction)
    return targetId
  } finally {
    database.close()
  }
}

export async function deleteProject(id: string): Promise<void> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(PROJECTS_STORE, 'readwrite')
    transaction.objectStore(PROJECTS_STORE).delete(id)
    await transactionDone(transaction)
  } finally {
    database.close()
  }
}

export async function saveRecovery(projectId: string | null, project: SpriteProject): Promise<void> {
  const safeProject = validateStoredProject(project)
  const database = await openDatabase()
  try {
    const transaction = database.transaction(RECOVERY_STORE, 'readwrite')
    transaction.objectStore(RECOVERY_STORE).put({
      key: RECOVERY_KEY,
      projectId,
      project: safeProject,
      savedAt: Date.now(),
    } satisfies RecoverySnapshot)
    await transactionDone(transaction)
  } finally {
    database.close()
  }
}

export async function getRecovery(): Promise<RecoverySnapshot | undefined> {
  const database = await openDatabase()
  try {
    const result = await requestResult(
      database.transaction(RECOVERY_STORE, 'readonly').objectStore(RECOVERY_STORE).get(RECOVERY_KEY),
    ) as RecoverySnapshot | undefined
    if (!result) return undefined
    return { ...result, project: validateStoredProject(result.project) }
  } finally {
    database.close()
  }
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('Falha ao gravar no banco local.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('Gravação local cancelada.'))
  })
}
