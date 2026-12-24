(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // DOM elements
  const hud = document.getElementById('hud');
  const pedals = document.getElementById('pedals');
  const batteryFill = document.getElementById('batteryFill');
  const speedFill = document.getElementById('speedFill');
  const coinText = document.getElementById('coinText');
  const flipText = document.getElementById('flipText');
  const distText = document.getElementById('distText');
  const muteBtn = document.getElementById('muteBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const brakeBtn = document.getElementById('brakeBtn');
  const gasBtn = document.getElementById('gasBtn');

  const startOverlay = document.getElementById('startOverlay');
  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const garageOverlay = document.getElementById('garageOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');

  const goTitle = document.getElementById('goTitle');
  const goReason = document.getElementById('goReason');
  const goDist = document.getElementById('goDist');
  const goBest = document.getElementById('goBest');
  const goFlips = document.getElementById('goFlips');
  const goCoins = document.getElementById('goCoins');
  const garageCoins = document.getElementById('garageCoins');
  const upgradeList = document.getElementById('upgradeList');

  // Resize canvas
  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // Persistent Save
  const SAVE_KEY = 'neon_puff_climb_v1';
  let autopilot = false; // the game drives itself while previewed on the portfolio
  let save;

  function loadSave() {
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (_) {}
    const whole = (value, fallback, max = Infinity) =>
      Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : fallback;
    const up = stored?.upgrades;
    save = {
      coins: whole(stored?.coins, stored ? 0 : 60),
      bestDist: whole(stored?.bestDist, 0),
      muted: Boolean(stored?.muted),
      upgrades: {
        engine: whole(up?.engine, 0, 5),
        suspension: whole(up?.suspension, 0, 5),
        tires: whole(up?.tires, 0, 5),
        battery: whole(up?.battery, 0, 5)
      }
    };
  }
  loadSave();

  function persistSave() {
    if (autopilot) return; // the preview never touches the player's save
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) {}
  }

  const UPGRADE_META = [
    { key: 'engine', icon: '⚡', label: 'Engine / Thruster', baseCost: 40, step: 45 },
    { key: 'suspension', icon: '🌀', label: 'Suspension', baseCost: 35, step: 40 },
    { key: 'tires', icon: '🛞', label: 'Tires / Grip', baseCost: 35, step: 40 },
    { key: 'battery', icon: '🔋', label: 'Battery Tank', baseCost: 30, step: 35 },
  ];

  function upgradeCost(meta) {
    return meta.baseCost + save.upgrades[meta.key] * meta.step;
  }

  // Web Audio Synthwave Engine
  let audioCtx = null;
  let engineOsc = null;
  let engineGain = null;

  function unlockAudio() {
    if (autopilot) return;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      engineOsc = audioCtx.createOscillator();
      engineGain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 65;
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      engineGain.gain.value = 0;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(audioCtx.destination);
      engineOsc.start();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, endFreq, dur, type = 'sine', vol = 0.1, delay = 0) {
    if (save.muted || autopilot || !audioCtx) return;
    const now = audioCtx.currentTime + delay;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  function sfxChip() {
    playTone(880, 1320, 0.12, 'triangle', 0.1);
    playTone(1320, 1760, 0.14, 'sine', 0.08, 0.04);
  }
  function sfxBattery() {
    playTone(440, 880, 0.14, 'sawtooth', 0.08);
    playTone(660, 1320, 0.2, 'triangle', 0.1, 0.07);
  }
  function sfxFlip() {
    playTone(523, 523, 0.1, 'triangle', 0.11, 0);
    playTone(659, 659, 0.1, 'triangle', 0.11, 0.07);
    playTone(784, 784, 0.12, 'triangle', 0.12, 0.14);
    playTone(1046, 1568, 0.28, 'sine', 0.13, 0.21);
  }
  function sfxAir() {
    playTone(600, 900, 0.18, 'sine', 0.09);
  }
  function sfxCrash() {
    playTone(260, 60, 0.3, 'sawtooth', 0.13);
    playTone(180, 48, 0.26, 'square', 0.09, 0.04);
  }
  function sfxClick() {
    playTone(520, 740, 0.06, 'triangle', 0.07);
  }

  function updateMuteUI() {
    muteBtn.textContent = save.muted ? '🔇' : '🔊';
  }
  updateMuteUI();

  // Input state
  const keys = { gas: false, brake: false };
  function syncPedalUI() {
    gasBtn.classList.toggle('active', keys.gas);
    brakeBtn.classList.toggle('active', keys.brake);
  }

  function clearInput() {
    keys.gas = keys.brake = false;
    syncPedalUI();
  }

  const KEY_ACTIONS = { ArrowRight: 'gas', KeyD: 'gas', ArrowLeft: 'brake', KeyA: 'brake' };

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const action = KEY_ACTIONS[e.code];
    if (action) {
      e.preventDefault();
      unlockAudio();
      keys[action] = true;
      syncPedalUI();
    }
    if (e.repeat) return;
    if ((e.code === 'KeyP' || e.code === 'Escape') && (state === 'playing' || state === 'paused')) togglePause();
    if (e.code === 'KeyR' && (state === 'gameover' || state === 'playing')) startRun();
  });
  window.addEventListener('keyup', (e) => {
    const action = KEY_ACTIONS[e.code];
    if (action) {
      keys[action] = false;
      syncPedalUI();
    }
  });

  function bindPedal(btn, prop) {
    const down = (e) => { e.preventDefault(); unlockAudio(); keys[prop] = true; syncPedalUI(); };
    const up = (e) => { e.preventDefault(); keys[prop] = false; syncPedalUI(); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  bindPedal(gasBtn, 'gas');
  bindPedal(brakeBtn, 'brake');

  // Holding the road itself works too: right half for gas, left half for brake
  const roadPointers = new Map();
  canvas.addEventListener('pointerdown', (e) => {
    if (state !== 'playing' || e.button > 0) return;
    unlockAudio();
    const prop = e.clientX > W / 2 ? 'gas' : 'brake';
    roadPointers.set(e.pointerId, prop);
    keys[prop] = true;
    syncPedalUI();
  });
  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, (e) => {
      if (!roadPointers.has(e.pointerId)) return;
      keys[roadPointers.get(e.pointerId)] = false;
      roadPointers.delete(e.pointerId);
      syncPedalUI();
    });
  }

  // Procedural rolling terrain
  function terrainY(x) {
    if (x < 120) return 0;
    const t = x - 120;
    const ramp = Math.min(1, t / 420);
    const diff = 1 + Math.min(1.65, x / 6200);
    const h1 = Math.sin(t * 0.0042) * 60 * diff;
    const h2 = Math.sin(t * 0.0098 + 1.1) * 28 * diff;
    const h3 = Math.sin(t * 0.0195 + 2.5) * 11 * diff;
    return -(h1 + h2 + h3) * ramp;
  }

  function terrainSlope(x) {
    const e = 4;
    return (terrainY(x + e) - terrainY(x - e)) / (e * 2);
  }

  function terrainNormal(x) {
    const m = terrainSlope(x);
    const l = Math.hypot(m, 1);
    return { nx: m / l, ny: -1 / l };
  }

  // Game State
  let state = 'menu';
  let lastTime = 0;
  let worldTime = 0;
  let camX = 0, camY = -90;
  let shakeTime = 0, shakeMag = 0;
  let runCoins = 0;
  let runFlips = 0;
  let maxDistPx = 0;
  let newRecordFired = false;
  let outOfBatTimer = 0;
  let crashTimer = 0;
  let gameOverReason = '';

  // Car object
  const car = {
    x: 60, y: -55, vx: 0, vy: 0,
    angle: 0, av: 0, wheelRot: 0,
    frontComp: 0, rearComp: 0,
    frontGrounded: false, rearGrounded: false,
    airTime: 0, airAngleSum: 0,
    battery: 100, maxBattery: 100,
    crashed: false,
    blinkTimer: 2.5,
    eyesClosed: false
  };

  // World objects
  let items = [];
  let nextCoinX = 280;
  let nextBatX = 640;
  let particles = [];
  let popups = [];
  let stars = [];
  let buildings = [];
  let drones = [];

  for (let i = 0; i < 95; i++) {
    stars.push({
      x: Math.random(),
      y: Math.random() * 0.62,
      r: 1 + Math.random() * 2.1,
      tw: Math.random() * Math.PI * 2,
      col: Math.random() < 0.25 ? '#00F5FF' : (Math.random() < 0.25 ? '#FF4FD8' : '#FFFFFF')
    });
  }

  const BILLBOARDS = ['NEON', 'PUFF', 'NYAN', 'CYBER', 'MEOW', '2099'];
  for (let i = 0; i < 24; i++) {
    const w = 54 + Math.random() * 58;
    buildings.push({
      x: i * 86,
      w,
      h: 90 + Math.random() * 190,
      col: i % 2 === 0 ? '#1C0E38' : '#25124A',
      accent: i % 3 === 0 ? '#00F5FF' : (i % 3 === 1 ? '#FF4FD8' : '#FFE66D'),
      hasSign: Math.random() < 0.4,
      sign: BILLBOARDS[i % BILLBOARDS.length]
    });
  }

  for (let i = 0; i < 7; i++) {
    drones.push({
      x: Math.random() * 1600,
      y: 90 + Math.random() * 160,
      spd: 22 + Math.random() * 28,
      phase: Math.random() * Math.PI * 2,
      col: i % 2 === 0 ? '#00F5FF' : '#FF4FD8'
    });
  }

  function resetCar() {
    const cap = 100 + save.upgrades.battery * 25;
    car.x = 60;
    car.y = terrainY(60) - 52;
    car.vx = 0; car.vy = 0;
    car.angle = 0; car.av = 0; car.wheelRot = 0;
    car.frontComp = 0; car.rearComp = 0;
    car.frontGrounded = false; car.rearGrounded = false;
    car.airTime = 0; car.airAngleSum = 0;
    car.maxBattery = cap; car.battery = cap;
    car.crashed = false;

    camX = car.x + lookLimit(120);
    camY = car.y - 45;
    runCoins = 0;
    runFlips = 0;
    maxDistPx = 0;
    newRecordFired = false;
    outOfBatTimer = 0;
    crashTimer = 0;
    gameOverReason = '';
    items = [];
    particles = [];
    popups = [];
    nextCoinX = 280;
    nextBatX = 640;
    spawnAhead();
  }

  function spawnAhead() {
    while (nextCoinX < car.x + 1900) {
      const count = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const cx = nextCoinX + i * 54;
        items.push({
          type: 'chip',
          x: cx,
          y: terrainY(cx) - 42 - Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 16,
          collected: false,
          phase: Math.random() * Math.PI * 2
        });
      }
      nextCoinX += 320 + Math.random() * 240;
    }
    while (nextBatX < car.x + 1900) {
      items.push({
        type: 'battery',
        x: nextBatX,
        y: terrainY(nextBatX) - 48,
        collected: false,
        phase: Math.random() * Math.PI * 2
      });
      nextBatX += 660 + Math.random() * 140;
    }
  }

  function addPopup(text, x, y, color = '#00F5FF', size = 22) {
    popups.push({ text, x, y, vy: -78, life: 1.05, color, size });
  }

  function spawnNeonTrail(x, y, vx, vy, color = '#00F5FF') {
    particles.push({
      kind: 'trail',
      x, y,
      vx: vx + (Math.random() - 0.5) * 40,
      vy: vy + (Math.random() - 0.5) * 28,
      r: 4 + Math.random() * 5,
      life: 0.4 + Math.random() * 0.2,
      maxLife: 0.6,
      color
    });
  }

  function spawnSparks(x, y, color = '#FFE66D', count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 140;
      particles.push({
        kind: 'spark',
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 25,
        r: 3 + Math.random() * 3.5,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        color
      });
    }
  }

  function spawnConfetti(x, y, count = 26) {
    const cols = ['#00F5FF', '#FF4FD8', '#FFE66D', '#5EFFC4', '#9B5DE5', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
      const sp = 120 + Math.random() * 210;
      particles.push({
        kind: 'confetti',
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        w: 7 + Math.random() * 4,
        h: 4 + Math.random() * 3,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 12,
        life: 0.95 + Math.random() * 0.45,
        maxLife: 1.4,
        color: cols[i % cols.length]
      });
    }
  }

  function triggerShake(mag, dur = 0.2) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  // Keeps the wheels from sinking into the road. Without this the springs bottom out
  // on steep hills and the car flips over inside the ground.
  const MAX_SINK = 24;
  // Tilting in the air: how long before a pedal takes effect, and how strongly it turns.
  // GAS is gentle because it is usually still held on take-off. BRAKE can finish a backflip.
  const GAS_TILT = { delay: 0.45, power: 3.5 };
  const BRAKE_TILT = { delay: 0.15, power: 22 };
  const SPIN_WEIGHT = 1500;

  function keepWheelsOnRoad() {
    for (const lx of [-33, 33]) {
      const cos = Math.cos(car.angle);
      const sin = Math.sin(car.angle);
      const rx = lx * cos - 26 * sin;
      const ry = lx * sin + 26 * cos;
      const wx = car.x + rx;
      const { nx, ny } = terrainNormal(wx);
      const sink = (car.y + ry + 17 - terrainY(wx)) * -ny - MAX_SINK;
      if (sink <= 0) continue;

      const lever = rx * ny - ry * nx;
      const share = 1 + (lever * lever) / SPIN_WEIGHT;
      car.x += nx * sink / share;
      car.y += ny * sink / share;
      car.angle += (lever / SPIN_WEIGHT) * sink / share;

      const into = (car.vx - car.av * ry) * nx + (car.vy + car.av * rx) * ny;
      if (into < 0) {
        car.vx -= nx * into / share;
        car.vy -= ny * into / share;
        car.av -= (lever / SPIN_WEIGHT) * into / share;
      }
    }
  }

  // How far the car leans compared with the road under it, from -PI to PI
  function leanFromRoad(x = car.x) {
    const lean = car.angle - Math.atan(terrainSlope(x));
    return Math.atan2(Math.sin(lean), Math.cos(lean));
  }

  // How far the camera may look ahead with the whole car still on screen, even on a phone
  function lookLimit(distance) {
    return Math.min(195, W * 0.36 - 72, distance);
  }

  // Physics step
  function stepPhysics(dt) {
    const frames = dt * 60; // the tuning below is per frame at 60 fps
    const enginePower = 1 + save.upgrades.engine * 0.17;
    const suspStiff = 1 + save.upgrades.suspension * 0.14;
    const gripBonus = 1 + save.upgrades.tires * 0.15;

    const gravity = 820;
    const wheelBaseHalf = 33;
    const wheelDrop = 26;
    const wheelRadius = 17;
    const springK = 265 * suspStiff;
    const damperC = 19.5 * Math.sqrt(suspStiff);

    const cosA = Math.cos(car.angle);
    const sinA = Math.sin(car.angle);

    // Battery drain
    const pressing = (keys.gas || keys.brake) && !car.crashed;
    if (state === 'playing' && !car.crashed) {
      car.battery = Math.max(0, car.battery - (pressing ? 6.0 : 2.1) * dt);
    }

    const hasBat = car.battery > 0;
    const driveGas = hasBat && !car.crashed && keys.gas;
    const driveBrake = hasBat && !car.crashed && keys.brake;

    const anchors = [
      { name: 'rear', lx: -wheelBaseHalf, ly: wheelDrop },
      { name: 'front', lx: wheelBaseHalf, ly: wheelDrop },
    ];

    const prevGrounded = car.frontGrounded || car.rearGrounded;
    let groundedCount = 0;
    car.frontGrounded = false;
    car.rearGrounded = false;

    let fx = 0, fy = gravity;
    let torque = 0;

    for (const w of anchors) {
      const wx = car.x + w.lx * cosA - w.ly * sinA;
      const wy = car.y + w.lx * sinA + w.ly * cosA;
      const gy = terrainY(wx);
      const pen = (wy + wheelRadius) - gy;

      if (pen > 0) {
        groundedCount++;
        if (w.name === 'front') car.frontGrounded = true;
        else car.rearGrounded = true;

        const comp = Math.min(28, pen);
        if (w.name === 'front') car.frontComp = comp * 0.55;
        else car.rearComp = comp * 0.55;

        const { nx, ny } = terrainNormal(wx);
        const rvx = car.vx - car.av * (wy - car.y);
        const rvy = car.vy + car.av * (wx - car.x);
        const vn = rvx * nx + rvy * ny;

        const fn = Math.max(0, comp * springK - vn * damperC);
        fx += nx * fn * 0.085;
        fy += ny * fn * 0.085;

        const tx = -ny, ty = nx;
        const vt = rvx * tx + rvy * ty;
        let drive = 0;
        if (driveGas) drive = 375 * enginePower * gripBonus;
        else if (driveBrake) drive = -285 * enginePower * gripBonus;

        const ft = drive - vt * 0.35;
        fx += tx * ft;
        fy += ty * ft;

        if ((driveGas || driveBrake) && Math.random() < 0.45 * frames) {
          spawnNeonTrail(wx, gy - 2, -tx * 70 * (driveGas ? 1 : -1), -20, driveGas ? '#00F5FF' : '#FF4FD8');
        }

        const rx = wx - car.x;
        const ry = wy - car.y;
        torque += (rx * (ny * fn * 0.085) - ry * (nx * fn * 0.085)) * 0.0021;
        torque += (rx * ty * ft - ry * tx * ft) * 0.00018;
      } else {
        if (w.name === 'front') car.frontComp *= Math.pow(0.8, frames);
        else car.rearComp *= Math.pow(0.8, frames);
      }
    }

    // Rear thruster exhaust trail when pressing gas
    if (driveGas && Math.random() < 0.7 * frames) {
      const ex = car.x - 48 * cosA;
      const ey = car.y - 48 * sinA;
      spawnNeonTrail(ex, ey, -cosA * 120, -sinA * 120, Math.random() < 0.5 ? '#00F5FF' : '#FF4FD8');
    }

    // Air control, flips & air-time bonus
    if (groundedCount === 0 && state === 'playing' && !car.crashed) {
      car.airTime += dt;
      car.airAngleSum += car.av * dt;
      // The longer the jump, the more a pedal tilts the car. Letting go gently turns it
      // back towards the road.
      const tilt = ({ delay, power }) => power * Math.min(1, Math.max(0, (car.airTime - delay) / 0.4));
      if (keys.brake) torque -= tilt(BRAKE_TILT);
      if (keys.gas) torque += tilt(GAS_TILT);
      if (keys.gas === keys.brake) {
        const lean = leanFromRoad(car.x + car.vx * 0.3);
        if (Math.abs(lean) < 1.6) torque -= lean * 7 + car.av * 1.5;
      }
    } else {
      if (!prevGrounded && groundedCount > 0 && state === 'playing') {
        if (car.vy > 360) triggerShake(Math.min(10, (car.vy - 300) * 0.025), 0.18);
      }
      if (Math.abs(car.airAngleSum) >= Math.PI * 1.65 && car.airTime > 0.35 && !car.crashed) {
        const flips = Math.max(1, Math.floor((Math.abs(car.airAngleSum) + 0.5) / (Math.PI * 2)));
        const bonus = flips * 100;
        runFlips += flips;
        runCoins += bonus;
        save.coins += bonus;
        persistSave();
        const label = car.airAngleSum < 0 ? 'BACKFLIP!' : 'FRONTFLIP!';
        addPopup(`${label} +${bonus}`, car.x, car.y - 82, '#FF4FD8', 25);
        spawnConfetti(car.x, car.y - 50, 28);
        triggerShake(7, 0.2);
        sfxFlip();
      } else if (car.airTime >= 1.25 && !car.crashed) {
        const airBonus = Math.floor(car.airTime * 25);
        runCoins += airBonus;
        save.coins += airBonus;
        persistSave();
        addPopup(`AIR TIME +${airBonus}`, car.x, car.y - 76, '#5EFFC4', 21);
        sfxAir();
      }
      car.airTime = 0;
      car.airAngleSum = 0;
    }

    // Integrate
    car.vx += fx * dt;
    car.vy += fy * dt;
    car.vx *= Math.pow(groundedCount > 0 ? 0.992 : 0.998, frames);
    car.vy *= Math.pow(0.998, frames);
    car.vx = Math.max(-420, Math.min(720, car.vx));

    car.av += torque * dt;
    car.av *= Math.pow(groundedCount > 0 ? 0.90 : 0.965, frames);
    car.av = Math.max(-7.6, Math.min(7.6, car.av));

    car.x += car.vx * dt;
    car.y += car.vy * dt;
    car.angle += car.av * dt;
    car.wheelRot += car.vx * dt * 0.06;
    keepWheelsOnRoad();

    if (car.x < 35) { car.x = 35; if (car.vx < 0) car.vx = 0; }

    // Cute visor blink
    car.blinkTimer -= dt;
    if (car.blinkTimer <= 0) {
      car.eyesClosed = !car.eyesClosed;
      car.blinkTimer = car.eyesClosed ? 0.14 : (2.2 + Math.random() * 2.5);
    }

    // Crash check
    if (state === 'playing' && !car.crashed) {
      const hx = car.x - Math.sin(car.angle) * (-42);
      const hy = car.y + Math.cos(car.angle) * (-42);
      const hg = terrainY(hx);
      // Only landing on the helmet counts: it has to touch the road with the car tipped over
      if (hy > hg - 8 && Math.abs(leanFromRoad(hx)) > 1.5) {
        car.crashed = true;
        gameOverReason = 'Puff bonked its glowing visor! 💫';
        sfxCrash();
        triggerShake(12, 0.3);
        spawnSparks(hx, hg - 8, '#FF4FD8', 16);
      }
    }

    if (car.crashed) {
      crashTimer += dt;
      car.vx *= Math.pow(0.94, frames);
      if (crashTimer > 1.15 && state === 'playing') endRun();
    }

    // Out of battery
    if (car.battery > 0) outOfBatTimer = 0;
    if (state === 'playing' && !car.crashed && car.battery <= 0) {
      outOfBatTimer += dt;
      if (Math.abs(car.vx) < 28 || outOfBatTimer > 2.5) {
        gameOverReason = 'Battery depleted! 🔋';
        endRun();
      }
    }

    // Collectibles
    if (state === 'playing') {
      spawnAhead();
      for (const it of items) {
        if (it.collected) continue;
        if (Math.hypot(car.x - it.x, (car.y - 10) - it.y) < 52) {
          it.collected = true;
          if (it.type === 'chip') {
            runCoins += 10;
            save.coins += 10;
            persistSave();
            addPopup('+10', it.x, it.y - 16, '#FFE66D', 20);
            spawnSparks(it.x, it.y, '#FFE66D', 8);
            sfxChip();
          } else {
            car.battery = car.maxBattery;
            addPopup('BATTERY FULL! 🔋', it.x, it.y - 20, '#00F5FF', 20);
            spawnSparks(it.x, it.y, '#00F5FF', 12);
            sfxBattery();
          }
        }
      }
      items = items.filter(it => !it.collected && it.x > car.x - 500);

      if (car.x - 60 > maxDistPx) maxDistPx = car.x - 60;
      const distM = Math.floor(maxDistPx / 18);
      if (distM > save.bestDist && save.bestDist > 0 && !newRecordFired) {
        newRecordFired = true;
        addPopup('NEW RECORD! 🏆', car.x, car.y - 96, '#5EFFC4', 24);
        spawnConfetti(car.x, car.y - 60, 26);
      }
    }

    // Smooth camera
    const lookAhead = lookLimit(Math.max(85, car.vx * 0.34 + 110));
    camX += (car.x + lookAhead - camX) * Math.min(1, dt * 6);
    camY += (car.y - 55 - camY) * Math.min(1, dt * 5);
    // In a fast drop, keep the car clear of the bottom edge on short screens
    camY = Math.max(camY, Math.min(car.y - 55, car.y - H * 0.42 + 80));
  }

  // Runs in every state, so the engine goes quiet when paused, over or in the menu
  function updateEngineSound() {
    if (!audioCtx || !engineGain) return;
    const running = state === 'playing' && !save.muted && !autopilot && !car.crashed && car.battery > 0;
    const driving = keys.gas || keys.brake;
    const freq = 58 + Math.min(145, Math.abs(car.vx) * 0.24) + (keys.gas ? 22 : 0);
    engineGain.gain.setTargetAtTime(running ? (driving ? 0.048 : 0.02) : 0, audioCtx.currentTime, 0.05);
    engineOsc.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.05);
  }

  function updateHUD() {
    const pct = Math.max(0, Math.min(100, (car.battery / car.maxBattery) * 100));
    batteryFill.style.width = pct + '%';
    batteryFill.classList.toggle('low', pct < 25);
    const speedPct = Math.min(100, (Math.abs(car.vx) / 620) * 100);
    speedFill.style.width = speedPct + '%';
    coinText.textContent = save.coins;
    flipText.textContent = runFlips;
    distText.textContent = Math.floor(maxDistPx / 18) + 'm';
  }

  function updateParticles(dt) {
    for (const p of particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') { p.vy += 320 * dt; p.rot += p.vr * dt; }
      else if (p.kind === 'spark') { p.vy += 180 * dt; }
    }
    particles = particles.filter(p => p.life > 0);
    for (const pop of popups) {
      pop.life -= dt * 1.1;
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.96, dt * 60);
    }
    popups = popups.filter(p => p.life > 0);
  }

  // Render Background: Synthwave Sky, Segmented Sun, Stars, City, Drones
  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0D0620');
    grad.addColorStop(0.45, '#2A1052');
    grad.addColorStop(0.82, '#6A1B78');
    grad.addColorStop(1, '#1A0B36');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Twinkling stars
    for (const s of stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(worldTime * 2.2 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.col;
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Giant segmented Synthwave Sun
    const sunX = W * 0.5;
    const sunY = H * 0.42;
    const sunR = Math.min(W, H) * 0.19;
    ctx.save();
    const sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
    sg.addColorStop(0, '#FFE66D');
    sg.addColorStop(0.55, '#FF6EC7');
    sg.addColorStop(1, '#9B5DE5');
    ctx.fillStyle = sg;
    ctx.shadowColor = '#FF4FD8';
    ctx.shadowBlur = 40;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Horizontal slice cutouts
    ctx.fillStyle = '#331257';
    for (let i = 0; i < 6; i++) {
      const sy = sunY + sunR * (0.08 + i * 0.15);
      const sh = 3 + i * 2.6;
      ctx.fillRect(sunX - sunR - 4, sy, sunR * 2 + 8, sh);
    }
    ctx.restore();

    // Parallax city skyline with cute billboards
    const citySpan = 24 * 86;
    const baseCityY = H * 0.72;
    for (const b of buildings) {
      // Wide screens need more than one copy of the city
      for (let bx = ((b.x - camX * 0.16) % citySpan + citySpan) % citySpan - 120; bx < W + 20; bx += citySpan) {
      ctx.fillStyle = b.col;
      ctx.fillRect(bx, baseCityY - b.h, b.w, b.h + 260);
      ctx.strokeStyle = b.accent;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, baseCityY - b.h, b.w, b.h);
      ctx.globalAlpha = 1;

      // Windows
      ctx.fillStyle = b.accent;
      ctx.globalAlpha = 0.45;
      for (let row = 0; 16 + row * 20 < b.h - 12; row++) {
        for (let col = 0; 10 + col * 14 < b.w - 14; col++) {
          if ((row * 2 + col + Math.floor(b.x)) % 3 !== 0) {
            ctx.fillRect(bx + 10 + col * 14, baseCityY - b.h + 16 + row * 20, 7, 10);
          }
        }
      }
      ctx.globalAlpha = 1;

      // Cute neon billboard
      if (b.hasSign) {
        const sy = baseCityY - b.h - 24;
        ctx.fillStyle = 'rgba(18, 8, 38, 0.9)';
        ctx.strokeStyle = b.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx + 6, sy, b.w - 12, 20, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = b.accent;
        ctx.font = '700 10px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.sign, bx + b.w / 2, sy + 14);
      }
      }
    }

    // Floating cute drones / lanterns
    for (const d of drones) {
      const dx = ((d.x - camX * 0.22 + worldTime * d.spd) % (W + 240) + (W + 240)) % (W + 240) - 120;
      const dy = d.y + Math.sin(worldTime * 3 + d.phase) * 10;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.fillStyle = d.col;
      ctx.shadowColor = d.col;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-2, -1, 2, 0, Math.PI * 2);
      ctx.arc(2.5, -1, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Terrain with glowing cyan/magenta edge & holographic grid
  function drawTerrain() {
    const startX = Math.floor((camX - W * 0.65) / 14) * 14;
    const endX = camX + W * 0.75;

    // Fill body
    ctx.beginPath();
    ctx.moveTo(startX, terrainY(startX));
    for (let x = startX; x <= endX; x += 14) ctx.lineTo(x, terrainY(x));
    ctx.lineTo(endX, camY + H + 220);
    ctx.lineTo(startX, camY + H + 220);
    ctx.closePath();

    const tg = ctx.createLinearGradient(0, camY, 0, camY + H * 0.85);
    tg.addColorStop(0, '#2B1458');
    tg.addColorStop(0.35, '#190A3A');
    tg.addColorStop(1, '#0A0418');
    ctx.fillStyle = tg;
    ctx.fill();

    // Holographic vertical grid lines clipped inside terrain
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.14)';
    ctx.lineWidth = 2;
    const gStep = 64;
    const gStart = Math.floor(startX / gStep) * gStep;
    for (let gx = gStart; gx <= endX; gx += gStep) {
      ctx.beginPath();
      ctx.moveTo(gx, terrainY(gx));
      ctx.lineTo(gx, camY + H + 200);
      ctx.stroke();
    }
    for (let gy = Math.floor((camY - H) / 48) * 48; gy < camY + H + 200; gy += 48) {
      ctx.beginPath();
      ctx.moveTo(startX, gy);
      ctx.lineTo(endX, gy);
      ctx.stroke();
    }
    ctx.restore();

    // Glowing neon top road strip
    ctx.beginPath();
    ctx.moveTo(startX, terrainY(startX));
    for (let x = startX; x <= endX; x += 14) ctx.lineTo(x, terrainY(x));
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255, 79, 216, 0.35)';
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = '#00F5FF';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#00F5FF';
    ctx.stroke();
    ctx.restore();

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  }

  // Collectibles: Energy Chips & Battery Cells
  function drawItems() {
    for (const it of items) {
      if (it.collected) continue;
      const bob = Math.sin(worldTime * 4.5 + it.phase) * 5;
      ctx.save();
      ctx.translate(it.x, it.y + bob);
      if (it.type === 'chip') {
        const spin = 0.7 + 0.3 * Math.sin(worldTime * 5 + it.phase);
        ctx.scale(spin, 1);
        ctx.shadowColor = '#FFE66D';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#FFE66D';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(13, 0);
        ctx.lineTo(0, 16);
        ctx.lineTo(-13, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else {
        // Glowing Battery Cell
        ctx.shadowColor = '#00F5FF';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#140B2D';
        ctx.strokeStyle = '#00F5FF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-14, -18, 28, 36, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#00F5FF';
        ctx.fillRect(-6, -24, 12, 6);
        ctx.fillStyle = '#FF4FD8';
        ctx.fillRect(-8, -8, 16, 18);
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    }
  }

  // Cute Chibi Cyber-Buggy & Expressive Glowing Visor Driver
  function drawCar() {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);

    // Underglow
    ctx.save();
    ctx.fillStyle = 'rgba(0, 245, 255, 0.25)';
    ctx.shadowColor = '#00F5FF';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.ellipse(0, 22, 46, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Driver with cute cat-ear cyber helmet & glowing visor eyes
    ctx.save();
    ctx.translate(-5, -29);
    // Cat ears
    ctx.fillStyle = '#2B1654';
    ctx.strokeStyle = '#FF4FD8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -12); ctx.lineTo(-17, -28); ctx.lineTo(-4, -17); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -17); ctx.lineTo(15, -28); ctx.lineTo(13, -12); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Helmet
    ctx.beginPath();
    ctx.arc(0, -3, 18, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // Glowing visor
    ctx.fillStyle = '#0F0724';
    ctx.strokeStyle = '#00F5FF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12, -10, 26, 14, 7);
    ctx.fill(); ctx.stroke();
    // Expressive visor eyes
    ctx.strokeStyle = '#00F5FF';
    ctx.fillStyle = '#00F5FF';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    if (car.crashed) {
      // X X eyes
      ctx.beginPath();
      ctx.moveTo(-7, -6); ctx.lineTo(-2, -1); ctx.moveTo(-2, -6); ctx.lineTo(-7, -1);
      ctx.moveTo(4, -6); ctx.lineTo(9, -1); ctx.moveTo(9, -6); ctx.lineTo(4, -1);
      ctx.stroke();
    } else if (car.eyesClosed) {
      ctx.beginPath();
      ctx.moveTo(-8, -3); ctx.lineTo(-2, -3);
      ctx.moveTo(4, -3); ctx.lineTo(10, -3);
      ctx.stroke();
    } else {
      // Happy glowing ^ ^ eyes
      ctx.beginPath();
      ctx.arc(-5, -2, 3.2, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(7, -2, 3.2, Math.PI, 0);
      ctx.stroke();
    }
    ctx.restore();

    // Rear neon thruster nozzle
    ctx.fillStyle = '#3B1E6E';
    ctx.strokeStyle = '#FF4FD8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-54, -4, 14, 14, 5);
    ctx.fill(); ctx.stroke();

    // Rounded Cyber-Buggy Chassis
    ctx.fillStyle = '#24114A';
    ctx.strokeStyle = '#00F5FF';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#00F5FF';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.roundRect(-47, -14, 94, 32, 16);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Magenta accent stripe
    ctx.fillStyle = '#FF4FD8';
    ctx.beginPath();
    ctx.roundRect(-40, 2, 80, 6, 3);
    ctx.fill();

    // Windshield
    ctx.fillStyle = 'rgba(0, 245, 255, 0.35)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(15, -14);
    ctx.lineTo(29, -31);
    ctx.lineTo(35, -14);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Glowing headlight
    ctx.fillStyle = '#FFE66D';
    ctx.shadowColor = '#FFE66D';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(46, -2, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Wheels
    drawWheel(-33, 24 - car.rearComp);
    drawWheel(33, 24 - car.frontComp);

    ctx.restore();
  }

  function drawWheel(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(car.wheelRot);
    ctx.fillStyle = '#120826';
    ctx.strokeStyle = '#FF4FD8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#00F5FF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(5, 0, 2.6, 0, Math.PI * 2);
    ctx.arc(-5, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawParticlesAndPopups() {
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'trail' || p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * a, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }

    for (const pop of popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life);
      ctx.font = `700 ${pop.size}px Orbitron, Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0D051F';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function render() {
    drawBackground();
    let sx = 0, sy = 0;
    if (shakeTime > 0) {
      sx = (Math.random() - 0.5) * shakeMag * 2;
      sy = (Math.random() - 0.5) * shakeMag * 2;
    }
    ctx.save();
    ctx.translate(W * 0.36 - camX + sx, H * 0.58 - camY + sy);
    drawTerrain();
    drawItems();
    drawCar();
    drawParticlesAndPopups();
    ctx.restore();
  }

  // Physics always runs in equal small steps, so the car drives the same on every screen
  const STEP = 1 / 120;
  let stepTime = 0;

  function loop(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    if (state !== 'paused') {
      worldTime += dt;
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeMag = 0;
      updateParticles(dt);
      if (state === 'playing') {
        stepTime += dt;
        while (stepTime >= STEP && state === 'playing') {
          if (autopilot) driveItself();
          stepPhysics(STEP);
          stepTime -= STEP;
        }
        updateHUD();
      } else if (state === 'menu') {
        car.y = terrainY(car.x) - 52 + Math.sin(worldTime * 4) * 1.8;
        camX = car.x + lookLimit(140);
        camY = car.y - 55;
      }
    }
    updateEngineSound();
    render();
    requestAnimationFrame(loop);
  }

  // UI Transitions
  function hideAllOverlays() {
    startOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    garageOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
  }

  function startRun() {
    unlockAudio();
    sfxClick();
    hideAllOverlays();
    clearInput();
    document.activeElement?.blur(); // so Space cannot press PLAY again mid-run
    resetCar();
    stepTime = 0;
    state = 'playing';
    hud.style.display = 'flex';
    pedals.style.display = 'flex';
    updateHUD();
  }

  function endRun() {
    clearInput();
    if (autopilot) {
      startRun();
      return;
    }
    state = 'gameover';
    pedals.style.display = 'none';
    const distM = Math.floor(maxDistPx / 18);
    if (distM > save.bestDist) {
      save.bestDist = distM;
      persistSave();
    }
    goTitle.textContent = car.crashed ? '💫 SIGNAL LOST' : '🔋 LOW POWER';
    goReason.textContent = gameOverReason || 'Neon run complete!';
    goDist.textContent = distM + 'm';
    goBest.textContent = save.bestDist + 'm';
    goFlips.textContent = runFlips;
    goCoins.textContent = '+' + runCoins;
    gameOverOverlay.classList.remove('hidden');
  }

  function togglePause() {
    clearInput();
    if (state === 'playing') {
      state = 'paused';
      pauseOverlay.classList.remove('hidden');
    } else if (state === 'paused') {
      state = 'playing';
      pauseOverlay.classList.add('hidden');
    }
  }

  function renderGarage() {
    garageCoins.textContent = save.coins;
    upgradeList.innerHTML = '';
    for (const meta of UPGRADE_META) {
      const lvl = save.upgrades[meta.key];
      const cost = upgradeCost(meta);
      const maxed = lvl >= 5;
      const row = document.createElement('div');
      row.className = 'upgrade-item';
      let pips = '';
      for (let i = 0; i < 5; i++) pips += `<div class="pip ${i < lvl ? 'filled' : ''}"></div>`;
      row.innerHTML = `
        <div>
          <div class="up-name"><span>${meta.icon}</span> ${meta.label} <small style="color:#C6B6E6">Lv.${lvl}</small></div>
          <div class="up-pips">${pips}</div>
        </div>
        <button class="up-btn" ${maxed || save.coins < cost ? 'disabled' : ''}>
          ${maxed ? 'MAX' : `💎 ${cost}`}
        </button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        unlockAudio();
        if (!maxed && save.coins >= cost) {
          save.coins -= cost;
          save.upgrades[meta.key]++;
          persistSave();
          sfxChip();
          renderGarage();
          updateHUD();
        }
      });
      upgradeList.appendChild(row);
    }
  }

  let returnToMenu = true;
  function openGarage(fromMenu) {
    unlockAudio();
    sfxClick();
    returnToMenu = fromMenu;
    hideAllOverlays();
    renderGarage();
    garageOverlay.classList.remove('hidden');
  }

  // Events
  document.getElementById('startPlayBtn').addEventListener('click', startRun);
  document.getElementById('retryBtn').addEventListener('click', startRun);
  document.getElementById('garagePlayBtn').addEventListener('click', startRun);
  document.getElementById('startGarageBtn').addEventListener('click', () => openGarage(true));
  document.getElementById('goGarageBtn').addEventListener('click', () => openGarage(false));
  document.getElementById('garageCloseBtn').addEventListener('click', () => {
    sfxClick();
    garageOverlay.classList.add('hidden');
    if (returnToMenu) startOverlay.classList.remove('hidden');
    else gameOverOverlay.classList.remove('hidden');
  });

  muteBtn.addEventListener('click', () => {
    unlockAudio();
    save.muted = !save.muted;
    persistSave();
    updateMuteUI();
    muteBtn.blur();
  });
  pauseBtn.addEventListener('click', () => {
    if (state === 'playing') togglePause();
  });
  document.getElementById('resumeBtn').addEventListener('click', togglePause);
  document.getElementById('pauseHomeBtn').addEventListener('click', () => {
    state = 'menu';
    hideAllOverlays();
    hud.style.display = 'none';
    pedals.style.display = 'none';
    startOverlay.classList.remove('hidden');
    resetCar();
  });

  // Pause when the player switches away, so pedals cannot stick and the run is safe
  function pauseIfPlaying() {
    clearInput();
    if (state === 'playing') togglePause();
  }
  window.addEventListener('blur', pauseIfPlaying);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseIfPlaying();
  });

  // --- Portfolio preview ---
  // Cruises at a steady speed and levels out in the air
  function driveItself() {
    const inAir = !car.frontGrounded && !car.rearGrounded;
    const lean = leanFromRoad(inAir ? car.x + car.vx * 0.3 : car.x) + car.av * 0.2;
    const uphill = terrainSlope(car.x + 60) < -0.15;
    keys.gas = inAir ? lean < -0.5 : car.vx < (uphill ? 460 : 300);
    keys.brake = inAir ? lean > 0.5 : car.vx > 480;
    syncPedalUI();
  }

  if (window.parent !== window) {
    const root = document.documentElement;
    root.classList.add('previewing');

    window.addEventListener('message', (e) => {
      if (e.source !== window.parent) return;
      if (e.data === 'preview') {
        if (state === 'menu' && !startOverlay.classList.contains('hidden')) {
          autopilot = true;
          startRun();
        } else if (autopilot && state === 'paused') {
          togglePause();
        }
      } else if (e.data === 'rest') {
        pauseIfPlaying();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && autopilot && state === 'paused') togglePause();
    });

    // A click, tap or key press starts a real run with the player's own save
    const takeOver = () => {
      root.classList.remove('previewing');
      if (!autopilot) return;
      autopilot = false;
      loadSave();
      startRun();
    };
    // A touch may be the start of a page swipe, so it only counts once it becomes a tap
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') takeOver(); }, true);
    window.addEventListener('click', takeOver, true);
    window.addEventListener('keydown', (e) => {
      if (!['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'Escape'].includes(e.key)) takeOver();
    }, true);
    window.addEventListener('blur', () => root.classList.add('previewing'));
  }

  resetCar();
  requestAnimationFrame(loop);
})();
