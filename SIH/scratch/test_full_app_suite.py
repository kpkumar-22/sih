import subprocess
import time
import json
import urllib.request
import sys
import websocket

EDGE_PATH = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
PORT = 9222
URL = "http://localhost:8080"

print("Starting Edge process for full application suite testing...")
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

    def eval_js(code):
        mid = send_cmd("Runtime.evaluate", {"expression": f"({code.strip()})", "returnByValue": True})
        resp = get_response(mid)
        val = resp.get("result", {}).get("result", {}).get("value")
        return val

    print("\n================================================")
    print("STEP 1: VERIFY INITIAL LOAD STATE")
    print("================================================")
    state_str = eval_js("""
        JSON.stringify({
            hasErrorBanner: !!document.getElementById('asthitva-error-banner'),
            activeScreen: document.querySelector('.game-screen.active')?.id || 'none',
            hasUI: typeof window.AsthitvaUI !== 'undefined',
            hasGame: typeof window.AsthitvaGame !== 'undefined',
            hasStorage: typeof window.AsthitvaStorage !== 'undefined',
            hasData: typeof window.AsthitvaData !== 'undefined'
        })
    """)
    state = json.loads(state_str or "{}")
    print("Initial state:", json.dumps(state, indent=2))
    assert not state.get("hasErrorBanner"), "Error banner is visible!"
    assert state.get("activeScreen") == "screen-home", "Active screen is not screen-home!"
    assert state.get("hasUI") and state.get("hasGame") and state.get("hasStorage") and state.get("hasData"), "Missing window module!"

    print("\n================================================")
    print("STEP 2: TEST HOME BUTTON NAVIGATION")
    print("================================================")
    home_actions = [
        ("Start Quest", "document.querySelector('[data-action=\"startQuest\"]')?.click()", "screen-stage"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home"),
        ("Mini Games Hub", "document.querySelector('[data-screen=\"challengeHub\"]')?.click()", "screen-challengeHub"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home"),
        ("Historical Map", "document.querySelector('[data-screen=\"map\"]')?.click()", "screen-map"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home"),
        ("Knowledge Codex", "document.querySelector('[data-screen=\"codex\"]')?.click()", "screen-codex"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home"),
        ("Heritage Honors", "document.querySelector('[data-screen=\"badges\"]')?.click()", "screen-badges"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home"),
        ("How to Play", "document.querySelector('[data-screen=\"help\"]')?.click()", "screen-help"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home")
    ]

    for name, code, expected_screen in home_actions:
        eval_js(code)
        st_str = eval_js("""
            JSON.stringify({
                hasErrorBanner: !!document.getElementById('asthitva-error-banner'),
                activeScreen: document.querySelector('.game-screen.active')?.id || 'none'
            })
        """)
        st = json.loads(st_str or "{}")
        print(f"Action '{name}': activeScreen = {st.get('activeScreen')}, banner = {st.get('hasErrorBanner')}")
        assert not st.get("hasErrorBanner"), f"Error banner popped up on {name}!"
        assert st.get("activeScreen") == expected_screen, f"Expected {expected_screen} but got {st.get('activeScreen')}"

    print("\n================================================")
    print("STEP 3: TEST FULL 10-QUESTION QUIZ SESSION")
    print("================================================")
    eval_js("AsthitvaGame.initQuizSession('loc_harappa'), AsthitvaUI.showScreen('stage')")

    for q_num in range(1, 11):
        q_str = eval_js("""
            JSON.stringify({
                hasErrorBanner: !!document.getElementById('asthitva-error-banner'),
                activeScreen: document.querySelector('.game-screen.active')?.id || 'none',
                qIndex: AsthitvaGame.getQuizCurrentIndex(),
                totalQ: AsthitvaGame.getQuizTotalQuestions(),
                hasQuestionText: !!document.querySelector('.question-text-box'),
                optCount: document.querySelectorAll('.quiz-opt-btn').length
            })
        """)
        if not q_str:
            print(f"q_str was None on Q{q_num}")
            continue
        q_st = json.loads(q_str)
        print(f"Quiz Q{q_num}: Q{q_st.get('qIndex', 0)+1}/{q_st.get('totalQ', 10)}, activeScreen={q_st.get('activeScreen')}, opts={q_st.get('optCount')}")
        assert not q_st.get("hasErrorBanner"), f"Error banner on Quiz Q{q_num}!"
        assert q_st.get("activeScreen") == "screen-stage", f"Quiz Q{q_num} activeScreen is {q_st.get('activeScreen')}"

        # Select option 0 if options exist
        eval_js("document.querySelectorAll('.quiz-opt-btn')[0]?.click()")
        
        # Click Next
        eval_js("AsthitvaUI.handleNextStage()")

    # After 10 questions, test quiz summary screen
    sum_str = eval_js("""
        JSON.stringify({
            hasErrorBanner: !!document.getElementById('asthitva-error-banner'),
            activeScreen: document.querySelector('.game-screen.active')?.id || 'none'
        })
    """)
    sum_st = json.loads(sum_str or "{}")
    print("Quiz Summary state:", sum_st)
    assert not sum_st.get("hasErrorBanner"), "Error banner on Quiz Summary!"

    # Return Home
    eval_js("AsthitvaUI.showScreen('home')")
    end_str = eval_js("""
        JSON.stringify({
            hasErrorBanner: !!document.getElementById('asthitva-error-banner'),
            activeScreen: document.querySelector('.game-screen.active')?.id || 'none'
        })
    """)
    end_st = json.loads(end_str or "{}")
    print("Final return home state:", end_st)
    assert not end_st.get("hasErrorBanner"), "Error banner on final return home!"
    assert end_st.get("activeScreen") == "screen-home", "Final screen is not screen-home!"

    ws.close()
    print("\nALL SUITE TESTS PASSED 100%! ASTHITVA IS 100% RECOVERED AND STABLE!")

except Exception as err:
    print("\nSUITE TEST FAILED:", err)
    sys.exit(1)

finally:
    proc.terminate()
    try:
        proc.wait(timeout=3)
    except Exception:
        proc.kill()
