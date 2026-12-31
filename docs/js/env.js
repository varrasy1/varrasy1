import * as THREE from "three";
// studio for the bronze: a few big soft boxes in a dark hall
export function makeEnv(r){const s=new THREE.Scene(),b=(w,h,p,c,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));m.position.set(...p);m.lookAt(0,0,0);s.add(m)};
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30,24,12),new THREE.ShaderMaterial({side:1,vertexShader:"varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec3 v;void main(){vec3 d=normalize(v);float b=smoothstep(.2,-1.,d.z)*smoothstep(-.25,.2,d.y);gl_FragColor=vec4(mix(vec3(.030,.020,.016),vec3(.42,.20,.105),b)+vec3(.05,.045,.04)*max(d.y,0.),1.);}"})));
  b(9,4,[-12,9,7],0xffead2,5);b(3,14,[-16,3,-6],0xffdcbc,7);b(4,14,[15,5,-9],0xff8a52,9);b(14,3,[2,15,-3],0xfff0df,4);b(2.5,7,[14,3,8],0xd9763f,1.6);
  const g=new THREE.PMREMGenerator(r),t=g.fromScene(s,.03).texture;g.dispose();return t}
