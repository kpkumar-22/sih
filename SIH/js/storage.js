/**
 * ASTITVA: The Lost Heritage - State & Storage Manager (Multi-Game Challenge Engine)
 * Persistent state tracking for level progression, selected language, XP, achievements, codex, and mini-game challenges.
 */

window.AstitvaStorage = (function() {
  const STORAGE_KEY = "astitva_heritage_progress_v3";
  const USERS_KEY = "astitva_users_db_v1";
  const SESSION_KEY = "astitva_current_session_v1";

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
        console.error("Could not load ASTITVA save data, restoring default state:", e);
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
        console.error("Could not save ASTITVA progress:", e);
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
    },

    // Prototype Authentication System
    getUsers: function() {
      try {
        const stored = localStorage.getItem(USERS_KEY);
        return stored ? JSON.parse(stored) : [];
      } catch(e) {
        console.error("Error reading users db:", e);
        return [];
      }
    },

    getCurrentUser: function() {
      try {
        const session = localStorage.getItem(SESSION_KEY);
        if (session) {
          const user = JSON.parse(session);
          if (user && user.loggedIn) return user;
        }
      } catch(e) {
        console.error("Error reading user session:", e);
      }
      return null;
    },

    loginGuest: function() {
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

    isLoggedIn: function() {
      return !!this.getCurrentUser();
    },

    registerUser: function(userData) {
      try {
        const name = (userData.name || "").trim();
        const email = (userData.email || "").trim().toLowerCase();
        const username = (userData.username || "").trim();
        const password = userData.password || "";
        const confirmPassword = userData.confirmPassword || "";

        if (!name || !email || !username || !password) {
          return { success: false, error: "Please fill in all required fields." };
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          return { success: false, error: "Please enter a valid email address." };
        }

        if (password !== confirmPassword) {
          return { success: false, error: "Password and Confirm Password do not match." };
        }

        if (password.length < 4) {
          return { success: false, error: "Password must be at least 4 characters long." };
        }

        const users = this.getUsers();
        const existingUser = users.find(u => 
          (u.username && u.username.toLowerCase() === username.toLowerCase()) ||
          (u.email && u.email.toLowerCase() === email)
        );

        if (existingUser) {
          if (existingUser.username && existingUser.username.toLowerCase() === username.toLowerCase()) {
            return { success: false, error: "Username is already taken. Please choose another." };
          }
          return { success: false, error: "An account with this email already exists." };
        }

        const newUser = {
          id: "usr_" + Date.now(),
          name: name,
          email: email,
          username: username,
          password: password,
          createdAt: new Date().toISOString()
        };

        users.push(newUser);
        localStorage.setItem(USERS_KEY, JSON.stringify(users));

        const userSession = {
          id: newUser.id,
          name: newUser.name,
          username: newUser.username,
          email: newUser.email,
          loggedIn: true,
          loggedInAt: new Date().toISOString()
        };
        localStorage.setItem(SESSION_KEY, JSON.stringify(userSession));

        sanitizeState();
        state.playerName = newUser.name || newUser.username;
        this.saveProgress();

        return { success: true, user: userSession };
      } catch(e) {
        console.error("Registration error:", e);
        return { success: false, error: "An error occurred during account creation. Please try again." };
      }
    },

    loginUser: function(identifier, password) {
      try {
        const idClean = (identifier || "").trim().toLowerCase();
        const pwdClean = password || "";

        if (!idClean || !pwdClean) {
          return { success: false, error: "Please enter your username/email and password." };
        }

        const users = this.getUsers();
        const matchedUser = users.find(u => 
          (u.username && u.username.toLowerCase() === idClean) ||
          (u.email && u.email.toLowerCase() === idClean)
        );

        if (!matchedUser || matchedUser.password !== pwdClean) {
          return { success: false, error: "Invalid username/email or password." };
        }

        const userSession = {
          id: matchedUser.id,
          name: matchedUser.name,
          username: matchedUser.username,
          email: matchedUser.email,
          loggedIn: true,
          loggedInAt: new Date().toISOString()
        };

        localStorage.setItem(SESSION_KEY, JSON.stringify(userSession));

        sanitizeState();
        state.playerName = matchedUser.name || matchedUser.username;
        this.saveProgress();

        return { success: true, user: userSession };
      } catch(e) {
        console.error("Login error:", e);
        return { success: false, error: "An error occurred during login. Please try again." };
      }
    },

    logoutUser: function() {
      try {
        localStorage.removeItem(SESSION_KEY);
        sanitizeState();
        state.playerName = "Custodian";
        this.saveProgress();
        return true;
      } catch(e) {
        console.error("Logout error:", e);
        return false;
      }
    }
  };
})();

window.AsthitvaStorage = window.AstitvaStorage;
