import { useState } from "react";

interface OSINTResult {
  target: string;
  whois: Record<string, unknown>;
  dns: string[];
}

export default function OSINTPanel() {

  const [target, setTarget] = useState("");
  const [result, setResult] = useState<OSINTResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const runOSINT = async () => {

    if (!target.trim()) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {

      const response = await fetch(
        "http://localhost:3001/api/osint",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ target: target.trim() }),
        }
      );

      const data = await response.json();

      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
      }

    } catch {

      setError("OSINT lookup failed. Server may be offline.");

    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") runOSINT();
  };

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">

      <div className="flex items-center justify-between mb-2 shrink-0">
        <span className="text-xs font-medium text-cyan-400 uppercase tracking-wider">OSINT Lookup</span>
      </div>

      <div className="flex gap-2 mb-3 shrink-0">
        <input
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Domain or IP (e.g. example.com)"
          className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs outline-none focus:border-cyan-500 transition"
        />
        <button
          onClick={runOSINT}
          disabled={loading || !target.trim()}
          className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 px-3 rounded text-xs transition"
        >
          {loading ? "..." : "Scan"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto text-xs">

        {error && (
          <p className="text-red-400 bg-red-950/30 p-2 rounded">{error}</p>
        )}

        {!result && !error && !loading && (
          <p className="text-slate-500 text-center mt-4">Enter a domain or IP to begin OSINT lookup</p>
        )}

        {result && (
          <div className="flex flex-col gap-3">

            <div>
              <p className="text-slate-400 font-semibold mb-1">Target</p>
              <p className="text-cyan-300 font-mono">{result.target}</p>
            </div>

            <div>
              <p className="text-slate-400 font-semibold mb-1">DNS Resolution</p>
              {result.dns.length > 0
                ? result.dns.map((addr, i) => (
                  <p key={i} className="text-green-300 font-mono">{addr}</p>
                ))
                : <p className="text-slate-500">No DNS records found</p>
              }
            </div>

            {result.whois && Object.keys(result.whois).length > 0 && (
              <div>
                <p className="text-slate-400 font-semibold mb-1">WHOIS</p>
                <div className="bg-slate-900 rounded p-2 space-y-1 max-h-40 overflow-y-auto">
                  {Object.entries(result.whois).slice(0, 20).map(([k, v]) => (
                    <div key={k} className="flex gap-2">
                      <span className="text-slate-500 w-28 shrink-0 truncate">{k}</span>
                      <span className="text-slate-300 break-all">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

      </div>

    </div>
  );
}