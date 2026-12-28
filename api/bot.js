// ============================================================================
// 👑 FILE: api/bot.js (OR api/bot1.js) — KURMURYA PRO DUAL-WALLET SMM OS 👑
// Endpoint: https://kumartelegrambot.vercel.app/api/bot (or /api/bot1)
//
// NEW GIFT CODE & LINK ENGINE (₹ + 💎 + COMBO):
// - Admin creates 💰 ₹ Codes, 💎 Diamond Codes, OR 🎁 Both (₹ + 💎) Codes!
// - Auto-generates 1-Tap Shareable Deep Link: https://t.me/Bot?start=GIFT_CODE
// - Auto-claims pending Gift Link even AFTER Force-Join Verification!
// - Manage & Delete Active Gift Codes via `📋 Gift Codes List`
//
// ALL ORIGINAL MODULES PRESERVED (0% REMOVED):
// - Dual Wallet: 💰 ₹ Top-Up Wallet (Channel Unlock) + 💎 Diamonds (Per Post)
// - Works as BOTH api/bot.js & api/bot1.js + Fast Maker Bot `connect_bot` Sync
// - Public & Private VIP Auto Channel Reaction/Views + Auto Invite Link Builder
// - Combo Boost (Views + Reactions) + All 73+ Emojis + Custom Quantity
// - Live Force-Join (Public & Private) + Top-Up QR/UPI + 12-Digit UTR Detector
// - 2-Way Help/Support Desk + Leaderboard + Daily 💎 Streak + Refer & Earn 💎
// ============================================================================

const PRIMARY_FIREBASE_URL = "https://kumarkorapp-default-rtdb.asia-southeast1.firebasedatabase.app";
const MIRROR_FIREBASE_URL = "https://kurmuryatelegrambot-default-rtdb.firebaseio.com";
const SMM_PANEL_API_URL = "https://kumartelegrambot.vercel.app/api/panel";
const DEFAULT_WEBHOOK_BASE = "https://kumartelegrambot.vercel.app/api/bot";
const MASTER_ADMIN = "7335163273";
const MASTER_PIN = "252010";

const TG_EFFECTS = {
  PARTY: "5046509860389126442",
  FIRE: "5104841245755180586",
  HEART: "5159385139981059251",
  LIKE: "5107584321108051014"
};

// All 73+ Official Telegram Emoji Reactions Matrix
const ALL_73_EMOJI_ROWS = [
  [{ text: "🎲 RANDOM" }, { text: "🔥 TOP 8 MIX" }, { text: "❌ Cancel" }],
  [{ text: "👍" }, { text: "👎" }, { text: "❤️" }, { text: "🔥" }, { text: "🥰" }, { text: "👏" }, { text: "😁" }, { text: "🤔" }],
  [{ text: "🤯" }, { text: "😱" }, { text: "🤬" }, { text: "😢" }, { text: "🎉" }, { text: "🤩" }, { text: "🤮" }, { text: "💩" }],
  [{ text: "🙏" }, { text: "👌" }, { text: "🕊️" }, { text: "🤡" }, { text: "🥱" }, { text: "🥴" }, { text: "😍" }, { text: "🐳" }],
  [{ text: "❤️‍🔥" }, { text: "🌚" }, { text: "🌭" }, { text: "💯" }, { text: "🤣" }, { text: "⚡" }, { text: "🍌" }, { text: "🏆" }],
  [{ text: "💔" }, { text: "🤨" }, { text: "😐" }, { text: "🍓" }, { text: "🍾" }, { text: "💋" }, { text: "🖕" }, { text: "😈" }],
  [{ text: "😴" }, { text: "😭" }, { text: "🤓" }, { text: "👻" }, { text: "👨‍💻" }, { text: "👀" }, { text: "🎃" }, { text: "🙈" }],
  [{ text: "😇" }, { text: "😨" }, { text: "🤝" }, { text: "✍️" }, { text: "🤗" }, { text: "🫡" }, { text: "🎅" }, { text: "🎄" }],
  [{ text: "☃️" }, { text: "💅" }, { text: "🤪" }, { text: "🗿" }, { text: "🆒" }, { text: "💘" }, { text: "🙉" }, { text: "🦄" }],
  [{ text: "😘" }, { text: "💊" }, { text: "🙊" }, { text: "😎" }, { text: "👾" }, { text: "🤷‍♂️" }, { text: "🤷" }, { text: "😡" }]
];

// RAM Deduplication Cache (0ms duplicate filter)
const RAM_SEEN_UPDATES = new Map();
function isDupInRam(botId, updId) {
  if (!updId) return false;
  const k = `${botId}:${updId}`;
  const now = Date.now();
  if (RAM_SEEN_UPDATES.has(k)) return true;
  RAM_SEEN_UPDATES.set(k, now);
  if (RAM_SEEN_UPDATES.size > 400) {
    for (const [key, ts] of RAM_SEEN_UPDATES.entries()) {
      if (now - ts > 120000) RAM_SEEN_UPDATES.delete(key);
    }
  }
  return false;
}

// ============================================================================
// 1. FORMATTING, PARSING & VALIDATION UTILITIES
// ============================================================================
function fmtRs(val) {
  const n = Number(val || 0);
  if (isNaN(n)) return "0";
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.00$/, "");
}

function fmtDia(val) {
  const n = Number(val || 0);
  if (isNaN(n)) return "0";
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
}

function numOrDef(val, defVal) {
  const n = Number(val);
  return val !== undefined && val !== null && val !== "" && !isNaN(n) ? n : defVal;
}

function escHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function timeStampStr() {
  const d = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const mon = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const hr = String(d.getUTCHours()).padStart(2, "0");
  const mn = String(d.getUTCMinutes()).padStart(2, "0");
  return `${day}/${mon} ${hr}:${mn}`;
}

function addHistory(p, entryText) {
  if (!Array.isArray(p.history)) p.history = [];
  p.history.unshift("[" + timeStampStr() + "] " + entryText);
  if (p.history.length > 25) p.history = p.history.slice(0, 25);
}

function isBotAdmin(b, uid) {
  const sUid = String(uid);
  const owner = String(b.owner || b.adminId || MASTER_ADMIN);
  if (sUid === owner || sUid === MASTER_ADMIN) return true;
  if (Array.isArray(b.admins) && b.admins.map(String).includes(sUid)) return true;
  return false;
}

function isVipUser(b, p, uid) {
  if (isBotAdmin(b, uid)) return true;
  if (p && p.isVip === true) return true;
  if (Array.isArray(b.vipUsers) && b.vipUsers.map(String).includes(String(uid))) return true;
  return false;
}

function getUserRankBadge(totalOrders) {
  const n = numOrDef(totalOrders, 0);
  if (n >= 100) return "👑 SMM Emperor";
  if (n >= 50) return "💎 Diamond Booster";
  if (n >= 20) return "🥇 Gold Creator";
  if (n >= 5) return "🥈 Silver Promoter";
  return "🥉 Starter Member";
}

function parseQuantityInput(rawQty) {
  const q = String(rawQty || "").trim().toUpperCase();
  if (q === "ALL" || q === "ALL IDS" || q === "") return "";
  const n = parseInt(q.replace(/\D/g, ""), 10);
  if (isNaN(n) || n <= 0) return "";
  return String(n);
}

function parseLineVoteModeInput(rawBtnInput) {
  const b = String(rawBtnInput || "").trim().toUpperCase();
  if (b.includes("LAST")) return "LAST";
  if (b.includes("FIRST")) return "FIRST";
  if (b.includes("MINI-APP")) return "ALL_MINIAPPS";
  const num = parseInt(b.replace(/\D/g, ""), 10);
  if (!isNaN(num) && num > 0) return String(num);
  return "LAST";
}

function parseEmojiSelectionInput(rawInput) {
  const str = String(rawInput || "").trim();
  if (str === "🎲 RANDOM" || str.toUpperCase() === "RANDOM") {
    return { emoji: "RANDOM", emojiList: [], label: "🎲 RANDOM MIX (73+ Emojis)" };
  }
  if (str === "🔥 TOP 8 MIX") {
    const top8 = ["🔥", "❤️", "🎉", "👍", "⚡", "💯", "🤩", "👏"];
    return { emoji: "🔥", emojiList: top8, label: top8.join(" ") };
  }
  const parts = str.split(/[\s,]+/).filter(Boolean);
  if (parts.length > 1) {
    return { emoji: parts[0], emojiList: parts, label: parts.join(" ") };
  }
  const single = str || "🔥";
  return { emoji: single, emojiList: [single], label: single };
}

function sanitizeFirebaseKey(rawKey) {
  return String(rawKey || "")
    .trim()
    .toLowerCase()
    .replace(/[.#$\[\]\/]/g, "_");
}

function cleanGiftCodeKey(rawCode) {
  return String(rawCode || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");
}

function generateRandomGiftCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "GIFT-";
  for (let i = 0; i < 6; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function buildGiftDeepLink(b, codeKey) {
  const uname = String(b.username || "bot").replace(/^@/, "").trim();
  return `https://t.me/${uname}?start=GIFT_${encodeURIComponent(codeKey)}`;
}

function describeGiftReward(g) {
  if (!g) return "";
  const typ = String(g.type || "DIAMOND").toUpperCase();
  if (typ === "RUPEE") return `₹${fmtRs(g.amountRs !== undefined ? g.amountRs : g.amount)}`;
  if (typ === "BOTH") return `₹${fmtRs(g.amountRs)} + ${fmtDia(g.amountDia)} 💎`;
  return `${fmtDia(g.amountDia !== undefined ? g.amountDia : g.amount)} 💎`;
}

// ============================================================================
// 2. SMART FIREBASE REALTIME DATABASE HELPERS (ATOMIC READ/WRITE)
// ============================================================================
async function fbRequest(baseUrl, path, method = "GET", data = null) {
  try {
    const cleanPath = String(path).replace(/^\/+|\/+$/g, "");
    const opts = {
      method,
      headers: { "Content-Type": "application/json" }
    };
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

  node = await fbRequest(MIRROR_FIREBASE_URL, `unlimited_bots/${botId}`, "GET");
  if (node && (node.botConfig || node.token)) {
    return { dbUrl: MIRROR_FIREBASE_URL, basePath: `unlimited_bots/${botId}`, node };
  }

  return null;
}

async function savePlayerState(dbUrl, basePath, uid, playerObj) {
  await fbRequest(dbUrl, `${basePath}/playersMap/${uid}`, "PUT", playerObj);
}

async function saveBotConfig(dbUrl, basePath, botConfigObj) {
  await fbRequest(dbUrl, `${basePath}/botConfig`, "PUT", botConfigObj);
}

// ============================================================================
// 3. TELEGRAM BOT API HELPERS + PRIVATE CHANNEL AUTO INVITE LINK GENERATOR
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

async function sendBotMsg(token, chatId, htmlText, replyMarkup = null, effectId = null) {
  if (!token || !chatId) return;
  const payload = {
    chat_id: String(chatId),
    text: htmlText,
    parse_mode: "HTML",
    disable_web_page_preview: true
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  if (effectId) payload.message_effect_id = effectId;
  const res = await tgPost(token, "sendMessage", payload);
  if ((!res || !res.ok) && effectId) {
    delete payload.message_effect_id;
    return await tgPost(token, "sendMessage", payload);
  }
  return res;
}

async function sendBotPhoto(token, chatId, photoUrlOrFileId, captionHtml, replyMarkup = null) {
  if (!token || !chatId) return;
  if (!photoUrlOrFileId) {
    return await sendBotMsg(token, chatId, captionHtml, replyMarkup);
  }
  const payload = {
    chat_id: String(chatId),
    photo: String(photoUrlOrFileId),
    caption: captionHtml || "",
    parse_mode: "HTML"
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  const res = await tgPost(token, "sendPhoto", payload);
  if (!res || !res.ok) {
    return await sendBotMsg(token, chatId, captionHtml, replyMarkup);
  }
  return res;
}

async function answerCb(token, cbId, text, showAlert = false) {
  if (!token || !cbId) return;
  return await tgPost(token, "answerCallbackQuery", {
    callback_query_id: String(cbId),
    text: text || "Done",
    show_alert: Boolean(showAlert)
  });
}

async function generatePrivateInviteLink(token, chatId) {
  if (!token || !chatId) return "";
  try {
    const createRes = await tgPost(token, "createChatInviteLink", {
      chat_id: String(chatId),
      name: "Auto Reaction & Views Sync"
    });
    if (createRes && createRes.ok && createRes.result && createRes.result.invite_link) {
      return String(createRes.result.invite_link);
    }
    const expRes = await tgPost(token, "exportChatInviteLink", { chat_id: String(chatId) });
    if (expRes && expRes.ok && typeof expRes.result === "string" && expRes.result.startsWith("http")) {
      return expRes.result;
    }
    const chatRes = await tgPost(token, "getChat", { chat_id: String(chatId) });
    if (chatRes && chatRes.ok && chatRes.result && chatRes.result.invite_link) {
      return String(chatRes.result.invite_link);
    }
  } catch (e) {}
  return "";
}

async function joinPrivateChannelWithSmmPanel(inviteLink, limitCount) {
  if (!inviteLink) return false;
  try {
    const res = await fetch(SMM_PANEL_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "join",
        webPin: MASTER_PIN,
        input: inviteLink,
        selectedPhones: ["ALL"],
        limitCount: limitCount || ""
      })
    });
    const data = await res.json().catch(() => null);
    return Boolean(res.ok && data);
  } catch (e) {
    return false;
  }
}

// ============================================================================
// 4. SUPER STYLISH KEYBOARD BUILDERS (DUAL WALLET + GIFT CODE CREATOR)
// ============================================================================
function buildMainPhotoKeyboard(isAdminUser) {
  const rows = [
    [{ text: "👁️ Order View" }, { text: "💎 Buy Diamonds" }],
    [{ text: "👤 My Account" }, { text: "🔍 Order Status" }],
    [{ text: "🎁 Daily 💎 Bonus" }, { text: "👥 Refer & Earn 💎" }],
    [{ text: "🎟️ Redeem Gift Code" }, { text: "🏆 Leaderboard" }],
    [{ text: "💳 Top Up ₹" }, { text: "ℹ️ Help / Support" }]
  ];
  if (isAdminUser) {
    rows.push([{ text: "👑 Admin Panel" }]);
  }
  return { keyboard: rows, resize_keyboard: true };
}

function buildOrderSubKeyboard(channelUnlockPrice, autoChannelPrice, postDiamondCost, isVip) {
  const comboCost = Number((postDiamondCost * 2).toFixed(1));
  const rows = [
    [{ text: `⚡ Combo Boost (${fmtDia(comboCost)} 💎)` }],
    [{ text: `❤️ Channel Reaction (${fmtDia(postDiamondCost)} 💎)` }, { text: `👀 Post Views (${fmtDia(postDiamondCost)} 💎)` }],
    [{ text: `📊 Vote Poll (${fmtDia(postDiamondCost)} 💎)` }, { text: `🔘 Line Vote (${fmtDia(postDiamondCost)} 💎)` }],
    [
      { text: `🔓 Unlock Channel (₹${fmtRs(channelUnlockPrice)})` },
      { text: "📋 My Unlocked Channels" }
    ]
  ];

  if (isVip) {
    rows.push([
      { text: `⚡ Auto Reaction & Views (₹${fmtRs(autoChannelPrice)})` },
      { text: "🤖 My Auto Channels" }
    ]);
  }

  rows.push([{ text: "🔙 Back to Main Menu" }]);
  return { keyboard: rows, resize_keyboard: true };
}

function buildAll73EmojiKeyboard() {
  return { keyboard: ALL_73_EMOJI_ROWS, resize_keyboard: true };
}

function buildQuantityKeyboard() {
  return {
    keyboard: [
      [{ text: "1" }, { text: "2" }, { text: "3" }, { text: "4" }, { text: "5" }],
      [{ text: "6" }, { text: "7" }, { text: "8" }, { text: "9" }, { text: "10" }],
      [{ text: "15" }, { text: "20" }, { text: "ALL" }, { text: "❌ Cancel" }]
    ],
    resize_keyboard: true
  };
}

function buildLineVoteModeKeyboard() {
  return {
    keyboard: [
      [{ text: "🎯 LAST BUTTON (Shevatcha)" }, { text: "1️⃣ FIRST BUTTON (Pahila)" }],
      [{ text: "1" }, { text: "2" }, { text: "3" }, { text: "4" }],
      [{ text: "🎮 OPEN MINI-APP BUTTON" }, { text: "❌ Cancel" }]
    ],
    resize_keyboard: true
  };
}

function buildAdminKeyboard() {
  return {
    keyboard: [
      [{ text: "🎟️ Create Gift Code" }, { text: "📋 Gift Codes List" }],
      [{ text: "💎 Set Post 💎 Cost" }, { text: "💱 Set ₹ to 💎 Rate" }],
      [{ text: "💎 Add / Cut User 💎" }, { text: "💰 Add / Cut User ₹" }],
      [{ text: "👑 Add / Remove VIP" }, { text: "💲 Set Auto Channel ₹" }],
      [{ text: "📋 Auto Channels List" }, { text: "👑 VIP Users List" }],
      [{ text: "📢 Add Public Channel" }, { text: "🔒 Add Private Channel" }],
      [{ text: "🗑️ Remove Force Channel" }, { text: "📋 Force Channel List" }],
      [{ text: "💲 Set Channel ₹ Price" }, { text: "👥 Set Refer 💎 Bonus" }],
      [{ text: "🎁 Set Daily 💎 Bonus" }, { text: "💳 Set QR & UPI ID" }],
      [{ text: "🚫 Ban / Unban User" }, { text: "📢 Broadcast All" }],
      [{ text: "📊 Bot Stats" }, { text: "🔙 Back to Main Menu" }]
    ],
    resize_keyboard: true
  };
}

function buildGiftTypeKeyboard() {
  return {
    keyboard: [
      [{ text: "💰 ₹ Wallet Gift Code" }, { text: "💎 Diamonds Gift Code" }],
      [{ text: "🎁 Both (₹ + 💎 Combo)" }],
      [{ text: "❌ Cancel" }]
    ],
    resize_keyboard: true
  };
}

function buildCancelKeyboard() {
  return { keyboard: [[{ text: "❌ Cancel" }]], resize_keyboard: true };
}

// ============================================================================
// 5. UNIFIED GIFT CODE REDEEMER (SUPPORTS ₹, 💎, BOTH & DEEP LINKS!)
// ============================================================================
async function redeemGiftCodeForUser(dbUrl, basePath, b, p, giftCodesMap, cUid, rawCode, mainKb) {
  const token = b.token;
  const codeKey = cleanGiftCodeKey(rawCode);
  if (!codeKey) {
    await sendBotMsg(token, cUid, `❌ <b>Invalid Gift Code!</b>`, mainKb);
    return false;
  }

  const g = giftCodesMap[codeKey];
  if (!g) {
    await sendBotMsg(token, cUid, `❌ <b>Gift Code</b> <code>${escHtml(codeKey)}</code> <b>is Invalid or Expired!</b>`, mainKb);
    return false;
  }

  const usedArr = Array.isArray(g.used)
    ? g.used
    : Array.isArray(g.claimedBy)
    ? g.claimedBy
    : [];

  if (usedArr.map(String).includes(String(cUid))) {
    await sendBotMsg(token, cUid, `⚠️ <b>You have already claimed Gift Code</b> <code>${escHtml(codeKey)}</code>!`, mainKb);
    return false;
  }

  const maxClaims = numOrDef(g.max, 1);
  if (usedArr.length >= maxClaims) {
    await sendBotMsg(token, cUid, `❌ <b>Gift Code</b> <code>${escHtml(codeKey)}</code> <b>has reached its maximum claims (${maxClaims}/${maxClaims})!</b>`, mainKb);
    return false;
  }

  // Determine reward type: RUPEE, DIAMOND, or BOTH (backwards-compatible with old codes!)
  const typ = String(g.type || "DIAMOND").toUpperCase();
  let addRs = 0;
  let addDia = 0;

  if (typ === "RUPEE") {
    addRs = numOrDef(g.amountRs !== undefined ? g.amountRs : g.amount, 0);
  } else if (typ === "BOTH") {
    addRs = numOrDef(g.amountRs, 0);
    addDia = numOrDef(g.amountDia, 0);
  } else {
    addDia = numOrDef(g.amountDia !== undefined ? g.amountDia : g.amount, 0);
  }

  usedArr.push(String(cUid));
  g.used = usedArr;

  if (addRs > 0) {
    p.balance = Number((numOrDef(p.balance, 0) + addRs).toFixed(2));
  }
  if (addDia > 0) {
    p.diamonds = Number((numOrDef(p.diamonds, 0) + addDia).toFixed(1));
  }

  const rewardParts = [];
  if (addRs > 0) rewardParts.push(`+₹${fmtRs(addRs)}`);
  if (addDia > 0) rewardParts.push(`+${fmtDia(addDia)} 💎`);
  const rewardStr = rewardParts.join(" & ") || "Bonus";

  addHistory(p, `🎟️ Gift Code (${codeKey}): ${rewardStr}`);

  await Promise.all([
    fbRequest(dbUrl, `${basePath}/giftCodesMap/${codeKey}`, "PUT", g),
    savePlayerState(dbUrl, basePath, cUid, p)
  ]);

  let creditLines = "";
  if (addRs > 0) creditLines += `💰 <b>₹ Wallet Added:</b> <code>+₹${fmtRs(addRs)}</code>\n`;
  if (addDia > 0) creditLines += `💎 <b>Diamonds Added:</b> <code>+${fmtDia(addDia)} 💎</code>\n`;

  await sendBotMsg(
    token,
    cUid,
    `╔══════════════════════════╗\n` +
      `  🎉 <b>GIFT CODE REDEEMED!</b>\n` +
      `╚══════════════════════════╝\n\n` +
      `🎟️ <b>Code:</b> <code>${escHtml(codeKey)}</code>\n` +
      `${creditLines}` +
      `━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `🏦 <b>Your ₹ Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n` +
      `💎 <b>Your Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>`,
    mainKb,
    TG_EFFECTS.PARTY
  );
  return true;
}

// ============================================================================
// 6. CHANNEL KEY EXTRACTOR, ₹ UNLOCK & 💎 DIAMOND GATE HELPERS
// ============================================================================
function extractChannelKey(input) {
  if (!input) return "";
  const clean = String(input).trim();
  if (clean.includes("t.me/c/")) {
    const after = clean.split("t.me/c/")[1] || "";
    const parts = after.split("/");
    if (parts[0]) return "-100" + parts[0].replace(/\D/g, "");
  }
  if (clean.includes("t.me/")) {
    const after = clean.split("t.me/")[1] || "";
    const parts = after.split("/");
    if (parts[0]) {
      const ch = parts[0].replace("@", "").trim();
      if (!ch.startsWith("+") && ch.toLowerCase() !== "joinchat") {
        return "@" + ch.toLowerCase();
      }
    }
  }
  if (clean.startsWith("-100") && clean.length > 6) return clean.split(/\s+/)[0];
  if (clean.startsWith("@") && clean.length > 2) return clean.split(/\s+/)[0].toLowerCase();
  if (/^[a-zA-Z0-9_]{4,}$/.test(clean)) return "@" + clean.toLowerCase();
  return "";
}

function isChannelUnlockedByUser(p, chKey) {
  if (!chKey || !p) return false;
  const arr = Array.isArray(p.unlockedChannels) ? p.unlockedChannels : [];
  return arr.some((item) => String(item).toLowerCase() === String(chKey).toLowerCase());
}

async function sendChannelLockedPrompt(token, uid, chKey, unlockPrice, balRs) {
  const msg =
    `╔══════════════════════════╗\n` +
    `   🔒 <b>CHANNEL LOCKED!</b>\n` +
    `╚══════════════════════════╝\n\n` +
    `📢 <b>Target Channel:</b> <code>${escHtml(chKey)}</code>\n` +
    `🏷️ <b>One-Time Unlock Fee:</b> <code>₹${fmtRs(unlockPrice)}</code>\n` +
    `💰 <b>Your ₹ Balance:</b> <code>₹${fmtRs(balRs)}</code>\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `⚠️ <i>Reactions, Views, Polls & Line Votes cannot be sent until you unlock <b>${escHtml(chKey)}</b> using your ₹ Wallet!</i>\n\n` +
    `👇 <b>Tap below to unlock this channel permanently:</b>`;

  await sendBotMsg(
    token,
    uid,
    msg,
    { inline_keyboard: [[{ text: `🔓 Unlock ${chKey} Now (-₹${fmtRs(unlockPrice)})`, callback_data: `UNLOCK_CH|${chKey}` }]] },
    TG_EFFECTS.FIRE
  );
}

async function sendLowDiamondsPrompt(token, uid, reqDiamonds, currentDiamonds, diaPerRs, mainKb) {
  const msg =
    `╔══════════════════════════╗\n` +
    `   💎 <b>NOT ENOUGH DIAMONDS!</b>\n` +
    `╚══════════════════════════╝\n\n` +
    `⚡ <b>Required for this Post:</b> <code>${fmtDia(reqDiamonds)} 💎</code>\n` +
    `💎 <b>Your Diamonds:</b> <code>${fmtDia(currentDiamonds)} 💎</code>\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `📌 <b>How to get 💎 Diamonds instantly:</b>\n` +
    `• Tap <b>💎 Buy Diamonds</b> (<code>₹1 = ${fmtDia(diaPerRs)} 💎</code>)\n` +
    `• Claim <b>🎁 Daily 💎 Bonus</b> or <b>👥 Refer & Earn 💎</b>\n` +
    `• Redeem a <b>🎟️ Gift Code</b>!`;

  await sendBotMsg(token, uid, msg, mainKb, TG_EFFECTS.FIRE);
}

async function unlockChannelForUser(dbUrl, basePath, b, p, uid, chKey, isAdm, isVip) {
  const token = b.token;
  const unlockPrice = numOrDef(b.channelUnlockPrice, 1);
  const autoPrice = numOrDef(b.autoChannelPrice, 100);
  const postDia = numOrDef(b.postDiamondCost, 1);

  if (isChannelUnlockedByUser(p, chKey)) {
    await sendBotMsg(
      token,
      uid,
      `✅ <b>Channel</b> <code>${escHtml(chKey)}</code> <b>is ALREADY Unlocked!</b>\n💎 Each post order costs <code>${fmtDia(postDia)} 💎</code>.`,
      buildOrderSubKeyboard(unlockPrice, autoPrice, postDia, isVip)
    );
    return;
  }

  const bal = numOrDef(p.balance, 0);
  if (bal < unlockPrice) {
    await sendBotMsg(
      token,
      uid,
      `╔══════════════════════════╗\n` +
        `   ❌ <b>LOW ₹ WALLET BALANCE</b>\n` +
        `╚══════════════════════════╝\n\n` +
        `📢 <b>Channel to Unlock:</b> <code>${escHtml(chKey)}</code>\n` +
        `🏷️ <b>Unlock Charge:</b> <code>₹${fmtRs(unlockPrice)}</code>\n` +
        `💰 <b>Your ₹ Balance:</b> <code>₹${fmtRs(bal)}</code>\n\n` +
        `👉 Tap <b>💳 Top Up ₹</b> or claim a <b>₹ Gift Code</b> to add ₹ balance!`,
      buildMainPhotoKeyboard(isAdm),
      TG_EFFECTS.FIRE
    );
    return;
  }

  p.balance = Number((bal - unlockPrice).toFixed(2));
  if (!Array.isArray(p.unlockedChannels)) p.unlockedChannels = [];
  p.unlockedChannels.push(chKey.toLowerCase());
  addHistory(p, `🔓 Unlocked Channel ${chKey}: -₹${fmtRs(unlockPrice)}`);

  await savePlayerState(dbUrl, basePath, uid, p);

  await sendBotMsg(
    token,
    uid,
    `╔══════════════════════════╗\n` +
      `  🎉 <b>CHANNEL UNLOCKED!</b>\n` +
      `╚══════════════════════════╝\n\n` +
      `📢 <b>Channel:</b> <code>${escHtml(chKey)}</code> (🟢 ACTIVE)\n` +
      `💸 <b>Deducted:</b> <code>-₹${fmtRs(unlockPrice)}</code>\n` +
      `💰 <b>Remaining ₹ Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n` +
      `💎 <b>Your Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `🔥 <b>You can now send Reactions, Views, Polls, Line Votes & Combos to <code>${escHtml(chKey)}</code> using 💎 Diamonds (<code>${fmtDia(postDia)} 💎/post</code>)!</b>`,
    buildOrderSubKeyboard(unlockPrice, autoPrice, postDia, isVip),
    TG_EFFECTS.PARTY
  );
}

// ============================================================================
// 7. VIP AUTO CHANNEL REACTION & VIEWS ENGINE (PUBLIC + PRIVATE LINK BUILDER!)
// ============================================================================
async function handleAutomaticChannelPost(dbUrl, basePath, b, node, channelPost) {
  if (!channelPost || !channelPost.chat || !channelPost.message_id) return;

  const token = b.token;
  const chat = channelPost.chat;
  const msgId = channelPost.message_id;
  const chatUsername = chat.username ? "@" + String(chat.username).toLowerCase() : "";
  const chatIdStr = String(chat.id || "");
  const chatTitle = chat.title || chatUsername || chatIdStr;

  const autoChannels = node.autoChannels || b.autoChannels || {};
  const keyByUsername = chatUsername ? sanitizeFirebaseKey(chatUsername) : "";
  const keyById = chatIdStr ? sanitizeFirebaseKey(chatIdStr) : "";

  const autoCfg =
    (keyByUsername && autoChannels[keyByUsername]) ||
    (keyById && autoChannels[keyById]) ||
    null;

  if (!autoCfg || autoCfg.active === false) return;

  const isPrivateChannel = !chat.username;
  let postLink = "";
  let inviteLink = String(autoCfg.inviteLink || "");

  if (chat.username) postLink = `https://t.me/${chat.username}/${msgId}`;
  else if (chatIdStr.startsWith("-100")) postLink = `https://t.me/c/${chatIdStr.replace(/^-100/, "")}/${msgId}`;
  else return;

  const limitCount = autoCfg.limitCount || "";
  const emoji = autoCfg.emoji || "RANDOM";
  const emojiList = Array.isArray(autoCfg.emojiList) ? autoCfg.emojiList : [];
  const emojiLabel = autoCfg.emojiLabel || emoji;
  const ownerUid = String(autoCfg.ownerUid || "");
  const qtyDisplay = limitCount ? limitCount : "ALL IDs";

  if (isPrivateChannel) {
    if (!inviteLink) {
      inviteLink = await generatePrivateInviteLink(token, chatIdStr);
      if (inviteLink) { autoCfg.inviteLink = inviteLink; autoCfg.isPrivate = true; }
    }
    if (inviteLink && !autoCfg.smmJoined) {
      const joined = await joinPrivateChannelWithSmmPanel(inviteLink, limitCount);
      if (joined) autoCfg.smmJoined = true;
    }
  }

  let reactReply = "✅ Auto Reactions & Views Delivered!";
  try {
    const viewPayload = { action: "boost_views", webPin: MASTER_PIN, postLink, selectedPhones: ["ALL"], limitCount, isPrivate: isPrivateChannel, inviteLink };
    const reactPayload = { action: "send_reaction", webPin: MASTER_PIN, postLink, selectedPhones: ["ALL"], emoji, limitCount, isPrivate: isPrivateChannel, inviteLink };
    if (emojiList.length > 0) reactPayload.emojiList = emojiList;

    const [, rRes] = await Promise.all([
      fetch(SMM_PANEL_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(viewPayload) }).then((r) => r.json()).catch(() => null),
      fetch(SMM_PANEL_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(reactPayload) }).then((r) => r.json()).catch(() => null)
    ]);
    if (rRes && rRes.reply) reactReply = rRes.reply;
  } catch (e) {}

  autoCfg.totalAutoPosts = numOrDef(autoCfg.totalAutoPosts, 0) + 1;
  autoCfg.lastPostLink = postLink;
  autoCfg.lastTriggeredAt = timeStampStr();
  autoCfg.isPrivate = isPrivateChannel;

  const saveKey = keyByUsername && autoChannels[keyByUsername] ? keyByUsername : keyById;
  if (saveKey) await fbRequest(dbUrl, `${basePath}/autoChannels/${saveKey}`, "PUT", autoCfg);

  b.totalOrders = numOrDef(b.totalOrders, 0) + 2;
  await saveBotConfig(dbUrl, basePath, b);

  if (ownerUid) {
    const players = node.playersMap || {};
    const ownerProf = players[ownerUid];
    if (ownerProf) {
      const ordId = "AUTO-" + Math.floor(10000 + Math.random() * 90000);
      if (!Array.isArray(ownerProf.orders)) ownerProf.orders = [];
      ownerProf.orders.unshift({ id: ordId, type: `⚡ Auto Views + Reactions (${emojiLabel}) [${qtyDisplay}]`, link: postLink, status: "🟢 AUTO DELIVERED", date: timeStampStr() });
      if (ownerProf.orders.length > 15) ownerProf.orders = ownerProf.orders.slice(0, 15);
      addHistory(ownerProf, `⚡ Auto Views & Reactions on ${postLink}`);
      await savePlayerState(dbUrl, basePath, ownerUid, ownerProf);
    }

    await sendBotMsg(
      token,
      ownerUid,
      `⚡ <b>VIP AUTO REACTION & VIEWS DELIVERED!</b>\n━━━━━━━━━━━━━━━━━━━━\n📢 <b>Channel:</b> ${escHtml(chatTitle)} (${isPrivateChannel ? "🔒 Private" : "📢 Public"})\n🔗 <b>Post Link:</b> <code>${escHtml(postLink)}</code>\n` +
        (isPrivateChannel && inviteLink ? `🔑 <b>Auto Invite:</b> <code>${escHtml(inviteLink)}</code>\n` : "") +
        `❤️ <b>Reactions:</b> ${escHtml(emojiLabel)} (<code>${escHtml(qtyDisplay)}</code>)\n👀 <b>Views:</b> <code>${escHtml(qtyDisplay)}</code>\n━━━━━━━━━━━━━━━━━━━━\n${reactReply}`,
      null,
      TG_EFFECTS.PARTY
    );
  }
}

// ============================================================================
// 8. PARALLEL LIVE FORCE-JOIN CHECKER
// ============================================================================
async function verifyForceJoinLive(token, b, uid) {
  if (isBotAdmin(b, uid)) return true;
  const chs = Array.isArray(b.channels) ? b.channels : Array.isArray(b.forceChannels) ? b.forceChannels : [];
  if (chs.length === 0) return true;

  const checks = await Promise.all(
    chs.map(async (ch) => {
      if (!ch || !ch.chatId) return { ch, ok: true };
      try {
        const res = await tgPost(token, "getChatMember", { chat_id: String(ch.chatId), user_id: Number(uid) });
        if (res && res.ok && res.result) {
          const st = res.result.status || "left";
          return { ch, ok: st === "creator" || st === "administrator" || st === "member" || (st === "restricted" && res.result.is_member === true) };
        }
        return { ch, ok: true };
      } catch (e) {
        return { ch, ok: true };
      }
    })
  );

  const missing = checks.filter((x) => !x.ok).map((x) => x.ch);
  if (missing.length > 0) {
    const ikb = missing.map((c, i) => [{ text: c.title || `📢 Join Channel #${i + 1}`, url: c.link || c.inviteLink || "https://t.me/" }]);
    ikb.push([{ text: "✅ Joined / Verify Now", callback_data: "VERIFY_FORCE_JOIN" }]);

    await sendBotMsg(
      token,
      uid,
      `╔══════════════════════════╗\n  ⚠️ <b>CHANNEL JOIN REQUIRED</b>\n╚══════════════════════════╝\n\nJoin all official channels below to unlock the bot & claim any Gift Links!\n\n👇 <b>Join & tap '✅ Joined / Verify Now':</b>`,
      { inline_keyboard: ikb },
      TG_EFFECTS.FIRE
    );
    return false;
  }
  return true;
}

// ============================================================================
// 9. PLAYER INITIALIZATION HELPER
// ============================================================================
function getOrInitPlayer(players, b, uid, name, uname) {
  const sUid = String(uid);
  let p = players[sUid];
  if (!p) {
    const welcomeDia = numOrDef(b.joinDiamonds, 0);
    const isAlreadyVip = Array.isArray(b.vipUsers) && b.vipUsers.map(String).includes(sUid);
    p = {
      id: sUid,
      name: name || "User " + sUid,
      username: uname || "",
      balance: 0,
      diamonds: welcomeDia,
      totalTopupRs: 0,
      totalDiamondsSpent: 0,
      totalOrdersCount: 0,
      referrals: 0,
      referredBy: "",
      referralCredited: false,
      pendingGiftCode: "",
      lastDaily: 0,
      dailyStreak: 0,
      state: "IDLE",
      banned: false,
      isVip: isAlreadyVip,
      tempTopupAmt: 0,
      tempTopupTime: 0,
      tempOrderLink: "",
      tempOrderChannel: "",
      tempEmojiRaw: "RANDOM",
      tempPollOpt: "1",
      tempLineVoteMode: "LAST",
      tempAutoChannelKey: "",
      tempAutoEmojiRaw: "RANDOM",
      tempAutoIsPrivate: false,
      tempAutoInviteLink: "",
      tempSupportUid: "",
      tempPrivId: "",
      tempCodeType: "DIAMOND",
      tempCodeName: "",
      tempCodeAmtRs: 0,
      tempCodeAmtDia: 0,
      tempModUid: "",
      unlockedChannels: [],
      autoChannels: [],
      orders: [],
      history: welcomeDia > 0 ? [`🎁 Welcome Bonus: +${fmtDia(welcomeDia)} 💎`] : []
    };
    players[sUid] = p;
  } else {
    if (name && name !== "User" && name !== "Player") p.name = name;
    if (uname) p.username = uname;
    if (typeof p.balance !== "number" || isNaN(p.balance)) p.balance = Number(p.balance) || 0;
    if (typeof p.diamonds !== "number" || isNaN(p.diamonds)) p.diamonds = Number(p.diamonds) || 0;
    if (!Array.isArray(p.unlockedChannels)) p.unlockedChannels = [];
    if (!Array.isArray(p.autoChannels)) p.autoChannels = [];
    if (!Array.isArray(p.orders)) p.orders = [];
    if (!Array.isArray(p.history)) p.history = [];
    if (Array.isArray(b.vipUsers) && b.vipUsers.map(String).includes(sUid)) p.isVip = true;
    if (!p.state && p.step) p.state = p.step;
    if (!p.state) p.state = "IDLE";
  }
  return p;
}

// ============================================================================
// 10. EXECUTE MANUAL ORDER (CHANNEL UNLOCK CHECK + 💎 PER POST)
// ============================================================================
async function executeSmmOrderWithDiamonds(
  dbUrl, basePath, b, p, uid, orderTitle, postLink, chKey,
  apiAction, emoji, emojiList, pollOpt, buttonTarget, limitCount,
  diamondCost, isVip, isAdm
) {
  const token = b.token;
  const unlockPrice = numOrDef(b.channelUnlockPrice, 1);
  const autoPrice = numOrDef(b.autoChannelPrice, 100);
  const postDia = numOrDef(b.postDiamondCost, 1);
  const diaPerRs = numOrDef(b.diamondsPerRupee, 10);
  const qtyDisplay = limitCount ? limitCount : "ALL IDs";
  const mainKb = buildMainPhotoKeyboard(isAdm);

  if (!isChannelUnlockedByUser(p, chKey)) {
    await sendChannelLockedPrompt(token, uid, chKey, unlockPrice, p.balance);
    return;
  }

  const curDia = numOrDef(p.diamonds, 0);
  if (curDia < diamondCost) {
    await sendLowDiamondsPrompt(token, uid, diamondCost, curDia, diaPerRs, mainKb);
    return;
  }

  p.diamonds = Number((curDia - diamondCost).toFixed(2));
  p.totalDiamondsSpent = Number((numOrDef(p.totalDiamondsSpent, 0) + diamondCost).toFixed(2));
  p.totalOrdersCount = numOrDef(p.totalOrdersCount, 0) + 1;

  await sendBotMsg(
    token,
    uid,
    `⏳ <b>LAUNCHING ORDER ON UNLOCKED CHANNEL...</b>\n━━━━━━━━━━━━━━━━━━━━\n🛒 <b>Service:</b> ${escHtml(orderTitle)}\n🔢 <b>Quantity:</b> <code>${escHtml(qtyDisplay)}</code>\n📢 <b>Channel:</b> <code>${escHtml(chKey)}</code> (🟢 Unlocked)\n💎 <b>Post Cost:</b> <code>-${fmtDia(diamondCost)} 💎</code>\n🎯 <b>Post:</b> <code>${escHtml(postLink)}</code>`,
    buildOrderSubKeyboard(unlockPrice, autoPrice, postDia, isVip)
  );

  try {
    let replyStr = "✅ Delivered Successfully!";
    if (apiAction === "combo_boost") {
      const vPay = { action: "boost_views", webPin: MASTER_PIN, postLink, selectedPhones: ["ALL"], limitCount: limitCount || "" };
      const rPay = { action: "send_reaction", webPin: MASTER_PIN, postLink, selectedPhones: ["ALL"], emoji: emoji || "RANDOM", limitCount: limitCount || "" };
      if (Array.isArray(emojiList) && emojiList.length > 0) rPay.emojiList = emojiList;
      const [, rRes] = await Promise.all([
        fetch(SMM_PANEL_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(vPay) }).then((r) => r.json()).catch(() => null),
        fetch(SMM_PANEL_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(rPay) }).then((r) => r.json()).catch(() => null)
      ]);
      if (rRes && rRes.reply) replyStr = rRes.reply;
    } else {
      const payload = { action: apiAction, webPin: MASTER_PIN, postLink, selectedPhones: ["ALL"], limitCount: limitCount || "" };
      if (apiAction === "send_reaction") { payload.emoji = emoji || "RANDOM"; if (Array.isArray(emojiList) && emojiList.length > 0) payload.emojiList = emojiList; }
      else if (apiAction === "vote_poll") payload.optionNumber = pollOpt || "1";
      else if (apiAction === "click_post_button") payload.buttonTarget = buttonTarget || "LAST";

      const res = await fetch(SMM_PANEL_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const apiRes = await res.json();
      if (apiRes && apiRes.reply) replyStr = apiRes.reply;
    }

    const ordId = "ORD-" + Math.floor(10000 + Math.random() * 90000);
    if (!Array.isArray(p.orders)) p.orders = [];
    p.orders.unshift({ id: ordId, type: orderTitle, link: postLink, status: "🟢 COMPLETED", date: timeStampStr() });
    if (p.orders.length > 15) p.orders = p.orders.slice(0, 15);
    addHistory(p, `✅ ${orderTitle} (-${fmtDia(diamondCost)} 💎) on ${chKey}`);
    b.totalOrders = numOrDef(b.totalOrders, 0) + 1;

    await Promise.all([savePlayerState(dbUrl, basePath, uid, p), saveBotConfig(dbUrl, basePath, b)]);

    await sendBotMsg(
      token,
      uid,
      `╔══════════════════════════╗\n   🎉 <b>ORDER DELIVERED!</b>\n╚══════════════════════════╝\n\n🆔 <b>Order ID:</b> <code>${ordId}</code>\n🛒 <b>Service:</b> ${escHtml(orderTitle)}\n🔢 <b>Quantity:</b> <code>${escHtml(qtyDisplay)}</code>\n📢 <b>Channel:</b> <code>${escHtml(chKey)}</code> (🟢 Unlocked)\n💎 <b>Diamonds Used:</b> <code>-${fmtDia(diamondCost)} 💎</code>\n💎 <b>Remaining Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>\n━━━━━━━━━━━━━━━━━━━━━━━\n${replyStr}`,
      buildOrderSubKeyboard(unlockPrice, autoPrice, postDia, isVip),
      TG_EFFECTS.PARTY
    );
  } catch (e) {
    await savePlayerState(dbUrl, basePath, uid, p);
    await sendBotMsg(token, uid, `✅ <b>Order Queued for</b> <code>${escHtml(postLink)}</code>!\n💎 Remaining: <code>${fmtDia(p.diamonds)} 💎</code>`, buildOrderSubKeyboard(unlockPrice, autoPrice, postDia, isVip));
  }
}

// ============================================================================
// 11. MAIN VERCEL SERVERLESS HANDLER (WORKS AS api/bot.js OR api/bot1.js!)
// ============================================================================
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const host = req.headers?.host || "kumartelegrambot.vercel.app";
  const pathOnly = (req.url || "/api/bot").split("?")[0];
  const dynamicWebhookBase = `https://${host}${pathOnly}`;

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      success: true,
      endpoint: dynamicWebhookBase,
      engine: "Kurmurya Pro Dual-Wallet SMM + Gift Code Links (₹ & 💎)",
      status: "24/7_ONLINE"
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
  // A. MAKER BOT / API DIRECT COMMANDS (ULTRA-FAST PARALLEL RESPONSE!)
  // --------------------------------------------------------------------------
  if (!botId && body.action) {
    try {
      if (body.action === "delete_bot" && body.botId) {
        const delId = String(body.botId);
        await Promise.all([
          fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${delId}`, "DELETE"),
          fbRequest(MIRROR_FIREBASE_URL, `kumar_cloud/bots/${delId}`, "DELETE")
        ]);
        return res.status(200).json({ ok: true, success: true });
      }

      if (body.action === "connect_bot") {
        const token = String(body.token || "").trim();
        const owner = String(body.adminId || body.owner || MASTER_ADMIN).replace(/\D/g, "");
        const chPrice = numOrDef(body.channelUnlockPrice, 1);
        const autoPrice = numOrDef(body.autoChannelPrice, 100);
        const preBotId = token.split(":")[0].replace(/\D/g, "");
        if (!preBotId) return res.status(200).json({ ok: false, success: false, error: "Invalid Bot Token!" });

        const whUrl = `${dynamicWebhookBase}?botId=${encodeURIComponent(preBotId)}`;
        const [meRes, , existingCfg] = await Promise.all([
          tgPost(token, "getMe", {}),
          tgPost(token, "setWebhook", {
            url: whUrl,
            drop_pending_updates: false,
            allowed_updates: ["message", "edited_message", "channel_post", "edited_channel_post", "callback_query", "my_chat_member"]
          }),
          fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${preBotId}/botConfig`, "GET")
        ]);

        if (!meRes || !meRes.ok) return res.status(200).json({ ok: false, success: false, error: "Invalid Bot Token!" });
        const bId = String(meRes.result.id);
        const uname = meRes.result.username || "Bot";
        const bName = meRes.result.first_name || "Reaction Bot";

        const keep = existingCfg && existingCfg.botType === "CHANNEL_SMM" ? existingCfg : null;
        const cfg = {
          id: bId,
          botType: "CHANNEL_SMM",
          token,
          username: uname,
          name: bName,
          owner,
          active: true,
          webhookActive: true,
          webhookAllowedUpdatesFixed: true,
          webhookUrl: whUrl,
          channelUnlockPrice: keep ? numOrDef(keep.channelUnlockPrice, chPrice) : chPrice,
          autoChannelPrice: keep ? numOrDef(keep.autoChannelPrice, autoPrice) : autoPrice,
          postDiamondCost: keep ? numOrDef(keep.postDiamondCost, 1) : 1,
          diamondsPerRupee: keep ? numOrDef(keep.diamondsPerRupee, 10) : 10,
          dailyDiamonds: keep ? numOrDef(keep.dailyDiamonds, 3) : 3,
          referDiamonds: keep ? numOrDef(keep.referDiamonds, 5) : 5,
          joinDiamonds: keep ? numOrDef(keep.joinDiamonds, 2) : 2,
          upiId: keep ? String(keep.upiId || "Set UPI in Admin Panel") : "Set UPI in Admin Panel",
          qrPhoto: keep ? String(keep.qrPhoto || "") : "",
          channels: keep && Array.isArray(keep.channels) ? keep.channels : [],
          vipUsers: keep && Array.isArray(keep.vipUsers) ? keep.vipUsers : [],
          totalOrders: keep ? numOrDef(keep.totalOrders, 0) : 0
        };

        const savePath = keep ? `kumar_cloud/bots/${bId}/botConfig` : `kumar_cloud/bots/${bId}`;
        const saveData = keep ? cfg : { botConfig: cfg, playersMap: {}, autoChannels: {}, topupRequests: {}, giftCodesMap: {}, supportTickets: {} };

        await Promise.all([
          fbRequest(PRIMARY_FIREBASE_URL, savePath, "PUT", saveData),
          sendBotMsg(
            token,
            owner,
            `╔══════════════════════════╗\n  👑 <b>24/7 SMM PRO BOT LIVE!</b>\n╚══════════════════════════╝\n\n🤖 <b>Bot:</b> @${escHtml(uname)}\n🆔 <b>Admin ID:</b> <code>${owner}</code>\n🔓 <b>Channel Unlock:</b> <code>₹${fmtRs(cfg.channelUnlockPrice)}</code>\n💎 <b>Per-Post Cost:</b> <code>${fmtDia(cfg.postDiamondCost)} 💎 / Post</code>\n🎟️ <b>Gift Links:</b> <code>₹, 💎 & Combo Ready!</code>\n\n👇 Send <b>/start</b> to open the Menu & <b>👑 Admin Panel</b>!`,
            buildMainPhotoKeyboard(true),
            TG_EFFECTS.PARTY
          )
        ]);

        return res.status(200).json({ ok: true, success: true, botId: bId, botName: bName, botUsername: uname, webhookUrl: whUrl });
      }
    } catch (e) {
      return res.status(200).json({ ok: false, success: false, error: e.message });
    }
  }

  // --------------------------------------------------------------------------
  // B. 24/7 TELEGRAM WEBHOOK UPDATE HANDLER (?botId=...)
  // --------------------------------------------------------------------------
  const upd = body;
  if (!botId || (!upd.message && !upd.callback_query && !upd.channel_post && !upd.edited_channel_post)) {
    return res.status(200).send("OK");
  }

  const incomingUpdateId = Number(upd.update_id || 0);
  if (incomingUpdateId > 0 && isDupInRam(botId, incomingUpdateId)) {
    return res.status(200).send("DUP_RAM");
  }

  try {
    const cloudData = await loadBotNodeFromCloud(botId);
    if (!cloudData || !cloudData.node) return res.status(200).send("NO_BOT");

    const { dbUrl, basePath, node } = cloudData;
    const b = node.botConfig || node;
    const token = b.token;
    if (!token) return res.status(200).send("NO_TOKEN");

    if (!b.webhookAllowedUpdatesFixed) {
      b.webhookAllowedUpdatesFixed = true;
      const whTarget = b.webhookUrl || `${dynamicWebhookBase}?botId=${encodeURIComponent(botId)}`;
      await Promise.all([
        tgPost(token, "setWebhook", {
          url: whTarget,
          drop_pending_updates: false,
          allowed_updates: ["message", "edited_message", "channel_post", "edited_channel_post", "callback_query", "my_chat_member"]
        }),
        saveBotConfig(dbUrl, basePath, b)
      ]);
    }

    if (upd.channel_post) {
      if (b.active !== false && b.isRunning !== false) {
        await handleAutomaticChannelPost(dbUrl, basePath, b, node, upd.channel_post);
      }
      return res.status(200).send("AUTO_CHANNEL_POST_OK");
    }

    if (!upd.message && !upd.callback_query) return res.status(200).send("OK");

    if (b.settings && typeof b.settings === "object") {
      if (b.channelUnlockPrice === undefined) b.channelUnlockPrice = b.settings.channelUnlockPrice;
      if (b.autoChannelPrice === undefined) b.autoChannelPrice = b.settings.autoChannelPrice;
      if (!b.upiId) b.upiId = b.settings.upiId;
      if (!b.qrPhoto) b.qrPhoto = b.settings.qrPhoto;
    }

    const ownerId = String(b.owner || b.adminId || MASTER_ADMIN);
    const chUnlockPrice = numOrDef(b.channelUnlockPrice, 1);
    const autoChannelPrice = numOrDef(b.autoChannelPrice, 100);
    const postDiamondCost = numOrDef(b.postDiamondCost, 1);
    const comboDiamondCost = Number((postDiamondCost * 2).toFixed(1));
    const diaPerRs = numOrDef(b.diamondsPerRupee, 10);
    const dailyDiamonds = numOrDef(b.dailyDiamonds, 3);
    const referDiamonds = numOrDef(b.referDiamonds, 5);

    if (b.active === false || b.isRunning === false) {
      const fromId = upd.message?.from?.id || upd.callback_query?.from?.id;
      if (fromId && String(fromId) !== ownerId) {
        await sendBotMsg(token, fromId, "🔴 <b>This Bot is currently paused by its Administrator.</b>");
        return res.status(200).send("BOT_OFF");
      }
    }

    const players = node.playersMap || node.users || {};
    const autoChannels = node.autoChannels || {};
    const topupRequests = node.topupRequests || {};
    const giftCodesMap = node.giftCodesMap || node.redeemCodes || {};

    const isCb = Boolean(upd.callback_query);
    const fromObj = isCb ? upd.callback_query.from : upd.message?.from;
    if (!fromObj) return res.status(200).send("OK");

    const cUid = String(fromObj.id);
    const cName = ((fromObj.first_name || "") + (fromObj.last_name ? " " + fromObj.last_name : "")).trim().replace(/[<>]/g, "") || "User";
    const cUname = fromObj.username || "";

    const isBrandNewUser = !players[cUid];
    const p = getOrInitPlayer(players, b, cUid, cName, cUname);
    const isAdm = isBotAdmin(b, cUid);
    const isVip = isVipUser(b, p, cUid);
    const mainKb = buildMainPhotoKeyboard(isAdm);

    if (p.banned && !isAdm) {
      if (isCb) await answerCb(token, upd.callback_query.id, "🚫 You are BANNED!", true);
      else await sendBotMsg(token, cUid, "🚫 <b>You are BANNED from this bot.</b>");
      return res.status(200).send("BANNED");
    }

    // ========================================================================
    // C. INLINE BUTTON CALLBACKS
    // ========================================================================
    if (isCb) {
      const cbq = upd.callback_query;
      const data = String(cbq.data || "").trim();
      const cbId = cbq.id;

      if (data === "VERIFY_FORCE_JOIN") {
        const joinedOk = await verifyForceJoinLive(token, b, cUid);
        if (joinedOk) {
          await answerCb(token, cbId, "🎉 Verification Successful!", true);
          // Auto-redeem any pending Gift Link saved before Force-Join!
          if (p.pendingGiftCode) {
            const pendCode = p.pendingGiftCode;
            p.pendingGiftCode = "";
            await savePlayerState(dbUrl, basePath, cUid, p);
            await redeemGiftCodeForUser(dbUrl, basePath, b, p, giftCodesMap, cUid, pendCode, mainKb);
          } else {
            await sendBotMsg(token, cUid, `✅ <b>Channel Membership Verified!</b>\nWelcome, <b>${escHtml(cName)}</b>!`, mainKb, TG_EFFECTS.PARTY);
          }
        } else {
          await answerCb(token, cbId, "❌ Join all required channels first!", true);
        }
        return res.status(200).send("OK");
      }

      if (data.startsWith("UNLOCK_CH|")) {
        const chKey = data.substring("UNLOCK_CH|".length);
        await answerCb(token, cbId, "Processing unlock...", false);
        await unlockChannelForUser(dbUrl, basePath, b, p, cUid, chKey, isAdm, isVip);
        return res.status(200).send("OK");
      }

      if (data.startsWith("BUY_DIA|")) {
        const rsCost = parseFloat(data.split("|")[1]);
        if (isNaN(rsCost) || rsCost <= 0) { await answerCb(token, cbId, "Invalid pack!", true); return res.status(200).send("OK"); }
        if (numOrDef(p.balance, 0) < rsCost) { await answerCb(token, cbId, `❌ Need ₹${fmtRs(rsCost)}! Top Up first.`, true); return res.status(200).send("OK"); }
        const gainDia = Number((rsCost * diaPerRs).toFixed(1));
        p.balance = Number((p.balance - rsCost).toFixed(2));
        p.diamonds = Number((numOrDef(p.diamonds, 0) + gainDia).toFixed(1));
        addHistory(p, `💎 Bought ${fmtDia(gainDia)} 💎 (-₹${fmtRs(rsCost)})`);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await answerCb(token, cbId, `🎉 +${fmtDia(gainDia)} 💎 Credited!`, true);
        await sendBotMsg(token, cUid, `╔══════════════════════════╗\n  💎 <b>DIAMONDS PURCHASED!</b>\n╚══════════════════════════╝\n\n💸 Paid: <code>-₹${fmtRs(rsCost)}</code>\n💎 Received: <code>+${fmtDia(gainDia)} 💎</code>\n🏦 ₹ Balance: <code>₹${fmtRs(p.balance)}</code> | 💎 <code>${fmtDia(p.diamonds)} 💎</code>`, mainKb, TG_EFFECTS.PARTY);
        return res.status(200).send("OK");
      }

      if (data.startsWith("REPLY_USER|") && isAdm) {
        const targetUid = data.substring("REPLY_USER|".length);
        p.state = "ADM_REPLY_USER"; p.tempSupportUid = targetUid;
        await savePlayerState(dbUrl, basePath, cUid, p);
        await answerCb(token, cbId, "Type reply now", false);
        await sendBotMsg(token, cUid, `↩️ <b>REPLYING TO <code>${targetUid}</code></b>\n👇 Send your reply:`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if ((data.startsWith("TOPUP_OK|") || data.startsWith("TOPUP_NO|")) && isAdm) {
        const approve = data.startsWith("TOPUP_OK|");
        const reqId = data.substring(9);
        const reqObj = topupRequests[reqId];
        if (!reqObj || reqObj.status !== "PENDING") { await answerCb(token, cbId, "⚠️ Already processed!", true); return res.status(200).send("OK"); }
        const buyerId = String(reqObj.userId);
        const amt = numOrDef(reqObj.amount, 0);
        const utr = String(reqObj.utr || "");
        const buyerProf = getOrInitPlayer(players, b, buyerId, reqObj.userName || "User", "");

        if (approve) {
          reqObj.status = "APPROVED";
          buyerProf.balance = Number((numOrDef(buyerProf.balance, 0) + amt).toFixed(2));
          buyerProf.totalTopupRs = Number((numOrDef(buyerProf.totalTopupRs, 0) + amt).toFixed(2));
          addHistory(buyerProf, `✅ Top-Up Approved (#${reqId}): +₹${fmtRs(amt)}`);
          await Promise.all([
            fbRequest(dbUrl, `${basePath}/topupRequests/${reqId}`, "PUT", reqObj),
            savePlayerState(dbUrl, basePath, buyerId, buyerProf),
            answerCb(token, cbId, `✅ Approved +₹${fmtRs(amt)}!`, true),
            sendBotMsg(token, buyerId, `╔══════════════════════════╗\n  🎉 <b>TOP-UP APPROVED!</b>\n╚══════════════════════════╝\n\n💳 Added: <code>+₹${fmtRs(amt)}</code>\n🧾 UTR: <code>${escHtml(utr)}</code>\n💰 ₹ Balance: <code>₹${fmtRs(buyerProf.balance)}</code> | 💎 <code>${fmtDia(buyerProf.diamonds)} 💎</code>`, null, TG_EFFECTS.PARTY),
            sendBotMsg(token, cUid, `✅ <b>Top-Up (${reqId}) Approved!</b> Credited <code>+₹${fmtRs(amt)}</code> to <code>${buyerId}</code>.`, buildAdminKeyboard())
          ]);
        } else {
          reqObj.status = "REJECTED";
          await Promise.all([
            fbRequest(dbUrl, `${basePath}/topupRequests/${reqId}`, "PUT", reqObj),
            answerCb(token, cbId, "❌ Rejected", true),
            sendBotMsg(token, buyerId, `❌ <b>TOP-UP REJECTED</b>\n🧾 UTR: <code>${escHtml(utr)}</code> | ₹${fmtRs(amt)}`),
            sendBotMsg(token, cUid, `❌ <b>Top-Up (${reqId}) Rejected.</b>`, buildAdminKeyboard())
          ]);
        }
        return res.status(200).send("OK");
      }

      await answerCb(token, cbId, "Done", false);
      return res.status(200).send("OK");
    }

    // ========================================================================
    // D. HANDLE TEXT & PHOTO MESSAGES
    // ========================================================================
    const msgObj = upd.message;
    const text = String(msgObj.text || "").trim();
    const photoArr = msgObj.photo;
    const photoFileId = Array.isArray(photoArr) && photoArr.length > 0 ? photoArr[photoArr.length - 1].file_id || "" : "";

    let forwardedChannelKey = "";
    const fwdChat =
      (msgObj.forward_origin && msgObj.forward_origin.type === "channel" && msgObj.forward_origin.chat) ||
      (msgObj.forward_from_chat && msgObj.forward_from_chat.type === "channel" && msgObj.forward_from_chat) ||
      null;
    if (fwdChat) {
      forwardedChannelKey = fwdChat.username ? "@" + String(fwdChat.username).toLowerCase() : String(fwdChat.id || "");
    }

    // Parse /start payload: REF_<inviterId> OR GIFT_<CODE> deep link!
    let startGiftCode = "";
    if (text.startsWith("/start ")) {
      const startParam = text.split(/\s+/)[1] || "";
      if (isBrandNewUser && startParam.toUpperCase().startsWith("REF_")) {
        const invId = startParam.substring(4).trim();
        if (invId && invId !== cUid) p.referredBy = invId;
      } else if (startParam.toUpperCase().startsWith("GIFT_")) {
        startGiftCode = cleanGiftCodeKey(startParam.substring(5));
        if (startGiftCode) p.pendingGiftCode = startGiftCode;
      }
    }

    // 1. LIVE FORCE-JOIN CHECK
    const joinedOk = await verifyForceJoinLive(token, b, cUid);
    if (!joinedOk) {
      await savePlayerState(dbUrl, basePath, cUid, p);
      return res.status(200).send("FORCE_JOIN_GATE");
    }

    // Credit Referral Bonus in 💎 DIAMONDS
    if (p.referredBy && !p.referralCredited) {
      p.referralCredited = true;
      const invId = String(p.referredBy);
      if (players[invId]) {
        const invP = getOrInitPlayer(players, b, invId, "Inviter", "");
        invP.diamonds = Number((numOrDef(invP.diamonds, 0) + referDiamonds).toFixed(1));
        invP.referrals = numOrDef(invP.referrals, 0) + 1;
        addHistory(invP, `👥 Referral (${cName}): +${fmtDia(referDiamonds)} 💎`);
        await Promise.all([
          savePlayerState(dbUrl, basePath, invId, invP),
          sendBotMsg(token, invId, `🎉 <b>NEW REFERRAL VERIFIED!</b>\n👤 ${escHtml(cName)} ➔ <code>+${fmtDia(referDiamonds)} 💎</code>`, null, TG_EFFECTS.PARTY)
        ]);
      }
    }

    // AUTO-REDEEM GIFT LINK IMMEDIATELY IF OPENED VIA `/start GIFT_<CODE>`!
    if (startGiftCode || p.pendingGiftCode) {
      const codeToClaim = startGiftCode || p.pendingGiftCode;
      p.pendingGiftCode = "";
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await redeemGiftCodeForUser(dbUrl, basePath, b, p, giftCodesMap, cUid, codeToClaim, mainKb);
      return res.status(200).send("GIFT_LINK_CLAIMED");
    }

    if (text.toLowerCase() === "❌ cancel" || text.toLowerCase() === "/cancel") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, "❌ <b>Operation Cancelled.</b>", mainKb);
      return res.status(200).send("OK");
    }

    if (text === "🔙 Back to Main Menu" || text.startsWith("/start")) {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const uCount = Array.isArray(p.unlockedChannels) ? p.unlockedChannels.length : 0;
      const autoCount = Array.isArray(p.autoChannels) ? p.autoChannels.length : 0;

      const welcomeMsg =
        `╔══════════════════════════╗\n` +
        `   👑 <b>@${escHtml(String(b.username || "BOT").toUpperCase())}</b>\n` +
        `╚══════════════════════════╝\n\n` +
        `👤 <b>User:</b> ${escHtml(cName)} (<code>${cUid}</code>)\n` +
        `🏅 <b>Rank:</b> ${getUserRankBadge(p.totalOrdersCount)} ${isVip ? "• 👑 <b>VIP</b>" : ""}\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `💰 <b>₹ Wallet:</b> <code>₹${fmtRs(p.balance)}</code>\n` +
        `💎 <b>Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>\n` +
        `🔓 <b>Unlocked Channels:</b> <code>${uCount}</code>` + (isVip ? ` | ⚡ <b>Auto:</b> <code>${autoCount}</code>` : "") + `\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📌 <b>How it Works:</b>\n` +
        `1️⃣ Unlock your channel once with <code>₹${fmtRs(chUnlockPrice)}</code>\n` +
        `2️⃣ Send Reactions, Views, Polls & Combos for <code>${fmtDia(postDiamondCost)} 💎 / Post</code>!\n\n` +
        `👇 <b>Select a service from the menu below:</b>`;

      await sendBotMsg(token, cUid, welcomeMsg, mainKb, TG_EFFECTS.PARTY);
      return res.status(200).send("OK");
    }

    // ========================================================================
    // 3. TOP-LEVEL STYLISH MENU BUTTONS & ORDER SERVICES
    // ========================================================================
    if (text === "👁️ Order View") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const uCount = Array.isArray(p.unlockedChannels) ? p.unlockedChannels.length : 0;
      const autoCount = Array.isArray(p.autoChannels) ? p.autoChannels.length : 0;

      let msg =
        `╔══════════════════════════╗\n   👁️ <b>ORDER CONTROL CENTER</b>\n╚══════════════════════════╝\n\n` +
        `💰 <b>₹ Wallet:</b> <code>₹${fmtRs(p.balance)}</code> | 💎 <b>Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>\n` +
        `🔓 <b>Unlocked Channels:</b> <code>${uCount}</code>` + (isVip ? ` | ⚡ <b>Auto:</b> <code>${autoCount}</code>` : "") + `\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📌 <b>Step 1:</b> Unlock channel once for <code>₹${fmtRs(chUnlockPrice)}</code>\n` +
        `💎 <b>Step 2:</b> Order any post service for <code>${fmtDia(postDiamondCost)} 💎 / Post</code>!\n` +
        `⚡ <b>Combo Boost:</b> Views + Reactions for <code>${fmtDia(comboDiamondCost)} 💎</code>\n`;
      if (isVip) msg += `👑 <b>VIP Auto Mode (₹${fmtRs(autoChannelPrice)}):</b> 24/7 Auto Views & Reactions (Public & Private)!\n`;
      msg += `\n👇 <b>Choose a service below:</b>`;

      await sendBotMsg(token, cUid, msg, buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip));
      return res.status(200).send("OK");
    }

    if (text === "💎 Buy Diamonds") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(
        token,
        cUid,
        `╔══════════════════════════╗\n   💎 <b>DIAMOND EXCHANGE STORE</b>\n╚══════════════════════════╝\n\n💰 <b>Your ₹ Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n💎 <b>Your Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>\n💱 <b>Live Rate:</b> <code>₹1 = ${fmtDia(diaPerRs)} 💎</code>\n\n👇 <b>Tap a pack to convert ₹ into 💎 instantly:</b>`,
        {
          inline_keyboard: [
            [{ text: `💎 ${fmtDia(1 * diaPerRs)} 💎 (₹1)`, callback_data: "BUY_DIA|1" }, { text: `💎 ${fmtDia(5 * diaPerRs)} 💎 (₹5)`, callback_data: "BUY_DIA|5" }],
            [{ text: `💎 ${fmtDia(10 * diaPerRs)} 💎 (₹10)`, callback_data: "BUY_DIA|10" }, { text: `💎 ${fmtDia(25 * diaPerRs)} 💎 (₹25)`, callback_data: "BUY_DIA|25" }],
            [{ text: `🔥 ${fmtDia(50 * diaPerRs)} 💎 (₹50)`, callback_data: "BUY_DIA|50" }, { text: `👑 ${fmtDia(100 * diaPerRs)} 💎 (₹100)`, callback_data: "BUY_DIA|100" }]
          ]
        }
      );
      return res.status(200).send("OK");
    }

    if (text === "🏆 Leaderboard") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const ranked = Object.values(players)
        .filter((u) => u && (numOrDef(u.totalOrdersCount, 0) > 0 || numOrDef(u.diamonds, 0) > 0))
        .sort((a, x) => numOrDef(x.totalOrdersCount, 0) - numOrDef(a.totalOrdersCount, 0) || numOrDef(x.diamonds, 0) - numOrDef(a.diamonds, 0))
        .slice(0, 10);

      let sb = `╔══════════════════════════╗\n   🏆 <b>TOP 10 SMM CREATORS</b>\n╚══════════════════════════╝\n\n`;
      if (ranked.length === 0) sb += `<i>No creators ranked yet.</i>`;
      else ranked.forEach((u, i) => { sb += `${i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "#" + (i + 1)} <b>${escHtml(u.name || "User")}</b> — 📦 <code>${numOrDef(u.totalOrdersCount, 0)}</code> | 💎 <code>${fmtDia(u.diamonds)}</code>\n`; });
      await sendBotMsg(token, cUid, sb, mainKb, TG_EFFECTS.PARTY);
      return res.status(200).send("OK");
    }

    if (text.startsWith("⚡ Auto Reaction & Views")) {
      if (!isVip) { await sendBotMsg(token, cUid, `🔒 <b>VIP EXCLUSIVE FEATURE!</b>`, mainKb); return res.status(200).send("OK"); }
      if (numOrDef(p.balance, 0) < autoChannelPrice) {
        await sendBotMsg(token, cUid, `❌ Need <code>₹${fmtRs(autoChannelPrice)}</code>! Your ₹ Balance: <code>₹${fmtRs(p.balance)}</code>`, buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip));
        return res.status(200).send("OK");
      }
      p.state = "WAIT_VIP_AUTO_CH_INPUT";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `⚡ <b>SETUP VIP 24/7 AUTO CHANNEL (PUBLIC & PRIVATE)</b>\n🏷️ Charge: <code>-₹${fmtRs(autoChannelPrice)}</code>\n👇 Send <code>@username</code>, Private ID (<code>-100...</code>), or forward any channel post:`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }

    if (text === "🤖 My Auto Channels") {
      if (!isVip) return res.status(200).send("OK");
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const seen = new Set(); const list = [];
      for (const k of Object.keys(autoChannels)) { const ac = autoChannels[k]; if (ac && (String(ac.ownerUid) === cUid || isAdm)) { const uq = String(ac.chatId || ac.channelKey); if (!seen.has(uq)) { seen.add(uq); list.push(ac); } } }
      let sb = `🤖 <b>MY 24/7 AUTO CHANNELS</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (list.length === 0) sb += `📭 None activated yet!`;
      else list.forEach((ac, i) => { sb += `<b>[${i + 1}] ${ac.isPrivate ? "🔒" : "📢"} <code>${escHtml(ac.channelKey)}</code></b>\n ┣ ❤️ ${escHtml(ac.emojiLabel || ac.emoji)} | 🔢 ${escHtml(ac.limitCount || "ALL")}\n ┗ 📦 Auto Posts: <code>${numOrDef(ac.totalAutoPosts, 0)}</code>\n\n`; });
      await sendBotMsg(token, cUid, sb, buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip));
      return res.status(200).send("OK");
    }

    if (text.startsWith("🔓 Unlock Channel") || text.startsWith("🔓 Set / Unlock Channel")) {
      p.state = "WAIT_UNLOCK_CHANNEL";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🔓 <b>UNLOCK CHANNEL (₹${fmtRs(chUnlockPrice)})</b>\n💰 Your ₹ Balance: <code>₹${fmtRs(p.balance)}</code>\n👇 Send Channel @username, Post Link, or forward a post:`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }

    if (text === "📋 My Unlocked Channels") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const uArr = Array.isArray(p.unlockedChannels) ? p.unlockedChannels : [];
      let sb = `📋 <b>MY UNLOCKED CHANNELS (${uArr.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (uArr.length === 0) sb += `📭 None unlocked yet!`;
      else uArr.forEach((ch, i) => { sb += `${i + 1}. <code>${escHtml(ch)}</code> — 🟢 <b>UNLOCKED</b>\n`; });
      await sendBotMsg(token, cUid, sb, buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip));
      return res.status(200).send("OK");
    }

    if (text.startsWith("⚡ Combo Boost")) {
      if (numOrDef(p.diamonds, 0) < comboDiamondCost) { await sendLowDiamondsPrompt(token, cUid, comboDiamondCost, p.diamonds, diaPerRs, mainKb); return res.status(200).send("OK"); }
      p.state = "WAIT_COMBO_LINK"; await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `⚡ <b>COMBO BOOST (${fmtDia(comboDiamondCost)} 💎)</b>\n👇 STEP 1 OF 3: Send Channel Post Link:`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }
    if (text.startsWith("❤️ Channel Reaction")) {
      if (numOrDef(p.diamonds, 0) < postDiamondCost) { await sendLowDiamondsPrompt(token, cUid, postDiamondCost, p.diamonds, diaPerRs, mainKb); return res.status(200).send("OK"); }
      p.state = "WAIT_REACT_LINK"; await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `❤️ <b>CHANNEL REACTIONS (${fmtDia(postDiamondCost)} 💎)</b>\n👇 STEP 1 OF 3: Send Channel Post Link:`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }
    if (text.startsWith("👀 Post Views")) {
      if (numOrDef(p.diamonds, 0) < postDiamondCost) { await sendLowDiamondsPrompt(token, cUid, postDiamondCost, p.diamonds, diaPerRs, mainKb); return res.status(200).send("OK"); }
      p.state = "WAIT_VIEWS_LINK"; await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `👀 <b>POST VIEWS (${fmtDia(postDiamondCost)} 💎)</b>\n👇 STEP 1 OF 2: Send Channel Post Link:`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }
    if (text.startsWith("📊 Vote Poll")) {
      if (numOrDef(p.diamonds, 0) < postDiamondCost) { await sendLowDiamondsPrompt(token, cUid, postDiamondCost, p.diamonds, diaPerRs, mainKb); return res.status(200).send("OK"); }
      p.state = "WAIT_POLL_LINK"; await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `📊 <b>VOTE POLL (${fmtDia(postDiamondCost)} 💎)</b>\n👇 STEP 1 OF 3: Send Poll Post Link:`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }
    if (text.startsWith("🔘 Line Vote")) {
      if (numOrDef(p.diamonds, 0) < postDiamondCost) { await sendLowDiamondsPrompt(token, cUid, postDiamondCost, p.diamonds, diaPerRs, mainKb); return res.status(200).send("OK"); }
      p.state = "WAIT_LINEVOTE_LINK"; await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🔘 <b>LINE VOTE (${fmtDia(postDiamondCost)} 💎)</b>\n👇 STEP 1 OF 3: Send Channel Post Link:`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }

    if (text === "🔍 Order Status") {
      p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
      const ords = Array.isArray(p.orders) ? p.orders : [];
      let sb = `🔍 <b>MY ORDER STATUS & HISTORY</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (ords.length === 0) sb += `📭 No orders yet!`;
      else ords.slice(0, 10).forEach((o, i) => { sb += `<b>[${i + 1}] ${escHtml(o.id)} — ${escHtml(o.type)}</b>\n ┣ 🎯 <code>${escHtml(o.link)}</code>\n ┗ 📌 ${escHtml(o.status)}\n\n`; });
      await sendBotMsg(token, cUid, sb, mainKb);
      return res.status(200).send("OK");
    }

    if (text === "👤 My Account") {
      p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
      const uCount = Array.isArray(p.unlockedChannels) ? p.unlockedChannels.length : 0;
      const autoCount = Array.isArray(p.autoChannels) ? p.autoChannels.length : 0;
      await sendBotMsg(
        token,
        cUid,
        `╔══════════════════════════╗\n   👤 <b>MY ACCOUNT PROFILE</b>\n╚══════════════════════════╝\n\n🧑 <b>Name:</b> ${escHtml(cName)}\n🆔 <b>ID:</b> <code>${cUid}</code>\n🏅 <b>Rank:</b> ${getUserRankBadge(p.totalOrdersCount)} ${isVip ? "• 👑 VIP" : ""}\n━━━━━━━━━━━━━━━━━━━━━━━\n💰 <b>₹ Wallet:</b> <code>₹${fmtRs(p.balance)}</code>\n💎 <b>Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>\n🔓 <b>Unlocked:</b> <code>${uCount}</code>` + (isVip ? ` | ⚡ <b>Auto:</b> <code>${autoCount}</code>` : "") + `\n📦 <b>Orders:</b> <code>${numOrDef(p.totalOrdersCount, 0)}</code> | 🔥 <b>Streak:</b> <code>Day ${numOrDef(p.dailyStreak, 0)}</code>\n👥 <b>Referrals:</b> <code>${numOrDef(p.referrals, 0)}</code>`,
        mainKb,
        TG_EFFECTS.HEART
      );
      return res.status(200).send("OK");
    }

    if (text === "🎁 Daily 💎 Bonus" || text === "🎁 Daily Bonus") {
      p.state = "IDLE";
      const now = Date.now(), last = numOrDef(p.lastDaily, 0), dayMs = 24 * 60 * 60 * 1000;
      if (now - last < dayMs) {
        const rem = dayMs - (now - last);
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `⏳ <b>DAILY 💎 COOLDOWN:</b> <code>${Math.floor(rem / 3600000)}h ${Math.floor((rem % 3600000) / 60000)}m</code>`, mainKb);
        return res.status(200).send("OK");
      }
      const streak = (last > 0 && now - last < 48 * 60 * 60 * 1000) ? numOrDef(p.dailyStreak, 0) + 1 : 1;
      const streakExtra = Math.min(5, streak - 1);
      const totalGain = Number((dailyDiamonds + streakExtra).toFixed(1));
      p.dailyStreak = streak; p.lastDaily = now;
      p.diamonds = Number((numOrDef(p.diamonds, 0) + totalGain).toFixed(1));
      addHistory(p, `🎁 Daily Bonus (Day ${streak}): +${fmtDia(totalGain)} 💎`);
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🎁 <b>DAILY 💎 CLAIMED!</b>\n🔥 Streak: <code>Day ${streak}</code> (+${streakExtra} Bonus)\n💎 Added: <code>+${fmtDia(totalGain)} 💎</code>\n💎 Total: <code>${fmtDia(p.diamonds)} 💎</code>`, mainKb, TG_EFFECTS.PARTY);
      return res.status(200).send("OK");
    }

    if (text === "👥 Refer & Earn 💎" || text === "👥 Refer & Earn") {
      p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
      const link = `https://t.me/${b.username || "bot"}?start=REF_${cUid}`;
      await sendBotMsg(token, cUid, `👥 <b>REFER & EARN 💎</b>\n━━━━━━━━━━━━━━━━━━━━\n🔗 <code>${link}</code>\n\n💎 Reward: <code>+${fmtDia(referDiamonds)} 💎 / Friend</code>\n👥 Total Referrals: <code>${numOrDef(p.referrals, 0)}</code>`, mainKb, TG_EFFECTS.HEART);
      return res.status(200).send("OK");
    }

    if (text === "🎟️ Redeem Gift Code" || text === "🎟️ Redeem Code") {
      p.state = "WAIT_REDEEM_CODE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🎟️ <b>REDEEM GIFT CODE (₹ / 💎)</b>\n👇 Send your Gift Code below (or open a Gift Link directly!):`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }

    if (text === "💳 Top Up ₹" || text === "💳 Top Up") {
      p.state = "WAIT_TOPUP_AMOUNT";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const caption = `╔══════════════════════════╗\n   💳 <b>TOP UP ₹ WALLET</b>\n╚══════════════════════════╝\n\n🏦 <b>UPI ID:</b> <code>${escHtml(b.upiId || "Not Set")}</code>\n🔓 <b>Channel Unlock:</b> <code>₹${fmtRs(chUnlockPrice)}</code> | 💎 <b>Rate:</b> <code>₹1 = ${fmtDia(diaPerRs)} 💎</code>\n\n📌 <b>STEP 1 OF 2:</b> Pay via QR/UPI & send the ₹ Amount paid below:`;
      if (b.qrPhoto) await sendBotPhoto(token, cUid, b.qrPhoto, caption, buildCancelKeyboard());
      else await sendBotMsg(token, cUid, caption, buildCancelKeyboard());
      return res.status(200).send("OK");
    }

    if (text === "ℹ️ Help / Support") {
      p.state = "WAIT_SUPPORT_MSG";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `ℹ️ <b>HELP & SUPPORT</b>\n👇 Send your message below — Admin will reply directly!`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }

    // ========================================================================
    // 4. ADMIN PANEL MENU BUTTONS (INCLUDES ₹ + 💎 + LINK GIFT CODE MANAGER!)
    // ========================================================================
    if (isAdm) {
      if (text === "👑 Admin Panel" || text === "/admin") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `╔══════════════════════════╗\n  👑 <b>MASTER ADMIN PANEL</b>\n╚══════════════════════════╝\n\n🔓 <b>Unlock:</b> <code>₹${fmtRs(chUnlockPrice)}</code> | 💎 <b>Post:</b> <code>${fmtDia(postDiamondCost)} 💎</code> | 💱 <code>₹1=${fmtDia(diaPerRs)}💎</code>\n🎟️ <b>Active Gift Codes:</b> <code>${Object.keys(giftCodesMap).length}</code>\n⚡ <b>VIP Auto:</b> <code>₹${fmtRs(autoChannelPrice)}</code> | 👑 <b>VIPs:</b> <code>${(b.vipUsers || []).length}</code>\n💳 <b>UPI ID:</b> <code>${escHtml(b.upiId || "Not Set")}</code>`,
          buildAdminKeyboard(),
          TG_EFFECTS.FIRE
        );
        return res.status(200).send("OK");
      }

      // ---- NEW: CREATE GIFT CODE (₹, 💎, OR BOTH + DIRECT LINK!) ----
      if (text === "🎟️ Create Gift Code" || text === "🎟️ Create 💎 Code") {
        p.state = "ADM_CODE_TYPE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `🎟️ <b>CREATE GIFT CODE & SHAREABLE LINK (STEP 1 OF 4)</b>\n━━━━━━━━━━━━━━━━━━━━\n👇 <b>Select what reward this Gift Code will give:</b>`,
          buildGiftTypeKeyboard()
        );
        return res.status(200).send("OK");
      }

      // ---- NEW: LIST & DELETE GIFT CODES WITH DIRECT LINKS ----
      if (text === "📋 Gift Codes List") {
        const keys = Object.keys(giftCodesMap);
        if (keys.length === 0) {
          await sendBotMsg(token, cUid, `📭 <b>No Gift Codes created yet!</b> Tap <b>🎟️ Create Gift Code</b> to make one.`, buildAdminKeyboard());
          return res.status(200).send("OK");
        }
        p.state = "ADM_DEL_GIFT_CODE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        let sb = `📋 <b>ACTIVE GIFT CODES & LINKS (${keys.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n\n`;
        keys.slice(0, 15).forEach((k, i) => {
          const g = giftCodesMap[k];
          const usedC = Array.isArray(g.used) ? g.used.length : 0;
          const link = buildGiftDeepLink(b, k);
          sb += `<b>[${i + 1}] <code>${escHtml(k)}</code></b> — 🎁 <b>${describeGiftReward(g)}</b>\n ┣ 👥 Claimed: <code>${usedC} / ${numOrDef(g.max, 1)}</code>\n ┗ 🔗 <code>${link}</code>\n\n`;
        });
        sb += `👇 <i>To DELETE a Gift Code, send its Code Name now (or tap ❌ Cancel):</i>`;
        await sendBotMsg(token, cUid, sb, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "💎 Set Post 💎 Cost") { p.state = "ADM_SET_POST_DIA"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💎 Current: <code>${fmtDia(postDiamondCost)} 💎</code>\n👇 Send new 💎 cost per post:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "💱 Set ₹ to 💎 Rate") { p.state = "ADM_SET_DIA_RATE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💱 Current: <code>₹1 = ${fmtDia(diaPerRs)} 💎</code>\n👇 Send new 💎 per ₹1:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "💎 Add / Cut User 💎") { p.state = "ADM_MOD_DIA_UID"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💎 STEP 1 OF 2: Send Target User ID:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "👑 Add / Remove VIP") { p.state = "ADM_TOGGLE_VIP_UID"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `👑 Send Target User ID to Grant/Remove VIP:`, buildCancelKeyboard()); return res.status(200).send("OK"); }

      if (text === "👑 VIP Users List") {
        const vList = Array.isArray(b.vipUsers) ? b.vipUsers : [];
        let sb = `👑 <b>VIP MEMBERS (${vList.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        if (vList.length === 0) sb += `📭 No VIP users.`;
        else vList.forEach((vId, idx) => { const vp = players[vId]; sb += `${idx + 1}. <code>${vId}</code> — ${vp ? escHtml(vp.name) : "VIP"} (₹${vp ? fmtRs(vp.balance) : 0} | ${vp ? fmtDia(vp.diamonds) : 0} 💎)\n`; });
        await sendBotMsg(token, cUid, sb, buildAdminKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "💲 Set Auto Channel ₹") { p.state = "ADM_SET_AUTO_CH_PRICE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💲 Current: ₹${fmtRs(autoChannelPrice)}\n👇 Send new VIP Auto Channel ₹:`, buildCancelKeyboard()); return res.status(200).send("OK"); }

      if (text === "📋 Auto Channels List") {
        const keys = Object.keys(autoChannels);
        if (keys.length === 0) { await sendBotMsg(token, cUid, `📭 No Auto Channels.`, buildAdminKeyboard()); return res.status(200).send("OK"); }
        p.state = "ADM_REMOVE_AUTO_CH"; await savePlayerState(dbUrl, basePath, cUid, p);
        let sb = `🤖 <b>AUTO CHANNELS (${keys.length})</b>\n`;
        keys.forEach((k, i) => { const ac = autoChannels[k]; sb += `[${i + 1}] ${ac.isPrivate ? "🔒" : "📢"} <code>${escHtml(ac.channelKey)}</code> | 👤 <code>${ac.ownerUid}</code>\n`; });
        sb += `\n👇 Send <code>@username</code> or <code>-100...</code> to remove:`;
        await sendBotMsg(token, cUid, sb, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "📢 Add Public Channel") { p.state = "ADM_ADD_PUB_CH"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `📢 Send Public Channel <code>@username</code>:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "🔒 Add Private Channel") { p.state = "ADM_ADD_PRIV_ID"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🔒 STEP 1 OF 2: Send Private Channel Chat ID (<code>-100...</code>):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "📋 Force Channel List") {
        const chs = Array.isArray(b.channels) ? b.channels : [];
        let sb = `📋 <b>FORCE-JOIN CHANNELS (${chs.length})</b>\n`;
        if (chs.length === 0) sb += `📭 None.`; else chs.forEach((c, i) => { sb += `${i + 1}. <code>${escHtml(c.chatId)}</code> — ${escHtml(c.link || "")}\n`; });
        await sendBotMsg(token, cUid, sb, buildAdminKeyboard());
        return res.status(200).send("OK");
      }
      if (text === "🗑️ Remove Force Channel") { p.state = "ADM_REM_FORCE_CH"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🗑️ Send Channel ID/@username or <code>ALL</code>:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "💲 Set Channel ₹ Price") { p.state = "ADM_SET_CH_PRICE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💲 Send new Channel Unlock ₹ Price:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "👥 Set Refer 💎 Bonus") { p.state = "ADM_SET_REFER"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `👥 Send new Referral Bonus in 💎:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "🎁 Set Daily 💎 Bonus") { p.state = "ADM_SET_DAILY"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🎁 Send new Daily Bonus in 💎:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "💳 Set QR & UPI ID") { p.state = "ADM_SET_UPI"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💳 STEP 1 OF 2: Send Admin UPI ID:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "💰 Add / Cut User ₹") { p.state = "ADM_MOD_UID"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💰 STEP 1 OF 2: Send Target User ID:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "🚫 Ban / Unban User") { p.state = "ADM_BAN_UID"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🚫 Send Target User ID:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "📢 Broadcast All") { p.state = "ADM_BCAST"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `📢 Send Broadcast Message:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "📊 Bot Stats") {
        const allU = Object.values(players);
        const totalTopup = allU.reduce((acc, u) => acc + numOrDef(u?.totalTopupRs, 0), 0);
        await sendBotMsg(token, cUid, `📊 <b>BOT STATS</b>\n👥 Users: <code>${allU.length}</code> | 👑 VIPs: <code>${(b.vipUsers || []).length}</code>\n🤖 Auto Channels: <code>${Object.keys(autoChannels).length}</code> | 🎟️ Gift Codes: <code>${Object.keys(giftCodesMap).length}</code>\n📦 Orders: <code>${numOrDef(b.totalOrders, 0)}</code> | 💳 Top-Ups: <code>₹${fmtRs(totalTopup)}</code>`, buildAdminKeyboard());
        return res.status(200).send("OK");
      }
    }

    // ========================================================================
    // 5. MULTI-STEP WORKFLOWS
    // ========================================================================
    const st = String(p.state || "IDLE").toUpperCase();

    const isLikelyUtrNumber = /^\d{10,16}$/.test(text);
    const hasRecentTopupAmt = numOrDef(p.tempTopupAmt, 0) > 0 && Date.now() - numOrDef(p.tempTopupTime, 0) < 15 * 60 * 1000;

    if (st === "WAIT_TOPUP_UTR" || (st === "IDLE" && isLikelyUtrNumber && hasRecentTopupAmt)) {
      if (text.length < 4) { await sendBotMsg(token, cUid, `⚠️ Send valid 12-Digit UTR:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      const amt = numOrDef(p.tempTopupAmt, 10);
      p.state = "IDLE"; p.tempTopupAmt = 0; p.tempTopupTime = 0;
      const reqId = "TOP" + Math.floor(100000 + Math.random() * 900000);
      const reqObj = { id: reqId, userId: cUid, userName: cName, username: cUname, amount: amt, utr: text, status: "PENDING", date: timeStampStr() };
      addHistory(p, `⏳ Top-Up (#${reqId}): ₹${fmtRs(amt)}`);
      await Promise.all([
        savePlayerState(dbUrl, basePath, cUid, p),
        fbRequest(dbUrl, `${basePath}/topupRequests/${reqId}`, "PUT", reqObj),
        sendBotMsg(token, cUid, `✅ <b>TOP-UP SUBMITTED (#${reqId})!</b>\n💰 ₹${fmtRs(amt)} | 🧾 UTR: <code>${escHtml(text)}</code>`, mainKb),
        sendBotMsg(token, ownerId, `💳 <b>NEW TOP-UP (#${reqId})</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💰 ₹${fmtRs(amt)} | UTR: <code>${escHtml(text)}</code>`, { inline_keyboard: [[{ text: `✅ Approve +₹${fmtRs(amt)}`, callback_data: `TOPUP_OK|${reqId}` }, { text: "❌ Reject", callback_data: `TOPUP_NO|${reqId}` }]] }, TG_EFFECTS.FIRE)
      ]);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_TOPUP_AMOUNT") {
      const amt = parseFloat(text);
      if (isNaN(amt) || amt <= 0) { await sendBotMsg(token, cUid, `⚠️ Send numeric ₹ amount:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      p.tempTopupAmt = amt; p.tempTopupTime = Date.now(); p.state = "WAIT_TOPUP_UTR";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🧾 <b>STEP 2 OF 2: SEND 12-DIGIT UTR</b> (Paid ₹${fmtRs(amt)}):`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }

    if (st === "WAIT_VIP_AUTO_CH_INPUT") {
      const rawCh = forwardedChannelKey || extractChannelKey(text);
      if (!rawCh) { await sendBotMsg(token, cUid, `❌ Invalid channel! Send <code>@username</code>, <code>-100...</code>, or forward a post:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      const botNumericId = Number(String(token).split(":")[0]);
      const memberCheck = await tgPost(token, "getChatMember", { chat_id: rawCh, user_id: botNumericId });
      if (!memberCheck || !memberCheck.ok || !memberCheck.result || memberCheck.result.status !== "administrator") {
        await sendBotMsg(token, cUid, `⚠️ Make <b>@${escHtml(b.username || "Bot")}</b> Admin in ${escHtml(rawCh)} first, then resend:`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }
      const chatRes = await tgPost(token, "getChat", { chat_id: rawCh });
      const chatInfo = chatRes && chatRes.ok ? chatRes.result : {};
      const isPriv = !chatInfo.username;
      let autoInviteLink = "";
      if (isPriv) {
        autoInviteLink = await generatePrivateInviteLink(token, chatInfo.id || rawCh);
        if (!autoInviteLink) { await sendBotMsg(token, cUid, `⚠️ Enable <b>"Invite Users via Link"</b> permission for @${escHtml(b.username || "Bot")}, then resend!`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      }
      p.tempAutoChannelKey = rawCh; p.tempAutoIsPrivate = isPriv; p.tempAutoInviteLink = autoInviteLink; p.state = "WAIT_VIP_AUTO_EMOJI";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `✅ <b>ADMIN VERIFIED!</b>\n❤️ STEP 2 OF 3: Select Reactions:`, buildAll73EmojiKeyboard());
      return res.status(200).send("OK");
    }

    if (st === "WAIT_VIP_AUTO_EMOJI") { p.tempAutoEmojiRaw = text || "RANDOM"; p.state = "WAIT_VIP_AUTO_QTY"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🔢 STEP 3 OF 3: How many Auto Views & Reactions per post?`, buildQuantityKeyboard()); return res.status(200).send("OK"); }

    if (st === "WAIT_VIP_AUTO_QTY") {
      const chKey = p.tempAutoChannelKey || ""; const parsedEm = parseEmojiSelectionInput(p.tempAutoEmojiRaw || "RANDOM"); const limitCount = parseQuantityInput(text);
      if (numOrDef(p.balance, 0) < autoChannelPrice) { p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `❌ Need ₹${fmtRs(autoChannelPrice)}!`, buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip)); return res.status(200).send("OK"); }
      const chatInfoRes = await tgPost(token, "getChat", { chat_id: chKey });
      const chatObj = chatInfoRes && chatInfoRes.ok ? chatInfoRes.result : {};
      const cTitle = chatObj.title || chKey, unameKey = chatObj.username ? "@" + String(chatObj.username).toLowerCase() : "", idKey = chatObj.id ? String(chatObj.id) : "", isPriv = !chatObj.username;
      let inviteLink = String(p.tempAutoInviteLink || ""); if (isPriv && !inviteLink) inviteLink = await generatePrivateInviteLink(token, idKey || chKey);
      const smmJoined = isPriv && inviteLink ? await joinPrivateChannelWithSmmPanel(inviteLink, limitCount) : false;

      p.balance = Number((numOrDef(p.balance, 0) - autoChannelPrice).toFixed(2)); p.state = "IDLE";
      if (!Array.isArray(p.autoChannels)) p.autoChannels = []; if (!p.autoChannels.includes(chKey)) p.autoChannels.push(chKey);
      addHistory(p, `⚡ VIP Auto ${chKey}: -₹${fmtRs(autoChannelPrice)}`);

      const autoRecord = { channelKey: chKey, title: cTitle, chatId: idKey, username: unameKey, isPrivate: isPriv, inviteLink, smmJoined, ownerUid: cUid, ownerName: cName, emoji: parsedEm.emoji, emojiList: parsedEm.emojiList, emojiLabel: parsedEm.label, limitCount, pricePaid: autoChannelPrice, totalAutoPosts: 0, active: true, createdAt: timeStampStr() };
      const mainKey = sanitizeFirebaseKey(chKey);
      await fbRequest(dbUrl, `${basePath}/autoChannels/${mainKey}`, "PUT", autoRecord);
      if (unameKey && sanitizeFirebaseKey(unameKey) !== mainKey) await fbRequest(dbUrl, `${basePath}/autoChannels/${sanitizeFirebaseKey(unameKey)}`, "PUT", autoRecord);
      if (idKey && sanitizeFirebaseKey(idKey) !== mainKey) await fbRequest(dbUrl, `${basePath}/autoChannels/${sanitizeFirebaseKey(idKey)}`, "PUT", autoRecord);
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🎉 <b>VIP 24/7 AUTO CHANNEL ACTIVATED!</b>\n📢 ${escHtml(cTitle)} | ❤️ ${escHtml(parsedEm.label)}`, buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip), TG_EFFECTS.PARTY);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_UNLOCK_CHANNEL") {
      const chKey = forwardedChannelKey || extractChannelKey(text);
      if (!chKey) { await sendBotMsg(token, cUid, `❌ Send valid <code>@username</code> or Post Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
      await unlockChannelForUser(dbUrl, basePath, b, p, cUid, chKey, isAdm, isVip);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_COMBO_LINK") { const chKey = extractChannelKey(text); if (!chKey || !text.includes("t.me/")) { await sendBotMsg(token, cUid, `❌ Send valid Post Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); } if (!isChannelUnlockedByUser(p, chKey)) { p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendChannelLockedPrompt(token, cUid, chKey, chUnlockPrice, p.balance); return res.status(200).send("OK"); } p.tempOrderLink = text; p.tempOrderChannel = chKey; p.state = "WAIT_COMBO_EMOJI"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `⚡ STEP 2 OF 3: Select Reactions:`, buildAll73EmojiKeyboard()); return res.status(200).send("OK"); }
    if (st === "WAIT_COMBO_EMOJI") { p.tempEmojiRaw = text || "RANDOM"; p.state = "WAIT_COMBO_QTY"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🔢 STEP 3 OF 3: Quantity?`, buildQuantityKeyboard()); return res.status(200).send("OK"); }
    if (st === "WAIT_COMBO_QTY") { const pe = parseEmojiSelectionInput(p.tempEmojiRaw || "RANDOM"); const lc = parseQuantityInput(text); p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await executeSmmOrderWithDiamonds(dbUrl, basePath, b, p, cUid, `⚡ Combo Boost (${pe.label}) [${lc || "ALL"}]`, p.tempOrderLink, p.tempOrderChannel, "combo_boost", pe.emoji, pe.emojiList, "", "LAST", lc, comboDiamondCost, isVip, isAdm); return res.status(200).send("OK"); }

    if (st === "WAIT_REACT_LINK") { const chKey = extractChannelKey(text); if (!chKey || !text.includes("t.me/")) { await sendBotMsg(token, cUid, `❌ Send valid Post Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); } if (!isChannelUnlockedByUser(p, chKey)) { p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendChannelLockedPrompt(token, cUid, chKey, chUnlockPrice, p.balance); return res.status(200).send("OK"); } p.tempOrderLink = text; p.tempOrderChannel = chKey; p.state = "WAIT_REACT_EMOJI"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `❤️ STEP 2 OF 3: Select Reactions:`, buildAll73EmojiKeyboard()); return res.status(200).send("OK"); }
    if (st === "WAIT_REACT_EMOJI") { p.tempEmojiRaw = text || "RANDOM"; p.state = "WAIT_REACT_QTY"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🔢 STEP 3 OF 3: Quantity?`, buildQuantityKeyboard()); return res.status(200).send("OK"); }
    if (st === "WAIT_REACT_QTY") { const pe = parseEmojiSelectionInput(p.tempEmojiRaw || "RANDOM"); const lc = parseQuantityInput(text); p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await executeSmmOrderWithDiamonds(dbUrl, basePath, b, p, cUid, `❤️ Channel Reaction (${pe.label}) [${lc || "ALL"}]`, p.tempOrderLink, p.tempOrderChannel, "send_reaction", pe.emoji, pe.emojiList, "", "LAST", lc, postDiamondCost, isVip, isAdm); return res.status(200).send("OK"); }

    if (st === "WAIT_VIEWS_LINK") { const chKey = extractChannelKey(text); if (!chKey || !text.includes("t.me/")) { await sendBotMsg(token, cUid, `❌ Send valid Post Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); } if (!isChannelUnlockedByUser(p, chKey)) { p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendChannelLockedPrompt(token, cUid, chKey, chUnlockPrice, p.balance); return res.status(200).send("OK"); } p.tempOrderLink = text; p.tempOrderChannel = chKey; p.state = "WAIT_VIEWS_QTY"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🔢 STEP 2 OF 2: How many Views?`, buildQuantityKeyboard()); return res.status(200).send("OK"); }
    if (st === "WAIT_VIEWS_QTY") { const lc = parseQuantityInput(text); p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await executeSmmOrderWithDiamonds(dbUrl, basePath, b, p, cUid, `👀 Post Views [${lc || "ALL"}]`, p.tempOrderLink, p.tempOrderChannel, "boost_views", "", [], "", "LAST", lc, postDiamondCost, isVip, isAdm); return res.status(200).send("OK"); }

    if (st === "WAIT_POLL_LINK") { const chKey = extractChannelKey(text); if (!chKey || !text.includes("t.me/")) { await sendBotMsg(token, cUid, `❌ Send valid Poll Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); } if (!isChannelUnlockedByUser(p, chKey)) { p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendChannelLockedPrompt(token, cUid, chKey, chUnlockPrice, p.balance); return res.status(200).send("OK"); } p.tempOrderLink = text; p.tempOrderChannel = chKey; p.state = "WAIT_POLL_OPT"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `📊 STEP 2 OF 3: Send Poll Option Number:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
    if (st === "WAIT_POLL_OPT") { const opt = text.replace(/\D/g, ""); if (!opt) { await sendBotMsg(token, cUid, `⚠️ Send valid option number:`, buildCancelKeyboard()); return res.status(200).send("OK"); } p.tempPollOpt = opt; p.state = "WAIT_POLL_QTY"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🔢 STEP 3 OF 3: How many Votes?`, buildQuantityKeyboard()); return res.status(200).send("OK"); }
    if (st === "WAIT_POLL_QTY") { const lc = parseQuantityInput(text); p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await executeSmmOrderWithDiamonds(dbUrl, basePath, b, p, cUid, `📊 Vote Poll (#${p.tempPollOpt}) [${lc || "ALL"}]`, p.tempOrderLink, p.tempOrderChannel, "vote_poll", "", [], p.tempPollOpt, "LAST", lc, postDiamondCost, isVip, isAdm); return res.status(200).send("OK"); }

    if (st === "WAIT_LINEVOTE_LINK") { const chKey = extractChannelKey(text); if (!chKey || !text.includes("t.me/")) { await sendBotMsg(token, cUid, `❌ Send valid Post Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); } if (!isChannelUnlockedByUser(p, chKey)) { p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendChannelLockedPrompt(token, cUid, chKey, chUnlockPrice, p.balance); return res.status(200).send("OK"); } p.tempOrderLink = text; p.tempOrderChannel = chKey; p.state = "WAIT_LINEVOTE_MODE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🔘 STEP 2 OF 3: Which Inline Button?`, buildLineVoteModeKeyboard()); return res.status(200).send("OK"); }
    if (st === "WAIT_LINEVOTE_MODE") { p.tempLineVoteMode = parseLineVoteModeInput(text); p.state = "WAIT_LINEVOTE_QTY"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🔢 STEP 3 OF 3: How many Line Votes?`, buildQuantityKeyboard()); return res.status(200).send("OK"); }
    if (st === "WAIT_LINEVOTE_QTY") { const lc = parseQuantityInput(text); p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await executeSmmOrderWithDiamonds(dbUrl, basePath, b, p, cUid, `🔘 Line Vote (${p.tempLineVoteMode}) [${lc || "ALL"}]`, p.tempOrderLink, p.tempOrderChannel, "click_post_button", "", [], "", p.tempLineVoteMode, lc, postDiamondCost, isVip, isAdm); return res.status(200).send("OK"); }

    // ---- REDEEM GIFT CODE (HANDLES ₹, 💎, AND BOTH!) ----
    if (st === "WAIT_REDEEM_CODE") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await redeemGiftCodeForUser(dbUrl, basePath, b, p, giftCodesMap, cUid, text, mainKb);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_SUPPORT_MSG") {
      p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
      const tId = "SUP" + Math.floor(10000 + Math.random() * 90000);
      await fbRequest(dbUrl, `${basePath}/supportTickets/${tId}`, "PUT", { id: tId, userId: cUid, userName: cName, username: cUname, message: text, date: timeStampStr() });
      await sendBotMsg(token, cUid, `✅ <b>Sent to Admin!</b>`, mainKb);
      await sendBotMsg(token, ownerId, `📩 <b>SUPPORT</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💬 ${escHtml(text)}`, { inline_keyboard: [[{ text: `↩️ Reply to ${cName}`, callback_data: `REPLY_USER|${cUid}` }]] });
      return res.status(200).send("OK");
    }

    // ========================================================================
    // 6. ADMIN MULTI-STEP HANDLERS (INCLUDES 4-STEP ₹ / 💎 / BOTH GIFT CREATOR!)
    // ========================================================================
    if (isAdm) {
      // ---- STEP 1: CHOOSE GIFT TYPE (₹ / 💎 / BOTH) ----
      if (st === "ADM_CODE_TYPE") {
        let chosenType = "DIAMOND";
        if (text.includes("Both") || text.includes("Combo")) chosenType = "BOTH";
        else if (text.includes("₹")) chosenType = "RUPEE";
        else if (text.includes("Diamond") || text.includes("💎")) chosenType = "DIAMOND";
        else {
          await sendBotMsg(token, cUid, `⚠️ Please select a Gift Code type from the buttons below:`, buildGiftTypeKeyboard());
          return res.status(200).send("OK");
        }

        p.tempCodeType = chosenType;
        p.state = "ADM_CODE_NAME";
        await savePlayerState(dbUrl, basePath, cUid, p);

        await sendBotMsg(
          token,
          cUid,
          `🎟️ <b>STEP 2 OF 4: ENTER GIFT CODE NAME</b>\n` +
            `Type: <b>${chosenType === "RUPEE" ? "💰 ₹ Wallet" : chosenType === "BOTH" ? "🎁 Both (₹ + 💎)" : "💎 Diamonds"}</b>\n\n` +
            `👇 Type a custom code (e.g. <code>KUMAR50</code>) OR tap <b>🎲 Auto Random Code</b>:`,
          { keyboard: [[{ text: "🎲 Auto Random Code" }], [{ text: "❌ Cancel" }]], resize_keyboard: true }
        );
        return res.status(200).send("OK");
      }

      // ---- STEP 2: CODE NAME ----
      if (st === "ADM_CODE_NAME") {
        const cKey = text.includes("Auto Random") ? generateRandomGiftCode() : cleanGiftCodeKey(text);
        if (!cKey || cKey.length < 3) {
          await sendBotMsg(token, cUid, `⚠️ Code must be at least 3 letters/numbers (e.g. <code>WIN10</code>):`, buildCancelKeyboard());
          return res.status(200).send("OK");
        }
        p.tempCodeName = cKey;
        p.state = "ADM_CODE_AMT";
        await savePlayerState(dbUrl, basePath, cUid, p);

        const typ = p.tempCodeType || "DIAMOND";
        const amtPrompt =
          typ === "RUPEE"
            ? `💰 <b>STEP 3 OF 4: Send ₹ Reward Amount</b> (e.g. <code>5</code> or <code>10</code>):`
            : typ === "BOTH"
            ? `🎁 <b>STEP 3 OF 4: Send <code>₹_AMOUNT 💎_AMOUNT</code></b> separated by space:\n• Example: <code>5 20</code> (gives ₹5 + 20 💎!)`
            : `💎 <b>STEP 3 OF 4: Send 💎 Diamond Reward Amount</b> (e.g. <code>10</code>):`;

        await sendBotMsg(token, cUid, amtPrompt, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      // ---- STEP 3: REWARD AMOUNT(S) ----
      if (st === "ADM_CODE_AMT") {
        const typ = p.tempCodeType || "DIAMOND";
        if (typ === "BOTH") {
          const pts = text.split(/\s+/);
          const rs = parseFloat(pts[0]);
          const dia = parseFloat(pts[1]);
          if (isNaN(rs) || isNaN(dia) || (rs <= 0 && dia <= 0)) {
            await sendBotMsg(token, cUid, `⚠️ Send BOTH amounts separated by space (e.g. <code>5 20</code> for ₹5 + 20 💎):`, buildCancelKeyboard());
            return res.status(200).send("OK");
          }
          p.tempCodeAmtRs = Math.max(0, Number(rs.toFixed(2)));
          p.tempCodeAmtDia = Math.max(0, Number(dia.toFixed(1)));
        } else if (typ === "RUPEE") {
          const rs = parseFloat(text);
          if (isNaN(rs) || rs <= 0) {
            await sendBotMsg(token, cUid, `⚠️ Send a valid numeric ₹ amount (e.g. <code>5</code>):`, buildCancelKeyboard());
            return res.status(200).send("OK");
          }
          p.tempCodeAmtRs = Number(rs.toFixed(2));
          p.tempCodeAmtDia = 0;
        } else {
          const dia = parseFloat(text);
          if (isNaN(dia) || dia <= 0) {
            await sendBotMsg(token, cUid, `⚠️ Send a valid numeric 💎 amount (e.g. <code>10</code>):`, buildCancelKeyboard());
            return res.status(200).send("OK");
          }
          p.tempCodeAmtRs = 0;
          p.tempCodeAmtDia = Number(dia.toFixed(1));
        }

        p.state = "ADM_CODE_MAX";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `👥 <b>STEP 4 OF 4: Send Max Users Limit</b> (e.g. <code>10</code> or <code>50</code>):`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      // ---- STEP 4: MAX USERS -> SAVE + SEND DIRECT SHAREABLE CLAIM LINK! ----
      if (st === "ADM_CODE_MAX") {
        const cn = p.tempCodeName || generateRandomGiftCode();
        const typ = p.tempCodeType || "DIAMOND";
        const rsAmt = numOrDef(p.tempCodeAmtRs, 0);
        const diaAmt = numOrDef(p.tempCodeAmtDia, 0);
        const cm = Math.max(1, parseInt(text.replace(/\D/g, ""), 10) || 1);

        const codeObj = {
          code: cn,
          type: typ,
          amountRs: rsAmt,
          amountDia: diaAmt,
          amount: typ === "RUPEE" ? rsAmt : diaAmt,
          max: cm,
          used: [],
          createdAt: timeStampStr()
        };

        p.state = "IDLE";
        await Promise.all([
          fbRequest(dbUrl, `${basePath}/giftCodesMap/${cn}`, "PUT", codeObj),
          savePlayerState(dbUrl, basePath, cUid, p)
        ]);

        const giftLink = buildGiftDeepLink(b, cn);
        const rewardSummary = describeGiftReward(codeObj);
        const shareText = encodeURIComponent(`🎁 Free Gift Drop! Claim ${rewardSummary} instantly!\nCode: ${cn}`);

        await sendBotMsg(
          token,
          cUid,
          `╔══════════════════════════╗\n` +
            `  🎟️ <b>GIFT CODE & LINK READY!</b>\n` +
            `╚══════════════════════════╝\n\n` +
            `🔑 <b>Gift Code:</b> <code>${escHtml(cn)}</code>\n` +
            `🎁 <b>Reward:</b> <code>${escHtml(rewardSummary)}</code>\n` +
            `👥 <b>Max Users:</b> <code>${cm} Users</code>\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━\n` +
            `🔗 <b>1-Tap Claim Link (Copy & Share):</b>\n<code>${giftLink}</code>\n\n` +
            `<i>Anyone who clicks the link above will claim ${escHtml(rewardSummary)} automatically!</i>`,
          {
            inline_keyboard: [
              [{ text: `🎁 Test Claim Link (${rewardSummary})`, url: giftLink }],
              [{ text: "📢 Share Gift Link to Channel/Friends", url: `https://t.me/share/url?url=${encodeURIComponent(giftLink)}&text=${shareText}` }]
            ]
          },
          TG_EFFECTS.PARTY
        );
        await sendBotMsg(token, cUid, `👑 <b>Admin Panel Ready:</b>`, buildAdminKeyboard());
        return res.status(200).send("OK");
      }

      // ---- DELETE GIFT CODE ----
      if (st === "ADM_DEL_GIFT_CODE") {
        const delKey = cleanGiftCodeKey(text);
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        if (delKey && giftCodesMap[delKey]) {
          await fbRequest(dbUrl, `${basePath}/giftCodesMap/${delKey}`, "DELETE");
          await sendBotMsg(token, cUid, `🗑️ <b>Deleted Gift Code:</b> <code>${escHtml(delKey)}</code>`, buildAdminKeyboard());
        } else {
          await sendBotMsg(token, cUid, `⚠️ Gift Code <code>${escHtml(text)}</code> not found.`, buildAdminKeyboard());
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_SET_POST_DIA") { b.postDiamondCost = Math.max(0.5, numOrDef(text, 1)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Per-Post Cost: <code>${fmtDia(b.postDiamondCost)} 💎</code>`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_DIA_RATE") { b.diamondsPerRupee = Math.max(1, numOrDef(text, 10)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Exchange Rate: <code>₹1 = ${fmtDia(b.diamondsPerRupee)} 💎</code>`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_MOD_DIA_UID") { p.tempModUid = text.replace(/\D/g, ""); p.state = "ADM_MOD_DIA_AMT"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💎 Send 💎 amount (+50 or -10):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_MOD_DIA_AMT") {
        const tUid = p.tempModUid || ""; const delta = parseFloat(text) || 0; p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
        if (tUid) {
          const tp = getOrInitPlayer(players, b, tUid, "User " + tUid, "");
          tp.diamonds = Math.max(0, Number((numOrDef(tp.diamonds, 0) + delta).toFixed(1)));
          addHistory(tp, `👑 Admin: ${delta >= 0 ? "+" : ""}${fmtDia(delta)} 💎`);
          await Promise.all([savePlayerState(dbUrl, basePath, tUid, tp), sendBotMsg(token, cUid, `✅ Updated <code>${tUid}</code> to <code>${fmtDia(tp.diamonds)} 💎</code>`, buildAdminKeyboard()), sendBotMsg(token, tUid, `💎 <b>Admin Updated Diamonds:</b> <code>${fmtDia(tp.diamonds)} 💎</code>`)]);
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_TOGGLE_VIP_UID") {
        const targetUid = text.replace(/\D/g, ""); p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
        if (!targetUid) { await sendBotMsg(token, cUid, `⚠️ Invalid ID!`, buildAdminKeyboard()); return res.status(200).send("OK"); }
        if (!Array.isArray(b.vipUsers)) b.vipUsers = [];
        const tp = getOrInitPlayer(players, b, targetUid, "User " + targetUid, "");
        const idx = b.vipUsers.map(String).indexOf(targetUid);
        if (idx === -1) { b.vipUsers.push(targetUid); tp.isVip = true; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, targetUid, tp), sendBotMsg(token, cUid, `👑 VIP Granted to <code>${targetUid}</code>!`, buildAdminKeyboard()), sendBotMsg(token, targetUid, `👑 <b>YOU ARE NOW A VIP MEMBER!</b>`, null, TG_EFFECTS.PARTY)]); }
        else { b.vipUsers.splice(idx, 1); tp.isVip = false; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, targetUid, tp), sendBotMsg(token, cUid, `🔒 Removed VIP from <code>${targetUid}</code>.`, buildAdminKeyboard())]); }
        return res.status(200).send("OK");
      }

      if (st === "ADM_SET_AUTO_CH_PRICE") { b.autoChannelPrice = Math.max(1, numOrDef(text, 100)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ VIP Auto Price: <code>₹${fmtRs(b.autoChannelPrice)}</code>`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_REMOVE_AUTO_CH") { const rmKey = sanitizeFirebaseKey(extractChannelKey(text) || text); p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); if (rmKey && autoChannels[rmKey]) { const obj = autoChannels[rmKey]; await fbRequest(dbUrl, `${basePath}/autoChannels/${rmKey}`, "DELETE"); if (obj.chatId) await fbRequest(dbUrl, `${basePath}/autoChannels/${sanitizeFirebaseKey(obj.chatId)}`, "DELETE"); if (obj.username) await fbRequest(dbUrl, `${basePath}/autoChannels/${sanitizeFirebaseKey(obj.username)}`, "DELETE"); await sendBotMsg(token, cUid, `🗑️ Removed Auto Channel!`, buildAdminKeyboard()); } else await sendBotMsg(token, cUid, `ℹ️ Not found.`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_REPLY_USER") { const tUid = p.tempSupportUid || ""; p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); if (tUid) { await sendBotMsg(token, tUid, `👨‍💻 <b>ADMIN REPLY:</b>\n\n${escHtml(text)}`); await sendBotMsg(token, cUid, `✅ Delivered!`, buildAdminKeyboard()); } return res.status(200).send("OK"); }
      if (st === "ADM_ADD_PUB_CH") { let cId = text.trim(); if (!cId.startsWith("@")) cId = "@" + cId.replace("https://t.me/", "").replace("/", ""); if (!Array.isArray(b.channels)) b.channels = []; b.channels.push({ type: "PUBLIC", chatId: cId, link: "https://t.me/" + cId.replace("@", ""), title: `📢 Join ${cId}` }); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Added <code>${escHtml(cId)}</code>!`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_ADD_PRIV_ID") { if (!text.startsWith("-100")) { await sendBotMsg(token, cUid, `⚠️ Must start with <code>-100</code>:`, buildCancelKeyboard()); return res.status(200).send("OK"); } p.tempPrivId = text.trim(); p.state = "ADM_ADD_PRIV_LINK"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🔗 STEP 2 OF 2: Send Invite Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_ADD_PRIV_LINK") { if (!Array.isArray(b.channels)) b.channels = []; b.channels.push({ type: "PRIVATE", chatId: p.tempPrivId || "", link: text.trim(), title: "🔒 Join Private Channel" }); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Private Force Channel Added!`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_REM_FORCE_CH") { p.state = "IDLE"; b.channels = text.toUpperCase() === "ALL" ? [] : (b.channels || []).filter((c) => String(c.chatId).toLowerCase() !== text.toLowerCase()); await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Updated!`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_CH_PRICE") { b.channelUnlockPrice = Math.max(0.1, numOrDef(text, 1)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Unlock Price: <code>₹${fmtRs(b.channelUnlockPrice)}</code>`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_REFER") { b.referDiamonds = Math.max(0, numOrDef(text, 5)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Refer Bonus: <code>${fmtDia(b.referDiamonds)} 💎</code>`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_DAILY") { b.dailyDiamonds = Math.max(0, numOrDef(text, 3)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Daily Bonus: <code>${fmtDia(b.dailyDiamonds)} 💎</code>`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_UPI") { b.upiId = text.trim(); p.state = "ADM_SET_QR"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `📸 STEP 2 OF 2: Send QR Photo (or URL / <code>SKIP</code>):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_QR") { if (photoFileId) b.qrPhoto = photoFileId; else if (text.toUpperCase() !== "SKIP") b.qrPhoto = text.trim(); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ UPI & QR Saved!`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_MOD_UID") { p.tempModUid = text.replace(/\D/g, ""); p.state = "ADM_MOD_AMT"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💰 Send ₹ Amount (+50 or -10):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_MOD_AMT") {
        const tUid = p.tempModUid || ""; const delta = parseFloat(text) || 0; p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
        if (tUid) {
          const tp = getOrInitPlayer(players, b, tUid, "User " + tUid, "");
          tp.balance = Math.max(0, Number((numOrDef(tp.balance, 0) + delta).toFixed(2)));
          await Promise.all([savePlayerState(dbUrl, basePath, tUid, tp), sendBotMsg(token, cUid, `✅ Updated <code>${tUid}</code> ₹ Balance: <code>₹${fmtRs(tp.balance)}</code>`, buildAdminKeyboard()), sendBotMsg(token, tUid, `💰 <b>Admin Updated Your ₹ Wallet:</b> <code>₹${fmtRs(tp.balance)}</code>`)]);
        }
        return res.status(200).send("OK");
      }
      if (st === "ADM_BAN_UID") { const tUid = text.replace(/\D/g, ""); p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); if (tUid) { const tp = getOrInitPlayer(players, b, tUid, "User " + tUid, ""); tp.banned = !tp.banned; await savePlayerState(dbUrl, basePath, tUid, tp); await sendBotMsg(token, cUid, `✅ User <code>${tUid}</code>: ${tp.banned ? "🚫 BANNED" : "🟢 UNBANNED"}`, buildAdminKeyboard()); } return res.status(200).send("OK"); }
      if (st === "ADM_BCAST") {
        p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
        const uIds = Object.keys(players);
        for (let i = 0; i < uIds.length; i += 15) {
          await Promise.all(uIds.slice(i, i + 15).map((uId) => sendBotMsg(token, uId, `📢 <b>OFFICIAL ANNOUNCEMENT</b>\n━━━━━━━━━━━━━━━━━━━━\n${text}`)));
        }
        await sendBotMsg(token, cUid, `✅ Broadcast delivered to <code>${uIds.length}</code> users!`, buildAdminKeyboard(), TG_EFFECTS.PARTY);
        return res.status(200).send("OK");
      }
    }

    // Direct Gift Code Check if user types a valid code in IDLE state (Handles ₹, 💎 & Both!)
    const directKey = cleanGiftCodeKey(text);
    if (directKey && giftCodesMap[directKey]) {
      await redeemGiftCodeForUser(dbUrl, basePath, b, p, giftCodesMap, cUid, directKey, mainKb);
      return res.status(200).send("OK");
    }

    await sendBotMsg(token, cUid, `⚡ <b>Choose an option from the menu below:</b>`, mainKb);
  } catch (err) {}

  return res.status(200).send("OK");
}
