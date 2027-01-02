import { useEffect, useRef, useState } from 'react'
import type { Dispatch, PointerEvent as ReactPointerEvent, SetStateAction } from 'react'
import type { SpriteProject } from '../core/sprite/model'
import { colorToHsv, hsvToColor } from '../app/color'
import { cloneProject } from '../app/projectHelpers'

const MAX_RECENT_COLORS = 8
const PALETTE_SYMBOL_COUNT = 94
const FIRST_PALETTE_SYMBOL_CODE = 33
const RESERVED_PALETTE_SYMBOLS = new Set(['#', '=', '.'])

interface UsePaletteEditorOptions {
  project: SpriteProject
  setProject: Dispatch<SetStateAction<SpriteProject>>
  pushHistory: (snapshot: SpriteProject) => void
}

export function usePaletteEditor({
  project,
  setProject,
  pushHistory,
}: UsePaletteEditorOptions) {
  const [activeSymbol, setActiveSymbol] = useState('1')
  const [brushColor, setBrushColor] = useState('#171717')
  const [recentColors, setRecentColors] = useState<string[]>(() => {
    const initialColor = project.palette.find((entry) => entry.symbol === '1')?.color
    return initialColor ? [initialColor] : []
  })
  const colorWheelDraggingRef = useRef(false)
  const colorChangeBaseRef = useRef<SpriteProject | null>(null)
  const colorChangeMadeRef = useRef(false)

  const pickerHsv = colorToHsv(brushColor)
  const selectedPaletteEntry = project.palette.find((entry) =>
    entry.symbol === activeSymbol && entry.color?.toUpperCase() === brushColor,
  )

  useEffect(() => {
    const selectedColor = project.palette.find((entry) => entry.symbol === activeSymbol)?.color
    if (selectedColor) setBrushColor(selectedColor.toUpperCase())
  }, [activeSymbol, project.palette])

  function rememberColor(color: string) {
    const normalized = color.toUpperCase()
    setRecentColors((colors) =>
      [normalized, ...colors.filter((recentColor) => recentColor !== normalized)]
        .slice(0, MAX_RECENT_COLORS),
    )
  }

  function selectPaletteEntry(symbol: string) {
    setActiveSymbol(symbol)
    const color = project.palette.find((entry) => entry.symbol === symbol)?.color
    if (color) {
      setBrushColor(color.toUpperCase())
      rememberColor(color)
    }
  }

  function chooseBrushColor(color: string, shouldRemember = true) {
    const normalized = color.toUpperCase()
    setBrushColor(normalized)
    const matchingEntry = project.palette.find((entry) => entry.color?.toUpperCase() === normalized)
    if (matchingEntry) setActiveSymbol(matchingEntry.symbol)
    if (shouldRemember) rememberColor(normalized)
  }

  function ensurePaintSymbol(color: string): string | null {
    const normalized = color.toUpperCase()
    const existing = project.palette.find((entry) => entry.color?.toUpperCase() === normalized)
    if (existing) {
      setActiveSymbol(existing.symbol)
      return existing.symbol
    }

    const symbols = Array.from(
      { length: PALETTE_SYMBOL_COUNT },
      (_, index) => String.fromCharCode(index + FIRST_PALETTE_SYMBOL_CODE),
    ).filter((symbol) => !RESERVED_PALETTE_SYMBOLS.has(symbol))
    const availableSymbol = symbols.find(
      (symbol) => !project.palette.some((entry) => entry.symbol === symbol),
    )
    if (!availableSymbol) {
      window.alert('A paleta já contém todas as cores que o formato SFT aceita.')
      return null
    }

    setProject((current) => ({
      ...current,
      palette: [...current.palette, { symbol: availableSymbol, color: normalized }],
    }))
    setActiveSymbol(availableSymbol)
    rememberColor(normalized)
    return availableSymbol
  }

  function beginColorChange() {
    colorChangeBaseRef.current = cloneProject(project)
    colorChangeMadeRef.current = false
  }

  function finishColorChange() {
    if (colorChangeBaseRef.current && colorChangeMadeRef.current) {
      pushHistory(colorChangeBaseRef.current)
    }
    colorChangeBaseRef.current = null
    colorChangeMadeRef.current = false
  }

  function updateActivePaletteColor(color: string) {
    const normalizedColor = color.toUpperCase()
    const targetEntry = project.palette.find((entry) => entry.symbol === activeSymbol && entry.color)
    if (!targetEntry) return

    setActiveSymbol(targetEntry.symbol)
    setBrushColor(normalizedColor)
    if (targetEntry.color?.toUpperCase() !== normalizedColor) {
      if (colorChangeBaseRef.current) colorChangeMadeRef.current = true
      else pushHistory(project)
      setProject((current) => ({
        ...current,
        palette: current.palette.map((entry) =>
          entry.symbol === targetEntry.symbol ? { ...entry, color: normalizedColor } : entry,
        ),
      }))
    }
    rememberColor(normalizedColor)
  }

  function updateColorFromWheel(
    event: ReactPointerEvent<HTMLDivElement>,
    shouldRemember = true,
  ) {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const offsetX = event.clientX - rect.left - centerX
    const offsetY = event.clientY - rect.top - centerY
    const radius = Math.min(rect.width, rect.height) / 2
    const saturation = Math.min(1, Math.hypot(offsetX, offsetY) / radius)
    const hue = (Math.atan2(offsetY, offsetX) * 180 / Math.PI + 90 + 360) % 360
    chooseBrushColor(hsvToColor(hue, saturation, pickerHsv.value), shouldRemember)
  }

  function handleColorWheelKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const hueDelta = event.key === 'ArrowRight' || event.key === 'ArrowUp'
      ? 5
      : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
        ? -5
        : 0
    if (hueDelta === 0) return
    event.preventDefault()
    chooseBrushColor(hsvToColor(
      (pickerHsv.hue + hueDelta + 360) % 360,
      pickerHsv.saturation,
      pickerHsv.value,
    ))
  }

  function handleColorWheelPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    colorWheelDraggingRef.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    updateColorFromWheel(event, false)
  }

  function handleColorWheelPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (colorWheelDraggingRef.current) updateColorFromWheel(event, false)
  }

  function handleColorWheelPointerUp() {
    colorWheelDraggingRef.current = false
    rememberColor(brushColor)
  }

  return {
    activeSymbol,
    setActiveSymbol,
    brushColor,
    setBrushColor,
    recentColors,
    pickerHsv,
    selectedPaletteEntry,
    selectPaletteEntry,
    chooseBrushColor,
    ensurePaintSymbol,
    beginColorChange,
    finishColorChange,
    updateActivePaletteColor,
    handleColorWheelKeyDown,
    handleColorWheelPointerDown,
    handleColorWheelPointerMove,
    handleColorWheelPointerUp,
  }
}
