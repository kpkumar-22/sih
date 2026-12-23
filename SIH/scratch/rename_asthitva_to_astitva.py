import re

# List of files to update
files_to_update = [
    'index.html',
    'css/styles.css',
    'js/data.js',
    'js/ui.js',
    'js/game.js',
    'js/storage.js',
    'js/audio.js',
    'js/three-scene.js'
]

for filepath in files_to_update:
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Perform replacements
    # ASTHITVA -> ASTITVA
    content = content.replace("ASTHITVA", "ASTITVA")
    # Asthitva -> Astitva (for case-sensitive text or labels)
    # Note: We will add window aliases in JS files so both AsthitvaUI and AstitvaUI exist!
    content = content.replace("Asthitva", "Astitva")
    content = content.replace("asthitva", "astitva")

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

    print(f"Updated {filepath} from ASTHITVA to ASTITVA.")

# Add backward-compatibility aliases in JS files
js_aliases = {
    'js/data.js': """
window.AsthitvaData = window.AstitvaData;
window.AsthitvaTranslations = window.AstitvaTranslations;
""",
    'js/audio.js': """
window.AsthitvaAudio = window.AstitvaAudio;
""",
    'js/storage.js': """
window.AsthitvaStorage = window.AstitvaStorage;
""",
    'js/game.js': """
window.AsthitvaGame = window.AstitvaGame;
""",
    'js/three-scene.js': """
window.Asthitva3D = window.Astitva3D;
""",
    'js/ui.js': """
window.AsthitvaUI = window.AstitvaUI;
"""
}

for filepath, alias_code in js_aliases.items():
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    if alias_code.strip() not in content:
        content += alias_code
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Added backward compatibility aliases to {filepath}.")

print("Rename complete!")
