import { useEffect, useState } from "react";

interface Overview {
  hostname: string;
  platform: string;
  release: string;
  arch: string;
  uptimeSeconds: number;
  cpuModel: string;
  cpuCount: number;
  totalMemory: number;
  freeMemory: number;
  usedMemory: number;
  user: string;
  home: string;
}

interface NetInterface {
  name: string;
  family: string;
  address: string;
  netmask: string;
  mac: string;
  internal: boolean;
  cidr?: string;
}

interface ProcessInfo {
  Id: number | string;
  ProcessName: string;
  CPU?: number | string;
  WorkingSet?: number | string;
  Path?: string;
}

interface SoftwareInfo {
  DisplayName: string;
  DisplayVersion?: string;
  Publisher?: string;
  InstallDate?: string;
}

interface ServiceInfo {
  Name: string;
  DisplayName?: string;
  Status?: string;
  StartType?: string;
}

interface TaskInfo {
  id: string;
  label: string;
  description: string;
}

interface AuditEntry {
  id: string;
  timestamp: string;
  host: string;
  action: string;
  target: string;
  status: string;
  message?: string;
  completedAt?: string;
}

const formatBytes = (value: number) => {
  if (!Number.isFinite(value)) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = value;
  let unit = 0;

  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }

  return `${size.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
};

const formatUptime = (seconds: number) => {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${days}d ${hours}h ${minutes}m`;
};

export default function OpsConsolePanel() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [interfaces, setInterfaces] = useState<NetInterface[]>([]);
  const [processes, setProcesses] = useState<ProcessInfo[]>([]);
  const [software, setSoftware] = useState<SoftwareInfo[]>([]);
  const [services, setServices] = useState<ServiceInfo[]>([]);
  const [tasks, setTasks] = useState<TaskInfo[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [taskOutput, setTaskOutput] = useState("");
  const [runningTask, setRunningTask] = useState("");
  const [tab, setTab] = useState<"system" | "network" | "processes" | "software" | "services" | "tasks" | "audit">("system");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    setError("");

    try {
      const [overviewRes, networkRes, processRes, softwareRes, servicesRes, tasksRes, auditRes] = await Promise.all([
        fetch("http://localhost:3001/api/local-system/overview"),
        fetch("http://localhost:3001/api/local-system/network"),
        fetch("http://localhost:3001/api/local-system/processes"),
        fetch("http://localhost:3001/api/local-system/software"),
        fetch("http://localhost:3001/api/local-system/services"),
        fetch("http://localhost:3001/api/local-system/tasks"),
        fetch("http://localhost:3001/api/audit-log"),
      ]);

      if (!overviewRes.ok || !networkRes.ok || !processRes.ok || !softwareRes.ok || !servicesRes.ok || !tasksRes.ok || !auditRes.ok) {
        throw new Error("Local system API returned an error.");
      }

      const overviewData = await overviewRes.json();
      const networkData = await networkRes.json();
      const processData = await processRes.json();
      const softwareData = await softwareRes.json();
      const servicesData = await servicesRes.json();
      const tasksData = await tasksRes.json();
      const auditData = await auditRes.json();

      setOverview(overviewData);
      setInterfaces(networkData.interfaces || []);
      setProcesses(processData.processes || []);
      setSoftware(softwareData.software || []);
      setServices(servicesData.services || []);
      setTasks(tasksData.tasks || []);
      setAuditEntries(auditData.entries || []);
    } catch {
      setError("Unable to connect to the local operations API on port 3001.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const runTask = async (taskId: string) => {
    setRunningTask(taskId);
    setTaskOutput("");
    setError("");

    try {
      const response = await fetch("http://localhost:3001/api/local-system/tasks/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Task failed.");
      }

      setTaskOutput([data.stdout, data.stderr].filter(Boolean).join("\n"));
      const auditResponse = await fetch("http://localhost:3001/api/audit-log");
      const auditData = await auditResponse.json();
      setAuditEntries(auditData.entries || []);
    } catch {
      setError("Unable to run the selected task.");
    } finally {
      setRunningTask("");
    }
  };

  return (
    <div className="flex h-full flex-col bg-slate-950 p-3">
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-cyan-400">
            Ops Console
          </span>
          <p className="mt-1 text-[11px] text-slate-500">
            Local OS visibility for AegisForge host operations.
          </p>
        </div>
        <button
          onClick={refresh}
          disabled={loading}
          className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-slate-300 transition hover:bg-slate-700 disabled:opacity-40"
        >
          {loading ? "..." : "Refresh"}
        </button>
      </div>

      <div className="mb-3 grid grid-cols-4 gap-1.5 shrink-0">
        {(["system", "network", "processes", "software", "services", "tasks", "audit"] as const).map((item) => (
          <button
            key={item}
            onClick={() => setTab(item)}
            className={`rounded border px-1.5 py-1.5 text-[11px] capitalize transition ${
              tab === item
                ? "border-cyan-700 bg-cyan-950/50 text-cyan-200"
                : "border-slate-800 bg-slate-900 text-slate-500 hover:text-slate-300"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {error && (
        <p className="mb-3 rounded border border-red-900 bg-red-950/30 p-2 text-xs text-red-300">
          {error}
        </p>
      )}

      <div className="flex-1 overflow-y-auto pr-1">
        {tab === "system" && overview && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Metric label="Host" value={overview.hostname} />
              <Metric label="User" value={overview.user} />
              <Metric label="Platform" value={`${overview.platform} ${overview.release}`} />
              <Metric label="Arch" value={overview.arch} />
              <Metric label="CPU" value={`${overview.cpuCount} cores`} />
              <Metric label="Uptime" value={formatUptime(overview.uptimeSeconds)} />
            </div>
            <Metric label="CPU Model" value={overview.cpuModel} wide />
            <Metric label="Home" value={overview.home} wide />
            <div className="rounded border border-slate-800 bg-slate-900 p-2.5">
              <div className="mb-1 flex justify-between text-[10px] uppercase tracking-wider text-slate-500">
                <span>Memory</span>
                <span>{formatBytes(overview.usedMemory)} / {formatBytes(overview.totalMemory)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded bg-slate-800">
                <div
                  className="h-full bg-cyan-500"
                  style={{ width: `${Math.min((overview.usedMemory / overview.totalMemory) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {tab === "network" && (
          <div className="space-y-2">
            {interfaces.map((item, index) => (
              <div key={`${item.name}-${item.address}-${index}`} className="rounded border border-slate-800 bg-slate-900 p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-100">{item.name}</p>
                    <p className="font-mono text-[11px] text-cyan-300">{item.address}</p>
                  </div>
                  <span className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400">
                    {item.family}
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-slate-500">
                  {item.internal ? "Internal" : "External"} | {item.cidr || item.netmask} | {item.mac}
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === "processes" && (
          <div className="space-y-1">
            {processes.map((item) => (
              <div key={`${item.Id}-${item.ProcessName}`} className="grid grid-cols-[72px_1fr_80px] gap-2 rounded border border-slate-800 bg-slate-900 px-2 py-1.5 text-[11px]">
                <span className="font-mono text-slate-500">{item.Id}</span>
                <span className="truncate text-slate-200" title={item.Path || item.ProcessName}>
                  {item.ProcessName}
                </span>
                <span className="text-right text-slate-500">
                  {typeof item.WorkingSet === "number" ? formatBytes(item.WorkingSet) : item.WorkingSet || ""}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === "software" && (
          <div className="space-y-1">
            {software.map((item, index) => (
              <div key={`${item.DisplayName}-${index}`} className="rounded border border-slate-800 bg-slate-900 p-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-slate-100" title={item.DisplayName}>
                    {item.DisplayName}
                  </span>
                  {item.DisplayVersion && (
                    <span className="shrink-0 rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400">
                      {item.DisplayVersion}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-[10px] text-slate-500" title={item.Publisher || ""}>
                  {item.Publisher || "Unknown publisher"} {item.InstallDate ? `| ${item.InstallDate}` : ""}
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === "services" && (
          <div className="space-y-1">
            {services.map((item) => (
              <div key={item.Name} className="grid grid-cols-[1fr_72px_72px] gap-2 rounded border border-slate-800 bg-slate-900 px-2 py-1.5 text-[11px]">
                <span className="truncate text-slate-200" title={item.DisplayName || item.Name}>
                  {item.DisplayName || item.Name}
                </span>
                <span className={`text-right ${item.Status === "Running" || item.Status === "active" ? "text-emerald-400" : "text-slate-500"}`}>
                  {item.Status || ""}
                </span>
                <span className="truncate text-right text-slate-500">
                  {item.StartType || ""}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === "tasks" && (
          <div className="space-y-2">
            {tasks.map((item) => (
              <div key={item.id} className="rounded border border-slate-800 bg-slate-900 p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-100">{item.label}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{item.description}</p>
                  </div>
                  <button
                    onClick={() => runTask(item.id)}
                    disabled={!!runningTask}
                    className="shrink-0 rounded bg-cyan-700 px-2 py-1 text-[11px] text-white transition hover:bg-cyan-600 disabled:opacity-40"
                  >
                    {runningTask === item.id ? "Running" : "Run"}
                  </button>
                </div>
              </div>
            ))}

            {taskOutput && (
              <pre className="max-h-80 overflow-auto rounded border border-slate-800 bg-slate-950 p-2 text-[10px] leading-relaxed text-green-300 whitespace-pre-wrap">
                {taskOutput}
              </pre>
            )}
          </div>
        )}

        {tab === "audit" && (
          <div className="space-y-1">
            {auditEntries.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-500">No audited actions yet</p>
            )}
            {auditEntries.map((item) => (
              <div key={item.id} className="rounded border border-slate-800 bg-slate-900 p-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-100">{item.action}</p>
                    <p className="mt-1 text-[10px] text-slate-500">{item.target} | {item.host}</p>
                  </div>
                  <span className={`rounded border px-1.5 py-0.5 text-[10px] ${
                    item.status === "completed"
                      ? "border-emerald-800 text-emerald-300"
                      : item.status === "failed" || item.status === "denied"
                        ? "border-red-900 text-red-300"
                        : "border-slate-700 text-slate-400"
                  }`}>
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-slate-600">{new Date(item.timestamp).toLocaleString()}</p>
                {item.message && <p className="mt-1 text-[11px] text-slate-400">{item.message}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`rounded border border-slate-800 bg-slate-900 p-2.5 ${wide ? "col-span-2" : ""}`}>
      <p className="text-[10px] uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 truncate text-xs font-semibold text-slate-100" title={value}>
        {value}
      </p>
    </div>
  );
}
