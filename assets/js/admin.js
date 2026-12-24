/**
 * Baliajodi Premier League (BPL) — Season 3 (2027)
 * Organizer Admin Dashboard Logic
 */
(function () {
  "use strict";

  const cfg = window.BPL_CONFIG || {};
  const PIN_SESSION_KEY = "bpl_s3_admin_pin";

  let currentPin = sessionStorage.getItem(PIN_SESSION_KEY) || "";
  let allPlayers = [];

  const $ = (id) => document.getElementById(id);

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function initials(name) {
    return String(name || "P")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0] || "")
      .join("")
      .toUpperCase();
  }

  function fmtDate(iso) {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" });
    } catch {
      return String(iso).slice(0, 10);
    }
  }

  function updateKpis(stats) {
    $("kpiTotal").textContent = stats.total;
    $("kpiVerified").textContent = stats.verified;
    $("kpiPending").textContent = stats.pending;
    $("kpiRejected").textContent = stats.rejected;
    $("kpiVerifiedFee").textContent = `₹${stats.verifiedAmount}`;
    $("kpiPendingFee").textContent = `₹${stats.pendingAmount}`;
  }

  function filteredPlayers() {
    const q = $("searchInput").value.trim().toLowerCase();
    const st = $("statusFilter").value;
    const role = $("roleFilter").value;

    return allPlayers.filter((p) => {
      if (st !== "ALL" && p.status !== st) return false;
      if (role !== "ALL" && p.role !== role) return false;
      if (!q) return true;
      const hay = [p.regId, p.fullName, p.fatherName, p.phone, p.village, p.utr, p.role].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }

  function notifyPlayerWhatsApp(p) {
    const cleanPhone = String(p.phone || "").replace(/\D/g, "");
    const target = cleanPhone.length === 10 ? "91" + cleanPhone : cleanPhone;
    let msg = "";
    if (p.status === "VERIFIED") {
      msg = `Namaskar ${p.fullName}! Baliajodi Premier League (BPL) Season 3 (2027) mein aapka registration (${p.regId}) aur ₹${p.fee || 50} payment VERIFIED ho gaya hai. Best of luck!`;
    } else if (p.status === "REJECTED") {
      msg = `Namaskar ${p.fullName}, BPL Season 3 (${p.regId}) payment verify nahi ho paya.${p.adminNote ? " Reason: " + p.adminNote : ""} Kripya committee se sampark karein.`;
    } else {
      msg = `Namaskar ${p.fullName}, BPL Season 3 (${p.regId}) aapka registration review mein hai. Dhanyawad!`;
    }
    window.open(`https://wa.me/${target}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  }

  function renderTable() {
    const list = filteredPlayers();
    const tbody = $("playersTbody");

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--text-muted);">Koi player record match nahi hua.</td></tr>`;
      return;
    }

    tbody.innerHTML = list
      .map((p) => {
        const avatar = p.photoData
          ? `<img class="thumb" src="${esc(p.photoData)}" alt="${esc(p.fullName)}" />`
          : `<span class="thumb">${esc(initials(p.fullName))}</span>`;

        const receiptBtn = p.screenshotData
          ? `<button type="button" class="btn btn-outline btn-sm" data-act="shot" data-id="${esc(p.regId)}" style="min-height:28px;padding:0.2rem 0.5rem;font-size:0.75rem;margin-top:0.25rem;">View Receipt</button>`
          : "";

        return `
          <tr>
            <td>
              <strong>${esc(p.regId)}</strong><br />
              <small style="color:var(--text-muted);">${esc(fmtDate(p.createdAt))}</small>
            </td>
            <td>
              <div class="player-cell">
                ${avatar}
                <div>
                  <strong>${esc(p.fullName)}</strong><br />
                  <small style="color:var(--text-muted);">S/O ${esc(p.fatherName)} • ${esc(p.age)} yrs</small>
                </div>
              </div>
            </td>
            <td>
              <strong>${esc(p.phone)}</strong><br />
              <small style="color:var(--text-muted);">${esc(p.village)}</small>
            </td>
            <td>
              <strong>${esc(p.role)}</strong><br />
              <small style="color:var(--text-muted);">${esc(p.battingStyle || "-")} • Size ${esc(p.jerseySize)}${p.jerseyNumber ? " (#" + esc(p.jerseyNumber) + ")" : ""}</small>
            </td>
            <td>
              <strong>₹${esc(p.fee || cfg.registrationFee || 50)}</strong> <small>(${esc(p.paymentMode || "UPI")})</small><br />
              <code style="font-size:0.8rem;">${esc(p.utr || "-")}</code><br />
              ${receiptBtn}
            </td>
            <td>
              <span class="status-badge status-${esc(p.status)}">${esc(p.status)}</span>
              ${p.adminNote ? `<br /><small style="color:var(--text-muted);">${esc(p.adminNote)}</small>` : ""}
            </td>
            <td class="no-print">
              <div class="row-actions">
                ${p.status !== "VERIFIED" ? `<button type="button" class="btn btn-green btn-sm" data-act="verify" data-id="${esc(p.regId)}">Verify</button>` : ""}
                ${p.status !== "REJECTED" ? `<button type="button" class="btn btn-danger btn-sm" data-act="reject" data-id="${esc(p.regId)}">Reject</button>` : ""}
                ${p.status !== "PENDING" ? `<button type="button" class="btn btn-outline btn-sm" data-act="pending" data-id="${esc(p.regId)}">Pending</button>` : ""}
                <button type="button" class="btn btn-wa btn-sm" data-act="wa" data-id="${esc(p.regId)}">WA</button>
                <button type="button" class="btn btn-outline btn-sm" data-act="pass" data-id="${esc(p.regId)}">Pass</button>
                <button type="button" class="btn btn-outline btn-sm" data-act="del" data-id="${esc(p.regId)}" title="Delete">🗑</button>
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  function exportCsv() {
    const list = filteredPlayers();
    const headers = [
      "Reg ID", "Full Name", "Father Name", "Mobile", "Age", "Village",
      "Role", "Batting Style", "Bowling Style", "Jersey Size", "Jersey Number",
      "Fee (INR)", "Payment Mode", "UTR", "Status", "Admin Note", "Registered At"
    ];
    const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [headers.map(csvCell).join(",")];
    for (const p of list) {
      rows.push([
        p.regId, p.fullName, p.fatherName, p.phone, p.age, p.village,
        p.role, p.battingStyle, p.bowlingStyle, p.jerseySize, p.jerseyNumber,
        p.fee || cfg.registrationFee || 50, p.paymentMode || "UPI", p.utr, p.status, p.adminNote, p.createdAt
      ].map(csvCell).join(","));
    }
    const blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BPL-Season3-2027-Players-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("CSV downloaded — Excel mein khol sakte hain!");
  }

  async function loadDashboard() {
    const { mode, players, stats } = await window.BPL_STORE.adminList(currentPin);
    allPlayers = players.slice().reverse();
    updateKpis(stats);
    renderTable();
    $("loginSection").classList.add("hidden");
    $("dashboardSection").classList.remove("hidden");
    $("adminTopActions").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");
    $("adminSub").textContent = `Mode: ${mode === "google_sheets" ? "Google Sheets (Live)" : mode === "local_api" ? "Local Server (JSON)" : "Browser Demo"} • Season 3 (2027)`;
  }

  async function detectBanner() {
    const mode = await window.BPL_STORE.getMode();
    const box = $("adminModeNotice");
    const txt = $("adminModeNoticeText");
    if (mode === "whatsapp_manual") {
      box.className = "banner banner-warn";
      box.querySelector("strong").textContent = "Manual WhatsApp Mode Active";
      txt.innerHTML = `Abhi saari registrations seedha <b>${esc(((cfg.organizers && cfg.organizers[0]) || {}).name || "Organizer")} (${esc(((cfg.organizers && cfg.organizers[0]) || {}).phone || "")})</b> ke WhatsApp par aa rahi hain. Online Admin Panel use karne ke liye future mein Google Sheets connect kar sakte hain.`;
      $("loginForm").classList.add("hidden");
    } else if (mode === "google_sheets") {
      box.querySelector("strong").textContent = "Live Mode: Google Sheets Connected";
      txt.textContent = "Apna Apps Script ADMIN_PIN daalein.";
    } else if (mode === "local_api") {
      box.querySelector("strong").textContent = "Local Server Mode (server.py)";
      txt.innerHTML = `Default test PIN: <code>${esc(cfg.demoAdminPin || "bpl2027")}</code>`;
    } else {
      box.querySelector("strong").textContent = "Demo Preview Mode";
      txt.innerHTML = `Testing PIN: <code>${esc(cfg.demoAdminPin || "bpl2027")}</code> (browser localStorage)`;
    }
  }

  function bindEvents() {
    $("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("loginError").classList.add("hidden");
      const pin = $("pinInput").value.trim();
      const btn = $("loginBtn");
      btn.disabled = true;
      btn.textContent = "Checking...";
      try {
        currentPin = pin;
        await loadDashboard();
        sessionStorage.setItem(PIN_SESSION_KEY, pin);
      } catch (err) {
        currentPin = "";
        $("loginError").textContent = err.message || "Invalid PIN";
        $("loginError").classList.remove("hidden");
      } finally {
        btn.disabled = false;
        btn.textContent = "Open Dashboard";
      }
    });

    $("logoutBtn").addEventListener("click", () => {
      sessionStorage.removeItem(PIN_SESSION_KEY);
      currentPin = "";
      allPlayers = [];
      $("dashboardSection").classList.add("hidden");
      $("adminTopActions").classList.add("hidden");
      $("logoutBtn").classList.add("hidden");
      $("loginSection").classList.remove("hidden");
      $("pinInput").value = "";
    });

    ["searchInput", "statusFilter", "roleFilter"].forEach((id) => {
      $(id).addEventListener("input", renderTable);
      $(id).addEventListener("change", renderTable);
    });

    $("refreshBtn").addEventListener("click", async () => {
      try {
        await loadDashboard();
        showToast("List refreshed!");
      } catch (err) {
        showToast(err.message);
      }
    });

    $("exportCsvBtn").addEventListener("click", exportCsv);

    // Table actions (event delegation)
    $("playersTbody").addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      const id = btn.dataset.id;
      const player = allPlayers.find((p) => p.regId === id);
      if (!player) return;

      if (act === "shot") {
        $("imgModalTitle").textContent = `Receipt • ${player.regId} (${player.fullName})`;
        $("imgModalEl").src = player.screenshotData;
        $("imgModalMeta").textContent = `UTR: ${player.utr || "-"} • Fee: ₹${player.fee || 50}`;
        $("imgModal").classList.remove("hidden");
        return;
      }
      if (act === "wa") {
        notifyPlayerWhatsApp(player);
        return;
      }
      if (act === "pass") {
        window.BPL_PASS.downloadPlayerPass(player);
        showToast("Player Pass downloading...");
        return;
      }

      try {
        if (act === "verify") {
          const note = prompt(`Verify ₹${player.fee || 50} payment for ${player.fullName}? (Optional note)`, "UPI Verified") ;
          if (note === null) return;
          await window.BPL_STORE.adminUpdateStatus(currentPin, id, "VERIFIED", note);
          showToast(`${id} VERIFIED!`);
          await loadDashboard();
        } else if (act === "reject") {
          const reason = prompt(`Reject ${player.fullName} (${id})? Enter reason:`, "UTR not received in bank");
          if (reason === null) return;
          await window.BPL_STORE.adminUpdateStatus(currentPin, id, "REJECTED", reason);
          showToast(`${id} marked REJECTED.`);
          await loadDashboard();
        } else if (act === "pending") {
          await window.BPL_STORE.adminUpdateStatus(currentPin, id, "PENDING", "");
          showToast(`${id} reset to PENDING.`);
          await loadDashboard();
        } else if (act === "del") {
          if (!confirm(`Delete ${player.fullName} (${id}) permanently?`)) return;
          await window.BPL_STORE.adminDelete(currentPin, id);
          showToast(`${id} deleted.`);
          await loadDashboard();
        }
      } catch (err) {
        showToast(err.message || "Action failed");
      }
    });

    // Modals
    $("closeImgModal").addEventListener("click", () => $("imgModal").classList.add("hidden"));
    $("imgModal").addEventListener("click", (e) => {
      if (e.target === $("imgModal")) $("imgModal").classList.add("hidden");
    });

    $("addManualBtn").addEventListener("click", () => $("manualModal").classList.remove("hidden"));
    $("closeManualModal").addEventListener("click", () => $("manualModal").classList.add("hidden"));
    $("cancelManualBtn").addEventListener("click", () => $("manualModal").classList.add("hidden"));

    $("manualForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("manualError").classList.add("hidden");
      const fd = new FormData(e.target);
      const data = Object.fromEntries(fd.entries());
      data.phone = String(data.phone || "").replace(/\D/g, "");
      if (!/^[6-9]\d{9}$/.test(data.phone)) {
        $("manualError").textContent = "Valid 10-digit mobile number daalein.";
        $("manualError").classList.remove("hidden");
        return;
      }
      data.age = parseInt(data.age, 10) || 22;
      data.battingStyle = "Right-Hand Bat";
      data.bowlingStyle = "Right-Arm Medium";
      data.status = "VERIFIED";
      data.adminNote = data.paymentMode === "CASH" ? "Offline Cash Received" : "UPI Verified";

      const btn = $("saveManualBtn");
      btn.disabled = true;
      try {
        await window.BPL_STORE.adminAddManual(currentPin, data);
        $("manualModal").classList.add("hidden");
        e.target.reset();
        e.target.querySelector('[name="village"]').value = "Baliajodi, Kendrapada";
        e.target.querySelector('[name="utr"]').value = "CASH-GROUND";
        showToast("Offline player added & verified!");
        await loadDashboard();
      } catch (err) {
        $("manualError").textContent = err.message || "Save failed";
        $("manualError").classList.remove("hidden");
      } finally {
        btn.disabled = false;
      }
    });
  }

  detectBanner();
  bindEvents();
  if (currentPin) {
    loadDashboard().catch(() => {
      sessionStorage.removeItem(PIN_SESSION_KEY);
      currentPin = "";
    });
  }
})();
