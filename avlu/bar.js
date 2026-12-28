// Her dilde ayni bes soz: [film yuklenemedi, yeniden dene, yeni sekmede acilir, hareketi durdur, hareketi baslat]
const SAY = {
  en: ["The film did not load.", "Try again", "opens in a new tab", "Pause motion", "Play motion"],
  tr: ["Film yüklenemedi.", "Yeniden deneyin", "yeni sekmede açılır", "Hareketi durdur", "Hareketi başlat"],
  de: ["Der Film wurde nicht geladen.", "Erneut versuchen", "öffnet in neuem Tab", "Animation anhalten", "Animation starten"],
  fr: ["Le film ne s’est pas chargé.", "Réessayer", "s’ouvre dans un nouvel onglet", "Arrêter l’animation", "Relancer l’animation"],
  it: ["Il film non si è caricato.", "Riprovate", "si apre in una nuova scheda", "Ferma l’animazione", "Avvia l’animazione"],
  es: ["El film no se ha cargado.", "Reintentar", "se abre en una pestaña nueva", "Pausar la animación", "Reanudar la animación"],
  pt: ["O filme não carregou.", "Tentar de novo", "abre em nova aba", "Pausar a animação", "Retomar a animação"],
  nl: ["De film is niet geladen.", "Opnieuw proberen", "opent in een nieuw tabblad", "Animatie pauzeren", "Animatie afspelen"],
  fi: ["Elokuva ei latautunut.", "Yritä uudelleen", "avautuu uuteen välilehteen", "Pysäytä animaatio", "Käynnistä animaatio"],
  zh: ["影片未能加载。", "重试", "在新标签页中打开", "暂停动画", "播放动画"],
  ja: ["映像を読み込めませんでした。", "もう一度試す", "新しいタブで開きます", "動きを止める", "動きを再開する"],
  ko: ["영상을 불러오지 못했습니다.", "다시 시도", "새 탭에서 열림", "움직임 멈추기", "움직임 재생"],
  ar: ["تعذّر تحميل الفيلم.", "إعادة المحاولة", "يفتح في علامة تبويب جديدة", "إيقاف الحركة", "تشغيل الحركة"] };
export const say = SAY[document.documentElement.lang.slice(0, 2)] || SAY.en;
// Yeni sekmede acilan baglanti bunu ekran okuyucuya soyler.
document.querySelectorAll('a[target=_blank]').forEach(a => { const s = document.createElement('span'); s.className = 'sr'; s.textContent = ' (' + say[2] + ')'; a.append(s); });
// Dil menusu: disari tiklayinca ya da Escape ile kapanir. Menu bu dosya olmadan da acilir.
const l = document.querySelector('.bar .lang');
if (l) { document.addEventListener('click', e => { if (l.open && !l.contains(e.target)) { l.open = false; e.stopPropagation(); /* menuyu kapatan tiklama arkadaki filmi acmasin */ } }); l.addEventListener('keydown', e => { if (e.key === 'Escape' && l.open) { l.open = false; l.querySelector('summary').focus(); } }); }
// Sayfa oturdu: renk ve opaklik gecisleri bundan sonra calisir (base.css, html:not(.on)).
const r = document.documentElement, on = () => r.classList.add('on'); getComputedStyle(document.body).color; requestAnimationFrame(() => requestAnimationFrame(on)); setTimeout(on, 400);
