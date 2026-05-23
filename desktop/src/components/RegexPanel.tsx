import { useState, useMemo } from "react";

const EXAMPLES = [
  { label: "IPv4",        pattern: r => r || String.raw`\b(?:\d{1,3}\.){3}\d{1,3}\b`,              test: "Server IP: 192.168.1.1 and 10.0.0.1" },
  { label: "Email",       pattern: r => r || String.raw`[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}`, test: "Contact: user@example.com or admin@corp.org" },
  { label: "URL",         pattern: r => r || String.raw`https?://[^\s/$.?#][^\s]*`,                test: "Visit https://example.com or http://test.org/path" },
  { label: "MD5",         pattern: r => r || String.raw`\b[a-fA-F0-9]{32}\b`,                     test: "Hash: d41d8cd98f00b204e9800998ecf8427e" },
  { label: "CVE",         pattern: r => r || String.raw`CVE-\d{4}-\d{4,7}`,                       test: "Vulnerability: CVE-2021-44228 and CVE-2024-3094" },
  { label: "SQL Inject",  pattern: r => r || String.raw`(?:'|--|;|\/\*|\*\/|xp_|UNION|SELECT|INSERT|DROP|ALTER)/i`, test: "' OR 1=1; DROP TABLE users; --" },
];

export default function RegexPanel() {
  const [pattern, setPattern] = useState("");
  const [flags, setFlags] = useState({ g: true, i: false, m: false });
  const [testStr, setTestStr] = useState("");
  const [error, setError] = useState("");

  const flagStr = Object.entries(flags).filter(([,v]) => v).map(([k]) => k).join("");

  const { matches, highlighted } = useMemo(() => {
    if (!pattern || !testStr) return { matches: [], highlighted: null };
    setError("");
    try {
      const re = new RegExp(pattern, flagStr || "g");
      const m: RegExpExecArray[] = [];
      if (flags.g) {
        let match;
        re.lastIndex = 0;
        while ((match = re.exec(testStr)) !== null) {
          m.push(match);
          if (match.index === re.lastIndex) { re.lastIndex++; }
        }
      } else {
        const match = re.exec(testStr);
        if (match) m.push(match);
      }
      return { matches: m, highlighted: testStr };
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Invalid regex");
      return { matches: [], highlighted: null };
    }
  }, [pattern, flagStr, testStr, flags.g]);

  const hl = useMemo(() => {
    if (!highlighted || matches.length === 0 || !pattern) return testStr;
    try {
      const re = new RegExp(pattern, "g" + (flags.i ? "i" : "") + (flags.m ? "m" : ""));
      return testStr.replace(re, (m) => `<mark class="bg-yellow-400/30 text-yellow-200 rounded px-0.5">${m}</mark>`);
    } catch { return testStr; }
  }, [testStr, pattern, flags.i, flags.m, matches.length, highlighted]);

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">
      <span className="text-xs font-medium text-indigo-400 uppercase tracking-wider mb-2 shrink-0">Regex Tester</span>

      {/* Pattern input */}
      <div className="flex gap-2 mb-2 shrink-0">
        <span className="text-slate-500 font-mono text-xs self-center">/</span>
        <input value={pattern} onChange={e => setPattern(e.target.value)}
          placeholder="Pattern..."
          className={`flex-1 bg-slate-800 border rounded px-3 py-1.5 text-xs outline-none transition font-mono ${error ? "border-red-600 focus:border-red-500" : "border-slate-700 focus:border-indigo-500"}`} />
        <span className="text-slate-500 font-mono text-xs self-center">/{flagStr}</span>
      </div>

      {/* Flags */}
      <div className="flex gap-3 mb-2 shrink-0">
        {(["g", "i", "m"] as const).map(f => (
          <label key={f} className="flex items-center gap-1 text-[11px] cursor-pointer select-none text-slate-400">
            <input type="checkbox" checked={flags[f]} onChange={e => setFlags(prev => ({ ...prev, [f]: e.target.checked }))} className="accent-indigo-500" />
            <span className="font-mono">{f}</span>
            <span className="text-slate-600">({f === "g" ? "global" : f === "i" ? "case-insensitive" : "multiline"})</span>
          </label>
        ))}
      </div>

      {/* Test string */}
      <textarea value={testStr} onChange={e => setTestStr(e.target.value)}
        placeholder="Test string..."
        rows={3}
        className="bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs outline-none resize-none focus:border-indigo-500 transition mb-2 shrink-0 font-mono" />

      {error && <p className="text-red-400 text-[10px] mb-2 shrink-0">{error}</p>}

      {/* Match count */}
      {pattern && testStr && !error && (
        <div className="flex items-center gap-2 mb-2 shrink-0">
          <span className={`text-xs font-semibold ${matches.length > 0 ? "text-green-400" : "text-slate-500"}`}>
            {matches.length} match{matches.length !== 1 ? "es" : ""}
          </span>
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-2">
        {/* Highlighted result */}
        {matches.length > 0 && (
          <div className="bg-slate-900 rounded-lg p-2.5">
            <p className="text-[10px] text-slate-500 mb-1.5 uppercase tracking-wider">Matches Highlighted</p>
            <p className="text-xs font-mono leading-relaxed whitespace-pre-wrap break-all"
              dangerouslySetInnerHTML={{ __html: hl }} />
          </div>
        )}

        {/* Individual matches */}
        {matches.length > 0 && (
          <div className="bg-slate-900 rounded-lg overflow-hidden">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider px-3 py-1.5 border-b border-slate-800">Capture Groups</p>
            {matches.slice(0, 50).map((m, i) => (
              <div key={i} className="px-3 py-1.5 border-b border-slate-800/50 last:border-0 flex gap-3 items-start">
                <span className="text-[10px] text-slate-600 w-5 shrink-0">#{i + 1}</span>
                <span className="font-mono text-[10px] text-yellow-300">{m[0]}</span>
                <span className="text-[10px] text-slate-600 ml-auto">@{m.index}</span>
              </div>
            ))}
            {matches.length > 50 && <p className="text-[10px] text-slate-600 px-3 py-1.5">+{matches.length - 50} more</p>}
          </div>
        )}

        {/* Examples */}
        {!pattern && (
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">Quick Examples</p>
            <div className="grid grid-cols-2 gap-1">
              {EXAMPLES.map(ex => (
                <button key={ex.label} onClick={() => { setPattern(ex.pattern("")); setTestStr(ex.test); }}
                  className="text-[10px] bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded px-2 py-1.5 text-slate-400 text-left transition">
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
