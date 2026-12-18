import type { Snapshot } from '../lib/types';
import Modal from './Modal';

interface HistoryModalProps {
  snapshots: Snapshot[];
  onRestore: (snapshot: Snapshot) => void;
  onSnapshot: () => void;
  onClose: () => void;
}

const formatWhen = (timestamp: number): string =>
  new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const REASON_LABEL: Record<Snapshot['reason'], string> = {
  auto: 'Automatic',
  'pre-cleanup': 'Before cleanup',
  manual: 'Manual',
};

export default function HistoryModal({ snapshots, onRestore, onSnapshot, onClose }: HistoryModalProps) {
  return (
    <Modal
      title="Version history"
      onClose={onClose}
      footer={
        <>
          <button type="button" class="btn" onClick={onSnapshot}>
            Snapshot now
          </button>
          <button type="button" class="btn btn--primary" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      {snapshots.length === 0 ? (
        <p class="pane__note">
          No snapshots yet. One is stored automatically before each AI cleanup, and you can add one
          any time.
        </p>
      ) : (
        <div class="doc-list">
          {snapshots.map((snapshot) => (
            <div key={snapshot.id} class="doc-item">
              <div class="doc-item__main">
                <div class="doc-item__name">{formatWhen(snapshot.createdAt)}</div>
                <div class="doc-item__meta">
                  {REASON_LABEL[snapshot.reason]} · {snapshot.content.length.toLocaleString('en-US')}{' '}
                  chars
                </div>
              </div>
              <button
                type="button"
                class="btn btn--sm"
                onClick={() => {
                  if (window.confirm('Restore this snapshot? The current content is snapshotted first.')) {
                    onRestore(snapshot);
                  }
                }}
              >
                Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
