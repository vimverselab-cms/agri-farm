/* ==========================================================================
   AGRI FARM · store.js  —  shared basket, farmer profile, order refs, toasts
   --------------------------------------------------------------------------
   One small module used by every page. It exposes window.Store and keeps the
   basket badge, drawer and order page in sync through a single change event.

   Basket key = productId + "::" + packId  (a product can be sold in packs)
   Storage     = localStorage under CONFIG.storageKeys.basket, versioned.
   Every localStorage call is wrapped in try/catch: private mode, quota and
   corrupted JSON must never break the page.
   ========================================================================== */

(function () {
  "use strict";

  var CFG = window.CONFIG || {};
  var KEYS = CFG.storageKeys || {
    basket: "ag.basket.v1",
    farmer: "ag.farmer.v1",
    history: "ag.history.v1",
    viewed: "ag.viewed.v1",
    theme: "ag.theme.v1"
  };
  var CUR = CFG.currency || "৳";

  /* ------------------------------------------------------------------ utils */

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      if (parsed === null || typeof parsed === "undefined") return fallback;
      return parsed;
    } catch (err) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  /* ৳1,25,000 — Bangladeshi grouping (last three, then pairs). */
  function money(amount) {
    var n = Number(amount);
    if (!isFinite(n)) return CUR + "0";
    var neg = n < 0;
    n = Math.abs(Math.round(n));
    var str = String(n);
    var last3 = str.slice(-3);
    var rest = str.slice(0, -3);
    if (rest) last3 = "," + last3;
    rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    return (neg ? "-" : "") + CUR + rest + last3;
  }

  /* "8 kg" -> 8, "500 ml" -> 0.5, "10 g" -> 0.01, "1 set" -> 1 */
  function weightOf(size) {
    var m = String(size || "").toLowerCase().match(/([\d.]+)\s*(kg|g|ml|l|litre|kg\.)/);
    if (!m) return 0;
    var n = parseFloat(m[1]);
    if (!isFinite(n)) return 0;
    switch (m[2]) {
      case "g": return n / 1000;
      case "ml": return n / 1000;
      case "l":
      case "litre": return n;
      default: return n;
    }
  }

  function catalogue() {
    return Array.isArray(window.PRODUCTS) ? window.PRODUCTS : [];
  }

  function findProduct(id) {
    var list = catalogue();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function packsOf(product) {
    return (product && Array.isArray(product.packSizes)) ? product.packSizes : [];
  }

  function findPack(product, packId) {
    var packs = packsOf(product);
    if (!packs.length) return null;
    for (var i = 0; i < packs.length; i++) {
      if (packs[i].id === packId) return packs[i];
    }
    return null;
  }

  /* Basket line key. Falls back to the first pack when no pack is given. */
  function makeKey(productId, packId) {
    var p = findProduct(productId);
    if (!p) return null;
    var pack = findPack(p, packId) || packsOf(p)[0];
    if (!pack) return null;
    return p.id + "::" + pack.id;
  }

  /* ---------------------------------------------------------------- basket */

  var basket = new Map();          /* key -> quantity (packs) */
  var listeners = [];

  (function hydrate() {
    var raw = read(KEYS.basket, {});
    if (!raw || typeof raw !== "object") return;
    Object.keys(raw).forEach(function (key) {
      var qty = Math.max(0, Math.floor(Number(raw[key])));
      var parts = String(key).split("::");
      var product = findProduct(parts[0]);
      if (!product) return;                       /* unknown product: drop */
      var pack = findPack(product, parts[1]);
      if (!pack) return;                          /* old pack size: drop */
      if (qty > 0) {
        var cap = typeof product.stock === "number" ? Math.max(product.stock, 0) : 999;
        basket.set(key, Math.min(qty, Math.max(cap, 1)));
      }
    });
  }());

  function persistBasket() {
    var out = {};
    basket.forEach(function (qty, key) { out[key] = qty; });
    write(KEYS.basket, out);
  }

  function entries() {
    var list = [];
    basket.forEach(function (qty, key) {
      var parts = key.split("::");
      var product = findProduct(parts[0]);
      if (!product) return;
      var pack = findPack(product, parts[1]);
      if (!pack) return;
      list.push({
        key: key,
        id: product.id,
        packId: pack.id,
        qty: qty,
        product: product,
        pack: pack,
        unitPrice: pack.price,
        lineTotal: pack.price * qty,
        lineWeight: weightOf(pack.size) * qty
      });
    });
    return list;
  }

  function count() {
    var total = 0;
    basket.forEach(function (qty) { total += qty; });
    return total;
  }

  function subtotal() {
    return entries().reduce(function (sum, e) { return sum + e.lineTotal; }, 0);
  }

  function totalWeight() {
    return Math.round(entries().reduce(function (sum, e) { return sum + e.lineWeight; }, 0) * 100) / 100;
  }

  function deliveryFee(zone) {
    var d = CFG.delivery || { insideDhaka: 0, outsideDhaka: 0, freeAbove: 0 };
    if (!entries().length) return 0;
    var sub = subtotal();
    if (d.freeAbove && sub >= d.freeAbove) return 0;
    return zone === "insideDhaka" ? Number(d.insideDhaka || 0) : Number(d.outsideDhaka || 0);
  }

  function grandTotal(zone) {
    return subtotal() + deliveryFee(zone);
  }

  function notify(reason, detail) {
    syncBadges();
    renderBag();
    listeners.forEach(function (fn) {
      try { fn(reason || "change", detail || null); } catch (err) {}
    });
  }

  function qtyOf(id, packId) {
    var key = makeKey(id, packId);
    return key ? (basket.get(key) || 0) : 0;
  }

  function add(id, packId, qty) {
    var key = makeKey(id, packId);
    if (!key) return false;
    var product = findProduct(id);
    qty = Math.max(1, Math.floor(Number(qty) || 1));
    var cap = typeof product.stock === "number" ? product.stock : 999;
    if (cap <= 0) {
      toast("Out of stock — ask us on WhatsApp", { tone: "warn" });
      return false;
    }
    var next = (basket.get(key) || 0) + qty;
    if (next > cap) {
      next = cap;
      toast("Only " + cap + " packs left in stock", { tone: "warn" });
    }
    basket.set(key, next);
    persistBasket();
    notify("add", { key: key, qty: next });
    return true;
  }

  function setQty(key, qty) {
    if (!key) return;
    qty = Math.floor(Number(qty) || 0);
    if (qty <= 0) {
      basket.delete(key);
    } else {
      var parts = key.split("::");
      var product = findProduct(parts[0]);
      var cap = product && typeof product.stock === "number" ? Math.max(product.stock, 1) : 999;
      basket.set(key, Math.min(qty, cap));
    }
    persistBasket();
    notify("qty", { key: key, qty: qty });
  }

  function changeBy(key, delta) {
    setQty(key, (basket.get(key) || 0) + Number(delta || 0));
  }

  function remove(key) {
    if (!basket.has(key)) return;
    basket.delete(key);
    persistBasket();
    notify("remove", { key: key });
  }

  function clear() {
    basket.clear();
    persistBasket();
    notify("clear", null);
  }

  /* ----------------------------------------------------------- toast system */

  function toastHost() {
    var host = document.getElementById("toast-host");
    if (host) return host;
    host = document.createElement("div");
    host.id = "toast-host";
    host.className = "toast-host";
    host.setAttribute("role", "status");
    host.setAttribute("aria-live", "polite");
    host.setAttribute("aria-atomic", "false");
    document.body.appendChild(host);
    return host;
  }

  function toast(message, opts) {
    if (!message) return;
    opts = opts || {};
    var host = toastHost();
    var el = document.createElement("div");
    el.className = "toast" + (opts.tone ? " toast--" + opts.tone : "");
    var icon = opts.tone === "warn" ? "alert-triangle" : (opts.tone === "error" ? "x-circle" : "check-circle-2");
    el.innerHTML =
      '<span class="toast__icon"><i data-lucide="' + icon + '"></i></span>' +
      '<span class="toast__text">' + esc(message) + "</span>" +
      (opts.action ? '<button type="button" class="toast__action" data-toast-action>' + esc(opts.action) + "</button>" : "");
    host.appendChild(el);
    if (window.lucide) window.lucide.createIcons();

    var timer = window.setTimeout(function () { hide(); }, opts.duration || 3200);
    function hide() {
      window.clearTimeout(timer);
      el.classList.add("is-out");
      window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 340);
    }
    if (opts.action) {
      el.addEventListener("click", function (ev) {
        if (ev.target.closest("[data-toast-action]") && typeof opts.onAction === "function") {
          opts.onAction();
          hide();
        }
      });
    }
  }

  /* ------------------------------------------------------- fly to bag effect */

  function reducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function bagAnchor() {
    return document.querySelector("[data-bag-anchor]") ||
           document.getElementById("bag-button") ||
           document.querySelector("[data-open-bag]");
  }

  function flyToBag(fromEl) {
    if (reducedMotion()) return;
    var target = bagAnchor();
    if (!target || !fromEl) return;
    var from = fromEl.getBoundingClientRect();
    var to = target.getBoundingClientRect();
    var dot = document.createElement("span");
    dot.className = "fly-dot";
    dot.setAttribute("aria-hidden", "true");
    dot.style.left = (from.left + from.width / 2 - 9) + "px";
    dot.style.top = (from.top + from.height / 2 - 9) + "px";
    document.body.appendChild(dot);

    var dx = (to.left + to.width / 2) - (from.left + from.width / 2);
    var dy = (to.top + to.height / 2) - (from.top + from.height / 2);
    requestAnimationFrame(function () {
      dot.style.transform = "translate(" + dx + "px," + dy + "px) scale(.35)";
      dot.style.opacity = "0.15";
    });
    window.setTimeout(function () {
      if (dot.parentNode) dot.parentNode.removeChild(dot);
      bumpBag();
    }, 620);
  }

  function bumpBag() {
    var target = bagAnchor();
    if (!target) return;
    target.classList.remove("is-bumped");
    void target.offsetWidth;
    target.classList.add("is-bumped");
    window.setTimeout(function () { target.classList.remove("is-bumped"); }, 620);
  }

  /* --------------------------------------------------------------- badges */

  function syncBadges() {
    var n = count();
    document.querySelectorAll("[data-bag-count]").forEach(function (el) {
      el.textContent = n ? String(n) : "";
      el.classList.toggle("is-hidden", n === 0);
      el.setAttribute("data-empty", n === 0 ? "true" : "false");
    });
    document.querySelectorAll("[data-bag-total]").forEach(function (el) {
      el.textContent = money(subtotal());
    });
    document.querySelectorAll("[data-bag-count-label]").forEach(function (el) {
      el.textContent = n === 1 ? "1 item" : n + " items";
    });
  }

  /* ------------------------------------------------- drawer / order rendering */

  function bagRowHTML(e) {
    var p = e.product;
    var img = p.image || (window.ASSETS && window.ASSETS.fallback) || "/assets/img/fallback.svg";
    return '' +
      '<article class="bag-row" data-row="' + esc(e.key) + '">' +
        '<a class="bag-row__media" href="/product?id=' + encodeURIComponent(p.id) + '" tabindex="-1" aria-hidden="true">' +
          '<img src="' + esc(img) + '" alt="" width="72" height="72" loading="lazy" ' +
               'onerror="this.onerror=null;this.src=\'/assets/img/fallback.svg\'">' +
        "</a>" +
        '<div class="bag-row__body">' +
          '<p class="bag-row__brand">' + esc(p.brand) + "</p>" +
          '<a class="bag-row__name" href="/product?id=' + encodeURIComponent(p.id) + '">' + esc(p.name) + "</a>" +
          '<p class="bag-row__pack">' + esc(e.pack.size) + (e.pack.note ? " · " + esc(e.pack.note) : "") + "</p>" +
          '<div class="bag-row__foot">' +
            '<div class="stepper stepper--sm">' +
              '<button type="button" class="stepper__btn" data-dec="' + esc(e.key) + '" aria-label="One less pack of ' + esc(p.name) + '">' +
                '<i data-lucide="minus"></i>' +
              "</button>" +
              '<span class="stepper__value" aria-live="polite">' + e.qty + "</span>" +
              '<button type="button" class="stepper__btn" data-inc="' + esc(e.key) + '" aria-label="One more pack of ' + esc(p.name) + '">' +
                '<i data-lucide="plus"></i>' +
              "</button>" +
            "</div>" +
            '<span class="bag-row__price">' + money(e.lineTotal) + "</span>" +
          "</div>" +
        "</div>" +
        '<button type="button" class="bag-row__remove" data-remove="' + esc(e.key) + '" aria-label="Remove ' + esc(p.name) + ' from basket">' +
          '<i data-lucide="trash-2"></i>' +
        "</button>" +
      "</article>";
  }

  function emptyBagHTML() {
    return '' +
      '<div class="bag-empty">' +
        '<span class="bag-empty__icon"><i data-lucide="shopping-bag"></i></span>' +
        "<h3>Your basket is empty</h3>" +
        "<p>Seasonal seed sells out early. Pick what you need and it will wait here for you.</p>" +
        '<a class="btn btn--primary btn--sm" href="/#products">Browse seed &amp; fertiliser</a>' +
      "</div>";
  }

  function renderBag() {
    document.querySelectorAll("[data-bag-list]").forEach(function (host) {
      var list = entries();
      host.innerHTML = list.length ? list.map(bagRowHTML).join("") : emptyBagHTML();
    });
    document.querySelectorAll("[data-bag-summary]").forEach(function (host) {
      host.classList.toggle("is-empty", entries().length === 0);
    });
    document.querySelectorAll("[data-bag-subtotal]").forEach(function (el) {
      el.textContent = money(subtotal());
    });
    document.querySelectorAll("[data-bag-weight]").forEach(function (el) {
      var w = totalWeight();
      el.textContent = w > 0 ? w + " kg" : "—";
    });
    if (window.lucide) window.lucide.createIcons();
    syncBadges();
  }

  /* "Added ✓" button state + fly animation, shared by every card. */
  function flashAdded(btn) {
    if (!btn) return;
    if (!btn.dataset.label) btn.dataset.label = btn.innerHTML;
    btn.classList.add("is-added");
    btn.innerHTML = '<i data-lucide="check"></i><span>Added</span>';
    if (window.lucide) window.lucide.createIcons();
    window.clearTimeout(btn._addedTimer);
    btn._addedTimer = window.setTimeout(function () {
      btn.classList.remove("is-added");
      btn.innerHTML = btn.dataset.label;
      if (window.lucide) window.lucide.createIcons();
    }, 1500);
  }

  /* ------------------------------------------------------------- delegation */

  document.addEventListener("click", function (ev) {
    var t = ev.target;

    var addBtn = t.closest("[data-add]");
    if (addBtn) {
      ev.preventDefault();
      var id = addBtn.getAttribute("data-add");
      var packId = addBtn.getAttribute("data-pack") || null;
      var qty = Number(addBtn.getAttribute("data-qty") || 1);
      var ok = add(id, packId, qty);
      if (ok) {
        var product = findProduct(id);
        flyToBag(addBtn);
        flashAdded(addBtn);
        toast((product ? product.name : "Item") + " added to your basket", {
          action: "View basket",
          onAction: function () {
            if (window.AGRO_UI && typeof window.AGRO_UI.openBag === "function") window.AGRO_UI.openBag();
            else window.location.href = "/order";
          }
        });
      }
      return;
    }

    var inc = t.closest("[data-inc]");
    if (inc) { ev.preventDefault(); changeBy(inc.getAttribute("data-inc"), 1); return; }

    var dec = t.closest("[data-dec]");
    if (dec) { ev.preventDefault(); changeBy(dec.getAttribute("data-dec"), -1); return; }

    var rem = t.closest("[data-remove]");
    if (rem) {
      ev.preventDefault();
      remove(rem.getAttribute("data-remove"));
      toast("Removed from your basket");
      return;
    }

    var clr = t.closest("[data-clear-bag]");
    if (clr) {
      ev.preventDefault();
      clear();
      toast("Basket cleared");
    }
  });

  /* Keep other tabs / pages in step. */
  window.addEventListener("storage", function (ev) {
    if (!ev || ev.key !== KEYS.basket) return;
    basket.clear();
    var raw = read(KEYS.basket, {});
    if (raw && typeof raw === "object") {
      Object.keys(raw).forEach(function (key) {
        var qty = Math.floor(Number(raw[key]));
        var parts = String(key).split("::");
        var product = findProduct(parts[0]);
        if (product && findPack(product, parts[1]) && qty > 0) basket.set(key, qty);
      });
    }
    syncBadges();
    renderBag();
  });

  /* ------------------------------------------------------- farmer profile --
     Saved details stay in this browser only. Up to 6 saved contacts/addresses,
     de-duplicated by phone + address, newest first.                         */

  var farmer = (function () {
    var data = read(KEYS.farmer, {});
    if (!data || typeof data !== "object" || Array.isArray(data)) data = {};
    if (!Array.isArray(data.addresses)) data.addresses = [];

    function clean(value, max) {
      return String(value == null ? "" : value).trim().slice(0, max || 120);
    }

    function get() {
      return {
        name: clean(data.name),
        phone: clean(data.phone, 20),
        village: clean(data.village),
        district: clean(data.district, 40),
        land: clean(data.land, 16),
        landUnit: clean(data.landUnit, 10) || "bigha",
        addresses: data.addresses.slice(0, 6)
      };
    }

    function persist() {
      data.addresses = data.addresses.slice(0, 6);
      write(KEYS.farmer, data);
    }

    function save(profile) {
      profile = profile || {};
      data.name = clean(profile.name);
      data.phone = clean(profile.phone, 20);
      data.village = clean(profile.village);
      data.district = clean(profile.district, 40);
      data.land = clean(profile.land, 16);
      data.landUnit = clean(profile.landUnit, 10) || "bigha";
      if (profile.address) addAddress(profile);
      persist();
      return get();
    }

    function addresses() {
      return data.addresses.slice(0, 6);
    }

    function addAddress(entry) {
      entry = entry || {};
      var phone = clean(entry.phone, 20).replace(/[^\d+]/g, "");
      var address = clean(entry.village || entry.address, 160);
      if (!phone || !address) return false;
      var dupKey = phone + "|" + address.toLowerCase();
      data.addresses = data.addresses.filter(function (a) {
        var k = clean(a.phone, 20).replace(/[^\d+]/g, "") + "|" + clean(a.village || a.address, 160).toLowerCase();
        return k !== dupKey;
      });
      data.addresses.unshift({
        id: "a" + Date.now().toString(36),
        name: clean(entry.name),
        phone: phone,
        village: address,
        district: clean(entry.district, 40),
        land: clean(entry.land, 16)
      });
      persist();
      return true;
    }

    function removeAddress(id) {
      data.addresses = data.addresses.filter(function (a) { return a.id !== id; });
      persist();
    }

    function clear() {
      data = { addresses: [] };
      try { localStorage.removeItem(KEYS.farmer); } catch (err) {}
    }

    return {
      get: get,
      save: save,
      addresses: addresses,
      addAddress: addAddress,
      removeAddress: removeAddress,
      clear: clear
    };
  }());

  /* ---------------------------------------------------------- order history --
     Last 20 submissions, kept locally so a farmer can quote the reference.  */

  var history = {
    list: function () {
      var list = read(KEYS.history, []);
      return Array.isArray(list) ? list.slice(0, 20) : [];
    },
    add: function (entry) {
      if (!entry || !entry.ref) return;
      var list = history.list();
      list.unshift({
        ref: entry.ref,
        at: entry.at || new Date().toISOString(),
        total: Number(entry.total) || 0,
        items: Number(entry.items) || 0,
        name: String(entry.name || "").slice(0, 80),
        district: String(entry.district || "").slice(0, 40)
      });
      write(KEYS.history, list.slice(0, 20));
    },
    clear: function () { write(KEYS.history, []); }
  };

  /* --------------------------------------------------------- recently viewed */

  var viewed = {
    list: function () {
      var ids = read(KEYS.viewed || "ag.viewed.v1", []);
      if (!Array.isArray(ids)) return [];
      return ids.map(findProduct).filter(Boolean).slice(0, 8);
    },
    add: function (id) {
      if (!findProduct(id)) return;
      var ids = read(KEYS.viewed || "ag.viewed.v1", []);
      if (!Array.isArray(ids)) ids = [];
      ids = ids.filter(function (x) { return x !== id && findProduct(x); });
      ids.unshift(id);
      write(KEYS.viewed || "ag.viewed.v1", ids.slice(0, 8));
    }
  };

  /* ------------------------------------------------------------ order ref id --
     PREFIX-YYMMDD-XXXX, e.g. AG-261114-K7Q2                                  */

  function makeRef() {
    var now = new Date();
    var yy = String(now.getFullYear()).slice(-2);
    var mm = String(now.getMonth() + 1).padStart(2, "0");
    var dd = String(now.getDate()).padStart(2, "0");
    var alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var tail = "";
    for (var i = 0; i < 4; i++) {
      tail += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
    }
    return (CFG.refPrefix || "AG") + "-" + yy + mm + dd + "-" + tail;
  }

  function waLink(message) {
    var number = CFG.whatsappNumber || "";
    return "https://wa.me/" + number + "?text=" + encodeURIComponent(message || "");
  }

  function openWhatsApp(message) {
    var url = waLink(message);
    var win = window.open(url, "_blank", "noopener");
    if (!win) window.location.href = url;
    return url;
  }

  /* -------------------------------------------------------------- public API */

  window.Store = {
    /* money + strings */
    money: money,
    esc: esc,
    weightOf: weightOf,
    /* basket */
    add: add,
    setQty: setQty,
    changeBy: changeBy,
    remove: remove,
    clear: clear,
    entries: entries,
    count: count,
    subtotal: subtotal,
    totalWeight: totalWeight,
    deliveryFee: deliveryFee,
    total: grandTotal,
    qtyOf: qtyOf,
    keyFor: makeKey,
    /* ui */
    toast: toast,
    flyToBag: flyToBag,
    bumpBag: bumpBag,
    syncBadges: syncBadges,
    renderBag: renderBag,
    onChange: function (fn) { if (typeof fn === "function") listeners.push(fn); },
    /* people + orders */
    farmer: farmer,
    history: history,
    viewed: viewed,
    makeRef: makeRef,
    waLink: waLink,
    openWhatsApp: openWhatsApp
  };

  /* First paint: refresh badges/drawer once the DOM is ready. */
  function boot() {
    syncBadges();
    renderBag();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

}());
