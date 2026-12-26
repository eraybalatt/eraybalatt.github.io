/* Quote form for sub-pages (/hire/, /yapay-zeka-reklam-filmi/, /ai-video-production-*, /faq/, /sss/, /documentary/):
   Web3Forms AJAX, same key as the homepage. Captures page, language, referrer, ?ref= and UTM parameters
   (including utm_source=chatgpt.com etc.) so we see which SEO/GEO channel converts. */
(function(){
  var lang=(document.documentElement.lang||'en').slice(0,2);
  var T={
    sending:{en:'Sending…',tr:'Gönderiliyor…',de:'Wird gesendet…',fr:'Envoi…',it:'Invio…',es:'Enviando…'},
    ok:{
      en:'Thank you. We have your message. We answer within 24 hours with a fixed quote, or with the questions we need to give you one.',
      tr:'Teşekkürler, mesajınız bize ulaştı. 24 saat içinde sabit bir fiyatla ya da fiyat için gereken sorularla döneriz.',
      de:'Danke, Ihre Nachricht ist da. Wir antworten innerhalb von 24 Stunden mit einem Festpreis oder mit den Fragen, die wir dafür brauchen.',
      fr:'Merci, nous avons votre message. Nous répondons sous 24 heures avec un devis fixe, ou avec les questions nécessaires pour l’établir.',
      it:'Grazie, abbiamo il vostro messaggio. Rispondiamo entro 24 ore con un preventivo fisso, o con le domande che ci servono per farlo.',
      es:'Gracias, tenemos su mensaje. Respondemos en 24 horas con un presupuesto cerrado, o con las preguntas que necesitamos para darlo.'
    },
    fail:{
      en:'It didn’t go through, but your text is still here. Try again, or write to eray@eraybalat.com.',
      tr:'Gönderilemedi ama yazdıklarınız burada duruyor. Yeniden deneyin ya da eray@eraybalat.com adresine yazın.',
      de:'Das Senden hat nicht geklappt, Ihr Text ist noch da. Versuchen Sie es noch einmal oder schreiben Sie an eray@eraybalat.com.',
      fr:'L’envoi n’a pas abouti, votre texte est toujours là. Réessayez ou écrivez à eray@eraybalat.com.',
      it:'L’invio non è riuscito, il testo è ancora qui. Riprovate o scrivete a eray@eraybalat.com.',
      es:'No se pudo enviar, pero su texto sigue aquí. Inténtelo de nuevo o escriba a eray@eraybalat.com.'
    },
    neterr:{
      en:'You seem to be offline. Your text stays here. Try again later, or write to eray@eraybalat.com.',
      tr:'Bağlantı yok gibi görünüyor. Yazdıklarınız burada duruyor. Sonra yeniden deneyin ya da eray@eraybalat.com adresine yazın.',
      de:'Sie scheinen offline zu sein. Ihr Text bleibt hier. Versuchen Sie es später noch einmal oder schreiben Sie an eray@eraybalat.com.',
      fr:'Vous semblez hors ligne. Votre texte reste ici. Réessayez plus tard ou écrivez à eray@eraybalat.com.',
      it:'Sembra che siate offline. Il testo resta qui. Riprovate più tardi o scrivete a eray@eraybalat.com.',
      es:'Parece que no hay conexión. Su texto se queda aquí. Inténtelo más tarde o escriba a eray@eraybalat.com.'
    },
    copied:{en:'Copied',tr:'Kopyalandı',de:'Kopiert',fr:'Copié',it:'Copiato',es:'Copiado'}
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
