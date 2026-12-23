import Modal from './Modal';

interface AboutDialogProps {
  onClose: () => void;
  onOpenPrivacy?: () => void;
}

const HOWTO_STEPS = [
  {
    title: 'Copy the response',
    text: 'from the AI assistant, including any code fences and chat preamble.',
  },
  {
    title: 'Paste it into the editor:',
    text: 'open markdown.ai.id and paste it into the editor, or use Files then Paste as new document.',
  },
  {
    title: 'Run the cleanup:',
    text: 'choose Edit then Clean AI output and review the suggested changes before applying them.',
  },
  {
    title: 'Check the preview:',
    text: 'open Preview to confirm that tables, Mermaid diagrams, and math render correctly.',
  },
  {
    title: 'Export the document:',
    text: 'use Download copy, Export standalone HTML, or Print / Save as PDF to save the cleaned file.',
  },
];

const FAQS = [
  {
    question: 'Is markdown.ai.id free to use?',
    answer:
      'Yes. The editor is free and open source under the MIT license, with no account, no subscription, and no usage limits. You can also clone the repository and host it yourself.',
  },
  {
    question: 'Are my documents uploaded anywhere?',
    answer:
      "No. Documents are saved in your browser's IndexedDB storage on your own device. There is no account, no backend, and no server-side processing of document content. Only anonymous, cookie-free page views are counted.",
  },
  {
    question: 'Does the editor work offline?',
    answer:
      'Yes. After the first visit the editor installs as a PWA and works fully offline, including editing, preview, and export. Mermaid diagram rendering needs one online load before it is cached for offline use.',
  },
  {
    question: 'Can it clean up Markdown copied from ChatGPT or Claude?',
    answer:
      'Yes. Clean AI output strips chat preambles and closers, unwraps code fences that wrap an entire response, and normalizes headings and list indentation. Every suggestion is shown for review before it is applied.',
  },
  {
    question: 'Does it support Mermaid diagrams and LaTeX math?',
    answer:
      'Yes. The preview renders Mermaid flowcharts, sequence diagrams, and other diagram types, and KaTeX renders inline and display math. You can insert both from the formatting bar or the right-click menu.',
  },
  {
    question: 'Can I edit HTML documents as well as Markdown?',
    answer:
      'Yes. Full HTML documents keep their head, title, and styles while you edit the body. The HTML preview runs in a sandboxed frame with scripts and remote media blocked unless you opt in.',
  },
  {
    question: 'Can I open a Markdown file directly from a URL?',
    answer:
      'Yes. Use Files then Open from URL, or link straight to the editor with the url query parameter, for example markdown.ai.id/?url=https://example.com/README.md. GitHub and GitLab file links are converted to their raw text form automatically.',
  },
];

export default function AboutDialog({ onClose, onOpenPrivacy }: AboutDialogProps) {
  return (
    <Modal
      title="About Markdown.ai.id"
      onClose={onClose}
      wide
      footer={
        <button type="button" class="btn" onClick={onClose}>
          Close
        </button>
      }
    >
      <div class="privacy about-dialog">
        <p>
          Markdown.ai.id is a free, open-source Markdown and HTML editor built for output that comes
          out of AI assistants. It runs entirely in your browser, keeps every document on your own
          device, and needs no account. It is published by{' '}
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

        <details class="about-dialog__section" open>
          <summary>Frequently asked questions</summary>
          {FAQS.map((item) => (
            <div key={item.question}>
              <h3>{item.question}</h3>
              <p>{item.answer}</p>
            </div>
          ))}
        </details>

        <p class="about-dialog__meta">
          Markdown.ai.id by{' '}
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
