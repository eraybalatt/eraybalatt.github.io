/* Quote form for sub-pages (/hire/, /yapay-zeka-reklam-filmi/, /ai-video-production-*, /faq/, /sss/, /documentary/):
   Web3Forms AJAX, same key as the homepage. Captures page, language, referrer, ?ref= and UTM parameters
   (including utm_source=chatgpt.com etc.) so Eray sees which SEO/GEO channel converts. */
(function(){
  var lang=(document.documentElement.lang||'en').slice(0,2);
  var T={
    sending:{en:'Sending…',tr:'Gönderiliyor…',de:'Wird gesendet…',fr:'Envoi…',it:'Invio…',es:'Enviando…'},
    ok:{
      en:'✓ Brief received! Expect an approach, timeline and fixed quote within 24 hours.',
      tr:'✓ Brief ulaştı! 24 saat içinde yaklaşım, takvim ve sabit fiyat teklifiyle dönüyorum.',
      de:'✓ Briefing erhalten! Sie erhalten innerhalb von 24 Stunden Ablauf, Zeitplan und Festpreis.',
      fr:'✓ Brief bien reçu ! Approche, planning et devis fixe sous 24 heures.',
      it:'✓ Brief ricevuto! Riceverai approccio, tempistiche e preventivo fisso entro 24 ore.',
      es:'✓ ¡Brief recibido! En 24 horas recibirás enfoque, plazos y presupuesto fijo.'
    },
    fail:{
      en:'Couldn\'t send. Please email eray@eraybalat.com directly.',
      tr:'Gönderilemedi. Lütfen doğrudan eray@eraybalat.com adresine yazın.',
      de:'Senden fehlgeschlagen. Bitte schreiben Sie direkt an eray@eraybalat.com.',
      fr:'Envoi impossible. Écrivez directement à eray@eraybalat.com.',
      it:'Invio non riuscito. Scrivi direttamente a eray@eraybalat.com.',
      es:'No se pudo enviar. Escribe directamente a eray@eraybalat.com.'
    },
    neterr:{
      en:'Network error. Please email eray@eraybalat.com directly.',
      tr:'Ağ hatası. Lütfen doğrudan eray@eraybalat.com adresine yazın.',
      de:'Netzwerkfehler. Bitte schreiben Sie direkt an eray@eraybalat.com.',
      fr:'Erreur réseau. Écrivez directement à eray@eraybalat.com.',
      it:'Errore di rete. Scrivi direttamente a eray@eraybalat.com.',
      es:'Error de red. Escribe directamente a eray@eraybalat.com.'
    },
    copied:{en:'Copied ✓',tr:'Kopyalandı ✓',de:'Kopiert ✓',fr:'Copié ✓',it:'Copiato ✓',es:'Copiado ✓'}
  };
  var L=T.sending[lang]?lang:'en';
  function source(){
    var ref='direct',camp='',us='',um='',uc='';
    try{if(document.referrer){var h=new URL(document.referrer).host;ref=h===location.host?'internal':h;}}catch(_){}
    try{var sp=new URLSearchParams(location.search);camp=sp.get('ref')||'';us=sp.get('utm_source')||'';um=sp.get('utm_medium')||'';uc=sp.get('utm_campaign')||'';}catch(_){}
    var cur=(document.documentElement.lang||L).slice(0,2);
    return {page:location.pathname,lang:cur,ref:ref,campaign:camp,utm_source:us,utm_medium:um,utm_campaign:uc};
  }
  document.querySelectorAll('form.qform').forEach(function(f){
    f.addEventListener('submit',async function(e){
      e.preventDefault();
      var st=f.querySelector('.form-status'),btn=f.querySelector('.form-send');
      var cur=(document.documentElement.lang||L).slice(0,2),lk=T.sending[cur]?cur:'en';
      st.className='form-status';st.textContent='';
      var data=Object.fromEntries(new FormData(f)),src=source();
      data.page=src.page;data.lang=src.lang;data.ref=src.ref;
      if(src.campaign)data.campaign=src.campaign;
      if(src.utm_source)data.utm_source=src.utm_source;
      if(src.utm_medium)data.utm_medium=src.utm_medium;
      if(src.utm_campaign)data.utm_campaign=src.utm_campaign;
      data.subject='New project inquiry — eraybalat.com ['+src.lang+' · '+src.page+']';
      var orig=btn.textContent;btn.disabled=true;btn.textContent=T.sending[lk];
      try{
        var res=await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)});
        var out=await res.json();
        if(out.success){st.className='form-status ok';st.textContent=T.ok[lk];f.reset();}
        else{st.className='form-status err';st.textContent=T.fail[lk];}
      }catch(_){st.className='form-status err';st.textContent=T.neterr[lk];}
      btn.disabled=false;btn.textContent=orig;
    });
  });
  document.querySelectorAll('[data-pick]').forEach(function(el){
    el.addEventListener('click',function(){
      var v=el.getAttribute('data-pick'),f=document.querySelector('form.qform');
      if(!f||!v)return;
      var inp=f.querySelector('input[name="project_type"][value="'+v+'"]');
      if(inp)inp.checked=true;
      setTimeout(function(){var m=f.querySelector('textarea');if(m)m.focus({preventScroll:true});},450);
    });
  });
  document.querySelectorAll('.copy-email').forEach(function(btn){
    btn.addEventListener('click',function(){
      var val=btn.getAttribute('data-copy')||'eray@eraybalat.com';
      var orig=btn.textContent,cur=(document.documentElement.lang||L).slice(0,2),lk=T.copied[cur]?cur:'en';
      var show=function(){try{if(window.getSelection)window.getSelection().removeAllRanges();}catch(_){}btn.textContent=T.copied[lk];btn.setAttribute('data-copied','1');setTimeout(function(){btn.textContent=orig;btn.removeAttribute('data-copied');},1800);};
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(val).then(show).catch(show);}else{show();}
    });
  });
})();
