import type { StoredProject } from '../core/storage/indexedDb'
import FrameThumbnail from './FrameThumbnail'
import Icon from './Icon'

interface ProjectGalleryDialogProps {
  projects: StoredProject[]
  currentProjectId: string | null
  storageReady: boolean
  translate: (text: string) => string
  onCreateNew: () => void
  onSave: () => void
  onDuplicate: () => void
  onOpen: (projectId: string) => void
  onDelete: (projectId: string) => void
  onClose: () => void
}

function ProjectGalleryDialog({
  projects,
  currentProjectId,
  storageReady,
  translate,
  onCreateNew,
  onSave,
  onDuplicate,
  onOpen,
  onDelete,
  onClose,
}: ProjectGalleryDialogProps) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="project-dialog" role="dialog" aria-modal="true" aria-labelledby="projects-title">
        <div className="row project-dialog-heading">
          <div>
            <h2 id="projects-title">{translate('Imagens')}</h2>
            <p className="muted">{translate('Imagens salvas neste navegador.')}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={translate('Fechar')}><Icon name="close" /></button>
        </div>
        <div className="row project-manager-actions">
          <button type="button" className="active" onClick={onCreateNew} disabled={!storageReady}>
            <Icon name="add" />{translate('Nova imagem')}
          </button>
          <button type="button" onClick={onSave}>{translate('Salvar agora')}</button>
          <button type="button" onClick={onDuplicate}>{translate('Duplicar imagem atual')}</button>
        </div>
        {projects.length === 0 ? (
          <p className="muted empty-project-list">{translate('Ainda não há imagens salvas.')}</p>
        ) : (
          <div className="image-gallery-grid">
            {projects.map((record) => (
              <article
                className={`image-card ${record.id === currentProjectId ? 'current' : ''}`}
                key={record.id}
              >
                <button
                  type="button"
                  className="image-card-preview"
                  onClick={() => onOpen(record.id)}
                  aria-label={`${translate('Abrir')}: ${record.project.name}`}
                >
                  <FrameThumbnail
                    project={record.project}
                    frame={record.project.frames[0]}
                    previewSize={160}
                  />
                </button>
                <strong className="image-card-title" title={record.project.name}>
                  {record.project.name}
                </strong>
                <span className="image-card-details muted">
                  {record.project.width} × {record.project.height} · {record.project.frames.length} frames
                </span>
                <div className="row image-card-actions">
                  <button type="button" onClick={() => onOpen(record.id)}>
                    {record.id === currentProjectId ? translate('Atual') : translate('Abrir')}
                  </button>
                  <button type="button" onClick={() => onDelete(record.id)}>{translate('Excluir')}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default ProjectGalleryDialog
