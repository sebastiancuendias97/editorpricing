#!/usr/bin/env python3
"""Generates the static site in dist/ from config.json + i18n/*.json.
Each language lives at /<lang>/..., every page links its translations with hreflang,
and the sitemap, robots.txt, ads.txt and 404 page are written automatically."""
import json, shutil, hashlib
from pathlib import Path
from html import escape

ROOT = Path(__file__).parent
DIST = ROOT / "dist"
cfg = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
langs = {l: json.loads((ROOT / "i18n" / f"{l}.json").read_text(encoding="utf-8")) for l in cfg["languages"]}
BASE = f"https://{cfg['domain']}"
NAV = ["home", "about", "contact"]
FOOT = ["privacy", "terms", "about", "contact"]


def url(lang, key):
    slug = langs[lang]["pages"][key]["slug"]
    return f"/{lang}/" + (f"{slug}/" if slug else "")


def fill(text, lang):
    for k, v in {"site": cfg["site_name"], "author": cfg["author"], "role": cfg[f"author_role_{lang}"],
                 "email": cfg["contact_email"], "updated": cfg["updated"]}.items():
        text = text.replace("{" + k + "}", v)
    return text


def alternates(key):
    tags = [f'<link rel="alternate" hreflang="{l}" href="{BASE}{url(l, key)}">' for l in langs]
    tags.append(f'<link rel="alternate" hreflang="x-default" href="{BASE}{url(cfg["default_language"], key)}">')
    return "\n".join(tags)


def adsense_head():
    pub = cfg["adsense_pub_id"]
    if not pub:
        return ""
    return (f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={pub}" '
            'crossorigin="anonymous"></script>')


def page(lang, key):
    t = langs[lang]
    p = t["pages"][key]
    nav = "".join(f'<a href="{url(lang, k)}">{escape(t["nav_" + k])}</a>' for k in NAV[1:])
    opts = "".join(f'<option value="{url(l, key)}"{" selected" if l == lang else ""}>{escape(langs[l]["lang_name"])}</option>'
                   for l in langs)
    other = (f'<select class="lang" aria-label="{t["ui"]["lang"]}" onchange="location.href=this.value">{opts}</select>'
             f'<button class="theme" type="button" aria-label="{t["ui"]["theme"]}" onclick="toggleTheme()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/></svg></button>')
    faq_ld = ""
    if key == "home" and t.get("faq"):
        import re as _re
        faq_ld = '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "FAQPage",
            "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": _re.sub("<[^>]+>", "", a)}}
                           for q, a in t["faq"]]}, ensure_ascii=False) + '</script>'
    ad = f'<div class="ad-slot" data-label="{t["ui"]["ad"]}"></div>'
    aside = f'<aside class="side"><div class="sticky">{ad}</div></aside>' if key == "home" and cfg.get("ads") else ""
    foot = "".join(f'<a href="{url(lang, k)}">{escape(t["nav_" + k])}</a>' for k in FOOT)
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(fill(p['title'], lang))}</title>
<meta name="description" content="{escape(fill(p['description'], lang))}">
<link rel="canonical" href="{BASE}{url(lang, key)}">
{alternates(key)}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@600;700&display=swap">
<link rel="stylesheet" href="/style.css?v={VER}">
{adsense_head()}
{faq_ld}
<script>try{{var th=localStorage.getItem('theme');if(th)document.documentElement.dataset.theme=th}}catch(e){{}}
function toggleTheme(){{var d=document.documentElement,c=d.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'),n=c==='dark'?'light':'dark';d.dataset.theme=n;try{{localStorage.setItem('theme',n)}}catch(e){{}}}}</script>
</head>
<body>
<header><a class="brand" href="{url(lang, 'home')}">{escape(cfg['site_name'])}</a><nav>{nav}{other}</nav></header>
<div class="wrap{' has-side' if aside else ''}"><main>
{tool_html(lang, fill(p['body'], lang)).replace('<div class="ad-slot ad-inline"></div>', f'<div class="ad-slot ad-inline" data-label="{t["ui"]["ad"]}"></div>' if cfg.get("ads") else "")}
</main>{aside}</div>
<footer><nav>{foot}</nav><p>© {cfg['updated'][:4]} {escape(cfg['site_name'])} · {escape(t['footer_note'])}</p></footer>
</body>
</html>
"""


VER = hashlib.md5((ROOT / "static" / "style.css").read_bytes() + (ROOT / "static" / "cotizador.js").read_bytes()).hexdigest()[:8]
PRICES = json.loads((ROOT / "data" / "prices.json").read_text(encoding="utf-8"))


def tool_html(lang, body):
    """Injects the calculator data + script where the page has <div id="tool">."""
    if '<div id="tool"></div>' not in body:
        return body
    data = json.dumps(PRICES, ensure_ascii=False, separators=(",", ":"))
    txt = json.dumps(langs[lang]["calc"], ensure_ascii=False, separators=(",", ":"))
    return body.replace('<div id="tool"></div>', '<div id="tool"><noscript>JavaScript</noscript></div>'
                        f'<script>window.PRICES={data};window.TXT={txt};</script><script src="/cotizador.js?v={VER}" defer></script>')


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def build():
    if DIST.exists():
        shutil.rmtree(DIST)
    keys = list(langs[cfg["default_language"]]["pages"])
    for lang in langs:
        for key in keys:
            write(DIST / url(lang, key).strip("/") / "index.html", page(lang, key))
    # Root: language chooser (no forced redirect, so search engines see every version)
    links = "".join(f'<li><a href="{url(l, "home")}" hreflang="{l}">{escape(langs[l]["lang_name"])}</a></li>' for l in langs)
    write(DIST / "index.html", f"""<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(cfg['site_name'])}</title>
<link rel="canonical" href="{BASE}/">{alternates('home')}<link rel="stylesheet" href="/style.css?v={VER}"></head>
<body><main><h1>{escape(cfg['site_name'])}</h1><ul>{links}</ul></main>
<script>var l=(navigator.language||'').slice(0,2);var ok={json.dumps(list(langs))};
if(ok.indexOf(l)>-1&&!sessionStorage.getItem('stay'))location.replace('/'+l+'/');</script></body></html>""")
    write(DIST / "404.html", f'<!doctype html><meta charset="utf-8"><title>404</title><link rel="stylesheet" href="/style.css?v={VER}">'
          f'<main><h1>404</h1><p><a href="/">{escape(cfg["site_name"])}</a></p></main>')
    # Sitemap with hreflang alternates
    entries = []
    for lang in langs:
        for key in keys:
            alts = "".join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{BASE}{url(l, key)}"/>' for l in langs)
            entries.append(f"<url><loc>{BASE}{url(lang, key)}</loc><lastmod>{cfg['updated']}</lastmod>{alts}</url>")
    write(DIST / "sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
          'xmlns:xhtml="http://www.w3.org/1999/xhtml">' + "".join(entries) + "</urlset>")
    # robots.txt never blocks Mediapartners-Google (AdSense) or Bing
    write(DIST / "robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n")
    if cfg["adsense_pub_id"]:
        pub = cfg["adsense_pub_id"].replace("ca-", "")
        write(DIST / "ads.txt", f"google.com, {pub}, DIRECT, f08c47fec0942fa0\n")
    # Cloudflare Pages: cache static files, keep HTML fresh
    write(DIST / "_headers", "/style.css\n  Cache-Control: public, max-age=86400\n/cotizador.js\n  Cache-Control: public, max-age=86400\n/*\n  X-Content-Type-Options: nosniff\n")
    for f in ("style.css", "cotizador.js"):
        shutil.copy(ROOT / "static" / f, DIST / f)
    print(f"OK: {len(keys) * len(langs) + 2} pages in {DIST}")


if __name__ == "__main__":
    build()
