/* ============================================================================
 * EduHub LMS — Nông trại Từ vựng (Avatar-style)
 * Module: minigames.js — Vườn 12 ô (4 mini-game + Boss + Safe Fail),
 *                        Cây Khế + Quạ 3 câu, Nhà Kho 3 tab, Shop Avatar, Sổ Tay
 * ============================================================================ */
(function (global) {
  'use strict';

  const State = () => global.EduHubFarmState;
  const Data = () => global.EduHubFarmData;
  const Audio = () => global.EduHubFarmAudio;

  let modalRoot = null;
  let modalBody = null;
  let modalTitle = null;
  let toastTimer = null;
  let activeLockInterval = null;
  let activeSpeechRec = null;

  function initModals() {
    modalRoot = document.getElementById('farm-modal-overlay');
    modalBody = document.getElementById('farm-modal-body');
    modalTitle = document.getElementById('farm-modal-title');
    const closeBtn = document.getElementById('farm-modal-close');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (modalRoot) {
      modalRoot.addEventListener('click', (e) => {
        if (e.target === modalRoot) closeModal();
      });
    }
  }

  function isModalOpen() {
    return Boolean(modalRoot && !modalRoot.classList.contains('hidden'));
  }

  function openModal(title, htmlContent) {
    cleanupTimers();
    if (!modalRoot) initModals();
    modalTitle.textContent = title;
    modalBody.innerHTML = htmlContent;
    modalRoot.classList.remove('hidden');
    modalBody.scrollTop = 0;
  }

  function closeModal() {
    cleanupTimers();
    if (modalRoot) modalRoot.classList.add('hidden');
  }

  function cleanupTimers() {
    if (activeLockInterval) {
      clearInterval(activeLockInterval);
      activeLockInterval = null;
    }
    if (activeSpeechRec) {
      try { activeSpeechRec.abort(); } catch (_) {}
      activeSpeechRec = null;
    }
    if (global.EduHubFarmPond && global.EduHubFarmPond.clearPondTimers) {
      global.EduHubFarmPond.clearPondTimers();
    }
  }

  function showToast(msg, tone = 'info') {
    const el = document.getElementById('farm-toast');
    if (!el) return;
    el.textContent = msg;
    el.className = `farm-toast show ${tone}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('show');
    }, 3200);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function formatRemaining(ms) {
    if (ms <= 0) return 'Sẵn sàng ngay!';
    const totalMin = Math.ceil(ms / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (h >= 24) {
      const d = Math.floor(h / 24);
      const rh = h % 24;
      return `${d} ngày ${rh} giờ`;
    }
    if (h > 0) return `${h} giờ ${m} phút`;
    return `${m} phút`;
  }

  /* ==========================================================================
   * SAFE FAIL HELPER (Section 2):
   * 2 consecutive wrong answers -> lock buttons 3s + show TPRS Hint Card!
   * ========================================================================== */
  function createSafeFailController(word, containerId) {
    let consecutiveWrongs = 0;
    let locked = false;

    return {
      isLocked() { return locked; },
      reset() { consecutiveWrongs = 0; },
      onWrong(extraExplain) {
        consecutiveWrongs++;
        Audio().SFX.error();
        const box = document.getElementById(containerId);
        if (!box) return;

        if (consecutiveWrongs >= 2) {
          locked = true;
          consecutiveWrongs = 0;
          let sec = 3;
          const allBtns = modalBody.querySelectorAll('.mg-opt-btn');
          allBtns.forEach(b => { b.disabled = true; b.classList.add('locked'); });

          const renderCard = () => {
            box.innerHTML = `
              <div class="tprs-hint-card">
                <div class="tprs-hint-head">
                  <span>💡 Thẻ gợi ý TPRS (Safe Fail)</span>
                  <span class="lock-pill">${sec > 0 ? `Mở chọn lại sau ${sec}s...` : '✅ Đã mở khóa, chọn lại nhé!'}</span>
                </div>
                <div class="tprs-hint-main">
                  <div class="tprs-icon">${esc(word.icon || '🌱')}</div>
                  <div>
                    <div class="tprs-chunk">${esc(word.chunk)} <small>${esc(word.ipa || '')}</small></div>
                    <div class="tprs-vi">👉 Nghĩa: <strong>${esc(word.meaningVi)}</strong></div>
                    <div class="tprs-ex">📖 "${esc(word.example)}"</div>
                    ${extraExplain ? `<div class="tprs-explain">✨ ${esc(extraExplain)}</div>` : ''}
                  </div>
                </div>
                <button type="button" class="btn-tts-sm" id="tprs-tts-btn">🔊 Nghe phát âm chuẩn</button>
              </div>
            `;
            const ttsBtn = document.getElementById('tprs-tts-btn');
            if (ttsBtn) ttsBtn.onclick = () => Audio().speak(word.example || word.chunk);
          };

          renderCard();
          Audio().speak(word.chunk);

          clearInterval(activeLockInterval);
          activeLockInterval = setInterval(() => {
            sec--;
            if (sec <= 0) {
              clearInterval(activeLockInterval);
              activeLockInterval = null;
              locked = false;
              allBtns.forEach(b => { b.disabled = false; b.classList.remove('locked'); });
            }
            renderCard();
          }, 1000);
        } else {
          box.innerHTML = `
            <div class="soft-feedback warn">
              😅 Chưa đúng rồi! Không sao đâu, cây không bị chết đâu — thử chọn lại 1 lần nữa nhé (sai 2 lần liên tiếp sẽ mở Thẻ gợi ý TPRS).
            </div>
          `;
        }
      }
    };
  }

  /* ==========================================================================
   * 1. GARDEN PLOTS (12 plots — Seed / Water / Pest & Boss / Sun / Harvest)
   * ========================================================================== */
  function openPlotModal(plotId) {
    const s = State().getState();
    const plot = s.plots.find(p => p.plotId === plotId);
    if (!plot) return;

    if (plot.stage === 0) {
      openSeedPicker(plot);
    } else if (plot.stage === 4) {
      openHarvestModal(plot);
    } else if (plot.status === 'boss' || plot.status === 'pest') {
      openPestMiniGame(plot);
    } else if (plot.status === 'thirsty') {
      openWaterMiniGame(plot);
    } else {
      openGoldenSunMiniGame(plot);
    }
  }

  // --- 1A. Seed Picker & Mini-game 1: Gieo hạt (+10 Xu + 1 Mồi thường) ---
  function openSeedPicker(plot) {
    const s = State().getState();
    const bank = State().getWordBank();
    const crops = Data().CROP_DEFS;
    const plantedIds = new Set(s.plots.filter(p => p.stage > 0).map(p => p.wordId));
    const harvestedIds = new Set((s.seedAlbum || []).map(a => a.wordId));

    const available = bank.filter(w => !plantedIds.has(w.id));
    // On golden review slots (#11, #12), prioritize previously harvested/review words
    const sorted = available.slice().sort((a, b) => {
      if (plot.isReviewSlot) {
        return (harvestedIds.has(b.id) ? 1 : 0) - (harvestedIds.has(a.id) ? 1 : 0);
      }
      return (harvestedIds.has(a.id) ? 1 : 0) - (harvestedIds.has(b.id) ? 1 : 0);
    });

    const slotTag = plot.isReviewSlot
      ? '<span class="pill gold">★ Ô Ôn Tập Viền Vàng (ưu tiên từ cũ/từ yếu)</span>'
      : `<span class="pill green">Ô đất #${plot.plotId}</span>`;

    const cardsHtml = sorted.length ? sorted.map(w => {
      const crop = crops[w.crop] || crops.tomato;
      const isOld = harvestedIds.has(w.id);
      return `
        <button type="button" class="seed-card" data-word-id="${esc(w.id)}">
          <div class="seed-left">
            <span class="seed-crop">${crop.icon}</span>
            <div>
              <div class="seed-chunk">${esc(w.icon)} ${esc(w.chunk)}</div>
              <div class="seed-meta">${esc(w.lessonName)} · ${isOld ? '🔁 Ôn tập' : '✨ Từ mới'}</div>
            </div>
          </div>
          <span class="seed-go">Gieo →</span>
        </button>
      `;
    }).join('') : '<p class="empty-msg">Tất cả cụm từ hiện có đều đang trồng trên vườn rồi! Hãy thu hoạch hoặc thêm bài mới nhé.</p>';

    openModal(`🌱 Chọn hạt giống — Ô #${plot.plotId}`, `
      <div class="mg-header-bar">${slotTag}</div>
      <p class="mg-desc">Mỗi cụm từ là một hạt giống kỳ diệu. Hoàn thành ghép nghĩa để gieo xuống đất (+10 Xu & rơi 1 Mồi câu 🦐).</p>
      <div class="seed-list">${cardsHtml}</div>
    `);

    modalBody.querySelectorAll('.seed-card').forEach(btn => {
      btn.addEventListener('click', () => {
        const w = State().getWordById(btn.dataset.wordId);
        if (w) startSeedMatchGame(plot, w);
      });
    });
  }

  function startSeedMatchGame(plot, word) {
    const bank = State().getWordBank();
    const distractors = shuffle(bank.filter(w => w.id !== word.id)).slice(0, 3);
    const options = shuffle([word, ...distractors]);
    const crop = Data().CROP_DEFS[word.crop] || Data().CROP_DEFS.tomato;

    openModal(`🌱 Gieo hạt: ${crop.icon} ${crop.name}`, `
      <div class="mg-card-hero">
        <div class="mg-big-icon">${esc(word.icon)}</div>
        <div class="mg-word-title">${esc(word.chunk)}</div>
        <div class="mg-ipa">${esc(word.ipa || '')}</div>
        <button type="button" class="btn-tts" id="seed-tts-btn">🔊 Nghe phát âm</button>
      </div>
      <p class="mg-prompt">Chọn nghĩa tiếng Việt đúng của cụm từ trên để gieo hạt:</p>
      <div class="mg-options-grid">
        ${options.map((opt, idx) => `
          <button type="button" class="mg-opt-btn" data-correct="${opt.id === word.id ? '1' : '0'}" data-idx="${idx}">
            ${esc(opt.meaningVi)}
          </button>
        `).join('')}
      </div>
      <div id="seed-feedback"></div>
    `);

    Audio().speak(word.chunk);
    document.getElementById('seed-tts-btn').onclick = () => Audio().speak(word.chunk);
    const safeFail = createSafeFailController(word, 'seed-feedback');

    modalBody.querySelectorAll('.mg-opt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (safeFail.isLocked()) return;
        if (btn.dataset.correct === '1') {
          Audio().SFX.ding();
          plot.wordId = word.id;
          plot.lessonId = word.lessonId;
          plot.crop = word.crop || 'tomato';
          plot.stage = 1;
          plot.status = 'normal';
          plot.wrongCount = 0;
          plot.bossWinDays = [];
          plot.sunUsedStage = 0;
          plot.nextReviewAt = Date.now() + State().SRS_DELAYS[1];

          State().addCoins(10);
          State().addBait('normal', 1);
          const dqBonus = State().bumpDailyQuestProgress();
          showToast(`🌱 Đã gieo "${word.chunk}"! +10 Xu & +1 Mồi câu 🦐` + (dqBonus ? ' (+50 Xu Nhiệm vụ ngày!)' : ''), 'success');
          closeModal();
        } else {
          btn.classList.add('wrong-flash');
          setTimeout(() => btn.classList.remove('wrong-flash'), 450);
          safeFail.onWrong();
        }
      });
    });
  }

  // --- 1B. Mini-game 2: Tưới nước (Cloze ngữ cảnh, +15 Xu) ---
  function openWaterMiniGame(plot) {
    const word = State().getWordById(plot.wordId);
    if (!word) return closeModal();
    const cloze = word.cloze || {
      sentence: word.example.replace(new RegExp(word.chunk, 'i'), '___'),
      options: [word.chunk, 'make up an excuse', 'hand in homework', 'break the rules'],
      correctIndex: 0
    };
    const indexedOpts = shuffle(cloze.options.map((text, idx) => ({ text, isCorrect: idx === cloze.correctIndex })));

    openModal(`💧 Tưới nước — Ô #${plot.plotId}`, `
      <div class="mg-status-strip blue">
        <span>Cây đang khát nước! Điền cụm từ đúng vào ngữ cảnh để cây lớn thêm 1 nấc.</span>
      </div>
      <div class="mg-cloze-box">
        <div class="mg-cloze-icon">${esc(word.icon)}</div>
        <div class="mg-cloze-sentence">${esc(cloze.sentence).replace('___', '<span class="blank-pill">______</span>')}</div>
        <div class="mg-sub-hint">Gợi ý nghĩa: <strong>${esc(word.meaningVi)}</strong></div>
        <button type="button" class="btn-tts-sm" id="water-tts-btn">🔊 Nghe câu đầy đủ</button>
      </div>
      <div class="mg-options-grid">
        ${indexedOpts.map(o => `
          <button type="button" class="mg-opt-btn" data-correct="${o.isCorrect ? '1' : '0'}">
            ${esc(o.text)}
          </button>
        `).join('')}
      </div>
      <div id="water-feedback"></div>
    `);

    document.getElementById('water-tts-btn').onclick = () => Audio().speak(word.example);
    const safeFail = createSafeFailController(word, 'water-feedback');

    modalBody.querySelectorAll('.mg-opt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (safeFail.isLocked()) return;
        if (btn.dataset.correct === '1') {
          Audio().SFX.splash();
          plot.stage = Math.min(4, (plot.stage || 1) + 1);
          plot.status = 'normal';
          plot.sunUsedStage = 0;
          const nextDelay = State().SRS_DELAYS[plot.stage] || 0;
          plot.nextReviewAt = nextDelay ? (Date.now() + nextDelay) : Date.now();
          State().addCoins(15);
          const dqBonus = State().bumpDailyQuestProgress();
          const msg = plot.stage === 4
            ? `✨ Tưới xong! Cây "${word.chunk}" đã chín mọng — thu hoạch ngay thôi! (+15 Xu)`
            : `💧 Tưới thành công! Cây lớn lên cấp ${plot.stage}/4 (+15 Xu)`;
          showToast(msg + (dqBonus ? ' (+50 Xu Daily Quest!)' : ''), 'success');
          closeModal();
        } else {
          btn.classList.add('wrong-flash');
          setTimeout(() => btn.classList.remove('wrong-flash'), 450);
          safeFail.onWrong();
        }
      });
    });
  }

  // --- 1C. Mini-game 3: Bắt sâu & Diệt Boss Sâu Chúa (2 bước chống đoán bừa) ---
  function openPestMiniGame(plot) {
    const word = State().getWordById(plot.wordId);
    if (!word) return closeModal();
    const isBoss = plot.status === 'boss';
    const today = State().todayStr();
    const winDays = Array.isArray(plot.bossWinDays) ? plot.bossWinDays : [];
    const alreadyWonToday = isBoss && winDays.includes(today);

    const tiles = (Array.isArray(word.tiles) && word.tiles.length)
      ? word.tiles
      : word.chunk.split(/\s+/);
    const shuffledTiles = shuffle(tiles.map((t, i) => ({ id: i, text: t })));
    let picked = [];

    const renderStep1 = () => {
      const bossBanner = isBoss
        ? `<div class="mg-status-strip purple">
            <strong>👑 CÂY SÂU CHÚA (Sai ${plot.wrongCount} lần)!</strong>
            <div>Thắng ở <strong>2 ngày khác nhau</strong> để diệt tận gốc & nhận <strong>3× Xu (+90 Xu + Mồi vàng)</strong>.
            Tiến độ khiên: <strong>${winDays.length}/2 ngày</strong> ${alreadyWonToday ? '(Hôm nay đã đánh trúng 1 nhịp — quay lại ngày mai để dứt điểm!)' : ''}</div>
          </div>`
        : `<div class="mg-status-strip red">
            <strong>🐛 Bắt sâu 2 bước (+30 Xu & +1 Mồi câu)</strong>
            <div>Bước 1: Xếp các thẻ từ rời thành cụm đúng — Bước 2: Chọn dạng chia ngữ pháp chuẩn.</div>
          </div>`;

      openModal(isBoss ? `👑 Diệt Sâu Chúa — Ô #${plot.plotId}` : `🐛 Bắt sâu — Ô #${plot.plotId}`, `
        ${bossBanner}
        <div class="step-pill">Bước 1 / 2 · Ghép cụm từ gốc</div>
        <div class="mg-card-hero compact">
          <div class="mg-big-icon">${esc(word.icon)}</div>
          <div class="mg-vi-big">"${esc(word.meaningVi)}"</div>
          <button type="button" class="btn-tts-sm" id="pest-tts-btn">🔊 Nghe cụm từ gợi ý</button>
        </div>
        <div class="tile-answer-zone" id="tile-answer-zone">
          ${picked.length === 0 ? '<span class="placeholder">Chạm các thẻ bên dưới để xếp theo đúng thứ tự...</span>' : picked.map((t, i) => `
            <button type="button" class="word-tile picked" data-pidx="${i}">${esc(t.text)} ×</button>
          `).join('')}
        </div>
        <div class="tile-bank" id="tile-bank">
          ${shuffledTiles.map(t => {
            const used = picked.some(p => p.id === t.id);
            return `<button type="button" class="word-tile ${used ? 'used' : ''}" data-tid="${t.id}" ${used ? 'disabled' : ''}>${esc(t.text)}</button>`;
          }).join('')}
        </div>
        <div class="mg-action-row">
          <button type="button" class="btn-secondary" id="tile-clear-btn">↺ Xếp lại</button>
          <button type="button" class="btn-primary" id="tile-check-btn">Kiểm tra Bước 1 →</button>
        </div>
        <div id="pest-s1-feedback"></div>
      `);

      document.getElementById('pest-tts-btn').onclick = () => Audio().speak(word.chunk);
      modalBody.querySelectorAll('#tile-bank .word-tile').forEach(btn => {
        btn.addEventListener('click', () => {
          const tid = Number(btn.dataset.tid);
          const item = shuffledTiles.find(x => x.id === tid);
          if (item && !picked.some(p => p.id === tid)) {
            Audio().SFX.pop();
            picked.push(item);
            renderStep1();
          }
        });
      });
      modalBody.querySelectorAll('#tile-answer-zone .word-tile').forEach(btn => {
        btn.addEventListener('click', () => {
          const pidx = Number(btn.dataset.pidx);
          Audio().SFX.pop();
          picked.splice(pidx, 1);
          renderStep1();
        });
      });
      document.getElementById('tile-clear-btn').onclick = () => {
        picked = [];
        renderStep1();
      };
      document.getElementById('tile-check-btn').onclick = () => {
        const built = picked.map(p => p.text).join(' ').toLowerCase().trim();
        const target = tiles.join(' ').toLowerCase().trim();
        if (built === target) {
          Audio().SFX.ding();
          renderStep2(plot, word, isBoss);
        } else {
          Audio().SFX.error();
          const fb = document.getElementById('pest-s1-feedback');
          if (fb) {
            fb.innerHTML = `<div class="soft-feedback warn">🧩 Thứ tự chưa khớp lắm! Nghe lại loa hoặc nhớ gợi ý: bắt đầu bằng <strong>"${esc(tiles[0])}"</strong> nhé!</div>`;
          }
        }
      };
    };

    renderStep1();
  }

  function renderStep2(plot, word, isBoss) {
    const gr = word.grammar || {
      sentence: `Yesterday, Kevin ___ (${word.meaningVi}).`,
      options: [word.forms.past, word.forms.base, word.forms.s_es, word.forms.future],
      correctIndex: 0,
      explainVi: `Sử dụng đúng dạng ngữ pháp: ${word.forms.past}.`
    };
    const opts = shuffle(gr.options.map((text, idx) => ({ text, isCorrect: idx === gr.correctIndex })));

    openModal(isBoss ? `👑 Diệt Sâu Chúa — Bước 2/2` : `🐛 Bắt sâu — Bước 2/2`, `
      <div class="step-pill green">✅ Bước 1 chuẩn! → Bước 2 / 2 · Chọn dạng chia đúng theo ngữ cảnh</div>
      <div class="mg-cloze-box">
        <div class="mg-cloze-sentence">${esc(gr.sentence).replace('___', '<span class="blank-pill">______</span>')}</div>
        <div class="mg-sub-hint">Cụm gốc: <strong>${esc(word.chunk)}</strong> (${esc(word.meaningVi)})</div>
      </div>
      <div class="mg-options-grid">
        ${opts.map(o => `
          <button type="button" class="mg-opt-btn" data-correct="${o.isCorrect ? '1' : '0'}">
            ${esc(o.text)}
          </button>
        `).join('')}
      </div>
      <div id="pest-s2-feedback"></div>
    `);

    const safeFail = createSafeFailController(word, 'pest-s2-feedback');

    modalBody.querySelectorAll('.mg-opt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (safeFail.isLocked()) return;
        if (btn.dataset.correct === '1') {
          const today = State().todayStr();
          if (isBoss) {
            if (!Array.isArray(plot.bossWinDays)) plot.bossWinDays = [];
            if (!plot.bossWinDays.includes(today)) {
              plot.bossWinDays.push(today);
            }
            if (plot.bossWinDays.length >= 2) {
              Audio().SFX.fanfare();
              plot.status = 'normal';
              plot.wrongCount = 0;
              plot.bossWinDays = [];
              plot.stage = Math.min(4, Math.max(2, plot.stage + 1));
              plot.nextReviewAt = Date.now() + (State().SRS_DELAYS[plot.stage] || 0);
              State().addCoins(90);
              State().addBait('gold', 1);
              State().checkCrowActivation();
              State().bumpDailyQuestProgress();
              showToast(`🏆 HẠ GỤC SÂU CHÚA "${word.chunk}"! +90 Xu (3×) & +1 Mồi vàng!`, 'success');
            } else {
              Audio().SFX.ding();
              State().addCoins(30);
              State().saveState(true);
              showToast(`🛡️ Đã phá Khiên 1/2 của Sâu Chúa (+30 Xu)! Quay lại ngày mai để tiêu diệt hoàn toàn nhé!`, 'info');
            }
          } else {
            Audio().SFX.fanfare();
            plot.status = 'normal';
            plot.wrongCount = 0;
            plot.nextReviewAt = Date.now() + (State().SRS_DELAYS[plot.stage] || 0);
            State().addCoins(30);
            State().addBait('normal', 1);
            State().checkCrowActivation();
            const dqBonus = State().bumpDailyQuestProgress();
            showToast(`🐛 Đã bắt sạch sâu trên "${word.chunk}"! +30 Xu & +1 Mồi câu 🦐` + (dqBonus ? ' (+50 Xu Daily Quest!)' : ''), 'success');
          }
          closeModal();
        } else {
          btn.classList.add('wrong-flash');
          setTimeout(() => btn.classList.remove('wrong-flash'), 450);
          // Escalate to Boss if wrongCount hits 3!
          plot.wrongCount = (plot.wrongCount || 0) + 1;
          if (plot.wrongCount >= 3 && plot.status !== 'boss') {
            plot.status = 'boss';
            State().saveState(true);
            showToast(`👑 "${word.chunk}" đã biến thành Cây Sâu Chúa! Hạ nó để nhận 3× Xu nhé!`, 'warn');
          }
          safeFail.onWrong(gr.explainVi);
        }
      });
    });
  }

  // --- 1D. Mini-game 4: Nắng vàng (Micro tùy chọn + Fallback, giới hạn 1 lần/giai đoạn) ---
  function openGoldenSunMiniGame(plot) {
    const word = State().getWordById(plot.wordId);
    if (!word) return closeModal();
    const crop = Data().CROP_DEFS[plot.crop] || Data().CROP_DEFS.tomato;
    const remMs = Math.max(0, (plot.nextReviewAt || 0) - Date.now());
    const alreadySunned = Number(plot.sunUsedStage || 0) === Number(plot.stage || 0);
    let fallbackMode = !Audio().hasSpeechRecognition();
    let fallbackPicked = [];
    const tiles = (Array.isArray(word.tiles) && word.tiles.length) ? word.tiles : word.chunk.split(/\s+/);
    const shuffled = shuffle(tiles.map((t, i) => ({ id: i, text: t })));

    if (alreadySunned) {
      openModal(`☀️ Nắng vàng — ${crop.icon} Ô #${plot.plotId}`, `
        <div class="mg-status-strip gold">
          <strong>☀️ Đã chiếu Nắng vàng ở giai đoạn ${plot.stage}/4 rồi!</strong>
          <div>Mỗi giai đoạn phát triển chỉ được chiếu Nắng vàng <strong>1 lần</strong> để rút ngắn 50% thời gian chờ SRS.</div>
          <div style="margin-top:4px;">⏳ Thời gian chờ còn lại: <strong>${formatRemaining(remMs)}</strong></div>
        </div>
        <div class="mg-card-hero">
          <div class="mg-big-icon">${esc(word.icon)}</div>
          <div class="mg-word-title">${esc(word.chunk)}</div>
          <div class="mg-ipa">${esc(word.ipa || '')} — ${esc(word.meaningVi)}</div>
          <div class="mg-ex-line">"${esc(word.example)}"</div>
          <button type="button" class="btn-tts" id="sun-locked-tts">🔊 Nghe ôn lại</button>
        </div>
        <button type="button" class="btn-primary full" id="sun-locked-close">🌱 Quay lại chăm ô đất khác</button>
      `);
      document.getElementById('sun-locked-tts').onclick = () => Audio().speak(word.example || word.chunk);
      document.getElementById('sun-locked-close').onclick = () => closeModal();
      return;
    }

    const applyGoldenSunReward = (methodLabel) => {
      Audio().SFX.fanfare();
      const now = Date.now();
      const left = Math.max(0, (plot.nextReviewAt || now) - now);
      plot.sunUsedStage = plot.stage;
      if (left <= 30 * 60 * 1000) {
        plot.nextReviewAt = now - 1000;
        plot.status = 'thirsty';
      } else {
        plot.nextReviewAt = now + Math.floor(left * 0.5);
      }
      State().addCoins(5);
      State().saveState(true);
      showToast(`☀️ Nắng vàng thành công (${methodLabel})! Rút ngắn 50% thời gian lớn & +5 Xu!`, 'success');
      closeModal();
    };

    const renderSun = (statusMsg = '') => {
      const remNow = Math.max(0, (plot.nextReviewAt || 0) - Date.now());
      openModal(`☀️ Nắng vàng — ${crop.icon} Ô #${plot.plotId}`, `
        <div class="mg-status-strip gold">
          <strong>Cây đang lớn (Cấp ${plot.stage}/4)</strong> · Thời gian chờ còn: <strong>${formatRemaining(remNow)}</strong>
          <div>Đọc to cụm từ để chiếu Nắng vàng rút ngắn <strong>50%</strong> thời gian chờ (+5 Xu)!</div>
        </div>
        <div class="mg-card-hero">
          <div class="mg-big-icon">${esc(word.icon)}</div>
          <div class="mg-word-title">${esc(word.chunk)}</div>
          <div class="mg-ipa">${esc(word.ipa || '')} — ${esc(word.meaningVi)}</div>
          <div class="mg-ex-line">"${esc(word.example)}"</div>
          <button type="button" class="btn-tts" id="sun-tts-btn">🔊 Nghe mẫu trước</button>
        </div>

        ${statusMsg ? `<div class="soft-feedback info">${esc(statusMsg)}</div>` : ''}

        ${!fallbackMode ? `
          <div class="mic-panel">
            <button type="button" class="btn-mic-big" id="sun-mic-btn">🎙️ Bấm để đọc "${esc(word.chunk)}"</button>
            <button type="button" class="btn-link-fallback" id="sun-to-fallback">🧩 Đang ở nơi ồn / không có Micro? Chuyển chế độ ghép thẻ dự phòng</button>
          </div>
        ` : `
          <div class="fallback-panel">
            <div class="step-pill green">🧩 Chế độ dự phòng (Không cần Micro) — Nghe & ghép lại cụm từ</div>
            <div class="tile-answer-zone" id="sun-fb-zone">
              ${fallbackPicked.length === 0 ? '<span class="placeholder">Chạm thẻ bên dưới để ghép cụm từ...</span>' : fallbackPicked.map((t, i) => `
                <button type="button" class="word-tile picked" data-pidx="${i}">${esc(t.text)} ×</button>
              `).join('')}
            </div>
            <div class="tile-bank" id="sun-fb-bank">
              ${shuffled.map(t => {
                const used = fallbackPicked.some(p => p.id === t.id);
                return `<button type="button" class="word-tile ${used ? 'used' : ''}" data-tid="${t.id}" ${used ? 'disabled' : ''}>${esc(t.text)}</button>`;
              }).join('')}
            </div>
            <div class="mg-action-row">
              <button type="button" class="btn-secondary" id="sun-fb-reset">↺ Xếp lại</button>
              <button type="button" class="btn-primary" id="sun-fb-check">☀️ Chiếu Nắng Vàng!</button>
            </div>
            ${Audio().hasSpeechRecognition() ? '<button type="button" class="btn-link-fallback" id="sun-to-mic">🎙️ Quay lại thử dùng Micro</button>' : ''}
          </div>
        `}
      `);

      document.getElementById('sun-tts-btn').onclick = () => Audio().speak(word.chunk);

      if (!fallbackMode) {
        const micBtn = document.getElementById('sun-mic-btn');
        micBtn.onclick = () => {
          micBtn.disabled = true;
          micBtn.textContent = '🎧 Đang nghe bạn nói...';
          activeSpeechRec = Audio().listenOnce({
            targetText: word.chunk,
            onStart: () => {
              micBtn.classList.add('recording');
              micBtn.textContent = `🔴 Đang thu âm... Hãy đọc "${word.chunk}"`;
            },
            onResult: ({ transcript, passed }) => {
              activeSpeechRec = null;
              if (passed) {
                applyGoldenSunReward(`Đọc: "${transcript}"`);
              } else {
                Audio().SFX.error();
                renderSun(`Nghe được "${transcript}". Chưa rõ lắm — bạn thử đọc lại hoặc dùng chế độ ghép thẻ dự phòng nhé!`);
              }
            },
            onFallbackNeeded: (msg) => {
              activeSpeechRec = null;
              fallbackMode = true;
              renderSun(msg);
            }
          });
        };
        document.getElementById('sun-to-fallback').onclick = () => {
          fallbackMode = true;
          renderSun('Đã bật chế độ ghép thẻ dự phòng — hoạt động mượt không cần Micro!');
        };
      } else {
        modalBody.querySelectorAll('#sun-fb-bank .word-tile').forEach(btn => {
          btn.onclick = () => {
            const item = shuffled.find(x => x.id === Number(btn.dataset.tid));
            if (item && !fallbackPicked.some(p => p.id === item.id)) {
              Audio().SFX.pop();
              fallbackPicked.push(item);
              renderSun();
            }
          };
        });
        modalBody.querySelectorAll('#sun-fb-zone .word-tile').forEach(btn => {
          btn.onclick = () => {
            Audio().SFX.pop();
            fallbackPicked.splice(Number(btn.dataset.pidx), 1);
            renderSun();
          };
        });
        document.getElementById('sun-fb-reset').onclick = () => { fallbackPicked = []; renderSun(); };
        document.getElementById('sun-fb-check').onclick = () => {
          const built = fallbackPicked.map(p => p.text).join(' ').toLowerCase().trim();
          if (built === tiles.join(' ').toLowerCase().trim()) {
            applyGoldenSunReward('Ghép thẻ dự phòng');
          } else {
            Audio().SFX.error();
            renderSun(`Chưa khớp thứ tự! Gợi ý bắt đầu bằng "${tiles[0]}".`);
          }
        };
        const backMic = document.getElementById('sun-to-mic');
        if (backMic) backMic.onclick = () => { fallbackMode = false; renderSun(); };
      }
    };

    renderSun(remMs <= 0 ? 'Cây đã đủ thời gian, chiếu nắng xong sẽ sẵn sàng tưới ngay!' : '');
  }

  // --- 1E. Thu hoạch (Stage 4 -> Kho + Sổ Tay Giống Cây + Chống cày Xu lặp trong ngày) ---
  function openHarvestModal(plot) {
    const s = State().getState();
    const word = State().getWordById(plot.wordId);
    if (!word) return closeModal();
    const crop = Data().CROP_DEFS[plot.crop] || Data().CROP_DEFS.tomato;
    const alreadyHarvestedToday = (s.player.dailyStats.harvestedWordsToday || []).includes(word.id);

    openModal(`✨ Thu hoạch — Ô #${plot.plotId}`, `
      <div class="mg-card-hero harvest">
        <div class="mg-big-icon">${crop.icon}</div>
        <div class="mg-word-title">${esc(word.chunk)}</div>
        <div class="mg-vi-big">${esc(word.meaningVi)}</div>
        <div class="mg-ex-line">"${esc(word.example)}"</div>
        <button type="button" class="btn-tts-sm" id="harv-tts-btn">🔊 Nghe lại 1 lần để nhớ lâu</button>
      </div>
      <div class="reward-preview">
        <div>🎁 <strong>+1 ${crop.icon} ${crop.name}</strong> vào Nhà Kho</div>
        <div>🌿 <strong>+1 Cỏ tươi</strong> cho Chuồng Bò</div>
        <div>💰 <strong>${alreadyHarvestedToday ? '+0 Xu (đã nhận Xu thưởng của từ này hôm nay)' : '+25 Xu Vàng'}</strong></div>
        <div>📖 Lưu vào <strong>Sổ Tay Giống Cây</strong> (hẹn ôn nền sau 14 ngày)</div>
      </div>
      <button type="button" class="btn-primary full" id="confirm-harvest-btn">✨ Thu hoạch ngay!</button>
    `);

    Audio().speak(word.chunk);
    document.getElementById('harv-tts-btn').onclick = () => Audio().speak(word.example);
    document.getElementById('confirm-harvest-btn').onclick = () => {
      Audio().SFX.fanfare();
      State().addInventory(crop.id, 1);
      State().addInventory('grass', 1);
      if (!alreadyHarvestedToday) {
        State().addCoins(25);
        s.player.dailyStats.harvestedWordsToday.push(word.id);
      }

      // Add or update Seed Album with 14/30-day background SRS
      const existing = s.seedAlbum.find(a => a.wordId === word.id);
      const now = Date.now();
      if (existing) {
        existing.harvestedCount = (existing.harvestedCount || 1) + 1;
        existing.lastHarvestedAt = now;
        existing.nextReviewAt = now + 30 * 86400 * 1000;
      } else {
        s.seedAlbum.push({
          wordId: word.id,
          harvestedCount: 1,
          lastHarvestedAt: now,
          nextReviewAt: now + 14 * 86400 * 1000
        });
      }

      // Free the plot!
      plot.wordId = null;
      plot.lessonId = null;
      plot.crop = null;
      plot.stage = 0;
      plot.status = 'normal';
      plot.wrongCount = 0;
      plot.bossWinDays = [];
      plot.sunUsedStage = 0;
      plot.nextReviewAt = 0;

      State().checkCrowActivation();
      const dqBonus = State().bumpDailyQuestProgress();
      showToast(`✨ Thu hoạch ${crop.icon} ${crop.name} thành công!` + (alreadyHarvestedToday ? '' : ' +25 Xu') + (dqBonus ? ' (+50 Xu Daily Quest!)' : ''), 'success');
      closeModal();
    };
  }

  /* ==========================================================================
   * 2. CÂY KHẾ (Streak, Hái Khế hằng ngày & Con Quạ Túi Ba Gang 3 câu)
   * ========================================================================== */
  function openStarfruitModal() {
    const s = State().getState();
    const tree = s.starfruitTree;
    const streak = s.player.streakDays || 1;
    const stageText = streak >= 5 ? '🌳 Trĩu quả Khế Vàng (Cấp 3)' : (streak >= 3 ? '🌸 Ra hoa tím rực rỡ (Cấp 2)' : '🌱 Cây Khế non (Cấp 1)');
    const pestsLeft = s.plots.filter(p => p.stage > 0 && (p.status === 'pest' || p.status === 'boss')).length;

    openModal('🌳 Cây Khế Thần & Con Quạ', `
      <div class="mg-card-hero gold">
        <div class="mg-big-icon">🌳⭐</div>
        <div class="mg-word-title">Streak hiện tại: 🔥 ${streak} ngày</div>
        <div class="mg-ipa">${stageText} · Bảo vệ Streak: ☂️ ${s.player.streakFreezeCount || 0}</div>
      </div>

      <div class="starfruit-actions">
        <div class="sf-box">
          <div class="sf-box-title">⭐ Hái Khế Hằng Ngày (${tree.fruitsReady || 0} quả sẵn sàng)</div>
          <p class="mg-desc">Trả lời 1 câu ôn tập tổng hợp nhanh để hái Khế Vàng (+1⭐ & +25 Xu).</p>
          <button type="button" class="btn-primary full" id="btn-harvest-starfruit" ${(tree.fruitsReady || 0) <= 0 ? 'disabled' : ''}>
            ${(tree.fruitsReady || 0) > 0 ? '⭐ Hái 1 quả Khế Vàng' : '⏳ Hết quả hôm nay — quay lại ngày mai nhé!'}
          </button>
        </div>

        <div class="sf-box crow ${tree.crowEventActive ? 'active' : ''}">
          <div class="sf-box-title">🐦 Sự kiện: Con Quạ & Túi Ba Gang</div>
          <p class="mg-desc">
            ${tree.crowEventActive
              ? 'Con Quạ đang đậu trên cành! Vượt qua <strong>3 câu trộn kỹ năng</strong> (Từ mới + Từ cũ + Nghe/Chia thì) để nổ <strong>+120 Xu + 2 Mồi vàng + Phụ kiện hiếm</strong>! Thua không mất gì, Quạ sẽ đợi bạn thử lại.'
              : `Giữ Streak ≥ 5 ngày hoặc dọn sạch sâu trong vườn (còn ${pestsLeft} cây sâu) để gọi Con Quạ bay về!`}
          </p>
          <button type="button" class="btn-gold full" id="btn-crow-event" ${tree.crowEventActive ? '' : 'disabled'}>
            ${tree.crowEventActive ? '🐦 Thử thách Túi Ba Gang (3 câu)' : '🔒 Chưa kích hoạt Con Quạ'}
          </button>
        </div>
      </div>
    `);

    const sfBtn = document.getElementById('btn-harvest-starfruit');
    if (sfBtn) sfBtn.onclick = () => startDailyStarfruitQuiz();
    const crowBtn = document.getElementById('btn-crow-event');
    if (crowBtn) crowBtn.onclick = () => startCrowChallenge();
  }

  function startDailyStarfruitQuiz() {
    const bank = State().getWordBank();
    const word = bank[Math.floor(Math.random() * bank.length)];
    const distractors = shuffle(bank.filter(w => w.id !== word.id)).slice(0, 3);
    const opts = shuffle([word, ...distractors]);

    openModal('⭐ Hái Khế Vàng — Kiểm tra nhanh', `
      <div class="mg-card-hero">
        <div class="mg-big-icon">${esc(word.icon)}</div>
        <div class="mg-word-title">Nghe và chọn cụm từ phù hợp!</div>
        <button type="button" class="btn-tts" id="sf-tts">🔊 Nghe câu ví dụ</button>
        <div class="mg-sub-hint">Nghĩa tiếng Việt: <strong>${esc(word.meaningVi)}</strong></div>
      </div>
      <div class="mg-options-grid">
        ${opts.map(o => `<button type="button" class="mg-opt-btn" data-correct="${o.id === word.id ? '1' : '0'}">${esc(o.chunk)}</button>`).join('')}
      </div>
      <div id="sf-feedback"></div>
    `);

    Audio().speak(word.example);
    document.getElementById('sf-tts').onclick = () => Audio().speak(word.example);
    const safeFail = createSafeFailController(word, 'sf-feedback');

    modalBody.querySelectorAll('.mg-opt-btn').forEach(btn => {
      btn.onclick = () => {
        if (safeFail.isLocked()) return;
        if (btn.dataset.correct === '1') {
          Audio().SFX.fanfare();
          const s = State().getState();
          s.starfruitTree.fruitsReady = Math.max(0, (s.starfruitTree.fruitsReady || 1) - 1);
          s.starfruitTree.lastHarvestAt = Date.now();
          State().addInventory('starfruit', 1);
          State().addCoins(25);
          showToast('⭐ Hái được 1 Khế Vàng & +25 Xu!', 'success');
          closeModal();
        } else {
          btn.classList.add('wrong-flash');
          setTimeout(() => btn.classList.remove('wrong-flash'), 450);
          safeFail.onWrong();
        }
      };
    });
  }

  function startCrowChallenge() {
    const s = State().getState();
    const bank = State().getWordBank();
    const weakPlots = s.plots.filter(p => p.stage > 0 && (p.status === 'pest' || p.status === 'boss'));
    const weakWord = weakPlots.length ? State().getWordById(weakPlots[0].wordId) : bank[5];
    const others = shuffle(bank.filter(w => w.id !== weakWord.id));
    const q1Word = others[0] || bank[0];
    const q3Word = others[1] || bank[2];

    const questions = [
      {
        badge: 'Câu 1 / 3 · Từ vựng mới',
        word: q1Word,
        prompt: `Chọn nghĩa tiếng Việt của cụm "${q1Word.chunk}":`,
        speakText: q1Word.chunk,
        options: shuffle([q1Word, ...shuffle(bank.filter(w => w.id !== q1Word.id)).slice(0, 3)]).map(x => ({
          label: x.meaningVi,
          correct: x.id === q1Word.id
        }))
      },
      {
        badge: 'Câu 2 / 3 · Ôn từ sai cũ (Cloze)',
        word: weakWord,
        prompt: weakWord.cloze.sentence,
        speakText: weakWord.example,
        options: shuffle(weakWord.cloze.options.map((txt, idx) => ({
          label: txt,
          correct: idx === weakWord.cloze.correctIndex
        })))
      },
      {
        badge: 'Câu 3 / 3 · Nghe & Chia thì chuẩn',
        word: q3Word,
        prompt: q3Word.grammar.sentence,
        speakText: q3Word.grammar.sentence.replace('___', q3Word.grammar.options[q3Word.grammar.correctIndex]),
        options: shuffle(q3Word.grammar.options.map((txt, idx) => ({
          label: txt,
          correct: idx === q3Word.grammar.correctIndex
        })))
      }
    ];

    let step = 0;
    let mistakes = 0;

    const renderQ = () => {
      const q = questions[step];
      openModal(`🐦 Con Quạ & Túi Ba Gang (${step + 1}/3)`, `
        <div class="step-pill gold">${esc(q.badge)}</div>
        <div class="mg-cloze-box">
          <div class="mg-cloze-icon">${esc(q.word.icon)}</div>
          <div class="mg-cloze-sentence">${esc(q.prompt).replace('___', '<span class="blank-pill">______</span>')}</div>
          <button type="button" class="btn-tts-sm" id="crow-tts">🔊 Nghe âm thanh</button>
        </div>
        <div class="mg-options-grid">
          ${q.options.map(o => `<button type="button" class="mg-opt-btn" data-correct="${o.correct ? '1' : '0'}">${esc(o.label)}</button>`).join('')}
        </div>
        <div id="crow-feedback"></div>
      `);

      Audio().speak(q.speakText);
      document.getElementById('crow-tts').onclick = () => Audio().speak(q.speakText);

      modalBody.querySelectorAll('.mg-opt-btn').forEach(btn => {
        btn.onclick = () => {
          if (btn.dataset.correct === '1') {
            Audio().SFX.ding();
            step++;
            if (step >= questions.length) {
              finishCrowWin();
            } else {
              renderQ();
            }
          } else {
            Audio().SFX.error();
            mistakes++;
            const fb = document.getElementById('crow-feedback');
            if (mistakes >= 2) {
              fb.innerHTML = `
                <div class="tprs-hint-card">
                  <div class="tprs-hint-head"><span>🐦 Quạ vẫn đợi bạn trên cành!</span></div>
                  <p>Không sao đâu — bạn không mất Xu hay thành quả nào cả! Hãy xem lại cụm <strong>${esc(q.word.chunk)}</strong> (${esc(q.word.meaningVi)}) rồi thử lại nhé.</p>
                  <button type="button" class="btn-primary" id="crow-retry-btn">🔄 Thử lại ngay</button>
                </div>
              `;
              document.getElementById('crow-retry-btn').onclick = () => startCrowChallenge();
              modalBody.querySelectorAll('.mg-opt-btn').forEach(b => { b.disabled = true; });
            } else {
              btn.classList.add('wrong-flash');
              fb.innerHTML = `<div class="soft-feedback warn">🐦 Quạ kêu "Quạ quạ!" — còn 1 cơ hội cho lượt này, nghe lại loa và chọn kỹ nhé!</div>`;
            }
          }
        };
      });
    };

    renderQ();
  }

  function finishCrowWin() {
    Audio().SFX.fanfare();
    const s = State().getState();
    s.starfruitTree.crowEventActive = false;
    State().addCoins(120);
    State().addBait('gold', 2);

    // Unlock a rare item if not yet owned
    const rarePool = ['scarf_gold', 'wizard_hat'];
    let rareText = '';
    const unlocked = s.world.player.unlockedItems || [];
    const nextRare = rarePool.find(id => !unlocked.includes(id));
    if (nextRare) {
      unlocked.push(nextRare);
      const item = Data().SHOP_ITEMS.find(x => x.id === nextRare);
      rareText = `<div>🎁 Mở khóa phụ kiện hiếm: <strong>${item.icon} ${item.name}</strong> (vào Shop đeo ngay!)</div>`;
    }
    State().saveState(true);

    openModal('🏆 Túi Ba Gang Đầy Ắp!', `
      <div class="mg-card-hero harvest">
        <div class="mg-big-icon">🐦💰✨</div>
        <div class="mg-word-title">Chúc mừng bạn đã thắng Con Quạ!</div>
        <div class="reward-preview">
          <div>💰 <strong>+120 Xu Vàng</strong></div>
          <div>🦐 <strong>+2 Mồi Vàng</strong> (dùng câu Cá Koi ở Ao)</div>
          ${rareText}
        </div>
        <button type="button" class="btn-primary full" id="crow-done-btn">Tuyệt vời! Quay lại làng</button>
      </div>
    `);
    document.getElementById('crow-done-btn').onclick = () => closeModal();
  }

  /* ==========================================================================
   * 3. NHÀ KHO (3 Tab: Nông sản & Đồ câu | Bảng Đơn Hàng | Tủ Từ Vựng Sống)
   * ========================================================================== */
  function openWarehouseModal(initialTab = 'inv', initialVocabSub = 'crops') {
    let tab = initialTab;
    let vocabSub = initialVocabSub;

    const render = () => {
      const s = State().getState();
      const items = Data().ITEM_DEFS;
      const bank = State().getWordBank();
      const crops = Data().CROP_DEFS;
      const fishDefs = Data().FISH_DEFS || {};

      let content = '';
      if (tab === 'inv') {
        const entries = Object.keys(s.inventory).filter(k => (s.inventory[k] || 0) > 0 && items[k]);
        content = `
          <div class="bait-strip">
            <span>🦐 Mồi thường: <strong>${s.player.bait.normal || 0}</strong></span>
            <span>✨ Mồi vàng: <strong>${s.player.bait.gold || 0}</strong></span>
            <span>☂️ Bảo vệ Streak: <strong>${s.player.streakFreezeCount || 0}</strong></span>
          </div>
          <div class="inv-grid">
            ${entries.length ? entries.map(k => {
              const def = items[k];
              const qty = s.inventory[k];
              return `
                <div class="inv-card">
                  <div class="inv-icon">${def.icon}</div>
                  <div class="inv-name">${esc(def.name)} <strong>×${qty}</strong></div>
                  <div class="inv-price">Giá bán: ${def.sellPrice} Xu/cái</div>
                  <div class="inv-btns">
                    ${k === 'grass' ? '<button type="button" class="btn-sm primary" id="inv-go-cow">🐄 Dùng cho Bò ăn</button>' : ''}
                    <button type="button" class="btn-sm" data-sell="${k}" data-qty="1">Bán 1</button>
                    ${qty > 1 ? `<button type="button" class="btn-sm gold" data-sell="${k}" data-qty="${qty}">Bán hết (+${qty * def.sellPrice})</button>` : ''}
                  </div>
                </div>
              `;
            }).join('') : '<p class="empty-msg">Nhà kho đang trống — hãy thu hoạch cây, vắt sữa bò hoặc câu cá nhé!</p>'}
          </div>
        `;
      } else if (tab === 'orders') {
        content = `
          <div class="order-list">
            ${(s.orders || []).map(ord => {
              const reqKeys = Object.keys(ord.req || {});
              const canFulfill = !ord.done && reqKeys.every(k => (s.inventory[k] || 0) >= ord.req[k]);
              return `
                <div class="order-card ${ord.done ? 'done' : ''}">
                  <div class="order-head">
                    <strong>${ord.type === 'weekly' ? '🌟' : '📋'} ${esc(ord.title)}</strong>
                    <span class="pill ${ord.type === 'weekly' ? 'purple' : 'blue'}">${ord.type === 'weekly' ? 'Đơn Tuần' : 'Đơn Ngày'}</span>
                  </div>
                  <div class="order-reqs">
                    ${reqKeys.map(k => {
                      const def = items[k] || { icon: '📦', name: k };
                      const have = s.inventory[k] || 0;
                      const need = ord.req[k];
                      return `<span class="req-chip ${have >= need ? 'ok' : 'low'}">${def.icon} ${esc(def.name)}: ${have}/${need}</span>`;
                    }).join('')}
                  </div>
                  <div class="order-foot">
                    <span>Thưởng: <strong>+${ord.rewardCoins} Xu</strong> & <strong>+${ord.rewardBait} Mồi</strong></span>
                    <button type="button" class="btn-sm ${canFulfill ? 'primary' : ''}" data-order-id="${ord.id}" ${canFulfill ? '' : 'disabled'}>
                      ${ord.done ? '✅ Đã giao' : (canFulfill ? '🚚 Giao đơn ngay' : 'Chưa đủ hàng')}
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      } else {
        // Tab 3: Tủ Từ Vựng Sống (3 ngăn: 🍅 Rau quả | 🥛 Bình Sữa | 🐟 Cá)
        const albumMap = new Map((s.seedAlbum || []).map(a => [a.wordId, a]));
        const grMap = new Map((s.grammarNotebook || []).map(g => [g.id, g]));
        const pondFish = (s.pond && s.pond.fish) || [];
        let subHtml = '';

        if (vocabSub === 'crops') {
          subHtml = bank.map(w => {
            const c = crops[w.crop] || crops.tomato;
            const rec = albumMap.get(w.id);
            const onPlot = s.plots.find(p => p.wordId === w.id && p.stage > 0);
            const badge = rec ? `✅ Đã thu ×${rec.harvestedCount}` : (onPlot ? `🌱 Đang ở Ô #${onPlot.plotId}` : '🌰 Hạt giống');
            return `
              <div class="vocab-row">
                <div class="vocab-info">
                  <div class="vocab-title">${c.icon} <strong>${esc(w.chunk)}</strong> <small>${esc(w.ipa || '')}</small></div>
                  <div class="vocab-vi">${esc(w.meaningVi)} · <span class="vocab-tag">${badge}</span></div>
                  <div class="vocab-ex">"${esc(w.example)}"</div>
                </div>
                <button type="button" class="btn-tts-icon" data-speak="${esc(w.chunk)}" aria-label="Nghe ${esc(w.chunk)}">🔊</button>
              </div>
            `;
          }).join('');
        } else if (vocabSub === 'milk') {
          const grPool = Data().COW_GRAMMAR_POOL || [];
          subHtml = grPool.map(g => {
            const rec = grMap.get(g.id);
            return `
              <div class="vocab-row">
                <div class="vocab-info">
                  <div class="vocab-title">🥛 <strong>${esc(g.tag)}</strong> <span class="pill ${rec ? 'green' : 'gold'}">${rec ? `Đã vắt ×${rec.count}` : 'Chưa vắt'}</span></div>
                  <div class="vocab-vi">${esc(g.explainVi)}</div>
                  <div class="vocab-ex">"${esc(g.example)}"</div>
                </div>
                <button type="button" class="btn-tts-icon" data-speak="${esc(g.example)}" aria-label="Nghe câu mẫu">🔊</button>
              </div>
            `;
          }).join('');
        } else {
          const now = Date.now();
          subHtml = pondFish.length ? pondFish.map(f => {
            const def = fishDefs[f.species] || { icon: '🐟', name: f.species };
            const w = State().getWordById(f.wordId);
            const isDue = f.nextReviewAt && now >= f.nextReviewAt;
            return `
              <div class="vocab-row">
                <div class="vocab-info">
                  <div class="vocab-title">${def.icon} <strong>${esc(w ? w.chunk : f.wordId)}</strong> <span class="pill ${isDue ? 'gold' : 'blue'}">${esc(def.name)} Lv.${f.level}</span></div>
                  <div class="vocab-vi">${esc(w ? w.meaningVi : '')} · <span class="vocab-tag">${isDue ? '💬 Đến hạn cho ăn SRS!' : '🌊 Đang bơi trong Ao'}</span></div>
                  <div class="vocab-ex">"${esc(w ? w.example : '')}"</div>
                </div>
                <button type="button" class="btn-tts-icon" data-speak="${esc(w ? w.example : '')}" aria-label="Nghe câu mẫu">🔊</button>
              </div>
            `;
          }).join('') : '<p class="empty-msg">Chưa có cá thả nuôi trong Ao — hãy ra Cầu Gỗ câu cá và thả xuống Ao để ôn từ khó dài hạn!</p>';
        }

        content = `
          <div class="subtab-bar">
            <button type="button" class="subtab-btn ${vocabSub === 'crops' ? 'active' : ''}" data-vsub="crops">🍅 Rau quả (${bank.length})</button>
            <button type="button" class="subtab-btn ${vocabSub === 'milk' ? 'active' : ''}" data-vsub="milk">🥛 Bình Sữa (${(s.grammarNotebook || []).length})</button>
            <button type="button" class="subtab-btn ${vocabSub === 'fish' ? 'active' : ''}" data-vsub="fish">🐟 Cá dài hạn (${pondFish.length})</button>
          </div>
          <div class="vocab-list">${subHtml}</div>
        `;
      }

      openModal('📦 Nhà Kho & Tủ Từ Vựng Sống', `
        <div class="tab-bar">
          <button type="button" class="tab-btn ${tab === 'inv' ? 'active' : ''}" data-tab="inv">🧺 Nông sản</button>
          <button type="button" class="tab-btn ${tab === 'orders' ? 'active' : ''}" data-tab="orders">📋 Đơn hàng</button>
          <button type="button" class="tab-btn ${tab === 'vocab' ? 'active' : ''}" data-tab="vocab">📚 Tủ Từ Vựng</button>
        </div>
        ${content}
      `);

      modalBody.querySelectorAll('.tab-btn').forEach(b => {
        b.onclick = () => { tab = b.dataset.tab; render(); };
      });
      modalBody.querySelectorAll('[data-vsub]').forEach(b => {
        b.onclick = () => { vocabSub = b.dataset.vsub; render(); };
      });
      const goCow = document.getElementById('inv-go-cow');
      if (goCow) goCow.onclick = () => {
        if (global.EduHubFarmAnimals) global.EduHubFarmAnimals.openCowPenModal();
      };
      modalBody.querySelectorAll('[data-sell]').forEach(b => {
        b.onclick = () => {
          const itemId = b.dataset.sell;
          const qty = Number(b.dataset.qty);
          const def = items[itemId];
          if (!def || (s.inventory[itemId] || 0) < qty) return;
          Audio().SFX.ding();
          State().addInventory(itemId, -qty);
          State().addCoins(qty * def.sellPrice);
          showToast(`💰 Đã bán ${qty} ${def.name} nhận +${qty * def.sellPrice} Xu!`, 'success');
          render();
        };
      });
      modalBody.querySelectorAll('[data-order-id]').forEach(b => {
        b.onclick = () => {
          const ord = (s.orders || []).find(o => o.id === b.dataset.orderId);
          if (!ord || ord.done) return;
          const reqKeys = Object.keys(ord.req || {});
          if (!reqKeys.every(k => (s.inventory[k] || 0) >= ord.req[k])) return;
          Audio().SFX.fanfare();
          reqKeys.forEach(k => State().addInventory(k, -ord.req[k]));
          ord.done = true;
          State().addCoins(ord.rewardCoins);
          State().addBait('gold', ord.rewardBait);
          State().saveState(true);
          showToast(`🚚 Giao đơn "${ord.title}" thành công! +${ord.rewardCoins} Xu & +${ord.rewardBait} Mồi vàng!`, 'success');
          render();
        };
      });
      modalBody.querySelectorAll('[data-speak]').forEach(b => {
        b.onclick = () => Audio().speak(b.dataset.speak);
      });
    };

    render();
  }

  /* ==========================================================================
   * 4. SHOP AVATAR & VƯỜN (Đồng bộ trực tiếp với 5 lớp Avatar & Pet trên Canvas)
   * ========================================================================== */
  function openShopModal() {
    let filter = 'all';

    const render = () => {
      const s = State().getState();
      const av = s.world.player.avatar;
      const unlocked = s.world.player.unlockedItems || [];
      const items = Data().SHOP_ITEMS.filter(it => filter === 'all' || it.slot === filter);

      openModal(`🛍️ Shop Avatar & Vườn (💰 ${s.player.coins} Xu)`, `
        <div class="tab-bar scroll-x">
          <button type="button" class="tab-btn ${filter === 'all' ? 'active' : ''}" data-f="all">Tất cả</button>
          <button type="button" class="tab-btn ${filter === 'hat' ? 'active' : ''}" data-f="hat">👒 Nón</button>
          <button type="button" class="tab-btn ${filter === 'outfit' ? 'active' : ''}" data-f="outfit">👕 Áo</button>
          <button type="button" class="tab-btn ${filter === 'acc' ? 'active' : ''}" data-f="acc">🕶️ Phụ kiện</button>
          <button type="button" class="tab-btn ${filter === 'pet' ? 'active' : ''}" data-f="pet">🐱 Pet</button>
          <button type="button" class="tab-btn ${filter === 'decor' ? 'active' : ''}" data-f="decor">🏮 Vườn</button>
          <button type="button" class="tab-btn ${filter === 'consumable' ? 'active' : ''}" data-f="consumable">☂️ Streak</button>
        </div>
        <div class="shop-grid">
          ${items.map(it => {
            const isConsumable = it.slot === 'consumable';
            const owned = !isConsumable && unlocked.includes(it.id);
            let equipped = false;
            if (it.slot === 'decor') equipped = (av.decor || []).includes(it.id);
            else if (!isConsumable) equipped = av[it.slot] === it.id;
            const canBuy = s.player.coins >= it.price;

            let btnLabel = `Mua ${it.price} Xu`;
            let btnClass = canBuy ? 'btn-primary' : 'btn-secondary';
            if (isConsumable) btnLabel = `Mua ☂️ (${it.price} Xu)`;
            else if (equipped) { btnLabel = it.slot === 'decor' ? '✅ Đang bày (Gỡ)' : '✅ Đang mặc'; btnClass = 'btn-owned'; }
            else if (owned) { btnLabel = it.slot === 'decor' ? '✨ Bày ra vườn' : '👕 Mặc ngay'; btnClass = 'btn-gold'; }

            return `
              <div class="shop-card ${equipped ? 'equipped' : ''}">
                <div class="shop-icon">${it.icon}</div>
                <div class="shop-name">${esc(it.name)} ${it.rare ? '<span class="pill purple">Hiếm</span>' : ''}</div>
                <div class="shop-desc">${esc(it.desc)}</div>
                <button type="button" class="${btnClass} full" data-shop-id="${it.id}" ${(!owned && !canBuy) ? 'disabled' : ''}>
                  ${btnLabel}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `);

      modalBody.querySelectorAll('[data-f]').forEach(b => {
        b.onclick = () => { filter = b.dataset.f; render(); };
      });
      modalBody.querySelectorAll('[data-shop-id]').forEach(b => {
        b.onclick = () => {
          const it = Data().SHOP_ITEMS.find(x => x.id === b.dataset.shopId);
          if (!it) return;
          if (it.slot === 'consumable') {
            if (s.player.coins < it.price) return;
            Audio().SFX.ding();
            State().addCoins(-it.price);
            s.player.streakFreezeCount = (s.player.streakFreezeCount || 0) + 1;
            State().saveState(true);
            showToast(`☂️ Đã mua 1 Ô dù bảo vệ Streak! Hiện có ${s.player.streakFreezeCount} cái.`, 'success');
            render();
            return;
          }

          if (!unlocked.includes(it.id)) {
            if (s.player.coins < it.price) return;
            Audio().SFX.fanfare();
            State().addCoins(-it.price);
            unlocked.push(it.id);
            showToast(`🛍️ Đã mua ${it.icon} ${it.name}!`, 'success');
          } else {
            Audio().SFX.pop();
          }

          if (it.slot === 'decor') {
            if (!Array.isArray(av.decor)) av.decor = [];
            const idx = av.decor.indexOf(it.id);
            if (idx >= 0) av.decor.splice(idx, 1);
            else av.decor.push(it.id);
          } else {
            av[it.slot] = it.id;
          }
          State().saveState(true);
          render();
        };
      });
    };

    render();
  }

  /* ==========================================================================
   * 5. SỔ TAY GIỐNG CÂY, NPC KEVIN, NPC GIÁO VIÊN, SPARKLE PICKUPS & SETTINGS
   * ========================================================================== */
  function openNotebookModal() {
    openWarehouseModal('vocab');
  }

  function openKevinModal() {
    const s = State().getState();
    const pests = s.plots.filter(p => p.stage > 0 && (p.status === 'pest' || p.status === 'boss')).length;
    const thirsty = s.plots.filter(p => p.stage > 0 && p.status === 'thirsty').length;
    const done = s.player.dailyStats.questsCompleted || 0;
    const rewarded = s.player.dailyStats.dailyQuestRewarded;

    openModal('💬 NPC Kevin — Bạn đồng hành TPRS', `
      <div class="mg-card-hero">
        <div class="mg-big-icon">🧑‍🎓</div>
        <div class="mg-word-title">"Hey ${esc(s.player.name)}! Hôm nay vườn của tụi mình thế nào rồi?"</div>
        <p class="mg-desc">
          ${pests > 0
            ? `Vườn đang có <strong>${pests} cây bị sâu 🐛</strong> — bắt sâu xong sẽ được +30 Xu (hoặc 90 Xu nếu là Sâu Chúa) và rơi thêm mồi câu đó!`
            : (thirsty > 0
              ? `Có <strong>${thirsty} cây đang khát nước 💧</strong>, tưới ngay cho cây mau lớn nhé!`
              : 'Vườn sạch bong không còn con sâu nào! Chạy sang Cây Khế gặp Con Quạ Túi Ba Gang ngay thôi!')}
        </p>
      </div>
      <div class="quest-box">
        <div class="quest-title">🎯 Nhiệm vụ ngày: Làm 3 việc bất kỳ trên vườn</div>
        <div class="quest-bar"><div class="quest-fill" style="width:${Math.min(100, (done / 3) * 100)}%"></div></div>
        <div class="quest-meta">${Math.min(3, done)} / 3 việc · ${rewarded ? '✅ Đã nhận +50 Xu thưởng ngày!' : 'Thưởng: +50 Xu Vàng'}</div>
      </div>
      <button type="button" class="btn-primary full" id="kevin-open-orders">📋 Xem Bảng Đơn Hàng</button>
    `);

    document.getElementById('kevin-open-orders').onclick = () => openWarehouseModal('orders');
  }

  function openTeacherVisitModal() {
    const s = State().getState();
    const tv = s.world.teacherVisit;
    if (!tv || !tv.active) return;

    openModal('🎁 Giáo Viên Ghé Thăm Dưới Gốc Cây Khế!', `
      <div class="mg-card-hero gold">
        <div class="mg-big-icon">👩‍🏫⭐</div>
        <div class="mg-word-title">Lời khen từ Giáo viên</div>
        <blockquote class="teacher-quote">"${esc(tv.message)}"</blockquote>
        <div class="reward-preview">
          <div>⭐ <strong>+${tv.giftStarfruit || 2} Khế Vàng</strong></div>
          <div>💰 <strong>+${tv.giftCoins || 60} Xu Vàng</strong></div>
        </div>
        <button type="button" class="btn-primary full" id="claim-teacher-gift">🎁 Nhận quà của Cô/Thầy!</button>
      </div>
    `);

    document.getElementById('claim-teacher-gift').onclick = () => {
      Audio().SFX.fanfare();
      State().addInventory('starfruit', tv.giftStarfruit || 2);
      State().addCoins(tv.giftCoins || 60);
      tv.active = false;
      State().saveState(true);
      showToast(`🎁 Đã nhận +${tv.giftStarfruit || 2} Khế Vàng & +${tv.giftCoins || 60} Xu từ Giáo viên!`, 'success');
      closeModal();
    };
  }

  function openPickupModal(pickupId) {
    const s = State().getState();
    const pk = (s.world.dailyPickups || []).find(x => x.id === pickupId && !x.collected);
    if (!pk) return;

    if (pk.type === 'bait') {
      pk.collected = true;
      Audio().SFX.ding();
      State().addBait('normal', 1);
      State().addCoins(10);
      showToast('✨ Nhặt được +1 Mồi câu 🦐 & +10 Xu ven đường!', 'success');
      return;
    }
    if (pk.type === 'coins') {
      pk.collected = true;
      Audio().SFX.ding();
      State().addCoins(25);
      State().addInventory('starfruit', 1);
      showToast('💰 Nhặt được túi +25 Xu & 1 quả Khế rụng ⭐!', 'success');
      return;
    }

    // mini_quiz (5s quick puzzle)
    const bank = State().getWordBank();
    const word = bank[Math.floor(Math.random() * bank.length)];
    const opts = shuffle([word, ...shuffle(bank.filter(w => w.id !== word.id)).slice(0, 2)]);

    openModal('✨ Đố Nhanh Dọc Đường!', `
      <div class="mg-card-hero">
        <div class="mg-big-icon">${esc(word.icon)}</div>
        <div class="mg-word-title">${esc(word.chunk)}</div>
        <p class="mg-desc">Chọn nhanh nghĩa đúng để mở rương thưởng (+30 Xu & +1 Mồi câu)!</p>
      </div>
      <div class="mg-options-grid">
        ${opts.map(o => `<button type="button" class="mg-opt-btn" data-correct="${o.id === word.id ? '1' : '0'}">${esc(o.meaningVi)}</button>`).join('')}
      </div>
    `);
    Audio().speak(word.chunk);
    modalBody.querySelectorAll('.mg-opt-btn').forEach(btn => {
      btn.onclick = () => {
        pk.collected = true;
        if (btn.dataset.correct === '1') {
          Audio().SFX.fanfare();
          State().addCoins(30);
          State().addBait('normal', 1);
          showToast('🎉 Chuẩn luôn! +30 Xu & +1 Mồi câu 🦐!', 'success');
        } else {
          Audio().SFX.pop();
          State().addCoins(10);
          showToast(`💡 Đáp án là "${word.meaningVi}" — tặng bạn +10 Xu khích lệ nhé!`, 'info');
        }
        State().saveState(true);
        closeModal();
      };
    });
  }

  function openPhasePreviewModal(zoneType) {
    const s = State().getState();
    if (zoneType === 'pond_dock') {
      openModal('🎣 Cầu Gỗ & Ao Cá (Sắp mở ở Phase 2)', `
        <div class="mg-card-hero">
          <div class="mg-big-icon">🎣🐠</div>
          <div class="mg-word-title">Khu Câu Cá Phản Xạ Nghe & Thả Cá SRS</div>
          <p class="mg-desc">
            Bạn đang có <strong>${s.player.bait.normal} Mồi thường</strong> & <strong>${s.player.bait.gold} Mồi vàng</strong>,
            cùng <strong>${(s.pond.fish || []).length} chú Cá Koi</strong> đang bơi dưới ao!
          </p>
          <div class="soft-feedback info">
            ✨ Hiện tại đang ở <strong>Phase 1</strong> (Đi lại + Vườn 12 ô + Cây Khế + Kho + Shop). Sau khi bạn nghiệm thu xong Phase 1, mình sẽ mở khóa toàn bộ Câu Cá & Thả Cá ở <strong>Phase 2</strong>!
          </div>
          <button type="button" class="btn-primary full" id="close-prev-btn">Quay lại chăm Vườn & Cây Khế</button>
        </div>
      `);
    } else if (zoneType === 'cow_pen') {
      openModal('🐄 Chuồng Bò Ngữ Pháp (Sắp mở ở Phase 3)', `
        <div class="mg-card-hero">
          <div class="mg-big-icon">🐄🥛</div>
          <div class="mg-word-title">Chuồng Bò Vắt Sữa Chia Động Từ</div>
          <p class="mg-desc">Kho đang tích sẵn <strong>${s.inventory.grass || 0} bó Cỏ tươi 🌿</strong> từ việc thu hoạch Vườn để chuẩn bị nuôi Bò Đốm ở <strong>Phase 3</strong>!</p>
          <button type="button" class="btn-primary full" id="close-prev-btn">Đã hiểu!</button>
        </div>
      `);
    } else {
      openModal('🐷 Chuồng Lợn Luyện Nói (Sắp mở ở Phase 3)', `
        <div class="mg-card-hero">
          <div class="mg-big-icon">🐷🎙️</div>
          <div class="mg-word-title">Heo Hồng — ${s.animals.pigs[0].weightKg} / 100 kg</div>
          <p class="mg-desc">Tính năng đọc mic tăng cân & tắm bùn dọn kho lỗi tuần sẽ mở khóa trọn vẹn ở <strong>Phase 3</strong>!</p>
          <button type="button" class="btn-primary full" id="close-prev-btn">Đã hiểu!</button>
        </div>
      `);
    }
    const btn = document.getElementById('close-prev-btn');
    if (btn) btn.onclick = () => closeModal();
  }

  function openSettingsAndTestModal() {
    const s = State().getState();
    const summary = State().getTeacherFarmSummary();
    openModal('⚙️ Cài đặt & Công cụ Kiểm thử (Full Phase 1–3)', `
      <div class="settings-list">
        <div class="setting-row">
          <div>
            <strong>🔊 Âm thanh SFX</strong>
            <div class="mg-desc">Tiếng bước chân, tưới nước, thu hoạch</div>
          </div>
          <button type="button" class="btn-sm" id="toggle-sfx-btn">${Audio().isMuted() ? '🔇 Đang tắt' : '🔊 Đang bật'}</button>
        </div>

        <div class="setting-row">
          <div>
            <strong>👑 Test Adapter: recordMistakeToFarm()</strong>
            <div class="mg-desc">Mô phỏng sai 3 lần cụm <code>hand in homework</code> → kích hoạt Sâu Chúa</div>
          </div>
          <button type="button" class="btn-sm gold" id="test-boss-btn">🧪 Chạy test Boss</button>
        </div>

        <div class="setting-row">
          <div>
            <strong>👩‍🏫 Test Adapter: grantTeacherGift()</strong>
            <div class="mg-desc">Gọi Giáo viên ghé dưới gốc Cây Khế tặng 2 Khế Vàng</div>
          </div>
          <button type="button" class="btn-sm primary" id="test-teacher-btn">🎁 Gọi Giáo viên</button>
        </div>

        <div class="setting-row">
          <div>
            <strong>🔄 Reset dữ liệu Demo</strong>
            <div class="mg-desc">Đặt lại toàn bộ localStorage về trạng thái mẫu ban đầu</div>
          </div>
          <button type="button" class="btn-sm danger" id="reset-demo-btn">🔄 Reset ngay</button>
        </div>
      </div>

      <div class="summary-json-box">
        <div class="step-pill">📊 getTeacherFarmSummary() (Live JSON)</div>
        <pre>${esc(JSON.stringify(summary, null, 2))}</pre>
      </div>
    `);

    document.getElementById('toggle-sfx-btn').onclick = () => {
      Audio().setMuted(!Audio().isMuted());
      openSettingsAndTestModal();
    };
    document.getElementById('test-boss-btn').onclick = () => {
      State().recordMistakeToFarm('l1_chunk_03');
      State().recordMistakeToFarm('l1_chunk_03');
      State().recordMistakeToFarm('l1_chunk_03');
      showToast('👑 Đã mô phỏng sai 3 lần "hand in homework" → Biến thành Sâu Chúa!', 'warn');
      openSettingsAndTestModal();
    };
    document.getElementById('test-teacher-btn').onclick = () => {
      State().grantTeacherGift('Hôm nay con chăm vườn và ôn từ rất đều, tặng con 2 Khế Vàng nhé!', 2);
      showToast('🎁 Giáo viên đã xuất hiện dưới gốc Cây Khế!', 'success');
      closeModal();
    };
    document.getElementById('reset-demo-btn').onclick = () => {
      State().resetDemoState();
      showToast('🔄 Đã đặt lại dữ liệu Demo ban đầu!', 'info');
      closeModal();
    };
  }

  function openOnboardingModalIfNeeded() {
    const s = State().getState();
    if (!s || !s.world || s.world.onboardingSeen) return;
    try {
      const params = new URLSearchParams(global.location.search || '');
      if (params.get('notour') === '1') return;
    } catch (_) {}

    openModal('🌾 Chào mừng đến Nông trại Từ vựng!', `
      <div class="mg-card-hero harvest">
        <div class="mg-big-icon">🧑‍🌾🌱⭐</div>
        <div class="mg-word-title">Chào ${esc(s.player.name || 'bạn')}! 15 giây làm quen nhé:</div>
        <div class="reward-preview">
          <div>👆 <strong>Chạm bất kỳ chỗ cỏ/đường nào</strong> để đi bộ (hoặc bấm thanh <strong>Vườn · Chuồng · Ao · Kho</strong> bên dưới).</div>
          <div>🐛 <strong>Vườn 12 ô đất:</strong> Chạm ô có <strong>💧</strong> để tưới, <strong>🐛</strong> để bắt sâu kiếm +30 Xu, <strong>✨</strong> để thu hoạch!</div>
          <div>🌳 <strong>Cây Khế & Ao Cá:</strong> Hái Khế gặp Con Quạ Túi Ba Gang, câu cá luyện nghe & cho Bò/Heo ăn!</div>
        </div>
        <button type="button" class="btn-primary full" id="onboarding-start-btn">🚀 Hiểu rồi, bắt đầu chơi ngay!</button>
      </div>
    `);
    const btn = document.getElementById('onboarding-start-btn');
    if (btn) {
      btn.onclick = () => {
        s.world.onboardingSeen = true;
        State().saveState(true);
        Audio().SFX.pop();
        closeModal();
      };
    }
  }

  global.EduHubFarmModals = {
    initModals,
    isModalOpen,
    openModal,
    closeModal,
    showToast,
    openPlotModal,
    openStarfruitModal,
    openWarehouseModal,
    openShopModal,
    openNotebookModal,
    openKevinModal,
    openTeacherVisitModal,
    openPickupModal,
    openPhasePreviewModal,
    openSettingsAndTestModal,
    openOnboardingModalIfNeeded
  };
})(window);
