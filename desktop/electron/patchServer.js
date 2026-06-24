const fs = require("fs");
const path = require("path");

const serverFile = path.join(__dirname, "..", "server", "index.js");
let content = fs.readFileSync(serverFile, "utf8");

if (content.includes("/api/ioc-validate")) {
  console.log("Already patched.");
  process.exit(0);
}

const endpoint = [
  "",
  "// IOC VALIDATOR",
  'app.post("/api/ioc-validate", (req, res) => {',
  "  try {",
  "    const { ioc } = req.body;",
  '    if (!ioc || typeof ioc !== "string" || !ioc.trim()) {',
  '      return res.status(400).json({ error: "Missing ioc." });',
  "    }",
  "    const result = validateIOC(ioc.trim());",
  "    return res.json({ ioc: ioc.trim(), ...result });",
  "  } catch (error) {",
  '    console.error("[IOC Validate]", error.message);',
  '    return res.status(500).json({ error: "IOC validation failed." });',
  "  }",
  "});",
  "",
  "",
].join("\n");

const marker = "app.listen(3001";
content = content.replace(marker, endpoint + marker);
fs.writeFileSync(serverFile, content, "utf8");
console.log("Patched. New size:", fs.statSync(serverFile).size);
