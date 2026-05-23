import { useState } from "react";

interface HashResult {
  input: string; length: number;
  md5: string; sha1: string; sha256: string; sha384: string; sha512: string;
}

function HashRow({ algo, value }: { algo: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="bg-slate-900 rounded-lg p-2.5 space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{algo}</span>
        <button onClick={copy} className="text-[10px] text-slate-500 hover:text-slate-300 transition">
          {copied ? "✓ Copied" : "Copy"}
        </button>
      </div>
      <p className="font-mono text-[10px] text-green-300 break-all leading-relaxed">{value}</p>
    </div>
  );
}

export default function HashPanel() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<HashResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const compute = async () => {
    if (!input.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const r = await fetch("http://localhost:3001/api/compute-hash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
      });
      const d = await r.json();
      if (d.error) setError(d.error);
      else setResult(d);
    } catch { setError("Hash computation failed. Server may be offline."); }
    finally { setLoading(false); }
  };

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">
      <span className="text-xs font-medium text-amber-400 uppercase tracking-wider mb-2 shrink-0">Hash Calculator</span>

      <textarea value={input} onChange={e => setInput(e.target.value)}
        placeholder="Enter text or paste a value to hash..."
        rows={3}
        className="bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs outline-none resize-none focus:border-amber-500 transition mb-2 shrink-0 font-mono" />

      <button onClick={compute} disabled={loading || !input.trim()}
        className="bg-amber-700 hover:bg-amber-600 disabled:opacity-40 px-3 py-1.5 rounded text-xs transition mb-3 shrink-0">
        {loading ? "Computing..." : "Compute Hashes"}
      </button>

      <div className="flex-1 overflow-y-auto space-y-2">
        {error && <p className="text-red-400 bg-red-950/30 p-2 rounded text-xs">{error}</p>}

        {!result && !error && !loading && (
          <p className="text-slate-500 text-center mt-4 text-[11px]">Computes MD5, SHA-1, SHA-256, SHA-384, SHA-512 simultaneously</p>
        )}

        {result && (
          <>
            <div className="flex items-center gap-2 text-[10px] text-slate-500 mb-1">
              <span>{result.length} characters</span>
              <span>·</span>
              <a href={`https://www.virustotal.com/gui/file/${result.sha256}`} target="_blank" rel="noreferrer"
                className="text-blue-400 hover:text-blue-300 transition">
                Check SHA-256 on VirusTotal ↗
              </a>
            </div>
            <HashRow algo="MD5" value={result.md5} />
            <HashRow algo="SHA-1" value={result.sha1} />
            <HashRow algo="SHA-256" value={result.sha256} />
            <HashRow algo="SHA-384" value={result.sha384} />
            <HashRow algo="SHA-512" value={result.sha512} />
          </>
        )}
      </div>
    </div>
  );
}
