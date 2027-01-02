import { useEffect, useRef, useState } from 'react'
import { MAX_FRAMES, MAX_DIMENSION, type SpriteProject } from '../core/sprite/model'
import {
  convertRgbaToSftRegions,
  detectSpriteSheetFrames,
} from '../core/sft/imageConversion'
import {
  frameRegionsFromGrid,
  spriteSheetGridSize,
  type SpriteSheetGrid,
} from '../core/sft/spriteSheetGrid'

const MAX_IMAGE_FILE_SIZE_BYTES = 20 * 1024 * 1024
const MAX_IMAGE_PIXEL_COUNT = 100_000_000
const MAX_IMAGE_NAME_LENGTH = 80
const SPRITESHEET_PREVIEW_COLOR = '#ff4d6d'
const PREVIEW_PIXEL_ALIGNMENT_OFFSET = 0.5

interface PendingImageImport {
  rgba: Uint8ClampedArray
  width: number
  height: number
  name: string
}

interface UseImageImportOptions {
  onImport: (project: SpriteProject, detectedFrameCount: number) => Promise<void>
  onError: (message: string) => void
}

export function useImageImport({ onImport, onError }: UseImageImportOptions) {
  const [pendingImageImport, setPendingImageImport] = useState<PendingImageImport | null>(null)
  const [spriteSheetGrid, setSpriteSheetGrid] = useState<SpriteSheetGrid | null>(null)
  const spriteSheetPreviewRef = useRef<HTMLCanvasElement>(null)

  const pendingGridSize = pendingImageImport && spriteSheetGrid
    ? spriteSheetGridSize(pendingImageImport.width, pendingImageImport.height, spriteSheetGrid)
    : { columns: 0, rows: 0 }
  const pendingFrameCount = pendingGridSize.columns * pendingGridSize.rows

  useEffect(() => {
    if (!pendingImageImport || !spriteSheetGrid) return
    const canvas = spriteSheetPreviewRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    canvas.width = pendingImageImport.width
    canvas.height = pendingImageImport.height
    const preview = context.createImageData(pendingImageImport.width, pendingImageImport.height)
    preview.data.set(pendingImageImport.rgba)
    context.putImageData(preview, 0, 0)
    context.strokeStyle = SPRITESHEET_PREVIEW_COLOR
    context.lineWidth = 1
    let previewedFrames = 0
    for (let row = 0; row < pendingGridSize.rows && previewedFrames < MAX_FRAMES; row += 1) {
      for (let column = 0; column < pendingGridSize.columns && previewedFrames < MAX_FRAMES; column += 1) {
        context.strokeRect(
          spriteSheetGrid.offsetX + column * (spriteSheetGrid.frameWidth + spriteSheetGrid.gapX) + PREVIEW_PIXEL_ALIGNMENT_OFFSET,
          spriteSheetGrid.offsetY + row * (spriteSheetGrid.frameHeight + spriteSheetGrid.gapY) + PREVIEW_PIXEL_ALIGNMENT_OFFSET,
          spriteSheetGrid.frameWidth,
          spriteSheetGrid.frameHeight,
        )
        previewedFrames += 1
      }
    }
  }, [pendingImageImport, spriteSheetGrid, pendingGridSize.columns, pendingGridSize.rows])

  async function prepareImageImport(file: File) {
    if (!file.type.startsWith('image/')) {
      onError('Selecione um arquivo de imagem compatível.')
      return
    }
    if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
      onError('A imagem excede o limite de 20 MB.')
      return
    }

    let bitmap: ImageBitmap | undefined
    try {
      bitmap = await createImageBitmap(file)
      if (bitmap.width < 1 || bitmap.height < 1 || bitmap.width * bitmap.height > MAX_IMAGE_PIXEL_COUNT) {
        throw new Error('A imagem tem dimensões grandes demais para converter com segurança.')
      }
      const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height))
      const width = Math.max(1, Math.round(bitmap.width * scale))
      const height = Math.max(1, Math.round(bitmap.height * scale))
      const imageCanvas = document.createElement('canvas')
      imageCanvas.width = width
      imageCanvas.height = height
      const context = imageCanvas.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('Não foi possível preparar a imagem para conversão.')
      context.imageSmoothingEnabled = true
      context.drawImage(bitmap, 0, 0, width, height)
      const imageData = context.getImageData(0, 0, width, height)
      const name = file.name.replace(/\.[^.]+$/, '').trim().slice(0, MAX_IMAGE_NAME_LENGTH) || 'Imagem importada'
      const rgba = new Uint8ClampedArray(imageData.data)
      const detectedRegions = detectSpriteSheetFrames(rgba, width, height)
      const firstRegion = detectedRegions?.[0]
      const detectedColumns = detectedRegions
        ? [...new Set(detectedRegions.map((region) => region.x))].sort((a, b) => a - b)
        : []
      const detectedRows = detectedRegions
        ? [...new Set(detectedRegions.map((region) => region.y))].sort((a, b) => a - b)
        : []
      setSpriteSheetGrid({
        frameWidth: firstRegion?.width ?? width,
        frameHeight: firstRegion?.height ?? height,
        gapX: firstRegion && detectedColumns.length > 1
          ? detectedColumns[1] - detectedColumns[0] - firstRegion.width
          : 0,
        gapY: firstRegion && detectedRows.length > 1
          ? detectedRows[1] - detectedRows[0] - firstRegion.height
          : 0,
        offsetX: firstRegion?.x ?? 0,
        offsetY: firstRegion?.y ?? 0,
      })
      setPendingImageImport({ rgba, width, height, name })
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Não foi possível converter a imagem para SFT.')
    } finally {
      bitmap?.close()
    }
  }

  function updateSpriteSheetGrid(key: keyof SpriteSheetGrid, value: number) {
    setSpriteSheetGrid((current) => current ? { ...current, [key]: value } : current)
  }

  function cancelImageImport() {
    setPendingImageImport(null)
    setSpriteSheetGrid(null)
  }

  async function confirmImageImport() {
    if (!pendingImageImport || !spriteSheetGrid) return
    const regions = frameRegionsFromGrid(
      pendingImageImport.width,
      pendingImageImport.height,
      spriteSheetGrid,
    )
    if (regions.length === 0 || regions.length > MAX_FRAMES) {
      onError(`A grade precisa conter entre 1 e ${MAX_FRAMES} frames.`)
      return
    }

    try {
      const { project, detectedFrameCount } = convertRgbaToSftRegions(
        pendingImageImport.rgba,
        pendingImageImport.width,
        pendingImageImport.height,
        pendingImageImport.name,
        regions,
      )
      await onImport(project, detectedFrameCount)
      cancelImageImport()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Não foi possível converter a imagem para SFT.')
    }
  }

  return {
    pendingImageImport,
    spriteSheetGrid,
    spriteSheetPreviewRef,
    pendingGridSize,
    pendingFrameCount,
    prepareImageImport,
    updateSpriteSheetGrid,
    cancelImageImport,
    confirmImageImport,
  }
}
