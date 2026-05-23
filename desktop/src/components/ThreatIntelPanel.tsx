import { useState } from "react";

interface ValidationResult {
  type: string;
  classification: string;
  severity: string;
  reason: string;
}

interface ThreatResult {
  validation: ValidationResult;
  analysis: string;
}

const SEVERITY_COLORS: Record<string, string> = {
  High:   "bg-red-900/60 text-red-300 border-red-700",
  Medium: "bg-yellow-900/60 text-yellow-300 border-yellow-700",
  Low:    "bg-green-900/60 text-green-300 border-green-700",
  Info:   "bg-blue-900/60 text-blue-300 border-blue-700",
};

const CLASS_COLORS: Record<string, string> = {
  Suspicious: "text-red-400",
  Trusted:    "text-green-400",
  Internal:   "text-blue-400",
  Unknown:    "text-yellow-400",
  Hash:       "text-purple-400",
};

export default function ThreatIntelPanel() {

  const [ioc, setIoc] = useState("");
  const [result, setResult] = useState<ThreatResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const analyzeIOC = async () => {

    if (!ioc.trim()) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {

      const response = await fetch(
        "http://localhost:3001/api/threat-intel",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ioc: ioc.trim() }),
        }
      );

      const data = await response.json();

      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
      }

    } catch {

      setError("Threat intelligence lookup failed. Server may be offline.");

    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") analyzeIOC();
  };

  const v = result?.validation;

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">

      <div className="flex items-center justify-between mb-2 shrink-0">
        <span className="text-xs font-medium text-orange-400 uppercase tracking-wider">Threat Intel</span>
      </div>

      <div className="flex gap-2 mb-3 shrink-0">
        <input
          value={ioc}
          onChange={(e) => setIoc(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="IP, domain, hash, URL, or email"
          className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs outline-none focus:border-orange-500 transition"
        />
        <button
          onClick={analyzeIOC}
          disabled={loading || !ioc.trim()}
          className="bg-orange-600 hover:bg-orange-500 disabled:opacity-40 px-3 rounded text-xs transition"
        >
          {loading ? "..." : "Analyze"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto text-xs space-y-3">

        {error && (
          <p className="text-red-400 bg-red-950/30 p-2 rounded">{error}</p>
        )}

        {!result && !error && !loading && (
          <p className="text-slate-500 text-center mt-4">Enter an IOC to analyze (IP, domain, hash, URL)</p>
        )}

        {v && (
          <div className="space-y-2">

            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-slate-400 font-mono truncate max-w-[160px]" title={ioc}>{ioc}</span>
              <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-xs border border-slate-700">{v.type}</span>
              <span className={`px-2 py-0.5 rounded text-xs font-semibold ${CLASS_COLORS[v.classification] || "text-slate-400"}`}>
                {v.classification}
              </span>
            </div>

            <div className={`px-3 py-2 rounded border text-xs ${SEVERITY_COLORS[v.severity] || "bg-slate-800 text-slate-300"}`}>
              <span className="font-semibold">Severity: {v.severity}</span>
              <p className="mt-0.5 opacity-80">{v.reason}</p>
            </div>

          </div>
        )}

        {result?.analysis && (
          <div>
            <p className="text-slate-400 font-semibold mb-1">AI Analysis</p>
            <div className="bg-slate-900 rounded p-2 text-slate-300 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
              {result.analysis}
            </div>
          </div>
        )}

      </div>

    </div>
  );
}