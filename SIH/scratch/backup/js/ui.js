/**
 * ASTHITVA: The Lost Heritage - UI Controller & Multi-Game Renderer
 * Renders 10 Interactive Challenge Types + 10-Question Sessions, Trilingual UI (EN, HI, TE), Map, Codex, Honors, and Mini-Games Arcade.
 */

window.AsthitvaUI = (function() {
  let currentScreen = "home";
  let previousScreen = "home";
  let activeCodexCategory = "ALL";

  // Challenge Local UI States
  let isCurrentStageAnswered = false;
  let stageAttempt = {
    answered: false,
    selectedIndex: null,
    isCorrect: false,
    explanation: "",
    userChoice: null
  };

  let matchingState = { selectedLeftId: null, matchedPairs: [] };
  let chronoState = { currentIds: [] };
  let finalBossState = { currentStageIdx: 0 };

  const el = {};

  function resetStageAttempt() {
    isCurrentStageAnswered = false;
    stageAttempt = {
      answered: false,
      selectedIndex: null,
      isCorrect: false,
      explanation: "",
      userChoice: null
    };
  }

  function resetCurrentAttempt() {
    resetStageAttempt();
    renderStage();
  }

  function cacheDOM() {
    el.screens = document.querySelectorAll(".game-screen");
    el.navPoints = document.getElementById("ui-nav-points");
    el.navBadges = document.getElementById("ui-nav-badges");
    el.audioToggleBtn = document.getElementById("btn-audio-toggle");
    el.audioIcon = document.getElementById("audio-icon-span");
    el.langSelect = document.getElementById("ui-lang-select");

    el.toastContainer = document.getElementById("toast-container");

    // Modals
    el.factModal = document.getElementById("modal-fact");
    el.factModalTitle = document.getElementById("fact-modal-title");
    el.factModalIcon = document.getElementById("fact-modal-icon");
    el.factModalBody = document.getElementById("fact-modal-body");

    el.rewardModal = document.getElementById("modal-reward");
    el.rewardTitle = document.getElementById("reward-title");
    el.rewardBody = document.getElementById("reward-body");

    el.certModal = document.getElementById("modal-certificate");
    el.certPrintName = document.getElementById("cert-print-name");
    el.certPoints = document.getElementById("cert-points");
    el.certBadgesCount = document.getElementById("cert-badges-count");
    el.certDate = document.getElementById("cert-date");
  }

  function t(key) {
    try {
      if (typeof AsthitvaTranslations === "undefined" || !AsthitvaTranslations) return key;
      const lang = AsthitvaStorage.getLanguage() || "en";
      const dict = AsthitvaTranslations[lang] || AsthitvaTranslations["en"] || {};
      const fallback = AsthitvaTranslations["en"] || {};
      return dict[key] || fallback[key] || key;
    } catch(e) {
      console.warn("Translation lookup exception for key:", key, e);
      return key;
    }
  }

  function tObj(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    try {
      const lang = AsthitvaStorage.getLanguage() || "en";
      return obj[lang] || obj["en"] || Object.values(obj)[0] || "";
    } catch(e) {
      return "";
    }
  }

  function changeLanguage(lang) {
    AsthitvaStorage.setLanguage(lang);
    AsthitvaAudio.playClick();
    translateEntireUI();
    showScreen(currentScreen);
  }

  function translateEntireUI() {
    const lang = AsthitvaStorage.getLanguage();

    if (el.langSelect) el.langSelect.value = lang;

    document.querySelectorAll("[data-i18n]").forEach(node => {
      const key = node.getAttribute("data-i18n");
      node.textContent = t(key);
    });

    updateHeaderNav();
  }

  function showScreen(screenId) {
    if (screenId !== currentScreen) {
      previousScreen = currentScreen;
    }
    currentScreen = screenId;

    const screens = document.querySelectorAll(".game-screen");

    let targetFound = false;
    screens.forEach(s => {
      s.classList.remove("active");
      if (s.id === "screen-" + screenId) {
        s.classList.add("active");
        targetFound = true;
      }
    });

    if (!targetFound) {
      console.warn("Screen target not found:", screenId, "falling back to screen-home");
      const homeScreen = document.getElementById("screen-home");
      if (homeScreen) homeScreen.classList.add("active");
    }

    try { window.scrollTo(0, 0); } catch(e) {}
    try { translateEntireUI(); } catch(e) {}

    try {
      if (screenId === "map") {
        renderMap();
      } else if (screenId === "stage") {
        renderStage();
      } else if (screenId === "codex") {
        renderCodex();
      } else if (screenId === "badges") {
        renderBadges();
      } else if (screenId === "challengeHub") {
        renderChallengeHub();
      } else if (screenId === "review") {
        renderReviewAnswers();
      } else if (screenId === "quizSummary") {
        renderQuizSummaryScreen();
      }
    } catch(err) {
      console.error("Error rendering screen section for:", screenId, err);
    }
  }

  function goBack() {
    AsthitvaAudio.playClick();
    if (currentScreen === "stage") {
      previousStep();
    } else if (previousScreen && previousScreen !== currentScreen) {
      showScreen(previousScreen);
    } else {
      showScreen("home");
    }
  }

  function quitQuest() {
    AsthitvaAudio.playClick();
    showScreen("home");
    showToast("🏠", t("home"), "Progress saved.");
  }

  function updateHeaderNav() {
    const stats = AsthitvaGame.getGameStats();
    if (el.navPoints) el.navPoints.textContent = stats.xp + " " + t("navPoints");
    if (el.navBadges) el.navBadges.textContent = stats.unlockedAchievements + "/" + stats.totalAchievements + " " + t("navHonors");
  }

  function showToast(icon, title, message) {
    if (!el.toastContainer) return;
    const toast = document.createElement("div");
    toast.className = "toast-notification";
    toast.innerHTML = `
      <span class="toast-icon">${icon}</span>
      <div class="toast-text">
        <strong>${title}</strong>
        <span>${message}</span>
      </div>
    `;
    el.toastContainer.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 10);
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  function startQuest() {
    AsthitvaAudio.playClick();
    AsthitvaGame.startExplorationQuest();
    resetStageAttempt();
    matchingState = { selectedLeftId: null, matchedPairs: [] };
    chronoState = { currentIds: [] };
    finalBossState = { currentStageIdx: 0 };
    showScreen("stage");
  }

  // --- HISTORICAL MAP RENDERER ---
  function renderMap() {
    const mapContainer = document.getElementById("heritage-map-container");
    if (!mapContainer) return;

    const locations = AsthitvaData.locations;

    let html = `
      <div class="map-wrapper">
        <div class="map-header">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
            <button class="btn btn-sm" onclick="AsthitvaUI.showScreen('home')">${t("back")} ${t("home")}</button>
            <div>
              <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.showScreen('challengeHub')" style="margin-right: 0.5rem;">${t("challengeHub")}</button>
              <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.startQuest()">${t("startQuest")}</button>
            </div>
          </div>
          <h2><span class="gold-text">${t("gameTitle")}:</span> ${t("mapTitle")}</h2>
          <p class="map-subtitle">${t("mapSubtitle")}</p>
        </div>

        <div class="india-map-canvas">
          <div class="map-compass" style="position: absolute; right: 25px; top: 25px; font-size: 2.2rem; filter: drop-shadow(0 0 10px #F59E0B);">🧭</div>

          <svg class="india-outline-svg" viewBox="0 0 800 900" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="mapGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.3"/>
                <stop offset="100%" stop-color="#7C3AED" stop-opacity="0.3"/>
              </linearGradient>
            </defs>
            <path d="M 280,120 L 360,110 L 440,160 L 520,220 L 600,240 L 650,280 L 630,340 L 560,370 L 500,420 L 460,480 L 410,540 L 400,680 L 370,820 L 340,780 L 310,640 L 260,540 L 210,440 L 160,360 L 140,280 L 200,200 L 240,160 Z" class="land-mass-path" />
          </svg>

          <div class="map-pins-layer">
    `;

    const pinCoords = {
      "loc_harappa": { x: 30, y: 28 },
      "loc_nalanda": { x: 64, y: 40 },
      "loc_konark": { x: 60, y: 55 },
      "loc_hampi": { x: 42, y: 70 }
    };

    locations.forEach(loc => {
      const isUnlocked = AsthitvaStorage.getState().unlockedLocations.includes(loc.id);
      const isCompleted = AsthitvaStorage.getState().completedLocations.includes(loc.id);
      const coords = pinCoords[loc.id] || { x: 50, y: 50 };

      let statusClass = "locked";
      let statusBadge = "🔒 Locked";
      if (isCompleted) {
        statusClass = "completed";
        statusBadge = "✨ Mastered";
      } else if (isUnlocked) {
        statusClass = "unlocked";
        statusBadge = "🎯 Unlocked";
      }

      html += `
        <div class="map-pin ${statusClass}" style="left: ${coords.x}%; top: ${coords.y}%;" data-loc-id="${loc.id}">
          <div class="pin-pulse"></div>
          <div class="pin-head">${loc.icon}</div>
          <div class="pin-tooltip">
            <div class="tooltip-title">${tObj(loc.name)}</div>
            <div class="tooltip-era">${loc.era}</div>
            <div class="tooltip-status ${statusClass}">${statusBadge}</div>
          </div>
        </div>
      `;
    });

    html += `
          </div>
        </div>

        <div id="map-location-card" class="map-card-preview">
          <div class="preview-placeholder">
            <p>👈 Select any location pin on the map to view historical overview & start exploration.</p>
          </div>
        </div>
      </div>
    `;

    mapContainer.innerHTML = html;

    mapContainer.querySelectorAll(".map-pin").forEach(pin => {
      pin.addEventListener("click", () => {
        const locId = pin.getAttribute("data-loc-id");
        selectMapLocation(locId);
      });
    });

    const activeLoc = AsthitvaGame.getCurrentLocation();
    selectMapLocation(activeLoc.id);
  }

  function selectMapLocation(locId) {
    const loc = AsthitvaData.locations.find(l => l.id === locId);
    if (!loc) return;

    AsthitvaAudio.playClick();
    if (window.Asthitva3D) {
      Asthitva3D.loadModelForLocation(locId);
    }

    const state = AsthitvaStorage.getState();
    const isUnlocked = state.unlockedLocations.includes(loc.id);
    const isCompleted = state.completedLocations.includes(loc.id);

    document.querySelectorAll(".map-pin").forEach(p => p.classList.remove("active-selected"));
    const selectedPin = document.querySelector(`.map-pin[data-loc-id="${locId}"]`);
    if (selectedPin) selectedPin.classList.add("active-selected");

    const card = document.getElementById("map-location-card");
    if (!card) return;

    card.innerHTML = `
      <div class="loc-card-content" style="border-left: 4px solid ${loc.themeColor};">
        <div class="card-badge-row">
          <span class="loc-era-pill">Level ${loc.levelNum}</span>
          <span class="loc-era-pill">${loc.era}</span>
          <span class="loc-region-pill">📍 ${tObj(loc.region)}</span>
        </div>
        <h3 class="loc-card-title">${loc.icon} ${tObj(loc.name)}</h3>
        <p class="loc-card-desc">${tObj(loc.description)}</p>

        <div class="loc-card-actions" style="margin-top: 1rem; display: flex; gap: 1rem; flex-wrap: wrap;">
          ${isUnlocked ? `
            <button class="btn btn-gold btn-large" onclick="AsthitvaUI.jumpToLocation('${loc.id}')">
              ${isCompleted ? t("revisitLocation") : t("exploreLocation")}
            </button>
          ` : `
            <button class="btn btn-disabled btn-large" disabled>
              ${t("lockedLocation")}
            </button>
          `}
          <button class="btn btn-large" onclick="AsthitvaUI.showScreen('codex')">
            ${t("viewCodexEntries")}
          </button>
        </div>
      </div>
    `;
  }

  function jumpToLocation(locId) {
    const state = AsthitvaStorage.getState();
    const locIndex = AsthitvaData.locations.findIndex(l => l.id === locId);
    if (locIndex >= 0 && state.unlockedLocations.includes(locId)) {
      state.currentLevelIndex = locIndex;
      state.currentStageIndex = 0;
      AsthitvaGame.startExplorationQuest();
      resetStageAttempt();
      matchingState = { selectedLeftId: null, matchedPairs: [] };
      chronoState = { currentIds: [] };
      finalBossState = { currentStageIdx: 0 };
      showScreen("stage");
    }
  }

  // --- STAGE VIEW & MULTI-CHALLENGE RENDERER ---
  function renderStage() {
    const stageInfo = AsthitvaGame.getCurrentStageInfo();
    const loc = AsthitvaGame.getCurrentLocation();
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
            <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.showScreen('challengeHub')" style="margin-right: 0.5rem;">${t("challengeHub")}</button>
            <button class="btn btn-sm" onclick="AsthitvaUI.quitQuest()">${t("quitQuest")}</button>
          </div>
        </div>

        <div class="quiz-progress-wrapper">
          <div class="quiz-progress-bar" style="width: ${progressPct}%;"></div>
        </div>
      </div>
    `;

    // Render Stage Body based on Challenge Type
    if (stageInfo.isQuiz) {
      renderQuizStageContent(stageContent);
    } else if (stageInfo.challenge) {
      renderSpecificChallengeContent(stageContent, stageInfo.challenge);
    }

    // Universal Nav Bar
    renderUniversalNavBar(stageNav, stageInfo);
  }

  // Universal Navigation Bar Component
  function renderUniversalNavBar(navContainer, stageInfo) {
    const state = AsthitvaStorage.getState();
    const canGoPrevious = state.currentStageIndex > 0 || state.currentQuestionIndex > 0;
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    navContainer.innerHTML = `
      <div class="universal-nav-bar">
        <button class="btn btn-nav" onclick="AsthitvaUI.previousStep()" ${!canGoPrevious ? 'disabled' : ''}>
          ${t("previous")}
        </button>
        <button class="btn btn-nav" onclick="AsthitvaUI.showScreen('home')">
          ${t("home")}
        </button>
        <button class="btn btn-nav" onclick="AsthitvaUI.showScreen('map')">
          ${t("map")}
        </button>
        <button class="btn btn-nav" onclick="AsthitvaUI.showScreen('codex')">
          ${t("codex")}
        </button>
        <button class="btn btn-gold btn-nav" onclick="AsthitvaUI.nextStep()" ${!isAnswered ? 'disabled title="Complete challenge to proceed"' : ''}>
          ${t("next")}
        </button>
      </div>
    `;
  }

  // 1. Knowledge Quiz Stage Renderer (10-Question Session)
  function renderQuizStageContent(container) {
    const q = AsthitvaGame.getCurrentQuestion();
    const state = AsthitvaStorage.getState();
    if (!q) {
      container.innerHTML = `<p>Loading quiz question...</p>`;
      return;
    }

    const uAns = state.userAnswers[state.currentQuestionIndex];
    const isAnswered = (uAns !== undefined) || isCurrentStageAnswered;

    const questionText = tObj(q.question);
    const optionsArr = q.options[AsthitvaStorage.getLanguage()] || q.options["en"];

    container.innerHTML = `
      <div class="challenge-box quiz-box">
        <div class="quiz-question-card">
          <div class="q-meta-tag">10-Question Quiz | Question ${state.currentQuestionIndex + 1}/10</div>
          <h3 class="q-text">${questionText}</h3>
          
          <div class="quiz-options-list">
            ${optionsArr.map((opt, idx) => {
              let optClass = "";
              if (isAnswered) {
                if (idx === q.answer) optClass = "correct-opt";
                else if (uAns && uAns.selectedIndex === idx) optClass = "wrong-opt";
              }
              return `
                <button class="btn btn-option ${optClass}" 
                        onclick="AsthitvaUI.submitQuestionAnswer(${idx})" 
                        ${isAnswered ? 'disabled' : ''}>
                  <span class="opt-letter">${String.fromCharCode(65 + idx)}</span>
                  <span class="opt-text">${opt}</span>
                </button>
              `;
            }).join('')}
          </div>

          ${isAnswered ? `
            <div class="answer-feedback-card ${uAns && uAns.isCorrect ? 'correct' : 'incorrect'}" style="margin-top: 1.5rem;">
              <h4>${uAns && uAns.isCorrect ? '✓ Correct Answer!' : '✗ Not Quite Correct'}</h4>
              <p>${tObj(q.explanation)}</p>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  // Multi-Challenge Dispatcher
  function renderSpecificChallengeContent(container, challenge) {
    const type = challenge.type;

    if (type === "clue_hunt") {
      renderClueHuntChallenge(container, challenge);
    } else if (type === "artifact_id") {
      renderArtifactIdChallenge(container, challenge);
    } else if (type === "true_false") {
      renderTrueFalseChallenge(container, challenge);
    } else if (type === "matching") {
      renderMatchingChallenge(container, challenge);
    } else if (type === "location_challenge") {
      renderLocationChallenge(container, challenge);
    } else if (type === "missing_piece") {
      renderMissingPieceChallenge(container, challenge);
    } else if (type === "chronological") {
      renderChronologicalChallenge(container, challenge);
    } else if (type === "memory") {
      renderMemoryChallenge(container, challenge);
    } else if (type === "final_boss") {
      renderFinalBossChallenge(container, challenge);
    }
  }

  // 5. Clue Hunt Renderer
  function renderClueHuntChallenge(container, challenge) {
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    container.innerHTML = `
      <div class="challenge-box clue-box">
        <div class="challenge-header-bar">
          <span class="challenge-badge">🏺 ${t("typeClue")}</span>
          <span class="xp-badge">+${challenge.xp} XP</span>
        </div>
        <h3 class="challenge-title">${tObj(challenge.title)}</h3>
        <p class="challenge-instruction">${tObj(challenge.instruction)}</p>

        <div class="clue-hotspots-grid">
          ${challenge.hotspots.map(h => `
            <div class="clue-card-item ${isAnswered && h.isTarget ? 'target-discovered' : ''}" 
                 onclick="AsthitvaUI.submitClueSelection('${challenge.id}', '${h.id}')">
              <div class="clue-icon">${h.icon}</div>
              <h4 class="clue-name">${tObj(h.name)}</h4>
              <p class="clue-hint">${tObj(h.hint)}</p>
            </div>
          `).join('')}
        </div>

        <div id="clue-feedback-area">
          ${isAnswered ? `
            <div class="answer-feedback-card ${stageAttempt.isCorrect ? 'correct' : 'incorrect'}" style="margin-top: 1.5rem;">
              <h4>${stageAttempt.isCorrect ? '🏺 Clue Discovered!' : '✗ Not the Target Clue'}</h4>
              <p>${stageAttempt.explanation || 'Explore the archaeological site.'}</p>
              ${stageAttempt.isCorrect ? `<div style="margin-top: 0.5rem; color: #FCD34D;">📖 Knowledge Codex Entry Unlocked!</div>` : `
                <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.resetCurrentAttempt()" style="margin-top: 0.75rem;">🔄 Try Again</button>
              `}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function submitClueSelection(challengeId, hotspotId) {
    if (isCurrentStageAnswered || stageAttempt.answered) return;
    const stageInfo = AsthitvaGame.getCurrentStageInfo();
    const challenge = stageInfo.challenge || AsthitvaGame.startStandaloneChallenge(challengeId);
    if (!challenge) return;

    const res = AsthitvaGame.validateClueSelection(challenge, hotspotId);
    isCurrentStageAnswered = true;
    stageAttempt = {
      answered: true,
      isCorrect: res.isTarget,
      explanation: res.explanation || (res.hotspot ? tObj(res.hotspot.hint) : '')
    };

    if (res.isTarget) {
      showToast("🏺", t("correctToast"), "+100 XP & Codex Unlocked!");
    } else {
      showToast("🔎", "Incorrect Clue", res.hotspot ? tObj(res.hotspot.hint) : '');
    }

    renderStage();
  }

  // 4. Artifact Identification Renderer
  function renderArtifactIdChallenge(container, challenge) {
    const opts = challenge.options[AsthitvaStorage.getLanguage()] || challenge.options["en"];
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    container.innerHTML = `
      <div class="challenge-box artifact-box">
        <div class="challenge-header-bar">
          <span class="challenge-badge">✨ ${t("typeArtifact")}</span>
          <span class="xp-badge">+${challenge.xp} XP</span>
        </div>
        <h3 class="challenge-title">${tObj(challenge.title)}</h3>
        <p class="challenge-instruction">${tObj(challenge.instruction)}</p>

        <div class="artifact-visual-card">
          <div class="artifact-display-icon">${challenge.icon}</div>
          <h4 class="artifact-q-text">${tObj(challenge.question)}</h4>
        </div>

        <div class="quiz-options-list" style="margin-top: 1.5rem;">
          ${opts.map((opt, idx) => {
            let optClass = "";
            if (isAnswered) {
              if (idx === challenge.correctIndex) optClass = "correct-opt";
              else if (stageAttempt.selectedIndex === idx) optClass = "wrong-opt";
            }
            return `
              <button class="btn btn-option ${optClass}" 
                      onclick="AsthitvaUI.submitArtifactId('${challenge.id}', ${idx})" 
                      ${isAnswered ? 'disabled' : ''}>
                <span class="opt-letter">${String.fromCharCode(65 + idx)}</span>
                <span class="opt-text">${opt}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div id="artifact-feedback-area">
          ${isAnswered ? `
            <div class="answer-feedback-card ${stageAttempt.isCorrect ? 'correct' : 'incorrect'}" style="margin-top: 1.5rem;">
              <h4>${stageAttempt.isCorrect ? '✓ Artifact Identified!' : '✗ Incorrect Identification'}</h4>
              <p>${tObj(challenge.explanation)}</p>
              ${!stageAttempt.isCorrect ? `
                <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.resetCurrentAttempt()" style="margin-top: 0.75rem;">🔄 Try Again</button>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function submitArtifactId(challengeId, selectedIndex) {
    if (isCurrentStageAnswered || stageAttempt.answered) return;
    const stageInfo = AsthitvaGame.getCurrentStageInfo();
    const challenge = stageInfo.challenge;

    const res = AsthitvaGame.validateArtifactId(challenge, selectedIndex);
    isCurrentStageAnswered = true;
    stageAttempt = {
      answered: true,
      selectedIndex: selectedIndex,
      isCorrect: res.isCorrect,
      explanation: challenge.explanation
    };

    if (res.isCorrect) {
      showToast("✨", t("correctToast"), "+100 XP & Codex Unlocked!");
    } else {
      showToast("💡", t("incorrectToast"), "Study the educational insight!");
    }

    renderStage();
  }

  // 8. True or False Renderer
  function renderTrueFalseChallenge(container, challenge) {
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    container.innerHTML = `
      <div class="challenge-box tf-box">
        <div class="challenge-header-bar">
          <span class="challenge-badge">⚡ ${t("typeTrueFalse")}</span>
          <span class="xp-badge">+${challenge.xp} XP</span>
        </div>
        <h3 class="challenge-title">${tObj(challenge.title)}</h3>

        <div class="tf-statement-card">
          <div class="tf-quote-icon">📜</div>
          <p class="tf-statement-text">"${tObj(challenge.statement)}"</p>
        </div>

        <div class="tf-actions-row" style="display: flex; gap: 1.5rem; justify-content: center; margin-top: 2rem;">
          <button class="btn btn-large ${isAnswered ? (challenge.isTrue ? 'correct-opt' : (stageAttempt.userChoice === true ? 'wrong-opt' : '')) : 'btn-gold'}" 
                  onclick="AsthitvaUI.submitTrueFalse('${challenge.id}', true)" 
                  ${isAnswered ? 'disabled' : ''} style="min-width: 160px; font-size: 1.2rem;">
            ✓ TRUE
          </button>
          <button class="btn btn-large ${isAnswered ? (!challenge.isTrue ? 'correct-opt' : (stageAttempt.userChoice === false ? 'wrong-opt' : '')) : ''}" 
                  onclick="AsthitvaUI.submitTrueFalse('${challenge.id}', false)" 
                  ${isAnswered ? 'disabled' : ''} style="min-width: 160px; font-size: 1.2rem;">
            ✗ FALSE
          </button>
        </div>

        <div id="tf-feedback-area">
          ${isAnswered ? `
            <div class="answer-feedback-card ${stageAttempt.isCorrect ? 'correct' : 'incorrect'}" style="margin-top: 1.5rem;">
              <h4>${stageAttempt.isCorrect ? '✓ Correct Evaluation!' : '✗ Incorrect Evaluation'}</h4>
              <p>${tObj(challenge.explanation)}</p>
              ${!stageAttempt.isCorrect ? `
                <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.resetCurrentAttempt()" style="margin-top: 0.75rem;">🔄 Try Again</button>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function submitTrueFalse(challengeId, userChoice) {
    if (isCurrentStageAnswered || stageAttempt.answered) return;
    const stageInfo = AsthitvaGame.getCurrentStageInfo();
    const challenge = stageInfo.challenge;

    const res = AsthitvaGame.validateTrueFalse(challenge, userChoice);
    isCurrentStageAnswered = true;
    stageAttempt = {
      answered: true,
      userChoice: userChoice,
      isCorrect: res.isCorrect,
      explanation: challenge.explanation
    };

    if (res.isCorrect) {
      showToast("⭐", t("correctToast"), "+100 XP");
    } else {
      showToast("💡", t("incorrectToast"), "Re-read the historical statement.");
    }

    renderStage();
  }

  // 3. Match the Following Renderer
  function renderMatchingChallenge(container, challenge) {
    const pairs = challenge.pairs;
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    container.innerHTML = `
      <div class="challenge-box match-box">
        <div class="challenge-header-bar">
          <span class="challenge-badge">🔗 ${t("typeMatch")}</span>
          <span class="xp-badge">+${challenge.xp} XP</span>
        </div>
        <h3 class="challenge-title">${tObj(challenge.title)}</h3>
        <p class="challenge-instruction">${tObj(challenge.instruction)}</p>

        <div class="matching-columns-grid">
          <div class="match-column left-col">
            <h4>LEFT HERITAGE ITEMS</h4>
            ${pairs.map(p => {
              const isMatched = matchingState.matchedPairs.includes(p.left.id);
              const isSelected = matchingState.selectedLeftId === p.left.id;
              return `
                <div class="match-item-card ${isMatched ? 'matched' : ''} ${isSelected ? 'selected' : ''}" 
                     onclick="AsthitvaUI.selectMatchingLeft('${p.left.id}')">
                  ${tObj(p.left.text)}
                  ${isMatched ? ' ✓' : ''}
                </div>
              `;
            }).join('')}
          </div>

          <div class="match-column right-col">
            <h4>RIGHT HISTORICAL PAIRS</h4>
            ${pairs.map(p => {
              const matchedPair = pairs.find(pair => pair.right.id === p.right.id);
              const isMatched = matchedPair && matchingState.matchedPairs.includes(matchedPair.left.id);
              return `
                <div class="match-item-card ${isMatched ? 'matched' : ''}" 
                     onclick="AsthitvaUI.selectMatchingRight('${p.right.id}')">
                  ${tObj(p.right.text)}
                  ${isMatched ? ' ✓' : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div id="matching-feedback-area">
          ${isAnswered ? `
            <div class="answer-feedback-card correct" style="margin-top: 1.5rem;">
              <h4>✓ All Pairs Successfully Matched!</h4>
              <p>${tObj(challenge.explanation)}</p>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function selectMatchingLeft(leftId) {
    if (isCurrentStageAnswered || matchingState.matchedPairs.includes(leftId)) return;
    matchingState.selectedLeftId = leftId;
    AsthitvaAudio.playClick();
    renderStage();
  }

  function selectMatchingRight(rightId) {
    if (isCurrentStageAnswered || !matchingState.selectedLeftId) return;
    const stageInfo = AsthitvaGame.getCurrentStageInfo();
    const challenge = stageInfo.challenge;

    const res = AsthitvaGame.validateMatchingPair(challenge, matchingState.selectedLeftId, rightId);
    if (res.isCorrect) {
      matchingState.matchedPairs.push(matchingState.selectedLeftId);
      matchingState.selectedLeftId = null;
      showToast("✓", "Correct Match!", "Pair linked successfully.");

      if (matchingState.matchedPairs.length >= challenge.pairs.length) {
        isCurrentStageAnswered = true;
        stageAttempt = { answered: true, isCorrect: true, explanation: challenge.explanation };
        AsthitvaGame.completeMatchingChallenge(challenge);
        showToast("🏆", t("challengeComplete"), "+150 XP Earned!");
      }
    } else {
      showToast("✗", "Incorrect Pair", "Try matching with a different option.");
      matchingState.selectedLeftId = null;
    }

    renderStage();
  }

  // 7. Location Challenge Renderer
  function renderLocationChallenge(container, challenge) {
    const opts = challenge.options[AsthitvaStorage.getLanguage()] || challenge.options["en"];
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    container.innerHTML = `
      <div class="challenge-box location-box">
        <div class="challenge-header-bar">
          <span class="challenge-badge">📍 ${t("typeLocation")}</span>
          <span class="xp-badge">+${challenge.xp} XP</span>
        </div>
        <h3 class="challenge-title">${tObj(challenge.title)}</h3>
        <p class="challenge-instruction">${tObj(challenge.instruction)}</p>

        <div class="location-map-visual">
          <div class="loc-compass-icon">🧭</div>
          <h4>Where in India is this Heritage Sanctuary located?</h4>
        </div>

        <div class="quiz-options-list" style="margin-top: 1.5rem;">
          ${opts.map((opt, idx) => {
            let optClass = "";
            if (isAnswered) {
              if (idx === challenge.correctIndex) optClass = "correct-opt";
              else if (stageAttempt.selectedIndex === idx) optClass = "wrong-opt";
            }
            return `
              <button class="btn btn-option ${optClass}" 
                      onclick="AsthitvaUI.submitLocationChallenge('${challenge.id}', ${idx})" 
                      ${isAnswered ? 'disabled' : ''}>
                <span class="opt-letter">${String.fromCharCode(65 + idx)}</span>
                <span class="opt-text">${opt}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div id="location-feedback-area">
          ${isAnswered ? `
            <div class="answer-feedback-card ${stageAttempt.isCorrect ? 'correct' : 'incorrect'}" style="margin-top: 1.5rem;">
              <h4>${stageAttempt.isCorrect ? '📍 Sanctuary Location Verified!' : '✗ Location Incorrect'}</h4>
              <p>${tObj(challenge.explanation)}</p>
              ${!stageAttempt.isCorrect ? `
                <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.resetCurrentAttempt()" style="margin-top: 0.75rem;">🔄 Try Again</button>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function submitLocationChallenge(challengeId, selectedIndex) {
    if (isCurrentStageAnswered || stageAttempt.answered) return;
    const stageInfo = AsthitvaGame.getCurrentStageInfo();
    const challenge = stageInfo.challenge;

    const res = AsthitvaGame.validateLocationChallenge(challenge, selectedIndex);
    isCurrentStageAnswered = true;
    stageAttempt = {
      answered: true,
      selectedIndex: selectedIndex,
      isCorrect: res.isCorrect,
      explanation: challenge.explanation
    };

    if (res.isCorrect) {
      showToast("📍", "Location Discovered!", "+100 XP & Map Updated!");
    } else {
      showToast("💡", t("incorrectToast"), "Check geography details.");
    }

    renderStage();
  }

  // 9. Missing Piece Challenge Renderer
  function renderMissingPieceChallenge(container, challenge) {
    const opts = challenge.options[AsthitvaStorage.getLanguage()] || challenge.options["en"];
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    container.innerHTML = `
      <div class="challenge-box missing-box">
        <div class="challenge-header-bar">
          <span class="challenge-badge">🧩 ${t("typeMissing")}</span>
          <span class="xp-badge">+${challenge.xp} XP</span>
        </div>
        <h3 class="challenge-title">${tObj(challenge.title)}</h3>
        <p class="challenge-instruction">${tObj(challenge.instruction)}</p>

        <div class="timeline-sequence-list">
          ${challenge.sequence.map((seq, idx) => `
            <div class="timeline-seq-item ${seq.isMissing ? 'missing-slot' : ''}">
              <span class="seq-num">${idx + 1}</span>
              <span class="seq-text">${seq.isMissing ? (isAnswered ? opts[challenge.correctIndex] : '❓ MISSING TIMELINE EVENT') : tObj(seq)}</span>
            </div>
          `).join('<div class="seq-arrow">↓</div>')}
        </div>

        <div class="quiz-options-list" style="margin-top: 2rem;">
          ${opts.map((opt, idx) => {
            let optClass = "";
            if (isAnswered) {
              if (idx === challenge.correctIndex) optClass = "correct-opt";
              else if (stageAttempt.selectedIndex === idx) optClass = "wrong-opt";
            }
            return `
              <button class="btn btn-option ${optClass}" 
                      onclick="AsthitvaUI.submitMissingPiece('${challenge.id}', ${idx})" 
                      ${isAnswered ? 'disabled' : ''}>
                <span class="opt-letter">${String.fromCharCode(65 + idx)}</span>
                <span class="opt-text">${opt}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div id="missing-feedback-area">
          ${isAnswered ? `
            <div class="answer-feedback-card ${stageAttempt.isCorrect ? 'correct' : 'incorrect'}" style="margin-top: 1.5rem;">
              <h4>${stageAttempt.isCorrect ? '✓ Historical Timeline Restored!' : '✗ Incorrect Event Selected'}</h4>
              <p>${tObj(challenge.explanation)}</p>
              ${!stageAttempt.isCorrect ? `
                <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.resetCurrentAttempt()" style="margin-top: 0.75rem;">🔄 Try Again</button>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function submitMissingPiece(challengeId, selectedIndex) {
    if (isCurrentStageAnswered || stageAttempt.answered) return;
    const stageInfo = AsthitvaGame.getCurrentStageInfo();
    const challenge = stageInfo.challenge;

    const res = AsthitvaGame.validateMissingPiece(challenge, selectedIndex);
    isCurrentStageAnswered = true;
    stageAttempt = {
      answered: true,
      selectedIndex: selectedIndex,
      isCorrect: res.isCorrect,
      explanation: challenge.explanation
    };

    if (res.isCorrect) {
      showToast("⏳", "Timeline Restored!", "+150 XP");
    } else {
      showToast("💡", t("incorrectToast"), "Review sequence chronological dates.");
    }

    renderStage();
  }

  // 2. Chronological Order Renderer
  function renderChronologicalChallenge(container, challenge) {
    if (chronoState.currentIds.length === 0) {
      chronoState.currentIds = challenge.items.map(it => it.id).sort(() => Math.random() - 0.5);
    }

    const currentItems = chronoState.currentIds.map(id => challenge.items.find(it => it.id === id));
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    container.innerHTML = `
      <div class="challenge-box chrono-box">
        <div class="challenge-header-bar">
          <span class="challenge-badge">⏳ ${t("typeChrono")}</span>
          <span class="xp-badge">+${challenge.xp} XP</span>
        </div>
        <h3 class="challenge-title">${tObj(challenge.title)}</h3>
        <p class="challenge-instruction">${tObj(challenge.instruction)}</p>

        <div class="reorder-cards-list">
          ${currentItems.map((item, idx) => `
            <div class="reorder-card">
              <div class="reorder-rank-badge">Position ${idx + 1}</div>
              <div class="reorder-content">
                <strong>${tObj(item.text)}</strong>
                ${isAnswered ? `<span class="year-pill">${item.yearInfo}</span>` : ''}
              </div>
              ${!isAnswered ? `
                <div class="reorder-btn-group">
                  <button class="btn btn-sm" onclick="AsthitvaUI.moveChronoItem(${idx}, -1)" ${idx === 0 ? 'disabled' : ''}>▲ Up</button>
                  <button class="btn btn-sm" onclick="AsthitvaUI.moveChronoItem(${idx}, 1)" ${idx === currentItems.length - 1 ? 'disabled' : ''}>▼ Down</button>
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>

        ${!isAnswered ? `
          <div style="text-align: center; margin-top: 2rem;">
            <button class="btn btn-gold btn-large" onclick="AsthitvaUI.submitChronologicalOrder('${challenge.id}')">
              ${t("submitOrder")}
            </button>
          </div>
        ` : ''}

        <div id="chrono-feedback-area">
          ${isAnswered ? `
            <div class="answer-feedback-card ${stageAttempt.isCorrect ? 'correct' : 'incorrect'}" style="margin-top: 1.5rem;">
              <h4>${stageAttempt.isCorrect ? '✓ Correct Chronological Sequence!' : '✗ Chronological Sequence Needs Revision'}</h4>
              <p>${tObj(challenge.explanation)}</p>
              ${!stageAttempt.isCorrect ? `
                <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.resetCurrentAttempt()" style="margin-top: 0.75rem;">🔄 Try Again</button>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function moveChronoItem(fromIdx, direction) {
    if (isCurrentStageAnswered || stageAttempt.answered) return;
    const toIdx = fromIdx + direction;
    if (toIdx < 0 || toIdx >= chronoState.currentIds.length) return;

    const temp = chronoState.currentIds[fromIdx];
    chronoState.currentIds[fromIdx] = chronoState.currentIds[toIdx];
    chronoState.currentIds[toIdx] = temp;

    AsthitvaAudio.playClick();
    renderStage();
  }

  function submitChronologicalOrder(challengeId) {
    if (isCurrentStageAnswered || stageAttempt.answered) return;
    const stageInfo = AsthitvaGame.getCurrentStageInfo();
    const challenge = stageInfo.challenge;

    const res = AsthitvaGame.validateChronologicalOrder(challenge, chronoState.currentIds);
    isCurrentStageAnswered = true;
    stageAttempt = {
      answered: true,
      isCorrect: res.isCorrect,
      explanation: challenge.explanation
    };

    if (res.isCorrect) {
      showToast("⏳", "Correct Order!", "+150 XP");
    } else {
      showToast("✗", "Not Quite", "Review item dates and reorder.");
    }

    renderStage();
  }

  // 6. Memory Challenge Renderer
  function renderMemoryChallenge(container, challenge) {
    const mem = AsthitvaGame.initMemoryGame(challenge);
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    container.innerHTML = `
      <div class="challenge-box memory-box">
        <div class="challenge-header-bar">
          <span class="challenge-badge">🧠 ${t("typeMemory")}</span>
          <span class="xp-badge">+${challenge.xp} XP</span>
        </div>
        <h3 class="challenge-title">${tObj(challenge.title)}</h3>
        <p class="challenge-instruction">${tObj(challenge.instruction)}</p>

        <div class="memory-grid-canvas">
          ${mem.cards.map((c, idx) => `
            <div class="memory-card ${c.isFlipped ? 'flipped' : ''} ${c.isMatched ? 'matched' : ''}" 
                 onclick="AsthitvaUI.flipMemoryCard(${idx}, '${challenge.id}')">
              <div class="card-face card-back">❓</div>
              <div class="card-face card-front">
                <span class="mem-icon">${c.icon}</span>
                <span class="mem-name">${tObj(c.name)}</span>
              </div>
            </div>
          `).join('')}
        </div>

        <div id="memory-feedback-area">
          ${isAnswered ? `
            <div class="answer-feedback-card correct" style="margin-top: 1.5rem;">
              <h4>✓ Memory Pairs Cleared!</h4>
              <p>You have mastered the heritage memory challenge.</p>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function flipMemoryCard(cardIndex, challengeId) {
    if (isCurrentStageAnswered || stageAttempt.answered) return;
    const stageInfo = AsthitvaGame.getCurrentStageInfo();
    const challenge = stageInfo.challenge;

    const res = AsthitvaGame.flipMemoryCard(cardIndex, challenge);
    if (res.action === "mismatch") {
      renderStage();
      setTimeout(() => {
        AsthitvaGame.resetMemoryMismatch();
        renderStage();
      }, 1000);
    } else if (res.action === "win") {
      isCurrentStageAnswered = true;
      stageAttempt = { answered: true, isCorrect: true, explanation: "Memory challenge cleared!" };
      showToast("🧠", "Memory Master!", "+150 XP");
      renderStage();
    } else if (res.action === "flip" || res.action === "match") {
      renderStage();
    }
  }

  // 10. Final Boss Challenge Renderer (5-Stage Boss)
  function renderFinalBossChallenge(container, challenge) {
    const stageObj = challenge.stages[finalBossState.currentStageIdx];
    const isAnswered = isCurrentStageAnswered || stageAttempt.answered;

    container.innerHTML = `
      <div class="challenge-box final-boss-box">
        <div class="challenge-header-bar">
          <span class="challenge-badge">🏆 ${t("typeFinal")} (Stage ${stageObj.stageNum}/5)</span>
          <span class="xp-badge">+500 XP</span>
        </div>
        <h3 class="challenge-title">${tObj(challenge.title)}</h3>
        <p class="challenge-instruction">${tObj(stageObj.title)}</p>

        <div class="boss-stage-body">
          ${stageObj.type === "artifact_id" || stageObj.type === "quiz" ? `
            <div class="artifact-visual-card">
              <div class="artifact-display-icon">${stageObj.icon || '🏺'}</div>
              <h4>${tObj(stageObj.question)}</h4>
            </div>
            <div class="quiz-options-list" style="margin-top: 1rem;">
              ${(stageObj.options[AsthitvaStorage.getLanguage()] || stageObj.options["en"]).map((opt, idx) => {
                let optClass = "";
                if (isAnswered) {
                  if (idx === stageObj.correctIndex) optClass = "correct-opt";
                  else if (stageAttempt.selectedIndex === idx) optClass = "wrong-opt";
                }
                return `
                  <button class="btn btn-option ${optClass}" onclick="AsthitvaUI.submitFinalBossStage(${idx})" ${isAnswered ? 'disabled' : ''}>
                    <span class="opt-letter">${String.fromCharCode(65 + idx)}</span>
                    <span class="opt-text">${opt}</span>
                  </button>
                `;
              }).join('')}
            </div>
          ` : stageObj.type === "matching" ? `
            <p>Match the key relics of ancient India:</p>
            <div class="matching-columns-grid">
              ${stageObj.pairs.map(p => `
                <div class="match-item-card matched" style="margin-bottom: 0.5rem;">
                  ${tObj(p.left.text)} ➔ ${tObj(p.right.text)}
                </div>
              `).join('')}
            </div>
            ${!isAnswered ? `
              <button class="btn btn-gold btn-large" onclick="AsthitvaUI.submitFinalBossStage(0)" style="margin-top: 1rem;">Confirm Heritage Pairing ➔</button>
            ` : ''}
          ` : stageObj.type === "chronological" ? `
            <div class="timeline-sequence-list">
              ${stageObj.items.map((it, idx) => `
                <div class="timeline-seq-item">
                  <span class="seq-num">${idx + 1}</span>
                  <span class="seq-text">${tObj(it.text)} (${it.yearInfo})</span>
                </div>
              `).join('')}
            </div>
            ${!isAnswered ? `
              <button class="btn btn-gold btn-large" onclick="AsthitvaUI.submitFinalBossStage(0)" style="margin-top: 1rem;">Verify Timeline Era ➔</button>
            ` : ''}
          ` : stageObj.type === "clue_hunt" ? `
            <div class="clue-hotspots-grid">
              ${stageObj.hotspots.map(h => `
                <div class="clue-card-item target-discovered" onclick="AsthitvaUI.submitFinalBossStage(0)">
                  <div class="clue-icon">${h.icon}</div>
                  <h4>${tObj(h.name)}</h4>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div id="boss-feedback-area">
            ${isAnswered ? `
              <div class="answer-feedback-card ${stageAttempt.isCorrect ? 'correct' : 'incorrect'}" style="margin-top: 1.5rem;">
                <h4>${stageAttempt.isCorrect ? '⚔️ Stage Mastered!' : '✗ Stage Challenge Failed'}</h4>
                <p>${stageAttempt.explanation || 'Heritage Guardian evaluation complete.'}</p>
                ${!stageAttempt.isCorrect ? `
                  <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.resetCurrentAttempt()" style="margin-top: 0.75rem;">🔄 Try Again</button>
                ` : ''}
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function submitFinalBossStage(idx) {
    if (isCurrentStageAnswered || stageAttempt.answered) return;
    const boss = AsthitvaData.finalChallenge;
    const stageObj = boss.stages[finalBossState.currentStageIdx];

    const isCorrect = (stageObj.correctIndex === undefined) || (idx === stageObj.correctIndex);

    stageAttempt = {
      answered: true,
      selectedIndex: idx,
      isCorrect: isCorrect,
      explanation: stageObj.explanation ? tObj(stageObj.explanation) : "Ancient heritage trial completed."
    };

    if (!isCorrect) {
      showToast("✗", "Stage Challenge Retry", "Study the historical facts!");
      AsthitvaAudio.playWrong();
      renderStage();
      return;
    }

    AsthitvaAudio.playCorrect();
    isCurrentStageAnswered = true;
    finalBossState.currentStageIdx++;

    if (finalBossState.currentStageIdx >= boss.stages.length) {
      AsthitvaStorage.addXP(500);
      AsthitvaStorage.unlockAchievement("ach_grand_guardian");
      AsthitvaAudio.playVictory();
      openCertificateModal();
    } else {
      showToast("⚔️", `Stage ${finalBossState.currentStageIdx} Complete!`, "Advancing to next stage...");
      renderStage();
    }
  }

  function submitQuestionAnswer(optIdx) {
    if (isCurrentStageAnswered || stageAttempt.answered) return;
    const result = AsthitvaGame.submitQuestionAnswer(optIdx);

    isCurrentStageAnswered = true;
    stageAttempt = {
      answered: true,
      selectedIndex: optIdx,
      isCorrect: result.isCorrect,
      explanation: tObj(result.explanation)
    };

    if (result.isCorrect) {
      showToast("⭐", t("correctToast"), "+100 XP");
    } else {
      showToast("💡", t("incorrectToast"), "Study the educational insight!");
    }

    renderStage();
  }

  function nextStep() {
    AsthitvaAudio.playClick();
    const stageInfo = AsthitvaGame.getCurrentStageInfo();

    if (stageInfo.isQuiz) {
      const stepResult = AsthitvaGame.nextQuestionStep();
      if (stepResult.isQuizFinished) {
        showScreen("quizSummary");
      } else {
        resetStageAttempt();
        renderStage();
      }
    } else {
      const res = AsthitvaGame.advanceChallengeStage();
      if (res.isGameFinished) {
        openCertificateModal();
      } else if (res.isStandaloneComplete) {
        showScreen("challengeHub");
      } else {
        resetStageAttempt();
        matchingState = { selectedLeftId: null, matchedPairs: [] };
        chronoState = { currentIds: [] };
        renderStage();
      }
    }
  }

  function previousStep() {
    AsthitvaAudio.playClick();
    const stageInfo = AsthitvaGame.getCurrentStageInfo();
    if (stageInfo.isQuiz) {
      AsthitvaGame.previousQuestionStep();
    } else {
      AsthitvaGame.previousChallengeStage();
    }
    resetStageAttempt();
    renderStage();
  }

  // --- MINI-GAMES HUB SCREEN ---
  function renderChallengeHub() {
    const hubContainer = document.getElementById("challenge-hub-container");
    if (!hubContainer) return;

    const gameTypes = [
      { id: "typeQuiz", name: t("typeQuiz"), icon: "❓", desc: "10-Question MCQ session sampled from question bank." },
      { id: "typeChrono", name: t("typeChrono"), icon: "⏳", desc: "Arrange historical milestones in chronological sequence." },
      { id: "typeMatch", name: t("typeMatch"), icon: "🔗", desc: "Match scholars, relics & monuments with historical contributions." },
      { id: "typeArtifact", name: t("typeArtifact"), icon: "🏺", desc: "Examine 3D relics and identify their cultural names." },
      { id: "typeClue", name: t("typeClue"), icon: "🔎", desc: "Excavate archaeological hotspots to uncover hidden secrets." },
      { id: "typeMemory", name: t("typeMemory"), icon: "🧠", desc: "Flip cards to find matching heritage relic pairs." },
      { id: "typeLocation", name: t("typeLocation"), icon: "📍", desc: "Identify ancient sanctuaries on the historical map." },
      { id: "typeTrueFalse", name: t("typeTrueFalse"), icon: "⚡", desc: "Evaluate ancient architecture & science statements." },
      { id: "typeMissing", name: t("typeMissing"), icon: "🧩", desc: "Fill in the missing milestone to restore historical timelines." },
      { id: "typeFinal", name: t("typeFinal"), icon: "🏆", desc: "5-Stage Boss challenge combining all heritage skills!" }
    ];

    let html = `
      <div class="stage-wrapper" style="max-width: 1000px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
          <h2>🎮 <span class="gold-text">ASTHITVA Mini-Games Arcade</span></h2>
          <div>
            <button class="btn btn-sm" onclick="AsthitvaUI.showScreen('map')">📍 Map</button>
            <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.showScreen('home')">🏠 Home</button>
          </div>
        </div>
        <p style="margin-bottom: 2rem; color: var(--color-gold-light);">Play any of the 10 interactive challenge engines directly or continue your exploration quest!</p>

        <div class="arcade-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem;">
          ${gameTypes.map(gt => `
            <div class="challenge-box arcade-card" style="cursor: pointer; transition: transform 0.2s;" onclick="AsthitvaUI.launchArcadeChallenge('${gt.id}')">
              <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">${gt.icon}</div>
              <h3 style="color: var(--color-gold-light); margin-bottom: 0.5rem;">${gt.name}</h3>
              <p style="font-size: 0.9rem; opacity: 0.85;">${gt.desc}</p>
              <button class="btn btn-sm btn-gold" style="margin-top: 1rem; width: 100%;">Play Arcade Mode ➔</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    hubContainer.innerHTML = html;
  }

  function launchArcadeChallenge(typeId) {
    AsthitvaAudio.playClick();
    resetStageAttempt();
    matchingState = { selectedLeftId: null, matchedPairs: [] };
    chronoState = { currentIds: [] };
    finalBossState = { currentStageIdx: 0 };

    if (typeId === "typeQuiz") {
      AsthitvaGame.initQuizSession("loc_harappa");
      showScreen("stage");
    } else {
      let targetId = "clue_harappa";
      if (typeId === "typeChrono") targetId = "chrono_konark";
      else if (typeId === "typeMatch") targetId = "match_nalanda";
      else if (typeId === "typeArtifact") targetId = "artifact_harappa";
      else if (typeId === "typeMemory") targetId = "memory_konark";
      else if (typeId === "typeLocation") targetId = "loc_chal_nalanda";
      else if (typeId === "typeTrueFalse") targetId = "tf_harappa";
      else if (typeId === "typeMissing") targetId = "missing_timeline_nalanda";
      else if (typeId === "typeFinal") targetId = "final_challenge";

      AsthitvaGame.startStandaloneChallenge(targetId);
      showScreen("stage");
    }
  }

  // --- POST-QUIZ SUMMARY SCREEN ---
  function renderQuizSummaryScreen() {
    const summaryContainer = document.getElementById("quiz-summary-container");
    if (!summaryContainer) return;

    const summary = AsthitvaGame.getQuizSummary();
    const loc = AsthitvaGame.getCurrentLocation();

    let html = `
      <div class="story-box" style="max-width: 800px; padding: 3rem;">
        <div style="font-size: 4rem; margin-bottom: 0.5rem;">🏆</div>
        <h2 class="gold-text">${t("quizComplete")}</h2>
        <p style="color: var(--color-gold-light); font-size: 1.3rem; margin-bottom: 2rem;">${loc.icon} ${tObj(loc.name)}</p>

        <div class="summary-stats-grid">
          <div class="summary-stat-card">
            <span class="stat-label">${t("score")}</span>
            <span class="stat-value">${summary.correctCount} / 10</span>
          </div>
          <div class="summary-stat-card">
            <span class="stat-label">${t("accuracy")}</span>
            <span class="stat-value">${summary.accuracyPct}%</span>
          </div>
          <div class="summary-stat-card">
            <span class="stat-label">${t("xpEarned")}</span>
            <span class="stat-value">+${summary.xpEarned} XP</span>
          </div>
          <div class="summary-stat-card">
            <span class="stat-label">${t("knowledgeLevel")}</span>
            <span class="stat-value" style="font-size: 1.1rem; color: #FCD34D;">${summary.title}</span>
          </div>
        </div>

        <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap; margin-top: 2.5rem;">
          <button class="btn btn-large" onclick="AsthitvaUI.showScreen('review')">
            ${t("reviewAnswers")}
          </button>
          <button class="btn btn-large" onclick="AsthitvaUI.replayQuiz()">
            ${t("replayQuiz")}
          </button>
          <button class="btn btn-gold btn-large" onclick="AsthitvaUI.continueToNextLevel()">
            ${t("continueQuest")}
          </button>
          <button class="btn btn-large" onclick="AsthitvaUI.showScreen('home')">
            ${t("home")}
          </button>
        </div>
      </div>
    `;

    summaryContainer.innerHTML = html;
  }

  function replayQuiz() {
    AsthitvaAudio.playClick();
    AsthitvaGame.replayCurrentQuiz();
    resetStageAttempt();
    showScreen("stage");
  }

  function continueToNextLevel() {
    AsthitvaAudio.playClick();
    const result = AsthitvaGame.advanceToNextLevel();
    if (result.isGameFinished) {
      openCertificateModal();
    } else {
      resetStageAttempt();
      showScreen("stage");
    }
  }

  // --- REVIEW ANSWERS SCREEN ---
  function renderReviewAnswers() {
    const reviewContainer = document.getElementById("review-container");
    if (!reviewContainer) return;

    const list = AsthitvaGame.getAnswersReviewList();

    let html = `
      <div class="stage-wrapper" style="max-width: 900px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
          <h2><span class="gold-text">${t("reviewTitle")}</span></h2>
          <button class="btn btn-gold" onclick="AsthitvaUI.showScreen('quizSummary')">← Back to Summary</button>
        </div>

        <div style="display: flex; flex-direction: column; gap: 1.5rem;">
          ${list.map(item => {
            const qObj = item.questionObj;
            const qText = tObj(qObj.question);
            const opts = qObj.options[AsthitvaStorage.getLanguage()] || qObj.options["en"];
            const pAnsText = item.selectedIndex >= 0 ? opts[item.selectedIndex] : "Not Answered";
            const cAnsText = opts[item.correctIndex];

            return `
              <div class="challenge-box" style="border-left: 5px solid ${item.isCorrect ? 'var(--color-emerald)' : 'var(--color-vermilion)'};">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.75rem;">
                  <span class="loc-era-pill">Q${item.questionNum} of 10</span>
                  <span class="badge-status-pill ${item.isCorrect ? 'earned' : 'locked'}">${item.isCorrect ? '✓ Correct' : '✗ Incorrect'}</span>
                </div>
                <h4 style="font-size: 1.15rem; margin-bottom: 1rem;">${qText}</h4>
                
                <div style="display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.95rem;">
                  <div><strong>${t("yourAnswer")}:</strong> <span style="color: ${item.isCorrect ? '#6EE7B7' : '#FCA5A5'};">${pAnsText}</span></div>
                  <div><strong>${t("correctAnswer")}:</strong> <span style="color: #6EE7B7;">${cAnsText}</span></div>
                  <div style="margin-top: 0.5rem; background: rgba(255,255,255,0.05); padding: 0.8rem; border-radius: 8px;">
                    <strong>${t("explanation")}:</strong> ${tObj(qObj.explanation)}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div style="text-align: center; margin-top: 2rem;">
          <button class="btn btn-gold btn-large" onclick="AsthitvaUI.showScreen('quizSummary')">← Back to Summary</button>
        </div>
      </div>
    `;

    reviewContainer.innerHTML = html;
  }

  // --- KNOWLEDGE CODEX VIEW ---
  function renderCodex() {
    const codexContainer = document.getElementById("codex-container");
    if (!codexContainer) return;

    const allCodex = AsthitvaData.codex;
    const userUnlocked = AsthitvaStorage.getState().codexEntries;

    const categories = ["ALL", "🏛️ Monuments", "📜 History", "🎨 Art & Culture", "🏺 Artifacts", "👑 Historical Figures"];

    let html = `
      <div class="codex-wrapper">
        <div class="codex-header">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
            <button class="btn btn-sm" onclick="AsthitvaUI.goBack()">${t("back")}</button>
            <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.showScreen('home')">${t("home")}</button>
          </div>
          <h2><span class="gold-text">${t("gameTitle")} ${t("codex")}:</span> ${t("codexTitle")}</h2>
          <p>${t("codexSubtitle")} (${userUnlocked.length}/${Object.keys(allCodex).length} Unlocked)</p>
        </div>

        <div class="codex-categories-row" style="display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; margin-bottom: 2rem;">
          ${categories.map(cat => `
            <button class="btn btn-sm ${activeCodexCategory === cat ? 'btn-gold' : ''}" onclick="AsthitvaUI.filterCodex('${cat}')">
              ${cat}
            </button>
          `).join('')}
        </div>

        <div class="codex-grid">
          ${Object.keys(allCodex).map(key => {
            const entry = allCodex[key];
            const isUnlocked = userUnlocked.includes(key);

            if (activeCodexCategory !== "ALL" && entry.category !== activeCodexCategory) {
              return '';
            }

            return `
              <div class="codex-card ${isUnlocked ? 'unlocked' : 'locked'}">
                <div class="codex-card-header">
                  <span class="codex-icon">${isUnlocked ? entry.icon : '🔒'}</span>
                  <div>
                    <h4 class="codex-title">${isUnlocked ? tObj(entry.title) : t("undiscovered")}</h4>
                    <span class="codex-meta">${isUnlocked ? entry.location + ' | ' + entry.era : 'Complete challenges to reveal'}</span>
                  </div>
                </div>
                <div class="codex-body">
                  <p>${isUnlocked ? tObj(entry.summary) : '🔒 Complete Level challenges and discover clues to reveal this entry.'}</p>
                  ${isUnlocked ? `<div class="codex-discovered-tag">✓ ${t("discoveredIn")} ${tObj(entry.discoveredIn)}</div>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    codexContainer.innerHTML = html;
  }

  function filterCodex(cat) {
    AsthitvaAudio.playClick();
    activeCodexCategory = cat;
    renderCodex();
  }

  // --- HERITAGE HONORS (ALWAYS ACCESSIBLE BADGE GRID) ---
  function renderBadges() {
    const badgesContainer = document.getElementById("badges-container");
    if (!badgesContainer) return;

    const allBadges = AsthitvaData.achievements;
    const state = AsthitvaStorage.getState();
    const userBadges = state.achievements;

    let html = `
      <div class="badges-wrapper">
        <div class="badges-header">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
            <button class="btn btn-sm" onclick="AsthitvaUI.goBack()">${t("back")}</button>
            <button class="btn btn-sm btn-gold" onclick="AsthitvaUI.showScreen('home')">${t("home")}</button>
          </div>
          <h2><span class="gold-text">${t("honorsTitle")}</span></h2>
          <p>${t("honorsSubtitle")} (${userBadges.length}/${allBadges.length} Unlocked)</p>
        </div>

        <div class="badges-grid">
          ${allBadges.map(b => {
            const isEarned = userBadges.includes(b.id);
            const dateStr = state.achievementTimestamps[b.id] || "";
            return `
              <div class="badge-card ${isEarned ? 'earned' : 'locked'}">
                <div class="badge-icon-wrap">${b.icon}</div>
                <h3 class="badge-name">${tObj(b.title)}</h3>
                <p class="badge-desc">${tObj(b.desc)}</p>
                <div class="badge-status-pill ${isEarned ? 'earned' : 'locked'}">
                  ${isEarned ? t("unlockedBadge") + ' (' + dateStr + ')' : t("lockedBadge") + ': ' + tObj(b.reqText)}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="cert-trigger-box">
          <h3>🎓 Custodian Certificate of Completion</h3>
          <p>Generate your official printable Indian Heritage Explorer Diploma once you complete the quest.</p>
          <button class="btn btn-gold btn-large" onclick="AsthitvaUI.openCertificateModal()">
            ${t("viewDiploma")}
          </button>
        </div>
      </div>
    `;

    badgesContainer.innerHTML = html;
  }

  function confirmNewGame() {
    if (confirm(t("resetConfirmText"))) {
      AsthitvaStorage.resetProgress();
      AsthitvaGame.init();
      showToast("🆕", "New Game Started", "Your progress has been reset.");
      showScreen("home");
    }
  }

  function openCertificateModal() {
    const stats = AsthitvaGame.getGameStats();
    const state = AsthitvaStorage.getState();

    el.certPrintName.textContent = state.playerName || "Custodian";
    el.certPoints.textContent = stats.xp + " XP";
    el.certBadgesCount.textContent = stats.unlockedAchievements + " / " + stats.totalAchievements;
    el.certDate.textContent = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });

    el.certModal.classList.add("active");
  }

  function updateCertName(name) {
    AsthitvaStorage.setPlayerName(name);
    el.certPrintName.textContent = name || "Custodian";
  }

  function closeCertificateModal() {
    el.certModal.classList.remove("active");
  }

  function printCertificate() {
    window.print();
  }

  return {
    init: function() {
      try {
        cacheDOM();
        translateEntireUI();
        showScreen("home");
      } catch(e) {
        console.error("AsthitvaUI init exception:", e);
        const homeScreen = document.getElementById("screen-home");
        if (homeScreen) {
          document.querySelectorAll(".game-screen").forEach(s => s.classList.remove("active"));
          homeScreen.classList.add("active");
        }
      }
    },
    showScreen: showScreen,
    changeLanguage: changeLanguage,
    goBack: goBack,
    quitQuest: quitQuest,
    startQuest: startQuest,
    selectMapLocation: selectMapLocation,
    jumpToLocation: jumpToLocation,
    submitQuestionAnswer: submitQuestionAnswer,
    submitClueSelection: submitClueSelection,
    submitArtifactId: submitArtifactId,
    submitTrueFalse: submitTrueFalse,
    selectMatchingLeft: selectMatchingLeft,
    selectMatchingRight: selectMatchingRight,
    submitLocationChallenge: submitLocationChallenge,
    submitMissingPiece: submitMissingPiece,
    moveChronoItem: moveChronoItem,
    submitChronologicalOrder: submitChronologicalOrder,
    flipMemoryCard: flipMemoryCard,
    submitFinalBossStage: submitFinalBossStage,
    resetCurrentAttempt: resetCurrentAttempt,
    nextStep: nextStep,
    previousStep: previousStep,
    replayQuiz: replayQuiz,
    continueToNextLevel: continueToNextLevel,
    filterCodex: filterCodex,
    confirmNewGame: confirmNewGame,
    openCertificateModal: openCertificateModal,
    updateCertName: updateCertName,
    closeCertificateModal: closeCertificateModal,
    printCertificate: printCertificate,
    launchArcadeChallenge: launchArcadeChallenge,
    toggleAudio: function() {
      const isMuted = AsthitvaAudio.toggleMute();
      if (el.audioIcon) {
        el.audioIcon.textContent = isMuted ? t("soundOff") : t("soundOn");
      }
    }
  };
})();
