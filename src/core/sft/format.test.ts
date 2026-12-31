import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  countTextLines,
  EXAMPLE_SFT,
  parseSft,
  serializeSft,
  sftSourceForInterpretation,
} from './format'
import { createInitialProject } from '../sprite/model'

describe('SpriteForge Text Format', () => {
  it('provides a valid animated placeholder example', () => {
    const result = parseSft(EXAMPLE_SFT, 'Exemplo')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.project.width).toBe(16)
      expect(result.project.height).toBe(16)
      expect(result.project.frames).toHaveLength(3)
    }
  })

  it('keeps the distributable sprite example valid and in sync with the placeholder', () => {
    const exampleFile = readFileSync(
      new URL('../../../examples/animated-character.sft', import.meta.url),
      'utf8',
    ).replace(/\r\n/g, '\n').trimEnd()
    expect(exampleFile).toBe(EXAMPLE_SFT)
    expect(parseSft(exampleFile).ok).toBe(true)
  })

  it('uses the example when interpreting an empty editor', () => {
    expect(sftSourceForInterpretation('  \n')).toBe(EXAMPLE_SFT)
    expect(sftSourceForInterpretation('custom sft')).toBe('custom sft')
  })

  it('counts text lines across Windows and Unix line endings', () => {
    expect(countTextLines('')).toBe(0)
    expect(countTextLines('one\ntwo\r\nthree')).toBe(3)
  })
  it('serializes and parses a project', () => {
    const project = createInitialProject('Teste')
    project.fps = 12
    project.frames[0].layers[0].pixels[0][0] = '1'
    const source = serializeSft(project)
    const result = parseSft(source, 'Importado')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.project.width).toBe(32)
      expect(result.project.fps).toBe(12)
      expect(result.project.frames[0].layers[0].pixels[0][0]).toBe('1')
    }
  })

  it('reports unsupported versions with a line number', () => {
    const result = parseSft('#SPRITEFORGE 99\n#SIZE 32 32\n#PALETTE\n.=transparent\n')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0].line).toBe(1)
  })

  it('rejects an undefined pixel symbol', () => {
    const source = [
      '#SPRITEFORGE 2',
      '#SIZE 2 1',
      '#PALETTE',
      '.=transparent',
      '#FRAME 1',
      '#LAYER Base visible=1 locked=0',
      'Z.',
      '#ENDLAYER',
    ].join('\n')
    const result = parseSft(source)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.some((error) => error.message.includes('Z'))).toBe(true)
  })

  it('rejects duplicate palette symbols', () => {
    const source = [
      '#SPRITEFORGE 2',
      '#SIZE 1 1',
      '#PALETTE',
      '1=#111111',
      '1=#222222',
      '#FRAME 1',
      '#LAYER Base visible=1 locked=0',
      '.',
      '#ENDLAYER',
    ].join('\n')
    const result = parseSft(source)
    expect(result.ok).toBe(false)
  })

  it('rejects map dimensions that do not match #SIZE', () => {
    const source = [
      '#SPRITEFORGE 2',
      '#SIZE 3 2',
      '#PALETTE',
      '.=transparent',
      '#FRAME 1',
      '#LAYER Base visible=1 locked=0',
      '..',
      '..',
      '#ENDLAYER',
    ].join('\n')
    const result = parseSft(source)
    expect(result.ok).toBe(false)
  })

  it('reports an invalid FPS once instead of once per palette entry', () => {
    const source = [
      '#SPRITEFORGE 2',
      '#SIZE 1 1',
      '#PALETTE',
      '.=transparent',
      '1=#111111',
      '#FRAME 1',
      '#LAYER Base visible=1 locked=0',
      '.',
      '#ENDLAYER',
      '#FPS 45',
    ].join('\n')
    const result = parseSft(source)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.filter((error) => error.message.includes('FPS'))).toHaveLength(1)
    }
  })

  it('rejects SFT inputs larger than the safe file limit', () => {
    const result = parseSft('x'.repeat(4 * 1024 * 1024 + 1))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0].message).toContain('4 MB')
  })

  it('keeps the transparency symbol reserved for transparent pixels', () => {
    const source = [
      '#SPRITEFORGE 2',
      '#SIZE 1 1',
      '#PALETTE',
      '.=#FFFFFF',
      '#FRAME 1',
      '#LAYER Base visible=1 locked=0',
      '.',
      '#ENDLAYER',
    ].join('\n')
    const result = parseSft(source)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.some((error) => error.message.includes('deve permanecer transparente'))).toBe(true)
  })

  it('reports at most one undefined symbol per pixel row', () => {
    const source = [
      '#SPRITEFORGE 2',
      '#SIZE 1 1',
      '#PALETTE',
      '.=transparent',
      '#FRAME 1',
      '#LAYER Base visible=1 locked=0',
      'Z'.repeat(2000),
      '#ENDLAYER',
    ].join('\n')
    const result = parseSft(source)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.filter((error) => error.message.includes('não definido na paleta'))).toHaveLength(1)
    }
  })
})
