(function(){
  var LEAD_URL="https://script.google.com/macros/s/AKfycbxlWCHE38ESeZVEVt9TjtTl8Ww3TRz9gWNnhr75JfxsDWrLUdyzVW5j3339NAz62r1meQ/exec";
  var T0=Date.now();

  // dropdown menus (website pages)
  var btns=[].slice.call(document.querySelectorAll('.ddb'));
  function closeMenus(){btns.forEach(function(b){b.setAttribute('aria-expanded','false');var m=document.getElementById(b.getAttribute('aria-controls'));if(m)m.hidden=true;});}
  btns.forEach(function(b){
    b.addEventListener('click',function(e){
      e.stopPropagation();
      var open=b.getAttribute('aria-expanded')==='true';
      closeMenus();
      if(!open){b.setAttribute('aria-expanded','true');document.getElementById(b.getAttribute('aria-controls')).hidden=false;}
    });
  });
  document.addEventListener('click',function(e){if(!e.target.closest('.dd'))closeMenus();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenus();});

  // one-pager: a link like /#faq lands on that section even after fonts and images shift the page
  if(location.hash.length>1){
    var jump=function(){var el=document.getElementById(location.hash.slice(1));if(el)el.scrollIntoView({behavior:'instant'});};
    jump();setTimeout(jump,400);window.addEventListener('load',jump);
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(jump);
  }

  // privacy panel (funnel)
  var legal=document.getElementById('legal'),lb=document.getElementById('legalbtn'),lx=document.getElementById('legalx');
  if(legal&&lb&&lx){
    lb.addEventListener('click',function(){legal.hidden=false;lx.focus();});
    lx.addEventListener('click',function(){legal.hidden=true;lb.focus();});
    legal.addEventListener('click',function(e){if(e.target===legal)legal.hidden=true;});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')legal.hidden=true;});
  }

  // free quote popup (website pages): buttons marked data-quote open it; without the script they go to /quote
  var qm=document.getElementById('qm'),lastBtn=null;
  function openQ(e){
    if(!qm)return;
    e.preventDefault();lastBtn=e.currentTarget;
    qm.hidden=false;document.documentElement.classList.add('qm-open');
    var f=qm.querySelector('input[name=first]');if(f&&!qm.querySelector('.card').classList.contains('is-sent'))setTimeout(function(){f.focus();},30);
  }
  function closeQ(){if(!qm||qm.hidden)return;qm.hidden=true;document.documentElement.classList.remove('qm-open');if(lastBtn)lastBtn.focus();}
  [].slice.call(document.querySelectorAll('[data-quote]')).forEach(function(a){a.addEventListener('click',openQ);});
  if(qm){
    if(!qm.hidden)document.documentElement.classList.add('qm-open');
    qm.querySelector('.qx').addEventListener('click',closeQ);
    qm.addEventListener('click',function(e){if(e.target===qm)closeQ();});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')closeQ();});
  }

  // quote forms (quote page and popup)
  var forms=[].slice.call(document.querySelectorAll('form.lead'));
  if(forms.length){
    // the team app's public settings: saves the lead to Booking requests and turns on address autofill
    var CFG=null,cs=document.createElement('script');
    cs.src='https://team.agradegutters.com/config.js';
    cs.onload=function(){
      CFG=window.AGB_CONFIG||null;
      var as=document.createElement('script');as.src='https://team.agradegutters.com/addr-auto.js';
      as.onload=function(){forms.forEach(function(f){if(window.agbAddrAuto)window.agbAddrAuto(f.querySelector('[name=addr]'));});};
      document.head.appendChild(as);
    };
    document.head.appendChild(cs);
  }
  forms.forEach(function(form){
    var err=form.querySelector('.err'),sending=false;
    function val(n){return (form.querySelector('[name='+n+']')||{}).value||'';}
    form.addEventListener('submit',function(e){
      e.preventDefault();
      if(sending)return;
      var first=val('first').trim(),last=val('last').trim(),addr=val('addr').trim();
      var digits=val('mobile').replace(/\D/g,'');
      if(digits.length===11&&digits.charAt(0)==='1')digits=digits.slice(1);
      if(!first||!last){err.textContent='Enter your first and last name.';return;}
      if(addr.length<6){err.textContent='Enter your home address.';return;}
      if(digits.length!==10){err.textContent='Enter a 10-digit cell phone number.';return;}
      if(!form.querySelector('[name=consent]').checked){err.textContent='Check the box so we can call or text you.';return;}
      err.textContent='';
      var btn=form.querySelector('button.go');btn.disabled=true;sending=true;
      var body={
        name:first+' '+last,address:addr,mobile:digits,consent:true,
        consentText:form.querySelector('.consent span').textContent.trim(),
        qs:location.search.replace(/^\?/,''),referrer:document.referrer||'',page:location.pathname,
        device:navigator.userAgent,elapsed:Math.round((Date.now()-T0)/1000),hp:val('website')
      };
      function fail(){btn.disabled=false;sending=false;err.textContent='Something went wrong. Call or text 321-890-5152.';}
      function done(){
        form.hidden=true;
        var card=form.parentNode,sent=card.querySelector('.sent');
        card.classList.add('is-sent');if(sent)sent.hidden=false;
      }
      var src=body.qs||body.referrer||'';if(location.pathname.indexOf('quote')<0)src=(src?src+' ':'')+'popup on '+location.pathname;
      var saved=false;
      var save=CFG?fetch(CFG.url+'/rest/v1/rpc/web_lead_add',{method:'POST',
          headers:{'Content-Type':'application/json',apikey:CFG.key,Authorization:'Bearer '+CFG.key},
          body:JSON.stringify({p_address:addr,p_phone:digits,p_consent:body.consentText,p_source:src,p_hp:body.hp,p_elapsed:body.elapsed,p_first:first,p_last:last})})
        .then(function(r){return r.ok?r.json():null;})
        .then(function(j){if(j&&j.ok){saved=true;body.again=!!j.again;}},function(){}):Promise.resolve();
      save.then(function(){
          body.saved=saved;body.qs=src;
          if(LEAD_URL.indexOf('__')===0)return false;
          return fetch(LEAD_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)})
            .then(function(r){return r.json();}).then(function(j){return !!(j&&j.ok);},function(){return false;});
        })
        .then(function(mailed){if(saved||mailed){done();}else{fail();}})
        .catch(fail);
    });
  });
})();
