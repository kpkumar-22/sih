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

print("Starting Edge process for deep CDP error tracing...")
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

    def eval_js(code):
        mid = send_cmd("Runtime.evaluate", {"expression": code, "returnByValue": True})
        resp = get_response(mid)
        return resp.get("result", {}).get("result", {}).get("value")

    def drain_events(timeout=0.5):
        ws.settimeout(timeout)
        events = []
        try:
            while True:
                evt = json.loads(ws.recv())
                if evt.get("method") in ["Console.messageAdded", "Runtime.exceptionThrown"]:
                    events.append(evt)
        except Exception:
            pass
        return events

    # Test 1: Start Quest WITHOUT logging in
    print("\n================ TEST A: GUEST CLICK START EXPLORATION QUEST ================")
    eval_js("AstitvaStorage.logoutUser()")
    res_a = eval_js("""
        (function() {
            const btn = document.querySelector('#screen-home .btn-gold') || document.querySelector('.hero-actions button');
            if (btn) btn.click();
            return {
                activeScreen: document.querySelector('.game-screen.active')?.id,
                isAuthModalActive: document.getElementById('modal-auth')?.classList.contains('active'),
                errorBanner: document.getElementById('astitva-error-banner')?.innerText
            };
        })()
    """)
    print("State after Guest click Start Quest:", json.dumps(res_a, indent=2))
    for e in drain_events():
        print("CDP LOG/ERR:", json.dumps(e, indent=2))

    # Test 2: Login user and click Start Quest
    print("\n================ TEST B: LOGGED IN CLICK START EXPLORATION QUEST ================")
    eval_js("AstitvaStorage.registerUser({name: 'Test Custodian', email: 'test@astitva.in', username: 'custodian1', password: 'secret123', confirmPassword: 'secret123'})")
    eval_js("AstitvaStorage.loginUser('custodian1', 'secret123')")
    eval_js("AstitvaUI.updateAuthUI()")

    res_b = eval_js("""
        (function() {
            AstitvaUI.startQuest();
            return {
                activeScreen: document.querySelector('.game-screen.active')?.id,
                errorBanner: document.getElementById('astitva-error-banner')?.innerText,
                stageHeader: document.getElementById('stage-header')?.innerText,
                stageContentHtml: document.getElementById('stage-content')?.innerHTML?.slice(0, 200)
            };
        })()
    """)
    print("State after Logged-In Start Quest:", json.dumps(res_b, indent=2))
    for e in drain_events():
        print("CDP LOG/ERR:", json.dumps(e, indent=2))

    # Test 3: Go to Mini-Games Hub and click each game card
    print("\n================ TEST C: MINI-GAMES HUB CARD CLICKS ================")
    eval_js("AstitvaUI.showScreen('challengeHub')")
    cards_count = eval_js("document.querySelectorAll('.arcade-card').length")
    print(f"Mini-Games Hub cards count: {cards_count}")

    for idx in range(cards_count or 0):
        print(f"\n--- Clicking Arcade Card #{idx} ---")
        eval_js("AstitvaUI.showScreen('challengeHub')")
        eval_js(f"document.querySelectorAll('.arcade-card')[{idx}].click()")
        st_card = eval_js("""
            (function() {
                return {
                    activeScreen: document.querySelector('.game-screen.active')?.id,
                    errorBanner: document.getElementById('astitva-error-banner')?.innerText,
                    stageContentHtml: document.getElementById('stage-content')?.innerHTML?.slice(0, 150)
                };
            })()
        """)
        print(f"Card {idx} state:", json.dumps(st_card, indent=2))
        for e in drain_events():
            print("CDP LOG/ERR:", json.dumps(e, indent=2))

        # Test Back button on stage
        eval_js("AstitvaUI.goBack()")
        st_back = eval_js("document.querySelector('.game-screen.active')?.id")
        print(f"Screen after goBack(): {st_back}")

    ws.close()

except Exception as err:
    print("Trace error:", err)

finally:
    proc.terminate()
    try:
        proc.wait(timeout=3)
    except Exception:
        proc.kill()
