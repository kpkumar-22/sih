import os, re

files_to_check = [
    "index.html",
    "css/styles.css",
    "js/data.js",
    "js/storage.js",
    "js/game.js",
    "js/three-scene.js",
    "js/ui.js",
    "js/audio.js"
]

found = []
for filepath in files_to_check:
    if not os.path.exists(filepath):
        continue
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()
    
    # Match ASTHITAV (case-insensitive) except where part of ASTHITVA
    # Regex for isolated ASTHITAV
    matches = re.findall(r'\bASTHITAV\b', content, re.IGNORECASE)
    if matches:
        found.append((filepath, "ASTHITAV", len(matches)))
    
    matches_3d = re.findall(r'3D EDITION', content, re.IGNORECASE)
    if matches_3d:
        found.append((filepath, "3D EDITION", len(matches_3d)))

if found:
    print("FOUND FORBIDDEN NAMES:")
    for fpath, name, count in found:
        print(f"  - {fpath}: '{name}' found {count} times")
else:
    print("CLEAN! No occurrences of 'ASTHITAV' or '3D EDITION' found anywhere in project files.")
