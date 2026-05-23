/// <reference types="vite/client" />

interface Window {

  electronAPI: {

    // FILE SYSTEM
    openFolder: () =>
      Promise<any>;

    readFile: (
      filePath: string
    ) => Promise<string>;

    saveFile: (
      filePath: string,
      content: string
    ) => Promise<boolean>;

    // TERMINAL
    createTerminal: () => {

      write: (
        data: string
      ) => void;

      onData: (
        callback: (
          data: string
        ) => void
      ) => void;
    };
  };
}