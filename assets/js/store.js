/**
 * Unified Data Store Adapter for BPL Season 3 (2027)
 * Modes:
 *   1. "whatsapp_manual" — Zero backend needed! Player pays ₹50 via UPI and sends
 *                          details + UTR directly to organizer's WhatsApp.
 *   2. "google_sheets"   — Free Forever Google Apps Script Web App
 *   3. "local_api"       — Local Python server (server.py -> data/registrations.json)
 *   4. "demo"            — Browser localStorage fallback
 */
(function (global) {
  "use strict";

  const DEMO_KEY = "bpl_s3_2027_demo_players_v1";
  const MANUAL_KEY = "bpl_s3_2027_my_registrations_v1";
  let resolvedMode = null;

  function cfg() {
    return global.BPL_CONFIG || {};
  }

  function hasValidScriptUrl() {
    const u = (cfg().googleScriptUrl || "").trim();
    return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/.test(u);
  }

  function loadManualPlayers() {
    try {
      return JSON.parse(localStorage.getItem(MANUAL_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function saveManualPlayers(list) {
    try {
      localStorage.setItem(MANUAL_KEY, JSON.stringify(list));
    } catch {
      // ignore storage quota errors on small devices
    }
  }

  function makeManualRegId(phone) {
    const tail = String(phone || "").replace(/\D/g, "").slice(-4) || "0000";
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 2; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return `BPL27-${tail}${code}`;
  }

  function seedDemoData() {
    if (localStorage.getItem(DEMO_KEY)) return;
    const now = new Date().toISOString();
    const samples = [
      {
        regId: "BPL27-001",
        fullName: "Subham Panda",
        fatherName: "Ramesh Panda",
        phone: "9861001122",
        age: 22,
        village: "Baliajodi, Kendrapada",
        role: "All-Rounder",
        battingStyle: "Right-Hand Bat",
        bowlingStyle: "Right-Arm Medium",
        jerseySize: "L",
        jerseyNumber: "7",
        fee: 50,
        paymentMode: "UPI",
        utr: "435912345678",
        photoData: "",
        screenshotData: "",
        status: "VERIFIED",
        adminNote: "Demo entry — UPI matched",
        createdAt: now,
        updatedAt: now
      },
      {
        regId: "BPL27-002",
        fullName: "Rakesh Behera",
        fatherName: "Bikash Behera",
        phone: "9437002233",
        age: 24,
        village: "Baliajodi, Kendrapada",
        role: "Batsman",
        battingStyle: "Left-Hand Bat",
        bowlingStyle: "Right-Arm Spin",
        jerseySize: "M",
        jerseyNumber: "18",
        fee: 50,
        paymentMode: "UPI",
        utr: "435987654321",
        photoData: "",
        screenshotData: "",
        status: "PENDING",
        adminNote: "",
        createdAt: now,
        updatedAt: now
      }
    ];
    localStorage.setItem(DEMO_KEY, JSON.stringify(samples));
  }

  function loadDemoPlayers() {
    seedDemoData();
    try {
      return JSON.parse(localStorage.getItem(DEMO_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function saveDemoPlayers(list) {
    localStorage.setItem(DEMO_KEY, JSON.stringify(list));
  }

  function nextRegId(list) {
    let maxNum = 0;
    for (const p of list) {
      const m = String(p.regId || "").match(/(\d+)$/);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    }
    return "BPL27-" + String(maxNum + 1).padStart(3, "0");
  }

  function computeStats(list) {
    const fee = Number(cfg().registrationFee || 50);
    const maxPlayers = Number(cfg().maxPlayers || 0);
    const total = list.length;
    const verified = list.filter((p) => p.status === "VERIFIED").length;
    const pending = list.filter((p) => p.status === "PENDING").length;
    const rejected = list.filter((p) => p.status === "REJECTED").length;
    return {
      total,
      verified,
      pending,
      rejected,
      slotsLeft: maxPlayers > 0 ? Math.max(0, maxPlayers - (verified + pending)) : null,
      verifiedAmount: verified * fee,
      pendingAmount: pending * fee,
      totalFeeExpected: (verified + pending) * fee
    };
  }

  function sanitizePublicRecord(p) {
    if (!p) return null;
    const maskedPhone = p.phone ? "XXXXXX" + String(p.phone).slice(-4) : "";
    return {
      regId: p.regId,
      fullName: p.fullName,
      fatherName: p.fatherName,
      phoneMasked: maskedPhone,
      age: p.age,
      village: p.village,
      role: p.role,
      battingStyle: p.battingStyle,
      bowlingStyle: p.bowlingStyle,
      jerseySize: p.jerseySize,
      jerseyNumber: p.jerseyNumber,
      fee: Number(p.fee || cfg().registrationFee || 50),
      paymentMode: p.paymentMode || "UPI",
      utr: p.utr,
      photoData: p.photoData || p.photoUrl || "",
      status: p.status || "PENDING",
      adminNote: p.adminNote || "",
      createdAt: p.createdAt,
      updatedAt: p.updatedAt
    };
  }

  async function detectMode() {
    if (resolvedMode) return resolvedMode;
    const pref = (cfg().backendMode || "auto").toLowerCase();

    if (pref === "whatsapp_manual") {
      resolvedMode = "whatsapp_manual";
      return resolvedMode;
    }
    if (pref === "google_sheets" && hasValidScriptUrl()) {
      resolvedMode = "google_sheets";
      return resolvedMode;
    }
    if (pref === "local_api") {
      resolvedMode = "local_api";
      return resolvedMode;
    }
    if (pref === "demo") {
      resolvedMode = "demo";
      return resolvedMode;
    }

    if (hasValidScriptUrl()) {
      resolvedMode = "google_sheets";
      return resolvedMode;
    }

    if (location.protocol === "http:" || location.protocol === "https:") {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (res.ok) {
          const j = await res.json();
          if (j && j.ok) {
            resolvedMode = "local_api";
            return resolvedMode;
          }
        }
      } catch {
        // Fallback to demo mode
      }
    }

    resolvedMode = "demo";
    return resolvedMode;
  }

  async function callGoogleScript(payload) {
    const url = cfg().googleScriptUrl.trim();
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error("Google Sheets response invalid. Please check Web App deployment.");
    }
    if (!json.ok) {
      throw new Error(json.error || "Request failed");
    }
    return json;
  }

  async function callLocalApi(path, method, body, adminPin) {
    const headers = { "Content-Type": "application/json" };
    if (adminPin) headers["X-Admin-Pin"] = adminPin;
    const res = await fetch(path, {
      method: method || "GET",
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    const json = await res.json().catch(() => ({ ok: false, error: "Server error" }));
    if (!res.ok || !json.ok) {
      throw new Error(json.error || "Request failed");
    }
    return json;
  }

  const store = {
    async getMode() {
      return detectMode();
    },

    async getPublicStats() {
      const mode = await detectMode();
      if (mode === "whatsapp_manual") {
        return { mode, stats: null };
      }
      if (mode === "google_sheets") {
        const data = await callGoogleScript({ action: "public_stats" });
        return { mode, stats: data.stats };
      }
      if (mode === "local_api") {
        const data = await callLocalApi("/api/stats", "GET");
        return { mode, stats: data.stats };
      }
      return { mode, stats: computeStats(loadDemoPlayers()) };
    },

    async register(player) {
      const mode = await detectMode();
      const payload = {
        ...player,
        phone: String(player.phone || "").replace(/\D/g, ""),
        utr: String(player.utr || "").trim().toUpperCase(),
        fee: Number(cfg().registrationFee || 50)
      };

      if (mode === "whatsapp_manual") {
        const list = loadManualPlayers();
        if (list.some((p) => p.phone === payload.phone)) {
          throw new Error("Is phone se ye mobile number pehle hi submit ho chuka hai. Niche 'My Registration Pass' mein dekhein.");
        }
        const now = new Date().toISOString();
        const org = (cfg().organizers && cfg().organizers[0]) || {};
        const record = {
          ...payload,
          regId: makeManualRegId(payload.phone),
          status: "PENDING",
          adminNote: `Final confirmation ke liye screenshot & details WhatsApp par ${org.name || "Organizer"} (${org.phone || ""}) ko bhejein.`,
          paymentMode: "UPI",
          createdAt: now,
          updatedAt: now
        };
        list.push(record);
        saveManualPlayers(list);
        return { mode, player: record };
      }

      if (mode === "google_sheets") {
        const data = await callGoogleScript({ action: "register", player: payload });
        return { mode, player: data.player };
      }
      if (mode === "local_api") {
        const data = await callLocalApi("/api/register", "POST", payload);
        return { mode, player: data.player };
      }

      const list = loadDemoPlayers();
      if (list.some((p) => p.phone === payload.phone && p.status !== "REJECTED")) {
        throw new Error("Ye mobile number pehle se registered hai. 'Check Status' me apna ID dekhein.");
      }
      if (payload.utr && list.some((p) => p.utr === payload.utr && p.status !== "REJECTED")) {
        throw new Error("Ye UTR / Transaction ID pehle se use ho chuka hai.");
      }
      const now = new Date().toISOString();
      const record = {
        ...payload,
        regId: nextRegId(list),
        status: "PENDING",
        adminNote: "",
        paymentMode: payload.paymentMode || "UPI",
        createdAt: now,
        updatedAt: now
      };
      list.push(record);
      saveDemoPlayers(list);
      return { mode, player: sanitizePublicRecord(record) };
    },

    async lookup(query) {
      const q = String(query || "").trim().toUpperCase();
      if (!q) throw new Error("Mobile number ya Registration ID daalein.");
      const mode = await detectMode();

      if (mode === "whatsapp_manual") {
        const list = loadManualPlayers();
        const digits = q.replace(/\D/g, "");
        const found = list.find(
          (p) =>
            String(p.regId).toUpperCase() === q ||
            (digits.length === 10 && String(p.phone) === digits)
        );
        if (!found) {
          const org = (cfg().organizers && cfg().organizers[0]) || {};
          throw new Error(`Is device par ye entry nahi mili. Apna verification status janne ke liye ${org.name || "Organizer"} (${org.phone || ""}) ko WhatsApp karein.`);
        }
        return { mode, player: found };
      }

      if (mode === "google_sheets") {
        const data = await callGoogleScript({ action: "lookup", query: q });
        return { mode, player: data.player };
      }
      if (mode === "local_api") {
        const data = await callLocalApi("/api/lookup?q=" + encodeURIComponent(q), "GET");
        return { mode, player: data.player };
      }

      const list = loadDemoPlayers();
      const digits = q.replace(/\D/g, "");
      const found = list.find(
        (p) =>
          String(p.regId).toUpperCase() === q ||
          (digits.length === 10 && String(p.phone) === digits)
      );
      if (!found) {
        throw new Error("Is Mobile Number ya Registration ID se koi entry nahi mili.");
      }
      return { mode, player: sanitizePublicRecord(found) };
    },

    async adminList(pin) {
      const mode = await detectMode();
      if (mode === "whatsapp_manual") {
        throw new Error("Manual WhatsApp mode chal raha hai — saari player entries seedha aapke WhatsApp par aati hain. (Admin Panel sirf Google Sheets mode me chalta hai.)");
      }
      if (mode === "google_sheets") {
        const data = await callGoogleScript({ action: "admin_list", pin });
        return { mode, players: data.players || [], stats: data.stats || computeStats(data.players || []) };
      }
      if (mode === "local_api") {
        const data = await callLocalApi("/api/admin/players", "GET", null, pin);
        return { mode, players: data.players || [], stats: data.stats || computeStats(data.players || []) };
      }
      if (pin !== (cfg().demoAdminPin || "bpl2027")) {
        throw new Error("Galat Admin PIN! Demo mode PIN: " + (cfg().demoAdminPin || "bpl2027"));
      }
      const list = loadDemoPlayers();
      return { mode, players: list, stats: computeStats(list) };
    },

    async adminUpdateStatus(pin, regId, status, adminNote) {
      const mode = await detectMode();
      if (mode === "google_sheets") {
        const data = await callGoogleScript({
          action: "admin_update_status",
          pin,
          regId,
          status,
          adminNote: adminNote || ""
        });
        return { mode, player: data.player };
      }
      if (mode === "local_api") {
        const data = await callLocalApi(
          "/api/admin/players/" + encodeURIComponent(regId),
          "PATCH",
          { status, adminNote: adminNote || "" },
          pin
        );
        return { mode, player: data.player };
      }
      if (pin !== (cfg().demoAdminPin || "bpl2027")) throw new Error("Unauthorized");
      const list = loadDemoPlayers();
      const idx = list.findIndex((p) => p.regId === regId);
      if (idx === -1) throw new Error("Player not found");
      list[idx].status = status;
      list[idx].adminNote = adminNote || "";
      list[idx].updatedAt = new Date().toISOString();
      saveDemoPlayers(list);
      return { mode, player: list[idx] };
    },

    async adminDelete(pin, regId) {
      const mode = await detectMode();
      if (mode === "google_sheets") {
        await callGoogleScript({ action: "admin_delete", pin, regId });
        return { mode };
      }
      if (mode === "local_api") {
        await callLocalApi("/api/admin/players/" + encodeURIComponent(regId), "DELETE", null, pin);
        return { mode };
      }
      if (pin !== (cfg().demoAdminPin || "bpl2027")) throw new Error("Unauthorized");
      const list = loadDemoPlayers().filter((p) => p.regId !== regId);
      saveDemoPlayers(list);
      return { mode };
    },

    async adminAddManual(pin, player) {
      const mode = await detectMode();
      const payload = {
        ...player,
        phone: String(player.phone || "").replace(/\D/g, ""),
        utr: String(player.utr || "CASH").trim().toUpperCase(),
        paymentMode: player.paymentMode || "CASH",
        status: player.status || "VERIFIED",
        fee: Number(cfg().registrationFee || 50)
      };

      if (mode === "google_sheets") {
        const data = await callGoogleScript({ action: "admin_add_manual", pin, player: payload });
        return { mode, player: data.player };
      }
      if (mode === "local_api") {
        const data = await callLocalApi("/api/admin/players", "POST", payload, pin);
        return { mode, player: data.player };
      }
      if (pin !== (cfg().demoAdminPin || "bpl2027")) throw new Error("Unauthorized");
      const list = loadDemoPlayers();
      if (list.some((p) => p.phone === payload.phone && p.status !== "REJECTED")) {
        throw new Error("Ye mobile number pehle se registered hai.");
      }
      const now = new Date().toISOString();
      const record = { ...payload, regId: nextRegId(list), createdAt: now, updatedAt: now };
      list.push(record);
      saveDemoPlayers(list);
      return { mode, player: record };
    }
  };

  global.BPL_STORE = store;
})(window);
