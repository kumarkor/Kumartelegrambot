// ============================================================================
// 👑 FILE: api/bot2.js — 24/7 ULTIMATE PREMIUM EXCHANGE & DIGITAL STORE OS 👑
// Endpoint: https://kumartelegrambot.vercel.app/api/bot2
// Cron URL: https://kumartelegrambot.vercel.app/api/bot2?cron=1
//
// ALL 16+ PRO MODULES INCLUDED (0% FORGOTTEN • FIREBASE-SAFE):
// - UPI & QR Code Top-Up System (Submit Amount + UTR -> Admin Approve/Reject)
// - #50 Inline Search & Guest Mode (`inline_query` live rates & store search)
// - #47 AI Auto-Support Assistant (Admin Gemini API Key + gemini-3.5-flash-lite)
// - #44 Unlimited Force-Join Channels (Public @username & Private -100... Links)
// - #42 Scheduled Broadcasts (IST Time Scheduler + `?cron=1` Auto-Dispatcher)
// - #41 Photo / Video + Inline URL Button Broadcast
// - #40 1-Click Cloud Backup & Export (Sends full .json document via Telegram)
// - #35 Anti-Spam & Flood Limiter (Auto temporary mute on rapid spam)
// - #31 Anti-Screenshot & Anti-Forward Lock (`protect_content: true`)
// - #28 Automatic Purchase Cashback (Admin sets Cashback % -> Auto-credited)
// - #17 Bulk Quantity Buy Selector (1, 2, 3, 5, 10 or Custom Qty -> Multi-Code)
// - #14 Smart Duplicate Redeem Code Blocker (Retryable on Reject; Permanent on Block)
// - #11 Unlimited Products & Categories (Browse Category -> Product -> Bulk Buy)
// - #8  Telegram Message Effects Selector (Party / Fire / Heart / Like / OFF)
// - #7  Unlimited Custom Commands (Trigger -> HTML Text + Optional Photo/Video)
// - #3  Custom Menu Layout Editor (1, 2, or 3 Columns per Row)
// - #2  Custom Menu Button Names (Rename any main menu button live)
// ============================================================================

const PRIMARY_FIREBASE_URL = "https://kumarkorapp-default-rtdb.asia-southeast1.firebasedatabase.app";
const MIRROR_FIREBASE_URL = "https://kurmuryatelegrambot-default-rtdb.firebaseio.com";
const VERIFY_WEB_BASE = "https://verification-sigma-flax.vercel.app/";
const VERIFY_API_BASE = "https://verification-sigma-flax.vercel.app/api/verify";
const MASTER_ADMIN = "7335163273";
const MASTER_PREMIUM_KEY = "KUMARPRO252010";
const BOT_TYPE_TAG = "GIFT_CARD_SELL";

const TG_EFFECTS = {
  PARTY: "5046509860389126442",
  FIRE: "5104841245755180586",
  HEART: "5159385139981059251",
  LIKE: "5107584321108051014"
};

const EDITABLE_COMMAND_KEYS = {
  welcome: "Welcome (/start)",
  sell: "Sell Gift Card",
  shop: "Buy Products / Store",
  balance: "My Balance",
  topup: "Top Up (UPI & QR)",
  withdraw: "Withdraw",
  payment: "Payment Message",
  orderSuccess: "Order Success Message",
  promo: "Promo / Redeem",
  support: "Help / Support"
};

const DEFAULT_MENU_LABELS = {
  sell: "💳 Sell Gift Card",
  shop: "🛒 Buy Products",
  balance: "💰 My Balance",
  topup: "➕ Top Up",
  withdraw: "💸 Withdraw",
  rates: "📊 Live Card Rates",
  history: "📜 My History",
  promo: "🎟️ Promo Code",
  daily: "🎁 Daily Bonus",
  refer: "👥 Refer & Earn",
  verify: "🛡️ Verify Device",
  support: "🆘 Help / Support"
};

// ============================================================================
// 1. CORE UTILITIES, IST TIME PARSER & SAFE KEYS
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

function sanitizeFirebaseKey(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "_");
}

function normalizeRedeemCode(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}

function getIstNowDate() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000);
}

function formatIstShortTime(epochMs) {
  const istDate = new Date(Number(epochMs || Date.now()) + 5.5 * 60 * 60 * 1000);
  let hrs = istDate.getUTCHours();
  const mins = String(istDate.getUTCMinutes()).padStart(2, "0");
  const ampm = hrs >= 12 ? "PM" : "AM";
  hrs = hrs % 12;
  if (hrs === 0) hrs = 12;
  return `${String(hrs).padStart(2, "0")}:${mins} ${ampm} IST`;
}

function parseIstTimeToEpoch(rawInput) {
  const str = String(rawInput || "").trim().toLowerCase();
  if (!str || str === "now" || str.includes("instant") || str.includes("immediately")) {
    return { ok: true, epochMs: 0, label: "Instant (NOW)" };
  }
  const m = str.match(/^(\d{1,2})(?:[:.](\d{1,2}))?\s*(am|pm)?$/i);
  if (!m) {
    return { ok: false, error: "Invalid time format! Example: 8.30 pm or 21:00" };
  }
  let hours = parseInt(m[1], 10);
  const minutes = m[2] !== undefined ? parseInt(m[2], 10) : 0;
  const mer = m[3] ? m[3].toLowerCase() : "";
  if (minutes < 0 || minutes > 59 || hours < 0 || hours > 23) {
    return { ok: false, error: "Invalid hours/minutes! Example: 9.00 pm" };
  }
  if (mer === "pm" && hours < 12) hours += 12;
  if (mer === "am" && hours === 12) hours = 0;

  const istNow = getIstNowDate();
  const targetIstUtc = Date.UTC(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth(),
    istNow.getUTCDate(),
    hours,
    minutes,
    0,
    0
  );
  let targetEpoch = targetIstUtc - 5.5 * 60 * 60 * 1000;
  if (targetEpoch < Date.now() - 60 * 1000) {
    targetEpoch += 24 * 60 * 60 * 1000;
  }
  return { ok: true, epochMs: targetEpoch, label: formatIstShortTime(targetEpoch) };
}

function addHistory(p, entry) {
  if (!Array.isArray(p.history)) p.history = [];
  p.history.unshift(`[${formatIstShortTime(Date.now())}] ${entry}`);
  if (p.history.length > 25) p.history = p.history.slice(0, 25);
}

function isBotOwner(b, uid) {
  const sUid = String(uid);
  const owner = String(b.owner || b.adminId || MASTER_ADMIN);
  return sUid === owner || sUid === MASTER_ADMIN;
}

function isPremiumActive(b) {
  if (!b || !b.isPremium) return false;
  if (b.premiumExpiresAt && Number(b.premiumExpiresAt) > 0) {
    return Date.now() < Number(b.premiumExpiresAt);
  }
  return true;
}

function getActiveEffectId(b, fallbackKey = "PARTY") {
  const pref = String(b.defaultEffect || fallbackKey).toUpperCase();
  if (pref === "OFF" || pref === "NONE") return null;
  return TG_EFFECTS[pref] || TG_EFFECTS[fallbackKey] || null;
}

function getMenuLabels(b) {
  return { ...DEFAULT_MENU_LABELS, ...(b.menuLabels || {}) };
}

function isMenuAction(text, b, key) {
  const labels = getMenuLabels(b);
  return text === labels[key] || text === DEFAULT_MENU_LABELS[key];
}

function getCardList(b) {
  if (!b || !b.cardList) return [];
  if (Array.isArray(b.cardList)) return b.cardList.filter(Boolean);
  if (typeof b.cardList === "object") return Object.values(b.cardList).filter(Boolean);
  return [];
}

function getCategoryList(b) {
  if (!b || !b.categories) return [];
  if (Array.isArray(b.categories)) return b.categories.filter(Boolean);
  if (typeof b.categories === "object") return Object.values(b.categories).filter(Boolean);
  return [];
}

function getProductList(b) {
  if (!b || !b.products) return [];
  if (Array.isArray(b.products)) return b.products.filter(Boolean);
  if (typeof b.products === "object") return Object.values(b.products).filter(Boolean);
  return [];
}

function getProductStockCount(prod) {
  if (!prod) return 0;
  if (Array.isArray(prod.stockItems) && prod.stockItems.length > 0) {
    return prod.stockItems.length;
  }
  return Math.max(0, parseInt(prod.stockCount || 0, 10));
}

function getNotifySettings(b) {
  const n = b.notifications || {};
  return {
    adminMaster: n.adminMaster !== false,
    welcome: n.welcome !== false,
    purchase: n.purchase !== false,
    payment: n.payment !== false,
    redeem: n.redeem !== false,
    logChannel: String(n.logChannel || "")
  };
}

function calcPayoutAmount(faceValue, ratePct) {
  return Number(((Number(faceValue) * Number(ratePct)) / 100).toFixed(2));
}

function applyTemplateTags(tpl, vars = {}) {
  let out = String(tpl || "");
  for (const [k, v] of Object.entries(vars)) {
    const regex = new RegExp(`\\{${k}\\}`, "gi");
    out = out.replace(regex, String(v ?? ""));
  }
  return out;
}

// ============================================================================
// 2. 1-USER 1-DEVICE PRIVATE MINI-APP VERIFICATION (`web_app`)
// ============================================================================
function getVerificationMiniAppUrl(userId, botUsername) {
  const cleanBot = String(botUsername || "Kumar_api_bot").replace(/^@/, "").trim();
  return `${VERIFY_WEB_BASE}?userid=${encodeURIComponent(String(userId))}&bot=${encodeURIComponent(cleanBot)}`;
}

function buildPrivateMiniAppVerifyKeyboard(userId, botUsername) {
  const url = getVerificationMiniAppUrl(userId, botUsername);
  return {
    inline_keyboard: [
      [{ text: "🛡️ Open Device Verification Mini App", web_app: { url } }],
      [{ text: "✅ I Have Verified — Unlock Bot", callback_data: "VERIFY_CHECK_ME" }],
      [{ text: "👀 Guest Mode Preview (Rates & Store)", callback_data: "GUEST_PREVIEW" }]
    ]
  };
}

async function checkUserDeviceVerification(userId, botUsername) {
  try {
    const cleanBot = String(botUsername || "Kumar_api_bot").replace(/^@/, "").trim();
    const apiUrl = `${VERIFY_API_BASE}?userid=${encodeURIComponent(String(userId))}&bot=${encodeURIComponent(cleanBot)}`;
    const res = await fetch(apiUrl, { method: "GET", headers: { Accept: "application/json" } });
    const data = await res.json();

    if (
      res.status === 403 ||
      data.code === 403 ||
      data.banned === true ||
      data.status === "banned" ||
      String(data.access || "").includes("DENIED")
    ) {
      return {
        allowed: false,
        banned: true,
        verified: false,
        deviceId: data.deviceId || "DEV-BANNED",
        firstUserId: data.first_userid || "",
        reason: data.reason || "MULTIPLE_ACCOUNTS_SAME_DEVICE"
      };
    }

    if (
      data.ok === true &&
      (data.verified === true || data.status === "verified" || data.status === "already_verified")
    ) {
      return {
        allowed: true,
        banned: false,
        verified: true,
        status: data.status || "verified",
        deviceId: data.deviceId || "DEV-VERIFIED"
      };
    }

    return { allowed: false, banned: false, verified: false, deviceId: "" };
  } catch (e) {
    return { allowed: false, banned: false, verified: false, deviceId: "" };
  }
}

// ============================================================================
// 3. AI AUTO-SUPPORT ASSISTANT ENGINE (GEMINI 3.5 FLASH-LITE / CUSTOM MODEL)
// ============================================================================
async function askAiSupportAssistant(b, userQuestion, userName) {
  const ai = b.aiSupport || {};
  if (!ai.enabled || !ai.apiKey) return null;

  const model = String(ai.model || "gemini-3.5-flash-lite").trim();
  const cardsSummary = getCardList(b)
    .map((c) => `${c.name}: ${c.rate}% (Min ₹${c.min}, Max ₹${c.max})`)
    .join("; ");
  const prodsSummary = getProductList(b)
    .map((pr) => `${pr.name}: ₹${pr.price} (Stock: ${getProductStockCount(pr)})`)
    .join("; ");

  const sysPrompt =
    (ai.systemPrompt ||
      `You are a friendly, helpful AI Support Assistant for Telegram Bot @${b.username || "StoreBot"}. Answer clearly and concisely in the user's language (English/Hindi/Marathi). Never ask for passwords or sensitive personal IDs.`) +
    `\n\nLIVE BOT INFO:\n` +
    `- Gift Card Buying Rates: ${cardsSummary || "None configured yet"}\n` +
    `- Store Products: ${prodsSummary || "None configured yet"}\n` +
    `- Min/Max Withdraw: ₹${numOrDef(b.minWithdraw, 10)} to ₹${numOrDef(b.maxWithdraw, 10000)}\n` +
    `- Purchase Cashback: ${numOrDef(b.cashbackPct, 0)}%\n` +
    `- Top-Up UPI Available: ${b.topupUpiId ? "Yes (" + b.topupUpiId + ")" : "Ask Admin"}\n` +
    `- User Name: ${userName}`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(ai.apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: sysPrompt }] },
        contents: [{ role: "user", parts: [{ text: String(userQuestion || "") }] }],
        generationConfig: { maxOutputTokens: 400, temperature: 0.5 }
      })
    });
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return reply ? String(reply).trim() : null;
  } catch (e) {
    return null;
  }
}

// ============================================================================
// 4. FIREBASE REALTIME DATABASE LAYER (100% SAFE KEYS)
// ============================================================================
async function fbRequest(baseUrl, path, method = "GET", data = null) {
  try {
    const cleanPath = String(path).replace(/^\/+|\/+$/g, "");
    const opts = { method, headers: { "Content-Type": "application/json" } };
    if (data !== null && method !== "GET" && method !== "DELETE") {
      opts.body = JSON.stringify(data);
    }
    const res = await fetch(`${baseUrl}/${cleanPath}.json`, opts);
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function loadBotNodeFromCloud(botId) {
  let node = await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${botId}`, "GET");
  if (node && (node.botConfig || node.token)) {
    return { dbUrl: PRIMARY_FIREBASE_URL, basePath: `kumar_cloud/bots/${botId}`, node };
  }
  node = await fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${botId}`, "GET");
  if (node && (node.botConfig || node.token)) {
    return { dbUrl: MIRROR_FIREBASE_URL, basePath: `kumar_cloud/bots/${botId}`, node };
  }
  return null;
}

async function savePlayerState(dbUrl, basePath, uid, pObj) {
  await fbRequest(dbUrl, `${basePath}/playersMap/${uid}`, "PUT", pObj);
}

async function saveBotConfig(dbUrl, basePath, cfg) {
  if (cfg && cfg.cardRates) delete cfg.cardRates;
  await fbRequest(dbUrl, `${basePath}/botConfig`, "PUT", cfg);
}

// ============================================================================
// 5. TELEGRAM API HELPERS (ANTI-SCREENSHOT, PHOTO, VIDEO, DOCUMENT BACKUP)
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

async function sendBotMsg(token, chatId, htmlText, replyMarkup = null, effectId = null, protectContent = false) {
  if (!token || !chatId) return { ok: false };
  const payload = {
    chat_id: String(chatId),
    text: htmlText,
    parse_mode: "HTML",
    disable_web_page_preview: true
  };
  if (protectContent) payload.protect_content = true;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  if (effectId) payload.message_effect_id = effectId;

  const res = await tgPost(token, "sendMessage", payload);
  if ((!res || !res.ok) && effectId) {
    delete payload.message_effect_id;
    return await tgPost(token, "sendMessage", payload);
  }
  return res;
}

async function sendBotPhoto(token, chatId, photoIdOrUrl, captionHtml, replyMarkup = null, effectId = null, protectContent = false) {
  if (!token || !chatId) return { ok: false };
  if (!photoIdOrUrl || String(captionHtml || "").length > 1000) {
    return await sendBotMsg(token, chatId, captionHtml, replyMarkup, effectId, protectContent);
  }
  const payload = {
    chat_id: String(chatId),
    photo: String(photoIdOrUrl),
    caption: captionHtml || "",
    parse_mode: "HTML"
  };
  if (protectContent) payload.protect_content = true;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  if (effectId) payload.message_effect_id = effectId;

  const res = await tgPost(token, "sendPhoto", payload);
  if (!res || !res.ok) {
    delete payload.message_effect_id;
    const retry = await tgPost(token, "sendPhoto", payload);
    if (!retry || !retry.ok) {
      return await sendBotMsg(token, chatId, captionHtml, replyMarkup, effectId, protectContent);
    }
    return retry;
  }
  return res;
}

async function sendBotVideo(token, chatId, videoIdOrUrl, captionHtml, replyMarkup = null, effectId = null, protectContent = false) {
  if (!token || !chatId) return { ok: false };
  if (!videoIdOrUrl) {
    return await sendBotMsg(token, chatId, captionHtml, replyMarkup, effectId, protectContent);
  }
  const payload = {
    chat_id: String(chatId),
    video: String(videoIdOrUrl),
    caption: captionHtml || "",
    parse_mode: "HTML"
  };
  if (protectContent) payload.protect_content = true;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  if (effectId) payload.message_effect_id = effectId;

  const res = await tgPost(token, "sendVideo", payload);
  if (!res || !res.ok) {
    delete payload.message_effect_id;
    return await tgPost(token, "sendVideo", payload);
  }
  return res;
}

/**
 * #40: 1-Click Cloud Backup & Export (Sends downloadable JSON document to Admin)
 */
async function sendJsonBackupDocument(token, chatId, filename, jsonObject, captionText) {
  try {
    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("caption", captionText || "💾 Cloud Backup Export");
    form.append("parse_mode", "HTML");
    const blob = new Blob([JSON.stringify(jsonObject, null, 2)], { type: "application/json" });
    form.append("document", blob, filename);

    const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
      method: "POST",
      body: form
    });
    return await res.json();
  } catch (e) {
    return { ok: false, description: e.message };
  }
}

async function sendCustomCommandScreen(token, chatId, b, screenKey, defaultHtml, vars, replyMarkup, effectId, isOwnerUser) {
  const protect = Boolean(b.antiScreenshot) && !isOwnerUser;
  const customCmds = b.customCommands || {};
  const entry = customCmds[screenKey] || {};
  const finalText = entry.text ? applyTemplateTags(entry.text, vars) : applyTemplateTags(defaultHtml, vars);
  const photo = entry.photo || "";
  const video = entry.video || "";
  const eff = effectId !== undefined ? effectId : getActiveEffectId(b, "PARTY");

  if (video) {
    return await sendBotVideo(token, chatId, video, finalText, replyMarkup, eff, protect);
  }
  if (photo) {
    return await sendBotPhoto(token, chatId, photo, finalText, replyMarkup, eff, protect);
  }
  return await sendBotMsg(token, chatId, finalText, replyMarkup, eff, protect);
}

async function dispatchBotNotification(token, b, ownerId, typeKey, htmlText, inlineKb = null) {
  const n = getNotifySettings(b);
  if (!n.adminMaster) return;
  if (typeKey === "welcome" && !n.welcome) return;
  if (typeKey === "purchase" && !n.purchase) return;
  if (typeKey === "payment" && !n.payment) return;
  if (typeKey === "redeem" && !n.redeem) return;

  await sendBotMsg(token, ownerId, htmlText, inlineKb, getActiveEffectId(b, "FIRE"), false);
  if (n.logChannel && String(n.logChannel) !== String(ownerId)) {
    await sendBotMsg(token, n.logChannel, htmlText, null, null, false);
  }
}

async function editBotMsg(token, chatId, msgId, htmlText, replyMarkup = null) {
  if (!token || !chatId || !msgId) return { ok: false };
  const payload = {
    chat_id: String(chatId),
    message_id: Number(msgId),
    text: htmlText,
    parse_mode: "HTML",
    disable_web_page_preview: true
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return await tgPost(token, "editMessageText", payload);
}

async function answerCb(token, cbId, text, showAlert = false) {
  if (!token || !cbId) return;
  return await tgPost(token, "answerCallbackQuery", {
    callback_query_id: String(cbId),
    text: text || "Done",
    show_alert: Boolean(showAlert)
  });
}

// ============================================================================
// 6. #41 & #42: BROADCAST ENGINE (PHOTO / VIDEO + URL BUTTON + SCHEDULED)
// ============================================================================
async function executeBroadcastPayload(token, b, playersMap, bObj) {
  const ids = Object.keys(playersMap || {});
  const captionHtml = `📢 <b>OFFICIAL ANNOUNCEMENT</b>\n━━━━━━━━━━━━━━━━━━━━\n${bObj.text || ""}`;
  const markup =
    bObj.btnText && bObj.btnUrl
      ? { inline_keyboard: [[{ text: bObj.btnText, url: bObj.btnUrl }]] }
      : null;
  const protect = Boolean(b.antiScreenshot);

  let sent = 0;
  for (const uId of ids) {
    if (bObj.videoId) {
      await sendBotVideo(token, uId, bObj.videoId, captionHtml, markup, null, protect);
    } else if (bObj.photoId) {
      await sendBotPhoto(token, uId, bObj.photoId, captionHtml, markup, null, protect);
    } else {
      await sendBotMsg(token, uId, captionHtml, markup, null, protect);
    }
    sent++;
  }
  return sent;
}

async function checkAndRunScheduledBroadcasts(dbUrl, basePath, token, b, node) {
  const scheds = node.scheduledBroadcasts || {};
  const now = Date.now();
  let ranCount = 0;

  for (const sId of Object.keys(scheds)) {
    const item = scheds[sId];
    if (!item || item.status !== "SCHEDULED") continue;
    if (now >= numOrDef(item.sendAtEpoch, 0)) {
      item.status = "SENT";
      item.sentAt = formatIstShortTime(now);
      await fbRequest(dbUrl, `${basePath}/scheduledBroadcasts/${sId}`, "PUT", item);
      const sent = await executeBroadcastPayload(token, b, node.playersMap || {}, item);
      ranCount++;
      if (b.owner) {
        await sendBotMsg(
          token,
          b.owner,
          `✅ <b>SCHEDULED BROADCAST DELIVERED (#${sId})!</b>\n👥 Reached: <code>${sent} Users</code>`,
          null,
          getActiveEffectId(b, "PARTY"),
          false
        );
      }
    }
  }
  return ranCount;
}

async function runGlobalScheduledBroadcastCron() {
  let totalRan = 0;
  const allBots = (await fbRequest(PRIMARY_FIREBASE_URL, "kumar_cloud/bots", "GET")) || {};
  for (const bId of Object.keys(allBots)) {
    const node = allBots[bId];
    if (!node || !node.botConfig || !node.botConfig.token) continue;
    totalRan += await checkAndRunScheduledBroadcasts(
      PRIMARY_FIREBASE_URL,
      `kumar_cloud/bots/${bId}`,
      node.botConfig.token,
      node.botConfig,
      node
    );
  }
  return totalRan;
}

// ============================================================================
// 7. #50: INLINE SEARCH & GUEST MODE ENGINE (`inline_query`)
// ============================================================================
async function handleInlineSearchQuery(token, b, inlineQuery) {
  const qId = inlineQuery.id;
  const query = String(inlineQuery.query || "").trim().toLowerCase();
  const botUname = String(b.username || "Bot").replace(/^@/, "");

  const results = [];
  const cards = getCardList(b);
  const prods = getProductList(b);

  // 1. Search Gift Cards
  for (let i = 0; i < cards.length && results.length < 20; i++) {
    const c = cards[i];
    if (!query || c.name.toLowerCase().includes(query) || "card".includes(query) || "rate".includes(query)) {
      results.push({
        type: "article",
        id: `card_${i}_${Date.now()}`,
        title: `💳 Sell ${c.name} — ${c.rate}% Payout`,
        description: `Min ₹${fmtRs(c.min)} | Max ₹${fmtRs(c.max)} • Instant Wallet Credit`,
        input_message_content: {
          message_text:
            `💳 <b>${escHtml(c.name)} — LIVE BUYING RATE</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `📊 <b>Payout Rate:</b> <code>${c.rate}%</code> (₹100 ➔ ₹${c.rate})\n` +
            `📉 <b>Limits:</b> <code>₹${fmtRs(c.min)} – ₹${fmtRs(c.max)}</code>\n` +
            `🤖 <b>Sell via:</b> @${escHtml(botUname)}`,
          parse_mode: "HTML"
        },
        reply_markup: {
          inline_keyboard: [[{ text: `💳 Sell on @${botUname}`, url: `https://t.me/${botUname}?start=sell` }]]
        }
      });
    }
  }

  // 2. Search Store Products
  for (let j = 0; j < prods.length && results.length < 40; j++) {
    const pr = prods[j];
    if (
      !query ||
      pr.name.toLowerCase().includes(query) ||
      String(pr.category || "").toLowerCase().includes(query) ||
      "buy".includes(query) ||
      "product".includes(query)
    ) {
      const stk = getProductStockCount(pr);
      results.push({
        type: "article",
        id: `prod_${j}_${Date.now()}`,
        title: `🛍️ ${pr.name} — ₹${fmtRs(pr.price)}`,
        description: `${pr.category || "General"} • ${stk > 0 ? stk + " In Stock 🟢" : "Out of Stock 🔴"}`,
        input_message_content: {
          message_text:
            `🛍️ <b>${escHtml(pr.name)}</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `📂 <b>Category:</b> ${escHtml(pr.category || "General")}\n` +
            `💲 <b>Price:</b> <code>₹${fmtRs(pr.price)}</code>\n` +
            `📦 <b>Stock:</b> <code>${stk > 0 ? stk + " Available" : "Out of Stock"}</code>\n` +
            `📝 ${escHtml(pr.description || "Instant automated delivery!")}`,
          parse_mode: "HTML"
        },
        reply_markup: {
          inline_keyboard: [[{ text: `🛒 Buy on @${botUname}`, url: `https://t.me/${botUname}?start=shop` }]]
        }
      });
    }
  }

  if (results.length === 0) {
    results.push({
      type: "article",
      id: "empty_res",
      title: `🔍 Open @${botUname}`,
      description: "Browse all live Gift Card rates & Digital Store products",
      input_message_content: {
        message_text: `👑 <b>Check out @${escHtml(botUname)} for instant Gift Card Exchange & Digital Store!</b>`,
        parse_mode: "HTML"
      },
      reply_markup: {
        inline_keyboard: [[{ text: `🚀 Open @${botUname}`, url: `https://t.me/${botUname}` }]]
      }
    });
  }

  await tgPost(token, "answerInlineQuery", {
    inline_query_id: qId,
    results: results.slice(0, 45),
    cache_time: 10
  });
}

// ============================================================================
// 8. #44: UNLIMITED LIVE FORCE-JOIN CHANNEL VERIFIER
// ============================================================================
async function verifyForceJoinLive(token, b, uid) {
  if (isBotOwner(b, uid)) return true;
  const chs = Array.isArray(b.channels) ? b.channels : [];
  if (chs.length === 0) return true;

  const missing = [];
  for (let i = 0; i < chs.length; i++) {
    const ch = chs[i];
    if (!ch || !ch.chatId) continue;
    try {
      const res = await tgPost(token, "getChatMember", {
        chat_id: String(ch.chatId),
        user_id: Number(uid)
      });
      if (res && res.ok && res.result) {
        const st = res.result.status || "left";
        const ok =
          st === "creator" ||
          st === "administrator" ||
          st === "member" ||
          (st === "restricted" && res.result.is_member === true);
        if (!ok) missing.push(ch);
      }
    } catch (e) {}
  }

  if (missing.length > 0) {
    const ikb = missing.map((c, idx) => [
      { text: c.title || `📢 Join Channel #${idx + 1}`, url: c.link || "https://t.me/" }
    ]);
    ikb.push([{ text: "✅ Joined / Verify Now", callback_data: "VERIFY_FORCE_JOIN" }]);
    ikb.push([{ text: "👀 Guest Mode Preview (Rates)", callback_data: "GUEST_PREVIEW" }]);

    await sendBotMsg(
      token,
      uid,
      `⚠️ <b>MANDATORY CHANNEL JOIN (${missing.length} REMAINING)</b>\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Join all official channels below to unlock the bot!\n\n` +
        `👇 <b>Join & tap '✅ Joined / Verify Now':</b>`,
      { inline_keyboard: ikb },
      null,
      Boolean(b.antiScreenshot)
    );
    return false;
  }
  return true;
}

// ============================================================================
// 9. #2 & #3: CUSTOM MENU BUTTON NAMES + CUSTOM 1/2/3 COLUMN LAYOUT BUILDER
// ============================================================================
function buildMainKeyboard(b, isOwner) {
  const lbl = getMenuLabels(b);
  const cols = Math.min(3, Math.max(1, parseInt(b.menuColumns || 2, 10) || 2));
  const hasProducts = getProductList(b).length > 0;

  const items = [lbl.sell];
  if (hasProducts) items.push(lbl.shop);
  items.push(lbl.balance, lbl.topup, lbl.withdraw, lbl.rates, lbl.history, lbl.promo);
  if (b.dailyEnabled !== false) items.push(lbl.daily);
  if (b.referEnabled !== false) items.push(lbl.refer);
  if (b.deviceVerifyEnabled !== false) items.push(lbl.verify);
  items.push(lbl.support);

  const rows = [];
  let row = [];
  for (let i = 0; i < items.length; i++) {
    row.push({ text: items[i] });
    if (row.length === cols) {
      rows.push(row);
      row = [];
    }
  }
  if (row.length > 0) rows.push(row);

  if (isOwner) {
    rows.push([{ text: "👑 Admin Panel" }]);
  }
  return { keyboard: rows, resize_keyboard: true };
}

function buildDynamicSellCardsKeyboard(b) {
  const list = getCardList(b);
  const rows = [];
  let currentRow = [];
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    currentRow.push({ text: `${i + 1}. ${c.name} (${c.rate}%)` });
    if (currentRow.length === 2) {
      rows.push(currentRow);
      currentRow = [];
    }
  }
  if (currentRow.length > 0) rows.push(currentRow);
  rows.push([{ text: "🔙 Back to Main Menu" }]);
  return { keyboard: rows, resize_keyboard: true };
}

// Clean 5-Hub Admin Panel Keyboard (Houses all 25+ Admin & Premium Tools neatly!)
function buildAdminMainKeyboard(b) {
  const prem = isPremiumActive(b);
  return {
    keyboard: [
      [
        { text: prem ? "👑 Premium Status (ACTIVE)" : "💎 Unlock Premium" },
        { text: "📈 Bot Statistics" }
      ],
      [
        { text: "🛍️ Store, Categories & Cashback" },
        { text: "💳 Cards, Top-Up & Payouts" }
      ],
      [
        { text: "🎨 UI, Commands, Effects & AI" },
        { text: "📢 Broadcast, Channels & Alerts" }
      ],
      [
        { text: "🛡️ Security, Users & Backup" },
        { text: "🔙 Back to Main Menu" }
      ]
    ],
    resize_keyboard: true
  };
}

function buildAdminStoreKeyboard(b) {
  return {
    keyboard: [
      [{ text: "📂 Manage Categories" }, { text: `💸 Cashback: ${numOrDef(b.cashbackPct, 0)}%` }],
      [{ text: "➕ Add Product" }, { text: "📦 All Products List" }],
      [{ text: "✏️ Product Name Edit" }, { text: "💲 Product Price Edit" }],
      [{ text: "📝 Product Description Edit" }, { text: "📸 Product Photo Edit" }],
      [{ text: "📦 Stock Edit" }, { text: "🗑️ Delete Product" }],
      [{ text: "💳 Payment Message Edit" }, { text: "🎉 Order Success Message Edit" }],
      [{ text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildAdminCardsAndPaymentsKeyboard() {
  return {
    keyboard: [
      [{ text: "➕ Add New Card" }, { text: "✏️ Edit Card Rate/Min/Max" }],
      [{ text: "🗑️ Remove Card" }, { text: "📋 All Cards List" }],
      [{ text: "💳 Setup Top-Up UPI & QR" }, { text: "🧾 Pending Top-Ups" }],
      [{ text: "📥 Pending Sell Orders" }, { text: "💸 Pending Withdrawals" }],
      [{ text: "🚫 Blocked Redeem Codes" }, { text: "📉 Set Min/Max Withdraw" }],
      [{ text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildAdminUiAndAiKeyboard(b) {
  const aiOn = Boolean(b.aiSupport && b.aiSupport.enabled && b.aiSupport.apiKey);
  const cols = parseInt(b.menuColumns || 2, 10) || 2;
  const eff = String(b.defaultEffect || "PARTY").toUpperCase();

  return {
    keyboard: [
      [{ text: "🎨 Edit Commands & Photos" }, { text: "⚡ Unlimited Custom Commands" }],
      [{ text: "🏷️ Rename Menu Buttons" }, { text: `📐 Menu Layout: ${cols} Cols` }],
      [{ text: `✨ Effect: ${eff}` }, { text: `🤖 AI Support: ${aiOn ? "ON 🟢" : "OFF 🔴"}` }],
      [{ text: "🔑 Setup AI Key & Model" }, { text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildAdminBroadcastAndChannelsKeyboard(b) {
  const chCount = (b.channels || []).length;
  return {
    keyboard: [
      [{ text: "📢 Photo/Video + Btn Broadcast" }, { text: "⏰ Scheduled Broadcasts" }],
      [{ text: "📢 Add Public Channel" }, { text: "🔒 Add Private Channel" }],
      [{ text: `📋 Force Channels (${chCount})` }, { text: "🗑️ Remove Force Channel" }],
      [{ text: "🔔 Notification Settings" }, { text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildAdminSecurityAndBackupKeyboard(b) {
  const sOn = Boolean(b.antiScreenshot);
  const flOn = b.antiSpamEnabled !== false;
  const vOn = b.deviceVerifyEnabled !== false;
  const dOn = b.dailyEnabled !== false;
  const rOn = b.referEnabled !== false;
  const mOn = Boolean(b.maintenance);

  return {
    keyboard: [
      [{ text: `🛡️ Anti-Screenshot: ${sOn ? "ON 🟢" : "OFF 🔴"}` }, { text: `🚦 Anti-Spam: ${flOn ? "ON 🟢" : "OFF 🔴"}` }],
      [{ text: `🛡️ Device Verify: ${vOn ? "ON 🟢" : "OFF 🔴"}` }, { text: `🛠️ Maintenance: ${mOn ? "ON 🔴" : "OFF 🟢"}` }],
      [{ text: `🎁 Daily Bonus: ${dOn ? "ON 🟢" : "OFF 🔴"}` }, { text: `👥 Refer: ${rOn ? "ON 🟢" : "OFF 🔴"}` }],
      [{ text: "💰 Add / Cut User ₹" }, { text: "🎁 Set Daily & Refer ₹" }],
      [{ text: "🎟️ Create Promo Code" }, { text: "🚫 Ban / Unban User" }],
      [{ text: "💾 1-Click Cloud Backup Export" }, { text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildNotificationsKeyboard(b) {
  const n = getNotifySettings(b);
  return {
    keyboard: [
      [{ text: `👋 Welcome Notify: ${n.welcome ? "ON 🟢" : "OFF 🔴"}` }, { text: `🛒 Purchase Notify: ${n.purchase ? "ON 🟢" : "OFF 🔴"}` }],
      [{ text: `💳 Payment Notify: ${n.payment ? "ON 🟢" : "OFF 🔴"}` }, { text: `🎟️ Redeem Notify: ${n.redeem ? "ON 🟢" : "OFF 🔴"}` }],
      [{ text: `👑 Admin Notify: ${n.adminMaster ? "ON 🟢" : "OFF 🔴"}` }, { text: "📡 Set Log Channel" }],
      [{ text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildCommandEditorKeyboard() {
  return {
    keyboard: [
      [{ text: "✏️ Edit: Welcome (/start)" }, { text: "✏️ Edit: Sell Gift Card" }],
      [{ text: "✏️ Edit: Buy Products / Store" }, { text: "✏️ Edit: My Balance" }],
      [{ text: "✏️ Edit: Top Up (UPI & QR)" }, { text: "✏️ Edit: Withdraw" }],
      [{ text: "✏️ Edit: Payment Message" }, { text: "✏️ Edit: Order Success Message" }],
      [{ text: "✏️ Edit: Promo / Redeem" }, { text: "✏️ Edit: Help / Support" }],
      [{ text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildCancelKeyboard() {
  return { keyboard: [[{ text: "❌ Cancel" }]], resize_keyboard: true };
}

function sendPremiumRequiredWall(token, chatId, b, featureName) {
  return sendBotMsg(
    token,
    chatId,
    `💎 <b>PREMIUM PRO FEATURE LOCKED!</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🔒 <b>Feature:</b> ${escHtml(featureName)}\n` +
      `👑 <b>Current Plan:</b> <code>FREE TIER</code>\n\n` +
      `👇 Unlock Premium from your <b>Main Bot Maker</b> (using Coins) or tap <b>💎 Unlock Premium</b> in Admin Panel!`,
    buildAdminMainKeyboard(b),
    getActiveEffectId(b, "FIRE"),
    false
  );
}

// ============================================================================
// 10. PLAYER INITIALIZER & #35 ANTI-SPAM FLOOD LIMITER
// ============================================================================
function getOrInitPlayer(players, uid, name, uname) {
  const sUid = String(uid);
  let p = players[sUid];
  if (!p) {
    p = {
      id: sUid,
      name: name || "User " + sUid,
      username: uname || "",
      balance: 0,
      totalSoldRs: 0,
      totalSpentRs: 0,
      totalCashbackRs: 0,
      totalEarned: 0,
      totalWithdrawn: 0,
      cardsSoldCount: 0,
      productsBoughtCount: 0,
      referrals: 0,
      referredBy: "",
      refCredited: false,
      lastDaily: 0,
      verified: false,
      banned: false,
      deviceId: "",
      upiId: "",
      state: "IDLE",
      mutedUntil: 0,
      msgTimestamps: [],
      history: []
    };
    players[sUid] = p;
  } else {
    if (name && name !== "User") p.name = name;
    if (uname !== undefined) p.username = uname;
    if (typeof p.balance !== "number" || isNaN(p.balance)) p.balance = Number(p.balance) || 0;
    if (!Array.isArray(p.history)) p.history = [];
    if (!Array.isArray(p.msgTimestamps)) p.msgTimestamps = [];
    if (!p.state) p.state = "IDLE";
  }
  return p;
}

/**
 * #35: Anti-Spam & Flood Limiter
 * If >6 messages arrive within 8 seconds, mutes the user for 30 seconds.
 */
function checkAntiSpamFlood(b, p, isOwner) {
  if (isOwner || b.antiSpamEnabled === false) return { blocked: false };
  const now = Date.now();
  if (p.mutedUntil && now < p.mutedUntil) {
    const secs = Math.ceil((p.mutedUntil - now) / 1000);
    return { blocked: true, silent: true, secs };
  }
  const recent = (Array.isArray(p.msgTimestamps) ? p.msgTimestamps : []).filter((t) => now - t < 8000);
  recent.push(now);
  p.msgTimestamps = recent;

  if (recent.length > 6) {
    p.mutedUntil = now + 30000;
    p.msgTimestamps = [];
    return { blocked: true, silent: false, secs: 30 };
  }
  return { blocked: false };
}

/**
 * Shared Bulk Purchase Executor (#17 Bulk Qty + #28 Automatic Cashback)
 */
async function executeBulkProductPurchase(dbUrl, basePath, token, b, p, cUid, cName, cUname, ownerId, prodId, qty, isOwner, mainKb) {
  const prods = getProductList(b);
  const pIdx = prods.findIndex((x) => String(x.id) === String(prodId));
  if (pIdx === -1) {
    await sendBotMsg(token, cUid, `⚠️ Product is no longer available.`, mainKb, null, Boolean(b.antiScreenshot) && !isOwner);
    return;
  }

  const prod = prods[pIdx];
  const stockCnt = getProductStockCount(prod);
  const safeQty = Math.max(1, parseInt(qty, 10) || 1);

  if (stockCnt < safeQty) {
    await sendBotMsg(
      token,
      cUid,
      `❌ <b>Insufficient Stock!</b> Only <code>${stockCnt}</code> left for <b>${escHtml(prod.name)}</b>.`,
      mainKb,
      null,
      Boolean(b.antiScreenshot) && !isOwner
    );
    return;
  }

  const unitPrice = numOrDef(prod.price, 0);
  const totalCost = Number((unitPrice * safeQty).toFixed(2));

  if (p.balance < totalCost) {
    await sendCustomCommandScreen(
      token,
      cUid,
      b,
      "payment",
      `💳 <b>INSUFFICIENT BALANCE!</b>\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `🛍️ <b>Product:</b> {product} (x${safeQty})\n` +
        `💲 <b>Total Cost:</b> <code>₹{price}</code>\n` +
        `💰 <b>Your Balance:</b> <code>₹{balance}</code>\n\n` +
        `👉 Tap <b>➕ Top Up</b> or sell a Gift Card to add balance!`,
      {
        name: escHtml(cName),
        userid: cUid,
        balance: fmtRs(p.balance),
        product: escHtml(prod.name),
        price: fmtRs(totalCost)
      },
      mainKb,
      null,
      isOwner
    );
    return;
  }

  // Pop `safeQty` items from stock
  const deliveredList = [];
  if (Array.isArray(prod.stockItems) && prod.stockItems.length >= safeQty) {
    for (let i = 0; i < safeQty; i++) {
      deliveredList.push(prod.stockItems.shift());
    }
    prod.stockCount = prod.stockItems.length;
  } else {
    prod.stockCount = Math.max(0, stockCnt - safeQty);
    for (let i = 0; i < safeQty; i++) {
      deliveredList.push(`Confirmed #${i + 1} for ${prod.name}`);
    }
  }
  prods[pIdx] = prod;
  b.products = prods;

  // #28: Calculate Automatic Purchase Cashback!
  const cbPct = numOrDef(b.cashbackPct, 0);
  const cashbackRs = cbPct > 0 ? Number(((totalCost * cbPct) / 100).toFixed(2)) : 0;

  p.balance = Number((p.balance - totalCost + cashbackRs).toFixed(2));
  p.totalSpentRs = Number((numOrDef(p.totalSpentRs, 0) + totalCost).toFixed(2));
  p.totalCashbackRs = Number((numOrDef(p.totalCashbackRs, 0) + cashbackRs).toFixed(2));
  p.productsBoughtCount = numOrDef(p.productsBoughtCount, 0) + safeQty;

  const orderId = "ORD-" + Math.floor(100000 + Math.random() * 900000);
  const deliveredBlock = deliveredList.join("\n");

  const orderObj = {
    id: orderId,
    userId: cUid,
    userName: cName,
    username: cUname,
    productId: prod.id,
    productName: prod.name,
    quantity: safeQty,
    price: totalCost,
    cashbackRs,
    deliveredItems: deliveredList,
    createdAt: formatIstShortTime(Date.now())
  };

  addHistory(
    p,
    `🛒 Bought ${prod.name} x${safeQty} (#${orderId}): -₹${fmtRs(totalCost)}` +
      (cashbackRs > 0 ? ` (+₹${fmtRs(cashbackRs)} Cashback)` : "")
  );

  await saveBotConfig(dbUrl, basePath, b);
  await savePlayerState(dbUrl, basePath, cUid, p);
  await fbRequest(dbUrl, `${basePath}/storeOrders/${orderId}`, "PUT", orderObj);

  const cashbackLine =
    cashbackRs > 0 ? `\n🎁 <b>Auto Cashback (${cbPct}%):</b> <code>+₹${fmtRs(cashbackRs)}</code> Credited! ✅` : "";

  await sendCustomCommandScreen(
    token,
    cUid,
    b,
    "orderSuccess",
    `🎉 <b>ORDER SUCCESSFUL! (#{orderid})</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🛍️ <b>Product:</b> {product} (x${safeQty})\n` +
      `💲 <b>Total Paid:</b> <code>₹{price}</code>${cashbackLine}\n` +
      `💰 <b>Remaining Balance:</b> <code>₹{balance}</code>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🎁 <b>Delivered Item(s):</b>\n<code>{item}</code>`,
    {
      name: escHtml(cName),
      userid: cUid,
      balance: fmtRs(p.balance),
      product: escHtml(prod.name),
      price: fmtRs(totalCost),
      orderid: orderId,
      item: escHtml(deliveredBlock)
    },
    mainKb,
    getActiveEffectId(b, "PARTY"),
    isOwner
  );

  await dispatchBotNotification(
    token,
    b,
    ownerId,
    "purchase",
    `🛒 <b>NEW STORE PURCHASE (#${orderId})</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `👤 <b>Buyer:</b> ${escHtml(cName)} (${cUname ? "@" + escHtml(cUname) : "None"} | <code>${cUid}</code>)\n` +
      `🛍️ <b>Product:</b> ${escHtml(prod.name)} <b>x${safeQty}</b>\n` +
      `💲 <b>Paid:</b> <code>₹${fmtRs(totalCost)}</code> | 🎁 <b>Cashback:</b> <code>₹${fmtRs(cashbackRs)}</code>\n` +
      `📦 <b>Stock Left:</b> <code>${getProductStockCount(prod)}</code>`
  );
}

// ============================================================================
// 11. MAIN VERCEL SERVERLESS HANDLER (api/bot2.js)
// ============================================================================
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const host = req.headers?.host || "kumartelegrambot.vercel.app";
  const pathOnly = (req.url || "/api/bot2").split("?")[0];
  const dynamicWebhookBase = `https://${host}${pathOnly}`;

  if (req.method === "GET") {
    if (req.query?.cron === "1") {
      const ran = await runGlobalScheduledBroadcastCron();
      return res.status(200).json({ ok: true, cron: true, broadcastsSent: ran, timeIST: formatIstShortTime(Date.now()) });
    }
    return res.status(200).json({
      ok: true,
      endpoint: dynamicWebhookBase,
      botType: BOT_TYPE_TAG,
      engine: "Kurmurya 24/7 Ultimate Premium Gift Card & Store OS (api/bot2.js)",
      status: "24/7_ONLINE"
    });
  }

  const botId = req.query?.botId ? String(req.query.botId).trim() : "";
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

  // --------------------------------------------------------------------------
  // A. MAKER BOT APIs: set_premium, connect_bot, delete_bot
  // --------------------------------------------------------------------------
  if (!botId && body.action === "set_premium" && body.botId) {
    try {
      const targetBotId = String(body.botId).trim();
      const cloud = await loadBotNodeFromCloud(targetBotId);
      if (!cloud || !cloud.node || !cloud.node.botConfig) {
        return res.status(200).json({ success: false, error: "Bot not found in cloud!" });
      }
      const cfg = cloud.node.botConfig;
      const enablePrem = body.isPremium !== false;
      const days = numOrDef(body.days, 0);
      cfg.isPremium = enablePrem;
      cfg.premiumExpiresAt = enablePrem && days > 0 ? Date.now() + days * 24 * 60 * 60 * 1000 : 0;
      if (enablePrem && cfg.antiScreenshot === undefined) cfg.antiScreenshot = true;

      await saveBotConfig(cloud.dbUrl, cloud.basePath, cfg);

      if (cfg.token && cfg.owner) {
        await sendBotMsg(
          cfg.token,
          cfg.owner,
          enablePrem
            ? `👑 <b>PREMIUM PRO ACTIVATED ON @${escHtml(cfg.username)}!</b>\n💎 Plan: <code>${days > 0 ? days + " Days" : "LIFETIME"}</code>\n✅ All 16+ Premium Pro Tools Unlocked!`
            : `ℹ️ <b>Premium Plan deactivated on @${escHtml(cfg.username)}.</b>`,
          buildMainKeyboard(cfg, true),
          TG_EFFECTS.PARTY,
          false
        );
      }
      return res.status(200).json({ success: true, botId: targetBotId, isPremium: cfg.isPremium });
    } catch (e) {
      return res.status(200).json({ success: false, error: e.message });
    }
  }

  if (!botId && body.action === "connect_bot") {
    try {
      const token = String(body.token || "").trim();
      const owner = String(body.adminId || body.owner || MASTER_ADMIN).replace(/\D/g, "");
      const meRes = await tgPost(token, "getMe", {});
      if (!meRes || !meRes.ok) {
        return res.status(200).json({ success: false, error: "Invalid Bot Token!" });
      }

      const bId = String(meRes.result.id);
      const uname = meRes.result.username || "GiftCardBot";
      const bName = meRes.result.first_name || "Gift Card Exchange Bot";

      const whUrl = `${dynamicWebhookBase}?botId=${encodeURIComponent(bId)}`;
      await tgPost(token, "setWebhook", {
        url: whUrl,
        drop_pending_updates: true,
        allowed_updates: ["message", "callback_query", "inline_query"]
      });

      const existing = await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "GET");
      const isSwitchingType =
        existing && existing.botConfig && existing.botConfig.botType !== BOT_TYPE_TAG;

      if (isSwitchingType) {
        await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "DELETE");
        await fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "DELETE");
      }

      const keep = !isSwitchingType && existing && existing.botConfig ? existing.botConfig : null;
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
        premiumExpiresAt:
          body.isPremium === true && premDays > 0
            ? Date.now() + premDays * 24 * 60 * 60 * 1000
            : keep
            ? numOrDef(keep.premiumExpiresAt, 0)
            : 0,
        antiScreenshot: keep ? keep.antiScreenshot !== false : true,
        antiSpamEnabled: keep ? keep.antiSpamEnabled !== false : true,
        deviceVerifyEnabled: keep ? keep.deviceVerifyEnabled !== false : true,
        dailyEnabled: keep ? keep.dailyEnabled !== false : true,
        referEnabled: keep ? keep.referEnabled !== false : true,
        maintenance: keep ? Boolean(keep.maintenance) : false,
        defaultEffect: keep ? String(keep.defaultEffect || "PARTY") : "PARTY",
        menuColumns: keep ? numOrDef(keep.menuColumns, 2) : 2,
        menuLabels: keep && keep.menuLabels ? keep.menuLabels : {},
        cashbackPct: keep ? numOrDef(keep.cashbackPct, 0) : 0,
        topupUpiId: keep ? String(keep.topupUpiId || "") : "",
        topupQrPhoto: keep ? String(keep.topupQrPhoto || "") : "",
        minTopupRs: keep ? numOrDef(keep.minTopupRs, 10) : 10,
        minWithdraw: keep ? numOrDef(keep.minWithdraw, 10) : 10,
        maxWithdraw: keep ? numOrDef(keep.maxWithdraw, 10000) : 10000,
        dailyBonus: keep ? numOrDef(keep.dailyBonus, 1) : 1,
        referBonus: keep ? numOrDef(keep.referBonus, 2) : 2,
        channels: keep && Array.isArray(keep.channels) ? keep.channels : [],
        cardList: keep && Array.isArray(keep.cardList) ? keep.cardList : [],
        categories: keep && Array.isArray(keep.categories) ? keep.categories : [],
        products: keep && Array.isArray(keep.products) ? keep.products : [],
        customCommands: keep && keep.customCommands ? keep.customCommands : {},
        customUserCmds: keep && keep.customUserCmds ? keep.customUserCmds : {},
        aiSupport: keep && keep.aiSupport
          ? keep.aiSupport
          : { enabled: false, apiKey: "", model: "gemini-3.5-flash-lite", systemPrompt: "" },
        notifications: keep && keep.notifications
          ? keep.notifications
          : { adminMaster: true, welcome: true, purchase: true, payment: true, redeem: true, logChannel: "" }
      };

      const nodeToSave = {
        botConfig: cfg,
        playersMap: !isSwitchingType && existing?.playersMap ? existing.playersMap : {},
        sellOrders: !isSwitchingType && existing?.sellOrders ? existing.sellOrders : {},
        storeOrders: !isSwitchingType && existing?.storeOrders ? existing.storeOrders : {},
        topupRequests: !isSwitchingType && existing?.topupRequests ? existing.topupRequests : {},
        withdrawals: !isSwitchingType && existing?.withdrawals ? existing.withdrawals : {},
        blockedCodes: !isSwitchingType && existing?.blockedCodes ? existing.blockedCodes : {},
        scheduledBroadcasts: !isSwitchingType && existing?.scheduledBroadcasts ? existing.scheduledBroadcasts : {},
        giftCodes: !isSwitchingType && existing?.giftCodes ? existing.giftCodes : {}
      };

      await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "PUT", nodeToSave);
      await fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "PUT", nodeToSave);

      await sendBotMsg(
        token,
        owner,
        `💳 <b>YOUR 24/7 PREMIUM EXCHANGE & STORE BOT IS LIVE!</b>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `🏷️ <b>Bot:</b> ${escHtml(bName)} (@${escHtml(uname)})\n` +
          `👑 <b>Owner ID:</b> <code>${owner}</code>\n` +
          `💎 <b>Plan:</b> ${cfg.isPremium ? "👑 PREMIUM PRO" : "🟢 STANDARD"}\n` +
          (isSwitchingType ? `🧹 <b>Previous Bot Data Wiped Clean:</b> <code>YES ✅</code>\n` : "") +
          `\n👇 Send <b>/start</b> ➔ Open <b>👑 Admin Panel</b>!`,
        buildMainKeyboard(cfg, true),
        TG_EFFECTS.PARTY,
        false
      );

      return res.status(200).json({ success: true, botId: bId, botName: bName, botUsername: uname, isPremium: cfg.isPremium, webhookUrl: whUrl });
    } catch (e) {
      return res.status(200).json({ success: false, error: e.message });
    }
  }

  if (!botId && body.action === "delete_bot" && body.botId) {
    const delId = String(body.botId);
    await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${delId}`, "DELETE");
    await fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${delId}`, "DELETE");
    return res.status(200).json({ success: true });
  }

  // --------------------------------------------------------------------------
  // B. 24/7 TELEGRAM WEBHOOK HANDLER
  // --------------------------------------------------------------------------
  const upd = body;
  if (!botId) return res.status(200).send("OK");

  try {
    const cloudData = await loadBotNodeFromCloud(botId);
    if (!cloudData || !cloudData.node) return res.status(200).send("NO_BOT");

    const { dbUrl, basePath, node } = cloudData;
    const b = node.botConfig || node;
    const token = b.token;
    if (!token) return res.status(200).send("NO_TOKEN");
    const botUsername = String(b.username || "GiftCardBot").replace(/^@/, "");
    const ownerId = String(b.owner || b.adminId || MASTER_ADMIN);
    const hasPremium = isPremiumActive(b);

    // #50: HANDLE INLINE SEARCH QUERIES IMMEDIATELY (WORKS IN GUEST MODE!)
    if (upd.inline_query) {
      await handleInlineSearchQuery(token, b, upd.inline_query);
      return res.status(200).send("INLINE_OK");
    }

    if (!upd.message && !upd.callback_query) return res.status(200).send("OK");

    const incomingUpdateId = Number(upd.update_id || 0);
    if (incomingUpdateId > 0 && incomingUpdateId === Number(node.lastWebhookUpdateId || 0)) {
      return res.status(200).send("DUPLICATE_IGNORED");
    }
    if (incomingUpdateId > 0) {
      await fbRequest(dbUrl, `${basePath}/lastWebhookUpdateId`, "PUT", incomingUpdateId);
    }

    // #42: Check & trigger any due Scheduled Broadcasts
    await checkAndRunScheduledBroadcasts(dbUrl, basePath, token, b, node);

    const players = node.playersMap || {};
    const sellOrders = node.sellOrders || {};
    const storeOrders = node.storeOrders || {};
    const topupRequests = node.topupRequests || {};
    const withdrawals = node.withdrawals || {};
    const blockedCodes = node.blockedCodes || {};
    const giftCodes = node.giftCodes || {};

    const isCb = Boolean(upd.callback_query);
    const fromObj = isCb ? upd.callback_query.from : upd.message?.from;
    if (!fromObj) return res.status(200).send("OK");

    const cUid = String(fromObj.id);
    const cName =
      ((fromObj.first_name || "") + (fromObj.last_name ? " " + fromObj.last_name : ""))
        .trim()
        .replace(/[<>]/g, "") || "User";
    const cUname = fromObj.username || "";
    const isOwner = isBotOwner(b, cUid);
    const protectUser = Boolean(b.antiScreenshot) && !isOwner;
    const isBrandNew = !players[cUid];

    const p = getOrInitPlayer(players, cUid, cName, cUname);
    const mainKb = buildMainKeyboard(b, isOwner);

    if (isBrandNew && !isOwner) {
      await savePlayerState(dbUrl, basePath, cUid, p);
      await dispatchBotNotification(
        token,
        b,
        ownerId,
        "welcome",
        `👋 <b>NEW USER JOINED @${escHtml(botUsername)}!</b>\n👤 ${escHtml(cName)} (${cUname ? "@" + escHtml(cUname) : "None"} | <code>${cUid}</code>)\n👥 Total Users: <code>${Object.keys(players).length}</code>`
      );
    }

    // 1. BAN CHECK
    if (p.banned && !isOwner) {
      if (isCb) await answerCb(token, upd.callback_query.id, "🚫 You are BANNED!", true);
      else await sendBotMsg(token, cUid, "🚫 <b>ACCESS DENIED: Your account is banned.</b>", null, null, protectUser);
      return res.status(200).send("BANNED");
    }

    // 2. MAINTENANCE CHECK
    if (b.maintenance && !isOwner) {
      if (isCb) await answerCb(token, upd.callback_query.id, "🛠️ Bot is under maintenance!", true);
      else await sendBotMsg(token, cUid, "🛠️ <b>Bot is under maintenance. Please check back soon!</b>", null, null, protectUser);
      return res.status(200).send("MAINTENANCE");
    }

    // 3. #35 ANTI-SPAM & FLOOD LIMITER CHECK
    if (!isCb) {
      const spamRes = checkAntiSpamFlood(b, p, isOwner);
      if (spamRes.blocked) {
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (!spamRes.silent) {
          await sendBotMsg(
            token,
            cUid,
            `🚦 <b>ANTI-SPAM PROTECTION TRIGGERED!</b>\nYou are sending messages too fast. Temporarily muted for <code>${spamRes.secs} seconds</code>.`,
            null,
            null,
            protectUser
          );
        }
        return res.status(200).send("FLOOD_MUTED");
      }
    }

    // ========================================================================
    // C. INLINE BUTTON CALLBACKS
    // ========================================================================
    if (isCb) {
      const cbq = upd.callback_query;
      const data = String(cbq.data || "").trim();
      const cbId = cbq.id;
      const msgId = cbq.message ? cbq.message.message_id : null;

      // #50 Guest Mode Preview (works even before Verification / Force-Join!)
      if (data === "GUEST_PREVIEW") {
        await answerCb(token, cbId, "Loading Guest Preview...", false);
        const cards = getCardList(b);
        const prods = getProductList(b);
        let gTxt = `👀 <b>GUEST MODE PREVIEW — @${escHtml(botUsername)}</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        gTxt += `💳 <b>Live Card Buying Rates (${cards.length}):</b>\n`;
        if (cards.length === 0) gTxt += `<i>No cards listed yet.</i>\n`;
        else cards.slice(0, 8).forEach((c) => { gTxt += `• ${escHtml(c.name)}: <code>${c.rate}%</code>\n`; });
        gTxt += `\n🛍️ <b>Store Products (${prods.length}):</b>\n`;
        if (prods.length === 0) gTxt += `<i>No products listed yet.</i>\n`;
        else prods.slice(0, 8).forEach((pr) => { gTxt += `• ${escHtml(pr.name)}: <code>₹${fmtRs(pr.price)}</code> (${getProductStockCount(pr)} left)\n`; });
        gTxt += `\n<i>Complete Channel Join & Verification to sell cards or buy products!</i>`;
        await sendBotMsg(token, cUid, gTxt, null, null, protectUser);
        return res.status(200).send("OK");
      }

      if (data === "VERIFY_FORCE_JOIN") {
        const okJoin = await verifyForceJoinLive(token, b, cUid);
        if (okJoin) {
          await answerCb(token, cbId, "✅ Verified!", true);
          await sendBotMsg(token, cUid, `✅ <b>Channels Verified!</b> Send /start to continue.`, mainKb, getActiveEffectId(b, "PARTY"), protectUser);
        } else {
          await answerCb(token, cbId, "❌ Join all required channels first!", true);
        }
        return res.status(200).send("OK");
      }

      if (data === "VERIFY_CHECK_ME") {
        const vCheck = await checkUserDeviceVerification(cUid, botUsername);
        if (vCheck.banned) {
          p.banned = true;
          p.verified = false;
          p.deviceId = vCheck.deviceId;
          await savePlayerState(dbUrl, basePath, cUid, p);
          await answerCb(token, cbId, "🚫 403 BANNED: Multiple accounts on same device!", true);
          await sendBotMsg(token, cUid, `🚫 <b>DIRECT BANNED (403)</b>\nReason: <code>${escHtml(vCheck.reason)}</code>`, null, null, protectUser);
          return res.status(200).send("OK");
        }
        if (vCheck.allowed && vCheck.verified) {
          p.verified = true;
          p.banned = false;
          p.deviceId = vCheck.deviceId;
          await savePlayerState(dbUrl, basePath, cUid, p);
          await answerCb(token, cbId, `✅ Device Verified!`, true);
          await sendBotMsg(token, cUid, `🎉 <b>DEVICE VERIFIED (200 OK)!</b>\n📱 Device: <code>${escHtml(vCheck.deviceId)}</code>`, mainKb, getActiveEffectId(b, "PARTY"), protectUser);
          return res.status(200).send("OK");
        }
        await answerCb(token, cbId, "❌ Not verified yet! Open Mini App first.", true);
        return res.status(200).send("OK");
      }

      // ---- #11 BROWSE CATEGORY -> PRODUCTS ----
      if (data.startsWith("CAT_OPEN|")) {
        const catName = data.substring(9);
        const matched = getProductList(b).filter((pr) => (pr.category || "General") === catName);
        if (matched.length === 0) {
          await answerCb(token, cbId, "No products in this category!", true);
          return res.status(200).send("OK");
        }
        await answerCb(token, cbId, catName, false);
        const ikb = matched.map((pr) => [
          {
            text: `🛍️ ${pr.name} — ₹${fmtRs(pr.price)} (${getProductStockCount(pr)} left)`,
            callback_data: `PROD_VIEW|${pr.id}`
          }
        ]);
        await sendBotMsg(
          token,
          cUid,
          `📂 <b>CATEGORY: ${escHtml(catName)}</b>\n💰 <b>Your Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n👇 <b>Tap a product below:</b>`,
          { inline_keyboard: ikb },
          null,
          protectUser
        );
        return res.status(200).send("OK");
      }

      // ---- #17 PRODUCT VIEW WITH BULK QUANTITY SELECTOR ----
      if (data.startsWith("PROD_VIEW|")) {
        const prodId = data.split("|")[1];
        const prod = getProductList(b).find((x) => String(x.id) === prodId);
        if (!prod) {
          await answerCb(token, cbId, "⚠️ Product not found!", true);
          return res.status(200).send("OK");
        }
        const stockCnt = getProductStockCount(prod);
        const cbPct = numOrDef(b.cashbackPct, 0);
        await answerCb(token, cbId, prod.name, false);

        const caption =
          `🛍️ <b>${escHtml(prod.name)}</b>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `📂 <b>Category:</b> ${escHtml(prod.category || "General")}\n` +
          `💲 <b>Unit Price:</b> <code>₹${fmtRs(prod.price)}</code>\n` +
          (cbPct > 0 ? `🎁 <b>Auto Cashback:</b> <code>${cbPct}% Back to Wallet!</code>\n` : "") +
          `📦 <b>Stock:</b> <code>${stockCnt > 0 ? stockCnt + " Available 🟢" : "OUT OF STOCK 🔴"}</code>\n` +
          `💰 <b>Your Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `📝 <b>Description:</b>\n${escHtml(prod.description || "Instant automated delivery!")}`;

        const ikb = [];
        if (stockCnt > 0) {
          const qtyBtns = [];
          const choices = [1, 2, 3, 5, 10];
          for (const q of choices) {
            if (q <= stockCnt) {
              qtyBtns.push({ text: `Buy ${q} (₹${fmtRs(prod.price * q)})`, callback_data: `PROD_BUYQ|${prod.id}|${q}` });
            }
          }
          // Split bulk quantity buttons neatly into rows of 2
          for (let i = 0; i < qtyBtns.length; i += 2) {
            ikb.push(qtyBtns.slice(i, i + 2));
          }
          if (stockCnt > 1) {
            ikb.push([{ text: "🔢 Enter Custom Quantity", callback_data: `PROD_CUSTOMQ|${prod.id}` }]);
          }
        } else {
          ikb.push([{ text: "🔴 Out of Stock", callback_data: "NOOP" }]);
        }

        if (prod.photo) {
          await sendBotPhoto(token, cUid, prod.photo, caption, { inline_keyboard: ikb }, null, protectUser);
        } else {
          await sendBotMsg(token, cUid, caption, { inline_keyboard: ikb }, null, protectUser);
        }
        return res.status(200).send("OK");
      }

      if (data.startsWith("PROD_BUYQ|")) {
        const pts = data.split("|");
        const prodId = pts[1];
        const qty = parseInt(pts[2], 10) || 1;
        await answerCb(token, cbId, `Processing x${qty}...`, false);
        await executeBulkProductPurchase(dbUrl, basePath, token, b, p, cUid, cName, cUname, ownerId, prodId, qty, isOwner, mainKb);
        return res.status(200).send("OK");
      }

      if (data.startsWith("PROD_CUSTOMQ|")) {
        const prodId = data.split("|")[1];
        p.tmpBuyProdId = prodId;
        p.state = "WAIT_CUSTOM_BUY_QTY";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await answerCb(token, cbId, "Enter quantity", false);
        await sendBotMsg(token, cUid, `🔢 <b>Type the Quantity you want to buy (e.g. <code>4</code>):</b>`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }

      // ---- #47 TALK TO HUMAN ADMIN FROM AI SUPPORT ----
      if (data === "SUPPORT_HUMAN") {
        p.state = "WAIT_SUPPORT_HUMAN_MSG";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await answerCb(token, cbId, "Send message to Admin", false);
        await sendBotMsg(token, cUid, `👨‍💻 <b>Type your message for Human Admin below:</b>`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }

      // ---- #14 OWNER APPROVE (REAL) / REJECT (CAN RETRY) / REJECT & PERMANENTLY BLOCK CODE ----
      if (
        (data.startsWith("SELL_REAL|") || data.startsWith("SELL_FAKE|") || data.startsWith("SELL_BLOCK|")) &&
        isOwner
      ) {
        const isReal = data.startsWith("SELL_REAL|");
        const isBlock = data.startsWith("SELL_BLOCK|");
        const orderId = data.split("|")[1];
        const ord = sellOrders[orderId];

        if (!ord || ord.status !== "PENDING") {
          await answerCb(token, cbId, "⚠️ Order already processed!", true);
          return res.status(200).send("OK");
        }

        const sellerId = String(ord.userId);
        const sellerP = getOrInitPlayer(players, sellerId, ord.userName, ord.username);

        if (isReal) {
          ord.status = "APPROVED";
          const payout = numOrDef(ord.payoutAmount, 0);
          sellerP.balance = Number((sellerP.balance + payout).toFixed(2));
          sellerP.totalEarned = Number((numOrDef(sellerP.totalEarned, 0) + payout).toFixed(2));
          sellerP.totalSoldRs = Number((numOrDef(sellerP.totalSoldRs, 0) + numOrDef(ord.faceValue, 0)).toFixed(2));
          sellerP.cardsSoldCount = numOrDef(sellerP.cardsSoldCount, 0) + 1;
          addHistory(sellerP, `✅ Sold ${ord.cardType} (₹${fmtRs(ord.faceValue)}): +₹${fmtRs(payout)}`);

          await fbRequest(dbUrl, `${basePath}/sellOrders/${orderId}`, "PUT", ord);
          await savePlayerState(dbUrl, basePath, sellerId, sellerP);

          await answerCb(token, cbId, `✅ Approved! Credited +₹${fmtRs(payout)}`, true);
          await editBotMsg(
            token,
            cUid,
            msgId,
            `✅ <b>APPROVED AS REAL (#${orderId})</b>\n💳 ${escHtml(ord.cardType)} (₹${fmtRs(ord.faceValue)})\n👤 <code>${sellerId}</code> ➔ <code>+₹${fmtRs(payout)}</code>`
          );
          await sendBotMsg(
            token,
            sellerId,
            `🎉 <b>GIFT CARD APPROVED!</b>\n🆔 <code>${orderId}</code>\n💰 Credited: <code>+₹${fmtRs(payout)}</code>\n🏦 Balance: <code>₹${fmtRs(sellerP.balance)}</code>`,
            buildMainKeyboard(b, false),
            getActiveEffectId(b, "PARTY"),
            Boolean(b.antiScreenshot)
          );
        } else if (isBlock) {
          // PERMANENTLY BLOCK THIS REDEEM CODE SO IT CAN NEVER BE SUBMITTED AGAIN!
          ord.status = "BLOCKED_CODE";
          const normCode = normalizeRedeemCode(ord.redeemCode);
          const safeKey = sanitizeFirebaseKey(normCode);
          const blockRecord = {
            code: normCode,
            cardType: ord.cardType,
            blockedAt: formatIstShortTime(Date.now()),
            blockedFromUser: sellerId
          };
          addHistory(sellerP, `🚫 Rejected & Blocked Code (#${orderId})`);
          await fbRequest(dbUrl, `${basePath}/sellOrders/${orderId}`, "PUT", ord);
          await fbRequest(dbUrl, `${basePath}/blockedCodes/${safeKey}`, "PUT", blockRecord);
          await savePlayerState(dbUrl, basePath, sellerId, sellerP);

          await answerCb(token, cbId, "🚫 Rejected & Permanently Blocked Code!", true);
          await editBotMsg(
            token,
            cUid,
            msgId,
            `🚫 <b>REJECTED & PERMANENTLY BLOCKED (#${orderId})</b>\n🔑 Blocked Code: <code>${escHtml(normCode)}</code>\n<i>No user can ever submit this code again.</i>`
          );
          await sendBotMsg(
            token,
            sellerId,
            `🚫 <b>GIFT CARD REJECTED & CODE PERMANENTLY BLOCKED (#${orderId})</b>\n⚠️ Admin has permanently blacklisted this code.`,
            buildMainKeyboard(b, false),
            null,
            Boolean(b.antiScreenshot)
          );
        } else {
          // NORMAL REJECT -> USER CAN RESUBMIT THIS CODE AGAIN!
          ord.status = "REJECTED_FAKE";
          addHistory(sellerP, `❌ Rejected ${ord.cardType} (#${orderId})`);
          await fbRequest(dbUrl, `${basePath}/sellOrders/${orderId}`, "PUT", ord);
          await savePlayerState(dbUrl, basePath, sellerId, sellerP);

          await answerCb(token, cbId, "❌ Rejected (User can retry)", true);
          await editBotMsg(
            token,
            cUid,
            msgId,
            `❌ <b>CARD REJECTED (#${orderId})</b>\n💳 ${escHtml(ord.cardType)} | 👤 <code>${sellerId}</code>\n<i>(Not blocked — user may resubmit if corrected)</i>`
          );
          await sendBotMsg(
            token,
            sellerId,
            `❌ <b>GIFT CARD REJECTED (#${orderId})</b>\n💳 ${escHtml(ord.cardType)}\n⚠️ Please double-check your code or card value and try again.`,
            buildMainKeyboard(b, false),
            null,
            Boolean(b.antiScreenshot)
          );
        }
        return res.status(200).send("OK");
      }

      // ---- OWNER APPROVE / REJECT UPI TOP-UP ----
      if ((data.startsWith("TOPUP_OK|") || data.startsWith("TOPUP_NO|")) && isOwner) {
        const isOk = data.startsWith("TOPUP_OK|");
        const tId = data.split("|")[1];
        const tReq = topupRequests[tId];

        if (!tReq || tReq.status !== "PENDING") {
          await answerCb(token, cbId, "⚠️ Already processed!", true);
          return res.status(200).send("OK");
        }
        const bUid = String(tReq.userId);
        const amt = numOrDef(tReq.amount, 0);
        const bp = getOrInitPlayer(players, bUid, tReq.userName, tReq.username);

        if (isOk) {
          tReq.status = "APPROVED";
          bp.balance = Number((bp.balance + amt).toFixed(2));
          bp.totalEarned = Number((numOrDef(bp.totalEarned, 0) + amt).toFixed(2));
          addHistory(bp, `✅ Top-Up Approved (#${tId}): +₹${fmtRs(amt)}`);
          await fbRequest(dbUrl, `${basePath}/topupRequests/${tId}`, "PUT", tReq);
          await savePlayerState(dbUrl, basePath, bUid, bp);

          await answerCb(token, cbId, `✅ Approved +₹${fmtRs(amt)}!`, true);
          await editBotMsg(token, cUid, msgId, `✅ <b>TOP-UP APPROVED (#${tId})</b>\n👤 <code>${bUid}</code> | +₹${fmtRs(amt)} | UTR: <code>${escHtml(tReq.utr)}</code>`);
          await sendBotMsg(
            token,
            bUid,
            `🎉 <b>UPI TOP-UP APPROVED!</b>\n🆔 <code>${tId}</code>\n💰 Credited: <code>+₹${fmtRs(amt)}</code>\n🏦 New Balance: <code>₹${fmtRs(bp.balance)}</code>`,
            buildMainKeyboard(b, false),
            getActiveEffectId(b, "PARTY"),
            Boolean(b.antiScreenshot)
          );
        } else {
          tReq.status = "REJECTED";
          addHistory(bp, `❌ Top-Up Rejected (#${tId})`);
          await fbRequest(dbUrl, `${basePath}/topupRequests/${tId}`, "PUT", tReq);
          await savePlayerState(dbUrl, basePath, bUid, bp);

          await answerCb(token, cbId, "❌ Top-Up Rejected", true);
          await editBotMsg(token, cUid, msgId, `❌ <b>TOP-UP REJECTED (#${tId})</b> | UTR: <code>${escHtml(tReq.utr)}</code>`);
          await sendBotMsg(token, bUid, `❌ <b>TOP-UP REJECTED (#${tId})</b>\nUTR <code>${escHtml(tReq.utr)}</code> could not be verified.`, buildMainKeyboard(b, false), null, Boolean(b.antiScreenshot));
        }
        return res.status(200).send("OK");
      }

      // ---- OWNER APPROVE / REJECT UPI WITHDRAWAL ----
      if ((data.startsWith("WD_OK|") || data.startsWith("WD_NO|")) && isOwner) {
        const isOk = data.startsWith("WD_OK|");
        const wdId = data.split("|")[1];
        const wReq = withdrawals[wdId];
        if (!wReq || wReq.status !== "PENDING") {
          await answerCb(token, cbId, "⚠️ Already processed!", true);
          return res.status(200).send("OK");
        }
        const tUid = String(wReq.userId);
        const amt = numOrDef(wReq.amount, 0);
        const tp = getOrInitPlayer(players, tUid, wReq.userName, wReq.username);

        if (isOk) {
          wReq.status = "PAID";
          tp.totalWithdrawn = Number((numOrDef(tp.totalWithdrawn, 0) + amt).toFixed(2));
          addHistory(tp, `✅ UPI Withdraw Paid (#${wdId}): ₹${fmtRs(amt)}`);
          await fbRequest(dbUrl, `${basePath}/withdrawals/${wdId}`, "PUT", wReq);
          await savePlayerState(dbUrl, basePath, tUid, tp);
          await answerCb(token, cbId, "✅ Paid!", true);
          await editBotMsg(token, cUid, msgId, `✅ <b>WITHDRAWAL PAID (#${wdId})</b> | <code>${tUid}</code> | ₹${fmtRs(amt)}`);
          await sendBotMsg(token, tUid, `🎉 <b>WITHDRAWAL PAID!</b>\n🆔 <code>${wdId}</code> | 💰 ₹${fmtRs(amt)} ➔ <code>${escHtml(wReq.upiId)}</code>`, buildMainKeyboard(b, false), getActiveEffectId(b, "PARTY"), Boolean(b.antiScreenshot));
        } else {
          wReq.status = "REJECTED";
          tp.balance = Number((tp.balance + amt).toFixed(2));
          addHistory(tp, `🔄 Withdraw Refunded (#${wdId}): +₹${fmtRs(amt)}`);
          await fbRequest(dbUrl, `${basePath}/withdrawals/${wdId}`, "PUT", wReq);
          await savePlayerState(dbUrl, basePath, tUid, tp);
          await answerCb(token, cbId, "❌ Rejected & Refunded!", true);
          await editBotMsg(token, cUid, msgId, `❌ <b>WITHDRAWAL REFUNDED (#${wdId})</b> | <code>${tUid}</code>`);
          await sendBotMsg(token, tUid, `❌ <b>WITHDRAWAL REJECTED & REFUNDED</b>\n🔄 +₹${fmtRs(amt)} returned to wallet!`, buildMainKeyboard(b, false), null, Boolean(b.antiScreenshot));
        }
        return res.status(200).send("OK");
      }

      if (data.startsWith("REPLY_USR|") && isOwner) {
        p.tempSupportUid = data.split("|")[1];
        p.state = "ADM_REPLY_SUPPORT";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await answerCb(token, cbId, "Type your reply", false);
        await sendBotMsg(token, cUid, `↩️ <b>Type your reply for User <code>${p.tempSupportUid}</code>:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (data === "SET_UPI_NOW") {
        p.state = "WAIT_USER_UPI";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await answerCb(token, cbId, "Send UPI ID", false);
        await sendBotMsg(token, cUid, `🏦 <b>Send your valid UPI ID (e.g. <code>name@ybl</code>):</b>`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }

      await answerCb(token, cbId, "Done", false);
      return res.status(200).send("OK");
    }

    // ========================================================================
    // D. HANDLE TEXT, PHOTO & VIDEO MESSAGES
    // ========================================================================
    const msgObj = upd.message;
    const text = String(msgObj.text || msgObj.caption || "").trim();
    const photoArr = msgObj.photo;
    const incomingPhotoId =
      Array.isArray(photoArr) && photoArr.length > 0
        ? photoArr[photoArr.length - 1].file_id || ""
        : "";
    const incomingVideoId = msgObj.video && msgObj.video.file_id ? String(msgObj.video.file_id) : "";

    if (isBrandNew && text.startsWith("/start ")) {
      const parts = text.split(/\s+/);
      if (parts.length > 1 && parts[1].toUpperCase().startsWith("REF_")) {
        const invId = parts[1].substring(4).trim();
        if (invId && invId !== cUid) p.referredBy = invId;
      }
    }

    // 1. #44 LIVE UNLIMITED FORCE-JOIN GATE
    const joinedOk = await verifyForceJoinLive(token, b, cUid);
    if (!joinedOk) {
      await savePlayerState(dbUrl, basePath, cUid, p);
      return res.status(200).send("FORCE_JOIN");
    }

    // 2. STRICT GLOBAL 1-USER 1-DEVICE VERIFICATION GATE
    if (b.deviceVerifyEnabled !== false && !isOwner && !p.verified) {
      const vCheck = await checkUserDeviceVerification(cUid, botUsername);
      if (vCheck.banned) {
        p.banned = true;
        p.verified = false;
        p.deviceId = vCheck.deviceId;
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `🚫 <b>DIRECT BANNED (403)</b>\nReason: <code>${escHtml(vCheck.reason)}</code>`, null, null, protectUser);
        return res.status(200).send("BANNED_DEVICE");
      }
      if (vCheck.allowed && vCheck.verified) {
        p.verified = true;
        p.banned = false;
        p.deviceId = vCheck.deviceId;
        await savePlayerState(dbUrl, basePath, cUid, p);
      } else {
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `🛡️ <b>MANDATORY 1-USER 1-DEVICE VERIFICATION</b>\n━━━━━━━━━━━━━━━━━━━━\n🔒 Verify your device first to unlock <b>@${escHtml(botUsername)}</b>, or tap <b>👀 Guest Mode Preview</b> to browse rates!`,
          buildPrivateMiniAppVerifyKeyboard(cUid, botUsername),
          null,
          protectUser
        );
        return res.status(200).send("VERIFY_REQUIRED");
      }
    }

    // Credit Referral after Force-Join & Verification passed
    if (p.referredBy && !p.refCredited && b.referEnabled !== false) {
      p.refCredited = true;
      const invId = String(p.referredBy);
      const refBon = numOrDef(b.referBonus, 2);
      if (players[invId] && refBon > 0) {
        const invP = getOrInitPlayer(players, invId, "Inviter", "");
        invP.balance = Number((invP.balance + refBon).toFixed(2));
        invP.referrals = numOrDef(invP.referrals, 0) + 1;
        addHistory(invP, `👥 Referral Bonus (${cName}): +₹${fmtRs(refBon)}`);
        await savePlayerState(dbUrl, basePath, invId, invP);
        await sendBotMsg(token, invId, `🎉 <b>New Verified Referral!</b>\n👤 ${escHtml(cName)} ➔ <code>+₹${fmtRs(refBon)}</code>`, null, null, Boolean(b.antiScreenshot));
      }
    }

    if (text.toLowerCase() === "❌ cancel" || text.toLowerCase() === "/cancel") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, "❌ <b>Operation Cancelled.</b>", isOwner ? buildAdminMainKeyboard(b) : mainKb, null, protectUser);
      return res.status(200).send("OK");
    }

    if (text === "🔙 Back to Admin Panel" && isOwner) {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `👑 <b>Admin Command Deck:</b>`, buildAdminMainKeyboard(b));
      return res.status(200).send("OK");
    }

    if (text === "🔙 Back to Main Menu" || text.startsWith("/start")) {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);

      await sendCustomCommandScreen(
        token,
        cUid,
        b,
        "welcome",
        `💳 <b>WELCOME TO @{botname} — EXCHANGE & STORE!</b>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `👤 <b>User:</b> {name} (<code>{userid}</code>)\n` +
          `💰 <b>Wallet Balance:</b> <code>₹{balance}</code>\n` +
          `🛡️ <b>Device:</b> ${p.verified || isOwner ? "✅ <b>VERIFIED</b>" : "⏳ <b>Pending</b>"}\n` +
          (numOrDef(b.cashbackPct, 0) > 0 ? `🎁 <b>Store Cashback:</b> <code>${b.cashbackPct}% on every order!</code>\n` : "") +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `🔍 <i>Tip: Type <code>@${escHtml(botUsername)} </code> in any chat for Inline Search!</i>\n` +
          `👇 <b>Select an option below:</b>`,
        {
          name: escHtml(cName),
          userid: cUid,
          username: cUname ? "@" + escHtml(cUname) : "None",
          balance: fmtRs(p.balance),
          botname: escHtml(botUsername.toUpperCase())
        },
        mainKb,
        getActiveEffectId(b, "PARTY"),
        isOwner
      );
      return res.status(200).send("OK");
    }

    // ---- USER MENU BUTTONS (SUPPORTS CUSTOM RENAMED BUTTONS #2!) ----
    if (isMenuAction(text, b, "shop")) {
      const prods = getProductList(b);
      if (prods.length === 0) {
        await sendBotMsg(token, cUid, `📭 <b>No products in store right now!</b>`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }

      const cats = getCategoryList(b);
      if (cats.length > 0) {
        const ikb = cats.map((cat) => {
          const cnt = prods.filter((pr) => (pr.category || "General") === cat).length;
          return [{ text: `📂 ${cat} (${cnt} items)`, callback_data: `CAT_OPEN|${cat}` }];
        });
        const uncatCnt = prods.filter((pr) => !cats.includes(pr.category || "General")).length;
        if (uncatCnt > 0) ikb.push([{ text: `📂 General (${uncatCnt} items)`, callback_data: `CAT_OPEN|General` }]);

        await sendCustomCommandScreen(
          token,
          cUid,
          b,
          "shop",
          `🛒 <b>DIGITAL PRODUCT STORE — CATEGORIES</b>\n━━━━━━━━━━━━━━━━━━━━\n💰 <b>Your Balance:</b> <code>₹{balance}</code>\n👇 <b>Select a Category below:</b>`,
          { name: escHtml(cName), userid: cUid, balance: fmtRs(p.balance), count: String(prods.length) },
          { inline_keyboard: ikb },
          null,
          isOwner
        );
        return res.status(200).send("OK");
      }

      const ikb = prods.map((pr) => [
        { text: `🛍️ ${pr.name} — ₹${fmtRs(pr.price)} (${getProductStockCount(pr)} left)`, callback_data: `PROD_VIEW|${pr.id}` }
      ]);
      await sendCustomCommandScreen(
        token,
        cUid,
        b,
        "shop",
        `🛒 <b>DIGITAL PRODUCT STORE ({count} ITEMS)</b>\n━━━━━━━━━━━━━━━━━━━━\n💰 <b>Your Balance:</b> <code>₹{balance}</code>\n👇 <b>Tap a product below:</b>`,
        { name: escHtml(cName), userid: cUid, balance: fmtRs(p.balance), count: String(prods.length) },
        { inline_keyboard: ikb },
        null,
        isOwner
      );
      return res.status(200).send("OK");
    }

    if (isMenuAction(text, b, "sell")) {
      const cards = getCardList(b);
      if (cards.length === 0) {
        await sendBotMsg(token, cUid, `📭 <b>No Gift Cards available right now.</b>`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      p.state = "WAIT_SELL_CARD_TYPE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendCustomCommandScreen(
        token,
        cUid,
        b,
        "sell",
        `💳 <b>SELL GIFT CARD / REDEEM CODE (STEP 1 OF 3)</b>\n━━━━━━━━━━━━━━━━━━━━\n👇 <b>Select a Gift Card below:</b>`,
        { name: escHtml(cName), userid: cUid, balance: fmtRs(p.balance) },
        buildDynamicSellCardsKeyboard(b),
        null,
        isOwner
      );
      return res.status(200).send("OK");
    }

    if (isMenuAction(text, b, "topup")) {
      if (!b.topupUpiId && !b.topupQrPhoto) {
        await sendBotMsg(token, cUid, `⚠️ <b>UPI Top-Up is not configured yet!</b> Contact Admin via Support.`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      p.state = "WAIT_TOPUP_AMT";
      await savePlayerState(dbUrl, basePath, cUid, p);

      const topupCaption =
        `➕ <b>ADD WALLET FUNDS (UPI & QR TOP-UP)</b>\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `🏦 <b>UPI ID:</b> <code>${escHtml(b.topupUpiId || "Scan QR Code")}</code>\n` +
        `📉 <b>Minimum Top-Up:</b> <code>₹${fmtRs(numOrDef(b.minTopupRs, 10))}</code>\n` +
        `💰 <b>Your Balance:</b> <code>₹{balance}</code>\n\n` +
        `📌 <b>STEP 1 OF 2:</b> Pay via QR or UPI above, then <b>send the exact ₹ Amount you paid</b> below (e.g. <code>50</code>):`;

      const customTop = (b.customCommands && b.customCommands.topup) || {};
      const finalCap = customTop.text ? applyTemplateTags(customTop.text, { name: escHtml(cName), balance: fmtRs(p.balance) }) : applyTemplateTags(topupCaption, { balance: fmtRs(p.balance) });
      const qrToSend = b.topupQrPhoto || customTop.photo || "";
      if (qrToSend) {
        await sendBotPhoto(token, cUid, qrToSend, finalCap, buildCancelKeyboard(), null, protectUser);
      } else {
        await sendBotMsg(token, cUid, finalCap, buildCancelKeyboard(), null, protectUser);
      }
      return res.status(200).send("OK");
    }

    if (isMenuAction(text, b, "rates")) {
      const cards = getCardList(b);
      if (cards.length === 0) {
        await sendBotMsg(token, cUid, `📭 <b>No Gift Cards configured yet!</b>`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      let sb = `📊 <b>LIVE GIFT CARD BUYING RATES</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      cards.forEach((c, idx) => {
        sb += `${idx + 1}. <b>${escHtml(c.name)}</b> — <code>${c.rate}%</code>\n   ┗ Limits: <code>₹${fmtRs(c.min)} – ₹${fmtRs(c.max)}</code>\n`;
      });
      await sendBotMsg(token, cUid, sb, mainKb, null, protectUser);
      return res.status(200).send("OK");
    }

    if (isMenuAction(text, b, "balance")) {
      await sendCustomCommandScreen(
        token,
        cUid,
        b,
        "balance",
        `💰 <b>MY WALLET & ACCOUNT</b>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `👤 <b>Name:</b> {name} (<code>{userid}</code>)\n` +
          `💵 <b>Available Balance:</b> <code>₹{balance}</code>\n` +
          `🎁 <b>Cashback Earned:</b> <code>₹${fmtRs(p.totalCashbackRs)}</code>\n` +
          `💳 <b>Cards Sold:</b> <code>${numOrDef(p.cardsSoldCount, 0)}</code> | 🛒 <b>Bought:</b> <code>${numOrDef(p.productsBoughtCount, 0)}</code>\n` +
          `📤 <b>Total Withdrawn:</b> <code>₹${fmtRs(p.totalWithdrawn)}</code>\n` +
          `🏦 <b>Saved UPI ID:</b> <code>${escHtml(p.upiId || "Not Set")}</code>`,
        { name: escHtml(cName), userid: cUid, balance: fmtRs(p.balance) },
        { inline_keyboard: [[{ text: "🏦 Set / Change UPI ID", callback_data: "SET_UPI_NOW" }]] },
        null,
        isOwner
      );
      return res.status(200).send("OK");
    }

    if (isMenuAction(text, b, "withdraw")) {
      if (!p.upiId) {
        p.state = "WAIT_USER_UPI";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `🏦 <b>LINK YOUR UPI ID FIRST</b>\n👇 <b>Send your UPI ID (e.g. <code>name@ybl</code>):</b>`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }
      p.state = "WAIT_WD_AMT";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendCustomCommandScreen(
        token,
        cUid,
        b,
        "withdraw",
        `💸 <b>WITHDRAW TO UPI (<code>${escHtml(p.upiId)}</code>)</b>\n━━━━━━━━━━━━━━━━━━━━\n💰 <b>Balance:</b> <code>₹{balance}</code>\n📉 <b>Min:</b> <code>₹${fmtRs(numOrDef(b.minWithdraw, 10))}</code> | 📈 <b>Max:</b> <code>₹${fmtRs(numOrDef(b.maxWithdraw, 10000))}</code>\n\n👇 <b>Enter ₹ amount to withdraw:</b>`,
        { name: escHtml(cName), userid: cUid, balance: fmtRs(p.balance) },
        buildCancelKeyboard(),
        null,
        isOwner
      );
      return res.status(200).send("OK");
    }

    if (isMenuAction(text, b, "verify")) {
      await sendBotMsg(
        token,
        cUid,
        p.verified
          ? `✅ <b>Your Device is Already Verified!</b>\n📱 Device ID: <code>${escHtml(p.deviceId)}</code>`
          : `🛡️ <b>Verify your device inside the private Mini App below:</b>`,
        p.verified ? mainKb : buildPrivateMiniAppVerifyKeyboard(cUid, botUsername),
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (isMenuAction(text, b, "history")) {
      const h = Array.isArray(p.history) ? p.history : [];
      let sb = `📜 <b>MY ORDERS & WALLET HISTORY</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (h.length === 0) sb += `<i>No records yet.</i>`;
      else h.slice(0, 15).forEach((line) => { sb += `• ${escHtml(line)}\n`; });
      await sendBotMsg(token, cUid, sb, mainKb, null, protectUser);
      return res.status(200).send("OK");
    }

    if (isMenuAction(text, b, "daily")) {
      if (b.dailyEnabled === false) {
        await sendBotMsg(token, cUid, `⚠️ <b>Daily Bonus is turned OFF by Admin.</b>`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      const now = Date.now();
      if (now - numOrDef(p.lastDaily, 0) < 24 * 60 * 60 * 1000) {
        await sendBotMsg(token, cUid, `⏳ <b>Daily Bonus already claimed today!</b>`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      const dBon = numOrDef(b.dailyBonus, 1);
      p.lastDaily = now;
      p.balance = Number((p.balance + dBon).toFixed(2));
      addHistory(p, `🎁 Daily Bonus: +₹${fmtRs(dBon)}`);
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🎁 <b>Daily Bonus Claimed: +₹${fmtRs(dBon)}!</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>`, mainKb, getActiveEffectId(b, "PARTY"), protectUser);
      return res.status(200).send("OK");
    }

    if (isMenuAction(text, b, "refer")) {
      if (b.referEnabled === false) {
        await sendBotMsg(token, cUid, `⚠️ <b>Refer & Earn is turned OFF by Admin.</b>`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      const link = `https://t.me/${botUsername}?start=REF_${cUid}`;
      await sendBotMsg(
        token,
        cUid,
        `👥 <b>REFER & EARN</b>\n━━━━━━━━━━━━━━━━━━━━\n🔗 <b>Your Link:</b>\n<code>${link}</code>\n\n🎁 <b>Per Referral:</b> <code>₹${fmtRs(numOrDef(b.referBonus, 2))}</code>\n👥 <b>Total Referrals:</b> <code>${numOrDef(p.referrals, 0)}</code>`,
        mainKb,
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (isMenuAction(text, b, "promo")) {
      p.state = "WAIT_PROMO_CODE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendCustomCommandScreen(
        token,
        cUid,
        b,
        "promo",
        `🎟️ <b>REDEEM PROMO / GIFT CODE</b>\n👇 <b>Send your Promo Code below:</b>`,
        { name: escHtml(cName), userid: cUid, balance: fmtRs(p.balance) },
        buildCancelKeyboard(),
        null,
        isOwner
      );
      return res.status(200).send("OK");
    }

    // ---- #47 HELP / SUPPORT (WITH AI AUTO-SUPPORT ASSISTANT!) ----
    if (isMenuAction(text, b, "support")) {
      const aiOn = Boolean(b.aiSupport && b.aiSupport.enabled && b.aiSupport.apiKey);
      p.state = aiOn ? "WAIT_AI_SUPPORT_Q" : "WAIT_SUPPORT_HUMAN_MSG";
      await savePlayerState(dbUrl, basePath, cUid, p);

      await sendCustomCommandScreen(
        token,
        cUid,
        b,
        "support",
        aiOn
          ? `🤖 <b>AI AUTO-SUPPORT ASSISTANT (${escHtml(b.aiSupport.model || "gemini-3.5-flash-lite")})</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `Ask me anything about Gift Card rates, products, top-up, or withdrawals — I will reply instantly!\n\n` +
            `👇 <b>Type your question below (or tap '👨‍💻 Talk to Human Admin'):</b>`
          : `🆘 <b>HELP & SUPPORT</b>\n👇 <b>Type your message below and Admin will reply directly:</b>`,
        { name: escHtml(cName), userid: cUid, balance: fmtRs(p.balance) },
        aiOn
          ? { inline_keyboard: [[{ text: "👨‍💻 Talk to Human Admin", callback_data: "SUPPORT_HUMAN" }]] }
          : buildCancelKeyboard(),
        null,
        isOwner
      );
      return res.status(200).send("OK");
    }

    // ========================================================================
    // E. OWNER 5-HUB ADMIN PANEL NAVIGATION & ACTIONS
    // ========================================================================
    if (isOwner) {
      if (text === "👑 Admin Panel" || text === "/admin") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        const pendS = Object.values(sellOrders).filter((o) => o && o.status === "PENDING").length;
        const pendT = Object.values(topupRequests).filter((t) => t && t.status === "PENDING").length;
        const pendW = Object.values(withdrawals).filter((w) => w && w.status === "PENDING").length;

        await sendBotMsg(
          token,
          cUid,
          `👑 <b>MASTER ADMIN COMMAND HUB (@${escHtml(botUsername)})</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `💎 <b>Plan:</b> ${hasPremium ? "👑 <b>PREMIUM PRO ACTIVE</b>" : "🟢 <b>FREE TIER</b>"}\n` +
            `👥 <b>Users:</b> <code>${Object.keys(players).length}</code> | 💳 <b>Cards:</b> <code>${getCardList(b).length}</code> | 🛍️ <b>Products:</b> <code>${getProductList(b).length}</code>\n` +
            `⏳ <b>Pending:</b> Sells <code>${pendS}</code> • Top-Ups <code>${pendT}</code> • Withdraws <code>${pendW}</code>`,
          buildAdminMainKeyboard(b),
          getActiveEffectId(b, "FIRE")
        );
        return res.status(200).send("OK");
      }

      // ---- 5 SUB-HUB OPENERS ----
      if (text === "🛍️ Store, Categories & Cashback") {
        if (!hasPremium && cUid !== MASTER_ADMIN) { await sendPremiumRequiredWall(token, cUid, b, "Store & Categories"); return res.status(200).send("OK"); }
        await sendBotMsg(token, cUid, `🛍️ <b>STORE, CATEGORIES & CASHBACK HUB</b>\nCategories: <code>${getCategoryList(b).length}</code> | Products: <code>${getProductList(b).length}</code> | Cashback: <code>${numOrDef(b.cashbackPct, 0)}%</code>`, buildAdminStoreKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text === "💳 Cards, Top-Up & Payouts") {
        await sendBotMsg(token, cUid, `💳 <b>CARDS, UPI TOP-UP & PAYOUTS HUB</b>\nTop-Up UPI: <code>${escHtml(b.topupUpiId || "Not Set")}</code> | QR: ${b.topupQrPhoto ? "✅" : "❌"}`, buildAdminCardsAndPaymentsKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "🎨 UI, Commands, Effects & AI") {
        if (!hasPremium && cUid !== MASTER_ADMIN) { await sendPremiumRequiredWall(token, cUid, b, "UI, Commands & AI Hub"); return res.status(200).send("OK"); }
        await sendBotMsg(token, cUid, `🎨 <b>UI, COMMANDS, EFFECTS & AI HUB</b>\nAI Model: <code>${escHtml(b.aiSupport?.model || "gemini-3.5-flash-lite")}</code> | Custom Cmds: <code>${Object.keys(b.customUserCmds || {}).length}</code>`, buildAdminUiAndAiKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text === "📢 Broadcast, Channels & Alerts") {
        await sendBotMsg(token, cUid, `📢 <b>BROADCAST, CHANNELS & ALERTS HUB</b>\nForce Channels: <code>${(b.channels || []).length}</code> | Scheduled Broadcasts: <code>${Object.values(node.scheduledBroadcasts || {}).filter((x) => x?.status === "SCHEDULED").length}</code>`, buildAdminBroadcastAndChannelsKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text === "🛡️ Security, Users & Backup") {
        await sendBotMsg(token, cUid, `🛡️ <b>SECURITY, USERS & CLOUD BACKUP HUB</b>`, buildAdminSecurityAndBackupKeyboard(b));
        return res.status(200).send("OK");
      }

      // ---- PREMIUM STATUS / UNLOCK ----
      if (text === "💎 Unlock Premium" || text === "👑 Premium Status (ACTIVE)") {
        if (hasPremium) {
          const expStr = b.premiumExpiresAt > 0 ? new Date(b.premiumExpiresAt).toLocaleDateString("en-IN") : "LIFETIME ♾️";
          await sendBotMsg(token, cUid, `👑 <b>PREMIUM PRO ACTIVE!</b>\nExpiry: <code>${expStr}</code>\nAll 16+ Pro Modules Unlocked!`, buildAdminMainKeyboard(b), getActiveEffectId(b, "PARTY"));
          return res.status(200).send("OK");
        }
        p.state = "ADM_UNLOCK_PREMIUM_KEY";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `💎 <b>Send Premium Activation Key</b> (or unlock from Main Bot Maker):`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      // ---- #40 1-CLICK CLOUD BACKUP & EXPORT ----
      if (text === "💾 1-Click Cloud Backup Export") {
        if (!hasPremium && cUid !== MASTER_ADMIN) { await sendPremiumRequiredWall(token, cUid, b, "1-Click Cloud Backup Export"); return res.status(200).send("OK"); }
        await sendBotMsg(token, cUid, `⏳ <b>Generating full Cloud JSON Backup...</b>`, buildAdminSecurityAndBackupKeyboard(b));
        const safeBackup = { ...node, exportedAt: new Date().toISOString() };
        if (safeBackup.botConfig) {
          safeBackup.botConfig = { ...safeBackup.botConfig, token: "[REDACTED_FOR_SAFETY]" };
        }
        const fname = `backup_${botUsername}_${Date.now()}.json`;
        const docRes = await sendJsonBackupDocument(
          token,
          cUid,
          fname,
          safeBackup,
          `💾 <b>1-CLICK CLOUD BACKUP COMPLETE!</b>\n👥 Users: <code>${Object.keys(players).length}</code> | 🛍️ Products: <code>${getProductList(b).length}</code> | 💳 Cards: <code>${getCardList(b).length}</code>`
        );
        if (!docRes || !docRes.ok) {
          await sendBotMsg(token, cUid, `⚠️ Backup export failed: <code>${escHtml(docRes?.description || "Error")}</code>`, buildAdminSecurityAndBackupKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      // ---- #11 CATEGORIES MANAGER ----
      if (text === "📂 Manage Categories") {
        p.state = "ADM_MANAGE_CATS";
        await savePlayerState(dbUrl, basePath, cUid, p);
        const cats = getCategoryList(b);
        let sb = `📂 <b>PRODUCT CATEGORIES (${cats.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        if (cats.length === 0) sb += `<i>No categories yet.</i>\n`;
        else cats.forEach((c, i) => { sb += `${i + 1}. <b>${escHtml(c)}</b>\n`; });
        sb += `\n👇 <b>Send a new Category Name to ADD</b> (e.g. <code>🎮 Gaming</code>) OR send <code>DEL 1</code> to delete category #1:`;
        await sendBotMsg(token, cUid, sb, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      // ---- #28 AUTOMATIC PURCHASE CASHBACK ----
      if (text.startsWith("💸 Cashback:")) {
        p.state = "ADM_SET_CASHBACK";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `💸 <b>SET AUTOMATIC PURCHASE CASHBACK (%)</b>\nCurrent: <code>${numOrDef(b.cashbackPct, 0)}%</code>\n👇 <b>Send Cashback % (0 to 50, e.g. <code>5</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      // ---- UPI & QR CODE TOP-UP SETUP ----
      if (text === "💳 Setup Top-Up UPI & QR") {
        p.state = "ADM_TOPUP_UPI";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `💳 <b>SETUP TOP-UP (STEP 1 OF 3)</b>\nCurrent UPI: <code>${escHtml(b.topupUpiId || "Not Set")}</code>\n👇 <b>Send your UPI ID (e.g. <code>Kumarkor@fam</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "🧾 Pending Top-Ups") {
        const pendT = Object.values(topupRequests).filter((t) => t && t.status === "PENDING");
        if (pendT.length === 0) {
          await sendBotMsg(token, cUid, `✅ <b>No pending Top-Up requests!</b>`, buildAdminCardsAndPaymentsKeyboard());
          return res.status(200).send("OK");
        }
        for (const t of pendT.slice(0, 6)) {
          await sendBotMsg(
            token,
            cUid,
            `🧾 <b>PENDING TOP-UP (#${t.id})</b>\n👤 ${escHtml(t.userName)} (<code>${t.userId}</code>)\n💰 Amount: <code>₹${fmtRs(t.amount)}</code>\n🧾 UTR: <code>${escHtml(t.utr)}</code>`,
            {
              inline_keyboard: [[
                { text: `✅ Approve +₹${fmtRs(t.amount)}`, callback_data: `TOPUP_OK|${t.id}` },
                { text: "❌ Reject", callback_data: `TOPUP_NO|${t.id}` }
              ]]
            }
          );
        }
        return res.status(200).send("OK");
      }

      // ---- #14 BLOCKED REDEEM CODES LIST & UNBLOCK ----
      if (text === "🚫 Blocked Redeem Codes") {
        const keys = Object.keys(blockedCodes);
        if (keys.length === 0) {
          await sendBotMsg(token, cUid, `✅ <b>No blocked redeem codes!</b>`, buildAdminCardsAndPaymentsKeyboard());
          return res.status(200).send("OK");
        }
        p.state = "ADM_UNBLOCK_CODE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        let sb = `🚫 <b>PERMANENTLY BLOCKED REDEEM CODES (${keys.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        keys.slice(0, 20).forEach((k, i) => {
          sb += `${i + 1}. <code>${escHtml(blockedCodes[k].code)}</code> (${escHtml(blockedCodes[k].cardType || "")})\n`;
        });
        sb += `\n👇 <b>Send exact Code to UNBLOCK (or tap ❌ Cancel):</b>`;
        await sendBotMsg(token, cUid, sb, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      // ---- #47 AI AUTO-SUPPORT SETUP ----
      if (text.startsWith("🤖 AI Support:")) {
        if (!b.aiSupport) b.aiSupport = { enabled: false, apiKey: "", model: "gemini-3.5-flash-lite", systemPrompt: "" };
        b.aiSupport.enabled = !b.aiSupport.enabled;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `🤖 <b>AI Auto-Support Assistant:</b> ${b.aiSupport.enabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminUiAndAiKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text === "🔑 Setup AI Key & Model") {
        p.state = "ADM_AI_KEY";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `🤖 <b>SETUP AI AUTO-SUPPORT (STEP 1 OF 2)</b>\nCurrent Model: <code>${escHtml(b.aiSupport?.model || "gemini-3.5-flash-lite")}</code>\nAPI Key: <code>${b.aiSupport?.apiKey ? "SET ✅" : "NOT SET"}</code>\n\n👇 <b>Send your Google Gemini API Key (or type <code>KEEP</code>):</b>`,
          buildCancelKeyboard()
        );
        return res.status(200).send("OK");
      }

      // ---- #7 UNLIMITED CUSTOM COMMANDS ----
      if (text === "⚡ Unlimited Custom Commands") {
        p.state = "ADM_CCMD_MANAGE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        const ccmds = b.customUserCmds || {};
        const cKeys = Object.keys(ccmds);
        let sb = `⚡ <b>UNLIMITED CUSTOM COMMANDS (${cKeys.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        if (cKeys.length === 0) sb += `<i>No custom commands yet.</i>\n`;
        else cKeys.forEach((k, i) => { sb += `${i + 1}. <code>${escHtml(ccmds[k].trigger)}</code> ${ccmds[k].photo ? "📸" : ""}\n`; });
        sb += `\n👇 <b>To ADD:</b> Send <code>TRIGGER | REPLY TEXT</code> (e.g. <code>/rules | No fake codes allowed!</code>)\n👇 <b>To DELETE:</b> Send <code>DEL /rules</code>`;
        await sendBotMsg(token, cUid, sb, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      // ---- #2 RENAME MENU BUTTONS ----
      if (text === "🏷️ Rename Menu Buttons") {
        p.state = "ADM_RENAME_MENU";
        await savePlayerState(dbUrl, basePath, cUid, p);
        const lbls = getMenuLabels(b);
        let sb = `🏷️ <b>RENAME MAIN MENU BUTTONS</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        Object.keys(DEFAULT_MENU_LABELS).forEach((k) => {
          sb += `• <code>${k}</code> ➔ <b>${escHtml(lbls[k])}</b>\n`;
        });
        sb += `\n👇 <b>Send <code>KEY | NEW NAME</code></b> (e.g. <code>sell | 🔥 Sell Codes</code>) or send <code>RESET</code>:`;
        await sendBotMsg(token, cUid, sb, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      // ---- #3 MENU LAYOUT EDITOR (1 / 2 / 3 COLS) ----
      if (text.startsWith("📐 Menu Layout:")) {
        const curC = parseInt(b.menuColumns || 2, 10) || 2;
        b.menuColumns = curC === 2 ? 3 : curC === 3 ? 1 : 2;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `📐 <b>Main Menu Layout switched to:</b> <code>${b.menuColumns} Button(s) Per Row</code>!`, buildAdminUiAndAiKeyboard(b));
        return res.status(200).send("OK");
      }

      // ---- #8 TELEGRAM MESSAGE EFFECTS SELECTOR ----
      if (text.startsWith("✨ Effect:")) {
        const order = ["PARTY", "FIRE", "HEART", "LIKE", "OFF"];
        const curE = String(b.defaultEffect || "PARTY").toUpperCase();
        const nextE = order[(order.indexOf(curE) + 1) % order.length];
        b.defaultEffect = nextE;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `✨ <b>Bot Celebration Effect set to:</b> <code>${nextE}</code>!`, buildAdminUiAndAiKeyboard(b), getActiveEffectId(b, "PARTY"));
        return res.status(200).send("OK");
      }

      // ---- #41 & #42 PHOTO / VIDEO + BUTTON + SCHEDULED BROADCAST ----
      if (text === "📢 Photo/Video + Btn Broadcast") {
        p.state = "ADM_BCAST_MEDIA";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `📢 <b>PRO BROADCAST (STEP 1 OF 3)</b>\n👇 <b>Send Text, a Photo with Caption, OR a Video with Caption:</b>`,
          buildCancelKeyboard()
        );
        return res.status(200).send("OK");
      }

      if (text === "⏰ Scheduled Broadcasts") {
        const scheds = Object.values(node.scheduledBroadcasts || {}).filter((x) => x && x.status === "SCHEDULED");
        let sb = `⏰ <b>SCHEDULED BROADCASTS (${scheds.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        if (scheds.length === 0) sb += `<i>No pending scheduled broadcasts. Use '📢 Photo/Video + Btn Broadcast' to schedule one!</i>`;
        else scheds.forEach((s, i) => { sb += `${i + 1}. <b>#${s.id}</b> at <code>${escHtml(s.sendAtLabel)}</code>\n   💬 ${escHtml(String(s.text || "").slice(0, 60))}\n\n`; });
        await sendBotMsg(token, cUid, sb, buildAdminBroadcastAndChannelsKeyboard(b));
        return res.status(200).send("OK");
      }

      // ---- #44 UNLIMITED FORCE-JOIN CHANNELS LIST & REMOVE ----
      if (text.startsWith("📋 Force Channels")) {
        const chs = Array.isArray(b.channels) ? b.channels : [];
        let sb = `📋 <b>FORCE-JOIN CHANNELS (${chs.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        if (chs.length === 0) sb += `<i>No force-join channels added.</i>`;
        else chs.forEach((c, i) => { sb += `${i + 1}. <code>${escHtml(c.chatId)}</code> — ${escHtml(c.link)}\n`; });
        await sendBotMsg(token, cUid, sb, buildAdminBroadcastAndChannelsKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text === "🗑️ Remove Force Channel") {
        const chs = Array.isArray(b.channels) ? b.channels : [];
        if (chs.length === 0) {
          await sendBotMsg(token, cUid, `📭 <b>No force-join channels to remove.</b>`, buildAdminBroadcastAndChannelsKeyboard(b));
          return res.status(200).send("OK");
        }
        p.state = "ADM_REM_FORCE_CH";
        await savePlayerState(dbUrl, basePath, cUid, p);
        let sb = `🗑️ <b>REMOVE FORCE CHANNEL</b>\n`;
        chs.forEach((c, i) => { sb += `${i + 1}. <code>${escHtml(c.chatId)}</code>\n`; });
        sb += `\n👇 <b>Send Channel Number (e.g. <code>1</code>) or <code>ALL</code> to clear all:</b>`;
        await sendBotMsg(token, cUid, sb, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      // ---- PRODUCT MANAGER TRIGGERS ----
      if (text === "➕ Add Product") {
        p.state = "ADM_PROD_ADD_NAME";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `➕ <b>ADD PRODUCT (STEP 1 OF 6)</b>\n👇 <b>Send Product Name:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "📦 All Products List") {
        const prods = getProductList(b);
        if (prods.length === 0) {
          await sendBotMsg(token, cUid, `📭 <b>No products added yet!</b>`, buildAdminStoreKeyboard(b));
          return res.status(200).send("OK");
        }
        let sb = `📦 <b>ALL STORE PRODUCTS (${prods.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        prods.forEach((pr, i) => {
          sb += `<b>${i + 1}. ${escHtml(pr.name)}</b> [${escHtml(pr.category || "General")}] — <code>₹${fmtRs(pr.price)}</code>\n   ┗ 📦 Stock: <code>${getProductStockCount(pr)}</code> | 📸 Photo: ${pr.photo ? "✅" : "❌"}\n`;
        });
        await sendBotMsg(token, cUid, sb, buildAdminStoreKeyboard(b));
        return res.status(200).send("OK");
      }

      if (
        text === "✏️ Product Name Edit" ||
        text === "💲 Product Price Edit" ||
        text === "📝 Product Description Edit" ||
        text === "📸 Product Photo Edit" ||
        text === "📦 Stock Edit" ||
        text === "🗑️ Delete Product"
      ) {
        const prods = getProductList(b);
        if (prods.length === 0) {
          await sendBotMsg(token, cUid, `📭 <b>Add a product first!</b>`, buildAdminStoreKeyboard(b));
          return res.status(200).send("OK");
        }
        const modeMap = {
          "✏️ Product Name Edit": "NAME",
          "💲 Product Price Edit": "PRICE",
          "📝 Product Description Edit": "DESC",
          "📸 Product Photo Edit": "PHOTO",
          "📦 Stock Edit": "STOCK",
          "🗑️ Delete Product": "DELETE"
        };
        p.tmpProdEditMode = modeMap[text];
        p.state = "ADM_PROD_PICK_INDEX";
        await savePlayerState(dbUrl, basePath, cUid, p);
        let sb = `🛍️ <b>${escHtml(text.toUpperCase())}</b>\n`;
        prods.forEach((pr, i) => { sb += `<b>${i + 1}. ${escHtml(pr.name)}</b> — ₹${fmtRs(pr.price)} (Stock: ${getProductStockCount(pr)})\n`; });
        sb += `\n👇 <b>Send Product Number (1–${prods.length}):</b>`;
        await sendBotMsg(token, cUid, sb, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "💳 Payment Message Edit" || text === "🎉 Order Success Message Edit") {
        p.tmpEditCmdKey = text.includes("Payment") ? "payment" : "orderSuccess";
        p.state = "ADM_CMD_EDIT_TEXT";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `✏️ <b>Send new HTML Text for ${escHtml(EDITABLE_COMMAND_KEYS[p.tmpEditCmdKey])}</b> (or <code>RESET</code>):`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "🎨 Edit Commands & Photos") {
        await sendBotMsg(token, cUid, `🎨 <b>SELECT A COMMAND TO EDIT TEXT & PHOTO/VIDEO:</b>`, buildCommandEditorKeyboard());
        return res.status(200).send("OK");
      }

      if (text.startsWith("✏️ Edit: ")) {
        const label = text.replace("✏️ Edit: ", "").trim();
        let foundKey = "";
        for (const [k, v] of Object.entries(EDITABLE_COMMAND_KEYS)) {
          if (v === label) { foundKey = k; break; }
        }
        if (foundKey) {
          p.tmpEditCmdKey = foundKey;
          p.state = "ADM_CMD_EDIT_TEXT";
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, cUid, `🎨 <b>EDIT ${escHtml(label)} (STEP 1 OF 2)</b>\n👇 Send new HTML Text (or <code>KEEP</code> / <code>RESET</code>):`, buildCancelKeyboard());
          return res.status(200).send("OK");
        }
      }

      if (text === "🔔 Notification Settings") {
        const n = getNotifySettings(b);
        await sendBotMsg(token, cUid, `🔔 <b>NOTIFICATION CONTROL CENTER</b>\nLog Channel: <code>${escHtml(n.logChannel || "Owner DM Only")}</code>`, buildNotificationsKeyboard(b));
        return res.status(200).send("OK");
      }

      if (
        text.startsWith("👋 Welcome Notify:") ||
        text.startsWith("🛒 Purchase Notify:") ||
        text.startsWith("💳 Payment Notify:") ||
        text.startsWith("🎟️ Redeem Notify:") ||
        text.startsWith("👑 Admin Notify:")
      ) {
        const n = getNotifySettings(b);
        if (text.startsWith("👋 Welcome")) n.welcome = !n.welcome;
        else if (text.startsWith("🛒 Purchase")) n.purchase = !n.purchase;
        else if (text.startsWith("💳 Payment")) n.payment = !n.payment;
        else if (text.startsWith("🎟️ Redeem")) n.redeem = !n.redeem;
        else if (text.startsWith("👑 Admin")) n.adminMaster = !n.adminMaster;
        b.notifications = n;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `✅ <b>Notification Setting Saved!</b>`, buildNotificationsKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text === "📡 Set Log Channel") {
        p.state = "ADM_SET_LOG_CH";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📡 <b>Send Log Channel <code>@username</code> or <code>-100...</code> (or <code>CLEAR</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      // ---- SECURITY TOGGLES ----
      if (text.startsWith("🛡️ Anti-Screenshot:")) {
        if (!hasPremium && cUid !== MASTER_ADMIN) { await sendPremiumRequiredWall(token, cUid, b, "Anti-Screenshot"); return res.status(200).send("OK"); }
        b.antiScreenshot = !b.antiScreenshot;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `🛡️ <b>Anti-Screenshot & Forward Lock:</b> ${b.antiScreenshot ? "🟢 ON" : "🔴 OFF"}`, buildAdminSecurityAndBackupKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text.startsWith("🚦 Anti-Spam:")) {
        b.antiSpamEnabled = b.antiSpamEnabled === false ? true : false;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `🚦 <b>Anti-Spam Flood Limiter:</b> ${b.antiSpamEnabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminSecurityAndBackupKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text.startsWith("🛡️ Device Verify:")) {
        b.deviceVerifyEnabled = b.deviceVerifyEnabled === false ? true : false;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `🛡️ <b>Strict Device Verify:</b> ${b.deviceVerifyEnabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminSecurityAndBackupKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text.startsWith("🛠️ Maintenance:")) {
        b.maintenance = !b.maintenance;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `🛠️ <b>Maintenance:</b> ${b.maintenance ? "🔴 ON" : "🟢 OFF"}`, buildAdminSecurityAndBackupKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text.startsWith("🎁 Daily Bonus:")) {
        b.dailyEnabled = b.dailyEnabled === false ? true : false;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `🎁 <b>Daily Bonus:</b> ${b.dailyEnabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminSecurityAndBackupKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text.startsWith("👥 Refer:")) {
        b.referEnabled = b.referEnabled === false ? true : false;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `👥 <b>Refer & Earn:</b> ${b.referEnabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminSecurityAndBackupKeyboard(b));
        return res.status(200).send("OK");
      }

      // ---- CARDS & PAYOUT TRIGGERS ----
      if (text === "➕ Add New Card") {
        p.state = "ADM_ADD_CARD_NAME";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `➕ <b>ADD GIFT CARD (STEP 1 OF 3)</b>\n👇 Send Card Name:`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "✏️ Edit Card Rate/Min/Max") {
        const cards = getCardList(b);
        if (cards.length === 0) { await sendBotMsg(token, cUid, `📭 <b>No cards yet!</b>`, buildAdminCardsAndPaymentsKeyboard()); return res.status(200).send("OK"); }
        p.state = "ADM_EDIT_CARD";
        await savePlayerState(dbUrl, basePath, cUid, p);
        let cTxt = `✏️ <b>EDIT CARD RATE (%), MIN & MAX</b>\n`;
        cards.forEach((c, i) => { cTxt += `${i + 1}. <b>${escHtml(c.name)}</b> — ${c.rate}% (₹${fmtRs(c.min)}–₹${fmtRs(c.max)})\n`; });
        cTxt += `\n👇 Send <code>NO RATE%</code> or <code>NO RATE% MIN MAX</code>:`;
        await sendBotMsg(token, cUid, cTxt, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "🗑️ Remove Card") {
        const cards = getCardList(b);
        if (cards.length === 0) { await sendBotMsg(token, cUid, `📭 <b>No cards!</b>`, buildAdminCardsAndPaymentsKeyboard()); return res.status(200).send("OK"); }
        p.state = "ADM_REM_CARD";
        await savePlayerState(dbUrl, basePath, cUid, p);
        let rTxt = `🗑️ <b>SEND CARD NUMBER TO REMOVE:</b>\n`;
        cards.forEach((c, i) => { rTxt += `${i + 1}. <b>${escHtml(c.name)}</b>\n`; });
        await sendBotMsg(token, cUid, rTxt, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "📋 All Cards List") {
        const cards = getCardList(b);
        let sb = `📋 <b>CARDS (${cards.length})</b>\n`;
        if (cards.length === 0) sb += `<i>None yet.</i>`;
        else cards.forEach((c, i) => { sb += `${i + 1}. <b>${escHtml(c.name)}</b> — ${c.rate}% (₹${fmtRs(c.min)}–₹${fmtRs(c.max)})\n`; });
        await sendBotMsg(token, cUid, sb, buildAdminCardsAndPaymentsKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "📥 Pending Sell Orders") {
        const pend = Object.values(sellOrders).filter((o) => o && o.status === "PENDING");
        if (pend.length === 0) { await sendBotMsg(token, cUid, `✅ <b>No pending cards!</b>`, buildAdminCardsAndPaymentsKeyboard()); return res.status(200).send("OK"); }
        for (const o of pend.slice(0, 6)) {
          await sendBotMsg(
            token,
            cUid,
            `💳 <b>PENDING CARD (#${o.id})</b>\nCard: <b>${escHtml(o.cardType)}</b> (₹${fmtRs(o.faceValue)} @ ${o.ratePct}% ➔ ₹${fmtRs(o.payoutAmount)})\n🔑 Code: <code>${escHtml(o.redeemCode)}</code>\n👤 ${escHtml(o.userName)} (<code>${o.userId}</code>)`,
            {
              inline_keyboard: [
                [
                  { text: `✅ Real (+₹${fmtRs(o.payoutAmount)})`, callback_data: `SELL_REAL|${o.id}` },
                  { text: "❌ Reject (Retry)", callback_data: `SELL_FAKE|${o.id}` }
                ],
                [{ text: "🚫 Reject & Block Code Forever", callback_data: `SELL_BLOCK|${o.id}` }]
              ]
            }
          );
        }
        return res.status(200).send("OK");
      }

      if (text === "💸 Pending Withdrawals") {
        const pendW = Object.values(withdrawals).filter((w) => w && w.status === "PENDING");
        if (pendW.length === 0) { await sendBotMsg(token, cUid, `✅ <b>No pending withdrawals!</b>`, buildAdminCardsAndPaymentsKeyboard()); return res.status(200).send("OK"); }
        for (const w of pendW.slice(0, 6)) {
          await sendBotMsg(
            token,
            cUid,
            `💸 <b>PENDING WITHDRAW (#${w.id})</b>\n👤 ${escHtml(w.userName)} (<code>${w.userId}</code>)\n💰 ₹${fmtRs(w.amount)} ➔ <code>${escHtml(w.upiId)}</code>`,
            {
              inline_keyboard: [[
                { text: `✅ Mark Paid (₹${fmtRs(w.amount)})`, callback_data: `WD_OK|${w.id}` },
                { text: "❌ Reject & Refund", callback_data: `WD_NO|${w.id}` }
              ]]
            }
          );
        }
        return res.status(200).send("OK");
      }

      if (text === "📢 Add Public Channel") {
        p.state = "ADM_ADD_PUB_CH";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📢 <b>Send Public Channel <code>@username</code>:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "🔒 Add Private Channel") {
        p.state = "ADM_ADD_PRIV_CH";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `🔒 <b>Send <code>-100CHAT_ID https://t.me/+INVITE_LINK</code>:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "📉 Set Min/Max Withdraw") {
        p.state = "ADM_SET_WD";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📉 <b>Send <code>MIN MAX</code> (e.g. <code>10 5000</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "💰 Add / Cut User ₹") {
        p.state = "ADM_MOD_BAL";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `💰 <b>Send <code>USER_ID AMOUNT</code> (e.g. <code>7335163273 50</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "🎁 Set Daily & Refer ₹") {
        p.state = "ADM_SET_BON";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `🎁 <b>Send <code>DAILY_RS REFER_RS</code> (e.g. <code>1 2</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "🎟️ Create Promo Code") {
        p.state = "ADM_MAKE_PROMO";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `🎟️ <b>Send <code>CODE AMOUNT_RS MAX_USES</code> (e.g. <code>WIN10 10 20</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "🚫 Ban / Unban User") {
        p.state = "ADM_BAN";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `🚫 <b>Send Target User ID to Ban/Unban:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "📈 Bot Statistics") {
        const allU = Object.values(players);
        const prods = getProductList(b);
        const stockSum = prods.reduce((acc, pr) => acc + getProductStockCount(pr), 0);
        const revSum = Object.values(storeOrders).reduce((acc, o) => acc + numOrDef(o?.price, 0), 0);
        const topupSum = Object.values(topupRequests).filter((t) => t?.status === "APPROVED").reduce((acc, t) => acc + numOrDef(t.amount, 0), 0);
        const paidSum = Object.values(withdrawals).filter((w) => w?.status === "PAID").reduce((acc, w) => acc + numOrDef(w.amount, 0), 0);

        await sendBotMsg(
          token,
          cUid,
          `📈 <b>COMPREHENSIVE BOT STATISTICS</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `💎 <b>Plan:</b> ${hasPremium ? "👑 PREMIUM PRO" : "🟢 FREE"}\n` +
            `👥 <b>Total Users:</b> <code>${allU.length}</code> (✅ ${allU.filter((u) => u?.verified).length} Verified | 🚫 ${allU.filter((u) => u?.banned).length} Banned)\n` +
            `💳 <b>Cards:</b> <code>${getCardList(b).length}</code> | 🚫 <b>Blocked Codes:</b> <code>${Object.keys(blockedCodes).length}</code>\n` +
            `📂 <b>Categories:</b> <code>${getCategoryList(b).length}</code> | 🛍️ <b>Products:</b> <code>${prods.length}</code> (📦 Stock: ${stockSum})\n` +
            `🛒 <b>Store Revenue:</b> <code>₹${fmtRs(revSum)}</code> | 💸 <b>Cashback Rate:</b> <code>${numOrDef(b.cashbackPct, 0)}%</code>\n` +
            `➕ <b>Approved Top-Ups:</b> <code>₹${fmtRs(topupSum)}</code> | 📤 <b>Paid Withdraws:</b> <code>₹${fmtRs(paidSum)}</code>\n` +
            `🤖 <b>AI Support:</b> ${b.aiSupport?.enabled ? `🟢 ON (${escHtml(b.aiSupport.model)})` : "🔴 OFF"}`,
          buildAdminMainKeyboard(b)
        );
        return res.status(200).send("OK");
      }
    }

    // ========================================================================
    // F. MULTI-STEP WORKFLOWS (USER & ADMIN)
    // ========================================================================
    const st = String(p.state || "IDLE").toUpperCase();

    // ---- #17 USER CUSTOM BULK QUANTITY BUY ----
    if (st === "WAIT_CUSTOM_BUY_QTY") {
      const q = parseInt(text.replace(/\D/g, ""), 10);
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      if (isNaN(q) || q <= 0) {
        await sendBotMsg(token, cUid, `⚠️ Invalid quantity!`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      await executeBulkProductPurchase(dbUrl, basePath, token, b, p, cUid, cName, cUname, ownerId, p.tmpBuyProdId, q, isOwner, mainKb);
      return res.status(200).send("OK");
    }

    // ---- USER UPI TOP-UP FLOW (AMOUNT -> 12-DIGIT UTR WITH SMART FAIL-SAFE) ----
    const isLikelyUtr = /^\d{10,16}$/.test(text);
    const hasRecentTopup = numOrDef(p.tmpTopupAmt, 0) > 0 && Date.now() - numOrDef(p.tmpTopupTime, 0) < 15 * 60 * 1000;

    if (st === "WAIT_TOPUP_UTR" || (st === "IDLE" && isLikelyUtr && hasRecentTopup)) {
      if (text.length < 6) {
        await sendBotMsg(token, cUid, `⚠️ Send a valid 12-Digit UTR / Transaction ID:`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }
      const amt = numOrDef(p.tmpTopupAmt, 10);
      p.state = "IDLE";
      p.tmpTopupAmt = 0;
      p.tmpTopupTime = 0;
      const tId = "TOP-" + Math.floor(100000 + Math.random() * 900000);
      const tObj = { id: tId, userId: cUid, userName: cName, username: cUname, amount: amt, utr: text, status: "PENDING", createdAt: formatIstShortTime(Date.now()) };
      addHistory(p, `⏳ Top-Up Submitted (#${tId}): ₹${fmtRs(amt)}`);
      await savePlayerState(dbUrl, basePath, cUid, p);
      await fbRequest(dbUrl, `${basePath}/topupRequests/${tId}`, "PUT", tObj);

      await sendBotMsg(token, cUid, `✅ <b>TOP-UP SUBMITTED (#${tId})!</b>\n💰 Amount: <code>₹${fmtRs(amt)}</code> | 🧾 UTR: <code>${escHtml(text)}</code>\n⏳ <i>Admin will approve shortly!</i>`, mainKb, null, protectUser);
      await dispatchBotNotification(
        token,
        b,
        ownerId,
        "payment",
        `➕ <b>NEW UPI TOP-UP REQUEST (#${tId})</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💰 Paid: <code>₹${fmtRs(amt)}</code> | 🧾 UTR: <code>${escHtml(text)}</code>`,
        {
          inline_keyboard: [[
            { text: `✅ Approve +₹${fmtRs(amt)}`, callback_data: `TOPUP_OK|${tId}` },
            { text: "❌ Reject", callback_data: `TOPUP_NO|${tId}` }
          ]]
        }
      );
      return res.status(200).send("OK");
    }

    if (st === "WAIT_TOPUP_AMT") {
      const amt = parseFloat(text);
      const minT = numOrDef(b.minTopupRs, 10);
      if (isNaN(amt) || amt < minT) {
        await sendBotMsg(token, cUid, `⚠️ Minimum Top-Up is <code>₹${fmtRs(minT)}</code>. Send numeric ₹ amount:`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }
      p.tmpTopupAmt = amt;
      p.tmpTopupTime = Date.now();
      p.state = "WAIT_TOPUP_UTR";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🧾 <b>STEP 2 OF 2: SEND 12-DIGIT UTR / REF NO</b>\n💰 Paid: <code>₹${fmtRs(amt)}</code>`, buildCancelKeyboard(), null, protectUser);
      return res.status(200).send("OK");
    }

    // ---- USER SELL FLOW + #14 SMART DUPLICATE & BLOCKED CODE BLOCKER ----
    if (st === "WAIT_SELL_CARD_TYPE") {
      const cards = getCardList(b);
      let chosenCard = null;
      const numM = text.match(/^(\d+)\./);
      if (numM) {
        const idx = parseInt(numM[1], 10) - 1;
        if (idx >= 0 && idx < cards.length) chosenCard = cards[idx];
      }
      if (!chosenCard) {
        for (const c of cards) {
          if (text.toLowerCase().includes(c.name.toLowerCase())) { chosenCard = c; break; }
        }
      }
      if (!chosenCard) {
        await sendBotMsg(token, cUid, `⚠️ Select a Gift Card from the buttons below:`, buildDynamicSellCardsKeyboard(b), null, protectUser);
        return res.status(200).send("OK");
      }
      p.tempSellCardId = chosenCard.id;
      p.tempSellCardName = chosenCard.name;
      p.state = "WAIT_SELL_VALUE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(
        token,
        cUid,
        `💰 <b>STEP 2 OF 3: ENTER CARD VALUE (₹)</b>\n💳 ${escHtml(chosenCard.name)} | Rate: <code>${chosenCard.rate}%</code>\n📉 Min: ₹${fmtRs(chosenCard.min)} | Max: ₹${fmtRs(chosenCard.max)}`,
        buildCancelKeyboard(),
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (st === "WAIT_SELL_VALUE") {
      const liveCard = getCardList(b).find((c) => c.id === p.tempSellCardId || c.name === p.tempSellCardName) || null;
      if (!liveCard) {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `⚠️ Card unavailable.`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      const val = parseFloat(text);
      if (isNaN(val) || val < numOrDef(liveCard.min, 10) || val > numOrDef(liveCard.max, 10000)) {
        await sendBotMsg(token, cUid, `⚠️ Allowed: <code>₹${fmtRs(liveCard.min)} – ₹${fmtRs(liveCard.max)}</code>`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }
      const payout = calcPayoutAmount(val, liveCard.rate);
      p.tempSellValue = val;
      p.tempSellRate = liveCard.rate;
      p.tempSellPayout = payout;
      p.state = "WAIT_SELL_CODE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(
        token,
        cUid,
        `🔑 <b>STEP 3 OF 3: SEND REDEEM CODE</b>\n💳 ${escHtml(liveCard.name)} (₹${fmtRs(val)}) ➔ You Receive: <code>₹${fmtRs(payout)}</code> (${liveCard.rate}%)\n👇 <b>Paste exact Redeem Code:</b>`,
        buildCancelKeyboard(),
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (st === "WAIT_SELL_CODE") {
      if (text.length < 5) {
        await sendBotMsg(token, cUid, `⚠️ Code looks too short! Paste exact Redeem Code:`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }

      // #14: SMART DUPLICATE & PERMANENT BLOCK CHECK!
      // - Permanently blocked by Admin -> ALWAYS BLOCKED
      // - Currently PENDING or already APPROVED -> BLOCKED (duplicate)
      // - Previously REJECTED_FAKE (not blocked) -> ALLOWED to retry!
      const normCode = normalizeRedeemCode(text);
      const safeBlockKey = sanitizeFirebaseKey(normCode);

      if (blockedCodes[safeBlockKey]) {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `🚫 <b>CODE PERMANENTLY BLOCKED!</b>\nThis redeem code has been blacklisted by the Admin and cannot be submitted again.`,
          mainKb,
          null,
          protectUser
        );
        return res.status(200).send("OK");
      }

      const duplicateActive = Object.values(sellOrders).find(
        (o) =>
          o &&
          normalizeRedeemCode(o.redeemCode) === normCode &&
          (o.status === "PENDING" || o.status === "APPROVED")
      );
      if (duplicateActive) {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `⚠️ <b>DUPLICATE CODE DETECTED!</b>\nThis redeem code is already <b>${duplicateActive.status}</b> (Order #${duplicateActive.id}).`,
          mainKb,
          null,
          protectUser
        );
        return res.status(200).send("OK");
      }

      const orderId = "SELL-" + Math.floor(100000 + Math.random() * 900000);
      const ordObj = {
        id: orderId,
        userId: cUid,
        userName: cName,
        username: cUname,
        cardType: p.tempSellCardName || "Gift Card",
        faceValue: numOrDef(p.tempSellValue, 10),
        ratePct: numOrDef(p.tempSellRate, 80),
        payoutAmount: numOrDef(p.tempSellPayout, 8),
        redeemCode: text.trim(),
        status: "PENDING",
        createdAt: formatIstShortTime(Date.now())
      };

      p.state = "IDLE";
      addHistory(p, `⏳ Submitted ${ordObj.cardType} (₹${fmtRs(ordObj.faceValue)}) [#${orderId}]`);
      await savePlayerState(dbUrl, basePath, cUid, p);
      await fbRequest(dbUrl, `${basePath}/sellOrders/${orderId}`, "PUT", ordObj);

      await sendBotMsg(
        token,
        cUid,
        `✅ <b>GIFT CARD SUBMITTED (#${orderId})!</b>\n💳 ${escHtml(ordObj.cardType)} (₹${fmtRs(ordObj.faceValue)}) ➔ Payout: <code>₹${fmtRs(ordObj.payoutAmount)}</code>\n⏳ <i>Owner is checking Real vs Fake!</i>`,
        mainKb,
        null,
        protectUser
      );

      await dispatchBotNotification(
        token,
        b,
        ownerId,
        "redeem",
        `🔔 <b>NEW GIFT CARD SUBMISSION (#${orderId})</b>\n👤 ${escHtml(cName)} (${cUname ? "@" + escHtml(cUname) : "None"} | <code>${cUid}</code>)\n💳 ${escHtml(ordObj.cardType)} (₹${fmtRs(ordObj.faceValue)} @ ${ordObj.ratePct}% ➔ <code>₹${fmtRs(ordObj.payoutAmount)}</code>)\n🔑 Code: <code>${escHtml(ordObj.redeemCode)}</code>`,
        {
          inline_keyboard: [
            [
              { text: `✅ Real (+₹${fmtRs(ordObj.payoutAmount)})`, callback_data: `SELL_REAL|${orderId}` },
              { text: "❌ Reject (Can Retry)", callback_data: `SELL_FAKE|${orderId}` }
            ],
            [{ text: "🚫 Reject & Block Code Forever", callback_data: `SELL_BLOCK|${orderId}` }]
          ]
        }
      );
      return res.status(200).send("OK");
    }

    // ---- #47 AI AUTO-SUPPORT REPLY FLOW ----
    if (st === "WAIT_AI_SUPPORT_Q") {
      const aiAnswer = await askAiSupportAssistant(b, text, cName);
      if (aiAnswer) {
        await sendBotMsg(
          token,
          cUid,
          `🤖 <b>AI Assistant:</b>\n\n${escHtml(aiAnswer)}\n\n<i>Ask another question, tap ❌ Cancel to exit, or talk to Human Admin below:</i>`,
          { inline_keyboard: [[{ text: "👨‍💻 Talk to Human Admin", callback_data: "SUPPORT_HUMAN" }]] },
          null,
          protectUser
        );
        return res.status(200).send("OK");
      }
      // Fallback to Human Admin if AI fails
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `✅ <b>Forwarded to Human Admin!</b>`, mainKb, null, protectUser);
      await sendBotMsg(token, ownerId, `🆘 <b>SUPPORT MESSAGE</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💬 ${escHtml(text)}`, { inline_keyboard: [[{ text: `↩️ Reply to ${cName}`, callback_data: `REPLY_USR|${cUid}` }]] });
      return res.status(200).send("OK");
    }

    if (st === "WAIT_SUPPORT_HUMAN_MSG") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `✅ <b>Message sent to Human Admin!</b>`, mainKb, null, protectUser);
      await sendBotMsg(token, ownerId, `🆘 <b>SUPPORT TICKET</b>\n👤 ${escHtml(cName)} (${cUname ? "@" + escHtml(cUname) : "None"} | <code>${cUid}</code>)\n💬 ${escHtml(text)}`, { inline_keyboard: [[{ text: `↩️ Reply to ${cName}`, callback_data: `REPLY_USR|${cUid}` }]] });
      return res.status(200).send("OK");
    }

    // ---- USER UPI, WITHDRAW & PROMO ----
    if (st === "WAIT_USER_UPI") {
      if (!text.includes("@")) { await sendBotMsg(token, cUid, `⚠️ Invalid UPI ID!`, buildCancelKeyboard(), null, protectUser); return res.status(200).send("OK"); }
      p.upiId = text.trim();
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `✅ <b>UPI Saved:</b> <code>${escHtml(p.upiId)}</code>`, mainKb, null, protectUser);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_WD_AMT") {
      const amt = parseFloat(text);
      const minW = numOrDef(b.minWithdraw, 10);
      const maxW = numOrDef(b.maxWithdraw, 10000);
      if (isNaN(amt) || amt < minW || amt > maxW || amt > p.balance) {
        await sendBotMsg(token, cUid, `❌ Invalid amount or low balance! (Min ₹${fmtRs(minW)} | Bal ₹${fmtRs(p.balance)})`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }
      p.balance = Number((p.balance - amt).toFixed(2));
      p.state = "IDLE";
      const wdId = "WD-" + Math.floor(100000 + Math.random() * 900000);
      const wObj = { id: wdId, userId: cUid, userName: cName, username: cUname, upiId: p.upiId, amount: amt, status: "PENDING", createdAt: formatIstShortTime(Date.now()) };
      addHistory(p, `⏳ UPI Withdraw (#${wdId}): -₹${fmtRs(amt)}`);
      await savePlayerState(dbUrl, basePath, cUid, p);
      await fbRequest(dbUrl, `${basePath}/withdrawals/${wdId}`, "PUT", wObj);

      await sendBotMsg(token, cUid, `✅ <b>WITHDRAWAL SUBMITTED (#${wdId})!</b>\n💰 ₹${fmtRs(amt)} ➔ <code>${escHtml(p.upiId)}</code>`, mainKb, null, protectUser);
      await dispatchBotNotification(
        token,
        b,
        ownerId,
        "payment",
        `💸 <b>NEW UPI WITHDRAWAL (#${wdId})</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💰 ₹${fmtRs(amt)} ➔ <code>${escHtml(p.upiId)}</code>`,
        {
          inline_keyboard: [[
            { text: `✅ Mark Paid (₹${fmtRs(amt)})`, callback_data: `WD_OK|${wdId}` },
            { text: "❌ Reject & Refund", callback_data: `WD_NO|${wdId}` }
          ]]
        }
      );
      return res.status(200).send("OK");
    }

    if (st === "WAIT_PROMO_CODE") {
      const code = text.toUpperCase();
      p.state = "IDLE";
      const g = giftCodes[code];
      if (!g || (Array.isArray(g.used) && g.used.length >= numOrDef(g.max, 1))) {
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `❌ <b>Invalid or Expired Promo Code!</b>`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      if (!Array.isArray(g.used)) g.used = [];
      if (g.used.map(String).includes(cUid)) {
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `⚠️ <b>Already claimed!</b>`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      g.used.push(cUid);
      const amt = numOrDef(g.amount, 1);
      p.balance = Number((p.balance + amt).toFixed(2));
      addHistory(p, `🎟️ Promo (${code}): +₹${fmtRs(amt)}`);
      await fbRequest(dbUrl, `${basePath}/giftCodes/${code}`, "PUT", g);
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🎉 <b>Promo Redeemed: +₹${fmtRs(amt)}!</b>`, mainKb, getActiveEffectId(b, "PARTY"), protectUser);
      return res.status(200).send("OK");
    }

    // ========================================================================
    // G. OWNER ADMIN MULTI-STEP HANDLERS
    // ========================================================================
    if (isOwner) {
      if (st === "ADM_UNLOCK_PREMIUM_KEY") {
        p.state = "IDLE";
        if (text === MASTER_PREMIUM_KEY || text === "252010") {
          b.isPremium = true;
          b.premiumExpiresAt = 0;
          b.antiScreenshot = true;
          await saveBotConfig(dbUrl, basePath, b);
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, cUid, `👑 <b>PREMIUM PRO UNLOCKED!</b>`, buildAdminMainKeyboard(b), getActiveEffectId(b, "PARTY"));
        } else {
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, cUid, `❌ <b>Invalid Key!</b>`, buildAdminMainKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      // ---- TOP-UP UPI, QR PHOTO & MIN AMOUNT ----
      if (st === "ADM_TOPUP_UPI") {
        b.topupUpiId = text.trim();
        p.state = "ADM_TOPUP_QR";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `✅ UPI Saved!\n📸 <b>STEP 2 OF 3: Send your QR Code Photo directly in chat</b> (or URL, or <code>SKIP</code> / <code>REMOVE</code>):`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_TOPUP_QR") {
        if (incomingPhotoId) b.topupQrPhoto = incomingPhotoId;
        else if (text.toUpperCase() === "REMOVE") b.topupQrPhoto = "";
        else if (text.toUpperCase() !== "SKIP") b.topupQrPhoto = text.trim();
        p.state = "ADM_TOPUP_MIN";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📉 <b>STEP 3 OF 3: Send Minimum Top-Up Amount in ₹ (e.g. <code>10</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_TOPUP_MIN") {
        b.minTopupRs = Math.max(1, parseFloat(text) || 10);
        p.state = "IDLE";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `✅ <b>Top-Up UPI & QR Configured!</b> (Min ₹${fmtRs(b.minTopupRs)})`, buildAdminCardsAndPaymentsKeyboard(), getActiveEffectId(b, "PARTY"));
        return res.status(200).send("OK");
      }

      // ---- #14 UNBLOCK REDEEM CODE ----
      if (st === "ADM_UNBLOCK_CODE") {
        const key = sanitizeFirebaseKey(normalizeRedeemCode(text));
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (blockedCodes[key]) {
          await fbRequest(dbUrl, `${basePath}/blockedCodes/${key}`, "DELETE");
          await sendBotMsg(token, cUid, `✅ <b>Unblocked Redeem Code:</b> <code>${escHtml(text)}</code>`, buildAdminCardsAndPaymentsKeyboard());
        } else {
          await sendBotMsg(token, cUid, `⚠️ Code not found in blocked list.`, buildAdminCardsAndPaymentsKeyboard());
        }
        return res.status(200).send("OK");
      }

      // ---- #47 SETUP AI KEY & MODEL ----
      if (st === "ADM_AI_KEY") {
        if (!b.aiSupport) b.aiSupport = { enabled: true, apiKey: "", model: "gemini-3.5-flash-lite", systemPrompt: "" };
        if (text.toUpperCase() !== "KEEP") b.aiSupport.apiKey = text.trim();
        p.state = "ADM_AI_MODEL";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `🤖 <b>STEP 2 OF 2: ENTER GEMINI MODEL NAME</b>\nRecommended: <code>gemini-3.5-flash-lite</code> (or <code>gemini-3.1-flash-lite</code>, <code>gemini-3.8-flash</code>)\n👇 <b>Tap or type model name:</b>`,
          { keyboard: [[{ text: "gemini-3.5-flash-lite" }, { text: "gemini-3.8-flash" }], [{ text: "❌ Cancel" }]], resize_keyboard: true }
        );
        return res.status(200).send("OK");
      }

      if (st === "ADM_AI_MODEL") {
        if (!b.aiSupport) b.aiSupport = { enabled: true, apiKey: "", model: "gemini-3.5-flash-lite", systemPrompt: "" };
        b.aiSupport.model = text.trim() || "gemini-3.5-flash-lite";
        b.aiSupport.enabled = Boolean(b.aiSupport.apiKey);
        p.state = "IDLE";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `✅ <b>AI Auto-Support Live!</b>\nModel: <code>${escHtml(b.aiSupport.model)}</code> | Status: ${b.aiSupport.enabled ? "🟢 ON" : "🔴 Needs Key"}`,
          buildAdminUiAndAiKeyboard(b),
          getActiveEffectId(b, "PARTY")
        );
        return res.status(200).send("OK");
      }

      // ---- #7 UNLIMITED CUSTOM COMMANDS ----
      if (st === "ADM_CCMD_MANAGE") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (!b.customUserCmds) b.customUserCmds = {};

        if (text.toUpperCase().startsWith("DEL ")) {
          const trg = text.substring(4).trim().toLowerCase();
          const sKey = sanitizeFirebaseKey(trg);
          delete b.customUserCmds[sKey];
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `🗑️ <b>Deleted Custom Command:</b> <code>${escHtml(trg)}</code>`, buildAdminUiAndAiKeyboard(b));
          return res.status(200).send("OK");
        }

        const pts = text.split("|");
        if (pts.length >= 2) {
          const trigger = pts[0].trim();
          const replyText = pts.slice(1).join("|").trim();
          const sKey = sanitizeFirebaseKey(trigger.toLowerCase());
          b.customUserCmds[sKey] = {
            trigger,
            reply: replyText,
            photo: incomingPhotoId || "",
            video: incomingVideoId || ""
          };
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `✅ <b>Custom Command Saved:</b> <code>${escHtml(trigger)}</code>`, buildAdminUiAndAiKeyboard(b), getActiveEffectId(b, "PARTY"));
        } else {
          await sendBotMsg(token, cUid, `⚠️ Format: <code>TRIGGER | REPLY TEXT</code> (you can also attach a Photo/Video with that caption!)`, buildAdminUiAndAiKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      // ---- #2 RENAME MENU BUTTONS ----
      if (st === "ADM_RENAME_MENU") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (text.toUpperCase() === "RESET") {
          b.menuLabels = {};
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `✅ <b>All Menu Button Names Reset to Default!</b>`, buildAdminUiAndAiKeyboard(b));
          return res.status(200).send("OK");
        }
        const pts = text.split("|");
        if (pts.length >= 2) {
          const k = pts[0].trim().toLowerCase();
          const nm = pts.slice(1).join("|").trim();
          if (DEFAULT_MENU_LABELS[k]) {
            if (!b.menuLabels) b.menuLabels = {};
            b.menuLabels[k] = nm;
            await saveBotConfig(dbUrl, basePath, b);
            await sendBotMsg(token, cUid, `✅ Renamed <code>${k}</code> to <b>${escHtml(nm)}</b>!`, buildAdminUiAndAiKeyboard(b), getActiveEffectId(b, "PARTY"));
            return res.status(200).send("OK");
          }
        }
        await sendBotMsg(token, cUid, `⚠️ Invalid format! Example: <code>sell | 🔥 Sell Codes</code>`, buildAdminUiAndAiKeyboard(b));
        return res.status(200).send("OK");
      }

      // ---- #11 MANAGE CATEGORIES & #28 CASHBACK ----
      if (st === "ADM_MANAGE_CATS") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        const cats = getCategoryList(b);
        if (text.toUpperCase().startsWith("DEL ")) {
          const idx = parseInt(text.replace(/\D/g, ""), 10) - 1;
          if (idx >= 0 && idx < cats.length) {
            const rm = cats.splice(idx, 1)[0];
            b.categories = cats;
            await saveBotConfig(dbUrl, basePath, b);
            await sendBotMsg(token, cUid, `🗑️ <b>Deleted Category:</b> ${escHtml(rm)}`, buildAdminStoreKeyboard(b));
            return res.status(200).send("OK");
          }
        } else if (text.length >= 2) {
          if (!cats.includes(text)) cats.push(text);
          b.categories = cats;
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `✅ <b>Category Added:</b> ${escHtml(text)}`, buildAdminStoreKeyboard(b), getActiveEffectId(b, "PARTY"));
          return res.status(200).send("OK");
        }
        await sendBotMsg(token, cUid, `⚠️ Invalid input.`, buildAdminStoreKeyboard(b));
        return res.status(200).send("OK");
      }

      if (st === "ADM_SET_CASHBACK") {
        const cb = Math.min(50, Math.max(0, parseFloat(text) || 0));
        b.cashbackPct = cb;
        p.state = "IDLE";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `✅ <b>Automatic Purchase Cashback set to:</b> <code>${cb}%</code>!`, buildAdminStoreKeyboard(b), getActiveEffectId(b, "PARTY"));
        return res.status(200).send("OK");
      }

      // ---- #41 & #42 PHOTO/VIDEO + BUTTON + SCHEDULED BROADCAST (3 STEPS) ----
      if (st === "ADM_BCAST_MEDIA") {
        p.tmpBcastText = text;
        p.tmpBcastPhoto = incomingPhotoId || "";
        p.tmpBcastVideo = incomingVideoId || "";
        p.state = "ADM_BCAST_BTN";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `🔘 <b>STEP 2 OF 3: ADD INLINE URL BUTTON (OPTIONAL)</b>\n• Send <code>Button Text | https://link.com</code>\n• OR send <code>SKIP</code> for no button:`,
          { keyboard: [[{ text: "SKIP" }, { text: "❌ Cancel" }]], resize_keyboard: true }
        );
        return res.status(200).send("OK");
      }

      if (st === "ADM_BCAST_BTN") {
        p.tmpBcastBtnText = "";
        p.tmpBcastBtnUrl = "";
        if (text.toUpperCase() !== "SKIP" && text.includes("|")) {
          const pts = text.split("|");
          p.tmpBcastBtnText = pts[0].trim();
          p.tmpBcastBtnUrl = pts.slice(1).join("|").trim();
        }
        p.state = "ADM_BCAST_TIME";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `⏰ <b>STEP 3 OF 3: SEND NOW OR SCHEDULE TIME (IST)</b>\n• Tap <b>⚡ Send NOW</b> to broadcast immediately\n• OR type IST time (e.g. <code>9.00 pm</code>) to schedule:`,
          { keyboard: [[{ text: "⚡ Send NOW" }], [{ text: "8.30 pm" }, { text: "9.00 pm" }, { text: "❌ Cancel" }]], resize_keyboard: true }
        );
        return res.status(200).send("OK");
      }

      if (st === "ADM_BCAST_TIME") {
        const parsedT = parseIstTimeToEpoch(text);
        if (!parsedT.ok) {
          await sendBotMsg(token, cUid, `⚠️ ${escHtml(parsedT.error)}`, buildCancelKeyboard());
          return res.status(200).send("OK");
        }
        const bObj = {
          id: "BC" + Math.floor(10000 + Math.random() * 90000),
          text: p.tmpBcastText || "",
          photoId: p.tmpBcastPhoto || "",
          videoId: p.tmpBcastVideo || "",
          btnText: p.tmpBcastBtnText || "",
          btnUrl: p.tmpBcastBtnUrl || "",
          sendAtEpoch: parsedT.epochMs,
          sendAtLabel: parsedT.label,
          status: parsedT.epochMs > Date.now() ? "SCHEDULED" : "SENT"
        };
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);

        if (bObj.status === "SCHEDULED") {
          await fbRequest(dbUrl, `${basePath}/scheduledBroadcasts/${bObj.id}`, "PUT", bObj);
          await sendBotMsg(
            token,
            cUid,
            `⏰ <b>BROADCAST SCHEDULED (#${bObj.id})!</b>\n🕒 Will auto-deliver at: <code>${escHtml(bObj.sendAtLabel)}</code>`,
            buildAdminBroadcastAndChannelsKeyboard(b),
            getActiveEffectId(b, "PARTY")
          );
        } else {
          const sent = await executeBroadcastPayload(token, b, players, bObj);
          await sendBotMsg(
            token,
            cUid,
            `✅ <b>PRO BROADCAST DELIVERED TO ${sent} USERS!</b>`,
            buildAdminBroadcastAndChannelsKeyboard(b),
            getActiveEffectId(b, "PARTY")
          );
        }
        return res.status(200).send("OK");
      }

      // ---- ADD PRODUCT (6 STEPS: NAME -> CATEGORY -> PRICE -> DESC -> PHOTO -> STOCK) ----
      if (st === "ADM_PROD_ADD_NAME") {
        p.tmpPName = text;
        const cats = getCategoryList(b);
        if (cats.length > 0) {
          p.state = "ADM_PROD_ADD_CAT";
          await savePlayerState(dbUrl, basePath, cUid, p);
          const cKb = cats.map((c) => [{ text: c }]);
          cKb.push([{ text: "General" }, { text: "❌ Cancel" }]);
          await sendBotMsg(token, cUid, `📂 <b>STEP 2 OF 6: Select Category for ${escHtml(p.tmpPName)}:</b>`, { keyboard: cKb, resize_keyboard: true });
        } else {
          p.tmpPCat = "General";
          p.state = "ADM_PROD_ADD_PRICE";
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, cUid, `💲 <b>STEP 2 OF 5: Send Product Price in ₹ (e.g. <code>50</code>):</b>`, buildCancelKeyboard());
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_PROD_ADD_CAT") {
        p.tmpPCat = text.trim() || "General";
        p.state = "ADM_PROD_ADD_PRICE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `💲 <b>STEP 3 OF 6: Send Product Price in ₹ (e.g. <code>50</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_PROD_ADD_PRICE") {
        const pr = parseFloat(text);
        if (isNaN(pr) || pr < 0) { await sendBotMsg(token, cUid, `⚠️ Enter numeric ₹ price:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
        p.tmpPPrice = pr;
        p.state = "ADM_PROD_ADD_DESC";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📝 <b>Send Product Description:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_PROD_ADD_DESC") {
        p.tmpPDesc = text;
        p.state = "ADM_PROD_ADD_PHOTO";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📸 <b>Send Product Photo directly in chat (or URL, or <code>SKIP</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_PROD_ADD_PHOTO") {
        p.tmpPPhoto = incomingPhotoId ? incomingPhotoId : text.toUpperCase() === "SKIP" ? "" : text;
        p.state = "ADM_PROD_ADD_STOCK";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📦 <b>Send Stock Codes (1 per line) OR numeric stock count:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_PROD_ADD_STOCK") {
        const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        let stockItems = [];
        let stockCount = 0;
        if (lines.length === 1 && /^\d+$/.test(lines[0])) stockCount = parseInt(lines[0], 10);
        else { stockItems = lines; stockCount = lines.length; }

        const prods = getProductList(b);
        prods.push({
          id: "P" + Date.now(),
          name: p.tmpPName || "Product",
          category: p.tmpPCat || "General",
          price: numOrDef(p.tmpPPrice, 10),
          description: p.tmpPDesc || "",
          photo: p.tmpPPhoto || "",
          stockItems,
          stockCount
        });
        b.products = prods;
        p.state = "IDLE";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `✅ <b>PRODUCT ADDED!</b>\n🛍️ ${escHtml(p.tmpPName)} [${escHtml(p.tmpPCat || "General")}] — ₹${fmtRs(p.tmpPPrice)} | Stock: ${stockCount}`, buildAdminStoreKeyboard(b), getActiveEffectId(b, "PARTY"));
        return res.status(200).send("OK");
      }

      // ---- EDIT PRODUCT ----
      if (st === "ADM_PROD_PICK_INDEX") {
        const prods = getProductList(b);
        const idx = parseInt(text.replace(/\D/g, ""), 10) - 1;
        if (isNaN(idx) || idx < 0 || idx >= prods.length) {
          p.state = "IDLE";
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, cUid, `⚠️ Invalid product number!`, buildAdminStoreKeyboard(b));
          return res.status(200).send("OK");
        }
        const mode = p.tmpProdEditMode || "NAME";
        if (mode === "DELETE") {
          const delNm = prods.splice(idx, 1)[0].name;
          b.products = prods;
          p.state = "IDLE";
          await saveBotConfig(dbUrl, basePath, b);
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, cUid, `🗑️ <b>Deleted:</b> ${escHtml(delNm)}`, buildAdminStoreKeyboard(b));
          return res.status(200).send("OK");
        }
        p.tmpProdEditIdx = idx;
        p.state = "ADM_PROD_APPLY_EDIT";
        await savePlayerState(dbUrl, basePath, cUid, p);
        const prompts = {
          NAME: `✏️ Send new Name:`,
          PRICE: `💲 Send new Price (₹):`,
          DESC: `📝 Send new Description:`,
          PHOTO: `📸 Send new Photo (or URL / <code>REMOVE</code>):`,
          STOCK: `📦 Send new Stock Items (1 per line) or number:`
        };
        await sendBotMsg(token, cUid, prompts[mode] || "Send value:", buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_PROD_APPLY_EDIT") {
        const prods = getProductList(b);
        const idx = parseInt(p.tmpProdEditIdx, 10);
        const mode = p.tmpProdEditMode || "NAME";
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (idx >= 0 && idx < prods.length) {
          if (mode === "NAME") prods[idx].name = text;
          else if (mode === "PRICE") prods[idx].price = Math.max(0, parseFloat(text) || 0);
          else if (mode === "DESC") prods[idx].description = text;
          else if (mode === "PHOTO") prods[idx].photo = incomingPhotoId ? incomingPhotoId : text.toUpperCase() === "REMOVE" ? "" : text;
          else if (mode === "STOCK") {
            const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
            if (lines.length === 1 && /^\d+$/.test(lines[0])) { prods[idx].stockItems = []; prods[idx].stockCount = parseInt(lines[0], 10); }
            else { prods[idx].stockItems = lines; prods[idx].stockCount = lines.length; }
          }
          b.products = prods;
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `✅ <b>Updated ${escHtml(prods[idx].name)} (${mode})!</b>`, buildAdminStoreKeyboard(b), getActiveEffectId(b, "PARTY"));
        }
        return res.status(200).send("OK");
      }

      // ---- COMMAND TEXT & PHOTO/VIDEO EDITOR ----
      if (st === "ADM_CMD_EDIT_TEXT") {
        const key = p.tmpEditCmdKey || "welcome";
        if (!b.customCommands) b.customCommands = {};
        if (!b.customCommands[key]) b.customCommands[key] = { text: "", photo: "", video: "" };

        if (text.toUpperCase() === "RESET") {
          b.customCommands[key] = { text: "", photo: "", video: "" };
          p.state = "IDLE";
          await saveBotConfig(dbUrl, basePath, b);
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, cUid, `✅ <b>Reset ${escHtml(EDITABLE_COMMAND_KEYS[key])}!</b>`, buildCommandEditorKeyboard());
          return res.status(200).send("OK");
        }
        if (text.toUpperCase() !== "KEEP") b.customCommands[key].text = text;
        p.state = "ADM_CMD_EDIT_PHOTO";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📸 <b>STEP 2 OF 2: Send Photo or Video</b> (or URL, <code>SKIP</code>, or <code>REMOVE</code>):`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_CMD_EDIT_PHOTO") {
        const key = p.tmpEditCmdKey || "welcome";
        if (!b.customCommands) b.customCommands = {};
        if (!b.customCommands[key]) b.customCommands[key] = { text: "", photo: "", video: "" };

        if (incomingVideoId) { b.customCommands[key].video = incomingVideoId; b.customCommands[key].photo = ""; }
        else if (incomingPhotoId) { b.customCommands[key].photo = incomingPhotoId; b.customCommands[key].video = ""; }
        else if (text.toUpperCase() === "REMOVE") { b.customCommands[key].photo = ""; b.customCommands[key].video = ""; }
        else if (text.toUpperCase() !== "SKIP") { b.customCommands[key].photo = text; b.customCommands[key].video = ""; }
        p.state = "IDLE";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `✅ <b>Saved Command & Media for ${escHtml(EDITABLE_COMMAND_KEYS[key])}!</b>`, buildCommandEditorKeyboard(), getActiveEffectId(b, "PARTY"));
        return res.status(200).send("OK");
      }

      if (st === "ADM_SET_LOG_CH") {
        const n = getNotifySettings(b);
        n.logChannel = text.toUpperCase() === "CLEAR" ? "" : text.trim();
        b.notifications = n;
        p.state = "IDLE";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `✅ Log Channel: <code>${escHtml(n.logChannel || "Owner DM Only")}</code>`, buildNotificationsKeyboard(b));
        return res.status(200).send("OK");
      }

      if (st === "ADM_ADD_CARD_NAME") {
        p.tmpNewCardName = text.trim();
        p.state = "ADM_ADD_CARD_RATE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📊 <b>STEP 2 OF 3: Send Buying Rate (%) for ${escHtml(p.tmpNewCardName)}:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_ADD_CARD_RATE") {
        const pct = parseFloat(text);
        if (isNaN(pct) || pct <= 0 || pct > 100) { await sendBotMsg(token, cUid, `⚠️ Rate must be 1–100:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
        p.tmpNewCardRate = pct;
        p.state = "ADM_ADD_CARD_MINMAX";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📉 <b>STEP 3 OF 3: Send <code>MIN MAX</code> ₹:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_ADD_CARD_MINMAX") {
        const pts = text.split(/\s+/);
        const minV = Math.max(1, parseFloat(pts[0]) || 10);
        const maxV = Math.max(minV, parseFloat(pts[1]) || 5000);
        const list = getCardList(b);
        list.push({ id: "C" + Date.now(), name: p.tmpNewCardName || "Card", rate: numOrDef(p.tmpNewCardRate, 80), min: minV, max: maxV });
        b.cardList = list;
        p.state = "IDLE";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `✅ <b>Card Added:</b> ${escHtml(p.tmpNewCardName)} (${p.tmpNewCardRate}%)`, buildAdminCardsAndPaymentsKeyboard(), getActiveEffectId(b, "PARTY"));
        return res.status(200).send("OK");
      }

      if (st === "ADM_EDIT_CARD") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        const pts = text.split(/\s+/);
        const list = getCardList(b);
        const idx = parseInt(pts[0], 10) - 1;
        const newRate = parseFloat(pts[1]);
        if (idx >= 0 && idx < list.length && !isNaN(newRate) && newRate > 0 && newRate <= 100) {
          list[idx].rate = newRate;
          if (pts.length >= 3 && !isNaN(parseFloat(pts[2]))) list[idx].min = Math.max(1, parseFloat(pts[2]));
          if (pts.length >= 4 && !isNaN(parseFloat(pts[3]))) list[idx].max = Math.max(list[idx].min, parseFloat(pts[3]));
          b.cardList = list;
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `✅ <b>Updated Live:</b> ${escHtml(list[idx].name)} ➔ ${list[idx].rate}%`, buildAdminCardsAndPaymentsKeyboard(), getActiveEffectId(b, "PARTY"));
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_REM_CARD") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        const list = getCardList(b);
        const idx = parseInt(text.replace(/\D/g, ""), 10) - 1;
        if (idx >= 0 && idx < list.length) {
          const rmName = list.splice(idx, 1)[0].name;
          b.cardList = list;
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `🗑️ Removed: ${escHtml(rmName)}`, buildAdminCardsAndPaymentsKeyboard());
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_ADD_PUB_CH") {
        let ch = text.trim();
        if (!ch.startsWith("@")) ch = "@" + ch.replace("https://t.me/", "").replace("/", "");
        if (!Array.isArray(b.channels)) b.channels = [];
        b.channels.push({ chatId: ch, link: "https://t.me/" + ch.replace("@", ""), title: "📢 Join " + ch });
        p.state = "IDLE";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `✅ Added Force Channel: <code>${escHtml(ch)}</code>`, buildAdminBroadcastAndChannelsKeyboard(b));
        return res.status(200).send("OK");
      }

      if (st === "ADM_ADD_PRIV_CH") {
        const pts = text.split(/\s+/);
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (pts.length >= 2) {
          if (!Array.isArray(b.channels)) b.channels = [];
          b.channels.push({ chatId: pts[0], link: pts[1], title: "🔒 Join Private Channel" });
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `✅ Private Channel Added!`, buildAdminBroadcastAndChannelsKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_REM_FORCE_CH") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (text.toUpperCase() === "ALL") b.channels = [];
        else {
          const idx = parseInt(text.replace(/\D/g, ""), 10) - 1;
          if (Array.isArray(b.channels) && idx >= 0 && idx < b.channels.length) b.channels.splice(idx, 1);
        }
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `🗑️ Force-Join Channels Updated!`, buildAdminBroadcastAndChannelsKeyboard(b));
        return res.status(200).send("OK");
      }

      if (st === "ADM_REPLY_SUPPORT") {
        const target = p.tempSupportUid || "";
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (target) {
          await sendBotMsg(token, target, `👨‍💻 <b>ADMIN SUPPORT REPLY:</b>\n\n${escHtml(text)}`, null, null, Boolean(b.antiScreenshot));
          await sendBotMsg(token, cUid, `✅ Reply sent to <code>${target}</code>!`, buildAdminMainKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_SET_WD") {
        const pts = text.split(/\s+/);
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (pts.length >= 2) {
          b.minWithdraw = Math.max(1, parseFloat(pts[0]) || 10);
          b.maxWithdraw = Math.max(b.minWithdraw, parseFloat(pts[1]) || 10000);
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `✅ Limits: ₹${fmtRs(b.minWithdraw)} – ₹${fmtRs(b.maxWithdraw)}`, buildAdminCardsAndPaymentsKeyboard());
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_MOD_BAL") {
        const pts = text.split(/\s+/);
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (pts.length >= 2) {
          const tId = pts[0].replace(/\D/g, "");
          const d = parseFloat(pts[1]) || 0;
          const tp = getOrInitPlayer(players, tId, "User " + tId, "");
          tp.balance = Math.max(0, Number((tp.balance + d).toFixed(2)));
          await savePlayerState(dbUrl, basePath, tId, tp);
          await sendBotMsg(token, cUid, `✅ Updated <code>${tId}</code> to ₹${fmtRs(tp.balance)}`, buildAdminSecurityAndBackupKeyboard(b));
          await sendBotMsg(token, tId, `💰 <b>Admin Updated Your Balance:</b> <code>₹${fmtRs(tp.balance)}</code>`, null, null, Boolean(b.antiScreenshot));
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_SET_BON") {
        const pts = text.split(/\s+/);
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (pts.length >= 2) {
          b.dailyBonus = Math.max(0, parseFloat(pts[0]) || 1);
          b.referBonus = Math.max(0, parseFloat(pts[1]) || 2);
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `✅ Daily: ₹${fmtRs(b.dailyBonus)} | Refer: ₹${fmtRs(b.referBonus)}`, buildAdminSecurityAndBackupKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_MAKE_PROMO") {
        const pts = text.split(/\s+/);
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (pts.length >= 3) {
          const code = pts[0].toUpperCase();
          await fbRequest(dbUrl, `${basePath}/giftCodes/${code}`, "PUT", { code, amount: parseFloat(pts[1]) || 5, max: parseInt(pts[2], 10) || 10, used: [] });
          await sendBotMsg(token, cUid, `🎟️ Created Promo: <code>${code}</code>`, buildAdminSecurityAndBackupKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_BAN") {
        const tId = text.replace(/\D/g, "");
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (tId) {
          const tp = getOrInitPlayer(players, tId, "User " + tId, "");
          tp.banned = !tp.banned;
          await savePlayerState(dbUrl, basePath, tId, tp);
          await sendBotMsg(token, cUid, `✅ User <code>${tId}</code> is now <b>${tp.banned ? "🚫 BANNED" : "🟢 UNBANNED"}</b>`, buildAdminSecurityAndBackupKeyboard(b));
        }
        return res.status(200).send("OK");
      }
    }

    // ---- #7 CHECK UNLIMITED CUSTOM COMMANDS ----
    if (b.customUserCmds && typeof b.customUserCmds === "object") {
      const sKey = sanitizeFirebaseKey(text.toLowerCase());
      const matchedCmd = b.customUserCmds[sKey];
      if (matchedCmd) {
        const repHtml = applyTemplateTags(matchedCmd.reply, { name: escHtml(cName), balance: fmtRs(p.balance), userid: cUid });
        if (matchedCmd.video) {
          await sendBotVideo(token, cUid, matchedCmd.video, repHtml, mainKb, getActiveEffectId(b, "LIKE"), protectUser);
        } else if (matchedCmd.photo) {
          await sendBotPhoto(token, cUid, matchedCmd.photo, repHtml, mainKb, getActiveEffectId(b, "LIKE"), protectUser);
        } else {
          await sendBotMsg(token, cUid, repHtml, mainKb, getActiveEffectId(b, "LIKE"), protectUser);
        }
        return res.status(200).send("OK");
      }
    }

    await sendBotMsg(token, cUid, `⚡ <b>Select an option from the menu below or send /start:</b>`, mainKb, null, protectUser);
  } catch (err) {}

  return res.status(200).send("OK");
}
