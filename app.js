'use strict';

/* ---------- Daten ---------- */
const KEY = 'fitness.v1';
const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

function defaultData() {
  return {
    sessions: [],
    plan: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] },
    presets: [
      { id: uid(), name: 'Tabata', work: 20, rest: 10, rounds: 8, prep: 10 },
      { id: uid(), name: 'HIIT 40/20', work: 40, rest: 20, rounds: 10, prep: 10 },
    ],
    settings: { sound: true, voice: false },
  };
}
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.sessions) return Object.assign(defaultData(), d);
  } catch (e) { /* ignore */ }
  return defaultData();
}
let db = load();
function save() { localStorage.setItem(KEY, JSON.stringify(db)); }

// Speicher möglichst dauerhaft machen (Safari löscht sonst evtl. nach langer Nichtnutzung)
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* ---------- Helfer ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function todayISO(d = new Date()) {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}
function weekday(d = new Date()) { return (d.getDay() + 6) % 7; } // Mo=0
function fmtDate(iso) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
}
function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return m + ':' + String(s).padStart(2, '0');
}
function parseTime(str) {
  str = String(str).trim();
  if (str.includes(':')) {
    const [m, s] = str.split(':');
    return (parseInt(m, 10) || 0) * 60 + (parseInt(s, 10) || 0);
  }
  return parseInt(str, 10) || 0;
}
function startOfWeek(d = new Date()) {
  const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - weekday(x)); return x;
}

/* ---------- Navigation ---------- */
const TITLES = { today: 'Heute', workouts: 'Trainings', timer: 'Intervall-Timer', plan: 'Trainingsplan', more: 'Einstellungen' };
function show(view) {
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  $$('.tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  $('#pageTitle').textContent = TITLES[view];
  render();
  window.scrollTo(0, 0);
}
$$('.tabs button').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));

/* ---------- Render ---------- */
function render() {
  renderStats();
  renderTodayPlan();
  renderSessions();
  renderPresets();
  renderPlan();
  updateTotal();
  if (typeof renderWorkouts === 'function') renderWorkouts();
}

function renderStats() {
  const wk = startOfWeek();
  const done = db.sessions.filter(s => s.done);
  const thisWeek = done.filter(s => new Date(s.date + 'T12:00:00') >= wk);
  const mins = thisWeek.reduce((a, s) => a + (Number(s.duration) || 0), 0);
  $('#stats').innerHTML = `
    <div class="stat"><b>${thisWeek.length}</b><span>Einheiten diese Woche</span></div>
    <div class="stat"><b>${mins}</b><span>Minuten diese Woche</span></div>
    <div class="stat"><b>${done.length}</b><span>Einheiten gesamt</span></div>`;
}

function renderTodayPlan() {
  const entries = db.plan[weekday()] || [];
  const today = todayISO();
  if (!entries.length) {
    $('#todayPlan').innerHTML = `<div class="empty">Für heute ist nichts geplant. Im Tab „Plan“ kannst du deine Woche planen.</div>`;
    return;
  }
  $('#todayPlan').innerHTML = entries.map(e => {
    const isDone = db.sessions.some(s => s.planId === e.id && s.date === today && s.done);
    const preset = db.presets.find(p => p.id === e.preset);
    const wo = (db.workouts || []).find(w => w.id === e.workout);
    return `<div class="item ${isDone ? 'done' : ''}" data-plan="${e.id}">
      <div class="main"><div class="t">${esc(e.title)}</div>
      <div class="s">${esc(e.type)}${e.exercises?.length ? ' · ' + e.exercises.length + (e.exercises.length===1?' Übung':' Übungen') : ''}${wo ? ' · 🏋️ ' + esc(wo.name) : ''}${preset ? ' · ⏱ ' + esc(preset.name) : ''}</div></div>
      ${wo && !isDone ? `<button class="btn small primary" data-wstart="${wo.id}">▶ Start</button>` : ''}
      ${preset && !isDone ? `<button class="btn small" data-timer="${preset.id}">⏱ Timer</button>` : ''}
      ${isDone ? '<span class="badge">✓ erledigt</span>' : `<button class="btn small primary" data-log="${e.id}">Erledigt</button>`}
    </div>`;
  }).join('');
}
$('#todayPlan').addEventListener('click', ev => {
  const w = ev.target.closest('[data-wstart]');
  if (w) { startWorkout(w.dataset.wstart, w.closest('[data-plan]').dataset.plan); return; }
  const t = ev.target.closest('[data-timer]');
  if (t) { applyPreset(t.dataset.timer); show('timer'); timerPlanId = t.closest('[data-plan]').dataset.plan; return; }
  const l = ev.target.closest('[data-log]');
  if (l) {
    const e = (db.plan[weekday()] || []).find(x => x.id === l.dataset.log);
    if (e) openSession(null, fromPlan(e));
  }
});
function fromPlan(e) {
  return {
    title: e.title, type: e.type, notes: e.notes || '', planId: e.id,
    exercises: (e.exercises?.length ? e.exercises : ((db.workouts || []).find(w => w.id === e.workout)?.items || [])
      .map(it => ({ name: it.name, sets: String(it.sets), reps: it.kind === 'time' ? it.seconds + ' s' : String(it.reps), weight: it.weight || '' })))
      .map(x => ({ ...x })),
  };
}

function renderSessions() {
  const list = [...db.sessions].sort((a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0));
  if (!list.length) {
    $('#sessionList').innerHTML = `<div class="empty">Noch keine Einheiten. Tippe auf „+ Neue Einheit“.</div>`;
    return;
  }
  $('#sessionList').innerHTML = list.map(s => `
    <div class="item ${s.done ? '' : 'open'}" data-id="${s.id}">
      <div class="main"><div class="t">${esc(s.title)}</div>
      <div class="s">${fmtDate(s.date)}${s.duration ? ' · ' + s.duration + ' Min.' : ''}${s.exercises?.length ? ' · ' + s.exercises.length + (s.exercises.length===1?' Übung':' Übungen') : ''}</div></div>
      <span class="badge">${s.done ? esc(s.type) : 'geplant'}</span>
    </div>`).join('');
}
$('#sessionList').addEventListener('click', ev => {
  const it = ev.target.closest('[data-id]');
  if (it) openSession(db.sessions.find(s => s.id === it.dataset.id));
});

/* ---------- Übungs-Zeilen ---------- */
function exerciseRow(x = {}) {
  const div = document.createElement('div');
  div.className = 'ex-row';
  div.innerHTML = `<input placeholder="Übung" data-k="name" value="${esc(x.name)}">
    <input placeholder="Sätze" data-k="sets" inputmode="numeric" value="${esc(x.sets)}">
    <input placeholder="Wdh." data-k="reps" inputmode="text" value="${esc(x.reps)}">
    <input placeholder="kg" data-k="weight" inputmode="decimal" value="${esc(x.weight)}">
    <button type="button" aria-label="Entfernen">×</button>`;
  div.querySelector('button').onclick = () => div.remove();
  return div;
}
function fillExercises(container, list) {
  container.innerHTML = '<div class="ex-head"><span>Übung</span><span>Sätze</span><span>Wdh.</span><span>kg</span><span></span></div>';
  (list || []).forEach(x => container.appendChild(exerciseRow(x)));
}
function readExercises(container) {
  return $$('.ex-row', container).map(r => {
    const o = {};
    $$('input', r).forEach(i => { o[i.dataset.k] = i.value.trim(); });
    return o;
  }).filter(o => o.name);
}

/* ---------- Dialog Einheit ---------- */
const dlgS = $('#dlgSession'), formS = $('#formSession');
let editingSession = null, pendingPlanId = null;

function openSession(s, prefill) {
  editingSession = s || null;
  const v = s || Object.assign({ title: '', date: todayISO(), duration: '', type: 'Kraft', notes: '', done: true, exercises: [] }, prefill || {});
  pendingPlanId = v.planId || null;
  $('#dlgSessionTitle').textContent = s ? 'Einheit bearbeiten' : 'Neue Einheit';
  formS.title.value = v.title; formS.date.value = v.date || todayISO(); formS.duration.value = v.duration ?? '';
  formS.type.value = v.type || 'Kraft'; formS.notes.value = v.notes || ''; formS.done.checked = v.done !== false;
  fillExercises($('#exerciseRows'), v.exercises);
  $('#btnDeleteSession').classList.toggle('hidden', !s);
  dlgS.returnValue = '';
  dlgS.showModal();
}
$('#btnNewSession').onclick = () => openSession();
$('#btnAddExercise').onclick = () => { $('#exerciseRows').appendChild(exerciseRow()); $('#exerciseRows .ex-row:last-child input').focus(); };
dlgS.addEventListener('close', () => {
  if (dlgS.returnValue !== 'ok') return;
  const data = {
    title: formS.title.value.trim(), date: formS.date.value, duration: formS.duration.value ? Number(formS.duration.value) : '',
    type: formS.type.value, notes: formS.notes.value.trim(), done: formS.done.checked,
    exercises: readExercises($('#exerciseRows')),
  };
  if (editingSession) Object.assign(editingSession, data);
  else db.sessions.push(Object.assign({ id: uid(), created: Date.now(), planId: pendingPlanId }, data));
  save(); render();
});
$('#btnDeleteSession').onclick = () => {
  if (!editingSession || !confirm('Diese Einheit löschen?')) return;
  db.sessions = db.sessions.filter(s => s !== editingSession);
  editingSession = null; save(); dlgS.close('deleted'); render();
};

/* ---------- Plan ---------- */
function renderPlan() {
  const wd = weekday();
  $('#planWeek').innerHTML = DAYS.map((name, i) => {
    const entries = db.plan[i] || [];
    return `<div class="day ${i === wd ? 'today' : ''}">
      <div class="day-head"><b>${name}${i === wd ? ' · heute' : ''}</b><button class="btn small" data-add="${i}">+</button></div>
      ${entries.length ? entries.map(e => {
        const p = db.presets.find(x => x.id === e.preset);
        const wo = (db.workouts || []).find(x => x.id === e.workout);
        return `<div class="plan-entry" data-day="${i}" data-entry="${e.id}"><div class="main"><b>${esc(e.title)}</b>
          <div class="muted">${esc(e.type)}${e.exercises?.length ? ' · ' + e.exercises.length + (e.exercises.length===1?' Übung':' Übungen') : ''}${wo ? ' · 🏋️ ' + esc(wo.name) : ''}${p ? ' · ⏱ ' + esc(p.name) : ''}</div></div></div>`;
      }).join('') : '<div class="muted" style="padding-top:6px">Ruhetag</div>'}
    </div>`;
  }).join('');
}
const dlgP = $('#dlgPlan'), formP = $('#formPlan');
let planCtx = null;
function openPlan(day, entry) {
  planCtx = { day, entry };
  $('#dlgPlanTitle').textContent = (entry ? 'Bearbeiten · ' : 'Training planen · ') + DAYS[day];
  formP.title.value = entry?.title || ''; formP.type.value = entry?.type || 'Kraft'; formP.notes.value = entry?.notes || '';
  formP.preset.innerHTML = '<option value="">– keine –</option>' + db.presets.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
  formP.preset.value = entry?.preset || '';
  formP.workout.innerHTML = '<option value="">– keins –</option>' + (db.workouts || []).map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join('');
  formP.workout.value = entry?.workout || '';
  fillExercises($('#planExerciseRows'), entry?.exercises);
  $('#btnDeletePlan').classList.toggle('hidden', !entry);
  dlgP.returnValue = '';
  dlgP.showModal();
}
$('#planWeek').addEventListener('click', ev => {
  const a = ev.target.closest('[data-add]');
  if (a) return openPlan(Number(a.dataset.add));
  const e = ev.target.closest('[data-entry]');
  if (e) { const d = Number(e.dataset.day); openPlan(d, db.plan[d].find(x => x.id === e.dataset.entry)); }
});
$('#btnAddPlanExercise').onclick = () => { $('#planExerciseRows').appendChild(exerciseRow()); $('#planExerciseRows .ex-row:last-child input').focus(); };
dlgP.addEventListener('close', () => {
  if (dlgP.returnValue !== 'ok' || !planCtx) return;
  const data = { title: formP.title.value.trim(), type: formP.type.value, notes: formP.notes.value.trim(),
    preset: formP.preset.value, workout: formP.workout.value, exercises: readExercises($('#planExerciseRows')) };
  if (planCtx.entry) Object.assign(planCtx.entry, data);
  else (db.plan[planCtx.day] ||= []).push(Object.assign({ id: uid() }, data));
  save(); render();
});
$('#btnDeletePlan').onclick = () => {
  if (!planCtx?.entry || !confirm('Diesen Eintrag aus dem Plan löschen?')) return;
  db.plan[planCtx.day] = db.plan[planCtx.day].filter(x => x !== planCtx.entry);
  save(); dlgP.close('deleted'); render();
};

/* ---------- Timer: Eingaben ---------- */
const inp = { work: $('#tWork'), rest: $('#tRest'), rounds: $('#tRounds'), prep: $('#tPrep') };
function readTimer() {
  return {
    work: Math.max(1, parseTime(inp.work.value)),
    rest: Math.max(0, parseTime(inp.rest.value)),
    rounds: Math.max(1, parseInt(inp.rounds.value, 10) || 1),
    prep: Math.max(0, parseTime(inp.prep.value)),
  };
}
function writeTimer(t) {
  inp.work.value = fmtTime(t.work); inp.rest.value = fmtTime(t.rest);
  inp.rounds.value = t.rounds; inp.prep.value = fmtTime(t.prep ?? 10);
  updateTotal();
}
function updateTotal() {
  const t = readTimer();
  const total = t.prep + t.rounds * t.work + (t.rounds - 1) * t.rest;
  $('#tTotal').textContent = 'Gesamtdauer: ' + fmtTime(total) + ' Min.';
}
$$('.stepper').forEach(st => {
  const input = $('#' + st.dataset.target), step = Number(st.dataset.step), min = Number(st.dataset.min), plain = st.dataset.plain;
  $$('button', st).forEach(b => b.addEventListener('click', () => {
    let v = plain ? (parseInt(input.value, 10) || 0) : parseTime(input.value);
    v = Math.max(min, v + Number(b.dataset.d) * step);
    input.value = plain ? v : fmtTime(v);
    updateTotal(); saveLastTimer();
  }));
  input.addEventListener('change', () => {
    let v = plain ? (parseInt(input.value, 10) || min) : parseTime(input.value);
    v = Math.max(min, v);
    input.value = plain ? v : fmtTime(v);
    updateTotal(); saveLastTimer();
  });
  input.addEventListener('focus', () => input.select());
});
function saveLastTimer() { db.lastTimer = readTimer(); save(); }
if (db.lastTimer) writeTimer(db.lastTimer);

function renderPresets() {
  if (!db.presets.length) { $('#presetList').innerHTML = '<div class="empty">Keine Vorlagen.</div>'; return; }
  $('#presetList').innerHTML = db.presets.map(p => `
    <div class="item" data-preset="${p.id}">
      <div class="main"><div class="t">${esc(p.name)}</div>
      <div class="s">${fmtTime(p.work)} Training · ${fmtTime(p.rest)} Pause · ${p.rounds}×</div></div>
      <button class="btn small icon" data-del="${p.id}" aria-label="Löschen">🗑</button>
    </div>`).join('');
}
$('#presetList').addEventListener('click', ev => {
  const d = ev.target.closest('[data-del]');
  if (d) {
    if (confirm('Vorlage löschen?')) { db.presets = db.presets.filter(p => p.id !== d.dataset.del); save(); render(); }
    return;
  }
  const it = ev.target.closest('[data-preset]');
  if (it) { applyPreset(it.dataset.preset); window.scrollTo({ top: 0, behavior: 'smooth' }); }
});
function applyPreset(id) {
  const p = db.presets.find(x => x.id === id);
  if (p) { writeTimer(p); saveLastTimer(); }
}
$('#btnSavePreset').onclick = () => {
  const name = prompt('Name der Vorlage:', 'Meine Intervalle');
  if (!name) return;
  db.presets.push(Object.assign({ id: uid(), name: name.trim() }, readTimer()));
  save(); render();
};

/* ---------- Timer: Ton, Sprache, Wach halten ---------- */
let actx = null;
function unlockAudio() {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    beep(1, 0.001, 0.0001); // stummer Ton schaltet Audio auf iOS frei
  } catch (e) { /* ignore */ }
}
function beep(freq = 880, dur = 0.15, vol = 0.5) {
  if (!db.settings.sound || !actx) return;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, actx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
  o.connect(g).connect(actx.destination);
  o.start(); o.stop(actx.currentTime + dur + 0.02);
}
function say(text) {
  if (!db.settings.voice || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; u.rate = 1.1;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { /* nicht verfügbar */ }
}

/* ---------- Timer: Ablauf ---------- */
let run = null, tickHandle = null, timerPlanId = null;
const runEl = $('#timerRun');

function buildPhases(t) {
  const ph = [];
  if (t.prep > 0) ph.push({ kind: 'prep', label: 'Bereit machen', dur: t.prep, round: 0 });
  for (let r = 1; r <= t.rounds; r++) {
    ph.push({ kind: 'work', label: 'Training', dur: t.work, round: r });
    if (r < t.rounds && t.rest > 0) ph.push({ kind: 'rest', label: 'Pause', dur: t.rest, round: r });
  }
  return ph;
}
function startTimer() {
  unlockAudio();
  const t = readTimer();
  saveLastTimer();
  run = { cfg: t, phases: buildPhases(t), idx: 0, paused: false, remaining: 0, endAt: 0, lastSec: null, startedAt: Date.now() };
  enterPhase(0);
  runEl.classList.remove('hidden');
  $('#btnPause').textContent = 'Pause';
  $('#btnPause').classList.remove('hidden'); $('#btnSkip').classList.remove('hidden');
  $('#btnStop').textContent = 'Stopp';
  keepAwake(true);
  clearInterval(tickHandle);
  tickHandle = setInterval(tick, 100);
}
function enterPhase(i) {
  run.idx = i;
  const p = run.phases[i];
  run.remaining = p.dur;
  run.endAt = Date.now() + p.dur * 1000;
  run.lastSec = null;
  runEl.className = p.kind;
  $('#phaseLabel').textContent = p.label;
  $('#roundLabel').textContent = p.round ? `Intervall ${p.round} von ${run.cfg.rounds}` : `${run.cfg.rounds} Intervalle`;
  if (p.kind === 'work') { beep(1320, 0.45, 0.6); say('Los'); }
  else if (p.kind === 'rest') { beep(660, 0.45, 0.6); say('Pause'); }
  draw();
}
function tick() {
  if (!run || run.paused) return;
  run.remaining = (run.endAt - Date.now()) / 1000;
  // Falls das Gerät gesperrt war: verpasste Phasen nachholen
  while (run.remaining <= 0) {
    const overshoot = -run.remaining;
    if (run.idx + 1 >= run.phases.length) return finishTimer();
    enterPhase(run.idx + 1);
    run.endAt -= overshoot * 1000;
    run.remaining = (run.endAt - Date.now()) / 1000;
  }
  const sec = Math.ceil(run.remaining);
  if (sec !== run.lastSec) {
    if (sec <= 3 && sec >= 1 && run.lastSec !== null) { beep(880, 0.12, 0.5); if (db.settings.voice) say(String(sec)); }
    run.lastSec = sec;
  }
  draw();
}
function draw() {
  const p = run.phases[run.idx];
  $('#clock').textContent = fmtTime(Math.ceil(run.remaining));
  $('#progressBar').style.width = (100 * (1 - run.remaining / p.dur)) + '%';
}
function togglePause() {
  if (!run) return;
  if (run.paused) {
    unlockAudio();
    run.endAt = Date.now() + run.remaining * 1000; run.paused = false;
    $('#btnPause').textContent = 'Pause'; keepAwake(true);
  } else {
    run.remaining = (run.endAt - Date.now()) / 1000; run.paused = true;
    $('#btnPause').textContent = 'Weiter';
  }
}
function skipPhase() {
  if (!run) return;
  if (run.idx + 1 >= run.phases.length) finishTimer(); else enterPhase(run.idx + 1);
  if (run && run.paused) run.remaining = run.phases[run.idx].dur;
}
function finishTimer() {
  clearInterval(tickHandle);
  beep(1320, 0.2); setTimeout(() => beep(1320, 0.2), 250); setTimeout(() => beep(1760, 0.5), 500);
  say('Geschafft');
  runEl.className = 'finished';
  $('#phaseLabel').textContent = 'Geschafft! 💪';
  $('#clock').textContent = fmtTime(run.cfg.rounds * run.cfg.work + (run.cfg.rounds - 1) * run.cfg.rest);
  $('#roundLabel').textContent = `${run.cfg.rounds} Intervalle abgeschlossen`;
  $('#progressBar').style.width = '100%';
  $('#btnPause').classList.add('hidden'); $('#btnSkip').classList.add('hidden');
  $('#btnStop').textContent = 'Als Einheit speichern';
  run.finished = true;
  keepAwake(false);
}
function stopTimer() {
  const r = run;
  clearInterval(tickHandle); run = null; keepAwake(false);
  runEl.classList.add('hidden');
  if (r && r.finished) {
    const c = r.cfg;
    const mins = Math.max(1, Math.round((c.rounds * c.work + (c.rounds - 1) * c.rest) / 60));
    const plan = timerPlanId ? (db.plan[weekday()] || []).find(x => x.id === timerPlanId) : null;
    show('today');
    openSession(null, Object.assign(
      { title: 'Intervall-Training', type: 'Intervall', duration: mins,
        notes: `${c.rounds} × ${fmtTime(c.work)} Training / ${fmtTime(c.rest)} Pause` },
      plan ? fromPlan(plan) : {},
      plan ? { duration: mins, notes: [plan.notes, `${c.rounds} × ${fmtTime(c.work)} / ${fmtTime(c.rest)}`].filter(Boolean).join('\n') } : {}));
  }
  timerPlanId = null;
}
$('#btnStartTimer').onclick = startTimer;
$('#btnPause').onclick = togglePause;
$('#btnSkip').onclick = skipPhase;
$('#btnStop').onclick = () => {
  if (run && !run.finished && !confirm('Timer wirklich abbrechen?')) return;
  stopTimer();
};
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && run && !run.paused && !run.finished) { keepAwake(true); tick(); }
});

/* ---------- Einstellungen & Sicherung ---------- */
$('#optSound').checked = db.settings.sound;
$('#optVoice').checked = db.settings.voice;
$('#optSound').onchange = e => { db.settings.sound = e.target.checked; save(); };
$('#optVoice').onchange = e => { db.settings.voice = e.target.checked; save(); };

$('#btnExport').onclick = async () => {
  const name = `fitness-sicherung-${todayISO()}.json`;
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$('#fileImport').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d.sessions || !d.plan) throw new Error('Ungültige Datei');
    if (!confirm('Sicherung importieren? Die aktuellen Daten auf diesem Gerät werden ersetzt.')) return;
    db = Object.assign(defaultData(), d); save();
    if (db.lastTimer) writeTimer(db.lastTimer);
    $('#optSound').checked = db.settings.sound; $('#optVoice').checked = db.settings.voice;
    render(); alert('Import erfolgreich.');
  } catch (err) { alert('Die Datei konnte nicht gelesen werden.'); }
  e.target.value = '';
};
$('#btnWipe').onclick = () => {
  if (!confirm('Wirklich ALLE Einheiten, Pläne und Vorlagen löschen?')) return;
  db = defaultData(); save(); render();
};

/* ---------- Start ---------- */
render();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
