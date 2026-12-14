# -*- coding: utf-8 -*-
"""Beheerpaneel van de Alke-website. Draait alleen op deze computer.

Starten:  dubbelklik 'Beheer starten.bat'  (of: python -X utf8 admin/server.py)
"""
import argparse
import base64
import datetime
import hashlib
import io
import json
import os
import pathlib
import re
import secrets
import subprocess
import sys
import threading
import time
import unicodedata
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

ADMIN = pathlib.Path(__file__).resolve().parent
UI_FILES = {"/": "index.html", "/app.css": "app.css", "/schema.js": "schema.js", "/app.js": "app.js"}
TYPES = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
         ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
         ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
         ".svg": "image/svg+xml", ".ico": "image/x-icon", ".pdf": "application/pdf",
         ".woff2": "font/woff2", ".woff": "font/woff", ".txt": "text/plain; charset=utf-8",
         ".webmanifest": "application/manifest+json", ".xml": "application/xml"}
MAX_BODY = 80 * 1024 * 1024
SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*-?$")
RESERVED = {"index", "404", "collecties", "spiegels", "vrijhangende-spiegels", "extra-comfort", "wastafelbladen",
            "onderhoud", "kleuren", "brochures", "over-alke", "nieuws", "dealers", "contact", "privacy",
            "con", "nul", "aux", "prn"}
DEALER_HEAD = "/* Alke-dealers. e = e-mailadres, omgekeerd opgeslagen. */"

ROOT = SRC = SITE = CONTENT = IMAGES = DEALERS = DOCS = BACKUPS = None
TOKEN = secrets.token_urlsafe(24)
LOCK = threading.Lock()


class Refused(Exception):
    """Een fout die we in gewoon Nederlands aan de gebruiker tonen."""


def set_root(root):
    global ROOT, SRC, SITE, CONTENT, IMAGES, DEALERS, DOCS, BACKUPS
    ROOT = pathlib.Path(root).resolve()
    SRC, SITE = ROOT / "src", ROOT / "site"
    CONTENT, IMAGES = SRC / "content", SRC / "images.json"
    DEALERS = SITE / "assets" / "js" / "dealers.js"
    DOCS, BACKUPS = SITE / "assets" / "docs", ROOT / "backups"


# ---------------------------------------------------------------- bestanden
def rev(path):
    return hashlib.sha1(path.read_bytes()).hexdigest()[:12]


def write_bytes(path, data):
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_bytes(data)
    for attempt in range(20):  # OneDrive of een virusscanner kan het bestand even vasthouden
        try:
            os.replace(tmp, path)
            return
        except PermissionError:
            time.sleep(0.25)
    tmp.unlink(missing_ok=True)
    raise Refused(f"Kan {path.name} niet wegschrijven. Is het bestand ergens geopend?")


def to_json(data):
    return (json.dumps(data, ensure_ascii=False, indent=1) + "\n").encode("utf-8")


def content_names():
    return sorted(p.stem for p in CONTENT.glob("*.json"))


def load(name):
    return json.loads((CONTENT / f"{name}.json").read_text(encoding="utf-8"))


def backup(path, label):
    BACKUPS.mkdir(exist_ok=True)
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    (BACKUPS / f"{stamp}__{label}{path.suffix}").write_bytes(path.read_bytes())
    for old in sorted(BACKUPS.glob("*__*"))[:-300]:
        old.unlink(missing_ok=True)


def build():
    result = subprocess.run([sys.executable, "-X", "utf8", str(SRC / "build.py")], cwd=str(ROOT),
                            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=180)
    if result.returncode:
        lines = [x for x in (result.stderr or result.stdout).strip().splitlines() if x.strip()]
        raise Refused(lines[-1] if lines else "De website kon niet opgebouwd worden.")
    return result.stdout.strip()


# ---------------------------------------------------------------- dealers
def read_dealers():
    text = DEALERS.read_text(encoding="utf-8")
    items = []
    for line in text[text.index("window.DEALERS=[") :].splitlines()[1:]:
        line = line.strip().rstrip(",")
        if line.startswith("{"):
            d = json.loads(line)
            items.append({"n": d["n"], "s": d["s"], "p": d["p"], "c": d["c"], "l": d["l"], "t": d["t"],
                          "email": d["e"][::-1], "y": d["y"], "x": d["x"]})
    return items


def coordinate(value, limit, who):
    if value in (None, ""):
        return None
    try:
        number = float(str(value).replace(",", "."))
    except ValueError:
        raise Refused(f"Dealer '{who}': '{value}' is geen geldige coördinaat.")
    if not -limit <= number <= limit:
        raise Refused(f"Dealer '{who}': coördinaat {value} valt buiten het bereik.")
    return round(number, 5)


def write_dealers(items):
    if not isinstance(items, list) or not items:
        raise Refused("De dealerlijst is leeg; er is niets bewaard.")
    lines = []
    for d in items:
        text = {k: str(d.get(k) or "").strip() for k in ("n", "s", "p", "c", "l", "t", "email")}
        if not text["n"] or not text["c"]:
            raise Refused(f"Elke dealer heeft minstens een naam en gemeente nodig ('{text['n'] or text['c']}').")
        y = coordinate(d.get("y"), 90, text["n"])
        x = coordinate(d.get("x"), 180, text["n"])
        if y is None or x is None:
            y = x = None
        digits = re.sub(r"[^0-9+]", "", text["t"].replace("(0)", ""))
        out = {"n": text["n"], "s": text["s"], "p": text["p"], "c": text["c"], "l": text["l"] or "BE",
               "t": text["t"], "tl": digits, "e": text["email"][::-1], "y": y, "x": x}
        lines.append(json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + ",")
    write_bytes(DEALERS, "\n".join([DEALER_HEAD, "window.DEALERS=["] + lines + ["];", ""]).encode("utf-8"))


# ---------------------------------------------------------------- bewaren
def check_ids(items, key, what):
    seen = set()
    for item in items:
        value = item.get(key, "")
        if not SLUG.match(value):
            raise Refused(f"{what}: de webnaam '{value}' mag alleen kleine letters, cijfers en streepjes bevatten.")
        if value in seen:
            raise Refused(f"{what}: de webnaam '{value}' komt twee keer voor.")
        seen.add(value)
    return seen


def validate(name, data):
    old = load(name)
    if not isinstance(data, dict) or set(old) - set(data):
        raise Refused("De gegevens zijn onvolledig; er is niets bewaard. Herlaad de pagina en probeer opnieuw.")
    if name in ("models", "mirrors"):
        models = data if name == "models" else load("models")
        mirrors = data if name == "mirrors" else load("mirrors")
        pages = check_ids(models["items"] + mirrors["cabinets"], "slug", "Modellen en spiegelkasten")
        clash = sorted(p for p in pages if p in RESERVED or p.startswith("collectie-"))
        if clash:
            raise Refused(f"De naam '{clash[0]}' is al in gebruik voor een andere pagina. Kies een andere.")
    if name == "mirrors":
        check_ids(data["free"]["items"], "id", "Vrijhangende spiegels")
    if name == "collections":
        check_ids(data["items"], "slug", "Collecties")
    if name == "news":
        check_ids(data["items"], "id", "Nieuwsberichten")
        for item in data["items"]:
            try:
                datetime.date.fromisoformat(item["date"])
            except ValueError:
                raise Refused(f"Nieuwsbericht '{item['title']}' heeft geen geldige datum.")
    if name == "comfort":
        check_ids(data["sizes"], "id", "Afmetingen")
    if name == "tops":
        check_ids(data["materials"], "key", "Materialen")
    if name == "about" and not data["blocks"]:
        raise Refused("Over Alke heeft minstens één tekstblok nodig.")


def save(name, data, expected=None):
    """Bewaart één onderdeel, bouwt de site en zet alles terug als dat mislukt."""
    if name == "dealers":
        path = DEALERS
    elif name in content_names():
        path = CONTENT / f"{name}.json"
    else:
        raise Refused("Onbekend onderdeel.")
    if expected and rev(path) != expected:
        raise Refused("Dit onderdeel is intussen elders gewijzigd. Herlaad de pagina en pas het opnieuw aan.")
    before = path.read_bytes()
    if name == "dealers":
        backup(path, name)
        write_dealers(data)
        return rev(path)
    validate(name, data)
    new = to_json(data)
    if json.loads(before) == data:
        build()
        return rev(path)
    backup(path, name)
    write_bytes(path, new)
    try:
        build()
    except BaseException:
        write_bytes(path, before)
        try:
            build()
        except Refused:
            pass
        raise
    return rev(path)


def backups():
    found = []
    for p in sorted(BACKUPS.glob("*__*"), reverse=True) if BACKUPS.exists() else []:
        stamp, label = p.stem.split("__", 1)
        try:
            when = datetime.datetime.strptime(stamp, "%Y%m%d-%H%M%S-%f")
        except ValueError:
            continue
        found.append({"file": p.name, "name": label, "time": when.strftime("%d/%m/%Y %H:%M:%S")})
    return found[:100]


def restore(filename):
    if filename not in {b["file"] for b in backups()}:
        raise Refused("Deze reservekopie bestaat niet.")
    path = BACKUPS / filename
    name = path.stem.split("__", 1)[1]
    if name == "dealers":
        text = path.read_text(encoding="utf-8")
        backup(DEALERS, name)
        write_bytes(DEALERS, text.encode("utf-8"))
    else:
        save(name, json.loads(path.read_text(encoding="utf-8")))


# ---------------------------------------------------------------- uploads
def slugify(text, fallback="bestand"):
    text = unicodedata.normalize("NFKD", str(text)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")[:48].strip("-") or fallback


def decode_webp(value):
    data = base64.b64decode(value or "", validate=True)
    if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        raise Refused("De foto kon niet omgezet worden. Gebruik een JPG, PNG of WebP en probeer opnieuw.")
    return data


def upload_photo(req):
    images = json.loads(IMAGES.read_text(encoding="utf-8"))
    group = slugify(req.get("group"), "eigen")
    w, h = int(req.get("w", 0)), int(req.get("h", 0))
    if not (0 < w <= 6000 and 0 < h <= 6000):
        raise Refused("De afmetingen van de foto zijn ongeldig.")
    big = decode_webp(req.get("big"))
    small = decode_webp(req["small"]) if req.get("small") else None
    used = {e["f"] for entries in images.values() for e in entries}
    base = f"{group}-{slugify(req.get('name'), 'foto')}"
    if base.startswith(("kleur-", "logo", "favicon")):
        base = "foto-" + base
    ref, n = base, 1
    while ref in used or (SITE / "assets" / "img" / f"{ref}.webp").exists() or ref.endswith("-s"):
        n += 1
        ref = f"{base}-{n}"
    write_bytes(SITE / "assets" / "img" / f"{ref}.webp", big)
    entry = {"f": ref, "w": w, "h": h}
    if small:
        write_bytes(SITE / "assets" / "img" / f"{ref}-s.webp", small)
        entry["s"] = 800
    images.setdefault(group, []).append(entry)
    write_bytes(IMAGES, to_json(images))
    return {"ref": ref, "images": images}


def upload_swatch(req):
    data = decode_webp(req.get("data"))
    base = "kleur-" + slugify(req.get("code"), "nieuw")
    filename, n = f"{base}.webp", 1
    while (SITE / "assets" / "img" / filename).exists():
        n += 1
        filename = f"{base}-{n}.webp"
    write_bytes(SITE / "assets" / "img" / filename, data)
    return {"file": filename}


def documents():
    return sorted(f"assets/docs/{p.name}" for p in DOCS.glob("*.pdf")) if DOCS.exists() else []


def upload_doc(name, data):
    if data[:5] != b"%PDF-":
        raise Refused("Dit is geen PDF-bestand.")
    stem = re.sub(r"[^A-Za-z0-9_-]+", "-", pathlib.PurePath(name).stem).strip("-")[:80] or "document"
    DOCS.mkdir(parents=True, exist_ok=True)
    target, n = DOCS / f"{stem}.pdf", 1
    while target.exists():
        n += 1
        target = DOCS / f"{stem}-{n}.pdf"
    write_bytes(target, data)
    return {"path": f"assets/docs/{target.name}", "docs": documents()}


def everything():
    return {"token": TOKEN,
            "content": {n: load(n) for n in content_names()},
            "revs": {**{n: rev(CONTENT / f"{n}.json") for n in content_names()}, "dealers": rev(DEALERS)},
            "dealers": read_dealers(),
            "images": json.loads(IMAGES.read_text(encoding="utf-8")),
            "docs": documents()}


def export_zip():
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(SITE.rglob("*")):
            if p.is_file() and p.suffix != ".tmp":
                z.write(p, p.relative_to(SITE).as_posix())
    return buffer.getvalue()


# ---------------------------------------------------------------- webserver
class Handler(BaseHTTPRequestHandler):
    server_version = "AlkeBeheer"

    def log_message(self, *args):
        pass

    def local_host(self):
        port = self.server.server_address[1]
        return self.headers.get("Host", "") in (f"127.0.0.1:{port}", f"localhost:{port}")

    def reply(self, status, body, kind="application/json; charset=utf-8", extra=()):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        for key, value in extra:
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not self.local_host():
            return self.reply(403, {"error": "Niet toegestaan."})
        path = unquote(urlsplit(self.path).path)
        try:
            if path in UI_FILES:
                file = ADMIN / UI_FILES[path]
                return self.reply(200, file.read_bytes(), TYPES[file.suffix])
            if path == "/api/data":
                with LOCK:
                    return self.reply(200, everything())
            if path == "/api/backups":
                return self.reply(200, backups())
            if path == "/api/export":
                name = f"alke-website-{datetime.date.today().isoformat()}.zip"
                with LOCK:
                    data = export_zip()
                return self.reply(200, data, "application/zip",
                                  [("Content-Disposition", f'attachment; filename="{name}"')])
            if path == "/site":
                return self.reply(302, b"", "text/plain", [("Location", "/site/")])
            if path.startswith("/site/"):
                file = (SITE / (path[6:] or "index.html")).resolve()
                if file.is_relative_to(SITE) and file.is_file():
                    return self.reply(200, file.read_bytes(), TYPES.get(file.suffix.lower(), "application/octet-stream"))
            return self.reply(404, {"error": "Niet gevonden."})
        except ConnectionError:
            pass
        except Exception as e:  # toon de oorzaak in plaats van een lege pagina
            self.reply(500, {"error": f"{type(e).__name__}: {e}"})

    def do_POST(self):
        port = self.server.server_address[1]
        origin = self.headers.get("Origin")
        if (not self.local_host() or (origin and origin not in (f"http://127.0.0.1:{port}", f"http://localhost:{port}"))
                or not secrets.compare_digest(self.headers.get("X-Admin-Token", "").encode(), TOKEN.encode())):
            return self.reply(403, {"error": "De sessie is verlopen. Herlaad de pagina."})
        url = urlsplit(self.path)
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_BODY:
                raise Refused("Het bestand is te groot (maximaal 80 MB).")
            body = self.rfile.read(length)
            with LOCK:
                if url.path == "/api/doc":
                    result = upload_doc(parse_qs(url.query).get("name", ["document.pdf"])[0], body)
                else:
                    req = json.loads(body.decode("utf-8"))
                    if url.path == "/api/save":
                        result = {"rev": save(req["name"], req["data"], req.get("rev"))}
                    elif url.path == "/api/restore":
                        restore(req["file"])
                        result = {"ok": True}
                    elif url.path == "/api/photo":
                        result = upload_photo(req)
                    elif url.path == "/api/swatch":
                        result = upload_swatch(req)
                    else:
                        return self.reply(404, {"error": "Niet gevonden."})
            return self.reply(200, result)
        except Refused as e:
            return self.reply(400, {"error": str(e)})
        except ConnectionError:
            pass
        except Exception as e:
            return self.reply(500, {"error": f"{type(e).__name__}: {e}"})


class Server(ThreadingHTTPServer):
    allow_reuse_address = False  # op Windows zouden anders twee servers dezelfde poort delen
    daemon_threads = True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--no-browser", action="store_true")
    parser.add_argument("--root", default=str(ADMIN.parent))
    args = parser.parse_args()
    set_root(args.root)
    for port in range(args.port, args.port + 10):
        try:
            server = Server(("127.0.0.1", port), Handler)
            break
        except OSError:
            continue
    else:
        sys.exit("Geen vrije poort gevonden. Sluit een ander beheervenster en probeer opnieuw.")
    address = f"http://127.0.0.1:{server.server_address[1]}/"
    print("Beheerpaneel van Alke draait op", address)
    print("Laat dit venster open staan. Sluit het om het beheer te stoppen.", flush=True)
    if not args.no_browser:
        threading.Timer(0.5, webbrowser.open, [address]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
