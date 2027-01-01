// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { countTextLines, EXAMPLE_SFT } from './core/sft/format'

const canvasContext = {
  imageSmoothingEnabled: false,
  fillStyle: '',
  clearRect: vi.fn(),
  fillRect: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  stroke: vi.fn(),
  strokeRect: vi.fn(),
  setLineDash: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  drawImage: vi.fn(),
  getImageData: vi.fn(),
  createImageData: vi.fn((width: number, height: number) => ({
    data: new Uint8ClampedArray(width * height * 4),
  })),
  putImageData: vi.fn(),
}

async function clearDatabase() {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('spriteforge-local')
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

beforeEach(async () => {
  await clearDatabase()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    canvasContext as unknown as CanvasRenderingContext2D,
  )
})

afterEach(async () => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  await clearDatabase()
})

describe('SpriteForge editor integration', () => {
  it('interprets the placeholder example and updates the canvas and timeline', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.click(screen.getByRole('button', { name: 'Interpretar' }))

    expect(await screen.findByRole('button', { name: 'Frame 3' })).toBeTruthy()
    expect(container.querySelectorAll('canvas.frame-thumbnail')).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Frame 3' }).textContent).toBe('3')
    const canvas = container.querySelector<HTMLCanvasElement>('canvas.pixel-canvas')
    expect(canvas).not.toBeNull()
    expect(canvas?.width).toBe(16 * 12)
    expect(container.querySelectorAll('.line-number-gutter span')).toHaveLength(countTextLines(EXAMPLE_SFT))
  })

  it('sizes the canvas from SFT dimensions and supports zoom up to 64px', async () => {
    const { container } = render(<App />)
    const source = `#SPRITEFORGE 2
#SIZE 3 2
#PALETTE
.=transparent
X=#FFFFFF
#FRAME 1
#LAYER Layer visible=1 locked=0
XXX
...
#ENDLAYER`
    fireEvent.change(screen.getByRole('textbox', { name: 'Editor de código SFT' }), {
      target: { value: source },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Interpretar' }))

    const canvas = container.querySelector<HTMLCanvasElement>('.pixel-canvas')
    const zoomSlider = container.querySelector<HTMLInputElement>('.document-section input[type="range"]')
    await waitFor(() => {
      expect(canvas?.width).toBe(3 * 12)
      expect(canvas?.height).toBe(2 * 12)
    })
    expect(zoomSlider?.max).toBe('64')

    fireEvent.change(zoomSlider!, { target: { value: '64' } })
    await waitFor(() => {
      expect(canvas?.width).toBe(3 * 64)
      expect(canvas?.height).toBe(2 * 64)
    })
    expect(canvas?.style.width).toBe('192px')
    expect(canvas?.style.height).toBe('128px')
  })

  it('moves and deletes pixels with the selection tool', async () => {
    const { container } = render(<App />)
    const source = `#SPRITEFORGE 2
#SIZE 3 2
#PALETTE
.=transparent
X=#FFFFFF
Y=#000000
#FRAME 1
#LAYER Layer visible=1 locked=0
XY.
...
#ENDLAYER`
    fireEvent.change(screen.getByRole('textbox', { name: 'Editor de código SFT' }), {
      target: { value: source },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Interpretar' }))
    await waitFor(() => expect(screen.getByText('Formato válido')).toBeTruthy())

    const canvas = container.querySelector<HTMLCanvasElement>('.pixel-canvas')!
    await waitFor(() => expect(canvas.width).toBe(36))
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 36,
      bottom: 24,
      width: 36,
      height: 24,
      toJSON: () => ({}),
    })
    canvas.setPointerCapture = vi.fn()
    const pointer = (type: string, clientX: number, clientY: number) =>
      new MouseEvent(type, { bubbles: true, button: 0, clientX, clientY })

    fireEvent.click(screen.getByRole('button', { name: 'Seleção' }))
    fireEvent(canvas, pointer('pointerdown', 2, 2))
    fireEvent(canvas, pointer('pointerup', 2, 2))
    const strokesAfterSelection = canvasContext.strokeRect.mock.calls.length
    fireEvent(canvas, pointer('pointerdown', 30, 18))
    fireEvent(canvas, pointer('pointerup', 30, 18))
    expect(canvasContext.strokeRect.mock.calls.length).toBe(strokesAfterSelection)

    fireEvent(canvas, pointer('pointerdown', 2, 2))
    fireEvent(canvas, pointer('pointerup', 2, 2))
    fireEvent(canvas, pointer('pointerdown', 2, 2))
    fireEvent(canvas, pointer('pointermove', 14, 2))
    fireEvent(canvas, pointer('pointerup', 14, 2))
    expect(canvasContext.strokeRect).toHaveBeenCalled()
    expect((screen.getByRole('button', { name: 'Desfazer' }) as HTMLButtonElement).disabled).toBe(false)

    const editor = screen.getByRole('textbox', { name: 'Editor de código SFT' })
    await waitFor(() => expect((editor as HTMLTextAreaElement).value).toContain('.X.'))

    fireEvent.keyDown(window, { key: 'Delete' })
    await waitFor(() => expect((editor as HTMLTextAreaElement).value).toContain('...\n...'))
  })

  it('updates the active palette color from the wheel and keeps recent colors unique', () => {
    const { container } = render(<App />)
    const colorInput = screen.getByLabelText('Escolher cor') as HTMLInputElement
    const brightness = screen.getByRole('slider', { name: 'Brilho' })
    const wheel = screen.getByRole('slider', { name: 'Roda de cores' }) as HTMLDivElement

    fireEvent.change(brightness, { target: { value: '100' } })
    expect(colorInput.value).toBe('#ffffff')

    vi.spyOn(wheel, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 140,
      bottom: 140,
      width: 140,
      height: 140,
      toJSON: () => ({}),
    })
    wheel.setPointerCapture = vi.fn()
    fireEvent(wheel, new MouseEvent('pointerdown', {
      bubbles: true,
      button: 0,
      clientX: 140,
      clientY: 70,
    }))
    fireEvent(wheel, new MouseEvent('pointerup', { bubbles: true, button: 0 }))

    expect(colorInput.value).toBe('#80ff00')
    expect(container.querySelector('.palette .swatch.selected')?.getAttribute('title')).toBe('#80FF00')

    fireEvent.click(screen.getByTitle('#FACC15'))
    fireEvent.click(screen.getByRole('button', { name: 'Usar cor #80FF00' }))
    expect(container.querySelector('.palette .swatch.selected')?.getAttribute('title')).toBe('#80FF00')
    expect(container.querySelectorAll('.color-history-swatch[title="#80FF00"]')).toHaveLength(1)
  })

  it('keeps the last valid visual when the text becomes invalid', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Interpretar' }))
    await screen.findByRole('button', { name: 'Frame 3' })

    fireEvent.change(screen.getByRole('textbox', { name: 'Editor de código SFT' }), {
      target: { value: '#SPRITEFORGE 2\n#SIZE 4 4\n#PALETTE\n.=transparent\n#FRAME 1\n#LAYER X visible=1 locked=0\n.' },
    })

    await waitFor(() => {
      expect(screen.getByText(/mantendo o último desenho válido/)).toBeTruthy()
    }, { timeout: 2000 })
    expect(screen.getByRole('button', { name: 'Frame 3' })).toBeTruthy()
  })

  it('saves the current image only when requested and lists it in the image gallery', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(await screen.findByText('Novo projeto')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText(/Salvo localmente às/)).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Imagens' }))

    const dialog = screen.getByRole('dialog', { name: 'Imagens' })
    expect(dialog).toBeTruthy()
    expect(within(dialog).getByText('Imagem sem título')).toBeTruthy()
    expect(dialog.querySelector('.image-gallery-grid .frame-thumbnail')).toBeTruthy()
  })

  it('does not autosave when SFT text is interpreted', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(await screen.findByText('Novo projeto')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Interpretar' }))
    await screen.findByRole('button', { name: 'Frame 3' })
    await user.click(screen.getByRole('button', { name: 'Imagens' }))

    const dialog = screen.getByRole('dialog', { name: 'Imagens' })
    expect(within(dialog).getByText('Ainda não há imagens salvas.')).toBeTruthy()
  })

  it('previews and adjusts sprite-sheet cells before importing animation frames', async () => {
    const rgba = new Uint8ClampedArray(5 * 2 * 4)
    for (let y = 0; y < 2; y += 1) {
      for (const x of [0, 1]) rgba.set([255, 0, 0, 255], (y * 5 + x) * 4)
      for (const x of [3, 4]) rgba.set([0, 0, 255, 255], (y * 5 + x) * 4)
    }
    vi.spyOn(canvasContext, 'getImageData').mockReturnValue({ data: rgba } as ImageData)
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({
      width: 5,
      height: 2,
      close: vi.fn(),
    }))

    const { container } = render(<App />)
    await screen.findByText('Novo projeto')
    const imageInput = container.querySelector<HTMLInputElement>('input[type="file"][accept="image/*"]')
    expect(imageInput).not.toBeNull()
    fireEvent.change(imageInput!, {
      target: { files: [new File(['sheet'], 'walk.png', { type: 'image/png' })] },
    })

    const dialog = await screen.findByRole('dialog', { name: 'Importar spritesheet' })
    expect(within(dialog).getByLabelText('Prévia da spritesheet')).toBeTruthy()
    expect((within(dialog).getByLabelText('Largura do frame') as HTMLInputElement).value).toBe('2')
    expect(screen.queryByRole('button', { name: 'Frame 2' })).toBeNull()

    fireEvent.change(within(dialog).getByLabelText('Largura do frame'), { target: { value: '1' } })
    fireEvent.change(within(dialog).getByLabelText('Altura do frame'), { target: { value: '1' } })
    expect(within(dialog).getByText('6 Frames na sequência')).toBeTruthy()
    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Converter para SFT' }))
    expect(await screen.findByRole('button', { name: 'Frame 6' })).toBeTruthy()
    await waitFor(() => expect(container.querySelector('.status')?.textContent).toBe(
      'Spritesheet convertida: 6 frames em sequência',
    ))
  })

  it('keeps the previous image when the title changes and updates the renamed image later', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(await screen.findByText('Novo projeto')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Imagem sem título' }))
    const nameInput = screen.getByRole('textbox', { name: 'Nome da imagem' })
    await user.clear(nameInput)
    await user.type(nameInput, 'Sprite azul')
    await user.keyboard('{Enter}')

    await waitFor(() => expect(screen.getByText('Sprite azul')).toBeTruthy())
    await user.click(screen.getByRole('button', { name: 'Imagens' }))
    const dialog = screen.getByRole('dialog', { name: 'Imagens' })
    await waitFor(() => {
      expect(within(dialog).getByText('Imagem sem título')).toBeTruthy()
      expect(within(dialog).getByText('Sprite azul')).toBeTruthy()
      expect(dialog.querySelectorAll('.image-card')).toHaveLength(2)
    })

    await user.click(within(dialog).getByRole('button', { name: 'Fechar' }))
    await user.click(screen.getByRole('button', { name: 'Sprite azul' }))
    const renamedInput = screen.getByRole('textbox', { name: 'Nome da imagem' })
    await user.clear(renamedInput)
    await user.type(renamedInput, 'Sprite azul v2')
    await user.keyboard('{Enter}')

    await waitFor(() => expect(screen.getByText('Sprite azul v2')).toBeTruthy())
    await user.click(screen.getByRole('button', { name: 'Imagens' }))
    const updatedDialog = screen.getByRole('dialog', { name: 'Imagens' })
    await waitFor(() => {
      expect(updatedDialog.querySelectorAll('.image-card')).toHaveLength(3)
      expect(within(updatedDialog).getByText('Imagem sem título')).toBeTruthy()
      expect(within(updatedDialog).getByText('Sprite azul')).toBeTruthy()
      expect(within(updatedDialog).getByText('Sprite azul v2')).toBeTruthy()
    })
  })

  it('opens the SFT help modal with a usable AI prompt', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '? Como usar' }))

    const dialog = screen.getByRole('dialog', { name: 'Como usar o SpriteForge e o SFT' })
    expect(within(dialog).getByText(/cole-o em uma IA que gere texto/i)).toBeTruthy()
    expect(within(dialog).getByText(/#SPRITEFORGE 2/)).toBeTruthy()
    expect(within(dialog).getByText(/NÃO crie, gere, desenhe, renderize ou anexe uma imagem/)).toBeTruthy()
    expect(within(dialog).getByText(/Não coloque linhas em branco dentro de um mapa/)).toBeTruthy()
    expect(within(dialog).getByText(/nunca deixe placeholders no resultado/)).toBeTruthy()
    const description = 'Um dragão azul simpático com asas abertas.'
    const requestField = within(dialog).getByRole('textbox', { name: 'O que você quer criar?' })
    expect(requestField.getAttribute('placeholder')).toMatch(/16x16 px, 4 frames, 2 camadas/)
    await user.type(requestField, description)
    expect(dialog.querySelector('.ai-prompt')?.textContent).toContain(`Descrição do sprite: ${description}`)

    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    try {
      await user.click(within(dialog).getByRole('button', { name: 'Copiar prompt completo' }))
      await waitFor(() => expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining(`Descrição do sprite: ${description}`),
      ))
    } finally {
      if (originalClipboard) {
        Object.defineProperty(navigator, 'clipboard', originalClipboard)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }

    await user.click(within(dialog).getByRole('button', { name: 'Fechar ajuda' }))
    expect(screen.queryByRole('dialog', { name: 'Como usar o SpriteForge e o SFT' })).toBeNull()
  })

  it('supports hand, zoom, wheel, and fit navigation shortcuts', () => {
    const { container } = render(<App />)
    const stage = container.querySelector('.stage')
    const zoomSlider = container.querySelector<HTMLInputElement>('.document-section input[type="range"]')

    fireEvent.keyDown(zoomSlider!, { key: 'h' })
    expect(stage?.getAttribute('data-navigation-mode')).toBe('hand')
    fireEvent.keyDown(zoomSlider!, { key: 'z' })
    expect(stage?.getAttribute('data-navigation-mode')).toBe('zoom')
    fireEvent.keyDown(stage!, { key: ' ', code: 'Space' })
    expect(stage?.getAttribute('data-navigation-mode')).toBe('hand')
    fireEvent.keyUp(window, { key: ' ', code: 'Space' })
    expect(stage?.getAttribute('data-navigation-mode')).toBe('zoom')

    fireEvent.wheel(stage!, { ctrlKey: true, deltaY: -100 })
    expect(zoomSlider?.value).toBe('13')
    fireEvent.keyDown(window, { key: '0', ctrlKey: true })
    expect(zoomSlider?.value).toBe('1')
  })

  it('keeps drawing tools icon-only and applies the appearance and language settings', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    const pencilTool = screen.getByRole('button', { name: 'Lápis' })
    expect(pencilTool.querySelector('img')?.getAttribute('src')).toBe('/icons/pencil.png')

    await user.click(screen.getByRole('button', { name: 'Configurações' }))
    const dialog = screen.getByRole('dialog', { name: 'Configurações' })
    const textSizeSlider = within(dialog).getByRole('slider', { name: 'Tamanho do texto' })

    expect(textSizeSlider.getAttribute('min')).toBe('12')
    expect(textSizeSlider.getAttribute('max')).toBe('32')
    fireEvent.change(textSizeSlider, { target: { value: '32' } })
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Tema' }), 'light')
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Idioma' }), 'en')

    const app = container.querySelector('.spriteforge-app')
    expect(within(dialog).getByText('32px')).toBeTruthy()
    expect(app?.getAttribute('data-text-size')).toBe('16')
    expect(app?.getAttribute('style')).toContain('--text-scale: 1.23')
    expect(app?.getAttribute('data-theme')).toBe('light')
    expect(app?.getAttribute('lang')).toBe('en')
    expect(screen.getByRole('heading', { name: 'Tools' })).toBeTruthy()
    expect(screen.getByText('Screen limit: 16px')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pencil' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Settings' })).toBeTruthy()
  })
})
