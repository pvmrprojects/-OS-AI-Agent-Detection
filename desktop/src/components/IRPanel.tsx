import { useState } from "react";

interface Step { id: string; text: string; done: boolean; }
interface Playbook { name: string; color: string; phase: string[]; steps: Record<string, string[]>; }

const PLAYBOOKS: Playbook[] = [
  {
    name: "Ransomware",
    color: "text-red-400",
    phase: ["Detect", "Contain", "Eradicate", "Recover", "Post-Incident"],
    steps: {
      "Detect":        ["Identify encrypted files or ransom note", "Determine affected systems and shares", "Identify patient zero (initial infected host)", "Check backup integrity", "Review EDR/AV alerts for ransomware indicators"],
      "Contain":       ["Isolate infected hosts from network immediately", "Disable affected user accounts", "Block C2 IPs/domains at firewall", "Suspend backup jobs (prevent backup encryption)", "Disable remote access (RDP, VPN) until clean"],
      "Eradicate":     ["Identify ransomware family and variant", "Remove malicious binaries and scheduled tasks", "Reset all credentials (domain admin first)", "Patch exploited vulnerabilities", "Scan all systems with updated signatures"],
      "Recover":       ["Restore from last known-good backup", "Validate restored data integrity", "Re-enable systems in stages with monitoring", "Force password reset for all users", "Enable enhanced logging"],
      "Post-Incident": ["Document timeline of the attack", "Submit sample to AV vendors/sandbox", "Notify authorities if required (GDPR etc.)", "Conduct tabletop exercise with lessons learned", "Update IR playbook"],
    },
  },
  {
    name: "Data Breach",
    color: "text-orange-400",
    phase: ["Identify", "Contain", "Assess", "Notify", "Remediate"],
    steps: {
      "Identify":  ["Confirm that a breach occurred", "Identify what data was accessed/exfiltrated", "Determine how access was obtained", "Identify affected users/records count", "Preserve all logs and evidence"],
      "Contain":   ["Revoke compromised credentials immediately", "Block attacker IP addresses", "Close exploited vulnerabilities", "Terminate active attacker sessions", "Enable MFA on all critical accounts"],
      "Assess":    ["Classify sensitivity of exposed data (PII, PHI, financial)", "Determine geographic scope (GDPR, CCPA applicability)", "Assess business and legal impact", "Engage legal counsel", "Document chain of custody for evidence"],
      "Notify":    ["Notify DPO/legal team within 24 hours", "Prepare regulatory notification (72h for GDPR)", "Draft breach notification for affected individuals", "Notify cyber insurance carrier", "Prepare public statement if required"],
      "Remediate": ["Patch all identified vulnerabilities", "Implement additional access controls", "Deploy DLP solution", "Conduct security awareness training", "Audit all third-party access"],
    },
  },
  {
    name: "Phishing Attack",
    color: "text-yellow-400",
    phase: ["Triage", "Contain", "Analyze", "Remediate", "Educate"],
    steps: {
      "Triage":   ["Collect phishing email sample (headers + body)", "Identify all recipients using email DLP/gateway logs", "Check if any user clicked link or opened attachment", "Determine if credentials were entered"],
      "Contain":  ["Block sender domain/IP in email gateway", "Quarantine emails still in mailboxes", "Reset passwords for users who submitted credentials", "Revoke active sessions for compromised accounts", "Block malicious URL/domain at proxy/DNS"],
      "Analyze":  ["Submit URL to VirusTotal, URLScan.io", "Analyze attachment in sandbox (Any.run, Hybrid Analysis)", "Extract IOCs (IPs, domains, hashes) from email", "Check WHOIS for phishing domain registration date", "Identify targeted campaign theme (brand, executive)"],
      "Remediate":["Enable MFA for all affected accounts", "Force password reset for all recipients", "Review email security controls (SPF, DKIM, DMARC)", "Tune email filtering rules"],
      "Educate":  ["Send targeted phishing awareness training", "Run simulated phishing campaign follow-up", "Update security awareness policy", "Report phishing domain to registrar/hosting provider"],
    },
  },
  {
    name: "Insider Threat",
    color: "text-purple-400",
    phase: ["Detect", "Investigate", "Contain", "Legal", "Remediate"],
    steps: {
      "Detect":      ["Review DLP alerts for unusual data transfers", "Check UEBA alerts for behavioural anomalies", "Review after-hours access logs", "Monitor USB/removable media usage", "Cross-reference HR events (resignation, termination)"],
      "Investigate": ["Preserve forensic evidence before alerting subject", "Collect endpoint forensic image", "Review email, messaging, and file access logs", "Determine scope and intent (malicious vs negligent)", "Engage HR and legal before interviewing subject"],
      "Contain":     ["Revoke access to sensitive systems immediately", "Disable VPN and remote access", "Preserve mailbox as legal hold", "Remove elevated privileges"],
      "Legal":       ["Engage legal counsel and HR", "Determine if law enforcement notification required", "Document evidence chain of custody", "Prepare termination or disciplinary action per policy"],
      "Remediate":   ["Audit least-privilege access across all systems", "Review offboarding process", "Implement role-based access controls", "Enable privileged user monitoring"],
    },
  },
  {
    name: "DDoS Attack",
    color: "text-cyan-400",
    phase: ["Detect", "Mitigate", "Investigate", "Recover", "Harden"],
    steps: {
      "Detect":     ["Confirm service degradation or unavailability", "Identify attack type (volumetric, protocol, application)", "Determine source IPs and attack vector", "Check upstream provider for traffic stats"],
      "Mitigate":   ["Enable DDoS protection service (Cloudflare, AWS Shield)", "Apply rate limiting at edge/WAF", "Block attacking IP ranges at upstream router", "Activate black hole routing if needed", "Contact ISP for upstream scrubbing"],
      "Investigate":["Capture network traffic for analysis", "Identify if DDoS is a smokescreen for another attack", "Check for simultaneous intrusion attempts", "Analyse botnet C2 patterns"],
      "Recover":    ["Gradually restore service after attack subsides", "Monitor for renewed attack patterns", "Restore full capacity with protections active"],
      "Harden":     ["Implement CDN with DDoS protection", "Configure auto-scaling for critical services", "Test DDoS response runbook", "Review BGP peering and anycast options"],
    },
  },
];

export default function IRPanel() {
  const [selected, setSelected] = useState(0);
  const [activePhase, setActivePhase] = useState(0);
  const [checks, setChecks] = useState<Record<string, boolean>>({});

  const playbook = PLAYBOOKS[selected];
  const phase = playbook.phase[activePhase];
  const steps: Step[] = (playbook.steps[phase] ?? []).map((text, i) => ({
    id: `${selected}-${activePhase}-${i}`,
    text,
    done: checks[`${selected}-${activePhase}-${i}`] ?? false,
  }));

  const doneCount = steps.filter(s => s.done).length;
  const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;

  const toggle = (id: string) => setChecks(prev => ({ ...prev, [id]: !prev[id] }));

  const resetPhase = () => {
    const updated = { ...checks };
    steps.forEach(s => delete updated[s.id]);
    setChecks(updated);
  };

  return (
    <div className="flex flex-col h-full p-3 bg-slate-950">

      <span className="text-xs font-medium text-teal-400 uppercase tracking-wider mb-2 shrink-0">Incident Response</span>

      {/* Playbook selector */}
      <div className="flex gap-1 mb-3 flex-wrap shrink-0">
        {PLAYBOOKS.map((pb, i) => (
          <button key={pb.name} onClick={() => { setSelected(i); setActivePhase(0); }}
            className={`text-[10px] px-2 py-1 rounded border transition ${selected === i ? `${pb.color} border-current bg-slate-800` : "text-slate-600 border-slate-700 hover:text-slate-400"}`}>
            {pb.name}
          </button>
        ))}
      </div>

      {/* Phase selector */}
      <div className="flex gap-1 mb-3 overflow-x-auto shrink-0">
        {playbook.phase.map((ph, i) => (
          <button key={ph} onClick={() => setActivePhase(i)}
            className={`text-[10px] px-2.5 py-1 rounded whitespace-nowrap transition border ${activePhase === i ? "bg-slate-700 border-slate-600 text-white" : "text-slate-500 border-transparent hover:text-slate-300"}`}>
            {i + 1}. {ph}
          </button>
        ))}
      </div>

      {/* Progress */}
      <div className="mb-3 shrink-0">
        <div className="flex items-center justify-between text-[10px] mb-1">
          <span className="text-slate-400">{phase} — {doneCount}/{steps.length} complete</span>
          <button onClick={resetPhase} className="text-slate-600 hover:text-slate-400 transition">Reset</button>
        </div>
        <div className="bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div className="h-full bg-teal-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Steps */}
      <div className="flex-1 overflow-y-auto space-y-1.5">
        {steps.map(step => (
          <div key={step.id} onClick={() => toggle(step.id)}
            className={`flex gap-2.5 p-2.5 rounded-lg border cursor-pointer transition select-none ${step.done ? "bg-teal-950/30 border-teal-900/50" : "bg-slate-900 border-slate-800 hover:border-slate-700"}`}>
            <div className={`w-4 h-4 shrink-0 rounded border-2 flex items-center justify-center mt-0.5 transition ${step.done ? "bg-teal-500 border-teal-500" : "border-slate-600"}`}>
              {step.done && <span className="text-[9px] text-white font-bold">✓</span>}
            </div>
            <p className={`text-[11px] leading-snug ${step.done ? "line-through text-slate-600" : "text-slate-300"}`}>{step.text}</p>
          </div>
        ))}
      </div>

    </div>
  );
}
