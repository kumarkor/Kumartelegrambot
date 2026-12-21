// ============================================================================
// 👑 FILE: api/bot.js (OR api/bot1.js) — KURMURYA PRO DUAL-WALLET SMM OS 👑
// Endpoint: https://kumartelegrambot.vercel.app/api/bot (or /api/bot1)
//
// SMART DUAL-CURRENCY ARCHITECTURE:
// 1. 💰 ₹ Wallet (STRICTLY Top-Up Only):
//    - Required to Unlock Manual Channels (₹1 default) & VIP Auto Channels (₹100)
//    - NEVER given via Daily Bonus, Referrals, or Free Codes!
//    - Can also be converted into 💎 Diamonds inside the in-bot Diamond Store!
// 2. 💎 Diamonds Wallet (Per-Post Order Fuel):
//    - Every manual order checks: (Step A) Channel Unlocked? -> (Step B) Has 💎?
//    - Default: 1 💎 per Post Order | 2 💎 per Combo (Views + Reactions)
//    - Earned via Daily Streak Bonus, Refer & Earn, Promo Codes, or Buy 💎!
//
// ALL ORIGINAL MODULES PRESERVED (0% REMOVED):
// - Works as BOTH api/bot.js & api/bot1.js + Fast Maker Bot `connect_bot` Sync
// - Public & Private VIP Auto Channel Reaction/Views + Auto Invite Link Builder
// - All 73+ Telegram Emoji Reactions + Random + Top 8 Mix + Custom Quantity
// - Live Force-Join (Public & Private) + Top-Up QR/UPI + 12-Digit UTR Detector
// - 2-Way Help/Support Desk + Leaderboard + Full Super Stylish Admin Panel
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
// 4. SUPER STYLISH KEYBOARD BUILDERS (DUAL WALLET: ₹ TOP-UP + 💎 DIAMONDS)
// ============================================================================
function buildMainPhotoKeyboard(isAdminUser) {
  const rows = [
    [{ text: "👁️ Order View" }, { text: "💎 Buy Diamonds" }],
    [{ text: "👤 My Account" }, { text: "🔍 Order Status" }],
    [{ text: "🎁 Daily 💎 Bonus" }, { text: "👥 Refer & Earn 💎" }],
    [{ text: "🎟️ Redeem Code" }, { text: "🏆 Leaderboard" }],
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

  // ONLY VIP USERS CAN SEE AUTO CHANNEL REACTION & VIEWS!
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
      [{ text: "💎 Set Post 💎 Cost" }, { text: "💱 Set ₹ to 💎 Rate" }],
      [{ text: "💎 Add / Cut User 💎" }, { text: "💰 Add / Cut User ₹" }],
      [{ text: "👑 Add / Remove VIP" }, { text: "💲 Set Auto Channel ₹" }],
      [{ text: "📋 Auto Channels List" }, { text: "👑 VIP Users List" }],
      [{ text: "📢 Add Public Channel" }, { text: "🔒 Add Private Channel" }],
      [{ text: "🗑️ Remove Force Channel" }, { text: "📋 Force Channel List" }],
      [{ text: "💲 Set Channel ₹ Price" }, { text: "👥 Set Refer 💎 Bonus" }],
      [{ text: "🎁 Set Daily 💎 Bonus" }, { text: "🎟️ Create 💎 Code" }],
      [{ text: "💳 Set QR & UPI ID" }, { text: "🚫 Ban / Unban User" }],
      [{ text: "📢 Broadcast All" }, { text: "📊 Bot Stats" }],
      [{ text: "🔙 Back to Main Menu" }]
    ],
    resize_keyboard: true
  };
}

function buildCancelKeyboard() {
  return { keyboard: [[{ text: "❌ Cancel" }]], resize_keyboard: true };
}

// ============================================================================
// 5. CHANNEL KEY EXTRACTOR, ₹ TOP-UP UNLOCK & 💎 DIAMOND GATE HELPERS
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
    `🏷️ <b>One-Time Unlock Fee:</b> <code>₹${fmtRs(unlockPrice)}</code> (Top-Up ₹ Only)\n` +
    `💰 <b>Your ₹ Top-Up Balance:</b> <code>₹${fmtRs(balRs)}</code>\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `⚠️ <i>Reactions, Views, Polls & Line Votes cannot be sent until you unlock <b>${escHtml(chKey)}</b> using your ₹ Top-Up Wallet!</i>\n\n` +
    `👇 <b>Tap below to unlock this channel permanently:</b>`;

  await sendBotMsg(
    token,
    uid,
    msg,
    {
      inline_keyboard: [
        [{ text: `🔓 Unlock ${chKey} Now (-₹${fmtRs(unlockPrice)})`, callback_data: `UNLOCK_CH|${chKey}` }]
      ]
    },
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
    `• Redeem a <b>🎟️ Promo Code</b>!`;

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
        `   ❌ <b>LOW ₹ TOP-UP BALANCE</b>\n` +
        `╚══════════════════════════╝\n\n` +
        `📢 <b>Channel to Unlock:</b> <code>${escHtml(chKey)}</code>\n` +
        `🏷️ <b>Unlock Charge:</b> <code>₹${fmtRs(unlockPrice)}</code> (Strict Top-Up ₹)\n` +
        `💰 <b>Your ₹ Balance:</b> <code>₹${fmtRs(bal)}</code>\n\n` +
        `⚠️ <i>Note: Channel unlock requires real ₹ from <b>💳 Top Up ₹</b> (Diamonds cannot unlock channels).</i>\n` +
        `👉 Tap <b>💳 Top Up ₹</b> below to recharge instantly!`,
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
// 6. VIP AUTO CHANNEL REACTION & VIEWS ENGINE (PUBLIC + PRIVATE LINK BUILDER!)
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

  if (chat.username) {
    postLink = `https://t.me/${chat.username}/${msgId}`;
  } else if (chatIdStr.startsWith("-100")) {
    postLink = `https://t.me/c/${chatIdStr.replace(/^-100/, "")}/${msgId}`;
  } else {
    return;
  }

  const limitCount = autoCfg.limitCount || "";
  const emoji = autoCfg.emoji || "RANDOM";
  const emojiList = Array.isArray(autoCfg.emojiList) ? autoCfg.emojiList : [];
  const emojiLabel = autoCfg.emojiLabel || emoji;
  const ownerUid = String(autoCfg.ownerUid || "");
  const qtyDisplay = limitCount ? limitCount : "ALL IDs";

  if (isPrivateChannel) {
    if (!inviteLink) {
      inviteLink = await generatePrivateInviteLink(token, chatIdStr);
      if (inviteLink) {
        autoCfg.inviteLink = inviteLink;
        autoCfg.isPrivate = true;
      }
    }
    if (inviteLink && !autoCfg.smmJoined) {
      const joined = await joinPrivateChannelWithSmmPanel(inviteLink, limitCount);
      if (joined) autoCfg.smmJoined = true;
    }
  }

  let reactReply = "✅ Auto Reactions & Views Delivered!";
  try {
    const viewPayload = {
      action: "boost_views",
      webPin: MASTER_PIN,
      postLink,
      selectedPhones: ["ALL"],
      limitCount,
      isPrivate: isPrivateChannel,
      inviteLink
    };
    const reactPayload = {
      action: "send_reaction",
      webPin: MASTER_PIN,
      postLink,
      selectedPhones: ["ALL"],
      emoji,
      limitCount,
      isPrivate: isPrivateChannel,
      inviteLink
    };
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
  if (saveKey) {
    await fbRequest(dbUrl, `${basePath}/autoChannels/${saveKey}`, "PUT", autoCfg);
  }

  b.totalOrders = numOrDef(b.totalOrders, 0) + 2;
  await saveBotConfig(dbUrl, basePath, b);

  if (ownerUid) {
    const players = node.playersMap || {};
    const ownerProf = players[ownerUid];
    if (ownerProf) {
      const ordId = "AUTO-" + Math.floor(10000 + Math.random() * 90000);
      if (!Array.isArray(ownerProf.orders)) ownerProf.orders = [];
      ownerProf.orders.unshift({
        id: ordId,
        type: `⚡ Auto Views + Reactions (${emojiLabel}) [${qtyDisplay}]`,
        link: postLink,
        status: "🟢 AUTO DELIVERED",
        date: timeStampStr()
      });
      if (ownerProf.orders.length > 15) ownerProf.orders = ownerProf.orders.slice(0, 15);
      addHistory(ownerProf, `⚡ Auto Views & Reactions on ${postLink}`);
      await savePlayerState(dbUrl, basePath, ownerUid, ownerProf);
    }

    await sendBotMsg(
      token,
      ownerUid,
      `⚡ <b>VIP AUTO REACTION & VIEWS DELIVERED!</b>\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `📢 <b>Channel:</b> ${escHtml(chatTitle)} (${isPrivateChannel ? "🔒 Private" : "📢 Public"})\n` +
        `🔗 <b>Post Link:</b> <code>${escHtml(postLink)}</code>\n` +
        (isPrivateChannel && inviteLink ? `🔑 <b>Auto Invite:</b> <code>${escHtml(inviteLink)}</code>\n` : "") +
        `❤️ <b>Reactions:</b> ${escHtml(emojiLabel)} (<code>${escHtml(qtyDisplay)}</code>)\n` +
        `👀 <b>Views:</b> <code>${escHtml(qtyDisplay)}</code>\n` +
        `━━━━━━━━━━━━━━━━━━━━\n${reactReply}`,
      null,
      TG_EFFECTS.PARTY
    );
  }
}

// ============================================================================
// 7. PARALLEL LIVE FORCE-JOIN CHECKER (PUBLIC & PRIVATE CHANNELS)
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
          const ok = st === "creator" || st === "administrator" || st === "member" || (st === "restricted" && res.result.is_member === true);
          return { ch, ok };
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
      `╔══════════════════════════╗\n` +
        `  ⚠️ <b>CHANNEL JOIN REQUIRED</b>\n` +
        `╚══════════════════════════╝\n\n` +
        `Join all official channels below to unlock the bot!\n\n` +
        `👇 <b>Join & tap '✅ Joined / Verify Now':</b>`,
      { inline_keyboard: ikb },
      TG_EFFECTS.FIRE
    );
    return false;
  }
  return true;
}

// ============================================================================
// 8. PLAYER INITIALIZATION HELPER (DUAL WALLET: ₹ TOP-UP + 💎 DIAMONDS)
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
      balance: 0,              // STRICTLY ₹ TOP-UP BALANCE ONLY!
      diamonds: welcomeDia,    // 💎 DIAMONDS FOR POST ORDERS!
      totalTopupRs: 0,
      totalDiamondsSpent: 0,
      totalOrdersCount: 0,
      referrals: 0,
      referredBy: "",
      referralCredited: false,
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
      tempCodeName: "",
      tempCodeAmt: 5,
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
// 9. EXECUTE MANUAL ORDER (VERIFIES CHANNEL UNLOCK + DEDUCTS 💎 PER POST!)
// ============================================================================
async function executeSmmOrderWithDiamonds(
  dbUrl,
  basePath,
  b,
  p,
  uid,
  orderTitle,
  postLink,
  chKey,
  apiAction,
  emoji,
  emojiList,
  pollOpt,
  buttonTarget,
  limitCount,
  diamondCost,
  isVip,
  isAdm
) {
  const token = b.token;
  const unlockPrice = numOrDef(b.channelUnlockPrice, 1);
  const autoPrice = numOrDef(b.autoChannelPrice, 100);
  const postDia = numOrDef(b.postDiamondCost, 1);
  const diaPerRs = numOrDef(b.diamondsPerRupee, 10);
  const qtyDisplay = limitCount ? limitCount : "ALL IDs";
  const mainKb = buildMainPhotoKeyboard(isAdm);

  // GATE 1: Channel MUST be Unlocked via ₹ Top-Up!
  if (!isChannelUnlockedByUser(p, chKey)) {
    await sendChannelLockedPrompt(token, uid, chKey, unlockPrice, p.balance);
    return;
  }

  // GATE 2: User MUST have required 💎 Diamonds for this Post!
  const curDia = numOrDef(p.diamonds, 0);
  if (curDia < diamondCost) {
    await sendLowDiamondsPrompt(token, uid, diamondCost, curDia, diaPerRs, mainKb);
    return;
  }

  // Deduct 💎 Diamonds immediately & save state
  p.diamonds = Number((curDia - diamondCost).toFixed(2));
  p.totalDiamondsSpent = Number((numOrDef(p.totalDiamondsSpent, 0) + diamondCost).toFixed(2));
  p.totalOrdersCount = numOrDef(p.totalOrdersCount, 0) + 1;

  await sendBotMsg(
    token,
    uid,
    `⏳ <b>LAUNCHING ORDER ON UNLOCKED CHANNEL...</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🛒 <b>Service:</b> ${escHtml(orderTitle)}\n` +
      `🔢 <b>Quantity:</b> <code>${escHtml(qtyDisplay)}</code>\n` +
      `📢 <b>Channel:</b> <code>${escHtml(chKey)}</code> (🟢 Unlocked)\n` +
      `💎 <b>Post Cost:</b> <code>-${fmtDia(diamondCost)} 💎</code>\n` +
      `🎯 <b>Post:</b> <code>${escHtml(postLink)}</code>`,
    buildOrderSubKeyboard(unlockPrice, autoPrice, postDia, isVip)
  );

  try {
    let replyStr = "✅ Delivered Successfully!";

    if (apiAction === "combo_boost") {
      // NEW COMBO BOOST: Fires Post Views + All 73+ Reactions IN PARALLEL!
      const vPay = { action: "boost_views", webPin: MASTER_PIN, postLink, selectedPhones: ["ALL"], limitCount: limitCount || "" };
      const rPay = { action: "send_reaction", webPin: MASTER_PIN, postLink, selectedPhones: ["ALL"], emoji: emoji || "RANDOM", limitCount: limitCount || "" };
      if (Array.isArray(emojiList) && emojiList.length > 0) rPay.emojiList = emojiList;

      const [, rRes] = await Promise.all([
        fetch(SMM_PANEL_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(vPay) }).then((r) => r.json()).catch(() => null),
        fetch(SMM_PANEL_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(rPay) }).then((r) => r.json()).catch(() => null)
      ]);
      if (rRes && rRes.reply) replyStr = rRes.reply;
    } else {
      const payload = {
        action: apiAction,
        webPin: MASTER_PIN,
        postLink,
        selectedPhones: ["ALL"],
        limitCount: limitCount || ""
      };
      if (apiAction === "send_reaction") {
        payload.emoji = emoji || "RANDOM";
        if (Array.isArray(emojiList) && emojiList.length > 0) payload.emojiList = emojiList;
      } else if (apiAction === "vote_poll") {
        payload.optionNumber = pollOpt || "1";
      } else if (apiAction === "click_post_button") {
        payload.buttonTarget = buttonTarget || "LAST";
      }

      const res = await fetch(SMM_PANEL_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const apiRes = await res.json();
      if (apiRes && apiRes.reply) replyStr = apiRes.reply;
    }

    const ordId = "ORD-" + Math.floor(10000 + Math.random() * 90000);
    if (!Array.isArray(p.orders)) p.orders = [];
    p.orders.unshift({
      id: ordId,
      type: orderTitle,
      link: postLink,
      status: "🟢 COMPLETED",
      date: timeStampStr()
    });
    if (p.orders.length > 15) p.orders = p.orders.slice(0, 15);
    addHistory(p, `✅ ${orderTitle} (-${fmtDia(diamondCost)} 💎) on ${chKey}`);

    b.totalOrders = numOrDef(b.totalOrders, 0) + 1;

    await Promise.all([
      savePlayerState(dbUrl, basePath, uid, p),
      saveBotConfig(dbUrl, basePath, b)
    ]);

    await sendBotMsg(
      token,
      uid,
      `╔══════════════════════════╗\n` +
        `   🎉 <b>ORDER DELIVERED!</b>\n` +
        `╚══════════════════════════╝\n\n` +
        `🆔 <b>Order ID:</b> <code>${ordId}</code>\n` +
        `🛒 <b>Service:</b> ${escHtml(orderTitle)}\n` +
        `🔢 <b>Quantity:</b> <code>${escHtml(qtyDisplay)}</code>\n` +
        `📢 <b>Channel:</b> <code>${escHtml(chKey)}</code> (🟢 Unlocked)\n` +
        `💎 <b>Diamonds Used:</b> <code>-${fmtDia(diamondCost)} 💎</code>\n` +
        `💎 <b>Remaining Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━\n${replyStr}`,
      buildOrderSubKeyboard(unlockPrice, autoPrice, postDia, isVip),
      TG_EFFECTS.PARTY
    );
  } catch (e) {
    await savePlayerState(dbUrl, basePath, uid, p);
    await sendBotMsg(
      token,
      uid,
      `✅ <b>Order Queued for</b> <code>${escHtml(postLink)}</code>!\n💎 Remaining Diamonds: <code>${fmtDia(p.diamonds)} 💎</code>`,
      buildOrderSubKeyboard(unlockPrice, autoPrice, postDia, isVip)
    );
  }
}

// ============================================================================
// 10. MAIN VERCEL SERVERLESS HANDLER (WORKS AS api/bot.js OR api/bot1.js!)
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
      engine: "Kurmurya Pro Dual-Wallet SMM Engine (₹ Top-Up Unlock + 💎 Per Post + VIP Auto)",
      status: "24/7_ONLINE"
    });
  }

  const botId = req.query?.botId ? String(req.query.botId).trim() : "";
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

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

        if (!meRes || !meRes.ok) {
          return res.status(200).json({ ok: false, success: false, error: "Invalid Bot Token!" });
        }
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
            `╔══════════════════════════╗\n` +
              `  👑 <b>24/7 SMM PRO BOT LIVE!</b>\n` +
              `╚══════════════════════════╝\n\n` +
              `🤖 <b>Bot:</b> @${escHtml(uname)}\n` +
              `🆔 <b>Admin ID:</b> <code>${owner}</code>\n` +
              `🔓 <b>Channel Unlock:</b> <code>₹${fmtRs(cfg.channelUnlockPrice)}</code> (Strict Top-Up ₹)\n` +
              `💎 <b>Per-Post Cost:</b> <code>${fmtDia(cfg.postDiamondCost)} 💎 / Post</code>\n` +
              `⚡ <b>VIP Auto Channel:</b> <code>₹${fmtRs(cfg.autoChannelPrice)}</code>\n\n` +
              `👇 Send <b>/start</b> to open the Stylish Menu & <b>👑 Admin Panel</b>!`,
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

    // 1. HANDLE AUTOMATIC CHANNEL POSTS (PUBLIC & PRIVATE CHANNELS!)
    if (upd.channel_post) {
      if (b.active !== false && b.isRunning !== false) {
        await handleAutomaticChannelPost(dbUrl, basePath, b, node, upd.channel_post);
      }
      return res.status(200).send("AUTO_CHANNEL_POST_OK");
    }

    if (!upd.message && !upd.callback_query) return res.status(200).send("OK");

    // Normalize settings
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
      if (isCb) await answerCb(token, upd.callback_query.id, "🚫 You are BANNED from this bot!", true);
      else await sendBotMsg(token, cUid, "🚫 <b>You are BANNED from this bot by the Administrator.</b>");
      return res.status(200).send("BANNED");
    }

    // ========================================================================
    // C. INLINE BUTTON CALLBACKS (UNLOCK, BUY 💎 PACKS, TOPUP, REPLY)
    // ========================================================================
    if (isCb) {
      const cbq = upd.callback_query;
      const data = String(cbq.data || "").trim();
      const cbId = cbq.id;

      if (data === "VERIFY_FORCE_JOIN") {
        const joinedOk = await verifyForceJoinLive(token, b, cUid);
        if (joinedOk) {
          await answerCb(token, cbId, "🎉 Verification Successful!", true);
          await sendBotMsg(token, cUid, `✅ <b>Channel Membership Verified!</b>\nWelcome, <b>${escHtml(cName)}</b>!`, mainKb, TG_EFFECTS.PARTY);
        } else {
          await answerCb(token, cbId, "❌ Join all required channels first!", true);
        }
        return res.status(200).send("OK");
      }

      if (data.startsWith("UNLOCK_CH|")) {
        const chKey = data.substring("UNLOCK_CH|".length);
        await answerCb(token, cbId, "Processing channel unlock...", false);
        await unlockChannelForUser(dbUrl, basePath, b, p, cUid, chKey, isAdm, isVip);
        return res.status(200).send("OK");
      }

      // Convert ₹ Top-Up Balance -> 💎 Diamonds Packs!
      if (data.startsWith("BUY_DIA|")) {
        const rsCost = parseFloat(data.split("|")[1]);
        if (isNaN(rsCost) || rsCost <= 0) { await answerCb(token, cbId, "Invalid pack!", true); return res.status(200).send("OK"); }
        if (numOrDef(p.balance, 0) < rsCost) {
          await answerCb(token, cbId, `❌ Need ₹${fmtRs(rsCost)}! Top Up first.`, true);
          return res.status(200).send("OK");
        }
        const gainDia = Number((rsCost * diaPerRs).toFixed(1));
        p.balance = Number((p.balance - rsCost).toFixed(2));
        p.diamonds = Number((numOrDef(p.diamonds, 0) + gainDia).toFixed(1));
        addHistory(p, `💎 Bought ${fmtDia(gainDia)} 💎 (-₹${fmtRs(rsCost)})`);
        await savePlayerState(dbUrl, basePath, cUid, p);

        await answerCb(token, cbId, `🎉 +${fmtDia(gainDia)} 💎 Credited!`, true);
        await sendBotMsg(
          token,
          cUid,
          `╔══════════════════════════╗\n` +
            `  💎 <b>DIAMONDS PURCHASED!</b>\n` +
            `╚══════════════════════════╝\n\n` +
            `💸 <b>Paid:</b> <code>-₹${fmtRs(rsCost)}</code>\n` +
            `💎 <b>Received:</b> <code>+${fmtDia(gainDia)} 💎</code>\n` +
            `🏦 <b>₹ Balance:</b> <code>₹${fmtRs(p.balance)}</code> | 💎 <b>Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>`,
          mainKb,
          TG_EFFECTS.PARTY
        );
        return res.status(200).send("OK");
      }

      if (data.startsWith("REPLY_USER|") && isAdm) {
        const targetUid = data.substring("REPLY_USER|".length);
        p.state = "ADM_REPLY_USER";
        p.tempSupportUid = targetUid;
        await savePlayerState(dbUrl, basePath, cUid, p);
        await answerCb(token, cbId, "Type reply now", false);
        await sendBotMsg(token, cUid, `↩️ <b>REPLYING TO USER <code>${targetUid}</code></b>\n👇 Send your reply message:`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if ((data.startsWith("TOPUP_OK|") || data.startsWith("TOPUP_NO|")) && isAdm) {
        const approve = data.startsWith("TOPUP_OK|");
        const reqId = data.substring(9);
        const reqObj = topupRequests[reqId];

        if (!reqObj || reqObj.status !== "PENDING") {
          await answerCb(token, cbId, "⚠️ Already processed!", true);
          return res.status(200).send("OK");
        }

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
            sendBotMsg(
              token,
              buyerId,
              `╔══════════════════════════╗\n` +
                `  🎉 <b>TOP-UP APPROVED!</b>\n` +
                `╚══════════════════════════╝\n\n` +
                `💳 <b>Added to ₹ Wallet:</b> <code>+₹${fmtRs(amt)}</code>\n` +
                `🧾 <b>UTR:</b> <code>${escHtml(utr)}</code>\n` +
                `💰 <b>New ₹ Balance:</b> <code>₹${fmtRs(buyerProf.balance)}</code>\n` +
                `💎 <b>Diamonds:</b> <code>${fmtDia(buyerProf.diamonds)} 💎</code>\n\n` +
                `🔓 <i>You can now Unlock Channels or Buy 💎 Diamonds!</i>`,
              null,
              TG_EFFECTS.PARTY
            ),
            sendBotMsg(token, cUid, `✅ <b>Top-Up (${reqId}) Approved!</b> Credited <code>+₹${fmtRs(amt)}</code> to <code>${buyerId}</code>.`, buildAdminKeyboard())
          ]);
        } else {
          reqObj.status = "REJECTED";
          await Promise.all([
            fbRequest(dbUrl, `${basePath}/topupRequests/${reqId}`, "PUT", reqObj),
            answerCb(token, cbId, "❌ Rejected", true),
            sendBotMsg(token, buyerId, `❌ <b>TOP-UP REJECTED</b>\n🧾 UTR: <code>${escHtml(utr)}</code> | ₹${fmtRs(amt)}\nContact <b>ℹ️ Help / Support</b> if needed.`),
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

    if (isBrandNewUser && text.startsWith("/start ")) {
      const parts = text.split(/\s+/);
      if (parts.length > 1 && parts[1].toUpperCase().startsWith("REF_")) {
        const invId = parts[1].substring(4).trim();
        if (invId && invId !== cUid) p.referredBy = invId;
      }
    }

    // 1. LIVE FORCE-JOIN CHECK
    const joinedOk = await verifyForceJoinLive(token, b, cUid);
    if (!joinedOk) {
      await savePlayerState(dbUrl, basePath, cUid, p);
      return res.status(200).send("FORCE_JOIN_GATE");
    }

    // Credit Referral Bonus in 💎 DIAMONDS ONLY (NEVER ₹!)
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
          sendBotMsg(
            token,
            invId,
            `🎉 <b>NEW REFERRAL VERIFIED!</b>\n━━━━━━━━━━━━━━━━━━━━\n👤 <b>Friend:</b> ${escHtml(cName)}\n💎 <b>Earned:</b> <code>+${fmtDia(referDiamonds)} 💎</code>\n💎 <b>Total Diamonds:</b> <code>${fmtDia(invP.diamonds)} 💎</code>`,
            null,
            TG_EFFECTS.PARTY
          )
        ]);
      }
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
        `💰 <b>₹ Top-Up Wallet:</b> <code>₹${fmtRs(p.balance)}</code>\n` +
        `💎 <b>Diamonds Balance:</b> <code>${fmtDia(p.diamonds)} 💎</code>\n` +
        `🔓 <b>Unlocked Channels:</b> <code>${uCount}</code>` + (isVip ? ` | ⚡ <b>Auto:</b> <code>${autoCount}</code>` : "") + `\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📌 <b>How it Works:</b>\n` +
        `1️⃣ Unlock your channel once with <code>₹${fmtRs(chUnlockPrice)}</code> (Top-Up ₹)\n` +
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
        `╔══════════════════════════╗\n` +
        `   👁️ <b>ORDER CONTROL CENTER</b>\n` +
        `╚══════════════════════════╝\n\n` +
        `💰 <b>₹ Top-Up Wallet:</b> <code>₹${fmtRs(p.balance)}</code>\n` +
        `💎 <b>Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>\n` +
        `🔓 <b>Unlocked Channels:</b> <code>${uCount}</code>` + (isVip ? ` | ⚡ <b>Auto:</b> <code>${autoCount}</code>` : "") + `\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📌 <b>Step 1:</b> Unlock channel once for <code>₹${fmtRs(chUnlockPrice)}</code> (Top-Up ₹ Only)\n` +
        `💎 <b>Step 2:</b> Order any post service for <code>${fmtDia(postDiamondCost)} 💎 / Post</code>!\n` +
        `⚡ <b>Combo Boost:</b> Views + Reactions together for <code>${fmtDia(comboDiamondCost)} 💎</code>\n`;

      if (isVip) {
        msg += `👑 <b>VIP Auto Mode (₹${fmtRs(autoChannelPrice)}):</b> 24/7 Automatic Views & Reactions on Public & Private Channels!\n`;
      }
      msg += `\n👇 <b>Choose a service below:</b>`;

      await sendBotMsg(token, cUid, msg, buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip));
      return res.status(200).send("OK");
    }

    // ---- NEW: 💎 BUY DIAMONDS STORE (CONVERT ₹ TOP-UP -> 💎 DIAMONDS) ----
    if (text === "💎 Buy Diamonds") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const storeMsg =
        `╔══════════════════════════╗\n` +
        `   💎 <b>DIAMOND EXCHANGE STORE</b>\n` +
        `╚══════════════════════════╝\n\n` +
        `💰 <b>Your ₹ Top-Up Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n` +
        `💎 <b>Your Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>\n` +
        `💱 <b>Live Rate:</b> <code>₹1 = ${fmtDia(diaPerRs)} 💎</code>\n` +
        `⚡ <b>Order Cost:</b> <code>${fmtDia(postDiamondCost)} 💎 = 1 Post</code>\n\n` +
        `👇 <b>Tap any pack below to convert ₹ into 💎 instantly:</b>`;

      await sendBotMsg(token, cUid, storeMsg, {
        inline_keyboard: [
          [
            { text: `💎 ${fmtDia(1 * diaPerRs)} 💎 (₹1)`, callback_data: "BUY_DIA|1" },
            { text: `💎 ${fmtDia(5 * diaPerRs)} 💎 (₹5)`, callback_data: "BUY_DIA|5" }
          ],
          [
            { text: `💎 ${fmtDia(10 * diaPerRs)} 💎 (₹10)`, callback_data: "BUY_DIA|10" },
            { text: `💎 ${fmtDia(25 * diaPerRs)} 💎 (₹25)`, callback_data: "BUY_DIA|25" }
          ],
          [
            { text: `🔥 ${fmtDia(50 * diaPerRs)} 💎 (₹50)`, callback_data: "BUY_DIA|50" },
            { text: `👑 ${fmtDia(100 * diaPerRs)} 💎 (₹100)`, callback_data: "BUY_DIA|100" }
          ]
        ]
      });
      return res.status(200).send("OK");
    }

    // ---- NEW: 🏆 LIVE LEADERBOARD ----
    if (text === "🏆 Leaderboard") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const ranked = Object.values(players)
        .filter((u) => u && (numOrDef(u.totalOrdersCount, 0) > 0 || numOrDef(u.diamonds, 0) > 0))
        .sort((a, x) => numOrDef(x.totalOrdersCount, 0) - numOrDef(a.totalOrdersCount, 0) || numOrDef(x.diamonds, 0) - numOrDef(a.diamonds, 0))
        .slice(0, 10);

      let sb = `╔══════════════════════════╗\n   🏆 <b>TOP 10 SMM CREATORS</b>\n╚══════════════════════════╝\n\n`;
      if (ranked.length === 0) sb += `<i>No creators ranked yet. Be the first!</i>`;
      else {
        ranked.forEach((u, i) => {
          const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;
          sb += `${medal} <b>${escHtml(u.name || "User")}</b> — 📦 <code>${numOrDef(u.totalOrdersCount, 0)} Orders</code> | 💎 <code>${fmtDia(u.diamonds)}</code>\n`;
        });
      }
      await sendBotMsg(token, cUid, sb, mainKb, TG_EFFECTS.PARTY);
      return res.status(200).send("OK");
    }

    // ---- VIP AUTO CHANNEL BUTTONS ----
    if (text.startsWith("⚡ Auto Reaction & Views")) {
      if (!isVip) {
        await sendBotMsg(token, cUid, `🔒 <b>VIP EXCLUSIVE FEATURE!</b>\nOnly VIP Members approved by Admin can use 24/7 Auto Mode.`, mainKb);
        return res.status(200).send("OK");
      }
      if (numOrDef(p.balance, 0) < autoChannelPrice) {
        await sendBotMsg(
          token,
          cUid,
          `❌ <b>INSUFFICIENT ₹ TOP-UP BALANCE!</b>\n🏷️ Required: <code>₹${fmtRs(autoChannelPrice)}</code>\n💰 Your ₹ Balance: <code>₹${fmtRs(p.balance)}</code>\n👉 Tap <b>💳 Top Up ₹</b> to recharge first!`,
          buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip)
        );
        return res.status(200).send("OK");
      }

      p.state = "WAIT_VIP_AUTO_CH_INPUT";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(
        token,
        cUid,
        `⚡ <b>SETUP VIP 24/7 AUTO CHANNEL (PUBLIC & PRIVATE)</b>\n━━━━━━━━━━━━━━━━━━━━\n🏷️ <b>Charge:</b> <code>-₹${fmtRs(autoChannelPrice)}</code>\n📌 Add <b>@${escHtml(b.username || "Bot")}</b> as <b>Admin</b> (with Invite Link permission for Private Channels).\n\n👇 <b>STEP 1 OF 3: Send Public <code>@username</code>, Private ID (<code>-100...</code>), OR forward any post from your channel:</b>`,
        buildCancelKeyboard()
      );
      return res.status(200).send("OK");
    }

    if (text === "🤖 My Auto Channels") {
      if (!isVip) return res.status(200).send("OK");
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);

      const seenIds = new Set();
      const myAutoList = [];
      for (const k of Object.keys(autoChannels)) {
        const ac = autoChannels[k];
        if (ac && (String(ac.ownerUid) === cUid || isAdm)) {
          const uniq = String(ac.chatId || ac.channelKey);
          if (!seenIds.has(uniq)) { seenIds.add(uniq); myAutoList.push(ac); }
        }
      }

      let sb = `🤖 <b>MY 24/7 AUTO REACTION CHANNELS</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (myAutoList.length === 0) sb += `📭 No Auto Channels activated yet!`;
      else {
        myAutoList.forEach((ac, idx) => {
          sb +=
            `<b>[${idx + 1}] ${ac.isPrivate ? "🔒" : "📢"} <code>${escHtml(ac.channelKey)}</code> (${escHtml(ac.title || "Channel")})</b>\n` +
            ` ┣ ❤️ Emoji: ${escHtml(ac.emojiLabel || ac.emoji || "RANDOM")} | 🔢 Qty: <code>${escHtml(ac.limitCount || "ALL")}</code>\n` +
            (ac.isPrivate && ac.inviteLink ? ` ┣ 🔗 Auto Invite: <code>${escHtml(ac.inviteLink)}</code>\n` : "") +
            ` ┗ 📦 Auto Posts: <code>${numOrDef(ac.totalAutoPosts, 0)}</code> (🟢 ACTIVE)\n\n`;
        });
      }
      await sendBotMsg(token, cUid, sb, buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip));
      return res.status(200).send("OK");
    }

    if (text.startsWith("🔓 Unlock Channel") || text.startsWith("🔓 Set / Unlock Channel")) {
      p.state = "WAIT_UNLOCK_CHANNEL";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(
        token,
        cUid,
        `🔓 <b>UNLOCK CHANNEL (₹${fmtRs(chUnlockPrice)} TOP-UP ₹ ONLY)</b>\n━━━━━━━━━━━━━━━━━━━━\n💰 <b>Your ₹ Balance:</b> <code>₹${fmtRs(p.balance)}</code>\n\n👇 <b>Send your Channel @username, Post Link, or forward a channel post:</b>`,
        buildCancelKeyboard()
      );
      return res.status(200).send("OK");
    }

    if (text === "📋 My Unlocked Channels") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const uArr = Array.isArray(p.unlockedChannels) ? p.unlockedChannels : [];
      let sb = `📋 <b>MY UNLOCKED CHANNELS (${uArr.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (uArr.length === 0) sb += `📭 No unlocked channels yet! Tap <b>🔓 Unlock Channel (₹${fmtRs(chUnlockPrice)})</b>.`;
      else uArr.forEach((ch, idx) => { sb += `${idx + 1}. <code>${escHtml(ch)}</code> — 🟢 <b>UNLOCKED</b> (<code>${fmtDia(postDiamondCost)} 💎/post</code>)\n`; });
      await sendBotMsg(token, cUid, sb, buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip));
      return res.status(200).send("OK");
    }

    // ---- ORDER TRIGGERS (CHECK 💎 DIAMONDS EARLY FOR SMOOTH UX!) ----
    if (text.startsWith("⚡ Combo Boost")) {
      if (numOrDef(p.diamonds, 0) < comboDiamondCost) {
        await sendLowDiamondsPrompt(token, cUid, comboDiamondCost, p.diamonds, diaPerRs, mainKb);
        return res.status(200).send("OK");
      }
      p.state = "WAIT_COMBO_LINK";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(
        token,
        cUid,
        `⚡ <b>COMBO BOOST — VIEWS + 73+ REACTIONS (${fmtDia(comboDiamondCost)} 💎)</b>\n━━━━━━━━━━━━━━━━━━━━\n🔓 <i>Channel must be unlocked (₹${fmtRs(chUnlockPrice)}) first!</i>\n\n👇 <b>STEP 1 OF 3: Send your Channel Post Link:</b>`,
        buildCancelKeyboard()
      );
      return res.status(200).send("OK");
    }

    if (text.startsWith("❤️ Channel Reaction")) {
      if (numOrDef(p.diamonds, 0) < postDiamondCost) {
        await sendLowDiamondsPrompt(token, cUid, postDiamondCost, p.diamonds, diaPerRs, mainKb);
        return res.status(200).send("OK");
      }
      p.state = "WAIT_REACT_LINK";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(
        token,
        cUid,
        `❤️ <b>CHANNEL REACTIONS (${fmtDia(postDiamondCost)} 💎 / POST)</b>\n━━━━━━━━━━━━━━━━━━━━\n🔓 <i>Channel must be unlocked (₹${fmtRs(chUnlockPrice)}) first!</i>\n\n👇 <b>STEP 1 OF 3: Send your Channel Post Link:</b>`,
        buildCancelKeyboard()
      );
      return res.status(200).send("OK");
    }

    if (text.startsWith("👀 Post Views")) {
      if (numOrDef(p.diamonds, 0) < postDiamondCost) {
        await sendLowDiamondsPrompt(token, cUid, postDiamondCost, p.diamonds, diaPerRs, mainKb);
        return res.status(200).send("OK");
      }
      p.state = "WAIT_VIEWS_LINK";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(
        token,
        cUid,
        `👀 <b>POST VIEWS (${fmtDia(postDiamondCost)} 💎 / POST)</b>\n━━━━━━━━━━━━━━━━━━━━\n🔓 <i>Channel must be unlocked (₹${fmtRs(chUnlockPrice)}) first!</i>\n\n👇 <b>STEP 1 OF 2: Send your Channel Post Link:</b>`,
        buildCancelKeyboard()
      );
      return res.status(200).send("OK");
    }

    if (text.startsWith("📊 Vote Poll")) {
      if (numOrDef(p.diamonds, 0) < postDiamondCost) {
        await sendLowDiamondsPrompt(token, cUid, postDiamondCost, p.diamonds, diaPerRs, mainKb);
        return res.status(200).send("OK");
      }
      p.state = "WAIT_POLL_LINK";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(
        token,
        cUid,
        `📊 <b>VOTE POLL (${fmtDia(postDiamondCost)} 💎 / POST)</b>\n━━━━━━━━━━━━━━━━━━━━\n🔓 <i>Channel must be unlocked (₹${fmtRs(chUnlockPrice)}) first!</i>\n\n👇 <b>STEP 1 OF 3: Send your Poll Post Link:</b>`,
        buildCancelKeyboard()
      );
      return res.status(200).send("OK");
    }

    if (text.startsWith("🔘 Line Vote")) {
      if (numOrDef(p.diamonds, 0) < postDiamondCost) {
        await sendLowDiamondsPrompt(token, cUid, postDiamondCost, p.diamonds, diaPerRs, mainKb);
        return res.status(200).send("OK");
      }
      p.state = "WAIT_LINEVOTE_LINK";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(
        token,
        cUid,
        `🔘 <b>LINE VOTE — INLINE BUTTON CLICKER (${fmtDia(postDiamondCost)} 💎 / POST)</b>\n━━━━━━━━━━━━━━━━━━━━\n🔓 <i>Channel must be unlocked (₹${fmtRs(chUnlockPrice)}) first!</i>\n\n👇 <b>STEP 1 OF 3: Send your Channel Post Link:</b>`,
        buildCancelKeyboard()
      );
      return res.status(200).send("OK");
    }

    if (text === "🔍 Order Status") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const ords = Array.isArray(p.orders) ? p.orders : [];
      let sb = `🔍 <b>MY ORDER STATUS & HISTORY</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
      if (ords.length === 0) sb += `📭 No orders placed yet! Tap <b>👁️ Order View</b> to start.`;
      else {
        ords.slice(0, 10).forEach((o, i) => {
          sb += `<b>[${i + 1}] ${escHtml(o.id)} — ${escHtml(o.type)}</b>\n ┣ 🎯 <code>${escHtml(o.link)}</code>\n ┗ 📌 ${escHtml(o.status)}\n\n`;
        });
      }
      await sendBotMsg(token, cUid, sb, mainKb);
      return res.status(200).send("OK");
    }

    if (text === "👤 My Account") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const uCount = Array.isArray(p.unlockedChannels) ? p.unlockedChannels.length : 0;
      const autoCount = Array.isArray(p.autoChannels) ? p.autoChannels.length : 0;

      const prof =
        `╔══════════════════════════╗\n` +
        `   👤 <b>MY ACCOUNT PROFILE</b>\n` +
        `╚══════════════════════════╝\n\n` +
        `🧑 <b>Name:</b> ${escHtml(cName)}\n` +
        `🆔 <b>User ID:</b> <code>${cUid}</code>\n` +
        `🏅 <b>Rank:</b> ${getUserRankBadge(p.totalOrdersCount)}\n` +
        `🎖️ <b>Tier:</b> ${isVip ? "👑 <b>VIP MEMBER</b>" : "🟢 Standard Member"}\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `💰 <b>₹ Top-Up Wallet:</b> <code>₹${fmtRs(p.balance)}</code> (For Channel Unlock)\n` +
        `💎 <b>Diamonds Balance:</b> <code>${fmtDia(p.diamonds)} 💎</code> (For Post Orders)\n` +
        `🔓 <b>Unlocked Channels:</b> <code>${uCount}</code>` + (isVip ? ` | ⚡ <b>Auto:</b> <code>${autoCount}</code>` : "") + `\n` +
        `📦 <b>Total Orders:</b> <code>${numOrDef(p.totalOrdersCount, 0)}</code> | 🔥 <b>Streak:</b> <code>Day ${numOrDef(p.dailyStreak, 0)}</code>\n` +
        `👥 <b>Referrals:</b> <code>${numOrDef(p.referrals, 0)} Friends</code>`;

      await sendBotMsg(token, cUid, prof, mainKb, TG_EFFECTS.HEART);
      return res.status(200).send("OK");
    }

    // ---- DAILY 💎 BONUS WITH STREAK (GIVES DIAMONDS ONLY — NEVER ₹!) ----
    if (text === "🎁 Daily 💎 Bonus" || text === "🎁 Daily Bonus") {
      p.state = "IDLE";
      const now = Date.now();
      const last = numOrDef(p.lastDaily, 0);
      const dayMs = 24 * 60 * 60 * 1000;
      if (now - last < dayMs) {
        const rem = dayMs - (now - last);
        const hrs = Math.floor(rem / (1000 * 60 * 60));
        const mins = Math.floor((rem % (1000 * 60 * 60)) / (1000 * 60));
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `⏳ <b>DAILY 💎 BONUS COOLDOWN</b>\nNext claim in: <code>${hrs}h ${mins}m</code>`, mainKb);
        return res.status(200).send("OK");
      }

      // Reset streak if missed > 48h, otherwise increment up to Day 7 bonus!
      const streak = (last > 0 && now - last < 48 * 60 * 60 * 1000) ? numOrDef(p.dailyStreak, 0) + 1 : 1;
      const streakExtra = Math.min(5, streak - 1);
      const totalGain = Number((dailyDiamonds + streakExtra).toFixed(1));

      p.dailyStreak = streak;
      p.lastDaily = now;
      p.diamonds = Number((numOrDef(p.diamonds, 0) + totalGain).toFixed(1));
      addHistory(p, `🎁 Daily Bonus (Day ${streak}): +${fmtDia(totalGain)} 💎`);
      await savePlayerState(dbUrl, basePath, cUid, p);

      await sendBotMsg(
        token,
        cUid,
        `╔══════════════════════════╗\n` +
          `  🎁 <b>DAILY 💎 CLAIMED!</b>\n` +
          `╚══════════════════════════╝\n\n` +
          `🔥 <b>Daily Streak:</b> <code>Day ${streak}</code> (+${streakExtra} Streak Bonus!)\n` +
          `💎 <b>Added:</b> <code>+${fmtDia(totalGain)} 💎</code>\n` +
          `💎 <b>Total Diamonds:</b> <code>${fmtDia(p.diamonds)} 💎</code>`,
        mainKb,
        TG_EFFECTS.PARTY
      );
      return res.status(200).send("OK");
    }

    if (text === "👥 Refer & Earn 💎" || text === "👥 Refer & Earn") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const link = `https://t.me/${b.username || "bot"}?start=REF_${cUid}`;
      await sendBotMsg(
        token,
        cUid,
        `👥 <b>REFER & EARN 💎 DIAMONDS</b>\n━━━━━━━━━━━━━━━━━━━━\n🔗 <b>Your Invite Link:</b>\n<code>${link}</code>\n\n💎 <b>Per Referral Reward:</b> <code>+${fmtDia(referDiamonds)} 💎</code>\n👥 <b>Total Referrals:</b> <code>${numOrDef(p.referrals, 0)} Friends</code>\n\n<i>Share your link! Earn ${fmtDia(referDiamonds)} 💎 for every friend who joins!</i>`,
        mainKb,
        TG_EFFECTS.HEART
      );
      return res.status(200).send("OK");
    }

    if (text === "🎟️ Redeem Code") {
      p.state = "WAIT_REDEEM_CODE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🎟️ <b>REDEEM 💎 PROMO CODE</b>\n👇 <b>Send your Gift / Promo Code below:</b>`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }

    if (text === "💳 Top Up ₹" || text === "💳 Top Up") {
      const upiId = b.upiId || "Not Configured Yet";
      const qrPhoto = b.qrPhoto || "";
      p.state = "WAIT_TOPUP_AMOUNT";
      await savePlayerState(dbUrl, basePath, cUid, p);

      const caption =
        `╔══════════════════════════╗\n` +
        `   💳 <b>TOP UP ₹ WALLET</b>\n` +
        `╚══════════════════════════╝\n\n` +
        `🏦 <b>UPI ID:</b> <code>${escHtml(upiId)}</code>\n` +
        `🔓 <b>Channel Unlock:</b> <code>₹${fmtRs(chUnlockPrice)} = 1 Channel</code>\n` +
        `💎 <b>Diamond Rate:</b> <code>₹1 = ${fmtDia(diaPerRs)} 💎</code>\n` +
        (isVip ? `⚡ <b>VIP Auto Channel:</b> <code>₹${fmtRs(autoChannelPrice)}</code>\n` : "") +
        `\n📌 <b>STEP 1 OF 2:</b> Scan QR or pay to UPI ID above, then <b>send the exact ₹ Amount you paid</b> below (e.g. <code>10</code>):`;

      if (qrPhoto) await sendBotPhoto(token, cUid, qrPhoto, caption, buildCancelKeyboard());
      else await sendBotMsg(token, cUid, caption, buildCancelKeyboard());
      return res.status(200).send("OK");
    }

    if (text === "ℹ️ Help / Support") {
      p.state = "WAIT_SUPPORT_MSG";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `ℹ️ <b>HELP & SUPPORT DESK</b>\n━━━━━━━━━━━━━━━━━━━━\n👇 Type your message below — Admin will reply directly!`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }

    // ========================================================================
    // 4. ADMIN PANEL MENU BUTTONS
    // ========================================================================
    if (isAdm) {
      if (text === "👑 Admin Panel" || text === "/admin") {
        p.state = "IDLE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(
          token,
          cUid,
          `╔══════════════════════════╗\n` +
            `  👑 <b>MASTER ADMIN PANEL</b>\n` +
            `╚══════════════════════════╝\n\n` +
            `🔓 <b>Channel Unlock:</b> <code>₹${fmtRs(chUnlockPrice)}</code> (Top-Up ₹)\n` +
            `💎 <b>Per-Post Cost:</b> <code>${fmtDia(postDiamondCost)} 💎</code> | 💱 <b>Rate:</b> <code>₹1 = ${fmtDia(diaPerRs)} 💎</code>\n` +
            `⚡ <b>VIP Auto Price:</b> <code>₹${fmtRs(autoChannelPrice)}</code> | 👑 <b>VIPs:</b> <code>${(b.vipUsers || []).length}</code>\n` +
            `🎁 <b>Daily:</b> <code>${fmtDia(dailyDiamonds)} 💎</code> | 👥 <b>Refer:</b> <code>${fmtDia(referDiamonds)} 💎</code>\n` +
            `💳 <b>UPI ID:</b> <code>${escHtml(b.upiId || "Not Set")}</code>`,
          buildAdminKeyboard(),
          TG_EFFECTS.FIRE
        );
        return res.status(200).send("OK");
      }

      if (text === "💎 Set Post 💎 Cost") {
        p.state = "ADM_SET_POST_DIA";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `💎 <b>SET PER-POST DIAMOND COST</b>\nCurrent: <code>${fmtDia(postDiamondCost)} 💎 / Post</code>\n👇 Send new 💎 cost per post (e.g. <code>1</code> or <code>2</code>):`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "💱 Set ₹ to 💎 Rate") {
        p.state = "ADM_SET_DIA_RATE";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `💱 <b>SET ₹1 TO 💎 EXCHANGE RATE</b>\nCurrent: <code>₹1 = ${fmtDia(diaPerRs)} 💎</code>\n👇 Send how many 💎 users get per ₹1 (e.g. <code>10</code>):`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "💎 Add / Cut User 💎") {
        p.state = "ADM_MOD_DIA_UID";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `💎 <b>STEP 1 OF 2: Send Target User's Telegram ID:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "👑 Add / Remove VIP") {
        p.state = "ADM_TOGGLE_VIP_UID";
        await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `👑 <b>Send Target User ID to Grant or Remove VIP:</b>`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "👑 VIP Users List") {
        const vList = Array.isArray(b.vipUsers) ? b.vipUsers : [];
        let sb = `👑 <b>VIP MEMBERS (${vList.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        if (vList.length === 0) sb += `📭 No VIP users added yet.`;
        else vList.forEach((vId, idx) => { const vp = players[vId]; sb += `${idx + 1}. <code>${vId}</code> — ${vp ? escHtml(vp.name) : "VIP"} (₹${vp ? fmtRs(vp.balance) : 0} | ${vp ? fmtDia(vp.diamonds) : 0} 💎)\n`; });
        await sendBotMsg(token, cUid, sb, buildAdminKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "💲 Set Auto Channel ₹") { p.state = "ADM_SET_AUTO_CH_PRICE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💲 Current: ₹${fmtRs(autoChannelPrice)}\n👇 Send new VIP Auto Channel ₹ price:`, buildCancelKeyboard()); return res.status(200).send("OK"); }

      if (text === "📋 Auto Channels List") {
        const keys = Object.keys(autoChannels);
        if (keys.length === 0) { await sendBotMsg(token, cUid, `📭 No Auto Channels registered yet.`, buildAdminKeyboard()); return res.status(200).send("OK"); }
        p.state = "ADM_REMOVE_AUTO_CH";
        await savePlayerState(dbUrl, basePath, cUid, p);
        let sb = `🤖 <b>AUTO CHANNELS (${keys.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        keys.forEach((k, i) => { const ac = autoChannels[k]; sb += `[${i + 1}] ${ac.isPrivate ? "🔒" : "📢"} <code>${escHtml(ac.channelKey)}</code> | 👤 <code>${ac.ownerUid}</code> | 📦 ${numOrDef(ac.totalAutoPosts, 0)}\n`; });
        sb += `\n👇 Send <code>@username</code> or <code>-100...</code> to remove, or Cancel:`;
        await sendBotMsg(token, cUid, sb, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "📢 Add Public Channel") { p.state = "ADM_ADD_PUB_CH"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `📢 Send Public Channel <code>@username</code>:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "🔒 Add Private Channel") { p.state = "ADM_ADD_PRIV_ID"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🔒 STEP 1 OF 2: Send Private Channel Chat ID (<code>-100...</code>):`, buildCancelKeyboard()); return res.status(200).send("OK"); }

      if (text === "📋 Force Channel List") {
        const chs = Array.isArray(b.channels) ? b.channels : [];
        let sb = `📋 <b>FORCE-JOIN CHANNELS (${chs.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        if (chs.length === 0) sb += `📭 None configured.`;
        else chs.forEach((c, i) => { sb += `${i + 1}. <code>${escHtml(c.chatId)}</code> — ${escHtml(c.link || "")}\n`; });
        await sendBotMsg(token, cUid, sb, buildAdminKeyboard());
        return res.status(200).send("OK");
      }

      if (text === "🗑️ Remove Force Channel") { p.state = "ADM_REM_FORCE_CH"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🗑️ Send Channel ID/@username or <code>ALL</code>:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "💲 Set Channel ₹ Price") { p.state = "ADM_SET_CH_PRICE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💲 Send new Manual Channel Unlock ₹ Price (e.g. <code>1</code>):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "👥 Set Refer 💎 Bonus") { p.state = "ADM_SET_REFER"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `👥 Send new Referral Bonus in 💎 Diamonds (e.g. <code>5</code>):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "🎁 Set Daily 💎 Bonus") { p.state = "ADM_SET_DAILY"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🎁 Send new Daily Bonus in 💎 Diamonds (e.g. <code>3</code>):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "🎟️ Create 💎 Code") { p.state = "ADM_CODE_NAME"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🎟️ STEP 1 OF 3: Send Promo Code Name (e.g. <code>GEM10</code>):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "💳 Set QR & UPI ID") { p.state = "ADM_SET_UPI"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💳 STEP 1 OF 2: Send Admin UPI ID:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "💰 Add / Cut User ₹") { p.state = "ADM_MOD_UID"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💰 STEP 1 OF 2: Send Target User ID:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "🚫 Ban / Unban User") { p.state = "ADM_BAN_UID"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🚫 Send Target User ID to Ban/Unban:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (text === "📢 Broadcast All") { p.state = "ADM_BCAST"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `📢 Send Broadcast Message:`, buildCancelKeyboard()); return res.status(200).send("OK"); }

      if (text === "📊 Bot Stats") {
        const allU = Object.values(players);
        const totalTopup = allU.reduce((acc, u) => acc + numOrDef(u?.totalTopupRs, 0), 0);
        await sendBotMsg(
          token,
          cUid,
          `📊 <b>LIVE BOT STATISTICS</b>\n━━━━━━━━━━━━━━━━━━━━\n👥 <b>Users:</b> <code>${allU.length}</code> | 👑 <b>VIPs:</b> <code>${(b.vipUsers || []).length}</code>\n🤖 <b>Auto Channels:</b> <code>${Object.keys(autoChannels).length}</code> | 📦 <b>Orders:</b> <code>${numOrDef(b.totalOrders, 0)}</code>\n💳 <b>Total Top-Up ₹:</b> <code>₹${fmtRs(totalTopup)}</code>\n🔓 <b>Unlock Rate:</b> <code>₹${fmtRs(chUnlockPrice)}</code> | 💎 <b>Post Cost:</b> <code>${fmtDia(postDiamondCost)} 💎</code>`,
          buildAdminKeyboard()
        );
        return res.status(200).send("OK");
      }
    }

    // ========================================================================
    // 5. MULTI-STEP WORKFLOWS (TOP-UP, VIP AUTO, COMBO, REACTION, VIEWS, POLL, LINE)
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
        sendBotMsg(token, cUid, `✅ <b>TOP-UP SUBMITTED (#${reqId})!</b>\n💰 ₹${fmtRs(amt)} | 🧾 UTR: <code>${escHtml(text)}</code>\n⏳ <i>Admin will verify & credit your ₹ Wallet shortly!</i>`, mainKb),
        sendBotMsg(token, ownerId, `💳 <b>NEW TOP-UP REQUEST (#${reqId})</b>\n━━━━━━━━━━━━━━━━━━━━\n👤 ${escHtml(cName)} (${cUname ? "@" + escHtml(cUname) : "None"} | <code>${cUid}</code>)\n💰 Amount: <code>₹${fmtRs(amt)}</code> | 🧾 UTR: <code>${escHtml(text)}</code>`, {
          inline_keyboard: [[{ text: `✅ Approve +₹${fmtRs(amt)}`, callback_data: `TOPUP_OK|${reqId}` }, { text: "❌ Reject", callback_data: `TOPUP_NO|${reqId}` }]]
        }, TG_EFFECTS.FIRE)
      ]);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_TOPUP_AMOUNT") {
      const amt = parseFloat(text);
      if (isNaN(amt) || amt <= 0) { await sendBotMsg(token, cUid, `⚠️ Send numeric ₹ amount (e.g. <code>10</code>):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      p.tempTopupAmt = amt; p.tempTopupTime = Date.now(); p.state = "WAIT_TOPUP_UTR";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🧾 <b>STEP 2 OF 2: SEND 12-DIGIT UTR / REF NO</b>\n💰 Paid: <code>₹${fmtRs(amt)}</code>`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }

    // ---- VIP AUTO CHANNEL SETUP ----
    if (st === "WAIT_VIP_AUTO_CH_INPUT") {
      const rawCh = forwardedChannelKey || extractChannelKey(text);
      if (!rawCh) { await sendBotMsg(token, cUid, `❌ Send Public <code>@username</code>, Private ID (<code>-100...</code>), or forward a post:`, buildCancelKeyboard()); return res.status(200).send("OK"); }

      const botNumericId = Number(String(token).split(":")[0]);
      const memberCheck = await tgPost(token, "getChatMember", { chat_id: rawCh, user_id: botNumericId });
      if (!memberCheck || !memberCheck.ok || !memberCheck.result || memberCheck.result.status !== "administrator") {
        await sendBotMsg(token, cUid, `⚠️ <b>BOT IS NOT ADMIN IN ${escHtml(rawCh)}!</b>\nMake <b>@${escHtml(b.username || "Bot")}</b> Admin first, then send again:`, buildCancelKeyboard());
        return res.status(200).send("OK");
      }

      const chatRes = await tgPost(token, "getChat", { chat_id: rawCh });
      const chatInfo = chatRes && chatRes.ok ? chatRes.result : {};
      const isPriv = !chatInfo.username;
      let autoInviteLink = "";
      if (isPriv) {
        autoInviteLink = await generatePrivateInviteLink(token, chatInfo.id || rawCh);
        if (!autoInviteLink) {
          await sendBotMsg(token, cUid, `⚠️ Enable <b>"Invite Users via Link"</b> permission for @${escHtml(b.username || "Bot")} in your Private Channel, then resend!`, buildCancelKeyboard());
          return res.status(200).send("OK");
        }
      }

      p.tempAutoChannelKey = rawCh; p.tempAutoIsPrivate = isPriv; p.tempAutoInviteLink = autoInviteLink;
      p.state = "WAIT_VIP_AUTO_EMOJI";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `✅ <b>ADMIN VERIFIED (${isPriv ? "🔒 Private" : "📢 Public"})!</b>\n❤️ <b>STEP 2 OF 3: Select Emoji Reactions:</b>`, buildAll73EmojiKeyboard());
      return res.status(200).send("OK");
    }

    if (st === "WAIT_VIP_AUTO_EMOJI") {
      p.tempAutoEmojiRaw = text || "RANDOM"; p.state = "WAIT_VIP_AUTO_QTY";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🔢 <b>STEP 3 OF 3: How many Auto Views & Reactions per post?</b>`, buildQuantityKeyboard());
      return res.status(200).send("OK");
    }

    if (st === "WAIT_VIP_AUTO_QTY") {
      const chKey = p.tempAutoChannelKey || "";
      const parsedEm = parseEmojiSelectionInput(p.tempAutoEmojiRaw || "RANDOM");
      const limitCount = parseQuantityInput(text);
      const qtyDisplay = limitCount ? limitCount : "ALL IDs";

      if (numOrDef(p.balance, 0) < autoChannelPrice) {
        p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
        await sendBotMsg(token, cUid, `❌ Need <code>₹${fmtRs(autoChannelPrice)}</code> Top-Up Balance!`, buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip));
        return res.status(200).send("OK");
      }

      const chatInfoRes = await tgPost(token, "getChat", { chat_id: chKey });
      const chatObj = chatInfoRes && chatInfoRes.ok ? chatInfoRes.result : {};
      const cTitle = chatObj.title || chKey;
      const unameKey = chatObj.username ? "@" + String(chatObj.username).toLowerCase() : "";
      const idKey = chatObj.id ? String(chatObj.id) : "";
      const isPriv = !chatObj.username;
      let inviteLink = String(p.tempAutoInviteLink || "");
      if (isPriv && !inviteLink) inviteLink = await generatePrivateInviteLink(token, idKey || chKey);
      let smmJoined = isPriv && inviteLink ? await joinPrivateChannelWithSmmPanel(inviteLink, limitCount) : false;

      p.balance = Number((numOrDef(p.balance, 0) - autoChannelPrice).toFixed(2));
      p.state = "IDLE";
      if (!Array.isArray(p.autoChannels)) p.autoChannels = [];
      if (!p.autoChannels.includes(chKey)) p.autoChannels.push(chKey);
      addHistory(p, `⚡ Activated VIP Auto ${chKey}: -₹${fmtRs(autoChannelPrice)}`);

      const autoRecord = {
        channelKey: chKey, title: cTitle, chatId: idKey, username: unameKey, isPrivate: isPriv, inviteLink, smmJoined,
        ownerUid: cUid, ownerName: cName, emoji: parsedEm.emoji, emojiList: parsedEm.emojiList, emojiLabel: parsedEm.label,
        limitCount, pricePaid: autoChannelPrice, totalAutoPosts: 0, active: true, createdAt: timeStampStr()
      };

      const mainKey = sanitizeFirebaseKey(chKey);
      await fbRequest(dbUrl, `${basePath}/autoChannels/${mainKey}`, "PUT", autoRecord);
      if (unameKey && sanitizeFirebaseKey(unameKey) !== mainKey) await fbRequest(dbUrl, `${basePath}/autoChannels/${sanitizeFirebaseKey(unameKey)}`, "PUT", autoRecord);
      if (idKey && sanitizeFirebaseKey(idKey) !== mainKey) await fbRequest(dbUrl, `${basePath}/autoChannels/${sanitizeFirebaseKey(idKey)}`, "PUT", autoRecord);
      await savePlayerState(dbUrl, basePath, cUid, p);

      await sendBotMsg(
        token,
        cUid,
        `🎉 <b>VIP 24/7 AUTO CHANNEL ACTIVATED!</b>\n📢 ${escHtml(cTitle)} (${isPriv ? "🔒 Private" : "📢 Public"})\n❤️ ${escHtml(parsedEm.label)} | 🔢 ${escHtml(qtyDisplay)}\n💸 Deducted: <code>-₹${fmtRs(autoChannelPrice)}</code>`,
        buildOrderSubKeyboard(chUnlockPrice, autoChannelPrice, postDiamondCost, isVip),
        TG_EFFECTS.PARTY
      );
      return res.status(200).send("OK");
    }

    // ---- MANUAL UNLOCK CHANNEL ----
    if (st === "WAIT_UNLOCK_CHANNEL") {
      const chKey = forwardedChannelKey || extractChannelKey(text);
      if (!chKey) { await sendBotMsg(token, cUid, `❌ Send valid <code>@username</code> or Post Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await unlockChannelForUser(dbUrl, basePath, b, p, cUid, chKey, isAdm, isVip);
      return res.status(200).send("OK");
    }

    // ---- FLOW 0: ⚡ COMBO BOOST (VIEWS + REACTIONS) ----
    if (st === "WAIT_COMBO_LINK") {
      const chKey = extractChannelKey(text);
      if (!chKey || !text.includes("t.me/")) { await sendBotMsg(token, cUid, `❌ Send valid Post Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (!isChannelUnlockedByUser(p, chKey)) { p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendChannelLockedPrompt(token, cUid, chKey, chUnlockPrice, p.balance); return res.status(200).send("OK"); }
      p.tempOrderLink = text; p.tempOrderChannel = chKey; p.state = "WAIT_COMBO_EMOJI";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `⚡ <b>COMBO (${escHtml(chKey)}) — STEP 2 OF 3</b>\n👇 Select Reactions:`, buildAll73EmojiKeyboard());
      return res.status(200).send("OK");
    }
    if (st === "WAIT_COMBO_EMOJI") {
      p.tempEmojiRaw = text || "RANDOM"; p.state = "WAIT_COMBO_QTY";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🔢 <b>STEP 3 OF 3: Quantity of Views + Reactions?</b>`, buildQuantityKeyboard());
      return res.status(200).send("OK");
    }
    if (st === "WAIT_COMBO_QTY") {
      const parsedEm = parseEmojiSelectionInput(p.tempEmojiRaw || "RANDOM");
      const limitCount = parseQuantityInput(text);
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await executeSmmOrderWithDiamonds(dbUrl, basePath, b, p, cUid, `⚡ Combo Boost (${parsedEm.label}) [${limitCount || "ALL"}]`, p.tempOrderLink, p.tempOrderChannel, "combo_boost", parsedEm.emoji, parsedEm.emojiList, "", "LAST", limitCount, comboDiamondCost, isVip, isAdm);
      return res.status(200).send("OK");
    }

    // ---- FLOW 1: ❤️ CHANNEL REACTION ----
    if (st === "WAIT_REACT_LINK") {
      const chKey = extractChannelKey(text);
      if (!chKey || !text.includes("t.me/")) { await sendBotMsg(token, cUid, `❌ Send valid Post Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (!isChannelUnlockedByUser(p, chKey)) { p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendChannelLockedPrompt(token, cUid, chKey, chUnlockPrice, p.balance); return res.status(200).send("OK"); }
      p.tempOrderLink = text; p.tempOrderChannel = chKey; p.state = "WAIT_REACT_EMOJI";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `❤️ <b>UNLOCKED (${escHtml(chKey)}) — STEP 2 OF 3</b>\n👇 Select Reaction from All 73+ Emojis:`, buildAll73EmojiKeyboard());
      return res.status(200).send("OK");
    }
    if (st === "WAIT_REACT_EMOJI") {
      p.tempEmojiRaw = text || "RANDOM"; p.state = "WAIT_REACT_QTY";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🔢 <b>STEP 3 OF 3: How many Reactions?</b>`, buildQuantityKeyboard());
      return res.status(200).send("OK");
    }
    if (st === "WAIT_REACT_QTY") {
      const parsedEm = parseEmojiSelectionInput(p.tempEmojiRaw || "RANDOM");
      const limitCount = parseQuantityInput(text);
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await executeSmmOrderWithDiamonds(dbUrl, basePath, b, p, cUid, `❤️ Channel Reaction (${parsedEm.label}) [${limitCount || "ALL"}]`, p.tempOrderLink, p.tempOrderChannel, "send_reaction", parsedEm.emoji, parsedEm.emojiList, "", "LAST", limitCount, postDiamondCost, isVip, isAdm);
      return res.status(200).send("OK");
    }

    // ---- FLOW 2: 👀 POST VIEWS ----
    if (st === "WAIT_VIEWS_LINK") {
      const chKey = extractChannelKey(text);
      if (!chKey || !text.includes("t.me/")) { await sendBotMsg(token, cUid, `❌ Send valid Post Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (!isChannelUnlockedByUser(p, chKey)) { p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendChannelLockedPrompt(token, cUid, chKey, chUnlockPrice, p.balance); return res.status(200).send("OK"); }
      p.tempOrderLink = text; p.tempOrderChannel = chKey; p.state = "WAIT_VIEWS_QTY";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `👀 <b>UNLOCKED (${escHtml(chKey)}) — STEP 2 OF 2</b>\n🔢 How many Views?`, buildQuantityKeyboard());
      return res.status(200).send("OK");
    }
    if (st === "WAIT_VIEWS_QTY") {
      const limitCount = parseQuantityInput(text);
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await executeSmmOrderWithDiamonds(dbUrl, basePath, b, p, cUid, `👀 Post Views [${limitCount || "ALL"}]`, p.tempOrderLink, p.tempOrderChannel, "boost_views", "", [], "", "LAST", limitCount, postDiamondCost, isVip, isAdm);
      return res.status(200).send("OK");
    }

    // ---- FLOW 3: 📊 VOTE POLL ----
    if (st === "WAIT_POLL_LINK") {
      const chKey = extractChannelKey(text);
      if (!chKey || !text.includes("t.me/")) { await sendBotMsg(token, cUid, `❌ Send valid Poll Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (!isChannelUnlockedByUser(p, chKey)) { p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendChannelLockedPrompt(token, cUid, chKey, chUnlockPrice, p.balance); return res.status(200).send("OK"); }
      p.tempOrderLink = text; p.tempOrderChannel = chKey; p.state = "WAIT_POLL_OPT";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `📊 <b>STEP 2 OF 3: Send Poll Option Number (1, 2, 3...):</b>`, buildCancelKeyboard());
      return res.status(200).send("OK");
    }
    if (st === "WAIT_POLL_OPT") {
      const opt = text.replace(/\D/g, "");
      if (!opt) { await sendBotMsg(token, cUid, `⚠️ Send valid option number:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      p.tempPollOpt = opt; p.state = "WAIT_POLL_QTY";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🔢 <b>STEP 3 OF 3: How many Poll Votes?</b>`, buildQuantityKeyboard());
      return res.status(200).send("OK");
    }
    if (st === "WAIT_POLL_QTY") {
      const limitCount = parseQuantityInput(text);
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await executeSmmOrderWithDiamonds(dbUrl, basePath, b, p, cUid, `📊 Vote Poll (#${p.tempPollOpt}) [${limitCount || "ALL"}]`, p.tempOrderLink, p.tempOrderChannel, "vote_poll", "", [], p.tempPollOpt, "LAST", limitCount, postDiamondCost, isVip, isAdm);
      return res.status(200).send("OK");
    }

    // ---- FLOW 4: 🔘 LINE VOTE ----
    if (st === "WAIT_LINEVOTE_LINK") {
      const chKey = extractChannelKey(text);
      if (!chKey || !text.includes("t.me/")) { await sendBotMsg(token, cUid, `❌ Send valid Post Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (!isChannelUnlockedByUser(p, chKey)) { p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); await sendChannelLockedPrompt(token, cUid, chKey, chUnlockPrice, p.balance); return res.status(200).send("OK"); }
      p.tempOrderLink = text; p.tempOrderChannel = chKey; p.state = "WAIT_LINEVOTE_MODE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🔘 <b>STEP 2 OF 3: Which Inline Button to click?</b>`, buildLineVoteModeKeyboard());
      return res.status(200).send("OK");
    }
    if (st === "WAIT_LINEVOTE_MODE") {
      p.tempLineVoteMode = parseLineVoteModeInput(text); p.state = "WAIT_LINEVOTE_QTY";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await sendBotMsg(token, cUid, `🔢 <b>STEP 3 OF 3: How many Line Votes?</b>`, buildQuantityKeyboard());
      return res.status(200).send("OK");
    }
    if (st === "WAIT_LINEVOTE_QTY") {
      const limitCount = parseQuantityInput(text);
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      await executeSmmOrderWithDiamonds(dbUrl, basePath, b, p, cUid, `🔘 Line Vote (Btn: ${p.tempLineVoteMode}) [${limitCount || "ALL"}]`, p.tempOrderLink, p.tempOrderChannel, "click_post_button", "", [], "", p.tempLineVoteMode, limitCount, postDiamondCost, isVip, isAdm);
      return res.status(200).send("OK");
    }

    // ---- REDEEM 💎 CODE (CREDITS DIAMONDS ONLY — NEVER ₹!) ----
    if (st === "WAIT_REDEEM_CODE") {
      const codeKey = text.toUpperCase().trim();
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const g = giftCodesMap[codeKey];
      if (!g) { await sendBotMsg(token, cUid, `❌ Invalid or expired Promo Code!`, mainKb); return res.status(200).send("OK"); }
      const usedArr = Array.isArray(g.used) ? g.used : [];
      if (usedArr.map(String).includes(cUid)) { await sendBotMsg(token, cUid, `⚠️ Already redeemed!`, mainKb); return res.status(200).send("OK"); }
      if (usedArr.length >= numOrDef(g.max, 1)) { await sendBotMsg(token, cUid, `❌ Max claims reached!`, mainKb); return res.status(200).send("OK"); }

      usedArr.push(cUid); g.used = usedArr;
      const amtDia = numOrDef(g.amount, 5);
      p.diamonds = Number((numOrDef(p.diamonds, 0) + amtDia).toFixed(1));
      addHistory(p, `🎟️ Promo (${codeKey}): +${fmtDia(amtDia)} 💎`);
      await Promise.all([fbRequest(dbUrl, `${basePath}/giftCodesMap/${codeKey}`, "PUT", g), savePlayerState(dbUrl, basePath, cUid, p)]);
      await sendBotMsg(token, cUid, `🎉 <b>PROMO CODE REDEEMED!</b>\n💎 Added: <code>+${fmtDia(amtDia)} 💎</code>\n💎 Total Diamonds: <code>${fmtDia(p.diamonds)} 💎</code>`, mainKb, TG_EFFECTS.PARTY);
      return res.status(200).send("OK");
    }

    if (st === "WAIT_SUPPORT_MSG") {
      p.state = "IDLE";
      await savePlayerState(dbUrl, basePath, cUid, p);
      const tId = "SUP" + Math.floor(10000 + Math.random() * 90000);
      await fbRequest(dbUrl, `${basePath}/supportTickets/${tId}`, "PUT", { id: tId, userId: cUid, userName: cName, username: cUname, message: text, date: timeStampStr() });
      await sendBotMsg(token, cUid, `✅ <b>Sent to Admin!</b> You will get a reply here soon.`, mainKb);
      await sendBotMsg(token, ownerId, `📩 <b>SUPPORT MESSAGE</b>\n👤 ${escHtml(cName)} (<code>${cUid}</code>)\n💬 ${escHtml(text)}`, { inline_keyboard: [[{ text: `↩️ Reply to ${cName}`, callback_data: `REPLY_USER|${cUid}` }]] });
      return res.status(200).send("OK");
    }

    // ========================================================================
    // 6. ADMIN MULTI-STEP HANDLERS
    // ========================================================================
    if (isAdm) {
      if (st === "ADM_SET_POST_DIA") { b.postDiamondCost = Math.max(0.5, numOrDef(text, 1)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Per-Post Cost: <code>${fmtDia(b.postDiamondCost)} 💎</code>!`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_DIA_RATE") { b.diamondsPerRupee = Math.max(1, numOrDef(text, 10)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Exchange Rate: <code>₹1 = ${fmtDia(b.diamondsPerRupee)} 💎</code>!`, buildAdminKeyboard()); return res.status(200).send("OK"); }

      if (st === "ADM_MOD_DIA_UID") { p.tempModUid = text.replace(/\D/g, ""); p.state = "ADM_MOD_DIA_AMT"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💎 Send 💎 amount to Add (e.g. <code>50</code>) or Cut (e.g. <code>-10</code>):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_MOD_DIA_AMT") {
        const tUid = p.tempModUid || ""; const delta = parseFloat(text) || 0; p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
        if (tUid) {
          const tp = getOrInitPlayer(players, b, tUid, "User " + tUid, "");
          tp.diamonds = Math.max(0, Number((numOrDef(tp.diamonds, 0) + delta).toFixed(1)));
          addHistory(tp, `👑 Admin: ${delta >= 0 ? "+" : ""}${fmtDia(delta)} 💎`);
          await Promise.all([savePlayerState(dbUrl, basePath, tUid, tp), sendBotMsg(token, cUid, `✅ Updated <code>${tUid}</code> to <code>${fmtDia(tp.diamonds)} 💎</code>`, buildAdminKeyboard()), sendBotMsg(token, tUid, `💎 <b>Admin Updated Your Diamonds!</b>\nNew Balance: <code>${fmtDia(tp.diamonds)} 💎</code>`)]);
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_TOGGLE_VIP_UID") {
        const targetUid = text.replace(/\D/g, ""); p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
        if (!targetUid) { await sendBotMsg(token, cUid, `⚠️ Invalid ID!`, buildAdminKeyboard()); return res.status(200).send("OK"); }
        if (!Array.isArray(b.vipUsers)) b.vipUsers = [];
        const tp = getOrInitPlayer(players, b, targetUid, "User " + targetUid, "");
        const idx = b.vipUsers.map(String).indexOf(targetUid);
        if (idx === -1) {
          b.vipUsers.push(targetUid); tp.isVip = true;
          await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, targetUid, tp), sendBotMsg(token, cUid, `👑 VIP Granted to <code>${targetUid}</code>!`, buildAdminKeyboard()), sendBotMsg(token, targetUid, `👑 <b>YOU ARE NOW A VIP MEMBER!</b>\nTap <b>👁️ Order View</b> to access 24/7 Auto Mode!`, null, TG_EFFECTS.PARTY)]);
        } else {
          b.vipUsers.splice(idx, 1); tp.isVip = false;
          await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, targetUid, tp), sendBotMsg(token, cUid, `🔒 Removed VIP from <code>${targetUid}</code>.`, buildAdminKeyboard())]);
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_SET_AUTO_CH_PRICE") { b.autoChannelPrice = Math.max(1, numOrDef(text, 100)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ VIP Auto Price: <code>₹${fmtRs(b.autoChannelPrice)}</code>`, buildAdminKeyboard()); return res.status(200).send("OK"); }

      if (st === "ADM_REMOVE_AUTO_CH") {
        const rmKey = sanitizeFirebaseKey(extractChannelKey(text) || text); p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p);
        if (rmKey && autoChannels[rmKey]) {
          const obj = autoChannels[rmKey];
          await fbRequest(dbUrl, `${basePath}/autoChannels/${rmKey}`, "DELETE");
          if (obj.chatId) await fbRequest(dbUrl, `${basePath}/autoChannels/${sanitizeFirebaseKey(obj.chatId)}`, "DELETE");
          if (obj.username) await fbRequest(dbUrl, `${basePath}/autoChannels/${sanitizeFirebaseKey(obj.username)}`, "DELETE");
          await sendBotMsg(token, cUid, `🗑️ Removed Auto Channel: <code>${escHtml(text)}</code>`, buildAdminKeyboard());
        } else await sendBotMsg(token, cUid, `ℹ️ Not found.`, buildAdminKeyboard());
        return res.status(200).send("OK");
      }

      if (st === "ADM_REPLY_USER") { const tUid = p.tempSupportUid || ""; p.state = "IDLE"; await savePlayerState(dbUrl, basePath, cUid, p); if (tUid) { await sendBotMsg(token, tUid, `👨‍💻 <b>ADMIN REPLY:</b>\n\n${escHtml(text)}`); await sendBotMsg(token, cUid, `✅ Delivered!`, buildAdminKeyboard()); } return res.status(200).send("OK"); }
      if (st === "ADM_ADD_PUB_CH") { let cId = text.trim(); if (!cId.startsWith("@")) cId = "@" + cId.replace("https://t.me/", "").replace("/", ""); if (!Array.isArray(b.channels)) b.channels = []; b.channels.push({ type: "PUBLIC", chatId: cId, link: "https://t.me/" + cId.replace("@", ""), title: `📢 Join ${cId}` }); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Added <code>${escHtml(cId)}</code>!`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_ADD_PRIV_ID") { if (!text.startsWith("-100")) { await sendBotMsg(token, cUid, `⚠️ Must start with <code>-100</code>:`, buildCancelKeyboard()); return res.status(200).send("OK"); } p.tempPrivId = text.trim(); p.state = "ADM_ADD_PRIV_LINK"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `🔗 STEP 2 OF 2: Send Invite Link:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_ADD_PRIV_LINK") { if (!Array.isArray(b.channels)) b.channels = []; b.channels.push({ type: "PRIVATE", chatId: p.tempPrivId || "", link: text.trim(), title: "🔒 Join Private Channel" }); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Private Force Channel Added!`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_REM_FORCE_CH") { p.state = "IDLE"; b.channels = text.toUpperCase() === "ALL" ? [] : (b.channels || []).filter((c) => String(c.chatId).toLowerCase() !== text.toLowerCase()); await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Updated!`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_CH_PRICE") { b.channelUnlockPrice = Math.max(0.1, numOrDef(text, 1)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Unlock Price: <code>₹${fmtRs(b.channelUnlockPrice)}</code>`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_REFER") { b.referDiamonds = Math.max(0, numOrDef(text, 5)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Refer Bonus: <code>${fmtDia(b.referDiamonds)} 💎</code>`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_DAILY") { b.dailyDiamonds = Math.max(0, numOrDef(text, 3)); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ Daily Bonus: <code>${fmtDia(b.dailyDiamonds)} 💎</code>`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_CODE_NAME") { p.tempCodeName = text.toUpperCase().trim(); p.state = "ADM_CODE_AMT"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💎 STEP 2 OF 3: Send 💎 Diamond Reward Amount:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_CODE_AMT") { p.tempCodeAmt = Math.max(1, numOrDef(text, 5)); p.state = "ADM_CODE_MAX"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `👥 STEP 3 OF 3: Send Max Users:`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_CODE_MAX") { const cn = p.tempCodeName || "PROMO"; const ca = numOrDef(p.tempCodeAmt, 5); const cm = Math.max(1, parseInt(text, 10) || 1); p.state = "IDLE"; await Promise.all([fbRequest(dbUrl, `${basePath}/giftCodesMap/${cn}`, "PUT", { code: cn, amount: ca, max: cm, used: [] }), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `🎟️ Created: <code>${cn}</code> (<code>${fmtDia(ca)} 💎</code> | Max ${cm})`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_UPI") { b.upiId = text.trim(); p.state = "ADM_SET_QR"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `📸 STEP 2 OF 2: Send QR Photo (or URL / <code>SKIP</code>):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_SET_QR") { if (photoFileId) b.qrPhoto = photoFileId; else if (text.toUpperCase() !== "SKIP") b.qrPhoto = text.trim(); p.state = "IDLE"; await Promise.all([saveBotConfig(dbUrl, basePath, b), savePlayerState(dbUrl, basePath, cUid, p)]); await sendBotMsg(token, cUid, `✅ UPI & QR Saved!`, buildAdminKeyboard()); return res.status(200).send("OK"); }
      if (st === "ADM_MOD_UID") { p.tempModUid = text.replace(/\D/g, ""); p.state = "ADM_MOD_AMT"; await savePlayerState(dbUrl, basePath, cUid, p); await sendBotMsg(token, cUid, `💰 Send ₹ Amount to Add/Cut (e.g. <code>50</code> or <code>-10</code>):`, buildCancelKeyboard()); return res.status(200).send("OK"); }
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

    // Direct Promo Code Check in IDLE state (Credits 💎 Diamonds)
    const upperTxt = text.toUpperCase().trim();
    if (giftCodesMap[upperTxt]) {
      const g = giftCodesMap[upperTxt];
      const usedArr = Array.isArray(g.used) ? g.used : [];
      if (!usedArr.map(String).includes(cUid) && usedArr.length < numOrDef(g.max, 1)) {
        usedArr.push(cUid); g.used = usedArr;
        const amtDia = numOrDef(g.amount, 5);
        p.diamonds = Number((numOrDef(p.diamonds, 0) + amtDia).toFixed(1));
        await Promise.all([fbRequest(dbUrl, `${basePath}/giftCodesMap/${upperTxt}`, "PUT", g), savePlayerState(dbUrl, basePath, cUid, p)]);
        await sendBotMsg(token, cUid, `🎉 <b>GIFT CODE REDEEMED!</b>\n💎 Added: <code>+${fmtDia(amtDia)} 💎</code>\n💎 Balance: <code>${fmtDia(p.diamonds)} 💎</code>`, mainKb, TG_EFFECTS.PARTY);
        return res.status(200).send("OK");
      }
    }

    await sendBotMsg(token, cUid, `⚡ <b>Choose an option from the menu below:</b>`, mainKb);
  } catch (err) {}

  return res.status(200).send("OK");
}
