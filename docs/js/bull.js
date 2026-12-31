// The bull: ~70 signed-distance muscles -> surface nets mesh -> automatic bone weights from the same distances.
import * as THREE from "three";
import {patch,clamp,lerp,smooth,pack,unpack} from "./common.js";
const {hypot,abs,min,max,cos,sin,atan2,acos,PI}=Math;
export const J={ // rest joints, x = left side
  neck:[0,1.36,.72], head:[0,1.50,1.40],
  f:[[.33,1.14,.50],[.345,.80,.38],[.335,.46,.49],[.33,.155,.45]],
  h:[[.24,1.24,-.95],[.295,.86,-.82],[.28,.54,-1.13],[.28,.155,-1.06]],
  tail:[[0,1.50,-1.36],[0,1.22,-1.52],[0,.85,-1.52]]};
const TH=-.60, hc=cos(TH), hs=sin(TH);              // head tilt in rest pose
export const headRest=new THREE.Matrix4().makeTranslation(...J.head).multiply(new THREE.Matrix4().makeRotationX(TH));
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};
// ---- primitives, all evaluated on |x|
const P=[];let grpHead=false;
function add(f,bone,k,c,R){P.push({f,bone,k,c,R,head:grpHead})}
function ell(bone,k,c,r,rx=0,rz=0){const cx=cos(-rx),sx=sin(-rx),cz=cos(-rz),sz=sin(-rz),R=max(...r);
  add((x,y,z)=>{x-=c[0];y-=c[1];z-=c[2];if(rx){const t=y*cx-z*sx;z=y*sx+z*cx;y=t}if(rz){const t=x*cz-y*sz;y=x*sz+y*cz;x=t}
    const a=x/r[0],b=y/r[1],d=z/r[2],k0=Math.sqrt(a*a+b*b+d*d),k1=hypot(a/r[0],b/r[1],d/r[2]);return k1<1e-6?-min(...r):k0*(k0-1)/k1},bone,k,c,R)}
function cap(bone,k,a,b,ra,rb,sx=1){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=d[0]*d[0]+d[1]*d[1]+d[2]*d[2],m=(a[0]+b[0])/2;
  add((x,y,z)=>{x=m+(x-m)/sx;const px=x-a[0],py=y-a[1],pz=z-a[2],t=clamp((px*d[0]+py*d[1]+pz*d[2])/L);return(hypot(px-t*d[0],py-t*d[1],pz-t*d[2])-lerp(ra,rb,t))*min(1,sx)},bone,k,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],Math.sqrt(L)/2+max(ra,rb)*max(1,sx))}
// ---- torso
ell("body",.10,[0,1.25,.16],[.45,.47,.86]);
ell("body",.12,[0,1.18,.72],[.43,.45,.40]);
ell("body",.10,[0,1.24,-.55],[.33,.31,.62]);
ell("body",.12,[0,1.64,.50],[.26,.45,.56],-.12);            // hump
ell("body",.08,[.15,1.77,.52],[.15,.25,.40],-.15);
ell("body",.07,[.13,1.42,-.42],[.13,.14,.70]);               // loin muscles either side of the spine
ell("body",.05,[.35,1.44,.50],[.165,.42,.22],.32,.22);       // shoulder blade front
ell("body",.05,[.37,1.36,.16],[.13,.40,.23],.42,.14);        // lat behind it
ell("body",.05,[.40,1.10,-.12],[.09,.30,.32],.5);
ell("body",.05,[.19,1.00,.95],[.20,.25,.19],-.2);             // pecs
ell("body",.06,[0,.86,.80],[.15,.20,.36]);                   // brisket
ell("body",.08,[.18,.90,.1],[.18,.12,.60],.12);               // belly line
ell("body",.05,[.33,1.05,-.50],[.10,.20,.34],-.5);           // flank
// hips, small on purpose
ell("hips",.10,[0,1.26,-1.05],[.31,.33,.40]);
ell("hips",.06,[.17,1.40,-1.02],[.16,.18,.36],.15);
// ---- neck
cap("neck",.12,[0,1.42,.70],[0,1.42,1.36],.47,.315,.80);
ell("neck",.10,[0,1.74,.98],[.17,.24,.52],.22);              // crest
ell("neck",.05,[.24,1.50,1.02],[.12,.17,.44],.18,.2);        // neck cords
ell("neck",.05,[.25,1.24,1.04],[.12,.15,.40],-.12,-.2);
ell("neck",.06,[0,1.08,1.10],[.065,.24,.32],-.45);           // dewlap
// ---- front leg
for(const[b,j]of[["f",J.f]]){const[S,E,K,F]=j;
  ell("fu",.05,[.385,1.08,.52],[.135,.30,.20],-.1,.05);      // deltoid
  ell("fu",.05,[.395,1.00,.30],[.13,.25,.20],.55);           // triceps
  cap("fu",.05,S,E,.18,.145);
  cap("fm",.045,E,K,.145,.092);
  ell("fm",.035,[.395,.73,.46],[.085,.18,.095],-.25);ell("fm",.035,[.30,.71,.37],[.08,.18,.09],-.2);
  ell("fm",.03,[K[0],K[1],K[2]+.012],[.100,.100,.104]);      // knee
  cap("fl",.03,K,F,.076,.066);cap("fl",.02,[K[0],K[1]-.02,K[2]-.05],[F[0],F[1]+.01,F[2]-.035],.034,.038);
  ell("fl",.025,F,[.084,.066,.088]);}
// ---- hind leg
{const[H,T,C,F]=J.h;
  ell("hu",.05,[.265,1.14,-.98],[.17,.40,.30],-.18,.06);
  ell("hu",.045,[.29,1.02,-.80],[.14,.34,.17],-.25,.05);     // quad
  ell("hu",.045,[.25,1.05,-1.20],[.12,.36,.14],.12);         // hamstring
  cap("hm",.05,T,C,.155,.084);ell("hm",.04,[.295,.74,-.95],[.105,.18,.125],.6);
  cap("hm",.03,[C[0],.74,-1.17],[C[0],C[1]+.03,C[2]-.05],.042,.042); // achilles
  ell("hm",.03,[C[0],C[1],C[2]-.015],[.080,.100,.102]);
  cap("hl",.03,C,F,.074,.064);ell("hl",.025,F,[.080,.066,.086]);}
// ---- tail root
cap("tail0",.05,[0,1.46,-1.30],J.tail[1],.062,.034);cap("tail1",.03,J.tail[1],J.tail[2],.034,.024);
ell("tail2",.04,[0,.70,-1.52],[.075,.20,.075]);ell("tail2",.04,[0,.50,-1.53],[.045,.18,.045]);
// ---- head, own frame: y up the face, z out of the forehead
grpHead=true;const NP=P.length;
ell("head",.08,[0,-.05,.02],[.215,.20,.20]);
ell("head",.07,[0,.05,.07],[.23,.125,.14]);                  // poll between the horns
ell("head",.06,[0,-.15,.13],[.185,.20,.115]);                // forehead plate
cap("head",.08,[0,-.14,.07],[0,-.56,.115],.165,.108,1.08);
ell("head",.05,[0,-.40,.165],[.062,.24,.075],.04);           // nose ridge
ell("head",.05,[0,-.615,.115],[.150,.115,.135]);             // muzzle
ell("head",.03,[.082,-.625,.185],[.066,.066,.072]);          // nostril wings
ell("head",.04,[0,-.70,.055],[.105,.075,.105]);              // chin
ell("head",.05,[.125,-.26,-.03],[.075,.20,.155],.12);        // cheek plate
ell("head",.06,[0,-.40,-.04],[.105,.27,.105],.18);           // jaw
cap("head",.035,[.075,-.175,.215],[.205,-.085,.135],.036,.050); // angry brow
cap("head",.04,[.195,-.20,.115],[.12,-.40,.13],.034,.026);   // cheekbone
cap("head",.05,[.15,.05,.02],[.25,.065,.02],.105,.095);      // horn bosses
ell("head",.03,[.285,-.055,-.035],[.12,.050,.035],0,-.25);   // ears
ell("head",.03,[.345,-.075,-.030],[.085,.058,.022],0,-.35);
grpHead=false;
const CUT=[[[.190,-.180,.172],[.046,.027,.046]],[[.092,-.640,.262],[.030,.040,.046]],[[.105,-.625,.262],[.034,.022,.040]]];
const ellD=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k0=Math.sqrt(a*a+b*b+d*d),k1=hypot(a/r[0],b/r[1],d/r[2]);return k1<1e-6?-min(...r):k0*(k0-1)/k1};
const toHead=(y,z)=>{y-=J.head[1];z-=J.head[2];return[y*hc+z*hs,-y*hs+z*hc]};
P.forEach(p=>{if(p.head){const[,y,z]=p.c;p.wc=[p.c[0],J.head[1]+y*hc-z*hs,J.head[2]+y*hs+z*hc]}else p.wc=p.c});
function sdf(x,y,z,list){const ax=abs(x);let hy=0,hz=0,h=0,d=9,dh=9;
  for(const p of list){if(p.head){if(!h){[hy,hz]=toHead(y,z);h=1}dh=smin(dh,p.f(ax,hy,hz),p.k)}else d=smin(d,p.f(ax,y,z),p.k)}
  if(h){for(const[c,r]of CUT)dh=-smin(-dh,ellD(ax,hy,hz,c,r),.022);
    dh+=.010*Math.exp(-((hy+.672-ax*ax*1.6)**2)/.00006)*(hz>.0?1:0)}
  d=smin(d,dh,.07);
  // skin: neck folds, ribs, veins of muscle fibre
  if(d<.05&&d>-.05){const n=smooth(.80,1.0,z)*(1-smooth(1.28,1.42,z))*smooth(.9,1.1,y);if(n>0)d+=n*.0055*sin(z*30+y*9+2.4*sin(y*4.3+z*5)+1.3*sin(y*13))*smooth(.08,.22,ax)*(.55+.45*sin(y*7+z*4));
    const r=smooth(-.62,-.45,z)*(1-smooth(-.05,.1,z))*smooth(.85,.98,y)*(1-smooth(1.25,1.4,y));if(r>0)d+=r*.0050*sin(z*36+y*14)}
  return d}
function axis(parts){const a=[];for(const[from,to,h]of parts){const n=Math.round((to-from)/h);for(let i=0;i<n;i++)a.push(from+(to-from)*i/n)}a.push(parts.at(-1)[1]);return Float64Array.from(a)}
export function buildBull(q=1){
  const X=axis([[-.72,-.42,.020/q],[-.42,.42,.0155/q],[.42,.72,.020/q]]),Y=axis([[.06,.80,.0165/q],[.80,2.12,.0165/q]]),Z=axis([[-1.66,-.4,.021/q],[-.4,1.26,.019/q],[1.26,2.12,.0122/q]]);
  const nx=X.length,ny=Y.length,nz=Z.length,F=new Float32Array(nx*ny*nz).fill(1),id=(i,j,k)=>i+nx*(j+ny*k),B=8;
  for(let k0=0;k0<nz;k0+=B)for(let j0=0;j0<ny;j0+=B)for(let i0=0;i0<nx;i0+=B){
    const i1=min(i0+B,nx),j1=min(j0+B,ny),k1=min(k0+B,nz),cx=(X[i0]+X[i1-1])/2,cy=(Y[j0]+Y[j1-1])/2,cz=(Z[k0]+Z[k1-1])/2,R=hypot(X[i1-1]-cx,Y[j1-1]-cy,Z[k1-1]-cz)+.03;
    const L=P.filter(p=>hypot(abs(cx)-p.wc[0],cy-p.wc[1],cz-p.wc[2])<p.R+R+.16);if(!L.length)continue;
    const dc=sdf(cx,cy,cz,L);if(abs(dc)>R*1.9+.05){const v=dc<0?-1:1;for(let k=k0;k<k1;k++)for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)F[id(i,j,k)]=v;continue}
    for(let k=k0;k<k1;k++)for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)F[id(i,j,k)]=sdf(X[i],Y[j],Z[k],L)}
  // surface nets
  const V=[],I=[],map=new Int32Array(nx*ny*nz).fill(-1),g=new Float32Array(8);
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;for(let c=0;c<8;c++){g[c]=F[id(i+(c&1),j+(c>>1&1),k+(c>>2))];if(g[c]<0)m|=1<<c}
    if(m===0||m===255)continue;let x=0,y=0,z=0,n=0;
    for(let a=0;a<8;a++)for(let b=1;b<8;b<<=1){const e=a|b;if(e===a)continue;if((g[a]<0)===(g[e]<0))continue;const t=g[a]/(g[a]-g[e]);
      x+=(a&1)+(b===1?t:0);y+=(a>>1&1)+(b===2?t:0);z+=(a>>2)+(b===4?t:0);n++}
    map[id(i,j,k)]=V.length/3;V.push(lerp(X[i],X[i+1],x/n),lerp(Y[j],Y[j+1],y/n),lerp(Z[k],Z[k+1],z/n))}
  const quad=(a,b,c,d,f)=>{if(min(a,b,c,d)<0)return;f?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=F[id(i,j,k)]<0;
    if(s!==F[id(i+1,j,k)]<0)quad(map[id(i,j-1,k-1)],map[id(i,j,k-1)],map[id(i,j,k)],map[id(i,j-1,k)],s);
    if(s!==F[id(i,j+1,k)]<0)quad(map[id(i-1,j,k-1)],map[id(i-1,j,k)],map[id(i,j,k)],map[id(i,j,k-1)],s);
    if(s!==F[id(i,j,k+1)]<0)quad(map[id(i-1,j-1,k)],map[id(i,j-1,k)],map[id(i,j,k)],map[id(i-1,j,k)],s)}
  // normals (sdf gradient), cavity AO, weights
  const n=V.length/3,N=new Float32Array(n*3),AO=new Float32Array(n),SI=new Uint16Array(n*4),SW=new Float32Array(n*4);
  for(let v=0;v<n;v++){const x=V[v*3],y=V[v*3+1],z=V[v*3+2],L=P.filter(p=>hypot(abs(x)-p.wc[0],y-p.wc[1],z-p.wc[2])<p.R+.30),e=.006;
    let a=sdf(x+e,y,z,L)-sdf(x-e,y,z,L),b=sdf(x,y+e,z,L)-sdf(x,y-e,z,L),c=sdf(x,y,z+e,L)-sdf(x,y,z-e,L),l=hypot(a,b,c)||1;a/=l;b/=l;c/=l;N.set([a,b,c],v*3);
    let o=0;for(const[h,w]of[[.03,.40],[.075,.35],[.16,.25]])o+=w*clamp(sdf(x+a*h,y+b*h,z+c*h,L)/h);AO[v]=o;
    const D={};let[hy,hz]=toHead(y,z);for(const p of L){const s=p.bone.length===2?p.bone+(x>0?"l":"r"):p.bone,d=p.head?p.f(abs(x),hy,hz):p.f(abs(x),y,z);if(!(s in D)||d<D[s])D[s]=d}
    let m=min(...Object.values(D)),w=Object.entries(D).map(([s,d])=>[BONES.indexOf(s),Math.exp(-(d-m)/(s[0]==="h"&&s!=="hips"&&s!=="head"||s[0]==="f"?.028:.055))]).sort((p,q)=>q[1]-p[1]).slice(0,4),sum=w.reduce((p,q)=>p+q[1],0);
    w.forEach(([b,q],i)=>{SI[v*4+i]=b;SW[v*4+i]=q/sum})}
  const G=new THREE.BufferGeometry();G.setAttribute("position",new THREE.Float32BufferAttribute(V,3));G.setAttribute("normal",new THREE.BufferAttribute(N,3));G.setAttribute("ao",new THREE.BufferAttribute(AO,1));
  G.setAttribute("skinIndex",new THREE.BufferAttribute(SI,4));G.setAttribute("skinWeight",new THREE.BufferAttribute(SW,4));G.setIndex(I);return G}
export const BONES=["body","hips","neck","head","tail0","tail1","tail2"];for(const l of["f","h"])for(const s of["l","r"])for(const p of["u","m","l","k"])BONES.push(l+p+s);

// ---- horns, hoofs, ring, eyes
function sweep(pts,rad,seg=60,rs=20,ridge=0){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),pos=[],idx=[],u=[];const fr=c.computeFrenetFrames(seg);
  for(let i=0;i<=seg;i++){const t=i/seg,p=c.getPointAt(t),f=t*(rad.length-1),k=min(f|0,rad.length-2);let r=lerp(rad[k],rad[k+1],f-k);r*=1+ridge*(1-smooth(.15,.5,t))*sin(t*150);if(i===seg)r=.0005;
    for(let j=0;j<=rs;j++){const a=j/rs*2*PI,q=p.clone().addScaledVector(fr.normals[i],r*cos(a)).addScaledVector(fr.binormals[i],r*sin(a));pos.push(q.x,q.y,q.z);u.push(t)}}
  for(let i=0;i<seg;i++)for(let j=0;j<rs;j++){const a=i*(rs+1)+j,b=a+rs+1;idx.push(a,a+1,b,b,a+1,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("ht",new THREE.Float32BufferAttribute(u,1));g.setIndex(idx);g.computeVertexNormals();return g}
function hoof(){const g=new THREE.BufferGeometry(),pos=[],idx=[],rs=22,rows=[[.135,.056,.050,0],[.105,.066,.066,.012],[.04,.080,.088,.034],[.006,.086,.098,.044],[0,.080,.092,.044],[0,.001,.001,.04]];
  rows.forEach(([y,rx,rz,o])=>{rx*=1.2;rz*=1.16;o*=1.1;for(let j=0;j<=rs;j++){const a=j/rs*2*PI,s=sin(a),c=cos(a),cl=1-.24*Math.exp(-(s*s)/.018)*(c>0?1:.2);pos.push(rx*s*(c>0?1:.92),y,o+rz*c*cl)}});
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<rs;j++){const a=i*(rs+1)+j,b=a+rs+1;idx.push(a,b,a+1,b,b+1,a+1)}
  g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}

const BRAND=`float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);vec2 q=p-a-t*d;return max(abs(q.x)*.9+abs(q.y)*.35,abs(q.y)*.9+abs(q.x)*.35);}
 float mark(vec2 p){float d=min(seg(p,vec2(-.95,.62),vec2(-.18,.02)),seg(p,vec2(-.18,.02),vec2(-.95,-.58)));return min(d,seg(p,vec2(.12,-.58),vec2(1.,-.58)));}
 float brand(vec3 p){vec3 q=p-vec3(${J.head});vec3 h=vec3(q.x,q.y*${hc.toFixed(5)}+q.z*(${hs.toFixed(5)}),-q.y*(${hs.toFixed(5)})+q.z*${hc.toFixed(5)});
  float d=9.;if(p.z>1.3&&h.z>.08)d=mark((h.xy-vec2(0.,-.060))/.080)*.080;
  if(p.x>.2&&p.z<.6)d=min(d,mark(vec2(-(p.z+.36),p.y-1.22)/.17)*.17);return d;}`;
const Q=2.5/32767;
function unpackBull(b){const[p,n,ao,si,sw,ix]=unpack(b),g=new THREE.BufferGeometry(),f=new Float32Array(p.length);for(let i=0;i<p.length;i++)f[i]=p[i]*Q;g.setAttribute("position",new THREE.BufferAttribute(f,3));const nf=new Float32Array(n.length);for(let i=0;i<n.length;i++)nf[i]=n[i]/32767;g.setAttribute("normal",new THREE.BufferAttribute(nf,3));
  g.setAttribute("ao",new THREE.BufferAttribute(ao,1,true));g.setAttribute("skinIndex",new THREE.BufferAttribute(new Uint16Array(si),4));const w=new Float32Array(sw.length);for(let i=0;i<w.length;i++)w[i]=sw[i]/65535;g.setAttribute("skinWeight",new THREE.BufferAttribute(w,4));g.setIndex(new THREE.BufferAttribute(ix,1));return g}
export class Bull{
  bake(){const a=this.geo.attributes,q=(s,k,T)=>T.from(s.array,v=>Math.round(v*k));return pack([q(a.position,1/Q,Int16Array),q(a.normal,32767,Int16Array),q(a.ao,255,Uint8Array),Uint8Array.from(a.skinIndex.array),q(a.skinWeight,65535,Uint16Array),Uint32Array.from(this.geo.index.array)])}
  constructor(bin){
    this.group=new THREE.Group();this.uHeat={value:.6};
    const hide=patch(new THREE.MeshPhysicalMaterial({color:0x17100d,metalness:.62,roughness:.40,envMapIntensity:1,clearcoat:.35,clearcoatRoughness:.32}),{
      uniforms:{uHeat:this.uHeat},attrs:"attribute float ao;",vary:"varying float vAO;",vert:"vAO=ao;",pars:BRAND+"uniform float uHeat;",
      height:`float d=brand(p);float b=smoothstep(.024,.008,d);float n=vn(p*vec3(26.,22.,26.));float dents=smoothstep(.25,.75,n);return .0045*dents+.0016*vn(p*vec3(90.,40.,90.))+.0007*vn(p*210.)-.010*b+.006*smoothstep(.045,.026,d)*(1.-b);`,
      color:`float bd=brand(vR);float br=smoothstep(.021,.012,bd+.006*(vn(vR*60.)-.5));float w=fbm(vR*6.);
        diffuseColor.rgb*=mix(.55,1.5,w);float cav=pow(clamp(vAO,0.,1.),1.3);diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.55,.40,.34),diffuseColor.rgb,cav);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.20,.10),smoothstep(.80,1.,cav)*.10);
        xRough=.22*(1.-cav)+.20*(w-.45)+.1*vn(vR*40.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.62,.45)*(.6+.6*vn(vR*50.)),br*.92);xRough+=br*.12;xMetal=-.5*br;
        xEmis=br*uHeat*vec3(.80,.215,.06)*(.75+.5*vn(vR*30.));`,
      light:`outgoingLight*=mix(.25,1.,pow(clamp(vAO,0.,1.),.9));`});
    this.geo=bin?unpackBull(bin):buildBull(1);this.bones=BONES.map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=false;b.matrixWorldAutoUpdate=false;return b});
    const I=()=>new THREE.Matrix4();this.skel=new THREE.Skeleton(this.bones,BONES.map(I));
    const m=this.mesh=new THREE.SkinnedMesh(this.geo,hide);m.bind(this.skel,I());m.frustumCulled=false;m.castShadow=m.receiveShadow=true;this.group.add(m);
    const horn=patch(new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:.05,roughness:.34,clearcoat:.5,clearcoatRoughness:.25}),{attrs:"attribute float ht;",vary:"varying float vH;",vert:"vH=ht;",
      height:"return .003*vn(p*vec3(60.,60.,60.));",color:`float s=vn(vR*vec3(30.,30.,9.));vec3 bone=mix(vec3(.70,.55,.38),vec3(.92,.84,.70),s);diffuseColor.rgb=mix(vec3(.10,.055,.035),bone,smoothstep(.0,.26,vH+.08*(s-.5)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.022,.018),smoothstep(.62,.88,vH+.1*(s-.5)));xRough=.2*(1.-vH);`});
    const hp=[[.17,.06,.02],[.36,.08,.0],[.55,.09,.07],[.68,.14,.22],[.72,.25,.38],[.68,.38,.52]],hr=[.092,.088,.078,.060,.036,.004];
    this.headParts=new THREE.Group();this.headParts.matrixAutoUpdate=false;
    const mk=(g,mat)=>{const o=new THREE.Mesh(g,mat);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;this.headParts.add(o);return o};
    mk(sweep(hp,hr,70,22,.035),horn);mk(sweep(hp.map(([x,y,z])=>[-x,y,z]),hr,70,22,.035),horn);
    const brass=new THREE.MeshStandardMaterial({color:0xc98a45,metalness:1,roughness:.24,envMapIntensity:1.6});
    const ring=mk(new THREE.TorusGeometry(.085,.0145,14,48),brass);ring.position.set(0,-.735,.215);ring.rotation.x=-.35;this.ring=ring;
    const eye=new THREE.MeshPhysicalMaterial({color:0x140604,roughness:.08,clearcoat:1,emissive:0xd05a18,emissiveIntensity:.55});
    for(const s of[1,-1]){const e=mk(new THREE.SphereGeometry(.030,20,14),eye);e.position.set(.172*s,-.178,.146);e.castShadow=false}
    this.group.add(this.headParts);
    const hm=patch(new THREE.MeshPhysicalMaterial({color:0x241812,metalness:.3,roughness:.42,clearcoat:.3}),{height:"return .004*vn(p*vec3(40.,130.,40.));",color:"diffuseColor.rgb*=.6+.9*vn(vR*vec3(30.,70.,30.));"}),hg=hoof();
    this.hoofs=["fkl","fkr","hkl","hkr"].map(b=>{const o=new THREE.Mesh(hg,hm);o.castShadow=o.receiveShadow=true;o.matrixAutoUpdate=false;o.frustumCulled=false;this.group.add(o);return o});
    this.M=Object.fromEntries(BONES.map(b=>[b,new THREE.Matrix4()]));this.nostril=[new THREE.Vector3(),new THREE.Vector3()];this.breathDir=new THREE.Vector3();this.feet=[0,1,2,3].map(()=>new THREE.Vector3());
  }
  /* p: x,y,z,yaw, pitch,roll,lift, breath, hips, neck,neckYaw,head,headYaw,headRoll, tail,tailSide, legs:[fl,fr,hl,hr] each {x,y,z,toe} foot offset in root space */
  pose(p){const M=this.M,m4=()=>new THREE.Matrix4(),T=(x,y,z)=>m4().makeTranslation(x,y,z),E=(x,y,z)=>m4().makeRotationFromEuler(new THREE.Euler(x,y,z,"YXZ")),
      about=(c,R)=>T(...c).multiply(R).multiply(T(-c[0],-c[1],-c[2]));
    const root=this.root=T(p.x,0,p.z).multiply(m4().makeRotationY(p.yaw));
    const base=root.clone().multiply(T(0,p.lift||0,0)).multiply(about([0,1.0,-.1],E(p.pitch||0,0,p.roll||0)));
    const br=1+.022*(p.breath||0);M.body.copy(base).multiply(about([0,1.2,0],m4().makeScale(br,1+.010*(p.breath||0),1)));
    M.hips.copy(base).multiply(about([0,1.3,-.7],E(p.hips||0,p.hipsYaw||0,0)));
    M.neck.copy(base).multiply(about(J.neck,E(p.neck||0,p.neckYaw||0,0)));
    M.head.copy(M.neck).multiply(about(J.head,E(p.head||0,p.headYaw||0,p.headRoll||0)));
    M.tail0.copy(M.hips).multiply(about(J.tail[0],E(p.tail||0,0,p.tailSide||0)));M.tail1.copy(M.tail0).multiply(about(J.tail[1],E((p.tail||0)*.7,0,(p.tailSide||0)*1.3)));M.tail2.copy(M.tail1).multiply(about(J.tail[2],E((p.tail||0)*.7,0,(p.tailSide||0)*1.5)));
    const v=new THREE.Vector3();
    ["fl","fr","hl","hr"].forEach((n,i)=>{const fr=n[0]==="f",sd=n[1],sg=sd==="l"?1:-1,j=J[n[0]].map(a=>[a[0]*sg,a[1],a[2]]),par=fr?base:M.hips,L=p.legs[i];
      v.set(j[3][0]+L.x*1,j[3][1]+L.y,j[3][2]+L.z).applyMatrix4(root);this.feet[i].copy(v);v.applyMatrix4(par.clone().invert());
      const ph=(a,b)=>atan2(b[1]-a[1],b[0]-a[0]),yz=a=>[a[1],a[2]],[A,B,C,D]=j.map(yz),lat=clamp((v.x-j[3][0])/(j[0][1]-v.y+.001),-.5,.5),Pt=[v.y,v.z];
      const a0=ph(A,D),a1=ph(A,Pt);let u=(a1-a0);u=atan2(sin(u),cos(u))*(fr?.62:.55)+clamp((v.y-j[3][1])*(fr?-.55:.55),-.6,.6)*1.;
      const rot=(q,c,t)=>{const y=q[0]-c[0],z=q[1]-c[1];return[c[0]+y*cos(t)-z*sin(t),c[1]+y*sin(t)+z*cos(t)]};
      let B1=rot(B,A,u);const l1=hypot(C[0]-B[0],C[1]-B[1]),l2=hypot(D[0]-C[0],D[1]-C[1]);let d=hypot(Pt[0]-B1[0],Pt[1]-B1[1]);
      const mx=(l1+l2)*.9985;if(d>mx){ // let the shoulder help before clamping
        for(let s=0;s<10&&d>mx;s++){const g=ph(A,Pt)-ph(A,B1);u+=atan2(sin(g),cos(g))*.35;B1=rot(B,A,u);d=hypot(Pt[0]-B1[0],Pt[1]-B1[1])}d=min(d,mx)}
      d=max(d,abs(l1-l2)+.02);const dir=ph(B1,Pt),ca=acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),bend=fr?1:-1,q1=dir+ca*bend,C1=[B1[0]+l1*cos(q1),B1[1]+l1*sin(q1)],D1=[B1[0]+d*cos(dir),B1[1]+d*sin(dir)],q2=ph(C1,D1);
      const seg=(J0,J1,t)=>par.clone().multiply(about(j[0],m4().makeRotationZ(lat))).multiply(T(j[0][0],J1[0],J1[1])).multiply(m4().makeRotationX(t)).multiply(T(-j[0][0],-J0[0],-J0[1]));
      const w=n[0];M[w+"u"+sd].copy(seg(A,A,u));M[w+"m"+sd].copy(seg(B,B1,q1-ph(B,C)));const low=M[w+"l"+sd].copy(seg(C,C1,q2-ph(C,D)));
      // hoof: root-aligned with own toe angle
      const f=new THREE.Vector3(j[3][0],j[3][1],j[3][2]).applyMatrix4(low),H=this.hoofs[i];H.matrix.copy(T(f.x,f.y,f.z)).multiply(m4().makeRotationY(p.yaw)).multiply(m4().makeRotationX(L.toe||0)).multiply(T(0,-j[3][1],0));H.matrixWorldNeedsUpdate=true;M[w+"k"+sd].copy(low)});
    BONES.forEach((b,i)=>this.bones[i].matrixWorld.copy(M[b]));this.skel.update();
    const H=M.head.clone().multiply(headRest);this.headParts.matrix.copy(H);this.headParts.matrixWorldNeedsUpdate=true;this.headMatrix=H;this.ring.rotation.x=-.35+(p.ring||0);
    this.nostril[0].set(.10,-.65,.27).applyMatrix4(H);this.nostril[1].set(-.10,-.65,.27).applyMatrix4(H);this.breathDir.set(0,-.55,.83).transformDirection(H)}
}
