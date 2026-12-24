# Baliajodi Premier League (BPL) — Season 3 (2027)
**Official Player Registration Portal (100% Free Hosting on Vercel + Free ₹50 UPI Payment + Free Google Sheets Database)**

Baliajodi, Kendrapada, Odisha ke **BPL Season 3 (2027)** ke liye banaya gaya mobile-friendly online player registration portal.

---

## Features
- **3-Step Registration Flow:** Player Details → **₹50 Direct UPI Payment** (0% gateway charge!) → Instant **Digital Player Pass**
- **Auto Dynamic UPI QR Code** (PhonePe, Google Pay, Paytm, BHIM sab mein scan hota hai, exact ₹50 ke saath) + Mobile **One-Tap Pay** button
- **Custom QR Support:** Chaho to apna PhonePe/GPay QR image bhi laga sakte ho (`assets/js/config.js`)
- **UTR / Transaction ID** + Optional **Payment Screenshot** & **Player Photo** upload (automatic compression)
- **Duplicate Protection:** Ek mobile number ya ek UTR dobara register nahi ho sakta
- **Live Status Check:** Player apna Mobile Number ya `BPL27-001` daal kar apna status (`PENDING` / `VERIFIED` / `REJECTED`) aur pass dekh sakta hai
- **Downloadable Player Pass (PNG)** & **WhatsApp Share** button
- **Organizer Admin Panel (`/admin.html`):**
  - 1-Click **Verify ₹50 / Reject / Reset Pending / Delete**
  - **Payment Screenshot** preview popup
  - **Offline Cash Entry** button (ground par cash ₹50 dene wale players ke liye)
  - **Direct WhatsApp Notification** button
  - **Export CSV (Excel-ready)** & **Print Roster**

---

## Step 1: Apni Details Update Karein (`assets/js/config.js`)
`assets/js/config.js` kholein aur ye cheezein update karein:
- `upiId`: Apna asli PhonePe / GPay / Paytm UPI ID (jaise `"9861xxxxxx@ybl"`)
- `upiName`: Committee / Treasurer ka naam
- `organizers`: Asli phone aur WhatsApp numbers (`91` lagakar)
- `maxPlayers`: Total player limit (e.g. `120`, ya `0` for unlimited)
- `registrationOpen`: Registration open (`true`) ya close (`false`)
- *(Optional)* Apna PhonePe QR image lagane ke liye image ko `assets/images/upi-qr.png` mein save karein aur `customQrImageUrl: "assets/images/upi-qr.png"` set karein.

---

## Step 2: 100% Free Database (Google Sheets) Setup (5 Minutes)
Bina kisi server ya credit card ke saari registrations **Google Sheets** mein save hongi aur screenshots **Google Drive** mein!

1. [Google Sheets](https://sheets.google.com) par ek naya blank spreadsheet banayein: `BPL Season 3 - 2027 Registrations`
2. Upar menu se jayein: **Extensions → Apps Script**
3. Purana code delete karein aur is project ki file `google-apps-script/Code.gs` ka poora code copy-paste karein
4. `Code.gs` mein **`ADMIN_PIN = "bpl2027"`** ko apna secret PIN badal dein (jaise `"Baliajodi@2027"`)
5. **Save (Ctrl+S)** karein → **Deploy → New deployment** → Gear icon se **Web app** chunein:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
6. **Deploy** par click karein → Permission Allow karein → Jo **`/exec` URL** mile usse copy karein
7. `assets/js/config.js` mein paste karein:
   ```js
   googleScriptUrl: "https://script.google.com/macros/s/YOUR_DEPLOYED_ID/exec",
   ```

> **Note:** Agar aap `googleScriptUrl` khali chhodenge, to site automatic **Demo Mode** (browser localStorage) ya local `server.py` par chalegi.

---

## Step 3: Free Deploy on Vercel (2 Minutes)
Is portal mein koi Node.js/build step nahi hai — ye **seedha free Vercel CDN par deploy** hota hai!

### Option A: GitHub se (Best — auto updates!)
1. GitHub par ek free repository banayein (e.g. `bpl-season-3-portal`) aur saari files upload karein.
2. [vercel.com](https://vercel.com) par free account banayein → **Add New → Project** → apni repo select karein.
3. Framework Preset: **Other** (default rehne dein) → **Deploy** click karein.
4. Aapko free link mil jayega, jaise: `https://bpl-season-3-portal.vercel.app`
   - Player Registration: `https://bpl-season-3-portal.vercel.app`
   - Organizer Admin: `https://bpl-season-3-portal.vercel.app/admin`

### Option B: Direct Drag & Drop / Vercel CLI
Agar Node/Vercel CLI install hai to project folder mein run karein:
```bash
npx vercel --prod
```

---

## Local Testing (Apne Computer Par Chalayein)
Is folder mein terminal kholein aur run karein:
```bash
python server.py
```
- Registration Portal: `http://127.0.0.1:8000`
- Admin Panel: `http://127.0.0.1:8000/admin.html` (Default local PIN: `bpl2027`)

---

## Folder Structure
```
bpl-season-3-portal/
├── index.html                  # Player Registration Portal
├── admin.html                  # Organizer Admin Panel
├── vercel.json                 # Free Vercel config
├── server.py                   # Local Python 3 test server
├── google-apps-script/Code.gs  # 100% Free Google Sheets + Drive backend
└── assets/
    ├── css/styles.css          # Mobile-first stadium design
    ├── images/bpl-crest.svg    # Official BPL Season 3 crest logo
    └── js/
        ├── config.js           # Organizer settings (UPI, fee, contacts, Sheet URL)
        ├── qr.js               # Offline pure-JS ₹50 UPI QR generator
        ├── store.js            # Backend adapter (Google Sheets / Local / Demo)
        ├── pass.js             # Downloadable Digital Player Pass PNG
        ├── app.js              # Registration & status lookup logic
        └── admin.js            # Admin dashboard & CSV export logic
```
