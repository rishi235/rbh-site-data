/* RB Healthcare cookie consent for the branch websites. One file for every site:
 * a change here reaches all of them (returning visitors can take up to 7 days).
 * Google Analytics, plus Mailchimp (data-mc) or a Tag Manager container running
 * Google Ads measurement (data-gtm) where given, load only after Accept. The choice is
 * kept in the visitor's browser (localStorage key rbh_cookie_choice).
 * Install: see modules/consent/README.md */
(function(){
  var me=document.currentScript;
  var KEY='rbh_cookie_choice', GA=me&&me.getAttribute('data-ga');
  var MC=(me&&me.getAttribute('data-mc'))||'';
  var GTM=(me&&me.getAttribute('data-gtm'))||'';
  if(!GA||window.rbhCookieSettings) return;
  var css=document.createElement('style');
  css.textContent="#rbh-cc{position:fixed;left:16px;bottom:16px;max-width:400px;z-index:2147483000;background:#fff;color:#222;border:1px solid #d0d7de;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:16px 18px;font:14px/1.45 Arial,Helvetica,sans-serif;display:none;text-align:left}\n#rbh-cc p{margin:0 0 10px;color:#222}\n#rbh-cc .rbh-cc-btns{display:flex;gap:10px;margin-top:4px}\n#rbh-cc button{flex:1;padding:10px 12px;border-radius:4px;font-weight:700;font-size:14px;cursor:pointer;border:2px solid #005EB8;font-family:inherit}\n#rbh-cc .rbh-cc-yes{background:#005EB8;color:#fff}\n#rbh-cc .rbh-cc-no{background:#fff;color:#005EB8}\n@media (max-width:600px){#rbh-cc{left:8px;right:8px;bottom:8px;max-width:none}}\n.rbh-cc-foot{text-align:center;font-size:13px;margin:0;padding:10px 0}\n.rbh-cc-foot button{background:none;border:0;padding:0;color:#555;text-decoration:underline;cursor:pointer;font:inherit}\n";
  document.head.appendChild(css);
  window.dataLayer=window.dataLayer||[];
  window.gtag=window.gtag||function(){dataLayer.push(arguments);};
  function get(){try{return localStorage.getItem(KEY);}catch(e){return null;}}
  function set(v){try{localStorage.setItem(KEY,v);}catch(e){}}
  function add(src){var s=document.createElement('script');s.async=true;s.src=src;document.head.appendChild(s);}
  var loaded=false;
  function load(){
    if(loaded) return; loaded=true;
    gtag('consent','default',{analytics_storage:'granted',ad_storage:GTM?'granted':'denied',ad_user_data:GTM?'granted':'denied',ad_personalization:'denied'});
    gtag('js',new Date());
    gtag('config',GA,{allow_google_signals:false,allow_ad_personalization_signals:false});
    add('https://www.googletagmanager.com/gtag/js?id='+GA);
    if(MC) add(MC);
    if(GTM){dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'}); add('https://www.googletagmanager.com/gtm.js?id='+GTM);}
  }
  function wipe(){
    var parts=document.cookie.split(';'), host=location.hostname.replace(/^www\./,'');
    for(var i=0;i<parts.length;i++){
      var n=parts[i].split('=')[0].trim();
      if(/^(_ga|_gid|_gat|_gcl|_mc|mc_)/.test(n)){
        var doms=['','.'+host,host,location.hostname];
        for(var j=0;j<doms.length;j++){document.cookie=n+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'+(doms[j]?'; domain='+doms[j]:'');}
      }
    }
  }
  function box(){return document.getElementById('rbh-cc');}
  function show(){var b=box(); if(b) b.style.display='block';}
  function hide(){var b=box(); if(b) b.style.display='none';}
  function choose(v){set(v); hide(); if(v==='accepted'){load();} else {var was=loaded; wipe(); if(was) location.reload();}}
  window.rbhCookieSettings=show;
  if(get()==='accepted') load(); else if(get()==='rejected') wipe();
  function build(){
    if(box()) return;
    var d=document.createElement('div'); d.id='rbh-cc'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','Cookie choices');
    d.innerHTML='<p><strong>Cookies on this website</strong></p><p>We use essential cookies to make this site work. With your permission we would also like to use Google Analytics to count visits and see which pages help people'+(MC?', and Mailchimp, our email service':'')+(GTM?', and Google Ads to see whether our adverts lead to phone calls':'')+'. These only switch on if you accept. You can change your mind at any time using Cookie settings at the bottom of any page. <a href="https://www.rbhealth.co.uk/privacy.html" style="color:#005EB8">Privacy and cookies</a></p><div class="rbh-cc-btns"><button type="button" class="rbh-cc-yes">Accept</button><button type="button" class="rbh-cc-no">Reject</button></div>';
    document.body.appendChild(d);
    d.querySelector('.rbh-cc-yes').onclick=function(){choose('accepted');};
    d.querySelector('.rbh-cc-no').onclick=function(){choose('rejected');};
    var f=document.createElement('p'); f.className='rbh-cc-foot';
    f.innerHTML='<a href="https://www.rbhealth.co.uk/privacy.html" style="color:#555">Privacy and cookies</a> &nbsp;-&nbsp; <button type="button">Cookie settings</button>';
    document.body.appendChild(f);
    f.querySelector('button').onclick=show;
    if(!get()) show();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',build); else build();
})();
