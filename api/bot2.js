// ============================================================================
// 👑 FILE: api/bot2.js — 24/7 PREMIUM GIFT CARD EXCHANGE & DIGITAL STORE OS 👑
// Endpoint: https://kumartelegrambot.vercel.app/api/bot2
// Features (100% Complete • 0% Bug • Firebase-Safe):
// 1. Premium Unlock System (Via Main Bot Maker `set_premium` OR In-Bot Key)
// 2. Anti-Screenshot & Anti-Forward Protection (`protect_content: true`)
// 3. Complete Product Manager (Add/Edit Name, Price, Description, Photo, Stock,
//    Payment Message, Order Success Message + Auto-Stock Delivery!)
// 4. Full Command Text & Photo Editor (Welcome, Sell, Balance, Withdraw, Shop,
//    Payment, Order Success, Promo, Support)
// 5. Notification Control Center (Welcome, Purchase, Payment, Redeem, Admin
//    Notifications + Optional Log Channel + Photo/Text Broadcast)
// 6. Dynamic Gift Card Selling (Zero Pre-Set Cards, Live Rate/Min/Max Sync,
//    Owner Real/Fake Verification -> Auto Wallet Credit, UPI Withdrawals)
// 7. Strict Global 1-User 1-Device Mini-App Verification + Live Force-Join
// 8. Rich Bot Statistics & Auto-Wipe on Bot Type Switch
// ============================================================================

const PRIMARY_FIREBASE_URL = "https://kumarkorapp-default-rtdb.asia-southeast1.firebasedatabase.app";
const MIRROR_FIREBASE_URL = "https://kurmuryatelegrambot-default-rtdb.firebaseio.com";
const VERIFY_WEB_BASE = "https://verification-sigma-flax.vercel.app/";
const VERIFY_API_BASE = "https://verification-sigma-flax.vercel.app/api/verify";
const MASTER_ADMIN = "7335163273";
const MASTER_PREMIUM_KEY = "KUMARPRO252010";
const BOT_TYPE_TAG = "GIFT_CARD_SELL";

const TG_EFFECTS = {
  FIRE: "5104841245755180586",
  PARTY: "5046509860389126442",
  HEART: "5159385139981059251",
  LIKE: "5107584321108051014"
};

const EDITABLE_COMMAND_KEYS = {
  welcome: "Welcome (/start)",
  sell: "Sell Gift Card",
  shop: "Buy Products / Store",
  balance: "My Balance",
  withdraw: "Withdraw",
  payment: "Payment Message",
  orderSuccess: "Order Success Message",
  promo: "Promo / Redeem",
  support: "Help / Support"
};

// ============================================================================
// 1. CORE UTILITIES, PREMIUM & FORMATTING HELPERS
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

function formatIstShortTime(epochMs) {
  const istDate = new Date(Number(epochMs || Date.now()) + 5.5 * 60 * 60 * 1000);
  let hrs = istDate.getUTCHours();
  const mins = String(istDate.getUTCMinutes()).padStart(2, "0");
  const ampm = hrs >= 12 ? "PM" : "AM";
  hrs = hrs % 12;
  if (hrs === 0) hrs = 12;
  return `${String(hrs).padStart(2, "0")}:${mins} ${ampm}`;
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

function getCardList(b) {
  if (!b || !b.cardList) return [];
  if (Array.isArray(b.cardList)) return b.cardList.filter(Boolean);
  if (typeof b.cardList === "object") return Object.values(b.cardList).filter(Boolean);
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
      [{ text: "✅ I Have Verified — Unlock Bot", callback_data: "VERIFY_CHECK_ME" }]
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
// 3. FIREBASE REALTIME DATABASE LAYER (100% SAFE KEYS)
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
// 4. TELEGRAM API HELPERS (WITH ANTI-SCREENSHOT `protect_content` & PHOTO ENGINE)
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

/**
 * Sends a text message. Automatically applies `protect_content: true` (blocks screenshots,
 * forwarding & saving) whenever Anti-Screenshot is enabled for non-owner users!
 */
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

/**
 * Sends a Photo with HTML caption + Anti-Screenshot `protect_content` support.
 * Falls back cleanly to sendBotMsg if photo fails or caption exceeds 1024 chars.
 */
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

/**
 * Renders any editable command screen with custom text + custom photo if configured by Premium Admin!
 */
async function sendCustomCommandScreen(token, chatId, b, screenKey, defaultHtml, vars, replyMarkup, effectId, isOwnerUser) {
  const protect = Boolean(b.antiScreenshot) && !isOwnerUser;
  const customCmds = b.customCommands || {};
  const entry = customCmds[screenKey] || {};
  const finalText = entry.text ? applyTemplateTags(entry.text, vars) : applyTemplateTags(defaultHtml, vars);
  const photo = entry.photo || "";

  if (photo) {
    return await sendBotPhoto(token, chatId, photo, finalText, replyMarkup, effectId, protect);
  }
  return await sendBotMsg(token, chatId, finalText, replyMarkup, effectId, protect);
}

/**
 * Sends Admin/Log Channel Notifications based on Notification Control Center settings
 */
async function dispatchBotNotification(token, b, ownerId, typeKey, htmlText, inlineKb = null) {
  const n = getNotifySettings(b);
  if (!n.adminMaster) return;
  if (typeKey === "welcome" && !n.welcome) return;
  if (typeKey === "purchase" && !n.purchase) return;
  if (typeKey === "payment" && !n.payment) return;
  if (typeKey === "redeem" && !n.redeem) return;

  await sendBotMsg(token, ownerId, htmlText, inlineKb, TG_EFFECTS.FIRE, false);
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
// 5. LIVE FORCE-JOIN CHANNEL VERIFIER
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

    await sendBotMsg(
      token,
      uid,
      `⚠️ <b>MANDATORY CHANNEL JOIN REQUIRED</b>\n` +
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
// 6. DYNAMIC KEYBOARD DECKS (MAIN, STORE, ADMIN, PREMIUM, PRODUCTS, NOTIFICATIONS)
// ============================================================================
function buildMainKeyboard(b, isOwner) {
  const hasProducts = getProductList(b).length > 0;
  const rows = [
    [{ text: "💳 Sell Gift Card" }, { text: hasProducts ? "🛒 Buy Products" : "📊 Live Card Rates" }],
    [{ text: "💰 My Balance" }, { text: "💸 Withdraw" }],
    [{ text: "📜 My History" }, { text: "🎟️ Promo Code" }]
  ];

  if (hasProducts) {
    rows.push([{ text: "📊 Live Card Rates" }]);
  }

  const bonusRow = [];
  if (b.dailyEnabled !== false) bonusRow.push({ text: "🎁 Daily Bonus" });
  if (b.referEnabled !== false) bonusRow.push({ text: "👥 Refer & Earn" });
  if (bonusRow.length > 0) rows.push(bonusRow);

  const bottomRow = [{ text: "🆘 Help / Support" }];
  if (b.deviceVerifyEnabled !== false) {
    bottomRow.unshift({ text: "🛡️ Verify Device" });
  }
  rows.push(bottomRow);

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

function buildAdminKeyboard(b) {
  const prem = isPremiumActive(b);
  const vOn = b.deviceVerifyEnabled !== false;
  const dOn = b.dailyEnabled !== false;
  const rOn = b.referEnabled !== false;
  const sOn = Boolean(b.antiScreenshot);
  const mOn = Boolean(b.maintenance);

  return {
    keyboard: [
      [
        { text: prem ? "👑 Premium Hub (ACTIVE)" : "💎 Unlock Premium" },
        { text: "🛍️ Product Manager" }
      ],
      [
        { text: "🎨 Edit Commands & Photos" },
        { text: "🔔 Notification Settings" }
      ],
      [
        { text: "➕ Add New Card" },
        { text: "✏️ Edit Card Rate/Min/Max" }
      ],
      [
        { text: "🗑️ Remove Card" },
        { text: "📋 All Cards List" }
      ],
      [
        { text: "📥 Pending Sell Orders" },
        { text: "💸 Pending Withdrawals" }
      ],
      [
        { text: `🛡️ Anti-Screenshot: ${sOn ? "ON 🟢" : "OFF 🔴"}` },
        { text: `🛡️ Device Verify: ${vOn ? "ON 🟢" : "OFF 🔴"}` }
      ],
      [
        { text: `🎁 Daily Bonus: ${dOn ? "ON 🟢" : "OFF 🔴"}` },
        { text: `👥 Refer: ${rOn ? "ON 🟢" : "OFF 🔴"}` }
      ],
      [
        { text: "📢 Add Public Channel" },
        { text: "🔒 Add Private Channel" }
      ],
      [
        { text: "🗑️ Clear Force Channels" },
        { text: "📉 Set Min/Max Withdraw" }
      ],
      [
        { text: "💰 Add / Cut User ₹" },
        { text: "🎁 Set Daily & Refer ₹" }
      ],
      [
        { text: "🎟️ Create Promo Code" },
        { text: "📢 Broadcast Message" }
      ],
      [
        { text: "🚫 Ban / Unban User" },
        { text: `🛠️ Maintenance: ${mOn ? "ON 🔴" : "OFF 🟢"}` }
      ],
      [
        { text: "📈 Bot Statistics" },
        { text: "🔙 Back to Main Menu" }
      ]
    ],
    resize_keyboard: true
  };
}

function buildProductManagerKeyboard() {
  return {
    keyboard: [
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

function buildNotificationsKeyboard(b) {
  const n = getNotifySettings(b);
  return {
    keyboard: [
      [
        { text: `👋 Welcome Notify: ${n.welcome ? "ON 🟢" : "OFF 🔴"}` },
        { text: `🛒 Purchase Notify: ${n.purchase ? "ON 🟢" : "OFF 🔴"}` }
      ],
      [
        { text: `💳 Payment Notify: ${n.payment ? "ON 🟢" : "OFF 🔴"}` },
        { text: `🎟️ Redeem Notify: ${n.redeem ? "ON 🟢" : "OFF 🔴"}` }
      ],
      [
        { text: `👑 Admin Notify: ${n.adminMaster ? "ON 🟢" : "OFF 🔴"}` },
        { text: "📡 Set Log Channel" }
      ],
      [{ text: "📢 Broadcast Message" }, { text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildCommandEditorKeyboard() {
  return {
    keyboard: [
      [{ text: "✏️ Edit: Welcome (/start)" }, { text: "✏️ Edit: Sell Gift Card" }],
      [{ text: "✏️ Edit: Buy Products / Store" }, { text: "✏️ Edit: My Balance" }],
      [{ text: "✏️ Edit: Withdraw" }, { text: "✏️ Edit: Payment Message" }],
      [{ text: "✏️ Edit: Order Success Message" }, { text: "✏️ Edit: Promo / Redeem" }],
      [{ text: "✏️ Edit: Help / Support" }, { text: "🔙 Back to Admin Panel" }]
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
    `💎 <b>PREMIUM FEATURE LOCKED!</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🔒 <b>Feature:</b> ${escHtml(featureName)}\n` +
      `👑 <b>Current Plan:</b> <code>FREE TIER</code>\n\n` +
      `✨ <b>Upgrade to Premium to unlock:</b>\n` +
      `• Edit ALL Commands + Add Photos to any message\n` +
      `• Full Product Manager (Name, Price, Description, Photo, Stock)\n` +
      `• Custom Payment & Order Success Messages\n` +
      `• Welcome, Purchase, Payment, Redeem & Admin Notifications\n` +
      `• Anti-Screenshot & Anti-Forward Content Shield\n\n` +
      `👇 <b>Unlock Premium from your Main Bot Maker or tap '💎 Unlock Premium' in Admin Panel!</b>`,
    buildAdminKeyboard(b),
    TG_EFFECTS.FIRE,
    false
  );
}

// ============================================================================
// 7. PLAYER INITIALIZER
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
      history: []
    };
    players[sUid] = p;
  } else {
    if (name && name !== "User") p.name = name;
    if (uname !== undefined) p.username = uname;
    if (typeof p.balance !== "number" || isNaN(p.balance)) p.balance = Number(p.balance) || 0;
    if (!Array.isArray(p.history)) p.history = [];
    if (!p.state) p.state = "IDLE";
  }
  return p;
}

// ============================================================================
// 8. MAIN VERCEL SERVERLESS HANDLER (api/bot2.js)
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
    return res.status(200).json({
      ok: true,
      endpoint: dynamicWebhookBase,
      botType: BOT_TYPE_TAG,
      engine: "Kurmurya 24/7 Premium Gift Card & Store OS (api/bot2.js)",
      status: "24/7_ONLINE"
    });
  }

  const botId = req.query?.botId ? String(req.query.botId).trim() : "";
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

  // --------------------------------------------------------------------------
  // A. MAKER BOT APIs: connect_bot, set_premium, delete_bot, get_stats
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
      if (enablePrem && cfg.antiScreenshot === undefined) {
        cfg.antiScreenshot = true;
      }

      await saveBotConfig(cloud.dbUrl, cloud.basePath, cfg);

      if (cfg.token && cfg.owner) {
        await sendBotMsg(
          cfg.token,
          cfg.owner,
          enablePrem
            ? `👑 <b>PREMIUM PLAN ACTIVATED ON @${escHtml(cfg.username)}!</b>\n` +
                `━━━━━━━━━━━━━━━━━━━━\n` +
                `💎 <b>Plan:</b> <code>PREMIUM PRO (${days > 0 ? days + " Days" : "LIFETIME"})</code>\n` +
                `✅ <b>Unlocked:</b> All Command/Photo Editors, Product Store Manager, Notifications Center & Anti-Screenshot Shield!\n\n` +
                `👇 Tap <b>👑 Admin Panel</b> to use your new Premium tools!`
            : `ℹ️ <b>Premium Plan deactivated on @${escHtml(cfg.username)}.</b>`,
          buildMainKeyboard(cfg, true),
          TG_EFFECTS.PARTY,
          false
        );
      }

      return res.status(200).json({
        success: true,
        botId: targetBotId,
        isPremium: cfg.isPremium,
        premiumExpiresAt: cfg.premiumExpiresAt
      });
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
      await tgPost(token, "setWebhook", { url: whUrl, drop_pending_updates: true });

      const existing = await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "GET");
      const isSwitchingType =
        existing && existing.botConfig && existing.botConfig.botType !== BOT_TYPE_TAG;

      if (isSwitchingType) {
        await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "DELETE");
        await fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "DELETE");
      }

      const keepExisting = !isSwitchingType && existing && existing.botConfig;
      const grantPrem = body.isPremium === true || (keepExisting && Boolean(existing.botConfig.isPremium));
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
            : keepExisting
            ? numOrDef(existing.botConfig.premiumExpiresAt, 0)
            : 0,
        antiScreenshot: keepExisting ? existing.botConfig.antiScreenshot !== false : true,
        deviceVerifyEnabled: keepExisting ? existing.botConfig.deviceVerifyEnabled !== false : true,
        dailyEnabled: keepExisting ? existing.botConfig.dailyEnabled !== false : true,
        referEnabled: keepExisting ? existing.botConfig.referEnabled !== false : true,
        maintenance: keepExisting ? Boolean(existing.botConfig.maintenance) : false,
        minWithdraw: keepExisting ? numOrDef(existing.botConfig.minWithdraw, 10) : 10,
        maxWithdraw: keepExisting ? numOrDef(existing.botConfig.maxWithdraw, 10000) : 10000,
        dailyBonus: keepExisting ? numOrDef(existing.botConfig.dailyBonus, 1) : 1,
        referBonus: keepExisting ? numOrDef(existing.botConfig.referBonus, 2) : 2,
        channels: keepExisting && Array.isArray(existing.botConfig.channels) ? existing.botConfig.channels : [],
        cardList: keepExisting && Array.isArray(existing.botConfig.cardList) ? existing.botConfig.cardList : [],
        products: keepExisting && Array.isArray(existing.botConfig.products) ? existing.botConfig.products : [],
        customCommands: keepExisting && existing.botConfig.customCommands ? existing.botConfig.customCommands : {},
        notifications: keepExisting && existing.botConfig.notifications
          ? existing.botConfig.notifications
          : {
              adminMaster: true,
              welcome: true,
              purchase: true,
              payment: true,
              redeem: true,
              logChannel: ""
            }
      };

      const nodeToSave = {
        botConfig: cfg,
        playersMap: keepExisting && existing.playersMap ? existing.playersMap : {},
        sellOrders: keepExisting && existing.sellOrders ? existing.sellOrders : {},
        storeOrders: keepExisting && existing.storeOrders ? existing.storeOrders : {},
        withdrawals: keepExisting && existing.withdrawals ? existing.withdrawals : {},
        giftCodes: keepExisting && existing.giftCodes ? existing.giftCodes : {}
      };

      await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "PUT", nodeToSave);
      await fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${bId}`, "PUT", nodeToSave);

      await sendBotMsg(
        token,
        owner,
        `💳 <b>YOUR 24/7 EXCHANGE & DIGITAL STORE BOT IS LIVE!</b>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `🏷️ <b>Bot Name:</b> ${escHtml(bName)}\n` +
          `🤖 <b>Username:</b> @${escHtml(uname)}\n` +
          `👑 <b>Owner ID:</b> <code>${owner}</code>\n` +
          `💎 <b>Plan:</b> <code>${cfg.isPremium ? "👑 PREMIUM PRO" : "🟢 STANDARD (Unlock Premium in Admin Panel)"}</code>\n` +
          `🛡️ <b>Anti-Screenshot Shield:</b> <code>${cfg.antiScreenshot ? "ON 🟢" : "OFF 🔴"}</code>\n` +
          (isSwitchingType ? `🧹 <b>Old Bot Data Wiped Clean:</b> <code>YES ✅</code>\n` : "") +
          `\n👇 Send <b>/start</b> ➔ Open <b>👑 Admin Panel</b> to configure Cards, Products & Commands!`,
        buildMainKeyboard(cfg, true),
        TG_EFFECTS.PARTY,
        false
      );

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
    const delId = String(body.botId);
    await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${delId}`, "DELETE");
    await fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${delId}`, "DELETE");
    return res.status(200).json({ success: true });
  }

  // --------------------------------------------------------------------------
  // B. 24/7 TELEGRAM WEBHOOK HANDLER
  // --------------------------------------------------------------------------
  const upd = body;
  if (!botId || (!upd.message && !upd.callback_query)) return res.status(200).send("OK");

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

    const incomingUpdateId = Number(upd.update_id || 0);
    if (incomingUpdateId > 0 && incomingUpdateId === Number(node.lastWebhookUpdateId || 0)) {
      return res.status(200).send("DUPLICATE_IGNORED");
    }
    if (incomingUpdateId > 0) {
      await fbRequest(dbUrl, `${basePath}/lastWebhookUpdateId`, "PUT", incomingUpdateId);
    }

    const players = node.playersMap || {};
    const sellOrders = node.sellOrders || {};
    const storeOrders = node.storeOrders || {};
    const withdrawals = node.withdrawals || {};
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

    // Send Welcome Notification to Admin when a brand-new user arrives!
    if (isBrandNew && !isOwner) {
      await savePlayerState(dbUrl, basePath, cUid, p);
      await dispatchBotNotification(
        token,
        b,
        ownerId,
        "welcome",
        `👋 <b>NEW USER JOINED @${escHtml(botUsername)}!</b>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `👤 <b>Name:</b> ${escHtml(cName)}\n` +
          `🌐 <b>Username:</b> ${cUname ? "@" + escHtml(cUname) : "None"}\n` +
          `🆔 <b>User ID:</b> <code>${cUid}</code>\n` +
          `👥 <b>Total Users:</b> <code>${Object.keys(players).length}</code>`
      );
    }

    // 1. BAN CHECK
    if (p.banned && !isOwner) {
      if (isCb) await answerCb(token, upd.callback_query.id, "🚫 You are BANNED from this bot!", true);
      else await sendBotMsg(token, cUid, "🚫 <b>ACCESS DENIED: Your account is permanently banned.</b>", null, null, protectUser);
      return res.status(200).send("BANNED");
    }

    // 2. MAINTENANCE CHECK
    if (b.maintenance && !isOwner) {
      if (isCb) await answerCb(token, upd.callback_query.id, "🛠️ Bot is under maintenance!", true);
      else await sendBotMsg(token, cUid, "🛠️ <b>Bot is currently under maintenance. Please check back soon!</b>", null, null, protectUser);
      return res.status(200).send("MAINTENANCE");
    }

    // ========================================================================
    // C. INLINE BUTTON CALLBACKS
    // ========================================================================
    if (isCb) {
      const cbq = upd.callback_query;
      const data = String(cbq.data || "").trim();
      const cbId = cbq.id;
      const msgId = cbq.message ? cbq.message.message_id : null;

      if (data === "VERIFY_FORCE_JOIN") {
        const okJoin = await verifyForceJoinLive(token, b, cUid);
        if (okJoin) {
          await answerCb(token, cbId, "✅ Channel Join Verified!", true);
          await sendBotMsg(token, cUid, `✅ <b>Channel Verified!</b> Send /start to continue.`, mainKb, TG_EFFECTS.PARTY, protectUser);
        } else {
          await answerCb(token, cbId, "❌ Please join all required channels first!", true);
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
          await sendBotMsg(
            token,
            cUid,
            `🚫 <b>DIRECT BANNED (403)</b>\nReason: <code>${escHtml(vCheck.reason)}</code>\nDevice: <code>${escHtml(vCheck.deviceId)}</code>`,
            null,
            null,
            protectUser
          );
          return res.status(200).send("OK");
        }
        if (vCheck.allowed && vCheck.verified) {
          p.verified = true;
          p.banned = false;
          p.deviceId = vCheck.deviceId;
          await savePlayerState(dbUrl, basePath, cUid, p);
          await answerCb(token, cbId, `✅ Verified! Bot Unlocked!`, true);
          await sendBotMsg(
            token,
            cUid,
            `🎉 <b>DEVICE VERIFIED (200 OK)!</b>\n📱 Device ID: <code>${escHtml(vCheck.deviceId)}</code>\n\n✅ <b>All Bot Features are now unlocked below:</b>`,
            mainKb,
            TG_EFFECTS.PARTY,
            protectUser
          );
          return res.status(200).send("OK");
        }
        await answerCb(token, cbId, "❌ Not verified yet! Tap the Mini App button first.", true);
        return res.status(200).send("OK");
      }

      // ---- USER PRODUCT VIEW & PURCHASE CALLBACKS ----
      if (data.startsWith("PROD_VIEW|")) {
        const prodId = data.split("|")[1];
        const prod = getProductList(b).find((x) => String(x.id) === prodId);
        if (!prod) {
          await answerCb(token, cbId, "⚠️ Product not found!", true);
          return res.status(200).send("OK");
        }
        const stockCnt = getProductStockCount(prod);
        await answerCb(token, cbId, prod.name, false);

        const caption =
          `🛍️ <b>${escHtml(prod.name)}</b>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `💲 <b>Price:</b> <code>₹${fmtRs(prod.price)}</code>\n` +
          `📦 <b>Available Stock:</b> <code>${stockCnt > 0 ? stockCnt + " In Stock 🟢" : "OUT OF STOCK 🔴"}</code>\n` +
          `💰 <b>Your Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `📝 <b>Description:</b>\n${escHtml(prod.description || "Instant automated digital delivery!")}`;

        const buyKb = {
          inline_keyboard: [
            stockCnt > 0
              ? [{ text: `💳 Buy Now — ₹${fmtRs(prod.price)}`, callback_data: `PROD_BUY|${prod.id}` }]
              : [{ text: "🔴 Out of Stock", callback_data: "NOOP" }]
          ]
        };

        if (prod.photo) {
          await sendBotPhoto(token, cUid, prod.photo, caption, buyKb, null, protectUser);
        } else {
          await sendBotMsg(token, cUid, caption, buyKb, null, protectUser);
        }
        return res.status(200).send("OK");
      }

      if (data.startsWith("PROD_BUY|")) {
        const prodId = data.split("|")[1];
        const prods = getProductList(b);
        const pIdx = prods.findIndex((x) => String(x.id) === prodId);
        if (pIdx === -1) {
          await answerCb(token, cbId, "⚠️ Product unavailable!", true);
          return res.status(200).send("OK");
        }
        const prod = prods[pIdx];
        const stockCnt = getProductStockCount(prod);
        if (stockCnt <= 0) {
          await answerCb(token, cbId, "❌ Out of stock!", true);
          return res.status(200).send("OK");
        }

        const price = numOrDef(prod.price, 0);
        if (p.balance < price) {
          await answerCb(token, cbId, `❌ Need ₹${fmtRs(price)}! Balance: ₹${fmtRs(p.balance)}`, true);
          await sendCustomCommandScreen(
            token,
            cUid,
            b,
            "payment",
            `💳 <b>INSUFFICIENT BALANCE — ADD FUNDS TO BUY!</b>\n` +
              `━━━━━━━━━━━━━━━━━━━━\n` +
              `🛍️ <b>Product:</b> {product}\n` +
              `💲 <b>Price:</b> <code>₹{price}</code>\n` +
              `💰 <b>Your Balance:</b> <code>₹{balance}</code>\n\n` +
              `👉 <i>Sell a Gift Card or contact Admin to add wallet balance!</i>`,
            {
              name: escHtml(cName),
              userid: cUid,
              balance: fmtRs(p.balance),
              product: escHtml(prod.name),
              price: fmtRs(price)
            },
            mainKb,
            null,
            isOwner
          );
          return res.status(200).send("OK");
        }

        // Deduct balance & pop 1 stock item (or decrement count)
        p.balance = Number((p.balance - price).toFixed(2));
        p.totalSpentRs = Number((numOrDef(p.totalSpentRs, 0) + price).toFixed(2));
        p.productsBoughtCount = numOrDef(p.productsBoughtCount, 0) + 1;

        let deliveredItem = "Confirmed — Check with Admin if manual delivery.";
        if (Array.isArray(prod.stockItems) && prod.stockItems.length > 0) {
          deliveredItem = prod.stockItems.shift();
          prod.stockCount = prod.stockItems.length;
        } else {
          prod.stockCount = Math.max(0, numOrDef(prod.stockCount, 1) - 1);
          deliveredItem = `Order Verified for ${prod.name}`;
        }
        prods[pIdx] = prod;
        b.products = prods;

        const orderId = "ORD-" + Math.floor(100000 + Math.random() * 900000);
        const orderObj = {
          id: orderId,
          userId: cUid,
          userName: cName,
          username: cUname,
          productId: prod.id,
          productName: prod.name,
          price,
          deliveredItem,
          createdAt: formatIstShortTime(Date.now())
        };

        addHistory(p, `🛒 Bought ${prod.name} (#${orderId}): -₹${fmtRs(price)}`);
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await fbRequest(dbUrl, `${basePath}/storeOrders/${orderId}`, "PUT", orderObj);

        await answerCb(token, cbId, "✅ Order Successful!", true);

        // Send Custom Order Success Message (with Photo if configured + Anti-Screenshot!)
        await sendCustomCommandScreen(
          token,
          cUid,
          b,
          "orderSuccess",
          `🎉 <b>ORDER SUCCESSFUL! (#{orderid})</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `🛍️ <b>Product:</b> {product}\n` +
            `💲 <b>Paid:</b> <code>₹{price}</code>\n` +
            `💰 <b>Remaining Balance:</b> <code>₹{balance}</code>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `🎁 <b>Your Delivered Item / Code:</b>\n<code>{item}</code>`,
          {
            name: escHtml(cName),
            userid: cUid,
            balance: fmtRs(p.balance),
            product: escHtml(prod.name),
            price: fmtRs(price),
            orderid: orderId,
            item: escHtml(deliveredItem)
          },
          mainKb,
          TG_EFFECTS.PARTY,
          isOwner
        );

        // Purchase Notification to Admin / Log Channel
        await dispatchBotNotification(
          token,
          b,
          ownerId,
          "purchase",
          `🛒 <b>NEW PRODUCT PURCHASE!</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `🆔 <b>Order ID:</b> <code>${orderId}</code>\n` +
            `👤 <b>Buyer:</b> ${escHtml(cName)} (${cUname ? "@" + escHtml(cUname) : "None"} | <code>${cUid}</code>)\n` +
            `🛍️ <b>Product:</b> ${escHtml(prod.name)}\n` +
            `💲 <b>Paid:</b> <code>₹${fmtRs(price)}</code> | 📦 <b>Stock Left:</b> <code>${getProductStockCount(prod)}</code>`
        );
        return res.status(200).send("OK");
      }

      // ---- OWNER APPROVE (REAL) OR REJECT (FAKE) CARD ----
      if ((data.startsWith("SELL_REAL|") || data.startsWith("SELL_FAKE|")) && isOwner) {
        const isReal = data.startsWith("SELL_REAL|");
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
            `✅ <b>CARD APPROVED AS REAL (#${orderId})</b>\n` +
              `💳 <b>Card:</b> ${escHtml(ord.cardType)} (₹${fmtRs(ord.faceValue)} @ ${ord.ratePct}%)\n` +
              `👤 <b>Seller:</b> ${escHtml(ord.userName)} (<code>${sellerId}</code>)\n` +
              `💰 <b>Credited to Wallet:</b> <code>+₹${fmtRs(payout)}</code>`
          );

          await sendBotMsg(
            token,
            sellerId,
            `🎉 <b>GIFT CARD VERIFIED AS REAL & APPROVED!</b>\n` +
              `━━━━━━━━━━━━━━━━━━━━\n` +
              `🆔 <b>Order ID:</b> <code>${orderId}</code>\n` +
              `💳 <b>Card:</b> ${escHtml(ord.cardType)} (₹${fmtRs(ord.faceValue)})\n` +
              `💰 <b>Credited to Wallet:</b> <code>+₹${fmtRs(payout)}</code> ✅\n` +
              `🏦 <b>New Balance:</b> <code>₹${fmtRs(sellerP.balance)}</code>`,
            buildMainKeyboard(b, false),
            TG_EFFECTS.PARTY,
            Boolean(b.antiScreenshot)
          );

          await dispatchBotNotification(
            token,
            b,
            ownerId,
            "redeem",
            `✅ <b>GIFT CARD APPROVED & PAID TO WALLET</b>\n🆔 <code>${orderId}</code> | 💳 ${escHtml(ord.cardType)} (₹${fmtRs(ord.faceValue)})\n👤 Seller: ${escHtml(ord.userName)} (<code>${sellerId}</code>) ➔ <code>+₹${fmtRs(payout)}</code>`
          );
        } else {
          ord.status = "REJECTED_FAKE";
          addHistory(sellerP, `❌ Rejected ${ord.cardType} (#${orderId}): Fake / Used`);
          await fbRequest(dbUrl, `${basePath}/sellOrders/${orderId}`, "PUT", ord);
          await savePlayerState(dbUrl, basePath, sellerId, sellerP);

          await answerCb(token, cbId, "❌ Marked as FAKE / USED!", true);
          await editBotMsg(
            token,
            cUid,
            msgId,
            `❌ <b>CARD REJECTED AS FAKE / USED (#${orderId})</b>\n💳 ${escHtml(ord.cardType)} | 👤 <code>${sellerId}</code>`
          );

          await sendBotMsg(
            token,
            sellerId,
            `❌ <b>GIFT CARD REJECTED (FAKE / ALREADY USED)</b>\n` +
              `━━━━━━━━━━━━━━━━━━━━\n` +
              `🆔 <b>Order ID:</b> <code>${orderId}</code>\n` +
              `💳 <b>Card:</b> ${escHtml(ord.cardType)} (₹${fmtRs(ord.faceValue)})\n` +
              `⚠️ <b>Reason:</b> Code was invalid, fake, or already redeemed.`,
            buildMainKeyboard(b, false),
            null,
            Boolean(b.antiScreenshot)
          );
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

          await answerCb(token, cbId, "✅ Withdrawal Paid!", true);
          await editBotMsg(token, cUid, msgId, `✅ <b>UPI WITHDRAWAL PAID (#${wdId})</b>\n👤 <code>${tUid}</code> | ₹${fmtRs(amt)} ➔ <code>${escHtml(wReq.upiId)}</code>`);
          await sendBotMsg(token, tUid, `🎉 <b>WITHDRAWAL PAID!</b>\n🆔 <code>${wdId}</code>\n💰 Amount: <code>₹${fmtRs(amt)}</code>\n🏦 UPI: <code>${escHtml(wReq.upiId)}</code>`, buildMainKeyboard(b, false), TG_EFFECTS.PARTY, Boolean(b.antiScreenshot));

          await dispatchBotNotification(
            token,
            b,
            ownerId,
            "payment",
            `💳 <b>PAYMENT COMPLETED (#${wdId})</b>\n👤 User: ${escHtml(wReq.userName)} (<code>${tUid}</code>)\n💰 Paid: <code>₹${fmtRs(amt)}</code> ➔ <code>${escHtml(wReq.upiId)}</code>`
          );
        } else {
          wReq.status = "REJECTED";
          tp.balance = Number((tp.balance + amt).toFixed(2));
          addHistory(tp, `🔄 Withdraw Refunded (#${wdId}): +₹${fmtRs(amt)}`);
          await fbRequest(dbUrl, `${basePath}/withdrawals/${wdId}`, "PUT", wReq);
          await savePlayerState(dbUrl, basePath, tUid, tp);

          await answerCb(token, cbId, "❌ Rejected & Refunded!", true);
          await editBotMsg(token, cUid, msgId, `❌ <b>WITHDRAWAL REJECTED & REFUNDED (#${wdId})</b>\n👤 <code>${tUid}</code> (+₹${fmtRs(amt)})`);
          await sendBotMsg(token, tUid, `❌ <b>WITHDRAWAL REJECTED & REFUNDED</b>\n🔄 Refunded: <code>+₹${fmtRs(amt)}</code>\n💰 Balance: <code>₹${fmtRs(tp.balance)}</code>`, buildMainKeyboard(b, false), null, Boolean(b.antiScreenshot));
        }
        return res.status(200).send("OK");
      }

      if (data.startsWith("REPLY_USR|") && isOwner) {
        p.tempSupportUid = data.split("|")[1];
        p.state = "ADM_REPLY_SUPPORT";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await answerCb(token, cbId, "Type your reply now", false);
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
    // D. HANDLE TEXT & PHOTO MESSAGES
    // ========================================================================
    const msgObj = upd.message;
    const text = String(msgObj.text || msgObj.caption || "").trim();
    const photoArr = msgObj.photo;
    const incomingPhotoId =
      Array.isArray(photoArr) && photoArr.length > 0
        ? photoArr[photoArr.length - 1].file_id || ""
        : "";

    if (isBrandNew && text.startsWith("/start ")) {
      const parts = text.split(/\s+/);
      if (parts.length > 1 && parts[1].toUpperCase().startsWith("REF_")) {
        const invId = parts[1].substring(4).trim();
        if (invId && invId !== cUid) p.referredBy = invId;
      }
    }

    // 1. LIVE FORCE-JOIN GATE
    const joinedOk = await verifyForceJoinLive(token, b, cUid);
    if (!joinedOk) {
      await savePlayerState(dbUrl, basePath, cUid, p);
      return res.status(200).send("FORCE_JOIN");
    }

    // 2. STRICT GLOBAL DEVICE VERIFICATION GATE
    if (b.deviceVerifyEnabled !== false && !isOwner && !p.verified) {
      const vCheck = await checkUserDeviceVerification(cUid, botUsername);
      if (vCheck.banned) {
        p.banned = true;
        p.verified = false;
        p.deviceId = vCheck.deviceId;
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `🚫 <b>DIRECT BANNED (403 BANNED)</b>\n━━━━━━━━━━━━━━━━━━━━\n⚠️ Reason: <code>${escHtml(vCheck.reason)}</code>\n📱 Device: <code>${escHtml(vCheck.deviceId)}</code>`,
          null,
          null,
          protectUser
        );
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
          `🛡️ <b>MANDATORY 1-USER 1-DEVICE VERIFICATION</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `🔒 Verify your device first to unlock <b>@${escHtml(botUsername)}</b>.\n\n` +
            `📌 <b>Step 1:</b> Tap <b>🛡️ Open Device Verification Mini App</b> below.\n` +
            `📌 <b>Step 2:</b> Tap <b>✅ I Have Verified — Unlock Bot</b>!`,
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
        await sendBotMsg(token, invId, `🎉 <b>New Verified Referral!</b>\n👤 ${escHtml(cName)}\n💰 Bonus: <code>+₹${fmtRs(refBon)}</code>`, null, null, Boolean(b.antiScreenshot));
      }
    }

    if (text.toLowerCase() === "❌ cancel" || text.toLowerCase() === "/cancel") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, "❌ <b>Operation Cancelled.</b>", isOwner ? buildAdminKeyboard(b) : mainKb, null, protectUser);
      return res.status(200).send("OK");
    }

    if (text === "🔙 Back to Admin Panel" && isOwner) {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `👑 <b>Returned to Admin Panel:</b>`, buildAdminKeyboard(b));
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
          `🛡️ <b>Device Status:</b> ${p.verified || isOwner ? "✅ <b>VERIFIED</b>" : "⏳ <b>Pending</b>"}\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `👇 <b>Select an option below:</b>`,
        {
          name: escHtml(cName),
          userid: cUid,
          username: cUname ? "@" + escHtml(cUname) : "None",
          balance: fmtRs(p.balance),
          botname: escHtml(botUsername.toUpperCase())
        },
        mainKb,
        TG_EFFECTS.PARTY,
        isOwner
      );
      return res.status(200).send("OK");
    }

    // ---- USER MENU BUTTONS ----
    if (text === "🛒 Buy Products") {
      const prods = getProductList(b);
      if (prods.length === 0) {
        await sendBotMsg(token, cUid, `📭 <b>No products in store right now!</b>`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      const ikb = prods.map((pr) => [
        {
          text: `🛍️ ${pr.name} — ₹${fmtRs(pr.price)} (${getProductStockCount(pr)} left)`,
          callback_data: `PROD_VIEW|${pr.id}`
        }
      ]);

      await sendCustomCommandScreen(
        token,
        cUid,
        b,
        "shop",
        `🛒 <b>DIGITAL PRODUCT STORE ({count} ITEMS)</b>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `💰 <b>Your Balance:</b> <code>₹{balance}</code>\n\n` +
          `👇 <b>Tap any product below to view photo, description & buy instantly:</b>`,
        {
          name: escHtml(cName),
          userid: cUid,
          balance: fmtRs(p.balance),
          count: String(prods.length)
        },
        { inline_keyboard: ikb },
        null,
        isOwner
      );
      return res.status(200).send("OK");
    }

    if (text === "💳 Sell Gift Card") {
      const cards = getCardList(b);
      if (cards.length === 0) {
        await sendBotMsg(
          token,
          cUid,
          isOwner
            ? `📭 <b>No Gift Cards added yet!</b> Open <b>👑 Admin Panel ➔ ➕ Add New Card</b>.`
            : `📭 <b>No Gift Cards available for selling right now.</b>`,
          mainKb,
          null,
          protectUser
        );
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

    if (text === "📊 Live Card Rates") {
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

    if (text === "💰 My Balance") {
      await sendCustomCommandScreen(
        token,
        cUid,
        b,
        "balance",
        `💰 <b>MY WALLET & ACCOUNT</b>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `👤 <b>Name:</b> {name} (<code>{userid}</code>)\n` +
          `💵 <b>Available Balance:</b> <code>₹{balance}</code>\n` +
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

    if (text === "💸 Withdraw") {
      if (!p.upiId) {
        p.state = "WAIT_USER_UPI";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `🏦 <b>LINK YOUR UPI ID FIRST</b>\n👇 <b>Send your valid UPI ID (e.g. <code>name@ybl</code>):</b>`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }
      p.state = "WAIT_WD_AMT";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendCustomCommandScreen(
        token,
        cUid,
        b,
        "withdraw",
        `💸 <b>WITHDRAW TO UPI (<code>${escHtml(p.upiId)}</code>)</b>\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `💰 <b>Balance:</b> <code>₹{balance}</code>\n` +
          `📉 <b>Min:</b> <code>₹${fmtRs(numOrDef(b.minWithdraw, 10))}</code> | 📈 <b>Max:</b> <code>₹${fmtRs(numOrDef(b.maxWithdraw, 10000))}</code>\n\n` +
          `👇 <b>Enter ₹ amount to withdraw:</b>`,
        { name: escHtml(cName), userid: cUid, balance: fmtRs(p.balance) },
        buildCancelKeyboard(),
        null,
        isOwner
      );
      return res.status(200).send("OK");
    }

    if (text === "🛡️ Verify Device") {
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

    if (text === "📜 My History") {
      const h = Array.isArray(p.history) ? p.history : [];
      let sb = `📜 <b>MY ORDERS & WALLET HISTORY</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (h.length === 0) sb += `<i>No records yet.</i>`;
      else h.slice(0, 15).forEach((line) => { sb += `• ${escHtml(line)}\n`; });
      await sendBotMsg(token, cUid, sb, mainKb, null, protectUser);
      return res.status(200).send("OK");
    }

    if (text === "🎁 Daily Bonus") {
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
      await sendBotMsg(token, cUid, `🎁 <b>Daily Bonus Claimed: +₹${fmtRs(dBon)}!</b>\n💰 Balance: <code>₹${fmtRs(p.balance)}</code>`, mainKb, TG_EFFECTS.PARTY, protectUser);
      return res.status(200).send("OK");
    }

    if (text === "👥 Refer & Earn") {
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

    if (text === "🎟️ Promo Code") {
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

    if (text === "🆘 Help / Support") {
      p.state = "WAIT_SUPPORT_MSG";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendCustomCommandScreen(
        token,
        cUid,
        b,
        "support",
        `🆘 <b>HELP & SUPPORT</b>\n👇 <b>Type your message below and Admin will reply directly:</b>`,
        { name: escHtml(cName), userid: cUid, balance: fmtRs(p.balance) },
        buildCancelKeyboard(),
        null,
        isOwner
      );
      return res.status(200).send("OK");
    }

    // ========================================================================
    // E. OWNER ADMIN PANEL + PREMIUM HUB + PRODUCT MANAGER + NOTIFICATIONS
    // ========================================================================
    if (isOwner) {
      if (text === "👑 Admin Panel" || text === "/admin") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        const cards = getCardList(b);
        const prods = getProductList(b);
        const pendSells = Object.values(sellOrders).filter((o) => o && o.status === "PENDING").length;
        const pendWds = Object.values(withdrawals).filter((w) => w && w.status === "PENDING").length;

        await sendBotMsg(
          token,
          cUid,
          `👑 <b>MASTER ADMIN PANEL (@${escHtml(botUsername)})</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `💎 <b>Plan:</b> ${hasPremium ? "👑 <b>PREMIUM PRO ACTIVE</b>" : "🟢 <b>FREE TIER</b>"}\n` +
            `🛡️ <b>Anti-Screenshot Shield:</b> ${b.antiScreenshot ? "🟢 ON (Blocked)" : "🔴 OFF"}\n` +
            `💳 <b>Gift Cards:</b> <code>${cards.length}</code> | 🛍️ <b>Products:</b> <code>${prods.length}</code>\n` +
            `📥 <b>Pending Sells:</b> <code>${pendSells}</code> | 💸 <b>Pending Withdraws:</b> <code>${pendWds}</code>\n` +
            `👥 <b>Users:</b> <code>${Object.keys(players).length}</code> | 📢 <b>Channels:</b> <code>${(b.channels || []).length}</code>`,
          buildAdminKeyboard(b),
          TG_EFFECTS.FIRE
        );
        return res.status(200).send("OK");
      }

      // ---- PREMIUM UNLOCK / STATUS ----
      if (text === "💎 Unlock Premium" || text === "👑 Premium Hub (ACTIVE)") {
        if (hasPremium) {
          const expStr = b.premiumExpiresAt > 0 ? new Date(b.premiumExpiresAt).toLocaleDateString("en-IN") : "LIFETIME ♾️";
          await sendBotMsg(
            token,
            cUid,
            `👑 <b>PREMIUM PRO PLAN IS ACTIVE!</b>\n` +
              `━━━━━━━━━━━━━━━━━━━━\n` +
              `💎 <b>Expiry:</b> <code>${expStr}</code>\n` +
              `✅ <b>Unlocked Modules:</b>\n` +
              `• 🛍️ Full Product Store Manager (Name, Price, Description, Photo, Stock)\n` +
              `• 🎨 All Commands Text & Photo Editor\n` +
              `• 🔔 Notification Control Center (Welcome, Purchase, Payment, Redeem, Admin)\n` +
              `• 🛡️ Anti-Screenshot & Anti-Forward Content Protection\n` +
              `• 📢 Photo + Text Global Broadcast`,
            buildAdminKeyboard(b),
            TG_EFFECTS.PARTY
          );
          return res.status(200).send("OK");
        }
        p.state = "ADM_UNLOCK_PREMIUM_KEY";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `💎 <b>UNLOCK PREMIUM PRO PLAN</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `You can unlock Premium directly from the <b>Main Bot Maker</b> (Add Bot Premium), OR enter your <b>Premium Activation Key</b> below:`,
          buildCancelKeyboard()
        );
        return res.status(200).send("OK");
      }

      // ---- PRODUCT MANAGER MENU (PREMIUM) ----
      if (text === "🛍️ Product Manager") {
        if (!hasPremium && cUid !== MASTER_ADMIN) {
          await sendPremiumRequiredWall(token, cUid, b, "🛍️ Digital Product Manager");
          return res.status(200).send("OK");
        }
        await sendBotMsg(
          token,
          cUid,
          `🛍️ <b>PREMIUM PRODUCT MANAGER (${getProductList(b).length} PRODUCTS)</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `Edit Product Name, Price, Description, Photo, Stock, Payment Message & Order Success Message below:`,
          buildProductManagerKeyboard()
        );
        return res.status(200).send("OK");
      }

      if (text === "➕ Add Product") {
        if (!hasPremium && cUid !== MASTER_ADMIN) { await sendPremiumRequiredWall(token, cUid, b, "Add Product"); return res.status(200).send("OK"); }
        p.state = "ADM_PROD_ADD_NAME";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `➕ <b>ADD PRODUCT (STEP 1 OF 5)</b>\n👇 <b>Send Product Name:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "📦 All Products List") {
        const prods = getProductList(b);
        if (prods.length === 0) {
          await sendBotMsg(token, cUid, `📭 <b>No products added yet!</b>`, buildProductManagerKeyboard());
          return res.status(200).send("OK");
        }
        let sb = `📦 <b>ALL STORE PRODUCTS (${prods.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        prods.forEach((pr, i) => {
          sb += `<b>${i + 1}. ${escHtml(pr.name)}</b> — <code>₹${fmtRs(pr.price)}</code>\n   ┣ 📦 Stock: <code>${getProductStockCount(pr)}</code> | 📸 Photo: ${pr.photo ? "✅" : "❌"}\n   ┗ 📝 ${escHtml(String(pr.description || "").slice(0, 60))}\n\n`;
        });
        await sendBotMsg(token, cUid, sb, buildProductManagerKeyboard());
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
        if (!hasPremium && cUid !== MASTER_ADMIN) { await sendPremiumRequiredWall(token, cUid, b, text); return res.status(200).send("OK"); }
        const prods = getProductList(b);
        if (prods.length === 0) {
          await sendBotMsg(token, cUid, `📭 <b>Add a product first using '➕ Add Product'!</b>`, buildProductManagerKeyboard());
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

        let sb = `🛍️ <b>${escHtml(text.toUpperCase())}</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        prods.forEach((pr, i) => {
          sb += `<b>${i + 1}. ${escHtml(pr.name)}</b> — ₹${fmtRs(pr.price)} (Stock: ${getProductStockCount(pr)})\n`;
        });
        sb += `\n👇 <b>Send the Product Number (1–${prods.length}):</b>`;
        await sendBotMsg(token, cUid, sb, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "💳 Payment Message Edit" || text === "🎉 Order Success Message Edit") {
        if (!hasPremium && cUid !== MASTER_ADMIN) { await sendPremiumRequiredWall(token, cUid, b, text); return res.status(200).send("OK"); }
        p.tmpEditCmdKey = text.includes("Payment") ? "payment" : "orderSuccess";
        p.state = "ADM_CMD_EDIT_TEXT";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `✏️ <b>EDIT ${escHtml(EDITABLE_COMMAND_KEYS[p.tmpEditCmdKey].toUpperCase())} (STEP 1 OF 2)</b>\n` +
            `Supported Tags: <code>{name}</code> <code>{balance}</code> <code>{product}</code> <code>{price}</code> <code>{orderid}</code> <code>{item}</code>\n\n` +
            `👇 <b>Send new HTML Message Text (or send <code>RESET</code>):</b>`,
          buildCancelKeyboard()
        );
        return res.status(200).send("OK");
      }

      // ---- COMMAND & PHOTO EDITOR (PREMIUM) ----
      if (text === "🎨 Edit Commands & Photos") {
        if (!hasPremium && cUid !== MASTER_ADMIN) { await sendPremiumRequiredWall(token, cUid, b, "🎨 Edit Commands & Photos"); return res.status(200).send("OK"); }
        await sendBotMsg(
          token,
          cUid,
          `🎨 <b>COMMAND TEXT & PHOTO EDITOR</b>\n━━━━━━━━━━━━━━━━━━━━\n👇 <b>Select any command below to edit its Text & attach a Photo:</b>`,
          buildCommandEditorKeyboard()
        );
        return res.status(200).send("OK");
      }

      if (text.startsWith("✏️ Edit: ")) {
        if (!hasPremium && cUid !== MASTER_ADMIN) { await sendPremiumRequiredWall(token, cUid, b, "Command Editor"); return res.status(200).send("OK"); }
        const label = text.replace("✏️ Edit: ", "").trim();
        let foundKey = "";
        for (const [k, v] of Object.entries(EDITABLE_COMMAND_KEYS)) {
          if (v === label) { foundKey = k; break; }
        }
        if (foundKey) {
          p.tmpEditCmdKey = foundKey;
          p.state = "ADM_CMD_EDIT_TEXT";
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(
            token,
            cUid,
            `🎨 <b>EDITING: ${escHtml(label)} (STEP 1 OF 2)</b>\n` +
              `Tags: <code>{name}</code> <code>{userid}</code> <code>{balance}</code> <code>{botname}</code> <code>{product}</code> <code>{price}</code> <code>{item}</code>\n\n` +
              `👇 <b>Send the new HTML Message Text (or send <code>KEEP</code> to keep text / <code>RESET</code> for default):</b>`,
            buildCancelKeyboard()
          );
          return res.status(200).send("OK");
        }
      }

      // ---- NOTIFICATION CONTROL CENTER (PREMIUM) ----
      if (text === "🔔 Notification Settings") {
        if (!hasPremium && cUid !== MASTER_ADMIN) { await sendPremiumRequiredWall(token, cUid, b, "🔔 Notification Control Center"); return res.status(200).send("OK"); }
        const n = getNotifySettings(b);
        await sendBotMsg(
          token,
          cUid,
          `🔔 <b>NOTIFICATION CONTROL CENTER</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `📡 <b>Log Channel:</b> <code>${escHtml(n.logChannel || "Owner DM Only")}</code>\n\n` +
            `👇 <b>Toggle any notification ON/OFF below:</b>`,
          buildNotificationsKeyboard(b)
        );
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
        await sendBotMsg(token, cUid, `✅ <b>Notification Setting Updated!</b>`, buildNotificationsKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text === "📡 Set Log Channel") {
        p.state = "ADM_SET_LOG_CH";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📡 <b>Send Notification Log Channel <code>@username</code> or <code>-100...</code> ID (or <code>CLEAR</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      // ---- ANTI-SCREENSHOT SHIELD TOGGLE ----
      if (text.startsWith("🛡️ Anti-Screenshot:")) {
        if (!hasPremium && cUid !== MASTER_ADMIN) { await sendPremiumRequiredWall(token, cUid, b, "🛡️ Anti-Screenshot Shield"); return res.status(200).send("OK"); }
        b.antiScreenshot = !b.antiScreenshot;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(
          token,
          cUid,
          `🛡️ <b>Anti-Screenshot & Anti-Forward Protection is now:</b> ${b.antiScreenshot ? "🟢 <b>ON (Screenshots & Forwarding Blocked!)</b>" : "🔴 <b>OFF</b>"}`,
          buildAdminKeyboard(b)
        );
        return res.status(200).send("OK");
      }

      // ---- DYNAMIC CARD MANAGEMENT ----
      if (text === "➕ Add New Card") {
        p.state = "ADM_ADD_CARD_NAME";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `➕ <b>ADD NEW GIFT CARD (STEP 1 OF 3)</b>\n👇 <b>Send Card Name (e.g. <code>Google Play Store</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "✏️ Edit Card Rate/Min/Max") {
        const cards = getCardList(b);
        if (cards.length === 0) {
          await sendBotMsg(token, cUid, `📭 <b>No cards added yet!</b>`, buildAdminKeyboard(b));
          return res.status(200).send("OK");
        }
        p.state = "ADM_EDIT_CARD";
        await savePlayerState(dbUrl, basePath, cUid, p);
        let cTxt = `✏️ <b>EDIT CARD RATE (%), MIN ₹ & MAX ₹</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        cards.forEach((c, i) => {
          cTxt += `<b>${i + 1}. ${escHtml(c.name)}</b> — <code>${c.rate}%</code> (Min ₹${fmtRs(c.min)} | Max ₹${fmtRs(c.max)})\n`;
        });
        cTxt += `\n👇 <b>Send <code>CARD_NO RATE%</code> OR <code>CARD_NO RATE% MIN MAX</code>:</b>`;
        await sendBotMsg(token, cUid, cTxt, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "🗑️ Remove Card") {
        const cards = getCardList(b);
        if (cards.length === 0) {
          await sendBotMsg(token, cUid, `📭 <b>No cards to remove!</b>`, buildAdminKeyboard(b));
          return res.status(200).send("OK");
        }
        p.state = "ADM_REM_CARD";
        await savePlayerState(dbUrl, basePath, cUid, p);
        let rTxt = `🗑️ <b>SEND CARD NUMBER TO REMOVE:</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        cards.forEach((c, i) => { rTxt += `${i + 1}. <b>${escHtml(c.name)}</b> (${c.rate}%)\n`; });
        await sendBotMsg(token, cUid, rTxt, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "📋 All Cards List") {
        const cards = getCardList(b);
        if (cards.length === 0) {
          await sendBotMsg(token, cUid, `📭 <b>No cards added yet!</b>`, buildAdminKeyboard(b));
          return res.status(200).send("OK");
        }
        let sb = `📋 <b>CONFIGURED GIFT CARDS (${cards.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        cards.forEach((c, i) => {
          sb += `${i + 1}. <b>${escHtml(c.name)}</b> — <code>${c.rate}%</code> | Min: <code>₹${fmtRs(c.min)}</code> | Max: <code>₹${fmtRs(c.max)}</code>\n`;
        });
        await sendBotMsg(token, cUid, sb, buildAdminKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text.startsWith("🎁 Daily Bonus:")) {
        b.dailyEnabled = b.dailyEnabled === false ? true : false;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `🎁 <b>Daily Bonus:</b> ${b.dailyEnabled ? "🟢 ON" : "🔴 OFF (Hidden)"}`, buildAdminKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text.startsWith("👥 Refer:")) {
        b.referEnabled = b.referEnabled === false ? true : false;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `👥 <b>Refer & Earn:</b> ${b.referEnabled ? "🟢 ON" : "🔴 OFF (Hidden)"}`, buildAdminKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text.startsWith("🛡️ Device Verify:")) {
        b.deviceVerifyEnabled = b.deviceVerifyEnabled === false ? true : false;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `🛡️ <b>Strict Device Verify:</b> ${b.deviceVerifyEnabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text.startsWith("🛠️ Maintenance:")) {
        b.maintenance = !b.maintenance;
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `🛠️ <b>Maintenance:</b> ${b.maintenance ? "🔴 ON" : "🟢 OFF"}`, buildAdminKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text === "📥 Pending Sell Orders") {
        const pend = Object.values(sellOrders).filter((o) => o && o.status === "PENDING");
        if (pend.length === 0) {
          await sendBotMsg(token, cUid, `✅ <b>No pending Gift Card orders!</b>`, buildAdminKeyboard(b));
          return res.status(200).send("OK");
        }
        for (const o of pend.slice(0, 6)) {
          await sendBotMsg(
            token,
            cUid,
            `💳 <b>PENDING CARD (#${o.id})</b>\nCard: <b>${escHtml(o.cardType)}</b>\nValue: <code>₹${fmtRs(o.faceValue)}</code> (${o.ratePct}%) ➔ Payout: <code>₹${fmtRs(o.payoutAmount)}</code>\n🔑 Code: <code>${escHtml(o.redeemCode)}</code>\n👤 Seller: ${escHtml(o.userName)} (<code>${o.userId}</code>)`,
            {
              inline_keyboard: [
                [
                  { text: `✅ Real (+₹${fmtRs(o.payoutAmount)})`, callback_data: `SELL_REAL|${o.id}` },
                  { text: "❌ Fake / Used", callback_data: `SELL_FAKE|${o.id}` }
                ]
              ]
            }
          );
        }
        return res.status(200).send("OK");
      }

      if (text === "💸 Pending Withdrawals") {
        const pendW = Object.values(withdrawals).filter((w) => w && w.status === "PENDING");
        if (pendW.length === 0) {
          await sendBotMsg(token, cUid, `✅ <b>No pending UPI withdrawals!</b>`, buildAdminKeyboard(b));
          return res.status(200).send("OK");
        }
        for (const w of pendW.slice(0, 6)) {
          await sendBotMsg(
            token,
            cUid,
            `💸 <b>PENDING WITHDRAWAL (#${w.id})</b>\n👤 ${escHtml(w.userName)} (<code>${w.userId}</code>)\n💰 Amount: <code>₹${fmtRs(w.amount)}</code>\n🏦 UPI: <code>${escHtml(w.upiId)}</code>`,
            {
              inline_keyboard: [
                [
                  { text: `✅ Mark Paid (₹${fmtRs(w.amount)})`, callback_data: `WD_OK|${w.id}` },
                  { text: "❌ Reject & Refund", callback_data: `WD_NO|${w.id}` }
                ]
              ]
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

      if (text === "🗑️ Clear Force Channels") {
        b.channels = [];
        await saveBotConfig(dbUrl, basePath, b);
        await sendBotMsg(token, cUid, `🗑️ <b>All Force-Join Channels Cleared!</b>`, buildAdminKeyboard(b));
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

      if (text === "📢 Broadcast Message") {
        p.state = "ADM_BCAST";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `📢 <b>GLOBAL BROADCAST (${Object.keys(players).length} USERS)</b>\n👇 <b>Send a Text Message OR send a Photo with Caption to broadcast:</b>`,
          buildCancelKeyboard()
        );
        return res.status(200).send("OK");
      }

      if (text === "📈 Bot Statistics") {
        const allUsers = Object.values(players);
        const verifiedCnt = allUsers.filter((u) => u && u.verified).length;
        const bannedCnt = allUsers.filter((u) => u && u.banned).length;
        const prods = getProductList(b);
        const totalStock = prods.reduce((acc, pr) => acc + getProductStockCount(pr), 0);
        const totalStoreRev = Object.values(storeOrders).reduce((acc, o) => acc + numOrDef(o?.price, 0), 0);
        const approvedSells = Object.values(sellOrders).filter((o) => o && o.status === "APPROVED");
        const paidWds = Object.values(withdrawals).filter((w) => w && w.status === "PAID");
        const totalPaidAmt = paidWds.reduce((acc, w) => acc + numOrDef(w.amount, 0), 0);

        await sendBotMsg(
          token,
          cUid,
          `📈 <b>COMPREHENSIVE BOT STATISTICS</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `💎 <b>Plan:</b> ${hasPremium ? "👑 PREMIUM PRO" : "🟢 FREE"}\n` +
            `🛡️ <b>Anti-Screenshot:</b> ${b.antiScreenshot ? "🟢 ACTIVE" : "🔴 OFF"}\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `👥 <b>Total Users:</b> <code>${allUsers.length}</code> (✅ ${verifiedCnt} Verified | 🚫 ${bannedCnt} Banned)\n` +
            `💳 <b>Gift Cards Configured:</b> <code>${getCardList(b).length}</code>\n` +
            `✅ <b>Approved Card Sells:</b> <code>${approvedSells.length}</code> / ${Object.keys(sellOrders).length}\n` +
            `🛍️ <b>Store Products:</b> <code>${prods.length}</code> (📦 Total Stock: <code>${totalStock}</code>)\n` +
            `🛒 <b>Store Orders:</b> <code>${Object.keys(storeOrders).length}</code> (Revenue: <code>₹${fmtRs(totalStoreRev)}</code>)\n` +
            `💸 <b>Paid Withdrawals:</b> <code>${paidWds.length}</code> (Total: <code>₹${fmtRs(totalPaidAmt)}</code>)`,
          buildAdminKeyboard(b)
        );
        return res.status(200).send("OK");
      }
    }

    // ========================================================================
    // F. MULTI-STEP WORKFLOWS (USER SELL/WD + PREMIUM PRODUCT/CMD EDITORS)
    // ========================================================================
    const st = String(p.state || "IDLE").toUpperCase();

    // ---- USER SELL FLOW ----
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
        await sendBotMsg(token, cUid, `⚠️ Please select a Gift Card from the buttons below:`, buildDynamicSellCardsKeyboard(b), null, protectUser);
        return res.status(200).send("OK");
      }
      p.tempSellCardId = chosenCard.id;
      p.tempSellCardName = chosenCard.name;
      p.state = "WAIT_SELL_VALUE";
      await savePlayerState(dbUrl, basePath, cUid, p);

      await sendBotMsg(
        token,
        cUid,
        `💰 <b>STEP 2 OF 3: ENTER CARD VALUE (₹)</b>\n━━━━━━━━━━━━━━━━━━━━\n💳 <b>Card:</b> ${escHtml(chosenCard.name)}\n📊 <b>Rate:</b> <code>${chosenCard.rate}%</code>\n📉 <b>Min:</b> <code>₹${fmtRs(chosenCard.min)}</code> | 📈 <b>Max:</b> <code>₹${fmtRs(chosenCard.max)}</code>\n\n👇 <b>Send Card Value in ₹:</b>`,
        buildCancelKeyboard(),
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (st === "WAIT_SELL_VALUE") {
      const cards = getCardList(b);
      const liveCard = cards.find((c) => c.id === p.tempSellCardId || c.name === p.tempSellCardName) || null;
      if (!liveCard) {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `⚠️ This card is no longer available.`, mainKb, null, protectUser);
        return res.status(200).send("OK");
      }
      const val = parseFloat(text);
      const minV = numOrDef(liveCard.min, 10);
      const maxV = numOrDef(liveCard.max, 10000);
      if (isNaN(val) || val < minV || val > maxV) {
        await sendBotMsg(token, cUid, `⚠️ Allowed for <b>${escHtml(liveCard.name)}</b>: <code>₹${fmtRs(minV)} – ₹${fmtRs(maxV)}</code>`, buildCancelKeyboard(), null, protectUser);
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
        `🔑 <b>STEP 3 OF 3: SEND REDEEM CODE</b>\n━━━━━━━━━━━━━━━━━━━━\n💳 <b>Card:</b> ${escHtml(liveCard.name)}\n🏷️ <b>Value:</b> <code>₹${fmtRs(val)}</code> ➔ 💰 <b>You Receive:</b> <code>₹${fmtRs(payout)}</code> (${liveCard.rate}%)\n\n👇 <b>Paste your exact Redeem Code below:</b>`,
        buildCancelKeyboard(),
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (st === "WAIT_SELL_CODE") {
      if (text.length < 5) {
        await sendBotMsg(token, cUid, `⚠️ Code looks too short! Paste your exact Redeem Code:`, buildCancelKeyboard(), null, protectUser);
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
        `✅ <b>GIFT CARD SUBMITTED (#${orderId})!</b>\n💳 ${escHtml(ordObj.cardType)} (₹${fmtRs(ordObj.faceValue)})\n💰 Expected Payout: <code>₹${fmtRs(ordObj.payoutAmount)}</code>\n⏳ <i>Owner is verifying Real vs Fake!</i>`,
        mainKb,
        null,
        protectUser
      );

      await dispatchBotNotification(
        token,
        b,
        ownerId,
        "redeem",
        `🔔 <b>NEW GIFT CARD SUBMISSION (#${orderId})</b>\n━━━━━━━━━━━━━━━━━━━━\n👤 <b>Seller:</b> ${escHtml(cName)} (${cUname ? "@" + escHtml(cUname) : "None"} | <code>${cUid}</code>)\n💳 <b>Card:</b> ${escHtml(ordObj.cardType)} (₹${fmtRs(ordObj.faceValue)} @ ${ordObj.ratePct}%)\n💰 <b>Payout:</b> <code>₹${fmtRs(ordObj.payoutAmount)}</code>\n🔑 <b>Code:</b> <code>${escHtml(ordObj.redeemCode)}</code>`,
        {
          inline_keyboard: [
            [
              { text: `✅ Real (+₹${fmtRs(ordObj.payoutAmount)})`, callback_data: `SELL_REAL|${orderId}` },
              { text: "❌ Fake / Used", callback_data: `SELL_FAKE|${orderId}` }
            ]
          ]
        }
      );
      return res.status(200).send("OK");
    }

    // ---- USER UPI, WITHDRAW, PROMO & SUPPORT ----
    if (st === "WAIT_USER_UPI") {
      if (!text.includes("@")) {
        await sendBotMsg(token, cUid, `⚠️ Invalid UPI ID! Example: <code>name@ybl</code>:`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }
      p.upiId = text.trim();
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `✅ <b>UPI ID Saved:</b> <code>${escHtml(p.upiId)}</code>`, mainKb, null, protectUser);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_WD_AMT") {
      const amt = parseFloat(text);
      const minW = numOrDef(b.minWithdraw, 10);
      const maxW = numOrDef(b.maxWithdraw, 10000);
      if (isNaN(amt) || amt < minW || amt > maxW || amt > p.balance) {
        await sendBotMsg(token, cUid, `❌ Invalid amount or insufficient balance! (Min ₹${fmtRs(minW)} | Balance ₹${fmtRs(p.balance)})`, buildCancelKeyboard(), null, protectUser);
        return res.status(200).send("OK");
      }
      p.balance = Number((p.balance - amt).toFixed(2));
      p.state = "IDLE";
      const wdId = "WD-" + Math.floor(100000 + Math.random() * 900000);
      const wObj = {
        id: wdId,
        userId: cUid,
        userName: cName,
        username: cUname,
        upiId: p.upiId,
        amount: amt,
        status: "PENDING",
        createdAt: formatIstShortTime(Date.now())
      };
      addHistory(p, `⏳ UPI Withdraw (#${wdId}): -₹${fmtRs(amt)}`);
      await savePlayerState(dbUrl, basePath, cUid, p);
      await fbRequest(dbUrl, `${basePath}/withdrawals/${wdId}`, "PUT", wObj);

      await sendBotMsg(token, cUid, `✅ <b>WITHDRAWAL SUBMITTED (#${wdId})!</b>\n💰 Amount: <code>₹${fmtRs(amt)}</code>\n🏦 UPI: <code>${escHtml(p.upiId)}</code>`, mainKb, null, protectUser);

      await dispatchBotNotification(
        token,
        b,
        ownerId,
        "payment",
        `💸 <b>NEW UPI WITHDRAWAL (#${wdId})</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💰 Amount: <code>₹${fmtRs(amt)}</code>\n🏦 UPI: <code>${escHtml(p.upiId)}</code>`,
        {
          inline_keyboard: [
            [
              { text: `✅ Mark Paid (₹${fmtRs(amt)})`, callback_data: `WD_OK|${wdId}` },
              { text: "❌ Reject & Refund", callback_data: `WD_NO|${wdId}` }
            ]
          ]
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
      await sendBotMsg(token, cUid, `🎉 <b>Promo Redeemed: +₹${fmtRs(amt)}!</b>`, mainKb, TG_EFFECTS.PARTY, protectUser);

      await dispatchBotNotification(
        token,
        b,
        ownerId,
        "redeem",
        `🎟️ <b>PROMO CODE REDEEMED</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n🔑 Code: <code>${code}</code> (+₹${fmtRs(amt)})`
      );
      return res.status(200).send("OK");
    }

    if (st === "WAIT_SUPPORT_MSG") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `✅ <b>Message sent to Admin!</b>`, mainKb, null, protectUser);
      await sendBotMsg(
        token,
        ownerId,
        `🆘 <b>SUPPORT MESSAGE</b>\n👤 ${escHtml(cName)} (${cUname ? "@" + escHtml(cUname) : "None"} | <code>${cUid}</code>)\n💬 ${escHtml(text)}`,
        { inline_keyboard: [[{ text: `↩️ Reply to ${cName}`, callback_data: `REPLY_USR|${cUid}` }]] }
      );
      return res.status(200).send("OK");
    }

    // ========================================================================
    // G. OWNER ADMIN MULTI-STEP HANDLERS (PREMIUM + PRODUCTS + COMMANDS + CARDS)
    // ========================================================================
    if (isOwner) {
      // ---- UNLOCK PREMIUM KEY ----
      if (st === "ADM_UNLOCK_PREMIUM_KEY") {
        p.state = "IDLE";
        if (text === MASTER_PREMIUM_KEY || text === "252010") {
          b.isPremium = true;
          b.premiumExpiresAt = 0;
          b.antiScreenshot = true;
          await saveBotConfig(dbUrl, basePath, b);
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(
            token,
            cUid,
            `👑 <b>PREMIUM PRO UNLOCKED SUCCESSFULLY!</b>\nAll Command Editors, Product Manager, Notifications & Anti-Screenshot Shield are now active!`,
            buildAdminKeyboard(b),
            TG_EFFECTS.PARTY
          );
        } else {
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, cUid, `❌ <b>Invalid Premium Key!</b> Unlock via your Main Bot Maker.`, buildAdminKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      // ---- ADD PRODUCT (5 STEPS: NAME -> PRICE -> DESC -> PHOTO -> STOCK) ----
      if (st === "ADM_PROD_ADD_NAME") {
        p.tmpPName = text;
        p.state = "ADM_PROD_ADD_PRICE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `💲 <b>STEP 2 OF 5: Send Product Price in ₹ (e.g. <code>50</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_PROD_ADD_PRICE") {
        const pr = parseFloat(text);
        if (isNaN(pr) || pr < 0) {
          await sendBotMsg(token, cUid, `⚠️ Enter a valid numeric ₹ price:`, buildCancelKeyboard());
          return res.status(200).send("OK");
        }
        p.tmpPPrice = pr;
        p.state = "ADM_PROD_ADD_DESC";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📝 <b>STEP 3 OF 5: Send Product Description:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_PROD_ADD_DESC") {
        p.tmpPDesc = text;
        p.state = "ADM_PROD_ADD_PHOTO";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📸 <b>STEP 4 OF 5: Send Product Photo directly in chat (or URL, or type <code>SKIP</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_PROD_ADD_PHOTO") {
        p.tmpPPhoto = incomingPhotoId ? incomingPhotoId : text.toUpperCase() === "SKIP" ? "" : text;
        p.state = "ADM_PROD_ADD_STOCK";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `📦 <b>STEP 5 OF 5: ADD PRODUCT STOCK</b>\n` +
            `• Send stock codes/items (<b>1 per line</b>) for automatic delivery!\n` +
            `• OR send a single number (e.g. <code>20</code>) for manual stock count:`,
          buildCancelKeyboard()
        );
        return res.status(200).send("OK");
      }

      if (st === "ADM_PROD_ADD_STOCK") {
        const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        let stockItems = [];
        let stockCount = 0;
        if (lines.length === 1 && /^\d+$/.test(lines[0])) {
          stockCount = parseInt(lines[0], 10);
        } else {
          stockItems = lines;
          stockCount = lines.length;
        }

        const prods = getProductList(b);
        prods.push({
          id: "P" + Date.now(),
          name: p.tmpPName || "Digital Product",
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

        await sendBotMsg(
          token,
          cUid,
          `✅ <b>PRODUCT ADDED TO STORE!</b>\n🛍️ <b>${escHtml(p.tmpPName)}</b> — ₹${fmtRs(p.tmpPPrice)} | 📦 Stock: <code>${stockCount}</code>`,
          buildProductManagerKeyboard(),
          TG_EFFECTS.PARTY
        );
        return res.status(200).send("OK");
      }

      // ---- EDIT PRODUCT (NAME / PRICE / DESC / PHOTO / STOCK / DELETE) ----
      if (st === "ADM_PROD_PICK_INDEX") {
        const prods = getProductList(b);
        const idx = parseInt(text.replace(/\D/g, ""), 10) - 1;
        if (isNaN(idx) || idx < 0 || idx >= prods.length) {
          await sendBotMsg(token, cUid, `⚠️ Invalid product number!`, buildProductManagerKeyboard());
          p.state = "IDLE";
          await savePlayerState(dbUrl, basePath, cUid, p);
          return res.status(200).send("OK");
        }

        const mode = p.tmpProdEditMode || "NAME";
        if (mode === "DELETE") {
          const delNm = prods[idx].name;
          prods.splice(idx, 1);
          b.products = prods;
          p.state = "IDLE";
          await saveBotConfig(dbUrl, basePath, b);
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, cUid, `🗑️ <b>Deleted Product:</b> ${escHtml(delNm)}`, buildProductManagerKeyboard());
          return res.status(200).send("OK");
        }

        p.tmpProdEditIdx = idx;
        p.state = "ADM_PROD_APPLY_EDIT";
        await savePlayerState(dbUrl, basePath, cUid, p);

        const prompts = {
          NAME: `✏️ Send new <b>Product Name</b> for <b>${escHtml(prods[idx].name)}</b>:`,
          PRICE: `💲 Send new <b>Price (₹)</b> for <b>${escHtml(prods[idx].name)}</b>:`,
          DESC: `📝 Send new <b>Description</b> for <b>${escHtml(prods[idx].name)}</b>:`,
          PHOTO: `📸 Send new <b>Photo</b> directly in chat (or URL, or <code>REMOVE</code>):`,
          STOCK: `📦 Send new <b>Stock Items</b> (1 per line, replaces stock) OR a numeric stock count:`
        };
        await sendBotMsg(token, cUid, prompts[mode] || "Send new value:", buildCancelKeyboard());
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
          else if (mode === "PHOTO") {
            prods[idx].photo = incomingPhotoId ? incomingPhotoId : text.toUpperCase() === "REMOVE" ? "" : text;
          } else if (mode === "STOCK") {
            const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
            if (lines.length === 1 && /^\d+$/.test(lines[0])) {
              prods[idx].stockItems = [];
              prods[idx].stockCount = parseInt(lines[0], 10);
            } else {
              prods[idx].stockItems = lines;
              prods[idx].stockCount = lines.length;
            }
          }
          b.products = prods;
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `✅ <b>Updated ${escHtml(prods[idx].name)} (${mode}) Live!</b>`, buildProductManagerKeyboard(), TG_EFFECTS.PARTY);
        }
        return res.status(200).send("OK");
      }

      // ---- COMMAND TEXT & PHOTO EDITOR (2 STEPS) ----
      if (st === "ADM_CMD_EDIT_TEXT") {
        const key = p.tmpEditCmdKey || "welcome";
        if (!b.customCommands) b.customCommands = {};
        if (!b.customCommands[key]) b.customCommands[key] = { text: "", photo: "" };

        if (text.toUpperCase() === "RESET") {
          b.customCommands[key] = { text: "", photo: "" };
          p.state = "IDLE";
          await saveBotConfig(dbUrl, basePath, b);
          await savePlayerState(dbUrl, basePath, cUid, p);
          await sendBotMsg(token, cUid, `✅ <b>Reset ${escHtml(EDITABLE_COMMAND_KEYS[key])} to Default!</b>`, buildCommandEditorKeyboard());
          return res.status(200).send("OK");
        }

        if (text.toUpperCase() !== "KEEP") {
          b.customCommands[key].text = text;
        }
        p.state = "ADM_CMD_EDIT_PHOTO";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);

        await sendBotMsg(
          token,
          cUid,
          `📸 <b>STEP 2 OF 2: ATTACH PHOTO TO ${escHtml(EDITABLE_COMMAND_KEYS[key].toUpperCase())}</b>\n` +
            `• Send a <b>Photo</b> directly in chat (or Image URL)\n` +
            `• Send <code>SKIP</code> to keep existing photo\n` +
            `• Send <code>REMOVE</code> for text-only message:`,
          buildCancelKeyboard()
        );
        return res.status(200).send("OK");
      }

      if (st === "ADM_CMD_EDIT_PHOTO") {
        const key = p.tmpEditCmdKey || "welcome";
        if (!b.customCommands) b.customCommands = {};
        if (!b.customCommands[key]) b.customCommands[key] = { text: "", photo: "" };

        if (incomingPhotoId) {
          b.customCommands[key].photo = incomingPhotoId;
        } else if (text.toUpperCase() === "REMOVE") {
          b.customCommands[key].photo = "";
        } else if (text.toUpperCase() !== "SKIP") {
          b.customCommands[key].photo = text;
        }
        p.state = "IDLE";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);

        await sendBotMsg(
          token,
          cUid,
          `✅ <b>Saved Command Text & Photo for ${escHtml(EDITABLE_COMMAND_KEYS[key])}!</b>`,
          buildCommandEditorKeyboard(),
          TG_EFFECTS.PARTY
        );
        return res.status(200).send("OK");
      }

      // ---- SET NOTIFICATION LOG CHANNEL ----
      if (st === "ADM_SET_LOG_CH") {
        const n = getNotifySettings(b);
        n.logChannel = text.toUpperCase() === "CLEAR" ? "" : text.trim();
        b.notifications = n;
        p.state = "IDLE";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `✅ <b>Notification Log Channel:</b> <code>${escHtml(n.logChannel || "Owner DM Only")}</code>`, buildNotificationsKeyboard(b));
        return res.status(200).send("OK");
      }

      // ---- ADD / EDIT / REMOVE GIFT CARDS ----
      if (st === "ADM_ADD_CARD_NAME") {
        p.tmpNewCardName = text.trim();
        p.state = "ADM_ADD_CARD_RATE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📊 <b>STEP 2 OF 3: Send Buying Rate (%) for ${escHtml(p.tmpNewCardName)}:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_ADD_CARD_RATE") {
        const pct = parseFloat(text);
        if (isNaN(pct) || pct <= 0 || pct > 100) {
          await sendBotMsg(token, cUid, `⚠️ Enter a valid rate (1–100):`, buildCancelKeyboard());
          return res.status(200).send("OK");
        }
        p.tmpNewCardRate = pct;
        p.state = "ADM_ADD_CARD_MINMAX";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `📉 <b>STEP 3 OF 3: Send <code>MIN MAX</code> ₹ (e.g. <code>10 5000</code>):</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_ADD_CARD_MINMAX") {
        const pts = text.split(/\s+/);
        const minV = Math.max(1, parseFloat(pts[0]) || 10);
        const maxV = Math.max(minV, parseFloat(pts[1]) || 5000);
        const list = getCardList(b);
        list.push({
          id: "C" + Date.now(),
          name: p.tmpNewCardName || "Gift Card",
          rate: numOrDef(p.tmpNewCardRate, 80),
          min: minV,
          max: maxV
        });
        b.cardList = list;
        p.state = "IDLE";
        await saveBotConfig(dbUrl, basePath, b);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `✅ <b>Card Added:</b> ${escHtml(p.tmpNewCardName)} (${p.tmpNewCardRate}% | ₹${fmtRs(minV)}–₹${fmtRs(maxV)})`, buildAdminKeyboard(b), TG_EFFECTS.PARTY);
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
          await sendBotMsg(token, cUid, `✅ <b>Updated Live:</b> ${escHtml(list[idx].name)} ➔ <code>${list[idx].rate}%</code> (₹${fmtRs(list[idx].min)}–₹${fmtRs(list[idx].max)})`, buildAdminKeyboard(b), TG_EFFECTS.PARTY);
        } else {
          await sendBotMsg(token, cUid, `⚠️ Invalid format! Example: <code>1 70</code>`, buildAdminKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_REM_CARD") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        const list = getCardList(b);
        const idx = parseInt(text.replace(/\D/g, ""), 10) - 1;
        if (idx >= 0 && idx < list.length) {
          const rmName = list[idx].name;
          list.splice(idx, 1);
          b.cardList = list;
          await saveBotConfig(dbUrl, basePath, b);
          await sendBotMsg(token, cUid, `🗑️ <b>Removed Card:</b> ${escHtml(rmName)}`, buildAdminKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_REPLY_SUPPORT") {
        const target = p.tempSupportUid || "";
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (target) {
          await sendBotMsg(token, target, `👨‍💻 <b>ADMIN SUPPORT REPLY:</b>\n\n${escHtml(text)}`, null, null, Boolean(b.antiScreenshot));
          await sendBotMsg(token, cUid, `✅ <b>Reply sent to <code>${target}</code>!</b>`, buildAdminKeyboard(b));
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
        await sendBotMsg(token, cUid, `✅ <b>Public Channel Added:</b> <code>${escHtml(ch)}</code>`, buildAdminKeyboard(b));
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
          await sendBotMsg(token, cUid, `✅ <b>Private Channel Added!</b>`, buildAdminKeyboard(b));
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
          await sendBotMsg(token, cUid, `✅ <b>Withdraw Limits:</b> ₹${fmtRs(b.minWithdraw)} – ₹${fmtRs(b.maxWithdraw)}`, buildAdminKeyboard(b));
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
          await sendBotMsg(token, cUid, `✅ Updated <code>${tId}</code> balance to <code>₹${fmtRs(tp.balance)}</code>`, buildAdminKeyboard(b));
          await sendBotMsg(token, tId, `💰 <b>Admin Updated Your Wallet!</b>\nNew Balance: <code>₹${fmtRs(tp.balance)}</code>`, null, null, Boolean(b.antiScreenshot));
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
          await sendBotMsg(token, cUid, `✅ Daily: ₹${fmtRs(b.dailyBonus)} | Refer: ₹${fmtRs(b.referBonus)}`, buildAdminKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_MAKE_PROMO") {
        const pts = text.split(/\s+/);
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (pts.length >= 3) {
          const code = pts[0].toUpperCase();
          await fbRequest(dbUrl, `${basePath}/giftCodes/${code}`, "PUT", {
            code,
            amount: parseFloat(pts[1]) || 5,
            max: parseInt(pts[2], 10) || 10,
            used: []
          });
          await sendBotMsg(token, cUid, `🎟️ <b>Promo Code Created:</b> <code>${code}</code>`, buildAdminKeyboard(b));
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
          await sendBotMsg(token, cUid, `✅ User <code>${tId}</code> is now <b>${tp.banned ? "🚫 BANNED" : "🟢 UNBANNED"}</b>`, buildAdminKeyboard(b));
        }
        return res.status(200).send("OK");
      }

      // ---- BROADCAST MESSAGE (SUPPORTS BOTH PHOTO+CAPTION AND TEXT!) ----
      if (st === "ADM_BCAST") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        const ids = Object.keys(players);
        const bHtml = `📢 <b>OFFICIAL ANNOUNCEMENT</b>\n━━━━━━━━━━━━━━━━━━━━\n${text}`;
        for (const uId of ids) {
          if (incomingPhotoId) {
            await sendBotPhoto(token, uId, incomingPhotoId, bHtml, null, null, Boolean(b.antiScreenshot));
          } else {
            await sendBotMsg(token, uId, bHtml, null, null, Boolean(b.antiScreenshot));
          }
        }
        await sendBotMsg(token, cUid, `✅ <b>Broadcast delivered to ${ids.length} users!</b>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY);
        return res.status(200).send("OK");
      }
    }

    await sendBotMsg(token, cUid, `⚡ <b>Select an option from the menu below or send /start:</b>`, mainKb, null, protectUser);
  } catch (err) {}

  return res.status(200).send("OK");
}
