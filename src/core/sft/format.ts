import {
  assertDimensions,
  MAX_DIMENSION,
  MAX_FRAMES,
  MAX_LAYERS,
  type SpriteProject,
} from '../sprite/model'

export interface SftParseError {
  line: number
  message: string
}

export type SftResult =
  | { ok: true; project: SpriteProject }
  | { ok: false; errors: SftParseError[] }

export const EXAMPLE_SFT = `#SPRITEFORGE 2
#SIZE 16 16

#PALETTE
.=transparent
Y=#F4C542
O=#D87932
D=#315D3D
E=#F2D7A1
B=#563B32

#FRAME 1

#LAYER Corpo visible=1 locked=0
................
................
................
................
................
................
......YYYY......
....YYOOOOYY....
...YOOOOOOOOY...
...YOYYYYYYOY...
...YOOYOOYOOY...
...YOOOOOOOOY...
....YOOOOOOY....
.....YYYYY......
................
................
#ENDLAYER

#FRAME 2

#LAYER Corpo visible=1 locked=0
................
................
................
................
................
................
......YYYY......
....YYOOOOYY....
...YOOOOOOOOY...
...YOYYYYYYOY...
...YOOYOOYOOY...
...YOOOOOOOOY...
....YOOOOOOY....
.....YYYYYY.....
................
................
#ENDLAYER

#FRAME 3

#LAYER Corpo visible=1 locked=0
................
................
................
................
................
................
......YYYY......
....YYOOOOYY....
...YOOOOOOOOY...
...YOYYYYYYOY...
...YOOYOOYOOY...
...YOOOOOOOOY...
....YOOOOOOY....
......YYYY......
................
................
#ENDLAYER

#FPS 6`

export function sftSourceForInterpretation(source: string): string {
  return source.trim() ? source : EXAMPLE_SFT
}

export function countTextLines(source: string): number {
  return source.length === 0 ? 0 : source.split(/\r\n|\r|\n/).length
}

function hexColor(value: string): boolean {
  return /^#[0-9A-F]{6}$/i.test(value)
}

export function parseSft(source: string, name = 'Projeto SFT'): SftResult {
  const errors: SftParseError[] = []
  if (source.length > 4 * 1024 * 1024) {
    return {
      ok: false,
      errors: [{ line: 1, message: 'O arquivo SFT excede o limite seguro de 4 MB.' }],
    }
  }
  const lines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
  let width = 0
  let height = 0
  let fps = 6
  const palette: SpriteProject['palette'] = []
  const frames: SpriteProject['frames'] = []

  if (lines.length > MAX_DIMENSION * MAX_FRAMES + 1000) {
    return {
      ok: false,
      errors: [{ line: 1, message: 'O arquivo excede o limite seguro de conteúdo.' }],
    }
  }

  const lineValue = (index: number): string => lines[index]?.trim() ?? ''

  const versionMatch = lineValue(0).match(/^#SPRITEFORGE\s+(\d+)$/)
  if (!versionMatch) {
    errors.push({ line: 1, message: 'A primeira linha deve ser "#SPRITEFORGE 2".' })
  } else if (versionMatch[1] !== '2') {
    errors.push({ line: 1, message: `Versão ${versionMatch[1]} não suportada. Use a versão 2.` })
  }

  let sizeIndex = -1
  for (let index = 0; index < lines.length; index += 1) {
    if (lineValue(index).startsWith('#SIZE')) {
      if (sizeIndex >= 0) errors.push({ line: index + 1, message: 'Diretiva #SIZE duplicada.' })
      sizeIndex = index
      const match = lineValue(index).match(/^#SIZE\s+(\d+)\s+(\d+)$/)
      if (!match) {
        errors.push({ line: index + 1, message: 'Formato inválido. Use "#SIZE largura altura".' })
        continue
      }
      width = Number(match[1])
      height = Number(match[2])
      try {
        assertDimensions(width, height)
      } catch (error) {
        errors.push({ line: index + 1, message: error instanceof Error ? error.message : 'Dimensões inválidas.' })
      }
    }
  }

  if (sizeIndex < 0) errors.push({ line: 1, message: 'Diretiva #SIZE ausente.' })

  let fpsDirectives = 0
  for (let index = 0; index < lines.length; index += 1) {
    if (lineValue(index).startsWith('#FPS')) {
      fpsDirectives += 1
      if (fpsDirectives > 1) errors.push({ line: index + 1, message: 'Diretiva #FPS duplicada.' })
      const fpsMatch = lineValue(index).match(/^#FPS\s+(\d+)$/)
      if (!fpsMatch) {
        errors.push({ line: index + 1, message: 'Formato inválido. Use "#FPS número".' })
      } else {
        fps = Number(fpsMatch[1])
        if (fps < 1 || fps > 30) {
          errors.push({ line: index + 1, message: 'FPS deve estar entre 1 e 30.' })
        }
      }
    }
  }

  let paletteIndex = -1
  let paletteSections = 0
  for (let index = 0; index < lines.length; index += 1) {
    if (lineValue(index) === '#PALETTE') {
      paletteSections += 1
      paletteIndex = index
    }
  }
  if (paletteSections > 1) errors.push({ line: paletteIndex + 1, message: 'Seção #PALETTE duplicada.' })
  if (paletteIndex < 0) {
    errors.push({ line: 1, message: 'Seção #PALETTE ausente.' })
  } else {
    const symbols = new Set<string>()
    for (let index = paletteIndex + 1; index < lines.length; index += 1) {
      const raw = lines[index]
      const value = raw.trim()
      if (!value) continue
      if (value.startsWith('#')) break
      const match = raw.match(/^\s*(.)\s*=\s*(\S+)\s*$/)
      if (!match) {
        errors.push({ line: index + 1, message: 'Formato de cor inválido. Use "símbolo=#RRGGBB".' })
        continue
      }

      const symbol = match[1]
      const colorValue = match[2].toLowerCase()
      if (symbol === '#' || symbol === '=' || symbol.charCodeAt(0) < 33 || symbol.charCodeAt(0) > 126) {
        errors.push({ line: index + 1, message: 'Use um símbolo ASCII visível, diferente de "#" e "=".' })
        continue
      }
      if (symbols.has(symbol)) {
        errors.push({ line: index + 1, message: `Símbolo "${symbol}" duplicado na paleta.` })
        continue
      }
      if (symbols.size >= 256) {
        errors.push({ line: index + 1, message: 'A paleta pode conter no máximo 256 símbolos.' })
        continue
      }
      symbols.add(symbol)
      if (colorValue === 'transparent') {
        if (symbol !== '.') {
          errors.push({ line: index + 1, message: 'Somente o símbolo "." representa transparência.' })
        } else {
          palette.push({ symbol, color: null })
        }
      } else if (symbol === '.') {
        errors.push({ line: index + 1, message: 'O símbolo "." deve permanecer transparente.' })
      } else if (hexColor(match[2])) {
        palette.push({ symbol, color: match[2].toUpperCase() })
      } else {
        errors.push({ line: index + 1, message: `Cor inválida "${match[2]}". Use hexadecimal de 6 dígitos.` })
      }
    }
    if (!symbols.has('.')) {
      if (symbols.size >= 256) {
        errors.push({ line: paletteIndex + 1, message: 'Reserve um dos 256 símbolos para a transparência ".".' })
      }
      palette.push({ symbol: '.', color: null })
      symbols.add('.')
    }
  }

  const frameNumbers = new Set<number>()
  for (let index = 0; index < lines.length; index += 1) {
    const directive = lineValue(index)
    if (!directive.startsWith('#FRAME')) continue
    const frameMatch = directive.match(/^#FRAME\s+(\d+)$/)
    if (!frameMatch) {
      errors.push({ line: index + 1, message: 'Formato de frame inválido. Use "#FRAME número".' })
      continue
    }
    const frameNumber = Number(frameMatch[1])
    if (frameNumber < 1 || frameNumbers.has(frameNumber)) {
      errors.push({ line: index + 1, message: 'O número do frame deve ser positivo e único.' })
      continue
    }
    frameNumbers.add(frameNumber)
    if (frames.length >= MAX_FRAMES) {
      errors.push({ line: index + 1, message: `Quantidade máxima de ${MAX_FRAMES} frames excedida.` })
      break
    }

    const frameId = `frame-${frameMatch[1]}`
    const frameLayers: SpriteProject['frames'][number]['layers'] = []
    index += 1
    while (index < lines.length && !lineValue(index).startsWith('#FRAME') && !lineValue(index).startsWith('#FPS')) {
      const layerDirective = lineValue(index)
      if (layerDirective.startsWith('#LAYER')) {
        const layerMatch = layerDirective.match(/^#LAYER\s+(.+?)\s+visible=(0|1)(?:\s+locked=(0|1))?$/)
        if (!layerMatch) {
          errors.push({ line: index + 1, message: 'Formato inválido. Use "#LAYER Nome visible=1 locked=0".' })
          while (index < lines.length && lineValue(index) !== '#ENDLAYER') index += 1
          continue
        }
        if (frameLayers.length >= MAX_LAYERS) {
          errors.push({ line: index + 1, message: `Quantidade máxima de ${MAX_LAYERS} camadas excedida.` })
          break
        }
        const name = layerMatch[1].trim()
        const visible = layerMatch[2] === '1'
        const locked = layerMatch[3] === '1'
        const startLine = index + 1
        index += 1
        const pixels: string[][] = []
        while (index < lines.length && lineValue(index) !== '#ENDLAYER') {
          if (lineValue(index).startsWith('#')) {
            errors.push({ line: index + 1, message: 'Diretiva inesperada dentro da camada. Esperado #ENDLAYER.' })
            break
          }
          pixels.push(Array.from(lines[index]))
          index += 1
        }
        if (index >= lines.length || lineValue(index) !== '#ENDLAYER') {
          errors.push({ line: startLine, message: `Camada "${name}" não possui #ENDLAYER.` })
          break
        }
        if (width > 0 && pixels.length !== height) {
          errors.push({ line: startLine + 1, message: `A camada "${name}" deve ter ${height} linhas; encontrou ${pixels.length}.` })
        }
        if (width > 0) {
          for (let row = 0; row < pixels.length; row += 1) {
            if (pixels[row].length !== width) {
              errors.push({ line: startLine + row + 1, message: `Linha do mapa deve ter ${width} caracteres; encontrou ${pixels[row].length}.` })
            }
            const unknownSymbol = pixels[row].find(
              (symbol) => !palette.some((entry) => entry.symbol === symbol),
            )
            if (unknownSymbol !== undefined) {
              errors.push({
                line: startLine + row + 1,
                message: `Símbolo "${unknownSymbol}" não definido na paleta.`,
              })
            }
          }
        }
        frameLayers.push({
          id: `${frameId}-layer-${frameLayers.length + 1}`,
          name,
          visible,
          locked,
          pixels,
        })
      } else if (layerDirective) {
        errors.push({ line: index + 1, message: `Conteúdo inesperado "${layerDirective}". Esperado #LAYER ou o fim do frame.` })
      }
      index += 1
    }
    if (frameLayers.length === 0) {
      errors.push({ line: index + 1, message: `Frame ${frameMatch[1]} não contém camadas.` })
    }
    frames.push({ id: frameId, layers: frameLayers })
    if (lineValue(index).startsWith('#FRAME')) {
      index -= 1
    }
  }

  if (frames.length === 0) errors.push({ line: 1, message: 'Nenhum #FRAME foi encontrado.' })

  if (errors.length > 0) {
    return {
      ok: false,
      errors: errors.length > 100
        ? [...errors.slice(0, 100), { line: 1, message: 'Exibindo os primeiros 100 erros.' }]
        : errors,
    }
  }

  const project: SpriteProject = {
    schemaVersion: 2,
    name,
    width,
    height,
    fps,
    palette,
    frames,
  }
  return { ok: true, project }
}

export function serializeSft(project: SpriteProject): string {
  const lines = [
    '#SPRITEFORGE 2',
    `#SIZE ${project.width} ${project.height}`,
    '',
    '#PALETTE',
  ]
  for (const entry of project.palette) {
    lines.push(`${entry.symbol}=${entry.color ?? 'transparent'}`)
  }
  lines.push('')
  for (let frameIndex = 0; frameIndex < project.frames.length; frameIndex += 1) {
    const frame = project.frames[frameIndex]
    lines.push(`#FRAME ${frameIndex + 1}`)
    lines.push('')
    for (const layer of frame.layers) {
      lines.push(`#LAYER ${layer.name} visible=${layer.visible ? 1 : 0} locked=${layer.locked ? 1 : 0}`)
      for (const row of layer.pixels) lines.push(row.join(''))
      lines.push('#ENDLAYER')
      lines.push('')
    }
  }
  lines.push(`#FPS ${project.fps}`)
  return lines.join('\n').trimEnd()
}
