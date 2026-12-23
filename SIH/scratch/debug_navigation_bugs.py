import subprocess
import time
import json
import urllib.request
import sys
import websocket

EDGE_PATH = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
PORT = 9222
URL = "http://localhost:8080"

sys.stdout.reconfigure(encoding='utf-8')

print("Starting Edge process for Navigation Debugging...")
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

    send_cmd("Console.enable")
    send_cmd("Runtime.enable")
    send_cmd("Page.enable")

    time.sleep(1)

    # Listen to console messages
    ws.settimeout(0.5)

    def eval_js(code):
        mid = send_cmd("Runtime.evaluate", {"expression": code, "returnByValue": True})
        resp = get_response(mid)
        val = resp.get("result", {}).get("result", {}).get("value")
        return val

    # First log in a user so auth guard passes
    eval_js("AstitvaStorage.loginUser('custodian1', 'secret123') || (AstitvaStorage.registerUser({name: 'Test Custodian', email: 'test@astitva.in', username: 'custodian1', password: 'secret123', confirmPassword: 'secret123'}), AstitvaStorage.loginUser('custodian1', 'secret123'))")
    eval_js("AstitvaUI.updateAuthUI()")

    print("\n--- DEBUGGING ACTION 1: CLICK START EXPLORATION QUEST ---")
    ws.settimeout(0.5)
    eval_js("AstitvaUI.startQuest()")
    
    # Catch any console errors
    try:
        while True:
            evt = json.loads(ws.recv())
            if evt.get("method") in ["Console.messageAdded", "Runtime.exceptionThrown"]:
                print("CDP EVENT:", json.dumps(evt, indent=2))
    except Exception:
        pass

    st1 = json.loads(eval_js("""
        JSON.stringify({
            hasErrorBanner: !!(document.getElementById('astitva-error-banner') || document.getElementById('asthitva-error-banner')),
            bannerText: (document.getElementById('astitva-error-banner') || document.getElementById('asthitva-error-banner'))?.innerText || null,
            activeScreen: document.querySelector('.game-screen.active')?.id || 'none'
        })
    """))
    print("State after Start Quest:", json.dumps(st1, indent=2))

    print("\n--- DEBUGGING ACTION 2: OPEN MINI-GAMES HUB AND SELECT A GAME ---")
    eval_js("AstitvaUI.showScreen('challengeHub')")
    st_hub = json.loads(eval_js("""
        JSON.stringify({
            activeScreen: document.querySelector('.game-screen.active')?.id || 'none',
            arcadeCardsCount: document.querySelectorAll('.arcade-card').length
        })
    """))
    print("Mini-Games Hub state:", st_hub)

    # Click first arcade game card inside Mini-Games Hub
    eval_js("document.querySelectorAll('.arcade-card')[0]?.click()")

    st_game_click = json.loads(eval_js("""
        JSON.stringify({
            hasErrorBanner: !!(document.getElementById('astitva-error-banner') || document.getElementById('asthitva-error-banner')),
            bannerText: (document.getElementById('astitva-error-banner') || document.getElementById('asthitva-error-banner'))?.innerText || null,
            activeScreen: document.querySelector('.game-screen.active')?.id || 'none'
        })
    """))
    print("State after clicking arcade game card 0:", json.dumps(st_game_click, indent=2))

    ws.close()

except Exception as err:
    print("Debug error:", err)

finally:
    proc.terminate()
    try:
        proc.wait(timeout=3)
    except Exception:
        proc.kill()
