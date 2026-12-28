// The rooms behind FitnessHub. One figure, seven places, all modelled in code.
import * as T from './vendor/three.module.min.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2,C=h=>new T.Color(h),sin=Math.sin,cos=Math.cos;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv=document.getElementById('world'),R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const cam=new T.PerspectiveCamera(36,1,.1,80),t={value:0},BG=0x050c08,GREEN='#4fd28f';
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const lerp=(a,b,k)=>a+(b-a)*k,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>x*x*(3-2*x);

/* ---------- shared pieces ---------- */
const envS=new T.Scene();for(const [c,k,x,y,z,w,h] of [['#d8ffe9',5,0,6,0,5,2],['#7fd8ab',2,-6,2,1,1,5],['#ffffff',2.5,5,3,4,2,3],['#1a3a2a',1,0,-4,0,9,9]]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:C(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);envS.add(m)}
const ENV=new T.PMREMGenerator(R).fromScene(envS,.05).texture;
const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.7,metalness:0,...o});
const glow=(c='#22c47a',k=1.15)=>new T.MeshBasicMaterial({color:C(c).multiplyScalar(k)});
const M={dark:std(0x111a15,{roughness:.55}),iron:std(0x1b211e,{roughness:.38,metalness:.75}),steel:std(0xaab5af,{roughness:.28,metalness:.95}),wood:std(0x5a3f2a,{roughness:.6}),white:std(0xe9efe9,{roughness:.45}),cream:std(0xe9dcc0),led:glow()};
const mesh=(g,m,x=0,y=0,z=0,sh=1)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=!!sh;return o};
function rbox(w,h,d,r=.03){const s=new T.Shape(),x=w/2-r,y=d/2-r;s.absarc(x,y,r,0,Math.PI/2);s.absarc(-x,y,r,Math.PI/2,Math.PI);s.absarc(-x,-y,r,Math.PI,1.5*Math.PI);s.absarc(x,-y,r,1.5*Math.PI,TAU);const b=Math.min(r*.6,h*.3),g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:3,curveSegments:5});g.translate(0,0,-(h-2*b)/2);g.rotateX(-Math.PI/2);return g}
const box=(w,h,d,m,x,y,z,r)=>mesh(rbox(w,h,d,r??Math.min(.03,w*.2,h*.3,d*.2)),m,x,y,z);
const cyl=(a,b,h,m,x=0,y=0,z=0,n=28)=>mesh(new T.CylinderGeometry(a,b,h,n),m,x,y,z);
const ball=(r,m,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{const o=mesh(new T.SphereGeometry(r,22,16),m,x,y,z);o.scale.set(sx,sy,sz);return o};
const lathe=(p,m,x=0,y=0,z=0)=>mesh(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),32),m,x,y,z);
const bar=(a,b,r,m)=>{const o=mesh(new T.CylinderGeometry(r,r,1,10),m);span(o,a,b);return o};
const Y=V(0,1,0),_d=V(),_m=new T.Matrix4();
function span(o,a,b){_d.subVectors(b,a);const l=_d.length()||1e-4;o.position.copy(a).addScaledVector(_d,.5);o.scale.y=l;o.quaternion.setFromUnitVectors(Y,_d.multiplyScalar(1/l))}
function tex(w,h,f,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const q=new T.CanvasTexture(c);q.wrapS=q.wrapT=T.RepeatWrapping;q.anisotropy=4;if(srgb)q.colorSpace=T.SRGBColorSpace;return q}
const label=(s,w=.34,col='#eef3ef')=>{const m=new T.Mesh(new T.PlaneGeometry(w,w*.5),new T.MeshBasicMaterial({transparent:true,map:tex(256,128,(g)=>{g.font='600 84px Figtree,system-ui';g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.fillText(s,128,66)})}));return m};
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+3.)*.3+vn(p*4.3+7.)*.2;}`;
const TAIL=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
const shader=(fs,u={},o={})=>new T.ShaderMaterial({uniforms:{t,...u},vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`varying vec2 u;varying vec3 w;uniform float t;${NOISE}${fs.replace(/\}\s*$/,TAIL+'}')}`,...o});
const steam=(w,h,op=.35)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),shader(`uniform float op;void main(){float y=u.y,x=(u.x-.5)*2.+(fb(vec2(y*2.5-t*.35,3.))-.5)*1.1*y;float a=smoothstep(.12+.4*y,0.,abs(x))*smoothstep(.25,.75,fb(vec2(x*2.6,y*3.-t*.7)))*smoothstep(1.,.35,y)*smoothstep(0.,.15,y);gl_FragColor=vec4(vec3(.85,.95,.9),a*op);}`,{op:{value:op}},{transparent:true,depthWrite:false}));m.position.y=h/2;m.userData.bill=1;return m};
function scene(fog=.05,key=2.4){const s=new T.Scene();s.background=C(BG);s.fog=new T.FogExp2(BG,fog);s.environment=ENV;s.environmentIntensity=.6;const k=new T.DirectionalLight(0xf2fff7,key);k.position.set(2.4,5,3);k.castShadow=true;k.shadow.mapSize.set(1024,1024);Object.assign(k.shadow.camera,{left:-3.2,right:3.2,top:3.2,bottom:-3.2,near:.5,far:14});k.shadow.bias=-.0006;k.shadow.normalBias=.02;k.shadow.radius=5;const rim=new T.DirectionalLight(0x7fe0b0,1.5);rim.position.set(-4,3,-4);s.add(k,k.target,rim,new T.HemisphereLight(0xbfe8d2,0x14231b,.95));s.userData={key:k,rim};return s}

/* ---------- the figure ---------- */
const skin=std(0xc79a76,{roughness:.55}),shirt=std(0x2aa866,{roughness:.72}),shorts=std(0x16211b,{roughness:.8}),hair=std(0x15110f,{roughness:.85}),shoe=std(0xe9efe9,{roughness:.5});
function figure({top=shirt,bottom=shorts,feet=shoe,bare=false}={}){const g=new T.Group(),q={},S=(n,a,b,m)=>{const o=mesh(new T.CylinderGeometry(b,a,1,16),m);g.add(o);q[n]=o},B=(n,r,m,...s)=>{const o=ball(r,m,0,0,0,...s);g.add(o);q[n]=o};
 q.body=lathe([[0,-.09],[.1,-.085],[.158,0],[.158,.12],[.138,.32],[.148,.52],[.178,.74],[.182,.86],[.15,.96],[.07,1.02],[0,1.03]],bare?skin:top);g.add(q.body);if(!bare){q.hip=lathe([[0,-.1],[.11,-.095],[.166,0],[.164,.13],[.15,.17],[0,.17]],bottom);g.add(q.hip)}else{q.hip=lathe([[0,-.1],[.11,-.095],[.166,0],[.162,.15],[0,.15]],bottom);g.add(q.hip)}
 S('neck',.05,.047,skin);B('head',.108,skin,.92,1.16,.84);B('hair',.113,hair,.97,.86,.9);
 for(const s of ['L','R']){B('sh'+s,.066,bare?skin:top);S('ua'+s,.05,.04,skin);if(!bare)S('sl'+s,.067,.06,top);B('el'+s,.041,skin);S('fa'+s,.041,.028,skin);B('ha'+s,.044,skin,1,1.15,.8);S('th'+s,.083,.058,skin);S('st'+s,.095,.092,bottom);B('kn'+s,.058,skin);S('ca'+s,.057,.036,skin);const f=mesh(rbox(.25,.085,.098,.04),feet);g.add(f);q['ft'+s]=f}
 const X=V(),U=V(),Z=V(),a=V(),b=V();
 return {g,q,set(j){ // j: P pelvis, S neck base, H head, and L/R shoulders, elbows, wrists, hips, knees, ankles; toe = foot pitch
  U.subVectors(j.S,j.P);const len=U.length();U.normalize();Z.subVectors(j.shL,j.shR).normalize();X.crossVectors(U,Z).normalize();Z.crossVectors(X,U);_m.makeBasis(Z,U,b.copy(X).negate());
  for(const n of ['body','hip']){q[n].quaternion.setFromRotationMatrix(_m);q[n].position.copy(j.P);q[n].scale.set(1.04,len,.66)}
  span(q.neck,j.S,a.copy(j.H).addScaledVector(U,-.04));q.head.position.copy(j.H);const hu=a.subVectors(j.H,j.S).normalize();q.head.quaternion.setFromUnitVectors(Y,hu);q.hair.quaternion.copy(q.head.quaternion);q.hair.position.copy(j.H).addScaledVector(hu,.056).addScaledVector(X,-.03);
  for(const s of ['L','R']){const h=j['sh'+s],e=j['el'+s],w=j['wr'+s],p=j['hp'+s],k=j['kn'+s],n=j['an'+s];q['sh'+s].position.copy(h);span(q['ua'+s],h,e);if(q['sl'+s])span(q['sl'+s],h,b.copy(h).lerp(e,.55));q['el'+s].position.copy(e);span(q['fa'+s],e,w);q['ha'+s].position.copy(w);span(q['th'+s],p,k);span(q['st'+s],p,b.copy(p).lerp(k,.56));q['kn'+s].position.copy(k);span(q['ca'+s],k,n);
   const f=q['ft'+s],tp=j['toe'+s]??0;f.position.set(n.x+.055*cos(tp),n.y-.022+.055*sin(tp),n.z);f.rotation.set(0,0,tp)}}}}
const J=()=>Object.fromEntries(['P','S','H',...['sh','el','wr','hp','kn','an'].flatMap(k=>[k+'L',k+'R'])].map(k=>[k,V()]));
function stand(j,x=0,y=0,tt=0){const b=sin(tt*1.6)*.006;j.P.set(x,y+.86,0);j.S.set(x+.01,y+1.38+b,0);j.H.set(x+.035,y+1.585+b,0);for(const [s,z] of [['L',1],['R',-1]]){j['sh'+s].set(x,y+1.34+b,z*.19);j['el'+s].set(x-.03,y+1.07+b,z*.25);j['wr'+s].set(x+.05,y+.83+b,z*.25);j['hp'+s].set(x,y+.86,z*.085);j['kn'+s].set(x+.025,y+.46,z*.1);j['an'+s].set(x-.01,y+.065,z*.11)}j.toeL=j.toeR=0;return j}

/* ---------- gym ---------- */
const ST={H:[100,34],S:[100,52],P:[100,100],K:[101,139],A:[100,178]};
const POSE={squat:{w:[.05,.19,.17],db:'v',a:{...ST,E:[110,74],W:[116,60]},b:{H:[104,75],S:[96,92],E:[110,114],W:[114,98],P:[74,138],K:[116,141],A:[100,178]}},
 press:{w:[.3,.44,.12],db:'z',a:{H:[36,162],S:[56,166],P:[102,168],K:[134,140],A:[156,178],E:[60,177],W:[60,155]},b:{H:[36,162],S:[56,166],P:[102,168],K:[134,140],A:[156,178],E:[57,142],W:[58,118]}},
 row:{w:[.2,.21,.11],db:'x',a:{H:[148,79],S:[132,86],P:[88,104],K:[104,141],A:[104,178],E:[132,112],W:[132,134]},b:{H:[148,79],S:[132,86],P:[88,104],K:[104,141],A:[104,178],E:[108,90],W:[114,112]}},
 ohp:{w:[.24,.3,.11],db:'z',a:{...ST,E:[106,76],W:[112,54]},b:{...ST,E:[104,30],W:[103,4]}},
 rdl:{w:[.17,.21,.11],db:'z',a:{...ST,E:[102,78],W:[106,102]},b:{H:[140,78],S:[124,84],P:[80,100],K:[98,139],A:[100,178],E:[122,110],W:[118,133]}},
 curl:{w:[.24,.23,.11],db:'z',a:{...ST,E:[99,77],W:[104,101]},b:{...ST,E:[100,77],W:[116,58]}}};
const px=(q,o,z=0)=>o.set((q[0]-100)*.0105,(184-q[1])*.0105,z);
function exPose(j,id,p){const D=POSE[id],m=k=>{const a=D.a[k],b=D.b[k];return [lerp(a[0],b[0],p),lerp(a[1],b[1],p)]},[wz,ez,az]=D.w;px(m('P'),j.P);px(m('S'),j.S);px(m('H'),j.H);
 const S=m('S'),K=m('K'),A=m('A'),up=id==='press'?[4,0]:[0,3];
 for(const [s,z] of [['L',1],['R',-1]]){px([S[0]+up[0],S[1]+up[1]],j['sh'+s],z*.19);px(m('E'),j['el'+s],z*ez);px(m('W'),j['wr'+s],z*wz);px(m('P'),j['hp'+s],z*.085);px(K,j['kn'+s],z*(id==='squat'?lerp(az,.25,p):az));px(A,j['an'+s],z*az)}
 if(id==='row'){j.anR.x-=.42;j.knR.x-=.24;j.knR.y-=.02;j.elR.set(lerp(j.shR.x,j.knL.x,.5)+.06,.78,-.2);j.wrR.set(j.knL.x+.03,j.knL.y+.14,.03)}
 j.toeL=j.toeR=0;return j}
function dumbbell(s=1){const g=new T.Group();g.add(cyl(.016,.016,.15,M.steel));for(const y of [-1,1])for(const [r,h,o] of [[.072*s,.032,.09],[.058*s,.026,.121]]){const c=cyl(r,r,h,M.iron,0,y*o,0,30);g.add(c)}for(const y of [-1,1])g.add(cyl(.034*s,.034*s,.004,M.led,0,y*.1355,0));return g}
const PL={};
PL.gym=()=>{const s=scene(.035,3),f=figure(),j=J();
 const rub=tex(256,256,(g,w,h)=>{g.fillStyle='#141c18';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=rnd()<.12?'rgba(79,210,143,.5)':`rgba(${rnd()<.5?'0,0,0':'160,190,172'},${rnd()*.22})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)}g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=3;g.strokeRect(0,0,w,h)});rub.repeat.set(12,12);
 const fl=mesh(new T.PlaneGeometry(14,14),std(0xffffff,{map:rub,roughness:.62}));fl.rotation.x=-Math.PI/2;s.add(fl);
 s.add(box(2.35,.035,1.15,std(0x1b5b3c,{roughness:.85}),0,.012,0,.05));
 for(let i=-3;i<=3;i++){const p=mesh(new T.PlaneGeometry(1.24,2.5),std(0x22382d,{roughness:.2,metalness:.55}),i*1.3,1.5,-2.6,0);s.add(p);s.add(box(.03,2.6,.04,M.dark,i*1.3+.65,1.5,-2.58))}
 const wash=new T.PointLight(0xbff5d8,9,7,1.4);wash.position.set(.2,3.3,.2);s.add(wash);s.add(box(9,.03,.04,M.led,0,2.5,-2.55),box(9,.02,.04,glow(GREEN,.7),0,.2,-2.55));
 // rack
 const rk=new T.Group();for(const x of [-1,1])rk.add(box(.06,1.05,.5,M.iron,x,.52,0));for(let r=0;r<3;r++){const b=box(2.05,.04,.34,M.iron,0,.25+r*.33,.06-r*.06);b.rotation.x=.22;rk.add(b);for(let i=0;i<6;i++){const d=dumbbell(1.1-r*.2);d.rotation.x=Math.PI/2+.22;d.position.set(-.82+i*.33,.35+r*.33,.08-r*.06);rk.add(d)}}rk.position.set(-1.7,0,-2);s.add(rk);
 const bn=new T.Group();bn.add(box(1.15,.09,.3,std(0x1d6b46,{roughness:.5}),0,.44,0,.05),box(.06,.42,.34,M.iron,-.42,.21,0),box(.06,.42,.34,M.iron,.42,.21,0));bn.position.set(1.75,0,-1.55);bn.rotation.y=-.35;s.add(bn);
 for(const [x,z,r] of [[2.7,-.5,.16],[2.95,-.1,.13]]){s.add(ball(r,M.iron,x,r,z));const h=mesh(new T.TorusGeometry(r*.62,.022,8,20,Math.PI),M.iron,x,r*1.6,z);s.add(h)}
 for(const x of [-2,0,2]){s.add(box(1.4,.04,.1,glow('#eafff4',2.4),x,3.35,-.8));}
 // one light on the wall per set
 const L=[];for(let i=0;i<12;i++){const m=new T.MeshBasicMaterial({color:0x1c2a23}),b=mesh(rbox(.17,.62,.03,.03),m,0,1.28,-2.5,0);s.add(b);L.push([b,m,0])}
 const d1=dumbbell(),d2=dumbbell();s.add(f.g,d1,d2);let ph=0,sp=1,last='squat',mix=1,pj=J();
 return {s,cam:[V(1.75,1.4,3.75),V(.05,.95,-.15)],low:[V(1.6,1.25,3.5),V(.05,.68,-.1)],poke(){sp=3.1},
  tick(dt,st){const id=st.ex&&POSE[st.ex]?st.ex:'curl';if(id!==last){last=id;ph=0;mix=0;for(const k in j)if(j[k]?.isVector3)pj[k].copy(j[k])}sp=lerp(sp,1,1-Math.exp(-dt*.8));ph+=dt*sp*1.75;mix=cl(mix+dt*2.4);const p=still?.8:(1-cos(ph))/2;
   exPose(j,id,p);if(mix<1)for(const k in j)if(j[k]?.isVector3)j[k].lerpVectors(pj[k],j[k].clone(),ease(mix));f.set(j);
   const ax=POSE[id].db;d1.position.copy(j.wrL);d2.position.copy(j.wrR);d2.visible=ax==='z';d1.scale.setScalar(ax==='v'?1.15:1);d1.rotation.set(ax==='z'?Math.PI/2:0,0,ax==='x'?Math.PI/2:0);d2.rotation.copy(d1.rotation);if(ax==='v')d1.position.set((j.wrL.x+j.wrR.x)/2+.05,j.wrL.y+.03,0);
   const n=st.total||8;L.forEach(([b,m,v],i)=>{b.visible=i<n;b.position.x=(i-(n-1)/2)*.27+.95;const on=L[i][2]=lerp(v,i<(st.done||0)?1:0,1-Math.exp(-dt*6));m.color.set('#17231d').lerp(C('#22c47a').multiplyScalar(1.25),on)})}}};

/* ---------- pool ---------- */
PL.pool=()=>{const s=scene(.045,1.7),f=figure({bare:true,bottom:std(0x147a48),feet:skin}),j=J(),tv={value:0};s.background=C('#04110f');s.fog.color=C('#04110f');
 const floor=mesh(new T.PlaneGeometry(22,9),shader(`uniform float tv;void main(){vec2 p=vec2(w.x+tv,w.z);vec2 g=abs(fract(p*3.3)-.5);float line=smoothstep(.46,.49,max(g.x,g.y));vec3 c=mix(vec3(.02,.24,.19),vec3(.01,.12,.1),line);float l=smoothstep(.13,.12,abs(w.z));c=mix(c,vec3(.005,.05,.04),l*.9);
  vec2 q=p*1.5;float a=vn(q+t*.4+vn(q*1.7-t*.5)*1.3),b=vn(q*1.4-t*.35+vn(q*2.1+t*.4)*1.2);float ca=pow(1.-abs(a-b),14.);c+=vec3(.25,.95,.68)*ca*.55;c*=exp(-abs(w.z)*.1);gl_FragColor=vec4(c,1.);}`,{tv}),0,-1.25,0,0);floor.rotation.x=-Math.PI/2;s.add(floor);
 const water=mesh(new T.PlaneGeometry(22,9,1,1),shader(`uniform float tv;void main(){vec3 v=normalize(cameraPosition-w);vec2 p=vec2(w.x+tv,w.z);float e=.05;vec2 A=p*2.2+t*vec2(.3,.45),B=p*5.-t*vec2(.5,.3);float n=fb(A)+.35*fb(B);vec2 g=vec2(fb(A+vec2(e,0))+.35*fb(B+vec2(e,0))-n,fb(A+vec2(0,e))+.35*fb(B+vec2(0,e))-n)/e;
  float wk=smoothstep(.75,.1,abs(w.z)/(.45+max(0.,-w.x)*.32))*smoothstep(1.,.2,w.x)*exp(min(0.,w.x+1.)*.45);g*=.34+wk*.8;vec3 N=normalize(vec3(-g.x,1.,-g.y));float F=.04+.96*pow(1.-max(dot(N,v),0.),4.);vec3 r=reflect(-v,N);float bars=smoothstep(.93,1.,sin(r.x*9.+1.)*.5+.5)*smoothstep(.2,.7,r.y);vec3 sk=mix(vec3(.01,.07,.055),vec3(.05,.3,.21),pow(max(r.y,0.),.7))+vec3(.75,1.,.88)*bars*.9;
  vec3 c=mix(vec3(.01,.2,.155),sk,F);float fo=wk*smoothstep(.56,.8,fb(p*7.+vec2(t*.8,0))+wk*.14);c=mix(c,vec3(.8,1.,.92),fo*.85);gl_FragColor=vec4(c,clamp(.42+F*.6+fo,0.,1.));}`,{tv},{transparent:true}),0,0,0,0);water.rotation.x=-Math.PI/2;water.receiveShadow=false;s.add(water);
 const bg=new T.SphereGeometry(.062,12,8),mk=c=>{const m=new T.InstancedMesh(bg,std(c,{roughness:.35}),2*44);m.frustumCulled=false;s.add(m);return m},b1=mk(0x2db06b),b2=mk(0xe9f3ec),o=new T.Object3D();
 s.add(box(24,.5,1.4,std(0x16241d,{roughness:.35}),0,-.02,-4.6));for(let i=-4;i<=4;i++){s.add(box(1.7,1.9,.05,std(0x0b1d18,{roughness:.1,metalness:.7}),i*2,1.6,-5.4));s.add(box(.06,2.2,.09,M.dark,i*2+1,1.6,-5.36))}s.add(box(24,.04,.05,M.led,0,.36,-5.25),box(24,.04,.05,glow('#eafff4',1.6),0,2.75,-5.25));
 const N=150,pp=new Float32Array(N*3),pv=Array.from({length:N},()=>({v:V(),l:0})),pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3).setUsage(T.DynamicDrawUsage));pp.fill(-9);const pts=new T.Points(pg,new T.PointsMaterial({color:0xdffff0,size:.028,transparent:true,opacity:.85,depthWrite:false}));pts.frustumCulled=false;s.add(pts);let pi=0;
 const splash=(x,z,n,k=1)=>{for(let i=0;i<n;i++){const q=pv[pi];pp.set([x+(rnd()-.5)*.14,.02,z+(rnd()-.5)*.14],pi*3);q.v.set((rnd()-.6)*1.1*k,(.7+rnd()*1.3)*k,(rnd()-.5)*1.2*k);q.l=1;pi=(pi+1)%N}};
 s.add(f.g);let ph=0,sp=1,kp=0;
 return {s,cam:[V(1.7,1.35,3.5),V(-.05,-.05,-.3)],low:[V(1.7,1.35,3.4),V(0,-.1,-.2)],poke(){sp=2.1;splash(.3,.7,26,1.3)},
  tick(dt){sp=lerp(sp,1,1-Math.exp(-dt*.7));const op=ph;ph+=dt*2.7*sp;tv.value+=dt*1.15*sp;const ro=sin(ph)*.55,bob=sin(ph*2)*.012;
   j.P.set(-.12,-.085+bob,0);j.S.set(.42,-.03+bob,0);const br=Math.max(0,sin(ph-.5));j.H.set(.625,-.005+bob+br*.015,br*.035);
   for(const [q,z,o] of [['L',1,0],['R',-1,Math.PI]]){const zz=z*.19*cos(ro),yy=z*.19*sin(ro)*-1;j['sh'+q].set(.4,-.03+yy*.7+bob,zz);const a=ph+o,up=Math.max(0,-sin(a)),x=cos(a),y=-sin(a);const S=j['sh'+q];
    j['wr'+q].set(S.x+x*.52,S.y+(y>0?y*.24:y*.5),S.z+z*up*.16+z*.02);j['el'+q].set(S.x+x*.27+up*.02,S.y+(y>0?y*.3+.03:y*.24),S.z+z*(up*.16+.03));if(sin(op+o)<0&&sin(a)>=0&&cos(a)>0)splash(j['wr'+q].x,j['wr'+q].z,7,.75);
    const k=sin(ph*3+o)*.075;j['hp'+q].set(-.14,-.09+bob,z*.08);j['kn'+q].set(-.55,-.11+k*.5+bob,z*.075);j['an'+q].set(-.96,-.1+k*1.5+bob,z*.065);j['toe'+q]=Math.PI+.15}
   f.set(j);if(ph-kp>.75){kp=ph;splash(-1.05,0,3,.6)}
   for(let i=0;i<N;i++){const q=pv[i];if(q.l<=0)continue;q.v.y-=6*dt;pp[i*3]+=q.v.x*dt-1.1*dt;pp[i*3+1]+=q.v.y*dt;pp[i*3+2]+=q.v.z*dt;if(pp[i*3+1]<-.02){q.l=0;pp[i*3+1]=-9}}pg.attributes.position.needsUpdate=true;
   for(let i=0;i<88;i++){const z=i<44?-1.15:1.15,n=i%44;for(const [m,o2] of [[b1,0],[b2,.13]]){let x=(n*.26+o2*2*.5-tv.value)%11.44;if(x<0)x+=11.44;o.position.set(x-5.72,.015+sin(x*2+t.value*2)*.012,z);o.updateMatrix();m.setMatrixAt(i,o.matrix)}}b1.instanceMatrix.needsUpdate=b2.instanceMatrix.needsUpdate=true}}};

/* ---------- badminton court ---------- */
PL.court=()=>{const s=scene(.04),A=figure(),B=figure({top:std(0x2b3831),bottom:std(0x0f1512)}),ja=J(),jb=J();B.g.rotation.y=Math.PI;
 const ct=tex(1024,512,(g,w,h)=>{g.fillStyle='#0f3d29';g.fillRect(0,0,w,h);g.fillStyle='#17613f';g.fillRect(110,56,804,400);g.strokeStyle='#e6f3ea';g.lineWidth=6;g.strokeRect(110,56,804,400);g.strokeRect(110,86,804,340);g.strokeRect(160,56,704,400);for(const x of [394,630]){g.beginPath();g.moveTo(x,56);g.lineTo(x,456);g.stroke()}g.beginPath();g.moveTo(110,256);g.lineTo(394,256);g.moveTo(630,256);g.lineTo(914,256);g.stroke()});
 const fl=mesh(new T.PlaneGeometry(9.4,4.9),std(0xffffff,{map:ct,roughness:.42}));fl.rotation.x=-Math.PI/2;s.add(fl);const o=mesh(new T.PlaneGeometry(30,30),std(0x0a1410));o.rotation.x=-Math.PI/2;o.position.y=-.01;s.add(o);
 const nt=tex(64,64,(g)=>{g.clearRect(0,0,64,64);g.strokeStyle='rgba(225,240,230,.75)';g.lineWidth=5;g.strokeRect(0,0,64,64)});nt.repeat.set(52,10);const net=mesh(new T.PlaneGeometry(3.9,.76),new T.MeshBasicMaterial({map:nt,transparent:true,side:T.DoubleSide,depthWrite:false}),0,1.14,0,0);net.rotation.y=Math.PI/2;s.add(net,box(.03,.06,3.9,M.white,0,1.54,0),cyl(.03,.035,1.58,M.steel,0,.79,1.96),cyl(.03,.035,1.58,M.steel,0,.79,-1.96));
 for(let i=-3;i<=3;i++)s.add(box(1.6,3.4,.06,std(0x0e1d16,{roughness:.6}),i*1.75,1.7,-4));s.add(box(14,.04,.05,M.led,0,2.9,-3.93));for(const x of [-2.6,0,2.6])s.add(box(1.7,.05,.14,glow('#eafff4',2.4),x,4.2,-1));
 const racket=()=>{const g=new T.Group();g.add(cyl(.014,.016,.17,M.dark,0,.06,0),cyl(.005,.005,.24,M.steel,0,.26,0));const h=mesh(new T.TorusGeometry(.105,.008,8,30),std(0x4fd28f,{roughness:.3}),0,.5,0);h.scale.y=1.25;const st=mesh(new T.CircleGeometry(.1,24),new T.MeshBasicMaterial({color:0xdff5e8,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}),0,.5,0,0);st.scale.y=1.25;g.add(h,st);return g},ra=racket(),rb=racket();A.g.add(ra);B.g.add(rb);
 const sh=new T.Group();sh.add(ball(.028,M.white),mesh(new T.CylinderGeometry(.045,.018,.075,14,1,true),std(0xf3faf5,{side:T.DoubleSide}),0,.05,0));sh.scale.setScalar(1.5);s.add(A.g,B.g,sh);
 const TR=26,tp=new Float32Array(TR*3),tg=new T.BufferGeometry();tg.setAttribute('position',new T.BufferAttribute(tp,3));const tr=new T.Line(tg,new T.LineBasicMaterial({color:0x4fd28f,transparent:true,opacity:.55}));tr.frustumCulled=false;s.add(tr);
 const X=1.85;A.g.position.set(-X,0,.35);B.g.position.set(X,0,-.35);let ph=0,sp=1;
 const play=(j,f,r,k,tt)=>{const h=Math.exp(-k*k*26),w=Math.exp(-(k+.22)*(k+.22)*22),b=sin(tt*5)*.018;j.P.set(-.04+h*.09,.8+b+h*.06,0);j.S.set(.08+h*.03-w*.07,1.29+b+h*.08,0);j.H.set(.13-w*.05,1.49+b+h*.09,0);const tw=w*.5-h*.35;
  for(const [q,z] of [['L',1],['R',-1]]){j['sh'+q].set(j.S.x-z*tw*-.19*.8,1.255+b+h*.08,z*.185);j['hp'+q].set(j.P.x,.8+b+h*.06,z*.09);const fx=z*.2+h*(z<0?.12:0);j['kn'+q].set(fx*.75+.1,.43+b*.5,z*.2);j['an'+q].set(fx-.02,.065+(z<0?h*.05:0),z*.24)}
  j.elR.set(lerp(.05,.12,h)-w*.24,lerp(1.05,1.55,Math.max(h,w*.75)),-.3);j.wrR.set(lerp(.28,.34,h)-w*.44,lerp(1.12,1.84,h)+w*.55*(1-h),-.24);j.elL.set(.14+w*.12,1.08+w*.24,.3);j.wrL.set(.32+w*.12,1.12+w*.42,.26);f.set(j);r.position.copy(j.wrR);r.rotation.set(0,0,lerp(-.5,-.28,h)+w*1.35*(1-h));r.rotateY(Math.PI/2)};
 return {s,cam:[V(-4.7,2.25,3.7),V(-.15,1.25,-.1)],low:[V(-4.6,2,3.6),V(-.1,1,-.1)],poke(){sp=1.9},
  tick(dt,st){sp=lerp(sp,1,1-Math.exp(-dt*.6));ph=(ph+dt*sp/2.3)%1;const k=ph*2,go=k<1,u=go?k:k-1,wr=x=>((x+.5)%1+1)%1-.5;const a=V(-X+.42,2.32,.1),b=V(X-.42,2.32,-.1),p=go?a.clone().lerp(b,u):b.clone().lerp(a,u);p.y+=4*u*(1-u)*(1.05);const q=u+.02,n=go?a.clone().lerp(b,q):b.clone().lerp(a,q);n.y+=4*q*(1-q)*1.05;sh.position.copy(p);_d.subVectors(p,n).normalize();sh.quaternion.setFromUnitVectors(Y,_d);
   for(let i=TR-1;i>0;i--)for(let c=0;c<3;c++)tp[i*3+c]=tp[(i-1)*3+c];tp.set([p.x,p.y,p.z],0);if(u<.04||!tp[4])for(let i=0;i<TR;i++)tp.set([p.x,p.y,p.z],i*3);tg.attributes.position.needsUpdate=true;
   play(ja,A,ra,wr(ph)*2.3,t.value);play(jb,B,rb,wr(ph-.5)*2.3,t.value+.6)}}};

/* ---------- dinner table ---------- */
const F={};
const plate=(r=.21,m=M.white)=>lathe([[0,0],[r*.6,.002],[r*.72,.012],[r,.03],[r*.99,.036],[r*.7,.02],[0,.014]],m);
const bowl=(r=.15,m=M.white)=>lathe([[0,0],[r*.5,0],[r*.85,.045],[r,.1],[r*.95,.1],[r*.78,.05],[r*.4,.016],[0,.014]],m);
const grp=(...a)=>{const g=new T.Group();g.add(...a);return g};
const riceM=std(0xf5f1e4,{roughness:.95});const rice=(r,x=0,y=.02,z=0)=>{const g=new T.Group();g.add(ball(r,riceM,x,y,z,1,.62,1));const n=70,im=new T.InstancedMesh(new T.CapsuleGeometry(.0045,.012,2,5),riceM,n),o=new T.Object3D();for(let i=0;i<n;i++){const a=rnd()*TAU,b=Math.acos(rnd());o.position.set(x+r*sin(b)*cos(a),y+r*cos(b)*.62,z+r*sin(b)*sin(a));o.rotation.set(rnd()*6,rnd()*6,rnd()*6);o.updateMatrix();im.setMatrixAt(i,o.matrix)}g.add(im);return g};
const egg=(x,y,z)=>grp(ball(.05,std(0xfdfcf5,{roughness:.4}),x,y,z,1.15,.18,1),ball(.022,std(0xf2a71b,{roughness:.3}),x,y+.009,z,1,.7,1));
const drum=(x,y,z,r=0)=>{const g=grp(ball(.052,std(0x9a4f1c,{roughness:.45}),0,0,0,1.25,.85,.95),ball(.03,std(0x9a4f1c,{roughness:.45}),.065,0,0,1.3,.8,.85),cyl(.009,.009,.07,M.cream,.12,0,0,10),ball(.014,M.cream,.155,0,0));g.children[2].rotation.z=Math.PI/2;g.position.set(x,y,z);g.rotation.y=r;return g};
const cuc=(x,z,n=3)=>grp(...Array.from({length:n},(_,i)=>{const c=cyl(.026,.026,.007,std(0xbfe08e),x+i*.024,.035+i*.004,z+i*.01);c.rotation.z=.25;return c}));
const noodles=(col,r,n=22,y=.075)=>{const g=new T.Group(),m=std(col,{roughness:.5});for(let i=0;i<n;i++){const q=.25+rnd()*.7,o=mesh(new T.TorusGeometry(r*q*.75,.0075,6,26),m,(rnd()-.5)*r*.35,y+rnd()*.03,(rnd()-.5)*r*.35);o.rotation.set(Math.PI/2+(rnd()-.5)*.5,(rnd()-.5)*.5,0);g.add(o)}return g};
const carton=(c,b=0xf4f8f5)=>{const g=grp(box(.085,.15,.06,std(c,{roughness:.4}),0,.077,0,.006),box(.0865,.05,.0615,std(b,{roughness:.4}),0,.075,0,.006));const w=cyl(.004,.004,.08,M.white,.02,.18,0,8);w.rotation.z=-.2;g.add(w);return g};
const bread=(m,x,y,z,rz=0)=>{const o=mesh(rbox(.15,.022,.14,.03),m,x,y,z);o.rotation.y=rz;return o};
const crust=std(0xb5793c),crumb=std(0xeed7a8),patty=std(0x4a2a17),leaf=std(0x5aa83e,{roughness:.6}),cheese=std(0xf0b23a),sambal=std(0x9c1f12,{roughness:.35}),bunM=std(0xc98a43,{roughness:.45});
const burger=(k=1)=>{const g=grp(cyl(.075,.07,.025,bunM,0,.03,0),cyl(.08,.08,.02,patty,0,.055,0),box(.14,.006,.14,cheese,0,.069,0,.004),cyl(.084,.08,.008,leaf,0,.077,0),ball(.078,bunM,0,.08,0,1,.62,1));g.scale.setScalar(k);return g};
Object.assign(F,{
 oats:()=>grp(bowl(.15),cyl(.128,.115,.012,std(0xe0cda4,{roughness:.9}),0,.075,0),...[0,1,2,3].map(i=>cyl(.02,.02,.008,std(0xf2e2a4),-.05+i*.03,.085,.02+(i%2)*.03)),...[0,1,2].map(i=>ball(.012,std(0x34407a),.03+i*.02,.086,-.04+i*.012))),
 mcd:()=>grp(plate(.2),(()=>{const b=burger(.95);b.position.set(-.06,.012,0);return b})(),box(.11,.025,.07,std(0xc98327,{roughness:.8}),.09,.035,.02,.03)),
 canai:()=>grp(plate(.21,M.steel),...[0,1].map(i=>{const c=cyl(.115,.12,.014,std(0xdba65c,{roughness:.6}),-.04+i*.01,.03+i*.014,.01);return c}),...Array.from({length:9},()=>ball(.018,std(0x9a5a22),-.04+(rnd()-.5)*.16,.05,(rnd()-.5)*.16,1.5,.15,1.2)),(()=>{const b=bowl(.055,M.steel);b.position.set(.13,.02,.05);return b})(),cyl(.045,.045,.006,std(0xc9741a,{roughness:.25}),.13,.05+.02,.05)),
 berlauk:()=>grp(plate(.22),rice(.09,-.05,.02,0),drum(.07,.05,.04,.5),...Array.from({length:9},()=>ball(.017,std(0xc58a3c,{roughness:.8}),.04+rnd()*.09,.035,-.09+rnd()*.05,1.4,.7,1))),
 lemak:()=>grp(plate(.225),cyl(.19,.19,.004,std(0x2f7a37,{roughness:.45}),0,.03,0,7),rice(.085,-.02,.03,-.02),egg(.09,.045,-.07),ball(.045,sambal,.09,.035,.03,1.2,.45,1),cuc(-.13,.08),...Array.from({length:10},()=>ball(.009,std(0xb87435),-.02+(rnd()-.5)*.1,.036,.11+(rnd()-.5)*.03,1.3,1,1)),drum(-.09,.05,-.12,2.6)),
 burger:()=>grp(plate(.2),(()=>{const b=burger(1.15);b.position.y=.012;return b})()),
 mac:()=>grp(bowl(.16,std(0x23332a,{roughness:.4})),(()=>{const g=new T.Group(),m=std(0xf0ac2e,{roughness:.4});for(let i=0;i<46;i++){const o=mesh(new T.TorusGeometry(.017,.0075,6,12,Math.PI*1.2),m,(rnd()-.5)*.2,.085+rnd()*.03,(rnd()-.5)*.2);if(Math.hypot(o.position.x,o.position.z)>.115)continue;o.rotation.set(rnd()*6,rnd()*6,rnd()*6);g.add(o)}g.add(cyl(.125,.11,.02,m,0,.075,0));return g})()),
 spag:()=>grp(plate(.22),(()=>{const n=noodles(0xecc777,.14,26,.035);return n})(),ball(.06,std(0xa82a14,{roughness:.4}),0,.075,0,1.1,.45,1),...[0,1,2].map(i=>ball(.022,patty,-.03+i*.03,.098,(i%2)*.03-.01)),ball(.012,leaf,.02,.115,0,1.6,.4,1)),
 maggi:()=>grp(bowl(.16,std(0x1c6b45,{roughness:.35})),cyl(.135,.12,.01,std(0xb8742a,{roughness:.2}),0,.075,0),noodles(0xf0cf72,.12,18,.078),egg(.02,.118,.0)),
 moms:()=>grp(plate(.19),rice(.06,-.04,.02,0),ball(.04,std(0xa86425),.07,.03,.03,1.3,.5,1),cuc(-.06,.1,2)),
 momf:()=>grp(plate(.23),rice(.095,-.05,.02,0),drum(.09,.05,.05,.7),ball(.04,std(0xa86425),.07,.035,-.08,1.4,.5,1),cuc(-.1,.13)),
 roti:()=>grp(plate(.19),bread(crumb,-.01,.035,0,.2),bread(std(0xa86a2c,{roughness:.45}),-.01,.052,0,.2),bread(crumb,.02,.068,.01,-.15)),
 rice:()=>grp(bowl(.11,std(0x23332a,{roughness:.4})),rice(.085,0,.065,0)),
 egg:()=>grp(plate(.14),(()=>{const e=egg(0,.03,0);e.scale.set(1.5,1.4,1.5);e.position.y=-.01;return e})()),
 sandwich:()=>{const g=grp(plate(.17));for(const [x,r] of [[-.035,0],[.04,.35]]){const s=new T.Shape();s.moveTo(-.075,0);s.lineTo(.075,0);s.lineTo(0,.12);s.closePath();for(const [z,d,m] of [[0,.016,crumb],[.018,.014,std(0xf4dc7a)],[.034,.016,crumb]]){const o=mesh(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),m,x,.022,z-.03);o.rotation.y=r;g.add(o)}}return g},
 onigiri:()=>{const s=new T.Shape();s.moveTo(-.06,0);s.quadraticCurveTo(-.085,0,-.07,.03);s.lineTo(-.02,.11);s.quadraticCurveTo(0,.135,.02,.11);s.lineTo(.07,.03);s.quadraticCurveTo(.085,0,.06,0);s.closePath();const o=mesh(new T.ExtrudeGeometry(s,{depth:.045,bevelEnabled:true,bevelSize:.008,bevelThickness:.01,bevelSegments:3}),riceM,0,.03,-.02);return grp(plate(.14),o,box(.06,.05,.07,std(0x10180f,{roughness:.5}),0,.05,.003,.005))},
 peanuts:()=>{const p=box(.13,.17,.045,std(0xc9932c,{roughness:.3,metalness:.35}),0,.095,0,.02);p.rotation.x=-.12;const w=box(.1,.05,.048,M.white,0,.1,.0025,.01);w.rotation.x=-.12;return grp(p,w,...Array.from({length:7},()=>ball(.012,std(0xb87435),(rnd()-.5)*.16,.012,.06+rnd()*.05,1.5,1,1)))},
 dl:()=>carton(0x2f6fc2),milo:()=>carton(0x12693a,0x2db06b),
 bun:()=>grp(plate(.14),ball(.075,bunM,0,.045,0,1.15,.6,.95)),
 banana:()=>{const c=new T.CatmullRomCurve3([V(-.11,.05,0),V(-.06,.022,.03),V(.02,.02,.04),V(.09,.045,.01)]),g=grp(mesh(new T.TubeGeometry(c,20,.021,8),std(0xf0c630,{roughness:.5})),ball(.017,std(0x5a4318),-.112,.052,0),ball(.013,std(0x5a4318),.094,.05,.008));return g},
 other:()=>grp(plate(.21),rice(.07,-.06,.02,-.02),ball(.045,sambal,.07,.035,-.04,1.2,.5,1),ball(.04,leaf,.03,.035,.08,1.5,.5,1),ball(.04,std(0xa86425),-.05,.035,.09,1.2,.6,1))});
const HOT=new Set(['oats','berlauk','lemak','maggi','spag','mac','momf','moms','rice','canai','other']);
PL.table=()=>{const s=scene(.075,2.2);s.background=C('#070d09');s.fog.color=C('#070d09');
 const fl=mesh(new T.PlaneGeometry(16,16),std(0x17201b,{roughness:.4}));fl.rotation.x=-Math.PI/2;s.add(fl);
 const wd=tex(512,512,(g,w,h)=>{g.fillStyle='#5b3d27';g.fillRect(0,0,w,h);for(let p=0;p<6;p++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,220,170'},${rnd()*.16})`;g.fillRect(0,p*86,w,86);g.fillStyle='rgba(20,10,4,.6)';g.fillRect(0,p*86,w,2);for(let i=0;i<30;i++){g.strokeStyle=`rgba(25,12,5,${.05+rnd()*.14})`;g.beginPath();const y=p*86+rnd()*86;g.moveTo(0,y);g.bezierCurveTo(150,y+rnd()*8-4,350,y+rnd()*8-4,w,y);g.stroke()}}});
 const top=cyl(1.02,1,.05,std(0xffffff,{map:wd,roughness:.42}),0,.755,0,64);s.add(top,cyl(.06,.06,.72,M.iron,0,.37,0),cyl(.36,.4,.03,M.iron,0,.015,0));
 const pv={value:0},rg=mesh(new T.TorusGeometry(1.045,.014,10,140),shader(`uniform float p;void main(){float on=smoothstep(p+.002,p-.002,u.x)*step(.001,p);vec3 c=mix(vec3(.05,.1,.075),vec3(.04,.62,.26)*1.35,on);float d=abs(u.x-p);c+=vec3(.2,.5,.3)*smoothstep(.012,0.,d)*step(.001,p)*step(p,.999);gl_FragColor=vec4(c,1.);}`,{p:pv}),0,.765,0,0);rg.rotation.x=-Math.PI/2;rg.rotation.z=Math.PI/2;rg.scale.y=-1;rg.material.side=T.DoubleSide;s.add(rg);const gl=new T.PointLight(0x4fd28f,0,3.2,1.6);gl.position.set(0,.5,1.1);s.add(gl);
 for(let i=0;i<4;i++){const a=i/4*TAU+.75,x=cos(a)*1.45,z=sin(a)*1.45;s.add(cyl(.19,.17,.05,std(0x1d6b46,{roughness:.45}),x,.46,z),cyl(.025,.03,.44,M.iron,x,.22,z),cyl(.15,.17,.02,M.iron,x,.01,z))}
 // stall behind, lamps above
 s.add(box(4.6,1,.5,std(0x15251d),0,.5,-3.2),box(4.7,.05,.6,M.steel,0,1.02,-3.2),box(4.4,.05,.05,glow('#ffd9a0',1.8),0,2.3,-3.3),box(4.8,.5,.06,std(0x18402c),0,2.65,-3.25));for(let i=0;i<7;i++)s.add(lathe([[0,0],[.12,0],[.15,.16],[.14,.2],[0,.2]],M.steel,-1.7+i*.56,1.05,-3.15));
 for(const [x,y,z] of [[-1.25,2.35,-.9],[0,2.5,-1.3],[1.25,2.35,-.9]]){s.add(bar(V(x,y,z),V(x,4,z),.006,M.dark),ball(.06,glow('#ffdfae',3),x,y-.03,z),mesh(new T.ConeGeometry(.2,.16,24,1,true),std(0x1f7a4d,{side:T.DoubleSide,roughness:.4,metalness:.4}),x,y+.05,z));const l=new T.PointLight(0xffd7a0,3.2,5,1.7);l.position.set(x,y-.15,z);s.add(l)}
 const warm=new T.PointLight(0xffe2b8,5,4,1.6);warm.position.set(.2,2.1,.6);s.add(warm);
 const empty=grp(plate(.23),(()=>{const k=grp(box(.02,.006,.2,M.steel,0,.006,.02,.004),ball(.022,M.steel,0,.008,-.1,.8,.2,1.25));k.position.x=.32;return k})(),(()=>{const k=grp(box(.016,.006,.17,M.steel,0,.006,.03,.004),...[-1,0,1].map(i=>box(.006,.005,.09,M.steel,i*.012,.006,-.09,.002)));k.position.x=-.32;return k})());empty.position.y=.78;empty.scale.setScalar(1.4);s.add(empty);
 let cur=new Map(),pz=0;const spot=(i,n)=>{if(n<=1)return [0,.12,1.25];if(n<=6){const a=i/n*TAU+Math.PI/2;return [cos(a)*(n<3?.36:.54),sin(a)*(n<3?.05:.5)+.03,n<4?1.15:1]}if(!i)return [0,0,.86];const k=n-1,a=i/k*TAU+.4;return [cos(a)*.66,sin(a)*.66,k>8?.68:.86]};
 return {s,cam:[V(0,2.15,2.5),V(0,.86,-.1)],low:[V(0,2.0,2.35),V(0,.7,-.05)],poke(){cur.forEach(q=>{q.h=.16+rnd()*.2;q.v=0});pz=1},
  tick(dt,st){const ids=(st.foods||[]).slice(0,13),keys=new Set(ids);for(const [k,q] of cur)if(!keys.has(k)){q.out=1}ids.forEach((k,i)=>{let q=cur.get(k);if(!q||q.out){if(q)s.remove(q.g);const id=k.split('#')[0],g=(F[id]||F.other)();if(HOT.has(F[id]?id:'other')){const w=steam(.2,.42,.3);w.position.y=.3;g.add(w)}s.add(g);q={g,h:still?0:.7,v:0,r:rnd()*.6-.3,x:null};cur.set(k,q)}q.i=i});
   const n=ids.length;empty.visible=!n;for(const [k,q] of cur){if(q.out){q.s=(q.s??1)-dt*5;if(q.s<=0){s.remove(q.g);cur.delete(k)}else q.g.scale.setScalar(q.s*(q.k||1)*1.42);continue}const [x,z,c]=spot(q.i,n);if(q.x==null){q.x=x;q.z=z;q.k=c}const e=1-Math.exp(-dt*7);q.x=lerp(q.x,x,e);q.z=lerp(q.z,z,e);q.k=lerp(q.k,c,e);if(q.h>0||q.v){q.v-=9*dt;q.h+=q.v*dt;if(q.h<0){q.h=0;q.v=q.v<-.7?-q.v*.32:0}}q.g.position.set(q.x,.781+q.h,q.z);q.g.scale.setScalar(q.k*1.42);q.g.rotation.y=q.r}
   pv.value=lerp(pv.value,Math.min(1,st.k||0),1-Math.exp(-dt*2.6));gl.intensity=pv.value*3.4;rg.visible=!st.sick}}};

/* ---------- bedroom ---------- */
PL.bed=()=>{const s=scene(.05,.55),rain={value:1};s.userData.key.color.set(0xa9d8c4);s.userData.rim.intensity=.7;s.background=C('#060c0a');s.fog.color=C('#060c0a');
 const fl=mesh(new T.PlaneGeometry(12,12),std(0x33241a,{roughness:.5}));fl.rotation.x=-Math.PI/2;s.add(fl);const wall=mesh(new T.PlaneGeometry(12,5),std(0x1a3327,{roughness:.9}),0,2.5,-1.75);s.add(wall);const rug=cyl(1.15,1.15,.02,std(0x2a5a42,{roughness:1}),.5,.01,1.25,48);s.add(rug);
 const win=mesh(new T.PlaneGeometry(1.5,1.35),shader(`uniform float rain;void main(){vec2 p=u;vec3 c=mix(vec3(.02,.075,.075),vec3(.03,.16,.13),p.y);float ho=step(p.y,.2+.16*floor(vn(vec2(floor(p.x*9.),3.))*4.)/3.);vec2 g=fract(vec2(p.x*36.,p.y*26.));float li=step(.72,h2(floor(vec2(p.x*36.,p.y*26.))))*step(.3,g.x)*step(.35,g.y);c=mix(c,vec3(.01,.03,.027)+vec3(.9,.75,.4)*li*.5,ho);float mo=smoothstep(.075,.07,length((p-vec2(.74,.77))*vec2(1.1,1.)));c+=vec3(.75,.95,.85)*mo*(1.-rain)*.9;
  float r=0.;for(int i=0;i<3;i++){float f=float(i);vec2 q=vec2(p.x*(26.+f*15.)+p.y*2.,p.y*(2.2+f)+t*(2.6+f*.9));float id=h2(floor(q)+f*7.);vec2 z=fract(q);r+=step(.72,id)*smoothstep(.12,.0,abs(z.x-.5))*smoothstep(.0,.5,z.y)*smoothstep(1.,.5,z.y)*(.5-f*.12);}c+=vec3(.55,.85,.75)*r*rain*.6;
  vec2 d=vec2(p.x*13.,p.y*11.+t*.12*step(.6,h2(vec2(floor(p.x*13.),1.))));float dr=h2(floor(d));c+=vec3(.5,.8,.7)*smoothstep(.16,.05,length(fract(d)-.5))*step(.7,dr)*rain*.35;gl_FragColor=vec4(c,1.);}`,{rain}),.95,1.85,-1.72,0);s.add(win);
 for(const [w,h,x,y] of [[1.62,.06,.95,2.55],[1.62,.08,.95,1.15],[.06,1.4,.17,1.85],[.06,1.4,1.73,1.85],[.035,1.36,.95,1.85]])s.add(box(w,h,.08,M.white,x,y,-1.7));const cur=std(0x1f6a48,{roughness:.95,side:T.DoubleSide});for(const sx of [0,1]){const g=new T.PlaneGeometry(.5,1.9,24,1);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,sin(p.getX(i)*42)*.035);g.computeVertexNormals();s.add(mesh(g,cur,sx?1.98:-.08,1.72,-1.62))}
 const wl=new T.PointLight(0x8fe0c0,2.4,5,1.5);wl.position.set(.95,1.8,-1.2);s.add(wl);
 // bed lies along x, head on the left
 s.add(box(2.15,.24,1.35,M.wood,.1,.2,-.4,.04),box(2.08,.22,1.28,std(0xdfe8e1,{roughness:.9}),.12,.42,-.4,.09),box(.09,.95,1.42,M.wood,-1.02,.52,-.4,.04));for(const [x,z] of [[-.9,.2],[1.1,.2],[-.9,-1],[1.1,-1]])s.add(box(.08,.12,.08,M.wood,x,.05,z));
 const pil=mesh(new T.SphereGeometry(.3,26,18),std(0xf3f7f3,{roughness:.95}),-.72,.6,-.4);pil.scale.set(.72,.32,1.25);s.add(pil);
 const hd=new T.Group();hd.add(ball(.108,skin,0,0,0,1.16,.92,.84),ball(.113,hair,-.045,-.005,0,.9,1,.93),ball(.02,skin,-.0,0,.095,1.2,1,.5),ball(.02,skin,0,0,-.095,1.2,1,.5));hd.add(ball(.018,skin,.02,.103,0,1.2,.9,.8));for(const z of [-.038,.038]){const e=mesh(new T.TorusGeometry(.014,.0032,5,12,Math.PI),hair,-.012,.0995,z,0);e.rotation.set(Math.PI/2,0,Math.PI/2);hd.add(e)}hd.position.set(-.66,.72,-.4);s.add(hd,(()=>{const n=mesh(new T.CylinderGeometry(.052,.055,.16,14),skin,-.51,.69,-.4);n.rotation.z=Math.PI/2+.12;return n})());
 const cloth=mesh(rbox(.085,.022,.15,.02),std(0x8fe3b8,{roughness:.9}),-.715,.822,-.4);s.add(cloth);
 const g=new T.PlaneGeometry(1.62,1.62,64,48);g.rotateX(-Math.PI/2);const p=g.attributes.position,b0=[];for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),az=Math.abs(z),e=ease(cl((az-.62)/.12)),bx=(x+.81)/1.62;const w=lerp(.2,.13,bx),h=(.17*Math.exp(-Math.pow(z/w,2)*.8))*(bx<.1?.85:1)*lerp(1,.62,cl((bx-.45)*2))+.09*Math.exp(-(Math.pow((bx-.93)/.05,2)+Math.pow(z/.12,2)));const wr=.012*sin(x*17+z*9)*sin(z*13-x*5)+.008*sin(x*31-z*22);b0.push([h+wr,e,bx]);p.setXYZ(i,x+.36,.555+h+wr-e*.36*(.8+.2*sin(x*9)),z*(1-e*.03)-.4)}g.computeVertexNormals();const bl=mesh(g,std(0x1f7a4f,{roughness:.92,side:T.DoubleSide}));s.add(bl);const fold=mesh(new T.CapsuleGeometry(.045,1.12,6,14),std(0xdff0e6,{roughness:.95}),-.44,.6,-.4);fold.rotation.x=Math.PI/2;s.add(fold);const fo2=mesh(new T.SphereGeometry(.24,24,14),std(0xdff0e6,{roughness:.95}),-.43,.575,-.4);fo2.scale.set(.24,.72,.95);s.add(fo2);
 // side table, lamp, mug
 s.add(box(.5,.05,.44,M.wood,-1.42,.6,.16),box(.42,.5,.36,M.wood,-1.42,.32,.16));s.add(cyl(.07,.09,.03,M.dark,-1.52,.64,.06),cyl(.012,.012,.26,M.steel,-1.52,.78,.06),mesh(new T.CylinderGeometry(.09,.15,.18,28,1,true),new T.MeshBasicMaterial({color:C('#ffca85').multiplyScalar(1.5),side:T.DoubleSide}),-1.52,.98,.06,0));const lamp=new T.PointLight(0xffb866,5.5,4.5,1.5);lamp.position.set(-1.45,1.1,.2);lamp.castShadow=false;s.add(lamp);
 const mug=grp(lathe([[0,0],[.045,0],[.05,.1],[.045,.1],[.04,.012],[0,.01]],std(0x2db06b,{roughness:.35})),cyl(.044,.044,.004,std(0x7a4a22,{roughness:.2}),0,.088,0),(()=>{const h=mesh(new T.TorusGeometry(.03,.008,8,18),std(0x2db06b,{roughness:.35}),.058,.052,0);return h})());mug.position.set(-1.3,.626,.27);const sm=steam(.2,.4,.5);sm.position.y=.29;mug.add(sm);s.add(mug);const glass=grp(cyl(.036,.03,.11,new T.MeshStandardMaterial({color:0xcff5e2,transparent:true,opacity:.32,roughness:.05}),0,.055,0),cyl(.032,.028,.075,new T.MeshStandardMaterial({color:0x9fe8cc,transparent:true,opacity:.45,roughness:.05}),0,.04,0));glass.position.set(-1.45,.626,.31);s.add(glass);
 let br=1;return {s,cam:[V(.55,2.0,3.9),V(-.1,1.0,-.4)],low:[V(.5,1.9,3.6),V(-.15,.82,-.35)],poke(){br=2.4},
  tick(dt,st){rain.value=lerp(rain.value,st.sick?1:0,1-Math.exp(-dt*2));cloth.visible=!!st.sick;br=lerp(br,1,1-Math.exp(-dt*.6));const k=sin(t.value*1.25)*.5+.5;bl.scale.y=1+k*.022*br;bl.position.y=-.012*k*br;hd.rotation.z=.02*k*br;lamp.intensity=5.3+sin(t.value*7)*.05}}};

/* ---------- stairs to the goal ---------- */
PL.stairs=()=>{const s=scene(.05),f=figure(),j=J(),N=8,DX=.44,DY=.2,R0=[];
 const fl=mesh(new T.PlaneGeometry(22,22),std(0x0f1914,{roughness:.35}));fl.rotation.x=-Math.PI/2;s.add(fl);let lab=new T.Group(),key='';s.add(lab);
 for(let i=0;i<=N;i++){const h=.12+i*DY,w=i===N?1.5:DX,x=i*DX+(i===N?(1.5-DX)/2:0);s.add(box(w-.006,h,1.5,std(i===N?0x1d5b3e:0x24382d,{roughness:.5}),x,h/2,0,.02));const m=new T.MeshBasicMaterial({color:0x22332a});s.add(mesh(new T.BoxGeometry(w-.05,.016,.012),m,x,h-.035,.756,0));const e=mesh(new T.BoxGeometry(.012,.016,1.42),m,i*DX-DX/2-.004,h-.02,0,0);s.add(e);R0.push(m)}
 const rx=N*DX+.62,ry=.12+N*DY,ring=mesh(new T.TorusGeometry(.86,.03,14,90),glow(),rx+.42,ry+1.0,0,0);ring.rotation.y=Math.PI/2;s.add(ring);const l=new T.PointLight(0x4fd28f,9,5,1.5);l.position.set(rx-.1,ry+1.1,.3);s.add(l);
 for(let i=0;i<26;i++){const a=rnd()*TAU;s.add(ball(.008+rnd()*.012,glow(GREEN,.5+rnd()),rnd()*7-1.5,.4+rnd()*3.6,-1.3-rnd()*3))}
 s.add(f.g);let u=0,hop=0,hold=0;return {s,cam:[V(-.9,2.7,6.9),V(2.0,1.5,0)],low:[V(-.9,2.6,6.8),V(2,1.35,0)],poke(){hop=1},
  tick(dt,st){const P=cl(st.pct||0)*N,k=[st.w0,st.w1].join();if(k!==key){key=k;lab.traverse(o=>{o.material?.map?.dispose()});lab.clear();if(st.w0!=null)for(let i=0;i<=N;i+=2){const q=label((st.w0+(st.w1-st.w0)*i/N).toFixed(1),.36,i===N?'#8ff0bd':'#cfdcd4');q.position.set(i*DX+(i===N?.53:0),Math.max(.055,.12+i*DY-.14),.765);lab.add(q)}}
   if(still)u=P;hold+=dt;if(hold>.5)u+=cl(P-u,-dt*1.5,dt*1.5);const mv=Math.abs(P-u)>.03,i=Math.min(N,Math.floor(u+1e-4)),fr=u-i;hop*=Math.exp(-dt*3.5);const sx=mv?u*DX:i*DX,y=.12+(mv?u:i)*DY+Math.abs(sin(hop*Math.PI))*.16;
   stand(j,sx,y,t.value);if(mv)for(const [q,o] of [['L',0],['R',1]]){let g=((u+o)/2%1+1)%1,x,yy;const b=Math.floor((u+o)/2)*2-o;if(g<.5){const e=ease(g*2);x=lerp(b-1,b+1,e);yy=lerp(b-1,b+1,e)+sin(e*Math.PI)*.45}else{x=yy=b+1}const ay=.12+Math.max(0,yy)*DY+.065;j['an'+q].set(x*DX+.02,ay,j['an'+q].z);j['kn'+q].set((j.P.x+j['an'+q].x)/2+.16,(j.P.y+ay)/2+.03,j['kn'+q].z);const a=sin(u*Math.PI+o*Math.PI)*.2;j['wr'+q].x-=a;j['el'+q].x-=a*.4}
   else if(hop>.05){for(const q of ['L','R']){j['wr'+q].set(j.S.x+.05,y+1.75,j['wr'+q].z*1.3);j['el'+q].set(j.S.x+.04,y+1.5,j['el'+q].z*1.25)}}
   f.set(j);R0.forEach((m,n)=>m.color.set(n<=u+.02?'#ffffff':'#22332a').multiply(n<=u+.02?C('#22c47a').multiplyScalar(1.2):C('#fff')));ring.material.color.set('#22c47a').multiplyScalar(1.15+.2*sin(t.value*1.4))}}};

/* ---------- director ---------- */
const P={};let st={place:'gym'},now=null,cut=0,yaw=0,pit=0,vy=0,drag=null,W0=0,H0=0,pr=Math.min(devicePixelRatio||1,2),on=true,last=performance.now(),slow=0,zoom=1,off=0,dirty=4;
const veil=document.getElementById('veil'),get=n=>P[n]||(P[n]=PL[n]());
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;W0=w;H0=h;R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<1.05?2*Math.atan(Math.tan(.314)*1.05/(w/h))*180/Math.PI:36;cam.updateProjectionMatrix();dirty=4}
const rz=new ResizeObserver(()=>{size();if(W0&&now)frame(0)});rz.observe(cv);
function sync(n){const p=st.place;st={...st,...n};dirty=4;if(!now){now=get(st.place);return}if(st.place!==p){clearTimeout(cut);const go=()=>{now=get(st.place);yaw=pit=vy=0;zoom=still?1:1.16;frame(0);veil.style.transitionDuration='.4s';veil.style.opacity=0};if(still)return go();veil.style.transitionDuration='.12s';veil.style.opacity=1;cut=setTimeout(go,130)}}
const sv=V();
function frame(dt){if(!now||!W0)return;t.value+=still?0:dt;now.tick(dt,st);if(!drag){yaw+=vy*dt;vy*=Math.exp(-dt*3);yaw*=Math.exp(-dt*.12);pit*=Math.exp(-dt*.12)}zoom=lerp(zoom,1,1-Math.exp(-dt*2.2));
 const [p,l]=H0<W0*.98?now.low:now.cam;sv.subVectors(p,l).multiplyScalar(zoom);const r=Math.hypot(sv.x,sv.z),a=Math.atan2(sv.x,sv.z)+yaw+(still?0:sin(t.value*.22)*.07),e=cl(Math.atan2(sv.y,r)+pit,.04,1.25),d=sv.length();cam.position.set(l.x+sin(a)*cos(e)*d,l.y+sin(e)*d,l.z+cos(a)*cos(e)*d);cam.lookAt(l);
 now.s.traverseVisible(o=>{if(o.userData.bill){o.getWorldPosition(sv);o.quaternion.copy(o.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(cam.quaternion)}});R.render(now.s,cam)}
function loop(n){requestAnimationFrame(loop);const ms=n-last;if(document.hidden||!on){last=n;return}if(still){if(dirty-->0||drag)frame(.4);last=n;return}if(ms<15)return;last=n;frame(Math.min(.05,ms/1000));slow=slow*.96+(ms>25?.04:0);if(slow>.6&&pr>.8){pr=Math.max(.8,pr*.82);slow=0;size()}}
// drag to look around, tap to make something happen
const pad=document.getElementById('stage');let dx=0;
addEventListener('pointerdown',e=>{if(!e.target.closest('[data-scene]')||e.target.closest('button'))return;drag={x:e.clientX,y:e.clientY,t:e.timeStamp};dx=0});
addEventListener('pointermove',e=>{if(!drag)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;dx+=Math.abs(x)+Math.abs(y);yaw=cl(yaw-x*.006,-1.15,1.15);pit=cl(pit+(e.pointerType==='mouse'?y*.004:0),-.5,.6);vy=-x*.12;drag.x=e.clientX;drag.y=e.clientY});
const end=e=>{if(drag&&e.type==='pointerup'&&dx<8)now?.poke();drag=null};addEventListener('pointerup',end);addEventListener('pointercancel',end);
window.World={sync,poke:()=>now?.poke(),view:o=>{on=o},test(o,n=30,d=1/30){on=false;st={...st,...o};now=get(st.place);yaw=o.yaw||0;pit=0;zoom=1;for(let i=0;i<n;i++){t.value+=d;now.tick(d,st)}size();yaw=o.yaw||0;frame(0)}};
size();if(!/still/.test(location.hash))requestAnimationFrame(loop);
window.dispatchEvent(new Event('world'));
