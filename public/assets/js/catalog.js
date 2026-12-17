/* ==========================================================================
   AGRI FARM · catalog.js  —  all the shop data lives here
   --------------------------------------------------------------------------
   Edit this file to add crops, seeds, fertiliser, tools, advisory notes,
   dealers, farmer stories and FAQs. Nothing here is fetched from the network:
   the pages read these globals directly, so the theme opens from a local file.

   Shape of a product
     id                 unique, lowercase, used in product.html?id=…
     name / nameBn      English name + Bangla name
     brand              short supplier line shown above the name
     type               Seed | Fertiliser | Bio-pesticide | Tool
     crop               matches a crop id below
     season             rabi | kharif | all
     packSizes          [{ id, size, price, unit, note }]
     seedRatePerBigha   kg per bigha (0 when not applicable, e.g. a sprayer)
     germination/purity % for seed, null elsewhere
     usage              { soil, timing, irrigation }
     warnings           strings shown in the open, not hidden in a tab
     stock              number of packs in hand (0 = sold out)
   ========================================================================== */

const SEASONS = [
  {
    id: "all",
    name: "All seasons",
    nameBn: "সব মৌসুম",
    months: "Year round",
    short: "Everything we keep on the shelf, whichever season you farm in.",
    crops: ["rice", "wheat", "maize", "jute", "vegetables", "pulses", "oilseed", "potato"]
  },
  {
    id: "rabi",
    name: "Rabi",
    nameBn: "রবি",
    months: "Nov – Mar",
    short: "Cool, dry days. Wheat, mustard, boro rice seed, potato and winter vegetables go in now.",
    crops: ["wheat", "rice", "mustard", "potato", "vegetables", "maize"]
  },
  {
    id: "kharif",
    name: "Kharif",
    nameBn: "খরিফ",
    months: "Apr – Oct",
    short: "Rain and heat. Aman rice, jute, mung and summer vegetables need early sowing.",
    crops: ["rice", "jute", "pulses", "vegetables"]
  }
];

const CROPS = [
  { id: "rice",       name: "Rice",       localName: "ধান",      icon: "wheat",        note: "Aman, boro and aus paddy seed for Bogura soil." },
  { id: "wheat",      name: "Wheat",      localName: "গম",        icon: "sprout",       note: "Timely-sown wheat for the Nov–Mar window." },
  { id: "maize",      name: "Maize",      localName: "ভুট্টা",     icon: "trees",        note: "Hybrid maize for grain and fodder." },
  { id: "jute",       name: "Jute",       localName: "পাট",       icon: "leaf",         note: "Tossa jute seed cleaned and tested." },
  { id: "vegetables", name: "Vegetables", localName: "সবজি",      icon: "carrot",       note: "Tomato, brinjal, okra and leafy seed." },
  { id: "pulses",     name: "Pulses",     localName: "ডাল",       icon: "bean",         note: "Mung and lentil for short rotations." },
  { id: "oilseed",    name: "Oilseed",    localName: "তৈলবীজ",    icon: "flower",       note: "Mustard and sesame varieties." },
  { id: "potato",     name: "Potato",     localName: "আলু",       icon: "circle-dot",   note: "Certified cold-store seed tubers." }
];

/* ---- SEED ---------------------------------------------------------------- */

const PRODUCTS = [];

PRODUCTS.push(
  {
    id: "brri-dhan28",
    name: "BRRI dhan28 paddy seed",
    nameBn: "ব্রি ধান২৮ বীজ",
    brand: "Bangladesh Rice Research Institute",
    type: "Seed",
    crop: "rice",
    season: "rabi",
    tagline: "The boro rice farmers around Bogura ask for by name.",
    packSizes: [
      { id: "4kg",  size: "4 kg",  price: 320,  unit: "kg", note: "Try on a quarter bigha" },
      { id: "8kg",  size: "8 kg",  price: 620,  unit: "kg", note: "One bigha" },
      { id: "16kg", size: "16 kg", price: 1200, unit: "kg", note: "Two bigha, best value" }
    ],
    seedRatePerBigha: 8,
    germination: 96,
    purity: 99,
    description:
      "Certified boro paddy seed, treated and bagged this season. BRRI dhan28 gives a firm, non-lodging plant with fine grain that fetches a good price in the local market. We open every sack in front of you so you can check the lot number and the test date.",
    usage: {
      soil: "Clay loam with good water holding. Plough 4–5 times and level the field so water sits evenly.",
      timing: "Seedbed in mid-November, transplant 35–40 day old seedlings from late December to mid-January.",
      irrigation: "Keep 2–3 cm water after transplanting, raise to 5 cm during tillering, drain 10 days before harvest."
    },
    warnings: [
      "Warm the seedbed with clear polythene in cold spells; below 12°C germination stalls.",
      "Do not store next to fertiliser — urea vapour kills germ in a closed room.",
      "Keep the bag in a dry, dark corner off the floor, no longer than one season."
    ],
    stock: 74,
    rating: 4.8,
    sold: 1280,
    image: "https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "brri-dhan49",
    name: "BRRI dhan49 aman seed",
    nameBn: "ব্রি ধান৪৯ বীজ",
    brand: "Bangladesh Rice Research Institute",
    type: "Seed",
    crop: "rice",
    season: "kharif",
    tagline: "Aman paddy that stands up to late rain.",
    packSizes: [
      { id: "4kg",  size: "4 kg",  price: 300,  unit: "kg", note: "Half bigha" },
      { id: "8kg",  size: "8 kg",  price: 580,  unit: "kg", note: "One bigha" },
      { id: "16kg", size: "16 kg", price: 1120, unit: "kg", note: "Two bigha" }
    ],
    seedRatePerBigha: 8,
    germination: 95,
    purity: 99,
    description:
      "Medium-slender aman variety with steady yield and good tolerance to submerged conditions for a week. Suits the low plots near the Karatoya where water lingers after Ashar.",
    usage: {
      soil: "Silt loam that holds water in the monsoon. Level the field before the first rain.",
      timing: "Nursery in the first half of June, transplant 25–30 day seedlings by mid-July.",
      irrigation: "Rain-fed in most years. Keep 2 cm water at panicle initiation if the rain breaks."
    },
    warnings: [
      "Do not sow before 5 June — early seedling meets stem borer peak.",
      "Store dry seed below 12% moisture, otherwise it heats in the sack.",
      "One bag per bigha; more seed thins the tillers and invites disease."
    ],
    stock: 51,
    rating: 4.6,
    sold: 940,
    image: "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "bari-gom33",
    name: "BARI Gom-33 wheat seed",
    nameBn: "বারি গম৩৩ বীজ",
    brand: "Wheat Research Centre, Dinajpur",
    type: "Seed",
    crop: "wheat",
    season: "rabi",
    tagline: "Early, heat tolerant, ready before the boro rush.",
    packSizes: [
      { id: "10kg", size: "10 kg", price: 540,  unit: "kg", note: "Sows 1 bigha" },
      { id: "20kg", size: "20 kg", price: 1040, unit: "kg", note: "Two bigha" },
      { id: "40kg", size: "40 kg", price: 2000, unit: "kg", note: "Farm pack" }
    ],
    seedRatePerBigha: 10,
    germination: 94,
    purity: 98,
    description:
      "BARI Gom-33 gives bold amber grain and matures around 105 days, so the land is free in time for boro. Seed is cleaned, graded and tested at the regional station; we keep the test slip at the counter.",
    usage: {
      soil: "Well-drained loam. Wheat hates standing water — make the drains before sowing.",
      timing: "Sow 15 November to 5 December. Every week after that costs yield.",
      irrigation: "Three irrigations: crown root (20 days), booting (45 days) and grain fill (70 days)."
    },
    warnings: [
      "Late sowing invites blast and heat stress — do not push past mid-December.",
      "Treat with a recommended seed treatment before sowing in blighted plots.",
      "Store away from moisture; wheat seed absorbs damp from earthen floors."
    ],
    stock: 38,
    rating: 4.7,
    sold: 610,
    image: "https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "bari-hybrid-maize",
    name: "BARI hybrid maize seed",
    nameBn: "বারি হাইব্রিড ভুট্টা",
    brand: "BARI · Gazipur",
    type: "Seed",
    crop: "maize",
    season: "rabi",
    tagline: "Single cross hybrid for grain and green fodder.",
    packSizes: [
      { id: "1kg", size: "1 kg", price: 420,  unit: "kg", note: "Sows ⅓ bigha" },
      { id: "4kg", size: "4 kg", price: 1620, unit: "kg", note: "One bigha" },
      { id: "8kg", size: "8 kg", price: 3120, unit: "kg", note: "Two bigha" }
    ],
    seedRatePerBigha: 3,
    germination: 97,
    purity: 99,
    description:
      "Uniform cobs, upright leaves and a thick stem that stands through a storm. Farmers feeding cattle keep the green stem for silage after picking.",
    usage: {
      soil: "Deep loam with plenty of organic matter. Ridge planting beats flat sowing in heavy soil.",
      timing: "Sow mid-November to early December; rabi maize also works from February in char land.",
      irrigation: "Irrigate at knee-high, tasselling and grain fill. Never flood between the ridges."
    },
    warnings: [
      "Hybrid seed is single season — do not keep grain back as seed.",
      "Fall armyworm scouts early: check whorls twice a week from 15 days.",
      "Keep the pack sealed until sowing day; hybrid seed loses vigour fast."
    ],
    stock: 42,
    rating: 4.7,
    sold: 720,
    image: "https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "jute-o9897",
    name: "O-9897 tossa jute seed",
    nameBn: "ও-৯৮৯৭ পাট বীজ",
    brand: "BJRI · Manikganj",
    type: "Seed",
    crop: "jute",
    season: "kharif",
    tagline: "Fine fibre, early harvest, good market in Tarash.",
    packSizes: [
      { id: "1kg", size: "1 kg", price: 260, unit: "kg", note: "Sows ⅓ bigha" },
      { id: "2kg", size: "2 kg", price: 500, unit: "kg", note: "One bigha" },
      { id: "4kg", size: "4 kg", price: 960, unit: "kg", note: "Two bigha" }
    ],
    seedRatePerBigha: 2.5,
    germination: 92,
    purity: 98,
    description:
      "O-9897 tossa jute from certified BJRI seed. Golden fibre, easy retting and a plant height that suits our small plots. Sow thin and keep the row spacing honest — jute punishes crowding.",
    usage: {
      soil: "Sandy loam with a light crust. Plough twice, harrow once, sow on the moisture.",
      timing: "Sow late March to mid-April after the last cold night. Harvest at 110–120 days.",
      irrigation: "Usually rain-fed. One light irrigation at 30 days helps if Falgun stays dry."
    },
    warnings: [
      "Do not sow in waterlogged soil — jute seed rots in three days.",
      "Rogue out early-flowering plants to keep fibre quality.",
      "Store in cloth bags, never polythene, in a ventilated room."
    ],
    stock: 26,
    rating: 4.5,
    sold: 430,
    image: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "tomato-hybrid8",
    name: "BARI hybrid tomato-8 seed",
    nameBn: "বারি হাইব্রিড টমেটো-৮",
    brand: "BARI · Gazipur",
    type: "Seed",
    crop: "vegetables",
    season: "rabi",
    tagline: "Firm fruit that travels to the bazar without bruising.",
    packSizes: [
      { id: "10g", size: "10 g", price: 280, unit: "g", note: "Raises 2,000 seedlings" },
      { id: "25g", size: "25 g", price: 640, unit: "g", note: "Half bigha" },
      { id: "50g", size: "50 g", price: 1180, unit: "g", note: "One bigha" }
    ],
    seedRatePerBigha: 0.06,
    germination: 92,
    purity: 98,
    description:
      "A dependable rabi tomato: round fruit, thick skin, 65–70 days to first picking. Good for the Bogura cold stores and for the Mahasthan road market.",
    usage: {
      soil: "Raised beds of sandy loam with well-rotted cowdung. Never plant in last year's tomato plot.",
      timing: "Nursery in late September, transplant at 25 days, pick from late December to March.",
      irrigation: "Drip or channel at 5–7 day gaps. Keep water off the fruit and stop before picking.",
      },
    warnings: [
      "Protective gear when spraying: gloves, mask and long sleeves.",
      "Stake plants before flowering; fruit touching wet soil rots.",
      "Seed is treated — wash hands after sowing, keep away from children."
    ],
    stock: 90,
    rating: 4.6,
    sold: 810,
    image: "https://images.unsplash.com/photo-1595475207225-428b62bda831?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "brinjal-bari11",
    name: "BARI begun-11 brinjal seed",
    nameBn: "বারি বেগুন-১১",
    brand: "BARI · Gazipur",
    type: "Seed",
    crop: "vegetables",
    season: "kharif",
    tagline: "Long purple fruit, heavy set through the monsoon.",
    packSizes: [
      { id: "10g", size: "10 g", price: 220, unit: "g", note: "Raises 1,800 seedlings" },
      { id: "25g", size: "25 g", price: 510, unit: "g", note: "Half bigha" }
    ],
    seedRatePerBigha: 0.06,
    germination: 90,
    purity: 97,
    description:
      "A kharif brinjal that keeps setting fruit in humid weather. Shiny purple skin, fewer seeds inside, and it picks over a long window so you can sell little and often.",
    usage: {
      soil: "Sandy loam with compost; plant on 60 cm raised beds so rain drains away.",
      timing: "Nursery in May, transplant late June, first harvest from August.",
      irrigation: "Water in the morning, never in the evening, to keep fruit rot down."
    },
    warnings: [
      "Remove and burn fruit borer affected shoots — do not leave them on the bed.",
      "Wear gloves while pruning; the spines irritate skin.",
      "Do not sow brinjal in the same bed two seasons running."
    ],
    stock: 68,
    rating: 4.4,
    sold: 390,
    image: "https://images.unsplash.com/photo-1524594152303-9fd13543fe6e?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "bari-mung6",
    name: "BARI mung-6 seed",
    nameBn: "বারি মুগ-৬",
    brand: "Pulses Research Centre, Ishwardi",
    type: "Seed",
    crop: "pulses",
    season: "kharif",
    tagline: "Sixty days from sowing to a paid crop.",
    packSizes: [
      { id: "2kg", size: "2 kg", price: 380, unit: "kg", note: "One bigha" },
      { id: "5kg", size: "5 kg", price: 900, unit: "kg", note: "Two bigha" }
    ],
    seedRatePerBigha: 1.5,
    germination: 93,
    purity: 98,
    description:
      "Short duration mung that fits between aman harvest and boro planting. Fixes nitrogen for the next crop, and the pods dry evenly for a clean thresh.",
    usage: {
      soil: "Light loam, well drained. Broadcast on the residual moisture after aman.",
      timing: "Sow mid-February to mid-March; harvest at 60–65 days.",
      irrigation: "One irrigation at flowering if there is no rain for 15 days."
    },
    warnings: [
      "Pick pods in two rounds so they do not split in the field.",
      "Yellow mosaic spreads by whitefly — keep the field clean of weeds.",
      "Store seed with a neem leaf layer, not with insecticide tablets."
    ],
    stock: 44,
    rating: 4.5,
    sold: 275,
    image: "https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "bari-sarisha14",
    name: "BARI sarisha-14 mustard seed",
    nameBn: "বারি সরিষা-১৪",
    brand: "Oilseed Research Centre, Gazipur",
    type: "Seed",
    crop: "oilseed",
    season: "rabi",
    tagline: "Golden field in 80 days, oil in the pot by Falgun.",
    packSizes: [
      { id: "1kg", size: "1 kg", price: 240, unit: "kg", note: "Sows 1½ bigha" },
      { id: "3kg", size: "3 kg", price: 660, unit: "kg", note: "Half acre" }
    ],
    seedRatePerBigha: 0.6,
    germination: 94,
    purity: 98,
    description:
      "A short mustard that fits between aman harvest and boro planting, with good oil content and tolerance to alternaria in cool weather. Seed is sieved and tested before bagging.",
    usage: {
      soil: "Loam to clay loam; sow on the moisture after aman rice is cut.",
      timing: "Sow 1–20 November, harvest when 70% of pods turn yellow.",
      irrigation: "One irrigation at 25–30 days, then stop."
    },
    warnings: [
      "Aphids arrive with the fog — inspect undersides of leaves weekly.",
      "Do not thresh wet; seed cracks and loses oil value.",
      "Keep the seed bag out of sunlight; heat kills oilseed germ."
    ],
    stock: 57,
    rating: 4.6,
    sold: 520,
    image: "https://images.unsplash.com/photo-1508747703725-719777637510?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "potato-diamant",
    name: "Diamant potato seed tuber",
    nameBn: "ডায়মন্ড আলু বীজ",
    brand: "Certified cold-store lot · Bogura",
    type: "Seed",
    crop: "potato",
    season: "rabi",
    tagline: "Graded tubers, 30–45 g, sprouted and ready.",
    packSizes: [
      { id: "25kg", size: "25 kg", price: 1150, unit: "kg", note: "¼ bigha" },
      { id: "50kg", size: "50 kg", price: 2200, unit: "kg", note: "Half bigha" },
      { id: "100kg", size: "100 kg", price: 4300, unit: "kg", note: "Full bigha" }
    ],
    seedRatePerBigha: 110,
    germination: 95,
    purity: 97,
    description:
      "Diamant seed tubers from a certified cold store in Bogura, graded 30–45 g with one strong sprout each. Collected fresh the day you order; we can split a crate with a neighbour if you need less.",
    usage: {
      soil: "Loose sandy loam, deep ploughing; ridge 15 cm high before planting.",
      timing: "Plant 10 November – 10 December, earth up at 25 and 40 days.",
      irrigation: "First light irrigation after sprouting, then at stolon and tuber fill. Stop three weeks before harvest."
    },
    warnings: [
      "Never cut tubers unless you can cure the cut for 48 hours.",
      "Keep tubers in a cool dark store; green skin means solanine, not seed.",
      "Do not carry seed from a blighted plot to a clean field."
    ],
    stock: 12,
    rating: 4.5,
    sold: 340,
    image: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=800&q=78&auto=format&fit=crop"
  }
);

/* ---- FERTILISER, BIO-PESTICIDE, TOOLS ------------------------------------
   Crop "all" means the item is not tied to one crop: the grids show it under
   every crop filter, and the dosage calculator uses its rate per bigha.     */

PRODUCTS.push(
  {
    id: "tsp-50kg",
    name: "TSP fertiliser, 50 kg sack",
    nameBn: "টিএসপি সার",
    brand: "Government-approved dealer stock",
    type: "Fertiliser",
    crop: "all",
    season: "all",
    tagline: "Phosphorus for root strength — put it in the soil, not on top.",
    packSizes: [
      { id: "25kg", size: "25 kg", price: 1340, unit: "kg", note: "Half sack" },
      { id: "50kg", size: "50 kg", price: 2600, unit: "kg", note: "Full sack" }
    ],
    seedRatePerBigha: 11,
    germination: null,
    purity: 0,
    analysis: "P₂O₅ 46%",
    description:
      "Granular triple super phosphate in the standard 50 kg sack, with lot marks intact. Phosphorus does not move through the soil, so it goes in the furrow at final ploughing rather than on the surface.",
    usage: {
      soil: "Apply in the row at final land preparation, 5–8 cm below seed depth.",
      timing: "One basal dose per crop. For boro rice, mix into the puddled mud before transplanting.",
      irrigation: "Needs soil moisture to dissolve — irrigate within two days of application."
    },
    warnings: [
      "Not applicable: harvest and germination percentages are not meaningful for fertiliser.",
      "Never mix TSP with urea in the same handful — nitrogen escapes as gas.",
      "Wear gloves; store the sack on wooden planks, dry, away from seed."
    ],
    stock: 120,
    rating: 4.7,
    sold: 2150,
    image: "https://images.unsplash.com/photo-1621460248083-6271cc4437a8?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "urea-50kg",
    name: "Urea fertiliser, 50 kg sack",
    nameBn: "ইউরিয়া সার",
    brand: "Government-approved dealer stock",
    type: "Fertiliser",
    crop: "all",
    season: "all",
    tagline: "Split the dose — one big handful wastes half of it.",
    packSizes: [
      { id: "25kg", size: "25 kg", price: 680, unit: "kg", note: "Half sack" },
      { id: "50kg", size: "50 kg", price: 1320, unit: "kg", note: "Full sack" }
    ],
    seedRatePerBigha: 30,
    germination: null,
    purity: 0,
    analysis: "N 46%",
    description:
      "Prilled urea at the dealer price, weighed in front of you. Nitrogen is the crop's fuel but it also evaporates and washes away, so three small top dresses beat one heavy application every time.",
    usage: {
      soil: "Top dress into moist soil, then close the water. For upland crops, band it and cover with earth.",
      timing: "Rice: after transplanting, at tillering and at panicle initiation. Wheat: at crown root and booting.",
      irrigation: "Apply to a drained field then re-flood the next morning; this locks the nitrogen in."
    },
    warnings: [
      "Not applicable: germination and purity are seed measures.",
      "Do not store urea in the same room as seed — the vapour kills germ.",
      "Keep dry; a damp sack sets into a hard lump you will struggle to break."
    ],
    stock: 200,
    rating: 4.6,
    sold: 3480,
    image: "https://images.unsplash.com/photo-1615811361523-6bd03d7748e7?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "mop-50kg",
    name: "MOP (potash) fertiliser, 50 kg",
    nameBn: "এমওপি সার",
    brand: "Government-approved dealer stock",
    type: "Fertiliser",
    crop: "all",
    season: "all",
    tagline: "Potash fills the grain and stiffens the stem.",
    packSizes: [
      { id: "25kg", size: "25 kg", price: 1040, unit: "kg", note: "Half sack" },
      { id: "50kg", size: "50 kg", price: 2020, unit: "kg", note: "Full sack" }
    ],
    seedRatePerBigha: 9,
    germination: null,
    purity: 0,
    analysis: "K₂O 60%",
    description:
      "Muriate of potash in granular form. Potash is what stops a heavy paddy from going down in the last storm, and what fills the grain you actually sell.",
    usage: {
      soil: "Half at final ploughing, half at panicle initiation for rice; full basal for potato.",
      timing: "Do not leave it for the last week — the plant needs potash before flowering.",
      irrigation: "Apply into moist soil and irrigate lightly."
    },
    warnings: [
      "Not applicable: germination and purity are seed measures.",
      "Keep away from seed bags and out of children's reach.",
      "Store under cover; the granule cakes in humid corners."
    ],
    stock: 96,
    rating: 4.5,
    sold: 1120,
    image: "https://images.unsplash.com/photo-1471193945509-9ad0617afabf?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "trichoderma-1kg",
    name: "Trichoderma bio-fungicide, 1 kg",
    nameBn: "ট্রাইকোডার্মা",
    brand: "BARI formulated · local lab packed",
    type: "Bio-pesticide",
    crop: "all",
    season: "all",
    tagline: "A living guard against soil rot — mix it with cowdung, not urea.",
    packSizes: [
      { id: "1kg", size: "1 kg", price: 220, unit: "kg", note: "Treats 1 bigha" },
      { id: "5kg", size: "5 kg", price: 950, unit: "kg", note: "Farm pack" }
    ],
    seedRatePerBigha: 1,
    germination: null,
    purity: 0,
    description:
      "Trichoderma harzianum on a rice-bran carrier, live count checked at packing. Used as a soil and seedbed treatment against foot rot, damping off and seedling blight. It works slowly and steadily, so mix it in 10–15 days before planting.",
    usage: {
      soil: "Mix 1 kg with 20 kg well-rotted cowdung, keep it damp and shaded for 5 days, then broadcast.",
      timing: "Before planting or with the first irrigation. Repeat after 30 days in badly affected plots.",
      irrigation: "Water the treated bed lightly; standing water drowns the fungus."
    },
    warnings: [
      "Protective gear: mask and gloves while mixing the powder.",
      "Never mix with chemical fungicide — it kills the living culture.",
      "Use within six months of the packing date and keep it out of direct sun."
    ],
    stock: 64,
    rating: 4.4,
    sold: 480,
    image: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "neem-oil-500",
    name: "Cold-pressed neem oil, 500 ml",
    nameBn: "নিম তেল",
    brand: "Local cold-press · Rajshahi",
    type: "Bio-pesticide",
    crop: "all",
    season: "all",
    tagline: "Spray in the evening; the bees are asleep then.",
    packSizes: [
      { id: "250ml", size: "250 ml", price: 260, unit: "ml", note: "Kitchen garden" },
      { id: "500ml", size: "500 ml", price: 450, unit: "ml", note: "Half bigha" },
      { id: "1L",    size: "1 L",    price: 820, unit: "ml", note: "Full bigha" }
    ],
    seedRatePerBigha: 0.4,
    germination: null,
    purity: 0,
    description:
      "Neem oil with its natural azadirachtin kept intact by cold pressing. It does not knock insects down in minutes the way a chemical does; it stops them feeding and breeding, so the crop stays clean and the beneficial insects survive.",
    usage: {
      soil: "Not a soil product. Foliar spray only.",
      timing: "Spray early morning or after 5 pm, every 7–10 days while the pest is active.",
      irrigation: "Mix 3 ml oil + 1 ml liquid soap per litre of water. Soap is essential — oil alone will not spread."
    },
    warnings: [
      "Protective gear: gloves and eye cover while mixing.",
      "Do not spray at midday; leaf burn is common in strong sun.",
      "Keep the bottle closed, out of light, and away from drinking water."
    ],
    stock: 82,
    rating: 4.3,
    sold: 640,
    image: "https://images.unsplash.com/photo-1595351298020-038700609878?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "pheromone-trap",
    name: "Pheromone trap with 3 lures",
    nameBn: "ফেরোমন ফাঁদ",
    brand: "Agro-tech pack",
    type: "Tool",
    crop: "all",
    season: "all",
    tagline: "Ten traps a bigha tells you when to spray.",
    packSizes: [
      { id: "1set",  size: "1 trap",  price: 180, unit: "set", note: "With 3 lures" },
      { id: "10set", size: "10 traps", price: 1600, unit: "set", note: "One bigha kit" }
    ],
    seedRatePerBigha: 10,
    germination: null,
    purity: 0,
    description:
      "A funnel trap with three moth lures for fruit borer and shoot borer. Hang it 30 cm above the crop and count the catch twice a week — the count tells you whether a spray is actually needed.",
    usage: {
      soil: "Not applicable — the trap hangs above the canopy on a bamboo stick.",
      timing: "Set traps as soon as flowering starts, replace the lure every 30 days.",
      irrigation: "Not affected by watering; keep the funnel clear of leaves and dead moths."
    },
    warnings: [
      "Not applicable: germination and purity do not apply to a trap.",
      "Store lures in the sealed foil pouch; they dry out in open air.",
      "Do not apply insecticide within 3 metres of a trap — it scares the moths off."
    ],
    stock: 35,
    rating: 4.2,
    sold: 290,
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "knapsack-sprayer-16l",
    name: "Knapsack sprayer, 16 litre",
    nameBn: "নেপস্যাক স্প্রে মেশিন",
    brand: "Brass nozzle · 12-month parts service",
    type: "Tool",
    crop: "all",
    season: "all",
    tagline: "Sturdy tank, brass nozzle, spare washers in the box.",
    packSizes: [
      { id: "16l", size: "16 L", price: 2450, unit: "pc", note: "Standard lever" },
      { id: "16lx", size: "16 L + spare kit", price: 2850, unit: "pc", note: "With seals and nozzle" }
    ],
    seedRatePerBigha: 0,
    germination: null,
    purity: 0,
    description:
      "A lever-action knapsack sprayer with a brass adjustable nozzle, wide shoulder straps and a filter that actually comes apart for cleaning. We test the pressure and every seal at the counter before the box leaves the shop.",
    usage: {
      soil: "Not applicable.",
      timing: "Rinse the tank with clean water and a drop of soap after every use.",
      irrigation: "Not applicable. Keep the pump leather oiled between seasons."
    },
    warnings: [
      "Protective gear: gloves, mask, goggles and full sleeves for every spray.",
      "Never clean a sprayer nozzle with your mouth.",
      "Store empty, upside down, out of children's reach — never above seed bags."
    ],
    stock: 18,
    rating: 4.6,
    sold: 210,
    image: "https://images.unsplash.com/photo-1560493676-04071c5f467b?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "battery-sprayer-16l",
    name: "Battery sprayer, 16 litre",
    nameBn: "ব্যাটারি স্প্রে মেশিন",
    brand: "Rechargeable 12V · 6-hour run",
    type: "Tool",
    crop: "all",
    season: "all",
    tagline: "No pumping, no tired shoulder by noon.",
    packSizes: [
      { id: "16l",  size: "16 L", price: 4200, unit: "pc", note: "One battery" },
      { id: "16l2", size: "16 L + extra battery", price: 4950, unit: "pc", note: "For full day work" }
    ],
    seedRatePerBigha: 0,
    germination: null,
    purity: 0,
    description:
      "A 12 volt battery sprayer that holds pressure by itself, with four nozzle tips for paddy, vegetables and orchard work. Charges from any 220 V socket in about four hours and runs most of a working day.",
    usage: {
      soil: "Not applicable.",
      timing: "Charge fully before the first use of the season; top up after each day's spray.",
      irrigation: "Not applicable. Do not use the tank for anything other than spray solution."
    },
    warnings: [
      "Protective gear: mask, gloves and eye cover — battery sprayers make a fine mist that drifts.",
      "Never charge near the seed store or in a damp room.",
      "Do not leave the battery flat for months; it will not come back."
    ],
    stock: 9,
    rating: 4.5,
    sold: 130,
    image: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800&q=78&auto=format&fit=crop"
  },
  {
    id: "hand-weeder",
    name: "Hand weeder and seed drill set",
    nameBn: "হাত মই ও বীজ বপন যন্ত্র",
    brand: "Local blacksmith · Bogura",
    type: "Tool",
    crop: "all",
    season: "all",
    tagline: "Line sowing and weeding with one small tool.",
    packSizes: [
      { id: "set", size: "1 set", price: 520, unit: "pc", note: "Weeder + drill" },
      { id: "pair", size: "2 sets", price: 980, unit: "pc", note: "Share with a neighbour" }
    ],
    seedRatePerBigha: 0,
    germination: null,
    purity: 0,
    description:
      "A light hand weeder with a hardened blade and a short seed drill for line sowing mustard, mung and leafy greens. Repairable at any bazar workshop, which is why we stock it.",
    usage: {
      soil: "Works best when the soil surface is dry for a day after irrigation.",
      timing: "First weeding at 20–25 days; line sowing saves seed and labour both.",
      irrigation: "Not applicable."
    },
    warnings: [
      "Sharp blade — keep the sheath on while carrying it home.",
      "Oil the blade after use to stop rust in the rainy season.",
      "Wear footwear while weeding on wet soil."
    ],
    stock: 47,
    rating: 4.3,
    sold: 360,
    image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800&q=78&auto=format&fit=crop"
  }
);

/* ---- ADVISORY ------------------------------------------------------------
   Field-notebook notes by crop. The landing page renders these as an
   accordion; the product page links to the matching note.                   */

const ADVISORY = [
  {
    crop: "rice",
    cropName: "Rice / ধান",
    season: "rabi",
    sowing: "Boro seedbed 10–20 November. Soak seed 24 hours, drain, keep warm under polythene for 48 hours until the white tip shows.",
    spacing: "20 × 15 cm for boro, 25 × 15 cm for aman. Two seedlings per hill, no more.",
    irrigation: "Keep 2–3 cm for the first two weeks, raise to 5 cm at tillering, drain the field 10 days before harvest.",
    pests: ["Stem borer", "Brown plant hopper", "Blast in cold spells", "Rice hispa"],
    note: "Cold fog in Poush is the real enemy, not insects. Warm water, warm seedbed, and do not top-dress urea in a cold week."
  },
  {
    crop: "wheat",
    cropName: "Wheat / গম",
    season: "rabi",
    sowing: "Sow 15 November – 5 December in lines 20 cm apart. After 10 December, add 2 kg seed per bigha to cover the lost tillering.",
    spacing: "Line sowing at 20 cm, seed 4–5 cm deep. Broadcast sowing loses about a fifth of the seed.",
    irrigation: "Three irrigations: 20 days (crown root), 45 days (booting), 70 days (grain fill). Stop after that.",
    pests: ["Leaf rust", "Aphid", "Termite in dry soil", "Weed competition"],
    note: "Wheat pays for good land preparation. Two extra ploughings and a level field are worth more than an extra bag of urea."
  },
  {
    crop: "maize",
    cropName: "Maize / ভুট্টা",
    season: "rabi",
    sowing: "Ridge sowing mid-November to early December. Two seeds per hole, thin to one at 12 days.",
    spacing: "60 × 20 cm on ridges. Keep the ridge height at 12–15 cm so monsoon rain cannot sit on the roots.",
    irrigation: "Irrigate at knee-high, tasselling and grain fill. Never flood the ridge tops.",
    pests: ["Fall armyworm", "Stem borer", "Downy mildew", "Rat damage in cobs"],
    note: "Check the whorl of ten plants twice a week from day 15. Fall armyworm is easy to hand-pick early and very hard to control late."
  },
  {
    crop: "jute",
    cropName: "Jute / পাট",
    season: "kharif",
    sowing: "Sow late March to mid-April on moisture. Thin at 15 days to one plant every 8–10 cm.",
    spacing: "Line sowing 25 cm between rows. Crowded jute grows tall and thin with weak fibre.",
    irrigation: "Usually rain-fed; one light irrigation at 30 days if Falgun stays dry.",
    pests: ["Jute hairy caterpillar", "Stem weevil", "Mite in dry heat", "Root rot in waterlogging"],
    note: "Harvest at 110 days, not 130. Late jute gives coarse fibre and the price drops at the depot."
  },
  {
    crop: "vegetables",
    cropName: "Vegetables / সবজি",
    season: "all",
    sowing: "Rabi vegetables from late September in raised nursery beds; kharif vegetables from May with a polythene rain shelter for the first ten days.",
    spacing: "Tomato 60 × 40 cm, brinjal 60 × 60 cm, okra 45 × 30 cm. Stake tall crops before flowering.",
    irrigation: "Water in the morning, 5–7 day gaps, drip if you have it. Stop watering 3 days before picking.",
    pests: ["Fruit and shoot borer", "Whitefly and virus", "Late blight in fog", "Root knot nematode"],
    note: "Rotate families: after tomato or brinjal, sow a cereal. Three seasons of the same bed is how nematodes take over."
  },
  {
    crop: "potato",
    cropName: "Potato / আলু",
    season: "rabi",
    sowing: "Plant 10 November – 10 December, 30–45 g tubers, 5 cm deep, one strong sprout each.",
    spacing: "60 × 20 cm on ridges 15 cm high. Earth up at 25 and 40 days.",
    irrigation: "Light irrigation after sprouting, then at stolon formation and tuber fill. Stop three weeks before harvest.",
    pests: ["Late blight", "Early blight", "Cutworm", "Aphid as virus carrier"],
    note: "Late blight arrives with fog after a warm day. If the forecast shows fog for three nights, spray before the first lesion, not after."
  }
];

/* ---- DEALERS -------------------------------------------------------------- */

const DEALERS = [
  { district: "Bogura",    name: "Matrir Maati Agro",        phone: "8801817807594", address: "Sadar Bazar, beside the old grain market", hours: "Sat–Thu 8:00–20:00", stock: "Seed, fertiliser, tools" },
  { district: "Bogura",    name: "Sherpur Seed Corner",      phone: "8801711223344", address: "Sherpur bus stand, west row, shop 7",      hours: "Sat–Thu 9:00–19:00", stock: "Seed, bio-pesticide" },
  { district: "Naogaon",   name: "Niamatpur Krishi Ghar",    phone: "8801722334455", address: "Niamatpur bazar, main road, Naogaon",         hours: "Sat–Thu 8:30–20:00", stock: "Seed, fertiliser" },
  { district: "Sirajganj", name: "Jamuna Beej Bhandar",      phone: "8801733445566", address: "Shahjadpur ghat road, Sirajganj",            hours: "Sat–Fri 8:00–19:00", stock: "Seed, tools" },
  { district: "Rangpur",   name: "Uttara Krishi Seba",       phone: "8801744556677", address: "Station Road, Rangpur Sadar",                hours: "Sat–Thu 9:00–20:30", stock: "Fertiliser, sprayers" },
  { district: "Rajshahi",  name: "Padma Agro Centre",        phone: "8801755667788", address: "Shaheb Bazar, Rajshahi",                     hours: "Sat–Thu 9:00–20:00", stock: "Seed, fertiliser, tools" },
  { district: "Jashore",   name: "Chashi Bandhu Agro",       phone: "8801766778899", address: "Monirampur bus stand, Jashore",              hours: "Sat–Thu 8:00–19:30", stock: "Vegetable seed, bio-pesticide" }
];

const DISTRICTS = [
  "Bogura", "Dhaka", "Jashore", "Khulna", "Naogaon", "Natore", "Pabna", "Rajshahi",
  "Rangpur", "Sirajganj", "Dinajpur", "Gaibandha", "Jamalpur", "Kushtia", "Faridpur",
  "Mymensingh", "Comilla", "Chattogram", "Sylhet", "Barishal", "Other district"
];

/* ---- FARMER STORIES -------------------------------------------------------
   Farmer-reported observations, not an advertised guarantee. Keep the numbers
   as the farmer gave them and say so on the page.                           */

const STORIES = [
  {
    farmer: "Abdul Malek",
    district: "Sherpur, Bogura",
    crop: "Boro rice",
    land: "3 bigha",
    detail: "Used BRRI dhan28 seed from our Rahi lot and split his urea into three doses instead of two.",
    result: "Reported 18 more maunds from the same land as last year.",
    quote: "The seed test slip was shown to me before I paid. That is why I came back.",
    avatar: "https://i.pravatar.cc/120?img=52"
  },
  {
    farmer: "Rokeya Begum",
    district: "Niamatpur, Naogaon",
    crop: "Tomato",
    land: "1½ bigha",
    detail: "Raised beds, staking before flowering and neem oil every eight days instead of a weekly chemical spray.",
    result: "Reported a longer picking window and less fruit rot in fog.",
    quote: "I spent less on spray this season and picked for two extra weeks.",
    avatar: "https://i.pravatar.cc/120?img=45"
  },
  {
    farmer: "Shahjahan Ali",
    district: "Shahjadpur, Sirajganj",
    crop: "Tossa jute",
    land: "4 bigha",
    detail: "O-9897 seed on lines, harvested at 112 days instead of letting it stand to 130.",
    result: "Reported better fibre grade at the depot in Tarash.",
    quote: "Cutting early felt wrong. The price at the depot proved it right.",
    avatar: "https://i.pravatar.cc/120?img=33"
  },
  {
    farmer: "Mizanur Rahman",
    district: "Sadar, Rangpur",
    crop: "Maize",
    land: "2 bigha",
    detail: "Ridge planting with a pheromone trap on each bigha and a scout walk every third day.",
    result: "Reported only one insecticide spray in the whole season.",
    quote: "Ten traps and a walk in the morning. The spray bottle stayed on the shelf.",
    avatar: "https://i.pravatar.cc/120?img=15"
  }
];

/* ---- FAQ ------------------------------------------------------------------ */

const FAQS = [
  {
    q: "How do I order?",
    a: "Put what you need in the basket, then open the order page. Fill in your name, phone, village and district, choose delivery and payment, and press the WhatsApp button. The message is already written for you — press send in WhatsApp and we confirm from the shop. Nothing is charged on this website."
  },
  {
    q: "Is the seed certified?",
    a: "Yes. Every seed lot comes with a test slip for germination and purity, and we keep the slip at the counter. If you want the lot number before you pay, ask on WhatsApp and we will send a photo of the bag and the slip."
  },
  {
    q: "How is delivery charged?",
    a: "৳80 inside Dhaka city and ৳150 to any other district. Delivery is free once your basket reaches ৳3,000. Seed and fertiliser travel by bus parcel or local courier; we send the bus name and parcel number on WhatsApp."
  },
  {
    q: "How much seed do I need for my land?",
    a: "Use the dosage calculator on any product page: enter your area in bigha, acre or decimal and it converts using the shop's own unit settings, then multiplies by the seed rate per bigha. It is a guide — your soil and spacing can change the number."
  },
  {
    q: "Can I return seed?",
    a: "Sealed, unopened bags can come back within 7 days with the invoice. Opened seed cannot be returned, because we cannot resell it responsibly. Damaged or wrong items are replaced at our cost — send a photo on WhatsApp the same day."
  },
  {
    q: "Do you give advice if I buy nothing?",
    a: "Yes. Call or WhatsApp during shop hours and describe the crop, the age of the plant and what you see. We will tell you what we would do on our own land. If the answer needs a field visit, we will say so honestly."
  }
];

/* ---- SHARED PAGE ASSETS --------------------------------------------------- */

const ASSETS = {
  heroFarmer: "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=1100&q=80&auto=format&fit=crop",
  heroField: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1400&q=75&auto=format&fit=crop",
  seasonRabi: "https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=700&q=75&auto=format&fit=crop",
  seasonKharif: "https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=700&q=75&auto=format&fit=crop",
  advisory: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=900&q=75&auto=format&fit=crop",
  packet: "https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=700&q=75&auto=format&fit=crop",
  fallback: "/assets/img/fallback.svg"
};

/* ---- SMALL HELPERS (used by every page) ----------------------------------- */

const CATALOG = {
  seasons: SEASONS,
  crops: CROPS,
  products: PRODUCTS,
  advisory: ADVISORY,
  dealers: DEALERS,
  districts: DISTRICTS,
  stories: STORIES,
  faqs: FAQS,
  assets: ASSETS,

  product: function (id) {
    for (var i = 0; i < PRODUCTS.length; i++) {
      if (PRODUCTS[i].id === id) return PRODUCTS[i];
    }
    return null;
  },

  crop: function (id) {
    for (var i = 0; i < CROPS.length; i++) {
      if (CROPS[i].id === id) return CROPS[i];
    }
    return { id: id, name: id, localName: "", icon: "sprout" };
  },

  season: function (id) {
    for (var i = 0; i < SEASONS.length; i++) {
      if (SEASONS[i].id === id) return SEASONS[i];
    }
    return SEASONS[0];
  },

  advisoryFor: function (cropId) {
    for (var i = 0; i < ADVISORY.length; i++) {
      if (ADVISORY[i].crop === cropId) return ADVISORY[i];
    }
    return null;
  },

  /* Products that match a season + crop filter, newest data first. */
  filter: function (season, crop, type, query) {
    var q = (query || "").trim().toLowerCase();
    return PRODUCTS.filter(function (p) {
      var cropOk = !crop || crop === "all" || p.crop === crop || p.crop === "all";
      var seasonOk = !season || season === "all" || p.season === season || p.season === "all";
      var typeOk = !type || type === "all" || p.type === type;
      var queryOk = !q ||
        (p.name + " " + p.brand + " " + p.tagline + " " + p.type).toLowerCase().indexOf(q) !== -1;
      return cropOk && seasonOk && typeOk && queryOk;
    });
  },

  types: ["Seed", "Fertiliser", "Bio-pesticide", "Tool"]
};

/* Globals the other scripts expect. */
window.SEASONS = SEASONS;
window.CROPS = CROPS;
window.PRODUCTS = PRODUCTS;
window.ADVISORY = ADVISORY;
window.DEALERS = DEALERS;
window.STORIES = STORIES;
window.FAQS = FAQS;
window.ASSETS = ASSETS;
window.CATALOG = CATALOG;
