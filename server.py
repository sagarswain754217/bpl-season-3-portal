"""
Local Development & Test Server for BPL Season 3 (2027) Portal
Zero dependencies (uses Python 3 stdlib only).

Usage:
    python server.py
Open:
    http://127.0.0.1:8000       (Registration Portal)
    http://127.0.0.1:8000/admin.html  (Organizer Admin Panel, PIN: bpl2027)
"""

import json
import mimetypes
import os
import re
import threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DATA_FILE = DATA_DIR / "registrations.json"

ADMIN_PIN = os.environ.get("BPL_ADMIN_PIN", "bpl2027")
REGISTRATION_FEE = 50
MAX_PLAYERS = 120
LOCK = threading.Lock()


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def load_players() -> list[dict]:
    if not DATA_FILE.exists():
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        seed = [
            {
                "regId": "BPL27-001",
                "fullName": "Subham Panda",
                "fatherName": "Ramesh Panda",
                "phone": "9861001122",
                "age": 22,
                "village": "Baliajodi, Kendrapada",
                "role": "All-Rounder",
                "battingStyle": "Right-Hand Bat",
                "bowlingStyle": "Right-Arm Medium",
                "jerseySize": "L",
                "jerseyNumber": "7",
                "fee": REGISTRATION_FEE,
                "paymentMode": "UPI",
                "utr": "435912345678",
                "photoData": "",
                "screenshotData": "",
                "status": "VERIFIED",
                "adminNote": "Sample entry — UPI verified",
                "createdAt": now_iso(),
                "updatedAt": now_iso(),
            },
            {
                "regId": "BPL27-002",
                "fullName": "Rakesh Behera",
                "fatherName": "Bikash Behera",
                "phone": "9437002233",
                "age": 24,
                "village": "Baliajodi, Kendrapada",
                "role": "Batsman",
                "battingStyle": "Left-Hand Bat",
                "bowlingStyle": "Right-Arm Spin",
                "jerseySize": "M",
                "jerseyNumber": "18",
                "fee": REGISTRATION_FEE,
                "paymentMode": "UPI",
                "utr": "435987654321",
                "photoData": "",
                "screenshotData": "",
                "status": "PENDING",
                "adminNote": "",
                "createdAt": now_iso(),
                "updatedAt": now_iso(),
            },
        ]
        save_players(seed)
        return seed
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def save_players(players: list[dict]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    tmp = DATA_FILE.with_suffix(".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(players, f, indent=2, ensure_ascii=False)
    tmp.replace(DATA_FILE)


def compute_stats(players: list[dict]) -> dict:
    total = len(players)
    verified = sum(1 for p in players if p.get("status") == "VERIFIED")
    pending = sum(1 for p in players if p.get("status") == "PENDING")
    rejected = sum(1 for p in players if p.get("status") == "REJECTED")
    return {
        "total": total,
        "verified": verified,
        "pending": pending,
        "rejected": rejected,
        "slotsLeft": max(0, MAX_PLAYERS - (verified + pending)) if MAX_PLAYERS > 0 else None,
        "verifiedAmount": verified * REGISTRATION_FEE,
        "pendingAmount": pending * REGISTRATION_FEE,
        "totalFeeExpected": (verified + pending) * REGISTRATION_FEE,
    }


def next_reg_id(players: list[dict]) -> str:
    max_num = 0
    for p in players:
        m = re.search(r"(\d+)$", str(p.get("regId", "")))
        if m:
            max_num = max(max_num, int(m.group(1)))
    return f"BPL27-{max_num + 1:03d}"


def public_view(p: dict) -> dict:
    phone = str(p.get("phone", ""))
    return {
        "regId": p.get("regId"),
        "fullName": p.get("fullName"),
        "fatherName": p.get("fatherName"),
        "phoneMasked": ("XXXXXX" + phone[-4:]) if len(phone) >= 4 else "",
        "age": p.get("age"),
        "village": p.get("village"),
        "role": p.get("role"),
        "battingStyle": p.get("battingStyle"),
        "bowlingStyle": p.get("bowlingStyle"),
        "jerseySize": p.get("jerseySize"),
        "jerseyNumber": p.get("jerseyNumber"),
        "fee": p.get("fee", REGISTRATION_FEE),
        "paymentMode": p.get("paymentMode", "UPI"),
        "utr": p.get("utr"),
        "photoData": p.get("photoData", ""),
        "status": p.get("status", "PENDING"),
        "adminNote": p.get("adminNote", ""),
        "createdAt": p.get("createdAt"),
        "updatedAt": p.get("updatedAt"),
    }


class BPLHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def send_json(self, code: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def is_admin(self) -> bool:
        return self.headers.get("X-Admin-Pin", "") == ADMIN_PIN

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            return self.send_json(200, {"ok": True, "mode": "local_api"})

        if path == "/api/stats":
            with LOCK:
                return self.send_json(200, {"ok": True, "stats": compute_stats(load_players())})

        if path == "/api/lookup":
            qs = parse_qs(parsed.query)
            q = (qs.get("q", [""])[0] or "").strip().upper()
            digits = re.sub(r"\D", "", q)
            with LOCK:
                players = load_players()
                for p in players:
                    if str(p.get("regId", "")).upper() == q or (len(digits) == 10 and str(p.get("phone", "")) == digits):
                        return self.send_json(200, {"ok": True, "player": public_view(p)})
            return self.send_json(404, {"ok": False, "error": "Is Mobile Number ya Registration ID se koi entry nahi mili."})

        if path == "/api/admin/players":
            if not self.is_admin():
                return self.send_json(401, {"ok": False, "error": f"Galat Admin PIN! Local PIN: {ADMIN_PIN}"})
            with LOCK:
                players = load_players()
                return self.send_json(200, {"ok": True, "players": players, "stats": compute_stats(players)})

        # Clean route support (/admin -> /admin.html)
        if path == "/admin":
            self.path = "/admin.html"

        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/register":
            try:
                body = self.read_json()
            except Exception:
                return self.send_json(400, {"ok": False, "error": "Invalid JSON body"})

            phone = re.sub(r"\D", "", str(body.get("phone", "")))
            utr = str(body.get("utr", "")).strip().upper()
            if not re.fullmatch(r"[6-9]\d{9}", phone):
                return self.send_json(400, {"ok": False, "error": "Valid 10-digit mobile number daalein."})
            if not re.fullmatch(r"[A-Z0-9]{8,24}", utr):
                return self.send_json(400, {"ok": False, "error": "Valid UTR / Transaction Ref No. daalein."})

            with LOCK:
                players = load_players()
                if any(p.get("phone") == phone and p.get("status") != "REJECTED" for p in players):
                    return self.send_json(409, {"ok": False, "error": "Ye mobile number pehle se registered hai."})
                if any(str(p.get("utr", "")).upper() == utr and p.get("status") != "REJECTED" for p in players):
                    return self.send_json(409, {"ok": False, "error": "Ye UTR / Transaction ID pehle se use ho chuka hai."})

                ts = now_iso()
                rec = {
                    "regId": next_reg_id(players),
                    "fullName": str(body.get("fullName", "")).strip(),
                    "fatherName": str(body.get("fatherName", "")).strip(),
                    "phone": phone,
                    "age": int(body.get("age") or 0),
                    "village": str(body.get("village", "")).strip(),
                    "role": str(body.get("role", "All-Rounder")),
                    "battingStyle": str(body.get("battingStyle", "Right-Hand Bat")),
                    "bowlingStyle": str(body.get("bowlingStyle", "Right-Arm Medium")),
                    "jerseySize": str(body.get("jerseySize", "L")),
                    "jerseyNumber": str(body.get("jerseyNumber", "")),
                    "fee": REGISTRATION_FEE,
                    "paymentMode": "UPI",
                    "utr": utr,
                    "photoData": str(body.get("photoData", "")),
                    "screenshotData": str(body.get("screenshotData", "")),
                    "status": "PENDING",
                    "adminNote": "",
                    "createdAt": ts,
                    "updatedAt": ts,
                }
                players.append(rec)
                save_players(players)
            return self.send_json(201, {"ok": True, "player": public_view(rec)})

        if path == "/api/admin/players":
            if not self.is_admin():
                return self.send_json(401, {"ok": False, "error": "Unauthorized"})
            body = self.read_json()
            phone = re.sub(r"\D", "", str(body.get("phone", "")))
            if not re.fullmatch(r"[6-9]\d{9}", phone):
                return self.send_json(400, {"ok": False, "error": "Valid 10-digit mobile number daalein."})
            with LOCK:
                players = load_players()
                if any(p.get("phone") == phone and p.get("status") != "REJECTED" for p in players):
                    return self.send_json(409, {"ok": False, "error": "Ye mobile number pehle se registered hai."})
                ts = now_iso()
                rec = {
                    "regId": next_reg_id(players),
                    "fullName": str(body.get("fullName", "")).strip(),
                    "fatherName": str(body.get("fatherName", "")).strip(),
                    "phone": phone,
                    "age": int(body.get("age") or 22),
                    "village": str(body.get("village", "Baliajodi, Kendrapada")).strip(),
                    "role": str(body.get("role", "All-Rounder")),
                    "battingStyle": str(body.get("battingStyle", "Right-Hand Bat")),
                    "bowlingStyle": str(body.get("bowlingStyle", "Right-Arm Medium")),
                    "jerseySize": str(body.get("jerseySize", "L")),
                    "jerseyNumber": str(body.get("jerseyNumber", "")),
                    "fee": REGISTRATION_FEE,
                    "paymentMode": str(body.get("paymentMode", "CASH")),
                    "utr": str(body.get("utr", "CASH-GROUND")).upper(),
                    "photoData": "",
                    "screenshotData": "",
                    "status": str(body.get("status", "VERIFIED")),
                    "adminNote": str(body.get("adminNote", "Offline Cash Received")),
                    "createdAt": ts,
                    "updatedAt": ts,
                }
                players.append(rec)
                save_players(players)
            return self.send_json(201, {"ok": True, "player": rec})

        return self.send_json(404, {"ok": False, "error": "Not found"})

    def do_PATCH(self):
        parsed = urlparse(self.path)
        m = re.fullmatch(r"/api/admin/players/([^/]+)", parsed.path)
        if not m:
            return self.send_json(404, {"ok": False, "error": "Not found"})
        if not self.is_admin():
            return self.send_json(401, {"ok": False, "error": "Unauthorized"})

        reg_id = unquote(m.group(1))
        body = self.read_json()
        status = str(body.get("status", "PENDING")).upper()
        if status not in ("PENDING", "VERIFIED", "REJECTED"):
            return self.send_json(400, {"ok": False, "error": "Invalid status"})

        with LOCK:
            players = load_players()
            for p in players:
                if p.get("regId") == reg_id:
                    p["status"] = status
                    p["adminNote"] = str(body.get("adminNote", ""))
                    p["updatedAt"] = now_iso()
                    save_players(players)
                    return self.send_json(200, {"ok": True, "player": p})
        return self.send_json(404, {"ok": False, "error": "Player not found"})

    def do_DELETE(self):
        parsed = urlparse(self.path)
        m = re.fullmatch(r"/api/admin/players/([^/]+)", parsed.path)
        if not m:
            return self.send_json(404, {"ok": False, "error": "Not found"})
        if not self.is_admin():
            return self.send_json(401, {"ok": False, "error": "Unauthorized"})

        reg_id = unquote(m.group(1))
        with LOCK:
            players = load_players()
            new_list = [p for p in players if p.get("regId") != reg_id]
            if len(new_list) == len(players):
                return self.send_json(404, {"ok": False, "error": "Player not found"})
            save_players(new_list)
        return self.send_json(200, {"ok": True})


def main():
    port = int(os.environ.get("PORT", "8000"))
    mimetypes.add_type("image/svg+xml", ".svg")
    server = ThreadingHTTPServer(("127.0.0.1", port), BPLHandler)
    print(f"BPL Season 3 (2027) Portal running at http://127.0.0.1:{port}")
    print(f"Admin Panel: http://127.0.0.1:{port}/admin.html  (PIN: {ADMIN_PIN})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
