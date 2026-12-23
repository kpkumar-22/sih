import sys
import re

sys.stdout.reconfigure(encoding='utf-8')
pattern = re.compile(r'asthitva', re.IGNORECASE)

for path in ['index.html', 'css/styles.css', 'js/data.js', 'js/ui.js', 'js/game.js', 'js/storage.js', 'js/audio.js', 'js/three-scene.js']:
    with open(path, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    for idx, line in enumerate(lines, 1):
        if pattern.search(line):
            print(f"{path}:{idx}: {line.strip()[:140]}")
