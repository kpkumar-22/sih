import re
import json

# Read all JS files
with open("js/data.js", "r", encoding="utf-8") as f:
    data_js = f.read()

with open("js/storage.js", "r", encoding="utf-8") as f:
    storage_js = f.read()

with open("js/game.js", "r", encoding="utf-8") as f:
    game_js = f.read()

with open("js/three-scene.js", "r", encoding="utf-8") as f:
    three_js = f.read()

with open("js/ui.js", "r", encoding="utf-8") as f:
    ui_js = f.read()

with open("index.html", "r", encoding="utf-8") as f:
    index_html = f.read()

print("--- AUDITING TRANSLATION KEYS ---")
# Find all data-i18n keys in index.html
i18n_keys = re.findall(r'data-i18n=["\']([^"\']+)["\']', index_html)
print(f"Found {len(i18n_keys)} data-i18n attributes in index.html:")

# Check if en, hi, te in AsthitvaTranslations contain these keys
# Extract en object string from data_js
en_match = re.search(r'en:\s*\{([\s\S]*?)\n\s*\},', data_js)
if en_match:
    en_str = en_match.group(1)
    en_keys = set(re.findall(r'([a-zA-Z0-9_]+):', en_str))
    print(f"Total English translation keys in data.js: {len(en_keys)}")

    missing_keys = set(i18n_keys) - en_keys
    if missing_keys:
        print("CRITICAL MISSING I18N KEYS IN data.js (en):", missing_keys)
    else:
        print("All data-i18n keys in index.html exist in data.js (en)!")

hi_match = re.search(r'hi:\s*\{([\s\S]*?)\n\s*\},', data_js)
if hi_match:
    hi_str = hi_match.group(1)
    hi_keys = set(re.findall(r'([a-zA-Z0-9_]+):', hi_str))
    print(f"Total Hindi translation keys in data.js: {len(hi_keys)}")
    missing_hi = set(i18n_keys) - hi_keys
    if missing_hi:
        print("Missing Hindi translation keys:", missing_hi)

te_match = re.search(r'te:\s*\{([\s\S]*?)\n\s*\},', data_js)
if te_match:
    te_str = te_match.group(1)
    te_keys = set(re.findall(r'([a-zA-Z0-9_]+):', te_str))
    print(f"Total Telugu translation keys in data.js: {len(te_keys)}")
    missing_te = set(i18n_keys) - te_keys
    if missing_te:
        print("Missing Telugu translation keys:", missing_te)

