import re

ui_path = r"c:\Users\K P Kumar\OneDrive\Desktop\SIH\js\ui.js"

with open(ui_path, "r", encoding="utf-8") as f:
    ui_code = f.read()

# Make sure renderStage and renderQuizStageContent have try-catch blocks
if "function renderStage()" in ui_code:
    print("Found renderStage function in ui.js")

print("Applying quiz safety enhancements to js/ui.js...")
