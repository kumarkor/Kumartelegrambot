// ============================================================================
// 👑 FILE: api/bot3.js — TURBO LIVEGRAM PRO (24/7 SUPPORT, FORUM & AI OS) 👑
// Endpoint: https://kumartelegrambot.vercel.app/api/bot3
// Cron URL: https://kumartelegrambot.vercel.app/api/bot3?cron=1
//
// CORE LIVEGRAM MODULES (11/11):
// 1. Core Bot (Start, Help, Stylish Welcome)
// 2. User <-> Admin 2-Way Chat (Swipe-Reply + 1-Tap Reply + 100% Admin Privacy)
// 3. Full Media Relay (Photos, Videos, Files, Voice, Audio, Stickers, GIFs)
// 4. Multiple Admins & Granular Permissions (reply, ban, broadcast, manage)
// 5. Mass Broadcast Engine (Fast parallel batch delivery)
// 6. Keyword Auto-Reply Automation
// 7. Security (Anti-Spam Flood Limiter + 1-Tap Block/Unban)
// 8. Database (Per-User Chat History + Private Admin Notes)
// 9. Management (User Search by ID/Name/@username + Ticket Categories)
// 10. Dashboard (Live Analytics + Ticket Stats + Star Ratings)
// 11. Localization (English, Marathi, Hindi live switcher)
//
// 10 PREMIUM PRO MODULES (Unlock via Main Bot Maker `set_premium` or Key):
// 1. Forum Group Topics Mode (/linkgroup -> Auto Topic Thread per User!)
// 2. AI Auto-Support Assistant (Gemini 3.5 Flash-Lite + Live `typing...`)
// 3. Quick Reply Shortcuts (/upi, /wait, /done auto-expansion on reply)
// 4. Scheduled Media + Inline URL Button Broadcasts (?cron=1)
// 5. Anti-Screenshot & Anti-Forward Shield (`protect_content: true`)
// 6. Working Hours & Smart Offline Auto-Away (IST)
// 7. Post-Chat 1-5 Star Rating Feedback on Ticket Close
// 8. Unlimited Force-Join Channels (Public & Private parallel check)
// 9. Custom Welcome Photo/Video + Remove Maker Watermark
// 10. Bad-Word / Link Filter + 1-Click JSON Backup & CSV Users Export
// ============================================================================

const PRIMARY_FIREBASE_URL = "https://kumarkorapp-default-rtdb.asia-southeast1.firebasedatabase.app";
const MIRROR_FIREBASE_URL = "https://kurmuryatelegrambot-default-rtdb.firebaseio.com";
const MASTER_ADMIN = "7335163273";
const MASTER_PREMIUM_KEY = "KUMARPRO252010";
const BOT_TYPE_TAG = "LIVEGRAM_PRO";

const TG_EFFECTS = {
  PARTY: "5046509860389126442",
  FIRE: "5104841245755180586",
  HEART: "5159385139981059251",
  LIKE: "5107584321108051014"
};

const DEFAULT_CATEGORIES = ["💬 General Support", "💳 Payment / Billing", "🛒 Order Issue", "🤝 Business / Promo"];

// ============================================================================
// 0. TURBO IN-MEMORY CACHE (0ms DEDUP + HOT CONFIG + MSG-REPLY CACHE)
// ============================================================================
const RAM_SEEN_UPDATES = new Map();
const RAM_CONFIG_CACHE = new Map();
const RAM_MSG_MAP = new Map();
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
// 1. MULTI-LANGUAGE LOCALIZATION ENGINE (ENGLISH, MARATHI, HINDI)
// ============================================================================
const LANG = {
  en: {
    badge: "🇬🇧 English",
    welcomeTitle: "WELCOME TO LIVE SUPPORT DESK",
    welcomeBody: "Send any <b>text, photo, video, voice note, or file</b> right here. Our team will reply directly in this chat!",
    helpBody: "<b>ℹ️ HOW TO USE THIS SUPPORT BOT</b>\n━━━━━━━━━━━━━━━━━━━━\n1️⃣ Choose a <b>Category</b> (optional) or simply type your message.\n2️⃣ You can send <b>Photos, Videos, Voice Notes & Documents</b>.\n3️⃣ Wait for our reply — you will get notified right here!\n4️⃣ Switch language anytime via <b>🌐 Language</b>.",
    btnCat: "📂 Select Category",
    btnTicket: "🎫 My Ticket Status",
    btnLang: "🌐 Language",
    btnAi: "🤖 AI Instant Help",
    btnHuman: "👨‍💻 Live Admin Chat",
    btnHelp: "ℹ️ Help",
    sentAck: "✅ <b>Delivered to Support Team!</b>\n🎫 <b>Ticket:</b> <code>{ticket}</code> | 📂 <b>Dept:</b> {cat}\n⏳ <i>We will reply shortly.</i>",
    catPrompt: "📂 <b>SELECT SUPPORT CATEGORY</b>\n━━━━━━━━━━━━━━━━━━━━\nChoose the department that best matches your issue:",
    catSet: "✅ <b>Category Updated:</b> {cat}\n👇 Now send your message, photo, video, or file:",
    langPrompt: "🌐 <b>CHOOSE YOUR LANGUAGE / भाषा निवडा / भाषा चुनें:</b>",
    langSet: "✅ <b>Language switched to English 🇬🇧!</b>",
    blockedMsg: "🚫 <b>ACCESS RESTRICTED</b>\nYou have been blocked from sending messages to this bot.",
    spamMsg: "🚦 <b>ANTI-SPAM PROTECTION</b>\nPlease slow down! Temporarily muted for <code>{secs}s</code>.",
    filterBlocked: "⚠️ <b>Message Blocked:</b> Links or restricted words are not allowed here.",
    ticketClosedUser: "✅ <b>TICKET #{ticket} MARKED AS RESOLVED!</b>\n━━━━━━━━━━━━━━━━━━━━\nThank you for contacting us. How was our support?",
    rateThanks: "⭐ Thank you for rating us {stars}/5! Have a great day!",
    awayDefault: "🌙 <b>WE ARE CURRENTLY OFFLINE</b>\n━━━━━━━━━━━━━━━━━━━━\n🕒 Working Hours: <code>{hours} IST</code>\n✅ Your message has been saved — our team will reply as soon as we are back online!",
    aiWelcome: "🤖 <b>AI AUTO-SUPPORT MODE ACTIVE</b>\nAsk any question for an instant answer, or tap <b>👨‍💻 Live Admin Chat</b> to speak with our team!",
    humanSwitched: "👨‍💻 <b>LIVE ADMIN CHAT MODE ACTIVE</b>\nSend your message, photo, video, or document — it goes straight to our Support Team!"
  },
  mr: {
    badge: "🇮🇳 मराठी",
    welcomeTitle: "लाईव्ह सपोर्ट डेस्कमध्ये स्वागत आहे",
    welcomeBody: "तुम्ही येथे कोणताही <b>मेसेज, फोटो, व्हिडिओ, व्हॉइस नोट किंवा फाईल</b> पाठवू शकता. आमची टीम तुम्हाला थेट येथे उत्तर देईल!",
    helpBody: "<b>ℹ️ हा सपोर्ट बोट कसा वापरायचा?</b>\n━━━━━━━━━━━━━━━━━━━━\n1️⃣ तुमची <b>कॅटेगरी</b> निवडा किंवा थेट तुमचा प्रश्न टाईप करा.\n2️⃣ तुम्ही <b>फोटो, व्हिडिओ, ऑडिओ आणि फाईल्स</b> पाठवू शकता.\n3️⃣ Admin चा रिप्लाय थेट याच चॅटमध्ये येईल.\n4️⃣ <b>🌐 भाषा</b> वरून कधीही भाषा बदला.",
    btnCat: "📂 कॅटेगरी निवडा",
    btnTicket: "🎫 माझे तिकीट स्टेटस",
    btnLang: "🌐 भाषा",
    btnAi: "🤖 AI झटपट मदत",
    btnHuman: "👨‍💻 थेट Admin चॅट",
    btnHelp: "ℹ️ मदत",
    sentAck: "✅ <b>तुमचा मेसेज सपोर्ट टीमकडे पाठवला आहे!</b>\n🎫 <b>तिकीट:</b> <code>{ticket}</code> | 📂 <b>विभाग:</b> {cat}\n⏳ <i>लवकरच उत्तर मिळेल.</i>",
    catPrompt: "📂 <b>सपोर्ट कॅटेगरी निवडा</b>\n━━━━━━━━━━━━━━━━━━━━\nतुमच्या प्रश्नानुसार विभाग निवडा:",
    catSet: "✅ <b>कॅटेगरी सेट झाली:</b> {cat}\n👇 आता तुमचा मेसेज, फोटो किंवा फाईल पाठवा:",
    langPrompt: "🌐 <b>CHOOSE YOUR LANGUAGE / भाषा निवडा / भाषा चुनें:</b>",
    langSet: "✅ <b>भाषा 'मराठी 🇮🇳' सेट केली आहे!</b>",
    blockedMsg: "🚫 <b>तुम्हाला या बोटवरून ब्लॉक केले आहे.</b>",
    spamMsg: "🚦 <b>स्पॅम सुरक्षा:</b> कृपया हळू मेसेज पाठवा! <code>{secs} सेकंद</code> थांबा.",
    filterBlocked: "⚠️ <b>मेसेज ब्लॉक:</b> येथे लिंक्स किंवा चुकीचे शब्द पाठवण्यास परवानगी नाही.",
    ticketClosedUser: "✅ <b>तिकीट #{ticket} पूर्ण झाले (CLOSED)!</b>\n━━━━━━━━━━━━━━━━━━━━\nआमची सेवा कशी वाटली? खाली स्टार रेटिंग द्या:",
    rateThanks: "⭐ {stars}/5 रेटिंग दिल्याबद्दल धन्यवाद!",
    awayDefault: "🌙 <b>आमची टीम सध्या ऑफलाईन आहे</b>\n━━━━━━━━━━━━━━━━━━━━\n🕒 कामाची वेळ: <code>{hours} IST</code>\n✅ तुमचा मेसेज सेव्ह झाला आहे — ऑनलाइन येताच उत्तर मिळेल!",
    aiWelcome: "🤖 <b>AI ऑटो-सपोर्ट सुरू आहे</b>\nतुमचा कोणताही प्रश्न विचारा, किंवा थेट Admin शी बोलण्यासाठी <b>👨‍💻 थेट Admin चॅट</b> दाबा!",
    humanSwitched: "👨‍💻 <b>थेट Admin चॅट सुरू आहे</b>\nतुमचा मेसेज, फोटो किंवा फाईल पाठवा — थेट टीमकडे जाईल!"
  },
  hi: {
    badge: "🇮🇳 हिंदी",
    welcomeTitle: "लाइव सपोर्ट डेस्क में आपका स्वागत है",
    welcomeBody: "आप यहाँ कोई भी <b>मैसेज, फोटो, वीडियो, वॉइस नोट या फाइल</b> भेज सकते हैं। हमारी टीम आपको सीधे यहीं जवाब देगी!",
    helpBody: "<b>ℹ️ इस सपोर्ट बॉट का उपयोग कैसे करें?</b>\n━━━━━━━━━━━━━━━━━━━━\n1️⃣ अपनी <b>कैटेगरी</b> चुनें या सीधे अपना सवाल लिखें।\n2️⃣ आप <b>फोटो, वीडियो, ऑडियो और डॉक्यूमेंट्स</b> भेज सकते हैं।\n3️⃣ एडमिन का जवाब सीधे इसी चैट में आएगा।\n4️⃣ <b>🌐 भाषा</b> से कभी भी भाषा बदलें।",
    btnCat: "📂 कैटेगरी चुनें",
    btnTicket: "🎫 मेरा टिकट स्टेटस",
    btnLang: "🌐 भाषा",
    btnAi: "🤖 AI तुरंत मदद",
    btnHuman: "👨‍💻 लाइव एडमिन चैट",
    btnHelp: "ℹ️ मदद",
    sentAck: "✅ <b>आपका मैसेज सपोर्ट टीम को भेज दिया गया है!</b>\n🎫 <b>टिकट:</b> <code>{ticket}</code> | 📂 <b>विभाग:</b> {cat}\n⏳ <i>जल्द ही जवाब मिलेगा।</i>",
    catPrompt: "📂 <b>सपोर्ट कैटेगरी चुनें</b>\n━━━━━━━━━━━━━━━━━━━━\nअपनी समस्या के अनुसार विभाग चुनें:",
    catSet: "✅ <b>कैटेगरी सेट हो गई:</b> {cat}\n👇 अब अपना मैसेज, फोटो या फाइल भेजें:",
    langPrompt: "🌐 <b>CHOOSE YOUR LANGUAGE / भाषा निवडा / भाषा चुनें:</b>",
    langSet: "✅ <b>भाषा 'हिंदी 🇮🇳' सेट हो गई है!</b>",
    blockedMsg: "🚫 <b>आपको इस बॉट से ब्लॉक कर दिया गया है।</b>",
    spamMsg: "🚦 <b>एंटी-स्पैम:</b> कृपया धीरे मैसेज भेजें! <code>{secs} सेकंड</code> रुकें।",
    filterBlocked: "⚠️ <b>मैसेज ब्लॉक:</b> यहाँ लिंक या प्रतिबंधित शब्दों की अनुमति नहीं है।",
    ticketClosedUser: "✅ <b>टिकट #{ticket} क्लोज़ हो गया है!</b>\n━━━━━━━━━━━━━━━━━━━━\nहमारी सर्विस कैसी लगी? नीचे स्टार रेटिंग दें:",
    rateThanks: "⭐ {stars}/5 रेटिंग देने के लिए धन्यवाद!",
    awayDefault: "🌙 <b>हमारी टीम अभी ऑफलाइन है</b>\n━━━━━━━━━━━━━━━━━━━━\n🕒 समय: <code>{hours} IST</code>\n✅ आपका मैसेज सेव हो गया है — ऑनलाइन आते ही जवाब मिलेगा!",
    aiWelcome: "🤖 <b>AI ऑटो-सपोर्ट चालू है</b>\nकोई भी सवाल पूछें, या एडमिन से बात करने के लिए <b>👨‍💻 लाइव एडमिन चैट</b> दबाएं!",
    humanSwitched: "👨‍💻 <b>लाइव एडमिन चैट चालू है</b>\nअपना मैसेज, फोटो या फाइल भेजें — सीधे टीम को जाएगा!"
  }
};

function L(p, key, vars = {}) {
  const code = (p && LANG[p.lang]) ? p.lang : "en";
  let str = LANG[code][key] || LANG.en[key] || "";
  for (const [k, v] of Object.entries(vars)) {
    str = str.replace(new RegExp(`\\{${k}\\}`, "gi"), String(v ?? ""));
  }
  return str;
}

function isLocalizedButton(text, key) {
  return text === LANG.en[key] || text === LANG.mr[key] || text === LANG.hi[key];
}

// ============================================================================
// 2. UTILITIES, IST TIME, PERMISSIONS & WORKING HOURS CHECKER
// ============================================================================
function escHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function numOrDef(val, defVal) {
  const n = Number(val);
  return val !== undefined && val !== null && val !== "" && !isNaN(n) ? n : defVal;
}

function sanitizeKey(raw) {
  return String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "_");
}

function getIstNow() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000);
}

function formatIstShort(epochMs) {
  const d = new Date(Number(epochMs || Date.now()) + 5.5 * 60 * 60 * 1000);
  let h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${String(h).padStart(2, "0")}:${m} ${ap}`;
}

function parseIstTimeToEpoch(rawInput) {
  const str = String(rawInput || "").trim().toLowerCase();
  if (!str || str === "now" || str.includes("instant")) {
    return { ok: true, epochMs: 0, label: "Instant (NOW)" };
  }
  const m = str.match(/^(\d{1,2})(?:[:.](\d{1,2}))?\s*(am|pm)?$/i);
  if (!m) return { ok: false, error: "Invalid time! Example: 9.00 pm or 21:00" };
  let hrs = parseInt(m[1], 10);
  const mins = m[2] !== undefined ? parseInt(m[2], 10) : 0;
  const mer = m[3] ? m[3].toLowerCase() : "";
  if (mins < 0 || mins > 59 || hrs < 0 || hrs > 23) return { ok: false, error: "Invalid time range!" };
  if (mer === "pm" && hrs < 12) hrs += 12;
  if (mer === "am" && hrs === 12) hrs = 0;

  const now = getIstNow();
  let target = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hrs, mins, 0, 0) - 5.5 * 60 * 60 * 1000;
  if (target < Date.now() - 60000) target += 24 * 60 * 60 * 1000;
  return { ok: true, epochMs: target, label: formatIstShort(target) + " IST" };
}

/**
 * Premium #6: Checks if current IST hour falls outside Admin's Working Hours
 */
function isOutsideWorkingHours(b) {
  const wh = b.workingHours;
  if (!wh || !wh.enabled) return false;
  const startH = numOrDef(wh.startHour, 10);
  const endH = numOrDef(wh.endHour, 22);
  const nowH = getIstNow().getUTCHours();
  if (startH <= endH) {
    return nowH < startH || nowH >= endH;
  }
  // Overnight shift e.g. 20 to 06
  return nowH >= endH && nowH < startH;
}

function isBotOwner(b, uid) {
  const s = String(uid);
  const ow = String(b.owner || b.adminId || MASTER_ADMIN);
  return s === ow || s === MASTER_ADMIN;
}

function getStaffList(b) {
  if (!b || !b.staffAdmins) return [];
  if (Array.isArray(b.staffAdmins)) return b.staffAdmins.filter(Boolean);
  if (typeof b.staffAdmins === "object") return Object.values(b.staffAdmins).filter(Boolean);
  return [];
}

function hasAdminPerm(b, uid, permName) {
  if (isBotOwner(b, uid)) return true;
  const staff = getStaffList(b).find((s) => String(s.id) === String(uid));
  if (!staff) return false;
  if (!permName) return true; // Any admin role
  return Boolean(staff.perms && staff.perms[permName]);
}

function isPremiumActive(b) {
  if (!b || !b.isPremium) return false;
  if (b.premiumExpiresAt && Number(b.premiumExpiresAt) > 0) {
    return Date.now() < Number(b.premiumExpiresAt);
  }
  return true;
}

function getCategories(b) {
  if (Array.isArray(b.categories) && b.categories.length > 0) return b.categories;
  return DEFAULT_CATEGORIES;
}

function describeIncomingMessage(msg) {
  if (!msg) return { type: "text", preview: "" };
  if (msg.text) return { type: "text", preview: msg.text.slice(0, 120) };
  if (msg.photo) return { type: "📸 Photo", preview: (msg.caption || "[Photo]").slice(0, 100) };
  if (msg.video) return { type: "🎬 Video", preview: (msg.caption || "[Video]").slice(0, 100) };
  if (msg.document) return { type: "📄 File", preview: (msg.document.file_name || msg.caption || "[Document]").slice(0, 100) };
  if (msg.voice) return { type: "🎙️ Voice", preview: "[Voice Note]" };
  if (msg.audio) return { type: "🎵 Audio", preview: (msg.audio.title || "[Audio]").slice(0, 100) };
  if (msg.sticker) return { type: "🎭 Sticker", preview: `[Sticker ${msg.sticker.emoji || ""}]` };
  if (msg.animation) return { type: "🎞️ GIF", preview: "[GIF Animation]" };
  return { type: "📎 Media", preview: "[Media Attachment]" };
}

function appendChatLog(p, senderTag, previewText) {
  if (!Array.isArray(p.chatHistory)) p.chatHistory = [];
  p.chatHistory.unshift(`[${formatIstShort(Date.now())}] ${senderTag}: ${String(previewText || "").slice(0, 120)}`);
  if (p.chatHistory.length > 30) p.chatHistory = p.chatHistory.slice(0, 30);
}

// ============================================================================
// 3. ATOMIC FIREBASE LAYER (TURBO TARGETED READS + HOT CACHE)
// ============================================================================
async function fbRequest(baseUrl, path, method = "GET", data = null) {
  try {
    const clean = String(path).replace(/^\/+|\/+$/g, "");
    const opts = { method, headers: { "Content-Type": "application/json" } };
    if (data !== null && method !== "GET" && method !== "DELETE") {
      opts.body = JSON.stringify(data);
    }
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

async function saveMsgMap(dbUrl, basePath, botId, adminChatId, sentMsgId, userId) {
  if (!adminChatId || !sentMsgId || !userId) return;
  const k = `${sanitizeKey(adminChatId)}_${sentMsgId}`;
  RAM_MSG_MAP.set(`${botId}:${k}`, String(userId));
  if (RAM_MSG_MAP.size > 1000) RAM_MSG_MAP.clear();
  await fbRequest(dbUrl, `${basePath}/msgMap/${k}`, "PUT", { userId: String(userId), at: Date.now() });
}

async function lookupMsgMap(dbUrl, basePath, botId, adminChatId, repliedMsgId) {
  if (!adminChatId || !repliedMsgId) return "";
  const k = `${sanitizeKey(adminChatId)}_${repliedMsgId}`;
  const ramHit = RAM_MSG_MAP.get(`${botId}:${k}`);
  if (ramHit) return ramHit;
  const dbHit = await fbRequest(dbUrl, `${basePath}/msgMap/${k}`, "GET");
  if (dbHit && dbHit.userId) {
    RAM_MSG_MAP.set(`${botId}:${k}`, String(dbHit.userId));
    return String(dbHit.userId);
  }
  return "";
}

// ============================================================================
// 4. TELEGRAM API ENGINE (MEDIA RELAY, FORUM TOPICS, TYPING, FILES)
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

async function sendBotMsg(token, chatId, htmlText, replyMarkup = null, effectId = null, protect = false, threadId = null) {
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
  if (threadId) payload.message_thread_id = Number(threadId);

  const res = await tgPost(token, "sendMessage", payload);
  if ((!res || !res.ok) && effectId) {
    delete payload.message_effect_id;
    return await tgPost(token, "sendMessage", payload);
  }
  return res;
}

async function sendBotPhoto(token, chatId, photoId, captionHtml, replyMarkup = null, effectId = null, protect = false, threadId = null) {
  if (!token || !chatId || !photoId) return await sendBotMsg(token, chatId, captionHtml, replyMarkup, effectId, protect, threadId);
  const payload = { chat_id: String(chatId), photo: String(photoId), caption: captionHtml || "", parse_mode: "HTML" };
  if (protect) payload.protect_content = true;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  if (effectId) payload.message_effect_id = effectId;
  if (threadId) payload.message_thread_id = Number(threadId);
  const res = await tgPost(token, "sendPhoto", payload);
  if (!res || !res.ok) {
    delete payload.message_effect_id;
    return await tgPost(token, "sendPhoto", payload);
  }
  return res;
}

async function sendBotVideo(token, chatId, videoId, captionHtml, replyMarkup = null, effectId = null, protect = false, threadId = null) {
  if (!token || !chatId || !videoId) return await sendBotMsg(token, chatId, captionHtml, replyMarkup, effectId, protect, threadId);
  const payload = { chat_id: String(chatId), video: String(videoId), caption: captionHtml || "", parse_mode: "HTML" };
  if (protect) payload.protect_content = true;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  if (effectId) payload.message_effect_id = effectId;
  if (threadId) payload.message_thread_id = Number(threadId);
  const res = await tgPost(token, "sendVideo", payload);
  if (!res || !res.ok) {
    delete payload.message_effect_id;
    return await tgPost(token, "sendVideo", payload);
  }
  return res;
}

async function copyBotMessage(token, targetChatId, fromChatId, messageId, replyMarkup = null, protect = false, threadId = null) {
  const payload = {
    chat_id: String(targetChatId),
    from_chat_id: String(fromChatId),
    message_id: Number(messageId)
  };
  if (protect) payload.protect_content = true;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  if (threadId) payload.message_thread_id = Number(threadId);
  return await tgPost(token, "copyMessage", payload);
}

async function sendDocumentFile(token, chatId, filename, contentStr, mimeType, captionText) {
  try {
    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("caption", captionText || "💾 Export");
    form.append("parse_mode", "HTML");
    form.append("document", new Blob([contentStr], { type: mimeType || "application/json" }), filename);
    const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: "POST", body: form });
    return await res.json();
  } catch (e) {
    return { ok: false, description: e.message };
  }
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
// 5. PREMIUM #2: AI AUTO-SUPPORT ASSISTANT (LIVE `typing...` + GEMINI)
// ============================================================================
async function askAiSupport(token, chatId, b, question, userName, langCode) {
  const ai = b.aiSupport || {};
  if (!ai.enabled || !ai.apiKey) return null;

  sendChatAction(token, chatId, "typing");
  const model = String(ai.model || "gemini-3.5-flash-lite").trim();
  const langName = langCode === "mr" ? "Marathi" : langCode === "hi" ? "Hindi" : "English";

  const sysPrompt =
    (ai.systemPrompt ||
      `You are the polite, smart AI Support Assistant for Telegram Support Bot @${b.username || "SupportBot"}. Reply concisely in ${langName} (or the user's language). If the user needs a human admin, tell them to tap 'Talk to Live Admin'.`) +
    `\nUser Name: ${userName}\nCategories: ${getCategories(b).join(", ")}`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(ai.apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: sysPrompt }] },
        contents: [{ role: "user", parts: [{ text: String(question || "") }] }],
        generationConfig: { maxOutputTokens: 350, temperature: 0.5 }
      })
    });
    const data = await res.json();
    const out = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return out ? String(out).trim() : null;
  } catch (e) {
    return null;
  }
}

// ============================================================================
// 6. SECURITY: PARALLEL FORCE-JOIN, ANTI-SPAM & BAD-WORD/LINK FILTER
// ============================================================================
async function verifyForceJoinParallel(token, b, p, uid, forceRefresh = false) {
  if (hasAdminPerm(b, uid, "")) return true;
  if (!isPremiumActive(b)) return true;
  const chs = Array.isArray(b.channels) ? b.channels : [];
  if (chs.length === 0) return true;

  if (!forceRefresh && p.fjVerifiedAt && Date.now() - Number(p.fjVerifiedAt) < 180000) {
    return true;
  }

  const checks = await Promise.all(
    chs.map(async (ch) => {
      if (!ch || !ch.chatId) return { ch, ok: true };
      try {
        const res = await tgPost(token, "getChatMember", { chat_id: String(ch.chatId), user_id: Number(uid) });
        if (res && res.ok && res.result) {
          const st = res.result.status || "left";
          return { ch, ok: st === "creator" || st === "administrator" || st === "member" || (st === "restricted" && res.result.is_member) };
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
    ikb.push([{ text: "✅ Joined / Verify Now", callback_data: "FJ_CHECK" }]);
    await sendBotMsg(
      token,
      uid,
      `⚠️ <b>MANDATORY CHANNEL JOIN (${missing.length})</b>\n━━━━━━━━━━━━━━━━━━━━\nJoin all official channels below to message Support:`,
      { inline_keyboard: ikb },
      null,
      Boolean(b.antiScreenshot)
    );
    return false;
  }

  p.fjVerifiedAt = Date.now();
  return true;
}

function checkAntiSpam(b, p, isAdminUser) {
  if (isAdminUser || b.antiSpamEnabled === false) return { blocked: false };
  const now = Date.now();
  if (p.mutedUntil && now < p.mutedUntil) {
    return { blocked: true, silent: true, secs: Math.ceil((p.mutedUntil - now) / 1000) };
  }
  const recent = (Array.isArray(p.msgTs) ? p.msgTs : []).filter((t) => now - t < 8000);
  recent.push(now);
  p.msgTs = recent;
  if (recent.length > 6) {
    p.mutedUntil = now + 30000;
    p.msgTs = [];
    return { blocked: true, silent: false, secs: 30 };
  }
  return { blocked: false };
}

function checkLinkAndBadWords(b, text) {
  if (!isPremiumActive(b) || !text) return false;
  if (b.blockLinks && /(https?:\/\/|t\.me\/|www\.)/i.test(text)) return true;
  const badList = Array.isArray(b.badWords) ? b.badWords : [];
  const low = text.toLowerCase();
  for (const w of badList) {
    if (w && low.includes(String(w).toLowerCase())) return true;
  }
  return false;
}

// ============================================================================
// 7. STYLISH KEYBOARD DECKS (USER + 5-HUB ADMIN PANEL + INCOMING ACTION BAR)
// ============================================================================
function buildUserKeyboard(b, p, isAdminUser) {
  const aiOn = isPremiumActive(b) && Boolean(b.aiSupport && b.aiSupport.enabled && b.aiSupport.apiKey);
  const rows = [
    [{ text: L(p, "btnCat") }, { text: L(p, "btnTicket") }],
    [{ text: L(p, "btnLang") }, { text: L(p, "btnHelp") }]
  ];
  if (aiOn) {
    rows.splice(1, 0, [{ text: p.aiMode ? L(p, "btnHuman") : L(p, "btnAi") }]);
  }
  if (isAdminUser) {
    rows.push([{ text: "👑 Admin Panel" }]);
  }
  return { keyboard: rows, resize_keyboard: true };
}

function buildAdminMainKeyboard(b, isOwnerUser) {
  const prem = isPremiumActive(b);
  const rows = [
    [{ text: prem ? "👑 Premium Pro (ACTIVE)" : "💎 Unlock Premium" }, { text: "📊 Dashboard & Analytics" }],
    [{ text: "🔎 Search Users & History" }, { text: "📢 Broadcast & Schedule" }],
    [{ text: "🤖 Auto-Reply, Quick & AI" }, { text: "📂 Categories & Welcome" }],
    [{ text: "👥 Staff Admins & Forum" }, { text: "🛡️ Security, Hours & Export" }],
    [{ text: "🔙 Back to User Menu" }]
  ];
  if (!isOwnerUser) {
    // Staff see streamlined panel
    return {
      keyboard: [
        [{ text: "🔎 Search Users & History" }, { text: "📊 Dashboard & Analytics" }],
        [{ text: "⚡ Quick Replies List" }, { text: "📢 Broadcast & Schedule" }],
        [{ text: "🔙 Back to User Menu" }]
      ],
      resize_keyboard: true
    };
  }
  return { keyboard: rows, resize_keyboard: true };
}

function buildAdminAutomationKeyboard(b) {
  const aiOn = Boolean(b.aiSupport && b.aiSupport.enabled && b.aiSupport.apiKey);
  return {
    keyboard: [
      [{ text: "💬 Manage Auto-Replies" }, { text: "⚡ Quick Reply Shortcuts" }],
      [{ text: `🤖 AI Support: ${aiOn ? "ON 🟢" : "OFF 🔴"}` }, { text: "🔑 Setup AI Key & Model" }],
      [{ text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildAdminStaffForumKeyboard(b) {
  const hasGroup = Boolean(b.forumGroupId);
  return {
    keyboard: [
      [{ text: "➕ Add Staff Admin" }, { text: "👥 Staff Admins List" }],
      [{ text: "⚙️ Edit Staff Permissions" }, { text: "🗑️ Remove Staff Admin" }],
      [{ text: hasGroup ? `🧵 Forum Group: LINKED 🟢` : "🧵 Link Forum Group (Topics)" }, { text: "🔌 Unlink Forum Group" }],
      [{ text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildAdminSecurityKeyboard(b) {
  const sOn = Boolean(b.antiScreenshot);
  const spOn = b.antiSpamEnabled !== false;
  const lnkOn = Boolean(b.blockLinks);
  const whOn = Boolean(b.workingHours && b.workingHours.enabled);
  const wmOff = Boolean(b.hideWatermark);

  return {
    keyboard: [
      [{ text: `🛡️ Anti-Screenshot: ${sOn ? "ON 🟢" : "OFF 🔴"}` }, { text: `🚦 Anti-Spam: ${spOn ? "ON 🟢" : "OFF 🔴"}` }],
      [{ text: `🔗 Block Links: ${lnkOn ? "ON 🟢" : "OFF 🔴"}` }, { text: "🤬 Bad Words Filter" }],
      [{ text: `🕒 Working Hours: ${whOn ? "ON 🟢" : "OFF 🔴"}` }, { text: "⏰ Set Hours & Away Msg" }],
      [{ text: "📢 Add Force Channel" }, { text: "🗑️ Clear Force Channels" }],
      [{ text: `🏷️ Watermark: ${wmOff ? "HIDDEN 👑" : "VISIBLE"}` }, { text: "🚫 Block / Unblock User" }],
      [{ text: "💾 Export JSON Backup" }, { text: "📑 Export Users CSV" }],
      [{ text: "🔙 Back to Admin Panel" }]
    ],
    resize_keyboard: true
  };
}

function buildCancelKeyboard() {
  return { keyboard: [[{ text: "❌ Cancel" }]], resize_keyboard: true };
}

function buildIncomingUserActionBar(u) {
  return {
    inline_keyboard: [
      [
        { text: "💬 Reply", callback_data: `ACT_REPLY|${u.id}` },
        { text: "✅ Close & Rate", callback_data: `ACT_CLOSE|${u.id}` }
      ],
      [
        { text: "📜 History", callback_data: `ACT_HIST|${u.id}` },
        { text: "📝 Note", callback_data: `ACT_NOTE|${u.id}` },
        { text: u.banned ? "🔓 Unban" : "🚫 Block", callback_data: `ACT_BAN|${u.id}` }
      ]
    ]
  };
}

function sendPremiumLockMsg(token, chatId, b, featureName) {
  return sendBotMsg(
    token,
    chatId,
    `💎 <b>PREMIUM PRO FEATURE LOCKED!</b>\n━━━━━━━━━━━━━━━━━━━━\n🔒 <b>Feature:</b> ${escHtml(featureName)}\n👑 <b>Current Plan:</b> <code>FREE TIER</code>\n\n👇 Unlock Premium from your <b>Main Bot Maker</b> (using Coins) or tap <b>💎 Unlock Premium</b> in Admin Panel!`,
    buildAdminMainKeyboard(b, true),
    TG_EFFECTS.FIRE,
    false
  );
}

// ============================================================================
// 8. CORE 2-WAY LIVEGRAM RELAY ENGINE (DM + FORUM GROUP TOPICS!)
// ============================================================================
async function relayUserMessageToSupport(dbUrl, basePath, botId, token, b, p, msgObj, mediaDesc) {
  const prem = isPremiumActive(b);
  const forumGroupId = prem && b.forumGroupId ? String(b.forumGroupId) : "";
  const unameStr = p.username ? `@${escHtml(p.username)}` : "None";

  if (!p.ticketId || p.ticketStatus === "CLOSED") {
    p.ticketId = "TKT-" + Math.floor(10000 + Math.random() * 90000);
    p.ticketStatus = "OPEN";
    b.totalTickets = numOrDef(b.totalTickets, 0) + 1;
  }
  p.msgCount = numOrDef(p.msgCount, 0) + 1;
  p.lastMsgAt = Date.now();
  appendChatLog(p, "👤 User", mediaDesc.preview);

  const headerCard =
    `╭───────────────────────╮\n` +
    `  📩 <b>NEW MESSAGE — #${escHtml(p.ticketId)}</b>\n` +
    `╰───────────────────────╯\n` +
    `👤 <b>User:</b> ${escHtml(p.name)} (${unameStr})\n` +
    `🆔 <b>ID:</b> <code>${p.id}</code> | 🌐 <b>Lang:</b> ${(LANG[p.lang] || LANG.en).badge}\n` +
    `📂 <b>Category:</b> ${escHtml(p.category || getCategories(b)[0])}\n` +
    (p.notes ? `📝 <b>Admin Note:</b> <i>${escHtml(p.notes)}</i>\n` : "") +
    `━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `↩️ <i>Swipe-Reply to this message (or tap 💬 Reply) to answer!</i>`;

  const actionBar = buildIncomingUserActionBar(p);

  // MODE A: PREMIUM FORUM GROUP TOPICS MODE! (Auto-creates dedicated Topic per User!)
  if (forumGroupId) {
    let threadId = p.topicId ? Number(p.topicId) : 0;
    if (!threadId) {
      const topicTitle = `👤 ${p.name.slice(0, 28)} | ${p.id}`;
      const tRes = await tgPost(token, "createForumTopic", { chat_id: forumGroupId, name: topicTitle });
      if (tRes && tRes.ok && tRes.result && tRes.result.message_thread_id) {
        threadId = Number(tRes.result.message_thread_id);
        p.topicId = threadId;
        await Promise.all([
          fbRequest(dbUrl, `${basePath}/topicMap/${threadId}`, "PUT", { userId: String(p.id), name: p.name }),
          sendBotMsg(token, forumGroupId, headerCard, actionBar, null, false, threadId)
        ]);
      }
    }

    if (threadId) {
      let copyRes = await copyBotMessage(token, forumGroupId, p.id, msgObj.message_id, null, false, threadId);
      // If topic was deleted by admin, recreate automatically!
      if (!copyRes || !copyRes.ok) {
        const tRes2 = await tgPost(token, "createForumTopic", { chat_id: forumGroupId, name: `👤 ${p.name.slice(0, 28)} | ${p.id}` });
        if (tRes2 && tRes2.ok && tRes2.result?.message_thread_id) {
          threadId = Number(tRes2.result.message_thread_id);
          p.topicId = threadId;
          await fbRequest(dbUrl, `${basePath}/topicMap/${threadId}`, "PUT", { userId: String(p.id), name: p.name });
          await sendBotMsg(token, forumGroupId, headerCard, actionBar, null, false, threadId);
          copyRes = await copyBotMessage(token, forumGroupId, p.id, msgObj.message_id, null, false, threadId);
        }
      }
      if (copyRes && copyRes.ok && copyRes.result?.message_id) {
        await saveMsgMap(dbUrl, basePath, botId, forumGroupId, copyRes.result.message_id, p.id);
      }
      return;
    }
  }

  // MODE B: ADMIN DIRECT MESSAGE RELAY (Owner + All Staff Admins with `reply` permission!)
  const recipients = [String(b.owner || b.adminId || MASTER_ADMIN)];
  for (const stf of getStaffList(b)) {
    if (stf && stf.id && stf.perms && stf.perms.reply && !recipients.includes(String(stf.id))) {
      recipients.push(String(stf.id));
    }
  }

  await Promise.all(
    recipients.map(async (adminChatId) => {
      if (msgObj.text) {
        const fullCard = `${headerCard}\n\n💬 <b>Message:</b>\n${escHtml(msgObj.text)}`;
        const sRes = await sendBotMsg(token, adminChatId, fullCard, actionBar, null, false);
        if (sRes && sRes.ok && sRes.result?.message_id) {
          await saveMsgMap(dbUrl, basePath, botId, adminChatId, sRes.result.message_id, p.id);
        }
      } else {
        // Send user header card + copy original Photo/Video/File/Voice/Sticker cleanly!
        const hRes = await sendBotMsg(token, adminChatId, headerCard, actionBar, null, false);
        const cRes = await copyBotMessage(token, adminChatId, p.id, msgObj.message_id, null, false);
        const mapJobs = [];
        if (hRes && hRes.ok && hRes.result?.message_id) mapJobs.push(saveMsgMap(dbUrl, basePath, botId, adminChatId, hRes.result.message_id, p.id));
        if (cRes && cRes.ok && cRes.result?.message_id) mapJobs.push(saveMsgMap(dbUrl, basePath, botId, adminChatId, cRes.result.message_id, p.id));
        await Promise.all(mapJobs);
      }
    })
  );
}

/**
 * Relays Admin/Staff reply back to target User (supports Quick Reply Shortcuts + ALL Media!)
 */
async function deliverAdminReplyToUser(dbUrl, basePath, token, b, targetUid, adminMsgObj, adminName) {
  const protect = Boolean(b.antiScreenshot);
  const rawUser = await loadUserFast(dbUrl, basePath, targetUid);
  const targetP = initUser(rawUser, targetUid, "User " + targetUid, "");

  // Check Premium #3: Quick Reply Shortcut expansion (e.g. `/upi`, `/wait`, `/done`)
  const rawTxt = String(adminMsgObj.text || "").trim();
  if (rawTxt && isPremiumActive(b) && b.quickReplies && typeof b.quickReplies === "object") {
    const qrKey = sanitizeKey(rawTxt.toLowerCase());
    const qr = b.quickReplies[qrKey];
    if (qr) {
      const expanded = String(qr.reply || "").replace(/\{name\}/gi, escHtml(targetP.name));
      appendChatLog(targetP, `👨‍💻 ${adminName}`, expanded);
      await Promise.all([
        saveUserFast(dbUrl, basePath, targetUid, targetP),
        qr.photo
          ? sendBotPhoto(token, targetUid, qr.photo, `👨‍💻 <b>Support Team:</b>\n\n${expanded}`, null, null, protect)
          : sendBotMsg(token, targetUid, `👨‍💻 <b>Support Team:</b>\n\n${expanded}`, null, null, protect)
      ]);
      return { ok: true, expandedShortcut: qr.trigger };
    }
  }

  const desc = describeIncomingMessage(adminMsgObj);
  appendChatLog(targetP, `👨‍💻 ${adminName}`, desc.preview);

  let sendRes;
  if (adminMsgObj.text) {
    sendRes = await sendBotMsg(
      token,
      targetUid,
      `👨‍💻 <b>Support Team:</b>\n━━━━━━━━━━━━━━━━━━━━\n${escHtml(adminMsgObj.text)}`,
      null,
      null,
      protect
    );
  } else {
    sendRes = await copyBotMessage(token, targetUid, adminMsgObj.chat.id, adminMsgObj.message_id, null, protect);
  }

  await saveUserFast(dbUrl, basePath, targetUid, targetP);
  return { ok: Boolean(sendRes && sendRes.ok), targetName: targetP.name };
}

// ============================================================================
// 9. BROADCAST ENGINE (FAST PARALLEL CHUNKS + SCHEDULED CRON)
// ============================================================================
async function runBroadcastNow(token, b, playersMap, bObj) {
  const ids = Object.keys(playersMap || {});
  const caption = `📢 <b>OFFICIAL ANNOUNCEMENT</b>\n━━━━━━━━━━━━━━━━━━━━\n${bObj.text || ""}`;
  const markup = bObj.btnText && bObj.btnUrl ? { inline_keyboard: [[{ text: bObj.btnText, url: bObj.btnUrl }]] } : null;
  const protect = Boolean(b.antiScreenshot);

  let sent = 0;
  for (let i = 0; i < ids.length; i += 15) {
    const chunk = ids.slice(i, i + 15);
    await Promise.all(
      chunk.map((uId) => {
        if (bObj.videoId) return sendBotVideo(token, uId, bObj.videoId, caption, markup, null, protect);
        if (bObj.photoId) return sendBotPhoto(token, uId, bObj.photoId, caption, markup, null, protect);
        return sendBotMsg(token, uId, caption, markup, null, protect);
      })
    );
    sent += chunk.length;
  }
  return sent;
}

async function runGlobalCronBroadcasts() {
  let ran = 0;
  const allBots = (await fbRequest(PRIMARY_FIREBASE_URL, "kumar_cloud/bots", "GET")) || {};
  const now = Date.now();
  for (const bId of Object.keys(allBots)) {
    const node = allBots[bId];
    if (!node?.botConfig?.token || !node.scheduledBroadcasts) continue;
    const b = node.botConfig;
    for (const sId of Object.keys(node.scheduledBroadcasts)) {
      const item = node.scheduledBroadcasts[sId];
      if (!item || item.status !== "SCHEDULED" || now < numOrDef(item.sendAtEpoch, 0)) continue;
      item.status = "SENT";
      await fbRequest(PRIMARY_FIREBASE_URL, `kumar_cloud/bots/${bId}/scheduledBroadcasts/${sId}`, "PUT", item);
      const sent = await runBroadcastNow(b.token, b, node.playersMap || {}, item);
      ran++;
      if (b.owner) await sendBotMsg(b.token, b.owner, `✅ <b>Scheduled Broadcast #${sId} delivered to ${sent} users!</b>`);
    }
  }
  return ran;
}

// ============================================================================
// 10. USER INITIALIZER
// ============================================================================
function initUser(existing, uid, name, uname) {
  const s = String(uid);
  if (!existing) {
    return {
      id: s,
      name: name || "User " + s,
      username: uname || "",
      lang: "en",
      category: DEFAULT_CATEGORIES[0],
      ticketId: "",
      ticketStatus: "OPEN",
      topicId: 0,
      aiMode: false,
      banned: false,
      notes: "",
      msgCount: 0,
      lastMsgAt: 0,
      fjVerifiedAt: 0,
      mutedUntil: 0,
      msgTs: [],
      state: "IDLE",
      chatHistory: [],
      joinedAt: new Date().toLocaleDateString("en-IN")
    };
  }
  const p = existing;
  if (name && name !== "User") p.name = name;
  if (uname !== undefined) p.username = uname;
  if (!p.lang || !LANG[p.lang]) p.lang = "en";
  if (!Array.isArray(p.chatHistory)) p.chatHistory = [];
  if (!Array.isArray(p.msgTs)) p.msgTs = [];
  if (!p.state) p.state = "IDLE";
  return p;
}

// ============================================================================
// 11. MAIN VERCEL SERVERLESS HANDLER (api/bot3.js)
// ============================================================================
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const host = req.headers?.host || "kumartelegrambot.vercel.app";
  const pathOnly = (req.url || "/api/bot3").split("?")[0];
  const dynamicWebhookBase = `https://${host}${pathOnly}`;

  if (req.method === "GET") {
    if (req.query?.cron === "1") {
      const ran = await runGlobalCronBroadcasts();
      return res.status(200).json({ ok: true, cron: true, broadcastsSent: ran, timeIST: formatIstShort(Date.now()) });
    }
    return res.status(200).json({
      ok: true,
      endpoint: dynamicWebhookBase,
      botType: BOT_TYPE_TAG,
      engine: "Kurmurya TURBO Livegram Pro — 24/7 Support, Forum Topics & AI OS (api/bot3.js)",
      status: "24/7_TURBO_ONLINE"
    });
  }

  const botId = req.query?.botId ? String(req.query.botId).trim() : "";
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

  // --------------------------------------------------------------------------
  // A. MAKER BOT APIs: set_premium, connect_bot, delete_bot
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
            ? `👑 <b>LIVEGRAM PRO PREMIUM ACTIVATED ON @${escHtml(cfg.username)}!</b>\n💎 Plan: <code>${days > 0 ? days + " Days" : "LIFETIME"}</code>\n✅ Forum Topics, AI Support, Quick Replies, Scheduled Media Broadcasts, Working Hours & Export Unlocked!`
            : `ℹ️ <b>Premium deactivated on @${escHtml(cfg.username)}.</b>`,
          buildAdminMainKeyboard(cfg, true),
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
      const uname = meRes.result.username || "LiveSupportBot";
      const bName = meRes.result.first_name || "Livegram Support Bot";
      const whUrl = `${dynamicWebhookBase}?botId=${encodeURIComponent(bId)}`;

      await tgPost(token, "setWebhook", {
        url: whUrl,
        drop_pending_updates: true,
        allowed_updates: ["message", "edited_message", "callback_query"]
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
        welcomeText: keep ? String(keep.welcomeText || "") : "",
        welcomePhoto: keep ? String(keep.welcomePhoto || "") : "",
        welcomeVideo: keep ? String(keep.welcomeVideo || "") : "",
        hideWatermark: keep ? Boolean(keep.hideWatermark) : false,
        antiScreenshot: keep ? Boolean(keep.antiScreenshot) : false,
        antiSpamEnabled: keep ? keep.antiSpamEnabled !== false : true,
        blockLinks: keep ? Boolean(keep.blockLinks) : false,
        badWords: keep && Array.isArray(keep.badWords) ? keep.badWords : [],
        forumGroupId: keep ? String(keep.forumGroupId || "") : "",
        categories: keep && Array.isArray(keep.categories) ? keep.categories : DEFAULT_CATEGORIES,
        staffAdmins: keep && Array.isArray(keep.staffAdmins) ? keep.staffAdmins : [],
        channels: keep && Array.isArray(keep.channels) ? keep.channels : [],
        autoReplies: keep && keep.autoReplies ? keep.autoReplies : {},
        quickReplies: keep && keep.quickReplies ? keep.quickReplies : {},
        workingHours: keep && keep.workingHours ? keep.workingHours : { enabled: false, startHour: 10, endHour: 22, awayMsg: "" },
        aiSupport: keep && keep.aiSupport ? keep.aiSupport : { enabled: false, apiKey: "", model: "gemini-3.5-flash-lite", systemPrompt: "" },
        totalMessages: keep ? numOrDef(keep.totalMessages, 0) : 0,
        totalTickets: keep ? numOrDef(keep.totalTickets, 0) : 0,
        closedTickets: keep ? numOrDef(keep.closedTickets, 0) : 0,
        ratingSum: keep ? numOrDef(keep.ratingSum, 0) : 0,
        ratingCount: keep ? numOrDef(keep.ratingCount, 0) : 0
      };

      const nodeToSave = {
        botConfig: cfg,
        playersMap: !isSwitching && existing?.playersMap ? existing.playersMap : {},
        msgMap: !isSwitching && existing?.msgMap ? existing.msgMap : {},
        topicMap: !isSwitching && existing?.topicMap ? existing.topicMap : {},
        scheduledBroadcasts: !isSwitching && existing?.scheduledBroadcasts ? existing.scheduledBroadcasts : {}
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
        `💬 <b>YOUR 24/7 LIVEGRAM PRO SUPPORT BOT IS LIVE!</b>\n━━━━━━━━━━━━━━━━━━━━\n🤖 <b>Bot:</b> ${escHtml(bName)} (@${escHtml(uname)})\n👑 <b>Owner ID:</b> <code>${owner}</code>\n💎 <b>Plan:</b> ${cfg.isPremium ? "👑 PREMIUM PRO" : "🟢 STANDARD"}\n\n👇 Send <b>/start</b> to open your <b>👑 Admin Panel</b>!`,
        buildAdminMainKeyboard(cfg, true),
        TG_EFFECTS.PARTY
      );

      return res.status(200).json({ success: true, botId: bId, botName: bName, botUsername: uname, isPremium: cfg.isPremium, webhookUrl: whUrl });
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
  // B. 24/7 TELEGRAM WEBHOOK HANDLER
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
    const botUsername = String(b.username || "LiveSupportBot").replace(/^@/, "");
    const ownerId = String(b.owner || b.adminId || MASTER_ADMIN);
    const prem = isPremiumActive(b);

    const isCb = Boolean(upd.callback_query);
    const fromObj = isCb ? upd.callback_query.from : upd.message?.from;
    if (!fromObj) return res.status(200).send("OK");

    const cUid = String(fromObj.id);
    const cName = ((fromObj.first_name || "") + (fromObj.last_name ? " " + fromObj.last_name : "")).trim().replace(/[<>]/g, "") || "User";
    const cUname = fromObj.username || "";
    const isOwner = isBotOwner(b, cUid);
    const isAdmin = hasAdminPerm(b, cUid, "");

    // ========================================================================
    // B1. FORUM GROUP TOPICS HANDLER (SUPERGROUP MESSAGES FROM ADMINS!)
    // ========================================================================
    if (!isCb && upd.message.chat && (upd.message.chat.type === "supergroup" || upd.message.chat.type === "group")) {
      const gChatId = String(upd.message.chat.id);
      const gText = String(upd.message.text || "").trim();

      // Owner sends `/linkgroup` inside a Topics-enabled Supergroup to connect Forum Mode!
      if (gText.startsWith("/linkgroup") && isOwner) {
        if (!prem && cUid !== MASTER_ADMIN) {
          await sendBotMsg(token, gChatId, `💎 Forum Group Topics Mode requires <b>Premium Pro</b>!`);
          return res.status(200).send("OK");
        }
        b.forumGroupId = gChatId;
        await saveBotConfig(dbUrl, basePath, botId, b);
        await sendBotMsg(
          token,
          gChatId,
          `🧵 <b>FORUM SUPPORT GROUP LINKED SUCCESSFULLY!</b>\n━━━━━━━━━━━━━━━━━━━━\nGroup ID: <code>${gChatId}</code>\n✅ Every user who messages @${escHtml(botUsername)} will now get their own dedicated Topic Thread here. Simply type inside any user's Topic to reply!`,
          null,
          null,
          false,
          upd.message.message_thread_id || null
        );
        return res.status(200).send("OK");
      }

      // Admin/Staff replying inside a linked Forum Group Topic!
      if (b.forumGroupId && String(b.forumGroupId) === gChatId && upd.message.message_thread_id && !fromObj.is_bot) {
        if (!hasAdminPerm(b, cUid, "reply")) return res.status(200).send("OK");
        const threadId = Number(upd.message.message_thread_id);
        const topicEntry = await fbRequest(dbUrl, `${basePath}/topicMap/${threadId}`, "GET");
        if (topicEntry && topicEntry.userId) {
          const repRes = await deliverAdminReplyToUser(dbUrl, basePath, token, b, topicEntry.userId, upd.message, cName);
          if (repRes.expandedShortcut) {
            await sendBotMsg(token, gChatId, `⚡ Quick Reply <code>${escHtml(repRes.expandedShortcut)}</code> sent!`, null, null, false, threadId);
          }
        }
      }
      return res.status(200).send("GROUP_OK");
    }

    // Load single user profile cleanly (~1KB read)
    const rawP = await loadUserFast(dbUrl, basePath, cUid);
    const p = initUser(rawP, cUid, cName, cUname);
    const protectUser = Boolean(b.antiScreenshot) && !isAdmin;
    const userKb = buildUserKeyboard(b, p, isAdmin);

    // ========================================================================
    // C. INLINE BUTTON CALLBACKS
    // ========================================================================
    if (isCb) {
      const cbq = upd.callback_query;
      const data = String(cbq.data || "").trim();
      const cbId = cbq.id;
      const msgId = cbq.message?.message_id;

      if (data === "FJ_CHECK") {
        const ok = await verifyForceJoinParallel(token, b, p, cUid, true);
        if (ok) {
          await Promise.all([
            saveUserFast(dbUrl, basePath, cUid, p),
            answerCb(token, cbId, "✅ Verified!", true),
            sendBotMsg(token, cUid, `✅ <b>Verified!</b> Send your message now:`, userKb, TG_EFFECTS.PARTY, protectUser)
          ]);
        } else {
          await answerCb(token, cbId, "❌ Join all channels first!", true);
        }
        return res.status(200).send("OK");
      }

      if (data.startsWith("SET_LANG|")) {
        const code = data.split("|")[1];
        if (LANG[code]) {
          p.lang = code;
          await Promise.all([
            saveUserFast(dbUrl, basePath, cUid, p),
            answerCb(token, cbId, LANG[code].badge, false),
            sendBotMsg(token, cUid, L(p, "langSet"), buildUserKeyboard(b, p, isAdmin), TG_EFFECTS.PARTY, protectUser)
          ]);
        }
        return res.status(200).send("OK");
      }

      if (data.startsWith("SET_CAT|")) {
        const cat = data.substring(8);
        p.category = cat;
        await Promise.all([
          saveUserFast(dbUrl, basePath, cUid, p),
          answerCb(token, cbId, cat, false),
          sendBotMsg(token, cUid, L(p, "catSet", { cat: escHtml(cat) }), userKb, null, protectUser)
        ]);
        return res.status(200).send("OK");
      }

      // Premium #7: Post-Chat 1–5 Star Rating Callback
      if (data.startsWith("RATE_TKT|")) {
        const pts = data.split("|");
        const stars = Math.min(5, Math.max(1, parseInt(pts[2], 10) || 5));
        b.ratingSum = numOrDef(b.ratingSum, 0) + stars;
        b.ratingCount = numOrDef(b.ratingCount, 0) + 1;
        await Promise.all([
          saveBotConfig(dbUrl, basePath, botId, b),
          answerCb(token, cbId, `⭐ ${stars}/5`, true),
          sendBotMsg(token, cUid, L(p, "rateThanks", { stars }), userKb, TG_EFFECTS.HEART, protectUser)
        ]);
        return res.status(200).send("OK");
      }

      // ---- ADMIN INLINE ACTIONS ON USER MESSAGE CARDS ----
      if (data.startsWith("ACT_REPLY|") && hasAdminPerm(b, cUid, "reply")) {
        const tUid = data.split("|")[1];
        p.state = "ADM_DIRECT_REPLY";
        p.tmpTargetUid = tUid;
        await Promise.all([
          saveUserFast(dbUrl, basePath, cUid, p),
          answerCb(token, cbId, "Send reply message now", false),
          sendBotMsg(token, cUid, `💬 <b>REPLYING TO USER <code>${tUid}</code></b>\n👇 Send text, photo, video, voice, file, or a Quick Reply shortcut (or tap ❌ Cancel):`, buildCancelKeyboard())
        ]);
        return res.status(200).send("OK");
      }

      if (data.startsWith("ACT_CLOSE|") && hasAdminPerm(b, cUid, "reply")) {
        const tUid = data.split("|")[1];
        const tp = initUser(await loadUserFast(dbUrl, basePath, tUid), tUid, "User " + tUid, "");
        const closedTkt = tp.ticketId || "TKT";
        tp.ticketStatus = "CLOSED";
        b.closedTickets = numOrDef(b.closedTickets, 0) + 1;

        const jobs = [
          saveUserFast(dbUrl, basePath, tUid, tp),
          saveBotConfig(dbUrl, basePath, botId, b),
          answerCb(token, cbId, `✅ Ticket #${closedTkt} Closed!`, true)
        ];

        // Premium #7: Send 1–5 Star Rating to User when Ticket Closes!
        const rateKb = prem
          ? {
              inline_keyboard: [[
                { text: "⭐ 1", callback_data: `RATE_TKT|${closedTkt}|1` },
                { text: "⭐ 2", callback_data: `RATE_TKT|${closedTkt}|2` },
                { text: "⭐ 3", callback_data: `RATE_TKT|${closedTkt}|3` },
                { text: "⭐ 4", callback_data: `RATE_TKT|${closedTkt}|4` },
                { text: "⭐ 5", callback_data: `RATE_TKT|${closedTkt}|5` }
              ]]
            }
          : null;

        jobs.push(sendBotMsg(token, tUid, L(tp, "ticketClosedUser", { ticket: closedTkt }), rateKb, TG_EFFECTS.PARTY, Boolean(b.antiScreenshot)));
        await Promise.all(jobs);
        return res.status(200).send("OK");
      }

      if (data.startsWith("ACT_HIST|") && isAdmin) {
        const tUid = data.split("|")[1];
        const tp = initUser(await loadUserFast(dbUrl, basePath, tUid), tUid, "User " + tUid, "");
        const hist = Array.isArray(tp.chatHistory) ? tp.chatHistory : [];
        let sb = `📜 <b>CHAT HISTORY — ${escHtml(tp.name)} (<code>${tUid}</code>)</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        if (hist.length === 0) sb += `<i>No chat history yet.</i>`;
        else hist.slice(0, 15).forEach((line) => { sb += `• ${escHtml(line)}\n`; });
        await Promise.all([answerCb(token, cbId, "Loaded history", false), sendBotMsg(token, cUid, sb)]);
        return res.status(200).send("OK");
      }

      if (data.startsWith("ACT_NOTE|") && isAdmin) {
        const tUid = data.split("|")[1];
        p.state = "ADM_SET_USER_NOTE";
        p.tmpTargetUid = tUid;
        await Promise.all([
          saveUserFast(dbUrl, basePath, cUid, p),
          answerCb(token, cbId, "Type private note", false),
          sendBotMsg(token, cUid, `📝 <b>SET PRIVATE ADMIN NOTE FOR <code>${tUid}</code></b>\n👇 Send note text (or <code>CLEAR</code>):`, buildCancelKeyboard())
        ]);
        return res.status(200).send("OK");
      }

      if (data.startsWith("ACT_BAN|") && hasAdminPerm(b, cUid, "ban")) {
        const tUid = data.split("|")[1];
        const tp = initUser(await loadUserFast(dbUrl, basePath, tUid), tUid, "User " + tUid, "");
        tp.banned = !tp.banned;
        await Promise.all([
          saveUserFast(dbUrl, basePath, tUid, tp),
          answerCb(token, cbId, tp.banned ? "🚫 User Blocked!" : "🔓 User Unblocked!", true),
          sendBotMsg(token, cUid, `✅ User <code>${tUid}</code> is now <b>${tp.banned ? "🚫 BLOCKED" : "🟢 UNBLOCKED"}</b>!`)
        ]);
        return res.status(200).send("OK");
      }

      await answerCb(token, cbId, "Done", false);
      return res.status(200).send("OK");
    }

    // ========================================================================
    // D. HANDLE PRIVATE MESSAGES (ADMIN SWIPE-REPLY -> USER, COMMANDS, RELAY)
    // ========================================================================
    const msgObj = upd.message;
    const text = String(msgObj.text || msgObj.caption || "").trim();
    const photoArr = msgObj.photo;
    const incomingPhotoId = Array.isArray(photoArr) && photoArr.length > 0 ? photoArr[photoArr.length - 1].file_id || "" : "";
    const incomingVideoId = msgObj.video?.file_id ? String(msgObj.video.file_id) : "";

    // 1. ADMIN SWIPE-REPLY TO ANY FORWARDED USER MESSAGE IN PRIVATE DM!
    if (isAdmin && msgObj.reply_to_message && hasAdminPerm(b, cUid, "reply")) {
      const repliedMsgId = msgObj.reply_to_message.message_id;
      const mappedUid = await lookupMsgMap(dbUrl, basePath, botId, cUid, repliedMsgId);
      if (mappedUid) {
        const repRes = await deliverAdminReplyToUser(dbUrl, basePath, token, b, mappedUid, msgObj, cName);
        await sendBotMsg(
          token,
          cUid,
          repRes.ok
            ? `✅ <b>Reply delivered to ${escHtml(repRes.targetName || mappedUid)}</b> (<code>${mappedUid}</code>)` + (repRes.expandedShortcut ? ` via <code>${escHtml(repRes.expandedShortcut)}</code>` : "")
            : `⚠️ Could not deliver reply (user may have blocked the bot).`
        );
        return res.status(200).send("REPLY_OK");
      }
    }

    // Ban & Anti-Spam Check for non-admins
    if (!isAdmin) {
      if (p.banned) {
        await sendBotMsg(token, cUid, L(p, "blockedMsg"), null, null, protectUser);
        return res.status(200).send("BANNED");
      }
      const spam = checkAntiSpam(b, p, false);
      if (spam.blocked) {
        await saveUserFast(dbUrl, basePath, cUid, p);
        if (!spam.silent) await sendBotMsg(token, cUid, L(p, "spamMsg", { secs: spam.secs }), null, null, protectUser);
        return res.status(200).send("SPAM");
      }
      const fjOk = await verifyForceJoinParallel(token, b, p, cUid, text.startsWith("/start"));
      if (!fjOk) {
        await saveUserFast(dbUrl, basePath, cUid, p);
        return res.status(200).send("FORCE_JOIN");
      }
    }

    // Cancel / Back Navigation
    if (text === "❌ Cancel" || text === "/cancel") {
      p.state = "IDLE";
      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        sendBotMsg(token, cUid, "❌ <b>Cancelled.</b>", isAdmin ? buildAdminMainKeyboard(b, isOwner) : userKb, null, protectUser)
      ]);
      return res.status(200).send("OK");
    }

    if (text === "🔙 Back to Admin Panel" && isAdmin) {
      p.state = "IDLE";
      await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `👑 <b>Admin Panel:</b>`, buildAdminMainKeyboard(b, isOwner))]);
      return res.status(200).send("OK");
    }

    if (text === "🔙 Back to User Menu" || text.startsWith("/start")) {
      p.state = "IDLE";
      const wm = prem && b.hideWatermark ? "" : `\n\n<i>⚡ Powered by Livegram Pro Engine</i>`;
      const customW = b.welcomeText
        ? b.welcomeText.replace(/\{name\}/gi, escHtml(cName)).replace(/\{userid\}/gi, cUid)
        : `╔══════════════════════╗\n  💬 <b>${L(p, "welcomeTitle")}</b>\n╚══════════════════════╝\n\n` +
          `👋 <b>Hello, ${escHtml(cName)}!</b>\n` +
          `${L(p, "welcomeBody")}\n\n` +
          `📂 <b>Active Category:</b> ${escHtml(p.category || getCategories(b)[0])}\n` +
          `🌐 <b>Language:</b> ${(LANG[p.lang] || LANG.en).badge}${wm}`;

      const jobs = [saveUserFast(dbUrl, basePath, cUid, p)];
      if (prem && b.welcomeVideo) jobs.push(sendBotVideo(token, cUid, b.welcomeVideo, customW, userKb, TG_EFFECTS.PARTY, protectUser));
      else if (prem && b.welcomePhoto) jobs.push(sendBotPhoto(token, cUid, b.welcomePhoto, customW, userKb, TG_EFFECTS.PARTY, protectUser));
      else jobs.push(sendBotMsg(token, cUid, customW, userKb, TG_EFFECTS.PARTY, protectUser));

      await Promise.all(jobs);
      return res.status(200).send("OK");
    }

    // ---- USER MENU BUTTONS (LOCALIZED EN / MR / HI!) ----
    if (isLocalizedButton(text, "btnHelp") || text === "/help") {
      await sendBotMsg(token, cUid, L(p, "helpBody"), userKb, null, protectUser);
      return res.status(200).send("OK");
    }

    if (isLocalizedButton(text, "btnLang") || text === "/lang") {
      await sendBotMsg(
        token,
        cUid,
        L(p, "langPrompt"),
        {
          inline_keyboard: [[
            { text: "🇬🇧 English", callback_data: "SET_LANG|en" },
            { text: "🇮🇳 मराठी", callback_data: "SET_LANG|mr" },
            { text: "🇮🇳 हिंदी", callback_data: "SET_LANG|hi" }
          ]]
        },
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (isLocalizedButton(text, "btnCat")) {
      const cats = getCategories(b);
      const ikb = cats.map((c) => [{ text: c, callback_data: `SET_CAT|${c}` }]);
      await sendBotMsg(token, cUid, L(p, "catPrompt"), { inline_keyboard: ikb }, null, protectUser);
      return res.status(200).send("OK");
    }

    if (isLocalizedButton(text, "btnTicket")) {
      await sendBotMsg(
        token,
        cUid,
        `🎫 <b>MY SUPPORT TICKET STATUS</b>\n━━━━━━━━━━━━━━━━━━━━\n🆔 <b>Ticket ID:</b> <code>${escHtml(p.ticketId || "No Active Ticket")}</code>\n📌 <b>Status:</b> <b>${p.ticketStatus === "CLOSED" ? "✅ CLOSED" : "🟢 OPEN"}</b>\n📂 <b>Department:</b> ${escHtml(p.category || getCategories(b)[0])}\n💬 <b>Messages Sent:</b> <code>${numOrDef(p.msgCount, 0)}</code>`,
        userKb,
        null,
        protectUser
      );
      return res.status(200).send("OK");
    }

    if (isLocalizedButton(text, "btnAi")) {
      p.aiMode = true;
      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        sendBotMsg(token, cUid, L(p, "aiWelcome"), buildUserKeyboard(b, p, isAdmin), TG_EFFECTS.FIRE, protectUser)
      ]);
      return res.status(200).send("OK");
    }

    if (isLocalizedButton(text, "btnHuman")) {
      p.aiMode = false;
      await Promise.all([
        saveUserFast(dbUrl, basePath, cUid, p),
        sendBotMsg(token, cUid, L(p, "humanSwitched"), buildUserKeyboard(b, p, isAdmin), TG_EFFECTS.LIKE, protectUser)
      ]);
      return res.status(200).send("OK");
    }

    // ========================================================================
    // E. ADMIN PANEL HUB NAVIGATION & CONTROLS
    // ========================================================================
    if (isAdmin) {
      if (text === "👑 Admin Panel" || text === "/admin") {
        p.state = "IDLE";
        const avgRating = b.ratingCount > 0 ? `${(b.ratingSum / b.ratingCount).toFixed(1)}/5 ⭐` : "No ratings";
        await Promise.all([
          saveUserFast(dbUrl, basePath, cUid, p),
          sendBotMsg(
            token,
            cUid,
            `╔══════════════════════╗\n   👑 <b>LIVEGRAM PRO ADMIN</b>\n╚══════════════════════╝\n\n` +
              `💎 <b>Plan:</b> ${prem ? "👑 <b>PREMIUM PRO</b>" : "🟢 <b>STANDARD</b>"}\n` +
              `🧵 <b>Forum Group:</b> ${b.forumGroupId ? `<code>${b.forumGroupId}</code> 🟢` : "DM Relay Mode"}\n` +
              `👥 <b>Staff Admins:</b> <code>${getStaffList(b).length}</code> | ⭐ <b>Rating:</b> <code>${avgRating}</code>\n` +
              `🎫 <b>Tickets:</b> <code>${numOrDef(b.totalTickets, 0)}</code> (✅ ${numOrDef(b.closedTickets, 0)} Closed)`,
            buildAdminMainKeyboard(b, isOwner),
            TG_EFFECTS.FIRE
          )
        ]);
        return res.status(200).send("OK");
      }

      if (text === "📊 Dashboard & Analytics") {
        sendChatAction(token, cUid, "typing");
        const allUsers = Object.values((await fbRequest(dbUrl, `${basePath}/playersMap`, "GET")) || {});
        const openTkts = allUsers.filter((u) => u && u.ticketId && u.ticketStatus !== "CLOSED").length;
        const bannedCnt = allUsers.filter((u) => u && u.banned).length;
        const avgR = b.ratingCount > 0 ? `${(b.ratingSum / b.ratingCount).toFixed(2)}/5 ⭐ (${b.ratingCount})` : "N/A";
        await sendBotMsg(
          token,
          cUid,
          `📊 <b>LIVEGRAM ANALYTICS DASHBOARD</b>\n━━━━━━━━━━━━━━━━━━━━\n` +
            `👥 <b>Total Users:</b> <code>${allUsers.length}</code> (🚫 ${bannedCnt} Blocked)\n` +
            `💬 <b>Total Messages Relayed:</b> <code>${numOrDef(b.totalMessages, 0)}</code>\n` +
            `🎫 <b>Tickets:</b> 🟢 ${openTkts} Open | ✅ ${numOrDef(b.closedTickets, 0)} Closed\n` +
            `⭐ <b>Support Satisfaction:</b> <code>${avgR}</code>\n` +
            `🤖 <b>Auto-Replies:</b> <code>${Object.keys(b.autoReplies || {}).length}</code> | ⚡ <b>Quick Replies:</b> <code>${Object.keys(b.quickReplies || {}).length}</code>`,
          buildAdminMainKeyboard(b, isOwner)
        );
        return res.status(200).send("OK");
      }

      if (text === "🔎 Search Users & History") {
        p.state = "ADM_SEARCH_USER";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🔎 <b>SEARCH USER</b>\n👇 Send User ID, Name, or <code>@username</code>:`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      if (text === "📢 Broadcast & Schedule") {
        if (!hasAdminPerm(b, cUid, "broadcast")) { await sendBotMsg(token, cUid, `🔒 You don't have Broadcast permission!`, buildAdminMainKeyboard(b, isOwner)); return res.status(200).send("OK"); }
        p.state = "ADM_BCAST_MEDIA";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📢 <b>PRO BROADCAST (STEP 1 OF 3)</b>\n👇 Send Text, Photo+Caption, or Video+Caption:`, buildCancelKeyboard())]);
        return res.status(200).send("OK");
      }

      if (text === "⚡ Quick Replies List") {
        const qrs = b.quickReplies || {};
        let sb = `⚡ <b>SAVED QUICK REPLY SHORTCUTS</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        const keys = Object.keys(qrs);
        if (keys.length === 0) sb += `<i>None added yet.</i>`;
        else keys.forEach((k) => { sb += `• <code>${escHtml(qrs[k].trigger)}</code> ➔ ${escHtml(String(qrs[k].reply).slice(0, 60))}\n`; });
        await sendBotMsg(token, cUid, sb, buildAdminMainKeyboard(b, isOwner));
        return res.status(200).send("OK");
      }

      if (isOwner) {
        if (text === "💎 Unlock Premium" || text === "👑 Premium Pro (ACTIVE)") {
          if (prem) {
            await sendBotMsg(token, cUid, `👑 <b>LIVEGRAM PREMIUM PRO ACTIVE!</b>\nAll 10 Premium Modules Unlocked!`, buildAdminMainKeyboard(b, true), TG_EFFECTS.PARTY);
            return res.status(200).send("OK");
          }
          p.state = "ADM_PREM_KEY";
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `💎 Send Premium Activation Key (or unlock via Main Bot Maker):`, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        if (text === "🤖 Auto-Reply, Quick & AI") { await sendBotMsg(token, cUid, `🤖 <b>AUTOMATION, QUICK REPLIES & AI HUB</b>`, buildAdminAutomationKeyboard(b)); return res.status(200).send("OK"); }
        if (text === "👥 Staff Admins & Forum") { await sendBotMsg(token, cUid, `👥 <b>MULTI-ADMIN STAFF & FORUM GROUP HUB</b>`, buildAdminStaffForumKeyboard(b)); return res.status(200).send("OK"); }
        if (text === "🛡️ Security, Hours & Export") { await sendBotMsg(token, cUid, `🛡️ <b>SECURITY, WORKING HOURS & EXPORT HUB</b>`, buildAdminSecurityKeyboard(b)); return res.status(200).send("OK"); }

        if (text === "📂 Categories & Welcome") {
          p.state = "ADM_CAT_OR_WELCOME";
          await Promise.all([
            saveUserFast(dbUrl, basePath, cUid, p),
            sendBotMsg(
              token,
              cUid,
              `📂 <b>CATEGORIES & WELCOME EDITOR</b>\nCurrent Categories: <code>${escHtml(getCategories(b).join(", "))}</code>\n\n` +
                `• To update <b>Welcome Text/Photo/Video</b>: Send <code>WELCOME | Your HTML text</code> (attach Photo/Video if Premium!)\n` +
                `• To set <b>Categories</b>: Send <code>CATS | Cat 1, Cat 2, Cat 3</code>`,
              buildCancelKeyboard()
            )
          ]);
          return res.status(200).send("OK");
        }

        if (text === "💬 Manage Auto-Replies") {
          p.state = "ADM_AUTOREPLY";
          const ar = b.autoReplies || {};
          let sb = `💬 <b>KEYWORD AUTO-REPLIES (${Object.keys(ar).length})</b>\n`;
          Object.keys(ar).forEach((k) => { sb += `• <code>${escHtml(ar[k].keyword)}</code> ➔ ${escHtml(String(ar[k].reply).slice(0, 45))}\n`; });
          sb += `\n👇 Send <code>KEYWORD | REPLY TEXT</code> (or <code>DEL keyword</code>):`;
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, sb, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        if (text === "⚡ Quick Reply Shortcuts") {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "Quick Reply Shortcuts"); return res.status(200).send("OK"); }
          p.state = "ADM_QUICKREPLY";
          const qr = b.quickReplies || {};
          let sb = `⚡ <b>QUICK REPLY SHORTCUTS (${Object.keys(qr).length})</b>\n`;
          Object.keys(qr).forEach((k) => { sb += `• <code>${escHtml(qr[k].trigger)}</code> ➔ ${escHtml(String(qr[k].reply).slice(0, 45))}\n`; });
          sb += `\n👇 Send <code>/shortcut | Full Reply Text</code> (attach Photo optional!) or <code>DEL /shortcut</code>:`;
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, sb, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        if (text.startsWith("🤖 AI Support:")) {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "AI Auto-Support"); return res.status(200).send("OK"); }
          if (!b.aiSupport) b.aiSupport = { enabled: false, apiKey: "", model: "gemini-3.5-flash-lite", systemPrompt: "" };
          b.aiSupport.enabled = !b.aiSupport.enabled;
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🤖 AI Support: ${b.aiSupport.enabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminAutomationKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (text === "🔑 Setup AI Key & Model") {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "AI Auto-Support"); return res.status(200).send("OK"); }
          p.state = "ADM_AI_KEY";
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🔑 Send your Google Gemini API Key (or <code>KEEP</code>):`, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        // ---- STAFF ADMINS & FORUM GROUP ----
        if (text === "➕ Add Staff Admin") {
          p.state = "ADM_ADD_STAFF";
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `➕ Send <code>USER_ID StaffName</code> (e.g. <code>8595367814 Rahul</code>):`, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        if (text === "👥 Staff Admins List") {
          const list = getStaffList(b);
          let sb = `👥 <b>STAFF ADMINS (${list.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
          if (list.length === 0) sb += `<i>Only Owner is active.</i>`;
          else list.forEach((s, i) => {
            const pFlags = Object.keys(s.perms || {}).filter((k) => s.perms[k]).join(", ") || "None";
            sb += `${i + 1}. <b>${escHtml(s.name)}</b> (<code>${s.id}</code>)\n   ┗ Perms: <code>${pFlags}</code>\n`;
          });
          await sendBotMsg(token, cUid, sb, buildAdminStaffForumKeyboard(b));
          return res.status(200).send("OK");
        }

        if (text === "⚙️ Edit Staff Permissions") {
          p.state = "ADM_EDIT_STAFF_PERM";
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `⚙️ Send <code>USER_ID PERM</code> (Perms: <code>reply</code>, <code>ban</code>, <code>broadcast</code>, <code>manage</code>)\nExample: <code>8595367814 broadcast</code> (toggles ON/OFF):`, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        if (text === "🗑️ Remove Staff Admin") {
          p.state = "ADM_REM_STAFF";
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🗑️ Send Staff User ID to remove:`, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        if (text.startsWith("🧵 ")) {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "Forum Group Topics Mode"); return res.status(200).send("OK"); }
          await sendBotMsg(
            token,
            cUid,
            `🧵 <b>HOW TO LINK FORUM GROUP (TOPICS MODE)</b>\n━━━━━━━━━━━━━━━━━━━━\n` +
              `1️⃣ Create a Telegram Group & turn <b>Topics ON</b> in Group Settings.\n` +
              `2️⃣ Add <b>@${escHtml(botUsername)}</b> as an <b>Admin</b> (with "Manage Topics" permission).\n` +
              `3️⃣ Inside that Group, send <code>/linkgroup</code>!\n\n` +
              `Current Linked Group: <code>${escHtml(b.forumGroupId || "None")}</code>`,
            buildAdminStaffForumKeyboard(b)
          );
          return res.status(200).send("OK");
        }

        if (text === "🔌 Unlink Forum Group") {
          b.forumGroupId = "";
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🔌 Forum Group unlinked. Switched back to Admin DM Relay Mode!`, buildAdminStaffForumKeyboard(b))]);
          return res.status(200).send("OK");
        }

        // ---- SECURITY, WORKING HOURS & EXPORT ----
        if (text.startsWith("🛡️ Anti-Screenshot:")) {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "Anti-Screenshot"); return res.status(200).send("OK"); }
          b.antiScreenshot = !b.antiScreenshot;
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🛡️ Anti-Screenshot: ${b.antiScreenshot ? "🟢 ON" : "🔴 OFF"}`, buildAdminSecurityKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (text.startsWith("🚦 Anti-Spam:")) {
          b.antiSpamEnabled = b.antiSpamEnabled === false ? true : false;
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🚦 Anti-Spam: ${b.antiSpamEnabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminSecurityKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (text.startsWith("🔗 Block Links:")) {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "Link & Bad-Word Filter"); return res.status(200).send("OK"); }
          b.blockLinks = !b.blockLinks;
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🔗 Block Links: ${b.blockLinks ? "🟢 ON" : "🔴 OFF"}`, buildAdminSecurityKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (text === "🤬 Bad Words Filter") {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "Bad Words Filter"); return res.status(200).send("OK"); }
          p.state = "ADM_SET_BADWORDS";
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🤬 Current: <code>${escHtml((b.badWords || []).join(", ") || "None")}</code>\n👇 Send comma-separated words (e.g. <code>scam, fraud, spam</code>) or <code>CLEAR</code>:`, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        if (text.startsWith("🕒 Working Hours:")) {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "Working Hours Auto-Away"); return res.status(200).send("OK"); }
          if (!b.workingHours) b.workingHours = { enabled: false, startHour: 10, endHour: 22, awayMsg: "" };
          b.workingHours.enabled = !b.workingHours.enabled;
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🕒 Working Hours Auto-Away: ${b.workingHours.enabled ? "🟢 ON" : "🔴 OFF"}`, buildAdminSecurityKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (text === "⏰ Set Hours & Away Msg") {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "Working Hours"); return res.status(200).send("OK"); }
          p.state = "ADM_SET_WHOURS";
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `⏰ Send <code>START_HR END_HR | Away Message</code> (24h IST)\nExample: <code>10 22 | We are offline! Back at 10 AM IST.</code>`, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        if (text === "📢 Add Force Channel") {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "Unlimited Force-Join Channels"); return res.status(200).send("OK"); }
          p.state = "ADM_ADD_FJ";
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📢 Send <code>@channel</code> OR <code>-100ID https://t.me/+INVITE</code>:`, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        if (text === "🗑️ Clear Force Channels") {
          b.channels = [];
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🗑️ All Force-Join Channels Cleared!`, buildAdminSecurityKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (text.startsWith("🏷️ Watermark:")) {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "Remove Watermark"); return res.status(200).send("OK"); }
          b.hideWatermark = !b.hideWatermark;
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), sendBotMsg(token, cUid, `🏷️ Watermark: ${b.hideWatermark ? "👑 HIDDEN" : "VISIBLE"}`, buildAdminSecurityKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (text === "🚫 Block / Unblock User") {
          p.state = "ADM_BAN_MANUAL";
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🚫 Send User ID to Block/Unblock:`, buildCancelKeyboard())]);
          return res.status(200).send("OK");
        }

        if (text === "💾 Export JSON Backup" || text === "📑 Export Users CSV") {
          if (!prem && cUid !== MASTER_ADMIN) { await sendPremiumLockMsg(token, cUid, b, "1-Click Backup & Export"); return res.status(200).send("OK"); }
          sendChatAction(token, cUid, "upload_document");
          if (text === "📑 Export Users CSV") {
            const allP = (await fbRequest(dbUrl, `${basePath}/playersMap`, "GET")) || {};
            let csv = "UserID,Name,Username,Language,Category,TicketID,Status,Messages,Blocked,Notes\n";
            for (const u of Object.values(allP)) {
              if (!u) continue;
              csv += `"${u.id}","${String(u.name || "").replace(/"/g, "")}","${u.username || ""}","${u.lang || "en"}","${u.category || ""}","${u.ticketId || ""}","${u.ticketStatus || ""}",${numOrDef(u.msgCount, 0)},${Boolean(u.banned)},"${String(u.notes || "").replace(/"/g, "")}"\n`;
            }
            await sendDocumentFile(token, cUid, `livegram_users_${botUsername}.csv`, csv, "text/csv", `📑 <b>USERS CSV EXPORT (${Object.keys(allP).length} Users)</b>`);
            return res.status(200).send("OK");
          }
          const full = (await fbRequest(dbUrl, basePath, "GET")) || {};
          if (full.botConfig) full.botConfig = { ...full.botConfig, token: "[REDACTED]" };
          await sendDocumentFile(token, cUid, `livegram_backup_${botUsername}.json`, JSON.stringify(full, null, 2), "application/json", `💾 <b>CLOUD JSON BACKUP COMPLETE!</b>`);
          return res.status(200).send("OK");
        }
      }
    }

    // ========================================================================
    // F. ADMIN MULTI-STEP INPUT WORKFLOWS
    // ========================================================================
    const st = String(p.state || "IDLE").toUpperCase();

    if (isAdmin && st !== "IDLE") {
      if (st === "ADM_DIRECT_REPLY") {
        const tUid = String(p.tmpTargetUid || "");
        p.state = "IDLE";
        const [repRes] = await Promise.all([
          deliverAdminReplyToUser(dbUrl, basePath, token, b, tUid, msgObj, cName),
          saveUserFast(dbUrl, basePath, cUid, p)
        ]);
        await sendBotMsg(token, cUid, repRes.ok ? `✅ <b>Reply sent to <code>${tUid}</code>!</b>` : `⚠️ Failed to deliver reply.`, buildAdminMainKeyboard(b, isOwner));
        return res.status(200).send("OK");
      }

      if (st === "ADM_SET_USER_NOTE") {
        const tUid = String(p.tmpTargetUid || "");
        p.state = "IDLE";
        const tp = initUser(await loadUserFast(dbUrl, basePath, tUid), tUid, "User " + tUid, "");
        tp.notes = text.toUpperCase() === "CLEAR" ? "" : text;
        await Promise.all([saveUserFast(dbUrl, basePath, tUid, tp), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `📝 Note updated for <code>${tUid}</code>!`, buildAdminMainKeyboard(b, isOwner))]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_SEARCH_USER") {
        p.state = "IDLE";
        const q = text.toLowerCase().replace("@", "");
        const allP = Object.values((await fbRequest(dbUrl, `${basePath}/playersMap`, "GET")) || {});
        const hits = allP.filter((u) => u && (String(u.id) === q || String(u.name || "").toLowerCase().includes(q) || String(u.username || "").toLowerCase().includes(q))).slice(0, 5);
        await saveUserFast(dbUrl, basePath, cUid, p);

        if (hits.length === 0) {
          await sendBotMsg(token, cUid, `📭 No users matched <code>${escHtml(text)}</code>.`, buildAdminMainKeyboard(b, isOwner));
          return res.status(200).send("OK");
        }
        await Promise.all(
          hits.map((u) =>
            sendBotMsg(
              token,
              cUid,
              `👤 <b>${escHtml(u.name)}</b> (${u.username ? "@" + escHtml(u.username) : "None"})\n🆔 <code>${u.id}</code> | 🎫 <code>${escHtml(u.ticketId || "None")}</code> (${u.ticketStatus || "OPEN"})\n💬 Msgs: <code>${numOrDef(u.msgCount, 0)}</code> | Status: ${u.banned ? "🚫 Blocked" : "🟢 Active"}\n📝 Note: <i>${escHtml(u.notes || "None")}</i>`,
              buildIncomingUserActionBar(u)
            )
          )
        );
        return res.status(200).send("OK");
      }

      if (st === "ADM_BCAST_MEDIA") {
        p.tmpBText = text; p.tmpBPhoto = incomingPhotoId; p.tmpBVideo = incomingVideoId;
        p.state = "ADM_BCAST_BTN";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🔘 <b>STEP 2 OF 3:</b> Send <code>Btn Text | https://link</code> or <code>SKIP</code>:`, { keyboard: [[{ text: "SKIP" }, { text: "❌ Cancel" }]], resize_keyboard: true })]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_BCAST_BTN") {
        p.tmpBBtnT = ""; p.tmpBBtnU = "";
        if (text.toUpperCase() !== "SKIP" && text.includes("|")) {
          const pts = text.split("|");
          p.tmpBBtnT = pts[0].trim(); p.tmpBBtnU = pts.slice(1).join("|").trim();
        }
        p.state = "ADM_BCAST_TIME";
        await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `⏰ <b>STEP 3 OF 3:</b> Tap <b>⚡ Send NOW</b> or enter IST schedule time (e.g. <code>9.00 pm</code>):`, { keyboard: [[{ text: "⚡ Send NOW" }], [{ text: "9.00 pm" }, { text: "❌ Cancel" }]], resize_keyboard: true })]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_BCAST_TIME") {
        const pt = parseIstTimeToEpoch(text);
        if (!pt.ok) { await sendBotMsg(token, cUid, `⚠️ ${escHtml(pt.error)}`, buildCancelKeyboard()); return res.status(200).send("OK"); }
        const bObj = { id: "BC" + Math.floor(10000 + Math.random() * 90000), text: p.tmpBText || "", photoId: p.tmpBPhoto || "", videoId: p.tmpBVideo || "", btnText: p.tmpBBtnT || "", btnUrl: p.tmpBBtnU || "", sendAtEpoch: pt.epochMs, sendAtLabel: pt.label, status: pt.epochMs > Date.now() ? "SCHEDULED" : "SENT" };
        p.state = "IDLE";
        if (bObj.status === "SCHEDULED") {
          if (!prem && cUid !== MASTER_ADMIN) { await saveUserFast(dbUrl, basePath, cUid, p); await sendPremiumLockMsg(token, cUid, b, "Scheduled Broadcast"); return res.status(200).send("OK"); }
          await Promise.all([fbRequest(dbUrl, `${basePath}/scheduledBroadcasts/${bObj.id}`, "PUT", bObj), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `⏰ Broadcast scheduled for <code>${escHtml(bObj.sendAtLabel)}</code>!`, buildAdminMainKeyboard(b, isOwner))]);
        } else {
          const allP = (await fbRequest(dbUrl, `${basePath}/playersMap`, "GET")) || {};
          const sent = await runBroadcastNow(token, b, allP, bObj);
          await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Broadcast delivered to <code>${sent} users</code>!`, buildAdminMainKeyboard(b, isOwner), TG_EFFECTS.PARTY)]);
        }
        return res.status(200).send("OK");
      }

      if (isOwner) {
        if (st === "ADM_PREM_KEY") {
          p.state = "IDLE";
          if (text === MASTER_PREMIUM_KEY || text === "252010") {
            b.isPremium = true; b.premiumExpiresAt = 0;
            await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `👑 <b>PREMIUM PRO UNLOCKED!</b>`, buildAdminMainKeyboard(b, true), TG_EFFECTS.PARTY)]);
          } else {
            await Promise.all([saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `❌ Invalid Key!`, buildAdminMainKeyboard(b, true))]);
          }
          return res.status(200).send("OK");
        }

        if (st === "ADM_CAT_OR_WELCOME") {
          p.state = "IDLE";
          if (text.toUpperCase().startsWith("WELCOME|") || text.toUpperCase().startsWith("WELCOME |")) {
            b.welcomeText = text.split("|").slice(1).join("|").trim();
            if (incomingVideoId) { b.welcomeVideo = incomingVideoId; b.welcomePhoto = ""; }
            else if (incomingPhotoId) { b.welcomePhoto = incomingPhotoId; b.welcomeVideo = ""; }
          } else if (text.toUpperCase().startsWith("CATS|") || text.toUpperCase().startsWith("CATS |")) {
            const arr = text.split("|").slice(1).join("|").split(",").map((s) => s.trim()).filter(Boolean);
            if (arr.length > 0) b.categories = arr;
          }
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Saved Categories / Welcome!`, buildAdminMainKeyboard(b, true))]);
          return res.status(200).send("OK");
        }

        if (st === "ADM_AUTOREPLY") {
          p.state = "IDLE";
          if (!b.autoReplies) b.autoReplies = {};
          if (text.toUpperCase().startsWith("DEL ")) delete b.autoReplies[sanitizeKey(text.substring(4))];
          else if (text.includes("|")) {
            const pts = text.split("|");
            const kw = pts[0].trim().toLowerCase();
            b.autoReplies[sanitizeKey(kw)] = { keyword: kw, reply: pts.slice(1).join("|").trim() };
          }
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Auto-Replies Updated!`, buildAdminAutomationKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (st === "ADM_QUICKREPLY") {
          p.state = "IDLE";
          if (!b.quickReplies) b.quickReplies = {};
          if (text.toUpperCase().startsWith("DEL ")) delete b.quickReplies[sanitizeKey(text.substring(4))];
          else if (text.includes("|")) {
            const pts = text.split("|");
            const trg = pts[0].trim();
            b.quickReplies[sanitizeKey(trg.toLowerCase())] = { trigger: trg, reply: pts.slice(1).join("|").trim(), photo: incomingPhotoId || "" };
          }
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Quick Reply Saved!`, buildAdminAutomationKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (st === "ADM_AI_KEY") {
          if (!b.aiSupport) b.aiSupport = { enabled: true, apiKey: "", model: "gemini-3.5-flash-lite", systemPrompt: "" };
          if (text.toUpperCase() !== "KEEP") b.aiSupport.apiKey = text.trim();
          p.state = "ADM_AI_MODEL";
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🤖 Select/type Gemini Model:`, { keyboard: [[{ text: "gemini-3.5-flash-lite" }, { text: "gemini-3.8-flash" }], [{ text: "❌ Cancel" }]], resize_keyboard: true })]);
          return res.status(200).send("OK");
        }

        if (st === "ADM_AI_MODEL") {
          b.aiSupport.model = text.trim() || "gemini-3.5-flash-lite";
          b.aiSupport.enabled = Boolean(b.aiSupport.apiKey);
          p.state = "IDLE";
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ AI Model: <code>${escHtml(b.aiSupport.model)}</code> (🟢 Live with typing...)`, buildAdminAutomationKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (st === "ADM_ADD_STAFF") {
          p.state = "IDLE";
          const pts = text.split(/\s+/);
          const sId = (pts[0] || "").replace(/\D/g, "");
          if (sId.length >= 5) {
            const list = getStaffList(b).filter((x) => String(x.id) !== sId);
            list.push({ id: sId, name: pts.slice(1).join(" ") || "Staff", perms: { reply: true, ban: true, broadcast: false, manage: false } });
            b.staffAdmins = list;
          }
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Staff Admin Added!`, buildAdminStaffForumKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (st === "ADM_EDIT_STAFF_PERM") {
          p.state = "IDLE";
          const pts = text.split(/\s+/);
          const sId = (pts[0] || "").replace(/\D/g, "");
          const perm = (pts[1] || "").toLowerCase();
          const list = getStaffList(b);
          const idx = list.findIndex((x) => String(x.id) === sId);
          if (idx !== -1 && ["reply", "ban", "broadcast", "manage"].includes(perm)) {
            if (!list[idx].perms) list[idx].perms = {};
            list[idx].perms[perm] = !list[idx].perms[perm];
            b.staffAdmins = list;
          }
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Staff Permissions Updated!`, buildAdminStaffForumKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (st === "ADM_REM_STAFF") {
          p.state = "IDLE";
          const sId = text.replace(/\D/g, "");
          b.staffAdmins = getStaffList(b).filter((x) => String(x.id) !== sId);
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `🗑️ Removed Staff <code>${sId}</code>!`, buildAdminStaffForumKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (st === "ADM_SET_BADWORDS") {
          p.state = "IDLE";
          b.badWords = text.toUpperCase() === "CLEAR" ? [] : text.split(",").map((s) => s.trim()).filter(Boolean);
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Bad Words Updated (${b.badWords.length})!`, buildAdminSecurityKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (st === "ADM_SET_WHOURS") {
          p.state = "IDLE";
          const pts = text.split("|");
          const hrs = (pts[0] || "").trim().split(/\s+/);
          b.workingHours = { enabled: true, startHour: parseInt(hrs[0], 10) || 10, endHour: parseInt(hrs[1], 10) || 22, awayMsg: (pts[1] || "").trim() };
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Working Hours Saved (${b.workingHours.startHour}:00–${b.workingHours.endHour}:00 IST)!`, buildAdminSecurityKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (st === "ADM_ADD_FJ") {
          p.state = "IDLE";
          const pts = text.split(/\s+/);
          if (!Array.isArray(b.channels)) b.channels = [];
          if (pts.length >= 2 && pts[0].startsWith("-100")) {
            b.channels.push({ chatId: pts[0], link: pts[1], title: "🔒 Join Private Channel" });
          } else {
            let ch = pts[0].trim();
            if (!ch.startsWith("@")) ch = "@" + ch.replace("https://t.me/", "").replace("/", "");
            b.channels.push({ chatId: ch, link: "https://t.me/" + ch.replace("@", ""), title: "📢 Join " + ch });
          }
          await Promise.all([saveBotConfig(dbUrl, basePath, botId, b), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ Force-Join Channel Added!`, buildAdminSecurityKeyboard(b))]);
          return res.status(200).send("OK");
        }

        if (st === "ADM_BAN_MANUAL") {
          p.state = "IDLE";
          const tId = text.replace(/\D/g, "");
          if (tId) {
            const tp = initUser(await loadUserFast(dbUrl, basePath, tId), tId, "User " + tId, "");
            tp.banned = !tp.banned;
            await Promise.all([saveUserFast(dbUrl, basePath, tId, tp), saveUserFast(dbUrl, basePath, cUid, p), sendBotMsg(token, cUid, `✅ User <code>${tId}</code>: ${tp.banned ? "🚫 BLOCKED" : "🟢 UNBLOCKED"}`, buildAdminSecurityKeyboard(b))]);
            return res.status(200).send("OK");
          }
          await saveUserFast(dbUrl, basePath, cUid, p);
          return res.status(200).send("OK");
        }
      }
    }

    // ========================================================================
    // G. USER INCOMING MESSAGE -> FILTER -> AUTO-REPLY / AI -> LIVEGRAM RELAY!
    // ========================================================================
    // 1. Bad-Word & Link Filter (Premium #10)
    if (!isAdmin && checkLinkAndBadWords(b, text)) {
      await sendBotMsg(token, cUid, L(p, "filterBlocked"), userKb, null, protectUser);
      return res.status(200).send("FILTERED");
    }

    // 2. Keyword Auto-Reply Automation (Matches exact or contained keyword!)
    if (!isAdmin && text && b.autoReplies && typeof b.autoReplies === "object") {
      const lowTxt = text.toLowerCase();
      for (const k of Object.keys(b.autoReplies)) {
        const rule = b.autoReplies[k];
        if (rule && rule.keyword && lowTxt.includes(rule.keyword.toLowerCase())) {
          await sendBotMsg(token, cUid, `🤖 <b>Auto-Reply:</b>\n━━━━━━━━━━━━━━━━━━━━\n${escHtml(rule.reply)}`, userKb, null, protectUser);
          return res.status(200).send("AUTO_REPLIED");
        }
      }
    }

    // 3. AI Auto-Support Assistant Mode (Premium #2 with Live `typing...`!)
    if (!isAdmin && p.aiMode && text && prem && b.aiSupport?.enabled && b.aiSupport?.apiKey) {
      const aiReply = await askAiSupport(token, cUid, b, text, cName, p.lang);
      if (aiReply) {
        appendChatLog(p, "👤 User", text);
        appendChatLog(p, "🤖 AI", aiReply);
        await Promise.all([
          saveUserFast(dbUrl, basePath, cUid, p),
          sendBotMsg(token, cUid, `🤖 <b>AI Support:</b>\n\n${escHtml(aiReply)}`, userKb, null, protectUser)
        ]);
        return res.status(200).send("AI_REPLIED");
      }
    }

    // 4. Relay Message (Text / Photo / Video / File / Voice / Sticker) to Owner/Staff/Forum Topic!
    const desc = describeIncomingMessage(msgObj);
    b.totalMessages = numOrDef(b.totalMessages, 0) + 1;

    await relayUserMessageToSupport(dbUrl, basePath, botId, token, b, p, msgObj, desc);

    // 5. Working Hours Offline Auto-Away vs Standard Instant Delivery Receipt!
    const ackMsg =
      prem && isOutsideWorkingHours(b)
        ? b.workingHours.awayMsg
          ? escHtml(b.workingHours.awayMsg)
          : L(p, "awayDefault", { hours: `${b.workingHours.startHour}:00 - ${b.workingHours.endHour}:00` })
        : L(p, "sentAck", { ticket: p.ticketId, cat: escHtml(p.category || getCategories(b)[0]) });

    await Promise.all([
      saveUserFast(dbUrl, basePath, cUid, p),
      saveBotConfig(dbUrl, basePath, botId, b),
      sendBotMsg(token, cUid, ackMsg, userKb, null, protectUser)
    ]);
  } catch (err) {}

  return res.status(200).send("OK");
}