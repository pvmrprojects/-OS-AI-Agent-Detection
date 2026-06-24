import { useEffect, useRef, useState }
from "react";

import { Terminal }
from "xterm";

import { FitAddon }
from "xterm-addon-fit";

import "xterm/css/xterm.css";

interface TerminalProfile {
  id: string;
  label: string;
}

export default function RealTerminal() {

  const terminalRef =
    useRef<HTMLDivElement>(null);
  const [profiles, setProfiles] = useState<TerminalProfile[]>([]);
  const [activeProfile, setActiveProfile] = useState("powershell");

  useEffect(() => {
    window.electronAPI.getTerminalProfiles().then((data) => {
      setProfiles(data.profiles);
      setActiveProfile(data.activeProfile || data.profiles[0]?.id || "powershell");
    });
  }, []);

  useEffect(() => {

    if (!terminalRef.current)
      return;

    const term =
      new Terminal({

        cursorBlink: true,
        scrollback: 5000,
        allowTransparency: false,
        convertEol: true,

        theme: {
          background: "#020617",
          foreground: "#f8fafc",
          cursor: "#38bdf8",
          selectionBackground: "#1e40af55",
          black: "#1e293b",
          red: "#f87171",
          green: "#4ade80",
          yellow: "#fbbf24",
          blue: "#60a5fa",
          magenta: "#c084fc",
          cyan: "#22d3ee",
          white: "#f8fafc",
        },

        fontSize: 14,
        fontFamily: "'Cascadia Code', 'Fira Code', 'Consolas', monospace",
        lineHeight: 1.4,
      });

    const fitAddon = new FitAddon();

    term.loadAddon(fitAddon);

    term.open(terminalRef.current);
    term.focus();

    const shell =
      window.electronAPI.createTerminal(activeProfile);

    const disposeDataListener = shell.onData((data: string) => {
      term.write(data);
    });

    shell.start().then((data) => {
      setProfiles(data.profiles);
    });

    term.onData((data) => {
      shell.write(data);
    });

    const handleResize = () => {
      if (!terminalRef.current?.clientWidth || !terminalRef.current?.clientHeight) {
        return;
      }

      requestAnimationFrame(() => {
        fitAddon.fit();
        shell.resize(term.cols, term.rows);
      });
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(terminalRef.current);
    handleResize();

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
      disposeDataListener();
      term.dispose();
    };

  }, [activeProfile]);

  return (
    <div className="flex h-full flex-col bg-slate-950">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900 px-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Shell
          </span>
          <select
            value={activeProfile}
            onChange={(event) => setActiveProfile(event.target.value)}
            className="h-6 rounded border border-slate-700 bg-slate-800 px-2 text-xs text-slate-200 outline-none focus:border-cyan-500"
          >
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.label}
              </option>
            ))}
          </select>
        </div>

        <span className="text-[10px] text-slate-600">
          PowerShell / CMD / WSL / Docker
        </span>
      </div>

      <div
        ref={terminalRef}
        className="min-h-0 flex-1 p-2"
      />
    </div>
  );
}
