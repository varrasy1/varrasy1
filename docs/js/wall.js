// Stone wall with the last 30 NQ days inlaid, Voronoi-fractured. Rigid bodies are simulated once at load and baked, so any time can be sought.
import * as THREE from "three";
import {patch,rng,clamp,lerp,smooth,pack,unpack} from "./common.js";
const {hypot,abs,min,max,sin,cos,PI,floor}=Math;
export const W={x0:-8.2,x1:8.2,y0:0,y1:6.6,z:-2.2,T:.34,ix:2.9,iy:1.25};
const X0=-4.95,X1=5.0,Y0=.55,Y1=4.0;
function hash(x,y,s){const v=sin(x*127.1+y*311.7+s*74.7)*43758.5453;return v-floor(v)}
function vn2(x,y,s){const i=floor(x),j=floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return lerp(lerp(hash(i,j,s),hash(i+1,j,s),f),lerp(hash(i,j+1,s),hash(i+1,j+1,s),f),g)*2-1}
const dis=(x,y,k)=>[(vn2(x*3.1,y*3.1,1)*.075+vn2(x*9,y*9,2)*.03)*k,(vn2(x*3.1,y*3.1,3)*.075+vn2(x*9,y*9,4)*.03)*k];
function clip(poly,nx,ny,c){const o=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a[0]*nx+a[1]*ny-c,db=b[0]*nx+b[1]*ny-c;if(da<=0)o.push(a);if((da<0)!==(db<0)&&abs(da-db)>1e-12){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o}
const area=p=>{let a=0;p.forEach((q,i)=>{const r=p[(i+1)%p.length];a+=q[0]*r[1]-r[0]*q[1]});return a/2};
const PQ=9/32767,EQ=1/65535;
export function buildWall(candles,bullAt,bin){
  let refine,pos=[],kind=[],edge=[],sk=[],shards=[],cells,rec,HZ=90,NF,n;const zf=W.T/2;
  if(bin){const[p,k,e,id,sc,r]=unpack(bin),m=k.length;pos=new Float32Array(m*3);for(let i=0;i<m*3;i++)pos[i]=p[i]*PQ;kind=k;edge=new Float32Array(m);for(let i=0;i<m;i++)edge[i]=e[i]*EQ*2;sk=new Uint16Array(m*4);for(let i=0;i<m;i++)sk[i*4]=id[i];
    n=sc.length/3;for(let i=0;i<n;i++)shards.push({id:sc[i*3],c:[sc[i*3+1],sc[i*3+2]]});cells={length:Math.max(...shards.map(s=>s.id))+1};HZ=45;rec=new Float32Array(r.length);for(let i=0;i<r.length;i++)rec[i]=r[i]*(i%7<3?30/32767:1/32767);NF=r.length/7/n}
  else{var R=rng(11),sites=[];let guard=0;
  while(sites.length<430&&guard++<60000){const x=lerp(W.x0,W.x1,R()),y=lerp(W.y0,W.y1,R()),d=hypot(x-W.ix,y-W.iy),g=.17+.42*smooth(.2,4.5,d);if(d>.2&&R()>1/(1+d*.25))continue;if(sites.every(s=>hypot(s[0]-x,s[1]-y)>g))sites.push([x,y])}
  const cells_=sites.map((s,i)=>{let p=[[W.x0,W.y0],[W.x1,W.y0],[W.x1,W.y1],[W.x0,W.y1]];sites.forEach((q,j)=>{if(i===j)return;const nx=q[0]-s[0],ny=q[1]-s[1];if(nx*nx+ny*ny>16)return;p=clip(p,nx,ny,(q[0]*q[0]+q[1]*q[1]-s[0]*s[0]-s[1]*s[1])/2)});return p});
  // candles, true to scale
  const lo=min(...candles.map(c=>c[3])),hi=max(...candles.map(c=>c[2])),py=v=>lerp(Y0,Y1,(v-lo)/(hi-lo)),dx=(X1-X0)/candles.length,rects=[];
  candles.forEach((c,i)=>{const x=X0+dx*(i+.5),up=c[4]>=c[1],a=py(min(c[1],c[4])),b=max(py(max(c[1],c[4])),a+.035),w=dx*.34;
    rects.push([x-.026,py(c[3]),x+.026,py(c[2]),up?1:2,.045,0]);rects.push([x-w-.022,a-.022,x+w+.022,b+.022,3,.03,1]);rects.push([x-w,a,x+w,b,up?1:2,.085,2])});
  
  const tri=(id,a,b,c,k,e=[1,1,1])=>{pos.push(...a,...b,...c);for(let i=0;i<3;i++){kind.push(k);edge.push(e[i]);sk.push(id,0,0,0)}};
  refine=(p,st)=>{const o=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],n=max(1,Math.round(hypot(b[0]-a[0],b[1]-a[1])/st));for(let j=0;j<n;j++)o.push([lerp(a[0],b[0],j/n),lerp(a[1],b[1],j/n)])});return o};
  cells=cells_;cells.forEach((cell,id)=>{if(cell.length<3)return;const near=hypot(sites[id][0]-W.ix,sites[id][1]-W.iy)<3.2,p=refine(cell,near?.13:.2),n=p.length,inWall=(x,y)=>x>W.x0+.01&&x<W.x1-.01&&y>.01&&y<W.y1-.01;
    let cx=0,cy=0;p.forEach(q=>{cx+=q[0]/n;cy+=q[1]/n});
    const ring=(z,s)=>p.map(([x,y])=>{const k=inWall(x,y)?1:0,d=dis(x,y,k),e=[vn2(x*6+z*9,y*6,5)*.05*s*k,vn2(x*6,y*6+z*9,6)*.05*s*k];return[x+d[0]+e[0],y+d[1]+e[1],z]});
    const rs=[ring(zf,0),ring(zf*.35,1),ring(-zf*.4,1),ring(-zf,0)],ce=(r)=>{let e=9;cell.forEach((a,i)=>{const b=cell[(i+1)%cell.length],L=hypot(b[0]-a[0],b[1]-a[1])||1;e=min(e,abs((b[0]-a[0])*(a[1]-cy)-(a[0]-cx)*(b[1]-a[1]))/L)});return e},cE=ce();
    for(let i=0;i<n;i++){const j=(i+1)%n;tri(id,[cx,cy,zf],rs[0][i],rs[0][j],0,[cE,0,0]);tri(id,[cx,cy,-zf],rs[3][j],rs[3][i],4);
      for(let r=0;r<3;r++){tri(id,rs[r][i],rs[r+1][i],rs[r+1][j],4);tri(id,rs[r][i],rs[r+1][j],rs[r][j],4)}}
    const bx=cell.map(q=>q[0]),by=cell.map(q=>q[1]),bb=[min(...bx),min(...by),max(...bx),max(...by)];
    for(const[rx0,ry0,rx1,ry1,k,h]of rects){if(rx1<bb[0]||rx0>bb[2]||ry1<bb[1]||ry0>bb[3])continue;let q=cell;q=clip(q,1,0,rx1);q=clip(q,-1,0,-rx0);q=clip(q,0,1,ry1);q=clip(q,0,-1,-ry0);if(q.length<3||area(q)<1e-5)continue;
      const f=refine(q,.13).map(([x,y])=>{const d=dis(x,y,1),ox=x<rx0+1e-5||x>rx1-1e-5,oy=y<ry0+1e-5||y>ry1-1e-5;return[clamp(x+(ox?0:d[0]),rx0,rx1),clamp(y+(oy?0:d[1]),ry0,ry1)]});let ux=0,uy=0;f.forEach(a=>{ux+=a[0]/f.length;uy+=a[1]/f.length});
      const b=k===3?0:min(.018,(rx1-rx0)*.2),inn=f.map(([x,y])=>[clamp(x,rx0+b,rx1-b),clamp(y,ry0+min(b,(ry1-ry0)*.3),ry1-min(b,(ry1-ry0)*.3))]),z1=zf+h,z0=zf-.02;
      for(let i=0;i<f.length;i++){const j=(i+1)%f.length,A=f[i],B=f[j],a=inn[i],c=inn[j];tri(id,[ux,uy,z1],[...a,z1],[...c,z1],k);tri(id,[...a,z1],[...A,z1-b],[...B,z1-b],k);tri(id,[...a,z1],[...B,z1-b],[...c,z1],k);tri(id,[...A,z1-b],[...A,z0],[...B,z0],k);tri(id,[...A,z1-b],[...B,z0],[...B,z1-b],k)}}
    shards.push({id,c:[cx,cy],cell,A:abs(area(cell)),w:bb[2]-bb[0],h:bb[3]-bb[1]})});
}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("kind",new THREE.Float32BufferAttribute(kind,1));g.setAttribute("edge",new THREE.Float32BufferAttribute(edge,1));
  g.setAttribute("skinIndex",new THREE.Uint16BufferAttribute(sk,4));const sw=new Float32Array(sk.length);for(let i=0;i<sw.length;i+=4)sw[i]=1;g.setAttribute("skinWeight",new THREE.BufferAttribute(sw,4));g.computeVertexNormals();
  const U={uCrack:{value:0},uHot:{value:0}};
  const mat=patch(new THREE.MeshStandardMaterial({color:0xffffff,metalness:0,roughness:.86,envMapIntensity:.55}),{uniforms:U,attrs:"attribute float kind,edge;",vary:"varying float vK,vE;",vert:"vK=kind;vE=edge;",
    pars:`uniform float uCrack,uHot;
     vec2 joint(vec2 p){float r=1.62;float j=floor(p.y/r);float s=2.9+.8*h13(vec3(j,3.,1.));float x=p.x+h13(vec3(j,7.,2.))*s;float i=floor(x/s);vec2 q=vec2(x-i*s,p.y-j*r);vec2 d=min(q,vec2(s,r)-q);return vec2(min(d.x,d.y),h13(vec3(i,j,5.)));}
     float crk(vec3 p){float d=length(p.xy-vec2(${W.ix},${W.iy}));float reach=uCrack*(1.+.35*(vn(p*3.)-.5));float w=.016*smoothstep(reach,reach*.35,d)+.0001;return (vK<.5&&reach>.01)?smoothstep(w*1.3,w*.5,vE+.010*(vn(p*30.)-.5))*smoothstep(reach,reach-.25,d):0.;}`,
    height:`if(vK>3.5){float q=vn(p*vec3(5.,5.,9.));return .035*abs(q-.5)+.022*abs(vn(p*13.)-.5)+.006*vn(p*50.);}if(vK>.5)return .0035*vn(p*vec3(14.,9.,14.))+.0012*vn(p*90.);
      vec2 j=joint(p.xy);float c=crk(p);return .022*smoothstep(.0,.030,j.x+.010*(vn(p*22.)-.5))+.012*fbm(p*vec3(2.6,2.6,9.)+j.y*9.)+.0045*vn(p*vec3(9.,60.,20.)+j.y*7.)+.0022*vn(p*70.)-.03*c;`,
    color:`float f=fbm(vR*3.1);
      if(vK>3.5){diffuseColor.rgb=mix(vec3(.050,.036,.032),vec3(.165,.120,.102),fbm(vR*4.));xRough=.1;}
      else if(vK>2.5){diffuseColor.rgb=vec3(.045,.028,.022);xMetal=.7;xRough=-.35;}
      else if(vK>1.5){diffuseColor.rgb=vec3(.60,.135,.050)*(.62+.75*f);xRough=-.36;xMetal=.12;}
      else if(vK>.5){float pat=smoothstep(.40,.62,f);diffuseColor.rgb=mix(vec3(.075,.40,.34),vec3(.13,.31,.265),pat)*(.8+.6*f);xRough=-.36;xMetal=.25;}
      else{vec2 j=joint(vR.xy);diffuseColor.rgb=mix(vec3(.058,.045,.041),vec3(.155,.122,.108),f)*(.70+.65*j.y);diffuseColor.rgb*=mix(.35,1.,smoothstep(0.,.03,j.x));diffuseColor.rgb*=1.-.45*smoothstep(1.4,0.,vR.y)*fbm(vR*vec3(5.,1.,5.));
        float c=crk(vR);diffuseColor.rgb*=1.-.93*c;xEmis=c*uHot*vec3(1.,.27,.07);}`,bump:1.5});
  const mesh=new THREE.SkinnedMesh(g,mat),bones=Array.from(cells,()=>{const b=new THREE.Bone();b.matrixAutoUpdate=b.matrixWorldAutoUpdate=false;return b});mesh.bindMode="detached";mesh.bind(new THREE.Skeleton(bones,bones.map(()=>new THREE.Matrix4())),new THREE.Matrix4());
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.position.set(0,0,0);
  // ---- bake
  if(!bin){const S=3.7;NF=Math.ceil(S*HZ)+1;n=shards.length;rec=new Float32Array(n*NF*7);const B=shards.map(s=>{const[x,y]=s.c,d=hypot(x-W.ix,y-W.iy),core=d<1.35,r=()=>R()*2-1;
    const vz=core?lerp(15,7.5,d/1.35)*(.75+.5*R()):(R()<.22?-1:1)*(.3+R()*1.6)+4.5*Math.exp(-(d-1.35)*1.1),
      v=core?[(x-W.ix)/(d+.05)*(3.4+3.4*R())+r()*.8,(y-W.iy)/(d+.05)*3.6+1.6+2.2*R(),vz]:[(x-W.ix)/d*(.25+2.2*Math.exp(-(d-1.35)))+r()*.25,-.2*R()+1.2*Math.exp(-(d-1.3)),vz];
    const q=refine(s.cell,.5).filter((_,i,a)=>a.length<11||i%2===0),vs=[];q.forEach(p=>{for(const z of[zf,-zf])vs.push([(p[0]-x)*.96,(p[1]-y)*.96,z])});
    return{s,d,core,p:[x,y,W.z],v,q:[0,0,0,1],w:[core?r()*5:.35+R()*1.3,r()*(core?5:.7),r()*(core?4:.6)],rel:core?0:.05+(d-1.35)*.060+R()*.08+.05*max(0,2.5-y)*(d>2.5?1:0),vs,k2:(s.w*s.w+s.h*s.h+W.T*W.T)/15,r:min(s.w,s.h)*.42}});
  const sim=(only)=>{const dt=1/HZ/2;for(let f=0;f<NF;f++){for(let i=0;i<n;i++){const b=B[i];rec.set(b.p,(f*n+i)*7);rec.set(b.q,(f*n+i)*7+3)}
    for(let ss=0;ss<2;ss++){const t=(f+ss*.5)/HZ,bl=bullAt(t),bl2=bullAt(t+.01),bvx=(bl2.x-bl.x)/.01,bvz=(bl2.z-bl.z)/.01,sn=sin(bl.yaw),cs=cos(bl.yaw);
      for(const b of B){if(t<b.rel)continue;const{p,v,w,q}=b;v[1]-=9.81*dt;const drag=t>2.7?.94:1;for(let a=0;a<3;a++){p[a]+=v[a]*dt;v[a]*=drag;w[a]*=drag}
        const[qx,qy,qz,qw]=q,hx=w[0]*dt/2,hy=w[1]*dt/2,hz=w[2]*dt/2;q[0]+=hx*qw+hy*qz-hz*qy;q[1]+=hy*qw+hz*qx-hx*qz;q[2]+=hz*qw+hx*qy-hy*qx;q[3]+=-hx*qx-hy*qy-hz*qz;const l=1/Math.hypot(...q);for(let a=0;a<4;a++)q[a]*=l;
        // bull pushes stone
        for(const[o,r]of[[1.45,.50],[.75,.66],[0,.62],[-.8,.5],[-1.2,.45]]){const ox=bl.x+sn*o,oz=bl.z+cs*o,ex=p[0]-ox,ez=p[2]-oz,e=hypot(ex,ez)||1,m=r+min(.40,max(b.s.w,b.s.h)*.36);if(e<m&&p[1]<2.5&&!(p[1]>1.95&&o<0)){const k=(m-e)*.5;p[0]+=ex/e*k;p[2]+=ez/e*k;const rv=(v[0]-bvx)*ex/e+(v[2]-bvz)*ez/e;if(rv<0){v[0]-=ex/e*rv*1.1;v[2]-=ez/e*rv*1.1}}}
        // lens stays clear
        if(p[2]>2.6&&t>.25&&p[2]<9)v[0]+=(p[0]<.15?-1:1)*34*dt;
        {const ex=p[0],ey=p[1]-.72,ez=p[2]-7.4,e=hypot(ex,ey,ez),m=.75+b.r;if(e<m){v[0]+=ex/e*3;v[1]+=ey/e*2;p[0]+=ex/e*(m-e)*.3;p[1]+=max(0,ey/e)*(m-e)*.3}}
        if(p[1]<1.2){let c=0,deep=0;const[x,y,z,s]=q;for(const u of b.vs){const tx=2*(y*u[2]-z*u[1]),ty=2*(z*u[0]-x*u[2]),tz=2*(x*u[1]-y*u[0]),rx=u[0]+s*tx+y*tz-z*ty,ry=u[1]+s*ty+z*tx-x*tz,rz=u[2]+s*tz+x*ty-y*tx,pen=-(p[1]+ry);if(pen<=0)continue;c++;deep=max(deep,pen);
            const vx=v[0]+w[1]*rz-w[2]*ry,vy=v[1]+w[2]*rx-w[0]*rz,vz=v[2]+w[0]*ry-w[1]*rx,app=(ix,iy,iz)=>{v[0]+=ix;v[1]+=iy;v[2]+=iz;w[0]+=(ry*iz-rz*iy)/b.k2;w[1]+=(rz*ix-rx*iz)/b.k2;w[2]+=(rx*iy-ry*ix)/b.k2};
            if(vy<0){const jn=-(vy<-1?1.18:1)*vy/(1+(rx*rx+rz*rz)/b.k2);const vt=hypot(vx,vz),jt=min(.55*jn,vt/(1+(ry*ry+(rx*rx+rz*rz)*.5)/b.k2));app(vt>1e-5?-vx/vt*jt:0,jn,vt>1e-5?-vz/vt*jt:0)}}
          if(c){p[1]+=min(deep*.35,.02);if(c>2){for(let a=0;a<3;a++){v[a]*=.965;w[a]*=.93}}}}}
      // stone on stone
      const act=B.filter(b=>t>=b.rel+.12);const G=new Map();act.forEach(b=>{const k=floor(b.p[0]/.9)+","+floor(b.p[2]/.9);(G.get(k)||G.set(k,[]).get(k)).push(b)});
      act.forEach(b=>{const i=floor(b.p[0]/.9),j=floor(b.p[2]/.9);for(let a=-1;a<2;a++)for(let e=-1;e<2;e++)for(const o of G.get((i+a)+","+(j+e))||[]){if(o===b||o.s.id<b.s.id)continue;const x=o.p[0]-b.p[0],y=o.p[1]-b.p[1],z=o.p[2]-b.p[2],m=(b.r+o.r)*.92,d=hypot(x,y*1.6,z);if(d<m&&d>1e-4){const k=min((m-d)*.12,.012),nx=x/d,ny=y/d,nz=z/d;
        o.p[0]+=nx*k;o.p[1]+=ny*k;o.p[2]+=nz*k;b.p[0]-=nx*k;b.p[1]-=ny*k;b.p[2]-=nz*k;const rv=(o.v[0]-b.v[0])*nx+(o.v[1]-b.v[1])*ny+(o.v[2]-b.v[2])*nz;if(rv<0){const h=rv*.5;o.v[0]-=nx*h;o.v[1]-=ny*h;o.v[2]-=nz*h;b.v[0]+=nx*h;b.v[1]+=ny*h;b.v[2]+=nz*h}}}})}}};
  const init=B.map(b=>({p:[...b.p],v:[...b.v],q:[...b.q],w:[...b.w]}));
  for(let pass=0;pass<3;pass++){sim();if(pass===2)break;let bad=0;B.forEach((b,i)=>{const z=b.p[2],x=b.p[0];if(z>2.7&&z<8.5&&abs(x)<4.5||(z>1.6&&x<1&&x>-4)){init[i].v[2]*=pass?.35:(b.core&&z>3.6?1.9:.55);init[i].v[1]+=pass?0:.8;bad++}});if(!bad)break;B.forEach((b,i)=>{b.p=[...init[i].p];b.v=[...init[i].v];b.q=[...init[i].q];b.w=[...init[i].w]})}
  }
  const q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),p0=new THREE.Vector3(),m=new THREE.Matrix4(),one=new THREE.Vector3(1,1,1);
  const set=s=>{const f=clamp(s*HZ,0,NF-1.001),a=floor(f),t=f-a;for(let i=0;i<n;i++){const o=(a*n+i)*7,e=((a+1)*n+i)*7,sh=shards[i];q0.fromArray(rec,o+3);q1.fromArray(rec,e+3);q0.slerp(q1,t);p0.set(lerp(rec[o],rec[e],t),lerp(rec[o+1],rec[e+1],t),lerp(rec[o+2],rec[e+2],t));
    m.compose(p0,q0,one);const M=bones[sh.id].matrixWorld;M.copy(m);const x=-sh.c[0],y=-sh.c[1],E=M.elements;for(let r=0;r<3;r++)E[12+r]+=E[r]*x+E[4+r]*y}mesh.skeleton.update()};
  const bake=()=>{const m=kind.length,p=Int16Array.from(pos,v=>Math.round(v/PQ)),id=new Uint16Array(m);for(let i=0;i<m;i++)id[i]=sk[i*4];const sc=new Float32Array(n*3);shards.forEach((s,i)=>sc.set([s.id,...s.c],i*3));
    const F=Math.floor((NF-1)/2)+1,r=new Int16Array(F*n*7);for(let f=0;f<F;f++)for(let i=0;i<n*7;i++)r[f*n*7+i]=Math.round(clamp(rec[f*2*n*7+i]/(i%7<3?30:1),-1,1)*32767);return pack([p,Uint8Array.from(kind),Uint16Array.from(edge,v=>clamp(v/2)*65535),id,sc,r])};
  return{mesh,set,U,bake,count:n,tris:pos.length/9}}
