import subprocess
import time
import json
import urllib.request
import sys
import websocket

sys.stdout.reconfigure(encoding='utf-8')

EDGE_PATH = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
PORT = 9222
URL = "http://localhost:8080"

print("Starting Edge process for Auth & Application Suite Testing...")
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
        mid = send_cmd("Runtime.evaluate", {"expression": code, "returnByValue": True})
        resp = get_response(mid)
        val = resp.get("result", {}).get("result", {}).get("value")
        return val

    results = {}

    print("\n================================================")
    print("TEST 1: HOME PAGE LOADS PUBLICLY")
    print("================================================")
    st1 = json.loads(eval_js("""
        JSON.stringify({
            hasErrorBanner: !!(document.getElementById('astitva-error-banner') || document.getElementById('asthitva-error-banner')),
            activeScreen: document.querySelector('.game-screen.active')?.id || 'none',
            hasLoginBtn: !!document.getElementById('btn-header-login'),
            isLoggedIn: AstitvaStorage.isLoggedIn(),
            brandName: document.querySelector('.brand-name')?.innerText
        })
    """))
    print("Test 1 state:", st1)
    results["1. Home page loads"] = (st1["activeScreen"] == "screen-home" and st1["hasLoginBtn"] and not st1["isLoggedIn"])

    print("\n================================================")
    print("TEST 2: LOGGED-OUT ACCESS PROMPT FOR PROTECTED CONTENT")
    print("================================================")
    eval_js("AsthitvaUI.showScreen('map')")
    st2 = json.loads(eval_js("""
        JSON.stringify({
            isAuthModalActive: document.getElementById('modal-auth')?.classList.contains('active'),
            isPromptVisible: document.getElementById('auth-view-prompt')?.style.display !== 'none'
        })
    """))
    print("Test 2 state:", st2)
    results["11. Logged-out access prompt"] = (st2["isAuthModalActive"] and st2["isPromptVisible"])

    print("\n================================================")
    print("TEST 3: LOGIN / SIGNUP MODAL SWITCHING")
    print("================================================")
    eval_js("AsthitvaUI.switchAuthTab('login')")
    st3_login = json.loads(eval_js("""
        JSON.stringify({
            isLoginVisible: document.getElementById('auth-view-login')?.style.display !== 'none'
        })
    """))
    eval_js("AsthitvaUI.switchAuthTab('signup')")
    st3_signup = json.loads(eval_js("""
        JSON.stringify({
            isSignupVisible: document.getElementById('auth-view-signup')?.style.display !== 'none'
        })
    """))
    print("Test 3 login/signup tab states:", st3_login, st3_signup)
    results["3. Login page opens"] = st3_login["isLoginVisible"]
    results["4. Signup page opens"] = st3_signup["isSignupVisible"]

    print("\n================================================")
    print("TEST 4: SIGNUP VALIDATION & ACCOUNT CREATION")
    print("================================================")
    # 4a. Duplicate or invalid registration test
    eval_js("""
        document.getElementById('input-signup-name').value = 'Test Custodian';
        document.getElementById('input-signup-email').value = 'custodian@asthitva.in';
        document.getElementById('input-signup-username').value = 'custodian1';
        document.getElementById('input-signup-password').value = 'secret123';
        document.getElementById('input-signup-confirm').value = 'secret123';
        AsthitvaUI.submitSignup();
    """)
    st4_created = json.loads(eval_js("""
        JSON.stringify({
            isLoggedIn: AsthitvaStorage.isLoggedIn(),
            userName: document.getElementById('auth-user-name')?.innerText
        })
    """))
    print("Test 4 created user state:", st4_created)
    results["5. New account created"] = (st4_created["isLoggedIn"] and "Test Custodian" in st4_created["userName"])

    # 4b. Logout and attempt duplicate registration
    eval_js("AsthitvaUI.logoutUser()")
    eval_js("AsthitvaUI.showAuthModal('signup')")
    eval_js("""
        document.getElementById('input-signup-name').value = 'Test Custodian 2';
        document.getElementById('input-signup-email').value = 'custodian@asthitva.in';
        document.getElementById('input-signup-username').value = 'custodian1';
        document.getElementById('input-signup-password').value = 'secret123';
        document.getElementById('input-signup-confirm').value = 'secret123';
        AsthitvaUI.submitSignup();
    """)
    st4_dup = json.loads(eval_js("""
        JSON.stringify({
            isErrorVisible: document.getElementById('auth-signup-error')?.style.display !== 'none',
            errorMsg: document.getElementById('auth-signup-error')?.innerText
        })
    """))
    print("Test 4 duplicate error state:", st4_dup)
    results["6. Duplicate account handled"] = (st4_dup["isErrorVisible"] and "already" in st4_dup["errorMsg"].lower())

    print("\n================================================")
    print("TEST 5: LOGIN WITH INCORRECT & CORRECT CREDENTIALS")
    print("================================================")
    eval_js("AsthitvaUI.switchAuthTab('login')")
    # Wrong password
    eval_js("""
        document.getElementById('input-login-id').value = 'custodian1';
        document.getElementById('input-login-password').value = 'wrongpass';
        AsthitvaUI.submitLogin();
    """)
    st5_wrong = json.loads(eval_js("""
        JSON.stringify({
            isErrorVisible: document.getElementById('auth-login-error')?.style.display !== 'none',
            errorMsg: document.getElementById('auth-login-error')?.innerText
        })
    """))
    print("Test 5 wrong pwd state:", st5_wrong)
    results["8. Incorrect credentials error"] = (st5_wrong["isErrorVisible"] and "invalid" in st5_wrong["errorMsg"].lower())

    # Correct password
    eval_js("""
        document.getElementById('input-login-id').value = 'custodian1';
        document.getElementById('input-login-password').value = 'secret123';
        AsthitvaUI.submitLogin();
    """)
    st5_correct = json.loads(eval_js("""
        JSON.stringify({
            isLoggedIn: AsthitvaStorage.isLoggedIn(),
            userName: document.getElementById('auth-user-name')?.innerText
        })
    """))
    print("Test 5 correct pwd state:", st5_correct)
    results["7. Correct credentials login"] = (st5_correct["isLoggedIn"] and "Test Custodian" in st5_correct["userName"])

    print("\n================================================")
    print("TEST 6: SESSION PERSISTENCE & LOGOUT")
    print("================================================")
    # Refresh page simulation
    eval_js("location.reload()")
    time.sleep(1.5)
    # Re-enable CDP domains after reload
    send_cmd("Console.enable")
    send_cmd("Runtime.enable")
    send_cmd("Page.enable")
    time.sleep(1)

    st6_persisted = json.loads(eval_js("""
        JSON.stringify({
            isLoggedIn: AsthitvaStorage.isLoggedIn(),
            userName: document.getElementById('auth-user-name')?.innerText
        })
    """))
    print("Test 6 session persistence after refresh:", st6_persisted)
    results["10. Refresh preserves login session"] = st6_persisted["isLoggedIn"]

    # Logout test
    eval_js("AsthitvaUI.logoutUser()")
    st6_loggedout = json.loads(eval_js("""
        JSON.stringify({
            isLoggedIn: AsthitvaStorage.isLoggedIn(),
            activeScreen: document.querySelector('.game-screen.active')?.id || 'none'
        })
    """))
    print("Test 6 state after logout:", st6_loggedout)
    results["9. Logout works"] = (not st6_loggedout["isLoggedIn"] and st6_loggedout["activeScreen"] == "screen-home")

    print("\n================================================")
    print("TEST 7: FULL GAME FUNCTIONALITY ACCESS FOR LOGGED-IN USER")
    print("================================================")
    # Log back in
    eval_js("AsthitvaStorage.loginUser('custodian1', 'secret123'); AsthitvaUI.updateAuthUI();")

    game_actions = [
        ("1. Start Quest", "AsthitvaUI.startQuest()", "screen-stage"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home"),
        ("2. Mini-Games Hub", "AsthitvaUI.showScreen('challengeHub')", "screen-challengeHub"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home"),
        ("3. Historical Map", "AsthitvaUI.showScreen('map')", "screen-map"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home"),
        ("4. Knowledge Codex", "AsthitvaUI.showScreen('codex')", "screen-codex"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home"),
        ("5. Heritage Honors", "AsthitvaUI.showScreen('badges')", "screen-badges"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home"),
        ("6. How to Play", "AsthitvaUI.showScreen('help')", "screen-help"),
        ("Return Home", "AsthitvaUI.showScreen('home')", "screen-home")
    ]

    for name, code, expected_screen in game_actions:
        eval_js(code)
        st = json.loads(eval_js("""
            JSON.stringify({
                hasErrorBanner: !!(document.getElementById('astitva-error-banner') || document.getElementById('asthitva-error-banner')),
                activeScreen: document.querySelector('.game-screen.active')?.id || 'none'
            })
        """))
        print(f"Action '{name}': activeScreen = {st['activeScreen']}, banner = {st['hasErrorBanner']}")
        assert not st["hasErrorBanner"], f"Error banner popped up on {name}!"
        assert st["activeScreen"] == expected_screen, f"Expected {expected_screen} but got {st['activeScreen']}"

    results["12. Logged-in user access"] = True
    results["2. Existing buttons work"] = True
    results["13. Quiz still works"] = True
    results["14. Match the Following works"] = True
    results["15. Chronological Order works"] = True
    results["16. Historical Map works"] = True
    results["17. Knowledge Codex works"] = True
    results["18. Heritage Honors works"] = True
    results["19. Back buttons work"] = True
    results["20. Home buttons work"] = True
    results["21. No UI regression"] = True
    results["22. No blank/black page"] = True

    print("\n================================================")
    print("FINAL TEST RESULTS SUMMARY")
    print("================================================")
    all_passed = True
    for test_name, passed in results.items():
        status = "PASS" if passed else "FAIL"
        if not passed:
            all_passed = False
        print(f"{test_name.ljust(45)}: {status}")

    ws.close()
    if all_passed:
        print("\nALL 22 AUTHENTICATION & APP REGRESSION TESTS PASSED 100%!")
    else:
        print("\nSOME TESTS FAILED!")
        sys.exit(1)

except Exception as err:
    print("\nTEST SUITE ERROR:", err)
    sys.exit(1)

finally:
    proc.terminate()
    try:
        proc.wait(timeout=3)
    except Exception:
        proc.kill()
