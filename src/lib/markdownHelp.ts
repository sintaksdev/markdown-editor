export interface MarkdownSnippet {
  id: string;
  label: string;
  syntax: string;
  insert: string;
}

export interface MarkdownSnippetGroup {
  id: string;
  title: string;
  items: MarkdownSnippet[];
}

export const MARKDOWN_HELP: MarkdownSnippetGroup[] = [
  {
    id: 'text',
    title: 'Text',
    items: [
      { id: 'bold', label: 'Bold', syntax: '**bold text**', insert: '**bold text**' },
      { id: 'italic', label: 'Italic', syntax: '*italic text*', insert: '*italic text*' },
      {
        id: 'strike',
        label: 'Strikethrough',
        syntax: '~~struck text~~',
        insert: '~~struck text~~',
      },
      { id: 'inline-code', label: 'Inline code', syntax: '`code`', insert: '`code`' },
    ],
  },
  {
    id: 'blocks',
    title: 'Blocks',
    items: [
      { id: 'heading', label: 'Heading', syntax: '## Heading', insert: '## Heading' },
      { id: 'quote', label: 'Blockquote', syntax: '> Quoted text', insert: '> Quoted text' },
      { id: 'divider', label: 'Divider', syntax: '---', insert: '---' },
      {
        id: 'table',
        label: 'Table',
        syntax: '| Column | Column |',
        insert: '| Column | Column |\n| --- | --- |\n| Text | Text |\n',
      },
    ],
  },
  {
    id: 'lists',
    title: 'Lists',
    items: [
      {
        id: 'bullet',
        label: 'Bullet list',
        syntax: '- First item',
        insert: '- First item\n- Second item\n',
      },
      {
        id: 'numbered',
        label: 'Numbered list',
        syntax: '1. First item',
        insert: '1. First item\n2. Second item\n',
      },
      {
        id: 'task',
        label: 'Task list',
        syntax: '- [ ] Task',
        insert: '- [ ] Open task\n- [x] Done task\n',
      },
    ],
  },
  {
    id: 'links',
    title: 'Links and media',
    items: [
      {
        id: 'link',
        label: 'Link',
        syntax: '[label](https://example.com)',
        insert: '[label](https://example.com)',
      },
      {
        id: 'image',
        label: 'Image',
        syntax: '![alt text](image.png)',
        insert: '![alt text](image.png)',
      },
    ],
  },
  {
    id: 'code-math',
    title: 'Code and math',
    items: [
      {
        id: 'code-block',
        label: 'Code block',
        syntax: '```ts',
        insert: '```ts\nconst value = 1;\n```\n',
      },
      {
        id: 'inline-math',
        label: 'Inline math',
        syntax: '$a^2 + b^2 = c^2$',
        insert: '$a^2 + b^2 = c^2$',
      },
      {
        id: 'display-math',
        label: 'Display math',
        syntax: '$$ ... $$',
        insert: '$$\n\\int_0^1 x^2\\,dx\n$$\n',
      },
      {
        id: 'mermaid',
        label: 'Mermaid diagram',
        syntax: '```mermaid',
        insert: '```mermaid\nflowchart LR\n    A --> B\n```\n',
      },
    ],
  },
];

const matches = (snippet: MarkdownSnippet, needle: string): boolean =>
  `${snippet.label} ${snippet.syntax} ${snippet.insert}`.toLowerCase().includes(needle);

export const searchSnippets = (query: string): MarkdownSnippetGroup[] => {
  const needle = query.trim().toLowerCase();
  if (!needle) return MARKDOWN_HELP;
  return MARKDOWN_HELP.map((group) => ({
    ...group,
    items: group.items.filter(
      (snippet) => matches(snippet, needle) || group.title.toLowerCase().includes(needle),
    ),
  })).filter((group) => group.items.length > 0);
};
