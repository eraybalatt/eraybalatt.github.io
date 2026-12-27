// Genel sayfalar: sayfa kayinca ust cubuk ana sayfadaki gibi dolu zemin alir, yazilar arkasindan gorunmez.
const e = document.createElement('i'); e.className = 'esik'; document.body.prepend(e);
new IntersectionObserver(x => document.documentElement.classList.toggle('asagi', !x[0].isIntersecting)).observe(e);
