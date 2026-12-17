/* ==========================================================================
   AGRI FARM · order.js  —  basket review, farmer details, WhatsApp handoff
   --------------------------------------------------------------------------
   This page is a paper form, not a checkout: nothing is charged, nothing is
   posted anywhere. It reads the basket from Store, lets the farmer check the
   packs and the delivery charge, then writes one WhatsApp message with a
   reference ID that the shop confirms by hand.

   Everything page-specific lives here; the header, drawer, theme, toasts and
   WhatsApp bubble come from app.js / store.js so they behave identically to
   the rest of the site.
   ========================================================================== */

(function () {
  "use strict";

  var CFG = window.CONFIG || {};
  var S = window.Store || null;
  var CUR = CFG.currency || "৳";
  var KEYS = CFG.storageKeys || {};

  /* ------------------------------------------------------------------ utils */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function on(el, ev, fn, opts) { if (el) el.addEventListener(ev, fn, opts); }

  function esc(value) {
    if (S && S.esc) return S.esc(value);
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function money(n) {
    if (S && S.money) return S.money(n);
    return CUR + Math.round(Number(n) || 0);
  }

  function icons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") window.lucide.createIcons();
  }

  function toast(msg, opts) {
    if (S && S.toast) S.toast(msg, opts);
  }

  function num(value, fallback) {
    var n = parseFloat(value);
    return isFinite(n) ? n : (fallback || 0);
  }

  function trimNum(n) {
    if (!isFinite(n)) return "0";
    return String(Math.round(n * 100) / 100);
  }

  function reduced() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* Show/hide helper: keeps the class and the attribute in step, because some
     blocks use `display:grid` and would beat the native [hidden] rule. */
  function show(el, visible) {
    if (!el) return;
    el.classList.toggle("is-hidden", !visible);
    el.hidden = !visible;
  }

  function scrollTo(el) {
    if (!el) return;
    var y = el.getBoundingClientRect().top + window.pageYOffset - 88;
    window.scrollTo({ top: Math.max(0, y), behavior: reduced() ? "auto" : "smooth" });
  }

  /* ------------------------------------------------------------- districts --
     All 64 districts, alphabetical. Kept here (not in config.js) because it is
     data the shop never changes; the delivery zone is what costs money.       */

  var DISTRICTS = [
    "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura", "Brahmanbaria",
    "Chandpur", "Chapainawabganj", "Chattogram", "Chuadanga", "Cox's Bazar", "Cumilla",
    "Dhaka", "Dinajpur", "Faridpur", "Feni", "Gaibandha", "Gazipur", "Gopalganj",
    "Habiganj", "Jamalpur", "Jashore", "Jhalokati", "Jhenaidah", "Joypurhat", "Khagrachhari",
    "Khulna", "Kishoreganj", "Kurigram", "Kushtia", "Lakshmipur", "Lalmonirhat", "Madaripur",
    "Magura", "Manikganj", "Meherpur", "Moulvibazar", "Munshiganj", "Mymensingh", "Naogaon",
    "Narail", "Narayanganj", "Narsingdi", "Natore", "Netrokona", "Nilphamari", "Noakhali",
    "Pabna", "Panchagarh", "Patuakhali", "Pirojpur", "Rajbari", "Rajshahi", "Rangamati",
    "Rangpur", "Satkhira", "Shariatpur", "Sherpur", "Sirajganj", "Sunamganj", "Sylhet",
    "Tangail", "Thakurgaon"
  ];

  var PAY_LABEL = { bkash: "bKash", nagad: "Nagad", rocket: "Rocket", cod: "Cash on delivery" };
  var ZONE_LABEL = { insideDhaka: "Inside Dhaka city", outsideDhaka: "Outside Dhaka" };

  /* --------------------------------------------------------------- state */

  var state = {
    zone: "outsideDhaka",
    pay: "bkash",
    submitted: false,
    lastRef: "",
    lastLink: ""
  };

  var form = $("[data-order-form]");
  var mainGrid = $("[data-order-main]");
  var emptyState = $("[data-order-empty]");
  var successPanel = $("[data-order-success]");
  var stickyBar = $("[data-sticky-bar]");

  function field(name) {
    return $('[data-f="' + name + '"]');
  }

  function valueOf(name) {
    var el = field(name);
    if (!el) return "";
    return String(el.value == null ? "" : el.value).trim();
  }

  /* ------------------------------------------------------------ basket UI */

  function packLine(e) {
    var parts = [e.pack.size + " pack"];
    if (e.product.type === "Seed") {
      var kg = S ? S.weightOf(e.pack.size) : 0;
      if (kg > 0) parts.push(money(Math.round(e.unitPrice / kg)) + " per kg");
    } else if (e.pack.note) {
      parts.push(e.pack.note);
    }
    if (e.qty > 1) parts.push(trimNum(e.lineWeight) + " kg in total");
    return parts.join(" · ");
  }

  function rowHTML(e) {
    var p = e.product;
    var img = p.image || (window.ASSETS && window.ASSETS.fallback) || "/assets/img/fallback.svg";
    return '' +
      '<article class="bag-row" data-row="' + esc(e.key) + '">' +
        '<a class="bag-row__media" href="/product?id=' + encodeURIComponent(p.id) + '" tabindex="-1" aria-hidden="true">' +
          '<img src="' + esc(img) + '" alt="" width="72" height="72" loading="lazy" ' +
               'onerror="this.onerror=null;this.src=\'/assets/img/fallback.svg\'">' +
        "</a>" +
        '<div class="bag-row__body">' +
          '<p class="bag-row__brand">' + esc(p.brand) + " · " + esc(p.type) + "</p>" +
          '<a class="bag-row__name" href="/product?id=' + encodeURIComponent(p.id) + '">' + esc(p.name) + "</a>" +
          '<p class="bag-row__pack">' + esc(packLine(e)) + "</p>" +
          '<div class="bag-row__foot">' +
            '<div class="stepper stepper--sm">' +
              '<button type="button" class="stepper__btn" data-dec="' + esc(e.key) + '" ' +
                      'aria-label="One pack fewer of ' + esc(p.name) + '">' +
                '<i data-lucide="minus" aria-hidden="true"></i>' +
              "</button>" +
              '<span class="stepper__value" aria-live="polite">' + e.qty + "</span>" +
              '<button type="button" class="stepper__btn" data-inc="' + esc(e.key) + '" ' +
                      'aria-label="One more pack of ' + esc(p.name) + '">' +
                '<i data-lucide="plus" aria-hidden="true"></i>' +
              "</button>" +
            "</div>" +
            '<span class="bag-row__price">' + money(e.lineTotal) + "</span>" +
          "</div>" +
        "</div>" +
        '<button type="button" class="bag-row__remove" data-remove="' + esc(e.key) + '" ' +
                'aria-label="Remove ' + esc(p.name) + ' from the order">' +
          '<i data-lucide="trash-2" aria-hidden="true"></i>' +
        "</button>" +
      "</article>";
  }

  function renderBasket() {
    var list = $("[data-order-list]");
    var entries = S ? S.entries() : [];
    var empty = entries.length === 0;

    if (list) {
      list.innerHTML = empty
        ? '<p class="small muted" style="padding:.5rem 0">Nothing in the basket yet. ' +
          '<a class="mini-link" href="/#products">Pick something from the shelf</a>.</p>'
        : entries.map(rowHTML).join("");
    }

    var packs = entries.reduce(function (sum, e) { return sum + e.qty; }, 0);
    var lineLabel = packs === 1 ? "1 pack" : packs + " packs";
    $$("[data-order-count-label]").forEach(function (el) { el.textContent = lineLabel; });
    $$("[data-order-count]").forEach(function (el) { el.textContent = lineLabel; });

    show(emptyState, empty && !state.submitted);
    show(mainGrid, !empty && !state.submitted);
    show(stickyBar, !empty && !state.submitted);
    if (form) {
      var sendBtn = $("[data-send-btn]", form);
      if (sendBtn) sendBtn.disabled = empty;
    }

    renderSummary();
    icons();
  }

  function deliveryNow() {
    if (!S) return 0;
    return S.deliveryFee(state.zone);
  }

  function renderSummary() {
    var entries = S ? S.entries() : [];
    var subtotal = S ? S.subtotal() : 0;
    var weight = S ? S.totalWeight() : 0;
    var fee = deliveryNow();
    var total = subtotal + fee;
    var freeAbove = num((CFG.delivery || {}).freeAbove, 0);

    var packs = entries.reduce(function (sum, e) { return sum + e.qty; }, 0);
    var lines = [
      ["Items · " + packs + " pack" + (packs === 1 ? "" : "s"), money(subtotal)],
      ["Seed &amp; goods weight", weight > 0 ? trimNum(weight) + " kg" : "—"],
      ["Delivery · " + esc(ZONE_LABEL[state.zone] || ""), fee === 0 ? "Free" : money(fee)]
    ];

    var host = $("[data-summary-lines]");
    if (host) {
      host.innerHTML = lines.map(function (pair) {
        return '<div class="summary__line"><span>' + pair[0] + "</span><b>" +
          (pair[0].indexOf("Delivery") === 0 && fee === 0 ? "Free" : pair[1]) + "</b></div>";
      }).join("");
    }

    $$("[data-order-total]").forEach(function (el) { el.textContent = money(total); });

    var stickyNote = $("[data-sticky-note]");
    if (stickyNote) {
      stickyNote.textContent = packs
        ? packs + " pack" + (packs === 1 ? "" : "s") + " · " + money(total) + " with delivery"
        : "Delivery added below";
    }

    /* free-delivery progress */
    var pct = freeAbove > 0 ? Math.min(100, Math.round((subtotal / freeAbove) * 100)) : 100;
    var bar = $("[data-progress-bar]");
    var track = $("[data-progress]");
    var text = $("[data-progress-text]");
    if (bar) {
      bar.style.width = pct + "%";
      bar.classList.toggle("is-full", pct >= 100);
    }
    if (track) track.setAttribute("aria-valuenow", String(pct));
    if (text) {
      text.textContent = pct >= 100
        ? "Free delivery unlocked — the shop will confirm the parcel."
        : "Add " + money(Math.max(0, freeAbove - subtotal)) + " more for free delivery.";
    }
  }

  /* --------------------------------------------------------- delivery zone */

  function syncZone() {
    $$("[data-zone]").forEach(function (btn) {
      var on_ = btn.getAttribute("data-zone") === state.zone;
      btn.setAttribute("aria-pressed", on_ ? "true" : "false");
    });
  }

  $$("[data-zone]").forEach(function (btn) {
    on(btn, "click", function () {
      state.zone = btn.getAttribute("data-zone");
      syncZone();
      renderSummary();
    });
  });

  /* --------------------------------------------------------------- payment */

  function syncPay() {
    $$("[data-pay]").forEach(function (btn) {
      var on_ = btn.getAttribute("data-pay") === state.pay;
      btn.setAttribute("aria-pressed", on_ ? "true" : "false");
    });
    var trxGroup = $("[data-trx-group]");
    var needsTrx = state.pay !== "cod";
    show(trxGroup, needsTrx);
    var trx = field("trx");
    var sender = field("sender");
    if (trx) trx.disabled = !needsTrx;
    if (sender) sender.disabled = !needsTrx;
  }

  $$("[data-pay]").forEach(function (btn) {
    on(btn, "click", function () {
      state.pay = btn.getAttribute("data-pay");
      syncPay();
      renderSummary();
    });
  });

  /* ------------------------------------------------------- district select */

  function fillDistricts() {
    var select = field("district");
    if (!select) return;
    select.innerHTML = '<option value="">Choose your district</option>' +
      DISTRICTS.map(function (d) {
        return '<option value="' + esc(d) + '">' + esc(d) + "</option>";
      }).join("");
  }

  /* --------------------------------------------------------- saved farmers */

  function savedList() {
    return (S && S.farmer) ? S.farmer.addresses() : [];
  }

  function renderSaved() {
    var wrap = $("[data-saved-wrap]");
    var host = $("[data-saved-cards]");
    var clearBtn = $("[data-clear-farmer]");
    var list = savedList();
    var profile = (S && S.farmer) ? S.farmer.get() : {};

    var hasSaved = list.length > 0 || !!(profile.name || profile.phone || profile.village);
    if (clearBtn) clearBtn.classList.toggle("is-hidden", !hasSaved);
    show(wrap, list.length > 0);
    if (!host) return;

    host.innerHTML = list.map(function (a) {
      var line = [a.village, a.district].filter(Boolean).join(", ");
      return '' +
        '<div class="saved-card">' +
          '<div class="saved-card__row">' +
            "<b>" + esc(a.name || "Saved contact") + " · " + esc(a.phone) + "</b>" +
            '<span class="row" style="gap:.4rem;flex-wrap:nowrap">' +
              '<button class="mini-link" type="button" data-use-saved="' + esc(a.id) + '">Use this</button>' +
              '<button class="bag-row__remove" type="button" data-del-saved="' + esc(a.id) + '" ' +
                      'style="position:static;width:26px;height:26px" ' +
                      'aria-label="Delete the saved address for ' + esc(a.phone) + '">' +
                '<i data-lucide="trash-2" aria-hidden="true"></i>' +
              "</button>" +
            "</span>" +
          "</div>" +
          "<span>" + esc(line || "No address saved") + "</span>" +
        "</div>";
    }).join("");

    icons();
  }

  function prefillFrom(profile) {
    if (!profile) return;
    ["name", "phone", "village", "district", "land", "landUnit"].forEach(function (key) {
      var el = field(key);
      if (!el || el.value) return;
      var v = profile[key];
      if (v === undefined || v === null || v === "") return;
      el.value = String(v);
    });
    var save = field("save");
    if (save) save.checked = true;
  }

  /* Delegated so re-rendered saved cards keep working. */
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    var use = t.closest("[data-use-saved]");
    if (use) {
      ev.preventDefault();
      var id = use.getAttribute("data-use-saved");
      var entry = savedList().filter(function (a) { return a.id === id; })[0];
      if (!entry) return;
      prefillFrom({
        name: entry.name, phone: entry.phone, village: entry.village,
        district: entry.district, land: entry.land
      });
      toast("Saved details filled in");
      renderSaved();
      return;
    }

    var del = t.closest("[data-del-saved]");
    if (del) {
      ev.preventDefault();
      if (S && S.farmer) S.farmer.removeAddress(del.getAttribute("data-del-saved"));
      renderSaved();
      toast("Saved address removed");
      return;
    }

    var clearFarmer = t.closest("[data-clear-farmer]");
    if (clearFarmer) {
      ev.preventDefault();
      if (S && S.farmer) S.farmer.clear();
      renderSaved();
      toast("Saved details cleared from this browser");
      return;
    }

    var copyRef = t.closest("[data-copy-ref]");
    if (copyRef) {
      ev.preventDefault();
      copyText(state.lastRef, "Reference copied — paste it in the WhatsApp chat");
      return;
    }

    var historyClear = t.closest("[data-history-clear]");
    if (historyClear) {
      ev.preventDefault();
      if (S && S.history) S.history.clear();
      renderHistory();
      toast("Local order history cleared");
    }
  });

  function copyText(text, message) {
    if (!text) return;
    function done() { toast(message || "Copied"); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
      return;
    }
    fallback();
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        done();
      } catch (err) {
        toast("Could not copy — write it down instead", { tone: "warn" });
      }
    }
  }

  /* ----------------------------------------------------------- validation */

  var ERROR_TEXT = {
    name: "Write the name of the person who will receive the parcel.",
    phone: "A working mobile number — 11 digits starting 01.",
    village: "Add the village or area with one landmark, so the bus parcel finds you.",
    district: "Choose your district.",
    land: "Land size should be a number, or leave it empty.",
    trx: "Paste the TrxID from your bKash/Nagad/Rocket message.",
    sender: "That does not look like a mobile number — check it or leave it empty.",
    basket: "Your basket is empty — add a pack before sending."
  };

  function normalisePhone(raw) {
    var digits = String(raw || "").replace(/[^\d]/g, "");
    if (digits.length === 13 && digits.indexOf("880") === 0) digits = "0" + digits.slice(3);
    if (digits.length === 12 && digits.indexOf("88") === 0) digits = digits.slice(2);
    return digits;
  }

  function markInvalid(name, bad) {
    var el = field(name);
    if (!el) return;
    if (bad) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
  }

  function collect() {
    var errors = [];
    var name = valueOf("name");
    var phoneRaw = valueOf("phone");
    var phone = normalisePhone(phoneRaw);
    var village = valueOf("village");
    var district = valueOf("district");
    var land = valueOf("land");
    var landUnit = valueOf("landUnit") || "bigha";
    var note = valueOf("note");
    var trx = valueOf("trx");
    var senderRaw = valueOf("sender");
    var sender = normalisePhone(senderRaw);
    var save = field("save") ? field("save").checked : true;

    if (name.length < 2) errors.push({ f: "name", m: ERROR_TEXT.name });
    if (!/^01[3-9]\d{8}$/.test(phone)) errors.push({ f: "phone", m: ERROR_TEXT.phone });
    if (village.length < 6) errors.push({ f: "village", m: ERROR_TEXT.village });
    if (!district) errors.push({ f: "district", m: ERROR_TEXT.district });
    if (land !== "" && !(num(land, -1) >= 0)) errors.push({ f: "land", m: ERROR_TEXT.land });
    if (state.pay !== "cod") {
      if (!/^[A-Za-z0-9]{6,24}$/.test(trx)) errors.push({ f: "trx", m: ERROR_TEXT.trx });
      if (senderRaw && !/^01[3-9]\d{8}$/.test(sender)) errors.push({ f: "sender", m: ERROR_TEXT.sender });
    }
    if (!S || S.count() === 0) errors.push({ f: "", m: ERROR_TEXT.basket });

    return {
      ok: errors.length === 0,
      errors: errors,
      data: {
        name: name,
        phone: phone,
        village: village,
        district: district,
        land: land === "" ? "" : trimNum(num(land, 0)),
        landUnit: landUnit,
        note: note,
        pay: state.pay,
        trx: state.pay === "cod" ? "" : trx.toUpperCase(),
        sender: sender,
        zone: state.zone,
        save: save
      }
    };
  }

  function showErrors(errors) {
    var box = $("[data-error-box]");
    var list = $("[data-error-list]");
    $$("[data-f]").forEach(function (el) {
      var key = el.getAttribute("data-f");
      markInvalid(key, errors.some(function (e) { return e.f === key; }));
    });
    if (!box || !list) return;
    if (!errors.length) {
      box.classList.remove("is-open");
      list.innerHTML = "";
      return;
    }
    list.innerHTML = errors.map(function (e) { return "<li>" + esc(e.m) + "</li>"; }).join("");
    box.classList.add("is-open");
    icons();
    scrollTo(box);
    var first = errors[0].f ? field(errors[0].f) : null;
    if (first && first.focus) window.setTimeout(function () { first.focus(); }, 120);
  }

  /* ------------------------------------------------------- WhatsApp message */

  function itemLine(e, index) {
    return (index + 1) + ". " + e.product.name + " (" + e.id + ") " +
      e.pack.size + " × " + e.qty + " — " + money(e.lineTotal);
  }

  function stamp() {
    var d = new Date();
    try {
      return d.toLocaleString("en-GB", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: true
      });
    } catch (err) {
      return d.toISOString().slice(0, 16).replace("T", " ");
    }
  }

  function composeMessage(d, ref, entries) {
    var fee = (S ? S.deliveryFee(d.zone) : 0);
    var subtotal = entries.reduce(function (sum, e) { return sum + e.lineTotal; }, 0);
    var total = subtotal + fee;
    var brand = (CFG.brand && CFG.brand.name) || "AGRO";

    var head = [
      "🌱 " + brand + " ORDER — Ref: " + ref,
      "👤 Farmer: " + d.name + " · 📞 " + d.phone + " · 📍 District: " + d.district,
      "🏠 Address: " + d.village
    ];
    if (d.land) head.push("🌾 Land: " + d.land + " " + d.landUnit);

    var payLine = "💰 Total: " + money(total) + " · " + PAY_LABEL[d.pay];
    if (d.pay !== "cod" && d.trx) payLine += " · TrxID: " + d.trx;
    if (d.pay !== "cod" && d.sender) payLine += " · from " + d.sender;

    var tail = [
      "🚚 Delivery: " + ZONE_LABEL[d.zone] + " · " + (fee === 0 ? "Free (over " + money(num((CFG.delivery || {}).freeAbove, 0)) + ")" : money(fee)),
      payLine
    ];
    if (d.note) tail.push("📝 Note: " + d.note);
    tail.push("🕒 Time: " + stamp());

    var lines = entries.map(itemLine);
    var dropped = 0;

    function assemble(keep, drop) {
      var body = keep.slice();
      if (drop > 0) body.push("…+" + drop + " more item" + (drop === 1 ? "" : "s") + " (total above)");
      return head.concat(["🧾 Items:"], body, tail).join("\n");
    }

    var msg = assemble(lines, 0);
    while (msg.length > 1700 && lines.length - dropped > 1) {
      dropped += 1;
      msg = assemble(lines.slice(0, lines.length - dropped), dropped);
    }
    if (msg.length > 1780) msg = msg.slice(0, 1770) + " …";
    return msg;
  }

  /* -------------------------------------------------------------- success */

  function renderHistory() {
    var wrap = $("[data-history-wrap]");
    var host = $("[data-history-list]");
    if (!host) return;
    var list = (S && S.history) ? S.history.list() : [];
    show(wrap, list.length > 0);
    host.innerHTML = list.map(function (h) {
      var when = "";
      try {
        when = new Date(h.at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
      } catch (err) { when = ""; }
      return '' +
        '<div class="saved-card" style="cursor:default">' +
          '<div class="saved-card__row">' +
            "<b>" + esc(h.ref) + "</b>" +
            "<span>" + esc(money(h.total)) + "</span>" +
          "</div>" +
          "<span>" + esc([when, (h.items + (h.items === 1 ? " pack" : " packs")),
            h.name, h.district].filter(Boolean).join(" · ")) + "</span>" +
        "</div>";
    }).join("");
    icons();
  }

  function showSuccess(ref, link, d, entries, total) {
    state.submitted = true;
    state.lastRef = ref;
    state.lastLink = link;

    show(mainGrid, false);
    show(emptyState, false);
    show(stickyBar, false);
    show(successPanel, true);

    var refText = $("[data-ref-text]");
    if (refText) refText.textContent = ref;

    var again = $("[data-wa-again]");
    if (again) again.setAttribute("href", link);

    var recap = $("[data-success-recap]");
    if (recap) {
      recap.innerHTML = '' +
        '<div class="row" style="justify-content:space-between">' +
          "<h4>Sent to the shop</h4>" +
          '<span class="tag tag--leaf">' + esc(PAY_LABEL[d.pay]) + "</span>" +
        "</div>" +
        '<ul class="stack stack--sm small muted mt-2">' +
          entries.map(function (e) {
            return "<li>" + esc(e.product.name) + " · " + esc(e.pack.size) + " × " + e.qty +
              " — <b>" + esc(money(e.lineTotal)) + "</b></li>";
          }).join("") +
        "</ul>" +
        '<div class="summary__total" style="margin-top:.5rem">' +
          "<span>" + esc(d.name) + " · " + esc(d.district) + " · " + esc(ZONE_LABEL[d.zone]) + "</span>" +
          "<b>" + esc(money(total)) + "</b>" +
        "</div>";
    }

    var check = $("[data-success-check]");
    if (check && !reduced()) {
      window.setTimeout(function () { check.classList.add("is-on"); }, 200);
    }

    renderHistory();
    icons();
    scrollTo(successPanel);
    toast("Message ready — press send in WhatsApp", { duration: 5000 });
  }

  /* --------------------------------------------------------------- submit */

  function onSubmit(ev) {
    if (ev) ev.preventDefault();
    if (!S) return;

    var result = collect();
    showErrors(result.errors);
    if (!result.ok) {
      toast(result.errors.length + " thing" + (result.errors.length === 1 ? "" : "s") + " to fix before sending",
        { tone: "warn" });
      return;
    }

    var d = result.data;
    var entries = S.entries();
    var total = entries.reduce(function (sum, e) { return sum + e.lineTotal; }, 0) + S.deliveryFee(d.zone);
    var ref = S.makeRef();
    var message = composeMessage(d, ref, entries);
    var link = S.waLink(message);

    if (d.save && S.farmer) {
      S.farmer.save({
        name: d.name, phone: d.phone, village: d.village, district: d.district,
        land: d.land, landUnit: d.landUnit,
        address: { name: d.name, phone: d.phone, village: d.village, district: d.district, land: d.land }
      });
      renderSaved();
    }

    if (S.history) {
      S.history.add({
        ref: ref,
        total: total,
        items: entries.reduce(function (sum, e) { return sum + e.qty; }, 0),
        name: d.name,
        district: d.district
      });
    }

    /* Open WhatsApp first, show the success screen, then clear the basket so a
       reload cannot double-send the same order. */
    S.openWhatsApp(message);
    showSuccess(ref, link, d, entries, total);
    S.clear();
    showErrors([]);
  }

  on(form, "submit", onSubmit);

  /* ---------------------------------------------------------- plain-words steps */

  function renderSteps() {
    var host = $("[data-how-steps]");
    if (!host) return;
    var steps = [
      ["clipboard-list", "You check the basket",
        "Pack size, weight and price are shown for every line. Change the quantity or remove a line — nothing is reserved yet."],
      ["message-circle", "You press send in WhatsApp",
        "The message carries your reference, address, every item with its product ID, the delivery charge and the payment method."],
      ["phone-call", "We check stock by hand",
        "If a sack is short we offer a substitute and its price. You decide, in the chat, before anything leaves Bogura."],
      ["truck", "Seed travels, then you pay",
        "bKash, Nagad, Rocket or cash on delivery. The sack keeps its lot number and test date from our counter to your yard."]
    ];
    host.innerHTML = steps.map(function (s, i) {
      return '' +
        '<div class="card card--pad">' +
          '<div class="row" style="gap:.6rem;flex-wrap:nowrap">' +
            '<span class="step-badge" aria-hidden="true">' + (i + 1) + "</span>" +
            '<div class="row" style="gap:.45rem;flex-wrap:nowrap">' +
              '<i data-lucide="' + s[0] + '" aria-hidden="true" style="width:16px;height:16px;color:var(--primary)"></i>' +
              "<h4>" + esc(s[1]) + "</h4>" +
            "</div>" +
          "</div>" +
          '<p class="small muted mt-2" style="padding-inline-start:2.6rem">' + esc(s[2]) + "</p>" +
        "</div>";
    }).join("");
    icons();
  }

  /* --------------------------------------------------------------- state sync */

  function refresh() {
    if (state.submitted) return;
    renderBasket();
  }

  if (S) S.onChange(refresh);

  /* --------------------------------------------------------------- boot */

  function boot() {
    fillDistricts();
    syncZone();
    syncPay();

    var profile = (S && S.farmer) ? S.farmer.get() : {};
    prefillFrom(profile);
    renderSaved();

    renderBasket();
    renderHistory();
    renderSteps();

    /* Land unit select keeps the stored profile honest. */
    var landUnit = field("landUnit");
    if (landUnit && profile.landUnit) landUnit.value = profile.landUnit;

    /* Normalise the phone as the farmer types; do not fight the caret. */
    var phone = field("phone");
    if (phone) {
      phone.addEventListener("blur", function () {
        var digits = normalisePhone(phone.value);
        if (digits) phone.value = digits;
      });
    }

    /* Leaving the TrxID field upper-cases the code, as the SMS shows it. */
    var trx = field("trx");
    if (trx) {
      trx.addEventListener("blur", function () {
        trx.value = trx.value.replace(/\s+/g, "").toUpperCase();
      });
    }

    /* Reopen the order form from the summary button. */
    var jump = $("[data-jump-send]");
    on(jump, "click", function () {
      window.setTimeout(function () {
        var target = $("[data-order-submit]");
        if (target) target.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "center" });
      }, 60);
    });

    icons();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* Public hook for other pages / debugging. */
  window.AGRO_ORDER = {
    zone: function (z) { state.zone = z === "insideDhaka" ? z : "outsideDhaka"; syncZone(); renderSummary(); },
    message: function () {
      var r = collect();
      return composeMessage(r.data, "AG-000000-TEST", S ? S.entries() : []);
    },
    refresh: renderBasket
  };
}());
