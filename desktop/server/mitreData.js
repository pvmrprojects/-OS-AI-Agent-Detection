export const mitreTechniques = [

  // Execution
  { keyword: "powershell", tactic: "Execution", technique: "PowerShell", techniqueId: "T1059.001" },
  { keyword: "cmd.exe", tactic: "Execution", technique: "Command and Scripting Interpreter", techniqueId: "T1059" },
  { keyword: "wscript", tactic: "Execution", technique: "Visual Basic Script", techniqueId: "T1059.005" },
  { keyword: "cscript", tactic: "Execution", technique: "Visual Basic Script", techniqueId: "T1059.005" },
  { keyword: "mshta.exe", tactic: "Execution", technique: "Mshta", techniqueId: "T1218.005" },
  { keyword: "msiexec", tactic: "Execution", technique: "Msiexec", techniqueId: "T1218.007" },
  { keyword: "rundll32", tactic: "Execution", technique: "Rundll32", techniqueId: "T1218.011" },
  { keyword: "exec(", tactic: "Execution", technique: "Command and Scripting Interpreter", techniqueId: "T1059" },
  { keyword: "subprocess", tactic: "Execution", technique: "Command and Scripting Interpreter", techniqueId: "T1059" },

  // Persistence
  { keyword: "reg add", tactic: "Persistence", technique: "Registry Run Keys", techniqueId: "T1547.001" },
  { keyword: "hkcu\\software\\microsoft\\windows\\currentversion\\run", tactic: "Persistence", technique: "Registry Run Keys", techniqueId: "T1547.001" },
  { keyword: "hklm\\software\\microsoft\\windows\\currentversion\\run", tactic: "Persistence", technique: "Registry Run Keys", techniqueId: "T1547.001" },
  { keyword: "schtasks", tactic: "Persistence", technique: "Scheduled Task", techniqueId: "T1053.005" },
  { keyword: "crontab", tactic: "Persistence", technique: "Cron", techniqueId: "T1053.003" },
  { keyword: "startup folder", tactic: "Persistence", technique: "Startup Folder", techniqueId: "T1547.001" },
  { keyword: "service install", tactic: "Persistence", technique: "Windows Service", techniqueId: "T1543.003" },
  { keyword: "sc create", tactic: "Persistence", technique: "Windows Service", techniqueId: "T1543.003" },
  { keyword: "/etc/rc.local", tactic: "Persistence", technique: "RC Scripts", techniqueId: "T1037.004" },

  // Privilege Escalation
  { keyword: "setuid", tactic: "Privilege Escalation", technique: "Setuid and Setgid", techniqueId: "T1548.001" },
  { keyword: "sudo", tactic: "Privilege Escalation", technique: "Sudo and Sudo Caching", techniqueId: "T1548.003" },
  { keyword: "runas", tactic: "Privilege Escalation", technique: "Access Token Manipulation", techniqueId: "T1134" },
  { keyword: "bypass uac", tactic: "Privilege Escalation", technique: "Bypass User Account Control", techniqueId: "T1548.002" },
  { keyword: "token impersonation", tactic: "Privilege Escalation", technique: "Access Token Manipulation", techniqueId: "T1134" },

  // Defense Evasion
  { keyword: "base64", tactic: "Defense Evasion", technique: "Obfuscated Files or Information", techniqueId: "T1027" },
  { keyword: "xor", tactic: "Defense Evasion", technique: "Obfuscated Files or Information", techniqueId: "T1027" },
  { keyword: "obfuscate", tactic: "Defense Evasion", technique: "Obfuscated Files or Information", techniqueId: "T1027" },
  { keyword: "certutil", tactic: "Defense Evasion", technique: "Deobfuscate/Decode Files", techniqueId: "T1140" },
  { keyword: "disable-antivirus", tactic: "Defense Evasion", technique: "Impair Defenses", techniqueId: "T1562" },
  { keyword: "stop-service", tactic: "Defense Evasion", technique: "Impair Defenses", techniqueId: "T1562" },
  { keyword: "wevtutil", tactic: "Defense Evasion", technique: "Clear Windows Event Logs", techniqueId: "T1070.001" },
  { keyword: "clear-eventlog", tactic: "Defense Evasion", technique: "Clear Windows Event Logs", techniqueId: "T1070.001" },
  { keyword: "timestomp", tactic: "Defense Evasion", technique: "Timestomp", techniqueId: "T1070.006" },

  // Credential Access
  { keyword: "mimikatz", tactic: "Credential Access", technique: "OS Credential Dumping", techniqueId: "T1003" },
  { keyword: "lsass", tactic: "Credential Access", technique: "LSASS Memory", techniqueId: "T1003.001" },
  { keyword: "hashdump", tactic: "Credential Access", technique: "SAM Database", techniqueId: "T1003.002" },
  { keyword: "ntds.dit", tactic: "Credential Access", technique: "NTDS", techniqueId: "T1003.003" },
  { keyword: "keylog", tactic: "Credential Access", technique: "Keylogging", techniqueId: "T1056.001" },
  { keyword: "credential", tactic: "Credential Access", technique: "Credentials from Password Stores", techniqueId: "T1555" },
  { keyword: "password spray", tactic: "Credential Access", technique: "Password Spraying", techniqueId: "T1110.003" },
  { keyword: "brute force", tactic: "Credential Access", technique: "Brute Force", techniqueId: "T1110" },

  // Discovery
  { keyword: "nmap", tactic: "Discovery", technique: "Network Service Scanning", techniqueId: "T1046" },
  { keyword: "net view", tactic: "Discovery", technique: "Remote System Discovery", techniqueId: "T1018" },
  { keyword: "ipconfig", tactic: "Discovery", technique: "System Network Configuration Discovery", techniqueId: "T1016" },
  { keyword: "ifconfig", tactic: "Discovery", technique: "System Network Configuration Discovery", techniqueId: "T1016" },
  { keyword: "whoami", tactic: "Discovery", technique: "System Owner/User Discovery", techniqueId: "T1033" },
  { keyword: "systeminfo", tactic: "Discovery", technique: "System Information Discovery", techniqueId: "T1082" },
  { keyword: "tasklist", tactic: "Discovery", technique: "Process Discovery", techniqueId: "T1057" },
  { keyword: "ps aux", tactic: "Discovery", technique: "Process Discovery", techniqueId: "T1057" },
  { keyword: "netstat", tactic: "Discovery", technique: "System Network Connections Discovery", techniqueId: "T1049" },
  { keyword: "arp -a", tactic: "Discovery", technique: "Remote System Discovery", techniqueId: "T1018" },

  // Lateral Movement
  { keyword: "psexec", tactic: "Lateral Movement", technique: "SMB/Windows Admin Shares", techniqueId: "T1021.002" },
  { keyword: "wmiexec", tactic: "Lateral Movement", technique: "Windows Management Instrumentation", techniqueId: "T1047" },
  { keyword: "ssh ", tactic: "Lateral Movement", technique: "Remote Services: SSH", techniqueId: "T1021.004" },
  { keyword: "rdp", tactic: "Lateral Movement", technique: "Remote Desktop Protocol", techniqueId: "T1021.001" },
  { keyword: "pass-the-hash", tactic: "Lateral Movement", technique: "Pass the Hash", techniqueId: "T1550.002" },
  { keyword: "pass the ticket", tactic: "Lateral Movement", technique: "Pass the Ticket", techniqueId: "T1550.003" },

  // Collection
  { keyword: "clipboard", tactic: "Collection", technique: "Clipboard Data", techniqueId: "T1115" },
  { keyword: "screenshot", tactic: "Collection", technique: "Screen Capture", techniqueId: "T1113" },
  { keyword: "audio capture", tactic: "Collection", technique: "Audio Capture", techniqueId: "T1123" },
  { keyword: "zip -r", tactic: "Collection", technique: "Archive Collected Data", techniqueId: "T1560" },
  { keyword: "compress-archive", tactic: "Collection", technique: "Archive Collected Data", techniqueId: "T1560" },

  // Command and Control
  { keyword: "reverse shell", tactic: "Command and Control", technique: "Non-Standard Port", techniqueId: "T1571" },
  { keyword: "nc -e", tactic: "Command and Control", technique: "Non-Application Layer Protocol", techniqueId: "T1095" },
  { keyword: "netcat", tactic: "Command and Control", technique: "Non-Application Layer Protocol", techniqueId: "T1095" },
  { keyword: "beacon", tactic: "Command and Control", technique: "Web Protocols", techniqueId: "T1071.001" },
  { keyword: "c2", tactic: "Command and Control", technique: "Web Protocols", techniqueId: "T1071.001" },
  { keyword: "dns tunnel", tactic: "Command and Control", technique: "DNS", techniqueId: "T1071.004" },

  // Exfiltration
  { keyword: "curl -d", tactic: "Exfiltration", technique: "Exfiltration Over Web Service", techniqueId: "T1567" },
  { keyword: "ftp ", tactic: "Exfiltration", technique: "Exfiltration Over Alternative Protocol", techniqueId: "T1048" },
  { keyword: "wget --post", tactic: "Exfiltration", technique: "Exfiltration Over Web Service", techniqueId: "T1567" },
  { keyword: "exfil", tactic: "Exfiltration", technique: "Exfiltration Over Web Service", techniqueId: "T1567" },

  // Impact
  { keyword: "ransomware", tactic: "Impact", technique: "Data Encrypted for Impact", techniqueId: "T1486" },
  { keyword: "encrypt", tactic: "Impact", technique: "Data Encrypted for Impact", techniqueId: "T1486" },
  { keyword: "wipe", tactic: "Impact", technique: "Disk Wipe", techniqueId: "T1561" },
  { keyword: "format c:", tactic: "Impact", technique: "Disk Wipe", techniqueId: "T1561" },
  { keyword: "ddos", tactic: "Impact", technique: "Network Denial of Service", techniqueId: "T1498" },
  { keyword: "rm -rf", tactic: "Impact", technique: "Data Destruction", techniqueId: "T1485" },
  { keyword: "del /f /s /q", tactic: "Impact", technique: "Data Destruction", techniqueId: "T1485" },

  // Initial Access
  { keyword: "phishing", tactic: "Initial Access", technique: "Spearphishing Link", techniqueId: "T1566.002" },
  { keyword: "macro", tactic: "Initial Access", technique: "Spearphishing Attachment", techniqueId: "T1566.001" },
  { keyword: "exploit", tactic: "Initial Access", technique: "Exploit Public-Facing Application", techniqueId: "T1190" },
  { keyword: "sql injection", tactic: "Initial Access", technique: "Exploit Public-Facing Application", techniqueId: "T1190" },
  { keyword: "sqlmap", tactic: "Initial Access", technique: "Exploit Public-Facing Application", techniqueId: "T1190" },
  { keyword: "metasploit", tactic: "Initial Access", technique: "Exploit Public-Facing Application", techniqueId: "T1190" },
  { keyword: "msfvenom", tactic: "Initial Access", technique: "Exploit Public-Facing Application", techniqueId: "T1190" },
  { keyword: "shellshock", tactic: "Initial Access", technique: "Exploit Public-Facing Application", techniqueId: "T1190" },

];