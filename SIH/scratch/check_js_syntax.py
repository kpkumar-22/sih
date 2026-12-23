import re

js_files = ["js/data.js", "js/storage.js", "js/game.js", "js/ui.js"]

for filepath in js_files:
    with open(filepath, "r", encoding="utf-8") as f:
        code = f.read()
    
    # Strip comments
    clean_code = re.sub(r'//.*', '', code)
    clean_code = re.sub(r'/\*[\s\S]*?\*/', '', clean_code)
    # Strip template strings (can be multiline)
    clean_code = re.sub(r'`[\s\S]*?`', '""', clean_code)
    # Strip double and single quotes
    clean_code = re.sub(r'"([^"\\]|\\.)*"', '""', clean_code)
    clean_code = re.sub(r"'([^'\\]|\\.)*'", "''", clean_code)

    stack = []
    lines = clean_code.split("\n")
    errors = []
    
    for line_idx, line in enumerate(lines, 1):
        for char_idx, char in enumerate(line, 1):
            if char in "({[":
                stack.append((char, line_idx, char_idx))
            elif char in ")}]" :
                if not stack:
                    errors.append(f"Unmatched '{char}' at line {line_idx}:{char_idx}")
                else:
                    top, t_line, t_char = stack.pop()
                    expected = {"(": ")", "{": "}", "[": "]"}[top]
                    if char != expected:
                        errors.append(f"Mismatched '{char}' at line {line_idx}:{char_idx}, expected '{expected}' for '{top}' from line {t_line}:{t_char}")
    
    if stack:
        top, t_line, t_char = stack.pop()
        errors.append(f"Unclosed '{top}' from line {t_line}:{t_char}")

    if errors:
        print(f"FAILED: {filepath}")
        for err in errors[:5]:
            print("  ", err)
    else:
        print(f"PASSED: {filepath} ({len(lines)} lines)")
