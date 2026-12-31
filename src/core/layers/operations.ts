import { cloneGrid, createBlankGrid, MAX_LAYERS, type SpriteFrame, type SpriteLayer } from '../sprite/model'

export function createLayer(width: number, height: number, name: string, id: string): SpriteLayer {
  return {
    id,
    name,
    visible: true,
    locked: false,
    pixels: createBlankGrid(width, height),
  }
}

export function duplicateLayer(layer: SpriteLayer, id: string): SpriteLayer {
  return {
    ...layer,
    id,
    name: `${layer.name} copia`,
    pixels: cloneGrid(layer.pixels),
  }
}

export function addLayer(frame: SpriteFrame, layer: SpriteLayer): SpriteFrame {
  if (frame.layers.length >= MAX_LAYERS) {
    throw new Error(`Uma cena pode conter no máximo ${MAX_LAYERS} camadas.`)
  }
  return { ...frame, layers: [...frame.layers, layer] }
}

export function removeLayer(frame: SpriteFrame, layerId: string): SpriteFrame {
  if (frame.layers.length === 1) {
    throw new Error('Mantenha pelo menos uma camada.')
  }
  return { ...frame, layers: frame.layers.filter((layer) => layer.id !== layerId) }
}

export function moveLayer(frame: SpriteFrame, layerId: string, direction: 'up' | 'down'): SpriteFrame {
  const index = frame.layers.findIndex((layer) => layer.id === layerId)
  if (index < 0) return frame
  const target = direction === 'up' ? index + 1 : index - 1
  if (target < 0 || target >= frame.layers.length) return frame
  const layers = [...frame.layers]
  ;[layers[index], layers[target]] = [layers[target], layers[index]]
  return { ...frame, layers }
}
