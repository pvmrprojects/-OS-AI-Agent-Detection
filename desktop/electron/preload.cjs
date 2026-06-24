const {
  contextBridge,
  ipcRenderer,
} = require("electron");

contextBridge.exposeInMainWorld(
  "electronAPI",
  {

    // Folder
    openFolder: () =>
      ipcRenderer.invoke(
        "open-folder"
      ),

    // Read
    readFile: (filePath) =>
      ipcRenderer.invoke(
        "read-file",
        filePath
      ),

    // Save
    saveFile: (
      filePath,
      content
    ) =>
      ipcRenderer.invoke(
        "save-file",
        filePath,
        content
      ),

    // Terminal
    getTerminalProfiles: () =>
      ipcRenderer.invoke(
        "terminal-profiles"
      ),

    createTerminal: (profileId) => {

      return {

        start: () =>
          ipcRenderer.invoke(
            "terminal-start",
            profileId
          ),

        write: (data) =>
          ipcRenderer.send(
            "terminal-write",
            data
          ),

        resize: (cols, rows) =>
          ipcRenderer.send(
            "terminal-resize",
            { cols, rows }
          ),

        onData: (callback) => {
          const listener = (_, data) =>
            callback(data);

          ipcRenderer.on(
            "terminal-data",
            listener
          );

          return () =>
            ipcRenderer.removeListener(
              "terminal-data",
              listener
            );
        },
      };
    },
  }
);
