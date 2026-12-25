'use strict';
/* Vakeel Diary — offline-first case diary for Indian advocates.
   All data lives in localStorage on the user's device. No server, no account, no tracking. */

const STORE_KEY = 'vakeel-diary-cases-v1';
let cases = load();
let view = 'upcoming';
let editingId = null;

const $ = (s) => document.querySelector(s);

function load() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; }
  catch { return []; }
}
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(cases)); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

function todayISO() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function daysFromToday(iso) {
  const a = new Date(todayISO() + 'T00:00:00');
  const b = new Date(iso + 'T00:00:00');
  return Math.round((b - a) / 86400000);
}
function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
  });
}
function badgeFor(iso) {
  const d = daysFromToday(iso);
  if (d < 0) return { cls: 'overdue', text: `${-d} din pehle · date confirm karo` };
  if (d === 0) return { cls: 'today', text: 'AAJ hai ⚖️' };
  if (d === 1) return { cls: 'soon', text: 'Kal hai' };
  if (d <= 7) return { cls: 'soon', text: `${d} din baad` };
  return { cls: '', text: `${d} din baad` };
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function visibleCases() {
  const q = $('#search').value.trim().toLowerCase();
  let list = [...cases].sort((a, b) => a.nextDate.localeCompare(b.nextDate));
  if (view === 'upcoming') list = list.filter((c) => daysFromToday(c.nextDate) >= 0);
  if (view === 'today') list = list.filter((c) => daysFromToday(c.nextDate) === 0);
  if (view === 'overdue') list = list.filter((c) => daysFromToday(c.nextDate) < 0);
  if (q) list = list.filter((c) =>
    [c.title, c.caseNumber, c.cnr, c.court, c.client].join(' ').toLowerCase().includes(q));
  return list;
}

function render() {
  $('#statToday').textContent = cases.filter((c) => daysFromToday(c.nextDate) === 0).length;
  $('#statWeek').textContent = cases.filter((c) => { const d = daysFromToday(c.nextDate); return d >= 0 && d <= 7; }).length;
  $('#statOverdue').textContent = cases.filter((c) => daysFromToday(c.nextDate) < 0).length;
  $('#statTotal').textContent = cases.length;

  const list = visibleCases();
  $('#emptyState').hidden = list.length > 0;
  $('#caseList').innerHTML = list.map((c) => {
    const b = badgeFor(c.nextDate);
    const meta = [
      `📅 <strong>${fmtDate(c.nextDate)}</strong>`,
      c.court ? `🏛️ ${esc(c.court)}${c.courtNo ? ' · ' + esc(c.courtNo) : ''}` : '',
      c.caseNumber ? `<span class="muted">${esc(c.caseNumber)}</span>` : '',
      c.cnr ? `<span class="muted">CNR ${esc(c.cnr)}</span>` : '',
      c.stage ? `Stage: ${esc(c.stage)}` : '',
      c.client ? `Client: ${esc(c.client)}` : '',
      c.notes ? `📝 ${esc(c.notes)}` : ''
    ].filter(Boolean).join('<br>');
    return `<article class="case-card ${b.cls}">
      <div class="case-head"><h3>${esc(c.title)}</h3><span class="badge ${b.cls}">${b.text}</span></div>
      <p class="case-meta">${meta}</p>
      <div class="case-actions">
        <button class="btn" data-act="whatsapp" data-id="${c.id}">💬 Client ko WhatsApp</button>
        <button class="btn" data-act="copy" data-id="${c.id}">📋 Message copy</button>
        <button class="btn" data-act="edit" data-id="${c.id}">✏️ Edit / Nayi date</button>
        <button class="btn" data-act="delete" data-id="${c.id}">🗑️ Delete</button>
      </div>
    </article>`;
  }).join('');
}

function clientMessage(c) {
  return `Namaste ${c.client || ''} ji,\n` +
    `Aapke case "${c.title}"${c.caseNumber ? ' (' + c.caseNumber + ')' : ''} ki agli tareekh ` +
    `${fmtDate(c.nextDate)} hai${c.court ? ', ' + c.court : ''}${c.courtNo ? ', ' + c.courtNo : ''}.` +
    `${c.stage ? '\nUs din ' + c.stage + ' hai.' : ''}\n` +
    `Kripya samay par pahunchein aur apne kagzaat saath layein.\n— Aapke vakil`;
}

/* ---------- dialog ---------- */
const dialog = $('#caseDialog');
const form = $('#caseForm');

function openDialog(c) {
  editingId = c ? c.id : null;
  $('#dialogTitle').textContent = c ? 'Case edit karein / nayi date daalein' : 'Naya case';
  form.reset();
  $('#pasteText').value = '';
  $('#parseMsg').textContent = '';
  if (c) for (const k of ['title','caseNumber','cnr','court','courtNo','nextDate','stage','client','clientPhone','notes'])
    form.elements[k].value = c[k] || '';
  dialog.showModal();
}

$('#addBtn').addEventListener('click', () => openDialog(null));
$('#cancelBtn').addEventListener('click', () => dialog.close());

$('#parseBtn').addEventListener('click', () => {
  const r = window.VakeelParser.parseCourtMessage($('#pasteText').value);
  const filled = [];
  if (r.cnr) { form.elements.cnr.value = r.cnr; filled.push('CNR'); }
  if (r.caseNumber) { form.elements.caseNumber.value = r.caseNumber; filled.push('case number'); }
  if (r.nextDate) { form.elements.nextDate.value = r.nextDate; filled.push('next date ' + fmtDate(r.nextDate)); }
  if (r.court) { form.elements.court.value = r.court; filled.push('court'); }
  $('#parseMsg').textContent = filled.length
    ? '✅ Bhar diya: ' + filled.join(', ') + '. Baaki details check karke Save karein.'
    : 'Kuchh pehchan nahi paya — details haath se bhar dein.';
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  data.cnr = (data.cnr || '').toUpperCase().trim();
  if (editingId) {
    const i = cases.findIndex((c) => c.id === editingId);
    if (i >= 0) cases[i] = { ...cases[i], ...data };
  } else {
    cases.push({ id: uid(), createdAt: new Date().toISOString(), ...data });
  }
  save(); dialog.close(); render();
});

/* ---------- case actions ---------- */
$('#caseList').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const c = cases.find((x) => x.id === btn.dataset.id);
  if (!c) return;
  if (btn.dataset.act === 'edit') openDialog(c);
  if (btn.dataset.act === 'delete') {
    if (confirm(`"${c.title}" delete kar dein? Ye wapas nahi aayega.`)) {
      cases = cases.filter((x) => x.id !== c.id); save(); render();
    }
  }
  if (btn.dataset.act === 'copy') {
    await navigator.clipboard.writeText(clientMessage(c));
    btn.textContent = '✅ Copy ho gaya';
    setTimeout(render, 1500);
  }
  if (btn.dataset.act === 'whatsapp') {
    const phone = (c.clientPhone || '').replace(/\D/g, '');
    const num = phone.length === 10 ? '91' + phone : phone;
    const url = 'https://wa.me/' + num + '?text=' + encodeURIComponent(clientMessage(c));
    window.open(url, '_blank');
  }
});

/* ---------- tabs & search ---------- */
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
  t.classList.add('active');
  view = t.dataset.view;
  const isCheck = view === 'checklists';
  $('#casesSection').hidden = isCheck;
  $('#checklistSection').hidden = !isCheck;
  if (!isCheck) render();
}));
$('#search').addEventListener('input', render);

/* ---------- export / import ---------- */
function download(name, content, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
$('#exportJson').addEventListener('click', () =>
  download('vakeel-diary-backup.json', JSON.stringify(cases, null, 2), 'application/json'));

$('#importJson').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw new Error('bad file');
    if (confirm(`${data.length} case restore karein? Maujooda data badal jayega.`)) {
      cases = data; save(); render();
    }
  } catch { alert('Ye backup file sahi nahi lagti.'); }
  e.target.value = '';
});

$('#exportIcs').addEventListener('click', () => {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const events = cases.map((c) => {
    const d = c.nextDate.replace(/-/g, '');
    return ['BEGIN:VEVENT', `UID:${c.id}@vakeel-diary`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${d}`,
      `SUMMARY:⚖️ ${c.title}${c.court ? ' — ' + c.court : ''}`,
      `DESCRIPTION:${[c.caseNumber, c.cnr && 'CNR ' + c.cnr, c.stage].filter(Boolean).join(' | ')}`,
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Kal court hai', 'END:VALARM',
      'END:VEVENT'].join('\r\n');
  });
  download('vakeel-diary-hearings.ics',
    ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vakeel Diary//EN', ...events, 'END:VCALENDAR'].join('\r\n'),
    'text/calendar');
});

/* ---------- demo data (dummy only) ---------- */
$('#demoBtn').addEventListener('click', () => {
  const inDays = (n) => {
    const d = new Date(); d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  cases = [
    { id: uid(), title: 'Demo: Ramesh vs State (Bail)', caseNumber: 'Bail App/123/2026', cnr: '', court: 'Patiala House Court, Delhi', courtNo: 'Court No. 5', nextDate: inDays(0), stage: 'Arguments', client: 'Ramesh', clientPhone: '', notes: 'Demo data hai — delete kar sakte hain.' },
    { id: uid(), title: 'Demo: Sharma vs Verma (Cheque bounce)', caseNumber: 'CC NI Act/725/2026', cnr: 'DLNT020103142026', court: 'Rohini Courts, Delhi', courtNo: 'JMFC', nextDate: inDays(3), stage: 'Appearance', client: 'Sharma ji', clientPhone: '', notes: '' },
    { id: uid(), title: 'Demo: Gupta vs Gupta (Family)', caseNumber: 'Mt. Case/502/2026', cnr: '', court: 'Family Court, Dwarka', courtNo: '', nextDate: inDays(12), stage: 'Mediation', client: 'Gupta ji', clientPhone: '', notes: '' }
  ];
  save(); render();
});

/* ---------- checklists ---------- */
const CHECKLISTS = [
  { title: '🏦 Bank account freeze / lien — pehle kadam', items: [
    'Bank branch se freeze/lien ka reason aur reference number likhit mein lein (kis agency/cyber complaint par hua).',
    '1930 (National Cyber Crime Helpline) par call karke complaint number note karein; cybercrime.gov.in par complaint ki sthiti check karein.',
    'Apne KYC, bank statement (freeze wali entry ke saath) aur transaction proof taiyaar rakhein.',
    'Bank ko likhit representation dein aur receiving (stamp/sign) zaroor lein.',
    'Agar paisa galti se aaya tha to uska source proof rakhein; bina jaankari ke kisi ko paisa wapas na bhejein.',
    'Jawab na mile to vakil ke through sambandhit police station / court mein unfreeze ki arzi par vichaar karein.'
  ]},
  { title: '⚖️ Bail application — documents checklist', items: [
    'FIR ki copy aur remand/order sheets.',
    'Accused ka ID proof, address proof aur parivaar ka sampark number.',
    'Pehle koi case hai to uski jaankari (purane orders ke saath).',
    'Medical ground ho to medical records; naukri/padhai ka proof agar lagu ho.',
    'Surety (zamanatdar) ke documents: ID, address aur property/salary proof.',
    'Complainant se samjhota hua ho to uska likhit record.'
  ]},
  { title: '🧾 Cheque bounce (NI Act s.138) — timeline tracker', items: [
    'Cheque bank mein validity period (aam taur par 3 mahine) ke andar present karein.',
    'Dishonour memo (return memo) ki date note karein — yahi ghadi shuru karti hai.',
    'Memo milne ke 30 din ke andar drawer ko legal notice bhejein (registered post + email/WhatsApp proof rakhein).',
    'Notice milne ke 15 din ke andar payment na aaye to cause of action banta hai.',
    'Uske baad 1 mahine ke andar complaint file karein; deri ho to condonation ki arzi lag sakti hai.',
    'Original cheque, return memo, notice copy aur postal receipts sambhal kar rakhein.'
  ]},
  { title: '🛡️ Cyber fraud — turant kya karein', items: [
    'Turant 1930 par call karein aur cybercrime.gov.in par complaint karein — pehle ghante sabse keemti hote hain.',
    'Bank ko call karke transaction dispute aur account par hold ki request karein; reference number lein.',
    'Screenshots, UPI/transaction IDs, numbers aur chat ka record surakshit rakhein — delete na karein.',
    'OTP/password kisi ke saath share na karein; bank/police kabhi OTP nahi maangte.',
    'Complaint number aur bank reference ke saath vakil se aage ki karwai par salah lein.'
  ]}
];
$('#checklists').innerHTML = CHECKLISTS.map((cl, i) => `
  <details class="checklist" ${i === 0 ? 'open' : ''}>
    <summary>${cl.title}</summary>
    <ul>${cl.items.map((it) => `<li>${it}</li>`).join('')}</ul>
  </details>`).join('');

/* ---------- PWA install + offline ---------- */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstall = e;
  $('#installBtn').hidden = false;
});
$('#installBtn').addEventListener('click', async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  $('#installBtn').hidden = true;
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

render();
