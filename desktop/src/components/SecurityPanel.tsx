interface SecurityPanelProps {
  result: string;
}

export default function SecurityPanel({
  result,
}: SecurityPanelProps) {

  return (
    <div className="h-64 border-t border-slate-800 bg-slate-950 p-4 overflow-y-auto">

      <h2 className="text-sm font-semibold mb-3">
        Security Analysis
      </h2>

      <pre className="text-xs whitespace-pre-wrap text-slate-300">
        {result || "No analysis yet."}
      </pre>

    </div>
  );
}