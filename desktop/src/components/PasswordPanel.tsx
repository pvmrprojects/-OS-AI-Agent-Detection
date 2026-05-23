import { useState, useEffect } from "react";

interface Analysis {
  length: number; entropy: number; strength: number; label: string;
  crackTime: string; hasUpper: boolean; hasLower: boolean;
  hasDigit: boolean; hasSymbol: boolean; hasSpace: boolean;
  repeated: boolean; sequential: boolean; commonWord: boolean;
  suggestions: string[];
}

const COMMON = ["password","123456","qwerty","letmein","admin","welcome","monkey","dragon","master","login","pass","test","user","root","abc123","iloveyou","sunshine","princess","shadow","superman"];

function calcEntropy(pw: string): number {
  const has = { upper: /[A-Z]/.test(pw), lower: /[a-z]/.test(pw), digit: /\d/.test(pw), symbol: /[^a-zA-Z0-9]/.test(pw) };
  let pool = 0;
  if (has.lower)  pool += 26;
  if (has.upper)  pool += 26;
  if (has.digit)  pool += 10;
  if (has.symbol) pool += 32;
  if (pool === 0) pool = 26;
  return Math.round(pw.length * Math.log2(pool));
}

function crackTime(entropy: number): string {
  const guessesPerSec = 1e10;
  const seconds = Math.pow(2, entropy) / guessesPerSec;
  if (seconds < 1)       return "Instantly";
  if (seconds < 60)      return `${Math.round(seconds)} seconds`;
  if (seconds < 3600)    return `${Math.round(seconds/60)} minutes`;
  if (seconds < 86400)   return `${Math.round(seconds/3600)} hours`;
  if (seconds < 2592000) return `${Math.round(seconds/86400)} days`;
  if (seconds < 3.15e7)  return `${Math.round(seconds/2592000)} months`;
  if (seconds < 3.15e9)  return `${Math.round(seconds/3.15e7)} years`;
  if (seconds < 3.15e12) return `${Math.round(seconds/3.15e9)}K years`;
  return "Centuries+";
}

function analyze(pw: string): Analysis {
  const entropy = calcEntropy(pw);
  const strength = Math.min(Math.round((entropy / 128) * 100), 100);
  const label = entropy < 28 ? "Very Weak" : entropy < 36 ? "Weak" : entropy < 60 ? "Fair" : entropy < 80 ? "Strong" : "Very Strong";

  const hasUpper  = /[A-Z]/.test(pw);
  const hasLower  = /[a-z]/.test(pw);
  const hasDigit  = /\d/.test(pw);
  const hasSymbol = /[^a-zA-Z0-9]/.test(pw);
  const hasSpace  = /\s/.test(pw);
  const repeated  = /(.)\1{2,}/.test(pw);
  const sequential = /(?:abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|012|123|234|345|456|567|678|789)/i.test(pw);
  const commonWord = COMMON.some(c => pw.toLowerCase().includes(c));

  const suggestions: string[] = [];
  if (pw.length < 12) suggestions.push("Use at least 12 characters");
  if (!hasUpper)  suggestions.push("Add uppercase letters (A-Z)");
  if (!hasLower)  suggestions.push("Add lowercase letters (a-z)");
  if (!hasDigit)  suggestions.push("Add numbers (0-9)");
  if (!hasSymbol) suggestions.push("Add special characters (!@#$%^&*)");
  if (repeated)   suggestions.push("Avoid repeated characters (e.g. aaa)");
  if (sequential) suggestions.push("Avoid sequential patterns (e.g. 123, abc)");
  if (commonWord) suggestions.push("Avoid common words or passwords");

  return { length: pw.length, entropy, strength, label, crackTime: crackTime(entropy), hasUpper, hasLower, hasDigit, hasSymbol, hasSpace, repeated, sequential, commonWord, suggestions };
}

const STRENGTH_COLORS = ["bg-red-500","bg-red-400","bg-orange-400","bg-yellow-400","bg-green-500"];
const LABEL_COLORS: Record<string, string> = {
  "Very Weak": "text-red-400", "Weak": "text-orange-400",
  "Fair": "text-yellow-400", "Strong": "text-green-400", "Very Strong": "text-emerald-400",
};

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className={`flex items-center gap-1.5 text-[10px] ${ok ? "text-green-400" : "text-slate-500"}`}>
      <span>{ok ? "✓" : "○"}</span><span>{label}</span>
    </div>
  );
}

export default function PasswordPanel() {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [result, setResult] = useState<Analysis | null>(null);

  useEffect(() => {
    if (pw) setResult(analyze(pw));
    else setResult(null);
  }, [pw]);

  const colorIdx = result ? Math.min(Math.floor(result.strength / 25), 4) : 0;

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">
      <span className="text-xs font-medium text-fuchsia-400 uppercase tracking-wider mb-2 shrink-0">Password Analyzer</span>

      <div className="relative mb-3 shrink-0">
        <input
          type={show ? "text" : "password"}
          value={pw} onChange={e => setPw(e.target.value)}
          placeholder="Enter password to analyze..."
          className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs outline-none focus:border-fuchsia-500 transition pr-12 font-mono"
        />
        <button onClick={() => setShow(!show)}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 hover:text-slate-200 transition px-1">
          {show ? "Hide" : "Show"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">
        {!result && (
          <p className="text-slate-500 text-center mt-4 text-[11px]">Analyze password entropy, crack time, and character composition</p>
        )}

        {result && (
          <>
            {/* Strength bar */}
            <div className="bg-slate-900 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-sm font-bold ${LABEL_COLORS[result.label]}`}>{result.label}</span>
                <span className="text-xs text-slate-400">{result.strength}%</span>
              </div>
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className={`h-2 flex-1 rounded-full ${i <= colorIdx ? STRENGTH_COLORS[colorIdx] : "bg-slate-700"}`} />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1 pt-1">
                <div className="text-center">
                  <p className="text-[10px] text-slate-500">Entropy</p>
                  <p className="text-lg font-bold text-fuchsia-300">{result.entropy}<span className="text-xs text-slate-500"> bits</span></p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] text-slate-500">Crack Time (GPU)</p>
                  <p className="text-sm font-bold text-fuchsia-300">{result.crackTime}</p>
                </div>
              </div>
            </div>

            {/* Character checks */}
            <div className="bg-slate-900 rounded-lg p-3 grid grid-cols-2 gap-1.5">
              <Check ok={result.hasUpper}  label="Uppercase (A-Z)" />
              <Check ok={result.hasLower}  label="Lowercase (a-z)" />
              <Check ok={result.hasDigit}  label="Numbers (0-9)" />
              <Check ok={result.hasSymbol} label="Symbols (!@#...)" />
              <Check ok={result.length >= 12} label={`Length ≥ 12 (${result.length})`} />
              <Check ok={!result.repeated}    label="No repeated chars" />
              <Check ok={!result.sequential}  label="No sequences" />
              <Check ok={!result.commonWord}  label="Not a common word" />
            </div>

            {/* Suggestions */}
            {result.suggestions.length > 0 && (
              <div className="space-y-1">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Suggestions</p>
                {result.suggestions.map((s, i) => (
                  <div key={i} className="flex gap-1.5 text-[10px] text-yellow-300 bg-yellow-950/20 border border-yellow-900/40 rounded p-1.5">
                    <span>→</span><span>{s}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
