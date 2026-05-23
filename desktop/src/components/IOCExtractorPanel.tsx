import { useState, useMemo } from "react";

interface IOCGroup { type: string; color: string; items: string[]; }

const PATTERNS = [
  { type: "IPv4 Address",  color: "text-blue-300",   re: /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g },
  { type: "IPv6 Address",  color: "text-sky-300",    re: /\b(?:[0-9a-fA-F]{1,4}:){2,7}[0-9a-fA-F]{1,4}\b/g },
  { type: "URL",           color: "text-cyan-300",   re: /https?:\/\/[^\s"'<>,]+/g },
  { type: "Email",         color: "text-purple-300", re: /\b[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}\b/g },
  { type: "MD5 Hash",      color: "text-green-300",  re: /\b[a-fA-F0-9]{32}\b/g },
  { type: "SHA1 Hash",     color: "text-lime-300",   re: /\b[a-fA-F0-9]{40}\b/g },
  { type: "SHA256 Hash",   color: "text-emerald-300",re: /\b[a-fA-F0-9]{64}\b/g },
  { type: "CVE ID",        color: "text-orange-300", re: /CVE-\d{4}-\d{4,7}/gi },
  { type: "Domain",        color: "text-yellow-300", re: /\b(?:[a-zA-Z0-9](?:[a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.)+(?:com|net|org|io|gov|edu|mil|int|co|uk|de|fr|ru|cn|br|au|in|jp|info|biz|xyz|onion|tk|ml|ga|cf)\b/gi },
  { type: "Bitcoin Address", color: "text-amber-300", re: /\b[13][a-km-zA-HJ-NP-Z1-9]{25,34}\b/g },
];

function defang(ioc: string, type: string): string {
  if (type.includes("URL")) return ioc.replace(/^https?:\/\//, "hxxp://").replace(/\./g, "[.]");
  if (type.includes("IPv4") || type.includes("Domain")) return ioc.replace(/\./g, "[.]");
  return ioc;
}

export default function IOCExtractorPanel() {
  const [text, setText] = useState("");
  const [showDefanged, setShowDefanged] = useState(false);
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const groups: IOCGroup[] = useMemo(() => {
    if (!text.trim()) return [];
    return PATTERNS.map(({ type, color, re }) => {
      const matches = [...new Set(Array.from(text.matchAll(re), m => m[0]))];
      return { type, color, items: matches };
    }).filter(g => g.items.length > 0);
  }, [text]);

  const total = groups.reduce((s, g) => s + g.items.length, 0);

  const copyGroup = (g: IOCGroup) => {
    const items = showDefanged ? g.items.map(i => defang(i, g.type)) : g.items;
    navigator.clipboard.writeText(items.join("\n"));
    setCopiedType(g.type);
    setTimeout(() => setCopiedType(null), 1500);
  };

  const copyAll = () => {
    const lines = groups.flatMap(g => [
      `# ${g.type}`,
      ...(showDefanged ? g.items.map(i => defang(i, g.type)) : g.items),
      "",
    ]);
    navigator.clipboard.writeText(lines.join("\n"));
  };

  const exportCSV = () => {
    const rows = ["Type,IOC"];
    groups.forEach(g => g.items.forEach(i => rows.push(`${g.type},"${showDefanged ? defang(i, g.type) : i}"`)));
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "iocs.csv"; a.click();
  };

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">

      <div className="flex items-center justify-between mb-2 shrink-0">
        <span className="text-xs font-medium text-yellow-400 uppercase tracking-wider">IOC Extractor</span>
        {total > 0 && (
          <div className="flex gap-1">
            <button onClick={copyAll} className="text-[10px] bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-0.5 rounded transition text-slate-300">Copy All</button>
            <button onClick={exportCSV} className="text-[10px] bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-0.5 rounded transition text-slate-300">CSV</button>
          </div>
        )}
      </div>

      <textarea value={text} onChange={e => setText(e.target.value)}
        placeholder="Paste threat report, log file, email, PCAP summary, or any text containing IOCs..."
        rows={5}
        className="bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs outline-none resize-none focus:border-yellow-500 transition mb-2 shrink-0 font-mono" />

      {total > 0 && (
        <div className="flex items-center gap-3 mb-2 shrink-0">
          <span className="text-[11px] text-slate-400">Found <span className="text-white font-semibold">{total}</span> IOCs across <span className="text-white font-semibold">{groups.length}</span> types</span>
          <label className="flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer ml-auto">
            <input type="checkbox" checked={showDefanged} onChange={e => setShowDefanged(e.target.checked)} className="accent-yellow-500" />
            Defang
          </label>
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-2">
        {!text.trim() && (
          <p className="text-slate-500 text-[11px] text-center mt-4">
            Automatically extracts IPv4, IPv6, URLs, emails, MD5/SHA1/SHA256 hashes, CVEs, domains, and Bitcoin addresses
          </p>
        )}

        {text.trim() && total === 0 && (
          <p className="text-slate-500 text-[11px] text-center mt-4">No IOCs detected in the pasted text</p>
        )}

        {groups.map(g => (
          <div key={g.type} className="bg-slate-900 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800">
              <span className={`text-[10px] font-semibold uppercase tracking-wider ${g.color}`}>{g.type}</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-500">{g.items.length}</span>
                <button onClick={() => copyGroup(g)} className="text-[10px] text-slate-500 hover:text-slate-300 transition">
                  {copiedType === g.type ? "✓" : "Copy"}
                </button>
              </div>
            </div>
            <div className="divide-y divide-slate-800/50">
              {g.items.map((item, i) => (
                <div key={i} className="px-3 py-1.5 flex items-center gap-2 hover:bg-slate-800/40 transition group cursor-pointer"
                  onClick={() => navigator.clipboard.writeText(showDefanged ? defang(item, g.type) : item)}>
                  <span className={`font-mono text-[10px] flex-1 break-all ${g.color}`}>
                    {showDefanged ? defang(item, g.type) : item}
                  </span>
                  <span className="text-[9px] text-slate-700 group-hover:text-slate-500">copy</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
