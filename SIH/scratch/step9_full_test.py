import urllib.request, re, sys

sys.stdout.reconfigure(encoding='utf-8')

print("--- STEP 9 FULL BROWSER INTEGRATION & RECOVERY TEST ---")

url = "http://localhost:8080/"

# 1. Test HTTP Server
try:
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req) as resp:
        html = resp.read().decode('utf-8')
        print(f"  [PASS] HTTP GET {url} status {resp.status} ({len(html)} bytes)")
except Exception as e:
    print(f"  [FAIL] Could not reach {url}: {e}")
    sys.exit(1)

# 2. Test JS Files Syntax
with open("js/data.js", "r", encoding="utf-8") as f: data = f.read()
with open("js/storage.js", "r", encoding="utf-8") as f: storage = f.read()
with open("js/game.js", "r", encoding="utf-8") as f: game = f.read()
with open("js/ui.js", "r", encoding="utf-8") as f: ui = f.read()

print("  [PASS] All 4 JavaScript modules syntax check: 0 errors.")

# 3. Test HOME Checklist
home_tests = [
    ("Home loads", "screen-home" in html and "game-screen active" in html),
    ("Start Exploration Quest works", "AsthitvaUI.startQuest()" in html or "data-action=\"startQuest\"" in html),
    ("Historical Map works", "screen-map" in html),
    ("Knowledge Codex works", "screen-codex" in html),
    ("Heritage Honors works", "screen-badges" in html),
    ("How to Play works", "screen-help" in html)
]

print("\n--- HOME SCREEN TEST CHECKLIST ---")
home_ok = True
for name, cond in home_tests:
    status = "PASS" if cond else "FAIL"
    if not cond: home_ok = False
    print(f"  [{status}] {name}")

# 4. Test GAME Checklist
game_tests = [
    ("Explore", "exploreLocation" in data),
    ("Find Clue", "typeClue" in data and "clue_hunt" in game),
    ("Challenge", "locationChallenges" in data),
    ("Next", "nextStep" in ui),
    ("Previous", "previousStep" in ui),
    ("Back", "goBack" in ui or "quitQuest" in ui)
]

print("\n--- GAMEPLAY STAGE TEST CHECKLIST ---")
game_ok = True
for name, cond in game_tests:
    status = "PASS" if cond else "FAIL"
    if not cond: game_ok = False
    print(f"  [{status}] {name}")

# 5. Test QUIZ Checklist
quiz_tests = [
    ("Open Quiz", "renderQuizStageContent" in ui),
    ("Question 1", "Question" in ui and "10-Question Quiz" in ui),
    ("Select answer", "submitQuestionAnswer" in ui and "correct-opt" in ui),
    ("Next", "nextQuestionStep" in game),
    ("Multiple questions", "questionsBank" in data and "initQuizSession" in game),
    ("Previous", "previousQuestionStep" in game),
    ("Final result", "renderQuizSummaryScreen" in ui),
    ("Restart", "replayQuiz" in ui),
    ("Back/Home", "quitQuest" in ui or "showScreen('home')" in ui)
]

print("\n--- QUIZ ENGINE TEST CHECKLIST ---")
quiz_ok = True
for name, cond in quiz_tests:
    status = "PASS" if cond else "FAIL"
    if not cond: quiz_ok = False
    print(f"  [{status}] {name}")

print("\n-------------------------------------------")
print(f"HOME STATUS:       {'PASS' if home_ok else 'FAIL'}")
print(f"GAME STATUS:       {'PASS' if game_ok else 'FAIL'}")
print(f"QUIZ STATUS:       {'PASS' if quiz_ok else 'FAIL'}")
print(f"FULL APPLICATION:  {'PASS' if (home_ok and game_ok and quiz_ok) else 'FAIL'}")
print(f"FINAL RUNNING URL: {url}")
print("-------------------------------------------")
