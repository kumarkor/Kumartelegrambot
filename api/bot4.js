// ============================================================================
// 👑 FILE: api/bot4.js — TURBO 24/7 STYLISH GROUP GAME BOT OS v2 (0% BUG) 👑
// Endpoint: https://kumartelegrambot.vercel.app/api/bot4
//
// FIXES & UPGRADES:
// - FIXED: Firebase empty-array crash on Mines/OX/Aviator (safe `toArr()` everywhere)
// - FIXED: Ultra-fast `<1s` `connect_bot` / `set_premium` / `delete_bot` response
//   so Bots.Business Maker Bot ALWAYS receives `{ ok: true, success: true }`!
// - ADDED: `❌ Cancel & Refund ₹` button on ALL Solo & Multiplayer games!
// - ADDED: 3 New Games — 🐔 Chicken Road, 🃏 Hi-Lo Cards, 🎡 Color Roulette!
// - ADDED: 1-Tap Quick Bet Buttons in DM + Live Win Streaks & Player Rank Badges!
// - STRICT: 100% Real ₹ Wallet (UPI ID + QR Code Top-Up • Zero Coins • Zero Free ₹)
// ============================================================================

const PRIMARY_FIREBASE_URL = "https://kumarkorapp-default-rtdb.asia-southeast1.firebasedatabase.app";
const MIRROR_FIREBASE_URL = "https://kurmuryatelegrambot-default-rtdb.firebaseio.com";
const VERIFY_WEB_BASE = "https://verification-sigma-flax.vercel.app/";
const VERIFY_API_BASE = "https://verification-sigma-flax.vercel.app/api/verify";
const MASTER_ADMIN = "7335163273";
const MASTER_PREMIUM_KEY = "KUMARPRO252010";
const BOT_TYPE_TAG = "GROUP_GAME_PRO";

const TG_EFFECTS = {
  PARTY: "5046509860389126442",
  FIRE: "5104841245755180586",
  HEART: "5159385139981059251",
  LIKE: "5107584321108051014"
};

const DUEL_TYPES = {
  dice: { emoji: "🎲", name: "Dice Duel" },
  dart: { emoji: "🎯", name: "Dart Duel" },
  foot: { emoji: "⚽", name: "Football Duel" },
  basket: { emoji: "🏀", name: "Basketball Duel" },
  bowl: { emoji: "🎳", name: "Bowling Duel" }
};

const MINES_MULTIPLIERS = [1.0, 1.2, 1.48, 1.85, 2.35, 3.05, 4.0, 5.4, 7.5, 10.5, 15.0, 22.0, 35.0];
const AVIATOR_STEPS = [1.0, 1.2, 1.5, 1.9, 2.5, 3.4, 4.8, 7.0, 10.5, 16.0];
const CHICKEN_STEPS = [1.0, 1.25, 1.6, 2.2, 3.2, 5.0, 8.5];
const HILO_MULTS = [1.0, 1.35, 1.85, 2.6, 3.8, 5.8, 9.0];
const CARD_RANKS = ["", "", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const CARD_SUITS = ["♠️", "♥️", "♦️", "♣️"];

// ============================================================================
// 0. TURBO IN-MEMORY CACHE (0ms DEDUP + HOT CONFIG)
// ============================================================================
const RAM_SEEN_UPDATES = new Map();
const RAM_CONFIG_CACHE = new Map();
const CONFIG_TTL_MS = 15000;

function isDupUpdate(botId, updateId) {
  if (!updateId) return false;
  const k = `${botId}:${updateId}`;
  const now = Date.now();
  if (RAM_SEEN_UPDATES.has(k)) return true;
  RAM_SEEN_UPDATES.set(k, now);
  if (RAM_SEEN_UPDATES.size > 500) {
    for (const [key, ts] of RAM_SEEN_UPDATES.entries()) {
      if (now - ts > 120000) RAM_SEEN_UPDATES.delete(key);
    }
  }
  return false;
}

function getHotConfig(botId) {
  const e = RAM_CONFIG_CACHE.get(String(botId));
  if (!e) return null;
  if (Date.now() - e.at > CONFIG_TTL_MS) {
    RAM_CONFIG_CACHE.delete(String(botId));
    return null;
  }
  return e;
}

function setHotConfig(botId, dbUrl, basePath, cfg) {
  RAM_CONFIG_CACHE.set(String(botId), { dbUrl, basePath, cfg, at: Date.now() });
}

function clearHotConfig(botId) {
  RAM_CONFIG_CACHE.delete(String(botId));
}

// ============================================================================
// 1. SAFE ARRAY NORMALIZERS, FORMATTING & RANK UTILITIES
// ============================================================================
function toArr(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter((x) => x !== undefined && x !== null);
  if (typeof val === "object") return Object.values(val).filter((x) => x !== undefined && x !== null);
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

function escHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function fmtRs(val) {
  const n = Number(val || 0);
  if (isNaN(n)) return "0";
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.00$/, "");
}

function numOrDef(val, defVal) {
  const n = Number(val);
  return val !== undefined && val !== null && val !== "" && !isNaN(n) ? n : defVal;
}

function sleepMs(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function maskName(name) {
  const s = String(name || "Player").trim();
  if (s.length <= 2) return s + "***";
  return s.slice(0, 2) + "***" + s.slice(-1);
}

function getPlayerRank(wins) {
  const w = numOrDef(wins, 0);
  if (w >= 100) return "👑 Arena Legend";
  if (w >= 50) return "💎 Diamond Pro";
  if (w >= 20) return "🥇 Gold Striker";
  if (w >= 5) return "🥈 Silver Challenger";
  return "🥉 Bronze Rookie";
}

function drawRandomCard() {
  const val = Math.floor(2 + Math.random() * 13); // 2..14 (14 = Ace)
  const suit = CARD_SUITS[Math.floor(Math.random() * CARD_SUITS.length)];
  return { val, label: `${CARD_RANKS[val]}${suit}` };
}

function formatIstShort(epochMs) {
  const d = new Date(Number(epochMs || Date.now()) + 5.5 * 60 * 60 * 1000);
  let h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${String(h).padStart(2, "0")}:${m} ${ap}`;
}

function addHistory(p, entry) {
  const arr = toArr(p.history);
  arr.unshift(`[${formatIstShort(Date.now())}] ${entry}`);
  p.history = arr.slice(0, 25);
}

function recordWin(p, amount, label) {
  p.balance = Number((numOrDef(p.balance, 0) + amount).toFixed(2));
  p.totalWon = Number((numOrDef(p.totalWon, 0) + amount).toFixed(2));
  p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
  p.winStreak = numOrDef(p.winStreak, 0) + 1;
  if (p.winStreak > numOrDef(p.bestStreak, 0)) p.bestStreak = p.winStreak;
  addHistory(p, `🏆 ${label}: +₹${fmtRs(amount)}`);
}

function recordLoss(p, bet, label) {
  p.totalLost = Number((numOrDef(p.totalLost, 0) + bet).toFixed(2));
  p.winStreak = 0;
  addHistory(p, `❌ ${label}: -₹${fmtRs(bet)}`);
}

function isBotOwner(b, uid) {
  const s = String(uid);
  const ow = String(b.owner || b.adminId || MASTER_ADMIN);
  return s === ow || s === MASTER_ADMIN;
}

function isPremiumActive(b) {
  if (!b || !b.isPremium) return false;
  if (b.premiumExpiresAt && Number(b.premiumExpiresAt) > 0) {
    return Date.now() < Number(b.premiumExpiresAt);
  }
  return true;
}

function calcPotAfterFee(totalPot, feePct) {
  const fee = Math.min(30, Math.max(0, numOrDef(feePct, 5)));
  return Number((totalPot * (1 - fee / 100)).toFixed(2));
}

function parseCommand(rawText) {
  const trimmed = String(rawText || "").trim();
  if (!trimmed.startsWith("/")) return { cmd: "", args: [] };
  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].split("@")[0].toLowerCase();
  return { cmd, args: parts.slice(1) };
}

function validateBetAmount(b, rawArg, userBalance) {
  const minBet = numOrDef(b.minBet, 5);
  const maxBet = numOrDef(b.maxBet, 5000);
  const amt = parseFloat(rawArg);
  if (isNaN(amt) || amt <= 0) {
    return { ok: false, error: `⚠️ Please enter a valid ₹ bet amount! (Min ₹${fmtRs(minBet)} – Max ₹${fmtRs(maxBet)})` };
  }
  if (amt < minBet || amt > maxBet) {
    return { ok: false, error: `⚠️ Allowed Bet Range: <code>₹${fmtRs(minBet)} – ₹${fmtRs(maxBet)}</code>` };
  }
  if (userBalance < amt) {
    return { ok: false, error: `❌ <b>Insufficient Wallet Balance!</b>\n💰 Your Balance: <code>₹${fmtRs(userBalance)}</code> | Needed: <code>₹${fmtRs(amt)}</code>\n👉 Open Bot DM & tap <b>➕ Top Up (UPI / QR)</b> to add ₹!` };
  }
  return { ok: true, amount: Number(amt.toFixed(2)) };
}

// ============================================================================
// 2. 1-USER 1-DEVICE MINI-APP VERIFICATION (OPTIONAL SECURITY SHIELD)
// ============================================================================
function buildVerifyMiniAppKeyboard(uid, botUsername) {
  const cleanBot = String(botUsername || "Kumar_api_bot").replace(/^@/, "").trim();
  const url = `${VERIFY_WEB_BASE}?userid=${encodeURIComponent(String(uid))}&bot=${encodeURIComponent(cleanBot)}`;
  return {
    inline_keyboard: [
      [{ text: "🛡️ Open Device Verification Mini App", web_app: { url } }],
      [{ text: "✅ I Have Verified — Unlock", callback_data: "VERIFY_CHECK_ME" }]
    ]
  };
}

async function checkDeviceVerifyApi(uid, botUsername) {
  try {
    const cleanBot = String(botUsername || "Kumar_api_bot").replace(/^@/, "").trim();
    const res = await fetch(`${VERIFY_API_BASE}?userid=${encodeURIComponent(String(uid))}&bot=${encodeURIComponent(cleanBot)}`, {
      method: "GET",
      headers: { Accept: "application/json" }
    });
    const data = await res.json();
    if (res.status === 403 || data.code === 403 || data.banned === true || data.status === "banned") {
      return { allowed: false, banned: true, verified: false, deviceId: data.deviceId || "DEV-BANNED" };
    }
    if (data.ok === true && (data.verified === true || data.status === "verified" || data.status === "already_verified")) {
      return { allowed: true, banned: false, verified: true, deviceId: data.deviceId || "DEV-VERIFIED" };
    }
    return { allowed: false, banned: false, verified: false, deviceId: "" };
  } catch (e) {
    return { allowed: false, banned: false, verified: false, deviceId: "" };
  }
}

// ============================================================================
// 3. ATOMIC FIREBASE LAYER (ULTRA-FAST TARGETED READS)
// ============================================================================
async function fbRequest(baseUrl, path, method = "GET", data = null) {
  try {
    const clean = String(path).replace(/^\/+|\/+$/g, "");
    const opts = { method, headers: { "Content-Type": "application/json" } };
    if (data !== null && method !== "GET" && method !== "DELETE") opts.body = JSON.stringify(data);
    const res = await fetch(`${baseUrl}/${clean}.json`, opts);
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function loadBotConfigFast(botId, bypass = false) {
  if (!bypass) {
    const hot = getHotConfig(botId);
    if (hot) return hot;
  }
  let cfg = await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${botId}/botConfig`, "GET");
  if (cfg && cfg.token) {
    const bp = `kumar_cloud/bots/${botId}`;
    setHotConfig(botId, PRIMARY_FIREBASE_URL, bp, cfg);
    return { dbUrl: PRIMARY_FIREBASE_URL, basePath: bp, cfg };
  }
  cfg = await fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${botId}/botConfig`, "GET");
  if (cfg && cfg.token) {
    const bp = `kumar_cloud/bots/${botId}`;
    setHotConfig(botId, MIRROR_FIREBASE_URL, bp, cfg);
    return { dbUrl: MIRROR_FIREBASE_URL, basePath: bp, cfg };
  }
  return null;
}

async function saveBotConfig(dbUrl, basePath, botId, cfg) {
  setHotConfig(botId, dbUrl, basePath, cfg);
  await fbRequest(dbUrl, `${basePath}/botConfig`, "PUT", cfg);
}

async function loadUserFast(dbUrl, basePath, uid) {
  return await fbRequest(dbUrl, `${basePath}/playersMap/${uid}`, "GET");
}

async function saveUserFast(dbUrl, basePath, uid, pObj) {
  await fbRequest(dbUrl, `${basePath}/playersMap/${uid}`, "PUT", pObj);
}

async function loadGame(dbUrl, basePath, gameId) {
  return await fbRequest(dbUrl, `${basePath}/games/${gameId}`, "GET");
}

async function saveGame(dbUrl, basePath, gameId, gObj) {
  await fbRequest(dbUrl, `${basePath}/games/${gameId}`, "PUT", gObj);
}

// ============================================================================
// 4. TELEGRAM API HELPERS
// ============================================================================
async function tgPost(token, method, payload = {}) {
  if (!token) return { ok: false };
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (e) {
    return { ok: false, description: e.message };
  }
}

function sendChatAction(token, chatId, action = "typing") {
  if (!token || !chatId) return;
  tgPost(token, "sendChatAction", { chat_id: String(chatId), action }).catch(() => {});
}

async function sendBotMsg(token, chatId, htmlText, replyMarkup = null, effectId = null, protect = false) {
  if (!token || !chatId) return { ok: false };
  const payload = { chat_id: String(chatId), text: htmlText, parse_mode: "HTML", disable_web_page_preview: true };
  if (protect) payload.protect_content = true;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  if (effectId) payload.message_effect_id = effectId;

  const res = await tgPost(token, "sendMessage", payload);
  if ((!res || !res.ok) && effectId) {
    delete payload.message_effect_id;
    return await tgPost(token, "sendMessage", payload);
  }
  return res;
}

async function sendBotPhoto(token, chatId, photoId, captionHtml, replyMarkup = null, protect = false) {
  if (!token || !chatId || !photoId) return await sendBotMsg(token, chatId, captionHtml, replyMarkup, null, protect);
  const payload = { chat_id: String(chatId), photo: String(photoId), caption: captionHtml || "", parse_mode: "HTML" };
  if (protect) payload.protect_content = true;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  const res = await tgPost(token, "sendPhoto", payload);
  if (!res || !res.ok) return await sendBotMsg(token, chatId, captionHtml, replyMarkup, null, protect);
  return res;
}

async function sendBotVideo(token, chatId, videoId, captionHtml, replyMarkup = null, protect = false) {
  if (!token || !chatId || !videoId) return await sendBotMsg(token, chatId, captionHtml, replyMarkup, null, protect);
  const payload = { chat_id: String(chatId), video: String(videoId), caption: captionHtml || "", parse_mode: "HTML" };
  if (protect) payload.protect_content = true;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return await tgPost(token, "sendVideo", payload);
}

async function sendAnimatedEmoji(token, chatId, emoji = "🎲") {
  const res = await tgPost(token, "sendDice", { chat_id: String(chatId), emoji });
  if (res && res.ok && res.result?.dice?.value) return Number(res.result.dice.value);
  return Math.floor(1 + Math.random() * 6);
}

async function editBotMsg(token, chatId, msgId, htmlText, replyMarkup = null) {
  if (!token || !chatId || !msgId) return { ok: false };
  const payload = { chat_id: String(chatId), message_id: Number(msgId), text: htmlText, parse_mode: "HTML", disable_web_page_preview: true };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return await tgPost(token, "editMessageText", payload);
}

async function answerCb(token, cbId, text, showAlert = false) {
  if (!token || !cbId) return;
  return await tgPost(token, "answerCallbackQuery", { callback_query_id: String(cbId), text: text || "Done", show_alert: Boolean(showAlert) });
}

async function sendDocFile(token, chatId, filename, contentStr, mime, caption) {
  try {
    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("caption", caption || "💾 Export");
    form.append("parse_mode", "HTML");
    form.append("document", new Blob([contentStr], { type: mime || "application/json" }), filename);
    const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: "POST", body: form });
    return await res.json();
  } catch (e) {
    return { ok: false };
  }
}

async function postToProofChannel(token, b, html) {
  if (!isPremiumActive(b) || !b.proofChannel) return;
  await sendBotMsg(token, b.proofChannel, html, null, null, false);
}

// ============================================================================
// 5. AI QUIZ GENERATOR (GEMINI 3.5 FLASH-LITE + MATH BLITZ FALLBACK)
// ============================================================================
async function generateQuizQuestion(b) {
  const ai = b.aiQuiz || {};
  if (isPremiumActive(b) && ai.enabled && ai.apiKey) {
    try {
      const model = String(ai.model || "gemini-3.5-flash-lite").trim();
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(ai.apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "Generate 1 short fun Indian GK / Cricket / Bollywood / Tech trivia question with a 1-word answer. Reply strictly JSON: {\"q\":\"...\",\"a\":\"...\"}" }] }],
          generationConfig: { maxOutputTokens: 120, temperature: 0.9 }
        })
      });
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        if (parsed.q && parsed.a) return { q: String(parsed.q), a: String(parsed.a).trim().toLowerCase(), isAi: true };
      }
    } catch (e) {}
  }

  const a = Math.floor(12 + Math.random() * 85);
  const c = Math.floor(6 + Math.random() * 45);
  const ops = [
    { q: `What is ${a} + ${c}?`, a: String(a + c) },
    { q: `What is ${a + c} - ${c}?`, a: String(a) },
    { q: `What is ${Math.floor(a / 4)} × ${Math.floor(c / 3)}?`, a: String(Math.floor(a / 4) * Math.floor(c / 3)) }
  ];
  const pick = ops[Math.floor(Math.random() * ops.length)];
  return { q: pick.q, a: pick.a, isAi: false };
}

// ============================================================================
// 6. PARALLEL FORCE-JOIN CHECKER
// ============================================================================
async function verifyForceJoinFast(token, b, p, uid, forceRefresh = false) {
  if (isBotOwner(b, uid)) return true;
  const chs = toArr(b.channels);
  if (chs.length === 0) return true;
  if (!forceRefresh && p.fjVerifiedAt && Date.now() - Number(p.fjVerifiedAt) < 180000) return true;

  const checks = await Promise.all(
    chs.map(async (ch) => {
      if (!ch || !ch.chatId) return { ch, ok: true };
      try {
        const r = await tgPost(token, "getChatMember", { chat_id: String(ch.chatId), user_id: Number(uid) });
        if (r?.ok && r.result) {
          const s = r.result.status || "left";
          return { ch, ok: s === "creator" || s === "administrator" || s === "member" || (s === "restricted" && r.result.is_member) };
        }
        return { ch, ok: true };
      } catch (e) {
        return { ch, ok: true };
      }
    })
  );
  const missing = checks.filter((x) => !x.ok).map((x) => x.ch);
  if (missing.length > 0) {
    p.fjVerifiedAt = 0;
    const ikb = missing.map((c, i) => [{ text: c.title || `📢 Join Channel #${i + 1}`, url: c.link || "https://t.me/" }]);
    ikb.push([{ text: "✅ Joined / Verify Now", callback_data: "FJ_VERIFY" }]);
    await sendBotMsg(token, uid, `⚠️ <b>JOIN REQUIRED CHANNELS TO PLAY!</b>\nJoin all channels below & tap Verify:`, { inline_keyboard: ikb });
    return false;
  }
  p.fjVerifiedAt = Date.now();
  return true;
}

// ============================================================================
// 7. SUPER STYLISH GAME RENDERERS (ALL WITH SAFE ARRAYS + CANCEL BUTTON!)
// ============================================================================
function checkOxWinner(board) {
  const b = normalizeOxBoard(board);
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  for (const [a, x, c] of lines) {
    if (b[a] && b[a] === b[x] && b[a] === b[c]) return b[a];
  }
  if (b.every((cell) => cell !== "")) return "DRAW";
  return "";
}

function renderOxBoard(g) {
  const board = normalizeOxBoard(g.board);
  const turnUser = g.turn === "X" ? `❌ ${escHtml(g.p1Name)}` : `⭕ ${escHtml(g.p2Name)}`;
  const text =
    `╔════════════════════════╗\n` +
    `   ❌⭕ <b>TIC-TAC-TOE 1v1 ARENA</b>\n` +
    `╚════════════════════════╝\n\n` +
    `⚔️ <b>${escHtml(g.p1Name)} (❌)</b>  vs  <b>${escHtml(g.p2Name)} (⭕)</b>\n` +
    `💰 <b>Winner Pot:</b> <code>₹${fmtRs(g.winPot)}</code> (Bet: ₹${fmtRs(g.bet)})\n` +
    `🎯 <b>Turn:</b> ${turnUser}`;

  const inline_keyboard = [];
  for (let r = 0; r < 3; r++) {
    const row = [];
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const cell = board[idx];
      row.push({ text: cell === "X" ? "❌" : cell === "O" ? "⭕" : "⬜", callback_data: `OX_MV|${g.id}|${idx}` });
    }
    inline_keyboard.push(row);
  }
  return { text, reply_markup: { inline_keyboard } };
}

function renderMinesBoard(g, revealAll = false) {
  const opened = toArr(g.opened).map(Number);
  const bombs = toArr(g.bombs).map(Number);
  const mult = MINES_MULTIPLIERS[Math.min(opened.length, MINES_MULTIPLIERS.length - 1)];
  const currentWin = Number((g.bet * mult).toFixed(2));
  const nextMult = MINES_MULTIPLIERS[Math.min(opened.length + 1, MINES_MULTIPLIERS.length - 1)];

  const text =
    `╔════════════════════════╗\n` +
    `   💣 <b>MINEFIELD — 4x4 ARENA</b>\n` +
    `╚════════════════════════╝\n\n` +
    `👤 <b>Player:</b> ${escHtml(g.p1Name)}\n` +
    `💵 <b>Bet:</b> <code>₹${fmtRs(g.bet)}</code> | 💣 <b>Bombs:</b> <code>${bombs.length}</code>\n` +
    `💎 <b>Diamonds Found:</b> <code>${opened.length}</code>\n` +
    `📈 <b>Multiplier:</b> <code>${mult}x</code> ➔ <b>₹${fmtRs(currentWin)}</b>\n` +
    (!revealAll ? `🔥 <i>Next Tile: ${nextMult}x • Cash Out or Cancel below!</i>` : "");

  const inline_keyboard = [];
  for (let r = 0; r < 4; r++) {
    const row = [];
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      const isBomb = bombs.includes(idx);
      const isOpen = opened.includes(idx);
      let lbl = "🟦";
      if (revealAll) {
        if (isBomb) lbl = idx === g.hitBombIdx ? "💥" : "💣";
        else if (isOpen) lbl = "💎";
        else lbl = "⬜";
      } else if (isOpen) {
        lbl = "💎";
      }
      row.push({ text: lbl, callback_data: revealAll ? "NOOP" : `MINE_TAP|${g.id}|${idx}` });
    }
    inline_keyboard.push(row);
  }

  if (!revealAll) {
    if (opened.length > 0) {
      inline_keyboard.push([{ text: `💰 CASH OUT ₹${fmtRs(currentWin)} (${mult}x)`, callback_data: `MINE_OUT|${g.id}` }]);
    } else {
      inline_keyboard.push([{ text: `❌ Cancel & Refund ₹${fmtRs(g.bet)}`, callback_data: `SOLO_CXL|${g.id}` }]);
    }
  }
  return { text, reply_markup: { inline_keyboard } };
}

function renderAviatorCard(g, statusNote = "") {
  const step = numOrDef(g.step, 0);
  const mult = AVIATOR_STEPS[Math.min(step, AVIATOR_STEPS.length - 1)];
  const nextMult = AVIATOR_STEPS[Math.min(step + 1, AVIATOR_STEPS.length - 1)];
  const curWin = Number((g.bet * mult).toFixed(2));
  const trail = "▫️".repeat(Math.min(step, 8)) + (g.status === "CRASHED" ? "💥" : "✈️");

  const text =
    `╔════════════════════════╗\n` +
    `   ✈️ <b>AVIATOR CRASH ARENA</b>\n` +
    `╚════════════════════════╝\n\n` +
    `👤 <b>Pilot:</b> ${escHtml(g.p1Name)}\n` +
    `💵 <b>Bet:</b> <code>₹${fmtRs(g.bet)}</code>\n` +
    `🚀 <b>Flight:</b> ${trail}\n` +
    `📈 <b>Altitude:</b> <code>${mult}x</code> ➔ <b>₹${fmtRs(curWin)}</b>\n` +
    (statusNote ? `\n${statusNote}` : `\n🔥 <i>Climb to ${nextMult}x or Cash Out before crash!</i>`);

  const inline_keyboard = [];
  if (g.status === "ACTIVE") {
    const row = [];
    if (step + 1 < AVIATOR_STEPS.length) row.push({ text: `🚀 Fly to ${nextMult}x`, callback_data: `AVI_FLY|${g.id}` });
    if (step > 0) row.push({ text: `💰 Cash Out ₹${fmtRs(curWin)}`, callback_data: `AVI_OUT|${g.id}` });
    else row.push({ text: `❌ Cancel (Refund ₹${fmtRs(g.bet)})`, callback_data: `SOLO_CXL|${g.id}` });
    inline_keyboard.push(row);
  }
  return { text, reply_markup: inline_keyboard.length ? { inline_keyboard } : null };
}

// NEW GAME 1: 🐔 CHICKEN ROAD ARENA
function renderChickenCard(g, statusNote = "") {
  const step = numOrDef(g.step, 0);
  const mult = CHICKEN_STEPS[Math.min(step, CHICKEN_STEPS.length - 1)];
  const nextMult = CHICKEN_STEPS[Math.min(step + 1, CHICKEN_STEPS.length - 1)];
  const curWin = Number((g.bet * mult).toFixed(2));

  let road = "";
  for (let i = 1; i <= 6; i++) {
    if (i < step) road += "✅ ";
    else if (i === step) road += g.status === "HIT" ? "💥 " : "🐔 ";
    else road += "🛣️ ";
  }

  const text =
    `╔════════════════════════╗\n` +
    `   🐔 <b>CHICKEN ROAD ARENA</b>\n` +
    `╚════════════════════════╝\n\n` +
    `👤 <b>Player:</b> ${escHtml(g.p1Name)}\n` +
    `💵 <b>Bet:</b> <code>₹${fmtRs(g.bet)}</code>\n` +
    `🚦 <b>Lanes:</b> ${road}\n` +
    `📈 <b>Current Multiplier:</b> <code>${mult}x</code> ➔ <b>₹${fmtRs(curWin)}</b>\n` +
    (statusNote ? `\n${statusNote}` : `\n🔥 <i>Cross Lane #${step + 1} for ${nextMult}x, or Cash Out!</i>`);

  const inline_keyboard = [];
  if (g.status === "ACTIVE") {
    const row = [];
    if (step < 6) row.push({ text: `🐔 Cross Lane #${step + 1} (${nextMult}x)`, callback_data: `CHK_GO|${g.id}` });
    if (step > 0) row.push({ text: `💰 Cash Out ₹${fmtRs(curWin)}`, callback_data: `CHK_OUT|${g.id}` });
    else row.push({ text: `❌ Cancel (Refund ₹${fmtRs(g.bet)})`, callback_data: `SOLO_CXL|${g.id}` });
    inline_keyboard.push(row);
  }
  return { text, reply_markup: inline_keyboard.length ? { inline_keyboard } : null };
}

// NEW GAME 2: 🃏 HIGH / LOW CARD ARENA
function renderHiLoCard(g, statusNote = "") {
  const streak = numOrDef(g.streak, 0);
  const mult = HILO_MULTS[Math.min(streak, HILO_MULTS.length - 1)];
  const nextMult = HILO_MULTS[Math.min(streak + 1, HILO_MULTS.length - 1)];
  const curWin = Number((g.bet * mult).toFixed(2));

  const text =
    `╔════════════════════════╗\n` +
    `   🃏 <b>HIGH / LOW CARD ARENA</b>\n` +
    `╚════════════════════════╝\n\n` +
    `👤 <b>Player:</b> ${escHtml(g.p1Name)}\n` +
    `💵 <b>Bet:</b> <code>₹${fmtRs(g.bet)}</code> | 🔥 <b>Chain:</b> <code>${streak}</code>\n` +
    `🃏 <b>Current Card:</b>  <b>[ ${g.cardLabel} ]</b>\n` +
    `📈 <b>Payout:</b> <code>${mult}x</code> ➔ <b>₹${fmtRs(curWin)}</b>\n` +
    (statusNote ? `\n${statusNote}` : `\n👇 <i>Will the next card be Higher or Lower? (Next: ${nextMult}x)</i>`);

  const inline_keyboard = [];
  if (g.status === "ACTIVE") {
    inline_keyboard.push([
      { text: "⬆️ HIGHER", callback_data: `HILO_G|${g.id}|HI` },
      { text: "⬇️ LOWER", callback_data: `HILO_G|${g.id}|LO` }
    ]);
    if (streak > 0) {
      inline_keyboard.push([{ text: `💰 Cash Out ₹${fmtRs(curWin)} (${mult}x)`, callback_data: `HILO_OUT|${g.id}` }]);
    } else {
      inline_keyboard.push([{ text: `❌ Cancel & Refund ₹${fmtRs(g.bet)}`, callback_data: `SOLO_CXL|${g.id}` }]);
    }
  }
  return { text, reply_markup: inline_keyboard.length ? { inline_keyboard } : null };
}

function renderBattleLobby(g, feePct) {
  const players = Object.values(g.players || {});
  const totalPot = Number((players.length * g.bet).toFixed(2));
  const winPot = calcPotAfterFee(totalPot, feePct);
  let pLines = "";
  players.forEach((pl, i) => { pLines += `${i + 1}. 🔫 <b>${escHtml(pl.name)}</b>\n`; });

  const text =
    `╔════════════════════════╗\n` +
    `   🔫 <b>BATTLE ROYALE LOBBY</b>\n` +
    `╚════════════════════════╝\n\n` +
    `💵 <b>Entry Bet:</b> <code>₹${fmtRs(g.bet)} / Player</code>\n` +
    `🏆 <b>Winner Pot:</b> <code>₹${fmtRs(winPot)}</code>\n` +
    `👥 <b>Fighters (${players.length}/10):</b>\n${pLines}\n` +
    `👇 <i>Tap Join below! Host can start or cancel anytime:</i>`;

  const inline_keyboard = [
    [{ text: `🔫 Join Battle (-₹${fmtRs(g.bet)})`, callback_data: `BAT_JOIN|${g.id}` }],
    [
      { text: "🔥 Start Battle (Host)", callback_data: `BAT_GO|${g.id}` },
      { text: "❌ Cancel & Refund All", callback_data: `BAT_CXL|${g.id}` }
    ]
  ];
  return { text, reply_markup: { inline_keyboard } };
}

// ============================================================================
// 8. KEYBOARDS & SHARED GAME STARTERS (WORKS FROM COMMANDS + 1-TAP DM BUTTONS)
// ============================================================================
function buildDmMainKeyboard(b, isOwner) {
  const rows = [
    [{ text: "🎮 All Group Games" }, { text: "💰 My Wallet" }],
    [{ text: "➕ Top Up (UPI / QR)" }, { text: "💸 Withdraw ₹" }],
    [{ text: "💣 Play Mines" }, { text: "✈️ Play Aviator" }],
    [{ text: "🐔 Play Chicken Road" }, { text: "🃏 Play Hi-Lo Cards" }],
    [{ text: "🎰 Play Slots" }, { text: "🎡 Play Color Roulette" }],
    [{ text: "🪙 Play Coin Flip" }, { text: "🏆 Top Leaderboard" }],
    [{ text: "📜 My History" }]
  ];
  if (b.deviceVerifyEnabled) rows[6].push({ text: "🛡️ Verify Device" });
  if (isOwner) rows.push([{ text: "👑 Admin Panel" }]);
  return { keyboard: rows, resize_keyboard: true };
}

function buildAdminKeyboard(b) {
  const prem = isPremiumActive(b);
  const vOn = Boolean(b.deviceVerifyEnabled);
  const sOn = Boolean(b.antiScreenshot);
  const mOn = Boolean(b.maintenance);

  return {
    keyboard: [
      [{ text: prem ? "👑 Premium Pro (ACTIVE)" : "💎 Unlock Premium" }, { text: "📊 Bot Statistics" }],
      [{ text: "💳 Set UPI ID & QR" }, { text: "🧾 Pending Top-Ups" }],
      [{ text: "💸 Pending Withdrawals" }, { text: "📉 Set Min/Max Bet & Fee" }],
      [{ text: "📉 Set Min/Max Withdraw" }, { text: "💰 Add / Cut User ₹" }],
      [{ text: "🤖 Setup AI Quiz Key" }, { text: "🏆 Set Auto Proof Channel" }],
      [{ text: "📢 Add Force Channel" }, { text: "🗑️ Clear Force Channels" }],
      [{ text: `🛡️ Anti-Screenshot: ${sOn ? "ON 🟢" : "OFF 🔴"}` }, { text: `🛡️ Device Verify: ${vOn ? "ON 🟢" : "OFF 🔴"}` }],
      [{ text: "📢 Broadcast Users & Groups" }, { text: "🚫 Ban / Unban User" }],
      [{ text: "💾 Export JSON Backup" }, { text: "📑 Export Players CSV" }],
      [{ text: `🛠️ Maintenance: ${mOn ? "ON 🔴" : "OFF 🟢"}` }, { text: "🔙 Back to Main Menu" }]
    ],
    resize_keyboard: true
  };
}

function buildCancelKeyboard() {
  return { keyboard: [[{ text: "❌ Cancel" }]], resize_keyboard: true };
}

function buildQuickBetInlineKeyboard(gameCode, b) {
  const minB = numOrDef(b.minBet, 5);
  const presets = [minB, 10, 20, 50, 100].filter((v, i, arr) => v >= minB && arr.indexOf(v) === i).slice(0, 4);
  return {
    inline_keyboard: [
      presets.map((amt) => ({ text: `₹${fmtRs(amt)}`, callback_data: `QPLAY|${gameCode}|${amt}` }))
    ]
  };
}

function getGameCommandsGuideHtml(botUname, b) {
  const minB = fmtRs(numOrDef(b.minBet, 5));
  const maxB = fmtRs(numOrDef(b.maxBet, 5000));
  return (
    `╔══════════════════════════╗\n` +
    `   🎮 <b>GROUP GAME ARENA GUIDE</b>\n` +
    `╚══════════════════════════╝\n\n` +
    `⚔️ <b>1v1 MULTIPLAYER DUELS (GROUP):</b>\n` +
    `• <code>/ox 50</code> — ❌⭕ Tic-Tac-Toe 1v1\n` +
    `• <code>/dice 50</code> — 🎲 Animated Dice Duel\n` +
    `• <code>/dart 50</code> — 🎯 Dart Bullseye Duel\n` +
    `• <code>/foot 50</code> — ⚽ Football Penalty Duel\n` +
    `• <code>/basket 50</code> — 🏀 Basketball Duel\n` +
    `• <code>/bowl 50</code> — 🎳 Bowling Strike Duel\n\n` +
    `🔥 <b>ARCADE & PARTY ARENA:</b>\n` +
    `• <code>/mines 50</code> — 💣 4x4 Minefield (Cash Out)\n` +
    `• <code>/aviator 50</code> — ✈️ Aviator Rocket Crash\n` +
    `• <code>/chicken 50</code> — 🐔 Chicken Road (Up to 8.5x!)\n` +
    `• <code>/hilo 50</code> — 🃏 High/Low Cards (Up to 9x!)\n` +
    `• <code>/color 50</code> — 🎡 Color Roulette (Red/Black/Green 8x)\n` +
    `• <code>/slot 20</code> — 🎰 Jackpot Slot (Up to 10x)\n` +
    `• <code>/flip 50</code> — 🪙 Coin Flip (1.9x)\n` +
    `• <code>/odd 50</code> | <code>/even 50</code> | <code>/guess 6 50</code>\n` +
    `• <code>/battle 50</code> — 🔫 Battle Royale (2–10 Players)\n` +
    `• <code>/quiz 20</code> — 🧠 Host-Funded Quiz Pot\n\n` +
    `💰 <b>WALLET:</b> <code>/bal</code> • <code>/top</code> • <code>/pay 50</code>\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `💵 <b>Bet Limits:</b> <code>₹${minB} – ₹${maxB}</code> | <i>All games include Cancel & Refund!</i>`
  );
}

async function launchSoloGame(dbUrl, basePath, botId, token, b, p, chatId, cUid, cName, gameCode, betArg, protectUser) {
  const vBet = validateBetAmount(b, betArg, p.balance);
  if (!vBet.ok) {
    await sendBotMsg(token, chatId, vBet.error);
    return;
  }
  const bet = vBet.amount;

  if (gameCode === "mines") {
    const gId = "MN" + Math.floor(100000 + Math.random() * 900000);
    const bombs = [];
    while (bombs.length < 3) {
      const r = Math.floor(Math.random() * 16);
      if (!bombs.includes(r)) bombs.push(r);
    }
    p.balance = Number((p.balance - bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    const gObj = { id: gId, type: "MINES", chatId, msgId: 0, p1Id: cUid, p1Name: cName, bet, bombs, opened: [], status: "ACTIVE" };
    const view = renderMinesBoard(gObj, false);
    const sent = await sendBotMsg(token, chatId, view.text, view.reply_markup, null, protectUser);
    if (sent?.ok) {
      gObj.msgId = sent.result.message_id;
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, gObj)]);
    }
    return;
  }

  if (gameCode === "aviator") {
    const gId = "AV" + Math.floor(100000 + Math.random() * 900000);
    const roll = Math.random();
    const crashAt = roll > 0.88 ? 16.0 : roll > 0.72 ? 7.0 : roll > 0.5 ? 3.4 : roll > 0.28 ? 1.9 : 1.4;
    p.balance = Number((p.balance - bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    const gObj = { id: gId, type: "AVIATOR", chatId, msgId: 0, p1Id: cUid, p1Name: cName, bet, step: 0, crashAt, status: "ACTIVE" };
    const card = renderAviatorCard(gObj);
    const sent = await sendBotMsg(token, chatId, card.text, card.reply_markup, null, protectUser);
    if (sent?.ok) {
      gObj.msgId = sent.result.message_id;
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, gObj)]);
    }
    return;
  }

  if (gameCode === "chicken") {
    const gId = "CK" + Math.floor(100000 + Math.random() * 900000);
    const hitLane = Math.floor(1 + Math.random() * 7); // 1..6 crashes on that lane, 7 = full clear!
    p.balance = Number((p.balance - bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    const gObj = { id: gId, type: "CHICKEN", chatId, msgId: 0, p1Id: cUid, p1Name: cName, bet, step: 0, hitLane, status: "ACTIVE" };
    const card = renderChickenCard(gObj);
    const sent = await sendBotMsg(token, chatId, card.text, card.reply_markup, null, protectUser);
    if (sent?.ok) {
      gObj.msgId = sent.result.message_id;
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, gObj)]);
    }
    return;
  }

  if (gameCode === "hilo") {
    const gId = "HL" + Math.floor(100000 + Math.random() * 900000);
    const first = drawRandomCard();
    p.balance = Number((p.balance - bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    const gObj = { id: gId, type: "HILO", chatId, msgId: 0, p1Id: cUid, p1Name: cName, bet, streak: 0, cardVal: first.val, cardLabel: first.label, status: "ACTIVE" };
    const card = renderHiLoCard(gObj);
    const sent = await sendBotMsg(token, chatId, card.text, card.reply_markup, null, protectUser);
    if (sent?.ok) {
      gObj.msgId = sent.result.message_id;
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, gObj)]);
    }
    return;
  }

  if (gameCode === "flip") {
    const gId = "FL" + Math.floor(100000 + Math.random() * 900000);
    p.balance = Number((p.balance - bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    const sent = await sendBotMsg(
      token,
      chatId,
      `🪙 <b>COIN FLIP ARENA (1.9x PAYOUT)</b>\n━━━━━━━━━━━━━━━━━━━━\n👤 <b>Player:</b> ${escHtml(cName)}\n💵 <b>Bet:</b> <code>₹${fmtRs(bet)}</code> ➔ 🏆 <b>Win:</b> <code>₹${fmtRs(bet * 1.9)}</code>\n\n👇 <b>Pick your side or cancel:</b>`,
      {
        inline_keyboard: [
          [{ text: "🪙 HEADS", callback_data: `FLIP_PICK|${gId}|HEADS` }, { text: "🦅 TAILS", callback_data: `FLIP_PICK|${gId}|TAILS` }],
          [{ text: `❌ Cancel & Refund ₹${fmtRs(bet)}`, callback_data: `SOLO_CXL|${gId}` }]
        ]
      },
      null,
      protectUser
    );
    if (sent?.ok) {
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, { id: gId, type: "FLIP", chatId, msgId: sent.result.message_id, p1Id: cUid, bet, status: "ACTIVE" })]);
    }
    return;
  }

  if (gameCode === "color") {
    const gId = "CL" + Math.floor(100000 + Math.random() * 900000);
    p.balance = Number((p.balance - bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    const sent = await sendBotMsg(
      token,
      chatId,
      `🎡 <b>COLOR ROULETTE ARENA</b>\n━━━━━━━━━━━━━━━━━━━━\n👤 <b>Player:</b> ${escHtml(cName)}\n💵 <b>Bet:</b> <code>₹${fmtRs(bet)}</code>\n• 🔴 Red / ⚫ Black = <code>1.9x</code>\n• 🟢 Green Jackpot = <code>8x (₹${fmtRs(bet * 8)})</code>\n\n👇 <b>Pick a color below:</b>`,
      {
        inline_keyboard: [
          [
            { text: "🔴 RED (1.9x)", callback_data: `CLR_PICK|${gId}|RED` },
            { text: "⚫ BLACK (1.9x)", callback_data: `CLR_PICK|${gId}|BLACK` }
          ],
          [{ text: "🟢 GREEN JACKPOT (8x)", callback_data: `CLR_PICK|${gId}|GREEN` }],
          [{ text: `❌ Cancel & Refund ₹${fmtRs(bet)}`, callback_data: `SOLO_CXL|${gId}` }]
        ]
      },
      null,
      protectUser
    );
    if (sent?.ok) {
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, { id: gId, type: "COLOR", chatId, msgId: sent.result.message_id, p1Id: cUid, bet, status: "ACTIVE" })]);
    }
    return;
  }

  if (gameCode === "slot") {
    p.balance = Number((p.balance - bet).toFixed(2));
    p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
    await saveUserFast(dbUrl, basePath, cUid, p);

    const val = await sendAnimatedEmoji(token, chatId, "🎰");
    await sleepMs(2100);
    let mult = 0;
    if (val === 64) mult = 10;
    else if (val === 1 || val === 22 || val === 43) mult = 5;
    else if (val % 4 === 0) mult = 1.5;

    const winAmt = mult > 0 ? Number((bet * mult).toFixed(2)) : 0;
    if (winAmt > 0) recordWin(p, winAmt, `Slot (${mult}x)`);
    else recordLoss(p, bet, "Slot Spin");
    b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;

    await Promise.all([
      saveUserFast(dbUrl, basePath, cUid, p),
      saveBotConfig(dbUrl, basePath, botId, b),
      sendBotMsg(
        token,
        chatId,
        winAmt > 0
          ? `🎰 <b>${mult === 10 ? "👑 MEGA 777 JACKPOT!!" : "SLOT WINNER!"}</b>\n👤 ${escHtml(cName)} won <code>+₹${fmtRs(winAmt)}</code> (${mult}x)!\n🔥 Streak: <code>${p.winStreak}</code> | 💰 Balance: <code>₹${fmtRs(p.balance)}</code>`
          : `🎰 <b>No match this spin!</b> (-₹${fmtRs(bet)})\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>`,
        null,
        winAmt > 0 ? TG_EFFECTS.PARTY : null
      )
    ]);
  }
}

// ============================================================================
// 9. PLAYER INITIALIZER (STRICTLY ₹0 START — ZERO FREE ₹!)
// ============================================================================
function initPlayer(existing, uid, name, uname) {
  const s = String(uid);
  if (!existing) {
    return {
      id: s,
      name: name || "Player " + s,
      username: uname || "",
      balance: 0,
      totalWon: 0,
      totalLost: 0,
      totalTopup: 0,
      totalWithdrawn: 0,
      gamesPlayed: 0,
      gamesWon: 0,
      winStreak: 0,
      bestStreak: 0,
      upiId: "",
      verified: false,
      banned: false,
      deviceId: "",
      fjVerifiedAt: 0,
      state: "IDLE",
      history: []
    };
  }
  const p = existing;
  if (name && name !== "Player") p.name = name;
  if (uname !== undefined) p.username = uname;
  if (typeof p.balance !== "number" || isNaN(p.balance)) p.balance = Number(p.balance) || 0;
  p.history = toArr(p.history);
  if (!p.state) p.state = "IDLE";
  return p;
}

// ============================================================================
// 10. MAIN VERCEL SERVERLESS HANDLER (api/bot4.js)
// ============================================================================
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const host = req.headers?.host || "kumartelegrambot.vercel.app";
  const pathOnly = (req.url || "/api/bot4").split("?")[0];
  const dynamicWebhookBase = `https://${host}${pathOnly}`;

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      success: true,
      endpoint: dynamicWebhookBase,
      botType: BOT_TYPE_TAG,
      engine: "Kurmurya TURBO v2 — 24/7 Group Game Bot (0% Bug)",
      status: "24/7_TURBO_ONLINE"
    });
  }

  let body = {};
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  } catch (e) {
    body = {};
  }
  const botId = req.query?.botId ? String(req.query.botId).trim() : "";

  // --------------------------------------------------------------------------
  // A. ULTRA-FAST MAIN BOT MAKER APIs (<1 SECOND RESPONSE SO BJS NEVER TIMES OUT!)
  // --------------------------------------------------------------------------
  if (!botId && body.action === "set_premium" && body.botId) {
    try {
      const tId = String(body.botId).trim();
      const cloud = await loadBotConfigFast(tId, true);
      if (!cloud || !cloud.cfg) return res.status(200).json({ ok: false, success: false, error: "Bot not found!" });
      const cfg = cloud.cfg;
      const enable = body.isPremium !== false;
      const days = numOrDef(body.days, 0);
      cfg.isPremium = enable;
      cfg.premiumExpiresAt = enable && days > 0 ? Date.now() + days * 24 * 60 * 60 * 1000 : 0;

      await Promise.all([
        saveBotConfig(cloud.dbUrl, cloud.basePath, tId, cfg),
        cfg.token && cfg.owner
          ? sendBotMsg(
              cfg.token,
              cfg.owner,
              enable
                ? `👑 <b>PREMIUM PRO ACTIVATED ON @${escHtml(cfg.username)}!</b>\n💎 Plan: <code>${days > 0 ? days + " Days" : "LIFETIME"}</code>`
                : `ℹ️ <b>Premium deactivated on @${escHtml(cfg.username)}.</b>`,
              buildDmMainKeyboard(cfg, true),
              TG_EFFECTS.PARTY
            )
          : Promise.resolve()
      ]);
      return res.status(200).json({ ok: true, success: true, botId: tId, isPremium: cfg.isPremium });
    } catch (e) {
      return res.status(200).json({ ok: false, success: false, error: e.message });
    }
  }

  if (!botId && body.action === "connect_bot") {
    try {
      const token = String(body.token || "").trim();
      const owner = String(body.adminId || body.owner || MASTER_ADMIN).replace(/\D/g, "");
      if (!token || !token.includes(":")) {
        return res.status(200).json({ ok: false, success: false, error: "Invalid Bot Token format!" });
      }

      const meRes = await tgPost(token, "getMe", {});
      if (!meRes || !meRes.ok || !meRes.result) {
        return res.status(200).json({ ok: false, success: false, error: meRes?.description || "Invalid Bot Token!" });
      }

      const bId = String(meRes.result.id);
      const uname = meRes.result.username || "GroupGameBot";
      const bName = meRes.result.first_name || "Group Game Arena Bot";
      const whUrl = `${dynamicWebhookBase}?botId=${encodeURIComponent(bId)}`;

      // PARALLEL STEP 1: Set Webhook + Read ONLY tiny existing `botConfig` (never whole DB!)
      const [, existingCfg] = await Promise.all([
        tgPost(token, "setWebhook", {
          url: whUrl,
          drop_pending_updates: true,
          allowed_updates: ["message", "callback_query"]
        }),
        fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}/botConfig`, "GET")
      ]);

      const isSwitching = Boolean(existingCfg && existingCfg.botType && existingCfg.botType !== BOT_TYPE_TAG);
      const keep = !isSwitching && existingCfg ? existingCfg : null;
      const grantPrem = body.isPremium === true || Boolean(keep && keep.isPremium);
      const premDays = numOrDef(body.premiumDays, 0);

      const cfg = {
        id: bId,
        botType: BOT_TYPE_TAG,
        token,
        username: uname,
        name: bName,
        owner,
        active: true,
        webhookActive: true,
        webhookUrl: whUrl,
        isPremium: grantPrem,
        premiumExpiresAt: body.isPremium === true && premDays > 0 ? Date.now() + premDays * 24 * 60 * 60 * 1000 : keep ? numOrDef(keep.premiumExpiresAt, 0) : 0,
        topupUpiId: keep ? String(keep.topupUpiId || "") : "",
        topupQrPhoto: keep ? String(keep.topupQrPhoto || "") : "",
        minTopupRs: keep ? numOrDef(keep.minTopupRs, 10) : 10,
        minWithdraw: keep ? numOrDef(keep.minWithdraw, 20) : 20,
        maxWithdraw: keep ? numOrDef(keep.maxWithdraw, 10000) : 10000,
        minBet: keep ? numOrDef(keep.minBet, 5) : 5,
        maxBet: keep ? numOrDef(keep.maxBet, 5000) : 5000,
        houseFeePct: keep ? numOrDef(keep.houseFeePct, 5) : 5,
        antiScreenshot: keep ? Boolean(keep.antiScreenshot) : false,
        deviceVerifyEnabled: keep ? Boolean(keep.deviceVerifyEnabled) : false,
        maintenance: keep ? Boolean(keep.maintenance) : false,
        proofChannel: keep ? String(keep.proofChannel || "") : "",
        channels: keep ? toArr(keep.channels) : [],
        aiQuiz: keep && keep.aiQuiz ? keep.aiQuiz : { enabled: false, apiKey: "", model: "gemini-3.5-flash-lite" },
        totalGamesPlayed: keep ? numOrDef(keep.totalGamesPlayed, 0) : 0,
        totalVolumeRs: keep ? numOrDef(keep.totalVolumeRs, 0) : 0
      };

      clearHotConfig(bId);
      setHotConfig(bId, PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}`, cfg);

      // PARALLEL STEP 2: Save config (wiping old bot node cleanly if switching type) + Notify Owner!
      const savePayload = isSwitching || !keep ? { botConfig: cfg } : cfg;
      const savePath = isSwitching || !keep ? `kumar_cloud/bots/${bId}` : `kumar_cloud/bots/${bId}/botConfig`;

      await Promise.all([
        fbRequest(PRIMARY_FIREBASE_URL, savePath, "PUT", savePayload),
        fbRequest(MIRROR_FIREBASE_URL, savePath, "PUT", savePayload),
        sendBotMsg(
          token,
          owner,
          `🎮 <b>YOUR 24/7 GROUP GAME BOT IS LIVE!</b>\n━━━━━━━━━━━━━━━━━━━━\n🏷️ <b>Bot:</b> ${escHtml(bName)} (@${escHtml(uname)})\n👑 <b>Owner ID:</b> <code>${owner}</code>\n💰 <b>Wallet:</b> <code>₹ Only (UPI & QR Top-Up)</code>\n\n👇 Send <b>/start</b> here to setup your UPI ID & QR, or add me to any Group!`,
          buildDmMainKeyboard(cfg, true),
          TG_EFFECTS.PARTY
        )
      ]);

      return res.status(200).json({
        ok: true,
        success: true,
        botId: bId,
        botName: bName,
        botUsername: uname,
        isPremium: cfg.isPremium,
        webhookUrl: whUrl
      });
    } catch (e) {
      return res.status(200).json({ ok: false, success: false, error: e.message || "Connect failed" });
    }
  }

  if (!botId && body.action === "delete_bot" && body.botId) {
    const dId = String(body.botId);
    clearHotConfig(dId);
    await Promise.all([
      fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${dId}`, "DELETE"),
      fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${dId}`, "DELETE")
    ]);
    return res.status(200).json({ ok: true, success: true });
  }

  // --------------------------------------------------------------------------
  // B. 24/7 TELEGRAM WEBHOOK HANDLER (GROUPS + PRIVATE DM)
  // --------------------------------------------------------------------------
  const upd = body;
  if (!botId || (!upd.message && !upd.callback_query)) return res.status(200).send("OK");

  const incomingUpdateId = Number(upd.update_id || 0);
  if (incomingUpdateId > 0 && isDupUpdate(botId, incomingUpdateId)) {
    return res.status(200).send("DUP_RAM");
  }

  try {
    const botCtx = await loadBotConfigFast(botId, false);
    if (!botCtx || !botCtx.cfg || !botCtx.cfg.token) return res.status(200).send("NO_BOT");

    const { dbUrl, basePath, cfg: b } = botCtx;
    const token = b.token;
    const botUsername = String(b.username || "GroupGameBot").replace(/^@/, "");
    const ownerId = String(b.owner || b.adminId || MASTER_ADMIN);
    const prem = isPremiumActive(b);

    const isCb = Boolean(upd.callback_query);
    const fromObj = isCb ? upd.callback_query.from : upd.message?.from;
    const chatObj = isCb ? upd.callback_query.message?.chat : upd.message?.chat;
    if (!fromObj || !chatObj) return res.status(200).send("OK");

    const cUid = String(fromObj.id);
    const cName = ((fromObj.first_name || "") + (fromObj.last_name ? " " + fromObj.last_name : "")).trim().replace(/[<>]/g, "") || "Player";
    const cUname = fromObj.username || "";
    const chatId = String(chatObj.id);
    const isGroup = chatObj.type === "group" || chatObj.type === "supergroup";
    const isOwner = isBotOwner(b, cUid);
    const protectUser = Boolean(b.antiScreenshot) && !isOwner && !isGroup;

    if (isGroup && !isCb && upd.message?.text?.startsWith("/")) {
      fbRequest(dbUrl, `${basePath}/groupsMap/${chatId.replace("-", "G")}`, "PUT", { id: chatId, title: chatObj.title || "Group", activeAt: Date.now() }).catch(() => {});
    }

    const rawP = await loadUserFast(dbUrl, basePath, cUid);
    const p = initPlayer(rawP, cUid, cName, cUname);
    const dmKb = buildDmMainKeyboard(b, isOwner);

    if (p.banned && !isOwner) {
      if (isCb) await answerCb(token, upd.callback_query.id, "🚫 You are BANNED!", true);
      else if (!isGroup) await sendBotMsg(token, cUid, "🚫 <b>Your account is banned.</b>");
      return res.status(200).send("BANNED");
    }

    if (b.maintenance && !isOwner) {
      if (isCb) await answerCb(token, upd.callback_query.id, "🛠️ Bot is under maintenance!", true);
      else if (!isGroup) await sendBotMsg(token, cUid, "🛠️ <b>Bot is under maintenance.</b>");
      return res.status(200).send("MAINTENANCE");
    }

    // ========================================================================
    // C. INLINE CALLBACK HANDLERS (PROTECTED BY TRY/CATCH SO BUTTONS NEVER FREEZE!)
    // ========================================================================
    if (isCb) {
      const cbq = upd.callback_query;
      const data = String(cbq.data || "").trim();
      const cbId = cbq.id;
      const msgId = cbq.message?.message_id;

      try {
        if (data === "NOOP") { await answerCb(token, cbId, "Game finished", false); return res.status(200).send("OK"); }

        // ---- 1-TAP QUICK BET LAUNCHER IN DM (`QPLAY|<game>|<amt>`) ----
        if (data.startsWith("QPLAY|")) {
          const pts = data.split("|");
          await answerCb(token, cbId, `Launching ₹${pts[2]}...`, false);
          await launchSoloGame(dbUrl, basePath, botId, token, b, p, chatId, cUid, cName, pts[1], pts[2], protectUser);
          return res.status(200).send("OK");
        }

        // ---- UNIVERSAL SOLO GAME CANCEL & REFUND (`SOLO_CXL|<gId>`) ----
        if (data.startsWith("SOLO_CXL|")) {
          const gId = data.split("|")[1];
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Game already finished!", true); return res.status(200).send("OK"); }
          if (String(g.p1Id) !== cUid && !isOwner) { await answerCb(token, cbId, "🔒 Only the player can cancel!", true); return res.status(200).send("OK"); }

          const started =
            (g.type === "MINES" && toArr(g.opened).length > 0) ||
            ((g.type === "AVIATOR" || g.type === "CHICKEN") && numOrDef(g.step, 0) > 0) ||
            (g.type === "HILO" && numOrDef(g.streak, 0) > 0);
          if (started) {
            await answerCb(token, cbId, "⚠️ Already in progress — tap Cash Out instead!", true);
            return res.status(200).send("OK");
          }

          g.status = "CANCELLED";
          const ownerP = String(g.p1Id) === cUid ? p : initPlayer(await loadUserFast(dbUrl, basePath, g.p1Id), g.p1Id, g.p1Name, "");
          ownerP.balance = Number((ownerP.balance + g.bet).toFixed(2));
          ownerP.gamesPlayed = Math.max(0, numOrDef(ownerP.gamesPlayed, 1) - 1);
          addHistory(ownerP, `🔄 Cancelled ${g.type}: Refunded ₹${fmtRs(g.bet)}`);

          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            saveUserFast(dbUrl, basePath, ownerP.id, ownerP),
            answerCb(token, cbId, `🔄 Refunded ₹${fmtRs(g.bet)}!`, true),
            editBotMsg(token, g.chatId, g.msgId, `❌ <b>${escHtml(g.type)} CANCELLED</b>\n🔄 <code>₹${fmtRs(g.bet)}</code> refunded to <b>${escHtml(ownerP.name)}</b>!\n💰 Balance: <code>₹${fmtRs(ownerP.balance)}</code>`, null)
          ]);
          return res.status(200).send("OK");
        }

        if (data === "FJ_VERIFY") {
          const ok = await verifyForceJoinFast(token, b, p, cUid, true);
          if (ok) {
            await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), answerCb(token, cbId, "✅ Verified!", true), sendBotMsg(token, cUid, `✅ <b>Verified! Ready to play!</b>`, dmKb)]);
          } else {
            await answerCb(token, cbId, "❌ Join all channels first!", true);
          }
          return res.status(200).send("OK");
        }

        if (data === "VERIFY_CHECK_ME") {
          const v = await checkDeviceVerifyApi(cUid, botUsername);
          if (v.banned) {
            p.banned = true; p.verified = false;
            await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), answerCb(token, cbId, "🚫 403 BANNED!", true)]);
            return res.status(200).send("OK");
          }
          if (v.allowed && v.verified) {
            p.verified = true; p.deviceId = v.deviceId;
            await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), answerCb(token, cbId, "✅ Verified!", true), sendBotMsg(token, cUid, `✅ <b>Device Verified (${escHtml(v.deviceId)})!</b>`, dmKb, TG_EFFECTS.PARTY)]);
            return res.status(200).send("OK");
          }
          await answerCb(token, cbId, "❌ Open Mini App first!", true);
          return res.status(200).send("OK");
        }

        // ---- 1. ACCEPT 1v1 EMOJI SPORTS DUEL ----
        if (data.startsWith("DUEL_ACC|")) {
          const gId = data.split("|")[1];
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "WAITING") { await answerCb(token, cbId, "⚠️ Duel already started or cancelled!", true); return res.status(200).send("OK"); }
          if (String(g.p1Id) === cUid) { await answerCb(token, cbId, "⚠️ Wait for another player!", true); return res.status(200).send("OK"); }
          if (p.balance < g.bet) { await answerCb(token, cbId, `❌ Need ₹${fmtRs(g.bet)}! Top up in DM.`, true); return res.status(200).send("OK"); }

          g.status = "RUNNING"; g.p2Id = cUid; g.p2Name = cName;
          p.balance = Number((p.balance - g.bet).toFixed(2));
          p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            saveUserFast(dbUrl, basePath, cUid, p),
            answerCb(token, cbId, `⚔️ Rolling ${g.emoji}...`, false),
            editBotMsg(token, g.chatId, g.msgId, `⚔️ <b>${escHtml(g.gameName.toUpperCase())} LIVE!</b>\n${escHtml(g.p1Name)} vs ${escHtml(cName)} • Pot: <code>₹${fmtRs(g.winPot)}</code>\n<i>Rolling ${g.emoji}...</i>`, null)
          ]);

          const [v1, v2] = await Promise.all([sendAnimatedEmoji(token, g.chatId, g.emoji), sendAnimatedEmoji(token, g.chatId, g.emoji)]);
          await sleepMs(2500);

          const p1Obj = initPlayer(await loadUserFast(dbUrl, basePath, g.p1Id), g.p1Id, g.p1Name, "");
          g.status = "ENDED";
          let resTxt = "";
          if (v1 === v2) {
            p1Obj.balance = Number((p1Obj.balance + g.bet).toFixed(2));
            p.balance = Number((p.balance + g.bet).toFixed(2));
            resTxt = `🤝 <b>${escHtml(g.gameName.toUpperCase())} — DRAW (${v1}-${v2})!</b>\n🔄 Both refunded ₹${fmtRs(g.bet)}!`;
          } else {
            const p1Won = v1 > v2;
            const win = p1Won ? p1Obj : p;
            const lose = p1Won ? p : p1Obj;
            recordWin(win, g.winPot, g.gameName);
            recordLoss(lose, g.bet, g.gameName);
            resTxt = `🏆 <b>${escHtml(g.gameName.toUpperCase())} RESULT!</b>\n━━━━━━━━━━━━━━━━━━━━\n${g.emoji} <b>${escHtml(g.p1Name)}:</b> <code>${v1}</code> | ${g.emoji} <b>${escHtml(cName)}:</b> <code>${v2}</code>\n👑 <b>WINNER:</b> ${escHtml(win.name)} ➔ <code>+₹${fmtRs(g.winPot)}</code> 🔥`;
          }

          b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
          b.totalVolumeRs = Number((numOrDef(b.totalVolumeRs, 0) + g.bet * 2).toFixed(2));
          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            saveUserFast(dbUrl, basePath, g.p1Id, p1Obj),
            saveUserFast(dbUrl, basePath, cUid, p),
            saveBotConfig(dbUrl, basePath, botId, b),
            sendBotMsg(token, g.chatId, resTxt, null, TG_EFFECTS.PARTY)
          ]);
          return res.status(200).send("OK");
        }

        if (data.startsWith("GAME_CXL|")) {
          const gId = data.split("|")[1];
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "WAITING") { await answerCb(token, cbId, "⚠️ Cannot cancel now!", true); return res.status(200).send("OK"); }
          if (String(g.p1Id) !== cUid && !isOwner) { await answerCb(token, cbId, "🔒 Only host can cancel!", true); return res.status(200).send("OK"); }
          g.status = "CANCELLED";
          const hp = String(g.p1Id) === cUid ? p : initPlayer(await loadUserFast(dbUrl, basePath, g.p1Id), g.p1Id, g.p1Name, "");
          hp.balance = Number((hp.balance + g.bet).toFixed(2));
          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            saveUserFast(dbUrl, basePath, g.p1Id, hp),
            answerCb(token, cbId, "🔄 Cancelled & Refunded!", true),
            editBotMsg(token, g.chatId, g.msgId, `❌ <b>Challenge Cancelled</b> — ₹${fmtRs(g.bet)} refunded to ${escHtml(g.p1Name)}.`, null)
          ]);
          return res.status(200).send("OK");
        }

        // ---- 2. TIC-TAC-TOE (OX) ----
        if (data.startsWith("OX_ACC|")) {
          const gId = data.split("|")[1];
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "WAITING") { await answerCb(token, cbId, "⚠️ Already started!", true); return res.status(200).send("OK"); }
          if (String(g.p1Id) === cUid) { await answerCb(token, cbId, "⚠️ Wait for opponent!", true); return res.status(200).send("OK"); }
          if (p.balance < g.bet) { await answerCb(token, cbId, `❌ Need ₹${fmtRs(g.bet)}!`, true); return res.status(200).send("OK"); }

          p.balance = Number((p.balance - g.bet).toFixed(2));
          p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
          g.status = "ACTIVE"; g.p2Id = cUid; g.p2Name = cName;
          g.board = ["", "", "", "", "", "", "", "", ""]; g.turn = "X";
          const view = renderOxBoard(g);
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, g), answerCb(token, cbId, "⚔️ OX Started!", false), editBotMsg(token, g.chatId, g.msgId, view.text, view.reply_markup)]);
          return res.status(200).send("OK");
        }

        if (data.startsWith("OX_MV|")) {
          const pts = data.split("|");
          const gId = pts[1]; const idx = parseInt(pts[2], 10);
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Match ended!", false); return res.status(200).send("OK"); }
          if (cUid !== (g.turn === "X" ? String(g.p1Id) : String(g.p2Id))) { await answerCb(token, cbId, "⏳ Not your turn!", true); return res.status(200).send("OK"); }
          const board = normalizeOxBoard(g.board);
          if (board[idx] !== "") { await answerCb(token, cbId, "⚠️ Cell taken!", false); return res.status(200).send("OK"); }

          board[idx] = g.turn;
          g.board = board;
          const winMark = checkOxWinner(board);

          if (winMark) {
            g.status = "ENDED";
            const p1 = String(g.p1Id) === cUid ? p : initPlayer(await loadUserFast(dbUrl, basePath, g.p1Id), g.p1Id, g.p1Name, "");
            const p2 = String(g.p2Id) === cUid ? p : initPlayer(await loadUserFast(dbUrl, basePath, g.p2Id), g.p2Id, g.p2Name, "");
            let fin = "";
            if (winMark === "DRAW") {
              p1.balance = Number((p1.balance + g.bet).toFixed(2));
              p2.balance = Number((p2.balance + g.bet).toFixed(2));
              fin = `🤝 <b>TIC-TAC-TOE DRAW!</b>\n🔄 Both refunded ₹${fmtRs(g.bet)}!`;
            } else {
              const win = winMark === "X" ? p1 : p2;
              const lose = winMark === "X" ? p2 : p1;
              recordWin(win, g.winPot, "OX 1v1");
              recordLoss(lose, g.bet, "OX 1v1");
              fin = `🏆 <b>TIC-TAC-TOE WINNER!</b>\n👑 <b>${escHtml(win.name)}</b> (${winMark === "X" ? "❌" : "⭕"}) won <code>+₹${fmtRs(g.winPot)}</code> 🔥`;
            }
            b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
            const fb = renderOxBoard(g);
            await Promise.all([
              saveGame(dbUrl, basePath, gId, g),
              saveUserFast(dbUrl, basePath, p1.id, p1),
              saveUserFast(dbUrl, basePath, p2.id, p2),
              saveBotConfig(dbUrl, basePath, botId, b),
              answerCb(token, cbId, winMark === "DRAW" ? "🤝 Draw!" : "🏆 Winner!", false),
              editBotMsg(token, g.chatId, g.msgId, fin, { inline_keyboard: fb.reply_markup.inline_keyboard.map((r) => r.map((bt) => ({ text: bt.text, callback_data: "NOOP" }))) })
            ]);
            return res.status(200).send("OK");
          }

          g.turn = g.turn === "X" ? "O" : "X";
          const nextV = renderOxBoard(g);
          await Promise.all([saveGame(dbUrl, basePath, gId, g), answerCb(token, cbId, "Moved!", false), editBotMsg(token, g.chatId, g.msgId, nextV.text, nextV.reply_markup)]);
          return res.status(200).send("OK");
        }

        // ---- 3. MINEFIELD 4x4 (0% BUG WITH `toArr()`) ----
        if (data.startsWith("MINE_TAP|") || data.startsWith("MINE_OUT|")) {
          const isOut = data.startsWith("MINE_OUT|");
          const pts = data.split("|");
          const gId = pts[1];
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Game already ended!", false); return res.status(200).send("OK"); }
          if (String(g.p1Id) !== cUid) { await answerCb(token, cbId, "🔒 Only the player can tap!", true); return res.status(200).send("OK"); }

          const opened = toArr(g.opened).map(Number);
          const bombs = toArr(g.bombs).map(Number);
          g.opened = opened;
          g.bombs = bombs;

          if (isOut) {
            if (opened.length === 0) { await answerCb(token, cbId, "Open 1 tile first or Cancel!", true); return res.status(200).send("OK"); }
            g.status = "ENDED";
            const mult = MINES_MULTIPLIERS[Math.min(opened.length, MINES_MULTIPLIERS.length - 1)];
            const won = Number((g.bet * mult).toFixed(2));
            recordWin(p, won, `Mines (${mult}x)`);
            b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
            const rev = renderMinesBoard(g, true);
            await Promise.all([
              saveGame(dbUrl, basePath, gId, g),
              saveUserFast(dbUrl, basePath, cUid, p),
              saveBotConfig(dbUrl, basePath, botId, b),
              answerCb(token, cbId, `💰 Won ₹${fmtRs(won)}!`, true),
              editBotMsg(token, g.chatId, g.msgId, `${rev.text}\n\n🎉 <b>CASHED OUT SAFELY: +₹${fmtRs(won)} (${mult}x)!</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>`, rev.reply_markup)
            ]);
            return res.status(200).send("OK");
          }

          const idx = parseInt(pts[2], 10);
          if (opened.includes(idx)) { await answerCb(token, cbId, "💎 Already opened!", false); return res.status(200).send("OK"); }

          if (bombs.includes(idx)) {
            g.status = "ENDED"; g.hitBombIdx = idx;
            recordLoss(p, g.bet, "Mines Bomb");
            b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
            const rev = renderMinesBoard(g, true);
            await Promise.all([
              saveGame(dbUrl, basePath, gId, g),
              saveUserFast(dbUrl, basePath, cUid, p),
              saveBotConfig(dbUrl, basePath, botId, b),
              answerCb(token, cbId, "💥 BOOM! Bomb hit!", true),
              editBotMsg(token, g.chatId, g.msgId, `${rev.text}\n\n💥 <b>BOOM! HIT A BOMB — LOST ₹${fmtRs(g.bet)}!</b>`, rev.reply_markup)
            ]);
            return res.status(200).send("OK");
          }

          opened.push(idx);
          g.opened = opened;
          if (16 - bombs.length - opened.length <= 0) {
            g.status = "ENDED";
            const mult = MINES_MULTIPLIERS[Math.min(opened.length, MINES_MULTIPLIERS.length - 1)];
            const won = Number((g.bet * mult).toFixed(2));
            recordWin(p, won, `Mines Clear (${mult}x)`);
            const rev = renderMinesBoard(g, true);
            await Promise.all([
              saveGame(dbUrl, basePath, gId, g),
              saveUserFast(dbUrl, basePath, cUid, p),
              answerCb(token, cbId, `👑 CLEARED! +₹${fmtRs(won)}`, true),
              editBotMsg(token, g.chatId, g.msgId, `${rev.text}\n\n👑 <b>ALL DIAMONDS CLEARED: +₹${fmtRs(won)}!</b>`, rev.reply_markup)
            ]);
            return res.status(200).send("OK");
          }

          const view = renderMinesBoard(g, false);
          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            answerCb(token, cbId, "💎 Safe Diamond!", false),
            editBotMsg(token, g.chatId, g.msgId, view.text, view.reply_markup)
          ]);
          return res.status(200).send("OK");
        }

        // ---- 4. AVIATOR CRASH ----
        if (data.startsWith("AVI_FLY|") || data.startsWith("AVI_OUT|")) {
          const isOut = data.startsWith("AVI_OUT|");
          const gId = data.split("|")[1];
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Flight ended!", false); return res.status(200).send("OK"); }
          if (String(g.p1Id) !== cUid) { await answerCb(token, cbId, "🔒 Only the pilot can fly!", true); return res.status(200).send("OK"); }

          const step = numOrDef(g.step, 0);
          if (isOut) {
            g.status = "CASHED";
            const mult = AVIATOR_STEPS[Math.min(step, AVIATOR_STEPS.length - 1)];
            const won = Number((g.bet * mult).toFixed(2));
            recordWin(p, won, `Aviator (${mult}x)`);
            b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
            const card = renderAviatorCard(g, `🎉 <b>CASHED OUT AT ${mult}x — WON +₹${fmtRs(won)}!</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>`);
            await Promise.all([saveGame(dbUrl, basePath, gId, g), saveUserFast(dbUrl, basePath, cUid, p), saveBotConfig(dbUrl, basePath, botId, b), answerCb(token, cbId, `💰 Won ₹${fmtRs(won)}!`, true), editBotMsg(token, g.chatId, g.msgId, card.text, null)]);
            return res.status(200).send("OK");
          }

          const nextStep = step + 1;
          const nextMult = AVIATOR_STEPS[Math.min(nextStep, AVIATOR_STEPS.length - 1)];
          if (nextMult > numOrDef(g.crashAt, 1.5)) {
            g.status = "CRASHED";
            recordLoss(p, g.bet, `Aviator Crash (${g.crashAt}x)`);
            b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
            const card = renderAviatorCard(g, `💥 <b>PLANE CRASHED AT ${g.crashAt}x — LOST ₹${fmtRs(g.bet)}!</b>`);
            await Promise.all([saveGame(dbUrl, basePath, gId, g), saveUserFast(dbUrl, basePath, cUid, p), saveBotConfig(dbUrl, basePath, botId, b), answerCb(token, cbId, `💥 Crashed at ${g.crashAt}x!`, true), editBotMsg(token, g.chatId, g.msgId, card.text, null)]);
            return res.status(200).send("OK");
          }

          g.step = nextStep;
          const card = renderAviatorCard(g);
          await Promise.all([saveGame(dbUrl, basePath, gId, g), answerCb(token, cbId, `✈️ Climbed to ${nextMult}x!`, false), editBotMsg(token, g.chatId, g.msgId, card.text, card.reply_markup)]);
          return res.status(200).send("OK");
        }

        // ---- 5. NEW GAME: 🐔 CHICKEN ROAD ----
        if (data.startsWith("CHK_GO|") || data.startsWith("CHK_OUT|")) {
          const isOut = data.startsWith("CHK_OUT|");
          const gId = data.split("|")[1];
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Game ended!", false); return res.status(200).send("OK"); }
          if (String(g.p1Id) !== cUid) { await answerCb(token, cbId, "🔒 Not your chicken!", true); return res.status(200).send("OK"); }

          const step = numOrDef(g.step, 0);
          if (isOut) {
            g.status = "WON";
            const mult = CHICKEN_STEPS[Math.min(step, CHICKEN_STEPS.length - 1)];
            const won = Number((g.bet * mult).toFixed(2));
            recordWin(p, won, `Chicken Road (${mult}x)`);
            b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
            const card = renderChickenCard(g, `🎉 <b>SAFE CROSSING AT ${mult}x — WON +₹${fmtRs(won)}!</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>`);
            await Promise.all([saveGame(dbUrl, basePath, gId, g), saveUserFast(dbUrl, basePath, cUid, p), saveBotConfig(dbUrl, basePath, botId, b), answerCb(token, cbId, `💰 Won ₹${fmtRs(won)}!`, true), editBotMsg(token, g.chatId, g.msgId, card.text, null)]);
            return res.status(200).send("OK");
          }

          const nextLane = step + 1;
          if (nextLane === numOrDef(g.hitLane, 2)) {
            g.step = nextLane; g.status = "HIT";
            recordLoss(p, g.bet, "Chicken Road Car Hit");
            b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
            const card = renderChickenCard(g, `🚗💥 <b>A CAR HIT THE CHICKEN ON LANE #${nextLane} — LOST ₹${fmtRs(g.bet)}!</b>`);
            await Promise.all([saveGame(dbUrl, basePath, gId, g), saveUserFast(dbUrl, basePath, cUid, p), saveBotConfig(dbUrl, basePath, botId, b), answerCb(token, cbId, "🚗💥 Splat!", true), editBotMsg(token, g.chatId, g.msgId, card.text, null)]);
            return res.status(200).send("OK");
          }

          g.step = nextLane;
          if (nextLane >= 6) {
            g.status = "WON";
            const mult = CHICKEN_STEPS[6];
            const won = Number((g.bet * mult).toFixed(2));
            recordWin(p, won, `Chicken Road Master (${mult}x)`);
            const card = renderChickenCard(g, `👑 <b>CROSSED ALL 6 LANES — JACKPOT +₹${fmtRs(won)} (${mult}x)!</b>`);
            await Promise.all([saveGame(dbUrl, basePath, gId, g), saveUserFast(dbUrl, basePath, cUid, p), answerCb(token, cbId, `👑 +₹${fmtRs(won)}!`, true), editBotMsg(token, g.chatId, g.msgId, card.text, null)]);
            return res.status(200).send("OK");
          }

          const card = renderChickenCard(g);
          await Promise.all([saveGame(dbUrl, basePath, gId, g), answerCb(token, cbId, `🐔 Safe! ${CHICKEN_STEPS[nextLane]}x`, false), editBotMsg(token, g.chatId, g.msgId, card.text, card.reply_markup)]);
          return res.status(200).send("OK");
        }

        // ---- 6. NEW GAME: 🃏 HIGH / LOW CARDS ----
        if (data.startsWith("HILO_G|") || data.startsWith("HILO_OUT|")) {
          const isOut = data.startsWith("HILO_OUT|");
          const pts = data.split("|");
          const gId = pts[1];
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Game ended!", false); return res.status(200).send("OK"); }
          if (String(g.p1Id) !== cUid) { await answerCb(token, cbId, "🔒 Not your table!", true); return res.status(200).send("OK"); }

          const streak = numOrDef(g.streak, 0);
          if (isOut) {
            g.status = "ENDED";
            const mult = HILO_MULTS[Math.min(streak, HILO_MULTS.length - 1)];
            const won = Number((g.bet * mult).toFixed(2));
            recordWin(p, won, `Hi-Lo Cards (${mult}x)`);
            b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
            const card = renderHiLoCard(g, `🎉 <b>CASHED OUT +₹${fmtRs(won)} (${mult}x)!</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>`);
            await Promise.all([saveGame(dbUrl, basePath, gId, g), saveUserFast(dbUrl, basePath, cUid, p), saveBotConfig(dbUrl, basePath, botId, b), answerCb(token, cbId, `💰 Won ₹${fmtRs(won)}!`, true), editBotMsg(token, g.chatId, g.msgId, card.text, null)]);
            return res.status(200).send("OK");
          }

          const guess = pts[2]; // HI or LO
          const nextCard = drawRandomCard();
          const prevVal = numOrDef(g.cardVal, 7);
          const correct = (guess === "HI" && nextCard.val >= prevVal) || (guess === "LO" && nextCard.val <= prevVal);

          g.cardVal = nextCard.val;
          g.cardLabel = nextCard.label;

          if (!correct) {
            g.status = "ENDED";
            recordLoss(p, g.bet, "Hi-Lo Cards");
            b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
            const card = renderHiLoCard(g, `❌ <b>WRONG! Next card was [ ${nextCard.label} ] — LOST ₹${fmtRs(g.bet)}!</b>`);
            await Promise.all([saveGame(dbUrl, basePath, gId, g), saveUserFast(dbUrl, basePath, cUid, p), saveBotConfig(dbUrl, basePath, botId, b), answerCb(token, cbId, `❌ Card was ${nextCard.label}`, true), editBotMsg(token, g.chatId, g.msgId, card.text, null)]);
            return res.status(200).send("OK");
          }

          g.streak = streak + 1;
          if (g.streak >= HILO_MULTS.length - 1) {
            g.status = "ENDED";
            const mult = HILO_MULTS[HILO_MULTS.length - 1];
            const won = Number((g.bet * mult).toFixed(2));
            recordWin(p, won, `Hi-Lo Max (${mult}x)`);
            const card = renderHiLoCard(g, `👑 <b>MAX CHAIN REACHED — WON +₹${fmtRs(won)} (${mult}x)!</b>`);
            await Promise.all([saveGame(dbUrl, basePath, gId, g), saveUserFast(dbUrl, basePath, cUid, p), answerCb(token, cbId, `👑 +₹${fmtRs(won)}!`, true), editBotMsg(token, g.chatId, g.msgId, card.text, null)]);
            return res.status(200).send("OK");
          }

          const card = renderHiLoCard(g, `✅ <b>CORRECT! Card is [ ${nextCard.label} ]! Keep going or Cash Out!</b>`);
          await Promise.all([saveGame(dbUrl, basePath, gId, g), answerCb(token, cbId, `✅ ${nextCard.label}!`, false), editBotMsg(token, g.chatId, g.msgId, card.text, card.reply_markup)]);
          return res.status(200).send("OK");
        }

        // ---- 7. NEW GAME: 🎡 COLOR ROULETTE ----
        if (data.startsWith("CLR_PICK|")) {
          const pts = data.split("|");
          const gId = pts[1]; const pick = pts[2];
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Spin finished!", false); return res.status(200).send("OK"); }
          if (String(g.p1Id) !== cUid) { await answerCb(token, cbId, "🔒 Not your spin!", true); return res.status(200).send("OK"); }

          g.status = "ENDED";
          const r = Math.random();
          const landed = r < 0.1 ? "GREEN" : r < 0.55 ? "RED" : "BLACK";
          const emojiMap = { RED: "🔴 RED", BLACK: "⚫ BLACK", GREEN: "🟢 GREEN" };
          const won = pick === landed;
          const mult = landed === "GREEN" ? 8 : 1.9;
          const winAmt = won ? Number((g.bet * mult).toFixed(2)) : 0;

          if (won) recordWin(p, winAmt, `Color Roulette (${landed})`);
          else recordLoss(p, g.bet, `Color Roulette (${landed})`);
          b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;

          const out =
            `🎡 <b>COLOR ROULETTE RESULT</b>\n━━━━━━━━━━━━━━━━━━━━\n` +
            `🎯 <b>Your Pick:</b> ${emojiMap[pick]}\n` +
            `🎡 <b>Wheel Landed:</b> <b>${emojiMap[landed]}</b>\n\n` +
            (won ? `🎉 <b>YOU WON +₹${fmtRs(winAmt)} (${mult}x)!</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>` : `❌ <b>LOST ₹${fmtRs(g.bet)}!</b>`);

          await Promise.all([saveGame(dbUrl, basePath, gId, g), saveUserFast(dbUrl, basePath, cUid, p), saveBotConfig(dbUrl, basePath, botId, b), answerCb(token, cbId, won ? `🎉 Won ₹${fmtRs(winAmt)}!` : `Landed ${landed}`, false), editBotMsg(token, g.chatId, g.msgId, out, null)]);
          return res.status(200).send("OK");
        }

        // ---- 8. COIN FLIP ----
        if (data.startsWith("FLIP_PICK|")) {
          const pts = data.split("|");
          const gId = pts[1]; const side = pts[2];
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Already flipped!", false); return res.status(200).send("OK"); }
          if (String(g.p1Id) !== cUid) { await answerCb(token, cbId, "🔒 Not your flip!", true); return res.status(200).send("OK"); }

          g.status = "ENDED";
          const resSide = Math.random() < 0.5 ? "HEADS" : "TAILS";
          const won = side === resSide;
          const winAmt = won ? Number((g.bet * 1.9).toFixed(2)) : 0;
          if (won) recordWin(p, winAmt, `Coin Flip (${resSide})`);
          else recordLoss(p, g.bet, `Coin Flip (${resSide})`);
          b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;

          const out = `🪙 <b>COIN FLIP RESULT</b>\n━━━━━━━━━━━━━━━━━━━━\n🎯 Pick: <code>${side}</code> | 🪙 Landed: <code>${resSide}</code>\n\n` + (won ? `🎉 <b>WON +₹${fmtRs(winAmt)} (1.9x)!</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>` : `❌ <b>LOST ₹${fmtRs(g.bet)}!</b>`);
          await Promise.all([saveGame(dbUrl, basePath, gId, g), saveUserFast(dbUrl, basePath, cUid, p), saveBotConfig(dbUrl, basePath, botId, b), answerCb(token, cbId, won ? `🎉 +₹${fmtRs(winAmt)}` : `Landed ${resSide}`, false), editBotMsg(token, g.chatId, g.msgId, out, null)]);
          return res.status(200).send("OK");
        }

        // ---- 9. BATTLE ROYALE (JOIN, START, CANCEL & REFUND ALL!) ----
        if (data.startsWith("BAT_JOIN|") || data.startsWith("BAT_GO|") || data.startsWith("BAT_CXL|")) {
          const isGo = data.startsWith("BAT_GO|");
          const isCxl = data.startsWith("BAT_CXL|");
          const gId = data.split("|")[1];
          const g = await loadGame(dbUrl, basePath, gId);
          if (!g || g.status !== "WAITING") { await answerCb(token, cbId, "⚠️ Battle already finished!", true); return res.status(200).send("OK"); }

          if (isCxl) {
            if (String(g.p1Id) !== cUid && !isOwner) { await answerCb(token, cbId, "🔒 Only host can cancel!", true); return res.status(200).send("OK"); }
            g.status = "CANCELLED";
            const joined = Object.values(g.players || {});
            await Promise.all([
              saveGame(dbUrl, basePath, gId, g),
              ...joined.map(async (pl) => {
                const up = initPlayer(await loadUserFast(dbUrl, basePath, pl.id), pl.id, pl.name, "");
                up.balance = Number((up.balance + g.bet).toFixed(2));
                await saveUserFast(dbUrl, basePath, pl.id, up);
              }),
              answerCb(token, cbId, "🔄 Refunded all players!", true),
              editBotMsg(token, g.chatId, g.msgId, `❌ <b>BATTLE ROYALE CANCELLED</b>\n🔄 Refunded ₹${fmtRs(g.bet)} to all ${joined.length} fighter(s)!`, null)
            ]);
            return res.status(200).send("OK");
          }

          if (!isGo) {
            if (g.players && g.players[cUid]) { await answerCb(token, cbId, "✅ Already joined!", false); return res.status(200).send("OK"); }
            if (Object.keys(g.players || {}).length >= 10) { await answerCb(token, cbId, "⚠️ Lobby full!", true); return res.status(200).send("OK"); }
            if (p.balance < g.bet) { await answerCb(token, cbId, `❌ Need ₹${fmtRs(g.bet)}!`, true); return res.status(200).send("OK"); }
            p.balance = Number((p.balance - g.bet).toFixed(2));
            p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
            if (!g.players) g.players = {};
            g.players[cUid] = { id: cUid, name: cName };
            const lob = renderBattleLobby(g, b.houseFeePct);
            await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, g), answerCb(token, cbId, "🔫 Joined!", false), editBotMsg(token, g.chatId, g.msgId, lob.text, lob.reply_markup)]);
            return res.status(200).send("OK");
          }

          if (String(g.p1Id) !== cUid && !isOwner) { await answerCb(token, cbId, "🔒 Only host can start!", true); return res.status(200).send("OK"); }
          const fighters = Object.values(g.players || {});
          if (fighters.length < 2) { await answerCb(token, cbId, "⚠️ Need 2+ players!", true); return res.status(200).send("OK"); }

          g.status = "ENDED";
          const totalPot = Number((fighters.length * g.bet).toFixed(2));
          const winPot = calcPotAfterFee(totalPot, b.houseFeePct);
          const shuffled = [...fighters].sort(() => Math.random() - 0.5);
          const winnerInfo = shuffled.pop();
          let logStr = "";
          shuffled.forEach((f, i) => {
            const kills = ["got sniped 🎯", "stepped on a mine 💣", "hit by storm ⚡", "ambushed 🗡️", "knocked out 💥"];
            logStr += `Round ${i + 1}: 💀 <b>${escHtml(f.name)}</b> ${kills[i % kills.length]}\n`;
          });
          const winP = initPlayer(await loadUserFast(dbUrl, basePath, winnerInfo.id), winnerInfo.id, winnerInfo.name, "");
          recordWin(winP, winPot, `Battle Royale (${fighters.length}p)`);
          b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;

          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            saveUserFast(dbUrl, basePath, winnerInfo.id, winP),
            saveBotConfig(dbUrl, basePath, botId, b),
            answerCb(token, cbId, "🔥 Battle Finished!", false),
            editBotMsg(token, g.chatId, g.msgId, `🔫 <b>BATTLE ROYALE RESULT</b>\n━━━━━━━━━━━━━━━━━━━━\n${logStr}\n👑 <b>LAST SURVIVOR:</b> ${escHtml(winnerInfo.name)}\n🏆 <b>WON:</b> <code>+₹${fmtRs(winPot)}</code> 🔥`, null)
          ]);
          return res.status(200).send("OK");
        }

        // ---- 10. OWNER APPROVE / REJECT TOP-UP & WITHDRAWAL ----
        if ((data.startsWith("TOP_OK|") || data.startsWith("TOP_NO|")) && isOwner) {
          const isOk = data.startsWith("TOP_OK|");
          const tId = data.split("|")[1];
          const tReq = await fbRequest(dbUrl, `${basePath}/topupRequests/${tId}`, "GET");
          if (!tReq || tReq.status !== "PENDING") { await answerCb(token, cbId, "⚠️ Already processed!", true); return res.status(200).send("OK"); }
          const bUid = String(tReq.userId);
          const amt = numOrDef(tReq.amount, 0);
          const bp = initPlayer(await loadUserFast(dbUrl, basePath, bUid), bUid, tReq.userName, tReq.username);
          if (isOk) {
            tReq.status = "APPROVED";
            bp.balance = Number((bp.balance + amt).toFixed(2));
            bp.totalTopup = Number((numOrDef(bp.totalTopup, 0) + amt).toFixed(2));
            addHistory(bp, `✅ Top-Up Approved (#${tId}): +₹${fmtRs(amt)}`);
            await Promise.all([
              fbRequest(dbUrl, `${basePath}/topupRequests/${tId}`, "PUT", tReq),
              saveUserFast(dbUrl, basePath, bUid, bp),
              answerCb(token, cbId, `✅ +₹${fmtRs(amt)}!`, true),
              editBotMsg(token, cUid, msgId, `✅ <b>TOP-UP APPROVED (#${tId})</b> | <code>${bUid}</code> | +₹${fmtRs(amt)}`),
              sendBotMsg(token, bUid, `🎉 <b>UPI TOP-UP APPROVED!</b>\n💰 +₹${fmtRs(amt)} | 🏦 Balance: <code>₹${fmtRs(bp.balance)}</code>`, buildDmMainKeyboard(b, false), TG_EFFECTS.PARTY)
            ]);
          } else {
            tReq.status = "REJECTED";
            await Promise.all([
              fbRequest(dbUrl, `${basePath}/topupRequests/${tId}`, "PUT", tReq),
              answerCb(token, cbId, "❌ Rejected", true),
              editBotMsg(token, cUid, msgId, `❌ <b>TOP-UP REJECTED (#${tId})</b>`),
              sendBotMsg(token, bUid, `❌ <b>TOP-UP REJECTED (#${tId})</b>\nUTR <code>${escHtml(tReq.utr)}</code> could not be verified.`, buildDmMainKeyboard(b, false))
            ]);
          }
          return res.status(200).send("OK");
        }

        if ((data.startsWith("WD_OK|") || data.startsWith("WD_NO|")) && isOwner) {
          const isOk = data.startsWith("WD_OK|");
          const wId = data.split("|")[1];
          const wReq = await fbRequest(dbUrl, `${basePath}/withdrawals/${wId}`, "GET");
          if (!wReq || wReq.status !== "PENDING") { await answerCb(token, cbId, "⚠️ Already processed!", true); return res.status(200).send("OK"); }
          const tUid = String(wReq.userId);
          const amt = numOrDef(wReq.amount, 0);
          const tp = initPlayer(await loadUserFast(dbUrl, basePath, tUid), tUid, wReq.userName, wReq.username);
          if (isOk) {
            wReq.status = "PAID";
            tp.totalWithdrawn = Number((numOrDef(tp.totalWithdrawn, 0) + amt).toFixed(2));
            addHistory(tp, `✅ UPI Withdraw Paid (#${wId}): ₹${fmtRs(amt)}`);
            await Promise.all([
              fbRequest(dbUrl, `${basePath}/withdrawals/${wId}`, "PUT", wReq),
              saveUserFast(dbUrl, basePath, tUid, tp),
              answerCb(token, cbId, "✅ Paid!", true),
              editBotMsg(token, cUid, msgId, `✅ <b>WITHDRAWAL PAID (#${wId})</b> | ₹${fmtRs(amt)}`),
              sendBotMsg(token, tUid, `🎉 <b>WITHDRAWAL PAID!</b>\n💰 ₹${fmtRs(amt)} ➔ <code>${escHtml(wReq.upiId)}</code>`, buildDmMainKeyboard(b, false), TG_EFFECTS.PARTY),
              postToProofChannel(token, b, `💸 <b>GAME BOT PAYOUT PROOF</b>\n👤 ${escHtml(maskName(wReq.userName))}\n💰 Paid: <code>₹${fmtRs(amt)}</code> ✅ | @${escHtml(botUsername)}`)
            ]);
          } else {
            wReq.status = "REJECTED";
            tp.balance = Number((tp.balance + amt).toFixed(2));
            addHistory(tp, `🔄 Withdraw Refunded (#${wId}): +₹${fmtRs(amt)}`);
            await Promise.all([
              fbRequest(dbUrl, `${basePath}/withdrawals/${wId}`, "PUT", wReq),
              saveUserFast(dbUrl, basePath, tUid, tp),
              answerCb(token, cbId, "❌ Refunded!", true),
              editBotMsg(token, cUid, msgId, `❌ <b>WITHDRAWAL REFUNDED (#${wId})</b>`),
              sendBotMsg(token, tUid, `❌ <b>WITHDRAWAL REJECTED & REFUNDED</b>\n🔄 +₹${fmtRs(amt)} returned to wallet!`, buildDmMainKeyboard(b, false))
            ]);
          }
          return res.status(200).send("OK");
        }

        if (data === "SET_UPI_NOW") {
          p.state = "WAIT_USER_UPI";
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), answerCb(token, cbId, "Send UPI ID", false), sendBotMsg(token, cUid, `🏦 <b>Send valid UPI ID (e.g. <code>name@ybl</code>):</b>`, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        await answerCb(token, cbId, "Done", false);
      } catch (cbErr) {
        await answerCb(token, cbId, "⚠️ Please try again!", true);
      }
      return res.status(200).send("OK");
    }

    // ========================================================================
    // D. HANDLE MESSAGES (GROUP QUIZ + COMMANDS + PRIVATE DM)
    // ========================================================================
    const msgObj = upd.message;
    const text = String(msgObj.text || msgObj.caption || "").trim();
    const photoArr = msgObj.photo;
    const incomingPhotoId = Array.isArray(photoArr) && photoArr.length > 0 ? photoArr[photoArr.length - 1].file_id || "" : "";
    const incomingVideoId = msgObj.video?.file_id ? String(msgObj.video.file_id) : "";

    if (isGroup && text && !text.startsWith("/")) {
      const qKey = `QUIZ_${chatId.replace("-", "G")}`;
      const activeQuiz = await loadGame(dbUrl, basePath, qKey);
      if (activeQuiz && activeQuiz.status === "ACTIVE" && text.toLowerCase().trim() === String(activeQuiz.answer).toLowerCase()) {
        activeQuiz.status = "ENDED";
        recordWin(p, activeQuiz.prize, "Group Quiz");
        await Promise.all([
          saveGame(dbUrl, basePath, qKey, activeQuiz),
          saveUserFast(dbUrl, basePath, cUid, p),
          sendBotMsg(token, chatId, `🎉 <b>FASTEST FINGER WINNER!</b>\n👑 <b>${escHtml(cName)}</b> answered <code>${escHtml(activeQuiz.answer)}</code> first!\n💰 Won: <code>+₹${fmtRs(activeQuiz.prize)}</code> 🔥`, null, TG_EFFECTS.PARTY)
        ]);
        return res.status(200).send("QUIZ_WON");
      }
      return res.status(200).send("OK");
    }

    const { cmd, args } = parseCommand(text);
    if ((!isGroup || Boolean(cmd)) && !isOwner) {
      const fjOk = await verifyForceJoinFast(token, b, p, cUid, cmd === "/start");
      if (!fjOk) { await saveUserFast(dbUrl, basePath, cUid, p); return res.status(200).send("FJ"); }
      if (b.deviceVerifyEnabled && !p.verified) {
        const v = await checkDeviceVerifyApi(cUid, botUsername);
        if (v.banned) { p.banned = true; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🚫 <b>403 BANNED!</b>`)]); return res.status(200).send("BANNED_DEV"); }
        if (v.allowed && v.verified) { p.verified = true; p.deviceId = v.deviceId; }
        else {
          await saveUserFast(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, isGroup ? chatId : cUid, `🛡️ <b>Verify your device first in @${escHtml(botUsername)} DM!</b>`, isGroup ? { inline_keyboard: [[{ text: `🛡️ Verify`, url: `https://t.me/${botUsername}?start=verify` }]] } : buildVerifyMiniAppKeyboard(cUid, botUsername));
          return res.status(200).send("VERIFY_REQ");
        }
      }
    }

    // ---- UNIVERSAL GAME & WALLET SLASH COMMANDS ----
    if (cmd === "/games" || text === "🎮 All Group Games") {
      await sendBotMsg(token, chatId, getGameCommandsGuideHtml(botUsername, b), isGroup ? { inline_keyboard: [[{ text: `➕ Top Up / Wallet (@${botUsername})`, url: `https://t.me/${botUsername}?start=topup` }]] } : dmKb, null, protectUser);
      return res.status(200).send("OK");
    }

    if (cmd === "/bal" || cmd === "/balance") {
      await sendBotMsg(token, chatId, `💰 <b>${escHtml(cName)}'s WALLET</b>\n🏅 ${getPlayerRank(p.gamesWon)} | 🔥 Streak: <code>${numOrDef(p.winStreak, 0)}</code>\n💵 <b>Balance:</b> <code>₹${fmtRs(p.balance)}</code>`, isGroup ? { inline_keyboard: [[{ text: "➕ Top Up / Withdraw", url: `https://t.me/${botUsername}?start=topup` }]] } : dmKb);
      return res.status(200).send("OK");
    }

    if (cmd === "/top" || text === "🏆 Top Leaderboard") {
      const allP = Object.values((await fbRequest(dbUrl, `${basePath}/playersMap`, "GET")) || {});
      const top = allP.filter((u) => u && numOrDef(u.balance, 0) > 0).sort((a, x) => numOrDef(x.balance, 0) - numOrDef(a.balance, 0)).slice(0, 10);
      let sb = `🏆 <b>TOP 10 RICHEST PLAYERS</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (top.length === 0) sb += `<i>No players ranked yet!</i>`;
      else top.forEach((u, i) => { sb += `${i + 1}. <b>${escHtml(u.name)}</b> — 💰 <code>₹${fmtRs(u.balance)}</code> (${getPlayerRank(u.gamesWon)})\n`; });
      await sendBotMsg(token, chatId, sb, isGroup ? null : dmKb, TG_EFFECTS.PARTY, protectUser);
      return res.status(200).send("OK");
    }

    if (cmd === "/pay" && isGroup && msgObj.reply_to_message?.from && !msgObj.reply_to_message.from.is_bot) {
      const rcvId = String(msgObj.reply_to_message.from.id);
      const rcvName = String(msgObj.reply_to_message.from.first_name || "Player");
      const amt = parseFloat(args[0]);
      if (rcvId === cUid || isNaN(amt) || amt < 1 || p.balance < amt) {
        await sendBotMsg(token, chatId, `⚠️ Reply to a player with <code>/pay 50</code> (Balance: ₹${fmtRs(p.balance)})`);
        return res.status(200).send("OK");
      }
      const rcvP = initPlayer(await loadUserFast(dbUrl, basePath, rcvId), rcvId, rcvName, "");
      p.balance = Number((p.balance - amt).toFixed(2));
      rcvP.balance = Number((rcvP.balance + amt).toFixed(2));
      addHistory(p, `🤝 Paid ${rcvName}: -₹${fmtRs(amt)}`);
      addHistory(rcvP, `🤝 Received from ${cName}: +₹${fmtRs(amt)}`);
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveUserFast(dbUrl, basePath, rcvId, rcvP), sendBotMsg(token, chatId, `🤝 <b>${escHtml(cName)}</b> sent <code>₹${fmtRs(amt)}</code> to <b>${escHtml(rcvName)}</b>! ✅`)]);
      return res.status(200).send("OK");
    }

    const duelKey = cmd.replace("/", "");
    if (DUEL_TYPES[duelKey]) {
      const vBet = validateBetAmount(b, args[0], p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nExample: <code>/${duelKey} 50</code>`); return res.status(200).send("OK"); }
      const dInfo = DUEL_TYPES[duelKey];
      const gId = "DL" + Math.floor(100000 + Math.random() * 900000);
      const winPot = calcPotAfterFee(vBet.amount * 2, b.houseFeePct);
      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
      const sent = await sendBotMsg(token, chatId, `${dInfo.emoji} <b>${dInfo.name.toUpperCase()} CHALLENGE!</b>\n⚔️ ${escHtml(cName)} • Bet: <code>₹${fmtRs(vBet.amount)}</code> ➔ 🏆 Pot: <code>₹${fmtRs(winPot)}</code>`, {
        inline_keyboard: [[{ text: `⚔️ Accept (-₹${fmtRs(vBet.amount)})`, callback_data: `DUEL_ACC|${gId}` }, { text: "❌ Cancel", callback_data: `GAME_CXL|${gId}` }]]
      });
      if (sent?.ok) await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, { id: gId, type: "DUEL", emoji: dInfo.emoji, gameName: dInfo.name, chatId, msgId: sent.result.message_id, p1Id: cUid, p1Name: cName, bet: vBet.amount, winPot, status: "WAITING" })]);
      return res.status(200).send("OK");
    }

    if (cmd === "/ox") {
      const vBet = validateBetAmount(b, args[0], p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nExample: <code>/ox 50</code>`); return res.status(200).send("OK"); }
      const gId = "OX" + Math.floor(100000 + Math.random() * 900000);
      const winPot = calcPotAfterFee(vBet.amount * 2, b.houseFeePct);
      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
      const sent = await sendBotMsg(token, chatId, `❌⭕ <b>TIC-TAC-TOE 1v1 CHALLENGE!</b>\n⚔️ ${escHtml(cName)} (❌) • Bet: <code>₹${fmtRs(vBet.amount)}</code> ➔ 🏆 Pot: <code>₹${fmtRs(winPot)}</code>`, {
        inline_keyboard: [[{ text: `⭕ Accept OX (-₹${fmtRs(vBet.amount)})`, callback_data: `OX_ACC|${gId}` }, { text: "❌ Cancel", callback_data: `GAME_CXL|${gId}` }]]
      });
      if (sent?.ok) await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, { id: gId, type: "OX", chatId, msgId: sent.result.message_id, p1Id: cUid, p1Name: cName, bet: vBet.amount, winPot, status: "WAITING" })]);
      return res.status(200).send("OK");
    }

    // Solo Arcade Commands: /mines /aviator /chicken /hilo /flip /color /slot
    const soloCmd = cmd.replace("/", "");
    if (["mines", "aviator", "chicken", "hilo", "flip", "color", "slot"].includes(soloCmd)) {
      await launchSoloGame(dbUrl, basePath, botId, token, b, p, chatId, cUid, cName, soloCmd, args[0], protectUser);
      return res.status(200).send("OK");
    }

    if (cmd === "/odd" || cmd === "/even" || cmd === "/guess") {
      let betArg = args[0]; let targetNum = 0;
      if (cmd === "/guess") {
        targetNum = parseInt(args[0], 10); betArg = args[1];
        if (isNaN(targetNum) || targetNum < 1 || targetNum > 6) { await sendBotMsg(token, chatId, `⚠️ Usage: <code>/guess 6 50</code> (5x payout!)`); return res.status(200).send("OK"); }
      }
      const vBet = validateBetAmount(b, betArg, p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, vBet.error); return res.status(200).send("OK"); }
      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
      await saveUserFast(dbUrl, basePath, cUid, p);

      const rolled = await sendAnimatedEmoji(token, chatId, "🎲");
      await sleepMs(2200);
      const won = cmd === "/odd" ? rolled % 2 === 1 : cmd === "/even" ? rolled % 2 === 0 : rolled === targetNum;
      const mult = cmd === "/guess" ? 5 : 1.9;
      const winAmt = won ? Number((vBet.amount * mult).toFixed(2)) : 0;
      if (won) recordWin(p, winAmt, `${cmd.toUpperCase()} (#${rolled})`);
      else recordLoss(p, vBet.amount, `${cmd.toUpperCase()} (#${rolled})`);
      b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        saveBotConfig(dbUrl, basePath, botId, b),
        sendBotMsg(token, chatId, `🎲 <b>DICE LANDED ON #${rolled} (${rolled % 2 === 0 ? "EVEN" : "ODD"})!</b>\n` + (won ? `🎉 <b>${escHtml(cName)} WON +₹${fmtRs(winAmt)} (${mult}x)!</b>` : `❌ Lost ₹${fmtRs(vBet.amount)}`), null, won ? TG_EFFECTS.PARTY : null)
      ]);
      return res.status(200).send("OK");
    }

    if (cmd === "/battle") {
      const vBet = validateBetAmount(b, args[0], p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nExample: <code>/battle 50</code>`); return res.status(200).send("OK"); }
      const gId = "BT" + Math.floor(100000 + Math.random() * 900000);
      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
      const gObj = { id: gId, type: "BATTLE", chatId, msgId: 0, p1Id: cUid, p1Name: cName, bet: vBet.amount, players: { [cUid]: { id: cUid, name: cName } }, status: "WAITING" };
      const lob = renderBattleLobby(gObj, b.houseFeePct);
      const sent = await sendBotMsg(token, chatId, lob.text, lob.reply_markup);
      if (sent?.ok) { gObj.msgId = sent.result.message_id; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, gObj)]); }
      return res.status(200).send("OK");
    }

    if (cmd === "/quiz" && isGroup) {
      const vBet = validateBetAmount(b, args[0], p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nUsage: <code>/quiz 20</code> (Funded from your wallet!)`); return res.status(200).send("OK"); }
      sendChatAction(token, chatId, "typing");
      const qData = await generateQuizQuestion(b);
      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      const qKey = `QUIZ_${chatId.replace("-", "G")}`;
      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        saveGame(dbUrl, basePath, qKey, { id: qKey, status: "ACTIVE", answer: qData.a, prize: vBet.amount, hostId: cUid }),
        sendBotMsg(token, chatId, `🧠 <b>QUIZ POT${qData.isAi ? " (🤖 AI)" : ""}!</b>\n🏆 Prize: <code>₹${fmtRs(vBet.amount)}</code> (by ${escHtml(cName)})\n\n❓ <b>${escHtml(qData.q)}</b>\n⚡ <i>First exact answer wins! (Host can /cancelquiz)</i>`, null, TG_EFFECTS.FIRE)
      ]);
      return res.status(200).send("OK");
    }

    if (cmd === "/cancelquiz" && isGroup) {
      const qKey = `QUIZ_${chatId.replace("-", "G")}`;
      const activeQuiz = await loadGame(dbUrl, basePath, qKey);
      if (activeQuiz && activeQuiz.status === "ACTIVE" && (String(activeQuiz.hostId) === cUid || isOwner)) {
        activeQuiz.status = "CANCELLED";
        const hp = String(activeQuiz.hostId) === cUid ? p : initPlayer(await loadUserFast(dbUrl, basePath, activeQuiz.hostId), activeQuiz.hostId, "Host", "");
        hp.balance = Number((hp.balance + activeQuiz.prize).toFixed(2));
        await Promise.all([saveGame(dbUrl, basePath, qKey, activeQuiz), saveUserFast(dbUrl, basePath, hp.id, hp), sendBotMsg(token, chatId, `❌ Quiz cancelled — ₹${fmtRs(activeQuiz.prize)} refunded to Host!`)]);
      }
      return res.status(200).send("OK");
    }

    if (isGroup && cmd === "/start") {
      await sendBotMsg(token, chatId, `🎮 <b>@${escHtml(botUsername.toUpperCase())} — GROUP GAME ARENA!</b>\nSend <code>/games</code> to see all 15+ ₹ Games!`, { inline_keyboard: [[{ text: `➕ Open Wallet & Top Up`, url: `https://t.me/${botUsername}?start=topup` }]] });
      return res.status(200).send("OK");
    }

    if (isGroup) return res.status(200).send("OK");

    // ========================================================================
    // F. PRIVATE DM MENUS (1-TAP QUICK BETS + WALLET + UPI TOP-UP + ADMIN)
    // ========================================================================
    if (text === "❌ Cancel" || cmd === "/cancel") {
      p.state = "IDLE";
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, "❌ <b>Cancelled.</b>", isOwner ? buildAdminKeyboard(b) : dmKb)]);
      return res.status(200).send("OK");
    }

    if (text === "🔙 Back to Main Menu" || cmd === "/start") {
      p.state = "IDLE";
      const welcome =
        `╔══════════════════════════╗\n` +
        `   🎮 <b>GROUP GAME ARENA PRO</b>\n` +
        `╚══════════════════════════╝\n\n` +
        `👤 <b>Player:</b> ${escHtml(cName)} (<code>${cUid}</code>)\n` +
        `🏅 <b>Rank:</b> ${getPlayerRank(p.gamesWon)} | 🔥 <b>Streak:</b> <code>${numOrDef(p.winStreak, 0)}</code>\n` +
        `💰 <b>Wallet Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `🔥 <i>Add <b>@${escHtml(botUsername)}</b> to any Group for 1v1 OX, Dice, Dart, Football, Basketball, Bowling & Battle Royale — or tap any Solo Game below!</i>`;
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, welcome, dmKb, TG_EFFECTS.PARTY, protectUser)]);
      return res.status(200).send("OK");
    }

    if (text === "💰 My Wallet") {
      await sendBotMsg(
        token,
        cUid,
        `💰 <b>MY GAME WALLET</b>\n━━━━━━━━━━━━━━━━━━━━\n🏅 <b>Rank:</b> ${getPlayerRank(p.gamesWon)} (Best Streak: 🔥 ${numOrDef(p.bestStreak, 0)})\n💵 <b>Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n➕ <b>Top-Ups:</b> <code>₹${fmtRs(p.totalTopup)}</code> | 🏆 <b>Won:</b> <code>₹${fmtRs(p.totalWon)}</code>\n📤 <b>Withdrawn:</b> <code>₹${fmtRs(p.totalWithdrawn)}</code>\n🏦 <b>UPI ID:</b> <code>${escHtml(p.upiId || "Not Set")}</code>`,
        { inline_keyboard: [[{ text: "🏦 Set / Edit UPI ID", callback_data: "SET_UPI_NOW" }]] },
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (text === "➕ Top Up (UPI / QR)") {
      if (!b.topupUpiId && !b.topupQrPhoto) { await sendBotMsg(token, cUid, `⚠️ UPI Top-Up not configured by Admin yet!`, dmKb); return res.status(200).send("OK"); }
      p.state = "WAIT_TOPUP_AMT";
      const cap = `➕ <b>TOP UP GAME WALLET (UPI / QR)</b>\n━━━━━━━━━━━━━━━━━━━━\n🏦 <b>UPI ID:</b> <code>${escHtml(b.topupUpiId || "Scan QR")}</code>\n📉 <b>Min Top-Up:</b> <code>₹${fmtRs(numOrDef(b.minTopupRs, 10))}</code>\n💰 <b>Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n\n📌 <b>STEP 1 OF 2:</b> Pay via QR/UPI & send the exact ₹ Amount paid below:`;
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), b.topupQrPhoto ? sendBotPhoto(token, cUid, b.topupQrPhoto, cap, buildCancelKeyboard(), protectUser) : sendBotMsg(token, cUid, cap, buildCancelKeyboard(), null, protectUser)]);
      return res.status(200).send("OK");
    }

    if (text === "💸 Withdraw ₹") {
      if (!p.upiId) { p.state = "WAIT_USER_UPI"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🏦 Send your UPI ID (e.g. <code>name@ybl</code>):`, buildCancelKeyboard())]); return res.status(200).send("OK"); }
      p.state = "WAIT_WD_AMT";
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `💸 <b>WITHDRAW TO <code>${escHtml(p.upiId)}</code></b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code> | Min: ₹${fmtRs(numOrDef(b.minWithdraw, 20))}\n👇 Enter ₹ amount:`, buildCancelKeyboard())]);
      return res.status(200).send("OK");
    }

    if (text === "📜 My History") {
      let sb = `📜 <b>MY WALLET & GAME HISTORY</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (!p.history || p.history.length === 0) sb += `<i>No activity yet.</i>`;
      else p.history.slice(0, 15).forEach((l) => { sb += `• ${escHtml(l)}\n`; });
      await sendBotMsg(token, cUid, sb, dmKb, null, protectUser);
      return res.status(200).send("OK");
    }

    if (text === "🛡️ Verify Device") {
      await sendBotMsg(token, cUid, p.verified ? `✅ Verified (${escHtml(p.deviceId)})!` : `🛡️ Verify inside Mini App:`, p.verified ? dmKb : buildVerifyMiniAppKeyboard(cUid, botUsername));
      return res.status(200).send("OK");
    }

    // 1-TAP QUICK BET SOLO GAME LAUNCHERS IN DM!
    const dmGameMap = {
      "💣 Play Mines": { code: "mines", title: "💣 4x4 MINEFIELD ARENA" },
      "✈️ Play Aviator": { code: "aviator", title: "✈️ AVIATOR CRASH ARENA" },
      "🐔 Play Chicken Road": { code: "chicken", title: "🐔 CHICKEN ROAD (UP TO 8.5x)" },
      "🃏 Play Hi-Lo Cards": { code: "hilo", title: "🃏 HIGH / LOW CARD ARENA" },
      "🎰 Play Slots": { code: "slot", title: "🎰 JACKPOT SLOT MACHINE (10x)" },
      "🎡 Play Color Roulette": { code: "color", title: "🎡 COLOR ROULETTE (8x GREEN)" },
      "🪙 Play Coin Flip": { code: "flip", title: "🪙 HEADS / TAILS COIN FLIP" }
    };
    if (dmGameMap[text]) {
      const info = dmGameMap[text];
      await sendBotMsg(
        token,
        cUid,
        `🎮 <b>${info.title}</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>\n\n👇 <b>Tap a Quick Bet below (or type <code>/${info.code} 50</code>):</b>`,
        buildQuickBetInlineKeyboard(info.code, b),
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    // ---- OWNER ADMIN PANEL ----
    if (isOwner) {
      if (text === "👑 Admin Panel" || cmd === "/admin") {
        p.state = "IDLE";
        await Promise.all([
          saveUserFast(dbUrl, basePath, cUid, p),
          sendBotMsg(token, cUid, `👑 <b>GROUP GAME BOT ADMIN PANEL</b>\n💎 Plan: ${prem ? "👑 PREMIUM" : "🟢 STANDARD"}\n🏦 UPI: <code>${escHtml(b.topupUpiId || "Not Set")}</code> | QR: ${b.topupQrPhoto ? "✅" : "❌"}\n💵 Bet: ₹${fmtRs(numOrDef(b.minBet, 5))}–₹${fmtRs(numOrDef(b.maxBet, 5000))} | Fee: ${numOrDef(b.houseFeePct, 5)}%`, buildAdminKeyboard(b), TG_EFFECTS.FIRE)
        ]);
        return res.status(200).send("OK");
      }

      if (text === "💎 Unlock Premium" || text === "👑 Premium Pro (ACTIVE)") {
        if (prem) { await sendBotMsg(token, cUid, `👑 <b>PREMIUM PRO ACTIVE!</b>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY); return res.status(200).send("OK"); }
        p.state = "ADM_PREM_KEY";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `💎 Send Premium Key:`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      if (text === "💳 Set UPI ID & QR") { p.state = "ADM_SET_UPI"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `💳 <b>STEP 1 OF 3: Send UPI ID</b> (e.g. <code>Kumarkor@fam</code>):`, buildCancelKeyboard())]); return res.status(200).send("OK"); }

      if (text === "🧾 Pending Top-Ups") {
        const pend = Object.values((await fbRequest(dbUrl, `${basePath}/topupRequests`, "GET")) || {}).filter((t) => t?.status === "PENDING");
        if (pend.length === 0) { await sendBotMsg(token, cUid, `✅ No pending Top-Ups!`, buildAdminKeyboard(b)); return res.status(200).send("OK"); }
        await Promise.all(pend.slice(0, 6).map((t) => sendBotMsg(token, cUid, `🧾 <b>TOP-UP (#${t.id})</b>\n👤 ${escHtml(t.userName)} (<code>${t.userId}</code>)\n💰 ₹${fmtRs(t.amount)} | UTR: <code>${escHtml(t.utr)}</code>`, { inline_keyboard: [[{ text: `✅ Approve +₹${fmtRs(t.amount)}`, callback_data: `TOP_OK|${t.id}` }, { text: "❌ Reject", callback_data: `TOP_NO|${t.id}` }]] })));
        return res.status(200).send("OK");
      }

      if (text === "💸 Pending Withdrawals") {
        const pend = Object.values((await fbRequest(dbUrl, `${basePath}/withdrawals`, "GET")) || {}).filter((w) => w?.status === "PENDING");
        if (pend.length === 0) { await sendBotMsg(token, cUid, `✅ No pending Withdrawals!`, buildAdminKeyboard(b)); return res.status(200).send("OK"); }
        await Promise.all(pend.slice(0, 6).map((w) => sendBotMsg(token, cUid, `💸 <b>WITHDRAW (#${w.id})</b>\n👤 ${escHtml(w.userName)} (<code>${w.userId}</code>)\n💰 ₹${fmtRs(w.amount)} ➔ <code>${escHtml(w.upiId)}</code>`, { inline_keyboard: [[{ text: `✅ Mark Paid`, callback_data: `WD_OK|${w.id}` }, { text: "❌ Reject & Refund", callback_data: `WD_NO|${w.id}` }]] })));
        return res.status(200).send("OK");
      }

      if (text === "📉 Set Min/Max Bet & Fee") { p.state = "ADM_SET_BET"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📉 Send <code>MIN MAX FEE%</code> (e.g. <code>5 5000 5</code>):`, buildCancelKeyboard())]); return res.status(200).send("OK"); }
      if (text === "📉 Set Min/Max Withdraw") { p.state = "ADM_SET_WD"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📉 Send <code>MIN MAX</code> (e.g. <code>20 10000</code>):`, buildCancelKeyboard())]); return res.status(200).send("OK"); }
      if (text === "💰 Add / Cut User ₹") { p.state = "ADM_MOD_BAL"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `💰 Send <code>USER_ID AMOUNT</code>:`, buildCancelKeyboard())]); return res.status(200).send("OK"); }
      if (text === "🤖 Setup AI Quiz Key") { p.state = "ADM_AI_QUIZ"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🤖 Send Gemini API Key (or <code>OFF</code>):`, buildCancelKeyboard())]); return res.status(200).send("OK"); }
      if (text === "🏆 Set Auto Proof Channel") { p.state = "ADM_PROOF_CH"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🏆 Send Proof Channel <code>@username</code> or <code>CLEAR</code>:`, buildCancelKeyboard())]); return res.status(200).send("OK"); }
      if (text === "📢 Add Force Channel") { p.state = "ADM_ADD_FJ"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📢 Send <code>@channel</code> OR <code>-100ID https://t.me/+INVITE</code>:`, buildCancelKeyboard())]); return res.status(200).send("OK"); }
      if (text === "🗑️ Clear Force Channels") { b.channels = []; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🗑️ Cleared Force Channels!`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (text.startsWith("🛡️ Anti-Screenshot:")) { b.antiScreenshot = !b.antiScreenshot; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🛡️ Anti-Screenshot: ${b.antiScreenshot ? "🟢 ON" : "🔴 OFF"}`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (text.startsWith("🛡️ Device Verify:")) { b.deviceVerifyEnabled = !b.deviceVerifyEnabled; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🛡️ Device Verify: ${b.deviceVerifyEnabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (text.startsWith("🛠️ Maintenance:")) { b.maintenance = !b.maintenance; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🛠️ Maintenance: ${b.maintenance ? "🔴 ON" : "🟢 OFF"}`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (text === "🚫 Ban / Unban User") { p.state = "ADM_BAN"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🚫 Send User ID:`, buildCancelKeyboard())]); return res.status(200).send("OK"); }
      if (text === "📢 Broadcast Users & Groups") { p.state = "ADM_BCAST"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📢 Send Text, Photo, or Video to broadcast:`, buildCancelKeyboard())]); return res.status(200).send("OK"); }

      if (text === "📊 Bot Statistics") {
        const [allP, allG, allT, allW] = await Promise.all([
          fbRequest(dbUrl, `${basePath}/playersMap`, "GET"),
          fbRequest(dbUrl, `${basePath}/groupsMap`, "GET"),
          fbRequest(dbUrl, `${basePath}/topupRequests`, "GET"),
          fbRequest(dbUrl, `${basePath}/withdrawals`, "GET")
        ]);
        const tSum = Object.values(allT || {}).filter((x) => x?.status === "APPROVED").reduce((a, x) => a + numOrDef(x.amount, 0), 0);
        const wSum = Object.values(allW || {}).filter((x) => x?.status === "PAID").reduce((a, x) => a + numOrDef(x.amount, 0), 0);
        await sendBotMsg(token, cUid, `📊 <b>STATISTICS</b>\n👥 Players: <code>${Object.keys(allP || {}).length}</code> | 💬 Groups: <code>${Object.keys(allG || {}).length}</code>\n🎮 Games: <code>${numOrDef(b.totalGamesPlayed, 0)}</code>\n➕ Top-Ups: <code>₹${fmtRs(tSum)}</code> | 📤 Paid: <code>₹${fmtRs(wSum)}</code>`, buildAdminKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text === "💾 Export JSON Backup" || text === "📑 Export Players CSV") {
        sendChatAction(token, cUid, "upload_document");
        if (text === "📑 Export Players CSV") {
          const allP = (await fbRequest(dbUrl, `${basePath}/playersMap`, "GET")) || {};
          let csv = "UserID,Name,Username,BalanceRs,TotalTopup,TotalWon,TotalWithdrawn,GamesPlayed,GamesWon,BestStreak,Banned\n";
          for (const u of Object.values(allP)) {
            if (!u) continue;
            csv += `"${u.id}","${String(u.name || "").replace(/"/g, "")}","${u.username || ""}",${numOrDef(u.balance, 0)},${numOrDef(u.totalTopup, 0)},${numOrDef(u.totalWon, 0)},${numOrDef(u.totalWithdrawn, 0)},${numOrDef(u.gamesPlayed, 0)},${numOrDef(u.gamesWon, 0)},${numOrDef(u.bestStreak, 0)},${Boolean(u.banned)}\n`;
          }
          await sendDocFile(token, cUid, `players_${botUsername}.csv`, csv, "text/csv", `📑 <b>PLAYERS CSV (${Object.keys(allP).length})</b>`);
          return res.status(200).send("OK");
        }
        const full = (await fbRequest(dbUrl, basePath, "GET")) || {};
        if (full.botConfig) full.botConfig = { ...full.botConfig, token: "[REDACTED]" };
        await sendDocFile(token, cUid, `backup_${botUsername}.json`, JSON.stringify(full, null, 2), "application/json", `💾 <b>CLOUD JSON BACKUP</b>`);
        return res.status(200).send("OK");
      }
    }

    // ========================================================================
    // G. MULTI-STEP DM WORKFLOWS
    // ========================================================================
    const st = String(p.state || "IDLE").toUpperCase();
    const isLikelyUtr = /^\d{10,16}$/.test(text);
    const hasRecentTopup = numOrDef(p.tmpTopupAmt, 0) > 0 && Date.now() - numOrDef(p.tmpTopupTime, 0) < 15 * 60 * 1000;

    if (st === "WAIT_TOPUP_UTR" || (st === "IDLE" && isLikelyUtr && hasRecentTopup)) {
      if (text.length < 6) { await sendBotMsg(token, cUid, `⚠️ Send valid 12-Digit UTR:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      const amt = numOrDef(p.tmpTopupAmt, 10);
      p.state = "IDLE"; p.tmpTopupAmt = 0; p.tmpTopupTime = 0;
      const tId = "TOP-" + Math.floor(100000 + Math.random() * 900000);
      const tObj = { id: tId, userId: cUid, userName: cName, username: cUname, amount: amt, utr: text, status: "PENDING", createdAt: formatIstShort(Date.now()) };
      addHistory(p, `⏳ Top-Up Submitted (#${tId}): ₹${fmtRs(amt)}`);
      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        fbRequest(dbUrl, `${basePath}/topupRequests/${tId}`, "PUT", tObj),
        sendBotMsg(token, cUid, `✅ <b>TOP-UP SUBMITTED (#${tId})!</b>\n💰 ₹${fmtRs(amt)} | UTR: <code>${escHtml(text)}</code>`, dmKb),
        sendBotMsg(token, ownerId, `➕ <b>NEW UPI TOP-UP (#${tId})</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💰 ₹${fmtRs(amt)} | UTR: <code>${escHtml(text)}</code>`, {
          inline_keyboard: [[{ text: `✅ Approve +₹${fmtRs(amt)}`, callback_data: `TOP_OK|${tId}` }, { text: "❌ Reject", callback_data: `TOP_NO|${tId}` }]]
        }, TG_EFFECTS.FIRE)
      ]);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_TOPUP_AMT") {
      const amt = parseFloat(text);
      const minT = numOrDef(b.minTopupRs, 10);
      if (isNaN(amt) || amt < minT) { await sendBotMsg(token, cUid, `⚠️ Min Top-Up is ₹${fmtRs(minT)}:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      p.tmpTopupAmt = amt; p.tmpTopupTime = Date.now(); p.state = "WAIT_TOPUP_UTR";
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🧾 <b>STEP 2 OF 2: Send 12-Digit UTR</b> (Paid ₹${fmtRs(amt)}):`, buildCancelKeyboard())]);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_USER_UPI") {
      if (!text.includes("@")) { await sendBotMsg(token, cUid, `⚠️ Invalid UPI ID!`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      p.upiId = text.trim(); p.state = "IDLE";
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ UPI Saved: <code>${escHtml(p.upiId)}</code>`, dmKb)]);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_WD_AMT") {
      const amt = parseFloat(text);
      const minW = numOrDef(b.minWithdraw, 20);
      const maxW = numOrDef(b.maxWithdraw, 10000);
      if (isNaN(amt) || amt < minW || amt > maxW || amt > p.balance) { await sendBotMsg(token, cUid, `❌ Invalid amount or low balance!`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      p.balance = Number((p.balance - amt).toFixed(2)); p.state = "IDLE";
      const wId = "WD-" + Math.floor(100000 + Math.random() * 900000);
      const wObj = { id: wId, userId: cUid, userName: cName, username: cUname, upiId: p.upiId, amount: amt, status: "PENDING", createdAt: formatIstShort(Date.now()) };
      addHistory(p, `⏳ UPI Withdraw (#${wId}): -₹${fmtRs(amt)}`);
      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        fbRequest(dbUrl, `${basePath}/withdrawals/${wId}`, "PUT", wObj),
        sendBotMsg(token, cUid, `✅ <b>WITHDRAW SUBMITTED (#${wId})!</b>\n💰 ₹${fmtRs(amt)} ➔ <code>${escHtml(p.upiId)}</code>`, dmKb),
        sendBotMsg(token, ownerId, `💸 <b>NEW WITHDRAW (#${wId})</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💰 ₹${fmtRs(amt)} ➔ <code>${escHtml(p.upiId)}</code>`, {
          inline_keyboard: [[{ text: `✅ Mark Paid (₹${fmtRs(amt)})`, callback_data: `WD_OK|${wId}` }, { text: "❌ Reject & Refund", callback_data: `WD_NO|${wId}` }]]
        }, TG_EFFECTS.FIRE)
      ]);
      return res.status(200).send("OK");
    }

    if (isOwner) {
      if (st === "ADM_PREM_KEY") {
        p.state = "IDLE";
        if (text === MASTER_PREMIUM_KEY || text === "252010") { b.isPremium = true; b.premiumExpiresAt = 0; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `👑 <b>PREMIUM UNLOCKED!</b>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)]); }
        else await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `❌ Invalid Key!`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }
      if (st === "ADM_SET_UPI") { b.topupUpiId = text.trim(); p.state = "ADM_SET_QR"; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📸 <b>STEP 2 OF 3: Send QR Photo</b> (or URL / <code>SKIP</code> / <code>REMOVE</code>):`, buildCancelKeyboard())]); return res.status(200).send("OK"); }
      if (st === "ADM_SET_QR") {
        if (incomingPhotoId) b.topupQrPhoto = incomingPhotoId;
        else if (text.toUpperCase() === "REMOVE") b.topupQrPhoto = "";
        else if (text.toUpperCase() !== "SKIP") b.topupQrPhoto = text.trim();
        p.state = "ADM_SET_MIN_TOPUP";
        await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📉 <b>STEP 3 OF 3: Send Min Top-Up ₹:</b>`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }
      if (st === "ADM_SET_MIN_TOPUP") { b.minTopupRs = Math.max(1, parseFloat(text) || 10); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ UPI ID, QR & Min Top-Up Saved!`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)]); return res.status(200).send("OK"); }
      if (st === "ADM_SET_BET") {
        const pts = text.split(/\s+/); p.state = "IDLE";
        if (pts.length >= 2) { b.minBet = Math.max(1, parseFloat(pts[0]) || 5); b.maxBet = Math.max(b.minBet, parseFloat(pts[1]) || 5000); if (pts[2] !== undefined) b.houseFeePct = Math.min(30, Math.max(0, parseFloat(pts[2]) || 0)); }
        await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Bet Settings Saved!`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }
      if (st === "ADM_SET_WD") {
        const pts = text.split(/\s+/); p.state = "IDLE";
        if (pts.length >= 2) { b.minWithdraw = Math.max(1, parseFloat(pts[0]) || 20); b.maxWithdraw = Math.max(b.minWithdraw, parseFloat(pts[1]) || 10000); }
        await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Withdraw Limits Saved!`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }
      if (st === "ADM_MOD_BAL") {
        const pts = text.split(/\s+/); p.state = "IDLE";
        if (pts.length >= 2) {
          const tId = pts[0].replace(/\D/g, ""); const d = parseFloat(pts[1]) || 0;
          const tp = initPlayer(await loadUserFast(dbUrl, basePath, tId), tId, "Player " + tId, "");
          tp.balance = Math.max(0, Number((tp.balance + d).toFixed(2)));
          addHistory(tp, `👑 Admin: ${d >= 0 ? "+" : ""}₹${fmtRs(d)}`);
          await Promise.all([saveUserFast(dbUrl, basePath, tId, tp), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Updated <code>${tId}</code> to ₹${fmtRs(tp.balance)}`, buildAdminKeyboard(b)), sendBotMsg(token, tId, `💰 <b>Admin Updated Balance:</b> <code>₹${fmtRs(tp.balance)}</code>`)]);
          return res.status(200).send("OK");
        }
        await saveUserFast(dbUrl, basePath, cUid, p); return res.status(200).send("OK");
      }
      if (st === "ADM_AI_QUIZ") { p.state = "IDLE"; b.aiQuiz = text.toUpperCase() === "OFF" ? { enabled: false, apiKey: "", model: "gemini-3.5-flash-lite" } : { enabled: true, apiKey: text.trim(), model: "gemini-3.5-flash-lite" }; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🤖 AI Quiz Updated!`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (st === "ADM_PROOF_CH") { p.state = "IDLE"; b.proofChannel = text.toUpperCase() === "CLEAR" ? "" : text.trim(); await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🏆 Proof Channel Saved!`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (st === "ADM_ADD_FJ") {
        p.state = "IDLE"; const pts = text.split(/\s+/);
        const chs = toArr(b.channels);
        if (pts.length >= 2 && pts[0].startsWith("-100")) chs.push({ chatId: pts[0], link: pts[1], title: "🔒 Join Private Channel" });
        else { let ch = pts[0].trim(); if (!ch.startsWith("@")) ch = "@" + ch.replace("https://t.me/", "").replace("/", ""); chs.push({ chatId: ch, link: "https://t.me/" + ch.replace("@", ""), title: "📢 Join " + ch }); }
        b.channels = chs;
        await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Force Channel Added!`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }
      if (st === "ADM_BAN") {
        const tId = text.replace(/\D/g, ""); p.state = "IDLE";
        if (tId) {
          const tp = initPlayer(await loadUserFast(dbUrl, basePath, tId), tId, "Player " + tId, "");
          tp.banned = !tp.banned;
          await Promise.all([saveUserFast(dbUrl, basePath, tId, tp), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ User <code>${tId}</code>: ${tp.banned ? "🚫 BANNED" : "🟢 UNBANNED"}`, buildAdminKeyboard(b))]);
          return res.status(200).send("OK");
        }
        await saveUserFast(dbUrl, basePath, cUid, p); return res.status(200).send("OK");
      }
      if (st === "ADM_BCAST") {
        p.state = "IDLE";
        const [allP, allG] = await Promise.all([fbRequest(dbUrl, `${basePath}/playersMap`, "GET"), fbRequest(dbUrl, `${basePath}/groupsMap`, "GET")]);
        const targetIds = [...Object.keys(allP || {}), ...Object.values(allG || {}).map((g) => g?.id).filter(Boolean)];
        const bHtml = `📢 <b>OFFICIAL ANNOUNCEMENT</b>\n━━━━━━━━━━━━━━━━━━━━\n${text}`;
        for (let i = 0; i < targetIds.length; i += 15) {
          await Promise.all(targetIds.slice(i, i + 15).map((tid) => incomingVideoId ? sendBotVideo(token, tid, incomingVideoId, bHtml) : incomingPhotoId ? sendBotPhoto(token, tid, incomingPhotoId, bHtml) : sendBotMsg(token, tid, bHtml)));
        }
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Broadcast delivered to ${targetIds.length} chats!`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)]);
        return res.status(200).send("OK");
      }
    }

    await sendBotMsg(token, cUid, `🎮 <b>Choose a game or wallet option below!</b>`, dmKb, null, protectUser);
  } catch (err) {}

  return res.status(200).send("OK");
}