import { useState, useMemo } from "react";

const LEET: Record<string, string[]> = {
  a: ["@","4"], e: ["3"], i: ["1","!"], o: ["0"], s: ["$","5"], t: ["7"], l: ["1"], g: ["9"], b: ["8"], z: ["2"],
};

const COMMON_SUFFIXES = [
  "", "1","2","3","123","1234","12345","!", "!!", "@", "#",
  "2024","2025","2023","2022","2021","2020","2019",
  "01","02","69","007","100","111","123!","@123","#123",
  "password","pass","pwd","admin","login",
];

const COMMON_PREFIXES = ["", "admin","root","user","test","dev",""];

const CASE_VARIANTS = (w: string): string[] => [
  w.toLowerCase(), w.toUpperCase(),
  w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
  w.charAt(0).toUpperCase() + w.slice(1),
];

function leetVariants(word: string): string[] {
  const base = word.toLowerCase();
  const variants: Set<string> = new Set([base]);

  for (const [ch, subs] of Object.entries(LEET)) {
    if (!base.includes(ch)) continue;
    const current = [...variants];
    for (const v of current) {
      for (const sub of subs) {
        variants.add(v.replace(new RegExp(ch, "gi"), sub));
        variants.add(v.replace(ch, sub));
      }
    }
  }
  return [...variants];
}

function dateVariants(dob: string): string[] {
  if (!dob) return [];
  const d = new Date(dob);
  if (isNaN(d.getTime())) return [];
  const dd   = String(d.getDate()).padStart(2, "0");
  const mm   = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getFullYear());
  const yy   = yyyy.slice(2);
  return [
    dd + mm + yyyy, mm + dd + yyyy, yyyy + mm + dd,
    dd + mm + yy, mm + dd + yy, yy + mm + dd,
    dd + mm, mm + dd, yyyy, yy,
  ];
}

interface Options {
  caseVariants: boolean;
  leet: boolean;
  suffixes: boolean;
  prefixes: boolean;
  dateAppend: boolean;
  minLen: number;
  maxLen: number;
  dedupe: boolean;
}

export default function WordlistPanel() {
  const [keywords, setKeywords] = useState("");
  const [dob, setDob] = useState("");
  const [customSuffixes, setCustomSuffixes] = useState("");
  const [opts, setOpts] = useState<Options>({
    caseVariants: true,
    leet: false,
    suffixes: true,
    prefixes: false,
    dateAppend: false,
    minLen: 6,
    maxLen: 20,
    dedupe: true,
  });
  const [preview, setPreview] = useState(false);

  const toggle = (k: keyof Options) => setOpts(p => ({ ...p, [k]: !p[k] }));

  const wordlist: string[] = useMemo(() => {
    const raw = keywords.split(/[\n,;\s]+/).map(w => w.trim()).filter(Boolean);
    if (raw.length === 0) return [];

    const dates = opts.dateAppend ? dateVariants(dob) : [];
    const extra = customSuffixes.split(/[\n,]+/).map(w => w.trim()).filter(Boolean);
    const suffixes = opts.suffixes ? [...COMMON_SUFFIXES, ...extra] : ["", ...extra];
    const prefixes = opts.prefixes ? COMMON_PREFIXES : [""];

    const base: Set<string> = new Set();

    for (const word of raw) {
      const variants: string[] = opts.caseVariants ? CASE_VARIANTS(word) : [word];
      const withLeet: string[] = opts.leet ? variants.flatMap(leetVariants) : variants;

      for (const v of withLeet) {
        for (const pre of prefixes) {
          for (const suf of suffixes) {
            base.add(pre + v + suf);
          }
          for (const date of dates) {
            base.add(pre + v + date);
            base.add(pre + v + "_" + date);
          }
        }
      }
    }

    // Also add raw dates as standalone entries
    for (const date of dates) {
      base.add(date);
      for (const word of raw) {
        base.add(word + date);
        base.add(date + word);
      }
    }

    let result = [...base].filter(w => w.length >= opts.minLen && w.length <= opts.maxLen);
    if (opts.dedupe) result = [...new Set(result)];
    return result;
  }, [keywords, dob, customSuffixes, opts]);

  const download = () => {
    const blob = new Blob([wordlist.join("\n")], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "wordlist.txt"; a.click();
  };

  const copy = () => navigator.clipboard.writeText(wordlist.join("\n"));

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">

      <div className="flex items-center justify-between mb-3 shrink-0">
        <span className="text-xs font-medium text-violet-400 uppercase tracking-wider">Wordlist Generator</span>
        {wordlist.length > 0 && (
          <span className="text-[10px] font-semibold text-violet-300">{wordlist.length.toLocaleString()} words</span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">

        {/* Keywords input */}
        <div>
          <label className="text-[10px] text-slate-500 uppercase tracking-wider mb-1 block">
            Base Keywords <span className="text-slate-600 normal-case">(one per line, or comma-separated)</span>
          </label>
          <textarea value={keywords} onChange={e => setKeywords(e.target.value)}
            placeholder={"john\nsmith\naegisforge\ncybersecurity\ncompany2024"}
            rows={4}
            className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs outline-none resize-none focus:border-violet-500 transition font-mono" />
        </div>

        {/* Date of birth */}
        <div>
          <label className="text-[10px] text-slate-500 uppercase tracking-wider mb-1 block">
            Date of Birth / Target Date <span className="text-slate-600 normal-case">(optional)</span>
          </label>
          <input type="date" value={dob} onChange={e => setDob(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs outline-none focus:border-violet-500 transition" />
        </div>

        {/* Custom suffixes */}
        <div>
          <label className="text-[10px] text-slate-500 uppercase tracking-wider mb-1 block">
            Custom Suffixes <span className="text-slate-600 normal-case">(comma-separated)</span>
          </label>
          <input value={customSuffixes} onChange={e => setCustomSuffixes(e.target.value)}
            placeholder="@company, _dev, .temp, 99"
            className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-xs outline-none focus:border-violet-500 transition font-mono" />
        </div>

        {/* Options */}
        <div className="bg-slate-900 rounded-lg p-3 space-y-2">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Mutation Options</p>

          <div className="grid grid-cols-2 gap-2">
            {([
              { key: "caseVariants", label: "Case Variants", desc: "lower, UPPER, Title" },
              { key: "leet",         label: "Leet Speak",    desc: "a→@4, e→3, o→0..." },
              { key: "suffixes",     label: "Common Suffixes",desc: "123, !, @, year..." },
              { key: "prefixes",     label: "Common Prefixes",desc: "admin, root, user..." },
              { key: "dateAppend",   label: "Append Date",   desc: "word + DOB variants" },
              { key: "dedupe",       label: "Deduplicate",   desc: "Remove duplicates" },
            ] as const).map(({ key, label, desc }) => (
              <label key={key} className="flex items-start gap-2 cursor-pointer group">
                <input type="checkbox" checked={opts[key as keyof Options] as boolean}
                  onChange={() => toggle(key as keyof Options)}
                  className="accent-violet-500 mt-0.5" />
                <div>
                  <p className="text-[10px] text-slate-300 group-hover:text-white transition">{label}</p>
                  <p className="text-[9px] text-slate-600">{desc}</p>
                </div>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
            <div>
              <label className="text-[10px] text-slate-500 mb-1 block">Min Length</label>
              <input type="number" min={1} max={30} value={opts.minLen}
                onChange={e => setOpts(p => ({ ...p, minLen: Number(e.target.value) }))}
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-violet-500" />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 mb-1 block">Max Length</label>
              <input type="number" min={1} max={100} value={opts.maxLen}
                onChange={e => setOpts(p => ({ ...p, maxLen: Number(e.target.value) }))}
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-violet-500" />
            </div>
          </div>
        </div>

        {/* Actions */}
        {wordlist.length > 0 && (
          <>
            <div className="flex gap-2">
              <button onClick={download}
                className="flex-1 bg-violet-700 hover:bg-violet-600 py-1.5 rounded text-xs transition">
                Download .txt ({wordlist.length.toLocaleString()})
              </button>
              <button onClick={copy}
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 rounded text-xs transition text-slate-300">
                Copy
              </button>
              <button onClick={() => setPreview(p => !p)}
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 rounded text-xs transition text-slate-300">
                {preview ? "Hide" : "Preview"}
              </button>
            </div>

            {preview && (
              <div className="bg-slate-900 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800">
                  <span className="text-[10px] text-slate-500">First 200 entries</span>
                  <span className="text-[10px] text-violet-400">{wordlist.length.toLocaleString()} total</span>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {wordlist.slice(0, 200).map((w, i) => (
                    <div key={i} className="flex items-center gap-2 px-3 py-0.5 hover:bg-slate-800/40 group">
                      <span className="text-[10px] text-slate-600 w-6 shrink-0">{i + 1}</span>
                      <span className="font-mono text-[10px] text-slate-300 flex-1">{w}</span>
                      <span className="text-[9px] text-slate-700 group-hover:text-slate-500">{w.length}c</span>
                    </div>
                  ))}
                  {wordlist.length > 200 && (
                    <p className="text-[10px] text-slate-600 px-3 py-2">
                      +{(wordlist.length - 200).toLocaleString()} more — download to see all
                    </p>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {!keywords && (
          <div className="text-center py-2 space-y-1">
            <p className="text-slate-500 text-[11px]">Generate targeted wordlists for password auditing</p>
            <p className="text-slate-600 text-[10px]">Uses case variants, leet speak, date mutations, and common password suffixes</p>
          </div>
        )}

      </div>
    </div>
  );
}
