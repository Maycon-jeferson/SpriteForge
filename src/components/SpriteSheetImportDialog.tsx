import type { RefObject } from 'react'
import { MAX_FRAMES } from '../core/sprite/model'
import type { SpriteSheetGrid } from '../core/sft/spriteSheetGrid'
import Icon from './Icon'

interface SpriteSheetImportDialogProps {
  image: { width: number; height: number; name: string }
  grid: SpriteSheetGrid
  gridSize: { columns: number; rows: number }
  frameCount: number
  previewRef: RefObject<HTMLCanvasElement | null>
  translate: (text: string) => string
  onGridChange: (key: keyof SpriteSheetGrid, value: number) => void
  onCancel: () => void
  onConfirm: () => void
}

interface GridField {
  key: keyof SpriteSheetGrid
  label: string
  min: number
  max: number
}

function SpriteSheetImportDialog({
  image,
  grid,
  gridSize,
  frameCount,
  previewRef,
  translate,
  onGridChange,
  onCancel,
  onConfirm,
}: SpriteSheetImportDialogProps) {
  const canImportFrames = frameCount >= 1 && frameCount <= MAX_FRAMES
  const gridFields: GridField[] = [
    { key: 'frameWidth', label: 'Largura do frame', min: 1, max: image.width },
    { key: 'frameHeight', label: 'Altura do frame', min: 1, max: image.height },
    { key: 'gapX', label: 'Espaçamento horizontal', min: 0, max: image.width - 1 },
    { key: 'gapY', label: 'Espaçamento vertical', min: 0, max: image.height - 1 },
    { key: 'offsetX', label: 'Margem esquerda', min: 0, max: image.width - 1 },
    { key: 'offsetY', label: 'Margem superior', min: 0, max: image.height - 1 },
  ]

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onCancel()
    }}>
      <section className="project-dialog spritesheet-import-dialog" role="dialog" aria-modal="true" aria-labelledby="spritesheet-import-title">
        <div className="row project-dialog-heading">
          <div>
            <h2 id="spritesheet-import-title">{translate('Importar spritesheet')}</h2>
            <p className="muted">{translate('Ajuste o tamanho dos frames e confira a grade antes de converter.')}</p>
          </div>
          <button type="button" onClick={onCancel} aria-label={translate('Fechar')}><Icon name="close" /></button>
        </div>
        <div className="spritesheet-grid-fields">
          {gridFields.map(({ key, label, min, max }) => (
            <label className="settings-field" key={key}>
              <span>{translate(label)}</span>
              <input
                type="number"
                aria-label={translate(label)}
                min={min}
                max={max}
                value={grid[key]}
                onChange={(event) => onGridChange(
                  key,
                  Math.min(max, Math.max(min, Number(event.target.value) || min)),
                )}
              />
            </label>
          ))}
        </div>
        <div className="spritesheet-preview-summary" aria-live="polite">
          <strong>{gridSize.columns} × {gridSize.rows}</strong>
          <span>{frameCount} {translate('Frames na sequência')}</span>
          {!canImportFrames && (
            <span className="text-error">{translate('A grade precisa conter entre 1 e 500 frames.')}</span>
          )}
        </div>
        <div className="spritesheet-preview">
          <canvas ref={previewRef} aria-label={translate('Prévia da spritesheet')} />
        </div>
        <div className="row spritesheet-import-actions">
          <span className="muted">{image.width} × {image.height} px · {image.name}</span>
          <div className="row">
            <button type="button" onClick={onCancel}>{translate('Cancelar')}</button>
            <button
              type="button"
              className="active"
              disabled={!canImportFrames}
              onClick={onConfirm}
            >
              {translate('Converter para SFT')}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

export default SpriteSheetImportDialog
