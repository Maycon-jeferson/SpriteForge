import type { UiLanguage, UiTheme } from '../app/types'
import Icon from './Icon'

interface SettingsDialogProps {
  textSize: number
  appliedTextSize: number
  theme: UiTheme
  language: UiLanguage
  translate: (text: string) => string
  onTextSizeChange: (size: number) => void
  onThemeChange: (theme: UiTheme) => void
  onLanguageChange: (language: UiLanguage) => void
  onClose: () => void
}

function SettingsDialog({
  textSize,
  appliedTextSize,
  theme,
  language,
  translate,
  onTextSizeChange,
  onThemeChange,
  onLanguageChange,
  onClose,
}: SettingsDialogProps) {
  function handleThemeChange(value: string) {
    if (value === 'dark' || value === 'light') onThemeChange(value)
  }

  function handleLanguageChange(value: string) {
    if (value === 'pt-BR' || value === 'en') onLanguageChange(value)
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="project-dialog settings-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div className="row project-dialog-heading">
          <div>
            <h2 id="settings-title">{translate('Configurações')}</h2>
            <p className="muted">{translate('Selecione um idioma da interface, um tema e o tamanho de texto mais confortável.')}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={translate('Fechar')}><Icon name="close" /></button>
        </div>
        <label className="settings-field">
          <span>{translate('Tamanho do texto')}</span>
          <div className="settings-size-control">
            <div className="settings-range">
              <input
                type="range"
                aria-label={translate('Tamanho do texto')}
                min="12"
                max="32"
                step="1"
                value={textSize}
                onChange={(event) => onTextSizeChange(Number(event.target.value))}
              />
              <output>{textSize}px</output>
            </div>
            {textSize > appliedTextSize && (
              <small className="settings-size-limit">
                {translate('Limite desta resolução')}: {appliedTextSize}px
              </small>
            )}
          </div>
        </label>
        <label className="settings-field">
          <span>{translate('Tema')}</span>
          <select
            aria-label={translate('Tema')}
            value={theme}
            onChange={(event) => handleThemeChange(event.target.value)}
          >
            <option value="dark">{translate('Escuro')}</option>
            <option value="light">{translate('Claro')}</option>
          </select>
        </label>
        <label className="settings-field">
          <span>{translate('Idioma')}</span>
          <select
            aria-label={translate('Idioma')}
            value={language}
            onChange={(event) => handleLanguageChange(event.target.value)}
          >
            <option value="pt-BR">{translate('Português (Brasil)')}</option>
            <option value="en">{translate('English')}</option>
          </select>
        </label>
        <div className="row settings-actions">
          <button type="button" className="active" onClick={onClose}>{translate('Fechar')}</button>
        </div>
      </section>
    </div>
  )
}

export default SettingsDialog
