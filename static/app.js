const API = '';

// ── State & chart refs declared FIRST so theme IIFE can safely reference them ──
const state = { uploaded: false, analyzed: false, insights: false };
let corrChartInst = null;
let anomalyChartInst = null;

// ── Theme ─────────────────────────────────────────────────────────────────────
const DARK_CHART = { tick: '#8892a4', grid: '#2e3250', legend: '#8892a4', border: '#1a1d27' };
const LIGHT_CHART = { tick: '#6b7280', grid: '#dde1ee', legend: '#6b7280', border: '#ffffff' };

function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function getChartOpts() {
  return isDark() ? DARK_CHART : LIGHT_CHART;
}

function applyTheme(dark) {
  if (dark) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  const icon = document.getElementById('themeIcon');
  if (icon) icon.textContent = dark ? '☀️' : '🌙';
  localStorage.setItem('theme', dark ? 'dark' : 'light');
  if (corrChartInst) updateChartColors(corrChartInst);
  if (anomalyChartInst) updateChartColors(anomalyChartInst);
}

function updateChartColors(chart) {
  const o = getChartOpts();
  if (chart.config.type === 'bar') {
    chart.options.plugins.legend.labels.color = o.legend;
    chart.options.scales.x.ticks.color = o.tick;
    chart.options.scales.x.grid.color = o.grid;
    chart.options.scales.y.ticks.color = o.tick;
    chart.options.scales.y.grid.color = o.grid;
  } else {
    chart.options.plugins.legend.labels.color = o.legend;
    chart.data.datasets[0].borderColor = o.border;
  }
  chart.update();
}

// Init: sync icon with whatever the inline <head> script already set
(function initTheme() {
  const saved = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = saved === 'dark' || (!saved && prefersDark);
  // Don't re-set the attribute (inline script already did it), just sync the icon
  const icon = document.getElementById('themeIcon');
  if (icon) icon.textContent = shouldBeDark ? '☀️' : '🌙';
})();

document.getElementById('themeToggle').addEventListener('click', () => {
  applyTheme(!isDark());
});

// ── Helpers ───────────────────────────────────────────────────────────────────
function sessionId() {
  const val = document.getElementById('sessionId').value.trim();
  if (!val) {
    showToast('Please enter a workspace ID at the top before continuing.', 'err');
    document.getElementById('sessionId').focus();
    return null;
  }
  return val;
}

function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type}`;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.className = 'toast hidden', 3500);
}

function setInlineStatus(id, msg, type = '') {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.className = `inline-status ${type}`;
}

function setBlockStatus(id, msg, type = '') {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.className = `block-status ${type}`;
}

function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.step-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(name).classList.add('active');
  document.querySelector(`.step-btn[data-section="${name}"]`).classList.add('active');
}

// ── Workflow Step Locking ─────────────────────────────────────────────────────
const UNLOCK_AFTER = { analyze: 'uploaded', insights: 'analyzed', simulate: 'analyzed', chat: 'analyzed' };

function unlockStep(name) {
  const btn = document.querySelector(`.step-btn[data-section="${name}"]`);
  if (btn) {
    btn.classList.remove('locked');
    document.getElementById(`badge-${name}`).classList.add('visible');
  }
}

function markDone(name) {
  const btn = document.querySelector(`.step-btn[data-section="${name}"]`);
  if (btn) btn.classList.add('done');
}

// ── Navigation ────────────────────────────────────────────────────────────────
document.querySelectorAll('.step-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.classList.contains('locked')) {
      const needs = UNLOCK_AFTER[btn.dataset.section];
      const msgs = {
        uploaded: 'Upload a file first (Step 1) to unlock this step.',
        analyzed: 'Run the analysis first (Step 2) to unlock this step.',
      };
      showToast(msgs[needs] || 'Complete the previous step first.', 'err');
      return;
    }
    showSection(btn.dataset.section);
  });
});

// ── Share Report ─────────────────────────────────────────────────────────────
document.getElementById('shareBtn').addEventListener('click', () => {
  const sid = sessionId();
  if (!sid) return;
  const url = `${window.location.origin}/report/${encodeURIComponent(sid)}`;
  navigator.clipboard.writeText(url).then(() => {
    showToast('Report link copied to clipboard!', 'ok');
  }).catch(() => {
    prompt('Copy this link:', url);
  });
});

// ── New File ──────────────────────────────────────────────────────────────────
document.getElementById('newFileBtn').addEventListener('click', () => {
  resetFileUpload();
});

function resetFileUpload() {
  // Reset state
  state.uploaded = false;
  state.analyzed = false;
  state.insights = false;
  selectedFile = null;
  previewColumns = [];

  // Reset file input
  fileInput.value = '';
  document.getElementById('filePreview').classList.add('hidden');
  document.getElementById('uploadBtn').disabled = true;
  setInlineStatus('uploadStatus', '');

  // Hide preview & recent
  document.getElementById('previewWrap').classList.add('hidden');
  document.getElementById('previewMeta').innerHTML = '';
  document.getElementById('previewTable').innerHTML = '';
  document.getElementById('anomalyLegend').style.display = 'none';

  // Reset step buttons
  document.querySelectorAll('.step-btn').forEach(b => {
    b.classList.remove('done', 'active');
    if (b.dataset.section !== 'upload') b.classList.add('locked');
  });
  document.querySelectorAll('.step-badge').forEach(b => b.classList.remove('visible'));

  // Reset analyze section
  document.getElementById('analyzeResults').classList.add('hidden');
  document.getElementById('analyzeEmpty').style.display = '';
  setBlockStatus('analyzeStatus', '');
  document.getElementById('analyzeStatus').classList.add('hidden');
  if (corrChartInst) { corrChartInst.destroy(); corrChartInst = null; }
  if (anomalyChartInst) { anomalyChartInst.destroy(); anomalyChartInst = null; }
  document.getElementById('corrChartWrap').style.display = 'none';
  document.getElementById('anomalyChartWrap').style.display = 'none';

  // Reset insights
  document.getElementById('insightsResult').classList.add('hidden');
  document.getElementById('insightsEmpty').style.display = '';
  setBlockStatus('insightsStatus', '');
  document.getElementById('insightsStatus').classList.add('hidden');
  document.getElementById('exportBtn').style.display = 'none';

  // Reset simulate
  document.getElementById('simResults').classList.add('hidden');
  document.getElementById('simEmpty').style.display = '';
  document.getElementById('simColumn').innerHTML = '<option value="">— select a column —</option>';
  document.getElementById('simFactor').value = '';
  setInlineStatus('simStatus', '');

  // Reset chat
  document.getElementById('chatWindow').innerHTML = `
    <div class="chat-msg ai welcome-msg">
      <span class="ai-avatar">🤖</span>
      <div class="msg-bubble">Hi! Upload a file and run the analysis to get started. I'll be ready to answer questions about your data.</div>
    </div>`;
  document.getElementById('chatSuggestions').style.display = '';
  document.getElementById('chatInput').value = '';

  // Reset filter
  document.getElementById('filterResults').classList.add('hidden');
  document.getElementById('filterEmpty').style.display = '';
  document.getElementById('filterInput').value = '';
  setInlineStatus('filterStatus', '');

  // Hide share and new file buttons
  document.getElementById('shareBtn').style.display = 'none';
  document.getElementById('newFileBtn').style.display = 'none';

  // Navigate to upload
  showSection('upload');
  document.querySelector('.step-btn[data-section="upload"]').classList.add('active');
  showToast('Ready for a new file. Upload a file to begin.', 'ok');
}

// ── Recent Projects ───────────────────────────────────────────────────────────
async function loadRecentProjects() {
  try {
    const res = await fetch(`${API}/sessions`);
    const list = await res.json();
    if (!list.length) return;

    const wrap = document.getElementById('recentWrap');
    const container = document.getElementById('recentList');
    wrap.classList.remove('hidden');

    container.innerHTML = list.slice(0, 5).map(s => {
      const date = new Date(s.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      const filename = s.filename || 'No file';
      return `
        <button class="recent-item" data-sid="${escHtml(s.session_id)}">
          <span class="recent-icon">📁</span>
          <div class="recent-info">
            <div class="recent-name">${escHtml(s.session_id)}</div>
            <div class="recent-meta">${escHtml(filename)} · Last updated ${date}</div>
          </div>
          <span class="recent-arrow">›</span>
        </button>`;
    }).join('');

    container.querySelectorAll('.recent-item').forEach(btn => {
      btn.addEventListener('click', () => restoreSession(btn.dataset.sid));
    });
  } catch (_) { /* silently skip if sessions endpoint fails */ }
}

async function restoreSession(sid) {
  document.getElementById('sessionId').value = sid;
  document.getElementById('sessionHint').textContent = '✓';
  document.getElementById('sessionHint').style.color = 'var(--success)';

  showToast(`Restoring workspace “${sid}”…`, '');

  try {
    // Load preview to check if data exists
    const res = await fetch(`${API}/preview?session_id=${encodeURIComponent(sid)}`);
    if (!res.ok) { showToast('Could not restore session — data may have been cleared.', 'err'); return; }

    state.uploaded = true;
    markDone('upload');
    unlockStep('analyze'); document.getElementById('newFileBtn').style.display = 'inline-flex'; await loadPreview(sid);

    // Check if analysis exists
    const aRes = await fetch(`${API}/export?session_id=${encodeURIComponent(sid)}`);
    if (aRes.ok || aRes.status === 200) {
      state.analyzed = true;
      markDone('analyze');
      unlockStep('insights');
      unlockStep('simulate');
      unlockStep('chat');
      document.getElementById('shareBtn').style.display = 'inline-flex';
    }

    showSection('upload');
    showToast(`Workspace “${sid}” restored!`, 'ok');
  } catch (err) {
    showToast(`Could not restore: ${err.message}`, 'err');
  }
}

// Load recent projects on page load
loadRecentProjects();

// ── Session ID hint ───────────────────────────────────────────────────────────
const sessionInput = document.getElementById('sessionId');
const sessionHint = document.getElementById('sessionHint');
sessionInput.addEventListener('input', () => {
  sessionHint.textContent = sessionInput.value.trim() ? '✓' : '';
  sessionHint.style.color = 'var(--success)';
});

// ══ STEP 1: UPLOAD ════════════════════════════════════════════════════════════
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
let selectedFile = null;
let previewColumns = [];

// ── Data Preview ─────────────────────────────────────────────────────────────
async function loadPreview(sid) {
  const wrap = document.getElementById('previewWrap');
  wrap.classList.remove('hidden');

  // Show skeleton while loading
  document.getElementById('previewMeta').innerHTML = '';
  document.getElementById('previewTable').innerHTML = `
    <div class="skeleton-table">
      ${[...Array(4)].map(() => `
        <div class="skeleton-row">
          ${[...Array(5)].map(() => `<div class="skeleton-cell"></div>`).join('')}
        </div>`).join('')}
    </div>`;

  try {
    const res = await fetch(`${API}/preview?session_id=${encodeURIComponent(sid)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Preview failed');

    previewColumns = data.columns;
    renderPreviewTable(data);
    populateSimColumns(data.columns, data.col_types);
  } catch (err) {
    document.getElementById('previewTable').innerHTML =
      `<p style="color:var(--danger);padding:16px">Could not load preview: ${err.message}</p>`;
  }
}

function renderPreviewTable({ columns, col_types, rows, row_indexes, total_rows }) {
  // Column type badges
  const typeIcons = { number: '🔢', text: '🔤', date: '📅' };
  document.getElementById('previewMeta').innerHTML =
    columns.map(c => `
      <span class="preview-badge ${col_types[c]}">
        ${typeIcons[col_types[c]] || ''} ${c}
      </span>`).join('');

  // Table
  let html = '<thead><tr>' + columns.map(c => `<th>${escHtml(c)}</th>`).join('') + '</tr></thead><tbody>';
  rows.forEach((row, index) => {
    const rowIndex = row_indexes?.[index] ?? index;
    html += `<tr data-row-index="${rowIndex}">` + columns.map(c => `<td>${escHtml(row[c] ?? '—')}</td>`).join('') + '</tr>';
  });
  html += '</tbody>';

  const tableWrap = document.createElement('div');
  tableWrap.className = 'sim-results-wrap';
  tableWrap.innerHTML = `
    <div class="sim-results-header">📋 ${total_rows.toLocaleString()} total rows · ${columns.length} columns</div>
    <div class="table-wrap"><table>${html}</table></div>`;

  const container = document.getElementById('previewTable');
  container.innerHTML = '';
  container.appendChild(tableWrap);
}

function populateSimColumns(columns, col_types) {
  const sel = document.getElementById('simColumn');
  sel.innerHTML = '<option value="">— select a column —</option>';
  columns.forEach(c => {
    if (col_types[c] === 'number') {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      sel.appendChild(opt);
    }
  });
}

// ── Export Report ─────────────────────────────────────────────────────────────
document.getElementById('exportBtn').addEventListener('click', () => {
  const sid = sessionId();
  if (!sid) return;
  const a = document.createElement('a');
  a.href = `${API}/export?session_id=${encodeURIComponent(sid)}`;
  a.download = `report_${sid}.csv`;
  a.click();
  showToast('Report download started!', 'ok');
});

dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  setFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener('change', () => setFile(fileInput.files[0]));

function setFile(file) {
  if (!file) return;
  const allowed = ['.csv', '.xlsx', '.xls'];
  const ext = '.' + file.name.split('.').pop().toLowerCase();
  if (!allowed.includes(ext)) {
    showToast('Unsupported file type. Please upload a .csv, .xlsx, or .xls file.', 'err');
    return;
  }
  selectedFile = file;
  document.getElementById('fileName').textContent = file.name;
  document.getElementById('fileSize').textContent = `${(file.size / 1024).toFixed(1)} KB`;
  document.getElementById('filePreview').classList.remove('hidden');
  document.getElementById('uploadBtn').disabled = false;
  setInlineStatus('uploadStatus', '');
}

document.getElementById('removeFile').addEventListener('click', () => {
  selectedFile = null;
  fileInput.value = '';
  document.getElementById('filePreview').classList.add('hidden');
  document.getElementById('uploadBtn').disabled = true;
  setInlineStatus('uploadStatus', '');
});

document.getElementById('uploadBtn').addEventListener('click', async () => {
  const sid = sessionId();
  if (!sid) return;

  const btn = document.getElementById('uploadBtn');
  btn.disabled = true;
  btn.textContent = 'Uploading…';
  setInlineStatus('uploadStatus', '⏳ Uploading your file…', 'loading');

  const form = new FormData();
  form.append('file', selectedFile);
  form.append('session_id', sid);

  try {
    const res = await fetch(`${API}/upload`, { method: 'POST', body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Upload failed');

    state.uploaded = true;
    setInlineStatus('uploadStatus', '✅ File uploaded successfully!', 'ok');
    markDone('upload');
    unlockStep('analyze');
    document.getElementById('newFileBtn').style.display = 'inline-flex';
    showToast('File uploaded! Now run the analysis in Step 2.', 'ok');
    await loadPreview(sid);
    setTimeout(() => showSection('analyze'), 1800);
  } catch (err) {
    setInlineStatus('uploadStatus', `❌ ${err.message}`, 'err');
    showToast(err.message, 'err');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon">⬆</span> Upload File';
  }
});

// ══ STEP 2: ANALYZE ═══════════════════════════════════════════════════════════
document.getElementById('analyzeBtn').addEventListener('click', async () => {
  const sid = sessionId();
  if (!sid) return;

  const btn = document.getElementById('analyzeBtn');
  btn.disabled = true;
  btn.textContent = 'Analyzing…';
  setBlockStatus('analyzeStatus', '⏳ Scanning your data for patterns, missing values, and anomalies…', 'loading');
  document.getElementById('analyzeEmpty').style.display = 'none';

  try {
    const res = await fetch(`${API}/analyze?session_id=${encodeURIComponent(sid)}`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Analysis failed');

    state.analyzed = true;
    setBlockStatus('analyzeStatus', '✅ Analysis complete — scroll down to see your results.', 'ok');
    markDone('analyze');
    unlockStep('insights');
    unlockStep('simulate');
    unlockStep('chat');
    document.getElementById('shareBtn').style.display = 'inline-flex';
    document.getElementById('newFileBtn').style.display = 'inline-flex';
    renderAnalysis(data);
    highlightAnomalyRows(data.anomalies);
    showToast('Analysis done! Check your results below.', 'ok');
  } catch (err) {
    setBlockStatus('analyzeStatus', `❌ ${err.message}`, 'err');
    showToast(err.message, 'err');
    document.getElementById('analyzeEmpty').style.display = '';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon">▶</span> Run Analysis';
  }
});

function highlightAnomalyRows(anomalies) {
  if (!anomalies || !anomalies.length) return;
  const anomalyIndexes = new Set(anomalies.map(a => Number(a.index)));
  const table = document.querySelector('#previewTable table');
  if (!table) return;
  const rows = table.querySelectorAll('tbody tr');
  let highlighted = 0;
  rows.forEach(tr => {
    const rowIndex = Number(tr.dataset.rowIndex);
    if (anomalyIndexes.has(rowIndex)) {
      tr.classList.add('anomaly-row');
      tr.title = 'This row contains an anomaly';
      highlighted++;
    }
  });
  if (highlighted > 0) {
    document.getElementById('anomalyLegend').style.display = 'inline';
  }
}

function renderAnalysis({ summary, correlations, anomalies }) {
  document.getElementById('analyzeResults').classList.remove('hidden');

  document.getElementById('kpiGrid').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Total Rows</div>
      <div class="kpi-value">${summary.rows.toLocaleString()}</div>
      <div class="kpi-sub">data records in your file</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Columns</div>
      <div class="kpi-value">${summary.columns.length}</div>
      <div class="kpi-sub">${summary.columns.slice(0, 4).join(', ')}${summary.columns.length > 4 ? ` +${summary.columns.length - 4} more` : ''}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Missing Values</div>
      <div class="kpi-value" style="color:var(--warn)">${Object.values(summary.missing).reduce((a, b) => a + b, 0)}</div>
      <div class="kpi-sub">empty cells across all columns</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Anomalies Found</div>
      <div class="kpi-value" style="color:var(--danger)">${Array.isArray(anomalies) ? anomalies.length : 0}</div>
      <div class="kpi-sub">unusual or outlier rows detected</div>
    </div>
  `;

  renderCorrChart(correlations);
  renderAnomalyChart(anomalies, summary.columns);
}

function renderCorrChart(correlations) {
  const cols = Object.keys(correlations);
  if (!cols.length) return;
  const o = getChartOpts();

  document.getElementById('corrChartWrap').style.display = 'block';
  if (corrChartInst) corrChartInst.destroy();
  corrChartInst = new Chart(document.getElementById('corrChart'), {
    type: 'bar',
    data: {
      labels: cols,
      datasets: cols.map((col, i) => ({
        label: col,
        data: cols.map(c => +(correlations[col][c] ?? 0).toFixed(2)),
        backgroundColor: `hsl(${(i * 47) % 360}, 65%, 58%)`,
        borderRadius: 4,
      }))
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: o.legend, font: { size: 11 } } } },
      scales: {
        x: { ticks: { color: o.tick }, grid: { color: o.grid } },
        y: { min: -1, max: 1, ticks: { color: o.tick }, grid: { color: o.grid } }
      }
    }
  });
}

function renderAnomalyChart(anomalies, columns) {
  if (!anomalies || !anomalies.length) return;
  const o = getChartOpts();

  const counts = anomalies.reduce((acc, anomaly) => {
    const column = anomaly.column || 'Anomalies';
    acc[column] = (acc[column] || 0) + 1;
    return acc;
  }, {});

  document.getElementById('anomalyChartWrap').style.display = 'block';
  if (anomalyChartInst) anomalyChartInst.destroy();
  anomalyChartInst = new Chart(document.getElementById('anomalyChart'), {
    type: 'doughnut',
    data: {
      labels: Object.keys(counts),
      datasets: [{
        data: Object.values(counts),
        backgroundColor: Object.keys(counts).map((_, i) => `hsl(${(i * 53) % 360}, 60%, 58%)`),
        borderWidth: 2,
        borderColor: o.border
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: o.legend, font: { size: 11 } } } }
    }
  });
}

// ══ STEP 3: INSIGHTS ══════════════════════════════════════════════════════════
document.getElementById('insightsBtn').addEventListener('click', async () => {
  const sid = sessionId();
  if (!sid) return;

  const btn = document.getElementById('insightsBtn');
  btn.disabled = true;
  btn.textContent = 'Generating…';
  setBlockStatus('insightsStatus', '✨ The AI is reading your data and writing insights…', 'loading');
  document.getElementById('insightsEmpty').style.display = 'none';
  document.getElementById('insightsResult').classList.add('hidden');

  try {
    const res = await fetch(`${API}/insights?session_id=${encodeURIComponent(sid)}`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Failed to generate insights');

    state.insights = true;
    setBlockStatus('insightsStatus', '✅ Insights generated successfully.', 'ok');
    markDone('insights');
    document.getElementById('exportBtn').style.display = 'inline-flex';

    const el = document.getElementById('insightsResult');
    el.textContent = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
    el.classList.remove('hidden');
    showToast('AI insights are ready!', 'ok');
  } catch (err) {
    setBlockStatus('insightsStatus', `❌ ${err.message}`, 'err');
    showToast(err.message, 'err');
    document.getElementById('insightsEmpty').style.display = '';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon">✨</span> Generate Insights';
  }
});

// ══ STEP 4: SIMULATE ══════════════════════════════════════════════════════════
document.querySelectorAll('.preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    document.getElementById('simFactor').value = btn.dataset.val;
  });
});

document.getElementById('simFactor').addEventListener('input', () => {
  document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('selected'));
});

document.getElementById('simBtn').addEventListener('click', async () => {
  const sid = sessionId();
  if (!sid) return;
  const column = document.getElementById('simColumn').value;
  const factor = parseFloat(document.getElementById('simFactor').value);

  if (!column) {
    showToast('Please select a column to simulate.', 'err');
    document.getElementById('simColumn').focus();
    return;
  }
  if (isNaN(factor) || factor <= 0) {
    showToast('Please enter a valid factor (e.g. 1.2 for +20%).', 'err');
    document.getElementById('simFactor').focus();
    return;
  }

  const btn = document.getElementById('simBtn');
  btn.disabled = true;
  btn.textContent = 'Running…';
  setInlineStatus('simStatus', '⏳ Running simulation…', 'loading');
  document.getElementById('simEmpty').style.display = 'none';
  document.getElementById('simResults').classList.add('hidden');

  try {
    const url = `${API}/simulate?session_id=${encodeURIComponent(sid)}&column=${encodeURIComponent(column)}&factor=${factor}`;
    const res = await fetch(url, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Simulation failed');

    setInlineStatus('simStatus', `✅ Showing projected stats if "${column}" is multiplied by ${factor}×`, 'ok');
    markDone('simulate');
    renderSimTable(data, column, factor);
    showToast('Simulation complete!', 'ok');
  } catch (err) {
    setInlineStatus('simStatus', `❌ ${err.message}`, 'err');
    showToast(err.message, 'err');
    document.getElementById('simEmpty').style.display = '';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon">🔬</span> Run Simulation';
  }
});

function renderSimTable(data, column, factor) {
  const cols = Object.keys(data);
  if (!cols.length) return;
  const stats = Object.keys(data[cols[0]]);
  const pct = factor >= 1
    ? `+${((factor - 1) * 100).toFixed(0)}%`
    : `−${((1 - factor) * 100).toFixed(0)}%`;

  let html = `
    <div class="sim-results-wrap">
      <div class="sim-results-header">
        Projected statistics — <strong>"${escHtml(column)}"</strong> scaled by <strong>${factor}× (${pct})</strong>
      </div>
      <div class="table-wrap">
        <table><thead><tr><th>Statistic</th>`;
  cols.forEach(c => html += `<th>${escHtml(c)}</th>`);
  html += '</tr></thead><tbody>';
  stats.forEach(s => {
    html += `<tr><td>${escHtml(s)}</td>`;
    cols.forEach(c => html += `<td>${escHtml(data[c][s] != null ? (+data[c][s]).toFixed(3) : '—')}</td>`);
    html += '</tr>';
  });
  html += '</tbody></table></div></div>';

  const el = document.getElementById('simResults');
  el.innerHTML = html;
  el.classList.remove('hidden');
}

// ══ STEP 5: CHAT ══════════════════════════════════════════════════════════════
document.querySelectorAll('.suggestion-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.getElementById('chatInput').value = chip.dataset.msg;
    sendChat();
  });
});

document.getElementById('chatSend').addEventListener('click', sendChat);
document.getElementById('chatInput').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); }
});

async function sendChat() {
  const sid = sessionId();
  if (!sid) return;
  const input = document.getElementById('chatInput');
  const msg = input.value.trim();
  if (!msg) return;

  document.getElementById('chatSuggestions').style.display = 'none';
  appendChat(msg, 'user');
  input.value = '';

  const typingEl = appendTyping();

  try {
    const url = `${API}/chat?session_id=${encodeURIComponent(sid)}&message=${encodeURIComponent(msg)}`;
    const res = await fetch(url, { method: 'POST' });
    const data = await res.json();
    typingEl.remove();
    if (!res.ok) throw new Error(data.detail || 'Chat error');

    appendChat(typeof data === 'string' ? data : JSON.stringify(data, null, 2), 'ai');
    markDone('chat');
  } catch (err) {
    typingEl.remove();
    appendChat(`Sorry, something went wrong: ${err.message}`, 'ai');
  }
}

function appendChat(text, role) {
  const win = document.getElementById('chatWindow');
  const div = document.createElement('div');
  div.className = `chat-msg ${role}`;
  div.innerHTML = role === 'ai'
    ? `<span class="ai-avatar">🤖</span><div class="msg-bubble">${escHtml(text)}</div>`
    : `<div class="msg-bubble">${escHtml(text)}</div>`;
  win.appendChild(div);
  win.scrollTop = win.scrollHeight;
  return div;
}

function appendTyping() {
  const win = document.getElementById('chatWindow');
  const div = document.createElement('div');
  div.className = 'chat-msg ai typing-indicator';
  div.innerHTML = `
    <span class="ai-avatar">🤖</span>
    <div class="msg-bubble">
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    </div>`;
  win.appendChild(div);
  win.scrollTop = win.scrollHeight;
  return div;
}

function escHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
}

// ══ CHAT / FILTER TABS ══════════════════════════════════════════════════════
document.getElementById('tabChat').addEventListener('click', () => switchTab('chat'));
document.getElementById('tabFilter').addEventListener('click', () => switchTab('filter'));

function switchTab(tab) {
  const isChat = tab === 'chat';
  document.getElementById('chatPanel').style.display = isChat ? '' : 'none';
  document.getElementById('filterPanel').style.display = isChat ? 'none' : '';
  document.getElementById('tabChat').classList.toggle('active-tab', isChat);
  document.getElementById('tabChat').classList.toggle('btn-secondary', !isChat);
  document.getElementById('tabFilter').classList.toggle('active-tab', !isChat);
  document.getElementById('tabFilter').classList.toggle('btn-secondary', isChat);
}

// ══ FILTER ═════════════════════════════───────────────────────────────────
document.getElementById('filterBtn').addEventListener('click', runFilter);
document.getElementById('filterInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') runFilter();
});

async function runFilter() {
  const sid = sessionId();
  if (!sid) return;
  const query = document.getElementById('filterInput').value.trim();
  if (!query) {
    showToast('Please describe what rows you want to see.', 'err');
    return;
  }

  const btn = document.getElementById('filterBtn');
  btn.disabled = true;
  btn.textContent = 'Filtering…';
  setInlineStatus('filterStatus', '⏳ Translating your query…', 'loading');
  document.getElementById('filterEmpty').style.display = 'none';
  document.getElementById('filterResults').classList.add('hidden');

  try {
    const url = `${API}/filter?session_id=${encodeURIComponent(sid)}&query=${encodeURIComponent(query)}`;
    const res = await fetch(url, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Filter failed');

    setInlineStatus('filterStatus', `✅ Found ${data.count.toLocaleString()} matching rows`, 'ok');
    renderFilterResults(data);
  } catch (err) {
    setInlineStatus('filterStatus', `❌ ${err.message}`, 'err');
    document.getElementById('filterEmpty').style.display = '';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon">🔍</span> Filter';
  }
}

function renderFilterResults({ expr, rows, count, columns }) {
  if (!rows.length) {
    document.getElementById('filterEmpty').style.display = '';
    return;
  }
  const cols = columns || Object.keys(rows[0]);
  let html = `
    <div class="sim-results-wrap">
      <div class="sim-results-header">
        🔍 ${count.toLocaleString()} rows matched
        <span class="filter-expr">${escHtml(expr)}</span>
        ${count > 50 ? '<span style="color:var(--muted);font-weight:400"> · showing first 50</span>' : ''}
      </div>
      <div class="table-wrap">
        <table><thead><tr>${cols.map(c => `<th>${escHtml(c)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(r => `<tr>${cols.map(c => `<td>${escHtml(r[c] ?? '—')}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    </div>`;

  const el = document.getElementById('filterResults');
  el.innerHTML = html;
  el.classList.remove('hidden');
}
