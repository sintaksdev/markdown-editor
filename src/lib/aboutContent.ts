export interface HowToStep {
  title: string;
  text: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const HOWTO_STEPS: HowToStep[] = [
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

export const FAQS: FaqItem[] = [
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

export const searchFaqs = (query: string): FaqItem[] => {
  const needle = query.trim().toLowerCase();
  if (!needle) return FAQS;
  return FAQS.filter(
    (item) =>
      item.question.toLowerCase().includes(needle) || item.answer.toLowerCase().includes(needle),
  );
};
