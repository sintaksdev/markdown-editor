/**
 * Contract every HTML WYSIWYG engine must satisfy. The editor ships with a
 * DOM-preserving contenteditable engine; a library such as HugeRTE or SunEditor
 * can be swapped in by implementing this interface without touching the shell.
 */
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
  | 'undo'
  | 'redo'
  | 'removeFormat';

export interface HtmlEditorAdapter {
  mount: (host: HTMLElement, bodyHtml: string, onChange: (bodyHtml: string) => void) => void;
  setHtml: (bodyHtml: string) => void;
  getHtml: () => string;
  focus: () => void;
  exec: (command: HtmlCommand, value?: string) => void;
  isActive: (command: HtmlCommand) => boolean;
  destroy: () => void;
}
