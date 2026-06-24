const PLATFORMS = [
  {
    name: "Linux / Ubuntu",
    type: "Server OS",
    status: "Connector planned",
    updateModel: "SSH package inventory, CVE mapping, hardening checks",
  },
  {
    name: "Windows",
    type: "Endpoint / Server OS",
    status: "Connector planned",
    updateModel: "WinRM inventory, patch visibility, security baseline checks",
  },
  {
    name: "Parrot OS",
    type: "Security Workstation",
    status: "Lab profile",
    updateModel: "Tool inventory, lab isolation checks, package freshness",
  },
  {
    name: "pfSense",
    type: "Firewall Platform",
    status: "Connector planned",
    updateModel: "API/config backup, rules review, firmware visibility",
  },
  {
    name: "Metasploitable 2",
    type: "Training Target",
    status: "Lab only",
    updateModel: "Keep intentionally vulnerable, isolate from production",
  },
];

const ROADMAP = [
  "Asset inventory for owned servers, VMs, containers, and appliances",
  "Version and patch checks through official package managers or platform APIs",
  "Safe lab profiles for vulnerable targets, separated from production assets",
  "Connector health, credential vaulting, and audit logs before remote actions",
  "One-click reports for exposure, missing patches, and hardening gaps",
];

export default function PlatformManagerPanel() {
  return (
    <div className="flex h-full flex-col bg-slate-950 p-3">
      <div className="mb-3 shrink-0">
        <span className="text-xs font-medium uppercase tracking-wider text-teal-400">
          Platform Manager
        </span>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
          Manage owned infrastructure and isolated cybersecurity labs from one place.
        </p>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2 shrink-0">
        <div className="rounded border border-slate-800 bg-slate-900 p-2">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Mode</p>
          <p className="mt-1 text-xs font-semibold text-teal-300">Defensive Ops</p>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900 p-2">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Scope</p>
          <p className="mt-1 text-xs font-semibold text-slate-200">Owned Assets</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {PLATFORMS.map((platform) => (
          <div key={platform.name} className="rounded border border-slate-800 bg-slate-900 p-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-100">{platform.name}</p>
                <p className="text-[10px] text-slate-500">{platform.type}</p>
              </div>
              <span className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400">
                {platform.status}
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
              {platform.updateModel}
            </p>
          </div>
        ))}

        <div className="rounded border border-slate-800 bg-slate-900 p-2.5">
          <p className="text-xs font-semibold text-slate-100">Required next features</p>
          <div className="mt-2 space-y-1.5">
            {ROADMAP.map((item) => (
              <div key={item} className="flex gap-2 text-[11px] leading-relaxed text-slate-400">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
