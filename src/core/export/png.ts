import type { SpriteFrame, SpriteProject } from '../sprite/model'

const MAX_EXPORT_PIXELS = 16_777_216

export function createFrameCanvas(project: SpriteProject, frame: SpriteFrame, scale = 1): HTMLCanvasElement {
  if (!Number.isInteger(scale) || scale < 1 || scale > 32) {
    throw new Error('A escala PNG deve estar entre 1 e 32.')
  }
  const canvas = document.createElement('canvas')
  canvas.width = project.width * scale
  canvas.height = project.height * scale
  assertCanvasArea(canvas.width, canvas.height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D não está disponível.')
  context.imageSmoothingEnabled = false
  context.clearRect(0, 0, canvas.width, canvas.height)
  drawFrame(context, project, frame, 0, 0, scale)
  return canvas
}

export function createSpritesheet(
  project: SpriteProject,
  direction: 'horizontal' | 'vertical',
  scale = 1,
): HTMLCanvasElement {
  if (!Number.isInteger(scale) || scale < 1 || scale > 32) {
    throw new Error('A escala PNG deve estar entre 1 e 32.')
  }
  if (
    direction === 'horizontal' &&
    project.width * project.frames.length * scale > 32767
  ) {
    throw new Error('A spritesheet excederia o limite seguro do navegador.')
  }
  if (
    direction === 'vertical' &&
    project.height * project.frames.length * scale > 32767
  ) {
    throw new Error('A spritesheet excederia o limite seguro do navegador.')
  }

  const canvas = document.createElement('canvas')
  canvas.width =
    direction === 'horizontal'
      ? project.width * project.frames.length * scale
      : project.width * scale
  canvas.height =
    direction === 'vertical'
      ? project.height * project.frames.length * scale
      : project.height * scale
  assertCanvasArea(canvas.width, canvas.height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D não está disponível.')
  context.imageSmoothingEnabled = false
  context.clearRect(0, 0, canvas.width, canvas.height)

  project.frames.forEach((frame, index) => {
    const offsetX = direction === 'horizontal' ? index * project.width * scale : 0
    const offsetY = direction === 'vertical' ? index * project.height * scale : 0
    drawFrame(context, project, frame, offsetX, offsetY, scale)
  })
  return canvas
}

function assertCanvasArea(width: number, height: number) {
  if (width > 32767 || height > 32767 || width * height > MAX_EXPORT_PIXELS) {
    throw new Error('A imagem excederia o limite seguro de exportação do navegador.')
  }
}

function drawFrame(
  context: CanvasRenderingContext2D,
  project: SpriteProject,
  frame: SpriteFrame,
  offsetX: number,
  offsetY: number,
  scale: number,
) {
  for (const layer of frame.layers) {
    if (!layer.visible) continue
    for (let y = 0; y < project.height; y += 1) {
      for (let x = 0; x < project.width; x += 1) {
        const symbol = layer.pixels[y]?.[x] ?? '.'
        const color = project.palette.find((entry) => entry.symbol === symbol)?.color
        if (color) {
          context.fillStyle = color
          context.fillRect(offsetX + x * scale, offsetY + y * scale, scale, scale)
        }
      }
    }
  }
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string): void {
  canvas.toBlob((blob) => {
    if (!blob) {
      window.alert('Não foi possível gerar o arquivo PNG.')
      return
    }
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, 'image/png')
}
