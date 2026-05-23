import { useState } from "react";

interface SandboxPanelProps {
  code: string;
}

const LANGUAGES = [
  { label: "Python 3", value: "python" },
  { label: "Node.js", value: "node" },
  { label: "Bash", value: "bash" },
];

type ExecStatus = "idle" | "running" | "success" | "error";

export default function SandboxPanel({
  code,
}: SandboxPanelProps) {

  const [output, setOutput] = useState("");
  const [status, setStatus] = useState<ExecStatus>("idle");
  const [language, setLanguage] = useState("python");

  const runSandbox = async () => {

    if (!code.trim()) {
      setOutput("No code in editor to run.");
      setStatus("error");
      return;
    }

    setStatus("running");
    setOutput("");

    try {

      const response = await fetch(
        "http://localhost:3001/api/run-sandbox",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, language }),
        }
      );

      const data = await response.json();

      setOutput(data.output || "No output returned.");
      setStatus(data.success ? "success" : "error");

    } catch {

      setOutput("Sandbox execution failed. Make sure Docker is running and the server is online.");
      setStatus("error");
    }
  };

  const statusDot: Record<ExecStatus, string> = {
    idle:    "bg-slate-600",
    running: "bg-yellow-400 animate-pulse",
    success: "bg-green-400",
    error:   "bg-red-400",
  };

  const statusLabel: Record<ExecStatus, string> = {
    idle:    "Idle",
    running: "Running...",
    success: "Success",
    error:   "Error",
  };

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">

      <div className="flex items-center justify-between mb-3 shrink-0">

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-cyan-400 uppercase tracking-wider">Docker Sandbox</span>
          <span className={`w-2 h-2 rounded-full ${statusDot[status]}`} />
          <span className="text-xs text-slate-500">{statusLabel[status]}</span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-slate-300 outline-none cursor-pointer"
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>{l.label}</option>
            ))}
          </select>

          {output && (
            <button
              onClick={() => { setOutput(""); setStatus("idle"); }}
              className="text-xs text-slate-500 hover:text-slate-300 px-2 py-1 rounded hover:bg-slate-800 transition"
            >
              Clear
            </button>
          )}

          <button
            onClick={runSandbox}
            disabled={status === "running"}
            className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1 rounded text-xs transition"
          >
            {status === "running" ? "Running..." : "Run Code"}
          </button>
        </div>

      </div>

      <div className="flex-1 overflow-auto bg-slate-900 rounded p-2">
        <pre className={`text-xs whitespace-pre-wrap font-mono leading-relaxed ${
          status === "error" ? "text-red-300" : "text-slate-300"
        }`}>
          {output || "Run the current editor code in an isolated Docker container."}
        </pre>
      </div>

    </div>
  );
}