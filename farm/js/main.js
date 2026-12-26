/* ============================================================================
 * EduHub LMS — Nông trại Từ vựng (Avatar-style)
 * Module: main.js — Bootstrap, HUD, Fast-Travel badges, Virtual Joystick & Loop
 * ============================================================================ */
(function (global) {
  'use strict';

  let world = null;
  let lastFrame = 0;

  function boot() {
    const State = global.EduHubFarmState;
    const Modals = global.EduHubFarmModals;
    const WorldMod = global.EduHubFarmWorld;

    State.loadState();
    Modals.initModals();

    const canvas = document.getElementById('game-canvas');
    const contextBtn = document.getElementById('context-bubble');

    let currentBubbleTarget = null;

    world = new WorldMod.AvatarWorld(canvas, {
      isModalOpen: () => Modals.isModalOpen(),
      onInteract: (target) => handleInteraction(target),
      onContextBubble: (info) => {
        if (!info || Modals.isModalOpen()) {
          contextBtn.classList.add('hidden');
          currentBubbleTarget = null;
          return;
        }
        currentBubbleTarget = info.target;
        contextBtn.textContent = info.target.label;
        contextBtn.style.background = info.target.accent || '#16a34a';
        const clampedX = Math.max(96, Math.min(global.innerWidth - 96, info.screenX));
        const clampedY = Math.max(110, Math.min(global.innerHeight - 96, info.screenY));
        contextBtn.style.left = `${clampedX}px`;
        contextBtn.style.top = `${clampedY}px`;
        contextBtn.classList.remove('hidden');
      }
    });

    contextBtn.addEventListener('click', () => {
      if (currentBubbleTarget) handleInteraction(currentBubbleTarget);
    });

    // Top bar buttons
    document.getElementById('btn-notebook').addEventListener('click', () => Modals.openNotebookModal());
    document.getElementById('btn-shop').addEventListener('click', () => Modals.openShopModal());
    document.getElementById('btn-bait').addEventListener('click', () => Modals.openWarehouseModal('inv'));
    document.getElementById('btn-settings').addEventListener('click', () => Modals.openSettingsAndTestModal());

    // Bottom Fast-Travel buttons
    document.querySelectorAll('.ft-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const zone = btn.dataset.zone;
        world.fastTravelTo(zone);
      });
    });

    // Virtual Joystick toggle & pointer handling
    setupVirtualJoystick(world);

    // Resize listener for desktop & iPad rotation (portrait <-> landscape)
    global.addEventListener('resize', () => world.resize());
    global.addEventListener('orientationchange', () => setTimeout(() => world.resize(), 120));

    // Sync HUD whenever state changes
    State.subscribe(updateHUD);
    updateHUD(State.getState());

    // Expose unified namespace for debugging & EduHub LMS integration
    global.EduHubFarm = {
      world,
      state: State,
      modals: Modals,
      pond: global.EduHubFarmPond,
      animals: global.EduHubFarmAnimals,
      audio: global.EduHubFarmAudio,
      recordMistakeToFarm: State.recordMistakeToFarm,
      addLessonWordsToSeeds: State.addLessonWordsToSeeds,
      getTeacherFarmSummary: State.getTeacherFarmSummary,
      grantTeacherGift: State.grantTeacherGift
    };

    // Bridge for parent EduHub LMS (works both on GitHub Pages & file:// via postMessage)
    global.addEventListener('message', (evt) => {
      const msg = evt && evt.data;
      if (!msg || typeof msg !== 'object' || msg.source !== 'eduhub-lms') return;
      try {
        if (msg.type === 'SYNC_PROFILE') {
          State.setProfile(msg.profileId || 'default', msg.name || '');
          world.initPlayerTrail();
          world.snapCamera();
          updateHUD(State.getState());
        } else if (msg.type === 'ADD_WORDS' && Array.isArray(msg.words)) {
          State.addLessonWordsToSeeds(msg.words);
        } else if (msg.type === 'RECORD_MISTAKE' && msg.wordId) {
          State.recordMistakeToFarm(msg.wordId);
        } else if (msg.type === 'GRANT_TEACHER_GIFT') {
          State.grantTeacherGift(msg.message, msg.starfruits || 2);
          Modals.showToast('🎁 Giáo viên vừa ghé gốc Cây Khế tặng quà cho con!', 'success');
        } else if (msg.type === 'GET_SUMMARY') {
          if (evt.source && evt.source.postMessage) {
            evt.source.postMessage({ source: 'eduhub-farm', type: 'SUMMARY', summary: State.getTeacherFarmSummary() }, '*');
          }
        }
      } catch (_) {}
    });

    // Notify parent EduHub LMS whenever state updates (so FAB badge stays live!)
    State.subscribe(() => {
      try {
        if (global.parent && global.parent !== global) {
          global.parent.postMessage({
            source: 'eduhub-farm',
            type: 'SUMMARY',
            summary: State.getTeacherFarmSummary()
          }, '*');
        }
      } catch (_) {}
    });

    // Start ~60 FPS loop
    lastFrame = performance.now();
    requestAnimationFrame(tick);

    // Friendly 15-second onboarding card on first visit
    setTimeout(() => {
      if (!Modals.isModalOpen()) Modals.openOnboardingModalIfNeeded();
    }, 350);
  }

  function handleInteraction(target) {
    const Modals = global.EduHubFarmModals;
    if (!target) return;
    if (target.type === 'plot') Modals.openPlotModal(target.plotId);
    else if (target.type === 'warehouse') Modals.openWarehouseModal('inv');
    else if (target.type === 'kevin') Modals.openKevinModal();
    else if (target.type === 'starfruit') Modals.openStarfruitModal();
    else if (target.type === 'teacher') Modals.openTeacherVisitModal();
    else if (target.type === 'pickup') Modals.openPickupModal(target.pickupId);
    else if (target.type === 'pond_dock' && global.EduHubFarmPond) global.EduHubFarmPond.openPondModal('fish');
    else if (target.type === 'cow_pen' && global.EduHubFarmAnimals) global.EduHubFarmAnimals.openCowPenModal();
    else if (target.type === 'pig_pen' && global.EduHubFarmAnimals) global.EduHubFarmAnimals.openPigPenModal();
  }

  function updateHUD(s) {
    if (!s) return;
    const nameEl = document.getElementById('hud-player-name');
    const coinsEl = document.getElementById('hud-coins');
    const streakEl = document.getElementById('hud-streak');
    const baitEl = document.getElementById('hud-bait-count');
    const avIcon = document.getElementById('hud-avatar-icon');

    if (nameEl) nameEl.textContent = s.player.name || 'Minh';
    if (coinsEl) coinsEl.textContent = s.player.coins || 0;
    if (streakEl) streakEl.textContent = s.player.streakDays || 1;
    if (baitEl) baitEl.textContent = (s.player.bait.normal || 0) + (s.player.bait.gold || 0);
    if (avIcon) {
      const hat = s.world.player.avatar.hat;
      avIcon.textContent = hat === 'wizard_hat' ? '🎩' : (hat === 'cap_blue' ? '🧢' : (hat === 'bandana_red' ? '🎀' : '👒'));
    }

    // Fast-travel badges
    const pestOrBoss = s.plots.filter(p => p.stage > 0 && (p.status === 'pest' || p.status === 'boss')).length;
    const thirstyOrReady = s.plots.filter(p => p.stage === 4 || (p.stage > 0 && p.status === 'thirsty')).length;
    const gardenBadge = document.getElementById('badge-garden');
    if (gardenBadge) {
      if (pestOrBoss > 0) {
        gardenBadge.textContent = `🐛${pestOrBoss}`;
        gardenBadge.className = 'ft-badge';
      } else if (thirstyOrReady > 0) {
        gardenBadge.textContent = `💧${thirstyOrReady}`;
        gardenBadge.className = 'ft-badge blue';
      } else {
        gardenBadge.className = 'ft-badge hidden';
      }
    }

    const barnBadge = document.getElementById('badge-barn');
    if (barnBadge) {
      const now = Date.now();
      const cows = (s.animals && s.animals.cows) || [];
      const pig = s.animals && s.animals.pigs && s.animals.pigs[0];
      const sickCow = cows.some(c => c.status === 'sick');
      const milkReady = cows.some(c => c.status === 'healthy' && c.hunger >= 50 && (!c.milkReadyAt || now >= c.milkReadyAt));
      const pigExport = pig && pig.weightKg >= (pig.targetKg || 100);
      const muddy = pig && pig.isMuddy;

      if (sickCow) {
        barnBadge.textContent = '💊';
        barnBadge.className = 'ft-badge';
      } else if (pigExport) {
        barnBadge.textContent = '🏆';
        barnBadge.className = 'ft-badge gold';
      } else if (muddy) {
        barnBadge.textContent = '🚿';
        barnBadge.className = 'ft-badge gold';
      } else if (milkReady) {
        barnBadge.textContent = '🥛';
        barnBadge.className = 'ft-badge blue';
      } else {
        barnBadge.className = 'ft-badge hidden';
      }
    }

    const pondBadge = document.getElementById('badge-pond');
    if (pondBadge) {
      const now = Date.now();
      const dueFish = ((s.pond && s.pond.fish) || []).filter(f => f.nextReviewAt && now >= f.nextReviewAt).length;
      const totalBait = (s.player.bait.normal || 0) + (s.player.bait.gold || 0);
      if (dueFish > 0) {
        pondBadge.textContent = `🐟${dueFish}`;
        pondBadge.className = 'ft-badge gold';
      } else if (totalBait > 0) {
        pondBadge.textContent = `🎣${totalBait}`;
        pondBadge.className = 'ft-badge blue';
      } else {
        pondBadge.className = 'ft-badge hidden';
      }
    }

    const whBadge = document.getElementById('badge-warehouse');
    if (whBadge) {
      const readyOrders = (s.orders || []).filter(ord => {
        if (ord.done) return false;
        return Object.keys(ord.req || {}).every(k => (s.inventory[k] || 0) >= ord.req[k]);
      }).length;
      if (readyOrders > 0) {
        whBadge.textContent = `📦${readyOrders}`;
        whBadge.className = 'ft-badge gold';
      } else {
        whBadge.className = 'ft-badge hidden';
      }
    }
  }

  function setupVirtualJoystick(worldInst) {
    const toggleBtn = document.getElementById('joy-toggle');
    const pad = document.getElementById('joystick-pad');
    const knob = document.getElementById('joystick-knob');
    if (!toggleBtn || !pad || !knob) return;

    let activePointerId = null;
    const maxR = 36;

    toggleBtn.addEventListener('click', () => {
      const open = pad.classList.toggle('hidden');
      toggleBtn.classList.toggle('active', !open);
      if (open) {
        worldInst.setJoystickVector(0, 0);
        knob.style.transform = 'translate(0px, 0px)';
      }
    });

    const updateStick = (clientX, clientY) => {
      const rect = pad.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      worldInst.setJoystickVector(dx / maxR, dy / maxR);
    };

    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      activePointerId = e.pointerId;
      pad.setPointerCapture(e.pointerId);
      updateStick(e.clientX, e.clientY);
    }, { passive: false });

    pad.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePointerId) return;
      e.preventDefault();
      updateStick(e.clientX, e.clientY);
    }, { passive: false });

    const endStick = (e) => {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
      knob.style.transform = 'translate(0px, 0px)';
      worldInst.setJoystickVector(0, 0);
    };
    pad.addEventListener('pointerup', endStick);
    pad.addEventListener('pointercancel', endStick);
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (world) {
      world.update(dt);
      world.render();
    }
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
