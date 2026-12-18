import Icon from './Icon';

interface UpdateToastProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  tone?: 'info' | 'error';
}

export default function Toast({ message, actionLabel, onAction, onDismiss, tone }: UpdateToastProps) {
  return (
    <div class={tone === 'error' ? 'toast toast--error' : 'toast'} role="status">
      <span class="toast__text">{message}</span>
      {actionLabel && onAction ? (
        <button type="button" class="btn btn--primary btn--sm" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
      <button type="button" class="btn btn--ghost btn--icon btn--sm" aria-label="Dismiss" onClick={onDismiss}>
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}
