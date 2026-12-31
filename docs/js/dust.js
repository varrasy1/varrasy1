// soft, depth-aware dust and steam; every puff is a closed-form function of time
import * as THREE from "three";import {rng,clamp,lerp,smooth} from "./common.js";
const MAX=340;
function noiseTex(){const N=256,d=new Uint8Array(N*N*4),R=rng(5),L=[];for(let o=0;o<6;o++){const n=4<<o,a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=R();L.push([n,a])}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0,amp=.5;for(const[n,a]of L){const u=x/N*n,w=y/N*n,i=u|0,j=w|0;let f=u-i,g=w-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const q=(p,r)=>a[(p%n)+(r%n)*n];v+=amp*lerp(lerp(q(i,j),q(i+1,j),f),lerp(q(i,j+1),q(i+1,j+1),f),g);amp*=.55}
    const k=(y*N+x)*4;d[k]=d[k+1]=d[k+2]=clamp(v/1.05)*255;d[k+3]=255}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
export class Dust{constructor(){const g=this.g=new THREE.InstancedBufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    this.A=["iP","iC","iR"].map(n=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a});
    this.mat=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,
      uniforms:{tN:{value:noiseTex()},tD:{value:null},uRes:{value:new THREE.Vector2()},uNF:{value:new THREE.Vector2()}},
      vertexShader:`attribute vec4 iP,iC,iR;varying vec2 u,ur;varying vec4 c;varying float vz,seed,wy,kind;void main(){u=position.xy;float a=iR.x;ur=mat2(cos(a),sin(a),-sin(a),cos(a))*u;c=iC;seed=iR.y;kind=iR.w;vec4 m=viewMatrix*vec4(iP.xyz,1.);m.xy+=position.xy*iP.w*vec2(1.,iR.z);vz=-m.z;wy=iP.y+position.y*iP.w*iR.z;gl_Position=projectionMatrix*m;}`,
      fragmentShader:`uniform sampler2D tN,tD;uniform vec2 uRes,uNF;varying vec2 u,ur;varying vec4 c;varying float vz,seed,wy,kind;
       void main(){float r=length(u);if(r>1.)discard;vec2 q=ur*.24+vec2(seed*.37,seed*.71);float n1=texture2D(tN,q).r;float n=texture2D(tN,q*1.9+n1*.22).r;float n2=texture2D(tN,q*4.6-n1*.2).r;float body=n*.65+n1*.25+n2*.22;
        float a=smoothstep(.0,.62,(body-.56)*2.1+.62-r*r*.95);a*=smoothstep(1.,.70,r);
        float z=texture2D(tD,gl_FragCoord.xy/uRes).r;float ze=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));a*=clamp((ze-vz)/mix(1.25,.14,kind),0.,1.)*smoothstep(.5,2.6,vz)*smoothstep(-.02,.35,wy);
        a*=c.a;float lit=.55+.42*dot(u,vec2(.45,.80))+1.9*(body-.56)+.35*(n2-.5);vec3 col=c.rgb*mix(vec3(.16,.115,.10),vec3(1.36,1.22,1.10),clamp(lit,0.,1.));gl_FragColor=vec4(col*a,a);}`});
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.scene=new THREE.Scene();this.scene.add(this.mesh);this.list=[]}
  begin(){this.list.length=0}
  add(x,y,z,s,a,col,rot=0,seed=0,st=1,kind=0){if(a>.004)this.list.push([x,y,z,s,...col,a,rot,seed,st,kind])}
  end(cam){const f=new THREE.Vector3();cam.getWorldDirection(f);const L=this.list;for(const l of L)l.d=l[0]*f.x+l[1]*f.y+l[2]*f.z;L.sort((a,b)=>b.d-a.d);const n=Math.min(L.length,MAX);if(L.length>MAX)L.splice(0,L.length-MAX);
    for(let i=0;i<n;i++)for(let k=0;k<3;k++)this.A[k].array.set(L[i].slice(k*4,k*4+4),i*4);this.A.forEach(a=>a.needsUpdate=true);this.g.instanceCount=n}}
