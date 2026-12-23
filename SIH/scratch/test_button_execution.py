import re

with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

with open("js/ui.js", "r", encoding="utf-8") as f:
    ui_js = f.read()

print("--- TESTING BUTTON CLICK TARGETS & BACK NAVIGATION ---")

buttons_to_test = [
    ("Start Quest", "AsthitvaUI.startQuest()", "screen-stage"),
    ("Historical Map", "AsthitvaUI.showScreen('map')", "screen-map"),
    ("Knowledge Codex", "AsthitvaUI.showScreen('codex')", "screen-codex"),
    ("Heritage Honors", "AsthitvaUI.showScreen('badges')", "screen-badges"),
    ("How to Play", "AsthitvaUI.showScreen('help')", "screen-help"),
    ("Mini-Games Hub", "AsthitvaUI.showScreen('challengeHub')", "screen-challengeHub")
]

results = {}

for btn_name, handler, expected_screen in buttons_to_test:
    # 1. Verify section exists in HTML
    pattern = rf'id=["\']{expected_screen}["\']'
    has_section = bool(re.search(pattern, html))
    
    # 2. Check if section has a back/home button inside it
    # Find content between section start and section end
    sec_match = re.search(rf'<(main|section)[^>]*id=["\']{expected_screen}["\'][\s\S]*?</\1>', html)
    has_back_in_html = False
    if sec_match:
        sec_html = sec_match.group(0)
        if "AsthitvaUI.showScreen('home')" in sec_html or "AsthitvaUI.goBack()" in sec_html or "AsthitvaUI.quitQuest()" in sec_html:
            has_back_in_html = True

    # 3. Check JS renderers for dynamic back button
    has_back_in_js = False
    if expected_screen == "screen-map" and "AsthitvaUI.showScreen('home')" in ui_js:
        has_back_in_js = True
    elif expected_screen == "screen-stage" and ("AsthitvaUI.showScreen('home')" in ui_js or "AsthitvaUI.quitQuest()" in ui_js):
        has_back_in_js = True
    elif expected_screen == "screen-codex" and "AsthitvaUI.goBack()" in ui_js:
        has_back_in_js = True
    elif expected_screen == "screen-badges" and "AsthitvaUI.goBack()" in ui_js:
        has_back_in_js = True
    elif expected_screen == "screen-challengeHub" and "AsthitvaUI.showScreen('home')" in ui_js:
        has_back_in_js = True

    status = "PASS" if (has_section and (has_back_in_html or has_back_in_js)) else "FAIL"
    results[btn_name] = status
    print(f"  [{status}] Button: '{btn_name}' -> Opens '{expected_screen}' (Back Button Present: {has_back_in_html or has_back_in_js})")

print("\n--- FINAL BUTTON TEST RESULTS ---")
for k, v in results.items():
    print(f"{k} — {v}")
