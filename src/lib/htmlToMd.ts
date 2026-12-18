export const htmlToMarkdown = async (html: string): Promise<string> => {
  const [{ default: TurndownService }, { gfm }] = await Promise.all([
    import('turndown'),
    import('turndown-plugin-gfm'),
  ]);

  const service = new TurndownService({
    headingStyle: 'atx',
    hr: '---',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '*',
  });

  service.use(gfm);
  service.remove(['script', 'style', 'noscript']);

  return service.turndown(html).trim();
};
