# -*- coding: utf-8 -*-
"""Bouwt de volledige website in site/.  Gebruik:  python -X utf8 src/build.py"""
import json
import sys

import common
from common import (APPOINT, C, IMG, PAGES, SITE, SRC, BuildError, band, btns, button, card, cards, crumbs, cta, dealer_band,
                    deco, dl, esc, files, first_wide, flank, gallery, hero, img, is_wide, page, paras, photo, row,
                    section_head, specs, vlabel)
import pages

COLLECTIONS = C["collections"]["items"]
MODELS = C["models"]["items"]


def collection(slug):
    for c in COLLECTIONS:
        if c["slug"] == slug:
            return c
    raise BuildError(f"Onbekende collectie: '{slug}'.")


def group_refs(group):
    return [e["f"] for e in IMG.get(group, [])]


def model_image(m):
    return (m.get("hero") or first_wide(m["photos"]) or (m["photos"][0] if m["photos"] else "")
            or collection(m["collection"])["photo"])


def model_card(m):
    return card(f'{m["slug"]}.html', model_image(m), m["name"], m["tagline"], new=m.get("new", False))


def side_photos(own, fallback, *skip):
    """Twee foto's om naast een tekst te zetten, liefst staande."""
    found = []
    for pool in (own, fallback, group_refs("nw")):
        for ref in sorted(pool, key=lambda r: photo(r)["w"] > photo(r)["h"]):
            if ref not in skip and ref not in found:
                found.append(ref)
    found += ["", ""]
    return found[0], found[1]


def collection_row(c, ref, alt, i):
    first = f'<p>{esc(c["text"][0])}</p>' if c["text"] else ""
    copy = (f'<h2>{esc(c["name"])}</h2><p>{esc(c["line"])}</p>{first}'
            + btns(("Ontdek " + c["name"], f'collectie-{c["slug"]}.html')))
    return row(copy, ref, alt, flip=i % 2 == 1)


def home():
    h = C["home"]
    x = h["intro"]
    copy = "\n".join([f'<h2>{esc(x["title"])}</h2>'] + [f"<p>{esc(p)}</p>" for p in x["paras"]]
                     + [button(x["button"])])
    intro = flank(copy, x["photo_left"], x["photo_right"], x["label"])

    rows = "".join(
        collection_row(collection(e["collection"]), e["photo"] or collection(e["collection"])["photo"],
                       f'{collection(e["collection"])["name"]} badmeubel van Alke', i)
        for i, e in enumerate(h["collections"]))
    rows = f'<section class="section">{vlabel(h["collections_label"], True)}<div class="wrap">{rows}</div></section>'

    s = h["showcase"]
    figs = [f'<figure class="reveal">{img(p["photo"], p["alt"], "(max-width: 800px) 100vw, 45vw")}</figure>'
            for p in s["photos"]]
    text = "\n".join(f"<p>{esc(p)}</p>" for p in s["paras"])
    showcase = f'''<section class="dark">{deco("ring ring--dark", 0.16)}{deco("line line--light")}{deco("line line--bottom line--l line--light line--long")}{deco("line line--bottom line--r line--light")}<div class="wrap">
<div class="show-top">{"".join(figs[:2])}</div>
<div class="show-text reveal"><h2>{esc(s["title"])}</h2><div>
{text}
{button(s["button"])}
</div></div>
<div class="show-bottom">{"".join(figs[2:])}</div>
</div></section>'''

    mt = h["materials"]
    blocks = "\n".join(
        f'''<div class="reveal"><figure>{img(b["photo"], b["alt"], "(max-width: 800px) 100vw, 45vw")}</figure>
<div class="copy"><h3>{esc(b["title"])}</h3><p>{esc(b["text"])}</p>{button(b["button"])}</div></div>'''
        for b in mt["blocks"])
    materials = f'''<section class="section">{section_head(mt["title"], mt["text"])}
<div class="wrap duo">
{blocks}
</div></section>'''

    st = h["steps"]
    items = "\n".join(f'<li><h3>{esc(i["title"])}</h3><p>{esc(i["text"])}</p></li>' for i in st["items"])
    steps = band(section_head(st["title"]) + f'<ol class="steps reveal">\n{items}\n</ol>', st["photo"])

    cr = h["craft"]
    facts = pages.facts(h["facts"])
    craft_row = row(f'<h2>{esc(cr["title"])}</h2>{paras(cr["paras"])}' + button(cr["button"]),
                    cr["photo"], cr["alt"])
    craft = f'<section class="section">{vlabel(cr["label"])}<div class="wrap">{craft_row}{facts}</div></section>'

    mo = h["more"]
    more = ('<section class="section">' + section_head(mo["title"]) + '<div class="wrap">'
            + cards([card(c["link"], c["photo"], c["title"], c["text"]) for c in mo["cards"]])
            + "</div></section>")

    he = h["hero"]
    main = (hero(he["photo"], he["title"], he["text"], short=False,
                 buttons=btns(("Play-it collectie", "collectie-play-it.html"), ("Designer collectie", "collectie-designers.html")),
                 alt=he["alt"])
            + intro + rows + showcase + materials + steps + craft + dealer_band() + more + cta())
    page("index.html", h["title"], h["description"], main, has_hero=True)


def collections():
    o = C["collections"]
    rows = "".join(collection_row(c, c["photo"], c["name"], i) for i, c in enumerate(COLLECTIONS))
    main = (common.page_head(o["title"], o["text"], crumbs(("Collecties", "")), o["photo"])
            + f'<section class="section"><div class="wrap">{rows}</div></section>' + cta())
    page("collecties.html", "Collecties", o["description"], main, active="collecties.html")

    for c in COLLECTIONS:
        ref = c["photo"]
        if not ref or not is_wide(ref):
            ref = first_wide(c["photos"]) or (c["photos"][0] if c["photos"] else ref)
        models = [m for m in MODELS if m["collection"] == c["slug"]]
        main = hero(ref, c["name"], c["line"], crumbs(("Collecties", "collecties.html"), (c["name"], "")),
                    buttons=btns(("Download de catalogus", "doc:catalog"), ("Vind een dealer", "dealers.html")))
        main += flank(f'<h2>{esc(c["title"])}</h2>{paras(c["text"])}',
                      *side_photos(c["photos"], group_refs("nw"), ref), c["name"])
        if c.get("stats"):
            main += f'<section class="section"><div class="wrap">{pages.facts(c["stats"])}</div></section>'
        if models:
            main += ('<section class="section">' + section_head("De modellen") + '<div class="wrap">'
                     + cards([model_card(m) for m in models], "thumbs" if len(models) > 4 else ("2" if len(models) in (2, 4) else ""))
                     + "</div></section>")
        if c["photos"]:
            main += ('<section class="section">' + section_head("In beeld") + '<div class="wrap">'
                     + gallery(c["photos"], c["name"]) + "</div></section>")
        main += cta()
        page(f'collectie-{c["slug"]}.html', c["name"], c["line"] + " " + c["title"], main,
             active="collecties.html", has_hero=True)


def models():
    for m in MODELS:
        c = collection(m["collection"])
        name, slug = m["name"], m["slug"]
        crumb = crumbs(("Collecties", "collecties.html"), (c["name"], f'collectie-{c["slug"]}.html'), (name, ""))
        ref = model_image(m)
        wide = bool(m.get("hero")) or bool(first_wide(m["photos"]))
        if wide:
            top = hero(ref, name, m["tagline"], crumb)
        else:
            top = (f'<section class="split-hero">{deco("ring ring--split", 0.1)}<div class="copy">{crumb}'
                   f'<h1>{esc(name)}</h1><p>{esc(m["tagline"])}</p></div>'
                   f'<figure>{img(ref, name, "(max-width: 800px) 100vw, 50vw", True)}</figure></section>')

        beside = side_photos(m["photos"], c["photos"], ref)
        intro = flank(f'<h2>{esc(m["tagline"])}</h2>{paras(m["paras"])}', *beside, c["name"])
        around = side_photos(m["photos"], c["photos"], ref, *beside)

        details = ""
        if m["specs"] or m["files"] or m["mat"]:
            copy = "<h2>Samenstellen</h2>"
            if m["mat"]:
                copy += f'<p>{esc(m["mat"])}</p>'
            copy += btns(("Vraag meer info", "contact.html#product-info"), ("Vind een dealer", "dealers.html"))
            if len(m["specs"]) + len(m["files"]) > 3:
                extra = side_photos(m["photos"], c["photos"], ref, *beside, *around)[0]
                if extra:
                    copy += f'<figure>{img(extra, name, "(max-width: 960px) 1px, 480px")}</figure>'
            right = ""
            if m["specs"]:
                right += "<h3>Afmetingen</h3>" + specs(m["specs"])
            if files(m["files"]):
                right += "<h3>Documentatie</h3>" + files(m["files"])
            if not right:
                right = "<h3>Documentatie</h3>" + files([{"label": "Inspiratiegids 2026-2027", "url": "doc:catalog"}])
            details = (f'<section class="section"><div class="wrap specs reveal"><div class="copy">{copy}</div>'
                       f'<div class="data">{right}</div></div></section>')

        colours = pages.colour_block(m.get("colors", ""))

        points = ""
        if m["points"]:
            points = flank('<h2>Goed om te weten</h2><div class="left">'
                           + dl([(p["title"], p["text"]) for p in m["points"]]) + "</div>", *around)

        shots = ""
        if len(m["photos"]) > 1:
            shots = ('<section class="section">' + section_head("In beeld") + '<div class="wrap">'
                     + gallery(m["photos"], name, mod="2" if len(m["photos"]) in (2, 4) else "")
                     + "</div></section>")

        family = [x for x in MODELS if x["collection"] == m["collection"]]
        i = family.index(m)
        others = (family[i + 1:] + family[:i])[:3]
        related = ""
        if others:
            related = ('<section class="section">' + section_head("Ook in " + c["name"]) + '<div class="wrap">'
                       + cards([model_card(x) for x in others], "2" if len(others) == 2 else "")
                       + "</div></section>")

        page(f"{slug}.html", name, f'{name}: {m["tagline"]}',
             top + intro + details + colours + points + shots + related + cta(),
             active="collecties.html", has_hero=wide)


def write():
    """Schrijft alle pagina's weg en ruimt pagina's op die niet meer bestaan."""
    SITE.mkdir(exist_ok=True)
    manifest = SRC / ".pages.json"
    before = json.loads(manifest.read_text(encoding="utf-8")) if manifest.exists() else []
    for name, html in PAGES.items():
        (SITE / name).write_text(html, encoding="utf-8", newline="\n")
    for name in before:
        if name not in PAGES and name.endswith(".html") and "/" not in name and "\\" not in name:
            (SITE / name).unlink(missing_ok=True)
    manifest.write_text(json.dumps(sorted(PAGES), indent=1), encoding="utf-8")


if __name__ == "__main__":
    try:
        home()
        collections()
        models()
        pages.build()
        write()
    except BuildError as e:
        sys.exit(str(e))
    except KeyError as e:
        sys.exit(f"Er ontbreekt een veld in de inhoud: {e}")
    print(len(PAGES), "pagina's geschreven in", SITE)
