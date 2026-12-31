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
  save: vi.fn(),
  restore: vi.fn(),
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
  await clearDatabase()
})

describe('SpriteForge editor integration', () => {
  it('interprets the placeholder example and updates the canvas and timeline', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.click(screen.getByRole('button', { name: 'Interpretar' }))

    expect(await screen.findByRole('button', { name: 'Frame 3' })).toBeTruthy()
    const canvas = container.querySelector<HTMLCanvasElement>('canvas.pixel-canvas')
    expect(canvas).not.toBeNull()
    expect(canvas?.width).toBe(16 * 12)
    expect(container.querySelectorAll('.line-number-gutter span')).toHaveLength(countTextLines(EXAMPLE_SFT))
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

  it('autosaves the current project and lists it in the project manager', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(await screen.findByText(/Salvo localmente às/)).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Projetos' }))

    const dialog = screen.getByRole('dialog', { name: 'Projetos locais' })
    expect(dialog).toBeTruthy()
    expect(within(dialog).getByText('Projeto sem título')).toBeTruthy()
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
})
