/* ============================================================================
 * EduHub LMS — Nông trại Từ vựng (Avatar-style)
 * Module: world.js — Canvas 2D 24×16, BFS Pathfinding, Y-Sorting, 5-layer Avatar,
 *                    Pet Follower, NPCs, Sparkles, Virtual Joystick & WASD
 * ============================================================================ */
(function (global) {
  'use strict';

  const COLS = 24;
  const ROWS = 16;
  const TILE = 56;
  const WORLD_W = COLS * TILE;
  const WORLD_H = ROWS * TILE;

  // 12 Garden plot grid positions (4 cols x 3 rows with 1-tile dirt walkways between all plots)
  const PLOT_COORDS = [
    { plotId: 1,  tx: 3, ty: 7 },  { plotId: 2,  tx: 5, ty: 7 },  { plotId: 3,  tx: 7, ty: 7 },  { plotId: 4,  tx: 9, ty: 7 },
    { plotId: 5,  tx: 3, ty: 9 },  { plotId: 6,  tx: 5, ty: 9 },  { plotId: 7,  tx: 7, ty: 9 },  { plotId: 8,  tx: 9, ty: 9 },
    { plotId: 9,  tx: 3, ty: 11 }, { plotId: 10, tx: 5, ty: 11 }, { plotId: 11, tx: 7, ty: 11 }, { plotId: 12, tx: 9, ty: 11 }
  ];

  // Tile types for ground rendering
  // 0: grass, 1: stone road, 2: garden soil border, 3: water, 4: wooden bridge/dock, 5: pasture dirt, 6: flower meadow
  const groundGrid = [];
  const walkableGrid = [];

  function buildMapGrids() {
    for (let y = 0; y < ROWS; y++) {
      groundGrid[y] = [];
      walkableGrid[y] = [];
      for (let x = 0; x < COLS; x++) {
        // Default grass & walkable
        let g = 0;
        let w = 1;

        // Outer boundary hedge (non-walkable)
        if (x === 0 || x === COLS - 1 || y === 0 || y === ROWS - 1) {
          w = 0;
        }

        // Main stone-paved horizontal road (y = 4..5)
        if ((y === 4 || y === 5) && x >= 1 && x <= 22) g = 1;
        // Main vertical road separating garden and pens/pond (x = 12..13)
        if ((x === 12 || x === 13) && y >= 4 && y <= 14) g = 1;
        // Starfruit tree plaza
        if (x >= 15 && x <= 21 && y >= 1 && y <= 4) g = 1;

        // Garden soil walkway area
        if (x >= 2 && x <= 10 && y >= 6 && y <= 12) g = 2;

        // Flower meadow bottom-left
        if (x >= 2 && x <= 10 && y >= 13 && y <= 14) g = 6;

        // Cow pen (x=16..21, y=6..8) & Pig pen (x=16..21, y=9..10)
        if (x >= 16 && x <= 21 && y >= 6 && y <= 10) {
          g = 5;
          w = 0; // fenced pen interior
        }

        // Fish Pond (x=15..20, y=12..14) — SOLID WATER (non-walkable!)
        if (x >= 15 && x <= 20 && y >= 12 && y <= 14) {
          g = 3;
          w = 0;
        }

        // Wooden Dock / Bridge protruding into pond (walkable!)
        if ((x === 17 || x === 18) && y === 12) {
          g = 4;
          w = 1;
        }

        // Barn / Warehouse solid base (x=2..5, y=2..3); behind barn y=1 IS walkable for Y-sorting
        if (x >= 2 && x <= 5 && y >= 2 && y <= 3) {
          w = 0;
        }

        // Order board (x=8..9, y=2) & NPC Kevin spot (10,2)
        if ((x === 8 || x === 9 || x === 10) && y === 2) {
          w = 0;
        }

        // Starfruit Tree trunk base ONLY (x=17..18, y=3)
        // Tiles behind trunk (y=1..2, x=15..20) remain WALKABLE so avatar can walk behind canopy!
        if ((x === 17 || x === 18) && y === 3) {
          w = 0;
        }

        // Rest bench bottom-left (x=5..6, y=13)
        if ((x === 5 || x === 6) && y === 13) {
          w = 0;
        }

        groundGrid[y][x] = g;
        walkableGrid[y][x] = w;
      }
    }

    // Mark the 12 individual plot centers as non-walkable so player walks cleanly beside them
    PLOT_COORDS.forEach(p => {
      walkableGrid[p.ty][p.tx] = 0;
    });
  }

  buildMapGrids();

  function isWalkableTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return false;
    return walkableGrid[ty][tx] === 1;
  }

  /**
   * BFS Pathfinding on the 24x16 grid (4-directional + smooth corner safety)
   */
  function findPathBFS(startX, startY, goalX, goalY, allowGoalAdjacent = false) {
    const sx = Math.max(1, Math.min(COLS - 2, Math.floor(startX)));
    const sy = Math.max(1, Math.min(ROWS - 2, Math.floor(startY)));
    let gx = Math.max(1, Math.min(COLS - 2, Math.floor(goalX)));
    let gy = Math.max(1, Math.min(ROWS - 2, Math.floor(goalY)));

    const key = (x, y) => `${x},${y}`;

    // If goal tile is not walkable, find nearest walkable neighbor to goal (or closest to player)
    if (!isWalkableTile(gx, gy)) {
      if (!allowGoalAdjacent) {
        // Still snap to nearest walkable tile within radius 2 so tapping near water edge works cleanly
        allowGoalAdjacent = true;
      }
      let best = null;
      let bestScore = Infinity;
      for (let r = 1; r <= 3; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            const nx = gx + dx;
            const ny = gy + dy;
            if (isWalkableTile(nx, ny)) {
              const dGoal = Math.hypot(dx, dy);
              const dStart = Math.hypot(nx - sx, ny - sy);
              const score = dGoal * 10 + dStart * 0.25;
              if (score < bestScore) {
                bestScore = score;
                best = { x: nx, y: ny };
              }
            }
          }
        }
        if (best) break;
      }
      if (!best) return [];
      gx = best.x;
      gy = best.y;
    }

    if (sx === gx && sy === gy) return [{ x: gx + 0.5, y: gy + 0.5 }];

    const queue = [{ x: sx, y: sy }];
    const visited = new Set([key(sx, sy)]);
    const parent = new Map();
    const dirs = [
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 }
    ];

    let found = false;
    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.x === gx && cur.y === gy) {
        found = true;
        break;
      }
      for (let i = 0; i < dirs.length; i++) {
        const nx = cur.x + dirs[i].dx;
        const ny = cur.y + dirs[i].dy;
        const k = key(nx, ny);
        if (!visited.has(k) && isWalkableTile(nx, ny)) {
          visited.add(k);
          parent.set(k, cur);
          queue.push({ x: nx, y: ny });
        }
      }
    }

    if (!found) return [];

    const path = [];
    let cur = { x: gx, y: gy };
    while (cur && !(cur.x === sx && cur.y === sy)) {
      path.push({ x: cur.x + 0.5, y: cur.y + 0.5 });
      cur = parent.get(key(cur.x, cur.y));
    }
    path.reverse();
    return path;
  }

  /* ==========================================================================
   * WORLD ENGINE CLASS
   * ========================================================================== */
  class AvatarWorld {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};

      this.viewW = 800;
      this.viewH = 500;
      this.dpr = 1;

      this.cam = { x: 0, y: 0 };
      this.path = [];
      this.pendingInteraction = null;
      this.fastTravelBoost = false;
      this.tapRipple = null;

      this.keys = {};
      this.joyVec = { x: 0, y: 0 };
      this.walkPhase = 0;
      this.stepSoundTimer = 0;
      this.time = 0;

      // Pet trail history (14 historical points)
      this.petTrail = [];
      this.petPos = { x: 11.6, y: 5.5, dir: 'right' };

      // Nearby interactable for Context Bubble
      this.nearestTarget = null;
      this.lastSavePosAt = 0;

      // Ambient particles (butterflies, sparkles)
      this.butterflies = [
        { x: 4.5, y: 13.5, phase: 0, color: '#fde047' },
        { x: 8.5, y: 13.2, phase: 2.1, color: '#f472b6' },
        { x: 19.5, y: 2.2, phase: 4.2, color: '#38bdf8' }
      ];

      this.initPlayerTrail();
      this.resize();
      this.bindInputs();
    }

    get state() {
      return global.EduHubFarmState.getState();
    }

    initPlayerTrail() {
      const p = this.state.world.player;
      this.petTrail = [];
      for (let i = 0; i < 15; i++) {
        this.petTrail.push({ x: p.x - 0.7, y: p.y });
      }
      this.petPos.x = p.x - 0.75;
      this.petPos.y = p.y;
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.viewW = Math.max(320, rect.width || global.innerWidth);
      this.viewH = Math.max(240, rect.height || global.innerHeight);
      this.dpr = Math.min(global.devicePixelRatio || 1, 2.5);
      this.canvas.width = Math.round(this.viewW * this.dpr);
      this.canvas.height = Math.round(this.viewH * this.dpr);
      this.snapCamera();
    }

    snapCamera() {
      const p = this.state.world.player;
      const targetX = p.x * TILE - this.viewW / 2;
      const targetY = p.y * TILE - this.viewH / 2;
      this.cam.x = this.clampCam(targetX, WORLD_W - this.viewW);
      this.cam.y = this.clampCam(targetY, WORLD_H - this.viewH);
    }

    clampCam(val, maxVal) {
      if (maxVal <= 0) return maxVal / 2; // center map if viewport larger than world
      return Math.max(0, Math.min(maxVal, val));
    }

    bindInputs() {
      // Unified Pointer Events for Touch (iPad) & Mouse
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.callbacks.isModalOpen && this.callbacks.isModalOpen()) return;
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const wx = (sx + this.cam.x) / TILE;
        const wy = (sy + this.cam.y) / TILE;
        this.handleWorldTap(wx, wy);
      }, { passive: false });

      // Keyboard WASD / Arrows + Space / Enter
      global.addEventListener('keydown', (e) => {
        if (this.callbacks.isModalOpen && this.callbacks.isModalOpen()) return;
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

        const code = e.code;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(code)) {
          e.preventDefault();
          this.keys[code] = true;
          this.path = [];
          this.pendingInteraction = null;
          this.fastTravelBoost = false;
        }
        if (code === 'Space' || code === 'Enter') {
          if (this.nearestTarget) {
            e.preventDefault();
            this.triggerInteraction(this.nearestTarget);
          }
        }
      });

      global.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });
    }

    setJoystickVector(vx, vy) {
      this.joyVec.x = vx;
      this.joyVec.y = vy;
      if (Math.hypot(vx, vy) > 0.15) {
        this.path = [];
        this.pendingInteraction = null;
        this.fastTravelBoost = false;
      }
    }

    getInteractables() {
      const s = this.state;
      const list = [];

      // 1. 12 Garden Plots
      PLOT_COORDS.forEach(pc => {
        const plot = s.plots.find(p => p.plotId === pc.plotId);
        if (!plot) return;
        let label = '🌱 Gieo hạt';
        let accent = '#16a34a';
        if (plot.stage === 4) {
          label = '✨ Thu hoạch';
          accent = '#eab308';
        } else if (plot.stage > 0) {
          if (plot.status === 'boss') { label = '👑 Diệt Sâu Chúa'; accent = '#9333ea'; }
          else if (plot.status === 'pest') { label = '🐛 Bắt sâu'; accent = '#ef4444'; }
          else if (plot.status === 'thirsty') { label = '💧 Tưới nước'; accent = '#0284c7'; }
          else { label = '☀️ Nắng vàng'; accent = '#f59e0b'; }
        }
        list.push({
          id: `plot_${pc.plotId}`,
          type: 'plot',
          plotId: pc.plotId,
          x: pc.tx + 0.5,
          y: pc.ty + 0.5,
          hitRadius: 0.72,
          interactDist: 1.6,
          label,
          accent
        });
      });

      // 2. Warehouse / Barn
      list.push({
        id: 'warehouse',
        type: 'warehouse',
        x: 3.9,
        y: 3.4,
        standX: 3.5,
        standY: 4.5,
        hitRadius: 1.7,
        interactDist: 1.9,
        label: '📦 Mở Nhà Kho',
        accent: '#b45309'
      });

      // 3. Order Board + NPC Kevin
      list.push({
        id: 'kevin',
        type: 'kevin',
        x: 9.8,
        y: 2.7,
        standX: 10.5,
        standY: 3.8,
        hitRadius: 1.4,
        interactDist: 1.85,
        label: '💬 Kevin & Đơn hàng',
        accent: '#2563eb'
      });

      // 4. Starfruit Tree
      const crowActive = Boolean(s.starfruitTree && s.starfruitTree.crowEventActive);
      const fruitsReady = (s.starfruitTree && s.starfruitTree.fruitsReady) || 0;
      list.push({
        id: 'starfruit',
        type: 'starfruit',
        x: 18.0,
        y: 3.2,
        standX: 18.0,
        standY: 4.4,
        hitRadius: 1.55,
        interactDist: 2.0,
        label: crowActive ? '🐦 Quạ & Cây Khế' : (fruitsReady > 0 ? '⭐ Hái Khế Vàng' : '🌳 Thăm Cây Khế'),
        accent: '#d97706'
      });

      // 5. NPC Teacher Visit (under Starfruit Tree)
      if (s.world.teacherVisit && s.world.teacherVisit.active) {
        list.push({
          id: 'teacher',
          type: 'teacher',
          x: 20.5,
          y: 3.5,
          standX: 20.5,
          standY: 4.5,
          hitRadius: 0.95,
          interactDist: 1.65,
          label: '🎁 Quà Giáo Viên',
          accent: '#ec4899'
        });
      }

      // 6. Sparkle Pickups
      (s.world.dailyPickups || []).forEach(pk => {
        if (pk.collected) return;
        list.push({
          id: `pickup_${pk.id}`,
          type: 'pickup',
          pickupId: pk.id,
          x: pk.x + 0.5,
          y: pk.y + 0.5,
          hitRadius: 0.75,
          interactDist: 1.5,
          label: pk.type === 'mini_quiz' ? '✨ Đố nhanh 5s' : '✨ Nhặt kho báu',
          accent: '#f59e0b'
        });
      });

      // 7. Cow Pen (Phase 3 — live status label)
      const cows = (s.animals && s.animals.cows) || [];
      const hasSickCow = cows.some(c => c.status === 'sick');
      const hasMilkReady = cows.some(c => c.status === 'healthy' && c.hunger >= 50 && (!c.milkReadyAt || Date.now() >= c.milkReadyAt));
      list.push({
        id: 'cow_pen',
        type: 'cow_pen',
        x: 18.2,
        y: 7.3,
        standX: 14.5,
        standY: 7.5,
        hitRadius: 2.3,
        interactDist: 3.1,
        label: hasSickCow ? '💊 Chữa bệnh Bò' : (hasMilkReady ? '🥛 Vắt sữa Bò' : '🐄 Chuồng Bò'),
        accent: hasSickCow ? '#9333ea' : '#0d9488'
      });

      // 8. Pig Pen (Phase 3 — live status label)
      const pig = s.animals && s.animals.pigs && s.animals.pigs[0];
      const pigExport = pig && pig.weightKg >= (pig.targetKg || 100);
      list.push({
        id: 'pig_pen',
        type: 'pig_pen',
        x: 18.2,
        y: 9.8,
        standX: 14.5,
        standY: 9.8,
        hitRadius: 2.1,
        interactDist: 3.1,
        label: pigExport ? '🏆 Xuất chuồng 100kg' : (pig && pig.isMuddy ? '🚿 Tắm bùn Heo' : '🎙️ Đọc tăng cân Heo'),
        accent: pigExport ? '#ca8a04' : '#db2777'
      });

      // 9. Wooden Dock / Fish Pond (Phase 2 — tapping dock or pond water opens Pond Hub!)
      const pondFish = (s.pond && s.pond.fish) || [];
      const dueFish = pondFish.filter(f => f.nextReviewAt && Date.now() >= f.nextReviewAt).length;
      list.push({
        id: 'pond_dock',
        type: 'pond_dock',
        x: 18.0,
        y: 12.6,
        standX: 17.5,
        standY: 12.4,
        hitRadius: 2.2,
        interactDist: 2.0,
        label: dueFish > 0 ? `🐟 Cho cá ăn (${dueFish}) / 🎣 Câu cá` : '🎣 Cầu Câu Cá & Ao SRS',
        accent: '#0284c7'
      });

      return list;
    }

    handleWorldTap(wx, wy) {
      if (wx < 0.5 || wx > COLS - 0.5 || wy < 0.5 || wy > ROWS - 0.5) return;

      const targets = this.getInteractables();
      let tappedTarget = null;
      let bestDist = Infinity;

      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const d = Math.hypot(wx - t.x, wy - t.y);
        if (d <= t.hitRadius && d < bestDist) {
          bestDist = d;
          tappedTarget = t;
        }
      }

      const p = this.state.world.player;
      this.fastTravelBoost = false;

      if (tappedTarget) {
        this.tapRipple = { x: tappedTarget.x, y: tappedTarget.y, t: 0, color: tappedTarget.accent };
        if (global.EduHubFarmAudio) global.EduHubFarmAudio.SFX.pop();

        // Already within reach? Interact immediately!
        if (Math.hypot(p.x - tappedTarget.x, p.y - tappedTarget.y) <= tappedTarget.interactDist) {
          this.path = [];
          this.pendingInteraction = null;
          this.triggerInteraction(tappedTarget);
          return;
        }

        const gx = tappedTarget.standX != null ? tappedTarget.standX : tappedTarget.x;
        const gy = tappedTarget.standY != null ? tappedTarget.standY : tappedTarget.y;
        const path = findPathBFS(p.x, p.y, gx, gy, true);
        if (path.length > 0) {
          this.path = path;
          this.pendingInteraction = tappedTarget;
        }
        return;
      }

      // Tap-to-move on ground
      const path = findPathBFS(p.x, p.y, wx, wy, true);
      if (path.length > 0) {
        const end = path[path.length - 1];
        this.tapRipple = { x: end.x, y: end.y, t: 0, color: '#22c55e' };
        this.path = path;
        this.pendingInteraction = null;
        if (global.EduHubFarmAudio) global.EduHubFarmAudio.SFX.pop();
      }
    }

    fastTravelTo(zone) {
      const p = this.state.world.player;
      const destMap = {
        garden:    { x: 6.5,  y: 8.5 },
        barn:      { x: 14.5, y: 8.5 },
        pond:      { x: 17.5, y: 12.4 },
        warehouse: { x: 3.5,  y: 4.5 },
        starfruit: { x: 18.0, y: 4.5 }
      };
      const dest = destMap[zone];
      if (!dest) return;
      const path = findPathBFS(p.x, p.y, dest.x, dest.y, true);
      this.path = path;
      this.pendingInteraction = null;
      this.fastTravelBoost = true;
      this.tapRipple = { x: dest.x, y: dest.y, t: 0, color: '#38bdf8' };
      if (global.EduHubFarmAudio) global.EduHubFarmAudio.SFX.pop();
    }

    triggerInteraction(target) {
      if (!target) return;
      if (this.callbacks.onInteract) {
        this.callbacks.onInteract(target);
      }
    }

    update(dt) {
      this.time += dt;
      const p = this.state.world.player;
      const baseSpeed = p.speed || 4.2;
      let moveX = 0;
      let moveY = 0;
      let moving = false;

      // Manual keyboard or joystick input
      if (this.keys.ArrowUp || this.keys.KeyW) moveY -= 1;
      if (this.keys.ArrowDown || this.keys.KeyS) moveY += 1;
      if (this.keys.ArrowLeft || this.keys.KeyA) moveX -= 1;
      if (this.keys.ArrowRight || this.keys.KeyD) moveX += 1;

      if (Math.hypot(this.joyVec.x, this.joyVec.y) > 0.12) {
        moveX = this.joyVec.x;
        moveY = this.joyVec.y;
      }

      if (Math.hypot(moveX, moveY) > 0.05) {
        const len = Math.hypot(moveX, moveY);
        const nx = moveX / Math.max(1, len);
        const ny = moveY / Math.max(1, len);
        const step = baseSpeed * dt;
        const candX = p.x + nx * step;
        const candY = p.y + ny * step;

        // Axis-separated collision sliding
        if (this.canStandAt(candX, p.y)) p.x = candX;
        if (this.canStandAt(p.x, candY)) p.y = candY;

        this.updateDir(nx, ny);
        moving = true;
      } else if (this.path.length > 0) {
        const wp = this.path[0];
        const dx = wp.x - p.x;
        const dy = wp.y - p.y;
        const dist = Math.hypot(dx, dy);
        const speed = this.fastTravelBoost ? baseSpeed * 1.85 : baseSpeed;
        const step = speed * dt;

        if (dist <= step) {
          p.x = wp.x;
          p.y = wp.y;
          this.path.shift();
          if (this.path.length === 0) {
            this.fastTravelBoost = false;
            if (this.pendingInteraction) {
              const target = this.pendingInteraction;
              this.pendingInteraction = null;
              this.triggerInteraction(target);
            }
          }
        } else {
          p.x += (dx / dist) * step;
          p.y += (dy / dist) * step;
          this.updateDir(dx, dy);
        }
        moving = true;
      }

      // Walk animation & footstep SFX + Pet trail recording
      if (moving) {
        this.walkPhase += dt * (this.fastTravelBoost ? 15 : 10);
        this.stepSoundTimer += dt;
        if (this.stepSoundTimer >= (this.fastTravelBoost ? 0.2 : 0.3)) {
          this.stepSoundTimer = 0;
          if (global.EduHubFarmAudio) global.EduHubFarmAudio.SFX.footstep();
        }

        // Record trail point when moved noticeably
        const last = this.petTrail[this.petTrail.length - 1];
        if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 0.08) {
          this.petTrail.push({ x: p.x, y: p.y });
          if (this.petTrail.length > 15) this.petTrail.shift();
        }

        // Periodically persist player coordinates
        if (this.time - this.lastSavePosAt > 1.2) {
          this.lastSavePosAt = this.time;
          global.EduHubFarmState.saveState(false);
        }
      } else {
        this.walkPhase = 0;
      }

      // Smoothly move Pet toward tail of player trail
      if (this.petTrail.length > 0) {
        const anchor = this.petTrail[0];
        const pdx = anchor.x - this.petPos.x;
        const pdy = anchor.y - this.petPos.y;
        const pDist = Math.hypot(pdx, pdy);
        if (pDist > 0.06) {
          const petSpeed = Math.min(pDist, (this.fastTravelBoost ? 7.2 : 4.1) * dt);
          this.petPos.x += (pdx / pDist) * petSpeed;
          this.petPos.y += (pdy / pDist) * petSpeed;
          if (Math.abs(pdx) > 0.02) this.petPos.dir = pdx < 0 ? 'left' : 'right';
        }
      }

      // Update tap ripple
      if (this.tapRipple) {
        this.tapRipple.t += dt;
        if (this.tapRipple.t > 0.75) this.tapRipple = null;
      }

      // Smooth camera follow
      const targetCamX = this.clampCam(p.x * TILE - this.viewW / 2, WORLD_W - this.viewW);
      const targetCamY = this.clampCam(p.y * TILE - this.viewH / 2, WORLD_H - this.viewH);
      const lerp = Math.min(1, dt * 8.5);
      this.cam.x += (targetCamX - this.cam.x) * lerp;
      this.cam.y += (targetCamY - this.cam.y) * lerp;

      // Find closest interactable within reach for Context Bubble
      this.updateNearestTarget();
    }

    canStandAt(x, y) {
      const r = 0.24;
      return isWalkableTile(Math.floor(x - r), Math.floor(y - r))
          && isWalkableTile(Math.floor(x + r), Math.floor(y - r))
          && isWalkableTile(Math.floor(x - r), Math.floor(y + r))
          && isWalkableTile(Math.floor(x + r), Math.floor(y + r));
    }

    updateDir(dx, dy) {
      const p = this.state.world.player;
      if (Math.abs(dx) > Math.abs(dy)) {
        p.dir = dx < 0 ? 'left' : 'right';
      } else {
        p.dir = dy < 0 ? 'up' : 'down';
      }
    }

    updateNearestTarget() {
      const p = this.state.world.player;
      const targets = this.getInteractables();
      let best = null;
      let bestDist = Infinity;
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const d = Math.hypot(p.x - t.x, p.y - t.y);
        if (d <= t.interactDist && d < bestDist) {
          bestDist = d;
          best = t;
        }
      }
      this.nearestTarget = best;

      if (this.callbacks.onContextBubble) {
        if (best) {
          const sx = best.x * TILE - this.cam.x;
          const sy = best.y * TILE - this.cam.y - 46;
          this.callbacks.onContextBubble({ target: best, screenX: sx, screenY: sy });
        } else {
          this.callbacks.onContextBubble(null);
        }
      }
    }

    /* ========================================================================
     * RENDERING (Ground -> Y-Sorted Entities -> Overlays)
     * ======================================================================== */
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Background lush meadow outside map bounds
      ctx.fillStyle = '#5bb85d';
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      ctx.save();
      ctx.translate(-Math.round(this.cam.x), -Math.round(this.cam.y));

      this.drawGround(ctx);
      this.drawPathPreview(ctx);
      this.drawGardenBeds(ctx);
      this.drawPenFencesAndPondDetails(ctx);

      // Build Y-sorted drawable list (sorted strictly by foot y!)
      const entities = this.collectYSortedEntities();
      entities.sort((a, b) => a.sortY - b.sortY);
      for (let i = 0; i < entities.length; i++) {
        entities[i].draw(ctx);
      }

      this.drawButterflies(ctx);
      this.drawTapRipple(ctx);

      ctx.restore();
      ctx.restore();
    }

    drawGround(ctx) {
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const px = x * TILE;
          const py = y * TILE;
          const g = groundGrid[y][x];

          if (g === 0 || g === 6) {
            ctx.fillStyle = ((x + y) % 2 === 0) ? '#7dd869' : '#73cf5f';
            ctx.fillRect(px, py, TILE, TILE);
            // Soft grass tufts
            if ((x * 13 + y * 7) % 5 === 0) {
              ctx.fillStyle = '#5ab84c';
              ctx.fillRect(px + 12, py + 18, 4, 7);
              ctx.fillRect(px + 18, py + 15, 4, 10);
            }
            if (g === 6 && ((x * 5 + y * 3) % 2 === 0)) {
              // Flowers in meadow
              const fColors = ['#fb7185', '#fde047', '#f472b6', '#ffffff'];
              ctx.fillStyle = fColors[(x + y) % fColors.length];
              ctx.beginPath();
              ctx.arc(px + 18 + (x % 3) * 8, py + 24 + (y % 2) * 10, 4.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#facc15';
              ctx.beginPath();
              ctx.arc(px + 18 + (x % 3) * 8, py + 24 + (y % 2) * 10, 1.8, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (g === 1) {
            // Stone-paved dirt road
            ctx.fillStyle = '#e8d5b0';
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = '#dcc59a';
            this.roundRect(ctx, px + 5, py + 6, 20, 18, 5);
            ctx.fill();
            this.roundRect(ctx, px + 29, py + 28, 21, 20, 5);
            ctx.fill();
            ctx.fillStyle = '#efe0c0';
            this.roundRect(ctx, px + 29, py + 6, 18, 16, 5);
            ctx.fill();
          } else if (g === 2) {
            // Garden dirt walkway
            ctx.fillStyle = '#c8a97e';
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = '#be9c6e';
            ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
          } else if (g === 3) {
            // Animated fish pond water
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px, py, TILE, TILE);
            const wave = Math.sin(this.time * 2.5 + x * 0.9 + y * 1.1) * 4;
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            this.roundRect(ctx, px + 10 + wave, py + 16, 22, 4, 2);
            ctx.fill();
            this.roundRect(ctx, px + 22 - wave, py + 36, 18, 3.5, 2);
            ctx.fill();
          } else if (g === 4) {
            // Wooden fishing dock
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = '#92400e';
            ctx.fillRect(px + 2, py, TILE - 4, TILE - 6);
            ctx.fillStyle = '#b45309';
            for (let p = 0; p < 4; p++) {
              ctx.fillRect(px + 4, py + 3 + p * 12, TILE - 8, 9);
            }
            // Dock posts
            ctx.fillStyle = '#78350f';
            ctx.fillRect(px + 4, py + TILE - 14, 7, 12);
            ctx.fillRect(px + TILE - 11, py + TILE - 14, 7, 12);
          } else if (g === 5) {
            // Animal pen grass/dirt
            ctx.fillStyle = y <= 8 ? '#a3d977' : '#d6b287';
            ctx.fillRect(px, py, TILE, TILE);
          }
        }
      }

      // Pond shore edge border
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 3;
      ctx.strokeRect(15 * TILE + 1.5, 12 * TILE + 1.5, 6 * TILE - 3, 3 * TILE - 3);

      // Garden wooden border frame
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 4;
      this.roundRect(ctx, 2 * TILE - 2, 6 * TILE - 2, 9 * TILE + 4, 7 * TILE + 4, 10);
      ctx.stroke();

      // Zone floor sign labels (subtle & clean)
      this.drawZoneSign(ctx, 6.5 * TILE, 6.25 * TILE, '🌱 VƯỜN 12 Ô ĐẤT');
      this.drawZoneSign(ctx, 18.8 * TILE, 5.65 * TILE, '🐄 CHUỒNG BÒ');
      this.drawZoneSign(ctx, 18.8 * TILE, 8.62 * TILE, '🐷 CHUỒNG LỢN');
      this.drawZoneSign(ctx, 18.0 * TILE, 11.65 * TILE, '🎣 CẦU GỖ & AO CÁ');
    }

    drawZoneSign(ctx, cx, cy, text) {
      ctx.save();
      ctx.font = '700 11px system-ui, -apple-system, sans-serif';
      const w = ctx.measureText(text).width + 16;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      this.roundRect(ctx, cx - w / 2, cy - 10, w, 20, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,53,15,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#451a03';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, cy + 0.5);
      ctx.restore();
    }

    drawPathPreview(ctx) {
      if (!this.path || this.path.length === 0) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      const p = this.state.world.player;
      ctx.moveTo(p.x * TILE, p.y * TILE);
      for (let i = 0; i < this.path.length; i++) {
        ctx.lineTo(this.path[i].x * TILE, this.path[i].y * TILE);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      const end = this.path[this.path.length - 1];
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(end.x * TILE, end.y * TILE, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawGardenBeds(ctx) {
      const s = this.state;
      const crops = global.EduHubFarmData.CROP_DEFS;

      PLOT_COORDS.forEach(pc => {
        const plot = s.plots.find(p => p.plotId === pc.plotId);
        const px = pc.tx * TILE;
        const py = pc.ty * TILE;
        const isTarget = this.nearestTarget && this.nearestTarget.id === `plot_${pc.plotId}`;
        const isBoss = plot && plot.stage > 0 && plot.status === 'boss';
        const isReview = plot && plot.isReviewSlot;

        // Soil bed
        ctx.save();
        ctx.fillStyle = (plot && plot.status === 'thirsty') ? '#a16207' : '#78350f';
        this.roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 11);
        ctx.fill();

        // Soil furrows
        ctx.fillStyle = (plot && plot.status === 'thirsty') ? '#b45309' : '#92400e';
        for (let r = 0; r < 3; r++) {
          this.roundRect(ctx, px + 8, py + 10 + r * 13, TILE - 16, 7, 3.5);
          ctx.fill();
        }

        // Border highlight: Boss purple > Target glow > Review golden > normal
        if (isBoss) {
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 3.5;
        } else if (isTarget) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.5;
        } else if (isReview) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3;
        } else {
          ctx.strokeStyle = '#5c2808';
          ctx.lineWidth = 2;
        }
        this.roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 11);
        ctx.stroke();

        // Plot number / review star badge
        ctx.font = '700 10px system-ui, sans-serif';
        ctx.fillStyle = isReview ? '#fef08a' : 'rgba(255,255,255,0.75)';
        ctx.textAlign = 'left';
        ctx.fillText(isReview ? `★${pc.plotId}` : `#${pc.plotId}`, px + 7, py + 13);

        // Draw plant stage
        if (plot && plot.stage > 0) {
          const crop = crops[plot.crop] || crops.tomato;
          const cx = px + TILE / 2;
          const cy = py + TILE / 2 + 4;
          const sway = Math.sin(this.time * 3 + pc.plotId) * 2;

          if (plot.stage === 1) {
            // Seed / tiny shoot
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.ellipse(cx - 5 + sway * 0.4, cy - 2, 6, 3.5, -0.4, 0, Math.PI * 2);
            ctx.ellipse(cx + 5 + sway * 0.4, cy - 2, 6, 3.5, 0.4, 0, Math.PI * 2);
            ctx.fill();
          } else if (plot.stage === 2) {
            // Sprout
            ctx.strokeStyle = '#15803d';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx, cy + 8);
            ctx.quadraticCurveTo(cx + sway, cy - 2, cx + sway, cy - 10);
            ctx.stroke();
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.ellipse(cx - 8 + sway, cy - 7, 8, 5, -0.5, 0, Math.PI * 2);
            ctx.ellipse(cx + 8 + sway, cy - 9, 8, 5, 0.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (plot.stage === 3) {
            // Growing leafy plant with bud
            ctx.fillStyle = crop.leaf;
            ctx.beginPath();
            ctx.arc(cx + sway, cy - 5, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = crop.color;
            ctx.beginPath();
            ctx.arc(cx + sway, cy - 12, 5, 0, Math.PI * 2);
            ctx.fill();
          } else if (plot.stage === 4) {
            // Ripe harvestable crop + sparkles!
            ctx.fillStyle = crop.leaf;
            ctx.beginPath();
            ctx.arc(cx + sway, cy - 2, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '24px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(crop.icon, cx + sway, cy - 6 + Math.sin(this.time * 5 + pc.plotId) * 2);
          }

          // Status badge floating top-right of plot
          let badge = null;
          let badgeBg = null;
          if (plot.status === 'boss') { badge = '👑🐛'; badgeBg = '#7e22ce'; }
          else if (plot.status === 'pest') { badge = '🐛'; badgeBg = '#dc2626'; }
          else if (plot.status === 'thirsty') { badge = '💧'; badgeBg = '#0284c7'; }
          else if (plot.stage === 4) { badge = '✨'; badgeBg = '#ca8a04'; }

          if (badge) {
            const bob = Math.sin(this.time * 4.5 + pc.plotId) * 2.5;
            const bw = plot.status === 'boss' ? 38 : 26;
            const bx = px + TILE - bw + 2;
            ctx.fillStyle = badgeBg;
            this.roundRect(ctx, bx, py - 8 + bob, bw, 20, 10);
            ctx.fill();
            ctx.font = '12px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(badge, bx + bw / 2, py + 2 + bob);
          }
        } else {
          // Empty soil plus icon
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.font = '700 18px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('+', px + TILE / 2, py + TILE / 2 + 1);
        }
        ctx.restore();
      });
    }

    drawPenFencesAndPondDetails(ctx) {
      // Cow pen fence
      this.drawFenceBox(ctx, 16 * TILE, 6 * TILE, 6 * TILE, 3 * TILE);
      // Pig pen fence
      this.drawFenceBox(ctx, 16 * TILE, 9 * TILE, 6 * TILE, 2 * TILE);

      // Mud puddle in pig pen
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(19.5 * TILE, 10.2 * TILE, 34, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      // Trough in pig pen
      ctx.fillStyle = '#78350f';
      this.roundRect(ctx, 16.4 * TILE, 9.5 * TILE, 42, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      this.roundRect(ctx, 16.5 * TILE, 9.58 * TILE, 34, 10, 3);
      ctx.fill();

      // Milk bucket in cow pen
      ctx.fillStyle = '#e2e8f0';
      this.roundRect(ctx, 16.3 * TILE, 7.6 * TILE, 18, 20, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(16.3 * TILE + 3, 7.6 * TILE + 3, 12, 5);

      // Swimming Pond Fish rendered live from state.pond.fish (max 8, colored by species & SRS bubble!)
      const fishList = (this.state.pond && this.state.pond.fish) || [];
      const fishDefs = (global.EduHubFarmData && global.EduHubFarmData.FISH_DEFS) || {};
      const now = Date.now();
      fishList.slice(0, 8).forEach((f, i) => {
        const def = fishDefs[f.species] || { color: '#fb923c', tail: '#fed7aa' };
        const angle = this.time * (0.45 + (i % 3) * 0.12) + i * 1.45;
        const fx = (16.0 + ((Math.sin(angle) + 1) * 2.15)) * TILE;
        const fy = (13.3 + Math.cos(angle * 1.25 + i) * 0.95) * TILE;
        const facingLeft = Math.cos(angle) < 0;
        const isDue = f.nextReviewAt && now >= f.nextReviewAt;
        const isDeep = f.nextReviewAt && (now - f.nextReviewAt) > 7 * 86400 * 1000;

        ctx.save();
        ctx.translate(fx, fy);
        if (isDeep) ctx.globalAlpha = 0.52; // swimming deeper when forgotten long (Safe Fail)

        // Golden Koi shimmer aura
        if (f.species === 'koi_gold' || f.level >= 3) {
          ctx.fillStyle = 'rgba(250,204,21,0.34)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        if (facingLeft) ctx.scale(-1, 1);
        const sz = f.level >= 3 ? 1.22 : (f.level === 2 ? 1.08 : 0.95);
        ctx.scale(sz, sz);
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = def.tail;
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(-16, -5.5);
        ctx.lineTo(-16, 5.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(5, -1.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Floating SRS reminder bubble when due!
        if (isDue) {
          const bb = Math.sin(this.time * 4 + i) * 2.5;
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, -16 + bb, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#0369a1';
          ctx.font = '800 10px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', 0, -15.5 + bb);
        }
        ctx.restore();
      });
    }

    drawFenceBox(ctx, x, y, w, h) {
      ctx.save();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 5;
      ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
      ctx.fillStyle = '#78350f';
      for (let px = x; px <= x + w; px += TILE) {
        ctx.fillRect(px - 4, y - 4, 8, 14);
        ctx.fillRect(px - 4, y + h - 10, 8, 14);
      }
      ctx.restore();
    }

    /* ========================================================================
     * Y-SORTED ENTITIES (Trees, Barn, NPCs, Animals, Pickups, Player, Pet)
     * ======================================================================== */
    collectYSortedEntities() {
      const list = [];
      const s = this.state;
      const p = s.world.player;
      const decor = (p.avatar && p.avatar.decor) || [];

      // Border bushes along top/bottom/sides
      for (let bx = 1; bx < COLS - 1; bx += 2) {
        list.push({
          sortY: 0.9,
          draw: (ctx) => this.drawBush(ctx, (bx + 0.5) * TILE, 0.55 * TILE)
        });
        list.push({
          sortY: 15.8,
          draw: (ctx) => this.drawBush(ctx, (bx + 0.5) * TILE, 15.45 * TILE)
        });
      }

      // 1. Barn / Warehouse (sortY = 3.95 -> player behind y=1.5 is occluded by roof, player in front y=4.5 stands in front!)
      list.push({
        sortY: 3.95,
        draw: (ctx) => this.drawWarehouse(ctx, 2 * TILE, 1.35 * TILE)
      });

      // 2. Order Board + NPC Kevin
      list.push({
        sortY: 2.95,
        draw: (ctx) => this.drawOrderBoard(ctx, 8 * TILE, 1.45 * TILE)
      });
      list.push({
        sortY: 2.98,
        draw: (ctx) => this.drawNPCKevin(ctx, 10.5 * TILE, 2.85 * TILE)
      });

      // 3. Starfruit Tree (sortY = 3.85 — trunk sits at y=3..3.85; walkable behind at y=1.5..2.5!)
      list.push({
        sortY: 3.85,
        draw: (ctx) => this.drawStarfruitTree(ctx, 18.0 * TILE, 3.85 * TILE)
      });

      // Optional Garden Decor from Shop
      if (decor.includes('lanterns')) {
        [
          { x: 1.6, y: 6.2 }, { x: 10.8, y: 6.2 }, { x: 1.6, y: 12.2 }, { x: 10.8, y: 12.2 }
        ].forEach(l => {
          list.push({
            sortY: l.y,
            draw: (ctx) => this.drawLantern(ctx, l.x * TILE, l.y * TILE)
          });
        });
      }
      if (decor.includes('flower_arch')) {
        list.push({
          sortY: 4.1,
          draw: (ctx) => this.drawFlowerArch(ctx, 15.5 * TILE, 4.0 * TILE)
        });
      }

      // 4. NPC Teacher Visit (under Starfruit Tree)
      if (s.world.teacherVisit && s.world.teacherVisit.active) {
        list.push({
          sortY: 3.7,
          draw: (ctx) => this.drawNPCTeacher(ctx, 20.5 * TILE, 3.65 * TILE)
        });
      }

      // 5. Rest Bench bottom-left
      list.push({
        sortY: 13.75,
        draw: (ctx) => this.drawBench(ctx, 5.0 * TILE, 13.1 * TILE)
      });

      // 6. Chibi Cows (live from state.animals.cows, up to 3) & Pig inside pens
      const cowSpots = [
        { x: 17.8, y: 7.2, phase: 0 },
        { x: 20.1, y: 7.8, phase: 1.8 },
        { x: 19.0, y: 6.7, phase: 3.2 }
      ];
      const cows = (s.animals && s.animals.cows) || [];
      cows.slice(0, 3).forEach((cow, idx) => {
        const sp = cowSpots[idx] || cowSpots[0];
        list.push({
          sortY: sp.y + 0.2,
          draw: (ctx) => this.drawChibiCow(ctx, sp.x * TILE, sp.y * TILE, sp.phase, cow)
        });
      });

      const pig = s.animals && s.animals.pigs && s.animals.pigs[0];
      list.push({
        sortY: 10.1,
        draw: (ctx) => this.drawChibiPig(ctx, 18.2 * TILE, 10.0 * TILE, pig)
      });

      // 7. Daily Sparkle Pickups
      (s.world.dailyPickups || []).forEach(pk => {
        if (pk.collected) return;
        list.push({
          sortY: pk.y + 0.6,
          draw: (ctx) => this.drawSparklePickup(ctx, (pk.x + 0.5) * TILE, (pk.y + 0.5) * TILE, pk)
        });
      });

      // 8. Pet Follower
      if (p.avatar && p.avatar.pet) {
        list.push({
          sortY: this.petPos.y,
          draw: (ctx) => this.drawPetFollower(ctx, this.petPos.x * TILE, this.petPos.y * TILE, p.avatar.pet)
        });
      }

      // 9. Player 5-Layer Avatar
      list.push({
        sortY: p.y,
        draw: (ctx) => this.drawAvatar5Layers(ctx, p.x * TILE, p.y * TILE, p)
      });

      return list;
    }

    drawBush(ctx, cx, cy) {
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.arc(cx - 14, cy + 4, 17, 0, Math.PI * 2);
      ctx.arc(cx + 14, cy + 4, 17, 0, Math.PI * 2);
      ctx.arc(cx, cy - 5, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#43a047';
      ctx.beginPath();
      ctx.arc(cx - 4, cy - 8, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    drawWarehouse(ctx, x, y) {
      const w = 4 * TILE;
      const h = 2.6 * TILE;
      ctx.save();
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h, w * 0.52, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      // Walls
      ctx.fillStyle = '#fef3c7';
      this.roundRect(ctx, x + 12, y + 48, w - 24, h - 48, 8);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Wooden barn door
      ctx.fillStyle = '#b45309';
      this.roundRect(ctx, x + w / 2 - 26, y + h - 56, 52, 56, 6);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 22, y + h - 52);
      ctx.lineTo(x + w / 2 + 22, y + h - 4);
      ctx.moveTo(x + w / 2 + 22, y + h - 52);
      ctx.lineTo(x + w / 2 - 22, y + h - 4);
      ctx.stroke();
      // Red pitched roof
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 58);
      ctx.lineTo(x + w / 2, y - 10);
      ctx.lineTo(x + w + 6, y + 58);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Wooden crate outside
      ctx.fillStyle = '#d97706';
      this.roundRect(ctx, x + w - 42, y + h - 26, 26, 24, 4);
      ctx.fill();
      // Signboard
      ctx.fillStyle = '#78350f';
      this.roundRect(ctx, x + w / 2 - 44, y + 46, 88, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('📦 NHÀ KHO', x + w / 2, y + 57);
      ctx.restore();
    }

    drawOrderBoard(ctx, x, y) {
      ctx.save();
      // Posts
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 14, y + 36, 10, 44);
      ctx.fillRect(x + 86, y + 36, 10, 44);
      // Board frame
      ctx.fillStyle = '#b45309';
      this.roundRect(ctx, x + 4, y + 8, 102, 54, 8);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      this.roundRect(ctx, x + 10, y + 14, 90, 42, 4);
      ctx.fill();
      // Pinned order notes
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x + 16, y + 20, 24, 28);
      ctx.fillStyle = '#bfdbfe';
      ctx.fillRect(x + 44, y + 20, 24, 28);
      ctx.fillStyle = '#fecaca';
      ctx.fillRect(x + 72, y + 22, 22, 24);
      // Header
      ctx.fillStyle = '#92400e';
      this.roundRect(ctx, x + 16, y - 4, 78, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('📋 BẢNG ĐƠN', x + 55, y + 5);
      ctx.restore();
    }

    drawNPCKevin(ctx, cx, cy) {
      ctx.save();
      const bob = Math.sin(this.time * 3) * 1.5;
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Legs & shirt
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(cx - 8, cy - 10, 6, 13);
      ctx.fillRect(cx + 2, cy - 10, 6, 13);
      ctx.fillStyle = '#3b82f6';
      this.roundRect(ctx, cx - 12, cy - 28 + bob, 24, 20, 7);
      ctx.fill();
      // Head
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(cx, cy - 38 + bob, 14, 0, Math.PI * 2);
      ctx.fill();
      // Hair
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.arc(cx, cy - 42 + bob, 14, Math.PI, Math.PI * 2);
      ctx.fill();
      // Eyes & smile
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(cx - 4.5, cy - 38 + bob, 2, 0, Math.PI * 2);
      ctx.arc(cx + 4.5, cy - 38 + bob, 2, 0, Math.PI * 2);
      ctx.fill();
      // Name badge
      ctx.fillStyle = 'rgba(30,64,175,0.9)';
      this.roundRect(ctx, cx - 32, cy - 68 + bob, 64, 17, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NPC Kevin', cx, cy - 59.5 + bob);
      ctx.restore();
    }

    drawNPCTeacher(ctx, cx, cy) {
      ctx.save();
      const bob = Math.sin(this.time * 3.4 + 1) * 1.8;
      // Glow ring
      ctx.strokeStyle = 'rgba(236,72,153,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 20 + Math.sin(this.time * 4) * 2, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Dress / outfit
      ctx.fillStyle = '#ec4899';
      this.roundRect(ctx, cx - 12, cy - 28 + bob, 24, 24, 8);
      ctx.fill();
      // Head
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(cx, cy - 39 + bob, 14, 0, Math.PI * 2);
      ctx.fill();
      // Hair bun
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(cx, cy - 44 + bob, 14, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy - 56 + bob, 6, 0, Math.PI * 2);
      ctx.fill();
      // Glasses
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - 8, cy - 42 + bob, 6, 5);
      ctx.strokeRect(cx + 2, cy - 42 + bob, 6, 5);
      // Floating gift tag
      ctx.fillStyle = '#be185d';
      this.roundRect(ctx, cx - 40, cy - 76 + bob, 80, 19, 9);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🎁 Cô ghé thăm!', cx, cy - 66.5 + bob);
      ctx.restore();
    }

    drawStarfruitTree(ctx, cx, footY) {
      const tree = this.state.starfruitTree || { level: 2, fruitsReady: 1, crowEventActive: false };
      const streak = this.state.player.streakDays || 1;
      const sway = Math.sin(this.time * 1.6) * 2.5;

      ctx.save();
      // Large shade shadow
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(cx, footY - 2, 62, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trunk (sits solidly at footY)
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(cx - 22, footY);
      ctx.quadraticCurveTo(cx - 16, footY - 38, cx - 18, footY - 72);
      ctx.lineTo(cx + 18, footY - 72);
      ctx.quadraticCurveTo(cx + 16, footY - 38, cx + 24, footY);
      ctx.closePath();
      ctx.fill();
      // Trunk highlight
      ctx.fillStyle = '#92400e';
      ctx.fillRect(cx - 7, footY - 62, 7, 56);

      // Lush Canopy (extends far ABOVE footY -> occludes avatar walking behind at y=1.5..2.8!)
      const scale = streak >= 5 ? 1.08 : (streak >= 3 ? 0.96 : 0.85);
      ctx.save();
      ctx.translate(cx + sway, footY - 96);
      ctx.scale(scale, scale);

      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(-44, 14, 40, 0, Math.PI * 2);
      ctx.arc(44, 14, 40, 0, Math.PI * 2);
      ctx.arc(0, -24, 52, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(-28, -4, 34, 0, Math.PI * 2);
      ctx.arc(30, -2, 34, 0, Math.PI * 2);
      ctx.arc(0, -30, 42, 0, Math.PI * 2);
      ctx.fill();

      // Purple starfruit blossoms (level >= 2)
      if (streak >= 2) {
        const blossoms = [[-36, -12], [28, -22], [-10, -44], [42, 6]];
        blossoms.forEach(([bx, by]) => {
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.arc(bx, by, 5, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Golden Starfruits hanging
      const fruitPos = [[-32, 16], [12, 12], [38, -6], [-8, -14]];
      const count = Math.max(1, Math.min(4, (tree.fruitsReady || 0) + 1));
      for (let i = 0; i < count; i++) {
        const [fx, fy] = fruitPos[i];
        const glow = Math.sin(this.time * 4 + i) * 2;
        ctx.font = '22px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⭐', fx, fy + glow);
      }

      // Crow perched on branch if crowEventActive!
      if (tree.crowEventActive) {
        const cbob = Math.sin(this.time * 5) * 2;
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(-44, -46 + cbob, 14, 10, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-34, -55 + cbob, 8, 0, Math.PI * 2);
        ctx.fill();
        // Golden beak
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-27, -56 + cbob);
        ctx.lineTo(-18, -53 + cbob);
        ctx.lineTo(-27, -50 + cbob);
        ctx.closePath();
        ctx.fill();
        // Speech badge positioned cleanly below Top Bar
        ctx.fillStyle = '#fef08a';
        this.roundRect(ctx, -118, -56 + cbob, 76, 21, 10);
        ctx.fill();
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#713f12';
        ctx.font = '800 10px system-ui, sans-serif';
        ctx.fillText('🐦 Túi 3 Gang!', -80, -45.5 + cbob);
      }

      ctx.restore();

      // Tree label plaque
      ctx.fillStyle = 'rgba(180,83,9,0.92)';
      this.roundRect(ctx, cx - 48, footY - 12, 96, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🌳 Cây Khế 🔥${streak}`, cx, footY - 3);
      ctx.restore();
    }

    drawLantern(ctx, cx, cy) {
      ctx.save();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 2, cy - 26, 4, 26);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 30, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(253,224,71,0.45)';
      ctx.beginPath();
      ctx.arc(cx, cy - 30, 14 + Math.sin(this.time * 4) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawFlowerArch(ctx, cx, cy) {
      ctx.save();
      ctx.strokeStyle = '#ec4899';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 26, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      [-22, 0, 22].forEach(dx => {
        ctx.beginPath();
        ctx.arc(cx + dx, cy - 36 + Math.abs(dx) * 0.4, 5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    drawBench(ctx, x, y) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.ellipse(x + 48, y + 36, 46, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      this.roundRect(ctx, x + 6, y + 6, 84, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#b45309';
      this.roundRect(ctx, x + 4, y + 20, 88, 13, 4);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.fillRect(x + 12, y + 32, 8, 10);
      ctx.fillRect(x + 76, y + 32, 8, 10);
      ctx.restore();
    }

    drawChibiCow(ctx, cx, cy, phase, cowObj) {
      const isSick = cowObj && cowObj.status === 'sick';
      const isMilkReady = cowObj && !isSick && cowObj.hunger >= 50 && (!cowObj.milkReadyAt || Date.now() >= cowObj.milkReadyAt);
      const bob = isSick ? 3 : Math.sin(this.time * 2.5 + phase) * 2;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 10, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Body
      ctx.fillStyle = isSick ? '#f3e8ff' : '#ffffff';
      this.roundRect(ctx, cx - 20, cy - 16 + bob, 40, 24, 11);
      ctx.fill();
      ctx.strokeStyle = isSick ? '#7e22ce' : '#334155';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Spots
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 6 + bob, 6, 0, Math.PI * 2);
      ctx.arc(cx + 9, cy - 10 + bob, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Head
      ctx.fillStyle = isSick ? '#f3e8ff' : '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 18, cy - 14 + bob, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.ellipse(cx - 21, cy - 9 + bob, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Status badge above cow
      if (isSick || isMilkReady) {
        const fb = Math.sin(this.time * 4 + phase) * 2;
        ctx.fillStyle = isSick ? '#9333ea' : '#0284c7';
        this.roundRect(ctx, cx - 13, cy - 42 + fb, 26, 20, 10);
        ctx.fill();
        ctx.font = '12px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isSick ? '💊' : '🥛', cx, cy - 32 + fb);
      }
      ctx.restore();
    }

    drawChibiPig(ctx, cx, cy, pigObj) {
      const isMuddy = Boolean(pigObj && pigObj.isMuddy);
      const weight = (pigObj && pigObj.weightKg) || 65;
      const readyExport = weight >= ((pigObj && pigObj.targetKg) || 100);
      const scale = 0.85 + Math.min(1, weight / 100) * 0.3;
      const bob = Math.sin(this.time * 3.2) * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 9, 20 * scale, 8 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.scale(scale, scale);
      ctx.fillStyle = isMuddy ? '#d6a29a' : '#f9a8d4';
      this.roundRect(ctx, -18, -14 + bob, 36, 22, 11);
      ctx.fill();
      ctx.strokeStyle = readyExport ? '#ca8a04' : '#9d174d';
      ctx.lineWidth = readyExport ? 2.6 : 2;
      ctx.stroke();
      if (isMuddy) {
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(4, -4 + bob, 6, 0, Math.PI * 2);
        ctx.arc(-7, 1 + bob, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Snout
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(-17, -4 + bob, 7, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Floating badge (100kg export crown or mud bath icon)
      if (readyExport || isMuddy) {
        const fb = Math.sin(this.time * 4.5) * 2;
        ctx.fillStyle = readyExport ? '#ca8a04' : '#b45309';
        this.roundRect(ctx, -20, -40 + fb, 40, 20, 10);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(readyExport ? '🏆100kg' : '🚿 Bùn!', 0, -30 + fb);
      }
      ctx.restore();
    }

    drawSparklePickup(ctx, cx, cy, pk) {
      const pulse = Math.sin(this.time * 5 + cx) * 3.5;
      ctx.save();
      ctx.fillStyle = 'rgba(250,204,21,0.32)';
      ctx.beginPath();
      ctx.arc(cx, cy, 18 + pulse * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '22px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const icon = pk.type === 'bait' ? '🦐' : (pk.type === 'mini_quiz' ? '❓' : '💰');
      ctx.fillText(icon, cx, cy - 3 + pulse * 0.6);
      ctx.restore();
    }

    drawPetFollower(ctx, cx, cy, petId) {
      const pests = this.state.plots.filter(p => p.stage > 0 && (p.status === 'pest' || p.status === 'boss')).length;
      const bounce = Math.abs(Math.sin(this.time * 7)) * 3;
      ctx.save();
      ctx.translate(cx, cy);
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 3, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      if (this.petPos.dir === 'left') ctx.scale(-1, 1);
      const yOff = -bounce;

      if (petId === 'mini_robot') {
        ctx.fillStyle = '#38bdf8';
        this.roundRect(ctx, -10, -20 + yOff, 20, 18, 6);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        this.roundRect(ctx, -7, -16 + yOff, 14, 8, 3);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(-4, -13 + yOff, 3, 3);
        ctx.fillRect(2, -13 + yOff, 3, 3);
      } else if (petId === 'shiba_dog') {
        ctx.fillStyle = '#d97706';
        this.roundRect(ctx, -11, -15 + yOff, 22, 14, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(6, -18 + yOff, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(8, -16 + yOff, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Default cat_orange
        ctx.fillStyle = '#fb923c';
        this.roundRect(ctx, -10, -14 + yOff, 20, 13, 6);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(5, -17 + yOff, 8.5, 0, Math.PI * 2);
        ctx.fill();
        // Ears
        ctx.beginPath();
        ctx.moveTo(0, -23 + yOff); ctx.lineTo(3, -30 + yOff); ctx.lineTo(6, -24 + yOff);
        ctx.moveTo(6, -24 + yOff); ctx.lineTo(10, -30 + yOff); ctx.lineTo(12, -22 + yOff);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(3, -19 + yOff, 2, 2);
        ctx.fillRect(8, -19 + yOff, 2, 2);
      }
      ctx.restore();

      // Periodic pest reminder bubble "🐛!"
      if (pests > 0 && Math.sin(this.time * 1.3) > 0.35) {
        ctx.fillStyle = '#ffffff';
        this.roundRect(ctx, -15, -48, 30, 19, 9);
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.font = '800 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🐛!', 0, -38.5);
      }
      ctx.restore();
    }

    /**
     * 5-LAYER AVATAR RENDERER (synced directly with Shop!)
     * 1: Foot shadow -> 2: Body & animated legs -> 3: Outfit -> 4: Face & Hair -> 5: Hat & Accessories
     */
    drawAvatar5Layers(ctx, cx, cy, playerObj) {
      const av = playerObj.avatar || {};
      const dir = playerObj.dir || 'down';
      const isBack = dir === 'up';
      const flipX = dir === 'left' ? -1 : 1;
      const stride = Math.sin(this.walkPhase) * 4.5;
      const bounce = Math.abs(Math.cos(this.walkPhase)) * (this.walkPhase > 0 ? 3 : 0);

      ctx.save();
      ctx.translate(cx, cy);

      // LAYER 1: Foot shadow
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 16, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.scale(flipX, 1);

      // LAYER 2: Body & animated legs
      ctx.fillStyle = '#334155';
      this.roundRect(ctx, -9, -12 + stride * 0.4, 7, 14, 3);
      ctx.fill();
      this.roundRect(ctx, 2, -12 - stride * 0.4, 7, 14, 3);
      ctx.fill();

      // Shoes
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-10, -1 + stride * 0.4, 9, 4);
      ctx.fillRect(1, -1 - stride * 0.4, 9, 4);

      // LAYER 3: Outfit
      let shirtColor = '#2563eb';
      let trimColor = '#facc15';
      if (av.outfit === 'hoodie_mint') { shirtColor = '#10b981'; trimColor = '#d1fae5'; }
      else if (av.outfit === 'jacket_star') { shirtColor = '#f59e0b'; trimColor = '#fef08a'; }

      ctx.fillStyle = shirtColor;
      this.roundRect(ctx, -13, -31 - bounce, 26, 22, 8);
      ctx.fill();
      // Outfit details
      ctx.fillStyle = trimColor;
      if (av.outfit === 'farmer_blue' || !av.outfit) {
        ctx.fillRect(-9, -31 - bounce, 4, 12);
        ctx.fillRect(5, -31 - bounce, 4, 12);
        ctx.fillRect(-9, -20 - bounce, 18, 8);
      } else if (av.outfit === 'hoodie_mint') {
        this.roundRect(ctx, -7, -19 - bounce, 14, 7, 3);
        ctx.fill();
      } else if (av.outfit === 'jacket_star') {
        ctx.fillRect(-2, -31 - bounce, 4, 22);
      }

      // Arms
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(-14, -20 - bounce + stride * 0.3, 4.5, 0, Math.PI * 2);
      ctx.arc(14, -20 - bounce - stride * 0.3, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // LAYER 4: Face & Hair
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(0, -43 - bounce, 15, 0, Math.PI * 2);
      ctx.fill();

      if (isBack) {
        // Back-of-head full hair
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, -44 - bounce, 15.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Hair fringe
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, -46 - bounce, 15.2, Math.PI * 0.95, Math.PI * 2.05);
        ctx.fill();
        // Eyes & rosy cheeks
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-5, -42 - bounce, 2.3, 0, Math.PI * 2);
        ctx.arc(5, -42 - bounce, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(244,63,94,0.35)';
        ctx.beginPath();
        ctx.ellipse(-9, -38 - bounce, 3, 2, 0, 0, Math.PI * 2);
        ctx.ellipse(9, -38 - bounce, 3, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cute smile
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -39 - bounce, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }

      // LAYER 5: Hat & Accessories
      if (av.acc === 'scarf_gold') {
        ctx.fillStyle = '#facc15';
        this.roundRect(ctx, -12, -32 - bounce, 24, 6, 3);
        ctx.fill();
        ctx.fillRect(5, -28 - bounce, 5, 11);
      }
      if (!isBack && av.acc === 'glasses_cool') {
        ctx.fillStyle = '#0f172a';
        this.roundRect(ctx, -11, -45 - bounce, 9, 6, 2);
        ctx.fill();
        this.roundRect(ctx, 2, -45 - bounce, 9, 6, 2);
        ctx.fill();
        ctx.fillRect(-2, -43 - bounce, 4, 2);
      }
      if (av.acc === 'headphones') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, -45 - bounce, 17, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = '#0284c7';
        this.roundRect(ctx, -19, -47 - bounce, 6, 11, 3);
        ctx.fill();
        this.roundRect(ctx, 13, -47 - bounce, 6, 11, 3);
        ctx.fill();
      }

      // Hats
      if (av.hat === 'straw_hat') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.ellipse(0, -54 - bounce, 22, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, -55 - bounce, 12, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-12, -57 - bounce, 24, 3);
      } else if (av.hat === 'cap_blue') {
        ctx.fillStyle = '#2563eb';
        ctx.beginPath();
        ctx.arc(0, -52 - bounce, 14, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#1d4ed8';
        this.roundRect(ctx, -2, -54 - bounce, 19, 5, 2.5);
        ctx.fill();
      } else if (av.hat === 'bandana_red') {
        ctx.fillStyle = '#ef4444';
        this.roundRect(ctx, -15, -54 - bounce, 30, 6, 3);
        ctx.fill();
      } else if (av.hat === 'wizard_hat') {
        ctx.fillStyle = '#7e22ce';
        ctx.beginPath();
        ctx.ellipse(0, -54 - bounce, 20, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-13, -55 - bounce);
        ctx.lineTo(0, -80 - bounce);
        ctx.lineTo(13, -55 - bounce);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-12, -58 - bounce, 24, 3.5);
      }

      ctx.restore(); // undo flipX

      // Player Name Tag
      const pName = this.state.player.name || 'Minh';
      ctx.font = '800 11px system-ui, sans-serif';
      const nw = Math.max(40, ctx.measureText(pName).width + 14);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      this.roundRect(ctx, -nw / 2, -78 - bounce, nw, 17, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pName, 0, -69.5 - bounce);

      ctx.restore();
    }

    drawButterflies(ctx) {
      this.butterflies.forEach((b, i) => {
        const bx = (b.x + Math.sin(this.time * 0.9 + b.phase) * 1.1) * TILE;
        const by = (b.y + Math.cos(this.time * 1.4 + b.phase) * 0.6) * TILE;
        const flap = Math.abs(Math.sin(this.time * 12 + i)) * 5 + 2;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.ellipse(bx - 3, by, flap, 3.5, -0.3, 0, Math.PI * 2);
        ctx.ellipse(bx + 3, by, flap, 3.5, 0.3, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    drawTapRipple(ctx) {
      if (!this.tapRipple) return;
      const prog = this.tapRipple.t / 0.75;
      ctx.save();
      ctx.strokeStyle = this.tapRipple.color || '#ffffff';
      ctx.globalAlpha = Math.max(0, 1 - prog);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.tapRipple.x * TILE, this.tapRipple.y * TILE, 8 + prog * 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  global.EduHubFarmWorld = {
    COLS,
    ROWS,
    TILE,
    PLOT_COORDS,
    isWalkableTile,
    findPathBFS,
    AvatarWorld
  };
})(window);
