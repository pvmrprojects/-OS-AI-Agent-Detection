import { useState } from "react";

interface PortResult { port: number; open: boolean; service: string | null; }
interface ScanResult { host: string; scanned: number; open: PortResult[]; }

const RISK: Record<string, string> = {
  "Telnet": "text-red-400", "FTP": "text-red-400", "RDP": "text-red-400",
  "Metasploit": "text-red-400", "VNC": "text-orange-400",
  "NetBIOS": "text-orange-400", "SMB": "text-orange-400",
  "MSRPC": "text-orange-400", "RPC": "text-orange-400",
  "MySQL": "text-yellow-400", "MSSQL": "text-yellow-400",
  "PostgreSQL": "text-yellow-400", "MongoDB": "text-yellow-400",
  "Redis": "text-yellow-400", "Elasticsearch": "text-yellow-400",
};

export default function PortScanPanel() {
  const [host, setHost] = useState("");
  const [mode, setMode] = useState<"top" | "range">("top");
  const [range, setRange] = useState("1-1024");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const scan = async () => {
    if (!host.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const body = mode === "top"
        ? { host: host.trim(), topPorts: true }
        : { host: host.trim(), portRange: range };
      const r = await fetch("http://localhost:3001/api/port-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (d.error) setError(d.error);
      else setResult(d);
    } catch { setError("Scan failed. Server may be offline."); }
    finally { setLoading(false); }
  };

  const exportNmap = () => {
    if (!result) return;
    const lines = [
      `# AegisForge Port Scan — ${result.host}`,
      `# Scanned: ${result.scanned} ports | Open: ${result.open.length}`,
      "",
      ...result.open.map(p => `${p.port}/tcp\topen\t${p.service || "unknown"}`)
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `${result.host}-scan.txt`; a.click();
  };

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">

      <div className="flex items-center justify-between mb-2 shrink-0">
        <span className="text-xs font-medium text-rose-400 uppercase tracking-wider">Port Scanner</span>
        {result && result.open.length > 0 && (
          <button onClick={exportNmap} className="text-[10px] bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-0.5 rounded transition text-slate-300">
            Export
          </button>
        )}
      </div>

      <input value={host} onChange={e => setHost(e.target.value)} onKeyDown={e => e.key === "Enter" && scan()}
        placeholder="192.168.1.1 or target.com"
        className="bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs font-mono outline-none focus:border-rose-500 transition mb-2 shrink-0" />

      <div className="flex gap-2 mb-2 shrink-0">
        <button onClick={() => setMode("top")}
          className={`flex-1 py-1.5 rounded text-[10px] transition border ${mode === "top" ? "bg-rose-900/40 border-rose-700 text-rose-300" : "border-slate-700 text-slate-500 hover:text-slate-300"}`}>
          Top 30 Ports
        </button>
        <button onClick={() => setMode("range")}
          className={`flex-1 py-1.5 rounded text-[10px] transition border ${mode === "range" ? "bg-rose-900/40 border-rose-700 text-rose-300" : "border-slate-700 text-slate-500 hover:text-slate-300"}`}>
          Custom Range
        </button>
      </div>

      {mode === "range" && (
        <input value={range} onChange={e => setRange(e.target.value)}
          placeholder="1-1024"
          className="bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs font-mono outline-none focus:border-rose-500 transition mb-2 shrink-0" />
      )}

      <button onClick={scan} disabled={loading || !host.trim()}
        className="bg-rose-700 hover:bg-rose-600 disabled:opacity-40 px-3 py-1.5 rounded text-xs transition mb-3 shrink-0">
        {loading ? "Scanning..." : "Start Scan"}
      </button>

      {loading && (
        <div className="bg-slate-900 rounded p-2 mb-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-full bg-slate-800 rounded-full h-1 overflow-hidden">
              <div className="h-full bg-rose-500 rounded-full animate-pulse w-2/3" />
            </div>
            <span className="text-[10px] text-slate-400 whitespace-nowrap">Probing TCP...</span>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto text-xs space-y-2">
        {error && <p className="text-red-400 bg-red-950/30 p-2 rounded">{error}</p>}

        {!result && !error && !loading && (
          <div className="text-center mt-4 space-y-1">
            <p className="text-slate-500 text-[11px]">TCP connect scan using concurrent socket probing</p>
            <p className="text-slate-600 text-[10px]">Works on localhost, LAN hosts, and internet targets</p>
          </div>
        )}

        {result && (
          <>
            <div className="flex gap-2 text-[11px] mb-1">
              <span className="text-slate-400">Scanned <span className="text-white font-semibold">{result.scanned}</span> ports on</span>
              <span className="font-mono text-rose-300">{result.host}</span>
              <span className="ml-auto text-green-400 font-semibold">{result.open.length} open</span>
            </div>

            {result.open.length === 0 ? (
              <p className="text-slate-500 text-center py-4 text-[11px]">No open ports found</p>
            ) : (
              <div className="bg-slate-900 rounded-lg overflow-hidden">
                <div className="grid grid-cols-3 px-3 py-1.5 border-b border-slate-800 text-[10px] text-slate-500 uppercase tracking-wider">
                  <span>Port</span><span>Service</span><span>Risk</span>
                </div>
                {result.open.map(p => {
                  const riskColor = p.service ? (RISK[p.service] ?? "text-green-400") : "text-slate-400";
                  const riskLabel = p.service && RISK[p.service]
                    ? RISK[p.service].includes("red") ? "HIGH" : RISK[p.service].includes("orange") ? "MED" : "LOW"
                    : p.service ? "LOW" : "—";
                  return (
                    <div key={p.port} className="grid grid-cols-3 px-3 py-1.5 border-b border-slate-800/50 last:border-0 hover:bg-slate-800/40 transition">
                      <span className="font-mono text-yellow-300">{p.port}/tcp</span>
                      <span className="text-slate-300 text-[10px]">{p.service || "unknown"}</span>
                      <span className={`text-[10px] font-semibold ${riskColor}`}>{riskLabel}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
