import { useState } from "react";

interface GeoResult {
  query: string; country: string; countryCode: string;
  regionName: string; city: string; zip: string;
  lat: number; lon: number; timezone: string;
  isp: string; org: string; as: string; asname: string;
  mobile: boolean; proxy: boolean; hosting: boolean;
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex gap-2 py-1 border-b border-slate-800 last:border-0">
      <span className="text-slate-500 w-28 shrink-0 text-[11px]">{label}</span>
      <span className={`text-[11px] font-mono ${highlight ? "text-yellow-300 font-semibold" : "text-slate-300"}`}>{value}</span>
    </div>
  );
}

export default function IPGeoPanel() {
  const [ip, setIp] = useState("");
  const [result, setResult] = useState<GeoResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const lookup = async () => {
    if (!ip.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const r = await fetch(`http://localhost:3001/api/ip-geo?ip=${encodeURIComponent(ip.trim())}`);
      const d = await r.json();
      if (d.error) setError(d.error);
      else setResult(d);
    } catch { setError("Lookup failed. Server may be offline."); }
    finally { setLoading(false); }
  };

  const flag = result?.countryCode
    ? String.fromCodePoint(...[...result.countryCode.toUpperCase()].map(c => 0x1F1E6 + c.charCodeAt(0) - 65))
    : "";

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">
      <span className="text-xs font-medium text-sky-400 uppercase tracking-wider mb-2 shrink-0">IP Geolocation</span>

      <div className="flex gap-2 mb-3 shrink-0">
        <input value={ip} onChange={e => setIp(e.target.value)} onKeyDown={e => e.key === "Enter" && lookup()}
          placeholder="IPv4 or IPv6 address"
          className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs outline-none focus:border-sky-500 transition font-mono" />
        <button onClick={lookup} disabled={loading || !ip.trim()}
          className="bg-sky-700 hover:bg-sky-600 disabled:opacity-40 px-3 rounded text-xs transition">
          {loading ? "..." : "Lookup"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto text-xs space-y-3">
        {error && <p className="text-red-400 bg-red-950/30 p-2 rounded">{error}</p>}

        {!result && !error && !loading && (
          <p className="text-slate-500 text-center mt-6 text-[11px]">Enter a public IP address to geolocate</p>
        )}

        {result && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 bg-slate-900 rounded-lg p-3">
              <span className="text-3xl">{flag}</span>
              <div>
                <p className="text-white font-semibold">{result.city}, {result.regionName}</p>
                <p className="text-slate-400 text-[11px]">{result.country} · {result.timezone}</p>
              </div>
              <div className="ml-auto flex gap-1">
                {result.proxy && <span className="bg-yellow-900/60 text-yellow-300 border border-yellow-700 text-[10px] px-1.5 py-0.5 rounded">PROXY</span>}
                {result.hosting && <span className="bg-blue-900/60 text-blue-300 border border-blue-700 text-[10px] px-1.5 py-0.5 rounded">HOSTING</span>}
                {result.mobile && <span className="bg-purple-900/60 text-purple-300 border border-purple-700 text-[10px] px-1.5 py-0.5 rounded">MOBILE</span>}
              </div>
            </div>

            <div className="bg-slate-900 rounded-lg p-3 space-y-0">
              <Row label="IP Address" value={result.query} highlight />
              <Row label="ISP" value={result.isp} />
              <Row label="Organization" value={result.org} />
              <Row label="AS Number" value={result.as} />
              <Row label="AS Name" value={result.asname} />
              <Row label="Coordinates" value={`${result.lat}, ${result.lon}`} />
              <Row label="ZIP / Postal" value={result.zip || "—"} />
            </div>

            <a href={`https://www.google.com/maps?q=${result.lat},${result.lon}`} target="_blank" rel="noreferrer"
              className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg p-2 text-[11px] text-slate-300 transition">
              View on Google Maps ↗
            </a>

            <a href={`https://www.shodan.io/host/${result.query}`} target="_blank" rel="noreferrer"
              className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg p-2 text-[11px] text-slate-300 transition">
              Search on Shodan ↗
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
