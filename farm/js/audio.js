/* ============================================================================
 * EduHub LMS — Nông trại Từ vựng (Avatar-style)
 * Module: audio.js — Web Audio API SFX, Web Speech TTS & SpeechRecognition + Fallback
 * ============================================================================ */
(function (global) {
  'use strict';

  let audioCtx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    try {
      if (!audioCtx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function playTone(freq, endFreq, duration, type, gainVal, delay = 0) {
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainVal || 0.12, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch (_) {}
  }

  const SFX = {
    pop() {
      playTone(420, 760, 0.09, 'sine', 0.14);
    },
    splash() {
      playTone(320, 560, 0.09, 'triangle', 0.12, 0);
      playTone(540, 260, 0.14, 'sine', 0.10, 0.06);
    },
    ding() {
      playTone(660, 660, 0.12, 'sine', 0.14, 0);
      playTone(880, 990, 0.22, 'triangle', 0.15, 0.09);
    },
    footstep() {
      playTone(150, 90, 0.045, 'triangle', 0.045);
    },
    error() {
      playTone(250, 180, 0.16, 'sawtooth', 0.08, 0);
      playTone(190, 140, 0.18, 'sawtooth', 0.07, 0.11);
    },
    fanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => playTone(n, n, 0.18, 'triangle', 0.14, i * 0.09));
    }
  };

  function speak(text, rate = 0.92) {
    if (!text) return false;
    try {
      if (!('speechSynthesis' in global)) return false;
      global.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'en-US';
      u.rate = rate;
      u.pitch = 1.02;
      const voices = global.speechSynthesis.getVoices ? global.speechSynthesis.getVoices() : [];
      const enVoice = voices.find(v => /en[-_]US/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang));
      if (enVoice) u.voice = enVoice;
      global.speechSynthesis.speak(u);
      return true;
    } catch (_) {
      return false;
    }
  }

  function hasSpeechRecognition() {
    return Boolean(global.SpeechRecognition || global.webkitSpeechRecognition);
  }

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s']/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function scoreTranscript(spoken, target) {
    const sTokens = normalizeText(spoken).split(' ').filter(Boolean);
    const tTokens = normalizeText(target).split(' ').filter(Boolean);
    if (!tTokens.length || !sTokens.length) return 0;
    let hits = 0;
    tTokens.forEach(tok => {
      if (sTokens.includes(tok)) hits++;
    });
    return hits / tTokens.length;
  }

  /**
   * Starts speech recognition with graceful fallback signaling when mic is denied or unsupported.
   */
  function listenOnce({ targetText, onStart, onResult, onFallbackNeeded }) {
    const SR = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!SR) {
      if (onFallbackNeeded) onFallbackNeeded('Trình duyệt không hỗ trợ nhận diện giọng nói. Đã chuyển sang chế độ ghép thẻ dự phòng!');
      return null;
    }

    try {
      const rec = new SR();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      let settled = false;

      rec.onstart = () => {
        if (onStart) onStart();
      };

      rec.onresult = (evt) => {
        if (settled) return;
        settled = true;
        let bestText = '';
        let bestScore = -1;
        for (let i = 0; i < evt.results[0].length; i++) {
          const cand = evt.results[0][i].transcript || '';
          const sc = scoreTranscript(cand, targetText);
          if (sc > bestScore) {
            bestScore = sc;
            bestText = cand;
          }
        }
        if (onResult) onResult({ transcript: bestText, score: bestScore, passed: bestScore >= 0.6 });
      };

      rec.onerror = (evt) => {
        if (settled) return;
        settled = true;
        const code = evt && evt.error ? evt.error : 'unknown';
        let msg = 'Không thu được giọng nói. Bạn có thể chuyển ngay sang chế độ ghép thẻ dự phòng!';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          msg = 'Quyền micro đang bị tắt. Đã mở chế độ ghép thẻ dự phòng để bạn tiếp tục mượt mà!';
        } else if (code === 'no-speech') {
          msg = 'Chưa nghe thấy tiếng. Thử nói lại gần micro hơn hoặc dùng chế độ ghép thẻ nhé!';
        }
        if (onFallbackNeeded) onFallbackNeeded(msg, code);
      };

      rec.onend = () => {
        if (!settled) {
          settled = true;
          if (onFallbackNeeded) onFallbackNeeded('Hết lượt nghe micro. Bạn có thể thử lại hoặc bấm ghép thẻ dự phòng!', 'ended');
        }
      };

      rec.start();
      return rec;
    } catch (e) {
      if (onFallbackNeeded) onFallbackNeeded('Không thể khởi động micro trên thiết bị này. Đã chuyển sang chế độ ghép thẻ dự phòng!');
      return null;
    }
  }

  function setMuted(val) {
    muted = Boolean(val);
  }

  function isMuted() {
    return muted;
  }

  global.EduHubFarmAudio = {
    SFX,
    speak,
    hasSpeechRecognition,
    listenOnce,
    scoreTranscript,
    setMuted,
    isMuted
  };
})(window);
