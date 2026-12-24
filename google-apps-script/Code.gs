/**
 * =====================================================================
 * Baliajodi Premier League (BPL) — Season 3 (2027)
 * FREE FOREVER Backend using Google Sheets + Google Drive
 * =====================================================================
 *
 * SETUP (5 Minutes, 100% Free):
 * 1. Google Sheets (sheets.google.com) par ek naya blank spreadsheet banayein.
 *    Naam rakhein: "BPL Season 3 - 2027 Registrations"
 * 2. Menu me jayein: Extensions -> Apps Script
 * 3. Purana code hata kar ye poora code paste karein.
 * 4. Niche ADMIN_PIN apna secret password/PIN badlein (e.g. "BPL2027@Secure").
 * 5. Save (Ctrl+S) -> Deploy -> New deployment -> Type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 6. Deploy karein, permission Allow karein, aur jo URL mile (/exec)
 *    usse apne project ki file `assets/js/config.js` ke `googleScriptUrl` me paste karein!
 */

const SHEET_NAME = "Players";
const ADMIN_PIN = "bpl2027"; // <-- IMPORTANT: Live karne se pehle ye PIN zaroor badlein!
const REGISTRATION_FEE = 50;
const MAX_PLAYERS = 120;     // 0 = unlimited
const UPLOAD_FOLDER_NAME = "BPL_Season3_2027_Uploads";

const HEADERS = [
  "regId", "fullName", "fatherName", "phone", "age", "village",
  "role", "battingStyle", "bowlingStyle", "jerseySize", "jerseyNumber",
  "fee", "paymentMode", "utr", "photoData", "screenshotData",
  "status", "adminNote", "createdAt", "updatedAt"
];

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#0b241e").setFontColor("#ffd166");
    sh.setFrozenRows(1);
  }
  return sh;
}

function readAllRows(sh) {
  const lastRow = sh.getLastRow();
  if (lastRow <= 1) return [];
  const values = sh.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  return values.map((row, idx) => {
    const obj = { _row: idx + 2 };
    HEADERS.forEach((h, i) => {
      obj[h] = row[i] instanceof Date ? row[i].toISOString() : String(row[i] ?? "");
    });
    obj.fee = Number(obj.fee || REGISTRATION_FEE);
    obj.age = Number(obj.age || 0);
    return obj;
  });
}

function computeStats(rows) {
  const total = rows.length;
  const verified = rows.filter((p) => p.status === "VERIFIED").length;
  const pending = rows.filter((p) => p.status === "PENDING").length;
  const rejected = rows.filter((p) => p.status === "REJECTED").length;
  return {
    total,
    verified,
    pending,
    rejected,
    slotsLeft: MAX_PLAYERS > 0 ? Math.max(0, MAX_PLAYERS - (verified + pending)) : null,
    verifiedAmount: verified * REGISTRATION_FEE,
    pendingAmount: pending * REGISTRATION_FEE,
    totalFeeExpected: (verified + pending) * REGISTRATION_FEE
  };
}

function publicView(p) {
  const phoneStr = String(p.phone || "");
  return {
    regId: p.regId,
    fullName: p.fullName,
    fatherName: p.fatherName,
    phoneMasked: phoneStr ? "XXXXXX" + phoneStr.slice(-4) : "",
    age: p.age,
    village: p.village,
    role: p.role,
    battingStyle: p.battingStyle,
    bowlingStyle: p.bowlingStyle,
    jerseySize: p.jerseySize,
    jerseyNumber: p.jerseyNumber,
    fee: p.fee || REGISTRATION_FEE,
    paymentMode: p.paymentMode || "UPI",
    utr: p.utr,
    photoData: p.photoData || "",
    status: p.status || "PENDING",
    adminNote: p.adminNote || "",
    createdAt: p.createdAt,
    updatedAt: p.updatedAt
  };
}

function saveDataUrlToDrive(dataUrl, filename) {
  if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
    return "";
  }
  try {
    const parts = dataUrl.split(",");
    const mimeMatch = parts[0].match(/data:(image\/[a-zA-Z0-9+.-]+);base64/);
    if (!mimeMatch) return "";
    const mime = mimeMatch[1];
    const bytes = Utilities.base64Decode(parts[1]);
    const blob = Utilities.newBlob(bytes, mime, filename);

    const folders = DriveApp.getFoldersByName(UPLOAD_FOLDER_NAME);
    const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(UPLOAD_FOLDER_NAME);
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return "https://drive.google.com/uc?export=view&id=" + file.getId();
  } catch (err) {
    return "";
  }
}

function nextRegId(rows) {
  let maxNum = 0;
  rows.forEach((p) => {
    const m = String(p.regId || "").match(/(\d+)$/);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  });
  return "BPL27-" + String(maxNum + 1).padStart(3, "0");
}

function checkPin(pin) {
  return String(pin || "") === String(ADMIN_PIN);
}

function doGet() {
  const sh = getSheet();
  const rows = readAllRows(sh);
  return jsonOut({ ok: true, service: "BPL Season 3 (2027) API", stats: computeStats(rows) });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse((e.postData && e.postData.contents) || "{}");
    const action = body.action || "";
    const sh = getSheet();

    if (action === "public_stats") {
      return jsonOut({ ok: true, stats: computeStats(readAllRows(sh)) });
    }

    if (action === "lookup") {
      const q = String(body.query || "").trim().toUpperCase();
      const digits = q.replace(/\D/g, "");
      const rows = readAllRows(sh);
      const found = rows.find((p) =>
        String(p.regId).toUpperCase() === q ||
        (digits.length === 10 && String(p.phone).replace(/\D/g, "") === digits)
      );
      if (!found) return jsonOut({ ok: false, error: "Is Mobile Number ya Registration ID se koi entry nahi mili." });
      return jsonOut({ ok: true, player: publicView(found) });
    }

    if (action === "register") {
      lock.waitLock(15000);
      const p = body.player || {};
      const phone = String(p.phone || "").replace(/\D/g, "");
      const utr = String(p.utr || "").trim().toUpperCase();
      if (!/^[6-9]\d{9}$/.test(phone)) return jsonOut({ ok: false, error: "Valid 10-digit mobile number daalein." });
      if (!utr || utr.length < 8) return jsonOut({ ok: false, error: "Valid UTR / Transaction Ref No. daalein." });

      const rows = readAllRows(sh);
      if (MAX_PLAYERS > 0) {
        const activeCount = rows.filter((r) => r.status !== "REJECTED").length;
        if (activeCount >= MAX_PLAYERS) {
          return jsonOut({ ok: false, error: "Registration full ho chuka hai. Committee se sampark karein." });
        }
      }
      if (rows.some((r) => String(r.phone).replace(/\D/g, "") === phone && r.status !== "REJECTED")) {
        return jsonOut({ ok: false, error: "Ye mobile number pehle se registered hai." });
      }
      if (rows.some((r) => String(r.utr).toUpperCase() === utr && r.status !== "REJECTED")) {
        return jsonOut({ ok: false, error: "Ye UTR / Transaction ID pehle se use ho chuka hai." });
      }

      const regId = nextRegId(rows);
      const now = new Date().toISOString();
      const photoUrl = saveDataUrlToDrive(p.photoData, regId + "_photo.jpg");
      const shotUrl = saveDataUrlToDrive(p.screenshotData, regId + "_receipt.jpg");

      const rec = {
        regId,
        fullName: String(p.fullName || "").trim(),
        fatherName: String(p.fatherName || "").trim(),
        phone,
        age: Number(p.age || 0),
        village: String(p.village || "").trim(),
        role: String(p.role || "All-Rounder"),
        battingStyle: String(p.battingStyle || "Right-Hand Bat"),
        bowlingStyle: String(p.bowlingStyle || "Right-Arm Medium"),
        jerseySize: String(p.jerseySize || "L"),
        jerseyNumber: String(p.jerseyNumber || ""),
        fee: REGISTRATION_FEE,
        paymentMode: "UPI",
        utr,
        photoData: photoUrl,
        screenshotData: shotUrl,
        status: "PENDING",
        adminNote: "",
        createdAt: now,
        updatedAt: now
      };

      sh.appendRow(HEADERS.map((h) => rec[h]));
      return jsonOut({ ok: true, player: publicView(rec) });
    }

    // === Admin Actions (PIN Protected) ===
    if (!checkPin(body.pin)) {
      return jsonOut({ ok: false, error: "Galat Admin PIN!" });
    }

    if (action === "admin_list") {
      const rows = readAllRows(sh).map(({ _row, ...rest }) => rest);
      return jsonOut({ ok: true, players: rows, stats: computeStats(rows) });
    }

    if (action === "admin_update_status") {
      lock.waitLock(15000);
      const rows = readAllRows(sh);
      const target = rows.find((r) => r.regId === body.regId);
      if (!target) return jsonOut({ ok: false, error: "Player not found." });
      const status = String(body.status || "PENDING").toUpperCase();
      if (!["PENDING", "VERIFIED", "REJECTED"].includes(status)) {
        return jsonOut({ ok: false, error: "Invalid status." });
      }
      const note = String(body.adminNote || "");
      const now = new Date().toISOString();
      sh.getRange(target._row, HEADERS.indexOf("status") + 1).setValue(status);
      sh.getRange(target._row, HEADERS.indexOf("adminNote") + 1).setValue(note);
      sh.getRange(target._row, HEADERS.indexOf("updatedAt") + 1).setValue(now);
      target.status = status;
      target.adminNote = note;
      target.updatedAt = now;
      delete target._row;
      return jsonOut({ ok: true, player: target });
    }

    if (action === "admin_delete") {
      lock.waitLock(15000);
      const rows = readAllRows(sh);
      const target = rows.find((r) => r.regId === body.regId);
      if (!target) return jsonOut({ ok: false, error: "Player not found." });
      sh.deleteRow(target._row);
      return jsonOut({ ok: true });
    }

    if (action === "admin_add_manual") {
      lock.waitLock(15000);
      const p = body.player || {};
      const phone = String(p.phone || "").replace(/\D/g, "");
      if (!/^[6-9]\d{9}$/.test(phone)) return jsonOut({ ok: false, error: "Valid 10-digit mobile number daalein." });
      const rows = readAllRows(sh);
      if (rows.some((r) => String(r.phone).replace(/\D/g, "") === phone && r.status !== "REJECTED")) {
        return jsonOut({ ok: false, error: "Ye mobile number pehle se registered hai." });
      }
      const regId = nextRegId(rows);
      const now = new Date().toISOString();
      const rec = {
        regId,
        fullName: String(p.fullName || "").trim(),
        fatherName: String(p.fatherName || "").trim(),
        phone,
        age: Number(p.age || 22),
        village: String(p.village || "Baliajodi, Kendrapada"),
        role: String(p.role || "All-Rounder"),
        battingStyle: String(p.battingStyle || "Right-Hand Bat"),
        bowlingStyle: String(p.bowlingStyle || "Right-Arm Medium"),
        jerseySize: String(p.jerseySize || "L"),
        jerseyNumber: String(p.jerseyNumber || ""),
        fee: REGISTRATION_FEE,
        paymentMode: String(p.paymentMode || "CASH"),
        utr: String(p.utr || "CASH-GROUND").toUpperCase(),
        photoData: "",
        screenshotData: "",
        status: String(p.status || "VERIFIED"),
        adminNote: String(p.adminNote || "Offline Cash Received"),
        createdAt: now,
        updatedAt: now
      };
      sh.appendRow(HEADERS.map((h) => rec[h]));
      return jsonOut({ ok: true, player: rec });
    }

    return jsonOut({ ok: false, error: "Unknown action: " + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}
