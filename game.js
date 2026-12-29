/**
 * CHRONICLE THEODOLITE (G1107)
 * Phase 1: Canvas & Parchment Setup (1280x720)
 */

(() => {
  const BASE_WIDTH = 1280;
  const BASE_HEIGHT = 720;

  const PALETTE = {
    vellum: '#F4EBD0',
    vellumEdge: '#DFCFA6',
    burntUmber: '#2C1E16',
    umberSoft: 'rgba(44, 30, 22, 0.45)',
    umberFaint: 'rgba(44, 30, 22, 0.14)',
    sepiaTint: '#6B4F3A',
    gold: '#D4AF37',
    goldBright: '#F6DC7D',
    goldDark: '#8C6A1A',
    brassLight: '#E1C16E',
    brassMid: '#B88D38',
    brassDark: '#6A4D18',
    lensBlue: '#5D8AA8',
    lockedGlow: 'rgba(212, 175, 55, 0.55)',
  };

  const CLICK_INCREMENT_RAD = Math.PI / 12; // 15 degrees per click
  const LOCK_TOLERANCE_RAD = 0.085; // ~4.8 degrees tolerance
  const DRAG_THRESHOLD_PX = 6;
  const THEODOLITE_HIT_RADIUS = 44;

  // Core game state object
  const gameState = {
    level: 1,
    activationCount: 0,
    gameState: 'PLAYING',
    theodolites: [],
    astrolabeSeals: [],
  };

  // Level 1 layout: brass surveying theodolites & glowing gold astrolabe seals
  function initLevel1() {
    gameState.level = 1;
    gameState.activationCount = 0;
    gameState.gameState = 'PLAYING';

    gameState.astrolabeSeals = [
      { id: 'S1', x: 640, y: 200, radius: 34, isLocked: false, label: 'ZENITH' },
      { id: 'S2', x: 960, y: 390, radius: 34, isLocked: false, label: 'SOLSTICE' },
      { id: 'S3', x: 320, y: 390, radius: 34, isLocked: false, label: 'EQUINOX' },
    ];

    gameState.theodolites = [
      {
        id: 'T1',
        x: 420,
        y: 530,
        radius: 30,
        angle: -Math.PI * 0.72, // start misaligned
        targetSealId: 'S1',
        isLocked: false,
        hovered: false,
        pulse: 0,
      },
      {
        id: 'T2',
        x: 640,
        y: 530,
        radius: 30,
        angle: -Math.PI * 0.2,
        targetSealId: 'S2',
        isLocked: false,
        hovered: false,
        pulse: 0,
      },
      {
        id: 'T3',
        x: 860,
        y: 530,
        radius: 30,
        angle: -Math.PI * 0.85,
        targetSealId: 'S3',
        isLocked: false,
        hovered: false,
        pulse: 0,
      },
    ];

    evaluateLocks();
  }

  // Expose for inspection / future phase hooks
  window.CHRONICLE_STATE = gameState;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // Offscreen cache for procedural parchment so it is generated once
  const parchmentCanvas = document.createElement('canvas');
  parchmentCanvas.width = BASE_WIDTH;
  parchmentCanvas.height = BASE_HEIGHT;
  const pCtx = parchmentCanvas.getContext('2d');

  // Deterministic PRNG for repeatable paper grain texture
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Generates warm vellum base, radial aging vignette,
   * pixel-level paper grain noise, and subtle fiber streaks.
   */
  function buildParchmentTexture() {
    const rand = mulberry32(1107);

    // 1. Warm vellum base
    pCtx.fillStyle = PALETTE.vellum;
    pCtx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    // 2. Subtle radial aging vignette
    const vignette = pCtx.createRadialGradient(
      BASE_WIDTH / 2,
      BASE_HEIGHT / 2,
      BASE_HEIGHT * 0.35,
      BASE_WIDTH / 2,
      BASE_HEIGHT / 2,
      BASE_WIDTH * 0.65
    );
    vignette.addColorStop(0, 'rgba(244, 235, 208, 0)');
    vignette.addColorStop(0.75, 'rgba(205, 182, 134, 0.22)');
    vignette.addColorStop(1, 'rgba(130, 96, 62, 0.38)');
    pCtx.fillStyle = vignette;
    pCtx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    // 3. Procedural paper grain noise
    const imageData = pCtx.getImageData(0, 0, BASE_WIDTH, BASE_HEIGHT);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const grain = (rand() - 0.5) * 18; // soft luminance variation
      const warmShift = (rand() - 0.5) * 6;
      data[i] = Math.min(255, Math.max(0, data[i] + grain + warmShift));
      data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + grain + warmShift * 0.4));
      data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + grain - warmShift * 0.3));
    }
    pCtx.putImageData(imageData, 0, 0);

    // 4. Fine organic paper fibers
    pCtx.save();
    pCtx.lineCap = 'round';
    for (let i = 0; i < 420; i++) {
      const x = rand() * BASE_WIDTH;
      const y = rand() * BASE_HEIGHT;
      const len = 8 + rand() * 26;
      const angle = rand() * Math.PI * 2;
      const cx = x + Math.cos(angle) * len * 0.5 + (rand() - 0.5) * 6;
      const cy = y + Math.sin(angle) * len * 0.5 + (rand() - 0.5) * 6;
      const ex = x + Math.cos(angle) * len;
      const ey = y + Math.sin(angle) * len;

      pCtx.strokeStyle =
        rand() > 0.5
          ? `rgba(44, 30, 22, ${0.02 + rand() * 0.03})`
          : `rgba(255, 252, 240, ${0.05 + rand() * 0.06})`;
      pCtx.lineWidth = 0.6 + rand() * 0.7;
      pCtx.beginPath();
      pCtx.moveTo(x, y);
      pCtx.quadraticCurveTo(cx, cy, ex, ey);
      pCtx.stroke();
    }
    pCtx.restore();

    // 5. Light age speckles
    for (let i = 0; i < 180; i++) {
      const x = rand() * BASE_WIDTH;
      const y = rand() * BASE_HEIGHT;
      const r = 0.5 + rand() * 1.4;
      pCtx.fillStyle = `rgba(72, 48, 30, ${0.05 + rand() * 0.09})`;
      pCtx.beginPath();
      pCtx.arc(x, y, r, 0, Math.PI * 2);
      pCtx.fill();
    }
  }

  /**
   * Draws burnt umber (#2C1E16) double border with corner brackets.
   */
  function drawBorders(target) {
    target.save();

    // Outer thick border
    target.strokeStyle = PALETTE.burntUmber;
    target.lineWidth = 6;
    target.strokeRect(18, 18, BASE_WIDTH - 36, BASE_HEIGHT - 36);

    // Inner hairline border
    target.lineWidth = 1.5;
    target.strokeRect(30, 30, BASE_WIDTH - 60, BASE_HEIGHT - 60);

    // Corner ornamental squares
    const inset = 30;
    const size = 14;
    const corners = [
      [inset, inset],
      [BASE_WIDTH - inset - size, inset],
      [inset, BASE_HEIGHT - inset - size],
      [BASE_WIDTH - inset - size, BASE_HEIGHT - inset - size],
    ];

    target.fillStyle = PALETTE.vellum;
    target.strokeStyle = PALETTE.burntUmber;
    target.lineWidth = 1.5;
    for (const [cx, cy] of corners) {
      target.fillRect(cx, cy, size, size);
      target.strokeRect(cx, cy, size, size);
    }

    target.restore();
  }

  /**
   * Draws the title header and minimal Phase 1 state readout.
   */
  function drawHeaderAndStatus(target) {
    target.save();
    target.fillStyle = PALETTE.burntUmber;
    target.textAlign = 'center';
    target.textBaseline = 'middle';

    // Title
    target.font = 'bold 28px Georgia, "Times New Roman", serif';
    target.fillText('CHRONICLE THEODOLITE (G1107)', BASE_WIDTH / 2, 74);

    // Divider rule
    target.strokeStyle = PALETTE.umberSoft;
    target.lineWidth = 1;
    target.beginPath();
    target.moveTo(BASE_WIDTH / 2 - 260, 96);
    target.lineTo(BASE_WIDTH / 2 + 260, 96);
    target.stroke();

    // Minimal HUD readouts anchored to core state
    target.font = '14px Georgia, "Times New Roman", serif';
    target.fillStyle = PALETTE.sepiaTint;

    target.textAlign = 'left';
    target.fillText(`LEVEL: ${gameState.level}`, 54, 74);

    target.textAlign = 'right';
    target.fillText(
      `ACTIVATIONS: ${gameState.activationCount}   |   STATE: ${gameState.gameState}`,
      BASE_WIDTH - 54,
      74
    );

    // Center watermark crosshairs ready for Phase 2 geometry
    const cx = BASE_WIDTH / 2;
    const cy = BASE_HEIGHT / 2 + 20;
    target.strokeStyle = PALETTE.umberFaint;
    target.lineWidth = 1;
    target.beginPath();
    target.arc(cx, cy, 180, 0, Math.PI * 2);
    target.stroke();

    target.beginPath();
    target.moveTo(cx - 210, cy);
    target.lineTo(cx + 210, cy);
    target.moveTo(cx, cy - 210);
    target.lineTo(cx, cy + 210);
    target.stroke();

    target.textAlign = 'center';
    target.font = 'italic 14px Georgia, "Times New Roman", serif';
    target.fillStyle = PALETTE.umberSoft;
    const lockedCount = gameState.theodolites.filter((t) => t.isLocked).length;
    target.fillText(
      `Hover a brass theodolite: click to rotate +15° or drag smoothly to align with a gold astrolabe seal (${lockedCount}/${gameState.theodolites.length} locked)`,
      cx,
      BASE_HEIGHT - 54
    );

    target.restore();
  }

  function normalizeAngle(rad) {
    let a = rad % (Math.PI * 2);
    if (a > Math.PI) a -= Math.PI * 2;
    if (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function angleDiff(a, b) {
    return Math.abs(normalizeAngle(a - b));
  }

  function getCanvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((evt.clientX - rect.left) / rect.width) * BASE_WIDTH,
      y: ((evt.clientY - rect.top) / rect.height) * BASE_HEIGHT,
    };
  }

  function findTheodoliteAt(x, y) {
    for (let i = gameState.theodolites.length - 1; i >= 0; i--) {
      const t = gameState.theodolites[i];
      if (Math.hypot(x - t.x, y - t.y) <= THEODOLITE_HIT_RADIUS) {
        return t;
      }
    }
    return null;
  }

  /**
   * Checks whether each theodolite's transit scope aligns with its target seal
   * (or any seal within tolerance) and updates isLocked state + activationCount.
   */
  function evaluateLocks() {
    for (const seal of gameState.astrolabeSeals) {
      seal.isLocked = false;
    }

    let lockedTotal = 0;
    for (const t of gameState.theodolites) {
      let matchedSeal = null;
      for (const seal of gameState.astrolabeSeals) {
        const targetAngle = Math.atan2(seal.y - t.y, seal.x - t.x);
        if (angleDiff(t.angle, targetAngle) <= LOCK_TOLERANCE_RAD) {
          matchedSeal = seal;
          break;
        }
      }

      if (matchedSeal) {
        t.isLocked = true;
        t.lockedSealId = matchedSeal.id;
        matchedSeal.isLocked = true;
        lockedTotal++;
      } else {
        t.isLocked = false;
        t.lockedSealId = null;
      }
    }

    gameState.activationCount = lockedTotal;
  }

  /**
   * Draws dashed surveying sightlines from each theodolite along its scope angle.
   */
  function drawSightlines(target, timeSec) {
    for (const t of gameState.theodolites) {
      const dist = t.isLocked
        ? (() => {
            const s = gameState.astrolabeSeals.find((seal) => seal.id === t.lockedSealId);
            return s ? Math.hypot(s.x - t.x, s.y - t.y) : 480;
          })()
        : 480;

      const ex = t.x + Math.cos(t.angle) * dist;
      const ey = t.y + Math.sin(t.angle) * dist;

      target.save();
      if (t.isLocked) {
        // Soft gold outer glow
        target.strokeStyle = 'rgba(212, 175, 55, 0.35)';
        target.lineWidth = 8 + Math.sin(timeSec * 4) * 1.5;
        target.beginPath();
        target.moveTo(t.x, t.y);
        target.lineTo(ex, ey);
        target.stroke();

        // Crisp golden sightline
        target.strokeStyle = PALETTE.gold;
        target.lineWidth = 2.2;
        target.setLineDash([]);
        target.beginPath();
        target.moveTo(t.x, t.y);
        target.lineTo(ex, ey);
        target.stroke();
      } else {
        target.strokeStyle = t.hovered
          ? 'rgba(107, 79, 58, 0.65)'
          : 'rgba(44, 30, 22, 0.28)';
        target.lineWidth = t.hovered ? 1.8 : 1.3;
        target.setLineDash([7, 7]);
        target.beginPath();
        target.moveTo(t.x, t.y);
        target.lineTo(ex, ey);
        target.stroke();
      }
      target.restore();
    }
  }

  /**
   * Draws glowing gold (#D4AF37) astrolabe target seals.
   */
  function drawAstrolabeSeals(target, timeSec) {
    for (let i = 0; i < gameState.astrolabeSeals.length; i++) {
      const seal = gameState.astrolabeSeals[i];
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * (seal.isLocked ? 3.8 : 2.1) + i * 1.4);

      target.save();
      target.translate(seal.x, seal.y);

      // Ambient gold radial glow
      const glowRadius = seal.radius * (seal.isLocked ? 2.1 + pulse * 0.25 : 1.55 + pulse * 0.15);
      const glow = target.createRadialGradient(0, 0, seal.radius * 0.2, 0, 0, glowRadius);
      glow.addColorStop(
        0,
        seal.isLocked ? 'rgba(246, 220, 125, 0.72)' : 'rgba(212, 175, 55, 0.36)'
      );
      glow.addColorStop(0.55, seal.isLocked ? 'rgba(212, 175, 55, 0.28)' : 'rgba(212, 175, 55, 0.12)');
      glow.addColorStop(1, 'rgba(212, 175, 55, 0)');
      target.fillStyle = glow;
      target.beginPath();
      target.arc(0, 0, glowRadius, 0, Math.PI * 2);
      target.fill();

      // Rotating astrolabe outer ring
      target.save();
      target.rotate(timeSec * (seal.isLocked ? 0.5 : 0.18) * (i % 2 === 0 ? 1 : -1));
      target.strokeStyle = seal.isLocked ? PALETTE.goldBright : PALETTE.gold;
      target.lineWidth = seal.isLocked ? 2.6 : 2;
      target.beginPath();
      target.arc(0, 0, seal.radius, 0, Math.PI * 2);
      target.stroke();

      // Cardinal ticks on astrolabe ring
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const inner = k % 3 === 0 ? seal.radius - 7 : seal.radius - 4;
        target.beginPath();
        target.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        target.lineTo(Math.cos(a) * seal.radius, Math.sin(a) * seal.radius);
        target.stroke();
      }
      target.restore();

      // Inner eccentric astrolabe circle
      target.strokeStyle = PALETTE.burntUmber;
      target.lineWidth = 1.2;
      target.beginPath();
      target.arc(0, 0, seal.radius * 0.64, 0, Math.PI * 2);
      target.stroke();

      // Inner star emblem
      target.fillStyle = seal.isLocked ? PALETTE.goldBright : PALETTE.gold;
      target.strokeStyle = PALETTE.goldDark;
      target.lineWidth = 1;
      target.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
        const r = k % 2 === 0 ? seal.radius * 0.42 : seal.radius * 0.16;
        if (k === 0) target.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else target.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      target.closePath();
      target.fill();
      target.stroke();

      // Seal label
      target.font = 'bold 11px Georgia, "Times New Roman", serif';
      target.textAlign = 'center';
      target.textBaseline = 'top';
      target.fillStyle = seal.isLocked ? PALETTE.goldDark : PALETTE.burntUmber;
      target.fillText(seal.isLocked ? `${seal.label} • LOCKED` : seal.label, 0, seal.radius + 9);

      target.restore();
    }
  }

  /**
   * Draws brass surveying theodolites with rotatable transit scopes.
   */
  function drawTheodolites(target, timeSec) {
    for (const t of gameState.theodolites) {
      const isActive = t.hovered || dragState.target === t;
      target.save();
      target.translate(t.x, t.y);

      // Hover or locked aura ring
      if (isActive || t.isLocked) {
        const ringColor = t.isLocked
          ? `rgba(212, 175, 55, ${0.42 + 0.18 * Math.sin(timeSec * 4)})`
          : 'rgba(184, 141, 56, 0.35)';
        target.strokeStyle = ringColor;
        target.lineWidth = t.isLocked ? 4 : 2.5;
        target.beginPath();
        target.arc(0, 0, t.radius + 11, 0, Math.PI * 2);
        target.stroke();
      }

      // Tripod legs beneath base plate
      target.strokeStyle = PALETTE.burntUmber;
      target.lineWidth = 3;
      target.lineCap = 'round';
      const legAngles = [Math.PI * 0.65, Math.PI * 0.5, Math.PI * 0.35];
      for (const la of legAngles) {
        target.beginPath();
        target.moveTo(Math.cos(la) * 14, Math.sin(la) * 14);
        target.lineTo(Math.cos(la) * 40, Math.sin(la) * 40);
        target.stroke();
      }

      // Azimuth brass base plate with gradient
      const baseGrad = target.createRadialGradient(-8, -8, 4, 0, 0, t.radius);
      baseGrad.addColorStop(0, PALETTE.brassLight);
      baseGrad.addColorStop(0.6, PALETTE.brassMid);
      baseGrad.addColorStop(1, PALETTE.brassDark);
      target.fillStyle = baseGrad;
      target.strokeStyle = PALETTE.burntUmber;
      target.lineWidth = 2;
      target.beginPath();
      target.arc(0, 0, t.radius, 0, Math.PI * 2);
      target.fill();
      target.stroke();

      // Engraved degree markings
      target.strokeStyle = PALETTE.burntUmber;
      target.lineWidth = 1;
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const inner = k % 6 === 0 ? t.radius - 7 : t.radius - 4;
        target.beginPath();
        target.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        target.lineTo(Math.cos(a) * (t.radius - 1.5), Math.sin(a) * (t.radius - 1.5));
        target.stroke();
      }

      // Rotatable transit scope
      target.save();
      target.rotate(t.angle);

      // Eyepiece to objective barrel
      const scopeGrad = target.createLinearGradient(0, -8, 0, 8);
      scopeGrad.addColorStop(0, PALETTE.brassLight);
      scopeGrad.addColorStop(0.5, PALETTE.brassMid);
      scopeGrad.addColorStop(1, PALETTE.brassDark);
      target.fillStyle = scopeGrad;
      target.strokeStyle = PALETTE.burntUmber;
      target.lineWidth = 1.6;
      target.beginPath();
      target.roundRect(-24, -6.5, 58, 13, 3);
      target.fill();
      target.stroke();

      // Objective lens housing (front)
      target.fillStyle = t.isLocked ? PALETTE.goldBright : PALETTE.lensBlue;
      target.beginPath();
      target.roundRect(30, -8.5, 8, 17, 2);
      target.fill();
      target.stroke();

      // Eyepiece knob (back)
      target.fillStyle = PALETTE.brassDark;
      target.beginPath();
      target.roundRect(-29, -4.5, 6, 9, 1.5);
      target.fill();
      target.stroke();

      // Center pivot cap
      target.fillStyle = t.isLocked ? PALETTE.goldBright : PALETTE.brassLight;
      target.beginPath();
      target.arc(0, 0, 7, 0, Math.PI * 2);
      target.fill();
      target.stroke();

      target.restore();

      // ID and degree readout below tripod
      const deg = Math.round(((t.angle * 180) / Math.PI + 360) % 360);
      target.font = 'bold 11px Georgia, "Times New Roman", serif';
      target.textAlign = 'center';
      target.textBaseline = 'top';
      target.fillStyle = t.isLocked ? PALETTE.goldDark : PALETTE.burntUmber;
      target.fillText(`${t.id} • ${deg}°${t.isLocked ? ' • LOCKED' : ''}`, 0, 44);

      target.restore();
    }
  }

  // Pointer interaction state: supports click-to-step AND smooth drag
  const dragState = {
    target: null,
    startX: 0,
    startY: 0,
    hasDragged: false,
  };

  canvas.addEventListener('pointerdown', (evt) => {
    const pos = getCanvasCoords(evt);
    const hit = findTheodoliteAt(pos.x, pos.y);
    if (!hit) return;

    dragState.target = hit;
    dragState.startX = pos.x;
    dragState.startY = pos.y;
    dragState.hasDragged = false;
    canvas.setPointerCapture(evt.pointerId);
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', (evt) => {
    const pos = getCanvasCoords(evt);

    if (dragState.target) {
      const moved = Math.hypot(pos.x - dragState.startX, pos.y - dragState.startY);
      if (moved >= DRAG_THRESHOLD_PX) {
        dragState.hasDragged = true;
      }
      if (dragState.hasDragged) {
        dragState.target.angle = Math.atan2(pos.y - dragState.target.y, pos.x - dragState.target.x);
        evaluateLocks();
      }
      return;
    }

    let anyHover = false;
    for (const t of gameState.theodolites) {
      const isOver = Math.hypot(pos.x - t.x, pos.y - t.y) <= THEODOLITE_HIT_RADIUS;
      t.hovered = isOver;
      if (isOver) anyHover = true;
    }
    canvas.style.cursor = anyHover ? 'grab' : 'default';
  });

  canvas.addEventListener('pointerup', (evt) => {
    if (!dragState.target) return;

    if (!dragState.hasDragged) {
      // Fixed-increment rotation on simple click
      dragState.target.angle = normalizeAngle(dragState.target.angle + CLICK_INCREMENT_RAD);
      evaluateLocks();
    }

    if (canvas.hasPointerCapture(evt.pointerId)) {
      canvas.releasePointerCapture(evt.pointerId);
    }
    dragState.target = null;
    dragState.hasDragged = false;
    canvas.style.cursor = 'grab';
  });

  canvas.addEventListener('pointerleave', () => {
    if (!dragState.target) {
      for (const t of gameState.theodolites) t.hovered = false;
      canvas.style.cursor = 'default';
    }
  });

  /**
   * Handles high-DPI crispness while keeping logical coordinate space 1280x720.
   */
  function configureCanvasResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = BASE_WIDTH * dpr;
    canvas.height = BASE_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function render(timeSec = 0) {
    ctx.clearRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
    ctx.drawImage(parchmentCanvas, 0, 0);
    drawBorders(ctx);
    drawHeaderAndStatus(ctx);
    drawSightlines(ctx, timeSec);
    drawAstrolabeSeals(ctx, timeSec);
    drawTheodolites(ctx, timeSec);
  }

  function update(_dt) {
    // Reserved for Phase 3+ simulation logic
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;
    update(dt);
    render(now / 1000);
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => {
    configureCanvasResolution();
    render(performance.now() / 1000);
  });

  // Boot
  initLevel1();
  buildParchmentTexture();
  configureCanvasResolution();
  requestAnimationFrame(loop);
})();
