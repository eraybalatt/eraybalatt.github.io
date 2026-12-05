#!/usr/bin/env python3
"""Europe FAQ pages: _eu-faq/{en,de,fr,it,es}.json -> HTML. Run: python3 _eu-faq/build.py"""
import json, html, re
from pathlib import Path
R = Path(__file__).resolve().parent.parent
PAGES = {"en": "ai-video-production-europe/", "de": "de/faq/", "fr": "fr/faq/", "it": "it/faq/", "es": "es/faq/"}
LOC = {"en": "en_GB", "de": "de_DE", "fr": "fr_FR", "it": "it_IT", "es": "es_ES"}
HOME = {"en": "/", "de": "/de/", "fr": "/fr/", "it": "/it/", "es": "/es/"}
FORM = {
    "en": {"need": "What do you need?", "t": ["Brand film", "UGC / social ad", "Fashion / product", "Documentary", "Other"],
           "when": "Timeline (optional)", "w": ["1–2 weeks", "This month", "Flexible"],
           "el": "Your email", "ep": "name@company.com", "ml": "Your brief & deadline", "mp": "Formats, languages, rough length, deadline",
           "btn": "Get my quote →", "note": "Free, no obligation. Fixed quote within 24 hours (GMT+3, EU overlap).",
           "alt": "Prefer email?", "copy": "Copy", "copy_aria": "Copy email address"},
    "de": {"need": "Was planen Sie?", "t": ["Markenfilm", "UGC / Social Ad", "Mode- / Produktfilm", "Dokumentarfilm", "Sonstiges"],
           "when": "Zeitrahmen (optional)", "w": ["1–2 Wochen", "Diesen Monat", "Flexibel"],
           "el": "Ihre E-Mail", "ep": "name@firma.de", "ml": "Kurzes Briefing & Deadline", "mp": "Formate, Sprachversionen, Länge, Deadline",
           "btn": "Festpreis anfragen →", "note": "Kostenlos und unverbindlich. Festpreis innerhalb von 24 Stunden.",
           "alt": "Lieber per E-Mail?", "copy": "Kopieren", "copy_aria": "E-Mail-Adresse kopieren"},
    "fr": {"need": "De quoi avez-vous besoin ?", "t": ["Film de marque", "Pub UGC / social", "Film mode / produit", "Documentaire", "Autre"],
           "when": "Délai souhaité (facultatif)", "w": ["1–2 semaines", "Ce mois-ci", "Flexible"],
           "el": "Votre e-mail", "ep": "nom@entreprise.fr", "ml": "Votre brief et délai", "mp": "Formats, langues, durée estimée, échéance",
           "btn": "Recevoir mon devis →", "note": "Gratuit, sans engagement. Devis fixe sous 24 heures.",
           "alt": "Vous préférez l’e-mail ?", "copy": "Copier", "copy_aria": "Copier l’adresse e-mail"},
    "it": {"need": "Di cosa hai bisogno?", "t": ["Film di brand", "Ads UGC / social", "Film moda / prodotto", "Documentario", "Altro"],
           "when": "Tempistiche (facoltativo)", "w": ["1–2 settimane", "Questo mese", "Flessibile"],
           "el": "La tua email", "ep": "nome@azienda.it", "ml": "Il tuo brief e la scadenza", "mp": "Formati, versioni linguistiche, durata, scadenza",
           "btn": "Richiedi preventivo →", "note": "Gratuito, senza impegno. Preventivo fisso entro 24 ore.",
           "alt": "Preferisci l’email?", "copy": "Copia", "copy_aria": "Copia indirizzo email"},
    "es": {"need": "¿Qué necesitas?", "t": ["Film de marca", "Anuncios UGC / social", "Moda / producto", "Documental", "Otro"],
           "when": "Plazo (opcional)", "w": ["1–2 semanas", "Este mes", "Flexible"],
           "el": "Tu correo", "ep": "nombre@empresa.es", "ml": "Tu brief y fecha límite", "mp": "Formatos, idiomas, duración estimada, entrega",
           "btn": "Pedir presupuesto →", "note": "Gratis y sin compromiso. Presupuesto fijo en 24 horas.",
           "alt": "¿Prefieres correo?", "copy": "Copiar", "copy_aria": "Copiar correo electrónico"},
}
VALS_T = ["Brand or product film", "UGC / social ad", "Fashion / product film", "Documentary", "Something else"]
VALS_W = ["Urgent (1-2 weeks)", "This month", "Flexible"]

tpl = (R / "faq/index.html").read_text(encoding="utf-8")
style = tpl[tpl.index("<style>"):tpl.index("</head>")]
csp = re.search(r'<meta http-equiv="Content-Security-Policy"[^>]*>', tpl).group(0)
fonts = "\n".join(re.findall(r'<link rel="(?:preload|stylesheet)" href="/fonts/[^>]*>', tpl))
beacon = re.search(r"<script defer src='https://static\.cloudflareinsights\.com.*?</script>", tpl).group(0)
e = lambda s: html.escape(s, quote=True)
U = lambda l: "https://eraybalat.com/" + PAGES[l]
for lang, path in PAGES.items():
    d = json.loads((R / f"_eu-faq/{lang}.json").read_text(encoding="utf-8"))
    f = FORM[lang]
    alts = "\n".join(f'<link rel="alternate" hreflang="{l}" href="{U(l)}" />' for l in PAGES) + f'\n<link rel="alternate" hreflang="x-default" href="{U("en")}" />'
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "@id": U(lang) + "#faq", "inLanguage": lang, "url": U(lang),
          "name": d["h1"], "author": {"@id": "https://eraybalat.com/#eray"}, "about": {"@id": "https://eraybalat.com/#studio"},
          "isPartOf": {"@id": "https://eraybalat.com/#website"},
          "mainEntity": [{"@type": "Question", "name": x["q"], "acceptedAnswer": {"@type": "Answer", "text": " ".join(x["a"])}} for x in d["qa"]]}
    svc = {"@context": "https://schema.org", "@type": "Service", "@id": U(lang) + "#service", "name": d["h1"], "serviceType": "AI video production",
           "provider": [{"@id": "https://eraybalat.com/#eray"}, {"@id": "https://eraybalat.com/#studio"}], "url": U(lang),
           "areaServed": [{"@type": "Place", "name": "Europe"}] + [{"@type": "Country", "name": c} for c in
                          ["Germany", "France", "Italy", "Spain", "Netherlands", "Austria", "Switzerland", "United Kingdom", "Türkiye", "United States"]]}
    bc = {"@context": "https://schema.org", "@type": "BreadcrumbList",
          "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Eray Balat", "item": "https://eraybalat.com" + HOME[lang]},
                              {"@type": "ListItem", "position": 2, "name": d["h1"], "item": U(lang)}]}
    langs = "".join(f'<a href="{U(l)}"' + (' class="on" aria-current="page"' if l == lang else "") + f' hreflang="{l}" lang="{l}">{l.upper()}</a>' for l in PAGES)
    qa = "\n".join(("<details open>" if i == 0 else "<details>") + f"\n<summary>{e(x['q'])}</summary>\n<div class=\"answer\">\n" +
                   "\n".join(f"<p>{e(p)}</p>" for p in x["a"]) + "\n</div>\n</details>" for i, x in enumerate(d["qa"]))
    chips_t = "".join(f'<label class="chip"><input type="radio" name="project_type" value="{VALS_T[i]}" /><span>{e(lbl)}</span></label>' for i, lbl in enumerate(f["t"]))
    chips_w = "".join(f'<label class="chip"><input type="radio" name="timeline" value="{VALS_W[i]}" /><span>{e(lbl)}</span></label>' for i, lbl in enumerate(f["w"]))
    fl = d["footer_links"]
    doc_href = "/documentary/" if lang == "en" else f"/documentary/?lang={lang}"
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
<script type="application/ld+json">
{json.dumps(bc, ensure_ascii=False)}
</script>
{style}<style>@media(max-width:600px){{.topbar{{padding:12px 12px;gap:8px}}.topbar>a{{white-space:nowrap;font-size:.78rem}}.tb-langs{{gap:2px}}.tb-langs a{{padding:5px 7px;font-size:.68rem}}}}</style>
</head>
<body>
<nav class="topbar" aria-label="Site">
  <a href="{HOME[lang]}">← eraybalat.com</a>
  <div class="tb-langs">{langs}</div>
</nav>
<main class="wrap">
  <p class="eyebrow">{e(d['eyebrow'])}</p>
  <h1>{e(d['h1'])}</h1>
  <p class="lede">{e(d['lede'])}</p>
  <hr />
{qa}
  <section class="cta" id="brief">
    <h2>{e(d['cta_h'])}</h2>
    <p>{e(d['cta_p'])}</p>
    <form class="qform" id="brief-form" method="post" action="https://api.web3forms.com/submit" autocomplete="on">
      <input type="hidden" name="access_key" value="b77ff153-998f-4550-aaff-2e1c474df49d" />
      <input type="hidden" name="subject" value="New project inquiry — eraybalat.com [{lang} · /{path}]" />
      <input type="checkbox" name="botcheck" style="display:none" tabindex="-1" autocomplete="off" aria-hidden="true" />
      <fieldset><legend>{e(f['need'])}</legend>{chips_t}</fieldset>
      <fieldset><legend>{e(f['when'])}</legend>{chips_w}</fieldset>
      <div><label class="ql" for="qf-email">{e(f['el'])}</label><input id="qf-email" type="email" name="email" autocomplete="email" placeholder="{e(f['ep'])}" required /></div>
      <div><label class="ql" for="qf-msg">{e(f['ml'])}</label><textarea id="qf-msg" name="message" rows="4" placeholder="{e(f['mp'])}" required></textarea></div>
      <button type="submit" class="form-send">{e(f['btn'])}</button>
      <p class="ct-note">{e(f['note'])}</p>
      <p class="form-status" aria-live="polite"></p>
    </form>
    <p class="qform-alt">{e(f['alt'])} <a href="mailto:eray@eraybalat.com">eray@eraybalat.com</a><button type="button" class="copy-email" data-copy="eray@eraybalat.com" aria-label="{e(f['copy_aria'])}">{e(f['copy'])}</button> · <a href="/privacy/">Privacy</a></p>
  </section>
  <footer>
    <p>{e(d['footer_line'])}<br /><a href="{HOME[lang]}">{e(fl['portfolio'])}</a> · <a href="/hire/">{e(fl['services'])}</a> · <a href="{doc_href}">{e(fl['documentary'])}</a> · <a href="/faq/">{e(fl['faq_en'])}</a></p>
  </footer>
</main>
{beacon}
<script src="/assets/quote-form.js" defer></script>
</body>
</html>
"""
    p = R / path / "index.html"; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(out, encoding="utf-8")
    print("wrote", path)
