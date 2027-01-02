import { useEffect, useRef } from 'react'
import type { SpriteProject } from '../core/sprite/model'

interface FrameThumbnailProps {
  project: SpriteProject
  frame: SpriteProject['frames'][number]
  previewSize?: number
}

function FrameThumbnail({ project, frame, previewSize = 36 }: FrameThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const scale = Math.min(1, previewSize / Math.max(project.width, project.height))
    const previewWidth = Math.max(1, Math.round(project.width * scale))
    const previewHeight = Math.max(1, Math.round(project.height * scale))
    canvas.width = previewWidth
    canvas.height = previewHeight

    const context = canvas.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, previewWidth, previewHeight)

    const palette = new Map(project.palette.map(({ symbol, color }) => [symbol, color]))
    for (let y = 0; y < previewHeight; y += 1) {
      const sourceY = Math.min(project.height - 1, Math.floor((y + 0.5) * project.height / previewHeight))
      for (let x = 0; x < previewWidth; x += 1) {
        const sourceX = Math.min(project.width - 1, Math.floor((x + 0.5) * project.width / previewWidth))
        for (const layer of frame.layers) {
          if (!layer.visible) continue
          const symbol = layer.pixels[sourceY]?.[sourceX] ?? '.'
          const color = palette.get(symbol)
          if (color) {
            context.fillStyle = color
            context.fillRect(x, y, 1, 1)
          }
        }
      }
    }
  }, [frame, previewSize, project.height, project.palette, project.width])

  return <canvas ref={canvasRef} className="frame-thumbnail" aria-hidden="true" />
}

export default FrameThumbnail
