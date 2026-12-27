var tg=window.Telegram&&window.Telegram.WebApp;
if(tg){try{tg.ready();tg.expand();}catch(e){}}
function buzz(s){if(tg&&tg.HapticFeedback)try{s==='ok'?tg.HapticFeedback.notificationOccurred('success'):tg.HapticFeedback.impactOccurred(s||'heavy');}catch(e){}}
function toast(m){var el=document.getElementById('toast');if(!el)return;el.textContent=m;el.classList.remove('hidden');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.add('hidden');},2400);}

var cfg=window.APP_CONFIG||{},ti=0;
function mDate(){var n=new Date(),m=new Date(n.getTime()+(n.getTimezoneOffset()+180)*60000);return m.getFullYear()+'-'+String(m.getMonth()+1).padStart(2,'0')+'-'+String(m.getDate()).padStart(2,'0');}
function gTr(){if(!cfg.dailyTracks)return new Array(cfg.fallbackTrack);var d=mDate(),l=cfg.dailyTracks.filter(function(t){return t.date<=d;});return l.length?l:new Array(cfg.fallbackTrack);}
function setUI(on){document.getElementById('playIcon').textContent=on?'❚❚':'▶';var d=document.getElementById('vinylDisc');on?d.classList.add('spinning'):d.classList.remove('spinning');}

function lTr(i,auto){
  var l=gTr();ti=Math.max(0,Math.min(l.length-1,i));var t=l[ti];
  document.getElementById('trackBadge').textContent=t.label||'Трек дня';
  document.getElementById('trackTitle').textContent=t.title;
  document.getElementById('trackNote').textContent=t.note;
  document.getElementById('prevTrackBtn').disabled=ti<=0;
  document.getElementById('nextTrackBtn').disabled=ti>=l.length-1;
  var c=document.getElementById('vinylCover');
  if(t.cover){c.src='./'+t.cover;c.classList.remove('hidden');c.onerror=function(){c.classList.add('hidden');};}else c.classList.add('hidden');
  setUI(auto);
  if(window.BeatEngine)window.BeatEngine.loadAndPlay('./'+t.file,auto);
}

document.getElementById('playBtn').onclick=function(){
  var t=gTr()[ti];
  if(window.BeatEngine){
    var on=window.BeatEngine.toggle('./'+t.file);
    setUI(on);
  }
};
document.getElementById('prevTrackBtn').onclick=function(){if(ti>0){buzz('medium');lTr(ti-1,true);}};
document.getElementById('nextTrackBtn').onclick=function(){if(ti<gTr().length-1){buzz('medium');lTr(ti+1,true);}};
lTr(gTr().length-1,false);

function sMood(){if(!cfg.moodCheck)return;var k='mood_'+mDate();if(localStorage.getItem(k))return;var c=document.getElementById('moodCard'),o=document.getElementById('moodOptions'),r=document.getElementById('moodReply');document.getElementById('moodQuestion').textContent=cfg.moodCheck.question;o.innerHTML='';r.classList.add('hidden');o.classList.remove('hidden');c.classList.remove('hidden');c.style.opacity='1';cfg.moodCheck.options.forEach(function(x){var b=document.createElement('button');b.type='button';b.className='mood-btn';b.textContent=x.label;b.onclick=function(){buzz('ok');localStorage.setItem(k,x.label);o.classList.add('hidden');r.textContent=x.reply;r.classList.remove('hidden');setTimeout(function(){c.style.opacity='0';setTimeout(function(){c.classList.add('hidden');},400);},2800);};o.appendChild(b);});}
sMood();

var md=document.getElementById('modalOverlay'),tt=null,aid='',al='';
function oMod(id,d,t,x,q){clearInterval(tt);aid=id;al=d;document.getElementById('modalDate').textContent=d;document.getElementById('modalTitle').textContent=t;var m=document.getElementById('modalText'),rb=document.getElementById('modalReplyBox');md.classList.remove('hidden');m.textContent='';if(q){rb.classList.remove('hidden');document.getElementById('modalQuestion').textContent=q;document.getElementById('modalInput').value=localStorage.getItem('ans_'+id)||'';}else rb.classList.add('hidden');var i=0;tt=setInterval(function(){i++;m.textContent=x.slice(0,i);if(i>=x.length)clearInterval(tt);},20);}
document.getElementById('modalClose').onclick=function(){buzz('light');clearInterval(tt);md.classList.add('hidden');};

document.getElementById('modalSendBtn').onclick=function(){
  var v=document.getElementById('modalInput').value.trim();
  if(!v){buzz('light');toast('Напиши пару слов ✨');return;}
  buzz('ok');
  localStorage.setItem('ans_'+aid,v);
  var msg='💌 Ответ ('+al+'):\n'+v;
  var user=(cfg.myUsername||'').replace('@','').trim();

  if(navigator.clipboard&&navigator.clipboard.writeText){
    try{navigator.clipboard.writeText(msg);}catch(e){}
  }

  var tgw=window.Telegram&&window.Telegram.WebApp;
  var directUrl='https://'+'t.me/'+user+'?text='+encodeURIComponent(msg);
  var shareUrl='https://'+'t.me/share/url?url=%20&text='+encodeURIComponent(msg);

  if(user&&user.indexOf('впиши')===-1){
    if(tgw&&tgw.openTelegramLink){
      try{tgw.openTelegramLink(directUrl);}catch(e){tgw.openTelegramLink(shareUrl);}
    }else{
      window.location.href='tg://resolve?domain='+user+'&text='+encodeURIComponent(msg);
    }
  }else{
    toast('Ответ скопирован 🧡 Вставь его в чат!');
  }
};

function rCards(){var g=document.getElementById('cardsGrid');g.innerHTML='';var now=Date.now();(cfg.cards||new Array()).forEach(function(c){var ok=now>=new Date(c.unlockDate).getTime(),op=localStorage.getItem('op_'+c.id)==='1',d=document.createElement('div');d.className='day-card '+(ok?(op?'opened':'unlocked'):'locked');d.innerHTML='<div class="card-icon">'+(ok?(op?'🎄':'🎁'):'🔒')+'</div><div class="card-date">'+c.dateLabel.replace(' декабря',' дек')+'</div><div class="card-sub">'+(ok?'Открыть':'00:00')+'</div>';d.onclick=function(){if(!ok){buzz('light');toast('Откроется '+c.dateLabel+' в 00:00 ✨');return;}buzz('medium');localStorage.setItem('op_'+c.id,'1');rCards();oMod(c.id,c.dateLabel,c.title,c.text,c.question);};g.appendChild(d);});}
rCards();

var tTs=new Date(cfg.targetDate||'2027-01-01T00:00:00+03:00').getTime(),sTs=new Date('2026-12-27T00:00:00+03:00').getTime(),lCnt=-1;
function tick(){var now=Date.now(),df=tTs-now,rd=df<=0;var cnt=(cfg.cards||new Array()).filter(function(c){return now>=new Date(c.unlockDate).getTime();}).length;if(cnt!==lCnt){lCnt=cnt;rCards();}var p=rd?100:Math.max(0,Math.min(100,((now-sTs)/(tTs-sTs))*100));document.getElementById('progressFill').style.width=p.toFixed(1)+'%';var b=document.getElementById('capsuleBtn'),el=document.getElementById('timerDisplay');if(rd){document.getElementById('capsuleLabel').textContent='С Новым 2027 годом! 🎆';el.textContent='00 : 00 : 00 : 00';b.className='capsule-btn ready';b.textContent='🎁 Открыть новогоднюю капсулу';return;}var d=Math.floor(df/86400000),h=Math.floor((df%86400000)/3600000),m=Math.floor((df%3600000)/60000),s=Math.floor((df%60000)/1000);el.textContent=String(d).padStart(2,'0')+' : '+String(h).padStart(2,'0')+' : '+String(m).padStart(2,'0')+' : '+String(s).padStart(2,'0');}
setInterval(tick,250);tick();

document.getElementById('capsuleBtn').onclick=function(){if(Date.now()<tTs){buzz('light');toast('Откроется ровно под бой курантов 🥂');return;}buzz('ok');var f=cfg.finalCapsule||{};oMod('final2027',f.dateLabel||'2027',f.title||'С Новым годом!',f.text||'',f.question);};

var cv=document.getElementById('bgCanvas'),cx=cv.getContext('2d'),W=0,H=0;
function rsz(){W=cv.width=window.innerWidth;H=cv.height=window.innerHeight;}window.onresize=rsz;rsz();
var sn=new Array(),lg=new Array();
for(var i=0;i<36;i++)sn.push({x:Math.random()*W,y:Math.random()*H,r:1.5+Math.random()*2,v:0.5+Math.random()*0.7});
for(var j=0;j<16;j++)lg.push({x:Math.random()*W,y:Math.random()*H,r:34+Math.random()*46,p:Math.random()*6.28,c:j%3});

function draw(ts){
  var t=ts*0.001,be=window.BeatEngine||{pulse:0,vocal:0,step:0,playing:false},bp=be.pulse,vp=be.vocal,st=be.step,pl=be.playing;
  var g=cx.createRadialGradient(W*0.5,H*0.35,10,W*0.5,H*0.5,H*0.9);g.addColorStop(0,'#0a221a');g.addColorStop(1,'#030a08');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  for(var k=0;k<lg.length;k++){var b=lg[k],gp=((k+st)%2===0)?bp:vp,rd=b.r*(1+Math.sin(t*1.6+b.p)*0.1+gp*0.48),al=0.06+gp*0.26,gr=cx.createRadialGradient(b.x,b.y,0,b.x,b.y,rd),cl=b.c===0?'255,209,102':(b.c===1?'230,57,70':'46,196,182');gr.addColorStop(0,'rgba('+cl+','+al.toFixed(3)+')');gr.addColorStop(1,'rgba('+cl+',0)');cx.fillStyle=gr;cx.beginPath();cx.arc(b.x,b.y,rd,0,6.283);cx.fill();}
  var bulbs=14,gy=16;cx.save();cx.strokeStyle='rgba(255,255,255,0.22)';cx.lineWidth=1.5;cx.beginPath();
  for(var x=0;x<=W;x+=10){var wy=gy+Math.sin((x/W)*Math.PI*3)*7;x===0?cx.moveTo(x,wy):cx.lineTo(x,wy);}cx.stroke();
  for(var m=0;m<bulbs;m++){var bx=(W/(bulbs+1))*(m+1),by=gy+Math.sin((bx/W)*Math.PI*3)*7+5,act=((m+st)%3===0),gl=pl?(act?(0.45+bp*0.55):0.22):(0.35+0.25*Math.sin(t*2.5+m)),bc=m%3===0?'255,209,102':(m%3===1?'230,57,70':'46,196,182');cx.shadowColor='rgba('+bc+',1)';cx.shadowBlur=act&&pl?(16+bp*20):8;cx.fillStyle='rgba('+bc+','+gl.toFixed(2)+')';cx.beginPath();cx.arc(bx,by,act&&pl?(4.5+bp*2.5):3.5,0,6.283);cx.fill();}cx.restore();
  cx.save();cx.shadowColor='#ffd166';cx.shadowBlur=12+(bp+vp)*18;cx.beginPath();
  for(var s=0;s<=45;s++){var r=s/45,x=r*W,fdw=Math.sin(r*3.14159),y=(H-135)+Math.sin(r*9+t*(pl?6.5:2))*(pl?(6+vp*30):5)*fdw;s===0?cx.moveTo(x,y):cx.lineTo(x,y);}cx.lineWidth=2.2+bp*1.2;cx.strokeStyle='rgba(255,209,102,'+Math.min(1,0.5+vp*0.5).toFixed(2)+')';cx.stroke();cx.restore();
  cx.fillStyle='rgba(255,250,240,0.75)';
  for(var q=0;q<sn.length;q++){var p=sn[q];p.y+=p.v*(1+bp*0.85);p.x+=Math.sin(t+p.y*0.02)*0.35;if(p.y>H){p.y=-5;p.x=Math.random()*W;}cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.283);cx.fill();}
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
