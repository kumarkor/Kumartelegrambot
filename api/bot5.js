// ============================================================================
// 👑 FILE: api/bot5.js — BOT + 2 MINI APPS ENGINE (VERIFY -> NEON GAME ARCADE)
// Endpoint: https://kumartelegrambot.vercel.app/api/bot5
// Features:
// - Strict 2-Step Gate: Force-Join -> Mini App 1 (Device Verify) -> Mini App 2 (Games)
// - 100% Real ₹ Wallet (UPI ID + QR Code Top-Up & UPI Withdrawal • Zero Free ₹)
// - Live Game ON/OFF Switches (Synced with Mini App Admin Panel!)
// - Ultra-Fast <1s Maker Bot Sync (`connect_bot`, `set_premium`, `delete_bot`)
// ============================================================================

const PRIMARY_FIREBASE_URL = "https://kumarkorapp-default-rtdb.asia-southeast1.firebasedatabase.app";
const VERIFY_WEB_BASE = "https://verification-sigma-flax.vercel.app/";
const VERIFY_API_BASE = "https://verification-sigma-flax.vercel.app/api/verify";
const MASTER_ADMIN = "7335163273";
const MASTER_PREMIUM_KEY = "KUMARPRO252010";
const BOT_TYPE_TAG = "MINIAPP_GAME_OS";

const TG_EFFECTS = {
  PARTY: "5046509860389126442",
  FIRE: "5104841245755180586",
  HEART: "5159385139981059251",
  LIKE: "5107584321108051014"
};

const DEFAULT_ENABLED_GAMES = {
  aviator: true,
  mines: true,
  chicken: true,
  color: true,
  slots: true
};

// ============================================================================
// 0. RAM DEDUP & HOT CONFIG CACHE
// ============================================================================
const RAM_SEEN = new Map();
const RAM_CFG = new Map();

function isDup(botId, updId) {
  if (!updId) return false;
  const k = `${botId}:${updId}`;
  const now = Date.now();
  if (RAM_SEEN.has(k)) return true;
  RAM_SEEN.set(k, now);
  if (RAM_SEEN.size > 400) {
    for (const [key, ts] of RAM_SEEN.entries()) {
      if (now - ts > 120000) RAM_SEEN.delete(key);
    }
  }
  return false;
}

function getHotCfg(botId) {
  const e = RAM_CFG.get(String(botId));
  if (!e || Date.now() - e.at > 10000) {
    RAM_CFG.delete(String(botId));
    return null;
  }
  return e;
}

function setHotCfg(botId, cfg) {
  RAM_CFG.set(String(botId), { cfg, at: Date.now() });
}

// ============================================================================
// 1. UTILITIES
// ============================================================================
function toArr(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v.filter((x) => x !== undefined && x !== null);
  if (typeof v === "object") return Object.values(v).filter((x) => x !== undefined && x !== null);
  return [];
}

function escHtml(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function fmtRs(val) {
  const n = Number(val || 0);
  if (isNaN(n)) return "0";
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.00$/, "");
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

function addHistory(p, entry) {
  const arr = toArr(p.history);
  arr.unshift(`[${formatIstShort(Date.now())}] ${entry}`);
  p.history = arr.slice(0, 25);
}

function isBotOwner(b, uid) {
  const s = String(uid);
  const ow = String(b.owner || b.adminId || MASTER_ADMIN);
  return s === ow || s === MASTER_ADMIN;
}

function isPremiumActive(b) {
  if (!b || !b.isPremium) return false;
  if (b.premiumExpiresAt && Number(b.premiumExpiresAt) > 0) return Date.now() < Number(b.premiumExpiresAt);
  return true;
}

function getEnabledGames(b) {
  return { ...DEFAULT_ENABLED_GAMES, ...(b.enabledGames || {}) };
}

// ============================================================================
// 2. MINI APP 1 (DEVICE VERIFICATION) + MINI APP 2 (GAME ARCADE) URLS
// ============================================================================
function buildVerifyMiniAppKb(uid, botUname) {
  const cleanBot = String(botUname || "Kumar_api_bot").replace(/^@/, "").trim();
  const url = `${VERIFY_WEB_BASE}?userid=${encodeURIComponent(String(uid))}&bot=${encodeURIComponent(cleanBot)}`;
  return {
    inline_keyboard: [
      [{ text: "🛡️ Step 1: Verify Device Mini App", web_app: { url } }],
      [{ text: "✅ Step 2: Check Status & Unlock Games", callback_data: "VERIFY_CHECK_ME" }]
    ]
  };
}

function getGameMiniAppUrl(host, botId, uid) {
  return `https://${host}/game.html?botId=${encodeURIComponent(String(botId))}&uid=${encodeURIComponent(String(uid))}`;
}

async function checkDeviceVerifyApi(uid, botUname) {
  try {
    const cleanBot = String(botUname || "Kumar_api_bot").replace(/^@/, "").trim();
    const res = await fetch(`${VERIFY_API_BASE}?userid=${encodeURIComponent(String(uid))}&bot=${encodeURIComponent(cleanBot)}`, {
      method: "GET",
      headers: { Accept: "application/json" }
    });
    const data = await res.json();
    if (res.status === 403 || data.code === 403 || data.banned === true || data.status === "banned" || String(data.access || "").includes("DENIED")) {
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
// 3. FIREBASE & TELEGRAM HELPERS
// ============================================================================
async function fbRequest(path, method = "GET", data = null) {
  try {
    const clean = String(path).replace(/^\/+|\/+$/g, "");
    const opts = { method, headers: { "Content-Type": "application/json" } };
    if (data !== null && method !== "GET" && method !== "DELETE") opts.body = JSON.stringify(data);
    const res = await fetch(`${PRIMARY_FIREBASE_URL}/${clean}.json`, opts);
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function loadBotCfg(botId, fresh = false) {
  if (!fresh) {
    const hot = getHotCfg(botId);
    if (hot) return hot.cfg;
  }
  const cfg = await fbRequest(`kumar_cloud/bots/${botId}/botConfig`, "GET");
  if (cfg && cfg.token) {
    setHotCfg(botId, cfg);
    return cfg;
  }
  return null;
}

async function saveBotCfg(botId, cfg) {
  setHotCfg(botId, cfg);
  await fbRequest(`kumar_cloud/bots/${botId}/botConfig`, "PUT", cfg);
}

async function loadPlayer(botId, uid) {
  return await fbRequest(`kumar_cloud/bots/${botId}/playersMap/${uid}`, "GET");
}

async function savePlayer(botId, uid, p) {
  await fbRequest(`kumar_cloud/bots/${botId}/playersMap/${uid}`, "PUT", p);
}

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

// ============================================================================
// 4. PARALLEL FORCE-JOIN CHECKER
// ============================================================================
async function verifyForceJoin(token, b, p, uid, force = false) {
  if (isBotOwner(b, uid)) return true;
  const chs = toArr(b.channels);
  if (chs.length === 0) return true;
  if (!force && p.fjVerifiedAt && Date.now() - Number(p.fjVerifiedAt) < 180000) return true;

  const checks = await Promise.all(
    chs.map(async (ch) => {
      if (!ch || !ch.chatId) return { ch, ok: true };
      const r = await tgPost(token, "getChatMember", { chat_id: String(ch.chatId), user_id: Number(uid) });
      if (r?.ok && r.result) {
        const s = r.result.status || "left";
        return { ch, ok: s === "creator" || s === "administrator" || s === "member" || (s === "restricted" && r.result.is_member) };
      }
      return { ch, ok: true };
    })
  );
  const missing = checks.filter((x) => !x.ok).map((x) => x.ch);
  if (missing.length > 0) {
    p.fjVerifiedAt = 0;
    const ikb = missing.map((c, i) => [{ text: c.title || `📢 Join Channel #${i + 1}`, url: c.link || "https://t.me/" }]);
    ikb.push([{ text: "✅ Joined / Verify Now", callback_data: "FJ_CHECK" }]);
    await sendBotMsg(token, uid, `⚠️ <b>JOIN REQUIRED CHANNELS FIRST!</b>\nJoin all channels below & tap Verify:`, { inline_keyboard: ikb });
    return false;
  }
  p.fjVerifiedAt = Date.now();
  return true;
}

// ============================================================================
// 5. KEYBOARDS (MAIN MENU WITH DIRECT GAME MINI APP + ADMIN GAMES ON/OFF)
// ============================================================================
function buildMainKeyboard(host, botId, uid, isOwner) {
  const gameUrl = getGameMiniAppUrl(host, botId, uid);
  const rows = [
    [{ text: "🎮 Open Neon Game Mini App", web_app: { url: gameUrl } }],
    [{ text: "💰 My Wallet" }, { text: "➕ Top Up (UPI / QR)" }],
    [{ text: "💸 Withdraw ₹" }, { text: "🏆 Top Leaderboard" }],
    [{ text: "📜 My History" }, { text: "🛡️ Device Status" }]
  ];
  if (isOwner) {
    rows.push([{ text: "👑 Admin Panel" }]);
  }
  return { keyboard: rows, resize_keyboard: true };
}

function buildAdminKeyboard(b) {
  const prem = isPremiumActive(b);
  const sOn = Boolean(b.antiScreenshot);
  const vOn = b.deviceVerifyEnabled !== false;
  const mOn = Boolean(b.maintenance);

  return {
    keyboard: [
      [{ text: prem ? "👑 Premium Pro (ACTIVE)" : "💎 Unlock Premium" }, { text: "🎮 Games ON / OFF" }],
      [{ text: "💳 Set UPI ID & QR" }, { text: "🧾 Pending Top-Ups" }],
      [{ text: "💸 Pending Withdrawals" }, { text: "📉 Bet Limits & Win Rate" }],
      [{ text: "📉 Min/Max Withdraw" }, { text: "💰 Add / Cut User ₹" }],
      [{ text: "🏷️ Set MiniApp Branding" }, { text: "📢 Add Force Channel" }],
      [{ text: "🗑️ Clear Force Channels" }, { text: `🛡️ Anti-Screenshot: ${sOn ? "ON 🟢" : "OFF 🔴"}` }],
      [{ text: `🛡️ Device Verify: ${vOn ? "ON 🟢" : "OFF 🔴"}` }, { text: `🛠️ Maintenance: ${mOn ? "ON 🔴" : "OFF 🟢"}` }],
      [{ text: "🚫 Ban / Unban User" }, { text: "📢 Broadcast All" }],
      [{ text: "📊 Bot Statistics" }, { text: "🔙 Back to Main Menu" }]
    ],
    resize_keyboard: true
  };
}

function buildGamesToggleKeyboard(b) {
  const g = getEnabledGames(b);
  return {
    keyboard: [
      [{ text: `✈️ Aviator: ${g.aviator ? "ON 🟢" : "OFF 🔴"}` }, { text: `💣 Mines 5x5: ${g.mines ? "ON 🟢" : "OFF 🔴"}` }],
      [{ text: `🐔 Chicken Road: ${g.chicken ? "ON 🟢" : "OFF 🔴"}` }, { text: `🎡 Color Wheel: ${g.color ? "ON 🟢" : "OFF 🔴"}` }],
      [{ text: `🎰 Mega Slots: ${g.slots ? "ON 🟢" : "OFF 🔴"}` }, { text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildCancelKb() {
  return { keyboard: [[{ text: "❌ Cancel" }]], resize_keyboard: true };
}

function initPlayer(existing, uid, name, uname) {
  const s = String(uid);
  if (!existing) {
    return {
      id: s,
      name: name || "Player " + s,
      username: uname || "",
      balance: 0,
      totalTopup: 0,
      totalWon: 0,
      totalLost: 0,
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
  p.history = toArr(p.history);
  if (!p.state) p.state = "IDLE";
  return p;
}

// ============================================================================
// 6. MAIN VERCEL SERVERLESS HANDLER (api/bot5.js)
// ============================================================================
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const host = req.headers?.host || "kumartelegrambot.vercel.app";
  const pathOnly = (req.url || "/api/bot5").split("?")[0];
  const dynamicWebhookBase = `https://${host}${pathOnly}`;

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      success: true,
      endpoint: dynamicWebhookBase,
      miniAppUrl: `https://${host}/game.html`,
      botType: BOT_TYPE_TAG,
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
  // A. ULTRA-FAST MAKER BOT APIs (<1 SECOND RESPONSE!)
  // --------------------------------------------------------------------------
  if (!botId && body.action === "set_premium" && body.botId) {
    try {
      const tId = String(body.botId).trim();
      const cfg = await loadBotCfg(tId, true);
      if (!cfg) return res.status(200).json({ ok: false, success: false, error: "Bot not found!" });
      const enable = body.isPremium !== false;
      const days = numOrDef(body.days, 0);
      cfg.isPremium = enable;
      cfg.premiumExpiresAt = enable && days > 0 ? Date.now() + days * 24 * 60 * 60 * 1000 : 0;
      await Promise.all([
        saveBotCfg(tId, cfg),
        cfg.token && cfg.owner
          ? sendBotMsg(cfg.token, cfg.owner, enable ? `👑 <b>PREMIUM PRO ACTIVATED ON @${escHtml(cfg.username)}!</b>\n💎 Plan: <code>${days > 0 ? days + " Days" : "LIFETIME"}</code>` : `ℹ️ Premium deactivated.`, buildMainKeyboard(host, tId, cfg.owner, true), TG_EFFECTS.PARTY)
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
      if (!token || !token.includes(":")) return res.status(200).json({ ok: false, success: false, error: "Invalid Bot Token!" });

      const preBotId = token.split(":")[0].replace(/\D/g, "");
      const whUrl = `${dynamicWebhookBase}?botId=${encodeURIComponent(preBotId)}`;

      const [meRes, , existingCfg] = await Promise.all([
        tgPost(token, "getMe", {}),
        tgPost(token, "setWebhook", { url: whUrl, drop_pending_updates: true, allowed_updates: ["message", "callback_query"] }),
        fbRequest(`kumar_cloud/bots/${preBotId}/botConfig`, "GET")
      ]);

      if (!meRes || !meRes.ok || !meRes.result) {
        return res.status(200).json({ ok: false, success: false, error: meRes?.description || "Invalid Bot Token!" });
      }

      const bId = String(meRes.result.id);
      const uname = meRes.result.username || "NeonArcadeBot";
      const bName = meRes.result.first_name || "Neon Game MiniApp Bot";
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
        brandTitle: keep ? String(keep.brandTitle || "NEON ARCADE PRO") : "NEON ARCADE PRO",
        enabledGames: keep && keep.enabledGames ? { ...DEFAULT_ENABLED_GAMES, ...keep.enabledGames } : { ...DEFAULT_ENABLED_GAMES },
        topupUpiId: keep ? String(keep.topupUpiId || "") : "",
        topupQrPhoto: keep ? String(keep.topupQrPhoto || "") : "",
        minTopupRs: keep ? numOrDef(keep.minTopupRs, 10) : 10,
        minWithdraw: keep ? numOrDef(keep.minWithdraw, 20) : 20,
        maxWithdraw: keep ? numOrDef(keep.maxWithdraw, 10000) : 10000,
        minBet: keep ? numOrDef(keep.minBet, 5) : 5,
        maxBet: keep ? numOrDef(keep.maxBet, 5000) : 5000,
        winRatePct: keep ? numOrDef(keep.winRatePct, 45) : 45,
        deviceVerifyEnabled: keep ? keep.deviceVerifyEnabled !== false : true,
        antiScreenshot: keep ? Boolean(keep.antiScreenshot) : false,
        maintenance: keep ? Boolean(keep.maintenance) : false,
        channels: keep ? toArr(keep.channels) : []
      };

      setHotCfg(bId, cfg);
      const savePayload = isSwitching || !keep ? { botConfig: cfg } : cfg;
      const savePath = isSwitching || !keep ? `kumar_cloud/bots/${bId}` : `kumar_cloud/bots/${bId}/botConfig`;

      await Promise.all([
        fbRequest(savePath, "PUT", savePayload),
        sendBotMsg(
          token,
          owner,
          `🎮 <b>YOUR 2-MINI-APP NEON GAME BOT IS LIVE!</b>\n━━━━━━━━━━━━━━━━━━━━\n🤖 <b>Bot:</b> ${escHtml(bName)} (@${escHtml(uname)})\n🛡️ <b>Mini App 1:</b> Device Verification Gate\n🕹️ <b>Mini App 2:</b> 5-Game Neon Arcade (Aviator, Mines, Chicken, Color, Slots)\n\n👇 Tap <b>👑 Admin Panel</b> to set UPI/QR & toggle Games ON/OFF!`,
          buildMainKeyboard(host, bId, owner, true),
          TG_EFFECTS.PARTY
        )
      ]);

      return res.status(200).json({ ok: true, success: true, botId: bId, botName: bName, botUsername: uname, isPremium: cfg.isPremium, webhookUrl: whUrl });
    } catch (e) {
      return res.status(200).json({ ok: false, success: false, error: e.message });
    }
  }

  if (!botId && body.action === "delete_bot" && body.botId) {
    const dId = String(body.botId);
    RAM_CFG.delete(dId);
    await fbRequest(`kumar_cloud/bots/${dId}`, "DELETE");
    return res.status(200).json({ ok: true, success: true });
  }

  // --------------------------------------------------------------------------
  // B. 24/7 TELEGRAM WEBHOOK HANDLER
  // --------------------------------------------------------------------------
  const upd = body;
  if (!botId || (!upd.message && !upd.callback_query)) return res.status(200).send("OK");
  if (isDup(botId, upd.update_id)) return res.status(200).send("DUP");

  try {
    const b = await loadBotCfg(botId, false);
    if (!b || !b.token) return res.status(200).send("NO_BOT");
    const token = b.token;
    const botUname = String(b.username || "NeonArcadeBot").replace(/^@/, "");
    const ownerId = String(b.owner || b.adminId || MASTER_ADMIN);

    const isCb = Boolean(upd.callback_query);
    const fromObj = isCb ? upd.callback_query.from : upd.message?.from;
    if (!fromObj) return res.status(200).send("OK");

    const cUid = String(fromObj.id);
    const cName = ((fromObj.first_name || "") + (fromObj.last_name ? " " + fromObj.last_name : "")).trim().replace(/[<>]/g, "") || "Player";
    const cUname = fromObj.username || "";
    const isOwner = isBotOwner(b, cUid);
    const protectUser = Boolean(b.antiScreenshot) && !isOwner;

    const rawP = await loadPlayer(botId, cUid);
    const p = initPlayer(rawP, cUid, cName, cUname);
    const mainKb = buildMainKeyboard(host, botId, cUid, isOwner);

    if (p.banned && !isOwner) {
      if (isCb) await answerCb(token, upd.callback_query.id, "🚫 You are BANNED!", true);
      else await sendBotMsg(token, cUid, "🚫 <b>ACCESS DENIED: Account banned.</b>", null, null, protectUser);
      return res.status(200).send("BANNED");
    }

    if (b.maintenance && !isOwner) {
      if (isCb) await answerCb(token, upd.callback_query.id, "🛠️ Under maintenance!", true);
      else await sendBotMsg(token, cUid, "🛠️ <b>Bot & Game Mini App are under maintenance.</b>", null, null, protectUser);
      return res.status(200).send("MAINT");
    }

    // ========================================================================
    // C. CALLBACK QUERIES (VERIFY, FORCE-JOIN, TOP-UP, WITHDRAW)
    // ========================================================================
    if (isCb) {
      const cbq = upd.callback_query;
      const data = String(cbq.data || "").trim();
      const cbId = cbq.id;
      const msgId = cbq.message?.message_id;

      if (data === "FJ_CHECK") {
        const ok = await verifyForceJoin(token, b, p, cUid, true);
        if (ok) {
          await Promise.all([savePlayer(botId, cUid, p), answerCb(token, cbId, "✅ Verified!", true), sendBotMsg(token, cUid, `✅ <b>Channels Verified!</b> Send /start now.`, null, TG_EFFECTS.PARTY)]);
        } else {
          await answerCb(token, cbId, "❌ Join all channels first!", true);
        }
        return res.status(200).send("OK");
      }

      if (data === "VERIFY_CHECK_ME") {
        const v = await checkDeviceVerifyApi(cUid, botUname);
        if (v.banned) {
          p.banned = true; p.verified = false; p.deviceId = v.deviceId;
          await Promise.all([savePlayer(botId, cUid, p), answerCb(token, cbId, "🚫 403 BANNED: Multi-account device!", true), sendBotMsg(token, cUid, `🚫 <b>DIRECT BANNED (403)</b>\nReason: <code>${escHtml(v.reason)}</code>`)]);
          return res.status(200).send("OK");
        }
        if (v.allowed && v.verified) {
          p.verified = true; p.banned = false; p.deviceId = v.deviceId;
          await Promise.all([
            savePlayer(botId, cUid, p),
            answerCb(token, cbId, "✅ Verified! Game Mini App Unlocked!", true),
            sendBotMsg(
              token,
              cUid,
              `🎉 <b>DEVICE VERIFIED (200 OK)!</b>\n━━━━━━━━━━━━━━━━━━━━\n📱 <b>Device ID:</b> <code>${escHtml(v.deviceId)}</code>\n🎮 <b>Neon Game Mini App is now UNLOCKED!</b>\n\n👇 Tap <b>🎮 Open Neon Game Mini App</b> below to play!`,
              mainKb,
              TG_EFFECTS.PARTY,
              protectUser
            )
          ]);
          return res.status(200).send("OK");
        }
        await answerCb(token, cbId, "❌ Not verified yet! Tap Step 1 Mini App first.", true);
        return res.status(200).send("OK");
      }

      if ((data.startsWith("TOP_OK|") || data.startsWith("TOP_NO|")) && isOwner) {
        const isOk = data.startsWith("TOP_OK|");
        const tId = data.split("|")[1];
        const tReq = await fbRequest(`kumar_cloud/bots/${botId}/topupRequests/${tId}`, "GET");
        if (!tReq || tReq.status !== "PENDING") { await answerCb(token, cbId, "⚠️ Already processed!", true); return res.status(200).send("OK"); }
        const bUid = String(tReq.userId);
        const amt = numOrDef(tReq.amount, 0);
        const bp = initPlayer(await loadPlayer(botId, bUid), bUid, tReq.userName, tReq.username);
        if (isOk) {
          tReq.status = "APPROVED";
          bp.balance = Number((bp.balance + amt).toFixed(2));
          bp.totalTopup = Number((numOrDef(bp.totalTopup, 0) + amt).toFixed(2));
          addHistory(bp, `✅ Top-Up Approved (#${tId}): +₹${fmtRs(amt)}`);
          await Promise.all([
            fbRequest(`kumar_cloud/bots/${botId}/topupRequests/${tId}`, "PUT", tReq),
            savePlayer(botId, bUid, bp),
            answerCb(token, cbId, `✅ +₹${fmtRs(amt)}!`, true),
            editBotMsg(token, cUid, msgId, `✅ <b>TOP-UP APPROVED (#${tId})</b> | <code>${bUid}</code> | +₹${fmtRs(amt)}`),
            sendBotMsg(token, bUid, `🎉 <b>UPI TOP-UP APPROVED!</b>\n💰 +₹${fmtRs(amt)} | 🏦 Balance: <code>₹${fmtRs(bp.balance)}</code>\n👇 Open the Game Mini App & play!`, buildMainKeyboard(host, botId, bUid, false), TG_EFFECTS.PARTY)
          ]);
        } else {
          tReq.status = "REJECTED";
          await Promise.all([
            fbRequest(`kumar_cloud/bots/${botId}/topupRequests/${tId}`, "PUT", tReq),
            answerCb(token, cbId, "❌ Rejected", true),
            editBotMsg(token, cUid, msgId, `❌ <b>TOP-UP REJECTED (#${tId})</b>`),
            sendBotMsg(token, bUid, `❌ <b>TOP-UP REJECTED (#${tId})</b>\nUTR <code>${escHtml(tReq.utr)}</code> could not be verified.`)
          ]);
        }
        return res.status(200).send("OK");
      }

      if ((data.startsWith("WD_OK|") || data.startsWith("WD_NO|")) && isOwner) {
        const isOk = data.startsWith("WD_OK|");
        const wId = data.split("|")[1];
        const wReq = await fbRequest(`kumar_cloud/bots/${botId}/withdrawals/${wId}`, "GET");
        if (!wReq || wReq.status !== "PENDING") { await answerCb(token, cbId, "⚠️ Already processed!", true); return res.status(200).send("OK"); }
        const tUid = String(wReq.userId);
        const amt = numOrDef(wReq.amount, 0);
        const tp = initPlayer(await loadPlayer(botId, tUid), tUid, wReq.userName, wReq.username);
        if (isOk) {
          wReq.status = "PAID";
          tp.totalWithdrawn = Number((numOrDef(tp.totalWithdrawn, 0) + amt).toFixed(2));
          addHistory(tp, `✅ UPI Withdraw Paid (#${wId}): ₹${fmtRs(amt)}`);
          await Promise.all([
            fbRequest(`kumar_cloud/bots/${botId}/withdrawals/${wId}`, "PUT", wReq),
            savePlayer(botId, tUid, tp),
            answerCb(token, cbId, "✅ Paid!", true),
            editBotMsg(token, cUid, msgId, `✅ <b>WITHDRAWAL PAID (#${wId})</b> | ₹${fmtRs(amt)}`),
            sendBotMsg(token, tUid, `🎉 <b>WITHDRAWAL PAID!</b>\n💰 ₹${fmtRs(amt)} ➔ <code>${escHtml(wReq.upiId)}</code>`, buildMainKeyboard(host, botId, tUid, false), TG_EFFECTS.PARTY)
          ]);
        } else {
          wReq.status = "REJECTED";
          tp.balance = Number((tp.balance + amt).toFixed(2));
          addHistory(tp, `🔄 Withdraw Refunded (#${wId}): +₹${fmtRs(amt)}`);
          await Promise.all([
            fbRequest(`kumar_cloud/bots/${botId}/withdrawals/${wId}`, "PUT", wReq),
            savePlayer(botId, tUid, tp),
            answerCb(token, cbId, "❌ Refunded!", true),
            editBotMsg(token, cUid, msgId, `❌ <b>WITHDRAWAL REFUNDED (#${wId})</b>`),
            sendBotMsg(token, tUid, `❌ <b>WITHDRAWAL REJECTED & REFUNDED</b>\n🔄 +₹${fmtRs(amt)} returned to wallet!`)
          ]);
        }
        return res.status(200).send("OK");
      }

      if (data === "SET_UPI_NOW") {
        p.state = "WAIT_USER_UPI";
        await Promise.all([savePlayer(botId, cUid, p), answerCb(token, cbId, "Send UPI ID", false), sendBotMsg(token, cUid, `🏦 <b>Send your valid UPI ID (e.g. <code>name@ybl</code>):</b>`, buildCancelKb())]);
        return res.status(200).send("OK");
      }

      await answerCb(token, cbId, "Done", false);
      return res.status(200).send("OK");
    }

    // ========================================================================
    // D. TEXT & PHOTO MESSAGES (STRICT 2-MINI-APP VERIFICATION GATE!)
    // ========================================================================
    const msgObj = upd.message;
    const text = String(msgObj.text || msgObj.caption || "").trim();
    const photoArr = msgObj.photo;
    const incomingPhotoId = Array.isArray(photoArr) && photoArr.length > 0 ? photoArr[photoArr.length - 1].file_id || "" : "";

    // 1. Force-Join Gate
    const fjOk = await verifyForceJoin(token, b, p, cUid, text.startsWith("/start"));
    if (!fjOk) { await savePlayer(botId, cUid, p); return res.status(200).send("FJ"); }

    // 2. STRICT MINI APP 1 (DEVICE VERIFICATION) GATE BEFORE UNLOCKING MINI APP 2!
    if (b.deviceVerifyEnabled !== false && !isOwner && !p.verified) {
      const v = await checkDeviceVerifyApi(cUid, botUname);
      if (v.banned) {
        p.banned = true; p.verified = false; p.deviceId = v.deviceId;
        await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `🚫 <b>DIRECT BANNED (403)</b>\nReason: <code>${escHtml(v.reason)}</code>`)]);
        return res.status(200).send("BANNED_DEV");
      }
      if (v.allowed && v.verified) {
        p.verified = true; p.deviceId = v.deviceId;
      } else {
        await Promise.all([
          savePlayer(botId, cUid, p),
          sendBotMsg(
            token,
            cUid,
            `╔══════════════════════════╗\n` +
              `  🛡️ <b>DEVICE VERIFICATION GATE</b>\n` +
              `╚══════════════════════════╝\n\n` +
              `🔒 To unlock the <b>${escHtml(b.brandTitle || "NEON ARCADE")} Game Mini App</b>, complete 1-User 1-Device verification first:\n\n` +
              `1️⃣ Tap <b>🛡️ Step 1: Verify Device Mini App</b>\n` +
              `2️⃣ Come back & tap <b>✅ Step 2: Check Status & Unlock Games</b>!`,
            buildVerifyMiniAppKb(cUid, botUname),
            TG_EFFECTS.FIRE,
            protectUser
          )
        ]);
        return res.status(200).send("VERIFY_GATE");
      }
    }

    if (text === "❌ Cancel" || text === "/cancel") {
      p.state = "IDLE";
      await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, "❌ <b>Cancelled.</b>", isOwner ? buildAdminKeyboard(b) : mainKb)]);
      return res.status(200).send("OK");
    }

    if (text === "🔙 Back to Admin Panel" && isOwner) {
      p.state = "IDLE";
      const freshB = (await loadBotCfg(botId, true)) || b;
      await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `👑 <b>Admin Panel:</b>`, buildAdminKeyboard(freshB))]);
      return res.status(200).send("OK");
    }

    if (text === "🔙 Back to Main Menu" || text.startsWith("/start")) {
      p.state = "IDLE";
      const eg = getEnabledGames(b);
      const activeCount = Object.values(eg).filter(Boolean).length;
      const gameUrl = getGameMiniAppUrl(host, botId, cUid);

      await Promise.all([
        savePlayer(botId, cUid, p),
        sendBotMsg(
          token,
          cUid,
          `╔══════════════════════════╗\n` +
            `  🎮 <b>${escHtml(b.brandTitle || "NEON ARCADE PRO")}</b>\n` +
            `╚══════════════════════════╝\n\n` +
            `👤 <b>Player:</b> ${escHtml(cName)} (<code>${cUid}</code>)\n` +
            `💰 <b>Wallet Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n` +
            `🛡️ <b>Device:</b> ${p.verified || isOwner ? "✅ <b>VERIFIED</b>" : "⏳ Pending"}\n` +
            `🕹️ <b>Live Games Online:</b> <code>${activeCount} / 5 Games</code>\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━\n` +
            `👇 <b>Tap '🎮 Open Neon Game Mini App' below to play Aviator, Mines, Chicken Road, Color Wheel & Slots!</b>`,
          mainKb,
          TG_EFFECTS.PARTY,
          protectUser
        )
      ]);
      // Also send inline launch card for instant 1-tap access
      await sendBotMsg(token, cUid, `⚡ <b>Quick Launch Arcade:</b>`, { inline_keyboard: [[{ text: "🚀 Launch Game Mini App", web_app: { url: gameUrl } }]] }, null, protectUser);
      return res.status(200).send("OK");
    }

    // ---- USER MENU BUTTONS ----
    if (text === "💰 My Wallet") {
      await sendBotMsg(
        token,
        cUid,
        `💰 <b>MY GAME WALLET</b>\n━━━━━━━━━━━━━━━━━━━━\n💵 <b>Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n➕ <b>Total Top-Ups:</b> <code>₹${fmtRs(p.totalTopup)}</code>\n🏆 <b>Total Won:</b> <code>₹${fmtRs(p.totalWon)}</code>\n📤 <b>Withdrawn:</b> <code>₹${fmtRs(p.totalWithdrawn)}</code>\n🏦 <b>UPI ID:</b> <code>${escHtml(p.upiId || "Not Set")}</code>`,
        { inline_keyboard: [[{ text: "🏦 Set / Edit UPI ID", callback_data: "SET_UPI_NOW" }]] },
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (text === "➕ Top Up (UPI / QR)") {
      if (!b.topupUpiId && !b.topupQrPhoto) { await sendBotMsg(token, cUid, `⚠️ UPI Top-Up not configured by Admin yet!`, mainKb); return res.status(200).send("OK"); }
      p.state = "WAIT_TOPUP_AMT";
      const cap = `➕ <b>TOP UP GAME WALLET (UPI / QR)</b>\n━━━━━━━━━━━━━━━━━━━━\n🏦 <b>UPI ID:</b> <code>${escHtml(b.topupUpiId || "Scan QR")}</code>\n📉 <b>Min Top-Up:</b> <code>₹${fmtRs(numOrDef(b.minTopupRs, 10))}</code>\n💰 <b>Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n\n📌 <b>STEP 1 OF 2:</b> Pay via QR/UPI & send the exact ₹ Amount paid below:`;
      await Promise.all([savePlayer(botId, cUid, p), b.topupQrPhoto ? sendBotPhoto(token, cUid, b.topupQrPhoto, cap, buildCancelKb(), protectUser) : sendBotMsg(token, cUid, cap, buildCancelKb(), null, protectUser)]);
      return res.status(200).send("OK");
    }

    if (text === "💸 Withdraw ₹") {
      if (!p.upiId) { p.state = "WAIT_USER_UPI"; await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `🏦 <b>Link UPI ID first</b> (e.g. <code>name@ybl</code>):`, buildCancelKb())]); return res.status(200).send("OK"); }
      p.state = "WAIT_WD_AMT";
      await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `💸 <b>WITHDRAW TO <code>${escHtml(p.upiId)}</code></b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code> | Min: ₹${fmtRs(numOrDef(b.minWithdraw, 20))}\n👇 Enter ₹ amount:`, buildCancelKb())]);
      return res.status(200).send("OK");
    }

    if (text === "🏆 Top Leaderboard") {
      const allP = Object.values((await fbRequest(`kumar_cloud/bots/${botId}/playersMap`, "GET")) || {});
      const top = allP.filter((u) => u && numOrDef(u.balance, 0) > 0).sort((a, x) => numOrDef(x.balance, 0) - numOrDef(a.balance, 0)).slice(0, 10);
      let sb = `🏆 <b>TOP 10 RICHEST ARCADE PLAYERS</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (top.length === 0) sb += `<i>No players ranked yet!</i>`;
      else top.forEach((u, i) => { sb += `${i + 1}. <b>${escHtml(u.name)}</b> — 💰 <code>₹${fmtRs(u.balance)}</code> (🏆 ${numOrDef(u.gamesWon, 0)}W)\n`; });
      await sendBotMsg(token, cUid, sb, mainKb, TG_EFFECTS.PARTY, protectUser);
      return res.status(200).send("OK");
    }

    if (text === "📜 My History") {
      let sb = `📜 <b>MY WALLET & GAME HISTORY</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (!p.history || p.history.length === 0) sb += `<i>No records yet.</i>`;
      else p.history.slice(0, 15).forEach((l) => { sb += `• ${escHtml(l)}\n`; });
      await sendBotMsg(token, cUid, sb, mainKb, null, protectUser);
      return res.status(200).send("OK");
    }

    if (text === "🛡️ Device Status") {
      await sendBotMsg(token, cUid, `🛡️ <b>DEVICE STATUS</b>\nStatus: ${p.verified || isOwner ? "✅ <b>VERIFIED</b>" : "⏳ Unverified"}\n📱 Device ID: <code>${escHtml(p.deviceId || "Owner")}</code>`, mainKb, null, protectUser);
      return res.status(200).send("OK");
    }

    // ========================================================================
    // E. OWNER ADMIN PANEL (WITH LIVE GAMES ON/OFF SYNCED TO MINI APP!)
    // ========================================================================
    if (isOwner) {
      if (text === "👑 Admin Panel" || text === "/admin") {
        p.state = "IDLE";
        const freshB = (await loadBotCfg(botId, true)) || b;
        const eg = getEnabledGames(freshB);
        await Promise.all([
          savePlayer(botId, cUid, p),
          sendBotMsg(
            token,
            cUid,
            `👑 <b>MINI-APP GAME BOT ADMIN PANEL</b>\n━━━━━━━━━━━━━━━━━━━━\n` +
              `🏦 <b>UPI:</b> <code>${escHtml(freshB.topupUpiId || "Not Set")}</code> | QR: ${freshB.topupQrPhoto ? "✅" : "❌"}\n` +
              `💵 <b>Bet:</b> ₹${fmtRs(numOrDef(freshB.minBet, 5))}–₹${fmtRs(numOrDef(freshB.maxBet, 5000))} | 🎯 <b>Win Rate:</b> <code>${numOrDef(freshB.winRatePct, 45)}%</code>\n` +
              `🎮 <b>Games ON:</b> <code>${Object.values(eg).filter(Boolean).length} / 5</code>\n` +
              `<i>💡 Tip: You can also toggle Games ON/OFF directly inside the Game Mini App's 👑 Admin tab!</i>`,
            buildAdminKeyboard(freshB),
            TG_EFFECTS.FIRE
          )
        ]);
        return res.status(200).send("OK");
      }

      if (text === "🎮 Games ON / OFF") {
        const freshB = (await loadBotCfg(botId, true)) || b;
        await sendBotMsg(token, cUid, `🎮 <b>TOGGLE MINI-APP GAMES ON / OFF LIVE</b>\nTap any game below to turn it ON or OFF instantly:`, buildGamesToggleKeyboard(freshB));
        return res.status(200).send("OK");
      }

      // Live Individual Game ON/OFF Toggles
      const toggleMap = {
        "✈️ Aviator:": "aviator",
        "💣 Mines 5x5:": "mines",
        "🐔 Chicken Road:": "chicken",
        "🎡 Color Wheel:": "color",
        "🎰 Mega Slots:": "slots"
      };
      for (const [prefix, gKey] of Object.entries(toggleMap)) {
        if (text.startsWith(prefix)) {
          const freshB = (await loadBotCfg(botId, true)) || b;
          const eg = getEnabledGames(freshB);
          eg[gKey] = !eg[gKey];
          freshB.enabledGames = eg;
          await Promise.all([
            saveBotCfg(botId, freshB),
            sendBotMsg(token, cUid, `✅ <b>${prefix.replace(":", "")}</b> is now <b>${eg[gKey] ? "🟢 ON (Live in Mini App)" : "🔴 OFF (Hidden/Locked)"}</b>!`, buildGamesToggleKeyboard(freshB))
          ]);
          return res.status(200).send("OK");
        }
      }

      if (text === "💎 Unlock Premium" || text === "👑 Premium Pro (ACTIVE)") {
        if (isPremiumActive(b)) { await sendBotMsg(token, cUid, `👑 <b>PREMIUM PRO ACTIVE!</b>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY); return res.status(200).send("OK"); }
        p.state = "ADM_PREM_KEY";
        await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `💎 Send Premium Activation Key:`, buildCancelKb())]);
        return res.status(200).send("OK");
      }

      if (text === "💳 Set UPI ID & QR") { p.state = "ADM_SET_UPI"; await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `💳 <b>STEP 1 OF 3: Send UPI ID</b> (e.g. <code>Kumarkor@fam</code>):`, buildCancelKb())]); return res.status(200).send("OK"); }

      if (text === "🧾 Pending Top-Ups") {
        const pend = Object.values((await fbRequest(`kumar_cloud/bots/${botId}/topupRequests`, "GET")) || {}).filter((t) => t?.status === "PENDING");
        if (pend.length === 0) { await sendBotMsg(token, cUid, `✅ No pending Top-Ups!`, buildAdminKeyboard(b)); return res.status(200).send("OK"); }
        await Promise.all(pend.slice(0, 6).map((t) => sendBotMsg(token, cUid, `🧾 <b>TOP-UP (#${t.id})</b>\n👤 ${escHtml(t.userName)} (<code>${t.userId}</code>)\n💰 ₹${fmtRs(t.amount)} | UTR: <code>${escHtml(t.utr)}</code>`, { inline_keyboard: [[{ text: `✅ Approve +₹${fmtRs(t.amount)}`, callback_data: `TOP_OK|${t.id}` }, { text: "❌ Reject", callback_data: `TOP_NO|${t.id}` }]] })));
        return res.status(200).send("OK");
      }

      if (text === "💸 Pending Withdrawals") {
        const pend = Object.values((await fbRequest(`kumar_cloud/bots/${botId}/withdrawals`, "GET")) || {}).filter((w) => w?.status === "PENDING");
        if (pend.length === 0) { await sendBotMsg(token, cUid, `✅ No pending Withdrawals!`, buildAdminKeyboard(b)); return res.status(200).send("OK"); }
        await Promise.all(pend.slice(0, 6).map((w) => sendBotMsg(token, cUid, `💸 <b>WITHDRAW (#${w.id})</b>\n👤 ${escHtml(w.userName)} (<code>${w.userId}</code>)\n💰 ₹${fmtRs(w.amount)} ➔ <code>${escHtml(w.upiId)}</code>`, { inline_keyboard: [[{ text: `✅ Mark Paid`, callback_data: `WD_OK|${w.id}` }, { text: "❌ Reject & Refund", callback_data: `WD_NO|${w.id}` }]] })));
        return res.status(200).send("OK");
      }

      if (text === "📉 Bet Limits & Win Rate") { p.state = "ADM_SET_BET"; await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `📉 Send <code>MIN_BET MAX_BET WIN_RATE%</code> (e.g. <code>5 5000 45</code>):`, buildCancelKb())]); return res.status(200).send("OK"); }
      if (text === "📉 Min/Max Withdraw") { p.state = "ADM_SET_WD"; await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `📉 Send <code>MIN_WD MAX_WD</code> (e.g. <code>20 10000</code>):`, buildCancelKb())]); return res.status(200).send("OK"); }
      if (text === "💰 Add / Cut User ₹") { p.state = "ADM_MOD_BAL"; await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `💰 Send <code>USER_ID AMOUNT</code> (e.g. <code>7335163273 100</code>):`, buildCancelKb())]); return res.status(200).send("OK"); }
      if (text === "🏷️ Set MiniApp Branding") { p.state = "ADM_SET_BRAND"; await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `🏷️ Send new Game Mini App Title (e.g. <code>KUMAR NEON ARCADE</code>):`, buildCancelKb())]); return res.status(200).send("OK"); }
      if (text === "📢 Add Force Channel") { p.state = "ADM_ADD_FJ"; await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `📢 Send <code>@channel</code> OR <code>-100ID https://t.me/+INVITE</code>:`, buildCancelKb())]); return res.status(200).send("OK"); }
      if (text === "🗑️ Clear Force Channels") { b.channels = []; await Promise.all([saveBotCfg(botId, b), sendBotMsg(token, cUid, `🗑️ Force Channels cleared!`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (text.startsWith("🛡️ Anti-Screenshot:")) { b.antiScreenshot = !b.antiScreenshot; await Promise.all([saveBotCfg(botId, b), sendBotMsg(token, cUid, `🛡️ Anti-Screenshot: ${b.antiScreenshot ? "🟢 ON" : "🔴 OFF"}`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (text.startsWith("🛡️ Device Verify:")) { b.deviceVerifyEnabled = b.deviceVerifyEnabled === false ? true : false; await Promise.all([saveBotCfg(botId, b), sendBotMsg(token, cUid, `🛡️ Device Verify Gate: ${b.deviceVerifyEnabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (text.startsWith("🛠️ Maintenance:")) { b.maintenance = !b.maintenance; await Promise.all([saveBotCfg(botId, b), sendBotMsg(token, cUid, `🛠️ Maintenance: ${b.maintenance ? "🔴 ON" : "🟢 OFF"}`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (text === "🚫 Ban / Unban User") { p.state = "ADM_BAN"; await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `🚫 Send Target User ID:`, buildCancelKb())]); return res.status(200).send("OK"); }
      if (text === "📢 Broadcast All") { p.state = "ADM_BCAST"; await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `📢 Send Broadcast Message:`, buildCancelKb())]); return res.status(200).send("OK"); }

      if (text === "📊 Bot Statistics") {
        const [allP, allT, allW] = await Promise.all([
          fbRequest(`kumar_cloud/bots/${botId}/playersMap`, "GET"),
          fbRequest(`kumar_cloud/bots/${botId}/topupRequests`, "GET"),
          fbRequest(`kumar_cloud/bots/${botId}/withdrawals`, "GET")
        ]);
        const tSum = Object.values(allT || {}).filter((x) => x?.status === "APPROVED").reduce((a, x) => a + numOrDef(x.amount, 0), 0);
        const wSum = Object.values(allW || {}).filter((x) => x?.status === "PAID").reduce((a, x) => a + numOrDef(x.amount, 0), 0);
        await sendBotMsg(token, cUid, `📊 <b>STATISTICS</b>\n👥 Players: <code>${Object.keys(allP || {}).length}</code>\n➕ Approved Top-Ups: <code>₹${fmtRs(tSum)}</code>\n📤 Paid Withdrawals: <code>₹${fmtRs(wSum)}</code>`, buildAdminKeyboard(b));
        return res.status(200).send("OK");
      }
    }

    // ========================================================================
    // F. MULTI-STEP WORKFLOWS
    // ========================================================================
    const st = String(p.state || "IDLE").toUpperCase();
    const isLikelyUtr = /^\d{10,16}$/.test(text);
    const hasRecentTopup = numOrDef(p.tmpTopupAmt, 0) > 0 && Date.now() - numOrDef(p.tmpTopupTime, 0) < 15 * 60 * 1000;

    if (st === "WAIT_TOPUP_UTR" || (st === "IDLE" && isLikelyUtr && hasRecentTopup)) {
      if (text.length < 6) { await sendBotMsg(token, cUid, `⚠️ Send valid 12-Digit UTR:`, buildCancelKb()); return res.status(200).send("OK"); }
      const amt = numOrDef(p.tmpTopupAmt, 10);
      p.state = "IDLE"; p.tmpTopupAmt = 0; p.tmpTopupTime = 0;
      const tId = "TOP-" + Math.floor(100000 + Math.random() * 900000);
      const tObj = { id: tId, userId: cUid, userName: cName, username: cUname, amount: amt, utr: text, status: "PENDING", createdAt: formatIstShort(Date.now()) };
      addHistory(p, `⏳ Top-Up Submitted (#${tId}): ₹${fmtRs(amt)}`);
      await Promise.all([
        savePlayer(botId, cUid, p),
        fbRequest(`kumar_cloud/bots/${botId}/topupRequests/${tId}`, "PUT", tObj),
        sendBotMsg(token, cUid, `✅ <b>TOP-UP SUBMITTED (#${tId})!</b>\n💰 ₹${fmtRs(amt)} | UTR: <code>${escHtml(text)}</code>`, mainKb),
        sendBotMsg(token, ownerId, `➕ <b>NEW UPI TOP-UP (#${tId})</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💰 ₹${fmtRs(amt)} | UTR: <code>${escHtml(text)}</code>`, { inline_keyboard: [[{ text: `✅ Approve +₹${fmtRs(amt)}`, callback_data: `TOP_OK|${tId}` }, { text: "❌ Reject", callback_data: `TOP_NO|${tId}` }]] }, TG_EFFECTS.FIRE)
      ]);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_TOPUP_AMT") {
      const amt = parseFloat(text);
      const minT = numOrDef(b.minTopupRs, 10);
      if (isNaN(amt) || amt < minT) { await sendBotMsg(token, cUid, `⚠️ Min Top-Up is ₹${fmtRs(minT)}:`, buildCancelKb()); return res.status(200).send("OK"); }
      p.tmpTopupAmt = amt; p.tmpTopupTime = Date.now(); p.state = "WAIT_TOPUP_UTR";
      await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `🧾 <b>STEP 2 OF 2: Send 12-Digit UTR</b> (Paid ₹${fmtRs(amt)}):`, buildCancelKb())]);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_USER_UPI") {
      if (!text.includes("@")) { await sendBotMsg(token, cUid, `⚠️ Invalid UPI ID!`, buildCancelKb()); return res.status(200).send("OK"); }
      p.upiId = text.trim(); p.state = "IDLE";
      await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `✅ UPI Saved: <code>${escHtml(p.upiId)}</code>`, mainKb)]);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_WD_AMT") {
      const amt = parseFloat(text);
      const minW = numOrDef(b.minWithdraw, 20);
      const maxW = numOrDef(b.maxWithdraw, 10000);
      if (isNaN(amt) || amt < minW || amt > maxW || amt > p.balance) { await sendBotMsg(token, cUid, `❌ Invalid amount or low balance!`, buildCancelKb()); return res.status(200).send("OK"); }
      p.balance = Number((p.balance - amt).toFixed(2)); p.state = "IDLE";
      const wId = "WD-" + Math.floor(100000 + Math.random() * 900000);
      const wObj = { id: wId, userId: cUid, userName: cName, username: cUname, upiId: p.upiId, amount: amt, status: "PENDING", createdAt: formatIstShort(Date.now()) };
      addHistory(p, `⏳ UPI Withdraw (#${wId}): -₹${fmtRs(amt)}`);
      await Promise.all([
        savePlayer(botId, cUid, p),
        fbRequest(`kumar_cloud/bots/${botId}/withdrawals/${wId}`, "PUT", wObj),
        sendBotMsg(token, cUid, `✅ <b>WITHDRAW SUBMITTED (#${wId})!</b>\n💰 ₹${fmtRs(amt)} ➔ <code>${escHtml(p.upiId)}</code>`, mainKb),
        sendBotMsg(token, ownerId, `💸 <b>NEW WITHDRAW (#${wId})</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💰 ₹${fmtRs(amt)} ➔ <code>${escHtml(p.upiId)}</code>`, { inline_keyboard: [[{ text: `✅ Mark Paid`, callback_data: `WD_OK|${wId}` }, { text: "❌ Reject & Refund", callback_data: `WD_NO|${wId}` }]] }, TG_EFFECTS.FIRE)
      ]);
      return res.status(200).send("OK");
    }

    if (isOwner) {
      if (st === "ADM_PREM_KEY") {
        p.state = "IDLE";
        if (text === MASTER_PREMIUM_KEY || text === "252010") { b.isPremium = true; b.premiumExpiresAt = 0; await Promise.all([saveBotCfg(botId, b), savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `👑 <b>PREMIUM UNLOCKED!</b>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)]); }
        else await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `❌ Invalid Key!`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }
      if (st === "ADM_SET_UPI") { b.topupUpiId = text.trim(); p.state = "ADM_SET_QR"; await Promise.all([saveBotCfg(botId, b), savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `📸 <b>STEP 2 OF 3: Send QR Photo</b> (or URL / <code>SKIP</code> / <code>REMOVE</code>):`, buildCancelKb())]); return res.status(200).send("OK"); }
      if (st === "ADM_SET_QR") {
        if (incomingPhotoId) b.topupQrPhoto = incomingPhotoId;
        else if (text.toUpperCase() === "REMOVE") b.topupQrPhoto = "";
        else if (text.toUpperCase() !== "SKIP") b.topupQrPhoto = text.trim();
        p.state = "ADM_SET_MIN_TOPUP";
        await Promise.all([saveBotCfg(botId, b), savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `📉 <b>STEP 3 OF 3: Send Min Top-Up ₹:</b>`, buildCancelKb())]);
        return res.status(200).send("OK");
      }
      if (st === "ADM_SET_MIN_TOPUP") { b.minTopupRs = Math.max(1, parseFloat(text) || 10); p.state = "IDLE"; await Promise.all([saveBotCfg(botId, b), savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `✅ UPI, QR & Min Top-Up Saved!`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)]); return res.status(200).send("OK"); }
      if (st === "ADM_SET_BET") {
        const pts = text.split(/\s+/); p.state = "IDLE";
        if (pts.length >= 2) { b.minBet = Math.max(1, parseFloat(pts[0]) || 5); b.maxBet = Math.max(b.minBet, parseFloat(pts[1]) || 5000); if (pts[2]) b.winRatePct = Math.min(75, Math.max(15, parseFloat(pts[2]) || 45)); }
        await Promise.all([saveBotCfg(botId, b), savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `✅ Bet: ₹${fmtRs(b.minBet)}–₹${fmtRs(b.maxBet)} | Win Rate: ${b.winRatePct}%`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }
      if (st === "ADM_SET_WD") {
        const pts = text.split(/\s+/); p.state = "IDLE";
        if (pts.length >= 2) { b.minWithdraw = Math.max(1, parseFloat(pts[0]) || 20); b.maxWithdraw = Math.max(b.minWithdraw, parseFloat(pts[1]) || 10000); }
        await Promise.all([saveBotCfg(botId, b), savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `✅ Withdraw Limits Saved!`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }
      if (st === "ADM_MOD_BAL") {
        const pts = text.split(/\s+/); p.state = "IDLE";
        if (pts.length >= 2) {
          const tId = pts[0].replace(/\D/g, ""); const d = parseFloat(pts[1]) || 0;
          const tp = initPlayer(await loadPlayer(botId, tId), tId, "Player " + tId, "");
          tp.balance = Math.max(0, Number((tp.balance + d).toFixed(2)));
          addHistory(tp, `👑 Admin: ${d >= 0 ? "+" : ""}₹${fmtRs(d)}`);
          await Promise.all([savePlayer(botId, tId, tp), savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `✅ Updated <code>${tId}</code> to ₹${fmtRs(tp.balance)}`, buildAdminKeyboard(b)), sendBotMsg(token, tId, `💰 <b>Admin Updated Balance:</b> <code>₹${fmtRs(tp.balance)}</code>`)]);
          return res.status(200).send("OK");
        }
        await savePlayer(botId, cUid, p); return res.status(200).send("OK");
      }
      if (st === "ADM_SET_BRAND") { p.state = "IDLE"; b.brandTitle = text.slice(0, 32) || "NEON ARCADE PRO"; await Promise.all([saveBotCfg(botId, b), savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `✅ Mini App Title: <b>${escHtml(b.brandTitle)}</b>`, buildAdminKeyboard(b))]); return res.status(200).send("OK"); }
      if (st === "ADM_ADD_FJ") {
        p.state = "IDLE"; const pts = text.split(/\s+/); const chs = toArr(b.channels);
        if (pts.length >= 2 && pts[0].startsWith("-100")) chs.push({ chatId: pts[0], link: pts[1], title: "🔒 Join Private Channel" });
        else { let ch = pts[0].trim(); if (!ch.startsWith("@")) ch = "@" + ch.replace("https://t.me/", "").replace("/", ""); chs.push({ chatId: ch, link: "https://t.me/" + ch.replace("@", ""), title: "📢 Join " + ch }); }
        b.channels = chs;
        await Promise.all([saveBotCfg(botId, b), savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `✅ Force Channel Added!`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }
      if (st === "ADM_BAN") {
        const tId = text.replace(/\D/g, ""); p.state = "IDLE";
        if (tId) {
          const tp = initPlayer(await loadPlayer(botId, tId), tId, "Player " + tId, "");
          tp.banned = !tp.banned;
          await Promise.all([savePlayer(botId, tId, tp), savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `✅ User <code>${tId}</code>: ${tp.banned ? "🚫 BANNED" : "🟢 UNBANNED"}`, buildAdminKeyboard(b))]);
          return res.status(200).send("OK");
        }
        await savePlayer(botId, cUid, p); return res.status(200).send("OK");
      }
      if (st === "ADM_BCAST") {
        p.state = "IDLE";
        const ids = Object.keys((await fbRequest(`kumar_cloud/bots/${botId}/playersMap`, "GET")) || {});
        for (let i = 0; i < ids.length; i += 15) {
          await Promise.all(ids.slice(i, i + 15).map((id) => sendBotMsg(token, id, `📢 <b>ANNOUNCEMENT</b>\n━━━━━━━━━━━━━━━━━━━━\n${text}`)));
        }
        await Promise.all([savePlayer(botId, cUid, p), sendBotMsg(token, cUid, `✅ Broadcast delivered to ${ids.length} users!`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)]);
        return res.status(200).send("OK");
      }
    }

    await sendBotMsg(token, cUid, `🎮 <b>Tap '🎮 Open Neon Game Mini App' below to play!</b>`, mainKb, null, protectUser);
  } catch (err) {}

  return res.status(200).send("OK");
}