import { useEffect, useState } from "react";

import Editor from "./components/Editor";
import AIChat from "./components/AIChat";
import BottomPanel from "./components/BottomPanel";
import OSINTPanel from "./components/OSINTPanel";
import ThreatIntelPanel from "./components/ThreatIntelPanel";
import SandboxPanel from "./components/SandboxPanel";
import CVEPanel from "./components/CVEPanel";
import IPGeoPanel from "./components/IPGeoPanel";
import HeaderScanPanel from "./components/HeaderScanPanel";
import SubdomainPanel from "./components/SubdomainPanel";
import HashPanel from "./components/HashPanel";
import JWTPanel from "./components/JWTPanel";
import PasswordPanel from "./components/PasswordPanel";
// import RevShellPanel from "./components/RevShellPanel";
import RegexPanel from "./components/RegexPanel";
import PhishingPanel from "./components/PhishingPanel";
import PortScanPanel from "./components/PortScanPanel";
import PayloadPanel from "./components/PayloadPanel";
import IOCExtractorPanel from "./components/IOCExtractorPanel";
import LogAnalyzerPanel from "./components/LogAnalyzerPanel";
import IRPanel from "./components/IRPanel";
import WordlistPanel from "./components/WordlistPanel";
import SSLPanel from "./components/SSLPanel";
import DNSPanel from "./components/DNSPanel";
import HTTPRequestPanel from "./components/HTTPRequestPanel";
import YARAPanel from "./components/YARAPanel";
import PlatformManagerPanel from "./components/PlatformManagerPanel";
import OpsConsolePanel from "./components/OpsConsolePanel";

import { sampleFiles } from "./data/sampleFiles";

// ─── Sidebar view types ──────────────────────────────────────────
type SideView = "explorer" | "search";
type Category  = "ai" | "recon" | "intel" | "tools" | "red" | "blue";
type RightTool  = "ai"
               | "osint" | "ipgeo" | "subdomain" | "headers" | "portscan" | "ssl" | "dns"
               | "threat" | "cve" | "phishing" | "iocextract" | "loganalyzer"
               | "encoder" | "jwt" | "hash" | "password" | "regex"
               | "sandbox" | "revshell" | "payload" | "wordlist" | "httpreq"
               | "ir" | "yara" | "platforms" | "ops";

const CATEGORIES: { id: Category; label: string; color: string; tools: { id: RightTool; label: string }[] }[] = [
  { id: "ai",    label: "AI",    color: "text-blue-400",   tools: [
    { id: "ai",         label: "AI Chat" },
  ]},
  { id: "recon", label: "Recon", color: "text-cyan-400",   tools: [
    { id: "osint",      label: "OSINT" },
    { id: "ipgeo",      label: "IP Geo" },
    { id: "subdomain",  label: "Subdomains" },
    { id: "headers",    label: "HTTP Headers" },
    { id: "portscan",   label: "Port Scan" },
    { id: "ssl",        label: "SSL/TLS" },
    { id: "dns",        label: "DNS" },
  ]},
  { id: "intel", label: "Intel", color: "text-orange-400", tools: [
    { id: "threat",     label: "Threat Intel" },
    { id: "cve",        label: "CVE" },
    { id: "phishing",   label: "Phishing" },
    { id: "iocextract", label: "IOC Extract" },
    { id: "loganalyzer",label: "Log Analyzer" },
  ]},
  { id: "tools", label: "Tools", color: "text-violet-400", tools: [
    { id: "encoder",    label: "Encoder" },
    { id: "jwt",        label: "JWT" },
    { id: "hash",       label: "Hash" },
    { id: "password",   label: "Password" },
    { id: "regex",      label: "Regex" },
  ]},
  { id: "red",   label: "Red",   color: "text-rose-400",   tools: [
    { id: "payload",    label: "Payloads" },
    { id: "revshell",   label: "Rev Shell" },
    { id: "wordlist",   label: "Wordlist" },
    { id: "httpreq",    label: "HTTP Req" },
    { id: "sandbox",    label: "Sandbox" },
  ]},
  { id: "blue",  label: "Blue",  color: "text-teal-400",   tools: [
    { id: "ops",        label: "Ops" },
    { id: "ir",         label: "IR Playbooks" },
    { id: "yara",       label: "YARA Rules" },
    { id: "platforms",  label: "Platforms" },
    { id: "loganalyzer",label: "Log Analyzer" },
    { id: "iocextract", label: "IOC Extract" },
  ]},
];

// ─── SVG icon helpers ────────────────────────────────────────────
function IconFiles({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={`w-5 h-5 ${active ? "text-white" : "text-slate-500"}`}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 7h6l2 2h10v11H3z" />
    </svg>
  );
}
function IconSearch({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={`w-5 h-5 ${active ? "text-white" : "text-slate-500"}`}>
      <circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="M21 21l-4-4" />
    </svg>
  );
}
function IconShield({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={`w-5 h-5 ${active ? "text-white" : "text-slate-500"}`}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l8 4v5c0 5-4 8-8 9-4-1-8-4-8-9V7z" />
    </svg>
  );
}

// ─── Encoder panel (inline) ───────────────────────────────────────
const ENCODE_OPS = [
  { label: "Base64 Encode",  value: "base64-encode" },
  { label: "Base64 Decode",  value: "base64-decode" },
  { label: "Hex Encode",     value: "hex-encode" },
  { label: "Hex Decode",     value: "hex-decode" },
  { label: "URL Encode",     value: "url-encode" },
  { label: "URL Decode",     value: "url-decode" },
  { label: "ROT13",          value: "rot13" },
  { label: "Reverse",        value: "reverse" },
];

function EncoderPanel() {
  const [input, setInput] = useState("");
  const [op, setOp] = useState("base64-encode");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const run = async () => {
    if (!input.trim()) return;
    setLoading(true); setError(""); setResult("");
    try {
      const r = await fetch("http://localhost:3001/api/encode-decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, operation: op }),
      });
      const d = await r.json();
      if (d.error) setError(d.error);
      else setResult(d.result);
    } catch {
      setError("Server offline.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full p-3">
      <span className="text-xs font-medium text-violet-400 uppercase tracking-wider mb-3">Encoder / Decoder</span>
      <select value={op} onChange={e => setOp(e.target.value)}
        className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-300 outline-none mb-2 cursor-pointer">
        {ENCODE_OPS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <textarea value={input} onChange={e => setInput(e.target.value)}
        placeholder="Input text..."
        rows={4}
        className="bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs text-slate-300 outline-none resize-none focus:border-violet-500 transition mb-2"
      />
      <button onClick={run} disabled={loading || !input.trim()}
        className="bg-violet-600 hover:bg-violet-500 disabled:opacity-40 px-3 py-1.5 rounded text-xs transition mb-3">
        {loading ? "Processing..." : "Run"}
      </button>
      {error && <p className="text-red-400 text-xs mb-2">{error}</p>}
      {result && (
        <div className="flex-1 overflow-auto">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-slate-400">Result</span>
            <button onClick={() => navigator.clipboard.writeText(result)}
              className="text-xs text-slate-500 hover:text-slate-300 px-1.5 py-0.5 rounded hover:bg-slate-800 transition">
              Copy
            </button>
          </div>
          <pre className="bg-slate-900 rounded p-2 text-xs text-green-300 whitespace-pre-wrap font-mono break-all">{result}</pre>
        </div>
      )}
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────
function App() {

  const [activeFile, setActiveFile] = useState<any>(sampleFiles[0]);
  const [openTabs, setOpenTabs] = useState<any[]>([sampleFiles[0]]);
  const [files, setFiles] = useState<any[]>([]);
  const [editorContent, setEditorContent] = useState(activeFile.content);
  const [selectedEditorText, setSelectedEditorText] = useState("");
  const [securityResult, setSecurityResult] = useState("");
  const [mitreResult, setMitreResult] = useState("");
  const [sideView, setSideView] = useState<SideView>("explorer");
  const [rightCategory, setRightCategory] = useState<Category>("ai");
  const [rightTool, setRightTool] = useState<RightTool>("ai");
  const [searchQuery, setSearchQuery] = useState("");
  const [analyzing, setAnalyzing] = useState<"security" | "mitre" | null>(null);

  useEffect(() => {
    setEditorContent(activeFile.content);
    setSelectedEditorText("");
  }, [activeFile]);

  // OPEN FOLDER
  const openFolder = async () => {
    const result = await window.electronAPI.openFolder();
    setFiles(result);
  };

  // OPEN FILE
  const openFile = async (file: any) => {
    let finalFile = file;
    if (file.path) {
      const content = await window.electronAPI.readFile(file.path);
      finalFile = { ...file, language: detectLanguage(file.name), content };
    }
    if (!openTabs.find(t => t.name === finalFile.name)) {
      setOpenTabs(prev => [...prev, finalFile]);
    }
    setActiveFile(finalFile);
  };

  const detectLanguage = (name: string): string => {
    if (name.endsWith(".py")) return "python";
    if (name.endsWith(".ts") || name.endsWith(".tsx")) return "typescript";
    if (name.endsWith(".js") || name.endsWith(".jsx")) return "javascript";
    if (name.endsWith(".json")) return "json";
    if (name.endsWith(".yml") || name.endsWith(".yaml")) return "yaml";
    if (name.endsWith(".sh")) return "shell";
    if (name.endsWith(".md")) return "markdown";
    if (name.endsWith(".html")) return "html";
    if (name.endsWith(".css")) return "css";
    return "plaintext";
  };

  // CLOSE TAB
  const closeTab = (e: React.MouseEvent, fileName: string) => {
    e.stopPropagation();
    const updated = openTabs.filter(t => t.name !== fileName);
    setOpenTabs(updated);
    if (activeFile.name === fileName && updated.length > 0) {
      setActiveFile(updated[updated.length - 1]);
    }
  };

  // SAVE
  const saveCurrentFile = async () => {
    if (!activeFile.path) return;
    await window.electronAPI.saveFile(activeFile.path, editorContent);
  };

  // SECURITY ANALYSIS
  const analyzeSecurity = async () => {
    setAnalyzing("security");
    try {
      const r = await fetch("http://localhost:3001/api/security-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: editorContent }),
      });
      const data = await r.json();
      if (!r.ok) {
        setSecurityResult(JSON.stringify(data, null, 2));
        return;
      }
      setSecurityResult(JSON.stringify(data, null, 2));
    } catch {
      setSecurityResult("Security analysis failed. Make sure server is running.");
    } finally {
      setAnalyzing(null);
    }
  };

  // MITRE ANALYSIS
  const analyzeMitre = async () => {
    setAnalyzing("mitre");
    try {
      const r = await fetch("http://localhost:3001/api/mitre-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: editorContent }),
      });
      const data = await r.json();
      if (!r.ok) {
        setMitreResult(JSON.stringify(data, null, 2));
        return;
      }
      setMitreResult(JSON.stringify(data, null, 2));
    } catch {
      setMitreResult("MITRE analysis failed.");
    } finally {
      setAnalyzing(null);
    }
  };

  // CTRL+S
  useEffect(() => {
    const handler = async (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        await saveCurrentFile();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [editorContent, activeFile]);

  // Search filtered file list
  const fileList = files.length ? files : sampleFiles;
  const filteredFiles = sideView === "search" && searchQuery
    ? fileList.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : fileList;

  // File icon by extension
  const fileIcon = (name: string) => {
    if (name.endsWith(".py")) return "🐍";
    if (name.endsWith(".ts") || name.endsWith(".tsx")) return "📘";
    if (name.endsWith(".js") || name.endsWith(".jsx")) return "📙";
    if (name.endsWith(".json")) return "📋";
    if (name.endsWith(".yml") || name.endsWith(".yaml")) return "⚙️";
    if (name.endsWith(".sh")) return "🖥️";
    if (name.endsWith(".md")) return "📝";
    return "📄";
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-slate-900 text-white overflow-hidden">

      {/* ── TOP BAR ── */}
      <div className="h-11 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-4 shrink-0">

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <IconShield active={true} />
            <span className="text-sm font-bold tracking-tight text-white">AegisForge</span>
            <span className="text-xs text-blue-400 font-medium">AI</span>
          </div>
          {activeFile && (
            <span className="text-xs text-slate-500 border-l border-slate-700 pl-3">
              {activeFile.name}
              {activeFile.language && (
                <span className="ml-1.5 text-slate-600">{activeFile.language}</span>
              )}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button onClick={saveCurrentFile}
            className="text-xs bg-slate-700 hover:bg-slate-600 border border-slate-600 px-3 py-1 rounded transition">
            Save
          </button>
          <button onClick={analyzeSecurity} disabled={analyzing === "security"}
            className="text-xs bg-red-700 hover:bg-red-600 disabled:opacity-50 px-3 py-1 rounded transition flex items-center gap-1.5">
            {analyzing === "security" && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
            Security
          </button>
          <button onClick={analyzeMitre} disabled={analyzing === "mitre"}
            className="text-xs bg-purple-700 hover:bg-purple-600 disabled:opacity-50 px-3 py-1 rounded transition flex items-center gap-1.5">
            {analyzing === "mitre" && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
            MITRE
          </button>
        </div>

      </div>

      {/* ── MAIN ── */}
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* ── ACTIVITY BAR ── */}
        <div className="w-12 bg-slate-950 border-r border-slate-800 flex flex-col items-center py-3 gap-1 shrink-0">

          <button
            onClick={() => setSideView("explorer")}
            title="Explorer"
            className={`w-9 h-9 rounded flex items-center justify-center transition ${
              sideView === "explorer" ? "bg-slate-700" : "hover:bg-slate-800"
            }`}
          >
            <IconFiles active={sideView === "explorer"} />
          </button>

          <button
            onClick={() => setSideView("search")}
            title="Search Files"
            className={`w-9 h-9 rounded flex items-center justify-center transition ${
              sideView === "search" ? "bg-slate-700" : "hover:bg-slate-800"
            }`}
          >
            <IconSearch active={sideView === "search"} />
          </button>

          <div className="flex-1" />

          <button
            onClick={() => setRightTool("ai")}
            title="AI Assistant"
            className={`w-9 h-9 rounded flex items-center justify-center transition text-xs font-bold ${
              rightTool === "ai" ? "bg-blue-700 text-white" : "text-slate-500 hover:bg-slate-800"
            }`}
          >
            AI
          </button>

        </div>

        {/* ── EXPLORER / SEARCH ── */}
        <div className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 overflow-hidden">

          <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-800 shrink-0">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              {sideView === "explorer" ? "Explorer" : "Search"}
            </span>
            {sideView === "explorer" && (
              <button onClick={openFolder}
                className="text-xs bg-blue-700 hover:bg-blue-600 px-2 py-0.5 rounded transition">
                Open
              </button>
            )}
          </div>

          {sideView === "search" && (
            <div className="px-3 py-2 border-b border-slate-800 shrink-0">
              <input
                autoFocus
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search files..."
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 transition"
              />
            </div>
          )}

          <div className="flex-1 overflow-y-auto py-1">
            {filteredFiles.map((file: any) => (
              <button
                key={file.name || file.id}
                onClick={() => openFile(file)}
                className={`w-full text-left px-3 py-1.5 text-xs transition flex items-center gap-2 ${
                  activeFile.name === file.name
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                <span>{fileIcon(file.name)}</span>
                <span className="truncate">{file.name}</span>
              </button>
            ))}
            {filteredFiles.length === 0 && (
              <p className="text-xs text-slate-600 text-center mt-6">No files found</p>
            )}
          </div>

        </div>

        {/* ── EDITOR CENTER ── */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">

          {/* EDITOR TABS */}
          <div className="h-9 bg-slate-800 border-b border-slate-700 flex items-center px-1 gap-0.5 overflow-x-auto shrink-0">
            {openTabs.map((tab) => (
              <div
                key={tab.name}
                onClick={() => setActiveFile(tab)}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs cursor-pointer rounded transition ${
                  activeFile.name === tab.name
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:bg-slate-700 hover:text-slate-200"
                }`}
              >
                <span>{fileIcon(tab.name)}</span>
                <span>{tab.name}</span>
                <button
                  onClick={(e) => closeTab(e, tab.name)}
                  className="text-slate-500 hover:text-red-400 ml-0.5 leading-none"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          {/* MONACO EDITOR */}
          <div className="flex-1 min-h-0 overflow-hidden">
            <Editor
              language={activeFile.language}
              content={editorContent}
              onChange={setEditorContent}
              onSelectionChange={setSelectedEditorText}
            />
          </div>

          {/* BOTTOM PANEL */}
          <BottomPanel
            securityResult={securityResult}
            mitreResult={mitreResult}
          />

        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="w-96 bg-slate-950 border-l border-slate-800 flex flex-col shrink-0 overflow-hidden">

          {/* Category bar */}
          <div className="flex border-b border-slate-800 bg-slate-900 shrink-0">
            {CATEGORIES.map(cat => (
              <button key={cat.id} onClick={() => { setRightCategory(cat.id); setRightTool(cat.tools[0].id); }}
                className={`flex-1 py-2 text-[10px] font-semibold uppercase tracking-wider transition border-b-2 ${
                  rightCategory === cat.id
                    ? `${cat.color} border-current bg-slate-800/50`
                    : "text-slate-600 border-transparent hover:text-slate-400"
                }`}>
                {cat.label}
              </button>
            ))}
          </div>

          {/* Tool tabs for current category */}
          <div className="flex border-b border-slate-800 bg-slate-900/50 shrink-0 overflow-x-auto">
            {CATEGORIES.find(c => c.id === rightCategory)?.tools.map(tool => (
              <button key={tool.id} onClick={() => setRightTool(tool.id)}
                className={`px-3 py-1.5 text-[10px] whitespace-nowrap transition border-b-2 ${
                  rightTool === tool.id
                    ? "text-white border-slate-400"
                    : "text-slate-500 border-transparent hover:text-slate-300"
                }`}>
                {tool.label}
              </button>
            ))}
          </div>

          {/* Panel content */}
          <div className="flex-1 overflow-hidden">
            {rightTool === "ai" && (
              <div className="h-full p-3 flex flex-col overflow-hidden">
                <AIChat
                  onInsertCode={setEditorContent}
                  onAppendCode={(code) => setEditorContent((current) => `${current}\n\n${code}`)}
                  activeFileContent={editorContent}
                  activeFileName={activeFile?.name}
                  selectedText={selectedEditorText}
                />
              </div>
            )}
            {rightTool === "osint"    && <div className="h-full overflow-hidden"><OSINTPanel /></div>}
            {rightTool === "ipgeo"    && <div className="h-full overflow-hidden"><IPGeoPanel /></div>}
            {rightTool === "subdomain"&& <div className="h-full overflow-hidden"><SubdomainPanel /></div>}
            {rightTool === "headers"  && <div className="h-full overflow-hidden"><HeaderScanPanel /></div>}
            {rightTool === "threat"   && <div className="h-full overflow-hidden"><ThreatIntelPanel /></div>}
            {rightTool === "cve"      && <div className="h-full overflow-hidden"><CVEPanel /></div>}
            {rightTool === "phishing" && <div className="h-full overflow-hidden"><PhishingPanel /></div>}
            {rightTool === "encoder"  && <div className="h-full overflow-auto"><EncoderPanel /></div>}
            {rightTool === "jwt"      && <div className="h-full overflow-hidden"><JWTPanel /></div>}
            {rightTool === "hash"     && <div className="h-full overflow-hidden"><HashPanel /></div>}
            {rightTool === "password" && <div className="h-full overflow-hidden"><PasswordPanel /></div>}
            {rightTool === "regex"    && <div className="h-full overflow-hidden"><RegexPanel /></div>}
            {rightTool === "sandbox"    && <div className="h-full overflow-hidden"><SandboxPanel code={editorContent} /></div>}
            {/* {rightTool === "revshell"   && <div className="h-full overflow-auto"><RevShellPanel /></div>} */}
            {rightTool === "portscan"   && <div className="h-full overflow-hidden"><PortScanPanel /></div>}
            {rightTool === "payload"    && <div className="h-full overflow-hidden"><PayloadPanel /></div>}
            {rightTool === "iocextract" && <div className="h-full overflow-hidden"><IOCExtractorPanel /></div>}
            {rightTool === "loganalyzer"&& <div className="h-full overflow-hidden"><LogAnalyzerPanel /></div>}
            {rightTool === "ir"         && <div className="h-full overflow-hidden"><IRPanel /></div>}
            {rightTool === "wordlist"    && <div className="h-full overflow-hidden"><WordlistPanel /></div>}
            {rightTool === "ssl"         && <div className="h-full overflow-hidden"><SSLPanel /></div>}
            {rightTool === "dns"         && <div className="h-full overflow-hidden"><DNSPanel /></div>}
            {rightTool === "httpreq"      && <div className="h-full overflow-hidden"><HTTPRequestPanel /></div>}
            {rightTool === "yara"         && <div className="h-full overflow-hidden"><YARAPanel /></div>}
            {rightTool === "platforms"    && <div className="h-full overflow-hidden"><PlatformManagerPanel /></div>}
            {rightTool === "ops"          && <div className="h-full overflow-hidden"><OpsConsolePanel /></div>}
          </div>

        </div>

      </div>

    </div>
  );
}

export default App;
