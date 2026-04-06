export function injectAdminScripts() {
  if (document.getElementById("admin-terminal-scripts")) return;

  const script = document.createElement("script");
  script.id = "admin-terminal-scripts";
  script.innerHTML = `
(function () {
  const departments = ['all', 'cse', 'it', 'ece', 'eee', 'mech', 'civil', 'ai&ds', 'ai&ml', 'bt', 'ct', 'fd', 'ft', 'ise', 'csbs'];
  const years = ['all', 'y1', 'y2', 'y3', 'y4'];
  const toastColors = { blue: 'rgba(0,85,204,0.15)', green: 'rgba(40,167,69,0.15)', orange: 'rgba(224,128,0,0.15)', red: 'rgba(217,43,43,0.15)' };
  let activeDept = 'all';
  let activeYear = 'all';
  let syncMode = 'add';
  let activeStatusFilter = 'all';
  let currentEditId = null;
  let maintOn = false;
  let maintWasAutoTriggered = false;
  let maintCountdownTimer = null;

  function api() { return window.__adminApi || {}; }
  function students() { return window.__adminStudents || []; }
  function notifs() { return window.__adminNotifs || []; }
  function esc(v) { return String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function pad(v) { return String(v).padStart(2, '0'); }

  function showToast(icon, msg, type) {
    const root = document.getElementById('toasts');
    if (!root) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<div class="tico" style="background:' + (toastColors[type] || toastColors.blue) + '">' + icon + '</div><span>' + esc(msg) + '</span>';
    root.appendChild(toast);
    requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('show')));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 380);
    }, 3400);
  }

  function nav(page, el) {
    document.querySelectorAll('.nav-item').forEach((item) => item.classList.remove('active'));
    if (el) el.classList.add('active');
    document.querySelectorAll('.page').forEach((pageEl) => pageEl.classList.remove('active'));
    const target = document.getElementById('page-' + page);
    if (target) target.classList.add('active');
    if (page === 'sync') setTimeout(initSyncPage, 50);
  }

  function buildHeatmap() {
    const root = document.getElementById('heatmap');
    const peak = document.getElementById('hmap-peak');
    if (!root) return;
    root.innerHTML = '';
    const levels = [0,1,2,3,4,1,0,2,3,4,2,3,1,0,2,4,3,2,1,0,3,2,4,1,0,2,3,4,2,1,0];
    let peakDay = 1;
    let peakValue = 0;
    levels.forEach((level, index) => {
      const cell = document.createElement('div');
      cell.className = 'hcell h' + level;
      if (index + 1 === new Date().getDate()) cell.className += ' today';
      const logins = [0, 8, 22, 58, 112][level] || 0;
      cell.title = 'March ' + (index + 1) + ' - ' + logins + ' logins';
      cell.onclick = () => showToast('📅', 'March ' + (index + 1) + ': ' + logins + ' students logged in', 'blue');
      root.appendChild(cell);
      if (level > peakValue) { peakValue = level; peakDay = index + 1; }
    });
    if (peak) peak.innerHTML = '<span style="color:var(--accent);font-weight:700">Peak:</span> March ' + peakDay + ' with ' + ([0, 8, 22, 58, 112][peakValue] || 0) + ' logins';
  }

  function buildRPChart() {
    const root = document.getElementById('rp-chart');
    if (!root) return;
    root.innerHTML = '';
    ['j','f','m','a','m','j','j','a','s','o','n','d'].forEach((label, index) => {
      const wrap = document.createElement('div');
      wrap.className = 'bw';
      const bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.height = '0';
      const text = document.createElement('div');
      text.className = 'blbl';
      text.textContent = label;
      wrap.appendChild(bar);
      wrap.appendChild(text);
      root.appendChild(wrap);
      setTimeout(() => { bar.style.height = (40 + (index % 5) * 10) + '%'; }, 100 + index * 30);
    });
  }

  function buildDarkBars() {
    const root = document.getElementById('dark-bars');
    if (!root) return;
    root.innerHTML = '';
    const list = students().slice().sort((a, b) => Number(b.rp || 0) - Number(a.rp || 0));
    const top = list.slice(0, 8);
    const max = top.length ? Math.max(...top.map((student) => Number(student.rp || 0))) : 1;
    top.forEach((student, index) => {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end';
      const bar = document.createElement('div');
      bar.style.cssText = 'width:100%;border-radius:3px 3px 0 0;transition:height 0.55s cubic-bezier(.34,1.1,.64,1);cursor:pointer;height:0;background:' + (index >= 6 ? 'rgba(217,43,43,0.5)' : 'rgba(255,255,255,0.15)');
      bar.title = student.name + ': ' + student.rp + ' rp';
      const label = document.createElement('div');
      label.style.cssText = 'font-size:8px;font-weight:700;color:' + (index >= 6 ? '#d92b2b' : '#6a6a70');
      label.textContent = String(student.name || '').split(' ')[0].slice(0, 5);
      wrap.appendChild(bar);
      wrap.appendChild(label);
      root.appendChild(wrap);
      setTimeout(() => { bar.style.height = Math.max(6, (Number(student.rp || 0) / Math.max(max, 1)) * 100) + '%'; }, 80 + index * 40);
    });

    const all = students();
    const total = all.reduce((sum, student) => sum + Number(student.rp || 0), 0);
    const active = all.filter((student) => student.status === 'active').length;
    const highest = all.length ? Math.max(...all.map((student) => Number(student.rp || 0))) : 0;
    const avg = all.length ? Math.round(total / all.length) : 0;
    const totalRp = document.getElementById('total-rp-display');
    if (totalRp) totalRp.innerHTML = (total / 1000).toFixed(1) + '<span class="bignu">k</span>';
    const activeEl = document.getElementById('dark-active-count');
    if (activeEl) activeEl.textContent = String(active);
    const avgEl = document.getElementById('dark-avg-rp');
    if (avgEl) avgEl.innerHTML = (avg / 1000).toFixed(1) + 'k <span style="font-size:12px;color:#6a6a70">rp</span>';
    const highEl = document.getElementById('dark-highest');
    if (highEl) highEl.textContent = (highest / 1000).toFixed(1) + 'k';
    const pools = document.getElementById('rp-pools-list');
    if (pools) {
      pools.innerHTML = list.slice(0, 4).map((student) =>
        '<div style="display:flex;justify-content:space-between;align-items:center;background:var(--bg);border-radius:9px;padding:11px 13px;font-size:12.5px;font-weight:600"><span>' +
        esc(student.name) + '</span><span style="color:var(--accent)">' + Number(student.rp || 0).toLocaleString() + ' rp</span></div>'
      ).join('');
    }
  }

  function updateDarkBars() { buildDarkBars(); }

  function buildStudentsTable(filter) {
    const root = document.getElementById('students-table');
    if (!root) return;
    const q = String(filter || '').toLowerCase();
    let list = students().filter((student) => String(student.name || '').toLowerCase().includes(q) || String(student.email || '').toLowerCase().includes(q));
    if (activeStatusFilter === 'active') list = list.filter((student) => student.status === 'active');
    if (activeStatusFilter === 'inactive') list = list.filter((student) => student.status === 'inactive');
    const all = students();
    const max = list.length ? Math.max(...list.map((student) => Number(student.rp || 0))) : 1;
    const totalEl = document.getElementById('dash-total-students');
    if (totalEl) totalEl.textContent = String(all.length);
    const activeEl = document.getElementById('dash-active-count');
    if (activeEl) activeEl.textContent = String(all.filter((student) => student.status === 'active').length);
    const inactiveEl = document.getElementById('dash-inactive-count');
    if (inactiveEl) inactiveEl.textContent = String(all.filter((student) => student.status === 'inactive').length);
    root.innerHTML = list.map((student) => {
      const initials = String(student.name || 'NA').split(' ').map((part) => part[0] || '').join('').slice(0, 2).toUpperCase();
      return '<tr><td><div class="sc2"><div class="sav" style="background:' + student.color + '18;color:' + student.color + '">' + esc(initials) + '</div><div><div class="sname">' + esc(student.name) + '</div><div class="semail">' + esc(student.email) + '</div></div></div></td><td><div class="rprow"><div class="rptrack"><div class="rpfill" style="width:' + ((Number(student.rp || 0) / Math.max(max, 1)) * 100) + '%"></div></div><span style="font-size:12px;font-weight:700;min-width:38px">' + (Number(student.rp || 0) / 1000).toFixed(1) + 'k</span></div></td><td><span class="ttag ' + (student.status === 'active' ? 'ta' : 'ti') + '">' + esc(student.status) + '</span></td><td><span style="font-size:11.5px;color:var(--sub);font-weight:500">' + esc(student.last) + '</span></td><td><div style="display:flex;gap:5px"><button class="tbtn" style="background:var(--blue-bg);color:var(--accent)" onclick="openViewModal(\\'' + esc(student.id) + '\\')">view</button><button class="tbtn" style="background:var(--gbg);color:var(--green)" onclick="openEditModal(\\'' + esc(student.id) + '\\')">edit</button></div></td></tr>';
    }).join('');
  }

  function filterStudents(value) { buildStudentsTable(value); }

  function setStudentFilter(filter) {
    activeStatusFilter = filter;
    const chip = document.getElementById('filter-chip');
    const label = document.getElementById('filter-chip-label');
    const subtitle = document.getElementById('students-subtitle');
    const search = document.getElementById('s-search');
    if (search) search.value = '';
    if (chip && label && subtitle) {
      if (filter === 'active') {
        chip.style.display = 'flex';
        chip.style.background = 'rgba(40,167,69,0.1)';
        chip.style.borderColor = 'rgba(40,167,69,0.25)';
        chip.style.color = 'var(--green)';
        label.textContent = '• active students only';
        subtitle.textContent = 'showing active students';
      } else if (filter === 'inactive') {
        chip.style.display = 'flex';
        chip.style.background = 'var(--rbg)';
        chip.style.borderColor = 'rgba(217,43,43,0.22)';
        chip.style.color = 'var(--red)';
        label.textContent = '• inactive students only';
        subtitle.textContent = 'showing inactive students';
      } else {
        chip.style.display = 'none';
        subtitle.textContent = 'all enrolled students';
      }
    }
    buildStudentsTable('');
  }

  function buildViewBars(color) {
    const root = document.getElementById('vm-bars');
    if (!root) return;
    root.innerHTML = '';
    [65, 80, 45, 90].forEach((value, index) => {
      const wrap = document.createElement('div');
      wrap.className = 'bw';
      const bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.background = 'linear-gradient(180deg,' + color + ',' + color + '22)';
      bar.style.height = '0';
      wrap.appendChild(bar);
      root.appendChild(wrap);
      setTimeout(() => { bar.style.height = value + '%'; }, 80 + index * 60);
    });
  }

  function buildBarcode(code) {
    const root = document.getElementById('vm-barcode');
    const label = document.getElementById('vm-barcode-num');
    if (!root || !label) return;
    root.innerHTML = '';
    label.textContent = code;
    [3,1,2,1,3,2,1,3,1,2,2,1,3,1,1,2,3,1,2,1,1,3,2,1].forEach((width, index) => {
      const bar = document.createElement('div');
      bar.className = 'bc-bar';
      bar.style.width = width * 2 + 'px';
      bar.style.background = index % 2 === 0 ? 'var(--text)' : 'transparent';
      root.appendChild(bar);
    });
  }

  function refreshScanHistory() {
    const root = document.getElementById('vm-scan-history');
    if (!root) return;
    root.innerHTML = [
      ['📲', 'block a - canteen', 'today · 09:14 am', '+25 rp'],
      ['📚', 'block b - library', 'today · 11:32 am', '+10 rp'],
      ['🧪', 'block c - lab', 'yesterday · 02:05 pm', '+50 rp'],
    ].map((row) => '<div class="shrow"><div style="display:flex;align-items:center;gap:9px"><div class="shico">' + row[0] + '</div><div><div style="font-size:12.5px;font-weight:700">' + row[1] + '</div><div style="font-size:10.5px;color:var(--dim);font-weight:600;margin-top:2px">' + row[2] + '</div></div></div><span style="font-size:12.5px;font-weight:800;color:var(--green)">' + row[3] + '</span></div>').join('');
  }

  function openViewModal(id) {
    const student = students().find((entry) => entry.id === id);
    if (!student) return;
    const name = document.getElementById('vm-name');
    const email = document.getElementById('vm-email');
    const info = document.getElementById('vm-info');
    if (name) name.textContent = student.name;
    if (email) email.textContent = student.email + ' · ' + student.dept + ' · ' + student.year;
    if (info) info.innerHTML = '<div class="vrow"><span class="vlbl">department</span><span class="vval">' + esc(String(student.dept || '').toUpperCase()) + '</span></div><div class="vrow"><span class="vlbl">year</span><span class="vval">' + esc(String(student.year || '').toUpperCase()) + '</span></div><div class="vrow"><span class="vlbl">total rp</span><span class="vval" style="color:var(--accent)">' + Number(student.rp || 0).toLocaleString() + ' rp</span></div><div class="vrow"><span class="vlbl">status</span><span class="vval"><span class="ttag ' + (student.status === 'active' ? 'ta' : 'ti') + '">' + esc(student.status) + '</span></span></div><div class="vrow"><span class="vlbl">last seen</span><span class="vval">' + esc(student.last) + '</span></div>';
    buildViewBars(student.color || '#0055cc');
    buildBarcode(student.barcode || 'BC2026' + student.id.slice(0, 4).toUpperCase());
    refreshScanHistory();
    openM('view-modal');
  }

  function openEditModal(id) {
    const student = students().find((entry) => entry.id === id);
    if (!student) return;
    currentEditId = id;
    const subtitle = document.getElementById('em-sub');
    const name = document.getElementById('em-name');
    const email = document.getElementById('em-email');
    const dept = document.getElementById('em-dept');
    const year = document.getElementById('em-year');
    if (subtitle) subtitle.textContent = 'editing details for ' + student.name;
    if (name) name.value = student.name;
    if (email) email.value = student.email;
    if (dept) dept.value = student.dept || '';
    if (year) year.value = student.year || '';
    openM('edit-modal');
  }

  async function saveEdit() {
    const name = document.getElementById('em-name');
    const email = document.getElementById('em-email');
    const dept = document.getElementById('em-dept');
    const year = document.getElementById('em-year');
    const pass = document.getElementById('em-newpass');
    const confirm = document.getElementById('em-confirmpass');
    const nextPassword = pass && pass.value ? pass.value.trim() : '';
    if (pass && confirm && pass.value && pass.value !== confirm.value) return showToast('⚠', 'passwords do not match', 'orange');
    if (pass && pass.value && pass.value.length < 6) return showToast('⚠', 'password must be at least 6 characters', 'orange');
    try {
      await api().saveStudent(currentEditId, {
        name: name ? name.value.trim() : '',
        email: email ? email.value.trim() : '',
        dept: dept ? dept.value.trim() : '',
        year: year ? year.value.trim() : '',
        password: nextPassword,
      });
      if (pass) pass.value = '';
      if (confirm) confirm.value = '';
      closeM('edit-modal');
      showToast('✓', nextPassword ? 'student details and password saved' : 'student details saved', 'green');
    } catch (error) {
      showToast('⚠', (error && error.message) || 'unable to save student', 'red');
    }
  }

  async function addStudentAction() {
    const name = document.getElementById('as-name');
    const email = document.getElementById('as-email');
    const dept = document.getElementById('as-dept');
    const year = document.getElementById('as-year');
    const rp = document.getElementById('as-rp');
    const payload = { name: name ? name.value.trim() : '', email: email ? email.value.trim() : '', dept: dept ? dept.value.trim() : '', year: year ? year.value.trim() : '', rp: Number(rp ? rp.value : 0) || 0 };
    if (!payload.name || !payload.email) return showToast('⚠', 'name and email are required', 'orange');
    try {
      await api().addStudent(payload);
      closeM('addstudent-modal');
      showToast('✓', 'student added to Firebase', 'green');
    } catch (error) {
      showToast('⚠', (error && error.message) || 'unable to add student', 'red');
    }
  }

  async function sendBroadcast() {
    const modal = document.getElementById('broadcast-modal');
    const textarea = modal ? modal.querySelector('textarea') : null;
    const message = textarea ? textarea.value.trim() : '';
    if (!message) return showToast('⚠', 'enter a message to broadcast', 'orange');
    try {
      await api().sendBroadcast(message);
      if (textarea) textarea.value = '';
      closeM('broadcast-modal');
      showToast('📡', 'broadcast stored in Firebase', 'green');
    } catch (error) {
      showToast('⚠', (error && error.message) || 'unable to send broadcast', 'red');
    }
  }

  function initSyncPage() {
    buildDeptPills();
    buildYearPills();
  }

  function buildDeptPills() {
    const root = document.getElementById('dept-pills');
    if (!root) return;
    root.innerHTML = departments.map((dept) => '<button class="fpill' + (dept === activeDept ? ' on' : '') + '" onclick="setDept(\\'' + dept + '\\')">' + dept + '</button>').join('');
  }

  function buildYearPills() {
    const root = document.getElementById('year-pills');
    if (!root) return;
    root.innerHTML = years.map((year) => '<button class="fpill' + (year === activeYear ? ' on' : '') + '" onclick="setYear(\\'' + year + '\\')">' + year + '</button>').join('');
  }

  function setDept(value) { activeDept = value; buildDeptPills(); }
  function setYear(value) { activeYear = value; buildYearPills(); }

  function setSyncMode(value) {
    syncMode = value;
    const addBtn = document.getElementById('mode-add');
    const removeBtn = document.getElementById('mode-remove');
    if (addBtn) addBtn.style.cssText = 'padding:11px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;width:100%;transition:all 0.18s;' + (value === 'add' ? 'background:var(--text);color:#fff;border:none' : 'background:var(--bg);color:var(--sub);border:1px solid var(--border)');
    if (removeBtn) removeBtn.style.cssText = 'padding:11px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;width:100%;transition:all 0.18s;' + (value === 'remove' ? 'background:var(--red);color:#fff;border:none' : 'background:var(--bg);color:var(--sub);border:1px solid var(--border)');
  }

  async function applyPolicy() {
    const field = document.getElementById('rp-value-input');
    const value = Number(field ? field.value : 0);
    if (!value || Number.isNaN(value) || value <= 0) return showToast('⚠', 'please enter a valid rp value', 'orange');
    try {
      const result = await api().applyPolicy({ mode: syncMode, dept: activeDept, year: activeYear, value: value });
      if (field) field.value = '';
      showToast('⚡', (syncMode === 'add' ? '+' : '-') + value + ' rp applied to ' + result.count + ' students', syncMode === 'add' ? 'green' : 'orange');
    } catch (error) {
      showToast('⚠', (error && error.message) || 'unable to apply policy', 'red');
    }
  }

  async function runGlobalSync() {
    const icon = document.getElementById('gsync-icon');
    if (icon) icon.classList.add('spinning');
    try {
      const result = await api().runGlobalSync();
      showToast('✓', 'sync done - ' + result.count + ' records updated', 'green');
    } catch (error) {
      showToast('⚠', (error && error.message) || 'unable to run sync', 'red');
    } finally {
      if (icon) icon.classList.remove('spinning');
    }
  }

  function buildNotifications() {
    const root = document.getElementById('notif-list');
    if (!root) return;
    const list = notifs();
    if (!list.length) {
      root.innerHTML = '<div style="text-align:center;padding:40px;color:var(--dim);font-size:13px;font-weight:600">no notifications yet</div>';
      return;
    }
    root.innerHTML = list.map((notification) => '<div class="nitem' + (notification.unread ? ' unread' : '') + '"><div class="nico" style="background:' + notification.bg + '">' + esc(notification.icon) + '</div><div style="flex:1"><div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px"><div class="ntitle">' + esc(notification.title) + '</div>' + (notification.unread ? '<div class="nudot"></div>' : '') + '</div><div class="ndesc">' + esc(notification.desc) + '</div><div class="ntime">' + esc(notification.time) + '</div></div></div>').join('');
  }

  async function markAllRead() {
    try {
      const result = await api().markAllRead();
      showToast('✓', (result.count || 0) + ' notifications marked as read', 'green');
    } catch (error) {
      showToast('⚠', (error && error.message) || 'unable to mark notifications as read', 'red');
    }
  }

  function openM(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('open');
    if (id === 'overrides-modal') initMaintModal();
  }

  function closeM(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('open');
  }

  function toggleSw(el) { if (el) el.classList.toggle('on'); }

  function setMaintenance(on, reason) {
    maintOn = on;
    const toggle = document.getElementById('maint-tsw');
    const pill = document.getElementById('maint-status-pill');
    const infoBox = document.getElementById('maint-info-box');
    const infoText = document.getElementById('maint-info-text');
    const auto = document.getElementById('maint-auto-label');
    const normal = document.getElementById('sc-normal');
    const maint = document.getElementById('sc-maint');
    const reasonEl = document.getElementById('sc-maint-reason');
    const card = document.getElementById('sidebar-sys-card');
    if (toggle) toggle.classList.toggle('on', on);
    if (pill) {
      pill.textContent = on ? 'ON' : 'OFF';
      pill.style.background = on ? 'rgba(217,119,0,0.12)' : 'rgba(40,167,69,0.1)';
      pill.style.color = on ? 'var(--orange)' : 'var(--green)';
    }
    if (infoBox) infoBox.style.display = on ? 'block' : 'none';
    if (infoText) infoText.textContent = reason || 'maintenance mode is active.';
    if (auto) auto.textContent = on ? (maintWasAutoTriggered ? 'auto-enabled (sunday)' : 'turned on manually') : 'system is running normally';
    if (normal) normal.style.display = on ? 'none' : 'block';
    if (maint) maint.style.display = on ? 'block' : 'none';
    if (reasonEl) reasonEl.textContent = maintWasAutoTriggered ? 'auto-on every sunday 12:00 AM - 6:00 AM' : 'turned on manually by admin';
    if (card) card.classList.toggle('maint-on', on);
  }

  function toggleMaintenance() { maintWasAutoTriggered = false; setMaintenance(!maintOn, null); }

  function initMaintModal() {
    const auto = document.getElementById('maint-auto-label');
    const infoBox = document.getElementById('maint-info-box');
    if (auto) auto.textContent = maintOn ? (maintWasAutoTriggered ? 'auto-enabled (sunday)' : 'turned on manually') : 'system is running normally';
    if (infoBox) infoBox.style.display = maintOn ? 'block' : 'none';
  }

  function updateCountdown() {
    const now = new Date();
    const day = now.getDay();
    const daysUntilSunday = day === 0 ? 7 : 7 - day;
    const nextSunday = new Date(now);
    nextSunday.setDate(now.getDate() + daysUntilSunday);
    nextSunday.setHours(0, 0, 0, 0);
    const diff = nextSunday - now;
    const label = document.getElementById('next-sunday-info');
    if (label) label.innerHTML = 'next auto-maintenance in: <b style="color:var(--accent)">' + Math.floor(diff / 86400000) + 'd ' + pad(Math.floor((diff % 86400000) / 3600000)) + 'h ' + pad(Math.floor((diff % 3600000) / 60000)) + 'm ' + pad(Math.floor((diff % 60000) / 1000)) + 's</b>';
    const side = document.getElementById('sc-normal-sub');
    if (side && !maintOn) side.textContent = 'next maintenance in ' + Math.floor(diff / 86400000) + 'd ' + pad(Math.floor((diff % 86400000) / 3600000)) + 'h ' + pad(Math.floor((diff % 3600000) / 60000)) + 'm';
    const syncTime = document.getElementById('sync-time-display');
    if (syncTime) syncTime.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const syncNext = document.getElementById('sync-next-label');
    if (syncNext) syncNext.textContent = 'next in ' + (60 - now.getMinutes()) + ' min';
  }

  function startSundayCountdown() {
    if (maintCountdownTimer) clearInterval(maintCountdownTimer);
    updateCountdown();
    maintCountdownTimer = setInterval(updateCountdown, 1000);
  }

  function checkOnLoad() {
    const chip = document.getElementById('today-chip');
    if (chip) chip.textContent = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    if (window.__adminLastError) {
      showToast('⚠', window.__adminLastError, 'orange');
      window.__adminLastError = '';
    }
    startSundayCountdown();
  }

  document.querySelectorAll('.moverlay').forEach((overlay) => {
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) overlay.classList.remove('open');
    });
  });

  window.buildHeatmap = buildHeatmap;
  window.buildStudentsTable = buildStudentsTable;
  window.buildNotifications = buildNotifications;
  window.filterStudents = filterStudents;
  window.setStudentFilter = setStudentFilter;
  window.nav = nav;
  window.openM = openM;
  window.closeM = closeM;
  window.openViewModal = openViewModal;
  window.openEditModal = openEditModal;
  window.saveEdit = saveEdit;
  window.setSyncMode = setSyncMode;
  window.setDept = setDept;
  window.setYear = setYear;
  window.applyPolicy = applyPolicy;
  window.runGlobalSync = runGlobalSync;
  window.markAllRead = markAllRead;
  window.showToast = showToast;
  window.toggleMaintenance = toggleMaintenance;
  window.toggleSw = toggleSw;
  window.initMaintModal = initMaintModal;
  window.setMaintenance = setMaintenance;
  window.updateDarkBars = updateDarkBars;
  window.sendBroadcast = sendBroadcast;
  window.addStudentAction = addStudentAction;
  window.refreshScanHistory = refreshScanHistory;
  window.startSundayCountdown = startSundayCountdown;
  window.checkOnLoad = checkOnLoad;

  buildHeatmap();
  buildRPChart();
  buildStudentsTable('');
  buildNotifications();
  setTimeout(buildDarkBars, 300);
  checkOnLoad();
})();
  `;

  document.body.appendChild(script);
}
