import {svg} from "./type.js";
const $=i=>document.getElementById(i),B=document.body,Q=new URLSearchParams(location.search),CAP=Q.has("capture");
const fail=t=>{$("mt").innerHTML=t+' <a href="https://github.com/varrasy1">github.com/varrasy1</a>'};
let core,hero,game,au;
try{if(!document.createElement("canvas").getContext("webgl2"))throw Error("webgl2");core=await import("./core.js");hero=await import("./hero.js");game=await import("./game.js");au=await import("./audio.js")}catch(e){fail("This game needs WebGL 2, and it did not start here.");throw e}
const {view,size,canvas}=core,mq=matchMedia("(prefers-reduced-motion:reduce)");let calm=mq.matches;mq.addEventListener?.("change",()=>{calm=mq.matches;game.setCalm(calm)});game.setCalm(calm);
const load=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let AUTO=Q.has("auto"),best=+load("varrasy.best",0)||0,runs=0,mode="title",clock=.2,wt=0,fadeTo=1,next=null,g=null;const nf=new Intl.NumberFormat("en-US"),say=t=>$("live").textContent=t;
$("t1").innerHTML=svg("BREAK THE CHART");$("p1").innerHTML='<span class="sr">Paused</span>'+svg("PAUSED");
/* ---------- on-screen numbers ---------- */
const HORN='<svg viewBox="0 0 60 44"><path d="M4 40C2 20 12 6 34 4l22-2C44 8 36 16 34 26c-1 8-6 14-14 16z"/></svg>';
const C=hero.candles,hi=Math.max(...C.map(c=>c[2])),lo=Math.min(...C.map(c=>c[3])),Y=v=>(hi-v)/(hi-lo)*56;
$("map").innerHTML=`<svg viewBox="0 0 ${C.length*11} 68">${C.map(([,o,h,l,c],i)=>`<g><rect x="${i*11+4}" y="${Y(h)}" width="1.6" height="${Y(l)-Y(h)}"/><rect x="${i*11+1}" y="${Y(Math.max(o,c))}" width="7.6" height="${Math.max(1.5,Math.abs(Y(o)-Y(c)))}"/></g>`).join("")}<path id="cur" d="M0 60l6 8h-12z"/></svg>`;let sN=-1;const mg=[...$("map").querySelectorAll("g")];
const MO="JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" "),day=i=>`${C[i][0].slice(8)} ${MO[+C[i][0].slice(5,7)-1]} <b>${C[i][4].toFixed(2)}</b>`;
let sS=-1,sC=-1,sH=-1,shown=0;function hud(){shown+=(g.score-shown)*.22;if(g.score-shown<1)shown=g.score;const s=Math.round(shown);if(s!==sS){sS=s;$("score").innerHTML=svg(s)}if(g.combo!==sC){sC=g.combo;const c=$("combo");c.innerHTML=sC>1?svg("X"+Math.min(sC,9)):"";c.classList.remove("b");void c.offsetWidth;c.classList.add("b")}
  if(g.hp!==sH){sH=g.hp;$("hp").innerHTML=[0,1,2].map(i=>i<sH?HORN:HORN.replace("<svg",'<svg class="x"')).join("")}const b=$("chg").querySelector("b");b.style.transform=`scaleX(${g.ch.toFixed(3)})`;$("chg").classList.toggle("full",g.on);$("bc").classList.toggle("on",g.on);const n=g.rows.findIndex(r=>!r.st);if(n!==sN){sN=n;$("cur").style.display=n<0?"none":"";if(n>=0){$("cur").setAttribute("transform",`translate(${n*11+4.8} 0)`);mg[n].setAttribute("class","n")}}if(tip&&(g.real>3.2)){tip=false;$("tip").classList.remove("on")}}
const pop=(t,c="",sub="")=>{const p=$("pop");p.className=c;p.innerHTML=svg(t)+(sub?`<p>${sub}</p>`:"")};let tip=false;
function ev(n,a){if(n==="smash"){au.play("smash",a.big?1:.75);pop("+"+a.pts,a.r.up?"up":"",day(a.r.i)+(a.dead?"<i>Dead centre +25%</i>":""));mg[a.r.i].setAttribute("class","s "+(a.r.up?"up":"dn"))}else if(n==="pass")mg[a.i].setAttribute("class","m");
  else if(n==="iron"){au.play("iron");pop("IRON","bad")}else if(n==="close"){pop("+"+a,"up","<i>Close call</i>")}else if(n==="lost")pop("COMBO LOST","bad");else if(n==="hoof")au.play("hoof",a);else if(n==="charge")au.play("charge");
  else if(n==="dead")over(false);else if(n==="wall")over(true)}
/* ---------- flow ---------- */
const show=(id,v)=>{const e=$(id);e.hidden=false;e.classList.toggle("off",!v);e.inert=!v};show("end",false);
function begin(){if(mode!=="title"&&mode!=="over")return;au.wake();if(!ready){queued=true;$("go").textContent="Loading";return}show("title",false);show("end",false);$("pop").innerHTML="";canvas.focus({preventScroll:true});say("Run started");if(calm){fadeOut(run);mode="launch";return}
  const a=hero.poseAt(clock),b=hero.poseAt(3.95);hero.blend.d={};for(const n of hero.PARTS)hero.blend.d[n]=a[n]-b[n];hero.blend.a=1;clock=3.95;mode="launch"}
function run(){runs++;hero.setWord("VARRASY");g=game.start(CAP?1:runs+(+load("varrasy.seed",0)||0),ev);save("varrasy.seed",runs%97);shown=0;sS=sC=sH=sN=-1;tip=runs===1&&!CAP;$("tip").classList.toggle("on",tip);mg.forEach(e=>e.removeAttribute("class"));mode="run";B.classList.add("run");view.fade=0;fadeTo=1;hud()}
const fadeOut=f=>{fadeTo=0;next=f};
function over(won){const s=g.score,rec=s>best;if(rec&&!AUTO){best=s;save("varrasy.best",s)}B.classList.remove("run");release();
  $("e1").innerHTML=`<span class="sr">${won?"Chart broken":"The iron won"}</span>`+svg(won?"CHART BROKEN":"THE IRON WON");
  $("e2").textContent=`${g.reds} red ${g.reds===1?"day":"days"} smashed. Best combo ${g.best}. ${won&&g.hp?`${g.hp} ${g.hp===1?"horn":"horns"} left, +${nf.format(g.hp*2500)}. `:""}${rec&&!AUTO?"New best score.":best?"Best score "+nf.format(best)+".":""}`;say(`${won?"Chart broken":"The iron won"}. Score ${nf.format(s)}. ${$("e2").textContent}`);
  const settle=()=>{hero.setWord(String(s));view.fade=calm?0:won?1:0;fadeTo=1;clock=won&&!calm?hero.HITT:.2;mode="over";hero.blend.a=0;setTimeout(()=>{if(mode==="over"){show("end",true);$("again").focus({preventScroll:true})}},won&&!calm?2100:700)};
  if(won&&!calm){au.play("wall");settle()}else{if(won)au.play("wall");mode="fall";fadeOut(settle)}}
function pause(v=mode==="run"){if(v&&mode==="run"){mode="pause";B.classList.remove("run");B.classList.add("paused");$("pause").hidden=false;release();au.sleep();$("res").focus({preventScroll:true})}else if(!v&&mode==="pause"){mode="run";B.classList.add("run");B.classList.remove("paused");$("pause").hidden=true;au.wake();canvas.focus({preventScroll:true})}}
$("go").onclick=$("again").onclick=begin;$("res").onclick=()=>pause(false);$("rst").onclick=()=>{pause(false);$("pop").innerHTML="";run();view.fade=0};$("bp").onclick=()=>pause(true);
const ic=()=>{const m=au.isMuted();$("bm").innerHTML=`<svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3z"/>${m?'<path d="M17 9l5 6M22 9l-5 6"/>':'<path d="M17 8q3 4 0 8"/>'}</svg>`;$("bm").setAttribute("aria-pressed",m)};ic();$("bp").innerHTML='<svg viewBox="0 0 24 24"><path d="M8 4v16M16 4v16"/></svg>';
const mute=()=>{au.mute(!au.isMuted());ic();say(au.isMuted()?"Sound off":"Sound on")};$("bm").onclick=()=>{au.wake();mute();if(mode==="run")canvas.focus({preventScroll:true})};
/* ---------- input ---------- */
const K=new Set(),I=game.inp,LEFT=["ArrowLeft","KeyA"],RIGHT=["ArrowRight","KeyD"];let bt=false,ph=false,drag=null;
const upd=()=>{const l=LEFT.some(k=>K.has(k)),r=RIGHT.some(k=>K.has(k));I.steer=(r?1:0)-(l?1:0);if(l||r)I.to=null;I.charge=K.has("Space")||bt||ph};
function release(){K.clear();bt=ph=false;drag=null;I.to=null;upd()}
addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==="KeyM"&&!e.repeat)return mute();if(e.code==="KeyP"||e.code==="Escape"){if(!e.repeat){mode==="pause"?pause(false):pause(true)}return}
  if(mode==="run"){if(e.code==="Space"&&e.target.closest?.("#tools"))return;if([...LEFT,...RIGHT,"Space","ArrowUp","ArrowDown"].includes(e.code)){e.preventDefault();K.add(e.code);upd()}}else if(e.repeat&&(e.code==="Space"||e.code==="Enter"))e.preventDefault();
  if(mode==="pause"&&e.code==="Tab"){const f=[...$("pause").querySelectorAll("button,a")],i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}});
addEventListener("keyup",e=>{K.delete(e.code);if(mode==="run")upd()});
canvas.addEventListener("pointerdown",e=>{if(mode!=="run"||drag)return;au.wake();try{canvas.setPointerCapture(e.pointerId)}catch{}drag={id:e.pointerId,x:e.clientX,y:e.clientY,gx:g.x,mv:0,t:performance.now()};e.preventDefault()});
canvas.addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.id||mode!=="run")return;const dx=e.clientX-drag.x;if(Math.abs(dx)>12)drag.mv=1;if(drag.mv){I.to=Math.max(-3.6,Math.min(3.6,drag.gx-dx/Math.min(innerWidth,620)*11))}});
const up=e=>{if(drag&&e.pointerId===drag.id){drag=null;ph=false;if(I.to!=null)I.to=null;upd()}};canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",up);canvas.addEventListener("contextmenu",e=>e.preventDefault());
const bc=$("bc");bc.addEventListener("pointerdown",e=>{e.preventDefault();bt=true;try{bc.setPointerCapture(e.pointerId)}catch{}upd()});for(const n of["pointerup","pointercancel","lostpointercapture"])bc.addEventListener(n,()=>{bt=false;upd()});bc.addEventListener("contextmenu",e=>e.preventDefault());
addEventListener("blur",()=>!CAP&&pause(true));document.addEventListener("visibilitychange",()=>{if(document.hidden)pause(true)});
/* ---------- loop ---------- */
const dims=()=>CAP&&Q.get("w")?[+Q.get("w"),+Q.get("h")]:[innerWidth,innerHeight];
function resize(){const[w,h]=dims();size(w,h,CAP?1:undefined);hero.frame(w,h);game.frame(w,h)}addEventListener("resize",()=>{resize();render()});
const render=()=>mode==="run"||mode==="pause"||mode==="fall"?game.draw():hero.draw(clock,wt,calm);
function tick(dt){wt+=dt;view.fade+=Math.sign(fadeTo-view.fade)*Math.min(Math.abs(fadeTo-view.fade),dt*3.2);if(fadeTo===0&&view.fade<=0&&next){const f=next;next=null;f()}
  if(mode==="run"){if(drag&&!drag.mv&&!ph&&performance.now()-drag.t>200){ph=true;upd()}if(AUTO)game.pilot();game.step(dt);if(mode==="run")hud()}
  else if(mode==="title"||mode==="over"||mode==="launch"){clock=(clock+dt)%hero.LOOP;hero.blend.a=Math.max(0,hero.blend.a-dt*(mode==="launch"?4:1.6));
    if(mode==="launch"){if(!calm&&clock>=5.32)run()}else if(clock>=hero.HOLD&&clock<6){const a=hero.poseAt(clock),b=hero.poseAt(0);hero.blend.d={};for(const n of hero.PARTS)hero.blend.d[n]=a[n]-b[n];hero.blend.a=1;clock=0}}}
resize();
// the title's programs first, the canyon compiles while the bull breathes
let ready=false,queued=false;await hero.warm();hero.draw(6.9);hero.draw(clock);B.classList.remove("load");
const canyon=(async()=>{g=game.start(1,()=>{});const p=game.warm();hero.draw(clock);await p;const f=view.fade;game.start(1,()=>{});g=game.state();game.draw();hero.draw(clock,wt,calm);view.fade=f;ready=true;if(queued){$("go").textContent="Charge";begin()}})();if(CAP){await canyon;for(const e of document.querySelectorAll(".panel,#hud"))e.style.transition="none"}
window.DURATION=80;window.seek=t=>{if(t<4){mode="title";clock=t;hero.draw(t,t)}else{AUTO=true;show("title",false);if(mode!=="run"||window._t>t){run();view.fade=1;window._t=4}while(window._t<t&&mode==="run"){tick(1/60);window._t+=1/60}if(mode==="over"){while(window._t<t){tick(1/60);window._t+=1/60}}view.fade=1;render()}};
window.__v={get ready(){return ready},get mode(){return mode},get g(){return g},get fps(){return fps},view,get clock(){return clock}};
let last=0,acc=0,cnt=0,fps=0,hold=0;
if(!CAP){const loop=n=>{const raw=n-last;last=n;if(!document.hidden&&raw<400){if(mode!=="pause"){tick(Math.min(raw/1000,.05));render()}
    acc+=raw;if(++cnt===45){const a=acc/45;fps=1000/a;acc=cnt=0;if(mode!=="pause"){if(a>25&&view.scale>.45){view.scale*=.84;hold=8;resize()}else if(a<12.5&&view.scale<1&&--hold<0){view.scale=Math.min(1,view.scale*1.08);hold=6;resize()}}}}requestAnimationFrame(loop)};requestAnimationFrame(loop);$("go").focus({preventScroll:true})}
window.READY=true;
