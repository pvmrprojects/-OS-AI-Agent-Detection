import { useState } from "react";

interface Indicator { type: string; detail: string; weight: number; }
interface PhishResult { url: string; score: number; verdict: string; indicators: Indicator[]; }

const VERDICT_STYLES: Record<string, { bar: string; badge: string; label: string }> = {
  "HIGH RISK":    { bar: "bg-red-500",    badge: "bg-red-950/60 text-red-300 border-red-700",       label: "HIGH RISK" },
  "SUSPICIOUS":   { bar: "bg-orange-500", badge: "bg-orange-950/60 text-orange-300 border-orange-700", label: "SUSPICIOUS" },
  "LOW RISK":     { bar: "bg-yellow-400", badge: "bg-yellow-950/60 text-yellow-300 border-yellow-700", label: "LOW RISK" },
  "LIKELY SAFE":  { bar: "bg-green-500",  badge: "bg-green-950/60 text-green-300 border-green-700",  label: "LIKELY SAFE" },
};

export default function PhishingPanel() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<PhishResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const check = async () => {
    if (!url.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const r = await fetch("http://localhost:3001/api/phishing-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const d = await r.json();
      if (d.error) setError(d.error);
      else setResult(d);
    } catch { setError("Check failed. Server may be offline."); }
    finally { setLoading(false); }
  };

  const style = result ? VERDICT_STYLES[result.verdict] ?? VERDICT_STYLES["LIKELY SAFE"] : null;

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">
      <span className="text-xs font-medium text-red-400 uppercase tracking-wider mb-2 shrink-0">Phishing URL Detector</span>

      <div className="flex gap-2 mb-3 shrink-0">
        <input value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && check()}
          placeholder="https://suspicious-site.example.com/login"
          className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs outline-none focus:border-red-500 transition" />
        <button onClick={check} disabled={loading || !url.trim()}
          className="bg-red-700 hover:bg-red-600 disabled:opacity-40 px-3 rounded text-xs transition">
          {loading ? "..." : "Check"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">
        {error && <p className="text-red-400 bg-red-950/30 p-2 rounded text-xs">{error}</p>}

        {!result && !error && !loading && (
          <div className="text-center mt-4 space-y-2">
            <p className="text-slate-500 text-[11px]">Analyzes URLs for phishing indicators using heuristic pattern matching</p>
            <div className="text-left space-y-1 mt-3 text-[10px] text-slate-600">
              <p>Checks: suspicious TLDs, brand impersonation, IP in URL,</p>
              <p>URL shorteners, punycode/homoglyph, excessive subdomains,</p>
              <p>hyphens, special character obfuscation</p>
            </div>
          </div>
        )}

        {result && style && (
          <>
            {/* Score card */}
            <div className="bg-slate-900 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-sm font-bold px-2 py-0.5 rounded border ${style.badge}`}>{style.label}</span>
                <span className="text-2xl font-bold text-white">{result.score}<span className="text-xs text-slate-500">/100</span></span>
              </div>
              <div className="bg-slate-800 rounded-full h-2 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${style.bar}`} style={{ width: `${result.score}%` }} />
              </div>
              <p className="text-[10px] font-mono text-slate-500 break-all">{result.url}</p>
            </div>

            {/* Indicators */}
            {result.indicators.length === 0 ? (
              <div className="bg-green-950/30 border border-green-800 rounded p-3 text-xs text-green-300 text-center">
                No suspicious patterns detected
              </div>
            ) : (
              <div className="space-y-1.5">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Risk Indicators</p>
                {result.indicators.map((ind, i) => (
                  <div key={i} className="bg-slate-900 border border-slate-800 rounded p-2 flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold text-orange-300">{ind.type}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{ind.detail}</p>
                    </div>
                    <span className="text-[10px] text-red-400 font-bold shrink-0">+{ind.weight}</span>
                  </div>
                ))}
              </div>
            )}

            <a href={`https://www.virustotal.com/gui/url/${btoa(result.url)}/detection`} target="_blank" rel="noreferrer"
              className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg p-2 text-[11px] text-slate-300 transition">
              Verify on VirusTotal ↗
            </a>
          </>
        )}
      </div>
    </div>
  );
}
