/**
 * ASTITVA: The Lost Heritage - Web Audio Synthesizer
 * Pure Web Audio API synthesized sound effects and Indian classical ambient drone.
 */

window.AstitvaAudio = (function() {
  let audioCtx = null;
  let isMuted = false;
  let isDronePlaying = false;
  let droneOscillators = [];
  let droneGain = null;

  function initCtx() {
    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          audioCtx = new AudioContext();
        }
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(e => console.warn("AudioContext resume deferred until user interaction."));
      }
    } catch(e) {
      console.warn("AudioContext init warning:", e);
    }
  }

  return {
    init: function() {
      initCtx();
    },

    toggleMute: function() {
      isMuted = !isMuted;
      if (isMuted && isDronePlaying) {
        this.stopDrone();
        isDronePlaying = true;
      } else if (!isMuted && isDronePlaying) {
        isDronePlaying = false;
        this.startDrone();
      }
      return isMuted;
    },

    isMuted: function() {
      return isMuted;
    },

    playClick: function() {
      if (isMuted) return;
      initCtx();
      if (!audioCtx) return;

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.05);

      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + 0.05);
    },

    playClueFound: function() {
      if (isMuted) return;
      initCtx();
      if (!audioCtx) return;

      const notes = [523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime + idx * 0.06);

        gain.gain.setValueAtTime(0.2, audioCtx.currentTime + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + idx * 0.06 + 0.3);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(audioCtx.currentTime + idx * 0.06);
        osc.stop(audioCtx.currentTime + idx * 0.06 + 0.3);
      });
    },

    playCorrect: function() {
      if (isMuted) return;
      initCtx();
      if (!audioCtx) return;

      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime + idx * 0.08);

        gain.gain.setValueAtTime(0.25, audioCtx.currentTime + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + idx * 0.08 + 0.4);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(audioCtx.currentTime + idx * 0.08);
        osc.stop(audioCtx.currentTime + idx * 0.08 + 0.4);
      });
    },

    playWrong: function() {
      if (isMuted) return;
      initCtx();
      if (!audioCtx) return;

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, audioCtx.currentTime);
      osc.frequency.linearRampToValueAtTime(110, audioCtx.currentTime + 0.2);

      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + 0.2);
    },

    playVictory: function() {
      if (isMuted) return;
      initCtx();
      if (!audioCtx) return;

      const notes = [293.66, 369.99, 440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime + idx * 0.07);

        gain.gain.setValueAtTime(0.3, audioCtx.currentTime + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + idx * 0.07 + 0.6);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(audioCtx.currentTime + idx * 0.07);
        osc.stop(audioCtx.currentTime + idx * 0.07 + 0.6);
      });
    },

    startDrone: function() {
      if (isDronePlaying || isMuted) return;
      initCtx();
      if (!audioCtx) return;

      droneOscillators = [];
      droneGain = audioCtx.createGain();
      droneGain.gain.setValueAtTime(0.04, audioCtx.currentTime);

      const droneFreqs = [73.42, 146.83, 220.00, 293.66];
      droneFreqs.forEach((freq) => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

        const lfo = audioCtx.createOscillator();
        const lfoGain = audioCtx.createGain();
        lfo.frequency.value = 0.2 + Math.random() * 0.2;
        lfoGain.gain.value = 3;
        lfo.connect(osc.frequency);
        lfo.start();

        osc.connect(droneGain);
        osc.start();
        droneOscillators.push(osc);
        droneOscillators.push(lfo);
      });

      droneGain.connect(audioCtx.destination);
      isDronePlaying = true;
    },

    stopDrone: function() {
      if (!isDronePlaying) return;
      droneOscillators.forEach(osc => {
        try { osc.stop(); } catch(e){}
      });
      droneOscillators = [];
      isDronePlaying = false;
    }
  };
})();

window.AsthitvaAudio = window.AstitvaAudio;
