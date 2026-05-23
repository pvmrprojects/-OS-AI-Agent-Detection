import { useState } from "react";

interface HeaderCheck {
  name: string; present: boolean; value: string | null;
  required: boolean; desc: string; status: "pass" | "fail" | "warn";
}
interface ScanResult {
  url: string; status: number; score: number; server: string | null; results: HeaderCheck[];
}

const STATUS_STYLES = {
  pass: "text-green-400 bg-green-950/40 border-green-800",
  fail: "text-red-400 bg-red-950/40 border-red-800",
  warn: "text-yellow-400 bg-yellow-950/40 border-yellow-800",
};

const STATUS_ICON = { pass: "✓", fail: "✗", warn: "⚠" };

function ScoreRing({ score }: { score: number }) {
  const color = score >= 70 ? "text-green-400" : score >= 40 ? "text-yellow-400" : "text-red-400";
  return (
    <div className={`text-3xl font-bold ${color}`}>
      {score}<span className="text-sm text-slate-500">%</span>
    </div>
  );
}

export default function HeaderScanPanel() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const scan = async () => {
    if (!url.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const r = await fetch(`http://localhost:3001/api/headers-scan?url=${encodeURIComponent(url.trim())}`);
      const d = await r.json();
      if (d.error) setError(d.error);
      else setResult(d);
    } catch { setError("Scan failed. Server may be offline."); }
    finally { setLoading(false); }
  };

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">
      <span className="text-xs font-medium text-teal-400 uppercase tracking-wider mb-2 shrink-0">HTTP Security Headers</span>

      <div className="flex gap-2 mb-3 shrink-0">
        <input value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && scan()}
          placeholder="https://example.com"
          className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs outline-none focus:border-teal-500 transition" />
        <button onClick={scan} disabled={loading || !url.trim()}
          className="bg-teal-700 hover:bg-teal-600 disabled:opacity-40 px-3 rounded text-xs transition">
          {loading ? "..." : "Scan"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto text-xs space-y-2">
        {error && <p className="text-red-400 bg-red-950/30 p-2 rounded">{error}</p>}

        {!result && !error && !loading && (
          <p className="text-slate-500 text-center mt-6 text-[11px]">Scan a URL to audit its security headers</p>
        )}

        {result && (
          <>
            <div className="bg-slate-900 rounded-lg p-3 flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-[11px] truncate max-w-[180px]">{result.url}</p>
                <p className="text-[10px] text-slate-600">HTTP {result.status}{result.server ? ` · ${result.server}` : ""}</p>
              </div>
              <div className="text-center">
                <ScoreRing score={result.score} />
                <p className="text-[10px] text-slate-500 mt-0.5">Score</p>
              </div>
            </div>

            <div className="space-y-1.5">
              {result.results.map(h => (
                <div key={h.name} className={`rounded border p-2 ${STATUS_STYLES[h.status]}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold">{h.name}</span>
                    <span className="font-bold text-[11px]">{STATUS_ICON[h.status]}</span>
                  </div>
                  <p className="text-[10px] opacity-70 mt-0.5">{h.desc}</p>
                  {h.value && (
                    <p className="text-[10px] font-mono mt-1 opacity-80 break-all">{h.value}</p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
