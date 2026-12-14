# -*- coding: utf-8 -*-
"""Alle overige pagina's: spiegels, comfort, kleuren, info, dealers, contact, privacy."""
import re
from datetime import date

from common import (C, SITEINFO, btns, button, card, cards, crumbs, cta, deco, dl, esc, ext, files, flank, gallery,
                    img, page, page_head, paras, resolve, row, section_head, specs, tel_link)

MONTHS = ("januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober",
          "november", "december")


def section(inner, wrap="wrap", head="", label=""):
    from common import vlabel
    return f'<section class="section">{vlabel(label)}{head}<div class="{wrap}">{inner}</div></section>'


def bullets(items):
    return "<ul>" + "".join(f"<li>{esc(i)}</li>" for i in items) + "</ul>"


def bullets_plain(items):
    return "<p>" + " · ".join(esc(i) for i in items) + "</p>"


def facts(items):
    if not items:
        return ""
    return (f'<ul class="facts{" facts--3" if len(items) == 3 else ""} reveal">'
            + "".join(f'<li><strong>{esc(f["number"])}</strong> {esc(f["label"])}</li>' for f in items)
            + "</ul>")


def table(headers, rows):
    head = "".join(f'<th scope="col">{esc(h)}</th>' for h in headers)
    body = "".join(
        f'<tr><th scope="row">{esc(r[0])}</th>' + "".join(f"<td>{esc(v)}</td>" for v in r[1:]) + "</tr>"
        for r in rows)
    return (f'<div class="table-scroll"><table class="sizes"><thead><tr>{head}</tr></thead>'
            f"<tbody>{body}</tbody></table></div>")


def accordion(items):
    return ('<div class="accordion">'
            + "".join(f'<details id="{esc(i)}"><summary>{esc(t)}</summary><div class="body">{b}</div></details>'
                      for i, t, b in items)
            + "</div>")


# ------------------------------------------------------------------- spiegels
def mirrors():
    o = C["mirrors"]
    free = o["free"]
    items = [card(f'{m["slug"]}.html', (m["photos"] or [m["hero"]])[0], m["name"], m["tag"]) for m in o["cabinets"]]
    items.append(card("vrijhangende-spiegels.html", free["card_photo"], free["title"], free["card_text"]))
    main = (page_head(o["title"], o["text"], crumbs(("Spiegels", "")), o["photo"])
            + section(cards(items, "2")) + cta())
    page("spiegels.html", "Spiegelkasten en spiegels", o["description"], main, active="spiegels.html")

    for m in o["cabinets"]:
        copy = (f'<h2>{esc(m["tag"])}</h2>{paras(m["paras"])}'
                + btns(("Vraag meer info", "contact.html#product-info"), ("Vind een dealer", "dealers.html")))
        right = ""
        if m["specs"]:
            right += "<h3>Afmetingen</h3>" + specs(m["specs"])
        if m["options"]:
            right += "<h3>Opties</h3>" + bullets(m["options"])
        if files(o["cabinet_files"]):
            right += "<h3>Documentatie</h3>" + files(o["cabinet_files"])
        main = (page_head(m["name"], "", crumbs(("Spiegels", "spiegels.html"), (m["name"], "")), m["hero"])
                + section(f'<div class="copy">{copy}</div><div class="data">{right}</div>', "wrap specs"))
        if m["photos"]:
            main += section(gallery(m["photos"], m["name"]), head=section_head("In beeld"))
        page(f'{m["slug"]}.html', m["name"], f'{m["name"]} van Alke. {m["tag"]}', main + cta(),
             active="spiegels.html")

    rows = "".join(
        row(f'<h2>{esc(it["name"])}</h2>{paras(it["paras"])}{specs(it["specs"])}', it["photo"], it["name"],
            flip=i % 2 == 1, rid=it["id"])
        for i, it in enumerate(free["items"]))
    main = (page_head(free["title"], free["text"],
                      crumbs(("Spiegels", "spiegels.html"), ("Vrijhangende spiegels", "")), free["photo"])
            + section(rows) + cta())
    page("vrijhangende-spiegels.html", free["title"], free["description"], main, active="spiegels.html")


# -------------------------------------------------------------------- comfort
def comfort():
    o = C["comfort"]
    rows = "".join(
        row(f'<h2>{esc(x["title"])}</h2><p>{esc(x["text"])}</p>', x["photo"], x["title"], flip=i % 2 == 1)
        for i, x in enumerate(o["standard"]))
    opts = (f'<div class="narrow center reveal">{bullets_plain(o["options"])}</div>'
            + gallery(o["options_photos"], "Opties voor extra comfort"))
    sizes = [(s["id"], s["title"],
              f'<p>{esc(s["note"])}</p>'
              + table(["Type", "Hoogte", "Diepte", "Breedte"],
                      [(r["type"], r["height"], r["depth"], r["width"]) for r in s["rows"]]))
             for s in o["sizes"]]
    if o["drawings"]:
        drawings = ('<div class="drawings" data-gallery>'
                    + "".join(f'<a href="assets/img/{ref}.webp">{img(ref, f"Maattekening kast {ref.rsplit(chr(45), 1)[-1]}", "200px")}</a>'
                              for ref in o["drawings"])
                    + "</div>")
        sizes.append(("maattekeningen", o["drawings_title"], f'<p>{esc(o["drawings_note"])}</p>' + drawings))
    main = (page_head(o["title"], o["text"], crumbs(("Extra comfort", "")), o["photo"])
            + section(rows, label=o["label"])
            + section(opts, head=section_head(o["options_title"], o["options_text"]))
            + section(accordion(sizes), "wrap", section_head(o["sizes_title"]))
            + cta())
    page("extra-comfort.html", "Extra comfort en kasten", o["description"], main, active="extra-comfort.html")


# -------------------------------------------------------------------- kleuren
def swatches(items):
    out = []
    for k in items:
        if k.get("image"):
            chip = f'<img src="assets/img/{esc(k["image"])}" alt="" loading="lazy">'
        else:
            chip = ""
        new = '<span class="tag">Nieuw</span>' if k.get("new") else ""
        out.append(f'<li><span class="chip">{chip}{new}</span><strong>{esc(k["code"])}</strong>'
                   f'<span>{esc(k["name"])}</span></li>')
    return '<ul class="swatches">' + "".join(out) + "</ul>"


def colour_block(codes):
    """Kleurstalen op een modelpagina. codes: leeg, 'alle' of '52, 9, 101'."""
    codes = (codes or "").strip().lower()
    if "colors" not in C or not codes:
        return ""
    colours = [k for g in C["colors"]["groups"] for k in g["colors"] if not k.get("tops_only")]
    if codes != "alle":
        wanted = [w for w in re.findall(r"\d+", codes)]
        by_code = {re.sub(r"\D", "", k["code"]): k for k in colours}
        colours = [by_code[w] for w in wanted if w in by_code]
    if not colours:
        return ""
    more = btns(("Alle kleuren", "kleuren.html"))
    return section(f'<div class="reveal">{swatches(colours)}</div>{more}', "wrap",
                   section_head("Kleuren", f"Verkrijgbaar in {len(colours)} kleuren."))


def colours():
    if "colors" not in C:
        return
    o = C["colors"]
    main = page_head(o["title"], o["text"], crumbs(("Kleuren", "")), o["photo"])
    for g in o["groups"]:
        main += section(f'<div class="reveal">{swatches(g["colors"])}</div>', "wrap",
                        section_head(g["title"], g["text"]))
    body = "".join(f"<p>{esc(p)}</p>" for p in o["notes"])
    body += btns(("Download de kleurenkaart", "doc:colors"), ("Vind een dealer", "dealers.html"))
    main += flank(f'<h2>{esc(o["notes_title"])}</h2>{body}', o["photo_left"], o["photo_right"])
    page("kleuren.html", "Kleuren", o["description"], main + cta(), active="kleuren.html")


# --------------------------------------------------------------- wastafelbladen
def tops():
    o = C["tops"]
    h = o["highlight"]
    first = row(f'<h2>{esc(h["title"])}</h2>{paras(h["paras"])}' + button(h["button"]), h["photo"], h["alt"])
    mats = cards([card(f'onderhoud.html#{m["key"]}', m["photo"], m["name"], m["short"], "Onderhoud")
                  for m in o["materials"]], "4")
    main = (page_head(o["title"], o["text"], crumbs(("Wastafelbladen", "")), o["photo"])
            + section(first)
            + section(mats, head=section_head(o["materials_title"])))
    if files(o["files"]):
        main += flank(f'<h2>Documentatie</h2><div class="left">{files(o["files"])}</div>',
                      o["photo_left"], o["photo_right"])
    page("wastafelbladen.html", o["title"], o["description"], main + cta())

    care = o["care"]
    items = [(m["key"], m["name"],
              paras(m["care"]) + files([{"label": f'Productinformatie {m["name"].lower()}', "url": m["pdf"]}]))
             for m in o["materials"]]
    main = (page_head(care["title"], care["text"], crumbs(("Onderhoud", "")), care["photo"])
            + flank(f'<h2>{esc(care["heading"])}</h2><div class="left">{accordion(items)}</div>',
                    care["photo_left"], care["photo_right"])
            + cta())
    page("onderhoud.html", care["title"], care["description"], main)


# ------------------------------------------------------------------ brochures
def brochures():
    o = C["brochures"]
    items = cards([card(b["link"], b["photo"], b["title"], b["text"], "Download PDF", True)
                   for b in o["items"] if resolve(b["link"])])
    main = page_head(o["title"], o["text"], crumbs(("Brochures", "")), o["photo"]) + section(items)
    if files(o["extra"]):
        main += flank(f'<h2>{esc(o["extra_title"])}</h2><div class="left">{files(o["extra"])}</div>',
                      o["photo_left"], o["photo_right"])
    page("brochures.html", o["title"], o["description"], main + cta())


# ----------------------------------------------------------- over Alke, nieuws
def about():
    o = C["about"]
    rows = "".join(
        row(f'<h2>{esc(b["title"])}</h2>{paras(b["paras"])}' + button(b.get("button")), b["photo"], b["alt"],
            flip=i % 2 == 1)
        for i, b in enumerate(o["blocks"]))
    main = (page_head(o["title"], o["text"], crumbs(("Over Alke", "")), o["photo"])
            + section(rows, label=o["label"])
            + section(facts(o["facts"]))
            + cta(o["cta_title"], o["cta_text"]))
    page("over-alke.html", o["title"], o["description"], main, active="over-alke.html")


def dutch_date(iso):
    try:
        d = date.fromisoformat(iso)
    except ValueError:
        from common import BuildError
        raise BuildError(f"Ongeldige datum bij een nieuwsbericht: '{iso}'.")
    return f"{d.day} {MONTHS[d.month - 1]} {d.year}"


def news():
    o = C["news"]
    ordered = sorted(o["items"], key=lambda n: n["date"], reverse=True)
    fallback = C["about"]["blocks"][0]["photo"]
    rows = "".join(
        row(f'<time datetime="{esc(n["date"])}">{dutch_date(n["date"])}</time><h2>{esc(n["title"])}</h2>'
            f'{paras(n["paras"])}', n["photo"] or fallback, n["title"], flip=i % 2 == 1, rid=n["id"])
        for i, n in enumerate(ordered))
    main = (page_head(o["title"], "", crumbs(("Nieuws", "")), o["photo"])
            + section(f'<div class="news">{rows}</div>') + cta())
    page("nieuws.html", o["title"], o["description"], main)


# -------------------------------------------------------------------- dealers
def dealers():
    o = C["pages"]["dealers"]
    countries = (("BE", "België"), ("NL", "Nederland"), ("LU", "Luxemburg"), ("FR", "Frankrijk"))
    options = "".join(f'<option value="{v}">{t}</option>' for v, t in countries)
    finder = f'''<form id="dealer-form" class="finder" novalidate>
<div class="finder-main">
<div class="field"><label for="dealer-pc">Uw postcode</label><input id="dealer-pc" name="pc" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="8" placeholder="bijvoorbeeld 9000"></div>
<div class="field"><label for="dealer-land">Land</label><select id="dealer-land" name="land">{options}</select></div>
<button id="dealer-go" class="btn btn--solid" type="submit">Toon dealers in mijn buurt</button>
</div>
</form>
<div id="dealer-map" class="dealer-map" role="region" aria-label="Kaart met alle Alke-verkooppunten"></div>
<p id="dealer-status" class="dealer-status" aria-live="polite"></p>
<ul id="dealer-list" class="dealers"></ul>
<div class="more"><button id="dealer-more" class="btn" type="button">Toon meer</button></div>
<p class="dealer-note">Afstanden zijn berekend in vogelvlucht vanaf het midden van uw postcodezone. Bel gerust vooraf om een afspraak te maken. Postcodegegevens: <a href="https://www.geonames.org" rel="noopener">GeoNames</a> (CC BY 4.0). Kaart: © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a>-bijdragers.</p>
<noscript><p>Voor de dealerzoeker is JavaScript nodig. Bel ons op {esc(SITEINFO["phone"])} en wij helpen u verder.</p></noscript>'''
    main = page_head(o["title"], o["text"], crumbs(("Dealers", "")), o["photo"]) + section(finder) + cta()
    page("dealers.html", "Vind een Alke-dealer", "Zoek een Alke-dealer in uw buurt.", main,
         active="dealers.html", scripts=("../vendor/leaflet/leaflet.js", "dealers.js"),
         styles=("vendor/leaflet/leaflet.css",))


# -------------------------------------------------------------------- contact
def field(fid, label, name, kind="text", full=False, auto=""):
    cls = "field field--full" if full else "field"
    if kind == "textarea":
        control = f'<textarea id="{fid}" name="{name}" data-label="{label}" rows="5" required></textarea>'
    else:
        a = f' autocomplete="{auto}"' if auto else ""
        control = f'<input id="{fid}" type="{kind}" name="{name}" data-label="{label}"{a} required>'
    return f'<div class="{cls}"><label for="{fid}">{label}</label>{control}</div>'


def form(key, mail, subject, extra=False):
    fields = field(f"{key}-naam", "Naam", "naam", auto="name")
    if extra:
        fields += field(f"{key}-bedrijf", "Bedrijfsnaam", "bedrijf", auto="organization")
        fields += field(f"{key}-straat", "Straat en nummer", "straat", auto="street-address")
        fields += field(f"{key}-stad", "Stad", "stad", auto="address-level2")
    fields += field(f"{key}-mail", "E-mail", "email", "email", auto="email")
    fields += field(f"{key}-bericht", "Uw bericht", "bericht", "textarea", full=True)
    endpoint = SITEINFO.get("form_endpoint", "")
    endpoint = f' data-endpoint="{esc(endpoint)}"' if endpoint else ""
    return (f'<form class="form" data-form data-mail="{esc(mail)}" data-subject="{esc(subject)}"{endpoint}>{fields}'
            '<label class="check"><input type="checkbox" name="akkoord" required> '
            '<span>Ik ga akkoord met het <a href="privacy.html">privacybeleid</a></span></label>'
            '<div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" '
            'autocomplete="off"></label></div>'
            '<div class="form-actions"><button class="btn" type="submit">Versturen</button></div>'
            '<p class="form-note" role="status"></p></form>')


def contact():
    o = C["contact"]
    s = SITEINFO
    login = ""
    if s["login_url"]:
        login = (f'<p>Al dealer maar nog geen account? Neem contact met ons op. Hebt u er wel een: '
                 f'<a href="{esc(s["login_url"])}"{ext(s["login_url"])}>log in</a>.</p>')
    tabs = [
        ("algemeen", "Algemeen", o["tabs"]["algemeen"], form("algemeen", s["email"], "Contactvraag via alke.be")),
        ("product-info", "Product info", o["tabs"]["product"],
         form("product", s["email"], "Productinfo via alke.be")),
        ("service", "Service aanvraag", o["tabs"]["service"],
         form("service", s["email_service"], "Service aanvraag via alke.be")),
        ("dealer-worden", "Dealer worden", o["tabs"]["dealer"],
         form("dealer", s["email"], "Aanvraag dealerschap via alke.be", True) + login),
    ]
    buttons = "".join(
        f'<button role="tab" type="button" id="tab-{i}" aria-controls="{i}" '
        f'aria-selected="{"true" if n == 0 else "false"}">{t}</button>'
        for n, (i, t, _, _) in enumerate(tabs))
    panels = "".join(
        f'<div class="tab-panel" id="{i}" role="tabpanel" aria-labelledby="tab-{i}"><p>{esc(x)}</p>{f}</div>'
        for i, _, x, f in tabs)
    address = "<br>".join(esc(line) for line in s["address"] if line)
    mails = "<br>".join(f'<a href="mailto:{esc(m)}">{esc(m)}</a>'
                        for m in (s["email"], s["email_quote"], s["email_service"]) if m)
    fax = f'<br>Fax {esc(s["fax"])}' if s["fax"] else ""
    info = f'''<div class="contact-cols">
<div><h3>{esc(o["showroom_title"])}</h3><address>{address}</address><p>{esc(o["visit_note"])}</p>{btns(("Route", s["maps_url"]))}</div>
<div><h3>Telefoon</h3><p><a href="{tel_link()}">{esc(s["phone"])}</a>{fax}</p></div>
<div><h3>E-mail</h3><p>{mails}</p></div>
</div>'''
    c = s["cta"]
    main = (page_head(o["title"], o["text"], crumbs(("Contact", "")), o["photo"])
            + flank(f'<div class="left"><div role="tablist" class="tabs" aria-label="Soort vraag">{buttons}</div>'
                    f"{panels}</div>", o["photo_left"], o["photo_right"])
            + section(info)
            + f'<section class="cta">{img(c["photo"], c.get("alt", ""))}<div class="reveal">'
              f'<h2>{esc(o["cta_title"])}</h2><p>{esc(o["cta_text"])}</p>'
              f'{btns(("Download de catalogus", "doc:catalog"))}</div></section>')
    page("contact.html", o["title"], o["description"], main)


# ------------------------------------------------------------- privacy en 404
def markup(text):
    """Eenvoudige opmaak: lege regel = nieuw blok, '## ' en '### ' = titels, '- ' = opsomming."""
    out = []
    for block in re.split(r"\n\s*\n", text.strip()):
        lines = [line.strip() for line in block.strip().split("\n")]
        if lines[0].startswith("### "):
            out.append(f"<h3>{esc(lines[0][4:])}</h3>")
            lines = lines[1:]
        elif lines[0].startswith("## "):
            title = lines[0][3:]
            anchor = ' id="cookies"' if title.lower() == "cookies" else ""
            out.append(f"<h2{anchor}>{esc(title)}</h2>")
            lines = lines[1:]
        if not lines:
            continue
        if all(line.startswith("- ") for line in lines):
            out.append(bullets([line[2:] for line in lines]))
        else:
            out.append(f"<p>{esc(' '.join(lines))}</p>")
    return "".join(out).replace("</ul><ul>", "")


def privacy():
    o = C["privacy"]
    main = (page_head(o["title"], "", crumbs(("Privacy", "")))
            + section(f'<div class="prose">{markup(o["text"])}</div>', "wrap narrow"))
    page("privacy.html", o["title"], "Privacyverklaring en cookiebeleid van Alke, Group De Keyzer.", main)


def not_found():
    o = C["pages"]["not_found"]
    main = (page_head(o["title"], o["text"], "", o["photo"])
            + section('<div class="center">'
                      + btns(("Naar de startpagina", "index.html"), ("Bekijk de collecties", "collecties.html"))
                      + "</div>"))
    page("404.html", "Pagina niet gevonden", "Pagina niet gevonden.", main)


def build():
    mirrors()
    comfort()
    colours()
    tops()
    brochures()
    about()
    news()
    dealers()
    contact()
    privacy()
    not_found()
