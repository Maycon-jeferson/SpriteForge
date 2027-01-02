import Icon from './Icon'

interface HelpDialogProps {
  description: string
  prompt: string
  copyStatus: string
  translate: (text: string) => string
  onDescriptionChange: (description: string) => void
  onCopyPrompt: () => void
  onClose: () => void
}

function HelpDialog({
  description,
  prompt,
  copyStatus,
  translate,
  onDescriptionChange,
  onCopyPrompt,
  onClose,
}: HelpDialogProps) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="project-dialog help-dialog" role="dialog" aria-modal="true" aria-labelledby="help-title">
        <div className="row project-dialog-heading">
          <div>
            <h2 id="help-title">{translate('Como usar o SpriteForge e o SFT')}</h2>
            <p className="muted">{translate('Crie um sprite com uma IA e traga o resultado para o editor.')}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={translate('Fechar ajuda')}><Icon name="close" /></button>
        </div>
        <ol className="help-steps">
          <li>{translate('Copie o prompt abaixo e cole-o em uma IA que gere texto. Preencha a descrição, dimensões, quantidade de frames e FPS.')}</li>
          <li>{translate('Peça o SFT completo em texto puro. Se a IA incluir explicações ou blocos Markdown, peça para retornar somente o conteúdo SFT.')}</li>
          <li>{translate('Traga o resultado para o editor: cole no campo “Linguagem textual SFT” e clique em “Interpretar”, ou salve como arquivo .SFT e use “Importar .SFT”.')}</li>
          <li>{translate('Confira as mensagens de validação. Cada linha do mapa precisa ter a largura definida, cada camada deve ter a altura definida em #SIZE e não pode haver linhas vazias dentro do mapa.')}</li>
        </ol>
        <section className="ai-request-panel" aria-labelledby="ai-request-title">
          <label id="ai-request-title" htmlFor="ai-sprite-description">{translate('O que você quer criar?')}</label>
          <p>{translate('Escreva sua ideia. Ela será inserida automaticamente no prompt abaixo e incluída ao copiar.')}</p>
          <textarea
            id="ai-sprite-description"
            className="ai-description"
            value={description}
            maxLength={2000}
            rows={4}
            placeholder={translate('Ex.: Dragão azul amigável em pixel art, 16x16 px, 4 frames, 2 camadas: corpo e asas.')}
            onChange={(event) => onDescriptionChange(event.target.value)}
          />
        </section>
        <h3 className="help-section-title">{translate('Prévia do prompt para a IA')}</h3>
        <pre className="ai-prompt">{prompt}</pre>
        <div className="row help-actions">
          <button type="button" className="active" onClick={onCopyPrompt}>
            {translate('Copiar prompt completo')}
          </button>
          <span className="muted" role="status">{translate(copyStatus)}</span>
        </div>
        <div className="help-reference">
          <strong>{translate('Referência rápida:')}</strong> {translate('“.” representa transparência; a paleta associa símbolos a cores; frames e camadas são declarados com #FRAME e #LAYER.')}
        </div>
      </section>
    </div>
  )
}

export default HelpDialog
