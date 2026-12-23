import sys, re

# 1. Update js/storage.js
storage_path = r"c:\Users\K P Kumar\OneDrive\Desktop\SIH\js\storage.js"

storage_code = """/**
 * ASTHITVA: The Lost Heritage - State & Storage Manager (Multi-Game Challenge Engine)
 * Persistent state tracking for level progression, selected language, XP, achievements, codex, and mini-game challenges.
 */

window.AsthitvaStorage = (function() {
  const STORAGE_KEY = "asthitva_heritage_progress_v3";

  const defaultState = {
    playerName: "Custodian",
    selectedLanguage: "en", // "en", "hi", "te"
    xp: 0,
    score: 0,
    currentLevelIndex: 0, // 0 = Harappa, 1 = Nalanda, 2 = Konark, 3 = Hampi
    currentStageIndex: 0, // active challenge step within location sequence
    currentQuizQuestions: [], // active pool of 10 sampled question objects
    currentQuestionIndex: 0,
    userAnswers: [], // player answer selections for review [{ questionId, selectedIndex, isCorrect }]
    unlockedLocations: ["loc_harappa"],
    completedLocations: [],
    completedQuestions: [], // list of question IDs solved
    completedChallengeTypes: [], // list of unique challenge types completed
    completedChallengeIds: [], // list of challenge IDs completed
    discoveredArtifacts: [],
    codexEntries: [],
    achievements: [],
    achievementTimestamps: {}
  };

  let state = JSON.parse(JSON.stringify(defaultState));

  function sanitizeState() {
    if (!state || typeof state !== "object") {
      state = JSON.parse(JSON.stringify(defaultState));
    }
    if (!Array.isArray(state.unlockedLocations)) state.unlockedLocations = ["loc_harappa"];
    if (!state.unlockedLocations.includes("loc_harappa")) state.unlockedLocations.unshift("loc_harappa");

    if (!Array.isArray(state.completedLocations)) state.completedLocations = [];
    if (!Array.isArray(state.completedQuestions)) state.completedQuestions = [];
    if (!Array.isArray(state.completedChallengeTypes)) state.completedChallengeTypes = [];
    if (!Array.isArray(state.completedChallengeIds)) state.completedChallengeIds = [];
    if (!Array.isArray(state.discoveredArtifacts)) state.discoveredArtifacts = [];
    if (!Array.isArray(state.codexEntries)) state.codexEntries = [];
    if (!Array.isArray(state.achievements)) state.achievements = [];
    if (!Array.isArray(state.userAnswers)) state.userAnswers = [];
    if (!Array.isArray(state.currentQuizQuestions)) state.currentQuizQuestions = [];
    if (!state.achievementTimestamps || typeof state.achievementTimestamps !== "object") state.achievementTimestamps = {};

    if (!["en", "hi", "te"].includes(state.selectedLanguage)) state.selectedLanguage = "en";
    if (typeof state.xp !== "number" || isNaN(state.xp)) state.xp = 0;
    if (typeof state.score !== "number" || isNaN(state.score)) state.score = 0;
    if (typeof state.currentLevelIndex !== "number" || isNaN(state.currentLevelIndex)) state.currentLevelIndex = 0;
    if (typeof state.currentStageIndex !== "number" || isNaN(state.currentStageIndex)) state.currentStageIndex = 0;
    if (typeof state.currentQuestionIndex !== "number" || isNaN(state.currentQuestionIndex)) state.currentQuestionIndex = 0;
    if (!state.playerName) state.playerName = "Custodian";
  }

  return {
    loadProgress: function() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === "object") {
            state = Object.assign({}, defaultState, parsed);
          }
        }
      } catch (e) {
        console.error("Could not load ASTHITVA save data, restoring default state:", e);
        state = JSON.parse(JSON.stringify(defaultState));
      }
      sanitizeState();
      return state;
    },

    saveProgress: function() {
      try {
        sanitizeState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {
        console.error("Could not save ASTHITVA progress:", e);
      }
    },

    resetProgress: function() {
      const currentLang = (state && state.selectedLanguage) || "en";
      state = JSON.parse(JSON.stringify(defaultState));
      state.selectedLanguage = ["en", "hi", "te"].includes(currentLang) ? currentLang : "en";
      this.saveProgress();
      return state;
    },

    getState: function() {
      sanitizeState();
      return state;
    },

    getLanguage: function() {
      return (state && state.selectedLanguage && ["en", "hi", "te"].includes(state.selectedLanguage)) ? state.selectedLanguage : "en";
    },

    setLanguage: function(lang) {
      if (["en", "hi", "te"].includes(lang)) {
        state.selectedLanguage = lang;
        this.saveProgress();
      }
      return state.selectedLanguage;
    },

    setPlayerName: function(name) {
      if (name && name.trim()) {
        state.playerName = name.trim();
        this.saveProgress();
      }
    },

    addXP: function(amount) {
      if (typeof amount !== "number" || isNaN(amount)) amount = 100;
      state.xp += amount;
      state.score += amount;
      this.saveProgress();
      this.evaluateAchievements();
      return state.xp;
    },

    unlockLocation: function(locId) {
      sanitizeState();
      if (!state.unlockedLocations.includes(locId)) {
        state.unlockedLocations.push(locId);
        this.saveProgress();
        this.evaluateAchievements();
      }
    },

    completeLocation: function(locId) {
      sanitizeState();
      if (!state.completedLocations.includes(locId)) {
        state.completedLocations.push(locId);
        this.saveProgress();
        this.evaluateAchievements();
      }
    },

    completeQuestion: function(qId) {
      sanitizeState();
      if (!state.completedQuestions.includes(qId)) {
        state.completedQuestions.push(qId);
        this.saveProgress();
        this.evaluateAchievements();
      }
    },

    recordChallengeCompletion: function(type, challengeId, codexReward) {
      sanitizeState();
      if (type && !state.completedChallengeTypes.includes(type)) {
        state.completedChallengeTypes.push(type);
      }
      if (challengeId && !state.completedChallengeIds.includes(challengeId)) {
        state.completedChallengeIds.push(challengeId);
      }
      if (codexReward && !state.codexEntries.includes(codexReward)) {
        state.codexEntries.push(codexReward);
      }
      this.saveProgress();
      this.evaluateAchievements();
    },

    discoverArtifact: function(clueId, codexId) {
      sanitizeState();
      if (clueId && !state.discoveredArtifacts.includes(clueId)) {
        state.discoveredArtifacts.push(clueId);
      }
      if (codexId && !state.codexEntries.includes(codexId)) {
        state.codexEntries.push(codexId);
      }
      this.saveProgress();
      this.evaluateAchievements();
    },

    unlockCodex: function(codexId) {
      sanitizeState();
      if (codexId && !state.codexEntries.includes(codexId)) {
        state.codexEntries.push(codexId);
        this.saveProgress();
        this.evaluateAchievements();
      }
    },

    unlockAchievement: function(achId) {
      sanitizeState();
      if (!state.achievements.includes(achId)) {
        state.achievements.push(achId);
        state.achievementTimestamps[achId] = new Date().toLocaleDateString('en-IN', {
          year: 'numeric', month: 'short', day: 'numeric'
        });
        this.saveProgress();
        return true;
      }
      return false;
    },

    evaluateAchievements: function() {
      sanitizeState();
      const newlyUnlocked = [];

      if ((state.completedQuestions.length >= 1 || state.discoveredArtifacts.length >= 1 || state.completedChallengeIds.length >= 1) && !state.achievements.includes("ach_first_discovery")) {
        if (this.unlockAchievement("ach_first_discovery")) newlyUnlocked.push("First Discovery");
      }

      if (state.unlockedLocations.length >= 3 && !state.achievements.includes("ach_explorer")) {
        if (this.unlockAchievement("ach_explorer")) newlyUnlocked.push("Heritage Explorer");
      }

      if (state.codexEntries.length >= 5 && !state.achievements.includes("ach_history_keeper")) {
        if (this.unlockAchievement("ach_history_keeper")) newlyUnlocked.push("History Keeper");
      }

      if ((state.completedChallengeTypes.length >= 5 || state.completedQuestions.length >= 5) && !state.achievements.includes("ach_puzzle_master")) {
        if (this.unlockAchievement("ach_puzzle_master")) newlyUnlocked.push("Puzzle Master");
      }

      if (state.completedChallengeTypes.includes("chronological") && !state.achievements.includes("ach_time_keeper")) {
        if (this.unlockAchievement("ach_time_keeper")) newlyUnlocked.push("Time Keeper");
      }

      if (state.completedChallengeTypes.includes("matching") && !state.achievements.includes("ach_master_matcher")) {
        if (this.unlockAchievement("ach_master_matcher")) newlyUnlocked.push("Master Matcher");
      }

      if (state.completedChallengeTypes.includes("artifact_id") && !state.achievements.includes("ach_artifact_hunter")) {
        if (this.unlockAchievement("ach_artifact_hunter")) newlyUnlocked.push("Artifact Hunter");
      }

      if (state.completedChallengeTypes.includes("clue_hunt") && !state.achievements.includes("ach_clue_seeker")) {
        if (this.unlockAchievement("ach_clue_seeker")) newlyUnlocked.push("Clue Seeker");
      }

      if (state.completedChallengeTypes.includes("memory") && !state.achievements.includes("ach_memory_keeper")) {
        if (this.unlockAchievement("ach_memory_keeper")) newlyUnlocked.push("Memory Keeper");
      }

      if ((state.completedLocations.includes("loc_hampi") || state.completedChallengeTypes.includes("final_boss")) && !state.achievements.includes("ach_grand_guardian")) {
        if (this.unlockAchievement("ach_grand_guardian")) newlyUnlocked.push("Heritage Guardian");
      }

      return newlyUnlocked;
    }
  };
})();
"""

with open(storage_path, "w", encoding="utf-8") as f:
    f.write(storage_code)

print("Updated js/storage.js with safe state sanitization.")


# 2. Update js/three-scene.js
three_path = r"c:\Users\K P Kumar\OneDrive\Desktop\SIH\js\three-scene.js"

three_code = """/**
 * ASTHITVA: The Lost Heritage - Cultural & Nostalgic 3D Engine
 * 3D Sacred Yantras, Floating Diya Oil Lamps, Sanskrit Relic Coins, and particle dust.
 * Includes graceful 2D fallback if Three.js or WebGL is unsupported.
 */

window.Asthitva3D = (function() {
  let scene, camera, renderer;
  let dustMesh, diyaFlamesGroup;
  let activeArtifactGroup, sacredYantraGroup;
  let mouseX = 0, mouseY = 0;
  let targetRotationX = 0, targetRotationY = 0;
  let clock = null;
  let isInitialized = false;

  function initThree() {
    if (isInitialized) return;

    const canvas = document.getElementById("three-bg-canvas");
    if (!canvas || typeof THREE === "undefined") return;

    try {
      clock = new THREE.Clock();

      // 1. Scene
      scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x0C0A09, 0.012);

      // 2. Camera
      camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
      camera.position.z = 16;

      // 3. Renderer
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

      // 4. Cultural Lighting
      const ambientLight = new THREE.AmbientLight(0xffedd5, 0.85);
      scene.add(ambientLight);

      const sunLight = new THREE.DirectionalLight(0xf59e0b, 1.8);
      sunLight.position.set(12, 25, 15);
      scene.add(sunLight);

      const diyaLight = new THREE.PointLight(0xea580c, 3, 40);
      diyaLight.position.set(0, -6, 5);
      scene.add(diyaLight);

      // 5. Sacred Yantra Group
      sacredYantraGroup = new THREE.Group();
      buildSacredYantra(sacredYantraGroup);
      scene.add(sacredYantraGroup);

      // 6. Floating Diyas Group
      diyaFlamesGroup = new THREE.Group();
      buildFloatingDiyas(diyaFlamesGroup);
      scene.add(diyaFlamesGroup);

      // 7. Dust Wisps
      const dustCount = 600;
      const dustGeo = new THREE.BufferGeometry();
      const dustPos = new Float32Array(dustCount * 3);
      const dustColors = new Float32Array(dustCount * 3);

      const saffron = new THREE.Color(0xea580c);
      const gold = new THREE.Color(0xfbcd34);
      const vermilion = new THREE.Color(0x991b1b);

      for (let i = 0; i < dustCount * 3; i += 3) {
        dustPos[i] = (Math.random() - 0.5) * 70;
        dustPos[i + 1] = (Math.random() - 0.5) * 70;
        dustPos[i + 2] = (Math.random() - 0.5) * 70;

        const c = gold.clone().lerp(Math.random() > 0.5 ? saffron : vermilion, Math.random());
        dustColors[i] = c.r;
        dustColors[i + 1] = c.g;
        dustColors[i + 2] = c.b;
      }

      dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
      dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));

      const dustMat = new THREE.PointsMaterial({
        size: 0.22,
        vertexColors: true,
        transparent: true,
        opacity: 0.75
      });

      dustMesh = new THREE.Points(dustGeo, dustMat);
      scene.add(dustMesh);

      // 8. Active Artifact Group
      activeArtifactGroup = new THREE.Group();
      buildHeritageLotusStupa(activeArtifactGroup);
      scene.add(activeArtifactGroup);

      window.addEventListener("resize", onWindowResize);
      document.addEventListener("mousemove", onMouseMove);

      isInitialized = true;
      animate();
    } catch(err) {
      console.warn("ASTHITVA 3D WebGL Engine initialization fallback:", err);
      if (canvas) canvas.style.display = "none";
    }
  }

  function buildSacredYantra(group) {
    clearGroup(group);
    try {
      const ringGeo1 = new THREE.TorusGeometry(8.5, 0.08, 16, 120);
      const ringMat1 = new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true });
      const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
      group.add(ring1);

      const octaGeo = new THREE.OctahedronGeometry(6.5, 1);
      const octaMat = new THREE.MeshBasicMaterial({ color: 0x991b1b, wireframe: true, transparent: true, opacity: 0.4 });
      const octa = new THREE.Mesh(octaGeo, octaMat);
      group.add(octa);

      const ringGeo2 = new THREE.TorusGeometry(4.8, 0.06, 16, 80);
      const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xfcd34d, wireframe: true });
      const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
      group.add(ring2);

      group.position.z = -12;
    } catch(e) {}
  }

  function buildFloatingDiyas(group) {
    clearGroup(group);
    try {
      const diyaCoords = [
        { x: -12, y: -6, z: 2 },
        { x: 12, y: -5, z: 1 },
        { x: -10, y: 7, z: -3 },
        { x: 11, y: 6, z: -2 }
      ];

      diyaCoords.forEach(pos => {
        const diyaGroup = new THREE.Group();

        const bowlGeo = new THREE.CylinderGeometry(0.9, 0.4, 0.5, 16);
        const bowlMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.9, roughness: 0.2 });
        const bowl = new THREE.Mesh(bowlGeo, bowlMat);
        diyaGroup.add(bowl);

        const flameGeo = new THREE.ConeGeometry(0.3, 0.9, 12);
        const flameMat = new THREE.MeshBasicMaterial({ color: 0xff5722 });
        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.y = 0.6;
        diyaGroup.add(flame);

        diyaGroup.position.set(pos.x, pos.y, pos.z);
        group.add(diyaGroup);
      });
    } catch(e) {}
  }

  function buildHeritageLotusStupa(group) {
    clearGroup(group);
    try {
      const baseGeo = new THREE.CylinderGeometry(3.5, 4.2, 0.8, 8);
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x78350f, metalness: 0.7, roughness: 0.3 });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = -2;
      group.add(baseMesh);

      const domeGeo = new THREE.SphereGeometry(2.5, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.65);
      const domeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 });
      const domeMesh = new THREE.Mesh(domeGeo, domeMat);
      domeMesh.position.y = -1.6;
      group.add(domeMesh);

      const spireGeo = new THREE.ConeGeometry(0.8, 2.5, 8);
      const spireMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d, metalness: 0.9, roughness: 0.1 });
      const spireMesh = new THREE.Mesh(spireGeo, spireMat);
      spireMesh.position.y = 1.8;
      group.add(spireMesh);

      const ringGeo = new THREE.TorusGeometry(4.8, 0.12, 16, 100);
      const ringMat = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.8 });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = -1.2;
      group.add(ringMesh);
    } catch(e) {}
  }

  function build3DModelForLocation(locId) {
    if (!activeArtifactGroup) return;
    clearGroup(activeArtifactGroup);

    try {
      if (locId === "loc_harappa") {
        const cubeGeo = new THREE.BoxGeometry(2.4, 2.4, 2.4);
        const cubeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.3 });
        const cube = new THREE.Mesh(cubeGeo, cubeMat);
        activeArtifactGroup.add(cube);

        const wireGeo = new THREE.BoxGeometry(3.5, 3.5, 3.5);
        const wireMat = new THREE.MeshBasicMaterial({ color: 0xfcd34d, wireframe: true });
        const wire = new THREE.Mesh(wireGeo, wireMat);
        activeArtifactGroup.add(wire);

      } else if (locId === "loc_nalanda") {
        buildHeritageLotusStupa(activeArtifactGroup);

      } else if (locId === "loc_konark") {
        const torusGeo = new THREE.TorusGeometry(3.2, 0.5, 16, 32);
        const torusMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.8, roughness: 0.2 });
        const sunWheel = new THREE.Mesh(torusGeo, torusMat);
        activeArtifactGroup.add(sunWheel);

        for (let i = 0; i < 8; i++) {
          const spokeGeo = new THREE.CylinderGeometry(0.12, 0.12, 6.4, 8);
          const spokeMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d });
          const spoke = new THREE.Mesh(spokeGeo, spokeMat);
          spoke.rotation.z = (Math.PI / 4) * i;
          activeArtifactGroup.add(spoke);
        }

      } else if (locId === "loc_hampi") {
        const torusGeo = new THREE.TorusGeometry(3, 0.65, 16, 32);
        const torusMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.7, roughness: 0.3 });
        const wheel = new THREE.Mesh(torusGeo, torusMat);
        activeArtifactGroup.add(wheel);

        for (let i = 0; i < 8; i++) {
          const spokeGeo = new THREE.CylinderGeometry(0.12, 0.12, 6, 8);
          const spokeMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d });
          const spoke = new THREE.Mesh(spokeGeo, spokeMat);
          spoke.rotation.z = (Math.PI / 4) * i;
          activeArtifactGroup.add(spoke);
        }
      }
    } catch(e) {}
  }

  function clearGroup(group) {
    if (!group) return;
    while (group.children && group.children.length > 0) {
      const obj = group.children[0];
      if (obj.geometry) obj.geometry.dispose();
      group.remove(obj);
    }
  }

  function onMouseMove(event) {
    mouseX = (event.clientX - window.innerWidth / 2) * 0.0008;
    mouseY = (event.clientY - window.innerHeight / 2) * 0.0008;
  }

  function onWindowResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function animate() {
    if (!isInitialized) return;
    requestAnimationFrame(animate);
    const elapsedTime = clock ? clock.getElapsedTime() : 0;

    if (sacredYantraGroup) {
      sacredYantraGroup.rotation.z = elapsedTime * 0.05;
      sacredYantraGroup.rotation.y = Math.sin(elapsedTime * 0.2) * 0.1;
    }

    if (diyaFlamesGroup) {
      diyaFlamesGroup.children.forEach((diya, idx) => {
        const flame = diya.children[1];
        if (flame) {
          flame.scale.y = 1 + Math.sin(elapsedTime * 10 + idx) * 0.15;
          flame.rotation.z = Math.sin(elapsedTime * 8 + idx) * 0.05;
        }
      });
    }

    if (dustMesh) {
      dustMesh.rotation.y = elapsedTime * 0.02;
      dustMesh.rotation.x = Math.sin(elapsedTime * 0.01) * 0.05;
    }

    if (activeArtifactGroup) {
      activeArtifactGroup.rotation.y = elapsedTime * 0.35;
      activeArtifactGroup.rotation.x = Math.sin(elapsedTime * 0.2) * 0.15;

      targetRotationY += (mouseX - targetRotationY) * 0.05;
      targetRotationX += (mouseY - targetRotationX) * 0.05;

      camera.position.x = targetRotationY * 10;
      camera.position.y = -targetRotationX * 10;
      camera.lookAt(scene.position);
    }

    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  }

  return {
    init: function() {
      try {
        initThree();
      } catch(e) {
        console.warn("ASTHITVA 3D init exception:", e);
      }
    },
    loadModelForLocation: function(locId) {
      try {
        initThree();
        build3DModelForLocation(locId);
      } catch(e) {
        console.warn("ASTHITVA 3D loadModel exception:", e);
      }
    }
  };
})();
"""

with open(three_path, "w", encoding="utf-8") as f:
    f.write(three_code)

print("Updated js/three-scene.js with safe WebGL fallback.")


# 3. Update index.html
html_path = r"c:\Users\K P Kumar\OneDrive\Desktop\SIH\index.html"

with open(html_path, "r", encoding="utf-8") as f:
    html_content = f.read()

# Replace initialization script block in index.html
old_init_script = """  <!-- App Initialization -->
  <script>
    document.addEventListener("DOMContentLoaded", function() {
      AsthitvaAudio.init();
      AsthitvaStorage.loadProgress();
      AsthitvaGame.init();
      Asthitva3D.init();
      AsthitvaUI.init();
    });
  </script>"""

new_init_script = """  <!-- App Initialization & Global Error Recovery System -->
  <script>
    window.onerror = function(msg, url, lineNo, columnNo, error) {
      console.error("ASTHITVA Global Error:", msg, "at", url, lineNo, error);
      showEmergencyRecovery(msg);
      return false;
    };

    window.addEventListener("unhandledrejection", function(event) {
      console.error("ASTHITVA Unhandled Rejection:", event.reason);
      showEmergencyRecovery(event.reason);
    });

    function showEmergencyRecovery(errDetail) {
      const homeScreen = document.getElementById("screen-home");
      if (homeScreen) {
        document.querySelectorAll(".game-screen").forEach(s => s.classList.remove("active"));
        homeScreen.classList.add("active");
      }

      const toastContainer = document.getElementById("toast-container");
      if (toastContainer && !document.getElementById("asthitva-error-banner")) {
        const banner = document.createElement("div");
        banner.id = "asthitva-error-banner";
        banner.style.cssText = "position: fixed; top: 15px; left: 50%; transform: translateX(-50%); background: #991B1B; color: #FFF; padding: 0.8rem 1.5rem; border-radius: 8px; z-index: 10000; box-shadow: 0 4px 20px rgba(0,0,0,0.8); font-family: sans-serif; display: flex; gap: 1rem; align-items: center;";
        banner.innerHTML = `
          <span>⚠️ <strong>ASTHITVA Recovery System:</strong> Section encountered a recoverable issue.</span>
          <button onclick="if (window.AsthitvaUI) AsthitvaUI.showScreen('home'); this.parentElement.remove();" style="background: #F59E0B; color: #000; border: none; padding: 0.4rem 0.8rem; border-radius: 4px; font-weight: bold; cursor: pointer;">🏠 Return to Home</button>
          <button onclick="if (window.AsthitvaStorage) AsthitvaStorage.resetProgress(); location.reload();" style="background: #FFF; color: #991B1B; border: none; padding: 0.4rem 0.8rem; border-radius: 4px; font-weight: bold; cursor: pointer;">🔄 Reset Progress</button>
        `;
        document.body.appendChild(banner);
      }
    }

    document.addEventListener("DOMContentLoaded", function() {
      try { if (window.AsthitvaAudio) AsthitvaAudio.init(); } catch(e) { console.warn("Audio init warning:", e); }
      try { if (window.AsthitvaStorage) AsthitvaStorage.loadProgress(); } catch(e) { console.warn("Storage load warning:", e); }
      try { if (window.AsthitvaGame) AsthitvaGame.init(); } catch(e) { console.warn("Game init warning:", e); }
      try { if (window.Asthitva3D) Asthitva3D.init(); } catch(e) { console.warn("3D init warning:", e); }
      try { if (window.AsthitvaUI) AsthitvaUI.init(); } catch(e) { console.error("UI init error:", e); showEmergencyRecovery(e); }
    });
  </script>"""

if old_init_script in html_content:
    html_content = html_content.replace(old_init_script, new_init_script)
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(html_content)
    print("Updated index.html with global error recovery system.")
else:
    print("Could not find exact old script in index.html, performing regex replacement...")
    html_content = re.sub(r'<!-- App Initialization -->[\s\S]*?</script>', new_init_script, html_content)
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(html_content)
    print("Regex updated index.html with global error recovery system.")
