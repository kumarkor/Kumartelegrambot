// ============================================================================
// ⚡ FILE: api/game_api.js — ULTIMATE NEON ARCADE + 10 NEW GAMES + FRIENDS OS
// Endpoint: https://kumartelegrambot.vercel.app/api/game_api
// - NO Aviator, NO Free Coins (100% Real Server-Side ₹ Wallet)
// - 14 Solo Games (4 Classic + 10 Brand New) + 2 PvP 1v1 Modes
// - Full Friends System (Search, Request, Accept/Decline, Gift ₹, View Profile)
// - Custom User Profile (Avatar Emoji, Bio, Level/XP, Rank, Achievements)
// ============================================================================

const PRIMARY_FIREBASE_URL = "https://kumarkorapp-default-rtdb.asia-southeast1.firebasedatabase.app";
const MASTER_ADMIN = "7335163273";

const DEFAULT_ENABLED_GAMES = {
  tower: true,
  chicken: true,
  mines: true,
  plinko: true,
  dice_slider: true,
  hilo: true,
  coinflip: true,
  scratch: true,
  penalty: true,
  rps: true,
  keno: true,
  chest: true,
  color: true,
  slots: true,
  pvp_ox: true,
  pvp_dice: true
};

const CHICKEN_MULTS = [1.0, 1.28, 1.7, 2.35, 3.4, 5.2, 8.8];
const TOWER_MULTS = [1.0, 1.42, 2.05, 3.0, 4.4, 6.6, 10.5];
const PENALTY_MULTS = [1.0, 1.45, 2.15, 3.3, 5.2, 8.5];
const HILO_MULTS = [1.0, 1.35, 1.85, 2.6, 3.8, 5.8, 9.0];
const PLINKO_MULTS = [8.0, 3.0, 1.5, 0.7, 0.3, 0.7, 1.5, 3.0, 8.0];
const SLOT_SYMBOLS = ["🍒", "🍋", "🔔", "💎", "7️⃣"];
const CARD_RANKS = ["", "", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const CARD_SUITS = ["♠️", "♥️", "♦️", "♣️"];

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
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for (const [a, x, c] of lines) { if (b[a] && b[a] === b[x] && b[a] === b[c]) return b[a]; }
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

function getRankInfo(p) {
  const wins = numOrDef(p?.gamesWon, 0);
  const played = numOrDef(p?.gamesPlayed, 0);
  const xp = wins * 40 + played * 10;
  const level = Math.floor(xp / 200) + 1;
  const xpInLevel = xp % 200;
  let rank = "🥉 Bronze Rookie";
  if (wins >= 100) rank = "👑 Arcade Legend";
  else if (wins >= 50) rank = "💎 Diamond Master";
  else if (wins >= 20) rank = "🥇 Gold Striker";
  else if (wins >= 5) rank = "🥈 Silver Pro";

  const badges = [];
  if (wins >= 1) badges.push("🏆 First Victory");
  if (numOrDef(p?.bestStreak, 0) >= 3) badges.push("🔥 Hot Streak");
  if (numOrDef(p?.totalWon, 0) >= 500) badges.push("💰 High Roller");
  if (toArr(p?.friends).length >= 1) badges.push("🤝 Social Player");
  if (played >= 25) badges.push("🎮 Arcade Addict");
  if (badges.length === 0) badges.push("🌟 New Challenger");

  return { rank, level, xpInLevel, xpNeeded: 200, badges };
}

function addHist(p, text) {
  const arr = toArr(p.history);
  arr.unshift(`[${formatIstShort(Date.now())}] ${text}`);
  p.history = arr.slice(0, 25);
}

function markWin(p, winAmt, label) {
  p.balance = Number((numOrDef(p.balance, 0) + winAmt).toFixed(2));
  p.totalWon = Number((numOrDef(p.totalWon, 0) + winAmt).toFixed(2));
  p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
  p.winStreak = numOrDef(p.winStreak, 0) + 1;
  if (p.winStreak > numOrDef(p.bestStreak, 0)) p.bestStreak = p.winStreak;
  addHist(p, `🏆 ${label}: +₹${winAmt}`);
}

function markLoss(p, bet, label) {
  p.totalLost = Number((numOrDef(p.totalLost, 0) + bet).toFixed(2));
  p.winStreak = 0;
  addHist(p, `❌ ${label}: -₹${bet}`);
}

function drawCard() {
  const val = Math.floor(2 + Math.random() * 13);
  const suit = CARD_SUITS[Math.floor(Math.random() * 4)];
  return { val, label: `${CARD_RANKS[val]}${suit}` };
}

function isOwnerUser(b, uid) {
  const s = String(uid);
  const ow = String(b.owner || b.adminId || MASTER_ADMIN);
  return s === ow || s === MASTER_ADMIN;
}

function calcMinesMultiplier(openedCount, bombCount) {
  if (openedCount <= 0) return 1.0;
  let prob = 1.0;
  for (let i = 0; i < openedCount; i++) prob *= (25 - bombCount - i) / (25 - i);
  return Number(Math.max(1.05, 0.96 / prob).toFixed(2));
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

function buildPublicProfile(u, viewerUid, viewerFriends, viewerOut, viewerIn) {
  const info = getRankInfo(u);
  const uId = String(u.id);
  const played = numOrDef(u.gamesPlayed, 0);
  const wins = numOrDef(u.gamesWon, 0);
  let rel = "none";
  if (uId === String(viewerUid)) rel = "self";
  else if (viewerFriends.includes(uId)) rel = "friend";
  else if (viewerOut.includes(uId)) rel = "pending_sent";
  else if (viewerIn.includes(uId)) rel = "pending_in";

  return {
    id: uId,
    name: u.name || "Player",
    avatar: u.avatar || "",
    bio: u.bio || "Ready to win big in Neon Arcade!",
    balance: numOrDef(u.balance, 0),
    totalWon: numOrDef(u.totalWon, 0),
    gamesPlayed: played,
    gamesWon: wins,
    winRate: played > 0 ? Math.round((wins / played) * 100) : 0,
    winStreak: numOrDef(u.winStreak, 0),
    bestStreak: numOrDef(u.bestStreak, 0),
    friendsCount: toArr(u.friends).length,
    rank: info.rank,
    level: info.level,
    xpInLevel: info.xpInLevel,
    xpNeeded: info.xpNeeded,
    badges: info.badges,
    relation: rel
  };
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method === "GET") return res.status(200).json({ ok: true, engine: "Neon Arcade + 10 New Games + Friends API v3" });

  let body = {};
  try { body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {}; }
  catch (e) { return res.status(200).json({ ok: false, error: "Invalid JSON" }); }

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

  if (!b || !b.token) return res.status(200).json({ ok: false, locked: true, error: "Bot not found!" });

  const isOwner = isOwnerUser(b, uid);
  const p = rawP || {
    id: uid, name: String(body.userName || "Player"), avatar: "", bio: "Ready to play!",
    balance: 0, totalWon: 0, totalLost: 0, gamesPlayed: 0, gamesWon: 0, winStreak: 0, bestStreak: 0,
    friends: [], friendReqIn: [], friendReqOut: [], verified: false, banned: false, history: []
  };
  p.balance = numOrDef(p.balance, 0);
  p.history = toArr(p.history);
  p.friends = toArr(p.friends).map(String);
  p.friendReqIn = toArr(p.friendReqIn).map(String);
  p.friendReqOut = toArr(p.friendReqOut).map(String);
  if (body.userName && (!p.name || p.name === "Player")) p.name = String(body.userName).slice(0, 24);

  if (b.maintenance && !isOwner) return res.status(200).json({ ok: false, locked: true, error: "🛠️ Arcade is under maintenance!" });
  if (p.banned && !isOwner) return res.status(200).json({ ok: false, locked: true, error: "🚫 Account banned." });
  if (b.deviceVerifyEnabled !== false && !isOwner && !p.verified) {
    return res.status(200).json({ ok: false, locked: true, error: "🛡️ Device not verified! Complete Device Verification in Telegram Bot first." });
  }

  const enabledGames = { ...DEFAULT_ENABLED_GAMES, ...(b.enabledGames || {}) };
  delete enabledGames.aviator; // Aviator permanently removed!
  const minBet = numOrDef(b.minBet, 5);
  const maxBet = numOrDef(b.maxBet, 5000);
  const winRatePct = numOrDef(b.winRatePct, 45);

  function checkPlayable(gameKey, rawBet) {
    if (!enabledGames[gameKey]) return { ok: false, error: "🔴 This game is currently OFF by Admin." };
    const bet = Number(parseFloat(rawBet).toFixed(2));
    if (isNaN(bet) || bet < minBet || bet > maxBet) return { ok: false, error: `Allowed bet: ₹${minBet} – ₹${maxBet}` };
    if (p.balance < bet) return { ok: false, error: `Insufficient balance (₹${p.balance}). Add funds in Telegram Bot!` };
    return { ok: true, bet };
  }

  // ---- 1. INIT APP ----
  if (action === "init") {
    const allP = (await fb(`${basePath}/playersMap`, "GET")) || {};
    const topPlayers = Object.values(allP)
      .filter((u) => u && numOrDef(u.balance, 0) > 0)
      .sort((a, x) => numOrDef(x.balance, 0) - numOrDef(a.balance, 0))
      .slice(0, 15)
      .map((u) => ({
        id: String(u.id), name: u.name || "Player", avatar: u.avatar || "",
        balance: numOrDef(u.balance, 0), wins: numOrDef(u.gamesWon, 0), rank: getRankInfo(u).rank
      }));

    return res.status(200).json({
      ok: true,
      isOwner,
      brandTitle: b.brandTitle || "NEON ARCADE PRO",
      botUsername: b.username || "",
      player: {
        ...buildPublicProfile(p, uid, p.friends, p.friendReqOut, p.friendReqIn),
        pendingReqCount: p.friendReqIn.length,
        history: p.history.slice(0, 15)
      },
      config: { enabledGames, minBet, maxBet, winRatePct },
      topPlayers
    });
  }

  // ---- 2. FRIENDS & PROFILE SOCIAL SYSTEM ----
  if (action === "profile_view") {
    const targetUid = String(body.targetUid || uid).replace(/\D/g, "");
    const tObj = targetUid === uid ? p : await fb(`${basePath}/playersMap/${targetUid}`, "GET");
    if (!tObj) return res.status(200).json({ ok: false, error: "Player profile not found!" });
    return res.status(200).json({ ok: true, profile: buildPublicProfile(tObj, uid, p.friends, p.friendReqOut, p.friendReqIn) });
  }

  if (action === "profile_update") {
    if (typeof body.bio === "string") p.bio = body.bio.trim().slice(0, 80);
    if (typeof body.avatar === "string") p.avatar = body.avatar.trim().slice(0, 4);
    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, profile: buildPublicProfile(p, uid, p.friends, p.friendReqOut, p.friendReqIn) });
  }

  if (action === "friend_list") {
    const allP = (await fb(`${basePath}/playersMap`, "GET")) || {};
    const mapMini = (id) => {
      const u = allP[id];
      if (!u) return { id, name: "Player " + id, avatar: "", balance: 0, wins: 0, rank: "🥉 Bronze Rookie" };
      return { id: String(u.id), name: u.name || "Player", avatar: u.avatar || "", balance: numOrDef(u.balance, 0), wins: numOrDef(u.gamesWon, 0), rank: getRankInfo(u).rank };
    };
    return res.status(200).json({
      ok: true,
      friends: p.friends.map(mapMini),
      incoming: p.friendReqIn.map(mapMini),
      outgoing: p.friendReqOut.map(mapMini)
    });
  }

  if (action === "friend_search") {
    const q = String(body.query || "").trim().toLowerCase();
    if (!q) return res.status(200).json({ ok: false, error: "Enter User ID or Name!" });
    const allP = (await fb(`${basePath}/playersMap`, "GET")) || {};
    const results = Object.values(allP)
      .filter((u) => u && String(u.id) !== uid && (String(u.id) === q || String(u.name || "").toLowerCase().includes(q)))
      .slice(0, 10)
      .map((u) => buildPublicProfile(u, uid, p.friends, p.friendReqOut, p.friendReqIn));
    return res.status(200).json({ ok: true, results });
  }

  if (action === "friend_request") {
    const tId = String(body.targetUid || "").replace(/\D/g, "");
    if (!tId || tId === uid) return res.status(200).json({ ok: false, error: "Invalid player ID!" });
    const target = await fb(`${basePath}/playersMap/${tId}`, "GET");
    if (!target) return res.status(200).json({ ok: false, error: "Player has not joined this bot yet!" });
    if (p.friends.includes(tId)) return res.status(200).json({ ok: false, error: "Already friends!" });

    const tIn = toArr(target.friendReqIn).map(String);
    if (!p.friendReqOut.includes(tId)) p.friendReqOut.push(tId);
    if (!tIn.includes(uid)) tIn.push(uid);
    target.friendReqIn = tIn;

    await Promise.all([
      fb(`${basePath}/playersMap/${uid}`, "PUT", p),
      fb(`${basePath}/playersMap/${tId}`, "PUT", target)
    ]);
    return res.status(200).json({ ok: true, message: `Friend request sent to ${target.name}!` });
  }

  if (action === "friend_respond") {
    const tId = String(body.targetUid || "").replace(/\D/g, "");
    const accept = Boolean(body.accept);
    const target = await fb(`${basePath}/playersMap/${tId}`, "GET");
    p.friendReqIn = p.friendReqIn.filter((x) => x !== tId);

    if (target) {
      target.friendReqOut = toArr(target.friendReqOut).map(String).filter((x) => x !== uid);
      if (accept) {
        if (!p.friends.includes(tId)) p.friends.push(tId);
        const tf = toArr(target.friends).map(String);
        if (!tf.includes(uid)) tf.push(uid);
        target.friends = tf;
      }
      await fb(`${basePath}/playersMap/${tId}`, "PUT", target);
    }
    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, accepted: accept, pendingReqCount: p.friendReqIn.length });
  }

  if (action === "friend_remove") {
    const tId = String(body.targetUid || "").replace(/\D/g, "");
    p.friends = p.friends.filter((x) => x !== tId);
    const target = await fb(`${basePath}/playersMap/${tId}`, "GET");
    if (target) {
      target.friends = toArr(target.friends).map(String).filter((x) => x !== uid);
      await fb(`${basePath}/playersMap/${tId}`, "PUT", target);
    }
    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true });
  }

  if (action === "friend_gift") {
    const tId = String(body.targetUid || "").replace(/\D/g, "");
    const amt = Number(parseFloat(body.amount).toFixed(2));
    if (!tId || tId === uid || isNaN(amt) || amt < 1) return res.status(200).json({ ok: false, error: "Min gift is ₹1!" });
    if (p.balance < amt) return res.status(200).json({ ok: false, error: "Insufficient balance!" });
    const target = await fb(`${basePath}/playersMap/${tId}`, "GET");
    if (!target) return res.status(200).json({ ok: false, error: "Friend not found!" });

    p.balance = Number((p.balance - amt).toFixed(2));
    target.balance = Number((numOrDef(target.balance, 0) + amt).toFixed(2));
    addHist(p, `🎁 Gifted ${target.name}: -₹${amt}`);
    addHist(target, `🎁 Gift from ${p.name}: +₹${amt}`);

    await Promise.all([
      fb(`${basePath}/playersMap/${uid}`, "PUT", p),
      fb(`${basePath}/playersMap/${tId}`, "PUT", target)
    ]);
    return res.status(200).json({ ok: true, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 3. ADMIN CONTROLS ----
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

  // ---- 4. NEW GAME #1: 🏰 DRAGON TOWER (6 FLOORS x 3 DOORS) ----
  if (action === "tower_start") {
    const chk = checkPlayable("tower", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const dragons = [];
    for (let f = 0; f < 6; f++) dragons.push(Math.floor(Math.random() * 3));
    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    await Promise.all([
      fb(`${basePath}/playersMap/${uid}`, "PUT", p),
      fb(`${basePath}/miniGames/${uid}_tower`, "PUT", { bet: chk.bet, floor: 0, dragons, picks: [], status: "ACTIVE" })
    ]);
    return res.status(200).json({ ok: true, balance: p.balance, floor: 0, nextMult: TOWER_MULTS[1] });
  }

  if (action === "tower_pick") {
    const g = await fb(`${basePath}/miniGames/${uid}_tower`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "Start Dragon Tower first!" });
    const door = parseInt(body.door, 10);
    if (isNaN(door) || door < 0 || door > 2) return res.status(200).json({ ok: false, error: "Invalid door" });

    const floor = numOrDef(g.floor, 0);
    const dragons = toArr(g.dragons).map(Number);
    const picks = toArr(g.picks).map(Number);
    const dragonDoor = dragons[floor];

    if (door === dragonDoor) {
      g.status = "BURNED";
      markLoss(p, g.bet, `Dragon Tower Floor ${floor + 1}`);
      await Promise.all([fb(`${basePath}/miniGames/${uid}_tower`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
      return res.status(200).json({ ok: true, burned: true, floor, dragonDoor, dragons, balance: p.balance, history: p.history.slice(0, 15) });
    }

    picks.push(door);
    g.picks = picks;
    g.floor = floor + 1;
    const mult = TOWER_MULTS[Math.min(g.floor, 6)];
    const currentWin = Number((g.bet * mult).toFixed(2));

    if (g.floor >= 6) {
      g.status = "WON";
      markWin(p, currentWin, `Dragon Tower Clear (${mult}x)`);
      await Promise.all([fb(`${basePath}/miniGames/${uid}_tower`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
      return res.status(200).json({ ok: true, burned: false, cleared: true, floor: 6, dragonDoor, dragons, mult, won: currentWin, balance: p.balance, history: p.history.slice(0, 15) });
    }

    await fb(`${basePath}/miniGames/${uid}_tower`, "PUT", g);
    return res.status(200).json({ ok: true, burned: false, cleared: false, floor: g.floor, dragonDoor, mult, nextMult: TOWER_MULTS[g.floor + 1], currentWin });
  }

  if (action === "tower_cashout") {
    const g = await fb(`${basePath}/miniGames/${uid}_tower`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "No active tower!" });
    g.status = "CASHED";
    const floor = numOrDef(g.floor, 0);
    const mult = TOWER_MULTS[Math.min(floor, 6)];
    const won = Number((g.bet * mult).toFixed(2));
    if (floor > 0) markWin(p, won, `Dragon Tower (${mult}x)`);
    else { p.balance = Number((p.balance + g.bet).toFixed(2)); addHist(p, `🔄 Tower Cancelled: ₹${g.bet}`); }
    await Promise.all([fb(`${basePath}/miniGames/${uid}_tower`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
    return res.status(200).json({ ok: true, won, mult, dragons: toArr(g.dragons), balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 5. NEW GAME #2: 🎯 NEON PLINKO ----
  if (action === "plinko_drop") {
    const chk = checkPlayable("plinko", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const wantsGood = Math.random() * 100 < winRatePct;
    let bucketIdx = 4;
    if (wantsGood) {
      const r = Math.random();
      if (r < 0.08) bucketIdx = Math.random() < 0.5 ? 0 : 8;
      else if (r < 0.34) bucketIdx = Math.random() < 0.5 ? 1 : 7;
      else bucketIdx = Math.random() < 0.5 ? 2 : 6;
    } else {
      bucketIdx = Math.random() < 0.45 ? 4 : (Math.random() < 0.5 ? 3 : 5);
    }
    const pathDirs = [];
    for (let i = 0; i < bucketIdx; i++) pathDirs.push(1);
    for (let i = bucketIdx; i < 8; i++) pathDirs.push(0);
    for (let i = pathDirs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pathDirs[i], pathDirs[j]] = [pathDirs[j], pathDirs[i]]; }

    const mult = PLINKO_MULTS[bucketIdx];
    const winAmt = Number((chk.bet * mult).toFixed(2));
    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (winAmt >= chk.bet) markWin(p, winAmt, `Plinko (${mult}x)`);
    else { p.balance = Number((p.balance + winAmt).toFixed(2)); markLoss(p, Number((chk.bet - winAmt).toFixed(2)), `Plinko (${mult}x)`); }
    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, bucketIdx, pathDirs, mult, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 6. NEW GAME #3: 🎲 DICE OVER/UNDER SLIDER ----
  if (action === "dice_slider_roll") {
    const chk = checkPlayable("dice_slider", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const mode = String(body.mode || "UNDER").toUpperCase() === "OVER" ? "OVER" : "UNDER";
    const target = Math.min(95, Math.max(5, parseInt(body.target, 10) || 50));
    const chance = mode === "UNDER" ? target : 100 - target;
    const mult = Number((96 / chance).toFixed(2));
    const won = Math.random() * 100 < Math.min(95, Math.max(2, chance * (winRatePct / 50)));
    const rollVal = mode === "UNDER"
      ? (won ? Number((Math.random() * (target - 0.1)).toFixed(2)) : Number((target + Math.random() * (99.9 - target)).toFixed(2)))
      : (won ? Number((target + 0.1 + Math.random() * (99.8 - target)).toFixed(2)) : Number((Math.random() * target).toFixed(2)));
    const winAmt = won ? Number((chk.bet * mult).toFixed(2)) : 0;

    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (won) markWin(p, winAmt, `Dice Slider (${rollVal})`);
    else markLoss(p, chk.bet, `Dice Slider (${rollVal})`);
    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, rollVal, won, mult, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 7. NEW GAME #4: 🃏 HIGH / LOW CARDS ----
  if (action === "hilo_start") {
    const chk = checkPlayable("hilo", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const first = drawCard();
    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    await Promise.all([
      fb(`${basePath}/playersMap/${uid}`, "PUT", p),
      fb(`${basePath}/miniGames/${uid}_hilo`, "PUT", { bet: chk.bet, streak: 0, cardVal: first.val, cardLabel: first.label, status: "ACTIVE" })
    ]);
    return res.status(200).json({ ok: true, balance: p.balance, cardLabel: first.label, nextMult: HILO_MULTS[1] });
  }

  if (action === "hilo_guess") {
    const g = await fb(`${basePath}/miniGames/${uid}_hilo`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "Start Hi-Lo first!" });
    const guess = String(body.guess || "HI").toUpperCase();
    const next = drawCard();
    const ok = (guess === "HI" && next.val >= numOrDef(g.cardVal, 7)) || (guess === "LO" && next.val <= numOrDef(g.cardVal, 7));
    g.cardVal = next.val; g.cardLabel = next.label;

    if (!ok) {
      g.status = "LOST";
      markLoss(p, g.bet, `Hi-Lo (${next.label})`);
      await Promise.all([fb(`${basePath}/miniGames/${uid}_hilo`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
      return res.status(200).json({ ok: true, correct: false, cardLabel: next.label, balance: p.balance, history: p.history.slice(0, 15) });
    }
    g.streak = numOrDef(g.streak, 0) + 1;
    const mult = HILO_MULTS[Math.min(g.streak, HILO_MULTS.length - 1)];
    const currentWin = Number((g.bet * mult).toFixed(2));
    if (g.streak >= HILO_MULTS.length - 1) {
      g.status = "WON";
      markWin(p, currentWin, `Hi-Lo Max (${mult}x)`);
      await Promise.all([fb(`${basePath}/miniGames/${uid}_hilo`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
      return res.status(200).json({ ok: true, correct: true, maxHit: true, cardLabel: next.label, mult, won: currentWin, balance: p.balance, history: p.history.slice(0, 15) });
    }
    await fb(`${basePath}/miniGames/${uid}_hilo`, "PUT", g);
    return res.status(200).json({ ok: true, correct: true, maxHit: false, cardLabel: next.label, streak: g.streak, mult, nextMult: HILO_MULTS[g.streak + 1], currentWin });
  }

  if (action === "hilo_cashout") {
    const g = await fb(`${basePath}/miniGames/${uid}_hilo`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "No active Hi-Lo!" });
    g.status = "CASHED";
    const st = numOrDef(g.streak, 0);
    const mult = HILO_MULTS[Math.min(st, HILO_MULTS.length - 1)];
    const won = Number((g.bet * mult).toFixed(2));
    if (st > 0) markWin(p, won, `Hi-Lo (${mult}x)`);
    else { p.balance = Number((p.balance + g.bet).toFixed(2)); addHist(p, `🔄 Hi-Lo Cancelled: ₹${g.bet}`); }
    await Promise.all([fb(`${basePath}/miniGames/${uid}_hilo`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
    return res.status(200).json({ ok: true, won, mult, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 8. NEW GAME #5: 🪙 3D COIN FLIP ----
  if (action === "coinflip_play") {
    const chk = checkPlayable("coinflip", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const pick = String(body.pick || "HEADS").toUpperCase() === "TAILS" ? "TAILS" : "HEADS";
    const won = Math.random() * 100 < winRatePct;
    const landed = won ? pick : (pick === "HEADS" ? "TAILS" : "HEADS");
    const winAmt = won ? Number((chk.bet * 1.9).toFixed(2)) : 0;
    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (won) markWin(p, winAmt, `Coin Flip (${landed})`);
    else markLoss(p, chk.bet, `Coin Flip (${landed})`);
    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, landed, won, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 9. NEW GAME #6: 💎 3x3 SCRATCH CARD ----
  if (action === "scratch_buy") {
    const chk = checkPlayable("scratch", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const icons = ["🍒", "🍋", "🔔", "💎", "👑"];
    const multMap = { "🍒": 1.5, "🍋": 2.0, "🔔": 3.0, "💎": 5.0, "👑": 10.0 };
    const wins = Math.random() * 100 < winRatePct;
    let cells = [], mult = 0, winSym = "";

    if (wins) {
      const r = Math.random();
      winSym = r > 0.9 ? "👑" : r > 0.72 ? "💎" : r > 0.48 ? "🔔" : r > 0.24 ? "🍋" : "🍒";
      mult = multMap[winSym];
      cells = [winSym, winSym, winSym];
      const others = icons.filter((x) => x !== winSym);
      const counts = {};
      while (cells.length < 9) {
        const c = others[Math.floor(Math.random() * others.length)];
        if ((counts[c] || 0) < 2) { counts[c] = (counts[c] || 0) + 1; cells.push(c); }
      }
    } else {
      const counts = {};
      while (cells.length < 9) {
        const c = icons[Math.floor(Math.random() * icons.length)];
        if ((counts[c] || 0) < 2) { counts[c] = (counts[c] || 0) + 1; cells.push(c); }
      }
    }
    cells.sort(() => Math.random() - 0.5);

    const winAmt = mult > 0 ? Number((chk.bet * mult).toFixed(2)) : 0;
    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (winAmt > 0) markWin(p, winAmt, `Scratch Card (${winSym} ${mult}x)`);
    else markLoss(p, chk.bet, "Scratch Card");
    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, cells, winSym, mult, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 10. NEW GAME #7: ⚽ PENALTY SHOOTOUT ----
  if (action === "penalty_start") {
    const chk = checkPlayable("penalty", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    await Promise.all([
      fb(`${basePath}/playersMap/${uid}`, "PUT", p),
      fb(`${basePath}/miniGames/${uid}_penalty`, "PUT", { bet: chk.bet, goals: 0, status: "ACTIVE" })
    ]);
    return res.status(200).json({ ok: true, balance: p.balance, goals: 0, nextMult: PENALTY_MULTS[1] });
  }

  if (action === "penalty_shoot") {
    const g = await fb(`${basePath}/miniGames/${uid}_penalty`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "Start Penalty Shootout first!" });
    const kick = parseInt(body.dir, 10); // 0=LEFT, 1=CENTER, 2=RIGHT
    const keeper = Math.floor(Math.random() * 3);

    if (kick === keeper) {
      g.status = "SAVED";
      markLoss(p, g.bet, "Penalty Saved");
      await Promise.all([fb(`${basePath}/miniGames/${uid}_penalty`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
      return res.status(200).json({ ok: true, goal: false, keeper, balance: p.balance, history: p.history.slice(0, 15) });
    }
    g.goals = numOrDef(g.goals, 0) + 1;
    const mult = PENALTY_MULTS[Math.min(g.goals, 5)];
    const currentWin = Number((g.bet * mult).toFixed(2));
    if (g.goals >= 5) {
      g.status = "WON";
      markWin(p, currentWin, `Penalty 5/5 (${mult}x)`);
      await Promise.all([fb(`${basePath}/miniGames/${uid}_penalty`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
      return res.status(200).json({ ok: true, goal: true, cleared: true, keeper, goals: 5, mult, won: currentWin, balance: p.balance, history: p.history.slice(0, 15) });
    }
    await fb(`${basePath}/miniGames/${uid}_penalty`, "PUT", g);
    return res.status(200).json({ ok: true, goal: true, cleared: false, keeper, goals: g.goals, mult, nextMult: PENALTY_MULTS[g.goals + 1], currentWin });
  }

  if (action === "penalty_cashout") {
    const g = await fb(`${basePath}/miniGames/${uid}_penalty`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "No active match!" });
    g.status = "CASHED";
    const goals = numOrDef(g.goals, 0);
    const mult = PENALTY_MULTS[Math.min(goals, 5)];
    const won = Number((g.bet * mult).toFixed(2));
    if (goals > 0) markWin(p, won, `Penalty (${mult}x)`);
    else { p.balance = Number((p.balance + g.bet).toFixed(2)); addHist(p, `🔄 Penalty Cancelled: ₹${g.bet}`); }
    await Promise.all([fb(`${basePath}/miniGames/${uid}_penalty`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
    return res.status(200).json({ ok: true, won, mult, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 11. NEW GAME #8: ✊✋✌️ NEON ROCK PAPER SCISSORS ----
  if (action === "rps_play") {
    const chk = checkPlayable("rps", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const moves = ["ROCK", "PAPER", "SCISSORS"];
    const pick = moves.includes(String(body.pick || "").toUpperCase()) ? String(body.pick).toUpperCase() : "ROCK";
    const beats = { ROCK: "SCISSORS", PAPER: "ROCK", SCISSORS: "PAPER" };
    const losesTo = { ROCK: "PAPER", PAPER: "SCISSORS", SCISSORS: "ROCK" };

    const roll = Math.random() * 100;
    let botMove = pick, outcome = "DRAW", winAmt = chk.bet;
    if (roll < winRatePct) { botMove = beats[pick]; outcome = "WIN"; winAmt = Number((chk.bet * 1.9).toFixed(2)); }
    else if (roll < winRatePct + 18) { botMove = pick; outcome = "DRAW"; winAmt = chk.bet; }
    else { botMove = losesTo[pick]; outcome = "LOSE"; winAmt = 0; }

    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (outcome === "WIN") markWin(p, winAmt, `RPS (${pick} vs ${botMove})`);
    else if (outcome === "DRAW") { p.balance = Number((p.balance + chk.bet).toFixed(2)); addHist(p, `🤝 RPS Draw: ₹${chk.bet}`); }
    else markLoss(p, chk.bet, `RPS (${pick} vs ${botMove})`);

    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, botMove, outcome, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 12. NEW GAME #9: 🔢 LUCKY KENO (1–10) ----
  if (action === "keno_play") {
    const chk = checkPlayable("keno", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const picks = [...new Set(toArr(body.picks).map((n) => parseInt(n, 10)).filter((n) => n >= 1 && n <= 10))].slice(0, 3);
    if (picks.length === 0) return res.status(200).json({ ok: false, error: "Pick 1 to 3 numbers!" });

    const drawn = [];
    while (drawn.length < 3) {
      const n = Math.floor(1 + Math.random() * 10);
      if (!drawn.includes(n)) drawn.push(n);
    }
    const hits = picks.filter((n) => drawn.includes(n)).length;
    const payTable = {
      1: [0, 2.8],
      2: [0, 1.2, 5.5],
      3: [0, 0.5, 2.4, 8.5]
    };
    const mult = (payTable[picks.length] && payTable[picks.length][hits]) || 0;
    const winAmt = Number((chk.bet * mult).toFixed(2));

    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (winAmt >= chk.bet) markWin(p, winAmt, `Keno (${hits}/${picks.length} hits ${mult}x)`);
    else { p.balance = Number((p.balance + winAmt).toFixed(2)); markLoss(p, Number((chk.bet - winAmt).toFixed(2)), `Keno (${hits} hits)`); }

    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, drawn, hits, mult, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 13. NEW GAME #10: 🎁 MYSTERY CHEST HUNT ----
  if (action === "chest_play") {
    const chk = checkPlayable("chest", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const pick = Math.min(2, Math.max(0, parseInt(body.pick, 10) || 0));
    const wins = Math.random() * 100 < winRatePct;
    const winMults = [1.5, 2.0, 3.0, 5.0];
    const loseMults = [0, 0, 0.4];
    const chests = [0, 0, 0];
    const chosenMult = wins ? winMults[Math.floor(Math.random() * winMults.length)] : loseMults[Math.floor(Math.random() * loseMults.length)];
    chests[pick] = chosenMult;
    for (let i = 0; i < 3; i++) {
      if (i !== pick) chests[i] = i === (pick + 1) % 3 ? (wins ? 0 : 3.0) : (Math.random() < 0.5 ? 0 : 1.8);
    }

    const winAmt = Number((chk.bet * chosenMult).toFixed(2));
    p.balance = Number((p.balance - chk.bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (winAmt >= chk.bet) markWin(p, winAmt, `Mystery Chest (${chosenMult}x)`);
    else { p.balance = Number((p.balance + winAmt).toFixed(2)); markLoss(p, Number((chk.bet - winAmt).toFixed(2)), `Mystery Chest (${chosenMult}x)`); }

    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, chests, mult: chosenMult, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 14. CLASSIC: MINES 5x5, CHICKEN ROAD, COLOR WHEEL, SLOTS ----
  if (action === "mines_start") {
    const chk = checkPlayable("mines", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const bombCount = [1, 3, 5, 10].includes(Number(body.bombs)) ? Number(body.bombs) : 3;
    const bombs = [];
    while (bombs.length < bombCount) { const i = Math.floor(Math.random() * 25); if (!bombs.includes(i)) bombs.push(i); }
    p.balance = Number((p.balance - chk.bet).toFixed(2)); p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    await Promise.all([fb(`${basePath}/playersMap/${uid}`, "PUT", p), fb(`${basePath}/miniGames/${uid}_mines`, "PUT", { bet: chk.bet, bombCount, bombs, opened: [], status: "ACTIVE" })]);
    return res.status(200).json({ ok: true, balance: p.balance, bombCount, nextMult: calcMinesMultiplier(1, bombCount) });
  }

  if (action === "mines_tap") {
    const g = await fb(`${basePath}/miniGames/${uid}_mines`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "Start Mines first!" });
    const idx = parseInt(body.idx, 10);
    const opened = toArr(g.opened).map(Number), bombs = toArr(g.bombs).map(Number);
    if (opened.includes(idx)) return res.status(200).json({ ok: false, error: "Already opened" });
    if (bombs.includes(idx)) {
      g.status = "BOOM"; markLoss(p, g.bet, "Mines Bomb");
      await Promise.all([fb(`${basePath}/miniGames/${uid}_mines`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
      return res.status(200).json({ ok: true, hitBomb: true, bombs, balance: p.balance, history: p.history.slice(0, 15) });
    }
    opened.push(idx); g.opened = opened;
    const mult = calcMinesMultiplier(opened.length, g.bombCount);
    await fb(`${basePath}/miniGames/${uid}_mines`, "PUT", g);
    return res.status(200).json({ ok: true, hitBomb: false, opened, mult, nextMult: calcMinesMultiplier(opened.length + 1, g.bombCount), currentWin: Number((g.bet * mult).toFixed(2)) });
  }

  if (action === "mines_cashout") {
    const g = await fb(`${basePath}/miniGames/${uid}_mines`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "No active round!" });
    const opened = toArr(g.opened).map(Number), bombs = toArr(g.bombs).map(Number);
    g.status = "CASHED";
    const mult = opened.length > 0 ? calcMinesMultiplier(opened.length, g.bombCount) : 1.0;
    const won = Number((g.bet * mult).toFixed(2));
    if (opened.length > 0) markWin(p, won, `Mines (${mult}x)`);
    else { p.balance = Number((p.balance + g.bet).toFixed(2)); addHist(p, `🔄 Mines Cancelled: ₹${g.bet}`); }
    await Promise.all([fb(`${basePath}/miniGames/${uid}_mines`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
    return res.status(200).json({ ok: true, won, mult, bombs, balance: p.balance, history: p.history.slice(0, 15) });
  }

  if (action === "chicken_start") {
    const chk = checkPlayable("chicken", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    let hitLane = 7;
    for (let l = 1; l <= 6; l++) { if (Math.random() < (100 - winRatePct) * 0.0062 + l * 0.032) { hitLane = l; break; } }
    p.balance = Number((p.balance - chk.bet).toFixed(2)); p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    await Promise.all([fb(`${basePath}/playersMap/${uid}`, "PUT", p), fb(`${basePath}/miniGames/${uid}_chicken`, "PUT", { bet: chk.bet, lane: 0, hitLane, status: "ACTIVE" })]);
    return res.status(200).json({ ok: true, balance: p.balance, lane: 0, mult: 1.0, nextMult: CHICKEN_MULTS[1] });
  }

  if (action === "chicken_step") {
    const g = await fb(`${basePath}/miniGames/${uid}_chicken`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "Start Chicken Road first!" });
    const nl = numOrDef(g.lane, 0) + 1;
    if (nl === numOrDef(g.hitLane, 2)) {
      g.status = "HIT"; g.lane = nl; markLoss(p, g.bet, `Chicken Hit Lane #${nl}`);
      await Promise.all([fb(`${basePath}/miniGames/${uid}_chicken`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
      return res.status(200).json({ ok: true, hit: true, lane: nl, balance: p.balance, history: p.history.slice(0, 15) });
    }
    g.lane = nl; const mult = CHICKEN_MULTS[Math.min(nl, 6)]; const cw = Number((g.bet * mult).toFixed(2));
    if (nl >= 6) {
      g.status = "WON"; markWin(p, cw, `Chicken Cleared (8.8x)`);
      await Promise.all([fb(`${basePath}/miniGames/${uid}_chicken`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
      return res.status(200).json({ ok: true, hit: false, cleared: true, lane: 6, mult, won: cw, balance: p.balance, history: p.history.slice(0, 15) });
    }
    await fb(`${basePath}/miniGames/${uid}_chicken`, "PUT", g);
    return res.status(200).json({ ok: true, hit: false, cleared: false, lane: nl, mult, nextMult: CHICKEN_MULTS[nl + 1], currentWin: cw });
  }

  if (action === "chicken_cashout") {
    const g = await fb(`${basePath}/miniGames/${uid}_chicken`, "GET");
    if (!g || g.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "No active round!" });
    g.status = "CASHED"; const l = numOrDef(g.lane, 0); const mult = CHICKEN_MULTS[Math.min(l, 6)]; const won = Number((g.bet * mult).toFixed(2));
    if (l > 0) markWin(p, won, `Chicken (${mult}x)`);
    else { p.balance = Number((p.balance + g.bet).toFixed(2)); addHist(p, `🔄 Chicken Cancelled: ₹${g.bet}`); }
    await Promise.all([fb(`${basePath}/miniGames/${uid}_chicken`, "PUT", g), fb(`${basePath}/playersMap/${uid}`, "PUT", p)]);
    return res.status(200).json({ ok: true, won, mult, balance: p.balance, history: p.history.slice(0, 15) });
  }

  if (action === "color_spin") {
    const chk = checkPlayable("color", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const pick = String(body.pick || "RED").toUpperCase();
    const wantsWin = Math.random() * 100 < (pick === "GREEN" ? winRatePct * 0.22 : winRatePct);
    const others = ["RED", "BLACK", "GREEN"].filter((c) => c !== pick);
    const landed = wantsWin ? pick : (Math.random() < 0.88 ? (others.includes("RED") ? "RED" : "BLACK") : others[others.length - 1]);
    const won = landed === pick, mult = landed === "GREEN" ? 8 : 1.9, winAmt = won ? Number((chk.bet * mult).toFixed(2)) : 0;
    p.balance = Number((p.balance - chk.bet).toFixed(2)); p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (won) markWin(p, winAmt, `Color Wheel (${landed})`); else markLoss(p, chk.bet, `Color Wheel (${landed})`);
    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, landed, won, mult, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  if (action === "slots_spin") {
    const chk = checkPlayable("slots", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    let r1, r2, r3, mult = 0; const roll = Math.random() * 100;
    if (roll < winRatePct * 0.14) { r1 = r2 = r3 = "7️⃣"; mult = 10; }
    else if (roll < winRatePct * 0.35) { r1 = r2 = r3 = "💎"; mult = 5; }
    else if (roll < winRatePct * 0.7) { const s = SLOT_SYMBOLS[Math.floor(Math.random() * 3)]; r1 = r2 = r3 = s; mult = 2.5; }
    else if (roll < winRatePct) { const s = SLOT_SYMBOLS[Math.floor(Math.random() * 4)]; r1 = s; r2 = s; r3 = SLOT_SYMBOLS[(SLOT_SYMBOLS.indexOf(s) + 1) % 4]; mult = 1.4; }
    else { r1 = SLOT_SYMBOLS[Math.floor(Math.random() * 5)]; r2 = SLOT_SYMBOLS[(SLOT_SYMBOLS.indexOf(r1) + 1) % 5]; r3 = SLOT_SYMBOLS[(SLOT_SYMBOLS.indexOf(r2) + 1) % 5]; }
    const winAmt = mult > 0 ? Number((chk.bet * mult).toFixed(2)) : 0;
    p.balance = Number((p.balance - chk.bet).toFixed(2)); p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    if (winAmt > 0) markWin(p, winAmt, `Mega Slots (${mult}x)`); else markLoss(p, chk.bet, "Mega Slots");
    await fb(`${basePath}/playersMap/${uid}`, "PUT", p);
    return res.status(200).json({ ok: true, reels: [r1, r2, r3], mult, winAmt, balance: p.balance, history: p.history.slice(0, 15) });
  }

  // ---- 15. PVP 1v1 MULTIPLAYER (OX + 2-DICE BATTLE) ----
  if (action === "pvp_list") {
    const allRooms = (await fb(`${basePath}/pvpRooms`, "GET")) || {};
    const now = Date.now();
    const list = Object.values(allRooms)
      .filter((r) => r && now - numOrDef(r.createdAt, 0) < 45 * 60 * 1000)
      .filter((r) => r.status === "WAITING" || (r.status === "ACTIVE" && (String(r.p1Id) === uid || String(r.p2Id) === uid)))
      .sort((a, x) => numOrDef(x.createdAt, 0) - numOrDef(a.createdAt, 0)).slice(0, 20);
    return res.status(200).json({ ok: true, rooms: list, balance: p.balance });
  }

  if (action === "pvp_create") {
    const game = String(body.game || "ox").toLowerCase() === "dice" ? "dice" : "ox";
    const chk = checkPlayable(game === "ox" ? "pvp_ox" : "pvp_dice", body.bet);
    if (!chk.ok) return res.status(200).json(chk);
    const roomId = "PVP" + Math.floor(100000 + Math.random() * 900000);
    const winPot = Number((chk.bet * 1.9).toFixed(2));
    p.balance = Number((p.balance - chk.bet).toFixed(2)); p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    const room = { id: roomId, game, bet: chk.bet, winPot, p1Id: uid, p1Name: p.name, p2Id: "", p2Name: "", status: "WAITING", board: ["","","","","","","","",""], turn: "X", createdAt: Date.now() };
    await Promise.all([fb(`${basePath}/playersMap/${uid}`, "PUT", p), fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room)]);
    return res.status(200).json({ ok: true, room, balance: p.balance });
  }

  if (action === "pvp_cancel") {
    const roomId = String(body.roomId || "");
    const room = await fb(`${basePath}/pvpRooms/${roomId}`, "GET");
    if (!room || room.status !== "WAITING") return res.status(200).json({ ok: false, error: "Room closed!" });
    if (String(room.p1Id) !== uid && !isOwner) return res.status(200).json({ ok: false, error: "Host only!" });
    room.status = "CANCELLED";
    const hostP = String(room.p1Id) === uid ? p : (await fb(`${basePath}/playersMap/${room.p1Id}`, "GET"));
    if (hostP) { hostP.balance = Number((numOrDef(hostP.balance, 0) + room.bet).toFixed(2)); await fb(`${basePath}/playersMap/${room.p1Id}`, "PUT", hostP); }
    await fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room);
    return res.status(200).json({ ok: true, balance: String(room.p1Id) === uid ? hostP.balance : p.balance });
  }

  if (action === "pvp_join") {
    const roomId = String(body.roomId || "");
    const room = await fb(`${basePath}/pvpRooms/${roomId}`, "GET");
    if (!room || room.status !== "WAITING") return res.status(200).json({ ok: false, error: "Room unavailable!" });
    if (String(room.p1Id) === uid) return res.status(200).json({ ok: false, error: "Own room!" });
    if (p.balance < room.bet) return res.status(200).json({ ok: false, error: `Need ₹${room.bet}!` });
    p.balance = Number((p.balance - room.bet).toFixed(2)); p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    room.p2Id = uid; room.p2Name = p.name;

    if (room.game === "dice") {
      const d1a = Math.floor(1 + Math.random() * 6), d1b = Math.floor(1 + Math.random() * 6);
      const d2a = Math.floor(1 + Math.random() * 6), d2b = Math.floor(1 + Math.random() * 6);
      const s1 = d1a + d1b, s2 = d2a + d2b;
      room.p1Dice = [d1a, d1b]; room.p2Dice = [d2a, d2b]; room.p1Score = s1; room.p2Score = s2; room.status = "ENDED";
      const p1 = (await fb(`${basePath}/playersMap/${room.p1Id}`, "GET")) || { id: room.p1Id, name: room.p1Name, balance: 0, history: [] };
      if (s1 === s2) { room.winnerId = "DRAW"; p1.balance = Number((numOrDef(p1.balance, 0) + room.bet).toFixed(2)); p.balance = Number((p.balance + room.bet).toFixed(2)); }
      else {
        const p1Won = s1 > s2; room.winnerId = p1Won ? String(room.p1Id) : uid; room.winnerName = p1Won ? room.p1Name : p.name;
        markWin(p1Won ? p1 : p, room.winPot, "PvP Dice"); markLoss(p1Won ? p : p1, room.bet, "PvP Dice");
      }
      await Promise.all([fb(`${basePath}/playersMap/${room.p1Id}`, "PUT", p1), fb(`${basePath}/playersMap/${uid}`, "PUT", p), fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room)]);
      return res.status(200).json({ ok: true, room, balance: p.balance, history: p.history.slice(0, 15) });
    }
    room.status = "ACTIVE"; room.board = ["","","","","","","","",""]; room.turn = "X";
    await Promise.all([fb(`${basePath}/playersMap/${uid}`, "PUT", p), fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room)]);
    return res.status(200).json({ ok: true, room, balance: p.balance });
  }

  if (action === "pvp_state") {
    const room = await fb(`${basePath}/pvpRooms/${String(body.roomId || "")}`, "GET");
    if (!room) return res.status(200).json({ ok: false, error: "Not found" });
    room.board = normalizeOxBoard(room.board);
    return res.status(200).json({ ok: true, room, balance: p.balance, history: p.history.slice(0, 15) });
  }

  if (action === "pvp_ox_move") {
    const roomId = String(body.roomId || ""), idx = parseInt(body.idx, 10);
    const room = await fb(`${basePath}/pvpRooms/${roomId}`, "GET");
    if (!room || room.status !== "ACTIVE") return res.status(200).json({ ok: false, error: "Ended!" });
    if (uid !== (room.turn === "X" ? String(room.p1Id) : String(room.p2Id))) return res.status(200).json({ ok: false, error: "Wait for opponent!" });
    const board = normalizeOxBoard(room.board);
    if (isNaN(idx) || idx < 0 || idx > 8 || board[idx] !== "") return res.status(200).json({ ok: false, error: "Taken!" });
    board[idx] = room.turn; room.board = board;
    const winMark = checkOxWin(board);
    if (winMark) {
      room.status = "ENDED";
      const p1 = String(room.p1Id) === uid ? p : (await fb(`${basePath}/playersMap/${room.p1Id}`, "GET")) || { id: room.p1Id, name: room.p1Name, balance: 0, history: [] };
      const p2 = String(room.p2Id) === uid ? p : (await fb(`${basePath}/playersMap/${room.p2Id}`, "GET")) || { id: room.p2Id, name: room.p2Name, balance: 0, history: [] };
      if (winMark === "DRAW") { room.winnerId = "DRAW"; p1.balance = Number((numOrDef(p1.balance, 0) + room.bet).toFixed(2)); p2.balance = Number((numOrDef(p2.balance, 0) + room.bet).toFixed(2)); }
      else {
        const winP = winMark === "X" ? p1 : p2, loseP = winMark === "X" ? p2 : p1;
        room.winnerId = String(winP.id); room.winnerName = winP.name;
        markWin(winP, room.winPot, "PvP OX"); markLoss(loseP, room.bet, "PvP OX");
      }
      await Promise.all([fb(`${basePath}/playersMap/${p1.id}`, "PUT", p1), fb(`${basePath}/playersMap/${p2.id}`, "PUT", p2), fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room)]);
      return res.status(200).json({ ok: true, room, balance: String(p1.id) === uid ? p1.balance : p2.balance, history: (String(p1.id) === uid ? p1.history : p2.history).slice(0, 15) });
    }
    room.turn = room.turn === "X" ? "O" : "X";
    await fb(`${basePath}/pvpRooms/${roomId}`, "PUT", room);
    return res.status(200).json({ ok: true, room, balance: p.balance });
  }

  return res.status(200).json({ ok: false, error: "Unknown action" });
}