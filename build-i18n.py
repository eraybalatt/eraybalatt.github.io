#!/usr/bin/env python3
"""
eraybalat.com — statik dil sayfası üreteci.

Ana sayfadaki data-tr çevirilerini HTML'e gömerek /tr/
sayfalarını üretir. Sebep: AI tarayıcıları (GPTBot, ClaudeBot, CCBot) ve
Google'ın bir kısmı JavaScript çalıştırmaz; data-* içinde duran çeviri
onlara görünmez.

Kullanım:  python3 build-i18n.py
Kaynak dosya (index.html) her değiştiğinde yeniden çalıştırılmalı.
"""
import os, re, sys, json, hashlib
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.abspath(__file__))
BASE = "https://eraybalat.com"

# hangi kaynak -> hangi çıktı klasörü
JOBS = [
    {"src": "index.html", "langs": {
        "tr": {"dir": "tr",  "locale": "tr_TR"},
    }},
]

# 13 Eki 2026: ek diller. Çeviriler i18n/<dil>.json içinde, anahtar = data-tr taşıyan
# öğenin İngilizce içeriğinin sha1'inin ilk 10 hanesi (İngilizce değişirse o metin İngilizce kalır).
# Sayfalar AI destekli çeviridir; dil menüsünde bu yazıyor.
EXTRA = {
    "fr": {"locale": "fr_FR", "menu": "Menu"},
    "de": {"locale": "de_DE", "menu": "Menü"},
    "it": {"locale": "it_IT", "menu": "Menu"},
    "es": {"locale": "es_ES", "menu": "Menú"},
    "pt": {"locale": "pt_BR", "menu": "Menu"},
    "fi": {"locale": "fi_FI", "menu": "Valikko"},
    "zh": {"locale": "zh_CN", "menu": "菜单"},
    "ja": {"locale": "ja_JP", "menu": "メニュー"},
    "ko": {"locale": "ko_KR", "menu": "메뉴"},
    "ar": {"locale": "ar_AR", "menu": "القائمة", "rtl": True},
}
ALL_LANGS = ["en", "tr"] + list(EXTRA)

# dile göre yönlendirilecek linkler (ana sayfadaki setLang mantığının aynısı)
FAQ_HREF  = {"en": "/faq/", "tr": "/sss/"}
HIRE_HREF = {"en": "/hire/", "tr": "/yapay-zeka-reklam-filmi/"}
BLOG_HREF = {"en": "/blog/", "tr": "/yazilar/"}
FILES_HREF = {"en": "/files/", "tr": "/tr/files/"}
HOME_HREF = {"en": "/", "tr": "/tr/"}

REL_ATTRS = ["src", "poster", "href", "data-href", "data-poster", "data-src", "data-full", "data-image", "data-vid", "data-vid-poster"]

# 25 Eki 2026: vaka sayfalarının statik TR sürümleri (/tr/<dir>/). Türkçe metin bu sayfalarda
# sadece data-tr içinde duruyordu; JS çalıştırmayan tarayıcılar sayfayı İngilizce görüyordu.
# mode: sayfanın kendi setLang'i ne yapıyorsa o — "text" = textContent, "html" = innerHTML.
SUBPAGES = [
    {"src": "gevher-nesibe/index.html", "dir": "gevher-nesibe", "mode": "text",
     "t": "Gevher Nesibe, 1206 · Yapay zekâ prodüksiyonu · Eray Balat",
     "d": "Gevher Nesibe, 1206: Erciyes Üniversitesi Tıp Fakültesi tanıtım filmi için yapay zekâ prodüksiyonu. "
          "Kayseri'deki 800 yıllık şifahanenin storyboard'dan son kareye 12 adımlık süreci: 23 kameralı Blender maketi, "
          "hareket, Çini Turkuazı paleti. Eray Balat, Citrine Studio."},
    {"src": "flawless/index.html", "dir": "flawless", "mode": "html",
     "t": "FLAWLESS: Antwerp Elmas Soygunu · CITRINE · Eray Balat",
     "d": "FLAWLESS: 2003 Antwerp Elmas Soygunu'nu yeniden kuran 4K yapay zekâ belgeseli; soygunun lideri "
          "Leonardo Notarbartolo ile çevrim içi röportaj. Yönetmen: Eray Balat."},
    # 19 Kas 2026: Alphan İnşaat gayrimenkul reklamları vaka sayfası (kaynak: ALPHAN - Aydinlikevler 175/19_Portfolyo_Vaka_Calismasi)
    {"src": "aydinlikevler-175/index.html", "dir": "aydinlikevler-175", "mode": "text",
     "t": "Aydınlıkevler 175 · Gerçek çekim, 3D ve yapay zekâyla gayrimenkul reklamı · Eray Balat",
     "d": "Alphan İnşaat için Aydınlıkevler 175: henüz şantiye olan bir konut projesi için iki dikey reklam filmi. "
          "Saha çekimi, drone görüntüsüne eşlenen 3D model, bitmiş binalar için yapay zekâ ve sahnelere kare kare "
          "oturtulan gerçek ölçüde 3D tramvay. Citrine Studio."},
]
# alt sayfaların TR sürümüne giden bağlantılar (TR ana sayfa bunlara yönlenir)
SUB_TR_HREF = {f"/{p['dir']}/": f"/tr/{p['dir']}/" for p in SUBPAGES}
# 8 Kas 2026: Gevher Nesibe sayfasının Avrupa dilleri. Çeviriler i18n/gevher-nesibe/<dil>.json,
# anahtar = data-en / data-cap-en metninin (HTML entity'leri çözülmüş) sha1[:10]'u. Sayfa "text" modunda:
# çeviriler düz metin. Dil menüsündeki not: _ai_note.
SUB_LANGS = {
    "de": {"locale": "de_DE", "name": "Deutsch"},
    "fr": {"locale": "fr_FR", "name": "Français"},
    "it": {"locale": "it_IT", "name": "Italiano"},
    "es": {"locale": "es_ES", "name": "Español"},
    "nl": {"locale": "nl_NL", "name": "Nederlands"},
    "pt": {"locale": "pt_PT", "name": "Português"},
}
SUB_LANG_NAMES = {"en": "English", "tr": "Türkçe", **{k: v["name"] for k, v in SUB_LANGS.items()}}


def load_sub_tmap(dir_, lang):
    f = os.path.join(ROOT, "i18n", dir_, lang + ".json")
    return json.load(open(f, encoding="utf-8")) if os.path.exists(f) else None


def sub_url(dir_, lang):
    return f"{BASE}/{dir_}/" if lang == "en" else f"{BASE}/{lang}/{dir_}/"
SUB_TR_HREF["/privacy/"] = "/gizlilik/"
# 1 Ara 2026: /archive/ tek URL, dili JS ile değişir; TR ana sayfadan gelen Türkçe açılsın
SUB_TR_HREF["/archive/"] = "/archive/?lang=tr"
SUB_TR_HREF["/gevher-nesibe/#film"] = "/tr/gevher-nesibe/#film"
SUB_TR_HREF["/aydinlikevler-175/#films"] = "/tr/aydinlikevler-175/#films"
# 13 Ara 2026: 2026 özeti TR sayfası
SUB_TR_HREF["/2026/"] = "/tr/2026/"
JS_REL = re.compile(r"""(["'])(?!/|https?:|data:|#)([\w\-./]+\.(?:webp|jpe?g|png|mp4|svg|json))\1""")


def lang_meta(html_text):
    """index.html içindeki LANG_META sözlüğünden başlık/açıklama çeker."""
    out = {}
    for lang in ("en", "tr"):
        m = re.search(lang + r":\{t:'((?:[^'\\]|\\.)*)',d:'((?:[^'\\]|\\.)*)'", html_text)
        if m:
            out[lang] = {"t": m.group(1).replace("\\'", "'"),
                         "d": m.group(2).replace("\\'", "'")}
    return out


def absolutise(soup):
    """Göreli yolları köke sabitler — /tr/ bir seviye derinde olduğu için şart."""
    n = 0
    for el in soup.find_all(True):
        for attr in REL_ATTRS:
            v = el.get(attr)
            if not isinstance(v, str) or not v:
                continue
            if v.startswith(("http://", "https://", "//", "/", "#", "mailto:", "tel:", "data:", "javascript:")):
                continue
            el[attr] = "/" + v
            n += 1
    return n


def set_meta(soup, selector_attr, key, value):
    tag = soup.find("meta", {selector_attr: key})
    if tag:
        tag["content"] = value
        return True
    return False


def load_tmap(lang):
    f = os.path.join(ROOT, "i18n", lang + ".json")
    return json.load(open(f, encoding="utf-8")) if os.path.exists(f) else None


_ATTRS = json.load(open(os.path.join(ROOT, "i18n", "_attrs.json"), encoding="utf-8"))
_FORMT = json.load(open(os.path.join(ROOT, "i18n", "_form.json"), encoding="utf-8"))


def translate_attrs(soup, lang):
    """aria-label / alt / placeholder translations from i18n/_attrs.json (keyed by the English value)."""
    n = 0
    for attr in ("aria-label", "alt", "placeholder"):
        for el in soup.select(f"[{attr}]"):
            v = _ATTRS.get(el.get(attr, ""))
            if isinstance(v, dict) and v.get(lang):
                el[attr] = v[lang]
                n += 1
    # setLang() rewrites form placeholders from data-ph-<lang>, so give it the translated text
    for el in soup.select("#cform [data-ph-en]"):
        v = _ATTRS.get(el.get("data-ph-en", ""))
        if isinstance(v, dict) and v.get(lang) and not el.get(f"data-ph-{lang}"):
            el[f"data-ph-{lang}"] = v[lang]
    if cfg_dir_rtl.get(lang):
        for el in soup.select("#cform input[type=email], #cform textarea"):
            el["dir"] = "auto"
    return n


cfg_dir_rtl = {"ar": True}


OUT_ROOT = ROOT          # --check writes here (a temp dir) instead of the repo
MISSING = {}             # lang -> English texts with no translation


def sub_once(pattern, repl, text, what, flags=0):
    """re.sub that must match exactly once; a silent miss used to leave /tr/ in English (audit code-01)."""
    out, n = re.subn(pattern, repl, text, count=1, flags=flags)
    if n != 1:
        sys.exit(f"build-i18n: '{what}' did not match - index.html changed? Fix the pattern before publishing.")
    return out


def replace_once(text, old, new, what):
    if old not in text:
        sys.exit(f"build-i18n: '{what}' not found - index.html changed? Fix it before publishing.")
    return text.replace(old, new, 1)


def tkey(html):
    return hashlib.sha1(html.strip().encode()).hexdigest()[:10]


def build(src_rel, lang, cfg, meta_all, tmap=None):
    src_path = os.path.join(ROOT, src_rel)
    raw = open(src_path, encoding="utf-8").read()
    soup = BeautifulSoup(raw, "html.parser")

    # 1) dil kökü
    soup.html["lang"] = lang

    # 2) çevirileri göm
    swapped = 0
    if tmap is not None:
        if cfg.get("rtl"):
            soup.html["dir"] = "rtl"
        for el in soup.select("[data-tr]"):
            val = tmap.get(tkey(el.decode_contents()))
            if not val:
                if src_rel == "index.html":
                    MISSING.setdefault(lang, []).append(el.decode_contents().strip()[:80])
                continue
            frag = BeautifulSoup(val, "html.parser")
            el.clear()
            for child in list(frag.contents):
                el.append(child)
            swapped += 1
        meta_all = dict(meta_all)
        meta_all[lang] = {"t": tmap.get("_meta_t", ""), "d": tmap.get("_meta_d", "")}
        # globe shows the current language
        g = soup.select_one(".lang-globe")
        if g:
            g["class"] = g.get("class", []) + ["active"]
            g["aria-pressed"] = "true"
            code = g.select_one(".lg-code")
            if code:
                code.string = lang.upper()
        for b in soup.select(".lang-btn[data-lang]"):
            b["class"] = [c for c in b.get("class", []) if c != "active"]
            b["aria-pressed"] = "false"
    for el in soup.select(f"[data-{lang}]") if tmap is None else []:
        val = el.get(f"data-{lang}")
        if val is None:
            continue
        frag = BeautifulSoup(val, "html.parser")
        el.clear()
        for child in list(frag.contents):
            el.append(child)
        swapped += 1

    # 3) başlık + açıklama
    m = meta_all.get(lang, {})
    if m.get("t"):
        if soup.title:
            soup.title.string = m["t"]
        set_meta(soup, "property", "og:title", m["t"])
        set_meta(soup, "name", "twitter:title", m["t"])
    if m.get("d"):
        set_meta(soup, "name", "description", m["d"])
        set_meta(soup, "property", "og:description", m["d"])
        set_meta(soup, "name", "twitter:description", m["d"])
    set_meta(soup, "property", "og:locale", cfg["locale"])
    set_meta(soup, "property", "og:locale:alternate", "en_US")
    url = f"{BASE}/{cfg['dir']}/"
    set_meta(soup, "property", "og:url", url)

    # 4) canonical + hreflang (üç dil karşılıklı)
    for link in soup.find_all("link", rel=lambda r: r and ("canonical" in r or "alternate" in r)):
        if link.get("hreflang") or "canonical" in (link.get("rel") or []):
            link.decompose()
    head = soup.head
    can = soup.new_tag("link", rel="canonical", href=url)
    head.append(can)
    for hl, href in [("en", f"{BASE}/"), ("tr", f"{BASE}/tr/")] + [(l, f"{BASE}/{l}/") for l in EXTRA] + [("x-default", f"{BASE}/")]:
        t = soup.new_tag("link", rel="alternate", href=href)
        t["hreflang"] = hl
        head.append(t)

    # 5) göreli yollar
    fixed = absolutise(soup)

    # 6) dile bağlı linkler
    EU_HREF = {"de": "/de/faq/", "fr": "/fr/faq/", "it": "/it/faq/", "es": "/es/faq/"}
    for a in soup.select("a[data-faq]"):
        a["href"] = FAQ_HREF.get(lang, FAQ_HREF["en"])
    for a in soup.select("a[data-hire]"):
        a["href"] = HIRE_HREF.get(lang, HIRE_HREF["en"])
    for a in soup.select("a[data-blog]"):
        a["href"] = BLOG_HREF.get(lang, BLOG_HREF["en"])
    for a in soup.select("a[data-eu]"):
        a["href"] = EU_HREF.get(lang, "/ai-video-production-europe/")
    # Detective mode (/files/) has its own Turkish build at /tr/files/
    for a in soup.select('a[href="/files/"]'):
        a["href"] = FILES_HREF.get(lang, FILES_HREF["en"])
    if lang == "tr":
        for en_href, tr_href in SUB_TR_HREF.items():
            for a in soup.select(f'a[href="{en_href}"]'):
                a["href"] = tr_href
    elif lang in SUB_LANGS and load_sub_tmap("gevher-nesibe", lang) is not None:
        for en_href in ("/gevher-nesibe/", "/gevher-nesibe/#film"):
            for a in soup.select(f'a[href="{en_href}"]'):
                a["href"] = f"/{lang}" + en_href

    # 2 Ara 2026: /moons-candle/ has a static page in every site language (_moons-build/build_page.py)
    if lang != "en" and os.path.exists(os.path.join(ROOT, lang, "moons-candle", "index.html")):
        for a in soup.select('a[href^="/moons-candle/"]'):
            a["href"] = f"/{lang}" + a["href"]

    # 3 Ara 2026: /documentary/ reads ?lang= in every site language (setLang() keeps a[data-doc] in sync at runtime)
    if lang != "en":
        for a in soup.select('a[href="/documentary/"]'):
            a["href"] = f"/documentary/?lang={lang}"

    # 6b) attribute translations + (extra languages) the AI-translation note in the footer
    if src_rel == "index.html":
        translate_attrs(soup, lang)
        if tmap is not None:
            note = soup.select_one(".lang-menu .lm-note")
            fb = soup.select_one(".ft-bottom")
            if note and fb and not fb.select_one(".ft-ai"):
                t = soup.new_tag("span")
                t["class"] = ["ft-ai"]
                t.string = note.get_text(strip=True)
                fb.append(t)

    # 6c) the language is baked in, so the EN/TR swap attributes are dead weight here (~21 KB per page, audit code-08)
    if src_rel == "index.html":
        for el in soup.select("[data-en], [data-tr]"):
            el.attrs.pop("data-en", None)
            el.attrs.pop("data-tr", None)

    # 7) JSON-LD: sayfa düğümünü bu dile bağla (geçersiz JSON varsa sessizce atlama, derlemeyi durdur)
    for s in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(s.string)
        except Exception as exc:
            sys.exit(f"build-i18n: invalid JSON-LD in {src_rel}: {exc}")
        for node in data.get("@graph", []):
            if node.get("@type") in ("ProfilePage", "WebPage"):
                node["@id"] = f"{url}#page"
                node["url"] = url
                node["inLanguage"] = lang
        s.string = json.dumps(data, ensure_ascii=False, separators=(",", ":"))

    out = str(soup)

    # 8) dil kilidi — JS yüklenince sayfayı başka dile çevirmesin,
    #    dil düğmeleri de swap yerine gerçek URL'e gitsin
    if src_rel == "index.html":
        out = sub_once(
            r"document\.querySelectorAll\('\.lang-btn(?:\[data-lang\])?'\)\.forEach\(b=>b\.addEventListener\('click',\(\)=>\{setLang\(b\.dataset\.lang\);.*?\}\)\);",
            "document.querySelectorAll('.lang-btn[data-lang]').forEach(b=>b.addEventListener('click',()=>{"
            "try{localStorage.setItem('lang',b.dataset.lang)}catch(e){}"
            "location.href={en:'/',tr:'/tr/'}[b.dataset.lang]||'/';}));",
            out, "language buttons", flags=re.S)
        out = sub_once(
            r"\(function\(\)\{const ok=\['en','tr'\];.*?setLang\(l\);\}\)\(\);",
            f"setLang('{lang}');",
            out, "language lock", flags=re.S)
    if tmap is not None:
        esc = lambda v: (v or "").replace("\\", "\\\\").replace("'", "\\'")
        meta = (f"LANG_META['{lang}']={{t:'{esc(tmap.get('_meta_t'))}',d:'{esc(tmap.get('_meta_d'))}',"
                f"loc:'{cfg['locale']}',menu:'{esc(cfg['menu'])}'}};")
        out = replace_once(out, "  function setLang(lang){", "  " + meta + "\n  function setLang(lang){", "LANG_META hook")
        aria = ",".join(f"{k[6:]}:'{esc(v)}'" for k, v in tmap.items() if k.startswith("_aria_"))
        out = replace_once(out, "window.__aria=A[lang]||A.en;", f"A['{lang}']={{{aria}}};window.__aria=A[lang]||A.en;", "aria hook")
        ft = _FORMT.get(lang)
        if ft and src_rel == "index.html":
            out = out.replace("</head>", "<script>window.__formT=" + json.dumps(ft, ensure_ascii=False) + ";</script>\n</head>", 1)

    dest_dir = os.path.join(OUT_ROOT, cfg["dir"])
    os.makedirs(dest_dir, exist_ok=True)
    dest = os.path.join(dest_dir, "index.html")
    if lang == "tr":
        out = out.replace("/logos/erciyes-tip-en.webp", "/logos/erciyes-tip-tr.webp")
    open(dest, "w", encoding="utf-8").write(out)
    return {"dest": os.path.relpath(dest, OUT_ROOT), "swapped": swapped,
            "paths_fixed": fixed, "size_kb": round(len(out) / 1024)}


def build_sub(job, lang="tr", tmap=None):
    """Vaka sayfasının statik dil sürümü: /tr/<dir>/ ya da (tmap ile) /<dil>/<dir>/index.html."""
    raw = open(os.path.join(ROOT, job["src"]), encoding="utf-8").read()
    soup = BeautifulSoup(raw, "html.parser")
    soup.html["lang"] = lang
    en_url, tr_url = f"{BASE}/{job['dir']}/", f"{BASE}/tr/{job['dir']}/"
    page_url = sub_url(job["dir"], lang)

    swapped = 0
    if tmap is None:
        for el in soup.select("[data-tr]"):
            val = el["data-tr"]
            el.clear()
            if job["mode"] == "text":
                el.append(val)
            else:
                for child in list(BeautifulSoup(val, "html.parser").contents):
                    el.append(child)
            swapped += 1
    else:
        import html as _html
        for el in soup.select("[data-en]"):
            key = tkey(_html.unescape(el["data-en"]))
            val = tmap.get(key)
            if not val:
                MISSING.setdefault(lang, []).append(el["data-en"][:80])
                continue
            el.clear()
            el.append(val)
            swapped += 1
        for el in soup.select("[data-cap-en]"):
            val = tmap.get(tkey(_html.unescape(el["data-cap-en"])))
            if val:
                el[f"data-cap-{lang}"] = val
                swapped += 1
            else:
                MISSING.setdefault(lang, []).append(el["data-cap-en"][:80])
        # dil menüsü: aktif dil işaretli, AI çeviri notu
        sel = soup.select_one(".lsel")
        if sel is not None:
            for o in sel.select("option"):
                if o.get("value") == lang:
                    o["selected"] = "selected"
                else:
                    o.attrs.pop("selected", None)
        note = tmap.get("_ai_note")
        if note and soup.footer:
            t = soup.new_tag("span")
            t["class"] = ["ft-ai"]
            t.string = " · " + note
            soup.footer.append(t)
    for el in soup.select("[data-aria-tr]"):
        if lang == "tr":
            el["aria-label"] = el["data-aria-tr"]
    for el in soup.select("[data-href-tr]"):
        if lang == "tr":
            el["href"] = el["data-href-tr"]
    # sayfa dili kilitli: kaydedilmiş 'en' tercihi TR sayfayı İngilizceye çevirmesin
    for s in soup.find_all("script"):
        if s.string and "getItem('lang')" in s.string and "documentElement.lang=" in s.string:
            s.decompose()
    for b in soup.select(".lang button[data-l], .lang-btn[data-lang]"):
        on = (b.get("data-l") or b.get("data-lang")) == lang
        b["aria-pressed"] = "true" if on else "false"
        if b.get("data-lang"):
            b["class"] = [c for c in b.get("class", []) if c != "active"] + (["active"] if on else [])
    if tmap is not None:
        # EN/TR düğmeleri bu sayfada swap yapmasın, gerçek URL'lere gitsin
        for b in soup.select(".lang button[data-l]"):
            a = soup.new_tag("a", href=("/" + job["dir"] + "/") if b["data-l"] == "en" else f"/tr/{job['dir']}/")
            a["hreflang"] = b["data-l"]
            a.string = b.get_text()
            b.replace_with(a)

    t_, d_ = (job["t"], job["d"]) if tmap is None else (tmap.get("_meta_t", job["t"]), tmap.get("_meta_d", job["d"]))
    loc = "tr_TR" if tmap is None else SUB_LANGS[lang]["locale"]
    if soup.title:
        soup.title.string = t_
    for k, v in (("og:title", t_), ("og:description", d_), ("og:url", page_url), ("og:locale", loc)):
        set_meta(soup, "property", k, v)
    for k, v in (("description", d_), ("twitter:title", t_), ("twitter:description", d_)):
        set_meta(soup, "name", k, v)

    for link in soup.find_all("link", rel=lambda r: r and ("canonical" in r or "alternate" in r)):
        if link.get("hreflang") or "canonical" in (link.get("rel") or []):
            link.decompose()
    soup.head.append(soup.new_tag("link", rel="canonical", href=page_url))
    extra = [(l, sub_url(job["dir"], l)) for l in SUB_LANGS if load_sub_tmap(job["dir"], l) is not None]
    for hl, href in [("en", en_url), ("tr", tr_url)] + extra + [("x-default", en_url)]:
        t = soup.new_tag("link", rel="alternate", href=href)
        t["hreflang"] = hl
        soup.head.append(t)
    for sc in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(sc.string)
        except Exception as exc:
            sys.exit(f"build-i18n: invalid JSON-LD in {job['src']}: {exc}")
        if isinstance(data, dict) and data.get("url"):
            data["url"] = page_url
            data["inLanguage"] = lang
            sc.string = json.dumps(data, ensure_ascii=False)

    # göreli yollar: sayfa artık bir seviye derinde, kaynak klasörüne sabitle
    prefix = f"/{job['dir']}/"
    fixed = 0
    for el in soup.find_all(True):
        for attr in REL_ATTRS + ["srcset", "data-srcset", "imagesrcset"]:
            v = el.get(attr)
            if not isinstance(v, str) or not v:
                continue
            if attr.endswith("srcset"):
                parts = []
                for p in v.split(","):
                    p = p.strip()
                    if p and not p.startswith(("/", "http", "data:")):
                        p = prefix + p
                        fixed += 1
                    parts.append(p)
                el[attr] = ", ".join(parts)
            elif not v.startswith(("http://", "https://", "//", "/", "#", "mailto:", "tel:", "data:", "javascript:")):
                el[attr] = prefix + v
                fixed += 1
    for s in soup.find_all("script"):
        if s.get("type") == "application/ld+json" or not s.string:
            continue
        s.string, n = JS_REL.subn(lambda m: m.group(1) + prefix + m.group(2) + m.group(1), s.string)
        fixed += n
    for s in soup.find_all("style"):
        if s.string:
            s.string = re.sub(r"url\((['\"]?)(?!/|https?:|data:)", lambda m: "url(" + m.group(1) + prefix, s.string)

    dest_dir = os.path.join(OUT_ROOT, lang, job["dir"])
    os.makedirs(dest_dir, exist_ok=True)
    dest = os.path.join(dest_dir, "index.html")
    out = str(soup)
    open(dest, "w", encoding="utf-8").write(out)
    return {"dest": os.path.relpath(dest, OUT_ROOT), "swapped": swapped,
            "paths_fixed": fixed, "size_kb": round(len(out) / 1024)}


def main():
    global OUT_ROOT
    check = "--check" in sys.argv
    if check:
        import tempfile
        OUT_ROOT = tempfile.mkdtemp(prefix="i18n-check-")
    results = []
    for job in SUBPAGES:
        results.append(("tr", build_sub(job)))
        for lang in SUB_LANGS:
            tmap = load_sub_tmap(job["dir"], lang)
            if tmap is not None:
                results.append((lang, build_sub(job, lang, tmap)))
    for job in JOBS:
        raw = open(os.path.join(ROOT, job["src"]), encoding="utf-8").read()
        meta_all = lang_meta(raw)
        for lang, cfg in job["langs"].items():
            results.append((lang, build(job["src"], lang, cfg, meta_all)))
        if job["src"] == "index.html":
            for lang, cfg in EXTRA.items():
                tmap = load_tmap(lang)
                if tmap is None:
                    print(f"  {lang}: i18n/{lang}.json yok, atlandı")
                    continue
                c = dict(cfg, dir=lang)
                results.append((lang, build(job["src"], lang, c, meta_all, tmap)))
    if check:
        # compare with what is staged for commit (falls back to the working tree for unstaged files)
        import subprocess, filecmp
        stale = []
        for lang, r in results:
            rel = r["dest"]
            built = open(os.path.join(OUT_ROOT, rel), encoding="utf-8").read()
            staged = subprocess.run(["git", "show", ":" + rel], cwd=ROOT, capture_output=True, text=True).stdout
            if built != staged:
                stale.append(rel)
        if stale:
            sys.exit("build-i18n --check: these generated pages are out of date, run python3 build-i18n.py and git add them:\n  " + "\n  ".join(stale))
        print("build-i18n --check: all generated pages match")
    else:
        for lang, r in results:
            print(f"  {lang} → {r['dest']}  ({r['swapped']} çeviri gömüldü, "
                  f"{r['paths_fixed']} yol düzeltildi, {r['size_kb']}KB)")
    if MISSING:
        for lang, items in MISSING.items():
            print(f"  ! {lang}: {len(items)} metin çevrilmemiş (İngilizce kaldı): " + " | ".join(items[:5]))
        if "--allow-missing" not in sys.argv:
            sys.exit("build-i18n: eksik çeviri var. i18n/<dil>.json'a ekle ya da bilerek geçmek için --allow-missing kullan.")


if __name__ == "__main__":
    main()
