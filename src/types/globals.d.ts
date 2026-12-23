declare module '*?raw' {
  const content: string;
  export default content;
}

interface LaunchParams {
  files?: FileSystemFileHandle[];
}

interface LaunchQueue {
  setConsumer: (consumer: (params: LaunchParams) => void) => void;
}

interface Window {
  launchQueue?: LaunchQueue;
  /** Set by the inline bootstrap in index.html from `?url=` or `/https://...`. */
  __linkedDocumentUrl?: string;
}
