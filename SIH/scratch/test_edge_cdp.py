import subprocess
import time
import json
import urllib.request
import urllib.parse
import sys

EDGE_PATH = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
PORT = 9222
URL = "http://localhost:8080"

print("Starting Edge in headless debugging mode...")
proc = subprocess.Popen([
    EDGE_PATH,
    "--headless=new",
    f"--remote-debugging-port={PORT}",
    "--remote-allow-origins=*",
    "--disable-gpu",
    "--no-sandbox",
    URL
], stdout=subprocess.PIPE, stderr=subprocess.PIPE)

time.sleep(2)

try:
    req = urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list")
    tabs = json.loads(req.read().decode('utf-8'))
    print("Edge tabs:", json.dumps(tabs, indent=2))
except Exception as e:
    print("Could not query Edge CDP port:", e)

# Clean up
proc.terminate()
try:
    proc.wait(timeout=3)
except Exception:
    proc.kill()

print("Edge test complete.")
