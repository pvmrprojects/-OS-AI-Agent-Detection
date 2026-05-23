import { useState } from "react";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";

interface HeaderPair { key: string; value: string; enabled: boolean; }
interface Response {
  status: number; statusText: string; elapsed: number;
  headers: Record<string, string>; body: string;
  bodyLength: number; truncated: boolean;
}

const METHOD_COLORS: Record<Method, string> = {
  GET:     "text-green-400 bg-green-950/40 border-green-800",
  POST:    "text-yellow-400 bg-yellow-950/40 border-yellow-800",
  PUT:     "text-blue-400 bg-blue-950/40 border-blue-800",
  PATCH:   "text-purple-400 bg-purple-950/40 border-purple-800",
  DELETE:  "text-red-400 bg-red-950/40 border-red-800",
  HEAD:    "text-cyan-400 bg-cyan-950/40 border-cyan-800",
  OPTIONS: "text-slate-400 bg-slate-800 border-slate-600",
};

const STATUS_COLOR = (s: number) =>
  s < 200 ? "text-slate-400" : s < 300 ? "text-green-400" : s < 400 ? "text-blue-400" : s < 500 ? "text-yellow-400" : "text-red-400";

const PRESETS = [
  { name: "GET JSON API", method: "GET" as Method, url: "https://httpbin.org/get", headers: [{ key: "Accept", value: "application/json", enabled: true }], body: "" },
  { name: "POST JSON",    method: "POST" as Method, url: "https://httpbin.org/post", headers: [{ key: "Content-Type", value: "application/json", enabled: true }], body: '{"key":"value"}' },
  { name: "Auth Bearer",  method: "GET" as Method, url: "https://httpbin.org/bearer", headers: [{ key: "Authorization", value: "Bearer YOUR_TOKEN", enabled: true }], body: "" },
];

export default function HTTPRequestPanel() {
  const [url, setUrl]           = useState("https://httpbin.org/get");
  const [method, setMethod]     = useState<Method>("GET");
  const [headers, setHeaders]   = useState<HeaderPair[]>([
    { key: "Accept", value: "application/json", enabled: true },
    { key: "", value: "", enabled: true },
  ]);
  const [body, setBody]         = useState("");
  const [followRedirects, setFollowRedirects] = useState(true);
  const [response, setResponse] = useState<Response | null>(null);
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [resTab, setResTab]     = useState<"body" | "headers">("body");
  const [history, setHistory]   = useState<{ method: Method; url: string; status: number }[]>([]);

  const addHeader = () => setHeaders(h => [...h, { key: "", value: "", enabled: true }]);
  const removeHeader = (i: number) => setHeaders(h => h.filter((_, j) => j !== i));
  const updateHeader = (i: number, field: keyof HeaderPair, val: string | boolean) =>
    setHeaders(h => h.map((r, j) => j === i ? { ...r, [field]: val } : r));

  const send = async () => {
    if (!url.trim()) return;
    setLoading(true); setError(""); setResponse(null);
    try {
      const hdrs: Record<string, string> = {};
      headers.filter(h => h.enabled && h.key.trim()).forEach(h => { hdrs[h.key.trim()] = h.value; });

      const r = await fetch("http://localhost:3001/api/http-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), method, headers: hdrs, body: body || undefined, followRedirects }),
      });
      const d = await r.json();
      if (d.error) { setError(d.error); }
      else {
        setResponse(d);
        setHistory(prev => [{ method, url: url.trim(), status: d.status }, ...prev.slice(0, 9)]);
      }
    } catch { setError("Request failed. Server may be offline."); }
    finally { setLoading(false); }
  };

  const loadPreset = (p: typeof PRESETS[0]) => {
    setMethod(p.method); setUrl(p.url);
    setHeaders([...p.headers, { key: "", value: "", enabled: true }]);
    setBody(p.body);
  };

  const needsBody = ["POST","PUT","PATCH"].includes(method);

  return (
    <div className="flex flex-col h-full bg-slate-950">

      {/* URL + Method bar */}
      <div className="p-3 border-b border-slate-800 shrink-0 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-indigo-400 uppercase tracking-wider">HTTP Request Builder</span>
          <div className="flex gap-1">
            {PRESETS.map(p => (
              <button key={p.name} onClick={() => loadPreset(p)}
                className="text-[9px] text-slate-500 hover:text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-1.5 py-0.5 rounded transition">
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <select value={method} onChange={e => setMethod(e.target.value as Method)}
            className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-xs font-semibold outline-none cursor-pointer focus:border-indigo-500 w-24">
            {(["GET","POST","PUT","PATCH","DELETE","HEAD","OPTIONS"] as Method[]).map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <input value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && send()}
            placeholder="https://target.com/api/endpoint"
            className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs font-mono outline-none focus:border-indigo-500 transition" />
          <button onClick={send} disabled={loading || !url.trim()}
            className="bg-indigo-700 hover:bg-indigo-600 disabled:opacity-40 px-4 rounded text-xs font-semibold transition">
            {loading ? "..." : "Send"}
          </button>
        </div>

        <label className="flex items-center gap-1.5 text-[10px] text-slate-500 cursor-pointer">
          <input type="checkbox" checked={followRedirects} onChange={e => setFollowRedirects(e.target.checked)} className="accent-indigo-500" />
          Follow redirects
        </label>
      </div>

      {/* Request headers */}
      <div className="px-3 pt-2 pb-1 border-b border-slate-800 shrink-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider">Headers</span>
          <button onClick={addHeader} className="text-[10px] text-indigo-400 hover:text-indigo-300 transition">+ Add</button>
        </div>
        <div className="space-y-1 max-h-28 overflow-y-auto">
          {headers.map((h, i) => (
            <div key={i} className="flex gap-1.5 items-center">
              <input type="checkbox" checked={h.enabled} onChange={e => updateHeader(i, "enabled", e.target.checked)} className="accent-indigo-500 shrink-0" />
              <input value={h.key} onChange={e => updateHeader(i, "key", e.target.value)}
                placeholder="Header-Name"
                className="w-32 bg-slate-800 border border-slate-700 rounded px-2 py-0.5 text-[10px] font-mono outline-none focus:border-indigo-500 transition" />
              <input value={h.value} onChange={e => updateHeader(i, "value", e.target.value)}
                placeholder="value"
                className="flex-1 bg-slate-800 border border-slate-700 rounded px-2 py-0.5 text-[10px] font-mono outline-none focus:border-indigo-500 transition" />
              <button onClick={() => removeHeader(i)} className="text-slate-600 hover:text-red-400 transition text-[10px]">×</button>
            </div>
          ))}
        </div>
      </div>

      {/* Body (only for POST/PUT/PATCH) */}
      {needsBody && (
        <div className="px-3 pt-2 pb-1 border-b border-slate-800 shrink-0">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Body</span>
          <textarea value={body} onChange={e => setBody(e.target.value)}
            rows={3}
            placeholder='{"key": "value"}'
            className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-[10px] font-mono outline-none resize-none focus:border-indigo-500 transition" />
        </div>
      )}

      {/* Response */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {error && <p className="text-red-400 bg-red-950/30 p-2 text-xs mx-3 mt-2 rounded">{error}</p>}

        {!response && !error && !loading && (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
            <p className="text-slate-500 text-[11px]">Send HTTP requests with custom headers, body, and method</p>
            <p className="text-slate-600 text-[10px] mt-1">Proxied through backend — no CORS restrictions</p>
            {history.length > 0 && (
              <div className="mt-4 w-full">
                <p className="text-[10px] text-slate-600 uppercase tracking-wider mb-1 text-left">Recent</p>
                {history.map((h, i) => (
                  <button key={i} onClick={() => setUrl(h.url)}
                    className="w-full flex items-center gap-2 px-2 py-1 hover:bg-slate-800 rounded text-left transition">
                    <span className={`text-[9px] font-bold px-1 py-0.5 rounded border ${METHOD_COLORS[h.method]}`}>{h.method}</span>
                    <span className="font-mono text-[10px] text-slate-400 truncate flex-1">{h.url}</span>
                    <span className={`text-[9px] font-semibold ${STATUS_COLOR(h.status)}`}>{h.status}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {response && (
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Response status bar */}
            <div className="flex items-center gap-3 px-3 py-2 border-b border-slate-800 bg-slate-900 shrink-0">
              <span className={`text-lg font-bold ${STATUS_COLOR(response.status)}`}>{response.status}</span>
              <span className="text-[10px] text-slate-400">{response.statusText}</span>
              <span className="text-[10px] text-slate-600 ml-auto">{response.elapsed}ms</span>
              <span className="text-[10px] text-slate-600">{(response.bodyLength / 1024).toFixed(1)}KB</span>
            </div>

            {/* Response tabs */}
            <div className="flex border-b border-slate-800 shrink-0">
              {(["body","headers"] as const).map(t => (
                <button key={t} onClick={() => setResTab(t)}
                  className={`px-3 py-1.5 text-[10px] capitalize border-b-2 transition ${resTab === t ? "text-white border-indigo-500" : "text-slate-500 border-transparent hover:text-slate-300"}`}>
                  {t === "headers" ? `Headers (${Object.keys(response.headers).length})` : "Body"}
                </button>
              ))}
            </div>

            {/* Body */}
            {resTab === "body" && (
              <div className="flex-1 overflow-auto relative">
                {response.truncated && (
                  <div className="bg-yellow-950/40 border-b border-yellow-800 px-3 py-1 text-[10px] text-yellow-300">
                    Response truncated at 50KB (total: {(response.bodyLength / 1024).toFixed(1)}KB)
                  </div>
                )}
                <pre className="text-[10px] font-mono text-slate-300 p-3 whitespace-pre-wrap break-all leading-relaxed">{response.body}</pre>
              </div>
            )}

            {/* Headers */}
            {resTab === "headers" && (
              <div className="flex-1 overflow-auto divide-y divide-slate-800/50">
                {Object.entries(response.headers).map(([k, v]) => (
                  <div key={k} className="flex gap-2 px-3 py-1.5 hover:bg-slate-800/40 group">
                    <span className="text-[10px] font-semibold text-indigo-300 w-40 shrink-0 truncate">{k}</span>
                    <span className="text-[10px] font-mono text-slate-400 flex-1 break-all">{v}</span>
                    <button onClick={() => navigator.clipboard.writeText(v)}
                      className="text-[9px] text-slate-700 group-hover:text-slate-500 shrink-0 transition">copy</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
