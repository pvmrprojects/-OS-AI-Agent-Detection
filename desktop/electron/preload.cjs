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
    createTerminal: () => {

      return {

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

        onData: (callback) =>
          ipcRenderer.on(
            "terminal-data",
            (_, data) =>
              callback(data)
          ),
      };
    },
  }
);