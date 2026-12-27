// Sayfanin sonundaki bos salon: ana sayfada yolun ucunda, genel sayfalarda en altta. Form ekrandayken ustteki dugme cekilir.
// Kurum adi yazildikca salonun kimin icin ayrildigi yazar; ?for=AD ile gelende bastan yazilidir. Mesaj gidince cizim tasa doner.
const $ = q => document.querySelector(q), root = document.documentElement, qs = new URLSearchParams(location.search), az = matchMedia('(prefers-reduced-motion:reduce)').matches;
const s5 = $('.salon5'), fr = $('#cform'), kurum = fr?.elements.company;
if (fr) new IntersectionObserver(e => root.classList.toggle('formda', e[0].isIntersecting), { rootMargin: '-34% 0px -34% 0px' }).observe(fr);
if (s5 && kurum) {
  const icin = $('.icin'), ic = $('.ic5'), temiz = s => s.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40), koy = s => { const t = temiz(s); icin.textContent = t.length > 1 ? icin.dataset.for.replace('{name}', t) : ''; };
  const ad = temiz(qs.get('for') || ''); if (ad) kurum.value = ad; koy(kurum.value); kurum.addEventListener('input', () => koy(kurum.value));
  fr.addEventListener('submit', () => { ic.style.minHeight = ic.offsetHeight + 'px'; }, true); addEventListener('resize', () => { ic.style.minHeight = ''; }); // tesekkur yazisi gelince salon kisalmaz
  new MutationObserver(() => { if (fr.classList.contains('done')) setTimeout(() => $('#contact').scrollIntoView({ block: 'start', behavior: az ? 'auto' : 'smooth' }), 140); }).observe(fr, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('avlu:lit', e => { if (e.detail) koy(e.detail); s5.classList.add('tasa'); });
}
