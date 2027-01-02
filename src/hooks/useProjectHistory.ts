import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { SpriteProject } from '../core/sprite/model'
import { cloneProject } from '../app/projectHelpers'

interface ProjectHistory {
  past: SpriteProject[]
  future: SpriteProject[]
  pushHistory: (snapshot: SpriteProject) => void
  undo: () => void
  redo: () => void
  clearHistory: () => void
}

export function useProjectHistory(
  project: SpriteProject,
  setProject: Dispatch<SetStateAction<SpriteProject>>,
): ProjectHistory {
  const [past, setPast] = useState<SpriteProject[]>([])
  const [future, setFuture] = useState<SpriteProject[]>([])

  function pushHistory(snapshot: SpriteProject) {
    setPast((items) => [...items.slice(-79), cloneProject(snapshot)])
    setFuture([])
  }

  function undo() {
    if (past.length === 0) return
    const previous = past[past.length - 1]
    setPast((items) => items.slice(0, -1))
    setFuture((items) => [cloneProject(project), ...items].slice(0, 80))
    setProject(cloneProject(previous))
  }

  function redo() {
    if (future.length === 0) return
    const next = future[0]
    setFuture((items) => items.slice(1))
    setPast((items) => [...items.slice(-79), cloneProject(project)])
    setProject(cloneProject(next))
  }

  function clearHistory() {
    setPast([])
    setFuture([])
  }

  return { past, future, pushHistory, undo, redo, clearHistory }
}
