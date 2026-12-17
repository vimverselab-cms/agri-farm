/* ==========================================================================
   AGRI FARM · app.js  —  shared UI for every page
   --------------------------------------------------------------------------
   Theme, header, overlays (bag drawer + mobile menu), toasts, reveals,
   image fade-in, WhatsApp links, config filling, and the landing page
   sections: season switch, product grid, advisory, stories, dealers,
   FAQ and the quick dosage calculator.

   Everything is defensive: a page that does not contain a section simply
   skips it, so product.html / order.html / policy.html can load this file
   unchanged and still get the header, drawer, theme and WhatsApp bubble.
   ========================================================================== */

(function () {
  "use strict";

  var CFG = window.CONFIG || {};
  var CAT = window.CATALOG || {};
  var S = window.Store || null;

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
    return (CFG.currency || "৳") + Math.round(Number(n) || 0);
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

  function debounce(fn, wait) {
    var t;
    return function () {
      var args = arguments, self = this;
      window.clearTimeout(t);
      t = window.setTimeout(function () { fn.apply(self, args); }, wait);
    };
  }

  function reduced() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function readStore(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (err) { return fallback; }
  }

  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) {}
  }

  function icons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") window.lucide.createIcons();
  }

  function waLink(message) {
    if (S && S.waLink) return S.waLink(message);
    return "https://wa.me/" + (CFG.whatsappNumber || "") + "?text=" + encodeURIComponent(message || "");
  }

  function path(obj, key) {
    return String(key).split(".").reduce(function (acc, part) {
      return (acc && acc[part] !== undefined) ? acc[part] : undefined;
    }, obj);
  }

  /* ------------------------------------------------------------- 1. THEME */

  var THEME_KEY = (CFG.storageKeys && CFG.storageKeys.theme) || "ag.theme.v1";

  function currentTheme() {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  }

  function syncThemeToggles() {
    var dark = currentTheme() === "dark";
    $$("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      if (btn.classList.contains("theme-toggle")) {
        btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      }
    });
    $$("[data-logo]").forEach(function (img) {
      var next = dark ? "/assets/img/logo-dark.svg" : "/assets/img/logo-light.svg";
      if (img.getAttribute("src") !== next) img.setAttribute("src", next);
    });
  }

  function applyTheme(theme, persist) {
    var dark = theme === "dark";
    var root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.setAttribute("data-theme", dark ? "dark" : "light");
    var meta = document.getElementById("meta-theme-color");
    if (meta) meta.setAttribute("content", dark ? "#11170F" : "#FBF7EF");
    if (persist) {
      try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch (err) {}
    }
    syncThemeToggles();
    document.dispatchEvent(new CustomEvent("agro:theme", { detail: { theme: dark ? "dark" : "light" } }));
  }

  function toggleTheme() {
    applyTheme(currentTheme() === "dark" ? "light" : "dark", true);
  }

  /* --------------------------------------------------- 2. CONFIG INTO DOM */

  function applyConfig() {
    $$("[data-cfg]").forEach(function (el) {
      var value = path(CFG, el.getAttribute("data-cfg"));
      if (value === undefined || value === null) return;
      el.textContent = el.hasAttribute("data-money") ? money(value) : String(value);
    });

    $$("[data-mail]").forEach(function (el) {
      if (CFG.email) el.setAttribute("href", "mailto:" + CFG.email);
    });

    $$("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

    var digits = String(CFG.whatsappNumber || "").replace(/[^\d]/g, "");
    var greeting = CFG.whatsappGreeting || "Assalamu alaikum, I need advice on seed selection";

    $$("[data-wa-general]").forEach(function (a) {
      a.setAttribute("href", waLink(greeting));
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener");
    });

    $$("[data-wa-reminder]").forEach(function (a) {
      a.setAttribute("href", waLink(
        "Assalamu alaikum, please add me to the sowing reminders on WhatsApp. My crop: ____, my district: ____."
      ));
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener");
    });

    $$("[data-call-link]").forEach(function (a) {
      if (digits) a.setAttribute("href", "tel:+" + digits);
    });
  }

  /* --------------------------------------------------------- 3. OVERLAYS */

  var scrim = $("[data-scrim]");
  var drawer = $("[data-drawer]");
  var menu = $("[data-mobile-menu]");
  var lastFocus = null;

  function overlayOpen(el) {
    return !!(el && el.classList.contains("is-open"));
  }

  function activeOverlay() {
    if (overlayOpen(drawer)) return drawer;
    if (overlayOpen(menu)) return menu;
    return null;
  }

  function lockBody() {
    var any = overlayOpen(drawer) || overlayOpen(menu);
    document.body.classList.toggle("is-locked", any);
    if (scrim) scrim.classList.toggle("is-open", any);
    if (!any && scrim) scrim.setAttribute("aria-hidden", "true");
  }

  function focusables(host) {
    return $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', host)
      .filter(function (el) { return el.offsetParent !== null; });
  }

  function openOverlay(el) {
    if (!el) return;
    lastFocus = document.activeElement;
    el.classList.add("is-open");
    el.setAttribute("aria-hidden", "false");
    if (scrim) scrim.setAttribute("aria-hidden", "true");
    lockBody();
    var first = $("[data-close-overlay]", el) || focusables(el)[0];
    if (first) window.setTimeout(function () { first.focus(); }, 80);
  }

  function closeOverlays() {
    [drawer, menu].forEach(function (el) {
      if (!el) return;
      el.classList.remove("is-open");
      el.setAttribute("aria-hidden", "true");
    });
    var burger = $("[data-open-menu]");
    if (burger) burger.setAttribute("aria-expanded", "false");
    lockBody();
    if (lastFocus && typeof lastFocus.focus === "function" && document.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (err) { lastFocus.focus(); }
    }
    lastFocus = null;
  }

  function openBag() {
    if (!drawer) { window.location.href = "/order"; return; }
    if (S) S.renderBag();
    openOverlay(drawer);
  }

  function openMenu() {
    if (!menu) return;
    openOverlay(menu);
    var burger = $("[data-open-menu]");
    if (burger) burger.setAttribute("aria-expanded", "true");
  }

  function trapFocus(ev, host) {
    var list = focusables(host);
    if (!list.length) return;
    var first = list[0];
    var last = list[list.length - 1];
    if (ev.shiftKey && document.activeElement === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault();
      first.focus();
    }
  }

  on(scrim, "click", closeOverlays);
  on(document, "keydown", function (ev) {
    if (ev.key === "Escape" || ev.key === "Esc") {
      if (activeOverlay()) {
        ev.preventDefault();
        closeOverlays();
        return;
      }
      var search = $("[data-search]");
      if (search && document.activeElement === search && search.value) {
        search.value = "";
        setState({ query: "" });
      }
    }
    if (ev.key === "Tab") {
      var host = activeOverlay();
      if (host) trapFocus(ev, host);
    }
  });

  /* ----------------------------------------------------- 4. HEADER + SCROLL */

  var header = $("[data-header]");
  var backTop = $("[data-back-top]");

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (header) header.classList.toggle("is-stuck", y > 8);
    $$("[data-back-top]").forEach(function (el) {
      if (el.classList.contains("back-top")) el.classList.toggle("is-open", y > 560);
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });

  /* ------------------------------------------------ 5. IMAGES + REVEALS */

  function bindImages(root) {
    $$("img[data-fade]", root || document).forEach(function (img) {
      img.classList.add("img-soft");
      if (img.complete && img.naturalWidth) {
        img.classList.add("is-loaded");
        return;
      }
      img.addEventListener("load", function () { img.classList.add("is-loaded"); });
      img.addEventListener("error", function () { img.classList.add("is-loaded"); });
    });
  }

  var revealIO = null;

  function observeReveal(root) {
    var nodes = $$(".reveal", root || document);
    if (!nodes.length) return;
    if (!("IntersectionObserver" in window) || reduced()) {
      nodes.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealIO.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    }
    nodes.forEach(function (el) {
      if (el.classList.contains("is-in")) return;
      revealIO.observe(el);
    });
  }

  function markReveal(host, stagger) {
    if (!host) return;
    Array.prototype.forEach.call(host.children, function (child, i) {
      child.classList.add("reveal");
      child.style.setProperty("--delay", ((i % 6) * (stagger || 55)) + "ms");
    });
    observeReveal(host);
  }

  /* ------------------------------------------------------- 6. PARALLAX */

  (function parallax() {
    var stage = $("[data-parallax-stage]");
    if (!stage || reduced()) return;
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine) return;
    var layers = $$("[data-parallax]", stage);
    if (!layers.length) return;
    var target = 0, current = 0, raf = null, ticking = false;

    function frame() {
      current += (target - current) * 0.12;
      layers.forEach(function (layer) {
        var factor = num(layer.getAttribute("data-parallax"), 0.05);
        var scale = num(layer.getAttribute("data-parallax-scale"), 1);
        layer.style.transform = "translate3d(0," + (current * factor).toFixed(2) + "px,0)" +
          (scale !== 1 ? " scale(" + scale + ")" : "");
      });
      if (Math.abs(target - current) > 0.15) {
        raf = window.requestAnimationFrame(frame);
      } else {
        ticking = false;
        raf = null;
      }
    }

    function update() {
      var rect = stage.getBoundingClientRect();
      var vh = window.innerHeight || 800;
      target = Math.max(-90, Math.min(90, (rect.top + rect.height / 2 - vh / 2) * -0.35));
      if (!ticking) {
        ticking = true;
        raf = window.requestAnimationFrame(frame);
      }
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return function () { if (raf) window.cancelAnimationFrame(raf); };
  }());

  /* --------------------------------------------------------- 7. MARQUEE */

  function renderMarquee() {
    var track = $("[data-marquee-track]");
    if (!track) return;
    var d = CFG.delivery || {};
    var items = [
      ["badge-check", "Test slip with every seed lot"],
      ["truck", money(d.insideDhaka) + " inside Dhaka · " + money(d.outsideDhaka) + " other districts"],
      ["gift", "Free delivery above " + money(d.freeAbove)],
      ["map-pin", CFG.address || "Sadar Bazar, Bogura"],
      ["clock", CFG.openingHours || "Sat–Thu · 8:00–20:00"],
      ["message-circle", "Order on WhatsApp — nothing charged on this site"],
      ["sprout", "Seed, fertiliser, bio-pesticide, tools"]
    ];
    var html = items.map(function (pair) {
      return '<span class="marquee__item"><i data-lucide="' + pair[0] + '" aria-hidden="true"></i>' + esc(pair[1]) + "</span>";
    }).join("");
    track.innerHTML = html + html;
    icons();
  }

  /* ------------------------------------------------- 8. LANDING: STATE */

  var state = { season: "rabi", crop: "all", type: "all", query: "", shown: 8 };

  function setState(patch) {
    Object.keys(patch || {}).forEach(function (key) { state[key] = patch[key]; });
    if (!patch || patch.shown === undefined) state.shown = 8;
    syncSeason();
    renderPacket();
    renderCropChips();
    renderProducts();
    renderSeasonLabel();
    if (patch && (patch.season !== undefined || patch.crop !== undefined)) renderAdvisory();
  }

  function seasonMeta(id) {
    var list = window.SEASONS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0] || { id: "all", name: "All seasons", months: "Year round", short: "", crops: [] };
  }

  function cropMeta(id) {
    if (CAT && CAT.crop) return CAT.crop(id);
    return { id: id, name: id, localName: "", icon: "sprout" };
  }

  function seasonName(id) {
    if (id === "all") return "Year round";
    return seasonMeta(id).name;
  }

  function syncSeason() {
    $$("[data-season]").forEach(function (btn) {
      var isOn = btn.getAttribute("data-season") === state.season;
      btn.setAttribute("aria-pressed", isOn ? "true" : "false");
      btn.classList.toggle("is-active", isOn);
    });
    $$(".season-card").forEach(function (card) {
      card.classList.toggle("is-active", card.getAttribute("data-season-card") === state.season);
    });
  }

  function renderSeasonLabel() {
    var meta = seasonMeta(state.season);
    var label = state.season === "all" ? "All seasons · year round" : meta.name + " · " + meta.months;
    $$("[data-season-label]").forEach(function (el) { el.textContent = label; });
  }

  /* ------------------------------------------------- 9. LANDING: SEASONS */

  function renderSeasons() {
    var host = $("[data-seasons]");
    if (!host) return;
    var seasons = (window.SEASONS || []).filter(function (s) { return s.id !== "all"; });
    host.innerHTML = seasons.map(function (s) {
      var img = s.id === "rabi" ? (window.ASSETS || {}).seasonRabi : (window.ASSETS || {}).seasonKharif;
      var crops = (s.crops || []).slice(0, 5).map(function (cropId) {
        var c = cropMeta(cropId);
        return '<button class="chip" type="button" data-crop="' + esc(cropId) + '">' + esc(c.name) + "</button>";
      }).join("");
      var seeds = (window.PRODUCTS || []).filter(function (p) {
        return p.type === "Seed" && (p.season === s.id || p.season === "all");
      }).slice(0, 3);
      var sow = seeds.length ? seeds.map(function (p) {
        var rate = p.seedRatePerBigha ? trimNum(p.seedRatePerBigha) + " kg/bigha" : "seed rate in the notes";
        return '<div class="sow-now__row"><span class="sow-now__dot"></span><span>' +
          esc(p.name) + " · " + esc(rate) + "</span></div>";
      }).join("") : '<div class="sow-now__row"><span class="sow-now__dot"></span><span>Ask us what is on the shelf</span></div>';

      return '' +
        '<article class="season-card" data-season-card="' + esc(s.id) + '">' +
          '<div class="season-card__media">' +
            '<img src="' + esc(img || "/assets/img/fallback.svg") + '" alt="' + esc(s.name) + ' fields near Bogura" ' +
                 'width="700" height="300" loading="lazy" decoding="async" data-fade ' +
                 'onerror="this.onerror=null;this.src=\'/assets/img/fallback.svg\'">' +
            '<span class="season-card__months">' + esc(s.months) + "</span>" +
          "</div>" +
          '<div class="season-card__body">' +
            "<h3>" + esc(s.name) + ' <span class="bn">' + esc(s.nameBn || "") + "</span></h3>" +
            "<p>" + esc(s.short || "") + "</p>" +
            '<div class="season-card__crops">' + crops + "</div>" +
            '<div class="sow-now mt-3"><span class="tiny" style="letter-spacing:.14em;text-transform:uppercase;color:var(--primary);font-weight:800">What to sow now</span>' + sow + "</div>" +
            '<button class="btn btn--ghost btn--sm btn--block mt-3" type="button" data-season="' + esc(s.id) + '">' +
              "Shop " + esc(s.name) + ' <i data-lucide="arrow-right" class="btn__arrow" aria-hidden="true"></i>' +
            "</button>" +
          "</div>" +
        "</article>";
    }).join("");
    icons();
    bindImages(host);
    markReveal(host, 80);
    syncSeason();
  }

  /* ------------------------------------------------ 10. LANDING: PRODUCTS */

  function specPairs(p) {
    var out = [];
    var rate = p.seedRatePerBigha;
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

  function packPriceLine(p, pack) {
    var kg = S ? S.weightOf(pack.size) : 0;
    if (p.type === "Seed" && kg > 0) {
      return money(Math.round(pack.price / kg)) + " per kg";
    }
    return pack.size + (pack.note ? " · " + pack.note : "");
  }

  function cardHTML(p) {
    var first = (p.packSizes && p.packSizes[0]) || { id: "std", size: "1 unit", price: 0 };
    var soldOut = !(p.stock > 0);
    var img = p.image || (window.ASSETS && window.ASSETS.fallback) || "/assets/img/fallback.svg";
    var specs = specPairs(p).map(function (pair) {
      return '<div class="spec"><span>' + esc(pair[0]) + "</span><b>" + esc(pair[1]) + "</b></div>";
    }).join("");
    var packs = (p.packSizes || []).map(function (pack) {
      return '<span class="pack-chip">' + esc(pack.size) + " · " + money(pack.price) + "</span>";
    }).join("");
    var badges = '<span class="tag ' + (p.type === "Seed" ? "tag--leaf" : (p.type === "Fertiliser" ? "tag--soil" : "tag--gold")) + '">' + esc(p.type) + "</span>";
    if (soldOut) badges += '<span class="tag tag--out">Sold out</span>';
    else if (p.stock <= 15) badges += '<span class="tag tag--out">Only ' + p.stock + " left</span>";

    var action = soldOut
      ? '<button class="btn btn--quiet btn--sm" type="button" disabled>Sold out</button>'
      : '<button class="btn btn--primary btn--sm" type="button" data-add="' + esc(p.id) + '" data-pack="' + esc(first.id) + '" data-card-add>' +
        '<i data-lucide="plus" aria-hidden="true"></i><span>Add</span></button>';

    return '' +
      '<article class="product-card" data-product-card="' + esc(p.id) + '">' +
        '<div class="product-card__media">' +
          '<img src="' + esc(img) + '" alt="' + esc(p.name) + '" width="400" height="300" loading="lazy" decoding="async" data-fade ' +
               'onerror="this.onerror=null;this.src=\'/assets/img/fallback.svg\'">' +
          '<div class="product-card__badges">' + badges + "</div>" +
          '<span class="product-card__season">' + esc(seasonName(p.season)) + "</span>" +
        "</div>" +
        '<div class="product-card__body">' +
          '<p class="product-card__brand">' + esc(p.brand) + "</p>" +
          '<h3 class="product-card__title"><a href="/product?id=' + encodeURIComponent(p.id) + '">' + esc(p.name) + "</a></h3>" +
          '<p class="small muted">' + esc(p.tagline || "") + "</p>" +
          '<div class="product-card__specs">' + specs + "</div>" +
          '<div class="product-card__packs">' + packs + "</div>" +
          '<div class="product-card__foot">' +
            '<div class="price"><b data-card-price>' + money(first.price) + "</b>" +
              '<span data-card-packline>' + esc(packPriceLine(p, first)) + "</span></div>" +
            action +
          "</div>" +
        "</div>" +
      "</article>";
  }

  function renderPacket() {
    var packet = $("[data-packet]");
    if (!packet) return;
    var cropId = state.crop === "all" ? null : state.crop;
    var seeds = (window.PRODUCTS || []).filter(function (p) { return p.type === "Seed"; });
    var pool = seeds.filter(function (p) {
      var seasonOk = state.season === "all" || p.season === state.season || p.season === "all";
      var cropOk = !cropId || p.crop === cropId || p.crop === "all";
      return seasonOk && cropOk;
    });
    var product = pool[0] || seeds[0];
    if (!product) return;

    var crop = cropMeta(product.crop);
    var rate = num(product.seedRatePerBigha, 0);
    packet.setAttribute("href", "/product?id=" + encodeURIComponent(product.id));
    packet.setAttribute("aria-label", "Open " + product.name);
    packet.innerHTML =
      '<span class="packet__strip"><span>Certified</span><span>' + esc(seasonName(product.season)) + "</span></span>" +
      '<span class="packet__art"><i data-lucide="' + esc(crop.icon || "sprout") + '" aria-hidden="true"></i></span>' +
      '<span class="packet__name" style="display:block">' + esc(product.name) + "</span>" +
      '<span class="packet__meta"><span>' + esc(product.germination || "—") + "% germ</span><span>" +
        (rate > 0 ? trimNum(rate) + " kg/bigha" : "see notes") + "</span></span>";

    var chip = $(".hero__rate-chip");
    if (chip) {
      chip.innerHTML = "<b>" + (rate > 0 ? trimNum(rate) + " kg / bigha" : "Guide only") + "</b>" +
        "<span>" + esc(product.name.replace(/\s+seed.*$/i, "")) + " seed rate</span>";
    }
    icons();
  }

  function renderCropChips() {
    var host = $("[data-crop-chips]");
    if (!host || !window.CROPS) return;
    var crops = window.CROPS;
    var counts = {};
    var total = 0;
    crops.forEach(function (c) {
      var n = CAT.filter ? CAT.filter(state.season, c.id, state.type, state.query).length : 0;
      counts[c.id] = n;
      total += n;
    });
    var html = '<button class="chip" type="button" data-crop="all" aria-pressed="' + (state.crop === "all" ? "true" : "false") + '">' +
      '<i data-lucide="layout-grid" aria-hidden="true"></i> All crops <span class="tiny muted">' + total + "</span></button>";
    crops.forEach(function (c) {
      if (!counts[c.id] && state.crop !== c.id) return;
      html += '<button class="chip" type="button" data-crop="' + esc(c.id) + '" aria-pressed="' + (state.crop === c.id ? "true" : "false") + '">' +
        '<i data-lucide="' + esc(c.icon || "sprout") + '" aria-hidden="true"></i> ' + esc(c.name) +
        ' <span class="tiny muted">' + counts[c.id] + "</span></button>";
    });
    host.innerHTML = html;
    icons();
  }

  function renderQueryChip() {
    var host = $("[data-query-chip]");
    if (!host) return;
    if (!state.query) { host.innerHTML = ""; return; }
    host.innerHTML = '<span class="query-chip">“' + esc(state.query) + '”' +
      '<button type="button" data-clear-query aria-label="Clear the search for ' + esc(state.query) + '">' +
      '<i data-lucide="x" aria-hidden="true"></i></button></span>';
    icons();
  }

  function renderProducts() {
    var grid = $("[data-product-grid]");
    if (!grid || !CAT.filter) return;

    var list = CAT.filter(state.season, state.crop, state.type, state.query);
    var shown = list.slice(0, state.shown);

    grid.innerHTML = shown.map(cardHTML).join("");

    var countEl = $("[data-result-count]");
    if (countEl) {
      var cropLabel = state.crop === "all" ? "" : " in " + cropMeta(state.crop).name;
      countEl.textContent = list.length
        ? (list.length === 1 ? "1 product" : list.length + " products") + cropLabel +
          (state.query ? ' for “' + state.query + '”' : "")
        : "No products" + cropLabel + (state.query ? ' for “' + state.query + '”' : "");
    }

    var empty = $("[data-product-empty]");
    if (empty) empty.classList.toggle("is-hidden", list.length !== 0);

    var more = $("[data-show-more]");
    if (more) {
      var left = list.length - shown.length;
      more.classList.toggle("is-hidden", left <= 0);
      more.innerHTML = "Show " + Math.min(left, 8) + " more products" +
        '<i data-lucide="chevron-down" aria-hidden="true"></i>';
    }

    renderQueryChip();
    icons();
    bindImages(grid);
  }

  /* ------------------------------------------------ 11. LANDING: ADVISORY */

  function accItem(id, headHTML, bodyHTML) {
    return '' +
      '<div class="acc__item" data-acc-item>' +
        '<h3 style="margin:0;font:inherit;letter-spacing:normal">' +
          '<button class="acc__trigger" type="button" id="acc-' + esc(id) + '" data-acc-trigger ' +
                  'aria-expanded="false" aria-controls="acc-panel-' + esc(id) + '">' +
            headHTML +
            '<span class="acc__chev"><i data-lucide="chevron-down" aria-hidden="true"></i></span>' +
          "</button>" +
        "</h3>" +
        '<div class="acc__panel" id="acc-panel-' + esc(id) + '" role="region" aria-labelledby="acc-' + esc(id) + '">' +
          '<div><div class="acc__content">' + bodyHTML + "</div></div>" +
        "</div>" +
      "</div>";
  }

  function advisoryHTML(a, index) {
    var crop = cropMeta(a.crop);
    var pests = (a.pests || []).map(function (pest) {
      return '<span class="tag tag--gold">' + esc(pest) + "</span>";
    }).join("");

    var body = '' +
      "<div><h4>Sowing window</h4><p>" + esc(a.sowing) + "</p></div>" +
      "<div><h4>Spacing</h4><p>" + esc(a.spacing) + "</p></div>" +
      "<div><h4>Water</h4><p>" + esc(a.irrigation) + "</p></div>" +
      "<div><h4>Watch for</h4><div class=\"pill-row\">" + pests + "</div></div>" +
      '<p class="script-note">“' + esc(a.note) + "”</p>" +
      '<div class="row">' +
        '<a class="btn btn--ghost btn--sm" href="#products" data-crop="' + esc(a.crop) + '">' +
          esc(crop.name) + " seed &amp; fertiliser</a>" +
        '<a class="btn btn--wa btn--sm" href="' + waLink("Assalamu alaikum, I need advice on " + crop.name + " this season.") + '" target="_blank" rel="noopener">' +
          '<i data-lucide="message-circle" aria-hidden="true"></i> Ask about ' + esc(crop.name) + "</a>" +
      "</div>";

    var head = '' +
      '<span class="acc__crop-icon"><i data-lucide="' + esc(crop.icon || "sprout") + '" aria-hidden="true"></i></span>' +
      "<span>" + esc(a.cropName) + "</span>" +
      '<span class="acc__season">' + esc(seasonName(a.season)) + "</span>";

    return accItem(a.crop + "-" + index, head, body);
  }

  function renderAdvisory() {
    var host = $("[data-advisory]");
    if (!host) return;
    var list = (window.ADVISORY || []).filter(function (a) {
      return state.season === "all" || a.season === state.season || a.season === "all";
    });
    if (!list.length) {
      host.innerHTML = '<p class="small muted">No notes for this season yet — call the shop and we will write one for your crop.</p>';
      return;
    }
    host.innerHTML = list.map(advisoryHTML).join("");
    icons();
    var first = $(".acc__item", host);
    if (first) {
      first.classList.add("is-open");
      var trigger = $("[data-acc-trigger]", first);
      if (trigger) trigger.setAttribute("aria-expanded", "true");
    }
  }

  /* -------------------------------------------------- 12. LANDING: STORIES */

  function renderStories() {
    var host = $("[data-stories]");
    if (!host) return;
    var list = window.STORIES || [];
    host.innerHTML = list.map(function (s) {
      var avatar = s.avatar || "/assets/img/fallback.svg";
      return '' +
        '<article class="story-card">' +
          '<div class="story-card__head">' +
            '<img class="story-card__avatar" src="' + esc(avatar) + '" alt="Portrait of ' + esc(s.farmer) + '" ' +
                 'width="46" height="46" loading="lazy" decoding="async" ' +
                 'onerror="this.onerror=null;this.src=\'/assets/img/fallback.svg\'">' +
            "<div>" +
              '<p class="story-card__name">' + esc(s.farmer) + "</p>" +
              '<p class="story-card__place">' + esc(s.district) + " · " + esc(s.crop) + " · " + esc(s.land) + "</p>" +
            "</div>" +
          "</div>" +
          '<p class="story-card__result"><i data-lucide="trending-up" aria-hidden="true"></i><span>' + esc(s.result) + "</span></p>" +
          "<blockquote>“" + esc(s.quote) + "”</blockquote>" +
          '<p class="story-card__detail">' + esc(s.detail) + "</p>" +
        "</article>";
    }).join("");
    icons();
    bindImages(host);
    markReveal(host);
  }

  /* -------------------------------------------------- 13. LANDING: DEALERS */

  var dealerDistrict = "all";

  function dealerRowHTML(d) {
    var phone = String(d.phone || "").replace(/[^\d]/g, "");
    var ask = waLink("Assalamu alaikum, is " + d.name + " (" + d.district + ") open today and do you have stock?");
    return '' +
      '<div class="dealer-row">' +
        "<div>" +
          '<div class="row" style="gap:.5rem">' +
            '<p class="dealer-row__name">' + esc(d.name) + "</p>" +
            '<span class="dealer-row__district">' + esc(d.district) + "</span>" +
          "</div>" +
          '<p class="dealer-row__meta">' +
            '<span><i data-lucide="map-pin" class="w-3.5 h-3.5" aria-hidden="true"></i> ' + esc(d.address) + "</span>" +
            '<span><i data-lucide="clock" class="w-3.5 h-3.5" aria-hidden="true"></i> ' + esc(d.hours || "—") + "</span>" +
            '<span><i data-lucide="package" class="w-3.5 h-3.5" aria-hidden="true"></i> ' + esc(d.stock || "—") + "</span>" +
          "</p>" +
        "</div>" +
        '<div class="row" style="gap:.4rem">' +
          '<a class="btn btn--ghost btn--sm" href="tel:+' + esc(phone) + '"><i data-lucide="phone" aria-hidden="true"></i> Call</a>' +
          '<a class="btn btn--wa btn--sm" href="' + ask + '" target="_blank" rel="noopener"><i data-lucide="message-circle" aria-hidden="true"></i> WhatsApp</a>' +
        "</div>" +
      "</div>";
  }

  function renderDealers() {
    var host = $("[data-dealer-list]");
    if (!host) return;
    var list = (window.DEALERS || []).filter(function (d) {
      return dealerDistrict === "all" || d.district === dealerDistrict;
    });
    host.innerHTML = list.length
      ? list.map(dealerRowHTML).join("")
      : '<div class="state"><span class="state__icon"><i data-lucide="map-pin-off" aria-hidden="true"></i></span>' +
        "<h3>No dealer listed there yet</h3><p>We still deliver by bus parcel. Ask us on WhatsApp and we will send your order from Bogura.</p></div>";
    var count = $("[data-dealer-count]");
    if (count) count.textContent = list.length + (list.length === 1 ? " shop" : " shops");
    icons();
    markReveal(host);
  }

  function bindDealers() {
    var select = $("[data-dealer-filter]");
    if (!select) return;
    var districts = [];
    (window.DEALERS || []).forEach(function (d) {
      if (d.district && districts.indexOf(d.district) === -1) districts.push(d.district);
    });
    select.innerHTML = '<option value="all">All districts</option>' +
      districts.map(function (d) { return '<option value="' + esc(d) + '">' + esc(d) + "</option>"; }).join("");
    select.value = dealerDistrict;
    select.addEventListener("change", function () {
      dealerDistrict = select.value;
      renderDealers();
    });
    renderDealers();
  }

  /* ------------------------------------------------------ 14. LANDING: FAQ */

  function renderFaq() {
    var host = $("[data-faq]");
    if (!host) return;
    host.innerHTML = (window.FAQS || []).map(function (item, i) {
      var body = "<p>" + esc(item.a) + "</p>";
      var head = "<span>" + esc(item.q) + "</span>";
      return accItem("faq-" + i, head, body);
    }).join("");
    icons();
  }

  /* ------------------------------------------------ 15. QUICK CALCULATOR */

  function bindCalculator() {
    var select = $("[data-calc-product]");
    var areaInput = $("[data-calc-area]");
    var unitSelect = $("[data-calc-unit]");
    if (!select || !areaInput || !unitSelect) return;

    var qtyEl = $("[data-calc-qty]");
    var packsEl = $("[data-calc-packs]");
    var costEl = $("[data-calc-cost]");
    var linkEl = $("[data-calc-link]");

    var products = (window.PRODUCTS || []).filter(function (p) {
      return p.seedRatePerBigha > 0 && (p.type === "Seed" || p.type === "Fertiliser" || p.type === "Bio-pesticide");
    });

    var seedOptions = products.filter(function (p) { return p.type === "Seed"; }).map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(p.name) + " · " + trimNum(p.seedRatePerBigha) + " kg/bigha</option>";
    }).join("");
    var otherOptions = products.filter(function (p) { return p.type !== "Seed"; }).map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(p.name) + " · " + trimNum(p.seedRatePerBigha) + " kg/bigha</option>";
    }).join("");

    select.innerHTML = '<optgroup label="Seed">' + seedOptions + "</optgroup>" +
      '<optgroup label="Fertiliser &amp; bio-pesticide">' + otherOptions + "</optgroup>";

    var units = CFG.units || { bighaToDecimal: 33, acreToBigha: 3 };

    function toBigha(area, unit) {
      if (unit === "acre") return area * num(units.acreToBigha, 3);
      if (unit === "decimal") return area / num(units.bighaToDecimal, 33);
      return area;
    }

    function suggestPack(p, kg) {
      var packs = (p.packSizes || []).filter(function (pk) {
        return (S ? S.weightOf(pk.size) : 0) > 0;
      });
      if (!packs.length) return null;
      if (!(kg > 0)) return { pack: packs[0], count: 1 };
      var fit = null;
      packs.forEach(function (pk) {
        var w = S ? S.weightOf(pk.size) : 0;
        if (w >= kg && (!fit || w < (S ? S.weightOf(fit.size) : 0))) fit = pk;
      });
      if (!fit) {
        packs.forEach(function (pk) {
          var w = S ? S.weightOf(pk.size) : 0;
          if (!fit || w > (S ? S.weightOf(fit.size) : 0)) fit = pk;
        });
      }
      var perPack = S ? S.weightOf(fit.size) : 1;
      return { pack: fit, count: Math.max(1, Math.ceil(kg / perPack)) };
    }

    function update() {
      var product = null;
      (window.PRODUCTS || []).forEach(function (p) { if (p.id === select.value) product = p; });
      if (!product) return;

      var area = Math.max(0, num(areaInput.value, 0));
      var bigha = toBigha(area, unitSelect.value);
      var kg = bigha * num(product.seedRatePerBigha, 0);

      if (qtyEl) {
        qtyEl.textContent = kg >= 1
          ? trimNum(kg) + " kg"
          : (kg > 0 ? trimNum(kg * 1000) + " g" : "0 kg");
      }

      var suggestion = suggestPack(product, kg);
      if (suggestion && packsEl) {
        packsEl.textContent = trimNum(bigha) + " bigha · " + suggestion.count + " × " + suggestion.pack.size +
          (suggestion.count === 1 ? " pack" : " packs");
      }
      if (costEl) {
        costEl.textContent = suggestion
          ? money(suggestion.count * suggestion.pack.price) + " estimated"
          : "Ask the shop for a price";
      }
      if (linkEl) linkEl.setAttribute("href", "/product?id=" + encodeURIComponent(product.id) + "#dosage");
    }

    select.addEventListener("change", update);
    unitSelect.addEventListener("change", update);
    areaInput.addEventListener("input", update);
    update();
  }

  /* --------------------------------------------- 16. WHATSAPP TIP + MISC */

  function bindBubbleTip() {
    var bubble = $(".wa-bubble");
    var tip = $("[data-wa-tip]");
    if (!bubble || !tip) return;

    function show() { tip.classList.add("is-open"); }
    function hide() { tip.classList.remove("is-open"); }

    bubble.addEventListener("mouseenter", show);
    bubble.addEventListener("focus", show);
    bubble.addEventListener("mouseleave", hide);
    bubble.addEventListener("blur", hide);

    var key = (CFG.storageKeys && CFG.storageKeys.bubbleSeen) || "ag.bubble.seen.v1";
    if (!readStore(key, false)) {
      window.setTimeout(function () {
        if (document.hidden) return;
        show();
        writeStore(key, true);
        window.setTimeout(hide, 8000);
      }, 4000);
    }
  }

  function scrollToId(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  }

  /* ------------------------------------------------------ 17. DELEGATION */

  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    var themeBtn = t.closest("[data-theme-toggle]");
    if (themeBtn) { ev.preventDefault(); toggleTheme(); return; }

    var openBagBtn = t.closest("[data-open-bag]");
    if (openBagBtn) { ev.preventDefault(); openBag(); return; }

    var openMenuBtn = t.closest("[data-open-menu]");
    if (openMenuBtn) { ev.preventDefault(); openMenu(); return; }

    var backBtn = t.closest("[data-back-top]");
    if (backBtn) {
      ev.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
      return;
    }

    var seasonBtn = t.closest("[data-season]");
    if (seasonBtn) {
      ev.preventDefault();
      setState({ season: seasonBtn.getAttribute("data-season") });
      if (overlayOpen(menu)) closeOverlays();
      return;
    }

    var typeLink = t.closest("[data-type-link]");
    if (typeLink) {
      ev.preventDefault();
      var type = typeLink.getAttribute("data-type-link");
      setState({ type: type });
      var typeSelect = $("[data-type-filter]");
      if (typeSelect) typeSelect.value = type;
      if (overlayOpen(menu)) closeOverlays();
      scrollToId("products");
      return;
    }

    var cropBtn = t.closest("[data-crop]");
    if (cropBtn) {
      ev.preventDefault();
      var outsideChips = !cropBtn.closest("[data-crop-chips]");
      setState({ crop: cropBtn.getAttribute("data-crop") });
      if (outsideChips) scrollToId("products");
      return;
    }

    var showMore = t.closest("[data-show-more]");
    if (showMore) {
      ev.preventDefault();
      state.shown += 8;
      renderProducts();
      return;
    }

    var reset = t.closest("[data-filter-reset]");
    if (reset) {
      ev.preventDefault();
      var search = $("[data-search]");
      if (search) search.value = "";
      setState({ crop: "all", type: "all", query: "" });
      var allTypes = $("[data-type-filter]");
      if (allTypes) allTypes.value = "all";
      return;
    }

    var dealerReset = t.closest("[data-dealer-reset]");
    if (dealerReset) {
      ev.preventDefault();
      dealerDistrict = "all";
      var dealerSelect = $("[data-dealer-filter]");
      if (dealerSelect) dealerSelect.value = "all";
      renderDealers();
      return;
    }

    var clearQuery = t.closest("[data-clear-query]");
    if (clearQuery) {
      ev.preventDefault();
      var input = $("[data-search]");
      if (input) { input.value = ""; if (input.focus) input.focus(); }
      setState({ query: "" });
      return;
    }

    var accBtn = t.closest("[data-acc-trigger]");
    if (accBtn) {
      ev.preventDefault();
      var item = accBtn.closest("[data-acc-item]");
      var group = accBtn.closest("[data-acc]");
      var isOpen = item.classList.contains("is-open");
      if (group && !group.hasAttribute("data-acc-multi")) {
        $$("[data-acc-item]", group).forEach(function (other) {
          if (other === item) return;
          other.classList.remove("is-open");
          var btn = $("[data-acc-trigger]", other);
          if (btn) btn.setAttribute("aria-expanded", "false");
        });
      }
      item.classList.toggle("is-open", !isOpen);
      accBtn.setAttribute("aria-expanded", isOpen ? "false" : "true");
      return;
    }

    var closeBtn = t.closest("[data-close-overlay]");
    if (closeBtn) {
      var href = closeBtn.getAttribute("href");
      var isLink = closeBtn.tagName === "A" && href && href.length > 1;
      if (!isLink) ev.preventDefault();
      closeOverlays();
      return;
    }
  });

  var searchInput = $("[data-search]");
  if (searchInput) {
    searchInput.addEventListener("input", debounce(function () {
      setState({ query: searchInput.value.trim() });
    }, 200));
  }

  var typeFilter = $("[data-type-filter]");
  if (typeFilter) {
    typeFilter.addEventListener("change", function () {
      setState({ type: typeFilter.value });
    });
  }

  /* ------------------------------------------------------------ 18. BOOT */

  function boot() {
    applyTheme(currentTheme(), false);
    applyConfig();
    bindImages(document);
    renderMarquee();
    renderSeasons();
    renderPacket();
    renderCropChips();
    renderProducts();
    renderSeasonLabel();
    renderAdvisory();
    renderFaq();
    renderStories();
    bindDealers();
    bindCalculator();
    bindBubbleTip();
    observeReveal(document);
    onScroll();
    icons();
    if (S) S.syncBadges();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* ------------------------------------------------------ 19. PUBLIC API */

  window.AGRO_UI = {
    openBag: openBag,
    openMenu: openMenu,
    closeOverlays: closeOverlays,
    toggleTheme: toggleTheme,
    applyTheme: applyTheme,
    scrollToId: scrollToId,
    renderProducts: renderProducts,
    renderBag: function () { if (S) S.renderBag(); },
    state: function () {
      return { season: state.season, crop: state.crop, type: state.type, query: state.query };
    },
    setSeason: function (id) { setState({ season: id }); },
    money: money,
    esc: esc
  };
}());
