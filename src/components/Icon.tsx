import type { JSX } from 'preact';

type IconName =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'code'
  | 'codeblock'
  | 'link'
  | 'bullet'
  | 'ordered'
  | 'task'
  | 'quote'
  | 'rule'
  | 'table'
  | 'image'
  | 'undo'
  | 'redo'
  | 'search'
  | 'download'
  | 'install'
  | 'upload'
  | 'folder-open'
  | 'paste'
  | 'plus'
  | 'menu'
  | 'settings'
  | 'sun'
  | 'moon'
  | 'monitor'
  | 'close'
  | 'copy'
  | 'wand'
  | 'diff'
  | 'outline'
  | 'history'
  | 'export'
  | 'split'
  | 'eye'
  | 'convert'
  | 'printer'
  | 'help'
  | 'file'
  | 'documents'
  | 'edit'
  | 'trash'
  | 'duplicate'
  | 'check'
  | 'chevron-down'
  | 'heart'
  | 'math'
  | 'diagram';

const PATHS: Record<IconName, JSX.Element> = {
  bold: (
    <>
      <path d="M6 4h6a4 4 0 0 1 0 8H6z" />
      <path d="M6 12h7a4 4 0 0 1 0 8H6z" />
    </>
  ),
  italic: (
    <>
      <path d="M15 4h-6M15 20H9M14 4l-4 16" />
    </>
  ),
  underline: (
    <>
      <path d="M6 4v7a6 6 0 0 0 12 0V4" />
      <path d="M4 20h16" />
    </>
  ),
  strike: (
    <>
      <path d="M4 12h16" />
      <path d="M8 7a4 4 0 0 1 8 0c0 2-2 3-4 3s-4 1-4 3a4 4 0 0 0 8 0" />
    </>
  ),
  code: <path d="m9 8-4 4 4 4M15 8l4 4-4 4" />,
  codeblock: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m9 10-2 2 2 2M15 10l2 2-2 2" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" />
      <path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" />
    </>
  ),
  bullet: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  ordered: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M3 5h1v4M3 9h2M3 14h2l-2 3h2" />
    </>
  ),
  task: (
    <>
      <rect x="3" y="4" width="7" height="7" rx="1.5" />
      <path d="m5 7.5 1.5 1.5L8.5 6" />
      <path d="M13 7h8M13 17h8" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  quote: (
    <>
      <path d="M6 5v14" />
      <path d="M10 8h9M10 12h9M10 16h6" />
    </>
  ),
  rule: <path d="M3 12h18" />,
  table: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18M3 15h18M9 10v10M15 10v10" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4 18 5-5 4 4 3-3 4 4" />
    </>
  ),
  undo: (
    <>
      <path d="M9 7H5v-4" />
      <path d="M5 7a8 8 0 1 1-1 8" />
    </>
  ),
  redo: (
    <>
      <path d="M15 7h4v-4" />
      <path d="M19 7a8 8 0 1 0 1 8" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M4 20h16" />
    </>
  ),
  install: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M12 8v6" />
      <path d="m9.5 11.5 2.5 2.5 2.5-2.5" />
      <path d="M8.5 17h7" />
    </>
  ),
  upload: (
    <>
      <path d="M12 21V9" />
      <path d="m7 13 5-5 5 5" />
      <path d="M4 4h16" />
    </>
  ),
  'folder-open': <path d="M3 18V5h6l2 2h9v4M3 18l3-7h15l-3 7Z" />,
  paste: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V3h6v1" />
      <path d="M8 10h8M8 14h8M8 18h5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  settings: (
    <>
      <path d="M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11" />
      <circle cx="11" cy="6" r="2" />
      <circle cx="16" cy="12" r="2" />
      <circle cx="8" cy="18" r="2" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  monitor: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M9 20h6M12 16v4" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h8" />
    </>
  ),
  wand: (
    <>
      <path d="m4 20 10-10" />
      <path d="M14 4v3M14 13v3M9.5 8.5h3M15.5 8.5h3" />
    </>
  ),
  diff: (
    <>
      <path d="M7 4v16M17 4v16" />
      <path d="M3 8h3M3 16h3M18 8h3M18 16h3" />
    </>
  ),
  outline: (
    <>
      <path d="M4 6h16M7 12h13M10 18h10" />
    </>
  ),
  history: <path d="M3 12a9 9 0 1 1 3 6.7M3 5v7h7m2-5v5l4 2" />,
  export: <path d="M13 4h7v7m0-7-9 9m9 0v7H4V4h7" />,
  split: <path d="M3 5h18v14H3zM12 5v14" />,
  eye: (
    <>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  convert: <path d="M4 8h16l-4-4M20 16H4l4 4" />,
  printer: <path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM7 11h1" />,
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 2v.1" />
    </>
  ),
  file: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v5h5" />
    </>
  ),
  documents: <path d="M8 7h9l3 3v11H8zM17 7v4h3M16 3H4v14" />,
  edit: <path d="m4 16-1 5 5-1L21 7l-4-4zM14 6l4 4" />,
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  duplicate: (
    <>
      <rect x="4" y="4" width="12" height="12" rx="2" />
      <path d="M8 20h10a2 2 0 0 0 2-2V8" />
    </>
  ),
  check: <path d="m4 12 5 5L20 6" />,
  'chevron-down': <path d="m6 9 6 6 6-6" />,
  heart: (
    <path d="M12 20.5C7 16.5 3 13.3 3 9.6 3 7 5 5 7.6 5c1.8 0 3.4 1 4.4 2.6C13 6 14.6 5 16.4 5 19 5 21 7 21 9.6c0 3.7-4 6.9-9 10.9z" />
  ),
  math: <path d="M18 5H6l6 7-6 7h12" />,
  diagram: (
    <>
      <rect x="3" y="4" width="7" height="6" rx="1.5" />
      <rect x="14" y="14" width="7" height="6" rx="1.5" />
      <path d="M10 7h3a2 2 0 0 1 2 2v5" />
      <path d="m12.5 11.5 2.5 2.5 2.5-2.5" />
    </>
  ),
};

interface IconProps {
  name: IconName;
  size?: number;
  class?: string;
}

export default function Icon({ name, size = 16, class: className }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class={className}
    >
      {PATHS[name]}
    </svg>
  );
}

export type { IconName };
