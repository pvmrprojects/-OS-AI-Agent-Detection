import { exec }
from "child_process";
import { mapMitre }
from "./mitreMapper.js";
import { validateIOC }
from "./iocValidator.js";
import express from "express";
import cors from "cors";
import axios from "axios";

import whois from "whois-json";
import dns from "dns";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("AegisForge AI Server Running");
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

    const { code } = req.body;
    const mappedTechniques =
  mapMitre(code);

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

    const response = await axios.post(
      "http://127.0.0.1:11434/api/generate",
      {
        model: "deepseek-coder",
        prompt,
        stream: false,
      }
    );

    res.json({
  mappedTechniques,
  aiAnalysis:
    response.data.response,
});
  } catch (error) {

    console.error(error);

    res.status(500).json({
      analysis: "Security analysis failed.",
    });
  }
});

app.post("/api/mitre-analysis", async (req, res) => {

  try {

    const { code } = req.body;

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

    const response = await axios.post(
      "http://127.0.0.1:11434/api/generate",
      {
        model: "deepseek-coder",
        prompt,
        stream: false,
      }
    );

    res.json({
      result: response.data.response,
    });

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

app.listen(3001, () => {
  console.log("AI server running on port 3001");
});