export function injectAdminScripts() {
  try {
    const cleanup = (window as any).__adminCleanup;
    if (typeof cleanup === "function") {
      cleanup();
    }
  } catch (error) {
    console.error("Admin script cleanup failed", error);
  }
  document.getElementById("admin-terminal-scripts")?.remove();

  const script = document.createElement("script");
  script.id = "admin-terminal-scripts";
  script.innerHTML = `
(function () {
  var adminBooted = false;
  function initAdmin() {
  if (adminBooted) return;
  adminBooted = true;
  try {
  window.onerror = function (message, url, line) {
    console.error('ADMIN PAGE CRASH:', message, line || 0);
  };
  console.log('Admin script started');
  var root = document.getElementById('admin-root') || document.getElementById('root');
  if (!root) {
    console.error('Root not found');
    return;
  }
  console.log('Firebase ready');
  console.log('Auth ready');
  const departments = ['all', 'cse', 'it', 'ece', 'eee', 'mech', 'civil', 'ai&ds', 'ai&ml', 'bt', 'ct', 'fd', 'ft', 'ise', 'csbs', 'csd', 'eie', 'bm', 'ag'];
  const years = ['all', 'y1', 'y2', 'y3', 'y4'];
  const toastColors = { blue: 'rgba(0,85,204,0.15)', green: 'rgba(40,167,69,0.15)', orange: 'rgba(224,128,0,0.15)', red: 'rgba(217,43,43,0.15)' };
  const OFFSET_MINUTES = 330;
  let activeDept = 'all';
  let activeYear = 'all';
  let syncMode = 'add';
  let activeStatusFilter = 'all';
  let currentEditId = null;
  let currentViewStudentId = null;
  let openStatusMenuId = null;
  let pendingStatusChange = null;
  const pendingActions = {};
  const cleanupFns = [];
  const renderQueue = {};
  const uiState = {
    openModalId: null,
    maintenanceDraft: null,
    maintenanceDirty: false,
    deferredRefreshes: {},
  };
  function on(target, eventName, handler, options) {
    if (!target || !target.addEventListener) return;
    target.addEventListener(eventName, handler, options);
    cleanupFns.push(function () {
      target.removeEventListener(eventName, handler, options);
    });
  }
  function isBlockingModalOpen() {
    return !!uiState.openModalId && uiState.openModalId !== 'view-modal';
  }
  function queueRefresh(key, runner, options) {
    var config = options || {};
    if (config.deferWhenModal && isBlockingModalOpen()) {
      uiState.deferredRefreshes[key] = { runner: runner, options: config };
      return;
    }
    if (renderQueue[key]) return;
    renderQueue[key] = true;
    requestAnimationFrame(function () {
      renderQueue[key] = false;
      if (config.deferWhenModal && isBlockingModalOpen()) {
        uiState.deferredRefreshes[key] = { runner: runner, options: config };
        return;
      }
      try {
        runner();
      } catch (error) {
        console.error('ADMIN REFRESH ERROR:', key, error);
      }
    });
  }
  function flushDeferredRefreshes() {
    var entries = Object.keys(uiState.deferredRefreshes);
    if (!entries.length || isBlockingModalOpen()) return;
    entries.forEach(function (key) {
      var job = uiState.deferredRefreshes[key];
      delete uiState.deferredRefreshes[key];
      if (!job || typeof job.runner !== 'function') return;
      queueRefresh(key, job.runner, job.options);
    });
  }

  function api() { return window.__adminApi || {}; }
  function students() { return window.__adminStudents || []; }
  function studentsLoaded() { return window.__adminStudentsLoaded === true; }
  function scans() { return window.__adminScans || []; }
  function scansLoading() { return !!window.__adminScansLoading; }
  function authEvents() { return window.__adminAuthEvents || []; }
  function authEventsLoaded() { return window.__adminAuthEventsLoaded === true; }
  function maintenanceSettings() { return window.__adminMaintenance || {}; }
  function syncStatus() { return window.__adminSyncStatus || {}; }
  function syncStatusLoaded() { return window.__adminSyncStatusLoaded === true; }
  function notifs() { return window.__adminNotifs || []; }
  function notifsLoaded() { return window.__adminNotifsLoaded === true; }
  function dataErrors() { return window.__adminDataErrors || {}; }
  function isReloading() { return window.__adminIsReloading === true; }
  function lastReloadedAt() { return Number(window.__adminLastReloadedAt || 0); }
  function esc(v) { return String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function pad(v) { return String(v).padStart(2, '0'); }
  function accountStatusLabel(value) { return String(value || '').toLowerCase() === 'inactive' ? 'Inactive' : 'Active'; }
  function presenceStatusLabel(student) {
    return String(student.presenceStatus || '').toLowerCase() === 'online' ? 'Online' : 'Offline';
  }
  function presenceStatusClass(student) {
    return String(student.presenceStatus || '').toLowerCase() === 'online' ? 'ta' : 'ti';
  }
  function accountStatusClass(student) {
    return String(student.accountStatus || '').toLowerCase() === 'inactive' || student.isDisabled === true ? 'tf' : 'ta';
  }
  function withPendingAction(key, fn) {
    if (pendingActions[key]) return Promise.resolve();
    pendingActions[key] = true;
    return Promise.resolve().then(fn).finally(function () { pendingActions[key] = false; });
  }
  function cloneMaintenanceConfig(config) {
    return {
      maintenanceManualEnabled: config && config.maintenanceManualEnabled === true,
      maintenanceScheduleEnabled: config && config.maintenanceScheduleEnabled === true,
      scheduleDate: String(config && config.scheduleDate || ''),
      startTime: String(config && config.startTime || ''),
      endTime: String(config && config.endTime || ''),
      maintenanceMessage: String(config && config.maintenanceMessage || ''),
      rpFreezeEnabled: config && config.rpFreezeEnabled === true,
      statusLabel: String(config && config.statusLabel || ''),
    };
  }
  function getMaintenanceDraft() {
    if (!uiState.maintenanceDraft) {
      uiState.maintenanceDraft = cloneMaintenanceConfig(maintenanceSettings());
    }
    return uiState.maintenanceDraft;
  }
  function resetMaintenanceDraft() {
    uiState.maintenanceDraft = cloneMaintenanceConfig(maintenanceSettings());
    uiState.maintenanceDirty = false;
  }
  function syncMaintenanceDraftFromInputs() {
    var draft = getMaintenanceDraft();
    var dateInput = document.getElementById('maint-date');
    var startInput = document.getElementById('maint-start');
    var endInput = document.getElementById('maint-end');
    var messageInput = document.getElementById('maint-message');
    var manualToggle = document.getElementById('maint-tsw');
    var scheduleToggle = document.getElementById('maint-auto-toggle');
    var rpFreezeToggle = document.getElementById('rp-freeze-toggle');
    if (!dateInput || !startInput || !endInput || !messageInput || !manualToggle || !scheduleToggle || !rpFreezeToggle) return draft;
    draft.scheduleDate = dateInput.value || '';
    draft.startTime = startInput.value || '';
    draft.endTime = endInput.value || '';
    draft.maintenanceMessage = messageInput.value || '';
    draft.maintenanceManualEnabled = manualToggle.classList.contains('on');
    draft.maintenanceScheduleEnabled = scheduleToggle.classList.contains('on');
    draft.rpFreezeEnabled = rpFreezeToggle.classList.contains('on');
    uiState.maintenanceDirty = true;
    return draft;
  }
  function ensureMaintenanceBindings() {
    ['maint-date', 'maint-start', 'maint-end', 'maint-message'].forEach(function (id) {
      var input = document.getElementById(id);
      if (!input || input.dataset.adminBound === '1') return;
      on(input, 'input', syncMaintenanceDraftFromInputs);
      on(input, 'change', syncMaintenanceDraftFromInputs);
      input.dataset.adminBound = '1';
    });
  }
  function closeAllModals() {
    document.querySelectorAll('.moverlay.open').forEach(function (overlay) {
      overlay.classList.remove('open');
    });
    uiState.openModalId = null;
    flushDeferredRefreshes();
  }
  function setApplyPolicyLoading(isLoading) {
    const button = document.getElementById('apply-policy-btn');
    if (!button) return;
    button.disabled = !!isLoading;
    button.style.opacity = isLoading ? '0.7' : '1';
    button.style.cursor = isLoading ? 'progress' : 'pointer';
    button.textContent = isLoading ? 'applying policy...' : 'apply policy';
  }
  function showToast(icon, msg, type) {
    const root = document.getElementById('toasts');
    if (!root) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<div class="tico" style="background:' + (toastColors[type] || toastColors.blue) + '">' + esc(icon) + '</div><span>' + esc(msg) + '</span>';
    root.appendChild(toast);
    requestAnimationFrame(function () { requestAnimationFrame(function () { toast.classList.add('show'); }); });
    setTimeout(function () {
      toast.classList.remove('show');
      setTimeout(function () { toast.remove(); }, 350);
    }, 3000);
  }
  function shiftCampus(value) {
    const date = value instanceof Date ? value : new Date(value || Date.now());
    if (Number.isNaN(date.getTime())) return null;
    return new Date(date.getTime() + OFFSET_MINUTES * 60000);
  }
  function dayKey(value) {
    const date = shiftCampus(value);
    if (!date) return '';
    return [date.getUTCFullYear(), pad(date.getUTCMonth() + 1), pad(date.getUTCDate())].join('-');
  }
  function monthKey(value) { return dayKey(value).slice(0, 7); }
  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'recently' : date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function setupExportModal() {
    let exportCsv = document.getElementById('export-csv');
    let exportJson = document.getElementById('export-json');
    const exportActions = document.querySelector('#export-modal .macts');
    const exportModal = document.querySelector('#export-modal .modal');
    if (!exportCsv || !exportJson || !exportActions || !exportModal) return;

    let exportXlsx = document.getElementById('export-xlsx');
    if (!exportXlsx) {
      const row = document.createElement('label');
      row.className = 'mradiorow';
      row.innerHTML = '<input id="export-xlsx" type="radio" name="fmt" checked style="accent-color:var(--accent)"> excel (.xlsx) - multi-sheet workbook';
      exportActions.parentNode.insertBefore(row, exportActions);
      exportXlsx = document.getElementById('export-xlsx');
    }

    const csvRow = exportCsv.closest('.mradiorow');
    const jsonRow = exportJson.closest('.mradiorow');
    if (csvRow) csvRow.innerHTML = '<input id="export-csv" type="radio" name="fmt" style="accent-color:var(--accent)"> csv (.csv) - flat sheet-friendly export';
    if (jsonRow) jsonRow.innerHTML = '<input id="export-json" type="radio" name="fmt" style="accent-color:var(--accent)"> json (.json) - developer backup file';
    exportCsv = document.getElementById('export-csv');
    exportJson = document.getElementById('export-json');
    if (exportXlsx) exportXlsx.checked = true;
    exportJson.checked = false;
    exportCsv.checked = false;

    let csvOptions = document.getElementById('export-csv-options');
    if (!csvOptions) {
      csvOptions = document.createElement('div');
      csvOptions.id = 'export-csv-options';
      csvOptions.style.margin = '8px 0 0 12px';
      csvOptions.style.paddingLeft = '10px';
      csvOptions.style.borderLeft = '2px solid var(--border)';
      csvOptions.innerHTML = '<div style="font-size:10px;color:var(--dim);font-weight:700;text-transform:uppercase;letter-spacing:.12em;margin-bottom:6px">csv dataset</div><label class="mradiorow" style="margin-bottom:6px"><input id="export-csv-students" type="radio" name="csv-dataset" checked style="accent-color:var(--accent)"> students csv</label><label class="mradiorow" style="margin-bottom:0"><input id="export-csv-scans" type="radio" name="csv-dataset" style="accent-color:var(--accent)"> scans csv</label>';
      exportActions.parentNode.insertBefore(csvOptions, exportActions);
    }

    function syncCsvOptions() {
      csvOptions.style.display = exportCsv.checked ? 'block' : 'none';
    }

    [exportXlsx, exportCsv, exportJson].forEach(function (input) {
      if (!input) return;
      input.addEventListener('change', syncCsvOptions);
    });
    syncCsvOptions();

    let studentScope = document.getElementById('export-student-scope');
    if (!studentScope) {
      studentScope = document.createElement('div');
      studentScope.id = 'export-student-scope';
      studentScope.style.margin = '8px 0 0 12px';
      studentScope.style.paddingLeft = '10px';
      studentScope.style.borderLeft = '2px solid var(--border)';
      studentScope.innerHTML = '<div style="font-size:10px;color:var(--dim);font-weight:700;text-transform:uppercase;letter-spacing:.12em;margin-bottom:6px">excel student scope</div><label class="mradiorow" style="margin-bottom:6px"><input id="export-current-list" type="radio" name="student-scope" checked style="accent-color:var(--accent)"> current student list (.xlsx)</label><label class="mradiorow" style="margin-bottom:0"><input id="export-all-students" type="radio" name="student-scope" style="accent-color:var(--accent)"> all students (.xlsx)</label>';
      exportActions.parentNode.insertBefore(studentScope, exportActions);
    }

    function syncStudentScopeOptions() {
      studentScope.style.display = exportXlsx.checked ? 'block' : 'none';
    }

    [exportXlsx, exportCsv, exportJson].forEach(function (input) {
      if (!input) return;
      input.addEventListener('change', syncStudentScopeOptions);
    });
    syncStudentScopeOptions();
  }
  function emptyState(message) {
    return '<div class="empty-state">' + esc(message) + '</div>';
  }
  function errorState(message) {
    return '<div class="error-state">' + esc(message) + '</div>';
  }
  function getStudentLastActivityMs(student) {
    const profileMs = Number(student.lastSeenMs || 0);
    const scanMs = scans().reduce(function (latest, scan) {
      if (scan.studentId !== student.id && scan.userId !== student.id) return latest;
      return Math.max(latest, Number(scan.scannedAtMs || 0));
    }, 0);
    const authMs = authEvents().reduce(function (latest, event) {
      if (event.userId !== student.id) return latest;
      return Math.max(latest, Number(event.createdAtMs || 0));
    }, 0);
    return Math.max(profileMs, scanMs, authMs);
  }
  function getStudentLastActivityLabel(student) {
    const activityMs = getStudentLastActivityMs(student);
    return activityMs ? formatDate(activityMs) : 'No activity yet';
  }
  function getFilteredStudents(filter) {
    const value = String(filter != null ? filter : (document.getElementById('s-search') ? document.getElementById('s-search').value : '') || '').toLowerCase();
    let list = students().filter(function (student) {
      return String(student.name || '').toLowerCase().includes(value) || String(student.email || '').toLowerCase().includes(value) || String(student.rollNo || '').toLowerCase().includes(value);
    });
    if (activeStatusFilter === 'active') list = list.filter(function (student) { return String(student.accountStatus || '').toLowerCase() === 'active'; });
    if (activeStatusFilter === 'inactive') list = list.filter(function (student) { return String(student.accountStatus || '').toLowerCase() === 'inactive'; });
    return list;
  }
  function syncReloadUi() {
    var authBadge = document.getElementById('reload-status');
    var buttons = Array.from(document.querySelectorAll('[data-admin-reload]'));
    var label = isReloading() ? 'reloading...' : 'reload';
    buttons.forEach(function (button) {
      button.disabled = isReloading();
      button.classList.toggle('loading', isReloading());
      button.setAttribute('aria-busy', isReloading() ? 'true' : 'false');
      if (button.dataset && button.dataset.labelTarget) {
        var target = button.querySelector(button.dataset.labelTarget);
        if (target) target.textContent = label;
      } else {
        button.textContent = label;
      }
    });
    var badge = document.getElementById('reload-status');
    if (badge) {
      if (dataErrors().reload) {
        badge.textContent = dataErrors().reload;
        badge.style.color = 'var(--orange)';
      } else if (lastReloadedAt()) {
        badge.textContent = 'Last reload ' + formatDate(lastReloadedAt());
        badge.style.color = 'var(--sub)';
      } else {
        badge.textContent = isReloading() ? 'Refreshing live Firebase data...' : '';
        badge.style.color = 'var(--sub)';
      }
    }
  }
  async function manualReload() {
    return withPendingAction('manual-reload', async function () {
      syncReloadUi();
      try {
        await api().reloadDashboard();
        showToast('OK', 'dashboard data reloaded from Firebase', 'green');
      } catch (error) {
        showToast('!', (error && error.message) || 'reload failed', 'red');
      } finally {
        syncReloadUi();
      }
    });
  }
  function nav(page, el) {
    document.querySelectorAll('.nav-item').forEach(function (item) { item.classList.remove('active'); });
    if (el) el.classList.add('active');
    document.querySelectorAll('.page').forEach(function (pageEl) { pageEl.classList.remove('active'); });
    const target = document.getElementById('page-' + page);
    if (target) target.classList.add('active');
    requestAnimationFrame(function () {
      if (page === 'sync') initSyncPage();
      if (page === 'notifications') buildNotifications();
      if (page === 'students') buildStudentsTable(document.getElementById('s-search') ? document.getElementById('s-search').value : '');
      refreshCharts();
      refreshMaintenanceUi();
      refreshSyncCard();
      syncReloadUi();
    });
  }
  function parseTime(value) {
    const match = String(value || '').trim().match(/^(\\d{2}):(\\d{2})$/);
    if (!match) return null;
    return { hours: Number(match[1]), minutes: Number(match[2]) };
  }
  function campusTimestamp(dateKey, timeValue) {
    const parts = String(dateKey || '').split('-').map(function (entry) { return Number(entry || 0); });
    const time = parseTime(timeValue);
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2] || !time) return null;
    return Date.UTC(parts[0], parts[1] - 1, parts[2], time.hours, time.minutes) - OFFSET_MINUTES * 60000;
  }
  function maintenanceWindow(config) {
    const start = campusTimestamp(config.scheduleDate, config.startTime);
    const end = campusTimestamp(config.scheduleDate, config.endTime);
    if (!start || !end || end <= start) return null;
    return { start: start, end: end };
  }
  function resolveMaintenance(config) {
    const now = Date.now();
    if (config.maintenanceManualEnabled) return { active: true, source: 'manual', reason: config.maintenanceMessage || 'Maintenance mode is active.', status: 'Active' };
    const scheduled = maintenanceWindow(config);
    if (config.maintenanceScheduleEnabled && scheduled && now >= scheduled.start && now < scheduled.end) {
      return { active: true, source: 'scheduled', reason: config.maintenanceMessage || 'Scheduled maintenance is active.', status: 'Window Running' };
    }
    if (config.maintenanceScheduleEnabled && scheduled && now < scheduled.start) {
      return { active: false, source: null, reason: '', status: 'Scheduled' };
    }
    return { active: false, source: null, reason: '', status: 'Inactive' };
  }
  function buildMonthOptions() {
    const select = document.getElementById('hmap-month');
    if (!select) return;
    const keys = new Set();
    authEvents().forEach(function (event) { if (event.createdAtMs) keys.add(monthKey(event.createdAtMs)); });
    for (let index = 0; index < 6; index += 1) {
      const date = new Date();
      date.setMonth(date.getMonth() - index, 1);
      keys.add(monthKey(date));
    }
    const options = Array.from(keys).filter(Boolean).sort().reverse();
    const current = select.value;
    select.innerHTML = options.map(function (key) {
      const labelDate = new Date(key + '-01T00:00:00');
      const label = Number.isNaN(labelDate.getTime()) ? key : labelDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      return '<option value="' + esc(key) + '">' + esc(label) + '</option>';
    }).join('');
    if (options.includes(current)) select.value = current;
    else if (options.length) select.value = options[0];
  }
  function buildRPChart() {
    const root = document.getElementById('rp-chart');
    if (!root) return;
    root.innerHTML = '';
    if (dataErrors().scans) {
      root.innerHTML = errorState(dataErrors().scans);
      return;
    }
    if (scansLoading()) {
      root.innerHTML = emptyState('Loading RP chart...');
      return;
    }
    const buckets = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      buckets.push({ key: dayKey(date), label: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), value: 0 });
    }
    const map = {};
    buckets.forEach(function (bucket) { map[bucket.key] = bucket; });
    scans().forEach(function (scan) {
      const key = dayKey(scan.scannedAtMs || scan.date);
      if (map[key]) map[key].value += Number(scan.rpEarned || 0);
    });
    const total = buckets.reduce(function (sum, bucket) { return sum + bucket.value; }, 0);
    if (!total) {
      root.innerHTML = emptyState('No RP earned from saved scans in the last 7 days.');
      return;
    }
    const max = Math.max.apply(null, buckets.map(function (bucket) { return bucket.value; }).concat([1]));
    buckets.forEach(function (bucket) {
      const wrap = document.createElement('div');
      wrap.className = 'bw';
      const bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.height = Math.max(6, (bucket.value / max) * 100) + '%';
      bar.title = bucket.label + ': ' + bucket.value + ' RP';
      const label = document.createElement('div');
      label.className = 'blbl';
      label.textContent = bucket.label;
      wrap.appendChild(bar);
      wrap.appendChild(label);
      root.appendChild(wrap);
    });
  }
  function buildHeatmap() {
    buildMonthOptions();
    const root = document.getElementById('heatmap');
    const select = document.getElementById('hmap-month');
    const peak = document.getElementById('hmap-peak');
    if (!root || !select) return;
    root.innerHTML = '';
    if (dataErrors().authEvents) {
      if (peak) peak.textContent = dataErrors().authEvents;
      root.innerHTML = '<div class="empty-state" style="grid-column:1/-1">' + esc(dataErrors().authEvents) + '</div>';
      return;
    }
    if (!authEventsLoaded()) {
      if (peak) peak.textContent = 'Loading login activity...';
      return;
    }
    const selected = select.value;
    const date = new Date(selected + '-01T00:00:00');
    if (Number.isNaN(date.getTime())) {
      if (peak) peak.textContent = 'No login activity recorded.';
      return;
    }
    const counts = {};
    authEvents().forEach(function (event) {
      if (event.type !== 'login' && event.type !== 'join') return;
      if (monthKey(event.createdAtMs) !== selected) return;
      const key = dayKey(event.createdAtMs);
      counts[key] = Number(counts[key] || 0) + 1;
    });
    const max = Object.values(counts).reduce(function (highest, value) { return Math.max(highest, Number(value || 0)); }, 0);
    const blanks = new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    for (let index = 0; index < blanks; index += 1) {
      const empty = document.createElement('div');
      empty.className = 'hcell empty';
      root.appendChild(empty);
    }
    let peakDay = '';
    let peakCount = 0;
    const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = selected + '-' + pad(day);
      const count = Number(counts[key] || 0);
      const level = !count || max <= 0 ? 0 : count / max >= 0.75 ? 4 : count / max >= 0.5 ? 3 : count / max >= 0.25 ? 2 : 1;
      const cell = document.createElement('div');
      cell.className = 'hcell h' + level + (key === dayKey(Date.now()) ? ' today' : '');
      cell.title = key + ': ' + count + ' logins';
      cell.onclick = function () { showToast('LOGIN', key + ': ' + count + ' login events', 'blue'); };
      root.appendChild(cell);
      if (count >= peakCount) {
        peakCount = count;
        peakDay = key;
      }
    }
    if (peak) peak.innerHTML = peakCount ? '<span style="color:var(--accent);font-weight:700">Peak:</span> ' + esc(peakDay) + ' with ' + peakCount + ' logins' : 'No login activity recorded for this month.';
  }
  function buildDarkBars() {
    const root = document.getElementById('dark-bars');
    if (!root) return;
    root.innerHTML = '';
    const list = students().slice().sort(function (a, b) { return Number(b.rp || 0) - Number(a.rp || 0); });
    if (dataErrors().students) {
      root.innerHTML = '<div class="error-state" style="width:100%;text-align:left">' + esc(dataErrors().students) + '</div>';
      if (document.getElementById('total-rp-display')) document.getElementById('total-rp-display').textContent = 'Error';
      if (document.getElementById('dark-active-count')) document.getElementById('dark-active-count').textContent = '!';
      if (document.getElementById('dark-avg-rp')) document.getElementById('dark-avg-rp').innerHTML = 'retry <span style="font-size:12px;color:#6a6a70">needed</span>';
      if (document.getElementById('dark-highest')) document.getElementById('dark-highest').textContent = '!';
      if (document.getElementById('rp-pools-list')) document.getElementById('rp-pools-list').innerHTML = errorState(dataErrors().students);
      return;
    }
    if (!studentsLoaded()) {
      root.innerHTML = '<div class="empty-state" style="width:100%;text-align:left;color:#8b8b92">Loading student wallet data...</div>';
      if (document.getElementById('total-rp-display')) document.getElementById('total-rp-display').innerHTML = '--<span class="bignu">k</span>';
      if (document.getElementById('dark-active-count')) document.getElementById('dark-active-count').textContent = '--';
      if (document.getElementById('dark-avg-rp')) document.getElementById('dark-avg-rp').innerHTML = '-- <span style="font-size:12px;color:#6a6a70">rp</span>';
      if (document.getElementById('dark-highest')) document.getElementById('dark-highest').textContent = '--';
      if (document.getElementById('rp-pools-list')) document.getElementById('rp-pools-list').innerHTML = emptyState('Loading RP pools...');
      return;
    }
    if (!list.length) {
      root.innerHTML = '<div class="empty-state" style="width:100%;text-align:left;color:#8b8b92">No student wallet data available yet.</div>';
      if (document.getElementById('total-rp-display')) document.getElementById('total-rp-display').innerHTML = '0<span class="bignu">k</span>';
      if (document.getElementById('dark-active-count')) document.getElementById('dark-active-count').textContent = '0';
      if (document.getElementById('dark-avg-rp')) document.getElementById('dark-avg-rp').innerHTML = '0 <span style="font-size:12px;color:#6a6a70">rp</span>';
      if (document.getElementById('dark-highest')) document.getElementById('dark-highest').textContent = '0';
      if (document.getElementById('rp-pools-list')) document.getElementById('rp-pools-list').innerHTML = emptyState('No RP pools available yet.');
      return;
    }
    const chart = list.slice(0, 6).concat(list.slice(-2).filter(function (item) { return !list.slice(0, 6).some(function (entry) { return entry.id === item.id; }); }));
    const max = Math.max.apply(null, chart.map(function (student) { return Math.abs(Number(student.rp || 0)); }).concat([1]));
    chart.forEach(function (student, index) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end';
      const bar = document.createElement('div');
      const rpValue = Number(student.rp || 0);
      bar.style.cssText = 'width:100%;border-radius:3px 3px 0 0;transition:height 0.45s cubic-bezier(.34,1.1,.64,1);cursor:pointer;background:' + (rpValue < 0 ? 'rgba(217,43,43,0.6)' : (index >= 6 ? 'rgba(217,43,43,0.5)' : 'rgba(255,255,255,0.15)'));
      bar.style.height = Math.max(8, (Math.abs(rpValue) / max) * 100) + '%';
      bar.title = student.name + ': ' + student.rp + ' RP';
      const label = document.createElement('div');
      label.style.cssText = 'font-size:8px;font-weight:700;color:' + (index >= 6 ? '#d92b2b' : '#6a6a70');
      label.textContent = String(student.name || '').split(' ')[0].slice(0, 5);
      wrap.appendChild(bar);
      wrap.appendChild(label);
      root.appendChild(wrap);
    });
    const total = list.reduce(function (sum, student) { return sum + Number(student.rp || 0); }, 0);
    const active = list.filter(function (student) { return String(student.accountStatus || '').toLowerCase() === 'active'; }).length;
    const highest = list.length ? Math.max.apply(null, list.map(function (student) { return Number(student.rp || 0); })) : 0;
    const avg = list.length ? Math.round(total / list.length) : 0;
    if (document.getElementById('total-rp-display')) document.getElementById('total-rp-display').innerHTML = (total / 1000).toFixed(1) + '<span class="bignu">k</span>';
    if (document.getElementById('dark-active-count')) document.getElementById('dark-active-count').textContent = String(active);
    if (document.getElementById('dark-avg-rp')) document.getElementById('dark-avg-rp').innerHTML = (avg / 1000).toFixed(1) + 'k <span style="font-size:12px;color:#6a6a70">rp</span>';
    if (document.getElementById('dark-highest')) document.getElementById('dark-highest').textContent = (highest / 1000).toFixed(1) + 'k';
    if (document.getElementById('rp-pools-list')) document.getElementById('rp-pools-list').innerHTML = list.slice(0, 4).map(function (student) {
      return '<div style="display:flex;justify-content:space-between;align-items:center;background:var(--bg);border-radius:9px;padding:11px 13px;font-size:12.5px;font-weight:600"><span>' + esc(student.name) + '</span><span style="color:var(--accent)">' + Number(student.rp || 0).toLocaleString() + ' rp</span></div>';
    }).join('');
  }
  function buildAlerts() {
    const root = document.getElementById('alert-list');
    if (!root) return;
    if (dataErrors().reload) {
      root.innerHTML = errorState(dataErrors().reload);
      return;
    }
    if (!authEventsLoaded() || !syncStatusLoaded() || !notifsLoaded()) {
      root.innerHTML = emptyState('Loading alerts...');
      return;
    }
    const items = [];
    const maintenance = resolveMaintenance(maintenanceSettings());
    const unread = notifs().filter(function (notification) { return notification.unread; }).length;
    const sync = syncStatus();
    const today = dayKey(Date.now());
    const todayLogins = authEvents().filter(function (event) {
      return (event.type === 'login' || event.type === 'join') && dayKey(event.createdAtMs) === today;
    }).length;

    if (maintenance.active) {
      items.push({ color: 'var(--orange)', text: maintenance.reason || 'Maintenance mode is active right now.' });
    }
    if (unread) {
      items.push({ color: 'var(--accent)', text: unread + ' unread admin notification' + (unread === 1 ? '' : 's') + ' need review.' });
    }
    if (sync.lastGlobalSyncMs) {
      items.push({ color: 'var(--green)', text: 'Last RP sync rebuilt ' + (sync.count || 0) + ' student record' + ((sync.count || 0) === 1 ? '' : 's') + '.' });
    } else {
      items.push({ color: 'var(--red)', text: 'No RP sync has been completed yet.' });
    }
    if (todayLogins) {
      items.push({ color: 'var(--green)', text: todayLogins + ' login event' + (todayLogins === 1 ? '' : 's') + ' recorded today.' });
    }

    if (!items.length) {
      root.innerHTML = emptyState('No active alerts right now.');
      return;
    }
    root.innerHTML = items.map(function (item) {
      return '<div class="iitem"><div class="idot" style="background:' + item.color + '"></div><div class="itext">' + esc(item.text) + '</div></div>';
    }).join('');
  }
  function refreshCharts() {
    buildRPChart();
    buildHeatmap();
    buildDarkBars();
    buildAlerts();
  }
  function buildStudentsTable(filter) {
    const root = document.getElementById('students-table');
    if (!root) return;
    if (dataErrors().students) {
      root.innerHTML = '<tr><td colspan="6">' + errorState(dataErrors().students) + '</td></tr>';
      if (document.getElementById('dash-total-students')) document.getElementById('dash-total-students').textContent = '!';
      if (document.getElementById('dash-active-count')) document.getElementById('dash-active-count').textContent = '!';
      if (document.getElementById('dash-inactive-count')) document.getElementById('dash-inactive-count').textContent = '!';
      return;
    }
    if (!studentsLoaded()) {
      root.innerHTML = '<tr><td colspan="6">' + emptyState('Loading students...') + '</td></tr>';
      if (document.getElementById('dash-total-students')) document.getElementById('dash-total-students').textContent = '--';
      if (document.getElementById('dash-active-count')) document.getElementById('dash-active-count').textContent = '--';
      if (document.getElementById('dash-inactive-count')) document.getElementById('dash-inactive-count').textContent = '--';
      return;
    }
    const value = String(filter || '').toLowerCase();
    let list = getFilteredStudents(value);
    const all = students();
    const max = list.length ? Math.max.apply(null, list.map(function (student) { return Math.abs(Number(student.rp || 0)); })) : 1;
    if (document.getElementById('dash-total-students')) document.getElementById('dash-total-students').textContent = String(all.length);
    if (document.getElementById('dash-active-count')) document.getElementById('dash-active-count').textContent = String(all.filter(function (student) { return String(student.accountStatus || '').toLowerCase() === 'active'; }).length);
    if (document.getElementById('dash-inactive-count')) document.getElementById('dash-inactive-count').textContent = String(all.filter(function (student) { return String(student.accountStatus || '').toLowerCase() === 'inactive'; }).length);
    if (!list.length) {
      root.innerHTML = '<tr><td colspan="6">' + emptyState(value || activeStatusFilter !== 'all' ? 'No students match the current filters.' : 'No students found yet.') + '</td></tr>';
      return;
    }
    root.innerHTML = list.map(function (student) {
      const initials = String(student.name || 'NA').split(' ').map(function (part) { return part[0] || ''; }).join('').slice(0, 2).toUpperCase();
      const blocked = String(student.accountStatus || '').toLowerCase() === 'inactive' || student.isDisabled === true;
      const lastActivity = getStudentLastActivityLabel(student);
      const rpValue = Number(student.rp || 0);
      const rpWidth = (Math.abs(rpValue) / Math.max(max, 1)) * 100;
      const rpFillStyle = rpValue < 0 ? 'background:linear-gradient(180deg,rgba(217,43,43,0.95),rgba(217,43,43,0.18));' : '';
      const menu = openStatusMenuId === student.id ? '<div class="status-menu"><div class="status-note">Status changes are disabled in client-only mode.</div></div>' : '';
      const fallbackAvatar = '<div class="sav" style="background:' + student.color + '18;color:' + student.color + '">' + esc(initials) + '</div>';
      const avatar = student.photoURL
        ? '<div class="savwrap"><img class="savimg" src="' + esc(student.photoURL) + '" alt="' + esc(student.name) + '" onerror="this.style.display=\\'none\\';this.nextElementSibling.style.display=\\'grid\\';" />' + '<div class="sav savfallback" style="display:none;background:' + student.color + '18;color:' + student.color + '">' + esc(initials) + '</div></div>'
        : fallbackAvatar;
      return '<tr><td><div class="sc2">' + avatar + '<div><div class="sname">' + esc(student.name) + '</div><div class="semail">' + esc(student.email) + '</div></div></div></td><td><div class="rprow"><div class="rptrack"><div class="rpfill" style="width:' + rpWidth + '%;' + rpFillStyle + '"></div></div><span style="font-size:12px;font-weight:700;min-width:86px;color:' + (rpValue < 0 ? 'var(--red)' : 'var(--text)') + '">' + rpValue.toLocaleString() + '</span></div></td><td><span class="ttag ' + presenceStatusClass(student) + '">' + esc(presenceStatusLabel(student)) + '</span></td><td><span class="ttag ' + accountStatusClass(student) + '">' + esc(accountStatusLabel(student.accountStatus)) + '</span></td><td><span style="font-size:11.5px;color:var(--sub);font-weight:500">' + esc(lastActivity) + '</span></td><td><div class="row-actions"><button class="tbtn" style="background:var(--blue-bg);color:var(--accent)" onclick="openViewModal(\\'' + esc(student.id) + '\\')">view</button><div class="status-pop"><button class="tbtn status-trigger btn-disabled" type="button" title="Status changes are disabled in client-only mode"><span class="status-dot"></span>' + esc(accountStatusLabel(student.accountStatus)) + '</button>' + menu + '</div><button class="tbtn" style="background:var(--gbg);color:var(--green)" onclick="openEditModal(\\'' + esc(student.id) + '\\')">edit</button></div></td></tr>';
    }).join('');
  }
  function filterStudents(value) { buildStudentsTable(value); }
  function setStudentFilter(filter) {
    activeStatusFilter = filter;
    if (document.getElementById('s-search')) document.getElementById('s-search').value = '';
    if (document.getElementById('filter-chip') && document.getElementById('filter-chip-label') && document.getElementById('students-subtitle')) {
      if (filter === 'active') {
        document.getElementById('filter-chip').style.display = 'flex';
        document.getElementById('filter-chip').style.background = 'rgba(40,167,69,0.1)';
        document.getElementById('filter-chip').style.borderColor = 'rgba(40,167,69,0.25)';
        document.getElementById('filter-chip').style.color = 'var(--green)';
        document.getElementById('filter-chip-label').textContent = '- active students only';
        document.getElementById('students-subtitle').textContent = 'showing active students';
      } else if (filter === 'inactive') {
        document.getElementById('filter-chip').style.display = 'flex';
        document.getElementById('filter-chip').style.background = 'var(--rbg)';
        document.getElementById('filter-chip').style.borderColor = 'rgba(217,43,43,0.22)';
        document.getElementById('filter-chip').style.color = 'var(--red)';
        document.getElementById('filter-chip-label').textContent = '- inactive students only';
        document.getElementById('students-subtitle').textContent = 'showing inactive students';
      } else {
        document.getElementById('filter-chip').style.display = 'none';
        document.getElementById('students-subtitle').textContent = 'all enrolled students';
      }
    }
    buildStudentsTable('');
  }
  function filteredStudentScans(studentId) {
    const year = document.getElementById('vm-year') ? document.getElementById('vm-year').value : '';
    const month = document.getElementById('vm-month') ? document.getElementById('vm-month').value : '';
    const day = document.getElementById('vm-day') ? document.getElementById('vm-day').value : 'all';
    return scans().filter(function (scan) {
      if (scan.studentId !== studentId && scan.userId !== studentId) return false;
      const key = dayKey(scan.scannedAtMs || scan.date);
      if (!key) return false;
      const parts = key.split('-');
      if (year && parts[0] !== year) return false;
      if (month && parts[1] !== month) return false;
      if (day !== 'all' && parts[2] !== pad(Number(day || 0))) return false;
      return true;
    }).sort(function (a, b) { return Number(b.scannedAtMs || 0) - Number(a.scannedAtMs || 0); });
  }
  function renderMonthlyRpChart(studentId) {
    var root = document.getElementById('vm-month-bars');
    var yearSelect = document.getElementById('vm-year');
    if (!root || !yearSelect) return;
    if (dataErrors().scans) {
      root.innerHTML = errorState(dataErrors().scans);
      return;
    }
    var year = String(yearSelect.value || '');
    var monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var buckets = monthNames.map(function (label, index) { return { label: label, month: pad(index + 1), value: 0 }; });
    scans().forEach(function (scan) {
      if (scan.studentId !== studentId && scan.userId !== studentId) return;
      var key = dayKey(scan.scannedAtMs || scan.date);
      if (!key) return;
      var parts = key.split('-');
      if (year && parts[0] !== year) return;
      var bucket = buckets[Number(parts[1] || 0) - 1];
      if (!bucket) return;
      bucket.value += Number(scan.rpEarned || 0);
    });
    var total = buckets.reduce(function (sum, bucket) { return sum + bucket.value; }, 0);
    if (!total) {
      root.innerHTML = emptyState('No RP activity found for the selected year.');
      return;
    }
    root.innerHTML = '';
    var max = Math.max.apply(null, buckets.map(function (bucket) { return bucket.value; }).concat([1]));
    buckets.forEach(function (bucket) {
      var wrap = document.createElement('div');
      wrap.className = 'bw';
      var bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.height = Math.max(8, (bucket.value / max) * 100) + '%';
      bar.title = bucket.label + ': ' + bucket.value + ' RP';
      var label = document.createElement('div');
      label.className = 'blbl';
      label.textContent = bucket.label;
      wrap.appendChild(bar);
      wrap.appendChild(label);
      root.appendChild(wrap);
    });
  }
  function renderStudentModal() {
    if (!currentViewStudentId) return;
    const student = students().find(function (entry) { return entry.id === currentViewStudentId; });
    if (!student) return;
    const scansForStudent = filteredStudentScans(student.id);
    const allStudentScans = scans().filter(function (scan) {
      return scan.studentId === student.id || scan.userId === student.id;
    });
    const todayKey = dayKey(Date.now());
    const binLimit = 2;
    const canonicalBins = ['Bin A', 'Bin B', 'Bin C', 'Bin D', 'Bin E'];
    const usageMap = {};
    canonicalBins.forEach(function (label) {
      usageMap[label] = { label: label, today: 0, total: 0, limit: binLimit };
    });
    allStudentScans.forEach(function (scan) {
      var label = String(scan.binName || scan.binId || 'Unknown bin').trim() || 'Unknown bin';
      if (!usageMap[label]) {
        usageMap[label] = { label: label, today: 0, total: 0, limit: binLimit };
      }
      usageMap[label].total += 1;
      if (dayKey(scan.scannedAtMs || scan.date) === todayKey) {
        usageMap[label].today += 1;
      }
    });
    const binUsageList = Object.keys(usageMap)
      .map(function (key) { return usageMap[key]; })
      .sort(function (a, b) {
        return a.label.localeCompare(b.label);
      });
    if (document.getElementById('vm-name')) document.getElementById('vm-name').textContent = student.name;
    if (document.getElementById('vm-email')) document.getElementById('vm-email').textContent = student.email + ' | ' + student.dept + ' | ' + student.year;
    if (document.getElementById('vm-info')) document.getElementById('vm-info').innerHTML =
      '<div class="vrow"><span class="vlbl">department</span><span class="vval">' + esc(String(student.dept || '').toUpperCase()) + '</span></div>' +
      '<div class="vrow"><span class="vlbl">year</span><span class="vval">' + esc(String(student.year || '').toUpperCase()) + '</span></div>' +
      '<div class="vrow"><span class="vlbl">roll no</span><span class="vval">' + esc(student.rollNo || 'N/A') + '</span></div>' +
      '<div class="vrow"><span class="vlbl">wallet RP</span><span class="vval" style="color:var(--accent)">' + Number(student.rp || 0).toLocaleString() + ' rp</span></div>' +
      '<div class="vrow"><span class="vlbl">scans this period</span><span class="vval">' + scansForStudent.length + '</span></div>' +
      '<div class="vrow"><span class="vlbl">presence</span><span class="vval"><span class="ttag ' + presenceStatusClass(student) + '">' + esc(presenceStatusLabel(student)) + '</span></span></div>' +
      '<div class="vrow"><span class="vlbl">account</span><span class="vval"><span class="ttag ' + accountStatusClass(student) + '">' + esc(accountStatusLabel(student.accountStatus)) + '</span></span></div>';
    if (document.getElementById('vm-bin-usage')) document.getElementById('vm-bin-usage').innerHTML = dataErrors().scans
      ? errorState(dataErrors().scans)
      : scansLoading()
        ? emptyState('Loading bin usage...')
        : binUsageList.map(function (bin) {
            var isFull = bin.today >= bin.limit;
            var statusColor = isFull ? 'var(--red)' : bin.today > 0 ? 'var(--green)' : 'var(--sub)';
            var fillWidth = Math.min(bin.today / bin.limit, 1) * 100;
            return '<div style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:10px 12px;margin-bottom:8px">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">' +
                '<span style="font-size:12px;font-weight:800;color:var(--text)">' + esc(bin.label) + '</span>' +
                '<span style="font-size:11.5px;font-weight:900;color:' + statusColor + '">' + bin.today + '/' + bin.limit + '</span>' +
              '</div>' +
              '<div style="height:6px;border-radius:999px;background:var(--surface);overflow:hidden;margin-top:8px">' +
                '<div style="height:6px;border-radius:999px;background:' + (isFull ? 'var(--red)' : bin.today > 0 ? 'var(--green)' : 'var(--border)') + ';width:' + fillWidth + '%"></div>' +
              '</div>' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px;font-size:10.5px;font-weight:700;color:var(--sub)">' +
                '<span>' + esc(bin.label) + ' → ' + bin.today + '/' + bin.limit + '</span>' +
                '<span>Total: ' + bin.total + '</span>' +
              '</div>' +
            '</div>';
          }).join('');
    if (document.getElementById('vm-scan-history')) document.getElementById('vm-scan-history').innerHTML = scansLoading() ? '<div class="empty-state">Loading scan history...</div>' : !scansForStudent.length ? '<div class="empty-state">No scan history found for the selected period.</div>' : scansForStudent.map(function (scan) {
      return '<div class="shrow"><div style="display:flex;align-items:center;gap:9px"><div class="shico">></div><div><div style="font-size:12.5px;font-weight:700">' + esc(scan.binName || scan.binId || 'Unknown bin') + '</div><div style="font-size:10.5px;color:var(--dim);font-weight:600;margin-top:2px">' + esc(formatDate(scan.scannedAtMs || scan.date)) + '</div></div></div><span style="font-size:12.5px;font-weight:800;color:var(--green)">+' + Number(scan.rpEarned || 0) + ' rp</span></div>';
    }).join('');
    const totals = [0, 0, 0, 0];
    scansForStudent.forEach(function (scan) {
      const shifted = shiftCampus(scan.scannedAtMs || scan.date);
      if (!shifted) return;
      totals[Math.min(3, Math.floor((shifted.getUTCDate() - 1) / 7))] += Number(scan.rpEarned || 0);
    });
    if (document.getElementById('vm-bars')) {
      document.getElementById('vm-bars').innerHTML = '';
      const max = Math.max.apply(null, totals.concat([1]));
      totals.forEach(function (value) {
        const wrap = document.createElement('div');
        wrap.className = 'bw';
        const bar = document.createElement('div');
        bar.className = 'bar';
        bar.style.height = Math.max(8, (value / max) * 100) + '%';
        const label = document.createElement('div');
        label.className = 'blbl';
        label.textContent = String(value) + ' rp';
        wrap.appendChild(bar);
        wrap.appendChild(label);
        document.getElementById('vm-bars').appendChild(wrap);
      });
    }
    renderMonthlyRpChart(student.id);
  }
  function openViewModal(id) {
    currentViewStudentId = id;
    const now = shiftCampus(Date.now()) || new Date();
    if (document.getElementById('vm-year')) document.getElementById('vm-year').value = String(now.getUTCFullYear());
    if (document.getElementById('vm-month')) document.getElementById('vm-month').value = pad(now.getUTCMonth() + 1);
    if (document.getElementById('vm-day')) document.getElementById('vm-day').value = 'all';
    renderStudentModal();
    openM('view-modal');
  }
  function openEditModal(id) {
    const student = students().find(function (entry) { return entry.id === id; });
    if (!student) return;
    currentEditId = id;
    document.getElementById('em-sub').textContent = 'editing details for ' + student.name;
    document.getElementById('em-name').value = student.name;
    document.getElementById('em-email').value = student.email;
    document.getElementById('em-rollno').value = student.rollNo || '';
    document.getElementById('em-dept').value = student.dept || '';
    document.getElementById('em-year').value = student.year || '';
    document.getElementById('em-rp-delta').value = '';
    document.getElementById('em-rp-reason').value = '';
    document.getElementById('em-newpass').value = '';
    document.getElementById('em-confirmpass').value = '';
    openM('edit-modal');
  }
  async function saveEdit() {
    return withPendingAction('save-edit', async function () {
      const rpDelta = Number(document.getElementById('em-rp-delta').value || 0);
      const payload = { name: document.getElementById('em-name').value.trim(), email: document.getElementById('em-email').value.trim(), rollNo: document.getElementById('em-rollno').value.trim(), dept: document.getElementById('em-dept').value.trim(), year: document.getElementById('em-year').value.trim(), password: document.getElementById('em-newpass').value.trim(), rpDelta: Number.isFinite(rpDelta) ? rpDelta : NaN, rpReason: document.getElementById('em-rp-reason').value.trim() };
      const confirm = document.getElementById('em-confirmpass').value.trim();
      if (!payload.name || !payload.email || !payload.dept || !payload.year) return showToast('!', 'name, email, department, and year are required', 'orange');
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(payload.email)) return showToast('!', 'enter a valid email address', 'orange');
      if (payload.password && payload.password !== confirm) return showToast('!', 'passwords do not match', 'orange');
      if (!Number.isFinite(payload.rpDelta)) return showToast('!', 'enter a valid RP delta value', 'orange');
      try {
        await api().saveStudent(currentEditId, payload);
        document.getElementById('em-rp-delta').value = '';
        document.getElementById('em-rp-reason').value = '';
        document.getElementById('em-newpass').value = '';
        document.getElementById('em-confirmpass').value = '';
        closeM('edit-modal');
        showToast('OK', payload.password ? 'student details, wallet, and password saved' : (payload.rpDelta ? 'student details and wallet saved' : 'student details saved'), 'green');
      } catch (error) {
        showToast('!', (error && error.message) || 'unable to save student', 'red');
      }
    });
  }
  async function addStudentAction() {
    return withPendingAction('add-student', async function () {
      const rpValue = Number(document.getElementById('as-rp').value || 0);
      const payload = { name: document.getElementById('as-name').value.trim(), email: document.getElementById('as-email').value.trim(), rollNo: document.getElementById('as-rollno').value.trim(), dept: document.getElementById('as-dept').value.trim(), year: document.getElementById('as-year').value.trim(), rp: Number.isFinite(rpValue) ? rpValue : NaN, password: document.getElementById('as-password').value.trim() };
      if (!payload.name || !payload.email || !payload.dept || !payload.year) return showToast('!', 'name, email, department, and year are required', 'orange');
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(payload.email)) return showToast('!', 'enter a valid email address', 'orange');
      if (!payload.password || payload.password.length < 6) return showToast('!', 'password must be at least 6 characters', 'orange');
      if (!Number.isFinite(payload.rp) || payload.rp < 0) return showToast('!', 'starting RP must be a valid non-negative number', 'orange');
      try {
        await api().addStudent(payload);
        ['as-name', 'as-email', 'as-rollno', 'as-rp', 'as-password'].forEach(function (id) { document.getElementById(id).value = ''; });
        document.getElementById('as-dept').selectedIndex = 0;
        document.getElementById('as-year').selectedIndex = 0;
        closeM('addstudent-modal');
        showToast('OK', 'student account created', 'green');
      } catch (error) {
        showToast('!', (error && error.message) || 'unable to create student', 'red');
      }
    });
  }
  async function sendBroadcast() {
    const text = document.querySelector('#broadcast-modal textarea').value.trim();
    if (!text) return showToast('!', 'enter a message to broadcast', 'orange');
    try {
      await api().sendBroadcast(text);
      document.querySelector('#broadcast-modal textarea').value = '';
      closeM('broadcast-modal');
      showToast('OK', 'broadcast stored in Firebase', 'green');
    } catch (error) {
      showToast('!', (error && error.message) || 'unable to send broadcast', 'red');
    }
  }
  function buildDeptPills() {
    if (document.getElementById('dept-pills')) document.getElementById('dept-pills').innerHTML = departments.map(function (dept) { return '<button class="fpill' + (dept === activeDept ? ' on' : '') + '" onclick="setDept(\\'' + dept + '\\')">' + esc(dept) + '</button>'; }).join('');
  }
  function buildYearPills() {
    if (document.getElementById('year-pills')) document.getElementById('year-pills').innerHTML = years.map(function (year) { return '<button class="fpill' + (year === activeYear ? ' on' : '') + '" onclick="setYear(\\'' + year + '\\')">' + esc(year) + '</button>'; }).join('');
  }
  function setDept(value) { activeDept = value; buildDeptPills(); }
  function setYear(value) { activeYear = value; buildYearPills(); }
  function setSyncMode(value) {
    syncMode = value;
    document.getElementById('mode-add').style.cssText = 'padding:11px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;width:100%;transition:all 0.18s;' + (value === 'add' ? 'background:var(--text);color:#fff;border:none' : 'background:var(--bg);color:var(--sub);border:1px solid var(--border)');
    document.getElementById('mode-remove').style.cssText = 'padding:11px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;width:100%;transition:all 0.18s;' + (value === 'remove' ? 'background:var(--red);color:#fff;border:none' : 'background:var(--bg);color:var(--sub);border:1px solid var(--border)');
  }
  async function applyPolicy() {
    const value = Number(document.getElementById('rp-value-input').value || 0);
    if (!value || Number.isNaN(value)) return showToast('!', 'please enter a valid RP value', 'orange');
    return withPendingAction('apply-policy', async function () {
      try {
        setApplyPolicyLoading(true);
        const result = await api().applyPolicy({ mode: syncMode, dept: activeDept, year: activeYear, value: value });
        document.getElementById('rp-value-input').value = '';
        showToast('OK', 'RP applied to ' + Number(result && result.count || 0) + ' users', syncMode === 'add' ? 'green' : 'orange');
      } catch (error) {
        console.error('Admin apply policy action failed', { mode: syncMode, dept: activeDept, year: activeYear, value: value, error: error });
        showToast('!', (error && error.message) || 'Unable to apply RP policy.', 'red');
      } finally {
        setApplyPolicyLoading(false);
      }
    });
  }
  async function runGlobalSync() {
    return withPendingAction('run-global-sync', async function () {
      if (document.getElementById('gsync-icon')) document.getElementById('gsync-icon').classList.add('spinning');
      try {
        const result = await api().runGlobalSync();
        showToast('OK', 'RP sync rebuilt ' + result.count + ' students and ' + Number(result.normalizedScans || 0) + ' scans', 'green');
      } catch (error) {
        showToast('!', (error && error.message) || 'unable to run RP sync', 'red');
      } finally {
        if (document.getElementById('gsync-icon')) document.getElementById('gsync-icon').classList.remove('spinning');
      }
    });
  }
  function refreshSyncCard() {
    const status = syncStatus();
    if (dataErrors().syncStatus) {
      if (document.getElementById('sync-time-display')) document.getElementById('sync-time-display').textContent = 'Error';
      if (document.getElementById('sync-next-label')) document.getElementById('sync-next-label').textContent = dataErrors().syncStatus;
      return;
    }
    if (!syncStatusLoaded()) {
      if (document.getElementById('sync-time-display')) document.getElementById('sync-time-display').textContent = '--:--';
      if (document.getElementById('sync-next-label')) document.getElementById('sync-next-label').textContent = 'Loading sync status...';
      return;
    }
    if (document.getElementById('sync-time-display')) document.getElementById('sync-time-display').textContent = status.lastGlobalSyncMs ? new Date(status.lastGlobalSyncMs).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '--:--';
    if (document.getElementById('sync-next-label')) document.getElementById('sync-next-label').textContent = status.lastGlobalSyncMs ? status.count + ' student records rebuilt on last sync' : 'No RP sync has been run yet.';
    if (document.getElementById('sync-badge')) {
      document.getElementById('sync-badge').textContent = String(status.count || 0);
      document.getElementById('sync-badge').style.display = status.count ? '' : 'none';
    }
  }
  function buildNotifications() {
    if (!document.getElementById('notif-list')) return;
    if (dataErrors().notifications) {
      document.getElementById('notif-list').innerHTML = errorState(dataErrors().notifications);
      return;
    }
    const list = notifs();
    document.getElementById('notif-list').innerHTML = list.length ? list.map(function (notification) {
      var type = String(notification.type || '').trim().toLowerCase();
      var canDelete = String(notification.title || '').trim() === 'Admin Broadcast' || type === 'broadcast';
      var deleteBtn = canDelete ? '<button class="notif-del" type="button" onclick="deleteBroadcast(\\'' + esc(notification.id) + '\\')">delete</button>' : '';
      return '<div class="nitem' + (notification.unread ? ' unread' : '') + '"><div class="nico" style="background:' + notification.bg + '">' + esc(notification.icon) + '</div><div style="flex:1"><div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px"><div class="ntitle">' + esc(notification.title) + '</div><div style="display:flex;align-items:center;gap:8px">' + (notification.unread ? '<div class="nudot"></div>' : '') + deleteBtn + '</div></div><div class="ndesc">' + esc(notification.desc) + '</div><div class="ntime">' + esc(notification.time) + '</div></div></div>';
    }).join('') : '<div style="text-align:center;padding:40px;color:var(--dim);font-size:13px;font-weight:600">no notifications yet</div>';
  }
  async function deleteBroadcast(notificationId) {
    try {
      await api().deleteBroadcast(notificationId);
      showToast('OK', 'broadcast deleted', 'green');
    } catch (error) {
      showToast('!', (error && error.message) || 'unable to delete broadcast', 'red');
    }
  }
  async function markAllRead() {
    try {
      const result = await api().markAllRead();
      showToast('OK', (result.count || 0) + ' notifications marked as read', 'green');
    } catch (error) {
      showToast('!', (error && error.message) || 'unable to mark notifications as read', 'red');
    }
  }
  function ensureExportModal() {
    var modal = document.getElementById('export-modal');
    if (!modal || document.getElementById('export-xlsx')) return;
    var actions = modal.querySelector('.macts');
    if (!actions) return;
    var xlsx = document.createElement('label');
    xlsx.className = 'mradiorow';
    xlsx.innerHTML = '<input id="export-xlsx" type="radio" name="fmt" style="accent-color:var(--accent)"> excel (.xlsx) - full admin report';
    actions.parentNode.insertBefore(xlsx, actions);
    var csvGroup = document.createElement('div');
    csvGroup.style.marginTop = '12px';
    csvGroup.innerHTML = '<div style="font-size:11px;font-weight:700;color:var(--dim);margin-bottom:8px">csv dataset</div>' +
      '<label class="mradiorow"><input id="export-csv-students" type="radio" name="csvset" checked style="accent-color:var(--accent)"> students</label>' +
      '<label class="mradiorow"><input id="export-csv-scans" type="radio" name="csvset" style="accent-color:var(--accent)"> scan ledger</label>';
    actions.parentNode.insertBefore(csvGroup, actions);
  }
  function openM(id) {
    closeAllModals();
    if (id === 'export-modal') {
      ensureExportModal();
      if (document.getElementById('export-xlsx')) document.getElementById('export-xlsx').checked = true;
      if (document.getElementById('export-json')) document.getElementById('export-json').checked = false;
      if (document.getElementById('export-csv')) document.getElementById('export-csv').checked = false;
      if (document.getElementById('export-csv-students')) document.getElementById('export-csv-students').checked = true;
      if (document.getElementById('export-current-list')) document.getElementById('export-current-list').checked = true;
      if (typeof syncReloadUi === 'function') syncReloadUi();
    }
    if (id === 'overrides-modal') {
      resetMaintenanceDraft();
      ensureMaintenanceBindings();
    }
    if (document.getElementById(id)) {
      document.getElementById(id).classList.add('open');
      uiState.openModalId = id;
    }
    if (id === 'overrides-modal') refreshMaintenanceUi(true);
  }
  function closeM(id) {
    if (document.getElementById(id)) document.getElementById(id).classList.remove('open');
    if (uiState.openModalId === id) uiState.openModalId = null;
    if (id === 'overrides-modal') uiState.maintenanceDirty = false;
    flushDeferredRefreshes();
  }
  function toggleMaintenance() {
    var toggle = document.getElementById('maint-tsw');
    if (!toggle) return;
    toggle.classList.toggle('on');
    syncMaintenanceDraftFromInputs();
    refreshMaintenanceUi();
  }
  function toggleScheduleMaintenance() {
    var toggle = document.getElementById('maint-auto-toggle');
    if (!toggle) return;
    toggle.classList.toggle('on');
    syncMaintenanceDraftFromInputs();
    refreshMaintenanceUi();
  }
  function toggleRpFreeze() {
    var toggle = document.getElementById('rp-freeze-toggle');
    if (!toggle) return;
    toggle.classList.toggle('on');
    syncMaintenanceDraftFromInputs();
  }
  function syncOverrideStudents() {
    var select = document.getElementById('override-student');
    if (!select) return;
    var current = select.value;
    var options = students().slice().sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || '')); }).map(function (student) {
      return '<option value="' + esc(student.id) + '">' + esc(student.name + ' · ' + student.email) + '</option>';
    }).join('');
    select.innerHTML = '<option value="">select student</option>' + options;
    if (current && Array.from(select.options).some(function (option) { return option.value === current; })) {
      select.value = current;
    }
  }
  function refreshMaintenanceUi(forceSync) {
    if (!document.getElementById('maint-status-pill')) return;
    const liveConfig = maintenanceSettings();
    const isEditingModal = uiState.openModalId === 'overrides-modal';
    const config = isEditingModal && !forceSync && uiState.maintenanceDirty ? getMaintenanceDraft() : cloneMaintenanceConfig(liveConfig);
    if (isEditingModal && (forceSync || !uiState.maintenanceDirty)) {
      uiState.maintenanceDraft = cloneMaintenanceConfig(liveConfig);
    }
    const state = resolveMaintenance(config);
    const summary = maintenanceWindow(config);
    var dateInput = document.getElementById('maint-date');
    var startInput = document.getElementById('maint-start');
    var endInput = document.getElementById('maint-end');
    var messageInput = document.getElementById('maint-message');
    var manualToggle = document.getElementById('maint-tsw');
    var scheduleToggle = document.getElementById('maint-auto-toggle');
    var rpFreezeToggle = document.getElementById('rp-freeze-toggle');
    var scheduleSummary = document.getElementById('maint-schedule-summary');
    var statusPill = document.getElementById('maint-status-pill');
    var infoBox = document.getElementById('maint-info-box');
    var infoText = document.getElementById('maint-info-text');
    var autoLabel = document.getElementById('maint-auto-label');
    var scNormal = document.getElementById('sc-normal');
    var scMaint = document.getElementById('sc-maint');
    var scMaintReason = document.getElementById('sc-maint-reason');
    var scNormalSub = document.getElementById('sc-normal-sub');
    var sidebarCard = document.getElementById('sidebar-sys-card');
    var sidebarMaintOffBtn = document.getElementById('sidebar-maint-off-btn');
    var nextWindowInfo = document.getElementById('next-window-info');
    if (dateInput) dateInput.value = config.scheduleDate || '';
    if (startInput) startInput.value = config.startTime || '';
    if (endInput) endInput.value = config.endTime || '';
    if (messageInput) messageInput.value = config.maintenanceMessage || '';
    if (manualToggle) manualToggle.classList.toggle('on', !!config.maintenanceManualEnabled);
    if (scheduleToggle) scheduleToggle.classList.toggle('on', config.maintenanceScheduleEnabled === true);
    if (rpFreezeToggle) rpFreezeToggle.classList.toggle('on', config.rpFreezeEnabled === true);
    if (scheduleSummary) scheduleSummary.textContent = summary ? formatDate(summary.start) + ' to ' + new Date(summary.end).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'No maintenance window scheduled yet.';
    if (statusPill) {
      statusPill.textContent = config.statusLabel || state.status;
      statusPill.style.background = state.active ? 'rgba(217,119,0,0.12)' : (state.status === 'Scheduled' ? 'rgba(0,85,204,0.1)' : 'rgba(40,167,69,0.1)');
      statusPill.style.color = state.active ? 'var(--orange)' : (state.status === 'Scheduled' ? 'var(--accent)' : 'var(--green)');
    }
    if (infoBox) infoBox.style.display = state.active ? 'block' : 'none';
    if (infoText) infoText.textContent = state.reason || 'maintenance mode is active.';
    if (autoLabel) autoLabel.textContent = state.active ? (state.source === 'manual' ? 'manual maintenance is blocking student access' : 'scheduled maintenance window is running') : (config.maintenanceScheduleEnabled ? 'scheduled maintenance window saved' : 'system is running normally');
    if (scNormal) scNormal.style.display = state.active ? 'none' : 'block';
    if (scMaint) scMaint.style.display = state.active ? 'block' : 'none';
    if (scMaintReason) scMaintReason.textContent = state.active ? state.reason : (scheduleSummary ? scheduleSummary.textContent : '');
    if (scNormalSub) scNormalSub.textContent = state.active ? state.reason : (scheduleSummary ? scheduleSummary.textContent : '');
    if (sidebarCard) sidebarCard.classList.toggle('maint-on', state.active);
    if (sidebarMaintOffBtn) sidebarMaintOffBtn.style.display = state.source === 'manual' ? '' : 'none';
    if (nextWindowInfo) nextWindowInfo.textContent = config.maintenanceScheduleEnabled && summary ? 'Saved window will block students automatically at the configured time.' : 'Scheduled maintenance is currently off.';
    syncOverrideStudents();
  }
  async function saveSystemSettings() {
    return withPendingAction('save-system-settings', async function () {
      const draft = syncMaintenanceDraftFromInputs();
      const payload = {
        maintenanceManualEnabled: draft.maintenanceManualEnabled === true,
        maintenanceScheduleEnabled: draft.maintenanceScheduleEnabled === true,
        scheduleDate: draft.scheduleDate || '',
        startTime: draft.startTime || '',
        endTime: draft.endTime || '',
        maintenanceMessage: String(draft.maintenanceMessage || '').trim(),
        rpFreezeEnabled: draft.rpFreezeEnabled === true
      };
      const partial = payload.scheduleDate || payload.startTime || payload.endTime;
      if (partial && (!payload.scheduleDate || !payload.startTime || !payload.endTime)) return showToast('!', 'complete the maintenance date and time range', 'orange');
      if (partial && !maintenanceWindow(payload)) return showToast('!', 'end time must be after start time', 'orange');
      try {
        await api().saveSystemSettings(payload);
        uiState.maintenanceDirty = false;
        uiState.maintenanceDraft = cloneMaintenanceConfig(payload);
        closeM('overrides-modal');
        showToast('OK', 'maintenance settings saved', 'green');
      } catch (error) {
        console.error('Admin system settings save failed', { payload: payload, error: error });
        showToast('!', (error && error.message) || 'unable to save maintenance settings', 'red');
      }
    });
  }
  async function disableMaintenanceNow() {
    const config = maintenanceSettings();
    try {
      await api().saveSystemSettings({
        maintenanceManualEnabled: false,
        maintenanceScheduleEnabled: config.maintenanceScheduleEnabled === true,
        scheduleDate: config.scheduleDate || '',
        startTime: config.startTime || '',
        endTime: config.endTime || '',
        maintenanceMessage: config.maintenanceMessage || '',
        rpFreezeEnabled: config.rpFreezeEnabled === true
      });
      showToast('OK', 'manual maintenance disabled', 'green');
    } catch (error) {
      console.error('Admin disable maintenance failed', { config: config, error: error });
      showToast('!', (error && error.message) || 'unable to disable maintenance', 'red');
    }
  }
  async function applyStudentOverride() {
    return withPendingAction('apply-student-override', async function () {
      var uid = document.getElementById('override-student').value;
      var amount = Number(document.getElementById('override-rp').value || 0);
      var reason = document.getElementById('override-reason').value.trim();
      if (!uid) return showToast('!', 'select a student first', 'orange');
      if (!Number.isFinite(amount) || amount === 0) return showToast('!', 'enter a valid RP amount', 'orange');
      if (!reason) return showToast('!', 'enter a reason for the override', 'orange');
      try {
        await api().adjustStudentOverride({ uid: uid, amount: amount, reason: reason });
        document.getElementById('override-rp').value = '';
        document.getElementById('override-reason').value = '';
        showToast('OK', (amount > 0 ? '+' : '') + amount + ' RP applied immediately', amount > 0 ? 'green' : 'orange');
      } catch (error) {
        showToast('!', (error && error.message) || 'override failed', 'red');
      }
    });
  }
  async function exportData() {
    return withPendingAction('export-data', async function () {
      const format = document.getElementById('export-csv').checked ? 'csv' : (document.getElementById('export-json').checked ? 'json' : 'xlsx');
      const csvDataset = document.getElementById('export-csv-scans') && document.getElementById('export-csv-scans').checked ? 'scans' : 'students';
      const includeAllStudents = document.getElementById('export-all-students') ? document.getElementById('export-all-students').checked : false;
      const selectedStudentIds = getFilteredStudents().map(function (student) { return student.id; });
      try {
        const result = await api().exportData({ format: format, csvDataset: csvDataset, studentIds: selectedStudentIds, includeAllStudents: includeAllStudents });
        closeM('export-modal');
        showToast('OK', (result && result.message) || 'export downloaded', 'green');
      } catch (error) {
        showToast('!', (error && error.message) || 'export failed', 'red');
      }
    });
  }
  function initSyncPage() { buildDeptPills(); buildYearPills(); setSyncMode(syncMode); refreshSyncCard(); }
  function toggleStatusMenu(event, id) {
    if (event && event.stopPropagation) event.stopPropagation();
    openStatusMenuId = openStatusMenuId === id ? null : id;
    buildStudentsTable(document.getElementById('s-search') ? document.getElementById('s-search').value : '');
  }
  function closeStatusConfirmModal() { pendingStatusChange = null; closeM('status-confirm-modal'); }
  function openStatusConfirmModal(student, nextStatus) {
    pendingStatusChange = { id: student.id, nextStatus: nextStatus };
    document.getElementById('status-confirm-title').textContent = nextStatus === 'inactive' ? 'Mark student as inactive?' : 'Mark student as active?';
    document.getElementById('status-confirm-body').textContent = nextStatus === 'inactive' ? 'This student will be signed out and blocked from the student app until reactivated.' : 'This student will be allowed to sign in and use the student app again.';
    document.getElementById('status-confirm-btn').textContent = nextStatus === 'inactive' ? 'confirm inactive' : 'confirm active';
    document.getElementById('status-confirm-btn').style.background = nextStatus === 'inactive' ? 'var(--red)' : 'var(--accent)';
    openM('status-confirm-modal');
  }
  async function performStatusChange(id, nextStatus) {
    await api().setStudentStatus(id, nextStatus);
    openStatusMenuId = null;
    buildStudentsTable(document.getElementById('s-search') ? document.getElementById('s-search').value : '');
    showToast('OK', nextStatus === 'inactive' ? 'student marked inactive' : 'student reactivated', 'green');
  }
  async function setStudentStatus(id, nextStatus) {
    const student = students().find(function (entry) { return entry.id === id; });
    if (!student) return showToast('!', 'student not found', 'red');
    const normalized = String(nextStatus || '').trim().toLowerCase();
    if (normalized === String(student.accountStatus || '').toLowerCase()) return;
    if (normalized === 'inactive') return openStatusConfirmModal(student, normalized);
    try {
      await performStatusChange(id, normalized);
    } catch (error) {
      showToast('!', (error && error.message) || 'unable to update student status', 'red');
    }
  }
  async function confirmStatusChange() {
    return withPendingAction('confirm-status-change', async function () {
      if (!pendingStatusChange) return;
      try {
        await performStatusChange(pendingStatusChange.id, pendingStatusChange.nextStatus);
        closeStatusConfirmModal();
      } catch (error) {
        console.error('Admin confirm status change failed', { pendingStatusChange: pendingStatusChange, error: error });
        showToast('!', (error && error.message) || 'unable to update student status', 'red');
      }
    });
  }

  document.querySelectorAll('.moverlay').forEach(function (overlay) {
    on(overlay, 'click', function (event) {
      if (event.target === overlay) {
        if (overlay.id === 'status-confirm-modal') closeStatusConfirmModal();
        else closeM(overlay.id);
      }
    });
  });
  on(document, 'keydown', function (event) {
    if (event.key === 'Escape' || event.key === 'Esc') {
      if (uiState.openModalId === 'status-confirm-modal') closeStatusConfirmModal();
      else if (uiState.openModalId) closeM(uiState.openModalId);
    }
  });
  on(document, 'click', function () {
    if (!openStatusMenuId) return;
    openStatusMenuId = null;
    buildStudentsTable(document.getElementById('s-search') ? document.getElementById('s-search').value : '');
  });

  if (window.__adminLastError) {
    showToast('!', window.__adminLastError, 'orange');
    window.__adminLastError = '';
  }
  setupExportModal();
  if (document.getElementById('today-chip')) document.getElementById('today-chip').textContent = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  buildStudentsTable('');
  buildNotifications();
  refreshCharts();
  refreshMaintenanceUi();
  refreshSyncCard();
  syncReloadUi();

  window.nav = nav;
  window.showToast = showToast;
  window.buildStudentsTable = buildStudentsTable;
  window.filterStudents = filterStudents;
  window.setStudentFilter = setStudentFilter;
  window.openM = openM;
  window.closeM = closeM;
  window.openViewModal = openViewModal;
  window.openEditModal = openEditModal;
  window.saveEdit = saveEdit;
  window.addStudentAction = addStudentAction;
  window.sendBroadcast = sendBroadcast;
  window.deleteBroadcast = deleteBroadcast;
  window.deleteMsg = deleteBroadcast;
  window.setDept = setDept;
  window.setYear = setYear;
  window.setSyncMode = setSyncMode;
  window.applyPolicy = applyPolicy;
  window.runGlobalSync = runGlobalSync;
  window.refreshSyncCard = refreshSyncCard;
  window.markAllRead = markAllRead;
  window.buildNotifications = buildNotifications;
  window.buildAlerts = buildAlerts;
  window.refreshCharts = refreshCharts;
  window.buildHeatmap = buildHeatmap;
  window.updateDarkBars = buildDarkBars;
  window.refreshStudentModal = renderStudentModal;
  window.refreshScanHistory = renderStudentModal;
  window.toggleStatusMenu = toggleStatusMenu;
  window.setStudentStatus = setStudentStatus;
  window.openStatusConfirmModal = openStatusConfirmModal;
  window.closeStatusConfirmModal = closeStatusConfirmModal;
  window.confirmStatusChange = confirmStatusChange;
  window.toggleMaintenance = toggleMaintenance;
  window.toggleScheduleMaintenance = toggleScheduleMaintenance;
  window.toggleRpFreeze = toggleRpFreeze;
  window.refreshMaintenanceUi = refreshMaintenanceUi;
  window.initMaintModal = refreshMaintenanceUi;
  window.saveSystemSettings = saveSystemSettings;
  window.disableMaintenanceNow = disableMaintenanceNow;
  window.applyStudentOverride = applyStudentOverride;
  window.exportData = exportData;
  window.initSyncPage = initSyncPage;
  window.manualReload = manualReload;
  window.syncReloadUi = syncReloadUi;
  window.__adminQueueStudentsRefresh = function () { queueRefresh('students', function () { buildStudentsTable(document.getElementById('s-search') ? document.getElementById('s-search').value : ''); }, { deferWhenModal: true }); };
  window.__adminQueueChartsRefresh = function () { queueRefresh('charts', refreshCharts, { deferWhenModal: true }); };
  window.__adminQueueNotificationsRefresh = function () { queueRefresh('notifications', buildNotifications, { deferWhenModal: true }); };
  window.__adminQueueMaintenanceRefresh = function () { queueRefresh('maintenance', refreshMaintenanceUi); };
  window.__adminQueueSyncRefresh = function () { queueRefresh('sync', refreshSyncCard, { deferWhenModal: true }); };
  window.__adminQueueStudentModalRefresh = function () { queueRefresh('student-modal', renderStudentModal); };
  window.__adminQueueReloadRefresh = function () { queueRefresh('reload-ui', syncReloadUi, { deferWhenModal: true }); };
  window.__adminCleanup = function () {
    while (cleanupFns.length) {
      try {
        cleanupFns.pop()();
      } catch (error) {
        console.error('Admin cleanup listener failed', error);
      }
    }
    uiState.deferredRefreshes = {};
    window.__adminMaintenanceBindingsReady = false;
  };
  } catch (e) {
    console.error('ADMIN SCRIPT ERROR:', e);
  }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdmin, { once: true });
  } else {
    initAdmin();
  }
})();
  `;

  document.body.appendChild(script);
}
