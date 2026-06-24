type Finding = {
  id?: string;
  severity?: string;
  title?: string;
  fix?: string;
};

type Technique = {
  framework?: string;
  keyword?: string;
  tactic?: string;
  technique?: string;
  techniqueId?: string;
  mitigation?: string;
};

type FrameworkSummary = {
  engine?: string;
  aiRequired?: boolean;
  frameworks?: {
    name: string;
    purpose: string;
    matches: number;
  }[];
  recommendedNextSteps?: string[];
};

type AnalysisResult = {
  status?: string;
  analysisMode?: string;
  aiEngine?: string;
  warning?: string;
  localFindings?: Finding[];
  attackMatches?: Technique[];
  atlasMatches?: Technique[];
  mappedTechniques?: Technique[];
  frameworkSummary?: FrameworkSummary;
  result?: string;
  aiAnalysis?: string | null;
};

interface AnalysisDashboardProps {
  title: string;
  accent: "red" | "purple";
  rawResult: string;
  emptyText: string;
}

const SEVERITY_ORDER = ["critical", "high", "medium", "low"];

const SEVERITY_STYLE: Record<string, string> = {
  critical: "bg-red-500",
  high: "bg-orange-400",
  medium: "bg-yellow-400",
  low: "bg-blue-400",
};

const ACCENT_STYLE = {
  red: {
    text: "text-red-400",
    border: "border-red-800",
    bg: "bg-red-950/20",
    bar: "bg-red-500",
  },
  purple: {
    text: "text-purple-400",
    border: "border-purple-800",
    bg: "bg-purple-950/20",
    bar: "bg-purple-500",
  },
};

function parseResult(rawResult: string): AnalysisResult | null {
  if (!rawResult) return null;

  try {
    return JSON.parse(rawResult);
  } catch {
    return {
      status: "error",
      warning: rawResult,
    };
  }
}

function severityCounts(findings: Finding[]) {
  return SEVERITY_ORDER.map((severity) => ({
    severity,
    count: findings.filter((finding) => (finding.severity || "").toLowerCase() === severity).length,
  }));
}

function uniqueTechniques(items: Technique[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.framework || ""}:${item.techniqueId || ""}:${item.technique || ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export default function AnalysisDashboard({
  title,
  accent,
  rawResult,
  emptyText,
}: AnalysisDashboardProps) {
  const data = parseResult(rawResult);
  const styles = ACCENT_STYLE[accent];

  if (!data) {
    return (
      <p className="text-xs text-slate-500 text-center mt-8">
        {emptyText}
      </p>
    );
  }

  const localFindings = data.localFindings || [];
  const attackMatches = uniqueTechniques(data.attackMatches || data.mappedTechniques || []);
  const atlasMatches = uniqueTechniques(data.atlasMatches || []);
  const allTechniques = [...attackMatches, ...atlasMatches];
  const counts = severityCounts(localFindings);
  const maxSeverityCount = Math.max(...counts.map((item) => item.count), 1);

  return (
    <div className="h-full overflow-auto p-3">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${styles.bar}`} />
            <span className={`text-xs font-semibold uppercase tracking-wider ${styles.text}`}>
              {title}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {data.analysisMode || "framework-first"} engine | AI {data.aiEngine || "unknown"}
          </p>
        </div>

        <div className="flex gap-2">
          <Metric label="Findings" value={localFindings.length} />
          <Metric label="ATT&CK" value={attackMatches.length} />
          <Metric label="ATLAS" value={atlasMatches.length} />
        </div>
      </div>

      {data.warning && (
        <div className={`mb-3 rounded border ${styles.border} ${styles.bg} px-3 py-2 text-[11px] text-slate-300`}>
          {data.warning}
        </div>
      )}

      <div className="grid grid-cols-[220px_1fr_1fr] gap-3">
        <section className="space-y-3">
          <div className="rounded border border-slate-800 bg-slate-900 p-2.5">
            <p className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">Severity</p>
            <div className="space-y-2">
              {counts.map((item) => (
                <div key={item.severity}>
                  <div className="mb-1 flex justify-between text-[10px] capitalize text-slate-400">
                    <span>{item.severity}</span>
                    <span>{item.count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded bg-slate-800">
                    <div
                      className={`h-full ${SEVERITY_STYLE[item.severity]}`}
                      style={{ width: `${(item.count / maxSeverityCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded border border-slate-800 bg-slate-900 p-2.5">
            <p className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">Frameworks</p>
            <div className="space-y-1.5">
              {(data.frameworkSummary?.frameworks || []).map((framework) => (
                <div key={framework.name} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate text-slate-300" title={framework.purpose}>{framework.name}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-400">{framework.matches}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="min-w-0 rounded border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 px-2.5 py-2">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Findings & Fixes</p>
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-800">
            {localFindings.length === 0 ? (
              <p className="p-3 text-xs text-slate-500">No local rule findings.</p>
            ) : localFindings.map((finding, index) => (
              <div key={`${finding.id || finding.title}-${index}`} className="p-2.5">
                <div className="mb-1 flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${SEVERITY_STYLE[(finding.severity || "low").toLowerCase()] || "bg-slate-500"}`} />
                  <span className="text-xs font-semibold text-slate-100">{finding.title}</span>
                  <span className="ml-auto text-[10px] uppercase text-slate-500">{finding.severity}</span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-400">{finding.fix}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="min-w-0 rounded border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 px-2.5 py-2">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">ATT&CK / ATLAS Techniques</p>
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-800">
            {allTechniques.length === 0 ? (
              <p className="p-3 text-xs text-slate-500">No framework matches.</p>
            ) : allTechniques.map((item, index) => (
              <div key={`${item.framework}-${item.techniqueId}-${index}`} className="p-2.5">
                <div className="mb-1 flex items-center gap-2">
                  <span className={`rounded px-1.5 py-0.5 text-[10px] ${item.framework === "MITRE ATLAS" ? "bg-cyan-950 text-cyan-300" : "bg-violet-950 text-violet-300"}`}>
                    {item.framework || "MITRE"}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">{item.techniqueId}</span>
                </div>
                <p className="text-xs font-semibold text-slate-100">{item.technique}</p>
                <p className="mt-0.5 text-[10px] text-slate-500">{item.tactic} | keyword: {item.keyword}</p>
                {item.mitigation && (
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{item.mitigation}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {data.aiAnalysis && (
        <section className="mt-3 rounded border border-slate-800 bg-slate-900 p-2.5">
          <p className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">AI Narrative</p>
          <pre className="whitespace-pre-wrap text-[11px] leading-relaxed text-slate-300">{data.aiAnalysis}</pre>
        </section>
      )}

      {data.result && !data.aiAnalysis && (
        <section className="mt-3 rounded border border-slate-800 bg-slate-900 p-2.5">
          <p className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">Summary</p>
          <p className="text-[11px] leading-relaxed text-slate-300">{data.result}</p>
        </section>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="min-w-16 rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-right">
      <p className="text-[10px] uppercase tracking-wider text-slate-500">{label}</p>
      <p className="text-sm font-semibold text-slate-100">{value}</p>
    </div>
  );
}
