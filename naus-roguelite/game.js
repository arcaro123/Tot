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
  const FLEET_KEY = "nova_fleet_v1";
  const startingShips = ["falco", "vespera", "bastio"];
  const shipPrices = { llamp: 160, ariet: 280 };
  const earnedNumber = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  let fleet = { credits: 0, owned: [...startingShips], records: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(FLEET_KEY) || "{}");
    fleet.credits = earnedNumber(saved.credits);
    if (Array.isArray(saved.owned)) fleet.owned.push(...Object.keys(shipPrices).filter(id => saved.owned.includes(id)));
    for (const key of ["normal", "easy", "hard"]) {
      fleet.records[key] = {};
      for (const mission of ["arcade", "quick", "classic", "sectors"]) {
        fleet.records[key][mission] = earnedNumber(saved.records?.[key]?.[mission]);
      }
    }
  } catch {}
  for (const key of ["normal", "easy", "hard"]) fleet.records[key] ||= {};
  function saveFleet() {
    try { localStorage.setItem(FLEET_KEY, JSON.stringify(fleet)); return true; } catch { return false; }
  }
  const DIFFICULTIES = {
    easy: { name: "Recluta", hp: .94, damage: .87, spawn: 1.13, bounty: .9, fire: .95, repair: 12, note: "Enemics exigents, amb més marge entre atacs." },
    normal: { name: "Normal", hp: 1.13, damage: 1.14, spawn: .95, bounty: 1, fire: .87, repair: 9, note: "Enemics més resistents, atacs més seguits i menys cura." },
    hard: { name: "Veterà", hp: 1.39, damage: 1.46, spawn: .76, bounty: 1.26, fire: .77, repair: 5, note: "Onades denses, atacs ràpids i poca cura entre onades." }
  };
  // The daily challenge keeps the established rules for comparable records.
  const DAILY_BALANCE = {...DIFFICULTIES.normal, hp:1, damage:1, spawn:1, fire:1, repair:15};
  let selectedDifficulty = "normal", runDifficulty = "normal", creditedBounty = 0;
  let inspectedShipId = "falco";
  const difficulty = () => runDay === null ? DIFFICULTIES[runDifficulty] : DAILY_BALANCE;
  const gunInterval = () => difficulty().fire * (runDay === null ? .74 : 1);
  const bossInterval = () => difficulty().fire * (runDay === null ? .84 : 1);
  const canFireOnscreen = e => runDay !== null || (
    e.x >= 14 && e.x <= W - 14 && e.y >= 28 && e.y <= H - 18
  );
  function tickEnemyGun(e, dt) {
    // No shots from offscreen. Let an incoming ship show its cue first.
    if (!canFireOnscreen(e)) {
      if (runDay === null) e.fireCue = 0;
      return false;
    }
    const interval = gunInterval();
    e.fireCd -= dt / interval;
    const remaining = e.fireCd * interval;
    e.fireCue = 1 - Math.min(1, Math.max(0, remaining) / .32);
    if (e.fireCd > 0) return false;
    e.fireCue = 0;
    return true;
  }
  const MISSIONS = {
    arcade: { name: "Normal · Arcade", duration: 24, waves: 8, bossHp: 1120 },
    quick: { name: "Exprés", duration: 26, waves: 4, bossHp: 1120 },
    classic: { name: "Clàssic", duration: 32, waves: 6, bossHp: 1650 },
    sectors: { name: "Sectors", duration: 28, waves: 5, bossHp: 1470 },
    daily: { name: "Repte diari", duration: 27, waves: 5, bossHp: 1380 }
  };
  const ARCADE_WAVES = [
    { interval: 5.45, guns: 1, shape: "wedge", line: ["scout","scout","scout","scout","scout"], dive: 4.7 },
    { interval: 5.15, guns: 1, shape: "sweep", line: ["scout","scout","shooter","scout","scout"], dive: 4.1 },
    { interval: 4.94, guns: 2, shape: "arch", line: ["scout","shooter","scout","scout","shooter","scout"], dive: 3.8 },
    { interval: 4.68, guns: 2, shape: "steps", line: ["scout","cruiser","scout","scout","shooter","scout"], dive: 3.4 },
    { interval: 4.45, guns: 3, shape: "pincer", line: ["scout","shooter","scout","cruiser","scout","shooter","scout"], dive: 3.05 },
    { interval: 4.30, guns: 3, shape: "double", line: ["shooter","scout","scout","cruiser","scout","scout","shooter"], dive: 2.96 },
    { interval: 4.15, guns: 3, shape: "flanks", line: ["scout","cruiser","scout","shooter","scout","cruiser","scout"], dive: 2.87 }
  ];
  const CAMPAIGN_KEY = "nova_arcade_campaign_v1";
  const REGIONS = [
    {name:"Òrbita de Vesta", tone:[74,154,255], order:[0,1,2,3,4,5,6]},
    {name:"Cinturó de Cendra", tone:[229,136,68], order:[1,0,3,2,5,4,6]},
    {name:"Nebulosa Violeta", tone:[186,105,227], order:[2,1,0,4,3,6,5]},
    {name:"Bretxa de Gel", tone:[82,209,220], order:[0,2,4,1,6,3,5]},
    {name:"Frontera Carmesina", tone:[233,95,113], order:[1,3,0,5,2,4,6]},
    {name:"Nucli del Buit", tone:[162,116,237], order:[2,0,4,3,6,5,1]}
  ];
  const ROUTE_STORY = [
    ["NOVA, aquí Ressò. Hem perdut el contacte amb tres naus. Segueix la nostra balisa.",
     "La balisa és un repetidor. Les naus desaparegudes són més lluny.",
     "Hem recuperat un enregistrament: un comboi enemic se les ha endut.",
     "El comboi travessa un bloqueig. Deixa oberta la ruta per als nostres.",
     "El Sentinella de Vesta tanca el pas. Si cau, podrem seguir el comboi."],
    ["El senyal rebota entre les restes del cinturó. Et marquem el corredor.",
     "Una de les naus ens envia les seves coordenades. Encara hi ha tripulació a bord.",
     "El comboi deixa una patrulla enrere. Neteja el corredor perquè s’hi acosti el rescat.",
     "Els equips de rescat ja tenen la primera nau. Ens falten les altres dues.",
     "El Custodi de Cendra guarda les dades del comboi. Recuperem-les."],
    ["Les dades assenyalen una estació amagada a la nebulosa.",
     "Dins la nebulosa, els nostres sensors fallen. Les patrulles et poden veure abans que tu.",
     "La segona nau surt de l’estació. Aguanta la ruta fins que ens arribi.",
     "Ja la tenim. El comboi ha endut l’última nau cap a la Bretxa.",
     "L’Espectre bloqueja la sortida. Obre’ns pas cap al gel."],
    ["La Bretxa de Gel és l’únic pas fins a la frontera. Baixa-hi amb nosaltres al darrere.",
     "La tripulació de l’última nau ha pogut encendre la ràdio un instant.",
     "Diuen que han amagat la clau del salt. Ara sabem com tornar-los a casa.",
     "El comboi està preparant l’últim salt. Netegem l’accés al repetidor.",
     "La Guàrdia del Gel no es mou del pas. Creua’l abans que perdem el senyal."],
    ["Els enemics han tancat la frontera. Entra pel corredor que ens han marcat.",
     "Hi ha un sabotatge des de dins del comboi. Encara ens estan ajudant.",
     "La clau ha arribat. Ara només ens cal arribar a l’última nau.",
     "El comboi es desfà i la tripulació es dirigeix cap a nosaltres. Cobreix-la.",
     "El Mariscal Carmesí és l’última barrera abans del Nucli."],
    ["Ja som al Nucli. L’última nau és a tocar, però té el motor malmès.",
     "La remolcarem. Tu evita que les patrulles tallin el cable.",
     "El Devorador ha localitzat el remolc. Mantén la via lliure.",
     "Tothom és fora de perill, però la sortida es tanca. El següent pas és l’últim.",
     "NOVA, Ressò ja és a l’altra banda. Derrota el Devorador i torna a casa."]
  ];
  const CAMPAIGN_BOSSES = ["Sentinella de Vesta", "Custodi de Cendra", "Espectre Violeta",
    "Guàrdia del Gel", "Mariscal Carmesí", "Devorador d’Estrelles"];
  const LEVELS_PER_REGION = 5;
  const FINAL_LEVEL = REGIONS.length * LEVELS_PER_REGION;
  const regionIndex = n => Math.floor((n - 1) / LEVELS_PER_REGION);
  let campaignCleared = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(CAMPAIGN_KEY) || "{}");
    campaignCleared = Math.min(FINAL_LEVEL, earnedNumber(saved?.cleared));
  } catch {}
  const frontier = () => Math.min(FINAL_LEVEL, campaignCleared + 1);
  let selectedLevel = frontier(), campaignPage = regionIndex(selectedLevel), runLevel = 1;
  let campaignSaveFailed = false;
  const currentRegion = () => REGIONS[regionIndex(runLevel)];
  const isBossLevel = level => level % LEVELS_PER_REGION === 0;
  const routeBeat = level => ROUTE_STORY[regionIndex(level)][(level - 1) % LEVELS_PER_REGION];
  const arcadeWave = () => {
    const index = Math.min(ARCADE_WAVES.length - 1, wave - 1);
    const base = ARCADE_WAVES[index];
    return runLevel <= 5 || endless ? base
      : {...base, shape: ARCADE_WAVES[currentRegion().order[index]].shape};
  };
  function completeArcadeLevel() {
    if (runLevel !== campaignCleared + 1 || runLevel > FINAL_LEVEL) return;
    campaignCleared = runLevel;
    selectedLevel = frontier();
    campaignPage = regionIndex(selectedLevel);
    try {
      localStorage.setItem(CAMPAIGN_KEY, JSON.stringify({cleared:campaignCleared}));
      campaignSaveFailed = false;
    } catch { campaignSaveFailed = true; }
  }
  const rangedShip = type => type === "shooter" || type === "cruiser";
  const narrowArcade = () => W < 760;
  const activeGunners = () => enemies.filter(e => !e.dead && rangedShip(e.type) && e.formation?.state !== "retreat");
  const SECTORS = [
    { type: "supply", label: "Balisa de subministraments", hint: "Vola fins a la balisa blava" },
    { type: "ion", label: "Tempesta iònica", hint: "Surt dels cercles abans que s’encenguin" },
    { type: "hunter", label: "Caça de l’elit", hint: "Derrota l’enemic marcat" },
    { type: "ion", label: "Tempesta doble", hint: "Esquiva les descàrregues superposades" }
  ];
  let sector = null, sectorTime = 0, sectorObjects = [], sectorGoals = 0;
  const SECTOR_STORY = [
    ["RESSÒ · CEMENTIRI DE NAUS", "NOVA, som els últims supervivents. Segueix la nostra balisa blava."],
    ["RESSÒ · TEMPESTA IÒNICA", "La tempesta ens ha tallat el pas. Troba una sortida entre les descàrregues."],
    ["RESSÒ · SENYAL INTERCEPTAT", "Una nau d’elit vigila el corredor. Si cau, podrem avançar."],
    ["RESSÒ · ÚLTIM TRAM", "La flota és a tocar. El Devorador també ens ha trobat."],
    ["RESSÒ · CONTACTE", "És el Devorador. Aguanta’l aquí mentre travessem el corredor."]
  ];
  const radio = $("mission-radio");
  let radioTimer = 0;
  function showRadio(beat, duration = 7) {
    radioTimer = beat ? duration : 0;
    radio.hidden = !beat;
    if (beat) {
      $("radio-source").textContent = beat[0];
      $("radio-line").textContent = beat[1];
    }
  }
  function showSectorStory() {
    showRadio(mission === MISSIONS.sectors && !endless ? SECTOR_STORY[wave - 1] : null);
  }
  function showArcadeStory() {
    showRadio([`RESSÒ · NIVELL ${runLevel}`, routeBeat(runLevel)], 8.5);
  }
  const sectorHud = $("sector-pill");
  const waveProgress = $("wave-progress");
  function resetSector() {
    sector = mission === MISSIONS.sectors && !endless ? (SECTORS[wave - 1] ?? null) : null;
    sectorTime = sector?.type === "supply" ? 7 : sector?.type === "ion" ? 4 : 9;
    sectorObjects = [];
    syncSector();
    showSectorStory();
  }
  function syncSector() {
    sectorHud.hidden = !sector;
    if (sector) sectorHud.textContent = sector.label;
  }
  function sectorReward(x, y, msg, points) {
    score += points;
    sectorGoals++;
    floatText(x, y - 16, msg, "#7dd3fc");
    A.click();
  }
  function placeSectorObject(type, x, y, r, warmup, life) {
    sectorObjects.push({ type, x: x / W, y: y / H, r, age: 0, warmup, life, spent: false });
  }
  // Free-drifting field: neither entry, path nor speed reads the player.
  let meteors = [], meteorClock = 0, meteorSeed = 1, meteorSerial = 0;
  function meteorRandom() {
    meteorSeed = (Math.imul(1664525, meteorSeed) + 1013904223) >>> 0;
    return meteorSeed / 4294967296;
  }
  function resetMeteors(seed = Date.now()) {
    meteors = [];
    meteorSerial = 0;
    meteorClock = 4;
    meteorSeed = seed >>> 0;
  }
  function spawnMeteor() {
    const side = Math.floor(meteorRandom() * 4);
    const start = .12 + .76 * meteorRandom(), end = .12 + .76 * meteorRandom();
    const r = 17 + 10 * meteorRandom();
    const speed = 120 + 46 * meteorRandom();
    const phase = meteorRandom() * Math.PI * 2;
    const shape = Array.from({length: 9}, () => .77 + .23 * meteorRandom());
    meteors.push({ side, start, end, r, speed, phase, shape, warn: 1.15,
      t: 0, didHit: false, age: 0, id: ++meteorSerial });
  }
  function meteorPath(m) {
    const padding = m.r + 10, { start:s, end:e } = m;
    switch (m.side) {
      case 0: return [W*s, -padding, W*e, H+padding];
      case 1: return [W+padding, H*s, -padding, H*e];
      case 2: return [W*s, H+padding, W*e, -padding];
      default: return [-padding, H*s, W+padding, H*e];
    }
  }
  function updateMeteors(dt) {
    if (runDay !== null || isArcade()) return; // Keep the daily hazard rules unchanged.
    meteorClock -= dt;
    if (meteorClock <= 0) {
      if (meteors.length < 3) spawnMeteor();
      meteorClock = (boss ? 10 : runDifficulty === "hard" ? 6.3 : 8.2) + meteorRandom() * 2.2;
    }
    for (const m of meteors) {
      m.age += dt;
      if (m.age < m.warn) continue;
      const [x0,y0,x1,y1] = meteorPath(m);
      m.t += dt * m.speed / Math.hypot(x1-x0,y1-y0);
      m.x = x0 + (x1-x0)*m.t; m.y = y0 + (y1-y0)*m.t;
      if (!m.didHit && player.invuln <= 0 && Math.hypot(m.x-player.x,m.y-player.y) < m.r*.72 + player.radius - 3) {
        m.didHit = true;
        damagePlayer(18);
        if (mode !== "playing") break;
      }
    }
    meteors = meteors.filter(m => m.t <= 1);
  }
  function drawMeteors() {
    for (const m of meteors) {
      ctx.save();
      const [a,b,c,d] = meteorPath(m), heading = Math.atan2(d-b,c-a);
      if (m.age < m.warn) {
        ctx.translate(Math.max(28,Math.min(W-28,a)),Math.max(28,Math.min(H-28,b)));
        ctx.rotate(heading);
        ctx.strokeStyle = "#ffba81";
        ctx.lineWidth = 2;
        ctx.globalAlpha = reduceMotion.matches ? .92 : .66 + .28 * Math.sin(m.age*10)**2;
        for (const k of [0, 9]) {
          ctx.beginPath();
          ctx.moveTo(-9+k,-7); ctx.lineTo(-2+k,0); ctx.lineTo(-9+k,7);
          ctx.stroke();
        }
      } else {
        ctx.translate(m.x,m.y);
        ctx.rotate(heading);
        if (!reduceMotion.matches) {
          ctx.fillStyle = "#d67a4933";
          ctx.beginPath();
          ctx.moveTo(-m.r*.4,-m.r*.58); ctx.lineTo(-m.r*2.7,0); ctx.lineTo(-m.r*.4,m.r*.56); ctx.fill();
        }
        ctx.rotate(m.phase + (reduceMotion.matches ? 0 : m.age*.7));
        ctx.beginPath();
        for (const [i,f] of m.shape.entries()) {
          const a = i * Math.PI * 2 / m.shape.length;
          const x = Math.cos(a)*m.r*f, y = Math.sin(a)*m.r*f;
          if (i) ctx.lineTo(x,y); else ctx.moveTo(x,y);
        }
        ctx.closePath();
        ctx.fillStyle = "#505465"; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = "#efab7d"; ctx.stroke();
        for (const [x,y,r] of [[-.31,-.34,.23],[.28,.22,.33],[-.25,.32,.16]]) {
          ctx.beginPath();
          ctx.ellipse(x*m.r,y*m.r,r*m.r,r*m.r*.72,-.3,0,Math.PI*2);
          ctx.fillStyle = "#252839"; ctx.fill(); ctx.strokeStyle = "#a2857a"; ctx.lineWidth = 1; ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function updateSector(dt) {
    if (!sector) return;
    if (Number.isFinite(sectorTime)) {
      sectorTime -= dt;
      if (sectorTime <= 0) {
        const col = player.x < W / 2 ? .72 : .28;
        const row = player.y < H / 2 ? .66 : .39;
        if (sector.type === "supply") {
          placeSectorObject("supply", W * col, H * row, 31, 0, 13);
          sectorTime = Infinity;
        } else if (sector.type === "ion") {
          const r = Math.max(43, Math.min(93, Math.min(W, H) * .17));
          placeSectorObject("ion", player.x, player.y, r, 1.65, 2.45);
          if (wave === 4) placeSectorObject("ion", W * col, H * row, r * .93, 2.15, 2.95);
          sectorTime = wave === 4 ? 4.8 : 5.6;
        } else {
          spawnEnemy("cruiser");
          const elite = enemies.at(-1);
          elite.elite = true;
          elite.sectorHunter = true;
          elite.color = "#facc15";
          elite.hp = elite.maxHp = Math.round(elite.hp * 1.12);
          sectorTime = Infinity;
        }
      }
    }
    for (const mark of sectorObjects) {
      mark.age += dt;
      if (mark.spent || mark.age >= mark.life) continue;
      const x = mark.x * W, y = mark.y * H;
      const inside = (x - player.x) ** 2 + (y - player.y) ** 2 < (mark.r + 10) ** 2;
      if (mark.type === "supply" && inside) {
        mark.spent = true;
        player.hp = Math.min(player.maxHp, player.hp + 10);
        sectorReward(x, y, "BALISA +350", 350);
        gainXp(18);
      } else if (mark.type === "ion" && mark.age >= mark.warmup) {
        // At most one hit per pulse. Guard damage without preventing another zone from warning.
        if (inside && !mark.hit && player.invuln <= 0 && player.dashTime <= 0) {
          mark.hit = true;
          damagePlayer(13);
        }
        if (!mark.checked) {
          mark.checked = true;
          if (!inside) {
            score += 30;
          }
        }
      }
    }
    sectorObjects = sectorObjects.filter(mark => !mark.spent && mark.age < mark.life);
  }
  function drawSectors() {
    for (const mark of sectorObjects) {
      const x = mark.x * W, y = mark.y * H, phase = mark.warmup ? Math.min(1, mark.age / mark.warmup) : 1;
      const live = mark.type === "ion" && phase === 1;
      const color = mark.type === "supply" ? "#7dd3fc" : live ? "#fb7185" : "#fbbf24";
      ctx.save();
      ctx.strokeStyle = ctx.fillStyle = color;
      ctx.globalAlpha = live ? .32 : .10;
      ctx.beginPath(); ctx.arc(x, y, mark.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = .9;
      ctx.lineWidth = live ? 4 : 2;
      if (!live) ctx.setLineDash(mark.type === "supply" ? [7, 5] : [4, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (mark.type === "ion" && !live) {
        ctx.beginPath(); ctx.arc(x, y, mark.r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * phase); ctx.stroke();
      }
      if (mark.type === "supply") {
        ctx.beginPath();
        ctx.moveTo(x, y - 11);ctx.lineTo(x + 10, y);ctx.lineTo(x, y + 11);ctx.lineTo(x - 10, y);
        ctx.closePath();ctx.fill();
      }
      ctx.restore();
    }
  }
  const DAILY_RULES = [
    { name: "Camp magnètic", hint: "Més abast per recollir cristalls, però les naus enemigues són més ràpides.",
      apply: p => { p.magnet *= 1.65; }, enemySpeed: 1.14 },
    { name: "Pols de xoc", hint: "Comences amb EMP, però els enemics tenen més resistència.",
      apply: p => { p.empLvl = Math.max(1, p.empLvl); }, enemyHp: 1.18 },
    { name: "Motor lleuger", hint: "L’impuls es recarrega abans, però tens menys casc.",
      apply: p => { p.dashMaxCd = 1.2; p.maxHp = Math.round(p.maxHp * 0.8); p.hp = p.maxHp; } },
    { name: "Doble combustible", hint: "Dispares més de pressa i les onades porten més enemics.",
      apply: p => { p.fireRate *= 1.25; }, spawnRate: 0.81 }
  ];
  function dayInfo(date = new Date()) {
    const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
    return { day, rule: DAILY_RULES[day % DAILY_RULES.length] };
  }
  let selectedGameplay = "arcade";
  let freeMission = "quick";
  let selectedMission = "arcade";
  let mission = MISSIONS.arcade;
  let formation = 0, arcadeHeading = 1, arcadeDiveIn = 0;
  const isArcade = () => mission === MISSIONS.arcade;
  const arcadeY = () => Math.max(24, H - (touchActive ? Math.min(108, Math.max(96, H * .20)) : Math.min(72, Math.max(49, H * .145))));
  let runDay = null;
  let runRule = null;
  let dailyRefreshDay = null;
  const campaignStops = Array.from({length:LEVELS_PER_REGION}, (_,i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "campaign-stop";
    button.append(document.createElement("span"), document.createElement("small"));
    button.addEventListener("click", () => {
      const n = campaignPage * LEVELS_PER_REGION + i + 1;
      if (mode !== "menu" || n > frontier()) return;
      selectedLevel = n;
      A.click();
      refreshCampaignRoute();
      refreshHangar();
    });
    $("campaign-stops").append(button);
    return button;
  });
  function refreshCampaignRoute() {
    $("campaign-route").hidden = selectedGameplay !== "arcade";
    $("campaign-name").textContent = REGIONS[campaignPage].name;
    $("campaign-page").textContent = `Sector ${campaignPage + 1} de ${REGIONS.length}`;
    $("campaign-progress").textContent = `${campaignCleared} / ${FINAL_LEVEL} superats`;
    $("campaign-prev").disabled = campaignPage === 0;
    $("campaign-next").disabled = campaignPage === REGIONS.length - 1;
    campaignStops.forEach((b,i) => {
      const n = campaignPage * LEVELS_PER_REGION + i + 1;
      const done = n <= campaignCleared;
      b.disabled = n > frontier();
      b.classList.toggle("done", done);
      b.setAttribute("aria-pressed", String(n === selectedLevel));
      b.classList.toggle("boss-stop", isBossLevel(n));
      b.setAttribute("aria-label", `Nivell ${n}, ${b.disabled ? "bloquejat" : done ? "superat" : "disponible"}${isBossLevel(n) ? ", boss" : ""}`);
      b.firstChild.textContent = n;
      b.lastChild.textContent = done ? "✓" : isBossLevel(n) ? "BOSS" : b.disabled ? "🔒" : "▶";
    });
    const inPage = regionIndex(selectedLevel) === campaignPage;
    const note = campaignPage > regionIndex(frontier())
      ? `Sector bloquejat. Supera el nivell ${campaignPage * LEVELS_PER_REGION} per arribar-hi.`
      : inPage ? `Nivell ${selectedLevel} seleccionat · ${selectedLevel <= campaignCleared ? "repetible" : "següent repte"}`
      : `Tens seleccionat el nivell ${selectedLevel}, en un altre sector.`;
    $("campaign-level-note").textContent = note;
    $("campaign-briefing").textContent = inPage ? routeBeat(selectedLevel)
      : "Els bosses marquen el final de cada sector.";
    $("campaign-save-note").hidden = !campaignSaveFailed;
    $("campaign-save-note").textContent = "Progrés disponible ara, però el navegador no l’ha pogut desar.";
  }
  for (const [id,delta] of [["campaign-prev",-1],["campaign-next",1]]) {
    $(id).addEventListener("click", () => {
      if (mode !== "menu") return;
      campaignPage = Math.max(0, Math.min(REGIONS.length - 1, campaignPage + delta));
      refreshCampaignRoute();
    });
  }
  function refreshMissionMenu() {
    const { day, rule } = dayInfo();
    dailyRefreshDay = day;
    const dailyBest = stats.daily?.day === day ? stats.daily.score : 0;
    const hints = {
      arcade: "Segueix la balisa de Ressò. Cada sector té quatre missions amb esquadrons i un cinquè nivell amb boss. Cada nivell dura uns tres minuts.",
      quick: "Tres onades curtes i el boss final. Ideal per a una partida ràpida.",
      classic: "Cinc onades i el boss final. El recorregut original de NOVA.",
      sectors: "La flota Ressò ha quedat atrapada darrere un cementiri de naus. Obre-li pas abans que arribi el Devorador. Rècord: " + (stats.sectorBest ?? 0).toLocaleString("ca-ES") + ".",
      daily: `${rule.name} · ${rule.hint} Rècord d’avui: ${dailyBest.toLocaleString("ca-ES")}.`
    };
    document.querySelectorAll("[data-gameplay]").forEach(b =>
      b.setAttribute("aria-pressed", String(b.dataset.gameplay === selectedGameplay)));
    $("free-missions").hidden = selectedGameplay === "arcade";
    refreshCampaignRoute();
    const arcade = selectedGameplay === "arcade";
    document.querySelector(".keyboard-note").textContent = arcade
      ? "← → o A/D per moure’t · Dispar automàtic · Espai: Impuls · E: EMP"
      : "WASD o fletxes per moure’t · Espai per esquivar · E per activar l’EMP";
    document.querySelector(".touch-note").textContent = arcade
      ? "Toca o arrossega: la nau segueix el dit horitzontalment. Dispara sola."
      : "Arrossega en qualsevol punt lliure per moure’t. La nau dispara sola. Prem Impuls per esquivar.";
    document.querySelectorAll("[data-mission]").forEach(b =>
      b.setAttribute("aria-pressed", String(b.dataset.mission === selectedMission)));
    $("mission-note").textContent = hints[selectedMission];
    const daily = selectedMission === "daily";
    document.querySelectorAll("[data-difficulty]").forEach(b => {
      b.disabled = daily;
      b.setAttribute("aria-pressed", String(b.dataset.difficulty === (daily ? "normal" : selectedDifficulty)));
    });
    $("difficulty-note").textContent = daily ? "El repte diari sempre es juga en Normal." : DIFFICULTIES[selectedDifficulty].note;
  }

  function refreshMenuStats() {
    const daily = selectedMission === "daily";
    const key = daily ? "normal" : selectedDifficulty;
    const best = daily
      ? (stats.daily?.day === dayInfo().day ? earnedNumber(stats.daily.score) : 0)
      : key !== "normal" || selectedMission === "arcade" ? earnedNumber(fleet.records[key][selectedMission])
      : selectedMission === "sectors" ? earnedNumber(stats.sectorBest) : earnedNumber(stats.bestScore);
    $("stat-best").textContent = best.toLocaleString("ca-ES");
    $("stat-best-title").textContent = daily ? "Rècord diari" : "Rècord · " + DIFFICULTIES[key].name;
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
    },
    llamp: {
      name: "Llamp", color: "#e9cafe", stroke: "#d8a2ff", core: "#a7ffff",
      maxHp: 86, speed: 335, fireRate: 4.1, damage: 16, multiShot: 1,
      drones: 0, shieldMax: 0, empUnlocked: false, magnet: 120, arcLvl: 1, dashCd: 1.7
    },
    ariet: {
      name: "Ariet", color: "#f7ba87", stroke: "#ff914c", core: "#ffe196",
      maxHp: 120, speed: 272, fireRate: 3.2, damage: 19, multiShot: 1,
      drones: 0, shieldMax: 0, empUnlocked: false, magnet: 118, missileLvl: 2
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

  const COMBAT_UPGRADES = new Set(["multi","pierce","drone","missile","arc","firerate","damage","speedShot","emp"]);
  const SPECIALTY_TWIN = {falco:"multi",vespera:"drone",bastio:"shield",llamp:"arc",ariet:"missile"};
  const UPGRADE_BALANCE = {
    damage: {desc:"+17% de dany per tret.", apply:p => {p.damage = Math.round(p.damage * 1.17);}},
    firerate: {desc:"+16% de cadència de foc.", apply:p => {p.fireRate *= 1.16;}},
    speedShot: {desc:"+20% de velocitat i +2,5 px de radi: és més fàcil encertar.", apply:p => {
      p.projSpeed *= 1.20; p.projRadius += 2.5;
    }},
    pierce: {desc:"Travessa +1 enemic i fa +10% de dany al boss.", apply:p => {p.pierce++;}},
    hull: {desc:"+22 de vida màxima i recuperes 28 de vida.", apply:p => {
      p.maxHp += 22; p.hp = Math.min(p.maxHp, p.hp + 28);
    }},
    engine: {desc:"+12% de velocitat i −22% de recàrrega de l’Impuls.", apply:p => {
      p.speed *= 1.12; p.dashMaxCd = Math.max(.85, p.dashMaxCd * .78);
    }},
    magnet: {desc:"+30% de radi de cristalls i atrau els objectes especials propers.", apply:p => {
      p.magnet *= 1.30; p.pickupMagnet += 42;
    }}
  };

  const SPECIALTIES = {
    falco: { name: "Canons sincronitzats", desc: "+1 tret al ventall i +9% de cadència.", role: "Ràfegues", icon: "multi", max: 3,
      apply: p => {p.multiShot++; p.fireRate *= 1.09;} },
    vespera: { name: "Esquadró Vespera", desc: "+1 dron i +12% de cadència dels drons.", role: "Drons orbitals", icon: "drone", max: 3,
      apply: p => {p.drones++; p.droneRate *= 1.12;} },
    bastio: { name: "Blindatge regeneratiu", desc: "+30 d’escut i +3 punts per segon de regeneració.", role: "Escut i EMP", icon: "shield", max: 3,
      apply: p => {p.shieldMax += 30; p.shield = p.shieldMax; p.shieldRegen += 3;} },
    llamp: { name: "Cadena voltaica", desc: "+1 salt de llamp i +25 px de radi entre enemics.", role: "Llamp en cadena", icon: "arc", max: 3,
      apply: p => {p.arcLvl++; p.arcRange += 25;} },
    ariet: { name: "Tubs de setge", desc: "Més potència i +1 míssil cada dos nivells.", role: "Míssils guiats", icon: "missile", max: 3,
      apply: p => {p.missileLvl++;} }
  };
  for (const spec of Object.values(SPECIALTIES)) Object.assign(spec, { id: "specialty", rarity: "epica" });
  // An upgrade absent from a ship's list can never appear, even in infinite mode.
  const availableByShip = {
    falco: { multi: 3, pierce: 3, drone: 1, missile: 1, arc: 0, firerate: 5, shield: 1 },
    vespera: { multi: 1, pierce: 2, drone: 3, missile: 0, arc: 0, firerate: 4, engine: 4 },
    bastio: { multi: 1, pierce: 1, drone: 0, missile: 1, arc: 0, hull: 6, shield: 3, emp: 4, engine: 2 },
    llamp: { multi: 1, drone: 0, missile: 0, arc: 3, engine: 4, emp: 1 },
    ariet: { multi: 1, drone: 0, missile: 3, arc: 0, damage: 5, engine: 2 }
  };
  function shipUpgrades(id) {
    return [SPECIALTIES[id], ...UPGRADES.map(u => ({
      ...u, max: availableByShip[id][u.id] ?? Math.min(u.max, 2)
    })).filter(u => u.max > 0)];
  }

  function buildHangar() {
    const grid = $("fleet-grid");
    for (const [id, ship] of Object.entries(SHIPS)) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ship-card";
      button.dataset.ship = id;
      button.innerHTML = (window.NovaArt?.shipSVG(id) ?? "") +
        `<strong>${ship.name}</strong><small>${SPECIALTIES[id].role}</small><span class="ship-state"></span>`;
      button.addEventListener("click", () => {
        A.unlock();
        A.click();
        inspectedShipId = id;
        if (fleet.owned.includes(id)) selectedShipId = id;
        $("fleet-note").textContent = fleet.owned.includes(id) ? "" : "Guanya crèdits completant onades i derrotant enemics.";
        refreshHangar();
      });
      grid.append(button);
    }
    refreshHangar();
  }
  function refreshHangar() {
    const id = inspectedShipId;
    const owned = fleet.owned.includes(id);
    const price = shipPrices[id];
    const f = SPECIALTIES[id];
    $("fleet-credits").textContent = fleet.credits.toLocaleString("ca-ES") + " crèdits";
    $("ship-detail").textContent = SHIPS[id].name + " · " + f.name + ": " + f.desc;
    const buy = $("btn-buy-ship");
    buy.hidden = owned;
    buy.disabled = !owned && fleet.credits < price;
    buy.textContent = owned ? "" : `Comprar ${SHIPS[id].name} · ${price} crèdits`;
    const play = $("btn-play");
    play.disabled = !owned;
    play.textContent = owned ? selectedMission === "arcade"
      ? `Jugar nivell ${selectedLevel} · ${SHIPS[id].name}` : "Jugar amb " + SHIPS[id].name : "Nau bloquejada";
    for (const card of $("fleet-grid").querySelectorAll(".ship-card")) {
      const own = fleet.owned.includes(card.dataset.ship);
      card.classList.toggle("active", card.dataset.ship === id);
      card.classList.toggle("ship-locked", !own);
      card.setAttribute("aria-pressed", String(card.dataset.ship === id));
      card.querySelector(".ship-state").textContent = own ? (card.dataset.ship === selectedShipId ? "Equipada" : "Disponible") : shipPrices[card.dataset.ship] + " cr.";
    }
  }
  $("btn-buy-ship").addEventListener("click", () => {
    const id = inspectedShipId, price = shipPrices[id];
    if (mode !== "menu" || !price || fleet.owned.includes(id) || fleet.credits < price) return;
    fleet.credits -= price;
    fleet.owned.push(id);
    if (!saveFleet()) {
      fleet.credits += price;
      fleet.owned.pop();
      $("fleet-note").textContent = "El navegador no ha pogut desar la compra.";
      return;
    }
    selectedShipId = id;
    A.click();
    refreshHangar();
    $("fleet-note").textContent = SHIPS[id].name + " comprada i equipada.";
  });

  // --- ESTAT DEL CANVAS I ESCALA ---
  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = 1;
  let hudTick = 0;
  const spaceBackdrop = document.createElement("canvas");

  function resize() {
    const oldW = W, oldH = H;
    W = window.innerWidth;
    H = window.innerHeight;
    const pixelBudget = 2400000;
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(pixelBudget / Math.max(1, W * H)));
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintBackdrop();
    if (player && (oldW !== W || oldH !== H)) {
      player.x = Math.min(W - 24, Math.max(24, player.x * W / Math.max(1, oldW)));
      player.y = isArcade() ? arcadeY() : Math.min(H - 24, Math.max(24, player.y * H / Math.max(1, oldH)));
      clearInput();
    }
  }
  window.addEventListener("resize", resize);

  const isTouchDevice = () =>
    window.matchMedia("(pointer: coarse)").matches ||
    window.matchMedia("(any-pointer: coarse)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let touchActive = isTouchDevice();
  let hand = "right";
  try { if (localStorage.getItem("nova_controls_hand") === "left") hand = "left"; } catch {}
  const handButtons = [...document.querySelectorAll("[data-hand-toggle]")];
  function syncControls() {
    if (touchActive) autoAim = true;
    document.body.classList.toggle("nova-touch", touchActive);
    touchActions.classList.toggle("hidden", !touchActive);
    document.body.classList.toggle("actions-left", hand === "left");
    handButtons.forEach(b => {
      b.hidden = !touchActive;
      b.textContent = hand === "right" ? "Botons a la dreta · Canvia" : "Botons a l’esquerra · Canvia";
    });
  }
  handButtons.forEach(b => b.addEventListener("click", () => {
    hand = hand === "right" ? "left" : "right";
    try { localStorage.setItem("nova_controls_hand", hand); } catch {}
    syncControls();
  }));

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
  const COMBO_WINDOW = 4;
  let combo = 0, comboTime = 0, bestCombo = 0;
  let rerolls = 1;
  let victoryTimer = 0;
  let creditedKills = 0;
  let upgradeChoices = [], upgradesTaken = 0;
  let score = 0;
  let kills = 0;
  let spawnTimer = 0;
  let hitStop = 0;
  let shake = 0;
  let bannerTimer = 0;
  let bossDefeatedOnce = false, lastRunVictory = false, finalSquad = null;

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
  let touchTargetX = null;
  const laneX = x => Math.max(24, Math.min(W - 24, x));
  function aimTouch(x) {
    const target = laneX(x);
    if (Math.abs(target - player.x) > 3) arcadeHeading = Math.sign(target - player.x);
    touchTargetX = target;
  }

  window.addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
      if (mode === "playing") e.preventDefault();
    }
    if (e.repeat && !["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) return;
    if (k === " " && e.target instanceof HTMLButtonElement && mode !== "playing") return;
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
        if (!touchActive) { touchActive = true; syncControls(); }
        touchMoveId = e.pointerId;
        if (isArcade()) aimTouch(e.clientX);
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
    if (isArcade()) { aimTouch(e.clientX); return; }
    const dx = joyCurr.x - joyOrigin.x;
    const dy = joyCurr.y - joyOrigin.y;
    const maxR = 42;
    const dist = Math.hypot(dx, dy);
    if (dist > 5) {
      const mag = Math.min(1, (dist - 5) / (maxR - 5));
      // Floating thumbstick: after a long swipe, a short reversal moves immediately.
      if (dist > maxR) joyOrigin = { x: joyCurr.x - dx / dist * maxR, y: joyCurr.y - dy / dist * maxR };
      joyVec = { x: (dx / dist) * mag, y: (dy / dist) * mag };
    } else {
      joyVec = { x: 0, y: 0 };
    }
  });

  function releaseTouch(e) {
    if (e.pointerId !== touchMoveId) return;
    touchMoveId = null;
    // A quick tap still sets a destination; a cancelled gesture must not.
    if (e.type !== "pointerup") { touchTargetX = null; if (isArcade() && player.dashTime <= 0) player.vx = 0; }
    joyVec = { x: 0, y: 0 };
  }
  canvas.addEventListener("pointerup", releaseTouch);
  canvas.addEventListener("pointercancel", releaseTouch);
  canvas.addEventListener("lostpointercapture", releaseTouch);
  function clearInput() {
    keys.clear();
    const id = touchMoveId;
    touchMoveId = null;
    touchTargetX = null;
    joyVec = { x: 0, y: 0 };
    if (id !== null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }
  function suspendRun() {
    clearInput();
    if (mode === "playing") togglePause();
  }
  window.addEventListener("blur", suspendRun);
  window.addEventListener("pagehide", suspendRun);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) suspendRun();
    else if (mode === "menu" && dailyRefreshDay !== dayInfo().day) refreshMissionMenu();
  });
  resize();
  syncControls();

  // --- CREACIÓ DE LA PARTIDA ---
  function createPlayer(shipId) {
    const s = SHIPS[shipId] || SHIPS.falco;
    return {
      shipId,
      color: s.color,
      stroke: s.stroke,
      core: s.core,
      x: W / 2,
      y: isArcade() ? arcadeY() : H * 0.62,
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
      droneRate: 1,
      shieldRegen: 9,
      missileLvl: s.missileLvl || 0,
      missileTimer: 1.5,
      arcLvl: s.arcLvl || 0,
      arcRange: 180,
      arcTimer: 1.8,
      magnet: s.magnet,
      pickupMagnet: 0,
      lvl: 1,
      xp: 0,
      xpNext: 45,
      invuln: 0,
      dashCd: 0,
      dashMaxCd: s.dashCd || 2.0,
      dashTime: 0,
      dashDir: { x: 0, y: -1 },
      empLvl: s.empUnlocked ? 1 : 0,
      empCd: 0,
      empMaxCd: 11,
      overcharge: 0,
      hitFlash: 0
    };
  }

  function startGame(shipId = selectedShipId, level = selectedLevel) {
    if (!fleet.owned.includes(shipId) || (mode === "menu" && !fleet.owned.includes(inspectedShipId))) return;
    if (selectedMission === "arcade" && (!Number.isInteger(level) || level < 1 || level > frontier())) return;
    runLevel = selectedMission === "arcade" ? level : 1;
    A.unlock();
    A.click();
    selectedShipId = shipId;
    mission = MISSIONS[selectedMission];
    runDifficulty = selectedMission === "daily" ? "normal" : selectedDifficulty;
    const today = selectedMission === "daily" ? dayInfo() : null;
    runDay = today?.day ?? null;
    runRule = today?.rule ?? null;
    player = createPlayer(shipId);
    runRule?.apply(player);
    if (runDay === null) player.xpNext = isArcade() ? 72 : mission === MISSIONS.quick ? 47 : 58;
    if (selectedMission !== "classic") player.invuln = 0.9;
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
    waveTimer = mission.duration;
    endless = false;
    bossDefeatedOnce = false;
    lastRunVictory = false;
    finalSquad = null;
    runTime = 0;
    score = 0;
    kills = 0;
    combo = comboTime = bestCombo = victoryTimer = creditedKills = 0;
    rerolls = 1;
    upgradesTaken = 0;
    upgradeChoices = [];
    hudTick = 0;
    spawnTimer = 0.5;
    formation = 0;
    arcadeDiveIn = 4.4;
    arcadeDiveSide = runLevel % 2 === 0;
    arcadeHeading = 1;
    shake = 0;
    hitStop = 0;
    clearInput();

    mode = "playing";
    sectorGoals = 0;
    creditedBounty = 0;
    resetMeteors();
    resetSector();
    if (isArcade()) showArcadeStory();
    startScreen.classList.add("hidden");
    levelupScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    endScreen.classList.add("hidden");
    bossHud.classList.add("hidden");
    hud.classList.remove("hidden");
    hud.setAttribute("aria-hidden", "false");
    btnAim.hidden = isArcade();
    $("move-keys").textContent = isArcade() ? "← →" : "WASD";
    syncControls();

    showBanner(sector?.hint || (isArcade() ? `NIVELL ${runLevel} · ${currentRegion().name.toLocaleUpperCase("ca-ES")}` : runRule ? runRule.name.toLocaleUpperCase("ca-ES") : "ONADA 1 · INICI"), 2.4);
    updateHud();
  }

  function showBanner(text, dur = 1.9) {
    bannerEl.textContent = text;
    bannerEl.classList.remove("hidden");
    bannerTimer = dur;
  }

  function togglePause() {
    if (mode === "playing") {
      clearInput();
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
    clearInput();
    mode = "menu";
    radio.hidden = true;
    hud.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    endScreen.classList.add("hidden");
    levelupScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
    refreshMenuStats();
    refreshMissionMenu();
    refreshHangar();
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
    if (isArcade()) {
      dx = Math.sign(dx) || arcadeHeading;
      if ((player.x < 34 && dx < 0) || (player.x > W - 34 && dx > 0)) dx = -dx;
      dy = 0;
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
    const w = endless ? wave + 2 : isArcade() && wave > 5 ? 5 + (wave - 5) * .55 : wave;
    const levelScale = isArcade() ? 1 + (narrowArcade() ? .0105 : .0065) * (runLevel - 1) : 1;
    return Math.round(base * (1 + (w - 1) * 0.28) * (runRule?.enemyHp ?? 1) * difficulty().hp * levelScale);
  }

  function spawnEnemy(type) {
    const pos = isArcade() ? { x: W / 2, y: -44 } : randomEdgePos();
    const first = enemies.length;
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
    if (isArcade()) {
      for (let i = first; i < enemies.length; i++) {
        const e = enemies[i], j = i - first;
        e.entryX = W / 2 + (enemies.length - first > 1 ? (j - 1.5) * 28 : 0);
        e.x = e.entryX;
        e.y = -44 - j * 20;
        e.pathPhase = formation * 1.7;
        e.pathAge = 0;
        e.apex = .16 + (formation % 3) * .075;
        if (type !== "cruiser") e.hp = e.maxHp = Math.ceil(e.hp * .86);
      }
    }
  }

  function spawnArcadeFormation(resolution = false) {
    const n = formation++;
    const config = arcadeWave();
    const mirror = (n + runLevel - 1) % 2 !== 0;
    const direction = mirror ? 1 : -1;
    const escort = Boolean(boss);
    const line = escort ? ["scout","scout","scout"] : [...config.line];
    if (wave === 1 && ((runDifficulty === "hard" && n >= 1) || (runDifficulty === "normal" && n >= 2))) line[2] = "shooter";
    const count = line.length;
    const packetOffset = n % 2 === 0 ? 0 : .065;
    for (let i = 0; i < count; i++) {
      let type = line[i];
      if (rangedShip(type) && activeGunners().length >= config.guns) type = "scout";
      const u = i / (count - 1);
      const nX = ((mirror ? 1 - u : u) - .5) * (escort ? .42 : .70);
      const shape = config.shape;
      const shapeY = shape === "wedge" ? 1 - Math.abs(2 * u - 1)
        : shape === "arch" ? Math.abs(2 * u - 1)
        : shape === "sweep" ? u
        : shape === "steps" ? (i % 3) / 2
        : shape === "double" ? (i % 2 ? .88 : .16)
        : shape === "flanks" ? (Math.abs(u - .5) >= .31 ? .80 : u === .5 ? 0 : .38)
        : i % 2 ? .14 : .90;
      spawnEnemy(type);
      const e = enemies[enemies.length - 1];
      e.finalSquad = resolution;
      e.entryX = W * (.5 + nX);
      e.x = W * (.5 + direction * .56);
      e.y = -60;
      e.formation = {
        group:n, stage:wave, x:.5 + nX,
        y:(escort ? .41 : .18 + shapeY * .13) + packetOffset,
        side:direction, age:-i * .17, approach:rangedShip(type) ? 2.75 : 1.65,
        state:"enter", turn:0, diveFromX:0, diveFromY:0, diveToX:0, speedY:0
      };
      if (rangedShip(type)) e.formation.y += type === "cruiser" ? .105 : .065;
      if (["pincer","flanks"].includes(shape) && i >= count / 2) {
        e.formation.side = -direction;
        e.x = W * (.5 - direction * .56);
      }
    }
  }

  function orderArcadeDive(dt) {
    arcadeDiveIn -= dt;
    if (arcadeDiveIn > 0) return;
    const delay = arcadeWave().dive * Math.sqrt(difficulty().spawn);
    const limit = wave >= 4 ? 2 : 1;
    const active = enemies.filter(e => !e.dead && ["warn","dive"].includes(e.formation?.state)).length;
    const options = enemies.filter(e => !e.dead && !e.finalSquad && !rangedShip(e.type) && e.formation?.state === "hold" && e.formation.stage === wave);
    if (!options.length || active >= limit) { arcadeDiveIn = .25; return; }
    options.sort((a,b) => a.formation.group - b.formation.group ||
      (arcadeDiveSide ? a.x - b.x : b.x - a.x));
    arcadeDiveSide = !arcadeDiveSide;
    const e = options[0];
    e.formation.state = "warn";
    e.formation.turn = .52;
    arcadeDiveIn = delay;
  }

  let arcadeDiveSide = false;
  function updateFormationShip(e, dt) {
    const f = e.formation;
    f.age += dt;
    const dockX = Math.min(W - e.r - 3, Math.max(e.r + 3, f.x * W));
    const dockY = Math.min(Math.max(57, arcadeY() - 98), Math.max(50, arcadeY() * f.y));
    if (f.state === "retreat") {
      e.fireCue = 0;
      e.y -= 175 * dt;
      e.x += 35 * f.side * dt;
      return;
    }
    if (f.state === "enter") {
      if (f.age <= 0) return;
      const t = Math.min(1, f.age / f.approach);
      const z = t * t * (3 - 2 * t);
      const from = W * (.5 + f.side * .56);
      e.x = from + (dockX - from) * z + f.side * Math.min(80, W * .105) * Math.sin(Math.PI * t);
      e.y = -60 + (dockY + 60) * z + Math.min(115, arcadeY() * .15) * Math.sin(Math.PI * t);
      if (t >= 1) f.state = "hold";
      return;
    }
    if (f.state === "dive") {
      f.turn += dt;
      const t = Math.min(1, f.turn / f.speedY);
      e.x = f.diveFromX + (f.diveToX - f.diveFromX) * t + f.side * Math.min(58, W * .12) * Math.sin(Math.PI * t);
      e.y = f.diveFromY + (H + e.r + 22 - f.diveFromY) * t;
      return;
    }
    const sway = Math.sin(runTime * (wave > 3 ? 1.75 : 1.32) + f.group * .65) * Math.min(22, W * .055);
    const rowBob = Math.sin(runTime * 2 + f.group) * 3.5;
    e.x = Math.min(W - e.r - 3, Math.max(e.r + 3, dockX + sway));
    e.y = dockY + rowBob;
    if (f.state === "warn") {
      f.turn -= dt;
      e.fireCue = .38 + .62 * (1 - Math.max(0, f.turn / .52));
      if (f.turn <= 0) {
        f.state = "dive";
        f.turn = 0;
        f.diveFromX = e.x;
        f.diveFromY = e.y;
        f.diveToX = Math.min(W - 27, Math.max(27, player.x + (wave >= 3 ? f.side * 32 : 0)));
        f.speedY = Math.max(.84, (H - e.y) / (178 + wave * 15));
        e.fireCue = 0;
      }
    } else if (rangedShip(e.type) && tickEnemyGun(e, dt)) {
      e.fireCd = e.type === "cruiser" ? 2.7 : 2.15;
      const aim = Math.atan2(e.x - player.x, Math.max(60, player.y - e.y));
      const focus = Math.max(-1.06, Math.min(1.06, aim));
      const fan = runDifficulty === "easy" ? [-.36, 0, .36] : [focus - .27, focus, focus + .27];
      arcadeVolley(e, e.type === "cruiser" ? fan : [focus], 205, e.type === "cruiser" ? 16 : 12, "#e879f9");
    }
  }

  function arcadeVolley(e, angles, speed, dmg, color) {
    for (const offset of angles) {
      enemyBullets.push({ x: e.x, y: e.y + e.r * .6,
        vx: -Math.sin(offset) * speed, vy: Math.cos(offset) * speed, r: 6, dmg, color,
        life: 1 + H / (speed * .6) });
    }
  }

  function updateArcadeEnemy(e, dt) {
    if (e.formation) { updateFormationShip(e, dt); return; }
    e.pathAge += dt;
    const r = e.r + 9;
    const sway = e.type === "scout" ? 36 : 18;
    e.x = Math.min(W - r, Math.max(r, e.entryX + Math.sin(e.pathAge * 1.8) * sway));
    if (rangedShip(e.type)) {
      // The gunners keep a firing line above the player. They don't dive
      // towards the bottom, even if a fight with them lasts several waves.
      const ceiling = Math.max(52, arcadeY() - 96);
      const holdY = Math.min(ceiling, Math.max(58, arcadeY() * (e.type === "cruiser" ? .48 : .39)));
      const approach = Math.min(105, e.speed * .42 + H * .044);
      e.y = Math.min(holdY, e.y + approach * dt);
      if (e.y < (narrowArcade() ? holdY * .64 : holdY - .1)) { e.fireCue = 0; return; }
      if (tickEnemyGun(e, dt)) {
        e.fireCd = e.type === "cruiser" ? 2.7 : 2.15;
        const aim = Math.atan2(e.x - player.x, Math.max(60, player.y - e.y));
        const focus = Math.max(-1.06, Math.min(1.06, aim));
        const fan = !narrowArcade() || runDifficulty === "easy" ? [-.36, 0, .36] : [focus - .27, focus, focus + .27];
        arcadeVolley(e, e.type === "cruiser" ? fan : [narrowArcade() ? focus : aim], 205, e.type === "cruiser" ? 16 : 12, "#e879f9");
      }
      return;
    }
    if (e.type === "rock") e.rot += e.rotSpeed * dt;
    // A formation passes through once; it never pursues the player along the floor.
    e.y += dt * Math.min(195, e.speed * .68 + H * .075);
  }

  function updateArcadeBoss(b, dt) {
    const holdY = Math.max(60, Math.min(160, arcadeY() * .28));
    if (b.y < holdY - 5) { b.y += Math.min(115 * dt, holdY - b.y); return; }
    b.y += (holdY - b.y) * Math.min(1, dt * 2);
    const targetX = W / 2 + Math.sin(runTime * (narrowArcade() ? .90 : .95)) * Math.min(W * .29, narrowArcade() ? 170 : 250);
    b.x += (targetX - b.x) * Math.min(1, dt * 3);
    b.timer -= dt;
    const preparesGap = narrowArcade() && runDifficulty !== "easy" && (b.phase + 1) % 3 === 1;
    if (preparesGap && b.timer < .59 && !b.safeGap) {
      b.gapSide = !b.gapSide;
      b.safeGap = b.gapSide ? .29 : .71;
    }
    b.fireCue = 1 - Math.min(1, Math.max(0, b.timer) / .36);
    if (b.timer > 0) return;
    b.fireCue = 0;
    b.phase = (b.phase + 1) % 3;
    const aim = Math.atan2(b.x - player.x, Math.max(60, player.y - b.y));
    if (b.phase === 0) arcadeVolley(b, [aim - .19, aim + .19], 245, 16, "#ff5c5c");
    else if (b.phase === 1 && b.safeGap) {
      const gap = W * b.safeGap;
      const dy = Math.max(48, arcadeY() - b.y - b.r * .6);
      const lanes = [.08,.20,.32,.44,.56,.68,.80,.92].map(x => W * x);
      const angles = lanes.filter(x => Math.abs(x - gap) > W * .17).map(x => Math.atan2(b.x - x, dy));
      arcadeVolley(b, angles, 218, 15, "#fbbf24");
      b.safeGap = null;
    } else if (b.phase === 1) arcadeVolley(b, [-.62, -.31, 0, .31, .62], 193, 15, "#fbbf24");
    else {
      arcadeVolley(b, [-.45, 0, .45], 275, 17, "#e879f9");
    }
    b.timer = (b.hp < b.maxHp * .42 ? 1.38 : 2.05) * bossInterval();
  }

  function beginFinalSquad() {
    finalSquad = {at:runTime, packets:0};
    showBanner("ÚLTIM ESQUADRÓ", 2);
    showRadio(["RESSÒ · ÚLTIMA ONADA","Resisteix fins que es retiri la patrulla, o destrueix-la per avançar abans."]);
  }
  function tickFinalSquad() {
    const elapsed = runTime - finalSquad.at;
    if ((finalSquad.packets === 0 && elapsed >= .65) ||
        (finalSquad.packets === 1 && elapsed >= 8.3)) {
      spawnArcadeFormation(true);
      finalSquad.packets++;
    }
    const clear = finalSquad.packets === 2 && elapsed >= 12 && !enemies.some(e => !e.dead && e.finalSquad);
    if (clear || elapsed >= 32) {
      if (!clear) {
        for (const e of enemies) if (!e.dead && e.finalSquad) e.formation.state = "retreat";
        showBanner("CORREDOR OBERT", 1.3);
      }
      enemyBullets.length = 0;
      victoryTimer = .48;
    }
  }

  function spawnBoss() {
    const mult = endless ? 1 + (wave - mission.waves) * 0.45 : 1;
    const levelScale = isArcade() ? 1 + (narrowArcade() ? .015 : .010) * (runLevel - 1) : 1;
    const hp = Math.round(mission.bossHp * mult * difficulty().hp * levelScale);
    boss = {
      type: "boss", isBoss: true, arrivedAt: runTime,
      x: W / 2, y: -90, vx: 0, vy: 0, r: 48,
      hp, maxHp: hp, speed: 78,
      phase: 0, timer: isArcade() ? 1.6 * bossInterval() : 1.6, spiralAngle: 0,
      chargeState: "idle", chargeTarget: { x: W / 2, y: H / 2 }, chargeTimer: 0,
      score: 1500, xp: 180, dmg: 32, color: "#ef4444", flash: 0
    };
    enemies.push(boss);
    bossHud.classList.remove("hidden");
    const name = isArcade() && !endless ? CAMPAIGN_BOSSES[regionIndex(runLevel)] : "Devorador d’Estrelles";
    $("boss-name").textContent = name.toLocaleUpperCase("ca-ES");
    showBanner("⚠ BOSS · " + name.toLocaleUpperCase("ca-ES"), 2.8);
    if (isArcade() && !endless) showRadio(["RESSÒ · CONTACTE", `${name} ens barra el pas. ${runLevel === FINAL_LEVEL ? "Derrota el boss i torna a casa." : "Derrota el boss per obrir el següent sector."}`]);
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
      combo = comboTime > 0 ? combo + 1 : 1;
      comboTime = COMBO_WINDOW;
      bestCombo = Math.max(bestCombo, combo);
      const bonus = 1 + Math.min(4, Math.floor(combo / 4)) * 0.25;
      score += Math.round(e.score * bonus);
      if (combo === 4 || combo === 8 || combo === 12 || combo === 16) {
        floatText(e.x, e.y - 20, `RATXA ×${bonus}`, "#c4b5fd");
      }
      if (e.elite) {
        if (e.sectorHunter && sector?.type === "hunter") sectorReward(e.x, e.y, "OBJECTIU +300", 300);
        score += 250;
        floatText(e.x, e.y - 24, "+250 · ELIT", "#fbbf24");
        pickups.push({ x: Math.max(20, Math.min(W - 20, e.x)), y: Math.max(20, Math.min(H - 20, e.y)),
          kind: player.hp < player.maxHp * 0.6 ? "heal" : "overcharge", life: 15, bob: 0 });
      }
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
          victoryTimer = 0.48;
          enemyBullets.length = 0;
        } else {
          showBanner("BOSS DERROTAT! +1500", 2.2);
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
    if (!player || player.invuln > 0 || victoryTimer > 0 || mode !== "playing") return;
    combo = comboTime = 0;
    player.invuln = 0.62;
    player.hitFlash = 0.2;
    player.shieldDelay = 4.2;
    shake = Math.max(shake, 10);
    A.playerHit();

    let rem = Math.max(1, Math.round(amount * difficulty().damage));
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

  function gainXp(amount, fromCrystal = false) {
    // Denser waves should make survival harder, not hand out extra levels.
    const narrowAdjust = Math.max(.60, Math.min(1, .60 + (W - 390) / 1230));
    const multiplier = isArcade() && fromCrystal
      ? {easy:.90, normal:.80, hard:.66}[runDifficulty] * (endless ? 1 : narrowAdjust) : 1;
    player.xp += Math.max(1, Math.round(amount * multiplier));
    score += Math.round(amount * 0.5);
    while (player.xp >= player.xpNext) {
      player.xp -= player.xpNext;
      player.lvl += 1;
      const oldCurve = 45 + player.lvl * 22 + Math.pow(player.lvl, 1.45) * 4;
      const longArcade = isArcade() && !endless ? (player.lvl <= 2 ? 1.53 : 1.82) : 1.28;
      player.xpNext = Math.round(oldCurve * (runDay === null ? longArcade : 1));
      pendingLevelUps += 1;
    }
    if (pendingLevelUps > 0 && mode === "playing" && victoryTimer <= 0) openLevelUp();
  }

  // --- SELECCIÓ DE MILLORES ---
  function openLevelUp(reroll = false) {
    clearInput();
    mode = "levelup";
    if (!reroll) {
      pendingLevelUps -= 1;
      A.levelUp();
    }
    $("levelup-lvl").textContent = String(player.lvl - pendingLevelUps);

    const available = shipUpgrades(player.shipId).filter(u => (upgradeCounts[u.id] || 0) < u.max)
      .map(u => runDay === null && UPGRADE_BALANCE[u.id] ? {...u, ...UPGRADE_BALANCE[u.id]} : u);
    const pool = reroll ? available.filter(u => !upgradeChoices.includes(u.id)) : [...available];
    const chosen = [];
    const signature = pool.findIndex(u => u.id === "specialty");
    if (signature >= 0 && (runDay !== null || upgradesTaken % 2 === 0)) chosen.push(pool.splice(signature, 1)[0]);
    if (runDay === null) {
      // Different choices, not three closely related damage bonuses.
      const randomFrom = predicate => {
        const eligible = pool.map((u,i) => predicate(u.id) ? i : -1).filter(i => i >= 0);
        if (eligible.length) chosen.push(pool.splice(eligible[Math.floor(Math.random() * eligible.length)], 1)[0]);
      };
      randomFrom(id => COMBAT_UPGRADES.has(id) && (chosen[0]?.id !== "specialty" || id !== SPECIALTY_TWIN[player.shipId]));
      randomFrom(id => !COMBAT_UPGRADES.has(id) && id !== "specialty" && (chosen[0]?.id !== "specialty" || id !== SPECIALTY_TWIN[player.shipId]));
    }
    while (chosen.length < 3 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      chosen.push(pool.splice(idx, 1)[0]);
    }
    if (chosen.length === 0) {
      // Fallback: cura + dany
      player.hp = Math.min(player.maxHp, player.hp + 35);

      levelupScreen.classList.add("hidden");
      if (pendingLevelUps > 0) openLevelUp();
      else mode = "playing";
      return;
    }

    upgradeChoices = chosen.map(u => u.id);
    $("btn-reroll").disabled = rerolls <= 0 || available.length - chosen.length < 3;
    $("btn-reroll").textContent = rerolls ? "Canviar les opcions · 1 cop per partida" : "Ja has canviat les opcions";
    upgradeGrid.innerHTML = "";
    chosen.forEach((u, i) => {
      const curr = upgradeCounts[u.id] || 0;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `upgrade-card rarity-${u.rarity}`;
      const rarityName = u.id === "specialty" ? "Especialitat de nau" : u.rarity === "epica" ? "Èpica" : u.rarity === "rara" ? "Rara" : "Comú";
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
        if (mode !== "levelup" || btn.parentElement !== upgradeGrid) return;
        u.apply(player);
        upgradeCounts[u.id] = curr + 1;
        upgradesTaken++;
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
    if (isArcade()) {
      for (const e of enemies) {
        if (!e.dead && e.formation && e.formation.state !== "dive") e.formation.state = "retreat";
      }
      arcadeDiveIn = 3.25;
      spawnTimer = .7;
    }
    wave += 1;
    waveTimer = mission.duration;
    resetSector();
    if (wave === mission.waves && !endless) {
      if (isArcade() && !isBossLevel(runLevel)) beginFinalSquad();
      else spawnBoss();
    } else if (endless && wave % 4 === 0) {
      spawnBoss();
    } else {
      const eliteWave = !isArcade() && !sector && wave >= 3 && wave % 2 === 1;
      showBanner(sector?.hint || (eliteWave ? `ONADA ${wave} · ENEMIC D’ELIT`
        : `ONADA ${wave}${endless ? " · INFINIT" : ` / ${mission.waves}`}`), 2.2);
      if (eliteWave) {
        spawnEnemy("cruiser");
        const elite = enemies[enemies.length - 1];
        elite.elite = true;
        elite.color = "#facc15";
        elite.hp = elite.maxHp = Math.round(elite.hp * 1.12);
      }
      // Petita cura de respir en canviar d'onada
      const routeRepair = isArcade() && !endless && !narrowArcade() && runDifficulty === "normal"
        ? Math.floor((runLevel - 1) / 5) : 0;
      player.hp = Math.min(player.maxHp, player.hp + difficulty().repair + routeRepair);
    }
  }

  // --- FINAL DE PARTIDA ---
  function endRun(victory) {
    if (mode === "ended") return;
    clearInput();
    mode = "ended";
    lastRunVictory = victory;
    if (isArcade() && victory && !endless) completeArcadeLevel();
    const dailyBest = stats.daily?.day === runDay ? stats.daily.score : 0;
    const sectorRun = mission === MISSIONS.sectors;
    const story = $("end-story");
    story.hidden = !(sectorRun || isArcade()) || endless;
    story.textContent = victory
      ? "Ressò a NOVA: Tota la flota ha passat. Ens has obert camí."
      : "Ressò a NOVA: Hem perdut el senyal. La flota continua atrapada.";
    if (isArcade() && !endless) story.textContent = !victory
      ? "Ressò: hem perdut el senyal de NOVA. Pots repetir el nivell."
      : runLevel === FINAL_LEVEL ? "Ressò: les tres naus són a casa. Gràcies, NOVA."
      : isBossLevel(runLevel) ? `Ressò: corredor obert. Rumb a ${REGIONS[regionIndex(runLevel + 1)].name}.`
      : "Ressò: tenim pas. Seguim cap a la següent balisa.";
    radio.hidden = true;
    const missionId = Object.keys(MISSIONS).find(id => MISSIONS[id] === mission);
    let isNewRecord;
    if (runDifficulty === "normal" && !isArcade()) {
      isNewRecord = score > (sectorRun ? earnedNumber(stats.sectorBest) : runDay === null || endless ? stats.bestScore : dailyBest);
      if (sectorRun) stats.sectorBest = Math.max(score, earnedNumber(stats.sectorBest));
      if (runDay !== null && !endless) stats.daily = { day: runDay, score: Math.max(score, dailyBest) };
      if (!sectorRun) stats.bestScore = Math.max(stats.bestScore, score);
    } else {
      const shelf = fleet.records[runDifficulty];
      const best = earnedNumber(shelf[missionId]);
      isNewRecord = score > best;
      shelf[missionId] = Math.max(score, best);
    }

    const cleared = Math.max(0, wave - 1) + Number(victory);
    const total = Math.floor((cleared * 18 + kills * 1.35 + (bossDefeatedOnce || (victory && !isArcade()) ? 75 : 0)) * difficulty().bounty);
    const earn = Math.max(0, total - creditedBounty);
    creditedBounty += earn;
    fleet.credits = Math.min(Number.MAX_SAFE_INTEGER, fleet.credits + earn);
    const fleetSaved = saveFleet();
    $("end-credits").textContent = (earn ? "+" + earn + " crèdits · " : "") + fleet.credits.toLocaleString("ca-ES") +
      (fleetSaved ? " a l’hangar" : " · no s’han pogut desar");
    stats.bestWave = Math.max(stats.bestWave, wave);
    stats.totalKills += kills - creditedKills;
    creditedKills = kills;
    if (!endless) stats.totalRuns += 1;
    if (victory) stats.bossWins += 1;
    saveStats(stats);

    $("end-eyebrow").textContent = victory ? "VICTÒRIA TOTAL" : "MISSIÓ ACABADA";
    $("end-title").textContent = victory
      ? isArcade() ? runLevel === FINAL_LEVEL ? "Campanya completada!" : isBossLevel(runLevel) ? "Boss derrotat!" : "Nivell superat!" : "Devorador derrotat!"
      : "Nau destruïda";
    $("end-new-record").classList.toggle("hidden", !isNewRecord);
    $("end-score").textContent = score.toLocaleString("ca-ES");
    $("end-wave").textContent = String(wave);
    $("end-kills").textContent = String(kills);
    $("end-time").textContent = fmtTime(runTime);
    $("end-extra").textContent = `${isArcade() ? `Nivell ${runLevel} · ${currentRegion().name}` : "Vol lliure · " + (mission === MISSIONS.classic ? "Onades" : mission.name)} · ${difficulty().name} · Millor ratxa: ${bestCombo} ${bestCombo === 1 ? "baixa" : "baixes"}${mission === MISSIONS.sectors ? " · Objectius: " + sectorGoals + "/2" : ""}`;
    const next = $("btn-next-level");
    next.classList.toggle("hidden", !(victory && isArcade() && !endless && runLevel < FINAL_LEVEL));
    next.textContent = `Següent: nivell ${runLevel + 1}`;
    $("btn-endless").classList.toggle("hidden", !victory || (isArcade() && runLevel < FINAL_LEVEL));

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
    if (player.fireTimer <= 0 && (isArcade() || enemies.length > 0 || !autoAim)) {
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
          life: isArcade() ? Math.max(1.6, (H + 100) / (player.projSpeed * .85)) : 1.6,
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
        player.droneFireTimer = 0.62 / player.droneRate;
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
        const n = Math.min(player.shipId === "ariet" ? 5 : 3, Math.ceil(player.missileLvl / 2));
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
        const reach = isArcade() ? Math.max(390, arcadeY() * .76) + 35 * player.arcLvl : 320;
        const first = nearestEnemy(player.x, player.y, reach);
        if (first) {
          const visited = new Set([first]);
          const chain = [{ x: player.x, y: player.y }, { x: first.x, y: first.y }];
          const arcDmg = player.damage * (0.95 + player.arcLvl * 0.28);
          damageEnemy(first, arcDmg, "#c084fc");
          let curr = first;
          const jumps = 1 + player.arcLvl;
          for (let j = 0; j < jumps; j++) {
            let nxt = null, bestD = player.arcRange;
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
    if (victoryTimer > 0) {
      victoryTimer = Math.max(0, victoryTimer - dt);
      shake = Math.max(0, shake - dt * 45);
      updateParticles(dt);
      if (victoryTimer === 0) endRun(true);
      return;
    }
    comboTime = Math.max(0, comboTime - dt);
    if (!comboTime) combo = 0;

    runTime += dt;
    shake = Math.max(0, shake - dt * 28);
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) bannerEl.classList.add("hidden");
    }

    // Temporitzador d'onada
    if (!boss && !finalSquad) {
      waveTimer -= dt;
      if (waveTimer <= 0) advanceWave();
    }

    if (isArcade()) orderArcadeDive(dt);

    // Spawn d'enemics
    if (finalSquad) tickFinalSquad();
    if (victoryTimer > 0) return;
    spawnTimer -= dt;
    if (spawnTimer <= 0 && !finalSquad) {
      // A lengthy boss duel should not keep restocking its escorts forever.
      const cap = boss ? (isArcade() && runTime - boss.arrivedAt > 32 ? 0 : 8)
        : isArcade() ? Math.min(23, 9 + wave * 3) : Math.min(34, 10 + wave * 4);
      if (enemies.length < cap) {
        const rateBase = Math.max(0.45, 1.38 - wave * 0.12);
        spawnTimer = (isArcade() ? (boss ? 4.3 : arcadeWave().interval) : boss ? 2.2 : rateBase) * (runRule?.spawnRate ?? 1) * difficulty().spawn;
        const r = Math.random();
        if (isArcade()) {
          spawnArcadeFormation();
          if (!boss && !endless && wave >= 3 && formation % 3 === 0) {
            spawnEnemy("rock");
            const rock = enemies[enemies.length - 1];
            rock.entryX = W * (formation % 2 ? .36 : .64);
            rock.x = rock.entryX;
          }
        } else if (wave === 1) {
          spawnEnemy(r < 0.72 ? "scout" : "rock");
        } else if (wave === 2) {
          spawnEnemy(r < 0.48 ? "scout" : r < 0.76 ? "rock" : runDay === null && r > .88 ? "shooter" : "swarm");
        } else if (wave === 3 && !boss) {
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
      else player.shield = Math.min(player.shieldMax, player.shield + dt * player.shieldRegen);
    }

    if (player.dashTime > 0) {
      player.dashTime -= dt;
      player.vx = player.dashDir.x * player.speed * 3.1;
      player.vy = player.dashDir.y * player.speed * 3.1;
      if (!reduceMotion.matches) afterimages.push({ x: player.x, y: player.y, angle: player.angle, life: 0.2 });
    } else if (isArcade() && touchTargetX !== null) {
      // Absolute position, not a velocity joystick. Bound each step so a
      // distant tap does not warp through an enemy or a projectile.
      const distance = touchTargetX - player.x;
      const limit = Math.min(20, player.speed * 4.2 * dt);
      const step = Math.sign(distance) * Math.min(limit, Math.abs(distance));
      player.vx = dt ? step / dt : 0;
      player.vy = 0;
      if (touchMoveId === null && Math.abs(distance) < .001) touchTargetX = null;
    } else {
      let mx = 0, my = 0;
      if (joyVec.x || joyVec.y) { mx = joyVec.x; my = joyVec.y; }
      else {
        if (keys.has("w") || keys.has("arrowup")) my -= 1;
        if (keys.has("s") || keys.has("arrowdown")) my += 1;
        if (keys.has("a") || keys.has("arrowleft")) mx -= 1;
        if (keys.has("d") || keys.has("arrowright")) mx += 1;
        if (isArcade()) my = 0;
        const len = Math.hypot(mx, my);
        if (len > 1) { mx /= len; my /= len; }
      }
      if (isArcade()) { my = 0; if (mx) arcadeHeading = Math.sign(mx); }
      const targetVx = mx * player.speed;
      const targetVy = my * player.speed;
      player.vx += (targetVx - player.vx) * Math.min(1, dt * 14);
      player.vy += (targetVy - player.vy) * Math.min(1, dt * 14);
    }

    player.x = Math.max(24, Math.min(W - 24, player.x + player.vx * dt));
    if (isArcade()) { player.y = arcadeY(); player.vy = 0; }
    else player.y = Math.max(24, Math.min(H - 24, player.y + player.vy * dt));

    if (radioTimer > 0) {
      radioTimer -= dt;
      if (radioTimer <= 0) radio.hidden = true;
    }
    updateMeteors(dt);
    if (mode !== "playing") return;
    updateSector(dt);
    if (mode !== "playing") return;

    // Angle d'apunt
    if (isArcade()) player.angle = -Math.PI / 2;
    else if (autoAim) {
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
          const bossBonus = e.isBoss && b.kind === "laser" && runDay === null ? 1 + .10 * player.pierce : 1;
          damageEnemy(e, b.dmg * bossBonus, b.color);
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
        if (mode !== "playing") return;
      }
    }

    // Enemics i boss final
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.dead) { enemies.splice(i, 1); continue; }
      e.flash = Math.max(0, e.flash - dt);

      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;

      const motionDt = dt * (runRule?.enemySpeed ?? 1);
      if (isArcade()) {
        if (e.isBoss) updateArcadeBoss(e, dt);
        else updateArcadeEnemy(e, dt);
        if (e.y > H + e.r + 8 || (e.formation?.state === "retreat" && e.y < -75)) {
          enemies.splice(i, 1); continue;
        }
      } else if (e.isBoss) {
        updateBoss(e, dt, dx, dy, dist);
      } else if (e.type === "shooter") {
        if (dist > 250) { e.x += (dx / dist) * e.speed * motionDt; e.y += (dy / dist) * e.speed * motionDt; }
        else if (dist < 160) { e.x -= (dx / dist) * e.speed * 0.7 * motionDt; e.y -= (dy / dist) * e.speed * 0.7 * motionDt; }
        if (tickEnemyGun(e, dt)) {
          e.fireCd = Math.max(1.5, 2.6 - wave * 0.12);
          const a = Math.atan2(dy, dx);
          enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, r: 6, dmg: 14, color: "#e879f9", life: 4 });
        }
      } else if (e.type === "cruiser") {
        e.x += (dx / dist) * e.speed * motionDt;
        e.y += (dy / dist) * e.speed * motionDt;
        if (tickEnemyGun(e, dt)) {
          e.fireCd = 2.6;
          for (let k = -1; k <= 1; k++) {
            const a = Math.atan2(dy, dx) + k * 0.28;
            enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 7, dmg: 18, color: "#fbbf24", life: 4 });
          }
        }
      } else {
        e.x += (dx / dist) * e.speed * motionDt;
        e.y += (dy / dist) * e.speed * motionDt;
        if (e.type === "rock") e.rot += e.rotSpeed * dt;
      }

      if (Math.hypot(e.x - player.x, e.y - player.y) < e.r + player.radius - 4) {
        damagePlayer(e.dmg);
        if (mode !== "playing") return;
      }
    }

    // Cristalls XP
    for (let i = gems.length - 1; i >= 0; i--) {
      const g = gems[i];
      if (isArcade()) g.y = Math.min(player.y, g.y + 240 * dt);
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
        gainXp(g.val, true);
        gems.splice(i, 1);
        if (mode !== "playing") return;
      }
    }

    // Pickups especials
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.life -= dt;
      p.bob += dt * 4;
      if (isArcade()) p.y = Math.min(player.y, p.y + 215 * dt);
      if (p.life <= 0) { pickups.splice(i, 1); continue; }
      const d = Math.hypot(player.x - p.x, player.y - p.y);
      if (player.pickupMagnet && d < player.pickupMagnet + player.radius + 22 && d > 1) {
        const pull = Math.min(d, 325 * dt);
        p.x += (player.x - p.x) / d * pull;
        p.y += (player.y - p.y) / d * pull;
      }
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
    updateParticles(dt);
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

    hudTick -= dt;
    if (hudTick <= 0) { hudTick = 1 / 12; updateHud(); }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.94; p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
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

    const interval = bossInterval();
    b.timer -= dt / interval;
    b.fireCue = 1 - Math.min(1, Math.max(0, b.timer * interval) / .36);
    if (b.timer <= 0) {
      b.fireCue = 0;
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
    $("combo-pill").classList.toggle("hidden", combo < 2);
    const multiplier = 1 + Math.min(4, Math.floor(combo / 4)) * 0.25;
    $("combo-text").textContent = `${combo} en ratxa · ×${multiplier.toLocaleString("ca-ES")}`;
    $("combo-time").style.transform = `scaleX(${comboTime / COMBO_WINDOW})`;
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
    waveText.textContent = endless ? `ONADA ${wave} · INF` : isArcade() ? `N${runLevel} · ${wave}/${mission.waves}` : `ONADA ${wave} / ${mission.waves}`;
    waveTimerEl.textContent = boss ? "BOSS!" : finalSquad ? fmtTime(Math.ceil(Math.max(0, 32 - (runTime - finalSquad.at)))) : fmtTime(Math.ceil(waveTimer));
    waveProgress.style.transform = "scaleX(" + (boss ? Math.max(0, boss.hp / boss.maxHp) : Math.max(0, finalSquad ? 1 - (runTime - finalSquad.at) / 32 : waveTimer / mission.duration)) + ")";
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
    $("emp-hint-status").textContent = player.empLvl > 0 ? "EMP" : "EMP (bloq.)";

    btnDash.style.setProperty("--charge", String(1 - player.dashCd / player.dashMaxCd));
    btnDash.classList.toggle("cooldown", player.dashCd > 0);
    btnDash.setAttribute("aria-disabled", String(player.dashCd > 0));
    btnEmp.hidden = player.empLvl <= 0;
    btnEmp.setAttribute("aria-disabled", String(player.empLvl <= 0 || player.empCd > 0));
    dashCdText.textContent = player.dashCd > 0 ? `${player.dashCd.toFixed(1)}s` : "";
    btnEmp.classList.toggle("cooldown", player.empLvl <= 0 || player.empCd > 0);
    empCdText.textContent = player.empLvl <= 0 ? "BLOQ" : player.empCd > 0 ? `${player.empCd.toFixed(1)}s` : "";
  }

  // --- DIBUIX ---
  function paintBackdrop() {
    spaceBackdrop.width = Math.floor((W + 40) * Math.min(1, dpr));
    spaceBackdrop.height = Math.floor((H + 40) * Math.min(1, dpr));
    const bgCtx = spaceBackdrop.getContext("2d", { alpha: false });
    bgCtx.setTransform(spaceBackdrop.width / (W + 40), 0, 0, spaceBackdrop.height / (H + 40),
      20 * spaceBackdrop.width / (W + 40), 20 * spaceBackdrop.height / (H + 40));
    // Fons espacial + nebuloses
    const bg = bgCtx.createRadialGradient(W * 0.5, H * 0.38, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
    bg.addColorStop(0, "#141a38");
    bg.addColorStop(0.55, "#090d20");
    bg.addColorStop(1, "#04060f");
    bgCtx.fillStyle = bg;
    bgCtx.fillRect(-20, -20, W + 40, H + 40);

    const neb1 = bgCtx.createRadialGradient(W * 0.78, H * 0.22, 10, W * 0.78, H * 0.22, Math.max(W, H) * 0.35);
    neb1.addColorStop(0, "rgba(255, 107, 74, .11)");
    neb1.addColorStop(1, "rgba(255, 107, 74, 0)");
    bgCtx.fillStyle = neb1;
    bgCtx.fillRect(0, 0, W, H);

    const neb2 = bgCtx.createRadialGradient(W * 0.2, H * 0.75, 10, W * 0.2, H * 0.75, Math.max(W, H) * 0.38);
    neb2.addColorStop(0, "rgba(56, 189, 248, .1)");
    neb2.addColorStop(1, "rgba(56, 189, 248, 0)");
    bgCtx.fillStyle = neb2;
    bgCtx.fillRect(0, 0, W, H);

  }

  // Distant wrecks are scenery only. Timed independently of gameplay RNG.
  const wrecks = [
    [.09,.27,.11,-.38,0], [.83,.41,.13,.8,1], [.21,.66,.08,.28,2],
    [.76,.77,.16,-.52,0], [.49,.52,.064,1.3,1], [.92,.18,.06,-1.2,2]
  ];
  const hulls = [
    [[-54,-6],[-39,-17],[-12,-18],[-18,-35],[-5,-38],[16,-17],[29,-18],[21,-7],[39,-12],[56,-5],[38,11],[4,13],[-12,26],[-27,24],[-20,12],[-49,9]],
    [[-54,-9],[-21,-19],[-6,-15],[13,-22],[33,-15],[49,-2],[27,10],[4,8],[-15,18],[-43,12]],
    [[-46,-9],[-19,-26],[4,-23],[20,-10],[49,0],[32,11],[8,23],[-8,16],[-34,15]]
  ];
  function drawWreckField() {
    const t = reduceMotion.matches ? 0 : runTime;
    const horizon = Math.min(W, H);
    ctx.save();
    for (const [x,y,size,angle,kind] of wrecks) {
      ctx.save();
      const p = horizon * size / 65;
      ctx.translate(W*x + 7*Math.sin(t*.12+y*9), H*y + 5*Math.sin(t*.16+x*8));
      ctx.rotate(angle + .08*Math.sin(t*.07+x*8));
      ctx.scale(p,p);
      ctx.beginPath();
      hulls[kind].forEach(([a,b],i) => i ? ctx.lineTo(a,b) : ctx.moveTo(a,b));
      ctx.closePath();
      ctx.fillStyle = ["#202a40","#262a3b","#212b43"][kind];
      ctx.fill();
      ctx.strokeStyle = "#3e4c65";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = "#131a2c";
      ctx.fillRect(-39,-5,37,8);
      ctx.fillRect(8,-7,14,7);
      ctx.strokeStyle = "#4b4552";
      ctx.beginPath();
      ctx.moveTo(-44,-6); ctx.lineTo(-26,-12); ctx.lineTo(-10,-13);
      ctx.moveTo(6,5); ctx.lineTo(24,7); ctx.lineTo(42,0);
      ctx.stroke();
      ctx.fillStyle = "#644c48";
      ctx.fillRect(-32,-2,4,2);
      ctx.fillRect(-23,-2,4,2);
      ctx.fillStyle = "#2d384e";
      ctx.fillRect(49,12,8,4);
      ctx.fillRect(57,21,3,3);
      ctx.restore();
    }
    ctx.restore();
  }

  function render() {
    ctx.save();
    if (!reduceMotion.matches && shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    ctx.drawImage(spaceBackdrop, -20, -20, W + 40, H + 40);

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
    if (mode !== "menu" && isArcade()) {
      // A low-opacity sector tint: the hostile shot palette stays untouched.
      ctx.fillStyle = `rgba(${currentRegion().tone.join(",")},.065)`;
      ctx.fillRect(0, 0, W, H);
    }

    if (mission === MISSIONS.sectors && wave === 1 && !endless && mode !== "menu") drawWreckField();
    drawSectors();
    if (mode !== "menu") drawMeteors();
    if (isArcade() && mode !== "menu") {
      const y = arcadeY();
      ctx.save();
      const glow = ctx.createLinearGradient(0, y - 25, 0, y + 25);
      glow.addColorStop(0, "rgba(57,188,234,0)");
      glow.addColorStop(.5, "rgba(57,188,234,.09)");
      glow.addColorStop(1, "rgba(57,188,234,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(18, y - 25, W - 36, 50);
      ctx.strokeStyle = "rgba(125,211,252,.18)";
      ctx.setLineDash([6, 9]);
      ctx.beginPath();
      ctx.moveTo(20, y + 22);
      ctx.lineTo(W - 20, y + 22);
      ctx.stroke();
      if (boss?.safeGap) {
        const x = boss.safeGap * W;
        const span = W * .115;
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(110,235,235,.16)";
        ctx.fillRect(x - span, y - 16, span * 2, 35);
        ctx.strokeStyle = "#94fcff";
        ctx.lineWidth = 2;
        ctx.strokeRect(x - span, y - 16, span * 2, 35);
      }
      ctx.restore();
    }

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

    // Telègraf del boss final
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
      NovaArt.drawShip(ctx, player.shipId, runTime, { dash: true, thrust: 1 });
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

    // Danger is drawn over sparks and friendly shots, without a screen flash.
    for (const eb of enemyBullets) drawHostileShot(eb);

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
    if (!isArcade() && touchMoveId !== null && mode === "playing") {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, .48)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(joyOrigin.x, joyOrigin.y, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 200, 58, .55)";
      ctx.beginPath();
      ctx.arc(joyOrigin.x + joyVec.x * 32, joyOrigin.y + joyVec.y * 32, 16, 0, Math.PI * 2);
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

    if (!reduceMotion.matches && p.invuln > 0 && Math.floor(p.invuln * 18) % 2 === 0 && p.dashTime <= 0) {
      ctx.globalAlpha = 0.65;
    }
    NovaArt.drawShip(ctx, p.shipId, reduceMotion.matches ? 0 : runTime, {
      dash: p.dashTime > 0, flash: p.hitFlash > 0,
      thrust: Math.min(1, Math.hypot(p.vx, p.vy) / p.speed), steady: reduceMotion.matches
    });
    ctx.restore();
  }

  function drawHostileShot(eb) {
    const r = eb.r;
    ctx.save();
    ctx.translate(eb.x, eb.y);
    ctx.rotate(Math.atan2(eb.vy, eb.vx));
    // Pale-edged pink diamonds contrast with the player's long yellow beams
    // and the small angular XP crystals. The trail is decorative.
    ctx.fillStyle = "rgba(255,60,130,.26)";
    ctx.beginPath();
    ctx.moveTo(-2.5 * r, 0);
    ctx.lineTo(-.5 * r, -.48 * r);
    ctx.lineTo(-.5 * r, .48 * r);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r + 1, 0);
    ctx.lineTo(0, -.92 * r);
    ctx.lineTo(-r - 1, 0);
    ctx.lineTo(0, .92 * r);
    ctx.closePath();
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#230a1d";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#ff397f";
    ctx.fill();
    ctx.strokeStyle = "#ffe0ed";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#fff4fa";
    ctx.beginPath();
    ctx.arc(.15 * r, 0, .30 * r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFireCue(e) {
    if (!e.fireCue || (e.isBoss && e.chargeState !== "idle")) return;
    const a = isArcade() ? Math.PI / 2 : Math.atan2(player.y - e.y, player.x - e.x);
    const focus = e.fireCue;
    ctx.save();
    ctx.translate(e.x + Math.cos(a) * e.r * .65, e.y + Math.sin(a) * e.r * .65);
    const reach = 12 + (e.isBoss ? 10 : 4) * (1 - focus);
    ctx.globalAlpha = .45 + focus * .55;
    ctx.strokeStyle = "#ff5a9c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, reach, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#fff1f6";
    ctx.strokeStyle = "#460f2d";
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const t = reduceMotion.matches ? 0 : runTime;
    const type = e.isBoss ? "boss" : e.type;
    if (type === "rock") ctx.rotate(e.rot);
    else if (type === "boss") ctx.rotate(Math.sin(t * .8) * .12);
    else if (isArcade()) ctx.rotate(Math.PI);
    else if (player) ctx.rotate(Math.atan2(player.y - e.y, player.x - e.x) + Math.PI / 2);
    NovaArt.drawEnemy(ctx, type, t, {radius: e.r, flash: e.flash > 0, elite: e.elite});
    ctx.restore();
    drawFireCue(e);
    if (e.elite) {
      ctx.fillStyle = "#fef3c7";
      ctx.font = "800 10px system-ui,sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ELIT", e.x, e.y - e.r - 14);
    }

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
  buildHangar();
  document.querySelectorAll("[data-gameplay]").forEach(b => b.addEventListener("click", () => {
    selectedGameplay = b.dataset.gameplay;
    selectedMission = selectedGameplay === "arcade" ? "arcade" : freeMission;
    A.click();
    refreshMissionMenu();
    refreshMenuStats();
    refreshHangar();
  }));
  document.querySelectorAll("[data-mission]").forEach(b => b.addEventListener("click", () => {
    if (selectedGameplay !== "free") return;
    selectedMission = freeMission = b.dataset.mission;
    A.click();
    refreshMissionMenu();
    refreshMenuStats();
  }));
  document.querySelectorAll("[data-difficulty]").forEach(b => b.addEventListener("click", () => {
    if (selectedMission === "daily" || b.disabled) return;
    selectedDifficulty = b.dataset.difficulty;
    A.click();
    refreshMissionMenu();
    refreshMenuStats();
  }));
  $("btn-reroll").addEventListener("click", () => {
    if (mode !== "levelup" || rerolls <= 0 || $("btn-reroll").disabled) return;
    rerolls -= 1;
    openLevelUp(true);
  });
  $("btn-play").addEventListener("click", () => startGame(selectedShipId));
  $("btn-next-level").addEventListener("click", () => {
    if (mode !== "ended" || !isArcade() || !lastRunVictory || endless || runLevel >= FINAL_LEVEL || runLevel + 1 > frontier()) return;
    selectedLevel = runLevel + 1;
    campaignPage = regionIndex(selectedLevel);
    startGame(selectedShipId, selectedLevel);
  });
  $("btn-retry").addEventListener("click", () => startGame(selectedShipId, runLevel));
  $("btn-restart-pause").addEventListener("click", () => startGame(selectedShipId, runLevel));
  $("btn-resume").addEventListener("click", togglePause);
  $("btn-pause").addEventListener("click", togglePause);
  $("btn-home-pause").addEventListener("click", goHome);
  $("btn-home-end").addEventListener("click", goHome);

  $("btn-endless").addEventListener("click", () => {
    endless = true;
    finalSquad = null;
    endScreen.classList.add("hidden");
    mode = "playing";
    player.hp = player.maxHp;
    if (pendingLevelUps > 0) openLevelUp();
    advanceWave();
    updateHud();
  });

  btnAim.addEventListener("click", () => {
    if (isArcade()) return;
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

  for (const [btn, action] of [[btnDash, triggerDash], [btnEmp, triggerEmp]]) {
    btn.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      action();
      updateHud();
    });
    btn.addEventListener("click", e => {
      if (e.detail === 0) { action(); updateHud(); }
    });
  }

  refreshMenuStats();
  refreshMissionMenu();
  refreshMuteButtons();
  requestAnimationFrame(loop);
})();
