import * as Tabs from "@radix-ui/react-tabs";
import RealTerminal from "./RealTerminal";

interface BottomPanelProps {
  securityResult: string;
  mitreResult: string;
  outputLog?: string;
}

const TAB_STYLE =
  "px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 transition border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:text-white";

export default function BottomPanel({
  securityResult,
  mitreResult,
  outputLog,
}: BottomPanelProps) {

  return (
    <div className="h-72 border-t border-slate-800 bg-slate-950 shrink-0">

      <Tabs.Root defaultValue="terminal" className="flex flex-col h-full">

        {/* TAB BAR */}
        <Tabs.List className="flex border-b border-slate-800 bg-slate-900 shrink-0 px-2">

          <Tabs.Trigger value="terminal" className={TAB_STYLE}>
            Terminal
          </Tabs.Trigger>

          <Tabs.Trigger value="security" className={TAB_STYLE}>
            Security
            {securityResult && (
              <span className="ml-1.5 w-1.5 h-1.5 rounded-full bg-red-500 inline-block" />
            )}
          </Tabs.Trigger>

          <Tabs.Trigger value="mitre" className={TAB_STYLE}>
            MITRE ATT&amp;CK
            {mitreResult && (
              <span className="ml-1.5 w-1.5 h-1.5 rounded-full bg-purple-500 inline-block" />
            )}
          </Tabs.Trigger>

          <Tabs.Trigger value="output" className={TAB_STYLE}>
            Output
            {outputLog && (
              <span className="ml-1.5 w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
            )}
          </Tabs.Trigger>

        </Tabs.List>

        {/* TERMINAL */}
        <Tabs.Content value="terminal" className="flex-1 overflow-hidden">
          <RealTerminal />
        </Tabs.Content>

        {/* SECURITY */}
        <Tabs.Content value="security" className="flex-1 p-3 overflow-auto">
          {securityResult ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                <span className="text-xs font-semibold text-red-400 uppercase tracking-wider">Security Analysis</span>
              </div>
              <pre className="text-xs whitespace-pre-wrap text-slate-300 leading-relaxed">{securityResult}</pre>
            </div>
          ) : (
            <p className="text-xs text-slate-500 text-center mt-8">Click the Security button to analyze the current file</p>
          )}
        </Tabs.Content>

        {/* MITRE */}
        <Tabs.Content value="mitre" className="flex-1 p-3 overflow-auto">
          {mitreResult ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2 h-2 rounded-full bg-purple-500" />
                <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">MITRE ATT&amp;CK Mapping</span>
              </div>
              <pre className="text-xs whitespace-pre-wrap text-slate-300 leading-relaxed">{mitreResult}</pre>
            </div>
          ) : (
            <p className="text-xs text-slate-500 text-center mt-8">Click the MITRE button to map ATT&amp;CK techniques in the current file</p>
          )}
        </Tabs.Content>

        {/* OUTPUT */}
        <Tabs.Content value="output" className="flex-1 p-3 overflow-auto">
          {outputLog ? (
            <pre className="text-xs whitespace-pre-wrap text-green-300 font-mono leading-relaxed">{outputLog}</pre>
          ) : (
            <p className="text-xs text-slate-500 text-center mt-8">Output from sandbox execution will appear here</p>
          )}
        </Tabs.Content>

      </Tabs.Root>

    </div>
  );
}