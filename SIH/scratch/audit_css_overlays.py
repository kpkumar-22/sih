import re

with open("css/styles.css", "r", encoding="utf-8") as f:
    css = f.read()

fixed_blocks = re.findall(r'([^{}\n]+)\s*\{[^}]*position:\s*fixed[^}]*\}', css)

print("Elements with position: fixed in css/styles.css:")
for block in fixed_blocks:
    clean_selector = block.strip()
    print("  Selector:", clean_selector)
    # Check pointer-events in the block
    pattern = re.escape(clean_selector) + r'\s*\{([^}]+)\}'
    match = re.search(pattern, css)
    if match:
        body = match.group(1)
        if "pointer-events: none" in body:
            print("    [SAFE] pointer-events: none")
        elif "opacity: 0" in body and "pointer-events: none" not in body:
            print("    [WARNING] opacity: 0 BUT missing pointer-events: none!")
        else:
            print("    [INFO] pointer-events not none:", body.strip().replace("\n", " "))
