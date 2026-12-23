/**
 * ASTITVA: The Lost Heritage - Multi-Game Challenge Engine
 * Handles 10 Playable Challenge Types:
 * 1. Knowledge Quiz (10-Question Session)
 * 2. Chronological Order
 * 3. Match the Following
 * 4. Artifact Identification
 * 5. Clue Hunt
 * 6. Heritage Memory Challenge
 * 7. Location Challenge ("Where in India?")
 * 8. True or False Challenge
 * 9. Missing Piece Challenge ("Restore Timeline")
 * 10. Final Heritage Guardian Challenge (5-Stage Boss Challenge)
 */

window.AstitvaGame = (function() {
  let memoryState = {
    cards: [],
    flipped: [],
    matched: [],
    isBusy: false
  };

  let activeStandaloneChallenge = null;

  return {
    init: function() {
      AstitvaStorage.loadProgress();
    },

    getCurrentLocation: function() {
      const state = AstitvaStorage.getState();
      const locs = AstitvaData.locations;
      const idx = Math.min(state.currentLevelIndex, locs.length - 1);
      return locs[idx] || locs[0];
    },

    // Main Location Quest Controller
    startExplorationQuest: function() {
      const state = AstitvaStorage.getState();
      const loc = this.getCurrentLocation();
      activeStandaloneChallenge = null;

      const locChallenges = AstitvaData.locationChallenges[loc.id] || [];
      
      // If current stage exceeds available mini-game challenges, play 10-Question Quiz
      if (state.currentStageIndex >= locChallenges.length) {
        if (!state.currentQuizQuestions || state.currentQuizQuestions.length === 0 || state.currentQuestionIndex >= 10) {
          this.initQuizSession(loc.id);
        }
      }

      AstitvaStorage.saveProgress();
      return {
        location: loc,
        levelNum: loc.levelNum
      };
    },

    getCurrentStageInfo: function() {
      if (activeStandaloneChallenge) {
        return {
          isStandalone: true,
          isQuiz: activeStandaloneChallenge.type === "quiz",
          challenge: activeStandaloneChallenge,
          stageNum: 1,
          totalStages: 1
        };
      }

      const state = AstitvaStorage.getState();
      const loc = this.getCurrentLocation();
      const locChallenges = AstitvaData.locationChallenges[loc.id] || [];

      // Check if Hampi and all main challenges done -> Final Boss Challenge
      if (loc.id === "loc_hampi" && state.currentStageIndex > locChallenges.length) {
        return {
          isQuiz: false,
          isFinalBoss: true,
          challenge: AstitvaData.finalChallenge,
          stageNum: state.currentStageIndex - locChallenges.length,
          totalStages: locChallenges.length + 1
        };
      }

      if (state.currentStageIndex < locChallenges.length) {
        const challenge = locChallenges[state.currentStageIndex];
        return {
          isQuiz: false,
          challenge: challenge,
          stageNum: state.currentStageIndex + 1,
          totalStages: locChallenges.length + 1
        };
      } else {
        return {
          isQuiz: true,
          stageNum: locChallenges.length + 1,
          totalStages: locChallenges.length + 1
        };
      }
    },

    startStandaloneChallenge: function(challengeId) {
      let found = null;
      Object.keys(AstitvaData.locationChallenges).forEach(locKey => {
        const list = AstitvaData.locationChallenges[locKey];
        const match = list.find(c => c.id === challengeId);
        if (match) found = match;
      });

      if (!found && AstitvaData.finalChallenge.id === challengeId) {
        found = AstitvaData.finalChallenge;
      }

      if (found) {
        activeStandaloneChallenge = found;
        if (found.type === "memory") this.initMemoryGame(found);
      }
      return found;
    },

    clearStandaloneChallenge: function() {
      activeStandaloneChallenge = null;
    },

    // 1. Knowledge Quiz Engine
    initQuizSession: function(locId) {
      const state = AstitvaStorage.getState();
      const bank = AstitvaData.questionsBank;

      let locPool = bank.filter(q => q.location === locId);
      if (locPool.length < 10) {
        const remaining = bank.filter(q => q.location !== locId);
        locPool = locPool.concat(remaining);
      }

      const shuffled = [...locPool].sort(() => Math.random() - 0.5);
      const sampled10 = shuffled.slice(0, 10);

      state.currentQuizQuestions = sampled10;
      state.currentQuestionIndex = 0;
      state.userAnswers = [];
      AstitvaStorage.saveProgress();
      return sampled10;
    },

    getCurrentQuestion: function() {
      const state = AstitvaStorage.getState();
      if (!state.currentQuizQuestions || state.currentQuizQuestions.length === 0) {
        this.initQuizSession(this.getCurrentLocation().id);
      }
      const idx = Math.min(state.currentQuestionIndex, state.currentQuizQuestions.length - 1);
      return state.currentQuizQuestions[idx];
    },

    submitQuestionAnswer: function(selectedOptionIndex) {
      const state = AstitvaStorage.getState();
      const q = this.getCurrentQuestion();
      if (!q) return { isCorrect: false };

      const isCorrect = q.answer === selectedOptionIndex;

      state.userAnswers[state.currentQuestionIndex] = {
        questionId: q.id,
        selectedIndex: selectedOptionIndex,
        correctIndex: q.answer,
        isCorrect: isCorrect
      };

      if (isCorrect) {
        AstitvaStorage.completeQuestion(q.id);
        AstitvaStorage.addXP(100);
        AstitvaAudio.playCorrect();
      } else {
        AstitvaAudio.playWrong();
      }

      AstitvaStorage.saveProgress();
      return {
        isCorrect: isCorrect,
        correctIndex: q.answer,
        explanation: q.explanation,
        questionNum: state.currentQuestionIndex + 1,
        totalQuestions: 10
      };
    },

    nextQuestionStep: function() {
      const state = AstitvaStorage.getState();
      if (state.currentQuestionIndex < 9) {
        state.currentQuestionIndex++;
        AstitvaStorage.saveProgress();
        return { isQuizFinished: false, nextQuestion: this.getCurrentQuestion() };
      } else {
        const loc = this.getCurrentLocation();
        AstitvaStorage.completeLocation(loc.id);
        AstitvaStorage.addXP(500);
        AstitvaAudio.playVictory();

        return { isQuizFinished: true, summary: this.getQuizSummary() };
      }
    },

    previousQuestionStep: function() {
      const state = AstitvaStorage.getState();
      if (state.currentQuestionIndex > 0) {
        state.currentQuestionIndex--;
        AstitvaStorage.saveProgress();
      }
      return this.getCurrentQuestion();
    },

    // 2. Chronological Order Engine
    validateChronologicalOrder: function(challenge, currentItemIds) {
      const items = challenge.items;
      let isCorrect = true;

      for (let i = 0; i < currentItemIds.length; i++) {
        const itemObj = items.find(it => it.id === currentItemIds[i]);
        if (!itemObj || itemObj.correctOrder !== i) {
          isCorrect = false;
          break;
        }
      }

      if (isCorrect) {
        AstitvaStorage.addXP(challenge.xp || 150);
        AstitvaStorage.recordChallengeCompletion("chronological", challenge.id, challenge.codexReward);
        AstitvaAudio.playVictory();
      } else {
        AstitvaAudio.playWrong();
      }

      return {
        isCorrect,
        explanation: challenge.explanation,
        correctOrderItems: [...items].sort((a, b) => a.correctOrder - b.correctOrder)
      };
    },

    // 3. Match the Following Engine
    validateMatchingPair: function(challenge, leftId, rightId) {
      const pairs = challenge.pairs;
      const match = pairs.find(p => p.left.id === leftId && p.right.id === rightId);
      const isCorrect = !!match;

      if (isCorrect) {
        AstitvaAudio.playCorrect();
      } else {
        AstitvaAudio.playWrong();
      }

      return { isCorrect };
    },

    completeMatchingChallenge: function(challenge) {
      AstitvaStorage.addXP(challenge.xp || 150);
      AstitvaStorage.recordChallengeCompletion("matching", challenge.id, challenge.codexReward);
      AstitvaAudio.playVictory();
    },

    // 4. Artifact Identification Engine
    validateArtifactId: function(challenge, selectedIndex) {
      const isCorrect = challenge.correctIndex === selectedIndex;
      if (isCorrect) {
        AstitvaStorage.addXP(challenge.xp || 100);
        AstitvaStorage.recordChallengeCompletion("artifact_id", challenge.id, challenge.codexReward);
        AstitvaAudio.playVictory();
      } else {
        AstitvaAudio.playWrong();
      }
      return { isCorrect, explanation: challenge.explanation };
    },

    // 5. Clue Hunt Engine
    validateClueSelection: function(challenge, hotspotId) {
      const hotspot = challenge.hotspots.find(h => h.id === hotspotId);
      const isTarget = hotspot ? hotspot.isTarget : false;

      if (isTarget) {
        AstitvaStorage.addXP(challenge.xp || 100);
        AstitvaStorage.discoverArtifact(challenge.id, challenge.codexReward);
        AstitvaStorage.recordChallengeCompletion("clue_hunt", challenge.id, challenge.codexReward);
        AstitvaAudio.playVictory();
      } else {
        AstitvaAudio.playWrong();
      }

      return {
        isTarget,
        hotspot,
        explanation: isTarget ? challenge.instruction : (hotspot ? hotspot.hint : null)
      };
    },

    // 6. Memory Challenge Engine
    initMemoryGame: function(challenge) {
      const rawCards = challenge.cards || [];
      const shuffled = rawCards.map((c, i) => ({
        index: i,
        pairId: c.pairId,
        name: c.name,
        icon: c.icon,
        isFlipped: false,
        isMatched: false
      })).sort(() => Math.random() - 0.5);

      memoryState = {
        cards: shuffled,
        flipped: [],
        matched: [],
        isBusy: false
      };
      return memoryState;
    },

    flipMemoryCard: function(cardIndex, challenge) {
      if (memoryState.isBusy) return { action: "busy" };

      const card = memoryState.cards[cardIndex];
      if (!card || card.isFlipped || card.isMatched) return { action: "ignore" };

      card.isFlipped = true;
      memoryState.flipped.push(card);

      if (memoryState.flipped.length === 2) {
        const [c1, c2] = memoryState.flipped;
        if (c1.pairId === c2.pairId) {
          c1.isMatched = true;
          c2.isMatched = true;
          memoryState.matched.push(c1.pairId);
          memoryState.flipped = [];
          AstitvaAudio.playCorrect();

          // Check win condition
          const totalPairs = (challenge.cards.length) / 2;
          if (memoryState.matched.length >= totalPairs) {
            AstitvaStorage.addXP(challenge.xp || 150);
            AstitvaStorage.recordChallengeCompletion("memory", challenge.id, challenge.codexReward);
            AstitvaAudio.playVictory();
            return { action: "win", cards: memoryState.cards };
          }
          return { action: "match", cards: memoryState.cards };
        } else {
          memoryState.isBusy = true;
          AstitvaAudio.playWrong();
          return { action: "mismatch", card1: c1, card2: c2, cards: memoryState.cards };
        }
      }
      return { action: "flip", cards: memoryState.cards };
    },

    resetMemoryMismatch: function() {
      if (memoryState.flipped.length === 2) {
        memoryState.flipped.forEach(c => c.isFlipped = false);
        memoryState.flipped = [];
      }
      memoryState.isBusy = false;
    },

    // 7. Location Challenge Engine
    validateLocationChallenge: function(challenge, selectedIndex) {
      const isCorrect = challenge.correctIndex === selectedIndex;
      if (isCorrect) {
        AstitvaStorage.addXP(challenge.xp || 100);
        AstitvaStorage.recordChallengeCompletion("location_challenge", challenge.id, challenge.codexReward);
        AstitvaAudio.playVictory();
      } else {
        AstitvaAudio.playWrong();
      }
      return { isCorrect, explanation: challenge.explanation };
    },

    // 8. True/False Challenge Engine
    validateTrueFalse: function(challenge, userChoice) {
      const isCorrect = challenge.isTrue === userChoice;
      if (isCorrect) {
        AstitvaStorage.addXP(challenge.xp || 100);
        AstitvaStorage.recordChallengeCompletion("true_false", challenge.id, challenge.codexReward);
        AstitvaAudio.playVictory();
      } else {
        AstitvaAudio.playWrong();
      }
      return { isCorrect, explanation: challenge.explanation };
    },

    // 9. Missing Piece Challenge Engine
    validateMissingPiece: function(challenge, selectedIndex) {
      const isCorrect = challenge.correctIndex === selectedIndex;
      if (isCorrect) {
        AstitvaStorage.addXP(challenge.xp || 150);
        AstitvaStorage.recordChallengeCompletion("missing_piece", challenge.id, challenge.codexReward);
        AstitvaAudio.playVictory();
      } else {
        AstitvaAudio.playWrong();
      }
      return { isCorrect, explanation: challenge.explanation };
    },

    // Advance Challenge Stage in Quest Flow
    advanceChallengeStage: function() {
      if (activeStandaloneChallenge) {
        activeStandaloneChallenge = null;
        return { isStandaloneComplete: true };
      }
      const state = AstitvaStorage.getState();
      const loc = this.getCurrentLocation();
      const locChallenges = AstitvaData.locationChallenges[loc.id] || [];

      state.currentStageIndex++;
      AstitvaStorage.saveProgress();

      if (state.currentStageIndex < locChallenges.length) {
        const nextC = locChallenges[state.currentStageIndex];
        if (nextC.type === "memory") this.initMemoryGame(nextC);
        return { isLocationComplete: false, isQuiz: false, challenge: nextC };
      } else if (state.currentStageIndex === locChallenges.length) {
        this.initQuizSession(loc.id);
        return { isLocationComplete: false, isQuiz: true };
      } else {
        // Location Mastered!
        AstitvaStorage.completeLocation(loc.id);
        return this.advanceToNextLevel();
      }
    },

    previousChallengeStage: function() {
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
    },

    getQuizSummary: function() {
      const state = AstitvaStorage.getState();
      const answers = state.userAnswers || [];
      const correctCount = answers.filter(a => a && a.isCorrect).length;
      const totalCount = 10;
      const accuracyPct = Math.round((correctCount / totalCount) * 100);
      const xpEarned = correctCount * 100 + 500;

      let title = "Heritage Scholar";
      if (accuracyPct >= 90) title = "Grand Custodian of Bharat";
      else if (accuracyPct >= 70) title = "Heritage Explorer";
      else if (accuracyPct >= 50) title = "History Apprentice";

      return {
        correctCount,
        totalCount,
        accuracyPct,
        xpEarned,
        title
      };
    },

    getAnswersReviewList: function() {
      const state = AstitvaStorage.getState();
      const questions = state.currentQuizQuestions || [];
      const userAnswers = state.userAnswers || [];

      return questions.map((q, idx) => {
        const uAns = userAnswers[idx] || { selectedIndex: -1, isCorrect: false };
        return {
          questionNum: idx + 1,
          questionObj: q,
          selectedIndex: uAns.selectedIndex,
          correctIndex: q.answer,
          isCorrect: uAns.isCorrect
        };
      });
    },

    replayCurrentQuiz: function() {
      const loc = this.getCurrentLocation();
      this.initQuizSession(loc.id);
    },

    advanceToNextLevel: function() {
      const state = AstitvaStorage.getState();
      if (state.currentLevelIndex < AstitvaData.locations.length - 1) {
        state.currentLevelIndex++;
        state.currentStageIndex = 0;
        const nextLoc = AstitvaData.locations[state.currentLevelIndex];
        AstitvaStorage.unlockLocation(nextLoc.id);
        
        const locCs = AstitvaData.locationChallenges[nextLoc.id] || [];
        if (locCs.length > 0 && locCs[0].type === "memory") {
          this.initMemoryGame(locCs[0]);
        }
        AstitvaStorage.saveProgress();
        return { isGameFinished: false, nextLocation: nextLoc };
      } else {
        return { isGameFinished: true };
      }
    },

    getGameStats: function() {
      const state = AstitvaStorage.getState();
      const totalLocations = AstitvaData.locations.length;
      const completedCount = state.completedLocations.length;
      const totalCodex = Object.keys(AstitvaData.codex).length;
      const unlockedCodex = state.codexEntries.length;
      const totalAchievements = AstitvaData.achievements.length;
      const unlockedAchievements = state.achievements.length;

      return {
        playerName: state.playerName,
        xp: state.xp,
        score: state.score,
        currentLevelNum: Math.min(state.currentLevelIndex + 1, totalLocations),
        completedCount,
        totalLocations,
        unlockedCodex,
        totalCodex,
        unlockedAchievements,
        totalAchievements
      };
    }
  };
})();

window.AsthitvaGame = window.AstitvaGame;
