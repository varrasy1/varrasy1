import * as THREE from "three";
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
// keyed channel: [[t,v],...] monotone cubic, no overshoot
export function track(k){const n=k.length,m=new Array(n).fill(0);
  for(let i=1;i<n-1;i++){const a=(k[i][1]-k[i-1][1])/(k[i][0]-k[i-1][0]),b=(k[i+1][1]-k[i][1])/(k[i+1][0]-k[i][0]);m[i]=a*b<=0?0:2*a*b/(a+b)}
  return t=>{if(t<=k[0][0])return k[0][1];if(t>=k[n-1][0])return k[n-1][1];let i=1;while(k[i][0]<t)i++;const h=k[i][0]-k[i-1][0],u=(t-k[i-1][0])/h,u2=u*u,u3=u2*u;
    return(2*u3-3*u2+1)*k[i-1][1]+(u3-2*u2+u)*h*m[i-1]+(3*u2-2*u3)*k[i][1]+(u3-u2)*h*m[i]}}
export const NOISE=`
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
uniform highp sampler3D tN3;
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);ivec3 k=ivec3(i)&31;vec4 a=texelFetch(tN3,k,0),b=texelFetch(tN3,ivec3(k.xy,(k.z+1)&31),0);
 vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03+7.1)*.25+vn(p*4.1+3.7)*.125+vn(p*8.3+1.3)*.0625;}
`;
// lattice values packed as 2x2 corners: two fetches per noise call keep shader compile times short
export const tN3={value:(()=>{const N=32,R=rng(4242),v=new Uint8Array(N*N*N).map(()=>R()*255),d=new Uint8Array(N*N*N*4),q=(x,y,z)=>v[(x&31)+N*((y&31)+N*(z&31))];
  for(let z=0,i=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){d[i++]=q(x,y,z);d[i++]=q(x+1,y,z);d[i++]=q(x,y+1,z);d[i++]=q(x+1,y+1,z)}
  const t=new THREE.Data3DTexture(d,N,N,N);t.format=THREE.RGBAFormat;t.needsUpdate=true;return t})()};
/* Patches a standard material: vR = rest-space position, HEIGHT(p) gives bump in metres, COLOR may change diffuseColor / rough / metal / emis */
export function patch(mat,{uniforms={},attrs="",vary="",vert="",pars="",height="return 0.;",color="",bump=1,light=""}){
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms,{tN3});
    s.vertexShader=attrs+"\nvarying vec3 vR;"+vary+"\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvR=position;"+vert);
    s.fragmentShader=`varying vec3 vR;${vary}\n${NOISE}\n${pars}\nfloat HT(vec3 p){${height}}\n`+s.fragmentShader
      .replace("#include <color_fragment>",`#include <color_fragment>\nfloat xRough=0.,xMetal=0.;vec3 xEmis=vec3(0.);vec3 gN=normalize(cross(dFdx(vR),dFdy(vR)));\n${color}`)
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=clamp(roughness+xRough,.05,1.);")
      .replace("#include <metalnessmap_fragment>","float metalnessFactor=clamp(metalness+xMetal,0.,1.);")
      .replace("#include <normal_fragment_maps>",`{vec3 dx=dFdx(vR),dy=dFdy(vR);float h0=HT(vR),hx=HT(vR+dx)-h0,hy=HT(vR+dy)-h0;
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 g=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-${bump.toFixed(3)}*g);}`)
      .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=xEmis;")
      .replace("#include <opaque_fragment>",light+"\n#include <opaque_fragment>");
  };mat.customProgramCacheKey=()=>color+height+light+pars+vert;return mat}

// tiny container: [n, then per block: type, length] + 4-byte aligned blocks
const TY=[Uint8Array,Int8Array,Uint16Array,Int16Array,Uint32Array,Float32Array];
export function pack(A){let n=4+A.length*8;const off=A.map(a=>{const o=n;n+=(a.byteLength+3)&~3;return o});const b=new ArrayBuffer(n),h=new Uint32Array(b,0,1+A.length*2);h[0]=A.length;A.forEach((a,i)=>{h[1+i*2]=TY.indexOf(a.constructor);h[2+i*2]=a.length;new Uint8Array(b,off[i],a.byteLength).set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))});return b}
export function unpack(b){const n=new Uint32Array(b,0,1)[0],h=new Uint32Array(b,4,n*2),o=[];let p=4+n*8;for(let i=0;i<n;i++){const T=TY[h[i*2]],l=h[i*2+1];o.push(new T(b,p,l));p+=(l*T.BYTES_PER_ELEMENT+3)&~3}return o}
