/**
 * Baliajodi Premier League (BPL) - Season 3 (2027)
 * Organizer Configuration File
 */
window.BPL_CONFIG = {
  // === League Details ===
  leagueName: "Baliajodi Premier League",
  shortName: "BPL",
  seasonLabel: "Season 3",
  year: "2027",
  village: "Baliajodi",
  district: "Kendrapada",
  state: "Odisha",
  venue: "Baliajodi Cricket Ground, Kendrapada",
  registrationFee: 50, // INR (₹50)
  maxPlayers: 120,     // Total registration slots (0 = unlimited)
  registrationOpen: true,
  registrationDeadlineText: "Registration Open · Limited Slots",
  tournamentDateText: "Season 3 • 2027",
  matchFormatText: "Local Cricket League",

  // === UPI Payment Details (0% Fee — Direct to Organizer Bank) ===
  upiId: "6371247306@fam",
  upiName: "Sagar Swain",
  // Official FamPay QR code image uploaded by organizer
  customQrImageUrl: "assets/images/upi-qr.jpg",

  // === Organizer Contact Numbers ===
  organizers: [
    {
      name: "Sagar Swain",
      role: "BPL Committee • Registration & Payment Verification",
      phone: "9040047306",
      whatsapp: "919040047306"
    }
  ],

  // === Backend Storage Mode ===
  // "whatsapp_manual" -> No Google Sheet needed! Player pays ₹50 via UPI and sends
  //                      full details + UTR directly to organizer's WhatsApp (9040047306).
  // "google_sheets"   -> Automatic save to Google Sheets (paste googleScriptUrl below).
  // "auto" / "local_api" / "demo" -> Local server or preview modes.
  backendMode: "whatsapp_manual",

  // Future optional Google Apps Script URL
  googleScriptUrl: "",

  // Local / Demo Admin PIN (sirf local server.py / demo mode ke liye)
  demoAdminPin: "bpl2027",

  // === Tournament Rules (Shown on Portal) ===
  rules: [
    {
      title: "Player Registration Fee (₹50)",
      body: "Har player ko ₹50 registration fee UPI (PhonePe / GPay / Paytm / BHIM / FamPay) se pay karke 12-digit UTR number submit karna zaroori hai. Fee non-refundable hogi."
    },
    {
      title: "WhatsApp Confirmation (Manual Verification)",
      body: "Form submit karne ke baad 'Send to Organizer WhatsApp' button dabakar apni details, UTR aur payment screenshot Sagar Swain (9040047306) ko bhejein. Payment check karke aapki entry confirm ki jayegi."
    },
    {
      title: "Local Eligibility & ID Proof",
      body: "Baliajodi aur aas-paas ke players (as per BPL committee rules) apply kar sakte hain. Ground par apna Aadhaar / ID card aur Player Pass dikhana zaroori hai."
    },
    {
      title: "Team Selection / Auction",
      body: "Sirf payment-verified players ko hi BPL Season 3 (2027) ke team auction / draft list mein shamil kiya jayega. Wrong UTR ya duplicate entry reject kar di jayegi."
    },
    {
      title: "Discipline & Reporting Time",
      body: "Sabhi players ko match shuru hone se kam se kam 30 minute pehle Baliajodi Cricket Ground par report karna hoga. Umpire & committee ka decision final hoga."
    }
  ]
};
