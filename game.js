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
    target.font = 'italic 15px Georgia, "Times New Roman", serif';
    target.fillStyle = PALETTE.umberSoft;
    target.fillText('Phase 1 — Canvas & Parchment Initialized', cx, BASE_HEIGHT - 54);

    target.restore();
  }

  /**
   * Handles high-DPI crispness while keeping logical coordinate space 1280x720.
   */
  function configureCanvasResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = BASE_WIDTH * dpr;
    canvas.height = BASE_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function render() {
    ctx.clearRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
    ctx.drawImage(parchmentCanvas, 0, 0);
    drawBorders(ctx);
    drawHeaderAndStatus(ctx);
  }

  function update(_dt) {
    // Reserved for Phase 2+ simulation logic
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => {
    configureCanvasResolution();
    render();
  });

  // Boot
  buildParchmentTexture();
  configureCanvasResolution();
  requestAnimationFrame(loop);
})();
