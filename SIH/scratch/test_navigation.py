import re, sys

# Set stdout encoding to utf-8
sys.stdout.reconfigure(encoding='utf-8')

with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

with open("js/ui.js", "r", encoding="utf-8") as f:
    ui_js = f.read()

# 1. Extract all buttons on Home screen
home_buttons = re.findall(r'<button[^>]*onclick=["\']([^"\']+)["\'][^>]*>([\s\S]*?)</button>', html)

print("Home screen buttons found:")
for click_handler, label in home_buttons:
    clean_label = re.sub(r'<[^>]+>', '', label).strip()
    print(f"  Button: '{clean_label}' -> Handler: '{click_handler}'")

print("\nChecking Target Sections in index.html:")

targets = {
    "startQuest()": "screen-stage",
    "showScreen('challengeHub')": "screen-challengeHub",
    "showScreen('map')": "screen-map",
    "showScreen('codex')": "screen-codex",
    "showScreen('badges')": "screen-badges",
    "showScreen('help')": "screen-help"
}

all_ok = True
for handler, screen_id in targets.items():
    pattern = rf'id=["\']{screen_id}["\']'
    if re.search(pattern, html):
        print(f"  [OK] Handler '{handler}' targets '{screen_id}' which EXISTS in index.html")
    else:
        print(f"  [FAIL] Handler '{handler}' targets '{screen_id}' which IS MISSING in index.html!")
        all_ok = False

if all_ok:
    print("\nSUCCESS: All Home screen buttons target valid HTML sections!")
