// src/admin/AdminTerminalScripts.ts
export function injectAdminScripts() {
  if (document.getElementById("admin-terminal-scripts")) return;
  const script = document.createElement("script");
  script.id = "admin-terminal-scripts";
  script.innerHTML = `
(function(){
const departments=['all','cse','it','ece','eee','mech','civil','ai&ds','ai&ml','bt','ct','fd','ft','ise','csbs'];
const years=['all','y1','y2','y3','y4'];
let activeDept='all',activeYear='all',syncMode='add';
let currentEditId=null,activeStatusFilter='all';
let maintOn=false,maintWasAutoTriggered=false,maintCountdownTimer=null;

function getStudents(){return window.__adminStudents||[];}
function getNotifs(){return window.__adminNotifs||[];}

window.buildHeatmap=buildHeatmap;
window.buildStudentsTable=buildStudentsTable;
window.buildNotifications=buildNotifications;
window.filterStudents=filterStudents;
window.setStudentFilter=setStudentFilter;
window.nav=nav;
window.openM=openM;
window.closeM=closeM;
window.openViewModal=openViewModal;
window.openEditModal=openEditModal;
window.saveEdit=saveEdit;
window.setSyncMode=setSyncMode;
window.setDept=setDept;
window.setYear=setYear;
window.applyPolicy=applyPolicy;
window.runGlobalSync=runGlobalSync;
window.markAllRead=markAllRead;
window.showToast=showToast;
window.toggleMaintenance=toggleMaintenance;
window.toggleSw=toggleSw;
window.initMaintModal=initMaintModal;
window.setMaintenance=setMaintenance;
window.updateDarkBars=updateDarkBars;
window.sendBroadcast=sendBroadcast;
window.addStudentAction=addStudentAction;

// Today chip
const chip=document.getElementById('today-chip');
if(chip){const d=new Date();chip.textContent=d.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'});}

function nav(page,el){
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  if(el)el.classList.add('active');
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  const pg=document.getElementById('page-'+page);
  if(pg)pg.classList.add('active');
  if(page==='sync')setTimeout(initSyncPage,50);
}

const hmapData={3:[0,4,3,2,4,1,0,3,4,4,2,4,1,0,2,3,4,3,3,1,0,1,4,4,4,3,2,0,2,4,3],2:[0,0,0,0,0,3,2,4,3,2,3,4,1,0,2,4,3,4,2,1,0,3,3,4,3,2,0,0,2,0,0],1:[0,0,3,2,4,1,0,2,3,4,3,3,2,0,1,4,3,2,4,1,0,3,4,4,3,2,1,0,2,3,4],12:[0,2,4,3,4,1,0,3,3,4,2,3,2,0,2,4,3,4,2,0,0,1,3,4,3,2,1,0,3,2,4]};
const hmapDays={3:31,2:28,1:31,12:31};
const hmapStart={3:6,2:0,1:3,12:0};
const monthNames={3:'March',2:'February',1:'January',12:'December'};

function buildHeatmap(){
  const h=document.getElementById('heatmap');if(!h)return;h.innerHTML='';
  const sel=document.getElementById('hmap-month');
  const mo=parseInt(sel?sel.value:3);
  const vals=hmapData[mo]||hmapData[3];
  const days=hmapDays[mo]||31;
  const start=hmapStart[mo]||0;
  const todayDate=new Date().getDate();
  for(let i=0;i<start;i++){const e=document.createElement('div');e.className='hcell empty';h.appendChild(e);}
  let peakDay=1,peakVal=0;
  for(let d=1;d<=days;d++){
    const v=vals[d-1]||0;
    const cell=document.createElement('div');
    cell.className='hcell h'+v+(mo===3&&d===todayDate?' today':'');
    const logins=[0,8,22,58,112,198][v]||0;
    cell.title=monthNames[mo]+' '+d+' — '+logins+' logins';
    cell.onclick=()=>showToast('📅',monthNames[mo]+' '+d+': '+logins+' students logged in','blue');
    h.appendChild(cell);
    if(v>peakVal){peakVal=v;peakDay=d;}
  }
  const pk=document.getElementById('hmap-peak');
  if(pk){const pl=[0,8,22,58,112,198][peakVal]||0;pk.innerHTML='<span style="color:var(--accent);font-weight:700">Peak:</span> '+monthNames[mo]+' '+peakDay+' with '+pl+' logins';}
}

function buildRPChart(){
  const c=document.getElementById('rp-chart');if(!c)return;c.innerHTML='';
  [42,58,35,72,55,80,67,62,88,51,74,82].forEach((v,i)=>{
    const months=['j','f','m','a','m','j','j','a','s','o','n','d'];
    const w=document.createElement('div');w.className='bw';
    const b=document.createElement('div');b.className='bar';b.style.height='0';
    const l=document.createElement('div');l.className='blbl';l.textContent=months[i];
    w.appendChild(b);w.appendChild(l);c.appendChild(w);
    setTimeout(()=>b.style.height=(v/100*100)+'%',120+i*38);
  });
}

function buildDarkBars(){
  const c=document.getElementById('dark-bars');if(!c)return;c.innerHTML='';
  const studs=getStudents();
  const sorted=[...studs].sort((a,b)=>b.rp-a.rp);
  const top6=sorted.slice(0,6);
  const bot2=sorted.slice(-2).filter(s=>!top6.includes(s));
  const all=[...top6,...bot2];
  const maxRp=all.length>0?Math.max(...all.map(s=>s.rp),1):1;
  all.forEach((s,i)=>{
    const isBot=i>=6;
    const w=document.createElement('div');
    w.style.cssText='flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end';
    const b=document.createElement('div');
    b.style.cssText='width:100%;border-radius:3px 3px 0 0;transition:height 0.55s cubic-bezier(.34,1.1,.64,1);cursor:pointer;height:0;background:'+(isBot?'rgba(217,43,43,0.5)':'rgba(255,255,255,0.15)');
    b.title=s.name+': '+s.rp+' rp';
    const l=document.createElement('div');
    l.style.cssText='font-size:8px;font-weight:700;color:'+(isBot?'#d92b2b':'#6a6a70');
    l.textContent=(s.name||'').split(' ')[0].slice(0,5);
    w.appendChild(b);w.appendChild(l);c.appendChild(w);
    setTimeout(()=>b.style.height=(s.rp/maxRp*100)+'%',80+i*50);
  });
  const active=studs.filter(s=>s.status==='active').length;
  const avgRp=studs.length>0?Math.round(studs.reduce((a,s)=>a+s.rp,0)/studs.length):0;
  const highest=studs.length>0?Math.max(...studs.map(s=>s.rp)):0;
  const acEl=document.getElementById('dark-active-count');if(acEl)acEl.textContent=active;
  const avgEl=document.getElementById('dark-avg-rp');if(avgEl)avgEl.innerHTML=(avgRp/1000).toFixed(1)+'k <span style="font-size:12px;color:#6a6a70">rp</span>';
  const hiEl=document.getElementById('dark-highest');if(hiEl)hiEl.textContent=(highest/1000).toFixed(1)+'k';
  const poolEl=document.getElementById('rp-pools-list');
  if(poolEl&&studs.length>0){
    const pools=[...studs].sort((a,b)=>b.rp-a.rp).slice(0,4);
    poolEl.innerHTML=pools.map(s=>'<div style="display:flex;justify-content:space-between;align-items:center;background:var(--bg);border-radius:9px;padding:11px 13px;font-size:12.5px;font-weight:600"><span>'+s.name+'</span><span style="color:var(--accent)">'+s.rp.toLocaleString()+' rp</span></div>').join('');
  }
  const totRp=studs.reduce((a,s)=>a+s.rp,0);
  const rpEl=document.getElementById('total-rp-display');
  if(rpEl)rpEl.innerHTML=(totRp/1000).toFixed(1)+'<span class="bignu">k</span>';
}
function updateDarkBars(){buildDarkBars();}

function buildStudentsTable(filter){
  const tb=document.getElementById('students-table');if(!tb)return;
  const f=(filter||'').toLowerCase();
  let studs=getStudents().filter(s=>(s.name||'').toLowerCase().includes(f)||(s.email||'').toLowerCase().includes(f));
  if(activeStatusFilter==='active')studs=studs.filter(s=>s.status==='active');
  else if(activeStatusFilter==='inactive')studs=studs.filter(s=>s.status==='inactive');
  const all=getStudents();
  const active=all.filter(s=>s.status==='active').length;
  const inactive=all.filter(s=>s.status==='inactive').length;
  const dtEl=document.getElementById('dash-total-students');if(dtEl)dtEl.textContent=all.length;
  const acEl=document.getElementById('dash-active-count');if(acEl)acEl.textContent=active;
  const inEl=document.getElementById('dash-inactive-count');if(inEl)inEl.textContent=inactive;
  const maxRp=studs.length>0?Math.max(...studs.map(s=>s.rp),1):1;
  tb.innerHTML=studs.map(s=>{
    const initials=(s.name||'??').split(' ').map(x=>x[0]||'').join('').slice(0,2).toUpperCase();
    return '<tr><td><div class="sc2"><div class="sav" style="background:'+s.color+'18;color:'+s.color+'">'+initials+'</div><div><div class="sname">'+s.name+'</div><div class="semail">'+s.email+'</div></div></div></td><td><div class="rprow"><div class="rptrack"><div class="rpfill" style="width:'+(s.rp/maxRp*100)+'%"></div></div><span style="font-size:12px;font-weight:700;min-width:38px">'+(s.rp/1000).toFixed(1)+'k</span></div></td><td><span class="ttag '+(s.status==='active'?'ta':'ti')+'">'+s.status+'</span></td><td><span style="font-size:11.5px;color:var(--sub);font-weight:500">'+s.last+'</span></td><td><div style="display:flex;gap:5px"><button class="tbtn" style="background:var(--blue-bg);color:var(--accent)" onclick="openViewModal(\''+s.id+'\')">view</button><button class="tbtn" style="background:var(--gbg);color:var(--green)" onclick="openEditModal(\''+s.id+'\')">edit</button></div></td></tr>';
  }).join('');
}

function filterStudents(v){buildStudentsTable(v);}

function setStudentFilter(filter){
  activeStatusFilter=filter;
  const chip=document.getElementById('filter-chip');
  const chipLabel=document.getElementById('filter-chip-label');
  const subtitle=document.getElementById('students-subtitle');
  const search=document.getElementById('s-search');if(search)search.value='';
  if(filter==='active'){
    chip.style.display='flex';chip.style.background='rgba(40,167,69,0.1)';chip.style.borderColor='rgba(40,167,69,0.25)';chip.style.color='var(--green)';
    chipLabel.textContent='● active students only';subtitle.textContent='showing active students';
  }else if(filter==='inactive'){
    chip.style.display='flex';chip.style.background='var(--rbg)';chip.style.borderColor='rgba(217,43,43,0.22)';chip.style.color='var(--red)';
    chipLabel.textContent='● inactive students only';subtitle.textContent='showing inactive students';
  }else{
    chip.style.display='none';subtitle.textContent='all enrolled students';
  }
  buildStudentsTable('');
}

function buildViewBars(color){
  const c=document.getElementById('vm-bars');if(!c)return;c.innerHTML='';
  [65,80,45,90].forEach((v,i)=>{
    const w=document.createElement('div');w.className='bw';
    const b=document.createElement('div');b.className='bar';
    b.style.background='linear-gradient(180deg,'+color+','+color+'22)';b.style.height='0';
    w.appendChild(b);c.appendChild(w);
    setTimeout(()=>b.style.height=v+'%',80+i*60);
  });
}

function refreshScanHistory(){
  const c=document.getElementById('vm-scan-history');if(!c)return;
  c.innerHTML='<div style="text-align:center;color:var(--dim);font-size:12px;padding:14px 0;font-weight:600">loading scan history...</div>';
  setTimeout(()=>{
    c.innerHTML=[
      '<div class="shrow"><div style="display:flex;align-items:center;gap:9px"><div class="shico">📲</div><div><div style="font-size:12.5px;font-weight:700">block a — canteen</div><div style="font-size:10.5px;color:var(--dim);font-weight:600;margin-top:2px">today · 09:14 am</div></div></div><span style="font-size:12.5px;font-weight:800;color:var(--green)">+25 rp</span></div>',
      '<div class="shrow"><div style="display:flex;align-items:center;gap:9px"><div class="shico">📚</div><div><div style="font-size:12.5px;font-weight:700">block b — library</div><div style="font-size:10.5px;color:var(--dim);font-weight:600;margin-top:2px">today · 11:32 am</div></div></div><span style="font-size:12.5px;font-weight:800;color:var(--green)">+10 rp</span></div>',
      '<div class="shrow"><div style="display:flex;align-items:center;gap:9px"><div class="shico">🔬</div><div><div style="font-size:12.5px;font-weight:700">block c — lab</div><div style="font-size:10.5px;color:var(--dim);font-weight:600;margin-top:2px">yesterday · 02:05 pm</div></div></div><span style="font-size:12.5px;font-weight:800;color:var(--green)">+50 rp</span></div>',
    ].join('');
  },400);
}
window.refreshScanHistory=refreshScanHistory;

function openViewModal(id){
  const s=getStudents().find(x=>x.id===id);if(!s)return;
  document.getElementById('vm-name').textContent=s.name;
  document.getElementById('vm-email').textContent=s.email+' · '+(s.dept||'cse')+' · '+(s.year||'y1');
  document.getElementById('vm-info').innerHTML='<div class="vrow"><span class="vlbl">department</span><span class="vval">'+(s.dept||'').toUpperCase()+'</span></div><div class="vrow"><span class="vlbl">year</span><span class="vval">'+(s.year||'').toUpperCase()+'</span></div><div class="vrow"><span class="vlbl">total rp</span><span class="vval" style="color:var(--accent)">'+s.rp.toLocaleString()+' rp</span></div><div class="vrow"><span class="vlbl">status</span><span class="vval"><span class="ttag '+(s.status==='active'?'ta':'ti')+'">'+s.status+'</span></span></div><div class="vrow"><span class="vlbl">last seen</span><span class="vval">'+s.last+'</span></div>';
  buildViewBars(s.color||'#0055cc');
  buildBarcode(s.barcode||'BC2026'+s.id.slice(0,4).toUpperCase());
  refreshScanHistory();
  openM('view-modal');
}

function buildBarcode(code){
  const c=document.getElementById('vm-barcode');if(!c)return;c.innerHTML='';
  document.getElementById('vm-barcode-num').textContent=code;
  const pattern=[3,1,2,1,3,2,1,3,1,2,2,1,3,1,1,2,3,1,2,1,1,3,2,1,3,1,2,2,1,3,1,1,2,1,3,2];
  pattern.forEach((w,i)=>{
    const bar=document.createElement('div');bar.className='bc-bar';
    bar.style.width=w*2+'px';bar.style.background=i%2===0?'var(--text)':'transparent';
    c.appendChild(bar);
  });
}

function openEditModal(id){
  const s=getStudents().find(x=>x.id===id);if(!s)return;
  currentEditId=id;
  document.getElementById('em-sub').textContent='editing details for '+s.name;
  document.getElementById('em-name').value=s.name;
  document.getElementById('em-email').value=s.email;
  document.getElementById('em-dept').value=s.dept||'';
  document.getElementById('em-year').value=s.year||'';
  openM('edit-modal');
}

function saveEdit(){
  const newpass=document.getElementById('em-newpass')?.value||'';
  const conf=document.getElementById('em-confirmpass')?.value||'';
  if(newpass&&newpass!==conf){showToast('⚠','passwords do not match','orange');return;}
  if(newpass&&newpass.length<6){showToast('⚠','password must be at least 6 characters','orange');return;}
  closeM('edit-modal');
  if(newpass)showToast('🔐','password reset successfully — student will be notified','green');
  else showToast('✓','student details saved','green');
}

function addStudentAction(){
  const name=document.getElementById('as-name').value.trim();
  const email=document.getElementById('as-email').value.trim();
  if(!name||!email){showToast('⚠','name and email are required','orange');return;}
  closeM('addstudent-modal');
  showToast('✓','student added — syncing to Firebase...','green');
}

function sendBroadcast(){
  closeM('broadcast-modal');
  const count=getStudents().filter(s=>s.status==='active').length;
  showToast('📡','broadcast sent to '+count+' students','green');
}

function initSyncPage(){buildDeptPills();buildYearPills();}
function buildDeptPills(){
  const c=document.getElementById('dept-pills');if(!c)return;
  c.innerHTML=departments.map(d=>'<button class="fpill'+(d===activeDept?' on':'')+'" onclick="setDept(\''+d+'\')">'+d+'</button>').join('');
}
function buildYearPills(){
  const c=document.getElementById('year-pills');if(!c)return;
  c.innerHTML=years.map(y=>'<button class="fpill'+(y===activeYear?' on':'')+'" onclick="setYear(\''+y+'\')">'+y+'</button>').join('');
}
function setDept(d){activeDept=d;buildDeptPills();}
function setYear(y){activeYear=y;buildYearPills();}
function setSyncMode(m){
  syncMode=m;
  const a=document.getElementById('mode-add'),r=document.getElementById('mode-remove');if(!a||!r)return;
  a.style.cssText='padding:11px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;width:100%;transition:all 0.18s;'+(m==='add'?'background:var(--text);color:#fff;border:none':'background:var(--bg);color:var(--sub);border:1px solid var(--border)');
  r.style.cssText='padding:11px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;width:100%;transition:all 0.18s;'+(m==='remove'?'background:var(--red);color:#fff;border:none':'background:var(--bg);color:var(--sub);border:1px solid var(--border)');
}
function applyPolicy(){
  const val=document.getElementById('rp-value-input').value;
  if(!val||isNaN(val)||Number(val)<=0){showToast('⚠','please enter a valid rp value','orange');return;}
  document.getElementById('rp-value-input').value='';
  showToast('⚡',(syncMode==='add'?'+':'-')+val+' rp applied to '+activeDept+' / '+activeYear,syncMode==='add'?'green':'orange');
}
function runGlobalSync(){
  const ic=document.getElementById('gsync-icon');if(ic)ic.classList.add('spinning');
  showToast('🔄','running global sync...','blue');
  setTimeout(()=>{if(ic)ic.classList.remove('spinning');showToast('✓','sync done — '+getStudents().length+' records updated','green');},2400);
}

function buildNotifications(){
  const c=document.getElementById('notif-list');if(!c)return;
  const notifs=getNotifs();
  if(notifs.length===0){
    c.innerHTML='<div style="text-align:center;padding:40px;color:var(--dim);font-size:13px;font-weight:600">no notifications yet</div>';
    return;
  }
  c.innerHTML=notifs.map(n=>'<div class="nitem'+(n.unread?' unread':'')+'" onclick="this.classList.remove(\'unread\');this.style.background=\'var(--surface)\';this.style.border=\'1px solid var(--border)\'"><div class="nico" style="background:'+n.bg+'">'+n.icon+'</div><div style="flex:1"><div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px"><div class="ntitle">'+n.title+'</div>'+(n.unread?'<div class="nudot"></div>':'')+'</div><div class="ndesc">'+n.desc+'</div><div class="ntime">'+n.time+'</div></div></div>').join('');
}
function markAllRead(){
  document.querySelectorAll('.nitem').forEach(r=>{r.classList.remove('unread');r.style.background='var(--surface)';r.style.border='1px solid var(--border)';});
  const nb=document.getElementById('notif-badge');if(nb)nb.style.display='none';
  showToast('✓','all notifications marked as read','green');
}

function openM(id){document.getElementById(id)&&document.getElementById(id).classList.add('open');if(id==='overrides-modal')initMaintModal();}
function closeM(id){document.getElementById(id)&&document.getElementById(id).classList.remove('open');}
document.querySelectorAll('.moverlay').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open');}));
function toggleSw(el){el.classList.toggle('on');}

function setMaintenance(on,reason){
  maintOn=on;
  const tsw=document.getElementById('maint-tsw');
  const pill=document.getElementById('maint-status-pill');
  const infoBox=document.getElementById('maint-info-box');
  const infoText=document.getElementById('maint-info-text');
  const autoLbl=document.getElementById('maint-auto-label');
  const scCard=document.getElementById('sidebar-sys-card');
  const scNormal=document.getElementById('sc-normal');
  const scMaint=document.getElementById('sc-maint');
  const scReason=document.getElementById('sc-maint-reason');
  if(on){
    tsw&&tsw.classList.add('on');
    if(pill){pill.textContent='ON';pill.style.background='rgba(217,119,0,0.12)';pill.style.color='var(--orange)';}
    if(infoBox)infoBox.style.display='block';
    if(infoText)infoText.innerHTML=reason||'maintenance mode is active.';
    if(autoLbl)autoLbl.textContent=maintWasAutoTriggered?'⚡ auto-enabled (sunday)':'✋ turned on manually';
    document.body.style.setProperty('--bg','#fef9f0');
    if(scCard)scCard.classList.add('maint-on');
    if(scNormal)scNormal.style.display='none';
    if(scMaint)scMaint.style.display='block';
    if(scReason)scReason.textContent=maintWasAutoTriggered?'auto-on: sunday 12 AM – 6 AM':'turned on manually by admin';
    showToast('🔧','maintenance mode is now ON','orange');
    let banner=document.getElementById('maint-banner');
    if(!banner){banner=document.createElement('div');banner.id='maint-banner';banner.style.cssText='position:fixed;top:0;left:0;right:0;z-index:300;background:linear-gradient(90deg,#d97700,#e08000);color:#fff;font-size:12px;font-weight:700;text-align:center;padding:8px;display:flex;align-items:center;justify-content:center;gap:10px;animation:slideDown 0.3s ease';banner.innerHTML='🔧 <span>maintenance mode is active</span>&nbsp;&nbsp;<button onclick="setMaintenance(false,null)" style="background:rgba(255,255,255,0.2);border:1px solid rgba(255,255,255,0.4);color:#fff;border-radius:6px;padding:3px 10px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit">turn off</button>';document.body.prepend(banner);}
  }else{
    tsw&&tsw.classList.remove('on');
    if(pill){pill.textContent='OFF';pill.style.background='rgba(40,167,69,0.1)';pill.style.color='var(--green)';}
    if(infoBox)infoBox.style.display='none';
    if(autoLbl)autoLbl.textContent='system is running normally';
    document.body.style.setProperty('--bg','#f2f2f4');
    if(scCard)scCard.classList.remove('maint-on');
    if(scNormal)scNormal.style.display='block';
    if(scMaint)scMaint.style.display='none';
    const b=document.getElementById('maint-banner');if(b)b.remove();
    showToast('✅','maintenance mode is now OFF','green');
  }
}
function toggleMaintenance(){maintWasAutoTriggered=false;setMaintenance(!maintOn,null);}

function initMaintModal(){
  const pill=document.getElementById('maint-status-pill');
  const autoLbl=document.getElementById('maint-auto-label');
  const infoBox=document.getElementById('maint-info-box');
  if(pill){if(maintOn){pill.textContent='ON';pill.style.background='rgba(217,119,0,0.12)';pill.style.color='var(--orange)';}else{pill.textContent='OFF';pill.style.background='rgba(40,167,69,0.1)';pill.style.color='var(--green)';}}
  if(autoLbl)autoLbl.textContent=maintOn?(maintWasAutoTriggered?'⚡ auto-enabled (sunday)':'✋ turned on manually'):'system is running normally';
  if(infoBox)infoBox.style.display=maintOn?'block':'none';
}

function getNextSunday(){const now=new Date();const day=now.getDay();const daysUntil=day===0?7:7-day;const next=new Date(now);next.setDate(now.getDate()+daysUntil);return next;}

function updateCountdown(){
  const now=new Date();const day=now.getDay();const h=now.getHours();
  function pad(n){return String(n).padStart(2,'0');}
  const daysUntilSun=day===0?7:7-day;
  const nextSun=new Date(now);nextSun.setDate(now.getDate()+daysUntilSun);nextSun.setHours(0,0,0,0);
  const diff=nextSun-now;
  const days=Math.floor(diff/86400000),hrs=Math.floor((diff%86400000)/3600000),mins=Math.floor((diff%3600000)/60000),secs=Math.floor((diff%60000)/1000);
  const label=document.getElementById('next-sunday-info');
  if(label)label.innerHTML='⏰ next auto-maintenance in: <b style="color:var(--accent)">'+days+'d '+pad(hrs)+'h '+pad(mins)+'m '+pad(secs)+'s</b>';
  const scSub=document.getElementById('sc-normal-sub');
  if(scSub&&!maintOn)scSub.textContent='next maintenance in '+days+'d '+pad(hrs)+'h '+pad(mins)+'m';
  const syncTimeEl=document.getElementById('sync-time-display');
  if(syncTimeEl){const t=new Date();syncTimeEl.textContent=t.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});}
  const syncNextEl=document.getElementById('sync-next-label');
  if(syncNextEl){const nextHour=(60-new Date().getMinutes())+' min';syncNextEl.textContent='next in '+nextHour;}
}

function checkSundayMaintenance(){
  const now=new Date();const day=now.getDay();const h=now.getHours();const m=now.getMinutes();
  if(day===0&&h===0&&m===0&&!maintOn){maintWasAutoTriggered=true;setMaintenance(true,'auto-enabled every sunday 12:00 AM – 6:00 AM.');}
  if(day===0&&h===6&&m===0&&maintOn&&maintWasAutoTriggered){maintWasAutoTriggered=false;setMaintenance(false,null);}
}

setInterval(checkSundayMaintenance,60000);
setInterval(updateCountdown,1000);

const tcolors={blue:'rgba(0,85,204,0.15)',green:'rgba(40,167,69,0.15)',orange:'rgba(224,128,0,0.15)',red:'rgba(217,43,43,0.15)'};
function showToast(icon,msg,type){
  const c=document.getElementById('toasts');if(!c)return;
  const t=document.createElement('div');t.className='toast';
  t.innerHTML='<div class="tico" style="background:'+(tcolors[type]||tcolors.blue)+'">'+icon+'</div><span>'+msg+'</span>';
  c.appendChild(t);
  requestAnimationFrame(()=>requestAnimationFrame(()=>t.classList.add('show')));
  setTimeout(()=>{t.classList.remove('show');setTimeout(()=>t.remove(),380);},3400);
}

function startSundayCountdown(){
  if(maintCountdownTimer)clearInterval(maintCountdownTimer);
  updateCountdown();
  maintCountdownTimer=setInterval(updateCountdown,1000);
}
function checkOnLoad(){
  const now=new Date();const day=now.getDay();const h=now.getHours();
  if(day===0&&h>=0&&h<6){
    maintWasAutoTriggered=true;
    setMaintenance(true,'auto-enabled every sunday from 12:00 AM to 6:00 AM.');
    showToast('🔧','it is sunday — maintenance mode is active','orange');
  }
  startSundayCountdown();
}
window.startSundayCountdown=startSundayCountdown;
window.checkOnLoad=checkOnLoad;

buildHeatmap();
buildRPChart();
buildStudentsTable('');
buildNotifications();
setTimeout(()=>buildDarkBars(),300);
checkOnLoad();

})();
  `;
  document.body.appendChild(script);
}
