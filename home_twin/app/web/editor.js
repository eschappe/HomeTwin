'use strict';
/* Floor plan editor: draw rooms as outlines, add doors and windows. The server turns the plan into 3D walls. */
const ZONE_LABELS={living:'Living',kitchen:'Kitchen',dining:'Dining',bedroom:'Bedroom',bath:'Bathroom',utility:'Utility or garage',circulation:'Hallway or stairs',other:'Other'};
function guessZone(name){const n=String(name).toLowerCase();
 for(const [zone,re] of[['bath',/bath|toilet|wc\b|powder|shower|ensuite/],['bedroom',/bed|nursery|guest|kids|sleep/],['kitchen',/kitchen|pantry/],['dining',/dining|breakfast/],['circulation',/hall|landing|stair|entry|foyer|corridor|porch/],['utility',/laundry|garage|workshop|utility|storage|closet|shed|boiler|attic/],['living',/living|family|lounge|den\b|basement|bar\b|media|theat/]])if(re.test(n))return zone;
 return'other'}
const uid=(p,used)=>{let i=1;while(used.has(p+i))i++;used.add(p+i);return p+i};

/* Lay areas out as neat rows of rooms, as something to drag into shape. */
function starterPlan(areas,haFloors){
 const rank=n=>/basement|cellar|lower/i.test(n)?-1:/attic|loft/i.test(n)?5:/third|2\. ?floor/i.test(n)?3:/second|upstairs|upper|first floor|1st|1\. ?floor/i.test(n)?1:0;
 const anyUp=haFloors.some(f=>/ground/i.test(f.name));
 const order=f=>/first floor|1st/i.test(f.name)&&!anyUp?0:rank(f.name);
 let floors=haFloors.filter(f=>areas.some(a=>a.floor===f.id)).map(f=>({src:f.id,name:f.name,o:order(f)})).sort((a,b)=>a.o-b.o);
 if(!floors.length)floors=[{src:null,name:'Main floor',o:0}];
 else if(areas.some(a=>!floors.some(f=>f.src===a.floor)))(floors.find(f=>f.o===0)||floors[0]).rest=true;
 const zero=Math.max(0,floors.findIndex(f=>f.o>=0)),used=new Set(),plan={version:1,floors:[],rooms:[],openings:[],items:[]};
 const SIZE={living:[18,15],kitchen:[14,13],dining:[13,12],bedroom:[13,12],bath:[9,8],utility:[12,10],circulation:[14,6],other:[13,12]};
 floors.forEach((f,i)=>{
  const id=uid('floor-',used);plan.floors.push({id,name:String(f.name).slice(0,40),z:Math.round((i-zero)*92)/10,height:8});
  const rooms=areas.filter(a=>a.floor===f.src||f.src==null||(f.rest&&!floors.some(x=>x.src===a.floor))).map(a=>{const zone=guessZone(a.name),big=/garage/i.test(a.name)?[20,20]:SIZE[zone];return{name:a.name,zone,w:big[0],d:big[1]}}).sort((a,b)=>b.d-a.d||b.w-a.w);
  if(!rooms.length)return;
  const target=Math.max(20,Math.sqrt(rooms.reduce((s,r)=>s+r.w*r.d,0))*1.25),rows=[];
  for(const r of rooms){const row=rows.at(-1);if(row&&row.w+r.w<=target*1.12){row.rooms.push(r);row.w+=r.w}else rows.push({rooms:[r],w:r.w})}
  const W=Math.round(Math.max(...rows.map(r=>r.w))),D=rows.reduce((s,r)=>s+r.rooms[0].d,0);let y=-Math.round(D/2);
  for(const row of rows){const d=row.rooms[0].d;let x=-Math.round(W/2),left=W,sum=row.w;
   row.rooms.forEach((r,k)=>{const w=k===row.rooms.length-1?left:Math.max(4,Math.round(r.w/sum*left*2)/2);
    plan.rooms.push({id:uid('room-',used),name:r.name.slice(0,60),floor:id,zone:r.zone,areas:[r.name],poly:[[x,y],[x+w,y],[x+w,y+d],[x,y+d]]});x+=w;left-=w;sum-=r.w});y+=d}});
 return plan;
}

const PED={};
function openPlanEditor({plan,groups=[],onSave,onCancel}){
 const root=$('plan-editor'),E=PED,clone=o=>JSON.parse(JSON.stringify(o));
 Object.assign(E,{plan:clone(plan),groups,tool:'select',sel:null,undo:[],view:{x:0,y:0,s:12},drag:null,image:null,dirty:false,busy:false});
 E.floor=E.plan.floors.find(f=>f.z>=0)?.id||E.plan.floors[0].id;
 const step=METRIC?.1/FT_M:.5,toUser=v=>METRIC?Math.round(v*FT_M*100)/100:Math.round(v*100)/100,fromUser=v=>METRIC?v/FT_M:v,unit=METRIC?'m':'ft';
 const rooms=()=>E.plan.rooms.filter(r=>r.floor===E.floor),on=l=>E.plan[l].filter(o=>o.floor===E.floor);
 const TOOLS=[['select','Select','M5 3l14 8-6 1.5L10 19z'],['room','Room','M4 5h16v14H4z'],['door','Door','M6 21V4h10v17M4 21h16M13 12v1'],['window','Window','M5 4h14v16H5zM12 4v16M5 12h14'],['item','Furniture','M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3M3 11h18v6H3zM5 17v2M19 17v2']];
 root.innerHTML=`<header class="ped-top glass"><b>Floor plan</b><div class="ped-floors" id="ped-floors"></div><span class="set-sp"></span><button class="btn" id="ped-undo" title="Undo (Ctrl+Z)">Undo</button><button class="btn" id="ped-cancel">Cancel</button><button class="btn pri" id="ped-save">Save plan</button></header>
 <div class="ped-tools glass" role="toolbar" aria-label="Tools">${TOOLS.map(([k,t,p])=>`<button data-tool="${k}" title="${t}"><svg class="i" viewBox="0 0 24 24"><path d="${p}"/></svg><span>${t}</span></button>`).join('')}<hr><button data-zoom="1.25" title="Zoom in" aria-label="Zoom in">+</button><button data-zoom=".8" title="Zoom out" aria-label="Zoom out">−</button><button data-zoom="fit" title="Fit">Fit</button></div>
 <svg class="ped-svg" id="ped-svg" tabindex="0" aria-label="Floor plan drawing"></svg><div class="ped-hint glass" id="ped-hint" role="status"></div><aside class="ped-side glass" id="ped-side"></aside><input type="file" id="ped-file" accept="image/*" hidden>`;
 root.hidden=false;const svg=$('ped-svg'),side=$('ped-side');

 /* ---------- geometry helpers ---------- */
 const box=poly=>{const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);return{x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)}};
 const isRect=p=>p.length===4&&p.every((a,i)=>{const b=p[(i+1)%4];return Math.abs(a[0]-b[0])<.01||Math.abs(a[1]-b[1])<.01});
 const area=poly=>Math.abs(poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2);
 const near=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1,t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l,0,1),q=[a[0]+t*dx,a[1]+t*dy];return{q,d:Math.hypot(p[0]-q[0],p[1]-q[1]),angle:Math.atan2(dy,dx),len:Math.sqrt(l)}};
 const nearWall=(p,list=rooms())=>{let best=null;for(const r of list)r.poly.forEach((a,i)=>{const n=near(p,a,r.poly[(i+1)%r.poly.length]);if(!best||n.d<best.d-1e-6)best=n});return best};
 const round=v=>Math.round(Math.round(v/step)*step*1000)/1000;
 const snapAxis=(v,axis,skip)=>{let best=null,tol=9/E.view.s;for(const r of rooms()){if(r===skip)continue;for(const p of r.poly){const d=Math.abs(p[axis]-v);if(d<tol){tol=d;best=p[axis]}}}return best??round(v)};
 const pt=e=>{const b=svg.getBoundingClientRect();return[(e.clientX-b.left-b.width/2)/E.view.s+E.view.x,-(e.clientY-b.top-b.height/2)/E.view.s+E.view.y]};
 const push=()=>{E.undo.push(clone(E.plan));if(E.undo.length>60)E.undo.shift();E.dirty=true};
 const used=()=>new Set([...E.plan.rooms,...E.plan.floors].map(o=>o.id));
 function fit(){const phone=innerWidth<=860;const pts=rooms().flatMap(r=>r.poly),b=pts.length?box(pts):{x0:-20,x1:20,y0:-15,y1:15},w=svg.clientWidth||900,h=svg.clientHeight||600,sideW=innerWidth>860?250:0;
  E.view.s=clamp(Math.min((w-130-sideW)/(b.x1-b.x0||1),(h-190)/(b.y1-b.y0||1)),2,60);E.view.x=(b.x0+b.x1)/2+(sideW/2-20)/E.view.s;E.view.y=(b.y0+b.y1)/2;
  if(phone){E.view.s=clamp(Math.min((w-40)/(b.x1-b.x0||1),(h-420)/(b.y1-b.y0||1)),2,60);E.view.x=(b.x0+b.x1)/2;E.view.y=(b.y0+b.y1)/2-70/E.view.s}}

 /* ---------- drawing ---------- */
 function draw(){
  const w=svg.clientWidth||900,h=svg.clientHeight||600,{x,y,s}=E.view,X=v=>((v-x)*s+w/2).toFixed(1),Y=v=>(-(v-y)*s+h/2).toFixed(1),P=poly=>poly.map(p=>X(p[0])+','+Y(p[1])).join(' ');
  svg.setAttribute('viewBox',`0 0 ${w} ${h}`);let o='';
  if(E.image)o+=`<image href="${E.image.url}" x="${X(E.image.x-E.image.w/2)}" y="${Y(E.image.y+E.image.w*E.image.ratio/2)}" width="${E.image.w*s}" height="${E.image.w*E.image.ratio*s}" opacity="${E.image.opacity}" preserveAspectRatio="none"/>`;
  const g=(METRIC?1/FT_M:1)*(s<6?10:s<14?5:1)*s,ox=(w/2-x*s)%g,oy=(h/2+y*s)%g;o+=`<defs><pattern id="ped-grid" width="${g}" height="${g}" x="${ox}" y="${oy}" patternUnits="userSpaceOnUse"><path d="M${g} 0H0V${g}" fill="none" class="ped-grid"/></pattern></defs><rect width="100%" height="100%" fill="url(#ped-grid)" data-bg="1"/>`;
  const i=E.plan.floors.findIndex(f=>f.id===E.floor),below=E.plan.floors[i-1];
  if(below)for(const r of E.plan.rooms.filter(r=>r.floor===below.id))o+=`<polygon points="${P(r.poly)}" class="ped-below"/>`;
  for(const r of rooms())o+=`<polygon points="${P(r.poly)}" class="ped-room${E.sel===r?' sel':''}" style="--c:${ZONE[r.zone]}" data-room="${esc(r.id)}"/>`;
  on('items').forEach(m=>{o+=`<rect x="${X(m.x)}" y="${Y(m.y+m.d)}" width="${m.w*s}" height="${m.d*s}" rx="3" class="ped-item${E.sel===m?' sel':''}" data-item="${E.plan.items.indexOf(m)}"/>`});
  on('openings').forEach(m=>{const n=nearWall([m.x,m.y]),off=!n||n.d>1,a=n?.angle||0,dx=Math.cos(a)*m.width/2,dy=Math.sin(a)*m.width/2,L=`x1="${X(m.x-dx)}" y1="${Y(m.y-dy)}" x2="${X(m.x+dx)}" y2="${Y(m.y+dy)}"`,k=E.plan.openings.indexOf(m);
   o+=`<line ${L} class="ped-open ${m.type}${off?' off':''}${E.sel===m?' sel':''}"/><line ${L} class="ped-hit" data-open="${k}"/>`});
  for(const r of rooms()){const b=box(r.poly),c=labelAt(r.poly),fits=(b.x1-b.x0)*s>46;if(fits)o+=`<text x="${X(c[0])}" y="${Y(c[1])}" class="ped-label">${esc(r.name)}<tspan x="${X(c[0])}" dy="15">${toUser(b.x1-b.x0)} × ${toUser(b.y1-b.y0)} ${unit}</tspan></text>`}
  if(E.draft){const b=E.draft;o+=`<rect x="${X(Math.min(b[0],b[2]))}" y="${Y(Math.max(b[1],b[3]))}" width="${Math.abs(b[2]-b[0])*s}" height="${Math.abs(b[3]-b[1])*s}" class="ped-draft"/><text x="${X((b[0]+b[2])/2)}" y="${Y((b[1]+b[3])/2)}" class="ped-label">${toUser(Math.abs(b[2]-b[0]))} × ${toUser(Math.abs(b[3]-b[1]))} ${unit}</text>`}
  if(E.sel?.poly&&E.tool==='select')E.sel.poly.forEach((p,k)=>{const q=E.sel.poly[(k+1)%E.sel.poly.length];o+=`<rect x="${X((p[0]+q[0])/2)-6}" y="${Y((p[1]+q[1])/2)-6}" width="12" height="12" rx="3" class="ped-edge" data-edge="${k}"/><circle cx="${X(p[0])}" cy="${Y(p[1])}" r="7" class="ped-corner" data-corner="${k}"/>`});
  if(E.sel&&E.sel.d&&E.tool==='select')o+=`<circle cx="${X(E.sel.x+E.sel.w)}" cy="${Y(E.sel.y)}" r="7" class="ped-corner" data-size="1"/>`;
  svg.innerHTML=o;
  $('ped-undo').disabled=!E.undo.length;
  for(const b of root.querySelectorAll('[data-tool]'))b.classList.toggle('active',b.dataset.tool===E.tool);
  $('ped-hint').textContent={select:rooms().length?'Drag a room to move it. Drag its square handles to resize.':'Choose Room, then drag on the grid to draw your first room.',room:'Drag on the grid to draw a room.',door:'Tap a wall to add a door.',window:'Tap a wall to add a window.',item:'Drag on the grid to draw a block of furniture.',image:'Drag to move the background image.'}[E.tool];
 }
 function labelAt(poly){const b=box(poly),inside=(x,y)=>{let hit=false;poly.forEach((a,i)=>{const c=poly[(i+1)%poly.length];if((a[1]>y)!==(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])hit=!hit});return hit},c=[(b.x0+b.x1)/2,(b.y0+b.y1)/2];
  if(inside(...c))return c;for(const fx of[.25,.75])for(const fy of[.25,.75]){const q=[b.x0+(b.x1-b.x0)*fx,b.y0+(b.y1-b.y0)*fy];if(inside(...q))return q}return poly[0]}
 function floorsBar(){$('ped-floors').innerHTML=E.plan.floors.map(f=>`<button data-floor="${esc(f.id)}" class="${f.id===E.floor?'active':''}">${esc(f.name)}</button>`).join('')+'<button data-addfloor="up" title="Add a floor above">+ Above</button><button data-addfloor="down" title="Add a floor below">+ Below</button>'}

 /* ---------- side panel ---------- */
 const num=(label,key,value,min=0)=>`<label>${label}<span class="set-unit"><input type="number" data-k="${key}" value="${value}" step="${METRIC?.1:.5}" min="${min}"><i>${unit}</i></span></label>`;
 function panel(){
  const s=E.sel;let h='';
  if(s?.poly){const b=box(s.poly),linked=s.areas||[];
   h=`<h3>Room</h3><label>Name<input data-k="name" maxlength="60" value="${esc(s.name)}"></label><label>Type<select data-k="zone">${Object.entries(ZONE_LABELS).map(([k,t])=>`<option value="${k}"${s.zone===k?' selected':''}>${t}</option>`).join('')}</select></label>
   <div class="ped-two">${num('Width','w',toUser(b.x1-b.x0),1)}${num('Depth','d',toUser(b.y1-b.y0),1)}</div><small>${fmtArea(area(s.poly))} ${areaUnit()}</small>
   ${E.groups.length?`<details${linked.length?'':' open'}><summary>Devices from: ${esc(linked.join(', ')||'none')}</summary><div class="ped-links">${E.groups.map(g=>`<label class="set-check"><input type="checkbox" data-link="${esc(g)}"${linked.includes(g)?' checked':''}>${esc(g)}</label>`).join('')}</div></details>`:''}
   <div class="ped-acts">${isRect(s.poly)?'<button class="minib" data-do="notch">Make L-shaped</button>':'<button class="minib" data-do="square">Make rectangular</button>'}<button class="minib" data-do="copy">Duplicate</button><button class="minib" data-do="delete">Delete</button></div>`}
  else if(s?.type)h=`<h3>${s.type==='door'?'Door':'Window'}</h3>${num('Width','width',toUser(s.width),1)}<div class="ped-acts"><button class="minib" data-do="delete">Delete</button></div>`;
  else if(s?.d)h=`<h3>Furniture</h3><div class="ped-two">${num('Width','w',toUser(s.w))}${num('Depth','d',toUser(s.d))}</div>${num('Height','h',toUser(s.h))}<div class="ped-acts"><button class="minib" data-do="copy">Duplicate</button><button class="minib" data-do="delete">Delete</button></div>`;
  else{const f=E.plan.floors.find(f=>f.id===E.floor);
   h=`<h3>Floor</h3><label>Name<input data-k="name" maxlength="40" value="${esc(f.name)}"></label><div class="ped-two">${num('Elevation','z',toUser(f.z),-100)}${num('Ceiling','height',toUser(f.height),6)}</div>
   <div class="ped-acts">${E.plan.floors.length>1?'<button class="minib" data-do="dropfloor">Delete floor</button>':''}</div>
   <h3>Trace an image</h3><small>Lay your rooms over a photo or drawing of your floor plan. The image stays in this browser and is not saved.</small>
   ${E.image?`${num('Image width','iw',toUser(E.image.w),1)}<label>Visibility<input type="range" data-k="io" min=".1" max="1" step=".05" value="${E.image.opacity}"></label><div class="ped-acts"><button class="minib" data-do="moveimage">${E.tool==='image'?'Done moving':'Move image'}</button><button class="minib" data-do="dropimage">Remove</button></div>`:'<div class="ped-acts"><button class="minib" data-do="image">Choose image</button></div>'}`}
  side.innerHTML=h;side.classList.toggle('idle',!s);
 }
 const all=()=>{floorsBar();draw();panel()};

 side.oninput=e=>{const k=e.target.dataset.k;if(k==='io'&&E.image){E.image.opacity=+e.target.value;draw()}};
 side.onchange=e=>{const el=e.target,k=el.dataset.k,s=E.sel;
  if(el.dataset.link!=null){push();s.areas=E.groups.filter(g=>g===el.dataset.link?el.checked:(s.areas||[]).includes(g));panel();return}
  if(!k||k==='io')return;const v=fromUser(Number(el.value)),bad=()=>{panel()};
  if(['name','zone'].includes(k)){const t=el.value.trim();if(!t)return bad();push();(s||E.plan.floors.find(f=>f.id===E.floor))[k]=t}
  else if(!Number.isFinite(v))return bad();
  else if(k==='iw'){if(v>1)E.image.w=v}
  else if(s?.poly){if(v<1)return bad();push();const b=box(s.poly),i=k==='w'?0:1,a=i?b.y0:b.x0,size=i?b.y1-b.y0:b.x1-b.x0;for(const p of s.poly)p[i]=Math.round((a+(p[i]-a)*v/size)*1000)/1000}
  else if(s){if(v<.3)return bad();push();s[k]=v}
  else{push();E.plan.floors.find(f=>f.id===E.floor)[k]=Math.round(v*1000)/1000;E.plan.floors.sort((a,b)=>a.z-b.z)}
  all()};
 side.onclick=e=>{const a=e.target.dataset.do,s=E.sel;if(!a)return;
  if(a==='image')return $('ped-file').click();
  if(a==='dropimage'){URL.revokeObjectURL(E.image.url);E.image=null;E.tool='select';return all()}
  if(a==='moveimage'){E.tool=E.tool==='image'?'select':'image';return all()}
  if(a==='dropfloor'){const n=rooms().length;if(n&&!confirm(`Delete this floor and its ${n} room${n>1?'s':''}?`))return;push();for(const l of['rooms','openings','items'])E.plan[l]=E.plan[l].filter(o=>o.floor!==E.floor);E.plan.floors=E.plan.floors.filter(f=>f.id!==E.floor);E.floor=E.plan.floors[0].id;fit();return all()}
  if(a==='delete')return remove();
  push();
  if(a==='notch'){const b=box(s.poly),mx=round(b.x0+(b.x1-b.x0)*.6),my=round(b.y0+(b.y1-b.y0)*.6);s.poly=[[b.x0,b.y0],[b.x1,b.y0],[b.x1,my],[mx,my],[mx,b.y1],[b.x0,b.y1]]}
  if(a==='square'){const b=box(s.poly);s.poly=[[b.x0,b.y0],[b.x1,b.y0],[b.x1,b.y1],[b.x0,b.y1]]}
  if(a==='copy'){const c=clone(s);if(c.poly){c.id=uid('room-',used());c.name=(c.name+' copy').slice(0,60);c.areas=[];for(const p of c.poly){p[0]+=2;p[1]-=2}E.plan.rooms.push(c)}else{c.x+=1.5;c.y-=1.5;E.plan.items.push(c)}E.sel=c}
  all()};
 function remove(){if(!E.sel)return;push();for(const l of['rooms','openings','items'])E.plan[l]=E.plan[l].filter(o=>o!==E.sel);E.sel=null;all()}

 /* ---------- pointer ---------- */
 const mine=(r,k=null)=>E.plan.openings.filter(o=>{if(o.floor!==E.floor)return false;const edges=k==null?r.poly.map((_,i)=>i):[k];
  return edges.some(i=>near([o.x,o.y],r.poly[i],r.poly[(i+1)%r.poly.length]).d<.3)&&(nearWall([o.x,o.y],rooms().filter(x=>x!==r))?.d??9)>.3});
 svg.onpointerdown=e=>{
  if(e.button>1)return;svg.focus({preventScroll:true});svg.setPointerCapture(e.pointerId);const d=e.target.dataset,p=pt(e),base={p,view:{...E.view},cx:e.clientX,cy:e.clientY,snap:clone(E.plan),moved:false};
  if(e.button===1){E.drag={...base,kind:'pan'};return}
  if(E.tool==='image'){E.drag={...base,kind:'image',o:[E.image.x,E.image.y]};return}
  if(E.tool==='room'||E.tool==='item'){const a=[snapAxis(p[0],0),snapAxis(p[1],1)];E.drag={...base,kind:'new',a};E.draft=[...a,...a];return}
  if(E.tool==='door'||E.tool==='window'){const n=nearWall(p);if(!n||n.d>24/E.view.s)return toast('Tap on a wall');push();const o={floor:E.floor,type:E.tool,x:Math.round(n.q[0]*100)/100,y:Math.round(n.q[1]*100)/100,width:Math.min(E.tool==='door'?3:4,Math.max(1,n.len-.6))};E.plan.openings.push(o);E.sel=o;E.tool='select';all();return}
  if(d.corner!=null){E.drag={...base,kind:'corner',k:+d.corner,o:clone(E.sel.poly)};return}
  if(d.edge!=null){E.drag={...base,kind:'edge',k:+d.edge,o:clone(E.sel.poly),with:mine(E.sel,+d.edge).map(o=>[o,o.x,o.y])};return}
  if(d.size){E.drag={...base,kind:'size',o:[E.sel.w,E.sel.d,E.sel.y+E.sel.d]};return}
  if(d.open!=null){E.sel=E.plan.openings[+d.open];E.drag={...base,kind:'open'};return all()}
  if(d.item!=null){E.sel=E.plan.items[+d.item];E.drag={...base,kind:'item',o:[E.sel.x,E.sel.y]};return all()}
  if(d.room!=null){E.sel=E.plan.rooms.find(r=>r.id===d.room);E.drag={...base,kind:'room',o:clone(E.sel.poly),with:mine(E.sel).map(o=>[o,o.x,o.y])};return all()}
  E.drag={...base,kind:'pan',clear:true}};
 svg.onpointermove=e=>{const D=E.drag;if(!D)return;
  if(!D.moved&&Math.hypot(e.clientX-D.cx,e.clientY-D.cy)<4)return;
  if(!D.moved&&!['pan','image','new'].includes(D.kind)){E.undo.push(D.snap);E.dirty=true}D.moved=true;
  if(D.kind==='pan'){E.view.x=D.view.x-(e.clientX-D.cx)/D.view.s;E.view.y=D.view.y+(e.clientY-D.cy)/D.view.s;return draw()}
  const p=pt(e),dx=p[0]-D.p[0],dy=p[1]-D.p[1],s=E.sel;
  if(D.kind==='image'){E.image.x=D.o[0]+dx;E.image.y=D.o[1]+dy}
  if(D.kind==='new')E.draft=[...D.a,snapAxis(p[0],0),snapAxis(p[1],1)];
  if(D.kind==='item'){s.x=round(D.o[0]+dx);s.y=round(D.o[1]+dy)}
  if(D.kind==='size'){s.w=Math.max(.5,round(D.o[0]+dx));s.d=Math.max(.5,round(D.o[1]-dy));s.y=D.o[2]-s.d}
  if(D.kind==='open'){const n=nearWall(p);if(n){s.x=Math.round(n.q[0]*100)/100;s.y=Math.round(n.q[1]*100)/100}}
  if(D.kind==='room'){const b=box(D.o),pick=(lo,hi,v,ax)=>{const a=snapAxis(lo+v,ax,s)-lo,c=snapAxis(hi+v,ax,s)-hi;return Math.abs(a-v)<=Math.abs(c-v)?a:c},mx=pick(b.x0,b.x1,dx,0),my=pick(b.y0,b.y1,dy,1);
   s.poly=D.o.map(q=>[q[0]+mx,q[1]+my]);for(const [o,x,y] of D.with){o.x=x+mx;o.y=y+my}}
  if(D.kind==='corner'){const q=[snapAxis(D.o[D.k][0]+dx,0,s),snapAxis(D.o[D.k][1]+dy,1,s)];
   if(isRect(D.o)){const f=D.o[(D.k+2)%4],old=D.o[D.k];if(Math.abs(q[0]-f[0])>=1&&Math.abs(q[1]-f[1])>=1)s.poly=D.o.map(v=>[Math.abs(v[0]-old[0])<.01?q[0]:v[0],Math.abs(v[1]-old[1])<.01?q[1]:v[1]])}
   else s.poly=D.o.map((v,i)=>i===D.k?q:v)}
  if(D.kind==='edge'){const i=D.k,j=(i+1)%D.o.length,a=D.o[i],b=D.o[j],vert=Math.abs(a[0]-b[0])<.01,hor=Math.abs(a[1]-b[1])<.01,mx=hor?0:vert?snapAxis(a[0]+dx,0,s)-a[0]:round(dx),my=vert?0:hor?snapAxis(a[1]+dy,1,s)-a[1]:round(dy);
   const next=D.o.map((v,n)=>n===i||n===j?[v[0]+mx,v[1]+my]:[...v]),bb=box(next);if(bb.x1-bb.x0>=1&&bb.y1-bb.y0>=1&&area(next)>=2){s.poly=next;for(const [o,x,y] of D.with){o.x=x+mx;o.y=y+my}}}
  draw()};
 svg.onpointerup=svg.onpointercancel=()=>{const D=E.drag;E.drag=null;if(!D)return;
  if(D.kind==='new'){const b=E.draft;E.draft=null;const w=Math.abs(b[2]-b[0]),d=Math.abs(b[3]-b[1]),x=Math.min(b[0],b[2]),y=Math.min(b[1],b[3]);
   if(E.tool==='room'&&w>=2&&d>=2){push();const r={id:uid('room-',used()),name:'New room',floor:E.floor,zone:'other',areas:[],poly:[[x,y],[x+w,y],[x+w,y+d],[x,y+d]]};E.plan.rooms.push(r);E.sel=r;E.tool='select';all();side.querySelector('[data-k=name]')?.select();return}
   if(E.tool==='item'&&w>=.5&&d>=.5){push();const m={floor:E.floor,x,y,w,d,h:2.5};E.plan.items.push(m);E.sel=m;E.tool='select'}}
  if(D.kind==='pan'&&D.clear&&!D.moved)E.sel=null;
  all()};
 svg.onwheel=e=>{e.preventDefault();const a=pt(e);E.view.s=clamp(E.view.s*Math.exp(-e.deltaY*.0015),2,80);const b=pt(e);E.view.x+=a[0]-b[0];E.view.y+=a[1]-b[1];draw()};

 /* ---------- buttons and keys ---------- */
 $('ped-floors').onclick=e=>{const d=e.target.dataset;
  if(d.floor){E.floor=d.floor;E.sel=null;fit();all()}
  if(d.addfloor){if(E.plan.floors.length>=12)return toast('12 floors is the most a plan can have');push();const up=d.addfloor==='up',ref=up?E.plan.floors.at(-1):E.plan.floors[0],id=uid('floor-',used());
   const name=up?(E.plan.floors.length===1?'Upstairs':'Floor '+(E.plan.floors.length+1)):'Basement';E.plan.floors.push({id,name,z:Math.round((ref.z+(up?ref.height+1.2:-9.2))*10)/10,height:8});E.plan.floors.sort((a,b)=>a.z-b.z);E.floor=id;E.sel=null;E.tool='room';all()}};
 root.querySelector('.ped-tools').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.tool){E.tool=b.dataset.tool;if(E.tool!=='select')E.sel=null;all()}if(b.dataset.zoom){b.dataset.zoom==='fit'?fit():E.view.s=clamp(E.view.s*b.dataset.zoom,2,80);draw()}};
 const undo=()=>{const p=E.undo.pop();if(!p)return;E.plan=p;E.sel=null;if(!p.floors.some(f=>f.id===E.floor))E.floor=p.floors[0].id;all()};
 $('ped-undo').onclick=undo;
 const shut=()=>{root.hidden=true;root.innerHTML='';if(E.image)URL.revokeObjectURL(E.image.url);document.removeEventListener('keydown',keys,true);removeEventListener('resize',draw)};
 $('ped-cancel').onclick=()=>{if(E.dirty&&!confirm('Discard the changes to your floor plan?'))return;shut();onCancel?.()};
 $('ped-save').onclick=async()=>{if(E.busy)return;const off=E.plan.openings.filter(o=>(nearWall([o.x,o.y],E.plan.rooms.filter(r=>r.floor===o.floor))?.d??9)>1);
  if(off.length)E.plan.openings=E.plan.openings.filter(o=>!off.includes(o));if(!E.plan.rooms.length)return toast('Draw at least one room first');
  E.busy=true;try{await onSave(clone(E.plan));shut()}catch(err){toast(err.message)}finally{E.busy=false}};
 $('ped-file').onchange=e=>{const f=e.target.files[0];if(!f)return;const url=URL.createObjectURL(f),im=new Image();im.onload=()=>{E.image={url,ratio:im.naturalHeight/im.naturalWidth,w:METRIC?15/FT_M:50,x:0,y:0,opacity:.5};all()};im.onerror=()=>toast('That image could not be opened');im.src=url};
 function keys(e){if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}
  else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove()}
  else if(e.key==='Escape'){E.sel=null;E.tool='select';all()}
  else if(e.key.startsWith('Arrow')&&E.sel){e.preventDefault();push();const m={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,step],ArrowDown:[0,-step]}[e.key];if(E.sel.poly)for(const p of E.sel.poly){p[0]+=m[0];p[1]+=m[1]}else{E.sel.x+=m[0];E.sel.y+=m[1]}all()}}
 document.addEventListener('keydown',keys,true);addEventListener('resize',draw);
 fit();all();svg.focus({preventScroll:true});
}
