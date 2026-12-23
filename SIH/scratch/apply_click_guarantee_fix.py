import re

# 1. Update index.html with explicit data-screen / data-action attributes on all Home buttons
html_path = r"c:\Users\K P Kumar\OneDrive\Desktop\SIH\index.html"
with open(html_path, "r", encoding="utf-8") as f:
    html = f.read()

# Update Start Quest button
html = html.replace(
    'onclick="AsthitvaUI.startQuest()" data-i18n="startQuest"',
    'data-action="startQuest" onclick="AsthitvaUI.startQuest()" data-i18n="startQuest"'
)

# Update Mini-Games Hub button
html = html.replace(
    'onclick="AsthitvaUI.showScreen(\'challengeHub\')" data-i18n="challengeHub"',
    'data-screen="challengeHub" onclick="AsthitvaUI.showScreen(\'challengeHub\')" data-i18n="challengeHub"'
)

# Update Historical Map button
html = html.replace(
    'onclick="AsthitvaUI.showScreen(\'map\')" data-i18n="historicalMap"',
    'data-screen="map" onclick="AsthitvaUI.showScreen(\'map\')" data-i18n="historicalMap"'
)

# Update Knowledge Codex button
html = html.replace(
    'onclick="AsthitvaUI.showScreen(\'codex\')" data-i18n="knowledgeCodex"',
    'data-screen="codex" onclick="AsthitvaUI.showScreen(\'codex\')" data-i18n="knowledgeCodex"'
)

# Update Heritage Honors button
html = html.replace(
    'onclick="AsthitvaUI.showScreen(\'badges\')" data-i18n="heritageHonors"',
    'data-screen="badges" onclick="AsthitvaUI.showScreen(\'badges\')" data-i18n="heritageHonors"'
)

# Update How to Play button
html = html.replace(
    'onclick="AsthitvaUI.showScreen(\'help\')" data-i18n="howToPlay"',
    'data-screen="help" onclick="AsthitvaUI.showScreen(\'help\')" data-i18n="howToPlay"'
)

with open(html_path, "w", encoding="utf-8") as f:
    f.write(html)

print("Updated index.html button data attributes.")

# 2. Update css/styles.css to guarantee interactive z-index and pointer-events
css_path = r"c:\Users\K P Kumar\OneDrive\Desktop\SIH\css\styles.css"
with open(css_path, "r", encoding="utf-8") as f:
    css = f.read()

# Append click guarantee CSS rules if not present
extra_css = """

/* CLICK GUARANTEE & INTERACTION OVERRIDES */
button, input, select, textarea, .btn, .map-pin, .arcade-card, .clue-card-item, .match-item-card, .memory-card {
  pointer-events: auto !important;
  user-select: auto !important;
  cursor: pointer !important;
}

.game-screen {
  position: relative;
  z-index: 10;
}

.game-screen.active {
  display: block !important;
  opacity: 1 !important;
  visibility: visible !important;
}

.game-header {
  position: sticky;
  top: 0;
  z-index: 200 !important;
  pointer-events: auto !important;
}
"""

if "CLICK GUARANTEE & INTERACTION OVERRIDES" not in css:
    css += extra_css
    with open(css_path, "w", encoding="utf-8") as f:
        f.write(css)
    print("Appended interaction guarantee rules to css/styles.css.")

# 3. Update js/ui.js to add setupGlobalNavigationListeners()
ui_path = r"c:\Users\K P Kumar\OneDrive\Desktop\SIH\js\ui.js"
with open(ui_path, "r", encoding="utf-8") as f:
    ui_code = f.read()

# Add setupGlobalNavigationListeners logic before return
nav_listener_code = """
  function setupGlobalNavigationListeners() {
    document.addEventListener("click", function(e) {
      const targetBtn = e.target.closest("button, [data-screen], [data-action]");
      if (!targetBtn) return;

      const screenTarget = targetBtn.getAttribute("data-screen");
      const actionTarget = targetBtn.getAttribute("data-action");

      if (screenTarget) {
        e.preventDefault();
        if (typeof AsthitvaAudio !== "undefined" && AsthitvaAudio.playClick) {
          try { AsthitvaAudio.playClick(); } catch(err) {}
        }
        showScreen(screenTarget);
      } else if (actionTarget === "startQuest") {
        e.preventDefault();
        startQuest();
      } else if (actionTarget === "goBack") {
        e.preventDefault();
        goBack();
      } else if (actionTarget === "quitQuest") {
        e.preventDefault();
        quitQuest();
      }
    });
  }
"""

if "function setupGlobalNavigationListeners()" not in ui_code:
    # Insert before return statement
    ui_code = ui_code.replace("return {", nav_listener_code + "\n  return {")
    # Call setupGlobalNavigationListeners inside init
    ui_code = ui_code.replace("cacheDOM();", "cacheDOM();\n        setupGlobalNavigationListeners();")
    with open(ui_path, "w", encoding="utf-8") as f:
        f.write(ui_code)
    print("Added global event delegation navigation listeners to js/ui.js.")

print("CLICK GUARANTEE FIX COMPLETE!")
