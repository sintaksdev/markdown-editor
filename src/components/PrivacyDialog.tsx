import Modal from './Modal';

interface PrivacyDialogProps {
  onClose: () => void;
}

export default function PrivacyDialog({ onClose }: PrivacyDialogProps) {
  return (
    <Modal
      title="Privacy"
      onClose={onClose}
      footer={
        <button type="button" class="btn" onClick={onClose}>
          Close
        </button>
      }
    >
      <div class="privacy">
        <h3>Your documents stay on this device</h3>
        <p>
          Documents are stored in this browser's IndexedDB with local snapshots. They are never
          uploaded, and there is no account or server-side processing of document content.
        </p>

        <h3>What is measured</h3>
        <p>
          Page loads are counted with Cloudflare Web Analytics. It sets no cookies, stores nothing
          on your device, creates no identifier, and does not track you across sites. Each count
          records the page URL, the referrer, the country derived from the request, and basic
          device and browser type.
        </p>
        <p>
          Document content, document names, and linked document URLs are never sent. A{' '}
          <code>?url=</code> value is removed from the address bar before any script reads it.
        </p>

        <h3>Why there is no consent banner</h3>
        <p>
          Because no information is stored on or read from your device, and no personal profile is
          built, this measurement falls outside the consent requirement. Cloudflare processes the
          data as a processor under its data processing addendum.
        </p>

        <h3>Offline use</h3>
        <p>
          After the first visit the editor works fully offline. When you are offline, nothing is
          reported.
        </p>

        <h3>Questions</h3>
        <p>
          Write to <a href="mailto:info@sintaks.dev">info@sintaks.dev</a>. The source code is at{' '}
          <a href="https://github.com/sintaksdev/markdown-editor" target="_blank" rel="noreferrer">
            github.com/sintaksdev/markdown-editor
          </a>
          .
        </p>
      </div>
    </Modal>
  );
}
