import { exec }
from "child_process";
import { mapAtlas, mapMitre }
from "./mitreMapper.js";
import { validateIOC }
from "./iocValidator.js";
import express from "express";
import cors from "cors";
import axios from "axios";
import crypto from "crypto";
import net from "net";
import tls from "tls";
import os from "os";

import whois from "whois-json";
import dns from "dns";
import { promises as dnsPromises } from "dns";

const app = express();
const auditLog = [];

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("AegisForge AI Server Running");
});

const execAsync = (command) =>
  new Promise((resolve, reject) => {
    exec(command, { timeout: 10000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        reject(error);
        return;
      }

      resolve({ stdout, stderr });
    });
  });

const askOllama = async (prompt) => {
  const response = await axios.post(
    "http://127.0.0.1:11434/api/generate",
    {
      model: "deepseek-coder",
      prompt,
      stream: false,
    },
    { timeout: 30000 }
  );

  return response.data.response;
};

const localSecurityFindings = (code = "") => {
  const rules = [
    {
      id: "secret-key",
      severity: "high",
      title: "Possible hardcoded secret",
      pattern: /(api[_-]?key|secret|token|password)\s*[:=]\s*['"][^'"]{8,}/i,
      fix: "Move secrets into a vault or environment variable and rotate exposed values.",
    },
    {
      id: "command-exec",
      severity: "high",
      title: "Command execution surface",
      pattern: /\b(exec|spawn|system|popen|subprocess|child_process)\b/i,
      fix: "Avoid shell execution where possible. Use argument arrays, validation, and strict allowlists.",
    },
    {
      id: "sql-injection",
      severity: "critical",
      title: "Possible SQL injection",
      pattern: /(select|insert|update|delete).*(\+|\$\{)|query\s*\(.*(\+|\$\{)/is,
      fix: "Use parameterized queries or prepared statements.",
    },
    {
      id: "unsafe-eval",
      severity: "critical",
      title: "Unsafe dynamic evaluation",
      pattern: /\b(eval|Function)\s*\(/,
      fix: "Replace dynamic evaluation with explicit parsing or a constrained interpreter.",
    },
    {
      id: "weak-hash",
      severity: "medium",
      title: "Weak hash algorithm",
      pattern: /\b(md5|sha1)\b/i,
      fix: "Use SHA-256 or stronger for integrity, and a password hashing scheme like Argon2/bcrypt for passwords.",
    },
    {
      id: "insecure-http",
      severity: "medium",
      title: "Plain HTTP URL",
      pattern: /http:\/\/(?!localhost|127\.0\.0\.1)/i,
      fix: "Prefer HTTPS for external network traffic.",
    },
  ];

  return rules
    .filter((rule) => rule.pattern.test(code))
    .map(({ pattern, ...finding }) => finding);
};

const buildFrameworkSummary = ({ attackMatches, atlasMatches, localFindings }) => ({
  engine: "framework",
  aiRequired: false,
  frameworks: [
    {
      name: "MITRE ATT&CK",
      purpose: "Enterprise adversary behavior mapping",
      matches: attackMatches.length,
    },
    {
      name: "MITRE ATLAS",
      purpose: "AI-system adversary behavior mapping",
      matches: atlasMatches.length,
    },
    {
      name: "Local Secure Code Rules",
      purpose: "Static pattern checks for common implementation risks",
      matches: localFindings.length,
    },
  ],
  recommendedNextSteps: [
    "Review high and critical local findings first.",
    "Use ATT&CK mappings for detection and mitigation planning.",
    "Use ATLAS mappings when the code touches LLMs, ML models, RAG, prompts, datasets, or AI agents.",
    "Use AI narrative only as an explanation layer, not as the source of truth.",
  ],
});

const recordAudit = (entry) => {
  const item = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    host: os.hostname(),
    ...entry,
  };

  auditLog.unshift(item);
  auditLog.splice(100);
  return item;
};

const TASKS = {
  win32: [
    {
      id: "whoami",
      label: "Current Identity",
      description: "Show the current Windows user and groups.",
      command: "whoami /all",
    },
    {
      id: "ipconfig",
      label: "IP Configuration",
      description: "Show adapter IP configuration.",
      command: "ipconfig /all",
    },
    {
      id: "route-print",
      label: "Route Table",
      description: "Show local routing table.",
      command: "route print",
    },
    {
      id: "dns-cache",
      label: "DNS Cache",
      description: "Show local DNS resolver cache.",
      command: "ipconfig /displaydns",
    },
    {
      id: "listening-ports",
      label: "Listening Ports",
      description: "Show listening TCP ports with owning process IDs.",
      command: "netstat -ano -p tcp",
    },
  ],
  default: [
    {
      id: "whoami",
      label: "Current Identity",
      description: "Show the current user and groups.",
      command: "id",
    },
    {
      id: "ip-addresses",
      label: "IP Addresses",
      description: "Show network interface addresses.",
      command: "ip addr",
    },
    {
      id: "route-table",
      label: "Route Table",
      description: "Show local routing table.",
      command: "ip route",
    },
    {
      id: "listening-ports",
      label: "Listening Ports",
      description: "Show listening TCP and UDP sockets.",
      command: "ss -tulpen",
    },
    {
      id: "disk-usage",
      label: "Disk Usage",
      description: "Show filesystem disk usage.",
      command: "df -h",
    },
  ],
};

const getLocalTasks = () => TASKS[process.platform] || TASKS.default;

app.get("/api/audit-log", (req, res) => {
  res.json({ entries: auditLog });
});

app.get("/api/local-system/tasks", (req, res) => {
  res.json({
    platform: process.platform,
    tasks: getLocalTasks().map(({ command, ...task }) => task),
  });
});

app.post("/api/local-system/tasks/run", async (req, res) => {
  const { taskId } = req.body;
  const task = getLocalTasks().find((item) => item.id === taskId);

  if (!task) {
    recordAudit({
      action: "task.denied",
      target: taskId || "unknown",
      status: "denied",
      message: "Task is not in the local allowlist.",
    });
    res.status(400).json({ error: "Task is not allowed." });
    return;
  }

  const audit = recordAudit({
    action: "task.run",
    target: task.id,
    status: "started",
    message: task.label,
  });

  try {
    const { stdout, stderr } = await execAsync(task.command);
    audit.status = "completed";
    audit.completedAt = new Date().toISOString();
    res.json({
      task: {
        id: task.id,
        label: task.label,
      },
      stdout,
      stderr,
      auditId: audit.id,
    });
  } catch (error) {
    audit.status = "failed";
    audit.completedAt = new Date().toISOString();
    audit.message = error.message;
    res.status(500).json({ error: "Task failed.", detail: error.message, auditId: audit.id });
  }
});

app.get("/api/local-system/overview", (req, res) => {
  try {
    const cpus = os.cpus();
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();

    res.json({
      hostname: os.hostname(),
      platform: os.platform(),
      release: os.release(),
      arch: os.arch(),
      uptimeSeconds: os.uptime(),
      cpuModel: cpus[0]?.model || "Unknown",
      cpuCount: cpus.length,
      totalMemory,
      freeMemory,
      usedMemory: totalMemory - freeMemory,
      user: os.userInfo().username,
      home: os.homedir(),
      temp: os.tmpdir(),
    });
  } catch (error) {
    console.error("[Local Overview]", error.message);
    res.status(500).json({ error: "Unable to read local system overview." });
  }
});

app.get("/api/local-system/network", (req, res) => {
  try {
    const interfaces = Object.entries(os.networkInterfaces()).flatMap(([name, addresses]) =>
      (addresses || []).map((address) => ({
        name,
        family: address.family,
        address: address.address,
        netmask: address.netmask,
        mac: address.mac,
        internal: address.internal,
        cidr: address.cidr,
      }))
    );

    res.json({ interfaces });
  } catch (error) {
    console.error("[Local Network]", error.message);
    res.status(500).json({ error: "Unable to read local network interfaces." });
  }
});

app.get("/api/local-system/processes", async (req, res) => {
  try {
    if (process.platform === "win32") {
      const { stdout } = await execAsync(
        "powershell -NoProfile -Command \"Get-Process | Select-Object -First 80 Id,ProcessName,CPU,WorkingSet,Path | ConvertTo-Json -Depth 2\""
      );
      const parsed = JSON.parse(stdout || "[]");
      res.json({ processes: Array.isArray(parsed) ? parsed : [parsed] });
      return;
    }

    const { stdout } = await execAsync("ps -eo pid,comm,%cpu,%mem --sort=-%cpu | head -n 81");
    const [, ...lines] = stdout.trim().split("\n");
    const processes = lines.map((line) => {
      const parts = line.trim().split(/\s+/, 4);
      return {
        Id: parts[0],
        ProcessName: parts[1],
        CPU: parts[2],
        WorkingSet: parts[3],
        Path: "",
      };
    });

    res.json({ processes });
  } catch (error) {
    console.error("[Local Processes]", error.message);
    res.status(500).json({ error: "Unable to read local processes." });
  }
});

app.get("/api/local-system/software", async (req, res) => {
  try {
    if (process.platform === "win32") {
      const { stdout } = await execAsync(
        "powershell -NoProfile -Command \"$paths = 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'; Get-ItemProperty $paths -ErrorAction SilentlyContinue | Where-Object DisplayName | Select-Object -First 120 DisplayName,DisplayVersion,Publisher,InstallDate | ConvertTo-Json -Depth 2\""
      );
      const parsed = JSON.parse(stdout || "[]");
      res.json({ software: Array.isArray(parsed) ? parsed : [parsed] });
      return;
    }

    const command = "command -v dpkg >/dev/null 2>&1 && dpkg-query -W -f='${binary:Package}\\t${Version}\\t${Architecture}\\n' | head -n 120 || rpm -qa --qf '%{NAME}\\t%{VERSION}-%{RELEASE}\\t%{ARCH}\\n' | head -n 120";
    const { stdout } = await execAsync(command);
    const software = stdout.trim().split("\n").filter(Boolean).map((line) => {
      const [DisplayName, DisplayVersion, Publisher] = line.split("\t");
      return { DisplayName, DisplayVersion, Publisher, InstallDate: "" };
    });

    res.json({ software });
  } catch (error) {
    console.error("[Local Software]", error.message);
    res.status(500).json({ error: "Unable to read local software inventory." });
  }
});

app.get("/api/local-system/services", async (req, res) => {
  try {
    if (process.platform === "win32") {
      const { stdout } = await execAsync(
        "powershell -NoProfile -Command \"Get-Service | Select-Object -First 120 Name,DisplayName,Status,StartType | ConvertTo-Json -Depth 2\""
      );
      const parsed = JSON.parse(stdout || "[]");
      res.json({ services: Array.isArray(parsed) ? parsed : [parsed] });
      return;
    }

    const { stdout } = await execAsync("systemctl list-units --type=service --all --no-pager --plain | head -n 121");
    const [, ...lines] = stdout.trim().split("\n");
    const services = lines.map((line) => {
      const parts = line.trim().split(/\s+/);
      return {
        Name: parts[0] || "",
        DisplayName: parts.slice(4).join(" ") || parts[0] || "",
        Status: parts[2] || "",
        StartType: parts[3] || "",
      };
    }).filter((service) => service.Name && service.Name.endsWith(".service"));

    res.json({ services });
  } catch (error) {
    console.error("[Local Services]", error.message);
    res.status(500).json({ error: "Unable to read local services." });
  }
});

app.post("/api/chat", async (req, res) => {

  try {

    const { message } = req.body;

    const response = await axios.post(
      "http://127.0.0.1:11434/api/generate",
      {
        model: "deepseek-coder",
        prompt: message,
        stream: false,
      }
    );

    res.json({
      reply: response.data.response,
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      reply: "AI engine error.",
    });
  }
});

app.post("/api/security-analysis", async (req, res) => {

  try {

    const { code = "" } = req.body;
    const attackMatches = mapMitre(code);
    const atlasMatches = mapAtlas(code);
    const localFindings = localSecurityFindings(code);
    const frameworkSummary = buildFrameworkSummary({
      attackMatches,
      atlasMatches,
      localFindings,
    });

    const prompt = `
You are an expert cybersecurity auditor.

Analyze this code for:
- OWASP vulnerabilities
- insecure patterns
- secrets
- injection risks
- authentication issues

Provide:
1. Vulnerabilities
2. Severity
3. Fixes

Code:
${code}
`;

    try {
      const aiAnalysis = await askOllama(prompt);

      res.json({
        status: "ok",
        analysisMode: "framework-first",
        frameworkSummary,
        aiEngine: "online",
        localFindings,
        attackMatches,
        atlasMatches,
        mappedTechniques: attackMatches,
        aiAnalysis,
      });
    } catch (aiError) {
      res.json({
        status: "ok",
        analysisMode: "framework-first",
        frameworkSummary,
        aiEngine: "offline",
        warning: "Framework-based analysis completed. Ollama is not reachable at 127.0.0.1:11434, so optional AI narrative analysis was skipped.",
        localFindings,
        attackMatches,
        atlasMatches,
        mappedTechniques: attackMatches,
        aiAnalysis: null,
      });
    }
  } catch (error) {

    console.error(error);

    res.status(500).json({
      analysis: "Security analysis failed.",
    });
  }
});

app.post("/api/mitre-analysis", async (req, res) => {

  try {

    const { code = "" } = req.body;
    const attackMatches = mapMitre(code);
    const atlasMatches = mapAtlas(code);
    const frameworkSummary = buildFrameworkSummary({
      attackMatches,
      atlasMatches,
      localFindings: [],
    });

    const prompt = `
You are a cybersecurity MITRE ATT&CK expert.

Analyze this code or script.

Identify:
1. MITRE ATT&CK tactics
2. MITRE ATT&CK techniques
3. Persistence methods
4. Credential access
5. Privilege escalation
6. Defense evasion

Code:
${code}
`;

    try {
      const result = await askOllama(prompt);

      res.json({
        status: "ok",
        analysisMode: "framework-first",
        frameworkSummary,
        aiEngine: "online",
        attackMatches,
        atlasMatches,
        mappedTechniques: attackMatches,
        result,
      });
    } catch (aiError) {
      res.json({
        status: "ok",
        analysisMode: "framework-first",
        frameworkSummary,
        aiEngine: "offline",
        warning: "MITRE ATT&CK and MITRE ATLAS mapping completed. Ollama is not reachable at 127.0.0.1:11434, so optional AI narrative mapping was skipped.",
        attackMatches,
        atlasMatches,
        mappedTechniques: attackMatches,
        result: attackMatches.length || atlasMatches.length
          ? "Framework mapper found matches. Review attackMatches and atlasMatches for tactics, techniques, IDs, and mitigations."
          : "No local ATT&CK or ATLAS keyword matches found.",
      });
    }

  } catch (error) {

    console.error(error);

    res.status(500).json({
      result: "MITRE analysis failed.",
    });
  }
});

app.post("/api/osint", async (req, res) => {

  try {

    const { target } = req.body;

    let whoisData = {};
    let dnsRecords = [];

    // WHOIS
    try {

      whoisData = await whois(target);

    } catch (err) {

      whoisData = {
        error: "WHOIS lookup failed",
      };
    }

    // DNS
    try {

      dns.lookup(
        target,
        (err, address) => {

          if (err) {

            return res.json({
              target,
              whois: whoisData,
              dns: [
                "DNS lookup failed",
              ],
            });
          }

          return res.json({
            target,
            whois: whoisData,
            dns: [address],
          });
        }
      );

    } catch (err) {

      return res.json({
        target,
        whois: whoisData,
        dns: [
          "DNS lookup failed",
        ],
      });
    }

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "OSINT lookup failed.",
    });
  }
});
app.post("/api/threat-intel", async (req, res) => {

  try {

    const { ioc } = req.body;
    const validation =
  validateIOC(ioc);

    const prompt = `
You are a SOC analyst assistant.

Analyze this IOC for defensive cybersecurity monitoring.

IOC:
${ioc}

Validation:
${JSON.stringify(validation)}

Provide:
1. IOC category
2. Reputation assessment
3. Common legitimate usage
4. Possible security monitoring considerations
5. MITRE ATT&CK context if applicable
6. Recommended SOC monitoring guidance

IMPORTANT:
- This is for defensive cybersecurity analysis only.
- Do not refuse analysis.
- Do not assume malicious intent without evidence.
- Keep the response concise and structured.
`;

    const response = await axios.post(
      "http://127.0.0.1:11434/api/generate",
      {
        model: "deepseek-coder",
        prompt,
        stream: false,
      }
    );

    res.json({
  validation,
  analysis: response.data.response,
});

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "Threat intelligence failed.",
    });
  }
});
app.post("/api/run-sandbox", async (req, res) => {

  try {

    const { code } = req.body;

    const escapedCode =
      code.replace(/"/g, '\\"');

    const command = `
docker run --rm python:3.11
python -c "${escapedCode}"
`;

    exec(
      command,

      (
        error,
        stdout,
        stderr
      ) => {

        if (error) {

          return res.json({
            success: false,
            output: stderr,
          });
        }

        return res.json({
          success: true,
          output: stdout,
        });
      }
    );

  } catch (error) {

    console.error(error);

    res.status(500).json({
      success: false,
      output:
        "Sandbox execution failed.",
    });
  }
});
app.get("/api/cve-search", async (req, res) => {

  try {

    const { query } = req.query;

    if (!query || !query.trim()) {
      return res.status(400).json({ error: "Missing query parameter" });
    }

    const q = query.trim();
    const isCVEId = /^CVE-\d{4}-\d+$/i.test(q);

    const nvdUrl = isCVEId
      ? `https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${encodeURIComponent(q.toUpperCase())}`
      : `https://services.nvd.nist.gov/rest/json/cves/2.0?keywordSearch=${encodeURIComponent(q)}&resultsPerPage=15`;

    const response = await axios.get(nvdUrl, {
      headers: { "User-Agent": "AegisForge-Security-Tool/1.0" },
      timeout: 12000,
    });

    const vulns = response.data.vulnerabilities || [];

    const results = vulns.map((v) => {

      const cve = v.cve;

      const description =
        cve.descriptions?.find((d) => d.lang === "en")?.value ||
        "No description available.";

      const cvssV31 = cve.metrics?.cvssMetricV31?.[0];
      const cvssV30 = cve.metrics?.cvssMetricV30?.[0];
      const cvssV2  = cve.metrics?.cvssMetricV2?.[0];
      const cvss    = cvssV31 || cvssV30;

      const score    = cvss?.cvssData?.baseScore    ?? cvssV2?.cvssData?.baseScore    ?? null;
      const severity = cvss?.cvssData?.baseSeverity ?? cvssV2?.baseSeverity           ?? "UNKNOWN";
      const vector   = cvss?.cvssData?.vectorString  ?? cvssV2?.cvssData?.vectorString ?? null;

      return {
        id:          cve.id,
        description,
        score,
        severity:    severity.toUpperCase(),
        vector,
        published:   cve.published,
        modified:    cve.lastModified,
        nvdUrl:      `https://nvd.nist.gov/vuln/detail/${cve.id}`,
      };
    });

    return res.json({
      query:   q,
      total:   response.data.totalResults ?? results.length,
      results,
    });

  } catch (error) {

    console.error("[CVE Search]", error.message);

    if (error.response?.status === 403) {
      return res.status(503).json({ error: "NVD API rate limit reached. Please wait 30 seconds and try again." });
    }

    return res.status(500).json({ error: "CVE search failed. Check your internet connection." });
  }
});

app.post("/api/encode-decode", (req, res) => {

  try {

    const { input, operation } = req.body;

    if (!input || !operation) {
      return res.status(400).json({ error: "Missing input or operation" });
    }

    let result = "";

    switch (operation) {

      case "base64-encode":
        result = Buffer.from(input, "utf-8").toString("base64");
        break;

      case "base64-decode":
        result = Buffer.from(input, "base64").toString("utf-8");
        break;

      case "hex-encode":
        result = Buffer.from(input, "utf-8").toString("hex");
        break;

      case "hex-decode":
        result = Buffer.from(input, "hex").toString("utf-8");
        break;

      case "url-encode":
        result = encodeURIComponent(input);
        break;

      case "url-decode":
        result = decodeURIComponent(input);
        break;

      case "reverse":
        result = input.split("").reverse().join("");
        break;

      case "rot13":
        result = input.replace(/[a-zA-Z]/g, (c) => {
          const base = c <= "Z" ? 65 : 97;
          return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
        });
        break;

      default:
        return res.status(400).json({ error: `Unknown operation: ${operation}` });
    }

    return res.json({ operation, input, result });

  } catch (error) {

    console.error(error);
    return res.status(500).json({ error: "Encode/decode failed." });
  }
});

app.post("/api/hash-info", (req, res) => {

  try {

    const { hash } = req.body;

    if (!hash) {
      return res.status(400).json({ error: "Missing hash" });
    }

    const trimmed = hash.trim();
    let hashType = "Unknown";
    let bits = 0;

    if (/^[a-fA-F0-9]{32}$/.test(trimmed)) {
      hashType = "MD5";
      bits = 128;
    } else if (/^[a-fA-F0-9]{40}$/.test(trimmed)) {
      hashType = "SHA-1";
      bits = 160;
    } else if (/^[a-fA-F0-9]{64}$/.test(trimmed)) {
      hashType = "SHA-256";
      bits = 256;
    } else if (/^[a-fA-F0-9]{96}$/.test(trimmed)) {
      hashType = "SHA-384";
      bits = 384;
    } else if (/^[a-fA-F0-9]{128}$/.test(trimmed)) {
      hashType = "SHA-512";
      bits = 512;
    } else if (/^[a-fA-F0-9]{8}$/.test(trimmed)) {
      hashType = "CRC32";
      bits = 32;
    }

    return res.json({
      hash: trimmed,
      hashType,
      bits,
      length: trimmed.length,
      virusTotalUrl: `https://www.virustotal.com/gui/file/${trimmed}`,
      recommendation: hashType === "Unknown"
        ? "Not a recognized hash format"
        : `${hashType} (${bits}-bit) — search on VirusTotal, MalwareBazaar, or OTX`,
    });

  } catch (error) {

    console.error(error);
    return res.status(500).json({ error: "Hash info failed." });
  }
});

// ── SSL / TLS CERTIFICATE CHECK ──────────────────────────────────
app.get("/api/ssl-check", (req, res) => {
  const { host, port = "443" } = req.query;
  if (!host) return res.status(400).json({ error: "Missing host" });

  const targetPort = parseInt(port, 10) || 443;
  const targetHost = String(host).trim().replace(/^https?:\/\//, "").split("/")[0];

  const WEAK_CIPHERS = ["RC4","DES","3DES","NULL","EXPORT","anon","MD5","CBC"];
  const WEAK_PROTOCOLS = ["TLSv1", "TLSv1.1", "SSLv2", "SSLv3"];

  const sock = tls.connect(
    { host: targetHost, port: targetPort, servername: targetHost, rejectUnauthorized: false, timeout: 8000 },
    () => {
      try {
        const cert = sock.getPeerCertificate(true);
        const protocol = sock.getProtocol() || "unknown";
        const cipher = sock.getCipher();
        sock.end();

        if (!cert || !cert.subject) {
          return res.status(400).json({ error: "No certificate returned" });
        }

        const now = Date.now();
        const validFrom = new Date(cert.valid_from);
        const validTo   = new Date(cert.valid_to);
        const daysLeft  = Math.round((validTo.getTime() - now) / 86400000);
        const isExpired = daysLeft < 0;
        const expiringSoon = daysLeft >= 0 && daysLeft <= 30;
        const isSelfSigned = cert.issuer?.CN === cert.subject?.CN;

        const sans = (cert.subjectaltname || "")
          .split(",")
          .map(s => s.trim().replace(/^DNS:/, ""))
          .filter(Boolean);

        const warnings = [];
        if (isExpired) warnings.push({ level: "critical", msg: `Certificate expired ${Math.abs(daysLeft)} days ago` });
        if (expiringSoon) warnings.push({ level: "high", msg: `Certificate expires in ${daysLeft} days` });
        if (isSelfSigned) warnings.push({ level: "high", msg: "Self-signed certificate — not trusted by browsers" });
        if (WEAK_PROTOCOLS.includes(protocol)) warnings.push({ level: "critical", msg: `Weak protocol: ${protocol} (deprecated)` });
        if (cipher && WEAK_CIPHERS.some(w => cipher.name?.toUpperCase().includes(w))) {
          warnings.push({ level: "high", msg: `Weak cipher: ${cipher.name}` });
        }
        if (cert.bits && cert.bits < 2048) warnings.push({ level: "high", msg: `Weak key: ${cert.bits}-bit RSA (minimum 2048)` });
        if (!sans.length) warnings.push({ level: "medium", msg: "No Subject Alternative Names (SANs) found" });

        return res.json({
          host: targetHost, port: targetPort,
          protocol, cipher,
          valid: !isExpired,
          daysLeft,
          isExpired, expiringSoon, isSelfSigned,
          subject: cert.subject,
          issuer:  cert.issuer,
          validFrom: validFrom.toISOString(),
          validTo:   validTo.toISOString(),
          fingerprint:    cert.fingerprint   || null,
          fingerprint256: cert.fingerprint256|| null,
          serialNumber:   cert.serialNumber  || null,
          bits: cert.bits || null,
          sans,
          warnings,
        });
      } catch (err) {
        return res.status(500).json({ error: "Failed to parse certificate: " + err.message });
      }
    }
  );

  sock.on("error",   err => { try { sock.end(); } catch {} res.status(500).json({ error: err.message }); });
  sock.on("timeout", ()  => { try { sock.end(); } catch {} res.status(408).json({ error: "Connection timed out" }); });
  sock.setTimeout(8000);
});

// ── PORT SCANNER ─────────────────────────────────────────────────
const WELL_KNOWN = {
  21:"FTP",22:"SSH",23:"Telnet",25:"SMTP",53:"DNS",80:"HTTP",
  110:"POP3",111:"RPC",135:"MSRPC",139:"NetBIOS",143:"IMAP",
  443:"HTTPS",445:"SMB",993:"IMAPS",995:"POP3S",1433:"MSSQL",
  1521:"Oracle",2181:"Zookeeper",3000:"Dev Server",3306:"MySQL",
  3389:"RDP",4444:"Metasploit",5432:"PostgreSQL",5900:"VNC",
  6379:"Redis",7001:"WebLogic",8080:"HTTP-Alt",8443:"HTTPS-Alt",
  8888:"HTTP-Alt",9200:"Elasticsearch",27017:"MongoDB",
};

const probePort = (host, port, timeout = 1200) =>
  new Promise((resolve) => {
    const sock = new net.Socket();
    sock.setTimeout(timeout);
    const done = (open) => { try { sock.destroy(); } catch {} resolve({ port, open, service: WELL_KNOWN[port] || null }); };
    sock.on("connect", () => done(true));
    sock.on("timeout", () => done(false));
    sock.on("error",   () => done(false));
    sock.connect(port, host);
  });

app.post("/api/port-scan", async (req, res) => {
  try {
    const { host, portRange = "1-1024", topPorts } = req.body;
    if (!host) return res.status(400).json({ error: "Missing host" });

    let portList = [];

    if (topPorts) {
      portList = Object.keys(WELL_KNOWN).map(Number);
    } else {
      const [start, end] = portRange.split("-").map(Number);
      const s = Math.max(1, start || 1);
      const e = Math.min(65535, end || s);
      if (e - s > 2000) return res.status(400).json({ error: "Range too large (max 2000 ports). Use Top Ports mode instead." });
      for (let p = s; p <= e; p++) portList.push(p);
    }

    const BATCH = 50;
    const open = [];
    for (let i = 0; i < portList.length; i += BATCH) {
      const batch = portList.slice(i, i + BATCH);
      const results = await Promise.all(batch.map(p => probePort(host.trim(), p)));
      results.forEach(r => { if (r.open) open.push(r); });
    }

    return res.json({ host: host.trim(), scanned: portList.length, open });
  } catch (error) {
    console.error("[Port Scan]", error.message);
    return res.status(500).json({ error: "Port scan failed." });
  }
});

// ── HTTP REQUEST BUILDER ─────────────────────────────────────────
app.post("/api/http-request", async (req, res) => {
  try {
    const { url, method = "GET", headers = {}, body, followRedirects = true, timeout = 10000 } = req.body;
    if (!url) return res.status(400).json({ error: "Missing url" });

    const startTime = Date.now();
    const response = await axios({
      url,
      method: method.toUpperCase(),
      headers: { "User-Agent": "AegisForge/1.0", ...headers },
      data: body || undefined,
      timeout,
      maxRedirects: followRedirects ? 10 : 0,
      validateStatus: () => true,
      responseType: "text",
    });

    const elapsed = Date.now() - startTime;
    const resHeaders = {};
    for (const [k, v] of Object.entries(response.headers)) {
      resHeaders[k] = Array.isArray(v) ? v.join(", ") : v;
    }

    const bodyText = typeof response.data === "string"
      ? response.data
      : JSON.stringify(response.data, null, 2);

    return res.json({
      status:  response.status,
      statusText: response.statusText,
      elapsed,
      headers: resHeaders,
      body:    bodyText.slice(0, 50000),
      bodyLength: bodyText.length,
      truncated: bodyText.length > 50000,
    });
  } catch (error) {
    const msg = error.code === "ECONNABORTED"  ? "Request timed out"
              : error.code === "ECONNREFUSED"  ? "Connection refused"
              : error.code === "ENOTFOUND"     ? "Host not found"
              : error.message;
    return res.status(500).json({ error: msg });
  }
});

// ── DNS LOOKUP ────────────────────────────────────────────────────
app.get("/api/dns-lookup", async (req, res) => {
  try {
    const { host, type = "ALL" } = req.query;
    if (!host) return res.status(400).json({ error: "Missing host" });
    const domain = String(host).trim().replace(/^https?:\/\//, "").split("/")[0];

    const safe = async (fn) => { try { return await fn(); } catch { return null; } };

    const TYPE_MAP = {
      A:     () => dnsPromises.resolve4(domain),
      AAAA:  () => dnsPromises.resolve6(domain),
      MX:    () => dnsPromises.resolveMx(domain),
      NS:    () => dnsPromises.resolveNs(domain),
      TXT:   () => dnsPromises.resolveTxt(domain).then(r => r.map(a => a.join(""))),
      CNAME: () => dnsPromises.resolveCname(domain),
      SOA:   () => dnsPromises.resolveSoa(domain),
      PTR:   () => dnsPromises.resolvePtr(domain),
      CAA:   () => dnsPromises.resolveCaa(domain),
      SRV:   () => dnsPromises.resolveSrv(domain),
    };

    const records = {};
    const types = type === "ALL" ? Object.keys(TYPE_MAP) : [String(type).toUpperCase()];
    await Promise.all(types.map(async t => {
      if (TYPE_MAP[t]) {
        const r = await safe(TYPE_MAP[t]);
        if (r !== null) records[t] = Array.isArray(r) ? r : [r];
      }
    }));

    // ── Email security checks ─────────────────────────────────────
    const txtAll = await safe(() => dnsPromises.resolveTxt(domain).then(r => r.map(a => a.join("")))) || [];
    const spf = txtAll.find(t => t.startsWith("v=spf1"));
    const dmarcTxt = await safe(() => dnsPromises.resolveTxt(`_dmarc.${domain}`).then(r => r[0]?.join("")));
    const dkimSelectors = ["default","google","mail","k1","selector1","selector2","dkim","smtp"];
    const dkimResults = await Promise.allSettled(
      dkimSelectors.map(s => dnsPromises.resolveTxt(`${s}._domainkey.${domain}`).then(r => ({ selector: s, value: r[0]?.join("") })))
    );
    const dkim = dkimResults.filter(r => r.status === "fulfilled").map(r => r.value);

    // ── SPF analysis ──────────────────────────────────────────────
    const spfAnalysis = spf ? {
      record: spf,
      policy: spf.includes("~all") ? "softfail" : spf.includes("-all") ? "hardfail" : spf.includes("+all") ? "pass_all (dangerous!)" : "neutral",
      includes: (spf.match(/include:[^\s]+/g) || []).map(s => s.replace("include:","")),
      ip4:      (spf.match(/ip4:[^\s]+/g)     || []).map(s => s.replace("ip4:","")),
      ip6:      (spf.match(/ip6:[^\s]+/g)     || []).map(s => s.replace("ip6:","")),
    } : null;

    // ── DMARC analysis ────────────────────────────────────────────
    const dmarcAnalysis = dmarcTxt ? {
      record: dmarcTxt,
      policy:     (dmarcTxt.match(/p=([^;]+)/)  || [])[1] || "none",
      spPolicy:   (dmarcTxt.match(/sp=([^;]+)/) || [])[1] || null,
      pct:        (dmarcTxt.match(/pct=([^;]+)/)|| [])[1] || "100",
      rua:        (dmarcTxt.match(/rua=([^;]+)/)|| [])[1] || null,
    } : null;

    return res.json({ domain, records, spf: spfAnalysis, dmarc: dmarcAnalysis, dkim });
  } catch (error) {
    console.error("[DNS Lookup]", error.message);
    return res.status(500).json({ error: "DNS lookup failed." });
  }
});

// ── IP GEOLOCATION ──────────────────────────────────────────────
app.get("/api/ip-geo", async (req, res) => {
  try {
    const { ip } = req.query;
    if (!ip) return res.status(400).json({ error: "Missing ip parameter" });

    const fields = "status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,asname,mobile,proxy,hosting,query";
    const response = await axios.get(`http://ip-api.com/json/${encodeURIComponent(ip.trim())}?fields=${fields}`, { timeout: 8000 });

    if (response.data.status === "fail") {
      return res.status(400).json({ error: response.data.message || "Lookup failed" });
    }
    return res.json(response.data);
  } catch (error) {
    console.error("[IP Geo]", error.message);
    return res.status(500).json({ error: "IP geolocation failed." });
  }
});

// ── HTTP SECURITY HEADERS ────────────────────────────────────────
app.get("/api/headers-scan", async (req, res) => {
  try {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: "Missing url parameter" });

    const target = url.startsWith("http") ? url : `https://${url}`;
    const response = await axios.get(target, {
      timeout: 10000,
      maxRedirects: 5,
      validateStatus: () => true,
      headers: { "User-Agent": "AegisForge-SecurityScanner/1.0" },
    });

    const h = response.headers;

    const SECURITY_HEADERS = [
      { name: "Strict-Transport-Security",       key: "strict-transport-security",        required: true,  desc: "Enforces HTTPS connections" },
      { name: "Content-Security-Policy",         key: "content-security-policy",          required: true,  desc: "Prevents XSS and data injection attacks" },
      { name: "X-Frame-Options",                 key: "x-frame-options",                  required: true,  desc: "Prevents clickjacking attacks" },
      { name: "X-Content-Type-Options",          key: "x-content-type-options",           required: true,  desc: "Prevents MIME-sniffing attacks" },
      { name: "X-XSS-Protection",                key: "x-xss-protection",                 required: false, desc: "Legacy XSS filter (deprecated in modern browsers)" },
      { name: "Referrer-Policy",                 key: "referrer-policy",                  required: true,  desc: "Controls referrer information" },
      { name: "Permissions-Policy",              key: "permissions-policy",               required: false, desc: "Controls browser features and APIs" },
      { name: "Cross-Origin-Opener-Policy",      key: "cross-origin-opener-policy",       required: false, desc: "Isolates browsing context" },
      { name: "Cross-Origin-Resource-Policy",    key: "cross-origin-resource-policy",     required: false, desc: "Prevents cross-origin data leaks" },
      { name: "Cross-Origin-Embedder-Policy",    key: "cross-origin-embedder-policy",     required: false, desc: "Controls cross-origin resource embedding" },
    ];

    const results = SECURITY_HEADERS.map(({ name, key, required, desc }) => ({
      name,
      present: !!h[key],
      value:   h[key] || null,
      required,
      desc,
      status:  h[key] ? "pass" : required ? "fail" : "warn",
    }));

    const score = Math.round((results.filter(r => r.present).length / results.length) * 100);

    return res.json({
      url:    target,
      status: response.status,
      score,
      server: h["server"] || null,
      results,
    });
  } catch (error) {
    console.error("[Headers Scan]", error.message);
    return res.status(500).json({ error: "Header scan failed. Make sure the URL is reachable." });
  }
});

// ── SUBDOMAIN ENUMERATION ────────────────────────────────────────
app.post("/api/subdomain-enum", async (req, res) => {
  try {
    const { domain } = req.body;
    if (!domain) return res.status(400).json({ error: "Missing domain" });

    const wordlist = [
      "www","mail","smtp","pop","imap","webmail","ftp","sftp","ssh",
      "api","api2","api-v1","api-v2","rest","graphql",
      "dev","staging","stage","test","beta","demo","sandbox","preview",
      "admin","portal","dashboard","panel","console","manage","control",
      "app","web","mobile","m","cdn","static","assets","media","images",
      "docs","support","help","kb","wiki","blog","news","shop","store",
      "auth","login","sso","oauth","id","identity",
      "vpn","remote","gateway","proxy","firewall",
      "git","repo","gitlab","github","jenkins","ci","cd","build",
      "db","database","mysql","postgres","redis","mongo",
      "monitor","status","metrics","logs","elk","splunk",
      "ns1","ns2","dns","mx","mail2","email",
      "internal","intranet","corp","office","extranet",
      "backup","archive","old","legacy","v1","v2",
    ];

    const results = [];
    const BATCH = 20;

    for (let i = 0; i < wordlist.length; i += BATCH) {
      const batch = wordlist.slice(i, i + BATCH);
      const settled = await Promise.allSettled(
        batch.map(async (sub) => {
          const fqdn = `${sub}.${domain.trim()}`;
          const addrs = await dnsPromises.resolve4(fqdn);
          return { subdomain: fqdn, ips: addrs };
        })
      );
      settled.forEach((r) => {
        if (r.status === "fulfilled") results.push(r.value);
      });
    }

    return res.json({ domain: domain.trim(), found: results });
  } catch (error) {
    console.error("[Subdomain]", error.message);
    return res.status(500).json({ error: "Subdomain enumeration failed." });
  }
});

// ── HASH COMPUTE ────────────────────────────────────────────────
app.post("/api/compute-hash", (req, res) => {
  try {
    const { input } = req.body;
    if (!input) return res.status(400).json({ error: "Missing input" });

    return res.json({
      input:  input.length > 200 ? input.slice(0, 200) + "…" : input,
      length: input.length,
      md5:    crypto.createHash("md5").update(input).digest("hex"),
      sha1:   crypto.createHash("sha1").update(input).digest("hex"),
      sha256: crypto.createHash("sha256").update(input).digest("hex"),
      sha512: crypto.createHash("sha512").update(input).digest("hex"),
      sha384: crypto.createHash("sha384").update(input).digest("hex"),
    });
  } catch (error) {
    console.error("[Compute Hash]", error.message);
    return res.status(500).json({ error: "Hash computation failed." });
  }
});

// ── PHISHING URL ANALYZER ────────────────────────────────────────
app.post("/api/phishing-check", (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "Missing url" });

    const u = url.trim().toLowerCase();
    const indicators = [];
    let riskScore = 0;

    // Suspicious TLDs
    const badTLDs = [".tk", ".ml", ".ga", ".cf", ".gq", ".xyz", ".top", ".click", ".loan", ".work", ".download"];
    for (const tld of badTLDs) {
      if (u.includes(tld)) { indicators.push({ type: "Suspicious TLD", detail: tld, weight: 20 }); riskScore += 20; }
    }

    // IP in URL
    if (/https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(u)) {
      indicators.push({ type: "IP Address in URL", detail: "Direct IP used instead of domain", weight: 25 }); riskScore += 25;
    }

    // Brand impersonation
    const brands = ["paypal","amazon","apple","microsoft","google","facebook","instagram","twitter","netflix","bank","secure","account","login","verify","update","confirm","support"];
    const foundBrands = brands.filter(b => u.includes(b));
    if (foundBrands.length > 0) {
      indicators.push({ type: "Brand Keywords", detail: foundBrands.join(", "), weight: 15 * foundBrands.length });
      riskScore += 15 * Math.min(foundBrands.length, 3);
    }

    // Excessive subdomains
    try {
      const hostname = new URL(url.startsWith("http") ? url : `https://${url}`).hostname;
      const parts = hostname.split(".");
      if (parts.length > 4) { indicators.push({ type: "Excessive Subdomains", detail: `${parts.length} levels`, weight: 15 }); riskScore += 15; }
      // Long hostname
      if (hostname.length > 40) { indicators.push({ type: "Long Hostname", detail: `${hostname.length} chars`, weight: 10 }); riskScore += 10; }
    } catch {}

    // URL shorteners
    const shorteners = ["bit.ly","tinyurl","ow.ly","t.co","goo.gl","is.gd","buff.ly","rebrand.ly","short.io"];
    for (const s of shorteners) {
      if (u.includes(s)) { indicators.push({ type: "URL Shortener", detail: s, weight: 20 }); riskScore += 20; }
    }

    // Special chars in URL (obfuscation)
    if (u.includes("@")) { indicators.push({ type: "@ Symbol in URL", detail: "Possible credential obfuscation", weight: 30 }); riskScore += 30; }
    if ((u.match(/-/g) || []).length > 4) { indicators.push({ type: "Excessive Hyphens", detail: "Common phishing pattern", weight: 10 }); riskScore += 10; }

    // Homoglyph / punycode
    if (u.includes("xn--")) { indicators.push({ type: "Punycode Domain", detail: "Possible homograph attack", weight: 25 }); riskScore += 25; }

    const finalScore = Math.min(riskScore, 100);
    const verdict = finalScore >= 70 ? "HIGH RISK" : finalScore >= 40 ? "SUSPICIOUS" : finalScore >= 15 ? "LOW RISK" : "LIKELY SAFE";

    return res.json({ url, score: finalScore, verdict, indicators });
  } catch (error) {
    console.error("[Phishing]", error.message);
    return res.status(500).json({ error: "Phishing analysis failed." });
  }
});


// IOC VALIDATOR
app.post("/api/ioc-validate", (req, res) => {
  try {
    const { ioc } = req.body;
    if (!ioc || typeof ioc !== "string" || !ioc.trim()) {
      return res.status(400).json({ error: "Missing ioc." });
    }
    const result = validateIOC(ioc.trim());
    return res.json({ ioc: ioc.trim(), ...result });
  } catch (error) {
    console.error("[IOC Validate]", error.message);
    return res.status(500).json({ error: "IOC validation failed." });
  }
});

app.listen(3001, () => {
  console.log("AI server running on port 3001");
});
