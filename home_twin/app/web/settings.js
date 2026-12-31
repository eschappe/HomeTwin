'use strict';
/* Settings menu and first-run setup. */
const KIND_LABELS={light:'Light',switch:'Switch',fan:'Fan or purifier',climate:'Thermostat',cover:'Blind, shade or door',player:'TV or speaker',media:'Activity selector',vacuum:'Vacuum',lock:'Lock (view only)',contact:'Door or window sensor',presence:'Presence or motion',temperature:'Temperature',humidity:'Humidity',illuminance:'Light level',battery:'Battery'};
const TABS=[['general','General'],['connection','Home Assistant'],['model','Floor plan'],['rooms','Rooms'],['devices','Devices'],['topbar','Top bar'],['cameras','Cameras'],['vacuums','Vacuums'],['scan','3D scan & tours'],['flights','Flights'],['security','Security'],['backup','Backup']];
const SET={tab:'general',view:null,draft:null,rooms:null,found:null,changed:false,wizard:null};
const copy=o=>JSON.parse(JSON.stringify(o)),setRoot=$('settings');

/* ---------- talking to the server ---------- */
function pinAnswer(message){return new Promise((ok,no)=>{askPin(()=>{clearInterval(watch);ok()},message);const watch=setInterval(()=>{if(!$('pin-bg').classList.contains('open')&&!pinNext){clearInterval(watch);setTimeout(()=>no(Error('A PIN is needed for that.')),50)}},200)})}
async function api(path,body,{raw,blob}={}){
 for(;;){
  const headers={'X-Twin-Control':'1'},pin=LS.get('pin',null);if(pin)headers['X-Twin-Pin']=pin;if(body!==undefined&&!raw)headers['Content-Type']='application/json';
  let r;try{r=await fetch('api/'+path,body===undefined?{headers,cache:'no-store'}:{method:'POST',headers,body:raw?body:JSON.stringify(body)})}catch(e){throw Error('The dashboard server can’t be reached.')}
  if(blob&&r.ok)return r.blob();
  let j={};try{j=await r.json()}catch(e){}
  if(r.status===401&&j.pin){const had=!!pin;LS.set('pin',null);await pinAnswer(had?'That PIN didn’t work.':'Enter the PIN to change settings.');continue}
  if(!r.ok)throw Error(j.error||'Something went wrong (HTTP '+r.status+').');
  return j}
}
async function loadSettings(){SET.view=await api('settings');SET.draft=copy(SET.view.settings);SET.rooms=allRooms.filter(r=>!r.reference&&!r.aggregate).map(r=>({id:r.key,name:r.name,zone:zoneOf(r),areas:[...(r.haAreas||[])],level:r.level}));SET.roomsWas=JSON.stringify(SET.rooms)}
async function discoverHome(force){if(!SET.found||force)SET.found=await api('discover');return SET.found}

/* ---------- open and close ---------- */
async function openSettings(tab){
 if(!setRoot.hidden&&!SET.wizard){if(tab){SET.tab=tab;paintSettings()}return}
 try{await loadSettings()}catch(e){toast(e.message);return}
 menu.classList.remove('open');SET.wizard=null;SET.tab=tab||SET.tab;setRoot.hidden=false;setRoot.className='set';paintSettings();
 if(SET.view.connection.hasToken)discoverHome().then(()=>{if(!setRoot.hidden&&!setRoot.contains(document.activeElement))paintSettings();else fillLists()}).catch(()=>{});
}
const settingsDirty=()=>Object.keys(SET.draft).filter(k=>JSON.stringify(SET.draft[k])!==JSON.stringify(SET.view.settings[k]));
const roomsDirty=()=>JSON.stringify(SET.rooms)!==SET.roomsWas;
function closeSettings(){if(!SET.wizard&&(settingsDirty().length||roomsDirty())&&!confirm('Close without saving your changes?'))return;setRoot.hidden=true;setRoot.innerHTML='';SET.wizard=null;if(SET.changed)location.reload()}
async function saveSettings(){
 const keys=settingsDirty(),status=$('set-status');status.textContent='Saving…';
 try{if(keys.length)await api('settings',Object.fromEntries(keys.map(k=>[k,SET.draft[k]])));if(roomsDirty())await api('rooms',{rooms:SET.rooms});
  SET.changed=true;SET.view=await api('settings');SET.draft=copy(SET.view.settings);SET.roomsWas=JSON.stringify(SET.rooms);paintSettings();$('set-status').textContent='Saved'}
 catch(e){status.textContent=e.message}
}

/* ---------- form pieces ---------- */
const at=(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o),put=(o,p,v)=>{const k=p.split('.'),last=k.pop();k.reduce((x,y)=>x[y],o)[last]=v};
const row=(label,help,control)=>`<div class="set-row"><div><b>${label}</b>${help?`<small>${help}</small>`:''}</div><div class="set-ctl">${control}</div></div>`;
const input=(p,extra='')=>`<input data-b="${p}" value="${esc(at(SET.draft,p)??'')}" ${extra}>`;
const numIn=(p,extra='')=>`<input type="number" data-b="${p}" data-n="1" value="${at(SET.draft,p)??''}" ${extra}>`;
const pick=(p,options)=>`<select data-b="${p}">${options.map(([v,t])=>`<option value="${esc(v)}"${String(at(SET.draft,p))===String(v)?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
const toggle=(p)=>`<label class="set-switch"><input type="checkbox" data-b="${p}"${at(SET.draft,p)?' checked':''}><i></i></label>`;
const entIn=(p,domains,ph='')=>`<input class="num" data-b="${p}" data-ent="${domains}" list="ents-${domains.replace(/,/g,'-')}" value="${esc(at(SET.draft,p)??'')}" placeholder="${ph||domains.split(',')[0]+'.…'}" autocomplete="off" spellcheck="false">`;
const btn=(act,text,cls='',extra='')=>`<button type="button" class="btn ${cls}" data-a="${act}" ${extra}>${text}</button>`;
const callout=(text,kind='')=>`<div class="set-note ${kind}">${text}</div>`;
const floorOptions=()=>FLOORS.map(id=>[String(id),floorName(id)]);
function fillLists(){let box=$('ent-lists');if(!box){box=document.createElement('div');box.id='ent-lists';setRoot.append(box)}
 const sets=new Set([...setRoot.querySelectorAll('[data-ent]')].map(i=>i.dataset.ent));
 box.innerHTML=[...sets].map(s=>{const d=s.split(',');return`<datalist id="ents-${s.replace(/,/g,'-')}">${(SET.found?.entities||[]).filter(e=>d.includes(e.id.split('.')[0])).slice(0,1500).map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</datalist>`}).join('')}

/* ---------- pages ---------- */
const PAGES={
 general:()=>row('Name','Shown at the top of the dashboard.',input('general.title','maxlength="40"'))
  +row('Measurements','Used for room sizes, distances and the floor plan editor.',pick('general.units',[['imperial','Feet'],['metric','Meters']]))
  +row('Temperature','',pick('general.temperature',[['auto','Same as Home Assistant'],['F','Fahrenheit'],['C','Celsius']]))
  +row('Theme','Each browser can still switch with the sun and moon button.',pick('general.theme',[['auto','Match the device'],['dark','Dark'],['light','Light']]))
  +row('Layout','Touch has large buttons for wall tablets and TVs. You can also add <span class="num">?display=touch</span> to the address on one device.',pick('general.display',[['desktop','Full dashboard'],['touch','Touch']]))
  +row('Starting floor','For browsers that have not picked one yet.',pick('general.startFloor',[['','Automatic'],['whole','Whole home'],...floorOptions()]))
  +row('Starting view','',pick('general.startLayer',[['lights','Lighting'],['zones','Room types'],['climate','Climate'],['presence','Presence'],['lux','Light level'],['model','Model only'],['cameras','Cameras'],['vacuum','Vacuums']])),
 connection:()=>{const c=SET.view.connection;
  if(c.mode==='app')return callout('Home Twin runs as a Home Assistant app, so it is connected and signed in automatically.','ok');
  if(c.locked)return callout('The connection to <span class="num">'+esc(c.url)+'</span> is set with the HA_URL and HA_TOKEN variables of the container. Change it there.','ok');
  return callout(c.hasToken?'Connected to <span class="num">'+esc(c.url)+'</span>.':'Not connected yet.',c.hasToken?'ok':'')+connectForm()+(c.hasToken?`<div class="set-acts">${btn('forget','Disconnect')}</div>`:'')},
 model:()=>{const v=SET.view,s=SET.view.settings.model.source;
  return callout(s==='demo'?'You are looking at the built-in demo house. Draw your own floor plan to replace it.':s==='plan'?'Your floor plan has '+v.plan.rooms.length+' rooms on '+v.plan.floors.length+' floor'+(v.plan.floors.length>1?'s':'')+'.':'You are using an imported 3D model.')
  +`<div class="set-tiles"><button type="button" class="set-tile" data-a="edit"><b>${v.hasPlan?'Edit floor plan':'Draw a floor plan'}</b><small>${v.hasPlan?'Move walls, add rooms, doors and floors.':'Start from the demo house or trace a picture of your plan.'}</small></button>
  <button type="button" class="set-tile" data-a="starter"><b>Start from my Home Assistant areas</b><small>Creates one box per area. You then drag them into place.</small></button>
  <button type="button" class="set-tile" data-a="importfile"><b>Import a file</b><small>A floor plan, detailed 3D model or backup made with Home Twin (.json).</small></button></div>`
  +row('Show','',pick('model.source',[['demo','Demo house'],...(v.hasPlan?[['plan','My floor plan']]:[]),...(v.hasModel?[['custom','Imported 3D model']]:[])]))},
 rooms:()=>{const groups=Object.keys(SET.draft.devices),off=SET.view.settings.model.source==='demo'&&!SET.draft.setupComplete;
  return(off?callout('These are the demo rooms. Create your own floor plan first.'):'<p class="set-lead">Choose which device groups belong to each room. A room can show several groups.</p>')
  +[...FLOORS].reverse().map(f=>`<h3>${esc(floorName(f))}</h3>`+SET.rooms.map((r,i)=>r.level!==f?'':`<div class="set-room"><input data-r="${i}" data-f="name" value="${esc(r.name)}" maxlength="60" aria-label="Room name"><select data-r="${i}" data-f="zone" aria-label="Room type">${Object.entries(ZONE_LABELS).map(([k,t])=>`<option value="${k}"${r.zone===k?' selected':''}>${t}</option>`).join('')}</select>
  <details><summary>${esc(r.areas.join(', ')||'No devices')}</summary><div class="ped-links">${[...new Set([...groups,...r.areas])].map(g=>`<label class="set-check"><input type="checkbox" data-r="${i}" data-g="${esc(g)}"${r.areas.includes(g)?' checked':''}>${esc(g)}</label>`).join('')||'<small>Add device groups on the Devices page.</small>'}</div></details></div>`).join('')).join('')},
 devices:()=>{const g=SET.draft.devices,n=Object.values(g).flat().length;
  return`<p class="set-lead">Devices are kept in groups, usually one per Home Assistant area. Only devices listed here can be seen or controlled.</p><div class="set-acts">${btn('importareas','Add from Home Assistant areas','pri')}${btn('addgroup','New group')}</div><div id="set-import"></div>`
  +(n?'':callout('No devices yet.'))+Object.entries(g).map(([name,ds],gi)=>`<details class="set-group"${SET.openGroup===name?' open':''} data-group="${esc(name)}"><summary><b>${esc(name)}</b><span class="chip">${ds.length}</span></summary>
  <div class="set-gh"><input data-gn="${esc(name)}" value="${esc(name)}" maxlength="80" aria-label="Group name">${btn('delgroup','Delete group','',`data-g="${esc(name)}"`)}</div>
  ${ds.map((d,i)=>`<div class="set-dev"><span class="di">${icon(devKindIcon({id:d[0],name:d[1],kind:d[2]}))}</span><span><input data-dg="${esc(name)}" data-i="${i}" data-f="1" value="${esc(d[1])}" maxlength="80" aria-label="Device name"><small class="num">${esc(d[0])}</small></span><select data-dg="${esc(name)}" data-i="${i}" data-f="2" aria-label="Device type">${Object.entries(KIND_LABELS).map(([k,t])=>`<option value="${k}"${d[2]===k?' selected':''}>${t}</option>`).join('')}</select><button type="button" class="ibtn" data-a="deldev" data-g="${esc(name)}" data-i="${i}" title="Remove" aria-label="Remove ${esc(d[1])}">${icon('x')}</button></div>`).join('')}
  <div class="set-add"><input type="search" data-find="${esc(name)}" placeholder="Add a device: type its name or entity ID" autocomplete="off"><div class="set-found"></div></div></details>`).join('')},
 topbar:()=>'<p class="set-lead">Readings along the top of the dashboard. Leave one empty to hide it.</p>'+row('Outside','A weather entity or an outdoor temperature sensor.',entIn('metrics.outside','weather,sensor'))+row('Inside','A thermostat or an indoor temperature sensor.',entIn('metrics.inside','climate,sensor'))+row('Power','A sensor for the whole home, in watts or kilowatts.',entIn('metrics.power','sensor'))+`<div class="set-acts">${btn('suggest','Suggest for me')}</div>`,
 cameras:()=>{const cams=(SET.found?.entities||[]).filter(e=>e.id.startsWith('camera.')),allow=SET.draft.cameras.allow,some=SET.someCams??allow.length>0;
  return row('Show cameras','Cameras from Home Assistant, with motion and person alerts.',toggle('cameras.enabled'))+(SET.draft.cameras.enabled?row('Which cameras','',`<select data-a2="camwhich"><option value="all">All cameras</option><option value="some"${some?' selected':''}>Only the ones I choose</option></select>`)
  +(some?`<div class="set-list">${[...cams,...allow.filter(a=>!cams.some(c=>c.id===a)).map(id=>({id,name:id}))].map(c=>`<label class="set-check"><input type="checkbox" data-cam="${esc(c.id)}"${allow.includes(c.id)?' checked':''}>${esc(c.name)} <small class="num">${esc(c.id)}</small></label>`).join('')||'<small>No cameras found in Home Assistant.</small>'}</div>`:'')+callout('To place cameras on the plan, close settings, choose the Cameras view and open 📹.'):'')},
 vacuums:()=>'<p class="set-lead">Shows a vacuum’s map, position and dock on the floor plan. This needs an integration that provides a map image.</p>'+`<div class="set-acts">${btn('findvac','Find my vacuums','pri')}${btn('addvac','Add by hand')}</div>`
  +SET.draft.vacuums.map((v,i)=>{const p='vacuums.'+i+'.';return`<div class="set-card"><div class="set-gh"><b>${esc(v.name)}</b>${btn('delvac','Remove','',`data-i="${i}"`)}</div>`+row('Name','',input(p+'name','maxlength="40"'))+row('Vacuum','',entIn(p+'entity','vacuum'))+row('Floor','',pick(p+'floor',[['','Ground floor'],...floorOptions()]))+row('Color','',`<input type="color" data-b="${p}color" value="${esc(v.color)}">`)
  +row('Map type','Room outlines need an integration that publishes room coordinates, such as Roomba+. Most others provide a picture.',pick(p+'type',[['image','Map picture'],['vector','Room outlines and live position']]))+row('Map image','',entIn(p+'maps.rooms','image,camera'))
  +`<details class="set-more"><summary>More sensors and maps</summary>${v.type==='vector'?row('Cleaning path image','',entIn(p+'maps.path','image,camera'))+row('Coverage image','',entIn(p+'maps.coverage','image,camera'))+row('Position tracker','',entIn(p+'sensors.tracker','device_tracker')):''}${row('Current room','',entIn(p+'sensors.room','sensor'))+row('Battery','',entIn(p+'sensors.battery','sensor'))+row('Progress','',entIn(p+'sensors.progress','sensor'))+row('Last clean','',entIn(p+'sensors.last_clean','sensor'))}</details></div>`}).join('')
  +(SET.draft.vacuums.length?callout('After saving, line the map up in the Vacuum view with Map settings.'):''),
 scan:()=>{const b=SET.view.scanBytes;return`<h3>Scan overlay</h3><p class="set-lead">Lays a textured 3D scan over your floor plan. Works with .glb files from Matterport, Polycam and similar tools. The file stays on your server.</p>`+callout(b?'A scan is uploaded ('+(b/1048576).toFixed(1)+' MB). Line it up with Tools › 3D scan.':'No scan uploaded.',b?'ok':'')+`<div class="set-acts">${btn('upscan',b?'Replace scan':'Upload .glb file','pri')}${b?btn('delscan','Delete scan'):''}<progress id="scan-prog" max="1" value="0" hidden></progress></div>
  <h3>Matterport tours</h3><p class="set-lead">Opens your online Matterport tours inside the dashboard. The tour loads from matterport.com, and its visibility is controlled there.</p>${SET.draft.scans.map((s,i)=>`<div class="set-room">${input('scans.'+i+'.name','maxlength="30" aria-label="Tour name"')}${input('scans.'+i+'.id','placeholder="Paste the share link" aria-label="Matterport link"')}${btn('deltour','Remove','',`data-i="${i}"`)}</div>`).join('')}<div class="set-acts">${SET.draft.scans.length<6?btn('addtour','Add a tour'):''}</div>`},
 flights:()=>'<p class="set-lead">Shows aircraft passing over your home.</p>'+row('Source','',pick('flights.source',[['off','Off'],['adsb_lol','adsb.lol (internet)'],['readsb','My own ADS-B receiver']]))+(SET.draft.flights.source==='off'?'':
  (SET.draft.flights.source==='adsb_lol'?callout('Your location, rounded to about 100 m, is sent to adsb.lol each time the map refreshes. Your own receiver keeps it private.','warn'):row('Receiver address','The aircraft.json address of readsb, tar1090 or dump1090.',input('flights.url','placeholder="http://192.168.1.50/tar1090/data/aircraft.json"')))
  +row('Latitude','',numIn('flights.lat','step="any"'))+row('Longitude','',numIn('flights.lon','step="any"'))+`<div class="set-acts">${btn('homeloc','Use my Home Assistant location')}</div>`+row('North','Degrees to turn north so it matches your floor plan.',numIn('flights.north'))+row('Radius','Miles, up to 50.',numIn('flights.radius','min="1" max="50"'))+row('Maximum altitude','Feet.',numIn('flights.ceiling','step="500"'))),
 security:()=>{const p=SET.view.pin,app=SET.view.connection.mode==='app';return row('Allow control','When off, the dashboard only shows states.',toggle('controls.enabled'))+row('Garage doors and gates','Allow opening and closing them from the dashboard. Locks are always view only.',toggle('controls.garage'))
  +`<h3>PIN</h3><p class="set-lead">Asked before anyone controls a device or changes a setting. Each browser remembers it.</p>`+callout(p.set?'A PIN is set.':app?'No PIN. Anyone who can open this app in Home Assistant can use it.':'No PIN. Anyone on your network who opens this page can use it and change its settings.',p.set?'ok':app?'':'warn')
  +(p.locked?'<small>The PIN is set with the CONTROL_PIN variable.</small>':`<div class="set-acts"><input id="new-pin" type="password" inputmode="numeric" maxlength="12" placeholder="4 to 12 digits" autocomplete="new-password" aria-label="New PIN">${btn('setpin',p.set?'Change PIN':'Set PIN','pri')}${p.set?btn('delpin','Remove PIN'):''}</div>`)
  +(app?'':callout('A PIN does not hide what the dashboard shows. Don’t make this page reachable from the internet; use a VPN, or the Home Assistant app version.'))},
 backup:()=>`<p class="set-lead">A backup has your settings, floor plan, 3D model and overlay positions. It does not include the access token, the PIN or the uploaded scan. It does describe your home, so keep it private.</p><div class="set-acts">${btn('download','Download backup','pri')}${btn('importfile','Restore or import')}</div><h3>Start over</h3><p class="set-lead">Deletes all settings, rooms and the floor plan. The Home Assistant connection, PIN and scan stay.</p><div class="set-acts">${btn('reset','Reset Home Twin')}</div>`,
};
function connectForm(){const c=SET.view.connection;return`<form id="connect-form">${row('Address','The address you use for Home Assistant on your home network.',`<input id="c-url" type="url" required value="${esc(c.url||'http://homeassistant.local:8123')}" spellcheck="false">`)}
 ${row('Access token','In Home Assistant, open your profile › Security › Long-lived access tokens and create one. Use an administrator account so rooms can be imported.',`<textarea id="c-token" rows="3" placeholder="${c.hasToken?'Leave empty to keep the current token':'Paste the token'}" autocomplete="off" spellcheck="false"></textarea>`)}
 ${row('Check certificate','Turn off only for https with a self-signed certificate.',`<label class="set-switch"><input id="c-verify" type="checkbox"${c.verify?' checked':''}><i></i></label>`)}<div class="set-acts"><button class="btn pri" type="submit">Connect</button><span class="set-err" id="c-err" role="alert"></span></div></form>`}
function paintSettings(){
 const old=setRoot.querySelector('.set-body'),same=old?.dataset.tab===SET.tab,y=same?old.scrollTop:0;
 setRoot.innerHTML=`<div class="set-box glass"><header><h2>Settings</h2><button type="button" class="ibtn" data-a="close" title="Close" aria-label="Close settings">${icon('x')}</button></header><nav class="set-nav">${TABS.map(([k,t])=>`<button type="button" data-tab="${k}" class="${k===SET.tab?'active':''}">${t}</button>`).join('')}</nav>
 <div class="set-body" data-tab="${SET.tab}"><h2>${TABS.find(t=>t[0]===SET.tab)[1].replace('&','&amp;')}</h2>${PAGES[SET.tab]()}</div><footer><span id="set-status" role="status"></span><button type="button" class="btn pri" data-a="save">Save changes</button></footer></div><input type="file" id="set-file" hidden>`;
 setRoot.querySelector('.set-body').scrollTop=y;setRoot.querySelector('.set-nav .active')?.scrollIntoView({block:'nearest',inline:'nearest'});fillLists();syncSave()}
function syncSave(){const b=setRoot.querySelector('footer [data-a=save]');if(b){const d=settingsDirty().length||roomsDirty();b.disabled=!d;if(d&&$('set-status').textContent==='Saved')$('set-status').textContent=''}}

/* ---------- edits ---------- */
const REPAINT=new Set(['cameras.enabled','flights.source']);
function onEdit(e){const el=e.target,d=el.dataset;if(SET.wizard)return wizardEdit(e);
 if(d.b){let v=el.type==='checkbox'?el.checked:el.value;if(d.n)v=el.value===''?(['flights.lat','flights.lon'].includes(d.b)?null:0):Number(el.value);else if(d.ent)v=v.trim();
  if(d.b.endsWith('.color'))v=v.toLowerCase();put(SET.draft,d.b,v);if(e.type==='change'&&(REPAINT.has(d.b)||/^vacuums\.\d+\.type$/.test(d.b)))paintSettings()}
 else if(d.r!=null){const r=SET.rooms[+d.r];if(d.f)r[d.f]=el.value;else{r.areas=el.checked?[...r.areas,d.g]:r.areas.filter(a=>a!==d.g);el.closest('details').querySelector('summary').textContent=r.areas.join(', ')||'No devices'}}
 else if(d.dg!=null)SET.draft.devices[d.dg][+d.i][+d.f]=el.value;
 else if(d.gn!=null&&e.type==='change'){const n=el.value.trim();if(n&&n!==d.gn){if(SET.draft.devices[n]){toast('That group already exists');el.value=d.gn;return}
   SET.draft.devices=Object.fromEntries(Object.entries(SET.draft.devices).map(([k,v])=>[k===d.gn?n:k,v]));for(const r of SET.rooms)r.areas=r.areas.map(a=>a===d.gn?n:a);SET.openGroup=n;paintSettings()}}
 else if(d.cam){const a=SET.draft.cameras.allow;SET.draft.cameras.allow=el.checked?[...a,d.cam]:a.filter(x=>x!==d.cam)}
 else if(d.a2==='camwhich'&&e.type==='change'){SET.someCams=el.value==='some';if(!SET.someCams)SET.draft.cameras.allow=[];paintSettings()}
 else if(d.find!=null)findDevices(el);
 syncSave()}
function findDevices(el){const box=el.nextElementSibling,q=el.value.toLowerCase().trim(),group=el.dataset.find,have=new Set(SET.draft.devices[group].map(d=>d[0]));
 if(!SET.found){box.innerHTML='<small>'+(SET.view.connection.hasToken?'Loading devices…':'Connect Home Assistant first.')+'</small>';return}
 const hits=q?SET.found.entities.filter(x=>x.kind&&!have.has(x.id)&&q.split(/\s+/).every(w=>(x.name+' '+x.id+' '+x.area).toLowerCase().includes(w))).slice(0,12):[];
 box.innerHTML=hits.map(x=>`<button type="button" data-a="adddev" data-g="${esc(group)}" data-id="${esc(x.id)}"><span class="di">${icon(x.kind)}</span><span>${esc(x.name)}<small class="num">${esc(x.id)}</small></span><small>${esc(x.area||KIND_LABELS[x.kind])}</small></button>`).join('')||(q?'<small>No matching devices.</small>':'')}
const deviceRow=e=>[e.id,e.short||e.name,e.kind];
function mergeAreas(names){const f=SET.found;let added=0;for(const n of names){const list=SET.draft.devices[n]||(SET.draft.devices[n]=[]),have=new Set(list.map(d=>d[0]));for(const e of f.entities)if(e.area===n&&e.suggested&&!have.has(e.id)){list.push(deviceRow(e));added++}}return added}

/* ---------- actions ---------- */
const chooseFile=(accept,then)=>{const f=$('set-file');f.accept=accept;f.value='';f.onchange=()=>f.files[0]&&then(f.files[0]);f.click()};
async function savePlan(plan){await api('plan',plan);SET.changed=true;setRoot.hidden=true;location.reload()}
function editPlan(plan){openPlanEditor({plan,groups:[...new Set([...Object.keys(SET.draft.devices),...(SET.found?.areas||[]).map(a=>a.name)])],onSave:savePlan})}
const ACTIONS={
 close:closeSettings,save:saveSettings,
 async forget(){if(!confirm('Disconnect Home Assistant and delete the saved token?'))return;await api('connection',{forget:true});SET.changed=true;SET.found=null;await loadSettings();paintSettings()},
 edit(){editPlan(SET.view.plan)},
 async starter(){const f=await discoverHome(true);if(!f.areas.length)throw Error(f.warning||'Home Assistant has no areas yet. Create some under Settings › Areas.');if(SET.view.hasPlan&&!confirm('Replace your current floor plan with a new one? Nothing changes until you save it.'))return;editPlan(starterPlan(f.areas,f.floors))},
 importfile(){chooseFile('.json,application/json',async file=>{try{let doc;try{doc=JSON.parse(await file.text())}catch(e){throw Error('That file is not valid JSON.')}
  if(doc.format==='home-twin-backup'&&SET.view.settings.setupComplete&&!confirm('Replace your current settings and floor plan with this backup?'))return;const r=await api('restore',doc);toast(r.message);setTimeout(()=>location.reload(),700)}catch(e){toast(e.message)}})},
 async importareas(){const f=await discoverHome(true),box=$('set-import');if(!f.areas.length)throw Error(f.warning||'Home Assistant has no areas yet.');
  box.innerHTML=`<div class="set-card"><b>Areas in Home Assistant</b><small>Adds lights, climate, sensors, covers, media and vacuums. Switches and batteries can be added one by one.</small><div class="ped-links">${f.areas.map(a=>{const n=f.entities.filter(e=>e.area===a.name&&e.suggested).length;return`<label class="set-check"><input type="checkbox" data-imp="${esc(a.name)}"${n?' checked':''}>${esc(a.name)} <small>${n}</small></label>`}).join('')}</div><div class="set-acts">${btn('doimport','Add selected','pri')}</div></div>`},
 doimport(){const n=mergeAreas([...setRoot.querySelectorAll('[data-imp]:checked')].map(i=>i.dataset.imp));paintSettings();toast(n?n+' device'+(n>1?'s':'')+' added. Save to keep them.':'Everything was already added')},
 addgroup(){let n='New group',i=2;while(SET.draft.devices[n])n='New group '+i++;SET.draft.devices[n]=[];SET.openGroup=n;paintSettings();setRoot.querySelector(`[data-gn="${CSS.escape(n)}"]`)?.select()},
 delgroup(b){delete SET.draft.devices[b.dataset.g];for(const r of SET.rooms)r.areas=r.areas.filter(a=>a!==b.dataset.g);paintSettings()},
 deldev(b){SET.openGroup=b.dataset.g;SET.draft.devices[b.dataset.g].splice(+b.dataset.i,1);paintSettings()},
 adddev(b){const g=b.dataset.g;SET.openGroup=g;SET.draft.devices[g].push(deviceRow(SET.found.entities.find(e=>e.id===b.dataset.id)));paintSettings();setRoot.querySelector(`[data-find="${CSS.escape(g)}"]`)?.focus()},
 async suggest(){const f=await discoverHome(true);SET.draft.metrics={...f.metrics};paintSettings();toast('Suggestions filled in')},
 async findvac(){const f=await discoverHome(true),have=new Set(SET.draft.vacuums.map(v=>v.entity)),add=f.vacuums.filter(v=>!have.has(v.entity));SET.draft.vacuums.push(...copy(add));paintSettings();toast(add.length?add.length+' added. Check the floor, then save.':f.vacuums.length?'All of your vacuums are listed already':'No vacuums found in Home Assistant')},
 addvac(){SET.draft.vacuums.push({id:'vacuum-'+Date.now().toString(36),name:'Vacuum',entity:'',type:'image',floor:'',color:'#32d6b0',maps:{},sensors:{}});paintSettings()},
 delvac(b){SET.draft.vacuums.splice(+b.dataset.i,1);paintSettings()},
 addtour(){SET.draft.scans.push({name:SET.draft.scans.length?'Tour '+(SET.draft.scans.length+1):'Interior',id:''});paintSettings()},
 deltour(b){SET.draft.scans.splice(+b.dataset.i,1);paintSettings()},
 upscan(){chooseFile('.glb,model/gltf-binary',file=>{const x=new XMLHttpRequest(),p=$('scan-prog');p.hidden=false;x.open('POST','api/scan');x.setRequestHeader('X-Twin-Control','1');x.setRequestHeader('Content-Type','model/gltf-binary');const pin=LS.get('pin',null);if(pin)x.setRequestHeader('X-Twin-Pin',pin);
  x.upload.onprogress=e=>{if(e.lengthComputable)p.value=e.loaded/e.total};x.onerror=()=>{p.hidden=true;toast('The upload was interrupted')};
  x.onload=async()=>{p.hidden=true;let j={};try{j=JSON.parse(x.responseText)}catch(e){}if(x.status!==200)return toast(j.error||'The upload failed (HTTP '+x.status+')');SET.changed=true;const d=SET.draft;await loadSettings();SET.draft=d;paintSettings();toast('Scan uploaded')};x.send(file)})},
 async delscan(){if(!confirm('Delete the uploaded scan?'))return;await api('scan/delete',{});SET.changed=true;const d=SET.draft;await loadSettings();SET.draft=d;paintSettings()},
 async homeloc(){const f=await discoverHome();if(f.home.lat==null)throw Error('Home Assistant has no location set.');SET.draft.flights.lat=f.home.lat;SET.draft.flights.lon=f.home.lon;paintSettings()},
 async setpin(){const pin=$('new-pin').value.trim();if(!/^\d{4,12}$/.test(pin))throw Error('Use 4 to 12 digits.');await api('pin',{pin});LS.set('pin',pin);SET.changed=true;SET.view.pin.set=true;paintSettings();toast('PIN saved')},
 async delpin(){await api('pin',{pin:null});LS.set('pin',null);SET.changed=true;SET.view.pin.set=false;paintSettings()},
 async download(){const b=await api('backup',undefined,{blob:true}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='home-twin-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)},
 async reset(){if(!confirm('Delete all Home Twin settings and your floor plan? This cannot be undone.'))return;await api('reset',{confirm:'reset'});for(const k of Object.keys(localStorage))if(k.startsWith('twin.')&&k!=='twin.pin')localStorage.removeItem(k);location.reload()},
};
setRoot.addEventListener('input',onEdit);setRoot.addEventListener('change',onEdit);
setRoot.addEventListener('toggle',e=>{if(e.target.dataset?.group)SET.openGroup=e.target.open?e.target.dataset.group:SET.openGroup===e.target.dataset.group?null:SET.openGroup},true);
setRoot.addEventListener('click',async e=>{const b=e.target.closest('[data-a],[data-tab]');if(!b||b.disabled)return;
 if(b.dataset.tab&&b.tagName==='BUTTON'){SET.tab=b.dataset.tab;return paintSettings()}if(!b.dataset.a)return;
 b.disabled=true;try{await(ACTIONS[b.dataset.a]||WIZARD[b.dataset.a])(b)}catch(err){toast(err.message)}finally{if(b.isConnected)b.disabled=false;if(!SET.wizard&&!setRoot.hidden&&SET.draft)syncSave()}});
setRoot.addEventListener('submit',async e=>{e.preventDefault();const err=$('c-err'),b=e.target.querySelector('[type=submit]');err.textContent='';b.disabled=true;b.textContent='Connecting…';
 try{await api('connection',{url:$('c-url').value.trim(),token:$('c-token').value.trim(),verify:$('c-verify').checked});SET.changed=true;SET.found=null;SET.view=await api('settings');
  if(SET.wizard){SET.wizard.step=1;await paintWizard()}else{paintSettings();toast('Connected')}}
 catch(x){err.textContent=x.message}finally{if(b.isConnected){b.disabled=false;b.textContent='Connect'}}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!setRoot.hidden&&$('plan-editor').hidden&&!SET.wizard&&!$('pin-bg').classList.contains('open')){e.stopPropagation();closeSettings()}});

/* ---------- first-run setup ---------- */
const STEPS=['Connect','Rooms','Options'];
async function openWizard(){try{await loadSettings()}catch(e){toast(e.message);return}
 SET.wizard={step:SET.view.connection.hasToken?1:0,areas:null,control:true,pin:'',metric:null};setRoot.hidden=false;setRoot.className='set wiz';await paintWizard()}
async function paintWizard(){const w=SET.wizard;let body='',foot='';
 if(w.step===0){body=`<h2>Connect Home Assistant</h2><p class="set-lead">Home Twin reads your rooms and devices from Home Assistant. Everything stays on your network.</p>${connectForm()}`;foot=btn('wdemo','Just look around the demo')+btn('importfile','I have a backup')}
 if(w.step===1){
  if(!w.areas){setRoot.innerHTML='<div class="set-box glass"><div class="set-body"><h2>Looking for your rooms…</h2></div></div>';
   try{const f=await discoverHome(true);w.metric=f.home.metric;w.areas=f.areas.map(a=>({...a,n:f.entities.filter(e=>e.area===a.name&&e.suggested).length}));for(const a of w.areas)a.on=a.n>0||w.areas.length<=12}catch(e){w.areas=[];w.error=e.message}}
  const f=SET.found;body=`<h2>Choose your rooms</h2>${w.areas.length?`<p class="set-lead">These are your areas in Home Assistant. Each one you keep becomes a room on the floor plan.</p><div class="set-list">${w.areas.map((a,i)=>`<label class="set-check"><input type="checkbox" data-w="area" data-i="${i}"${a.on?' checked':''}>${esc(a.name)} <small>${a.n} device${a.n===1?'':'s'}${a.floor?' · '+esc(f.floors.find(x=>x.id===a.floor)?.name||''):''}</small></label>`).join('')}</div>`:callout(esc(w.error||f?.warning||'Home Assistant has no areas yet. You can draw rooms by hand and add devices later.'),'warn')}`;
  foot=btn('wdemo','Set up later')+(w.areas.length?btn('wnext','Next','pri'):btn('wretry','Try again')+btn('wnext','Continue without rooms','pri'))}
 if(w.step===2){const p=SET.view.pin,app=SET.view.connection.mode==='app';body=`<h2>Last choices</h2>${row('Measurements','',`<select data-w="metric"><option value="0">Feet</option><option value="1"${w.metric?' selected':''}>Meters</option></select>`)}${row('Allow control','Turn devices on and off from the dashboard. You can change this at any time.',`<label class="set-switch"><input type="checkbox" data-w="control"${w.control?' checked':''}><i></i></label>`)}
  ${p.set?'':row('PIN'+(app?' (optional)':''),app?'Home Assistant already asks people to sign in.':'Recommended. Without it, anyone on your network can use the dashboard and change its settings.',`<input type="password" inputmode="numeric" maxlength="12" data-w="pin" value="${esc(w.pin)}" placeholder="4 to 12 digits" autocomplete="new-password" aria-label="PIN">`)}
  ${callout(w.areas.some(a=>a.on)?'Next you’ll see one box per room. Drag them into the shape of your home, then save. A rough layout is fine, and you can refine it later.':'Next you can draw your floor plan.')}`;foot=btn('wback','Back')+btn('wfinish','Create my floor plan','pri')}
 setRoot.innerHTML=`<div class="set-box glass"><header><ol class="wiz-steps">${STEPS.map((s,i)=>`<li class="${i===w.step?'on':i<w.step?'done':''}"${i===w.step?' aria-current="step"':''}>${s}</li>`).join('')}</ol></header><div class="set-body">${body}</div><footer>${foot}</footer></div><input type="file" id="set-file" hidden>`}
function wizardEdit(e){const d=e.target.dataset,w=SET.wizard;if(d.w==='area')w.areas[+d.i].on=e.target.checked;if(d.w==='metric')w.metric=e.target.value==='1';if(d.w==='control')w.control=e.target.checked;if(d.w==='pin')w.pin=e.target.value.trim()}
const WIZARD={
 wdemo(){setRoot.hidden=true;SET.wizard=null;try{sessionStorage.setItem('twin.later','1')}catch(e){}if(SET.changed)location.reload()},
 async wnext(){SET.wizard.step=2;await paintWizard()},async wback(){SET.wizard.step=1;await paintWizard()},async wretry(){SET.wizard.areas=null;SET.wizard.error='';await paintWizard()},
 async wfinish(){const w=SET.wizard;if(w.pin&&!/^\d{4,12}$/.test(w.pin))throw Error('Use 4 to 12 digits for the PIN.');
  const chosen=w.areas.filter(a=>a.on),f=SET.found;SET.draft.devices={};if(f)mergeAreas(chosen.map(a=>a.name));
  const settings={setupComplete:true,devices:SET.draft.devices,controls:{enabled:w.control,garage:false},general:{units:w.metric?'metric':'imperial'}};
  if(f){settings.metrics=f.metrics;settings.vacuums=f.vacuums}
  const plan=chosen.length?starterPlan(chosen,f.floors):{version:1,floors:[{id:'floor-1',name:'Main floor',z:0,height:8}],rooms:[],openings:[],items:[]};
  setRoot.hidden=true;METRIC=w.metric;
  openPlanEditor({plan,groups:Object.keys(SET.draft.devices),onCancel(){setRoot.hidden=false},async onSave(p){
   /* the vacuum floor and units need the plan, so save it first; the PIN goes last because it locks the rest */
   await api('plan',p);await api('settings',settings);if(w.pin){await api('pin',{pin:w.pin});LS.set('pin',w.pin)}
   try{for(const k of['mode','layer','cameras.v7','matterport.v74','vacuum.placements.v1'])localStorage.removeItem('twin.'+k)}catch(e){}location.reload()}})},
};
if(!defaultConfig.setupComplete){
 const b=document.createElement('button');b.id='setup-cta';b.className='btn pri';b.type='button';b.textContent='Set up my home';b.onclick=openWizard;document.body.append(b);
 let later=false;try{later=sessionStorage.getItem('twin.later')==='1'}catch(e){}
 if(!later&&hashOpts.demo!=='1')openWizard();
}
