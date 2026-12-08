(function(){
'use strict';

/* ===== STATE ===== */
var S={l:1,x:0,xp:50,f:12400,r:5,u:100,b:0,f2:0,
  sk:{destruction:{l:1,x:0},restoration:{l:1,x:0},networking:{l:1,x:0},automation:{l:0,x:0},economics:{l:0,x:0}},
  un:['help','status','destroy','restore','f5','phone','connect','deploy','scan']};

try{var s=localStorage.getItem('f5r');if(s){var o=JSON.parse(s);for(var k in o)S[k]=o[k];}}catch(e){}

var mode='phone',pO=false,tO=false;

function save(){try{localStorage.setItem('f5r',JSON.stringify(S));}catch(e){}}

/* ===== HUD ===== */
function uHUD(){
  var hl=document.getElementById('hl');
  var hx=document.getElementById('hx');
  var hu=document.getElementById('hu');
  if(!hl||!hx||!hu) return;
  hl.textContent='LVL '+S.l;
  hx.style.width=Math.round(S.x/S.xp*100)+'%';
  hu.textContent=S.u+'% UP';
  hu.className=S.u<30?'hud-up danger':'hud-up';
}

/* ===== TERMINAL OUTPUT ===== */
function tlog(msg,cls){
  var d=document.createElement('div');
  d.className='tl'+(cls?' '+cls:'');
  d.textContent=msg;
  document.getElementById('tbdy').appendChild(d);
  var t=document.getElementById('tbdy');
  t.scrollTop=t.scrollHeight;
}

/* ===== PHONE LOG ===== */
function plog(msg){
  var d=document.createElement('div');
  d.className='ple';
  d.innerHTML='<span>[PH]</span> '+msg;
  var c=document.getElementById('pl');
  c.insertBefore(d,c.firstChild);
  while(c.children.length>12) c.removeChild(c.lastChild);
}

/* ===== SWIPE HANDLER ===== */
var sy=0;
document.addEventListener('touchstart',function(e){sy=e.touches[0].clientY;},{passive:true});
document.addEventListener('touchend',function(e){
  var d=sy-e.changedTouches[0].clientY;
  if(Math.abs(d)>40){
    if(d>0 && !pO && !tO) doPhone();
    else if(d>0 && pO){doPhoneClose();doTerm();}
    else if(d<0){doPhoneClose();doTermClose();}
  }
},{passive:true});

/* ===== TAP TO DAMAGE ===== */
document.addEventListener('click',function(e){
  if(tO||pO) return;
  var t=e.target;
  if(t.closest('#welcome')||t.closest('#hud')||t.closest('#phone')||t.closest('#terminal')||t.id==='startBtn'||t.closest('#startBtn')) return;
  if(Math.random()<.15){
    t.classList.add('shake');
    setTimeout(function(){t.classList.remove('shake');},250);
  }
  addXP(1,'destruction');
});

/* ===== TERMINAL INPUT ===== */
var tEl=document.getElementById('tbin');
if(tEl){
  tEl.addEventListener('keydown',function(e){
    if(e.key==='Enter'){
      var v=this.value.trim();
      if(v){runCmd(v);this.value='';}
      this.focus();
    }
  });
}

/* ===== COMMANDS ===== */
var cmds={
  help:{a:function(){return'Commands:\n  destroy [el] - break element\n  restore [p]  - fix damage\n  deploy [n]   - deploy product\n  scan         - find vulns\n  status       - company status\n  phone        - open phone\n  terminal     - open terminal\n  connect      - link phone+terminal\n  f5           - full reload\n  clear        - clear terminal';}},
  status:{a:function(){return'=== NexusShield ===\nLVL '+S.l+' (XP '+S.x+'/'+S.xp+')\nFunds: $'+S.f.toLocaleString()+'\nReputation: '+S.r+'\nUptime: '+S.u+'%\nBreaks: '+S.b+' | Fixes: '+S.f2+'\nSkills: D:'+S.sk.destruction.l+' R:'+S.sk.restoration.l+' N:'+S.sk.networking.l+' A:'+S.sk.automation.l;}},
  destroy:{a:function(a){
    var tag=a[0]||'random';
    var els=tag==='random'?document.querySelectorAll('button,a,.card,section,h1,p'):document.querySelectorAll(tag);
    if(!els.length)return'No elements found.';
    var t=els[Math.floor(Math.random()*els.length)];
    t.style.opacity='.25';t.style.transform='rotate('+(Math.random()*15-7.5)+'deg)';t.classList.add('shake');
    S.b++;addXP(5,'destruction');S.u=Math.max(0,S.u-2);uHUD();
    return'💥 Destroyed '+t.tagName+' — Uptime: '+S.u+'%';
  }},
  restore:{a:function(){
    var d=document.querySelectorAll('[style*="opacity: 0"]');
    if(!d.length)return'No damage found.';
    for(var i=0;i<d.length;i++){d[i].style.opacity='';d[i].style.transform='';d[i].classList.remove('shake');}
    S.f2++;addXP(10,'restoration');S.u=Math.min(100,S.u+5);uHUD();
    return'🔧 Restored '+d.length+' elements — Uptime: '+S.u+'%';
  }},
  scan:{a:function(){
    var v=['XSS in contact form','CSRF missing on deploy','SQLi in search','Weak SSL on 443','Outdated jquery@2.1.4'];
    var c=Math.floor(Math.random()*3)+1;
    return'🔍 '+c+' vulns found\n'+v.slice(0,c).map(function(x){return'  ⚠ '+x;}).join('\n');
  }},
  deploy:{a:function(a){
    var P={goscan:{c:2000},website:{c:5000},gmail:{c:1000}};
    var p=P[a[0]||''];if(!p)return'Options: goscan(2k), website(5k), gmail(1k)';
    if(S.f<p.c)return'❌ Need $'+p.c.toLocaleString()+', have $'+S.f.toLocaleString();
    S.f-=p.c;S.r+=2;addXP(15,'automation');uHUD();
    return'✅ Deployed '+a[0]+' — Funds: $'+S.f.toLocaleString();
  }},
  connect:{a:function(){
    var m=document.getElementById('modeInd');m.className='mc';m.textContent='CONNECTED';
    setTimeout(function(){m.className='mt';m.textContent='TERMINAL';},1500);
    return'🔗 Phone↔Terminal connected!';
  }},
  f5:{a:function(){S.f2++;addXP(15,'restoration');S.u=100;uHUD();return'🔄 Reloaded — Uptime 100%';}},
  phone:{a:function(){doPhone();return'📱 Phone opened';}},
  terminal:{a:function(){doTerm();return'💻 Terminal opened';}},
  clear:{a:function(){document.getElementById('tbdy').innerHTML='';return'';}}
};

/* ===== RUN COMMAND ===== */
function runCmd(str){
  str=str.toLowerCase().trim();
  if(str==='clear'){document.getElementById('tbdy').innerHTML='';return;}
  var parts=str.split(' '),cmd=parts[0],args=parts.slice(1);
  if(!S.un.includes(cmd)){tlog('"'+cmd+'" not unlocked. Level up.','tw');return;}
  var c=cmds[cmd];if(!c){tlog('Unknown: '+cmd,'te');tlog('Type "help"','');return;}
  var r=c.a(args);
  tlog('$ '+str,'ti');
  if(r&&r!==''){
    var cl='';if(r.indexOf('❌')>=0)cl='te';else if(r.indexOf('💥')>=0)cl='tw';else if(r.indexOf('✅')>=0)cl='to';
    tlog(r,cl);
    if(mode==='connected')plog(str.substring(0,20));
  }
}

/* ===== ADD XP ===== */
function addXP(n,st){
  S.x+=n;
  if(S.sk[st]){S.sk[st].x+=n;if(S.sk[st].x>=50){S.sk[st].x=0;S.sk[st].l++;tlog(st.charAt(0).toUpperCase()+st.slice(1)+' → '+S.sk[st].l,'to');}}
  if(S.x>=S.xp){S.x=0;S.l++;S.xp=Math.floor(S.xp*1.5);
    var U={2:['hire','buy'],3:['sell','hack'],4:['automate'],5:['deploy_all']};
    if(U[S.l]){U[S.l].forEach(function(c){if(!S.un.includes(c))S.un.push(c);});
      tlog('LEVEL UP! '+S.l+' — New commands!','to');}
  }
  uHUD();save();
}

/* ===== PHONE ACTIONS ===== */
function phAct(type){
  if(type==='font'){
    var sz=[12,14,16,20,28],cur=parseInt(getComputedStyle(document.body).fontSize)||16,
        idx=sz.indexOf(cur),nx=sz[idx>=0?Math.min(idx+1,sz.length-1):1];
    document.body.style.fontSize=nx+'px';plog('Font → '+nx+'px');addXP(2,'destruction');
  }else if(type==='color'){
    var ts=[['#00d4ff','#7c3aed'],['#ff006e','#ffbe0b'],['#8338ec','#3a86ff'],['#06d6a0','#118ab2'],['#ef476f','#ffd166']],
        t=ts[Math.floor(Math.random()*ts.length)];
    plog('Theme → '+t[0]);addXP(2,'destruction');
  }else if(type==='layout'){
    var els=document.querySelectorAll('div,section,main');
    if(els.length){var e=els[Math.floor(Math.random()*els.length)];e.style.margin=e.style.margin?'':'2rem';plog('Layout → '+e.tagName);addXP(2,'destruction');}
    else plog('No elements');
  }else if(type==='break'){
    var els=document.querySelectorAll('button,a,div,section');
    if(els.length){var t=els[Math.floor(Math.random()*els.length)];t.classList.add('shake');setTimeout(function(){t.classList.remove('shake');},250);plog('Broken → '+t.tagName);addXP(2,'destruction');}
    else plog('None found');
  }
}

/* ===== PANEL CONTROLS ===== */
function doPhone(){pO=true;tO=false;document.getElementById('phone').classList.add('show');document.getElementById('terminal').style.display='none';var m=document.getElementById('modeInd');m.className='mp';m.textContent='PHONE';}
function doPhoneClose(){pO=false;document.getElementById('phone').classList.remove('show');if(!tO){var m=document.getElementById('modeInd');m.className='mp';m.textContent='PHONE';}}
function doTerm(){tO=true;pO=false;var t=document.getElementById('terminal');t.style.display='flex';t.classList.add('show');document.getElementById('phone').classList.remove('show');var m=document.getElementById('modeInd');m.className='mt';m.textContent='TERMINAL';setTimeout(function(){document.getElementById('tbin').focus();},80);}
function closeT(){doTermClose();}
function doTermClose(){tO=false;document.getElementById('terminal').classList.remove('show');setTimeout(function(){document.getElementById('terminal').style.display='none';},250);}

/* ===== START GAME ===== */
document.getElementById('startBtn').addEventListener('click',function(){
  var w=document.getElementById('welcome');
  var ga=document.getElementById('gameArea');
  if(w){w.classList.add('hidden');}
  if(ga){ga.style.display='block';}
  var hud=document.getElementById('hud');
  var mi=document.getElementById('modeInd');
  if(hud) hud.style.display='flex';
  if(mi) mi.style.display='block';
  uHUD();
  tlog('Welcome to NexusShield Terminal','to');
  tlog('Type "help" for commands or swipe up for controls','ti');
  tlog('Tap any card on the website to damage it!','ti');
  save();
});

/* ===== AUTO-START ===== */
if(localStorage.getItem('f5r_st')){
  var w=document.getElementById('welcome');
  var ga=document.getElementById('gameArea');
  if(w){w.classList.add('hidden');}
  if(ga){ga.style.display='block';}
  var hud=document.getElementById('hud');
  var mi=document.getElementById('modeInd');
  if(hud) hud.style.display='flex';
  if(mi) mi.style.display='block';
  uHUD();
}

console.log('F5 Reload initialized');

})();
