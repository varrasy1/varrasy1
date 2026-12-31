// impact sounds, synthesised. Nothing is created before the first click or key.
let A,out,nb,muted=false;try{muted=localStorage.getItem("varrasy.mute")==="1"}catch{}
export const isMuted=()=>muted;export function mute(v){muted=v;try{localStorage.setItem("varrasy.mute",v?"1":"0")}catch{}if(out)out.gain.setTargetAtTime(v?0:.8,A.currentTime,.02)}
export function wake(){try{if(!A){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();const c=A.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=8;out=A.createGain();out.gain.value=muted?0:.8;out.connect(c);c.connect(A.destination);nb=A.createBuffer(1,A.sampleRate*1.5,A.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(A.state==="suspended")A.resume()}catch{}}
export const sleep=()=>{A?.state==="running"&&A.suspend()};
const noise=(t,l,g,type,f0,f1,q=.7)=>{const s=A.createBufferSource(),f=A.createBiquadFilter(),v=A.createGain();s.buffer=nb;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+l);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.001,t+l);s.connect(f);f.connect(v);v.connect(out);s.start(t,Math.random()*.4,l+.05)};
const tone=(t,l,g,f0,f1,type="sine")=>{const o=A.createOscillator(),v=A.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+l);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(v);v.connect(out);o.start(t);o.stop(t+l+.05)};
const S={smash(p=1){const t=A.currentTime;tone(t,.42,.95*p,120,34);noise(t,.5,.7*p,"lowpass",2600,180);noise(t,.09,.5,"highpass",1800,900);for(let i=0;i<7;i++)noise(t+.06+Math.random()*.4,.05,.16,"bandpass",600+Math.random()*2200,400,3)},
 iron(){const t=A.currentTime;tone(t,.35,.8,95,40);for(const[f,g]of[[211,.3],[347,.24],[563,.2],[911,.14],[1487,.09]])tone(t,1.1,g,f,f*.985,"triangle");noise(t,.12,.6,"highpass",2400,1200)},
 hoof(b){const t=A.currentTime;tone(t,.10,.20,b?78:66,38);noise(t,.06,.07,"lowpass",700,200)},
 charge(){const t=A.currentTime;noise(t,.75,.32,"bandpass",240,900,1.4);tone(t,.5,.22,52,88,"sawtooth")},
 wall(){const t=A.currentTime;tone(t,1.3,1,95,24);noise(t,1.8>1.4?1.4:1.4,.9,"lowpass",3200,90);for(let i=0;i<26;i++)noise(t+.1+Math.random()*1.6,.08,.2,"bandpass",300+Math.random()*1800,250,3)}};
export const play=(n,a)=>{if(A&&!muted&&A.state==="running")try{S[n](a)}catch{}};
