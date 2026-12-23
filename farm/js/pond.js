/* ============================================================================
 * EduHub LMS — Nông trại Từ vựng (Avatar-style)
 * Module: pond.js (Phase 2) — Cầu Gỗ Câu Cá phản xạ nghe + Ao Thả Cá SRS dài hạn
 * ============================================================================ */
(function (global) {
  'use strict';

  const State = () => global.EduHubFarmState;
  const Data = () => global.EduHubFarmData;
  const Audio = () => global.EduHubFarmAudio;
  const Modals = () => global.EduHubFarmModals;

  const MAX_POND_FISH = 8;
  const FISHING_TIME_SEC = 8;

  let fishTimerInterval = null;
  let bobberTimeout = null;

  function clearPondTimers() {
    if (fishTimerInterval) { clearInterval(fishTimerInterval); fishTimerInterval = null; }
    if (bobberTimeout) { clearTimeout(bobberTimeout); bobberTimeout = null; }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function formatDaysLeft(ms) {
    if (ms <= 0) return 'Đến hạn cho ăn ngay!';
    const days = Math.ceil(ms / (86400 * 1000));
    return `Còn ~${days} ngày`;
  }

  function fishSellPrice(fish) {
    const def = Data().FISH_DEFS[fish.species] || Data().FISH_DEFS.carp;
    const mult = fish.level >= 3 ? 2.0 : (fish.level === 2 ? 1.5 : 1.0);
    return Math.round(def.sellPrice * mult);
  }

  /* ==========================================================================
   * MAIN POND HUB MODAL (2 Tabs: 🎣 Câu cá | 🐟 Ao Thả cá SRS)
   * ========================================================================== */
  function openPondModal(initialTab = 'fish') {
    clearPondTimers();
    let tab = initialTab;

    const render = () => {
      clearPondTimers();
      const s = State().getState();
      const maxBait = State().MAX_DAILY_BAIT || 6;
      const usedToday = (s.player.dailyStats && s.player.dailyStats.baitUsed) || 0;
      const leftToday = Math.max(0, maxBait - usedToday);
      const normalBait = (s.player.bait && s.player.bait.normal) || 0;
      const goldBait = (s.player.bait && s.player.bait.gold) || 0;
      const pondFish = (s.pond && s.pond.fish) || [];
      const now = Date.now();
      const dueCount = pondFish.filter(f => f.nextReviewAt && now >= f.nextReviewAt).length;

      let bodyHtml = '';

      if (tab === 'fish') {
        const canCastNormal = leftToday > 0 && normalBait > 0;
        const canCastGold = leftToday > 0 && goldBait > 0;
        bodyHtml = `
          <div class="mg-status-strip blue">
            <strong>🎣 Cầu Gỗ — Câu Cá Phản Xạ Nghe (Listening)</strong>
            <div>Âm thanh tiếng Anh sẽ phát <strong>TRƯỚC & ẨN CHỮ</strong>. Nghe thật nhanh và chọn đúng nghĩa trong <strong>${FISHING_TIME_SEC} giây</strong>!</div>
            <div style="margin-top:4px;">Lượt câu hôm nay: <strong>${usedToday} / ${maxBait} mồi</strong> (còn <strong>${leftToday}</strong> lượt)</div>
          </div>

          <div class="bait-choice-grid">
            <div class="bait-card">
              <div class="bait-card-icon">🦐</div>
              <div class="bait-card-title">Mồi Thường (Đang có: ${normalBait})</div>
              <div class="bait-card-desc">Nghe 1 cụm từ chuẩn (0.92x). Câu được Cá Rô, Cá Chép, Cá Koi.</div>
              <button type="button" class="btn-primary full" id="cast-normal-btn" ${canCastNormal ? '' : 'disabled'}>
                ${leftToday <= 0 ? '⏳ Đã hết lượt ngày' : (normalBait > 0 ? '🎣 Thả cần (Mồi thường)' : 'Hết mồi thường')}
              </button>
            </div>

            <div class="bait-card gold">
              <div class="bait-card-icon">✨🦐</div>
              <div class="bait-card-title">Mồi Vàng (Đang có: ${goldBait})</div>
              <div class="bait-card-desc">Nghe cả câu nhanh hơn (1.08x). Tỉ lệ cao ra <strong>Cá Koi Vàng & Rương Báu</strong>!</div>
              <button type="button" class="btn-gold full" id="cast-gold-btn" ${canCastGold ? '' : 'disabled'}>
                ${leftToday <= 0 ? '⏳ Đã hết lượt ngày' : (goldBait > 0 ? '✨ Thả cần (Mồi vàng)' : 'Hết mồi vàng')}
              </button>
            </div>
          </div>

          <div class="soft-feedback info">
            💡 <strong>Mẹo:</strong> Kiếm thêm mồi bằng cách Gieo hạt, Bắt sâu, Giao đơn hàng hoặc thắng Con Quạ. Nếu câu hụt, từ đó sẽ quay về Vườn thành <strong>🐛 Sâu ăn lá</strong> để bạn ôn lại!
          </div>
        `;
      } else {
        // Tab 2: Ao Thả Cá (SRS dài hạn 7/14/30 ngày)
        bodyHtml = `
          <div class="mg-status-strip gold">
            <strong>🐟 Mặt Ao Thả Cá (SRS dài hạn 7 / 14 / 30 ngày)</strong>
            <div>Đang nuôi: <strong>${pondFish.length} / ${MAX_POND_FISH}</strong> con cá. Khi cá nổi bong bóng đến hạn, cho cá ăn bằng câu ngữ cảnh <strong>không gợi ý nghĩa</strong> để cá tiến hóa thành <strong>Cá Koi Vàng</strong> và tăng giá bán 1.5–2×!</div>
          </div>
          <div class="fish-list">
            ${pondFish.length ? pondFish.map(f => {
              const def = Data().FISH_DEFS[f.species] || Data().FISH_DEFS.carp;
              const word = State().getWordById(f.wordId);
              const isDue = f.nextReviewAt && now >= f.nextReviewAt;
              const isDeep = f.nextReviewAt && (now - f.nextReviewAt) > 7 * 86400 * 1000;
              const price = fishSellPrice(f);
              const multLabel = f.level >= 3 ? '×2.0' : (f.level === 2 ? '×1.5' : '×1.0');
              return `
                <div class="fish-card ${isDue ? 'due' : ''}">
                  <div class="fish-card-top">
                    <div class="fish-left">
                      <span class="fish-emoji">${def.icon}</span>
                      <div>
                        <div class="fish-name">${esc(def.name)} <span class="pill ${f.level >= 3 ? 'gold' : 'blue'}">Lv.${f.level} (${multLabel})</span></div>
                        <div class="fish-word">Từ gắn kèm: <strong>${isDue ? '🔒 Đang chờ bạn ôn!' : esc(word ? word.chunk : f.wordId)}</strong></div>
                        <div class="fish-status">${isDeep ? '🌊 Bơi chìm (quên hơi lâu, không chết — cho ăn để nổi lên!)' : (isDue ? '💬 Nổi bong bóng! Sẵn sàng cho ăn ôn bài' : `⏳ ${formatDaysLeft(f.nextReviewAt - now)}`)}</div>
                      </div>
                    </div>
                  </div>
                  <div class="fish-actions">
                    <button type="button" class="btn-sm ${isDue ? 'primary' : ''}" data-feed-fish="${f.id}">
                      ${isDue ? '🍽️ Cho cá ăn (Ôn SRS)' : '📝 Ôn sớm (tập thêm)'}
                    </button>
                    <button type="button" class="btn-sm gold" data-sell-fish="${f.id}">💰 Bán (+${price} Xu)</button>
                  </div>
                </div>
              `;
            }).join('') : '<p class="empty-msg">Ao chưa có cá thả nuôi! Hãy chuyển sang tab Câu cá rồi chọn "Thả xuống Ao" nhé.</p>'}
          </div>
        `;
      }

      Modals().openModal('🎣 Cầu Gỗ & Ao Cá SRS', `
        <div class="tab-bar">
          <button type="button" class="tab-btn ${tab === 'fish' ? 'active' : ''}" data-ptab="fish">🎣 Câu cá (${normalBait + goldBait} mồi)</button>
          <button type="button" class="tab-btn ${tab === 'pond' ? 'active' : ''}" data-ptab="pond">🐟 Ao thả cá (${pondFish.length}/${MAX_POND_FISH})${dueCount ? ` · 💬${dueCount}` : ''}</button>
        </div>
        ${bodyHtml}
      `);

      const modalBody = document.getElementById('farm-modal-body');
      modalBody.querySelectorAll('[data-ptab]').forEach(b => {
        b.onclick = () => { tab = b.dataset.ptab; render(); };
      });
      const castN = document.getElementById('cast-normal-btn');
      if (castN) castN.onclick = () => startFishingCast('normal');
      const castG = document.getElementById('cast-gold-btn');
      if (castG) castG.onclick = () => startFishingCast('gold');

      modalBody.querySelectorAll('[data-feed-fish]').forEach(b => {
        b.onclick = () => openFishFeedQuiz(b.dataset.feedFish);
      });
      modalBody.querySelectorAll('[data-sell-fish]').forEach(b => {
        b.onclick = () => {
          const idx = pondFish.findIndex(x => x.id === b.dataset.sellFish);
          if (idx < 0) return;
          const f = pondFish[idx];
          const price = fishSellPrice(f);
          const def = Data().FISH_DEFS[f.species] || Data().FISH_DEFS.carp;
          pondFish.splice(idx, 1);
          Audio().SFX.ding();
          State().addCoins(price);
          Modals().showToast(`💰 Đã bán ${def.name} Lv.${f.level} nhận +${price} Xu!`, 'success');
          render();
        };
      });
    };

    render();
  }

  /* ==========================================================================
   * FISHING CAST -> BOBBER -> AUDIO FIRST (HIDDEN TEXT) -> 8s COUNTDOWN
   * ========================================================================== */
  function startFishingCast(baitType) {
    clearPondTimers();
    const s = State().getState();
    const maxBait = State().MAX_DAILY_BAIT || 6;
    if ((s.player.dailyStats.baitUsed || 0) >= maxBait) {
      Modals().showToast('⏳ Hôm nay đã dùng đủ số mồi tối đa rồi — hẹn ngày mai câu tiếp nhé!', 'warn');
      return;
    }
    if ((s.player.bait[baitType] || 0) <= 0) return;

    // Deduct 1 bait & increment daily counter
    s.player.bait[baitType] -= 1;
    s.player.dailyStats.baitUsed = (s.player.dailyStats.baitUsed || 0) + 1;
    State().saveState(true);

    Audio().SFX.splash();

    // Stage 1: Bobber waiting animation
    Modals().openModal(baitType === 'gold' ? '✨ Đang thả cần (Mồi Vàng)...' : '🎣 Đang thả cần...', `
      <div class="mg-card-hero fishing-wait">
        <div class="bobber-anim">🎣 〰️ 🔴 〰️</div>
        <div class="mg-word-title">Phao đang nhấp nhô trên mặt nước...</div>
        <p class="mg-desc">Chuẩn bị lắng nghe âm thanh tiếng Anh thật kỹ nhé! (Chữ tiếng Anh sẽ được ẩn để luyện phản xạ nghe).</p>
      </div>
    `);

    bobberTimeout = setTimeout(() => {
      bobberTimeout = null;
      startFishingBite(baitType);
    }, 900);
  }

  function startFishingBite(baitType) {
    clearPondTimers();
    const bank = State().getWordBank();
    const targetWord = bank[Math.floor(Math.random() * bank.length)];
    const distractors = shuffle(bank.filter(w => w.id !== targetWord.id)).slice(0, 3);
    const options = shuffle([targetWord, ...distractors]);

    const speakText = baitType === 'gold' ? targetWord.example : targetWord.chunk;
    const speakRate = baitType === 'gold' ? 1.08 : 0.92;

    let timeLeft = FISHING_TIME_SEC;
    let settled = false;

    Modals().openModal('🐟 CÁ CẮN CÂU! Nghe & chọn nhanh!', `
      <div class="fish-timer-wrap">
        <div class="fish-timer-head">
          <span>🎧 ${baitType === 'gold' ? 'Mồi Vàng (Nghe cả câu)' : 'Mồi Thường (Nghe cụm từ)'}</span>
          <strong id="fish-sec-label">⏱️ ${timeLeft}s</strong>
        </div>
        <div class="quest-bar"><div class="quest-fill fish-bar" id="fish-timer-fill" style="width:100%"></div></div>
      </div>

      <div class="mg-card-hero fishing-bite">
        <div class="mg-big-icon">🔊🐟</div>
        <div class="mg-word-title">Đang phát tiếng Anh (Ẩn chữ!)</div>
        <button type="button" class="btn-tts" id="fish-replay-btn">🔊 Nghe lại ngay</button>
      </div>

      <div class="mg-options-grid">
        ${options.map(opt => `
          <button type="button" class="mg-opt-btn" data-correct="${opt.id === targetWord.id ? '1' : '0'}">
            ${esc(opt.icon)} ${esc(opt.meaningVi)}
          </button>
        `).join('')}
      </div>
      <div id="fish-bite-feedback"></div>
    `);

    // Play audio immediately BEFORE showing any English text!
    Audio().speak(speakText, speakRate);
    const replayBtn = document.getElementById('fish-replay-btn');
    if (replayBtn) replayBtn.onclick = () => Audio().speak(speakText, speakRate);

    const handleFail = (reason) => {
      if (settled) return;
      settled = true;
      clearPondTimers();
      Audio().SFX.error();
      // MANDATORY SPEC REQUIREMENT: Fishing miss -> recordMistakeToFarm(wordId) -> Garden pest!
      const affectedPlot = State().recordMistakeToFarm(targetWord.id);
      const isBoss = affectedPlot && affectedPlot.status === 'boss';

      Modals().openModal('🌊 Cá sổng mất rồi! (Safe Fail)', `
        <div class="mg-card-hero">
          <div class="mg-big-icon">🐟💨</div>
          <div class="mg-word-title">${esc(reason)}</div>
          <div class="tprs-hint-card" style="text-align:left;">
            <div class="tprs-hint-head"><span>📖 Đáp án vừa phát</span></div>
            <div class="tprs-chunk">${esc(targetWord.icon)} ${esc(targetWord.chunk)} <small>${esc(targetWord.ipa || '')}</small></div>
            <div class="tprs-vi">👉 Nghĩa: <strong>${esc(targetWord.meaningVi)}</strong></div>
            <div class="tprs-ex">"${esc(targetWord.example)}"</div>
            <button type="button" class="btn-tts-sm" id="fish-fail-tts">🔊 Nghe lại để nhớ</button>
          </div>
          <div class="soft-feedback warn">
            ${isBoss
              ? `👑 Từ <strong>"${esc(targetWord.chunk)}"</strong> đã sai ≥ 3 lần và biến thành <strong>Cây Sâu Chúa</strong> ở Ô #${affectedPlot.plotId} (Vườn)! Diệt để nhận 3× Xu nhé!`
              : `🐛 Từ <strong>"${esc(targetWord.chunk)}"</strong> đã quay lại Vườn (Ô #${affectedPlot ? affectedPlot.plotId : '?'}) thành <strong>Sâu ăn lá</strong> để bạn ôn lại nhận +30 Xu!`}
          </div>
          <div class="mg-action-row" style="margin-top:12px;">
            <button type="button" class="btn-secondary" id="fish-back-pond">🎣 Về Cầu Gỗ</button>
            <button type="button" class="btn-primary" id="fish-close-btn">🌱 Đi thăm Vườn</button>
          </div>
        </div>
      `);
      const ft = document.getElementById('fish-fail-tts');
      if (ft) ft.onclick = () => Audio().speak(targetWord.example || targetWord.chunk);
      const bp = document.getElementById('fish-back-pond');
      if (bp) bp.onclick = () => openPondModal('fish');
      const cb = document.getElementById('fish-close-btn');
      if (cb) cb.onclick = () => {
        Modals().closeModal();
        if (global.EduHubFarm && global.EduHubFarm.world) global.EduHubFarm.world.fastTravelTo('garden');
      };
    };

    const handleWin = () => {
      if (settled) return;
      settled = true;
      clearPondTimers();
      Audio().SFX.fanfare();
      State().bumpDailyQuestProgress();
      showCatchReward(baitType, targetWord);
    };

    const modalBody = document.getElementById('farm-modal-body');
    modalBody.querySelectorAll('.mg-opt-btn').forEach(btn => {
      btn.onclick = () => {
        if (settled) return;
        if (btn.dataset.correct === '1') handleWin();
        else handleFail('Chọn nhầm mất rồi — cá giật đứt cước bơi đi!');
      };
    });

    // Countdown 8s
    const startTs = Date.now();
    const totalMs = FISHING_TIME_SEC * 1000;
    fishTimerInterval = setInterval(() => {
      if (settled || !Modals().isModalOpen()) {
        clearPondTimers();
        return;
      }
      const elapsed = Date.now() - startTs;
      const remMs = Math.max(0, totalMs - elapsed);
      const secEl = document.getElementById('fish-sec-label');
      const fillEl = document.getElementById('fish-timer-fill');
      if (secEl) secEl.textContent = `⏱️ ${(remMs / 1000).toFixed(1)}s`;
      if (fillEl) fillEl.style.width = `${(remMs / totalMs) * 100}%`;
      if (remMs <= 0) {
        handleFail('Hết 8 giây — cá đã thoát khỏi lưỡi câu!');
      }
    }, 100);
  }

  function rollCatch(baitType) {
    const r = Math.random();
    if (baitType === 'gold') {
      if (r < 0.28) return { kind: 'chest' };
      if (r < 0.72) return { kind: 'fish', species: 'koi_gold' };
      return { kind: 'fish', species: 'koi' };
    }
    if (r < 0.18) return { kind: 'fish', species: 'koi' };
    if (r < 0.60) return { kind: 'fish', species: 'carp' };
    return { kind: 'fish', species: 'perch' };
  }

  function showCatchReward(baitType, word) {
    const s = State().getState();
    const caught = rollCatch(baitType);

    if (caught.kind === 'chest') {
      State().addCoins(95);
      Modals().openModal('💎 KÉO LÊN RƯƠNG BÁU ĐÁY AO!', `
        <div class="mg-card-hero harvest">
          <div class="mg-big-icon">🧰✨💰</div>
          <div class="mg-word-title">Trúng lớn với Mồi Vàng!</div>
          <div class="mg-vi-big">Cụm từ vừa nghe: "${esc(word.chunk)}" (${esc(word.meaningVi)})</div>
          <div class="reward-preview">
            <div>💰 <strong>+95 Xu Vàng</strong> từ Rương Báu</div>
          </div>
          <button type="button" class="btn-primary full" id="catch-done-btn">🎣 Quay lại Cầu Gỗ</button>
        </div>
      `);
      document.getElementById('catch-done-btn').onclick = () => openPondModal('fish');
      return;
    }

    const def = Data().FISH_DEFS[caught.species] || Data().FISH_DEFS.carp;
    const pondFish = (s.pond && s.pond.fish) || [];
    const pondFull = pondFish.length >= MAX_POND_FISH;

    Modals().openModal(`🎉 Kéo lên ${def.icon} ${def.name}!`, `
      <div class="mg-card-hero harvest">
        <div class="mg-big-icon">${def.icon}</div>
        <div class="mg-word-title">Bạn câu được: ${esc(def.name)}!</div>
        <div class="mg-vi-big">${esc(word.icon)} "${esc(word.chunk)}" = ${esc(word.meaningVi)}</div>
        <div class="mg-ex-line">"${esc(word.example)}"</div>
      </div>
      <p class="mg-prompt">Bạn muốn làm gì với chú ${esc(def.name)} này?</p>
      <div class="mg-action-row">
        <button type="button" class="btn-secondary" id="catch-to-barn">📦 Cất Nhà Kho (+15 Xu)</button>
        <button type="button" class="btn-primary" id="catch-to-pond" ${pondFull ? 'disabled' : ''}>
          ${pondFull ? `🐟 Ao đầy (${MAX_POND_FISH}/${MAX_POND_FISH})` : '🐟 Thả xuống Ao (SRS 7 ngày)'}
        </button>
      </div>
    `);

    document.getElementById('catch-to-barn').onclick = () => {
      Audio().SFX.ding();
      State().addInventory(def.id, 1);
      State().addCoins(15);
      Modals().showToast(`📦 Đã cất 1 ${def.name} vào Nhà Kho & +15 Xu!`, 'success');
      openPondModal('fish');
    };

    const toPondBtn = document.getElementById('catch-to-pond');
    if (toPondBtn) {
      toPondBtn.onclick = () => {
        if (pondFish.length >= MAX_POND_FISH) return;
        Audio().SFX.splash();
        pondFish.push({
          id: 'fish_' + Date.now(),
          species: def.id,
          wordId: word.id,
          level: 1,
          nextReviewAt: Date.now() + 7 * 86400 * 1000
        });
        State().addCoins(10);
        State().saveState(true);
        Modals().showToast(`🐟 Đã thả ${def.name} gắn từ "${word.chunk}" xuống Ao (+10 Xu)!`, 'success');
        openPondModal('pond');
      };
    }
  }

  /* ==========================================================================
   * FEED POND FISH (SRS 7 / 14 / 30 days — Context question WITHOUT Vi hint!)
   * ========================================================================== */
  function openFishFeedQuiz(fishId) {
    const s = State().getState();
    const fish = (s.pond.fish || []).find(f => f.id === fishId);
    if (!fish) return;
    const word = State().getWordById(fish.wordId);
    if (!word) return;
    const def = Data().FISH_DEFS[fish.species] || Data().FISH_DEFS.carp;
    const cloze = word.cloze || {
      sentence: word.example.replace(new RegExp(word.chunk, 'i'), '___'),
      options: [word.chunk, 'make up an excuse', 'hand in homework', 'break the rules'],
      correctIndex: 0
    };
    const opts = shuffle(cloze.options.map((text, idx) => ({ text, correct: idx === cloze.correctIndex })));
    let wrongs = 0;

    Modals().openModal(`🍽️ Cho ${def.icon} ${def.name} Lv.${fish.level} ăn (SRS)`, `
      <div class="mg-status-strip blue">
        <strong>Thử thách ôn dài hạn (Không gợi ý nghĩa tiếng Việt!)</strong>
        <div>Chọn đúng cụm từ để cá lên cấp, đổi màu tiến hóa thành <strong>Cá Koi Vàng</strong> và tăng giá bán!</div>
      </div>
      <div class="mg-cloze-box">
        <div class="mg-cloze-icon">${def.icon}</div>
        <div class="mg-cloze-sentence">${esc(cloze.sentence).replace('___', '<span class="blank-pill">______</span>')}</div>
      </div>
      <div class="mg-options-grid">
        ${opts.map(o => `<button type="button" class="mg-opt-btn" data-correct="${o.correct ? '1' : '0'}">${esc(o.text)}</button>`).join('')}
      </div>
      <div id="fish-feed-fb"></div>
    `);

    const modalBody = document.getElementById('farm-modal-body');
    modalBody.querySelectorAll('.mg-opt-btn').forEach(btn => {
      btn.onclick = () => {
        if (btn.dataset.correct === '1') {
          Audio().SFX.fanfare();
          fish.level = Math.min(3, (fish.level || 1) + 1);
          if (def.nextSpecies) fish.species = def.nextSpecies;
          const nextDays = fish.level >= 3 ? 30 : 14;
          fish.nextReviewAt = Date.now() + nextDays * 86400 * 1000;
          State().addCoins(25);
          State().saveState(true);
          const newDef = Data().FISH_DEFS[fish.species] || def;
          Modals().showToast(`✨ Cá tiến hóa thành ${newDef.icon} ${newDef.name} Lv.${fish.level}! Hẹn ôn sau ${nextDays} ngày (+25 Xu)!`, 'success');
          openPondModal('pond');
        } else {
          Audio().SFX.error();
          wrongs++;
          btn.classList.add('wrong-flash');
          const fb = document.getElementById('fish-feed-fb');
          if (fb) {
            fb.innerHTML = wrongs >= 2
              ? `<div class="tprs-hint-card"><div class="tprs-hint-head"><span>💡 Gợi ý TPRS (Cá không bị sao đâu!)</span></div><div class="tprs-chunk">${esc(word.chunk)}</div><div class="tprs-vi">Nghĩa: <strong>${esc(word.meaningVi)}</strong></div><div class="tprs-ex">"${esc(word.example)}"</div></div>`
              : `<div class="soft-feedback warn">🐟 Chưa khớp ngữ cảnh lắm — đọc lại cả câu rồi chọn lại nhé!</div>`;
          }
        }
      };
    });
  }

  global.EduHubFarmPond = {
    MAX_POND_FISH,
    openPondModal,
    startFishingCast,
    openFishFeedQuiz,
    clearPondTimers
  };
})(window);
