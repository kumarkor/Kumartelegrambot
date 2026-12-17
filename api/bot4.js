// ============================================================================
// 👑 FILE: api/bot4.js — TURBO 24/7 STYLISH GROUP GAME BOT OS (₹ WALLET ONLY) 👑
// Endpoint: https://kumartelegrambot.vercel.app/api/bot4
//
// STRICT RULES & ARCHITECTURE:
// - 100% ₹ (INR) Wallet ONLY — Zero Coins, Zero Free ₹ / Daily / Refer Bonuses!
// - Users add funds via Admin UPI ID + QR Code Top-Up (Amount + 12-Digit UTR)
// - Full Main Bot Maker Sync (`connect_bot`, `set_premium`, `delete_bot`)
// - Turbo Speed: Hot RAM Config Cache (15s) + RAM Dedup + Targeted Firebase Reads
//
// 12+ SUPER STYLISH GROUP & SOLO GAMES:
// 1. ❌⭕ Tic-Tac-Toe (OX) 1v1 Live Inline Board (`/ox 50`)
// 2. 🎲 Animated Dice Duel 1v1 (`/dice 50`)
// 3. 🎯 Animated Dart Duel 1v1 (`/dart 50`)
// 4. ⚽ Animated Football Duel 1v1 (`/foot 50`)
// 5. 🏀 Animated Basketball Duel 1v1 (`/basket 50`)
// 6. 🎳 Animated Bowling Duel 1v1 (`/bowl 50`)
// 7. 💣 Minefield 4x4 Diamond vs Bomb (`/mines 50`) with Live Cash Out!
// 8. ✈️ Aviator Rocket Crash (`/aviator 50`) with Live Multiplier Climb!
// 9. 🎰 Jackpot Slot Machine (`/slot 20`) — Up to 10x Instant Win!
// 10. 🪙 Heads / Tails Coin Flip (`/flip 50`) — Instant 1.9x Payout!
// 11. 🔢 Odd / Even & Lucky Number 1-6 (`/odd 50`, `/even 50`, `/guess 6 50`)
// 12. 🔫 Battle Royale Multiplayer Pot (`/battle 50`) — 2 to 10 Players!
// 13. 🧠 Host/AI Funded Quiz Pot (`/quiz 20`) — Zero Free Money!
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
// 1. CORE FORMATTING & MATH UTILITIES
// ============================================================================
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

function formatIstShort(epochMs) {
  const d = new Date(Number(epochMs || Date.now()) + 5.5 * 60 * 60 * 1000);
  let h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${String(h).padStart(2, "0")}:${m} ${ap}`;
}

function addHistory(p, entry) {
  if (!Array.isArray(p.history)) p.history = [];
  p.history.unshift(`[${formatIstShort(Date.now())}] ${entry}`);
  if (p.history.length > 25) p.history = p.history.slice(0, 25);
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
    return { ok: false, error: `❌ <b>Insufficient Wallet Balance!</b>\n💰 Your Balance: <code>₹${fmtRs(userBalance)}</code> | Needed: <code>₹${fmtRs(amt)}</code>\n👉 Open Bot DM & tap <b>➕ Top Up (UPI / QR)</b> to add funds!` };
  }
  return { ok: true, amount: Number(amt.toFixed(2)) };
}

// ============================================================================
// 2. 1-USER 1-DEVICE PRIVATE MINI-APP VERIFICATION (PREMIUM SHIELD)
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
      return { allowed: false, banned: true, verified: false, deviceId: data.deviceId || "DEV-BANNED", reason: data.reason || "MULTIPLE_ACCOUNTS_SAME_DEVICE" };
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
// 3. ATOMIC FIREBASE LAYER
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
// 4. TELEGRAM API HELPERS (ANIMATED EMOJIS, PHOTOS, DOCUMENTS, EFFECTS)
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
  const payload = {
    chat_id: String(chatId),
    text: htmlText,
    parse_mode: "HTML",
    disable_web_page_preview: true
  };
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
// 5. PREMIUM AI QUIZ GENERATOR (GEMINI 3.5 FLASH-LITE WITH MATH FALLBACK)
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
          contents: [{ role: "user", parts: [{ text: "Generate 1 fun short Indian GK / Cricket / Bollywood / Tech trivia question with a short 1-2 word answer. Reply strictly in JSON: {\"q\":\"...\",\"a\":\"...\"}" }] }],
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

  // Fast built-in Math Blitz fallback
  const a = Math.floor(12 + Math.random() * 85);
  const c = Math.floor(6 + Math.random() * 45);
  const ops = [
    { sym: "+", ans: a + c },
    { sym: "-", ans: a - c },
    { sym: "×", ans: Math.floor(a / 4) * Math.floor(c / 3) }
  ];
  const pick = ops[Math.floor(Math.random() * ops.length)];
  const qStr = pick.sym === "×" ? `What is ${Math.floor(a / 4)} × ${Math.floor(c / 3)}?` : `What is ${a} ${pick.sym} ${c}?`;
  return { q: qStr, a: String(pick.ans), isAi: false };
}

// ============================================================================
// 6. PARALLEL FORCE-JOIN CHECKER (PREMIUM)
// ============================================================================
async function verifyForceJoinFast(token, b, p, uid, forceRefresh = false) {
  if (isBotOwner(b, uid)) return true;
  const chs = Array.isArray(b.channels) ? b.channels : [];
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
// 7. SUPER STYLISH GAME RENDERERS (TIC-TAC-TOE, MINES, AVIATOR, BATTLE)
// ============================================================================
function checkOxWinner(board) {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  if (board.every((cell) => cell !== "")) return "DRAW";
  return "";
}

function renderOxBoard(g) {
  const turnUser = g.turn === "X" ? `❌ ${escHtml(g.p1Name)}` : `⭕ ${escHtml(g.p2Name)}`;
  const text =
    `╔════════════════════════╗\n` +
    `   ❌⭕ <b>TIC-TAC-TOE 1v1 ARENA</b>\n` +
    `╚════════════════════════╝\n\n` +
    `⚔️ <b>${escHtml(g.p1Name)} (❌)</b>  vs  <b>${escHtml(g.p2Name)} (⭕)</b>\n` +
    `💰 <b>Winning Pot:</b> <code>₹${fmtRs(g.winPot)}</code> (Bet: ₹${fmtRs(g.bet)})\n` +
    `🎯 <b>Current Turn:</b> ${turnUser}`;

  const inline_keyboard = [];
  for (let r = 0; r < 3; r++) {
    const row = [];
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const cell = g.board[idx];
      const lbl = cell === "X" ? "❌" : cell === "O" ? "⭕" : "⬜";
      row.push({ text: lbl, callback_data: `OX_MV|${g.id}|${idx}` });
    }
    inline_keyboard.push(row);
  }
  return { text, reply_markup: { inline_keyboard } };
}

function renderMinesBoard(g, revealAll = false) {
  const mult = MINES_MULTIPLIERS[Math.min(g.opened.length, MINES_MULTIPLIERS.length - 1)];
  const currentWin = Number((g.bet * mult).toFixed(2));
  const nextMult = MINES_MULTIPLIERS[Math.min(g.opened.length + 1, MINES_MULTIPLIERS.length - 1)];

  const text =
    `╔════════════════════════╗\n` +
    `   💣 <b>MINEFIELD — 4x4 ARENA</b>\n` +
    `╚════════════════════════╝\n\n` +
    `👤 <b>Player:</b> ${escHtml(g.p1Name)}\n` +
    `💵 <b>Bet:</b> <code>₹${fmtRs(g.bet)}</code> | 💣 <b>Hidden Bombs:</b> <code>3</code>\n` +
    `💎 <b>Safe Tiles Found:</b> <code>${g.opened.length}</code>\n` +
    `📈 <b>Current Multiplier:</b> <code>${mult}x</code> ➔ <b>₹${fmtRs(currentWin)}</b>\n` +
    (!revealAll ? `🔥 <i>Next Diamond: ${nextMult}x • Tap Cash Out anytime!</i>` : "");

  const inline_keyboard = [];
  for (let r = 0; r < 4; r++) {
    const row = [];
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      const isBomb = g.bombs.includes(idx);
      const isOpen = g.opened.includes(idx);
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

  if (!revealAll && g.opened.length > 0) {
    inline_keyboard.push([{ text: `💰 CASH OUT ₹${fmtRs(currentWin)} (${mult}x)`, callback_data: `MINE_OUT|${g.id}` }]);
  }
  return { text, reply_markup: { inline_keyboard } };
}

function renderAviatorCard(g, statusNote = "") {
  const mult = AVIATOR_STEPS[Math.min(g.step, AVIATOR_STEPS.length - 1)];
  const nextMult = AVIATOR_STEPS[Math.min(g.step + 1, AVIATOR_STEPS.length - 1)];
  const curWin = Number((g.bet * mult).toFixed(2));
  const trail = "▫️".repeat(Math.min(g.step, 8)) + (g.status === "CRASHED" ? "💥" : "✈️");

  const text =
    `╔════════════════════════╗\n` +
    `   ✈️ <b>AVIATOR CRASH ARENA</b>\n` +
    `╚════════════════════════╝\n\n` +
    `👤 <b>Pilot:</b> ${escHtml(g.p1Name)}\n` +
    `💵 <b>Bet:</b> <code>₹${fmtRs(g.bet)}</code>\n` +
    `🚀 <b>Flight Path:</b> ${trail}\n` +
    `📈 <b>Current Altitude:</b> <code>${mult}x</code> ➔ <b>₹${fmtRs(curWin)}</b>\n` +
    (statusNote ? `\n${statusNote}` : `\n🔥 <i>Climb to ${nextMult}x or Cash Out now before crash!</i>`);

  const inline_keyboard = [];
  if (g.status === "ACTIVE") {
    const row = [];
    if (g.step + 1 < AVIATOR_STEPS.length) {
      row.push({ text: `🚀 Fly to ${nextMult}x`, callback_data: `AVI_FLY|${g.id}` });
    }
    if (g.step > 0) {
      row.push({ text: `💰 Cash Out ₹${fmtRs(curWin)}`, callback_data: `AVI_OUT|${g.id}` });
    }
    inline_keyboard.push(row);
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
    `🏆 <b>Winner Prize Pot:</b> <code>₹${fmtRs(winPot)}</code>\n` +
    `👥 <b>Joined Fighters (${players.length}/10):</b>\n${pLines}\n` +
    `👇 <i>Tap Join below! Host can start once 2+ fighters join:</i>`;

  const inline_keyboard = [
    [{ text: `🔫 Join Battle (-₹${fmtRs(g.bet)})`, callback_data: `BAT_JOIN|${g.id}` }],
    [{ text: "🔥 Start Battle Now (Host)", callback_data: `BAT_GO|${g.id}` }]
  ];
  return { text, reply_markup: { inline_keyboard } };
}

// ============================================================================
// 8. KEYBOARDS (PRIVATE DM WALLET + GAMES + OWNER ADMIN PANEL)
// ============================================================================
function buildDmMainKeyboard(b, isOwner) {
  const rows = [
    [{ text: "🎮 All Group Games" }, { text: "💰 My Wallet" }],
    [{ text: "➕ Top Up (UPI / QR)" }, { text: "💸 Withdraw ₹" }],
    [{ text: "💣 Play Mines" }, { text: "✈️ Play Aviator" }],
    [{ text: "🎰 Play Slots" }, { text: "🪙 Play Coin Flip" }],
    [{ text: "🏆 Top Leaderboard" }, { text: "📜 My History" }]
  ];
  if (b.deviceVerifyEnabled) {
    rows.push([{ text: "🛡️ Verify Device" }]);
  }
  if (isOwner) {
    rows.push([{ text: "👑 Admin Panel" }]);
  }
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

function getGameCommandsGuideHtml(botUname, b) {
  const minB = fmtRs(numOrDef(b.minBet, 5));
  const maxB = fmtRs(numOrDef(b.maxBet, 5000));
  return (
    `╔══════════════════════════╗\n` +
    `   🎮 <b>GROUP GAME ARENA GUIDE</b>\n` +
    `╚══════════════════════════╝\n\n` +
    `⚔️ <b>1v1 MULTIPLAYER DUELS (IN GROUP):</b>\n` +
    `• <code>/ox 50</code> — ❌⭕ Tic-Tac-Toe 1v1\n` +
    `• <code>/dice 50</code> — 🎲 Animated Dice Duel\n` +
    `• <code>/dart 50</code> — 🎯 Dart Bullseye Duel\n` +
    `• <code>/foot 50</code> — ⚽ Football Penalty Duel\n` +
    `• <code>/basket 50</code> — 🏀 Basketball Duel\n` +
    `• <code>/bowl 50</code> — 🎳 Bowling Strike Duel\n\n` +
    `🔥 <b>GROUP PARTY & SOLO ARENA:</b>\n` +
    `• <code>/battle 50</code> — 🔫 Battle Royale (2–10 Players)\n` +
    `• <code>/mines 50</code> — 💣 4x4 Minefield (Cash Out)\n` +
    `• <code>/aviator 50</code> — ✈️ Aviator Rocket Crash\n` +
    `• <code>/slot 20</code> — 🎰 Jackpot Slot (Up to 10x)\n` +
    `• <code>/flip 50</code> — 🪙 Heads / Tails (1.9x)\n` +
    `• <code>/odd 50</code> | <code>/even 50</code> — 🎲 Odd/Even (1.9x)\n` +
    `• <code>/guess 6 50</code> — 🎯 Lucky 1–6 (5x Payout!)\n` +
    `• <code>/quiz 20</code> — 🧠 Host-Funded Quiz Pot\n\n` +
    `💰 <b>WALLET COMMANDS:</b>\n` +
    `• <code>/bal</code> — Check ₹ Wallet Balance\n` +
    `• <code>/top</code> — Top 10 Richest Players\n` +
    `• <code>/pay 50</code> (reply to friend) — Send ₹\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `💵 <b>Bet Limits:</b> <code>₹${minB} – ₹${maxB}</code>\n` +
    `➕ <i>Need balance? Open @${escHtml(botUname)} in DM to Top Up via UPI / QR!</i>`
  );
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
  if (!Array.isArray(p.history)) p.history = [];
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
      endpoint: dynamicWebhookBase,
      botType: BOT_TYPE_TAG,
      engine: "Kurmurya TURBO 24/7 Group Game Bot (₹ Wallet + UPI/QR Top-Up)",
      status: "24/7_TURBO_ONLINE"
    });
  }

  const botId = req.query?.botId ? String(req.query.botId).trim() : "";
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

  // --------------------------------------------------------------------------
  // A. MAIN BOT MAKER APIs (`connect_bot`, `set_premium`, `delete_bot`)
  // --------------------------------------------------------------------------
  if (!botId && body.action === "set_premium" && body.botId) {
    try {
      const tId = String(body.botId).trim();
      const cloud = await loadBotConfigFast(tId, true);
      if (!cloud || !cloud.cfg) return res.status(200).json({ success: false, error: "Bot not found!" });
      const cfg = cloud.cfg;
      const enable = body.isPremium !== false;
      const days = numOrDef(body.days, 0);
      cfg.isPremium = enable;
      cfg.premiumExpiresAt = enable && days > 0 ? Date.now() + days * 24 * 60 * 60 * 1000 : 0;
      await saveBotConfig(cloud.dbUrl, cloud.basePath, tId, cfg);

      if (cfg.token && cfg.owner) {
        await sendBotMsg(
          cfg.token,
          cfg.owner,
          enable
            ? `👑 <b>GROUP GAME BOT PREMIUM ACTIVATED ON @${escHtml(cfg.username)}!</b>\n💎 Plan: <code>${days > 0 ? days + " Days" : "LIFETIME"}</code>\n✅ AI Quiz, Proof Channel, Anti-Screenshot, Device Shield & Export Unlocked!`
            : `ℹ️ <b>Premium deactivated on @${escHtml(cfg.username)}.</b>`,
          buildDmMainKeyboard(cfg, true),
          TG_EFFECTS.PARTY
        );
      }
      return res.status(200).json({ success: true, botId: tId, isPremium: cfg.isPremium });
    } catch (e) {
      return res.status(200).json({ success: false, error: e.message });
    }
  }

  if (!botId && body.action === "connect_bot") {
    try {
      const token = String(body.token || "").trim();
      const owner = String(body.adminId || body.owner || MASTER_ADMIN).replace(/\D/g, "");
      const meRes = await tgPost(token, "getMe", {});
      if (!meRes || !meRes.ok) return res.status(200).json({ success: false, error: "Invalid Bot Token!" });

      const bId = String(meRes.result.id);
      const uname = meRes.result.username || "GroupGameBot";
      const bName = meRes.result.first_name || "Group Game Arena Bot";
      const whUrl = `${dynamicWebhookBase}?botId=${encodeURIComponent(bId)}`;

      await tgPost(token, "setWebhook", {
        url: whUrl,
        drop_pending_updates: true,
        allowed_updates: ["message", "callback_query"]
      });

      const existing = await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "GET");
      const isSwitching = existing && existing.botConfig && existing.botConfig.botType !== BOT_TYPE_TAG;
      if (isSwitching) {
        await Promise.all([
          fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "DELETE"),
          fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "DELETE")
        ]);
      }

      const keep = !isSwitching && existing?.botConfig ? existing.botConfig : null;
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
        channels: keep && Array.isArray(keep.channels) ? keep.channels : [],
        aiQuiz: keep && keep.aiQuiz ? keep.aiQuiz : { enabled: false, apiKey: "", model: "gemini-3.5-flash-lite" },
        totalGamesPlayed: keep ? numOrDef(keep.totalGamesPlayed, 0) : 0,
        totalVolumeRs: keep ? numOrDef(keep.totalVolumeRs, 0) : 0
      };

      const nodeToSave = {
        botConfig: cfg,
        playersMap: !isSwitching && existing?.playersMap ? existing.playersMap : {},
        groupsMap: !isSwitching && existing?.groupsMap ? existing.groupsMap : {},
        games: {},
        topupRequests: !isSwitching && existing?.topupRequests ? existing.topupRequests : {},
        withdrawals: !isSwitching && existing?.withdrawals ? existing.withdrawals : {}
      };

      clearHotConfig(bId);
      await Promise.all([
        fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "PUT", nodeToSave),
        fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "PUT", nodeToSave)
      ]);
      setHotConfig(bId, PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}`, cfg);

      await sendBotMsg(
        token,
        owner,
        `🎮 <b>YOUR 24/7 STYLISH GROUP GAME BOT IS LIVE!</b>\n━━━━━━━━━━━━━━━━━━━━\n🏷️ <b>Bot Name:</b> ${escHtml(bName)}\n🤖 <b>Username:</b> @${escHtml(uname)}\n👑 <b>Owner ID:</b> <code>${owner}</code>\n💰 <b>Wallet Mode:</b> <code>₹ Only (UPI & QR Top-Up • Zero Free ₹)</code>\n\n👇 Add @${escHtml(uname)} to any Telegram Group & send <b>/start</b> here to configure your UPI ID & QR!`,
        buildDmMainKeyboard(cfg, true),
        TG_EFFECTS.PARTY
      );

      // Returns exact success fields expected by Main Bot Maker!
      return res.status(200).json({
        success: true,
        botId: bId,
        botName: bName,
        botUsername: uname,
        isPremium: cfg.isPremium,
        webhookUrl: whUrl
      });
    } catch (e) {
      return res.status(200).json({ success: false, error: e.message });
    }
  }

  if (!botId && body.action === "delete_bot" && body.botId) {
    const dId = String(body.botId);
    clearHotConfig(dId);
    await Promise.all([
      fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${dId}`, "DELETE"),
      fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${dId}`, "DELETE")
    ]);
    return res.status(200).json({ success: true });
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

    // Register Group ID silently for Multi-Group Broadcasts
    if (isGroup && !isCb && upd.message?.text?.startsWith("/")) {
      fbRequest(dbUrl, `${basePath}/groupsMap/${chatId.replace("-", "G")}`, "PUT", { id: chatId, title: chatObj.title || "Group", activeAt: Date.now() }).catch(() => {});
    }

    const rawP = await loadUserFast(dbUrl, basePath, cUid);
    const p = initPlayer(rawP, cUid, cName, cUname);
    const dmKb = buildDmMainKeyboard(b, isOwner);

    if (p.banned && !isOwner) {
      if (isCb) await answerCb(token, upd.callback_query.id, "🚫 You are BANNED!", true);
      else if (!isGroup) await sendBotMsg(token, cUid, "🚫 <b>Your account is banned from this bot.</b>");
      return res.status(200).send("BANNED");
    }

    if (b.maintenance && !isOwner) {
      if (isCb) await answerCb(token, upd.callback_query.id, "🛠️ Bot is under maintenance!", true);
      else if (!isGroup) await sendBotMsg(token, cUid, "🛠️ <b>Bot is under maintenance.</b>");
      return res.status(200).send("MAINTENANCE");
    }

    // ========================================================================
    // C. INLINE CALLBACK HANDLERS (ALL GAMES + TOP-UP + WITHDRAW + VERIFY)
    // ========================================================================
    if (isCb) {
      const cbq = upd.callback_query;
      const data = String(cbq.data || "").trim();
      const cbId = cbq.id;
      const msgId = cbq.message?.message_id;

      if (data === "NOOP") { await answerCb(token, cbId, "Game finished", false); return res.status(200).send("OK"); }

      if (data === "FJ_VERIFY") {
        const ok = await verifyForceJoinFast(token, b, p, cUid, true);
        if (ok) {
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), answerCb(token, cbId, "✅ Verified!", true), sendBotMsg(token, cUid, `✅ <b>Verified! You can play now!</b>`, dmKb)]);
        } else {
          await answerCb(token, cbId, "❌ Join all channels first!", true);
        }
        return res.status(200).send("OK");
      }

      if (data === "VERIFY_CHECK_ME") {
        const v = await checkDeviceVerifyApi(cUid, botUsername);
        if (v.banned) {
          p.banned = true; p.verified = false;
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), answerCb(token, cbId, "🚫 403 BANNED: Multi-account device!", true)]);
          return res.status(200).send("OK");
        }
        if (v.allowed && v.verified) {
          p.verified = true; p.deviceId = v.deviceId;
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), answerCb(token, cbId, "✅ Device Verified!", true), sendBotMsg(token, cUid, `✅ <b>Verified (${escHtml(v.deviceId)})!</b>`, dmKb, TG_EFFECTS.PARTY)]);
          return res.status(200).send("OK");
        }
        await answerCb(token, cbId, "❌ Not verified yet! Open Mini App first.", true);
        return res.status(200).send("OK");
      }

      // ---- 1. ACCEPT 1v1 EMOJI SPORTS DUEL (🎲 🎯 ⚽ 🏀 🎳) ----
      if (data.startsWith("DUEL_ACC|")) {
        const gId = data.split("|")[1];
        const g = await loadGame(dbUrl, basePath, gId);
        if (!g || g.status !== "WAITING") { await answerCb(token, cbId, "⚠️ Duel already started or expired!", true); return res.status(200).send("OK"); }
        if (String(g.p1Id) === cUid) { await answerCb(token, cbId, "⚠️ You cannot accept your own duel!", true); return res.status(200).send("OK"); }
        if (p.balance < g.bet) { await answerCb(token, cbId, `❌ Need ₹${fmtRs(g.bet)}! Top up in @${botUsername} DM.`, true); return res.status(200).send("OK"); }

        // Lock game immediately + deduct Player 2 bet
        g.status = "RUNNING";
        g.p2Id = cUid; g.p2Name = cName;
        p.balance = Number((p.balance - g.bet).toFixed(2));
        p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
        await Promise.all([
          saveGame(dbUrl, basePath, gId, g),
          saveUserFast(dbUrl, basePath, cUid, p),
          answerCb(token, cbId, `⚔️ Accepted! Rolling ${g.emoji}...`, false),
          editBotMsg(token, g.chatId, g.msgId, `⚔️ <b>${escHtml(g.gameName.toUpperCase())} STARTED!</b>\n${escHtml(g.p1Name)} vs ${escHtml(cName)} • Pot: <code>₹${fmtRs(g.winPot)}</code>\n\n<i>Rolling ${g.emoji} for both players...</i>`, null)
        ]);

        // Roll real animated Telegram Emojis for both players!
        const [v1, v2] = await Promise.all([sendAnimatedEmoji(token, g.chatId, g.emoji), sendAnimatedEmoji(token, g.chatId, g.emoji)]);
        await sleepMs(2600);

        const p1Obj = initPlayer(await loadUserFast(dbUrl, basePath, g.p1Id), g.p1Id, g.p1Name, "");
        g.status = "ENDED";

        let resultText = "";
        if (v1 === v2) {
          // Draw -> Refund both bets!
          p1Obj.balance = Number((p1Obj.balance + g.bet).toFixed(2));
          p.balance = Number((p.balance + g.bet).toFixed(2));
          addHistory(p1Obj, `🤝 ${g.gameName} Draw (${v1}-${v2}): Refunded ₹${fmtRs(g.bet)}`);
          addHistory(p, `🤝 ${g.gameName} Draw (${v1}-${v2}): Refunded ₹${fmtRs(g.bet)}`);
          resultText =
            `🤝 <b>${escHtml(g.gameName.toUpperCase())} — DRAW!</b>\n━━━━━━━━━━━━━━━━━━━━\n` +
            `${g.emoji} <b>${escHtml(g.p1Name)}:</b> <code>${v1}</code>  |  ${g.emoji} <b>${escHtml(cName)}:</b> <code>${v2}</code>\n` +
            `🔄 <i>Both players refunded ₹${fmtRs(g.bet)}!</i>`;
        } else {
          const p1Won = v1 > v2;
          const winner = p1Won ? p1Obj : p;
          const loser = p1Won ? p : p1Obj;
          winner.balance = Number((winner.balance + g.winPot).toFixed(2));
          winner.totalWon = Number((numOrDef(winner.totalWon, 0) + g.winPot).toFixed(2));
          winner.gamesWon = numOrDef(winner.gamesWon, 0) + 1;
          loser.totalLost = Number((numOrDef(loser.totalLost, 0) + g.bet).toFixed(2));
          addHistory(winner, `🏆 Won ${g.gameName}: +₹${fmtRs(g.winPot)}`);
          addHistory(loser, `❌ Lost ${g.gameName}: -₹${fmtRs(g.bet)}`);

          resultText =
            `🏆 <b>${escHtml(g.gameName.toUpperCase())} RESULT!</b>\n━━━━━━━━━━━━━━━━━━━━\n` +
            `${g.emoji} <b>${escHtml(g.p1Name)}:</b> <code>${v1}</code>\n` +
            `${g.emoji} <b>${escHtml(cName)}:</b> <code>${v2}</code>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `👑 <b>WINNER:</b> ${escHtml(winner.name)}\n` +
            `💰 <b>Won:</b> <code>+₹${fmtRs(g.winPot)}</code> 🔥`;
        }

        b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
        b.totalVolumeRs = Number((numOrDef(b.totalVolumeRs, 0) + g.bet * 2).toFixed(2));
        await Promise.all([
          saveGame(dbUrl, basePath, gId, g),
          saveUserFast(dbUrl, basePath, g.p1Id, p1Obj),
          saveUserFast(dbUrl, basePath, cUid, p),
          saveBotConfig(dbUrl, basePath, botId, b),
          sendBotMsg(token, g.chatId, resultText, null, TG_EFFECTS.PARTY)
        ]);
        return res.status(200).send("OK");
      }

      // ---- 2. CANCEL UNACCEPTED DUEL / OX CHALLENGE ----
      if (data.startsWith("GAME_CXL|")) {
        const gId = data.split("|")[1];
        const g = await loadGame(dbUrl, basePath, gId);
        if (!g || g.status !== "WAITING") { await answerCb(token, cbId, "⚠️ Cannot cancel now!", true); return res.status(200).send("OK"); }
        if (String(g.p1Id) !== cUid && !isOwner) { await answerCb(token, cbId, "🔒 Only challenger can cancel!", true); return res.status(200).send("OK"); }
        g.status = "CANCELLED";
        const hostP = String(g.p1Id) === cUid ? p : initPlayer(await loadUserFast(dbUrl, basePath, g.p1Id), g.p1Id, g.p1Name, "");
        hostP.balance = Number((hostP.balance + g.bet).toFixed(2));
        await Promise.all([
          saveGame(dbUrl, basePath, gId, g),
          saveUserFast(dbUrl, basePath, g.p1Id, hostP),
          answerCb(token, cbId, "🔄 Cancelled & Refunded!", true),
          editBotMsg(token, g.chatId, g.msgId, `❌ <b>Challenge Cancelled</b> — ₹${fmtRs(g.bet)} refunded to ${escHtml(g.p1Name)}.`, null)
        ]);
        return res.status(200).send("OK");
      }

      // ---- 3. TIC-TAC-TOE (OX) ACCEPT & MOVE ----
      if (data.startsWith("OX_ACC|")) {
        const gId = data.split("|")[1];
        const g = await loadGame(dbUrl, basePath, gId);
        if (!g || g.status !== "WAITING") { await answerCb(token, cbId, "⚠️ Game already started!", true); return res.status(200).send("OK"); }
        if (String(g.p1Id) === cUid) { await answerCb(token, cbId, "⚠️ Wait for another player!", true); return res.status(200).send("OK"); }
        if (p.balance < g.bet) { await answerCb(token, cbId, `❌ Need ₹${fmtRs(g.bet)}! Top up in @${botUsername} DM.`, true); return res.status(200).send("OK"); }

        p.balance = Number((p.balance - g.bet).toFixed(2));
        p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
        g.status = "ACTIVE";
        g.p2Id = cUid; g.p2Name = cName;
        g.board = ["", "", "", "", "", "", "", "", ""];
        g.turn = "X";
        const rendered = renderOxBoard(g);

        await Promise.all([
          saveUserFast(dbUrl, basePath, cUid, p),
          saveGame(dbUrl, basePath, gId, g),
          answerCb(token, cbId, "⚔️ OX Match Started!", false),
          editBotMsg(token, g.chatId, g.msgId, rendered.text, rendered.reply_markup)
        ]);
        return res.status(200).send("OK");
      }

      if (data.startsWith("OX_MV|")) {
        const pts = data.split("|");
        const gId = pts[1];
        const cellIdx = parseInt(pts[2], 10);
        const g = await loadGame(dbUrl, basePath, gId);
        if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Game ended!", false); return res.status(200).send("OK"); }
        const expectedUid = g.turn === "X" ? String(g.p1Id) : String(g.p2Id);
        if (cUid !== expectedUid) { await answerCb(token, cbId, "⏳ Not your turn!", true); return res.status(200).send("OK"); }
        if (g.board[cellIdx] !== "") { await answerCb(token, cbId, "⚠️ Cell already taken!", false); return res.status(200).send("OK"); }

        g.board[cellIdx] = g.turn;
        const winMark = checkOxWinner(g.board);

        if (winMark) {
          g.status = "ENDED";
          const p1 = String(g.p1Id) === cUid ? p : initPlayer(await loadUserFast(dbUrl, basePath, g.p1Id), g.p1Id, g.p1Name, "");
          const p2 = String(g.p2Id) === cUid ? p : initPlayer(await loadUserFast(dbUrl, basePath, g.p2Id), g.p2Id, g.p2Name, "");
          let finalTxt = "";

          if (winMark === "DRAW") {
            p1.balance = Number((p1.balance + g.bet).toFixed(2));
            p2.balance = Number((p2.balance + g.bet).toFixed(2));
            finalTxt = `🤝 <b>TIC-TAC-TOE DRAW!</b>\n🔄 Both players refunded <code>₹${fmtRs(g.bet)}</code>!`;
          } else {
            const winner = winMark === "X" ? p1 : p2;
            const loser = winMark === "X" ? p2 : p1;
            winner.balance = Number((winner.balance + g.winPot).toFixed(2));
            winner.totalWon = Number((numOrDef(winner.totalWon, 0) + g.winPot).toFixed(2));
            winner.gamesWon = numOrDef(winner.gamesWon, 0) + 1;
            loser.totalLost = Number((numOrDef(loser.totalLost, 0) + g.bet).toFixed(2));
            addHistory(winner, `🏆 Won OX 1v1: +₹${fmtRs(g.winPot)}`);
            addHistory(loser, `❌ Lost OX 1v1: -₹${fmtRs(g.bet)}`);
            finalTxt =
              `🏆 <b>TIC-TAC-TOE WINNER!</b>\n━━━━━━━━━━━━━━━━━━━━\n` +
              `👑 <b>Winner:</b> ${escHtml(winner.name)} (${winMark === "X" ? "❌" : "⭕"})\n` +
              `💰 <b>Prize Won:</b> <code>+₹${fmtRs(g.winPot)}</code> 🔥`;
          }

          b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
          b.totalVolumeRs = Number((numOrDef(b.totalVolumeRs, 0) + g.bet * 2).toFixed(2));
          const finalBoard = renderOxBoard(g);
          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            saveUserFast(dbUrl, basePath, p1.id, p1),
            saveUserFast(dbUrl, basePath, p2.id, p2),
            saveBotConfig(dbUrl, basePath, botId, b),
            answerCb(token, cbId, winMark === "DRAW" ? "🤝 Draw!" : "🏆 Winner!", false),
            editBotMsg(token, g.chatId, g.msgId, finalTxt, { inline_keyboard: finalBoard.reply_markup.inline_keyboard.map((r) => r.map((bt) => ({ text: bt.text, callback_data: "NOOP" }))) })
          ]);
          return res.status(200).send("OK");
        }

        g.turn = g.turn === "X" ? "O" : "X";
        const nextView = renderOxBoard(g);
        await Promise.all([
          saveGame(dbUrl, basePath, gId, g),
          answerCb(token, cbId, "Moved!", false),
          editBotMsg(token, g.chatId, g.msgId, nextView.text, nextView.reply_markup)
        ]);
        return res.status(200).send("OK");
      }

      // ---- 4. MINEFIELD 4x4 TAP & CASH OUT ----
      if (data.startsWith("MINE_TAP|") || data.startsWith("MINE_OUT|")) {
        const isOut = data.startsWith("MINE_OUT|");
        const pts = data.split("|");
        const gId = pts[1];
        const g = await loadGame(dbUrl, basePath, gId);
        if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Game already ended!", false); return res.status(200).send("OK"); }
        if (String(g.p1Id) !== cUid) { await answerCb(token, cbId, "🔒 Only the player can tap!", true); return res.status(200).send("OK"); }

        if (isOut) {
          g.status = "ENDED";
          const mult = MINES_MULTIPLIERS[Math.min(g.opened.length, MINES_MULTIPLIERS.length - 1)];
          const won = Number((g.bet * mult).toFixed(2));
          p.balance = Number((p.balance + won).toFixed(2));
          p.totalWon = Number((numOrDef(p.totalWon, 0) + won).toFixed(2));
          p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
          addHistory(p, `💎 Mines Cash Out (${mult}x): +₹${fmtRs(won)}`);
          b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
          const rev = renderMinesBoard(g, true);
          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            saveUserFast(dbUrl, basePath, cUid, p),
            saveBotConfig(dbUrl, basePath, botId, b),
            answerCb(token, cbId, `💰 Cashed out ₹${fmtRs(won)}!`, true),
            editBotMsg(token, g.chatId, g.msgId, `${rev.text}\n\n🎉 <b>CASHED OUT SAFELY: +₹${fmtRs(won)} (${mult}x)!</b>`, rev.reply_markup)
          ]);
          return res.status(200).send("OK");
        }

        const idx = parseInt(pts[2], 10);
        if (g.opened.includes(idx)) { await answerCb(token, cbId, "Already opened!", false); return res.status(200).send("OK"); }

        if (g.bombs.includes(idx)) {
          g.status = "ENDED";
          g.hitBombIdx = idx;
          p.totalLost = Number((numOrDef(p.totalLost, 0) + g.bet).toFixed(2));
          addHistory(p, `💥 Mines Hit Bomb: -₹${fmtRs(g.bet)}`);
          b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
          const rev = renderMinesBoard(g, true);
          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            saveUserFast(dbUrl, basePath, cUid, p),
            saveBotConfig(dbUrl, basePath, botId, b),
            answerCb(token, cbId, "💥 BOOM! You hit a Bomb!", true),
            editBotMsg(token, g.chatId, g.msgId, `${rev.text}\n\n💥 <b>BOOM! HIT A BOMB — LOST ₹${fmtRs(g.bet)}!</b>`, rev.reply_markup)
          ]);
          return res.status(200).send("OK");
        }

        g.opened.push(idx);
        const safeLeft = 16 - g.bombs.length - g.opened.length;
        if (safeLeft <= 0) {
          g.status = "ENDED";
          const mult = MINES_MULTIPLIERS[Math.min(g.opened.length, MINES_MULTIPLIERS.length - 1)];
          const won = Number((g.bet * mult).toFixed(2));
          p.balance = Number((p.balance + won).toFixed(2));
          p.totalWon = Number((numOrDef(p.totalWon, 0) + won).toFixed(2));
          p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
          const rev = renderMinesBoard(g, true);
          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            saveUserFast(dbUrl, basePath, cUid, p),
            answerCb(token, cbId, `👑 ALL DIAMONDS CLEARED! +₹${fmtRs(won)}`, true),
            editBotMsg(token, g.chatId, g.msgId, `${rev.text}\n\n👑 <b>FULL BOARD CLEARED: +₹${fmtRs(won)}!</b>`, rev.reply_markup)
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

      // ---- 5. AVIATOR CRASH (FLY NEXT / CASH OUT) ----
      if (data.startsWith("AVI_FLY|") || data.startsWith("AVI_OUT|")) {
        const isOut = data.startsWith("AVI_OUT|");
        const gId = data.split("|")[1];
        const g = await loadGame(dbUrl, basePath, gId);
        if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Flight ended!", false); return res.status(200).send("OK"); }
        if (String(g.p1Id) !== cUid) { await answerCb(token, cbId, "🔒 Only the pilot can fly!", true); return res.status(200).send("OK"); }

        if (isOut) {
          g.status = "CASHED";
          const mult = AVIATOR_STEPS[Math.min(g.step, AVIATOR_STEPS.length - 1)];
          const won = Number((g.bet * mult).toFixed(2));
          p.balance = Number((p.balance + won).toFixed(2));
          p.totalWon = Number((numOrDef(p.totalWon, 0) + won).toFixed(2));
          p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
          addHistory(p, `✈️ Aviator Cash Out (${mult}x): +₹${fmtRs(won)}`);
          b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
          const card = renderAviatorCard(g, `🎉 <b>EJECTED SAFELY AT ${mult}x — WON +₹${fmtRs(won)}!</b>`);
          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            saveUserFast(dbUrl, basePath, cUid, p),
            saveBotConfig(dbUrl, basePath, botId, b),
            answerCb(token, cbId, `💰 Won ₹${fmtRs(won)}!`, true),
            editBotMsg(token, g.chatId, g.msgId, card.text, null)
          ]);
          return res.status(200).send("OK");
        }

        const nextStep = g.step + 1;
        const nextMult = AVIATOR_STEPS[Math.min(nextStep, AVIATOR_STEPS.length - 1)];
        if (nextMult > g.crashAt) {
          g.status = "CRASHED";
          p.totalLost = Number((numOrDef(p.totalLost, 0) + g.bet).toFixed(2));
          addHistory(p, `💥 Aviator Crashed at ${g.crashAt}x: -₹${fmtRs(g.bet)}`);
          b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
          const card = renderAviatorCard(g, `💥 <b>PLANE CRASHED AT ${g.crashAt}x — LOST ₹${fmtRs(g.bet)}!</b>`);
          await Promise.all([
            saveGame(dbUrl, basePath, gId, g),
            saveUserFast(dbUrl, basePath, cUid, p),
            saveBotConfig(dbUrl, basePath, botId, b),
            answerCb(token, cbId, `💥 Crashed at ${g.crashAt}x!`, true),
            editBotMsg(token, g.chatId, g.msgId, card.text, null)
          ]);
          return res.status(200).send("OK");
        }

        g.step = nextStep;
        const card = renderAviatorCard(g);
        await Promise.all([
          saveGame(dbUrl, basePath, gId, g),
          answerCb(token, cbId, `✈️ Climbed to ${nextMult}x!`, false),
          editBotMsg(token, g.chatId, g.msgId, card.text, card.reply_markup)
        ]);
        return res.status(200).send("OK");
      }

      // ---- 6. COIN FLIP HEADS / TAILS ----
      if (data.startsWith("FLIP_PICK|")) {
        const pts = data.split("|");
        const gId = pts[1];
        const side = pts[2]; // HEADS or TAILS
        const g = await loadGame(dbUrl, basePath, gId);
        if (!g || g.status !== "ACTIVE") { await answerCb(token, cbId, "⚠️ Already flipped!", false); return res.status(200).send("OK"); }
        if (String(g.p1Id) !== cUid) { await answerCb(token, cbId, "🔒 Not your coin flip!", true); return res.status(200).send("OK"); }

        g.status = "ENDED";
        const resultSide = Math.random() < 0.5 ? "HEADS" : "TAILS";
        const wonMatch = side === resultSide;
        const winAmt = wonMatch ? Number((g.bet * 1.9).toFixed(2)) : 0;

        if (wonMatch) {
          p.balance = Number((p.balance + winAmt).toFixed(2));
          p.totalWon = Number((numOrDef(p.totalWon, 0) + winAmt).toFixed(2));
          p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
          addHistory(p, `🪙 Coin Flip Won (${resultSide}): +₹${fmtRs(winAmt)}`);
        } else {
          p.totalLost = Number((numOrDef(p.totalLost, 0) + g.bet).toFixed(2));
          addHistory(p, `🪙 Coin Flip Lost (${resultSide}): -₹${fmtRs(g.bet)}`);
        }
        b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;

        const outTxt =
          `🪙 <b>COIN FLIP RESULT</b>\n━━━━━━━━━━━━━━━━━━━━\n` +
          `👤 <b>Player:</b> ${escHtml(cName)}\n` +
          `🎯 <b>Your Pick:</b> <code>${side}</code> | 🪙 <b>Landed On:</b> <code>${resultSide}</code>\n\n` +
          (wonMatch ? `🎉 <b>YOU WON +₹${fmtRs(winAmt)} (1.9x)!</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>` : `❌ <b>BETTER LUCK NEXT TIME! (-₹${fmtRs(g.bet)})</b>`);

        await Promise.all([
          saveGame(dbUrl, basePath, gId, g),
          saveUserFast(dbUrl, basePath, cUid, p),
          saveBotConfig(dbUrl, basePath, botId, b),
          answerCb(token, cbId, wonMatch ? `🎉 Won ₹${fmtRs(winAmt)}!` : `❌ Landed ${resultSide}!`, false),
          editBotMsg(token, g.chatId, g.msgId, outTxt, null)
        ]);
        return res.status(200).send("OK");
      }

      // ---- 7. BATTLE ROYALE JOIN & START ----
      if (data.startsWith("BAT_JOIN|") || data.startsWith("BAT_GO|")) {
        const isGo = data.startsWith("BAT_GO|");
        const gId = data.split("|")[1];
        const g = await loadGame(dbUrl, basePath, gId);
        if (!g || g.status !== "WAITING") { await answerCb(token, cbId, "⚠️ Battle already started!", true); return res.status(200).send("OK"); }

        if (!isGo) {
          if (g.players && g.players[cUid]) { await answerCb(token, cbId, "✅ You already joined!", false); return res.status(200).send("OK"); }
          if (Object.keys(g.players || {}).length >= 10) { await answerCb(token, cbId, "⚠️ Lobby is full (10/10)!", true); return res.status(200).send("OK"); }
          if (p.balance < g.bet) { await answerCb(token, cbId, `❌ Need ₹${fmtRs(g.bet)}! Top up in DM.`, true); return res.status(200).send("OK"); }

          p.balance = Number((p.balance - g.bet).toFixed(2));
          p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
          if (!g.players) g.players = {};
          g.players[cUid] = { id: cUid, name: cName };
          const lob = renderBattleLobby(g, b.houseFeePct);
          await Promise.all([
            saveUserFast(dbUrl, basePath, cUid, p),
            saveGame(dbUrl, basePath, gId, g),
            answerCb(token, cbId, "🔫 Joined Battle Royale!", false),
            editBotMsg(token, g.chatId, g.msgId, lob.text, lob.reply_markup)
          ]);
          return res.status(200).send("OK");
        }

        // Start Battle Royale!
        if (String(g.p1Id) !== cUid && !isOwner) { await answerCb(token, cbId, "🔒 Only the Host can start the battle!", true); return res.status(200).send("OK"); }
        const fighters = Object.values(g.players || {});
        if (fighters.length < 2) { await answerCb(token, cbId, "⚠️ Need at least 2 players to start!", true); return res.status(200).send("OK"); }

        g.status = "ENDED";
        const totalPot = Number((fighters.length * g.bet).toFixed(2));
        const winPot = calcPotAfterFee(totalPot, b.houseFeePct);

        // Shuffle fighters -> last remaining is Winner!
        const shuffled = [...fighters].sort(() => Math.random() - 0.5);
        const winnerInfo = shuffled.pop();
        let logStr = "";
        shuffled.forEach((f, idx) => {
          const kills = ["got sniped 🎯", "stepped on a mine 💣", "ran into the storm ⚡", "got ambushed 🗡️", "fell off the cliff 💥"];
          logStr += `Round ${idx + 1}: 💀 <b>${escHtml(f.name)}</b> ${kills[idx % kills.length]}\n`;
        });

        const winP = initPlayer(await loadUserFast(dbUrl, basePath, winnerInfo.id), winnerInfo.id, winnerInfo.name, "");
        winP.balance = Number((winP.balance + winPot).toFixed(2));
        winP.totalWon = Number((numOrDef(winP.totalWon, 0) + winPot).toFixed(2));
        winP.gamesWon = numOrDef(winP.gamesWon, 0) + 1;
        addHistory(winP, `🔫 Won Battle Royale (${fighters.length}p): +₹${fmtRs(winPot)}`);

        b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;
        b.totalVolumeRs = Number((numOrDef(b.totalVolumeRs, 0) + totalPot).toFixed(2));

        const resHtml =
          `╔════════════════════════╗\n` +
          `   🔫 <b>BATTLE ROYALE RESULT</b>\n` +
          `╚════════════════════════╝\n\n` +
          `${logStr}\n━━━━━━━━━━━━━━━━━━━━\n` +
          `👑 <b>LAST SURVIVOR:</b> ${escHtml(winnerInfo.name)}\n` +
          `🏆 <b>WINNER POT:</b> <code>+₹${fmtRs(winPot)}</code> 🔥`;

        await Promise.all([
          saveGame(dbUrl, basePath, gId, g),
          saveUserFast(dbUrl, basePath, winnerInfo.id, winP),
          saveBotConfig(dbUrl, basePath, botId, b),
          answerCb(token, cbId, "🔥 Battle Finished!", false),
          editBotMsg(token, g.chatId, g.msgId, resHtml, null)
        ]);
        return res.status(200).send("OK");
      }

      // ---- 8. OWNER APPROVE / REJECT UPI TOP-UP ----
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
          addHistory(bp, `✅ UPI Top-Up Approved (#${tId}): +₹${fmtRs(amt)}`);
          await Promise.all([
            fbRequest(dbUrl, `${basePath}/topupRequests/${tId}`, "PUT", tReq),
            saveUserFast(dbUrl, basePath, bUid, bp),
            answerCb(token, cbId, `✅ Approved +₹${fmtRs(amt)}!`, true),
            editBotMsg(token, cUid, msgId, `✅ <b>TOP-UP APPROVED (#${tId})</b>\n👤 <code>${bUid}</code> | +₹${fmtRs(amt)} | UTR: <code>${escHtml(tReq.utr)}</code>`),
            sendBotMsg(token, bUid, `🎉 <b>UPI TOP-UP APPROVED!</b>\n💰 Credited: <code>+₹${fmtRs(amt)}</code>\n🏦 Balance: <code>₹${fmtRs(bp.balance)}</code>\n🎮 Ready to play in Groups!`, buildDmMainKeyboard(b, false), TG_EFFECTS.PARTY)
          ]);
        } else {
          tReq.status = "REJECTED";
          addHistory(bp, `❌ Top-Up Rejected (#${tId})`);
          await Promise.all([
            fbRequest(dbUrl, `${basePath}/topupRequests/${tId}`, "PUT", tReq),
            saveUserFast(dbUrl, basePath, bUid, bp),
            answerCb(token, cbId, "❌ Rejected", true),
            editBotMsg(token, cUid, msgId, `❌ <b>TOP-UP REJECTED (#${tId})</b>`),
            sendBotMsg(token, bUid, `❌ <b>TOP-UP REJECTED (#${tId})</b>\nUTR <code>${escHtml(tReq.utr)}</code> could not be verified.`, buildDmMainKeyboard(b, false))
          ]);
        }
        return res.status(200).send("OK");
      }

      // ---- 9. OWNER APPROVE / REJECT UPI WITHDRAWAL ----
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
          addHistory(tp, `✅ UPI Withdrawal Paid (#${wId}): ₹${fmtRs(amt)}`);
          await Promise.all([
            fbRequest(dbUrl, `${basePath}/withdrawals/${wId}`, "PUT", wReq),
            saveUserFast(dbUrl, basePath, tUid, tp),
            answerCb(token, cbId, "✅ Paid!", true),
            editBotMsg(token, cUid, msgId, `✅ <b>WITHDRAWAL PAID (#${wId})</b>\n👤 <code>${tUid}</code> | ₹${fmtRs(amt)} ➔ <code>${escHtml(wReq.upiId)}</code>`),
            sendBotMsg(token, tUid, `🎉 <b>WITHDRAWAL PAID!</b>\n🆔 <code>${wId}</code>\n💰 ₹${fmtRs(amt)} ➔ <code>${escHtml(wReq.upiId)}</code>`, buildDmMainKeyboard(b, false), TG_EFFECTS.PARTY),
            postToProofChannel(token, b, `💸 <b>GAME BOT PAYOUT PROOF</b>\n━━━━━━━━━━━━━━━━━━━━\n👤 <b>Winner:</b> ${escHtml(maskName(wReq.userName))}\n💰 <b>Paid:</b> <code>₹${fmtRs(amt)}</code> ✅\n🤖 <b>Bot:</b> @${escHtml(botUsername)}`)
          ]);
        } else {
          wReq.status = "REJECTED";
          tp.balance = Number((tp.balance + amt).toFixed(2));
          addHistory(tp, `🔄 Withdrawal Refunded (#${wId}): +₹${fmtRs(amt)}`);
          await Promise.all([
            fbRequest(dbUrl, `${basePath}/withdrawals/${wId}`, "PUT", wReq),
            saveUserFast(dbUrl, basePath, tUid, tp),
            answerCb(token, cbId, "❌ Refunded!", true),
            editBotMsg(token, cUid, msgId, `❌ <b>WITHDRAWAL REFUNDED (#${wId})</b>`),
            sendBotMsg(token, tUid, `❌ <b>WITHDRAWAL REJECTED & REFUNDED</b>\n🔄 +₹${fmtRs(amt)} returned to your wallet!`, buildDmMainKeyboard(b, false))
          ]);
        }
        return res.status(200).send("OK");
      }

      if (data === "SET_UPI_NOW") {
        p.state = "WAIT_USER_UPI";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), answerCb(token, cbId, "Send UPI ID", false), sendBotMsg(token, cUid, `🏦 <b>Send your valid UPI ID (e.g. <code>name@ybl</code>):</b>`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      await answerCb(token, cbId, "Done", false);
      return res.status(200).send("OK");
    }

    // ========================================================================
    // D. HANDLE TEXT & PHOTO MESSAGES (GROUPS + PRIVATE DM)
    // ========================================================================
    const msgObj = upd.message;
    const text = String(msgObj.text || msgObj.caption || "").trim();
    const photoArr = msgObj.photo;
    const incomingPhotoId = Array.isArray(photoArr) && photoArr.length > 0 ? photoArr[photoArr.length - 1].file_id || "" : "";
    const incomingVideoId = msgObj.video?.file_id ? String(msgObj.video.file_id) : "";

    // Check Active Group Quiz Answer (Non-command text in group!)
    if (isGroup && text && !text.startsWith("/")) {
      const qKey = `QUIZ_${chatId.replace("-", "G")}`;
      const activeQuiz = await loadGame(dbUrl, basePath, qKey);
      if (activeQuiz && activeQuiz.status === "ACTIVE" && text.toLowerCase().trim() === String(activeQuiz.answer).toLowerCase()) {
        activeQuiz.status = "ENDED";
        p.balance = Number((p.balance + activeQuiz.prize).toFixed(2));
        p.totalWon = Number((numOrDef(p.totalWon, 0) + activeQuiz.prize).toFixed(2));
        p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
        addHistory(p, `🧠 Won Group Quiz: +₹${fmtRs(activeQuiz.prize)}`);
        await Promise.all([
          saveGame(dbUrl, basePath, qKey, activeQuiz),
          saveUserFast(dbUrl, basePath, cUid, p),
          sendBotMsg(token, chatId, `🎉 <b>FASTEST FINGER WINNER!</b>\n━━━━━━━━━━━━━━━━━━━━\n👑 <b>${escHtml(cName)}</b> answered <code>${escHtml(activeQuiz.answer)}</code> first!\n💰 <b>Prize Won:</b> <code>+₹${fmtRs(activeQuiz.prize)}</code> 🔥`, null, TG_EFFECTS.PARTY)
        ]);
        return res.status(200).send("QUIZ_WON");
      }
      return res.status(200).send("OK");
    }

    // Force-Join & Device Verify Gates (on commands / DM actions)
    const { cmd, args } = parseCommand(text);
    const isGameOrDmAction = !isGroup || Boolean(cmd);
    if (isGameOrDmAction && !isOwner) {
      const fjOk = await verifyForceJoinFast(token, b, p, cUid, cmd === "/start");
      if (!fjOk) { await saveUserFast(dbUrl, basePath, cUid, p); return res.status(200).send("FJ"); }

      if (b.deviceVerifyEnabled && !p.verified) {
        const v = await checkDeviceVerifyApi(cUid, botUsername);
        if (v.banned) {
          p.banned = true;
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🚫 <b>403 BANNED: Multi-account device detected!</b>`)]);
          return res.status(200).send("BANNED_DEV");
        }
        if (v.allowed && v.verified) { p.verified = true; p.deviceId = v.deviceId; }
        else {
          await saveUserFast(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, isGroup ? chatId : cUid, `🛡️ <b>Verify your device first in @${escHtml(botUsername)} DM to play!</b>`, isGroup ? { inline_keyboard: [[{ text: `🛡️ Verify in @${botUsername}`, url: `https://t.me/${botUsername}?start=verify` }]] } : buildVerifyMiniAppKeyboard(cUid, botUsername));
          return res.status(200).send("VERIFY_REQ");
        }
      }
    }

    // ========================================================================
    // E. GROUP & UNIVERSAL SLASH GAME COMMANDS
    // ========================================================================
    if (cmd === "/games" || text === "🎮 All Group Games") {
      await sendBotMsg(
        token,
        chatId,
        getGameCommandsGuideHtml(botUsername, b),
        isGroup ? { inline_keyboard: [[{ text: `➕ Top Up / Wallet (@${botUsername})`, url: `https://t.me/${botUsername}?start=topup` }]] } : dmKb,
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (cmd === "/bal" || cmd === "/balance") {
      await sendBotMsg(
        token,
        chatId,
        `💰 <b>${escHtml(cName)}'s WALLET</b>\n━━━━━━━━━━━━━━━━━━━━\n💵 <b>Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n🏆 <b>Wins:</b> <code>${numOrDef(p.gamesWon, 0)}</code> / ${numOrDef(p.gamesPlayed, 0)} Games\n➕ <i>Top Up or Withdraw in @${escHtml(botUsername)} DM!</i>`,
        isGroup ? { inline_keyboard: [[{ text: "➕ Top Up / Withdraw", url: `https://t.me/${botUsername}?start=topup` }]] } : dmKb
      );
      return res.status(200).send("OK");
    }

    if (cmd === "/top" || text === "🏆 Top Leaderboard") {
      const allP = Object.values((await fbRequest(dbUrl, `${basePath}/playersMap`, "GET")) || {});
      const top = allP.filter((u) => u && numOrDef(u.balance, 0) > 0).sort((a, x) => numOrDef(x.balance, 0) - numOrDef(a.balance, 0)).slice(0, 10);
      let sb = `🏆 <b>TOP 10 RICHEST PLAYERS</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (top.length === 0) sb += `<i>No players on leaderboard yet!</i>`;
      else top.forEach((u, i) => { sb += `${i + 1}. <b>${escHtml(u.name)}</b> — 💰 <code>₹${fmtRs(u.balance)}</code> (🏆 ${numOrDef(u.gamesWon, 0)}W)\n`; });
      await sendBotMsg(token, chatId, sb, isGroup ? null : dmKb, TG_EFFECTS.PARTY, protectUser);
      return res.status(200).send("OK");
    }

    // P2P Send ₹ in Group by replying `/pay 50`
    if (cmd === "/pay" && isGroup && msgObj.reply_to_message?.from && !msgObj.reply_to_message.from.is_bot) {
      const rcvId = String(msgObj.reply_to_message.from.id);
      const rcvName = String(msgObj.reply_to_message.from.first_name || "Player");
      const amt = parseFloat(args[0]);
      if (rcvId === cUid || isNaN(amt) || amt < 1 || p.balance < amt) {
        await sendBotMsg(token, chatId, `⚠️ Usage: Reply to a player with <code>/pay 50</code> (Your Balance: ₹${fmtRs(p.balance)})`);
        return res.status(200).send("OK");
      }
      const rcvP = initPlayer(await loadUserFast(dbUrl, basePath, rcvId), rcvId, rcvName, "");
      p.balance = Number((p.balance - amt).toFixed(2));
      rcvP.balance = Number((rcvP.balance + amt).toFixed(2));
      addHistory(p, `🤝 Paid ${rcvName}: -₹${fmtRs(amt)}`);
      addHistory(rcvP, `🤝 Received from ${cName}: +₹${fmtRs(amt)}`);
      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        saveUserFast(dbUrl, basePath, rcvId, rcvP),
        sendBotMsg(token, chatId, `🤝 <b>${escHtml(cName)}</b> sent <code>₹${fmtRs(amt)}</code> to <b>${escHtml(rcvName)}</b>! ✅`)
      ]);
      return res.status(200).send("OK");
    }

    // 1v1 ANIMATED SPORTS DUELS: /dice /dart /foot /basket /bowl
    const duelKey = cmd.replace("/", "");
    if (DUEL_TYPES[duelKey]) {
      const vBet = validateBetAmount(b, args[0], p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nExample: <code>/${duelKey} 50</code>`); return res.status(200).send("OK"); }
      const dInfo = DUEL_TYPES[duelKey];
      const gId = "DL" + Math.floor(100000 + Math.random() * 900000);
      const winPot = calcPotAfterFee(vBet.amount * 2, b.houseFeePct);

      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;

      const duelMsg =
        `╔════════════════════════╗\n` +
        `   ${dInfo.emoji} <b>${dInfo.name.toUpperCase()} CHALLENGE</b>\n` +
        `╚════════════════════════╝\n\n` +
        `⚔️ <b>Challenger:</b> ${escHtml(cName)}\n` +
        `💵 <b>Entry Bet:</b> <code>₹${fmtRs(vBet.amount)}</code>\n` +
        `🏆 <b>Winner Takes:</b> <code>₹${fmtRs(winPot)}</code> 🔥\n\n` +
        `👇 <i>Tap Accept below to roll ${dInfo.emoji} 1v1!</i>`;

      const sent = await sendBotMsg(token, chatId, duelMsg, {
        inline_keyboard: [[
          { text: `⚔️ Accept Duel (-₹${fmtRs(vBet.amount)})`, callback_data: `DUEL_ACC|${gId}` },
          { text: "❌ Cancel", callback_data: `GAME_CXL|${gId}` }
        ]]
      });
      if (sent?.ok) {
        await Promise.all([
          saveUserFast(dbUrl, basePath, cUid, p),
          saveGame(dbUrl, basePath, gId, { id: gId, type: "DUEL", emoji: dInfo.emoji, gameName: dInfo.name, chatId, msgId: sent.result.message_id, p1Id: cUid, p1Name: cName, bet: vBet.amount, winPot, status: "WAITING" })
        ]);
      }
      return res.status(200).send("OK");
    }

    // ❌⭕ TIC-TAC-TOE 1v1: `/ox <bet>`
    if (cmd === "/ox") {
      const vBet = validateBetAmount(b, args[0], p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nExample: <code>/ox 50</code>`); return res.status(200).send("OK"); }
      const gId = "OX" + Math.floor(100000 + Math.random() * 900000);
      const winPot = calcPotAfterFee(vBet.amount * 2, b.houseFeePct);
      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;

      const sent = await sendBotMsg(
        token,
        chatId,
        `❌⭕ <b>TIC-TAC-TOE 1v1 CHALLENGE!</b>\n━━━━━━━━━━━━━━━━━━━━\n⚔️ <b>Challenger:</b> ${escHtml(cName)} (❌)\n💵 <b>Bet:</b> <code>₹${fmtRs(vBet.amount)}</code> ➔ 🏆 <b>Winner Pot:</b> <code>₹${fmtRs(winPot)}</code>`,
        {
          inline_keyboard: [[
            { text: `⭕ Accept OX (-₹${fmtRs(vBet.amount)})`, callback_data: `OX_ACC|${gId}` },
            { text: "❌ Cancel", callback_data: `GAME_CXL|${gId}` }
          ]]
        }
      );
      if (sent?.ok) {
        await Promise.all([
          saveUserFast(dbUrl, basePath, cUid, p),
          saveGame(dbUrl, basePath, gId, { id: gId, type: "OX", chatId, msgId: sent.result.message_id, p1Id: cUid, p1Name: cName, bet: vBet.amount, winPot, status: "WAITING" })
        ]);
      }
      return res.status(200).send("OK");
    }

    // 💣 MINEFIELD 4x4: `/mines <bet>`
    if (cmd === "/mines") {
      const vBet = validateBetAmount(b, args[0], p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nExample: <code>/mines 50</code>`); return res.status(200).send("OK"); }
      const gId = "MN" + Math.floor(100000 + Math.random() * 900000);
      const bombs = [];
      while (bombs.length < 3) {
        const r = Math.floor(Math.random() * 16);
        if (!bombs.includes(r)) bombs.push(r);
      }
      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;

      const gObj = { id: gId, type: "MINES", chatId, msgId: 0, p1Id: cUid, p1Name: cName, bet: vBet.amount, bombs, opened: [], status: "ACTIVE" };
      const view = renderMinesBoard(gObj, false);
      const sent = await sendBotMsg(token, chatId, view.text, view.reply_markup, null, protectUser);
      if (sent?.ok) {
        gObj.msgId = sent.result.message_id;
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, gObj)]);
      }
      return res.status(200).send("OK");
    }

    // ✈️ AVIATOR CRASH: `/aviator <bet>`
    if (cmd === "/aviator") {
      const vBet = validateBetAmount(b, args[0], p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nExample: <code>/aviator 50</code>`); return res.status(200).send("OK"); }
      const gId = "AV" + Math.floor(100000 + Math.random() * 900000);
      // Fair random crash point weighted across ladder
      const roll = Math.random();
      let crashAt = 1.1;
      if (roll > 0.88) crashAt = 16.0;
      else if (roll > 0.72) crashAt = 7.0;
      else if (roll > 0.50) crashAt = 3.4;
      else if (roll > 0.28) crashAt = 1.9;
      else crashAt = 1.4;

      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
      const gObj = { id: gId, type: "AVIATOR", chatId, msgId: 0, p1Id: cUid, p1Name: cName, bet: vBet.amount, step: 0, crashAt, status: "ACTIVE" };
      const card = renderAviatorCard(gObj);
      const sent = await sendBotMsg(token, chatId, card.text, card.reply_markup, null, protectUser);
      if (sent?.ok) {
        gObj.msgId = sent.result.message_id;
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, gObj)]);
      }
      return res.status(200).send("OK");
    }

    // 🎰 JACKPOT SLOT MACHINE: `/slot <bet>`
    if (cmd === "/slot") {
      const vBet = validateBetAmount(b, args[0], p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nExample: <code>/slot 20</code>`); return res.status(200).send("OK"); }
      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
      await saveUserFast(dbUrl, basePath, cUid, p);

      const val = await sendAnimatedEmoji(token, chatId, "🎰");
      await sleepMs(2200);
      // Official Telegram slot values: 64 = 777 Jackpot, 1/22/43 = 3-of-a-kind
      let mult = 0;
      if (val === 64) mult = 10;
      else if (val === 1 || val === 22 || val === 43) mult = 5;
      else if (val % 4 === 0) mult = 1.5;

      const winAmt = mult > 0 ? Number((vBet.amount * mult).toFixed(2)) : 0;
      if (winAmt > 0) {
        p.balance = Number((p.balance + winAmt).toFixed(2));
        p.totalWon = Number((numOrDef(p.totalWon, 0) + winAmt).toFixed(2));
        p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
        addHistory(p, `🎰 Slot Won (${mult}x): +₹${fmtRs(winAmt)}`);
      } else {
        p.totalLost = Number((numOrDef(p.totalLost, 0) + vBet.amount).toFixed(2));
        addHistory(p, `🎰 Slot Lost: -₹${fmtRs(vBet.amount)}`);
      }
      b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;

      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        saveBotConfig(dbUrl, basePath, botId, b),
        sendBotMsg(
          token,
          chatId,
          winAmt > 0
            ? `🎰 <b>${mult === 10 ? "👑 MEGA 777 JACKPOT!!" : "SLOT WINNER!"}</b>\n👤 ${escHtml(cName)} won <code>+₹${fmtRs(winAmt)}</code> (${mult}x)!\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>`
            : `🎰 <b>No match this spin!</b> (-₹${fmtRs(vBet.amount)})\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>`,
          null,
          winAmt > 0 ? TG_EFFECTS.PARTY : null
        )
      ]);
      return res.status(200).send("OK");
    }

    // 🪙 HEADS / TAILS COIN FLIP: `/flip <bet>`
    if (cmd === "/flip") {
      const vBet = validateBetAmount(b, args[0], p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nExample: <code>/flip 50</code>`); return res.status(200).send("OK"); }
      const gId = "FL" + Math.floor(100000 + Math.random() * 900000);
      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;

      const sent = await sendBotMsg(
        token,
        chatId,
        `🪙 <b>COIN FLIP ARENA (1.9x PAYOUT)</b>\n━━━━━━━━━━━━━━━━━━━━\n👤 <b>Player:</b> ${escHtml(cName)}\n💵 <b>Bet:</b> <code>₹${fmtRs(vBet.amount)}</code> ➔ 🏆 <b>Win:</b> <code>₹${fmtRs(vBet.amount * 1.9)}</code>\n\n👇 <b>Pick your side:</b>`,
        { inline_keyboard: [[{ text: "🪙 HEADS", callback_data: `FLIP_PICK|${gId}|HEADS` }, { text: "🦅 TAILS", callback_data: `FLIP_PICK|${gId}|TAILS` }]] }
      );
      if (sent?.ok) {
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, { id: gId, type: "FLIP", chatId, msgId: sent.result.message_id, p1Id: cUid, bet: vBet.amount, status: "ACTIVE" })]);
      }
      return res.status(200).send("OK");
    }

    // 🎲 ODD / EVEN / LUCKY GUESS (1–6): `/odd 50`, `/even 50`, `/guess 6 50`
    if (cmd === "/odd" || cmd === "/even" || cmd === "/guess") {
      let betArg = args[0];
      let targetNum = 0;
      if (cmd === "/guess") {
        targetNum = parseInt(args[0], 10);
        betArg = args[1];
        if (isNaN(targetNum) || targetNum < 1 || targetNum > 6) {
          await sendBotMsg(token, chatId, `⚠️ Usage: <code>/guess 6 50</code> (pick number 1 to 6, pays 5x!)`);
          return res.status(200).send("OK");
        }
      }
      const vBet = validateBetAmount(b, betArg, p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nExample: <code>${cmd} ${cmd === "/guess" ? "6 50" : "50"}</code>`); return res.status(200).send("OK"); }

      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;
      await saveUserFast(dbUrl, basePath, cUid, p);

      const rolled = await sendAnimatedEmoji(token, chatId, "🎲");
      await sleepMs(2300);

      let won = false;
      let mult = 1.9;
      if (cmd === "/odd") won = rolled % 2 === 1;
      else if (cmd === "/even") won = rolled % 2 === 0;
      else { won = rolled === targetNum; mult = 5; }

      const winAmt = won ? Number((vBet.amount * mult).toFixed(2)) : 0;
      if (won) {
        p.balance = Number((p.balance + winAmt).toFixed(2));
        p.totalWon = Number((numOrDef(p.totalWon, 0) + winAmt).toFixed(2));
        p.gamesWon = numOrDef(p.gamesWon, 0) + 1;
        addHistory(p, `🎲 ${cmd.toUpperCase()} Won (#${rolled}): +₹${fmtRs(winAmt)}`);
      } else {
        p.totalLost = Number((numOrDef(p.totalLost, 0) + vBet.amount).toFixed(2));
        addHistory(p, `🎲 ${cmd.toUpperCase()} Lost (#${rolled}): -₹${fmtRs(vBet.amount)}`);
      }
      b.totalGamesPlayed = numOrDef(b.totalGamesPlayed, 0) + 1;

      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        saveBotConfig(dbUrl, basePath, botId, b),
        sendBotMsg(
          token,
          chatId,
          `🎲 <b>DICE LANDED ON #${rolled} (${rolled % 2 === 0 ? "EVEN" : "ODD"})!</b>\n` +
            (won ? `🎉 <b>${escHtml(cName)} WON +₹${fmtRs(winAmt)} (${mult}x)!</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>` : `❌ <b>${escHtml(cName)} lost ₹${fmtRs(vBet.amount)}.</b>`),
          null,
          won ? TG_EFFECTS.PARTY : null
        )
      ]);
      return res.status(200).send("OK");
    }

    // 🔫 MULTIPLAYER BATTLE ROYALE: `/battle <bet>`
    if (cmd === "/battle") {
      const vBet = validateBetAmount(b, args[0], p.balance);
      if (!vBet.ok) { await sendBotMsg(token, chatId, `${vBet.error}\nExample: <code>/battle 50</code>`); return res.status(200).send("OK"); }
      const gId = "BT" + Math.floor(100000 + Math.random() * 900000);
      p.balance = Number((p.balance - vBet.amount).toFixed(2));
      p.gamesPlayed = numOrDef(p.gamesPlayed, 0) + 1;

      const gObj = { id: gId, type: "BATTLE", chatId, msgId: 0, p1Id: cUid, p1Name: cName, bet: vBet.amount, players: { [cUid]: { id: cUid, name: cName } }, status: "WAITING" };
      const lob = renderBattleLobby(gObj, b.houseFeePct);
      const sent = await sendBotMsg(token, chatId, lob.text, lob.reply_markup);
      if (sent?.ok) {
        gObj.msgId = sent.result.message_id;
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), saveGame(dbUrl, basePath, gId, gObj)]);
      }
      return res.status(200).send("OK");
    }

    // 🧠 HOST-FUNDED QUIZ POT: `/quiz <prize_from_host_wallet>` (NO FREE ₹!)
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
        sendBotMsg(
          token,
          chatId,
          `🧠 <b>FASTEST FINGER QUIZ POT${qData.isAi ? " (🤖 AI)" : ""}!</b>\n━━━━━━━━━━━━━━━━━━━━\n🏆 <b>Prize:</b> <code>₹${fmtRs(vBet.amount)}</code> (Sponsored by ${escHtml(cName)})\n\n❓ <b>Question:</b>\n<b>${escHtml(qData.q)}</b>\n\n⚡ <i>First person to type the exact answer wins ₹${fmtRs(vBet.amount)}!</i>`,
          null,
          TG_EFFECTS.FIRE
        )
      ]);
      return res.status(200).send("OK");
    }

    // Group `/start` shows concise Group Hub
    if (isGroup && cmd === "/start") {
      await sendBotMsg(
        token,
        chatId,
        `🎮 <b>@${escHtml(botUsername.toUpperCase())} — GROUP GAME ARENA IS LIVE!</b>\n━━━━━━━━━━━━━━━━━━━━\nSend <code>/games</code> to see all 12+ ₹ Games, or open Bot DM to Top Up via UPI / QR!`,
        { inline_keyboard: [[{ text: `➕ Open Wallet & Top Up (@${botUsername})`, url: `https://t.me/${botUsername}?start=topup` }]] }
      );
      return res.status(200).send("OK");
    }

    if (isGroup) return res.status(200).send("OK");

    // ========================================================================
    // F. PRIVATE DM MENUS (WALLET, TOP-UP UPI/QR, WITHDRAW, QUICK GAMES, ADMIN)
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
        `💰 <b>Wallet Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n` +
        `🏆 <b>Wins:</b> <code>${numOrDef(p.gamesWon, 0)}</code> / ${numOrDef(p.gamesPlayed, 0)} Games\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `🔥 <i>Add <b>@${escHtml(botUsername)}</b> to your Telegram Group to play 1v1 OX, Dice, Dart, Football, Basketball, Bowling, Mines, Aviator, Slots & Battle Royale for real ₹!</i>\n\n` +
        `👇 <b>Top Up via UPI/QR or launch a solo game below:</b>`;

      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        sendBotMsg(token, cUid, welcome, dmKb, TG_EFFECTS.PARTY, protectUser)
      ]);
      return res.status(200).send("OK");
    }

    if (text === "💰 My Wallet") {
      await sendBotMsg(
        token,
        cUid,
        `💰 <b>MY GAME WALLET</b>\n━━━━━━━━━━━━━━━━━━━━\n💵 <b>Available Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n➕ <b>Total Top-Ups:</b> <code>₹${fmtRs(p.totalTopup)}</code>\n🏆 <b>Total Won:</b> <code>₹${fmtRs(p.totalWon)}</code>\n📤 <b>Total Withdrawn:</b> <code>₹${fmtRs(p.totalWithdrawn)}</code>\n🏦 <b>Saved UPI ID:</b> <code>${escHtml(p.upiId || "Not Set")}</code>`,
        { inline_keyboard: [[{ text: "🏦 Set / Edit UPI ID", callback_data: "SET_UPI_NOW" }]] },
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (text === "➕ Top Up (UPI / QR)") {
      if (!b.topupUpiId && !b.topupQrPhoto) {
        await sendBotMsg(token, cUid, `⚠️ <b>UPI Top-Up is not configured by Admin yet!</b>`, dmKb);
        return res.status(200).send("OK");
      }
      p.state = "WAIT_TOPUP_AMT";
      const cap =
        `➕ <b>TOP UP GAME WALLET (UPI / QR)</b>\n━━━━━━━━━━━━━━━━━━━━\n` +
        `🏦 <b>Pay to UPI ID:</b> <code>${escHtml(b.topupUpiId || "Scan QR Code")}</code>\n` +
        `📉 <b>Min Top-Up:</b> <code>₹${fmtRs(numOrDef(b.minTopupRs, 10))}</code>\n` +
        `💰 <b>Current Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n\n` +
        `📌 <b>STEP 1 OF 2:</b> Pay via QR/UPI above, then <b>send the exact ₹ Amount you paid</b> (e.g. <code>50</code>):`;
      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        b.topupQrPhoto ? sendBotPhoto(token, cUid, b.topupQrPhoto, cap, buildCancelKeyboard(), protectUser) : sendBotMsg(token, cUid, cap, buildCancelKeyboard(), null, protectUser)
      ]);
      return res.status(200).send("OK");
    }

    if (text === "💸 Withdraw ₹") {
      if (!p.upiId) {
        p.state = "WAIT_USER_UPI";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🏦 <b>Link your UPI ID first</b> (e.g. <code>name@ybl</code>):`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }
      p.state = "WAIT_WD_AMT";
      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        sendBotMsg(token, cUid, `💸 <b>WITHDRAW TO UPI (<code>${escHtml(p.upiId)}</code>)</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>\n📉 Min: ₹${fmtRs(numOrDef(b.minWithdraw, 20))} | Max: ₹${fmtRs(numOrDef(b.maxWithdraw, 10000))}\n👇 <b>Enter ₹ amount to withdraw:</b>`, buildCancelKeyboard())
      ]);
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
      await sendBotMsg(token, cUid, p.verified ? `✅ <b>Verified (${escHtml(p.deviceId)})!</b>` : `🛡️ <b>Verify inside Mini App:</b>`, p.verified ? dmKb : buildVerifyMiniAppKeyboard(cUid, botUsername));
      return res.status(200).send("OK");
    }

    // Quick DM Solo Game Launchers
    if (["💣 Play Mines", "✈️ Play Aviator", "🎰 Play Slots", "🪙 Play Coin Flip"].includes(text)) {
      const cmdMap = { "💣 Play Mines": "/mines", "✈️ Play Aviator": "/aviator", "🎰 Play Slots": "/slot", "🪙 Play Coin Flip": "/flip" };
      const cTag = cmdMap[text];
      await sendBotMsg(token, cUid, `🎮 <b>${escHtml(text.toUpperCase())}</b>\n💰 Your Balance: <code>₹${fmtRs(p.balance)}</code>\n\n👇 Send <code>${cTag} 20</code> or <code>${cTag} 50</code> to play right now!`, dmKb);
      return res.status(200).send("OK");
    }

    // ========================================================================
    // G. OWNER ADMIN PANEL (DM ONLY)
    // ========================================================================
    if (isOwner) {
      if (text === "👑 Admin Panel" || cmd === "/admin") {
        p.state = "IDLE";
        await Promise.all([
          saveUserFast(dbUrl, basePath, cUid, p),
          sendBotMsg(
            token,
            cUid,
            `👑 <b>GROUP GAME BOT ADMIN PANEL</b>\n━━━━━━━━━━━━━━━━━━━━\n💎 <b>Plan:</b> ${prem ? "👑 PREMIUM PRO" : "🟢 STANDARD"}\n🏦 <b>Top-Up UPI:</b> <code>${escHtml(b.topupUpiId || "Not Set")}</code> | QR: ${b.topupQrPhoto ? "✅" : "❌"}\n💵 <b>Bet Limits:</b> <code>₹${fmtRs(numOrDef(b.minBet, 5))}–₹${fmtRs(numOrDef(b.maxBet, 5000))}</code> | <b>Fee:</b> <code>${numOrDef(b.houseFeePct, 5)}%</code>`,
            buildAdminKeyboard(b),
            TG_EFFECTS.FIRE
          )
        ]);
        return res.status(200).send("OK");
      }

      if (text === "💎 Unlock Premium" || text === "👑 Premium Pro (ACTIVE)") {
        if (prem) { await sendBotMsg(token, cUid, `👑 <b>PREMIUM PRO IS ACTIVE!</b>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY); return res.status(200).send("OK"); }
        p.state = "ADM_PREM_KEY";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `💎 Send Premium Activation Key (or unlock via Main Bot Maker):`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      if (text === "💳 Set UPI ID & QR") {
        p.state = "ADM_SET_UPI";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `💳 <b>STEP 1 OF 3: Send your Admin UPI ID</b> (e.g. <code>Kumarkor@fam</code>):`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      if (text === "🧾 Pending Top-Ups") {
        const allT = (await fbRequest(dbUrl, `${basePath}/topupRequests`, "GET")) || {};
        const pend = Object.values(allT).filter((t) => t && t.status === "PENDING");
        if (pend.length === 0) { await sendBotMsg(token, cUid, `✅ No pending Top-Ups!`, buildAdminKeyboard(b)); return res.status(200).send("OK"); }
        await Promise.all(
          pend.slice(0, 6).map((t) =>
            sendBotMsg(token, cUid, `🧾 <b>TOP-UP (#${t.id})</b>\n👤 ${escHtml(t.userName)} (<code>${t.userId}</code>)\n💰 ₹${fmtRs(t.amount)} | UTR: <code>${escHtml(t.utr)}</code>`, {
              inline_keyboard: [[{ text: `✅ Approve +₹${fmtRs(t.amount)}`, callback_data: `TOP_OK|${t.id}` }, { text: "❌ Reject", callback_data: `TOP_NO|${t.id}` }]]
            })
          )
        );
        return res.status(200).send("OK");
      }

      if (text === "💸 Pending Withdrawals") {
        const allW = (await fbRequest(dbUrl, `${basePath}/withdrawals`, "GET")) || {};
        const pend = Object.values(allW).filter((w) => w && w.status === "PENDING");
        if (pend.length === 0) { await sendBotMsg(token, cUid, `✅ No pending Withdrawals!`, buildAdminKeyboard(b)); return res.status(200).send("OK"); }
        await Promise.all(
          pend.slice(0, 6).map((w) =>
            sendBotMsg(token, cUid, `💸 <b>WITHDRAW (#${w.id})</b>\n👤 ${escHtml(w.userName)} (<code>${w.userId}</code>)\n💰 ₹${fmtRs(w.amount)} ➔ <code>${escHtml(w.upiId)}</code>`, {
              inline_keyboard: [[{ text: `✅ Mark Paid`, callback_data: `WD_OK|${w.id}` }, { text: "❌ Reject & Refund", callback_data: `WD_NO|${w.id}` }]]
            })
          )
        );
        return res.status(200).send("OK");
      }

      if (text === "📉 Set Min/Max Bet & Fee") {
        p.state = "ADM_SET_BET";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📉 Send <code>MIN_BET MAX_BET HOUSE_FEE%</code> (e.g. <code>5 5000 5</code>):`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      if (text === "📉 Set Min/Max Withdraw") {
        p.state = "ADM_SET_WD";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📉 Send <code>MIN_WD MAX_WD</code> (e.g. <code>20 10000</code>):`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      if (text === "💰 Add / Cut User ₹") {
        p.state = "ADM_MOD_BAL";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `💰 Send <code>USER_ID AMOUNT</code> (e.g. <code>7335163273 100</code> or <code>7335163273 -50</code>):`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      if (text === "🤖 Setup AI Quiz Key") {
        p.state = "ADM_AI_QUIZ";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🤖 Send your <b>Gemini API Key</b> for AI Quiz (uses <code>gemini-3.5-flash-lite</code>), or send <code>OFF</code>:`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      if (text === "🏆 Set Auto Proof Channel") {
        p.state = "ADM_PROOF_CH";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🏆 Send Proof Channel <code>@username</code> or <code>-100...</code> (or <code>CLEAR</code>):`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      if (text === "📢 Add Force Channel") {
        p.state = "ADM_ADD_FJ";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📢 Send <code>@channel</code> OR <code>-100ID https://t.me/+INVITE</code>:`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      if (text === "🗑️ Clear Force Channels") {
        b.channels = [];
        await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🗑️ Cleared all Force-Join channels!`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }

      if (text.startsWith("🛡️ Anti-Screenshot:")) { b.antiScreenshot = !b.antiScreenshot; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🛡️ Anti-Screenshot: ${b.antiScreenshot ? "🟢 ON" : "🔴 OFF"}`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (text.startsWith("🛡️ Device Verify:")) { b.deviceVerifyEnabled = !b.deviceVerifyEnabled; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🛡️ Device Verify: ${b.deviceVerifyEnabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (text.startsWith("🛠️ Maintenance:")) { b.maintenance = !b.maintenance; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🛠️ Maintenance: ${b.maintenance ? "🔴 ON" : "🟢 OFF"}`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }

      if (text === "🚫 Ban / Unban User") { p.state = "ADM_BAN"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🚫 Send Target User ID:`, buildCancelKeyboard())]); return res.status(200).send("OK"); }
      if (text === "📢 Broadcast Users & Groups") { p.state = "ADM_BCAST"; await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📢 Send Text, Photo+Caption, or Video+Caption to broadcast to all Users & Connected Groups:`, buildCancelKeyboard())]); return res.status(200).send("OK"); }

      if (text === "📊 Bot Statistics") {
        const [allP, allG, allT, allW] = await Promise.all([
          fbRequest(dbUrl, `${basePath}/playersMap`, "GET"),
          fbRequest(dbUrl, `${basePath}/groupsMap`, "GET"),
          fbRequest(dbUrl, `${basePath}/topupRequests`, "GET"),
          fbRequest(dbUrl, `${basePath}/withdrawals`, "GET")
        ]);
        const tSum = Object.values(allT || {}).filter((x) => x?.status === "APPROVED").reduce((a, x) => a + numOrDef(x.amount, 0), 0);
        const wSum = Object.values(allW || {}).filter((x) => x?.status === "PAID").reduce((a, x) => a + numOrDef(x.amount, 0), 0);
        await sendBotMsg(
          token,
          cUid,
          `📊 <b>GROUP GAME BOT STATISTICS</b>\n━━━━━━━━━━━━━━━━━━━━\n👥 <b>Total Players:</b> <code>${Object.keys(allP || {}).length}</code>\n💬 <b>Connected Groups:</b> <code>${Object.keys(allG || {}).length}</code>\n🎮 <b>Total Games Played:</b> <code>${numOrDef(b.totalGamesPlayed, 0)}</code>\n➕ <b>Approved Top-Ups:</b> <code>₹${fmtRs(tSum)}</code>\n📤 <b>Paid Withdrawals:</b> <code>₹${fmtRs(wSum)}</code>`,
          buildAdminKeyboard(b)
        );
        return res.status(200).send("OK");
      }

      if (text === "💾 Export JSON Backup" || text === "📑 Export Players CSV") {
        sendChatAction(token, cUid, "upload_document");
        if (text === "📑 Export Players CSV") {
          const allP = (await fbRequest(dbUrl, `${basePath}/playersMap`, "GET")) || {};
          let csv = "UserID,Name,Username,BalanceRs,TotalTopup,TotalWon,TotalWithdrawn,GamesPlayed,GamesWon,Banned\n";
          for (const u of Object.values(allP)) {
            if (!u) continue;
            csv += `"${u.id}","${String(u.name || "").replace(/"/g, "")}","${u.username || ""}",${numOrDef(u.balance, 0)},${numOrDef(u.totalTopup, 0)},${numOrDef(u.totalWon, 0)},${numOrDef(u.totalWithdrawn, 0)},${numOrDef(u.gamesPlayed, 0)},${numOrDef(u.gamesWon, 0)},${Boolean(u.banned)}\n`;
          }
          await sendDocFile(token, cUid, `players_${botUsername}.csv`, csv, "text/csv", `📑 <b>PLAYERS CSV (${Object.keys(allP).length})</b>`);
          return res.status(200).send("OK");
        }
        const full = (await fbRequest(dbUrl, basePath, "GET")) || {};
        if (full.botConfig) full.botConfig = { ...full.botConfig, token: "[REDACTED]" };
        await sendDocFile(token, cUid, `backup_${botUsername}.json`, JSON.stringify(full, null, 2), "application/json", `💾 <b>CLOUD BACKUP EXPORT</b>`);
        return res.status(200).send("OK");
      }
    }

    // ========================================================================
    // H. MULTI-STEP DM WORKFLOWS (USER TOP-UP / WITHDRAW + ADMIN SETUP)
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
        sendBotMsg(token, cUid, `✅ <b>TOP-UP SUBMITTED (#${tId})!</b>\n💰 Amount: <code>₹${fmtRs(amt)}</code> | UTR: <code>${escHtml(text)}</code>\n⏳ <i>Admin will approve shortly!</i>`, dmKb),
        sendBotMsg(token, ownerId, `➕ <b>NEW UPI TOP-UP (#${tId})</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💰 Paid: <code>₹${fmtRs(amt)}</code> | UTR: <code>${escHtml(text)}</code>`, {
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
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🧾 <b>STEP 2 OF 2: Send 12-Digit UTR / Ref No</b> (Paid ₹${fmtRs(amt)}):`, buildCancelKeyboard())]);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_USER_UPI") {
      if (!text.includes("@")) { await sendBotMsg(token, cUid, `⚠️ Invalid UPI ID! Example: <code>name@ybl</code>`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      p.upiId = text.trim(); p.state = "IDLE";
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ <b>UPI ID Saved:</b> <code>${escHtml(p.upiId)}</code>\nNow tap <b>💸 Withdraw ₹</b>!`, dmKb)]);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_WD_AMT") {
      const amt = parseFloat(text);
      const minW = numOrDef(b.minWithdraw, 20);
      const maxW = numOrDef(b.maxWithdraw, 10000);
      if (isNaN(amt) || amt < minW || amt > maxW || amt > p.balance) { await sendBotMsg(token, cUid, `❌ Invalid amount or low balance! (Min ₹${fmtRs(minW)} | Bal ₹${fmtRs(p.balance)})`, buildCancelKeyboard()); return res.status(200).send("OK"); }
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

    // ---- OWNER ADMIN MULTI-STEP INPUTS ----
    if (isOwner) {
      if (st === "ADM_PREM_KEY") {
        p.state = "IDLE";
        if (text === MASTER_PREMIUM_KEY || text === "252010") {
          b.isPremium = true; b.premiumExpiresAt = 0;
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `👑 <b>PREMIUM PRO UNLOCKED!</b>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)]);
        } else {
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `❌ Invalid Key!`, buildAdminKeyboard(b))]);
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_SET_UPI") { b.topupUpiId = text.trim(); p.state = "ADM_SET_QR"; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ UPI Saved!\n📸 <b>STEP 2 OF 3: Send your QR Code Photo</b> (or URL / <code>SKIP</code> / <code>REMOVE</code>):`, buildCancelKeyboard())]); return res.status(200).send("OK"); }
      if (st === "ADM_SET_QR") {
        if (incomingPhotoId) b.topupQrPhoto = incomingPhotoId;
        else if (text.toUpperCase() === "REMOVE") b.topupQrPhoto = "";
        else if (text.toUpperCase() !== "SKIP") b.topupQrPhoto = text.trim();
        p.state = "ADM_SET_MIN_TOPUP";
        await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📉 <b>STEP 3 OF 3: Send Min Top-Up ₹</b> (e.g. <code>10</code>):`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }
      if (st === "ADM_SET_MIN_TOPUP") { b.minTopupRs = Math.max(1, parseFloat(text) || 10); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ <b>UPI ID, QR & Min Top-Up (₹${fmtRs(b.minTopupRs)}) Saved!</b>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)]); return res.status(200).send("OK"); }

      if (st === "ADM_SET_BET") {
        const pts = text.split(/\s+/); p.state = "IDLE";
        if (pts.length >= 2) {
          b.minBet = Math.max(1, parseFloat(pts[0]) || 5);
          b.maxBet = Math.max(b.minBet, parseFloat(pts[1]) || 5000);
          if (pts[2] !== undefined) b.houseFeePct = Math.min(30, Math.max(0, parseFloat(pts[2]) || 0));
        }
        await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Bet: ₹${fmtRs(b.minBet)}–₹${fmtRs(b.maxBet)} | Fee: ${b.houseFeePct}%`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_SET_WD") {
        const pts = text.split(/\s+/); p.state = "IDLE";
        if (pts.length >= 2) { b.minWithdraw = Math.max(1, parseFloat(pts[0]) || 20); b.maxWithdraw = Math.max(b.minWithdraw, parseFloat(pts[1]) || 10000); }
        await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Withdraw Limits: ₹${fmtRs(b.minWithdraw)}–₹${fmtRs(b.maxWithdraw)}`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_MOD_BAL") {
        const pts = text.split(/\s+/); p.state = "IDLE";
        if (pts.length >= 2) {
          const tId = pts[0].replace(/\D/g, "");
          const d = parseFloat(pts[1]) || 0;
          const tp = initPlayer(await loadUserFast(dbUrl, basePath, tId), tId, "Player " + tId, "");
          tp.balance = Math.max(0, Number((tp.balance + d).toFixed(2)));
          addHistory(tp, `👑 Admin Update: ${d >= 0 ? "+" : ""}₹${fmtRs(d)}`);
          await Promise.all([saveUserFast(dbUrl, basePath, tId, tp), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Updated <code>${tId}</code> to ₹${fmtRs(tp.balance)}`, buildAdminKeyboard(b)), sendBotMsg(token, tId, `💰 <b>Admin Updated Your Wallet:</b> <code>₹${fmtRs(tp.balance)}</code>`)]);
          return res.status(200).send("OK");
        }
        await saveUserFast(dbUrl, basePath, cUid, p);
        return res.status(200).send("OK");
      }

      if (st === "ADM_AI_QUIZ") {
        p.state = "IDLE";
        b.aiQuiz = text.toUpperCase() === "OFF" ? { enabled: false, apiKey: "", model: "gemini-3.5-flash-lite" } : { enabled: true, apiKey: text.trim(), model: "gemini-3.5-flash-lite" };
        await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🤖 AI Quiz: ${b.aiQuiz.enabled ? "🟢 ON (gemini-3.5-flash-lite)" : "🔴 OFF"}`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_PROOF_CH") { p.state = "IDLE"; b.proofChannel = text.toUpperCase() === "CLEAR" ? "" : text.trim(); await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🏆 Proof Channel: <code>${escHtml(b.proofChannel || "Disabled")}</code>`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }

      if (st === "ADM_ADD_FJ") {
        p.state = "IDLE";
        const pts = text.split(/\s+/);
        if (!Array.isArray(b.channels)) b.channels = [];
        if (pts.length >= 2 && pts[0].startsWith("-100")) b.channels.push({ chatId: pts[0], link: pts[1], title: "🔒 Join Private Channel" });
        else { let ch = pts[0].trim(); if (!ch.startsWith("@")) ch = "@" + ch.replace("https://t.me/", "").replace("/", ""); b.channels.push({ chatId: ch, link: "https://t.me/" + ch.replace("@", ""), title: "📢 Join " + ch }); }
        await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Force-Join Channel Added!`, buildAdminKeyboard(b))]);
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
        await saveUserFast(dbUrl, basePath, cUid, p);
        return res.status(200).send("OK");
      }

      if (st === "ADM_BCAST") {
        p.state = "IDLE";
        const [allP, allG] = await Promise.all([fbRequest(dbUrl, `${basePath}/playersMap`, "GET"), fbRequest(dbUrl, `${basePath}/groupsMap`, "GET")]);
        const targetIds = [...Object.keys(allP || {}), ...Object.values(allG || {}).map((g) => g?.id).filter(Boolean)];
        const bHtml = `📢 <b>OFFICIAL ANNOUNCEMENT</b>\n━━━━━━━━━━━━━━━━━━━━\n${text}`;
        for (let i = 0; i < targetIds.length; i += 15) {
          const chunk = targetIds.slice(i, i + 15);
          await Promise.all(
            chunk.map((tid) => {
              if (incomingVideoId) return sendBotVideo(token, tid, incomingVideoId, bHtml);
              if (incomingPhotoId) return sendBotPhoto(token, tid, incomingPhotoId, bHtml);
              return sendBotMsg(token, tid, bHtml);
            })
          );
        }
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Broadcast delivered to <code>${targetIds.length}</code> chats (Users + Groups)!`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)]);
        return res.status(200).send("OK");
      }
    }

    await sendBotMsg(token, cUid, `🎮 <b>Choose a game or wallet option below, or add me to a Group!</b>`, dmKb, null, protectUser);
  } catch (err) {}

  return res.status(200).send("OK");
}