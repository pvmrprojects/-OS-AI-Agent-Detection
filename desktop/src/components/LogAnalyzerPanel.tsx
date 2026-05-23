import { useState, useMemo } from "react";

interface Finding { line: number; text: string; rule: string; severity: "critical" | "high" | "medium" | "low"; }

const RULES: { name: string; re: RegExp; severity: Finding["severity"] }[] = [
  { name: "Reverse Shell",        re: /\/bin\/(?:ba)?sh|cmd\.exe|powershell|nc\s+-e|netcat|mkfifo|bash -i/i,   severity: "critical" },
  { name: "SQL Injection Attempt",re: /'\s*(?:OR|AND)\s+['"\d]|UNION\s+SELECT|DROP\s+TABLE|INSERT\s+INTO|xp_cmdshell/i, severity: "critical" },
  { name: "XSS Attempt",          re: /<script|onerror\s*=|javascript:|on(?:load|click|mouseover)\s*=/i,        severity: "high" },
  { name: "Directory Traversal",  re: /\.\.\/|\.\.\\|%2e%2e|%252e%252e/i,                                       severity: "high" },
  { name: "Command Injection",    re: /[;&|`$()]\s*(?:ls|id|whoami|cat|wget|curl|rm|chmod|nc|bash|sh)\b/i,      severity: "high" },
  { name: "Auth Failure",         re: /(?:failed|invalid|incorrect)\s+(?:password|login|credentials?|auth)|authentication\s+fail|invalid\s+user/i, severity: "medium" },
  { name: "HTTP 500 Error",       re: /\bHTTP[/\s][\d.]+\s+5\d{2}\b|\s5\d{2}\s/,                               severity: "medium" },
  { name: "Scanner / Bot",        re: /(?:nikto|nessus|nmap|masscan|sqlmap|dirbuster|gobuster|nuclei|zgrab|shodan)/i, severity: "medium" },
  { name: "Suspicious User-Agent",re: /python-requests|curl\/|wget\/|Go-http-client|libwww-perl|scrapy|aiohttp/i, severity: "low" },
  { name: "SSRF Indicator",       re: /169\.254\.169\.254|metadata\.google\.internal|100\.100\.100\.200/,        severity: "high" },
  { name: "Credential Keyword",   re: /password\s*=|passwd\s*=|secret\s*=|api[_-]?key\s*=|token\s*=/i,         severity: "medium" },
  { name: "Base64 Encoded Cmd",   re: /(?:powershell|bash|python)\s+.*-[Ee][Nn][Cc]|base64\s+-d/i,              severity: "high" },
  { name: "Privilege Escalation", re: /sudo\s|su\s+-|chmod\s+[0-7]*[46][0-7]*|setuid|\/etc\/sudoers/,          severity: "high" },
  { name: "Port Scan Activity",   re: /(?:connection\s+refused|connect\s+timeout)\s.*\d{1,5}/i,                 severity: "low" },
];

const SEV_STYLES: Record<string, string> = {
  critical: "bg-red-950/60 text-red-300 border-red-800",
  high:     "bg-orange-950/60 text-orange-300 border-orange-800",
  medium:   "bg-yellow-950/60 text-yellow-300 border-yellow-800",
  low:      "bg-slate-800 text-slate-400 border-slate-700",
};

const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

export default function LogAnalyzerPanel() {
  const [logText, setLogText] = useState("");
  const [filter, setFilter] = useState<"all" | Finding["severity"]>("all");
  const [search, setSearch] = useState("");

  const findings: Finding[] = useMemo(() => {
    if (!logText.trim()) return [];
    const lines = logText.split("\n");
    const results: Finding[] = [];
    lines.forEach((line, idx) => {
      RULES.forEach(rule => {
        if (rule.re.test(line)) {
          results.push({ line: idx + 1, text: line.trim().slice(0, 200), rule: rule.name, severity: rule.severity });
        }
      });
    });
    return results.sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity]);
  }, [logText]);

  const filtered = findings.filter(f =>
    (filter === "all" || f.severity === filter) &&
    (!search || f.text.toLowerCase().includes(search.toLowerCase()) || f.rule.toLowerCase().includes(search.toLowerCase()))
  );

  const counts = findings.reduce<Record<string, number>>((a, f) => { a[f.severity] = (a[f.severity] ?? 0) + 1; return a; }, {});

  const exportReport = () => {
    const lines = [
      "AegisForge Log Analysis Report",
      `Total findings: ${findings.length}`,
      "",
      ...filtered.map(f => `[${f.severity.toUpperCase()}] Line ${f.line} — ${f.rule}\n${f.text}\n`)
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "log-analysis.txt"; a.click();
  };

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">

      <div className="flex items-center justify-between mb-2 shrink-0">
        <span className="text-xs font-medium text-green-400 uppercase tracking-wider">Log Analyzer</span>
        {findings.length > 0 && (
          <button onClick={exportReport} className="text-[10px] bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-0.5 rounded transition text-slate-300">
            Export Report
          </button>
        )}
      </div>

      <textarea value={logText} onChange={e => setLogText(e.target.value)}
        placeholder="Paste web server logs, syslog, auth.log, Windows Event logs, or any security logs..."
        rows={5}
        className="bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs outline-none resize-none focus:border-green-500 transition mb-2 shrink-0 font-mono" />

      {findings.length > 0 && (
        <>
          {/* Summary badges */}
          <div className="flex gap-1.5 mb-2 flex-wrap shrink-0">
            {(["critical", "high", "medium", "low"] as const).map(s =>
              counts[s] ? (
                <button key={s} onClick={() => setFilter(filter === s ? "all" : s)}
                  className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold transition ${SEV_STYLES[s]} ${filter === s ? "ring-1 ring-current" : ""}`}>
                  {s.toUpperCase()} ×{counts[s]}
                </button>
              ) : null
            )}
          </div>

          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Filter findings..."
            className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-green-500 transition mb-2 shrink-0" />
        </>
      )}

      <div className="flex-1 overflow-y-auto space-y-1.5">
        {!logText.trim() && (
          <p className="text-slate-500 text-[11px] text-center mt-4">
            Scans logs for {RULES.length} security patterns: reverse shells, SQLi, XSS, auth failures, scanners, privilege escalation, and more
          </p>
        )}

        {logText.trim() && findings.length === 0 && (
          <div className="bg-green-950/30 border border-green-800 rounded p-3 text-xs text-green-300 text-center mt-4">
            ✓ No suspicious patterns detected in log
          </div>
        )}

        {filtered.map((f, i) => (
          <div key={i} className={`border rounded-lg p-2.5 ${SEV_STYLES[f.severity]}`}>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold text-[10px] uppercase tracking-wider">{f.severity}</span>
              <span className="text-[10px] opacity-80">· {f.rule}</span>
              <span className="ml-auto text-[9px] opacity-60">line {f.line}</span>
            </div>
            <pre className="text-[10px] font-mono opacity-80 whitespace-pre-wrap break-all leading-relaxed">{f.text}</pre>
          </div>
        ))}

        {filtered.length === 0 && findings.length > 0 && (
          <p className="text-slate-500 text-[11px] text-center py-4">No findings match filter</p>
        )}
      </div>
    </div>
  );
}
