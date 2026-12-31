import * as THREE from "three";import {patch} from "./common.js";
import {L} from "./type.js";
let mat;
export function buildName(word,x0,x1,h,depth,z){const g=new THREE.Group(),n=word.length,p=(x1-x0)/n,w=p*.885;
  mat??=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.80,metalness:0,envMapIntensity:.5}),{bump:1.4,
    height:"return .018*fbm(p*2.2)+.016*vn(p*vec3(16.,3.2,16.))+.007*vn(p*34.)-.045*smoothstep(.013,.0,abs(fbm(p*vec3(1.1,.7,1.1)+4.)-.47))*smoothstep(.42,.6,vn(p*.9+9.));",
    color:`float f=fbm(vR*2.2);diffuseColor.rgb=mix(vec3(.66,.52,.395),vec3(.95,.865,.74),smoothstep(.22,.62,f));
      diffuseColor.rgb*=1.-.6*smoothstep(.012,.0,abs(fbm(vR*vec3(1.1,.7,1.1)+4.)-.47))*smoothstep(.42,.6,vn(vR*.9+9.));diffuseColor.rgb*=mix(vec3(.62,.46,.36),vec3(1.),smoothstep(.45,1.6,vR.y+.6*f));if(abs(gN.z)<.5)diffuseColor.rgb*=vec3(.105,.06,.045);`});
  [...word].forEach((c,i)=>{const[o,...holes]=L[c],s=new THREE.Shape(o.map(q=>new THREE.Vector2(q[0]*w,q[1]*h)));for(const hole of holes)s.holes.push(new THREE.Path(hole.map(q=>new THREE.Vector2(q[0]*w,q[1]*h))));
    const e=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:.09,bevelSize:.05,bevelOffset:-.05,bevelSegments:1,curveSegments:1});e.translate(x0+i*p,.42,z);const m=new THREE.Mesh(e,mat);m.castShadow=m.receiveShadow=true;g.add(m)});const b=new THREE.Mesh(new THREE.BoxGeometry(x1-x0+1.2,.42,depth+1.2),mat);b.geometry.translate((x0+x1)/2-.1,.21,z+depth/2);b.castShadow=b.receiveShadow=true;g.add(b);return g}
