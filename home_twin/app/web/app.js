
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const LS={get(k,d){try{const v=localStorage.getItem('twin.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('twin.'+k,JSON.stringify(v))}catch(e){}}};
const model=JSON.parse($('model-data').textContent);
const defaultConfig=JSON.parse($('config-data').textContent);

/* ---------- icons ---------- */
const IC={
 light:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"/>',
 fan:'<circle cx="12" cy="12" r="1.6"/><path d="M12 10.4c0-3 .8-6.4 3.2-6.4 2.4 0 2.6 3.6-1.6 6.9M13.6 12c3 0 6.4.8 6.4 3.2 0 2.4-3.6 2.6-6.9-1.6M12 13.6c0 3-.8 6.4-3.2 6.4-2.4 0-2.6-3.6 1.6-6.9M10.4 12c-3 0-6.4-.8-6.4-3.2 0-2.4 3.6-2.6 6.9 1.6"/>',
 purifier:'<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M9 8h6M9 11h6M9 14h6"/>',
 climate:'<circle cx="12" cy="12" r="8.5"/><path d="M8.3 15a4.6 4.6 0 1 1 7.4 0"/><path d="m12 12 2.3-2.3"/>',
 temperature:'<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z"/><path d="M12 9v7"/>',
 humidity:'<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z"/>',
 lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
 contact:'<path d="M5 21V4h9v17M3 21h18"/><path d="M14 6l5 2v13M11 12.5v1"/>',
 cover:'<path d="M4 4h16v16H4z"/><path d="M4 8h16M4 12h16M4 16h16"/>',
 player:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
 battery:'<rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21.5 11v3M6 11v3M9 11v3"/>',
 gear:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
 presence:'<circle cx="12" cy="7.5" r="3"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/>',
 vacuum:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><path d="M7.2 6.8 8.6 8.2"/>',
 media:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
 switch:'<path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/>',
 bolt:'<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
 cloud:'<path d="M7 18h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 18Z"/>',
 partly:'<path d="M8 4.5V3M3.5 8H2M4.8 4.8l-1-1M12.2 4.8l1-1"/><path d="M5.6 10.6A3.5 3.5 0 0 1 11.4 7"/><path d="M9 20h8.5a3.5 3.5 0 0 0 .4-7 4.8 4.8 0 0 0-9.2 1.3A2.9 2.9 0 0 0 9 20Z"/>',
 rain:'<path d="M7 15h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 15Z"/><path d="M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5"/>',
 snow:'<path d="M7 15h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 15Z"/><path d="M8 19h.01M12 19h.01M16 19h.01M10 21.5h.01M14 21.5h.01"/>',
 storm:'<path d="M7 15h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 15Z"/><path d="m12 15-2 3.5h3L11 22"/>',
 fog:'<path d="M4 10h16M6 14h12M8 18h8"/>',
 wind:'<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3"/>',
 alert:'<path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17h.01"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 2.7 2.7L16 9.5"/>',
 room:'<path d="M4 4h16v16H4z"/><path d="M4 12h6v8"/>',
 pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',
 dot:'<circle cx="12" cy="12" r="3"/>'
};
const icon=(n,c='')=>`<svg class="i ${c}" viewBox="0 0 24 24">${IC[n]||IC.dot}</svg>`;

/* ---------- model setup ---------- */
const levels=new Map(model.levels.map(l=>[l.id,l]));
/* Floors are the levels that have rooms, bottom to top. Other levels (attic, patio) belong to the floor below them. */
const zOf=id=>levels.get(id)?.z??0;
const FLOORS=(()=>{const ids=[...new Set(model.rooms.filter(r=>!r.aggregate).map(r=>r.level))].filter(id=>levels.has(id));
 return(ids.length?ids:model.levels.map(l=>l.id)).sort((a,b)=>zOf(a)-zOf(b))})();
const GROUND=FLOORS.reduce((best,id)=>Math.abs(zOf(id))<Math.abs(zOf(best))?id:best,FLOORS[0]);
const TOP=FLOORS[FLOORS.length-1];
const floorByKey=new Map(FLOORS.map(id=>[String(id),id]));
const floorUnder=new Map(model.levels.map(l=>[l.id,FLOORS.includes(l.id)?l.id:(FLOORS.filter(id=>zOf(id)<=l.z+3).pop()??FLOORS[0])]));
const zMain=zOf(GROUND),zBase=zOf(FLOORS[0]);
const findFloor=name=>{const n=String(name??'').trim().toLowerCase();if(!n)return null;if(floorByKey.has(String(name)))return floorByKey.get(String(name));
 if(n==='main')return GROUND;if(n==='base'||n==='basement')return FLOORS[0];return FLOORS.find(id=>levels.get(id).name.toLowerCase()===n)??null};
const ifcRooms=model.rooms.filter(r=>!r.aggregate), refRooms=model.referenceRooms||[];
const allRooms=[...ifcRooms,...refRooms];
const roomById=new Map(allRooms.map(r=>[String(r.id),r]));
for(const r of allRooms){
 r.key=String(r.id);
 if(r.bounds){r.sx=r.bounds[1][0]-r.bounds[0][0];r.sy=r.bounds[1][1]-r.bounds[0][1]}else{r.sx=r.sy=10}
 r.size=Math.max(r.sx,r.sy);
}
const ZONE={living:'#5B8CFF',kitchen:'#E0B040',dining:'#58B87A',bedroom:'#A48BFF',bath:'#36C2D9',utility:'#8FA3B8',circulation:'#6B7A8C',other:'#7D8896'};
const zoneOf=r=>r.zone||(/bed/i.test(r.name)?'bedroom':/bath/i.test(r.name)?'bath':/kitchen|living|family|den|bar/i.test(r.name)?'living':/shop|laundry|garage|back/i.test(r.name)?'utility':/hall/i.test(r.name)?'circulation':'other');
const floorName=lv=>levels.get(lv)?.name||'';

/* geometry buffer: model + room fills + room outlines + ground */
const raw=Uint8Array.from(atob(model.vertices),ch=>ch.charCodeAt(0));
const baseVerts=new Int16Array(raw.buffer);
const extra=[];let vOff=baseVerts.length/3;
const Q=v=>Math.round(v/model.scale);
for(const r of ifcRooms){
 const fp=r.footprint;r.fStart=vOff;r.fCount=fp.length;
 for(const p of fp)extra.push(Q(p[0]),Q(p[1]),Q(p[2]+.02));vOff+=fp.length;
 const key=p=>Math.round(p[0]*50)+','+Math.round(p[1]*50),edges=new Map();
 for(let j=0;j+2<fp.length;j+=3)for(let k=0;k<3;k++){const a=fp[j+k],b=fp[j+(k+1)%3],ka=key(a),kb=key(b);if(ka===kb)continue;const e=ka<kb?ka+'|'+kb:kb+'|'+ka,x=edges.get(e);if(x)x.n++;else edges.set(e,{n:1,a,b})}
 r.eStart=vOff;let n=0;for(const e of edges.values())if(e.n===1){extra.push(Q(e.a[0]),Q(e.a[1]),Q(e.a[2]+.06),Q(e.b[0]),Q(e.b[1]),Q(e.b[2]+.06));n+=2}
 r.eCount=n;vOff+=n;
}
const GR=110,groundStart=vOff;extra.push(Q(-GR),Q(-GR),0,Q(GR),Q(-GR),0,Q(GR),Q(GR),0,Q(-GR),Q(-GR),0,Q(GR),Q(GR),0,Q(-GR),Q(GR),0);vOff+=6;
const verts=new Int16Array(baseVerts.length+extra.length);verts.set(baseVerts);verts.set(extra,baseVerts.length);

/* ---------- WebGL ---------- */
const cv=$('scene');
const gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:false});
if(!gl){const e=$('err');e.style.display='grid';e.innerHTML='<div><h2>3D view unavailable</h2><p>This browser has WebGL 2 turned off. Try Chrome, Edge, Safari 15+ or Firefox with hardware acceleration on.</p></div>';throw Error('WebGL2 unavailable')}
const VS=`#version 300 es
in vec3 a_pos;uniform mat4 u_vp;uniform float u_scale;uniform vec3 u_off;out vec3 v_pos;out vec3 v_w;
void main(){v_pos=a_pos*u_scale;v_w=v_pos+u_off;gl_Position=u_vp*vec4(v_w,1.);}`;
const FS=`#version 300 es
precision highp float;in vec3 v_pos;in vec3 v_w;
uniform int u_mode;uniform vec3 u_color;uniform float u_alpha;uniform float u_cut,u_low,u_high,u_floor;
uniform vec3 u_view;uniform vec3 u_cap;uniform float u_capOn;
uniform vec4 u_glow[4];uniform vec3 u_gcol[4];uniform int u_gn;uniform float u_pulse,u_time;
uniform vec3 u_grid;uniform vec2 u_ext;uniform float u_shadow;uniform int u_sectionEnabled;uniform float u_sectionHeight;
out vec4 o;
void main(){
 if(u_sectionEnabled==1 && u_mode!=2 && v_w.z>u_sectionHeight)discard;
 if(u_mode==0){
  if(v_pos.z>u_cut||v_pos.z<u_low||v_pos.z>u_high)discard;
  vec3 n=normalize(cross(dFdx(v_w),dFdy(v_w)));if(dot(n,u_view)<0.)n=-n;
  float hemi=.5+.5*n.z;
  float k=max(dot(n,normalize(vec3(-.45,-.65,.78))),0.),f=max(dot(n,normalize(vec3(.7,.4,.25))),0.);
  float lit=.42+.24*hemi+.36*k+.12*f;
  float ao=mix(1.,mix(.62,1.,smoothstep(0.,2.8,v_pos.z-u_floor)),1.-abs(n.z));
  vec3 c=u_color*lit*ao;
  if(u_capOn>.5&&!gl_FrontFacing)c=u_cap;
  o=vec4(c,u_alpha);
 }else if(u_mode==1){
  vec3 c=u_color;float a=u_alpha;
  for(int i=0;i<4;i++){if(i>=u_gn)break;float d=length(v_pos.xy-u_glow[i].xy)/u_glow[i].z;float g=1.-smoothstep(0.,1.,d);g=g*g*u_glow[i].w;c=mix(c,u_gcol[i],clamp(g*1.25,0.,1.));a+=g*.62;}
  a*=1.+u_pulse*(.55*sin(u_time*2.6)-.1);
  o=vec4(c,clamp(a,0.,.92));
 }else if(u_mode==2){
  vec2 p=v_w.xy;vec2 g1=p/4.,g2=p/20.;
  vec2 a1=abs(fract(g1-.5)-.5)/fwidth(g1),a2=abs(fract(g2-.5)-.5)/fwidth(g2);
  float l1=1.-min(min(a1.x,a1.y),1.),l2=1.-min(min(a2.x,a2.y),1.);
  float fade=1.-smoothstep(.2,1.,length(p)/95.);
  float sh=1.-smoothstep(.5,1.4,length(p/u_ext));
  float ag=(l1*.07+l2*.13)*fade,as=sh*u_shadow;
  o=vec4(mix(vec3(0.),u_grid,ag/(ag+as+1e-4)),clamp(ag+as,0.,1.));
 }else{
  o=vec4(u_color,u_alpha);
 }
}`;
function sh(t,s){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x}
const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const U={};for(const n of['u_vp','u_scale','u_off','u_mode','u_color','u_alpha','u_cut','u_low','u_high','u_floor','u_view','u_cap','u_capOn','u_glow','u_gcol','u_gn','u_pulse','u_time','u_grid','u_ext','u_shadow','u_sectionEnabled','u_sectionHeight'])U[n]=gl.getUniformLocation(prog,n);
const vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
const aPos=gl.getAttribLocation(prog,'a_pos');gl.enableVertexAttribArray(aPos);gl.vertexAttribPointer(aPos,3,gl.SHORT,false,0,0);
gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
gl.uniform1f(U.u_scale,model.scale);gl.uniform2f(U.u_ext,(model.bounds[1][0]-model.bounds[0][0])/2,(model.bounds[1][1]-model.bounds[0][1])/2);

const PAL={
 dark:{wall:[.86,.87,.89],slab:[.30,.34,.40],door:[.60,.49,.39],window:[.42,.66,.82],roof:[.28,.32,.38],ceiling:[.78,.80,.83],stairs:[.62,.65,.69],furniture:[.50,.53,.58],structure:[.46,.51,.57],services:[.24,.62,.68],finish:[.74,.76,.79],other:[.6,.63,.66],cap:[.16,.19,.23],grid:[.62,.72,.85],shadow:.55,line:[1,1,1],lineA:.16},
 light:{wall:[.97,.97,.98],slab:[.80,.83,.87],door:[.70,.58,.46],window:[.52,.72,.86],roof:[.40,.46,.53],ceiling:[.90,.91,.92],stairs:[.78,.80,.83],furniture:[.70,.67,.62],structure:[.60,.65,.70],services:[.30,.62,.70],finish:[.88,.89,.90],other:[.75,.77,.79],cap:[.30,.36,.43],grid:[.30,.42,.58],shadow:.16,line:[.07,.13,.2],lineA:.22}
};
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

/* ---------- app state ---------- */
const hashOpts=Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
const general=defaultConfig.general;let METRIC=general.units==='metric';
let haUnit=null;const FT_M=.3048,areaUnit=()=>METRIC?'m²':'ft²',fmtArea=a=>METRIC?Math.round(a*FT_M*FT_M).toLocaleString():Math.round(a).toLocaleString();
let theme=hashOpts.theme||LS.get('theme',null)||(general.theme!=='auto'?general.theme:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');
let mode=(()=>{for(const m of[hashOpts.floor,LS.get('mode',null),general.startFloor]){if(m==='whole')return'whole';const f=findFloor(m);if(f!=null)return String(f)}return FLOORS.length>1?'whole':String(GROUND)})();
let layer=hashOpts.layer||LS.get('layer',null);let layerChosen=!!layer;layer=layer||general.startLayer||'lights';
const opt=Object.assign({roof:false,cut:true,furniture:true,systems:false,labels:true,refs:true,explode:true,orbit:false,ids:false},LS.get('opt',{}));
if(hashOpts.orbit)opt.orbit=hashOpts.orbit==='1';
let config=defaultConfig,liveStates={},states={},connected=false,reason='',demo=hashOpts.demo==='1'||defaultConfig.demoConfig,lastOk=0,firstLoad=true;
let selected=null,hovered=null,hist=null,sess=[],demoCache=null;
const cam={yaw:-.85,pitch:.87,zoom:1,pan:[0,0,0]},tgt={yaw:-.85,pitch:.87,zoom:1,pan:[0,0,0]};
let isPlan=hashOpts.view==='plan',explode=mode==='whole'&&opt.explode&&!opt.roof?1:0,vp=null,VX=[1,0,0],VY=[0,1,0],halfW=40,lastInput=performance.now(),dirty=true,CX=0,CY=0;
const EXP_FLOOR=17,EXP_EXTRA=6;let SC=[0,0];

/* ---------- camera ---------- */
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n)};
function mul(a,b){const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
function look(eye,t){const z=unit(sub(eye,t)),x=unit(cross([0,0,1],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
const lvOff=lv=>{if(mode!=='whole'||!explode)return 0;const f=floorUnder.get(lv)??GROUND;return((FLOORS.indexOf(f)-FLOORS.indexOf(GROUND))*EXP_FLOOR+(zOf(lv)-zOf(f)>6?EXP_EXTRA:0))*explode};
function baseTarget(){if(mode!=='whole')return[SC[0],SC[1],zOf(curLevel())+2];return[SC[0],SC[1],(zBase+lvOff(FLOORS[0])+zOf(TOP)+lvOff(TOP))/2+3]}
function sceneExtent(){
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const o of model.objects){if(!['wall','slab'].includes(o.category)||!objVisible(o))continue;x0=Math.min(x0,o.bounds[0][0]);y0=Math.min(y0,o.bounds[0][1]);x1=Math.max(x1,o.bounds[1][0]);y1=Math.max(y1,o.bounds[1][1])}
 if(x0<x1)SC=[(x0+x1)/2,(y0+y1)/2];
 const t=baseTarget();let R=10,H=2;
 for(const o of model.objects){if(!['wall','slab','roof','door','window','stairs'].includes(o.category)||!objVisible(o))continue;const z=lvOff(o.level),a=o.bounds[0],b=o.bounds[1],[lo,hi]=zRange(o);
  for(const x of[a[0],b[0]])for(const y of[a[1],b[1]])R=Math.max(R,Math.hypot(x-t[0],y-t[1])*(cv.clientWidth<cv.clientHeight?1:.86));
  H=Math.max(H,Math.abs(Math.max(a[2],lo)+z-t[2]),Math.abs(Math.min(b[2],hi)+z-t[2]))}
 return[R,H];
}
let extCache=null,extKey='';
function computeVP(){
 const k=mode+'|'+explode.toFixed(3)+'|'+opt.roof+'|'+opt.cut+'|'+(cv.clientWidth<cv.clientHeight);if(k!==extKey){extCache=sceneExtent();extKey=k}
 const [R,H]=extCache,t0=baseTarget(),t=t0.map((q,i)=>q+cam.pan[i]);
 const vz=[Math.cos(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch)];
 VX=unit(cross([0,0,1],vz));VY=cross(vz,VX);
 const W=cv.clientWidth||1,Hh=cv.clientHeight||1,ratio=W/Hh;
 const padL=document.body.classList.contains('hide-left')||W<860?0:276;
 let padR=document.body.classList.contains('hide-right')||W<860?0:364,padT=0,padB=0;
 const align=$('vacuum-alignment');
 if(align&&!align.hidden){
  const rect=align.getBoundingClientRect();
  if(W<=860&&!(Hh<=580&&W>Hh)){padT=Math.min(100,Hh*.15);padB=Math.max(0,Hh-rect.top);}
  else padR=Math.min(W*.55,rect.width+24);
 }
 const frac=Math.max(.45,(W-padL-padR)/W),vfrac=Math.max(.32,(Hh-padT-padB)/Hh),vh=R*Math.sin(cam.pitch)+H*Math.cos(cam.pitch);
 let w=Math.max(R/frac,vh*ratio*1.18/vfrac)*1.04/cam.zoom,h=w/ratio;halfW=w;
 /* shift so the house sits centred in the unobstructed part of the scene */
 CX=W/2+(padL-padR)/2;CY=Hh/2+.03*Hh+(padT-padB)/2;
 const eye=t.map((v,i)=>v+vz[i]*150);
 const P=new Float32Array([1/w,0,0,0,0,1/h,0,0,0,0,-.001,0,(padL-padR)/W,1-2*CY/Hh,0,1]);
 gl.uniform3fv(U.u_view,vz);
 return mul(P,look(eye,t));
}
function project(p){const x=vp[0]*p[0]+vp[4]*p[1]+vp[8]*p[2]+vp[12],y=vp[1]*p[0]+vp[5]*p[1]+vp[9]*p[2]+vp[13];return[(x+1)*cv.clientWidth/2,(1-y)*cv.clientHeight/2]}

/* ---------- visibility ---------- */
const curLevel=()=>mode==='whole'?GROUND:floorByKey.get(mode)??GROUND;
function zRange(o){
 if(mode==='whole')return[-1e4,1e4];
 const lv=curLevel(),i=FLOORS.indexOf(lv),z=zOf(lv);
 return[z-(i===0?1.6:1.1),i<FLOORS.length-1?zOf(FLOORS[i+1])-.1:z+(levels.get(lv).height||8)+.15];
}
function objVisible(o){
 const g=o.category;if(g==='site'||g==='other')return false;
 if(g==='roof'&&!opt.roof)return false;
 if(g==='ceiling'&&!(opt.roof&&mode==='whole'))return false;
 if(g==='furniture'&&!opt.furniture)return false;
 if((g==='structure'||g==='services')&&!opt.systems)return false;
 if(mode!=='whole'){
  const z=levels.get(curLevel()).z,[lo,hi]=zRange(o);
  if(g==='slab'&&o.bounds[1][2]>z+1)return false;
  if(o.bounds[1][2]<lo||o.bounds[0][2]>hi)return false;
  if(o.level!==curLevel()&&!['wall','slab','stairs','roof','structure','finish'].includes(g))return false;
 }
 return true;
}
const CUTCAT=new Set(['wall','door','window','finish','stairs']);
function cutFor(o){
 if(!opt.cut||!CUTCAT.has(o.category))return 1e4;
 if(mode==='whole'){if(opt.roof)return 1e4;const lz=FLOORS.includes(o.level)?zOf(o.level):null;return lz==null?1e4:lz+3.8}
 return levels.get(curLevel()).z+3.8;
}
function roomVisible(r){
 if(r.reference&&!opt.refs)return false;
 if(mode==='whole')return !(opt.roof&&r.level===TOP&&explode<.5);
 return r.level===curLevel();
}

/* ---------- HA state helpers ---------- */
const ONS=new Set(['on','home','occupied','detected','open']);
const get=id=>states[id]||null;
const usable=s=>!!s&&s.state!=null&&!['unknown','unavailable'].includes(s.state);
const pretty=x=>x==null?'—':String(x).replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
function tempUnitPref(){if(general.temperature!=='auto')return general.temperature;if(haUnit&&!demo)return haUnit;for(const id of Object.keys(states)){const u=states[id]?.attributes?.temperature_unit||states[id]?.attributes?.unit_of_measurement;if(u&&/°?C$/.test(u))return'C';if(u&&/°?F$/.test(u))return'F'}return'F'}
let TU='F';
const toF=(v,u)=>u&&/C/.test(u)?v*9/5+32:v;
const fmtT=(f,d=1)=>{if(f==null||!isFinite(f))return'—';const v=TU==='C'?(f-32)*5/9:f;return v.toFixed(d).replace(/\.0$/,'')+'°'};
function ago(iso){if(!iso)return'';const t=Date.parse(iso);if(!t)return'';let s=Math.max(0,(Date.now()-t)/1000);if(s<60)return'now';if(s<3600)return Math.round(s/60)+'m';if(s<86400)return Math.round(s/3600)+'h';return Math.round(s/86400)+'d'}
function agoLong(iso){const a=ago(iso);return!a?'':a==='now'?'just now':a+' ago'}
function groups(r){if(!r)return[];return(r.haAreas||[]).map(a=>({area:a,devices:(config.roomDevices[a]||[]).map(d=>({id:d[0],name:d[1],kind:d[2],area:a}))})).filter(g=>g.devices.length)}
function devices(r){const m=new Map();for(const g of groups(r))for(const d of g.devices)if(!m.has(d.id))m.set(d.id,d);return[...m.values()]}
function isActive(d,s){if(!usable(s))return false;const v=s.state;
 if(d.kind==='light'||d.kind==='switch'||d.kind==='fan')return v==='on';
 if(d.kind==='presence'||d.kind==='contact')return ONS.has(v);
 if(d.kind==='cover')return v!=='closed';
 if(d.kind==='player')return['playing','paused','on','buffering'].includes(v);
 if(d.kind==='lock')return v!=='locked';
 if(d.kind==='vacuum')return['cleaning','returning'].includes(v);
 if(d.kind==='media')return!/^(power ?off|off|idle|standby)$/i.test(v);
 if(d.kind==='climate')return['heating','cooling','drying','fan'].includes(s.attributes?.hvac_action);
 return false}
function roomLights(r){const ds=devices(r).filter(d=>d.kind==='light'),ss=ds.map(d=>({d,s:get(d.id)})).filter(x=>usable(x.s));return{mapped:ds.length,known:ss.length,on:ss.filter(x=>x.s.state==='on'),list:ss}}
function roomLux(r){
 const ds=devices(r).filter(d=>d.kind==='illuminance');
 const valid=ds.map(d=>({d,s:get(d.id)})).filter(x=>usable(x.s)&&Number.isFinite(Number(x.s.state)));
 return {mapped:ds.length, known:valid.length, value:valid.length?valid.reduce((v,x)=>v+Number(x.s.state),0)/valid.length:null, list:valid};
}
function luxColor(v){if(v<20)return '#355DAA';if(v<40)return '#4684DB';if(v<60)return '#3DD6A0';if(v<85)return '#FFB547';return '#F2E9A0'}
function roomTemp(r){const vals=[];let mapped=false;
 for(const g of groups(r)){const c=g.devices.filter(d=>d.kind==='temperature'||d.kind==='climate').sort((a,b)=>(a.kind==='temperature'?0:1)-(b.kind==='temperature'?0:1));mapped=mapped||c.length>0;
  for(const d of c){const s=get(d.id);if(!usable(s))continue;const v=d.kind==='climate'?s.attributes?.current_temperature:Number(s.state);if(v==null||!isFinite(Number(v)))continue;vals.push(toF(Number(v),s.attributes?.temperature_unit||s.attributes?.unit_of_measurement));break}}
 if(!vals.length)return{mapped,v:null};const lo=Math.min(...vals),hi=Math.max(...vals);return{mapped,v:vals.reduce((a,b)=>a+b,0)/vals.length,lo,hi,n:vals.length}}
function roomHum(r){const ds=devices(r).filter(d=>d.kind==='humidity'),v=ds.map(d=>get(d.id)).filter(usable).map(s=>Number(s.state)).filter(isFinite);
 if(!v.length){const cl=devices(r).filter(d=>d.kind==='climate').map(d=>get(d.id)?.attributes?.current_humidity).filter(x=>x!=null);if(cl.length)return{mapped:true,v:Number(cl[0])}}
 return{mapped:ds.length>0,v:v.length?v.reduce((a,b)=>a+b,0)/v.length:null}}
function roomOcc(r){const ds=devices(r).filter(d=>d.kind==='presence'),ss=ds.map(d=>get(d.id)).filter(usable);if(!ss.length)return{mapped:ds.length>0,occ:null};
 const on=ss.filter(s=>ONS.has(s.state));const ref=(on.length?on:ss).map(s=>s.last_changed).filter(Boolean).sort().pop();return{mapped:true,occ:on.length>0,since:ref}}
function roomThermo(r){const d=devices(r).find(d=>d.kind==='climate');if(!d)return null;const s=get(d.id);return usable(s)?{d,s}:{d,s:null}}

/* colors */
const TSTOPS=[[60,'#4E8BFF'],[65,'#3EC6E0'],[69,'#3DD6A0'],[73,'#FFC24D'],[78,'#FF6B5A']];
function tempColor(f){if(f<=TSTOPS[0][0])return TSTOPS[0][1];for(let i=1;i<TSTOPS.length;i++)if(f<=TSTOPS[i][0]){const[a,ca]=TSTOPS[i-1],[b,cb]=TSTOPS[i],t=(f-a)/(b-a),A=hexRGB(ca),B=hexRGB(cb);return'#'+A.map((x,j)=>Math.round((x+(B[j]-x)*t)*255).toString(16).padStart(2,'0')).join('')}return TSTOPS[TSTOPS.length-1][1]}
function lightRGB(s){const a=s?.attributes||{};if(Array.isArray(a.rgb_color)&&a.rgb_color.length===3)return a.rgb_color.map(x=>x/255);
 if(a.color_temp_kelvin){const k=clamp(a.color_temp_kelvin,1800,6500),t=(k-1800)/4700;return[1,.72+.24*t,.42+.53*t]}return[1,.77,.42]}
const NODATA='#46505C';
function roomStyle(r){
 /* returns {color, alpha, pulse, glows:[{x,y,rad,int,col}]} for the active layer */
 const sel=selected===r,hov=hovered===r,boost=(sel?.14:0)+(hov?.08:0);
 if(layer==='cameras')return sel||hov?{color:'#51B7EA',alpha:sel?.27:.09}:{color:'#51B7EA',alpha:.07};
 if(layer==='vacuum')return sel||hov?{color:'#34CBB4',alpha:sel?.15:.07}:null;
 if(layer==='model')return sel||hov?{color:'#FF7A45',alpha:sel?.30:.14}:null;
 if(layer==='zones')return{color:ZONE[zoneOf(r)],alpha:.34+boost};
 if(layer==='lights'){const L=roomLights(r);if(!L.mapped||!L.known)return{color:NODATA,alpha:.14+boost};
  if(!L.on.length)return{color:'#5E6875',alpha:.16+boost};
  const anchors=new Map();
  for(const {d,s} of L.on){const a=anchorFor(r,d.area),k=a.join(',');const br=s.attributes?.brightness!=null?clamp(s.attributes.brightness/255,.15,1):1,c=lightRGB(s);
   const x=anchors.get(k)||{x:a[0],y:a[1],int:0,col:[0,0,0],n:0};x.int=Math.max(x.int,br);x.col=x.col.map((v,i)=>v+c[i]);x.n++;anchors.set(k,x)}
  const glows=[...anchors.values()].slice(0,4).map(g=>({x:g.x,y:g.y,rad:clamp(r.size*(anchors.size>1?.36:.6),7,16),int:.55+.45*g.int,col:g.col.map(v=>v/g.n)}));
  return{color:'#FFB547',alpha:.16+boost,glows}}
 if(layer==='lux'){const X=roomLux(r);return X.value==null?{color:NODATA,alpha:.14+boost}:{color:luxColor(X.value),alpha:.32+boost}}
 if(layer==='climate'){const T=roomTemp(r);if(T.v==null)return{color:NODATA,alpha:.14+boost};return{color:tempColor(T.v),alpha:.42+boost}}
 if(layer==='presence'){const P=roomOcc(r);if(P.occ==null)return{color:NODATA,alpha:.14+boost};return P.occ?{color:'#3DD6B0',alpha:.36+boost,pulse:1}:{color:'#5E6875',alpha:.16+boost}}
 return null;
}
const swatchColor=r=>{const s=roomStyle(r);return s?.color||ZONE[zoneOf(r)]};
function anchorFor(r,area){
 if((r.haAreas||[]).length>1){const ref=refRooms.find(x=>x.level===r.level&&(x.haAreas||[]).includes(area));if(ref)return ref.position}
 return r.position;
}

/* ---------- unified architectural + Matterport Z section ---------- */
const SECTION_KEY='section.v75';
const SECTION_DEFAULT={enabled:false,target:'both',percent:34};
let section={...SECTION_DEFAULT,...LS.get(SECTION_KEY,{})};
if(!['both','glb','arch'].includes(section.target))section.target='both';
section.percent=clamp(Number(section.percent)||34,0,100);
function sectionRange(){
 let a=Number(model.bounds[0][2]),b=Number(model.bounds[1][2]);
 if(mpExtent && mpConfig && mpConfig.enabled){
  const zs=mpExtent.bounds.map(bb=>(bb[2]-mpExtent.center[2])*(Number(mpConfig.scale)||1)+(Number(mpConfig.z)||0));
  a=Math.min(a,...zs);b=Math.max(b,...zs);
 }
 if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a)return [zBase-2,zMain+10];
 return [a-.5,b+.5];
}
function sectionHeight(){const [a,b]=sectionRange();return a+(b-a)*section.percent/100}
function sectionSave(){LS.set(SECTION_KEY,section);dirty=true}
function sectionTarget(which){return section.enabled&&(section.target==='both'||section.target===which)}
function sectionToZ(z){const [a,b]=sectionRange();section.percent=clamp(Math.round(1000*(z-a)/(b-a))/10,0,100);section.enabled=true;sectionSave();sectionSync()}
function sectionSync(){
 const toggle=$('section-enabled'),height=$('section-height'),pct=$('section-pct'),elev=$('section-elev'),targets=$('section-target');
 if(toggle)toggle.checked=section.enabled;
 if(height){height.value=section.percent;height.disabled=!section.enabled}
 if(pct)pct.textContent=section.percent.toFixed(1)+'%';
 if(elev)elev.textContent='Z '+sectionHeight().toFixed(2)+' model units';
 if(targets)targets.value=section.target;
}
function sectionInit(){
 $('section-enabled').addEventListener('change',e=>{section.enabled=e.target.checked;sectionSave();sectionSync()});
 $('section-height').addEventListener('input',e=>{section.percent=Number(e.target.value);sectionSave();sectionSync()});
 $('section-target').addEventListener('change',e=>{section.target=e.target.value;sectionSave();sectionSync()});
 $('section-full').onclick=()=>{section.enabled=false;sectionSave();sectionSync()};
 for(const id of[...FLOORS].reverse()){const b=document.createElement('button');b.type='button';b.textContent=floorName(id)+' cut';b.onclick=()=>sectionToZ(zOf(id)+3.8);$('section-floors').append(b)}
 sectionSync();
}
/* ---------- render ---------- */
let tNow=0;
function draw(){
 const dpr=Math.min(devicePixelRatio||1,2),W=Math.round(cv.clientWidth*dpr),H=Math.round(cv.clientHeight*dpr);
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 vp=computeVP();gl.uniformMatrix4fv(U.u_vp,false,vp);
 gl.uniform1i(U.u_sectionEnabled,sectionTarget('arch')?1:0);
 gl.uniform1f(U.u_sectionHeight,sectionHeight());
 const P=PAL[theme];gl.uniform1f(U.u_time,tNow/1000);gl.uniform1f(U.u_pulse,0);gl.uniform1i(U.u_gn,0);
 /* ground */
 const gz=mode!=='whole'?zOf(curLevel())-(curLevel()===FLOORS[0]?.7:1.2):zBase-.7+lvOff(FLOORS[0]);
 gl.depthMask(false);gl.uniform1i(U.u_mode,2);gl.uniform3f(U.u_off,0,0,gz);gl.uniform3fv(U.u_grid,P.grid);gl.uniform1f(U.u_shadow,P.shadow);gl.drawArrays(gl.TRIANGLES,groundStart,6);gl.depthMask(true);
 /* model */
 gl.uniform1i(U.u_mode,0);gl.uniform1f(U.u_alpha,1);gl.uniform3fv(U.u_cap,P.cap);
 let lo=-1e4,hi=1e4;if(mode!=='whole'){[lo,hi]=zRange()}
 gl.uniform1f(U.u_low,lo);gl.uniform1f(U.u_high,hi);
 for(const o of model.objects){if(!objVisible(o))continue;const c=cutFor(o);
  gl.uniform1f(U.u_cut,c);gl.uniform1f(U.u_capOn,c<1e3?1:0);gl.uniform1f(U.u_floor,levels.get(o.level)?.z??0);gl.uniform3f(U.u_off,0,0,lvOff(o.level));gl.uniform3fv(U.u_color,P[o.category]||P.other);gl.drawArrays(gl.TRIANGLES,o.start,o.count)}
 /* room fills */
 gl.depthMask(false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-2);gl.uniform1i(U.u_mode,1);
 let anim=false;
 for(const r of ifcRooms){if(!roomVisible(r)||!r.fCount)continue;const st=roomStyle(r);if(!st)continue;
  gl.uniform3f(U.u_off,0,0,lvOff(r.level));gl.uniform3fv(U.u_color,hexRGB(st.color));gl.uniform1f(U.u_alpha,st.alpha);
  const pulse=(st.pulse?1:0)+(selected===r?.35:0);gl.uniform1f(U.u_pulse,Math.min(pulse,1));if(pulse)anim=true;
  const gs=st.glows||[];gl.uniform1i(U.u_gn,gs.length);
  if(gs.length){const a=new Float32Array(16),b=new Float32Array(12);gs.forEach((g,i)=>{a.set([g.x,g.y,g.rad,g.int],i*4);b.set(g.col,i*3)});gl.uniform4fv(U.u_glow,a);gl.uniform3fv(U.u_gcol,b)}
  gl.drawArrays(gl.TRIANGLES,r.fStart,r.fCount)}
 gl.disable(gl.POLYGON_OFFSET_FILL);gl.uniform1i(U.u_gn,0);gl.uniform1f(U.u_pulse,0);
 /* outlines */
 gl.uniform1i(U.u_mode,3);
 for(const r of ifcRooms){if(!roomVisible(r)||!r.eCount)continue;const s=selected===r,h=hovered===r;
  gl.uniform3f(U.u_off,0,0,lvOff(r.level));gl.uniform3fv(U.u_color,s?hexRGB('#FF7A45'):P.line);gl.uniform1f(U.u_alpha,s?1:h?P.lineA*2.6:P.lineA);gl.drawArrays(gl.LINES,r.eStart,r.eCount)}
 gl.depthMask(true);
 mpRender();
 placePins();
 placeCameraPins();
 flightRender();
 const vacAnim=vacRender();vacPlaceHandle();return vacAnim||anim;
}

/* ---------- pins ---------- */
const pins=new Map();
for(const r of allRooms){
 const el=document.createElement('button');el.className='pin'+(r.reference?' ref':'');el.type='button';
 el.innerHTML=(r.reference?'':'<i class="pd"></i>')+'<span class="pn"></span><span class="pb"></span>';el.querySelector('.pn').textContent=r.name;
 el.addEventListener('click',e=>{e.stopPropagation();selectRoom(r)});el.addEventListener('dblclick',e=>{e.stopPropagation();selectRoom(r,true)});
 el.addEventListener('pointerenter',()=>{hovered=r.reference?null:r;dirty=true});el.addEventListener('pointerleave',()=>{if(hovered===r){hovered=null;dirty=true}});
 const ln=document.createElement('div');ln.className='leader';const an=document.createElement('div');an.className='anchor';
 $('pins').append(ln,an,el);pins.set(r.key,{el,ln,an,r});
}
function paintPins(){
 for(const {el,r} of pins.values()){
  el.classList.toggle('sel',selected===r);
  const pd=el.querySelector('.pd');if(pd)pd.style.background=swatchColor(r);
  const pb=el.querySelector('.pb');let h='';
  if(!r.reference){
   if(layer==='climate'){const T=roomTemp(r);if(T.v!=null)h=`<span>${fmtT(T.v,0)}</span>`}
   else if(layer==='lux'){const X=roomLux(r);if(X.value!=null)h=`<span>${Math.round(X.value)} lx</span>`}
   else{const L=roomLights(r),O=roomOcc(r);if(L.on.length)h+=`<span class="l">${icon('light')}</span>`+(L.on.length>1?`<span class="l">${L.on.length}</span>`:'');if(O.occ)h+=`<span class="o">${icon('presence')}</span>`}
  }
  if(pb.innerHTML!==h)pb.innerHTML=h;
 }
}
function placePins(){
 const W=cv.clientWidth,H=cv.clientHeight,taken=[];
 const list=[...pins.values()].sort((a,b)=>(b.r===selected)-(a.r===selected)||(a.r.reference?1:0)-(b.r.reference?1:0)||b.r.size-a.r.size);
 for(const p of list){
  const {el,ln,an,r}=p;let show=roomVisible(r)&&(r.reference?opt.refs:opt.labels);
  if(show&&r.reference&&mode==='whole'&&explode<.5)show=false;
  if(!show){el.style.display=ln.style.display=an.style.display='none';continue}
  el.style.display='';const pos=[r.position[0],r.position[1],r.position[2]+lvOff(r.level)];const [x,y]=project(pos);
  const w=el.offsetWidth||80,h=el.offsetHeight||22;let ok=false,dx=0,dy=0;
  for(const i of[0,-1,1,-2,2,-3,3]){const xx=clamp(x,w/2+6,W-w/2-6),yy=clamp(y+i*(h+5),90+h/2,H-80-h/2),b=[xx-w/2-3,yy-h/2-2,xx+w/2+3,yy+h/2+2];
   if(!taken.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1])){taken.push(b);dx=xx-x;dy=yy-y;ok=true;break}}
  if(!ok||x<-50||x>W+50||y<-50||y>H+50){el.style.display=ln.style.display=an.style.display='none';continue}
  el.style.transform=`translate(${x+dx}px,${y+dy}px) translate(-50%,-50%)`;
  const d=Math.hypot(dx,dy);
  if(d>12){ln.style.display=an.style.display='block';ln.style.width=d+'px';ln.style.transform=`translate(${x}px,${y}px) rotate(${Math.atan2(dy,dx)}rad)`;an.style.transform=`translate(${x}px,${y}px)`}else{ln.style.display=an.style.display='none'}
 }
}

/* ---------- picking ---------- */
function inTri(x,y,a,b,c){const d=(p,q,r)=>(p[0]-r[0])*(q[1]-r[1])-(q[0]-r[0])*(p[1]-r[1]);const P=[x,y],d1=d(P,a,b),d2=d(P,b,c),d3=d(P,c,a);return!((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0))}
function pickAt(x,y){
 if(!vp)return null;const hits=[];
 for(const r of ifcRooms){if(!roomVisible(r))continue;const oz=lvOff(r.level),fp=r.footprint;
  for(let j=0;j+2<fp.length;j+=3){const pr=p=>project([p[0],p[1],p[2]+oz]);if(inTri(x,y,pr(fp[j]),pr(fp[j+1]),pr(fp[j+2]))){hits.push(r);break}}}
 return hits.sort((a,b)=>(a.area||1e9)-(b.area||1e9))[0]||null;
}

/* ---------- interaction ---------- */
const ptrs=new Map();let drag=null,pinch=null,downAt=null,hoverQ=null;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);lastInput=performance.now();
 if(ptrs.size===1){downAt=[e.clientX,e.clientY,e.button];drag={x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===2||e.button===1||(e.pointerType==='mouse'&&e.ctrlKey)}}
 else if(ptrs.size===2){downAt=null;drag=null;const p=[...ptrs.values()];pinch={d:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),m:[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2]}}
 hideTip()});
function panBy(dx,dy){const s=2*halfW/cv.clientWidth;for(let i=0;i<3;i++){tgt.pan[i]+=-VX[i]*dx*s+VY[i]*dy*s;cam.pan[i]=tgt.pan[i]}}
cv.addEventListener('pointermove',e=>{
 if(!ptrs.has(e.pointerId)){if(e.pointerType==='mouse'){hoverQ=[e.clientX,e.clientY]}return}
 ptrs.set(e.pointerId,[e.clientX,e.clientY]);lastInput=performance.now();
 if(ptrs.size===2&&pinch){const p=[...ptrs.values()],d=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),m=[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2];
  zoomAt(m[0],m[1],d/pinch.d);panBy(m[0]-pinch.m[0],m[1]-pinch.m[1]);pinch={d,m};dirty=true;return}
 if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(downAt&&Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])>4)cv.classList.add('dragging');
 if(drag.pan)panBy(dx,dy);else{if(Math.abs(dx)+Math.abs(dy)>1&&isPlan){isPlan=false;syncViews()}tgt.yaw-=dx*.0085;tgt.pitch=clamp(tgt.pitch+dy*.0075,.2,1.565);cam.yaw=tgt.yaw;cam.pitch=tgt.pitch}
 drag.x=e.clientX;drag.y=e.clientY;dirty=true});
function endPtr(e){
 if(e.type==='pointerup'&&downAt&&ptrs.size===1&&Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])<5&&downAt[2]===0){const b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;if(!vacPick(x,y)){const r=pickAt(x,y);if(r)selectRoom(r)}}
 ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!ptrs.size){drag=null;downAt=null;cv.classList.remove('dragging')}}
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',endPtr);
cv.addEventListener('pointerleave',()=>{hoverQ=null;if(hovered){hovered=null;dirty=true}hideTip()});
cv.addEventListener('dblclick',e=>{const b=cv.getBoundingClientRect(),r=pickAt(e.clientX-b.left,e.clientY-b.top);if(r)selectRoom(r,true)});
cv.addEventListener('contextmenu',e=>e.preventDefault());
function zoomAt(x,y,f){const b=cv.getBoundingClientRect(),mx=x-b.left-CX,my=y-b.top-CY,s0=2*halfW/cv.clientWidth;
 const z1=clamp(tgt.zoom*f,.45,6),s1=s0*cam.zoom/z1;
 for(let i=0;i<3;i++){tgt.pan[i]+=VX[i]*mx*(s0-s1)-VY[i]*my*(s0-s1);cam.pan[i]=tgt.pan[i]}tgt.zoom=cam.zoom=z1}
cv.addEventListener('wheel',e=>{e.preventDefault();lastInput=performance.now();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)));dirty=true},{passive:false});

/* hover tooltip */
const tip=$('tip');let tipFor=null;
function hideTip(){tip.classList.remove('show');tipFor=null}
function showTip(r,x,y){
 if(tipFor!==r){tipFor=r;const L=roomLights(r),T=roomTemp(r),O=roomOcc(r),Hm=roomHum(r);let rows='';
  if(L.mapped)rows+=`<div class="r"><span>Lights</span><span>${L.known?(L.on.length?L.on.length+' on':'off'):'—'}</span></div>`;
  if(T.mapped)rows+=`<div class="r"><span>Temp</span><span>${fmtT(T.v)}</span></div>`;
  if(Hm.v!=null)rows+=`<div class="r"><span>Humidity</span><span>${Math.round(Hm.v)}%</span></div>`;
  if(O.mapped)rows+=`<div class="r"><span>Presence</span><span>${O.occ==null?'—':O.occ?'Occupied':'Clear'}</span></div>`;
  if(!rows)rows=`<div class="r"><span>${devices(r).length?devices(r).length+' devices':'No devices linked'}</span><span></span></div>`;
  tip.innerHTML=`<b>${esc(r.name)}</b>${rows}`}
 const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=clamp(x+16,8,innerWidth-w-8)+'px';tip.style.top=clamp(y+16,8,innerHeight-h-8)+'px';tip.classList.add('show')}


/* ---------- Matterport textured GLB overlay (independent of HA and camera controls) ---------- */
const MP_KEY='matterport.v74',MP_DEFAULT={enabled:false,opacity:0.75,x:0,y:0,z:0,rotation:0,scale:3.28084,yUp:true};
/* alignments saved before v9 used the file's raw axes */
const mpFrom=saved=>saved&&Object.keys(saved).length?{...MP_DEFAULT,yUp:false,...saved}:{...MP_DEFAULT};
/* The largest part of a scan is triangles with one texture each; this bakes node positions and indices into that form. */
function mpBake(doc,bin,yUp){
 const COMP={5120:[Int8Array,1,127],5121:[Uint8Array,1,255],5122:[Int16Array,2,32767],5123:[Uint16Array,2,65535],5125:[Uint32Array,4,1],5126:[Float32Array,4,1]},SIZE={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
 const need=(doc.extensionsRequired||[]).filter(e=>!['KHR_materials_unlit','KHR_mesh_quantization','KHR_texture_transform'].includes(e));
 if(need.length)throw Error('This file uses '+need.join(', ')+', which is not supported. Export it without compression.');
 const reader=i=>{const a=doc.accessors[i],[T,bytes,max]=COMP[a.componentType]||[],n=SIZE[a.type];if(!T||a.sparse||a.bufferView==null)throw Error('Unsupported geometry');
  const v=doc.bufferViews[a.bufferView];if(v.buffer)throw Error('Geometry must be inside the .glb file');
  const base=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||bytes*n,view=new DataView(bin.buffer),get={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType],norm=a.normalized?1/max:1;
  return{count:a.count,at:(k,c)=>view[get](base+k*stride+c*bytes,true)*norm}};
 const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],m4=(a,b)=>{const o=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
 const local=n=>{if(n.matrix)return n.matrix;const[x,y,z,w]=n.rotation||[0,0,0,1],[a,b,c]=n.scale||[1,1,1],t=n.translation||[0,0,0];
  return[(1-2*(y*y+z*z))*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,2*(x*y-z*w)*b,(1-2*(x*x+z*z))*b,2*(y*z+x*w)*b,0,2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*(x*x+y*y))*c,0,...t,1]};
 const jobs=[];
 if(!yUp)doc.meshes.forEach(m=>jobs.push([m,I]));
 else{const walk=(i,p,depth)=>{const n=doc.nodes[i];if(!n||depth>40)return;const w=m4(p,local(n));if(n.mesh!=null)jobs.push([doc.meshes[n.mesh],w]);for(const c of n.children||[])walk(c,w,depth+1)};
  for(const i of doc.scenes?.[doc.scene||0]?.nodes||doc.nodes.map((_,k)=>k))walk(i,I,0)}
 const list=[];let total=0;
 for(const [mesh,w] of jobs)for(const p of mesh.primitives){if((p.mode??4)!==4||p.attributes.POSITION==null)continue;
  const pos=reader(p.attributes.POSITION),uv=p.attributes.TEXCOORD_0!=null?reader(p.attributes.TEXCOORD_0):null,idx=p.indices!=null?reader(p.indices):null,count=idx?idx.count:pos.count;list.push({p,w,pos,uv,idx,count});total+=count}
 if(!total)throw Error('This file has no triangles to show');if(total>9e6)throw Error('This scan is too detailed ('+Math.round(total/3e6)+' million triangles). Use a version under 3 million.');
 const data=new Float32Array(total*5),mins=[Infinity,Infinity,Infinity],maxs=[-Infinity,-Infinity,-Infinity],parts=[];let o=0;
 for(const {p,w,pos,uv,idx,count} of list){
  const mat=doc.materials?.[p.material],pbr=mat?.pbrMetallicRoughness||{},ti=pbr.baseColorTexture?.index,src=ti!=null?doc.textures[ti].source:null,img=src!=null?doc.images[src]:null;
  parts.push({start:o/5,count,color:pbr.baseColorFactor||[1,1,1,1],image:src,mime:img?.mimeType||'image/jpeg',view:img?.bufferView!=null?doc.bufferViews[img.bufferView]:null,texture:null});
  for(let k=0;k<count;k++){const i=idx?idx.at(k,0):k,x=pos.at(i,0),y=pos.at(i,1),z=pos.at(i,2);
   const X=w[0]*x+w[4]*y+w[8]*z+w[12],Y=w[1]*x+w[5]*y+w[9]*z+w[13],Z=w[2]*x+w[6]*y+w[10]*z+w[14],q=yUp?[X,-Z,Y]:[X,Y,Z];
   for(let c=0;c<3;c++){data[o+c]=q[c];if(q[c]<mins[c])mins[c]=q[c];if(q[c]>maxs[c])maxs[c]=q[c]}
   data[o+3]=uv?uv.at(i,0):0;data[o+4]=uv?uv.at(i,1):0;o+=5}}
 return{data,parts,mins,maxs};
}
let mpConfig=mpFrom(LS.get(MP_KEY,null)),mpReady=false,mpError='',mpLoading=false,mpParts=[],mpVbo=null,mpProgram=null,mpLocations=null,mpExtent=null;
function mpSave(){LS.set(MP_KEY,mpConfig);dirty=true}
function mpStatus(msg){const el=$('matterport-status');if(el)el.textContent=msg}
function mpTexturedShader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Scan shader: '+gl.getShaderInfoLog(s));return s}
function mpInitShader(){
 const vs=`#version 300 es
 in vec3 a_position;in vec2 a_texcoord;uniform mat4 u_vp;uniform vec3 u_origin;uniform vec3 u_offset;uniform float u_scale;uniform float u_rotate;out vec2 v_uv;out float v_worldZ;
 void main(){vec3 p=(a_position-u_origin)*u_scale;float c=cos(u_rotate),s=sin(u_rotate);p=vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z)+u_offset;gl_Position=u_vp*vec4(p,1.);v_worldZ=p.z;v_uv=a_texcoord;}`;
 const fs=`#version 300 es
 precision highp float;in vec2 v_uv;in float v_worldZ;uniform sampler2D u_image;uniform float u_alpha;uniform vec4 u_tint;uniform int u_sectionEnabled;uniform float u_sectionHeight;out vec4 o;void main(){if(u_sectionEnabled==1&&v_worldZ>u_sectionHeight)discard;vec4 c=texture(u_image,v_uv)*u_tint;o=vec4(c.rgb,c.a*u_alpha);}`;
 mpProgram=gl.createProgram();gl.attachShader(mpProgram,mpTexturedShader(gl.VERTEX_SHADER,vs));gl.attachShader(mpProgram,mpTexturedShader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(mpProgram);
 if(!gl.getProgramParameter(mpProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(mpProgram));
 mpLocations={};for(const n of ['u_vp','u_origin','u_offset','u_scale','u_rotate','u_image','u_alpha','u_tint','u_sectionEnabled','u_sectionHeight'])mpLocations[n]=gl.getUniformLocation(mpProgram,n);
 mpLocations.pos=gl.getAttribLocation(mpProgram,'a_position');mpLocations.uv=gl.getAttribLocation(mpProgram,'a_texcoord');
}
async function mpLoad(){
 if(mpReady||mpLoading)return;mpLoading=true;mpStatus('Loading scan…');
 try{
  const response=await fetch('assets/scan.glb',{cache:'no-cache'});
  if(!response.ok)throw Error(response.status===404?'No scan uploaded yet. Add one in Settings › 3D scan.':'The scan could not be loaded (HTTP '+response.status+').');
  const buf=await response.arrayBuffer(),dv=new DataView(buf);
  if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('Not a glTF 2.0 GLB file');
  let at=12,doc=null,bin=null;
  while(at<buf.byteLength){const n=dv.getUint32(at,true),kind=dv.getUint32(at+4,true);at+=8;
   if(kind===0x4e4f534a)doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,at,n)));
   if(kind===0x004e4942)bin=new Uint8Array(buf,at,n);
   at+=n;
  }
  if(!doc||!bin)throw Error('GLB missing JSON or geometry');
  if(!doc.meshes?.length)throw Error('This file has no 3D surfaces');
  const {data,parts,mins,maxs}=mpBake(doc,bin,!!mpConfig.yUp);
  if(!mpProgram)mpInitShader();for(const p of mpParts)if(p.texture)gl.deleteTexture(p.texture);if(mpVbo)gl.deleteBuffer(mpVbo);
  mpVbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,mpVbo);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  const shared=new Map(),white=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,white);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
  mpExtent={center:mins.map((v,i)=>(v+maxs[i])/2),bounds:[mins,maxs]};
  mpParts=parts;mpReady=true;mpLoading=false;
  mpStatus('Mesh loaded: '+parts.length+' textured surfaces. Loading images…');dirty=true;
  // Decode textures progressively so the UI remains responsive; avoid external CDN dependencies.
  let done=0;
  for(let i=0;i<parts.length;i++){
   const part=parts[i];
   try{
    if(!part.view){part.texture=white;done++;continue}
    if(shared.has(part.image)){part.texture=shared.get(part.image);done++;continue}
    const bmp=await createImageBitmap(new Blob([bin.subarray(part.view.byteOffset||0,(part.view.byteOffset||0)+part.view.byteLength)],{type:part.mime}));
    const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp);bmp.close();part.texture=tx;shared.set(part.image,tx);done++;
   }catch(e){console.warn('Matterport texture',i,e)}
   if(i%8===0){mpStatus('Textured surfaces: '+done+'/'+parts.length);dirty=true;await new Promise(r=>setTimeout(r,0))}
  }
  mpStatus('Scan ready: '+done+'/'+parts.length+' textures. Adjust position and scale to align it.');dirty=true;
 }catch(e){mpLoading=false;mpError=String(e);mpStatus(mpError);console.warn('Matterport overlay',e)}
}
function mpRender(){
 if(!mpConfig.enabled||!mpReady||!mpProgram)return;
 const U2=mpLocations;gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(mpProgram);gl.bindBuffer(gl.ARRAY_BUFFER,mpVbo);
 gl.uniformMatrix4fv(U2.u_vp,false,vp);gl.uniform3fv(U2.u_origin,mpExtent.center);
 gl.uniform3f(U2.u_offset,Number(mpConfig.x)||0,Number(mpConfig.y)||0,Number(mpConfig.z)||0);
 gl.uniform1f(U2.u_scale,Number(mpConfig.scale)||1);gl.uniform1f(U2.u_rotate,(Number(mpConfig.rotation)||0)*Math.PI/180);
 gl.uniform1f(U2.u_alpha,Math.max(0,Math.min(1,Number(mpConfig.opacity)||0)));gl.uniform1i(U2.u_image,0);
 gl.uniform1i(U2.u_sectionEnabled,sectionTarget('glb')?1:0);gl.uniform1f(U2.u_sectionHeight,sectionHeight());
 gl.activeTexture(gl.TEXTURE0);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.depthMask(false);
 gl.enableVertexAttribArray(U2.pos);gl.enableVertexAttribArray(U2.uv);gl.vertexAttribPointer(U2.pos,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(U2.uv,2,gl.FLOAT,false,20,12);
 for(const part of mpParts){if(!part.texture)continue;
  gl.uniform4fv(U2.u_tint,part.color);gl.bindTexture(gl.TEXTURE_2D,part.texture);gl.drawArrays(gl.TRIANGLES,part.start,part.count)}
 gl.disableVertexAttribArray(U2.uv);gl.depthMask(true);
 gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.enableVertexAttribArray(aPos);gl.vertexAttribPointer(aPos,3,gl.SHORT,false,0,0);
 gl.uniform1f(U.u_scale,model.scale);
}
function mpAdmin(){const root=$('matterport-controls');if(!root)return;
 const fields=[['enabled','Visible','checkbox'],['opacity','Opacity','range',0,1,.05],['x','X offset','number',-500,500,.1],['y','Y offset','number',-500,500,.1],['z','Z offset','number',-500,500,.1],['rotation','Rotation (degrees)','number',-360,360,1],['scale','Scale','number',.01,100,.01],['yUp','Standard orientation (Y up)','checkbox']];
 root.innerHTML=fields.map(([key,label,type,min,max,step])=>`<label class="mp-row"><span>${label}</span><input data-mp="${key}" type="${type}" ${type==='checkbox'?(mpConfig[key]?'checked':''):`min="${min}" max="${max}" step="${step}" value="${mpConfig[key]}"`}></label>`).join('')+
 '<button id="mp-reload" type="button">Reload mesh</button> <button id="mp-reset" type="button">Reset alignment</button>';
 root.querySelectorAll('[data-mp]').forEach(input=>input.addEventListener('input',()=>{
  const key=input.dataset.mp;mpConfig[key]=input.type==='checkbox'?input.checked:Number(input.value);mpSave();if(key==='yUp')mpReady=false;if(mpConfig.enabled&&!mpReady)mpLoad();
 }));
 $('mp-reload').onclick=()=>{mpReady=false;mpError='';mpLoad()};
 $('mp-reset').onclick=()=>{mpConfig={...MP_DEFAULT,enabled:mpConfig.enabled};mpSave();mpAdmin()};
}
if(!defaultConfig.scanFile)$('matterport-button').hidden=true;
$('matterport-button').onclick=()=>{const p=$('matterport-overlay');p.hidden=!p.hidden;if(!p.hidden){mpAdmin();if(mpConfig.enabled&&!mpReady)mpLoad()}};
$('matterport-close').onclick=()=>{$('matterport-overlay').hidden=true};
if(mpConfig.enabled&&defaultConfig.scanFile)mpLoad();

sectionInit();
$('section-button').onclick=()=>{const p=$('section-panel');p.hidden=!p.hidden;if(!p.hidden){$('matterport-overlay').hidden=true;sectionSync()}};
$('section-close').onclick=()=>{$('section-panel').hidden=true};

/* ---------- v7.7 aircraft overlay ---------- */
const FLIGHT_STORE='airspace.v77';
let flightOpts={enabled:true,trails:true,overhead:true,...LS.get(FLIGHT_STORE,{})};
const flightCeiling=defaultConfig.flightCeiling,flightRadius=defaultConfig.flightRadius;
const flightMiles=(m,d=1)=>METRIC?(m*1.609344).toFixed(d)+' km':m.toFixed(d)+' mi',flightFeet=f=>METRIC?Math.round(f*FT_M).toLocaleString()+' m':Math.round(f).toLocaleString()+' ft';
$('airspace-radius').textContent=flightMiles(flightRadius,0);$('airspace-ceiling').textContent=flightFeet(flightCeiling);
let flightAircraft=[],flightStatus='Loading…',flightCoords=null,flightNorth=0,flightHistory=new Map(),flightPins=new Map(),flightSelected=null,flightLastPoll=0;
const flightSvg=$('flight-trails'),flightMarkers=$('flight-markers');
function flightSave(){LS.set(FLIGHT_STORE,flightOpts);dirty=true}
function flightWorld(a,predict=false){
 if(!flightCoords)return null;
 let lat=a.lat,lon=a.lon;
 // Animate aircraft between network updates using reported groundspeed and track.
 // Short, bounded dead reckoning; not a predictive flight plan.
 if(predict&&flightLastPoll&&Number.isFinite(a.speed_kt)&&Number.isFinite(a.heading)){
  const seconds=Math.max(0,Math.min(20,(performance.now()-flightLastPoll)/1000));
  const miles=a.speed_kt*seconds/3600*1.15077945;
  const theta=a.heading*Math.PI/180;
  lat+=miles*Math.cos(theta)/69;
  lon+=miles*Math.sin(theta)/(69*Math.max(.1,Math.cos(lat*Math.PI/180)));
 }
 const dy=(lat-flightCoords.lat)*69.0;
 const dx=(lon-flightCoords.lon)*69.0*Math.cos(flightCoords.lat*Math.PI/180);
 const scale=35/flightRadius; // the whole search radius spans 35 units of this miniature sky
 const north=flightNorth*Math.PI/180, east2=dx*Math.cos(north)-dy*Math.sin(north),north2=dx*Math.sin(north)+dy*Math.cos(north);
 const z=zMain+6+Math.max(0,Math.min(flightCeiling,a.alt_ft||0))/flightCeiling*19;
 return [SC[0]+east2*scale,SC[1]+north2*scale,z];
}
function flightIconAngle(a){
 const heading=(Number(a.heading)||0)*Math.PI/180;
 const east=Math.sin(heading),north=Math.cos(heading);
 const n=flightNorth*Math.PI/180,ex=east*Math.cos(n)-north*Math.sin(n),ny=east*Math.sin(n)+north*Math.cos(n);
 const dx=VX[0]*ex+VX[1]*ny,dy=VY[0]*ex+VY[1]*ny;
 return Math.atan2(dx,dy)*180/Math.PI;
}
function flightRender(){
 const w=cv.clientWidth,h=cv.clientHeight;
 flightSvg.setAttribute('viewBox',`0 0 ${w} ${h}`);
 const visible=flightOpts.enabled&&flightCoords&&flightAircraft.length;
 flightSvg.style.display=visible&&flightOpts.trails?'block':'none';
 flightMarkers.style.display=visible?'block':'none';
 if(!visible)return;
 const ns='http://www.w3.org/2000/svg';flightSvg.replaceChildren();
 for(const a of flightAircraft){
  const pos=flightWorld(a,true);if(!pos)continue;const [x,y]=project(pos);
  const b=flightPins.get(a.id);if(!b)continue;
  if(!Number.isFinite(x)||!Number.isFinite(y)||x< -100||x>w+100||y< -100||y>h+100){b.style.display='none';continue}
  b.style.display='flex';b.style.left=x+'px';b.style.top=y+'px';
  const sym=b.querySelector('.flight-symbol');sym.style.transform=`rotate(${flightIconAngle(a)}deg)`;
  b.classList.toggle('overhead',!!(flightOpts.overhead&&a.overhead));
  if(flightOpts.trails){
   const history=flightHistory.get(a.id)||[];
   if(history.length>1){let d='';for(const entry of history){const q=flightWorld(entry);if(!q)continue;const [xx,yy]=project(q);if(!Number.isFinite(xx)||!Number.isFinite(yy))continue;d+=(d?' L ':'M ')+xx.toFixed(1)+' '+yy.toFixed(1)}
    if(d){const line=document.createElementNS(ns,'path');line.setAttribute('d',d);line.setAttribute('fill','none');line.setAttribute('stroke',a.overhead&&flightOpts.overhead?'#ffc555':'#74ccee');line.setAttribute('stroke-width','1.7');line.setAttribute('opacity','.75');flightSvg.append(line)}
   }
  }
 }
}
function flightDetails(a){return `${a.flight||a.id} · ${flightMiles(a.distance_mi,2)} · ${flightFeet(a.alt_ft)} · ${a.speed_kt==null?'—':Math.round(a.speed_kt)+' kt'} · ${a.heading==null?'—':Math.round(a.heading)+'°'}`}
function flightInspector(id){flightSelected=id;flightList();const a=flightAircraft.find(x=>x.id===id);if(!a)return;
 const root=$('aircraft-detail');if(root)root.textContent=`${flightDetails(a)}${a.registration?' · '+a.registration:''}${a.type?' · '+a.type:''}${a.overhead?' · OVERHEAD':''}`;
}
function flightList(){const root=$('airspace-list');if(!root)return;root.replaceChildren();
 if(!flightAircraft.length){const p=document.createElement('p');p.className='airspace-note';p.textContent=flightStatus==='ok'?'No aircraft nearby right now.':'Aircraft data not available.';root.append(p)}
 for(const a of flightAircraft.slice(0,35)){
  const b=document.createElement('button');b.className='aircraft-item'+(a.overhead?' overhead':'');b.title=flightDetails(a);b.textContent=`${a.overhead?'✴ ':''}${a.flight||a.id}  ·  ${flightMiles(a.distance_mi)}  ·  ${flightFeet(a.alt_ft)}`;b.onclick=()=>flightInspector(a.id);root.append(b)}
 if(flightSelected){const a=flightAircraft.find(x=>x.id===flightSelected);if(a){let detail=$('aircraft-detail');if(!detail){detail=document.createElement('div');detail.id='aircraft-detail';root.after(detail)}detail.textContent=flightDetails(a)}else{flightSelected=null;$('aircraft-detail')?.remove()}}
}
function flightUpdatePins(){
 const current=new Set(flightAircraft.map(a=>a.id));for(const [id,pin] of flightPins){if(!current.has(id)){pin.remove();flightPins.delete(id)}}
 for(const a of flightAircraft){if(flightPins.has(a.id))continue;const pin=document.createElement('button');pin.type='button';pin.className='flight-pin';const symbol=document.createElement('span');symbol.className='flight-symbol';symbol.textContent='✈';const label=document.createElement('span');label.textContent=a.flight||a.id;pin.append(symbol,label);pin.addEventListener('click',e=>{e.stopPropagation();$('airspace-panel').hidden=false;flightInspector(a.id)});flightMarkers.append(pin);flightPins.set(a.id,pin)}
 for(const a of flightAircraft){const b=flightPins.get(a.id);const label=b.lastElementChild;if(label.textContent!==(a.flight||a.id))label.textContent=a.flight||a.id;b.title=flightDetails(a)}
}
async function flightPoll(){try{const response=await fetch('api/aircraft',{cache:'no-store'});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();flightStatus=data.status||'error';flightNorth=Number(data.north_deg)||0;flightCoords=(Number.isFinite(data.lat)&&Number.isFinite(data.lon))?{lat:data.lat,lon:data.lon}:null;
 flightAircraft=Array.isArray(data.aircraft)?data.aircraft.filter(a=>Number.isFinite(a.lat)&&Number.isFinite(a.lon)&&Number.isFinite(a.alt_ft)):[];flightLastPoll=performance.now();
 if(flightStatus!=='ok')flightAircraft=[];
 const now=Date.now(),newItems=new Set(flightAircraft.map(a=>a.id));for(const [id,h] of flightHistory){if(!newItems.has(id)||now-(h.at||now)>300000)flightHistory.delete(id)}
 for(const a of flightAircraft){const trail=flightHistory.get(a.id)||[];const last=trail[trail.length-1];if(!last||Math.hypot(a.lat-last.lat,a.lon-last.lon)>0.00004){trail.push({lat:a.lat,lon:a.lon,alt_ft:a.alt_ft,at:now});if(trail.length>60)trail.shift()}trail.at=now;flightHistory.set(a.id,trail)}
 const detail=data.message||'';$('airspace-state').textContent=flightStatus==='ok'?`${flightAircraft.length} aircraft · refreshed ${new Date().toLocaleTimeString()}`:detail||`Aircraft source: ${flightStatus}`;
 flightUpdatePins();flightList();dirty=true;
 }catch(error){flightStatus='error';flightAircraft=[];flightUpdatePins();flightList();$('airspace-state').textContent='Aircraft feed unavailable: '+String(error).slice(0,110);dirty=true}}
$('airspace-button').onclick=()=>{const panel=$('airspace-panel');panel.hidden=!panel.hidden;if(!panel.hidden)flightList()};
$('airspace-close').onclick=()=>$('airspace-panel').hidden=true;
for(const [id,k] of [['airspace-enabled','enabled'],['airspace-trails','trails'],['airspace-overhead','overhead']]){
 const box=$(id);box.checked=!!flightOpts[k];box.onchange=()=>{flightOpts[k]=box.checked;flightSave();flightRender()}}
$('airspace-skyview').onclick=()=>{if(isPlan){isPlan=false;syncViews()}tgt.pitch=.46;tgt.zoom=.76;tgt.pan=[0,0,8];dirty=true};
$('airspace-reset').onclick=()=>{tgt.pitch=.87;tgt.zoom=1;tgt.pan=[0,0,0];dirty=true};
if(defaultConfig.flights){setInterval(flightPoll,20000);setInterval(()=>{if(flightOpts.enabled&&flightAircraft.length&&vp)flightRender()},250);flightPoll()}else $('airspace-button').remove();

/* ---------- animation loop ---------- */
let lastT=performance.now(),lastDraw=0;
function frame(t){
 requestAnimationFrame(frame);if(document.hidden)return;
 const dt=Math.min(.05,(t-lastT)/1000);lastT=t;tNow=t;
 if(hoverQ&&!ptrs.size){const b=cv.getBoundingClientRect(),[x,y]=hoverQ;hoverQ=null;const r=pickAt(x-b.left,y-b.top);if(r!==hovered){hovered=r;dirty=true}cv.classList.toggle('hovering',!!r);if(r)showTip(r,x,y);else hideTip()}
 if(opt.orbit&&!ptrs.size&&t-lastInput>45000&&!document.querySelector('.pal-bg.open')){tgt.yaw-=dt*.06;cam.yaw=tgt.yaw;if(isPlan){isPlan=false;syncViews()}dirty=true}
 const k=1-Math.exp(-dt*9);let moving=false;
 for(const key of['yaw','pitch','zoom']){const d=tgt[key]-cam[key];if(Math.abs(d)>1e-4){cam[key]+=d*k;moving=true}else cam[key]=tgt[key]}
 for(let i=0;i<3;i++){const d=tgt.pan[i]-cam.pan[i];if(Math.abs(d)>1e-3){cam.pan[i]+=d*k;moving=true}else cam.pan[i]=tgt.pan[i]}
 const eT=mode==='whole'&&opt.explode&&!opt.roof?1:0;if(Math.abs(eT-explode)>.002){explode+=(eT-explode)*(1-Math.exp(-dt*6));moving=true}else explode=eT;
 if(!(dirty||moving||animating))return;
 if(!dirty&&!moving&&animating&&t-lastDraw<40)return;
 lastDraw=t;dirty=false;animating=draw();
}
let animating=false;
new ResizeObserver(()=>{dirty=true}).observe(cv);

/* ---------- selection & modes ---------- */
function flyTo(r){
 const t0=baseTarget(),p=[r.position[0],r.position[1],zOf(r.level)+2+lvOff(r.level)];
 tgt.pan=p.map((v,i)=>v-t0[i]);tgt.zoom=clamp(32/Math.max(r.size,8),1.15,2.6);
}
function centerView(){if(selected)flyTo(selected);else{tgt.pan=[0,0,0];tgt.zoom=1}lastInput=performance.now();dirty=true}
function syncCenterBtn(){const b=$('b-center');b.classList.toggle('target',!!selected);b.title=selected?'Center on '+selected.name+' (G)':'Center the whole model (G)'}
function selectRoom(r,fly=false){
 if(!r){selected=null;syncCenterBtn();document.body.classList.remove('has-sel');renderInspector();paintPins();renderRoomList();dirty=true;return}
 if(mode!=='whole'&&r.level!==curLevel())setMode(String(r.level),{keepSel:true});
 selected=r;syncCenterBtn();document.body.classList.add('has-sel');document.body.classList.remove('hide-right');
 if(fly)flyTo(r);
 renderInspector();paintPins();renderRoomList();dirty=true;
}
function setMode(m,o={}){
 mode=m;LS.set('mode',m);if(!o.keepSel)selected=null;syncCenterBtn();tgt.pan=[0,0,0];tgt.zoom=1;
 if(m==='whole'&&!o.keepSel&&!isPlan){tgt.pitch=.5}else if(!isPlan&&tgt.pitch<.7)tgt.pitch=.87;
 for(const b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===m);
 extKey='';renderRoomList();renderInspector();paintPins();renderMenu();dirty=true;
}
function setLayer(l,user=true){layer=l;if(user){layerChosen=true;LS.set('layer',l)}
 for(const b of document.querySelectorAll('[data-layer]'))b.classList.toggle('active',b.dataset.layer===l);
 paintLegend();paintPins();renderRoomList();vacLayerChanged(l);dirty=true}
function syncViews(){for(const b of document.querySelectorAll('[data-view]'))b.classList.toggle('active',(b.dataset.view==='plan')===isPlan)}
function setView(v){isPlan=v==='plan';if(isPlan){tgt.pitch=1.565;tgt.yaw=-Math.PI/2}else{tgt.pitch=mode==='whole'?.5:.87;tgt.yaw=-.85}syncViews();dirty=true}
function resetView(){tgt.pan=[0,0,0];tgt.zoom=1;setView(isPlan?'plan':'3d')}

/* ---------- legend ---------- */
function paintLegend(){
 const el=$('legend');let h='';
 if(layer==='zones')h='<div class="over">Room zones</div>'+[['living','Living'],['kitchen','Kitchen'],['dining','Dining'],['bedroom','Bedrooms'],['bath','Bathrooms'],['utility','Utility & workshop']].map(([z,t])=>`<div class="lg-row"><i style="background:${ZONE[z]}"></i>${t}</div>`).join('');
 else if(layer==='lights')h='<div class="over">Lighting</div><div class="lg-row"><i style="background:#FFB547;box-shadow:0 0 8px #FFB547"></i>On · glow uses bulb color</div><div class="lg-row"><i style="background:#5E6875"></i>All off</div><div class="lg-row"><i style="background:'+NODATA+';opacity:.6"></i>No data</div>';
 else if(layer==='lux')h='<div class="over">Ambient illuminance</div><div class="lg-row">Sensor readings · lux (lx)</div><div class="lg-grad" style="background:linear-gradient(90deg,#355DAA,#4684DB,#3DD6A0,#FFB547,#F2E9A0)"></div><div class="lg-scale"><span>0</span><span>40</span><span>85+ lx</span></div><div class="lg-row">Room color represents measured light, not simulated daylight.</div>';
 else if(layer==='climate'){const lo=TU==='C'?'16°':'60°',hi=TU==='C'?'26°':'78°',mid=TU==='C'?'21°':'69°';h=`<div class="over">Temperature</div><div class="lg-grad" style="background:linear-gradient(90deg,${TSTOPS.map(s=>s[1]).join(',')})"></div><div class="lg-scale"><span>${lo}</span><span>${mid}</span><span>${hi}</span></div>`}
 else if(layer==='cameras')h='<div class="over">Cameras</div><div class="lg-row"><i style="background:#51B7EA"></i>Camera marker and estimated field of view</div><div class="lg-row"><i style="background:#F6B54A"></i>🟡 Motion detected · 🔴 Person detected (pulsing markers)</div><div class="lg-row">Click a marker to view or position a camera.</div>';
 else if(layer==='vacuum')h='<div class="over">Vacuum</div>'+Object.values(VAC_DEF).map(v=>`<div class="lg-row"><i style="background:${esc(v.color)}"></i>${esc(v.name)} · ${v.vector?'rooms and live trail':'floor map'}</div>`).join('')+'<div class="lg-row"><i style="background:#F15A53"></i>Keep-out zone</div><div class="lg-row">Dashed marker = estimate</div>';
 else if(layer==='presence')h='<div class="over">Presence</div><div class="lg-row"><i style="background:#3DD6B0;box-shadow:0 0 8px #3DD6B0"></i>Occupied</div><div class="lg-row"><i style="background:#5E6875"></i>Clear</div><div class="lg-row"><i style="background:'+NODATA+';opacity:.6"></i>No sensor</div>';
 else h='<div class="over">Model</div><div class="lg-row"><i style="background:#DCDFE3"></i>Architecture</div><div class="lg-row"><i style="background:#828890"></i>Furniture</div><div class="lg-row"><i style="background:#6BA8D0"></i>Glazing</div><div class="lg-row"><i style="background:#FF7A45"></i>Selected</div>';
 el.innerHTML=h;
}

/* ---------- room list ---------- */
function renderRoomList(){
 const list=$('roomlist'),lvls=mode==='whole'?[...FLOORS].reverse():[curLevel()];let h='',count=0;
 for(const lv of lvls){
  const rs=ifcRooms.filter(r=>r.level===lv),refs=opt.refs?refRooms.filter(r=>r.level===lv):[];
  if(mode==='whole')h+=`<div class="grp">${esc(floorName(lv))}</div>`;
  for(const r of[...rs,...refs]){count++;
   const L=roomLights(r),O=roomOcc(r),T=roomTemp(r),n=devices(r).length;let bd='';
   if(L.on.length)bd+=`<span class="chip lit">${icon('light')}${L.on.length}</span>`;
   if(O.occ)bd+=`<span class="chip occ">${icon('presence')}</span>`;
   if(T.v!=null)bd+=`<span class="chip">${fmtT(T.v,0)}</span>`;
   if(!bd&&!n)bd='<span class="chip">—</span>';
   const sub=r.reference?'Area marker':n?n+' device'+(n>1?'s':''):'Not linked';
   h+=`<button class="rrow${selected===r?' active':''}${r.reference?' ref':''}${!n?' dim':''}" data-room="${esc(r.key)}"><i class="sw" style="background:${r.reference?'transparent;border:1.5px dashed var(--ink-3)':swatchColor(r)}"></i><span class="nm">${esc(r.name)}<small>${esc(sub)}</small></span><span class="bd">${bd}</span></button>`}
 }
 list.innerHTML=h;$('room-n').textContent=count;
 for(const b of list.querySelectorAll('[data-room]'))b.onclick=()=>selectRoom(roomById.get(b.dataset.room),true);
 /* floor meta */
 for(const [m,lvs] of[['whole',FLOORS],...FLOORS.map(id=>[String(id),[id]])]){const meta=document.querySelector(`[data-meta="${CSS.escape(m)}"]`);if(!meta)continue;
  const rs=ifcRooms.filter(r=>lvs.includes(r.level));const on=rs.reduce((a,r)=>a+roomLights(r).on.length,0),occ=rs.filter(r=>roomOcc(r).occ).length;
  let x='';if(on)x+=`<span class="chip lit">${icon('light')}${on}</span>`;if(occ)x+=`<span class="chip occ">${icon('presence')}${occ}</span>`;if(!x)x=`<span class="chip">${rs.length} rm</span>`;
  meta.innerHTML=x}
}

/* ---------- inspector ---------- */
function devKindIcon(d){if(d.kind==='fan'&&/purif/i.test(d.name+d.id))return'purifier';return d.kind}
function devText(d,s){
 if(!s)return connected||demo?'Not found':'Offline';if(!usable(s))return pretty(s.state);const a=s.attributes||{};
 switch(d.kind){
  case'light':return s.state==='on'?(a.brightness!=null?'On · '+Math.round(a.brightness/2.55)+'%':'On'):'Off';
  case'fan':return s.state==='on'?(a.percentage!=null?'On · '+a.percentage+'%':'On'):'Off';
  case'climate':{const cur=a.current_temperature!=null?fmtT(toF(Number(a.current_temperature),a.temperature_unit)):'';const act=a.hvac_action?pretty(a.hvac_action):pretty(s.state);return[cur,act].filter(Boolean).join(' · ')}
  case'temperature':{const n=Number(s.state);return isFinite(n)?fmtT(toF(n,a.unit_of_measurement)):pretty(s.state)}
  case'humidity':{const n=Number(s.state);return isFinite(n)?Math.round(n)+'%':pretty(s.state)}
  case'illuminance':{const n=Number(s.state);return isFinite(n)?Math.round(n)+' lx':pretty(s.state)}
  case'presence':return ONS.has(s.state)?'Occupied':'Clear';
  case'contact':return ONS.has(s.state)?'Open':'Closed';
  case'battery':{const n=Number(s.state);return isFinite(n)?Math.round(n)+'%':pretty(s.state)}
  case'cover':return pretty(s.state)+(a.current_position!=null&&a.current_position>0&&a.current_position<100?' · '+a.current_position+'%':'');
  case'player':return a.media_title&&s.state==='playing'?String(a.media_title):pretty(s.state);
  default:return pretty(s.state)}
}
function devTile(d){
 const s=get(d.id),act=isActive(d,s),bad=!s||!usable(s);let cls='dev';
 if(act)cls+=d.kind==='light'||d.kind==='switch'?' on':d.kind==='presence'?' occ':' run';else if(bad&&(connected||demo))cls+=' bad';
 if(act&&(d.kind==='contact'||d.kind==='lock'))cls=cls.replace(' run',' on');
 let extra='';if(d.kind==='light'&&s?.state==='on'){const br=s.attributes?.brightness!=null?s.attributes.brightness/255:1;extra=`<div class="bar"><i style="width:${Math.round(br*100)}%"></i></div>`;const c=lightRGB(s);extra+=`<i class="lc" style="color:rgb(${c.map(v=>Math.round(v*255)).join(',')});background:currentColor"></i>`}
 if((d.kind==='fan')&&s?.state==='on'&&s.attributes?.percentage!=null)extra=`<div class="bar"><i style="width:${s.attributes.percentage}%;background:var(--blue)"></i></div>`;
 const spin=d.kind==='fan'&&act&&devKindIcon(d)==='fan'?'spin':'';
 const can=ctlOn()&&canControl(d)&&usable(s),tog=can&&canToggle(d);if(can)cls+=' click';if(pending.has(d.id))cls+=' pending';
 const di=tog?`<button class="di" data-act="toggle" data-eid="${esc(d.id)}" title="Turn ${s.state==='on'?'off':'on'}" aria-label="Turn ${esc(d.name)} ${s.state==='on'?'off':'on'}">${icon(devKindIcon(d),spin)}</button>`:`<span class="di">${icon(devKindIcon(d),spin)}</span>`;
 return`<div class="${cls}"${can?` data-open="${esc(d.id)}" role="button" tabindex="0"`:''} title="${esc(d.id)}"><div class="row">${di}<span class="ago">${esc(ago(s?.last_changed))}</span></div><div><div class="dn">${esc(d.name)}</div><div class="ds">${esc(devText(d,s))}</div><div class="eid">${esc(d.id)}</div></div>${extra}</div>`;
}
function gauge(f,color){
 const min=55,max=85,frac=f==null?0:clamp((f-min)/(max-min),0,1),R=40,C=2*Math.PI*R,arc=C*.75;
 return`<div class="gauge"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="${R}" fill="none" stroke="rgba(127,127,127,.18)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${arc} ${C}"/><circle cx="48" cy="48" r="${R}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${arc*frac} ${C}" style="filter:drop-shadow(0 0 6px ${color}88)"/></svg><div class="t"><div><b class="num">${f==null?'—':fmtT(f)}</b><small>${f==null?'No data':f<65?'Cool':f>74?'Warm':'Comfortable'}</small></div></div></div>`}
function renderInspector(){
 const r=selected,st=$('i-stats'),body=$('i-body');$('b-focus').style.display=r?'':'none';
 if(!r)return renderOverview();
 const ds=devices(r),L=roomLights(r),T=roomTemp(r),Hm=roomHum(r),O=roomOcc(r),TH=roomThermo(r);
 $('i-over').textContent=floorName(r.level);$('i-title').textContent=r.name;
 $('i-desc').textContent=r.reference?'Area marker · approximate position':(r.haAreas||[]).length?'Linked to '+r.haAreas.join(', '):'No devices linked yet';
 st.innerHTML=`<div class="stat"><span>Area</span><b>${r.area?fmtArea(r.area)+'<small style="font-size:11px;color:var(--ink-3)"> '+areaUnit()+'</small>':'—'}</b></div><div class="stat"><span>Devices</span><b>${ds.length}</b></div><div class="stat"><span>Lights on</span><b style="color:${L.on.length?'var(--amber)':''}">${L.mapped?L.on.length+'/'+L.mapped:'—'}</b></div>`;
 let h='';
 if(T.mapped||Hm.mapped||TH){const a=TH?.s?.attributes||{};let kv='';
  if(Hm.v!=null)kv+=`<div><span>Humidity</span><b>${Math.round(Hm.v)}%</b></div>`;
  if(T.n>1&&T.hi-T.lo>.3)kv+=`<div><span>Range</span><b>${fmtT(T.lo)}–${fmtT(T.hi)}</b></div>`;
  if(TH){kv+=`<div><span>Thermostat</span><b>${TH.s?esc(pretty(a.hvac_action||TH.s.state)):'—'}</b></div>`;const sp=a.temperature!=null?fmtT(toF(Number(a.temperature),a.temperature_unit)):(a.target_temp_low!=null?fmtT(toF(Number(a.target_temp_low),a.temperature_unit))+'–'+fmtT(toF(Number(a.target_temp_high),a.temperature_unit)):null);if(sp)kv+=`<div><span>Set to</span><b>${sp}</b></div>`;if(TH.s)kv+=`<div><span>Mode</span><b>${esc(pretty(TH.s.state))}</b></div>`}
  if(!kv)kv='<div><span>Sensors</span><b>'+(T.n||0)+'</b></div>';
  h+=`<div class="card"><div class="card-h"><span class="over">${icon('temperature')}Climate</span>${TH&&TH.s&&ctlOn()?`<button class="minib" data-thermo="${esc(TH.d.id)}">Adjust</button>`:''}</div><div class="climate">${gauge(T.v,T.v!=null?tempColor(T.v):'#7A8899')}<div class="kv">${kv}</div></div></div>`}
 if(O.mapped)h+=`<div class="card"><div class="presence"><span class="pdot${O.occ?' on':''}">${icon('presence')}</span><div><b>${O.occ==null?'No reading':O.occ?'Someone is here':'Room is clear'}</b><small>${O.since?(O.occ?'Detected ':'Clear since ')+agoLong(O.since):'Presence sensor'}</small></div></div></div>`;
 const LX=roomLux(r);
 if(LX.mapped){let items=LX.list.map(x=>`<div><span>${esc(x.d.name)}</span><b>${Math.round(Number(x.s.state))} lx</b></div>`).join('');
  if(!items)items='<div><span>Ambient light</span><b>No reading</b></div>';
  h+=`<div class="card"><div class="card-h"><span class="over">☀ Ambient illuminance</span><span class="chip">${LX.value!=null?Math.round(LX.value)+' lx':'Unavailable'}</span></div><div class="kv" style="padding:12px">${items}</div></div>`;
 }
 const gs=groups(r);
 if(!ds.length)h+=`<div class="empty">${icon('room')}<div style="margin-top:6px">No devices linked to this room.</div><button class="minib" style="margin-top:10px" data-settings="rooms">Link devices</button></div>`;
 if(L.known&&ctlOn())h+=`<div class="lightbar"><span>${icon('light')}${L.on.length?L.on.length+' of '+L.known+' lights on':'All lights off'}</span><button class="minib" data-roomlights="on"${L.on.length===L.known?' disabled':''}>All on</button><button class="minib" data-roomlights="off"${!L.on.length?' disabled':''}>All off</button></div>`;
 for(const g of gs){h+=gs.length>1||r.reference?`<div class="dgrp">${esc(g.area)}</div>`:'<div class="dgrp">Devices</div>';h+='<div class="devs">'+g.devices.map(devTile).join('')+'</div>'}
 body.innerHTML=h;
}
function chartSVG(series,o={}){
 /* series: [{pts:[[t,v]],color,fill}] */
 const W=320,H=o.h||110,pad=[4,6,16,4];const all=series.flatMap(s=>s.pts);if(all.length<2)return'<div class="empty" style="padding:24px">Collecting history…</div>';
 const t0=Math.min(...all.map(p=>p[0])),t1=Math.max(...all.map(p=>p[0]));let v0=Math.min(...all.map(p=>p[1])),v1=Math.max(...all.map(p=>p[1]));
 if(o.zero)v0=Math.min(0,v0);const pr=(v1-v0)||1;v0-=pr*.08;v1+=pr*.12;
 const X=t=>pad[3]+(t-t0)/((t1-t0)||1)*(W-pad[1]-pad[3]),Y=v=>pad[0]+(1-(v-v0)/(v1-v0))*(H-pad[0]-pad[2]);
 let out=`<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">`;
 for(let i=0;i<=3;i++){const y=pad[0]+i*(H-pad[0]-pad[2])/3;out+=`<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="rgba(127,127,127,.13)" stroke-dasharray="2 4"/>`}
 series.forEach((s,k)=>{if(s.pts.length<2)return;const d=s.pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('');
  if(s.fill){out+=`<defs><linearGradient id="g${k}${o.id||''}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".35"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient></defs><path d="${d}L${X(s.pts.at(-1)[0])} ${H-pad[2]}L${X(s.pts[0][0])} ${H-pad[2]}Z" fill="url(#g${k}${o.id||''})"/>`}
  out+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`});
 const fmtH=t=>new Date(t*1000).toLocaleTimeString([],{hour:'numeric'});
 for(let i=0;i<=4;i++){const t=t0+(t1-t0)*i/4;out+=`<text x="${X(t)}" y="${H-3}" font-size="9" fill="var(--ink-3)" text-anchor="${i===0?'start':i===4?'end':'middle'}" font-family="var(--mono)">${fmtH(t)}</text>`}
 return out+'</svg>';
}
function powerSeries(){
 let pts=(hist?.power?.points||[]).slice();const lastT=pts.length?pts.at(-1)[0]:0;for(const p of sess)if(p[0]>lastT)pts.push(p);
 const cut=Date.now()/1000-86400;return pts.filter(p=>p[0]>=cut);
}
function fmtPower(v,unit){if(v==null||!isFinite(v))return'—';unit=unit||'W';if(/^W$/i.test(unit)&&Math.abs(v)>=1000)return(v/1000).toFixed(2).replace(/0$/,'')+'<small>kW</small>';return Math.round(v).toLocaleString()+'<small>'+esc(unit)+'</small>'}
function renderOverview(){
 $('i-over').textContent='Overview';$('i-title').textContent=general.title;
 const allDev=Object.entries(config.roomDevices).flatMap(([a,ds])=>ds.map(d=>({id:d[0],name:d[1],kind:d[2],area:a})));
 const uniq=[...new Map(allDev.map(d=>[d.id,d])).values()];
 $('i-desc').textContent=uniq.length+' linked devices across '+ifcRooms.filter(r=>(r.haAreas||[]).length).length+' rooms';
 const lights=uniq.filter(d=>d.kind==='light'),lon=lights.filter(d=>get(d.id)?.state==='on'),occ=ifcRooms.filter(r=>roomOcc(r).occ);
 const pw=get(config.metrics.power),pv=usable(pw)?Number(pw.state):null;
 $('i-stats').innerHTML=`<div class="stat"${config.metrics.power?'':' hidden'}><span>Power</span><b style="color:var(--accent)">${fmtPower(pv,pw?.attributes?.unit_of_measurement).replace(/<small>/,'<small style="font-size:11px;color:var(--ink-3)">')}</b></div><div class="stat"><span>Lights on</span><b style="color:${lon.length?'var(--amber)':''}">${connected||demo?lon.length+'/'+lights.length:'—'}</b></div><div class="stat"><span>Occupied</span><b style="color:${occ.length?'var(--teal)':''}">${connected||demo?occ.length:'—'}</b></div>`;
 let h='';
 const ps=powerSeries();
 if(!config.metrics.power);
 else if(ps.length>1){const vals=ps.map(p=>p[1]),avg=vals.reduce((a,b)=>a+b,0)/vals.length,unit=hist?.power?.unit||pw?.attributes?.unit_of_measurement||'W';
  h+=`<div class="card"><div class="card-h"><span class="over">${icon('bolt')}Power · 24 h</span><span class="chip">avg ${fmtPower(avg,unit).replace(/<\/?small>/g,'')}</span></div>${chartSVG([{pts:ps,color:'#FF7A45',fill:true}],{zero:true,id:'p'})}<div class="chart-legend"><span>Peak <b class="num" style="color:var(--ink)">${fmtPower(Math.max(...vals),unit).replace(/<\/?small>/g,'')}</b></span><span>Low <b class="num" style="color:var(--ink)">${fmtPower(Math.min(...vals),unit).replace(/<\/?small>/g,'')}</b></span></div></div>`}
 else h+=`<div class="card"><div class="card-h"><span class="over">${icon('bolt')}Power · 24 h</span></div>${chartSVG([])}</div>`;
 const ti=(hist?.inside?.points||[]).map(p=>[p[0],toF(p[1],hist.inside.unit)]),to=(hist?.outside?.points||[]).map(p=>[p[0],toF(p[1],hist.outside.unit)]);
 if(ti.length>1||to.length>1){const conv=pts=>TU==='C'?pts.map(p=>[p[0],(p[1]-32)*5/9]):pts;
  h+=`<div class="card"><div class="card-h"><span class="over">${icon('temperature')}Temperature · 24 h</span></div>${chartSVG([{pts:conv(to),color:'#5AA9FF'},{pts:conv(ti),color:'#3DD6A0'}],{id:'t'})}<div class="chart-legend"><span><i style="background:#3DD6A0"></i>Inside ${ti.length?fmtT(ti.at(-1)[1]):''}</span><span><i style="background:#5AA9FF"></i>Outside ${to.length?fmtT(to.at(-1)[1]):''}</span></div></div>`}
 /* active now */
 const act=[];
 for(const d of uniq){const s=get(d.id);if(d.kind!=='presence'&&d.kind!=='climate'&&isActive(d,s))act.push({d,s})}
 const roomOfArea=a=>ifcRooms.find(r=>(r.haAreas||[]).includes(a));
 h+=`<div class="card"><div class="card-h"><span class="over">${icon('check')}Active now</span><span style="display:flex;gap:6px;align-items:center">${ctlOn()&&lon.length?'<button class="minib" data-alloff>All lights off</button>':''}<span class="chip">${act.length}</span></span></div>`;
 if(!act.length)h+=`<div class="note">${connected||demo?'Everything is off.':'Waiting for Home Assistant.'}</div>`;
 else h+='<div class="list">'+act.map(({d,s})=>{const r=roomOfArea(d.area);const col=d.kind==='light'||d.kind==='switch'?'var(--amber)':'var(--blue)',bg=d.kind==='light'||d.kind==='switch'?'var(--amber-soft)':'var(--blue-soft)';return`<div class="li"><${ctlOn()&&canToggle(d)?`button data-act="toggle" data-eid="${esc(d.id)}" title="Turn off"`:'span'} class="di" style="background:${bg};color:${col}">${icon(devKindIcon(d))}</${ctlOn()&&canToggle(d)?'button':'span'}><button class="li-open" data-room="${esc(r?.key||'')}"><span class="t">${esc(d.name)}<small>${esc(d.area)}</small></span><span class="v">${esc(devText(d,s))}</span></button></div>`}).join('')+'</div>';
 h+='</div>';
 if(occ.length)h+=`<div class="card"><div class="card-h"><span class="over">${icon('presence')}Occupied rooms</span></div><div class="list">${occ.map(r=>`<button class="li" data-room="${esc(r.key)}"><span class="di" style="background:var(--teal-soft);color:var(--teal)">${icon('presence')}</span><span class="t">${esc(r.name)}<small>${esc(floorName(r.level))}</small></span><span class="v">${esc(ago(roomOcc(r).since))}</span></button>`).join('')}</div></div>`;
 /* attention */
 if(connected||demo){const bad=uniq.filter(d=>!usable(get(d.id)));
  for(const [k,id] of Object.entries(config.metrics))if(id&&!uniq.some(d=>d.id===id)&&!usable(get(id)))bad.push({id,name:pretty(k)+' metric',kind:'alert',area:'Top bar'});
  h+=`<div class="card"><div class="card-h"><span class="over">${icon('alert')}Needs attention</span><span class="chip${bad.length?'':' occ'}">${bad.length||'All good'}</span></div>`;
  h+=bad.length?'<div class="list">'+bad.map(d=>{const s=get(d.id);const r=roomOfArea(d.area);return`<button class="li" data-room="${esc(r?.key||'')}"><span class="di" style="background:rgba(255,107,107,.14);color:var(--bad)">${icon(d.kind==='alert'?'alert':devKindIcon(d))}</span><span class="t">${esc(d.name)}<small>${esc(d.id)}</small></span><span class="v">${esc(s?pretty(s.state):'Not found')}</span></button>`}).join('')+'</div>':'<div class="note">Every linked entity is reporting.</div>';
  h+='</div>'}
 h+=`<div class="card"><div class="card-h"><span class="over">Connection</span></div><div class="status-box">${connected?icon('check'):icon('alert')}<div>${demo?'Showing <b>sample data</b>. Nothing is read from or sent to Home Assistant.':connected?'Connected to Home Assistant. Device controls are '+(ctl.enabled?'<b>on</b>.':'<b>off</b>, so this dashboard only shows states.'):esc(reason||'Not connected to Home Assistant.')}</div></div><button class="minib" style="margin-top:10px" data-settings="${connected?'general':'connection'}">Open settings</button></div>`;
 $('i-body').innerHTML=h;
 for(const b of $('i-body').querySelectorAll('[data-room]'))if(b.dataset.room)b.onclick=()=>selectRoom(roomById.get(b.dataset.room),true);
}

/* ---------- vitals ---------- */
const WX={'clear-night':'Clear','cloudy':'Cloudy','exceptional':'Severe weather','fog':'Fog','hail':'Hail','lightning':'Thunderstorms','lightning-rainy':'Thunderstorms','partlycloudy':'Partly cloudy','pouring':'Heavy rain','rainy':'Rain','snowy':'Snow','snowy-rainy':'Sleet','sunny':'Sunny','windy':'Windy','windy-variant':'Windy'};
const wxLabel=s=>WX[s]||pretty(s);
function weatherIcon(c){c=String(c||'');if(/clear-night/.test(c))return'moon';if(/sunny|clear/.test(c))return'sun';if(/partly/.test(c))return'partly';if(/lightning|thunder/.test(c))return'storm';if(/snow|hail/.test(c))return'snow';if(/rain|pour/.test(c))return'rain';if(/fog/.test(c))return'fog';if(/wind/.test(c))return'wind';return'cloud'}
function sparkline(){
 const ps=powerSeries().slice(-160),el=$('spark');if(ps.length<2){el.innerHTML='';return}
 const vs=ps.map(p=>p[1]),lo=Math.min(...vs),hi=Math.max(...vs)||1,t0=ps[0][0],t1=ps.at(-1)[0]||1;
 const d=ps.map((p,i)=>(i?'L':'M')+((p[0]-t0)/((t1-t0)||1)*84).toFixed(1)+' '+(28-(p[1]-lo)/((hi-lo)||1)*24).toFixed(1)).join('');
 el.innerHTML=`<defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FF7A45" stop-opacity=".4"/><stop offset="1" stop-color="#FF7A45" stop-opacity="0"/></linearGradient></defs><path d="${d}L84 30L0 30Z" fill="url(#sg)"/><path d="${d}" fill="none" stroke="#FF7A45" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`}
function renderVitals(){
 const m=config.metrics,na=demo||connected?'Unavailable':'Not connected';
 const temp=(s,attr)=>!usable(s)?null:s.attributes?.[attr]!=null?toF(Number(s.attributes[attr]),s.attributes.temperature_unit):isFinite(Number(s.state))?toF(Number(s.state),s.attributes?.unit_of_measurement):null;
 for(const [el,id] of[['v-out',m.outside],['v-pow',m.power],['v-in',m.inside]])$(el).hidden=!id;
 const w=get(m.outside),wt=temp(w,'temperature');$('v-out-ico').innerHTML=icon(/^weather/.test(m.outside)?weatherIcon(w?.state):'temperature');
 if(wt!=null){$('v-out-v').innerHTML=fmtT(wt);$('v-out-d').textContent=/^weather/.test(m.outside)?wxLabel(w.state)+(w.attributes.humidity!=null?' · '+Math.round(w.attributes.humidity)+'% RH':''):'Outdoor sensor'}else{$('v-out-v').textContent='—';$('v-out-d').textContent=na}
 const p=get(m.power);
 if(usable(p)&&isFinite(Number(p.state))){$('v-pow-v').innerHTML=fmtPower(Number(p.state),p.attributes?.unit_of_measurement);const ps=powerSeries();$('v-pow-d').textContent=ps.length>3?'24 h avg '+fmtPower(ps.reduce((a,b)=>a+b[1],0)/ps.length,p.attributes?.unit_of_measurement).replace(/<\/?small>/g,' ').trim():'Live'}else{$('v-pow-v').textContent='—';$('v-pow-d').textContent=na}
 sparkline();
 const t=get(m.inside),it=temp(t,'current_temperature');
 if(it!=null){const a=t.attributes;$('v-in-v').innerHTML=fmtT(it);const sp=/^climate/.test(m.inside)&&a.temperature!=null?' → '+fmtT(toF(Number(a.temperature),a.temperature_unit)):'';$('v-in-d').textContent=/^climate/.test(m.inside)?pretty(a.hvac_action||t.state)+sp:'Indoor sensor'}else{$('v-in-v').textContent='—';$('v-in-d').textContent=na}
 const all=[...new Map(Object.entries(config.roomDevices).flatMap(([a,ds])=>ds.map(d=>[d[0],{id:d[0],name:d[1],kind:d[2],area:a}]))).values()];
 const lights=all.filter(d=>d.kind==='light'),known=lights.filter(d=>usable(get(d.id))),on=known.filter(d=>get(d.id).state==='on');
 $('v-lit').classList.toggle('lit',on.length>0);
 if(known.length){$('v-lit-v').innerHTML=on.length+'<small>/'+lights.length+'</small>';const areas=[...new Set(on.map(d=>d.area))];$('v-lit-d').textContent=areas.length?areas.slice(0,3).join(', ')+(areas.length>3?' +'+(areas.length-3):''):'All off'}else{$('v-lit-v').textContent='—';$('v-lit-d').textContent=na}
 const occ=ifcRooms.filter(r=>roomOcc(r).occ),occKnown=ifcRooms.some(r=>roomOcc(r).occ!=null);
 $('v-occ').classList.toggle('occ',occ.length>0);
 if(occKnown){$('v-occ-v').innerHTML=occ.length+'<small>room'+(occ.length===1?'':'s')+'</small>';$('v-occ-d').textContent=occ.map(r=>r.name).join(', ')||'Nobody detected'}else{$('v-occ-v').textContent='—';$('v-occ-d').textContent=na}
 const vac=[...new Set([...all.filter(d=>d.kind==='vacuum').map(d=>d.id),...Object.values(VAC_DEF).map(v=>v.entity)])].map(id=>({id,s:get(id),name:all.find(d=>d.id===id)?.name||Object.values(VAC_DEF).find(v=>v.entity===id)?.name||id.split('.')[1]}));
 $('v-vac').hidden=!vac.length;$('v-lit').hidden=!lights.length;$('v-occ').hidden=!all.some(d=>d.kind==='presence');
 const vk=vac.filter(v=>usable(v.s));
 if(vk.length){const cl=vk.filter(v=>['cleaning','returning'].includes(v.s.state));$('v-vac-v').innerHTML=cl.length?cl.length+'<small>cleaning</small>':'<span style="font-size:16px">'+esc(pretty(vk[0].s.state))+'</span>';$('v-vac-d').textContent=vk.map(v=>v.name+' '+pretty(v.s.state).toLowerCase()).join(' · ')}else{$('v-vac-v').textContent='—';$('v-vac-d').textContent=na}
}
function renderStatus(){
 const el=$('live');el.className='live '+(demo?'demo':connected?'on':lastOk||!firstLoad?'off':'');
 $('live-t').textContent=demo?'Sample data':connected?'Live':firstLoad?'Connecting…':'Offline';
 $('homeview-connection').textContent=$('live-t').textContent;
 $('ago').textContent=connected&&lastOk?'· '+(Date.now()-lastOk<15000?'just now':Math.round((Date.now()-lastOk)/1000)+'s ago'):'';
 $('b-demo').classList.toggle('on',demo);
}
setInterval(renderStatus,5000);

/* ---------- data ---------- */
function refreshAll(){states=demo?demoStates():liveStates;TU=tempUnitPref();
 if(!layerChosen&&(connected||demo)&&firstData){firstData=false;setLayer('lights',false)}
 renderStatus();renderVitals();renderRoomList();renderInspector();paintPins();paintLegend();renderSheet();renderCameraPins();dirty=true}
let firstData=true;
async function pull(){
 if(location.protocol==='file:'){firstLoad=false;reason='Opened as a file';refreshAll();return}
 try{const r=await fetch('api/states',{cache:'no-store'});if(!r.ok)throw Error();const d=await r.json();if(!d||typeof d.states!=='object')throw Error();
  if(d.rev&&d.rev!==defaultConfig.rev&&$('settings').hidden&&$('plan-editor').hidden){location.reload();return}
  liveStates=d.states;haUnit=d.unit||haUnit;connected=!!d.connected;reason=d.reason||'';if(d.controls)ctl=d.controls;applyHeld();if(connected){lastOk=Date.now();const p=liveStates[config.metrics.power];if(usable(p)&&isFinite(Number(p.state))){sess.push([Date.now()/1000,Number(p.state)]);if(sess.length>8000)sess.shift()}}}
 catch(e){connected=false;liveStates={};reason='Dashboard server unreachable'}
 firstLoad=false;refreshAll();
}
async function pullHistory(){
 if(demo||location.protocol==='file:')return;
 try{const r=await fetch('api/history',{cache:'no-store'});if(!r.ok)return;const d=await r.json();if(d)hist=d;refreshAll()}catch(e){}
}

/* sample data */
function demoStates(){
 const m=config.metrics,now=Date.now()/1000,watts=()=>String(Math.round(520+260*Math.sin(now/600)+Math.random()*60));
 if(demoCache){if(m.power)demoCache[m.power]={...demoCache[m.power],state:watts()};return demoCache}
 /* the same made-up reading for an entity every time, whatever it is called */
 const seed=id=>{let h=7;for(const c of id)h=(h*31+c.charCodeAt(0))>>>0;return(h%1000)/1000};
 const U=general.temperature==='C'?'°C':'°F',T=f=>U==='°C'?Math.round((f-32)*50/9)/10:f;
 const d={},S=(id,state,attributes={})=>{if(id)d[id]={state:String(state),attributes,last_changed:new Date(Date.now()-(1+seed(id)*90)*60000).toISOString()}};
 const colors=[[255,196,120],[255,170,95],[150,90,255],[60,140,255],[255,205,150]];
 const make=(id,kind)=>{const r=seed(id),dom=id.split('.')[0];
  if(dom==='weather')S(id,'partlycloudy',{temperature:T(61),temperature_unit:U,humidity:54});
  else if(kind==='climate')S(id,'heat',{current_temperature:T(69),temperature:T(70),temperature_unit:U,hvac_action:'heating',current_humidity:38,hvac_modes:['off','heat','cool','heat_cool'],min_temp:T(45),max_temp:T(92),target_temp_step:U==='°C'?.5:1});
  else if(kind==='temperature')S(id,T(Math.round((66+r*8)*10)/10),{unit_of_measurement:U});
  else if(kind==='humidity')S(id,Math.round(36+r*14),{unit_of_measurement:'%'});
  else if(kind==='illuminance')S(id,Math.round(10+r*90),{unit_of_measurement:'lx'});
  else if(kind==='battery')S(id,Math.round(40+r*60),{unit_of_measurement:'%'});
  else if(kind==='presence')S(id,r>.3||id.includes('living')?'on':'off');
  else if(kind==='contact')S(id,'off');
  else if(kind==='lock')S(id,'locked');
  else if(kind==='light')S(id,r>.4?'on':'off',r>.4?{brightness:Math.round(90+r*150),rgb_color:colors[Math.floor(r*997)%5]}:{});
  else if(kind==='fan')S(id,r>.4?'on':'off',{percentage:33});
  else if(kind==='switch')S(id,r>.5?'on':'off');
  else if(kind==='cover')S(id,'open',{current_position:70});
  else if(kind==='player')S(id,'playing',{media_title:'Sample movie',volume_level:.35});
  else if(kind==='vacuum')S(id,'cleaning');
  else if(kind==='media')S(id,'Off',{options:['Off','Watch TV','Listen to music']});
  else S(id,'unknown')};
 for(const ds of Object.values(config.roomDevices))for(const [id,,kind] of ds)make(id,kind);
 make2(m.outside,/^weather/.test(m.outside)?'':'temperature');make2(m.inside,/^climate/.test(m.inside)?'climate':'temperature');
 if(m.power)S(m.power,watts(),{unit_of_measurement:'W'});
 function make2(id,kind){if(id&&!d[id])make(id,kind)}
 demoCache=d;return d;
}
function demoHistory(){const now=Date.now()/1000,pts=[],ti=[],to=[];for(let i=288;i>=0;i--){const t=now-i*300,h=new Date(t*1000).getHours()+new Date(t*1000).getMinutes()/60;
 pts.push([t,Math.max(180,420+380*Math.exp(-((h-18.5)**2)/4)+260*Math.exp(-((h-7.5)**2)/1.5)+90*Math.sin(t/900)+Math.random()*70)]);
 ti.push([t,68.4+1.2*Math.sin((h-15)/24*2*Math.PI)+Math.random()*.15]);to.push([t,58+7*Math.sin((h-9)/24*2*Math.PI)])}
 return{power:{unit:'W',points:pts},inside:{unit:'°F',points:ti},outside:{unit:'°F',points:to}}}

/* ---------- palette ---------- */
const palBg=$('pal-bg'),palIn=$('pal-in'),palList=$('pal-list');let palItems=[],palIdx=0;
function palData(){const items=[];
 for(const r of allRooms)if(!r.reference||opt.refs)items.push({type:'room',r,title:r.name,sub:floorName(r.level)+(r.reference?' · area marker':''),ico:r.reference?'pin':'room',v:''});
 for(const [area,ds] of Object.entries(config.roomDevices))for(const [id,name,kind] of ds){const r=ifcRooms.find(x=>(x.haAreas||[]).includes(area));const s=get(id);items.push({type:'dev',r,title:name,sub:area+' · '+id,ico:devKindIcon({kind,name,id}),v:devText({kind,id},s)})}
 return items}
function openPal(){palBg.classList.add('open');palIn.value='';palIdx=0;renderPal();palIn.focus()}
function closePal(){palBg.classList.remove('open')}
function renderPal(){const q=palIn.value.toLowerCase().trim();palItems=palData().filter(i=>!q||(i.title+' '+i.sub).toLowerCase().includes(q)).slice(0,60);palIdx=clamp(palIdx,0,Math.max(0,palItems.length-1));
 palList.innerHTML=palItems.length?palItems.map((i,k)=>`<button class="pal-item${k===palIdx?' on':''}" data-k="${k}"><span class="di">${icon(i.ico)}</span><span class="t">${esc(i.title)}<small>${esc(i.sub)}</small></span><span class="v">${esc(i.v)}</span></button>`).join(''):'<div class="empty">No matches</div>';
 for(const b of palList.querySelectorAll('[data-k]'))b.onclick=()=>pickPal(+b.dataset.k);
 palList.querySelector('.on')?.scrollIntoView({block:'nearest'})}
function pickPal(k){const i=palItems[k];if(!i)return;closePal();if(i.r)selectRoom(i.r,true)}
palIn.addEventListener('input',()=>{palIdx=0;renderPal()});
palIn.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){palIdx++;renderPal();e.preventDefault()}else if(e.key==='ArrowUp'){palIdx--;renderPal();e.preventDefault()}else if(e.key==='Enter'){pickPal(palIdx)}else if(e.key==='Escape')closePal()});
palBg.addEventListener('click',e=>{if(e.target===palBg)closePal()});

/* ---------- options menu ---------- */
const menu=$('menu-opts');
function renderMenu(){
 const fc=model.objects.filter(o=>o.category==='furniture').length,sc=model.objects.filter(o=>['structure','services'].includes(o.category)).length;
 const T=(k,label,extra='',dis=false)=>`<button class="mi${opt[k]?' on':''}" data-opt="${k}"${dis?' disabled style="opacity:.4"':''}>${label}${extra?`<small>${extra}</small>`:''}<span class="tg"></span></button>`;
 menu.innerHTML='<button class="mi" type="button" data-settings="general">All settings <span class="chevron">›</span></button>'+(VAC_IDS.length?'<button class="mi" id="menu-vacuum-settings" type="button">Vacuum map alignment <span class="chevron">›</span></button>':'')+'<div class="mh">Model</div>'+T('explode','Exploded levels','',mode!=='whole')+T('roof','Roof & ceilings')+T('cut','Wall cutaway')+T('furniture','Furniture',fc)+(sc?T('systems','Structure & services',sc):'')+'<div class="mh">Labels</div>'+T('labels','Room labels')+(refRooms.length?T('refs','Area markers',refRooms.length):'')+T('ids','Entity IDs on device tiles')+'<div class="mh">Display</div>'+T('orbit','Idle orbit (wall display)');
 if($('menu-vacuum-settings'))$('menu-vacuum-settings').onclick=e=>{e.stopPropagation();menu.classList.remove('open');vacOpenAlignment()};
 for(const b of menu.querySelectorAll('[data-opt]'))b.onclick=e=>{e.stopPropagation();const k=b.dataset.opt;opt[k]=!opt[k];LS.set('opt',opt);if(k==='refs'&&!opt.refs&&selected?.reference)selectRoom(null);extKey='';applyOpts();renderMenu();renderRoomList();dirty=true}}
function applyOpts(){document.body.classList.toggle('show-ids',opt.ids)}
$('b-opts').onclick=e=>{e.stopPropagation();if(menu.classList.toggle('open')){renderMenu();const b=$('b-opts').getBoundingClientRect();menu.style.left=clamp(b.left+b.width/2-120,8,innerWidth-250)+'px';menu.style.bottom=(innerHeight-b.top+12)+'px';menu.style.top='auto'}};
document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.classList.remove('open')});

/* ---------- theme ---------- */
function setTheme(t){theme=t;document.documentElement.dataset.theme=t;LS.set('theme',t);$('theme-ico').innerHTML=t==='dark'?IC.sun:IC.moon;dirty=true}

/* ---------- toast ---------- */
let toastT;function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2200)}

/* ---------- wiring ---------- */
{const box=$('floors'),row=(key,name,sub,path)=>`<button class="floor" data-mode="${esc(key)}"><span class="ico"><svg class="i" viewBox="0 0 24 24">${path}</svg></span><span><b>${esc(name)}</b><small>${esc(sub)}</small></span><span class="meta" data-meta="${esc(key)}"></span></button>`;
 let h=FLOORS.length>1?row('whole','Whole home','Stacked levels','<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>'):'';
 for(const id of[...FLOORS].reverse()){const n=ifcRooms.filter(r=>r.level===id).length;h+=row(String(id),floorName(id),n+(n===1?' room':' rooms'),zOf(id)<-3?'<path d="M4 17h16"/><path d="M4 21h16"/><path d="M8 13V7h8v6"/><path d="M12 3v4"/>':'<path d="M4 7h16v13H4z"/><path d="M4 12h7v8M15 7v6h5"/>')}
 box.innerHTML=h;box.classList.toggle('many',FLOORS.length>4);$('homeview-floors').innerHTML=FLOORS.map(id=>`<button type="button" data-hvo="floor:${esc(String(id))}">${esc(floorName(id))}</button>`).join('')}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>setMode(b.dataset.mode);
for(const b of document.querySelectorAll('[data-layer]'))b.onclick=()=>{setLayer(b.dataset.layer);if(b.dataset.layer==='vacuum')vacOpen()};
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>setView(b.dataset.view);
for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>{const g=b.dataset.go;if(g==='thermo'){if(ctlOn()&&findDev(config.metrics.inside))openSheet(config.metrics.inside);else setLayer('climate')}else if(g==='overview'){selectRoom(null);document.body.classList.add('has-sel');document.body.classList.remove('hide-right')}else setLayer(g)};
$('b-reset').onclick=resetView;$('b-center').onclick=centerView;$('b-search').onclick=openPal;$('b-search2').onclick=openPal;
$('b-home').onclick=()=>{selectRoom(null);document.body.classList.add('has-sel');document.body.classList.remove('hide-right');resetView()};
$('b-close').onclick=()=>{if(selected)selectRoom(null);else{document.body.classList.remove('has-sel');if(innerWidth>860)document.body.classList.add('hide-right');dirty=true}};
$('b-focus').onclick=()=>selected&&flyTo(selected);
$('b-theme').onclick=()=>setTheme(theme==='dark'?'light':'dark');
$('b-demo').onclick=()=>{demo=!demo;if(demo){hist=demoHistory();toast('Sample data on · nothing is read from Home Assistant')}else{hist=null;demoCache=null;pullHistory();toast('Sample data off')}refreshAll()};
$('b-full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{})};
if($('b-tour'))$('b-tour').onclick=()=>$('matter').classList.add('open');$('b-tourclose').onclick=()=>$('matter').classList.remove('open');
const TOURS=defaultConfig.scans||[];
let tour=0,tourOk=false;const tourFrames={};
const tourURL=k=>'https://my.matterport.com/show/?m='+encodeURIComponent(TOURS[k].id);
function showTour(k){tour=k;
 $('scan-seg').innerHTML=TOURS.length>1?TOURS.map((t,i)=>`<button data-scan="${i}" class="${i===k?'active':''}">${esc(t.name)}</button>`).join(''):'';
 for(const b of $('scan-seg').querySelectorAll('[data-scan]'))b.onclick=()=>showTour(+b.dataset.scan);
 $('scan-open').href=tourURL(k);$('b-loadtour').textContent='Load '+TOURS[k].name;
 if(tourOk&&!tourFrames[k]){const f=document.createElement('iframe');f.src=tourURL(k)+'&play=1';f.allow='fullscreen; xr-spatial-tracking';f.allowFullscreen=true;f.title=TOURS[k].name;$('matter-frames').append(f);tourFrames[k]=f}
 for(const [key,f] of Object.entries(tourFrames))f.classList.toggle('on',+key===k);
 $('matter-intro').hidden=tourOk;
}
$('b-loadtour').onclick=()=>{tourOk=true;showTour(tour)};
if(TOURS.length)showTour(0);else $('b-tour').remove();
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();palBg.classList.contains('open')?closePal():openPal();return}
 if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)||!$('settings').hidden||!$('plan-editor').hidden)return;if(e.metaKey||e.ctrlKey||e.altKey)return;
 const k=e.key.toLowerCase();lastInput=performance.now();
 if(k==='escape'){if(sheetId)closeSheet();else if($('pin-bg').classList.contains('open'))$('pin-bg').classList.remove('open');else if($('matter').classList.contains('open'))$('matter').classList.remove('open');else if(selected)selectRoom(null);menu.classList.remove('open')}
 else if(k==='/'){e.preventDefault();openPal()}
 else if(k>='1'&&k<='9'){const b=document.querySelectorAll('[data-mode]')[k-1];if(b)setMode(b.dataset.mode)}
 else if(k==='s')$('b-settings').click();
 else if(k==='z')setLayer('zones');else if(k==='l')setLayer('lights');else if(k==='c')setLayer('climate');else if(k==='p')setLayer('presence');else if(k==='m')setLayer('model');
 else if(k==='v')setView(isPlan?'3d':'plan');else if(k==='r')resetView();else if(k==='t')setTheme(theme==='dark'?'light':'dark');else if(k==='f')$('b-full').click();
 else if(k==='h')$('b-home').click();else if(k==='g')centerView();
 else if(k==='[')document.body.classList.toggle('hide-left'),dirty=true;else if(k===']')document.body.classList.toggle('hide-right'),dirty=true;
});
addEventListener('hashchange',()=>location.reload());

/* ---------- device control ---------- */
let ctl={enabled:false,pin:false,garage:false};
const pending=new Set(),held=new Map();
const CTL_KINDS=new Set(['light','switch','fan','vacuum','media','climate','cover','player']);
const CTL_DOMAINS=new Set(['light','switch','fan','vacuum','select','climate','cover','input_boolean','media_player']);
const ctlOn=()=>demo||(connected&&ctl.enabled);
const isGate=d=>d.kind==='cover'&&['garage','gate','door'].includes(get(d.id)?.attributes?.device_class);
const canControl=d=>CTL_KINDS.has(d.kind)&&CTL_DOMAINS.has(d.id.split('.')[0])&&!(isGate(d)&&!ctl.garage&&!demo);
const canToggle=d=>['light','switch','fan','input_boolean'].includes(d.id.split('.')[0]);
function findDev(id){for(const [area,ds] of Object.entries(config.roomDevices))for(const [eid,name,kind] of ds)if(eid===id)return{id:eid,name,kind,area};return null}
const store=()=>demo?demoCache:liveStates;

function predict(s,action,value){
 const n={state:s?.state,last_changed:new Date().toISOString(),attributes:{...(s?.attributes||{})}};
 if(action==='toggle')n.state=s?.state==='on'?'off':'on';
 else if(action==='turn_on')n.state='on';else if(action==='turn_off')n.state='off';
 else if(action==='brightness'){n.state='on';n.attributes.brightness=Math.round(value*2.55)}
 else if(action==='percentage'){n.state=value>0?'on':'off';n.attributes.percentage=value}
 else if(action==='open_cover'){n.state='open';if(n.attributes.current_position!=null)n.attributes.current_position=100}else if(action==='close_cover'){n.state='closed';if(n.attributes.current_position!=null)n.attributes.current_position=0}
 else if(action==='position'){n.state=value>0?'open':'closed';n.attributes.current_position=value}
 else if(action==='volume')n.attributes.volume_level=value/100;
 else if(action==='media_play_pause')n.state=s?.state==='playing'?'paused':'playing';
 else if(action==='start')n.state='cleaning';else if(action==='pause')n.state='paused';else if(action==='return_to_base')n.state='returning';else if(action==='stop')n.state='idle';
 else if(action==='select_option'||action==='hvac_mode')n.state=value;
 else if(action==='temperature'){if(typeof value==='object'){n.attributes.target_temp_low=value.low;n.attributes.target_temp_high=value.high}else n.attributes.temperature=value}
 if(action!=='temperature'&&action!=='locate')n.last_changed=new Date().toISOString();else n.last_changed=s?.last_changed;
 return n;
}
async function act(id,action,value,quiet=false){
 if(!ctlOn())return false;
 const d=findDev(id);if(!d||!canControl(d))return false;
 if(!demo&&ctl.pin&&!LS.get('pin',null)){askPin(()=>act(id,action,value,quiet));return false}
 const st=store(),prev=st[id],next=predict(prev,action,value);
 st[id]=next;held.set(id,{s:next,until:Date.now()+5000});pending.add(id);refreshAll();
 if(demo){await new Promise(r=>setTimeout(r,250));pending.delete(id);refreshAll();if(!quiet)toast(d.name+' · '+devText(d,next)+' (simulated)');return true}
 try{
  const h={'Content-Type':'application/json','X-Twin-Control':'1'};const pin=LS.get('pin',null);if(pin)h['X-Twin-Pin']=pin;
  const r=await fetch('api/control',{method:'POST',headers:h,body:JSON.stringify({entity_id:id,action,value})});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok){
   if(r.status===401&&j.pin){LS.set('pin',null);st[id]=prev;held.delete(id);pending.delete(id);refreshAll();askPin(()=>act(id,action,value,quiet),'That PIN didn’t work.');return false}
   throw Error(j.error||'Action failed')}
  for(const [eid,s] of Object.entries(j.states||{})){liveStates[eid]=s;held.set(eid,{s,until:Date.now()+3000})}
  pending.delete(id);refreshAll();setTimeout(pull,1500);setTimeout(pull,5000);return true;
 }catch(e){st[id]=prev;held.delete(id);pending.delete(id);refreshAll();toast(e.message||'Couldn’t reach Home Assistant');return false}
}
function applyHeld(){const now=Date.now();for(const [id,h] of held){if(h.until<now){held.delete(id);continue}liveStates[id]=h.s}}
async function setRoomLights(r,on){const ls=devices(r).filter(d=>d.kind==='light'&&usable(get(d.id))&&(get(d.id).state==='on')!==on);await Promise.all(ls.map(d=>act(d.id,on?'turn_on':'turn_off',null,true)));if(ls.length)toast((on?'Turned on ':'Turned off ')+ls.length+' light'+(ls.length>1?'s':'')+' in '+r.name+(demo?' (simulated)':''))}
async function allLightsOff(){const ls=[...new Map(Object.values(config.roomDevices).flat().map(d=>[d[0],{id:d[0],name:d[1],kind:d[2]}])).values()].filter(d=>d.kind==='light'&&get(d.id)?.state==='on');await Promise.all(ls.map(d=>act(d.id,'turn_off',null,true)));toast('Turned off '+ls.length+' light'+(ls.length===1?'':'s')+(demo?' (simulated)':''))}

/* PIN prompt */
let pinNext=null;
function askPin(next,msg){pinNext=next;$('pin-msg').textContent=msg||'Enter the dashboard PIN to control devices. It’s remembered on this device.';$('pin-in').value='';$('pin-bg').classList.add('open');setTimeout(()=>$('pin-in').focus(),20)}
$('pin-form').addEventListener('submit',e=>{e.preventDefault();const v=$('pin-in').value.trim();if(!v)return;LS.set('pin',v);$('pin-bg').classList.remove('open');const n=pinNext;pinNext=null;n&&n()});
$('pin-bg').addEventListener('click',e=>{if(e.target===$('pin-bg')){$('pin-bg').classList.remove('open');pinNext=null}});

/* control sheet */
let sheetId=null,sliding=false,tTimer=null,tDraft=null;
function openSheet(id){sheetId=id;tDraft=null;$('ctl-bg').classList.add('open');renderSheet()}
function closeSheet(){sheetId=null;tDraft=null;clearTimeout(tTimer);$('ctl-bg').classList.remove('open')}
$('ctl-bg').addEventListener('click',e=>{if(e.target===$('ctl-bg'))closeSheet()});
function chips(list,cur,action,eid){return'<div class="chips">'+list.map(o=>`<button class="chipb${o===cur?' on':''}" data-act="${action}" data-eid="${esc(eid)}" data-val="${esc(o)}">${esc(pretty(o))}</button>`).join('')+'</div>'}
function renderSheet(){
 if(!sheetId)return;if(sliding)return;
 const d=findDev(sheetId),s=get(sheetId),el=$('ctl');if(!d){closeSheet();return}
 const a=s?.attributes||{},ok=usable(s),on=ctlOn(),busy=pending.has(d.id),act=isActive(d,s);
 const room=ifcRooms.find(r=>(r.haAreas||[]).includes(d.area));
 let body='';
 if(!on)body=`<div class="note">${connected&&!ctl.enabled?'Controls are off. Turn them on in Settings › Security.':'Connect Home Assistant, or turn on sample data, to control devices.'}</div>`;
 else if(isGate(d)&&!canControl(d))body='<div class="note">Garage doors and gates are read-only. You can allow them in Settings › Security.</div>';
 else if(!ok)body=`<div class="note">This device is ${esc(s?pretty(s.state).toLowerCase():'not found in Home Assistant')}, so it can’t be controlled right now.</div>`;
 else if(d.kind==='light'||d.kind==='switch'||d.kind==='fan'){
  body+=`<button class="bigtog${s.state==='on'?' on':''}${d.kind==='fan'?' fan':''}" data-act="toggle" data-eid="${esc(d.id)}"><span class="knob">${icon(devKindIcon(d))}</span><span><b>${s.state==='on'?'On':'Off'}</b><small>Tap to turn ${s.state==='on'?'off':'on'}</small></span></button>`;
  const mono=Array.isArray(a.supported_color_modes)&&a.supported_color_modes.length===1&&a.supported_color_modes[0]==='onoff';
  if(d.kind==='light'&&!mono){const v=s.state==='on'&&a.brightness!=null?Math.max(1,Math.round(a.brightness/2.55)):s.state==='on'?100:0;
   body+=`<div class="ctl-row"><span>Brightness</span><b class="num" id="rng-v">${v?v+'%':'Off'}</b></div><input class="rng" type="range" min="1" max="100" value="${v||50}" data-act="brightness" data-eid="${esc(d.id)}" style="--p:${v}%">`}
  if(d.kind==='fan'){const v=s.state==='on'?(a.percentage??100):0,st=a.percentage_step||1;
   body+=`<div class="ctl-row"><span>Speed</span><b class="num" id="rng-v">${v?Math.round(v)+'%':'Off'}</b></div><input class="rng blue" type="range" min="0" max="100" step="${st}" value="${v}" data-act="percentage" data-eid="${esc(d.id)}" style="--p:${v}%">`}
 }
 else if(d.kind==='vacuum'){
  body+=`<div class="ctl-big">${esc(pretty(s.state))}</div><div class="btnrow">`+[['start','Start',IC.bolt],['pause','Pause','<path d="M9 6v12M15 6v12"/>'],['return_to_base','Dock','<path d="M4 12 12 5l8 7"/><path d="M6 10.5V19h12v-8.5"/>'],['locate','Locate',IC.pin]].map(([k,t,p])=>`<button class="actb" data-act="${k}" data-eid="${esc(d.id)}"><svg class="i" viewBox="0 0 24 24">${p}</svg>${t}</button>`).join('')+'</div>'}
 else if(d.kind==='cover'){const v=a.current_position;
  body+=`<div class="ctl-big">${esc(devText(d,s))}</div><div class="btnrow">`+[['open_cover','Open','<path d="m6 14 6-6 6 6"/>'],['stop_cover','Stop','<path d="M7 7h10v10H7z"/>'],['close_cover','Close','<path d="m6 10 6 6 6-6"/>']].map(([k,t,p])=>`<button class="actb" data-act="${k}" data-eid="${esc(d.id)}"><svg class="i" viewBox="0 0 24 24">${p}</svg>${t}</button>`).join('')+'</div>';
  if(v!=null)body+=`<div class="ctl-row"><span>Position</span><b class="num" id="rng-v">${v}%</b></div><input class="rng blue" type="range" min="0" max="100" value="${v}" data-act="position" data-eid="${esc(d.id)}" style="--p:${v}%">`}
 else if(d.kind==='player'){const on=!['off','standby','unavailable'].includes(s.state),v=a.volume_level!=null?Math.round(a.volume_level*100):null;
  body+=`<div class="ctl-big">${esc(devText(d,s))}</div><div class="btnrow"><button class="actb" data-act="${on?'turn_off':'turn_on'}" data-eid="${esc(d.id)}">${icon('switch')}${on?'Turn off':'Turn on'}</button><button class="actb" data-act="media_play_pause" data-eid="${esc(d.id)}"><svg class="i" viewBox="0 0 24 24"><path d="M5 5v14l8-7zM16 6v12M20 6v12"/></svg>Play / pause</button></div>`;
  if(v!=null&&on)body+=`<div class="ctl-row"><span>Volume</span><b class="num" id="rng-v">${v}%</b></div><input class="rng blue" type="range" min="0" max="100" value="${v}" data-act="volume" data-eid="${esc(d.id)}" style="--p:${v}%">`}
 else if(d.kind==='media'){const opts=Array.isArray(a.options)?a.options:[];
  body+=`<div class="ctl-row"><span>Selected</span><b>${esc(pretty(s.state))}</b></div>`+(opts.length?chips(opts,s.state,'select_option',d.id):'<div class="note">Home Assistant didn’t list any options for this device.</div>')}
 else if(d.kind==='climate'){
  const u=a.temperature_unit||'°',step=Number(a.target_temp_step)||(/C/.test(u)?.5:1),dual=a.temperature==null&&a.target_temp_low!=null;
  const cur=a.current_temperature!=null?Number(a.current_temperature):null;
  const draft=tDraft||(dual?{low:Number(a.target_temp_low),high:Number(a.target_temp_high)}:Number(a.temperature));
  const fmt=v=>(Math.round(v*10)/10)+'°';
  body+=`<div class="thermo"><div class="t-now"><small>Now</small><b class="num">${cur!=null?fmt(cur):'—'}</b><span>${esc(pretty(a.hvac_action||s.state))}</span></div>`;
  if(s.state==='off')body+='<div class="note" style="flex:1;text-align:center">System is off</div>';
  else if(dual)body+=`<div class="steppers">${['low','high'].map(k=>`<div class="stepper"><small>${k==='low'?'Heat to':'Cool to'}</small><div><button data-act="tstep" data-k="${k}" data-d="${-step}" data-eid="${esc(d.id)}">−</button><b class="num">${fmt(draft[k])}</b><button data-act="tstep" data-k="${k}" data-d="${step}" data-eid="${esc(d.id)}">+</button></div></div>`).join('')}</div>`;
  else if(a.temperature!=null)body+=`<div class="stepper big"><small>Set to</small><div><button data-act="tstep" data-d="${-step}" data-eid="${esc(d.id)}">−</button><b class="num">${fmt(draft)}</b><button data-act="tstep" data-d="${step}" data-eid="${esc(d.id)}">+</button></div></div>`;
  body+='</div>';
  if(Array.isArray(a.hvac_modes)&&a.hvac_modes.length)body+='<div class="ctl-row"><span>Mode</span></div>'+chips(a.hvac_modes,s.state,'hvac_mode',d.id);
 }
 el.innerHTML=`<div class="ctl-h"><span class="di${act?' lit':''}">${icon(devKindIcon(d))}</span><div class="t"><b>${esc(d.name)}</b><small>${esc(d.area)}${room&&room.name!==d.area?' · '+esc(room.name):''}</small></div><button class="ibtn" id="ctl-x" title="Close">${icon('x')}</button></div><div class="ctl-b${busy?' busy':''}">${body}</div><div class="ctl-f"><span class="num">${esc(d.id)}</span><span>${s?.last_changed?'Changed '+esc(agoLong(s.last_changed)):''}</span></div>`;
 $('ctl-x').onclick=closeSheet;
}
/* event delegation for inspector + sheet */
function onAct(e){
 const t=e.target.closest('[data-act],[data-open],[data-roomlights],[data-alloff],[data-thermo]');if(!t||!e.currentTarget.contains(t))return;
 if(t.dataset.roomlights!=null){e.stopPropagation();if(selected)setRoomLights(selected,t.dataset.roomlights==='on');return}
 if(t.dataset.alloff!=null){e.stopPropagation();if(t.classList.contains('confirm')){t.classList.remove('confirm');allLightsOff()}else{t.classList.add('confirm');t.textContent='Tap again to confirm';setTimeout(()=>{if(t.isConnected){t.classList.remove('confirm');t.textContent='All lights off'}},3000)}return}
 if(t.dataset.thermo!=null){e.stopPropagation();openSheet(t.dataset.thermo);return}
 if(t.dataset.act&&t.tagName!=='INPUT'){e.stopPropagation();const id=t.dataset.eid,a=t.dataset.act;
  if(a==='tstep'){const s=get(id),A=s?.attributes||{},dual=A.temperature==null&&A.target_temp_low!=null,lo=Number(A.min_temp??40),hi=Number(A.max_temp??95),dd=Number(t.dataset.d);
   if(dual){const cur=tDraft||{low:Number(A.target_temp_low),high:Number(A.target_temp_high)};const k=t.dataset.k;cur[k]=clamp(cur[k]+dd,lo,hi);if(cur.high-cur.low<2)return;tDraft={...cur}}
   else tDraft=clamp((tDraft??Number(A.temperature))+dd,lo,hi);
   renderSheet();clearTimeout(tTimer);const v=tDraft;tTimer=setTimeout(async()=>{await act(id,'temperature',v,true);tDraft=null;renderSheet()},900);return}
  act(id,a,t.dataset.val??null);return}
 if(t.dataset.open){if(e.target.closest('button.di'))return;openSheet(t.dataset.open)}
}
$('i-body').addEventListener('click',onAct);$('ctl').addEventListener('click',onAct);
$('i-body').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset?.open){e.preventDefault();openSheet(e.target.dataset.open)}});
$('ctl').addEventListener('input',e=>{const r=e.target.closest('input.rng');if(!r)return;sliding=true;r.style.setProperty('--p',r.value+'%');const v=$('rng-v');if(v)v.textContent=(r.dataset.act==='percentage'&&+r.value===0)?'Off':r.value+'%'});
$('ctl').addEventListener('change',async e=>{const r=e.target.closest('input.rng');if(!r)return;sliding=false;await act(r.dataset.eid,r.dataset.act,Number(r.value),true);renderSheet()});

/* ---------- boot ---------- */
if(hashOpts.kiosk==='1')document.body.classList.add('hide-left');
$('title').textContent=document.title=general.title;
if(hashOpts.title)$('title').textContent=hashOpts.title.slice(0,40);
document.documentElement.dataset.theme=theme;$('theme-ico').innerHTML=theme==='dark'?IC.sun:IC.moon;applyOpts();
$('b-settings').onclick=()=>openSettings();
document.addEventListener('click',e=>{const b=e.target.closest('[data-settings]');if(b)openSettings(b.dataset.settings)});
for(const b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===mode);

/* ---------- v7 camera overlay (read-only) ---------- */
let cameraInventory={items:[],sensors:[]},cameraMarkers=new Map(),activeCamera=null,camLive=false,camReload=0;
let cameraLayouts=LS.get('cameras.v7',{});
/* Explicit export of this browser's scan and camera layouts to the server. Never silently overwrite existing browser setups. */
async function saveTwinPlacements(options={}){
 const body={version:1,matterport:{...mpConfig},cameras:{...cameraLayouts}};
 const headers={'Content-Type':'application/json','X-Twin-Control':'1'};
 const pin=LS.get('pin',null);if(pin)headers['X-Twin-Pin']=pin;
 try{
  const r=await fetch('api/placements',{method:'POST',headers,body:JSON.stringify(body)});
  const j=await r.json();
  if(r.status===401&&j.pin){
   LS.set('pin',null);
   toast('Saved in this browser. Enter the PIN to save for all devices.');
   askPin(()=>saveTwinPlacements(options),'Enter your PIN to save camera positions.');
   return false;
  }
  if(!r.ok)throw Error(j.error||'HTTP '+r.status);
  if(j.camera_count!==Object.keys(body.cameras).length)throw Error('Camera count mismatch');
  if(!options.quiet)toast('Saved '+j.camera_count+' camera placements');
  return true;
 }catch(e){
  toast('Saved in this browser only: '+String(e.message||e));
  return false;
 }
}
async function loadTwinPlacements(){
 try{
  const r=await fetch('api/placements',{cache:'no-store'});const j=await r.json();
  if(!r.ok)throw Error(j.error||'HTTP '+r.status);
  if(!j.saved){toast('Nothing has been saved yet.');return}
  if(!confirm('Replace this browser’s scan alignment and camera positions with the saved ones?'))return;
  mpConfig=mpFrom(j.matterport);cameraLayouts={...j.cameras};
  LS.set(MP_KEY,mpConfig);LS.set('cameras.v7',cameraLayouts);
  mpReady=false;mpError='';if(mpConfig.enabled)mpLoad();mpAdmin();
  renderCameraPins();if(!$('camera-admin').hidden)renderCameraAdmin();dirty=true;
  toast('Saved placements loaded');
 }catch(e){toast('Load failed: '+String(e.message||e));}
}
document.querySelectorAll('.twin-save-placements').forEach(b=>b.addEventListener('click',saveTwinPlacements));
document.querySelectorAll('.twin-load-placements').forEach(b=>b.addEventListener('click',loadTwinPlacements));
/* A fresh browser gets the server's placement backup. Existing local calibration
   always wins until the user explicitly chooses Load saved placements. */
(async()=>{
 let hasMP=false,hasCameras=false;
 try{hasMP=localStorage.getItem('twin.'+MP_KEY)!==null;
     hasCameras=localStorage.getItem('twin.cameras.v7')!==null;}catch(e){return}
 if(hasMP&&hasCameras)return;
 try{
  const r=await fetch('api/placements',{cache:'no-store'});if(!r.ok)return;
  const saved=await r.json();if(!saved.saved)return;
  if(!hasMP){mpConfig=mpFrom(saved.matterport);LS.set(MP_KEY,mpConfig);if(mpConfig.enabled)mpLoad();}
  if(!hasCameras){cameraLayouts={...saved.cameras};LS.set('cameras.v7',cameraLayouts);renderCameraPins();}
  dirty=true;
 }catch(e){console.warn('Saved placement auto-restore',e)}
})();


const cameraCanvas=$('camera-cones'),cameraContext=cameraCanvas.getContext('2d');
const cameraRooms=()=>allRooms.filter(r=>!r.reference&&!r.aggregate);
function sensorFor(camera,type){
 const saved=cameraLayouts[camera.id]||{};
 const key=type==='person'?'personSensor':'motionSensor';
 // An explicit selection wins; empty string intentionally disables this alert type.
 if(Object.prototype.hasOwnProperty.call(saved,key)){
  return saved[key] ? cameraInventory.sensors.find(s=>s.id===saved[key])||null : null;
 }
 const name=camera.id.replace(/^camera\./,'').toLowerCase();
 const normalized=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
 const root=name.replace(/_(high|medium|low|clear|package|snapshot|channel_\d+)$/,'');
 const friendly=normalized(camera.name).replace(/_(high|medium|low|clear|package|snapshot|channel_\d+)$/,'');
 const aliases=[name,root,friendly].filter(x=>x.length>=4);
 const matcher=type==='person'?/(?:^|_)(?:person|human)(?:_|$)/:/(?:^|_)(?:motion|occupancy)(?:_|$)/;
 const matches=cameraInventory.sensors.filter(sensor=>{
  const id=normalized(sensor.id.replace(/^binary_sensor\./,''));
  const label=normalized(sensor.name);
  return matcher.test(id)||matcher.test(label);
 }).map(sensor=>{
  const id=normalized(sensor.id.replace(/^binary_sensor\./,''));
  const label=normalized(sensor.name);
  let score=0;
  for(const alias of aliases){
   if(id.startsWith(alias+'_')||id===alias)score=Math.max(score,alias.length+100);
   if(label.startsWith(alias+'_')||label===alias)score=Math.max(score,alias.length+60);
   if(id.includes(alias)||label.includes(alias))score=Math.max(score,alias.length);
  }
  return {sensor,score};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 return matches[0]?.sensor||null;
}
function sensorAlertState(sensor){
 if(!sensor)return {active:false,recent:false};
 if(sensor.state==='on')return {active:true,recent:false};
 // Keep a short trail after a motion event so brief sensor pulses are visible on the plan.
 const age=Date.now()-Date.parse(sensor.last_changed||'');
 return {active:false,recent:sensor.state==='off'&&Number.isFinite(age)&&age>=0&&age<20000};
}
function cameraAlert(c){
 const person=sensorFor(c,'person'),motion=sensorFor(c,'motion');
 const p=sensorAlertState(person),m=sensorAlertState(motion);
 return {person,motion,kind:p.active?'person':m.active?'motion':p.recent?'recent-person':m.recent?'recent-motion':'idle'};
}
function cameraLayout(c){
 const saved=cameraLayouts[c.id]||{}, rooms=cameraRooms();
 const guess=rooms.find(r=>c.name.toLowerCase().includes(r.name.toLowerCase())||c.id.includes(r.name.toLowerCase().replace(/[^a-z0-9]+/g,'_'))) || rooms.find(r=>r.level===GROUND)||rooms[0];
 const r=rooms.find(r=>r.key===saved.room)||guess;
 const pos=r?.position||[SC[0],SC[1],zMain+6];
 return {room:r?.key||'',x:Number.isFinite(+saved.x)&&saved.x!==undefined?+saved.x:pos[0],y:Number.isFinite(+saved.y)&&saved.y!==undefined?+saved.y:pos[1],
 z:Number.isFinite(+saved.z)&&saved.z!==undefined?+saved.z:pos[2]+4,
 yaw:Number.isFinite(+saved.yaw)&&saved.yaw!==undefined?+saved.yaw:0,
 fov:Number.isFinite(+saved.fov)&&saved.fov!==undefined?+saved.fov:85,
 range:Number.isFinite(+saved.range)&&saved.range!==undefined?+saved.range:18,
 level:FLOORS.includes(saved.level)?saved.level:(r?.level??GROUND),
 configured:!!saved.configured,enabled:saved.enabled!==false,cones:saved.cones!==false};
}
function saveCameraLayout(id,data){cameraLayouts[id]={...data,configured:true};LS.set('cameras.v7',cameraLayouts);dirty=true;renderCameraPins()}
function cameraDetected(c){const a=cameraAlert(c);return {person:a.person,motion:a.motion}}
function cameraVisible(c){const l=cameraLayout(c);return l.enabled && (mode==='whole'||l.level===curLevel())}
function renderCameraPins(){
 const root=$('camera-pins');for(const c of cameraInventory.items){if(cameraMarkers.has(c.id))continue;
  const b=document.createElement('button');b.type='button';b.className='camera-pin';b.addEventListener('click',e=>{e.stopPropagation();openCamera(c.id)});root.appendChild(b);cameraMarkers.set(c.id,b)}
 for(const [id,b] of cameraMarkers){if(!cameraInventory.items.some(c=>c.id===id)){b.remove();cameraMarkers.delete(id)}}
 for(const c of cameraInventory.items){const b=cameraMarkers.get(c.id),a=cameraAlert(c),kind=a.kind;
 b.classList.toggle('person',kind==='person');b.classList.toggle('motion',kind==='motion');
 b.classList.toggle('recent-person',kind==='recent-person');b.classList.toggle('recent-motion',kind==='recent-motion');
 b.classList.toggle('offline',['unavailable','unknown'].includes(c.state));
 const symbol=kind==='person'?'🔴':kind==='motion'?'🟡':kind==='recent-person'?'🔴':kind==='recent-motion'?'🟡':'📹';
 b.textContent=symbol+' '+c.name;
 const status=kind==='person'?'PERSON DETECTED':kind==='motion'?'MOTION DETECTED':kind.startsWith('recent')?'Recent detection':'No active detection';
 b.title=c.name+' · '+status+(cameraLayout(c).configured?'':' · estimated placement');
 b.setAttribute('aria-label',b.title);
}
 if(!$('camera-admin').hidden)renderCameraAdminList();
 if(activeCamera)refreshCameraState();
}
function placeCameraPins(){
 const W=cv.clientWidth,H=cv.clientHeight,dpr=Math.min(devicePixelRatio||1,2);if(cameraCanvas.width!==Math.round(W*dpr)||cameraCanvas.height!==Math.round(H*dpr)){cameraCanvas.width=Math.round(W*dpr);cameraCanvas.height=Math.round(H*dpr)}
 cameraContext.setTransform(dpr,0,0,dpr,0,0);cameraContext.clearRect(0,0,W,H);
 for(const c of cameraInventory.items){const b=cameraMarkers.get(c.id);if(!b)continue;
  const visible=layer==='cameras'&&cameraVisible(c);b.style.display=visible?'flex':'none';if(!visible)continue;
  const l=cameraLayout(c), pos=[l.x,l.y,l.z+lvOff(l.level)],pt=project(pos);if(!pt.every(Number.isFinite))continue;
  b.style.left=pt[0]+'px';b.style.top=pt[1]+'px';
  if(pt[0]<-100||pt[0]>W+100||pt[1]<-100||pt[1]>H+100){b.style.display='none';continue}
  if(!l.cones)continue;
  const half=l.fov*Math.PI/360, yaw=l.yaw*Math.PI/180,steps=18;
  cameraContext.beginPath();cameraContext.moveTo(...pt);
  for(let k=0;k<=steps;k++){let theta=yaw-half+2*half*k/steps;
   const edge=project([l.x+Math.cos(theta)*l.range,l.y+Math.sin(theta)*l.range,l.z+lvOff(l.level)]);
   cameraContext.lineTo(...edge)}cameraContext.closePath();
  const alert=cameraAlert(c).kind;
  const person=alert==='person'||alert==='recent-person',motion=alert==='motion'||alert==='recent-motion';
  cameraContext.fillStyle=person?'rgba(255,85,85,.19)':motion?'rgba(255,185,62,.18)':'rgba(81,183,234,.12)';
  cameraContext.strokeStyle=person?'rgba(255,90,90,.90)':motion?'rgba(255,185,62,.80)':'rgba(81,183,234,.48)';
  cameraContext.lineWidth=person||motion?2.1:1.3;cameraContext.fill();cameraContext.stroke();
 }
}
async function pullCameras(){if(location.protocol==='file:')return;try{const r=await fetch('api/cameras',{cache:'no-store'});if(!r.ok)return;const d=await r.json();cameraInventory=d;renderCameraPins();dirty=true}catch(e){}}
function updateCameraImage(){if(!activeCamera)return;const img=$('cam-feed');if(!img)return;
 img.src='api/camera/'+(camLive?'live':'snapshot')+'/'+encodeURIComponent(activeCamera)+(camLive?'':'?t='+Date.now());}
function refreshCameraState(){const c=cameraInventory.items.find(x=>x.id===activeCamera),out=$('cam-status');if(!out||!c)return;
 const a=cameraAlert(c);
 out.textContent='Status: '+c.state+' · Motion: '+(a.motion?.state||'not mapped')+' · Person: '+(a.person?.state||'not mapped')+(a.kind==='idle'?'':' · '+a.kind.replace('-', ' ').toUpperCase());}
function openCamera(id){const c=cameraInventory.items.find(x=>x.id===id);if(!c)return;activeCamera=id;camLive=false;const viewer=$('camera-viewer');
 viewer.innerHTML=`<div style="display:flex;justify-content:space-between;gap:12px"><h3>📹 ${esc(c.name)}</h3><button id="cam-close">✕</button></div>
 <div class="cam-visual"><img id="cam-feed" alt="Camera view" loading="eager"></div><div class="cam-toolbar"><button id="cam-snapshot">Refresh snapshot</button><button id="cam-live">Live view</button><button id="cam-stop">Stop video</button></div>
 <div class="cam-state" id="cam-status"></div><div id="cam-error" class="cam-error" aria-live="polite"></div>
 <small>Live view depends on what the camera supports in Home Assistant. Placement is in the Cameras panel.</small>`;
 viewer.hidden=false;viewer.querySelector('#cam-close').onclick=closeCamera;
 $('cam-snapshot').onclick=()=>{camLive=false;clearInterval(camReload);$('cam-error').textContent='';updateCameraImage()};
 $('cam-live').onclick=()=>{camLive=defaultConfig.mjpeg;clearInterval(camReload);$('cam-error').textContent='';updateCameraImage();
  if(!camLive)camReload=setInterval(()=>{const f=$('cam-feed');if(f?.complete)updateCameraImage()},1000)};
 $('cam-stop').onclick=()=>{camLive=false;clearInterval(camReload);$('cam-feed').removeAttribute('src')};
 $('cam-feed').onload=()=>{$('cam-error').textContent=''};
 $('cam-feed').onerror=async()=>{if(!activeCamera)return;const wasLive=camLive;camLive=false;$('cam-feed').removeAttribute('src');
  let reason='Camera image could not be loaded.';try{const r=await fetch('api/camera/'+(wasLive?'live':'snapshot')+'/'+encodeURIComponent(activeCamera));const t=await r.text();reason='Camera '+r.status+': '+t.slice(0,260)}catch(e){reason=String(e)}
  $('cam-error').textContent=reason+' Check the camera entity and its stream in Home Assistant.'};
 refreshCameraState();updateCameraImage();
}
function closeCamera(){activeCamera=null;camLive=false;clearInterval(camReload);const img=$('cam-feed');if(img)img.removeAttribute('src');$('camera-viewer').hidden=true}
/* Dedicated camera administration: coordinates/visibility are kept outside camera viewer. */
let adminCameraId=null;
function renderCameraAdminList(){
 const root=$('cam-admin-list');if(!root)return;
 root.innerHTML=cameraInventory.items.map(c=>{const l=cameraLayout(c);return `<button class="cam-admin-item ${c.id===adminCameraId?'selected':''}" data-cam="${esc(c.id)}"><span>${l.enabled?'📹':'🚫'} ${esc(c.name)}</span><small>${l.enabled?'Visible':'Hidden'} · ${esc(floorName(l.level))} · ${esc(cameraAlert(c).kind.replace('-', ' '))}</small></button>`}).join('')||'<p>No cameras found in Home Assistant.</p>';
 root.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>{adminCameraId=b.dataset.cam;renderCameraAdmin()});
}
function cameraSensorOptions(c,type){
 const saved=cameraLayouts[c.id]||{},key=type==='person'?'personSensor':'motionSensor';
 const explicit=Object.prototype.hasOwnProperty.call(saved,key)?saved[key]:null;
 const matched=sensorFor(c,type);
 const pattern=type==='person'?/person|human/i:/motion|occupancy/i;
 const available=cameraInventory.sensors.filter(s=>pattern.test(s.id+' '+s.name));
 const opts=[`<option value="__auto__" ${explicit===null?'selected':''}>Auto-match${matched?' ('+esc(matched.name)+')':''}</option>`,
 `<option value="__disabled__" ${explicit===''?'selected':''}>Disabled</option>`];
 for(const s of available){opts.push(`<option value="${esc(s.id)}" ${s.id===explicit?'selected':''}>${esc(s.name)} (${esc(s.id)})</option>`)}
 if(explicit&&!available.some(s=>s.id===explicit))opts.push(`<option value="${esc(explicit)}" selected>Missing: ${esc(explicit)}</option>`);
 return opts.join('');
}
function renderCameraAdmin(){renderCameraAdminList();const body=$('cam-admin-editor');if(!body)return;
 const c=cameraInventory.items.find(c=>c.id===adminCameraId);if(!c){body.innerHTML='<p>Select a camera to configure.</p>';return}
 const l=cameraLayout(c);const options=cameraRooms().map(r=>`<option value="${esc(r.key)}" ${r.key===l.room?'selected':''}>${esc(r.name)} · ${esc(floorName(r.level))}</option>`).join('');
 body.innerHTML=`<h3>${esc(c.name)}</h3><small>${esc(c.id)}</small>
 <label class="cam-check"><input type="checkbox" id="adm-enabled" ${l.enabled?'checked':''}> Show marker on camera plan</label>
 <label class="cam-check"><input type="checkbox" id="adm-cones" ${l.cones?'checked':''}> Show field-of-view cone</label>
 <label>Motion sensor<select id="adm-motion">${cameraSensorOptions(c,'motion')}</select></label>
 <label>Person sensor<select id="adm-person">${cameraSensorOptions(c,'person')}</select></label>
 <small>Auto-match tries the camera name. Select exact Home Assistant binary sensors when alerts don't respond. “Disabled” hides that alert type.</small>
 <label>Place near room<select id="adm-room"><option value="">Custom placement</option>${options}</select></label>
 <div class="cam-grid">${[['x','X'],['y','Y'],['z','Height Z'],['yaw','Direction °'],['fov','Field of view °'],['range','Range']].map(([k,label])=>`<label>${label}<input id="adm-${k}" type="number" step="0.1" value="${l[k]}"></label>`).join('')}</div>
 <label>Floor<select id="adm-floor">${FLOORS.map(id=>`<option value="${esc(String(id))}" ${l.level===id?'selected':''}>${esc(floorName(id))}</option>`).join('')}</select></label>
 <div class="cam-toolbar"><button id="adm-save">Save settings</button><button id="adm-reset">Reset camera</button><button id="adm-view">Open viewer</button></div>
 <small>Saving applies to every device that uses this dashboard.</small>`;
 $('adm-enabled').onchange=e=>{saveCameraLayout(c.id,{...cameraLayout(c),enabled:e.target.checked});renderCameraAdminList()};
 $('adm-cones').onchange=e=>{saveCameraLayout(c.id,{...cameraLayout(c),cones:e.target.checked});renderCameraAdminList()};
 $('adm-room').onchange=e=>{const r=cameraRooms().find(r=>r.key===e.target.value);if(!r)return;$('adm-x').value=r.position[0].toFixed(1);$('adm-y').value=r.position[1].toFixed(1);$('adm-z').value=(r.position[2]+4).toFixed(1);$('adm-floor').value=String(r.level)};
 $('adm-save').onclick=async()=>{const o={};for(const k of ['x','y','z','yaw','fov','range'])o[k]=Number($('adm-'+k).value);
 if(Object.values(o).some(v=>!Number.isFinite(v))||o.fov<10||o.fov>170||o.range<1||o.range>1000){toast('Invalid placement or field of view');return}
 o.room=$('adm-room').value;o.level=floorByKey.get($('adm-floor').value)??GROUND;
 o.enabled=$('adm-enabled').checked;o.cones=$('adm-cones').checked;
 for(const [key,id] of [['motionSensor','adm-motion'],['personSensor','adm-person']]){
  const selected=$(id).value;
  if(selected!=='__auto__')o[key]=selected==='__disabled__'?'':selected;
 }
 saveCameraLayout(c.id,o);renderCameraAdmin();
 const stored=await saveTwinPlacements({quiet:true});
 if(stored)toast('Camera saved');};
 $('adm-reset').onclick=()=>{if(!confirm('Reset saved placement and visibility for '+c.name+'?'))return;delete cameraLayouts[c.id];LS.set('cameras.v7',cameraLayouts);renderCameraAdmin();dirty=true};
 $('adm-view').onclick=()=>openCamera(c.id);
}
$('b-camera-admin').onclick=()=>{const el=$('camera-admin');el.hidden=!el.hidden;if(!el.hidden){adminCameraId=adminCameraId||cameraInventory.items[0]?.id||null;renderCameraAdmin()}};
$('cam-admin-close').onclick=()=>$('camera-admin').hidden=true;
$('cam-admin-export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(cameraLayouts,null,2)],{type:'application/json'}));a.download='home-twin-cameras.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('cam-admin-import').onclick=()=>$('cam-admin-file').click();
$('cam-admin-file').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{const data=JSON.parse(await f.text());if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid JSON');
 const out={...cameraLayouts};for(const [id,v] of Object.entries(data)){if(!/^camera\.[a-z0-9_]+$/.test(id)||!v||typeof v!=='object')continue;
 const vals=['x','y','z','yaw','fov','range'];if(vals.some(k=>v[k]!==undefined&&!Number.isFinite(Number(v[k]))))continue;
 out[id]={...v,enabled:v.enabled!==false,cones:v.cones!==false};}
 cameraLayouts=out;LS.set('cameras.v7',out);renderCameraPins();renderCameraAdmin();dirty=true;toast('Camera placements imported')}
 catch(e){toast('Could not import camera layout')}e.target.value=''};

setInterval(()=>{if(activeCamera&&!camLive)updateCameraImage()},12000);
if(defaultConfig.cameras){setInterval(pullCameras,5000)}else{document.querySelectorAll('[data-layer=cameras],#b-camera-admin,[data-hv=cameras]').forEach(b=>b.remove());if(layer==='cameras')layer='lights'}setInterval(()=>{if(cameraInventory.items.length){renderCameraPins();dirty=true}},1000);if(defaultConfig.cameras)pullCameras();

/* ---------- vacuum layer: calibrated, floor-space map data and reported position ---------- */
const VAC_DEF=Object.fromEntries((defaultConfig.vacuums||[]).map(v=>[v.id,{...v,vector:v.type==='vector',level:findFloor(v.floor)??GROUND,color:v.color||'#32d6b0'}]));
const VAC_IDS=Object.keys(VAC_DEF);
/* live track per vacuum: last reported point, trail, animation, mission and map frame */
const vacTracks=Object.fromEntries(VAC_IDS.map(id=>[id,{last:null,trail:[],motion:null,mission:null,frame:null}]));
const vacClear=()=>{for(const t of Object.values(vacTracks)){t.motion=null;t.last=null}};
const VAC_ACTIVE=['cleaning','returning','paused','idle'];
const VAC_KEY='vacuum.placements.v1',VAC_OPT_KEY='vacuum.options.v1';
let vacLayouts=LS.get(VAC_KEY,{})||{},vacOpts={rooms:true,path:true,zones:true,coverage:false,markers:true,...LS.get(VAC_OPT_KEY,{})};
let vacData={connected:false,items:{}},vacChoice=VAC_IDS[0]||null,vacPreview='rooms',vacPicking=null,vacConnected=false;
let vacPollBusy=false,vacPosBusy=false;
const vacTextures=new Map(),vacPins=new Map(),vacTextureLoading=new Map();
let vacProgram=null,vacVbo=null,vacU=null;
const vacFinite=(n)=>typeof n==='number'&&Number.isFinite(n);
const vacPoint=p=>Array.isArray(p)&&p.length>=2&&vacFinite(p[0])&&vacFinite(p[1]);
const vacNice=n=>(Math.round(n*100)/100);
const vacNorm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const vacFloor=id=>VAC_DEF[id].level;
const vacFloorZ=id=>{
 const r=ifcRooms.find(r=>r.level===vacFloor(id)&&r.footprint?.length);
 return (r?.footprint?.[0]?.[2]??levels.get(vacFloor(id)).z)+.10;
};
function vacModelBounds(id){
 const rs=ifcRooms.filter(r=>r.level===vacFloor(id)&&r.bounds);
 if(!rs.length)return {cx:0,cy:0,w:40,h:24};
 const x0=Math.min(...rs.map(r=>r.bounds[0][0])),x1=Math.max(...rs.map(r=>r.bounds[1][0])),y0=Math.min(...rs.map(r=>r.bounds[0][1])),y1=Math.max(...rs.map(r=>r.bounds[1][1]));
 return {cx:(x0+x1)/2,cy:(y0+y1)/2,w:x1-x0,h:y1-y0};
}
function vacRooms(id){return vacData.items[id]?.maps?.rooms?.rooms||[]}
const vacCenters=new Map();
function vacSourceCenter(id){
 if(!VAC_DEF[id].vector)return [.5,.5];
 const rooms=vacRooms(id),hit=vacCenters.get(id);if(hit&&hit.rooms===rooms)return hit.center;
 let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;for(const r of rooms)for(const p of r.outline||[]){if(!vacPoint(p))continue;a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}
 const center=Number.isFinite(a)?[(a+c)/2,(b+d)/2]:[0,0];vacCenters.set(id,{rooms,center});return center;
}
function vacLayout(id){
 const b=vacModelBounds(id);
 return {x:vacNice(b.cx),y:vacNice(b.cy),z:.06,rotation:0,scale:1,opacity:.48,flipX:false,flipY:false,calibrated:false,dockSet:false,dockX:b.cx,dockY:b.cy,...vacLayouts[id]};
}
function vacSaveLocal(id,l){
 vacLayouts[id]={...l};LS.set(VAC_KEY,vacLayouts);dirty=true;
}
function vacWorld(id,p,zExtra=0){
 const l=vacLayout(id),b=vacModelBounds(id),c=vacSourceCenter(id);let x=p[0]-c[0],y=p[1]-c[1];
 if(VAC_DEF[id].vector){x*=.003280839895;y*=.003280839895}
 else {
  const t=vacTextures.get(id+':rooms'),aspect=t?.width&&t.height?t.width/t.height:b.w/b.h;
  const w=Math.min(b.w,b.h*aspect),h=w/aspect;x*=w;y*=-h;
 }
 x*=l.scale*(l.flipX?-1:1);y*=l.scale*(l.flipY?-1:1);
 const a=l.rotation*Math.PI/180;
 return [l.x+x*Math.cos(a)-y*Math.sin(a),l.y+x*Math.sin(a)+y*Math.cos(a),vacFloorZ(id)+l.z+lvOff(vacFloor(id))+zExtra];
}
function vacVisible(id){
 const level=vacFloor(id);
 if(!(mode==='whole'?!(opt.roof&&level===TOP&&explode<.5):level===curLevel()))return false;
 return !(sectionTarget('arch')&&vacFloorZ(id)+vacLayout(id).z+lvOff(level)>sectionHeight());
}
function vacMapToSource(cal,px,py){
 if(!Array.isArray(cal)||cal.length!==3||!cal.every(k=>vacPoint(k.map)&&vacPoint(k.vacuum)))return null;
 const [a,b,c]=cal,m=a.map,n=b.map,o=c.map;
 const dx=n[0]-m[0],dy=n[1]-m[1],ex=o[0]-m[0],ey=o[1]-m[1],det=dx*ey-dy*ex;
 if(Math.abs(det)<1e-8)return null;
 const u=((px-m[0])*ey-(py-m[1])*ex)/det,v=(dx*(py-m[1])-dy*(px-m[0]))/det;
 return [a.vacuum[0]+u*(b.vacuum[0]-a.vacuum[0])+v*(c.vacuum[0]-a.vacuum[0]),a.vacuum[1]+u*(b.vacuum[1]-a.vacuum[1])+v*(c.vacuum[1]-a.vacuum[1])];
}
function vacInitGL(){
 if(vacProgram)return;
 const vs=`#version 300 es
 in vec3 pos;in vec2 uv;uniform mat4 vp;out vec2 tex;void main(){gl_Position=vp*vec4(pos,1.);tex=uv;}`;
 const fs=`#version 300 es
 precision highp float;in vec2 tex;uniform vec4 color;uniform bool textured;uniform sampler2D image;out vec4 pixel;void main(){pixel=textured?texture(image,tex)*color:color;if(pixel.a<.008)discard;}`;
 vacProgram=gl.createProgram();gl.attachShader(vacProgram,sh(gl.VERTEX_SHADER,vs));gl.attachShader(vacProgram,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(vacProgram);
 if(!gl.getProgramParameter(vacProgram,gl.LINK_STATUS))throw Error('Vacuum shader unavailable');
 vacVbo=gl.createBuffer();vacU={pos:gl.getAttribLocation(vacProgram,'pos'),uv:gl.getAttribLocation(vacProgram,'uv')};
 for(const k of ['vp','color','textured','image'])vacU[k]=gl.getUniformLocation(vacProgram,k);
}
function vacDraw(points,color,primitive,texture=null,uv=null){
 if(!points.length)return;const data=new Float32Array(points.length*5);
 for(let i=0;i<points.length;i++){data.set(points[i],i*5);if(uv)data.set(uv[i],i*5+3)}
 gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);gl.uniform4fv(vacU.color,color);gl.uniform1i(vacU.textured,!!texture);
 if(texture){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(vacU.image,0)}
 gl.drawArrays(primitive,0,points.length);
}
function vacTriangles(poly){
 // Ear clipping for the concave outlines supplied by the vacuum integration.
 const pts=poly.filter(vacPoint).map(p=>p.slice(0,2));
 if(pts.length>1&&Math.hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])<.01)pts.pop();
 const cross2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 for(let i=pts.length-1;i>=0&&pts.length>3;i--){
  const p=pts[i],q=pts[(i+1)%pts.length],r=pts[(i+pts.length-1)%pts.length];
  if(Math.hypot(p[0]-q[0],p[1]-q[1])<.01||Math.abs(cross2(r,p,q))<.001)pts.splice(i,1);
 }
 if(pts.length<3)return[];
 let area=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];area+=a[0]*b[1]-a[1]*b[0]}
 const sign=area>=0?1:-1,idx=pts.map((_,i)=>i),out=[];
 const inside=(p,a,b,c)=>cross2(a,b,p)*sign>=-1e-6&&cross2(b,c,p)*sign>=-1e-6&&cross2(c,a,p)*sign>=-1e-6;
 while(idx.length>3){let found=false;for(let i=0;i<idx.length;i++){
  const ai=idx[(i+idx.length-1)%idx.length],bi=idx[i],ci=idx[(i+1)%idx.length],a=pts[ai],b=pts[bi],c=pts[ci];
  if(cross2(a,b,c)*sign<=1e-6)continue;
  if(idx.some(j=>j!==ai&&j!==bi&&j!==ci&&inside(pts[j],a,b,c)))continue;
  out.push(a,b,c);idx.splice(i,1);found=true;break;
 }if(!found)return[];}
 out.push(...idx.map(i=>pts[i]));return out;
}
const vacMeshCache=new Map();
function vacGeometry(id,kind,poly,fill,stroke,z=.015){
 if(!poly||poly.length<3)return;
 const mKey=id+':'+kind;let cached=vacMeshCache.get(mKey);
 const sig=JSON.stringify(poly);if(!cached||cached.sig!==sig){cached={sig,tri:vacTriangles(poly)};vacMeshCache.set(mKey,cached)}
 const q=p=>vacWorld(id,p,z);
 if(cached.tri.length)vacDraw(cached.tri.map(q),fill,gl.TRIANGLES);
 vacDraw(poly.map(q),stroke,gl.LINE_LOOP);
}
async function vacLoadTexture(id,kind,force=false){
 const m=vacData.items[id]?.maps?.[kind];if(!m?.available)return;
 const key=id+':'+kind,previous=vacTextures.get(key);
 if(vacTextureLoading.has(key)||(!force&&previous?.stamp===m.updated)||(!force&&previous&&Date.now()-previous.loaded<10000))return;
 vacTextureLoading.set(key,true);
 const img=new Image();
 try{
  img.src='api/vacuum-map/'+encodeURIComponent(m.entity)+'?v='+encodeURIComponent(m.updated||String(Date.now()));
  await img.decode();if(!img.naturalWidth||!img.naturalHeight)throw Error('Empty map');
  if(img.naturalWidth>gl.getParameter(gl.MAX_TEXTURE_SIZE)||img.naturalHeight>gl.getParameter(gl.MAX_TEXTURE_SIZE))throw Error('Map too large');
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(previous?.tex)gl.deleteTexture(previous.tex);
  vacTextures.set(key,{tex,width:img.naturalWidth,height:img.naturalHeight,stamp:m.updated,loaded:Date.now(),calibration:m.calibration,extent:m.extent});dirty=true;
 }catch(e){if(!previous)vacTextures.delete(key)}
 finally{vacTextureLoading.delete(key)}
}
function vacTextureQuad(id,kind,z){
 const t=vacTextures.get(id+':'+kind),m=vacData.items[id]?.maps?.[kind];if(!t||!m?.available)return;
 if(VAC_DEF[id].vector&&(m.alignment_pending||vacData.items[id]?.maps?.rooms?.alignment_pending))return;
 let p;
 if(!VAC_DEF[id].vector)p=[[0,0],[1,0],[1,1],[0,1]];
 else if(kind==='coverage'){
  if(!t.extent||!m.cell_count||!m.frame||m.frame!==vacData.items[id]?.maps?.rooms?.frame)return;
  const e=t.extent;p=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>{
   for(let n=0;n<e.quarter_turns;n++)[u,v]=[v,1-u];
   return [e.mirror_x?e.x_max-u*(e.x_max-e.x_min):e.x_min+u*(e.x_max-e.x_min),e.y_max-v*(e.x_max-e.x_min)];
  });
 }else p=[[0,0],[t.width,0],[t.width,t.height],[0,t.height]].map(([x,y])=>vacMapToSource(t.calibration,x,y));
 if(p.some(v=>!vacPoint(v)))return;
 const q=p.map(x=>vacWorld(id,x,z)),ix=[0,1,2,0,2,3],uv=[[0,0],[1,0],[1,1],[0,1]];
 const alpha=vacLayout(id).opacity;
 vacDraw(ix.map(i=>q[i]),[1,1,1,alpha],gl.TRIANGLES,t.tex,ix.map(i=>uv[i]));
}
function vacRoomEstimate(id){
 const room=vacData.items[id]?.room,n=vacNorm(room);if(!n||['unknown','unavailable','none','docked'].includes(n))return null;
 if(VAC_DEF[id].vector){
  const r=vacRooms(id).find(r=>vacNorm(r.name)===n);
  if(r&&vacPoint(r.center))return vacWorld(id,r.center,.5);
 }
 const r=ifcRooms.find(r=>r.level===vacFloor(id)&&[r.name,...(r.haAreas||[])].some(a=>vacNorm(a)===n));
 if(r)return [r.position[0],r.position[1],vacFloorZ(id)+lvOff(r.level)+.5];
 return null;
}
function vacFresh(id){
 const last=vacTracks[id].last;if(!last?.available)return false;
 const t=Date.parse(last.updated||'');
 return Number.isFinite(t)&&Date.now()-t<30000&&Date.now()-t>=-5000;
}
function vacInterpolated(id,now=performance.now()){
 const m=vacTracks[id].motion;if(!m)return null;
 const f=clamp((now-m.at)/m.duration,0,1);
 return m.from.map((x,i)=>x+(m.to[i]-x)*f);
}
function vacMarker(id){
 const state=vacData.items[id]?.state,l=vacLayout(id);
 if(!vacConnected||!state||['unknown','unavailable'].includes(state))return null;
 const z=vacFloorZ(id)+lvOff(vacFloor(id))+l.z;
 if(state==='docked'){
  if(l.dockSet)return {p:[l.dockX,l.dockY,z+.28],kind:'Docked',estimated:!l.calibrated};
  const p=vacRoomEstimate(id);return p?{p,kind:'Docked · room estimate',estimated:true}:null;
 }
 if(vacFresh(id)&&vacTracks[id].motion){
  const p=vacWorld(id,vacInterpolated(id),.28);
  return {p,kind:l.calibrated?'Reported position':'Reported · alignment pending',estimated:!l.calibrated};
 }
 const p=vacRoomEstimate(id);
 return p?{p,kind:'Room estimate',estimated:true}:null;
}
function vacDisc(p,r,color,height=.18){
 const a=[],sides=[],n=30,top=[p[0],p[1],p[2]+height];
 for(let i=0;i<n;i++){
  const f=i*2*Math.PI/n,g=(i+1)*2*Math.PI/n;
  const a0=[p[0]+r*Math.cos(f),p[1]+r*Math.sin(f),p[2]],b0=[p[0]+r*Math.cos(g),p[1]+r*Math.sin(g),p[2]],a1=[a0[0],a0[1],top[2]],b1=[b0[0],b0[1],top[2]];
  a.push(top,a1,b1);sides.push(a0,b0,b1,a0,b1,a1);
 }
 vacDraw(sides,[color[0]*.45,color[1]*.45,color[2]*.45,.95],gl.TRIANGLES);
 vacDraw(a,color,gl.TRIANGLES);
}
function vacDockDraw(id){
 const l=vacLayout(id);if(!l.dockSet)return;
 const z=vacFloorZ(id)+l.z+lvOff(vacFloor(id))+.05,x=l.dockX,y=l.dockY,r=.63;
 const q=[[x-r,y-r,z],[x+r,y-r,z],[x+r,y+r,z],[x-r,y+r,z]];
 vacDraw([q[0],q[1],q[2],q[0],q[2],q[3]],[.22,.38,.43,.9],gl.TRIANGLES);vacDraw(q,[.8,.9,.95,.9],gl.LINE_LOOP);
}
function vacRender(){
 const visible=layer==='vacuum'&&!demo&&VAC_IDS.length>0;
 for(const [id,pin] of vacPins)pin.style.display='none';
 if(!visible)return false;
 try{
  vacInitGL();gl.useProgram(vacProgram);gl.bindBuffer(gl.ARRAY_BUFFER,vacVbo);
  gl.enableVertexAttribArray(vacU.pos);gl.enableVertexAttribArray(vacU.uv);gl.vertexAttribPointer(vacU.pos,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(vacU.uv,2,gl.FLOAT,false,20,12);
  gl.uniformMatrix4fv(vacU.vp,false,vp);gl.depthMask(false);
  for(const id of Object.keys(VAC_DEF)){
   if(!vacVisible(id))continue;
   const item=vacData.items[id],layout=vacLayout(id);if(!item)continue;
   if(vacOpts.rooms||vacAlignmentOpen()){
    if(!VAC_DEF[id].vector)vacTextureQuad(id,'rooms',0);
    else for(const [i,r] of vacRooms(id).entries())vacGeometry(id,'r'+i,r.outline,[...hexRGB(VAC_DEF[id].color).map(v=>v*.8),.28*layout.opacity],[...hexRGB(VAC_DEF[id].color),.90*layout.opacity],.01);
   }
   if(VAC_DEF[id].vector&&vacOpts.coverage)vacTextureQuad(id,'coverage',.020);
   if(VAC_DEF[id].vector&&vacOpts.path){
    vacTextureQuad(id,'path',.025);
    if(vacTracks[id].trail.length>1)vacDraw(vacTracks[id].trail.map(p=>vacWorld(id,p,.09)),[.13,1,.73,.95],gl.LINE_STRIP);
   }
   if(VAC_DEF[id].vector&&vacOpts.zones)for(const [i,z] of (item.maps?.rooms?.zones||[]).entries()){
    const keep=z.type==='keepout';
    vacGeometry(id,'z'+i,z.polygon,keep?[.95,.18,.18,.26]:[.95,.7,.2,.2],keep?[1,.3,.3,.95]:[1,.75,.2,.85],.07);
   }
   if(vacOpts.markers){
    vacDockDraw(id);
    const marker=vacMarker(id);
    if(marker){
     const {p,kind,estimated}=marker,col=hexRGB(VAC_DEF[id].color);vacDisc(p,.52,[...col,.95],.18);
     let pin=vacPins.get(id);
     if(!pin){pin=document.createElement('button');pin.type='button';pin.className='vac-pin';pin.onclick=e=>{e.stopPropagation();vacSelect(id);$('vacuum-panel').hidden=false};$('vacuum-markers').append(pin);vacPins.set(id,pin)}
     const pt=project([p[0],p[1],p[2]+.50]);pin.style.display=pt.every(Number.isFinite)?'block':'none';pin.style.left=pt[0]+'px';pin.style.top=pt[1]+'px';
     pin.classList.toggle('estimated',estimated);pin.textContent=VAC_DEF[id].name+' · '+kind;pin.title=kind;
    }
   }
  }
 }catch(e){console.warn('Vacuum overlay:',String(e).slice(0,150))}
 finally{
  gl.depthMask(true);if(vacU){gl.disableVertexAttribArray(vacU.uv);gl.disableVertexAttribArray(vacU.pos)}
  gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.enableVertexAttribArray(aPos);gl.vertexAttribPointer(aPos,3,gl.SHORT,false,0,0);gl.uniform1f(U.u_scale,model.scale);
 }
 return VAC_IDS.some(id=>{const m=vacTracks[id].motion;return m&&vacFresh(id)&&performance.now()-m.at<m.duration});
}
function vacAcceptPosition(id,pos){
 const track=vacTracks[id],state=vacData.items[id]?.state;track.last=pos;dirty=true;
 if(!pos.available||!vacPoint(pos.point)||!vacFresh(id)||!VAC_ACTIVE.includes(state)){track.motion=null;return}
 const point=pos.point.slice(0,2),last=track.motion?.to;
 if(last&&Math.hypot(last[0]-point[0],last[1]-point[1])<.5)return;
 const previous=vacInterpolated(id)||point,jump=Math.hypot(previous[0]-point[0],previous[1]-point[1]);
 // Interpolate only between recent measured points; never predict movement through walls.
 track.motion={from:jump<2500?previous:point,to:point,at:performance.now(),duration:1300};
 const final=track.trail.at(-1),step=final?Math.hypot(final[0]-point[0],final[1]-point[1]):Infinity;
 if(step>35){if(final&&step>2500)track.trail=[];track.trail.push(point);if(track.trail.length>1600)track.trail.shift()}
}
async function vacPollPosition(){
 if(layer!=='vacuum'||demo||document.hidden||vacPosBusy||!vacConnected)return;
 vacPosBusy=true;
 try{for(const id of VAC_IDS){
  if(!VAC_DEF[id].sensors.tracker||!VAC_ACTIVE.includes(vacData.items[id]?.state))continue;
  try{const r=await fetch('api/vacuum-position/'+encodeURIComponent(id),{cache:'no-store'});if(!r.ok)throw Error('position');vacAcceptPosition(id,await r.json())}
  catch(e){vacTracks[id].last=null;vacTracks[id].motion=null;dirty=true}
 }}finally{vacPosBusy=false;vacUpdateSummary()}
}
/* load whichever map images the current overlay options need */
function vacLoadMaps(){for(const id of VAC_IDS){const d=VAC_DEF[id];
 if(!d.vector){if(vacOpts.rooms||vacAlignmentOpen())vacLoadTexture(id,'rooms');continue}
 if(vacOpts.path)vacLoadTexture(id,'path');
 if(vacOpts.coverage&&vacData.items[id]?.maps?.coverage?.cell_count)vacLoadTexture(id,'coverage')}}
async function vacPoll(){
 if(layer!=='vacuum'||demo||document.hidden||vacPollBusy||!VAC_IDS.length)return;
 vacPollBusy=true;
 try{
  const r=await fetch('api/vacuums',{cache:'no-store'});if(!r.ok)throw Error('Vacuum data HTTP '+r.status);
  const data=await r.json();if(!data.connected)throw Error('Home Assistant unavailable');
  vacData=data;vacConnected=true;
  for(const id of VAC_IDS){const t=vacTracks[id],it=data.items[id];if(!it)continue;const frame=it.maps?.rooms?.frame;
   if((it.mission!=null&&t.mission!==it.mission)||(t.frame&&frame&&t.frame!==frame)){t.trail=[];t.motion=null;t.last=null}
   t.mission=it.mission;t.frame=frame;if(it.state==='docked'){t.motion=null;t.last=null}
   if(!vacLayouts[id]&&VAC_DEF[id].vector&&vacRooms(id).length)vacFit(id,false)}
  vacLoadMaps();
  vacUpdateSummary();vacRefreshPreview();dirty=true;vacPollPosition();
 }catch(e){vacConnected=false;vacClear();vacUpdateSummary();dirty=true}
 finally{vacPollBusy=false}
}
function vacFit(id,save=true){
 const b=vacModelBounds(id),old=vacLayout(id);
 let l={...old,x:vacNice(b.cx),y:vacNice(b.cy),rotation:0,scale:1,flipX:false,flipY:false,calibrated:false};
 if(VAC_DEF[id].vector){
  /* pair the vacuum's own room names with rooms on this floor, by name or linked area */
  const here=ifcRooms.filter(a=>a.level===vacFloor(id)),names=a=>[a.name,...(a.haAreas||[])].map(vacNorm);
  const match=n=>here.find(a=>names(a).includes(n))||(n.length>3?here.find(a=>names(a).some(x=>x.includes(n)||n.includes(x))):null);
  const used=new Set(),pairs=vacRooms(id).map(r=>{const a=match(vacNorm(r.name));if(!a||used.has(a.key))return[];used.add(a.key);return[r.center,a.position]}).filter(([p,q])=>vacPoint(p)&&vacPoint(q));
  if(pairs.length>=3){
   const c=vacSourceCenter(id),f=.003280839895;
   const src=pairs.map(([p])=>[(p[0]-c[0])*f,(p[1]-c[1])*f]),dst=pairs.map(([,q])=>q.slice(0,2));
   const mean=a=>[a.reduce((s,p)=>s+p[0],0)/a.length,a.reduce((s,p)=>s+p[1],0)/a.length];
   const q=mean(dst);let best=null;
   for(const flip of [false,true]){
    const ps=src.map(p=>[p[0]*(flip?-1:1),p[1]]),p=mean(ps);
    let a=0,b=0,den=0;
    ps.forEach((v,i)=>{const x=v[0]-p[0],y=v[1]-p[1],X=dst[i][0]-q[0],Y=dst[i][1]-q[1];a+=x*X+y*Y;b+=x*Y-y*X;den+=x*x+y*y});
    if(den<.01)continue;const ang=Math.atan2(b,a),s=clamp(Math.hypot(a,b)/den,.75,1.25),C=Math.cos(ang),S=Math.sin(ang);
    const X=q[0]-s*(C*p[0]-S*p[1]),Y=q[1]-s*(S*p[0]+C*p[1]);
    const err=ps.reduce((sum,v,i)=>sum+Math.pow(X+s*(C*v[0]-S*v[1])-dst[i][0],2)+Math.pow(Y+s*(S*v[0]+C*v[1])-dst[i][1],2),0);
    if(!best||err<best.err)best={err,x:vacNice(X),y:vacNice(Y),rotation:vacNice(ang*180/Math.PI),scale:vacNice(s),flipX:flip};
   }
   if(best){const {err,...fit}=best;l={...l,...fit}}
  }
 }
 // Initial fit is an estimate until the user verifies it.
 if(save)vacSaveLocal(id,l);else{vacLayouts[id]=l;dirty=true}
 if(id===vacChoice)vacSyncForm();
}
function vacUpdateSummary(){
 if(!vacChoice)return;
 const id=vacChoice,item=vacData.items[id],l=vacLayout(id);
 $('vacuum-name').textContent=VAC_DEF[id].name;
 $('vacuum-status').textContent=demo?'Sample mode — vacuum layer paused':vacConnected?'Home Assistant connected · read-only map data':'Vacuum data unavailable; check Home Assistant connection.';
 $('vacuum-state').textContent=item?pretty(item.state):'—';
 const good=v=>v!=null&&!['unknown','unavailable','None'].includes(String(v));
 const details=[];if(good(item?.battery)&&Number.isFinite(+item.battery))details.push('Battery '+item.battery+'%');if(good(item?.room))details.push('Room: '+item.room);if(good(item?.progress)&&Number.isFinite(+item.progress))details.push('Progress '+item.progress+'%');
 $('vacuum-detail').textContent=details.join(' · ')||'No additional live details';
 const last=Date.parse(item?.last_clean||'');$('vacuum-history').textContent=(Number.isFinite(last)?'Last clean: '+new Date(last).toLocaleString():'No last-clean timestamp yet')+(item?.last_rooms?.length?' · Rooms: '+item.last_rooms.join(', '):'');
 const marker=vacMarker(id);
 $('vacuum-location').textContent=(marker?marker.kind:(item?.state==='docked'?'Docked — set dock in alignment to show exact placement':'No fresh position; live movement not available'))+' · '+(l.calibrated?'Saved alignment':'Approximate map alignment');
 $('vacuum-control').disabled=!findDev(VAC_DEF[id].entity)||!ctl.enabled||!connected||demo;
 const maps=item?.maps||{};
 const alignStatus=$('vacuum-align-status');
 if(alignStatus)alignStatus.textContent=demo?'Turn off sample mode to view actual maps':!vacConnected?'Waiting for Home Assistant map data…':!maps.rooms?.available?'Selected map is unavailable':l.calibrated?'Saved alignment · edit to refine':'Live preview · drag the center or adjust controls';
 for(const b of $('vacuum-preview-tabs').querySelectorAll('button'))b.disabled=!maps[b.dataset.map]?.available;
}
const VAC_LIMITS={x:[-1000,1000],y:[-1000,1000],z:[-10,10],rotation:[-3600,3600],scale:[.05,20],opacity:[.05,1]};
function vacAlignmentOpen(){return !$('vacuum-alignment').hidden}
function vacSliderBounds(k,l,id){
 const b=vacModelBounds(id),v=l[k],roundDown=n=>Math.floor(n/10)*10,roundUp=n=>Math.ceil(n/10)*10;
 if(k==='x'||k==='y'){
  const center=k==='x'?b.cx:b.cy,size=k==='x'?b.w:b.h;
  return [Math.max(-1000,roundDown(Math.min(center-size-6,v))),Math.min(1000,roundUp(Math.max(center+size+6,v)))];
 }
 if(k==='rotation')return [Math.max(-3600,Math.min(-180,Math.floor(v))),Math.min(3600,Math.max(180,Math.ceil(v)))];
 if(k==='scale')return [.05,Math.min(20,Math.max(3,Math.ceil(v)))];
 return VAC_LIMITS[k]||[0,1];
}
function vacSyncForm(){
 const l=vacLayout(vacChoice);
 for(const i of $('vacuum-alignment').querySelectorAll('[data-vac-field]')){
  const k=i.dataset.vacField;
  if(i.type==='checkbox'){i.checked=!!l[k];continue}
  if(document.activeElement===i)continue;
  if(i.hasAttribute('data-vac-slider')){const [min,max]=vacSliderBounds(k,l,vacChoice);i.min=min;i.max=max}
  i.value=i.type==='number'?vacNice(l[k]):l[k];
 }
 $('vacuum-dock-info').textContent=l.dockSet?'Dock: X '+vacNice(l.dockX)+' · Y '+vacNice(l.dockY):'Dock not placed';
 $('vacuum-alignment-tip').textContent=l.calibrated?'Alignment verified by you. Refine the position or scale at any time.':'Drag the crosshair or adjust the fields against the floor plan, then save.';
 vacUpdateSummary();
}
function vacEdited(id,l){
 l.calibrated=false;vacSaveLocal(id,l);
 $('vacuum-save-status').textContent='Changes kept in this browser · save to share them with other devices.';
 vacSyncForm();
}
function vacApplyField(k,value){
 const l=vacLayout(vacChoice);
 if(k==='flipX'||k==='flipY')l[k]=!!value;
 else{
  const limits=VAC_LIMITS[k];if(!limits||!Number.isFinite(value))return;
  l[k]=Math.round(clamp(value,...limits)*10000)/10000;
 }
 vacEdited(vacChoice,l);
}
function vacNudge(k,delta){
 const l=vacLayout(vacChoice);if(!VAC_LIMITS[k]||!Number.isFinite(delta))return;
 vacApplyField(k,l[k]+delta);
}
function vacAlignFocus(){
 const want=String(vacFloor(vacChoice));
 if(mode!==want)setMode(want);
 if(!isPlan)setView('plan');
 dirty=true;
}
function vacOpenAlignment(){
 if(layer!=='vacuum')setLayer('vacuum');
 $('vacuum-panel').hidden=true;$('vacuum-alignment').hidden=false;
 vacSelect(vacChoice);vacAlignFocus();
 vacLoadMaps();
 $('vacuum-save-status').textContent='Adjustments stay in this browser until you save them.';
 vacPoll();dirty=true;
}
function vacAlignSelect(id){
 if(!VAC_DEF[id])return;vacSelect(id);vacAlignFocus();
 vacLoadMaps();
 $('vacuum-save-status').textContent='Adjustments stay in this browser until you save them.';
}
function vacUnproject(id,x,y){
 if(!vp)return null;
 const l=vacLayout(id),z=vacFloorZ(id)+l.z+lvOff(vacFloor(id));
 const X=2*x/cv.clientWidth-1-vp[8]*z-vp[12],Y=1-2*y/cv.clientHeight-vp[9]*z-vp[13],D=vp[0]*vp[5]-vp[4]*vp[1];
 if(Math.abs(D)<1e-10)return null;
 const wx=(X*vp[5]-Y*vp[4])/D,wy=(vp[0]*Y-vp[1]*X)/D;
 return Number.isFinite(wx)&&Number.isFinite(wy)?[wx,wy]:null;
}
let vacDrag=null;
function vacPlaceHandle(){
 const el=$('vacuum-move-handle'),id=vacChoice;if(!id){el.hidden=true;return}
 const can=layer==='vacuum'&&!demo&&vacAlignmentOpen()&&vacVisible(id)&&isPlan&&vacConnected&&vacData.items[id]?.maps?.rooms?.available;
 if(!can){el.hidden=true;return}
 const l=vacLayout(id),p=project([l.x,l.y,vacFloorZ(id)+l.z+lvOff(vacFloor(id))+.1]);
 if(!p.every(Number.isFinite)||p[0]<0||p[0]>cv.clientWidth||p[1]<0||p[1]>cv.clientHeight){el.hidden=true;return}
 el.hidden=false;el.style.left=p[0]+'px';el.style.top=p[1]+'px';
}
function vacBindHandle(){
 const el=$('vacuum-move-handle');
 const unprojectEvent=(id,e)=>{const r=cv.getBoundingClientRect();return vacUnproject(id,e.clientX-r.left,e.clientY-r.top)};
 el.addEventListener('pointerdown',e=>{
  if(!vacAlignmentOpen()||!isPlan||e.button!==0)return;
  const id=vacChoice,point=unprojectEvent(id,e),l=vacLayout(id);if(!point)return;
  e.preventDefault();e.stopPropagation();el.setPointerCapture(e.pointerId);
  vacDrag={id,pointer:e.pointerId,point,start:[l.x,l.y]};lastInput=performance.now();
 });
 el.addEventListener('pointermove',e=>{
  if(!vacDrag||vacDrag.pointer!==e.pointerId)return;
  e.preventDefault();e.stopPropagation();const {id,point,start}=vacDrag,p=unprojectEvent(id,e);if(!p)return;
  const l=vacLayout(id);l.x=vacNice(clamp(start[0]+p[0]-point[0],-1000,1000));l.y=vacNice(clamp(start[1]+p[1]-point[1],-1000,1000));vacEdited(id,l);lastInput=performance.now();
 });
 const end=e=>{if(vacDrag?.pointer===e.pointerId)vacDrag=null};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);
 el.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
}
function vacSelect(id){
 if(!VAC_DEF[id])return;
 vacChoice=id;vacPreview='rooms';
 for(const b of $('vacuum-panel').querySelectorAll('[data-vac]'))b.classList.toggle('active',b.dataset.vac===id);
 for(const b of $('vacuum-alignment').querySelectorAll('[data-align-vac]')){b.classList.toggle('active',b.dataset.alignVac===id);b.setAttribute('aria-pressed',String(b.dataset.alignVac===id))}
 const root=$('vacuum-preview-tabs');root.replaceChildren();
 const choices=VAC_DEF[id].vector?[['rooms','Rooms'],['path','Cleaning path'],['coverage','Coverage']]:[['rooms','Map']];
 for(const [kind,label] of choices){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.map=kind;b.onclick=()=>{vacPreview=kind;vacRefreshPreview(true)};root.append(b)}
 vacSyncForm();vacRefreshPreview(true);
}
function vacRefreshPreview(force=false){
 const m=vacData.items[vacChoice]?.maps?.[vacPreview],img=$('vacuum-image'),msg=$('vacuum-image-msg');
 for(const b of $('vacuum-preview-tabs').querySelectorAll('button')){b.classList.toggle('active',b.dataset.map===vacPreview);b.disabled=!vacData.items[vacChoice]?.maps?.[b.dataset.map]?.available}
 if(!$('vacuum-map-preview').open)return;
 if(!m?.available||!vacConnected){img.hidden=true;msg.hidden=false;msg.textContent='Map unavailable';return}
 if(vacPreview==='coverage'&&m.cell_count===0){img.hidden=true;msg.hidden=false;msg.textContent='Coverage heatmap has no recorded cells yet.';return}
 const sig=vacChoice+':'+vacPreview+':'+m.updated;
 if(!force&&img.dataset.sig===sig)return;
 img.dataset.sig=sig;img.hidden=true;msg.hidden=false;msg.textContent='Loading map…';
 img.onload=()=>{img.hidden=false;msg.hidden=true};img.onerror=()=>{img.hidden=true;msg.hidden=false;msg.textContent='Could not load map image';img.dataset.sig=''};
 img.src='api/vacuum-map/'+encodeURIComponent(m.entity)+'?v='+encodeURIComponent(m.updated||'');
}
function vacStartPick(kind){
 vacPicking={kind,id:vacChoice};vacAlignFocus();$('vacuum-alignment').hidden=true;toast('Tap the floor to place '+(kind==='dock'?'the dock':'the map center'));dirty=true;
}
function vacPick(x,y){
 if(!vacPicking||!vp)return false;
 const {kind,id}=vacPicking,l=vacLayout(id),p=vacUnproject(id,x,y);
 if(!p){toast('Switch to plan view first');return true}
 const [wx,wy]=p;
 if(Math.abs(wx)>1000||Math.abs(wy)>1000)return true;
 if(kind==='dock'){l.dockX=vacNice(wx);l.dockY=vacNice(wy);l.dockSet=true}else{l.x=vacNice(wx);l.y=vacNice(wy)}
 vacPicking=null;vacEdited(id,l);vacSelect(id);$('vacuum-alignment').hidden=false;dirty=true;return true;
}
async function vacLoadPlacement(explicit=false){
 try{
  const r=await fetch('api/vacuum-placements',{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();
  if(!data.saved){if(explicit)toast('No saved vacuum placements yet');return}
  if(explicit){
   const l=data.layouts?.[vacChoice];if(!l){toast('No saved alignment for '+VAC_DEF[vacChoice].name);return}
   if(!confirm('Replace this browser’s placement for '+VAC_DEF[vacChoice].name+'?'))return;
   vacSaveLocal(vacChoice,l);vacSyncForm();$('vacuum-save-status').textContent='Saved alignment loaded.';toast('Saved vacuum alignment loaded');
  }else{
   let changed=false;for(const [id,l] of Object.entries(data.layouts||{}))if(VAC_DEF[id]&&!LS.get(VAC_KEY,{})?.[id]){vacLayouts[id]=l;changed=true}
   if(changed){LS.set(VAC_KEY,vacLayouts);vacSyncForm();dirty=true}
  }
 }catch(e){if(explicit)toast('Could not load vacuum alignment')}
}
async function vacSavePlacement(id=vacChoice){
 const l={...vacLayout(id),calibrated:true};
 vacSaveLocal(id,l);vacSyncForm();
 const headers={'Content-Type':'application/json','X-Twin-Control':'1'},pin=LS.get('pin',null);
 if(pin)headers['X-Twin-Pin']=pin;
 try{
  const r=await fetch('api/vacuum-placements',{method:'POST',headers,body:JSON.stringify({version:1,layouts:{[id]:l}})});
  const j=await r.json();
  if(r.status===401&&j.pin){LS.set('pin',null);askPin(()=>vacSavePlacement(id),'Enter your dashboard PIN to save vacuum alignment.');return}
  if(!r.ok||!j.ok)throw Error(j.error||'HTTP '+r.status);
  if(id===vacChoice)$('vacuum-save-status').textContent='Verified alignment saved.';toast('Saved '+VAC_DEF[id].name+' vacuum alignment');
 }catch(e){if(id===vacChoice)$('vacuum-save-status').textContent='Saved in this browser only; server save failed.';toast('Vacuum alignment: browser saved only')}
}
function vacOpen(){
 if(!vacChoice)return;
 $('vacuum-alignment').hidden=true;$('vacuum-panel').hidden=false;vacSelect(vacChoice);vacPoll();dirty=true;
}
function vacLayerChanged(l){
 if(l!=='vacuum'){$('vacuum-panel').hidden=true;$('vacuum-alignment').hidden=true;vacPicking=null;vacDrag=null;vacClear()}
 else {vacPoll();dirty=true}
}
function vacBind(){
 if(!VAC_IDS.length){document.querySelectorAll('#vacuum-layer,[data-hv=vacuum]').forEach(b=>b.remove());if(layer==='vacuum')layer='lights';return}
 for(const [sel,attr] of[['#vacuum-panel .vac-tabs','data-vac'],['#vacuum-alignment .vac-tabs','data-align-vac']])document.querySelector(sel).innerHTML=VAC_IDS.map(id=>`<button ${attr}="${esc(id)}" type="button">${esc(VAC_DEF[id].name)}${FLOORS.length>1?' · '+esc(floorName(vacFloor(id))):''}</button>`).join('');
 for(const b of $('vacuum-panel').querySelectorAll('[data-vac]'))b.onclick=()=>vacSelect(b.dataset.vac);
 for(const i of $('vacuum-panel').querySelectorAll('[data-vac-opt]')){const k=i.dataset.vacOpt;i.checked=vacOpts[k];i.onchange=()=>{vacOpts[k]=i.checked;LS.set(VAC_OPT_KEY,vacOpts);vacLoadMaps();vacPoll();dirty=true}}
 for(const b of $('vacuum-alignment').querySelectorAll('[data-align-vac]'))b.onclick=()=>vacAlignSelect(b.dataset.alignVac);
 for(const i of $('vacuum-alignment').querySelectorAll('[data-vac-field]')){
  i.oninput=()=>{const k=i.dataset.vacField;if(i.type==='checkbox')vacApplyField(k,i.checked);else{if(i.value==='')return;const n=Number(i.value);if(!Number.isFinite(n)||n<Number(i.min)||n>Number(i.max))return;vacApplyField(k,n)}};
  i.onchange=()=>{i.blur();vacSyncForm()};
  i.onblur=()=>vacSyncForm();
 }
 for(const b of $('vacuum-alignment').querySelectorAll('[data-vac-nudge]'))b.onclick=()=>vacNudge(b.dataset.vacNudge,Number(b.dataset.delta));
 $('vacuum-adjust').onclick=vacOpenAlignment;
 $('vacuum-alignment-close').onclick=()=>{$('vacuum-alignment').hidden=true;vacDrag=null;dirty=true};
 $('vacuum-align-plan').onclick=vacAlignFocus;
 vacBindHandle();
 new ResizeObserver(()=>{dirty=true}).observe($('vacuum-alignment'));
 $('vacuum-close').onclick=()=>$('vacuum-panel').hidden=true;
 $('vacuum-floor').onclick=()=>{setMode(String(vacFloor(vacChoice)));setView('plan');$('vacuum-panel').hidden=true};
 $('vacuum-control').onclick=()=>{const id=VAC_DEF[vacChoice].entity;if(findDev(id)){$('vacuum-panel').hidden=true;openSheet(id)}};
 $('vacuum-fit').onclick=()=>{vacFit(vacChoice);$('vacuum-save-status').textContent='Approximate fit applied · verify and save.';dirty=true};
 $('vacuum-center').onclick=()=>vacStartPick('center');
 $('vacuum-dock').onclick=()=>vacStartPick('dock');
 $('vacuum-clear-dock').onclick=()=>{const l=vacLayout(vacChoice);l.dockSet=false;vacEdited(vacChoice,l)};
 $('vacuum-save').onclick=()=>vacSavePlacement();
 $('vacuum-load').onclick=()=>vacLoadPlacement(true);
 $('vacuum-map-preview').addEventListener('toggle',()=>vacRefreshPreview(true));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&vacPicking){vacPicking=null;dirty=true;toast('Placement canceled')}});
 vacSelect(vacChoice);vacLoadPlacement(false);
 setInterval(vacPoll,9000);setInterval(vacPollPosition,2000);
 setInterval(()=>{if(layer==='vacuum'){for(const id of VAC_IDS)if(vacTracks[id].last&&!vacFresh(id)){vacTracks[id].last=null;vacTracks[id].motion=null}vacUpdateSummary();dirty=true}},1000);
}

vacBind();
setLayer(layer,false);syncViews();if(isPlan)setView('plan');else{tgt.pitch=cam.pitch=mode==='whole'?.5:.87}
if(innerWidth>860)document.body.classList.add('has-sel');
if(demo)hist=demoHistory();refreshAll();requestAnimationFrame(frame);
pull();pullHistory();
if(location.protocol!=='file:'){setInterval(pull,10000);setInterval(pullHistory,300000)}




/* v8.1 responsive utility panel coordinator. No changes to model / HA control logic. */
(()=>{
 const $=id=>document.getElementById(id);
 const toolIds=['airspace-button','section-button','matterport-button'];
 const panels=['airspace-panel','section-panel','matterport-overlay','camera-admin','camera-viewer','vacuum-panel','vacuum-alignment'];
 const openers={'airspace-button':'airspace-panel','section-button':'section-panel','matterport-button':'matterport-overlay','b-camera-admin':'camera-admin','vacuum-layer':'vacuum-panel','menu-vacuum-settings':'vacuum-alignment','vacuum-adjust':'vacuum-alignment'};
 const tray=$('utility-tray'),toggle=$('utility-toggle');
 if(!tray||!toggle)return;
 toolIds.forEach(id=>{const el=$(id);if(el)tray.append(el)});
 function setTray(show){tray.classList.toggle('open',!!show);toggle.setAttribute('aria-expanded',String(!!show))}
 function sync(){
   const any=panels.some(id=>{const p=$(id);return p&&!p.hidden});
   document.body.classList.toggle('utility-open',any);
   document.body.classList.toggle('vac-alignment-open',!$('vacuum-alignment').hidden);dirty=true;
   Object.entries(openers).forEach(([key,id])=>{const b=$(key),p=$(id);if(b&&p)b.setAttribute('aria-pressed',String(!p.hidden))});
 }
 function closeExcept(keep){panels.forEach(id=>{if(id!==keep){const p=$(id);if(p&&!p.hidden){if(id==='camera-viewer'&&typeof window.closeCamera==='function')window.closeCamera();else p.hidden=true}}});sync()}
 toggle.addEventListener('click',()=>setTray(!tray.classList.contains('open')));
 document.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(openers[b.id]){const keep=openers[b.id];closeExcept(keep);setTray(false)}
   if(b.id.endsWith('-close')||b.id==='cam-close')requestAnimationFrame(sync);
 },true);
 // Watch existing view logic and dynamically created camera viewer: only one auxiliary panel visible.
 const observer=new MutationObserver(records=>{
   const opened=records.filter(r=>r.attributeName==='hidden'&&r.target instanceof HTMLElement&&!r.target.hidden).map(r=>r.target.id).filter(id=>panels.includes(id));
   if(opened.length){const keep=opened[opened.length-1];panels.forEach(id=>{if(id!==keep&&$(id)&&!$(id).hidden)$(id).hidden=true});setTray(false)}
   sync();
 });
 panels.forEach(id=>{const p=$(id);if(p)observer.observe(p,{attributes:true,attributeFilter:['hidden']})});
 document.addEventListener('pointerdown',e=>{if(tray.classList.contains('open')&&!tray.contains(e.target)&&!toggle.contains(e.target))setTray(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){setTray(false);panels.forEach(id=>{const p=$(id);if(p&&!p.hidden){if(id==='camera-viewer'&&typeof window.closeCamera==='function')window.closeCamera();else p.hidden=true}});sync()}});
 sync();
})();

/* Touch layout for wall tablets and TVs. */
(()=>{
 const query=new URLSearchParams(location.search);
 const want=query.get('display')||hashOpts.display||general.display,hv=['homeview','touch'].includes(want);
 if(!hv)return;
 document.documentElement.classList.add('homeview');document.body.classList.add('homeview');
 const bar=document.getElementById('homeview-bar'),opts=document.getElementById('homeview-options'),note=document.getElementById('homeview-note');
 bar.hidden=false;note.hidden=false;
 // Start with the complete home.
 if(!hashOpts.floor){setMode(FLOORS.length>1?'whole':String(GROUND));resetView()}
 document.getElementById('homeview-title').textContent='⌂ '+general.title;
 const highlight=k=>bar.querySelectorAll('[data-hv]').forEach(x=>x.classList.toggle('active',x.dataset.hv===k));
 highlight('home');
 bar.addEventListener('click',e=>{
  const b=e.target.closest('[data-hv]');if(!b)return;
  const a=b.dataset.hv;opts.hidden=true;
  if(a==='home'){setMode(FLOORS.length>1?'whole':String(GROUND));selectRoom(null);resetView()}
  if(a==='lights'||a==='presence'){setLayer(a)}
  if(a==='cameras'){document.getElementById('b-camera-admin')?.click()}
  if(a==='vacuum'){setLayer('vacuum');if(typeof vacOpen==='function')vacOpen()}
  if(a==='settings'){opts.hidden=false}
  highlight(a);
 });
 opts.addEventListener('click',e=>{
  const b=e.target.closest('[data-hvo]');if(!b)return;
  const a=b.dataset.hvo;
  if(a==='whole'||a.startsWith('floor:')){setMode(a==='whole'?(FLOORS.length>1?'whole':String(GROUND)):a.slice(6));resetView()}
  if(a==='settings')openSettings('general');
  if(a==='fit'){resetView();centerView()}
  if(a==='fullscreen'){
   if(document.fullscreenElement){document.exitFullscreen?.().catch(()=>{})}
   else if(document.documentElement.requestFullscreen){document.documentElement.requestFullscreen().catch(()=>{
    if(typeof toast==='function')toast('Browser does not allow true full screen; full-window mode is active.');
   })}else if(typeof toast==='function')toast('Browser does not support true full screen; full-window mode is active.');
  }
  opts.hidden=true;
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')opts.hidden=true});
 document.addEventListener('pointerdown',e=>{if(!opts.hidden&&!opts.contains(e.target)&&!e.target.closest('[data-hv="settings"]'))opts.hidden=true},true);
 // Keep model aligned when webview/chrome size changes.
 window.addEventListener('resize',()=>{dirty=true});
})();
