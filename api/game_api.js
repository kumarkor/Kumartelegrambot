// ============================================================================
// ⚡ FILE: api/game_api.js — TURBO ANTI-HACK MINI APP + PVP 1v1 ENGINE v2
// Endpoint: https://kumartelegrambot.vercel.app/api/game_api
// Games (9 Total — All Server-Verified & Live ON/OFF Toggleable):
// Solo: aviator, mines, chicken, color, slots, plinko, dice_slider
// PvP 1v1: pvp_ox (Tic-Tac-Toe), pvp_dice (2-Dice Battle)
// ============================================================================

const PRIMARY_FIREBASE_URL = "https://kumarkorapp-default-rtdb.asia-southeast1.firebasedatabase.app";
const MASTER_ADMIN = "7335163273";

const DEFAULT_ENABLED_GAMES = {
  aviator: true,
  mines: true,
  chicken: true,
  color: true,
  slots: true,
  plinko: true,
  dice_slider: true,
  pvp_ox: true,
  pvp_dice: true
};

const CHICKEN_MULTS = [1.0, 1.28, 1.7, 2.35, 3.4, 5.2, 8.8];
const PLINKO_MULTS = [8.0, 3.0, 1.5, 0.7, 0.3, 0.7, 1.5, 3.0, 8.0];
const SLOT_SYMBOLS = ["🍒", "🍋", "🔔", "💎", "7️⃣"];

function toArr(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v.filter((x) => x !== undefined && x !== null);
  if (typeof v === "object") return Object.values(v).filter((x) => x !== undefined && x !== null);
  return [];
}

function normalizeOxBoard(board) {
  const out = ["", "", "", "", "", "", "", "", ""];
  if (!board) return out;
  for (let i = 0; i < 9; i++) {
    const v = board[i] !== undefined ? board[i] : board[String(i)];
    if (v === "X" || v === "O") out[i] = v;
  }
  return out;
}

function checkOxWin(board) {
  const b = normalizeOxBoard(board);
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  for (const [a, x, c] of lines) {
    if (b[a] && b[a] === b[x] && b[a] === b[c]) return b[a];
  }
  if (b.every((c) => c !== "")) return "DRAW";
  return "";
}

function numOrDef(v, d) {
  const n = Number(v);
  return v !== undefined && v !== null && v !== "" && !isNaN(n) ? n : d;
}

function formatIstShort(ms) {
  const d = new Date(Number(ms || Date.now()) + 5.5 * 60 * 60 * 1000);
  let h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${String(h).padStart(2, "0")}:${m} ${ap}`;
}

function addHist(p, text) {
  const arr = toArr(p.history);
  arr.unshift(`[${formatIstShort(Date.now())}] ${text}`);
  p.history = arr.slice(0, 25);
}

function isOwnerUser(b, uid) {
  const s = String(uid);
  const ow = String(b.owner || b.adminId || MASTER_ADMIN);
  return s === ow || s === MASTER_ADMIN;
}

function calcMinesMultiplier(openedCount, bombCount) {
  if (openedCount <= 0) return 1.0;
  let prob = 1.0;
  for (let i = 0; i < openedCount; i++) {
    prob *= (25 - bombCount - i) / (25 - i);
  }
  return Number(Math.max(1.05, 0.96 / prob).toFixed(2));
}

// FASTER, THRILLING AVIATOR FORMULA (Synced 1:1 with Client!)
function aviatorMultAt(elapsedMs) {
  const secs = Math.max(0, elapsedMs / 1000);
  return Number(Math.exp(0.24 * secs).toFixed(2));
}

async function fb(path, method = "GET", data = null) {
  try {
    const clean = String(path).replace(/^\/+|\/+$/g, "");
    const opts = { method, headers: { "Content-Type": "application/json" } };
    if (data !== null && method !== "GET" && method !== "DELETE") opts.body = JSON.stringify(data);
    const r = await fetch(`${PRIMARY_FIREBASE_URL}/${clean}.json`, opts);
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  }
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method === "GET") return res.status(200).json({ ok: true, engine: "Neon Game + PvP API v2 Online" });

  let body = {};
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  } catch (e) {
    return res.status(200).json({ ok: false, error: "Invalid JSON" });
  }

  const botId = String(body.botId || "").replace(/\D/g, "");
  const uid = String(body.uid || "").replace(/\D/g, "");
  const action = String(body.action || "").trim();

  if (!botId || !uid) {
    return res.status(200).json({ ok: false, locked: true, error: "Open this Game Mini App from your Telegram Bot!" });
  }

  const basePath = `kumar_cloud/bots/${botId}`;
  const [b, rawP] = await Promise.all([
    fb(`${basePath}/botConfig`, "GET"),
    fb(`${basePath}/playersMap/${uid}`, "GET")
  ]);

  if (!b || !b.token) {
    return res.status(200).json({ ok: false, locked: true, error: "Bot not found in cloud!" });
  }

  const isOwner = isOwnerUser(b, uid);
  const p = rawP || {
    id: uid,
    name: String(body.userName || "Player"),
    balance: 0,
    totalWon: 0,
    totalLost: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    verified: false,
    banned: false,
    history: []
  };
  p.balance = numOrDef(p.balance, 0);
  p.history = toArr(p.history);
  if (body.userName && (!p.name || p.name === "Player")) p.name = String(body.userName).slice(0, 24);

  if (b.maintenance && !isOwner) {
    return res.status(200).json({ ok: false, locked: true, error: "🛠️ Arcade is under maintenance!" });
  }
  if (p.banned && !isOwner) {
    return res.status(200).json({ ok: false, locked: true, error: "🚫 Your account is banned." });
  }
  if (b.deviceVerifyEnabled !== false && !isOwner && !p.verified) {
    return res.status(200).json({ ok: false, locked: true, error: "🛡️ Device not verified! Complete Device Verification Mini App in Telegram first." });
  }

  const enabledGames = { ...DEFAULT_ENABLED_GAMES, ...(b.enabledGames || {}) };
  const minBet = numOrDef(b.minBet, 5);
  const maxBet = numOrDef(b.maxBet, 5000);
  const winRatePct = numOrDef(b.winRatePct, 45);

  function checkPlayable(gameKey, rawBet) {
    if (!enabledGames[gameKey]) return { ok: false, error: "🔴 This game is currently turned OFF by Admin." };
    const bet = Number(parseFloat(rawBet).toFixed(2));
    if (isNaN(bet) || bet < minBet || bet > maxBet) return { ok: false, error: `Allowed bet: ₹${minBet} – ₹${maxBet}` };
    if (p.balance < bet) return { ok: false, error: `Insufficient balance (₹${p.balance}). Top up in Telegram Bot!` };
    return { ok: true, bet };
  }

  // ---- 1. INIT APP + LEADERBOARD + RECENT WINNERS ----
  if (action === "init") {
    const allP = (await fb(`${basePath}/playersMap`, "GET")) || {};
    const topPlayers = Object.values(allP)
      .filter((u) => u && numOrDef(u.balance, 0) > 0)
      .sort((a, x) => numOrDef(x.balance, 0) - numOrDef(a.balance, 0))
      .slice(0, 10)
      .map((u) => ({ name: u.name || "Player", balance: numOrDef(u.balance, 0), wins: numOrDef(u.gamesWon, 0) }));

    return res.status(200).json({
      ok: true,
      isOwner,
      brandTitle: b.brandTitle || "NEON ARCADE PRO",
      botUsername: b.username || "",
      player: {
        id: p.id,
        name: p.name || "Player",
        balance: p.balance,
        totalWon: numOrDef(p.totalWon, 0),
        gamesWon: numOrDef(p.gamesWon, 0),
        gamesPlayed: numOrDef(p.gamesPlayed, 0),
        history: p.history.slice(0, 15)
      },
      config: { enabledGames, minBet, maxBet, winRatePct },
      topPlayers
    });
  }

  // ---- 2. ADMIN LIVE CONTROLS (TOGGLE ALL 9 GAMES ON/OFF!) ----
  if (action === "admin_toggle_game") {
    if (!isOwner) return res.status(200).json({ ok: false, error: "Owner only!" });
    const gKey = String(body.game || "");
    if (!(gKey in DEFAULT_ENABLED_GAMES)) return res.status(200).json({ ok: false, error: "Invalid game!" });
    enabledGames[gKey] = !enabledGames[gKey];
    b.enabledGames = enabledGames;
    await fb(`${basePath}/botConfig`, "PUT", b);
    return res.status(200).json({ ok: true, enabledGames });
  }

  if (action === "admin_save_settings") {
    if (!isOwner) return res.status(200).json({ ok: false, error: "Owner only!" });
    b.minBet = Math.max(1, parseFloat(body.minBet) || minBet);
    b.maxBet = Math.max(b.minBet, parseFloat(body.maxBet) || maxBet);
    b.winRatePct = Math.min(75, Math.max(15, parseFloat(body.winRatePct) || winRatePct));
    if (body.brandTitle) b.brandTitle = String(body.brandTitle).trim().slice(0, 32);
    await fb(`${basePath}/botConfig`, "PUT", b);
    return res.status(200).json({ ok: true, config: { enabledGames, minBet: b.minBet, maxBet: b.maxBet, winRatePct: b.winRatePct }, brandTitle: b.brandTitle });
  }

  // ---- 3. AVIATOR CRASH (FAST ZERO-LAG SYNC) ----
  if (action === "aviator_start") {
    const chk = checkPlayable("aviator", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    const luck = Math.random() * 100;
    let crashPoint = 1.15;
    if (luck > winRatePct + 25) crashPoint = Number((1.05 + Math.random() * 0.45).toFixed(2));
    else if (luck > winRatePct) crashPoint = Number((1.45 + Math.random() * 1.15).toFixed(2));
    else {
      const r = Math.random();
      if (r > 0.88) crashPoint = Number((6.5 + Math.random() * 12.0).toFixed(2));
      else if (r > 0.55) crashPoint = Number((2.6 + Math.random() * 3.8).toFixed(2));
      else crashPoint = Number((1.7 + Math.random() * 1.4).toFixed(2));
    }

    const roundId = "AV_" + Date.now();
    const startedAt = Date.now();
    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;

    await Promise.all([
      fb(`${basePath}/playersMap/${uid}`, "PUT", p),
      fb(`${basePath}/miniGames/${uid}_aviator`, "PUT", { roundId, bet: chk.bet, crashPoint, startedAt, status: "ACTIVE" })
    ]);

    return res.status(200).json({ ok: true, roundId, startedAt, balance: p.balance });
  }

  if (action === "aviator_check" || action === "aviator_cashout") {
    const g = await fb(`${basePath}/miniGames/${uid}_aviator`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "No active flight!" });

    const elapsed = Date.now() - Number(g.startedAt || Date.now());
    const liveMult = aviatorMultAt(elapsed);

    if (liveMult >= g.crashPoint) {
      g.status = "CRASHED";
      p.totalLost = Number((numOrDef(p.totalLost, 0) + g.bet).toFixed(2));
      addHist(p, `✈️ Aviator Crash (${g.crashPoint}x): -₹${g.bet}`);
      await Promise.all([
        fb(`${basePath}/miniGames/${uid}_aviator`, "PUT", g),
        fb(`${basePath}/playersMap/${uid}`, "PUT", p)
      ]);
      return res.status(200).json({ ok: true, crashed: true, crashPoint: g.crashPoint, balance: p.balance, history: p.history.slice(0, 15) });
    }

    if (action === "aviator_check") {
      return res.status(200).json({ ok: true, crashed: false, liveMult });
    }

    const safeMult = Math.max(1.05, Math.min(liveMult, Number(body.clientMult || liveMult)));
    const won = Number((g.bet * safeMult).toFixed(2));
    g.status = "CASHED";
    p.balance = Number((p.balance + won).toFixed(2));
    p.totalWon = Number((numOrDef(p.totalWon, 0) + won).toFixed(2));
    p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
    addHist(p, `✈️ Aviator Won (${safeMult}x): +₹${won}`);

    await Promise.all([
      fb(`${basePath}/miniGames/${uid}_aviator`, "PUT", g),
      fb(`${basePath}/playersMap/${uid}`, "PUT", p)
    ]);

    return res.status(200).json({ ok: true, crashed: false, cashed: true, mult: safeMult, won, crashPoint: g.crashPoint, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 4. MINES 5x5 ----
  if (action === "mines_start") {
    const chk = checkPlayable("mines", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    const bombCount = [1, 3, 5, 10].includes(Number(body.bombs)) ? Number(body.bombs) : 3;
    const bombs = [];
    while (bombs.length < bombCount) {
      const idx = Math.floor(Math.random() * 25);
      if (!bombs.includes(idx)) bombs.push(idx);
    }

    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;

    await Promise.all([
      fb(`${basePath}/playersMap/${uid}`, "PUT", p),
      fb(`${basePath}/miniGames/${uid}_mines`, "PUT", { bet: chk.bet, bombCount, bombs, opened: [], status: "ACTIVE" })
    ]);
    return res.status(200).json({ ok: true, balance: p.balance, bombCount, nextMult: calcMinesMultiplier(1, bombCount) });
  }

  if (action === "mines_tap") {
    const g = await fb(`${basePath}/miniGames/${uid}_mines`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "Start Mines first!" });
    const idx = parseInt(body.idx, 10);
    if (isNaN(idx) || idx < 0 || idx > 24) return res.status(200).json({ ok: false, error: "Invalid tile" });

    const opened = toArr(g.opened).map(Number);
    const bombs = toArr(g.bombs).map(Number);
    if (opened.includes(idx)) return res.status(200).json({ ok: false, error: "Already opened" });

    if (bombs.includes(idx)) {
      g.status = "BOOM";
      p.totalLost = Number((numOrDef(p.totalLost, 0) + g.bet).toFixed(2));
      addHist(p, `💣 Mines Bomb Hit: -₹${g.bet}`);
      await Promise.all([
        fb(`${basePath}/miniGames/${uid}_mines`, "PUT", g),
        fb(`${basePath}/playersMap/${uid}`, "PUT", p)
      ]);
      return res.status(200).json({ ok: true, hitBomb: true, bombs, balance: p.balance, history: p.history.slice(0, 15) });
    }

    opened.push(idx);
    g.opened = opened;
    const mult = calcMinesMultiplier(opened.length, g.bombCount);
    const nextMult = calcMinesMultiplier(opened.length + 1, g.bombCount);
    const currentWin = Number((g.bet * mult).toFixed(2));

    await fb(`${basePath}/miniGames/${uid}_mines`, "PUT", g);
    return res.status(200).json({ ok: true, hitBomb: false, opened, mult, nextMult, currentWin });
  }

  if (action === "mines_cashout") {
    const g = await fb(`${basePath}/miniGames/${uid}_mines`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "No active round!" });
    const opened = toArr(g.opened).map(Number);
    const bombs = toArr(g.bombs).map(Number);
    g.status = "CASHED";

    let won = g.bet;
    let mult = 1.0;
    if (opened.length > 0) {
      mult = calcMinesMultiplier(opened.length, g.bombCount);
      won = Number((g.bet * mult).toFixed(2));
      p.totalWon = Number((numOrDef(p.totalWon, 0) + won).toFixed(2));
      p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
      addHist(p, `💎 Mines Cash Out (${mult}x): +₹${won}`);
    } else {
      addHist(p, `🔄 Mines Cancelled: Refunded ₹${g.bet}`);
    }
    p.balance = Number((p.balance + won).toFixed(2));

    await Promise.all([
      fb(`${basePath}/miniGames/${uid}_mines`, "PUT", g),
      fb(`${basePath}/playersMap/${uid}`, "PUT", p)
    ]);
    return res.status(200).json({ ok: true, won, mult, bombs, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 5. CHICKEN ROAD ----
  if (action === "chicken_start") {
    const chk = checkPlayable("chicken", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    let hitLane = 7;
    for (let lane = 1; lane <= 6; lane++) {
      const failChance = (100 - winRatePct) * 0.0062 + lane * 0.032;
      if (Math.random() < failChance) { hitLane = lane; break; }
    }

    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;

    await Promise.all([
      fb(`${basePath}/playersMap/${uid}`, "PUT", p),
      fb(`${basePath}/miniGames/${uid}_chicken`, "PUT", { bet: chk.bet, lane: 0, hitLane, status: "ACTIVE" })
    ]);
    return res.status(200).json({ ok: true, balance: p.balance, lane: 0, mult: 1.0, nextMult: CHICKEN_MULTS[1] });
  }

  if (action === "chicken_step") {
    const g = await fb(`${basePath}/miniGames/${uid}_chicken`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "Start Chicken Road first!" });

    const nextLane = numOrDef(g.lane, 0) + 1;
    if (nextLane === numOrDef(g.hitLane, 2)) {
      g.status = "HIT"; g.lane = nextLane;
      p.totalLost = Number((numOrDef(p.totalLost, 0) + g.bet).toFixed(2));
      addHist(p, `🐔 Chicken Hit on Lane #${nextLane}: -₹${g.bet}`);
      await Promise.all([
        fb(`${basePath}/miniGames/${uid}_chicken`, "PUT", g),
        fb(`${basePath}/playersMap/${uid}`, "PUT", p)
      ]);
      return res.status(200).json({ ok: true, hit: true, lane: nextLane, balance: p.balance, history: p.history.slice(0, 15) });
    }

    g.lane = nextLane;
    const mult = CHICKEN_MULTS[Math.min(nextLane, 6)];
    const currentWin = Number((g.bet * mult).toFixed(2));

    if (nextLane >= 6) {
      g.status = "WON";
      p.balance = Number((p.balance + currentWin).toFixed(2));
      p.totalWon = Number((numOrDef(p.totalWon, 0) + currentWin).toFixed(2));
      p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
      addHist(p, `🐔 Chicken Cleared (8.8x): +₹${currentWin}`);
      await Promise.all([
        fb(`${basePath}/miniGames/${uid}_chicken`, "PUT", g),
        fb(`${basePath}/playersMap/${uid}`, "PUT", p)
      ]);
      return res.status(200).json({ ok: true, hit: false, cleared: true, lane: 6, mult, won: currentWin, balance: p.balance, history: p.history.slice(0, 15) });
    }

    await fb(`${basePath}/miniGames/${uid}_chicken`, "PUT", g);
    return res.status(200).json({ ok: true, hit: false, cleared: false, lane: nextLane, mult, nextMult: CHICKEN_MULTS[nextLane + 1], currentWin });
  }

  if (action === "chicken_cashout") {
    const g = await fb(`${basePath}/miniGames/${uid}_chicken`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "No active round!" });
    g.status = "CASHED";
    const lane = numOrDef(g.lane, 0);
    const mult = CHICKEN_MULTS[Math.min(lane, 6)];
    const won = Number((g.bet * mult).toFixed(2));
    p.balance = Number((p.balance + won).toFixed(2));
    if (lane > 0) {
      p.totalWon = Number((numOrDef(p.totalWon, 0) + won).toFixed(2));
      p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
      addHist(p, `🐔 Chicken Cash Out (${mult}x): +₹${won}`);
    } else {
      addHist(p, `🔄 Chicken Cancelled: Refunded ₹${g.bet}`);
    }
    await Promise.all([
      fb(`${basePath}/miniGames/${uid}_chicken`, "PUT", g),
      fb(`${basePath}/playersMap/${uid}`, "PUT", p)
    ]);
    return res.status(200).json({ ok: true, won, mult, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 6. COLOR ROULETTE ----
  if (action === "color_spin") {
    const chk = checkPlayable("color", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    const pick = String(body.pick || "RED").toUpperCase();
    if (!["RED", "BLACK", "GREEN"].includes(pick)) return res.status(200).json({ ok: false, error: "Invalid pick" });

    let landed = "RED";
    const wantsWin = Math.random() * 100 < (pick === "GREEN" ? winRatePct * 0.22 : winRatePct);
    if (wantsWin) landed = pick;
    else {
      const others = ["RED", "BLACK", "GREEN"].filter((c) => c !== pick);
      landed = Math.random() < 0.88 ? (others.includes("RED") ? "RED" : "BLACK") : others[others.length - 1];
    }

    const wonMatch = landed === pick;
    const mult = landed === "GREEN" ? 8 : 1.9;
    const winAmt = wonMatch ? Number((chk.bet * mult).toFixed(2)) : 0;

    p.balance = Number((p.balance - chk.bet + winAmt).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (wonMatch) {
      p.totalWon = Number((numOrDef(p.totalWon, 0) + winAmt).toFixed(2));
      p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
      addHist(p, `🎡 Color Wheel (${landed} ${mult}x): +₹${winAmt}`);
    } else {
      p.totalLost = Number((numOrDef(p.totalLost, 0) + chk.bet).toFixed(2));
      addHist(p, `🎡 Color Wheel (${landed}): -₹${chk.bet}`);
    }

    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, landed, won: wonMatch, mult, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 7. MEGA 777 SLOTS ----
  if (action === "slots_spin") {
    const chk = checkPlayable("slots", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    let r1, r2, r3, mult = 0;
    const roll = Math.random() * 100;
    if (roll < winRatePct * 0.14) { r1 = r2 = r3 = "7️⃣"; mult = 10; }
    else if (roll < winRatePct * 0.35) { r1 = r2 = r3 = "💎"; mult = 5; }
    else if (roll < winRatePct * 0.7) { const s = SLOT_SYMBOLS[Math.floor(Math.random() * 3)]; r1 = r2 = r3 = s; mult = 2.5; }
    else if (roll < winRatePct) { const s = SLOT_SYMBOLS[Math.floor(Math.random() * 4)]; const o = SLOT_SYMBOLS[(SLOT_SYMBOLS.indexOf(s) + 1) % 4]; r1 = s; r2 = s; r3 = o; mult = 1.4; }
    else { r1 = SLOT_SYMBOLS[Math.floor(Math.random() * 5)]; r2 = SLOT_SYMBOLS[(SLOT_SYMBOLS.indexOf(r1) + 1) % 5]; r3 = SLOT_SYMBOLS[(SLOT_SYMBOLS.indexOf(r2) + 1) % 5]; mult = 0; }

    const winAmt = mult > 0 ? Number((chk.bet * mult).toFixed(2)) : 0;
    p.balance = Number((p.balance - chk.bet + winAmt).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (winAmt > 0) {
      p.totalWon = Number((numOrDef(p.totalWon, 0) + winAmt).toFixed(2));
      p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
      addHist(p, `🎰 Mega Slots (${mult}x): +₹${winAmt}`);
    } else {
      p.totalLost = Number((numOrDef(p.totalLost, 0) + chk.bet).toFixed(2));
      addHist(p, `🎰 Mega Slots: -₹${chk.bet}`);
    }

    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, reels: [r1, r2, r3], mult, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 8. NEW GAME: NEON PLINKO (8-ROW PYRAMID -> 9 BUCKETS) ----
  if (action === "plinko_drop") {
    const chk = checkPlayable("plinko", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    // Weighted landing bucket guided by Admin winRatePct
    const wantsGood = Math.random() * 100 < winRatePct;
    let bucketIdx = 4; // center 0.3x
    if (wantsGood) {
      const r = Math.random();
      if (r < 0.08) bucketIdx = Math.random() < 0.5 ? 0 : 8;       // 8.0x Jackpot edges!
      else if (r < 0.34) bucketIdx = Math.random() < 0.5 ? 1 : 7;  // 3.0x
      else bucketIdx = Math.random() < 0.5 ? 2 : 6;                // 1.5x
    } else {
      const r = Math.random();
      if (r < 0.45) bucketIdx = 4;                                 // 0.3x
      else bucketIdx = Math.random() < 0.5 ? 3 : 5;                // 0.7x
    }

    // Build authentic 8-step L/R peg bounce sequence summing exactly to bucketIdx!
    const pathDirs = [];
    for (let i = 0; i < bucketIdx; i++) pathDirs.push(1);
    for (let i = bucketIdx; i < 8; i++) pathDirs.push(0);
    for (let i = pathDirs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pathDirs[i]; pathDirs[i] = pathDirs[j]; pathDirs[j] = tmp;
    }

    const mult = PLINKO_MULTS[bucketIdx];
    const winAmt = Number((chk.bet * mult).toFixed(2));
    p.balance = Number((p.balance - chk.bet + winAmt).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (winAmt >= chk.bet) {
      p.totalWon = Number((numOrDef(p.totalWon, 0) + winAmt).toFixed(2));
      p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
      addHist(p, `🎯 Plinko (${mult}x): +₹${winAmt}`);
    } else {
      p.totalLost = Number((numOrDef(p.totalLost, 0) + (chk.bet - winAmt)).toFixed(2));
      addHist(p, `🎯 Plinko (${mult}x): ₹${winAmt}`);
    }

    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, bucketIdx, pathDirs, mult, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 9. NEW GAME: LUCKY DICE OVER/UNDER SLIDER ----
  if (action === "dice_slider_roll") {
    const chk = checkPlayable("dice_slider", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    const mode = String(body.mode || "UNDER").toUpperCase() === "OVER" ? "OVER" : "UNDER";
    const target = Math.min(95, Math.max(5, parseInt(body.target, 10) || 50));
    const winChance = mode === "UNDER" ? target : 100 - target;
    const mult = Number((96 / winChance).toFixed(2));

    // Fair roll adjusted gently by admin winRatePct factor
    const effectiveProb = Math.min(95, Math.max(2, winChance * (winRatePct / 50)));
    const won = Math.random() * 100 < effectiveProb;
    let rollVal = 50;
    if (mode === "UNDER") {
      rollVal = won ? Number((Math.random() * (target - 0.1)).toFixed(2)) : Number((target + Math.random() * (99.9 - target)).toFixed(2));
    } else {
      rollVal = won ? Number((target + 0.1 + Math.random() * (99.8 - target)).toFixed(2)) : Number((Math.random() * target).toFixed(2));
    }

    const winAmt = won ? Number((chk.bet * mult).toFixed(2)) : 0;
    p.balance = Number((p.balance - chk.bet + winAmt).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (won) {
      p.totalWon = Number((numOrDef(p.totalWon, 0) + winAmt).toFixed(2));
      p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
      addHist(p, `🎲 Dice Slider (${rollVal}): +₹${winAmt}`);
    } else {
      p.totalLost = Number((numOrDef(p.totalLost, 0) + chk.bet).toFixed(2));
      addHist(p, `🎲 Dice Slider (${rollVal}): -₹${chk.bet}`);
    }

    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, rollVal, won, mult, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 10. LIVE PVP 1v1 MULTIPLAYER ENGINE (OX TIC-TAC-TOE + DICE BATTLE) ----
  if (action === "pvp_list") {
    const allRooms = (await fb(`${basePath}/pvpRooms`, "GET")) || {};
    const now = Date.now();
    const list = Object.values(allRooms)
      .filter((r) => r && now - numOrDef(r.createdAt, 0) < 45 * 60 * 1000)
      .filter((r) => r.status === "WAITING" || (r.status === "ACTIVE" && (String(r.p1Id) === uid || String(r.p2Id) === uid)))
      .sort((a, x) => numOrDef(x.createdAt, 0) - numOrDef(a.createdAt, 0))
      .slice(0, 20);
    return res.status(200).json({ ok: true, rooms: list, balance: p.balance });
  }

  if (action === "pvp_create") {
    const game = String(body.game || "ox").toLowerCase() === "dice" ? "dice" : "ox";
    const chk = checkPlayable(game === "ox" ? "pvp_ox" : "pvp_dice", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    const roomId = "PVP" + Math.floor(100000 + Math.random() * 900000);
    const winPot = Number((chk.bet * 1.9).toFixed(2));
    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;

    const room = {
      id: roomId,
      game,
      bet: chk.bet,
      winPot,
      p1Id: uid,
      p1Name: p.name,
      p2Id: "",
      p2Name: "",
      status: "WAITING",
      board: ["", "", "", "", "", "", "", "", ""],
      turn: "X",
      createdAt: Date.now()
    };

    await Promise.all([
      fb(`${basePath}/playersMap/${uid}`, "PUT", p),
      fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room)
    ]);
    return res.status(200).json({ ok: true, room, balance: p.balance });
  }

  if (action === "pvp_cancel") {
    const roomId = String(body.roomId || "");
    const room = await fb(`${basePath}/pvpRooms/${roomId}`, "GET");
    if (!room || room.status !== "WAITING") return res.status(200).json({ ok: false, error: "Room already started or closed!" });
    if (String(room.p1Id) !== uid && !isOwner) return res.status(200).json({ ok: false, error: "Only host can cancel!" });

    room.status = "CANCELLED";
    const hostP = String(room.p1Id) === uid ? p : (await fb(`${basePath}/playersMap/${room.p1Id}`, "GET"));
    if (hostP) {
      hostP.balance = Number((numOrDef(hostP.balance, 0) + room.bet).toFixed(2));
      addHist(hostP, `🔄 PvP Cancelled (#${roomId}): +₹${room.bet}`);
      await fb(`${basePath}/playersMap/${room.p1Id}`, "PUT", hostP);
    }
    await fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room);
    return res.status(200).json({ ok: true, balance: String(room.p1Id) === uid ? hostP.balance : p.balance });
  }

  if (action === "pvp_join") {
    const roomId = String(body.roomId || "");
    const room = await fb(`${basePath}/pvpRooms/${roomId}`, "GET");
    if (!room || room.status !== "WAITING") return res.status(200).json({ ok: false, error: "Room no longer open!" });
    if (String(room.p1Id) === uid) return res.status(200).json({ ok: false, error: "Cannot join your own room!" });
    if (p.balance < room.bet) return res.status(200).json({ ok: false, error: `Need ₹${room.bet} to join!` });

    p.balance = Number((p.balance - room.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    room.p2Id = uid;
    room.p2Name = p.name;

    if (room.game === "dice") {
      // Instant 2-Dice PvP Battle!
      const d1a = Math.floor(1 + Math.random() * 6), d1b = Math.floor(1 + Math.random() * 6);
      const d2a = Math.floor(1 + Math.random() * 6), d2b = Math.floor(1 + Math.random() * 6);
      const s1 = d1a + d1b, s2 = d2a + d2b;
      room.p1Dice = [d1a, d1b]; room.p2Dice = [d2a, d2b];
      room.p1Score = s1; room.p2Score = s2;
      room.status = "ENDED";

      const p1 = (await fb(`${basePath}/playersMap/${room.p1Id}`, "GET")) || { id: room.p1Id, name: room.p1Name, balance: 0, history: [] };
      if (s1 === s2) {
        room.winnerId = "DRAW";
        p1.balance = Number((numOrDef(p1.balance, 0) + room.bet).toFixed(2));
        p.balance = Number((p.balance + room.bet).toFixed(2));
        addHist(p1, `🎲 PvP Dice Draw (${s1}-${s2}): Refunded ₹${room.bet}`);
        addHist(p, `🎲 PvP Dice Draw (${s1}-${s2}): Refunded ₹${room.bet}`);
      } else {
        const p1Won = s1 > s2;
        room.winnerId = p1Won ? String(room.p1Id) : uid;
        room.winnerName = p1Won ? room.p1Name : p.name;
        const winP = p1Won ? p1 : p;
        const loseP = p1Won ? p : p1;
        winP.balance = Number((numOrDef(winP.balance, 0) + room.winPot).toFixed(2));
        winP.totalWon = Number((numOrDef(winP.totalWon, 0) + room.winPot).toFixed(2));
        winP.gamesWon = numOrDef(winP.gamesWon, 0) + 1;
        loseP.totalLost = Number((numOrDef(loseP.totalLost, 0) + room.bet).toFixed(2));
        addHist(winP, `🎲 Won PvP Dice (${s1}v${s2}): +₹${room.winPot}`);
        addHist(loseP, `🎲 Lost PvP Dice (${s1}v${s2}): -₹${room.bet}`);
      }

      await Promise.all([
        fb(`${basePath}/playersMap/${room.p1Id}`, "PUT", p1),
        fb(`${basePath}/playersMap/${uid}`, "PUT", p),
        fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room)
      ]);
      return res.status(200).json({ ok: true, room, balance: p.balance, history: p.history.slice(0, 15) });
    }

    // PvP Tic-Tac-Toe starts LIVE!
    room.status = "ACTIVE";
    room.board = ["", "", "", "", "", "", "", "", ""];
    room.turn = "X";
    await Promise.all([
      fb(`${basePath}/playersMap/${uid}`, "PUT", p),
      fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room)
    ]);
    return res.status(200).json({ ok: true, room, balance: p.balance });
  }

  if (action === "pvp_state") {
    const roomId = String(body.roomId || "");
    const room = await fb(`${basePath}/pvpRooms/${roomId}`, "GET");
    if (!room) return res.status(200).json({ ok: false, error: "Room not found" });
    room.board = normalizeOxBoard(room.board);
    return res.status(200).json({ ok: true, room, balance: p.balance, history: p.history.slice(0, 15) });
  }

  if (action === "pvp_ox_move") {
    const roomId = String(body.roomId || "");
    const idx = parseInt(body.idx, 10);
    const room = await fb(`${basePath}/pvpRooms/${roomId}`, "GET");
    if (!room || room.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "Match ended!" });
    const expected = room.turn === "X" ? String(room.p1Id) : String(room.p2Id);
    if (uid !== expected) return res.status(200).json({ ok: false, error: "Wait for opponent's turn!" });

    const board = normalizeOxBoard(room.board);
    if (isNaN(idx) || idx < 0 || idx > 8 || board[idx] !== "") return res.status(200).json({ ok: false, error: "Cell taken!" });

    board[idx] = room.turn;
    room.board = board;
    const winMark = checkOxWin(board);

    if (winMark) {
      room.status = "ENDED";
      const p1 = String(room.p1Id) === uid ? p : (await fb(`${basePath}/playersMap/${room.p1Id}`, "GET")) || { id: room.p1Id, name: room.p1Name, balance: 0, history: [] };
      const p2 = String(room.p2Id) === uid ? p : (await fb(`${basePath}/playersMap/${room.p2Id}`, "GET")) || { id: room.p2Id, name: room.p2Name, balance: 0, history: [] };

      if (winMark === "DRAW") {
        room.winnerId = "DRAW";
        p1.balance = Number((numOrDef(p1.balance, 0) + room.bet).toFixed(2));
        p2.balance = Number((numOrDef(p2.balance, 0) + room.bet).toFixed(2));
        addHist(p1, `❌⭕ PvP OX Draw: Refunded ₹${room.bet}`);
        addHist(p2, `❌⭕ PvP OX Draw: Refunded ₹${room.bet}`);
      } else {
        const winP = winMark === "X" ? p1 : p2;
        const loseP = winMark === "X" ? p2 : p1;
        room.winnerId = String(winP.id);
        room.winnerName = winP.name;
        winP.balance = Number((numOrDef(winP.balance, 0) + room.winPot).toFixed(2));
        winP.totalWon = Number((numOrDef(winP.totalWon, 0) + room.winPot).toFixed(2));
        winP.gamesWon = numOrDef(winP.gamesWon, 0) + 1;
        loseP.totalLost = Number((numOrDef(loseP.totalLost, 0) + room.bet).toFixed(2));
        addHist(winP, `❌⭕ Won PvP OX: +₹${room.winPot}`);
        addHist(loseP, `❌⭕ Lost PvP OX: -₹${room.bet}`);
      }

      await Promise.all([
        fb(`${basePath}/playersMap/${p1.id}`, "PUT", p1),
        fb(`${basePath}/playersMap/${p2.id}`, "PUT", p2),
        fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room)
      ]);
      const myBal = String(p1.id) === uid ? p1.balance : p2.balance;
      return res.status(200).json({ ok: true, room, balance: myBal, history: (String(p1.id) === uid ? p1.history : p2.history).slice(0, 15) });
    }

    room.turn = room.turn === "X" ? "O" : "X";
    await fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room);
    return res.status(200).json({ ok: true, room, balance: p.balance });
  }

  return res.status(200).json({ ok: false, error: "Unknown action" });
}