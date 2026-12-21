export type HtmlCommand =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'paragraph'
  | 'bullet'
  | 'ordered'
  | 'quote'
  | 'codeblock'
  | 'link'
  | 'rule'
  | 'table'
  | 'image'
  | 'undo'
  | 'redo'
  | 'removeFormat';

export interface HtmlEditorAdapter {
  mount: (host: HTMLElement, bodyHtml: string, onChange: (bodyHtml: string) => void) => void;
  setHtml: (bodyHtml: string) => void;
  getHtml: () => string;
  focus: () => void;
  exec: (command: HtmlCommand, value?: string) => void;
  insertHtml: (html: string) => void;
  isActive: (command: HtmlCommand) => boolean;
  destroy: () => void;
}
