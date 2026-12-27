var tg=window.Telegram&&window.Telegram.WebApp;
if(tg){try{tg.ready();tg.expand();}catch(e){}}
function buzz(s){if(tg&&tg.HapticFeedback)try{s==='ok'?tg.HapticFeedback.notificationOccurred('success'):tg.HapticFeedback.impactOccurred(s||'medium');}catch(e){}}
function toast(m){var el=document.getElementById('toast');if(!el)return;el.textContent=m;el.classList.remove('hidden');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.add('hidden');},2400);}

var cfg=window.APP_CONFIG||{},adm=!!cfg.previewAll;
var ab=document.createElement('button');ab.type='button';
ab.textContent=adm?'🔓 Админ: ВСЁ ОТКРЫТО':'⚙️ Админ: ПО ВРЕМЕНИ';
ab.style.cssText='position:fixed;bottom:14px;right:14px;z-index:99;background:rgba(255,209,102,0.22);border:1px solid #ffd166;color:#ffe8a3;font-size:11px;padding:6px 11px;border-radius:12px';
if(cfg.adminBtn===false)ab.style.display='none';
document.body.appendChild(ab);

var au=document.createElement('audio');au.loop=true;au.preload='auto';au.setAttribute('playsinline','');au.setAttribute('webkit-playsinline','');document.body.appendChild(au);
var trackMap={'music28.mp3':{bpm:132,drop:7.2,power:0.85},'nusic29.mp3':{bpm:140,drop:11.5,power:1.0},'music30.mp3':{bpm:128,drop:28.0,power:0.95},'music31.mp3':{bpm:126,drop:15.2,power:0.9},'music2027.mp3':{bpm:130,drop:17.0,power:0.95}};
var ti=0,pl=false,bp=0,lb=0,curFile='music28.mp3';

function mDate(){var n=new Date(),m=new Date(n.getTime()+(n.getTimezoneOffset()+180)*60000);return m.getFullYear()+'-'+String(m.getMonth()+1).padStart(2,'0')+'-'+String(m.getDate()).padStart(2,'0');}
function gTracks(){if(!cfg.dailyTracks)return new Array(cfg.fallbackTrack);if(adm)return cfg.dailyTracks;var d=mDate(),l=cfg.dailyTracks.filter(function(t){return t.date<=d;});return l.length?l:new Array(cfg.fallbackTrack);}
function pUI(s){pl=s;document.getElementById('playIcon').textContent=s?'❚❚':'▶';var d=document.getElementById('vinylDisc');s?d.classList.add('spinning'):d.classList.remove('spinning');}
function pAu(){var fb=(cfg.fallbackTrack&&cfg.fallbackTrack.file)||'music28.mp3',p=au.play();if(p&&p.then)p.then(function(){pUI(true);}).catch(function(){if(au.src.indexOf(fb)===-1){au.src='./'+fb;curFile=fb;au.play().then(function(){pUI(true);}).catch(function(){toast('Нажми ещё раз ▶ 🎵');});}else toast('Нажми ещё раз ▶ 🎵');});}
function lTr(i,a){var l=gTracks();ti=Math.max(0,Math.min(l.length-1,i));var t=l[ti];curFile=t.file;document.getElementById('trackBadge').textContent=t.label||'Трек дня';document.getElementById('trackTitle').textContent=t.title;document.getElementById('trackNote').textContent=t.note;document.getElementById('prevTrackBtn').disabled=ti<=0;document.getElementById('nextTrackBtn').disabled=ti>=l.length-1;var c=document.getElementById('vinylCover');if(t.cover){c.src='./'+t.cover;c.classList.remove('hidden');c.onerror=function(){c.classList.add('hidden');};}else c.classList.add('hidden');au.pause();pUI(false);au.src='./'+t.file;au.onerror=function(){var fb=(cfg.fallbackTrack&&cfg.fallbackTrack.file)||'music28.mp3';if(au.src.indexOf(fb)===-1){au.src='./'+fb;curFile=fb;if(a)pAu();}};if(a)pAu();}

document.getElementById('playBtn').onclick=function(){buzz('heavy');au.paused?pAu():(au.pause(),pUI(false));};
document.getElementById('prevTrackBtn').onclick=function(){if(ti>0){buzz('medium');lTr(ti-1,true);}};
document.getElementById('nextTrackBtn').onclick=function(){if(ti<gTracks().length-1){buzz('medium');lTr(ti+1,true);}};
lTr(adm?0:gTracks().length-1,false);

function sMood(){if(!cfg.moodCheck)return;var k='mood_'+mDate();if(localStorage.getItem(k)&&!adm)return;var c=document.getElementById('moodCard'),o=document.getElementById('moodOptions'),r=document.getElementById('moodReply');document.getElementById('moodQuestion').textContent=cfg.moodCheck.question;o.innerHTML='';r.classList.add('hidden');o.classList.remove('hidden');c.classList.remove('hidden');c.style.opacity='1';cfg.moodCheck.options.forEach(function(x){var b=document.createElement('button');b.type='button';b.className='mood-btn';b.textContent=x.label;b.onclick=function(){buzz('ok');localStorage.setItem(k,x.label);o.classList.add('hidden');r.textContent=x.reply;r.classList.remove('hidden');setTimeout(function(){c.style.opacity='0';setTimeout(function(){c.classList.add('hidden');},400);},2800);};o.appendChild(b);});}
sMood();

var md=document.getElementById('modalOverlay'),tt=null,aid='',al='';
function oMod(id,d,t,x,q){clearInterval(tt);aid=id;al=d;document.getElementById('modalDate').textContent=d;document.getElementById('modalTitle').textContent=t;var m=document.getElementById('modalText'),rb=document.getElementById('modalReplyBox');md.classList.remove('hidden');m.textContent='';if(q){rb.classList.remove('hidden');document.getElementById('modalQuestion').textContent=q;document.getElementById('modalInput').value=localStorage.getItem('ans_'+id)||'';}else rb.classList.add('hidden');var i=0;tt=setInterval(function(){i++;m.textContent=x.slice(0,i);if(i>=x.length)clearInterval(tt);},20);}
document.getElementById('modalClose').onclick=function(){buzz('light');clearInterval(tt);md.classList.add('hidden');};
document.getElementById('modalSendBtn').onclick=function(){var v=document.getElementById('modalInput').value.trim();if(!v){buzz('light');toast('Напиши пару слов ✨');return;}buzz('ok');localStorage.setItem('ans_'+aid,v);var msg='💌 Ответ ('+al+'):\n'+v;if(cfg.myUsername&&cfg.myUsername.indexOf('впиши')===-1){var u='https://'+'t.me/'+cfg.myUsername+'?text='+encodeURIComponent(msg);tg&&tg.openTelegramLink?tg.openTelegramLink(u):window.open(u,'_blank');}else toast('Ответ сохранён 🧡');};

function rCards(){var g=document.getElementById('cardsGrid');g.innerHTML='';var now=Date.now();(cfg.cards||new Array()).forEach(function(c){var ok=adm||now>=new Date(c.unlockDate).getTime(),op=localStorage.getItem('op_'+c.id)==='1',d=document.createElement('div');d.className='day-card '+(ok?(op?'opened':'unlocked'):'locked');d.innerHTML='<div class="card-icon">'+(ok?(op?'🎄':'🎁'):'🔒')+'</div><div class="card-date">'+c.dateLabel.replace(' декабря',' дек')+'</div><div class="card-sub">'+(ok?'Открыть':'00:00')+'</div>';d.onclick=function(){if(!ok){buzz('light');toast('Откроется '+c.dateLabel+' в 00:00 ✨');return;}buzz('medium');localStorage.setItem('op_'+c.id,'1');rCards();oMod(c.id,c.dateLabel,c.title,c.text,c.question);};g.appendChild(d);});}
rCards();

var tTs=new Date(cfg.targetDate||'2027-01-01T00:00:00+03:00').getTime(),sTs=new Date('2026-12-27T00:00:00+03:00').getTime();
function tick(){var now=Date.now(),df=tTs-now,rd=df<=0,p=rd?100:Math.max(0,Math.min(100,((now-sTs)/(tTs-sTs))*100));document.getElementById('progressFill').style.width=p.toFixed(1)+'%';var b=document.getElementById('capsuleBtn'),el=document.getElementById('timerDisplay');if(rd){document.getElementById('capsuleLabel').textContent='С Новым 2027 годом! 🎆';el.textContent='00 : 00 : 00 : 00';b.className='capsule-btn ready';b.textContent='🎁 Открыть новогоднюю капсулу';return;}var d=Math.floor(df/86400000),h=Math.floor((df%86400000)/3600000),m=Math.floor((df%3600000)/60000),s=Math.floor((df%60000)/1000);el.textContent=String(d).padStart(2,'0')+' : '+String(h).padStart(2,'0')+' : '+String(m).padStart(2,'0')+' : '+String(s).padStart(2,'0');b.className=adm?'capsule-btn ready':'capsule-btn locked';b.textContent=adm?'🎁 Открыть капсулу 2027 (Админ)':'🔒 Откроется в 00:00 1 января';}
setInterval(tick,250);tick();

document.getElementById('capsuleBtn').onclick=function(){if(!adm&&Date.now()<tTs){buzz('light');toast('Откроется ровно под бой курантов 🥂');return;}buzz('ok');var f=cfg.finalCapsule||{};oMod('final2027',f.dateLabel||'2027',f.title||'С Новым годом!',f.text||'',f.question);};
ab.onclick=function(){adm=!adm;buzz('heavy');ab.textContent=adm?'🔓 Админ: ВСЁ ОТКРЫТО':'⚙️ Админ: ПО ВРЕМЕНИ';toast(adm?'Все дни, треки и капсула открыты ✨':'Строгий режим по времени Минска 🔒');lTr(adm?0:gTracks().length-1,pl);rCards();tick();if(adm)sMood();};

var cv=document.getElementById('bgCanvas'),cx=cv.getContext('2d'),W=0,H=0;
function rsz(){W=cv.width=window.innerWidth;H=cv.height=window.innerHeight;}window.onresize=rsz;rsz();
var sn=new Array(),lg=new Array();
for(var i=0;i<38;i++)sn.push({x:Math.random()*W,y:Math.random()*H,r:1.5+Math.random()*2,v:0.5+Math.random()*0.7});
for(var j=0;j<16;j++)lg.push({x:Math.random()*W,y:Math.random()*H,r:35+Math.random()*45,p:Math.random()*6.28,c:j%3});

function draw(ts){
  var t=ts*0.001,mp=trackMap[curFile]||{bpm:130,drop:8,power:0.9};
  if(pl&&!au.paused){
    var ct=au.currentTime||0;
    if(ct>=mp.drop){
      var bps=mp.bpm/60,ph=((ct-mp.drop)*bps)%1,bar=Math.floor((ct-mp.drop)*bps)%4;
      if(ph<0.16&&ts-lb>(60000/mp.bpm)*0.8){lb=ts;buzz(bar===0||bar===2?'medium':'light');}
      bp=Math.max(0,1-ph*2.2)*mp.power;
    }else bp=0.18+0.15*Math.sin(ct*3.5);
  }else bp*=0.85;

  var g=cx.createRadialGradient(W*0.5,H*0.35,10,W*0.5,H*0.5,H*0.9);g.addColorStop(0,'#0a221a');g.addColorStop(1,'#030a08');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  for(var k=0;k<lg.length;k++){var b=lg[k],gp=(k%2===0)?bp:(bp*0.65),rd=b.r*(1+Math.sin(t*1.6+b.p)*0.12+gp*0.35),al=0.10+Math.sin(t*2.1+b.p)*0.04+gp*0.18,gr=cx.createRadialGradient(b.x,b.y,0,b.x,b.y,rd),cl=b.c===0?'255,209,102':(b.c===1?'230,57,70':'46,196,182');gr.addColorStop(0,'rgba('+cl+','+al.toFixed(3)+')');gr.addColorStop(1,'rgba('+cl+',0)');cx.fillStyle=gr;cx.beginPath();cx.arc(b.x,b.y,rd,0,6.283);cx.fill();}
  cx.save();cx.shadowColor='#ffd166';cx.shadowBlur=12+bp*18;cx.beginPath();
  for(var s=0;s<=45;s++){var r=s/45,x=r*W,fd=Math.sin(r*3.14159),y=(H-135)+Math.sin(r*9+t*(pl?6.5:2))*(pl?(8+bp*26):5)*fd;s===0?cx.moveTo(x,y):cx.lineTo(x,y);}
  cx.lineWidth=2.2+bp*0.8;cx.strokeStyle='rgba(255,209,102,'+(0.55+bp*0.45).toFixed(2)+')';cx.stroke();cx.restore();
  cx.fillStyle='rgba(255,250,240,0.75)';
Используйте код с осторожностью.
for(var q=0;q<sn.length;q++){var p=sn[q];p.y+=p.v*(1+bp0.65);p.x+=Math.sin(t+p.y0.02)*0.35;if(p.y>H){p.y=-5;p.x=Math.random()*W;}cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.283);cx.fill();}
requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
