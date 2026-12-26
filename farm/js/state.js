/* ============================================================================
 * EduHub LMS — Nông trại Từ vựng (Avatar-style)
 * Module: state.js — Quản lý trạng thái JSON, localStorage & Adapter API EduHub LMS
 * ============================================================================ */
(function (global) {
  'use strict';

  const BASE_STORAGE_KEY = 'eduhub_avatar_farm_v1';
  const WORDS_KEY = 'eduhub_avatar_farm_words_v1';
  const MAX_DAILY_BAIT = 6;

  // Per-student isolation profileId (read from ?profile=... or default)
  let currentProfileId = 'default';
  let initialProfileName = '';
  try {
    const params = new URLSearchParams(global.location.search || '');
    const p = (params.get('profile') || '').trim();
    const n = (params.get('name') || '').trim();
    if (p) currentProfileId = p.replace(/[^a-zA-Z0-9_-]/g, '_');
    if (n) initialProfileName = n.slice(0, 28);
  } catch (_) {}

  function getStorageKey() {
    return currentProfileId === 'default' ? BASE_STORAGE_KEY : `${BASE_STORAGE_KEY}_${currentProfileId}`;
  }

  function getPendingMistakesKey() {
    return `eduhub_farm_pending_mistakes_${currentProfileId}`;
  }

  // SRS wait durations in milliseconds
  const SRS_DELAYS = {
    1: 4 * 3600 * 1000,   // seed -> sprout: 4h
    2: 24 * 3600 * 1000,  // sprout -> growing: 1 day
    3: 72 * 3600 * 1000   // growing -> ready: 3 days
  };

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function safeGetStorage(key) {
    try {
      return global.localStorage ? global.localStorage.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function safeSetStorage(key, val) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }

  function buildDefaultState() {
    const now = Date.now();
    const today = todayStr();

    // 12 plots: 1..10 regular, 11..12 golden review slots
    const plots = [];
    for (let i = 1; i <= 12; i++) {
      plots.push({
        plotId: i,
        isReviewSlot: i >= 11,
        wordId: null,
        lessonId: null,
        crop: null,
        stage: 0,
        status: 'normal', // normal | thirsty | pest | boss
        wrongCount: 0,
        bossWinDays: [],
        nextReviewAt: 0,
        sunUsedStage: 0
      });
    }

    // Pre-seed 5 representative plots so Phase 1 can be experienced immediately
    // Plot 1: Pest (wrongCount = 2 -> 1 more fail triggers Boss Sâu Chúa!)
    plots[0] = {
      plotId: 1, isReviewSlot: false, wordId: 'l2_chunk_01', lessonId: 'lesson_2',
      crop: 'sunflower', stage: 2, status: 'pest', wrongCount: 2, bossWinDays: [],
      nextReviewAt: now - 3600 * 1000
    };
    // Plot 2: Thirsty (ready for Water Cloze mini-game)
    plots[1] = {
      plotId: 2, isReviewSlot: false, wordId: 'l1_chunk_03', lessonId: 'lesson_1',
      crop: 'tomato', stage: 1, status: 'thirsty', wrongCount: 0, bossWinDays: [],
      nextReviewAt: now - 1800 * 1000
    };
    // Plot 3: Ready to Harvest!
    plots[2] = {
      plotId: 3, isReviewSlot: false, wordId: 'l1_chunk_01', lessonId: 'lesson_1',
      crop: 'tomato', stage: 4, status: 'normal', wrongCount: 0, bossWinDays: [],
      nextReviewAt: now - 60000
    };
    // Plot 4: Growing & waiting timer -> ready for Golden Sun (Mic + Fallback)!
    plots[3] = {
      plotId: 4, isReviewSlot: false, wordId: 'l2_chunk_06', lessonId: 'lesson_2',
      crop: 'magic_bean', stage: 2, status: 'normal', wrongCount: 0, bossWinDays: [],
      nextReviewAt: now + 6 * 3600 * 1000
    };
    // Plot 11 (Golden review slot): Boss Sâu Chúa!
    plots[10] = {
      plotId: 11, isReviewSlot: true, wordId: 'l2_chunk_02', lessonId: 'lesson_2',
      crop: 'magic_bean', stage: 2, status: 'boss', wrongCount: 3, bossWinDays: [],
      nextReviewAt: now - 7200 * 1000
    };

    return {
      player: {
        name: initialProfileName || 'Minh',
        coins: 240,
        streakDays: 5,
        streakFreezeCount: 1,
        bait: { normal: 4, gold: 1 },
        dailyStats: {
          date: today,
          baitUsed: 1,
          harvestedWordsToday: [],
          questsCompleted: 0,
          dailyQuestRewarded: false
        }
      },
      world: {
        tileSize: 56,
        cols: 24,
        rows: 16,
        onboardingSeen: false,
        player: {
          x: 12.5,
          y: 5.5,
          dir: 'down',
          speed: 4.2,
          avatar: {
            hat: 'straw_hat',
            outfit: 'farmer_blue',
            acc: 'none',
            pet: 'cat_orange',
            decor: []
          },
          unlockedItems: ['straw_hat', 'farmer_blue', 'none', 'cat_orange']
        },
        dailyPickups: [
          { id: 'pk_1', x: 7,  y: 4,  type: 'bait',      collected: false },
          { id: 'pk_2', x: 13, y: 10, type: 'mini_quiz', collected: false },
          { id: 'pk_3', x: 5,  y: 13, type: 'coins',     collected: false }
        ],
        teacherVisit: {
          active: true,
          message: "Hôm nay con phát âm cụm 'make up an excuse' rất tốt!",
          giftStarfruit: 2,
          giftCoins: 60
        }
      },
      plots: plots,
      animals: {
        cows: [
          { id: 'cow_1', name: 'Bò Đốm', hunger: 85, milkReadyAt: now - 60000, status: 'healthy', wrongStreak: 0, sickGrammarId: null, grammarPool: ['g_s_es_1', 'g_past_1', 'g_future_1', 'g_tag_1'] },
          { id: 'cow_2', name: 'Bò Kem', hunger: 35, milkReadyAt: now + 3600 * 1000, status: 'healthy', wrongStreak: 0, sickGrammarId: null, grammarPool: ['g_past_2', 'g_past_3', 'g_tag_2', 'g_s_es_2'] }
        ],
        pigs: [
          { id: 'pig_1', name: 'Heo Hồng', weightKg: 65, targetKg: 100, batch: 1, isMuddy: true, pendingReviewCount: 5 }
        ]
      },
      pond: {
        fish: [
          { id: 'fish_1', species: 'koi_gold', wordId: 'l1_chunk_04', level: 2, nextReviewAt: now + 7 * 86400 * 1000 },
          { id: 'fish_2', species: 'carp', wordId: 'l2_chunk_04', level: 1, nextReviewAt: now - 3600 * 1000 }
        ]
      },
      grammarNotebook: [
        { id: 'g_s_es_1', count: 1, lastMilkedAt: now - 86400 * 1000 }
      ],
      starfruitTree: {
        level: 3,
        fruitsReady: 2,
        crowEventActive: true,
        lastHarvestAt: now - 16 * 3600 * 1000
      },
      inventory: {
        grass: 3,
        tomato: 4,
        sunflower: 1,
        milk: 2,
        carp: 1,
        starfruit: 3
      },
      orders: [
        {
          id: 'ord_daily_1',
          title: 'Bữa sáng của Kevin',
          type: 'daily',
          req: { tomato: 2, milk: 1, carp: 1 },
          rewardCoins: 90,
          rewardBait: 1,
          done: false
        },
        {
          id: 'ord_daily_2',
          title: 'Giỏ quà phòng thí nghiệm',
          type: 'daily',
          req: { sunflower: 1, starfruit: 2 },
          rewardCoins: 85,
          rewardBait: 1,
          done: false
        },
        {
          id: 'ord_weekly_1',
          title: 'Tiệc cuối tuần Lớp 8',
          type: 'weekly',
          req: { tomato: 4, sunflower: 2, starfruit: 3 },
          rewardCoins: 210,
          rewardBait: 2,
          done: false
        }
      ],
      seedAlbum: [
        { wordId: 'l1_chunk_04', harvestedCount: 1, lastHarvestedAt: now - 86400 * 1000, nextReviewAt: now + 14 * 86400 * 1000 }
      ]
    };
  }

  let wordBank = [];
  let state = null;
  const listeners = new Set();

  function loadWordBank() {
    const base = (global.EduHubFarmData && global.EduHubFarmData.MOCK_LESSON_WORDS)
      ? global.EduHubFarmData.MOCK_LESSON_WORDS.map(w => Object.assign({}, w))
      : [];
    const raw = safeGetStorage(WORDS_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge missing defaults while keeping custom added words
          const byId = new Map(parsed.map(w => [w.id, w]));
          base.forEach(w => { if (!byId.has(w.id)) byId.set(w.id, w); });
          wordBank = Array.from(byId.values());
          return;
        }
      } catch (_) {}
    }
    wordBank = base;
    safeSetStorage(WORDS_KEY, JSON.stringify(wordBank));
  }

  function ensureDailyReset(s) {
    const today = todayStr();
    if (!s.player.dailyStats) {
      s.player.dailyStats = { date: today, baitUsed: 0, harvestedWordsToday: [], questsCompleted: 0, dailyQuestRewarded: false };
    }
    if (s.player.dailyStats.date !== today) {
      s.player.dailyStats.date = today;
      s.player.dailyStats.baitUsed = 0;
      s.player.dailyStats.harvestedWordsToday = [];
      s.player.dailyStats.questsCompleted = 0;
      s.player.dailyStats.dailyQuestRewarded = false;
      // Respawn 3 daily sparkle pickups
      s.world.dailyPickups = [
        { id: 'pk_1_' + today, x: 7,  y: 4,  type: 'bait',      collected: false },
        { id: 'pk_2_' + today, x: 13, y: 10, type: 'mini_quiz', collected: false },
        { id: 'pk_3_' + today, x: 5,  y: 13, type: 'coins',     collected: false }
      ];
      // Replenish starfruits
      if (s.starfruitTree) {
        s.starfruitTree.fruitsReady = Math.min(3, (s.starfruitTree.fruitsReady || 0) + 1);
      }
    }
  }

  function refreshPlotStatuses(s) {
    const now = Date.now();
    (s.plots || []).forEach(p => {
      if (p.stage >= 1 && p.stage <= 3 && p.status === 'normal' && p.nextReviewAt && now >= p.nextReviewAt) {
        p.status = 'thirsty';
      }
    });
  }

  function loadState() {
    loadWordBank();
    const raw = safeGetStorage(getStorageKey());
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.player && parsed.world && Array.isArray(parsed.plots)) {
          state = parsed;
          if (!Array.isArray(state.world.player.avatar.decor)) {
            state.world.player.avatar.decor = [];
          }
          if (!Array.isArray(state.grammarNotebook)) {
            state.grammarNotebook = [];
          }
          if (state.animals && Array.isArray(state.animals.cows)) {
            state.animals.cows.forEach(c => {
              if (c.wrongStreak == null) c.wrongStreak = 0;
              if (!Array.isArray(c.grammarPool) || c.grammarPool.some(id => !id.startsWith('g_'))) {
                c.grammarPool = ['g_s_es_1', 'g_past_1', 'g_future_1', 'g_tag_1'];
              }
            });
          }
          if (initialProfileName && (!state.player.name || state.player.name === 'Minh')) {
            state.player.name = initialProfileName;
          }
          ensureDailyReset(state);
          refreshPlotStatuses(state);
          drainPendingMistakes();
          return state;
        }
      } catch (_) {}
    }
    state = buildDefaultState();
    saveState(false);
    drainPendingMistakes();
    return state;
  }

  function setProfile(profileId, displayName) {
    const cleanId = (profileId && String(profileId).trim())
      ? String(profileId).trim().replace(/[^a-zA-Z0-9_-]/g, '_')
      : 'default';
    if (displayName && String(displayName).trim()) {
      initialProfileName = String(displayName).trim().slice(0, 28);
    }
    if (cleanId !== currentProfileId) {
      currentProfileId = cleanId;
      state = null;
      loadState();
    } else if (state && initialProfileName && state.player.name !== initialProfileName) {
      state.player.name = initialProfileName;
    }
    drainPendingMistakes();
    saveState(true);
    return state;
  }

  function drainPendingMistakes() {
    const raw = safeGetStorage(getPendingMistakesKey());
    if (!raw) return 0;
    let queue = [];
    try { queue = JSON.parse(raw); } catch (_) { queue = []; }
    if (!Array.isArray(queue) || !queue.length) return 0;

    const bank = getWordBank();
    const remaining = [];
    let applied = 0;

    queue.forEach(item => {
      const hay = `${item.correctAns || ''} ${item.question || ''} ${item.chunk || ''}`.toLowerCase();
      const matched = bank.find(w =>
        (item.wordId && w.id === item.wordId) ||
        (w.chunk && hay.includes(w.chunk.toLowerCase())) ||
        (w.forms && w.forms.s_es && hay.includes(w.forms.s_es.toLowerCase())) ||
        (w.forms && w.forms.past && hay.includes(w.forms.past.toLowerCase()))
      );
      if (matched) {
        recordMistakeToFarm(matched.id);
        applied++;
      } else {
        remaining.push(item);
      }
    });

    if (remaining.length) safeSetStorage(getPendingMistakesKey(), JSON.stringify(remaining.slice(-40)));
    else {
      try { if (global.localStorage) global.localStorage.removeItem(getPendingMistakesKey()); } catch (_) {}
    }
    return applied;
  }

  function saveState(notify = true) {
    if (!state) return;
    refreshPlotStatuses(state);
    state._updatedAt = Date.now();
    safeSetStorage(getStorageKey(), JSON.stringify(state));
    if (notify) {
      listeners.forEach(fn => {
        try { fn(state); } catch (e) { console.error(e); }
      });
    }
  }

  function resetDemoState() {
    wordBank = (global.EduHubFarmData && global.EduHubFarmData.MOCK_LESSON_WORDS)
      ? global.EduHubFarmData.MOCK_LESSON_WORDS.map(w => Object.assign({}, w))
      : [];
    safeSetStorage(WORDS_KEY, JSON.stringify(wordBank));
    state = buildDefaultState();
    saveState(true);
    return state;
  }

  function getState() {
    if (!state) loadState();
    return state;
  }

  function getWordBank() {
    if (!wordBank.length) loadWordBank();
    return wordBank;
  }

  function getWordById(wordId) {
    return getWordBank().find(w => w.id === wordId) || null;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function addCoins(amount) {
    const s = getState();
    s.player.coins = Math.max(0, (s.player.coins || 0) + amount);
    saveState(true);
    return s.player.coins;
  }

  function addInventory(itemId, qty) {
    const s = getState();
    s.inventory[itemId] = Math.max(0, (s.inventory[itemId] || 0) + qty);
    saveState(true);
  }

  function addBait(type, qty) {
    const s = getState();
    if (!s.player.bait) s.player.bait = { normal: 0, gold: 0 };
    s.player.bait[type] = Math.max(0, (s.player.bait[type] || 0) + qty);
    saveState(true);
  }

  function checkCrowActivation() {
    const s = getState();
    const pests = s.plots.filter(p => p.stage > 0 && (p.status === 'pest' || p.status === 'boss')).length;
    if (s.player.streakDays >= 5 || pests === 0) {
      s.starfruitTree.crowEventActive = true;
    }
  }

  function bumpDailyQuestProgress() {
    const s = getState();
    ensureDailyReset(s);
    s.player.dailyStats.questsCompleted = (s.player.dailyStats.questsCompleted || 0) + 1;
    let bonusAwarded = false;
    if (s.player.dailyStats.questsCompleted >= 3 && !s.player.dailyStats.dailyQuestRewarded) {
      s.player.dailyStats.dailyQuestRewarded = true;
      s.player.coins += 50;
      bonusAwarded = true;
    }
    saveState(true);
    return bonusAwarded;
  }

  /* ==========================================================================
   * 4 MANDATORY ADAPTER FUNCTIONS FOR EDUHUB LMS INTEGRATION (Section 7)
   * ========================================================================== */

  /**
   * 1. recordMistakeToFarm(wordId)
   * Called when student answers wrong in Quiz / Fishing / Watering.
   * Marks existing plot as 'pest' (or places into one of the 2 golden review slots #11/#12),
   * increments wrongCount, steps stage back by max 1 (Safe Fail: never dies),
   * triggers Boss Sâu Chúa when wrongCount >= 3.
   */
  function recordMistakeToFarm(wordId) {
    const s = getState();
    const word = getWordById(wordId);
    if (!word) {
      console.warn('[EduHubFarm] recordMistakeToFarm: unknown wordId', wordId);
      return null;
    }

    let plot = s.plots.find(p => p.wordId === wordId && p.stage > 0);
    if (!plot) {
      // Prioritize golden review slots (#11, #12), then any empty slot, then overwrite oldest review slot
      plot = s.plots.find(p => p.isReviewSlot && p.stage === 0)
          || s.plots.find(p => p.stage === 0)
          || s.plots.find(p => p.isReviewSlot && p.status !== 'boss')
          || s.plots[10];
      plot.wordId = word.id;
      plot.lessonId = word.lessonId;
      plot.crop = word.crop || 'tomato';
      plot.stage = 1;
      plot.wrongCount = 0;
      plot.bossWinDays = [];
    } else {
      // Safe Fail: step back at most 1 stage, never below stage 1 (never dies!)
      plot.stage = Math.max(1, (plot.stage || 1) - 1);
    }

    plot.wrongCount = (plot.wrongCount || 0) + 1;
    plot.status = plot.wrongCount >= 3 ? 'boss' : 'pest';
    plot.nextReviewAt = Date.now();

    // Also update pig muddy counter for Phase 3 readiness
    if (s.animals && s.animals.pigs && s.animals.pigs[0]) {
      s.animals.pigs[0].pendingReviewCount = (s.animals.pigs[0].pendingReviewCount || 0) + 1;
      if (s.animals.pigs[0].pendingReviewCount >= 5) {
        s.animals.pigs[0].isMuddy = true;
      }
    }

    saveState(true);
    return Object.assign({}, plot);
  }

  /**
   * 2. addLessonWordsToSeeds(lessonWordsArray)
   * Imports new lexical chunks from an EduHub LMS lesson JSON into the Farm seed bank.
   */
  function addLessonWordsToSeeds(lessonWordsArray) {
    if (!Array.isArray(lessonWordsArray)) return 0;
    const bank = getWordBank();
    const existing = new Set(bank.map(w => w.id));
    let added = 0;

    lessonWordsArray.forEach((raw, idx) => {
      if (!raw) return;
      const chunkText = (raw.chunk || raw.base || '').trim();
      if (!chunkText) return;
      const id = raw.id || ('ext_' + chunkText.toLowerCase().replace(/[^a-z0-9]+/g, '_') + '_' + idx);
      if (existing.has(id)) return;

      const words = chunkText.split(/\s+/).filter(Boolean);
      const meaningVi = raw.meaningVi || raw.vi || 'Cụm từ mới';
      const example = raw.example || `Kevin uses "${chunkText}" in today's story.`;

      // Smart Cloze builder: try matching longest form (third / past / base) so ___ is guaranteed!
      const candidateForms = [
        raw.third,
        raw.past,
        raw.forms && raw.forms.s_es,
        raw.forms && raw.forms.past,
        chunkText
      ].filter(Boolean).map(s => String(s).trim()).sort((a, b) => b.length - a.length);

      let clozeSentence = '';
      let matchedAnswer = chunkText;
      for (let ci = 0; ci < candidateForms.length; ci++) {
        const cand = candidateForms[ci];
        const re = new RegExp(cand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        if (re.test(example)) {
          clozeSentence = example.replace(re, '___');
          matchedAnswer = cand;
          break;
        }
      }
      if (!clozeSentence || !clozeSentence.includes('___')) {
        clozeSentence = `Kevin needs to ___ (${meaningVi}) in today's story.`;
        matchedAnswer = chunkText;
      }

      const distractorsPool = ['make up an excuse', 'hand in homework', 'break the rules', 'fall behind', 'be in a hurry']
        .filter(d => d.toLowerCase() !== matchedAnswer.toLowerCase() && d.toLowerCase() !== chunkText.toLowerCase());
      const clozeOptions = [matchedAnswer, ...distractorsPool.slice(0, 3)];

      const normalized = {
        id,
        lessonId: raw.lessonId || 'lesson_custom',
        lessonName: raw.lessonName || 'Bài học mới từ EduHub',
        chunk: chunkText,
        meaningVi,
        icon: raw.icon || '🌱',
        crop: raw.crop || (idx % 2 === 0 ? 'sunflower' : 'glow_mushroom'),
        ipa: raw.ipa || '',
        example,
        tiles: Array.isArray(raw.tiles) && raw.tiles.length ? raw.tiles : words,
        forms: raw.forms || {
          base: chunkText,
          s_es: raw.third || chunkText,
          past: raw.past || chunkText,
          future: 'will ' + chunkText
        },
        cloze: raw.cloze || {
          sentence: clozeSentence,
          options: clozeOptions,
          correctIndex: 0
        },
        grammar: raw.grammar || {
          sentence: `In class, Kevin often ___ (${meaningVi}).`,
          options: [raw.third || chunkText, chunkText, 'will ' + chunkText, 'did ' + chunkText].filter((v, i, a) => a.indexOf(v) === i),
          correctIndex: 0,
          explainVi: `Sử dụng đúng dạng cụm từ "${raw.third || chunkText}".`
        }
      };

      bank.push(normalized);
      existing.add(id);
      added++;
    });

    if (added > 0) {
      safeSetStorage(WORDS_KEY, JSON.stringify(bank));
      drainPendingMistakes();
      saveState(true);
    }
    return added;
  }

  /**
   * 3. getTeacherFarmSummary()
   * Returns summary metrics for EduHub LMS Teacher Dashboard.
   */
  function getTeacherFarmSummary() {
    const s = getState();
    const pestPlots = s.plots.filter(p => p.stage > 0 && p.status === 'pest');
    const bossPlots = s.plots.filter(p => p.stage > 0 && p.status === 'boss');
    const weakChunks = [...bossPlots, ...pestPlots].map(p => {
      const w = getWordById(p.wordId);
      return {
        plotId: p.plotId,
        wordId: p.wordId,
        chunk: w ? w.chunk : p.wordId,
        meaningVi: w ? w.meaningVi : '',
        wrongCount: p.wrongCount || 0,
        isBoss: p.status === 'boss',
        bossWinDays: p.bossWinDays || []
      };
    });

    return {
      studentName: s.player.name,
      coins: s.player.coins,
      streakDays: s.player.streakDays,
      pestCount: pestPlots.length,
      bossCount: bossPlots.length,
      totalWeakCount: weakChunks.length,
      weakChunks,
      harvestedMasteredCount: (s.seedAlbum || []).length,
      activePlotsCount: s.plots.filter(p => p.stage > 0).length
    };
  }

  /**
   * 4. grantTeacherGift(message, goldStarfruitCount)
   * Activates NPC Teacher visit under the Starfruit Tree with custom praise & gift.
   */
  function grantTeacherGift(message, goldStarfruitCount) {
    const s = getState();
    const count = Math.max(1, Number(goldStarfruitCount) || 2);
    s.world.teacherVisit = {
      active: true,
      message: (message && String(message).trim()) || 'Cô rất tự hào về sự chăm chỉ của con hôm nay!',
      giftStarfruit: count,
      giftCoins: count * 30
    };
    saveState(true);
    return Object.assign({}, s.world.teacherVisit);
  }

  // Expose state API + global adapter functions
  const StateAPI = {
    get STORAGE_KEY() { return getStorageKey(); },
    BASE_STORAGE_KEY,
    SRS_DELAYS,
    MAX_DAILY_BAIT,
    todayStr,
    setProfile,
    getProfileId: () => currentProfileId,
    drainPendingMistakes,
    loadState,
    saveState,
    resetDemoState,
    getState,
    getWordBank,
    getWordById,
    subscribe,
    addCoins,
    addInventory,
    addBait,
    checkCrowActivation,
    bumpDailyQuestProgress,
    recordMistakeToFarm,
    addLessonWordsToSeeds,
    getTeacherFarmSummary,
    grantTeacherGift
  };

  global.EduHubFarmState = StateAPI;
  // Direct global exports required by SPEC Section 7
  global.recordMistakeToFarm = recordMistakeToFarm;
  global.addLessonWordsToSeeds = addLessonWordsToSeeds;
  global.getTeacherFarmSummary = getTeacherFarmSummary;
  global.grantTeacherGift = grantTeacherGift;
})(window);
