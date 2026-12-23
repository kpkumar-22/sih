import re

with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

with open("js/ui.js", "r", encoding="utf-8") as f:
    ui_js = f.read()

# Find all element IDs in index.html
html_ids = set(re.findall(r'id=["\']([^"\']+)["\']', html))
print(f"Total IDs found in index.html: {len(html_ids)}")

# Find all getElementById in ui.js
js_get_ids = set(re.findall(r'document\.getElementById\(["\']([^"\']+)["\']\)', ui_js))
print(f"Total getElementById targets in js/ui.js: {len(js_get_ids)}")

missing_ids = js_get_ids - html_ids
if missing_ids:
    print("MISSING IDs referenced in ui.js but NOT present in index.html:")
    for mid in sorted(missing_ids):
        print("  -", mid)
else:
    print("All getElementById targets in js/ui.js exist in index.html!")

# Find all screen IDs in index.html
screen_ids = set(re.findall(r'id=["\'](screen-[^"\']+)["\']', html))
print(f"\nScreens defined in index.html: {sorted(screen_ids)}")
