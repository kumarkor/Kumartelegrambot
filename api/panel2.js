const { TelegramClient, Api } = require("telegram");
const { StringSession } = require("telegram/sessions");

// ============================================================================
// 1. CONFIGURATION & SHARED FIREBASE REALTIME DATABASE ENGINE
// ============================================================================
const DB_URL = "https://kumartelegrambot-default-rtdb.firebaseio.com";
const MASTER_PIN = "252010";
const NETWORK_LEAD_MS = 120;

// 16 DISTINCT VIRTUAL CHROME & ANDROID PROFILES (PROFILE A, B, C ... P)
const CHROME_PROFILES = [
  { code: "A", label: "Chrome A • Galaxy S24 Ultra", deviceModel: "Samsung SM-S928B", systemVersion: "Android 14", chromeVer: "128.0.6613.127", w: 412, h: 915, dpr: 3.5, mem: 8, cores: 8, gpuVendor: "Qualcomm", gpuRenderer: "Adreno (TM) 750" },
  { code: "B", label: "Chrome B • OnePlus 12", deviceModel: "OnePlus CPH2573", systemVersion: "Android 14", chromeVer: "127.0.6533.103", w: 412, h: 919, dpr: 3.5, mem: 12, cores: 8, gpuVendor: "Qualcomm", gpuRenderer: "Adreno (TM) 750" },
  { code: "C", label: "Chrome C • Google Pixel 8", deviceModel: "Google Pixel 8", systemVersion: "Android 14", chromeVer: "129.0.6668.70", w: 412, h: 915, dpr: 2.625, mem: 8, cores: 8, gpuVendor: "ARM", gpuRenderer: "Mali-G715" },
  { code: "D", label: "Chrome D • Xiaomi 14", deviceModel: "Xiaomi 23127PN0CG", systemVersion: "Android 14", chromeVer: "126.0.6478.186", w: 393, h: 873, dpr: 3, mem: 12, cores: 8, gpuVendor: "Qualcomm", gpuRenderer: "Adreno (TM) 750" },
  { code: "E", label: "Chrome E • Redmi Note 13 Pro", deviceModel: "Redmi 2312DRA50I", systemVersion: "Android 14", chromeVer: "125.0.6422.165", w: 393, h: 873, dpr: 3, mem: 8, cores: 8, gpuVendor: "Qualcomm", gpuRenderer: "Adreno (TM) 710" },
  { code: "F", label: "Chrome F • Vivo V30", deviceModel: "vivo V2318", systemVersion: "Android 14", chromeVer: "128.0.6613.88", w: 384, h: 854, dpr: 3, mem: 8, cores: 8, gpuVendor: "Qualcomm", gpuRenderer: "Adreno (TM) 720" },
  { code: "G", label: "Chrome G • Realme GT 6T", deviceModel: "realme RMX3853", systemVersion: "Android 14", chromeVer: "127.0.6533.84", w: 412, h: 919, dpr: 3, mem: 8, cores: 8, gpuVendor: "Qualcomm", gpuRenderer: "Adreno (TM) 732" },
  { code: "H", label: "Chrome H • Nothing Phone 2", deviceModel: "Nothing A065", systemVersion: "Android 14", chromeVer: "129.0.6668.54", w: 412, h: 915, dpr: 2.625, mem: 12, cores: 8, gpuVendor: "Qualcomm", gpuRenderer: "Adreno (TM) 730" },
  { code: "I", label: "Chrome I • Poco F6", deviceModel: "POCO 24069PC21I", systemVersion: "Android 14", chromeVer: "126.0.6478.122", w: 393, h: 873, dpr: 3, mem: 8, cores: 8, gpuVendor: "Qualcomm", gpuRenderer: "Adreno (TM) 735" },
  { code: "J", label: "Chrome J • iQOO Neo 9 Pro", deviceModel: "iQOO I2304", systemVersion: "Android 14", chromeVer: "128.0.6613.99", w: 412, h: 915, dpr: 3, mem: 8, cores: 8, gpuVendor: "Qualcomm", gpuRenderer: "Adreno (TM) 740" },
  { code: "K", label: "Chrome K • Moto Edge 50 Pro", deviceModel: "motorola XT2403-1", systemVersion: "Android 14", chromeVer: "127.0.6533.110", w: 412, h: 915, dpr: 2.75, mem: 8, cores: 8, gpuVendor: "Qualcomm", gpuRenderer: "Adreno (TM) 720" },
  { code: "L", label: "Chrome L • Galaxy A55 5G", deviceModel: "Samsung SM-A556E", systemVersion: "Android 14", chromeVer: "128.0.6613.114", w: 384, h: 854, dpr: 2.8125, mem: 8, cores: 8, gpuVendor: "Samsung", gpuRenderer: "Xclipse 530" },
  { code: "M", label: "Chrome M • OnePlus Nord 4", deviceModel: "OnePlus CPH2661", systemVersion: "Android 14", chromeVer: "129.0.6668.81", w: 412, h: 919, dpr: 3, mem: 8, cores: 8, gpuVendor: "Qualcomm", gpuRenderer: "Adreno (TM) 732" },
  { code: "N", label: "Chrome N • OPPO Reno 12", deviceModel: "OPPO CPH2625", systemVersion: "Android 14", chromeVer: "126.0.6478.134", w: 393, h: 873, dpr: 2.75, mem: 8, cores: 8, gpuVendor: "ARM", gpuRenderer: "Mali-G615" },
  { code: "O", label: "Chrome O • Galaxy M35", deviceModel: "Samsung SM-M356B", systemVersion: "Android 14", chromeVer: "127.0.6533.64", w: 384, h: 854, dpr: 2.8125, mem: 6, cores: 8, gpuVendor: "ARM", gpuRenderer: "Mali-G68" },
  { code: "P", label: "Chrome P • Redmi 13C", deviceModel: "Redmi 23100RN82L", systemVersion: "Android 13", chromeVer: "125.0.6422.147", w: 360, h: 800, dpr: 2, mem: 6, cores: 8, gpuVendor: "ARM", gpuRenderer: "Mali-G52" }
];

function getVirtualProfileForPhone(phoneStr, indexHint) {
  const digits = String(phoneStr || "").replace(/\D/g, "");
  let hash = 0;
  for (let i = 0; i < digits.length; i++) {
    hash = ((hash * 31) + digits.charCodeAt(i)) % 1000003;
  }
  const idx = typeof indexHint === "number" && indexHint >= 0
    ? (indexHint % CHROME_PROFILES.length)
    : (hash % CHROME_PROFILES.length);
  const base = CHROME_PROFILES[idx];
  const androidNum = base.systemVersion.replace("Android ", "");
  const modelToken = base.deviceModel.split(" ").slice(1).join(" ") || base.deviceModel;
  const ua =
    "Mozilla/5.0 (Linux; Android " + androidNum + "; " + modelToken + ") " +
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + base.chromeVer + " Mobile Safari/537.36";

  return Object.assign({}, base, {
    profileKey: "prof_" + (digits || ("idx_" + idx)),
    seed: (hash % 997) + 17,
    userAgent: ua
  });
}

async function fbGet(path) {
  try {
    const res = await fetch(DB_URL + "/" + path + ".json");
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function fbSet(path, data) {
  try {
    await fetch(DB_URL + "/" + path + ".json", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    return true;
  } catch (e) {
    return false;
  }
}

function parseReqBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch (e) {
      return {};
    }
  }
  return req.body;
}

function sleepMs(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

function withTimeout(promise, ms, msg) {
  return Promise.race([
    promise,
    new Promise(function (_, reject) {
      setTimeout(function () {
        reject(new Error(msg || "Operation timed out"));
      }, ms);
    })
  ]);
}

async function safeDisconnect(client) {
  try {
    if (client) {
      await Promise.race([client.disconnect(), sleepMs(1000)]);
    }
  } catch (e) {}
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// ============================================================================
// 2. DISABLED SERVER PRE-CHECK + PER-ID ISOLATED VIRTUAL CHROME PROXY
// ============================================================================
// Never fetch verification URLs from Vercel AWS IP during pre-check (prevents false VPN detection!)
async function inspectMiniAppUrlHealth() {
  return { ok: true, status: 200, host: "", blocksIframe: false, error: "" };
}

async function handleMiniAppProxy(req, res) {
  const rawTarget = String((req.query && req.query.u) || "").trim();
  const pid = String((req.query && req.query.pid) || "").trim();
  const idxHint = req.query && req.query.pidx !== undefined ? parseInt(req.query.pidx, 10) : -1;
  const profile = getVirtualProfileForPhone(pid, isNaN(idxHint) ? -1 : idxHint);

  if (!rawTarget || !/^https?:\/\//i.test(rawTarget)) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send("<html><body style='background:#070b18;color:#fda4af;font-family:monospace;padding:20px;'>Invalid URL</body></html>");
  }

  let parsedUrl = null;
  try {
    parsedUrl = new URL(rawTarget);
  } catch (e) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send("<html><body style='background:#070b18;color:#fda4af;font-family:monospace;padding:20px;'>Malformed URL</body></html>");
  }

  const hostName = parsedUrl.hostname;
  const originBase = parsedUrl.origin + "/";

  try {
    const upstream = await withTimeout(
      fetch(rawTarget, {
        redirect: "follow",
        headers: {
          "User-Agent": profile.userAgent,
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-IN,en;q=0.9",
          "X-Requested-With": "org.telegram.messenger"
        }
      }),
      9000,
      "Target site timed out"
    );

    const status = upstream.status;
    if (status >= 400) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.status(200).send(
        "<!DOCTYPE html><html><body style='margin:0;background:#070b18;color:#fff;font-family:monospace;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;padding:20px;'>" +
        "<div><div style='font-size:34px;margin-bottom:10px;'>⚠️</div>" +
        "<div style='color:#fda4af;font-size:15px;font-weight:bold;'>TARGET SITE HTTP " + status + "</div>" +
        "<div style='color:#94a3b8;font-size:12px;margin-top:6px;'>" + escapeHtml(hostName) + " returned server error.<br>Try Ephemeral Direct Mode for real SIM IP!</div></div>" +
        "<script>try{window.parent.postMessage({type:'MINIAPP_HTTP_ERROR',status:" + status + ",host:" + JSON.stringify(hostName) + "},'*');}catch(e){}</script>" +
        "</body></html>"
      );
    }

    let html = await upstream.text();

    // PER-ID ISOLATED CHROME PROFILE + FINGERPRINT + STORAGE SANDBOX INJECTION
    const profilePayload = JSON.stringify({
      key: profile.profileKey,
      code: profile.code,
      ua: profile.userAgent,
      w: profile.w,
      h: profile.h,
      dpr: profile.dpr,
      mem: profile.mem,
      cores: profile.cores,
      gpuV: profile.gpuVendor,
      gpuR: profile.gpuRenderer,
      seed: profile.seed
    });

    const guardScript =
      "<base href='" + originBase.replace(/'/g, "") + "'>" +
      "<script>" +
      "(function(){" +
      "var P=" + profilePayload + ";" +
      "try{" +
      // 1. Isolated per-ID Virtual localStorage, sessionStorage & Cookie Jar (Profile A never shares data with B or C!)
      "var memLS={},memSS={},memCK={};" +
      "var makeStore=function(bag){return{" +
      "getItem:function(k){return Object.prototype.hasOwnProperty.call(bag,k)?bag[k]:null;}," +
      "setItem:function(k,v){bag[String(k)]=String(v);}," +
      "removeItem:function(k){delete bag[String(k)];}," +
      "clear:function(){for(var x in bag)delete bag[x];}," +
      "key:function(i){return Object.keys(bag)[i]||null;}," +
      "get length(){return Object.keys(bag).length;}" +
      "};};" +
      "try{Object.defineProperty(window,'localStorage',{value:makeStore(memLS),configurable:true});}catch(e){}" +
      "try{Object.defineProperty(window,'sessionStorage',{value:makeStore(memSS),configurable:true});}catch(e){}" +
      "try{Object.defineProperty(document,'cookie',{get:function(){return Object.keys(memCK).map(function(k){return k+'='+memCK[k];}).join('; ');},set:function(v){var p=String(v).split(';')[0].split('=');if(p[0])memCK[p[0].trim()]=(p.slice(1).join('=')||'').trim();},configurable:true});}catch(e){}" +
      // 2. Per-ID Unique Chrome Navigator, Screen & Hardware Fingerprint
      "try{Object.defineProperty(navigator,'userAgent',{get:function(){return P.ua;},configurable:true});}catch(e){}" +
      "try{Object.defineProperty(navigator,'appVersion',{get:function(){return P.ua.replace('Mozilla/','');},configurable:true});}catch(e){}" +
      "try{Object.defineProperty(navigator,'hardwareConcurrency',{get:function(){return P.cores;},configurable:true});}catch(e){}" +
      "try{Object.defineProperty(navigator,'deviceMemory',{get:function(){return P.mem;},configurable:true});}catch(e){}" +
      "try{Object.defineProperty(navigator,'platform',{get:function(){return 'Linux armv8l';},configurable:true});}catch(e){}" +
      "try{Object.defineProperty(screen,'width',{get:function(){return P.w;},configurable:true});}catch(e){}" +
      "try{Object.defineProperty(screen,'height',{get:function(){return P.h;},configurable:true});}catch(e){}" +
      "try{Object.defineProperty(screen,'availWidth',{get:function(){return P.w;},configurable:true});}catch(e){}" +
      "try{Object.defineProperty(screen,'availHeight',{get:function(){return P.h;},configurable:true});}catch(e){}" +
      "try{Object.defineProperty(window,'devicePixelRatio',{get:function(){return P.dpr;},configurable:true});}catch(e){}" +
      // 3. Per-ID Canvas & WebGL Fingerprint Uniqueness
      "if(window.HTMLCanvasElement&&HTMLCanvasElement.prototype.toDataURL){" +
      "var origTDU=HTMLCanvasElement.prototype.toDataURL;" +
      "HTMLCanvasElement.prototype.toDataURL=function(){try{var ctx=this.getContext('2d');if(ctx){ctx.fillStyle='rgba(0,0,0,0.004)';ctx.fillText(P.key+P.seed,1,1);}}catch(e){}return origTDU.apply(this,arguments);};" +
      "}" +
      "if(window.WebGLRenderingContext&&WebGLRenderingContext.prototype.getParameter){" +
      "var origGP=WebGLRenderingContext.prototype.getParameter;" +
      "WebGLRenderingContext.prototype.getParameter=function(param){if(param===37445)return P.gpuV;if(param===37446)return P.gpuR;return origGP.apply(this,arguments);};" +
      "}" +
      // 4. Popup Blocker & Parent Notifier
      "window.open=function(u){try{window.parent.postMessage({type:'MINIAPP_POPUP_BLOCKED',url:String(u||'')},'*');}catch(e){}return null;};" +
      "document.addEventListener('click',function(ev){var a=ev.target&&ev.target.closest?ev.target.closest('a'):null;if(a&&a.target==='_blank'){a.target='_self';}},true);" +
      "window.parent.postMessage({type:'MINIAPP_LOADED',status:" + status + ",host:" + JSON.stringify(hostName) + ",profile:P.code},'*');" +
      "}catch(e){}" +
      "})();" +
      "</script>";

    if (/<head[^>]*>/i.test(html)) {
      html = html.replace(/<head([^>]*)>/i, "<head$1>" + guardScript);
    } else {
      html = guardScript + html;
    }

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(html);
  } catch (err) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(
      "<!DOCTYPE html><html><body style='margin:0;background:#070b18;color:#fff;font-family:monospace;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;padding:20px;'>" +
      "<div><div style='font-size:34px;margin-bottom:10px;'>⚠️</div>" +
      "<div style='color:#fda4af;font-size:14px;font-weight:bold;'>SITE UNREACHABLE</div>" +
      "<div style='color:#94a3b8;font-size:12px;margin-top:6px;'>" + escapeHtml(err.message || "Network error") + "</div></div>" +
      "<script>try{window.parent.postMessage({type:'MINIAPP_HTTP_ERROR',status:502,host:" + JSON.stringify(hostName) + "},'*');}catch(e){}</script>" +
      "</body></html>"
    );
  }
}

// ============================================================================
// 3. TELEGRAM CLIENT FACTORY, SMART POLLING & DEEP ENTITY EXTRACTOR
// ============================================================================
async function loadAllAccounts() {
  let accounts = (await fbGet("panel/accounts")) || [];
  if (!Array.isArray(accounts)) accounts = Object.values(accounts);
  return accounts.filter(Boolean);
}

async function connectAccount(acc, defaultApiConfig, idxHint) {
  const apiId = Number(acc.apiId || (defaultApiConfig && defaultApiConfig.apiId));
  const apiHash = String(acc.apiHash || (defaultApiConfig && defaultApiConfig.apiHash) || "");
  if (!apiId || !apiHash || !acc.session) {
    throw new Error("Missing session or API_ID/API_HASH for " + (acc.phone || "ID"));
  }
  // Each Telegram ID connects with its own dedicated Device Profile (A, B, C...)!
  const prof = getVirtualProfileForPhone(acc.phone, idxHint);
  const client = new TelegramClient(new StringSession(acc.session), apiId, apiHash, {
    connectionRetries: 2,
    deviceModel: prof.deviceModel,
    systemVersion: prof.systemVersion,
    appVersion: "10.14.5",
    langCode: "en",
    systemLangCode: "en-US"
  });
  await client.connect();
  return client;
}

async function resolveDmTarget(client, rawTarget) {
  let clean = String(rawTarget || "").trim();
  if (clean.indexOf("t.me/") !== -1) {
    clean = clean.split("t.me/")[1].split("?")[0].split("/")[0].trim();
  }
  if (/^\d{5,15}$/.test(clean)) {
    const numId = Number(clean);
    try {
      return await client.getInputEntity(numId);
    } catch (e1) {
      const dialogs = await client.getDialogs({ limit: 120 });
      for (let i = 0; i < dialogs.length; i++) {
        const d = dialogs[i];
        const entId = d && d.entity && d.entity.id ? String(d.entity.id) : "";
        if (entId === clean) return d.inputEntity || d.entity;
      }
      throw new Error("Numeric User ID " + clean + " not in recent chats. Use @username or message once first.");
    }
  }
  const lookup = clean.startsWith("+") ? clean : clean.replace(/^@/, "");
  return await client.getInputEntity(lookup);
}

function parseReferBotLink(rawInput) {
  const str = String(rawInput || "").trim();
  let botUser = str;
  let appShortName = "";
  let startParam = "";
  if (str.indexOf("t.me/") !== -1) {
    const afterTme = str.split("t.me/")[1];
    const qParts = afterTme.split("?");
    const segs = qParts[0].split("/").filter(Boolean);
    botUser = (segs[0] || "").trim();
    if (segs.length >= 2 && !/^\d+$/.test(segs[1])) appShortName = segs[1].trim();
    if (qParts[1]) {
      const p = new URLSearchParams(qParts[1]);
      if (p.get("start")) startParam = p.get("start");
      else if (p.get("startapp")) startParam = p.get("startapp");
    }
  } else if (str.indexOf(" ") !== -1) {
    const sp = str.split(/\s+/);
    botUser = sp[0];
    startParam = sp[1] || "";
  }
  botUser = botUser.replace("@", "").trim();
  return { botUser: botUser, appShortName: appShortName, startParam: startParam };
}

function isAddlistUrl(url) {
  return /t\.me\/addlist\/[A-Za-z0-9_-]+/i.test(String(url || "").trim());
}

function isPrivateInviteUrl(url) {
  const u = String(url || "").trim();
  return u.indexOf("t.me/+") !== -1 || u.indexOf("t.me/joinchat/") !== -1 || u.indexOf("telegram.me/+") !== -1 || u.indexOf("telegram.me/joinchat/") !== -1;
}

function isPublicChannelUrl(url, currentBotUser) {
  const u = String(url || "").trim();
  if (isPrivateInviteUrl(u) || isAddlistUrl(u)) return false;
  const m = u.match(/(?:t\.me|telegram\.me)\/(?:s\/)?([A-Za-z0-9_]{4,})(?:\/?\?.*|\/\d+|\/)?$/i);
  if (!m) return false;
  const uname = m[1].toLowerCase();
  if (uname === "addlist" || uname === "share" || uname === "proxy" || uname === "socks" || uname === "c") return false;
  if (uname.endsWith("bot")) return false;
  if (currentBotUser && uname === String(currentBotUser).toLowerCase().replace("@", "")) return false;
  return true;
}

function isMiniAppButton(btn) {
  if (!btn) return false;
  const cls = String(btn.className || "");
  const url = String(btn.url || "");
  const txt = String(btn.text || "").toLowerCase();
  if (cls.indexOf("WebView") !== -1) return true;
  if (url.indexOf("startapp=") !== -1) return true;
  if (/t\.me\/[A-Za-z0-9_]+bot\/[A-Za-z0-9_]+/i.test(url)) return true;
  if (url && !url.includes("t.me/") && !url.includes("telegram.me/") && /verify|captcha|human|mini.?app|web.?app/i.test(txt)) {
    return true;
  }
  return false;
}

async function waitForBotReply(client, botEntity, prevMaxMsgId, watchedMsgId, prevEditDate, prevWatchedText, maxWaitMs) {
  const deadline = Date.now() + (maxWaitMs || 10000);
  let latestMsgs = [];
  while (Date.now() < deadline) {
    await sleepMs(700);
    try {
      latestMsgs = await client.getMessages(botEntity, { limit: 6 });
    } catch (e) {
      continue;
    }
    if (!latestMsgs || !latestMsgs.length) continue;

    const newIncoming = latestMsgs.filter(function (m) {
      return m && !m.out && Number(m.id) > Number(prevMaxMsgId || 0);
    });
    if (newIncoming.length > 0) {
      await sleepMs(500);
      try {
        latestMsgs = await client.getMessages(botEntity, { limit: 6 });
      } catch (e) {}
      return { gotReply: true, replyType: "NEW_MESSAGE", messages: latestMsgs };
    }

    if (watchedMsgId) {
      const watched = latestMsgs.find(function (m) {
        return m && Number(m.id) === Number(watchedMsgId);
      });
      if (watched) {
        const curEdit = Number(watched.editDate || 0);
        const curText = String(watched.message || "");
        if ((prevEditDate !== null && curEdit > prevEditDate) || (prevWatchedText !== null && curText !== prevWatchedText)) {
          return { gotReply: true, replyType: "EDITED_MESSAGE", messages: latestMsgs };
        }
      }
    }
  }
  return { gotReply: false, replyType: "TIMEOUT", messages: latestMsgs };
}

function extractDeepStateFromMessages(msgs, currentBotUser) {
  const incomingMsgs = (msgs || []).filter(function (m) {
    return m && !m.out;
  });
  const topMsg = incomingMsgs[0] || (msgs && msgs[0]) || null;

  const inlineButtons = [];
  const replyButtons = [];
  const publicChannels = [];
  const privateChannels = [];
  const addlistLinks = [];
  const miniAppButtons = [];
  let hasContactShareButton = false;
  let contactShareText = "";
  let primaryBtnMsgId = topMsg ? topMsg.id : 0;
  let primaryEditDate = topMsg ? Number(topMsg.editDate || 0) : 0;
  const seenUrls = {};

  function registerLink(rawUrl, label) {
    const u = String(rawUrl || "").trim().replace(/[),.;]+$/, "");
    if (!u) return;
    const norm = u.toLowerCase();
    if (seenUrls[norm]) return;
    if (isAddlistUrl(u)) {
      seenUrls[norm] = true;
      addlistLinks.push({ text: label || "Folder List", url: u, type: "ADDLIST" });
    } else if (isPrivateInviteUrl(u)) {
      seenUrls[norm] = true;
      privateChannels.push({ text: label || "Private Channel", url: u, type: "PRIVATE" });
    } else if (isPublicChannelUrl(u, currentBotUser)) {
      seenUrls[norm] = true;
      publicChannels.push({ text: label || "Public Channel", url: u, type: "PUBLIC" });
    }
  }

  const scanCount = Math.min(3, incomingMsgs.length);
  const combinedTexts = [];

  for (let mIdx = 0; mIdx < scanCount; mIdx++) {
    const msg = incomingMsgs[mIdx];
    const msgTxt = String(msg.message || "");
    if (msgTxt) combinedTexts.push("[Msg#" + msg.id + "]: " + msgTxt);

    const entities = Array.isArray(msg.entities) ? msg.entities : [];
    for (let eIdx = 0; eIdx < entities.length; eIdx++) {
      const ent = entities[eIdx];
      if (!ent) continue;
      if (ent.url) {
        const label = msgTxt.substr(ent.offset || 0, ent.length || 30).trim();
        registerLink(ent.url, label || "Hidden Link");
      } else if (String(ent.className || "").indexOf("Url") !== -1) {
        const subUrl = msgTxt.substr(ent.offset || 0, ent.length || 0).trim();
        if (subUrl) registerLink(subUrl.startsWith("http") ? subUrl : "https://" + subUrl, "Text URL");
      }
    }

    if (mIdx < 2) {
      const plainLinks = msgTxt.match(/https?:\/\/(?:t\.me|telegram\.me)\/[^\s<>"')]+/gi) || [];
      for (let pl = 0; pl < plainLinks.length; pl++) registerLink(plainLinks[pl], "Text Link");
      const atMentions = msgTxt.match(/@([A-Za-z0-9_]{5,32})/g) || [];
      for (let am = 0; am < atMentions.length; am++) {
        const uname = atMentions[am].replace("@", "");
        if (!uname.toLowerCase().endsWith("bot") && (!currentBotUser || uname.toLowerCase() !== currentBotUser.toLowerCase())) {
          registerLink("https://t.me/" + uname, atMentions[am]);
        }
      }
    }

    if (msg.replyMarkup) {
      const rmClass = String(msg.replyMarkup.className || "");
      const rows = Array.isArray(msg.replyMarkup.rows) ? msg.replyMarkup.rows : [];
      for (let r = 0; r < rows.length; r++) {
        const btns = Array.isArray(rows[r].buttons) ? rows[r].buttons : [];
        for (let b = 0; b < btns.length; b++) {
          const btn = btns[b];
          if (!btn) continue;
          const cls = String(btn.className || "");
          const txt = String(btn.text || "");
          const url = String(btn.url || "");

          if (cls === "KeyboardButtonRequestPhone" || (rmClass === "ReplyKeyboardMarkup" && /contact|phone|number|share.*mobile/i.test(txt))) {
            hasContactShareButton = true;
            contactShareText = txt || "Share Contact";
            continue;
          }
          if (rmClass === "ReplyKeyboardMarkup" && mIdx === 0) {
            if (txt) replyButtons.push(txt);
            continue;
          }
          if (rmClass === "ReplyInlineMarkup" || url || btn.data || cls.indexOf("WebView") !== -1) {
            if (inlineButtons.length === 0 || msg.id === primaryBtnMsgId) {
              if (inlineButtons.length === 0) {
                primaryBtnMsgId = msg.id;
                primaryEditDate = Number(msg.editDate || 0);
              }
              const info = {
                index: inlineButtons.length + 1,
                msgId: msg.id,
                text: txt || ("Button #" + (inlineButtons.length + 1)),
                url: url,
                hasData: Boolean(btn.data),
                dataHex: btn.data ? Buffer.from(btn.data).toString("hex") : "",
                className: cls,
                isWebView: cls.indexOf("WebView") !== -1,
                isMiniApp: isMiniAppButton(btn)
              };
              inlineButtons.push(info);
              if (url) registerLink(url, info.text);
              if (info.isMiniApp) miniAppButtons.push(info);
            } else if (url && mIdx < 2) {
              registerLink(url, txt || "Join");
            }
          }
        }
      }
    }
  }

  return {
    latestMsgId: topMsg ? Number(topMsg.id) : 0,
    primaryBtnMsgId: primaryBtnMsgId,
    primaryEditDate: primaryEditDate,
    latestText: topMsg ? String(topMsg.message || "") : "",
    combinedText: combinedTexts.join("\n\n").substring(0, 2200),
    inlineButtons: inlineButtons,
    replyButtons: replyButtons,
    publicChannels: publicChannels,
    privateChannels: privateChannels,
    addlistLinks: addlistLinks,
    miniAppButtons: miniAppButtons,
    hasContactShareButton: hasContactShareButton,
    contactShareText: contactShareText
  };
}

// ============================================================================
// 4. GEMINI AI DECISION BRAIN
// ============================================================================
async function askGeminiNextStep(aiConfig, statePacket) {
  const apiKey = String((aiConfig && aiConfig.apiKey) || "").trim();
  const model = String((aiConfig && aiConfig.model) || "gemini-2.5-flash").trim();

  function ruleFallback(reasonPrefix) {
    const unjoinedPub = statePacket.unjoinedPublicCount || 0;
    const unjoinedPriv = statePacket.unjoinedPrivateCount || 0;
    const unjoinedAddlist = statePacket.unjoinedAddlistCount || 0;
    const lowerText = String(statePacket.latestText || "").toLowerCase();

    if (unjoinedPub > 0 || unjoinedPriv > 0 || unjoinedAddlist > 0) {
      return {
        usedAi: false,
        understanding: (reasonPrefix ? reasonPrefix + " | " : "") + "Need to join " + (unjoinedPub + unjoinedPriv + unjoinedAddlist) + " channel(s).",
        nextAction: "JOIN_CHANNELS",
        buttonIndex: 0,
        replyText: ""
      };
    }

    if (statePacket.hasContactShareButton && !statePacket.contactAlreadyShared) {
      return { usedAi: false, understanding: "Bot requested Contact Share.", nextAction: "SHARE_CONTACT", buttonIndex: 0, replyText: "" };
    }

    if (statePacket.miniAppButtons && statePacket.miniAppButtons.length > 0 && !statePacket.miniAppAlreadyOpened) {
      const ma = statePacket.miniAppButtons[statePacket.miniAppButtons.length - 1];
      return { usedAi: false, understanding: "Open Verification Mini-App [" + ma.text + "].", nextAction: "OPEN_MINIAPP", buttonIndex: ma.index, replyText: "" };
    }

    if (
      /refer.*success|congratulations|welcome.*menu|your balance|withdraw|main menu|refer & earn|invite friends|account verified|already verified/i.test(lowerText) &&
      !/must join|join all|join our channels|verify first|not joined|please join/i.test(lowerText)
    ) {
      return { usedAi: false, understanding: "Reached Main Menu / Refer Done!", nextAction: "DONE", buttonIndex: 0, replyText: "" };
    }

    const btns = statePacket.inlineButtons || [];
    if (btns.length > 0) {
      let targetBtn = null;
      for (let i = btns.length - 1; i >= 0; i--) {
        if (btns[i].hasData && /claim|joined|verify|check|continue|confirm|done|next|unlock/i.test(btns[i].text)) {
          targetBtn = btns[i];
          break;
        }
      }
      if (!targetBtn) {
        const last = btns[btns.length - 1];
        if (last && last.hasData) targetBtn = last;
      }
      if (targetBtn) {
        return { usedAi: false, understanding: "Click inline button [" + targetBtn.text + "].", nextAction: "CLICK_INLINE", buttonIndex: targetBtn.index, replyText: "" };
      }
    }

    const rBtns = statePacket.replyButtons || [];
    for (let r = 0; r < rBtns.length; r++) {
      if (/claim|joined|verify|check|continue|bonus|start/i.test(rBtns[r])) {
        return { usedAi: false, understanding: "Click reply button [" + rBtns[r] + "].", nextAction: "CLICK_REPLY_BTN", buttonIndex: 0, replyText: rBtns[r] };
      }
    }

    return { usedAi: false, understanding: "No more pending tasks.", nextAction: "DONE", buttonIndex: 0, replyText: "" };
  }

  if (!apiKey) return ruleFallback("");

  const promptText =
    "You are an autonomous Telegram Bot Referral Verification Agent.\n" +
    "Read the Telegram bot's latest reply and choose the SINGLE BEST NEXT ACTION.\n\n" +
    "STATE:\n" +
    "- Latest Bot Message: " + JSON.stringify(statePacket.latestText || "") + "\n" +
    "- Recent Context: " + JSON.stringify((statePacket.combinedText || "").substring(0, 1200)) + "\n" +
    "- Callback Alert: " + JSON.stringify(statePacket.callbackAlert || "") + "\n" +
    "- Unjoined Public: " + (statePacket.unjoinedPublicCount || 0) + ", Private: " + (statePacket.unjoinedPrivateCount || 0) + ", Addlist: " + (statePacket.unjoinedAddlistCount || 0) + "\n" +
    "- Inline Buttons: " + JSON.stringify((statePacket.inlineButtons || []).map(function (b) {
      return { index: b.index, text: b.text, hasData: b.hasData, isMiniApp: b.isMiniApp, isWebView: b.isWebView };
    })) + "\n" +
    "- Reply Buttons: " + JSON.stringify(statePacket.replyButtons || []) + "\n" +
    "- Contact Share Available: " + Boolean(statePacket.hasContactShareButton) + " (Already Shared: " + Boolean(statePacket.contactAlreadyShared) + ")\n" +
    "- Mini-App Available: " + Boolean(statePacket.miniAppButtons && statePacket.miniAppButtons.length > 0) + " (Already Opened: " + Boolean(statePacket.miniAppAlreadyOpened) + ")\n" +
    "- Round: " + (statePacket.round || 1) + " | History: " + JSON.stringify(statePacket.history || []) + "\n\n" +
    "RULES:\n" +
    "1. Unjoined channels > 0 -> JOIN_CHANNELS.\n" +
    "2. Channels joined & Claim/Joined/Verify callback button exists -> CLICK_INLINE (1-based buttonIndex).\n" +
    "3. Contact share requested & not shared -> SHARE_CONTACT.\n" +
    "4. Choose OPEN_MINIAPP only if bot specifically requires Mini-App/WebApp verification and not already opened.\n" +
    "5. Simple math/text captcha -> SEND_TEXT with exact answer in replyText.\n" +
    "6. Reply keyboard button needed -> CLICK_REPLY_BTN with replyText.\n" +
    "7. Main menu / verified / complete -> DONE.\n\n" +
    'Return ONLY valid JSON: {"understanding":"short reason","nextAction":"JOIN_CHANNELS|CLICK_INLINE|CLICK_REPLY_BTN|SHARE_CONTACT|OPEN_MINIAPP|SEND_TEXT|DONE","buttonIndex":0,"replyText":""}';

  try {
    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(apiKey);
    const r = await withTimeout(
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 240 }
        })
      }),
      8500,
      "Gemini timeout"
    );
    if (!r.ok) return ruleFallback("Gemini HTTP " + r.status);
    const data = await r.json();
    const rawOut =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] &&
      data.candidates[0].content.parts[0].text;
    if (!rawOut) return ruleFallback("Empty Gemini");
    const cleaned = rawOut.replace(/```json/gi, "").replace(/```/g, "").trim();
    const m = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(m ? m[0] : cleaned);
    return {
      usedAi: true,
      model: model,
      understanding: String(parsed.understanding || "AI decided"),
      nextAction: String(parsed.nextAction || "DONE").toUpperCase(),
      buttonIndex: Number(parsed.buttonIndex || 0),
      replyText: String(parsed.replyText || "")
    };
  } catch (err) {
    return ruleFallback("AI Fallback");
  }
}

// ============================================================================
// 5. CORE AUTOMATION ENGINES (OLDEST 50, JOIN, BLOCK BOTS, FOLDERS, MINI-APP, 0MS DM)
// ============================================================================
async function leaveOldestChannels(client, countToLeave) {
  const limitTarget = Math.max(1, Math.min(80, parseInt(countToLeave, 10) || 50));
  const dialogs = await client.getDialogs({ limit: 450 });
  const candidates = [];
  for (let i = 0; i < dialogs.length; i++) {
    const d = dialogs[i];
    if (!d || !d.entity || !(d.isChannel || d.isGroup) || d.entity.creator === true) continue;
    candidates.push({ dialog: d, date: Number(d.date || (d.message && d.message.date) || 0) });
  }
  candidates.sort(function (a, b) {
    return a.date - b.date;
  });
  const toLeave = candidates.slice(0, limitTarget);
  let leftCount = 0;
  for (let j = 0; j < toLeave.length; j++) {
    const item = toLeave[j];
    try {
      const entity = item.dialog.inputEntity || item.dialog.entity;
      if (item.dialog.isChannel) {
        await client.invoke(new Api.channels.LeaveChannel({ channel: entity }));
      } else if (item.dialog.entity && item.dialog.entity.id) {
        await client.invoke(new Api.messages.DeleteChatUser({ chatId: item.dialog.entity.id, userId: new Api.InputUserSelf() }));
      }
      leftCount++;
      await sleepMs(100);
    } catch (e) {}
  }
  return { totalScanned: candidates.length, leftCount: leftCount };
}

async function joinSingleChannelWithAutoClean(client, rawUrl, isPrivate) {
  const url = String(rawUrl || "").trim();
  async function attemptJoin() {
    if (isAddlistUrl(url) && Api.chatlists && Api.chatlists.CheckChatlistInvite) {
      const slug = url.split("addlist/")[1].split("?")[0].replace(/\//g, "").trim();
      const chk = await client.invoke(new Api.chatlists.CheckChatlistInvite({ slug: slug }));
      if (chk && chk.peers && chk.peers.length > 0) {
        await client.invoke(new Api.chatlists.JoinChatlistInvite({ slug: slug, peers: chk.peers }));
        return { joined: true, status: "JOINED_ADDLIST (" + chk.peers.length + ")" };
      }
      return { joined: true, status: "ADDLIST_OK" };
    }
    if (isPrivate || isPrivateInviteUrl(url)) {
      const hash = url.split("joinchat/").pop().split("+").pop().split("?")[0].replace(/\//g, "").trim();
      try {
        await client.invoke(new Api.messages.ImportChatInvite({ hash: hash }));
        return { joined: true, status: "JOINED_PRIVATE" };
      } catch (e) {
        const msg = String(e.message || "");
        if (msg.indexOf("INVITE_REQUEST_SENT") !== -1) return { joined: true, status: "REQUEST_SENT" };
        if (msg.indexOf("USER_ALREADY_PARTICIPANT") !== -1) return { joined: true, status: "ALREADY_MEMBER" };
        throw e;
      }
    } else {
      const cleanUser = url.replace(/^https?:\/\/(t\.me|telegram\.me)\/(?:s\/)?/i, "").replace("@", "").split("?")[0].split("/")[0].trim();
      try {
        await client.invoke(new Api.channels.JoinChannel({ channel: cleanUser }));
        return { joined: true, status: "JOINED_PUBLIC" };
      } catch (e) {
        const msg = String(e.message || "");
        if (msg.indexOf("USER_ALREADY_PARTICIPANT") !== -1) return { joined: true, status: "ALREADY_MEMBER" };
        if (msg.indexOf("INVITE_REQUEST_SENT") !== -1) return { joined: true, status: "REQUEST_SENT" };
        throw e;
      }
    }
  }
  try {
    return await attemptJoin();
  } catch (err) {
    if (String(err.message || "").indexOf("CHANNELS_TOO_MUCH") !== -1) {
      const cleanRes = await leaveOldestChannels(client, 50);
      const retryRes = await attemptJoin();
      retryRes.autoCleaned = cleanRes.leftCount;
      return retryRes;
    }
    throw err;
  }
}

async function blockAllBotsOnAccount(client) {
  const dialogs = await client.getDialogs({ limit: 500 });
  const botDialogs = [];
  for (let i = 0; i < dialogs.length; i++) {
    const d = dialogs[i];
    if (d && d.entity && d.entity.className === "User" && d.entity.bot === true) botDialogs.push(d);
  }
  let blockedCount = 0;
  const errors = [];
  for (let j = 0; j < botDialogs.length; j++) {
    const bd = botDialogs[j];
    const peer = bd.inputEntity || bd.entity;
    const bName = bd.entity.username ? "@" + bd.entity.username : (bd.title || "Bot");
    try {
      await client.invoke(new Api.contacts.Block({ id: peer }));
      try {
        await client.invoke(new Api.messages.DeleteHistory({ peer: peer, maxId: 0, revoke: true }));
      } catch (e2) {}
      blockedCount++;
      await sleepMs(120);
    } catch (e) {
      if (errors.length < 4) errors.push(bName + ": " + (e.message || "Error"));
    }
  }
  return { totalBotsFound: botDialogs.length, blockedCount: blockedCount, errors: errors };
}

async function buildSuperStylishFoldersOnAccount(client) {
  let deletedCount = 0;
  let createdCount = 0;
  const createdNames = [];
  const errors = [];

  try {
    const filtersRes = await client.invoke(new Api.messages.GetDialogFilters());
    const filtersArr = Array.isArray(filtersRes) ? filtersRes : (filtersRes && Array.isArray(filtersRes.filters) ? filtersRes.filters : []);
    for (let i = 0; i < filtersArr.length; i++) {
      const f = filtersArr[i];
      if (!f || f.className === "DialogFilterDefault" || !f.id) continue;
      try {
        await client.invoke(new Api.messages.UpdateDialogFilter({ id: Number(f.id) }));
        deletedCount++;
        await sleepMs(140);
      } catch (e) {
        errors.push("Del#" + f.id);
      }
    }
  } catch (e) {
    errors.push("GetFilters: " + e.message);
  }

  const stylishFolders = [
    { id: 2, title: "★ ᴘᴇʀꜱᴏɴ", emoticon: "👤", contacts: true, nonContacts: true, groups: false, broadcasts: false, bots: false },
    { id: 3, title: "★ ᴄʜᴀɴɴᴇʟ", emoticon: "📢", contacts: false, nonContacts: false, groups: false, broadcasts: true, bots: false },
    { id: 4, title: "★ ɢʀᴏᴜᴘꜱ", emoticon: "👥", contacts: false, nonContacts: false, groups: true, broadcasts: false, bots: false },
    { id: 5, title: "★ ʙᴏᴛꜱ", emoticon: "🤖", contacts: false, nonContacts: false, groups: false, broadcasts: false, bots: true }
  ];

  for (let k = 0; k < stylishFolders.length; k++) {
    const cfg = stylishFolders[k];
    let saved = false;
    const baseProps = {
      id: cfg.id,
      emoticon: cfg.emoticon,
      contacts: cfg.contacts,
      nonContacts: cfg.nonContacts,
      groups: cfg.groups,
      broadcasts: cfg.broadcasts,
      bots: cfg.bots,
      excludeMuted: false,
      excludeRead: false,
      excludeArchived: false,
      pinnedPeers: [],
      includePeers: [],
      excludePeers: []
    };
    try {
      await client.invoke(new Api.messages.UpdateDialogFilter({ id: cfg.id, filter: new Api.DialogFilter(Object.assign({ title: cfg.title }, baseProps)) }));
      saved = true;
    } catch (e1) {
      if (Api.TextWithEntities) {
        try {
          await client.invoke(new Api.messages.UpdateDialogFilter({ id: cfg.id, filter: new Api.DialogFilter(Object.assign({ title: new Api.TextWithEntities({ text: cfg.title, entities: [] }) }, baseProps)) }));
          saved = true;
        } catch (e2) {
          errors.push(cfg.title + ": " + e2.message);
        }
      } else {
        errors.push(cfg.title + ": " + e1.message);
      }
    }
    if (saved) {
      createdCount++;
      createdNames.push(cfg.emoticon + " " + cfg.title);
    }
    await sleepMs(160);
  }
  return { deletedCount: deletedCount, createdCount: createdCount, createdNames: createdNames, errors: errors };
}

async function fetchRealMiniAppWebViewUrl(client, botEntity, appShortName, startParam, maBtn) {
  let webViewUrl = "";

  if (maBtn && maBtn.url && !maBtn.isWebView && /^https?:\/\//i.test(maBtn.url) && maBtn.url.indexOf("t.me/") === -1) {
    return maBtn.url;
  }

  if (appShortName && Api.messages.RequestAppWebView && Api.InputBotAppShortName) {
    try {
      const r1 = await client.invoke(new Api.messages.RequestAppWebView({
        peer: botEntity,
        app: new Api.InputBotAppShortName({ botId: botEntity, shortName: appShortName }),
        startParam: startParam || undefined,
        platform: "android",
        writeAllowed: true
      }));
      if (r1 && r1.url) webViewUrl = r1.url;
    } catch (e) {}
  }

  if (!webViewUrl && maBtn && maBtn.isWebView) {
    try {
      const r2 = await client.invoke(new Api.messages.RequestWebView({
        peer: botEntity,
        bot: botEntity,
        platform: "android",
        fromBotMenu: false,
        url: maBtn.url || undefined,
        startParam: startParam || undefined
      }));
      if (r2 && r2.url) webViewUrl = r2.url;
    } catch (e) {}
  }

  if (!webViewUrl && maBtn && maBtn.url && Api.messages.RequestSimpleWebView) {
    try {
      const rS = await client.invoke(new Api.messages.RequestSimpleWebView({ bot: botEntity, url: maBtn.url, platform: "android" }));
      if (rS && rS.url) webViewUrl = rS.url;
    } catch (e) {}
  }

  if (!webViewUrl && Api.messages.RequestMainWebView) {
    try {
      const r3 = await client.invoke(new Api.messages.RequestMainWebView({ peer: botEntity, bot: botEntity, platform: "android", startParam: startParam || undefined }));
      if (r3 && r3.url) webViewUrl = r3.url;
    } catch (e) {}
  }

  if (!webViewUrl && maBtn && maBtn.url && /^https?:\/\//i.test(maBtn.url)) webViewUrl = maBtn.url;
  return webViewUrl;
}

async function executePrecisionFirstDm(allAccounts, defaultApi, job) {
  const target = String(job.target || "").trim();
  const messageText = String(job.message || "").trim();
  const fireEpochMs = Number(job.fireEpochMs || 0);
  const reqPhones = Array.isArray(job.phones) ? job.phones : [];

  const pool = reqPhones.indexOf("ALL") !== -1 || reqPhones.length === 0
    ? allAccounts
    : allAccounts.filter(function (a) { return reqPhones.indexOf(a.phone) !== -1; });

  if (!pool.length || !target || !messageText) return { success: false, sent: 0, total: 0, logs: ["❌ Missing ID, Target or Message!"] };

  if (fireEpochMs > 0) {
    const initialWait = (fireEpochMs - 4500) - Date.now();
    if (initialWait > 0 && initialWait <= 48000) await sleepMs(initialWait);
  }

  const readyClients = [];
  const connectErrors = [];
  await Promise.allSettled(pool.map(async function (acc, idx) {
    try {
      const client = await connectAccount(acc, defaultApi, idx);
      try {
        const peer = await resolveDmTarget(client, target);
        readyClients.push({ acc: acc, client: client, peer: peer });
      } catch (e2) {
        await safeDisconnect(client);
        connectErrors.push("🔴 <b>" + escapeHtml(acc.name || acc.phone) + ":</b> " + escapeHtml(e2.message));
      }
    } catch (e1) {
      connectErrors.push("🔴 <b>" + escapeHtml(acc.name || acc.phone) + ":</b> " + escapeHtml(e1.message));
    }
  }));

  if (!readyClients.length) return { success: false, sent: 0, total: pool.length, logs: connectErrors.length ? connectErrors : ["❌ Connection failed"] };

  const releaseEpochMs = fireEpochMs > 0 ? (fireEpochMs - NETWORK_LEAD_MS) : 0;
  if (releaseEpochMs > Date.now()) {
    const remMs = Math.min(10000, releaseEpochMs - Date.now());
    if (remMs > 18) await sleepMs(remMs - 15);
    while (Date.now() < releaseEpochMs && (releaseEpochMs - Date.now()) < 30) {}
  }

  let sentCount = 0;
  const deliveryLogs = connectErrors.slice();
  await Promise.allSettled(readyClients.map(async function (item) {
    try {
      await item.client.sendMessage(item.peer, { message: messageText });
      const drift = fireEpochMs > 0 ? (Date.now() - fireEpochMs) : 0;
      sentCount++;
      deliveryLogs.push(
        "🟢 <b>" + escapeHtml(item.acc.name || item.acc.phone) + "</b> ➔ <code>" + escapeHtml(target) + "</code>" +
        (fireEpochMs > 0 ? " (<b>" + (drift >= 0 ? "+" : "") + drift + "ms</b>)" : " (Instant)")
      );
    } catch (e) {
      deliveryLogs.push("🔴 <b>" + escapeHtml(item.acc.name || item.acc.phone) + ":</b> " + escapeHtml(e.message));
    } finally {
      await safeDisconnect(item.client);
    }
  }));

  return { success: sentCount > 0, sent: sentCount, total: pool.length, logs: deliveryLogs };
}

// ============================================================================
// 6. DIRECT TELEGRAM BOT, CRON WORKER & WEBHOOK
// ============================================================================
async function tgBotCall(token, method, payload) {
  try {
    const r = await fetch("https://api.telegram.org/bot" + token + "/" + method, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload || {})
    });
    return await r.json();
  } catch (e) {
    return { ok: false, description: e.message };
  }
}

async function notifyAdminBot(htmlText, customChatId) {
  const botCfg = (await fbGet("panel2/bot_config")) || {};
  const targetChat = customChatId || botCfg.adminChatId;
  if (!botCfg.token || !targetChat) return;
  await tgBotCall(botCfg.token, "sendMessage", { chat_id: targetChat, text: htmlText, parse_mode: "HTML", disable_web_page_preview: true });
}

const BOT_MAIN_KB = {
  keyboard: [
    [{ text: "⏰ FIRST DM SNIPER" }, { text: "🚀 ADVANCED REFER BOT" }],
    [{ text: "🚫 BLOCK ALL BOTS" }, { text: "📂 SUPER STYLISH FOLDERS" }],
    [{ text: "🧹 LEAVE OLDEST 50 CHANNELS" }, { text: "📋 SCHEDULED DM QUEUE" }],
    [{ text: "📱 CONNECTED IDs" }, { text: "🌐 OPEN WEB PANEL" }],
    [{ text: "🔒 LOCK BOT" }]
  ],
  resize_keyboard: true
};

const BOT_CANCEL_KB = { keyboard: [[{ text: "❌ CANCEL" }]], resize_keyboard: true };

function buildAccountPickerKeyboard(accounts, includeAllButton) {
  const rows = [];
  if (includeAllButton) rows.push([{ text: "✅ ALL CONNECTED IDs (" + accounts.length + ")" }]);
  let row = [];
  for (let i = 0; i < accounts.length; i++) {
    const a = accounts[i];
    row.push({ text: "📱 #" + (i + 1) + " " + String(a.name || "ID").substring(0, 12) + " (" + String(a.phone || "").slice(-4) + ")" });
    if (row.length === 2) {
      rows.push(row);
      row = [];
    }
  }
  if (row.length > 0) rows.push(row);
  rows.push([{ text: "❌ CANCEL" }]);
  return { keyboard: rows, resize_keyboard: true };
}

function matchPickedAccount(text, accounts) {
  const t = String(text || "").trim();
  if (t.indexOf("ALL CONNECTED") !== -1 || t.toUpperCase() === "ALL") {
    return { isAll: true, phones: ["ALL"], label: "ALL (" + accounts.length + " IDs)" };
  }
  const m = t.match(/#(\d+)/);
  if (m && accounts[parseInt(m[1], 10) - 1]) {
    const a = accounts[parseInt(m[1], 10) - 1];
    return { isAll: false, phones: [a.phone], label: (a.name || "ID") + " (" + a.phone + ")" };
  }
  const digits = t.replace(/\D/g, "");
  if (digits.length >= 4) {
    for (let i = 0; i < accounts.length; i++) {
      if (String(accounts[i].phone || "").endsWith(digits)) {
        return { isAll: false, phones: [accounts[i].phone], label: (accounts[i].name || "ID") + " (" + accounts[i].phone + ")" };
      }
    }
  }
  return null;
}

async function handleCronSniperSweep(req, res) {
  const rawJobs = (await fbGet("panel2/scheduled_dms")) || {};
  const jobs = Object.values(rawJobs).filter(Boolean);
  const nowMs = Date.now();
  const dueJobs = jobs.filter(function (j) {
    if (!j || j.status === "FIRING" || j.status === "FIRED") return false;
    const diff = Number(j.fireEpochMs || 0) - nowMs;
    return diff <= 52000 && diff >= -8000;
  });
  if (!dueJobs.length) return res.status(200).json({ ok: true, checked: jobs.length, fired: 0 });

  const allAccounts = await loadAllAccounts();
  const defaultApi = (await fbGet("panel/api_config")) || {};
  const results = [];
  await Promise.allSettled(dueJobs.map(async function (job) {
    job.status = "FIRING";
    await fbSet("panel2/scheduled_dms/" + job.id, job);
    const execRes = await executePrecisionFirstDm(allAccounts, defaultApi, job);
    await fbSet("panel2/scheduled_dms/" + job.id, null);
    await notifyAdminBot(
      (execRes.success ? "🎯 <b>EXACT-TIME FIRST-DM FIRED!</b>" : "❌ <b>TIMED DM FAILED!</b>") + "\n\n" +
      "👤 <b>Target:</b> <code>" + escapeHtml(job.target) + "</code>\n⏰ <b>Time:</b> <code>" + escapeHtml(job.istTimeStr) + "</code>\n\n" + execRes.logs.join("\n"),
      job.adminChatId
    );
    results.push({ id: job.id, sent: execRes.sent });
  }));
  return res.status(200).json({ ok: true, fired: results.length, results: results });
}

async function handleTelegramBotWebhook(req, res) {
  const botCfg = (await fbGet("panel2/bot_config")) || {};
  if (!botCfg.token) return res.status(200).json({ ok: true });
  const update = parseReqBody(req);
  const msgObj = update.message;
  if (!msgObj || !msgObj.chat) return res.status(200).json({ ok: true });

  const chatId = String(msgObj.chat.id);
  const text = String(msgObj.text || "").trim();
  const statePath = "panel2/bot_states/" + chatId;
  let uState = (await fbGet(statePath)) || { unlocked: false, step: "" };

  async function replyBot(htmlText, kb) {
    await tgBotCall(botCfg.token, "sendMessage", {
      chat_id: chatId,
      text: htmlText,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      reply_markup: kb || (uState.unlocked ? BOT_MAIN_KB : { remove_keyboard: true })
    });
  }

  if (text === "🔒 LOCK BOT") {
    uState.unlocked = false;
    uState.step = "";
    await fbSet(statePath, uState);
    await replyBot("🔒 <b>Bot Locked!</b> Send Master PIN (<code>252010</code>) to unlock.", { remove_keyboard: true });
    return res.status(200).json({ ok: true });
  }

  if (!uState.unlocked) {
    if (text === MASTER_PIN) {
      uState.unlocked = true;
      uState.step = "";
      await fbSet(statePath, uState);
      botCfg.adminChatId = chatId;
      await fbSet("panel2/bot_config", botCfg);
      await replyBot("🔓 <b>PANEL 2 AI BOT UNLOCKED!</b>\n✅ Live Success &amp; Error Alerts Linked!", BOT_MAIN_KB);
      return res.status(200).json({ ok: true });
    }
    await replyBot("🔐 <b>PANEL 2 BOT LOCKED</b>\n\n👇 Send 6-Digit Master PIN:", { remove_keyboard: true });
    return res.status(200).json({ ok: true });
  }

  if (text === "/start" || text === "❌ CANCEL") {
    uState.step = "";
    await fbSet(statePath, uState);
    await replyBot("👑 <b>PANEL 2 COMMAND MENU READY</b>", BOT_MAIN_KB);
    return res.status(200).json({ ok: true });
  }

  const allAccounts = await loadAllAccounts();
  const defaultApi = (await fbGet("panel/api_config")) || {};

  if (text === "🌐 OPEN WEB PANEL") {
    await replyBot("🌐 https://" + (req.headers.host || "kumartelegrambot.vercel.app") + "/api/panel2\n🔑 PIN: <code>252010</code>", BOT_MAIN_KB);
    return res.status(200).json({ ok: true });
  }

  if (text === "📱 CONNECTED IDs") {
    if (!allAccounts.length) {
      await replyBot("📭 No connected IDs.", BOT_MAIN_KB);
      return res.status(200).json({ ok: true });
    }
    let out = "📱 <b>CONNECTED ACCOUNTS (" + allAccounts.length + ")</b>\n\n";
    for (let i = 0; i < allAccounts.length; i++) {
      const p = getVirtualProfileForPhone(allAccounts[i].phone, i);
      out += "<b>[" + p.code + "]</b> " + escapeHtml(allAccounts[i].name || "ID") + " — <code>" + escapeHtml(allAccounts[i].phone) + "</code> (<i>" + escapeHtml(p.deviceModel) + "</i>)\n";
    }
    await replyBot(out, BOT_MAIN_KB);
    return res.status(200).json({ ok: true });
  }

  if (text === "📋 SCHEDULED DM QUEUE") {
    const raw = (await fbGet("panel2/scheduled_dms")) || {};
    const list = Object.values(raw).filter(Boolean);
    if (!list.length) {
      await replyBot("📭 <b>No Scheduled First-DMs!</b>", BOT_MAIN_KB);
      return res.status(200).json({ ok: true });
    }
    let qTxt = "📋 <b>ARMED SNIPER QUEUE (" + list.length + ")</b>\n\n";
    for (let i = 0; i < list.length; i++) {
      qTxt += "<b>[" + (i + 1) + "] ⏰ " + escapeHtml(list[i].istTimeStr) + "</b> ➔ <code>" + escapeHtml(list[i].target) + "</code> (" + escapeHtml(list[i].status) + ")\n";
    }
    await replyBot(qTxt, BOT_MAIN_KB);
    return res.status(200).json({ ok: true });
  }

  if (text === "⏰ FIRST DM SNIPER") {
    if (!allAccounts.length) {
      await replyBot("❌ No connected IDs!", BOT_MAIN_KB);
      return res.status(200).json({ ok: true });
    }
    uState.step = "dm_pick_id";
    await fbSet(statePath, uState);
    await replyBot("⏰ <b>FIRST DM SNIPER (STEP 1 OF 4)</b>\n👇 Tap the Telegram ID button below:", buildAccountPickerKeyboard(allAccounts, true));
    return res.status(200).json({ ok: true });
  }

  if (text === "🚀 ADVANCED REFER BOT") {
    uState.step = "refer_direct_link";
    await fbSet(statePath, uState);
    await replyBot("🚀 <b>AI REFER BOT</b>\n👇 Send the Bot Referral Link directly:", BOT_CANCEL_KB);
    return res.status(200).json({ ok: true });
  }

  if (text === "🚫 BLOCK ALL BOTS") {
    if (!allAccounts.length) {
      await replyBot("❌ No IDs!", BOT_MAIN_KB);
      return res.status(200).json({ ok: true });
    }
    uState.step = "blockbots_pick_id";
    await fbSet(statePath, uState);
    await replyBot("🚫 <b>BLOCK ALL BOTS</b>\n👇 Select the ID:", buildAccountPickerKeyboard(allAccounts, true));
    return res.status(200).json({ ok: true });
  }

  if (text === "📂 SUPER STYLISH FOLDERS") {
    if (!allAccounts.length) {
      await replyBot("❌ No IDs!", BOT_MAIN_KB);
      return res.status(200).json({ ok: true });
    }
    uState.step = "folders_pick_id";
    await fbSet(statePath, uState);
    await replyBot("📂 <b>SUPER STYLISH FOLDERS</b>\n👇 Select 1 ID or ALL IDs:", buildAccountPickerKeyboard(allAccounts, true));
    return res.status(200).json({ ok: true });
  }

  if (text === "🧹 LEAVE OLDEST 50 CHANNELS") {
    if (!allAccounts.length) {
      await replyBot("❌ No IDs!", BOT_MAIN_KB);
      return res.status(200).json({ ok: true });
    }
    uState.step = "clean50_pick_id";
    await fbSet(statePath, uState);
    await replyBot("🧹 <b>LEAVE OLDEST 50 CHANNELS</b>\n👇 Select the ID:", buildAccountPickerKeyboard(allAccounts, true));
    return res.status(200).json({ ok: true });
  }

  // Bot Multi-Step Handlers
  if (uState.step === "dm_pick_id") {
    const picked = matchPickedAccount(text, allAccounts);
    if (!picked) {
      await replyBot("⚠️ Tap an ID button!", buildAccountPickerKeyboard(allAccounts, true));
      return res.status(200).json({ ok: true });
    }
    uState.dmPhones = picked.phones;
    uState.dmPickedLabel = picked.label;
    uState.step = "dm_enter_target";
    await fbSet(statePath, uState);
    await replyBot("✅ <b>ID:</b> " + escapeHtml(picked.label) + "\n🎯 <b>STEP 2 OF 4:</b> Send Target <code>@username</code> or numeric <code>User ID</code>:", BOT_CANCEL_KB);
    return res.status(200).json({ ok: true });
  }

  if (uState.step === "dm_enter_target") {
    uState.dmTarget = text;
    uState.step = "dm_enter_msg";
    await fbSet(statePath, uState);
    await replyBot("🎯 <b>Target:</b> <code>" + escapeHtml(text) + "</code>\n💬 <b>STEP 3 OF 4:</b> Send the exact DM Message:", BOT_CANCEL_KB);
    return res.status(200).json({ ok: true });
  }

  if (uState.step === "dm_enter_msg") {
    uState.dmMsg = text;
    uState.step = "dm_enter_time";
    await fbSet(statePath, uState);
    const istNow = new Date(Date.now() + 5.5 * 3600000);
    const curStr = String(istNow.getUTCHours()).padStart(2, "0") + ":" + String(istNow.getUTCMinutes()).padStart(2, "0") + ":" + String(istNow.getUTCSeconds()).padStart(2, "0");
    const nm = new Date(Date.now() + 5.5 * 3600000 + 60000);
    const nmStr = String(nm.getUTCHours()).padStart(2, "0") + ":" + String(nm.getUTCMinutes()).padStart(2, "0") + ":00";
    await replyBot(
      "⏰ <b>STEP 4 OF 4: EXACT FIRE TIME (IST)</b>\n🕒 Current IST: <code>" + curStr + "</code>\n👇 Send <code>HH:MM:SS</code> or tap <b>⚡ NOW</b>:",
      { keyboard: [[{ text: "⚡ NOW (INSTANT)" }, { text: nmStr }], [{ text: "❌ CANCEL" }]], resize_keyboard: true }
    );
    return res.status(200).json({ ok: true });
  }

  if (uState.step === "dm_enter_time") {
    const dmPhones = uState.dmPhones || ["ALL"];
    const dmTarget = uState.dmTarget;
    const dmMsg = uState.dmMsg;
    uState.step = "";
    await fbSet(statePath, uState);

    if (text.toUpperCase().indexOf("NOW") !== -1) {
      await replyBot("⚡ <b>Firing Instant DM...</b>", BOT_MAIN_KB);
      const resDm = await executePrecisionFirstDm(allAccounts, defaultApi, { phones: dmPhones, target: dmTarget, message: dmMsg, fireEpochMs: 0 });
      await replyBot((resDm.success ? "✅ <b>INSTANT DM SENT!</b>" : "❌ <b>DM FAILED!</b>") + "\n\n" + resDm.logs.join("\n"), BOT_MAIN_KB);
      return res.status(200).json({ ok: true });
    }

    const tm = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!tm) {
      await replyBot("❌ Use <code>HH:MM:SS</code>.", BOT_MAIN_KB);
      return res.status(200).json({ ok: true });
    }
    const hh = parseInt(tm[1], 10);
    const mm = parseInt(tm[2], 10);
    const ss = parseInt(tm[3] || "0", 10);
    const nowUtc = Date.now();
    const istOffsetMs = 5.5 * 3600000;
    const nowIst = new Date(nowUtc + istOffsetMs);
    let fireEpochMs = Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate(), hh, mm, ss, 0) - istOffsetMs;
    if (fireEpochMs <= nowUtc - 1000) fireEpochMs += 86400000;

    const job = {
      id: "DM_" + Date.now(),
      phones: dmPhones,
      target: dmTarget,
      message: dmMsg,
      fireEpochMs: fireEpochMs,
      istTimeStr: String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0") + ":" + String(ss).padStart(2, "0"),
      adminChatId: chatId,
      status: "ARMED"
    };

    if ((fireEpochMs - nowUtc) <= 50000) {
      await replyBot("🔥 <b>SNIPER ARMED — FIRING IN " + ((fireEpochMs - nowUtc) / 1000).toFixed(1) + "s!</b>", BOT_MAIN_KB);
      const execRes = await executePrecisionFirstDm(allAccounts, defaultApi, job);
      await replyBot((execRes.success ? "🎯 <b>EXACT-TIME DM FIRED!</b>" : "❌ <b>DM FAILED!</b>") + "\n\n" + execRes.logs.join("\n"), BOT_MAIN_KB);
      return res.status(200).json({ ok: true });
    }

    await fbSet("panel2/scheduled_dms/" + job.id, job);
    await replyBot("⏰ <b>FIRST-DM SCHEDULED!</b>\n🎯 <code>" + escapeHtml(dmTarget) + "</code> at <code>" + job.istTimeStr + ".000 IST</code>", BOT_MAIN_KB);
    return res.status(200).json({ ok: true });
  }

  if (uState.step === "refer_direct_link") {
    uState.step = "";
    await fbSet(statePath, uState);
    const parsed = parseReferBotLink(text);
    if (!parsed.botUser) {
      await replyBot("❌ Invalid Refer Link!", BOT_MAIN_KB);
      return res.status(200).json({ ok: true });
    }
    const aiCfg = (await fbGet("panel2/ai_config")) || {};
    await replyBot("🧠 <b>Running AI Refer on " + allAccounts.length + " ID(s)...</b>", BOT_MAIN_KB);
    const logs = [];
    await Promise.allSettled(allAccounts.map(function (acc, accIdx) {
      return withTimeout((async function () {
        const client = await connectAccount(acc, defaultApi, accIdx);
        try {
          const botEntity = await client.getInputEntity(parsed.botUser);
          const pre = await client.getMessages(botEntity, { limit: 1 });
          const prevId = pre && pre[0] ? Number(pre[0].id) : 0;
          if (parsed.startParam) {
            await client.invoke(new Api.messages.StartBot({ bot: botEntity, peer: botEntity, startParam: parsed.startParam, randomId: BigInt(Math.floor(Math.random() * 1e12)) }));
          } else {
            await client.sendMessage(botEntity, { message: "/start" });
          }
          const poll1 = await waitForBotReply(client, botEntity, prevId, null, null, null, 9000);
          const state = extractDeepStateFromMessages(poll1.messages, parsed.botUser);
          let pubJ = 0;
          let privJ = 0;
          for (let p = 0; p < state.publicChannels.length; p++) {
            try { await joinSingleChannelWithAutoClean(client, state.publicChannels[p].url, false); pubJ++; } catch (e) {}
          }
          for (let a = 0; a < state.addlistLinks.length; a++) {
            try { await joinSingleChannelWithAutoClean(client, state.addlistLinks[a].url, false); pubJ++; } catch (e) {}
          }
          for (let pr = 0; pr < state.privateChannels.length; pr++) {
            try {
              await joinSingleChannelWithAutoClean(client, state.privateChannels[pr].url, true);
              privJ++;
              if (pr < state.privateChannels.length - 1) await sleepMs(10000);
            } catch (e) {}
          }
          const aiDec = await askGeminiNextStep(aiCfg, {
            latestText: state.latestText,
            combinedText: state.combinedText,
            inlineButtons: state.inlineButtons,
            replyButtons: state.replyButtons,
            hasContactShareButton: state.hasContactShareButton,
            miniAppButtons: state.miniAppButtons,
            unjoinedPublicCount: 0,
            unjoinedPrivateCount: 0,
            unjoinedAddlistCount: 0
          });
          let note = aiDec.nextAction;
          if (aiDec.nextAction === "CLICK_INLINE" && state.inlineButtons.length) {
            const chosen = state.inlineButtons[Math.max(0, (aiDec.buttonIndex || state.inlineButtons.length) - 1)] || state.inlineButtons[state.inlineButtons.length - 1];
            if (chosen && chosen.hasData) {
              try {
                await client.invoke(new Api.messages.GetBotCallbackAnswer({ peer: botEntity, msgId: chosen.msgId || state.primaryBtnMsgId, data: Buffer.from(chosen.dataHex, "hex") }));
                note = "Clicked [" + chosen.text + "]";
              } catch (e) {}
            }
          }
          logs.push("🟢 <b>" + escapeHtml(acc.name || acc.phone) + ":</b> Pub:" + pubJ + " Priv:" + privJ + " | " + escapeHtml(note));
        } catch (err) {
          logs.push("🔴 <b>" + escapeHtml(acc.name || acc.phone) + ":</b> " + escapeHtml(err.message));
        } finally {
          await safeDisconnect(client);
        }
      })(), 48000);
    }));
    await replyBot("🚀 <b>AI REFER REPORT:</b>\n\n" + logs.join("\n"), BOT_MAIN_KB);
    return res.status(200).json({ ok: true });
  }

  if (uState.step === "blockbots_pick_id" || uState.step === "folders_pick_id" || uState.step === "clean50_pick_id") {
    const modeStep = uState.step;
    const picked = matchPickedAccount(text, allAccounts);
    if (!picked) {
      await replyBot("⚠️ Tap an ID button!", buildAccountPickerKeyboard(allAccounts, true));
      return res.status(200).json({ ok: true });
    }
    uState.step = "";
    await fbSet(statePath, uState);
    const pool = picked.isAll ? allAccounts : allAccounts.filter(function (a) { return picked.phones.indexOf(a.phone) !== -1; });
    await replyBot("⏳ <b>Running task on " + escapeHtml(picked.label) + "...</b>", BOT_MAIN_KB);
    const reportLines = [];
    await Promise.allSettled(pool.map(function (acc, accIdx) {
      return withTimeout((async function () {
        const client = await connectAccount(acc, defaultApi, accIdx);
        try {
          if (modeStep === "blockbots_pick_id") {
            const r = await blockAllBotsOnAccount(client);
            reportLines.push("🟢 <b>" + escapeHtml(acc.name || acc.phone) + ":</b> Found <code>" + r.totalBotsFound + "</code> ➔ Blocked <code>" + r.blockedCount + "</code>");
          } else if (modeStep === "folders_pick_id") {
            const r = await buildSuperStylishFoldersOnAccount(client);
            reportLines.push("🟢 <b>" + escapeHtml(acc.name || acc.phone) + ":</b> Del <code>" + r.deletedCount + "</code> ➔ Created <code>" + r.createdCount + "/4</code> (" + escapeHtml(r.createdNames.join(", ")) + ")");
          } else {
            const r = await leaveOldestChannels(client, 50);
            reportLines.push("🟢 <b>" + escapeHtml(acc.name || acc.phone) + ":</b> Left <code>" + r.leftCount + "</code> oldest channels");
          }
        } catch (err) {
          reportLines.push("🔴 <b>" + escapeHtml(acc.name || acc.phone) + ":</b> " + escapeHtml(err.message));
        } finally {
          await safeDisconnect(client);
        }
      })(), 45000);
    }));
    await replyBot("✅ <b>REPORT:</b>\n\n" + reportLines.join("\n"), BOT_MAIN_KB);
    return res.status(200).json({ ok: true });
  }

  await replyBot("⚡ Select an option below:", BOT_MAIN_KB);
  return res.status(200).json({ ok: true });
}

// ============================================================================
// 7. PANEL 2 WEB UI (PER-ID ISOLATED CHROME A/B/C + EPHEMERAL CONTAINER + IP PAUSE)
// ============================================================================
function renderPanel2UI() {
  return String.raw`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>⚡ PANEL 2 • PER-ID CHROME A/B/C MINI-APP &amp; 0MS SNIPER ⚡</title>
  <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;800;900&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=JetBrains+Mono:wght@500;700;800&display=swap" rel="stylesheet" />
  <style>
    :root{--bg-base:#040611;--bg-card:rgba(13,19,39,.94);--bg-input:#060916;--accent:#00f0ff;--accent-glow:rgba(0,240,255,.38);--gold:#f59e0b;--success:#10b981;--danger:#f43f5e;--purple:#a855f7;--text-main:#fff;--text-sub:#cbd5e1;--text-dim:#94a3b8;--border-glass:rgba(0,240,255,.25);--border-strong:rgba(0,240,255,.78)}
    *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
    body{background:var(--bg-base);color:var(--text-main);font-family:'Plus Jakarta Sans',sans-serif;min-height:100vh;overflow-x:hidden;background-image:radial-gradient(circle at 12% 10%,rgba(0,240,255,.14) 0%,transparent 35%),radial-gradient(circle at 88% 85%,rgba(168,85,247,.16) 0%,transparent 35%);background-attachment:fixed}
    #vault-lock,#real-miniapp-modal,#ip-pause-modal{position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at top,#121c3c 0%,#03050d 100%);display:flex;align-items:center;justify-content:center;padding:16px;transition:opacity .3s,visibility .3s}
    #vault-lock.unlocked,#real-miniapp-modal.hidden,#ip-pause-modal.hidden{opacity:0;visibility:hidden;pointer-events:none}
    .vault-card{width:100%;max-width:420px;background:rgba(11,16,34,.96);border:2px solid var(--border-strong);border-radius:26px;padding:28px 22px;text-align:center;box-shadow:0 0 60px var(--accent-glow)}
    .vault-badge{display:inline-block;padding:6px 14px;border-radius:99px;background:rgba(0,240,255,.14);border:1px solid var(--accent);color:var(--accent);font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:800;margin-bottom:12px}
    .vault-title{font-family:'Orbitron',sans-serif;font-size:20px;font-weight:900;color:#fff;margin-bottom:6px}
    .miniapp-modal-box{width:100%;max-width:460px;height:88vh;background:#070b18;border:2px solid var(--success);border-radius:22px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 0 60px rgba(16,185,129,.45)}
    .miniapp-modal-head{padding:11px 14px;background:#0d152a;border-bottom:1px solid var(--border-glass);display:flex;align-items:center;justify-content:space-between;gap:8px}
    .miniapp-profile-strip{padding:6px 12px;background:rgba(168,85,247,.18);border-bottom:1px solid rgba(168,85,247,.4);font-family:'JetBrains Mono',monospace;font-size:10.5px;color:#e9d5ff;display:flex;align-items:center;justify-content:space-between;gap:8px}
    .miniapp-url-bar{padding:5px 12px;background:#050814;border-bottom:1px solid rgba(255,255,255,.08);font-family:'JetBrains Mono',monospace;font-size:10px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #miniapp-frame-host{flex:1;width:100%;display:flex;background:#070b18}
    .miniapp-iframe{flex:1;width:100%;height:100%;border:none;background:#070b18}
    .shell{max-width:1220px;margin:0 auto;padding:16px 14px 90px}
    .header-bar{background:linear-gradient(135deg,rgba(16,24,48,.96),rgba(7,11,24,.96));border:1.5px solid var(--border-strong);border-radius:22px;padding:18px 22px;margin-bottom:16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px}
    .header-left{display:flex;align-items:center;gap:14px}
    .logo-box{width:54px;height:54px;border-radius:16px;background:linear-gradient(135deg,#00f0ff,#a855f7);display:flex;align-items:center;justify-content:center;font-size:26px}
    .header-left h1{font-family:'Orbitron',sans-serif;font-size:16px;color:var(--accent)}
    .header-left p{font-size:12px;color:var(--text-sub);margin-top:3px}
    .clock-sync-box{background:#050a18;border:1px solid var(--success);border-radius:12px;padding:8px 14px;font-family:'JetBrains Mono',monospace;font-size:12px;color:#34d399;font-weight:800}
    .selector-bar{background:var(--bg-card);border:1.5px solid var(--border-strong);border-radius:20px;padding:14px 18px;margin-bottom:16px}
    .selector-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px}
    .selector-head span{font-size:13px;font-weight:800;color:var(--accent)}
    .chips-wrap{display:flex;flex-wrap:wrap;gap:8px}
    .acc-chip{display:inline-flex;align-items:center;gap:7px;background:var(--bg-input);border:1.5px solid var(--border-glass);color:var(--text-sub);padding:7px 12px;border-radius:11px;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;cursor:pointer;user-select:none}
    .acc-chip.selected{background:rgba(16,185,129,.18);border-color:var(--success);color:#fff}
    .acc-chip .dot{width:8px;height:8px;border-radius:50%;background:#64748b}
    .acc-chip.selected .dot{background:var(--success)}
    .prof-pill{background:rgba(168,85,247,.25);border:1px solid #a855f7;color:#e9d5ff;padding:1px 6px;border-radius:6px;font-size:10px;font-weight:800}
    .nav-tabs{display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:9px;margin-bottom:16px}
    .nav-btn{background:var(--bg-card);border:1px solid var(--border-glass);border-radius:14px;padding:13px 10px;color:var(--text-sub);font-size:12px;font-weight:800;cursor:pointer;text-align:center}
    .nav-btn.active{background:linear-gradient(135deg,#00f0ff,#8b5cf6);color:#030712;border-color:#fff}
    .pane{display:none}.pane.active{display:block}
    .grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px;margin-bottom:16px}
    .card{background:var(--bg-card);border:1px solid var(--border-glass);border-radius:22px;padding:20px;margin-bottom:16px}
    .card-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding-bottom:12px;margin-bottom:14px;border-bottom:1px solid rgba(255,255,255,.1)}
    .card-title{font-size:15px;font-weight:800;color:var(--accent)}
    .tag{background:rgba(0,240,255,.14);border:1px solid var(--accent);color:var(--accent);padding:3px 10px;border-radius:99px;font-family:'JetBrains Mono',monospace;font-size:10.5px;font-weight:800}
    .field{margin-bottom:13px}
    .field label{display:block;font-size:11px;font-weight:800;color:var(--text-sub);margin-bottom:5px;text-transform:uppercase}
    .inp,.txtarea,.sel{width:100%;padding:13px 15px;background:var(--bg-input);border:1.5px solid var(--border-glass);border-radius:13px;color:#fff;font-family:'JetBrains Mono',monospace;font-size:13px;outline:none}
    .inp:focus,.txtarea:focus,.sel:focus{border-color:var(--accent)}
    .txtarea{min-height:95px;resize:vertical}
    .check-row{display:flex;align-items:center;gap:10px;padding:10px 12px;background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.45);border-radius:12px;margin-bottom:13px;cursor:pointer;font-size:12px;color:#fde68a;font-weight:700}
    .check-row input{width:18px;height:18px;accent-color:#f59e0b}
    .btn{width:100%;padding:13px 16px;border:none;border-radius:13px;font-family:'Plus Jakarta Sans',sans-serif;font-size:13px;font-weight:800;text-transform:uppercase;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;margin-bottom:8px}
    .btn-cyan{background:linear-gradient(90deg,#00f0ff,#0284c7);color:#020617}
    .btn-green{background:linear-gradient(90deg,#10b981,#059669);color:#fff}
    .btn-gold{background:linear-gradient(90deg,#f59e0b,#d97706);color:#020617}
    .btn-red{background:linear-gradient(90deg,#f43f5e,#e11d48);color:#fff}
    .btn-purple{background:linear-gradient(90deg,#8b5cf6,#ec4899);color:#fff}
    .btn-outline{background:rgba(255,255,255,.05);border:1px solid var(--border-glass);color:var(--accent)}
    .btn-sm{width:auto;padding:7px 12px;font-size:11px;margin-bottom:0;border-radius:9px}
    .pipeline-monitor{background:#03060f;border:1.5px solid var(--border-strong);border-radius:16px;padding:14px;font-family:'JetBrains Mono',monospace;font-size:12px;color:#bae6fd;max-height:310px;overflow-y:auto;line-height:1.65;white-space:pre-wrap}
    .log-line{padding-left:8px;border-left:3px solid var(--accent);margin-bottom:7px}
    .miniapp-timer-box{display:none;margin-top:12px;padding:16px;border-radius:16px;background:rgba(16,185,129,.14);border:2px solid var(--success);text-align:center;font-family:'JetBrains Mono',monospace}
    .miniapp-timer-num{font-size:32px;font-weight:900;color:#34d399;margin:4px 0}
    .sniper-countdown-box{background:rgba(245,158,11,.12);border:2px solid var(--gold);border-radius:16px;padding:16px;text-align:center;margin-top:12px;font-family:'JetBrains Mono',monospace}
    .sniper-clock{font-size:28px;font-weight:900;color:#fde68a;letter-spacing:2px}
    .queue-item{background:#050a18;border:1px solid var(--border-glass);border-radius:12px;padding:12px;margin-bottom:8px;font-family:'JetBrains Mono',monospace;font-size:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
    .info-banner{background:rgba(0,240,255,.08);border:1px dashed var(--accent);border-radius:13px;padding:11px 14px;font-size:12px;color:var(--text-sub);margin-bottom:14px;line-height:1.55}
    #toast-box{position:fixed;bottom:20px;right:20px;z-index:100000;display:flex;flex-direction:column;gap:8px}
    .toast{background:#0e162e;border-left:4px solid var(--accent);border:1px solid var(--border-glass);color:#fff;padding:11px 15px;border-radius:11px;font-family:'JetBrains Mono',monospace;font-size:12px}
  </style>
</head>
<body>
  <!-- 1. MASTER PIN LOCK -->
  <div id="vault-lock">
    <div class="vault-card">
      <div class="vault-badge">🔐 PANEL 2 SECURITY VAULT</div>
      <div class="vault-title">ENTER MASTER PIN</div>
      <p style="font-size:13px;color:var(--text-sub);margin-bottom:18px;">Enter 6-Digit Password to Unlock Panel 2</p>
      <input type="password" id="inp-pin" class="inp" style="text-align:center;font-size:22px;letter-spacing:8px;margin-bottom:14px;" maxlength="6" placeholder="••••••" />
      <button type="button" class="btn btn-cyan" id="btn-unlock">🔓 UNLOCK PANEL 2</button>
      <div id="pin-msg" style="font-size:12px;color:#fda4af;margin-top:8px;min-height:18px;"></div>
    </div>
  </div>

  <!-- 1B. AIRPLANE MODE IP SWITCH PAUSE MODAL (PER ID A, B, C) -->
  <div id="ip-pause-modal" class="hidden">
    <div class="vault-card" style="border-color:var(--gold);">
      <div class="vault-badge" style="border-color:var(--gold);color:#fde68a;" id="ip-pause-profile-badge">✈️ NEW CHROME PROFILE READY</div>
      <div class="vault-title" style="font-size:18px;">SWITCH IP FOR FRESH DEVICE</div>
      <p style="font-size:12.5px;color:var(--text-sub);margin:10px 0 16px;line-height:1.55;" id="ip-pause-text">
        Toggle <b>✈️ Airplane Mode ON/OFF</b> for 3 seconds to get a fresh Indian SIM IP for this ID, then tap Continue!
      </p>
      <button type="button" class="btn btn-green" id="btn-ip-continue">▶️ IP CHANGED — OPEN MINI-APP NOW</button>
      <button type="button" class="btn btn-outline" id="btn-ip-copy-link">📋 COPY MINI-APP LINK (FOR CLONED CHROME)</button>
      <button type="button" class="btn btn-red" id="btn-ip-skip">⏭️ SKIP THIS MINI-APP</button>
    </div>
  </div>

  <!-- 1C. PER-ID ISOLATED CHROME MINI-APP VIEWER (DESTROYS & REBUILDS FRESH CONTAINER PER ID!) -->
  <div id="real-miniapp-modal" class="hidden">
    <div class="miniapp-modal-box">
      <div class="miniapp-modal-head">
        <div>
          <div style="font-size:12px;font-weight:800;color:#34d399;" id="ma-modal-title">🎮 CHROME PROFILE A</div>
          <div style="font-size:11px;color:#cbd5e1;font-family:monospace;" id="ma-modal-timer">Closing in 60s...</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-gold btn-sm" id="btn-ma-copy-url">📋 COPY</button>
          <button type="button" class="btn btn-red btn-sm" id="btn-ma-close-now">✖ DONE</button>
        </div>
      </div>
      <div class="miniapp-profile-strip">
        <span id="ma-profile-label">📱 Chrome A • Galaxy S24 Ultra</span>
        <span id="ma-mode-badge" style="color:#34d399;font-weight:800;">EPHEMERAL ISOLATED</span>
      </div>
      <div class="miniapp-url-bar" id="ma-url-bar">Loading...</div>
      <div id="miniapp-frame-host"></div>
    </div>
  </div>

  <div class="shell">
    <header class="header-bar">
      <div class="header-left">
        <div class="logo-box">🧠</div>
        <div>
          <h1>KUMAR PANEL 2 • PER-ID CHROME A/B/C &amp; 0MS SNIPER</h1>
          <p>Unique Chrome Profile per ID (A, B, C...) • Fresh Isolated Container • Zero Vercel VPN Flag • 0ms Sniper</p>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <div class="clock-sync-box" id="live-ist-clock">🕒 SYNCING TIME...</div>
        <button type="button" class="btn btn-red btn-sm" id="btn-lock-now">🔒 LOCK</button>
      </div>
    </header>

    <div class="selector-bar">
      <div class="selector-head">
        <span>📱 SHARED FIREBASE IDs WITH DEDICATED CHROME PROFILES (<b id="lbl-sel-count">0/0</b> SELECTED)</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-green btn-sm" id="btn-sel-all">✅ SELECT ALL</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-sel-none">❌ CLEAR</button>
          <button type="button" class="btn btn-gold btn-sm" id="btn-refresh-accs">🔄 SYNC</button>
        </div>
      </div>
      <div class="chips-wrap" id="chips-wrap"><span style="font-size:12px;color:var(--text-dim);">Loading accounts...</span></div>
    </div>

    <div class="nav-tabs">
      <button type="button" class="nav-btn active" data-pane="pane-refer">🧠 1. AI REFER &amp; CHROME A/B/C</button>
      <button type="button" class="nav-btn" data-pane="pane-dm">⏰ 2. FIRST-DM SNIPER (0MS)</button>
      <button type="button" class="nav-btn" data-pane="pane-clean-folder">🚫 3. BLOCK BOTS &amp; FOLDERS</button>
      <button type="button" class="nav-btn" data-pane="pane-bot">🤖 4. DIRECT BOT &amp; CRON</button>
    </div>

    <div class="card">
      <div class="card-head">
        <div class="card-title">🖥️ LIVE AI THINKING &amp; PER-ID CHROME TERMINAL</div>
        <button type="button" class="btn btn-outline btn-sm" id="btn-clear-term">🧹 CLEAR</button>
      </div>
      <div class="pipeline-monitor" id="term-box">🧠 [PANEL 2 ONLINE]: Per-ID Isolated Chrome Profiles (A, B, C...) Ready! Vercel Pre-Check Disabled (No AWS VPN Flag).</div>
    </div>

    <!-- TAB 1: AI REFER BOT + PER-ID CHROME ISOLATION -->
    <div id="pane-refer" class="pane active">
      <div class="grid-2">
        <div class="card" style="border-color:var(--success);">
          <div class="card-head">
            <div class="card-title" style="color:#34d399;">🚀 LAUNCH AI REFER (PER-ID CHROME A/B/C)</div>
            <span class="tag" style="border-color:var(--success);color:#34d399;">ISOLATED PROFILES</span>
          </div>

          <div class="field">
            <label>1. BOT REFERRAL LINK</label>
            <input type="text" id="inp-refer-link" class="inp" placeholder="https://t.me/BounceCashBot?start=123456" />
          </div>

          <div class="field">
            <label>2. PER-ID CHROME MINI-APP ISOLATION MODE</label>
            <select id="sel-miniapp-engine" class="sel">
              <option value="EPHEMERAL_DIRECT">🛡️ Fresh Ephemeral Chrome Container (Real SIM IP + New Cookies/Storage per ID — Best for tgmythos/VPN Check!)</option>
              <option value="VIRTUAL_CHROME_PROXY">🎭 Virtual Chrome Profile A/B/C Proxy (Unique UA + Screen + Canvas/WebGL + Isolated Storage per ID)</option>
              <option value="MANUAL_EXTERNAL">📱 Pause &amp; Copy Link per ID (Open in Cloned Chrome / Brave / Firefox manually)</option>
            </select>
          </div>

          <label class="check-row">
            <input type="checkbox" id="chk-ip-pause" />
            <span>✈️ Pause before each ID's Mini-App (so you can toggle Airplane Mode ON/OFF for fresh SIM IP!)</span>
          </label>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div class="field"><label>3. PRIVATE DELAY (SEC)</label><input type="number" id="inp-priv-delay" class="inp" value="10" min="5" max="60" /></div>
            <div class="field"><label>4. MINI-APP HOLD (SEC)</label><input type="number" id="inp-miniapp-hold" class="inp" value="60" min="10" max="180" /></div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div class="field"><label>5. MAX ROUNDS PER ID</label><input type="number" id="inp-max-rounds" class="inp" value="6" min="2" max="12" /></div>
            <div class="field"><label>6. LIMIT IDs (BLANK=ALL)</label><input type="number" id="inp-refer-limit" class="inp" placeholder="ALL" min="1" /></div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <button type="button" class="btn btn-green" id="btn-start-refer">🚀 START AI REFER</button>
            <button type="button" class="btn btn-red" id="btn-stop-refer">⏹️ STOP</button>
          </div>

          <div class="miniapp-timer-box" id="refer-timer-box">
            <div style="font-size:12px;color:#cbd5e1;" id="refer-timer-label">⏳ ACTIVE</div>
            <div class="miniapp-timer-num" id="refer-timer-num">10s</div>
            <div style="font-size:11px;color:#94a3b8;" id="refer-timer-sub">Waiting...</div>
          </div>
        </div>

        <div>
          <div class="card" style="border-color:var(--purple);">
            <div class="card-head">
              <div class="card-title" style="color:#d8b4fe;">🧠 GEMINI AI BRAIN SETTINGS</div>
              <span class="tag" id="ai-status-tag" style="border-color:var(--purple);color:#d8b4fe;">LOADING...</span>
            </div>
            <div class="field"><label>1. GEMINI API KEY</label><input type="password" id="inp-gemini-key" class="inp" placeholder="AIzaSy..." /></div>
            <div class="field">
              <label>2. SELECT GEMINI MODEL</label>
              <select id="sel-gemini-model" class="sel">
                <option value="gemini-2.5-flash">⚡ gemini-2.5-flash</option>
                <option value="gemini-2.5-flash-lite">🚀 gemini-2.5-flash-lite</option>
                <option value="gemini-3.5-flash-lite">🔥 gemini-3.5-flash-lite</option>
                <option value="gemini-2.0-flash">💎 gemini-2.0-flash</option>
                <option value="CUSTOM">✏️ CUSTOM MODEL</option>
              </select>
            </div>
            <div class="field" id="custom-model-wrap" style="display:none;"><label>CUSTOM MODEL ID</label><input type="text" id="inp-custom-model" class="inp" placeholder="e.g. gemini-2.5-pro" /></div>
            <button type="button" class="btn btn-purple" id="btn-save-ai">💾 SAVE GEMINI KEY &amp; MODEL</button>
          </div>

          <div class="card">
            <div class="card-head"><div class="card-title">🧹 OLDEST 50 CHANNELS CLEANER</div><span class="tag">LIMIT FIX</span></div>
            <div style="display:flex;gap:8px;align-items:center;">
              <input type="number" id="inp-clean-count" class="inp" value="50" min="1" max="80" style="max-width:110px;" />
              <button type="button" class="btn btn-gold" id="btn-clean-old-channels" style="margin-bottom:0;">🧹 LEAVE OLDEST CHANNELS</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 2: FIRST-DM SNIPER -->
    <div id="pane-dm" class="pane">
      <div class="grid-2">
        <div class="card">
          <div class="card-head"><div class="card-title">⏰ ARM EXACT-TIME FIRST-DM SNIPER</div><span class="tag">0-SEC PRECISION</span></div>
          <div class="field"><label>1. SENDER NUMBER</label><select id="sel-dm-sender" class="sel"><option value="SELECTED">🎯 USE SELECTED CHIPS</option></select></div>
          <div class="field"><label>2. TARGET (@USERNAME OR USER ID)</label><input type="text" id="inp-dm-target" class="inp" placeholder="@GiveawayAdmin or 7335163273" /></div>
          <div class="field"><label>3. DM MESSAGE</label><textarea id="inp-dm-message" class="txtarea" placeholder="First DM!"></textarea></div>
          <div class="field">
            <label>4. EXACT FIRE TIME (HH:MM:SS IST)</label>
            <div style="display:flex;gap:8px;">
              <input type="time" id="inp-dm-time" class="inp" step="1" style="flex:1;" />
              <button type="button" class="btn btn-outline btn-sm" id="btn-set-plus-30s">+30S</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-set-next-min">NEXT MIN</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <button type="button" class="btn btn-gold" id="btn-arm-sniper">⏰ ARM SNIPER</button>
            <button type="button" class="btn btn-purple" id="btn-send-instant-dm">⚡ INSTANT DM</button>
          </div>
          <div class="sniper-countdown-box" id="sniper-box" style="display:none;">
            <div style="font-size:11.5px;color:#fde68a;" id="sniper-target-label">🎯 ARMED</div>
            <div class="sniper-clock" id="sniper-clock">00:00:00.000</div>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><div class="card-title">📋 ARMED SCHEDULED DM QUEUE</div><button type="button" class="btn btn-outline btn-sm" id="btn-sync-queue">🔄 SYNC</button></div>
          <div id="dm-queue-list"><div style="font-size:12px;color:var(--text-dim);text-align:center;padding:24px;">📭 No timed DMs armed.</div></div>
        </div>
      </div>
    </div>

    <!-- TAB 3: BLOCK BOTS & STYLISH FOLDERS -->
    <div id="pane-clean-folder" class="pane">
      <div class="grid-2">
        <div class="card" style="border-color:var(--danger);">
          <div class="card-head"><div class="card-title" style="color:#fda4af;">🚫 BLOCK ALL BOTS</div><span class="tag" style="border-color:var(--danger);color:#fda4af;">0 BOTS LEFT</span></div>
          <div class="field"><label>CHOOSE ID</label><select id="sel-blockbot-id" class="sel"><option value="SELECTED">🎯 USE SELECTED CHIPS</option></select></div>
          <button type="button" class="btn btn-red" id="btn-block-all-bots">🚫 BLOCK &amp; DELETE ALL BOTS NOW</button>
        </div>

        <div class="card" style="border-color:var(--success);">
          <div class="card-head"><div class="card-title" style="color:#34d399;">📂 SUPER STYLISH FOLDERS</div><span class="tag" style="border-color:var(--success);color:#34d399;">4 FOLDERS</span></div>
          <div class="info-banner" style="border-color:var(--success);">Deletes all old folders &amp; creates: <b>👤 ★ ᴘᴇʀꜱᴏɴ</b> • <b>📢 ★ ᴄʜᴀɴɴᴇʟ</b> • <b>👥 ★ ɢʀᴏᴜᴘꜱ</b> • <b>🤖 ★ ʙᴏᴛꜱ</b></div>
          <div class="field"><label>CHOOSE ID</label><select id="sel-folder-id" class="sel"><option value="SELECTED">🎯 USE SELECTED CHIPS</option></select></div>
          <button type="button" class="btn btn-green" id="btn-make-stylish-folders">📂 CREATE SUPER STYLISH FOLDERS</button>
        </div>
      </div>
    </div>

    <!-- TAB 4: DIRECT BOT & CRON -->
    <div id="pane-bot" class="pane">
      <div class="grid-2">
        <div class="card">
          <div class="card-head"><div class="card-title">🤖 DIRECT TELEGRAM BOT</div><span class="tag" id="bot-status-tag">CHECKING...</span></div>
          <div class="field"><label>BOTFATHER TOKEN</label><input type="text" id="inp-bot-token" class="inp" placeholder="7482910384:AAHxxxx..." /></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <button type="button" class="btn btn-green" id="btn-activate-bot">🔗 ACTIVATE WEBHOOK</button>
            <button type="button" class="btn btn-red" id="btn-remove-webhook">⏹️ DISABLE</button>
          </div>
          <div id="bot-setup-result" style="margin-top:12px;font-family:'JetBrains Mono',monospace;font-size:12px;color:#34d399;"></div>
        </div>

        <div class="card" style="border-color:var(--gold);">
          <div class="card-head"><div class="card-title" style="color:#fde68a;">⏰ 24/7 CRON URL</div><span class="tag" style="border-color:var(--gold);color:#fde68a;">CRON-JOB.ORG</span></div>
          <div class="field"><label>EVERY 1 MINUTE URL</label><input type="text" id="inp-cron-url" class="inp" readonly /></div>
          <button type="button" class="btn btn-gold" id="btn-copy-cron">📋 COPY CRON URL</button>
        </div>
      </div>
    </div>
  </div>

  <div id="toast-box"></div>

  <script>
    (function () {
      var PIN = "252010";
      var accounts = [];
      var selectedPhones = [];
      var clockOffsetMs = 0;
      var stopReferFlag = false;
      var skipMiniAppHoldFlag = false;
      var miniAppErrorDetected = false;
      var activeMiniAppUrl = "";
      var ipPauseResolver = null;
      var activeSnipers = {};

      var cronFullUrl = window.location.origin + "/api/panel2?cron=1";
      document.getElementById("inp-cron-url").value = cronFullUrl;
      document.getElementById("btn-copy-cron").addEventListener("click", function () {
        navigator.clipboard.writeText(cronFullUrl);
        toast("📋 Cron URL Copied!", "#10b981");
      });

      function toast(msg, color) {
        var box = document.getElementById("toast-box");
        var el = document.createElement("div");
        el.className = "toast";
        el.style.borderLeftColor = color || "#00f0ff";
        el.innerHTML = msg;
        box.appendChild(el);
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3800);
      }

      function logTerm(html) {
        var box = document.getElementById("term-box");
        var t = new Date(Date.now() + clockOffsetMs).toLocaleTimeString("en-GB", { hour12: false });
        box.innerHTML = '<div class="log-line"><span style="color:#94a3b8;">[' + t + ']</span> ' + html + '</div>' + box.innerHTML;
      }

      function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

      async function apiCall(action, data) {
        var payload = Object.assign({ action: action, webPin: PIN }, data || {});
        var r = await fetch("/api/panel2", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        return await r.json();
      }

      window.addEventListener("message", function (ev) {
        var d = ev && ev.data;
        if (!d || typeof d !== "object") return;
        if (d.type === "MINIAPP_HTTP_ERROR") {
          miniAppErrorDetected = true;
          logTerm("⚠️ <b style='color:#fda4af;'>Target Site Error:</b> <code>" + (d.host || "Site") + "</code> HTTP <b>" + d.status + "</b>");
        } else if (d.type === "MINIAPP_POPUP_BLOCKED") {
          logTerm("🛡️ Blocked external popup inside Mini-App");
        } else if (d.type === "MINIAPP_LOADED") {
          logTerm("🟢 <b>Virtual Chrome " + (d.profile || "") + " Loaded:</b> <code>" + (d.host || "") + "</code> (HTTP " + d.status + ")");
        }
      });

      async function syncServerClock() {
        try {
          var t0 = Date.now(), res = await apiCall("server_time", {}), t1 = Date.now();
          if (res && res.serverEpochMs) clockOffsetMs = (res.serverEpochMs + Math.floor((t1 - t0) / 2)) - t1;
        } catch (e) {}
      }

      function getAccurateNowMs() { return Date.now() + clockOffsetMs; }

      setInterval(function () {
        var d = new Date(getAccurateNowMs());
        document.getElementById("live-ist-clock").textContent = "🕒 " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0");
        tickSniperCountdown();
      }, 100);

      function unlockPanel() {
        if (document.getElementById("inp-pin").value.trim() === PIN) {
          try { sessionStorage.setItem("panel2_unlocked", "yes"); } catch (e) {}
          document.getElementById("vault-lock").classList.add("unlocked");
          bootDashboard();
        } else {
          document.getElementById("pin-msg").textContent = "❌ Wrong PIN! Enter 252010.";
        }
      }

      document.getElementById("btn-unlock").addEventListener("click", unlockPanel);
      document.getElementById("inp-pin").addEventListener("keydown", function (e) { if (e.key === "Enter") unlockPanel(); });
      document.getElementById("btn-lock-now").addEventListener("click", function () {
        try { sessionStorage.removeItem("panel2_unlocked"); } catch (e) {}
        document.getElementById("inp-pin").value = "";
        document.getElementById("vault-lock").classList.remove("unlocked");
      });

      async function bootDashboard() {
        await syncServerClock();
        await loadAccountsAndConfig();
        await syncScheduledDms();
      }

      async function loadAccountsAndConfig() {
        var data = await apiCall("init_state", {});
        accounts = Array.isArray(data.accounts) ? data.accounts : [];
        if (selectedPhones.length === 0 && accounts.length > 0) selectedPhones = accounts.map(function (a) { return a.phone; });
        renderChips();

        var ai = data.aiConfig || {};
        if (ai.apiKey) {
          document.getElementById("inp-gemini-key").value = ai.apiKey;
          document.getElementById("ai-status-tag").textContent = "🟢 AI: " + (ai.model || "gemini-2.5-flash");
        } else {
          document.getElementById("ai-status-tag").textContent = "🟡 BUILT-IN BRAIN";
        }
        if (ai.model) {
          var sel = document.getElementById("sel-gemini-model"), exists = false;
          for (var m = 0; m < sel.options.length; m++) if (sel.options[m].value === ai.model) exists = true;
          if (exists) { sel.value = ai.model; document.getElementById("custom-model-wrap").style.display = "none"; }
          else { sel.value = "CUSTOM"; document.getElementById("custom-model-wrap").style.display = "block"; document.getElementById("inp-custom-model").value = ai.model; }
        }

        var botInfo = data.botConfig || {};
        if (botInfo.token) {
          document.getElementById("inp-bot-token").value = botInfo.token;
          document.getElementById("bot-status-tag").textContent = botInfo.webhookActive ? "🟢 LIVE" : "🟡 SAVED";
          document.getElementById("bot-setup-result").textContent = botInfo.botUsername ? "✅ @" + botInfo.botUsername : "✅ Saved";
        } else {
          document.getElementById("bot-status-tag").textContent = "⚪ NOT SET";
        }
      }

      document.getElementById("sel-gemini-model").addEventListener("change", function () {
        document.getElementById("custom-model-wrap").style.display = this.value === "CUSTOM" ? "block" : "none";
      });

      document.getElementById("btn-save-ai").addEventListener("click", async function () {
        var key = document.getElementById("inp-gemini-key").value.trim();
        var model = document.getElementById("sel-gemini-model").value;
        if (model === "CUSTOM") model = document.getElementById("inp-custom-model").value.trim() || "gemini-2.5-flash";
        var r = await apiCall("save_ai_config", { apiKey: key, model: model });
        if (r && r.success) {
          document.getElementById("ai-status-tag").textContent = key ? ("🟢 AI: " + model) : "🟡 BUILT-IN BRAIN";
          toast("🧠 Gemini Saved (" + model + ")!", "#10b981");
        }
      });

      function fillSelectDropdown(selId) {
        var sel = document.getElementById(selId);
        if (!sel) return;
        var cur = sel.value;
        sel.innerHTML = '<option value="SELECTED">🎯 USE SELECTED CHIPS (' + selectedPhones.length + ' IDs)</option>';
        for (var i = 0; i < accounts.length; i++) {
          var opt = document.createElement("option");
          opt.value = accounts[i].phone;
          opt.textContent = "[" + (accounts[i].profileCode || "A") + "] #" + (i + 1) + " " + (accounts[i].name || "User") + " (" + accounts[i].phone + ")";
          sel.appendChild(opt);
        }
        if (cur) sel.value = cur;
      }

      function renderChips() {
        var wrap = document.getElementById("chips-wrap");
        wrap.innerHTML = "";
        fillSelectDropdown("sel-dm-sender");
        fillSelectDropdown("sel-blockbot-id");
        fillSelectDropdown("sel-folder-id");
        if (!accounts.length) {
          wrap.innerHTML = '<span style="font-size:12px;color:#fda4af;">📭 No accounts in Firebase.</span>';
          document.getElementById("lbl-sel-count").textContent = "0/0";
          return;
        }
        for (var i = 0; i < accounts.length; i++) {
          (function (idx, acc) {
            var isSel = selectedPhones.indexOf(acc.phone) !== -1;
            var chip = document.createElement("div");
            chip.className = "acc-chip" + (isSel ? " selected" : "");
            chip.innerHTML =
              '<span class="dot"></span>' +
              '<span class="prof-pill">CHROME ' + (acc.profileCode || "A") + '</span>' +
              '<span>' + (acc.name || "ID") + ' (' + acc.phone.slice(-4) + ')</span>';
            chip.addEventListener("click", function () {
              var pos = selectedPhones.indexOf(acc.phone);
              if (pos !== -1) selectedPhones.splice(pos, 1); else selectedPhones.push(acc.phone);
              renderChips();
            });
            wrap.appendChild(chip);
          })(i, accounts[i]);
        }
        document.getElementById("lbl-sel-count").textContent = selectedPhones.length + "/" + accounts.length;
      }

      document.getElementById("btn-sel-all").addEventListener("click", function () { selectedPhones = accounts.map(function (a) { return a.phone; }); renderChips(); });
      document.getElementById("btn-sel-none").addEventListener("click", function () { selectedPhones = []; renderChips(); });
      document.getElementById("btn-refresh-accs").addEventListener("click", function () { loadAccountsAndConfig(); toast("🔄 Synced!", "#10b981"); });

      function getDropdownOrChips(selId) {
        var v = document.getElementById(selId).value;
        return (v && v !== "SELECTED") ? [v] : selectedPhones.slice();
      }

      // AIRPLANE MODE / CLONED CHROME PAUSE PROMPT
      function waitForUserIpPause(profileLabel, phone, webViewUrl, isManualOnly) {
        return new Promise(function (resolve) {
          activeMiniAppUrl = webViewUrl;
          ipPauseResolver = resolve;
          var modal = document.getElementById("ip-pause-modal");
          document.getElementById("ip-pause-profile-badge").textContent = "📱 " + profileLabel + " (" + phone + ")";
          document.getElementById("ip-pause-text").innerHTML = isManualOnly
            ? "Copy this ID's Mini-App link below and open it in a separate <b>Cloned Chrome / Brave / Firefox</b> with Airplane Mode fresh IP, then tap Continue!"
            : "Toggle <b>✈️ Airplane Mode ON/OFF</b> for 3s to assign a fresh SIM IP to <b>" + profileLabel + "</b>, then tap Continue to launch its isolated Chrome container!";
          modal.classList.remove("hidden");
        });
      }

      document.getElementById("btn-ip-continue").addEventListener("click", function () {
        document.getElementById("ip-pause-modal").classList.add("hidden");
        if (ipPauseResolver) { var fn = ipPauseResolver; ipPauseResolver = null; fn("CONTINUE"); }
      });
      document.getElementById("btn-ip-skip").addEventListener("click", function () {
        document.getElementById("ip-pause-modal").classList.add("hidden");
        if (ipPauseResolver) { var fn = ipPauseResolver; ipPauseResolver = null; fn("SKIP"); }
      });
      document.getElementById("btn-ip-copy-link").addEventListener("click", function () {
        if (activeMiniAppUrl) { navigator.clipboard.writeText(activeMiniAppUrl); toast("📋 Mini-App Link Copied!", "#10b981"); }
      });

      // PER-ID FRESH ISOLATED CHROME CONTAINER RUNNER (A, B, C SEPARATE!)
      document.getElementById("btn-ma-close-now").addEventListener("click", function () { skipMiniAppHoldFlag = true; });
      document.getElementById("btn-ma-copy-url").addEventListener("click", function () {
        if (activeMiniAppUrl) { navigator.clipboard.writeText(activeMiniAppUrl); toast("📋 Mini-App URL Copied!", "#10b981"); }
      });

      async function openRealMiniAppInBrowser(webViewUrl, accObj, accIndex, holdSeconds) {
        var engineMode = document.getElementById("sel-miniapp-engine").value || "EPHEMERAL_DIRECT";
        var wantIpPause = document.getElementById("chk-ip-pause").checked;
        var pCode = (accObj && accObj.profileCode) ? accObj.profileCode : String.fromCharCode(65 + (accIndex % 16));
        var pLabel = (accObj && accObj.profileLabel) ? accObj.profileLabel : ("Chrome " + pCode);
        var phone = (accObj && accObj.phone) ? accObj.phone : "";
        activeMiniAppUrl = webViewUrl;

        // Manual Cloned-Chrome mode or Airplane Mode IP Pause
        if (engineMode === "MANUAL_EXTERNAL" || wantIpPause) {
          var choice = await waitForUserIpPause(pLabel, phone, webViewUrl, engineMode === "MANUAL_EXTERNAL");
          if (choice === "SKIP" || engineMode === "MANUAL_EXTERNAL" || stopReferFlag) {
            logTerm("📱 [" + pLabel + "] Manual / Skipped step completed.");
            return;
          }
        }

        skipMiniAppHoldFlag = false;
        miniAppErrorDetected = false;
        var modal = document.getElementById("real-miniapp-modal");
        var host = document.getElementById("miniapp-frame-host");
        var titleEl = document.getElementById("ma-modal-title");
        var timerEl = document.getElementById("ma-modal-timer");
        var profLbl = document.getElementById("ma-profile-label");
        var modeBadge = document.getElementById("ma-mode-badge");
        var urlBar = document.getElementById("ma-url-bar");

        // Destroy any previous iframe completely so old state is 100% wiped!
        host.innerHTML = "";
        var freshFrame = document.createElement("iframe");
        freshFrame.className = "miniapp-iframe";
        freshFrame.name = "chrome_profile_" + pCode + "_" + Date.now();
        freshFrame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms");
        freshFrame.setAttribute("referrerpolicy", "no-referrer");

        var finalSrc = webViewUrl;
        if (engineMode === "VIRTUAL_CHROME_PROXY") {
          // Virtual Chrome A/B/C Proxy: Unique UA + Screen + Canvas/WebGL + Isolated Cookie/Storage per ID!
          var hashIdx = webViewUrl.indexOf("#");
          var basePart = hashIdx !== -1 ? webViewUrl.substring(0, hashIdx) : webViewUrl;
          var hashPart = hashIdx !== -1 ? webViewUrl.substring(hashIdx) : "";
          finalSrc = "/api/panel2?miniapp_proxy=1&pid=" + encodeURIComponent(phone) + "&pidx=" + accIndex + "&u=" + encodeURIComponent(basePart) + hashPart;
          modeBadge.textContent = "🎭 VIRTUAL CHROME " + pCode;
        } else {
          // Fresh Ephemeral Direct Container: Chrome `credentialless` = New isolated Cookies & Storage + Real Indian SIM IP!
          freshFrame.setAttribute("credentialless", "");
          try { freshFrame.credentialless = true; } catch (e) {}
          modeBadge.textContent = "🛡️ EPHEMERAL CHROME " + pCode;
        }

        titleEl.textContent = "🎮 CHROME PROFILE " + pCode + " (" + phone + ")";
        profLbl.textContent = "📱 " + pLabel;
        urlBar.textContent = finalSrc.indexOf("miniapp_proxy") !== -1
          ? ("🎭 Virtual Profile " + pCode + " Proxy: " + webViewUrl.substring(0, 68))
          : ("🟢 Ephemeral Direct SIM IP [" + pCode + "]: " + webViewUrl.substring(0, 65));

        freshFrame.src = finalSrc;
        host.appendChild(freshFrame);
        modal.classList.remove("hidden");

        var remaining = holdSeconds;
        var errorGrace = 4;
        while (remaining > 0) {
          if (stopReferFlag || skipMiniAppHoldFlag) break;
          if (miniAppErrorDetected) {
            timerEl.textContent = "⚠️ Site Error • Auto-skipping in " + errorGrace + "s...";
            if (errorGrace <= 0) break;
            errorGrace--;
          } else {
            timerEl.textContent = "Chrome " + pCode + " Active • Auto-closing in " + remaining + "s...";
            remaining--;
          }
          await sleep(1000);
        }

        // Completely destroy container so Profile B starts 100% fresh!
        freshFrame.src = "about:blank";
        host.innerHTML = "";
        modal.classList.add("hidden");
      }

      async function runCountdown(seconds, titleText, subText) {
        var box = document.getElementById("refer-timer-box");
        box.style.display = "block";
        document.getElementById("refer-timer-label").textContent = titleText;
        document.getElementById("refer-timer-sub").textContent = subText;
        for (var s = seconds; s > 0; s--) {
          if (stopReferFlag) break;
          document.getElementById("refer-timer-num").textContent = s + "s";
          await sleep(1000);
        }
        box.style.display = "none";
      }

      document.getElementById("btn-stop-refer").addEventListener("click", function () { stopReferFlag = true; logTerm("⏹️ Pipeline Stopped."); });

      document.getElementById("btn-start-refer").addEventListener("click", async function () {
        var link = document.getElementById("inp-refer-link").value.trim();
        var privDelay = Math.max(5, parseInt(document.getElementById("inp-priv-delay").value, 10) || 10);
        var miniHold = Math.max(10, parseInt(document.getElementById("inp-miniapp-hold").value, 10) || 60);
        var maxRounds = Math.max(2, Math.min(12, parseInt(document.getElementById("inp-max-rounds").value, 10) || 6));
        var limitVal = parseInt(document.getElementById("inp-refer-limit").value, 10);

        if (!link) return toast("⚠️ Paste Refer Link!", "#f43f5e");
        var poolObjs = accounts.filter(function (a) { return selectedPhones.indexOf(a.phone) !== -1; });
        if (!poolObjs.length) poolObjs = accounts.slice();
        if (!isNaN(limitVal) && limitVal > 0 && limitVal < poolObjs.length) poolObjs = poolObjs.slice(0, limitVal);
        if (!poolObjs.length) return toast("⚠️ No connected IDs!", "#f43f5e");

        stopReferFlag = false;
        var btn = this;
        btn.disabled = true;
        logTerm("🧠 <b>PER-ID CHROME AI REFER STARTED</b> on <b>" + poolObjs.length + " ID(s)</b> -> <code>" + link + "</code>");

        for (var idx = 0; idx < poolObjs.length; idx++) {
          if (stopReferFlag) break;
          var accObj = poolObjs[idx];
          var phone = accObj.phone;
          var pTag = "[CHROME " + (accObj.profileCode || "A") + "]";
          logTerm("━━━━ <b>" + pTag + " (" + (idx + 1) + "/" + poolObjs.length + ") " + phone + "</b> ━━━━");

          var startRes = await apiCall("refer_ai_start", { phone: phone, referLink: link, accIdx: idx });
          if (!startRes || !startRes.success) { logTerm("🔴 Error: " + (startRes ? startRes.error : "Failed")); continue; }

          var botUser = startRes.botUser, appShortName = startRes.appShortName || "", startParam = startRes.startParam || "";
          var curState = startRes.state, joinedUrlsMap = {}, contactShared = false, miniAppOpened = false, actionHistory = [], lastCallbackAlert = "";

          logTerm("📩 <b>Bot (" + startRes.replyType + "):</b> <i>" + String(curState.latestText || "").replace(/</g, "&lt;").substring(0, 140) + "</i>");

          for (var round = 1; round <= maxRounds; round++) {
            if (stopReferFlag) break;
            var pendingPub = (curState.publicChannels || []).filter(function (c) { return !joinedUrlsMap[c.url.toLowerCase()]; });
            var pendingPriv = (curState.privateChannels || []).filter(function (c) { return !joinedUrlsMap[c.url.toLowerCase()]; });
            var pendingAdd = (curState.addlistLinks || []).filter(function (c) { return !joinedUrlsMap[c.url.toLowerCase()]; });

            var decRes = await apiCall("refer_ai_decide", {
              state: {
                latestText: curState.latestText, combinedText: curState.combinedText, callbackAlert: lastCallbackAlert,
                inlineButtons: curState.inlineButtons, replyButtons: curState.replyButtons,
                hasContactShareButton: curState.hasContactShareButton, contactAlreadyShared: contactShared,
                miniAppButtons: curState.miniAppButtons, miniAppAlreadyOpened: miniAppOpened,
                unjoinedPublicCount: pendingPub.length, unjoinedPrivateCount: pendingPriv.length, unjoinedAddlistCount: pendingAdd.length,
                round: round, history: actionHistory
              }
            });

            var dec = (decRes && decRes.decision) ? decRes.decision : { nextAction: "DONE", understanding: "Done" };
            logTerm((dec.usedAi ? "🧠 Gemini" : "⚡ Brain") + " [R" + round + "]: <b>" + dec.nextAction + "</b> — <i>" + dec.understanding + "</i>");
            if (dec.nextAction === "DONE") break;

            if (dec.nextAction === "JOIN_CHANNELS") {
              if (pendingPub.length || pendingAdd.length) {
                var batch = pendingPub.concat(pendingAdd);
                var pubR = await apiCall("refer_step_join_public_batch", { phone: phone, channels: batch, accIdx: idx });
                logTerm("📢 " + (pubR.summary || "Done"));
                for (var bp = 0; bp < batch.length; bp++) joinedUrlsMap[batch[bp].url.toLowerCase()] = true;
              }
              for (var pr = 0; pr < pendingPriv.length; pr++) {
                if (stopReferFlag) break;
                var prR = await apiCall("refer_step_join_private_one", { phone: phone, channelUrl: pendingPriv[pr].url, accIdx: idx });
                logTerm("🔐 Priv (" + (pr + 1) + "/" + pendingPriv.length + "): " + (prR.summary || "Done"));
                joinedUrlsMap[pendingPriv[pr].url.toLowerCase()] = true;
                if (pr < pendingPriv.length - 1 && !stopReferFlag) await runCountdown(privDelay, "⏳ PRIVATE ANTI-FLOOD", "Waiting " + privDelay + "s...");
              }
              actionHistory.push("JOINED_CHANNELS");
              continue;
            }

            if (dec.nextAction === "CLICK_INLINE") {
              var btns = curState.inlineButtons || [];
              var chosenBtn = btns[Math.max(0, (dec.buttonIndex || btns.length) - 1)] || btns[btns.length - 1];
              if (!chosenBtn) break;
              var clkR = await apiCall("refer_ai_click_inline", {
                phone: phone, botUser: botUser, button: chosenBtn, accIdx: idx,
                prevMaxMsgId: curState.latestMsgId, prevEditDate: curState.primaryEditDate, prevText: curState.latestText
              });
              lastCallbackAlert = clkR.callbackAlert || "";
              logTerm("👆 " + (clkR.summary || "Clicked"));
              actionHistory.push("CLICKED:" + chosenBtn.text);
              if (clkR.state) curState = clkR.state;
              if (clkR.callbackUrl && !miniAppOpened && !stopReferFlag) {
                await openRealMiniAppInBrowser(clkR.callbackUrl, accObj, idx, miniHold);
                miniAppOpened = true;
              }
              continue;
            }

            if (dec.nextAction === "SHARE_CONTACT") {
              var conR = await apiCall("refer_ai_share_contact", { phone: phone, botUser: botUser, prevMaxMsgId: curState.latestMsgId, accIdx: idx });
              contactShared = true;
              logTerm("📱 " + (conR.summary || "Shared"));
              if (conR.state) curState = conR.state;
              continue;
            }

            if (dec.nextAction === "CLICK_REPLY_BTN" || dec.nextAction === "SEND_TEXT") {
              if (!dec.replyText) break;
              var txtR = await apiCall("refer_ai_send_text", { phone: phone, botUser: botUser, text: dec.replyText, prevMaxMsgId: curState.latestMsgId, accIdx: idx });
              logTerm("💬 " + (txtR.summary || "Sent"));
              if (txtR.state) curState = txtR.state;
              continue;
            }

            if (dec.nextAction === "OPEN_MINIAPP") {
              var maBtns = curState.miniAppButtons || [];
              var maRes = await apiCall("refer_ai_get_miniapp_url", {
                phone: phone, botUser: botUser, appShortName: appShortName, startParam: startParam, miniAppButton: maBtns[maBtns.length - 1] || null, accIdx: idx
              });
              if (maRes && maRes.webViewUrl) {
                logTerm("🎮 Launching isolated <b>" + pTag + "</b> Mini-App container...");
                await openRealMiniAppInBrowser(maRes.webViewUrl, accObj, idx, miniHold);
                miniAppOpened = true;
                var refS = await apiCall("refer_ai_refresh_chat", { phone: phone, botUser: botUser, accIdx: idx });
                if (refS && refS.state) curState = refS.state;
              } else {
                logTerm("⚠️ Mini-App URL error: " + (maRes ? maRes.error : "None"));
                miniAppOpened = true;
              }
              continue;
            }
            break;
          }
          logTerm("🎉 <b style='color:#10b981;'>DONE FOR " + pTag + " " + phone + "</b>");
        }
        btn.disabled = false;
        toast("🎉 AI Refer Done!", "#10b981");
      });

      document.getElementById("btn-clean-old-channels").addEventListener("click", async function () {
        if (!selectedPhones.length) return toast("⚠️ Select ID!", "#f43f5e");
        var cnt = parseInt(document.getElementById("inp-clean-count").value, 10) || 50;
        for (var i = 0; i < selectedPhones.length; i++) {
          var r = await apiCall("clean_oldest_channels", { phone: selectedPhones[i], count: cnt });
          logTerm(r.summary || r.error || "Done");
        }
      });

      // TAB 2: FIRST-DM SNIPER
      function setTimeInputOffset(addSec) {
        var t = new Date(getAccurateNowMs() + addSec * 1000);
        document.getElementById("inp-dm-time").value = String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0") + ":" + String(t.getSeconds()).padStart(2, "0");
      }
      document.getElementById("btn-set-plus-30s").addEventListener("click", function () { setTimeInputOffset(30); });
      document.getElementById("btn-set-next-min").addEventListener("click", function () { var r = 60 - new Date(getAccurateNowMs()).getSeconds(); setTimeInputOffset(r < 10 ? r + 60 : r); });
      setTimeInputOffset(60);

      document.getElementById("btn-send-instant-dm").addEventListener("click", async function () {
        var phones = getDropdownOrChips("sel-dm-sender"), target = document.getElementById("inp-dm-target").value.trim(), msg = document.getElementById("inp-dm-message").value.trim();
        if (!phones.length || !target || !msg) return toast("⚠️ Fill all fields!", "#f43f5e");
        var r = await apiCall("sniper_fire_dm", { phones: phones, target: target, message: msg, fireEpochMs: 0 });
        logTerm(r.summary || r.error || "Done");
      });

      document.getElementById("btn-arm-sniper").addEventListener("click", async function () {
        var phones = getDropdownOrChips("sel-dm-sender"), target = document.getElementById("inp-dm-target").value.trim(), msg = document.getElementById("inp-dm-message").value.trim(), timeVal = document.getElementById("inp-dm-time").value.trim();
        if (!phones.length || !target || !msg || !timeVal) return toast("⚠️ Fill all fields!", "#f43f5e");
        await syncServerClock();
        var p = timeVal.split(":"), nowMs = getAccurateNowMs(), td = new Date(nowMs);
        td.setHours(parseInt(p[0], 10), parseInt(p[1], 10), parseInt(p[2] || "0", 10), 0);
        var fireMs = td.getTime();
        if (fireMs <= nowMs + 1500) fireMs += 86400000;
        var job = { id: "DM_" + Date.now(), phones: phones, target: target, message: msg, fireEpochMs: fireMs, istTimeStr: timeVal, status: "ARMED", triggered: false };
        await apiCall("save_scheduled_dm", { job: job });
        activeSnipers[job.id] = job;
        renderSniperQueue();
        logTerm("⏰ Armed: <code>" + target + "</code> at <b>" + timeVal + ".000</b>");
      });

      async function syncScheduledDms() {
        var res = await apiCall("list_scheduled_dms", {}), list = Array.isArray(res.jobs) ? res.jobs : [], seen = {};
        for (var i = 0; i < list.length; i++) {
          var j = list[i];
          if (j && j.status !== "FIRED") { seen[j.id] = true; if (!activeSnipers[j.id]) { j.triggered = (j.status === "FIRING"); activeSnipers[j.id] = j; } }
        }
        for (var k in activeSnipers) if (!seen[k] && !activeSnipers[k].triggered) delete activeSnipers[k];
        renderSniperQueue();
      }
      document.getElementById("btn-sync-queue").addEventListener("click", syncScheduledDms);

      function renderSniperQueue() {
        var box = document.getElementById("dm-queue-list"), keys = Object.keys(activeSnipers);
        if (!keys.length) { box.innerHTML = '<div style="font-size:12px;color:var(--text-dim);text-align:center;padding:24px;">📭 Empty</div>'; document.getElementById("sniper-box").style.display = "none"; return; }
        box.innerHTML = "";
        for (var i = 0; i < keys.length; i++) {
          (function (job) {
            var div = document.createElement("div");
            div.className = "queue-item";
            div.innerHTML = "<div><b>⏰ " + job.istTimeStr + "</b> ➔ <code>" + job.target + "</code> (" + job.status + ")</div>";
            var b = document.createElement("button");
            b.type = "button"; b.className = "btn btn-red btn-sm"; b.textContent = "✖";
            b.addEventListener("click", async function () { delete activeSnipers[job.id]; await apiCall("delete_scheduled_dm", { jobId: job.id }); renderSniperQueue(); });
            div.appendChild(b); box.appendChild(div);
          })(activeSnipers[keys[i]]);
        }
      }

      function tickSniperCountdown() {
        var keys = Object.keys(activeSnipers);
        if (!keys.length) return;
        var nowMs = getAccurateNowMs(), nextJob = null;
        for (var i = 0; i < keys.length; i++) {
          var job = activeSnipers[keys[i]];
          if (!job || job.triggered) continue;
          if (!nextJob || job.fireEpochMs < nextJob.fireEpochMs) nextJob = job;
          if ((job.fireEpochMs - nowMs) <= 4500) {
            job.triggered = true; job.status = "FIRING..."; renderSniperQueue();
            (async function (j) {
              var r = await apiCall("sniper_fire_dm", { jobId: j.id, phones: j.phones, target: j.target, message: j.message, fireEpochMs: j.fireEpochMs });
              logTerm(r.summary || r.error || "Done");
              delete activeSnipers[j.id]; renderSniperQueue();
            })(job);
          }
        }
        if (nextJob) {
          document.getElementById("sniper-box").style.display = "block";
          var rem = Math.max(0, nextJob.fireEpochMs - nowMs);
          document.getElementById("sniper-target-label").textContent = "🎯 " + nextJob.target + " (" + nextJob.istTimeStr + ")";
          document.getElementById("sniper-clock").textContent = String(Math.floor(rem / 3600000)).padStart(2, "0") + ":" + String(Math.floor((rem % 3600000) / 60000)).padStart(2, "0") + ":" + String(Math.floor((rem % 60000) / 1000)).padStart(2, "0") + "." + String(Math.floor(rem % 1000)).padStart(3, "0");
        }
      }

      document.getElementById("btn-block-all-bots").addEventListener("click", async function () {
        var phones = getDropdownOrChips("sel-blockbot-id");
        if (!phones.length || !confirm("Block ALL Bots on " + phones.length + " ID(s)?")) return;
        for (var i = 0; i < phones.length; i++) { var r = await apiCall("block_all_bots", { phone: phones[i] }); logTerm(r.summary || r.error || "Done"); }
      });

      document.getElementById("btn-make-stylish-folders").addEventListener("click", async function () {
        var phones = getDropdownOrChips("sel-folder-id");
        if (!phones.length || !confirm("Create Super Stylish Folders on " + phones.length + " ID(s)?")) return;
        for (var i = 0; i < phones.length; i++) { var r = await apiCall("make_stylish_folders", { phone: phones[i] }); logTerm(r.summary || r.error || "Done"); }
      });

      document.getElementById("btn-activate-bot").addEventListener("click", async function () {
        var tok = document.getElementById("inp-bot-token").value.trim();
        if (!tok || tok.indexOf(":") === -1) return toast("⚠️ Invalid Token!", "#f43f5e");
        var r = await apiCall("setup_direct_bot", { token: tok });
        if (r && r.success) { document.getElementById("bot-status-tag").textContent = "🟢 LIVE"; document.getElementById("bot-setup-result").textContent = "✅ @" + r.botUsername; }
        else document.getElementById("bot-setup-result").textContent = "❌ " + (r ? r.error : "Failed");
      });

      document.getElementById("btn-remove-webhook").addEventListener("click", async function () {
        var r = await apiCall("disable_direct_bot", {});
        document.getElementById("bot-status-tag").textContent = "🔴 OFF";
        document.getElementById("bot-setup-result").textContent = r.summary || "Disabled";
      });

      var navBtns = document.querySelectorAll(".nav-btn[data-pane]");
      for (var n = 0; n < navBtns.length; n++) {
        navBtns[n].addEventListener("click", function () {
          var t = this.getAttribute("data-pane"), panes = document.querySelectorAll(".pane");
          for (var p = 0; p < panes.length; p++) panes[p].classList.remove("active");
          for (var b = 0; b < navBtns.length; b++) navBtns[b].classList.remove("active");
          document.getElementById(t).classList.add("active");
          this.classList.add("active");
        });
      }

      document.getElementById("btn-clear-term").addEventListener("click", function () { document.getElementById("term-box").innerHTML = "🧠 [CLEARED]"; });
      setInterval(function () { if (document.getElementById("vault-lock").classList.contains("unlocked")) syncScheduledDms(); }, 15000);
      try { if (sessionStorage.getItem("panel2_unlocked") === "yes") { document.getElementById("vault-lock").classList.add("unlocked"); bootDashboard(); } } catch (e) {}
    })();
  </script>
</body>
</html>`;
}

// ============================================================================
// 8. MAIN VERCEL SERVERLESS HANDLER (/api/panel2)
// ============================================================================
async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.query && req.query.miniapp_proxy === "1") return await handleMiniAppProxy(req, res);
  if (req.query && req.query.cron === "1") return await handleCronSniperSweep(req, res);
  if (req.query && req.query.webhook === "1") return await handleTelegramBotWebhook(req, res);

  if (req.method === "GET") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(renderPanel2UI());
  }

  const body = parseReqBody(req);
  const { action, webPin } = body;
  if (String(webPin) !== MASTER_PIN) return res.status(403).json({ success: false, error: "Invalid PIN" });

  try {
    if (action === "server_time") return res.status(200).json({ success: true, serverEpochMs: Date.now() });

    if (action === "init_state") {
      const accounts = await loadAllAccounts();
      return res.status(200).json({
        success: true,
        accounts: accounts.map(function (a, idx) {
          const prof = getVirtualProfileForPhone(a.phone, idx);
          return {
            phone: a.phone,
            name: a.name || "User",
            username: a.username || "None",
            profileCode: prof.code,
            profileLabel: prof.label
          };
        }),
        botConfig: (await fbGet("panel2/bot_config")) || {},
        aiConfig: (await fbGet("panel2/ai_config")) || {}
      });
    }

    if (action === "save_ai_config") {
      await fbSet("panel2/ai_config", { apiKey: String(body.apiKey || "").trim(), model: String(body.model || "gemini-2.5-flash").trim() });
      return res.status(200).json({ success: true });
    }

    if (action === "setup_direct_bot") {
      const token = String(body.token || "").trim();
      const me = await tgBotCall(token, "getMe", {});
      if (!me || !me.ok) return res.status(200).json({ success: false, error: "Invalid Bot Token" });
      const webhookUrl = "https://" + (req.headers.host || "kumartelegrambot.vercel.app") + "/api/panel2?webhook=1";
      const wh = await tgBotCall(token, "setWebhook", { url: webhookUrl, drop_pending_updates: true });
      if (!wh || !wh.ok) return res.status(200).json({ success: false, error: "Webhook failed" });
      const existing = (await fbGet("panel2/bot_config")) || {};
      await fbSet("panel2/bot_config", { token: token, botUsername: me.result.username, webhookUrl: webhookUrl, webhookActive: true, adminChatId: existing.adminChatId || "" });
      return res.status(200).json({ success: true, botUsername: me.result.username });
    }

    if (action === "disable_direct_bot") {
      const botCfg = (await fbGet("panel2/bot_config")) || {};
      if (botCfg.token) {
        await tgBotCall(botCfg.token, "deleteWebhook", { drop_pending_updates: true });
        botCfg.webhookActive = false;
        await fbSet("panel2/bot_config", botCfg);
      }
      return res.status(200).json({ success: true, summary: "⏹️ Webhook Disabled." });
    }

    if (action === "refer_ai_decide") {
      const aiConfig = (await fbGet("panel2/ai_config")) || {};
      return res.status(200).json({ success: true, decision: await askGeminiNextStep(aiConfig, body.state || {}) });
    }

    const allAccounts = await loadAllAccounts();
    const defaultApi = (await fbGet("panel/api_config")) || {};
    function findAcc(phone) { return allAccounts.find(function (a) { return a.phone === phone; }); }
    const accIdxHint = typeof body.accIdx === "number" ? body.accIdx : -1;

    if (action === "refer_ai_start") {
      const acc = findAcc(body.phone);
      const parsed = parseReferBotLink(body.referLink);
      if (!acc || !parsed.botUser) return res.status(200).json({ success: false, error: "Account or Link invalid" });
      const client = await connectAccount(acc, defaultApi, accIdxHint);
      try {
        const botEntity = await client.getInputEntity(parsed.botUser);
        const beforeMsgs = await client.getMessages(botEntity, { limit: 1 });
        const prevMaxId = beforeMsgs && beforeMsgs[0] ? Number(beforeMsgs[0].id) : 0;
        if (parsed.startParam) {
          await client.invoke(new Api.messages.StartBot({ bot: botEntity, peer: botEntity, startParam: parsed.startParam, randomId: BigInt(Math.floor(Math.random() * 1e12)) }));
        } else {
          await client.sendMessage(botEntity, { message: "/start" });
        }
        const polled = await waitForBotReply(client, botEntity, prevMaxId, null, null, null, 10000);
        return res.status(200).json({
          success: true,
          botUser: parsed.botUser,
          appShortName: parsed.appShortName,
          startParam: parsed.startParam,
          replyType: polled.replyType,
          state: extractDeepStateFromMessages(polled.messages, parsed.botUser)
        });
      } finally {
        await safeDisconnect(client);
      }
    }

    if (action === "refer_ai_click_inline") {
      const acc = findAcc(body.phone);
      if (!acc) return res.status(200).json({ success: false, summary: "Account missing" });
      const client = await connectAccount(acc, defaultApi, accIdxHint);
      try {
        const botEntity = await client.getInputEntity(body.botUser);
        const btn = body.button || {};
        let callbackAlert = "";
        let callbackUrl = "";
        let summary = "Clicked [" + (btn.text || "Button") + "]";
        if (btn.hasData && btn.dataHex) {
          try {
            const cb = await client.invoke(new Api.messages.GetBotCallbackAnswer({ peer: botEntity, msgId: Number(btn.msgId || body.msgId), data: Buffer.from(btn.dataHex, "hex") }));
            if (cb && cb.message) { callbackAlert = String(cb.message); summary += " ➔ " + callbackAlert; }
            if (cb && cb.url) callbackUrl = String(cb.url);
          } catch (e) {}
        }
        const polled = await waitForBotReply(
          client,
          botEntity,
          Number(body.prevMaxMsgId || 0),
          Number(btn.msgId || 0),
          body.prevEditDate !== undefined ? Number(body.prevEditDate) : null,
          body.prevText !== undefined ? String(body.prevText) : null,
          10000
        );
        return res.status(200).json({
          success: true,
          summary: summary,
          callbackAlert: callbackAlert,
          callbackUrl: callbackUrl,
          state: extractDeepStateFromMessages(polled.messages, body.botUser)
        });
      } finally {
        await safeDisconnect(client);
      }
    }

    if (action === "refer_ai_share_contact") {
      const acc = findAcc(body.phone);
      if (!acc) return res.status(200).json({ success: false, summary: "Account missing" });
      const client = await connectAccount(acc, defaultApi, accIdxHint);
      try {
        const me = await client.getMe();
        const botEntity = await client.getInputEntity(body.botUser);
        await client.invoke(new Api.messages.SendMedia({
          peer: botEntity,
          media: new Api.InputMediaContact({ phoneNumber: String(me.phone || acc.phone).replace("+", ""), firstName: me.firstName || acc.name || "User", lastName: me.lastName || "", vcard: "" }),
          message: "",
          randomId: BigInt(Math.floor(Math.random() * 1e12))
        }));
        const polled = await waitForBotReply(client, botEntity, Number(body.prevMaxMsgId || 0), null, null, null, 10000);
        return res.status(200).json({ success: true, summary: "Contact Shared (" + acc.phone + ")", state: extractDeepStateFromMessages(polled.messages, body.botUser) });
      } finally {
        await safeDisconnect(client);
      }
    }

    if (action === "refer_ai_send_text") {
      const acc = findAcc(body.phone);
      if (!acc) return res.status(200).json({ success: false, summary: "Account missing" });
      const client = await connectAccount(acc, defaultApi, accIdxHint);
      try {
        const botEntity = await client.getInputEntity(body.botUser);
        await client.sendMessage(botEntity, { message: String(body.text || "") });
        const polled = await waitForBotReply(client, botEntity, Number(body.prevMaxMsgId || 0), null, null, null, 10000);
        return res.status(200).json({ success: true, summary: "Sent [" + body.text + "]", state: extractDeepStateFromMessages(polled.messages, body.botUser) });
      } finally {
        await safeDisconnect(client);
      }
    }

    if (action === "refer_ai_get_miniapp_url") {
      const acc = findAcc(body.phone);
      if (!acc) return res.status(200).json({ success: false, error: "Account missing" });
      const client = await connectAccount(acc, defaultApi, accIdxHint);
      try {
        const botEntity = await client.getInputEntity(body.botUser);
        const webViewUrl = await fetchRealMiniAppWebViewUrl(client, botEntity, body.appShortName || "", body.startParam || "", body.miniAppButton || null);
        if (!webViewUrl) return res.status(200).json({ success: false, error: "No Mini-App URL returned" });
        const health = await inspectMiniAppUrlHealth(webViewUrl);
        return res.status(200).json({ success: true, webViewUrl: webViewUrl, health: health });
      } finally {
        await safeDisconnect(client);
      }
    }

    if (action === "refer_ai_refresh_chat") {
      const acc = findAcc(body.phone);
      if (!acc) return res.status(200).json({ success: false });
      const client = await connectAccount(acc, defaultApi, accIdxHint);
      try {
        const botEntity = await client.getInputEntity(body.botUser);
        const msgs = await client.getMessages(botEntity, { limit: 6 });
        return res.status(200).json({ success: true, state: extractDeepStateFromMessages(msgs, body.botUser) });
      } finally {
        await safeDisconnect(client);
      }
    }

    if (action === "refer_step_join_public_batch") {
      const acc = findAcc(body.phone);
      const channels = Array.isArray(body.channels) ? body.channels : [];
      if (!acc) return res.status(200).json({ success: false, summary: "Account missing" });
      const client = await connectAccount(acc, defaultApi, accIdxHint);
      let joined = 0;
      let autoCleaned = 0;
      try {
        for (let i = 0; i < channels.length; i++) {
          try {
            const r = await joinSingleChannelWithAutoClean(client, channels[i].url, false);
            if (r.joined) joined++;
            if (r.autoCleaned) autoCleaned += r.autoCleaned;
          } catch (e) {}
        }
        return res.status(200).json({ success: true, summary: "Joined " + joined + "/" + channels.length + " Public" + (autoCleaned ? " (Cleaned " + autoCleaned + " old)" : "") });
      } finally {
        await safeDisconnect(client);
      }
    }

    if (action === "refer_step_join_private_one") {
      const acc = findAcc(body.phone);
      if (!acc) return res.status(200).json({ success: false, summary: "Account missing" });
      const client = await connectAccount(acc, defaultApi, accIdxHint);
      try {
        const r = await joinSingleChannelWithAutoClean(client, body.channelUrl, true);
        return res.status(200).json({ success: true, summary: "🟢 " + r.status + (r.autoCleaned ? " (Cleaned " + r.autoCleaned + " old)" : "") });
      } catch (e) {
        return res.status(200).json({ success: false, summary: "⚠️ " + e.message });
      } finally {
        await safeDisconnect(client);
      }
    }

    if (action === "block_all_bots") {
      const acc = findAcc(body.phone);
      if (!acc) return res.status(200).json({ success: false, error: "Account not found" });
      const client = await connectAccount(acc, defaultApi, accIdxHint);
      try {
        const r = await blockAllBotsOnAccount(client);
        const summary = "🚫 <b>" + escapeHtml(acc.name || acc.phone) + ":</b> Found <b>" + r.totalBotsFound + "</b> ➔ Blocked <b>" + r.blockedCount + "</b>";
        await notifyAdminBot(summary);
        return res.status(200).json({ success: true, summary: summary });
      } finally {
        await safeDisconnect(client);
      }
    }

    if (action === "make_stylish_folders") {
      const acc = findAcc(body.phone);
      if (!acc) return res.status(200).json({ success: false, error: "Account not found" });
      const client = await connectAccount(acc, defaultApi, accIdxHint);
      try {
        const r = await buildSuperStylishFoldersOnAccount(client);
        const summary = "📂 <b>" + escapeHtml(acc.name || acc.phone) + ":</b> Del <b>" + r.deletedCount + "</b> ➔ Created <b>" + r.createdCount + "/4</b> (" + escapeHtml(r.createdNames.join(", ")) + ")";
        await notifyAdminBot(summary);
        return res.status(200).json({ success: true, summary: summary });
      } finally {
        await safeDisconnect(client);
      }
    }

    if (action === "clean_oldest_channels") {
      const acc = findAcc(body.phone);
      if (!acc) return res.status(200).json({ success: false, error: "Account not found" });
      const client = await connectAccount(acc, defaultApi, accIdxHint);
      try {
        const r = await leaveOldestChannels(client, body.count || 50);
        const summary = "🧹 <b>" + escapeHtml(acc.name || acc.phone) + ":</b> Left <b>" + r.leftCount + "</b> oldest channels";
        await notifyAdminBot(summary);
        return res.status(200).json({ success: true, summary: summary });
      } finally {
        await safeDisconnect(client);
      }
    }

    if (action === "save_scheduled_dm") {
      const job = body.job;
      if (job && job.id) {
        const botCfg = (await fbGet("panel2/bot_config")) || {};
        job.adminChatId = botCfg.adminChatId || "";
        await fbSet("panel2/scheduled_dms/" + job.id, job);
      }
      return res.status(200).json({ success: true });
    }

    if (action === "delete_scheduled_dm") {
      if (body.jobId) await fbSet("panel2/scheduled_dms/" + body.jobId, null);
      return res.status(200).json({ success: true });
    }

    if (action === "list_scheduled_dms") {
      const raw = (await fbGet("panel2/scheduled_dms")) || {};
      return res.status(200).json({ success: true, jobs: Object.values(raw).filter(Boolean) });
    }

    if (action === "sniper_fire_dm") {
      if (body.jobId) {
        const existing = await fbGet("panel2/scheduled_dms/" + body.jobId);
        if (existing && existing.status === "FIRING") return res.status(200).json({ success: true, summary: "✅ Already fired by Cron!" });
        if (existing) {
          existing.status = "FIRING";
          await fbSet("panel2/scheduled_dms/" + body.jobId, existing);
        }
      }
      const execRes = await executePrecisionFirstDm(allAccounts, defaultApi, {
        phones: body.phones,
        target: body.target,
        message: body.message,
        fireEpochMs: body.fireEpochMs
      });
      if (body.jobId) await fbSet("panel2/scheduled_dms/" + body.jobId, null);
      const summary = (execRes.success ? "🎯 <b>DM DELIVERED (" + execRes.sent + "/" + execRes.total + ")</b>\n" : "❌ <b>DM FAILED!</b>\n") + execRes.logs.join("\n");
      await notifyAdminBot(summary);
      return res.status(200).json({ success: execRes.success, summary: summary });
    }

    return res.status(200).json({ success: false, error: "Unknown action" });
  } catch (err) {
    const errMsg = "🔴 <b>Panel 2 Error:</b> " + escapeHtml(err.message || "Error");
    await notifyAdminBot(errMsg);
    return res.status(200).json({ success: false, error: errMsg });
  }
}

module.exports = handler;
module.exports.config = { maxDuration: 60 };