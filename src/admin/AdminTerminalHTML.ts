// src/admin/AdminTerminalHTML.ts
export function getAdminHTML(): string {
  return `
<nav class="sidebar">
  <div class="logo">
    <div class="logo-sq">b</div>
    <span class="logo-name">bingo</span>
  </div>
  <div class="nav-sec">main</div>
  <div class="nav-item active" onclick="nav('dashboard',this)">
    <svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
    dashboard
  </div>
  <div class="nav-item" onclick="nav('students',this)">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>
    students
  </div>
  <div class="nav-sec" style="margin-top:6px">system</div>
  <div class="nav-item" onclick="nav('sync',this)">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
    rp sync
    <span class="nbadge" id="sync-badge">0</span>
  </div>
  <div class="nav-item" onclick="nav('notifications',this)">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"/></svg>
    notifications
    <span class="nbadge" id="notif-badge" style="background:var(--orange)">0</span>
  </div>
  <div class="sidebar-bot">
    <div class="sys-card" id="sidebar-sys-card">
      <div id="sc-normal">
        <div class="sc-title"><span class="ldot"></span> system active</div>
        <div class="sc-sub" id="sc-normal-sub">calculating next maintenance...</div>
        <button class="btn-rf" onclick="openM('overrides-modal');refreshMaintenanceUi()">maintenance settings</button>
      </div>
      <div id="sc-maint" style="display:none">
        <div style="font-size:12px;font-weight:800;color:#92400e;margin-bottom:3px;display:flex;align-items:center;gap:5px">
          <span style="animation:lp 1s infinite;display:inline-block;width:7px;height:7px;border-radius:50%;background:#d97700"></span>
          maintenance on
        </div>
        <div id="sc-maint-reason" style="font-size:10.5px;color:#78350f;line-height:1.5;margin-bottom:10px"></div>
        <button id="sidebar-maint-off-btn" onclick="disableMaintenanceNow()" style="width:100%;background:#92400e;color:#fff;border:none;border-radius:8px;padding:7.5px;font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit">turn off now</button>
      </div>
    </div>
    <button onclick="window.__adminSignOut&&window.__adminSignOut()" style="margin-top:10px;width:100%;background:transparent;border:1px solid var(--border);border-radius:9px;padding:8px;font-size:12px;font-weight:700;cursor:pointer;color:var(--sub);font-family:inherit;transition:all 0.18s" onmouseenter="this.style.background='var(--rbg)';this.style.color='var(--red)'" onmouseleave="this.style.background='transparent';this.style.color='var(--sub)'">sign out</button>
  </div>
</nav>

<main class="main">

<div class="page active" id="page-dashboard">
  <div class="topbar">
    <div class="ucap"><div class="uav">a</div><span class="uname">administrator</span></div>
    <div class="tbr">
      <div class="spill"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="color:var(--dim)"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg><input placeholder="search..."></div>
      <button class="reload-btn" data-admin-reload data-label-target=".reload-label" onclick="manualReload()"><span>↻</span><span class="reload-label">reload</span></button>
      <div class="ibtn" onclick="nav('notifications',document.querySelectorAll('.nav-item')[3])"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"/></svg></div>
    </div>
  </div>
  <div id="reload-status" class="reload-status"></div>
  <div class="ph">
    <div class="ph-row"><h1>overview</h1><span class="dchip" id="today-chip"></span></div>
    <p>take control of the bingo system today.</p>
  </div>
  <div class="sec">
    <div class="g g3">
      <div class="card">
        <div class="chead"><span class="clbl">global rp pools</span><span class="cmenu" onclick="openM('rp-modal')">···</span></div>
        <div class="bign" id="total-rp-display">0<span class="bignu">k</span></div>
        <div class="delta dup" style="margin-bottom:14px">live from saved scan records</div>
        <div class="barsrow" id="rp-chart"></div>
      </div>
      <div class="card" style="padding:18px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <span class="clbl" style="margin-bottom:0">login activity</span>
          <select id="hmap-month" onchange="buildHeatmap()" style="background:var(--bg);border:1px solid var(--border);border-radius:7px;padding:3px 8px;font-size:10.5px;font-weight:700;color:var(--sub);outline:none;font-family:inherit;cursor:pointer">
            <option value="">loading...</option>
          </select>
        </div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;margin-bottom:3px">
          <div style="font-size:8px;font-weight:700;color:var(--dim);text-align:center">M</div><div style="font-size:8px;font-weight:700;color:var(--dim);text-align:center">T</div><div style="font-size:8px;font-weight:700;color:var(--dim);text-align:center">W</div><div style="font-size:8px;font-weight:700;color:var(--dim);text-align:center">T</div><div style="font-size:8px;font-weight:700;color:var(--dim);text-align:center">F</div><div style="font-size:8px;font-weight:700;color:var(--dim);text-align:center">S</div><div style="font-size:8px;font-weight:700;color:var(--dim);text-align:center">S</div>
        </div>
        <div class="hmap" id="heatmap"></div>
        <div class="hleg" style="margin-top:8px"><span>less</span><div class="hlcells"><div class="hlc h0"></div><div class="hlc h1"></div><div class="hlc h2"></div><div class="hlc h3"></div><div class="hlc h4"></div></div><span>more</span></div>
        <div id="hmap-peak" style="margin-top:7px;font-size:10.5px;color:var(--sub);font-weight:600"></div>
      </div>
      <div class="card">
        <div class="chead"><span class="clbl" style="display:flex;align-items:center;gap:5px"><span class="pdot" style="color:var(--green)"></span>active alerts</span></div>
        <div id="alert-list"></div>
      </div>
    </div>
    <div class="g g3">
      <div class="card">
        <div class="chead"><span class="clbl">total students</span></div>
        <div class="bign" id="dash-total-students" style="cursor:pointer" onclick="nav('students',document.querySelectorAll('.nav-item')[1])">0</div>
        <div class="delta dup" style="margin-bottom:14px">live from student profiles</div>
        <div style="display:flex;gap:8px">
          <div onclick="nav('students',document.querySelectorAll('.nav-item')[1]);setTimeout(()=>setStudentFilter('active'),80)" style="flex:1;background:var(--gbg);border-radius:9px;padding:9px;text-align:center;cursor:pointer;transition:all 0.18s" onmouseenter="this.style.transform='scale(1.03)'" onmouseleave="this.style.transform=''">
            <div id="dash-active-count" style="font-size:18px;font-weight:800;color:var(--green)">0</div>
            <div style="font-size:10px;color:var(--sub);font-weight:600;margin-top:2px">active</div>
          </div>
          <div onclick="nav('students',document.querySelectorAll('.nav-item')[1]);setTimeout(()=>setStudentFilter('inactive'),80)" style="flex:1;background:var(--rbg);border-radius:9px;padding:9px;text-align:center;cursor:pointer;transition:all 0.18s" onmouseenter="this.style.transform='scale(1.03)'" onmouseleave="this.style.transform=''">
            <div id="dash-inactive-count" style="font-size:18px;font-weight:800;color:var(--red)">0</div>
            <div style="font-size:10px;color:var(--sub);font-weight:600;margin-top:2px">inactive</div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="chead"><span class="clbl">last rp sync</span></div>
        <div class="synct" id="sync-time-display">--:--</div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px;margin-bottom:14px">
          <span style="font-size:11px;color:var(--sub);font-weight:600" id="sync-next-label">calculating...</span>
          <span class="pill pg"><span class="pdot"></span>active</span>
        </div>
        <button class="btnp" style="width:100%;font-size:11.5px" onclick="nav('sync',document.querySelectorAll('.nav-item')[2])">go to rp sync →</button>
      </div>
      <div class="card">
        <div class="chead"><span class="clbl">quick actions</span></div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <button class="gsbtn" onclick="openM('broadcast-modal')" style="justify-content:flex-start;gap:9px;padding:10px 12px;border-radius:9px"><span>📡</span>send broadcast</button>
          <button class="gsbtn" onclick="openM('export-modal')" style="justify-content:flex-start;gap:9px;padding:10px 12px;border-radius:9px"><span>↑</span>export data</button>
          <button class="gsbtn" onclick="openM('overrides-modal')" style="justify-content:flex-start;gap:9px;padding:10px 12px;border-radius:9px"><span>⚙️</span>system settings</button>
        </div>
      </div>
    </div>
    <div class="darkcard">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
        <span class="dclbl">rp chart — top 6 &amp; bottom 2</span>
        <select id="dc-period" onchange="updateDarkBars()" style="background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.1);color:#c0c0c4;border-radius:8px;padding:4px 9px;font-size:11px;font-weight:600;cursor:pointer;outline:none;font-family:inherit">
          <option value="monthly">monthly</option><option value="weekly">weekly</option><option value="daily">daily</option>
        </select>
      </div>
      <div style="display:flex;gap:16px;margin-bottom:16px;flex-wrap:wrap">
        <div><div class="dcn" style="color:#34d877" id="dark-active-count">0</div><div class="dcl">active students</div></div>
        <div><div class="dcn" id="dark-avg-rp">0 <span style="font-size:12px;color:#6a6a70">rp</span></div><div class="dcl">avg rp per student</div></div>
        <div><div class="dcn" style="color:#5ac8fa" id="dark-highest">0</div><div class="dcl">highest pool</div></div>
        <div><div class="dcn" style="color:#30d158">live</div><div class="dcl">firebase data</div></div>
      </div>
      <div id="dark-bars" style="display:flex;align-items:flex-end;gap:10px;height:70px"></div>
      <div style="display:flex;justify-content:space-between;margin-top:6px">
        <span style="font-size:9px;color:#4a4a4f;font-weight:600">↑ highest rp</span>
        <span style="font-size:9px;color:#d92b2b;font-weight:600">↓ lowest rp</span>
      </div>
    </div>
  </div>
</div>

<div class="page" id="page-students">
  <div class="topbar">
    <div>
      <h1 style="font-size:22px;font-weight:800;letter-spacing:-0.4px">students</h1>
      <p style="font-size:11.5px;color:var(--sub);margin-top:2px" id="students-subtitle">all enrolled students</p>
    </div>
    <div style="display:flex;gap:7px;align-items:center">
      <div id="filter-chip" style="display:none;align-items:center;gap:6px;border-radius:20px;padding:5px 12px;font-size:11.5px;font-weight:700">
        <span id="filter-chip-label"></span>
        <span onclick="setStudentFilter('all')" style="cursor:pointer;font-size:15px;line-height:1;color:var(--dim);margin-left:2px">×</span>
      </div>
      <div class="spill"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="color:var(--dim)"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg><input placeholder="search students..." id="s-search" oninput="filterStudents(this.value)"></div>
      <button class="reload-btn" data-admin-reload data-label-target=".reload-label" onclick="manualReload()"><span>↻</span><span class="reload-label">reload</span></button>
      <button class="btnp btn-disabled" type="button" title="Student creation is disabled in client-only mode">+ add student unavailable</button>
    </div>
  </div>
  <div class="card" style="padding:0;overflow:hidden">
    <div class="table-shell">
      <table><thead><tr><th>student</th><th>rp score</th><th>presence</th><th>account</th><th>last active</th><th>actions</th></tr></thead>
      <tbody id="students-table"></tbody></table>
    </div>
  </div>
</div>

<div class="page" id="page-sync" style="padding:0;display:flex;flex-direction:column;height:100%;position:absolute;inset:0">
  <div style="padding:18px 26px 0;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;background:var(--bg)">
    <div class="ucap"><div class="uav">a</div><span class="uname">administrator</span></div>
  </div>
  <div class="sync-inner">
    <h1 style="font-size:24px;font-weight:800;letter-spacing:-0.5px;margin-bottom:2px">bulk wallet sync</h1>
    <p style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:var(--dim);margin-bottom:22px">campus policy node</p>
    <div class="card" style="margin-bottom:14px">
      <div style="margin-bottom:20px">
        <div class="clbl" style="margin-bottom:9px">mode</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <button id="mode-add" class="modebtn" onclick="setSyncMode('add')" style="background:var(--text);color:#fff;border:none">+ add</button>
          <button id="mode-remove" class="modebtn" onclick="setSyncMode('remove')" style="background:var(--bg);color:var(--sub);border:1px solid var(--border)">— remove</button>
        </div>
      </div>
      <div style="margin-bottom:20px">
        <div class="clbl" style="margin-bottom:9px">department</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px" id="dept-pills"></div>
      </div>
      <div style="margin-bottom:20px">
        <div class="clbl" style="margin-bottom:9px">year</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px" id="year-pills"></div>
      </div>
      <div style="margin-bottom:20px">
        <div class="clbl" style="margin-bottom:9px">rp value</div>
        <input id="rp-value-input" type="number" min="1" class="rpfield" placeholder="e.g. 100">
      </div>
      <button id="apply-policy-btn" type="button" class="applybtn" onclick="applyPolicy()">⚡ apply policy</button>
    </div>
  </div>
  <div class="gsfoot">
    <button type="button" class="gsbtn btn-disabled" title="Global RP sync is disabled in client-only mode"><span id="gsync-icon">🔄</span> run RP sync unavailable</button>
  </div>
</div>

<div class="page" id="page-notifications">
  <div class="topbar">
    <div><h1 style="font-size:22px;font-weight:800;letter-spacing:-0.4px">notifications</h1><p style="font-size:11.5px;color:var(--sub);margin-top:2px">your system alerts and updates</p></div>
    <button class="btno" style="font-size:11.5px" onclick="markAllRead()">mark all read</button>
  </div>
  <div id="notif-list"></div>
</div>

</main>

<div class="moverlay" id="broadcast-modal">
  <div class="modal">
    <h3>📡 broadcast message</h3>
    <p class="msub">send a message to all active students right now.</p>
    <textarea class="minput" style="min-height:80px;resize:none;display:block" placeholder="type your message here..."></textarea>
    <div class="macts"><button class="btno" onclick="closeM('broadcast-modal')">cancel</button><button class="btnp" onclick="sendBroadcast()">send now</button></div>
  </div>
</div>

<div class="moverlay" id="export-modal">
  <div class="modal">
    <h3>↑ export data</h3>
    <p class="msub">download a clean report file for excel, csv, or developer backup export.</p>
    <label class="mradiorow"><input id="export-json" type="radio" name="fmt" checked style="accent-color:var(--accent)"> json — full export</label>
    <label class="mradiorow"><input id="export-csv" type="radio" name="fmt" style="accent-color:var(--accent)"> csv — scan ledger export</label>
    <div class="macts"><button class="btno" onclick="closeM('export-modal')">cancel</button><button class="btnp" onclick="exportData()">export</button></div>
  </div>
</div>

<div class="moverlay" id="rp-modal">
  <div class="modal">
    <h3>⚡ rp pools</h3>
    <p class="msub">view and manage rp across all active student pools.</p>
    <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:6px" id="rp-pools-list"></div>
    <div class="macts"><button class="btno" onclick="closeM('rp-modal')">close</button><button class="btnp" onclick="closeM('rp-modal');nav('sync',document.querySelectorAll('.nav-item')[2])">open RP sync</button></div>
  </div>
</div>

<div class="moverlay" id="overrides-modal">
  <div class="modal" style="width:460px">
    <h3>⚙️ system settings</h3>
    <p class="msub">manage manual maintenance, the scheduled window, and saved system controls.</p>
    <div id="maint-box" style="border-radius:12px;border:1.5px solid var(--border);overflow:hidden;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:13px 15px;background:var(--bg)">
        <div>
          <div style="font-size:13px;font-weight:700;display:flex;align-items:center;gap:7px">🔧 maintenance mode <span id="maint-status-pill" class="pill" style="font-size:9.5px;padding:2px 8px"></span></div>
          <div id="maint-auto-label" style="font-size:11px;color:var(--dim);margin-top:3px;font-weight:600"></div>
        </div>
        <div id="maint-tsw" class="tsw" onclick="toggleMaintenance()"><div class="tsw-dot"></div></div>
      </div>
      <div id="maint-info-box" style="display:none;padding:12px 15px;background:rgba(217,119,0,0.06);border-top:1px solid rgba(217,119,0,0.15)">
        <div style="font-size:11.5px;font-weight:700;color:var(--orange);margin-bottom:4px">active right now</div>
        <div id="maint-info-text" style="font-size:11px;color:var(--sub);line-height:1.6"></div>
      </div>
    </div>
    <div style="background:rgba(0,85,204,0.05);border:1px solid rgba(0,85,204,0.12);border-radius:10px;padding:12px 14px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px">
        <div>
          <div style="font-size:11.5px;font-weight:700;color:var(--accent);margin-bottom:3px">scheduled maintenance window</div>
          <div style="font-size:10.5px;color:var(--dim);line-height:1.5">when enabled, students are blocked only during the saved start and end time</div>
        </div>
        <div id="maint-auto-toggle" class="tsw" onclick="toggleScheduleMaintenance()"><div class="tsw-dot"></div></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px"><input class="minput" id="maint-date" type="date" style="margin-bottom:0"><input class="minput" id="maint-message" type="text" placeholder="maintenance message" style="margin-bottom:0"><input class="minput" id="maint-start" type="time" style="margin-bottom:0"><input class="minput" id="maint-end" type="time" style="margin-bottom:0"></div><div id="maint-schedule-summary" style="font-size:11px;color:var(--sub);line-height:1.7">No maintenance window scheduled yet.</div>
      <div id="next-window-info" style="font-size:11px;font-weight:700;color:var(--accent);margin-top:7px"></div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;background:var(--bg);border-radius:9px;padding:12px 14px;margin-bottom:6px">
      <div><div style="font-size:12.5px;font-weight:600">RP freeze</div><div style="font-size:10.5px;color:var(--dim);margin-top:2px">pause automatic RP earning during maintenance if needed</div></div>
      <div id="rp-freeze-toggle" class="tsw" onclick="toggleRpFreeze()"><div class="tsw-dot"></div></div>
    </div>
    <div class="mdivider"></div>
    <div class="msect">student access hours</div>
    <div style="background:rgba(0,0,0,0.03);border:1px solid var(--border);border-radius:12px;padding:13px 14px">
      <div style="font-size:12.5px;font-weight:700;color:var(--text);margin-bottom:4px">fixed student schedule</div>
      <div style="font-size:11px;color:var(--sub);line-height:1.7">
        students can use the app only from 08:40 AM to 04:30 PM, Monday to Saturday.
        Sunday is fully closed.
      </div>
      <div style="font-size:11px;color:var(--accent);font-weight:700;margin-top:8px">
        this runs automatically in addition to the specific maintenance window above.
      </div>
    </div>
    <div class="macts"><button class="btno" onclick="closeM('overrides-modal')">close</button><button class="btnp" onclick="saveSystemSettings()">save</button></div>
  </div>
</div>

<div class="moverlay" id="addstudent-modal">
  <div class="modal">
    <h3>+ add student</h3>
    <p class="msub">fill in the details to enroll a new student into the bingo system and create their login.</p>
    <input class="minput" id="as-name" placeholder="full name" type="text">
    <input class="minput" id="as-email" placeholder="email address" type="email">
    <input class="minput" id="as-rollno" placeholder="roll number / student code (optional)" type="text">
    <div style="display:flex;gap:8px">
      <select class="minput" id="as-dept" style="cursor:pointer">
        <option value="" disabled selected>department</option>
        <option value="CSE">CSE</option>
        <option value="IT">IT</option>
        <option value="ECE">ECE</option>
        <option value="EEE">EEE</option>
        <option value="MECH">MECH</option>
        <option value="CIVIL">CIVIL</option>
        <option value="AI&DS">AI&DS</option>
        <option value="AI&ML">AI&ML</option>
        <option value="BT">BT</option>
        <option value="CT">CT</option>
        <option value="FD">FD</option>
        <option value="FT">FT</option>
        <option value="ISE">ISE</option>
        <option value="CSBS">CSBS</option>
        <option value="CSD">CSD</option>
        <option value="EIE">EIE</option>
        <option value="BM">BM</option>
        <option value="AG">AG</option>
      </select>
      <select class="minput" id="as-year" style="cursor:pointer">
        <option value="" disabled selected>year</option>
        <option value="1">Year 1</option>
        <option value="2">Year 2</option>
        <option value="3">Year 3</option>
        <option value="4">Year 4</option>
      </select>
    </div>
    <input class="minput" id="as-password" placeholder="temporary password (min 6 chars)" type="password">
    <input class="minput" id="as-rp" placeholder="starting rp (e.g. 500)" type="number">
    <div class="macts"><button class="btno" onclick="closeM('addstudent-modal')">cancel</button><button class="btnp" onclick="addStudentAction()">add student</button></div>
  </div>
</div>

<div class="moverlay" id="view-modal">
  <div class="modal" style="width:480px;max-height:88vh;overflow-y:auto">
    <h3 id="vm-name">student details</h3>
    <p class="msub" id="vm-email">loading...</p>
    <div class="clbl" style="margin-bottom:8px">filter by date</div>
    <div class="dfilter">
      <select class="dsel" id="vm-year" onchange="refreshScanHistory()"><option value="2026">2026</option><option value="2025">2025</option><option value="2024">2024</option></select>
      <select class="dsel" id="vm-month" onchange="refreshScanHistory()"><option value="03">march</option><option value="02">february</option><option value="01">january</option><option value="12">december</option><option value="11">november</option><option value="10">october</option></select>
      <select class="dsel" id="vm-day" onchange="refreshScanHistory()"><option value="all">all days</option><option value="1">1</option><option value="7">7</option><option value="14">14</option><option value="21">21</option><option value="28">28</option></select>
    </div>
    <div class="mdivider"></div>
    <div class="msect">student info</div>
    <div id="vm-info"></div>
    <div class="mdivider"></div>
    <div class="msect">bin usage</div>
    <div id="vm-bin-usage"></div>
    <div class="mdivider"></div>
    <div class="msect">rp activity this period</div>
    <div class="barsrow" id="vm-bars" style="height:60px;margin-bottom:6px"></div>
    <div style="display:flex;justify-content:space-between;font-size:9px;color:var(--dim);font-weight:600"><span>week 1</span><span>week 2</span><span>week 3</span><span>week 4</span></div>
    <div class="mdivider"></div>
    <div class="msect">month-wise RP</div>
    <div class="barsrow" id="vm-month-bars" style="height:84px;margin-bottom:6px"></div>
    <div style="display:flex;justify-content:space-between;font-size:9px;color:var(--dim);font-weight:600;gap:6px;flex-wrap:wrap"><span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div>
    <div class="mdivider"></div>
    <div class="msect">student barcode</div>
    <div id="vm-barcode" class="barcode-wrap"></div>
    <div style="font-size:10px;color:var(--dim);font-weight:600;margin-bottom:4px" id="vm-barcode-num"></div>
    <div class="mdivider"></div>
    <div class="msect">barcode scan history</div>
    <div id="vm-scan-history"></div>
    <div class="macts"><button class="btno" onclick="closeM('view-modal')">close</button></div>
  </div>
</div>

<div class="moverlay" id="edit-modal">
  <div class="modal">
    <h3>✏️ edit student</h3>
    <p class="msub" id="em-sub">update student details or reset their login.</p>
    <input class="minput" id="em-name" placeholder="full name">
    <input class="minput" id="em-email" placeholder="email address" type="email">
    <input class="minput" id="em-rollno" placeholder="roll number / student code" type="text">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <select class="minput" id="em-dept" style="cursor:pointer">
        <option value="CSE">CSE</option>
        <option value="IT">IT</option>
        <option value="ECE">ECE</option>
        <option value="EEE">EEE</option>
        <option value="MECH">MECH</option>
        <option value="CIVIL">CIVIL</option>
        <option value="AI&DS">AI&DS</option>
        <option value="AI&ML">AI&ML</option>
        <option value="BT">BT</option>
        <option value="CT">CT</option>
        <option value="FD">FD</option>
        <option value="FT">FT</option>
        <option value="ISE">ISE</option>
        <option value="CSBS">CSBS</option>
        <option value="CSD">CSD</option>
        <option value="EIE">EIE</option>
        <option value="BM">BM</option>
        <option value="AG">AG</option>
      </select>
      <select class="minput" id="em-year" style="cursor:pointer">
        <option value="1">Year 1</option>
        <option value="2">Year 2</option>
        <option value="3">Year 3</option>
        <option value="4">Year 4</option>
      </select>
    </div>
    <div class="mdivider"></div>
    <div class="msect" style="margin-bottom:10px">🔐 reset app password</div>
    <p style="font-size:11.5px;color:var(--sub);line-height:1.6;margin-bottom:10px">if this student forgot their password, you can set a new one for them here. they can change it after logging in.</p>
    <div class="msect" style="margin-bottom:10px">wallet adjustment</div>
    <p style="font-size:11.5px;color:var(--sub);line-height:1.6;margin-bottom:10px">use a positive number to increase RP or a negative number to decrease RP. negative balances are allowed.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
      <input class="minput" id="em-rp-delta" placeholder="RP delta, e.g. -100" type="number">
      <input class="minput" id="em-rp-reason" placeholder="reason for RP change" type="text">
    </div>
    <div class="mdivider"></div>
    <input class="minput" id="em-newpass" placeholder="new password" type="password">
    <input class="minput" id="em-confirmpass" placeholder="confirm new password" type="password">
    <div style="background:var(--obg);border:1px solid rgba(224,128,0,0.2);border-radius:9px;padding:10px 12px;font-size:11.5px;color:var(--orange);font-weight:600;margin-bottom:4px">⚠ the student will be asked to change this password when they next log in.</div>
    <div class="macts"><button class="btno" onclick="closeM('edit-modal')">cancel</button><button class="btnp" onclick="saveEdit()">save changes</button></div>
  </div>
</div>

<div class="moverlay" id="status-confirm-modal">
  <div class="modal" style="width:400px">
    <h3 id="status-confirm-title">Mark student as inactive?</h3>
    <p class="msub" id="status-confirm-body">This student will be signed out and blocked from the mobile app until reactivated.</p>
    <div class="macts">
      <button class="btno" onclick="closeStatusConfirmModal()">cancel</button>
      <button class="btnp" id="status-confirm-btn" onclick="confirmStatusChange()" style="background:var(--red)">confirm inactive</button>
    </div>
  </div>
</div>

<div class="toasts" id="toasts"></div>
`;
}
