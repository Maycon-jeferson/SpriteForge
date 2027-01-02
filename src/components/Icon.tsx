export type IconName =
  | 'pencil'
  | 'eraser'
  | 'fill'
  | 'eyedropper'
  | 'line'
  | 'rectangle'
  | 'settings'
  | 'help'
  | 'folder'
  | 'save'
  | 'add'
  | 'download'
  | 'undo'
  | 'redo'
  | 'flip-h'
  | 'flip-v'
  | 'trash'
  | 'eye'
  | 'eye-off'
  | 'play'
  | 'pause'
  | 'move'
  | 'close'
  | 'duplicate'
  | 'rename'
  | 'lock'
  | 'unlock'
  | 'up'
  | 'down'
  | 'copy'
  | 'import'
  | 'layers'
  | 'grid'
  | 'star'

interface IconProps {
  name: IconName
  size?: number
}

function Icon({ name, size = 18 }: IconProps) {
  return (
    <img
      className="ui-icon"
      src={`/icons/${name}.png`}
      width={size}
      height={size}
      aria-hidden="true"
      draggable={false}
    />
  )
}

export default Icon
