import re

with open('js/data.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace unquoted True and False in object properties
content_fixed = re.sub(r':\s*True\b', ': true', content)
content_fixed = re.sub(r':\s*False\b', ': false', content_fixed)

with open('js/data.js', 'w', encoding='utf-8') as f:
    f.write(content_fixed)

print("Updated js/data.js with valid JS booleans (true / false).")
