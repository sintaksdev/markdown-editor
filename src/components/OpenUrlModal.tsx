import { useRef, useState } from 'preact/hooks';
import { fetchRemoteFile, type FetchedRemoteFile } from '../lib/remoteFile';
import Modal from './Modal';

export interface OpenUrlModalProps {
  onLoaded: (file: FetchedRemoteFile) => void;
  onClose: () => void;
}

export default function OpenUrlModal({ onLoaded, onClose }: OpenUrlModalProps) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handleClose = () => {
    abortRef.current?.abort();
    onClose();
  };

  const handleSubmit = async (event: Event) => {
    event.preventDefault();
    if (loading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setLoading(true);
    const result = await fetchRemoteFile(url, controller.signal);
    if (controller.signal.aborted) return;

    setLoading(false);
    if ('error' in result) {
      setError(result.error);
      return;
    }

    onLoaded(result);
    onClose();
  };

  return (
    <Modal
      title="Open from URL"
      onClose={handleClose}
      footer={
        <>
          <button type="button" class="btn" onClick={handleClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="open-url-form"
            class="btn btn--primary"
            disabled={loading || !url.trim()}
          >
            {loading ? 'Loading…' : 'Open'}
          </button>
        </>
      }
    >
      <form id="open-url-form" class="open-url-form" onSubmit={(e) => void handleSubmit(e)}>
        <label class="open-url-form__label" for="open-url-input">
          Markdown or HTML file URL
        </label>
        <input
          id="open-url-input"
          class="open-url-form__input"
          type="text"
          inputMode="url"
          autoComplete="url"
          spellcheck={false}
          placeholder="https://raw.githubusercontent.com/…/README.md"
          value={url}
          disabled={loading}
          onInput={(event) => {
            setUrl((event.currentTarget as HTMLInputElement).value);
            if (error) setError(null);
          }}
        />
        <p class="field__hint">
          Supports direct Markdown/HTML links and GitHub or GitLab file URLs. You can also open a
          link directly with <code>?url=https://…</code> or prefix it with{' '}
          <code>markdown.ai.id/</code>
        </p>
        {error ? (
          <p class="embed-modal__error" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
