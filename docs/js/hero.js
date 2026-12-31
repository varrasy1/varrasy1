import * as THREE from "three";
import {Bull} from "./bull.js";import {buildWall,W} from "./wall.js";import {buildName} from "./letters.js";
import {track,clamp,lerp,smooth,rng,patch,NOISE,tN3} from "./common.js";
import {R,env,dust,present,view,shadowSize,warm as W0} from "./core.js";
const {sin,cos,PI,exp,min,max,abs,hypot,floor}=Math;
const D=10,HIT=6.7,BLACK=5.34; 
/* ---------- time: u = seconds since the hit (wraps), s = physical seconds (slow motion right after the hit) ---------- */
const rate=u=>u<.045?1:u<.11?lerp(1,.085,smooth(.045,.11,u)):u<.56?.085+.05*smooth(.2,.56,u):lerp(.135,1,smooth(.56,1.06,u));
const LUT=[0];for(let i=1;i<=1200;i++)LUT.push(LUT[i-1]+rate((i-.5)/1000)/1000);const S1=LUT[1200],LAG=1.2-S1;
const phys=u=>{if(u>=1.2)return u-LAG;const f=u*1000,i=floor(f);return lerp(LUT[i],LUT[min(i+1,1200)],f-i)};
const sOf=tt=>tt+D-HIT-LAG;              // idle time tt (= t while t<HIT) expressed in s
/* ---------- bull choreography ---------- */
const HOME={x:2.62,z:1.10,yaw:-.86};
const k=(burst,idle)=>track([...burst,...idle.map(([t,v])=>[sOf(t),v])]);
const cs=4.35, run=track([[cs,0],[4.55,.22],[4.8,1.15],[5.0,2.6],[5.18,4.2],[5.36,5.9]]);
const C={
 x:k([[-.5,3.0],[0,2.95],[.35,2.86],[1.05,HOME.x]],[[0,HOME.x]]),
 z:k([[-.5,-8.4],[0,-4.35],[.045,-3.7],[.12,-2.55],[.30,-1.15],[.52,.10],[.8,.95],[1.1,HOME.z]],[[0,HOME.z],[3.55,HOME.z],[4.2,HOME.z-.22],[cs,HOME.z-.22]]),
 yaw:k([[0,-.03],[.3,-.05],[.6,-.22],[1.15,HOME.yaw]],[[0,HOME.yaw],[3.5,HOME.yaw],[4.3,-.74],[4.7,-.70],[4.95,-.42],[5.12,-.14],[5.25,0]]),
 lift:k([[0,.10],[.2,.24],[.40,.02],[.56,-.13],[.85,.03],[1.2,0]],[[0,0],[1.4,0],[1.9,-.02],[3.6,-.02],[4.22,-.13],[4.5,.05],[4.68,.02],[4.86,.12],[5.02,0],[5.2,.10]]),
 pitch:k([[0,.02],[.16,-.13],[.38,.10],[.56,.17],[.85,-.03],[1.2,0]],[[0,0],[3.5,0],[4.22,.09],[4.5,-.10],[4.68,.08],[4.88,-.08],[5.04,.09],[5.25,-.03]]),
 roll:k([[0,0],[.5,.05],[.9,-.05],[1.3,0]],[[0,0]]),
 hips:k([[0,-.16],[.3,-.05],[.6,.16],[1.1,0]],[[0,0],[3.6,0],[4.2,.12],[4.5,-.12],[4.7,.12],[4.9,-.12],[5.05,.12],[5.3,-.1]]),
 neck:k([[0,.38],[.22,.30],[.42,-.02],[.62,.10],[.95,.34],[1.35,.24]],[[0,.27],[.62,.13],[.86,.36],[1.25,.22],[1.6,.30],[2.5,.34],[3.3,.30],[3.55,.10],[3.8,.16],[4.25,.44],[5,.46]]),
 head:k([[0,.52],[.22,.36],[.42,-.12],[.66,.18],[.95,.44],[1.35,.36]],[[0,.42],[.62,.18],[.86,.52],[1.25,.32],[1.6,.40],[2.5,.44],[3.3,.40],[3.55,.04],[3.8,.22],[4.25,.52],[5,.56]]),
 hy:k([[0,0],[.45,.10],[.7,-.05],[1.2,.40]],[[0,.40],[1.2,.40],[1.7,.25],[3.2,.30],[3.55,.12],[3.8,.34],[4.3,.06],[4.8,0]]),
 hr:k([[0,.05],[.35,-.18],[.6,.12],[1.1,-.05]],[[0,-.05],[.6,.02],[1.2,-.05],[3.3,-.04],[3.52,.16],[3.72,-.12],[4.1,0]]),
};
// feet: [y,z] offsets per foot, stance offsets are the rest state
const ST=[[.05,.12],[-.05,-.06],[.03,-.14],[-.04,.12]];
const FY=[k([[0,.55],[.2,.42],[.36,0],[.95,0]],[[0,0],[4.32,0],[4.5,.34],[4.66,0],[4.76,0],[4.9,.40],[5.04,0],[5.12,0],[5.26,.3]]),
 k([[0,.42],[.2,.50],[.42,0],[1.0,0],[1.12,.08],[1.24,0]],[[0,0],[1.52,0],[1.74,.27],[1.90,.05],[1.95,0],[2.28,0],[2.48,.25],[2.62,.05],[2.67,0],[2.98,0],[3.12,.10],[3.26,0],[4.34,0],[4.52,.38],[4.7,0],[4.78,0],[4.93,.42],[5.08,0],[5.14,0],[5.28,.3]]),
 k([[0,.12],[.25,.42],[.5,.20],[.62,0],[1.05,0],[1.18,.07],[1.3,0]],[[0,0],[4.42,0],[4.6,.22],[4.72,0],[4.84,0],[4.98,.22],[5.1,0],[5.3,.2]]),
 k([[0,.05],[.25,.38],[.54,.18],[.66,0],[.9,0],[1.02,.07],[1.14,0]],[[0,0],[4.40,0],[4.57,.22],[4.70,0],[4.82,0],[4.96,.22],[5.08,0],[5.3,.2]])];
const FZ=[k([[0,.36],[.2,.62],[.36,.52],[.7,.42],[1.05,ST[0][1]]],[[0,ST[0][1]],[3.6,ST[0][1]],[4.2,.34],[4.32,.34],[4.5,.40],[4.66,.45],[4.76,-.4],[4.9,.4],[5.04,.45],[5.12,-.4],[5.3,.4]]),
 k([[0,.18],[.2,.52],[.42,.56],[.75,.30],[1.0,.10],[1.24,ST[1][1]]],[[0,ST[1][1]],[1.52,ST[1][1]],[1.76,.40],[1.93,.30],[2.27,-.36],[2.5,.40],[2.65,.30],[2.97,-.36],[3.26,ST[1][1]],[3.6,ST[1][1]],[4.2,.16],[4.34,.16],[4.52,.40],[4.7,.45],[4.78,-.4],[4.93,.4],[5.08,.45],[5.14,-.4],[5.3,.4]]),
 k([[0,-.62],[.25,-.25],[.5,.36],[.62,.46],[.95,.22],[1.05,.1],[1.3,ST[2][1]]],[[0,ST[2][1]],[3.6,ST[2][1]],[4.2,.10],[4.42,-.45],[4.6,.2],[4.72,.42],[4.84,-.45],[4.98,.2],[5.1,.42],[5.3,-.4]]),
 k([[0,-.72],[.25,-.35],[.54,.42],[.66,.52],[.88,.34],[1.14,ST[3][1]]],[[0,ST[3][1]],[3.6,ST[3][1]],[4.2,.34],[4.40,-.35],[4.57,.2],[4.70,.42],[4.82,-.45],[4.96,.2],[5.08,.42],[5.3,-.4]])];
const inp={mx:0,my:0,look:0}; // live only
function bullPose(s){const tt=s-sOf(0),idle=smooth(.9,1.6,s)*(1-smooth(4.0,4.4,tt)),r=run(tt),yaw=C.yaw(s),dx=-HOME.x-.02,dz=7.4-HOME.z,l=hypot(dx,dz);
  const p={x:C.x(s)-(HOME.x+.02)*(1-Math.pow(1-clamp(r/4.6),1.9)),z:C.z(s)+r*1.06,yaw,lift:C.lift(s),pitch:C.pitch(s),roll:C.roll(s),hips:C.hips(s),neck:C.neck(s),head:C.head(s),headYaw:C.hy(s)*.6,neckYaw:C.hy(s)*.55,headRoll:C.hr(s)};
  const b=sin(2*PI*tt/2.5);p.breath=idle*(b*.85+.35*sin(4*PI*tt/2.5+.6))+1.6*exp(-(((tt-.66)/.16)**2))-1.6*exp(-(((tt-.96)/.2)**2));p.neck+=idle*b*.012;p.lift+=idle*b*.007;
  p.neckYaw+=inp.look*inp.mx*.22*idle;p.headYaw+=inp.look*inp.mx*.22*idle;p.head+=inp.look*inp.my*.12*idle;
  p.tail=-.08-.5*(1-idle)+.06*sin(2*PI*tt/2.5);p.tailSide=.10*sin(2*PI*tt/2.5+1)*idle+.09*sin(2*PI*tt/1.25)*idle;
  p.ring=.10*sin(2*PI*tt/1.25)*idle+.8*(C.head(s)-C.head(s-.09));
  p.legs=[0,1,2,3].map(i=>{const y=FY[i](s),z=FZ[i](s),y2=FY[i](s-.03);return{x:ST[i][0],y,z,toe:clamp(y*2.6,0,1.15)*(i<2?1:.9)}});return p}
/* ---------- scene ---------- */
const S=new THREE.Scene();S.environment=env;S.fog=new THREE.Fog(new THREE.Color(.30,.135,.070),10,30);
export const cam=new THREE.PerspectiveCamera(28,1280/560,.05,60);
const dir=(c,i,p,t=[0,0,0])=>{const d=new THREE.DirectionalLight(c,i);d.position.set(...p);d.target.position.set(...t);S.add(d,d.target);return d};
const key=dir(0xffe9d2,4.2,[-6.5,8.5,7.5],[0,0,-2]);key.castShadow=true;key.shadow.mapSize.set(shadowSize,shadowSize);Object.assign(key.shadow.camera,{left:-10,right:9,top:7,bottom:-6,near:1,far:30});key.shadow.normalBias=.03;key.shadow.bias=-.0004;
const rimR=dir(0xff8246,6.5,[7,4.2,-7],[2.5,1,0]),rimL=dir(0xffdcc0,3.2,[-6,4,-5],[2.5,1,0]);
const fill=dir(0xffc9a0,1.7,[7,3.2,8],[2.5,1,0]);
const floor3=new THREE.Mesh(new THREE.PlaneGeometry(60,50),patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.78,envMapIntensity:.5}),{bump:1.3,
  height:"return .05*fbm(vec3(p.xy*1.1,1.))+.014*vn(vec3(p.xy*11.,2.))+.006*vn(vec3(p.xy*36.,5.));",
  color:"float f=fbm(vec3(vR.xy*.9,3.)),g=vn(vec3(vR.xy*17.,8.));diffuseColor.rgb=mix(vec3(.10,.062,.045),vec3(.255,.165,.120),f)*(.75+.5*g);xRough=-.30*smoothstep(.55,.36,f);"}));
floor3.rotation.x=-PI/2;floor3.position.z=-8;floor3.receiveShadow=true;S.add(floor3);
const sky=new THREE.Mesh(new THREE.PlaneGeometry(70,34),new THREE.ShaderMaterial({depthWrite:false,uniforms:{tN3,uT:{value:0},uA:{value:1}},vertexShader:"varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
  fragmentShader:NOISE+`varying vec3 w;uniform float uT,uA;void main(){vec2 p=w.xy;float a=uT*.62831853;vec3 dr=vec3(cos(a),sin(a),0.)*.35;
   float n=fbm(vec3(p*.16,0.)+dr),m=fbm(vec3(p*.42,4.)-dr);float g=exp(-pow(length((p-vec2(6.2,2.))/vec2(8.5,7.2)),2.));float lo=exp(-max(p.y,0.)*.22);
   vec3 c=vec3(.020,.011,.009)+vec3(.15,.060,.030)*lo*(.55+.9*n);c+=vec3(.95,.42,.19)*g*(.45+.95*n*m*2.2);c+=vec3(.75,.55,.36)*pow(g,3.)*.55;
   float sh=0.;for(int i=0;i<4;i++){float f=float(i);float ang=.42+f*.17;vec2 q=p-vec2(9.+f*1.8,14.);float d=abs(q.x*cos(ang)-q.y*-sin(ang)*-1.);sh+=exp(-d*d*(.5+f*.3))*(.5+.5*n);}c+=vec3(.42,.22,.12)*sh*.35*smoothstep(-1.,5.,p.y);gl_FragColor=vec4(c*uA,1.);}`}));
sky.position.set(0,8,-17);S.add(sky);
let name;const names=new Map();
export function setWord(w){if(name)S.remove(name);if(!names.has(w)){if(names.size>1)for(const[k,g]of names)if(k!=="VARRASY"){g.traverse(o=>o.geometry?.dispose());names.delete(k)}
  const n=w.length;names.set(w,buildName(w,-7.3,-7.3+1.5*n,4.4,.75,-6.6))}name=names.get(w);name.userData.w=1.5*w.length;S.add(name)}setWord("VARRASY");
const get=async(u,t)=>{const r=await fetch(u);if(!r.ok)throw Error(u+" "+r.status);return r[t]()};
export const candles=(await get("kerzen.json","json")).slice(-30);
let bins=null;if(!new URLSearchParams(location.search).has("bake"))try{const gz=async u=>{const r=await fetch(u);if(!r.ok)throw 0;return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()};bins=await Promise.all([gz("bull.bin"),gz("wall.bin")])}catch(e){bins=null}
export const bull=new Bull(bins&&bins[0]);S.add(bull.group);
export const wall=buildWall(candles,s=>({x:C.x(s),z:C.z(s),yaw:C.yaw(s)}),bins&&bins[1]);S.add(wall.mesh);
/* chips: closed-form ballistics with bounces */
const NC=520,rc=rng(77),chipG=new THREE.IcosahedronGeometry(1,0);{const p=chipG.attributes.position;for(let i=0;i<p.count;i++){const h=1+.45*sin(p.getX(i)*5+p.getY(i)*9+p.getZ(i)*3);p.setXYZ(i,p.getX(i)*h,p.getY(i)*h*.7,p.getZ(i)*h)}chipG.computeVertexNormals()}
const chips=new THREE.InstancedMesh(chipG,patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,flatShading:true,envMapIntensity:.5}),{color:"diffuseColor.rgb*=mix(vec3(.16,.10,.075),vec3(.42,.30,.225),fbm(vR*2.));"}),NC);chips.castShadow=true;chips.receiveShadow=true;chips.frustumCulled=false;S.add(chips);
const CH=[...Array(NC)].map((_,i)=>{const a=rc()*2*PI,r=Math.sqrt(rc())*1.5,far=i%5===4;const o=far?[lerp(-7,7,rc()),rc()*5,W.z]:[W.ix+cos(a)*r,max(.1,W.iy+sin(a)*r),W.z+.2];const sp=.5+rc();
  const v=far?[(rc()-.5)*1.5,rc()*1,(rc()-.3)*3]:[cos(a)*(1+3.6*rc()),sin(a)*2.4+1+3*rc(),2+10*rc()*sp];return{o,v,t0:far?.15+rc()*.7:rc()*.05,sz:.012+.05*Math.pow(rc(),2.4),ax:new THREE.Vector3(rc()-.5,rc()-.5,rc()-.5).normalize(),w:(rc()-.5)*30,big:0}});
const m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),v3=new THREE.Vector3(),s3=new THREE.Vector3();
function chipsAt(s){for(let i=0;i<NC;i++){const c=CH[i];let t=s-c.t0,[x,y,z]=c.o,vy=c.v[1],vx=c.v[0],vz=c.v[2],an=0;if(t<0){m4.makeScale(0,0,0);chips.setMatrixAt(i,m4);continue}
  for(let b=0;b<4;b++){const g=9.81,h=max(y-c.sz*.6,0),tf=(vy+Math.sqrt(vy*vy+2*g*h))/g,d=min(t,tf);x+=vx*d;z+=vz*d;y+=vy*d-g*d*d/2;an+=c.w*d*(1-b*.25);t-=d;if(t<=0)break;y=c.sz*.6;vy=(g*tf-vy)*.30;vx*=.5;vz*=.5;if(b===3)break}
  q4.setFromAxisAngle(c.ax,an);const nearCam=smooth(.4,1.2,hypot(x,y-.72,z-7.4));s3.setScalar(c.sz*nearCam);m4.compose(v3.set(x,y,z),q4,s3);chips.setMatrixAt(i,m4)}chips.instanceMatrix.needsUpdate=true}
/* sparks: iron horns on stone, short hot streaks */
const NS=90,spG=new THREE.BufferGeometry(),spP=new Float32Array(NS*6),spC=new Float32Array(NS*6);spG.setAttribute("position",new THREE.BufferAttribute(spP,3));spG.setAttribute("color",new THREE.BufferAttribute(spC,3));
const sparks=new THREE.LineSegments(spG,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));sparks.frustumCulled=false;S.add(sparks);
const rs=rng(9),SP=[...Array(NS)].map((_,i)=>{const sc=i>=60,a=rs()*2*PI;return{sc,sd:i%2?1:-1,v:sc?[(rs()-.7)*2,.6+rs()*2,-.5-rs()*2.4]:[cos(a)*(1+5*rs()),sin(a)*4+1,2+8*rs()],l:sc?.2+.25*rs():.25+.5*rs(),d:rs()*.06}});
/* ---------- dust ---------- */
const rd=rng(21),rr=(a,b)=>lerp(a,b,rd());
const BU=[...Array(84)].map(()=>{const a=rd()*2*PI,r=Math.sqrt(rd())*1.7;return{p:[W.ix+cos(a)*r,max(.2,W.iy+sin(a)*r),W.z+rr(-.3,.3)],v:[cos(a)*rr(.6,5),max(sin(a)*rr(.5,3.2),-.4)+.4,rr(1,8.5)],s:rr(.35,.9),g:rr(1.1,2.3),l:rr(1.0,2.6),d:rr(0,.12),r:rd()*6,q:rd()*9,a:rr(.35,.75)}});
const FA=[...Array(74)].map((_,i)=>{const x=lerp(-8,8,(i+rd())/74);return{x,z:W.z+rr(-.6,1.0),t:.50+abs(x-W.ix)*.085+rr(0,.35),vx:rr(-.8,.8),vz:rr(-1.2,2.0),vy:rr(.15,1.1),s:rr(.5,.9),g:rr(.9,1.9),l:rr(1.5,3.0),r:rd()*6,q:rd()*9,a:rr(.35,.72)}});
const AM=[...Array(13)].map((_,i)=>({x:lerp(-7,8,(i+.5)/13),y:rr(.2,1.1),z:rr(-5.2,-3.4),s:rr(1.8,3.0),f:rd()*6.28,q:rd()*9,a:rr(.10,.2)}));
const SN=[...Array(26)].map((_,i)=>({k:i%2,d:rr(0,.28),v:rr(1.6,3.4),jx:rr(-.35,.35),jy:rr(-.1,.35),jz:rr(-.3,.3),l:rr(.5,1.25),r:rd()*6,q:rd()*9}));
const PF=[...Array(14)].map(()=>({x:rr(-.25,.25),vx:rr(-.8,.8),vy:rr(.3,1.2),vz:rr(-1.4,.2),l:rr(.5,1.2),d:rr(0,.12),r:rd()*6,q:rd()*9,s:rr(.10,.2)}));
const TAN=[.62,.36,.225],WARM=[.85,.48,.28],STEAM=[.92,.82,.72];
const nosAt={};function nostrilAt(tt){const key=tt.toFixed(2);if(nosAt[key])return nosAt[key];bull.pose(bullPose(sOf(tt)));return nosAt[key]={n:bull.nostril.map(v=>v.clone()),d:bull.breathDir.clone(),f:bull.feet.map(v=>v.clone())}}
const SNORT=[[.85,.9],[1.85,.45],[3.60,.6],[4.12,.3],[-.34,1.15]],THUD=[[5.62,.35],[5.92,.6],[6.20,.85],[6.45,1.25]],PUFF=[[1.93,1,1],[2.12,1,.7],[4.40,2,1.1],[4.44,3,1.1],[4.68,0,1],[4.84,2,1.1],[5.06,1,1]];
SNORT.forEach(([t])=>nostrilAt(t));PUFF.forEach(([t])=>nostrilAt(t));nostrilAt(-1.9);nostrilAt(-2.1);
const LAND=[[-2.16,0],[-2.10,1],[-1.92,2],[-1.86,3],[-1.75,0],[-1.7,1]];LAND.forEach(([t])=>nostrilAt(t));
function dustAt(t,u,s,wt){dust.begin();const tt=u-(D-HIT),walled=t>BLACK&&t<HIT;
  if(!walled){
    for(const a of AM)dust.add(a.x+.6*sin(2*PI*wt/D+a.f),a.y+.12*cos(2*PI*wt/D+a.f),a.z,a.s,a.a*(a.x>1?1.25:.7),a.x>1?WARM:TAN,a.f+.25*sin(2*PI*wt/D+a.f),a.q,.55);
    const fl=exp(-max(s,0)*4.5);for(const b of BU){const a=s-b.d;if(a<0||a>b.l)continue;const e=(1-exp(-2.6*a))/2.6,k=a/b.l;dust.add(b.p[0]+b.v[0]*e,b.p[1]+b.v[1]*e-.10*a*a,b.p[2]+b.v[2]*e,b.s+b.g*(1-exp(-1.8*a)),b.a*smooth(0,.03,a)*Math.pow(1-k,1.5),b.v[2]<4.5?[.62+1.5*fl,.36+.80*fl,.225+.38*fl]:TAN,b.r+a*.35,b.q,.92)}
    for(const f of FA){const a=s-f.t;if(a<0||a>f.l)continue;const e=(1-exp(-1.5*a))/1.5,k=a/f.l;dust.add(f.x+f.vx*e,.25+f.vy*e,f.z+f.vz*e,f.s+f.g*(1-exp(-1.5*a)),f.a*smooth(0,.16,a)*Math.pow(1-k,1.35),TAN,f.r+a*.22,f.q,.72)}
    for(const[t0,p]of SNORT)for(const n of SN){const a=tt-t0-n.d;if(a<0||a>n.l)continue;const o=nostrilAt(t0),b=o.n[n.k],e=(1-exp(-3.4*a))/3.4,k=a/n.l,sd=n.k?-1:1,v=n.v*(.6+.5*p);
      dust.add(b.x+(o.d.x*v+n.jx+sd*.85*cos(HOME.yaw))*e,b.y+(o.d.y*v+n.jy)*e+.22*a*a,b.z+(o.d.z*v+n.jz-sd*.85*sin(HOME.yaw))*e,.035+.42*(1-exp(-2.2*a)),.40*p*smooth(0,.03,a)*Math.pow(1-k,1.6),STEAM,n.r+a,n.q,1,1)}
    const puff=(o,p,a0)=>{for(const f of PF){const a=a0-f.d;if(a<0||a>f.l)continue;const e=(1-exp(-3*a))/3;dust.add(o.x+f.x*.5+f.vx*p*e,.06+f.vy*p*e*.8,o.z+f.vz*p*e,f.s+.55*p*(1-exp(-2.5*a)),.55*smooth(0,.03,a)*Math.pow(1-a/f.l,1.4),TAN,f.r+a,f.q,.8,1)}};
    for(const[t0,i,p]of PUFF)puff(nostrilAt(t0).f[i],p,tt-t0);for(const[t0,i]of LAND)puff(nostrilAt(t0).f[i],1.5,tt-t0);
  }else for(const[t0,p]of THUD)for(let i=0;i<PF.length*2;i++){const f=PF[i%14],a=t-t0-f.d*1.6;if(a<0||a>1.3)continue;const x=i<14?W.ix+f.x*7+f.vx*1.2:lerp(-5,5,(f.q/9)),y=i<14?W.iy+f.vz*1.2+1.4:3.2+f.vy;dust.add(x+f.vx*.3*a,y-(.4+f.vy*.4)*a-.5*a*a,W.z+.30+.25*a,.10+.45*a*p,.42*min(p,1)*smooth(0,.05,a)*(1-a/1.3),TAN,f.r+a*.5,f.q,1.2,1)}
  dust.end(cam)}
/* ---------- framing: wide = the approved shot, tall = its own poster ---------- */
const beam=new THREE.Mesh(new THREE.BoxGeometry(30,.9,2.2),patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.86,envMapIntensity:.5}),{bump:1.4,height:"return .06*fbm(p*2.)+.02*vn(p*vec3(9.,30.,9.));",color:"diffuseColor.rgb=mix(vec3(.05,.036,.031),vec3(.17,.12,.10),fbm(vR*2.4));"}));beam.position.set(2.4,2.75,-6.75);beam.castShadow=beam.receiveShadow=true;S.add(beam);
let tall=0;export function frame(w,h){cam.aspect=w/h;tall=cam.aspect<1?1:0;const base=1280/560,hf=Math.tan(14*PI/180)*base;
  cam.fov=tall?46:2*Math.atan(cam.aspect>=base?Math.tan(14*PI/180):hf/cam.aspect)*180/PI;if(tall)cam.setViewOffset(w,h,0,h*.165,w,h);else cam.clearViewOffset();beam.visible=!!tall;cam.updateProjectionMatrix()}
/* ---------- the frame ---------- */
const shakeN=(t,f)=>sin(t*f)*.6+sin(t*f*1.73+1.3)*.4;
export const blend={a:0,d:{}};export const PARTS=["x","z","yaw","lift","pitch","neck","head","headYaw","neckYaw","headRoll","tail","tailSide","breath"];export const HITT=HIT;export const poseAt=t=>bullPose(t>=HIT?phys(t-HIT):sOf(t));
export function draw(t,wt=t,calm=false){t=((t%D)+D)%D;if(bull.group.parent!==S)S.add(bull.group);if(wall.mesh.parent!==S){S.add(wall.mesh);wall.mesh.position.set(0,0,0);wall.mesh.rotation.y=0;wall.mesh.visible=true;wall.mesh.updateMatrixWorld()}
  const u=(t-HIT+D)%D,s=phys(u),tt=u-(D-HIT),walled=t>=BLACK&&t<HIT;
  // camera
  let px=0,y=.72,z=7.4,x=0,ly=1.62,rz=0;x+=.10*sin(2*PI*wt/D);y+=.03*sin(4*PI*wt/D);
  const w0=walled?smooth(BLACK,HIT,t):0;if(walled){z=7.25-.35*w0}else{const pu=u<3?1-smooth(.35,1.75,u):0,pi=pu*smooth(-.4,.55,u);z-=.35*(u<3?1:0)*(1-smooth(0,.5,u))+1.25*pi;x+=.85*pi;px=pi}
  let sh=0;for(const[a,p]of THUD)if(walled&&t>=a)sh+=.018*p*exp(-(t-a)*9);if(u<3)sh+=.10*exp(-s*3.2)*smooth(0,.02,s);if(!walled&&tt>4.4)sh+=.022*smooth(4.4,5.2,tt);
  const rake=walled?1:u<3?1-smooth(.75,1.7,u):0;
  if(calm)sh=0;const st=walled?t:s*1.0+20;x+=sh*shakeN(st,61);y+=sh*shakeN(st+3,53);rz=sh*.18*shakeN(st+7,47);
  const lx=inp.look*inp.mx,lyy=inp.look*inp.my;cam.position.set(x+lx*.8,y-lyy*.25+ (lyy<0?0:0),z);cam.up.set(sin(rz),cos(rz),0);cam.lookAt(x*.4+lx*.15+px*.75,ly-.12*px,0);
  if(tall){const f=u<3&&!walled?1-smooth(.5,1.8,u):0,cx=lerp(1.75,2.7,f);cam.position.set(cx+(x-px)+lx*.5,y+.55,z+2.6);cam.lookAt(lerp(2.0,2.8,f)+lx*.15,lerp(2.2,1.9,f),0)}
  name.position.set(tall?2.3+7.3-name.userData.w*.36:0,tall?3.2:0,tall?-3:0);name.scale.setScalar(tall?.55:1);if(tall)name.position.x=2.28+7.3*.55-name.userData.w*.275;beam.visible=!!tall&&!walled;cam.updateMatrixWorld();
  // actors
  const p=bullPose(s);if(blend.a>0){for(const kk in blend.d)p[kk]+=blend.d[kk]*blend.a}bull.group.visible=!walled;name.visible=!walled;chips.visible=!walled;sparks.visible=!walled;
  if(!walled){bull.pose(p);chipsAt(s)}
  bull.uHeat.value=.42+.12*sin(2*PI*t/2.5)+.9*smooth(3.4,4.4,tt)*(tt<6?1:0)+1.1*exp(-s*1.4);
  wall.set(walled?0:s);wall.U.uCrack.value=walled?6.2*(1-exp(-max(0,t-6.45)*13))*(t>6.45?1:0)+(t>6.2?.55:0):9*(1-smooth(.1,.5,s));wall.U.uHot.value=walled?.0:0;
  // sparks
  for(let i=0;i<NS;i++){const o=SP[i];let a,b0;if(o.sc){const t0=i%2?1.96:2.68;a=tt-t0-o.d*3;b0=nostrilAt(i%2?1.93:2.65).f[1];b0=[b0.x,.03,b0.z]}else{a=s-o.d;b0=[W.ix+o.sd*.62,1.25,W.z+.2]}
    const on=a>0&&a<o.l,f=on?(1-a/o.l):0;for(let e=0;e<2;e++){const q=max(0,a-e*.022),j=i*6+e*3;spP[j]=b0[0]+o.v[0]*q;spP[j+1]=max(.01,b0[1]+o.v[1]*q-4.9*q*q);spP[j+2]=b0[2]+o.v[2]*q;const g=f*(e?.15:1)*3;spC[j]=g*1.5;spC[j+1]=g*.62;spC[j+2]=g*.2}}
  spG.attributes.position.needsUpdate=spG.attributes.color.needsUpdate=true;
  // light: the wall gets a raking lamp, the open hall gets back light
  const fin=walled?smooth(BLACK+.12,BLACK+.72,t):1;key.position.set(lerp(-6.5,-9.5,rake),lerp(8.5,5.6,rake),lerp(7.5,.9,rake));key.intensity=walled?8.5*fin:lerp(4.2,8.5,rake);rimR.intensity=walled?0:6.5;rimL.intensity=walled?0:3.2;fill.intensity=1.5*(1-rake);S.environmentIntensity=walled?.40*fin:lerp(1,.6,rake);
  sky.material.uniforms.uT.value=wt;sky.material.uniforms.uA.value=1+1.6*exp(-s*2.0)*(walled?0:1);
  const fade=walled?smooth(BLACK+.05,BLACK+.5,t):1-smooth(5.235,5.32,tt);
  dustAt(t,u,s,wt);
  present(S,cam,fade*view.fade)}
export const warm=()=>W0(S,cam);
export const HOLD=3.45,LOOP=D;

/* dev only: index.html?bake writes the two geometry files */
if(new URLSearchParams(location.search).has("bake")){const b64=b=>{let s="";const u=new Uint8Array(b);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};window.BAKE=()=>({bull:b64(bull.bake()),wall:b64(wall.bake())})}
