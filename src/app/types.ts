import type { PixelGrid, SpriteProject } from '../core/sprite/model'

export type Tool =
  | 'pencil'
  | 'eraser'
  | 'fill'
  | 'eyedropper'
  | 'line'
  | 'rect'
  | 'rectFill'
  | 'select'

export type UiLanguage = 'pt-BR' | 'en'
export type UiTheme = 'dark' | 'light'
export type NavigationMode = 'hand' | 'zoom' | null
export type Point = { x: number; y: number }
export type SelectionRect = { x: number; y: number; width: number; height: number }

export type SelectionGesture =
  | { mode: 'create'; start: Point; clearOnClick: boolean; moved: boolean }
  | {
      mode: 'move'
      start: Point
      selection: SelectionRect
      baseGrid: PixelGrid
      baseProject: SpriteProject
      delta: Point
    }
