/**
 * Baliajodi Premier League (BPL) — Season 3 (2027)
 * Registration Portal Logic
 */
(function () {
  "use strict";

  const cfg = window.BPL_CONFIG || {};
  const fee = Number(cfg.registrationFee || 50);

  let draftPlayer = null;
  let photoDataUrl = "";
  let screenshotDataUrl = "";
  let latestRegisteredPlayer = null;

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

  function compressImage(file, maxSide, quality) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        return reject(new Error("Please select a valid image file (JPG/PNG)."));
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read image."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image file."));
        img.onload = () => {
          let { width, height } = img;
          const scale = Math.min(1, maxSide / Math.max(width, height));
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function setStep(step) {
    const s1 = $("playerForm");
    const s2 = $("paymentStep");
    const s3 = $("successStep");
    s1.classList.toggle("hidden", step !== 1);
    s2.classList.toggle("hidden", step !== 2);
    s3.classList.toggle("hidden", step !== 3);

    [1, 2, 3].forEach((n) => {
      const el = $("stepInd" + n);
      el.classList.toggle("active", n === step);
      el.classList.toggle("done", n < step);
    });
  }

  function clearErrors(scope) {
    scope.querySelectorAll(".field-error").forEach((el) => (el.textContent = ""));
    scope.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
  }

  function setFieldError(name, msg) {
    const err = document.querySelector(`[data-err="${name}"]`);
    const inp = $(name);
    if (err) err.textContent = msg;
    if (inp) inp.classList.add("invalid");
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

  function statusLabel(st) {
    if (st === "VERIFIED") return "✓ Verified";
    if (st === "REJECTED") return "✕ Rejected";
    return "⏳ Pending Check";
  }

  function renderPassCard(player) {
    const st = player.status || "PENDING";
    const photoHtml = player.photoData
      ? `<img src="${esc(player.photoData)}" alt="${esc(player.fullName)}" />`
      : esc(initials(player.fullName));
    const jerseyTxt = `${player.jerseySize || "L"}${player.jerseyNumber ? " • #" + player.jerseyNumber : ""}`;
    const noteHtml = player.adminNote
      ? `<div class="banner ${st === "REJECTED" ? "banner-err" : st === "VERIFIED" ? "banner-ok" : "banner-info"}" style="max-width:460px; margin:0 auto 1rem;"><div><strong>Committee Note:</strong> ${esc(player.adminNote)}</div></div>`
      : "";

    return `
      <div class="pass-card">
        <div class="pass-head">
          <div class="pass-head-left">
            <img src="assets/images/bpl-crest.svg" alt="BPL" />
            <div>
              <strong>${esc(cfg.leagueName || "Baliajodi Premier League")}</strong>
              <span>${esc(cfg.seasonLabel || "Season 3")} • ${esc(cfg.year || "2027")}</span>
            </div>
          </div>
          <div class="pass-id">${esc(player.regId)}</div>
        </div>

        <div class="pass-body">
          <div class="pass-photo">${photoHtml}</div>
          <div class="pass-info">
            <h3 class="pass-name">${esc(player.fullName)}</h3>
            <p class="pass-sub">S/O ${esc(player.fatherName)} • ${esc(player.village)}</p>
            <div class="pass-tags">
              <span class="pass-tag">${esc(player.role)}</span>
              <span class="pass-tag">${esc(player.battingStyle || "Right-Hand Bat")}</span>
              <span class="pass-tag">Age ${esc(player.age)}</span>
            </div>
          </div>
        </div>

        <div class="pass-grid">
          <div>
            <span>Mobile</span>
            <strong>${esc(player.phone || player.phoneMasked || "-")}</strong>
          </div>
          <div>
            <span>Jersey</span>
            <strong>${esc(jerseyTxt)}</strong>
          </div>
          <div>
            <span>Reg. Fee</span>
            <strong>₹${esc(player.fee || fee)} (${esc(player.paymentMode || "UPI")})</strong>
          </div>
          <div>
            <span>UTR / Ref</span>
            <strong>${esc(player.utr || "-")}</strong>
          </div>
        </div>

        <div class="pass-foot">
          <span style="color:var(--text-light-muted);">Baliajodi, Kendrapada</span>
          <span class="status-badge status-${esc(st)}">${esc(statusLabel(st))}</span>
        </div>
      </div>
      ${noteHtml}
    `;
  }

  function buildUpiUrl(player) {
    const note = `BPL2027 ${player.phone} ${player.fullName}`.slice(0, 40);
    const params = new URLSearchParams({
      pa: cfg.upiId || "6371247306@fam",
      pn: cfg.upiName || "Sagar Swain",
      am: fee.toFixed(2),
      cu: "INR",
      tn: note
    });
    return `upi://pay?${params.toString()}`;
  }

  function renderUpiStep(player) {
    const upiUrl = buildUpiUrl(player);
    $("qrFeeDisplay").textContent = `₹${fee}`;
    $("upiPayeeName").textContent = cfg.upiName || "Sagar Swain";
    $("upiIdText").textContent = cfg.upiId || "6371247306@fam";
    $("upiDeepLink").href = upiUrl;
    $("upiDeepLink").textContent = `Pay ₹${fee} in UPI App (PhonePe / GPay)`;

    // Warn only if placeholder UPI ID is still configured
    const isPlaceholder = !cfg.upiId || cfg.upiId.includes("baliajodibpl@ybl") || cfg.upiId.includes("your-upi");
    $("upiPlaceholderWarn").classList.toggle("hidden", !isPlaceholder);

    const qrBox = $("qrBox");
    if (cfg.customQrImageUrl) {
      qrBox.innerHTML = `<img src="${esc(cfg.customQrImageUrl)}" alt="Organizer UPI QR Code" />`;
    } else if (window.BPL_QR) {
      try {
        qrBox.innerHTML = window.BPL_QR.toSVG(upiUrl, 220, 3);
      } catch (e) {
        qrBox.innerHTML = `<div style="padding:1rem;color:#0b1f1a;font-size:0.84rem;">QR generate failed. Use UPI ID below.</div>`;
      }
    }

    $("playerMiniSummary").innerHTML = `
      <div class="summary-mini-row"><span>Player Name</span><strong>${esc(player.fullName)}</strong></div>
      <div class="summary-mini-row"><span>Mobile</span><strong>${esc(player.phone)}</strong></div>
      <div class="summary-mini-row"><span>Role / Jersey</span><strong>${esc(player.role)} • ${esc(player.jerseySize)}${player.jerseyNumber ? " (#" + esc(player.jerseyNumber) + ")" : ""}</strong></div>
      <div class="summary-mini-row"><span>Village</span><strong>${esc(player.village)}</strong></div>
      <div class="summary-mini-row"><span>Payable Fee</span><strong style="color:var(--green);">₹${fee}</strong></div>
    `;
  }

  function renderRulesAndContacts() {
    const rules = cfg.rules || [];
    $("rulesGrid").innerHTML = rules
      .map(
        (r, i) => `
      <div class="rule-card">
        <div class="rule-idx">${String(i + 1).padStart(2, "0")}</div>
        <div>
          <h3>${esc(r.title)}</h3>
          <p>${esc(r.body)}</p>
        </div>
      </div>`
      )
      .join("");

    const orgs = cfg.organizers || [];
    $("contactGrid").innerHTML = orgs
      .map((o) => {
        const waMsg = encodeURIComponent(`Namaskar! Mujhe BPL Season 3 (2027) registration ke bare mein help chahiye.`);
        return `
        <div class="contact-card">
          <div>
            <strong>${esc(o.name)}</strong>
            <small>${esc(o.role)} • +91 ${esc(o.phone)}</small>
          </div>
          <div class="contact-btns">
            <a class="btn btn-outline btn-sm" href="tel:+91${esc(o.phone)}">Call</a>
            <a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="https://wa.me/${esc(o.whatsapp)}?text=${waMsg}">WhatsApp</a>
          </div>
        </div>`;
      })
      .join("");
  }

  function hydrateConfig() {
    $("heroFee").textContent = `₹${fee}`;
    $("formFeeHeading").textContent = `₹${fee}`;
    $("nextFeeText").textContent = fee;
    $("heroSeason").textContent = `S3 · ${cfg.year || "2027"}`;
    $("heroVenue").textContent = cfg.venue ? cfg.venue.split(",")[0] : "Baliajodi Ground";
    $("crestSeasonTag").textContent = `${cfg.seasonLabel || "Season 3"} • ${cfg.year || "2027"}`;
    $("crestDeadline").textContent = cfg.registrationDeadlineText || "Limited Slots Available";
    $("locationPill").textContent = `${cfg.village || "Baliajodi"} • ${cfg.district || "Kendrapada"} • ${cfg.state || "Odisha"}`;
    $("toPaymentBtn").textContent = `Proceed to ₹${fee} Payment →`;

    if (cfg.registrationOpen === false) {
      $("regStatusPill").className = "pill pill-closed";
      $("regStatusText").textContent = "Registration Closed";
      $("closedBanner").classList.remove("hidden");
      $("playerForm").classList.add("hidden");
    }
  }

  async function refreshStats() {
    try {
      const { mode, stats } = await window.BPL_STORE.getPublicStats();

      if (mode === "whatsapp_manual") {
        // Honest tournament highlights (no fake live counters in manual WhatsApp mode)
        $("statTotal").textContent = `₹${fee}`;
        $("statLbl1").textContent = "Entry Fee";
        $("statVerified").textContent = "UPI";
        $("statLbl2").textContent = "0% Extra Charge";
        $("statPending").textContent = "WhatsApp";
        $("statLbl3").textContent = "Manual Confirm";
        $("statSlots").textContent = cfg.year || "2027";
        $("statLbl4").textContent = cfg.seasonLabel || "Season 3";

        $("modeBanner").classList.add("hidden");
        const navAdmin = $("navAdminLink");
        const footAdmin = $("footerAdminWrap");
        if (navAdmin) navAdmin.classList.add("hidden");
        if (footAdmin) footAdmin.classList.add("hidden");

        const firstOrg = (cfg.organizers && cfg.organizers[0]) || {};
        $("lookupHeading").textContent = "Find My Registration Pass";
        $("lookupSub").innerHTML =
          `Is phone se submit ki gayi entry ka <b>Player Pass</b> yahan se dobara download karein. Final payment verification ke liye <b>${esc(firstOrg.name || "Organizer")} (${esc(firstOrg.phone || "")})</b> ko WhatsApp karein.`;
        $("successBanner").className = "banner banner-warn";
        $("successTitle").textContent = "Last Step! Ab WhatsApp Par Send Karein";
        $("successSubtitle").innerHTML =
          `Niche green <b>Send to Organizer WhatsApp</b> button dabakar apni details &amp; UTR <b>${esc(firstOrg.name || "Organizer")} (${esc(firstOrg.phone || "")})</b> ko bhej dein aur chat mein <b>payment screenshot</b> attach kar dein!`;
        $("shareWaBtn").textContent = `Send on WhatsApp (${firstOrg.name || "Organizer"}) →`;
        return;
      }

      $("statTotal").textContent = stats.total;
      $("statVerified").textContent = stats.verified;
      $("statPending").textContent = stats.pending;
      $("statSlots").textContent = stats.slotsLeft === null ? "Open" : stats.slotsLeft;

      if (mode === "demo") {
        $("modeBanner").classList.remove("hidden");
        $("modeBannerTitle").textContent = "Demo Preview Mode (Browser Storage)";
        $("modeBannerText").innerHTML =
          `Abhi data sirf aapke browser mein save ho raha hai. Live Vercel deploy par <b>100% Free Google Sheets</b> connect karne ke liye <code>README.md</code> dekhein.`;
      } else if (mode === "local_api") {
        $("modeBanner").classList.remove("hidden");
        $("modeBannerTitle").textContent = "Local Test Server Connected (server.py)";
        $("modeBannerText").innerHTML =
          `Registrations abhi local file <code>data/registrations.json</code> mein save ho rahi hain.`;
      } else {
        $("modeBanner").classList.add("hidden");
      }
    } catch {
      $("statTotal").textContent = "—";
      $("statVerified").textContent = "—";
      $("statPending").textContent = "—";
      $("statSlots").textContent = "—";
    }
  }

  function openOrganizerWhatsApp(player) {
    const firstOrg = (cfg.organizers && cfg.organizers[0]) || {};
    const waNumber = firstOrg.whatsapp || "919040047306";
    const text = [
      `🏏 *BPL Season 3 (2027) — Player Registration*`,
      `Reg ID: ${player.regId}`,
      `Name: ${player.fullName}`,
      `Father: ${player.fatherName}`,
      `Mobile: ${player.phone}`,
      `Age: ${player.age}`,
      `Village: ${player.village}`,
      `Role: ${player.role} (${player.battingStyle})`,
      `Jersey: ${player.jerseySize}${player.jerseyNumber ? " (#" + player.jerseyNumber + ")" : ""}`,
      `Fee Paid: ₹${player.fee || fee} (UPI)`,
      `UTR / Ref No.: ${player.utr}`,
      ``,
      `Namaskar ${firstOrg.name || ""}! Maine ₹${player.fee || fee} payment kar diya hai (screenshot attach kar raha hu). Kripya verify kar dijiye. Dhanyawad!`
    ].join("\n");
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  // === Event Wiring ===
  function bindEvents() {
    // Photo upload + compress
    $("photoInput").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) {
        photoDataUrl = "";
        $("photoPreview").textContent = "👤";
        return;
      }
      try {
        photoDataUrl = await compressImage(file, 360, 0.72);
        $("photoPreview").innerHTML = `<img src="${photoDataUrl}" alt="Player preview" />`;
      } catch (err) {
        showToast(err.message);
        e.target.value = "";
      }
    });

    // Payment screenshot upload + compress
    $("screenshotInput").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) {
        screenshotDataUrl = "";
        $("screenshotPreview").textContent = "🧾";
        return;
      }
      try {
        screenshotDataUrl = await compressImage(file, 640, 0.68);
        $("screenshotPreview").innerHTML = `<img src="${screenshotDataUrl}" alt="Receipt preview" />`;
      } catch (err) {
        showToast(err.message);
        e.target.value = "";
      }
    });

    // Numeric clean for phone
    $("phone").addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
    });

    // Step 1 submit -> go to payment
    $("playerForm").addEventListener("submit", (e) => {
      e.preventDefault();
      clearErrors($("playerForm"));

      const fullName = $("fullName").value.trim();
      const fatherName = $("fatherName").value.trim();
      const phone = $("phone").value.replace(/\D/g, "");
      const age = parseInt($("age").value, 10);
      const village = $("village").value.trim();
      const roleEl = document.querySelector('input[name="role"]:checked');
      const role = roleEl ? roleEl.value : "All-Rounder";

      let ok = true;
      if (fullName.length < 3) { setFieldError("fullName", "Apna poora naam daalein (min 3 letters)."); ok = false; }
      if (fatherName.length < 3) { setFieldError("fatherName", "Pita / guardian ka naam daalein."); ok = false; }
      if (!/^[6-9]\d{9}$/.test(phone)) { setFieldError("phone", "Valid 10-digit Indian mobile number daalein."); ok = false; }
      if (!age || age < 12 || age > 60) { setFieldError("age", "Age 12 se 60 ke beech honi chahiye."); ok = false; }
      if (village.length < 3) { setFieldError("village", "Apna gaon / sahi / ward likhein."); ok = false; }

      if (!ok) {
        showToast("Kripya form ke laal fields sahi se bharein.");
        return;
      }

      draftPlayer = {
        fullName,
        fatherName,
        phone,
        age,
        village,
        role,
        battingStyle: $("battingStyle").value,
        bowlingStyle: $("bowlingStyle").value,
        jerseySize: $("jerseySize").value,
        jerseyNumber: $("jerseyNumber").value.replace(/\D/g, "").slice(0, 3),
        photoData: photoDataUrl
      };

      renderUpiStep(draftPlayer);
      setStep(2);
      $("register").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    $("backToStep1Btn").addEventListener("click", () => setStep(1));

    $("copyUpiBtn").addEventListener("click", async () => {
      const id = cfg.upiId || "6371247306@fam";
      try {
        await navigator.clipboard.writeText(id);
        showToast("UPI ID copied: " + id);
      } catch {
        showToast("UPI ID: " + id);
      }
    });

    // Step 2 submit -> register player
    $("paymentForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      clearErrors($("paymentForm"));
      $("submitError").classList.add("hidden");

      const utr = $("utr").value.trim().toUpperCase();
      if (!/^[A-Z0-9]{8,24}$/.test(utr)) {
        setFieldError("utr", "Valid UTR / Transaction Ref No. (8–24 letters/digits) daalein.");
        return;
      }
      if (!draftPlayer) {
        setStep(1);
        return;
      }

      const btn = $("finalSubmitBtn");
      btn.disabled = true;
      btn.textContent = "Submitting...";

      try {
        const { player } = await window.BPL_STORE.register({
          ...draftPlayer,
          utr,
          paymentMode: "UPI",
          screenshotData: screenshotDataUrl
        });
        latestRegisteredPlayer = {
          ...player,
          phone: player.phone || draftPlayer.phone
        };
        $("confirmPassContainer").innerHTML = renderPassCard(latestRegisteredPlayer);
        setStep(3);
        showToast("Registration successful! ID: " + player.regId);
        refreshStats();
        $("register").scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (err) {
        $("submitError").textContent = err.message || "Registration submit nahi hua. Dobara try karein.";
        $("submitError").classList.remove("hidden");
      } finally {
        btn.disabled = false;
        btn.textContent = "Submit Registration ✓";
      }
    });

    // Step 3 actions
    $("downloadPassBtn").addEventListener("click", async () => {
      if (!latestRegisteredPlayer) return;
      showToast("Player Pass PNG ban raha hai...");
      await window.BPL_PASS.downloadPlayerPass(latestRegisteredPlayer);
    });

    $("shareWaBtn").addEventListener("click", () => {
      if (latestRegisteredPlayer) openOrganizerWhatsApp(latestRegisteredPlayer);
    });

    $("registerAnotherBtn").addEventListener("click", () => {
      $("playerForm").reset();
      $("paymentForm").reset();
      $("village").value = `${cfg.village || "Baliajodi"}, ${cfg.district || "Kendrapada"}`;
      photoDataUrl = "";
      screenshotDataUrl = "";
      draftPlayer = null;
      latestRegisteredPlayer = null;
      $("photoPreview").textContent = "👤";
      $("screenshotPreview").textContent = "🧾";
      setStep(1);
    });

    // Status lookup
    $("lookupForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = $("lookupInput").value.trim();
      const errBox = $("lookupError");
      const resBox = $("lookupResult");
      errBox.classList.add("hidden");
      resBox.classList.add("hidden");

      const btn = $("lookupBtn");
      btn.disabled = true;
      btn.textContent = "Searching...";

      try {
        const { player } = await window.BPL_STORE.lookup(q);
        resBox.innerHTML =
          renderPassCard(player) +
          `<div class="pass-actions">
            <button type="button" class="btn btn-gold btn-sm" id="lookupDownloadBtn">Download Player Pass (PNG)</button>
          </div>`;
        resBox.classList.remove("hidden");
        $("lookupDownloadBtn").addEventListener("click", () => window.BPL_PASS.downloadPlayerPass(player));
      } catch (err) {
        errBox.textContent = err.message || "Entry nahi mili.";
        errBox.classList.remove("hidden");
      } finally {
        btn.disabled = false;
        btn.textContent = "Check Status";
      }
    });
  }

  hydrateConfig();
  renderRulesAndContacts();
  bindEvents();
  refreshStats();
})();
