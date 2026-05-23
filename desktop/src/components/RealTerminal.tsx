import { useEffect, useRef }
from "react";

import { Terminal }
from "xterm";

import { FitAddon }
from "xterm-addon-fit";

import "xterm/css/xterm.css";

export default function RealTerminal() {

  const terminalRef =
    useRef<HTMLDivElement>(null);

  useEffect(() => {

    if (!terminalRef.current)
      return;

    const term =
      new Terminal({

        cursorBlink: true,
        scrollback: 5000,
        allowTransparency: false,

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

    fitAddon.fit();

    const shell =
      window.electronAPI.createTerminal();

    shell.onData((data: string) => {
      term.write(data);
    });

    term.onData((data) => {
      shell.write(data);
    });

    const handleResize = () => {
      fitAddon.fit();
      const { cols, rows } = term;
      if (shell.resize) {
        shell.resize(cols, rows);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      term.dispose();
    };

  }, []);

  return (
    <div
      ref={terminalRef}
      className="w-full h-full"
    />
  );
}