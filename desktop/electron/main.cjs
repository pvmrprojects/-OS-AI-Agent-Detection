const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
} = require("electron");

const {
  spawnSync,
} = require("child_process");

const path =
  require("path");

const fs =
  require("fs");

// NOTE: Lazy-load node-pty.
// node-pty may crash Electron startup on some Windows environments
// when it attempts console attachment during module initialization.
let pty = null;


let mainWindow;
let ptyProcess;
let activeTerminalProfile = "powershell";

function commandExists(command) {
  const probe = process.platform === "win32"
    ? spawnSync("where.exe", [command], { stdio: "ignore" })
    : spawnSync("which", [command], { stdio: "ignore" });

  return probe.status === 0;
}

function getTerminalProfiles() {
  if (process.platform === "win32") {
    const profiles = [
      {
        id: "powershell",
        label: "PowerShell",
        shell: "powershell.exe",
        args: [],
      },
      {
        id: "cmd",
        label: "Command Prompt",
        shell: "cmd.exe",
        args: [],
      },
    ];

    if (commandExists("pwsh.exe")) {
      profiles.unshift({
        id: "pwsh",
        label: "PowerShell 7",
        shell: "pwsh.exe",
        args: [],
      });
    }

    if (commandExists("wsl.exe")) {
      profiles.push({
        id: "wsl",
        label: "WSL Linux",
        shell: "wsl.exe",
        args: [],
      });
    }

    if (fs.existsSync("C:\\Program Files\\Git\\bin\\bash.exe")) {
      profiles.push({
        id: "git-bash",
        label: "Git Bash",
        shell: "C:\\Program Files\\Git\\bin\\bash.exe",
        args: ["--login", "-i"],
      });
    }

    if (commandExists("docker.exe")) {
      profiles.push({
        id: "docker-ubuntu",
        label: "Docker Ubuntu",
        shell: "docker.exe",
        args: ["run", "--rm", "-it", "ubuntu:latest", "bash"],
      });
    }

    return profiles;
  }

  const profiles = [
    {
      id: "system-shell",
      label: "System Shell",
      shell: process.env.SHELL || "bash",
      args: [],
    },
  ];

  if (commandExists("docker")) {
    profiles.push({
      id: "docker-ubuntu",
      label: "Docker Ubuntu",
      shell: "docker",
      args: ["run", "--rm", "-it", "ubuntu:latest", "bash"],
    });
  }

  return profiles;
}

function startTerminal(profileId = activeTerminalProfile) {
  const profiles = getTerminalProfiles();
  const profile = profiles.find((item) => item.id === profileId) || profiles[0];

  if (!pty) {
    // Lazy-load to avoid crashing Electron at module init time.
    pty = require("node-pty");
  }

  if (ptyProcess) {
    ptyProcess.kill();
    ptyProcess = null;
  }

  activeTerminalProfile = profile.id;

  ptyProcess = pty.spawn(
    profile.shell,
    profile.args,
    {
      name: "xterm-color",
      cols: 120,
      rows: 30,
      cwd: process.cwd(),
      env: {
        ...process.env,
        TERM: "xterm-256color",
      },
    }
  );

  sendToTerminal(`\r\n[AegisForge terminal: ${profile.label}]\r\n`);

  ptyProcess.onData((data) => {
    sendToTerminal(data);
  });

  ptyProcess.onExit(({ exitCode }) => {
    sendToTerminal(`\r\n[terminal exited with code ${exitCode}]\r\n`);
  });

  return {
    activeProfile: profile.id,
    profiles: profiles.map(({ shell, args, ...item }) => item),
  };
}

function sendToTerminal(data) {
  if (
    mainWindow &&
    !mainWindow.isDestroyed()
  ) {
    mainWindow.webContents.send(
      "terminal-data",
      data
    );
  }
}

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

    if (ptyProcess) {
      ptyProcess.kill();
      ptyProcess = null;
    }

    if (
      process.platform !== "darwin"
    ) {

      app.quit();
    }
  }
);

// TERMINAL INPUT
ipcMain.handle(
  "terminal-profiles",
  async () => ({
    activeProfile: activeTerminalProfile,
    profiles: getTerminalProfiles().map(({ shell, args, ...item }) => item),
  })
);

ipcMain.handle(
  "terminal-start",
  async (event, profileId) =>
    startTerminal(profileId)
);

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
