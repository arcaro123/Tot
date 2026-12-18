(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const A = window.NovaAudio;

  // --- ELEMENTS DEL DOM ---
  const $ = id => document.getElementById(id);
  const hud = $("hud");
  const startScreen = $("start-screen");
  const levelupScreen = $("levelup-screen");
  const pauseScreen = $("pause-screen");
  const endScreen = $("end-screen");
  const hpFill = $("hp-fill");
  const hpText = $("hp-text");
  const shieldGroup = $("shield-group");
  const shieldFill = $("shield-fill");
  const xpFill = $("xp-fill");
  const lvlLabel = $("lvl-label");
  const waveText = $("wave-text");
  const waveTimerEl = $("wave-timer");
  const overchargePill = $("overcharge-pill");
  const scoreText = $("score-text");
  const killsText = $("kills-text");
  const bossHud = $("boss-hud");
  const bossFill = $("boss-fill");
  const bannerEl = $("banner");
  const touchActions = $("touch-actions");
  const btnDash = $("btn-dash");
  const btnEmp = $("btn-emp");
  const dashCdText = $("dash-cd-text");
  const empCdText = $("emp-cd-text");
  const dashHint = $("dash-hint");
  const empHint = $("emp-hint");
  const btnAim = $("btn-aim");
  const btnMute = $("btn-mute");
  const btnMenuMute = $("btn-menu-mute");
  const upgradeGrid = $("upgrade-grid");

  // --- ESTADÍSTIQUES PERSISTENTS ---
  const STATS_KEY = "nova_machacadron_stats_v1";
  const DEFAULT_STATS = { bestScore: 0, bestWave: 0, totalKills: 0, totalRuns: 0, bossWins: 0 };

  function loadStats() {
    try {
      return { ...DEFAULT_STATS, ...JSON.parse(localStorage.getItem(STATS_KEY) || "{}") };
    } catch {
      return { ...DEFAULT_STATS };
    }
  }

  function saveStats(s) {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch {}
  }

  let stats = loadStats();

  function refreshMenuStats() {
    $("stat-best").textContent = stats.bestScore.toLocaleString("ca-ES");
    $("stat-wave").textContent = String(stats.bestWave);
    $("stat-kills").textContent = stats.totalKills.toLocaleString("ca-ES");
    $("stat-wins").textContent = String(stats.bossWins);
  }

  function refreshMuteButtons() {
    const m = A.isMuted();
    btnMute.textContent = m ? "🔇" : "🔊";
    btnMenuMute.textContent = m ? "So: Silenciat" : "So: Activat";
  }

  // --- DEFINICIÓ DE NAUS ---
  const SHIPS = {
    falco: {
      name: "Falcó",
      color: "#e2e8f0",
      stroke: "#38bdf8",
      core: "#ffc83a",
      maxHp: 110,
      speed: 295,
      fireRate: 3.8,
      damage: 18,
      multiShot: 2,
      drones: 0,
      shieldMax: 0,
      empUnlocked: false,
      magnet: 115
    },
    vespera: {
      name: "Vespera",
      color: "#bae6fd",
      stroke: "#ffc83a",
      core: "#38bdf8",
      maxHp: 90,
      speed: 345,
      fireRate: 4.5,
      damage: 15,
      multiShot: 1,
      drones: 1,
      shieldMax: 0,
      empUnlocked: false,
      magnet: 145
    },
    bastio: {
      name: "Bastió",
      color: "#cbd5e1",
      stroke: "#f59e0b",
      core: "#38bdf8",
      maxHp: 155,
      speed: 255,
      fireRate: 3.1,
      damage: 23,
      multiShot: 1,
      drones: 0,
      shieldMax: 45,
      empUnlocked: true,
      magnet: 110
    }
  };

  let selectedShipId = "falco";

  // --- CATÀLEG DE MILLORES ROGUELITE ---
  const ICON_SVG = {
    multi: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#ffc83a" stroke-width="2.2" stroke-linecap="round"><path d="M12 20V5M6 19l-2-9M18 19l2-9"/></svg>',
    pierce: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"><path d="M3 12h18M15 6l6 6-6 6"/></svg>',
    drone: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#67e8f9" stroke-width="2.2"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="9" stroke-dasharray="4 3"/></svg>',
    missile: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fb923c" stroke-width="2.2" stroke-linecap="round"><path d="M12 3l4 8-4 10-4-10z"/></svg>',
    arc: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#c084fc" stroke-width="2.2" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 10-12h-7z"/></svg>',
    firerate: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></svg>',
    damage: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#ff5c5c" stroke-width="2.2" stroke-linejoin="round"><path d="M12 2l2.6 6.2L21 9l-5 4.3L17.5 20 12 16.5 6.5 20 8 13.3 3 9l6.4-.8z"/></svg>',
    hull: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#34d399" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
    engine: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#60a5fa" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>',
    magnet: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"><path d="M6 4v7a6 6 0 0 0 12 0V4M6 8h3M15 8h3"/></svg>',
    emp: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#ffc83a" stroke-width="2.2"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7" opacity=".75"/><circle cx="12" cy="12" r="10" opacity=".4"/></svg>',
    speedShot: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#93c5fd" stroke-width="2.2" stroke-linecap="round"><path d="M4 16l8-8M10 18l8-8M14 6h4v4"/></svg>'
  };

  const UPGRADES = [
    { id: "multi", name: "Canó múltiple", desc: "+1 projectil per ràfega en ventall.", rarity: "epica", max: 4, icon: "multi",
      apply: p => { p.multiShot += 1; } },
    { id: "pierce", name: "Plasma perforant", desc: "Els trets travessen +1 enemic.", rarity: "rara", max: 3, icon: "pierce",
      apply: p => { p.pierce += 1; } },
    { id: "drone", name: "Drone orbital", desc: "Afegeix 1 drone que orbita i dispara.", rarity: "epica", max: 4, icon: "drone",
      apply: p => { p.drones += 1; } },
    { id: "missile", name: "Míssils guiats", desc: "Dispara míssils que busquen enemics.", rarity: "epica", max: 4, icon: "missile",
      apply: p => { p.missileLvl += 1; } },
    { id: "arc", name: "Descàrrega d'arc", desc: "Un llamp salta entre enemics propers.", rarity: "rara", max: 4, icon: "arc",
      apply: p => { p.arcLvl += 1; } },
    { id: "firerate", name: "Cadència de foc", desc: "+22% velocitat de tret.", rarity: "comu", max: 6, icon: "firerate",
      apply: p => { p.fireRate *= 1.22; } },
    { id: "damage", name: "Nucli sobrecàrrega", desc: "+26% dany de tots els trets.", rarity: "comu", max: 6, icon: "damage",
      apply: p => { p.damage = Math.round(p.damage * 1.26); } },
    { id: "speedShot", name: "Accelerador lineal", desc: "+25% velocitat i mida del projectil.", rarity: "comu", max: 4, icon: "speedShot",
      apply: p => { p.projSpeed *= 1.25; p.projRadius += 0.9; } },
    { id: "hull", name: "Casc reforçat", desc: "+30 HP màxims i cura 40 HP.", rarity: "comu", max: 6, icon: "hull",
      apply: p => { p.maxHp += 30; p.hp = Math.min(p.maxHp, p.hp + 40); } },
    { id: "shield", name: "Escut regeneratiu", desc: "+35 d'escut que es regenera sol.", rarity: "rara", max: 4, icon: "shield",
      apply: p => { p.shieldMax += 35; p.shield = p.shieldMax; } },
    { id: "engine", name: "Propulsor iònic", desc: "+15% velocitat i dash més ràpid.", rarity: "comu", max: 4, icon: "engine",
      apply: p => { p.speed *= 1.15; p.dashMaxCd = Math.max(0.85, p.dashMaxCd * 0.86); } },
    { id: "magnet", name: "Imant estel·lar", desc: "+45% radi de recollida de cristalls.", rarity: "comu", max: 4, icon: "magnet",
      apply: p => { p.magnet *= 1.45; } },
    { id: "emp", name: "Ona EMP", desc: "Desbloqueja o potencia l'explosió EMP (tecla E).", rarity: "rara", max: 4, icon: "emp",
      apply: p => { p.empLvl += 1; p.empMaxCd = Math.max(5.5, 11 - (p.empLvl - 1) * 1.4); p.empCd = Math.min(p.empCd, 1); } }
  ];

  // --- ESTAT DEL CANVAS I ESCALA ---
  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  const isTouchDevice = () =>
    window.matchMedia("(pointer: coarse)").matches ||
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0;

  // --- ESTRELLES I NEBULOSES DE FONS ---
  const stars = [];
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.7,
      s: 8 + Math.random() * 34,
      a: 0.25 + Math.random() * 0.65,
      tint: i % 9 === 0 ? "#bae6fd" : i % 11 === 0 ? "#fde68a" : "#ffffff"
    });
  }

  // --- ESTAT DE LA PARTIDA ---
  let mode = "menu"; // menu | playing | levelup | paused | ended
  let autoAim = true;
  let endless = false;
  let runTime = 0;
  let wave = 1;
  let waveTimer = 32;
  const WAVE_DUR = 32;
  const FINAL_WAVE = 6;
  let score = 0;
  let kills = 0;
  let spawnTimer = 0;
  let hitStop = 0;
  let shake = 0;
  let bannerTimer = 0;
  let bossDefeatedOnce = false;

  let player = null;
  let bullets = [];
  let enemyBullets = [];
  let enemies = [];
  let gems = [];
  let pickups = [];
  let particles = [];
  let floats = [];
  let empRings = [];
  let lightningArcs = [];
  let afterimages = [];
  let upgradeCounts = {};
  let boss = null;
  let pendingLevelUps = 0;

  // --- INPUT TECLAT / RATOLÍ / TÀCTIL ---
  const keys = new Set();
  let mouseX = W / 2;
  let mouseY = H / 2;
  let touchMoveId = null;
  let joyOrigin = { x: 0, y: 0 };
  let joyCurr = { x: 0, y: 0 };
  let joyVec = { x: 0, y: 0 };

  window.addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
      if (mode === "playing") e.preventDefault();
    }
    keys.add(k);

    if (k === "m") {
      A.toggleMute();
      refreshMuteButtons();
    } else if (k === "p" || k === "escape") {
      if (mode === "playing") togglePause();
      else if (mode === "paused") togglePause();
    } else if ((k === " " || k === "shift") && mode === "playing") {
      triggerDash();
    } else if ((k === "e" || k === "q") && mode === "playing") {
      triggerEmp();
    } else if (mode === "levelup" && ["1", "2", "3"].includes(k)) {
      const idx = Number(k) - 1;
      const card = upgradeGrid.children[idx];
      if (card) card.click();
    }
  });

  window.addEventListener("keyup", e => {
    keys.delete(e.key.toLowerCase());
  });

  window.addEventListener("mousemove", e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  canvas.addEventListener("pointerdown", e => {
    A.unlock();
    if (mode !== "playing") return;
    if (e.pointerType === "touch" || e.pointerType === "pen") {
      if (touchMoveId === null) {
        touchMoveId = e.pointerId;
        joyOrigin = { x: e.clientX, y: e.clientY };
        joyCurr = { x: e.clientX, y: e.clientY };
        joyVec = { x: 0, y: 0 };
        canvas.setPointerCapture(e.pointerId);
      }
    }
  });

  canvas.addEventListener("pointermove", e => {
    if (e.pointerId !== touchMoveId) return;
    joyCurr = { x: e.clientX, y: e.clientY };
    const dx = joyCurr.x - joyOrigin.x;
    const dy = joyCurr.y - joyOrigin.y;
    const maxR = 54;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const mag = Math.min(1, dist / maxR);
      joyVec = { x: (dx / dist) * mag, y: (dy / dist) * mag };
    } else {
      joyVec = { x: 0, y: 0 };
    }
  });

  function releaseTouch(e) {
    if (e.pointerId !== touchMoveId) return;
    touchMoveId = null;
    joyVec = { x: 0, y: 0 };
  }
  canvas.addEventListener("pointerup", releaseTouch);
  canvas.addEventListener("pointercancel", releaseTouch);

  // --- CREACIÓ DE LA PARTIDA ---
  function createPlayer(shipId) {
    const s = SHIPS[shipId] || SHIPS.falco;
    return {
      shipId,
      color: s.color,
      stroke: s.stroke,
      core: s.core,
      x: W / 2,
      y: H * 0.62,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: 15,
      hp: s.maxHp,
      maxHp: s.maxHp,
      shield: s.shieldMax,
      shieldMax: s.shieldMax,
      shieldDelay: 0,
      speed: s.speed,
      fireRate: s.fireRate,
      fireTimer: 0,
      damage: s.damage,
      multiShot: s.multiShot,
      pierce: 0,
      projSpeed: 640,
      projRadius: 4.5,
      drones: s.drones,
      droneAngle: 0,
      droneFireTimer: 0,
      missileLvl: 0,
      missileTimer: 1.5,
      arcLvl: 0,
      arcTimer: 1.8,
      magnet: s.magnet,
      lvl: 1,
      xp: 0,
      xpNext: 45,
      invuln: 0,
      dashCd: 0,
      dashMaxCd: 2.0,
      dashTime: 0,
      dashDir: { x: 0, y: -1 },
      empLvl: s.empUnlocked ? 1 : 0,
      empCd: 0,
      empMaxCd: 11,
      overcharge: 0,
      hitFlash: 0
    };
  }

  function startGame(shipId = selectedShipId) {
    A.unlock();
    A.click();
    selectedShipId = shipId;
    player = createPlayer(shipId);
    bullets = [];
    enemyBullets = [];
    enemies = [];
    gems = [];
    pickups = [];
    particles = [];
    floats = [];
    empRings = [];
    lightningArcs = [];
    afterimages = [];
    upgradeCounts = {};
    boss = null;
    pendingLevelUps = 0;

    wave = 1;
    waveTimer = WAVE_DUR;
    endless = false;
    bossDefeatedOnce = false;
    runTime = 0;
    score = 0;
    kills = 0;
    spawnTimer = 0.5;
    shake = 0;
    hitStop = 0;
    touchMoveId = null;
    joyVec = { x: 0, y: 0 };

    mode = "playing";
    startScreen.classList.add("hidden");
    levelupScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    endScreen.classList.add("hidden");
    bossHud.classList.add("hidden");
    hud.classList.remove("hidden");
    hud.setAttribute("aria-hidden", "false");
    touchActions.classList.toggle("hidden", !isTouchDevice());

    showBanner("ONADA 1 · INICI", 1.8);
    updateHud();
  }

  function showBanner(text, dur = 1.9) {
    bannerEl.textContent = text;
    bannerEl.classList.remove("hidden");
    bannerTimer = dur;
  }

  function togglePause() {
    if (mode === "playing") {
      mode = "paused";
      $("pause-summary").textContent = `Onada ${wave} · ${score.toLocaleString("ca-ES")} punts · ${kills} baixes`;
      pauseScreen.classList.remove("hidden");
      A.click();
    } else if (mode === "paused") {
      mode = "playing";
      pauseScreen.classList.add("hidden");
      A.click();
    }
  }

  function goHome() {
    mode = "menu";
    hud.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    endScreen.classList.add("hidden");
    levelupScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
    refreshMenuStats();
  }

  // --- HABILITATS ACTIVES ---
  function triggerDash() {
    if (!player || player.dashCd > 0 || mode !== "playing") return;
    let dx = 0, dy = 0;
    if (joyVec.x || joyVec.y) { dx = joyVec.x; dy = joyVec.y; }
    else {
      if (keys.has("w") || keys.has("arrowup")) dy -= 1;
      if (keys.has("s") || keys.has("arrowdown")) dy += 1;
      if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
      if (keys.has("d") || keys.has("arrowright")) dx += 1;
    }
    const len = Math.hypot(dx, dy);
    if (len > 0.01) player.dashDir = { x: dx / len, y: dy / len };
    else player.dashDir = { x: Math.cos(player.angle), y: Math.sin(player.angle) };

    player.dashTime = 0.17;
    player.invuln = Math.max(player.invuln, 0.28);
    player.dashCd = player.dashMaxCd;
    shake = Math.max(shake, 4);
    A.dash();
    burst(player.x, player.y, "#38bdf8", 12, 160);
  }

  function triggerEmp() {
    if (!player || player.empLvl <= 0 || player.empCd > 0 || mode !== "playing") return;
    const rad = 210 + player.empLvl * 55;
    const dmg = 55 + player.empLvl * 40 + player.damage * 0.8;
    player.empCd = player.empMaxCd;
    empRings.push({ x: player.x, y: player.y, r: 16, maxR: rad, alpha: 1 });
    shake = Math.max(shake, 11);
    A.emp();

    // Esborra projectils enemics propers
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      if (Math.hypot(enemyBullets[i].x - player.x, enemyBullets[i].y - player.y) < rad) {
        burst(enemyBullets[i].x, enemyBullets[i].y, "#ffc83a", 3, 70);
        enemyBullets.splice(i, 1);
      }
    }
    // Dany i repulsió a enemics
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      if (d < rad) {
        damageEnemy(e, dmg, "#ffc83a");
        if (!e.isBoss && d > 1) {
          e.x += ((e.x - player.x) / d) * 48;
          e.y += ((e.y - player.y) / d) * 48;
        }
      }
    }
  }

  // --- GENERACIÓ D'ENEMICS ---
  function randomEdgePos(pad = 44) {
    const side = Math.floor(Math.random() * 4);
    if (side === 0) return { x: Math.random() * W, y: -pad };
    if (side === 1) return { x: W + pad, y: Math.random() * H };
    if (side === 2) return { x: Math.random() * W, y: H + pad };
    return { x: -pad, y: Math.random() * H };
  }

  function scaleHp(base) {
    const w = endless ? wave + 2 : wave;
    return Math.round(base * (1 + (w - 1) * 0.28));
  }

  function spawnEnemy(type) {
    const pos = randomEdgePos();
    if (type === "scout") {
      enemies.push({
        type, x: pos.x, y: pos.y, vx: 0, vy: 0, r: 14,
        hp: scaleHp(28), maxHp: scaleHp(28), speed: 120 + wave * 8,
        score: 25, xp: 10, dmg: 14, color: "#ff5c5c", flash: 0
      });
    } else if (type === "rock") {
      enemies.push({
        type, x: pos.x, y: pos.y, vx: 0, vy: 0, r: 24,
        hp: scaleHp(75), maxHp: scaleHp(75), speed: 62 + wave * 3,
        rot: Math.random() * Math.PI * 2, rotSpeed: (Math.random() - 0.5) * 2.2,
        score: 45, xp: 22, dmg: 20, color: "#94a3b8", flash: 0
      });
    } else if (type === "shooter") {
      enemies.push({
        type, x: pos.x, y: pos.y, vx: 0, vy: 0, r: 17,
        hp: scaleHp(48), maxHp: scaleHp(48), speed: 86 + wave * 4,
        fireCd: 1.6 + Math.random(), score: 50, xp: 18, dmg: 14, color: "#c084fc", flash: 0
      });
    } else if (type === "cruiser") {
      enemies.push({
        type, x: pos.x, y: pos.y, vx: 0, vy: 0, r: 28,
        hp: scaleHp(170), maxHp: scaleHp(170), speed: 54 + wave * 3,
        fireCd: 2.2, score: 120, xp: 45, dmg: 28, color: "#f59e0b", flash: 0
      });
    } else if (type === "swarm") {
      for (let i = 0; i < 4; i++) {
        enemies.push({
          type: "swarm",
          x: pos.x + (Math.random() - 0.5) * 56,
          y: pos.y + (Math.random() - 0.5) * 56,
          vx: 0, vy: 0, r: 10,
          hp: scaleHp(15), maxHp: scaleHp(15), speed: 155 + wave * 8,
          score: 15, xp: 7, dmg: 10, color: "#fb7185", flash: 0
        });
      }
    }
  }

  function spawnBoss() {
    const mult = endless ? 1 + (wave - FINAL_WAVE) * 0.45 : 1;
    const hp = Math.round(1650 * mult);
    boss = {
      type: "boss", isBoss: true,
      x: W / 2, y: -90, vx: 0, vy: 0, r: 48,
      hp, maxHp: hp, speed: 78,
      phase: 0, timer: 1.6, spiralAngle: 0,
      chargeState: "idle", chargeTarget: { x: W / 2, y: H / 2 }, chargeTimer: 0,
      score: 1500, xp: 180, dmg: 32, color: "#ef4444", flash: 0
    };
    enemies.push(boss);
    bossHud.classList.remove("hidden");
    showBanner("⚠ EL DEVORADOR D'ESTRELLES", 2.8);
    A.bossWarn();
  }

  // --- PARTÍCULES I NOMBRES FLOTANTS ---
  function burst(x, y, color, count = 10, speed = 130) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 1.6 + Math.random() * 2.8,
        life: 0.28 + Math.random() * 0.34,
        maxLife: 0.62,
        color
      });
    }
  }

  function floatText(x, y, txt, color = "#fff") {
    if (floats.length > 50) floats.shift();
    floats.push({ x, y, txt, color, life: 0.65, vy: -42 });
  }

  // --- DANY I MORTS ---
  function damageEnemy(e, dmg, color = "#fff") {
    if (!e || e.dead) return;
    e.hp -= dmg;
    e.flash = 0.08;
    floatText(e.x + (Math.random() - 0.5) * 14, e.y - e.r * 0.6, String(Math.round(dmg)), color);
    if (e.hp <= 0) {
      e.dead = true;
      kills += 1;
      score += e.score;
      burst(e.x, e.y, e.color, e.isBoss ? 48 : e.type === "cruiser" ? 22 : 11, e.isBoss ? 290 : 165);
      shake = Math.max(shake, e.isBoss ? 18 : e.type === "cruiser" ? 7 : 3);
      if (e.isBoss) {
        A.bigExplode();
        hitStop = 0.14;
        for (let i = 0; i < 8; i++) {
          gems.push({
            x: e.x + (Math.random() - 0.5) * 70,
            y: e.y + (Math.random() - 0.5) * 70,
            vx: 0, vy: 0, val: 26, color: "#a78bfa", r: 7
          });
        }
        boss = null;
        bossHud.classList.add("hidden");
        if (!endless && !bossDefeatedOnce) {
          bossDefeatedOnce = true;
          setTimeout(() => { if (mode === "playing") endRun(true); }, 650);
        } else {
          showBanner("CAP DERROTAT! +1500", 2.2);
          advanceWave();
        }
      } else {
        A.explode();
        // Cristall XP
        const xpColor = e.xp >= 35 ? "#a78bfa" : e.xp >= 18 ? "#38bdf8" : "#ffc83a";
        gems.push({ x: e.x, y: e.y, vx: 0, vy: 0, val: e.xp, color: xpColor, r: e.xp >= 35 ? 6.5 : 5 });
        // Drop especial
        const roll = Math.random();
        if (e.type === "cruiser" || roll < 0.055) {
          const kind = roll < 0.025 ? "heal" : roll < 0.04 ? "magnet" : "overcharge";
          pickups.push({ x: e.x, y: e.y, kind, life: 14, bob: Math.random() * 6 });
        }
      }
    } else {
      A.hit();
    }
  }

  function damagePlayer(amount) {
    if (!player || player.invuln > 0 || mode !== "playing") return;
    player.invuln = 0.62;
    player.hitFlash = 0.2;
    player.shieldDelay = 4.2;
    shake = Math.max(shake, 10);
    A.playerHit();

    let rem = amount;
    if (player.shield > 0) {
      const absorbed = Math.min(player.shield, rem);
      player.shield -= absorbed;
      rem -= absorbed;
      burst(player.x, player.y, "#38bdf8", 10, 140);
    }
    if (rem > 0) {
      player.hp -= rem;
      floatText(player.x, player.y - 22, `-${Math.round(rem)}`, "#ff5c5c");
      burst(player.x, player.y, "#ff5c5c", 14, 150);
    }
    if (player.hp <= 0) {
      player.hp = 0;
      A.bigExplode();
      burst(player.x, player.y, "#ffc83a", 34, 240);
      endRun(false);
    }
  }

  function gainXp(amount) {
    player.xp += amount;
    score += Math.round(amount * 0.5);
    while (player.xp >= player.xpNext) {
      player.xp -= player.xpNext;
      player.lvl += 1;
      player.xpNext = Math.round(45 + player.lvl * 22 + Math.pow(player.lvl, 1.45) * 4);
      pendingLevelUps += 1;
    }
    if (pendingLevelUps > 0 && mode === "playing") openLevelUp();
  }

  // --- SELECCIÓ DE MILLORES ---
  function openLevelUp() {
    mode = "levelup";
    pendingLevelUps -= 1;
    A.levelUp();
    $("levelup-lvl").textContent = String(player.lvl);

    const pool = UPGRADES.filter(u => (upgradeCounts[u.id] || 0) < u.max);
    const chosen = [];
    while (chosen.length < 3 && pool.length > 0) {
      // Pes lleuger per raresa
      const idx = Math.floor(Math.random() * pool.length);
      chosen.push(pool.splice(idx, 1)[0]);
    }
    if (chosen.length === 0) {
      // Fallback: cura + dany
      player.hp = Math.min(player.maxHp, player.hp + 35);
      player.damage += 6;
      mode = "playing";
      return;
    }

    upgradeGrid.innerHTML = "";
    chosen.forEach((u, i) => {
      const curr = upgradeCounts[u.id] || 0;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `upgrade-card rarity-${u.rarity}`;
      const rarityName = u.rarity === "epica" ? "Èpica" : u.rarity === "rara" ? "Rara" : "Comú";
      btn.innerHTML = `
        <div class="upgrade-icon">${ICON_SVG[u.icon] || ""}</div>
        <div class="upgrade-meta">
          <span class="upgrade-rarity">${rarityName}</span>
          <strong>${i + 1}. ${u.name}</strong>
          <p>${u.desc}</p>
        </div>
        <span class="upgrade-lvl">NV ${curr} → ${curr + 1} / ${u.max}</span>
      `;
      btn.addEventListener("click", () => {
        u.apply(player);
        upgradeCounts[u.id] = curr + 1;
        A.click();
        burst(player.x, player.y, "#ffc83a", 16, 170);
        if (pendingLevelUps > 0) {
          openLevelUp();
        } else {
          levelupScreen.classList.add("hidden");
          mode = "playing";
          updateHud();
        }
      });
      upgradeGrid.appendChild(btn);
    });

    levelupScreen.classList.remove("hidden");
  }

  // --- ONADES ---
  function advanceWave() {
    wave += 1;
    waveTimer = WAVE_DUR;
    if (wave === FINAL_WAVE && !endless) {
      spawnBoss();
    } else if (endless && wave % 4 === 0) {
      spawnBoss();
    } else {
      showBanner(`ONADA ${wave}${endless ? " · INFINIT" : ` / ${FINAL_WAVE}`}`, 1.9);
      // Petita cura de respir en canviar d'onada
      player.hp = Math.min(player.maxHp, player.hp + 15);
    }
  }

  // --- FINAL DE PARTIDA ---
  function endRun(victory) {
    mode = "ended";
    const isNewRecord = score > stats.bestScore;
    stats.bestScore = Math.max(stats.bestScore, score);
    stats.bestWave = Math.max(stats.bestWave, wave);
    stats.totalKills += kills;
    stats.totalRuns += 1;
    if (victory) stats.bossWins += 1;
    saveStats(stats);

    $("end-eyebrow").textContent = victory ? "VICTÒRIA TOTAL" : "MISSIÓ ACABADA";
    $("end-title").textContent = victory ? "Devorador derrotat!" : "Nau destruïda";
    $("end-new-record").classList.toggle("hidden", !isNewRecord);
    $("end-score").textContent = score.toLocaleString("ca-ES");
    $("end-wave").textContent = String(wave);
    $("end-kills").textContent = String(kills);
    $("end-time").textContent = fmtTime(runTime);
    $("btn-endless").classList.toggle("hidden", !victory);

    if (victory) A.victory();
    else A.gameOver();

    endScreen.classList.remove("hidden");
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  // --- APUNTAMENT ---
  function nearestEnemy(fromX, fromY, maxDist = 9999) {
    let best = null, bestD = maxDist;
    for (const e of enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - fromX, e.y - fromY);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  function firePlayerWeapons(dt) {
    const rateMult = player.overcharge > 0 ? 1.85 : 1;
    player.fireTimer -= dt * rateMult;
    if (player.fireTimer <= 0 && (enemies.length > 0 || !autoAim)) {
      player.fireTimer = 1 / player.fireRate;
      const count = player.multiShot;
      const spread = Math.min(0.16, 0.1 + count * 0.012);
      const baseAngle = player.angle;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spread;
        const a = baseAngle + offset;
        bullets.push({
          kind: "laser",
          x: player.x + Math.cos(a) * 18,
          y: player.y + Math.sin(a) * 18,
          vx: Math.cos(a) * player.projSpeed,
          vy: Math.sin(a) * player.projSpeed,
          r: player.projRadius,
          dmg: player.damage,
          pierce: player.pierce,
          hits: new Set(),
          life: 1.6,
          color: player.overcharge > 0 ? "#ff9f1c" : "#ffc83a"
        });
      }
      A.shoot();
    }

    // Drones orbitals
    if (player.drones > 0) {
      player.droneAngle += dt * 2.5;
      player.droneFireTimer -= dt * rateMult;
      if (player.droneFireTimer <= 0 && enemies.length > 0) {
        player.droneFireTimer = 0.62;
        for (let i = 0; i < player.drones; i++) {
          const da = player.droneAngle + (Math.PI * 2 * i) / player.drones;
          const dx = player.x + Math.cos(da) * 48;
          const dy = player.y + Math.sin(da) * 48;
          const t = nearestEnemy(dx, dy, 520);
          if (t) {
            const a = Math.atan2(t.y - dy, t.x - dx);
            bullets.push({
              kind: "drone", x: dx, y: dy,
              vx: Math.cos(a) * 580, vy: Math.sin(a) * 580,
              r: 3.6, dmg: player.damage * 0.65,
              pierce: 0, hits: new Set(), life: 1.2, color: "#38bdf8"
            });
          }
        }
      }
    }

    // Míssils guiats
    if (player.missileLvl > 0 && enemies.length > 0) {
      player.missileTimer -= dt * rateMult;
      if (player.missileTimer <= 0) {
        player.missileTimer = Math.max(1.1, 2.7 - player.missileLvl * 0.35);
        const n = Math.min(3, Math.ceil(player.missileLvl / 2));
        for (let i = 0; i < n; i++) {
          const a = player.angle + (i - (n - 1) / 2) * 0.7;
          bullets.push({
            kind: "missile", x: player.x, y: player.y,
            vx: Math.cos(a) * 240, vy: Math.sin(a) * 240,
            r: 5.5, dmg: player.damage * (1.45 + player.missileLvl * 0.25),
            pierce: 0, hits: new Set(), life: 3.0, color: "#fb923c"
          });
        }
        A.missile();
      }
    }

    // Descàrrega d'arc (llamp en cadena)
    if (player.arcLvl > 0 && enemies.length > 0) {
      player.arcTimer -= dt;
      if (player.arcTimer <= 0) {
        player.arcTimer = Math.max(0.95, 2.1 - player.arcLvl * 0.24);
        const first = nearestEnemy(player.x, player.y, 320);
        if (first) {
          const visited = new Set([first]);
          const chain = [{ x: player.x, y: player.y }, { x: first.x, y: first.y }];
          const arcDmg = player.damage * (0.95 + player.arcLvl * 0.28);
          damageEnemy(first, arcDmg, "#c084fc");
          let curr = first;
          const jumps = 1 + player.arcLvl;
          for (let j = 0; j < jumps; j++) {
            let nxt = null, bestD = 180;
            for (const e of enemies) {
              if (e.dead || visited.has(e)) continue;
              const d = Math.hypot(e.x - curr.x, e.y - curr.y);
              if (d < bestD) { bestD = d; nxt = e; }
            }
            if (!nxt) break;
            visited.add(nxt);
            chain.push({ x: nxt.x, y: nxt.y });
            damageEnemy(nxt, arcDmg * 0.85, "#c084fc");
            curr = nxt;
          }
          lightningArcs.push({ pts: chain, life: 0.2 });
        }
      }
    }
  }

  // --- ACTUALITZACIÓ PRINCIPAL ---
  function update(dt) {
    // Parallax estrelles sempre viu
    const warpMult = mode === "playing" ? 1 + (player && player.dashTime > 0 ? 3.5 : 0) : 0.45;
    for (const s of stars) {
      s.y += (s.s * warpMult * dt) / Math.max(400, H);
      if (s.y > 1.02) { s.y = -0.02; s.x = Math.random(); }
    }

    if (mode !== "playing") return;
    if (hitStop > 0) { hitStop -= dt; return; }

    runTime += dt;
    shake = Math.max(0, shake - dt * 28);
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) bannerEl.classList.add("hidden");
    }

    // Temporitzador d'onada
    if (!boss) {
      waveTimer -= dt;
      if (waveTimer <= 0) advanceWave();
    }

    // Spawn d'enemics
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      const cap = boss ? 8 : Math.min(34, 10 + wave * 4);
      if (enemies.length < cap) {
        const rateBase = Math.max(0.45, 1.38 - wave * 0.12);
        spawnTimer = boss ? 2.2 : rateBase;
        const r = Math.random();
        if (wave === 1) {
          spawnEnemy(r < 0.72 ? "scout" : "rock");
        } else if (wave === 2) {
          spawnEnemy(r < 0.48 ? "scout" : r < 0.76 ? "rock" : "swarm");
        } else if (wave === 3) {
          spawnEnemy(r < 0.36 ? "scout" : r < 0.58 ? "shooter" : r < 0.8 ? "swarm" : "rock");
        } else {
          spawnEnemy(r < 0.28 ? "scout" : r < 0.48 ? "shooter" : r < 0.68 ? "swarm" : r < 0.86 ? "rock" : "cruiser");
        }
      } else {
        spawnTimer = 0.5;
      }
    }

    // Moviment del jugador
    player.invuln = Math.max(0, player.invuln - dt);
    player.hitFlash = Math.max(0, player.hitFlash - dt);
    player.dashCd = Math.max(0, player.dashCd - dt);
    player.empCd = Math.max(0, player.empCd - dt);
    player.overcharge = Math.max(0, player.overcharge - dt);

    if (player.shieldMax > 0) {
      if (player.shieldDelay > 0) player.shieldDelay -= dt;
      else player.shield = Math.min(player.shieldMax, player.shield + dt * 9);
    }

    if (player.dashTime > 0) {
      player.dashTime -= dt;
      player.vx = player.dashDir.x * player.speed * 3.1;
      player.vy = player.dashDir.y * player.speed * 3.1;
      afterimages.push({ x: player.x, y: player.y, angle: player.angle, life: 0.2 });
    } else {
      let mx = 0, my = 0;
      if (joyVec.x || joyVec.y) { mx = joyVec.x; my = joyVec.y; }
      else {
        if (keys.has("w") || keys.has("arrowup")) my -= 1;
        if (keys.has("s") || keys.has("arrowdown")) my += 1;
        if (keys.has("a") || keys.has("arrowleft")) mx -= 1;
        if (keys.has("d") || keys.has("arrowright")) mx += 1;
        const len = Math.hypot(mx, my);
        if (len > 1) { mx /= len; my /= len; }
      }
      const targetVx = mx * player.speed;
      const targetVy = my * player.speed;
      player.vx += (targetVx - player.vx) * Math.min(1, dt * 14);
      player.vy += (targetVy - player.vy) * Math.min(1, dt * 14);
    }

    player.x = Math.max(24, Math.min(W - 24, player.x + player.vx * dt));
    player.y = Math.max(24, Math.min(H - 24, player.y + player.vy * dt));

    // Angle d'apunt
    if (autoAim) {
      const target = nearestEnemy(player.x, player.y, 900);
      if (target) {
        player.angle = Math.atan2(target.y - player.y, target.x - player.x);
      } else if (Math.hypot(player.vx, player.vy) > 25) {
        player.angle = Math.atan2(player.vy, player.vx);
      }
    } else {
      player.angle = Math.atan2(mouseY - player.y, mouseX - player.x);
    }

    firePlayerWeapons(dt);

    // Projectils del jugador
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.life -= dt;
      if (b.kind === "missile") {
        const t = nearestEnemy(b.x, b.y, 650);
        if (t) {
          const desired = Math.atan2(t.y - b.y, t.x - b.x);
          const curr = Math.atan2(b.vy, b.vx);
          let diff = desired - curr;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const next = curr + Math.max(-5.5 * dt, Math.min(5.5 * dt, diff));
          const spd = 420;
          b.vx = Math.cos(next) * spd;
          b.vy = Math.sin(next) * spd;
        }
        if (Math.random() < 0.45) particles.push({ x: b.x, y: b.y, vx: 0, vy: 0, r: 2, life: 0.16, maxLife: 0.16, color: "#fdba74" });
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.life <= 0 || b.x < -60 || b.x > W + 60 || b.y < -60 || b.y > H + 60) {
        bullets.splice(i, 1);
        continue;
      }

      for (const e of enemies) {
        if (e.dead || b.hits.has(e)) continue;
        if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
          b.hits.add(e);
          damageEnemy(e, b.dmg, b.color);
          burst(b.x, b.y, b.color, 3, 75);
          if (b.pierce > 0) b.pierce -= 1;
          else { bullets.splice(i, 1); break; }
        }
      }
    }

    // Projectils enemics
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const eb = enemyBullets[i];
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;
      eb.life -= dt;
      if (eb.life <= 0 || eb.x < -40 || eb.x > W + 40 || eb.y < -40 || eb.y > H + 40) {
        enemyBullets.splice(i, 1);
        continue;
      }
      if (Math.hypot(eb.x - player.x, eb.y - player.y) < eb.r + player.radius - 3) {
        damagePlayer(eb.dmg);
        enemyBullets.splice(i, 1);
      }
    }

    // Enemics i Cap Final
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.dead) { enemies.splice(i, 1); continue; }
      e.flash = Math.max(0, e.flash - dt);

      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;

      if (e.isBoss) {
        updateBoss(e, dt, dx, dy, dist);
      } else if (e.type === "shooter") {
        if (dist > 250) { e.x += (dx / dist) * e.speed * dt; e.y += (dy / dist) * e.speed * dt; }
        else if (dist < 160) { e.x -= (dx / dist) * e.speed * 0.7 * dt; e.y -= (dy / dist) * e.speed * 0.7 * dt; }
        e.fireCd -= dt;
        if (e.fireCd <= 0) {
          e.fireCd = Math.max(1.5, 2.6 - wave * 0.12);
          const a = Math.atan2(dy, dx);
          enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, r: 6, dmg: 14, color: "#e879f9", life: 4 });
        }
      } else if (e.type === "cruiser") {
        e.x += (dx / dist) * e.speed * dt;
        e.y += (dy / dist) * e.speed * dt;
        e.fireCd -= dt;
        if (e.fireCd <= 0) {
          e.fireCd = 2.6;
          for (let k = -1; k <= 1; k++) {
            const a = Math.atan2(dy, dx) + k * 0.28;
            enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 7, dmg: 18, color: "#fbbf24", life: 4 });
          }
        }
      } else {
        e.x += (dx / dist) * e.speed * dt;
        e.y += (dy / dist) * e.speed * dt;
        if (e.type === "rock") e.rot += e.rotSpeed * dt;
      }

      if (Math.hypot(e.x - player.x, e.y - player.y) < e.r + player.radius - 4) {
        damagePlayer(e.dmg);
      }
    }

    // Cristalls XP
    for (let i = gems.length - 1; i >= 0; i--) {
      const g = gems[i];
      const dx = player.x - g.x;
      const dy = player.y - g.y;
      const d = Math.hypot(dx, dy) || 1;
      if (g.magnetAll || d < player.magnet) {
        const pull = g.magnetAll ? 560 : 390;
        g.x += (dx / d) * pull * dt;
        g.y += (dy / d) * pull * dt;
      }
      if (d < player.radius + g.r + 6) {
        A.xp();
        gainXp(g.val);
        gems.splice(i, 1);
      }
    }

    // Pickups especials
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.life -= dt;
      p.bob += dt * 4;
      if (p.life <= 0) { pickups.splice(i, 1); continue; }
      const d = Math.hypot(player.x - p.x, player.y - p.y);
      if (d < player.radius + 22) {
        A.pickup();
        if (p.kind === "heal") {
          player.hp = Math.min(player.maxHp, player.hp + 40);
          floatText(player.x, player.y - 24, "+40 HP", "#34d399");
        } else if (p.kind === "magnet") {
          gems.forEach(g => { g.magnetAll = true; });
          floatText(player.x, player.y - 24, "IMANT TOTAL!", "#fbbf24");
        } else if (p.kind === "overcharge") {
          player.overcharge = 6;
          floatText(player.x, player.y - 24, "SOBRECÀRREGA!", "#ff5c5c");
        }
        burst(p.x, p.y, "#34d399", 10, 110);
        pickups.splice(i, 1);
      }
    }

    // Efectes visuals
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.94; p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      floats[i].y += floats[i].vy * dt;
      floats[i].life -= dt;
      if (floats[i].life <= 0) floats.splice(i, 1);
    }
    for (let i = empRings.length - 1; i >= 0; i--) {
      const r = empRings[i];
      r.r += (r.maxR - r.r) * Math.min(1, dt * 8) + 80 * dt;
      r.alpha -= dt * 2.1;
      if (r.alpha <= 0) empRings.splice(i, 1);
    }
    for (let i = lightningArcs.length - 1; i >= 0; i--) {
      lightningArcs[i].life -= dt;
      if (lightningArcs[i].life <= 0) lightningArcs.splice(i, 1);
    }
    for (let i = afterimages.length - 1; i >= 0; i--) {
      afterimages[i].life -= dt;
      if (afterimages[i].life <= 0) afterimages.splice(i, 1);
    }

    updateHud();
  }

  function updateBoss(b, dt, dx, dy, dist) {
    if (b.y < 110 && b.chargeState === "idle") {
      b.y += 95 * dt;
      return;
    }

    if (b.chargeState === "telegraph") {
      b.chargeTimer -= dt;
      if (b.chargeTimer <= 0) {
        const a = Math.atan2(b.chargeTarget.y - b.y, b.chargeTarget.x - b.x);
        b.vx = Math.cos(a) * 520;
        b.vy = Math.sin(a) * 520;
        b.chargeState = "dash";
        b.chargeTimer = 0.7;
      }
      return;
    }

    if (b.chargeState === "dash") {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.chargeTimer -= dt;
      if (b.chargeTimer <= 0 || b.x < 50 || b.x > W - 50 || b.y < 50 || b.y > H - 50) {
        b.x = Math.max(52, Math.min(W - 52, b.x));
        b.y = Math.max(52, Math.min(H - 52, b.y));
        b.chargeState = "idle";
        b.timer = 1.1;
      }
      return;
    }

    // Moviment orbital suau
    const targetX = W / 2 + Math.sin(runTime * 0.75) * Math.min(W * 0.28, 220);
    const targetY = Math.min(H * 0.24, 175) + Math.cos(runTime * 1.1) * 35;
    b.x += (targetX - b.x) * Math.min(1, dt * 2.2);
    b.y += (targetY - b.y) * Math.min(1, dt * 2.2);

    b.timer -= dt;
    if (b.timer <= 0) {
      b.phase = (b.phase + 1) % 3;
      if (b.phase === 0) {
        // Ventall dirigit
        const base = Math.atan2(dy, dx);
        for (let k = -3; k <= 3; k++) {
          const a = base + k * 0.19;
          enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 245, vy: Math.sin(a) * 245, r: 7, dmg: 18, color: "#ff5c5c", life: 5 });
        }
        b.timer = 2.1;
      } else if (b.phase === 1) {
        // Anell espiral
        b.spiralAngle += 0.35;
        const count = 14;
        for (let k = 0; k < count; k++) {
          const a = b.spiralAngle + (Math.PI * 2 * k) / count;
          enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 185, vy: Math.sin(a) * 185, r: 6.5, dmg: 16, color: "#fbbf24", life: 5 });
        }
        b.timer = 2.2;
      } else {
        // Càrrega amb telègraf vermell
        b.chargeState = "telegraph";
        b.chargeTarget = { x: player.x, y: player.y };
        b.chargeTimer = 0.85;
      }
    }
  }

  function updateHud() {
    if (!player) return;
    const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    hpFill.style.width = `${hpPct}%`;
    hpText.textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;

    if (player.shieldMax > 0) {
      shieldGroup.hidden = false;
      shieldFill.style.width = `${Math.max(0, (player.shield / player.shieldMax) * 100)}%`;
    } else {
      shieldGroup.hidden = true;
    }

    lvlLabel.textContent = `NV ${player.lvl}`;
    xpFill.style.width = `${Math.min(100, (player.xp / player.xpNext) * 100)}%`;
    waveText.textContent = endless ? `ONADA ${wave} · INF` : `ONADA ${wave} / ${FINAL_WAVE}`;
    waveTimerEl.textContent = boss ? "CAP!" : fmtTime(waveTimer);
    scoreText.textContent = score.toLocaleString("ca-ES");
    killsText.textContent = `${kills} ${kills === 1 ? "baixa" : "baixes"}`;
    overchargePill.classList.toggle("hidden", player.overcharge <= 0);

    if (boss) {
      bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    }

    // Estats dels botons de cooldown
    dashHint.classList.toggle("cooling", player.dashCd > 0);
    dashHint.classList.toggle("ready", player.dashCd <= 0);
    empHint.classList.toggle("cooling", player.empLvl <= 0 || player.empCd > 0);
    empHint.classList.toggle("ready", player.empLvl > 0 && player.empCd <= 0);
    empHint.innerHTML = player.empLvl > 0 ? `<kbd>E</kbd> EMP` : `<kbd>E</kbd> EMP (bloq.)`;

    btnDash.classList.toggle("cooldown", player.dashCd > 0);
    dashCdText.textContent = player.dashCd > 0 ? `${player.dashCd.toFixed(1)}s` : "";
    btnEmp.classList.toggle("cooldown", player.empLvl <= 0 || player.empCd > 0);
    empCdText.textContent = player.empLvl <= 0 ? "BLOQ" : player.empCd > 0 ? `${player.empCd.toFixed(1)}s` : "";
  }

  // --- DIBUIX ---
  function render() {
    ctx.save();
    if (shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // Fons espacial + nebuloses
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.38, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
    bg.addColorStop(0, "#141a38");
    bg.addColorStop(0.55, "#090d20");
    bg.addColorStop(1, "#04060f");
    ctx.fillStyle = bg;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    const neb1 = ctx.createRadialGradient(W * 0.78, H * 0.22, 10, W * 0.78, H * 0.22, Math.max(W, H) * 0.35);
    neb1.addColorStop(0, "rgba(255, 107, 74, .11)");
    neb1.addColorStop(1, "rgba(255, 107, 74, 0)");
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, W, H);

    const neb2 = ctx.createRadialGradient(W * 0.2, H * 0.75, 10, W * 0.2, H * 0.75, Math.max(W, H) * 0.38);
    neb2.addColorStop(0, "rgba(56, 189, 248, .1)");
    neb2.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, W, H);

    // Estrelles
    for (const s of stars) {
      ctx.globalAlpha = s.a;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      if (player && player.dashTime > 0 && mode === "playing") {
        ctx.fillRect(s.x * W, s.y * H, s.r, s.r * 9);
      } else {
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Anells EMP
    for (const r of empRings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = "#ffc83a";
      ctx.lineWidth = 6 * r.alpha + 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Cristalls XP
    for (const g of gems) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(runTime * 2.4 + g.x * 0.01);
      ctx.fillStyle = g.color;
      ctx.shadowColor = g.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -g.r * 1.25);
      ctx.lineTo(g.r * 0.9, 0);
      ctx.lineTo(0, g.r * 1.25);
      ctx.lineTo(-g.r * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Pickups especials
    for (const p of pickups) {
      const y = p.y + Math.sin(p.bob) * 4;
      ctx.save();
      ctx.translate(p.x, y);
      const col = p.kind === "heal" ? "#34d399" : p.kind === "magnet" ? "#fbbf24" : "#ff5c5c";
      ctx.fillStyle = "rgba(10,14,30,.85)";
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = col;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = "900 12px system-ui,sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.kind === "heal" ? "+" : p.kind === "magnet" ? "M" : "⚡", 0, 1);
      ctx.restore();
    }

    // Telègraf del cap final
    if (boss && boss.chargeState === "telegraph") {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 92, 92, .75)";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y);
      const a = Math.atan2(boss.chargeTarget.y - boss.y, boss.chargeTarget.x - boss.x);
      ctx.lineTo(boss.x + Math.cos(a) * 1100, boss.y + Math.sin(a) * 1100);
      ctx.stroke();
      ctx.restore();
    }

    // Enemics
    for (const e of enemies) drawEnemy(e);

    // Projectils enemics
    for (const eb of enemyBullets) {
      ctx.save();
      ctx.fillStyle = eb.color;
      ctx.shadowColor = eb.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, eb.r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Llamps en cadena
    for (const arc of lightningArcs) {
      ctx.save();
      ctx.globalAlpha = arc.life / 0.2;
      ctx.strokeStyle = "#e879f9";
      ctx.lineWidth = 3.5;
      ctx.shadowColor = "#c084fc";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      arc.pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else {
          const prev = arc.pts[idx - 1];
          ctx.lineTo((prev.x + pt.x) / 2 + (Math.random() - 0.5) * 18, (prev.y + pt.y) / 2 + (Math.random() - 0.5) * 18);
          ctx.lineTo(pt.x, pt.y);
        }
      });
      ctx.stroke();
      ctx.restore();
    }

    // Projectils jugador
    for (const b of bullets) {
      ctx.save();
      const ang = Math.atan2(b.vy, b.vx);
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 9;
      if (b.kind === "missile") {
        ctx.beginPath();
        ctx.moveTo(10, 0); ctx.lineTo(-7, -4.5); ctx.lineTo(-4, 0); ctx.lineTo(-7, 4.5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.roundRect(-b.r * 1.9, -b.r * 0.65, b.r * 3.8, b.r * 1.3, b.r);
        ctx.fill();
      }
      ctx.restore();
    }

    // Imatges residuals del dash
    for (const img of afterimages) {
      ctx.save();
      ctx.globalAlpha = (img.life / 0.2) * 0.35;
      ctx.translate(img.x, img.y);
      ctx.rotate(img.angle + Math.PI / 2);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(0, -18); ctx.lineTo(15, 14); ctx.lineTo(-15, 14); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Nau del jugador i drones
    if (player && mode !== "menu") {
      drawPlayer(player);
    }

    // Partícules
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Nombres de dany
    ctx.font = "800 13px system-ui,sans-serif";
    ctx.textAlign = "center";
    for (const f of floats) {
      ctx.globalAlpha = Math.max(0, f.life / 0.65);
      ctx.fillStyle = "#000";
      ctx.fillText(f.txt, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.txt, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    // Joystick tàctil flotant
    if (touchMoveId !== null && mode === "playing") {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, .48)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(joyOrigin.x, joyOrigin.y, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 200, 58, .55)";
      ctx.beginPath();
      ctx.arc(joyOrigin.x + joyVec.x * 38, joyOrigin.y + joyVec.y * 38, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawPlayer(p) {
    // Drones orbitals
    for (let i = 0; i < p.drones; i++) {
      const da = p.droneAngle + (Math.PI * 2 * i) / p.drones;
      const dx = p.x + Math.cos(da) * 48;
      const dy = p.y + Math.sin(da) * 48;
      ctx.save();
      ctx.fillStyle = "#38bdf8";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(dx, dy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(dx, dy, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(p.x, p.y);

    // Anell d'escut
    if (p.shield > 0) {
      ctx.strokeStyle = "rgba(56, 189, 248, .55)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(p.angle + Math.PI / 2);

    // Flama del motor
    const flick = 14 + Math.random() * 9 + (p.dashTime > 0 ? 16 : 0);
    ctx.fillStyle = p.dashTime > 0 ? "#38bdf8" : "#ff9f1c";
    ctx.beginPath();
    ctx.moveTo(-6, 14);
    ctx.lineTo(0, 14 + flick);
    ctx.lineTo(6, 14);
    ctx.closePath();
    ctx.fill();

    // Casc
    if (p.invuln > 0 && Math.floor(p.invuln * 18) % 2 === 0 && p.dashTime <= 0) {
      ctx.globalAlpha = 0.55;
    }
    ctx.fillStyle = p.hitFlash > 0 ? "#fff" : p.color;
    ctx.strokeStyle = p.stroke;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = "round";
    ctx.beginPath();
    if (p.shipId === "bastio") {
      ctx.moveTo(0, -19); ctx.lineTo(18, -4); ctx.lineTo(14, 15); ctx.lineTo(-14, 15); ctx.lineTo(-18, -4);
    } else if (p.shipId === "vespera") {
      ctx.moveTo(0, -21); ctx.lineTo(12, 16); ctx.lineTo(0, 9); ctx.lineTo(-12, 16);
    } else {
      ctx.moveTo(0, -20); ctx.lineTo(18, 15); ctx.lineTo(6, 9); ctx.lineTo(0, 15); ctx.lineTo(-6, 9); ctx.lineTo(-18, 15);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cabina
    ctx.fillStyle = p.core;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(5, 5); ctx.lineTo(-5, 5); ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const fill = e.flash > 0 ? "#ffffff" : e.color;

    if (e.isBoss) {
      ctx.rotate(Math.sin(runTime * 0.8) * 0.12);
      ctx.fillStyle = fill;
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 3.5;
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 22;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        const rad = i % 2 === 0 ? e.r : e.r * 0.72;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#180808";
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(0, 0, 9 + Math.sin(runTime * 6) * 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === "rock") {
      ctx.rotate(e.rot);
      ctx.fillStyle = fill;
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = (Math.PI * 2 * i) / 7;
        const rad = e.r * (i % 2 === 0 ? 1 : 0.78);
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.type === "shooter") {
      ctx.fillStyle = fill;
      ctx.strokeStyle = "#f5d0fe";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -e.r); ctx.lineTo(e.r, 0); ctx.lineTo(0, e.r); ctx.lineTo(-e.r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.type === "cruiser") {
      ctx.fillStyle = fill;
      ctx.strokeStyle = "#fef3c7";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        if (i === 0) ctx.moveTo(Math.cos(a) * e.r, Math.sin(a) * e.r);
        else ctx.lineTo(Math.cos(a) * e.r, Math.sin(a) * e.r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      const a = Math.atan2(player.y - e.y, player.x - e.x) + Math.PI / 2;
      ctx.rotate(a);
      ctx.fillStyle = fill;
      ctx.strokeStyle = "#fecaca";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -e.r); ctx.lineTo(e.r * 0.85, e.r); ctx.lineTo(-e.r * 0.85, e.r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Mini barra de vida en enemics tocats (no boss)
    if (!e.isBoss && e.hp < e.maxHp) {
      const bw = e.r * 1.9;
      ctx.fillStyle = "rgba(0,0,0,.55)";
      ctx.fillRect(e.x - bw / 2, e.y - e.r - 10, bw, 4);
      ctx.fillStyle = "#ff5c5c";
      ctx.fillRect(e.x - bw / 2, e.y - e.r - 10, bw * Math.max(0, e.hp / e.maxHp), 4);
    }
  }

  // --- BUCLE PRINCIPAL ---
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // --- BOTONS DE LA INTERFÍCIE ---
  document.querySelectorAll(".ship-card").forEach(btn => {
    btn.addEventListener("click", () => {
      A.unlock();
      A.click();
      selectedShipId = btn.dataset.ship;
      document.querySelectorAll(".ship-card").forEach(b => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-checked", String(active));
      });
    });
  });

  $("btn-play").addEventListener("click", () => startGame(selectedShipId));
  $("btn-retry").addEventListener("click", () => startGame(selectedShipId));
  $("btn-restart-pause").addEventListener("click", () => startGame(selectedShipId));
  $("btn-resume").addEventListener("click", togglePause);
  $("btn-pause").addEventListener("click", togglePause);
  $("btn-home-pause").addEventListener("click", goHome);
  $("btn-home-end").addEventListener("click", goHome);

  $("btn-endless").addEventListener("click", () => {
    endless = true;
    endScreen.classList.add("hidden");
    mode = "playing";
    player.hp = player.maxHp;
    advanceWave();
  });

  btnAim.addEventListener("click", () => {
    autoAim = !autoAim;
    btnAim.textContent = autoAim ? "AUTO" : "RAT.";
    btnAim.classList.toggle("active", !autoAim);
    A.click();
  });

  function onMuteClick() {
    A.toggleMute();
    refreshMuteButtons();
  }
  btnMute.addEventListener("click", onMuteClick);
  btnMenuMute.addEventListener("click", onMuteClick);

  btnDash.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); triggerDash(); });
  btnEmp.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); triggerEmp(); });

  refreshMenuStats();
  refreshMuteButtons();
  requestAnimationFrame(loop);
})();
