import { useState } from "react";

interface Template {
  name: string; category: string;
  rule: string;
}

const TEMPLATES: Template[] = [
  {
    name: "PE File Suspicious", category: "Malware",
    rule: `rule Suspicious_PE_File
{
    meta:
        description = "Detects suspicious PE file characteristics"
        author      = "AegisForge"
        severity    = "medium"
        date        = "2025-01-01"

    strings:
        $mz         = { 4D 5A }
        $upx1       = "UPX0" ascii
        $upx2       = "UPX1" ascii
        $packed     = "This program cannot be run in DOS mode" ascii
        $vbs_drop   = "WScript.Shell" ascii nocase
        $ps_drop    = "powershell" ascii nocase
        $auto_run   = "AUTORUN" ascii nocase

    condition:
        $mz at 0 and
        filesize < 10MB and
        (any of ($upx*) or
         2 of ($packed, $vbs_drop, $ps_drop, $auto_run))
}`,
  },
  {
    name: "Ransomware Indicators", category: "Malware",
    rule: `rule Ransomware_Indicators
{
    meta:
        description = "Detects common ransomware patterns"
        author      = "AegisForge"
        severity    = "critical"

    strings:
        $ransom1    = "Your files have been encrypted" ascii nocase
        $ransom2    = "Bitcoin" ascii nocase
        $ransom3    = "decrypt" ascii nocase
        $ransom4    = "HOW_TO_DECRYPT" ascii nocase
        $ransom5    = "README_FOR_DECRYPT" ascii nocase
        $ext1       = ".locked" ascii
        $ext2       = ".encrypted" ascii
        $ext3       = ".ransomware" ascii
        $shadow     = "vssadmin delete shadows" ascii nocase
        $wbadmin    = "wbadmin delete catalog" ascii nocase
        $bcdedit    = "bcdedit /set {default} recoveryenabled no" ascii nocase

    condition:
        2 of ($ransom*) or
        any of ($ext*) or
        2 of ($shadow, $wbadmin, $bcdedit)
}`,
  },
  {
    name: "PowerShell Obfuscation", category: "TTPs",
    rule: `rule PowerShell_Obfuscation
{
    meta:
        description = "Detects obfuscated PowerShell commands"
        author      = "AegisForge"
        severity    = "high"
        mitre       = "T1059.001"

    strings:
        $enc1       = "-EncodedCommand" ascii nocase
        $enc2       = "-EnC" ascii nocase
        $enc3       = "-eC" ascii
        $bypass1    = "-ExecutionPolicy Bypass" ascii nocase
        $bypass2    = "-Exec Bypass" ascii nocase
        $noprofile  = "-NoProfile" ascii nocase
        $hidden     = "-WindowStyle Hidden" ascii nocase
        $download   = "DownloadString" ascii nocase
        $iex1       = "IEX(" ascii nocase
        $iex2       = "Invoke-Expression" ascii nocase
        $b64        = /[A-Za-z0-9+\/]{100,}={0,2}/

    condition:
        2 of ($enc*) or
        (any of ($bypass*) and any of ($iex*)) or
        ($b64 and any of ($enc*, $bypass*, $noprofile, $hidden))
}`,
  },
  {
    name: "Webshell Detection", category: "Web",
    rule: `rule Webshell_Generic
{
    meta:
        description = "Detects common webshell patterns"
        author      = "AegisForge"
        severity    = "critical"
        mitre       = "T1505.003"

    strings:
        $php_exec1  = "eval(" ascii nocase
        $php_exec2  = "system(" ascii nocase
        $php_exec3  = "passthru(" ascii nocase
        $php_exec4  = "shell_exec(" ascii nocase
        $php_exec5  = "proc_open(" ascii nocase
        $php_get    = "$_GET" ascii
        $php_post   = "$_POST" ascii
        $php_req    = "$_REQUEST" ascii
        $b64_decode = "base64_decode" ascii
        $gzip       = "gzinflate" ascii
        $str_rot    = "str_rot13" ascii

    condition:
        filesize < 500KB and
        (
            (any of ($php_exec*) and any of ($php_get, $php_post, $php_req)) or
            ($b64_decode and any of ($php_exec*)) or
            (2 of ($gzip, $str_rot, $b64_decode) and any of ($php_exec*))
        )
}`,
  },
  {
    name: "Network C2 Traffic", category: "Network",
    rule: `rule Suspicious_C2_Traffic
{
    meta:
        description = "Detects suspicious C2 communication patterns"
        author      = "AegisForge"
        severity    = "high"
        mitre       = "T1071"

    strings:
        $ua_common  = "Mozilla/5.0" ascii
        $beacon1    = "X-Forwarded-For:" ascii
        $beacon2    = "Cookie: session=" ascii
        $cobalt1    = "/jquery-3.3.1.min.js" ascii
        $cobalt2    = "pipe" ascii
        $meterp1    = "METERPRETER" ascii nocase
        $dns_txt    = "TXT" ascii
        $http_cmd   = { 48 54 54 50 2F 31 2E [1-3] 20 32 30 30 }

    condition:
        any of ($cobalt*) or
        $meterp1 or
        (2 of ($beacon*, $ua_common) and $http_cmd)
}`,
  },
  {
    name: "Document Macro", category: "Office",
    rule: `rule Malicious_Office_Macro
{
    meta:
        description = "Detects malicious Office macro indicators"
        author      = "AegisForge"
        severity    = "high"
        mitre       = "T1137"

    strings:
        $auto1      = "AutoOpen" ascii
        $auto2      = "AutoExec" ascii
        $auto3      = "Document_Open" ascii
        $auto4      = "Workbook_Open" ascii
        $shell1     = "WScript.Shell" ascii
        $shell2     = "Shell(" ascii
        $shell3     = "CreateObject" ascii
        $dl1        = "URLDownloadToFile" ascii
        $dl2        = "XMLHTTP" ascii
        $dl3        = "WinHttp" ascii
        $ps         = "powershell" ascii nocase
        $cmd        = "cmd.exe" ascii nocase

    condition:
        any of ($auto*) and
        (any of ($shell*) or any of ($dl*) or $ps or $cmd)
}`,
  },
  {
    name: "Credential Dumping", category: "TTPs",
    rule: `rule Credential_Dumping
{
    meta:
        description = "Detects credential dumping tool artifacts"
        author      = "AegisForge"
        severity    = "critical"
        mitre       = "T1003"

    strings:
        $mimikatz1  = "mimikatz" ascii nocase
        $mimikatz2  = "sekurlsa" ascii nocase
        $mimikatz3  = "lsadump" ascii nocase
        $mimikatz4  = "privilege::debug" ascii nocase
        $procdump   = "ProcDump" ascii
        $lsass      = "lsass.exe" ascii nocase
        $sam        = "\\SAM" ascii
        $ntds       = "ntds.dit" ascii nocase
        $reg_sam    = "reg save HKLM\\SAM" ascii nocase

    condition:
        any of ($mimikatz*) or
        (($procdump or $lsass) and $sam) or
        $ntds or $reg_sam
}`,
  },
  {
    name: "Blank Template", category: "Custom",
    rule: `rule Rule_Name
{
    meta:
        description = ""
        author      = "AegisForge"
        severity    = "medium"
        date        = "2025-01-01"
        reference   = ""

    strings:
        $str1 = "" ascii nocase
        $hex1 = { ?? ?? ?? }
        $re1  = /pattern/ nocase

    condition:
        any of them
}`,
  },
];

const CATEGORIES = [...new Set(TEMPLATES.map(t => t.category))];

const SEV_STYLE: Record<string, string> = {
  critical: "text-red-300 bg-red-950/40 border-red-800",
  high:     "text-orange-300 bg-orange-950/40 border-orange-800",
  medium:   "text-yellow-300 bg-yellow-950/40 border-yellow-800",
};

const SYNTAX_REF = [
  { token: "strings:",      desc: "Define string patterns" },
  { token: "condition:",    desc: "Boolean logic to trigger the rule" },
  { token: "ascii",         desc: "Match ASCII string" },
  { token: "nocase",        desc: "Case-insensitive match" },
  { token: "wide",          desc: "UTF-16 encoded string" },
  { token: "fullword",      desc: "Whole word boundaries only" },
  { token: "any of them",   desc: "Any defined string matches" },
  { token: "all of them",   desc: "All strings must match" },
  { token: "all of ($x*)",  desc: "All strings starting with $x" },
  { token: "2 of ($str*)",  desc: "At least 2 $str* strings match" },
  { token: "filesize < 1MB","desc": "File size constraint" },
  { token: "at 0",          desc: "Match at exact byte offset" },
  { token: "{ hex bytes }","desc": "Hex string pattern" },
  { token: "/regex/",       desc: "Regular expression pattern" },
];

export default function YARAPanel() {
  const [selectedCat, setSelectedCat] = useState("All");
  const [rule, setRule] = useState(TEMPLATES[0].rule);
  const [activeTemplate, setActiveTemplate] = useState(TEMPLATES[0].name);
  const [tab, setTab] = useState<"editor" | "ref">("editor");
  const [copied, setCopied] = useState(false);

  const filtered = selectedCat === "All" ? TEMPLATES : TEMPLATES.filter(t => t.category === selectedCat);

  const copy = () => {
    navigator.clipboard.writeText(rule);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };

  const download = () => {
    const name = rule.match(/rule\s+(\w+)/)?.[1] || "rule";
    const blob = new Blob([rule], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `${name}.yar`; a.click();
  };

  const getSeverity = (r: string) => r.match(/severity\s*=\s*"(\w+)"/)?.[1]?.toLowerCase() || "";

  return (
    <div className="flex flex-col h-full bg-slate-950">

      {/* Header */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2 shrink-0">
        <span className="text-xs font-medium text-teal-400 uppercase tracking-wider">YARA Rule Builder</span>
        <div className="flex gap-1">
          <button onClick={() => setTab("editor")}
            className={`text-[10px] px-2 py-0.5 rounded transition ${tab === "editor" ? "text-white bg-slate-700" : "text-slate-500 hover:text-slate-300"}`}>
            Editor
          </button>
          <button onClick={() => setTab("ref")}
            className={`text-[10px] px-2 py-0.5 rounded transition ${tab === "ref" ? "text-white bg-slate-700" : "text-slate-500 hover:text-slate-300"}`}>
            Syntax Ref
          </button>
        </div>
      </div>

      {tab === "ref" ? (
        /* Syntax Reference */
        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
          <p className="text-[10px] text-slate-500 mb-2">Quick reference for YARA rule syntax</p>
          {SYNTAX_REF.map((s, i) => (
            <div key={i} className="flex gap-3 py-1.5 border-b border-slate-800/50 last:border-0">
              <code className="font-mono text-[10px] text-emerald-300 w-36 shrink-0">{s.token}</code>
              <span className="text-[10px] text-slate-400">{s.desc}</span>
            </div>
          ))}
          <div className="mt-3 bg-slate-900 rounded p-2.5">
            <p className="text-[10px] text-slate-500 mb-1">Condition operators</p>
            <pre className="text-[10px] font-mono text-slate-300 leading-relaxed">{`and   or   not
all of ($str*)
any of them
2 of ($a*, $b*)
$str at 0
$str in (0..100)
filesize < 500KB
uint16(0) == 0x5A4D`}</pre>
          </div>
        </div>
      ) : (
        /* Editor */
        <div className="flex flex-col flex-1 overflow-hidden">

          {/* Template picker */}
          <div className="px-3 pb-2 shrink-0 border-b border-slate-800">
            <div className="flex gap-1 mb-2 flex-wrap">
              {["All", ...CATEGORIES].map(c => (
                <button key={c} onClick={() => setSelectedCat(c)}
                  className={`text-[9px] px-1.5 py-0.5 rounded transition border ${selectedCat === c ? "bg-teal-900/50 border-teal-700 text-teal-300" : "border-slate-700 text-slate-600 hover:text-slate-400"}`}>
                  {c}
                </button>
              ))}
            </div>
            <div className="flex gap-1 flex-wrap max-h-16 overflow-y-auto">
              {filtered.map(t => {
                const sev = getSeverity(t.rule);
                return (
                  <button key={t.name} onClick={() => { setRule(t.rule); setActiveTemplate(t.name); }}
                    className={`text-[9px] px-2 py-1 rounded border transition flex items-center gap-1 ${activeTemplate === t.name ? "bg-slate-700 border-slate-600 text-white" : "border-slate-800 text-slate-500 hover:text-slate-300 hover:border-slate-700"}`}>
                    {sev && <span className={`w-1.5 h-1.5 rounded-full inline-block ${sev === "critical" ? "bg-red-500" : sev === "high" ? "bg-orange-500" : "bg-yellow-500"}`} />}
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Severity badge */}
          {getSeverity(rule) && (
            <div className={`mx-3 mt-2 px-2 py-1 rounded border text-[10px] font-semibold uppercase tracking-wider w-fit shrink-0 ${SEV_STYLE[getSeverity(rule)] || ""}`}>
              {getSeverity(rule)}
            </div>
          )}

          {/* Rule editor */}
          <textarea
            value={rule}
            onChange={e => setRule(e.target.value)}
            spellCheck={false}
            className="flex-1 bg-slate-900 border-0 px-3 py-2 text-[11px] font-mono text-slate-200 outline-none resize-none leading-relaxed mx-0 mt-2"
          />

          {/* Actions */}
          <div className="flex gap-2 p-3 border-t border-slate-800 shrink-0">
            <button onClick={copy}
              className="flex-1 bg-teal-700 hover:bg-teal-600 py-1.5 rounded text-xs transition">
              {copied ? "✓ Copied" : "Copy Rule"}
            </button>
            <button onClick={download}
              className="flex-1 bg-slate-700 hover:bg-slate-600 py-1.5 rounded text-xs transition">
              Export .yar
            </button>
          </div>

        </div>
      )}
    </div>
  );
}
