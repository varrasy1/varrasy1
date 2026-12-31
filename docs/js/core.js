// renderer, offscreen targets, half-res dust, one film-like grade
import * as THREE from "three";import {makeEnv} from "./env.js";import {Dust} from "./dust.js";
export const canvas=document.getElementById("c"),touch=matchMedia("(pointer:coarse)").matches,shadowSize=touch?1024:2048;
export const R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:"high-performance"});
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.debug.checkShaderErrors=false;
export const env=makeEnv(R),dust=new Dust(),view={fade:1,scale:1,w:1,h:1};
const RT=(w,h,o)=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,...o});let A,B;
const post=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tD:{value:null},uH:{value:new THREE.Vector2()},uN:{value:new THREE.Vector2()},tA:{value:null},tB:{value:null},uF:{value:1},uV:{value:.36}},vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader:`uniform sampler2D tA,tB,tD;uniform vec2 uH,uN;float ld(vec2 p){float z=texture2D(tD,p).r;return uN.x*uN.y/(uN.y-z*(uN.y-uN.x));}
   vec4 dustUp(vec2 v){float d=ld(v);vec2 p=v*uH-.5,i=floor(p),f=p-i;vec4 s=vec4(0.);float w=0.;for(int k=0;k<4;k++){vec2 o=vec2(k&1,k>>1),q=(i+o+.5)/uH;vec2 b=mix(1.-f,f,o);float g=b.x*b.y+.02;g*=1./(.004+abs(ld(q)-d)/d);s+=texture2D(tB,q)*g;w+=g;}return s/w;}
   uniform float uF,uV;varying vec2 v;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   void main(){vec3 a=texture2D(tA,v).rgb;vec4 b=dustUp(v);vec3 c=a*(1.-b.a)+b.rgb*.62;vec2 q=(v-.5)*vec2(1.,.86);c*=mix(1.,uV,smoothstep(.30,.78,length(q)));c*=uF;c=aces(c);
    float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.06);c=mix(c,c*c*(3.-2.*c),.35);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
    float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(g-.5)/255.,1.);}`});
const pS=new THREE.Scene();pS.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),post));const pC=new THREE.Camera();
export function size(w,h,pr=Math.min(devicePixelRatio||1,1.5,Math.sqrt((touch?.75e6:1.15e6)/(w*h)))*view.scale){view.w=w;view.h=h;const W=Math.max(2,Math.round(w*pr)),H=Math.max(2,Math.round(h*pr));if(A&&A.width===W&&A.height===H)return;R.setPixelRatio(1);R.setSize(W,H,false);A?.depthTexture?.dispose();A?.dispose();B?.dispose();
  const dt=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);A=RT(W,H,{samples:touch?2:4,depthTexture:dt});const hw=W>>1,hh=H>>1;B=RT(hw,hh,{depthBuffer:false});
  const u=dust.mat.uniforms,p=post.uniforms;u.tD.value=p.tD.value=dt;u.uRes.value.set(hw,hh);p.uH.value.set(hw,hh);p.tA.value=A.texture;p.tB.value=B.texture}
// all programs in parallel, then draw
export async function warm(S,cam){R.setRenderTarget(A);const p=R.compileAsync(S,cam);R.setRenderTarget(null);await p}
export function present(S,cam,f=1,vig=.36){dust.mat.uniforms.uNF.value.set(cam.near,cam.far);post.uniforms.uN.value.set(cam.near,cam.far);post.uniforms.uF.value=f;post.uniforms.uV.value=vig;
  R.setRenderTarget(A);R.setClearColor(0x050302,1);R.render(S,cam);R.setRenderTarget(B);R.setClearColor(0,0);R.render(dust.scene,cam);R.setRenderTarget(null);R.render(pS,pC)}
