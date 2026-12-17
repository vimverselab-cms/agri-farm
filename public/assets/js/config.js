/* ==========================================================================
   AGRI FARM · site configuration
   --------------------------------------------------------------------------
   This is the ONLY file an owner needs to touch for branding, WhatsApp,
   delivery charges, unit conversions, payment numbers and storage keys.
   Every page reads these values through CONFIG — never hardcode them elsewhere.
   ========================================================================== */

const CONFIG = {
  /* ---- Brand -------------------------------------------------------------- */
  brand: {
    name: "MAATRIR MAATI",          /* your shop name */
    nameBn: "মায়ের মাটি",            /* Bangla name, used next to the logo */
    tagline: "Certified seed, honest advice",
    taglineBn: "বীজ নিশ্চিত, পরামর্শ সৎ",
    footerAbout:
      "A family agro shop serving farmers around Bogura for three seasons. We stock certified seed, fertiliser, bio-pesticide and small tools — and we answer the phone when you call about sowing."
  },

  /* ---- WhatsApp & contact (international format, no + or spaces) ------------ */
  whatsappNumber: "8801817807594",
  whatsappGreeting: "Assalamu alaikum, I need advice on seed selection",
  phoneDisplay: "+880 1817 8075 94",
  email: "hello@matrirmaati.com",
  address: "Sadar Bazar, Bogura 5800",
  openingHours: "Sat–Thu · 8:00–20:00 · Friday after Jummah",

  /* ---- Money ---------------------------------------------------------------- */
  currency: "৳",
  delivery: {
    insideDhaka: 80,
    outsideDhaka: 150,
    freeAbove: 3000          /* free delivery when subtotal reaches this */
  },

  /* ---- Land units ------------------------------------------------------------
     1 bigha = 33 decimal (standard used across most of Bangladesh).
     1 acre = 3 bigha (approximate; adjust to your local measurement).        */
  units: {
    bighaToDecimal: 33,
    acreToBigha: 3
  },

  /* ---- Payment ------------------------------------------------------------------ */
  payment: {
    bkash: { number: "01XXXXXXXXX" },
    nagad: { number: "01XXXXXXXXX" },
    rocket: { number: "01XXXXXXXXX" },
    cod: true
  },

  /* ---- Reference ID prefix for orders (e.g. AG-261114-K7Q2) --------------------- */
  refPrefix: "AG",

  /* ---- Storage keys (versioned — bump the suffix when the shape changes) -------- */
  storageKeys: {
    basket: "ag.basket.v1",
    farmer: "ag.farmer.v1",
    history: "ag.history.v1",
    theme: "ag.theme.v1",
    bubbleSeen: "ag.bubble.seen.v1",
    viewed: "ag.viewed.v1"
  },

  /* ---- Social links (replace with your own pages) -------------------------------- */
  social: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    youtube: "https://youtube.com/",
    tiktok: "https://tiktok.com/",
    whatsapp: "https://wa.me/"
  }
};