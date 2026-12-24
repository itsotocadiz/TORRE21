/* ============================================================
   BLACK JACK: LA TORRE DEL 21 — CLOUD, RANKING & ADMOB SERVICE (v4.0.0)
   ------------------------------------------------------------
   Módulo desacoplado para:
   1. Google Sign-In nativo (@capacitor-firebase/authentication)
   2. Cloud Firestore REST API autenticada (users, leaderboards_arena, leaderboards_tower)
   3. Eliminación real de cuenta y datos en la nube (política Google Play)
   4. Google AdMob Rewarded + UMP Consent (@capacitor-community/admob)
      - Exclusivo para ad_revive (tras 2 opciones del Altar) y ad_frenzy (desde 3ª vez, 5s x2)
      - Jamás otorga recompensas sin evento nativo Rewarded real.
   ============================================================ */
(function () {
  "use strict";

  const CLOUD_CFG_DEFAULT = {
    version: "4.2.0",
    firebase: { enabled: false, projectId: "", apiKey: "", appId: "", webClientId: "" },
    admob: {
      testMode: true,
      androidAppIdTest: "ca-app-pub-3940256099942544~3347511713",
      rewardedUnitIdTest: "ca-app-pub-3940256099942544/5224354917",
      rewardedUnitIdProd: "",
      interstitialUnitIdTest: "ca-app-pub-3940256099942544/1033173712",
      interstitialUnitIdProd: "",
      interstitialCooldownMs: 360000,
      interstitialEveryRuns: 3,
      interstitialGraceRuns: 2
    },
    rules: {
      maxFreeDestinyRevives: 1,
      maxVideoDestinyRevives: 2,
      maxFreeSlingshotFrenzy: 0,
      slingshotFrenzyDurationSec: 10,
      slingshotFrenzyMultiplier: 2,
      maxCardSealTier: 4,
      maxPvpLoadoutCards: 6
    }
  };

  const ARENA_CACHE_KEY = "bj_global_arena_cache_v1";
  const TOWER_CACHE_KEY = "bj_global_tower_cache_v1";
  const TOKEN_SESSION_KEY = "bj_firebase_id_token_v1";
  const INTERSTITIAL_RUNS_KEY = "bj_completed_runs_count_v1";
  const INTERSTITIAL_LAST_TS_KEY = "bj_last_interstitial_ts_v1";

  let _cfg = Object.assign({}, CLOUD_CFG_DEFAULT);
  let _cfgLoaded = false;
  let _admobInitialized = false;
  let _admobReady = false;
  let _admobLoading = false;
  let _interstitialReady = false;
  let _interstitialLoading = false;
  let _admobListenersBound = false;
  let _pendingRewardCb = null;
  let _pendingDismissCb = null;
  let _rewardEarnedFlag = false;
  let _rewardWatchdogTimer = null;

  function safeParseJSON(raw, fallback) {
    try {
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function getCapacitorPlugin(name) {
    try {
      const cap = window.Capacitor;
      if (!cap) return null;
      if (cap.Plugins && cap.Plugins[name]) return cap.Plugins[name];
      if (typeof cap.registerPlugin === "function") return cap.registerPlugin(name);
    } catch (_) {}
    return null;
  }

  function isNativeAndroid() {
    try {
      const cap = window.Capacitor;
      return Boolean(cap && typeof cap.getPlatform === "function" && cap.getPlatform() !== "web");
    } catch (_) {
      return false;
    }
  }

  async function loadCloudConfig() {
    if (_cfgLoaded) return _cfg;
    _cfgLoaded = true;
    try {
      if (typeof fetch === "function") {
        const resp = await fetch("data/cloud-config.json", { cache: "no-cache" });
        if (resp && resp.ok) {
          const text = await resp.text();
          const parsed = safeParseJSON(text, null);
          if (parsed && typeof parsed === "object") {
            _cfg = {
              version: parsed.version || CLOUD_CFG_DEFAULT.version,
              firebase: Object.assign({}, CLOUD_CFG_DEFAULT.firebase, parsed.firebase || {}),
              admob: Object.assign({}, CLOUD_CFG_DEFAULT.admob, parsed.admob || {}),
              rules: Object.assign({}, CLOUD_CFG_DEFAULT.rules, parsed.rules || {})
            };
          }
        }
      }
    } catch (_) {}
    window.__TORRE21_CLOUD_CONFIG = _cfg;
    return _cfg;
  }

  function getCloudConfig() {
    return _cfg;
  }

  function getFirebaseProjectId() {
    return (_cfg && _cfg.firebase && _cfg.firebase.projectId) ? String(_cfg.firebase.projectId).trim() : "";
  }

  function isFirestoreConfigured() {
    return Boolean(_cfg && _cfg.firebase && _cfg.firebase.enabled && getFirebaseProjectId());
  }

  function getFirestoreBaseUrl() {
    const pid = getFirebaseProjectId();
    if (!pid) return null;
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(pid)}/databases/(default)/documents`;
  }

  function encodeFirestoreValue(val) {
    if (val === null || val === undefined) return { nullValue: null };
    if (typeof val === "boolean") return { booleanValue: val };
    if (typeof val === "number") {
      return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    }
    if (typeof val === "string") return { stringValue: val };
    if (Array.isArray(val)) {
      return { arrayValue: { values: val.map(encodeFirestoreValue) } };
    }
    if (typeof val === "object") {
      const fields = {};
      Object.keys(val).forEach(k => {
        if (val[k] !== undefined) fields[k] = encodeFirestoreValue(val[k]);
      });
      return { mapValue: { fields } };
    }
    return { stringValue: String(val) };
  }

  function decodeFirestoreValue(fv) {
    if (!fv || typeof fv !== "object") return null;
    if ("stringValue" in fv) return fv.stringValue;
    if ("integerValue" in fv) return parseInt(fv.integerValue, 10) || 0;
    if ("doubleValue" in fv) return Number(fv.doubleValue) || 0;
    if ("booleanValue" in fv) return Boolean(fv.booleanValue);
    if ("nullValue" in fv) return null;
    if ("timestampValue" in fv) return fv.timestampValue;
    if ("arrayValue" in fv) {
      const vals = (fv.arrayValue && Array.isArray(fv.arrayValue.values)) ? fv.arrayValue.values : [];
      return vals.map(decodeFirestoreValue);
    }
    if ("mapValue" in fv) {
      const fields = (fv.mapValue && fv.mapValue.fields) ? fv.mapValue.fields : {};
      const out = {};
      Object.keys(fields).forEach(k => { out[k] = decodeFirestoreValue(fields[k]); });
      return out;
    }
    return null;
  }

  function decodeFirestoreDoc(doc) {
    if (!doc || !doc.fields) return null;
    const out = {};
    Object.keys(doc.fields).forEach(k => {
      out[k] = decodeFirestoreValue(doc.fields[k]);
    });
    return out;
  }

  function getCachedIdToken() {
    try {
      return sessionStorage.getItem(TOKEN_SESSION_KEY) || null;
    } catch (_) {
      return null;
    }
  }

  function setCachedIdToken(tok) {
    try {
      if (tok) sessionStorage.setItem(TOKEN_SESSION_KEY, String(tok));
      else sessionStorage.removeItem(TOKEN_SESSION_KEY);
    } catch (_) {}
  }

  async function refreshNativeIdToken(forceRefresh) {
    const authPlugin = getCapacitorPlugin("FirebaseAuthentication");
    if (!authPlugin || typeof authPlugin.getIdToken !== "function") {
      return getCachedIdToken();
    }
    try {
      const res = await authPlugin.getIdToken({ forceRefresh: Boolean(forceRefresh) });
      const tok = res && res.token ? res.token : null;
      if (tok) setCachedIdToken(tok);
      return tok;
    } catch (_) {
      return getCachedIdToken();
    }
  }

  async function signInWithGoogleNative() {
    await loadCloudConfig();
    const authPlugin = getCapacitorPlugin("FirebaseAuthentication");
    if (!authPlugin || typeof authPlugin.signInWithGoogle !== "function") {
      return { ok: false, reason: "plugin_unavailable" };
    }
    try {
      const result = await authPlugin.signInWithGoogle();
      const user = (result && result.user) ? result.user : null;
      if (!user || !user.uid) {
        return { ok: false, reason: "cancelled" };
      }
      let idToken = (result && result.credential && result.credential.idToken) ? result.credential.idToken : null;
      if (!idToken) idToken = await refreshNativeIdToken(false);
      if (idToken) setCachedIdToken(idToken);
      return {
        ok: true,
        user: {
          uid: String(user.uid),
          displayName: String(user.displayName || "Heraldo del 21"),
          email: user.email ? String(user.email) : null,
          photoUrl: user.photoUrl ? String(user.photoUrl) : null
        },
        idToken
      };
    } catch (err) {
      return { ok: false, reason: "auth_error", error: String((err && err.message) || err || "error") };
    }
  }

  async function signOutGoogleNative() {
    setCachedIdToken(null);
    const authPlugin = getCapacitorPlugin("FirebaseAuthentication");
    if (!authPlugin || typeof authPlugin.signOut !== "function") return true;
    try {
      await authPlugin.signOut();
      return true;
    } catch (_) {
      return false;
    }
  }

  async function firestoreUpsert(collection, docId, dataObj) {
    await loadCloudConfig();
    if (!isFirestoreConfigured() || typeof fetch !== "function") {
      return { ok: false, offline: true };
    }
    const base = getFirestoreBaseUrl();
    const token = await refreshNativeIdToken(false);
    if (!base || !token) return { ok: false, reason: "no_token" };
    try {
      const fields = {};
      Object.keys(dataObj).forEach(k => {
        if (dataObj[k] !== undefined) fields[k] = encodeFirestoreValue(dataObj[k]);
      });
      const url = `${base}/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}`;
      const resp = await fetch(url, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ fields })
      });
      return { ok: Boolean(resp && resp.ok), status: resp ? resp.status : 0 };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || err || "network") };
    }
  }

  async function firestoreGetDetailed(collection, docId, requireAuth) {
    await loadCloudConfig();
    if (!isFirestoreConfigured() || typeof fetch !== "function") return { ok: false, exists: false, reason: "unavailable" };
    const base = getFirestoreBaseUrl();
    if (!base) return { ok: false, exists: false, reason: "no_base" };
    const headers = {};
    if (requireAuth) {
      const token = await refreshNativeIdToken(false);
      if (!token) return { ok: false, exists: false, reason: "no_token" };
      headers["Authorization"] = `Bearer ${token}`;
    }
    try {
      const url = `${base}/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}`;
      const resp = await fetch(url, { method: "GET", headers });
      if (!resp) return { ok: false, exists: false, reason: "no_response" };
      if (resp.status === 404) return { ok: false, exists: false, reason: "not_found" };
      if (!resp.ok) return { ok: false, exists: false, reason: "http_" + resp.status };
      const text = await resp.text();
      const json = safeParseJSON(text, null);
      return { ok: true, exists: true, doc: decodeFirestoreDoc(json) };
    } catch (_) {
      return { ok: false, exists: false, reason: "network" };
    }
  }

  async function firestoreDelete(collection, docId) {
    await loadCloudConfig();
    if (!isFirestoreConfigured() || typeof fetch !== "function") return false;
    const base = getFirestoreBaseUrl();
    const token = await refreshNativeIdToken(false);
    if (!base || !token) return false;
    try {
      const url = `${base}/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}`;
      const resp = await fetch(url, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });
      return Boolean(resp && (resp.ok || resp.status === 404));
    } catch (_) {
      return false;
    }
  }

  async function firestoreQueryTop(collection, orderField, limit) {
    await loadCloudConfig();
    if (!isFirestoreConfigured() || typeof fetch !== "function") return null;
    const base = getFirestoreBaseUrl();
    if (!base) return null;
    try {
      const url = `${base}:runQuery`;
      const body = {
        structuredQuery: {
          from: [{ collectionId: collection }],
          orderBy: [{ field: { fieldPath: orderField }, direction: "DESCENDING" }],
          limit: Math.max(1, Math.min(50, Number(limit) || 50))
        }
      };
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (!resp || !resp.ok) return null;
      const text = await resp.text();
      const rows = safeParseJSON(text, []);
      if (!Array.isArray(rows)) return [];
      const out = [];
      rows.forEach(item => {
        if (item && item.document) {
          const decoded = decodeFirestoreDoc(item.document);
          if (decoded) out.push(decoded);
        }
      });
      return out;
    } catch (_) {
      return null;
    }
  }

  async function syncUserProgressCloud(uid, payload) {
    if (!uid || uid === "guest") return { ok: false, reason: "guest" };
    const doc = {
      uid: String(uid),
      displayName: String(payload.displayName || "Heraldo del 21").slice(0, 24),
      email: payload.email || "",
      cryptCoins: parseInt(payload.cryptCoins, 10) || 0,
      trophies: parseInt(payload.trophies, 10) || 1250,
      continueTokens: parseInt(payload.continueTokens, 10) || 0,
      snapshotJson: JSON.stringify(payload),
      updatedAt: Date.now()
    };
    return firestoreUpsert("users", uid, doc);
  }

  async function fetchUserProgressCloud(uid) {
    if (!uid || uid === "guest") return null;
    const res = await firestoreGetDetailed("users", uid, true);
    if (!res.ok || !res.exists) return null;
    const snap = safeParseJSON(res.doc && res.doc.snapshotJson, null);
    return snap || res.doc;
  }

  async function fetchUserProgressCloudStatus(uid) {
    if (!uid || uid === "guest") return { ok: false, exists: false, reason: "guest" };
    return firestoreGetDetailed("users", uid, true);
  }

  async function submitArenaRankingScore(entry) {
    if (!entry || !entry.uid || entry.uid === "guest") return { ok: false, reason: "guest" };
    const clean = {
      uid: String(entry.uid),
      displayName: String(entry.displayName || "Heraldo del 21").trim().slice(0, 24),
      heroClass: String(entry.heroClass || "knight"),
      icon: String(entry.icon || "shield"),
      trophies: Math.max(0, Math.min(25000, parseInt(entry.trophies, 10) || 1250)),
      leagueTag: String(entry.leagueTag || "LIGA BRONCE").slice(0, 32),
      wins: Math.max(0, parseInt(entry.wins, 10) || 0),
      seasonsCompleted: Math.max(0, parseInt(entry.seasonsCompleted, 10) || 0),
      updatedAt: Date.now()
    };
    // Actualizar caché local inmediatamente para UX instantánea
    try {
      const cached = safeParseJSON(localStorage.getItem(ARENA_CACHE_KEY), []);
      const filtered = Array.isArray(cached) ? cached.filter(r => r && r.uid !== clean.uid) : [];
      filtered.push(clean);
      filtered.sort((a, b) => (b.trophies || 0) - (a.trophies || 0));
      localStorage.setItem(ARENA_CACHE_KEY, JSON.stringify(filtered.slice(0, 50)));
    } catch (_) {}
    return firestoreUpsert("leaderboards_arena", clean.uid, clean);
  }

  async function fetchGlobalArenaLeaderboard(limit) {
    const remote = await firestoreQueryTop("leaderboards_arena", "trophies", limit || 50);
    if (Array.isArray(remote)) {
      if (remote.length > 0) {
        try {
          localStorage.setItem(ARENA_CACHE_KEY, JSON.stringify(remote.slice(0, 50)));
        } catch (_) {}
        return { source: "cloud", entries: remote };
      }
      return { source: "empty", entries: [] };
    }
    const cached = safeParseJSON(localStorage.getItem(ARENA_CACHE_KEY), []);
    return { source: "error", error: true, entries: Array.isArray(cached) ? cached : [] };
  }

  async function submitTowerRankingScore(entry) {
    if (!entry || !entry.uid || entry.uid === "guest") return { ok: false, reason: "guest" };
    const clean = {
      uid: String(entry.uid),
      displayName: String(entry.displayName || "Heraldo del 21").trim().slice(0, 24),
      heroClass: String(entry.heroClass || "knight"),
      difficulty: String(entry.difficulty || "normal"),
      maxFloor: Math.max(1, Math.min(999, parseInt(entry.maxFloor, 10) || 1)),
      bestScore: Math.max(0, Math.min(5000000, parseInt(entry.bestScore, 10) || 0)),
      kills: Math.max(0, parseInt(entry.kills, 10) || 0),
      updatedAt: Date.now()
    };
    try {
      const cached = safeParseJSON(localStorage.getItem(TOWER_CACHE_KEY), []);
      const prev = Array.isArray(cached) ? cached.find(r => r && r.uid === clean.uid) : null;
      if (prev && (prev.bestScore || 0) > clean.bestScore && (prev.maxFloor || 0) >= clean.maxFloor) {
        return { ok: true, skippedLowerRecord: true };
      }
      const filtered = Array.isArray(cached) ? cached.filter(r => r && r.uid !== clean.uid) : [];
      filtered.push(clean);
      filtered.sort((a, b) => (b.bestScore || 0) - (a.bestScore || 0));
      localStorage.setItem(TOWER_CACHE_KEY, JSON.stringify(filtered.slice(0, 50)));
    } catch (_) {}
    return firestoreUpsert("leaderboards_tower", clean.uid, clean);
  }

  async function fetchGlobalTowerLeaderboard(limit) {
    const remote = await firestoreQueryTop("leaderboards_tower", "bestScore", limit || 50);
    if (Array.isArray(remote)) {
      if (remote.length > 0) {
        try {
          localStorage.setItem(TOWER_CACHE_KEY, JSON.stringify(remote.slice(0, 50)));
        } catch (_) {}
        return { source: "cloud", entries: remote };
      }
      return { source: "empty", entries: [] };
    }
    const cached = safeParseJSON(localStorage.getItem(TOWER_CACHE_KEY), []);
    return { source: "error", error: true, entries: Array.isArray(cached) ? cached : [] };
  }

  async function deleteCloudAccountAndData(uid) {
    const results = { firestoreUser: false, arenaRank: false, towerRank: false, authDeleted: false };
    if (uid && uid !== "guest") {
      results.firestoreUser = await firestoreDelete("users", uid);
      results.arenaRank = await firestoreDelete("leaderboards_arena", uid);
      results.towerRank = await firestoreDelete("leaderboards_tower", uid);
      try {
        const aCache = safeParseJSON(localStorage.getItem(ARENA_CACHE_KEY), []);
        localStorage.setItem(ARENA_CACHE_KEY, JSON.stringify(aCache.filter(r => r && r.uid !== uid)));
        const tCache = safeParseJSON(localStorage.getItem(TOWER_CACHE_KEY), []);
        localStorage.setItem(TOWER_CACHE_KEY, JSON.stringify(tCache.filter(r => r && r.uid !== uid)));
      } catch (_) {}
    }
    const authPlugin = getCapacitorPlugin("FirebaseAuthentication");
    if (authPlugin) {
      try {
        if (typeof authPlugin.deleteUser === "function") {
          await authPlugin.deleteUser();
          results.authDeleted = true;
        } else if (typeof authPlugin.signOut === "function") {
          await authPlugin.signOut();
        }
      } catch (_) {
        try { if (typeof authPlugin.signOut === "function") await authPlugin.signOut(); } catch (_e) {}
      }
    }
    setCachedIdToken(null);
    return results;
  }

  /* ============================================================
     GOOGLE ADMOB REWARDED (@capacitor-community/admob) + UMP
     ============================================================ */
  function getActiveRewardedAdUnitId() {
    const adCfg = (_cfg && _cfg.admob) ? _cfg.admob : CLOUD_CFG_DEFAULT.admob;
    if (!adCfg.testMode && adCfg.rewardedUnitIdProd) {
      return String(adCfg.rewardedUnitIdProd).trim();
    }
    return String(adCfg.rewardedUnitIdTest || CLOUD_CFG_DEFAULT.admob.rewardedUnitIdTest);
  }

  function isAdMobNativeAvailable() {
    if (!isNativeAndroid()) return false;
    const admob = getCapacitorPlugin("AdMob");
    return Boolean(admob && typeof admob.initialize === "function" && typeof admob.prepareRewardVideoAd === "function");
  }

  async function prepareRewardedVideo() {
    if (_admobLoading || _admobReady) return _admobReady;
    const admob = getCapacitorPlugin("AdMob");
    if (!admob || !isNativeAndroid()) return false;
    _admobLoading = true;
    try {
      await loadCloudConfig();
      const adCfg = (_cfg && _cfg.admob) ? _cfg.admob : CLOUD_CFG_DEFAULT.admob;
      await admob.prepareRewardVideoAd({
        adId: getActiveRewardedAdUnitId(),
        isTesting: Boolean(adCfg.testMode)
      });
      _admobReady = true;
    } catch (_) {
      _admobReady = false;
    } finally {
      _admobLoading = false;
    }
    return _admobReady;
  }

  async function initAdMob() {
    if (_admobInitialized) return true;
    if (!isAdMobNativeAvailable()) return false;
    await loadCloudConfig();
    const admob = getCapacitorPlugin("AdMob");
    const adCfg = (_cfg && _cfg.admob) ? _cfg.admob : CLOUD_CFG_DEFAULT.admob;
    try {
      await admob.initialize({
        testingDevices: [],
        initializeForTesting: Boolean(adCfg.testMode)
      });
      // UMP Consentimiento GDPR/EEE (si aplica en la región del jugador)
      try {
        if (typeof admob.requestConsentInfo === "function") {
          const consentInfo = await admob.requestConsentInfo({});
          if (consentInfo && consentInfo.isConsentFormAvailable && consentInfo.status === "REQUIRED") {
            if (typeof admob.showConsentForm === "function") {
              await admob.showConsentForm();
            }
          }
        }
      } catch (_) {}

      if (!_admobListenersBound && typeof admob.addListener === "function") {
        _admobListenersBound = true;
        admob.addListener("onRewardedVideoAdReward", () => {
          _rewardEarnedFlag = true;
        });
        admob.addListener("onRewardedVideoAdDismissed", () => {
          _admobReady = false;
          if (_rewardWatchdogTimer) { clearTimeout(_rewardWatchdogTimer); _rewardWatchdogTimer = null; }
          const earned = _rewardEarnedFlag;
          const rCb = _pendingRewardCb;
          const dCb = _pendingDismissCb;
          _rewardEarnedFlag = false;
          _pendingRewardCb = null;
          _pendingDismissCb = null;
          if (earned && typeof rCb === "function") {
            try { rCb(); } catch (_) {}
          } else if (typeof dCb === "function") {
            try { dCb(false); } catch (_) {}
          }
          setTimeout(() => { prepareRewardedVideo(); }, 1200);
        });
        admob.addListener("onRewardedVideoAdFailedToShow", () => {
          _admobReady = false;
          if (_rewardWatchdogTimer) { clearTimeout(_rewardWatchdogTimer); _rewardWatchdogTimer = null; }
          const dCb = _pendingDismissCb;
          _rewardEarnedFlag = false;
          _pendingRewardCb = null;
          _pendingDismissCb = null;
          if (typeof dCb === "function") {
            try { dCb(false); } catch (_) {}
          }
        });
      }

      _admobInitialized = true;
      prepareRewardedVideo();
      return true;
    } catch (_) {
      return false;
    }
  }

  async function showRealRewardedAd(onRewarded, onNotCompleted) {
    if (!isAdMobNativeAvailable()) {
      return { ok: false, reason: "unavailable" };
    }
    const initOk = await initAdMob();
    if (!initOk) return { ok: false, reason: "init_failed" };
    if (!_admobReady) {
      const prepOk = await prepareRewardedVideo();
      if (!prepOk) return { ok: false, reason: "not_loaded" };
    }
    const admob = getCapacitorPlugin("AdMob");
    _rewardEarnedFlag = false;
    _pendingRewardCb = typeof onRewarded === "function" ? onRewarded : null;
    _pendingDismissCb = typeof onNotCompleted === "function" ? onNotCompleted : null;
    if (_rewardWatchdogTimer) { clearTimeout(_rewardWatchdogTimer); _rewardWatchdogTimer = null; }
    _rewardWatchdogTimer = setTimeout(() => {
      _rewardWatchdogTimer = null;
      _rewardEarnedFlag = false;
      const cb = _pendingDismissCb;
      _pendingRewardCb = null;
      _pendingDismissCb = null;
      if (typeof cb === "function") {
        try { cb(false); } catch (_) {}
      }
    }, 20000);
    try {
      await admob.showRewardVideoAd();
      if (_rewardWatchdogTimer) { clearTimeout(_rewardWatchdogTimer); _rewardWatchdogTimer = null; }
      // La recompensa solo se otorga desde el listener nativo onRewardedVideoAdReward.
      // El valor de la promesa al cerrar no se usa como prueba de que se vio el video.
      return { ok: true };
    } catch (err) {
      if (_rewardWatchdogTimer) { clearTimeout(_rewardWatchdogTimer); _rewardWatchdogTimer = null; }
      _pendingRewardCb = null;
      _pendingDismissCb = null;
      _admobReady = false;
      return { ok: false, reason: "show_failed", error: String((err && err.message) || err || "error") };
    }
  }

  function getActiveInterstitialAdUnitId() {
    const adCfg = (_cfg && _cfg.admob) ? _cfg.admob : CLOUD_CFG_DEFAULT.admob;
    if (!adCfg.testMode && adCfg.interstitialUnitIdProd) {
      return String(adCfg.interstitialUnitIdProd).trim();
    }
    return String(adCfg.interstitialUnitIdTest || CLOUD_CFG_DEFAULT.admob.interstitialUnitIdTest);
  }

  async function prepareInterstitialAd() {
    if (_interstitialLoading || _interstitialReady) return _interstitialReady;
    const admob = getCapacitorPlugin("AdMob");
    if (!admob || !isNativeAndroid() || typeof admob.prepareInterstitial !== "function") return false;
    _interstitialLoading = true;
    try {
      await loadCloudConfig();
      const adCfg = (_cfg && _cfg.admob) ? _cfg.admob : CLOUD_CFG_DEFAULT.admob;
      await admob.prepareInterstitial({
        adId: getActiveInterstitialAdUnitId(),
        isTesting: Boolean(adCfg.testMode)
      });
      _interstitialReady = true;
    } catch (_) {
      _interstitialReady = false;
    } finally {
      _interstitialLoading = false;
    }
    return _interstitialReady;
  }

  function canShowRespectfulInterstitial(incrementCounter) {
    try {
      if (typeof window.isRoyalPerkOwned === "function" && window.isRoyalPerkOwned("no_interstitials")) {
        return false;
      }
      const adCfg = (_cfg && _cfg.admob) ? _cfg.admob : CLOUD_CFG_DEFAULT.admob;
      const grace = Number(adCfg.interstitialGraceRuns) || 2;
      const every = Number(adCfg.interstitialEveryRuns) || 3;
      const cooldownMs = Number(adCfg.interstitialCooldownMs) || 360000;
      let runs = parseInt(localStorage.getItem(INTERSTITIAL_RUNS_KEY) || "0", 10) || 0;
      if (incrementCounter) {
        runs += 1;
        localStorage.setItem(INTERSTITIAL_RUNS_KEY, String(runs));
      }
      if (runs <= grace) return false;
      if ((runs - grace) % every !== 0) return false;
      const lastTs = parseInt(localStorage.getItem(INTERSTITIAL_LAST_TS_KEY) || "0", 10) || 0;
      if (lastTs > 0 && (Date.now() - lastTs) < cooldownMs) return false;
      return true;
    } catch (_) {
      return false;
    }
  }

  async function maybeShowRespectfulInterstitial() {
    if (!canShowRespectfulInterstitial(true)) return { ok: false, skipped: true };
    if (!isAdMobNativeAvailable()) return { ok: false, reason: "unavailable" };
    const admob = getCapacitorPlugin("AdMob");
    if (!admob || typeof admob.showInterstitial !== "function") return { ok: false, reason: "no_method" };
    const initOk = await initAdMob();
    if (!initOk) return { ok: false, reason: "init_failed" };
    if (!_interstitialReady) {
      const prepOk = await prepareInterstitialAd();
      if (!prepOk) return { ok: false, reason: "not_loaded" };
    }
    try {
      await admob.showInterstitial();
      _interstitialReady = false;
      try { localStorage.setItem(INTERSTITIAL_LAST_TS_KEY, String(Date.now())); } catch (_) {}
      setTimeout(() => { prepareInterstitialAd(); }, 3000);
      return { ok: true };
    } catch (_) {
      _interstitialReady = false;
      return { ok: false, reason: "show_failed" };
    }
  }

  window.TorreCloudService = {
    loadCloudConfig,
    getCloudConfig,
    isFirestoreConfigured,
    isNativeAndroid,
    signInWithGoogleNative,
    signOutGoogleNative,
    syncUserProgressCloud,
    fetchUserProgressCloud,
    fetchUserProgressCloudStatus,
    submitArenaRankingScore,
    fetchGlobalArenaLeaderboard,
    submitTowerRankingScore,
    fetchGlobalTowerLeaderboard,
    deleteCloudAccountAndData,
    initAdMob,
    prepareRewardedVideo,
    prepareInterstitialAd,
    canShowRespectfulInterstitial,
    maybeShowRespectfulInterstitial,
    isAdMobNativeAvailable,
    getActiveRewardedAdUnitId,
    getActiveInterstitialAdUnitId,
    showRealRewardedAd
  };

  if (typeof document !== "undefined") {
    loadCloudConfig().then(() => {
      if (isAdMobNativeAvailable()) initAdMob();
    }).catch(() => {});
  }
})();
