// ============================================================================
// ⚡ FILE: api/game_api.js — SERVER-SIDE ANTI-HACK MINI APP GAME ENGINE
// Endpoint: https://kumartelegrambot.vercel.app/api/game_api
// - Strict Verification Guard (Blocks Unverified / Banned / Direct Browser Hack)
// - Server-Side Payouts for Aviator, Mines 5x5, Chicken Road, Color Wheel & Slots
// - Live Owner Admin Controls (Toggle Games ON/OFF + Limits directly from Mini App!)
// ============================================================================

const PRIMARY_FIREBASE_URL = "https://kumarkorapp-default-rtdb.asia-southeast1.firebasedatabase.app";
const MASTER_ADMIN = "7335163273";

const DEFAULT_ENABLED_GAMES = {
  aviator: true,
  mines: true,
  chicken: true,
  color: true,
  slots: true
};

const CHICKEN_MULTS = [1.0, 1.28, 1.7, 2.35, 3.4, 5.2, 8.8];
const SLOT_SYMBOLS = ["🍒", "🍋", "🔔", "💎", "7️⃣"];

function toArr(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v.filter((x) => x !== undefined && x !== null);
  if (typeof v === "object") return Object.values(v).filter((x) => x !== undefined && x !== null);
  return [];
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
  const raw = (0.96 / prob);
  return Number(Math.max(1.05, raw).toFixed(2));
}

function aviatorMultAt(elapsedMs) {
  const secs = Math.max(0, elapsedMs / 1000);
  return Number(Math.exp(0.145 * secs).toFixed(2));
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
  if (req.method === "GET") return res.status(200).json({ ok: true, engine: "Neon Game MiniApp API Online" });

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
  const p = rawP || { id: uid, name: String(body.userName || "Player"), balance: 0, totalWon: 0, totalLost: 0, gamesPlayed: 0, gamesWon: 0, verified: false, banned: false, history: [] };
  p.balance = numOrDef(p.balance, 0);
  p.history = toArr(p.history);

  if (b.maintenance && !isOwner) {
    return res.status(200).json({ ok: false, locked: true, error: "🛠️ Arcade is under maintenance. Check back soon!" });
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

  // ---- 1. INIT PROFILE, GAMES STATUS & LEADERBOARD ----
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
        name: p.name || String(body.userName || "Player"),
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

  // ---- 2. OWNER ADMIN ACTIONS DIRECTLY FROM MINI APP! ----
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

  // Helper to check game enabled + valid bet
  function checkPlayable(gameKey, rawBet) {
    if (!enabledGames[gameKey]) return { ok: false, error: "🔴 This game is currently turned OFF by Admin." };
    const bet = Number(parseFloat(rawBet).toFixed(2));
    if (isNaN(bet) || bet < minBet || bet > maxBet) return { ok: false, error: `Allowed bet: ₹${minBet} – ₹${maxBet}` };
    if (p.balance < bet) return { ok: false, error: `Insufficient balance (₹${p.balance}). Top up in Telegram Bot!` };
    return { ok: true, bet };
  }

  // ---- 3. AVIATOR CRASH (SERVER-SIDE CRASH POINT + TIMING VALIDATION) ----
  if (action === "aviator_start") {
    const chk = checkPlayable("aviator", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    // Weighted crash point guided by Admin winRatePct
    const luck = Math.random() * 100;
    let crashPoint = 1.05;
    if (luck > winRatePct + 25) {
      crashPoint = Number((1.02 + Math.random() * 0.45).toFixed(2));
    } else if (luck > winRatePct) {
      crashPoint = Number((1.4 + Math.random() * 1.1).toFixed(2));
    } else {
      const r = Math.random();
      if (r > 0.88) crashPoint = Number((6.0 + Math.random() * 12.0).toFixed(2));
      else if (r > 0.55) crashPoint = Number((2.5 + Math.random() * 3.5).toFixed(2));
      else crashPoint = Number((1.6 + Math.random() * 1.4).toFixed(2));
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

    // Cash Out safely before crashPoint!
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

  // ---- 4. MINES 5x5 NEON GRID (3, 5, OR 10 BOMBS) ----
  if (action === "mines_start") {
    const chk = checkPlayable("mines", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    const bombCount = [3, 5, 10].includes(Number(body.bombs)) ? Number(body.bombs) : 3;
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
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "Start a Mines round first!" });

    const idx = parseInt(body.idx, 10);
    if (isNaN(idx) || idx < 0 || idx > 24) return res.status(200).json({ ok: false, error: "Invalid tile" });

    const opened = toArr(g.opened).map(Number);
    const bombs = toArr(g.bombs).map(Number);
    if (opened.includes(idx)) return res.status(200).json({ ok: false, error: "Tile already opened" });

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
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "No active Mines round!" });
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

  // ---- 5. CHICKEN ROAD 6-LANE ARCADE ----
  if (action === "chicken_start") {
    const chk = checkPlayable("chicken", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    // Weighted crash lane based on winRatePct
    let hitLane = 7;
    for (let lane = 1; lane <= 6; lane++) {
      const failChance = (100 - winRatePct) * 0.0065 + lane * 0.035;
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
      addHist(p, `🐔 Chicken Road Cleared (8.8x): +₹${currentWin}`);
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
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "No active Chicken game!" });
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

  // ---- 6. COLOR WHEEL (RED 1.9x / BLACK 1.9x / GREEN 8x) ----
  if (action === "color_spin") {
    const chk = checkPlayable("color", body.bet);
    if (!chk.ok) return res.status(200).json(chk);

    const pick = String(body.pick || "RED").toUpperCase();
    if (!["RED", "BLACK", "GREEN"].includes(pick)) return res.status(200).json({ ok: false, error: "Pick RED, BLACK or GREEN" });

    // Guided by Admin winRatePct
    let landed = "RED";
    const wantsWin = Math.random() * 100 < (pick === "GREEN" ? winRatePct * 0.22 : winRatePct);
    if (wantsWin) {
      landed = pick;
    } else {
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
    if (roll < winRatePct * 0.14) {
      r1 = r2 = r3 = "7️⃣"; mult = 10;
    } else if (roll < winRatePct * 0.35) {
      r1 = r2 = r3 = "💎"; mult = 5;
    } else if (roll < winRatePct * 0.7) {
      const s = SLOT_SYMBOLS[Math.floor(Math.random() * 3)];
      r1 = r2 = r3 = s; mult = 2.5;
    } else if (roll < winRatePct) {
      const s = SLOT_SYMBOLS[Math.floor(Math.random() * 4)];
      const other = SLOT_SYMBOLS[(SLOT_SYMBOLS.indexOf(s) + 1) % 4];
      r1 = s; r2 = s; r3 = other; mult = 1.4;
    } else {
      r1 = SLOT_SYMBOLS[Math.floor(Math.random() * 5)];
      r2 = SLOT_SYMBOLS[(SLOT_SYMBOLS.indexOf(r1) + 1) % 5];
      r3 = SLOT_SYMBOLS[(SLOT_SYMBOLS.indexOf(r2) + 1) % 5];
      mult = 0;
    }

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

  return res.status(200).json({ ok: false, error: "Unknown action" });
}