'use strict';
/* Animierte Strichmännchen für die Übungen.
   Jede Pose besteht aus Winkeln (Grad, 0 = nach rechts, 90 = nach unten, -90 = nach oben).
   Zwischen den Posen wird weich interpoliert. */

const FIG = { torso: 50, neck: 5, head: 11, ua: 28, fa: 26, th: 36, sh: 36, ground: 185 };
const STAND = { torso: -90, lua: 92, lfa: 90, rua: 88, rfa: 90, lth: 90, lsh: 90, rth: 90, rsh: 90 };
const P = o => Object.assign({}, STAND, o);

const ANIMS = {
  squat: {
    label: 'Kniebeugen', dur: 2600, x: 110,
    poses: [P({ lua: 80, lfa: 80, rua: 80, rfa: 80 }), P({ torso: -58, lth: 8, lsh: 112, rth: 12, rsh: 112, lua: 0, lfa: 0, rua: 4, rfa: 4 })],
    info: ['Füße schulterbreit, Fußspitzen leicht nach außen.', 'Hüfte nach hinten unten schieben, als ob du dich auf einen Stuhl setzt.', 'Rücken gerade, Knie zeigen in Richtung Fußspitzen.', 'Aus den Fersen wieder hochdrücken.'],
  },
  pushup: {
    label: 'Liegestütze', dur: 2400, x: 45,
    poses: [P({ torso: -26, lth: 154, lsh: 154, rth: 154, rsh: 154, lua: 90, lfa: 90, rua: 90, rfa: 90 }),
            P({ torso: -7, lth: 173, lsh: 173, rth: 173, rsh: 173, lua: 160, lfa: 12, rua: 160, rfa: 12 })],
    info: ['Hände etwas breiter als schulterbreit unter den Schultern.', 'Körper bildet eine gerade Linie von Kopf bis Fuß, Bauch anspannen.', 'Brust kontrolliert bis knapp über den Boden senken.', 'Kraftvoll wieder hochdrücken.'],
  },
  lunge: {
    label: 'Ausfallschritte', dur: 2800, x: 100,
    poses: [P({}), P({ lth: 0, lsh: 90, rth: 112, rsh: 172, lua: 90, rua: 90 })],
    info: ['Aufrecht stehen, großen Schritt nach vorne machen.', 'Hinteres Knie senkt sich Richtung Boden.', 'Vorderes Knie bleibt über dem Fuß, nicht nach innen.', 'Zurück in den Stand drücken und Seite wechseln.'],
  },
  plank: {
    label: 'Plank (Unterarmstütz)', dur: 3200, x: 40,
    poses: [P({ torso: -13, lth: 167, lsh: 167, rth: 167, rsh: 167, lua: 90, lfa: 0, rua: 90, rfa: 0 }),
            P({ torso: -15, lth: 165, lsh: 167, rth: 165, rsh: 167, lua: 90, lfa: 0, rua: 90, rfa: 0 })],
    info: ['Unterarme parallel, Ellenbogen unter den Schultern.', 'Körper gerade wie ein Brett, Po nicht nach oben oder unten.', 'Bauch und Po fest anspannen, ruhig weiteratmen.', 'Position halten.'],
  },
  burpee: {
    label: 'Burpees', dur: 3600, x: 70,
    poses: [
      P({}),
      P({ torso: -20, lth: -10, lsh: 120, rth: -6, rsh: 120, lua: 92, lfa: 92, rua: 92, rfa: 92 }),
      P({ torso: -26, lth: 154, lsh: 154, rth: 154, rsh: 154, lua: 90, lfa: 90, rua: 90, rfa: 90 }),
      P({ torso: -20, lth: -10, lsh: 120, rth: -6, rsh: 120, lua: 92, lfa: 92, rua: 92, rfa: 92 }),
      P({ lua: -92, lfa: -92, rua: -88, rfa: -88, lift: 18 }),
    ],
    info: ['Aus dem Stand in die Hocke, Hände auf den Boden.', 'Beine nach hinten in den Liegestütz springen.', 'Füße wieder zu den Händen springen.', 'Explosiv nach oben springen, Arme über den Kopf.'],
  },
  climber: {
    label: 'Mountain Climbers', dur: 900, x: 45,
    poses: [P({ torso: -26, lth: 18, lsh: 162, rth: 154, rsh: 154, lua: 90, lfa: 90, rua: 90, rfa: 90 }),
            P({ torso: -26, lth: 154, lsh: 154, rth: 18, rsh: 162, lua: 90, lfa: 90, rua: 90, rfa: 90 })],
    info: ['Hoher Liegestütz, Hände unter den Schultern.', 'Abwechselnd ein Knie zügig Richtung Brust ziehen.', 'Hüfte bleibt tief, Rücken gerade.', 'Gleichmäßig weiteratmen.'],
  },
  jack: {
    label: 'Hampelmänner', dur: 1100, x: 100, front: true,
    poses: [P({ lua: 100, lfa: 96, rua: 80, rfa: 84, lth: 95, lsh: 92, rth: 85, rsh: 88 }),
            P({ lua: -140, lfa: -115, rua: -40, rfa: -65, lth: 112, lsh: 108, rth: 68, rsh: 72, lift: 6 })],
    info: ['Aufrecht stehen, Arme seitlich am Körper.', 'Springend die Beine grätschen und die Arme über den Kopf führen.', 'Zurück in die Ausgangsposition springen.', 'Locker und rhythmisch bleiben.'],
  },
  crunch: {
    label: 'Crunches', dur: 2200, x: 150,
    poses: [P({ torso: 180, lth: -45, lsh: 60, rth: -42, rsh: 63, lua: 0, lfa: 0, rua: 2, rfa: 2 }),
            P({ torso: 212, lth: -45, lsh: 60, rth: -42, rsh: 63, lua: -18, lfa: -18, rua: -15, rfa: -15 })],
    info: ['Rückenlage, Beine angewinkelt, Füße am Boden.', 'Oberkörper mit Bauchkraft einrollen, Schultern vom Boden lösen.', 'Kinn nicht auf die Brust drücken, Blick schräg nach oben.', 'Langsam wieder ablegen.'],
  },
  wallsit: {
    label: 'Wandsitzen', dur: 3200, x: 128,
    props: [{ t: 'line', x1: 87, y1: 40, x2: 87, y2: 185, w: 6 }],
    poses: [P({ lth: 0, lsh: 90, rth: 2, rsh: 90, lua: 0, lfa: 0, rua: 2, rfa: 2 }),
            P({ lth: 0, lsh: 90, rth: 2, rsh: 90, lua: -4, lfa: -4, rua: -2, rfa: -2 })],
    info: ['Rücken flach an die Wand lehnen.', 'Herunterrutschen, bis die Oberschenkel waagrecht sind.', 'Knie über den Fersen, Gewicht auf den Fersen.', 'Position halten.'],
  },
  pullup: {
    label: 'Klimmzüge', dur: 2800, anchor: 'hands', ax: 100, ay: 34,
    props: [{ t: 'line', x1: 50, y1: 32, x2: 150, y2: 32, w: 5 }],
    poses: [P({ lua: -90, lfa: -90, rua: -88, rfa: -88, lth: 98, lsh: 118, rth: 96, rsh: 116 }),
            P({ lua: 112, lfa: -78, rua: 110, rfa: -80, lth: 100, lsh: 120, rth: 98, rsh: 118 })],
    info: ['Stange etwa schulterbreit im Obergriff fassen.', 'Schulterblätter nach unten ziehen, Bauch anspannen.', 'Hochziehen, bis das Kinn über der Stange ist.', 'Kontrolliert ganz ablassen.'],
  },
  dip: {
    label: 'Dips', dur: 2600, anchor: 'hands', ax: 100, ay: 112,
    props: [{ t: 'line', x1: 70, y1: 114, x2: 130, y2: 114, w: 5 }, { t: 'line', x1: 125, y1: 114, x2: 125, y2: 185, w: 5 }],
    poses: [P({ torso: -84, lua: 90, lfa: 90, rua: 90, rfa: 90, lth: 100, lsh: 150, rth: 100, rsh: 150 }),
            P({ torso: -76, lua: 172, lfa: 88, rua: 170, rfa: 88, lth: 105, lsh: 155, rth: 105, rsh: 155 })],
    info: ['Am Barren mit gestreckten Armen stützen.', 'Oberkörper leicht nach vorne neigen.', 'Ellenbogen nach hinten beugen, bis die Oberarme etwa waagrecht sind.', 'Wieder hochdrücken.'],
  },
  bench: {
    label: 'Bankdrücken', dur: 2600, x: 128, bar: 'plate',
    props: [{ t: 'rect', x: 20, y: 136, w: 82, h: 8 }, { t: 'line', x1: 40, y1: 144, x2: 40, y2: 185, w: 5 }, { t: 'line', x1: 88, y1: 144, x2: 88, y2: 185, w: 5 }],
    poses: [P({ torso: 180, lth: 22, lsh: 92, rth: 24, rsh: 92, lua: -90, lfa: -90, rua: -88, rfa: -88 }),
            P({ torso: 180, lth: 22, lsh: 92, rth: 24, rsh: 92, lua: 60, lfa: -88, rua: 62, rfa: -86 })],
    info: ['Auf der Bank liegen, Füße fest am Boden.', 'Schulterblätter zusammenziehen.', 'Stange kontrolliert zur unteren Brust senken.', 'Nach oben drücken, bis die Arme gestreckt sind.'],
  },
  deadlift: {
    label: 'Kreuzheben', dur: 3000, x: 95, bar: 'plate',
    poses: [P({ lua: 88, lfa: 88, rua: 88, rfa: 88 }),
            P({ torso: -25, lth: 55, lsh: 104, rth: 57, rsh: 104, lua: 92, lfa: 92, rua: 92, rfa: 92 })],
    info: ['Stange nah am Schienbein, Füße hüftbreit.', 'Mit geradem Rücken greifen, Brust raus.', 'Hüfte und Knie gleichzeitig strecken, Stange nah am Körper.', 'Kontrolliert wieder absenken.'],
  },
  press: {
    label: 'Schulterdrücken', dur: 2400, x: 100, front: true, bar: 'front',
    poses: [P({ lua: 160, lfa: -95, rua: 20, rfa: -85 }), P({ lua: -105, lfa: -95, rua: -75, rfa: -85 })],
    info: ['Aufrecht stehen, Bauch und Po anspannen.', 'Stange bzw. Hanteln auf Schulterhöhe.', 'Gerade über den Kopf drücken, bis die Arme gestreckt sind.', 'Kontrolliert zurück auf Schulterhöhe.'],
  },
  row: {
    label: 'Rudern', dur: 2400, x: 95, bar: 'plate',
    poses: [P({ torso: -30, lth: 72, lsh: 100, rth: 74, rsh: 100, lua: 90, lfa: 90, rua: 90, rfa: 90 }),
            P({ torso: -30, lth: 72, lsh: 100, rth: 74, rsh: 100, lua: 195, lfa: 88, rua: 193, rfa: 88 })],
    info: ['Oberkörper mit geradem Rücken nach vorne neigen, Knie leicht gebeugt.', 'Arme hängen gestreckt nach unten.', 'Gewicht zum Bauchnabel ziehen, Ellenbogen nah am Körper.', 'Schulterblätter zusammen, dann langsam ablassen.'],
  },
  rope: {
    label: 'Seilspringen', dur: 700, x: 100, front: true, rope: true,
    poses: [P({ lua: 100, lfa: 150, rua: 80, rfa: 30, ropeY: 1 }), P({ lua: 100, lfa: 150, rua: 80, rfa: 30, lift: 12, ropeY: 0 })],
    info: ['Aufrecht, Ellenbogen nah am Körper.', 'Seil aus den Handgelenken schwingen.', 'Auf den Fußballen kleine, flache Sprünge.', 'Locker in den Knien bleiben.'],
  },
  march: {
    label: 'Allgemein (Bewegung)', dur: 1400, x: 100,
    poses: [P({ lth: 20, lsh: 110, lua: 120, lfa: 80, rua: 40, rfa: 0 }), P({ rth: 20, rsh: 110, rua: 120, rfa: 80, lua: 40, lfa: 0 })],
    info: [],
  },
};

const ANIM_GUESS = [
  [/knieb|squat/, 'squat'], [/liegest|push/, 'pushup'], [/ausfall|lunge/, 'lunge'], [/plank|unterarmst/, 'plank'],
  [/burpee/, 'burpee'], [/mountain|bergsteig|climber/, 'climber'], [/hampel|jumping/, 'jack'], [/crunch|sit.?up|bauch/, 'crunch'],
  [/wandsitz|wall/, 'wallsit'], [/klimmz|pull/, 'pullup'], [/dip/, 'dip'], [/bankdr|bench/, 'bench'],
  [/kreuzheb|deadlift/, 'deadlift'], [/schulter|überkopf|press|military/, 'press'], [/ruder|row/, 'row'], [/seil|rope/, 'rope'],
];
function animFor(ex) {
  if (ex && ex.anim && ANIMS[ex.anim]) return ex.anim;
  const n = (ex?.name || '').toLowerCase();
  for (const [re, k] of ANIM_GUESS) if (re.test(n)) return k;
  return 'march';
}

/* ---------- Geometrie ---------- */
const rad = d => d * Math.PI / 180;
const go = (p, len, deg) => [p[0] + len * Math.cos(rad(deg)), p[1] + len * Math.sin(rad(deg))];

function solve(pose, def) {
  const hip = [0, 0];
  const sh = go(hip, FIG.torso, pose.torso);
  const head = go(sh, FIG.neck + FIG.head, pose.torso);
  const off = def.front ? 11 : 0, hoff = def.front ? 7 : 0;
  const lS = go(sh, off, pose.torso - 90), rS = go(sh, off, pose.torso + 90);
  const lH = go(hip, hoff, pose.torso - 90), rH = go(hip, hoff, pose.torso + 90);
  const lE = go(lS, FIG.ua, pose.lua), lHa = go(lE, FIG.fa, pose.lfa);
  const rE = go(rS, FIG.ua, pose.rua), rHa = go(rE, FIG.fa, pose.rfa);
  const lK = go(lH, FIG.th, pose.lth), lF = go(lK, FIG.sh, pose.lsh);
  const rK = go(rH, FIG.th, pose.rth), rF = go(rK, FIG.sh, pose.rsh);
  const pts = { hip, sh, head, lS, rS, lH, rH, lE, lHa, rE, rHa, lK, lF, rK, rF };
  let dx, dy;
  if (def.anchor === 'hands') {
    dx = def.ax - (lHa[0] + rHa[0]) / 2; dy = def.ay - (lHa[1] + rHa[1]) / 2;
  } else {
    dx = (def.x ?? 100) - (lF[0] + rF[0]) / 2;
    const low = Math.max(lF[1], rF[1], lHa[1], rHa[1]);
    dy = FIG.ground - (pose.lift || 0) - low;
  }
  for (const k in pts) pts[k] = [pts[k][0] + dx, pts[k][1] + dy];
  return pts;
}
const ease = t => (1 - Math.cos(Math.PI * t)) / 2;
function lerpPose(a, b, t) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const va = a[k] ?? (k === 'lift' ? 0 : b[k]), vb = b[k] ?? (k === 'lift' ? 0 : a[k]);
    o[k] = va + (vb - va) * t;
  }
  return o;
}
function poseAt(def, ms) {
  const n = def.poses.length;
  if (n === 1) return def.poses[0];
  // Zwei Posen: hin und zurück. Mehr Posen: der Reihe nach im Kreis.
  const seq = n === 2 ? [0, 1] : def.poses.map((_, i) => i);
  const seg = def.dur / seq.length;
  const tt = ((ms % def.dur) + def.dur) % def.dur;
  const i = Math.floor(tt / seg), t = ease((tt - i * seg) / seg);
  return lerpPose(def.poses[seq[i]], def.poses[seq[(i + 1) % seq.length]], t);
}

/* ---------- SVG ---------- */
const NS = 'http://www.w3.org/2000/svg';
function el(name, attrs, parent) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function line(parent, cls) { return el('line', { class: cls }, parent); }
function setLine(l, a, b) { l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]); }

const activeFigures = new Set();
let figLoop = null;
function loop(now) {
  activeFigures.forEach(f => { if (!f.svg.isConnected) activeFigures.delete(f); else if (!f.paused) f.draw(now - f.t0); });
  figLoop = activeFigures.size ? requestAnimationFrame(loop) : null;
}

function createFigure(container, key, opts = {}) {
  const def = ANIMS[key] || ANIMS.march;
  container.innerHTML = '';
  const svg = el('svg', { viewBox: '0 0 200 200', class: 'figure' + (opts.dim ? ' dim' : '') }, container);
  el('line', { x1: 8, y1: FIG.ground + 3, x2: 192, y2: FIG.ground + 3, class: 'fg-ground' }, svg);
  (def.props || []).forEach(p => {
    if (p.t === 'line') el('line', { x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2, class: 'fg-prop', 'stroke-width': p.w || 4 }, svg);
    if (p.t === 'rect') el('rect', { x: p.x, y: p.y, width: p.w, height: p.h, rx: 3, class: 'fg-prop-fill' }, svg);
  });
  const rope = def.rope ? el('path', { class: 'fg-rope' }, svg) : null;
  const far = def.front ? '' : ' far';
  const L = {
    rArmU: line(svg, 'fg-limb' + far), rArmF: line(svg, 'fg-limb' + far),
    rLegU: line(svg, 'fg-limb' + far), rLegF: line(svg, 'fg-limb' + far),
    shoulders: line(svg, 'fg-limb'), hips: line(svg, 'fg-limb'),
    torso: line(svg, 'fg-limb'),
    lLegU: line(svg, 'fg-limb'), lLegF: line(svg, 'fg-limb'),
    lArmU: line(svg, 'fg-limb'), lArmF: line(svg, 'fg-limb'),
  };
  const head = el('circle', { r: FIG.head, class: 'fg-head' }, svg);
  let barEl = null, plates = [];
  if (def.bar === 'plate') barEl = el('circle', { r: 13, class: 'fg-plate' }, svg);
  if (def.bar === 'front') {
    barEl = line(svg, 'fg-bar');
    plates = [el('rect', { width: 7, height: 26, rx: 2, class: 'fg-plate' }, svg), el('rect', { width: 7, height: 26, rx: 2, class: 'fg-plate' }, svg)];
  }
  const f = {
    svg, paused: false, t0: performance.now(),
    draw(ms) {
      const pose = poseAt(def, ms * (opts.speed || 1));
      const p = solve(pose, def);
      setLine(L.torso, p.hip, p.sh);
      setLine(L.shoulders, p.lS, p.rS); setLine(L.hips, p.lH, p.rH);
      setLine(L.lArmU, p.lS, p.lE); setLine(L.lArmF, p.lE, p.lHa);
      setLine(L.rArmU, p.rS, p.rE); setLine(L.rArmF, p.rE, p.rHa);
      setLine(L.lLegU, p.lH, p.lK); setLine(L.lLegF, p.lK, p.lF);
      setLine(L.rLegU, p.rH, p.rK); setLine(L.rLegF, p.rK, p.rF);
      head.setAttribute('cx', p.head[0]); head.setAttribute('cy', p.head[1]);
      if (def.bar === 'plate') {
        barEl.setAttribute('cx', (p.lHa[0] + p.rHa[0]) / 2); barEl.setAttribute('cy', (p.lHa[1] + p.rHa[1]) / 2);
      } else if (def.bar === 'front') {
        const y = (p.lHa[1] + p.rHa[1]) / 2;
        setLine(barEl, [p.lHa[0] - 22, y], [p.rHa[0] + 22, y]);
        plates[0].setAttribute('x', p.lHa[0] - 20); plates[0].setAttribute('y', y - 13);
        plates[1].setAttribute('x', p.rHa[0] + 13); plates[1].setAttribute('y', y - 13);
      }
      if (rope) {
        const yBottom = Math.max(p.lF[1], p.rF[1]) + 4, yTop = p.head[1] - 30;
        const cy = yTop + (yBottom - yTop) * pose.ropeY;
        const midY = 2 * cy - (p.lHa[1] + p.rHa[1]) / 2;
        rope.setAttribute('d', `M${p.lHa[0]},${p.lHa[1]} Q100,${midY} ${p.rHa[0]},${p.rHa[1]}`);
      }
    },
    stop() { activeFigures.delete(f); },
  };
  f.draw(0);
  if (!opts.still) {
    activeFigures.add(f);
    if (!figLoop) figLoop = requestAnimationFrame(loop);
  }
  return f;
}
