const TRUSTED_IPS = new Set([
  "8.8.8.8", "8.8.4.4",
  "1.1.1.1", "1.0.0.1",
  "9.9.9.9", "208.67.222.222",
]);

const TRUSTED_DOMAINS = new Set([
  "google.com", "googleapis.com",
  "microsoft.com", "windows.com", "live.com",
  "cloudflare.com", "github.com", "githubusercontent.com",
  "amazon.com", "amazonaws.com", "apple.com",
  "mozilla.org", "ubuntu.com", "debian.org",
]);

const PRIVATE_RANGES = [
  /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,
  /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/,
  /^192\.168\.\d{1,3}\.\d{1,3}$/,
  /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,
  /^169\.254\.\d{1,3}\.\d{1,3}$/,
  /^::1$/,
  /^f[cd][0-9a-f]{2}:/i,
  /^fe[89ab][0-9a-f]:/i,
];

const REGEX = {
  ipv4: /^(25[0-5]|2[0-4]\d|[01]?\d\d?)(\.(25[0-5]|2[0-4]\d|[01]?\d\d?)){3}$/,
  ipv6: /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/,
  domain: /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/,
  url: /^https?:\/\/.+/i,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  md5: /^[a-fA-F0-9]{32}$/,
  sha1: /^[a-fA-F0-9]{40}$/,
  sha256: /^[a-fA-F0-9]{64}$/,
};

function detectType(ioc) {
  const v = ioc.trim();
  if (REGEX.md5.test(v))    return "MD5 Hash";
  if (REGEX.sha1.test(v))   return "SHA1 Hash";
  if (REGEX.sha256.test(v)) return "SHA256 Hash";
  if (REGEX.ipv4.test(v))   return "IPv4 Address";
  if (REGEX.ipv6.test(v))   return "IPv6 Address";
  if (REGEX.email.test(v))  return "Email Address";
  if (REGEX.url.test(v))    return "URL";
  if (REGEX.domain.test(v)) return "Domain";
  return "Unknown";
}

export function validateIOC(ioc) {
  const v = ioc.trim().toLowerCase();
  const type = detectType(ioc.trim());

  if (type === "IPv4 Address") {
    if (TRUSTED_IPS.has(v)) {
      return { type, classification: "Trusted", severity: "Low", reason: "Known public DNS / infrastructure provider" };
    }
    for (const range of PRIVATE_RANGES) {
      if (range.test(v)) {
        return { type, classification: "Internal", severity: "Info", reason: "RFC-1918 / loopback / link-local address" };
      }
    }
    return { type, classification: "Suspicious", severity: "Medium", reason: "Public IP — no trusted classification found" };
  }

  if (type === "Domain") {
    const apex = v.split(".").slice(-2).join(".");
    if (TRUSTED_DOMAINS.has(apex) || TRUSTED_DOMAINS.has(v)) {
      return { type, classification: "Trusted", severity: "Low", reason: "Known legitimate domain" };
    }
    const suspiciousPatterns = ["tor2web", "onion", "pastebin", "hastebin", "ngrok", "pagekite", "duckdns", "no-ip"];
    for (const p of suspiciousPatterns) {
      if (v.includes(p)) {
        return { type, classification: "Suspicious", severity: "High", reason: `Domain matches suspicious pattern: ${p}` };
      }
    }
    return { type, classification: "Unknown", severity: "Medium", reason: "Domain not in trusted list — further investigation recommended" };
  }

  if (type === "URL") {
    let hostname = "";
    try { hostname = new URL(v).hostname; } catch { /* ignore */ }
    if (hostname) {
      const apex = hostname.split(".").slice(-2).join(".");
      if (TRUSTED_DOMAINS.has(hostname) || TRUSTED_DOMAINS.has(apex)) {
        return { type, classification: "Trusted", severity: "Low", reason: `URL domain is a known trusted provider (${hostname})` };
      }
    }
    const suspicious = ["pastebin.com", "bit.ly", "tinyurl", "t.co", "ow.ly"];
    for (const p of suspicious) {
      if (v.includes(p)) {
        return { type, classification: "Suspicious", severity: "High", reason: `URL uses known shortener/paste service: ${p}` };
      }
    }
    return { type, classification: "Unknown", severity: "Medium", reason: "URL detected — validate destination before visiting" };
  }

  if (type === "MD5 Hash" || type === "SHA1 Hash" || type === "SHA256 Hash") {
    return { type, classification: "Hash", severity: "Info", reason: `${type} detected — submit to VirusTotal or threat intel platform for lookup` };
  }

  if (type === "Email Address") {
    return { type, classification: "Unknown", severity: "Medium", reason: "Email IOC — check for phishing indicators or domain reputation" };
  }

  return { type: "Unknown", classification: "Unknown", severity: "Info", reason: "Could not classify IOC — check format (IP, domain, hash, URL, email)" };
}