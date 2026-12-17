/* Comptes : inscription / connexion par email + mot de passe via Supabase Auth (API REST, sans dépendance).
   Les mots de passe ne sont jamais stockés ici : le serveur les chiffre, et c'est lui qui envoie l'email de confirmation. */
var CFG=window.APP_CONFIG||{},SK="civ-session",flash="";
function g(id){return document.getElementById(id)}
function ses(){try{return JSON.parse(localStorage.getItem(SK))}catch(e){return null}}
function setSes(x){try{x?localStorage.setItem(SK,JSON.stringify(x)):localStorage.removeItem(SK)}catch(e){}}
function toSes(j){return{at:j.access_token,rt:j.refresh_token,exp:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),user:j.user}}
function hdr(tok){var k=CFG.SUPABASE_ANON_KEY,h={"Content-Type":"application/json",apikey:k};
  if(tok)h.Authorization="Bearer "+tok;else if(k.indexOf("sb_")!==0)h.Authorization="Bearer "+k; /* les clés « sb_publishable_… » ne sont pas des jetons : apikey suffit */
  return h}
function api(path,body,method,tok){
  if(!CFG.SUPABASE_URL||!CFG.SUPABASE_ANON_KEY){var n=new Error("config");n.code="no_config";n.status=0;return Promise.reject(n)}
  return fetch(CFG.SUPABASE_URL+"/auth/v1"+path,{method:method||"POST",headers:hdr(tok),body:body?JSON.stringify(body):undefined}).then(function(r){return r.text().then(function(t){
    var j={};try{j=t?JSON.parse(t):{}}catch(x){}
    if(!r.ok){var e=new Error(j.msg||j.error_description||j.message||"Erreur");e.code=j.error_code||(typeof j.code=="string"?j.code:"")||j.error||"";e.status=r.status;throw e}
    return j})})}
function errMsg(e){var c=e&&e.code||"";
  if(c=="no_config")return "Serveur non configuré : renseignez config.js (voir LISEZMOI.md).";
  if(c=="invalid_credentials")return "Email ou mot de passe incorrect.";
  if(c=="email_not_confirmed")return "Email non confirmé : cliquez sur le lien reçu par email.";
  if(c=="weak_password")return "Mot de passe trop faible : ajoutez des caractères variés.";
  if(c=="over_email_send_rate_limit"||c=="over_request_rate_limit"||(e&&e.status==429))return "Trop de tentatives. Réessayez dans quelques minutes.";
  if(!e||!e.status)return "Connexion impossible. Vérifiez votre réseau.";
  return "Une erreur est survenue ("+(e.message||c)+")."}
function fld(id,l,t,a){return '<label class="lb" for="'+id+'">'+l+'</label><input class="in" id="'+id+'" type="'+t+'" '+(a||"")+'>'}
function busy(on){var b=document.querySelector("#f .main");if(b)b.disabled=!!on}
function userBar(){var s=ses(),u=(s&&s.user&&s.user.user_metadata)||{};
  return '<div class="top" style="margin-bottom:14px"><span class="mute">'+(u.prenom?'Bonjour '+esc(u.prenom):esc((s&&s.user&&s.user.email)||''))+'</span><button class="ghost" id="lo">Se déconnecter</button></div>'}
function logout(){var s=ses();if(s)api("/logout",null,"POST",s.at).catch(function(){});setSes(null);PAGE="demarche";stopSay();authView("login")}
function val(v){
  if(!v.prenom.trim()||!v.nom.trim())return "Indiquez votre prénom et votre nom.";
  var a=+v.age;if(!(a>=1&&a<=120)||a%1)return "Indiquez un âge valide (nombre entier).";
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email))return "Adresse email invalide.";
  if(!/^\+?[0-9 ().-]{6,20}$/.test(v.tel.trim()))return "Numéro de téléphone invalide.";
  if(v.pw.length<8)return "Le mot de passe doit contenir au moins 8 caractères.";
  if(v.pw!==v.pw2)return "Les deux mots de passe ne correspondent pas.";
  if(!v.ok)return "Veuillez accepter le traitement de vos données.";
  return ""}
var RD=encodeURIComponent(location.href.split("#")[0]);
function authView(m,email){
  var h='<div class="band"></div><h1>Préparer l’examen civique</h1>';
  if(!CFG.SUPABASE_URL)h+='<div class="exp">Serveur non configuré : renseignez <b>config.js</b> (voir LISEZMOI.md).</div>';
  if(m=="login"){
    h+='<h2 style="margin-top:18px">Connexion</h2>'+(flash?'<div class="okm">'+esc(flash)+'</div>':'')+'<form id="f" novalidate>'+fld("em","Email","email",'autocomplete="email" required')+fld("pw","Mot de passe","password",'autocomplete="current-password" required')+'<p class="err" id="er" role="alert"></p><button class="main" type="submit">Se connecter</button></form><p><button class="lnk" id="fg">Mot de passe oublié ?</button><br><button class="lnk" id="go">Pas encore de compte ? Créer un compte</button></p>'}
  else if(m=="signup"){
    h+='<h2 style="margin-top:18px">Créer un compte</h2><form id="f" novalidate><div class="g2"><div>'+fld("pr","Prénom","text",'autocomplete="given-name" required')+'</div><div>'+fld("nm","Nom","text",'autocomplete="family-name" required')+'</div></div>'+fld("ag","Âge","number",'min="1" max="120" inputmode="numeric" required')+fld("em","Email","email",'autocomplete="email" required')+fld("tl","Numéro de téléphone","tel",'autocomplete="tel" required')+fld("pw","Mot de passe (8 caractères minimum)","password",'autocomplete="new-password" required')+fld("p2","Confirmer le mot de passe","password",'autocomplete="new-password" required')+'<label class="chk"><input type="checkbox" id="ok"><span>J’accepte que mes données (nom, prénom, âge, email, téléphone) soient utilisées pour gérer mon compte.</span></label><p class="err" id="er" role="alert"></p><button class="main" type="submit">Créer mon compte</button></form><p><button class="lnk" id="go">J’ai déjà un compte : me connecter</button></p>'}
  else if(m=="forgot"){
    h+='<h2 style="margin-top:18px">Mot de passe oublié</h2><p class="mute">Saisissez votre email : vous recevrez un lien pour choisir un nouveau mot de passe.</p><form id="f" novalidate>'+fld("em","Email","email",'autocomplete="email" required')+'<p class="err" id="er" role="alert"></p><button class="main" type="submit">Envoyer le lien</button></form><p><button class="lnk" id="go">Retour à la connexion</button></p>'}
  else if(m=="newpwd"){
    h+='<h2 style="margin-top:18px">Nouveau mot de passe</h2><form id="f" novalidate>'+fld("pw","Nouveau mot de passe (8 caractères minimum)","password",'autocomplete="new-password" required')+fld("p2","Confirmer","password",'autocomplete="new-password" required')+'<p class="err" id="er" role="alert"></p><button class="main" type="submit">Enregistrer</button></form>'}
  else if(m=="sent"){
    h+='<h2 style="margin-top:18px">Vérifiez votre boîte mail</h2><div class="okm">Votre compte a été créé. Un email de confirmation a été envoyé à <b>'+esc(email)+'</b>. Cliquez sur le lien qu’il contient pour activer votre compte, puis connectez-vous.</div><p class="mute">Rien reçu ? Regardez dans les courriers indésirables.</p><p class="err" id="er" role="status" style="color:var(--ok)"></p><div class="row"><button class="ghost" id="rs">Renvoyer l’email</button><button class="main" id="go">Me connecter</button></div>'}
  app.innerHTML=h;flash="";
  var go=g("go");if(go)go.onclick=function(){authView(m=="login"?"signup":"login")};
  var fg=g("fg");if(fg)fg.onclick=function(){authView("forgot")};
  var f=g("f"),er=g("er");
  if(m=="login")f.onsubmit=function(ev){ev.preventDefault();var em=g("em").value.trim(),pw=g("pw").value;
    if(!em||!pw){er.textContent="Renseignez votre email et votre mot de passe.";return}
    busy(1);api("/token?grant_type=password",{email:em,password:pw}).then(function(j){setSes(toSes(j));PAGE="demarche";home()}).catch(function(e){busy(0);er.textContent=errMsg(e)})};
  if(m=="signup")f.onsubmit=function(ev){ev.preventDefault();
    var v={prenom:g("pr").value,nom:g("nm").value,age:g("ag").value,email:g("em").value.trim(),tel:g("tl").value,pw:g("pw").value,pw2:g("p2").value,ok:g("ok").checked},msg=val(v);
    if(msg){er.textContent=msg;return}
    busy(1);api("/signup?redirect_to="+RD,{email:v.email,password:v.pw,data:{nom:v.nom.trim(),prenom:v.prenom.trim(),age:+v.age,telephone:v.tel.trim(),consentement:true}}).then(function(j){
      if(j.access_token){setSes(toSes(j));PAGE="demarche";home()}else authView("sent",v.email)}).catch(function(e){busy(0);er.textContent=errMsg(e)})};
  if(m=="forgot")f.onsubmit=function(ev){ev.preventDefault();var em=g("em").value.trim();
    if(!em){er.textContent="Indiquez votre email.";return}
    busy(1);api("/recover?redirect_to="+RD,{email:em}).then(function(){busy(0);er.style.color="var(--ok)";er.textContent="Si un compte existe pour cet email, un lien vient d’être envoyé."}).catch(function(e){busy(0);er.textContent=errMsg(e)})};
  if(m=="newpwd")f.onsubmit=function(ev){ev.preventDefault();var p=g("pw").value;
    if(p.length<8){er.textContent="Le mot de passe doit contenir au moins 8 caractères.";return}
    if(p!==g("p2").value){er.textContent="Les deux mots de passe ne correspondent pas.";return}
    busy(1);api("/user",{password:p},"PUT",(ses()||{}).at).then(function(){home()}).catch(function(e){busy(0);er.textContent=errMsg(e)})};
  if(m=="sent")g("rs").onclick=function(){api("/resend",{type:"signup",email:email}).then(function(){er.textContent="Email renvoyé."}).catch(function(e){er.style.color="var(--ko)";er.textContent=errMsg(e)})};
}
function boot(){
  var h=location.hash;
  if(h.indexOf("access_token=")>-1){
    var p=new URLSearchParams(h.slice(1)),tp=p.get("type"),s={at:p.get("access_token"),rt:p.get("refresh_token"),exp:+p.get("expires_at")||Math.floor(Date.now()/1000)+3600,user:null};
    history.replaceState(null,"",location.pathname+location.search);
    api("/user",null,"GET",s.at).then(function(u){s.user=u;setSes(s);if(tp=="recovery")authView("newpwd");else home()}).catch(function(){authView("login")});return}
  if(h.indexOf("error_description=")>-1){history.replaceState(null,"",location.pathname+location.search);flash="";authView("login");g("er").textContent="Ce lien a expiré ou n’est plus valide : demandez-en un nouveau.";return}
  var s2=ses();
  if(!s2){authView("login");return}
  if(s2.exp-60>Date.now()/1000){home();return}
  api("/token?grant_type=refresh_token",{refresh_token:s2.rt}).then(function(j){setSes(toSes(j));PAGE="demarche";home()}).catch(function(e){if(e&&e.status&&e.status<500){setSes(null);authView("login")}else home()})
}
boot();
