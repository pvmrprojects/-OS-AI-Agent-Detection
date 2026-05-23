import { useState } from "react";

interface CipherInfo { name: string; version: string; }
interface Warning { level: "critical" | "high" | "medium" | "low"; msg: string; }
interface SSLResult {
  host: string; port: number;
  protocol: string; cipher: CipherInfo;
  valid: boolean; daysLeft: number;
  isExpired: boolean; expiringSoon: boolean; isSelfSigned: boolean;
  subject: Record<string, string>;
  issuer:  Record<string, string>;
  validFrom: string; validTo: string;
  fingerprint: string | null; fingerprint256: string | null;
  serialNumber: string | null; bits: number | null;
  sans: string[];
  warnings: Warning[];
}

const WARN_STYLE: Record<string, string> = {
  critical: "bg-red-950/60 text-red-300 border-red-800",
  high:     "bg-orange-950/60 text-orange-300 border-orange-800",
  medium:   "bg-yellow-950/60 text-yellow-300 border-yellow-800",
  low:      "bg-slate-800 text-slate-400 border-slate-700",
};

function Row({ label, value, mono, highlight }: { label: string; value: string; mono?: boolean; highlight?: string }) {
  return (
    <div className="flex gap-2 py-1 border-b border-slate-800 last:border-0">
      <span className="text-[10px] text-slate-500 w-24 shrink-0">{label}</span>
      <span className={`text-[10px] break-all flex-1 ${mono ? "font-mono" : ""} ${highlight ?? "text-slate-300"}`}>{value}</span>
    </div>
  );
}

function ExpiryBar({ daysLeft, isExpired }: { daysLeft: number; isExpired: boolean }) {
  const MAX = 365;
  const pct = isExpired ? 0 : Math.min((daysLeft / MAX) * 100, 100);
  const color = isExpired ? "bg-red-500" : daysLeft <= 30 ? "bg-orange-500" : daysLeft <= 90 ? "bg-yellow-400" : "bg-green-500";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px]">
        <span className="text-slate-500">Expiry</span>
        <span className={isExpired ? "text-red-400 font-semibold" : daysLeft <= 30 ? "text-orange-400 font-semibold" : "text-green-400"}>
          {isExpired ? `Expired ${Math.abs(daysLeft)}d ago` : `${daysLeft} days remaining`}
        </span>
      </div>
      <div className="bg-slate-800 rounded-full h-1.5 overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function SSLPanel() {
  const [host, setHost] = useState("");
  const [port, setPort] = useState("443");
  const [result, setResult] = useState<SSLResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSANs, setShowSANs] = useState(false);

  const check = async () => {
    if (!host.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const r = await fetch(`http://localhost:3001/api/ssl-check?host=${encodeURIComponent(host.trim())}&port=${port}`);
      const d = await r.json();
      if (d.error) setError(d.error);
      else setResult(d);
    } catch { setError("Check failed. Server may be offline."); }
    finally { setLoading(false); }
  };

  const grade = (r: SSLResult): { g: string; color: string } => {
    if (r.isExpired || r.warnings.some(w => w.level === "critical")) return { g: "F", color: "text-red-400" };
    if (r.warnings.some(w => w.level === "high")) return { g: "C", color: "text-orange-400" };
    if (r.warnings.some(w => w.level === "medium")) return { g: "B", color: "text-yellow-400" };
    return { g: "A", color: "text-green-400" };
  };

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">
      <span className="text-xs font-medium text-emerald-400 uppercase tracking-wider mb-2 shrink-0">SSL / TLS Inspector</span>

      <div className="flex gap-2 mb-3 shrink-0">
        <input value={host} onChange={e => setHost(e.target.value)} onKeyDown={e => e.key === "Enter" && check()}
          placeholder="example.com"
          className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs font-mono outline-none focus:border-emerald-500 transition" />
        <input value={port} onChange={e => setPort(e.target.value)}
          className="w-14 bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-xs font-mono outline-none focus:border-emerald-500 transition text-center"
          placeholder="443" />
        <button onClick={check} disabled={loading || !host.trim()}
          className="bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 px-3 rounded text-xs transition">
          {loading ? "..." : "Check"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">
        {error && <p className="text-red-400 bg-red-950/30 p-2 rounded text-xs">{error}</p>}

        {!result && !error && !loading && (
          <div className="text-center mt-4 space-y-1">
            <p className="text-slate-500 text-[11px]">Inspect TLS certificates — validity, expiry, cipher suite, SANs, and security warnings</p>
            <p className="text-slate-600 text-[10px]">Works on any HTTPS-enabled host including self-signed certs</p>
          </div>
        )}

        {result && (() => {
          const { g, color } = grade(result);
          return (
            <>
              {/* Header card */}
              <div className="bg-slate-900 rounded-lg p-3 flex items-start gap-3">
                <div className="text-center">
                  <div className={`text-4xl font-black leading-none ${color}`}>{g}</div>
                  <div className="text-[9px] text-slate-600 mt-0.5">Grade</div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold text-sm truncate">{result.host}</p>
                  <p className="text-[10px] text-slate-400">{result.protocol} · {result.cipher?.name}</p>
                  <p className="text-[10px] text-slate-500">{result.bits ? `${result.bits}-bit key` : ""} {result.isSelfSigned ? "· Self-Signed" : ""}</p>
                </div>
                <div className={`text-xs font-semibold px-2 py-0.5 rounded border ${result.valid && !result.isExpired ? "text-green-400 bg-green-950/40 border-green-800" : "text-red-400 bg-red-950/40 border-red-800"}`}>
                  {result.isExpired ? "EXPIRED" : "VALID"}
                </div>
              </div>

              {/* Expiry bar */}
              <div className="bg-slate-900 rounded-lg p-3">
                <ExpiryBar daysLeft={result.daysLeft} isExpired={result.isExpired} />
                <div className="mt-2 grid grid-cols-2 gap-1 text-[10px]">
                  <div><span className="text-slate-500">Not Before: </span><span className="text-slate-300">{new Date(result.validFrom).toLocaleDateString()}</span></div>
                  <div><span className="text-slate-500">Not After: </span><span className="text-slate-300">{new Date(result.validTo).toLocaleDateString()}</span></div>
                </div>
              </div>

              {/* Warnings */}
              {result.warnings.length > 0 && (
                <div className="space-y-1">
                  {result.warnings.map((w, i) => (
                    <div key={i} className={`border rounded p-2 flex gap-2 text-[10px] items-start ${WARN_STYLE[w.level]}`}>
                      <span className="font-bold uppercase shrink-0">{w.level}</span>
                      <span>{w.msg}</span>
                    </div>
                  ))}
                </div>
              )}

              {result.warnings.length === 0 && (
                <div className="bg-green-950/30 border border-green-800 rounded p-2 text-[10px] text-green-300 text-center">
                  ✓ No security issues detected
                </div>
              )}

              {/* Subject & Issuer */}
              <div className="bg-slate-900 rounded-lg p-3 space-y-0">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">Certificate Details</p>
                <Row label="Subject CN"  value={result.subject?.CN || "—"} />
                <Row label="Subject O"   value={result.subject?.O  || "—"} />
                <Row label="Issuer CN"   value={result.issuer?.CN  || "—"} />
                <Row label="Issuer O"    value={result.issuer?.O   || "—"} />
                <Row label="Serial"      value={result.serialNumber || "—"} mono />
                <Row label="Key Size"    value={result.bits ? `${result.bits} bits` : "—"} />
              </div>

              {/* Protocol & Cipher */}
              <div className="bg-slate-900 rounded-lg p-3 space-y-0">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">Connection</p>
                <Row label="Protocol"  value={result.protocol}         highlight={["TLSv1","TLSv1.1"].includes(result.protocol) ? "text-red-400" : "text-green-400"} />
                <Row label="Cipher"    value={result.cipher?.name || "—"} mono />
                <Row label="TLS Ver."  value={result.cipher?.version || "—"} />
              </div>

              {/* Fingerprints */}
              <div className="bg-slate-900 rounded-lg p-3 space-y-0">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">Fingerprints</p>
                {result.fingerprint    && <Row label="SHA-1"   value={result.fingerprint}    mono />}
                {result.fingerprint256 && <Row label="SHA-256" value={result.fingerprint256} mono />}
              </div>

              {/* SANs */}
              {result.sans.length > 0 && (
                <div className="bg-slate-900 rounded-lg overflow-hidden">
                  <button onClick={() => setShowSANs(s => !s)}
                    className="w-full flex items-center justify-between px-3 py-2 text-[10px] text-slate-400 hover:text-white transition">
                    <span className="uppercase tracking-wider text-slate-500">Subject Alt Names</span>
                    <span>{result.sans.length} domains {showSANs ? "▲" : "▼"}</span>
                  </button>
                  {showSANs && (
                    <div className="divide-y divide-slate-800/50 border-t border-slate-800">
                      {result.sans.map((s, i) => (
                        <div key={i} className="px-3 py-1 font-mono text-[10px] text-cyan-300 hover:bg-slate-800/40">{s}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* External links */}
              <div className="grid grid-cols-2 gap-2">
                <a href={`https://www.ssllabs.com/ssltest/analyze.html?d=${result.host}`} target="_blank" rel="noreferrer"
                  className="flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded p-2 text-[10px] text-slate-300 transition">
                  SSL Labs ↗
                </a>
                <a href={`https://crt.sh/?q=${result.host}`} target="_blank" rel="noreferrer"
                  className="flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded p-2 text-[10px] text-slate-300 transition">
                  crt.sh ↗
                </a>
              </div>
            </>
          );
        })()}
      </div>
    </div>
  );
}
