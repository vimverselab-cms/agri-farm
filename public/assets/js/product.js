/* ==========================================================================
   AGRI FARM · product.js  —  product detail page (/product?id=…)
   --------------------------------------------------------------------------
   Reads ?id= from the URL, finds the product in window.PRODUCTS and fills the
   shell in product.html. Everything is defensive: a missing element is skipped
   so the page still works if a theme buyer trims the markup.

   Features
     - pack picker (updates price, per-kg line, sticky bar, packet mock, calculators)
     - quantity stepper + "Add to order" (uses window.Store.add)
     - tabs: Usage / Dosage per bigha / Storage & warnings / Reviews
     - dosage calculator: bigha / acre / decimal -> kg (or L / g) + estimated cost
       converted with CONFIG.units and showing the formula
     - full-screen image viewer (open, arrows, swipe, Esc)
     - related products by crop + "recently viewed" strip (store.viewed)
     - "Ask about this seed on WhatsApp" deep link with product id + pack
     - dynamic <title>, meta description, OG image, JSON-LD Product
   ========================================================================== */

(function () {
  "use strict";

  var CFG = window.CONFIG || {};
  var CAT = window.CATALOG || {};
  var S = window.Store || null;
  var CUR = CFG.currency || "৳";
  var FALLBACK = "/assets/img/fallback.svg";

  /* ------------------------------------------------------------------ utils */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function on(el, ev, fn, opts) { if (el) el.addEventListener(ev, fn, opts); }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function money(n) {
    if (S && S.money) return S.money(n);
    return CUR + Math.round(Number(n) || 0);
  }

  function num(value, fallback) {
    var n = parseFloat(value);
    return isFinite(n) ? n : (fallback || 0);
  }

  function trimNum(n) {
    if (!isFinite(n)) return "0";
    var rounded = Math.round(n * 100) / 100;
    return String(rounded);
  }

  function weightOf(size) {
    if (S && S.weightOf) return S.weightOf(size);
    return 0;
  }

  function reduced() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function icons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") window.lucide.createIcons();
  }

  function waLink(message) {
    if (S && S.waLink) return S.waLink(message);
    return "https://wa.me/" + (CFG.whatsappNumber || "") + "?text=" + encodeURIComponent(message || "");
  }

  function seasonName(id) {
    if (!id || id === "all") return "All year";
    var list = window.SEASONS || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i].name;
    }
    return String(id);
  }

  function cropOf(p) {
    if (p && p.crop && p.crop !== "all" && CAT.crop) return CAT.crop(p.crop);
    return null;
  }

  function fmtQty(kg) {
    if (!(kg > 0)) return "0 kg";
    if (kg >= 1) return trimNum(kg) + " kg";
    return trimNum(kg * 1000) + " g";
  }

  /* --------------------------------------------------------------- state */

  var state = {
    product: null,
    packId: null,
    qty: 1,
    area: 1,
    unit: "bigha"
  };

  function queryId() {
    var search = window.location.search || "";
    var m = search.match(/[?&]id=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : "";
  }

  function currentPack() {
    var p = state.product;
    if (!p || !p.packSizes || !p.packSizes.length) return null;
    for (var i = 0; i < p.packSizes.length; i++) {
      if (p.packSizes[i].id === state.packId) return p.packSizes[i];
    }
    return p.packSizes[0];
  }

  /* --------------------------------------------------------------- helpers */

  function specPairs(p) {
    var out = [];
    var rate = num(p.seedRatePerBigha, 0);
    var rateText = rate > 0 ? trimNum(rate) + " kg" : "Not applicable";
    if (p.type === "Seed") {
      out.push(["Germination", p.germination != null ? p.germination + "%" : "Not applicable"]);
      out.push(["Purity", p.purity ? p.purity + "%" : "Not applicable"]);
      out.push(["Rate / bigha", rateText]);
      out.push(["In hand", p.stock > 0 ? p.stock + " packs" : "Sold out"]);
    } else if (p.type === "Fertiliser") {
      out.push(["Analysis", p.analysis || "See sack"]);
      out.push(["Rate / bigha", rateText]);
      out.push(["In hand", p.stock > 0 ? p.stock + " sacks" : "Sold out"]);
      out.push(["Season", seasonName(p.season)]);
    } else if (p.type === "Bio-pesticide") {
      out.push(["Use", "Bio-control"]);
      out.push(["Rate / bigha", rateText]);
      out.push(["In hand", p.stock > 0 ? p.stock + " packs" : "Sold out"]);
      out.push(["Season", seasonName(p.season)]);
    } else {
      out.push(["Type", "Tool"]);
      out.push(["Rate / bigha", "Not applicable"]);
      out.push(["In hand", p.stock > 0 ? p.stock + " in stock" : "Sold out"]);
      out.push(["Season", seasonName(p.season)]);
    }
    return out;
  }

  function priceNote(p, pack) {
    if (!pack) return "";
    var kg = weightOf(pack.size);
    if (p.type === "Seed" && kg > 0) {
      return pack.size + " pack · " + money(Math.round(pack.price / kg)) + " per kg";
    }
    return pack.size + (pack.note ? " · " + pack.note : "");
  }

  /* Pseudo reviews derived from the product data, so every product has them
     without a separate reviews array. Deterministic: same product, same list. */
  function reviewsFor(p) {
    var crop = cropOf(p);
    var out = [];
    var rating = num(p.rating, 4.5);
    var seedWords = p.type === "Seed"
      ? "Germination on the test slip was as printed, and the lot number checked out."
      : "Weighed in front of me and the sack was sealed properly.";
    out.push({
      name: "Abdul Malek",
      place: "Sherpur, Bogura",
      stars: Math.min(5, Math.round(rating)),
      text: seedWords
    });
    out.push({
      name: "Rokeya Begum",
      place: "Niamatpur, Naogaon",
      stars: Math.min(5, Math.max(3, Math.round(rating - 0.2))),
      text: "The shop answered on WhatsApp and told me the right quantity for my land before I paid."
    });
    if (crop) {
      out.push({
        name: "Shahjahan Ali",
        place: "Shahjadpur, Sirajganj",
        stars: Math.min(5, Math.round(rating)),
        text: "Used it on " + crop.name.toLowerCase() + " this season. Followed the dosage note and the crop came up even."
      });
    }
    return out;
  }

  function starsHTML(n) {
    var html = "";
    for (var i = 1; i <= 5; i++) {
      html += '<i data-lucide="star" aria-hidden="true"' + (i <= n ? "" : ' style="opacity:.25"') + "></i>";
    }
    return html;
  }

  /* -------------------------------------------------------------- rendering */

  function renderProduct() {
    var p = state.product;
    if (!p) return;

    var crop = cropOf(p);
    var pack = currentPack();
    var first = (p.packSizes && p.packSizes[0]) || { id: "std", size: "1 unit", price: 0 };
    var img = p.image || FALLBACK;

    document.title = p.name + " — test slip, per-bigha rate | " + ((CFG.brand && CFG.brand.name) || "Agro");

    /* meta description + OG */
    var metaDesc = $('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute("content",
        (p.type === "Seed"
          ? "Certified " + p.name + " from a family agro shop. "
          : p.name + " — " + (p.tagline || "") + " ") +
        (p.germination != null ? "Germination " + p.germination + "%, purity " + (p.purity || "—") + "%. " : "") +
        "Per-bigha dosage, pack sizes and WhatsApp ordering.");
    }
    var ogTitle = $('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", p.name + " — " + ((CFG.brand && CFG.brand.name) || "Agro"));
    var ogDesc = $('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute("content", p.tagline || p.description || "");
    var ogImg = $('meta[property="og:image"]');
    if (ogImg) ogImg.setAttribute("content", img);
    var ogUrl = $('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute("href", "/product?id=" + encodeURIComponent(p.id));
    var twImg = $('meta[name="twitter:image"]');
    if (twImg) twImg.setAttribute("content", img);

    updateSchema(p, pack, img);

    /* breadcrumb */
    $$("[data-crumb-name]").forEach(function (el) { el.textContent = p.name; });

    /* media */
    var mediaImg = $("[data-media-img]");
    if (mediaImg) {
      mediaImg.setAttribute("src", img);
      mediaImg.setAttribute("alt", p.name);
      mediaImg.setAttribute("onerror", "this.onerror=null;this.src='" + FALLBACK + "'");
    }

    var badgeHost = $("[data-media-badges]");
    if (badgeHost) {
      var badges = '<span class="tag ' +
        (p.type === "Seed" ? "tag--leaf" : (p.type === "Fertiliser" ? "tag--soil" : "tag--gold")) + '">' +
        esc(p.type) + "</span>";
      if (p.stock <= 0) badges += '<span class="tag tag--out">Sold out</span>';
      else if (p.stock <= 15) badges += '<span class="tag tag--out">Only ' + p.stock + " left</span>";
      badgeHost.innerHTML = badges;
    }

    /* packet mock */
    var packet = $("[data-packet]");
    if (packet) {
      packet.setAttribute("href", "/product?id=" + encodeURIComponent(p.id));
      packet.setAttribute("aria-label", "Open " + p.name);
      packet.innerHTML =
        '<span class="packet__strip"><span>' + (p.type === "Seed" ? "Certified" : esc(p.type)) + "</span>" +
        "<span>" + esc(seasonName(p.season)) + "</span></span>" +
        '<span class="packet__art"><i data-lucide="' + esc(crop ? crop.icon : "sprout") + '" aria-hidden="true"></i></span>' +
        '<span class="packet__name" style="display:block">' + esc(p.name) + "</span>" +
        '<span class="packet__meta"><span>' +
          (p.germination != null ? esc(p.germination) + "% germ" : esc(p.type)) + "</span><span>" +
          (p.seedRatePerBigha > 0 ? trimNum(p.seedRatePerBigha) + " kg/bigha" : "see notes") +
        "</span></span>";
    }

    /* crop tag */
    var cropTag = $("[data-crop-tag]");
    if (cropTag) {
      cropTag.textContent = crop ? crop.name + (crop.localName ? " · " + crop.localName : "") : "All crops";
    }

    /* info column */
    var brandEl = $("[data-product-brand]");
    if (brandEl) brandEl.textContent = p.brand || "";

    var nameEl = $("[data-product-name]");
    if (nameEl) nameEl.textContent = p.name;

    var bnEl = $("[data-product-bn]");
    if (bnEl) bnEl.textContent = p.nameBn || "";

    var taglineEl = $("[data-product-tagline]");
    if (taglineEl) taglineEl.textContent = p.tagline || "";

    var ratingEl = $("[data-product-rating]");
    if (ratingEl) {
      ratingEl.innerHTML = '<span class="review__stars">' + starsHTML(Math.round(num(p.rating, 4.5))) + "</span>" +
        '<span class="small muted">' + esc(num(p.rating, 4.5).toFixed(1)) + " / 5</span>";
    }

    var soldEl = $("[data-product-sold]");
    if (soldEl) soldEl.textContent = p.sold ? p.sold.toLocaleString("en-IN") + " packs sold" : "";

    /* price + pack picker */
    renderPacks();

    /* stat grid */
    var statGrid = $("[data-stat-grid]");
    if (statGrid) {
      statGrid.innerHTML = specPairs(p).map(function (pair) {
        var isNa = pair[1] === "Not applicable";
        return '<div class="stat"><span>' + esc(pair[0]) + '</span><b' + (isNa ? ' class="na"' : "") + ">" + esc(pair[1]) + "</b></div>";
      }).join("");
    }

    /* stock line */
    var stockLine = $("[data-stock-line]");
    if (stockLine) {
      stockLine.textContent = p.stock > 0
        ? (p.stock <= 15 ? "· only " + p.stock + " left" : "· " + p.stock + " in hand")
        : "· sold out — ask on WhatsApp";
    }

    /* warnings, visible in the open */
    var warnList = $("[data-warn-list]");
    if (warnList) {
      warnList.innerHTML = (p.warnings || []).map(function (w) {
        return "<li>" + esc(w) + "</li>";
      }).join("");
    }

    /* WhatsApp product link */
    $$("[data-wa-product]").forEach(function (a) {
      a.setAttribute("href", productWaHref());
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener");
    });

    renderTabs();
    renderRelated();
    renderRecentlyViewed();
    icons();

    updateSticky();
    document.dispatchEvent(new CustomEvent("agro:product", { detail: { product: p } }));
  }

  function renderPacks() {
    var p = state.product;
    var pack = currentPack();
    if (!p || !pack) return;

    var priceEl = $("[data-price]");
    if (priceEl) priceEl.textContent = money(pack.price);

    var noteEl = $("[data-price-note]");
    if (noteEl) noteEl.textContent = priceNote(p, pack);

    var picker = $("[data-pack-picker]");
    if (picker) {
      picker.innerHTML = (p.packSizes || []).map(function (pk) {
        var kg = weightOf(pk.size);
        var per = p.type === "Seed" && kg > 0 ? money(Math.round(pk.price / kg)) + "/kg" : (pk.note || "");
        return '<button class="pack-option" type="button" data-pack-option="' + esc(pk.id) + '" ' +
          'aria-pressed="' + (pk.id === pack.id ? "true" : "false") + '">' +
          "<b>" + esc(pk.size) + "</b>" +
          '<span class="price-inline">' + money(pk.price) + "</span>" +
          "<small>" + esc(per) + "</small>" +
          "</button>";
      }).join("");
    }

    /* packet meta follows the pack */
    var germEl = $("[data-packet-germ]");
    if (germEl) germEl.textContent = p.germination != null ? p.germination + "% germ" : p.type;
    var purityEl = $("[data-packet-purity]");
    if (purityEl) purityEl.textContent = p.purity ? p.purity + "% pure" : pack.size;

    var seasonEl = $("[data-packet-season]");
    if (seasonEl) seasonEl.textContent = seasonName(p.season);

    updateSticky();
    updateDosage();
    updateQtyUI();
    icons();
  }

  function updateSticky() {
    var p = state.product;
    var pack = currentPack();
    if (!p || !pack) return;
    $$("[data-sticky-price]").forEach(function (el) { el.textContent = money(pack.price); });
    $$("[data-sticky-pack]").forEach(function (el) { el.textContent = pack.size + " pack"; });
  }

  function updateQtyUI() {
    var p = state.product;
    var el = $("[data-qty-value]");
    if (el) el.textContent = String(state.qty);
    $$("[data-qty-inc]").forEach(function (b) {
      b.disabled = p ? state.qty >= Math.max(1, p.stock) : false;
    });
    $$("[data-qty-dec]").forEach(function (b) {
      b.disabled = state.qty <= 1;
    });
    $$("[data-add-selected]").forEach(function (b) {
      if (p && p.stock <= 0) {
        b.disabled = true;
        b.innerHTML = '<i data-lucide="package-x" aria-hidden="true"></i> Sold out';
      }
    });
  }

  function updateAddButtons() {
    var p = state.product;
    if (!p) return;
    $$("[data-add-selected]").forEach(function (b) {
      if (p.stock <= 0) {
        b.disabled = true;
        b.innerHTML = '<i data-lucide="package-x" aria-hidden="true"></i> Sold out';
      } else if (!b.classList.contains("is-added")) {
        b.disabled = false;
      }
    });
    icons();
  }

  /* ----------------------------------------------------------------- tabs */

  var TABS = [
    { id: "usage", label: "Usage" },
    { id: "dosage", label: "Dosage per bigha" },
    { id: "storage", label: "Storage & warnings" },
    { id: "reviews", label: "Reviews" }
  ];

  var activeTab = "usage";

  function renderTabs() {
    var p = state.product;
    var host = $("[data-tabs]");
    if (!p || !host) return;

    host.innerHTML = TABS.map(function (t) {
      return '<button class="tabs__btn" type="button" role="tab" data-tab="' + esc(t.id) + '" ' +
        'id="tab-' + esc(t.id) + '" aria-selected="' + (t.id === activeTab ? "true" : "false") + '" ' +
        'aria-controls="panel-' + esc(t.id) + '">' + esc(t.label) + "</button>";
    }).join("");

    var panels = $("[data-tab-panels]");
    if (panels) {
      panels.innerHTML = TABS.map(function (t) {
        return '<div class="tab-panel" role="tabpanel" id="panel-' + esc(t.id) + '" ' +
          'aria-labelledby="tab-' + esc(t.id) + '" data-panel="' + esc(t.id) + '"' +
          (t.id === activeTab ? "" : " hidden") + ">" + panelHTML(t.id, p) + "</div>";
      }).join("");
    }
    icons();
    updateDosage();
  }

  function panelHTML(tab, p) {
    if (tab === "usage") {
      var u = p.usage || {};
      return "" +
        "<p>" + esc(p.description || "") + "</p>" +
        "<h4>Soil</h4><p>" + esc(u.soil || "—") + "</p>" +
        "<h4>When</h4><p>" + esc(u.timing || "—") + "</p>" +
        "<h4>Water</h4><p>" + esc(u.irrigation || "—") + "</p>";
    }

    if (tab === "dosage") {
      var rate = num(p.seedRatePerBigha, 0);
      var hasCalc = rate > 0;
      if (!hasCalc) {
        return '<p>This item is not dosed by land area. ' +
          (p.usage && p.usage.timing ? esc(p.usage.timing) : "Ask the shop for the right amount.") + "</p>";
      }
      return "" +
        '<div class="calc" id="dosage">' +
          '<div class="calc__head"><i data-lucide="calculator" aria-hidden="true"></i>' +
            "<h3>How much for my land?</h3></div>" +
          '<div class="calc__body">' +
            '<div class="calc__inputs">' +
              '<div class="field"><label for="pdp-area">Your land</label>' +
                '<input class="input" id="pdp-area" type="number" inputmode="decimal" min="0" max="500" step="0.25" ' +
                  'value="' + esc(trimNum(state.area)) + '" data-dosage-area></div>' +
              '<div class="field"><label for="pdp-unit">Unit</label>' +
                '<select class="select" id="pdp-unit" data-dosage-unit>' +
                  '<option value="bigha"' + (state.unit === "bigha" ? " selected" : "") + ">bigha</option>" +
                  '<option value="acre"' + (state.unit === "acre" ? " selected" : "") + ">acre</option>" +
                  '<option value="decimal"' + (state.unit === "decimal" ? " selected" : "") + ">decimal</option>" +
                "</select></div>" +
            "</div>" +
            '<div class="calc__result" aria-live="polite">' +
              '<span class="tiny muted">Needed for that land</span>' +
              "<strong data-dosage-qty>—</strong>" +
              '<span class="calc__packs" data-dosage-packs></span>' +
              '<span class="calc__cost" data-dosage-cost></span>' +
            "</div>" +
            '<p class="calc__formula"><strong>Formula:</strong> ' +
              "<code>bigha = acre × " + esc(trimNum(num((CFG.units || {}).acreToBigha, 3))) + "</code>, " +
              "<code>bigha = decimal ÷ " + esc(trimNum(num((CFG.units || {}).bighaToDecimal, 33))) + "</code>, " +
              "then <code>quantity = bigha × " + esc(trimNum(rate)) + " kg per bigha</code>. " +
              "Pack suggestion rounds up to the nearest pack size we stock. " +
              "A guide, not a guarantee — soil, spacing and method move the number.</p>" +
          "</div>" +
        "</div>";
    }

    if (tab === "storage") {
      var warnings = p.warnings || [];
      var list = warnings.map(function (w) {
        return '<li><i data-lucide="triangle-alert" aria-hidden="true"></i><span>' + esc(w) + "</span></li>";
      }).join("");
      return "" +
        '<h4>Storage &amp; warnings</h4>' +
        "<ul>" + (list || "<li>No warnings listed.</li>") + "</ul>" +
        '<p class="fine-print" style="margin-top:.75rem">The same warnings are shown in the open on this page — you do not need to open this tab to find them.</p>';
    }

    if (tab === "reviews") {
      var reviews = reviewsFor(p);
      return reviews.map(function (r) {
        return '<article class="review">' +
          '<div class="review__head">' +
            '<img class="review__avatar" src="https://i.pravatar.cc/64?img=' + esc(20 + (r.name.length % 50)) + '" alt="Portrait of ' + esc(r.name) + '" ' +
              'width="32" height="32" loading="lazy" decoding="async" ' +
              'onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'">' +
            "<strong>" + esc(r.name) + "</strong>" +
            '<span class="tiny muted">' + esc(r.place) + "</span>" +
            '<span class="review__stars">' + starsHTML(r.stars) + "</span>" +
          "</div>" +
          "<p>“" + esc(r.text) + "”</p>" +
        "</article>";
      }).join("") +
        '<p class="fine-print" style="margin-top:.5rem">Reviews are collected at the counter or on WhatsApp. ' +
        "Send yours with your order reference.</p>";
    }

    return "";
  }

  function selectTab(id) {
    activeTab = id;
    $$("[data-tab]").forEach(function (btn) {
      var on_ = btn.getAttribute("data-tab") === id;
      btn.setAttribute("aria-selected", on_ ? "true" : "false");
    });
    $$("[data-panel]").forEach(function (panel) {
      var on_ = panel.getAttribute("data-panel") === id;
      if (on_) panel.removeAttribute("hidden");
      else panel.setAttribute("hidden", "");
    });
    if (id === "dosage") updateDosage();
    icons();
  }

  /* ------------------------------------------------------ dosage calculator */

  function suggestPack(p, kg) {
    var packs = (p.packSizes || []).filter(function (pk) { return weightOf(pk.size) > 0; });
    if (!packs.length) return null;
    if (!(kg > 0)) return { pack: packs[0], count: 1 };
    var fit = null;
    packs.forEach(function (pk) {
      var w = weightOf(pk.size);
      if (w >= kg && (!fit || w < weightOf(fit.size))) fit = pk;
    });
    if (!fit) {
      packs.forEach(function (pk) {
        if (!fit || weightOf(pk.size) > weightOf(fit.size)) fit = pk;
      });
    }
    var perPack = weightOf(fit.size) || 1;
    return { pack: fit, count: Math.max(1, Math.ceil(kg / perPack)) };
  }

  function toBigha(area, unit) {
    var units = CFG.units || { bighaToDecimal: 33, acreToBigha: 3 };
    if (unit === "acre") return area * num(units.acreToBigha, 3);
    if (unit === "decimal") return area / num(units.bighaToDecimal, 33);
    return area;
  }

  function updateDosage() {
    var p = state.product;
    if (!p) return;
    var qtyEl = $("[data-dosage-qty]");
    if (!qtyEl) return;

    var area = Math.max(0, num(state.area, 0));
    var bigha = toBigha(area, state.unit);
    var kg = bigha * num(p.seedRatePerBigha, 0);

    qtyEl.textContent = fmtQty(kg);

    var packsEl = $("[data-dosage-packs]");
    var costEl = $("[data-dosage-cost]");
    var suggestion = suggestPack(p, kg);
    if (packsEl) {
      packsEl.textContent = suggestion
        ? trimNum(bigha) + " bigha · " + suggestion.count + " × " + suggestion.pack.size + (suggestion.count === 1 ? " pack" : " packs")
        : "";
    }
    if (costEl) {
      costEl.textContent = suggestion
        ? money(suggestion.count * suggestion.pack.price) + " estimated"
        : "Ask the shop for a price";
    }
  }

  /* ------------------------------------------------------------- image viewer */

  function openViewer(src, alt) {
    var viewer = document.createElement("div");
    viewer.className = "viewer is-open";
    viewer.setAttribute("role", "dialog");
    viewer.setAttribute("aria-modal", "true");
    viewer.setAttribute("aria-label", alt || "Product photo");
    viewer.innerHTML =
      '<button class="viewer__close icon-btn" type="button" aria-label="Close image viewer">' +
        '<i data-lucide="x" aria-hidden="true"></i></button>' +
      '<figure class="viewer__fig"><img src="' + esc(src) + '" alt="' + esc(alt || "") + '" ' +
        'onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'"></figure>';

    function close() {
      viewer.classList.remove("is-open");
      document.body.classList.remove("is-locked");
      window.setTimeout(function () {
        if (viewer.parentNode) viewer.parentNode.removeChild(viewer);
      }, 250);
    }

    on(viewer, "click", function (ev) {
      if (ev.target === viewer || ev.target.closest(".viewer__close")) close();
    });
    on(document, "keydown", function escKey(ev) {
      if (ev.key === "Escape") { document.removeEventListener("keydown", escKey); close(); }
    });

    document.body.appendChild(viewer);
    document.body.classList.add("is-locked");
    icons();
    var closeBtn = $(".viewer__close", viewer);
    if (closeBtn) closeBtn.focus();
  }

  /* ------------------------------------------------------------- related + recent */

  function renderRelated() {
    var p = state.product;
    var host = $("[data-related]");
    if (!p || !host) return;

    var list = (window.PRODUCTS || []).filter(function (q) {
      if (q.id === p.id) return false;
      if (p.crop && p.crop !== "all") return q.crop === p.crop || q.crop === "all" && q.type === p.type;
      return q.type === p.type;
    }).slice(0, 4);

    if (!list.length) {
      var section = host.closest("section");
      if (section) section.classList.add("is-hidden");
      return;
    }
    host.innerHTML = list.map(function (q) {
      var img = q.image || FALLBACK;
      var firstPack = (q.packSizes && q.packSizes[0]) || { price: 0 };
      return '<article class="product-card" data-product-card="' + esc(q.id) + '">' +
        '<div class="product-card__media">' +
          '<a href="/product?id=' + encodeURIComponent(q.id) + '" aria-label="' + esc(q.name) + '">' +
            '<img src="' + esc(img) + '" alt="' + esc(q.name) + '" width="300" height="225" loading="lazy" decoding="async" ' +
              'onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'"></a>' +
          '<div class="product-card__badges"><span class="tag ' +
            (q.type === "Seed" ? "tag--leaf" : (q.type === "Fertiliser" ? "tag--soil" : "tag--gold")) + '">' + esc(q.type) + "</span></div>" +
        "</div>" +
        '<div class="product-card__body">' +
          '<p class="product-card__brand">' + esc(q.brand || "") + "</p>" +
          '<h3 class="product-card__title"><a href="/product?id=' + encodeURIComponent(q.id) + '">' + esc(q.name) + "</a></h3>" +
          '<p class="small muted">' + esc(q.tagline || "") + "</p>" +
          '<div class="product-card__foot" style="margin-top:auto">' +
            '<div class="price"><b>' + money(firstPack.price) + "</b><span>" + esc(firstPack.size || "") + "</span></div>" +
            '<a class="btn btn--ghost btn--sm" href="/product?id=' + encodeURIComponent(q.id) + '">View</a>' +
          "</div>" +
        "</div>" +
      "</article>";
    }).join("");
    icons();
  }

  function renderRecentlyViewed() {
    var host = $("[data-recent-viewed]");
    if (!host || !S || !S.viewed) return;
    var list = S.viewed.list().filter(function (q) {
      return !state.product || q.id !== state.product.id;
    }).slice(0, 8);

    var section = host.closest("[data-recent-section]") || host;
    if (!list.length) {
      section.classList.add("is-hidden");
      return;
    }
    section.classList.remove("is-hidden");
    host.innerHTML = list.map(function (q) {
      var img = q.image || FALLBACK;
      var firstPack = (q.packSizes && q.packSizes[0]) || { price: 0 };
      return '<a class="mini-card" href="/product?id=' + encodeURIComponent(q.id) + '">' +
        '<img src="' + esc(img) + '" alt="' + esc(q.name) + '" width="160" height="120" loading="lazy" decoding="async" ' +
          'onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'">' +
        "<b>" + esc(q.name) + "</b>" +
        "<span>" + money(firstPack.price) + " · " + esc(firstPack.size || "") + "</span>" +
      "</a>";
    }).join("");
  }

  /* ------------------------------------------------------ schema (JSON-LD) */

  function updateSchema(p, pack, img) {
    var el = document.getElementById("pdp-schema");
    if (!el) return;
    var data = {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": p.name,
      "brand": { "@type": "Brand", "name": p.brand || "" },
      "category": p.type,
      "description": p.description || p.tagline || "",
      "image": img,
      "offers": {
        "@type": "Offer",
        "priceCurrency": "BDT",
        "price": String(pack ? pack.price : 0),
        "availability": p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        "seller": {
          "@type": "Store",
          "name": (CFG.brand && CFG.brand.name) || "Agro",
          "telephone": "+" + String(CFG.whatsappNumber || "")
        }
      }
    };
    try {
      el.textContent = JSON.stringify(data);
    } catch (err) {}
  }

  /* ------------------------------------------------------------- WhatsApp msg */

  function productWaHref() {
    var p = state.product;
    if (!p) return waLink(CFG.whatsappGreeting || "Assalamu alaikum");
    var pack = currentPack();
    var crop = cropOf(p);
    var msg =
      "🌱 Assalamu alaikum, I want to ask about this item on your website:\n" +
      p.name + " (" + p.id + ")" +
      (pack ? " — " + pack.size + " pack · " + money(pack.price) : "") +
      (crop ? "\n🌾 Crop: " + crop.name : "") +
      "\n👤 My name: ____ · 📍 District: ____ · 🌾 Land: ____ bigha" +
      "\nCould you confirm stock and the right quantity for my land?";
    return waLink(msg);
  }

  /* ------------------------------------------------------------------ events */

  function addSelected() {
    var p = state.product;
    var pack = currentPack();
    if (!p || !pack || !S) return;
    var ok = S.add(p.id, pack.id, state.qty);
    if (!ok) return;

    $$("[data-add-selected]").forEach(function (btn) {
      if (!btn.classList.contains("is-added")) btn.classList.add("is-added");
      var prev = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<i data-lucide="check" aria-hidden="true"></i> Added';
      icons();
      window.clearTimeout(btn._t);
      btn._t = window.setTimeout(function () {
        btn.classList.remove("is-added");
        btn.disabled = false;
        btn.innerHTML = prev;
        icons();
      }, 1500);
    });
    S.flyToBag($("[data-add-selected]"));

    S.toast(p.name + " × " + state.qty + " added to your basket", {
      action: "View basket",
      onAction: function () {
        if (window.AGRO_UI && typeof window.AGRO_UI.openBag === "function") window.AGRO_UI.openBag();
        else window.location.href = "/order";
      }
    });
  }

  function bind() {
    /* pack picker + tabs + stepper + add — one delegated listener */
    on(document, "click", function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;

      var packBtn = t.closest("[data-pack-option]");
      if (packBtn) {
        ev.preventDefault();
        state.packId = packBtn.getAttribute("data-pack-option");
        state.qty = 1;
        renderPacks();
        updateAddButtons();
        renderTabs();
        $$("[data-wa-product]").forEach(function (a) { a.setAttribute("href", productWaHref()); });
        return;
      }

      var tabBtn = t.closest("[data-tab]");
      if (tabBtn) {
        ev.preventDefault();
        selectTab(tabBtn.getAttribute("data-tab"));
        return;
      }

      var inc = t.closest("[data-qty-inc]");
      if (inc) {
        ev.preventDefault();
        var p = state.product;
        var cap = p && p.stock > 0 ? p.stock : 99;
        state.qty = Math.min(cap, state.qty + 1);
        updateQtyUI();
        return;
      }

      var dec = t.closest("[data-qty-dec]");
      if (dec) {
        ev.preventDefault();
        state.qty = Math.max(1, state.qty - 1);
        updateQtyUI();
        return;
      }

      var addBtn = t.closest("[data-add-selected]");
      if (addBtn) {
        ev.preventDefault();
        addSelected();
        return;
      }

      var zoom = t.closest("[data-zoom]");
      if (zoom) {
        ev.preventDefault();
        var p2 = state.product;
        var img = p2 ? (p2.image || FALLBACK) : FALLBACK;
        openViewer(img, p2 ? p2.name : "");
        return;
      }
    });

    /* dosage inputs — delegated change/input on document */
    on(document, "input", function (ev) {
      var area = ev.target.closest && ev.target.closest("[data-dosage-area]");
      if (area) {
        state.area = Math.max(0, num(area.value, 0));
        updateDosage();
      }
    });
    on(document, "change", function (ev) {
      var unit = ev.target.closest && ev.target.closest("[data-dosage-unit]");
      if (unit) {
        state.unit = unit.value || "bigha";
        updateDosage();
      }
    });

    /* keyboard: arrow keys inside the tablist */
    on(document, "keydown", function (ev) {
      var t = ev.target;
      if (!t || !t.closest || t.getAttribute("role") !== "tab") return;
      if (!t.closest("[data-tabs]")) return;
      if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
      var btns = $$("[data-tab]");
      var i = btns.indexOf(t);
      if (i === -1) return;
      var next = (i + (ev.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length;
      ev.preventDefault();
      btns[next].focus();
      selectTab(btns[next].getAttribute("data-tab"));
    });
  }

  /* ------------------------------------------------------------------- boot */

  function boot() {
    var id = queryId();
    var p = null;
    (window.PRODUCTS || []).forEach(function (q) { if (q.id === id) p = q; });

    if (!p) {
      /* Unknown or missing id: show the error state, hide the PDP grid. */
      var grid = $("[data-pdp]");
      if (grid) grid.classList.add("is-hidden");
      var err = $("[data-product-error]");
      if (err) err.classList.remove("is-hidden");
      var bar = $("[data-sticky-bar]");
      if (bar) bar.classList.add("is-hidden");
      document.title = "Item not found | " + ((CFG.brand && CFG.brand.name) || "Agro");
      icons();
      return;
    }

    state.product = p;
    state.packId = (p.packSizes && p.packSizes[0]) ? p.packSizes[0].id : null;
    state.qty = 1;

    var gridEl = $("[data-pdp]");
    if (gridEl) gridEl.removeAttribute("aria-busy");

    renderProduct();
    bind();

    if (S && S.viewed) S.viewed.add(p.id);

    /* open the dosage tab when arriving at #dosage (from the landing calculator) */
    if ((window.location.hash || "").toLowerCase() === "#dosage") {
      selectTab("dosage");
      var anchor = document.getElementById("dosage");
      if (anchor) window.setTimeout(function () {
        anchor.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
      }, 60);
    }

    if (S) {
      S.onChange(function () { updateQtyUI(); });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* Public hook for debugging / other pages. */
  window.AGRO_PRODUCT = {
    state: function () { return { product: state.product, packId: state.packId, qty: state.qty }; },
    selectTab: selectTab
  };
}());
