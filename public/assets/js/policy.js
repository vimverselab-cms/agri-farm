/* ==========================================================================
   AGRI FARM · policy.js  —  policy page behaviour (/policy)
   --------------------------------------------------------------------------
   Small companion to app.js: it only runs on policy.html.
     - side-nav scroll-spy: highlights the section currently in view and
       follows a #hash on load (/policy#refund, #delivery, …)
     - "Print these policies" button
     - smooth-scroll for the nav links with the same behaviour as the rest
       of the theme (reduced-motion aware)
   ========================================================================== */

(function () {
  "use strict";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function reduced() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function boot() {
    var nav = $("[data-policy-nav]");
    var links = nav ? $$("[data-policy-link]", nav) : [];
    var sections = links.map(function (a) {
      var id = a.getAttribute("data-policy-link");
      return document.getElementById(id);
    }).filter(Boolean);

    if (!links.length || !sections.length) return;

    var io = null;

    function setActive(id) {
      links.forEach(function (a) {
        a.classList.toggle("is-active", a.getAttribute("data-policy-link") === id);
        if (a.getAttribute("data-policy-link") === id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    }

    function activeFromScroll() {
      var y = window.pageYOffset + 140;
      var current = sections[0];
      sections.forEach(function (sec) {
        if (sec.offsetTop <= y) current = sec;
      });
      setActive(current.id);
    }

    /* First paint: honour the hash, otherwise highlight the first section. */
    var hash = (window.location.hash || "").replace("#", "");
    if (hash && document.getElementById(hash)) setActive(hash);
    else setActive(sections[0].id);

    if (nav) {
      nav.addEventListener("click", function (ev) {
        var a = ev.target.closest && ev.target.closest("[data-policy-link]");
        if (!a) return;
        var id = a.getAttribute("data-policy-link");
        var target = document.getElementById(id);
        if (!target) return;
        ev.preventDefault();
        target.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
        if (window.history && history.replaceState) {
          try { history.replaceState(null, "", "#" + id); } catch (err) {}
        }
        setActive(id);
      });
    }

    if ("IntersectionObserver" in window && !reduced()) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      }, { rootMargin: "-20% 0px -65% 0px" });
      sections.forEach(function (sec) { io.observe(sec); });
    } else {
      window.addEventListener("scroll", activeFromScroll, { passive: true });
    }

    /* Footer links to #terms / #refund / #delivery on this same page
       point at real ids, so the browser jumps natively; just sync the nav. */
    window.addEventListener("hashchange", function () {
      var id = (window.location.hash || "").replace("#", "");
      if (id && document.getElementById(id)) setActive(id);
    });

    /* Print button on the page head */
    $$("[data-print]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        window.print();
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
}());
