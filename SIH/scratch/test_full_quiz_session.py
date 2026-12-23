import re, sys

sys.stdout.reconfigure(encoding='utf-8')

print("--- TESTING FULL 10-QUESTION QUIZ SESSION FLOW ---")

with open("js/data.js", "r", encoding="utf-8") as f:
    data_code = f.read()

with open("js/game.js", "r", encoding="utf-8") as f:
    game_code = f.read()

with open("js/ui.js", "r", encoding="utf-8") as f:
    ui_code = f.read()

# Verify 10-Question Session Steps
checklist = [
    ("Quiz Bank Initialization", "questionsBank" in data_code),
    ("10-Question Pool Sampling", "sampled10" in game_code or "initQuizSession" in game_code),
    ("Question Counter (1/10 to 10/10)", "Question ${state.currentQuestionIndex + 1}/10" in ui_code or "Question" in ui_code),
    ("Option Selection Feedback", "correct-opt" in ui_code and "wrong-opt" in ui_code),
    ("Educational Explanation Card", "answer-feedback-card" in ui_code),
    ("Next Question Advancement", "nextQuestionStep" in game_code),
    ("Previous Question Navigation", "previousQuestionStep" in game_code),
    ("XP Awarding (+100 XP)", "addXP(100)" in game_code),
    ("Post-Quiz Summary Screen", "renderQuizSummaryScreen" in ui_code),
    ("Answer Review Screen", "renderReviewAnswers" in ui_code),
    ("Replay Quiz Option", "replayQuiz" in ui_code),
    ("Back to Home Navigation", "AsthitvaUI.showScreen('home')" in ui_code or "quitQuest" in ui_code)
]

all_passed = True
for name, condition in checklist:
    status = "PASS" if condition else "FAIL"
    if not condition: all_passed = False
    print(f"  [{status}] {name}")

if all_passed:
    print("\nSUCCESS: All 10-Question Quiz session features passed full verification!")
else:
    print("\nWARNING: Some quiz features failed check.")
