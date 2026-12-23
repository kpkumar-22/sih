import re

print("--- INSPECTING ALL SCRIPT INCLUSIONS IN index.html ---")
with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

scripts = re.findall(r'<script src=["\']([^"\']+)["\']></script>', html)
print("Scripts loaded in order:")
for s in scripts:
    print("  -", s)

print("\n--- CHECKING GLOBAL VARIABLES AND DEPENDENCIES ---")

# Let's check if all global variables match across files:
# js/data.js defines window.AsthitvaTranslations and window.AsthitvaData
# js/audio.js defines window.AsthitvaAudio
# js/storage.js defines window.AsthitvaStorage
# js/game.js defines window.AsthitvaGame
# js/three-scene.js defines window.Asthitva3D
# js/ui.js defines window.AsthitvaUI

files = {
    "js/data.js": ["AsthitvaTranslations", "AsthitvaData"],
    "js/audio.js": ["AsthitvaAudio"],
    "js/storage.js": ["AsthitvaStorage"],
    "js/game.js": ["AsthitvaGame"],
    "js/three-scene.js": ["Asthitva3D"],
    "js/ui.js": ["AsthitvaUI"]
}

for filepath, expected_globals in files.items():
    with open(filepath, "r", encoding="utf-8") as f:
        code = f.read()
    for eg in expected_globals:
        if f"window.{eg}" in code or f"{eg} =" in code:
            print(f"  [OK] {filepath} exports {eg}")
        else:
            print(f"  [MISSING] {filepath} does NOT export {eg}")
