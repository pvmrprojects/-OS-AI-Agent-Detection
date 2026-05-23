export const sampleFiles = [
  {
    id: 1,
    name: "recon.py",
    language: "python",
    content: `#!/usr/bin/env python3
"""
AegisForge — Recon Script Template
Passive reconnaissance using DNS, WHOIS, and HTTP headers.
"""

import socket
import urllib.request

TARGET = "example.com"

def resolve_dns(domain: str) -> str:
    try:
        ip = socket.gethostbyname(domain)
        print(f"[DNS] {domain} -> {ip}")
        return ip
    except socket.gaierror as e:
        print(f"[DNS ERROR] {e}")
        return ""

def grab_headers(domain: str) -> None:
    try:
        url = f"https://{domain}"
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            print(f"[HTTP] Status: {resp.status}")
            for key, val in resp.headers.items():
                print(f"  {key}: {val}")
    except Exception as e:
        print(f"[HTTP ERROR] {e}")

if __name__ == "__main__":
    resolve_dns(TARGET)
    grab_headers(TARGET)
`,
  },
  {
    id: 2,
    name: "port_scan.py",
    language: "python",
    content: `#!/usr/bin/env python3
"""
AegisForge — TCP Port Scanner
Fast multi-threaded port scanner for network discovery.
"""

import socket
import concurrent.futures
from typing import List

TARGET = "127.0.0.1"
PORTS = list(range(1, 1025))
TIMEOUT = 0.5

def scan_port(host: str, port: int) -> int | None:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(TIMEOUT)
            result = s.connect_ex((host, port))
            if result == 0:
                return port
    except OSError:
        pass
    return None

def scan_host(host: str, ports: List[int]) -> None:
    print(f"[*] Scanning {host} ({len(ports)} ports)...")
    open_ports = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=100) as executor:
        futures = {executor.submit(scan_port, host, p): p for p in ports}
        for future in concurrent.futures.as_completed(futures):
            result = future.result()
            if result:
                open_ports.append(result)

    for port in sorted(open_ports):
        try:
            service = socket.getservbyport(port)
        except OSError:
            service = "unknown"
        print(f"  [OPEN] {port}/tcp  ({service})")

    print(f"[*] Done. {len(open_ports)} open port(s) found.")

if __name__ == "__main__":
    scan_host(TARGET, PORTS)
`,
  },
  {
    id: 3,
    name: "hash_utils.py",
    language: "python",
    content: `#!/usr/bin/env python3
"""
AegisForge — Hash Utilities
Generate and verify file/string hashes for integrity checks.
"""

import hashlib
import hmac
import os

def hash_string(data: str, algorithm: str = "sha256") -> str:
    h = hashlib.new(algorithm)
    h.update(data.encode("utf-8"))
    return h.hexdigest()

def hash_file(filepath: str, algorithm: str = "sha256") -> str:
    h = hashlib.new(algorithm)
    with open(filepath, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            h.update(chunk)
    return h.hexdigest()

def hmac_sign(key: str, message: str) -> str:
    return hmac.new(key.encode(), message.encode(), hashlib.sha256).hexdigest()

def verify_hmac(key: str, message: str, signature: str) -> bool:
    expected = hmac_sign(key, message)
    return hmac.compare_digest(expected, signature)

if __name__ == "__main__":
    sample = "AegisForge Security Platform"
    print(f"MD5:    {hash_string(sample, 'md5')}")
    print(f"SHA1:   {hash_string(sample, 'sha1')}")
    print(f"SHA256: {hash_string(sample, 'sha256')}")

    key = os.urandom(32).hex()
    sig = hmac_sign(key, sample)
    print(f"HMAC:   {sig}")
    print(f"Verify: {verify_hmac(key, sample, sig)}")
`,
  },
  {
    id: 4,
    name: "log_analyzer.py",
    language: "python",
    content: `#!/usr/bin/env python3
"""
AegisForge — Log Analyzer
Parse auth logs for brute force, failed logins, and suspicious IPs.
"""

import re
from collections import defaultdict

SAMPLE_LOG = """
Jan 15 10:23:01 server sshd[1234]: Failed password for root from 192.168.1.50 port 22 ssh2
Jan 15 10:23:03 server sshd[1234]: Failed password for root from 192.168.1.50 port 22 ssh2
Jan 15 10:23:05 server sshd[1234]: Failed password for admin from 10.0.0.5 port 22 ssh2
Jan 15 10:23:07 server sshd[1235]: Accepted password for ubuntu from 172.16.0.1 port 22 ssh2
Jan 15 10:23:09 server sshd[1234]: Failed password for root from 192.168.1.50 port 22 ssh2
Jan 15 10:24:01 server sshd[1234]: Failed password for root from 185.220.101.45 port 22 ssh2
"""

FAILED_RE = re.compile(r"Failed password for (\\S+) from (\\S+)")
SUCCESS_RE = re.compile(r"Accepted password for (\\S+) from (\\S+)")

def analyze_log(log: str) -> None:
    failed = defaultdict(int)
    success = []

    for line in log.splitlines():
        m = FAILED_RE.search(line)
        if m:
            user, ip = m.group(1), m.group(2)
            failed[ip] += 1
            print(f"[FAIL]  {ip} -> user={user}")

        m = SUCCESS_RE.search(line)
        if m:
            user, ip = m.group(1), m.group(2)
            success.append((ip, user))
            print(f"[OK]    {ip} -> user={user}")

    print("\\n--- Brute Force Suspects (>2 failures) ---")
    for ip, count in sorted(failed.items(), key=lambda x: -x[1]):
        if count > 2:
            print(f"  {ip}: {count} failures  *** ALERT ***")

    print("\\n--- Successful Logins ---")
    for ip, user in success:
        print(f"  {ip}: {user}")

if __name__ == "__main__":
    analyze_log(SAMPLE_LOG)
`,
  },
  {
    id: 5,
    name: "payload_encoder.py",
    language: "python",
    content: `#!/usr/bin/env python3
"""
AegisForge — Payload Encoder / Decoder
Educational tool for understanding encoding techniques used in malware analysis.
"""

import base64
import binascii
import urllib.parse

def b64_encode(data: str) -> str:
    return base64.b64encode(data.encode()).decode()

def b64_decode(data: str) -> str:
    return base64.b64decode(data).decode()

def hex_encode(data: str) -> str:
    return binascii.hexlify(data.encode()).decode()

def hex_decode(data: str) -> str:
    return binascii.unhexlify(data).decode()

def url_encode(data: str) -> str:
    return urllib.parse.quote(data)

def rot13(data: str) -> str:
    result = []
    for c in data:
        if c.isalpha():
            offset = 65 if c.isupper() else 97
            result.append(chr((ord(c) - offset + 13) % 26 + offset))
        else:
            result.append(c)
    return "".join(result)

if __name__ == "__main__":
    sample = "echo 'AegisForge'"
    print(f"Original:    {sample}")
    print(f"Base64:      {b64_encode(sample)}")
    print(f"Hex:         {hex_encode(sample)}")
    print(f"URL-encoded: {url_encode(sample)}")
    print(f"ROT13:       {rot13(sample)}")
    print(f"Decode B64:  {b64_decode(b64_encode(sample))}")
`,
  },
];