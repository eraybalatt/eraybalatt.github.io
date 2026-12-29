// kareyi buyut: ayni data-isik degerindeki kareler tek dizi. Ok tuslari, kaydirma, Esc
const d = document.getElementById('isik');
if (d?.showModal) {
  const im = d.querySelector('img'), p = d.querySelector('p'); let L = [], i = 0, x0 = null;
  const g = n => { i = (n + L.length) % L.length; im.src = L[i].href; im.alt = p.textContent = L[i].dataset.cap; };
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-isik]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); L = [...document.querySelectorAll(`[data-isik="${a.dataset.isik}"]`)]; g(L.indexOf(a)); d.showModal();
  });
  d.querySelector('.once').onclick = () => g(i - 1); d.querySelector('.sonra').onclick = () => g(i + 1); d.querySelector('.kap').onclick = () => d.close();
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') g(i - 1); if (e.key === 'ArrowRight') g(i + 1); });
  d.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  d.addEventListener('touchend', e => { if (x0 === null) return; const f = e.changedTouches[0].clientX - x0; if (Math.abs(f) > 50) g(i + (f < 0 ? 1 : -1)); x0 = null; });
}
