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

print("Starting Edge process for 16 Mandatory Navigation & Feature Tests...")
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
test_results = {}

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

    # Helper: Ensure logged in or guest session
    eval_js("AstitvaStorage.loginGuest()")
    eval_js("AstitvaUI.updateAuthUI()")

    def get_app_state():
        return json.loads(eval_js("""
            JSON.stringify({
                activeScreen: document.querySelector('.game-screen.active')?.id || 'none',
                hasErrorBanner: !!(document.getElementById('astitva-error-banner') || document.getElementById('asthitva-error-banner')),
                bannerText: (document.getElementById('astitva-error-banner') || document.getElementById('asthitva-error-banner'))?.innerText || null,
                modalAuthActive: document.getElementById('modal-auth')?.classList.contains('active')
            })
        """))

    # TEST 1: Home -> Start Exploration Quest
    eval_js("AstitvaUI.showScreen('home')")
    eval_js("AstitvaUI.startQuest()")
    st1 = get_app_state()
    test_results["TEST 1: Start Exploration Quest"] = (st1["activeScreen"] == "screen-stage" and not st1["hasErrorBanner"])

    # TEST 2: Home -> Mini-Games Hub
    eval_js("AstitvaUI.showScreen('home')")
    eval_js("AstitvaUI.showScreen('challengeHub')")
    st2 = get_app_state()
    test_results["TEST 2: Open Mini-Games Hub"] = (st2["activeScreen"] == "screen-challengeHub" and not st2["hasErrorBanner"])

    # TEST 3: Mini-Games Hub -> Select Game 1 (Clue Hunt)
    eval_js("AstitvaUI.showScreen('challengeHub')")
    eval_js("document.querySelectorAll('.arcade-card')[0]?.click()")
    st3 = get_app_state()
    test_results["TEST 3: Mini-Games Hub -> Game 1"] = (st3["activeScreen"] == "screen-stage" and not st3["hasErrorBanner"])

    # TEST 4: Mini-Games Hub -> Select Game 2 (Chronological Order)
    eval_js("AstitvaUI.showScreen('challengeHub')")
    eval_js("document.querySelectorAll('.arcade-card')[1]?.click()")
    st4 = get_app_state()
    test_results["TEST 4: Mini-Games Hub -> Game 2"] = (st4["activeScreen"] == "screen-stage" and not st4["hasErrorBanner"])

    # TEST 5: Inside Mini-Game -> Back (Returns to Mini-Games Hub)
    eval_js("AstitvaUI.goBack()")
    st5 = get_app_state()
    test_results["TEST 5: Inside Mini-Game -> Back"] = (st5["activeScreen"] == "screen-challengeHub" and not st5["hasErrorBanner"])

    # TEST 6: Inside Mini-Game -> Home (Returns to Home)
    eval_js("AstitvaUI.showScreen('challengeHub')")
    eval_js("document.querySelectorAll('.arcade-card')[0]?.click()")
    eval_js("AstitvaUI.showScreen('home')")
    st6 = get_app_state()
    test_results["TEST 6: Inside Mini-Game -> Home"] = (st6["activeScreen"] == "screen-home" and not st6["hasErrorBanner"])

    # TEST 7: Exploration Quest -> Next stage
    eval_js("AstitvaUI.showScreen('home')")
    eval_js("AstitvaUI.startQuest()")
    eval_js("AstitvaUI.nextStep()")
    st7 = get_app_state()
    test_results["TEST 7: Exploration Quest -> Next Stage"] = (st7["activeScreen"] == "screen-stage" and not st7["hasErrorBanner"])

    # TEST 8: Exploration Quest -> Back
    eval_js("AstitvaUI.previousStep()")
    st8 = get_app_state()
    test_results["TEST 8: Exploration Quest -> Back"] = (st8["activeScreen"] in ["screen-stage", "screen-home", "screen-map"] and not st8["hasErrorBanner"])

    # TEST 9: Quiz
    eval_js("AstitvaUI.launchArcadeChallenge('typeQuiz')")
    st9 = get_app_state()
    test_results["TEST 9: Quiz Engine"] = (st9["activeScreen"] == "screen-stage" and not st9["hasErrorBanner"])

    # TEST 10: Match the Following
    eval_js("AstitvaUI.launchArcadeChallenge('typeMatch')")
    st10 = get_app_state()
    test_results["TEST 10: Match the Following"] = (st10["activeScreen"] == "screen-stage" and not st10["hasErrorBanner"])

    # TEST 11: Chronological Order
    eval_js("AstitvaUI.launchArcadeChallenge('typeChrono')")
    st11 = get_app_state()
    test_results["TEST 11: Chronological Order"] = (st11["activeScreen"] == "screen-stage" and not st11["hasErrorBanner"])

    # TEST 12: Historical Map
    eval_js("AstitvaUI.showScreen('map')")
    st12 = get_app_state()
    test_results["TEST 12: Historical Map"] = (st12["activeScreen"] == "screen-map" and not st12["hasErrorBanner"])

    # TEST 13: Knowledge Codex
    eval_js("AstitvaUI.showScreen('codex')")
    st13 = get_app_state()
    test_results["TEST 13: Knowledge Codex"] = (st13["activeScreen"] == "screen-codex" and not st13["hasErrorBanner"])

    # TEST 14: Heritage Honors
    eval_js("AstitvaUI.showScreen('badges')")
    st14 = get_app_state()
    test_results["TEST 14: Heritage Honors"] = (st14["activeScreen"] == "screen-badges" and not st14["hasErrorBanner"])

    # TEST 15: Login/Signup
    reg = eval_js("AstitvaStorage.registerUser({name: 'Tester', email: 'test16@astitva.in', username: 'tester16', password: 'pass123', confirmPassword: 'pass123'})")
    log = eval_js("AstitvaStorage.loginUser('tester16', 'pass123')")
    is_logged = eval_js("AstitvaStorage.isLoggedIn()")
    test_results["TEST 15: Login/Signup"] = (log.get("success") == True and is_logged == True)

    # TEST 16: Refresh browser
    send_cmd("Page.reload")
    time.sleep(1.5)
    st16 = get_app_state()
    test_results["TEST 16: Browser Refresh"] = (st16["activeScreen"] == "screen-home" and not st16["hasErrorBanner"])

    ws.close()

    print("\n================ 16 MANDATORY TESTS SUMMARY ================")
    all_passed = True
    for name, ok in test_results.items():
        status = "PASSED ✅" if ok else "FAILED ❌"
        print(f"{name}: {status}")
        if not ok:
            all_passed = False

    if all_passed:
        print("\nALL 16 MANDATORY TESTS PASSED PERFECTLY!")
    else:
        print("\nSOME TESTS FAILED! Please review failure trace above.")

except Exception as err:
    print("Test execution error:", err)

finally:
    proc.terminate()
    try:
        proc.wait(timeout=3)
    except Exception:
        proc.kill()
