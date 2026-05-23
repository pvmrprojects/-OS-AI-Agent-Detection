interface MitrePanelProps {
  result: string;
}

export default function MitrePanel({
  result,
}: MitrePanelProps) {

  return (
    <div className="h-64 border-t border-slate-800 bg-slate-950 p-4 overflow-y-auto">

      <h2 className="text-sm font-semibold mb-3 text-red-400">
        MITRE ATT&CK Analysis
      </h2>

      <pre className="text-xs whitespace-pre-wrap text-slate-300">
        {result || "No MITRE analysis yet."}
      </pre>

    </div>
  );
}