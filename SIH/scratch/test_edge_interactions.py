import subprocess
import time
import json
import urllib.request
import sys
import websocket

EDGE_PATH = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
PORT = 9222
URL = "http://localhost:8080"

print("Starting Edge process...")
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

msg_id = 1

try:
    req = urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list")
    tabs = json.loads(req.read().decode('utf-8'))
    page_tab = None
    for tab in tabs:
        if tab.get("type") == "page":
            page_tab = tab
            break
    
    if not page_tab:
        print("No page tab found!")
        proc.terminate()
        sys.exit(1)
        
    ws_url = page_tab["webSocketDebuggerUrl"]
    print(f"Connecting to CDP WebSocket: {ws_url}")
    
    ws = websocket.create_connection(ws_url)
    
    def send_cmd(method, params=None):
        global msg_id
        mid = msg_id
        msg_id += 1
        payload = {"id": mid, "method": method, "params": params or {}}
        ws.send(json.dumps(payload))
        return mid

    def get_response(target_id):
        while True:
            resp = json.loads(ws.recv())
            if resp.get("id") == target_id:
                return resp
            else:
                method = resp.get("method")
                if method in ["Console.messageAdded", "Runtime.exceptionThrown", "Log.entryAdded"]:
                    print("CDP EVENT:", json.dumps(resp, indent=2))

    send_cmd("Console.enable")
    send_cmd("Runtime.enable")
    send_cmd("Log.enable")
    send_cmd("Page.enable")

    time.sleep(1)

    print("\n--- CHECKING DOM STATE ON INITIAL LOAD ---")
    mid = send_cmd("Runtime.evaluate", {
        "expression": """
            JSON.stringify({
                hasErrorBanner: !!document.getElementById('asthitva-error-banner'),
                bannerText: document.getElementById('asthitva-error-banner')?.innerText || null,
                activeScreen: document.querySelector('.game-screen.active')?.id || 'none',
                hasUI: typeof window.AsthitvaUI !== 'undefined',
                hasGame: typeof window.AsthitvaGame !== 'undefined',
                hasStorage: typeof window.AsthitvaStorage !== 'undefined',
                hasData: typeof window.AsthitvaData !== 'undefined'
            })
        """
    })
    resp = get_response(mid)
    res_val = json.loads(resp['result']['result']['value'])
    print("Initial State:", json.dumps(res_val, indent=2))

    buttons_to_test = [
        ("Start Quest Button", "document.querySelector('[data-action=\"startQuest\"]')?.click()"),
        ("Return Home", "AsthitvaUI.showScreen('home')"),
        ("Mini Games Hub Button", "document.querySelector('[data-screen=\"challengeHub\"]')?.click()"),
        ("Return Home", "AsthitvaUI.showScreen('home')"),
        ("Historical Map Button", "document.querySelector('[data-screen=\"map\"]')?.click()"),
        ("Return Home", "AsthitvaUI.showScreen('home')"),
        ("Knowledge Codex Button", "document.querySelector('[data-screen=\"codex\"]')?.click()"),
        ("Return Home", "AsthitvaUI.showScreen('home')"),
        ("Heritage Honors Button", "document.querySelector('[data-screen=\"badges\"]')?.click()"),
        ("Return Home", "AsthitvaUI.showScreen('home')"),
        ("How to Play Button", "document.querySelector('[data-screen=\"help\"]')?.click()"),
        ("Return Home", "AsthitvaUI.showScreen('home')"),
        ("Direct Quiz Session Launch", "AsthitvaUI.startQuizSession()"),
        ("Return Home", "AsthitvaUI.showScreen('home')")
    ]

    for name, expr in buttons_to_test:
        print(f"\n--- TESTING ACTION: {name} ---")
        ws.settimeout(0.5)
        mid = send_cmd("Runtime.evaluate", {"expression": expr})
        try:
            get_response(mid)
        except Exception:
            pass
        
        ws.settimeout(0.5)
        try:
            while True:
                evt = json.loads(ws.recv())
                print("ACTION EVENT:", json.dumps(evt, indent=2))
        except Exception:
            pass

        mid = send_cmd("Runtime.evaluate", {
            "expression": """
                JSON.stringify({
                    hasErrorBanner: !!document.getElementById('asthitva-error-banner'),
                    bannerText: document.getElementById('asthitva-error-banner')?.innerText || null,
                    activeScreen: document.querySelector('.game-screen.active')?.id || 'none'
                })
            """
        })
        try:
            resp = get_response(mid)
            res_val = json.loads(resp['result']['result']['value'])
            print(f"State after {name}:", res_val)
        except Exception as e:
            print("Eval error:", e)

    ws.close()

except Exception as err:
    print("Error during CDP test:", err)

finally:
    proc.terminate()
    try:
        proc.wait(timeout=3)
    except Exception:
        proc.kill()

print("Test complete.")
