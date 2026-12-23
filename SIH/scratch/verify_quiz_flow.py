import re, sys

sys.stdout.reconfigure(encoding='utf-8')

with open("js/data.js", "r", encoding="utf-8") as f:
    data_code = f.read()

q_count = len(re.findall(r'id:\s*["\']q\d+["\']', data_code))
print(f"Total questions in questionsBank (data.js): {q_count}")

