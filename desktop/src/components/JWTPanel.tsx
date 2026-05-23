import { useState } from "react";

interface JWTData {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  expired: boolean;
  expiresAt: string | null;
  issuedAt: string | null;
  warnings: string[];
}

function JsonBlock({ data }: { data: Record<string, unknown> }) {
  return (
    <pre className="bg-slate-900 rounded p-2.5 text-[11px] font-mono text-slate-300 whitespace-pre-wrap overflow-x-auto leading-relaxed">
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}

function decodeJWT(token: string): JWTData | null {
  try {
    const parts = token.trim().split(".");
    if (parts.length !== 3) return null;

    const decode = (s: string) => {
      const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(b64));
    };

    const header  = decode(parts[0]);
    const payload = decode(parts[1]);
    const signature = parts[2];

    const now    = Math.floor(Date.now() / 1000);
    const exp    = payload.exp as number | undefined;
    const iat    = payload.iat as number | undefined;
    const expired = exp !== undefined ? now > exp : false;

    const warnings: string[] = [];
    if ((header.alg as string)?.toLowerCase() === "none") warnings.push("Algorithm is 'none' — token has no signature (CVE-2015-9235)");
    if ((header.alg as string)?.startsWith("HS")) warnings.push("HMAC algorithm — secret-based signing, ensure secret is strong");
    if (!exp) warnings.push("No expiration (exp) claim — token never expires");
    if (!payload.iss) warnings.push("No issuer (iss) claim");
    if (!payload.aud) warnings.push("No audience (aud) claim");
    if (expired) warnings.push("Token is EXPIRED");

    return {
      header, payload, signature,
      expired,
      expiresAt: exp ? new Date(exp * 1000).toLocaleString() : null,
      issuedAt:  iat ? new Date(iat * 1000).toLocaleString() : null,
      warnings,
    };
  } catch { return null; }
}

export default function JWTPanel() {
  const [token, setToken] = useState("");
  const [result, setResult] = useState<JWTData | null>(null);
  const [error, setError] = useState("");

  const decode = () => {
    setError(""); setResult(null);
    if (!token.trim()) return;
    const r = decodeJWT(token);
    if (!r) setError("Invalid JWT format. Paste a valid token (header.payload.signature).");
    else setResult(r);
  };

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">
      <span className="text-xs font-medium text-pink-400 uppercase tracking-wider mb-2 shrink-0">JWT Decoder</span>

      <textarea value={token} onChange={e => setToken(e.target.value)}
        placeholder="Paste JWT token here..."
        rows={3}
        className="bg-slate-800 border border-slate-700 rounded px-3 py-2 text-[11px] outline-none resize-none focus:border-pink-500 transition mb-2 shrink-0 font-mono break-all" />

      <button onClick={decode} disabled={!token.trim()}
        className="bg-pink-700 hover:bg-pink-600 disabled:opacity-40 px-3 py-1.5 rounded text-xs transition mb-3 shrink-0">
        Decode
      </button>

      <div className="flex-1 overflow-y-auto space-y-3">
        {error && <p className="text-red-400 bg-red-950/30 p-2 rounded text-xs">{error}</p>}

        {!result && !error && (
          <p className="text-slate-500 text-center mt-4 text-[11px]">Decode JWT tokens client-side — header, payload, expiry, algorithm warnings</p>
        )}

        {result && (
          <>
            {/* Status bar */}
            <div className={`flex items-center gap-2 p-2 rounded text-xs ${result.expired ? "bg-red-950/40 border border-red-800" : "bg-green-950/40 border border-green-800"}`}>
              <span className={result.expired ? "text-red-400" : "text-green-400"}>
                {result.expired ? "✗ EXPIRED" : "✓ VALID"}
              </span>
              <span className="text-slate-500">·</span>
              <span className="font-mono text-[10px] text-slate-400">alg: {String(result.header.alg)}</span>
              {result.expiresAt && <span className="text-slate-500 text-[10px]">exp: {result.expiresAt}</span>}
              {result.issuedAt && <span className="text-slate-500 text-[10px]">iat: {result.issuedAt}</span>}
            </div>

            {/* Warnings */}
            {result.warnings.length > 0 && (
              <div className="space-y-1">
                {result.warnings.map((w, i) => (
                  <div key={i} className="flex gap-1.5 bg-yellow-950/30 border border-yellow-800 rounded p-2 text-[10px] text-yellow-300">
                    <span>⚠</span><span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div>
              <p className="text-[10px] text-slate-500 mb-1 uppercase tracking-wider">Header</p>
              <JsonBlock data={result.header} />
            </div>
            <div>
              <p className="text-[10px] text-slate-500 mb-1 uppercase tracking-wider">Payload</p>
              <JsonBlock data={result.payload} />
            </div>
            <div>
              <p className="text-[10px] text-slate-500 mb-1 uppercase tracking-wider">Signature</p>
              <p className="font-mono text-[10px] text-slate-500 bg-slate-900 rounded p-2 break-all">{result.signature}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
