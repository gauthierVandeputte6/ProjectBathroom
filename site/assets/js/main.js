/* Alke — gedrag van de website. Geen externe bibliotheken. */
(function () {
  "use strict";
  var doc = document, body = doc.body;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* ---- Header: vast, krijgt een achtergrond na scrollen en verdwijnt bij omlaag scrollen ---- */
  var header = $(".header"), totop = $(".totop"), lastY = 0;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("is-solid", y > 40);
    header.classList.toggle("is-hidden", y > 500 && y > lastY && !header.contains(doc.activeElement));
    totop.classList.toggle("is-on", y > 900);
    lastY = y;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });
  onScroll();
  totop.addEventListener("click", function () { window.scrollTo({ top: 0 }); });
  var hint = $(".scroll-hint");
  if (hint) hint.addEventListener("click", function () { window.scrollTo({ top: Math.max(0, hint.parentNode.offsetHeight - 70), behavior: "smooth" }); });

  /* ---- Schermvullend menu ---- */
  var menu = $("#menu"), burger = $(".burger"), closeBtn = $(".menu-close");
  var behind = $$("body > header, body > main, body > footer, body > .totop");
  function setMenu(open) {
    menu.classList.toggle("is-open", open);
    body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    behind.forEach(function (el) { el.inert = open; });
    menu.inert = !open;
    if (open) setTimeout(function () { closeBtn.focus(); }, 60);
    else burger.focus();
  }
  menu.inert = true;
  burger.addEventListener("click", function () { setMenu(true); });
  closeBtn.addEventListener("click", function () { setMenu(false); });
  menu.addEventListener("click", function (e) {
    if (e.target.closest("a")) { menu.classList.remove("is-open"); body.classList.remove("menu-open"); behind.forEach(function (el) { el.inert = false; }); menu.inert = true; burger.setAttribute("aria-expanded", "false"); }
  });
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("is-open")) setMenu(false);
  });

  /* ---- Verschijnen bij scrollen ---- */
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---- Achtergrondvormen: lijnen tekenen zich uit, ringen en foto's schuiven trager mee ---- */
  var lines = $$(".deco-bar, .deco-line, .vline");
  if ("IntersectionObserver" in window) {
    var drawer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); drawer.unobserve(en.target); }
      });
    });
    lines.forEach(function (el) { drawer.observe(el); });
  } else {
    lines.forEach(function (el) { el.classList.add("is-in"); });
  }

  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var rings = $$("[data-parallax]"), heroImg = $(".hero > img"), ctaImgs = $$(".cta > img, .band > img"), queued = false;
  function drift() {
    queued = false;
    if (still.matches) return;
    var vh = window.innerHeight;
    // Afstand van het midden van de sectie tot het midden van het scherm
    function offset(box) { return box.top + box.height / 2 - vh / 2; }
    rings.forEach(function (el) {
      var box = el.parentElement.getBoundingClientRect();
      if (box.bottom < -300 || box.top > vh + 300) return;
      var y = Math.max(-140, Math.min(140, offset(box) * parseFloat(el.dataset.parallax)));
      el.style.translate = "0 " + y.toFixed(1) + "px";
    });
    if (heroImg) heroImg.style.translate = "0 " + (Math.min(window.scrollY, vh) * 0.2).toFixed(1) + "px";
    ctaImgs.forEach(function (el) {
      var box = el.parentElement.getBoundingClientRect(), max = box.height * 0.11;
      el.style.translate = "0 " + Math.max(-max, Math.min(max, offset(box) * -0.14)).toFixed(1) + "px";
    });
  }
  function queueDrift() { if (!queued) { queued = true; window.requestAnimationFrame(drift); } }
  window.addEventListener("scroll", queueDrift, { passive: true });
  window.addEventListener("resize", queueDrift);
  drift();

  /* ---- Lightbox ---- */
  var galleries = $$("[data-gallery]");
  if (galleries.length && window.HTMLDialogElement) {
    var box = doc.createElement("dialog");
    box.className = "lightbox";
    box.setAttribute("aria-label", "Foto vergroot");
    box.innerHTML = '<img alt=""><button type="button" class="lb-close" aria-label="Sluiten">×</button>' +
      '<button type="button" class="lb-prev" aria-label="Vorige foto">←</button>' +
      '<button type="button" class="lb-next" aria-label="Volgende foto">→</button><div class="lb-count"></div>';
    body.appendChild(box);
    var set = [], at = 0, big = $("img", box);
    var show = function (i) {
      at = (i + set.length) % set.length;
      big.src = set[at].getAttribute("href");
      big.alt = $("img", set[at]).alt;
      $(".lb-count", box).textContent = (at + 1) + " / " + set.length;
      $$(".lb-prev,.lb-next,.lb-count", box).forEach(function (el) { el.hidden = set.length < 2; });
    };
    galleries.forEach(function (g) {
      g.addEventListener("click", function (e) {
        var a = e.target.closest("a");
        if (!a || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        set = $$("a", g);
        show(set.indexOf(a));
        box.showModal();
      });
    });
    box.addEventListener("click", function (e) {
      if (e.target.closest(".lb-prev")) show(at - 1);
      else if (e.target.closest(".lb-next")) show(at + 1);
      else if (e.target !== big) box.close();
    });
    box.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(at - 1);
      if (e.key === "ArrowRight") show(at + 1);
    });
    var startX = null;
    box.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1));
      startX = null;
    }, { passive: true });
  }

  /* ---- Tabbladen (contact) ---- */
  var tablist = $("[role=tablist]");
  if (tablist) {
    var tabs = $$("[role=tab]", tablist);
    var select = function (tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        doc.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
    };
    var fromHash = function () {
      var t = tabs.filter(function (t) { return "#" + t.getAttribute("aria-controls") === location.hash; })[0];
      select(t || tabs[0]);
    };
    tablist.addEventListener("click", function (e) {
      var t = e.target.closest("[role=tab]");
      if (t) { select(t); history.replaceState(null, "", "#" + t.getAttribute("aria-controls")); }
    });
    tablist.addEventListener("keydown", function (e) {
      var i = tabs.indexOf(doc.activeElement);
      if (i < 0 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      var next = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
      next.focus(); next.click();
    });
    window.addEventListener("hashchange", fromHash);
    fromHash();
  }

  /* ---- Accordeon: open het onderdeel uit de link (bv. onderhoud.html#keramiek) ---- */
  var openFromHash = function () {
    var el = location.hash && doc.getElementById(location.hash.slice(1));
    if (el && el.tagName === "DETAILS") { el.open = true; el.scrollIntoView(); }
  };
  window.addEventListener("hashchange", openFromHash);
  openFromHash();

  /* ---- Formulieren ----
     Met data-endpoint wordt het formulier naar die server verstuurd.
     Zonder endpoint opent het e-mailprogramma van de bezoeker met een vooraf ingevuld bericht. */
  $$("form[data-form]").forEach(function (form) {
    var note = $(".form-note", form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if ($(".hp input", form).value) return;
      var data = new FormData(form);
      data.delete("website");
      var endpoint = form.getAttribute("data-endpoint");
      if (endpoint) {
        note.textContent = "Bezig met versturen…";
        fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (r) {
            if (!r.ok) throw new Error(r.status);
            form.reset();
            note.textContent = "Bedankt voor uw bericht. Wij nemen zo snel mogelijk contact met u op.";
          })
          .catch(function () {
            note.textContent = "Versturen is niet gelukt. Mail ons gerust rechtstreeks op " + form.getAttribute("data-mail") + ".";
          });
        return;
      }
      var lines = [];
      $$("input[name],textarea[name],select[name]", form).forEach(function (el) {
        if (el.type === "checkbox" || el.name === "website" || !el.value) return;
        lines.push(el.getAttribute("data-label") + ": " + el.value);
      });
      location.href = "mailto:" + form.getAttribute("data-mail") +
        "?subject=" + encodeURIComponent(form.getAttribute("data-subject")) +
        "&body=" + encodeURIComponent(lines.join("\r\n\r\n"));
      note.textContent = "Uw e-mailprogramma wordt geopend. Verstuur het bericht daar om uw aanvraag te voltooien.";
    });
  });

  /* ---- Dealer zoeken (postcode eerst) ---- */
  var list = $("#dealer-list");
  if (list && window.DEALERS) {
    var COUNTRY = { BE: "België", NL: "Nederland", LU: "Luxemburg", FR: "Frankrijk", CH: "Zwitserland", DE: "Duitsland", IN: "India" };
    var PAGE = 24, shown = PAGE, origin = null, busy = 0;
    var pcInput = $("#dealer-pc"), country = $("#dealer-land"), status = $("#dealer-status"),
      more = $("#dealer-more"), form = $("#dealer-form");

    var km = function (a, b) {
      var r = Math.PI / 180, dLat = (b.y - a.y) * r, dLng = (b.x - a.x) * r;
      var h = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(a.y * r) * Math.cos(b.y * r) * Math.pow(Math.sin(dLng / 2), 2);
      return 12742 * Math.asin(Math.sqrt(h));
    };
    /* Reserve voor postcodes die niet in de tabel staan: gemiddelde ligging van de dealers met dezelfde eerste twee cijfers. */
    var fromDealers = function (land, code) {
      var m = window.DEALERS.filter(function (d) { return d.l === land && d.y != null && d.p.slice(0, 2) === code.slice(0, 2); });
      return m.length ? {
        y: m.reduce(function (s, d) { return s + d.y; }, 0) / m.length,
        x: m.reduce(function (s, d) { return s + d.x; }, 0) / m.length
      } : null;
    };
    var loadPC = function (land, done) {
      if (window.PC && window.PC[land]) return done();
      var s = doc.createElement("script");
      s.src = "assets/js/postcodes-" + land.toLowerCase() + ".js";
      s.onload = s.onerror = function () { done(); };
      doc.head.appendChild(s);
    };
    /* Zoekt de coördinaten van een postcode; callback krijgt {y,x,label} of null. */
    var locate = function (land, raw, done) {
      var t = raw.replace(/\s+/g, "").toUpperCase().replace(/^L-/, "");
      if (!land && /^\d{4}$/.test(t)) land = "BE";
      var re = land === "NL" ? /^(\d{4})[A-Z]{0,2}$/ : land === "FR" ? /^\d{5}$/ : /^\d{4}$/;
      var m = land && re.exec(t);
      if (!m) return done(null);
      var code = m[1] || m[0];
      loadPC(land, function () {
        var e = window.PC && window.PC[land] && window.PC[land][code];
        var f = e ? null : (land === "FR" ? fromDealers(land, code) : null);
        done(e ? { y: e[0], x: e[1], label: code + (e[2] ? " " + e[2] : "") } : f ? { y: f.y, x: f.x, label: code } : null);
      });
    };
    var el = function (tag, cls, text) {
      var n = doc.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    };
    var link = function (href, text, cls) {
      var a = el("a", cls, text);
      a.href = href;
      return a;
    };
    var card = function (d, dist, rank) {
      var li = el("li", rank ? "dealer dealer--top" : "dealer");
      if (rank) li.appendChild(el("div", "badge", rank === 1 ? "Dichtstbij" : "Dichtbij"));
      li.appendChild(el("h3", "", d.n));
      if (dist !== null) li.appendChild(el("div", "dist", "± " + Math.max(1, Math.round(dist)) + " km"));
      var ad = el("address");
      ad.appendChild(doc.createTextNode(d.s));
      ad.appendChild(el("br"));
      ad.appendChild(doc.createTextNode((d.p ? d.p + " " : "") + d.c));
      if (d.l !== "BE") { ad.appendChild(el("br")); ad.appendChild(doc.createTextNode(COUNTRY[d.l] || d.l)); }
      li.appendChild(ad);
      var p = el("p");
      if (d.t) { p.appendChild(link("tel:" + d.tl, d.t)); p.appendChild(el("br")); }
      if (d.e) {
        var mail = d.e.split("").reverse().join("");
        p.appendChild(link("mailto:" + mail, mail));
      }
      li.appendChild(p);
      var q = [d.n, d.s, (d.p + " " + d.c).trim(), COUNTRY[d.l]].join(", ");
      var route = link("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q), "Route", "btn");
      route.target = "_blank";
      route.rel = "noopener";
      li.appendChild(route);
      return li;
    };

    /* ---- Kaart met alle verkooppunten (Leaflet + OpenStreetMap) ---- */
    var placed = window.DEALERS.filter(function (d) { return d.y != null && d.x != null; });
    var mapEl = $("#dealer-map"), map = null, pins = [], originPin = null, home = null;
    if (mapEl && window.L) {
      map = L.map(mapEl, { scrollWheelZoom: false, zoomSnap: 0.25, zoomDelta: 0.5 });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '© <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a>'
      }).addTo(map);
      mapEl.addEventListener("mousedown", function () { map.scrollWheelZoom.enable(); });
      mapEl.addEventListener("mouseleave", function () { map.scrollWheelZoom.disable(); });
      var popup = function (d) {
        var box = el("div", "pin");
        box.appendChild(el("strong", "", d.n));
        box.appendChild(el("br"));
        box.appendChild(doc.createTextNode(d.s));
        box.appendChild(el("br"));
        box.appendChild(doc.createTextNode((d.p ? d.p + " " : "") + d.c + (d.l !== "BE" ? ", " + (COUNTRY[d.l] || d.l) : "")));
        if (d.t) { box.appendChild(el("br")); box.appendChild(link("tel:" + d.tl, d.t)); }
        var q = [d.n, d.s, (d.p + " " + d.c).trim(), COUNTRY[d.l]].join(", ");
        var route = link("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q), "Route");
        route.target = "_blank";
        route.rel = "noopener";
        box.appendChild(el("br"));
        box.appendChild(route);
        return box;
      };
      pins = placed.map(function (d) {
        var m = L.circleMarker([d.y, d.x], { radius: 6, color: "#f8f6f3", weight: 2, fillColor: "#120000", fillOpacity: 1 });
        m.bindPopup(popup(d), { closeButton: true, autoPanPadding: [30, 30] });
        m.bindTooltip(d.n + " · " + d.c, { direction: "top", offset: [0, -6] });
        m.addTo(map);
        return { d: d, m: m };
      });
      /* Beginbeeld: België, Luxemburg en Nederland; wie wil, schuift of zoomt verder. */
      var near = placed.filter(function (d) { return d.l === "BE" || d.l === "LU" || d.l === "NL"; });
      home = L.latLngBounds((near.length ? near : placed).map(function (d) { return [d.y, d.x]; }));
      map.fitBounds(home, { padding: [12, 12] });
    }
    var paintMap = function (top) {
      if (!map) return;
      var rank = {};
      top.forEach(function (d, i) { rank[placed.indexOf(d)] = i + 1; });
      pins.forEach(function (p, i) {
        var r = rank[i];
        p.m.setStyle(r ? { radius: 9, weight: 3, fillColor: "#120000", color: "#fff" } : { radius: 6, weight: 2, fillColor: "#120000", color: "#f8f6f3" });
        if (r) p.m.bringToFront();
      });
      if (originPin) { map.removeLayer(originPin); originPin = null; }
      if (!origin) { map.closePopup(); map.fitBounds(home, { padding: [12, 12] }); return; }
      originPin = L.marker([origin.y, origin.x], {
        icon: L.divIcon({ className: "origin-pin", html: "<span></span>", iconSize: [22, 22], iconAnchor: [11, 11] }),
        keyboard: false, zIndexOffset: 1000
      }).bindTooltip("Uw postcode", { direction: "top", offset: [0, -10] }).addTo(map);
      var b = L.latLngBounds([[origin.y, origin.x]]);
      top.forEach(function (d) { b.extend([d.y, d.x]); });
      map.fitBounds(b, { padding: [50, 50], maxZoom: 12 });
    };

    var render = function (msg) {
      var rows = [];
      list.textContent = "";
      if (origin) {
        rows = placed.map(function (d) { return { d: d, k: km(origin, d) }; })
          .sort(function (a, b) { return a.k - b.k; });
        rows.slice(0, shown).forEach(function (r, i) { list.appendChild(card(r.d, r.k, i < 3 ? i + 1 : 0)); });
      }
      paintMap(rows.slice(0, 3).map(function (r) { return r.d; }));
      more.hidden = !origin || rows.length <= shown;
      if (msg) status.textContent = msg;
      else if (origin) status.textContent = "De dichtstbijzijnde dealers bij " + origin.label;
      else status.textContent = map
        ? "Alle " + placed.length + " verkooppunten staan op de kaart. Vul uw postcode in om de dichtstbijzijnde te zien."
        : "Vul uw postcode in om de dichtstbijzijnde dealers te zien.";
    };

    var searchPostcode = function () {
      var raw = pcInput.value.trim();
      shown = PAGE;
      if (!raw) { origin = null; render(); pcInput.focus(); return; }
      var id = ++busy;
      status.textContent = "Dealers in de buurt worden gezocht…";
      locate(country.value, raw, function (o) {
        if (id !== busy) return;
        origin = o;
        if (o) render();
        else render("Wij vonden de postcode “" + raw + "” niet. Controleer de postcode en het land, of bel ons op " + (SITE_PHONE || "") + " en wij helpen u verder.");
      });
    };
    var SITE_PHONE = (doc.querySelector('a[href^="tel:"]') || {}).textContent;

    form.addEventListener("submit", function (e) { e.preventDefault(); searchPostcode(); });
    pcInput.addEventListener("input", function () {
      var t = pcInput.value.replace(/\s+/g, "");
      var done = country.value === "FR" ? /^\d{5}$/.test(t) : /^\d{4}$/.test(t);
      if (done) searchPostcode();
    });
    country.addEventListener("change", function () {
      if (pcInput.value.trim()) searchPostcode(); else { origin = null; shown = PAGE; render(); }
    });
    more.addEventListener("click", function () { shown += PAGE; render(); });
    var params = new URLSearchParams(location.search);
    if (params.get("land") && /^(BE|NL|LU|FR)$/.test(params.get("land"))) country.value = params.get("land");
    if (params.get("pc")) { pcInput.value = params.get("pc"); searchPostcode(); }
    else render();
  }
})();
