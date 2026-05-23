import { useState } from "react";

type RecordType = "ALL" | "A" | "AAAA" | "MX" | "NS" | "TXT" | "CNAME" | "SOA" | "PTR" | "CAA" | "SRV";

interface SPF  { record: string; policy: string; includes: string[]; ip4: string[]; ip6: string[]; }
interface DMARC{ record: string; policy: string; spPolicy: string | null; pct: string; rua: string | null; }
interface DKIM { selector: string; value: string; }
interface DNSResult {
  domain: string;
  records: Record<string, unknown[]>;
  spf:   SPF   | null;
  dmarc: DMARC | null;
  dkim:  DKIM[];
}

const RECORD_TYPES: RecordType[] = ["ALL","A","AAAA","MX","NS","TXT","CNAME","SOA","PTR","CAA","SRV"];

const SPF_POLICY_STYLE: Record<string, string> = {
  "hardfail": "text-green-400", "softfail": "text-yellow-400",
  "neutral": "text-slate-400", "pass_all (dangerous!)": "text-red-400",
};
const DMARC_POLICY_STYLE: Record<string, string> = {
  "reject": "text-green-400", "quarantine": "text-yellow-400", "none": "text-red-400",
};

function RecordValue({ val }: { val: unknown }) {
  if (typeof val === "string" || typeof val === "number") {
    return <span className="font-mono text-[10px] text-slate-300 break-all">{String(val)}</span>;
  }
  if (typeof val === "object" && val !== null) {
    return (
      <span className="font-mono text-[10px] text-slate-300 break-all">
        {Object.entries(val as Record<string, unknown>)
          .map(([k, v]) => `${k}: ${v}`)
          .join(" | ")}
      </span>
    );
  }
  return null;
}

function Section({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div className="bg-slate-900 rounded-lg overflow-hidden">
      <div className={`px-3 py-1.5 border-b border-slate-800 text-[10px] font-semibold uppercase tracking-wider ${color}`}>{title}</div>
      <div className="divide-y divide-slate-800/50">{children}</div>
    </div>
  );
}

export default function DNSPanel() {
  const [domain, setDomain] = useState("");
  const [type, setType] = useState<RecordType>("ALL");
  const [result, setResult] = useState<DNSResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"records" | "email">("records");

  const lookup = async () => {
    if (!domain.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const r = await fetch(`http://localhost:3001/api/dns-lookup?host=${encodeURIComponent(domain.trim())}&type=${type}`);
      const d = await r.json();
      if (d.error) setError(d.error);
      else setResult(d);
    } catch { setError("Lookup failed. Server may be offline."); }
    finally { setLoading(false); }
  };

  const copy = (text: string) => navigator.clipboard.writeText(text);

  const totalRecords = result ? Object.values(result.records).reduce((s, v) => s + v.length, 0) : 0;

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">
      <span className="text-xs font-medium text-sky-400 uppercase tracking-wider mb-2 shrink-0">DNS Lookup</span>

      <div className="flex gap-2 mb-2 shrink-0">
        <input value={domain} onChange={e => setDomain(e.target.value)} onKeyDown={e => e.key === "Enter" && lookup()}
          placeholder="example.com"
          className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs font-mono outline-none focus:border-sky-500 transition" />
        <button onClick={lookup} disabled={loading || !domain.trim()}
          className="bg-sky-700 hover:bg-sky-600 disabled:opacity-40 px-3 rounded text-xs transition">
          {loading ? "..." : "Query"}
        </button>
      </div>

      {/* Record type selector */}
      <div className="flex gap-1 mb-3 flex-wrap shrink-0">
        {RECORD_TYPES.map(t => (
          <button key={t} onClick={() => setType(t)}
            className={`text-[10px] px-2 py-0.5 rounded transition border ${type === t ? "bg-sky-900/50 border-sky-700 text-sky-300" : "border-slate-700 text-slate-600 hover:text-slate-400"}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">
        {error && <p className="text-red-400 bg-red-950/30 p-2 rounded text-xs">{error}</p>}

        {!result && !error && !loading && (
          <p className="text-slate-500 text-[11px] text-center mt-4">
            Query A, AAAA, MX, NS, TXT, CNAME, SOA, PTR, CAA, SRV records + SPF/DMARC/DKIM analysis
          </p>
        )}

        {result && (
          <>
            {/* Tab bar */}
            <div className="flex gap-1 border-b border-slate-800 shrink-0">
              {(["records","email"] as const).map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className={`px-3 py-1.5 text-[10px] border-b-2 transition capitalize ${tab === t ? "text-white border-sky-500" : "text-slate-500 border-transparent hover:text-slate-300"}`}>
                  {t === "records" ? `DNS Records (${totalRecords})` : "Email Security"}
                </button>
              ))}
            </div>

            {/* DNS Records tab */}
            {tab === "records" && (
              <div className="space-y-2">
                {Object.entries(result.records).length === 0 && (
                  <p className="text-slate-500 text-[11px] text-center py-4">No records found</p>
                )}
                {Object.entries(result.records).map(([rtype, values]) => (
                  <Section key={rtype} title={rtype} color="text-sky-400">
                    {(values as unknown[]).map((v, i) => (
                      <div key={i} className="flex items-start justify-between gap-2 px-3 py-1.5 hover:bg-slate-800/40 group">
                        <RecordValue val={v} />
                        <button onClick={() => copy(typeof v === "string" ? v : JSON.stringify(v))}
                          className="text-[9px] text-slate-700 group-hover:text-slate-500 shrink-0 transition">copy</button>
                      </div>
                    ))}
                  </Section>
                ))}
              </div>
            )}

            {/* Email Security tab */}
            {tab === "email" && (
              <div className="space-y-3">

                {/* SPF */}
                <Section title="SPF Record" color="text-yellow-400">
                  {result.spf ? (
                    <>
                      <div className="px-3 py-2">
                        <p className="font-mono text-[10px] text-slate-300 break-all mb-2">{result.spf.record}</p>
                        <div className="grid grid-cols-2 gap-1 text-[10px]">
                          <span className="text-slate-500">Policy:</span>
                          <span className={`font-semibold ${SPF_POLICY_STYLE[result.spf.policy] ?? "text-slate-300"}`}>{result.spf.policy}</span>
                          {result.spf.includes.length > 0 && <>
                            <span className="text-slate-500">Includes:</span>
                            <span className="text-slate-300">{result.spf.includes.join(", ")}</span>
                          </>}
                          {result.spf.ip4.length > 0 && <>
                            <span className="text-slate-500">IPv4:</span>
                            <span className="font-mono text-slate-300">{result.spf.ip4.join(", ")}</span>
                          </>}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="px-3 py-2 text-[10px] text-red-400 flex gap-1.5 items-center">
                      <span>✗</span><span>No SPF record — domain vulnerable to email spoofing</span>
                    </div>
                  )}
                </Section>

                {/* DMARC */}
                <Section title="DMARC Record" color="text-orange-400">
                  {result.dmarc ? (
                    <div className="px-3 py-2">
                      <p className="font-mono text-[10px] text-slate-300 break-all mb-2">{result.dmarc.record}</p>
                      <div className="grid grid-cols-2 gap-1 text-[10px]">
                        <span className="text-slate-500">Policy:</span>
                        <span className={`font-semibold ${DMARC_POLICY_STYLE[result.dmarc.policy] ?? "text-slate-300"}`}>{result.dmarc.policy}</span>
                        <span className="text-slate-500">PCT:</span>
                        <span className="text-slate-300">{result.dmarc.pct}%</span>
                        {result.dmarc.spPolicy && <>
                          <span className="text-slate-500">Subdomain:</span>
                          <span className="text-slate-300">{result.dmarc.spPolicy}</span>
                        </>}
                        {result.dmarc.rua && <>
                          <span className="text-slate-500">Report URI:</span>
                          <span className="font-mono text-slate-400 break-all">{result.dmarc.rua}</span>
                        </>}
                      </div>
                    </div>
                  ) : (
                    <div className="px-3 py-2 text-[10px] text-red-400 flex gap-1.5 items-center">
                      <span>✗</span><span>No DMARC record — emails not enforced against spoofing</span>
                    </div>
                  )}
                </Section>

                {/* DKIM */}
                <Section title={`DKIM Keys (${result.dkim.length} found)`} color="text-purple-400">
                  {result.dkim.length === 0 ? (
                    <div className="px-3 py-2 text-[10px] text-slate-500">No DKIM selectors found (tried 8 common selectors)</div>
                  ) : (
                    result.dkim.map((d, i) => (
                      <div key={i} className="px-3 py-2">
                        <p className="text-[10px] font-semibold text-purple-300 mb-1">{d.selector}._domainkey</p>
                        <p className="font-mono text-[9px] text-slate-400 break-all">{d.value}</p>
                      </div>
                    ))
                  )}
                </Section>

                {/* Email security score */}
                <div className="bg-slate-900 rounded-lg p-3">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Email Security Score</p>
                  <div className="space-y-1.5">
                    {[
                      { label: "SPF configured",          pass: !!result.spf },
                      { label: "SPF strict (-all)",       pass: result.spf?.policy === "hardfail" },
                      { label: "DMARC configured",        pass: !!result.dmarc },
                      { label: "DMARC policy = reject",   pass: result.dmarc?.policy === "reject" },
                      { label: "DMARC reports enabled",   pass: !!result.dmarc?.rua },
                      { label: "DKIM key found",          pass: result.dkim.length > 0 },
                    ].map((c, i) => (
                      <div key={i} className={`flex items-center gap-2 text-[10px] ${c.pass ? "text-green-400" : "text-red-400"}`}>
                        <span>{c.pass ? "✓" : "✗"}</span><span>{c.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
