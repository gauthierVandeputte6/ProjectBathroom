/* Beheerpaneel Alke */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var token = "", content = {}, saved = {}, revs = {}, images = {}, docs = [], byRef = {};
  var views = {}, current = null, previewPage = "", lastGroup = "";
  var opened = new WeakSet(), fresh = new WeakSet(), manualSlug = new WeakSet();
  var DOC_NAMES = { "doc:catalog": "Algemene brochure", "doc:playit": "Play-it brochure", "doc:colors": "Kleurenoverzicht", "doc:assembly": "Montagehandleiding" };
  var FILE_NAMES = {};

  function h(tag, attrs) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "class") el.className = v;
      else if (k === "value" || k === "checked" || k === "disabled" || k === "readOnly" || k === "selected") el[k] = v;
      else if (v !== null && v !== undefined && v !== false) el.setAttribute(k, v);
    });
    [].slice.call(arguments, 2).forEach(function add(c) {
      if (Array.isArray(c)) c.forEach(add);
      else if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
    });
    return el;
  }
  function btn(label, onclick, cls, extra) {
    return h("button", Object.assign({ type: "button", class: cls || "btn ghost small", onclick: onclick }, extra || {}), label);
  }
  function slugify(s) {
    return String(s).normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  }
  function toast(message, bad) {
    var t = $("#toast"), dialog = $("#picker");
    (dialog.open ? dialog : document.body).append(t);  // anders valt de melding achter het venster
    t.textContent = message;
    t.className = "show" + (bad ? " bad" : "");
    clearTimeout(toast.timer);
    if (!bad) toast.timer = setTimeout(function () { t.className = ""; }, 3500);
  }

  /* ---------- server ---------- */
  async function api(url, body, raw, retried) {
    var options = {};
    if (body !== undefined) options = { method: "POST", headers: { "X-Admin-Token": token }, body: raw ? body : JSON.stringify(body) };
    var response;
    try { response = await fetch(url, options); }
    catch (e) { throw new Error("Geen verbinding. Staat het venster van ‘Beheer starten’ nog open?"); }
    if (response.status === 403 && !retried) {  // server opnieuw gestart: nieuwe sleutel ophalen
      token = (await (await fetch("/api/data")).json()).token;
      return api(url, body, raw, true);
    }
    var result = await response.json();
    if (!response.ok) throw new Error(result.error || "Er ging iets mis.");
    return result;
  }
  function setImages(value) {
    images = value;
    byRef = {};
    Object.keys(images).forEach(function (g) { images[g].forEach(function (e) { byRef[e.f] = Object.assign({ group: g }, e); }); });
  }
  async function loadAll() {
    var data = await api("/api/data");
    token = data.token; revs = data.revs; docs = data.docs; content = data.content;
    content.dealers = { items: data.dealers };
    setImages(data.images);
    saved = {};
    Object.keys(content).forEach(function (n) { saved[n] = JSON.stringify(content[n]); });
  }
  function dirtyFiles() {
    return Object.keys(content).filter(function (n) { return JSON.stringify(content[n]) !== saved[n]; });
  }
  function changed() {
    var dirty = dirtyFiles();
    $("#save").disabled = !dirty.length;
    $("#undo").disabled = !current || dirty.indexOf(current.file) < 0;
    $("#status").textContent = dirty.length ? "Niet bewaarde wijzigingen" : "";
    Object.keys(views).forEach(function (id) {
      views[id].link.classList.toggle("dirty", dirty.indexOf(views[id].file) >= 0);
    });
  }

  /* ---------- foto's ---------- */
  function photoSrc(ref) {
    var e = byRef[ref];
    return "/site/assets/img/" + encodeURIComponent(ref) + (e && e.s ? "-s" : "") + ".webp";
  }
  function canvasData(source, sx, sy, sw, sh, w, ht) {
    var c = h("canvas", { width: w, height: ht });
    var ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, w, ht);
    var url = c.toDataURL("image/webp", 0.84);
    return url.slice(url.indexOf(",") + 1);
  }
  async function openImage(file) {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch (e) { throw new Error("‘" + file.name + "’ kan niet gelezen worden. Gebruik een JPG, PNG of WebP."); }
  }
  async function uploadPhoto(file, group) {
    var bmp = await openImage(file);
    var scale = Math.min(1, 1920 / bmp.width, 1800 / bmp.height);
    var w = Math.round(bmp.width * scale), ht = Math.round(bmp.height * scale);
    var req = { group: group || "eigen", name: file.name.replace(/\.[^.]+$/, ""), w: w, h: ht,
      big: canvasData(bmp, 0, 0, bmp.width, bmp.height, w, ht) };
    if (w > 800) req.small = canvasData(bmp, 0, 0, bmp.width, bmp.height, 800, Math.round(ht * 800 / w));
    var result = await api("/api/photo", req);
    setImages(result.images);
    return result.ref;
  }
  function chooseFiles(accept, multiple, then) {
    var input = h("input", { type: "file", accept: accept, multiple: multiple, onchange: async function () {
      try { if (input.files.length) await then([].slice.call(input.files)); }
      catch (e) { toast(e.message, true); }
    } });
    input.click();
  }
  function groupName(g) { return window.PHOTO_GROUPS[g] || (g === "eigen" ? "Eigen uploads" : g.replace(/-/g, " ")); }
  function groupSelect(value, onchange) {
    var names = Object.keys(images);
    if (names.indexOf("eigen") < 0) names.push("eigen");
    return h("select", { "aria-label": "Map", onchange: function (e) { onchange(e.target.value); } },
      h("option", { value: "" }, "Alle foto's"),
      names.sort(function (a, b) { return groupName(a).localeCompare(groupName(b)); })
        .map(function (g) { return h("option", { value: g, selected: g === value }, groupName(g)); }));
  }
  function photoGrid(group, onclick, chosen) {
    var grid = h("div", { class: "grid" });
    Object.keys(images).filter(function (g) { return !group || g === group; }).forEach(function (g) {
      images[g].forEach(function (e) {
        var b = btn([h("img", { src: photoSrc(e.f), loading: "lazy", alt: "" }), h("small", {}, e.f + " · " + e.w + "×" + e.h)],
          function () { if (onclick) onclick(e.f, b); }, chosen && chosen.indexOf(e.f) >= 0 ? "on" : "", { title: e.f });
        grid.append(b);
      });
    });
    return grid;
  }
  /* Geeft een lijst met gekozen foto's terug (leeg bij annuleren). */
  function pickPhotos(start, multiple) {
    var dialog = $("#picker"), chosen = [];
    var group = byRef[start] ? byRef[start].group : lastGroup;
    return new Promise(function (resolve) {
      function done(result) { dialog.onclose = null; dialog.close(); document.body.append($("#toast")); resolve(result); }
      function draw() {
        var add = btn("Toevoegen" + (chosen.length ? " (" + chosen.length + ")" : ""), function () { done(chosen); }, "btn", { disabled: !chosen.length });
        var grid = photoGrid(group, function (ref, b) {
          if (!multiple) return done([ref]);
          var i = chosen.indexOf(ref);
          if (i < 0) chosen.push(ref); else chosen.splice(i, 1);
          b.classList.toggle("on", i < 0);
          add.disabled = !chosen.length;
          add.textContent = "Toevoegen" + (chosen.length ? " (" + chosen.length + ")" : "");
        }, chosen);
        document.body.append($("#toast"));
        dialog.replaceChildren(h("div", { class: "dhead" },
          h("h2", {}, multiple ? "Kies foto's" : "Kies een foto"),
          groupSelect(group, function (g) { group = lastGroup = g; draw(); }),
          btn("Nieuwe foto uploaden", function () {
            chooseFiles("image/*", multiple, async function (list) {
              toast("Bezig met uploaden…");
              var refs = [];
              for (var i = 0; i < list.length; i++) refs.push(await uploadPhoto(list[i], group));
              toast("Foto toegevoegd.");
              if (!multiple) return done(refs);
              chosen.push.apply(chosen, refs);
              draw();
            });
          }),
          multiple ? add : null,
          btn("Sluiten", function () { done([]); })), grid);
      }
      dialog.onclose = function () { document.body.append($("#toast")); resolve([]); };
      draw();
      dialog.showModal();
    });
  }

  /* ---------- velden ---------- */
  function wrap(def, control, noLabel) {
    var tag = noLabel ? "div" : "label";
    return h("div", { class: "field", "data-k": def.k },
      h(tag, {}, h("span", { class: "label" }, def.label), control),
      def.hint ? h("p", { class: "hint" }, def.hint) : null);
  }
  function options(def) {
    if (def.options === "collections") return content.collections.items.map(function (c) { return [c.slug, c.name]; });
    return def.options;
  }
  function pageList() {
    var pages = [["index.html", "Startpagina"], ["collecties.html", "Collecties"], ["spiegels.html", "Spiegels"],
      ["vrijhangende-spiegels.html", "Vrijhangende spiegels"], ["extra-comfort.html", "Extra comfort"], ["wastafelbladen.html", "Wastafelbladen"],
      ["onderhoud.html", "Onderhoud"], ["kleuren.html", "Kleuren"], ["brochures.html", "Brochures"], ["over-alke.html", "Over Alke"],
      ["nieuws.html", "Nieuws"], ["dealers.html", "Dealers"], ["contact.html", "Contact"], ["privacy.html", "Privacy"]];
    content.collections.items.forEach(function (c) { pages.push(["collectie-" + c.slug + ".html", "Collectie " + c.name]); });
    content.models.items.concat(content.mirrors.cabinets).forEach(function (m) { pages.push([m.slug + ".html", m.name]); });
    return pages;
  }
  function chooser(label, choices, input) {
    return h("select", { "aria-label": label, style: "max-width:220px", onchange: function (e) {
      if (!e.target.value) return;
      input.value = e.target.value;
      input.dispatchEvent(new Event("input"));
      e.target.value = "";
    } }, h("option", { value: "" }, label), choices.map(function (c) { return h("option", { value: c[0] }, c[1]); }));
  }

  function field(def, target) {
    var k = def.k, value = target[k];
    var set = function (v) { target[k] = v; changed(); };
    var input;
    switch (def.type) {
      case "text":
        input = h("input", { type: "text", value: value === null || value === undefined ? "" : value, oninput: function () { set(input.value); } });
        return wrap(def, input);
      case "date":
        input = h("input", { type: "date", value: value || "", oninput: function () { set(input.value); } });
        return wrap(def, input);
      case "area":
        input = h("textarea", { rows: 3, value: value || "", oninput: function () { set(input.value); } });
        return wrap(def, input);
      case "markup":
        input = h("textarea", { class: "big", value: value || "", oninput: function () { set(input.value); } });
        return wrap(def, input);
      case "paras":
      case "lines":
        var gap = def.type === "paras" ? "\n\n" : "\n";
        var split = def.type === "paras" ? /\n\s*\n/ : /\n/;
        input = h("textarea", { rows: def.type === "paras" ? 6 : 5, value: (value || []).join(gap), oninput: function () {
          set(input.value.split(split).map(function (s) { return s.trim(); }).filter(Boolean));
        } });
        return wrap(def.type === "paras" && !def.hint ? Object.assign({ hint: "Een lege regel begint een nieuwe alinea." }, def) : def, input);
      case "bool":
        return h("div", { class: "field", "data-k": k }, h("label", { class: "check" },
          h("input", { type: "checkbox", checked: !!value, onchange: function (e) { set(e.target.checked); } }), def.label));
      case "select":
        input = h("select", { onchange: function () { set(input.value); } },
          options(def).map(function (o) { return h("option", { value: o[0], selected: o[0] === value }, o[1]); }));
        return wrap(def, input);
      case "slug":
        var editable = fresh.has(target) && !def.locked;
        input = h("input", { type: "text", value: value || "", readOnly: !editable, oninput: function () {
          manualSlug.add(target); set(slugify(input.value) + (/-$/.test(input.value) ? "-" : ""));
        }, onblur: function () { if (editable) { input.value = slugify(input.value); set(input.value); } } });
        return wrap(def, input);
      case "link":
      case "doc":
        input = h("input", { type: "text", value: value || "", oninput: function () { set(input.value.trim()); } });
        var isDoc = def.type === "doc";
        var choices = docs.map(function (d) { return [d, d.replace("assets/docs/", "")]; });
        if (!current || current.file !== "documents") choices = Object.keys(DOC_NAMES).map(function (d) { return [d, DOC_NAMES[d]]; }).concat(choices);
        if (!isDoc) choices = pageList().concat(choices);
        return wrap(def, h("div", { class: "row" }, input,
          chooser(isDoc ? "Kies een document" : "Kies een pagina", choices, input),
          isDoc ? btn("PDF uploaden", function () {
            chooseFiles("application/pdf,.pdf", false, async function (files) {
              toast("Bezig met uploaden…");
              var r = await api("/api/doc?name=" + encodeURIComponent(files[0].name), files[0], true);
              docs = r.docs; input.value = r.path; set(r.path);
              toast("Document toegevoegd. Klik op Bewaren om het te gebruiken.");
            });
          }) : null), true);
      case "photo":
        return wrap(def, h("div", { class: "photo" },
          value ? h("img", { src: photoSrc(value), alt: value, title: value }) : h("div", { class: "empty" }, "Geen foto"),
          btn(value ? "Andere foto" : "Kies foto", async function () {
            var r = await pickPhotos(value, false);
            if (r.length) { set(r[0]); render(); }
          }),
          def.optional && value ? btn("Weghalen", function () { set(""); render(); }) : null), true);
      case "photos":
        var refs = value || [];
        var move = function (i, d) { var a = refs.slice(); a.splice(i + d, 0, a.splice(i, 1)[0]); set(a); render(); };
        return wrap(def, h("div", { class: "photos" }, refs.map(function (ref, i) {
          return h("figure", {}, h("img", { src: photoSrc(ref), alt: ref, title: ref, loading: "lazy" }), h("figcaption", {},
            btn("‹", function () { move(i, -1); }, "icon", { disabled: i === 0, title: "Naar voren" }),
            btn("›", function () { move(i, 1); }, "icon", { disabled: i === refs.length - 1, title: "Naar achteren" }),
            btn("✕", function () { var a = refs.slice(); a.splice(i, 1); set(a); render(); }, "icon del", { title: "Uit deze lijst halen" })));
        }), btn("+ Foto's", async function () {
          var r = await pickPhotos(refs[0], true);
          if (r.length) { set(refs.concat(r)); render(); }
        }, "add")), true);
      case "swatch":
        return wrap(def, h("div", { class: "row" },
          value ? h("img", { class: "chip", src: "/site/assets/img/" + encodeURIComponent(value), alt: "" }) : h("div", { class: "empty chip" }, "Geen staal"),
          btn("Staal uploaden", function () {
            chooseFiles("image/*", false, async function (files) {
              var bmp = await openImage(files[0]);
              var ratio = 340 / 164, sw = Math.min(bmp.width, bmp.height * ratio), sh = sw / ratio;
              var r = await api("/api/swatch", { code: target.code, data: canvasData(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, 340, 164) });
              set(r.file); render();
            });
          })), true);
      case "colors":
        return colorField(def, target);
      case "object":
        var inner = k === "" ? target : (target[k] || (target[k] = {}));
        return h("fieldset", {}, h("legend", {}, def.label), def.fields.map(function (d) { return field(d, inner); }));
      case "list":
        return listField(def, target);
    }
    return h("div", {});
  }

  function colorField(def, target) {
    var value = target[def.k] || "";
    var mode = target === colorField.picking ? "some" : value === "" ? "none" : value === "alle" ? "all" : "some";
    var codes = value === "alle" ? [] : value.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var radioName = "kleuren-" + (colorField.count = (colorField.count || 0) + 1);
    var radio = function (m, label) {
      return h("label", { class: "check" }, h("input", { type: "radio", name: radioName, checked: mode === m, onchange: function () {
        colorField.picking = m === "some" ? target : null;
        target[def.k] = m === "all" ? "alle" : "";
        changed(); render();
      } }), label);
    };
    var swatches = null;
    if (mode === "some") {
      var all = [];
      content.colors.groups.forEach(function (g) { all = all.concat(g.colors); });
      swatches = h("div", { class: "swatches" }, all.filter(function (c) {
        return !c.tops_only || codes.indexOf(c.code.replace(/\D/g, "")) >= 0;
      }).map(function (c) {
        var n = c.code.replace(/\D/g, "");
        return h("label", { title: c.name }, h("img", { src: "/site/assets/img/" + c.image, alt: "" }),
          h("input", { type: "checkbox", checked: codes.indexOf(n) >= 0, onchange: function (e) {
            if (e.target.checked) codes.push(n); else codes.splice(codes.indexOf(n), 1);
            colorField.picking = target;
            target[def.k] = codes.join(", ");
            changed();
          } }), c.code);
      }));
    }
    return wrap(def, h("div", {}, h("div", { class: "row", style: "gap:20px" },
      radio("none", "Niet tonen"), radio("all", "Alle kleuren"), radio("some", "Een selectie")), swatches), true);
  }

  function blank(fields) {
    var item = {};
    fields.forEach(function (d) {
      if (d.type === "object") {
        if (d.k === "") Object.assign(item, blank(d.fields)); else item[d.k] = blank(d.fields);
      } else if (d.type === "list" || d.type === "photos" || d.type === "paras" || d.type === "lines") item[d.k] = [];
      else if (d.type === "bool") item[d.k] = false;
      else if (d.type === "select") item[d.k] = options(d)[0][0];
      else if (d.type === "date") item[d.k] = new Date().toLocaleDateString("sv-SE");
      else item[d.k] = "";
    });
    return item;
  }
  function itemName(def, item) {
    var keys = [].concat(def.title || []);
    var name = keys.map(function (k) {
      var v = item[k] || "";
      return k === "date" && v ? v.split("-").reverse().join("/") : v;
    }).filter(Boolean).join(" · ");
    if (def.group && name) {
      var c = content.collections.items.find(function (x) { return x.slug === item[def.group]; });
      if (c) name += " — " + c.name;
    }
    return name || "(nieuw)";
  }
  function itemThumb(def, item) {
    if (def.swatch) return item[def.swatch] ? h("img", { src: "/site/assets/img/" + encodeURIComponent(item[def.swatch]), alt: "" }) : null;
    var ref = "";
    [].concat(def.thumb || []).forEach(function (k) { ref = ref || [].concat(item[k] || [])[0] || ""; });
    return ref ? h("img", { src: photoSrc(ref), alt: "", loading: "lazy" }) : null;
  }

  function listField(def, target) {
    var items = target[def.k] || (target[def.k] = []);
    var move = function (i, d) { items.splice(i + d, 0, items.splice(i, 1)[0]); changed(); render(); };
    var remove = function (i) {
      var name = def.compact ? "deze rij" : "‘" + itemName(def, items[i]) + "’";
      if (!confirm("Wil je " + name + " verwijderen?")) return;
      items.splice(i, 1); changed(); render();
    };
    var actions = function (i) {
      if (def.fixed) return null;
      return h("span", { class: "acts", onclick: function (e) { e.stopPropagation(); } },
        btn("↑", function () { move(i, -1); }, "icon", { disabled: i === 0, title: "Omhoog" }),
        btn("↓", function () { move(i, 1); }, "icon", { disabled: i === items.length - 1, title: "Omlaag" }),
        btn("✕", function () { remove(i); }, "icon del", { title: "Verwijderen" }));
    };
    var nodes = items.map(function (item, i) {
      if (def.compact) return h("div", { class: "compact" }, def.fields.map(function (d) { return field(d, item); }), actions(i));
      var open = opened.has(item);
      var name = h("span", { class: "name" }, itemName(def, item));
      var node = h("div", { class: "item" }, h("div", { class: "head", tabindex: 0, role: "button", "aria-expanded": String(open),
        onclick: function () {
          if (opened.has(item)) opened.delete(item);
          else { opened.add(item); if (def.page && !fresh.has(item)) setPreview(def.page(item)); }
          render();
        },
        onkeydown: function (e) { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.currentTarget.click(); } } },
        h("span", { class: "caret" }, open ? "▾" : "▸"), itemThumb(def, item), name, actions(i)));
      if (open) {
        var body = h("div", { class: "body" }, def.fields.map(function (d) { return field(d, item); }));
        body.addEventListener("input", function (e) {
          var slug = def.fields.find(function (d) { return d.type === "slug" && d.from; });
          var source = slug && e.target.closest("[data-k]");
          if (source && source.parentNode === body && source.dataset.k === slug.from && fresh.has(item) && !manualSlug.has(item)) {
            var base = slugify(e.target.value), value = base, n = 1;
            while (base && items.some(function (o) { return o !== item && o[slug.k] === value; })) value = base + "-" + (++n);
            item[slug.k] = value;
            body.querySelector(':scope > [data-k="' + slug.k + '"] input').value = value;
            changed();
          }
          name.textContent = itemName(def, item);
        });
        node.append(body);
      }
      return node;
    });
    var search = def.search ? h("input", { type: "search", class: "filter", placeholder: "Zoeken in " + items.length + " " + def.label.toLowerCase() + "…",
      value: def.query || "", oninput: function () { def.query = search.value; applyFilter(); } }) : null;
    var applyFilter = function () {
      var q = (def.query || "").toLowerCase();
      nodes.forEach(function (n, i) { n.hidden = !!q && JSON.stringify(items[i]).toLowerCase().indexOf(q) < 0; });
    };
    applyFilter();
    var add = def.fixed ? null : btn("+ " + (def.add || "Toevoegen"), function () {
      var item = blank(def.fields);
      fresh.add(item); opened.add(item);
      def.query = "";
      if (def.top) items.unshift(item); else items.push(item);
      changed(); render();
    });
    return h("fieldset", { "data-k": def.k }, h("legend", {}, def.label), search,
      def.top && add ? h("div", { class: "listtools", style: "margin:0 0 10px" }, add) : null,
      nodes, h("div", { class: "listtools", style: "margin-bottom:14px" }, def.top ? null : add));
  }

  /* ---------- weergaven ---------- */
  function setPreview(page) {
    previewPage = page;
    $("#view").href = "/site/" + page;
  }
  function photoLibrary(box) {
    box.append(h("p", { class: "intro" }, "Alle foto's van de website. Nieuwe foto's worden automatisch verkleind en geoptimaliseerd."),
      h("div", { class: "row", style: "margin-bottom:6px" },
        groupSelect(lastGroup, function (g) { lastGroup = g; render(); }),
        btn("Foto's uploaden", function () {
          chooseFiles("image/*", true, async function (files) {
            toast("Bezig met uploaden…");
            for (var i = 0; i < files.length; i++) await uploadPhoto(files[i], lastGroup);
            toast(files.length + " foto('s) toegevoegd.");
            render();
          });
        }, "btn")), photoGrid(lastGroup, function (ref) { window.open("/site/assets/img/" + ref + ".webp", "_blank"); }));
    box.querySelector(".grid").style.cssText = "padding:12px 0;overflow:visible";
  }
  async function backupView(box) {
    box.append(h("fieldset", {}, h("legend", {}, "Website exporteren"),
      h("p", {}, "Download de volledige website als ZIP-bestand om ze op de webserver te zetten."),
      h("p", {}, h("a", { class: "btn", href: "/api/export" }, "Download de website"))));
    var list = await api("/api/backups");
    box.append(h("fieldset", {}, h("legend", {}, "Reservekopieën"),
      h("p", {}, "Bij elke bewaring wordt de vorige versie hier bijgehouden. Terugzetten herstelt dat onderdeel zoals het vóór die wijziging was."),
      list.length ? h("table", {}, h("tr", {}, h("th", {}, "Gewijzigd op"), h("th", {}, "Onderdeel"), h("th", {})),
        list.map(function (b) {
          return h("tr", {}, h("td", {}, b.time), h("td", {}, FILE_NAMES[b.name] || b.name), h("td", {}, btn("Terugzetten", async function () {
            if (dirtyFiles().length && !confirm("Je niet bewaarde wijzigingen gaan verloren. Doorgaan?")) return;
            if (!confirm("‘" + (FILE_NAMES[b.name] || b.name) + "’ terugzetten naar de versie van vóór " + b.time + "?")) return;
            try {
              await api("/api/restore", { file: b.file });
              await loadAll(); render(); toast("De vorige versie is teruggezet.");
            } catch (e) { toast(e.message, true); }
          })));
        })) : h("p", {}, "Nog geen reservekopieën.")));
  }
  function render() {
    var scroll = window.scrollY;
    var box = h("div", { id: "content" });
    $("#content").style.minHeight = $("#content").offsetHeight + "px";
    $("#content").replaceWith(box);
    $("#title").textContent = current.label;
    if (current.id === "fotos") photoLibrary(box);
    else if (current.id === "backups") backupView(box).catch(function (e) { toast(e.message, true); });
    else current.fields.forEach(function (d) { box.append(field(d, content[current.file])); });
    window.scrollTo(0, scroll);
    changed();
  }
  function route() {
    var id = location.hash.slice(1);
    var next = views[id] || views.home;
    var same = next === current;
    current = next;
    Object.keys(views).forEach(function (k) { views[k].link.classList.toggle("on", views[k] === current); });
    document.body.classList.remove("menu");
    setPreview(current.page);
    render();
    if (!same) window.scrollTo(0, 0);
  }

  /* ---------- bewaren ---------- */
  function missing(fields, data, path, isNew) {
    for (var i = 0; i < fields.length; i++) {
      var d = fields[i], v = d.k === "" ? data : data[d.k];
      var here = path.concat(d.label);
      if (d.type === "object") { var a = missing(d.fields, v || {}, here, isNew); if (a) return a; }
      else if (d.type === "list") {
        for (var j = 0; j < (v || []).length; j++) {
          var b = missing(d.fields, v[j], path.concat(itemName(d, v[j])), fresh.has(v[j]) || isNew);
          if (b) return b;
        }
      } else if (isNew && !v && ((d.type === "photo" && !d.optional) || d.type === "swatch" || d.type === "slug" || d.k === "name" || d.k === "n")) {
        return here.join(" › ");
      }
    }
    return null;
  }
  async function save() {
    var dirty = dirtyFiles();
    if (!dirty.length || save.busy) return;
    for (var id in views) {
      var v = views[id];
      if (v.fields && dirty.indexOf(v.file) >= 0) {
        var gap = missing(v.fields, content[v.file], [v.label], false);
        if (gap) return toast("Nog in te vullen: " + gap, true);
      }
    }
    save.busy = true;
    $("#save").textContent = "Bezig…";
    var name = "";
    try {
      for (var i = 0; i < dirty.length; i++) {
        name = dirty[i];
        var sent = JSON.stringify(content[name]);
        var result = await api("/api/save", { name: name, rev: revs[name], data: name === "dealers" ? JSON.parse(sent).items : JSON.parse(sent) });
        revs[name] = result.rev;
        saved[name] = sent;
      }
      fresh = new WeakSet();
      toast("Bewaard. De website is bijgewerkt.");
    } catch (e) {
      toast((FILE_NAMES[name] || name) + " is niet bewaard: " + e.message, true);
    }
    save.busy = false;
    $("#save").textContent = "Bewaren";
    render();
  }

  async function start() {
    try { await loadAll(); }
    catch (e) { $("#title").textContent = "Het beheer kon niet laden"; return toast(e.message, true); }
    window.SCHEMA.forEach(function (group) {
      $("#nav").append(h("h2", {}, group[0]));
      group[1].forEach(function (v) {
        var view = { id: v[0], label: v[1], file: v[2], page: v[3], fields: v[4], link: h("a", { href: "#" + v[0] }, v[1]) };
        views[view.id] = view;
        if (view.file) FILE_NAMES[view.file] = FILE_NAMES[view.file] ? "Spiegels" : view.label;
        $("#nav").append(view.link);
      });
    });
    $("#save").addEventListener("click", save);
    $("#undo").addEventListener("click", function () {
      if (!confirm("De niet bewaarde wijzigingen van dit onderdeel wissen?")) return;
      content[current.file] = JSON.parse(saved[current.file]);
      render();
    });
    $("#menu").addEventListener("click", function () { document.body.classList.toggle("menu"); });
    $("#toast").addEventListener("click", function () { this.className = ""; });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
    });
    window.addEventListener("beforeunload", function (e) { if (dirtyFiles().length) { e.preventDefault(); e.returnValue = ""; } });
    window.addEventListener("hashchange", route);
    route();
  }
  start();
})();
