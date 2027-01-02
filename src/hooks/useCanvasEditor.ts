import { useEffect, useRef, useState } from 'react'
import type { Dispatch, PointerEvent as ReactPointerEvent, SetStateAction } from 'react'
import {
  assertDimensions,
  cloneGrid,
  type PixelGrid,
  type SpriteProject,
} from '../core/sprite/model'
import { drawLine, drawRectangle, floodFill, flipGrid } from '../core/sprite/drawing'
import { moveSelectionPixels, selectionFromPoints } from '../app/selection'
import { cloneProject } from '../app/projectHelpers'
import { MAX_ZOOM } from '../app/canvasConstants'
import type { NavigationMode, SelectionGesture, SelectionRect, Tool } from '../app/types'

const MIN_GRID_ZOOM = 7
const ONION_SKIN_OPACITY = 0.28
const GRID_STROKE_COLOR = 'rgba(120,135,155,.28)'
const SELECTION_DASH_PATTERN = [4, 3]

interface UseCanvasEditorOptions {
  project: SpriteProject
  setProject: Dispatch<SetStateAction<SpriteProject>>
  activeLayer: SpriteProject['frames'][number]['layers'][number]
  activeLayerId: string
  activeFrameIndex: number
  showOnionSkin: boolean
  setActiveSymbol: (symbol: string) => void
  activeSymbol: string
  brushColor: string
  ensurePaintSymbol: (color: string) => string | null
  pushHistory: (snapshot: SpriteProject) => void
  undo: () => void
  redo: () => void
}

export function useCanvasEditor({
  project,
  setProject,
  activeLayer,
  activeLayerId,
  activeFrameIndex,
  showOnionSkin,
  setActiveSymbol,
  activeSymbol,
  brushColor,
  ensurePaintSymbol,
  pushHistory,
  undo,
  redo,
}: UseCanvasEditorOptions) {
  const [tool, setTool] = useState<Tool>('pencil')
  const [zoom, setZoom] = useState(12)
  const [showGrid, setShowGrid] = useState(true)
  const [selection, setSelection] = useState<SelectionRect | null>(null)
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null)
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 })
  const [navigationMode, setNavigationMode] = useState<NavigationMode>(null)
  const [spacePressed, setSpacePressed] = useState(false)
  const [isPanning, setIsPanning] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const panOffsetRef = useRef(panOffset)
  const spacePressedRef = useRef(false)
  const panGestureRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    startOffset: { x: number; y: number }
  } | null>(null)
  const drawingRef = useRef(false)
  const shapeStartRef = useRef<{ x: number; y: number } | null>(null)
  const shapeBaseRef = useRef<SpriteProject | null>(null)
  const selectionGestureRef = useRef<SelectionGesture | null>(null)

  const activeFrame = project.frames[activeFrameIndex] ?? project.frames[0]

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = project.width * zoom
    canvas.height = project.height * zoom
    const context = canvas.getContext('2d')
    if (!context) return

    context.imageSmoothingEnabled = false
    context.clearRect(0, 0, canvas.width, canvas.height)

    if (showOnionSkin && activeFrameIndex > 0) {
      const previousFrame = project.frames[activeFrameIndex - 1]
      context.save()
      context.globalAlpha = ONION_SKIN_OPACITY
      for (const layer of previousFrame.layers) {
        drawLayer(context, layer, project, zoom)
      }
      context.restore()
    }

    for (const layer of activeFrame.layers) {
      drawLayer(context, layer, project, zoom)
    }

    if (showGrid && zoom >= MIN_GRID_ZOOM) {
      context.beginPath()
      context.strokeStyle = GRID_STROKE_COLOR
      context.lineWidth = 1
      for (let x = 0; x <= project.width; x += 1) {
        context.moveTo(x * zoom + 0.5, 0)
        context.lineTo(x * zoom + 0.5, canvas.height)
      }
      for (let y = 0; y <= project.height; y += 1) {
        context.moveTo(0, y * zoom + 0.5)
        context.lineTo(canvas.width, y * zoom + 0.5)
      }
      context.stroke()
    }

    if (!selection) return
    context.save()
    context.strokeStyle = '#ffffff'
    context.lineWidth = 1
    context.setLineDash(SELECTION_DASH_PATTERN)
    context.strokeRect(
      selection.x * zoom + 0.5,
      selection.y * zoom + 0.5,
      selection.width * zoom,
      selection.height * zoom,
    )
    context.restore()
  }, [activeFrame, activeFrameIndex, project, selection, showGrid, showOnionSkin, zoom])

  useEffect(() => {
    setSelection(null)
  }, [project.width, project.height, activeFrameIndex, activeLayerId])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest('textarea, select, input:not([type="range"])'))
      ) return
      if (event.code === 'Space') {
        if (
          event.target instanceof HTMLElement &&
          event.target.closest('button, a, [role="button"], input[type="range"]')
        ) return
        event.preventDefault()
        spacePressedRef.current = true
        setSpacePressed(true)
        return
      }

      const key = event.key.toLowerCase()
      const modifierPressed = event.ctrlKey || event.metaKey
      if (modifierPressed && key === '0') {
        event.preventDefault()
        fitCanvas()
      } else if (modifierPressed && key === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
      } else if (modifierPressed && key === 'y') {
        event.preventDefault()
        redo()
      } else if (modifierPressed && (key === '+' || key === '=' || key === '-')) {
        event.preventDefault()
        adjustZoom(key === '-' ? -1 : 1)
      } else if (key === 'h') {
        event.preventDefault()
        setNavigationMode('hand')
      } else if (key === 'z') {
        event.preventDefault()
        setNavigationMode('zoom')
      } else if (key === 'escape') {
        setNavigationMode(null)
      } else {
        const shortcuts: Record<string, Tool> = {
          b: 'pencil',
          e: 'eraser',
          g: 'fill',
          i: 'eyedropper',
          l: 'line',
          r: 'rect',
          s: 'select',
        }
        const nextTool = shortcuts[key]
        if (nextTool) {
          setTool(nextTool)
          setSelection(null)
          setNavigationMode(null)
        } else if ((key === 'delete' || key === 'backspace') && selection) {
          event.preventDefault()
          deleteSelection()
        } else if (
          event.key === '+' ||
          event.key === '=' ||
          event.code === 'NumpadAdd' ||
          event.key === '-' ||
          event.code === 'NumpadSubtract'
        ) {
          event.preventDefault()
          adjustZoom(event.key === '-' || event.code === 'NumpadSubtract' ? -1 : 1)
        }
      }
    }
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return
      spacePressedRef.current = false
      setSpacePressed(false)
    }
    const handleWindowBlur = () => {
      spacePressedRef.current = false
      setSpacePressed(false)
      panGestureRef.current = null
      setIsPanning(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleWindowBlur)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleWindowBlur)
    }
  })

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const handleWheel = (event: WheelEvent) => {
      if ((!event.ctrlKey && !event.metaKey) || event.deltaY === 0) return
      event.preventDefault()
      zoomAtPoint(event.clientX, event.clientY, event.deltaY < 0 ? 1 : -1)
    }

    stage.addEventListener('wheel', handleWheel, { passive: false })
    return () => stage.removeEventListener('wheel', handleWheel)
  })

  function updateActiveGrid(nextGrid: PixelGrid) {
    setProject((current) => ({
      ...current,
      frames: current.frames.map((frame, frameIndex) =>
        frameIndex === activeFrameIndex
          ? {
              ...frame,
              layers: frame.layers.map((layer) =>
                layer.id === activeLayerId ? { ...layer, pixels: cloneGrid(nextGrid) } : layer,
              ),
            }
          : frame,
      ),
    }))
  }

  function getPosition(event: ReactPointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(project.width - 1, Math.floor((event.clientX - rect.left) * project.width / rect.width))),
      y: Math.max(0, Math.min(project.height - 1, Math.floor((event.clientY - rect.top) * project.height / rect.height))),
    }
  }

  function updatePanOffset(nextOffset: { x: number; y: number }) {
    panOffsetRef.current = nextOffset
    setPanOffset(nextOffset)
  }

  function zoomAtPoint(clientX: number, clientY: number, direction: number) {
    const canvas = canvasRef.current
    if (!stageRef.current || !canvas) return

    const nextZoom = Math.max(1, Math.min(MAX_ZOOM, zoom + direction))
    if (nextZoom === zoom) return

    const canvasRect = canvas.getBoundingClientRect()
    const nextWidth = canvasRect.width + project.width * (nextZoom - zoom)
    const nextHeight = canvasRect.height + project.height * (nextZoom - zoom)
    const canvasX = (clientX - canvasRect.left) * project.width / canvasRect.width
    const canvasY = (clientY - canvasRect.top) * project.height / canvasRect.height
    const nextLeft = canvasRect.left - panOffsetRef.current.x + (canvasRect.width - nextWidth) / 2
    const nextTop = canvasRect.top - panOffsetRef.current.y + (canvasRect.height - nextHeight) / 2

    updatePanOffset({
      x: clientX - nextLeft - canvasX * nextWidth / project.width,
      y: clientY - nextTop - canvasY * nextHeight / project.height,
    })
    setZoom(nextZoom)
  }

  function adjustZoom(direction: number) {
    const stageRect = stageRef.current?.getBoundingClientRect()
    if (!stageRect) return
    zoomAtPoint(stageRect.left + stageRect.width / 2, stageRect.top + stageRect.height / 2, direction)
  }

  function fitCanvas() {
    const stage = stageRef.current
    if (!stage) return

    const stageStyle = window.getComputedStyle(stage)
    const availableWidth =
      stage.clientWidth -
      (Number.parseFloat(stageStyle.paddingLeft) || 0) -
      (Number.parseFloat(stageStyle.paddingRight) || 0)
    const availableHeight =
      stage.clientHeight -
      (Number.parseFloat(stageStyle.paddingTop) || 0) -
      (Number.parseFloat(stageStyle.paddingBottom) || 0)
    const fitZoom = Math.floor(Math.min(availableWidth / project.width, availableHeight / project.height))
    setZoom(Math.max(1, Math.min(MAX_ZOOM, fitZoom)))
    updatePanOffset({ x: 0, y: 0 })
  }

  function handleStagePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button === 0) event.currentTarget.focus({ preventScroll: true })
    const shouldPan = spacePressedRef.current || navigationMode === 'hand' || event.button === 1
    if (navigationMode === 'zoom' && !shouldPan && event.button === 0) {
      event.preventDefault()
      zoomAtPoint(event.clientX, event.clientY, event.altKey ? -1 : 1)
      return
    }
    if (!shouldPan) return

    event.preventDefault()
    panGestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffset: panOffsetRef.current,
    }
    setIsPanning(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function handleStagePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = panGestureRef.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    updatePanOffset({
      x: gesture.startOffset.x + event.clientX - gesture.startX,
      y: gesture.startOffset.y + event.clientY - gesture.startY,
    })
  }

  function handleStagePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (panGestureRef.current?.pointerId !== event.pointerId) return
    panGestureRef.current = null
    setIsPanning(false)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (spacePressedRef.current || navigationMode !== null || event.button === 1) return
    const position = getPosition(event)
    setCoords(position)
    event.currentTarget.setPointerCapture(event.pointerId)
    drawingRef.current = true

    if (activeLayer.locked) {
      drawingRef.current = false
      window.alert('Esta camada está bloqueada.')
      return
    }

    if (tool === 'select') {
      const isInsideSelection = Boolean(
        selection &&
        position.x >= selection.x &&
        position.x < selection.x + selection.width &&
        position.y >= selection.y &&
        position.y < selection.y + selection.height,
      )
      if (isInsideSelection && selection) {
        selectionGestureRef.current = {
          mode: 'move',
          start: position,
          selection,
          baseGrid: cloneGrid(activeLayer.pixels),
          baseProject: cloneProject(project),
          delta: { x: 0, y: 0 },
        }
      } else {
        selectionGestureRef.current = {
          mode: 'create',
          start: position,
          clearOnClick: Boolean(selection),
          moved: false,
        }
        if (selection) setSelection(null)
        else setSelection(selectionFromPoints(position, position))
      }
      return
    }

    if (tool === 'eyedropper') {
      setActiveSymbol(activeLayer.pixels[position.y][position.x])
      drawingRef.current = false
      return
    }

    const paintSymbol = tool === 'eraser' ? '.' : ensurePaintSymbol(brushColor)
    if (paintSymbol === null) {
      drawingRef.current = false
      return
    }

    const base = cloneProject(project)
    if (tool === 'line' || tool === 'rect' || tool === 'rectFill') {
      shapeStartRef.current = position
      shapeBaseRef.current = base
      return
    }

    pushHistory(base)
    if (tool === 'pencil' || tool === 'eraser') {
      const next = cloneGrid(activeLayer.pixels)
      next[position.y][position.x] = paintSymbol
      updateActiveGrid(next)
    } else if (tool === 'fill') {
      updateActiveGrid(floodFill(activeLayer.pixels, position.x, position.y, paintSymbol))
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const position = getPosition(event)
    setCoords(position)
    if (!drawingRef.current) return

    const selectionGesture = selectionGestureRef.current
    if (selectionGesture?.mode === 'create') {
      if (position.x !== selectionGesture.start.x || position.y !== selectionGesture.start.y) {
        selectionGesture.moved = true
      }
      setSelection(selectionFromPoints(selectionGesture.start, position))
      return
    }
    if (selectionGesture?.mode === 'move') {
      const delta = {
        x: Math.max(
          -selectionGesture.selection.x,
          Math.min(
            project.width - selectionGesture.selection.x - selectionGesture.selection.width,
            position.x - selectionGesture.start.x,
          ),
        ),
        y: Math.max(
          -selectionGesture.selection.y,
          Math.min(
            project.height - selectionGesture.selection.y - selectionGesture.selection.height,
            position.y - selectionGesture.start.y,
          ),
        ),
      }
      selectionGesture.delta = delta
      setSelection({
        ...selectionGesture.selection,
        x: selectionGesture.selection.x + delta.x,
        y: selectionGesture.selection.y + delta.y,
      })
      if (delta.x !== 0 || delta.y !== 0) {
        updateActiveGrid(moveSelectionPixels(selectionGesture.baseGrid, selectionGesture.selection, delta))
      }
      return
    }

    if (tool === 'pencil' || tool === 'eraser') {
      const next = cloneGrid(activeLayer.pixels)
      next[position.y][position.x] = tool === 'eraser' ? '.' : activeSymbol
      updateActiveGrid(next)
      return
    }

    if (shapeStartRef.current && shapeBaseRef.current) {
      const start = shapeStartRef.current
      const baseGrid =
        shapeBaseRef.current.frames[activeFrameIndex].layers.find((layer) => layer.id === activeLayerId)?.pixels ??
        shapeBaseRef.current.frames[activeFrameIndex].layers[0].pixels
      const next =
        tool === 'line'
          ? drawLine(baseGrid, start.x, start.y, position.x, position.y, activeSymbol)
          : drawRectangle(baseGrid, start.x, start.y, position.x, position.y, activeSymbol, tool === 'rectFill')
      updateActiveGrid(next)
    }
  }

  function handlePointerUp() {
    const selectionGesture = selectionGestureRef.current
    if (selectionGesture?.mode === 'create' && selectionGesture.clearOnClick && !selectionGesture.moved) {
      setSelection(null)
    }
    if (selectionGesture?.mode === 'move' && (selectionGesture.delta.x !== 0 || selectionGesture.delta.y !== 0)) {
      pushHistory(selectionGesture.baseProject)
    }
    selectionGestureRef.current = null
    if (drawingRef.current && (tool === 'line' || tool === 'rect' || tool === 'rectFill') && shapeBaseRef.current) {
      pushHistory(shapeBaseRef.current)
    }
    drawingRef.current = false
    shapeStartRef.current = null
    shapeBaseRef.current = null
  }

  function handleCanvasPointerLeave() {
    if (!drawingRef.current) setCoords(null)
  }

  function deleteSelection() {
    if (!selection) return
    if (activeLayer.locked) {
      window.alert('Esta camada está bloqueada.')
      return
    }
    const next = cloneGrid(activeLayer.pixels)
    let hasChanged = false
    for (let y = selection.y; y < selection.y + selection.height; y += 1) {
      for (let x = selection.x; x < selection.x + selection.width; x += 1) {
        if (next[y][x] !== '.') {
          next[y][x] = '.'
          hasChanged = true
        }
      }
    }
    if (hasChanged) {
      pushHistory(project)
      updateActiveGrid(next)
    }
    setSelection(null)
  }

  function clearCanvas() {
    if (!window.confirm('Limpar a camada atual?')) return
    pushHistory(project)
    const next = Array.from({ length: project.height }, () => Array(project.width).fill('.'))
    updateActiveGrid(next)
  }

  function flip(direction: 'horizontal' | 'vertical') {
    pushHistory(project)
    updateActiveGrid(flipGrid(activeLayer.pixels, direction))
  }

  function resizeDocument(width: number, height: number) {
    try {
      assertDimensions(width, height)
      if (width === project.width && height === project.height) return
      if (!window.confirm(`Redimensionar de ${project.width} × ${project.height} para ${width} × ${height}?`)) return
      pushHistory(project)
      setSelection(null)
      setProject((current) => ({
        ...current,
        width,
        height,
        frames: current.frames.map((frame) => ({
          ...frame,
          layers: frame.layers.map((layer) => {
            const resized = Array.from({ length: height }, () => Array(width).fill('.'))
            for (let y = 0; y < Math.min(current.height, height); y += 1) {
              for (let x = 0; x < Math.min(current.width, width); x += 1) {
                resized[y][x] = layer.pixels[y]?.[x] ?? '.'
              }
            }
            return { ...layer, pixels: resized }
          }),
        })),
      }))
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Dimensões inválidas.')
    }
  }

  return {
    tool,
    setTool,
    zoom,
    setZoom,
    showGrid,
    setShowGrid,
    selection,
    setSelection,
    coords,
    panOffset,
    navigationMode,
    setNavigationMode,
    spacePressed,
    isPanning,
    canvasRef,
    stageRef,
    handleStagePointerDown,
    handleStagePointerMove,
    handleStagePointerUp,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleCanvasPointerLeave,
    deleteSelection,
    clearCanvas,
    flip,
    resizeDocument,
  }
}

function drawLayer(
  context: CanvasRenderingContext2D,
  layer: SpriteProject['frames'][number]['layers'][number],
  project: SpriteProject,
  zoom: number,
) {
  if (!layer.visible) return
  const palette = new Map(project.palette.map(({ symbol, color }) => [symbol, color]))
  for (let y = 0; y < project.height; y += 1) {
    for (let x = 0; x < project.width; x += 1) {
      const symbol = layer.pixels[y]?.[x] ?? '.'
      const color = palette.get(symbol)
      if (!color) continue
      context.fillStyle = color
      context.fillRect(x * zoom, y * zoom, zoom, zoom)
    }
  }
}
