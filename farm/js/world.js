/* ============================================================================
 * EduHub LMS — Nông trại Từ vựng (Avatar-style)
 * Module: world.js — Enhanced Cozy 2D Canvas Art (24×16), BFS Pathfinding,
 *                    Y-Sorting, Outlined 5-layer Chibi Avatar, Pet & Ambient FX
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

  // Tile types: 0 grass, 1 stone road, 2 garden dirt, 3 water, 4 wooden dock, 5 animal pen, 6 flower meadow
  const groundGrid = [];
  const walkableGrid = [];

  function buildMapGrids() {
    for (let y = 0; y < ROWS; y++) {
      groundGrid[y] = [];
      walkableGrid[y] = [];
      for (let x = 0; x < COLS; x++) {
        let g = 0;
        let w = 1;

        if (x === 0 || x === COLS - 1 || y === 0 || y === ROWS - 1) w = 0;

        if ((y === 4 || y === 5) && x >= 1 && x <= 22) g = 1;
        if ((x === 12 || x === 13) && y >= 4 && y <= 14) g = 1;
        if (x >= 15 && x <= 21 && y >= 1 && y <= 4) g = 1;

        if (x >= 2 && x <= 10 && y >= 6 && y <= 12) g = 2;
        if (x >= 2 && x <= 10 && y >= 13 && y <= 14) g = 6;

        if (x >= 16 && x <= 21 && y >= 6 && y <= 10) {
          g = 5;
          w = 0;
        }

        if (x >= 15 && x <= 20 && y >= 12 && y <= 14) {
          g = 3;
          w = 0;
        }

        if ((x === 17 || x === 18) && y === 12) {
          g = 4;
          w = 1;
        }

        if (x >= 2 && x <= 5 && y >= 2 && y <= 3) w = 0;
        if ((x === 8 || x === 9 || x === 10) && y === 2) w = 0;
        if ((x === 17 || x === 18) && y === 3) w = 0;
        if ((x === 5 || x === 6) && y === 13) w = 0;

        groundGrid[y][x] = g;
        walkableGrid[y][x] = w;
      }
    }

    PLOT_COORDS.forEach(p => {
      walkableGrid[p.ty][p.tx] = 0;
    });
  }

  buildMapGrids();

  function isWalkableTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return false;
    return walkableGrid[ty][tx] === 1;
  }

  function findPathBFS(startX, startY, goalX, goalY, allowGoalAdjacent = false) {
    const sx = Math.max(1, Math.min(COLS - 2, Math.floor(startX)));
    const sy = Math.max(1, Math.min(ROWS - 2, Math.floor(startY)));
    let gx = Math.max(1, Math.min(COLS - 2, Math.floor(goalX)));
    let gy = Math.max(1, Math.min(ROWS - 2, Math.floor(goalY)));

    const key = (x, y) => `${x},${y}`;

    if (!isWalkableTile(gx, gy)) {
      let best = null;
      let bestScore = Infinity;
      for (let r = 1; r <= 3; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            const nx = gx + dx;
            const ny = gy + dy;
            if (isWalkableTile(nx, ny)) {
              const score = Math.hypot(dx, dy) * 10 + Math.hypot(nx - sx, ny - sy) * 0.25;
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
    const dirs = [{ dx: 0, dy: -1 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 1, dy: 0 }];

    let found = false;
    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.x === gx && cur.y === gy) { found = true; break; }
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
      this.dustTimer = 0;
      this.time = 0;

      this.petTrail = [];
      this.petPos = { x: 11.6, y: 5.5, dir: 'right' };
      this.nearestTarget = null;
      this.lastSavePosAt = 0;

      // Ambient particles: butterflies, footsteps dust puffs, golden starfruit motes
      this.dustPuffs = [];
      this.butterflies = [
        { x: 4.5, y: 13.5, phase: 0, color: '#fef08a', accent: '#f59e0b' },
        { x: 8.8, y: 13.3, phase: 2.1, color: '#fbcfe8', accent: '#ec4899' },
        { x: 19.3, y: 2.3, phase: 4.2, color: '#bae6fd', accent: '#0284c7' }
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
      for (let i = 0; i < 15; i++) this.petTrail.push({ x: p.x - 0.7, y: p.y });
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
      this.cam.x = this.clampCam(p.x * TILE - this.viewW / 2, WORLD_W - this.viewW);
      this.cam.y = this.clampCam(p.y * TILE - this.viewH / 2, WORLD_H - this.viewH);
    }

    clampCam(val, maxVal) {
      if (maxVal <= 0) return maxVal / 2;
      return Math.max(0, Math.min(maxVal, val));
    }

    bindInputs() {
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.callbacks.isModalOpen && this.callbacks.isModalOpen()) return;
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const wx = (e.clientX - rect.left + this.cam.x) / TILE;
        const wy = (e.clientY - rect.top + this.cam.y) / TILE;
        this.handleWorldTap(wx, wy);
      }, { passive: false });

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
        if ((code === 'Space' || code === 'Enter') && this.nearestTarget) {
          e.preventDefault();
          this.triggerInteraction(this.nearestTarget);
        }
      });

      global.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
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

      PLOT_COORDS.forEach(pc => {
        const plot = s.plots.find(p => p.plotId === pc.plotId);
        if (!plot) return;
        let label = '🌱 Gieo hạt';
        let accent = '#16a34a';
        if (plot.stage === 4) { label = '✨ Thu hoạch'; accent = '#d97706'; }
        else if (plot.stage > 0) {
          if (plot.status === 'boss') { label = '👑 Diệt Sâu Chúa'; accent = '#9333ea'; }
          else if (plot.status === 'pest') { label = '🐛 Bắt sâu'; accent = '#dc2626'; }
          else if (plot.status === 'thirsty') { label = '💧 Tưới nước'; accent = '#0284c7'; }
          else { label = '☀️ Nắng vàng'; accent = '#ea580c'; }
        }
        list.push({
          id: `plot_${pc.plotId}`, type: 'plot', plotId: pc.plotId,
          x: pc.tx + 0.5, y: pc.ty + 0.5, hitRadius: 0.72, interactDist: 1.6, label, accent
        });
      });

      list.push({
        id: 'warehouse', type: 'warehouse', x: 3.9, y: 3.4, standX: 3.5, standY: 4.5,
        hitRadius: 1.7, interactDist: 1.9, label: '📦 Mở Nhà Kho', accent: '#b45309'
      });

      list.push({
        id: 'kevin', type: 'kevin', x: 9.8, y: 2.7, standX: 10.5, standY: 3.8,
        hitRadius: 1.4, interactDist: 1.85, label: '💬 Kevin & Đơn hàng', accent: '#2563eb'
      });

      const crowActive = Boolean(s.starfruitTree && s.starfruitTree.crowEventActive);
      const fruitsReady = (s.starfruitTree && s.starfruitTree.fruitsReady) || 0;
      list.push({
        id: 'starfruit', type: 'starfruit', x: 18.0, y: 3.2, standX: 18.0, standY: 4.4,
        hitRadius: 1.55, interactDist: 2.0,
        label: crowActive ? '🐦 Quạ & Cây Khế' : (fruitsReady > 0 ? '⭐ Hái Khế Vàng' : '🌳 Thăm Cây Khế'),
        accent: '#d97706'
      });

      if (s.world.teacherVisit && s.world.teacherVisit.active) {
        list.push({
          id: 'teacher', type: 'teacher', x: 20.5, y: 3.5, standX: 20.5, standY: 4.5,
          hitRadius: 0.95, interactDist: 1.65, label: '🎁 Quà Giáo Viên', accent: '#db2777'
        });
      }

      (s.world.dailyPickups || []).forEach(pk => {
        if (pk.collected) return;
        list.push({
          id: `pickup_${pk.id}`, type: 'pickup', pickupId: pk.id,
          x: pk.x + 0.5, y: pk.y + 0.5, hitRadius: 0.75, interactDist: 1.5,
          label: pk.type === 'mini_quiz' ? '✨ Đố nhanh 5s' : '✨ Nhặt kho báu', accent: '#d97706'
        });
      });

      const cows = (s.animals && s.animals.cows) || [];
      const hasSickCow = cows.some(c => c.status === 'sick');
      const hasMilkReady = cows.some(c => c.status === 'healthy' && c.hunger >= 50 && (!c.milkReadyAt || Date.now() >= c.milkReadyAt));
      list.push({
        id: 'cow_pen', type: 'cow_pen', x: 18.2, y: 7.3, standX: 14.5, standY: 7.5,
        hitRadius: 2.3, interactDist: 3.1,
        label: hasSickCow ? '💊 Chữa bệnh Bò' : (hasMilkReady ? '🥛 Vắt sữa Bò' : '🐄 Chuồng Bò'),
        accent: hasSickCow ? '#9333ea' : '#0d9488'
      });

      const pig = s.animals && s.animals.pigs && s.animals.pigs[0];
      const pigExport = pig && pig.weightKg >= (pig.targetKg || 100);
      list.push({
        id: 'pig_pen', type: 'pig_pen', x: 18.2, y: 9.8, standX: 14.5, standY: 9.8,
        hitRadius: 2.1, interactDist: 3.1,
        label: pigExport ? '🏆 Xuất chuồng 100kg' : (pig && pig.isMuddy ? '🚿 Tắm bùn Heo' : '🎙️ Đọc tăng cân Heo'),
        accent: pigExport ? '#ca8a04' : '#db2777'
      });

      const pondFish = (s.pond && s.pond.fish) || [];
      const dueFish = pondFish.filter(f => f.nextReviewAt && Date.now() >= f.nextReviewAt).length;
      list.push({
        id: 'pond_dock', type: 'pond_dock', x: 18.0, y: 12.6, standX: 17.5, standY: 12.4,
        hitRadius: 2.2, interactDist: 2.0,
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

      const path = findPathBFS(p.x, p.y, wx, wy, true);
      if (path.length > 0) {
        const end = path[path.length - 1];
        this.tapRipple = { x: end.x, y: end.y, t: 0, color: '#fde047' };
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
      this.path = findPathBFS(p.x, p.y, dest.x, dest.y, true);
      this.pendingInteraction = null;
      this.fastTravelBoost = true;
      this.tapRipple = { x: dest.x, y: dest.y, t: 0, color: '#38bdf8' };
      if (global.EduHubFarmAudio) global.EduHubFarmAudio.SFX.pop();
    }

    triggerInteraction(target) {
      if (target && this.callbacks.onInteract) this.callbacks.onInteract(target);
    }

    update(dt) {
      this.time += dt;
      const p = this.state.world.player;
      const baseSpeed = p.speed || 4.2;
      let moveX = 0, moveY = 0, moving = false;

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
        if (this.canStandAt(p.x + nx * step, p.y)) p.x += nx * step;
        if (this.canStandAt(p.x, p.y + ny * step)) p.y += ny * step;
        this.updateDir(nx, ny);
        moving = true;
      } else if (this.path.length > 0) {
        const wp = this.path[0];
        const dx = wp.x - p.x, dy = wp.y - p.y;
        const dist = Math.hypot(dx, dy);
        const speed = this.fastTravelBoost ? baseSpeed * 1.85 : baseSpeed;
        const step = speed * dt;
        if (dist <= step) {
          p.x = wp.x; p.y = wp.y;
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

      if (moving) {
        this.walkPhase += dt * (this.fastTravelBoost ? 15 : 10);
        this.stepSoundTimer += dt;
        this.dustTimer += dt;
        if (this.stepSoundTimer >= (this.fastTravelBoost ? 0.2 : 0.3)) {
          this.stepSoundTimer = 0;
          if (global.EduHubFarmAudio) global.EduHubFarmAudio.SFX.footstep();
        }
        if (this.dustTimer >= 0.18) {
          this.dustTimer = 0;
          this.dustPuffs.push({ x: p.x * TILE, y: p.y * TILE + 2, r: 4, a: 0.55 });
        }
        const last = this.petTrail[this.petTrail.length - 1];
        if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 0.08) {
          this.petTrail.push({ x: p.x, y: p.y });
          if (this.petTrail.length > 15) this.petTrail.shift();
        }
        if (this.time - this.lastSavePosAt > 1.2) {
          this.lastSavePosAt = this.time;
          global.EduHubFarmState.saveState(false);
        }
      } else {
        this.walkPhase = 0;
      }

      // Update dust puffs
      for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
        const d = this.dustPuffs[i];
        d.r += dt * 16;
        d.y -= dt * 8;
        d.a -= dt * 1.4;
        if (d.a <= 0) this.dustPuffs.splice(i, 1);
      }

      if (this.petTrail.length > 0) {
        const anchor = this.petTrail[0];
        const pdx = anchor.x - this.petPos.x, pdy = anchor.y - this.petPos.y;
        const pDist = Math.hypot(pdx, pdy);
        if (pDist > 0.06) {
          const petSpeed = Math.min(pDist, (this.fastTravelBoost ? 7.2 : 4.1) * dt);
          this.petPos.x += (pdx / pDist) * petSpeed;
          this.petPos.y += (pdy / pDist) * petSpeed;
          if (Math.abs(pdx) > 0.02) this.petPos.dir = pdx < 0 ? 'left' : 'right';
        }
      }

      if (this.tapRipple) {
        this.tapRipple.t += dt;
        if (this.tapRipple.t > 0.75) this.tapRipple = null;
      }

      const targetCamX = this.clampCam(p.x * TILE - this.viewW / 2, WORLD_W - this.viewW);
      const targetCamY = this.clampCam(p.y * TILE - this.viewH / 2, WORLD_H - this.viewH);
      const lerp = Math.min(1, dt * 8.5);
      this.cam.x += (targetCamX - this.cam.x) * lerp;
      this.cam.y += (targetCamY - this.cam.y) * lerp;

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
      p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    }

    updateNearestTarget() {
      const p = this.state.world.player;
      const targets = this.getInteractables();
      let best = null, bestDist = Infinity;
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const d = Math.hypot(p.x - t.x, p.y - t.y);
        if (d <= t.interactDist && d < bestDist) { bestDist = d; best = t; }
      }
      this.nearestTarget = best;

      if (this.callbacks.onContextBubble) {
        if (best) {
          this.callbacks.onContextBubble({
            target: best,
            screenX: best.x * TILE - this.cam.x,
            screenY: best.y * TILE - this.cam.y - 46
          });
        } else {
          this.callbacks.onContextBubble(null);
        }
      }
    }

    /* ========================================================================
     * RENDERING PIPELINE
     * ======================================================================== */
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      ctx.fillStyle = '#5eb857';
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      ctx.save();
      ctx.translate(-Math.round(this.cam.x), -Math.round(this.cam.y));

      this.drawGround(ctx);
      this.drawPathPreview(ctx);
      this.drawGardenBeds(ctx);
      this.drawPenFencesAndPondDetails(ctx);
      this.drawDustPuffs(ctx);

      const entities = this.collectYSortedEntities();
      entities.sort((a, b) => a.sortY - b.sortY);
      for (let i = 0; i < entities.length; i++) entities[i].draw(ctx);

      this.drawButterflies(ctx);
      this.drawGoldenMotes(ctx);
      this.drawTapRipple(ctx);
      this.drawSoftCloudShadows(ctx);

      ctx.restore();

      // Subtle warm golden-hour sunlight glow in top-right corner
      const sunGrad = ctx.createRadialGradient(this.viewW * 0.92, 0, 20, this.viewW * 0.85, 0, this.viewW * 0.65);
      sunGrad.addColorStop(0, 'rgba(255, 248, 200, 0.18)');
      sunGrad.addColorStop(1, 'rgba(255, 248, 200, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      ctx.restore();
    }

    drawGround(ctx) {
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const px = x * TILE, py = y * TILE;
          const g = groundGrid[y][x];
          const hash = (x * 37 + y * 17) % 19;

          if (g === 0 || g === 6) {
            // Soft organic meadow grass (subtle tone variation, no harsh grid)
            ctx.fillStyle = ((x + y) % 2 === 0) ? '#7ed967' : '#76d360';
            ctx.fillRect(px, py, TILE, TILE);
            if (hash < 4) {
              ctx.fillStyle = 'rgba(255,255,255,0.12)';
              ctx.beginPath();
              ctx.ellipse(px + 28, py + 28, 20, 13, 0.2, 0, Math.PI * 2);
              ctx.fill();
            }
            // Grass blades
            if (hash % 3 === 0) {
              ctx.fillStyle = '#58b347';
              ctx.beginPath();
              ctx.moveTo(px + 14, py + 24); ctx.lineTo(px + 17, py + 15); ctx.lineTo(px + 20, py + 24);
              ctx.moveTo(px + 20, py + 24); ctx.lineTo(px + 24, py + 17); ctx.lineTo(px + 26, py + 24);
              ctx.fill();
            }
            // Daisies & meadow flowers
            if (g === 6 || hash === 11) {
              const fx = px + 16 + (hash % 4) * 7;
              const fy = py + 18 + ((x + y) % 3) * 9;
              const petals = ['#ffffff', '#fda4af', '#fde047', '#f9a8d4'][(x + y) % 4];
              ctx.fillStyle = petals;
              for (let a = 0; a < 5; a++) {
                const ang = (a * Math.PI * 2) / 5;
                ctx.beginPath();
                ctx.arc(fx + Math.cos(ang) * 3.5, fy + Math.sin(ang) * 3.5, 2.4, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = '#f59e0b';
              ctx.beginPath();
              ctx.arc(fx, fy, 2.1, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (g === 1) {
            // Warm cobblestone village path
            ctx.fillStyle = '#e5cfa4';
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = '#d7bc8b';
            this.roundRect(ctx, px + 4, py + 5, 22, 19, 7); ctx.fill();
            this.roundRect(ctx, px + 30, py + 29, 21, 20, 7); ctx.fill();
            ctx.fillStyle = '#f0dfbc';
            this.roundRect(ctx, px + 29, py + 5, 21, 18, 7); ctx.fill();
            this.roundRect(ctx, px + 5, py + 28, 20, 20, 7); ctx.fill();
            // Tiny pebble highlight
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.fillRect(px + 33, py + 8, 9, 3);
            ctx.fillRect(px + 9, py + 31, 8, 3);
          } else if (g === 2) {
            // Cozy warm garden mulch walkway
            ctx.fillStyle = '#c8a372';
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = '#bd9664';
            this.roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 6);
            ctx.fill();
            if (hash % 4 === 0) {
              ctx.fillStyle = 'rgba(120,53,15,0.16)';
              ctx.beginPath();
              ctx.arc(px + 18, py + 20, 2.5, 0, Math.PI * 2);
              ctx.arc(px + 38, py + 38, 2, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (g === 3) {
            // Layered sparkling pond water
            const isCenter = x >= 16 && x <= 19 && y === 13;
            ctx.fillStyle = isCenter ? '#0ea5e9' : '#38bdf8';
            ctx.fillRect(px, py, TILE, TILE);
            // Shallow turquoise rim near banks
            if (y === 12 || y === 14 || x === 15 || x === 20) {
              ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
              ctx.fillRect(px, py, TILE, TILE);
            }
            const wave = Math.sin(this.time * 2.2 + x * 0.9 + y * 1.1) * 4;
            ctx.fillStyle = 'rgba(255,255,255,0.34)';
            this.roundRect(ctx, px + 10 + wave, py + 15, 22, 3.5, 2); ctx.fill();
            this.roundRect(ctx, px + 22 - wave, py + 36, 16, 3, 2); ctx.fill();
          } else if (g === 4) {
            // Wooden fishing pier over water with shadow
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = 'rgba(12, 74, 110, 0.28)';
            ctx.fillRect(px + 4, py + 6, TILE - 4, TILE - 4);
            ctx.fillStyle = '#78350f';
            ctx.fillRect(px + 2, py, TILE - 4, TILE - 5);
            for (let p = 0; p < 4; p++) {
              ctx.fillStyle = p % 2 === 0 ? '#b45309' : '#c2610c';
              this.roundRect(ctx, px + 4, py + 3 + p * 12, TILE - 8, 10, 2);
              ctx.fill();
              // Plank nails
              ctx.fillStyle = '#451a03';
              ctx.fillRect(px + 7, py + 6 + p * 12, 2.5, 2.5);
              ctx.fillRect(px + TILE - 10, py + 6 + p * 12, 2.5, 2.5);
            }
            ctx.fillStyle = '#5c2808';
            this.roundRect(ctx, px + 4, py + TILE - 14, 8, 12, 2); ctx.fill();
            this.roundRect(ctx, px + TILE - 12, py + TILE - 14, 8, 12, 2); ctx.fill();
          } else if (g === 5) {
            // Animal pen grass / warm straw-dirt
            ctx.fillStyle = y <= 8 ? '#9be06c' : '#d8b489';
            ctx.fillRect(px, py, TILE, TILE);
            if (y <= 8 && hash % 3 === 0) {
              ctx.fillStyle = '#79c74d';
              ctx.fillRect(px + 16, py + 24, 3, 7);
              ctx.fillRect(px + 22, py + 21, 3, 10);
            }
          }
        }
      }

      // Sandy rounded pond embankment rim
      ctx.save();
      ctx.strokeStyle = '#d6b98c';
      ctx.lineWidth = 7;
      this.roundRect(ctx, 15 * TILE - 1, 12 * TILE - 1, 6 * TILE + 2, 3 * TILE + 2, 14);
      ctx.stroke();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.5;
      this.roundRect(ctx, 15 * TILE + 2, 12 * TILE + 2, 6 * TILE - 4, 3 * TILE - 4, 12);
      ctx.stroke();

      // Lily pads & pink lotus in pond corners!
      this.drawLilyPad(ctx, 15.65 * TILE, 12.65 * TILE, true);
      this.drawLilyPad(ctx, 20.35 * TILE, 14.3 * TILE, false);
      this.drawLilyPad(ctx, 15.8 * TILE, 14.4 * TILE, false);

      // Garden double timber fence border with soft shadow
      ctx.fillStyle = 'rgba(69, 26, 3, 0.16)';
      this.roundRect(ctx, 2 * TILE - 3, 6 * TILE + 2, 9 * TILE + 8, 7 * TILE + 6, 14);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 6;
      this.roundRect(ctx, 2 * TILE - 2, 6 * TILE - 2, 9 * TILE + 4, 7 * TILE + 4, 12);
      ctx.stroke();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      this.roundRect(ctx, 2 * TILE - 2, 6 * TILE - 2, 9 * TILE + 4, 7 * TILE + 4, 12);
      ctx.stroke();
      ctx.restore();

      // Cozy wooden zone plaques
      this.drawZoneSign(ctx, 6.5 * TILE, 6.22 * TILE, '🌱 VƯỜN 12 Ô ĐẤT');
      this.drawZoneSign(ctx, 18.8 * TILE, 5.65 * TILE, '🐄 CHUỒNG BÒ');
      this.drawZoneSign(ctx, 18.8 * TILE, 8.62 * TILE, '🐷 CHUỒNG LỢN');
      this.drawZoneSign(ctx, 18.0 * TILE, 11.62 * TILE, '🎣 CẦU GỖ & AO CÁ');
    }

    drawLilyPad(ctx, cx, cy, hasLotus) {
      ctx.save();
      const sway = Math.sin(this.time * 1.8 + cx) * 1.5;
      ctx.translate(cx + sway, cy);
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0.25, Math.PI * 1.9);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(-1, -1, 9, 0.3, Math.PI * 1.85);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      if (hasLotus) {
        ctx.fillStyle = '#f472b6';
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * 4, Math.sin(a) * 4 - 2, 4, 2.3, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, -2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawZoneSign(ctx, cx, cy, text) {
      ctx.save();
      ctx.font = '800 11px system-ui, -apple-system, sans-serif';
      const w = ctx.measureText(text).width + 18;
      // Soft drop shadow
      ctx.fillStyle = 'rgba(69, 26, 3, 0.22)';
      this.roundRect(ctx, cx - w / 2, cy - 8, w, 21, 10);
      ctx.fill();
      // Cream wood plaque
      ctx.fillStyle = '#fffbeb';
      this.roundRect(ctx, cx - w / 2, cy - 11, w, 21, 10);
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, cy - 0.5);
      ctx.restore();
    }

    drawPathPreview(ctx) {
      if (!this.path || this.path.length === 0) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      const p = this.state.world.player;
      ctx.moveTo(p.x * TILE, p.y * TILE);
      for (let i = 0; i < this.path.length; i++) ctx.lineTo(this.path[i].x * TILE, this.path[i].y * TILE);
      ctx.stroke();
      ctx.setLineDash([]);
      const end = this.path[this.path.length - 1];
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(end.x * TILE, end.y * TILE, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawGardenBeds(ctx) {
      const s = this.state;
      const crops = global.EduHubFarmData.CROP_DEFS;

      PLOT_COORDS.forEach(pc => {
        const plot = s.plots.find(p => p.plotId === pc.plotId);
        const px = pc.tx * TILE, py = pc.ty * TILE;
        const isTarget = this.nearestTarget && this.nearestTarget.id === `plot_${pc.plotId}`;
        const isBoss = plot && plot.stage > 0 && plot.status === 'boss';
        const isReview = plot && plot.isReviewSlot;
        const isThirsty = plot && plot.status === 'thirsty';

        ctx.save();
        // 3D raised planter shadow
        ctx.fillStyle = 'rgba(69, 26, 3, 0.28)';
        this.roundRect(ctx, px + 3, py + 7, TILE - 6, TILE - 6, 12);
        ctx.fill();

        // Outer timber rim
        ctx.fillStyle = isBoss ? '#9333ea' : (isReview ? '#eab308' : '#a16207');
        this.roundRect(ctx, px + 2, py + 2, TILE - 4, TILE - 4, 12);
        ctx.fill();

        // Inner rich soil bed
        ctx.fillStyle = isThirsty ? '#b47b3a' : '#6b3410';
        this.roundRect(ctx, px + 6, py + 6, TILE - 12, TILE - 12, 9);
        ctx.fill();

        // Soil ridges
        ctx.fillStyle = isThirsty ? '#c78c49' : '#854216';
        for (let r = 0; r < 3; r++) {
          this.roundRect(ctx, px + 10, py + 11 + r * 12, TILE - 20, 6.5, 3);
          ctx.fill();
        }

        // Glow ring for Boss / Target / Review
        if (isBoss) {
          ctx.strokeStyle = `rgba(192, 132, 252, ${0.65 + Math.sin(this.time * 5) * 0.3})`;
          ctx.lineWidth = 3.5;
          this.roundRect(ctx, px + 1, py + 1, TILE - 2, TILE - 2, 13);
          ctx.stroke();
        } else if (isTarget) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          this.roundRect(ctx, px + 1, py + 1, TILE - 2, TILE - 2, 13);
          ctx.stroke();
        } else if (isReview) {
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          this.roundRect(ctx, px + 2, py + 2, TILE - 4, TILE - 4, 12);
          ctx.stroke();
        }

        // Plot ID tag
        ctx.font = '800 9.5px system-ui, sans-serif';
        ctx.fillStyle = isReview ? '#fef9c3' : 'rgba(255,255,255,0.82)';
        ctx.textAlign = 'left';
        ctx.fillText(isReview ? `★${pc.plotId}` : `#${pc.plotId}`, px + 8, py + 14);

        if (plot && plot.stage > 0) {
          const crop = crops[plot.crop] || crops.tomato;
          const cx = px + TILE / 2;
          const cy = py + TILE / 2 + 5;
          const sway = Math.sin(this.time * 2.8 + pc.plotId) * 2.2;

          if (plot.stage === 1) {
            // Glossy cute sprout
            ctx.strokeStyle = '#15803d';
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(cx, cy + 6); ctx.lineTo(cx + sway * 0.3, cy - 2); ctx.stroke();
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.ellipse(cx - 6 + sway * 0.3, cy - 3, 6.5, 3.8, -0.45, 0, Math.PI * 2);
            ctx.ellipse(cx + 6 + sway * 0.3, cy - 3, 6.5, 3.8, 0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#166534'; ctx.lineWidth = 1; ctx.stroke();
          } else if (plot.stage === 2) {
            // Lush 4-leaf young plant
            ctx.strokeStyle = '#15803d';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx, cy + 9);
            ctx.quadraticCurveTo(cx + sway * 0.6, cy - 2, cx + sway, cy - 12);
            ctx.stroke();
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.ellipse(cx - 9 + sway * 0.7, cy - 4, 8, 4.5, -0.5, 0, Math.PI * 2);
            ctx.ellipse(cx + 9 + sway * 0.7, cy - 6, 8, 4.5, 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.ellipse(cx - 5 + sway, cy - 13, 5.5, 3.2, -0.4, 0, Math.PI * 2);
            ctx.ellipse(cx + 5 + sway, cy - 13, 5.5, 3.2, 0.4, 0, Math.PI * 2);
            ctx.fill();
          } else if (plot.stage === 3) {
            // Leafy bush with blooming bud
            ctx.fillStyle = '#15803d';
            ctx.beginPath();
            ctx.arc(cx - 7 + sway, cy - 3, 9, 0, Math.PI * 2);
            ctx.arc(cx + 7 + sway, cy - 3, 9, 0, Math.PI * 2);
            ctx.arc(cx + sway, cy - 10, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#4ade80';
            ctx.beginPath(); ctx.arc(cx - 2 + sway, cy - 11, 6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = crop.color;
            ctx.beginPath(); ctx.arc(cx + sway, cy - 16, 4.5, 0, Math.PI * 2); ctx.fill();
          } else if (plot.stage === 4) {
            // Golden shimmering ripe crop!
            ctx.fillStyle = 'rgba(254, 240, 138, 0.38)';
            ctx.beginPath();
            ctx.arc(cx, cy - 6, 20 + Math.sin(this.time * 4 + pc.plotId) * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#16a34a';
            ctx.beginPath();
            ctx.arc(cx - 8 + sway, cy - 1, 10, 0, Math.PI * 2);
            ctx.arc(cx + 8 + sway, cy - 1, 10, 0, Math.PI * 2);
            ctx.arc(cx + sway, cy - 8, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '24px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(crop.icon, cx + sway, cy - 8 + Math.sin(this.time * 5 + pc.plotId) * 2);
          }

          // Floating glossy status pill
          let badge = null, badgeBg = null;
          if (plot.status === 'boss') { badge = '👑🐛'; badgeBg = '#7e22ce'; }
          else if (plot.status === 'pest') { badge = '🐛'; badgeBg = '#dc2626'; }
          else if (plot.status === 'thirsty') { badge = '💧'; badgeBg = '#0284c7'; }
          else if (plot.stage === 4) { badge = '✨'; badgeBg = '#d97706'; }

          if (badge) {
            const bob = Math.sin(this.time * 4.5 + pc.plotId) * 2.5;
            const bw = plot.status === 'boss' ? 38 : 26;
            const bx = px + TILE - bw + 2;
            ctx.fillStyle = badgeBg;
            this.roundRect(ctx, bx, py - 9 + bob, bw, 21, 10);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.font = '12px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(badge, bx + bw / 2, py + 2 + bob);
          }
        } else {
          // Subtle '+' seed prompt
          ctx.fillStyle = 'rgba(255,255,255,0.42)';
          ctx.font = '800 18px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('+', px + TILE / 2, py + TILE / 2 + 1);
        }
        ctx.restore();
      });
    }

    drawPenFencesAndPondDetails(ctx) {
      this.drawFenceBox(ctx, 16 * TILE, 6 * TILE, 6 * TILE, 3 * TILE);
      this.drawFenceBox(ctx, 16 * TILE, 9 * TILE, 6 * TILE, 2 * TILE);

      // Cozy hay bale in cow pen
      ctx.save();
      ctx.fillStyle = '#eab308';
      this.roundRect(ctx, 20.6 * TILE, 6.25 * TILE, 36, 22, 5); ctx.fill();
      ctx.strokeStyle = '#a16207'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(20.6 * TILE + 10, 6.25 * TILE, 3, 22);
      ctx.fillRect(20.6 * TILE + 24, 6.25 * TILE, 3, 22);

      // Mud puddle with glossy ripples in pig pen
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.ellipse(19.6 * TILE, 10.2 * TILE, 36, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.beginPath(); ctx.ellipse(19.5 * TILE, 10.15 * TILE, 28, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.ellipse(19.2 * TILE, 10.05 * TILE, 10, 3, -0.2, 0, Math.PI * 2); ctx.fill();

      // Feeding trough
      ctx.fillStyle = '#5c2808';
      this.roundRect(ctx, 16.35 * TILE, 9.45 * TILE, 44, 20, 5); ctx.fill();
      ctx.fillStyle = '#fbbf24';
      this.roundRect(ctx, 16.45 * TILE, 9.53 * TILE, 36, 11, 3); ctx.fill();

      // Gleaming milk bucket in cow pen
      ctx.fillStyle = '#cbd5e1';
      this.roundRect(ctx, 16.3 * TILE, 7.6 * TILE, 20, 22, 4); ctx.fill();
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#ffffff';
      this.roundRect(ctx, 16.3 * TILE + 3, 7.6 * TILE + 3, 14, 6, 2); ctx.fill();
      ctx.restore();

      // Swimming Pond Fish with animated wagging tails
      const fishList = (this.state.pond && this.state.pond.fish) || [];
      const fishDefs = (global.EduHubFarmData && global.EduHubFarmData.FISH_DEFS) || {};
      const now = Date.now();
      fishList.slice(0, 8).forEach((f, i) => {
        const def = fishDefs[f.species] || { color: '#fb923c', tail: '#fed7aa' };
        const angle = this.time * (0.45 + (i % 3) * 0.12) + i * 1.45;
        const fx = (16.2 + ((Math.sin(angle) + 1) * 1.95)) * TILE;
        const fy = (13.3 + Math.cos(angle * 1.25 + i) * 0.85) * TILE;
        const facingLeft = Math.cos(angle) < 0;
        const isDue = f.nextReviewAt && now >= f.nextReviewAt;
        const isDeep = f.nextReviewAt && (now - f.nextReviewAt) > 7 * 86400 * 1000;
        const wag = Math.sin(this.time * 10 + i) * 3;

        ctx.save();
        ctx.translate(fx, fy);
        if (isDeep) ctx.globalAlpha = 0.52;

        if (f.species === 'koi_gold' || f.level >= 3) {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.42)';
          ctx.beginPath(); ctx.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2); ctx.fill();
        }

        ctx.save();
        if (facingLeft) ctx.scale(-1, 1);
        const sz = f.level >= 3 ? 1.24 : (f.level === 2 ? 1.08 : 0.96);
        ctx.scale(sz, sz);
        // Water shadow
        ctx.fillStyle = 'rgba(12, 74, 110, 0.22)';
        ctx.beginPath(); ctx.ellipse(0, 4, 10, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        // Body
        ctx.fillStyle = def.color;
        ctx.beginPath(); ctx.ellipse(0, 0, 10.5, 5.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1; ctx.stroke();
        // Wagging tail
        ctx.fillStyle = def.tail;
        ctx.beginPath();
        ctx.moveTo(-9, 0); ctx.lineTo(-17, -5.5 + wag * 0.4); ctx.lineTo(-17, 5.5 + wag * 0.4);
        ctx.closePath(); ctx.fill();
        // Eye
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(5.5, -1.5, 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        if (isDue) {
          const bb = Math.sin(this.time * 4 + i) * 2.5;
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(0, -17 + bb, 9.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.8; ctx.stroke();
          ctx.fillStyle = '#0369a1';
          ctx.font = '800 11px system-ui, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('!', 0, -16.5 + bb);
        }
        ctx.restore();
      });
    }

    drawFenceBox(ctx, x, y, w, h) {
      ctx.save();
      ctx.strokeStyle = 'rgba(69,26,3,0.18)';
      ctx.lineWidth = 7;
      ctx.strokeRect(x + 3, y + 6, w - 6, h - 6);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 5.5;
      ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(x + 3, y + 2, w - 6, h - 6);
      for (let px = x; px <= x + w; px += TILE) {
        ctx.fillStyle = '#78350f';
        this.roundRect(ctx, px - 4.5, y - 5, 9, 15, 2.5); ctx.fill();
        this.roundRect(ctx, px - 4.5, y + h - 10, 9, 15, 2.5); ctx.fill();
        ctx.fillStyle = '#b45309';
        ctx.fillRect(px - 2.5, y - 3, 5, 3);
        ctx.fillRect(px - 2.5, y + h - 8, 5, 3);
      }
      ctx.restore();
    }

    drawDustPuffs(ctx) {
      ctx.save();
      this.dustPuffs.forEach(d => {
        ctx.fillStyle = `rgba(255, 248, 225, ${Math.max(0, d.a)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    collectYSortedEntities() {
      const list = [];
      const s = this.state;
      const p = s.world.player;
      const decor = (p.avatar && p.avatar.decor) || [];

      for (let bx = 1; bx < COLS - 1; bx += 2) {
        list.push({ sortY: 0.9, draw: (ctx) => this.drawBush(ctx, (bx + 0.5) * TILE, 0.55 * TILE, bx) });
        list.push({ sortY: 15.8, draw: (ctx) => this.drawBush(ctx, (bx + 0.5) * TILE, 15.45 * TILE, bx + 5) });
      }

      list.push({ sortY: 3.95, draw: (ctx) => this.drawWarehouse(ctx, 2 * TILE, 1.35 * TILE) });
      list.push({ sortY: 2.95, draw: (ctx) => this.drawOrderBoard(ctx, 8 * TILE, 1.45 * TILE) });
      list.push({ sortY: 2.98, draw: (ctx) => this.drawNPCKevin(ctx, 10.5 * TILE, 2.85 * TILE) });
      list.push({ sortY: 3.85, draw: (ctx) => this.drawStarfruitTree(ctx, 18.0 * TILE, 3.85 * TILE) });

      if (decor.includes('lanterns')) {
        [{ x: 1.6, y: 6.2 }, { x: 10.8, y: 6.2 }, { x: 1.6, y: 12.2 }, { x: 10.8, y: 12.2 }].forEach(l => {
          list.push({ sortY: l.y, draw: (ctx) => this.drawLantern(ctx, l.x * TILE, l.y * TILE) });
        });
      }
      if (decor.includes('flower_arch')) {
        list.push({ sortY: 4.1, draw: (ctx) => this.drawFlowerArch(ctx, 15.5 * TILE, 4.0 * TILE) });
      }

      if (s.world.teacherVisit && s.world.teacherVisit.active) {
        list.push({ sortY: 3.7, draw: (ctx) => this.drawNPCTeacher(ctx, 20.5 * TILE, 3.65 * TILE) });
      }

      list.push({ sortY: 13.75, draw: (ctx) => this.drawBench(ctx, 5.0 * TILE, 13.1 * TILE) });

      const cowSpots = [{ x: 17.8, y: 7.2, phase: 0 }, { x: 20.1, y: 7.8, phase: 1.8 }, { x: 19.0, y: 6.7, phase: 3.2 }];
      const cows = (s.animals && s.animals.cows) || [];
      cows.slice(0, 3).forEach((cow, idx) => {
        const sp = cowSpots[idx] || cowSpots[0];
        list.push({ sortY: sp.y + 0.2, draw: (ctx) => this.drawChibiCow(ctx, sp.x * TILE, sp.y * TILE, sp.phase, cow) });
      });

      const pig = s.animals && s.animals.pigs && s.animals.pigs[0];
      list.push({ sortY: 10.1, draw: (ctx) => this.drawChibiPig(ctx, 18.2 * TILE, 10.0 * TILE, pig) });

      (s.world.dailyPickups || []).forEach(pk => {
        if (pk.collected) return;
        list.push({ sortY: pk.y + 0.6, draw: (ctx) => this.drawSparklePickup(ctx, (pk.x + 0.5) * TILE, (pk.y + 0.5) * TILE, pk) });
      });

      if (p.avatar && p.avatar.pet) {
        list.push({ sortY: this.petPos.y, draw: (ctx) => this.drawPetFollower(ctx, this.petPos.x * TILE, this.petPos.y * TILE, p.avatar.pet) });
      }

      list.push({ sortY: p.y, draw: (ctx) => this.drawAvatar5Layers(ctx, p.x * TILE, p.y * TILE, p) });
      return list;
    }

    drawBush(ctx, cx, cy, seed = 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(20, 83, 45, 0.22)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 14, 28, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1f7a38';
      ctx.beginPath();
      ctx.arc(cx - 15, cy + 4, 17, 0, Math.PI * 2);
      ctx.arc(cx + 15, cy + 4, 17, 0, Math.PI * 2);
      ctx.arc(cx, cy - 6, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38a14c';
      ctx.beginPath();
      ctx.arc(cx - 8, cy - 2, 11, 0, Math.PI * 2);
      ctx.arc(cx + 7, cy - 4, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#65c466';
      ctx.beginPath(); ctx.arc(cx - 3, cy - 11, 8, 0, Math.PI * 2); ctx.fill();
      // Cute red berries on alternating bushes
      if (seed % 2 === 0) {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(cx - 10, cy + 2, 2.6, 0, Math.PI * 2);
        ctx.arc(cx + 9, cy - 1, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawWarehouse(ctx, x, y) {
      const w = 4 * TILE, h = 2.6 * TILE;
      ctx.save();
      // Cast shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h + 2, w * 0.54, 18, 0, 0, Math.PI * 2); ctx.fill();
      // Chimney
      ctx.fillStyle = '#9a3412';
      this.roundRect(ctx, x + w - 48, y - 4, 20, 36, 4); ctx.fill();
      ctx.strokeStyle = '#431407'; ctx.lineWidth = 2; ctx.stroke();
      // Cream timber walls
      ctx.fillStyle = '#fffbeb';
      this.roundRect(ctx, x + 12, y + 48, w - 24, h - 48, 8); ctx.fill();
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2.8; ctx.stroke();
      // Subtle wall planks
      ctx.strokeStyle = 'rgba(180, 83, 9, 0.14)'; ctx.lineWidth = 1.5;
      for (let ly = y + 66; ly < y + h - 8; ly += 14) {
        ctx.beginPath(); ctx.moveTo(x + 15, ly); ctx.lineTo(x + w - 15, ly); ctx.stroke();
      }
      // Barn double door
      ctx.fillStyle = '#b45309';
      this.roundRect(ctx, x + w / 2 - 28, y + h - 58, 56, 58, 6); ctx.fill();
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 3;
      ctx.strokeRect(x + w / 2 - 25, y + h - 55, 50, 52);
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 24, y + h - 54); ctx.lineTo(x + w / 2 + 24, y + h - 4);
      ctx.moveTo(x + w / 2 + 24, y + h - 54); ctx.lineTo(x + w / 2 - 24, y + h - 4);
      ctx.stroke();
      // Terracotta pitched roof with warm highlight
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 60); ctx.lineTo(x + w / 2, y - 14); ctx.lineTo(x + w + 10, y + 60);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 54); ctx.lineTo(x + w / 2, y - 4); ctx.lineTo(x + w / 2, y + 54);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 60); ctx.lineTo(x + w / 2, y - 14); ctx.lineTo(x + w + 10, y + 60);
      ctx.closePath(); ctx.stroke();
      // Round hayloft window
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(x + w / 2, y + 25, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 10, y + 25); ctx.lineTo(x + w / 2 + 10, y + 25);
      ctx.moveTo(x + w / 2, y + 15); ctx.lineTo(x + w / 2, y + 35);
      ctx.stroke();
      // Wooden crate & barrel outside
      ctx.fillStyle = '#d97706';
      this.roundRect(ctx, x + w - 42, y + h - 27, 26, 25, 4); ctx.fill();
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2; ctx.stroke();
      // Wooden signboard
      ctx.fillStyle = '#78350f';
      this.roundRect(ctx, x + w / 2 - 46, y + 48, 92, 23, 8); ctx.fill();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('📦 NHÀ KHO', x + w / 2, y + 59.5);
      ctx.restore();
    }

    drawOrderBoard(ctx, x, y) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath(); ctx.ellipse(x + 55, y + 80, 48, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 14, y + 36, 10, 44);
      ctx.fillRect(x + 86, y + 36, 10, 44);
      ctx.fillStyle = '#b45309';
      this.roundRect(ctx, x + 2, y + 6, 106, 58, 10); ctx.fill();
      ctx.strokeStyle = '#5c2808'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      this.roundRect(ctx, x + 9, y + 13, 92, 44, 5); ctx.fill();
      // Pinned paper orders with red pushpins
      const notes = [
        { nx: x + 15, ny: y + 19, c: '#fef08a' },
        { nx: x + 44, ny: y + 19, c: '#bae6fd' },
        { nx: x + 73, ny: y + 21, c: '#fecdd3' }
      ];
      notes.forEach(n => {
        ctx.fillStyle = n.c;
        this.roundRect(ctx, n.nx, n.ny, 23, 28, 3); ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(n.nx + 11.5, n.ny + 3, 2.5, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#92400e';
      this.roundRect(ctx, x + 15, y - 6, 80, 20, 7); ctx.fill();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('📋 BẢNG ĐƠN', x + 55, y + 4);
      ctx.restore();
    }

    drawNPCKevin(ctx, cx, cy) {
      ctx.save();
      const bob = Math.sin(this.time * 3) * 1.5;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3b2314'; ctx.lineWidth = 1.8;
      // Legs
      ctx.fillStyle = '#1e3a8a';
      this.roundRect(ctx, cx - 8, cy - 10, 6, 13, 2); ctx.fill(); ctx.stroke();
      this.roundRect(ctx, cx + 2, cy - 10, 6, 13, 2); ctx.fill(); ctx.stroke();
      // Shirt
      ctx.fillStyle = '#3b82f6';
      this.roundRect(ctx, cx - 12, cy - 29 + bob, 24, 21, 8); ctx.fill(); ctx.stroke();
      // Head
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath(); ctx.arc(cx, cy - 40 + bob, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.beginPath(); ctx.arc(cx, cy - 43 + bob, 14.2, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      // Eyes with white shine
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(cx - 4.5, cy - 39 + bob, 2.3, 0, Math.PI * 2); ctx.arc(cx + 4.5, cy - 39 + bob, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx - 5.2, cy - 39.8 + bob, 0.8, 0, Math.PI * 2); ctx.arc(cx + 3.8, cy - 39.8 + bob, 0.8, 0, Math.PI * 2); ctx.fill();
      // Badge
      ctx.fillStyle = '#1d4ed8';
      this.roundRect(ctx, cx - 33, cy - 70 + bob, 66, 18, 9); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('NPC Kevin', cx, cy - 61 + bob);
      ctx.restore();
    }

    drawNPCTeacher(ctx, cx, cy) {
      ctx.save();
      const bob = Math.sin(this.time * 3.4 + 1) * 1.8;
      ctx.strokeStyle = 'rgba(236,72,153,0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, 21 + Math.sin(this.time * 4) * 2.5, 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a1d35'; ctx.lineWidth = 1.8;
      ctx.fillStyle = '#ec4899';
      this.roundRect(ctx, cx - 12, cy - 29 + bob, 24, 25, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(cx, cy - 40 + bob, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#451a03';
      ctx.beginPath(); ctx.arc(cx, cy - 45 + bob, 14, Math.PI, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy - 57 + bob, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - 8.5, cy - 43 + bob, 6.5, 5);
      ctx.strokeRect(cx + 2, cy - 43 + bob, 6.5, 5);
      ctx.fillStyle = '#be185d';
      this.roundRect(ctx, cx - 42, cy - 77 + bob, 84, 20, 10); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🎁 Cô ghé thăm!', cx, cy - 67 + bob);
      ctx.restore();
    }

    drawStarfruitTree(ctx, cx, footY) {
      const tree = this.state.starfruitTree || { level: 2, fruitsReady: 1, crowEventActive: false };
      const streak = this.state.player.streakDays || 1;
      const sway = Math.sin(this.time * 1.5) * 2.4;

      ctx.save();
      // Deep canopy shade on plaza stones
      ctx.fillStyle = 'rgba(20, 83, 45, 0.22)';
      ctx.beginPath(); ctx.ellipse(cx, footY - 1, 68, 22, 0, 0, Math.PI * 2); ctx.fill();

      // Warm curved trunk + roots
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(cx - 26, footY + 2);
      ctx.quadraticCurveTo(cx - 16, footY - 38, cx - 19, footY - 76);
      ctx.lineTo(cx + 19, footY - 76);
      ctx.quadraticCurveTo(cx + 16, footY - 38, cx + 28, footY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = '#9a5018';
      this.roundRect(ctx, cx - 8, footY - 64, 8, 56, 4); ctx.fill();

      // 3-Tone Lush Sunlit Canopy
      const scale = streak >= 5 ? 1.1 : (streak >= 3 ? 0.98 : 0.88);
      ctx.save();
      ctx.translate(cx + sway, footY - 98);
      ctx.scale(scale, scale);

      // Deep emerald shadow leaves
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(-45, 16, 40, 0, Math.PI * 2);
      ctx.arc(45, 16, 40, 0, Math.PI * 2);
      ctx.arc(0, -22, 53, 0, Math.PI * 2);
      ctx.fill();

      // Mid vibrant green
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.arc(-36, 4, 35, 0, Math.PI * 2);
      ctx.arc(36, 4, 35, 0, Math.PI * 2);
      ctx.arc(0, -28, 45, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit lime highlights
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(-18, -20, 24, 0, Math.PI * 2);
      ctx.arc(20, -18, 22, 0, Math.PI * 2);
      ctx.arc(4, -40, 24, 0, Math.PI * 2);
      ctx.fill();

      // Starfruit purple blossoms
      if (streak >= 2) {
        [[-36, -12], [28, -22], [-10, -44], [42, 6], [-22, 18]].forEach(([bx, by]) => {
          ctx.fillStyle = '#d8b4fe';
          ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#a855f7';
          ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, Math.PI * 2); ctx.fill();
        });
      }

      // Glowing hanging Starfruits
      const fruitPos = [[-32, 16], [12, 14], [38, -5], [-8, -14]];
      const count = Math.max(1, Math.min(4, (tree.fruitsReady || 0) + 1));
      for (let i = 0; i < count; i++) {
        const [fx, fy] = fruitPos[i];
        const glow = Math.sin(this.time * 4 + i) * 2;
        ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
        ctx.beginPath(); ctx.arc(fx, fy + glow, 14, 0, Math.PI * 2); ctx.fill();
        ctx.font = '22px serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('⭐', fx, fy + glow);
      }

      // Crow perched on branch with golden pouch badge
      if (tree.crowEventActive) {
        const cbob = Math.sin(this.time * 5) * 2;
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.ellipse(-44, -46 + cbob, 14, 10, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-34, -55 + cbob, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-32, -56 + cbob, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(-31.5, -56 + cbob, 1.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-26, -56 + cbob); ctx.lineTo(-16, -53 + cbob); ctx.lineTo(-26, -50 + cbob);
        ctx.closePath(); ctx.fill();
        // Speech badge safely positioned below Top Bar
        ctx.fillStyle = '#fef9c3';
        this.roundRect(ctx, -120, -56 + cbob, 78, 22, 11); ctx.fill();
        ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = '#78350f';
        ctx.font = '800 10px system-ui, sans-serif';
        ctx.fillText('🐦 Túi 3 Gang!', -81, -45 + cbob);
      }
      ctx.restore();

      // Tree plaque
      ctx.fillStyle = '#92400e';
      this.roundRect(ctx, cx - 50, footY - 12, 100, 20, 10); ctx.fill();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`🌳 Cây Khế 🔥${streak}`, cx, footY - 2);
      ctx.restore();
    }

    drawLantern(ctx, cx, cy) {
      ctx.save();
      ctx.fillStyle = '#78350f'; ctx.fillRect(cx - 2.5, cy - 26, 5, 26);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.beginPath(); ctx.arc(cx, cy - 30, 16 + Math.sin(this.time * 4) * 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.ellipse(cx, cy - 30, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
    }

    drawFlowerArch(ctx, cx, cy) {
      ctx.save();
      ctx.strokeStyle = '#15803d'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(cx, cy - 12, 27, Math.PI, 0); ctx.stroke();
      [-24, -12, 0, 12, 24].forEach((dx, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? '#f472b6' : '#fde047';
        ctx.beginPath(); ctx.arc(cx + dx, cy - 37 + Math.abs(dx) * 0.45, 5.5, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }

    drawBench(ctx, x, y) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(x + 48, y + 38, 48, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#92400e';
      this.roundRect(ctx, x + 6, y + 6, 84, 14, 4); ctx.fill();
      ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#b45309';
      this.roundRect(ctx, x + 4, y + 20, 88, 13, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#451a03';
      ctx.fillRect(x + 12, y + 33, 8, 10);
      ctx.fillRect(x + 76, y + 33, 8, 10);
      ctx.restore();
    }

    drawChibiCow(ctx, cx, cy, phase, cowObj) {
      const isSick = cowObj && cowObj.status === 'sick';
      const isMilkReady = cowObj && !isSick && cowObj.hunger >= 50 && (!cowObj.milkReadyAt || Date.now() >= cowObj.milkReadyAt);
      const bob = isSick ? 3 : Math.sin(this.time * 2.5 + phase) * 2;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 10, 23, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isSick ? '#f3e8ff' : '#ffffff';
      ctx.strokeStyle = isSick ? '#7e22ce' : '#334155'; ctx.lineWidth = 2;
      this.roundRect(ctx, cx - 20, cy - 16 + bob, 40, 24, 12); ctx.fill(); ctx.stroke();
      // Spots
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(cx - 4, cy - 6 + bob, 6, 0, Math.PI * 2); ctx.arc(cx + 10, cy - 10 + bob, 4.5, 0, Math.PI * 2); ctx.fill();
      // Horns
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.ellipse(cx - 24, cy - 23 + bob, 3, 5, -0.4, 0, Math.PI * 2); ctx.ellipse(cx - 12, cy - 23 + bob, 3, 5, 0.4, 0, Math.PI * 2); ctx.fill();
      // Head
      ctx.fillStyle = isSick ? '#f3e8ff' : '#ffffff';
      ctx.beginPath(); ctx.arc(cx - 18, cy - 14 + bob, 11.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Cute eyes
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(cx - 22, cy - 16 + bob, 1.8, 0, Math.PI * 2); ctx.arc(cx - 14, cy - 16 + bob, 1.8, 0, Math.PI * 2); ctx.fill();
      // Pink muzzle
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath(); ctx.ellipse(cx - 18, cy - 9 + bob, 8.5, 5, 0, 0, Math.PI * 2); ctx.fill();
      if (isSick || isMilkReady) {
        const fb = Math.sin(this.time * 4 + phase) * 2;
        ctx.fillStyle = isSick ? '#9333ea' : '#0284c7';
        this.roundRect(ctx, cx - 14, cy - 45 + fb, 28, 21, 10); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.font = '12px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(isSick ? '💊' : '🥛', cx, cy - 34.5 + fb);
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
      ctx.beginPath(); ctx.ellipse(0, 9, 21 * scale, 8.5 * scale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.scale(scale, scale);
      // Curly tail
      ctx.strokeStyle = '#db2777'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(20, -6 + bob, 4, 0, Math.PI * 1.5); ctx.stroke();
      // Body
      ctx.fillStyle = isMuddy ? '#d6a29a' : '#f9a8d4';
      ctx.strokeStyle = readyExport ? '#ca8a04' : '#9d174d'; ctx.lineWidth = readyExport ? 2.6 : 2;
      this.roundRect(ctx, -18, -14 + bob, 36, 22, 11); ctx.fill(); ctx.stroke();
      // Ears
      ctx.fillStyle = '#f472b6';
      ctx.beginPath(); ctx.ellipse(-14, -15 + bob, 4.5, 5.5, -0.4, 0, Math.PI * 2); ctx.ellipse(-4, -15 + bob, 4.5, 5.5, 0.4, 0, Math.PI * 2); ctx.fill();
      if (isMuddy) {
        ctx.fillStyle = '#78350f';
        ctx.beginPath(); ctx.arc(4, -4 + bob, 6, 0, Math.PI * 2); ctx.arc(-7, 1 + bob, 4, 0, Math.PI * 2); ctx.fill();
      }
      // Eyes & snout
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(-13, -8 + bob, 1.7, 0, Math.PI * 2); ctx.arc(-6, -8 + bob, 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath(); ctx.ellipse(-16, -3 + bob, 7, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#831843';
      ctx.beginPath(); ctx.arc(-18, -3 + bob, 1.2, 0, Math.PI * 2); ctx.arc(-14, -3 + bob, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      if (readyExport || isMuddy) {
        const fb = Math.sin(this.time * 4.5) * 2;
        ctx.fillStyle = readyExport ? '#ca8a04' : '#b45309';
        this.roundRect(ctx, -22, -42 + fb, 44, 21, 10); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 10px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(readyExport ? '🏆100kg' : '🚿 Bùn!', 0, -31.5 + fb);
      }
      ctx.restore();
    }

    drawSparklePickup(ctx, cx, cy, pk) {
      const pulse = Math.sin(this.time * 5 + cx) * 3.5;
      ctx.save();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.48)';
      ctx.beginPath(); ctx.arc(cx, cy, 19 + pulse * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.font = '22px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pk.type === 'bait' ? '🦐' : (pk.type === 'mini_quiz' ? '❓' : '💰'), cx, cy - 2 + pulse * 0.5);
      ctx.restore();
    }

    drawPetFollower(ctx, cx, cy, petId) {
      const pests = this.state.plots.filter(p => p.stage > 0 && (p.status === 'pest' || p.status === 'boss')).length;
      const bounce = Math.abs(Math.sin(this.time * 7)) * 3;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(0, 3, 12, 5, 0, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      if (this.petPos.dir === 'left') ctx.scale(-1, 1);
      const yOff = -bounce;
      ctx.strokeStyle = '#3b2314'; ctx.lineWidth = 1.6;

      if (petId === 'mini_robot') {
        ctx.fillStyle = '#38bdf8';
        this.roundRect(ctx, -10, -20 + yOff, 20, 18, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        this.roundRect(ctx, -7, -16 + yOff, 14, 8, 3); ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(-4, -13 + yOff, 3, 3); ctx.fillRect(2, -13 + yOff, 3, 3);
      } else if (petId === 'shiba_dog') {
        ctx.fillStyle = '#d97706';
        this.roundRect(ctx, -11, -15 + yOff, 22, 14, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(6, -18 + yOff, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.arc(8, -16 + yOff, 5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#fb923c';
        this.roundRect(ctx, -10, -14 + yOff, 20, 13, 6); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(5, -17 + yOff, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -23 + yOff); ctx.lineTo(3, -30 + yOff); ctx.lineTo(6, -24 + yOff);
        ctx.moveTo(6, -24 + yOff); ctx.lineTo(10, -30 + yOff); ctx.lineTo(12, -22 + yOff);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(3, -19 + yOff, 2.2, 2.2); ctx.fillRect(8, -19 + yOff, 2.2, 2.2);
      }
      ctx.restore();

      if (pests > 0 && Math.sin(this.time * 1.3) > 0.35) {
        ctx.fillStyle = '#ffffff';
        this.roundRect(ctx, -16, -49, 32, 20, 10); ctx.fill();
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.font = '800 11px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🐛!', 0, -39);
      }
      ctx.restore();
    }

    drawAvatar5Layers(ctx, cx, cy, playerObj) {
      const av = playerObj.avatar || {};
      const dir = playerObj.dir || 'down';
      const isBack = dir === 'up';
      const flipX = dir === 'left' ? -1 : 1;
      const stride = Math.sin(this.walkPhase) * 4.5;
      const bounce = Math.abs(Math.cos(this.walkPhase)) * (this.walkPhase > 0 ? 3 : 0);

      ctx.save();
      ctx.translate(cx, cy);

      // LAYER 1: Ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath(); ctx.ellipse(0, 4, 17, 7.5, 0, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.scale(flipX, 1);
      ctx.strokeStyle = '#3b2314'; ctx.lineWidth = 1.8;

      // LAYER 2: Animated legs & shoes
      ctx.fillStyle = '#334155';
      this.roundRect(ctx, -9, -12 + stride * 0.4, 7, 14, 3); ctx.fill(); ctx.stroke();
      this.roundRect(ctx, 2, -12 - stride * 0.4, 7, 14, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#78350f';
      this.roundRect(ctx, -10, -2 + stride * 0.4, 9, 5, 2); ctx.fill();
      this.roundRect(ctx, 1, -2 - stride * 0.4, 9, 5, 2); ctx.fill();

      // LAYER 3: Outfit
      let shirtColor = '#2563eb', trimColor = '#facc15';
      if (av.outfit === 'hoodie_mint') { shirtColor = '#10b981'; trimColor = '#d1fae5'; }
      else if (av.outfit === 'jacket_star') { shirtColor = '#f59e0b'; trimColor = '#fef08a'; }

      ctx.fillStyle = shirtColor;
      this.roundRect(ctx, -13, -31 - bounce, 26, 22, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = trimColor;
      if (av.outfit === 'farmer_blue' || !av.outfit) {
        ctx.fillRect(-9, -30 - bounce, 4, 11);
        ctx.fillRect(5, -30 - bounce, 4, 11);
        ctx.fillRect(-9, -20 - bounce, 18, 7);
      } else if (av.outfit === 'hoodie_mint') {
        this.roundRect(ctx, -7, -19 - bounce, 14, 7, 3); ctx.fill();
      } else if (av.outfit === 'jacket_star') {
        ctx.fillRect(-2, -30 - bounce, 4, 20);
      }

      // Arms
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath(); ctx.arc(-14, -20 - bounce + stride * 0.3, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(14, -20 - bounce - stride * 0.3, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // LAYER 4: Chibi Head, Hair & Expressive Eyes
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath(); ctx.arc(0, -43 - bounce, 15.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (isBack) {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.arc(0, -44 - bounce, 15.8, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.arc(0, -46 - bounce, 15.4, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(-5, -42 - bounce, 2.5, 0, Math.PI * 2); ctx.arc(5, -42 - bounce, 2.5, 0, Math.PI * 2); ctx.fill();
        // Shiny eye catchlights
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-5.8, -42.8 - bounce, 0.9, 0, Math.PI * 2); ctx.arc(4.2, -42.8 - bounce, 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(244,63,94,0.36)';
        ctx.beginPath(); ctx.ellipse(-9.2, -38 - bounce, 3.2, 2, 0, 0, Math.PI * 2); ctx.ellipse(9.2, -38 - bounce, 3.2, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, -39 - bounce, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }

      // LAYER 5: Accessories & Hats
      if (av.acc === 'scarf_gold') {
        ctx.fillStyle = '#facc15';
        this.roundRect(ctx, -12, -32 - bounce, 24, 6, 3); ctx.fill(); ctx.stroke();
        ctx.fillRect(5, -28 - bounce, 5, 11);
      }
      if (!isBack && av.acc === 'glasses_cool') {
        ctx.fillStyle = '#0f172a';
        this.roundRect(ctx, -11, -45 - bounce, 9, 6, 2); ctx.fill();
        this.roundRect(ctx, 2, -45 - bounce, 9, 6, 2); ctx.fill();
        ctx.fillRect(-2, -43 - bounce, 4, 2);
      }
      if (av.acc === 'headphones') {
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, -45 - bounce, 17, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#0284c7';
        this.roundRect(ctx, -19, -47 - bounce, 6, 11, 3); ctx.fill();
        this.roundRect(ctx, 13, -47 - bounce, 6, 11, 3); ctx.fill();
      }

      if (av.hat === 'straw_hat') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.ellipse(0, -54 - bounce, 22, 6.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(0, -55 - bounce, 12.2, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444'; ctx.fillRect(-12, -57 - bounce, 24, 3.2);
      } else if (av.hat === 'cap_blue') {
        ctx.fillStyle = '#2563eb';
        ctx.beginPath(); ctx.arc(0, -52 - bounce, 14.5, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1d4ed8';
        this.roundRect(ctx, -2, -54 - bounce, 19, 5, 2.5); ctx.fill();
      } else if (av.hat === 'bandana_red') {
        ctx.fillStyle = '#ef4444';
        this.roundRect(ctx, -15, -54 - bounce, 30, 6.5, 3); ctx.fill(); ctx.stroke();
      } else if (av.hat === 'wizard_hat') {
        ctx.fillStyle = '#7e22ce';
        ctx.beginPath(); ctx.ellipse(0, -54 - bounce, 20, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-13, -55 - bounce); ctx.lineTo(0, -81 - bounce); ctx.lineTo(13, -55 - bounce); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15'; ctx.fillRect(-12, -58 - bounce, 24, 3.5);
      }

      ctx.restore();

      const pName = this.state.player.name || 'Minh';
      ctx.font = '800 11px system-ui, sans-serif';
      const nw = Math.max(42, ctx.measureText(pName).width + 16);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      this.roundRect(ctx, -nw / 2, -79 - bounce, nw, 18, 9); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pName, 0, -70 - bounce);
      ctx.restore();
    }

    drawButterflies(ctx) {
      this.butterflies.forEach((b, i) => {
        const bx = (b.x + Math.sin(this.time * 0.9 + b.phase) * 1.1) * TILE;
        const by = (b.y + Math.cos(this.time * 1.4 + b.phase) * 0.6) * TILE;
        const flap = Math.abs(Math.sin(this.time * 12 + i)) * 5.5 + 2;
        ctx.fillStyle = b.color;
        ctx.strokeStyle = b.accent; ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(bx - 3, by, flap, 3.8, -0.3, 0, Math.PI * 2);
        ctx.ellipse(bx + 3, by, flap, 3.8, 0.3, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      });
    }

    drawGoldenMotes(ctx) {
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const mx = (16.5 + ((i * 0.7 + Math.sin(this.time * 0.7 + i)) % 3.4)) * TILE;
        const my = (1.5 + ((this.time * 0.35 + i * 0.6) % 2.8)) * TILE;
        const alpha = 0.35 + Math.sin(this.time * 3 + i) * 0.3;
        ctx.fillStyle = `rgba(254, 240, 138, ${Math.max(0.1, alpha)})`;
        ctx.beginPath(); ctx.arc(mx, my, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    drawSoftCloudShadows(ctx) {
      ctx.save();
      const drift = (this.time * 16) % (WORLD_W + 400);
      ctx.fillStyle = 'rgba(20, 83, 45, 0.05)';
      ctx.beginPath(); ctx.ellipse(drift - 200, 320, 150, 60, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(((drift + 620) % (WORLD_W + 400)) - 200, 650, 170, 68, -0.1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    drawTapRipple(ctx) {
      if (!this.tapRipple) return;
      const prog = this.tapRipple.t / 0.75;
      ctx.save();
      ctx.strokeStyle = this.tapRipple.color || '#ffffff';
      ctx.globalAlpha = Math.max(0, 1 - prog);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.tapRipple.x * TILE, this.tapRipple.y * TILE, 8 + prog * 28, 0, Math.PI * 2);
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
    COLS, ROWS, TILE, PLOT_COORDS,
    isWalkableTile, findPathBFS, AvatarWorld
  };
})(window);
