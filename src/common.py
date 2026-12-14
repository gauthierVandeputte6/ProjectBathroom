# -*- coding: utf-8 -*-
"""Gedeelde bouwstenen: kop, menu, voet, afbeeldingen en componenten.

Alle teksten en fotoverwijzingen komen uit src/content/*.json (te bewerken via
het beheerpaneel), de afmetingen van de foto's uit src/images.json.
"""
import json
import re
import datetime
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
SITE = ROOT / "site"

IMG = json.loads((SRC / "images.json").read_text(encoding="utf-8"))
PHOTO = {e["f"]: e for group in IMG.values() for e in group}
C = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in sorted((SRC / "content").glob("*.json"))}
SITEINFO = C["site"]
APPOINT = "contact.html#algemeen"

PAGES = {}      # bestandsnaam -> html; wordt pas op het einde weggeschreven


class BuildError(Exception):
    pass


# --------------------------------------------------------------- hulpfuncties
def esc(s):
    return escape(str(s), quote=True)


def resolve(link):
    """'doc:catalog' wordt de URL uit documents.json."""
    link = (link or "").strip()
    if link.startswith("doc:"):
        return C["documents"].get(link[4:], "")
    if link.lower().startswith(("javascript:", "data:", "vbscript:")):
        raise BuildError(f"Deze link is niet toegestaan: {link}")
    return link


def ext(url):
    return ' target="_blank" rel="noopener"' if url.startswith("http") or url.lower().endswith(".pdf") else ""


def tel_link():
    return "tel:" + re.sub(r"[^\d+]", "", SITEINFO["phone"])


def photo(ref):
    if ref not in PHOTO:
        raise BuildError(f"Onbekende foto: '{ref}'. Kies een foto uit de fotobibliotheek.")
    return PHOTO[ref]


def is_wide(ref):
    e = photo(ref)
    return e["w"] > e["h"] * 1.15


def first_wide(refs):
    return next((r for r in refs if is_wide(r)), "")


def img(ref, alt, sizes="100vw", eager=False):
    if not ref:
        return ""
    e = photo(ref)
    big = f"assets/img/{ref}.webp"
    attrs = [f'src="{big}"']
    if e.get("s"):
        attrs.append(f'srcset="assets/img/{ref}-s.webp 800w, {big} {e["w"]}w" sizes="{sizes}"')
    attrs.append(f'width="{e["w"]}" height="{e["h"]}" alt="{esc(alt)}"')
    attrs.append('fetchpriority="high"' if eager else 'loading="lazy"')
    return "<img " + " ".join(attrs) + ">"


# ---------------------------------------------------------------- componenten
def paras(items):
    return "".join(f"<p>{esc(p)}</p>" for p in items)


def btn(label, href):
    href = resolve(href)
    return f'<a class="btn" href="{esc(href)}"{ext(href)}>{esc(label)}</a>'


def btns(*pairs):
    inner = "".join(btn(label, href) for label, href in pairs if label and resolve(href))
    return f'<div class="btns">{inner}</div>' if inner else ""


def button(b):
    return btns((b.get("label", ""), b.get("link", ""))) if b else ""


def crumbs(*pairs):
    parts = ['<a href="index.html">Home</a>']
    for label, href in pairs:
        parts.append(f'<a href="{href}">{esc(label)}</a>' if href else f"<span>{esc(label)}</span>")
    return '<nav class="crumbs" aria-label="Kruimelpad">' + "".join(parts) + "</nav>"


def deco(kind, speed=None):
    cls = " ".join(f"deco-{k}" for k in kind.split())
    p = f' data-parallax="{speed}"' if speed else ""
    return f'<span class="deco {cls}" aria-hidden="true"{p}></span>'


SECTION_DECO = (deco("ring ring--left", 0.1), deco("line line--r"),
                deco("ring ring--right", 0.14), deco("line line--l"))


def decorate(main):
    parts = re.split(r'(<section class="section"[^>]*>)', main)
    for i in range(1, len(parts), 2):
        parts[i] += SECTION_DECO[(i // 2) % len(SECTION_DECO)]
    return "".join(parts)


def vlabel(text, right=False):
    if not text:
        return ""
    cls = "vlabel vlabel--right" if right else "vlabel"
    return f'<div class="{cls}" aria-hidden="true"><span>{esc(text)}</span></div>'


def section_head(title, text=""):
    p = f"<p>{esc(text)}</p>" if text else ""
    return f'<div class="section-head reveal"><h2>{esc(title)}</h2>{p}</div>'


def hero(ref, title, text="", crumb="", short=True, buttons="", alt="", kicker=None):
    cls = "hero hero--short" if short else "hero"
    p = f"<p>{esc(text)}</p>" if text else ""
    if kicker is None:
        kicker = "" if short else "Alke / Badkamermeubelen uit Menen"
    k = f'<p class="kicker">{esc(kicker)}</p>' if kicker else ""
    scroll = "" if short else '<button class="scroll-hint" type="button">Scroll om te ontdekken <span aria-hidden="true">↓</span></button>'
    return (f'<section class="{cls}">{img(ref, alt or title, "100vw", True)}'
            f'{deco("bar")}{deco("line line--bottom line--light")}'
            f'<div class="hero-text">{crumb}{k}<h1>{esc(title)}</h1>{p}{buttons}</div>{scroll}</section>')


def page_head(title, text="", crumb="", ref=""):
    if ref:
        return hero(ref, title, text, crumb).replace("hero hero--short", "hero hero--short hero--head", 1)
    p = f"<p>{esc(text)}</p>" if text else ""
    return f'<div class="page-head">{deco("ring ring--head", 0.1)}{crumb}<h1>{esc(title)}</h1>{p}</div>'


def flank(copy, left, right, label=""):
    def fig(side, ref, speed):
        if not ref:
            return ""
        return (f'<figure class="flank-img flank-img--{side} reveal" data-parallax="{speed}">'
                f'{img(ref, "", "(max-width: 1100px) 50vw, 25vw")}</figure>')

    return (f'<section class="section">{vlabel(label)}<div class="flank">{fig("l", left, 0.07)}'
            f'<div class="flank-copy reveal">{copy}</div>{fig("r", right, -0.07)}</div></section>')


def band(inner, ref):
    return f'<section class="band">{img(ref, "", "100vw")}<div class="wrap">{inner}</div></section>'


def row(copy, ref, alt, flip=False, tall=False, rid=""):
    cls = "row" + (" row--flip" if flip else "") + (" row--tall" if tall else "") + ("" if ref else " row--solo")
    i = f' id="{esc(rid)}"' if rid else ""
    fig = f'<figure class="media">{img(ref, alt, "(max-width: 800px) 100vw, 55vw")}</figure>' if ref else ""
    return f'<div class="{cls} reveal"{i}><div class="copy">{copy}</div>{fig}</div>'


def card(href, ref, title, text="", more="Ontdek", contain=False, new=False):
    href = resolve(href)
    cls = "card card--contain" if contain else "card"
    p = f"<p>{esc(text)}</p>" if text else ""
    tag = '<span class="tag">Nieuw</span>' if new else ""
    return (f'<li class="reveal"><a class="{cls}" href="{esc(href)}"{ext(href)}>'
            f'<figure>{img(ref, title, "(max-width: 600px) 100vw, 40vw")}{tag}</figure>'
            f'<h3>{esc(title)}</h3>{p}<span class="btn">{esc(more)}</span></a></li>')


def cards(items, mod=""):
    cls = f"cards cards--{mod}" if mod else "cards"
    return f'<ul class="{cls}">' + "".join(items) + "</ul>"


def gallery(refs, title, mod=""):
    if not refs:
        return ""
    cls = f"gallery gallery--{mod}" if mod else "gallery"
    links = "".join(
        f'<a href="assets/img/{r}.webp">'
        f'{img(r, f"{title} — foto {r.rsplit(chr(45), 1)[-1]}", "(max-width: 600px) 100vw, 33vw")}</a>'
        for r in refs)
    return f'<div class="{cls}" data-gallery>{links}</div>'


def files(items):
    """items: [{"label", "url"}]"""
    out = []
    for item in items:
        url = resolve(item.get("url", ""))
        if not url or not item.get("label"):
            continue
        kind = "E-mail" if url.startswith("mailto:") else "PDF"
        out.append(f'<li><a href="{esc(url)}"{ext(url)}>{esc(item["label"])} <small>{kind}</small></a></li>')
    return '<ul class="files">' + "".join(out) + "</ul>" if out else ""


def dl(items):
    """items: [(term, omschrijving)]"""
    if not items:
        return ""
    return ('<dl class="dl-list">'
            + "".join(f"<div><dt>{esc(t)}</dt><dd>{esc(d)}</dd></div>" for t, d in items)
            + "</dl>")


def specs(items):
    return dl([(s["label"], s["value"]) for s in items])


def cta(title="", text=""):
    c = SITEINFO["cta"]
    return (f'<section class="cta">{img(c["photo"], c.get("alt", ""))}{deco("bar")}{deco("ring ring--cta", 0.12)}'
            f'<div class="reveal"><h2>{esc(title or c["title"])}</h2><p>{esc(text or c["text"])}</p>'
            f'{btns(("Download de catalogus", "doc:catalog"), ("Vind een dealer", "dealers.html"))}</div></section>')


def dealer_band():
    """Snelle postcodezoeker (home): stuurt naar dealers.html?pc=..."""
    opts = "".join(f'<option value="{v}">{t}</option>' for v, t in
                   (("BE", "België"), ("NL", "Nederland"), ("LU", "Luxemburg"), ("FR", "Frankrijk")))
    return ('<section class="section dealerband"><div class="wrap"><div class="dealerband-box">'
            '<div class="dealerband-text"><h2>Een Alke-dealer in uw buurt</h2>'
            '<p>Vul uw postcode in en ontdek meteen welke dealers het dichtst bij u zijn, met adres, telefoon en route.</p></div>'
            '<form class="finder finder--home" action="dealers.html" method="get">'
            '<div class="field"><label for="home-pc">Uw postcode</label>'
            '<input id="home-pc" name="pc" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="8" placeholder="bijvoorbeeld 9000" required></div>'
            f'<div class="field"><label for="home-land">Land</label><select id="home-land" name="land">{opts}</select></div>'
            '<button class="btn btn--solid" type="submit">Zoek dealers</button></form></div></div></section>')


# --------------------------------------------------------------- kop en voet
def _links(items, active):
    out = []
    for label, href in items:
        href = resolve(href)
        if not href:
            continue
        cur = ' aria-current="page"' if href == active else ""
        out.append(f'<li><a href="{esc(href)}"{cur}{ext(href)}>{esc(label)}</a></li>')
    return "<ul>" + "".join(out) + "</ul>"


def nav_items():
    """Hoofdmenu: (label, href, onderliggende links)."""
    collections = [(c["name"], f'collectie-{c["slug"]}.html') for c in C["collections"]["items"]]
    products = [("Spiegelkasten", "spiegels.html"), ("Vrijhangende spiegels", "vrijhangende-spiegels.html"),
                ("Toiletmeubel", "new-flush-pure.html"), ("Extra comfort", "extra-comfort.html"),
                ("Wastafelbladen", "wastafelbladen.html")]
    if "colors" in C:
        products.append(("Kleuren", "kleuren.html"))
    return [("Home", "index.html", []), ("Collecties", "collecties.html", collections),
            ("Producten", "spiegels.html", products), ("Alke", "over-alke.html", []),
            ("Verkooppunten", "dealers.html", []), ("Contact", "contact.html", [])]


def menu_items():
    collections = [("Alle collecties", "collecties.html")] + [
        (c["name"], f'collectie-{c["slug"]}.html') for c in C["collections"]["items"]]
    mirrors = [(m["name"], f'{m["slug"]}.html') for m in C["mirrors"]["cabinets"]]
    mirrors += [("Vrijhangende spiegels", "vrijhangende-spiegels.html"), ("Extra comfort", "extra-comfort.html"),
                ("Wastafelbladen", "wastafelbladen.html")]
    if "colors" in C:
        mirrors.append(("Kleuren", "kleuren.html"))
    return [
        ("Collecties", collections),
        ("Spiegels & comfort", mirrors),
        ("Alke", [("Over Alke", "over-alke.html"), ("Nieuws", "nieuws.html"), ("Brochures", "brochures.html"),
                  ("Onderhoud", "onderhoud.html"), ("Montagehandleiding", "doc:assembly")]),
        ("Contact", [("Vind een dealer in uw buurt", "dealers.html"), ("Algemeen", "contact.html#algemeen"),
                     ("Product info", "contact.html#product-info"), ("Service aanvraag", "contact.html#service"),
                     ("Dealer worden", "contact.html#dealer-worden")]),
    ]


def _plain_link(label, url, extra=""):
    return f'<a href="{esc(url)}"{extra}{ext(url)}>{esc(label)}</a>' if url else ""


def header(active):
    def cur(h):
        return ' aria-current="page"' if h == active else ""
    parts = []
    for label, h, sub in nav_items():
        if sub:
            dd = "".join(f'<li><a href="{sh}"{cur(sh)}>{esc(sl)}</a></li>' for sl, sh in sub)
            on = ' aria-current="true"' if active == h or any(sh == active for _, sh in sub) else ""
            parts.append(f'<div class="nav-dd"><a href="{h}"{on}>{esc(label)}</a><ul class="dd">{dd}</ul></div>')
        else:
            parts.append(f'<a href="{h}"{cur(h)}>{esc(label)}</a>')
    nav = "".join(parts)
    cols = "".join(f"<div><h2>{esc(t)}</h2>{_links(items, active)}</div>" for t, items in menu_items())
    s = SITEINFO
    social = "\n".join(x for x in (
        _plain_link("Dealer log in", s["login_url"]),
        _plain_link("Facebook", s["facebook"]),
        _plain_link("Instagram", s["instagram"])) if x)
    fr = _plain_link("FR", s["fr_url"], ' lang="fr" hreflang="fr"')
    return f'''<a class="skip" href="#inhoud">Naar de inhoud</a>
<header class="header">
<a class="logo" href="index.html" aria-label="Alke, naar de startpagina"><img src="assets/img/logo.png" width="170" height="93" alt="Alke bathroom furniture"></a>
<nav class="nav" aria-label="Hoofdmenu">{nav}</nav>
<button class="burger" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu openen"><span></span><span></span><span></span></button>
</header>
<div class="menu" id="menu" role="dialog" aria-modal="true" aria-label="Menu">
<div class="menu-top"><a href="index.html"><img src="assets/img/logo.png" width="170" height="93" alt="Alke"></a><button class="menu-close" type="button">Sluiten</button></div>
<div class="menu-grid">{cols}</div>
<div class="menu-foot"><div class="lang"><a href="index.html" aria-current="true" lang="nl">NL</a>{fr}</div>
{social}</div>
</div>'''


def footer():
    s = SITEINFO
    address = "<br>".join(esc(line) for line in s["address"] if line)
    hours = "".join(f"<br>{esc(x)}" for x in s.get("hours", []) if x)
    colls = [(c["name"], f'collectie-{c["slug"]}.html') for c in C["collections"]["items"]]
    about = [("Over Alke", "over-alke.html"), ("Nieuws", "nieuws.html"), ("Brochures", "brochures.html"),
             ("Facebook", s["facebook"]), ("Instagram", s["instagram"]), ("Dekeyzer keukens", s["sister_url"])]
    prods = [("Spiegelkasten", "spiegels.html"), ("Vrijhangende spiegels", "vrijhangende-spiegels.html"),
             ("Toiletmeubel", "new-flush-pure.html"), ("Extra comfort", "extra-comfort.html"),
             ("Wastafelbladen", "wastafelbladen.html")]
    if "colors" in C:
        prods.append(("Kleuren", "kleuren.html"))
    service = [("Vind een dealer", "dealers.html"), ("Contact", "contact.html"),
               ("Product info", "contact.html#product-info"), ("Service aanvraag", "contact.html#service"),
               ("Onderhoud", "onderhoud.html"), ("Montagehandleiding", "doc:assembly"),
               ("Dealer log in", s["login_url"])]
    return f'''<footer class="footer">
<div class="footer-grid">
<div><h2>Alke Experience Center</h2><address>{address}<br><a href="{tel_link()}">T {esc(s["phone"])}</a><br><a href="mailto:{esc(s["email"])}">{esc(s["email"])}</a>{hours}</address></div>
<div><h2>Collecties</h2>{_links(colls, "")}</div>
<div><h2>Over Alke</h2>{_links(about, "")}</div>
<div><h2>Producten</h2>{_links(prods, "")}</div>
<div><h2>Service &amp; hulp</h2>{_links(service, "")}</div>
</div>
<div class="footer-bottom"><span>© Alke {datetime.date.today().year} — Group De Keyzer</span><nav aria-label="Juridisch"><a href="privacy.html#cookies">Cookiebeleid</a><a href="privacy.html">Privacybeleid</a></nav></div>
</footer>
<button class="totop" type="button" aria-label="Terug naar boven"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>'''


def page(name, title, desc, main, active="", has_hero=False, scripts=(), styles=()):
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*\.html", name):
        raise BuildError(f"Ongeldige paginanaam: '{name}'. Gebruik enkel kleine letters, cijfers en streepjes.")
    if name in PAGES:
        raise BuildError(f"Twee pagina's zouden '{name}' heten. Geef het model of de collectie een andere naam.")
    has_hero = has_hero or main.startswith('<section class="hero')
    main = decorate(main)
    full = title if name == "index.html" else f"{title} | Alke badmeubelen"
    body = ' class="has-hero"' if has_hero else ""
    js = "".join(f'<script src="assets/js/{s}" defer></script>\n' for s in (*scripts, "main.js"))
    css = "".join(f'<link rel="stylesheet" href="assets/{s}">\n' for s in (*styles, "css/style.css"))
    PAGES[name] = f'''<!doctype html>
<html lang="nl-BE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(full)}</title>
<meta name="description" content="{esc(desc)}">
<meta property="og:title" content="{esc(full)}">
<meta property="og:description" content="{esc(desc)}">
<meta name="theme-color" content="#f8f6f3">
<link rel="icon" href="assets/img/favicon.ico" sizes="any">
<link rel="icon" href="assets/img/favicon-32x32.png" type="image/png">
<script>document.documentElement.classList.add('js')</script>
{css}{js}</head>
<body{body}>
{header(active)}
<main id="inhoud">
{main}
</main>
{footer()}
</body>
</html>
'''
