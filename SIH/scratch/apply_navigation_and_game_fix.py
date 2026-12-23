import re
import sys

print("Applying minimal targeted fix for Navigation and Game Opening in ASTITVA...")

# 1. Update js/data.js to add type: "final_boss" to finalChallenge
with open("js/data.js", "r", encoding="utf-8") as f:
    data_js = f.read()

if 'id: "final_challenge",' in data_js and 'type: "final_boss"' not in data_js:
    data_js = data_js.replace(
        'id: "final_challenge",',
        'id: "final_challenge",\n    type: "final_boss",'
    )
    with open("js/data.js", "w", encoding="utf-8") as f:
        f.write(data_js)
    print("Updated js/data.js: Added type: 'final_boss' to finalChallenge.")

# 2. Update js/storage.js to add loginGuest and sanitize bounds
with open("js/storage.js", "r", encoding="utf-8") as f:
    storage_js = f.read()

if 'loginGuest:' not in storage_js:
    login_guest_code = """    loginGuest: function() {
      try {
        const guestUser = {
          id: "usr_guest_" + Date.now(),
          name: "Guest Explorer",
          username: "guest",
          email: "guest@astitva.in",
          loggedIn: true,
          isGuest: true,
          loggedInAt: new Date().toISOString()
        };
        localStorage.setItem(SESSION_KEY, JSON.stringify(guestUser));
        sanitizeState();
        state.playerName = "Guest Explorer";
        this.saveProgress();
        return { success: true, user: guestUser };
      } catch(e) {
        console.error("Guest login error:", e);
        return { success: false, error: "Could not initiate guest session." };
      }
    },

    isLoggedIn:"""
    storage_js = storage_js.replace("    isLoggedIn:", login_guest_code)
    with open("js/storage.js", "w", encoding="utf-8") as f:
        f.write(storage_js)
    print("Updated js/storage.js: Added loginGuest method.")

# 3. Update js/game.js for robust getCurrentStageInfo, advanceChallengeStage, previousChallengeStage
with open("js/game.js", "r", encoding="utf-8") as f:
    game_js = f.read()

# Make getCurrentStageInfo return stageNum & totalStages for standalone
old_stage_info = """    getCurrentStageInfo: function() {
      if (activeStandaloneChallenge) {
        return {
          isStandalone: true,
          challenge: activeStandaloneChallenge
        };
      }"""

new_stage_info = """    getCurrentStageInfo: function() {
      if (activeStandaloneChallenge) {
        return {
          isStandalone: true,
          isQuiz: activeStandaloneChallenge.type === "quiz",
          challenge: activeStandaloneChallenge,
          stageNum: 1,
          totalStages: 1
        };
      }"""

if old_stage_info in game_js:
    game_js = game_js.replace(old_stage_info, new_stage_info)

# Update advanceChallengeStage for standalone
old_advance = """    advanceChallengeStage: function() {
      const state = AstitvaStorage.getState();"""

new_advance = """    advanceChallengeStage: function() {
      if (activeStandaloneChallenge) {
        activeStandaloneChallenge = null;
        return { isStandaloneComplete: true };
      }
      const state = AstitvaStorage.getState();"""

if old_advance in game_js:
    game_js = game_js.replace(old_advance, new_advance)

# Update previousChallengeStage for standalone
old_prev_challenge = """    previousChallengeStage: function() {
      const state = AstitvaStorage.getState();
      if (state.currentStageIndex > 0) {
        state.currentStageIndex--;
        AstitvaStorage.saveProgress();
      }
      return this.getCurrentStageInfo();
    },"""

new_prev_challenge = """    previousChallengeStage: function() {
      if (activeStandaloneChallenge) {
        activeStandaloneChallenge = null;
        return { isStandaloneComplete: true };
      }
      const state = AstitvaStorage.getState();
      if (state.currentStageIndex > 0) {
        state.currentStageIndex--;
        AstitvaStorage.saveProgress();
      }
      return this.getCurrentStageInfo();
    },"""

if old_prev_challenge in game_js:
    game_js = game_js.replace(old_prev_challenge, new_prev_challenge)

with open("js/game.js", "w", encoding="utf-8") as f:
    f.write(game_js)
print("Updated js/game.js: Enhanced standalone challenge handling in stage info, advance, and previous.")

# 4. Update js/ui.js for navigation stack, goBack, previousStep, launchArcadeChallenge, submitGuestLogin, and null safety
with open("js/ui.js", "r", encoding="utf-8") as f:
    ui_js = f.read()

# Add submitGuestLogin function to ui.js if missing
if 'submitGuestLogin:' not in ui_js and 'function submitGuestLogin()' not in ui_js:
    guest_login_func = """  function submitGuestLogin() {
    const res = AstitvaStorage.loginGuest();
    if (res.success) {
      hideAuthModal();
      updateAuthUI();
      updateHeaderNav();
      showToast("🎮", "Guest Explorer Mode", "Welcome to ASTITVA!");
      if (typeof pendingAuthAction === "function") {
        const actionToRun = pendingAuthAction;
        pendingAuthAction = null;
        actionToRun();
      } else if (typeof pendingAuthAction === "string") {
        const screenToRun = pendingAuthAction;
        pendingAuthAction = null;
        showScreen(screenToRun);
      }
    }
  }

  function submitLogin() {"""
    ui_js = ui_js.replace("  function submitLogin() {", guest_login_func)
    
    # Also export submitGuestLogin in returned AstitvaUI object
    if "submitSignup: submitSignup," in ui_js:
        ui_js = ui_js.replace("submitSignup: submitSignup,", "submitSignup: submitSignup,\n    submitGuestLogin: submitGuestLogin,")

# Update goBack and previousStep in ui.js
old_go_back = """  function goBack() {
    AstitvaAudio.playClick();
    if (currentScreen === "stage") {
      previousStep();
    } else if (previousScreen && previousScreen !== currentScreen) {
      showScreen(previousScreen);
    } else {
      showScreen("home");
    }
  }"""

new_go_back = """  function goBack() {
    AstitvaAudio.playClick();
    if (currentScreen === "stage") {
      const stageInfo = (typeof AstitvaGame !== "undefined") ? AstitvaGame.getCurrentStageInfo() : null;
      if (stageInfo && stageInfo.isStandalone) {
        if (typeof AstitvaGame !== "undefined") AstitvaGame.clearStandaloneChallenge();
        showScreen("challengeHub");
        return;
      }
      if (previousScreen === "challengeHub") {
        showScreen("challengeHub");
        return;
      }
      previousStep();
    } else if (previousScreen && previousScreen !== currentScreen) {
      showScreen(previousScreen);
    } else {
      showScreen("home");
    }
  }"""

if old_go_back in ui_js:
    ui_js = ui_js.replace(old_go_back, new_go_back)

# Update previousStep in ui.js
old_prev_step = """  function previousStep() {
    AstitvaAudio.playClick();
    const stageInfo = AstitvaGame.getCurrentStageInfo();
    if (stageInfo.isQuiz) {
      AstitvaGame.previousQuestionStep();
    } else {
      AstitvaGame.previousChallengeStage();
    }
    resetStageAttempt();
    renderStage();
  }"""

new_prev_step = """  function previousStep() {
    AstitvaAudio.playClick();
    const stageInfo = AstitvaGame.getCurrentStageInfo();
    if (stageInfo && stageInfo.isStandalone) {
      AstitvaGame.clearStandaloneChallenge();
      showScreen("challengeHub");
      return;
    }
    if (previousScreen === "challengeHub") {
      showScreen("challengeHub");
      return;
    }
    if (stageInfo && stageInfo.isQuiz) {
      const state = AstitvaStorage.getState();
      if (state.currentQuestionIndex > 0) {
        AstitvaGame.previousQuestionStep();
      } else {
        showScreen(previousScreen || "home");
        return;
      }
    } else {
      const state = AstitvaStorage.getState();
      if (state.currentStageIndex > 0) {
        AstitvaGame.previousChallengeStage();
      } else {
        showScreen(previousScreen || "home");
        return;
      }
    }
    resetStageAttempt();
    renderStage();
  }"""

if old_prev_step in ui_js:
    ui_js = ui_js.replace(old_prev_step, new_prev_step)

# Update renderUniversalNavBar in ui.js
old_nav_bar = """  function renderUniversalNavBar(navContainer, stageInfo) {
    const state = AstitvaStorage.getState();
    const canGoPrevious = state.currentStageIndex > 0 || state.currentQuestionIndex > 0;
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    navContainer.innerHTML = `
      <div class="universal-nav-bar">
        <button class="btn btn-nav" onclick="AstitvaUI.previousStep()" ${!canGoPrevious ? 'disabled' : ''}>
          ${t("previous")}
        </button>"""

new_nav_bar = """  function renderUniversalNavBar(navContainer, stageInfo) {
    const state = AstitvaStorage.getState();
    const isStandalone = stageInfo && stageInfo.isStandalone;
    const isFromHub = previousScreen === "challengeHub";
    const canGoPrevious = isStandalone || isFromHub || state.currentStageIndex > 0 || state.currentQuestionIndex > 0;
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    navContainer.innerHTML = `
      <div class="universal-nav-bar">
        <button class="btn btn-nav" onclick="AstitvaUI.goBack()" ${!canGoPrevious ? 'disabled' : ''}>
          ${t("previous")}
        </button>"""

if old_nav_bar in ui_js:
    ui_js = ui_js.replace(old_nav_bar, new_nav_bar)

# Update renderStage null safety & header buttons
old_render_stage = """  function renderStage() {
    const stageInfo = AstitvaGame.getCurrentStageInfo();
    const loc = AstitvaGame.getCurrentLocation();
    const stageHeader = document.getElementById("stage-header");
    const stageContent = document.getElementById("stage-content");
    const stageNav = document.getElementById("stage-nav-bar");

    if (!stageHeader || !stageContent || !stageNav) return;

    // Header Progress Bar
    const progressPct = Math.round((stageInfo.stageNum / (stageInfo.totalStages || 4)) * 100);

    stageHeader.innerHTML = `
      <div class="stage-title-wrap" style="width: 100%;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
          <div>
            <h2>${loc.icon} Level ${loc.levelNum}: ${tObj(loc.name)}</h2>
            <span class="stage-subtitle">${t("challengeProgress")} ${stageInfo.stageNum} ${t("of")} ${stageInfo.totalStages || 4}</span>
          </div>
          <div>
            <button class="btn btn-sm btn-gold" onclick="AstitvaUI.showScreen('challengeHub')" style="margin-right: 0.5rem;">${t("challengeHub")}</button>
            <button class="btn btn-sm" onclick="AstitvaUI.quitQuest()">${t("quitQuest")}</button>
          </div>
        </div>"""

new_render_stage = """  function renderStage() {
    const stageInfo = AstitvaGame.getCurrentStageInfo() || { stageNum: 1, totalStages: 1 };
    const loc = AstitvaGame.getCurrentLocation() || (AstitvaData.locations && AstitvaData.locations[0]) || { icon: "🏛️", levelNum: 1, name: { en: "Indus Valley" } };
    const stageHeader = document.getElementById("stage-header");
    const stageContent = document.getElementById("stage-content");
    const stageNav = document.getElementById("stage-nav-bar");

    if (!stageHeader || !stageContent || !stageNav) return;

    // Header Progress Bar
    const stageNum = stageInfo.stageNum || 1;
    const totalStages = stageInfo.totalStages || 4;
    const progressPct = Math.min(100, Math.max(0, Math.round((stageNum / totalStages) * 100)));

    stageHeader.innerHTML = `
      <div class="stage-title-wrap" style="width: 100%;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
          <div>
            <h2>${loc.icon || "🏛️"} Level ${loc.levelNum || 1}: ${tObj(loc.name)}</h2>
            <span class="stage-subtitle">${t("challengeProgress")} ${stageNum} ${t("of")} ${totalStages}</span>
          </div>
          <div>
            <button class="btn btn-sm btn-gold" onclick="AstitvaUI.showScreen('challengeHub')" style="margin-right: 0.5rem;">${t("challengeHub")}</button>
            <button class="btn btn-sm" onclick="AstitvaUI.quitQuest()">${t("quitQuest")}</button>
          </div>
        </div>"""

if old_render_stage in ui_js:
    ui_js = ui_js.replace(old_render_stage, new_render_stage)

with open("js/ui.js", "w", encoding="utf-8") as f:
    f.write(ui_js)
print("Updated js/ui.js: Navigation stack, goBack, previousStep, renderUniversalNavBar, renderStage null-safety.")

# 5. Update index.html for Guest Explorer option in modal-auth
with open("index.html", "r", encoding="utf-8") as f:
    index_html = f.read()

old_auth_prompt_buttons = """        <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
          <button class="btn btn-gold btn-large" style="flex: 1; min-width: 150px; font-weight: 700;" onclick="AstitvaUI.switchAuthTab('login')">
            🔑 Login
          </button>
          <button class="btn btn-large" style="flex: 1; min-width: 150px; background: rgba(255,255,255,0.1); border: 1px solid var(--color-gold-primary); color: #FFF; font-weight: 700;" onclick="AstitvaUI.switchAuthTab('signup')">
            📜 Create Account
          </button>
        </div>"""

new_auth_prompt_buttons = """        <div style="display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap;">
          <button class="btn btn-gold btn-large" style="flex: 1; min-width: 140px; font-weight: 700;" onclick="AstitvaUI.switchAuthTab('login')">
            🔑 Login
          </button>
          <button class="btn btn-large" style="flex: 1; min-width: 140px; background: rgba(255,255,255,0.1); border: 1px solid var(--color-gold-primary); color: #FFF; font-weight: 700;" onclick="AstitvaUI.switchAuthTab('signup')">
            📜 Create Account
          </button>
          <button class="btn btn-large" style="flex: 1; min-width: 140px; background: #059669; color: #FFF; font-weight: 700; border: none;" onclick="AstitvaUI.submitGuestLogin()">
            🎮 Guest Mode
          </button>
        </div>"""

if old_auth_prompt_buttons in index_html:
    index_html = index_html.replace(old_auth_prompt_buttons, new_auth_prompt_buttons)
    with open("index.html", "w", encoding="utf-8") as f:
        f.write(index_html)
    print("Updated index.html: Added Guest Mode option to auth modal prompt.")

print("\nNavigation and Game-Opening minimal fix applied successfully!")
