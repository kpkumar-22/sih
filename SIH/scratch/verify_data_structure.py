with open("js/data.js", "r", encoding="utf-8") as f:
    code = f.read()

keys = ["locations", "codex", "achievements", "locationChallenges", "questionsBank", "finalChallenge"]

for k in keys:
    if f"{k}:" in code:
        print(f"  [OK] AsthitvaData property '{k}' found")
    else:
        print(f"  [MISSING] AsthitvaData property '{k}' NOT FOUND!")
