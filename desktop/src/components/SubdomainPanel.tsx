import { useState } from "react";

interface SubResult { subdomain: string; ips: string[]; }

export default function SubdomainPanel() {
  const [domain, setDomain] = useState("");
  const [results, setResults] = useState<SubResult[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const enumerate = async () => {
    if (!domain.trim()) return;
    setLoading(true); setError(""); setResults([]); setDone(false);
    try {
      const r = await fetch("http://localhost:3001/api/subdomain-enum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: domain.trim() }),
      });
      const d = await r.json();
      if (d.error) setError(d.error);
      else { setResults(d.found); setDone(true); }
    } catch { setError("Enumeration failed. Server may be offline."); }
    finally { setLoading(false); }
  };

  const exportCSV = () => {
    const csv = ["Subdomain,IPs", ...results.map(r => `${r.subdomain},"${r.ips.join(";")}"`).join("\n")];
    const blob = new Blob([csv.join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `${domain}-subdomains.csv`; a.click();
  };

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">
      <div className="flex items-center justify-between mb-2 shrink-0">
        <span className="text-xs font-medium text-lime-400 uppercase tracking-wider">Subdomain Finder</span>
        {results.length > 0 && (
          <button onClick={exportCSV} className="text-[10px] bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-0.5 rounded transition text-slate-300">
            Export CSV
          </button>
        )}
      </div>

      <div className="flex gap-2 mb-3 shrink-0">
        <input value={domain} onChange={e => setDomain(e.target.value)} onKeyDown={e => e.key === "Enter" && enumerate()}
          placeholder="target.com"
          className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs outline-none focus:border-lime-500 transition font-mono" />
        <button onClick={enumerate} disabled={loading || !domain.trim()}
          className="bg-lime-700 hover:bg-lime-600 disabled:opacity-40 px-3 rounded text-xs transition">
          {loading ? "Scanning..." : "Enumerate"}
        </button>
      </div>

      {loading && (
        <div className="bg-slate-900 rounded p-2 mb-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-full bg-slate-800 rounded-full h-1 overflow-hidden">
              <div className="h-full bg-lime-500 rounded-full animate-pulse w-3/4" />
            </div>
            <span className="text-[10px] text-slate-400 whitespace-nowrap">Probing DNS...</span>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto text-xs space-y-1">
        {error && <p className="text-red-400 bg-red-950/30 p-2 rounded">{error}</p>}

        {done && results.length === 0 && (
          <p className="text-slate-500 text-center mt-6 text-[11px]">No subdomains found for <span className="font-mono text-slate-400">{domain}</span></p>
        )}

        {!done && !loading && !error && (
          <p className="text-slate-500 text-center mt-6 text-[11px]">Enumerate DNS subdomains using a built-in wordlist of 60+ prefixes</p>
        )}

        {results.length > 0 && (
          <div className="bg-slate-900 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800">
              <span className="text-[10px] text-slate-400">Found {results.length} subdomain{results.length !== 1 ? "s" : ""}</span>
              <button onClick={() => navigator.clipboard.writeText(results.map(r => r.subdomain).join("\n"))}
                className="text-[10px] text-slate-500 hover:text-slate-300 transition">Copy All</button>
            </div>
            {results.map(r => (
              <div key={r.subdomain} className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800/50 last:border-0 hover:bg-slate-800/50">
                <span className="font-mono text-lime-300 text-[11px]">{r.subdomain}</span>
                <div className="flex gap-1 flex-wrap justify-end">
                  {r.ips.map(ip => (
                    <span key={ip} className="font-mono text-[10px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">{ip}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
