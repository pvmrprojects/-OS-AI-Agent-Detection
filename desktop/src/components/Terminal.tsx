import { useEffect, useRef } from "react";
import { Terminal } from "xterm";
import { FitAddon } from "xterm-addon-fit";

import "xterm/css/xterm.css";

export default function AppTerminal() {
  const terminalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = new Terminal({
      theme: {
        background: "#000000",
      },
      fontSize: 14,
    });

    const fitAddon = new FitAddon();

    term.loadAddon(fitAddon);

    if (terminalRef.current) {
      term.open(terminalRef.current);
      fitAddon.fit();

      term.writeln("AegisForge Terminal");
      term.writeln("--------------------------");
      term.writeln("Security workspace initialized.");
      term.write("$ ");
    }

    return () => {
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