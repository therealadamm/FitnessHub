// The live world behind FitnessHub: an outdoor sea with nine landfalls, and the great hall in Ithaca.
// Everything here is modelled in code. No film footage, stills or props are copied.
import * as T from './vendor/three.module.min.js';

const V=(x,y,z)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv=document.getElementById('world');
const R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1;
const cam=new T.PerspectiveCamera(42,.8,.1,2500);

/* ---------- noise ---------- */
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
 return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
const fbm=(x,y,o=5)=>{let a=.5,s=0;for(let i=0;i<o;i++){s+=a*vn(x,y);x=x*2.03+17;y=y*2.03+9;a*=.5}return s};
const ridge=(x,y,o=5)=>{let a=.5,s=0;for(let i=0;i<o;i++){s+=a*(1-Math.abs(vn(x,y)*2-1));x=x*2.1+3;y=y*2.1+7;a*=.5}return s};
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};

/* ---------- textures drawn once ---------- */
function tex(w,h,f,rx=1,ry=1,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;if(srgb)t.colorSpace=T.SRGBColorSpace;return t}
function speck(g,w,h,n,a){for(let i=0;i<n;i++){g.fillStyle=rnd()<.5?`rgba(0,0,0,${rnd()*a})`:`rgba(255,240,215,${rnd()*a*.7})`;const s=1+rnd()*2.5;g.fillRect(rnd()*w,rnd()*h,s,s)}}
const woodT=(rx,ry,base='#6d5238')=>tex(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
 for(let p=0;p<8;p++){const y=p*32;g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,225,180'},${rnd()*.2})`;g.fillRect(0,y,w,32);
  for(let k=0;k<22;k++){g.strokeStyle=`rgba(20,10,4,${.08+rnd()*.22})`;g.lineWidth=.6+rnd();g.beginPath();const yy=y+rnd()*32;g.moveTo(0,yy);g.bezierCurveTo(80,yy+rnd()*5-2,170,yy+rnd()*5-2,w,yy);g.stroke()}
  g.fillStyle='rgba(8,4,2,.85)';g.fillRect(0,y,w,2.5);for(let k=0;k<4;k++){g.fillStyle='rgba(12,8,5,.8)';g.fillRect(20+k*64,y+8,3,3)}}
 speck(g,w,h,900,.18)},rx,ry);
const stoneT=(rx,ry,base='#7a7065',rows=6)=>tex(512,512,(g,w,h)=>{g.fillStyle='#2c2620';g.fillRect(0,0,w,h);const rh=h/rows;
 for(let r=0;r<rows;r++){let x=-(r%2)*40-rnd()*30;while(x<w){const bw=70+rnd()*90;g.fillStyle=base;g.fillRect(x+2,r*rh+2,bw-4,rh-4);g.fillStyle=`rgba(${rnd()<.55?'0,0,0':'255,235,205'},${rnd()*.13})`;g.fillRect(x+2,r*rh+2,bw-4,rh-4);for(let k=0;k<5;k++){g.fillStyle=`rgba(${rnd()<.6?'0,0,0':'255,235,205'},.05)`;g.beginPath();g.ellipse(x+rnd()*bw,(r+rnd())*rh,10+rnd()*34,6+rnd()*18,rnd()*3,0,7);g.fill()}x+=bw}}
 speck(g,w,h,9000,.22)},rx,ry);
const roughT=(rx,ry)=>tex(256,256,(g,w,h)=>{const d=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=(fbm(x/18,y/18,5)*.7+rnd()*.3)*255,i=(y*w+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)},rx,ry,false);
const sailT=tex(512,512,(g,w,h)=>{g.fillStyle='#cdbb9b';g.fillRect(0,0,w,h);
 for(let i=0;i<8;i++){g.fillStyle=`rgba(90,62,34,${rnd()*.16})`;g.fillRect(i*64,0,64,h);g.fillStyle='rgba(60,42,24,.5)';g.fillRect(i*64,0,1.6,h)}
 for(let i=0;i<5;i++){g.fillStyle='rgba(60,42,24,.32)';g.fillRect(0,i*102+30,w,2)}
 for(let i=0;i<46;i++){const x=rnd()*w,y=rnd()*h,r=20+rnd()*90,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(70,46,24,${.05+rnd()*.13})`);q.addColorStop(1,'rgba(70,46,24,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
 for(let i=0;i<4200;i++){g.fillStyle=`rgba(50,35,20,${rnd()*.09})`;g.fillRect(rnd()*w,rnd()*h,rnd()*9,1)}});
const std=(o)=>new T.MeshStandardMaterial({roughness:.9,metalness:0,...o});
const wood=std({map:woodT(1,1)}),woodD=std({map:woodT(1,1,'#3f2e20')}),cloth=std({color:0x17130f}),skin=std({color:0x3a2a1f}),rope=std({color:0x4a3a28});
const grit=roughT(14,14);

function cyl(a,b,r,m,r2=r,n=6){const d=b.clone().sub(a),g=new T.CylinderGeometry(r2,r,d.length(),n);const o=new T.Mesh(g,m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
const box=(w,h,d,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);return o};

/* ================= OUTDOORS ================= */
const out=new T.Scene();out.fog=new T.FogExp2(0x888888,.004);
const sun=new T.DirectionalLight(0xffffff,3),hemi=new T.HemisphereLight(0xffffff,0x222222,1);const bounce=new T.DirectionalLight(0xffffff,1);bounce.position.set(-60,45,80);out.add(sun,sun.target,hemi,bounce);
const C=h=>new T.Color(h);
const LIGHT={
 dawn:{az:-.32,el:.085,sun:'#ffcf9c',si:5,zen:'#3f5161',hor:'#b4a290',deep:'#0c2027',fog:.0042,cl:.55},
 day:{az:.6,el:.62,sun:'#fff0dc',si:3.4,zen:'#526a7c',hor:'#b3bcbf',deep:'#0c2b36',fog:.0034,cl:.62},
 dusk:{az:.22,el:.06,sun:'#ffb070',si:5.2,zen:'#26333f',hor:'#857a70',deep:'#08161b',fog:.0044,cl:.6},
 night:{az:-.25,el:.3,sun:'#a9c0d8',si:1.1,zen:'#060a10',hor:'#1b2732',deep:'#03080b',fog:.006,cl:.5},
 ash:{az:.1,el:.1,sun:'#d8dcdc',si:1.7,zen:'#33383b',hor:'#8b9090',deep:'#0a0f11',fog:.0068,cl:.8},
 mist:{az:-.5,el:.25,sun:'#dfe3d8',si:1.7,zen:'#4b5856',hor:'#97a19a',deep:'#0c1e1e',fog:.0085,cl:.75}
};
const U={t:{value:0},trav:{value:0},sunD:{value:V(0,.1,-1)},sunC:{value:C('#fff')},zen:{value:C('#444')},hor:{value:C('#888')},deep:{value:C('#012')},fogK:{value:.004},cl:{value:.6},wake:{value:1},swell:{value:1},shipY:{value:0}};
const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}`;
const SKY=`uniform vec3 sunD,sunC,zen,hor;uniform float cl,t;
vec3 sky(vec3 d,float hq){float y=max(d.y,0.);vec3 c=mix(hor,zen,pow(y,.42));float s=max(dot(d,sunD),0.);
 c+=sunC*(pow(s,6.)*.035+pow(s,48.)*.10);
 if(hq>.5){vec2 q=d.xz/(d.y+.13)*vec2(.55,1.1);float n=fb(q+vec2(t*.006,t*.003)),m=fb(q*2.3+n*1.7-t*.004);
  float k=smoothstep(.36,.78,n*.62+m*.45)*cl*smoothstep(0.,.16,d.y);vec3 dark=mix(zen*.62,hor*.55,.45);vec3 lit=hor*1.05+sunC*pow(s,3.)*.16;
  c=mix(c,mix(lit,dark,smoothstep(.35,.85,m)),k);
  c+=sunC*smoothstep(.99982,.99993,s)*1.6*(1.-k*.8);}
 return c;}`;
const W=[[.10,1,.62],[.17,-.35,.36],[.27,.6,.2],[.41,-.9,.11],[.66,.2,.065],[1.05,1.25,.034]]; // k, heading, amp
const WG=`uniform float t,trav,swell;const int NW=6;
vec4 wv(vec2 p){float h=0.;vec2 g=vec2(0);float cr=0.;p.y-=trav;
${W.map(([k,a,A])=>`{vec2 d=vec2(${Math.sin(a).toFixed(4)},${Math.cos(a).toFixed(4)});float f=dot(p,d)*${k.toFixed(3)}+t*${Math.sqrt(9.8*k).toFixed(3)}*.62+vn(p*${(k*.35).toFixed(3)})*2.;float s=sin(f),e=exp(s-1.);h+=${A.toFixed(3)}*(e*2.-.9);g+=d*${(k*A*2).toFixed(4)}*e*cos(f);cr+=e*${A.toFixed(3)};}`).join('\n')}
 return vec4(h*swell,g*swell,cr);}`;
function waveY(x,z){z-=U.trav.value;let h=0;for(const [k,a,A] of W){const f=(x*Math.sin(a)+z*Math.cos(a))*k+U.t.value*Math.sqrt(9.8*k)*.62+1;h+=A*(Math.exp(Math.sin(f)-1)*2-.9)}return h*U.swell.value*.8}
const dome=new T.Mesh(new T.SphereGeometry(1800,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 d;${SKY.replace('uniform vec3','uniform vec3')}${NOISE.replace(/^/,'')}`.replace(/(varying vec3 d;)([\s\S]*?)(\nfloat h21[\s\S]*)$/,'$1$3$2')+`void main(){gl_FragColor=vec4(sky(normalize(d),1.),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));out.add(dome);
{ // polar grid: fine near the camera, coarse at the horizon
 const NR=170,NA=200,pos=new Float32Array((NR+1)*(NA+1)*3),idx=[];
 for(let i=0,o=0;i<=NR;i++){const r=.4*Math.pow(1500/.4,i/NR);for(let j=0;j<=NA;j++){const a=j/NA*TAU;pos[o++]=Math.cos(a)*r;pos[o++]=0;pos[o++]=Math.sin(a)*r;if(i<NR&&j<NA){const q=i*(NA+1)+j;idx.push(q,q+1,q+NA+1,q+1,q+NA+2,q+NA+1)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(idx);
 const sea=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
 vertexShader:NOISE+WG+`varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);float r=length(position.xz);p.y+=wv(p.xz).x*(1.-smoothstep(160.,420.,r));w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:NOISE+WG+SKY.replace(',t;',';').replace('uniform float cl;','uniform float cl;')+`uniform vec3 deep;uniform float fogK,wake;varying vec3 w;
 void main(){vec3 v=cameraPosition-w;float D=length(v);v/=D;vec4 a=wv(w.xz);vec2 q=w.xz-vec2(0,trav);float far=1.-smoothstep(20.,260.,D);
  vec2 e=vec2(.09,0);vec2 q1=q*.9+t*vec2(.35,.5),q2=q*2.7-t*vec2(.6,-.35);
  float n0=fb(q1)+.42*fb(q2);vec2 mg=vec2(fb(q1+e.xy)+.42*fb(q2+e.xy*3.)-n0,fb(q1+e.yx)+.42*fb(q2+e.yx*3.)-n0)/e.x;
  vec3 n=normalize(vec3(-a.y-mg.x*.30*(.25+.75*far),1.,-a.z-mg.y*.30*(.25+.75*far)));
  float nv=max(dot(n,v),0.03);float F=.02+.98*pow(1.-nv,5.);F*=mix(.62,1.,far);
  vec3 r=reflect(-v,n);r.y=abs(r.y)+.02;vec3 R0=sky(normalize(r),0.);
  float s=max(dot(normalize(r),sunD),0.);
  vec3 c=deep*(.45+.55*max(n.y,0.));
  c+=mix(deep*3.2,vec3(.06,.17,.16),.5)*smoothstep(.1,1.2,a.x+.25)*pow(max(dot(-v,sunD)*.5+.5,0.),2.)*.75;
  c=mix(c,R0,F);
  c+=sunC*(pow(s,380.)*2.4+pow(s,60.)*.16)*step(0.,sunD.y);
  float fo=smoothstep(.86,1.2,a.w*.75+(n0-.7)*.85)*smoothstep(.45,.75,fb(q*2.1+n0));
  float wz=w.z-9.;float wk=wake*smoothstep(0.,3.,wz)*exp(-max(wz,0.)*.07)*.8*smoothstep(1.,.0,abs(abs(w.x)-(.6+wz*.16))/(1.1+wz*.05));
  float bow=wake*smoothstep(2.6,1.2,length(vec2(abs(w.x)-.9-max(w.z+11.,0.)*.12,max(-w.z-12.,0.)+max(w.z-10.,0.))))*.8;
  fo=max(fo,(wk+bow)*smoothstep(.36,.72,fb(q*1.7+vec2(0,t*.2))+.12));
  vec3 fc=(hor*.75+sunC*.05)*(.6+.4*n.y);c=mix(c,fc,clamp(fo,0.,1.)*.8*far);
  vec3 fd=normalize(vec3(-v.x,.015,-v.z));c=mix(c,sky(fd,0.),1.-exp(-pow(D*fogK*.72,1.35)));
  gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));sea.frustumCulled=false;out.add(sea);U.sea={value:null};out.userData.sea=sea}

/* ---------- the ship: an open Bronze Age galley ---------- */
const ship=new T.Group(),oars=[],crew=[];out.add(ship);let sail,sailBase,flag;
{
 const L=12.5,NS=44,NU=12,p=[],uv=[],ix=[];
 const hb=s=>2.15*Math.pow(1-Math.pow(Math.abs(s),2.7),.75),ke=s=>-.75+2.3*Math.pow(Math.abs(s),5),gu=s=>1.05+1.75*Math.pow(Math.abs(s),3.2);
 for(let i=0;i<=NS;i++){const s=i/NS*2-1;for(let j=-NU;j<=NU;j++){const u=Math.abs(j)/NU,x=Math.sign(j)*hb(s)*Math.pow(Math.sin(u*Math.PI/2),.72),y=ke(s)+(gu(s)-ke(s))*Math.pow(u,1.7);p.push(x,y,s*L);uv.push(i/5,u*1.15);
  if(i<NS&&j<NU){const q=i*(2*NU+1)+j+NU,w=2*NU+1;ix.push(q,q+w,q+1,q+1,q+w,q+w+1)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 ship.add(new T.Mesh(g,std({map:woodT(1,1,'#4a3524'),side:T.DoubleSide,roughness:.7})));
 for(const sd of [-1,1]){const c=[];for(let i=0;i<=30;i++){const s=(i/30*2-1)*.985;c.push(V(sd*hb(s),gu(s)+.03,s*L))}ship.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(c),50,.1,6),woodD))}
 const post=(z,k)=>{const c=new T.CatmullRomCurve3([V(0,1.4,z*L*.93),V(0,2.7,z*L),V(0,4.1,z*(L+.55)),V(0,5.2,z*(L+.2)),V(0,5.55*k,z*(L-.65)),V(0,5.1*k,z*(L-1.05))]);ship.add(new T.Mesh(new T.TubeGeometry(c,24,.17,7),woodD))};post(-1,1);post(1,1.04);
 ship.add(box(3.4,.08,17,woodD,0,.1,0));for(let i=0;i<9;i++)ship.add(box(3.5,.1,.35,wood,0,.62,-7+i*1.7));
 const cap=new T.CapsuleGeometry(.24,.5,3,7),hd=new T.SphereGeometry(.15,8,7);
 for(let i=0;i<8;i++)for(const sd of [-1,1]){const z=-6.4+i*1.7,o=new T.Group();o.position.set(sd*1.95,1.18,z);const a=cyl(V(-sd*1.1,.1,0),V(sd*4.1,-1.35,0),.05,woodD,.045);o.add(a,(()=>{const b=box(.7,.05,.24,wood,sd*3.95,-1.3,0);b.rotation.z=-sd*.34;return b})());o.userData={sd};ship.add(o);oars.push(o);
  const m=new T.Group(),b=new T.Mesh(cap,rnd()<.5?cloth:std({color:rnd()<.5?0x2b2119:0x241f1c})),h=new T.Mesh(hd,skin);h.position.y=.56;m.add(b,h);m.position.set(sd*.95,1.05,z+.55);ship.add(m);crew.push(m)}
 // helmsman and lookout
 for(const [x,y,z] of [[.35,1.75,9.6],[0,2.2,-9.9]]){const m=new T.Group(),b=new T.Mesh(new T.CylinderGeometry(.17,.36,1.35,8),cloth),h=new T.Mesh(hd,skin);h.position.y=.86;m.add(b,h);m.position.set(x,y,z);ship.add(m)}
 ship.add(cyl(V(1.3,2.6,9.5),V(2.4,-.9,10.8),.07,woodD));
 ship.add(cyl(V(0,0,-.6),V(0,10.4,-.6),.17,woodD,.1,8),cyl(V(-4.7,9.3,-.85),V(4.7,9.3,-.85),.11,woodD,.11,7));
 for(const [a,b] of [[V(0,10.2,-.6),V(0,3.4,-12.4)],[V(0,10.2,-.6),V(0,3.5,12.2)],[V(0,9.9,-.6),V(2.05,1.2,1.8)],[V(0,9.9,-.6),V(-2.05,1.2,1.8)],[V(4.6,9.3,-.85),V(1.7,1.6,6.8)],[V(-4.6,9.3,-.85),V(-1.7,1.6,6.8)]])ship.add(cyl(a,b,.022,rope,.022,4));
 const sg=new T.PlaneGeometry(9,6.6,20,14);sail=new T.Mesh(sg,new T.MeshStandardMaterial({map:sailT,side:T.DoubleSide,roughness:1,emissive:0xffb070,emissiveMap:sailT,emissiveIntensity:.05}));sail.position.set(0,5.9,-.95);sailBase=sg.attributes.position.array.slice();ship.add(sail);
}
let fill=.4,fillT=.4;
function billow(t){const a=sail.geometry.attributes.position,b=sailBase,k=.35+2.1*fill;
 for(let i=0;i<a.count;i++){const x=b[i*3]/4.5,y=b[i*3+1]/3.3,e=(1-x*x*.82)*(1-Math.pow(Math.max(0,y),2))*(y<0?1-.25*y*y:1),fl=(1-Math.min(1,fill*1.05))*.42+.05;
  a.array[i*3]=b[i*3]*(1-.05*k*(1-Math.abs(y))-(y<-.2?.05:0));a.array[i*3+1]=b[i*3+1]+(y<-.6?.35*(1-x*x)*fill:0);
  a.array[i*3+2]=-e*k+Math.sin(x*5+t*2.6+y*3)*fl*(1-y)*.5}
 a.needsUpdate=true;sail.geometry.computeVertexNormals()}

/* ---------- terrain and the nine landfalls ---------- */
function land(h,col,{w=150,d=90,n=120,z=0,rough=1}={}){const g=new T.PlaneGeometry(w,d,n,Math.round(n*d/w));g.rotateX(-Math.PI/2);const p=g.attributes.position,c=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++)p.setY(i,h(p.getX(i),p.getZ(i)));g.computeVertexNormals();const nn=g.attributes.normal,q=new T.Color();
 for(let i=0;i<p.count;i++){q.set(col(p.getX(i),p.getY(i),p.getZ(i),nn.getY(i)));const k=.72+.5*vn(p.getX(i)*.9,p.getZ(i)*.9+p.getY(i));c[i*3]=q.r*k;c[i*3+1]=q.g*k;c[i*3+2]=q.b*k}
 g.setAttribute('color',new T.BufferAttribute(c,3));const m=new T.Mesh(g,std({vertexColors:true,bumpMap:grit,bumpScale:rough*.9,roughness:.96}));m.position.z=z;return m}
const edge=(x,z,rx,rz)=>1-ss(.62,1,Math.hypot(x/rx,z/rz));
function inst(geo,mat,arr){const m=new T.InstancedMesh(geo,mat,arr.length),o=new T.Object3D();arr.forEach(([x,y,z,s,r,sy],i)=>{o.position.set(x,y,z);o.scale.set(s,s*(sy||1),s);o.rotation.set(0,r||0,0);o.updateMatrix();m.setMatrixAt(i,o.matrix)});return m}

const fireU={t:U.t};
function fire(w,h,int=1){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:U.t,o:{value:rnd()*50},k:{value:int},a:{value:h/w}},
 vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:NOISE+`varying vec2 u;uniform float t,o,k,a;void main(){vec2 p=vec2(u.x*2.-1.,u.y);float T=t*1.5+o;
  float n=fb(vec2(p.x*2.1+o,p.y*2.*a-T*1.6)),m=fb(vec2(p.x*4.6-o,p.y*4.*a-T*2.7));
  float x=p.x+(n-.47)*1.15*p.y;float wd=.62*pow(1.-p.y,.72)*smoothstep(-.03,.13,p.y)+.02;
  float f=smoothstep(wd,wd*.12,abs(x))*smoothstep(1.02,.35,p.y+(m-.45)*1.15);f*=.5+.85*m;f*=smoothstep(0.,.1,u.y);
  vec3 c=mix(vec3(1.,.13,.012),vec3(1.,.42,.07),smoothstep(.15,.6,f));c=mix(c,vec3(1.,.84,.5),smoothstep(.62,1.05,f));
  gl_FragColor=vec4(c*f*2.6*k,f);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));m.userData.bill=true;return m}
function smoke(w,h,shade=.5,op=.5){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.t,hor:U.hor,s:{value:shade},op:{value:op}},
 vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:NOISE+`varying vec2 u;uniform float t,s,op;uniform vec3 hor;void main(){float y=u.y;float x=(u.x-.5)*2.+(fb(vec2(y*2.4-t*.12,2.))-.47)*1.1*y-y*y*.7+.1;float w=.06+.5*y;
  float d=fb(vec2(x*3.2,y*4.-t*.34));float a=smoothstep(w,0.,abs(x))*smoothstep(.22,.7,d)*smoothstep(1.,.45,y)*smoothstep(0.,.05,y);
  gl_FragColor=vec4(hor*s,a*op);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));m.userData.bill=true;return m}

// The horse: lofted from planked ribs, listing and half swallowed by sand
function horse(){const g=new T.Group(),sp=[[-6.2,5.6,.3,.5],[-5.7,5.7,1.5,1.8],[-4,5.7,1.95,2.25],[-1.2,5.5,1.95,2.1],[1.6,5.7,1.95,2.2],[3.2,6.5,1.75,2.5],[4.2,8.3,1.35,2.1],[4.9,10.4,1.05,1.65],[5.4,12.3,.92,1.4],[6.3,13.3,.92,1.3],[7.5,12.8,.86,1.2],[8.7,11.6,.68,.9],[9.7,10.6,.6,.78],[9.95,10.35,.3,.4]];
 const N=14,pc=new T.CatmullRomCurve3(sp.map(s=>V(0,s[1],s[0]))),M=60,p=[],uv=[],ix=[];
 for(let i=0;i<=M;i++){const t=i/M,c=pc.getPoint(t),tn=pc.getTangent(t),f=t*(sp.length-1),a=Math.min(sp.length-2,Math.floor(f)),k=f-a,rx=sp[a][2]*(1-k)+sp[a+1][2]*k,ry=sp[a][3]*(1-k)+sp[a+1][3]*k,up=V(0,tn.z,-tn.y);
  for(let j=0;j<=N;j++){const q=j/N*TAU,sx=Math.sin(q),cy=Math.cos(q);p.push(Math.sign(sx)*Math.pow(Math.abs(sx),.8)*rx,c.y+up.y*cy*ry,c.z+up.z*cy*ry);uv.push(t*7,j/N*3);if(i<M&&j<N){const o=i*(N+1)+j;ix.push(o,o+1,o+N+1,o+1,o+N+2,o+N+1)}}}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setIndex(ix);const G2=G.toNonIndexed();G2.computeVertexNormals();
 const m=std({map:woodT(1,1,'#5a4430'),side:T.DoubleSide,roughness:.85});g.add(new T.Mesh(G2,m));
 for(let i=0;i<21;i++){const t=.44+i*.0165,c=pc.getPoint(t),tn=pc.getTangent(t),b=box(.24,.95+.22*Math.sin(i*2.1),.42,woodD,0,0,0),k=t*(sp.length-1),a=Math.floor(k),ry=sp[a][3]+(sp[Math.min(a+1,sp.length-1)][3]-sp[a][3])*(k-a);b.position.set(0,c.y+tn.z*(ry+.35),c.z-tn.y*(ry+.35));b.rotation.x=-Math.atan2(tn.y,tn.z);g.add(b)}
 for(const x of [-.55,.55]){const e=new T.Mesh(new T.ConeGeometry(.25,1.1,5),woodD);e.position.set(x,15,6);e.rotation.x=-.25;g.add(e)}
 for(const [x,z] of [[-1.3,-4.6],[1.3,-4.6],[-1.25,2.9],[1.25,2.9]])g.add(cyl(V(x*1.12,-1,z+.3),V(x,5,z),.42,m,.8,8));
 g.add(cyl(V(0,6.2,-6),V(.2,1.8,-7.6),.16,rope,.42,7));for(const y of [-3.4,-1,1.2]){const r=new T.Mesh(new T.TorusGeometry(2.12,.11,5,22),woodD);r.position.set(0,5.55,y);r.scale.y=1.08;g.add(r)}
 return g}

const G=()=>new T.Group();const STOPS=[];
const stop=(name,film,light,f)=>STOPS.push({name,film,light,f,g:null});
const stoneM=std({map:stoneT(1,1,'#8d7e69')});
function wall(g,x0,x1,z,y,h,mat,gap=()=>1){for(let x=x0;x<x1;x+=2.4){const k=gap(x);if(k<=.05)continue;g.add(box(2.42,h*k,2.2,mat,x,y+h*k/2,z));if(k>.95)g.add(box(1.1,1,2.2,mat,x,y+h+.5,z))}}

stop('Troy','Where the war ended, and the way home begins','dawn',()=>{const g=G(),h=(x,z)=>-2.5+edge(x,z,74,42)*(5.2+3*fbm(x*.05,z*.05)+ss(-2,-24,z)*6)+(vn(x*.5,z*.14)-.5)*.35;
 g.add(land(h,(x,y)=>y<.35?'#4d4031':'#a88a63'));const H=horse();H.rotation.set(-.05,1.9,.27);H.position.set(-3,.1,7);H.scale.setScalar(1.12);g.add(H);
 const m=std({map:stoneT(1,2,'#9a8263')});wall(g,-60,62,-22,7,11,m,x=>x>8&&x<16?0:.55+.45*Math.min(1,Math.pow(vn(x*.16,2)*1.9,2)));for(const x of [-38,-14,6,18,42]){g.add(box(7,17-Math.abs(x)*.06,7,m,x,14,-22))}
 g.add(box(12,6,2,m,12,20,-22));for(const [x,z,s] of [[-28,-28,22],[26,-30,30],[48,-32,20]]){const q=smoke(s,s*2,.28,.75);q.position.set(x,14+s,z);g.add(q)}
 for(const x of [-28,27]){const f=fire(7,8,1);f.position.set(x,20,-27);g.add(f)}return g});
stop('The Cyclops\' cave','A stray sheep leads the men inside','day',()=>{const g=G(),h=(x,z)=>-3+edge(x,z,58,40)*(12+34*Math.pow(ridge(x*.022+3,z*.03+1),1.6)+5*fbm(x*.13,z*.13))-Math.exp(-(x*x/300+Math.pow(z-24,2)/110))*16+edge(x,z,58,40)*4*ridge(x*.16,z*.16+1);
 g.add(land(h,(x,y,z,n)=>y<1?'#4c463c':n>.72?'#75715a':'#9c8f79',{rough:1.5}));const s=new T.Shape();s.moveTo(-6,0);s.bezierCurveTo(-7.5,8,-3,12,1,11.5);s.bezierCurveTo(6,11,8,5,6.5,0);const c=new T.Mesh(new T.ShapeGeometry(s,20),new T.MeshBasicMaterial({color:0x050302}));let cz=34;while(h(0,cz)<11&&cz>-20)cz-=.5;c.scale.setScalar(1.35);c.position.set(0,Math.max(1,h(0,cz+3)-1),cz+3.2);g.add(c);
 const f=fire(6,8,.9);f.position.set(.6,c.position.y+3.6,cz+3.6);g.add(f);const l=new T.PointLight(0xff9a58,420,46,2);l.position.set(0,7,cz+10);g.add(l);
 const a=[];for(let i=0;i<60;i++){const x=-22+rnd()*44,z=14+rnd()*20,y=h(x,z);if(y>.4&&y<9)a.push([x,y+.75,z,.85,rnd()*6,.8])}g.add(inst(new T.CapsuleGeometry(.6,.9,3,8).rotateX(Math.PI/2),std({color:0xc4bba8}),a));return g});
stop('Land of the giants','Pine forest. Something large moves between the trees','mist',()=>{const g=G(),h=(x,z)=>-3+edge(x,z,72,42)*(9+19*fbm(x*.03+4,z*.035)+ss(5,-30,z)*9);
 g.add(land(h,(x,y)=>y<1?'#3b382f':'#39402c'));const a=[];for(let i=0;i<900;i++){const x=-66+rnd()*132,z=-32+rnd()*58,y=h(x,z);if(y>2.5)a.push([x,y+3.4*(k=>k)(1),z,.8+rnd()*.75,rnd()*6,1.15+rnd()*.5])}
 const tg=new T.ConeGeometry(1.35,7.4,7,4);{const p=tg.attributes.position;for(let i=0;i<p.count;i++){const k=.75+.5*hash(i,3);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}tg.computeVertexNormals()}g.add(inst(tg,std({color:0x1c261b}),a));
 const gm=std({color:0x15150f,bumpMap:grit,bumpScale:5});for(const [x,z,k] of [[-9,-2,1.25],[25,-16,1.1]]){const m=G(),y=h(x,z),E=(a,b,c,p,q,w)=>{const o=new T.Mesh(new T.SphereGeometry(1,16,12),gm);o.scale.set(a,b,c);o.position.set(p,q,w);m.add(o)};
  E(5.2,8,4,0,10,0);E(5.9,3.2,3.6,0,15.6,.6);E(2,2.6,2.2,.6,18.6,2);E(1.7,6,1.8,-5.6,10.5,1.2);E(1.7,6.4,1.8,5.7,10,1.6);m.rotation.z=k>1.2?.09:-.12;m.position.set(x,y-1,z);m.scale.setScalar(k);g.add(m)}
 const q=smoke(110,34,.95,.55);q.position.set(0,13,16);g.add(q);return g});
stop('Circe\'s island','A grass roof on a cliff, and smoke that draws ships in','mist',()=>{const g=G(),h=(x,z)=>-3+Math.max(0,edge(x,z,50,36))*(3+24*ss(15,9,z+4*fbm(x*.09,2))+3*fbm(x*.07,z*.07)+5*ridge(x*.12,z*.12)*ss(6,14,z));
 g.add(land(h,(x,y,z,n)=>y>20&&n>.75?'#5d6340':n>.8?'#58593f':'#4e4a43',{rough:1.6}));const y=h(2,-3)-.4,st=std({map:stoneT(2,1,'#6d675d',4)}),hut=G();
 const w=new T.Mesh(new T.CylinderGeometry(5.6,6.2,4,14,1,false),st);w.position.y=2;const r=new T.Mesh(new T.ConeGeometry(7.4,5.4,18,3),std({color:0x5b6038,bumpMap:grit,bumpScale:8}));r.position.y=6.5;hut.add(w,r,box(1.9,2.8,.6,new T.MeshBasicMaterial({color:0xff8a3c}),0,1.6,6));hut.position.set(2,y,-3);g.add(hut);
 const l=new T.PointLight(0xff8030,500,40,2);l.position.set(2,y+2,7);g.add(l);const s=smoke(30,50,.38,1);s.position.set(4,y+30,-4);g.add(s);
 const a=[];for(let i=0;i<30;i++){const an=rnd()*TAU,ra=9+rnd()*6,x=2+Math.cos(an)*ra,z=-3+Math.sin(an)*ra*.7;a.push([x,h(x,z)+.4,z,.6+rnd()*.9,rnd()*6])}g.add(inst(new T.DodecahedronGeometry(1),st,a));return g});
stop('The Underworld','Black sand, where a river of fire meets a river of ice','ash',()=>{const g=G(),h=(x,z)=>-2.4+edge(x,z,80,44)*(4.4+1.6*fbm(x*.05,z*.05)+34*Math.pow(ridge(x*.03+8,z*.04),2.2)*ss(-6,-26,z)*ss(6,22,Math.abs(x+4)));
 g.add(land(h,(x,y,z,n)=>n<.75?'#1c1d1e':'#262829',{rough:.8}));const riv=(c,x0,m)=>{const p=[];for(let i=0;i<=30;i++){const z=-32+i*2;p.push(V(x0*(1-i/30)+(vn(i*.3,x0)-.5)*9*(1-i/30)+(x0>0?1.4:-1.4),0,z))}p.forEach(q=>q.y=Math.max(.08,h(q.x,q.z)+.25));const t=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),70,1.25,5),m);t.scale.y=1;return t};
 g.add(riv(0,20,new T.MeshBasicMaterial({color:C('#ff3405').multiplyScalar(1.5),fog:false})),riv(0,-24,std({color:0xcfe0e6,roughness:.25,emissive:0x7fa0ad,emissiveIntensity:.5})));
 const l=new T.PointLight(0xff5a1c,420,34,2);l.position.set(12,6,-6);g.add(l);
 const a=[],q=[];for(let i=0;i<170;i++){const x=-34+rnd()*68,z=-8+rnd()*25,y=h(x,z);if(y>.7)a.push([x,y+.9,z,.55+rnd()*.12,rnd()*6,1.35])}g.add(inst(new T.CapsuleGeometry(.5,1.5,3,7),std({color:0x4a4c4d}),a));
 for(let i=0;i<20;i++){const x=-30+rnd()*24,z=8+rnd()*16;q.push([x,h(x,z)+.4,z,.6+rnd()*1.2,rnd()*6,.8])}g.add(inst(new T.DodecahedronGeometry(1),std({color:0xbfd2d8,roughness:.3,emissive:0x52707a,emissiveIntensity:.35}),q));return g});
stop('The Sirens','Wax in every ear but one','dusk',()=>{const g=G(),sp=[[-24,2,9,30],[-9,-8,8,44],[10,3,7,24],[27,-6,10,37],[2,12,4,11],[-34,-10,8,22],[17,13,3.5,8]],h=(x,z)=>{let y=-4;for(const [a,b,r,t] of sp){const d=Math.hypot(x-a,(z-b)*1.1)/r+(fbm(x*.17,z*.17)-.5)*.8;y=Math.max(y,-4+t*Math.pow(Math.max(0,1-d*.72),1.25)*(1+.35*(ridge(x*.2,z*.2)-.5)))}return y};
 g.add(land(h,(x,y)=>y<1.4?'#1d1b19':'#544a40',{w:110,d:64,n:150,rough:1.8}));const bm=std({color:0xb9a88c}),a=[];for(let i=0;i<9;i++){const p=sp[i%5],x=p[0]+rnd()*4-2,z=p[1]+rnd()*5;a.push([x,h(x,z)+.9,z,.6,0,1.3])}g.add(inst(new T.CapsuleGeometry(.45,1.3,3,7),bm,a));return g});
stop('Island of the sun god','Cattle nobody is allowed to touch','day',()=>{const g=G(),h=(x,z)=>-3+edge(x,z,76,42)*(7+15*fbm(x*.022+1,z*.03)+ss(2,-28,z)*10);
 g.add(land(h,(x,y)=>y<1.2?'#80704f':'#94834a',{rough:.6}));const b=[],hd=[];for(let i=0;i<70;i++){const x=-46+rnd()*92,z=-14+rnd()*34,y=h(x,z),r=rnd()*6;if(y<3)continue;b.push([x,y+1.35,z,1,r]);hd.push([x+Math.sin(r)*1.7,y+1.6,z+Math.cos(r)*1.7,.55,r])}
 const m=std({color:0xe4d9c0}),bg=new T.CapsuleGeometry(.7,1.7,4,8).rotateX(Math.PI/2);g.add(inst(bg,m,b),inst(new T.BoxGeometry(.8,.9,1.5),m,hd));const lg=[];b.forEach(q=>{for(const [i,j] of [[-.4,-.8],[.4,-.8],[-.4,.8],[.4,.8]]){const c=Math.cos(q[4]),s=Math.sin(q[4]);lg.push([q[0]+i*c+j*s,q[1]-.9,q[2]-i*s+j*c,1,0])}});g.add(inst(new T.CylinderGeometry(.12,.1,1.1,5),m,lg));return g});
stop('Calypso\'s island','White dunes, and years that slip away','dawn',()=>{const g=G(),h=(x,z)=>-3+edge(x,z,78,44)*(5+(17*Math.exp(-Math.pow((z+6+9*Math.sin(x*.045+1))/ (z+6+9*Math.sin(x*.045+1)>0?15:7),2))*(.65+.45*Math.sin(x*.05+2.2))+9*Math.exp(-Math.pow((z-9+6*Math.sin(x*.07))/(z-9+6*Math.sin(x*.07)>0?8:4),2)))+4*fbm(x*.05,z*.05));
 g.add(land(h,(x,y)=>y<.8?'#a08d70':'#dccaa9',{rough:.35}));const r=G();for(let i=0;i<7;i++)r.add(cyl(V(-1.8+i*.6,.3,-3),V(-1.8+i*.6,.3,3),.3,wood));r.add(cyl(V(0,.3,-.5),V(0,6,-.5),.12,woodD),cyl(V(-2.2,5.2,-.5),V(2.2,5.2,-.5),.08,woodD));r.position.set(-9,h(-9,19)+.1,19);r.rotation.set(0,.6,.05);r.scale.setScalar(1.3);g.add(r);
 const m=G();m.add(cyl(V(0,0,0),V(0,1.7,0),.42,cloth,.2,8));const q=new T.Mesh(new T.SphereGeometry(.2,8,7),skin);q.position.y=1.92;m.add(q);m.position.set(3,h(3,16),16);m.scale.setScalar(1.35);g.add(m);return g});
stop('Ithaca','Home. The castle on the high rock','dusk',()=>{const g=G(),h=(x,z)=>-3+edge(x,z,74,42)*(7+7*fbm(x*.05,z*.06))+Math.min(33,52*Math.exp(-(Math.pow(x-3,2)/620+Math.pow(z+8,2)/330))*(.62+.62*ridge(x*.045,z*.05+2)))+3*ridge(x*.17,z*.17)*ss(8,20,edge(x,z,74,42)*30);
 g.add(land(h,(x,y,z,n)=>y<1.2?'#4a4034':n>.82?'#5f5b3e':'#7a6a55',{rough:1.6,n:150}));const top=h(3,-8)-4,m=std({map:stoneT(1.6,2.2,'#a08e74',9)}),c=G();
 for(const [x,z,w,H] of [[-9,0,6,13],[9,1,6,12],[0,-5,9,19],[-3,5,5,9],[14,-5,5,9]]){c.add(box(w,H,w,m,x,H/2-2,z));for(let i=-1;i<=1;i++)c.add(box(w*.22,1,w*.22,m,x+i*w*.38,H-1.6,z+w*.38))}
 c.add(box(30,13,3,m,0,-.5,5.5),box(3,13,20,m,-14.5,-.5,-4),box(3,13,20,m,14.5,-.5,-4));for(let i=0;i<11;i++)c.add(box(1.3,1.1,3,m,-14.4+i*2.88,6.4,5.5));for(const x of [-15,15])c.add(cyl(V(x,-7,5.5),V(x,9.5,5.5),2.6,m,2.5,12));const em=new T.MeshBasicMaterial({color:C('#ff9440').multiplyScalar(2.6)});for(const [x,y,z] of [[-9,6,3.1],[9,6,4.1],[-1.5,11,-.4],[1.5,11,-.4],[0,3,7.1],[-7,3,7.1],[7,3,7.1]])c.add(box(.6,1.3,.2,em,x,y,z));
 const f=fire(4,6,1.2);f.position.set(0,21,-5);c.add(f);const l=new T.PointLight(0xff9a50,700,50,2);l.position.set(0,14,15);c.add(l);c.position.set(3,top,-8);g.add(c);
 for(let i=0;i<16;i++){const x=-30+rnd()*54,z=14+rnd()*12,y=h(x,z);if(y<1)continue;const b=box(2.6,1.8,2.4,m,x,y+.6,z);b.rotation.y=rnd();g.add(b);if(rnd()<.5)g.add(box(.35,.5,.1,em,x,y+.8,z+1.4))}return g});
function showStop(i){STOPS.forEach((s,j)=>{if(j===i&&!s.g){s.g=s.f();s.g.position.z=-96;out.add(s.g)}if(s.g)s.g.visible=j===i})}

/* ================= THE HALL ================= */
const hall=new T.Scene();hall.background=C('#030303');hall.fog=new T.FogExp2(0x070504,.034);
const env=new T.Scene();for(const [c,k,x,y,z,s] of [['#ffa060',6,-6,2,-2,1.3],['#ffa060',5,6,2,2,1.1],['#6b7f94',.6,0,7,-6,6]]){const m=new T.Mesh(new T.SphereGeometry(s,10,8),new T.MeshBasicMaterial({color:C(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);env.add(m)}
hall.environment=new T.PMREMGenerator(R).fromScene(env,.03).texture;hall.environmentIntensity=.16;
hall.add(new T.HemisphereLight(0x51606f,0x140c06,.35));
const floorM=std({map:stoneT(4,16,'#5d5044',5),bumpMap:roughT(8,30),bumpScale:3,roughness:.72}),wallM=std({map:stoneT(9,2.4,'#6b5d4e',5),bumpMap:roughT(20,6),bumpScale:5});
{const f=new T.Mesh(new T.PlaneGeometry(14,60),floorM);f.rotation.x=-Math.PI/2;f.position.z=-18;hall.add(f);
 for(const s of [-1,1]){const w=new T.Mesh(new T.PlaneGeometry(60,11),wallM);w.rotation.y=-s*Math.PI/2;w.position.set(s*6.4,5.5,-18);hall.add(w);
  for(let i=0;i<7;i++){const z=1-i*5.6,c=cyl(V(s*3.7,0,z),V(s*3.7,8,z),.42,std({map:woodT(1,1,'#4c3a2a')}),.55,12);hall.add(c,box(1.3,.5,1.3,floorM,s*3.7,.25,z),box(1.25,.5,1.25,woodD,s*3.7,8,z))}}
 for(let i=0;i<8;i++)hall.add(box(13,.55,.6,woodD,0,8.5,3-i*5));
 const door=G();door.add(box(6,8,.4,woodD,0,4,0));const open=new T.Mesh(new T.PlaneGeometry(2.3,5),new T.MeshBasicMaterial({color:C('#5b6e80').multiplyScalar(.22),fog:false}));open.position.set(0,2.5,.25);door.add(open);door.position.z=-35;hall.add(door);const bw=new T.Mesh(new T.PlaneGeometry(14,11),wallM);bw.position.set(0,5.5,-35.3);hall.add(bw);const ml=new T.PointLight(0x88aed4,60,22,1.6);ml.position.set(0,3,-31);hall.add(ml)}
const flick=[];
function brazier(x,z,s=1){const g=G(),m=std({color:0x3a2616,metalness:.8,roughness:.45});const b=new T.Mesh(new T.SphereGeometry(.55,16,8,0,TAU,Math.PI/2,Math.PI/2),m);b.scale.y=.6;b.position.y=1.35;g.add(b);for(let i=0;i<3;i++){const a=i/3*TAU;g.add(cyl(V(Math.cos(a)*.6,0,Math.sin(a)*.6),V(Math.cos(a)*.3,1.2,Math.sin(a)*.3),.045,m))}
 const f=fire(1.5,1.9);f.position.y=2.2;g.add(f);const l=new T.PointLight(0xffa566,46*s,17,1.7);l.position.y=2.2;g.add(l);flick.push([l,46*s,rnd()*20]);g.position.set(x,0,z);hall.add(g)}
brazier(-2.65,-1.2);brazier(2.65,-8);brazier(-2.65,-16,1.1);brazier(2.65,-25);

// twelve bronze axe heads, set in a line
const axes=[];
{const s=new T.Shape();s.moveTo(-.1,-.16);s.quadraticCurveTo(-.34,-.12,-.6,-.42);s.quadraticCurveTo(-.86,0,-.6,.42);s.quadraticCurveTo(-.34,.12,-.1,.16);s.quadraticCurveTo(0,.3,.1,.16);s.quadraticCurveTo(.34,.12,.6,.42);s.quadraticCurveTo(.86,0,.6,-.42);s.quadraticCurveTo(.34,-.12,.1,-.16);s.quadraticCurveTo(0,-.24,-.1,-.16);
 const hg=new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:true,bevelThickness:.035,bevelSize:.03,bevelSegments:2,curveSegments:14}),rg=new T.TorusGeometry(.2,.042,8,26);
 for(let i=0;i<12;i++){const g=G(),m=new T.MeshStandardMaterial({color:0x9a7448,metalness:.82,roughness:.42,emissive:0xff6a1e,emissiveIntensity:0}),h=new T.Mesh(hg,m),r=new T.Mesh(rg,m);h.position.set(0,1.06,-.02);h.scale.set(.7,.7,.6);r.position.y=1.5;
  g.add(h,r,cyl(V(0,0,0),V(0,.9,0),.045,woodD,.04,8),box(.5,.12,.4,floorM,0,.06,0));
  const f=fire(.5,.62,1.2);f.position.set(.62,.42,.1);f.visible=false;const bowl=new T.Mesh(new T.SphereGeometry(.13,10,6,0,TAU,Math.PI/2,Math.PI/2),std({color:0x5a3a20}));bowl.position.set(.62,.16,.1);
  g.add(f,bowl);g.position.set(0,0,-.6-i*1.75);hall.add(g);axes.push({g,m,f,on:0,to:0,ring:0})}}
const front=new T.PointLight(0xffb47a,9,9,1.6);front.position.set(-1.2,2.4,2.6);hall.add(front);
const lampL=new T.PointLight(0xff9a50,0,14,1.8);hall.add(lampL);
const arrow=G();arrow.add(cyl(V(0,0,.55),V(0,0,-.55),.014,wood),(()=>{const c=new T.Mesh(new T.ConeGeometry(.035,.14,6),std({color:0xc08a50,metalness:.8,roughness:.3}));c.rotation.x=-Math.PI/2;c.position.z=-.62;return c})(),box(.1,.004,.2,std({color:0xd8ccb4}),0,0,.45),box(.004,.1,.2,std({color:0xd8ccb4}),0,0,.45));arrow.visible=false;hall.add(arrow);let flight=null;

/* hearth, further down the same house */
const hearth=G(),HF=[];let hearthL,pot;
{hearth.position.set(40,0,0);hall.add(hearth);const f=new T.Mesh(new T.CircleGeometry(16,40),floorM);f.rotation.x=-Math.PI/2;hearth.add(f);
 const w=new T.Mesh(new T.CylinderGeometry(9,9,10,40,1,true,Math.PI*.55,Math.PI*.9),std({map:stoneT(8,2.6,'#6b5a49',5),side:T.DoubleSide,bumpMap:roughT(14,5),bumpScale:6}));w.position.y=5;hearth.add(w);
 const a=[];for(let i=0;i<17;i++){const q=i/17*TAU;a.push([Math.cos(q)*1.75,.2,Math.sin(q)*1.75,.36+rnd()*.1,rnd()*6,.8])}hearth.add(inst(new T.DodecahedronGeometry(1,0),std({color:0x4f463d,bumpMap:grit,bumpScale:4}),a));
 const bark=std({color:0x1d120b,bumpMap:grit,bumpScale:6});for(let i=0;i<6;i++){const q=i/6*TAU+.3;hearth.add(cyl(V(Math.cos(q)*1.15,.08,Math.sin(q)*1.15),V(Math.cos(q)*-.12,.72,Math.sin(q)*-.12),.13,bark,.1,8))}
 const co=new T.Mesh(new T.CircleGeometry(1.15,20),new T.MeshBasicMaterial({color:C('#ff3c0a').multiplyScalar(.8)}));co.rotation.x=-Math.PI/2;co.position.y=.06;hearth.add(co);
 for(const [x,z,s] of [[-.25,.1,.9],[.3,.2,.85],[0,-.15,1.1]]){const q=fire(2.3*s,3.1*s,.8);q.userData.b=[2.3*s,3.1*s];q.position.set(x,1.5*s,z);hearth.add(q);HF.push(q)}
 const br=std({color:0x6e4a28,metalness:.8,roughness:.42});for(let i=0;i<3;i++){const q=i/3*TAU+.5;hearth.add(cyl(V(Math.cos(q)*2.05,0,Math.sin(q)*2.05),V(Math.cos(q)*.08,4.3,Math.sin(q)*.08),.05,woodD,.04))}
 pot=G();const p=new T.Mesh(new T.LatheGeometry([[0,-.62],[.42,-.55],[.68,-.25],[.74,.05],[.62,.32],[.66,.42],[.6,.42]].map(q=>new T.Vector2(...q)),28),br);p.material.side=T.DoubleSide;pot.add(p,cyl(V(0,.4,0),V(0,1.6,0),.018,rope));pot.position.y=2.75;hearth.add(pot);
 // guests' bench: bread, wine, bowls
 const tb=G();tb.add(box(3.4,.14,1,wood,0,.7,0),box(.2,.7,.8,woodD,-1.3,.35,0),box(.2,.7,.8,woodD,1.3,.35,0));const clay=std({color:0x8a4c2c,roughness:.7});const jar=new T.Mesh(new T.LatheGeometry([[0,0],[.12,0],[.24,.25],[.22,.42],[.09,.56],[.12,.66]].map(q=>new T.Vector2(...q)),18),clay);jar.position.set(-1,.77,0);tb.add(jar);for(const [x,s] of [[0,.24],[.6,.2]]){const b=new T.Mesh(new T.LatheGeometry([[0,0],[.5,.02],[1,.5],[.92,.5],[.4,.1],[0,.1]].map(q=>new T.Vector2(q[0]*s,q[1]*s)),18),br);b.position.set(x,.77,.1);tb.add(b)}for(let i=0;i<3;i++){const b=new T.Mesh(new T.SphereGeometry(.18,10,8),std({color:0xa8753e}));b.scale.y=.6;b.position.set(1+i*.2-.1,.86,-.15+i*.16);tb.add(b)}tb.position.set(-2.7,0,1.7);tb.rotation.y=.62;hearth.add(tb);
 hearthL=new T.PointLight(0xffa362,130,26,1.75);hearthL.position.set(0,2.2,.3);hearth.add(hearthL)}
const EM=still?0:130,eg=new T.BufferGeometry(),ep=new Float32Array(130*3),es=[];for(let i=0;i<130;i++)es.push([rnd(),rnd()*TAU,rnd(),.5+rnd()]);eg.setAttribute('position',new T.BufferAttribute(ep,3));
const embers=new T.Points(eg,new T.PointsMaterial({color:C('#ff8a3a').multiplyScalar(3),size:.035,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}));embers.frustumCulled=false;hall.add(embers);

/* ================= DIRECTION ================= */
let st={tab:'today',k:.5,done:0,total:8,stop:0,reached:0,light:'auto'},shot='open',scene=out,camP=V(0,3,10),camL=V(0,3,-10),toP=V(0,0,0),toL=V(0,0,0),shake=1,lastStop=-1,scroll=0,cut=null;
const veil=document.getElementById('veil');
const auto=()=>{const h=new Date().getHours()+new Date().getMinutes()/60;return h<5.5?'night':h<9?'dawn':h<16.5?'day':h<19.7?'dusk':'night'};
let LT=null;
function light(n){if(LT===n)return;LT=n;const L=LIGHT[n],d=V(Math.sin(L.az)*Math.cos(L.el),Math.sin(L.el),-Math.cos(L.az)*Math.cos(L.el));U.sunD.value.copy(d);U.sunC.value.set(L.sun).multiplyScalar(L.si*.62);U.zen.value.set(L.zen);U.hor.value.set(L.hor);U.deep.value.set(L.deep);U.fogK.value=L.fog;U.cl.value=L.cl;
 sun.color.set(L.sun);sun.intensity=L.si*.85;sun.position.copy(d).multiplyScalar(100);if(L.el<.2)sun.position.y+=9;bounce.color.set(L.hor);bounce.intensity=n==='night'?1.1:n==='day'?1.3:1.9;hemi.color.set(L.hor);hemi.groundColor.set(L.deep);hemi.intensity=n==='night'?1.6:1.5;out.fog.color.set(L.hor);out.fog.density=L.fog*.86;sail.material.emissive.set(L.sun);sail.material.emissiveIntensity=n==='day'?.1:n==='night'?.16:.34}
const SHOTS={ // position, target
 open:[V(12,6.2,-47),V(1.2,8.6,-88)],today:[V(14,3.1,34),V(-1.6,5.8,-3)],voyage:[V(15,8.5,62),V(3,17,-96)],
 train:[V(.66,1.95,3.9),V(-.04,.42,-7)],food:[V(40.5,2.0,8.4),V(40,1.0,0)]};
function apply(s,hard){shot=s;scene=s==='train'||s==='food'?hall:out;const [p,l]=SHOTS[s];toP.copy(p);toL.copy(l);if(hard){camP.copy(p);camL.copy(l);if(!still){camP.add(s==='food'?V(.3,.25,.9):s==='train'?V(.12,.12,.8):V(1,.5,3.2))}}
 ship.visible=s!=='open';U.wake.value=s==='open'?0:1;U.swell.value=s==='open'?.35:s==='voyage'?.8:1;
 if(s==='open'){showStop(0);light('dawn')}else if(s==='voyage'){showStop(st.stop);const S=STOPS[st.stop];light(S.light);if(st.stop>st.reached){U.fogK.value*=2.3;out.fog.density*=2.6}LT=null}else if(s==='today'){showStop(-1);light(st.light==='auto'?auto():st.light)}}
function go(s,quick){if(still||quick){apply(s,true);dirty=3;return}clearTimeout(cut);veil.style.transitionDuration='.14s';veil.style.opacity=1;cut=setTimeout(()=>{apply(s,true);frame(performance.now(),true);veil.style.transitionDuration='.55s';veil.style.opacity=0},150)}
let dirty=3,opened=false;
const want=()=>({today:'today',train:'train',food:'food',progress:'voyage'})[st.tab];
function sync(n){const o=st;st={...st,...n};fillT=Math.min(1,st.k);axes.forEach((a,i)=>{a.g.visible=i<st.total;a.to=i<st.done?1:0});
 if(!opened){dirty=3;return}
 if(want()!==shot||(shot==='voyage'&&(o.stop!==st.stop||o.reached!==st.reached))||(shot==='today'&&o.light!==st.light))go(want());dirty=3}
function shoot(n){if(still)return;flight={t:0,n};arrow.visible=true}
function begin(fast){if(opened)return;opened=true;go(want(),fast)}

/* ---------- frame ---------- */
let W0=0,H0=0,pr=Math.min(devicePixelRatio||1,1.6),T0=performance.now(),last=T0,slow=0;
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;W0=w;H0=h;R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<.7?2*Math.atan(Math.tan(.3665)*.7/(w/h))*180/Math.PI:42;cam.updateProjectionMatrix();dirty=3}
const roz=new ResizeObserver(size);roz.observe(cv);
const tmp=V(0,0,0);
function frame(now,force){const dt=Math.min(.08,(now-last)/1000);last=now;const t=U.t.value+=still?0:dt;
 fill+=(fillT-fill)*Math.min(1,dt*1.6);if(still)fill=fillT;
 const q=1-Math.exp(-dt*1.5);camP.lerp(toP,q);camL.lerp(toL,q);cam.position.copy(camP);
 if(scene===out){U.trav.value+=still||shot!=='today'?(still?0:dt*1.6):dt*(1.6+fill*4.4);
  const y=waveY(0,0),a=waveY(0,-9),b=waveY(0,9),c=waveY(-3,0),d=waveY(3,0);ship.position.y=y*.55+(a+b)*.2+.15;ship.rotation.set((b-a)*-.045,0,(d-c)*.07+Math.sin(t*.7)*.022-.02);
  billow(t);const row=Math.max(.15,1-fill*.25);oars.forEach((o,i)=>{const f=t*1.9,sd=o.userData.sd;o.rotation.y=sd*Math.sin(f)*.34*row;o.rotation.z=sd*(Math.cos(f)*.13*row+.02)});crew.forEach(m=>m.rotation.x=Math.sin(t*1.9)*.24*row);
  if(shot==='today'){cam.position.y+=waveY(camP.x,camP.z)*.55+scroll*2;cam.position.x+=Math.sin(t*.23)*.35}else if(shot==='voyage'){cam.position.y+=waveY(camP.x,camP.z)*.4;cam.position.x+=Math.sin(t*.12)*1.2}else{cam.position.x+=Math.sin(t*.15)*.5}
  out.userData.sea.position.set(cam.position.x,0,cam.position.z);dome.position.copy(cam.position);
  const g=STOPS.find(s=>s.g?.visible)?.g;g?.traverse(o=>{if(o.userData.bill)o.lookAt(tmp.set(cam.position.x,o.getWorldPosition(new T.Vector3()).y,cam.position.z))});
 }else{for(const [l,k,o] of flick)l.intensity=k*(.78+.34*vn(t*5+o,o)+.12*vn(t*17,o));
  let lit=0;axes.forEach((a,i)=>{a.on+=(a.to-a.on)*Math.min(1,dt*4+(still?1:0));a.ring*=Math.exp(-dt*2.2);a.f.visible=a.on>.05;a.f.scale.setScalar(.3+.7*a.on);a.m.emissiveIntensity=a.on*.05+a.ring*.6;a.g.rotation.y=Math.sin(t*26)*a.ring*.07;lit+=a.on;a.f.lookAt(cam.position.x,a.f.getWorldPosition(tmp).y,cam.position.z)});
  lampL.position.set(.9,.8,-.6-Math.max(0,lit-1)*.85);lampL.intensity=Math.min(16,lit*3)*(.85+.3*vn(t*6,3));
  hall.traverseVisible(o=>{if(o.userData.bill&&!o.userData.b&&o.parent&&!axes.some(a=>a.f===o))o.lookAt(tmp.set(cam.position.x,o.getWorldPosition(new T.Vector3()).y,cam.position.z))});
  const e=.5+.95*fill;HF.forEach((f,i)=>{const s=e*(1+.06*Math.sin(t*3+i*2));f.scale.set(.6+.45*fill,s,1);f.position.y=f.userData.b[1]*.47*s+.05});hearthL.intensity=(26+88*fill)*(.76+.34*vn(t*5.3,1)+.14*vn(t*15,4));hearthL.position.y=1.2+1.1*fill;pot.rotation.z=Math.sin(t*.8)*.02;
  if(EM){for(let i=0;i<130;i++){const [s,a,r,v]=es[i],u=(t*.17*v+s)%1,onH=shot==='food',X=onH?40:[-2.65,2.65,-2.65][i%3],Z=onH?0:[-1.2,-8,-16][i%3],R1=onH?.8:.25,h=(onH?1+4.4*fill:2.6)*u;ep[i*3]=X+Math.cos(a+u*4)*R1*r+Math.sin(u*9+a)*.25*u;ep[i*3+1]=(onH?.7:2)+h;ep[i*3+2]=Z+Math.sin(a+u*3)*R1*r}eg.attributes.position.needsUpdate=true}
  if(flight){flight.t+=dt;const u=flight.t/.62,z=3-u*30;arrow.position.set(0,1.5,z);axes.forEach((a,i)=>{if(i<flight.n&&!a.hit&&z<a.g.position.z&&u<1){a.hit=1;a.ring=i===flight.n-1?1:.35}});if(u>1.1){flight=null;arrow.visible=false;axes.forEach(a=>a.hit=0)}}
  cam.position.x+=Math.sin(t*.35)*.03;cam.position.y+=Math.sin(t*.5)*.015+scroll*.5}
 cam.lookAt(camL);R.render(scene,cam)}
let on=true;
function loop(now){requestAnimationFrame(loop);if(document.hidden||!on||!W0)return;if(still){if(dirty-->0)frame(now);return}if(now-last<30)return;const gap=now-last;frame(now);
 slow=slow*.95+(gap>52?1:0)*.05;if(slow>.6&&pr>.7){pr=Math.max(.7,pr*.8);slow=0;size()}}
apply('open',true);fill=fillT;size();
window.World={sync,shoot,begin,go,STOPS:STOPS.map(({name,film})=>({name,film})),view:(s,o)=>{scroll=s;on=o},test:(s,o={})=>{on=false;opened=true;st={...st,...o};fill=fillT=st.k;axes.forEach((a,i)=>{a.g.visible=i<st.total;a.on=a.to=i<st.done?1:0});apply(s,true);camP.copy(toP);camL.copy(toL);U.t.value=o.t??12;last=performance.now();if(R.getPixelRatio()!==pr)size();frame(last)}};
if(!/still/.test(location.hash))requestAnimationFrame(loop);
window.dispatchEvent(new Event('world'));
