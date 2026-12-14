/* Beschrijft welke velden het beheerpaneel toont. */
(function () {
  "use strict";
  function f(type, k, label, extra) { return Object.assign({ type: type, k: k, label: label }, extra || {}); }
  var text = function (k, l, e) { return f("text", k, l, e); };
  var area = function (k, l, e) { return f("area", k, l, e); };
  var paras = function (k, l, e) { return f("paras", k, l || "Tekst", e); };
  var lines = function (k, l, e) { return f("lines", k, l, e); };
  var photo = function (k, l, e) { return f("photo", k, l || "Foto", e); };
  var photos = function (k, l, e) { return f("photos", k, l || "Foto's", e); };
  var link = function (k, l, e) { return f("link", k, l || "Link", e); };
  var obj = function (k, l, fields) { return f("object", k, l, { fields: fields }); };
  var list = function (k, l, fields, e) { return f("list", k, l, Object.assign({ fields: fields }, e || {})); };

  var button = obj("button", "Knop", [text("label", "Tekst op de knop"), link("link")]);
  var header = function () {
    return [text("title", "Titel"), area("text", "Inleiding"), photo("photo", "Grote foto bovenaan"),
      area("description", "Omschrijving voor Google", { hint: "Eén of twee zinnen; zichtbaar in de zoekresultaten." })];
  };
  var sides = function () {
    return [photo("photo_left", "Sfeerfoto links"), photo("photo_right", "Sfeerfoto rechts")];
  };
  var specs = list("specs", "Kenmerken", [text("label", "Kenmerk"), text("value", "Waarde")], { compact: true, add: "Kenmerk toevoegen" });
  var files = function (k, l) {
    return list(k, l, [text("label", "Naam"), f("doc", "url", "Document of webadres")], { title: "label", add: "Document toevoegen" });
  };
  var facts = list("facts", "Cijfers", [text("number", "Getal"), text("label", "Omschrijving")], { compact: true, add: "Cijfer toevoegen" });

  var home = [
    text("title", "Titel in het browsertabblad"), area("description", "Omschrijving voor Google"),
    obj("hero", "Openingsbeeld", [photo("photo"), text("alt", "Beschrijving van de foto"), text("title", "Titel"), area("text", "Tekst")]),
    obj("intro", "Welkom", [text("label", "Kleine kop"), text("title", "Titel"), paras("paras"), button,
      photo("photo_left", "Foto links"), photo("photo_right", "Foto rechts")]),
    text("collections_label", "Kop boven de collecties"),
    list("collections", "Collectietegels", [f("select", "collection", "Collectie", { options: "collections" }), photo("photo")],
      { title: "collection", thumb: "photo", fixed: true }),
    obj("showcase", "In de kijker", [text("title", "Titel"), paras("paras"), button,
      list("photos", "Vier foto's", [photo("photo"), text("alt", "Beschrijving van de foto")], { title: "alt", thumb: "photo", fixed: true })]),
    obj("materials", "Materialen", [text("title", "Titel"), area("text", "Tekst"),
      list("blocks", "Blokken", [text("title", "Titel"), area("text", "Tekst"), photo("photo"), text("alt", "Beschrijving van de foto"), button],
        { title: "title", thumb: "photo", add: "Blok toevoegen" })]),
    obj("steps", "Stappen", [text("title", "Titel"), photo("photo", "Achtergrondfoto"),
      list("items", "Stappen", [text("title", "Titel"), area("text", "Tekst")], { title: "title", add: "Stap toevoegen" })]),
    obj("craft", "Vakmanschap", [text("label", "Kleine kop"), text("title", "Titel"), paras("paras"), button, photo("photo"), text("alt", "Beschrijving van de foto")]),
    facts,
    obj("more", "Verder ontdekken", [text("title", "Titel"),
      list("cards", "Kaarten", [text("title", "Titel"), area("text", "Tekst"), link("link"), photo("photo")], { title: "title", thumb: "photo", add: "Kaart toevoegen" })])
  ];

  var collections = header().concat([
    list("items", "Collecties", [text("name", "Naam"), f("slug", "slug", "Webnaam", { locked: true }), text("line", "Korte omschrijving"),
      text("title", "Titel op de collectiepagina"), paras("text"), photo("photo", "Grote foto"), photos("photos"),
      list("stats", "Cijfers (optioneel)", [text("number", "Getal"), text("label", "Omschrijving")], { compact: true, add: "Cijfer toevoegen", hint: "Bijvoorbeeld 26 – modellen. Drie cijfers ziet er het best uit." })],
      { title: "name", thumb: "photo", fixed: true, page: function (i) { return "collectie-" + i.slug + ".html"; } })
  ]);

  var models = [
    list("items", "Modellen", [
      text("name", "Naam"), f("slug", "slug", "Webnaam (adres van de pagina)", { from: "name" }),
      f("select", "collection", "Collectie", { options: "collections" }), f("bool", "new", "Tonen als ‘Nieuw’"),
      text("tagline", "Slagzin"), paras("paras"), text("mat", "Materiaal"), specs,
      photo("hero", "Hoofdfoto", { optional: true, hint: "Leeg = de eerste liggende foto hieronder." }), photos("photos"),
      list("points", "Pluspunten", [text("title", "Titel"), area("text", "Tekst")], { title: "title", add: "Pluspunt toevoegen" }),
      f("colors", "colors", "Kleuren bij dit model"), files("files", "Technische fiches")
    ], { title: "name", thumb: ["hero", "photos"], group: "collection", search: true, add: "Nieuw model",
      page: function (i) { return i.slug + ".html"; } })
  ];

  var cabinets = header().concat([
    list("cabinets", "Spiegelkasten", [text("name", "Naam"), f("slug", "slug", "Webnaam (adres van de pagina)", { from: "name" }),
      text("tag", "Slagzin"), paras("paras"), specs, lines("options", "Opties", { hint: "Eén optie per regel." }),
      photo("hero", "Hoofdfoto"), photos("photos")],
      { title: "name", thumb: "hero", add: "Nieuwe spiegelkast", page: function (i) { return i.slug + ".html"; } }),
    files("cabinet_files", "Documenten")
  ]);

  var freeMirrors = [
    obj("free", "Vrijhangende spiegels", [text("title", "Titel"), area("card_text", "Tekst op de overzichtskaart"),
      photo("card_photo", "Foto op de overzichtskaart"), area("text", "Inleiding"), photo("photo", "Grote foto bovenaan"),
      area("description", "Omschrijving voor Google"),
      list("items", "Spiegels", [text("name", "Naam"), f("slug", "id", "Webnaam", { from: "name" }), paras("paras"), specs, photo("photo")],
        { title: "name", thumb: "photo", add: "Nieuwe spiegel" })])
  ];

  var tops = header().concat([
    obj("highlight", "In de kijker", [text("title", "Titel"), paras("paras"), button, photo("photo"), text("alt", "Beschrijving van de foto")]),
    text("materials_title", "Kop boven de materialen"),
    list("materials", "Materialen en onderhoud", [text("name", "Naam"), f("slug", "key", "Webnaam", { from: "name" }), area("short", "Korte omschrijving"),
      photo("photo"), lines("care", "Onderhoudstips", { hint: "Eén tip per regel." }), f("doc", "pdf", "Productinformatie (PDF)")],
      { title: "name", thumb: "photo", add: "Nieuw materiaal" }),
    files("files", "Documenten")
  ], sides(), [
    obj("care", "Pagina ‘Onderhoud’", [text("title", "Titel"), area("text", "Inleiding"), photo("photo", "Grote foto bovenaan"),
      text("heading", "Tussenkop"), area("description", "Omschrijving voor Google"),
      photo("photo_left", "Sfeerfoto links"), photo("photo_right", "Sfeerfoto rechts")])
  ]);

  var colors = header().concat([
    list("groups", "Kleurgroepen", [text("title", "Naam van de groep"), area("text", "Uitleg"),
      list("colors", "Kleuren", [text("code", "Code"), text("name", "Naam"), f("swatch", "image", "Kleurstaal"),
        f("bool", "new", "Tonen als ‘Nieuw’"), f("bool", "tops_only", "Alleen voor tabletten")],
        { title: ["code", "name"], swatch: "image", add: "Nieuwe kleur" })],
      { title: "title", add: "Nieuwe kleurgroep" }),
    text("notes_title", "Titel van de opmerkingen"), lines("notes", "Opmerkingen", { hint: "Eén per regel." })
  ], sides());

  var comfort = header().concat([
    text("label", "Kleine kop"),
    list("standard", "Standaard inbegrepen", [text("title", "Titel"), area("text", "Tekst"), photo("photo")], { title: "title", thumb: "photo", add: "Toevoegen" }),
    text("options_title", "Titel van de opties"), area("options_text", "Tekst bij de opties"),
    lines("options", "Opties", { hint: "Eén optie per regel." }), photos("options_photos", "Foto's van de opties"),
    text("sizes_title", "Titel van de afmetingen"),
    list("sizes", "Afmetingen", [text("title", "Titel"), f("slug", "id", "Webnaam", { from: "title" }), area("note", "Opmerking"),
      list("rows", "Rijen", [text("type", "Type"), text("height", "Hoogte"), text("depth", "Diepte"), text("width", "Breedte")], { compact: true, add: "Rij toevoegen" })],
      { title: "title", add: "Nieuwe tabel" }),
    text("drawings_title", "Titel van de maattekeningen"), area("drawings_note", "Opmerking bij de tekeningen"),
    photos("drawings", "Maattekeningen")
  ]);

  var brochures = header().concat([
    list("items", "Brochures", [text("title", "Titel"), area("text", "Tekst"), link("link"), photo("photo", "Omslag")], { title: "title", thumb: "photo", add: "Nieuwe brochure" }),
    text("extra_title", "Titel van de extra documenten"), files("extra", "Extra documenten")
  ], sides());

  var about = header().concat([
    text("label", "Kleine kop"),
    list("blocks", "Tekstblokken", [text("title", "Titel"), paras("paras"), photo("photo"), text("alt", "Beschrijving van de foto"), button],
      { title: "title", thumb: "photo", add: "Nieuw blok" }),
    facts, text("cta_title", "Titel onderaan"), area("cta_text", "Tekst onderaan")
  ]);

  var news = [
    text("title", "Titel"), photo("photo", "Grote foto bovenaan"), area("description", "Omschrijving voor Google"),
    list("items", "Berichten", [text("title", "Titel"), f("date", "date", "Datum"), f("slug", "id", "Webnaam", { from: "title" }),
      photo("photo", "Foto", { optional: true }), paras("paras")],
      { title: ["date", "title"], thumb: "photo", add: "Nieuw bericht", top: true })
  ];

  var contact = header().concat([
    obj("tabs", "Namen van de formulieren", [text("algemeen", "Algemeen"), text("product", "Productvraag"), text("service", "Service"), text("dealer", "Dealer worden")]),
    text("showroom_title", "Titel showroom"), area("visit_note", "Tekst over een bezoek")
  ], sides(), [text("cta_title", "Titel onderaan"), area("cta_text", "Tekst onderaan")]);

  var other = [
    obj("dealers", "Pagina ‘Dealers’", [text("title", "Titel"), area("text", "Inleiding"), photo("photo")]),
    obj("not_found", "Pagina niet gevonden", [text("title", "Titel"), area("text", "Tekst"), photo("photo")])
  ];

  var privacy = [text("title", "Titel"),
    f("markup", "text", "Tekst", { hint: "Lege regel = nieuwe alinea. Begin een regel met ## voor een titel, ### voor een tussentitel en - voor een opsomming." })];

  var site = [
    obj("", "Contactgegevens", [text("phone", "Telefoon"), text("fax", "Fax"), text("email", "E-mail algemeen"), text("email_quote", "E-mail offertes"),
      text("email_service", "E-mail service"), lines("address", "Adres", { hint: "Eén regel per lijn." }), text("maps_url", "Link naar Google Maps")]),
    obj("", "Links", [text("facebook", "Facebook"), text("instagram", "Instagram"), text("sister_url", "Website Dekeyzer"), text("fr_url", "Franse website"),
      text("login_url", "Dealerlogin"), text("form_endpoint", "Verzendadres van het contactformulier",
        { hint: "Leeg = het formulier opent het e-mailprogramma van de bezoeker." })]),
    area("footer_text", "Tekst in de voettekst"),
    obj("cta", "Oproep onderaan elke pagina", [text("title", "Titel"), area("text", "Tekst"), photo("photo"), text("alt", "Beschrijving van de foto")])
  ];

  var documents = [
    f("doc", "catalog", "Algemene brochure"), f("doc", "playit", "Play-it brochure"),
    f("doc", "colors", "Kleurenoverzicht"), f("doc", "assembly", "Montagehandleiding")
  ];

  var dealers = [
    list("items", "Dealers", [text("n", "Naam"), text("s", "Straat en nummer"), text("p", "Postcode"), text("c", "Gemeente"),
      f("select", "l", "Land", { options: [["BE", "België"], ["NL", "Nederland"], ["LU", "Luxemburg"], ["FR", "Frankrijk"], ["CH", "Zwitserland"], ["DE", "Duitsland"], ["IN", "India"]] }),
      text("t", "Telefoon"), text("email", "E-mail"),
      text("y", "Breedtegraad", { number: true, hint: "Optioneel, bv. 51.16222. Rechtsklik in Google Maps toont beide getallen. Zonder coördinaten staat de dealer onderaan bij ‘zoeken in de buurt’." }),
      text("x", "Lengtegraad", { number: true, hint: "Bv. 4.78431" })],
      { title: ["n", "c"], search: true, add: "Nieuwe dealer", top: true })
  ];

  /* view: [id, menunaam, bestand, voorbeeldpagina, velden] */
  window.SCHEMA = [
    ["Pagina's", [
      ["home", "Startpagina", "home", "index.html", home],
      ["over", "Over Alke", "about", "over-alke.html", about],
      ["contact", "Contact", "contact", "contact.html", contact],
      ["brochures", "Brochures", "brochures", "brochures.html", brochures],
      ["privacy", "Privacy", "privacy", "privacy.html", privacy],
      ["overige", "Overige pagina's", "pages", "dealers.html", other]
    ]],
    ["Producten", [
      ["collecties", "Collecties", "collections", "collecties.html", collections],
      ["modellen", "Meubelmodellen", "models", "collecties.html", models],
      ["spiegelkasten", "Spiegelkasten", "mirrors", "spiegels.html", cabinets],
      ["spiegels", "Vrijhangende spiegels", "mirrors", "vrijhangende-spiegels.html", freeMirrors],
      ["bladen", "Wastafelbladen", "tops", "wastafelbladen.html", tops],
      ["kleuren", "Kleuren", "colors", "kleuren.html", colors],
      ["comfort", "Extra comfort", "comfort", "extra-comfort.html", comfort]
    ]],
    ["Actueel", [
      ["nieuws", "Nieuws", "news", "nieuws.html", news],
      ["dealers", "Dealers", "dealers", "dealers.html", dealers]
    ]],
    ["Instellingen", [
      ["gegevens", "Bedrijfsgegevens", "site", "contact.html", site],
      ["documenten", "Brochures (PDF)", "documents", "brochures.html", documents]
    ]],
    ["Hulpmiddelen", [
      ["fotos", "Fotobibliotheek", null, "index.html", null],
      ["backups", "Reservekopieën en export", null, "index.html", null]
    ]]
  ];

  window.PHOTO_GROUPS = { nw: "Nieuwe beelden 2026" };
})();
