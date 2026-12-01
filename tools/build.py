#!/usr/bin/env python3
"""ETIESF-2027 site generator.

Every page = src/template.html (shared head, header, menu, footer, scripts)
           + src/pages/<page>.html (that page's own content and settings).

Edit the shared parts ONCE in src/template.html, or a page's content in src/pages/, then run:

    python3 tools/build.py

from the website folder. It rewrites the .html pages, sitemap.xml and robots.txt in the website folder.
Settings below (SITE_URL, NAV) apply to every page.
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---- Site-wide settings -------------------------------------------------------------------
# Public address of the website, e.g. "https://etiesf2027.skitm.in" (no trailing slash).
# When set, pages get canonical links and social-share previews, and sitemap.xml / robots.txt use it.
# If the site lives in a sub-folder (https://www.skitm.in/etiesf2027), include the folder: the 404 page uses it.
SITE_URL = ""

NAV = [("index.html", "Home"), ("about.html", "About"), ("call-for-papers.html", "Call for Papers"),
       ("program.html", "Dates &amp; Program"), ("speakers.html", "Speakers"), ("registration.html", "Registration"),
       ("venue.html", "Venue &amp; Sponsors"), ("faq.html", "FAQ"), ("contact.html", "Contact")]
SITEMAP_EXCLUDE = {"404.html"}
# --------------------------------------------------------------------------------------------

def nav(current):
    return "".join('<li><a class="navlink" href="%s"%s>%s</a></li>' % (h, ' aria-current="page"' if h == current else "", label) for h, label in NAV)

def seo(fname, meta):
    if not SITE_URL: return ""
    path = "" if fname == "index.html" else fname
    url = SITE_URL.rstrip("/") + "/" + path
    tags = ['<link rel="canonical" href="%s">' % url, '<meta property="og:url" content="%s">' % url,
            '<meta property="og:image" content="%s/assets/img/og-image.jpg">' % SITE_URL.rstrip("/"),
            '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
            '<meta name="twitter:image" content="%s/assets/img/og-image.jpg">' % SITE_URL.rstrip("/")]
    if fname in SITEMAP_EXCLUDE: tags = ['<meta name="robots" content="noindex">']
    return "\n".join(tags) + "\n"

def build(verbose=True):
    tpl = open(os.path.join(ROOT, "src", "template.html"), encoding="utf-8").read()
    pages = sorted(f for f in os.listdir(os.path.join(ROOT, "src", "pages")) if f.endswith(".html"))
    for f in pages:
        raw = open(os.path.join(ROOT, "src", "pages", f), encoding="utf-8").read()
        m = re.match(r"<!--PAGE (.*?) PAGE-->\n", raw, re.S)
        meta, main = json.loads(m.group(1)), raw[m.end():]
        out = tpl
        head_end_extra = meta.get("head_end_extra", "")
        if SITE_URL and meta.get("jsonld_image", True):
            head_end_extra = head_end_extra.replace('"startDate"', '"image": "%s/assets/img/og-image.jpg",\n "url": "%s/",\n "startDate"' % (SITE_URL.rstrip("/"), SITE_URL.rstrip("/")), 1)
        rep = {"{{title}}": meta["title"], "{{description}}": meta["description"], "{{nav}}": nav(f),
               "{{head_before_css}}": meta.get("head_before_css", ""), "{{head_end_extra}}": seo(f, meta) + head_end_extra,
               "{{scripts_extra}}": meta.get("scripts_extra", ""), "{{main}}": main}
        for k, v in rep.items(): out = out.replace(k, v)
        if meta.get("base"):  # 404 page: served at any address, so its links must point at the site root
            out = out.replace('<meta charset="utf-8">\n', '<meta charset="utf-8">\n<base href="%s/">\n' % (SITE_URL.rstrip("/") if SITE_URL else ""), 1)
        open(os.path.join(ROOT, f), "w", encoding="utf-8").write(out)
        if verbose: print("built", f)
    base = SITE_URL.rstrip("/") if SITE_URL else "https://YOUR-DOMAIN"
    urls = [p for p in pages if p not in SITEMAP_EXCLUDE]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>']
    if not SITE_URL: sm.append("<!-- Set SITE_URL in tools/build.py and re-run it to fill in the real address. -->")
    sm.append('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    sm += ["  <url><loc>%s/%s</loc></url>" % (base, "" if p == "index.html" else p) for p in urls]
    sm.append("</urlset>")
    open(os.path.join(ROOT, "sitemap.xml"), "w").write("\n".join(sm) + "\n")
    open(os.path.join(ROOT, "robots.txt"), "w").write("User-agent: *\nAllow: /\nDisallow: /src/\nDisallow: /tools/\n\nSitemap: %s/sitemap.xml\n" % base)
    if verbose: print("sitemap.xml and robots.txt written for", base)

if __name__ == "__main__":
    build()
