# Welcome to Sintaks.dev Markdown Editor

Open, edit, and share Markdown or HTML. This is a real, editable document: try the examples here, then start a new document when you're ready.

## Start here

1. **Open** a local file, or use **Paste → Paste as new document** for clipboard text. To edit this page instead, paste directly into **Source**; **Paste as plain text** drops formatting.
2. Choose **Edit → Clean AI output** for a chat response. Review the suggested changes before applying them.
3. **Preview** the result, then choose **Export → Download copy** to save the file. The same menu has standalone HTML and **Print / Save as PDF**; clipboard formats live in the **Export** panel.

## Pick a view

| View | Use it to |
| --- | --- |
| **Source** | Edit Markdown or HTML directly. Use **Find & replace** to locate and change text. |
| **Visual** | Format text with buttons instead of typing markup. On narrow screens, scroll the formatting row to see more controls. |
| **Split** | Edit source and formatted text side by side on a wide screen. |
| **Preview** | Check the rendered result, including Mermaid diagrams and KaTeX math. |

## Find your tools

- **Files** shows recent documents. Use **Manage documents** to search, rename, or duplicate them. To rename the current file, you can also edit its name beside the pencil.
- **Edit** groups cleanup, the outline, version history, media, and format conversion. On Markdown documents it also opens **Markdown syntax help**, where you can look up a syntax and insert it at the cursor.
- **Export** groups copy and print options. **Settings** controls the theme, font size, wrapping, and more.

On phones the activity rail appears as a row above the editor. With a mouse or keyboard, hover over or tab to a toolbar button for a tooltip.

Cleanup can trim chat preambles, unwrap outer code fences, and tidy headings and lists. After opening or pasting a document, choose **Edit → Compare with original** to check your changes against the imported text.

## Try it on this page

- [ ] In **Visual**, tick this item or make a sentence **bold**.
- [ ] In **Source**, change `42` in the code block, then check it in **Preview**.
- [ ] In **Preview**, use the code block's **Copy** button or select its language label to change how it is highlighted.

```ts
const answer = 42;
console.log(`The answer is ${answer}.`);
```

```mermaid
flowchart LR
    A[Open or paste] --> B[Edit and review]
    B --> C[Copy or download]
```

And here's a little math: $a^2 + b^2 = c^2$.

> Mermaid and math render in Preview. The diagram renderer needs to load online once before it can be used offline.

## For HTML and media

- **Visual** edits the body of a full HTML document while preserving its head, title, and styles. **Preview** blocks scripts and remote media by default for HTML documents.
- In **Edit**, **Treat source as** changes the document type without rewriting its text. **Convert to** rewrites the content in the other format.
- Use **Edit → Insert image or media** to embed an image, video, or audio file up to 5 MB. Embedded files travel with the document.

## Where your work lives

**Saved locally** means changes are saved in this browser, not written back to the file you opened. Use **Export → Download copy** for a backup before clearing browser data or switching devices. The editor doesn't upload your documents.

> Keyboard shortcuts: **Cmd/Ctrl+S** saves a copy and **Cmd/Ctrl+F** finds in Source. Editor actions use **Alt/Option+Shift**: **O** opens a file, **N** starts a document, **E** opens Export, and **K** lists every shortcut. Keys the browser owns, like Cmd/Ctrl+O, N, T, W and P, are left alone.
