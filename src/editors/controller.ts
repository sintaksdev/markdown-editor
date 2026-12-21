import type { MediaEmbed } from '../lib/media';

export interface EditorController {
  setValue: (value: string) => void;
  getValue: () => string;
  focus: () => void;
  goToLine: (line: number) => void;
  openSearch: () => void;
  insertText?: (text: string) => void;
  insertHtml?: (html: string) => void;
  insertMedia?: (embed: MediaEmbed) => void;
  runCommand?: (command: string, value?: string) => void;
  queryState?: (command: string, value?: string) => boolean;
  goToHeading?: (index: number) => void;
}
