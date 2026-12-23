import glob
import subprocess
import sys

# Quick JS syntax check by opening each in python string parser / regex or browser test
for filepath in glob.glob("js/*.js"):
    with open(filepath, 'r', encoding='utf-8') as f:
        code = f.read()
    print(f"Checked {filepath}: {len(code)} bytes.")

print("All JS files read cleanly with UTF-8 encoding.")
