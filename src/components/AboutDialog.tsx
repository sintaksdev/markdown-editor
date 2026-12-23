import Modal from './Modal';
import { HOWTO_STEPS } from '../lib/aboutContent';

interface AboutDialogProps {
  onClose: () => void;
  onOpenPrivacy?: () => void;
  onOpenHelp?: () => void;
}

export default function AboutDialog({ onClose, onOpenPrivacy, onOpenHelp }: AboutDialogProps) {
  return (
    <Modal
      title="About Markdown.ai.id"
      onClose={onClose}
      footer={
        <button type="button" class="btn" onClick={onClose}>
          Close
        </button>
      }
    >
      <div class="privacy about-dialog">
        <p>
          <strong>Markdown.ai.id</strong> is a free, open-source Markdown and HTML editor built for
          output that comes out of AI assistants. It runs entirely in your browser, keeps every
          document on your own device, and needs no account.
        </p>
        <p>
          Built and maintained by{' '}
          <a href="https://www.sintaks.dev" target="_blank" rel="noopener noreferrer">
            sintaks.dev
          </a>
          .
        </p>

        <details class="about-dialog__section">
          <summary>How to clean up AI-generated Markdown</summary>
          <ol>
            {HOWTO_STEPS.map((step) => (
              <li key={step.title}>
                <strong>{step.title}</strong> {step.text}
              </li>
            ))}
          </ol>
        </details>

        <p class="about-dialog__meta">
          <a href="https://www.sintaks.dev" target="_blank" rel="noopener noreferrer">
            sintaks.dev
          </a>{' '}
          ·{' '}
          <a
            href="https://github.com/sintaksdev/markdown-editor"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub repository
          </a>{' '}
          · MIT license
          {onOpenHelp ? (
            <>
              {' '}
              ·{' '}
              <button type="button" class="link-button" onClick={onOpenHelp}>
                Help &amp; FAQ
              </button>
            </>
          ) : null}
          {onOpenPrivacy ? (
            <>
              {' '}
              ·{' '}
              <button type="button" class="link-button" onClick={onOpenPrivacy}>
                Privacy
              </button>
            </>
          ) : null}
        </p>
      </div>
    </Modal>
  );
}
