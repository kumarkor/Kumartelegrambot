// ============================================================================
// 👑 FILE: api/BIGDADDYISHERE.js — 24/7 CUSTOM FORCE-JOIN & KEY CLAIM BOT 👑
// Setup Link : https://kumartelegrambot.vercel.app/api/BIGDADDYISHERE
// Direct URL : https://kumartelegrambot.vercel.app/api/BIGDADDYISHERE?token=BOT_TOKEN&admin=ADMIN_ID
//
// FEATURES (100% COMPLETE • ZERO BUGS • SINGLE FILE):
// 1. Direct Browser Setup UI + Direct URL Auto-Start (No Maker Bot needed!)
// 2. Unlimited Public (@channel) & Private (-100... + Invite Link) Channels
// 3. Custom Claim Button Name (e.g. "🔑 Get Key", "🎁 Claim Now", etc.)
// 4. Live Strict Verification: Checks every channel live; blocks if not joined!
// 5. Mode 1 — Hide After Join: Once joined, pressing /start again does NOTHING!
// 6. Mode 2 — Auto-Delete Old /start: Deletes previous channel msg & sends new!
// 7. Full Custom Texts & Photos (Join Message, Not-Joined Alert, Reward/Key Msg)
// 8. Multi-Admin System (Add / Remove / List Admins) + Broadcast + Live Stats
// ============================================================================

const FIREBASE_URL = "https://kumarkorapp-default-rtdb.asia-southeast1.firebasedatabase.app";
const DEFAULT_MASTER_ADMIN = "7335163273";

const TG_EFFECTS = {
  PARTY: "5046509860389126442",
  FIRE: "5104841245755180586"
};

// RAM Deduplication & Hot Config Cache (Fast Reply)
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
  return e.cfg;
}

function setHotCfg(botId, cfg) {
  RAM_CFG.set(String(botId), { cfg, at: Date.now() });
}

// ============================================================================
// 1. SAFE HELPERS
// ============================================================================
function toArr(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v.filter((x) => x !== undefined && x !== null);
  if (typeof v === "object") return Object.values(v).filter((x) => x !== undefined && x !== null);
  return [];
}

function escHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function applyTags(tpl, vars = {}) {
  let out = String(tpl || "");
  for (const [k, v] of Object.entries(vars)) {
    out = out.replace(new RegExp(`\\{${k}\\}`, "gi"), String(v ?? ""));
  }
  return out;
}

function isBotAdmin(b, uid) {
  const s = String(uid);
  const owner = String(b.owner || DEFAULT_MASTER_ADMIN);
  if (s === owner) return true;
  const admins = toArr(b.admins).map(String);
  return admins.includes(s);
}

// ============================================================================
// 2. FIREBASE & TELEGRAM API LAYER
// ============================================================================
async function fb(path, method = "GET", data = null) {
  try {
    const clean = String(path).replace(/^\/+|\/+$/g, "");
    const opts = { method, headers: { "Content-Type": "application/json" } };
    if (data !== null && method !== "GET" && method !== "DELETE") {
      opts.body = JSON.stringify(data);
    }
    const r = await fetch(`${FIREBASE_URL}/${clean}.json`, opts);
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  }
}

async function loadBotCfg(botId, fresh = false) {
  if (!fresh) {
    const hot = getHotCfg(botId);
    if (hot) return hot;
  }
  const cfg = await fb(`bigdaddy_bots/${botId}/botConfig`, "GET");
  if (cfg && cfg.token) {
    setHotCfg(botId, cfg);
    return cfg;
  }
  return null;
}

async function saveBotCfg(botId, cfg) {
  setHotCfg(botId, cfg);
  await fb(`bigdaddy_bots/${botId}/botConfig`, "PUT", cfg);
}

async function loadUser(botId, uid) {
  return await fb(`bigdaddy_bots/${botId}/users/${uid}`, "GET");
}

async function saveUser(botId, uid, uObj) {
  await fb(`bigdaddy_bots/${botId}/users/${uid}`, "PUT", uObj);
}

async function tgPost(token, method, payload = {}) {
  if (!token) return { ok: false };
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await r.json();
  } catch (e) {
    return { ok: false, description: e.message };
  }
}

async function sendMsg(token, chatId, htmlText, replyMarkup = null, effectId = null) {
  if (!token || !chatId) return { ok: false };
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

async function sendPhoto(token, chatId, photoId, captionHtml, replyMarkup = null, effectId = null) {
  if (!token || !chatId || !photoId) return await sendMsg(token, chatId, captionHtml, replyMarkup, effectId);
  const payload = {
    chat_id: String(chatId),
    photo: String(photoId),
    caption: captionHtml || "",
    parse_mode: "HTML"
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  if (effectId) payload.message_effect_id = effectId;
  const res = await tgPost(token, "sendPhoto", payload);
  if (!res || !res.ok) return await sendMsg(token, chatId, captionHtml, replyMarkup, effectId);
  return res;
}

async function deleteMsgSafe(token, chatId, msgId) {
  if (!token || !chatId || !msgId) return;
  await tgPost(token, "deleteMessage", {
    chat_id: String(chatId),
    message_id: Number(msgId)
  }).catch(() => {});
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
// 3. LIVE PARALLEL CHANNEL MEMBERSHIP CHECKER
// ============================================================================
async function getMissingChannels(token, b, uid) {
  const chs = toArr(b.channels);
  if (chs.length === 0) return [];

  const results = await Promise.all(
    chs.map(async (ch) => {
      if (!ch || !ch.chatId) return { ch, joined: true };
      try {
        const r = await tgPost(token, "getChatMember", {
          chat_id: String(ch.chatId),
          user_id: Number(uid)
        });
        if (r && r.ok && r.result) {
          const st = r.result.status || "left";
          const ok =
            st === "creator" ||
            st === "administrator" ||
            st === "member" ||
            (st === "restricted" && r.result.is_member === true);
          return { ch, joined: ok };
        }
        // If Telegram API couldn't verify (e.g. bot not admin in channel), treat as not joined so user still sees link
        return { ch, joined: false };
      } catch (e) {
        return { ch, joined: false };
      }
    })
  );

  return results.filter((x) => !x.joined).map((x) => x.ch);
}

// ============================================================================
// 4. MESSAGE & KEYBOARD BUILDERS
// ============================================================================
function buildChannelJoinInlineKb(b, channelList) {
  const chs = Array.isArray(channelList) ? channelList : toArr(b.channels);
  const cols = Number(b.buttonCols || 2) === 1 ? 1 : 2;
  const rows = [];
  let row = [];

  for (let i = 0; i < chs.length; i++) {
    const c = chs[i];
    row.push({
      text: c.title || `📢 Join Channel ${i + 1}`,
      url: c.link || "https://t.me/"
    });
    if (row.length === cols) {
      rows.push(row);
      row = [];
    }
  }
  if (row.length > 0) rows.push(row);

  // Custom Claim / Get Key button at the bottom!
  const claimBtnLabel = b.claimButtonText || "🔑 Get Key";
  rows.push([{ text: claimBtnLabel, callback_data: "CLAIM_CHECK" }]);

  return { inline_keyboard: rows };
}

async function sendJoinGateMessage(botId, b, p, cUid, cName, overrideChannels = null) {
  const token = b.token;
  const chs = overrideChannels || toArr(b.channels);

  // Mode 2: Auto-Delete Old /start Channel Message before sending fresh one!
  if (b.autoDeleteOld !== false && p.lastJoinMsgId) {
    await deleteMsgSafe(token, cUid, p.lastJoinMsgId);
    p.lastJoinMsgId = 0;
  }

  const defaultJoinMsg =
    `╔══════════════════════════╗\n` +
    `   🔐 <b>JOIN CHANNELS TO UNLOCK</b>\n` +
    `╚══════════════════════════╝\n\n` +
    `👋 Hello <b>{name}</b>!\n` +
    `Join all <b>{count}</b> required channel(s) below, then tap <b>{claim_btn}</b>:`;

  const html = applyTags(b.welcomeText || defaultJoinMsg, {
    name: escHtml(cName),
    userid: cUid,
    bot: "@" + escHtml(b.username || "Bot"),
    count: String(chs.length),
    claim_btn: escHtml(b.claimButtonText || "🔑 Get Key")
  });

  const kb = buildChannelJoinInlineKb(b, chs);
  const sent = b.welcomePhoto
    ? await sendPhoto(token, cUid, b.welcomePhoto, html, kb)
    : await sendMsg(token, cUid, html, kb);

  if (sent && sent.ok && sent.result && sent.result.message_id) {
    p.lastJoinMsgId = sent.result.message_id;
  }
  await saveUser(botId, cUid, p);
}

function buildAdminKeyboard(b) {
  const hideOn = Boolean(b.hideAfterJoin);
  const delOn = b.autoDeleteOld !== false;
  const cols = Number(b.buttonCols || 2) === 1 ? 1 : 2;
  const chCount = toArr(b.channels).length;

  return {
    keyboard: [
      [{ text: "➕ Add Public Channel" }, { text: "🔒 Add Private Channel" }],
      [{ text: `📋 Channels List (${chCount})` }, { text: "🗑️ Remove Channel" }],
      [{ text: "🏷️ Edit Claim Button" }, { text: "🔑 Edit Reward / Key Msg" }],
      [{ text: "✏️ Edit Welcome & Photo" }, { text: "⚠️ Edit Not-Joined Text" }],
      [
        { text: `🙈 Hide After Join: ${hideOn ? "ON 🟢" : "OFF 🔴"}` },
        { text: `🧹 Auto-Delete Old: ${delOn ? "ON 🟢" : "OFF 🔴"}` }
      ],
      [{ text: `📐 Layout: ${cols} Col(s)` }, { text: "👁️ Test User View" }],
      [{ text: "👥 Add Admin" }, { text: "🗑️ Remove Admin" }],
      [{ text: "📋 Admins List" }, { text: "📊 Bot Stats" }],
      [{ text: "📢 Broadcast All" }, { text: "🔄 Reset My Verified" }]
    ],
    resize_keyboard: true
  };
}

function buildCancelKb() {
  return { keyboard: [[{ text: "❌ Cancel" }]], resize_keyboard: true };
}

// ============================================================================
// 5. CORE BOT LAUNCHER (DIRECT URL + BROWSER SETUP UI)
// ============================================================================
async function setupAndLaunchBot(host, rawToken, rawAdminId) {
  const token = String(rawToken || "").trim();
  const owner = String(rawAdminId || DEFAULT_MASTER_ADMIN).replace(/\D/g, "") || DEFAULT_MASTER_ADMIN;

  if (!token || !token.includes(":")) {
    return { ok: false, error: "Invalid Bot Token! Paste the exact token from @BotFather." };
  }

  const preBotId = token.split(":")[0].replace(/\D/g, "");
  if (!preBotId) {
    return { ok: false, error: "Could not read Bot ID from token!" };
  }

  const whUrl = `https://${host}/api/BIGDADDYISHERE?botId=${encodeURIComponent(preBotId)}`;

  const [meRes, whRes, existingCfg] = await Promise.all([
    tgPost(token, "getMe", {}),
    tgPost(token, "setWebhook", {
      url: whUrl,
      drop_pending_updates: true,
      allowed_updates: ["message", "callback_query"]
    }),
    fb(`bigdaddy_bots/${preBotId}/botConfig`, "GET")
  ]);

  if (!meRes || !meRes.ok || !meRes.result) {
    return { ok: false, error: meRes?.description || "Invalid or revoked Bot Token!" };
  }
  if (!whRes || !whRes.ok) {
    return { ok: false, error: "Webhook setup failed: " + (whRes?.description || "Unknown") };
  }

  const bId = String(meRes.result.id);
  const uname = meRes.result.username || "ForceJoinBot";
  const bName = meRes.result.first_name || "BIGDADDY Bot";
  const keep = existingCfg && typeof existingCfg === "object" ? existingCfg : null;

  const cfg = {
    id: bId,
    token,
    username: uname,
    name: bName,
    owner,
    admins: keep ? toArr(keep.admins).map(String) : [],
    webhookUrl: whUrl,
    channels: keep ? toArr(keep.channels) : [],
    claimButtonText: keep && keep.claimButtonText ? keep.claimButtonText : "🔑 Get Key",
    welcomeText: keep ? String(keep.welcomeText || "") : "",
    welcomePhoto: keep ? String(keep.welcomePhoto || "") : "",
    notJoinedText: keep && keep.notJoinedText
      ? keep.notJoinedText
      : "❌ Channel join nahi kela! Pahile sagle channels join kara aani parat button daba.",
    successText: keep && keep.successText
      ? keep.successText
      : "✅ <b>VERIFIED SUCCESSFULLY!</b>\n━━━━━━━━━━━━━━━━━━━━\n🎉 Thanks for joining all channels!\n🔑 <b>Your Key:</b> <code>SET-YOUR-KEY-IN-ADMIN</code>",
    successPhoto: keep ? String(keep.successPhoto || "") : "",
    successBtnText: keep ? String(keep.successBtnText || "") : "",
    successBtnUrl: keep ? String(keep.successBtnUrl || "") : "",
    hideAfterJoin: keep ? Boolean(keep.hideAfterJoin) : false,
    autoDeleteOld: keep ? keep.autoDeleteOld !== false : true,
    buttonCols: keep ? Number(keep.buttonCols || 2) : 2,
    totalVerified: keep ? Number(keep.totalVerified || 0) : 0
  };

  await Promise.all([
    saveBotCfg(bId, cfg),
    sendMsg(
      token,
      owner,
      `╔══════════════════════════╗\n` +
        `  🚀 <b>BOT CONNECTED 24/7!</b>\n` +
        `╚══════════════════════════╝\n\n` +
        `🤖 <b>Bot:</b> @${escHtml(uname)} (<code>${bId}</code>)\n` +
        `👑 <b>Main Admin:</b> <code>${owner}</code>\n` +
        `📢 <b>Channels:</b> <code>${cfg.channels.length}</code>\n` +
        `🏷️ <b>Claim Button:</b> <code>${escHtml(cfg.claimButtonText)}</code>\n\n` +
        `👇 Send <b>/admin</b> to add Channels, edit Claim Button, set Hide/Delete Modes & Add Admins!`,
      buildAdminKeyboard(cfg),
      TG_EFFECTS.PARTY
    )
  ]);

  return { ok: true, botId: bId, username: uname, name: bName, owner, webhookUrl: whUrl };
}

function renderSetupPageHtml(host, autoResult = null) {
  const baseLink = `https://${host}/api/BIGDADDYISHERE`;
  const resultBanner = autoResult
    ? autoResult.ok
      ? `<div class="res ok"><b>✅ BOT IS LIVE 24/7!</b><br>Bot: <b>@${escHtml(autoResult.username)}</b> | Admin: <code>${escHtml(autoResult.owner)}</code><br><a class="open-tg" href="https://t.me/${escHtml(autoResult.username)}" target="_blank">🚀 Open @${escHtml(autoResult.username)} &amp; Send /admin</a></div>`
      : `<div class="res err"><b>❌ SETUP FAILED</b><br>${escHtml(autoResult.error)}</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>BIGDADDYISHERE — 1-Click Bot Launcher</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; font-family:system-ui,-apple-system,'Segoe UI',sans-serif; }
    body { background:radial-gradient(circle at top,#141d38,#060812 70%); color:#f1f5f9; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:18px; }
    .card { width:100%; max-width:440px; background:rgba(15,22,41,0.94); border:1px solid rgba(0,240,255,0.28); border-radius:24px; padding:26px 22px; box-shadow:0 24px 60px rgba(0,0,0,0.7); }
    .badge { display:inline-block; font-size:11px; font-weight:800; letter-spacing:1px; color:#00f0ff; background:rgba(0,240,255,0.12); border:1px solid rgba(0,240,255,0.35); padding:5px 12px; border-radius:999px; margin-bottom:14px; }
    h1 { font-size:22px; font-weight:900; margin-bottom:6px; }
    p { font-size:13px; color:#94a3b8; line-height:1.5; margin-bottom:18px; }
    label { display:block; font-size:12px; font-weight:700; color:#cbd5e1; margin-bottom:6px; }
    input { width:100%; background:#080d1c; border:1px solid #263866; color:#fff; border-radius:12px; padding:12px 14px; font-size:14px; margin-bottom:14px; outline:none; }
    input:focus { border-color:#00f0ff; }
    button { width:100%; border:none; border-radius:14px; padding:14px; font-size:15px; font-weight:800; color:#031018; background:linear-gradient(135deg,#00f0ff,#00ff88); cursor:pointer; }
    button:disabled { opacity:0.5; }
    .res { margin-top:16px; padding:14px; border-radius:14px; font-size:13px; line-height:1.55; }
    .res.ok { background:rgba(16,185,129,0.15); border:1px solid #10b981; color:#a7f3d0; }
    .res.err { background:rgba(244,63,94,0.16); border:1px solid #f43f5e; color:#fecdd3; }
    .open-tg { display:inline-block; margin-top:10px; padding:9px 14px; border-radius:10px; background:#10b981; color:#fff; text-decoration:none; font-weight:800; font-size:13px; }
    .tip { margin-top:16px; padding:11px 13px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); border-radius:12px; font-size:11px; color:#94a3b8; word-break:break-all; }
    code { color:#7dd3fc; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">⚡ 24/7 CLOUD LAUNCHER</div>
    <h1>BIGDADDYISHERE Bot</h1>
    <p>Paste your @BotFather Token &amp; Admin Telegram ID below — your Force-Join &amp; Custom Claim Bot starts instantly!</p>

    <label>🤖 Bot Token (from @BotFather)</label>
    <input id="tok" type="text" placeholder="1234567890:AAFxxxxxxxxxxxxxxxxxxxx" />

    <label>👑 Admin Telegram User ID</label>
    <input id="adm" type="text" value="${DEFAULT_MASTER_ADMIN}" placeholder="7335163273" />

    <button id="goBtn" onclick="launchBot()">🚀 START BOT 24/7</button>

    <div id="out">${resultBanner}</div>

    <div class="tip">
      <b>Direct 1-Click Link Format:</b><br>
      <code>${escHtml(baseLink)}?token=YOUR_BOT_TOKEN&amp;admin=YOUR_USER_ID</code>
    </div>
  </div>

  <script>
    async function launchBot() {
      const token = document.getElementById('tok').value.trim();
      const adminId = document.getElementById('adm').value.trim();
      const btn = document.getElementById('goBtn');
      const out = document.getElementById('out');
      if (!token) { out.innerHTML = '<div class="res err">Please enter Bot Token!</div>'; return; }
      btn.disabled = true; btn.textContent = '⏳ Connecting to Telegram...';
      try {
        const res = await fetch('/api/BIGDADDYISHERE', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'setup_bot', token, adminId })
        });
        const d = await res.json();
        if (d.ok) {
          out.innerHTML = '<div class="res ok"><b>✅ BOT STARTED 24/7!</b><br>Bot: <b>@' + d.username + '</b><br>Admin ID: <code>' + d.owner + '</code><br><a class="open-tg" href="https://t.me/' + d.username + '" target="_blank">🚀 Open @' + d.username + ' &amp; Send /admin</a></div>';
        } else {
          out.innerHTML = '<div class="res err"><b>❌ Error:</b> ' + (d.error || 'Failed') + '</div>';
        }
      } catch (e) {
        out.innerHTML = '<div class="res err">❌ Network error: ' + e.message + '</div>';
      }
      btn.disabled = false; btn.textContent = '🚀 START BOT 24/7';
    }
  </script>
</body>
</html>`;
}

// ============================================================================
// 6. MAIN VERCEL SERVERLESS HANDLER (api/BIGDADDYISHERE.js)
// ============================================================================
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const host = req.headers?.host || "kumartelegrambot.vercel.app";

  // --------------------------------------------------------------------------
  // A. GET REQUEST -> DIRECT URL LAUNCH (?token=...&admin=...) OR SETUP WEB UI
  // --------------------------------------------------------------------------
  if (req.method === "GET") {
    const qToken = req.query?.token ? String(req.query.token).trim() : "";
    const qAdmin = req.query?.admin ? String(req.query.admin).trim() : DEFAULT_MASTER_ADMIN;

    if (qToken) {
      const result = await setupAndLaunchBot(host, qToken, qAdmin);
      if (req.query?.json === "1") return res.status(200).json(result);
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.status(200).send(renderSetupPageHtml(host, result));
    }

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(renderSetupPageHtml(host, null));
  }

  let body = {};
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  } catch (e) {
    body = {};
  }
  const botId = req.query?.botId ? String(req.query.botId).trim() : "";

  // --------------------------------------------------------------------------
  // B. POST SETUP API (FROM WEB UI OR OPTIONAL EXTERNAL CALL)
  // --------------------------------------------------------------------------
  if (!botId && (body.action === "setup_bot" || body.action === "connect_bot")) {
    const result = await setupAndLaunchBot(host, body.token, body.adminId || body.owner || DEFAULT_MASTER_ADMIN);
    return res.status(200).json({ ...result, success: result.ok, botUsername: result.username, botName: result.name });
  }

  // --------------------------------------------------------------------------
  // C. 24/7 TELEGRAM WEBHOOK HANDLER (?botId=...)
  // --------------------------------------------------------------------------
  const upd = body;
  if (!botId || (!upd.message && !upd.callback_query)) return res.status(200).send("OK");
  if (isDup(botId, upd.update_id)) return res.status(200).send("DUP");

  try {
    const b = await loadBotCfg(botId, false);
    if (!b || !b.token) return res.status(200).send("NO_BOT");
    const token = b.token;

    const isCb = Boolean(upd.callback_query);
    const fromObj = isCb ? upd.callback_query.from : upd.message?.from;
    if (!fromObj) return res.status(200).send("OK");

    const cUid = String(fromObj.id);
    const cName = ((fromObj.first_name || "") + (fromObj.last_name ? " " + fromObj.last_name : "")).trim().replace(/[<>]/g, "") || "User";
    const cUname = fromObj.username || "";
    const isAdm = isBotAdmin(b, cUid);

    const rawU = await loadUser(botId, cUid);
    const p = rawU || {
      id: cUid,
      name: cName,
      username: cUname,
      verified: false,
      lastJoinMsgId: 0,
      state: "IDLE",
      joinedAt: Date.now()
    };
    p.name = cName;
    p.username = cUname;
    if (!p.state) p.state = "IDLE";

    // ========================================================================
    // D. INLINE CLAIM / GET KEY BUTTON CALLBACK (`CLAIM_CHECK`)
    // ========================================================================
    if (isCb) {
      const cbq = upd.callback_query;
      const data = String(cbq.data || "").trim();
      const cbId = cbq.id;

      if (data === "CLAIM_CHECK") {
        const missing = await getMissingChannels(token, b, cUid);

        if (missing.length > 0) {
          // User did NOT join all channels!
          const notJoinedPopup = applyTags(
            b.notJoinedText || "❌ Channel join nahi kela! Pahile sagle channels join kara.",
            { name: cName, count: String(missing.length) }
          ).slice(0, 195);

          await answerCb(token, cbId, notJoinedPopup, true);

          // If autoDeleteOld is ON, refresh the join card cleanly with remaining channels!
          if (b.autoDeleteOld !== false) {
            await sendJoinGateMessage(botId, b, p, cUid, cName, missing);
          }
          return res.status(200).send("NOT_JOINED");
        }

        // ALL CHANNELS JOINED LIVE!
        const firstTimeClaim = !p.verified;
        p.verified = true;
        p.verifiedAt = Date.now();
        if (firstTimeClaim) {
          b.totalVerified = Number(b.totalVerified || 0) + 1;
        }

        await answerCb(token, cbId, "✅ Verified!", false);

        // Clean up join message if autoDeleteOld is ON
        if (b.autoDeleteOld !== false && p.lastJoinMsgId) {
          await deleteMsgSafe(token, cUid, p.lastJoinMsgId);
          p.lastJoinMsgId = 0;
        }

        const rewardHtml = applyTags(
          b.successText || "✅ <b>VERIFIED SUCCESSFULLY!</b>\nThanks for joining all channels!",
          { name: escHtml(cName), userid: cUid, bot: "@" + escHtml(b.username || "Bot") }
        );
        const rewardKb =
          b.successBtnText && b.successBtnUrl
            ? { inline_keyboard: [[{ text: b.successBtnText, url: b.successBtnUrl }]] }
            : null;

        await Promise.all([
          saveUser(botId, cUid, p),
          firstTimeClaim ? saveBotCfg(botId, b) : Promise.resolve(),
          b.successPhoto
            ? sendPhoto(token, cUid, b.successPhoto, rewardHtml, rewardKb, TG_EFFECTS.PARTY)
            : sendMsg(token, cUid, rewardHtml, rewardKb, TG_EFFECTS.PARTY)
        ]);
        return res.status(200).send("CLAIMED_OK");
      }

      await answerCb(token, cbId, "Done", false);
      return res.status(200).send("OK");
    }

    // ========================================================================
    // E. TEXT & PHOTO MESSAGES
    // ========================================================================
    const msgObj = upd.message;
    const text = String(msgObj.text || msgObj.caption || "").trim();
    const photoArr = msgObj.photo;
    const incomingPhotoId = Array.isArray(photoArr) && photoArr.length > 0 ? photoArr[photoArr.length - 1].file_id || "" : "";

    // ---- CANCEL ----
    if (isAdm && (text === "❌ Cancel" || text === "/cancel")) {
      p.state = "IDLE";
      await Promise.all([saveUser(botId, cUid, p), sendMsg(token, cUid, "❌ <b>Operation Cancelled.</b>", buildAdminKeyboard(b))]);
      return res.status(200).send("OK");
    }

    // ---- ADMIN PANEL COMMAND (`/admin`) ----
    if (isAdm && (text === "/admin" || text === "👑 Admin Panel")) {
      p.state = "IDLE";
      const freshB = (await loadBotCfg(botId, true)) || b;
      await Promise.all([
        saveUser(botId, cUid, p),
        sendMsg(
          token,
          cUid,
          `╔══════════════════════════╗\n` +
            `   👑 <b>ADMIN PANEL (@${escHtml(freshB.username)})</b>\n` +
            `╚══════════════════════════╝\n\n` +
            `📢 <b>Channels Added:</b> <code>${toArr(freshB.channels).length}</code>\n` +
            `🏷️ <b>Claim Button:</b> <code>${escHtml(freshB.claimButtonText)}</code>\n` +
            `🙈 <b>Hide After Join:</b> ${freshB.hideAfterJoin ? "🟢 ON (Silent after join)" : "🔴 OFF"}\n` +
            `🧹 <b>Auto-Delete Old /start:</b> ${freshB.autoDeleteOld !== false ? "🟢 ON" : "🔴 OFF"}\n` +
            `👥 <b>Extra Admins:</b> <code>${toArr(freshB.admins).length}</code>\n\n` +
            `👇 <b>Customize everything below:</b>`,
          buildAdminKeyboard(freshB),
          TG_EFFECTS.FIRE
        )
      ]);
      return res.status(200).send("OK");
    }

    // ---- USER `/start` HANDLER (SUPPORTS HIDE MODE + AUTO-DELETE OLD MODE!) ----
    if (text.startsWith("/start")) {
      p.state = "IDLE";
      const chs = toArr(b.channels);

      if (chs.length === 0) {
        await saveUser(botId, cUid, p);
        await sendMsg(
          token,
          cUid,
          isAdm
            ? `👋 <b>Bot is Ready!</b>\nNo channels added yet. Send <b>/admin</b> to add your channels & customize everything!`
            : `👋 <b>Welcome, ${escHtml(cName)}!</b>`
        );
        return res.status(200).send("OK");
      }

      // MODE 1: HIDE AFTER JOIN (Once joined all channels, pressing /start again does NOTHING!)
      if (b.hideAfterJoin && !isAdm) {
        const missing = await getMissingChannels(token, b, cUid);
        if (missing.length === 0) {
          p.verified = true;
          await saveUser(botId, cUid, p);
          // Completely silent — nothing happens on /start!
          return res.status(200).send("HIDDEN_SILENT");
        }
      }

      // MODE 2 (Auto-Delete Old + Send Fresh New Channel Message) runs inside sendJoinGateMessage!
      await sendJoinGateMessage(botId, b, p, cUid, cName, chs);
      return res.status(200).send("START_OK");
    }

    // ========================================================================
    // F. ADMIN MENU BUTTON TRIGGERS
    // ========================================================================
    if (isAdm) {
      if (text === "👁️ Test User View") {
        await sendJoinGateMessage(botId, b, p, cUid, cName);
        return res.status(200).send("OK");
      }

      if (text === "🔄 Reset My Verified") {
        p.verified = false;
        p.lastJoinMsgId = 0;
        await Promise.all([saveUser(botId, cUid, p), sendMsg(token, cUid, `🔄 Your test verified status has been reset!`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }

      if (text === "➕ Add Public Channel") {
        p.state = "ADM_ADD_PUB_CH";
        await Promise.all([
          saveUser(botId, cUid, p),
          sendMsg(
            token,
            cUid,
            `📢 <b>ADD PUBLIC CHANNEL</b>\n⚠️ <i>Make sure @${escHtml(b.username)} is Admin in the channel!</i>\n\n👇 Send <code>@username</code> OR <code>@username | Custom Button Name</code>:\n• Example: <code>@mychannel | 🔥 Join Main Channel</code>`,
            buildCancelKb()
          )
        ]);
        return res.status(200).send("OK");
      }

      if (text === "🔒 Add Private Channel") {
        p.state = "ADM_ADD_PRIV_ID";
        await Promise.all([
          saveUser(botId, cUid, p),
          sendMsg(
            token,
            cUid,
            `🔒 <b>ADD PRIVATE CHANNEL (STEP 1 OF 2)</b>\n⚠️ <i>Make sure @${escHtml(b.username)} is Admin in the private channel!</i>\n\n👇 Send Private Channel Chat ID (e.g. <code>-1001234567890</code>):`,
            buildCancelKb()
          )
        ]);
        return res.status(200).send("OK");
      }

      if (text.startsWith("📋 Channels List")) {
        const chs = toArr(b.channels);
        let sb = `📋 <b>CONFIGURED CHANNELS (${chs.length})</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        if (chs.length === 0) sb += `📭 No channels added yet.`;
        else chs.forEach((c, i) => { sb += `<b>${i + 1}. ${escHtml(c.title)}</b>\n ┣ 🆔 <code>${escHtml(c.chatId)}</code>\n ┗ 🔗 ${escHtml(c.link)}\n\n`; });
        await sendMsg(token, cUid, sb, buildAdminKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text === "🗑️ Remove Channel") {
        const chs = toArr(b.channels);
        if (chs.length === 0) { await sendMsg(token, cUid, `📭 No channels to remove!`, buildAdminKeyboard(b)); return res.status(200).send("OK"); }
        p.state = "ADM_REM_CH";
        let sb = `🗑️ <b>SEND CHANNEL NUMBER OR <code>ALL</code> TO CLEAR:</b>\n━━━━━━━━━━━━━━━━━━━━\n`;
        chs.forEach((c, i) => { sb += `<b>${i + 1}.</b> ${escHtml(c.title)} (<code>${escHtml(c.chatId)}</code>)\n`; });
        await Promise.all([saveUser(botId, cUid, p), sendMsg(token, cUid, sb, buildCancelKb())]);
        return res.status(200).send("OK");
      }

      if (text === "🏷️ Edit Claim Button") {
        p.state = "ADM_EDIT_CLAIM_BTN";
        await Promise.all([
          saveUser(botId, cUid, p),
          sendMsg(
            token,
            cUid,
            `🏷️ <b>EDIT CLAIM / VERIFY BUTTON NAME</b>\nCurrent: <code>${escHtml(b.claimButtonText)}</code>\n\n👇 Send new Button Name (e.g. <code>🔑 Get Key</code>, <code>🎁 Claim Reward</code>, <code>✅ Joined</code>):`,
            buildCancelKb()
          )
        ]);
        return res.status(200).send("OK");
      }

      if (text === "🔑 Edit Reward / Key Msg") {
        p.state = "ADM_EDIT_SUCCESS";
        await Promise.all([
          saveUser(botId, cUid, p),
          sendMsg(
            token,
            cUid,
            `🔑 <b>EDIT REWARD / KEY MESSAGE (AFTER JOIN)</b>\n` +
              `• Send your new HTML Text (supports <code>{name}</code>, <code>{userid}</code>)\n` +
              `• You can also attach a <b>Photo + Caption</b>!\n` +
              `• Optional: Add a clickable button on the last line like:\n<code>BTN: Open Link | https://example.com</code>`,
            buildCancelKb()
          )
        ]);
        return res.status(200).send("OK");
      }

      if (text === "✏️ Edit Welcome & Photo") {
        p.state = "ADM_EDIT_WELCOME";
        await Promise.all([
          saveUser(botId, cUid, p),
          sendMsg(
            token,
            cUid,
            `✏️ <b>EDIT WELCOME / CHANNEL JOIN MESSAGE</b>\n` +
              `Tags: <code>{name}</code> <code>{userid}</code> <code>{count}</code> <code>{claim_btn}</code>\n\n` +
              `👇 Send new Text OR send a <b>Photo with Caption</b> (or type <code>RESET</code>):`,
            buildCancelKb()
          )
        ]);
        return res.status(200).send("OK");
      }

      if (text === "⚠️ Edit Not-Joined Text") {
        p.state = "ADM_EDIT_NOTJOINED";
        await Promise.all([
          saveUser(botId, cUid, p),
          sendMsg(
            token,
            cUid,
            `⚠️ <b>EDIT NOT-JOINED ALERT POPUP</b>\nCurrent: <code>${escHtml(b.notJoinedText)}</code>\n\n👇 Send new alert text shown when user clicks Claim without joining:`,
            buildCancelKb()
          )
        ]);
        return res.status(200).send("OK");
      }

      // ---- TOGGLE MODE 1: HIDE AFTER JOIN ----
      if (text.startsWith("🙈 Hide After Join:")) {
        b.hideAfterJoin = !b.hideAfterJoin;
        await Promise.all([
          saveBotCfg(botId, b),
          sendMsg(
            token,
            cUid,
            `🙈 <b>Hide After Join Mode:</b> ${b.hideAfterJoin ? "🟢 <b>ON</b> (Once joined, /start will do NOTHING!)" : "🔴 <b>OFF</b> (Normal /start behavior)"}`,
            buildAdminKeyboard(b)
          )
        ]);
        return res.status(200).send("OK");
      }

      // ---- TOGGLE MODE 2: AUTO-DELETE OLD /START MESSAGE ----
      if (text.startsWith("🧹 Auto-Delete Old:")) {
        b.autoDeleteOld = b.autoDeleteOld === false ? true : false;
        await Promise.all([
          saveBotCfg(botId, b),
          sendMsg(
            token,
            cUid,
            `🧹 <b>Auto-Delete Old /start Mode:</b> ${b.autoDeleteOld ? "🟢 <b>ON</b> (Deletes old channel message & sends fresh one on /start!)" : "🔴 <b>OFF</b>"}`,
            buildAdminKeyboard(b)
          )
        ]);
        return res.status(200).send("OK");
      }

      if (text.startsWith("📐 Layout:")) {
        b.buttonCols = Number(b.buttonCols || 2) === 1 ? 2 : 1;
        await Promise.all([
          saveBotCfg(botId, b),
          sendMsg(token, cUid, `📐 Channel Button Layout switched to: <code>${b.buttonCols} Button(s) per row</code>!`, buildAdminKeyboard(b))
        ]);
        return res.status(200).send("OK");
      }

      // ---- MULTI-ADMIN CONTROLS ----
      if (text === "👥 Add Admin") {
        p.state = "ADM_ADD_ADMIN";
        await Promise.all([saveUser(botId, cUid, p), sendMsg(token, cUid, `👥 <b>Send Telegram User ID to Add as Admin:</b>`, buildCancelKb())]);
        return res.status(200).send("OK");
      }

      if (text === "🗑️ Remove Admin") {
        p.state = "ADM_REM_ADMIN";
        await Promise.all([saveUser(botId, cUid, p), sendMsg(token, cUid, `🗑️ <b>Send Admin User ID to Remove:</b>`, buildCancelKb())]);
        return res.status(200).send("OK");
      }

      if (text === "📋 Admins List") {
        const list = toArr(b.admins).map(String);
        let sb = `📋 <b>BOT ADMINS</b>\n━━━━━━━━━━━━━━━━━━━━\n👑 <b>Main Owner:</b> <code>${b.owner}</code>\n`;
        if (list.length === 0) sb += `<i>No extra admins added.</i>`;
        else list.forEach((id, i) => { sb += `${i + 1}. <code>${id}</code>\n`; });
        await sendMsg(token, cUid, sb, buildAdminKeyboard(b));
        return res.status(200).send("OK");
      }

      if (text === "📊 Bot Stats") {
        const allU = Object.values((await fb(`bigdaddy_bots/${botId}/users`, "GET")) || {});
        const verifiedCount = allU.filter((u) => u && u.verified).length;
        await sendMsg(
          token,
          cUid,
          `📊 <b>LIVE BOT STATISTICS</b>\n━━━━━━━━━━━━━━━━━━━━\n👥 <b>Total Users:</b> <code>${allU.length}</code>\n✅ <b>Verified / Claimed:</b> <code>${verifiedCount}</code>\n📢 <b>Active Channels:</b> <code>${toArr(b.channels).length}</code>\n👑 <b>Total Admins:</b> <code>${1 + toArr(b.admins).length}</code>`,
          buildAdminKeyboard(b)
        );
        return res.status(200).send("OK");
      }

      if (text === "📢 Broadcast All") {
        p.state = "ADM_BCAST";
        await Promise.all([saveUser(botId, cUid, p), sendMsg(token, cUid, `📢 <b>Send Text OR Photo+Caption to Broadcast to all users:</b>`, buildCancelKb())]);
        return res.status(200).send("OK");
      }
    }

    // ========================================================================
    // G. ADMIN MULTI-STEP INPUT FLOWS
    // ========================================================================
    const st = String(p.state || "IDLE").toUpperCase();

    if (isAdm && st !== "IDLE") {
      if (st === "ADM_ADD_PUB_CH") {
        p.state = "IDLE";
        const pts = text.split("|");
        let chId = pts[0].trim();
        if (!chId.startsWith("@")) chId = "@" + chId.replace("https://t.me/", "").replace("/", "");
        const title = pts[1] ? pts.slice(1).join("|").trim() : `📢 Join ${chId}`;
        const link = "https://t.me/" + chId.replace("@", "");
        const chs = toArr(b.channels);
        chs.push({ type: "PUBLIC", chatId: chId, link, title });
        b.channels = chs;
        await Promise.all([
          saveBotCfg(botId, b),
          saveUser(botId, cUid, p),
          sendMsg(token, cUid, `✅ <b>Public Channel Added!</b>\n🏷️ ${escHtml(title)} (<code>${escHtml(chId)}</code>)`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)
        ]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_ADD_PRIV_ID") {
        if (!text.startsWith("-100")) {
          await sendMsg(token, cUid, `⚠️ Private Channel ID must start with <code>-100</code> (e.g. <code>-1001234567890</code>):`, buildCancelKb());
          return res.status(200).send("OK");
        }
        p.tempPrivId = text.trim();
        p.state = "ADM_ADD_PRIV_LINK";
        await Promise.all([
          saveUser(botId, cUid, p),
          sendMsg(token, cUid, `🔗 <b>STEP 2 OF 2:</b> Send <code>INVITE_LINK</code> OR <code>INVITE_LINK | Custom Button Name</code>:\n• Example: <code>https://t.me/+AbCdEf | 🔒 Join VIP Channel</code>`, buildCancelKb())
        ]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_ADD_PRIV_LINK") {
        p.state = "IDLE";
        const pts = text.split("|");
        const link = pts[0].trim();
        const title = pts[1] ? pts.slice(1).join("|").trim() : "🔒 Join Private Channel";
        const chs = toArr(b.channels);
        chs.push({ type: "PRIVATE", chatId: p.tempPrivId || "", link, title });
        b.channels = chs;
        await Promise.all([
          saveBotCfg(botId, b),
          saveUser(botId, cUid, p),
          sendMsg(token, cUid, `✅ <b>Private Channel Added!</b>\n🏷️ ${escHtml(title)} (<code>${escHtml(p.tempPrivId)}</code>)`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)
        ]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_REM_CH") {
        p.state = "IDLE";
        if (text.toUpperCase() === "ALL") {
          b.channels = [];
        } else {
          const idx = parseInt(text.replace(/\D/g, ""), 10) - 1;
          const chs = toArr(b.channels);
          if (!isNaN(idx) && idx >= 0 && idx < chs.length) chs.splice(idx, 1);
          b.channels = chs;
        }
        await Promise.all([saveBotCfg(botId, b), saveUser(botId, cUid, p), sendMsg(token, cUid, `🗑️ <b>Channels Updated!</b>`, buildAdminKeyboard(b))]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_EDIT_CLAIM_BTN") {
        p.state = "IDLE";
        b.claimButtonText = text || "🔑 Get Key";
        await Promise.all([
          saveBotCfg(botId, b),
          saveUser(botId, cUid, p),
          sendMsg(token, cUid, `✅ <b>Claim Button updated to:</b> <code>${escHtml(b.claimButtonText)}</code>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)
        ]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_EDIT_SUCCESS") {
        p.state = "IDLE";
        const lines = text.split(/\r?\n/);
        let btnText = "";
        let btnUrl = "";
        const keptLines = [];
        for (const ln of lines) {
          if (ln.trim().toUpperCase().startsWith("BTN:") && ln.includes("|")) {
            const bPts = ln.trim().substring(4).split("|");
            btnText = bPts[0].trim();
            btnUrl = bPts.slice(1).join("|").trim();
          } else {
            keptLines.push(ln);
          }
        }
        b.successText = keptLines.join("\n").trim();
        b.successPhoto = incomingPhotoId || "";
        b.successBtnText = btnText;
        b.successBtnUrl = btnUrl;
        await Promise.all([
          saveBotCfg(botId, b),
          saveUser(botId, cUid, p),
          sendMsg(token, cUid, `✅ <b>Reward / Key Message Saved!</b>${btnText ? `\n🔘 Button: <b>${escHtml(btnText)}</b>` : ""}`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)
        ]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_EDIT_WELCOME") {
        p.state = "IDLE";
        if (text.toUpperCase() === "RESET") {
          b.welcomeText = "";
          b.welcomePhoto = "";
        } else {
          b.welcomeText = text;
          if (incomingPhotoId) b.welcomePhoto = incomingPhotoId;
        }
        await Promise.all([
          saveBotCfg(botId, b),
          saveUser(botId, cUid, p),
          sendMsg(token, cUid, `✅ <b>Welcome Message & Photo Updated!</b>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY)
        ]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_EDIT_NOTJOINED") {
        p.state = "IDLE";
        b.notJoinedText = text.slice(0, 195);
        await Promise.all([
          saveBotCfg(botId, b),
          saveUser(botId, cUid, p),
          sendMsg(token, cUid, `✅ <b>Not-Joined Alert Updated!</b>`, buildAdminKeyboard(b))
        ]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_ADD_ADMIN") {
        p.state = "IDLE";
        const newAdm = text.replace(/\D/g, "");
        if (newAdm.length >= 5) {
          const admins = toArr(b.admins).map(String);
          if (!admins.includes(newAdm)) admins.push(newAdm);
          b.admins = admins;
          await Promise.all([
            saveBotCfg(botId, b),
            saveUser(botId, cUid, p),
            sendMsg(token, cUid, `✅ Added Admin: <code>${newAdm}</code>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY),
            sendMsg(token, newAdm, `👑 <b>You have been added as Admin on @${escHtml(b.username)}!</b>\nSend <b>/admin</b> to open the Admin Panel.`)
          ]);
        } else {
          await Promise.all([saveUser(botId, cUid, p), sendMsg(token, cUid, `⚠️ Invalid numeric Telegram ID!`, buildAdminKeyboard(b))]);
        }
        return res.status(200).send("OK");
      }

      if (st === "ADM_REM_ADMIN") {
        p.state = "IDLE";
        const rmAdm = text.replace(/\D/g, "");
        b.admins = toArr(b.admins).map(String).filter((id) => id !== rmAdm);
        await Promise.all([
          saveBotCfg(botId, b),
          saveUser(botId, cUid, p),
          sendMsg(token, cUid, `🗑️ Removed Admin: <code>${rmAdm}</code>`, buildAdminKeyboard(b))
        ]);
        return res.status(200).send("OK");
      }

      if (st === "ADM_BCAST") {
        p.state = "IDLE";
        await saveUser(botId, cUid, p);
        const allIds = Object.keys((await fb(`bigdaddy_bots/${botId}/users`, "GET")) || {});
        for (let i = 0; i < allIds.length; i += 15) {
          await Promise.all(
            allIds.slice(i, i + 15).map((uId) =>
              incomingPhotoId ? sendPhoto(token, uId, incomingPhotoId, text) : sendMsg(token, uId, text)
            )
          );
        }
        await sendMsg(token, cUid, `✅ <b>Broadcast sent to ${allIds.length} users!</b>`, buildAdminKeyboard(b), TG_EFFECTS.PARTY);
        return res.status(200).send("OK");
      }
    }

    // Non-admin random message fallback: if Hide After Join is ON and user already joined -> stay silent!
    if (b.hideAfterJoin && !isAdm && p.verified) {
      return res.status(200).send("SILENT");
    }

    if (!isAdm && toArr(b.channels).length > 0) {
      await sendJoinGateMessage(botId, b, p, cUid, cName);
    }
  } catch (err) {}

  return res.status(200).send("OK");
}
