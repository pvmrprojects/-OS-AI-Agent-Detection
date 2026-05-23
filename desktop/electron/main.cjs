const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
} = require("electron");

const path =
  require("path");

const fs =
  require("fs");

const pty =
  require("node-pty");

let mainWindow;
let ptyProcess;

function createWindow() {

  mainWindow =
    new BrowserWindow({

      width: 1600,
      height: 1000,

      webPreferences: {

        preload: path.join(
          __dirname,
          "preload.cjs"
        ),

        contextIsolation: true,
        nodeIntegration: false,
      },
    });

  // TERMINAL
 const shell = process.platform === "win32"
  ? "powershell.exe"
  : process.env.SHELL || "bash";

ptyProcess = pty.spawn(
  shell,
  [],
  {
    name: "xterm-color",

    cols: 120,
    rows: 30,

    cwd: process.cwd(),

    env: process.env,
  }
);

  ptyProcess.onData((data) => {

    mainWindow.webContents.send(
      "terminal-data",
      data
    );
  });

  mainWindow.loadURL(
    "http://localhost:5173"
  );
}

app.whenReady().then(() => {

  createWindow();

  app.on(
    "activate",
    function () {

      if (
        BrowserWindow
          .getAllWindows()
          .length === 0
      ) {

        createWindow();
      }
    }
  );
});

app.on(
  "window-all-closed",
  function () {

    if (
      process.platform !== "darwin"
    ) {

      app.quit();
    }
  }
);

// TERMINAL INPUT
ipcMain.on(
  "terminal-write",
  (event, data) => {

    if (ptyProcess) {

      ptyProcess.write(data);
    }
  }
);

// TERMINAL RESIZE
ipcMain.on(
  "terminal-resize",
  (event, { cols, rows }) => {

    if (ptyProcess) {

      ptyProcess.resize(cols, rows);
    }
  }
);

// OPEN FOLDER
ipcMain.handle(
  "open-folder",
  async () => {

    const result =
      await dialog.showOpenDialog({
        properties: [
          "openDirectory",
        ],
      });

    if (
      result.canceled
    ) {

      return [];
    }

    const folderPath =
      result.filePaths[0];

    const files =
      fs.readdirSync(folderPath);

    return files.map((file) => ({

      name: file,

      path: path.join(
        folderPath,
        file
      ),
    }));
  }
);

// READ FILE
ipcMain.handle(
  "read-file",
  async (event, filePath) => {

    return fs.readFileSync(
      filePath,
      "utf-8"
    );
  }
);

// SAVE FILE
ipcMain.handle(
  "save-file",
  async (
    event,
    filePath,
    content
  ) => {

    fs.writeFileSync(
      filePath,
      content
    );

    return true;
  }
);