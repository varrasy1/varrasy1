// The run: thirty real NQ days, one bull. The bull stays near the origin, the canyon comes to him. Screen right is -x.
import * as THREE from "three";import {clamp,lerp,smooth,rng,patch,tN3,NOISE} from "./common.js";
import {env,dust,present,view,shadowSize,touch,warm as W0} from "./core.js";import {bull,wall,candles} from "./hero.js";import {canvasText} from "./type.js";
const {sin,cos,PI,exp,min,max,abs,hypot,floor,sqrt}=Math;
const S=new THREE.Scene();S.environment=env;S.environmentRotation.y=PI;S.environmentIntensity=.9;const FOG=new THREE.Color(.50,.215,.095);S.fog=new THREE.Fog(FOG,24,120);
export const cam=new THREE.PerspectiveCamera(56,2,.1,150);
const dir=(c,i,p,t)=>{const d=new THREE.DirectionalLight(c,i);d.position.set(...p);d.target.position.set(...t);S.add(d,d.target);return d};
const key=dir(0xffe6cc,4.6,[11,15,-9],[0,0,10]);key.castShadow=true;key.shadow.mapSize.set(shadowSize,shadowSize);Object.assign(key.shadow.camera,{left:-15,right:17,top:16,bottom:-14,near:1,far:52});key.shadow.normalBias=.05;key.shadow.bias=-.0006;
dir(0xff8a4c,4.6,[-9,7,26],[0,1,2]);dir(0xffc79a,3.4,[8,6,24],[0,1,2]);dir(0xffc4a0,.9,[-6,3,-9],[0,1,6]);
/* sky: dust-lit sun at the end of the canyon */
const uT={value:0},sky=new THREE.Mesh(new THREE.PlaneGeometry(320,150),new THREE.ShaderMaterial({depthWrite:false,uniforms:{tN3,uT},vertexShader:"varying vec2 w;void main(){w=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
 fragmentShader:NOISE+`varying vec2 w;uniform float uT;void main(){vec2 p=w;float n=fbm(vec3(p*.035+vec2(uT*.02,0.),uT*.03)),m=fbm(vec3(p.x*.03,p.y*.11,7.+uT*.02));
  float up=clamp((p.y+4.)/60.,0.,1.);vec3 c=mix(vec3(.50,.215,.095),vec3(.060,.026,.018),pow(up,.55));c*=.75+.5*n;float r=length((p-vec2(0.,11.))/vec2(1.25,1.));c+=vec3(.95,.52,.25)*exp(-r*r/420.)*(.6+.8*m);c+=vec3(1.1,.75,.42)*exp(-r*r/70.)*.8;
  float a=atan(p.x,p.y+20.);c+=vec3(.40,.19,.09)*smoothstep(.45,.8,vn(vec3(a*9.,uT*.05,2.)))*exp(-r/38.)*.8;c=mix(vec3(.50,.215,.095),c,smoothstep(-1.,7.,p.y));gl_FragColor=vec4(c,1.);}`}));
sky.position.set(0,0,112);sky.rotation.y=PI;sky.renderOrder=-1;S.add(sky);
/* road: a chart grid worn into terracotta */
const uS={value:0},road=new THREE.Mesh(new THREE.PlaneGeometry(70,140),patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.82,envMapIntensity:.45}),{uniforms:{uS},pars:"uniform float uS;",vert:"vR=position;",bump:1.2,
 height:"p.y+=uS;return .055*fbm(vec3(p.xy*vec2(1.3,.9),1.))+.014*vn(vec3(p.xy*9.,2.))+.006*vn(vec3(p.xy*31.,5.));",
 color:`vec3 q=vR;q.y+=uS;float f=fbm(vec3(q.xy*vec2(1.1,.6),3.)),g=vn(vec3(q.xy*15.,8.));diffuseColor.rgb=mix(vec3(.135,.062,.036),vec3(.40,.205,.115),f)*(.72+.5*g);
  vec2 fw=fwidth(q.xy);float gy=abs(fract(q.y/8.+.5)-.5)*8.,gx=abs(abs(abs(q.x)-2.6)-1.3);float wr=smoothstep(.30,.62,vn(vec3(q.xy*2.7,4.))+.25*g);
  float ln=max((1.-smoothstep(.05,.05+fw.y*1.2,gy))*min(1.,.1/fw.y),(1.-smoothstep(.04,.04+fw.x*1.2,gx))*min(1.,.08/fw.x))*step(abs(q.x),3.95);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.64,.48),ln*wr*.55);xRough=-.25*smoothstep(.5,.3,f);`}));
road.rotation.x=-PI/2;road.position.z=55;road.receiveShadow=true;S.add(road);
/* rock */
const merge=L=>{const o={},n=L.map(g=>g.index?g.toNonIndexed():g),g=new THREE.BufferGeometry();for(const k of Object.keys(n[0].attributes)){const s=n[0].attributes[k].itemSize,a=new Float32Array(n.reduce((p,q)=>p+q.attributes[k].array.length,0));let i=0;for(const q of n){a.set(q.attributes[k].array,i);i+=q.attributes[k].array.length}g.setAttribute(k,new THREE.BufferAttribute(a,s))}return g};
const R0=rng(31),rr=(a,b,r=R0)=>lerp(a,b,r());
function rockGeo(seed,k){const r=rng(seed),g=new THREE.BoxGeometry(1,1,1,3,2,3),p=g.attributes.position,m=new Map();for(let i=0;i<p.count;i++){const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();if(!m.has(key))m.set(key,[(r()-.5)*k,(r()-.5)*k*.7,(r()-.5)*k]);const d=m.get(key);p.setXYZ(i,p.getX(i)+d[0],p.getY(i)+d[1],p.getZ(i)+d[2])}const n=g.toNonIndexed();n.computeVertexNormals();n.deleteAttribute("uv");return n}
/* a cliff block: hard and soft strata stepped in and out, split by vertical joints */
function cliffGeo(seed,L,N){const r=rng(seed),O=[],V=[],pt=c=>{const u=(c%N)/N*4,k=u|0,f=u-k-.5;return[[.5,f],[-f,.5],[-.5,-f],[f,-.5]][k]};
  const col=[...Array(N)].map((_,c)=>{const u=(c%(N/4))/(N/4);return(r()<.24?.05+r()*.07:r()*.035)+(u===0?.05+.06*r():0)});let ys=[0];for(let i=0;i<L;i++)ys.push(ys[i]+.5+r());ys=ys.map(y=>y/ys[L]-.5);
  const yj=ys.map((y,i)=>col.map(()=>y+(i&&i<L?(r()-.5)*.05:(r()-.5)*.03)));
  for(let l=0;l<L;l++){const inset=l%2?.045+r()*.05:r()*.02,j=col.map(c=>inset+c*(l%2?.7:1.1)+r()*.022);for(const e of[0,1])O.push(j.map((q,c)=>{const[x,z]=pt(c),k=1-2*(q+(e&&!(l%2)?.012:0));return[x*k,yj[l+e][c],z*k]}))}
  const tri=(...t)=>t.forEach(q=>V.push(...q));for(let i=0;i<O.length-1;i++)for(let c=0;c<N;c++){const A=O[i][c],B=O[i][(c+1)%N],C=O[i+1][(c+1)%N],D=O[i+1][c];r()<.5?tri(A,D,C,A,C,B):tri(A,D,B,B,D,C)}
  const T=O[O.length-1],U=O[0];for(let c=0;c<N;c++){tri([0,.5,0],T[(c+1)%N],T[c]);tri([0,-.5,0],U[c],U[(c+1)%N])}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(new Float32Array(V),3));g.computeVertexNormals();return g}
const rockMat=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92,envMapIntensity:.55}),{vert:"vR=mat3(instanceMatrix)*position+vec3(float(gl_InstanceID)*3.7,instanceMatrix[3].y,float(gl_InstanceID)*1.3);",bump:1.15,
 height:"float s=vn(vec3(p.x*.35,p.y*5.5,p.z*.35)),c=abs(vn(p*vec3(1.1,.45,1.1)+9.)-.5);return .085*s+.035*smoothstep(0.,.03,c)*smoothstep(.45,.6,vn(p*.8+4.))+.05*fbm(p*2.3)+.020*vn(p*vec3(7.,15.,7.))+.008*vn(p*29.);",
 color:`float w=vR.y*1.15+.55*fbm(vR*vec3(.35,.5,.35)),b=vn(vec3(1.5,w*2.1,3.)),b2=vn(vec3(7.,w*7.,1.)),f=fbm(vR*vec3(1.6,3.,1.6)),c=abs(vn(vR*vec3(1.1,.45,1.1)+9.)-.5);
  vec3 k=mix(vec3(.060,.038,.030),vec3(.205,.112,.072),smoothstep(.25,.72,b));k=mix(k,vec3(.34,.23,.155),smoothstep(.66,.80,b2)*.55);k=mix(k,vec3(.045,.030,.026),smoothstep(.34,.20,b2)*.55);
  diffuseColor.rgb=k*(.55+.95*f)*(.82+.36*vn(vR*17.))*mix(1.,mix(.45,1.,smoothstep(0.,.016,c)),smoothstep(.45,.6,vn(vR*.8+4.)));`,
 light:`{vec3 wn=inverseTransformDirection(normal,viewMatrix);float l=dot(outgoingLight,vec3(.3,.59,.11));outgoingLight=mix(vec3(l)*vec3(1.08,.96,.86),outgoingLight,.68)/(1.+.95*l);
  outgoingLight+=diffuseColor.rgb*(vec3(.62,.33,.19)*(.30+.70*max(0.,-wn.y))+vec3(.10,.09,.10));outgoingLight*=.80*mix(.55,1.,smoothstep(-.2,1.8,vR.y));}`});
const LEN=126,rocks=[],NC=touch?16:24,cl=[[],[],[]];
for(const sd of[1,-1])for(let i=0;i<21;i++){const z=i*6+rr(-1,1),open=R0()<.18;let y=0,x=rr(4.9,5.7);const n=open?1:2+(R0()*3|0);
  for(let j=0;j<n;j++){const w=rr(4.2,7),h=rr(1.9,4.2),l=rr(6,8.2);cl[R0()*3|0].push({x:sd*(x+w/2),y:y+h/2-.2,z,s:[w,h,l],r:rr(-.13,.13)+(R0()<.5?PI:0),t:rr(-.04,.04)});y+=h*.93;x+=rr(-.15,.85)}}
for(let i=0;i<44;i++){const s=rr(.6,1.7);cl[i%3].push({x:(i%2?1:-1)*rr(4.75,5.8),y:s*.22,z:rr(0,LEN),s:[s*1.2,s*.8,s],r:rr(0,6),t:rr(-.5,.5)})}
cl.forEach((list,v)=>{const m=new THREE.InstancedMesh(cliffGeo(5+v*3,5+v%2*2,NC),rockMat,list.length);m.frustumCulled=false;m.receiveShadow=true;m.castShadow=!touch;S.add(m);rocks.push([m,list])});
/* the days */
const atlas=(()=>{const c=document.createElement("canvas");c.width=2048;c.height=1536;const x=c.getContext("2d");x.fillStyle="#000";x.fillRect(0,0,2048,1536);x.fillStyle="#fff";const M=["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  candles.forEach((k,i)=>{const X=(i%5)*409.6,Y=floor(i/5)*256;canvasText(x,k[0].slice(8)+" "+M[+k[0].slice(5,7)-1],X+205,Y+10,118,384);canvasText(x,k[4].toFixed(2),X+205,Y+146,98,384)});
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t})();
const cMat=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.80,envMapIntensity:.6}),{uniforms:{tL:{value:atlas}},attrs:"attribute float kind;attribute vec2 lab;",vary:"varying float vK;varying vec2 vL;",vert:"vK=kind;vL=lab;",pars:"uniform sampler2D tL;",bump:1.3,
 height:"if(vK>.5)return .004*vn(p*vec3(14.,9.,14.))+.012*fbm(p*2.);return .02*fbm(p*2.2)+.014*vn(p*vec3(14.,3.,14.))+.006*vn(p*34.)-(vL.x>0.?.05*texture2D(tL,vL).r:0.);",
 color:`float f=fbm(vR*3.1);if(vK>2.5){diffuseColor.rgb=vec3(.035,.022,.018);xMetal=.7;xRough=-.4;}
  else if(vK>1.5){diffuseColor.rgb=vec3(.50,.082,.030)*(.60+.85*f);xRough=-.32;xMetal=.1;}
  else if(vK>.5){diffuseColor.rgb=mix(vec3(.060,.33,.28),vec3(.10,.27,.23),smoothstep(.4,.62,f))*(.85+.6*f);xRough=-.32;xMetal=.05;xEmis=diffuseColor.rgb*.09;}
  else{diffuseColor.rgb=mix(vec3(.60,.46,.34),vec3(.93,.83,.69),smoothstep(.22,.62,f));if(vL.x>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.018,.012),texture2D(tL,vL).r*.96);}`});
const SC=.0031,PH=1.55,BW=2.05,mk=(w,h,d,x,y,z,k,b=.05)=>{b=min(b,h*.3,w*.3);const s=new THREE.Shape();s.moveTo(-w/2+b,-h/2+b);s.lineTo(w/2-b,-h/2+b);s.lineTo(w/2-b,h/2-b);s.lineTo(-w/2+b,h/2-b);const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:1});g.translate(x,y,z-d/2+b);g.deleteAttribute("uv");const n=g.attributes.position.count;
  g.setAttribute("kind",new THREE.BufferAttribute(new Float32Array(n).fill(k),1));g.setAttribute("lab",new THREE.BufferAttribute(new Float32Array(n*2).fill(-1),2));return g};
const rows=candles.map((k,i)=>{const[,o,h,l,c]=k,up=c>=o,K=up?1:2,y=v=>PH+(v-l)*SC,a=y(min(o,c)),b=max(y(max(o,c)),a+.05),H=y(h),bx=[[2.5,PH,1.3,PH/2,0],[BW,b-a,1.0,(a+b)/2,K]];if(a-PH>.03)bx.push([.34,a-PH,.34,(a+PH)/2,K]);if(H-b>.03)bx.push([.34,H-b,.34,(H+b)/2,K]);
  const G=bx.map(q=>mk(q[0],q[1],q[2],0,q[3],0,q[4]));if(b-a>.5)for(const e of[a+.05,b-.05])G.push(mk(BW+.1,.10,1.1,0,e,0,3,.02));
  const p=new THREE.PlaneGeometry(2.34,1.46);p.rotateY(PI);p.translate(0,PH/2,-.662);const uv=p.attributes.uv,u0=(i%5)/5,v0=1-(floor(i/5)+1)/6;for(let j=0;j<4;j++)uv.setXY(j,u0+uv.getX(j)/5,v0+uv.getY(j)/6);p.setAttribute("lab",uv);p.deleteAttribute("uv");p.setAttribute("kind",new THREE.BufferAttribute(new Float32Array(4),1));G.push(p);
  const m=new THREE.Mesh(merge(G),cMat);m.castShadow=m.receiveShadow=true;m.visible=false;S.add(m);return{m,bx,up,range:h-l,i}});
/* black iron: spiked, never breaks */
const NI=70,ironG=(()=>{const G=[mk(1.3,2.1,1.0,0,1.75,0,0,.09),mk(.5,.75,.5,0,.36,0,0),mk(.34,.9,.34,0,3.2,0,0),mk(1.75,.2,1.35,0,.1,0,0,.05)];for(const y of[1.05,1.75,2.45])G.push(mk(1.42,.14,1.12,0,y,0,1,.03));
  for(const y of[1.4,2.1])for(const x of[-.36,.36]){const c=new THREE.ConeGeometry(.13,.55,5);c.rotateX(-PI/2);c.translate(x,y,-.74);c.deleteAttribute("uv");const n=c.attributes.position.count;c.setAttribute("kind",new THREE.BufferAttribute(new Float32Array(n).fill(1),1));c.setAttribute("lab",new THREE.BufferAttribute(new Float32Array(n*2),2));G.push(c)}return merge(G)})();
const iron=new THREE.InstancedMesh(ironG,patch(new THREE.MeshPhysicalMaterial({color:0x0b0a0a,metalness:.85,roughness:.42,clearcoat:.4,clearcoatRoughness:.3}),{attrs:"attribute float kind;",vary:"varying float vK;",vert:"vK=kind;",height:"return .010*vn(p*vec3(9.,9.,9.))+.003*vn(p*60.);",color:"if(vK>.5)diffuseColor.rgb=vec3(.075,.066,.06);xRough=.25*(vn(vR*6.)-.5);"}),NI);iron.castShadow=true;iron.frustumCulled=false;S.add(iron);
/* debris: four stone shapes, one pool */
const NV=4,PER=touch?120:190,shG=[...Array(NV)].map((_,v)=>{const r=rng(50+v*7),n=5+v%2,s=new THREE.Shape();for(let i=0;i<n;i++){const a=(i+r()*.6)/n*2*PI,q=.52+.16*r();s[i?"lineTo":"moveTo"](cos(a)*q,sin(a)*q)}const g=new THREE.ExtrudeGeometry(s,{depth:.7,bevelEnabled:true,bevelThickness:.12,bevelSize:.09,bevelOffset:-.09,bevelSegments:1});g.translate(0,0,-.35);g.deleteAttribute("uv");return g});
const shM=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.72,envMapIntensity:.6}),{vert:"vR=mat3(instanceMatrix[0].xyz,instanceMatrix[1].xyz,instanceMatrix[2].xyz)*position*0.+position+float(gl_InstanceID)*.7;",height:"return .045*vn(p*3.)+.012*vn(p*11.);",color:"diffuseColor.rgb*=.72+.62*fbm(vR*1.6);"});
const shI=shG.map(g=>{const m=new THREE.InstancedMesh(g,shM,PER);m.setColorAt(0,new THREE.Color(1,1,1));m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;S.add(m);return m}),NP=NV*PER;
const P=[...Array(NP)].map(()=>({on:0,p:[0,0,0],v:[0,0,0],s:[1,1,1],q:new THREE.Quaternion(),ax:new THREE.Vector3(1,0,0),w:0}));let pi=0;
const COL=[[.80,.68,.54],[.045,.30,.25],[.50,.085,.032],[.05,.035,.03]],col=new THREE.Color(),m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),e3=new THREE.Euler(),v3=new THREE.Vector3(),s3=new THREE.Vector3(),ZERO=new THREE.Matrix4().makeScale(0,0,0);
let RND=rng(1);const rn=(a,b)=>lerp(a,b,RND());
function shard(x,y,z,s,v,c){const i=pi;pi=(pi+1)%NP;const o=P[i];o.on=1;o.p=[x,y,z];o.s=s;o.v=v;o.q.setFromEuler(e3.set(rn(-.3,.3),rn(-.3,.3),rn(0,6)));o.ax.set(rn(-1,1),rn(-1,1),rn(-1,1)).normalize();o.w=rn(2,11);const k=rn(.75,1.2);shI[i%NV].setColorAt(i/NV|0,col.setRGB(COL[c][0]*k,COL[c][1]*k,COL[c][2]*k));shI[i%NV].instanceColor.needsUpdate=true}
/* rubble at the foot of the walls: broken rock, cream stone, a few candle chips */
const NR=touch?170:330,peb=[];for(let i=0;i<NR;i++){const far=i%5<4,s=far?.10+.62*Math.pow(R0(),2.6):rr(.05,.16),sd=i%2?1:-1;peb.push({x:far?sd*(4.15+rr(0,.9)+s*.6):rr(-4.4,4.4),y:s*.16,z:rr(0,LEN),s:[s*rr(.8,1.5),s*rr(.6,1),s*rr(.8,1.3)],r:rr(0,6)})}
const pebM=new THREE.InstancedMesh(rockGeo(9,.34),shM,NR);pebM.frustumCulled=false;pebM.receiveShadow=true;pebM.castShadow=!touch;peb.forEach((o,i)=>{const q=R0(),k=rr(.7,1.25),c=q<.72?[.20,.125,.088]:q<.90?[.74,.62,.49]:q<.96?COL[2]:COL[1];pebM.setColorAt(i,col.setRGB(c[0]*k,c[1]*k,c[2]*k))});S.add(pebM);
/* soft puffs */
const D=[];let dn=0;const TAN=[.66,.36,.21],HOT=[1.15,.62,.34],PALE=[.95,.76,.58];const puff=(x,y,z,vx,vy,vz,s,g,l,a,c)=>{D[dn]={x,y,z,vx,vy,vz,s,g,l,a,c,t:0,r:rn(0,6),q:rn(0,9)};dn=(dn+1)%210};
function burst(r,d,big){const x0=g.x,sp=g.v,N=touch?70:120,vol=r.bx.reduce((a,b)=>a+b[0]*b[1]*b[2],0),cs=Math.cbrt(vol/N);
  for(const[w,h,dp,y,k]of r.bx){const nx=max(1,Math.round(w/cs)),ny=max(1,Math.round(h/cs)),nz=max(1,Math.round(dp/cs));for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(let l=0;l<nz;l++){const jx=nx>1?.42:0,jy=ny>1?.42:0,x=r.x+((i+.5+rn(-jx,jx))/nx-.5)*w,yy=y+((j+.5+rn(-jy,jy))/ny-.5)*h,z=d+((l+.5)/nz-.5)*dp+rn(-.12,.12),u=rn(.5,1.6),dx=x-x0,dy=yy-1.25,q=exp(-hypot(dx,dy)*.55);
    const sd=dx+rn(-.6,.6);shard(x,yy,z,[w/nx*u*rn(.8,1.4),h/ny*u*rn(.7,1.1),dp/nz*rn(.8,1.2)],[(sd<0?-1:1)*(1.5+rn(0,6)*q)+dx*2,dy*2.2*q+rn(.5,5)*q+rn(-.5,1),sp*(.25+.95*q)+rn(-2,7)*q],k)}}
  for(let i=0;i<(touch?40:70);i++){const a=rn(0,2*PI),e=.03+.15*Math.pow(rn(0,1),2.2);shard(x0+cos(a)*.6,1.2+sin(a)*.7,d,[e,e,e],[cos(a)*rn(2,9),sin(a)*4+rn(1,6),sp+rn(-4,12)],RND()<.6?(r.up?1:2):0)}
  for(let i=0;i<(big?22:14);i++)puff(r.x+rn(-1,1),rn(.3,3),d+rn(-.3,.5),rn(-4,4),rn(.2,2.4),sp*rn(.3,.8),rn(.4,.8),rn(1.2,2.4),rn(.6,1.3),rn(.28,.55),i<6?HOT:i<10?PALE:TAN)}
/* ---------- state ---------- */
export const inp={steer:0,to:null,charge:false};let calm=false;export const setCalm=v=>calm=v;
let g=null,cb=()=>{};export const state=()=>g;
export const WALL_PTS=Math.round(max(...candles.map(c=>c[2]))-min(...candles.map(c=>c[3])));
const LANE=[-2.6,0,2.6],vBase=p=>13+10*p;
export function start(seed,on){cb=on;RND=rng(seed*991+3);const r=rng(seed*77+5);let d=44,prev=1;const irons=[];
  rows.forEach((o,i)=>{const p=i/29,v=vBase(p);let l=i<1?1:(prev+1+(r()*2|0))%3;if(i>2&&r()<.18)l=prev;o.x=LANE[l];o.d=d;o.st=0;o.m.visible=false;
    const fr=[0,1,2].filter(q=>q!==l);if(i>=2){const n=i<9?1:r()<.5+.4*p?2:1;if(n===1)irons.push({x:LANE[fr[r()*2|0]],d});else fr.forEach(q=>irons.push({x:LANE[q],d}))}
    const gap=v*lerp(2.35,1.72,p);if(i>5&&i<29&&r()<.35+.45*p){const mv=i>15&&r()<.6;irons.push({x:mv?0:LANE[l],d:d+gap*.5,amp:mv?2.5:0,ph:r()*6,w:1.5+r()*.6})}prev=l;d+=gap});
  g={t:0,real:0,dist:0,v:9,x:0,vx:0,rows,ch:.45,on:false,hp:3,combo:0,best:0,score:0,smashed:0,slow:0,slowV:1,kick:0,shake:0,punch:0,hit:9,stun:0,ph:0,i:0,over:0,ot:0,irons,end:d+8,stride:-1,cx:0,roll:0,fov:0,done:0,reds:0,close:0,dead:0};
  P.forEach(o=>o.on=0);D.length=0;dn=0;inp.steer=0;inp.to=null;inp.charge=false;
  S.add(bull.group);S.add(wall.mesh);wall.set(0);wall.U.uCrack.value=.0;wall.U.uHot.value=0;wall.mesh.rotation.y=PI;return g}
/* the attract/test driver, also used by window.seek */
export function pilot(){const L=[];for(const r of rows)if(!r.st&&r.d>g.dist+1)L.push([r.x,r.d-g.dist,r.up?-.6:-1]);let best=g.x,bc=1e9;for(let x=-3.4;x<=3.4;x+=.2){let c=abs(x-g.x)*.05;const nr=L[0];if(nr&&nr[1]<45)c+=abs(x-nr[0])*(nr[2]<-.7?1:.6);
    for(const o of g.irons){const z=o.d-g.dist-2;if(z<-1.5||z>16||o.hit)continue;const ox=ironX(o,z/g.v);if(abs(x-ox)<1.75)c+=60/(1+max(z,0)*.35)}if(c<bc){bc=c;best=x}}inp.to=best;inp.charge=g.ch>.5||(g.on&&g.ch>.1)}
const ironX=(o,dt=0)=>o.amp?o.x+o.amp*sin((g.t+dt)*o.w+o.ph):o.x;
export function step(real){if(!g||g.done)return;real=min(real,.05);g.real+=real;if(g.slow>0){g.slow-=real}const tgt=g.over?.32:g.slow>0?g.slowV:1;g.ts=lerp(g.ts??1,tgt,1-exp(-real*(tgt<(g.ts??1)?60:9)));const T=real*(calm?1:g.ts),n=T>.012?2:1;for(let i=0;i<n;i++)sim(T/n);
  g.kick*=exp(-real*7);g.shake*=exp(-real*6.5);g.punch*=exp(-real*5)}
function sim(dt){g.t+=dt;g.hit+=dt;const p=clamp(g.dist/g.end);
  // charge
  const want=inp.charge&&!g.over&&g.stun<=0;if(want&&(g.on||g.ch>.12)&&g.ch>0){if(!g.on)cb("charge");g.on=true;g.ch=max(0,g.ch-dt*.34);if(g.ch<=0)g.on=false}else g.on=false;g.stun=max(0,g.stun-dt);
  const last=g.dist>rows[29].d+2;let vt=vBase(p)*(g.on?1.42:1)*(g.stun>0?.55:1);if(g.over)vt=0;if(last&&!g.over)vt=26;g.v+=(vt-g.v)*(1-exp(-dt*(g.on?4:g.over?1.6:2.4)));g.dist+=g.v*dt;
  // steer
  let tv=inp.to!=null?clamp((inp.to-g.x)*10,-10.5,10.5):-inp.steer*9.6;if(g.on)tv*=.82;if(last)tv=clamp((-2.9-g.x)*3,-7,7);if(g.over)tv=0;g.vx+=(tv-g.vx)*(1-exp(-dt*13));g.x+=g.vx*dt;if(abs(g.x)>3.75){g.x=clamp(g.x,-3.75,3.75);g.vx=0}
  const nose=g.dist+2.05;
  for(const r of rows){if(r.st)continue;const z=r.d-nose;if(z>.65)break;const dx=abs(g.x-r.x);if(dx<1.70&&!g.over&&!(g.irons.some(o=>!o.hit&&abs(o.d-r.d)<.1&&abs(g.x-o.x)<1.1&&dx>1.4))){smash(r)}else if(r.d<g.dist-.6){r.st=2;if(!r.up&&!g.over){if(g.combo>1)cb("lost");g.combo=0}cb("pass",r)}}
  for(const o of g.irons){if(o.hit){o.ht+=dt;o.p[1]+=o.v[1]*dt;o.v[1]-=11*dt;o.p[0]+=o.v[0]*dt;o.p[2]+=o.v[2]*dt;const gy=.45*sin(-o.a);if(abs(o.p[0])>4.4){o.p[0]=clamp(o.p[0],-4.4,4.4);o.v[0]*=-.3}if(o.p[1]<gy&&o.v[1]<=0||o.p[1]<gy-.02){o.p[1]=gy;if(o.v[1]<0)o.v[1]*=-.25;o.v[0]*=.9;o.v[2]*=.90;if(o.a<-1.3)o.w1*=.7}o.a+=o.w1*dt;o.a=max(o.a,-PI/2);continue}
    const z=o.d-nose;if(z>.45||z<-3)continue;const ox=ironX(o),dx=g.x-ox,a=abs(dx);if(!g.over&&z>-.6){if(a<1.10){clang(o);continue}o.near=min(o.near??9,a)}
    else if(!o.done){o.done=1;if(o.near<1.62&&!g.over&&g.stun<=0){const pts=250*max(1,min(g.combo,9));g.score+=pts;g.close++;cb("close",pts)}}
    if(z<=-.6&&z>-2.7&&a<1.05&&!g.over){g.x=clamp(ox+(dx<0?-1.05:1.05),-3.75,3.75);g.vx*=.3}}
  // debris
  for(const o of P){if(!o.on)continue;const v=o.v;v[1]-=14*dt;o.p[0]+=v[0]*dt;o.p[1]+=v[1]*dt;o.p[2]+=v[2]*dt;const r=min(o.s[0],o.s[1],o.s[2])*.42;if(o.p[1]<r){o.p[1]=r;v[1]=abs(v[1])*.32;if(v[1]<.7)v[1]=0;const f=exp(-dt*9)*.93;v[0]*=f;v[2]*=f;o.w*=.86}if(abs(o.p[0])>4.9&&o.p[1]<5){v[0]*=-.4;o.p[0]=clamp(o.p[0],-4.9,4.9)}
    if(o.w>.05){q4.setFromAxisAngle(o.ax,o.w*dt);o.q.premultiply(q4)}if(o.p[2]<g.dist-9)o.on=0}
  for(const d of D){d.t+=dt;const f=exp(-dt*2.2);d.vx*=f;d.vy*=f;d.vz*=f;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt}
  // hooves
  g.ph+=dt*(g.v<.5?0:1.55+g.v*.075);const st=floor(g.ph*2);if(st!==g.stride){g.stride=st;if(g.v>3){const b=st%2;for(let i=0;i<(g.on?5:3);i++)puff(g.x+rn(-.35,.35),.12,g.dist+(b?.5:-1)+rn(-.2,.2),rn(-1.6,1.6),rn(.5,1.8),g.v*.35,rn(.14,.28),rn(.5,1.1)*(g.on?1.5:1),rn(.4,.9),rn(.25,.5),TAN);
    if(g.on)for(const q of[.72,-.72])puff(g.x+q*.6,1.0,g.dist+1.2,q*3,rn(.3,1),-g.v*.12,.16,.5,.35,.30,HOT);for(let i=0;i<3;i++){const e=rn(.02,.07);shard(g.x+rn(-.4,.4),.08,g.dist-.8,[e,e,e],[rn(-3,3),rn(1,4.5),rn(-3,3)],0)}cb("hoof",b);if(g.on)g.shake=max(g.shake,.035)}}
  if(g.over){g.ot+=dt;if(g.ot>.72&&!g.done){g.done=1;cb("dead")}}
  if(nose>=g.end-.2&&!g.done&&!g.over){g.done=1;g.score+=WALL_PTS+g.hp*2500;g.wall=1;cb("wall")}}
function fling(o,s){o.hit=1;o.ht=0;o.a=0;o.p=[ironX(o),0,o.d];o.v=[s*rn(4.5,6.5),rn(4,5.5),g.v*rn(.75,.95)];o.w1=-rn(3,4.5);o.r=s;o.q=rn(-.5,.5)}
function smash(r){r.st=1;for(const o of g.irons)if(!o.hit&&abs(o.d-r.d)<.1)fling(o,o.x>r.x?1:-1);const dead=abs(g.x-r.x)<.4;r.m.visible=false;const big=r.range>1000;burst(r,r.d,big);g.hit=0;g.smashed++;let pts;
  if(r.up){g.ch=min(1,g.ch+.42);pts=Math.round(r.range/2)}else{g.combo++;g.reds++;g.best=max(g.best,g.combo);g.ch=min(1,g.ch+.12);pts=Math.round(r.range)*min(g.combo,9)*(g.on?2:1)}
  if(dead){pts=Math.round(pts*1.25);g.dead++}g.score+=pts;g.slowV=.16;g.slow=r.up?.05:big||g.combo%5===0?.42:.13;g.kick=1;g.shake=max(g.shake,r.up?.10:big?.26:.18);g.punch=r.up?.4:1;g.v*=.9;cb("smash",{r,pts,mul:r.up?0:min(g.combo,9),dbl:g.on&&!r.up,big,dead})}
function clang(o){o.hit=1;o.ht=0;o.a=0;o.p=[ironX(o),0,o.d];const s=o.p[0]>g.x?1:-1;o.v=[s*rn(2.5,4.5),2.4,g.v*.55+3];o.w1=-rn(2.6,3.8);o.r=s;o.q=rn(-.5,.5);g.hp--;g.combo=0;g.on=false;g.stun=.75;g.v*=.35;g.hit=0;g.shake=.42;g.kick=-1.2;g.slowV=.2;g.slow=.25;g.vx=-s*4;
  for(let i=0;i<16;i++)puff(o.p[0]+rn(-.8,.8),rn(.2,2),o.d-.6,rn(-4,4),rn(.3,2),rn(-3,3),rn(.3,.6),rn(.8,1.6),rn(.5,1),.4,i<5?HOT:TAN);for(let i=0;i<40;i++){const e=rn(.02,.08);shard(o.p[0]+rn(-.5,.5),1.4+rn(-.5,.5),o.d-.6,[e,e,e],[rn(-7,7),rn(1,7),rn(-4,g.v)],3)}
  cb("iron",g.hp);if(g.hp<=0){g.over=1;cb("down")}}
export const warm=()=>W0(S,cam);
/* ---------- picture ---------- */
const gait=(ph,off,am,lf)=>{let u=(ph+off)%1;const c=.34;if(u<c){const k=u/c;return{y:0,z:lerp(am,-am,k),t:0}}const k=(u-c)/(1-c);return{y:lf*sin(PI*Math.pow(k,.8)),z:lerp(-am,am,smooth(0,1,k)),t:sin(PI*min(1,k*1.3))}};
function pose(){const a=clamp(g.v/14),w=2*PI*g.ph,hh=g.hit<.6?sin(PI*clamp(g.hit/.45))*(1-g.hit):0,ov=g.over?smooth(0,.6,g.ot):0,c=g.fc=lerp(g.fc||0,g.on?1:0,.12),dn2=smooth(.0,.35,g.hit),nd=min(40,...rows.filter(r=>!r.st).slice(0,1).map(r=>r.d-g.dist-2)),br=smooth(.55,.12,nd/g.v);
  const L=[[.46,.50],[.58,.50],[0,.42],[.12,.42]].map(([o,l],i)=>{const q=gait(g.ph,o,.62*a,l*a);return{x:i%2?-.03:.03,y:q.y*(1-ov),z:q.z*(1-ov)+(i<2?.5:.3)*ov,toe:clamp(q.y*2.4,0,1.1)}});
  bull.pose({x:g.x,z:0,yaw:clamp(g.vx*.042,-.4,.4),roll:-g.vx*.018+ov*.25,lift:(.07+.09*sin(w+.6))*a-.32*ov,pitch:(.085*sin(w+2.2))*a+.10*ov,hips:.15*sin(w+3.4)*a,neck:lerp(.10,.34,max(c,br))-.42*hh-.06*sin(w+2.2)*a+.35*ov,head:lerp(.10,.42,max(c,br))-.55*hh+.05*sin(w+2.6)+.2*ov,headYaw:clamp(g.vx*.03,-.3,.3)*.6,neckYaw:clamp(g.vx*.03,-.3,.3),headRoll:.05*sin(w*.5),tail:-.75+.18*sin(w),tailSide:.18*sin(w*.5),breath:.5*sin(w),ring:.3*sin(w),legs:L});
  bull.uHeat.value=.5+1.2*c+.8*exp(-g.hit*3)}
let port=0;export function frame(w,h){cam.aspect=w/h;port=clamp((1.25-cam.aspect)/.7)}
export function draw(){const d=g.dist,t=g.t;uT.value=t;uS.value=d;
  // road plane faces up with its local +y towards -z, so the scroll runs the other way
  uS.value=-d;pose();
  for(const[m,L]of rocks){L.forEach((o,i)=>{const z=((o.z-d+14)%LEN+LEN)%LEN-14;m4.compose(v3.set(o.x,o.y,z),q4.setFromEuler(e3.set(0,o.r,o.t)),s3.set(...o.s));m.setMatrixAt(i,m4)});m.instanceMatrix.needsUpdate=true}
  peb.forEach((o,i)=>{const z=((o.z-d+14)%LEN+LEN)%LEN-14;m4.compose(v3.set(o.x,o.y,z),q4.setFromEuler(e3.set(o.r,o.r,0)),s3.set(...o.s));pebM.setMatrixAt(i,m4)});pebM.instanceMatrix.needsUpdate=true;
  for(const r of rows){const z=r.d-d,on=r.st!==1&&z>-9&&z<100;r.m.visible=on;if(on)r.m.position.set(r.x,0,z)}
  let n=0;for(const o of g.irons){const z=(o.hit?o.p[2]:o.d)-d;if(z<-9||z>100||n>=NI)continue;if(o.hit){m4.compose(v3.set(o.p[0],o.p[1],z),q4.setFromEuler(e3.set(-o.a,o.q,o.r*o.a*.35)),s3.setScalar(1))}else m4.makeTranslation(ironX(o),0,z);iron.setMatrixAt(n++,m4)}iron.count=n;iron.instanceMatrix.needsUpdate=true;
  for(let i=0;i<NP;i++){const o=P[i];if(o.on)m4.compose(v3.set(o.p[0],o.p[1],o.p[2]-d),o.q,s3.set(...o.s));shI[i%NV].setMatrixAt(i/NV|0,o.on?m4:ZERO)}shI.forEach(m=>m.instanceMatrix.needsUpdate=true);
  const wz=g.end-d;wall.mesh.visible=wz<100;if(wall.mesh.visible){wall.mesh.position.set(0,0,wz-2.2+.17);wall.mesh.updateMatrixWorld()}
  // camera
  const sh=calm?0:g.shake,st=g.real,N=(f,o)=>sin(st*f+o)*.6+sin(st*f*1.71+o*2)*.4;g.cx=lerp(g.cx,g.x,.16);g.fov=lerp(g.fov,g.on?1:0,.09);const f=calm?g.fov*.3:g.fov,k=calm?0:g.kick;
  cam.position.set(g.cx*.74+sh*N(57,0),lerp(4.75,5.5,port)-.6*f+sh*N(49,2),lerp(-6.5,-8.6,port)+.5*k+.35*f);cam.up.set(-(calm?0:g.vx*.0045)+sh*.16*N(43,4),1,0).normalize();cam.lookAt(g.cx*.62,lerp(.95,.95,port),lerp(9,8,port));
  cam.fov=lerp(54,62,port)+f*11-(calm?0:4*g.punch);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  dust.begin();for(const p of D){if(p.t>p.l)continue;const u=p.t/p.l;dust.add(p.x,p.y,p.z-d,p.s+p.g*(1-exp(-2.2*p.t)),p.a*smooth(0,.05,p.t)*Math.pow(1-u,1.5),p.c,p.r+p.t*.5,p.q,.9)}
  for(let i=0;i<9;i++){const z=((i*13.7-d*1)%110+110)%110-6;dust.add((i%2?1:-1)*(3+i%3*1.4),.6,z,3.4,.13*smooth(2,14,z),TAN,i+t*.05,i*1.3,.4)}
  dust.end(cam);present(S,cam,view.fade,.42)}
