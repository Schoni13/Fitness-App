'use strict';
/* Übungs-Bibliothek, eigene Trainings und geführter Trainingsablauf.
   Nutzt Daten und Helfer aus app.js (db, save, render, $, $$, esc, uid, fmtTime, beep, say, keepAwake, unlockAudio). */

const SEED_EXERCISES = [
  ['Kniebeugen', 'reps', 3, 15, 0, 60],
  ['Liegestütze', 'reps', 3, 12, 0, 60],
  ['Ausfallschritte', 'reps', 3, 10, 0, 60],
  ['Plank', 'time', 3, 0, 45, 30],
  ['Burpees', 'reps', 3, 10, 0, 60],
  ['Mountain Climbers', 'time', 3, 0, 30, 30],
  ['Hampelmänner', 'time', 3, 0, 45, 30],
  ['Crunches', 'reps', 3, 20, 0, 45],
  ['Wandsitzen', 'time', 3, 0, 45, 45],
  ['Klimmzüge', 'reps', 3, 8, 0, 90],
  ['Dips', 'reps', 3, 10, 0, 90],
  ['Bankdrücken', 'reps', 3, 10, 0, 90],
  ['Kreuzheben', 'reps', 3, 8, 0, 120],
  ['Schulterdrücken', 'reps', 3, 10, 0, 90],
  ['Rudern', 'reps', 3, 10, 0, 90],
  ['Seilspringen', 'time', 3, 0, 60, 30],
];

function ensureWorkoutData() {
  if (!Array.isArray(db.exercises)) {
    db.exercises = SEED_EXERCISES.map(([name, kind, sets, reps, seconds, rest]) =>
      ({ id: uid(), name, kind, sets, reps, seconds, weight: '', rest, notes: '' }));
  }
  if (!Array.isArray(db.workouts)) {
    const pick = n => db.exercises.find(e => e.name === n);
    db.workouts = [{
      id: uid(), name: 'Ganzkörper Basis', restBetween: 90, prep: 10,
      items: ['Kniebeugen', 'Liegestütze', 'Ausfallschritte', 'Plank'].map(pick).filter(Boolean).map(itemFromExercise),
    }];
  }
}
function itemFromExercise(e) {
  return { exId: e.id, name: e.name, anim: e.anim || '', kind: e.kind, sets: e.sets, reps: e.reps, seconds: e.seconds, weight: e.weight, rest: e.rest, notes: e.notes || '' };
}
function itemSummary(it) {
  const amount = it.kind === 'time' ? `${it.sets} × ${fmtTime(it.seconds)}` : `${it.sets} × ${it.reps}`;
  return amount + (it.weight ? ` · ${it.weight} kg` : '');
}
function workoutDuration(w) {
  let s = w.prep || 0;
  w.items.forEach((it, i) => {
    const work = it.kind === 'time' ? it.seconds : it.reps * 3; // grobe Schätzung: 3 Sek. pro Wiederholung
    s += it.sets * work + (it.sets - 1) * (it.rest || 0);
    if (i < w.items.length - 1) s += w.restBetween || 0;
  });
  return Math.round(s / 60);
}

/* ---------- Anzeige ---------- */
function renderWorkouts() {
  ensureWorkoutData();
  $('#workoutList').innerHTML = db.workouts.length ? db.workouts.map(w => `
    <div class="item" data-wid="${w.id}">
      <div class="main"><div class="t">${esc(w.name)}</div>
      <div class="s">${w.items.length} ${w.items.length === 1 ? 'Übung' : 'Übungen'} · ca. ${workoutDuration(w)} Min. · ${esc(w.items.map(i => i.name).join(', '))}</div></div>
      <button class="btn small primary" data-wrun="${w.id}">▶ Start</button>
    </div>`).join('') : '<div class="empty">Noch keine Trainings. Tippe auf „+ Training“ und stelle dir Übungen zusammen.</div>';

  const lib = [...db.exercises].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  $('#exerciseLib').innerHTML = lib.length ? lib.map(e => `
    <div class="item" data-exid="${e.id}">
      <div class="main"><div class="t">${esc(e.name)}</div><div class="s">${itemSummary(e)} · Pause ${e.rest} s</div></div>
      <span class="badge">${e.kind === 'time' ? 'Zeit' : 'Wdh.'}</span>
      <button class="btn-info" data-info="${e.id}" aria-label="Ausführung anzeigen">i</button>
    </div>`).join('') : '<div class="empty">Keine Übungen.</div>';
}
$('#workoutList').addEventListener('click', ev => {
  const r = ev.target.closest('[data-wrun]');
  if (r) return startWorkout(r.dataset.wrun);
  const it = ev.target.closest('[data-wid]');
  if (it) openWorkout(db.workouts.find(w => w.id === it.dataset.wid));
});
$('#exerciseLib').addEventListener('click', ev => {
  const inf = ev.target.closest('[data-info]');
  if (inf) return showInfo(db.exercises.find(e => e.id === inf.dataset.info));
  const it = ev.target.closest('[data-exid]');
  if (it) openExercise(db.exercises.find(e => e.id === it.dataset.exid));
});

/* ---------- Info: Männchen zeigt die Übung ---------- */
function exerciseOf(x) { return (x && x.exId && db.exercises.find(e => e.id === x.exId)) || x; }
function animKeyOf(x) { const ex = exerciseOf(x); return animFor({ name: ex?.name || x?.name, anim: x?.anim || ex?.anim }); }
const dlgI = $('#dlgInfo');
let infoFig = null;
function showInfo(x) {
  if (!x) return;
  const ex = exerciseOf(x), key = animKeyOf(x), def = ANIMS[key];
  $('#infoTitle').textContent = x.name || ex.name;
  $('#infoList').innerHTML = def.info.length ? def.info.map(t => `<li>${esc(t)}</li>`).join('')
    : '<li>Für diese Übung gibt es noch keine passende Animation. Unter „Übung bearbeiten“ kannst du eine Bewegung auswählen.</li>';
  const notes = x.notes || ex.notes;
  $('#infoNotes').textContent = notes ? 'Deine Hinweise: ' + notes : '';
  if (infoFig) infoFig.stop();
  infoFig = createFigure($('#infoFig'), key);
  dlgI.showModal();
}
dlgI.addEventListener('close', () => { if (infoFig) { infoFig.stop(); infoFig = null; } });

/* ---------- Dialog Übung ---------- */
const dlgE = $('#dlgExercise'), formE = $('#formExercise');
let editingExercise = null, exerciseCallback = null;
function syncKind() {
  const time = formE.kind.value === 'time';
  $$('.reps-only', formE).forEach(el => el.classList.toggle('hidden', time));
  $$('.time-only', formE).forEach(el => el.classList.toggle('hidden', !time));
}
formE.kind.addEventListener('change', syncKind);
let previewFig = null;
function updateAnimPreview() {
  if (previewFig) previewFig.stop();
  previewFig = createFigure($('#exAnimPreview'), animFor({ name: formE.name.value, anim: formE.anim.value }));
}
formE.anim.addEventListener('change', updateAnimPreview);
formE.name.addEventListener('input', () => { if (!formE.anim.value) updateAnimPreview(); });
dlgE.addEventListener('close', () => { if (previewFig) { previewFig.stop(); previewFig = null; } });
function openExercise(e, cb) {
  editingExercise = e || null; exerciseCallback = cb || null;
  const v = e || { name: '', kind: 'reps', sets: 3, reps: 10, seconds: 30, weight: '', rest: 60, notes: '' };
  $('#dlgExerciseTitle').textContent = e ? 'Übung bearbeiten' : 'Neue Übung';
  formE.name.value = v.name; formE.kind.value = v.kind; formE.sets.value = v.sets;
  formE.reps.value = v.reps || 10; formE.seconds.value = v.seconds || 30;
  formE.weight.value = v.weight || ''; formE.rest.value = v.rest ?? 60; formE.notes.value = v.notes || '';
  formE.anim.innerHTML = '<option value="">Automatisch (nach Name)</option>' +
    Object.entries(ANIMS).map(([k, d]) => `<option value="${k}">${esc(d.label)}</option>`).join('');
  formE.anim.value = v.anim || '';
  syncKind();
  updateAnimPreview();
  $('#btnDeleteExercise').classList.toggle('hidden', !e);
  dlgE.returnValue = '';
  dlgE.showModal();
}
$('#btnNewExercise').onclick = () => openExercise();
dlgE.addEventListener('close', () => {
  if (dlgE.returnValue !== 'ok') return;
  const data = {
    name: formE.name.value.trim(), kind: formE.kind.value,
    sets: Math.max(1, parseInt(formE.sets.value, 10) || 1),
    reps: Math.max(1, parseInt(formE.reps.value, 10) || 1),
    seconds: Math.max(5, parseInt(formE.seconds.value, 10) || 30),
    weight: formE.weight.value.trim(), rest: Math.max(0, parseInt(formE.rest.value, 10) || 0),
    notes: formE.notes.value.trim(), anim: formE.anim.value,
  };
  let ex = editingExercise;
  if (ex) {
    Object.assign(ex, data);
    // Name und Animation in Trainings mitziehen
    db.workouts.forEach(w => w.items.forEach(it => { if (it.exId === ex.id) { it.name = ex.name; it.anim = ex.anim; it.kind = ex.kind; } }));
  } else { ex = Object.assign({ id: uid() }, data); db.exercises.push(ex); }
  save(); render();
  if (exerciseCallback) exerciseCallback(ex);
});
$('#btnDeleteExercise').onclick = () => {
  if (!editingExercise || !confirm('Übung aus der Bibliothek löschen? Bestehende Trainings behalten sie.')) return;
  db.exercises = db.exercises.filter(e => e !== editingExercise);
  save(); dlgE.close('deleted'); render();
};

/* ---------- Dialog Training zusammenstellen ---------- */
const dlgW = $('#dlgWorkout'), formW = $('#formWorkout');
let editingWorkout = null, draftItems = [];

function fillAddSelect() {
  const lib = [...db.exercises].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  $('#wAddSelect').innerHTML = lib.map(e => `<option value="${e.id}">${esc(e.name)}</option>`).join('') +
    '<option value="__new">+ Neue Übung anlegen …</option>';
}
function drawItems() {
  const box = $('#workoutItems');
  if (!draftItems.length) { box.innerHTML = '<div class="empty">Noch keine Übungen. Wähle unten eine aus.</div>'; return; }
  box.innerHTML = draftItems.map((it, i) => `
    <div class="w-item" data-i="${i}">
      <div class="w-head">
        <span class="w-num">${i + 1}</span><b class="w-name">${esc(it.name)}</b>
        <button type="button" class="btn-info" data-act="info" aria-label="Ausführung anzeigen">i</button>
        <button type="button" data-act="up" ${i === 0 ? 'disabled' : ''} aria-label="Nach oben">▲</button>
        <button type="button" data-act="down" ${i === draftItems.length - 1 ? 'disabled' : ''} aria-label="Nach unten">▼</button>
        <button type="button" data-act="del" aria-label="Entfernen">×</button>
      </div>
      <div class="w-fields">
        <label><span>Sätze</span><input data-k="sets" type="number" min="1" inputmode="numeric" value="${it.sets}"></label>
        ${it.kind === 'time'
          ? `<label><span>Sek.</span><input data-k="seconds" type="number" min="5" inputmode="numeric" value="${it.seconds}"></label>`
          : `<label><span>Wdh.</span><input data-k="reps" type="number" min="1" inputmode="numeric" value="${it.reps}"></label>`}
        <label><span>kg</span><input data-k="weight" inputmode="decimal" value="${esc(it.weight)}"></label>
        <label><span>Pause s</span><input data-k="rest" type="number" min="0" inputmode="numeric" value="${it.rest}"></label>
      </div>
    </div>`).join('');
}
$('#workoutItems').addEventListener('input', ev => {
  const inpEl = ev.target.closest('input[data-k]'); if (!inpEl) return;
  const it = draftItems[Number(inpEl.closest('[data-i]').dataset.i)];
  const k = inpEl.dataset.k;
  it[k] = k === 'weight' ? inpEl.value.trim() : (parseInt(inpEl.value, 10) || 0);
});
$('#workoutItems').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-act]'); if (!b) return;
  const i = Number(b.closest('[data-i]').dataset.i);
  if (b.dataset.act === 'up' && i > 0) [draftItems[i - 1], draftItems[i]] = [draftItems[i], draftItems[i - 1]];
  if (b.dataset.act === 'down' && i < draftItems.length - 1) [draftItems[i + 1], draftItems[i]] = [draftItems[i], draftItems[i + 1]];
  if (b.dataset.act === 'del') draftItems.splice(i, 1);
  if (b.dataset.act === 'info') return showInfo(draftItems[i]);
  drawItems();
});
$('#btnWAdd').onclick = () => {
  const id = $('#wAddSelect').value;
  if (id === '__new') {
    // Training-Dialog kurz schließen, Übung anlegen, dann zurück
    const keep = { name: formW.name.value, restBetween: formW.restBetween.value, prep: formW.prep.value };
    dlgW.close('switch');
    openExercise(null, ex => { reopenWorkout(keep); draftItems.push(itemFromExercise(ex)); drawItems(); });
    dlgE.addEventListener('close', function back() {
      dlgE.removeEventListener('close', back);
      if (dlgE.returnValue !== 'ok') reopenWorkout(keep);
    });
    return;
  }
  const ex = db.exercises.find(e => e.id === id);
  if (ex) { draftItems.push(itemFromExercise(ex)); drawItems(); }
};
function reopenWorkout(keep) {
  fillAddSelect();
  formW.name.value = keep.name; formW.restBetween.value = keep.restBetween; formW.prep.value = keep.prep;
  drawItems();
  dlgW.returnValue = '';
  if (!dlgW.open) dlgW.showModal();
}
function openWorkout(w) {
  editingWorkout = w || null;
  draftItems = w ? w.items.map(i => ({ ...i })) : [];
  $('#dlgWorkoutTitle').textContent = w ? 'Training bearbeiten' : 'Neues Training';
  formW.name.value = w?.name || '';
  formW.restBetween.value = w?.restBetween ?? 90;
  formW.prep.value = w?.prep ?? 10;
  $('#btnDeleteWorkout').classList.toggle('hidden', !w);
  fillAddSelect(); drawItems();
  dlgW.returnValue = '';
  dlgW.showModal();
}
$('#btnNewWorkout').onclick = () => openWorkout();
dlgW.addEventListener('close', () => {
  if (dlgW.returnValue !== 'ok') return;
  const data = {
    name: formW.name.value.trim(),
    restBetween: Math.max(0, parseInt(formW.restBetween.value, 10) || 0),
    prep: Math.max(0, parseInt(formW.prep.value, 10) || 0),
    items: draftItems.map(it => ({ ...it, sets: Math.max(1, it.sets || 1), reps: Math.max(1, it.reps || 1), seconds: Math.max(5, it.seconds || 30) })),
  };
  if (editingWorkout) Object.assign(editingWorkout, data);
  else db.workouts.push(Object.assign({ id: uid() }, data));
  save(); render();
});
$('#btnDeleteWorkout').onclick = () => {
  if (!editingWorkout || !confirm('Dieses Training löschen?')) return;
  db.workouts = db.workouts.filter(w => w !== editingWorkout);
  save(); dlgW.close('deleted'); render();
};

/* ---------- Geführter Ablauf ---------- */
let wr = null, wrTick = null;
const wrEl = $('#workoutRun');

function buildSteps(w) {
  const steps = [];
  if (w.prep > 0 && w.items.length) steps.push({ type: 'prep', dur: w.prep, item: w.items[0], idx: 0, set: 1 });
  w.items.forEach((it, idx) => {
    for (let s = 1; s <= it.sets; s++) {
      steps.push({ type: 'work', dur: it.kind === 'time' ? it.seconds : null, item: it, idx, set: s });
      const lastSet = s === it.sets, lastItem = idx === w.items.length - 1;
      if (lastSet && lastItem) continue;
      const rest = lastSet ? w.restBetween : it.rest;
      if (rest > 0) steps.push({ type: 'rest', dur: rest, item: it, idx, set: s, next: lastSet ? w.items[idx + 1] : it, nextSet: lastSet ? 1 : s + 1 });
    }
  });
  return steps;
}
function startWorkout(id, planId) {
  ensureWorkoutData();
  const w = db.workouts.find(x => x.id === id);
  if (!w) return;
  if (!w.items.length) { alert('Dieses Training hat noch keine Übungen.'); return; }
  unlockAudio();
  wr = { w, steps: buildSteps(w), i: 0, paused: false, remaining: 0, endAt: 0, lastSec: null, started: Date.now(), planId: planId || null };
  wrEl.classList.remove('hidden');
  keepAwake(true);
  enterStep(0);
  clearInterval(wrTick);
  wrTick = setInterval(wrUpdate, 100);
}
function enterStep(i) {
  wr.i = i; wr.paused = false; wr.lastSec = null;
  const st = wr.steps[i], it = st.item;
  wr.remaining = st.dur || 0;
  wr.endAt = Date.now() + (st.dur || 0) * 1000;
  wrEl.className = st.type === 'work' ? 'work' : st.type;
  const figItem = st.type === 'rest' ? st.next : it, figKey = animKeyOf(figItem), dim = st.type !== 'work';
  if (!wr.fig || wr.figKey !== figKey || wr.figDim !== dim) {
    if (wr.fig) wr.fig.stop();
    wr.fig = createFigure($('#wrFig'), figKey, { dim, speed: dim ? 0.6 : 1 });
    wr.figKey = figKey; wr.figDim = dim;
  }
  wr.fig.paused = false;
  $('#wrFig').classList.remove('hidden');
  $('#wrPause').textContent = 'Pause';
  $('#wrPause').classList.toggle('hidden', !st.dur);
  $('#wrPrev').disabled = i === 0;
  $('#wrProgress').textContent = `Übung ${st.idx + 1} von ${wr.w.items.length}`;
  const total = wr.steps.length;
  $('#wrBar').style.width = (100 * i / total) + '%';

  if (st.type === 'prep') {
    $('#wrPhase').textContent = 'Bereit machen';
    $('#wrName').textContent = it.name;
    $('#wrSet').textContent = `Gleich geht's los: Satz 1 von ${it.sets}`;
    $('#wrDetail').textContent = itemSummary(it);
    $('#wrNext').textContent = 'Los ⏭';
  } else if (st.type === 'work') {
    $('#wrPhase').textContent = it.kind === 'time' ? 'Halten / Los' : 'Los';
    $('#wrName').textContent = it.name;
    $('#wrSet').textContent = `Satz ${st.set} von ${it.sets}`;
    $('#wrDetail').textContent = (it.weight ? it.weight + ' kg' : '') + (it.notes ? (it.weight ? ' · ' : '') + it.notes : '');
    $('#wrNext').textContent = 'Fertig ✓';
    beep(1320, 0.45, 0.6); say(it.name);
  } else {
    $('#wrPhase').textContent = 'Pause';
    $('#wrName').textContent = st.next === st.item ? st.item.name : 'Nächste Übung';
    $('#wrSet').textContent = st.next === st.item ? `Gleich Satz ${st.nextSet} von ${st.item.sets}` : st.next.name;
    $('#wrDetail').textContent = itemSummary(st.next);
    $('#wrNext').textContent = 'Pause überspringen ⏭';
    beep(660, 0.45, 0.6); say('Pause');
  }
  const after = wr.steps.slice(i + 1).find(s => s.type === 'work' && s.item !== it);
  $('#wrUpNext').textContent = after ? 'Danach: ' + after.item.name : (st.type === 'work' && st.set === it.sets ? 'Letzte Übung 💪' : '');
  wrDraw();
}
function wrDraw() {
  const st = wr.steps[wr.i];
  if (st.dur) $('#wrClock').textContent = fmtTime(Math.ceil(wr.remaining));
  else $('#wrClock').textContent = st.item.reps + '×';
}
function wrUpdate() {
  if (!wr || wr.paused || wr.done) return;
  const st = wr.steps[wr.i];
  if (!st.dur) return; // Wiederholungen: wartet auf „Fertig“
  wr.remaining = (wr.endAt - Date.now()) / 1000;
  if (wr.remaining <= 0) return wrAdvance();
  const sec = Math.ceil(wr.remaining);
  if (sec !== wr.lastSec) {
    if (sec <= 3 && sec >= 1 && wr.lastSec !== null) { beep(880, 0.12, 0.5); if (db.settings.voice) say(String(sec)); }
    wr.lastSec = sec;
  }
  wrDraw();
}
function wrAdvance() {
  if (wr.i + 1 >= wr.steps.length) return wrFinish();
  enterStep(wr.i + 1);
}
function wrFinish() {
  clearInterval(wrTick);
  wr.done = true;
  keepAwake(false);
  beep(1320, 0.2); setTimeout(() => beep(1320, 0.2), 250); setTimeout(() => beep(1760, 0.5), 500);
  say('Geschafft');
  wrEl.className = 'finished';
  if (wr.fig) { wr.fig.stop(); wr.fig = null; }
  $('#wrFig').classList.add('hidden');
  $('#wrPhase').textContent = 'Geschafft! 💪';
  $('#wrName').textContent = wr.w.name;
  $('#wrSet').textContent = `${wr.w.items.length} Übungen erledigt`;
  $('#wrClock').textContent = fmtTime((Date.now() - wr.started) / 1000);
  $('#wrDetail').textContent = 'Gesamtzeit';
  $('#wrBar').style.width = '100%';
  $('#wrUpNext').textContent = '';
  $('#wrPause').classList.add('hidden');
  $('#wrPrev').classList.add('hidden');
  $('#wrNext').textContent = 'Als Einheit speichern';
}
function wrClose(saveIt) {
  const r = wr;
  clearInterval(wrTick); keepAwake(false);
  if (r && r.fig) r.fig.stop();
  wr = null;
  wrEl.classList.add('hidden');
  $('#wrPrev').classList.remove('hidden');
  if (!r || !saveIt) return;
  const plan = r.planId ? (db.plan[weekday()] || []).find(x => x.id === r.planId) : null;
  show('today');
  openSession(null, {
    title: r.w.name, type: plan?.type || 'Kraft', planId: r.planId,
    duration: Math.max(1, Math.round((Date.now() - r.started) / 60000)),
    exercises: r.w.items.map(it => ({ name: it.name, sets: String(it.sets), reps: it.kind === 'time' ? it.seconds + ' s' : String(it.reps), weight: it.weight || '' })),
    notes: plan?.notes || '',
  });
}
$('#wrNext').onclick = () => {
  if (!wr) return;
  if (wr.done) return wrClose(true);
  unlockAudio();
  wrAdvance();
};
$('#wrPrev').onclick = () => { if (wr && !wr.done && wr.i > 0) enterStep(wr.i - 1); };
$('#wrPause').onclick = () => {
  if (!wr || wr.done) return;
  if (wr.paused) {
    unlockAudio();
    wr.endAt = Date.now() + wr.remaining * 1000; wr.paused = false;
    $('#wrPause').textContent = 'Pause'; keepAwake(true);
    if (wr.fig) wr.fig.paused = false;
  } else {
    wr.remaining = (wr.endAt - Date.now()) / 1000; wr.paused = true;
    if (wr.fig) wr.fig.paused = true;
    $('#wrPause').textContent = 'Weiter';
  }
};
$('#wrStop').onclick = () => {
  if (!wr) return;
  if (wr.done) return wrClose(false);
  if (confirm('Training beenden? Du kannst es trotzdem als Einheit speichern.')) wrClose(true);
};
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wr && !wr.paused && !wr.done) { keepAwake(true); wrUpdate(); }
});

ensureWorkoutData();
save();
render();
