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
    getTerminalProfiles: () =>
      Promise<{
        activeProfile: string;
        profiles: {
          id: string;
          label: string;
        }[];
      }>;

    createTerminal: (
      profileId?: string
    ) => {

      start: () =>
        Promise<{
          activeProfile: string;
          profiles: {
            id: string;
            label: string;
          }[];
        }>;

      write: (
        data: string
      ) => void;

      resize: (
        cols: number,
        rows: number
      ) => void;

      onData: (
        callback: (
          data: string
        ) => void
      ) => () => void;
    };
  };
}
