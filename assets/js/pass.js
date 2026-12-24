/**
 * BPL Season 3 (2027) Digital Player Pass PNG Generator
 * Draws a crisp 900x1140 canvas card suitable for WhatsApp sharing & printing.
 */
(function (global) {
  "use strict";

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function initials(name) {
    return String(name || "PL")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0] || "")
      .join("")
      .toUpperCase();
  }

  async function downloadPlayerPass(player) {
    const cfg = global.BPL_CONFIG || {};
    const W = 900;
    const H = 1140;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Background stadium gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#061814");
    bg.addColorStop(0.52, "#0d352a");
    bg.addColorStop(1, "#061511");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial floodlight glow
    const glow = ctx.createRadialGradient(W * 0.5, 160, 20, W * 0.5, 160, 460);
    glow.addColorStop(0, "rgba(245, 166, 35, 0.24)");
    glow.addColorStop(1, "rgba(245, 166, 35, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 620);

    // Outer Gold Frame
    ctx.strokeStyle = "#f5a623";
    ctx.lineWidth = 8;
    roundRect(ctx, 28, 28, W - 56, H - 56, 36);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 209, 102, 0.35)";
    ctx.lineWidth = 2;
    roundRect(ctx, 44, 44, W - 88, H - 88, 26);
    ctx.stroke();

    // Header band
    const headGrad = ctx.createLinearGradient(0, 64, W, 200);
    headGrad.addColorStop(0, "rgba(245, 166, 35, 0.24)");
    headGrad.addColorStop(1, "rgba(245, 166, 35, 0.06)");
    ctx.fillStyle = headGrad;
    roundRect(ctx, 56, 56, W - 112, 152, 22);
    ctx.fill();

    // Crest logo (best effort)
    const crest = await loadImage("assets/images/bpl-crest.svg");
    if (crest) {
      ctx.drawImage(crest, 82, 74, 102, 112);
    }

    ctx.fillStyle = "#ffd166";
    ctx.font = "800 22px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("OFFICIAL PLAYER PASS", 206, 106);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 38px Impact, 'Arial Narrow', Arial, sans-serif";
    ctx.fillText((cfg.leagueName || "BALIAJODI PREMIER LEAGUE").toUpperCase(), 206, 150);

    ctx.fillStyle = "#a7f3d0";
    ctx.font = "700 21px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(
      `${cfg.seasonLabel || "Season 3"} • ${cfg.year || "2027"}  |  ${cfg.village || "Baliajodi"}, ${cfg.district || "Kendrapada"}`,
      206,
      184
    );

    // Registration ID pill
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    roundRect(ctx, 290, 238, 320, 64, 16);
    ctx.fill();
    ctx.strokeStyle = "#f5a623";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#ffd166";
    ctx.textAlign = "center";
    ctx.font = "900 34px Impact, 'Arial Narrow', Arial, sans-serif";
    ctx.fillText(player.regId || "BPL27-000", W / 2, 282);

    // Photo Box
    const px = 310;
    const py = 330;
    const pw = 280;
    const ph = 320;
    ctx.save();
    roundRect(ctx, px, py, pw, ph, 26);
    ctx.clip();
    ctx.fillStyle = "#124236";
    ctx.fillRect(px, py, pw, ph);

    const photo = await loadImage(player.photoData);
    if (photo) {
      const ratio = Math.max(pw / photo.width, ph / photo.height);
      const dw = photo.width * ratio;
      const dh = photo.height * ratio;
      ctx.drawImage(photo, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = "#ffd166";
      ctx.font = "900 92px Impact, Arial, sans-serif";
      ctx.fillText(initials(player.fullName), px + pw / 2, py + ph / 2 + 32);
    }
    ctx.restore();

    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 5;
    roundRect(ctx, px, py, pw, ph, 26);
    ctx.stroke();

    // Player Name & Role
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 48px Impact, 'Arial Narrow', Arial, sans-serif";
    ctx.fillText(String(player.fullName || "").toUpperCase().slice(0, 26), W / 2, 712);

    ctx.fillStyle = "#ffd166";
    ctx.font = "800 26px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(
      `${player.role || "Player"}  •  ${player.battingStyle || "Right-Hand Bat"}`,
      W / 2,
      750
    );

    ctx.fillStyle = "#a7f3d0";
    ctx.font = "600 21px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`S/O ${player.fatherName || "-"}  •  ${player.village || "Baliajodi"}`, W / 2, 786);

    // Info Grid Panel
    ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
    roundRect(ctx, 74, 822, W - 148, 176, 20);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const cols = [
      ["MOBILE", player.phone || player.phoneMasked || "-"],
      ["AGE / JERSEY", `${player.age || "-"} yrs  •  ${player.jerseySize || "-"}${player.jerseyNumber ? " (#" + player.jerseyNumber + ")" : ""}`],
      ["REG. FEE", `₹${player.fee || cfg.registrationFee || 50} (${player.paymentMode || "UPI"})`],
      ["UTR / REF NO.", player.utr || "-"]
    ];

    ctx.textAlign = "left";
    cols.forEach(([k, v], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = 114 + col * 365;
      const cy = 868 + row * 74;
      ctx.fillStyle = "#9ec4b6";
      ctx.font = "700 16px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(k, cx, cy);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 25px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(String(v).slice(0, 22), cx, cy + 32);
    });

    // Status Banner
    const st = player.status || "PENDING";
    let stBg = "#fef3c7";
    let stFg = "#92400e";
    let stText = "PAYMENT PENDING VERIFICATION";
    if (st === "VERIFIED") {
      stBg = "#dcfce7";
      stFg = "#166534";
      stText = "VERIFIED • CONFIRMED PLAYER";
    } else if (st === "REJECTED") {
      stBg = "#fee2e2";
      stFg = "#991b1b";
      stText = "REGISTRATION REJECTED";
    }

    ctx.fillStyle = stBg;
    roundRect(ctx, 180, 1026, W - 360, 56, 28);
    ctx.fill();
    ctx.fillStyle = stFg;
    ctx.textAlign = "center";
    ctx.font = "900 23px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(stText, W / 2, 1062);

    // Download
    const link = document.createElement("a");
    link.download = `${player.regId || "BPL27-PASS"}-${String(player.fullName || "player").replace(/[^a-z0-9]+/gi, "_")}.png`;
    link.href = canvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  global.BPL_PASS = { downloadPlayerPass };
})(window);
