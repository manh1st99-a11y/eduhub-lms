/* ============================================================================
 * EduHub LMS — Nông trại Từ vựng (Avatar-style)
 * Module: animals.js (Phase 3) — Chuồng Bò (Ngữ pháp) & Chuồng Lợn (Nói + Tắm bùn)
 * ============================================================================ */
(function (global) {
  'use strict';

  const State = () => global.EduHubFarmState;
  const Data = () => global.EduHubFarmData;
  const Audio = () => global.EduHubFarmAudio;
  const Modals = () => global.EduHubFarmModals;

  const MAX_COWS = 3;
  const NEW_COW_PRICE = 180;
  let activeRec = null;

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

  function getGrammarItem(id) {
    const pool = Data().COW_GRAMMAR_POOL || [];
    return pool.find(g => g.id === id) || pool[0];
  }

  /* ==========================================================================
   * 1. CHUỒNG BÒ — NGỮ PHÁP & CHIA ĐỘNG TỪ (2–3 con, ăn cỏ, vắt sữa, chữa bệnh)
   * ========================================================================== */
  function openCowPenModal() {
    const s = State().getState();
    const cows = (s.animals && s.animals.cows) || [];
    const grassQty = (s.inventory && s.inventory.grass) || 0;
    const now = Date.now();

    const cowCards = cows.map(c => {
      const isSick = c.status === 'sick';
      const isMilkReady = !isSick && c.hunger >= 50 && (!c.milkReadyAt || now >= c.milkReadyAt);
      const statusBadge = isSick
        ? '<span class="pill purple">💊 Đang nằm nghỉ (Bệnh nhẹ)</span>'
        : (isMilkReady ? '<span class="pill green">🥛 Sẵn sàng vắt sữa!</span>' : '<span class="pill gold">🌿 Cần ăn cỏ để tạo sữa</span>');

      return `
        <div class="animal-card ${isSick ? 'sick' : (isMilkReady ? 'ready' : '')}">
          <div class="animal-top">
            <div class="animal-emoji">🐄</div>
            <div class="animal-meta">
              <div class="animal-name">${esc(c.name)} ${statusBadge}</div>
              <div class="animal-sub">Độ no: <strong>${c.hunger}%</strong> · Số lần sai gần đây: ${c.wrongStreak || 0}/3</div>
              <div class="quest-bar"><div class="quest-fill" style="width:${Math.min(100, c.hunger)}%;background:${isSick ? '#9333ea' : '#16a34a'}"></div></div>
            </div>
          </div>
          <div class="animal-actions">
            ${isSick ? `
              <button type="button" class="btn-primary full" data-heal-cow="${c.id}">💊 Chữa bệnh bằng Thẻ Ngữ Pháp (+25 Xu)</button>
            ` : `
              <button type="button" class="btn-sm" data-feed-cow="${c.id}" ${grassQty <= 0 ? 'disabled' : ''}>🌿 Cho ăn Cỏ (Kho: ${grassQty})</button>
              <button type="button" class="btn-sm ${isMilkReady ? 'primary' : ''}" data-milk-cow="${c.id}" ${isMilkReady ? '' : 'disabled'}>🥛 Vắt sữa Ngữ pháp</button>
            `}
          </div>
        </div>
      `;
    }).join('');

    Modals().openModal('🐄 Chuồng Bò — Ngữ Pháp & Chia Động Từ', `
      <div class="mg-status-strip blue">
        <strong>Vắt sữa bằng 3 Xô Ngữ Pháp</strong> (chia <code>s/es</code>, quá khứ bất quy tắc, tương lai đơn, câu hỏi đuôi).
        <div>Cho bò ăn <strong>🌿 Cỏ tươi</strong> thu hoạch từ Vườn để tạo sữa ngay. Sai 3 lần bò chỉ nằm nghỉ (không chết!), chữa bằng thẻ giải thích để nhận Xu thưởng!</div>
      </div>
      <div class="animal-list">${cowCards}</div>
      ${cows.length < MAX_COWS ? `
        <button type="button" class="btn-gold full" id="buy-cow-btn" style="margin-top:12px;" ${s.player.coins < NEW_COW_PRICE ? 'disabled' : ''}>
          🐄 Mua thêm Bò mới (${cows.length}/${MAX_COWS}) — ${NEW_COW_PRICE} Xu
        </button>
      ` : ''}
    `);

    const modalBody = document.getElementById('farm-modal-body');
    modalBody.querySelectorAll('[data-feed-cow]').forEach(b => {
      b.onclick = () => {
        const cow = cows.find(x => x.id === b.dataset.feedCow);
        if (!cow || (s.inventory.grass || 0) <= 0) return;
        Audio().SFX.pop();
        State().addInventory('grass', -1);
        cow.hunger = 100;
        cow.milkReadyAt = Date.now() - 1000;
        State().saveState(true);
        Modals().showToast(`🌿 ${cow.name} ăn cỏ no căng và sẵn sàng vắt sữa ngay!`, 'success');
        openCowPenModal();
      };
    });

    modalBody.querySelectorAll('[data-milk-cow]').forEach(b => {
      b.onclick = () => openMilkGrammarGame(b.dataset.milkCow);
    });

    modalBody.querySelectorAll('[data-heal-cow]').forEach(b => {
      b.onclick = () => openHealCowModal(b.dataset.healCow);
    });

    const buyBtn = document.getElementById('buy-cow-btn');
    if (buyBtn) {
      buyBtn.onclick = () => {
        if (s.player.coins < NEW_COW_PRICE || cows.length >= MAX_COWS) return;
        Audio().SFX.fanfare();
        State().addCoins(-NEW_COW_PRICE);
        cows.push({
          id: 'cow_' + Date.now(),
          name: 'Bò Sữa Bơ',
          hunger: 90,
          milkReadyAt: Date.now() - 1000,
          status: 'healthy',
          wrongStreak: 0,
          sickGrammarId: null,
          grammarPool: ['g_s_es_1', 'g_past_2', 'g_future_1', 'g_tag_2']
        });
        State().saveState(true);
        Modals().showToast('🐄 Chào mừng Bò Sữa Bơ gia nhập chuồng!', 'success');
        openCowPenModal();
      };
    }
  }

  function openMilkGrammarGame(cowId) {
    const s = State().getState();
    const cow = s.animals.cows.find(c => c.id === cowId);
    if (!cow) return;

    const poolIds = (Array.isArray(cow.grammarPool) && cow.grammarPool.length)
      ? cow.grammarPool
      : Data().COW_GRAMMAR_POOL.map(g => g.id);
    const q = getGrammarItem(poolIds[Math.floor(Math.random() * poolIds.length)]);
    const buckets = shuffle(q.buckets.map((label, idx) => ({ label, correct: idx === q.correctIndex })));

    Modals().openModal(`🥛 Vắt sữa ${cow.name} — ${q.tag}`, `
      <div class="step-pill blue">${esc(q.tag)}</div>
      <div class="mg-cloze-box">
        <div class="mg-cloze-icon">🐄🥛</div>
        <div class="mg-cloze-sentence">${esc(q.prompt).replace('___', '<span class="blank-pill">______</span>')}</div>
      </div>
      <p class="mg-prompt">Chọn đúng 1 trong 3 xô sữa chứa dạng ngữ pháp chuẩn:</p>
      <div class="bucket-grid">
        ${buckets.map((bk, i) => `
          <button type="button" class="bucket-btn" data-correct="${bk.correct ? '1' : '0'}">
            <span class="bucket-icon">🥛</span>
            <span class="bucket-label">${esc(bk.label)}</span>
          </button>
        `).join('')}
      </div>
      <div id="cow-milk-fb"></div>
    `);

    const modalBody = document.getElementById('farm-modal-body');
    modalBody.querySelectorAll('.bucket-btn').forEach(btn => {
      btn.onclick = () => {
        if (btn.dataset.correct === '1') {
          Audio().SFX.fanfare();
          cow.wrongStreak = 0;
          cow.hunger = Math.max(20, (cow.hunger || 80) - 35);
          cow.milkReadyAt = Date.now() + 3 * 3600 * 1000;
          State().addInventory('milk', 1);
          State().addCoins(20);

          // Record into Living Vocab Cabinet -> Bình Sữa!
          if (!Array.isArray(s.grammarNotebook)) s.grammarNotebook = [];
          const existing = s.grammarNotebook.find(g => g.id === q.id);
          if (existing) { existing.count++; existing.lastMilkedAt = Date.now(); }
          else s.grammarNotebook.push({ id: q.id, count: 1, lastMilkedAt: Date.now() });

          State().bumpDailyQuestProgress();
          State().saveState(true);
          Audio().speak(q.example);
          Modals().showToast(`🥛 Vắt được +1 Bình Sữa & +20 Xu! (${q.tag})`, 'success');
          openCowPenModal();
        } else {
          Audio().SFX.error();
          btn.classList.add('wrong-flash');
          cow.wrongStreak = (cow.wrongStreak || 0) + 1;
          if (cow.wrongStreak >= 3) {
            cow.status = 'sick';
            cow.sickGrammarId = q.id;
            State().saveState(true);
            Modals().showToast(`💊 ${cow.name} hơi mệt do sai 3 lần — hãy chữa bằng Thẻ Ngữ Pháp nhé!`, 'warn');
            openHealCowModal(cow.id);
            return;
          }
          State().saveState(true);
          const fb = document.getElementById('cow-milk-fb');
          if (fb) {
            fb.innerHTML = `<div class="soft-feedback warn">🥛 Xô sữa này chưa đúng thì! (Sai ${cow.wrongStreak}/3 lần — gợi ý: đọc kỹ dấu hiệu thời gian trong câu nhé).</div>`;
          }
        }
      };
    });
  }

  function openHealCowModal(cowId) {
    const s = State().getState();
    const cow = s.animals.cows.find(c => c.id === cowId);
    if (!cow) return;
    const q = getGrammarItem(cow.sickGrammarId || 'g_past_1');
    const opts = shuffle(q.buckets.map((label, idx) => ({ label, correct: idx === q.correctIndex })));

    Modals().openModal(`💊 Chữa bệnh cho ${cow.name}`, `
      <div class="tprs-hint-card" style="margin-top:0;margin-bottom:12px;">
        <div class="tprs-hint-head"><span>💊 Thẻ Giải Thích Ngữ Pháp Ngắn (${esc(q.tag)})</span></div>
        <div class="tprs-vi">✨ ${esc(q.explainVi)}</div>
        <div class="tprs-ex">📖 Câu chuẩn: <strong>"${esc(q.example)}"</strong></div>
        <button type="button" class="btn-tts-sm" id="heal-tts-btn">🔊 Nghe câu mẫu</button>
      </div>
      <p class="mg-prompt">Áp dụng ngay để ${esc(cow.name)} khỏe lại (+25 Xu thưởng):</p>
      <div class="mg-cloze-box">
        <div class="mg-cloze-sentence">${esc(q.prompt).replace('___', '<span class="blank-pill">______</span>')}</div>
      </div>
      <div class="mg-options-grid">
        ${opts.map(o => `<button type="button" class="mg-opt-btn" data-correct="${o.correct ? '1' : '0'}">${esc(o.label)}</button>`).join('')}
      </div>
    `);

    Audio().speak(q.example);
    document.getElementById('heal-tts-btn').onclick = () => Audio().speak(q.example);
    document.getElementById('farm-modal-body').querySelectorAll('.mg-opt-btn').forEach(btn => {
      btn.onclick = () => {
        if (btn.dataset.correct === '1') {
          Audio().SFX.fanfare();
          cow.status = 'healthy';
          cow.wrongStreak = 0;
          cow.sickGrammarId = null;
          cow.milkReadyAt = Date.now() - 1000;
          State().addCoins(25);
          State().saveState(true);
          Modals().showToast(`💖 ${cow.name} đã khỏe lại hoàn toàn! +25 Xu thưởng!`, 'success');
          openCowPenModal();
        } else {
          Audio().SFX.error();
          btn.classList.add('wrong-flash');
        }
      };
    });
  }

  /* ==========================================================================
   * 2. CHUỒNG LỢN — LUYỆN NÓI (MIC + FALLBACK), TẮM BÙN & XUẤT CHUỒNG 100KG
   * ========================================================================== */
  function openPigPenModal() {
    if (activeRec) { try { activeRec.abort(); } catch (_) {} activeRec = null; }
    const s = State().getState();
    const pig = s.animals.pigs[0];
    if (!pig) return;
    const readyExport = pig.weightKg >= (pig.targetKg || 100);
    const pct = Math.min(100, Math.round((pig.weightKg / (pig.targetKg || 100)) * 100));

    Modals().openModal(`🐷 Chuồng Lợn — ${pig.name} (Lứa #${pig.batch || 1})`, `
      <div class="mg-card-hero ${readyExport ? 'harvest' : ''}">
        <div class="mg-big-icon">${readyExport ? '🐷👑' : (pig.isMuddy ? '🐷🟤' : '🐷💖')}</div>
        <div class="mg-word-title">Cân nặng: ${pig.weightKg} / ${pig.targetKg || 100} kg (${pct}%)</div>
        <div class="quest-bar" style="margin:10px 0;"><div class="quest-fill" style="width:${pct}%;background:${readyExport ? '#eab308' : '#ec4899'}"></div></div>
        <div class="mg-ipa">
          ${readyExport
            ? '🏆 Heo đã đạt 100 kg — Xuất chuồng ngay để nhận cục +200 Xu & đồ hiếm!'
            : (pig.isMuddy
              ? `🟤 Heo đang lấm bùn (${pig.pendingReviewCount || 5} từ sai tuần này) — Tắm bùn dọn lỗi nhận +40 Xu!`
              : '✨ Heo sạch sẽ, sẵn sàng ăn cám bằng Giọng nói (+15 kg/lần)!')}
        </div>
      </div>

      <div class="pig-action-stack">
        ${readyExport ? `
          <button type="button" class="btn-gold full" id="pig-export-btn">🏆 Xuất chuồng 100 kg (+200 Xu + 1 Mồi Vàng!)</button>
        ` : `
          <button type="button" class="btn-primary full" id="pig-speak-btn">🎙️ Cho ăn bằng Giọng nói / Ghép thẻ (+15 kg & +15 Xu)</button>
        `}
        <button type="button" class="btn-secondary full ${pig.isMuddy ? 'mud-alert' : ''}" id="pig-bath-btn">
          🚿 Tắm bùn — Dọn kho lỗi tuần (3 câu phản xạ · +40 Xu & +1 Mồi)
        </button>
      </div>
    `);

    const expBtn = document.getElementById('pig-export-btn');
    if (expBtn) expBtn.onclick = () => exportPig(pig);

    const spBtn = document.getElementById('pig-speak-btn');
    if (spBtn) spBtn.onclick = () => openPigSpeakingGame(pig);

    const bathBtn = document.getElementById('pig-bath-btn');
    if (bathBtn) bathBtn.onclick = () => openPigMudBathGame(pig);
  }

  function exportPig(pig) {
    const s = State().getState();
    Audio().SFX.fanfare();
    State().addCoins(200);
    State().addBait('gold', 1);

    const unlocked = s.world.player.unlockedItems || [];
    const rareList = ['jacket_star', 'headphones', 'wizard_hat', 'scarf_gold'];
    const newRare = rareList.find(id => !unlocked.includes(id));
    let bonusLine = '<div>🏅 Danh hiệu: <strong>Bậc Thầy Kể Chuyện Lứa #' + (pig.batch || 1) + '</strong></div>';
    if (newRare) {
      unlocked.push(newRare);
      const item = Data().SHOP_ITEMS.find(x => x.id === newRare);
      bonusLine += `<div>🎁 Quà xuất chuồng hiếm: <strong>${item.icon} ${item.name}</strong> (vào Shop mặc ngay!)</div>`;
    } else {
      State().addCoins(50);
      bonusLine += '<div>💰 Thưởng thêm: <strong>+50 Xu</strong> (đã sở hữu đủ quà hiếm)</div>';
    }

    pig.weightKg = 0;
    pig.batch = (pig.batch || 1) + 1;
    pig.isMuddy = false;
    pig.pendingReviewCount = 0;
    State().saveState(true);

    Modals().openModal('🏆 XUẤT CHUỒNG THÀNH CÔNG!', `
      <div class="mg-card-hero harvest">
        <div class="mg-big-icon">🐷🏆💰</div>
        <div class="mg-word-title">Chúc mừng bạn đã nuôi Heo đạt 100 kg!</div>
        <div class="reward-preview">
          <div>💰 <strong>+200 Xu Vàng</strong></div>
          <div>✨🦐 <strong>+1 Mồi Vàng</strong></div>
          ${bonusLine}
        </div>
        <button type="button" class="btn-primary full" id="pig-next-batch">🐷 Nuôi lứa mới (#${pig.batch})</button>
      </div>
    `);
    document.getElementById('pig-next-batch').onclick = () => openPigPenModal();
  }

  function openPigSpeakingGame(pig) {
    const prompts = Data().PIG_SPEAKING_PROMPTS || [];
    const item = prompts[Math.floor(Math.random() * prompts.length)];
    let fallbackMode = !Audio().hasSpeechRecognition();
    let picked = [];
    const shuffled = shuffle(item.tiles.map((t, i) => ({ id: i, text: t })));

    const finishFeed = (via) => {
      Audio().SFX.fanfare();
      pig.weightKg = Math.min(pig.targetKg || 100, (pig.weightKg || 0) + 15);
      State().addCoins(15);
      State().bumpDailyQuestProgress();
      State().saveState(true);
      Modals().showToast(`🐷 Heo Hồng tăng +15 kg (${pig.weightKg}/100 kg) qua ${via}! +15 Xu!`, 'success');
      openPigPenModal();
    };

    const render = (msg = '') => {
      Modals().openModal(`🎙️ Cho Heo Ăn — ${item.title}`, `
        <div class="mg-card-hero">
          <div class="mg-big-icon">${esc(item.icon)}</div>
          <div class="mg-word-title" style="font-size:17px;">"${esc(item.text)}"</div>
          <div class="mg-vi-big">${esc(item.vi)}</div>
          <button type="button" class="btn-tts" id="pig-tts-btn">🔊 Nghe câu mẫu</button>
        </div>

        ${msg ? `<div class="soft-feedback info">${esc(msg)}</div>` : ''}

        ${!fallbackMode ? `
          <div class="mic-panel">
            <button type="button" class="btn-mic-big" id="pig-mic-btn">🎙️ Bấm đọc câu chuyện cho Heo ăn (+15 kg)</button>
            <button type="button" class="btn-link-fallback" id="pig-to-fb">🧩 Không dùng được Micro? Chuyển chế độ ghép thẻ dự phòng</button>
          </div>
        ` : `
          <div class="fallback-panel">
            <div class="step-pill green">🧩 Chế độ dự phòng — Ghép câu Story Retelling</div>
            <div class="tile-answer-zone" id="pig-fb-zone">
              ${picked.length === 0 ? '<span class="placeholder">Chạm các từ theo đúng thứ tự câu mẫu...</span>' : picked.map((t, i) => `
                <button type="button" class="word-tile picked" data-pidx="${i}">${esc(t.text)} ×</button>
              `).join('')}
            </div>
            <div class="tile-bank" id="pig-fb-bank">
              ${shuffled.map(t => {
                const used = picked.some(p => p.id === t.id);
                return `<button type="button" class="word-tile ${used ? 'used' : ''}" data-tid="${t.id}" ${used ? 'disabled' : ''}>${esc(t.text)}</button>`;
              }).join('')}
            </div>
            <div class="mg-action-row">
              <button type="button" class="btn-secondary" id="pig-fb-clear">↺ Xếp lại</button>
              <button type="button" class="btn-primary" id="pig-fb-check">🐷 Cho Heo Ăn (+15 kg)</button>
            </div>
            ${Audio().hasSpeechRecognition() ? '<button type="button" class="btn-link-fallback" id="pig-to-mic">🎙️ Quay lại thử dùng Micro</button>' : ''}
          </div>
        `}
      `);

      document.getElementById('pig-tts-btn').onclick = () => Audio().speak(item.text);

      if (!fallbackMode) {
        const micBtn = document.getElementById('pig-mic-btn');
        micBtn.onclick = () => {
          micBtn.disabled = true;
          micBtn.textContent = '🎧 Đang nghe bạn đọc...';
          activeRec = Audio().listenOnce({
            targetText: item.text,
            onStart: () => {
              micBtn.classList.add('recording');
              micBtn.textContent = '🔴 Đang thu âm... Đọc to câu mẫu nhé!';
            },
            onResult: ({ transcript, passed }) => {
              activeRec = null;
              if (passed) finishFeed(`Giọng nói: "${transcript}"`);
              else {
                Audio().SFX.error();
                render(`Nghe được "${transcript}". Thử đọc chậm hơn chút hoặc dùng chế độ ghép thẻ dự phòng nhé!`);
              }
            },
            onFallbackNeeded: (errMsg) => {
              activeRec = null;
              fallbackMode = true;
              render(errMsg);
            }
          });
        };
        document.getElementById('pig-to-fb').onclick = () => {
          fallbackMode = true;
          render('Đã chuyển chế độ ghép thẻ dự phòng (hoạt động mượt không cần Micro).');
        };
      } else {
        const modalBody = document.getElementById('farm-modal-body');
        modalBody.querySelectorAll('#pig-fb-bank .word-tile').forEach(b => {
          b.onclick = () => {
            const tok = shuffled.find(x => x.id === Number(b.dataset.tid));
            if (tok && !picked.some(p => p.id === tok.id)) {
              Audio().SFX.pop();
              picked.push(tok);
              render();
            }
          };
        });
        modalBody.querySelectorAll('#pig-fb-zone .word-tile').forEach(b => {
          b.onclick = () => {
            Audio().SFX.pop();
            picked.splice(Number(b.dataset.pidx), 1);
            render();
          };
        });
        document.getElementById('pig-fb-clear').onclick = () => { picked = []; render(); };
        document.getElementById('pig-fb-check').onclick = () => {
          const built = picked.map(p => p.text).join(' ').toLowerCase().trim();
          const target = item.tiles.join(' ').toLowerCase().trim();
          if (built === target) finishFeed('Ghép thẻ dự phòng');
          else {
            Audio().SFX.error();
            render(`Thứ tự chưa khớp lắm! Gợi ý câu bắt đầu bằng "${item.tiles[0]} ${item.tiles[1]}..."`);
          }
        };
        const backMic = document.getElementById('pig-to-mic');
        if (backMic) backMic.onclick = () => { fallbackMode = false; render(); };
      }
    };

    render();
  }

  function openPigMudBathGame(pig) {
    const s = State().getState();
    const bank = State().getWordBank();
    // Collect weak/pest/boss words first, pad to 3 questions from wordBank
    const weakWords = s.plots
      .filter(p => p.stage > 0 && (p.status === 'pest' || p.status === 'boss'))
      .map(p => State().getWordById(p.wordId))
      .filter(Boolean);
    const others = shuffle(bank.filter(w => !weakWords.some(ww => ww.id === w.id)));
    const qWords = [...weakWords, ...others].slice(0, 3);
    let step = 0;

    const renderStep = () => {
      const w = qWords[step];
      const opts = shuffle([w, ...shuffle(bank.filter(x => x.id !== w.id)).slice(0, 2)]);

      Modals().openModal(`🚿 Tắm Bùn Dọn Lỗi Tuần (${step + 1}/3)`, `
        <div class="step-pill gold">⚡ Phản xạ nhanh ${step + 1} / 3 — Xịt bùn cho Heo Hồng!</div>
        <div class="mg-card-hero">
          <div class="mg-big-icon">${esc(w.icon)}</div>
          <div class="mg-word-title">${esc(w.chunk)}</div>
          <button type="button" class="btn-tts-sm" id="bath-tts">🔊 Nghe</button>
        </div>
        <div class="mg-options-grid">
          ${opts.map(o => `<button type="button" class="mg-opt-btn" data-correct="${o.id === w.id ? '1' : '0'}">${esc(o.meaningVi)}</button>`).join('')}
        </div>
        <div id="bath-fb"></div>
      `);

      Audio().speak(w.chunk);
      document.getElementById('bath-tts').onclick = () => Audio().speak(w.chunk);
      document.getElementById('farm-modal-body').querySelectorAll('.mg-opt-btn').forEach(btn => {
        btn.onclick = () => {
          if (btn.dataset.correct === '1') {
            Audio().SFX.splash();
            step++;
            if (step >= qWords.length) {
              Audio().SFX.fanfare();
              pig.isMuddy = false;
              pig.pendingReviewCount = 0;
              State().addCoins(40);
              State().addBait('normal', 1);
              State().saveState(true);
              Modals().showToast('🚿 Tắm sạch bong cho Heo Hồng! Đã dọn kho lỗi tuần (+40 Xu & +1 Mồi)!', 'success');
              openPigPenModal();
            } else {
              renderStep();
            }
          } else {
            Audio().SFX.error();
            btn.classList.add('wrong-flash');
            const fb = document.getElementById('bath-fb');
            if (fb) fb.innerHTML = `<div class="soft-feedback warn">💧 Chưa trúng vết bùn! Nghe lại loa và chọn lại nhé.</div>`;
          }
        };
      });
    };

    renderStep();
  }

  global.EduHubFarmAnimals = {
    openCowPenModal,
    openMilkGrammarGame,
    openHealCowModal,
    openPigPenModal,
    openPigSpeakingGame,
    openPigMudBathGame
  };
})(window);
