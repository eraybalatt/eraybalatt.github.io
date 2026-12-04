#!/usr/bin/env python3
"""Europe FAQ pages: _eu-faq/{en,de,fr,it,es}.json -> HTML. Run: python3 _eu-faq/build.py"""
import json, html, re
from pathlib import Path
R = Path(__file__).resolve().parent.parent
PAGES = {"en": "ai-video-production-europe/", "de": "de/faq/", "fr": "fr/faq/", "it": "it/faq/", "es": "es/faq/"}
LOC = {"en": "en_GB", "de": "de_DE", "fr": "fr_FR", "it": "it_IT", "es": "es_ES"}
tpl = (R / "faq/index.html").read_text(encoding="utf-8")
style = tpl[tpl.index("<style>"):tpl.index("</head>")]
csp = re.search(r'<meta http-equiv="Content-Security-Policy"[^>]*>', tpl).group(0)
fonts = "\n".join(re.findall(r'<link rel="(?:preload|stylesheet)" href="/fonts/[^>]*>', tpl))
beacon = re.search(r"<script defer src='https://static\.cloudflareinsights\.com.*?</script>", tpl).group(0)
e = lambda s: html.escape(s, quote=True)
U = lambda l: "https://eraybalat.com/" + PAGES[l]
for lang, path in PAGES.items():
    d = json.loads((R / f"_eu-faq/{lang}.json").read_text(encoding="utf-8"))
    alts = "\n".join(f'<link rel="alternate" hreflang="{l}" href="{U(l)}" />' for l in PAGES) + f'\n<link rel="alternate" hreflang="x-default" href="{U("en")}" />'
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "@id": U(lang) + "#faq", "inLanguage": lang, "url": U(lang),
          "name": d["h1"], "author": {"@id": "https://eraybalat.com/#eray"}, "about": {"@id": "https://eraybalat.com/#studio"},
          "isPartOf": {"@id": "https://eraybalat.com/#website"},
          "mainEntity": [{"@type": "Question", "name": x["q"], "acceptedAnswer": {"@type": "Answer", "text": " ".join(x["a"])}} for x in d["qa"]]}
    svc = {"@context": "https://schema.org", "@type": "Service", "@id": U(lang) + "#service", "name": d["h1"], "serviceType": "AI video production",
           "provider": [{"@id": "https://eraybalat.com/#eray"}, {"@id": "https://eraybalat.com/#studio"}], "url": U(lang),
           "areaServed": [{"@type": "Place", "name": "Europe"}] + [{"@type": "Country", "name": c} for c in
                          ["Germany", "France", "Italy", "Spain", "Netherlands", "Austria", "Switzerland", "United Kingdom", "Türkiye", "United States"]]}
    langs = "".join(f'<a href="{U(l)}"' + (' class="on" aria-current="page"' if l == lang else "") + f' hreflang="{l}" lang="{l}">{l.upper()}</a>' for l in PAGES)
    qa = "\n".join(("<details open>" if i == 0 else "<details>") + f"\n<summary>{e(x['q'])}</summary>\n<div class=\"answer\">\n" +
                   "\n".join(f"<p>{e(p)}</p>" for p in x["a"]) + "\n</div>\n</details>" for i, x in enumerate(d["qa"]))
    fl = d["footer_links"]
    out = f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="UTF-8" />
{csp}
<meta name="referrer" content="strict-origin-when-cross-origin" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<link rel="canonical" href="{U(lang)}" />
{alts}
<title>{e(d['title'])}</title>
<meta name="description" content="{e(d['description'])}" />
<meta name="theme-color" content="#2d4968" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Eray Balat" />
<meta property="og:title" content="{e(d['h1'])}" />
<meta property="og:description" content="{e(d['description'])}" />
<meta property="og:url" content="{U(lang)}" />
<meta property="og:image" content="https://eraybalat.com/og-card-cini.jpg" />
<meta property="og:locale" content="{LOC[lang]}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:creator" content="@documenteray" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=4" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=4" />
{fonts}
<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False)}
</script>
<script type="application/ld+json">
{json.dumps(svc, ensure_ascii=False)}
</script>
{style}<style>@media(max-width:600px){{.topbar{{padding:12px 12px;gap:8px}}.topbar>a{{white-space:nowrap;font-size:.78rem}}.tb-langs{{gap:2px}}.tb-langs a{{padding:5px 7px;font-size:.68rem}}}}</style>
</head>
<body>
<nav class="topbar" aria-label="Site">
  <a href="/">← eraybalat.com</a>
  <div class="tb-langs">{langs}</div>
</nav>
<main class="wrap">
  <p class="eyebrow">{e(d['eyebrow'])}</p>
  <h1>{e(d['h1'])}</h1>
  <p class="lede">{e(d['lede'])}</p>
  <hr />
{qa}
  <section class="cta">
    <h2>{e(d['cta_h'])}</h2>
    <p>{e(d['cta_p'])}</p>
    <a href="mailto:eray@eraybalat.com">eray@eraybalat.com</a>
  </section>
  <footer>
    <p>{e(d['footer_line'])}<br /><a href="/">{e(fl['portfolio'])}</a> · <a href="/hire/">{e(fl['services'])}</a> · <a href="/documentary/">{e(fl['documentary'])}</a> · <a href="/faq/">{e(fl['faq_en'])}</a></p>
  </footer>
</main>
{beacon}
</body>
</html>
"""
    p = R / path / "index.html"; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(out, encoding="utf-8")
    print("wrote", path)
