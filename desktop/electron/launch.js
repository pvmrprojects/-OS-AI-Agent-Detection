const { spawn } = require("child_process");
const path = require("path");

const electronPath = require("electron");

const env = Object.assign({}, process.env);
delete env.ELECTRON_RUN_AS_NODE;
env.ELECTRON_NO_ATTACH_CONSOLE = "0";

const projectRoot = path.join(__dirname, "..");

const child = spawn(electronPath, [projectRoot], {
  stdio: "inherit",
  env: env,
});

child.on("close", (code) => process.exit(code || 0));
