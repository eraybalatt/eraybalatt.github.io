// Iletisim formu: Web3Forms'a gider. Gonderilemezse yazilan metin kaybolmaz, hazir e-posta olarak onerilir. Giderse avludaki karanlik kemer yanar.
const f = document.getElementById('cform');
if (f) {
  const t = f.dataset, say = f.querySelector('.say'), btn = f.querySelector('button'), send = btn.textContent; let busy = false;
  const fields = ['name', 'email', 'message'].map(n => f.elements[n]); f.noValidate = true; say.tabIndex = -1;
  const wrong = el => { el.value = el.value.trim(); return !el.value ? t['need' + el.name[0].toUpperCase() + el.name.slice(1)] : el.validity.typeMismatch || (el.type === 'email' && !/\.[^.\s]{2,}$/.test(el.value)) ? t.badEmail : ''; };
  const mark = (el, text) => { let e = document.getElementById('e-' + el.name); if (!e) { e = document.createElement('span'); e.className = 'err'; e.id = 'e-' + el.name; el.after(e); el.setAttribute('aria-describedby', e.id); } e.textContent = text; text ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'); };
  fields.forEach(el => el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) mark(el, ''); }));
  const look = el => el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); // ust cubugun ya da ekranin altinda kalmasin
  f.addEventListener('keyup', ev => { if (ev.key === 'Tab') ev.target.scrollIntoView({ block: 'nearest' }); }); // klavyeyle gelinen alanin alti da gorunsun
  const facts = () => { const q = new URLSearchParams(location.search), lang = (document.documentElement.lang || 'en').slice(0, 2), o = { page: location.pathname, lang, ref: 'direct' };
    try { if (document.referrer) { const h = new URL(document.referrer).host; o.ref = h === location.host ? 'internal' : h; } } catch { }
    for (const [k, p] of [['campaign', 'ref'], ['utm_source', 'utm_source'], ['utm_medium', 'utm_medium'], ['utm_campaign', 'utm_campaign']]) if (q.get(p)) o[k] = q.get(p);
    o.subject = 'New project inquiry — eraybalat.com [' + lang + ' · ' + location.pathname + ']'; return o; };
  const trouble = text => { const d = new FormData(f), a = document.createElement('a'), body = [d.get('message'), '', d.get('name'), d.get('company')].filter((x, i) => x || i === 1).join('\n').replace(/\r?\n/g, '\r\n');
    a.href = 'mailto:eray@eraybalat.com?subject=' + encodeURIComponent('eraybalat.com: ' + (d.get('company') || d.get('name'))) + '&body=' + encodeURIComponent(body); a.textContent = t.mail; say.replaceChildren(text + ' ', a, t.end || '.'); };
  f.addEventListener('submit', async ev => {
    ev.preventDefault(); if (busy) return; say.textContent = '';
    const bad = fields.filter(el => { const w = wrong(el); mark(el, w); return w; }); if (bad.length) { bad[0].focus({ preventScroll: true }); look(bad[0]); return; }
    if (navigator.onLine === false) return trouble(t.offline);
    const data = Object.assign(Object.fromEntries(new FormData(f)), facts()); delete data.redirect;
    busy = true; btn.setAttribute('aria-disabled', 'true'); btn.textContent = t.sending;
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
    try {
      const r = await fetch(f.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data), signal: stop.signal });
      if (!(await r.json()).success) throw 0;
      say.textContent = t.ok.replace('{email}', data.email); f.reset(); f.classList.add('done'); say.focus({ preventScroll: true }); look(say);
      setTimeout(() => document.dispatchEvent(new CustomEvent('avlu:lit', { detail: data.company || '' })), 2800);
    } catch { trouble(t.fail); }
    clearTimeout(timer); busy = false; btn.removeAttribute('aria-disabled'); btn.textContent = send;
  });
}
