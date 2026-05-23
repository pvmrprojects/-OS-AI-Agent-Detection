import { useState } from "react";

interface CVEResult {
  id: string;
  description: string;
  score: number | null;
  severity: string;
  vector: string | null;
  published: string;
  modified: string;
  nvdUrl: string;
}

interface CVEResponse {
  query: string;
  total: number;
  results: CVEResult[];
}

const SEVERITY_STYLES: Record<string, { badge: string; bar: string }> = {
  CRITICAL: { badge: "bg-red-950/70 text-red-300 border-red-700",    bar: "bg-red-500" },
  HIGH:     { badge: "bg-orange-950/70 text-orange-300 border-orange-700", bar: "bg-orange-500" },
  MEDIUM:   { badge: "bg-yellow-950/70 text-yellow-300 border-yellow-700", bar: "bg-yellow-400" },
  LOW:      { badge: "bg-green-950/70 text-green-300 border-green-700",  bar: "bg-green-500" },
  UNKNOWN:  { badge: "bg-slate-800 text-slate-400 border-slate-700",    bar: "bg-slate-500" },
};

function ScoreBar({ score }: { score: number | null }) {
  if (score === null) return null;
  const pct = (score / 10) * 100;
  const severity =
    score >= 9.0 ? "CRITICAL" :
    score >= 7.0 ? "HIGH" :
    score >= 4.0 ? "MEDIUM" :
    score > 0    ? "LOW" : "UNKNOWN";
  return (
    <div className="flex items-center gap-2 mt-1">
      <div className="flex-1 bg-slate-800 rounded-full h-1.5 overflow-hidden">
        <div
          className={`h-full rounded-full ${SEVERITY_STYLES[severity]?.bar ?? "bg-slate-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-bold text-slate-300 w-8 text-right">{score.toFixed(1)}</span>
    </div>
  );
}

function CVECard({ cve }: { cve: CVEResult }) {
  const [expanded, setExpanded] = useState(false);
  const style = SEVERITY_STYLES[cve.severity] ?? SEVERITY_STYLES.UNKNOWN;
  const shortDesc = cve.description.length > 160
    ? cve.description.slice(0, 160) + "…"
    : cve.description;
  const pubDate = cve.published ? new Date(cve.published).toLocaleDateString() : "—";

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2 hover:border-slate-700 transition">

      {/* Header row */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-blue-400">{cve.id}</span>
          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${style.badge}`}>
            {cve.severity}
          </span>
        </div>
        <span className="text-[10px] text-slate-500">{pubDate}</span>
      </div>

      {/* CVSS score bar */}
      {cve.score !== null && <ScoreBar score={cve.score} />}

      {/* Description */}
      <p className="text-xs text-slate-400 leading-relaxed">
        {expanded ? cve.description : shortDesc}
        {cve.description.length > 160 && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="ml-1 text-blue-500 hover:text-blue-400 text-[10px]"
          >
            {expanded ? "less" : "more"}
          </button>
        )}
      </p>

      {/* Vector string */}
      {cve.vector && (
        <p className="text-[10px] font-mono text-slate-600 break-all">{cve.vector}</p>
      )}

      {/* Action buttons */}
      <div className="flex gap-2 pt-1">
        <a
          href={cve.nvdUrl}
          target="_blank"
          rel="noreferrer"
          className="text-[10px] bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-1 rounded transition text-slate-300"
        >
          NVD ↗
        </a>
        <a
          href={`https://www.exploit-db.com/search?cve=${cve.id}`}
          target="_blank"
          rel="noreferrer"
          className="text-[10px] bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-1 rounded transition text-slate-300"
        >
          Exploit-DB ↗
        </a>
        <button
          onClick={() => navigator.clipboard.writeText(cve.id)}
          className="text-[10px] bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-1 rounded transition text-slate-300 ml-auto"
        >
          Copy ID
        </button>
      </div>

    </div>
  );
}

export default function CVEPanel() {

  const [query, setQuery] = useState("");
  const [data, setData] = useState<CVEResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const search = async () => {

    if (!query.trim()) return;

    setLoading(true);
    setError("");
    setData(null);

    try {

      const res = await fetch(
        `http://localhost:3001/api/cve-search?query=${encodeURIComponent(query.trim())}`
      );

      const json = await res.json();

      if (json.error) {
        setError(json.error);
      } else {
        setData(json);
      }

    } catch {

      setError("CVE search failed. Make sure the server is running.");

    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") search();
  };

  const severityCounts = data?.results.reduce<Record<string, number>>((acc, r) => {
    acc[r.severity] = (acc[r.severity] ?? 0) + 1;
    return acc;
  }, {}) ?? {};

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">

      {/* Header */}
      <div className="flex items-center justify-between mb-2 shrink-0">
        <span className="text-xs font-medium text-emerald-400 uppercase tracking-wider">CVE Search</span>
        {data && (
          <span className="text-[10px] text-slate-500">{data.total.toLocaleString()} total results</span>
        )}
      </div>

      {/* Search bar */}
      <div className="flex gap-2 mb-3 shrink-0">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="CVE-2021-44228 or keyword (e.g. log4j)"
          className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs outline-none focus:border-emerald-500 transition font-mono placeholder:font-sans"
        />
        <button
          onClick={search}
          disabled={loading || !query.trim()}
          className="bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 px-3 rounded text-xs transition"
        >
          {loading ? "..." : "Search"}
        </button>
      </div>

      {/* Severity summary pills */}
      {data && data.results.length > 0 && (
        <div className="flex gap-1.5 mb-3 flex-wrap shrink-0">
          {(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const).map((s) =>
            severityCounts[s] ? (
              <span key={s} className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${SEVERITY_STYLES[s].badge}`}>
                {s} ×{severityCounts[s]}
              </span>
            ) : null
          )}
        </div>
      )}

      {/* Content area */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">

        {error && (
          <div className="bg-red-950/30 border border-red-800 rounded p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        {!data && !error && !loading && (
          <div className="text-center mt-8 space-y-2">
            <p className="text-slate-500 text-xs">Search NVD for CVEs by ID or keyword</p>
            <div className="flex flex-col gap-1 mt-3">
              {["CVE-2021-44228", "CVE-2024-3094", "log4j", "sql injection", "buffer overflow"].map((ex) => (
                <button
                  key={ex}
                  onClick={() => { setQuery(ex); }}
                  className="text-[10px] text-slate-600 hover:text-slate-400 font-mono transition"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center mt-8 gap-2">
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" />
            </div>
            <span className="text-xs text-slate-400">Querying NVD...</span>
          </div>
        )}

        {data?.results.length === 0 && (
          <p className="text-xs text-slate-500 text-center mt-8">No CVEs found for &ldquo;{data.query}&rdquo;</p>
        )}

        {data?.results.map((cve) => (
          <CVECard key={cve.id} cve={cve} />
        ))}

      </div>

    </div>
  );
}
