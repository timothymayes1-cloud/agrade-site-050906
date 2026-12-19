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

  // privacy panel (funnel)
  var legal=document.getElementById('legal'),lb=document.getElementById('legalbtn'),lx=document.getElementById('legalx');
  if(legal&&lb&&lx){
    lb.addEventListener('click',function(){legal.hidden=false;lx.focus();});
    lx.addEventListener('click',function(){legal.hidden=true;lb.focus();});
    legal.addEventListener('click',function(e){if(e.target===legal)legal.hidden=true;});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')legal.hidden=true;});
  }

  // lead form (funnel)
  var form=document.getElementById('lead'),err=document.getElementById('err');
  if(form){
    // the team app's public connection settings, so the lead lands in Booking requests
    var CFG=null,cs=document.createElement('script');
    cs.src='https://team.agradegutters.com/config.js';cs.onload=function(){CFG=window.AGB_CONFIG||null;};
    document.head.appendChild(cs);
    var sending=false;
    form.addEventListener('submit',function(e){
      e.preventDefault();
      if(sending)return;
      var addr=document.getElementById('addr').value.trim();
      var mobile=document.getElementById('mobile').value.trim();
      var digits=mobile.replace(/\D/g,'');
      if(digits.length===11&&digits.charAt(0)==='1')digits=digits.slice(1);
      if(addr.length<6){err.textContent='Enter your street address so we can find your home.';return;}
      if(digits.length!==10){err.textContent='Enter a 10-digit mobile number so we can reach you.';return;}
      if(!document.getElementById('consent').checked){err.textContent='Check the box so we can call or text you.';return;}
      err.textContent='';
      var btn=form.querySelector('button.go');btn.disabled=true;sending=true;
      var body={
        address:addr,mobile:digits,consent:true,
        consentText:document.querySelector('.consent span').textContent.trim(),
        qs:location.search.replace(/^\?/,''),referrer:document.referrer||'',page:location.pathname,
        device:navigator.userAgent,elapsed:Math.round((Date.now()-T0)/1000),
        hp:(form.querySelector('[name=website]')||{}).value||''
      };
      function fail(){
        btn.disabled=false;sending=false;
        err.textContent='Something went wrong. Text your address to 321-890-5152.';
      }
      if(LEAD_URL.indexOf('__')===0){fail();return;}
      var saved=false;
      var save=CFG?fetch(CFG.url+'/rest/v1/rpc/web_lead_add',{method:'POST',
          headers:{'Content-Type':'application/json',apikey:CFG.key,Authorization:'Bearer '+CFG.key},
          body:JSON.stringify({p_address:addr,p_phone:digits,p_consent:body.consentText,p_source:body.qs||body.referrer||'',p_hp:body.hp,p_elapsed:body.elapsed})})
        .then(function(r){return r.ok?r.json():null;})
        .then(function(j){if(j&&j.ok){saved=true;body.again=!!j.again;}},function(){}):Promise.resolve();
      save.then(function(){
          body.saved=saved;
          return fetch(LEAD_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)})
            .then(function(r){return r.json();}).then(function(j){return !!(j&&j.ok);},function(){return false;});
        })
        .then(function(mailed){if(saved||mailed){location.href='thank-you';}else{fail();}})
        .catch(fail);
    });
  }
})();
