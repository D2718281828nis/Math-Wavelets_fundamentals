// Application and teaching pages: 2-D DWT step by step, a brain-injury CT
// phantom, EEG and ECG time series, and crisp versus fuzzy wavelets.
// app.js passes its UI helpers in; this module owns state keys, views and drawing.
import {cwtPower, fuzzyImage, spectrum, continuousMothers} from './dsp.js';
import {bars, mosaic, heat, colors} from './charts.js';
import * as D from './clinic-dsp.js';

const mono = '10px ui-monospace, Consolas, monospace';
const FZ = colors[0], OW = colors[1], REF = colors[2], INK = '#8e9b93';
const bandColors = ['#5768aa', '#3c8fb0', '#197558', '#c07839', '#a8443a'];
const defaults = {
  imgSource: 'shapes', imgWavelet: 'haar', imgLevels: 2, imgStep: 2, imgLine: 100, imgKeep: 5, imgEx: '1', imgCell: {r: 2, c: 5},
  medLesion: 'contusion', medNoise: 0.05, medWavelet: 'db2', medT: 1, medFeature: 'texture',
  bioMode: 'eeg', bioChannel: 'O1-G2', bioWin: 10, bioK: 4,
  bioRhythm: 'pvc', bioHR: 72, bioBW: 0.4, bioPL: 0.15, bioEMG: 0.08,
  cfProbe: 0.37, cfNodes: 12, cfShift: 0, cfNoise: 0.25, cfT: 1, cfW: 0.5,
  sfMother: 'morl', sfRate: '128', sfMin: 3, sfMax: 96, sfCount: 25, sfSpacing: 'linear', sfSignal: 'chirp', sfProbe: 16
};
// Central frequencies Fc (cycles per sample at scale 1). pywt.central_frequency
// takes the FFT peak of psi sampled on 2^8 points of its support, so its value
// is quantised; the analytic value is the peak omega / 2pi of the formula used here.
const centralFc = {morl: {pywt: 0.8125, exact: 5 / (2 * Math.PI)}, mexh: {pywt: 0.25, exact: Math.SQRT2 / (2 * Math.PI)}, gaus1: {pywt: 0.2, exact: Math.SQRT2 / (2 * Math.PI)}};
const palette = [[33, 30, 69], [56, 79, 152], [25, 140, 155], [122, 203, 154], [250, 231, 154]];
// Scalogram with a scale axis on the left and the matching frequency axis on the right.
function dualHeat(canvas, rows, o) {
  const {ctx, w, h} = surface(canvas);
  const left = 50, right = w - 58, top = 14, bottom = h - 34, {aMin, aMax, log, freq, duration, probe} = o;
  const aAt = y => { const u = (y - top) / (bottom - top); return log ? aMin * (aMax / aMin) ** u : aMin + (aMax - aMin) * u; };
  const yAt = a => top + (log ? Math.log(a / aMin) / Math.log(aMax / aMin) : (a - aMin) / (aMax - aMin)) * (bottom - top);
  const H = Math.max(1, Math.round(bottom - top)), n = rows[2].length, W = Math.min(n, Math.max(1, Math.round(right - left)));
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const inner = off.getContext('2d'), px = inner.createImageData(W, H);
  let ref = 1e-12;
  // Power divided by scale (Torrence–Compo rectification) so no scale is favoured.
  for (let a = Math.max(2, Math.floor(aMin)); a <= Math.min(rows.length - 1, Math.ceil(aMax)); a++) for (const v of rows[a]) ref = Math.max(ref, v / a);
  for (let y = 0; y < H; y++) {
    const ai = Math.min(rows.length - 1, Math.max(2, Math.round(aAt(top + (y + 0.5) / H * (bottom - top))))), row = rows[ai];
    for (let x = 0; x < W; x++) {
      const i0 = Math.floor(x / W * n), i1 = Math.max(i0 + 1, Math.floor((x + 1) / W * n));
      let v = 0; for (let i = i0; i < i1; i++) v += row[i]; v /= (i1 - i0) * ai;
      const t = Math.min(1, Math.max(0, 1 + 10 * Math.log10(Math.max(v / ref, 1e-12)) / 36)) * 4, j = Math.min(3, Math.floor(t));
      const c = palette[j].map((p0, k) => p0 + (palette[j + 1][k] - p0) * (t - j));
      px.data.set([c[0], c[1], c[2], 255], 4 * (y * W + x));
    }
  }
  inner.putImageData(px, 0, 0);
  ctx.drawImage(off, left, top, right - left, bottom - top);
  ctx.font = mono; ctx.textBaseline = 'middle'; ctx.fillStyle = '#57675c';
  ctx.textAlign = 'left'; ctx.fillText(o.leftLabel, 1, 6); ctx.textAlign = 'right'; ctx.fillText(o.rightLabel, w - 1, 6);
  // Left: evenly spaced scales. Right: round frequencies at their (uneven) scale positions.
  const aStep = niceStep((aMax - aMin) / 6);
  const ticksA = log ? [2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128].filter(a => a >= aMin && a <= aMax) : [];
  if (!log) for (let a = Math.ceil(aMin / aStep) * aStep; a <= aMax + 1e-9; a += aStep) ticksA.push(a);
  ctx.textAlign = 'right';
  for (const a of ticksA) { ctx.fillText(label(a), left - 6, yAt(a)); ctx.fillRect(left - 4, yAt(a), 4, 1); }
  const fHi = freq(aMin), fLo = freq(aMax), cand = [];
  for (const d of [0.01, 0.1, 1, 10, 100, 1000]) for (const m of [1, 1.5, 2, 3, 4, 5, 6, 8]) cand.push(d * m);
  let last = -1e9;
  ctx.textAlign = 'left';
  for (const f of cand.filter(f => f >= fLo && f <= fHi).sort((a, b) => b - a)) {
    const y = yAt(freq.inverse(f));
    if (y - last < 15) continue;
    last = y;
    ctx.fillText(label(f), right + 7, y); ctx.fillRect(right, y, 4, 1);
  }
  ctx.textAlign = 'center';
  const ts = niceStep(duration / (w < 360 ? 4 : 8));
  for (let t = 0; t <= duration + 1e-9; t += ts) ctx.fillText(label(Number(t.toFixed(4))), left + t / duration * (right - left), bottom + 10);
  ctx.fillText(o.xLabel, (left + right) / 2, h - 6);
  if (probe >= aMin && probe <= aMax) {
    const y = yAt(probe);
    ctx.strokeStyle = '#fff'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#c07839'; ctx.fillRect(0, y - 8, left - 2, 16); ctx.fillRect(right + 2, y - 8, w - right - 2, 16);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText(label(probe), left - 6, y); ctx.textAlign = 'left'; ctx.fillText(label(Number(freq(probe).toPrecision(3))), right + 6, y);
  }
}

// ---------------------------------------------------------------------------
// Canvas helpers (same look as charts.js).
// ---------------------------------------------------------------------------
function surface(canvas) {
  const {width: w, height: h} = canvas.getBoundingClientRect();
  const pixel = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * pixel); canvas.height = Math.round(h * pixel);
  const ctx = canvas.getContext('2d');
  ctx.scale(pixel, pixel);
  return {ctx, w, h};
}
function niceStep(raw) {
  const p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
const label = v => Math.abs(v) >= 100 || v === 0 ? v.toFixed(0) : String(Number(v.toPrecision(3)));
// Polyline with min/max decimation when there are more samples than pixels.
function trace(ctx, data, x0, x1, px0, px1, yy) {
  const L = data.length, width = px1 - px0;
  ctx.beginPath();
  if (L > 2 * width) {
    for (let p = 0; p < width; p++) {
      const a = Math.floor(p / width * L), b = Math.max(a + 1, Math.floor((p + 1) / width * L));
      let lo = Infinity, hi = -Infinity;
      for (let i = a; i < b; i++) { if (data[i] < lo) lo = data[i]; if (data[i] > hi) hi = data[i]; }
      if (p === 0) ctx.moveTo(px0 + p, yy(lo)); else ctx.lineTo(px0 + p, yy(lo));
      ctx.lineTo(px0 + p, yy(hi));
    }
  } else data.forEach((v, i) => { const x = px0 + (x0 + (x1 - x0) * i / L - x0) / (x1 - x0) * width; if (i) ctx.lineTo(x, yy(v)); else ctx.moveTo(x, yy(v)); });
  ctx.stroke();
}
// series: [{data, color, width, dash, points:[[x,y]], marker}]; data spans [x0, x1).
function plot(canvas, series, o = {}) {
  const {ctx, w, h} = surface(canvas);
  const left = 50, top = 21, right = w - 10, bottom = h - 34, x0 = o.x0 ?? 0, x1 = o.x1;
  let lo = o.yMin, hi = o.yMax;
  if (lo === undefined || hi === undefined) {
    let a = Infinity, b = -Infinity;
    for (const s of series) {
      if (s.data) for (const v of s.data) { if (v < a) a = v; if (v > b) b = v; }
      if (s.points) for (const p of s.points) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
    }
    for (const l of o.hlines || []) { a = Math.min(a, l.y); b = Math.max(b, l.y); }
    if (!(b > a)) { a -= 1; b += 1; }
    const pad = (b - a) * 0.07;
    lo = lo ?? a - pad; hi = hi ?? b + pad;
  }
  const xx = x => left + (x - x0) / (x1 - x0) * (right - left), yy = y => bottom - (y - lo) / (hi - lo) * (bottom - top);
  ctx.font = mono; ctx.textBaseline = 'middle'; ctx.fillStyle = '#57675c';
  ctx.textAlign = 'left'; ctx.fillText(o.yLabel || '', 1, 8);
  for (const [a, b, color] of o.spans || []) { ctx.fillStyle = color || '#c0783918'; ctx.fillRect(xx(a), top, xx(b) - xx(a), bottom - top); }
  ctx.fillStyle = '#57675c';
  const xs = niceStep((x1 - x0) / (w < 360 ? 4 : 8));
  for (let x = Math.ceil(x0 / xs) * xs; x <= x1 + 1e-9; x += xs) {
    ctx.beginPath(); ctx.moveTo(xx(x), top); ctx.lineTo(xx(x), bottom); ctx.strokeStyle = '#e5eae3'; ctx.lineWidth = 1; ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillText(label(Number(x.toFixed(6))), xx(x), bottom + 10);
  }
  const ys = niceStep((hi - lo) / (h < 150 ? 2 : 4));
  ctx.textAlign = 'right';
  for (let y = Math.ceil(lo / ys) * ys; y <= hi + 1e-9; y += ys) {
    ctx.beginPath(); ctx.moveTo(left, yy(y)); ctx.lineTo(right, yy(y)); ctx.strokeStyle = '#e0e7df'; ctx.stroke();
    ctx.fillText(label(Number(y.toFixed(6))), left - 6, yy(y));
  }
  ctx.textAlign = 'center'; ctx.fillText(o.xLabel || '', (left + right) / 2, h - 6);
  ctx.save(); ctx.beginPath(); ctx.rect(left, top - 2, right - left, bottom - top + 4); ctx.clip();
  for (const l of o.hlines || []) {
    ctx.setLineDash(l.dash || [4, 4]); ctx.strokeStyle = l.color || '#7a4418'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(left, yy(l.y)); ctx.lineTo(right, yy(l.y)); ctx.stroke();
  }
  for (const l of o.vlines || []) {
    ctx.setLineDash(l.dash || [3, 3]); ctx.strokeStyle = l.color || '#7a4418'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(xx(l.x), top); ctx.lineTo(xx(l.x), bottom); ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const s of series) {
    if (s.data) {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 1.4; ctx.setLineDash(s.dash || []);
      const end = s.endpoint ? x0 + (x1 - x0) * s.data.length / (s.data.length - 1) : x1;
      trace(ctx, s.data, x0, end, xx(x0), xx(end), yy);
      ctx.setLineDash([]);
    }
    for (const [x, y] of s.points || []) {
      ctx.fillStyle = s.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
      ctx.beginPath();
      if (s.marker === 'tri') { ctx.moveTo(xx(x), yy(y) - 9); ctx.lineTo(xx(x) - 4.5, yy(y) - 16); ctx.lineTo(xx(x) + 4.5, yy(y) - 16); ctx.closePath(); }
      else ctx.arc(xx(x), yy(y), s.radius || 3, 0, 2 * Math.PI);
      ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
  return {ctx, xx, yy, left, right, top, bottom};
}
// Stacked traces: rows [{label, sub, data, color, scale}] over [0, duration).
function traces(canvas, rows, duration, o = {}) {
  const {ctx, w, h} = surface(canvas);
  const left = o.left ?? (w < 420 ? 64 : 96), right = w - 10, top = 6, bottom = h - 28, slot = (bottom - top) / rows.length;
  const xx = t => left + t / duration * (right - left);
  ctx.font = mono; ctx.textBaseline = 'middle';
  for (const [a, b, color] of o.spans || []) { ctx.fillStyle = color || '#c0783920'; ctx.fillRect(xx(a), top, xx(b) - xx(a), bottom - top); }
  const xs = niceStep(duration / (w < 360 ? 4 : 8));
  ctx.fillStyle = '#57675c'; ctx.textAlign = 'center';
  for (let t = 0; t <= duration + 1e-9; t += xs) {
    ctx.beginPath(); ctx.moveTo(xx(t), top); ctx.lineTo(xx(t), bottom); ctx.strokeStyle = '#edf1ea'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillText(label(t + (o.offset || 0)), xx(t), bottom + 10);
  }
  ctx.fillText(o.xLabel || '', (left + right) / 2, h - 6);
  rows.forEach((row, k) => {
    const mid = top + slot * (k + 0.5);
    let peak = row.scale;
    if (!peak) { peak = 1e-12; for (const v of row.data) peak = Math.max(peak, Math.abs(v)); }
    const yy = v => mid - v / peak * slot * 0.46;
    ctx.save(); ctx.beginPath(); ctx.rect(left, mid - slot / 2, right - left, slot); ctx.clip();
    ctx.strokeStyle = '#e3e8e1'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(left, mid); ctx.lineTo(right, mid); ctx.stroke();
    ctx.strokeStyle = row.color || '#172c27'; ctx.lineWidth = row.width || 1.05;
    trace(ctx, row.data, 0, duration, left, right, yy);
    for (const m of row.marks || []) {
      ctx.fillStyle = m.color; ctx.beginPath();
      const x = xx(m.t), y = mid - slot * 0.42;
      ctx.moveTo(x, y + 6); ctx.lineTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    if (k) { ctx.strokeStyle = '#dce2d9'; ctx.beginPath(); ctx.moveTo(4, mid - slot / 2); ctx.lineTo(right, mid - slot / 2); ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.fillStyle = row.labelColor || '#172c27';
    ctx.font = '600 11px ui-monospace, Consolas, monospace'; ctx.fillText(row.label, 4, mid - (row.sub ? 6 : 0));
    ctx.font = mono; ctx.fillStyle = '#607166';
    if (row.sub) ctx.fillText(row.sub, 4, mid + 7);
  });
}
// Grayscale image with fixed display window, optional red overlay and contour.
function gray(canvas, img, o = {}) {
  const {ctx, w, h} = surface(canvas);
  const n = img.length, side = Math.min(w, h), x0 = (w - side) / 2;
  let lo = o.lo, hi = o.hi;
  if (lo === undefined) {
    lo = Infinity; hi = -Infinity;
    for (const row of img) for (const v of row) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    if (o.signed) { const p = Math.max(Math.abs(lo), Math.abs(hi), 1e-9); lo = -p; hi = p; }
  }
  const off = document.createElement('canvas'); off.width = n; off.height = n;
  const inner = off.getContext('2d'), px = inner.createImageData(n, n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const t = Math.min(1, Math.max(0, (img[r][c] - lo) / (hi - lo)));
    let rgb = [255 * t, 255 * t, 255 * t];
    const a = o.overlay ? Math.min(1, Math.max(0, (o.overlay[r][c] - 0.3) / 0.5)) * 0.8 : 0;
    if (a > 0) rgb = rgb.map((v, i) => v * (1 - a) + [232, 72, 44][i] * a);
    if (o.contour && o.contour[r][c]) rgb = [64, 214, 230];
    px.data.set([rgb[0], rgb[1], rgb[2], 255], 4 * (r * n + c));
  }
  inner.putImageData(px, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, x0, 0, side, side);
  return {ctx, x0, side, scale: side / n};
}
const contourOf = mask => mask.map((row, r) => row.map((v, c) => v >= 0.5 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dr, dc]) => (mask[r + dr]?.[c + dc] ?? 0) < 0.5)));

// ---------------------------------------------------------------------------
// Data loading (real EEG excerpt) and caching.
// ---------------------------------------------------------------------------
let eegLong, eegLongError = false, eegLoading = false;
const memo = new Map();
function cached(key, f) {
  if (!memo.has(key)) { if (memo.size > 40) memo.clear(); memo.set(key, f()); }
  return memo.get(key);
}
function imageSource(kind) {
  return cached('img/' + kind, () => kind === 'phantom' ? D.brainPhantom('contusion', 0).clean
    : kind === 'orient' ? D.orientationImage(256) : fuzzyImage(0, 256));
}

export function setupClinic(ui) {
  const {state, tr, slider, buttons, card, instruction, readout, icon, swatches, group, $} = ui;
  Object.assign(state, defaults);
  const f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), pct = v => (100 * v).toFixed(1) + '%';
  const sec = () => tr('s', 'с'), time = () => tr('Time (s)', 'Время (с)');
  const sources = items => '<section class="card sources"><h2>' + tr('Sources', 'Источники') + '</h2><ol>' + items.map(x => '<li>' + x + '</li>').join('') + '</ol></section>';
  const doi = (text, id) => text + ' <a href="https://doi.org/' + id + '" target="_blank" rel="noopener">doi:' + id + '</a>';
  const twoCanvas = (title, desc, ids, opts = {}) => '<section class="card"><div class="cardhead">' + icon(opts.icon || 'wave') + '<h2>' + title + '</h2>' + (opts.tag ? '<span class="meta">' + opts.tag + '</span>' : '') + '</div><p class="desc">' + desc + '</p>' +
    ids.map(([id, cap]) => '<p class="subcap">' + cap + '</p><canvas id="' + id + '" class="chart compact" role="img" aria-label="' + cap + '"></canvas>').join('') + (opts.foot || '') + '</section>';

  const names = () => ({
    image: tr('DWT of an image, step by step', 'DWT изображения по шагам'),
    scalefreq: tr('Scale to frequency', 'Масштаб → частота'),
    crisp: tr('Crisp vs fuzzy wavelets', 'Чёткие и нечёткие вейвлеты'),
    biosignals: tr('EEG and ECG', 'ЭЭГ и ЭКГ'),
    medical: tr('Brain injury on CT', 'Черепно-мозговая травма на КТ')
  });
  const subtitles = () => ({
    scalefreq: tr('How pywt.scale2frequency turns a CWT scale into hertz: the f = Fc·fs/a hyperbola, scale grids and a scalogram with both axes at once.', 'Как pywt.scale2frequency переводит масштаб CWT в герцы: гипербола f = Fc·fs/a, сетки масштабов и скейлограмма сразу с двумя осями.'),
    image: tr('Work through an 8 × 8 block by hand, then watch every row and column pass of the 2-D DWT on a real image, and compress it.', 'Разберите блок 8 × 8 вручную, затем проследите каждый проход по строкам и столбцам двумерного DWT на изображении и сожмите его.'),
    crisp: tr('Compare crisp blocks and fuzzy memberships: partition, approximation, shift sensitivity and thresholding — and see why the fuzzy version is used.', 'Сравните чёткие блоки и нечёткие функции принадлежности: разбиение, аппроксимация, чувствительность к сдвигу и пороговая обработка — и почему используют нечёткий вариант.'),
    biosignals: tr('Real 32-second, 8-channel EEG split into δ–γ rhythms with artifact suppression, and an ECG cleaned and segmented beat by beat.', 'Реальная 32-секундная 8-канальная ЭЭГ, разложенная на ритмы δ–γ с подавлением артефакта, и ЭКГ, очищенная и размеченная по ударам.'),
    medical: tr('A simulated head CT with a hematoma, contusion or microbleeds: wavelet denoising, subband features and an abnormality map.', 'Смоделированная КТ головы с гематомой, контузией или микрокровоизлияниями: вейвлет-шумоподавление, признаки подполос и карта отклонений.')
  });

  // ------------------------------------------------------------------ image
  function imageView() {
    const J = state.imgLevels;
    state.imgStep = Math.min(state.imgStep, 2 * J);
    const head = '<section class="card source"><h2>' + tr('Image', 'Изображение') + '</h2>' +
      buttons('imgSource', [['shapes', tr('Shapes', 'Фигуры')], ['orient', tr('Stripes and edges', 'Полосы и края')], ['phantom', tr('Brain CT phantom', 'Фантом КТ мозга')]]) +
      '<span class="metrics">256 × 256 · ' + tr('periodic boundary', 'периодическая граница') + '</span><div class="controls">' +
      group(tr('Wavelet', 'Вейвлет'), buttons('imgWavelet', [['haar', 'Haar'], ['db2', 'D4 · db2'], ['db4', 'db4 · D8']])) + slider('imgLevels', tr('Levels J', 'Уровни J'), 1, 3) +
      '<p class="desc wide" id="imgWaveletNote" style="margin:0;flex-basis:100%"></p></div></section>';
    const steps = [['1', '1 · ' + tr('rows', 'строки')], ['2', '2 · ' + tr('columns', 'столбцы')], ['3', '3 · ' + tr('rows, level 2', 'строки, ур. 2')], ['4', '4 · ' + tr('columns, level 2', 'столбцы, ур. 2')]];
    return head +
      '<section class="card panel"><div class="cardhead">' + icon('dwt') + '<h2>' + tr('Worked example: 8 × 8 pixels by hand', 'Разбор вручную: 8 × 8 пикселей') + '</h2><span class="meta">Haar · (a+b)/2 · (a−b)/2</span></div>' +
      '<p class="desc">' + tr('A dark background (8), a bright 4 × 4 square (40) and one very bright pixel (90). For readability the pair rule here is average (a+b)/2 and half-difference (a−b)/2; the orthonormal Haar used everywhere else multiplies both by √2. Click any number on the right to see where it came from.', 'Тёмный фон (8), яркий квадрат 4 × 4 (40) и один очень яркий пиксель (90). Для наглядности пара преобразуется в среднее (a+b)/2 и полуразность (a−b)/2; ортонормированный Хаар на остальных страницах умножает оба числа на √2. Нажмите на любое число справа, чтобы увидеть, откуда оно взялось.') + '</p>' +
      '<div class="controls">' + group(tr('Step', 'Шаг'), buttons('imgEx', steps)) + '</div>' +
      '<p class="flow-step" id="exText"></p><div class="ex-pair"><figure><figcaption id="exBeforeCap"></figcaption><div id="exBefore"></div></figure><div class="ex-arrow" aria-hidden="true">→</div><figure><figcaption id="exAfterCap"></figcaption><div id="exAfter"></div></figure></div>' +
      '<p class="readout" id="exFormula" aria-live="polite"></p></section>' +
      '<div class="grid">' + card('img-steps', tr('The same passes on a 256 × 256 image', 'Те же проходы на изображении 256 × 256'), tr('Odd steps filter rows, even steps filter columns of the current top-left block. Approximations are scaled linearly, details around mid-grey per subband. The orange line marks the row or column plotted on the right.', 'Нечётные шаги фильтруют строки, чётные — столбцы текущего левого верхнего блока. Аппроксимации показаны в линейной шкале, детали — относительно серого в каждой подполосе. Оранжевая линия — строка или столбец, показанные справа.'),
        {grid: true, height: 'square', tag: 'step ' + state.imgStep + ' / ' + 2 * J, controls: slider('imgStep', tr('Step', 'Шаг'), 0, 2 * J) + slider('imgLine', tr('Row / column', 'Строка / столбец'), 0, 255), foot: '<p class="flow-step" id="imgStepText"></p>'}) +
      twoCanvas(tr('Follow one line through the step', 'Одна линия до и после шага'), tr('Left half after the step: low-pass output (a squeezed copy). Right half: high-pass output, non-zero only where the line crosses an edge or texture.', 'Левая половина после шага — выход НЧ-фильтра (сжатая копия). Правая — выход ВЧ-фильтра, ненулевой только там, где линия пересекает край или текстуру.'),
        [['img-before', tr('Before the step', 'До шага')], ['img-after', tr('After the step: [ low | high ]', 'После шага: [ НЧ | ВЧ ]')]], {icon: 'filter', foot: readout('imgEnergy')}) + '</div>' +
      '<div class="grid">' + card('img-recon', tr('Compression: keep the largest coefficients', 'Сжатие: оставить крупнейшие коэффициенты'), tr('All J levels are computed, LL is kept, and only the chosen share of detail coefficients with the largest magnitude survives. Then the inverse DWT rebuilds the image.', 'Вычисляются все J уровней, LL сохраняется, а из коэффициентов деталей остаётся только выбранная доля наибольших по модулю. Затем обратное DWT восстанавливает изображение.'),
        {grid: true, height: 'square', icon: 'scales', controls: slider('imgKeep', tr('Detail coefficients kept, %', 'Сохранено деталей, %'), 1, 50), foot: readout('imgPsnr') + readout('imgCompare')}) +
      card('img-error', tr('What was lost', 'Что потеряно'), tr('Reconstruction minus original, scaled symmetrically. Errors concentrate at edges, where the discarded small details lived.', 'Восстановление минус оригинал в симметричной шкале. Ошибки сосредоточены на краях, где находились отброшенные мелкие детали.'), {grid: true, height: 'square'}) + '</div>' +
      instruction(tr('Choose “Stripes and edges”, set the step to 2: vertical stripes go to HL₁, horizontal stripes to LH₁, the checkerboard splits between HL₁ and LH₁ with only its corners in HH₁, and the disk leaves a thin ring in all three. Then compare the wavelets in the line under PSNR: on stripes (flat blocks) Haar becomes exact once 10–20% of details are kept; on “Shapes” (gradient and waves) db4 wins by 8–13 dB at 5%.', 'Выберите «Полосы и края» и шаг 2: вертикальные полосы попадают в HL₁, горизонтальные — в LH₁, шахматная доска делится между HL₁ и LH₁, и только её углы попадают в HH₁, а круг оставляет тонкое кольцо во всех трёх. Затем сравните вейвлеты в строке под PSNR: на полосах (ровные блоки) Хаар становится точным, когда сохранено 10–20% деталей; на «Фигурах» (градиент и волны) db4 выигрывает 8–13 дБ при 5%.')) +
      sources([doi('S. Mallat. “A Theory for Multiresolution Signal Decomposition: The Wavelet Representation.” <i>IEEE TPAMI</i> 11(7) (1989), 674–693.', '10.1109/34.192463'),
        doi('M. Antonini, M. Barlaud, P. Mathieu, I. Daubechies. “Image Coding Using Wavelet Transform.” <i>IEEE Trans. Image Processing</i> 1(2) (1992), 205–220.', '10.1109/83.136597')]);
  }
  const exData = D.example8Steps();
  function explainEx(step) {
    return [
      '',
      tr('<b>Step 1 · level 1, rows.</b> Each row of 8 numbers becomes 4 averages (L₁) and 4 half-differences (H₁). The square’s left edge (columns 2|3) and right edge (6|7) fall inside a pair, so they appear in H₁. Flat background gives 0.', '<b>Шаг 1 · уровень 1, строки.</b> Каждая строка из 8 чисел превращается в 4 средних (L₁) и 4 полуразности (H₁). Левый (столбцы 2|3) и правый (6|7) края квадрата попадают внутрь пары, поэтому видны в H₁. Ровный фон даёт 0.'),
      tr('<b>Step 2 · level 1, columns.</b> The same rule runs down every column of L₁ and H₁. LL₁ holds 2 × 2 block means, HL₁ the vertical edges, LH₁ the horizontal ones, HH₁ the diagonal detail — the isolated bright pixel shows up in all detail bands. The square’s top and bottom edges sit between pairs, so LH₁ misses them.', '<b>Шаг 2 · уровень 1, столбцы.</b> То же правило применяется к каждому столбцу L₁ и H₁. LL₁ содержит средние блоков 2 × 2, HL₁ — вертикальные края, LH₁ — горизонтальные, HH₁ — диагональные детали; одиночный яркий пиксель виден во всех трёх подполосах деталей. Верхний и нижний края квадрата лежат между парами, поэтому LH₁ их не видит.'),
      tr('<b>Step 3 · level 2, rows.</b> Only the 4 × 4 LL₁ block is transformed again; level-1 details stay as they are.', '<b>Шаг 3 · уровень 2, строки.</b> Повторно преобразуется только блок LL₁ размером 4 × 4; детали первого уровня не меняются.'),
      tr('<b>Step 4 · level 2, columns.</b> LL₂ holds 4 × 4 block means. The horizontal edges missed at level 1 now appear in LH₂. Of 64 numbers, most details are exactly 0 — this sparsity is what wavelet compression (JPEG 2000) exploits.', '<b>Шаг 4 · уровень 2, столбцы.</b> LL₂ содержит средние блоков 4 × 4. Горизонтальные края, пропущенные на первом уровне, теперь видны в LH₂. Из 64 чисел большинство деталей равно 0 — именно эту разреженность использует вейвлет-сжатие (JPEG 2000).')][step];
  }
  function exSources(step, r, c) {
    const op = exData.ops[step - 1], m = op.m;
    if (r >= m || c >= m) return {cells: [[r, c]], same: true};
    if (op.dir === 'rows') { const k = c % (m / 2); return {cells: [[r, 2 * k], [r, 2 * k + 1]], low: c < m / 2, op}; }
    const k = r % (m / 2); return {cells: [[2 * k, c], [2 * k + 1, c]], low: r < m / 2, op};
  }
  function exTable(S, side, step, src, sel) {
    const flat = S.M.flat().map(Math.abs), peak = Math.max(...flat, 1), op = exData.ops[step - 1];
    const fmt = v => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0$/, '')).replace('-', '−');
    let html = '<table class="extable"><tbody>';
    S.M.forEach((row, r) => {
      html += '<tr>' + row.map((v, c) => {
        const lab = S.L[r][c], approx = lab === 'x' || lab.startsWith('L') && (lab.length === 2 || lab[1] === 'L');
        const active = side === 'before' ? r < op.m && c < op.m : true;
        const bg = approx ? 'rgba(25,117,88,' + (0.06 + 0.42 * Math.abs(v) / peak).toFixed(3) + ')' : v === 0 ? '#fbfcf9' : 'rgba(192,120,57,' + (0.12 + 0.6 * Math.abs(v) / peak).toFixed(3) + ')';
        const cls = [src.some(([a, b]) => a === r && b === c) ? 'src' : '', sel && sel.r === r && sel.c === c ? 'sel' : '', active ? '' : 'still'].join(' ').trim();
        const attrs = side === 'after' ? ' data-excell="' + r + '-' + c + '" tabindex="0" role="button" aria-label="' + lab + ' ' + fmt(v) + '"' : '';
        return '<td class="' + cls + '" style="background:' + bg + '"' + attrs + '><span>' + fmt(v) + '</span><small>' + (lab === 'x' ? '' : lab.replace(/(\d)/, '<sub>$1</sub>')) + '</small></td>';
      }).join('') + '</tr>';
    });
    return html + '</tbody></table>';
  }
  function drawExample() {
    const step = Number(state.imgEx), before = exData.states[step - 1], after = exData.states[step];
    const sel = state.imgCell, src = exSources(step, sel.r, sel.c);
    $('exText').innerHTML = explainEx(step);
    $('exBeforeCap').textContent = step === 1 ? tr('Input image', 'Исходное изображение') : tr('After step ', 'После шага ') + (step - 1);
    $('exAfterCap').textContent = tr('After step ', 'После шага ') + step;
    $('exBefore').innerHTML = exTable(before, 'before', step, src.cells, null);
    $('exAfter').innerHTML = exTable(after, 'after', step, [], sel);
    const v = after.M[sel.r][sel.c], lab = after.L[sel.r][sel.c].replace(/(\d)/, '$1');
    if (src.same) $('exFormula').textContent = lab + '[' + sel.r + ',' + sel.c + '] = ' + v + ' · ' + tr('unchanged: outside the block transformed at this step', 'не изменился: вне блока, преобразуемого на этом шаге');
    else {
      const [a, b] = src.cells.map(([r, c]) => before.M[r][c]), fmt = x => String(Number(x.toFixed(3))).replace('-', '−');
      $('exFormula').textContent = lab + '[' + sel.r + ',' + sel.c + '] = (' + fmt(a) + (src.low ? ' + ' : ' − ') + fmt(b) + ') / 2 = ' + fmt(v) + ' · ' +
        (src.op.dir === 'rows' ? tr('neighbours in a row', 'соседи по строке') : tr('neighbours in a column', 'соседи по столбцу')) + ' (' + src.cells.map(([r, c]) => r + ',' + c).join(' & ') + ')';
    }
  }
  let lastLevels;
  const waveletInfo = {haar: [2, 1], db2: [4, 2], db4: [8, 4]};
  function drawImage() {
    drawExample();
    const J = state.imgLevels, kind = state.imgWavelet, img = imageSource(state.imgSource), n = img.length;
    const stepSlider = document.querySelector('[data-value="imgStep"]');
    // A new J jumps the step view to the full J-level decomposition, so the
    // slider visibly changes the mosaic and not only the compression cards.
    if (lastLevels !== undefined && lastLevels !== J) state.imgStep = 2 * J;
    lastLevels = J;
    if (state.imgStep > 2 * J) state.imgStep = 2 * J;
    if (stepSlider) { stepSlider.max = 2 * J; stepSlider.value = state.imgStep; document.querySelector('[data-output="imgStep"]').value = state.imgStep; }
    const meta = $('img-steps').closest('.card').querySelector('.meta'); if (meta) meta.textContent = 'step ' + state.imgStep + ' / ' + 2 * J;
    const step = state.imgStep, cur = cached(['st', state.imgSource, kind, step].join('/'), () => D.dwt2Steps(img, kind, step));
    const rects = cur.rects.map(r => ({...r, name: r.name === 'x' ? tr('image', 'изображение') : r.name}));
    mosaic($('img-steps'), cur.matrix, rects);
    const isRows = step === 0 || step % 2 === 1, m = step === 0 ? n : isRows ? n >> ((step - 1) / 2) : n >> (step / 2 - 1);
    const line = Math.min(state.imgLine, m - 1);
    {
      const canvas = $('img-steps'), {width: w, height: h} = canvas.getBoundingClientRect(), ctx = canvas.getContext('2d');
      const side = Math.min(w, h), x0 = (w - side) / 2, s = side / n;
      ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 2; ctx.beginPath();
      if (isRows) { ctx.moveTo(x0, (line + 0.5) * s); ctx.lineTo(x0 + m * s, (line + 0.5) * s); }
      else { ctx.moveTo(x0 + (line + 0.5) * s, 0); ctx.lineTo(x0 + (line + 0.5) * s, m * s); }
      ctx.stroke();
    }
    const prev = step ? cached(['st', state.imgSource, kind, step - 1].join('/'), () => D.dwt2Steps(img, kind, step - 1)) : cur;
    const take = M => isRows ? Array.from(M[line].subarray(0, m)) : Array.from({length: m}, (_, r) => M[r][line]);
    const before = take(prev.matrix), after = take(cur.matrix);
    const unit = isRows ? tr('Column in block', 'Столбец в блоке') : tr('Row in block', 'Строка в блоке');
    plot($('img-before'), [{data: before, color: INK, width: 1.5}], {x1: m, xLabel: unit, yLabel: tr('value', 'значение')});
    if (!step) plot($('img-after'), [{data: after, color: INK, width: 1.5}], {x1: m, xLabel: unit, yLabel: tr('coefficient', 'коэффициент')});
    else {
      // Low half in green on [0, m/2), high half in orange on [m/2, m).
      const lo = Math.min(...after), hi = Math.max(...after), pad = 0.07 * (hi - lo || 1);
      const g = plot($('img-after'), [], {x1: m, xLabel: unit, yLabel: tr('coefficient', 'коэффициент'), vlines: [{x: m / 2, color: '#9aa79f'}], yMin: lo - pad, yMax: hi + pad});
      g.ctx.save(); g.ctx.beginPath(); g.ctx.rect(g.left, g.top - 2, g.right - g.left, g.bottom - g.top + 4); g.ctx.clip();
      g.ctx.lineWidth = 1.5; g.ctx.strokeStyle = FZ; trace(g.ctx, after.slice(0, m / 2), 0, m / 2, g.xx(0), g.xx(m / 2), g.yy);
      g.ctx.strokeStyle = OW; trace(g.ctx, after.slice(m / 2), m / 2, m, g.xx(m / 2), g.xx(m), g.yy);
      g.ctx.restore();
    }
    const level = Math.ceil(step / 2);
    $('imgStepText').innerHTML = step === 0
      ? tr('<b>Step 0.</b> The original image. Move the step slider to apply the first row pass.', '<b>Шаг 0.</b> Исходное изображение. Сдвиньте ползунок, чтобы выполнить первый проход по строкам.')
      : isRows ? tr('<b>Step ' + step + ' · level ' + level + ', rows.</b> Every row of the ' + m + ' × ' + m + ' block is filtered by the low-pass h and high-pass g, and every second output is kept: L' + level + ' (left) is a horizontally squeezed copy, H' + level + ' (right) keeps vertical edges.', '<b>Шаг ' + step + ' · уровень ' + level + ', строки.</b> Каждая строка блока ' + m + ' × ' + m + ' фильтруется НЧ-фильтром h и ВЧ-фильтром g, и сохраняется каждый второй отсчёт: L' + level + ' (слева) — сжатая по горизонтали копия, H' + level + ' (справа) хранит вертикальные края.')
        : tr('<b>Step ' + step + ' · level ' + level + ', columns.</b> The same filters run down every column of L' + level + ' and H' + level + '. Four subbands appear: LL' + level + ' (a half-size copy), HL' + level + ' (vertical edges), LH' + level + ' (horizontal edges) and HH' + level + ' (diagonal detail).' + (level < J ? ' The next level repeats on LL' + level + ' only.' : ''), '<b>Шаг ' + step + ' · уровень ' + level + ', столбцы.</b> Те же фильтры применяются к каждому столбцу L' + level + ' и H' + level + '. Получаются четыре подполосы: LL' + level + ' (копия вдвое меньше), HL' + level + ' (вертикальные края), LH' + level + ' (горизонтальные края) и HH' + level + ' (диагональные детали).' + (level < J ? ' Следующий уровень повторяет это только для LL' + level + '.' : ''));
    let total = 0, low = 0;
    const a = cur.rects.find(r => r.approx);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const e = cur.matrix[r][c] ** 2; total += e; if (r < a.y + a.h && c < a.x + a.w) low += e; }
    $('imgEnergy').textContent = tr('Energy in the approximation', 'Энергия в аппроксимации') + ' ' + (a.name === 'x' ? '' : a.name + ' ') + '= ' + pct(low / total) + ' · ' + tr('area', 'площадь') + ' ' + pct(a.w * a.h / (n * n)) + ' · ' + tr('energy is preserved (orthonormal)', 'энергия сохраняется (ортонормированность)');
    const comp = cached(['cmp', state.imgSource, kind, J, state.imgKeep].join('/'), () => D.compress2(img, kind, J, state.imgKeep / 100));
    gray($('img-recon'), comp.image, {lo: comp.lo, hi: comp.hi});
    gray($('img-error'), comp.image.map((row, r) => row.map((v, c) => v - img[r][c])), {signed: true});
    const [taps, vm] = waveletInfo[kind];
    $('imgWaveletNote').textContent = tr(taps + ' filter taps, ' + vm + ' vanishing moment' + (vm > 1 ? 's' : '') + '. Wavelet and J drive every 256 × 256 card below (J sets the last step and the compression depth); the 8 × 8 example is always Haar.',
      'Коэффициентов фильтра: ' + taps + ', нулевых моментов: ' + vm + '. Вейвлет и J влияют на все карточки 256 × 256 ниже (J — последний шаг и глубина сжатия); пример 8 × 8 всегда считается Хааром.');
    $('imgCompare').textContent = tr('Same image, J and share: ', 'То же изображение, J и доля: ') + ['haar', 'db2', 'db4'].map(k => {
      const c = cached(['cmp', state.imgSource, k, J, state.imgKeep].join('/'), () => D.compress2(img, k, J, state.imgKeep / 100));
      return (k === kind ? '▸ ' : '') + {haar: 'Haar', db2: 'D4', db4: 'db4'}[k] + ' ' + f1(c.psnr) + ' ' + tr('dB', 'дБ');
    }).join(' · ');
    $('imgPsnr').textContent = 'PSNR = ' + f1(comp.psnr) + ' dB · ' + tr('stored', 'хранится') + ' ' + comp.kept + ' / ' + comp.total + ' ' + tr('numbers', 'чисел') + ' (' + pct(comp.kept / comp.total) + ')';
  }

  // ---------------------------------------------------------------- medical
  const lesionNames = () => ({none: tr('Healthy', 'Норма'), hematoma: tr('Epidural hematoma', 'Эпидуральная гематома'), contusion: tr('Contusion', 'Контузия'), dai: tr('Microbleeds (DAI)', 'Микрокровоизлияния (ДАП)')});
  function medicalView() {
    const head = '<section class="card source"><h2>' + tr('Simulated CT slice', 'Смоделированный срез КТ') + '</h2>' + buttons('medLesion', Object.entries(lesionNames())) +
      '<span class="metrics">256 × 256 · ' + tr('3 levels', '3 уровня') + '</span><div class="controls">' +
      slider('medNoise', tr('Scanner noise σ', 'Шум томографа σ'), 0, 0.12, 0.01) + group(tr('Wavelet', 'Вейвлет'), buttons('medWavelet', [['haar', 'Haar'], ['db2', 'D4 · db2'], ['db4', 'db4 · D8']])) +
      slider('medT', tr('Threshold × BayesShrink', 'Порог × BayesShrink'), 0, 3, 0.1) + '</div></section>';
    const why = '<section class="card"><div class="cardhead">' + icon('theory') + '<h2>' + tr('Why wavelets for traumatic brain injury?', 'Зачем вейвлеты при черепно-мозговой травме?') + '</h2></div><ul class="flow-links">' +
      '<li>' + tr('<b>Different lesions live at different scales.</b> An epidural hematoma is a large lens of fresh blood (bright on CT) — a change of mean density, visible in the approximation LL. A contusion is a patch of edema (darker) peppered with petechial bleeds — a texture change, visible in mid-level details. Microbleeds of diffuse axonal injury are 1–3 pixels wide — fine-scale details only.', '<b>Разные повреждения — на разных масштабах.</b> Эпидуральная гематома — крупная линза свежей крови (яркая на КТ) — меняет среднюю плотность и видна в аппроксимации LL. Контузия — участок отёка (темнее) с точечными кровоизлияниями — изменение текстуры, видное в деталях средних уровней. Микрокровоизлияния при диффузном аксональном повреждении шириной 1–3 пикселя — только мелкие детали.') + '</li>' +
      '<li>' + tr('<b>Denoising without blurring edges.</b> Low-dose CT is noisy. Noise spreads evenly over all detail coefficients, while edges concentrate in a few large ones, so shrinking small coefficients removes noise but keeps lesion borders sharper than a Gaussian blur would.', '<b>Шумоподавление без размытия краёв.</b> Низкодозовая КТ зашумлена. Шум равномерно распределяется по всем коэффициентам деталей, а края — сосредоточены в немногих крупных, поэтому подавление малых коэффициентов убирает шум и сохраняет границы поражения резче, чем гауссово размытие.') + '</li>' +
      '<li>' + tr('<b>Features for detection.</b> Subband energies per level are compact texture descriptors, widely used as inputs for classifiers of CT and MRI lesions.', '<b>Признаки для обнаружения.</b> Энергии подполос по уровням — компактные описатели текстуры, широко используемые как входы классификаторов поражений на КТ и МРТ.') + '</li></ul></section>';
    return head + why +
      '<div class="grid">' + card('med-scan', tr('Noisy CT slice', 'Зашумлённый срез КТ'), tr('Brain window. The true lesion outline is drawn in cyan.', 'Мозговое окно. Истинный контур поражения — голубой.'), {grid: true, height: 'square', tag: 'σ = ' + state.medNoise}) +
      card('med-mosaic', tr('Three-level 2-D DWT', 'Трёхуровневое 2-D DWT'), tr('Each subband scaled separately. Noise fills HL₁, LH₁, HH₁ almost uniformly; the anatomy dominates coarser levels.', 'Каждая подполоса в своей шкале. Шум почти равномерно заполняет HL₁, LH₁, HH₁; анатомия преобладает на более грубых уровнях.'), {grid: true, height: 'square', icon: 'scales'}) + '</div>' +
      '<div class="grid">' + card('med-denoised', tr('Wavelet-denoised slice', 'Срез после вейвлет-шумоподавления'), tr('BayesShrink: noise σ from the median of |HH₁|, then a soft threshold T = σ²/σₓ per subband, times the multiplier.', 'BayesShrink: σ шума по медиане |HH₁|, затем мягкий порог T = σ²/σₓ для каждой подполосы, умноженный на множитель.'), {grid: true, height: 'square', foot: readout('medStats')}) +
      card('med-removed', tr('What the threshold removed', 'Что удалил порог'), tr('Noisy minus denoised. Ideally pure noise: any visible anatomy or lesion here means the threshold is too high.', 'Зашумлённое минус очищенное. В идеале — чистый шум: видимая анатомия или поражение означают, что порог слишком высок.'), {grid: true, height: 'square'}) + '</div>' +
      '<div class="grid">' + card('med-map', tr('Abnormality map', 'Карта отклонений'), tr('Wavelet features of this scan compared with a healthy reference scan (same anatomy, independent noise; real systems first register the patient to an atlas). Red = strong deviation.', 'Вейвлет-признаки этого среза сравниваются с эталонным здоровым срезом (та же анатомия, независимый шум; реальные системы сначала совмещают снимок с атласом). Красный — сильное отклонение.'),
        {grid: true, height: 'square', controls: group(tr('Feature', 'Признак'), buttons('medFeature', [['intensity', tr('Density (LL₃)', 'Плотность (LL₃)')], ['texture', tr('Texture (details 1–2)', 'Текстура (детали 1–2)')]])), foot: readout('medDetect')}) +
      card('med-bars', tr('Detail energy: lesion vs healthy reference', 'Энергия деталей: поражение и здоровый эталон'), tr('Mean detail energy of the lesion pixels at each level divided by the same pixels of the reference. 1 = no difference. The pattern across levels is a scale signature of the lesion.', 'Средняя энергия деталей пикселей поражения на каждом уровне, делённая на те же пиксели эталона. 1 — нет различий. Профиль по уровням — масштабная подпись поражения.'),
        {grid: true, icon: 'spectrum', foot: readout('medBars')}) + '</div>' +
      '<p class="notice">' + tr('Educational simulation only: a geometric phantom, not patient data and not a diagnostic tool.', 'Только учебное моделирование: геометрический фантом, а не данные пациента и не диагностический инструмент.') + '</p>' +
      instruction(tr('Compare the two features: density finds the hematoma but misses the contusion (edema and petechiae average out), texture finds the contusion and the microbleeds. Raise the noise to 0.10 and watch the false-positive area grow; then raise the threshold and see what starts to appear in “What the threshold removed”.', 'Сравните признаки: плотность находит гематому, но пропускает контузию (отёк и петехии усредняются), текстура находит контузию и микрокровоизлияния. Увеличьте шум до 0,10 и проследите, как растёт ложная площадь; затем поднимите порог и посмотрите, что появляется в «Что удалил порог».')) +
      sources([doi('S. G. Chang, B. Yu, M. Vetterli. “Adaptive Wavelet Thresholding for Image Denoising and Compression.” <i>IEEE Trans. Image Processing</i> 9(9) (2000), 1532–1546.', '10.1109/83.862633'),
        doi('D. L. Donoho, I. M. Johnstone. “Ideal Spatial Adaptation by Wavelet Shrinkage.” <i>Biometrika</i> 81(3) (1994), 425–455.', '10.1093/biomet/81.3.425'),
        doi('M. Unser, A. Aldroubi. “A Review of Wavelets in Biomedical Applications.” <i>Proceedings of the IEEE</i> 84(4) (1996), 626–638.', '10.1109/5.488704')]);
  }
  function drawMedical() {
    const a = cached(['med', state.medLesion, state.medNoise, state.medWavelet, state.medT, state.medFeature].join('/'),
      () => D.brainAnalysis(state.medLesion, state.medNoise, state.medWavelet, state.medT, state.medFeature));
    const win = {lo: 0.05, hi: 0.9}, contour = contourOf(a.scan.fraction);
    gray($('med-scan'), a.scan.noisy, {...win, contour});
    mosaic($('med-mosaic'), cached(['medC', state.medLesion, state.medNoise, state.medWavelet].join('/'), () => D.dwt2(a.scan.noisy, state.medWavelet, 3)), D.subbands(256, 3));
    gray($('med-denoised'), a.den.image, win);
    gray($('med-removed'), a.scan.noisy.map((row, r) => row.map((v, c) => v - a.den.image[r][c])), {lo: -0.2, hi: 0.2});
    gray($('med-map'), a.den.image, {...win, overlay: a.score, contour});
    const has = a.lesionPixels.length > 0;
    $('medStats').textContent = 'PSNR ' + f1(a.psnrNoisy) + ' → ' + f1(a.psnrDenoised) + ' dB' + (has ? ' · CNR ' + f2(a.cnrNoisy) + ' → ' + f2(a.cnrDenoised) : '') + ' · σ̂ = ' + a.den.sigma.toFixed(3) + ' · T(HH₁) = ' + (a.den.thresholds.HH1 ?? 0).toFixed(3);
    $('medDetect').textContent = (has ? tr('Lesion pixels flagged', 'Отмечено пикселей поражения') + ' ' + pct(a.coverage) + ' · ' : tr('No lesion · ', 'Поражения нет · ')) + tr('false area', 'ложная площадь') + ' ' + pct(a.falseShare) + ' ' + tr('of the brain', 'мозга');
    if (has) {
      bars($('med-bars'), a.ratios.map(v => [v]), ['D1', 'D2', 'D3'], tr('lesion ÷ reference', 'поражение ÷ эталон'), {colors: [OW]});
      const top = a.ratios.indexOf(Math.max(...a.ratios));
      $('medBars').textContent = a.ratios.map((v, j) => 'D' + (j + 1) + ' × ' + f2(v)).join(' · ') + ' · ' + (Math.max(...a.ratios) < 1 ? tr('less detail than healthy tissue: the lesion is smooth inside; look at density', 'деталей меньше, чем в норме: поражение гладкое внутри; смотрите на плотность') : tr('strongest at level ', 'сильнее всего на уровне ') + (top + 1));
    } else {
      bars($('med-bars'), [[1], [1], [1]], ['D1', 'D2', 'D3'], tr('lesion ÷ reference', 'поражение ÷ эталон'), {colors: ['#c9d3cb']});
      $('medBars').textContent = tr('Healthy scan: choose a lesion to compare.', 'Здоровый срез: выберите поражение для сравнения.');
    }
  }

  // -------------------------------------------------------------- biosignals
  function eegLoad() {
    if (eegLong || eegLoading) return;
    eegLoading = true;
    fetch('./eeg_long.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
      .then(d => { eegLong = d; eegLongError = false; }).catch(() => { eegLongError = true; })
      .finally(() => { eegLoading = false; if (location.hash === '#biosignals' || location.hash === '#scalefreq') ui.rerender(); });
  }
  function biosignalsView() {
    const mode = buttons('bioMode', [['eeg', tr('EEG · recorded', 'ЭЭГ · запись')], ['ecg', tr('ECG · simulated', 'ЭКГ · модель')]]);
    if (state.bioMode === 'ecg') return ecgView(mode);
    eegLoad();
    if (!eegLong) return '<section class="card source"><h2>' + tr('Signal', 'Сигнал') + '</h2>' + mode + '</section>' +
      (eegLongError ? '<p class="notice">' + tr('The EEG excerpt could not be loaded.', 'Не удалось загрузить фрагмент ЭЭГ.') + '</p>' : '<p class="notice">' + tr('Loading the EEG excerpt…', 'Загрузка фрагмента ЭЭГ…') + '</p>');
    const chans = Object.keys(eegLong.channels);
    const head = '<section class="card source"><h2>' + tr('Signal', 'Сигнал') + '</h2>' + mode + '<span class="metrics">EEG_example.edf · ' + eegLong.start + '–' + (eegLong.start + 32) + ' ' + sec() + ' · 128 Hz · ' + chans.length + ' ' + tr('channels', 'каналов') + '</span><div class="controls">' +
      '<label class="control">' + tr('Channel', 'Канал') + ' <select id="bioChannel">' + chans.map(k => '<option ' + (state.bioChannel === k ? 'selected' : '') + '>' + k + '</option>').join('') + '</select></label>' +
      slider('bioWin', tr('4-s window starts at', 'Начало 4-с окна'), 0, 28) + slider('bioK', tr('Artifact threshold k', 'Порог артефакта k'), 2, 8, 0.5) + '</div></section>';
    return head +
      card('eeg-montage', tr('Eight channels, 32 seconds', 'Восемь каналов, 32 секунды'), tr('Referential montage (G2). Every channel on one amplitude scale; the selected channel is green and the shaded band is the 4-s analysis window. Note the large transient near 53 s on all channels.', 'Монополярный монтаж (G2). Все каналы в одной шкале амплитуд; выбранный канал — зелёный, затенённая полоса — 4-секундное окно анализа. Обратите внимание на большой выброс около 53 с во всех каналах.'), {height: 'xtall', tag: 'µV'}) +
      card('eeg-bands', tr('DWT rhythm bands of the selected channel', 'Ритмы выбранного канала по DWT'), tr('db4, five levels at 128 Hz. Each row is an additive component reconstructed from one level; the rows sum exactly to the signal. Nominal bands overlap slightly because real filters are not ideal.', 'db4, пять уровней при 128 Гц. Каждая строка — аддитивная компонента, восстановленная по одному уровню; сумма строк точно равна сигналу. Номинальные полосы немного перекрываются, так как реальные фильтры не идеальны.'), {height: 'xtall', icon: 'stack', tag: 'db4 · J = 5'}) +
      '<div class="grid">' + card('eeg-power', tr('Relative band power per channel', 'Относительная мощность ритмов по каналам'), tr('Coefficient energy per level divided by the total (δ = D5 + A5). Posterior channels (P3, O1, O2) carry the alpha rhythm; frontal channels are dominated by slow activity from eye movements.', 'Энергия коэффициентов уровня, делённая на общую (δ = D5 + A5). Задние каналы (P3, O1, O2) несут альфа-ритм; в лобных преобладает медленная активность от движений глаз.'),
        {grid: true, icon: 'spectrum', foot: swatches(['δ 0–4', 'θ 4–8', 'α 8–16', 'β 16–32', 'γ 32–64'].map((x, i) => [x + ' ' + tr('Hz', 'Гц'), bandColors[i]])) + readout('eegPower')}) +
      card('eeg-cwt', tr('Scalogram of the 4-s window', 'Скейлограмма 4-с окна'), tr('Morlet CWT power of the selected channel. Alpha appears as a band near scale 13 (≈ 10 Hz) that waxes and wanes.', 'Мощность CWT Морле выбранного канала. Альфа-ритм виден как полоса около масштаба 13 (≈ 10 Гц), то усиливающаяся, то ослабевающая.'),
        {grid: true, icon: 'scales', foot: '<div class="legend">' + tr('Relative power', 'Относительная мощность') + ' <span>−36 <i class="barlegend"></i> 0 dB</span></div>'}) + '</div>' +
      card('eeg-course', tr('Band power over time', 'Мощность ритмов во времени'), tr('Relative power in consecutive 1-s windows from the additive components above. The transient at 53 s shows up as a jump of δ.', 'Относительная мощность в последовательных 1-с окнах по аддитивным компонентам выше. Выброс на 53 с проявляется скачком δ.'),
        {icon: 'detrend', foot: swatches(['δ', 'θ', 'α', 'β'].map((x, i) => [x, bandColors[i]]))}) +
      card('eeg-artifact', tr('Wavelet artifact suppression', 'Вейвлет-подавление артефакта'), tr('In the slow levels (D4, D5, A5, below 8 Hz) coefficients more than k robust standard deviations from their median are clipped back to that limit, then the signal is rebuilt. Fast rhythms are not touched.', 'На медленных уровнях (D4, D5, A5, ниже 8 Гц) коэффициенты, отклоняющиеся от медианы более чем на k робастных стандартных отклонений, ограничиваются этим пределом, после чего сигнал восстанавливается. Быстрые ритмы не затрагиваются.'),
        {icon: 'filter', foot: swatches([[tr('Recorded', 'Запись'), INK], [tr('Cleaned', 'Очищено'), FZ]]) + readout('eegArt')}) +
      instruction(tr('Select O1-G2 and move the window to 0–4 s: the scalogram shows alpha bursts. Switch to Fp1-G2: alpha is weak and δ dominates. Lower k to 3 and compare how much of the 53-s transient is removed versus how much of the rest changes.', 'Выберите O1-G2 и окно 0–4 с: скейлограмма показывает вспышки альфа-ритма. Переключитесь на Fp1-G2: альфа слабая, преобладает δ. Уменьшите k до 3 и сравните, какая часть выброса на 53 с удаляется и насколько меняется остальная запись.')) +
      sources([doi('A. Subasi. “EEG Signal Classification Using Wavelet Feature Extraction and a Mixture of Expert Model.” <i>Expert Systems with Applications</i> 32(4) (2007), 1084–1093.', '10.1016/j.eswa.2006.02.005'),
        doi('N. P. Castellanos, V. A. Makarov. “Recovering EEG Brain Signals: Artifact Suppression with Wavelet Enhanced Independent Component Analysis.” <i>J. Neuroscience Methods</i> 158(2) (2006), 300–312.', '10.1016/j.jneumeth.2006.05.033')]);
  }
  function drawEEG() {
    if (!eegLong) return;
    const fs = eegLong.rate, chans = Object.keys(eegLong.channels), x = eegLong.channels[state.bioChannel] || eegLong.channels[chans[0]];
    const duration = x.length / fs, w0 = state.bioWin, span = [[w0, w0 + 4, '#c0783922']];
    let peak = 0;
    for (const k of chans) { const s = Float64Array.from(eegLong.channels[k], Math.abs).sort(); peak = Math.max(peak, s[Math.floor(0.995 * s.length)]); }
    traces($('eeg-montage'), chans.map(k => {
      const v = eegLong.channels[k], m = D.mean(v);
      return {label: k.replace('-G2', ''), data: v.map(u => u - m), color: k === state.bioChannel ? FZ : '#41534a', width: k === state.bioChannel ? 1.4 : 1, scale: peak * 1.6};
    }), duration, {spans: span, xLabel: time(), offset: eegLong.start});
    const eeg = cached('eegdec/' + state.bioChannel, () => D.eegDecompose(x));
    traces($('eeg-bands'), [{label: tr('signal', 'сигнал'), sub: 'µV', data: x.map(v => v - D.mean(x)), color: '#172c27'},
      ...eeg.bands.map((b, i) => ({label: b.name + ' ' + (b.level ? 'D' + b.level : 'A5'), sub: b.lo + '–' + b.hi + ' ' + tr('Hz', 'Гц'), data: b.signal, color: bandColors[[4, 3, 2, 1, 0, 0][i]]}))],
      duration, {spans: span, xLabel: time(), offset: eegLong.start});
    const powers = chans.map(k => D.relativePower(cached('eegdec/' + k, () => D.eegDecompose(eegLong.channels[k])).dec));
    bars($('eeg-power'), powers, chans.map(k => k.replace('-G2', '')), tr('share', 'доля'), {colors: bandColors});
    const ai = k => powers[chans.indexOf(k)][2];
    $('eegPower').textContent = 'α: O1 ' + pct(ai('O1-G2')) + ' · O2 ' + pct(ai('O2-G2')) + ' · Fp1 ' + pct(ai('Fp1-G2')) + ' · ' + tr('posterior / frontal', 'задние / лобные') + ' ≈ ' + f1((ai('O1-G2') + ai('O2-G2')) / (ai('Fp1-G2') + ai('Fp2-G2'))) + '×';
    const win = x.slice(w0 * fs, (w0 + 4) * fs), wm = D.mean(win), cw = cached('eegcwt/' + state.bioChannel + '/' + w0, () => cwtPower(win.map(v => v - wm)));
    const ref = Math.max(...cw.slice(2).map(r => Math.max(...r)), 1e-12);
    heat($('eeg-cwt'), cw, 2, 48, ref, time(), tr('Scale', 'Масштаб'), {startTime: eegLong.start + w0});
    const tc = D.powerTimecourse(eeg.bands, fs, 1);
    plot($('eeg-course'), ['delta', 'theta', 'alpha', 'beta'].map((k, i) => ({data: tc.map(p => p[k]), color: bandColors[i], width: 1.7, endpoint: false})),
      {x0: eegLong.start, x1: eegLong.start + tc.length, yMin: 0, yMax: 1, xLabel: time(), yLabel: tr('share', 'доля'), spans: [[eegLong.start + w0, eegLong.start + w0 + 4, '#c0783922']]});
    const art = cached('eegart/' + state.bioChannel + '/' + state.bioK, () => D.eegArtifact(x, state.bioK));
    plot($('eeg-artifact'), [{data: x, color: INK, width: 1.1}, {data: art.cleaned, color: FZ, width: 1.3}], {x0: eegLong.start, x1: eegLong.start + duration, xLabel: time(), yLabel: 'µV', spans: [[eegLong.start + 11, eegLong.start + 15, '#c0783918']]});
    const ptp = v => { const s = v.slice(11 * fs, 15 * fs); return Math.max(...s) - Math.min(...s); };
    let num = 0, den = 0;
    for (let i = 0; i < x.length; i++) if (i < 10 * fs || i > 16 * fs) { num += (art.cleaned[i] - x[i]) ** 2; den += (x[i] - D.mean(x)) ** 2; }
    $('eegArt').textContent = tr('Peak-to-peak at 51–55 s', 'Размах на 51–55 с') + ': ' + f1(ptp(x)) + ' → ' + f1(ptp(art.cleaned)) + ' µV · ' + art.changed + ' ' + tr('coefficients clipped', 'коэффициентов ограничено') + ' · ' + tr('change elsewhere', 'изменение вне выброса') + ' ' + pct(Math.sqrt(num / den));
  }
  function ecgView(mode) {
    const head = '<section class="card source"><h2>' + tr('Signal', 'Сигнал') + '</h2>' + mode + '<span class="metrics">256 Hz · 4096 ' + tr('samples', 'отсчётов') + ' · 16 ' + sec() + '</span><div class="controls">' +
      group(tr('Rhythm', 'Ритм'), buttons('bioRhythm', [['normal', tr('Sinus rhythm', 'Синусовый ритм')], ['pvc', tr('Ventricular extrasystoles', 'Желудочковые экстрасистолы')], ['af', tr('Atrial fibrillation', 'Фибрилляция предсердий')]])) +
      slider('bioHR', tr('Heart rate, bpm', 'ЧСС, уд/мин'), 45, 130) + slider('bioBW', tr('Baseline wander', 'Дрейф изолинии'), 0, 1.5, 0.05) + slider('bioPL', tr('50 Hz mains', 'Сеть 50 Гц'), 0, 0.5, 0.05) + slider('bioEMG', tr('Muscle noise', 'Мышечный шум'), 0, 0.3, 0.01) + '</div></section>';
    const levelsList = [['D1', '64–128'], ['D2', '32–64'], ['D3', '16–32'], ['D4', '8–16'], ['D5', '4–8'], ['D6', '2–4'], ['D7', '1–2'], ['D8', '0.5–1'], ['A8', '0–0.5']];
    return head +
      '<p class="notice">' + tr('The repository’s dataset/ECG_example.edf is empty, so this ECG is synthesised: each beat is a sum of Gaussian P, Q, R, S, T waves (McSharry et al. 2003). The ground truth is known, so every step can be checked.', 'Файл dataset/ECG_example.edf в репозитории пуст, поэтому ЭКГ синтезирована: каждый удар — сумма гауссовых волн P, Q, R, S, T (McSharry и др., 2003). Истинная разметка известна, поэтому каждый шаг можно проверить.') + '</p>' +
      card('ecg-raw', tr('Recorded ECG with artifacts', 'Записанная ЭКГ с помехами'), tr('Slow baseline wander from breathing and electrode motion, 50 Hz mains pickup and broadband muscle (EMG) noise on top of the clean waveform.', 'Медленный дрейф изолинии от дыхания и смещения электродов, наводка сети 50 Гц и широкополосный мышечный (ЭМГ) шум поверх чистого сигнала.'), {height: 'mid', foot: swatches([[tr('Recorded', 'Запись'), INK], [tr('Clean (ground truth)', 'Чистый (эталон)'), REF]])}) +
      card('ecg-levels', tr('Eight-level db4 decomposition', 'Восьмиуровневое разложение db4'), tr('Additive components on the original time axis. Each artifact falls into its own levels: mains and EMG into D1–D2, QRS complexes into D3–D5, P and T waves into D5–D7, baseline wander into A8.', 'Аддитивные компоненты на исходной оси времени. Каждая помеха попадает в свои уровни: сеть и ЭМГ — в D1–D2, комплексы QRS — в D3–D5, зубцы P и T — в D5–D7, дрейф изолинии — в A8.'),
        {height: 'xxtall', icon: 'stack', tag: 'db4 · J = 8', foot: '<div class="table-wrap"><table class="compare"><thead><tr><th>' + tr('Level', 'Уровень') + '</th>' + levelsList.map(l => '<th>' + l[0] + '</th>').join('') + '</tr></thead><tbody><tr><th>' + tr('Hz', 'Гц') + '</th>' + levelsList.map(l => '<td class="num">' + l[1] + '</td>').join('') + '</tr><tr><th>' + tr('Use', 'Роль') + '</th>' +
          [tr('removed', 'удалён'), tr('removed', 'удалён'), tr('shrunk · QRS', 'порог · QRS'), tr('shrunk · QRS', 'порог · QRS'), 'QRS · P/T', 'P/T', 'T', tr('kept', 'сохранён'), tr('removed', 'удалён')].map(v => '<td><small>' + v + '</small></td>').join('') + '</tr></tbody></table></div>'}) +
      card('ecg-clean', tr('Cleaned ECG', 'Очищенная ЭКГ'), tr('A8 and D1–D2 are set to zero, D3–D4 are soft-thresholded with the universal threshold σ√(2 ln N) (σ from the MAD of D1), and the rest is kept. No notch or high-pass filter is used.', 'A8 и D1–D2 обнуляются, к D3–D4 применяется мягкий универсальный порог σ√(2 ln N) (σ по MAD уровня D1), остальное сохраняется. Режекторный и ВЧ-фильтры не применяются.'),
        {height: 'mid', icon: 'filter', foot: swatches([[tr('Clean (ground truth)', 'Чистый (эталон)'), REF], [tr('Wavelet-cleaned', 'После вейвлет-очистки'), FZ]]) + readout('ecgSnr')}) +
      card('ecg-qrs', tr('R-peak detection in the QRS band', 'Поиск R-зубцов в полосе QRS'), tr('D3 + D4 + D5 (4–32 Hz) keep the QRS complexes and suppress P/T waves and noise. Their 80-ms energy envelope is compared with 20% of its 99th percentile; a 250-ms refractory period prevents double counting.', 'D3 + D4 + D5 (4–32 Гц) сохраняют комплексы QRS и подавляют зубцы P/T и шум. Энергетическая огибающая в окне 80 мс сравнивается с 20% её 99-го процентиля; рефрактерный период 250 мс исключает двойной счёт.'),
        {height: 'mid', icon: 'hilbert', foot: swatches([[tr('Cleaned ECG', 'Очищенная ЭКГ'), INK], [tr('QRS-band envelope (scaled)', 'Огибающая QRS (в масштабе)'), OW], [tr('Detected R peak', 'Найденный R-зубец'), FZ], [tr('Wide QRS (ventricular)', 'Широкий QRS (желудочковый)'), '#c2553a']]) + readout('ecgDetect')}) +
      '<div class="grid">' + card('ecg-rr', tr('RR tachogram', 'Ритмограмма RR'), tr('Interval between consecutive detected R peaks. Sinus rhythm: smooth breathing modulation; extrasystoles: short–long pairs (compensatory pause); atrial fibrillation: irregularly irregular.', 'Интервалы между соседними найденными R-зубцами. Синусовый ритм — плавная дыхательная модуляция; экстрасистолы — пары «короткий–длинный» (компенсаторная пауза); фибрилляция — полная нерегулярность.'), {grid: true, icon: 'detrend', foot: readout('ecgRR')}) +
      card('ecg-wide', tr('QRS width from the wavelet levels', 'Ширина QRS по уровням вейвлета'), tr('For every detected beat: share of the D5 + D6 (2–8 Hz) energy within ±100 ms of R. A wide ventricular QRS moves energy to coarser levels; above 0.6 the beat is marked wide.', 'Для каждого найденного удара — доля энергии D5 + D6 (2–8 Гц) в пределах ±100 мс от R. Широкий желудочковый QRS смещает энергию на грубые уровни; выше 0,6 удар отмечается как широкий.'),
        {grid: true, icon: 'spectrum', foot: swatches([[tr('Narrow (supraventricular)', 'Узкий (наджелудочковый)'), FZ], [tr('Wide (ventricular)', 'Широкий (желудочковый)'), '#c2553a']]) + readout('ecgWide')}) + '</div>' +
      instruction(tr('Raise the mains and muscle noise to the maximum: the cleaned trace still matches the ground truth, and detection stays correct until the noise swamps D3–D5. With extrasystoles, note the short–long RR pairs and the wide-QRS bars at the same beats.', 'Поднимите сеть и мышечный шум до максимума: очищенная кривая по-прежнему близка к эталону, а поиск R-зубцов работает, пока шум не захлестнёт D3–D5. При экстрасистолах обратите внимание на пары «короткий–длинный» RR и широкие QRS у тех же ударов.')) +
      sources([doi('P. S. Addison. “Wavelet Transforms and the ECG: A Review.” <i>Physiological Measurement</i> 26(5) (2005), R155–R199.', '10.1088/0967-3334/26/5/R01'),
        doi('C. Li, C. Zheng, C. Tai. “Detection of ECG Characteristic Points Using Wavelet Transforms.” <i>IEEE Trans. Biomedical Engineering</i> 42(1) (1995), 21–28.', '10.1109/10.362922'),
        doi('P. E. McSharry, G. D. Clifford, L. Tarassenko, L. A. Smith. “A Dynamical Model for Generating Synthetic Electrocardiogram Signals.” <i>IEEE Trans. Biomedical Engineering</i> 50(3) (2003), 289–294.', '10.1109/TBME.2003.808805'),
        doi('J. Pan, W. J. Tompkins. “A Real-Time QRS Detection Algorithm.” <i>IEEE Trans. Biomedical Engineering</i> 32(3) (1985), 230–236.', '10.1109/TBME.1985.325532')]);
  }
  function drawECG() {
    const key = ['ecg', state.bioRhythm, state.bioHR, state.bioBW, state.bioPL, state.bioEMG].join('/');
    const {m, p, s} = cached(key, () => {
      const m = D.ecgModel({rhythm: state.bioRhythm, hr: state.bioHR, bw: state.bioBW, pl: state.bioPL, emg: state.bioEMG});
      const p = D.ecgPipeline(m.raw);
      return {m, p, s: D.matchBeats(p.peaks, m.beats)};
    });
    const T = m.N / m.fs, mv = tr('mV', 'мВ');
    plot($('ecg-raw'), [{data: m.raw, color: INK, width: 1}, {data: m.clean, color: REF, width: 1.2}], {x1: T, xLabel: time(), yLabel: mv});
    const names = ['A8', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'], bandsHz = ['0–0.5', '64–128', '32–64', '16–32', '8–16', '4–8', '2–4', '1–2', '0.5–1'];
    const order = [1, 2, 3, 4, 5, 6, 7, 8, 0], removed = new Set([0, 1, 2]), qrs = new Set([3, 4, 5]);
    traces($('ecg-levels'), [{label: tr('raw', 'запись'), sub: mv, data: m.raw, color: '#172c27'}, ...order.map(i => ({label: names[i], sub: bandsHz[i] + ' ' + tr('Hz', 'Гц'), data: p.comps[i],
      color: removed.has(i) ? '#c2553a' : qrs.has(i) ? OW : FZ, labelColor: removed.has(i) ? '#a8443a' : '#172c27'}))], T, {xLabel: time()});
    plot($('ecg-clean'), [{data: m.clean.map(v => v - D.mean(m.clean)), color: REF, width: 1.2}, {data: p.cleaned, color: FZ, width: 1.3}], {x1: T, xLabel: time(), yLabel: mv});
    $('ecgSnr').textContent = 'SNR ' + f1(D.snrDb(m.raw, m.clean)) + ' → ' + f1(D.snrDb(p.cleaned, m.clean)) + ' dB · σ̂ = ' + p.sigma.toFixed(3) + ' · T = ' + p.T.toFixed(3);
    const envPeak = Math.max(...p.env), cpeak = Math.max(...p.cleaned.map(Math.abs)), scale = cpeak / envPeak;
    const wide = q => q.wide > 0.6;
    plot($('ecg-qrs'), [{data: p.cleaned, color: INK, width: 1}, {data: Array.from(p.env, v => v * scale), color: OW, width: 1.3},
      {points: p.peaks.filter(q => !wide(q)).map(q => [q.t, p.cleaned[q.index]]), color: FZ, marker: 'tri'},
      {points: p.peaks.filter(wide).map(q => [q.t, p.cleaned[q.index]]), color: '#c2553a', marker: 'tri'}],
      {x1: T, xLabel: time(), yLabel: mv, hlines: [{y: p.threshold * scale, color: '#7a4418'}]});
    const sens = s.tp / Math.max(m.beats.length, 1), ppv = s.tp / Math.max(p.peaks.length, 1);
    $('ecgDetect').textContent = tr('Detected', 'Найдено') + ' ' + p.peaks.length + ' / ' + m.beats.length + ' · ' + tr('sensitivity', 'чувствительность') + ' ' + pct(sens) + ' · PPV ' + pct(ppv) + ' · ' + tr('missed', 'пропущено') + ' ' + s.fn + ' · ' + tr('false', 'ложных') + ' ' + s.fp;
    const rr = p.peaks.slice(1).map((q, i) => [q.t, 1000 * (q.t - p.peaks[i].t)]);
    plot($('ecg-rr'), [{data: null, points: rr, color: FZ, radius: 3.2}], {x1: T, xLabel: time(), yLabel: 'RR, ' + tr('ms', 'мс'), yMin: 0, yMax: Math.max(1600, ...rr.map(v => v[1] * 1.1))});
    {
      const c = $('ecg-rr'), ctx = c.getContext('2d'), {width: w, height: h} = c.getBoundingClientRect();
      const left = 50, right = w - 10, top = 21, bottom = h - 34, hi = Math.max(1600, ...rr.map(v => v[1] * 1.1));
      ctx.strokeStyle = FZ; ctx.lineWidth = 1; ctx.beginPath();
      rr.forEach(([t, v], i) => { const x = left + t / T * (right - left), y = bottom - v / hi * (bottom - top); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.stroke();
    }
    const vals = rr.map(v => v[1]), mrr = vals.length ? D.mean(vals) : 0, sd = vals.length ? Math.sqrt(D.mean(vals.map(v => (v - mrr) ** 2))) : 0;
    let rmssd = 0;
    for (let i = 1; i < vals.length; i++) rmssd += (vals[i] - vals[i - 1]) ** 2;
    rmssd = vals.length > 1 ? Math.sqrt(rmssd / (vals.length - 1)) : 0;
    $('ecgRR').textContent = tr('Mean HR', 'Средняя ЧСС') + ' ' + (mrr ? (60000 / mrr).toFixed(0) : '–') + ' ' + tr('bpm', 'уд/мин') + ' · SDNN ' + sd.toFixed(0) + ' ' + tr('ms', 'мс') + ' · RMSSD ' + rmssd.toFixed(0) + ' ' + tr('ms', 'мс');
    bars($('ecg-wide'), p.peaks.map(q => wide(q) ? [0, q.wide] : [q.wide, 0]), p.peaks.map((_, i) => String(i + 1)), tr('D5+D6 share', 'доля D5+D6'), {colors: [FZ, '#c2553a'], xLabel: tr('beat', 'удар')});
    const flagged = p.peaks.map((q, i) => wide(q) ? i + 1 : 0).filter(Boolean), truthV = p.peaks.map((q, i) => q.truth === 'V' ? i + 1 : 0).filter(Boolean);
    $('ecgWide').textContent = tr('Wide QRS', 'Широкий QRS') + ': ' + (flagged.join(', ') || '—') + ' · ' + tr('true ventricular beats', 'истинные желудочковые') + ': ' + (truthV.join(', ') || '—');
  }

  // ------------------------------------------------------------------ crisp
  function crispView() {
    const intro = '<section class="card"><div class="cardhead">' + icon('theory') + '<h2>' + tr('Crisp and fuzzy in one sentence', 'Чёткое и нечёткое в одном предложении') + '</h2></div><p class="desc wide">' +
      tr('An ordinary (crisp) Haar wavelet assigns every sample to exactly one block: membership is 0 or 1. A fuzzy wavelet replaces the blocks by overlapping membership functions Aₖ(t) ∈ [0, 1] that sum to one, so a sample near a boundary belongs partly to both neighbours. The same idea appears twice in wavelet practice: in the <b>basis</b> (blocks vs fuzzy partition, F-transform, Beg–Aamir filters) and in the <b>decision</b> about each coefficient (keep-or-kill threshold vs a graded membership “this coefficient is signal”). The figures below compare both on identical inputs.',
        'Обычный (чёткий) вейвлет Хаара относит каждый отсчёт ровно к одному блоку: принадлежность равна 0 или 1. Нечёткий вейвлет заменяет блоки перекрывающимися функциями принадлежности Aₖ(t) ∈ [0, 1] с суммой 1, поэтому отсчёт у границы частично принадлежит обоим соседям. Эта идея встречается в практике дважды: в <b>базисе</b> (блоки против нечёткого разбиения, F-преобразование, фильтры Бега–Аамира) и в <b>решении</b> о каждом коэффициенте (порог «оставить или обнулить» против степени принадлежности «этот коэффициент — сигнал»). Рисунки ниже сравнивают оба варианта на одинаковых данных.') + '</p></section>';
    return intro +
      '<div class="grid">' + card('cf-crisp', tr('1 · Crisp partition (Haar blocks)', '1 · Чёткое разбиение (блоки Хаара)'), tr('Eight indicator functions. Move the probe across a boundary: its membership jumps from one block to the next.', 'Восемь индикаторных функций. Проведите точку через границу: её принадлежность скачком переходит к следующему блоку.'),
        {grid: true, height: 'compact', tag: tr('0 or 1', '0 или 1'), controls: slider('cfProbe', tr('Probe position t', 'Положение точки t'), 0, 1, 0.01)}) +
      card('cf-fuzzy', tr('1 · Fuzzy partition (triangular memberships)', '1 · Нечёткое разбиение (треугольные функции)'), tr('Eight overlapping memberships with Σ Aₖ(t) = 1 (Ruspini partition). The same probe belongs to two neighbours with weights that change continuously.', 'Восемь перекрывающихся функций с Σ Aₖ(t) = 1 (разбиение Руспини). Та же точка принадлежит двум соседям с плавно меняющимися весами.'),
        {grid: true, height: 'compact', tag: '0…1', foot: readout('cfProbeOut')}) + '</div>' +
      card('cf-approx', tr('2 · Approximation with M coefficients', '2 · Аппроксимация M коэффициентами'), tr('A smooth wave, a narrow bump and a step. Crisp: block means (the Haar approximation, piecewise constant). Fuzzy: inverse F-transform with triangular memberships (piecewise linear). Both use exactly M numbers.', 'Плавная волна, узкий пик и ступенька. Чётко: средние по блокам (аппроксимация Хаара, кусочно-постоянная). Нечётко: обратное F-преобразование с треугольными функциями (кусочно-линейное). Оба используют ровно M чисел.'),
        {height: 'mid', tag: 'N = 512', controls: slider('cfNodes', tr('Coefficients M', 'Коэффициентов M'), 4, 64), foot: swatches([[tr('Signal', 'Сигнал'), INK], [tr('Crisp (block means)', 'Чёткая (средние по блокам)'), OW], [tr('Fuzzy (F-transform)', 'Нечёткая (F-преобразование)'), FZ]]) + readout('cfApproxOut')}) +
      '<div class="grid">' + card('cf-rmse', tr('Error versus number of coefficients', 'Ошибка в зависимости от числа коэффициентов'), tr('RMSE for M = 4…64. The dashed line marks the current M.', 'RMSE при M = 4…64. Пунктир — текущее M.'), {grid: true, icon: 'spectrum', foot: readout('cfRmseOut')}) +
      card('cf-shift', tr('3 · Shift sensitivity', '3 · Чувствительность к сдвигу'), tr('The same signal shifted by s samples. Crisp results depend strongly on where the block grid happens to fall relative to the step and bump; fuzzy results change less, and the gap grows as M gets coarser.', 'Тот же сигнал, сдвинутый на s отсчётов. Чёткий результат сильно зависит от того, как сетка блоков легла относительно ступеньки и пика; нечёткий меняется меньше, и разница растёт при более грубом M.'),
        {grid: true, icon: 'detrend', controls: slider('cfShift', tr('Shift s', 'Сдвиг s'), 0, 64), foot: readout('cfShiftOut')}) + '</div>' +
      '<div class="grid">' + card('cf-rule', tr('4 · Thresholding rules', '4 · Правила порога'), tr('Output coefficient as a function of |d| / T. Hard = crisp decision (keep or kill). Soft shrinks everything by T. Fuzzy multiplies d by an S-shaped membership μ(|d|) that rises from T(1 − w) to T(1 + w).', 'Выходной коэффициент как функция |d| / T. Жёсткий — чёткое решение (оставить или обнулить). Мягкий уменьшает всё на T. Нечёткий умножает d на S-образную принадлежность μ(|d|), растущую от T(1 − w) до T(1 + w).'),
        {grid: true, icon: 'filter', controls: slider('cfW', tr('Fuzziness w', 'Нечёткость w'), 0.1, 0.9, 0.05), foot: swatches([[tr('Hard (crisp)', 'Жёсткий (чёткий)'), OW], [tr('Soft', 'Мягкий'), REF], [tr('Fuzzy', 'Нечёткий'), FZ]])}) +
      card('cf-snr', tr('Denoising quality versus threshold', 'Качество очистки в зависимости от порога'), tr('Output SNR of db4 denoising (5 levels) as the threshold multiplier of σ√(2 ln N) changes. A flat curve means the method forgives a badly chosen T.', 'SNR на выходе очистки db4 (5 уровней) при изменении множителя порога σ√(2 ln N). Пологая кривая означает, что метод прощает неудачный выбор T.'),
        {grid: true, icon: 'spectrum', foot: readout('cfSnrOut')}) + '</div>' +
      card('cf-denoise', tr('Denoised signal: crisp versus fuzzy decision', 'Очищенный сигнал: чёткое и нечёткое решение'), tr('Blocks-and-bumps test signal (Donoho–Johnstone type) with white noise. Hard thresholding leaves isolated noise spikes where a coefficient barely crossed T and cuts bumps that barely missed it; the fuzzy rule fades both in gradually.', 'Тестовый сигнал «ступеньки и пики» (типа Донохо–Джонстона) с белым шумом. Жёсткий порог оставляет одиночные выбросы шума там, где коэффициент едва превысил T, и срезает пики, едва не дотянувшие до него; нечёткое правило вводит оба случая постепенно.'),
        {height: 'mid', controls: slider('cfNoise', tr('Noise σ', 'Шум σ'), 0.05, 0.6, 0.05) + slider('cfT', tr('Threshold × universal', 'Порог × универсальный'), 0.3, 2, 0.05), foot: swatches([[tr('Clean', 'Чистый'), INK], [tr('Hard (crisp)', 'Жёсткий (чёткий)'), OW], [tr('Fuzzy', 'Нечёткий'), FZ]]) + readout('cfDenoiseOut')}) +
      '<section class="card"><div class="cardhead">' + icon('theory') + '<h2>' + tr('Why use the fuzzy version?', 'Зачем нужен нечёткий вариант?') + '</h2></div><div class="table-wrap"><table class="compare"><thead><tr><th></th><th>' + tr('Crisp', 'Чёткий') + '</th><th>' + tr('Fuzzy', 'Нечёткий') + '</th><th>' + tr('Seen in', 'Где видно') + '</th></tr></thead><tbody>' +
        [[tr('Membership', 'Принадлежность'), tr('0 or 1, one block per sample', '0 или 1, один блок на отсчёт'), tr('graded in [0, 1], overlapping', 'степень в [0, 1], с перекрытием'), '1'],
          [tr('Approximation', 'Аппроксимация'), tr('staircase, jumps at block edges', 'лестница, скачки на краях блоков'), tr('continuous, lower error for the same M', 'непрерывная, меньшая ошибка при том же M'), '2'],
          [tr('Shift', 'Сдвиг'), tr('result depends on grid alignment', 'результат зависит от положения сетки'), tr('smaller variation', 'изменения меньше'), '3'],
          [tr('Coefficient decision', 'Решение о коэффициенте'), tr('discontinuous at T: spikes and cut bumps', 'разрыв в T: выбросы и срезанные пики'), tr('smooth transition, less sensitive to T', 'плавный переход, слабее зависит от T'), '4'],
          [tr('Uncertainty', 'Неопределённость'), tr('hidden: every sample is forced into a class', 'скрыта: каждый отсчёт принудительно отнесён к классу'), tr('explicit: partial volume, boundary pixels, noisy features', 'явная: частичный объём, граничные пиксели, шумные признаки'), tr('CT page', 'страница КТ')],
          [tr('Cost', 'Цена'), tr('exact, orthonormal, fastest', 'точный, ортонормированный, самый быстрый'), tr('reconstruction is approximate (F-transform) or needs condition (35) (Beg–Aamir)', 'восстановление приближённое (F-преобразование) или требует условия (35) (Бег–Аамир)'), '<a href="#fuzzy">' + tr('fuzzy page', 'нечёткие вейвлеты') + '</a>']]
          .map(r => '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td><td>' + r[2] + '</td><td class="num">' + r[3] + '</td></tr>').join('') + '</tbody></table></div>' +
        '<p class="desc wide">' + tr('In short: crisp wavelets are the right tool when exact reconstruction and speed matter (compression, coding). Fuzzy wavelets are preferred when the data are vague by nature — noisy medical signals, partial-volume boundaries in images, smooth trends in time series — because small changes of the input, of the grid position or of the threshold produce small changes of the result.', 'Коротко: чёткие вейвлеты — правильный выбор, когда важны точное восстановление и скорость (сжатие, кодирование). Нечёткие предпочтительны, когда данные неточны по природе — зашумлённые медицинские сигналы, границы частичного объёма на изображениях, плавные тренды временных рядов, — потому что малые изменения входа, положения сетки или порога дают малые изменения результата.') + '</p></section>' +
      instruction(tr('Set M = 8 and drag the shift from 0 to 64: the crisp error swings by about a third, the fuzzy one by about a tenth. Then set the threshold to 0.5 and to 1.6 and compare how many dB each rule loses.', 'Установите M = 8 и сдвигайте s от 0 до 64: чёткая ошибка колеблется примерно на треть, нечёткая — примерно на десятую часть. Затем установите порог 0,5 и 1,6 и сравните, сколько дБ теряет каждое правило.')) +
      sources([doi('I. Perfilieva. “Fuzzy Transforms: Theory and Applications.” <i>Fuzzy Sets and Systems</i> 157(8) (2006), 993–1023.', '10.1016/j.fss.2005.11.012'),
        doi('D. L. Donoho, I. M. Johnstone. “Adapting to Unknown Smoothness via Wavelet Shrinkage.” <i>JASA</i> 90(432) (1995), 1200–1224.', '10.1080/01621459.1995.10476626'),
        doi('S. Schulte, B. Huysmans, A. Pižurica, E. E. Kerre, W. Philips. “A New Fuzzy-Based Wavelet Shrinkage Image Denoising Technique.” <i>ACIVS 2006</i>, LNCS 4179, 12–23.', '10.1007/11864349_2'),
        doi('L. A. Zadeh. “Fuzzy Sets.” <i>Information and Control</i> 8(3) (1965), 338–353.', '10.1016/S0019-9958(65)90241-X')]);
  }
  function drawCrisp() {
    const M = 8, N = 400, grid = Array.from({length: N + 1}, (_, i) => i / N), cyc = [FZ, OW, REF];
    const probe = state.cfProbe;
    const crispRows = Array.from({length: M}, (_, k) => grid.map(t => D.crispMembership(t, M)[k]));
    const fuzzyRows = Array.from({length: M}, (_, k) => grid.map(t => D.fuzzyMembership(t, M)[k]));
    const mc = D.crispMembership(probe, M), mf = D.fuzzyMembership(probe, M);
    for (const [id, rows, mem] of [['cf-crisp', crispRows, mc], ['cf-fuzzy', fuzzyRows, mf]])
      plot($(id), [...rows.map((data, k) => ({data, color: cyc[k % 3], width: 1.6, endpoint: true})), {points: mem.map((v, k) => [probe, v]).filter(p => p[1] > 0), color: '#172c27', radius: 3.5}],
        {x1: 1, yMin: -0.05, yMax: 1.12, xLabel: 't', yLabel: 'A(t)', vlines: [{x: probe, color: '#172c27'}]});
    const kc = mc.indexOf(1), active = mf.map((v, k) => [k, v]).filter(p => p[1] > 1e-9);
    $('cfProbeOut').textContent = 't = ' + probe.toFixed(2) + ' · ' + tr('crisp', 'чётко') + ': ' + tr('block', 'блок') + ' ' + kc + ' = 1 · ' + tr('fuzzy', 'нечётко') + ': ' + active.map(([k, v]) => 'A' + k + ' = ' + v.toFixed(2)).join(', ') + ' · Σ = ' + active.reduce((s, p) => s + p[1], 0).toFixed(2);
    const Mn = state.cfNodes, x = D.cfSignal(state.cfShift), crisp = D.crispApprox(x, Mn), fuzzy = D.fuzzyApprox(x, Mn);
    plot($('cf-approx'), [{data: x, color: INK, width: 1.3}, {data: crisp.approx, color: OW, width: 1.7}, {data: fuzzy.approx, color: FZ, width: 1.7},
      {points: fuzzy.coefficients.map((g, k) => [k / (Mn - 1), g]), color: FZ, radius: 2.6}], {x1: 1, xLabel: 't', yLabel: tr('value', 'значение')});
    const ec = D.rmse(crisp.approx, x), ef = D.rmse(fuzzy.approx, x);
    $('cfApproxOut').textContent = 'M = ' + Mn + ' · RMSE ' + tr('crisp', 'чётко') + ' ' + ec.toFixed(4) + ' · ' + tr('fuzzy', 'нечётко') + ' ' + ef.toFixed(4) + ' · ' + (ef < ec ? tr('fuzzy error is ', 'нечёткая ошибка составляет ') + pct(ef / ec) + tr(' of crisp', ' от чёткой') : tr('crisp is better at this very coarse M', 'при таком грубом M чёткая лучше'));
    const Ms = Array.from({length: 61}, (_, i) => i + 4);
    const curves = cached('cf-rmse/' + state.cfShift, () => {
      const xs = D.cfSignal(state.cfShift);
      return {c: Ms.map(m => D.rmse(D.crispApprox(xs, m).approx, xs)), f: Ms.map(m => D.rmse(D.fuzzyApprox(xs, m).approx, xs))};
    });
    plot($('cf-rmse'), [{data: curves.c, color: OW, width: 1.8, endpoint: true}, {data: curves.f, color: FZ, width: 1.8, endpoint: true}], {x0: 4, x1: 64, yMin: 0, xLabel: 'M', yLabel: 'RMSE', vlines: [{x: Mn}]});
    const better = Ms.filter((m, i) => curves.f[i] < curves.c[i]).length;
    $('cfRmseOut').textContent = tr('Fuzzy has the lower error for ', 'Нечёткая точнее для ') + better + tr(' of 61 values of M', ' из 61 значения M');
    const shifts = Array.from({length: 65}, (_, s) => s);
    const sc = cached('cf-shift/' + Mn, () => {
      const out = {c: [], f: []};
      for (const s of shifts) { const xs = D.cfSignal(s); out.c.push(D.rmse(D.crispApprox(xs, Mn).approx, xs)); out.f.push(D.rmse(D.fuzzyApprox(xs, Mn).approx, xs)); }
      return out;
    });
    plot($('cf-shift'), [{data: sc.c, color: OW, width: 1.8, endpoint: true}, {data: sc.f, color: FZ, width: 1.8, endpoint: true}], {x0: 0, x1: 64, yMin: 0, xLabel: tr('shift s (samples)', 'сдвиг s (отсчёты)'), yLabel: 'RMSE', vlines: [{x: state.cfShift}]});
    const range = v => (Math.max(...v) - Math.min(...v)) / D.mean(v);
    $('cfShiftOut').textContent = 'M = ' + Mn + ' · ' + tr('relative swing of RMSE', 'относительный размах RMSE') + ': ' + tr('crisp', 'чётко') + ' ' + pct(range(sc.c)) + ' · ' + tr('fuzzy', 'нечётко') + ' ' + pct(range(sc.f));
    const u = Array.from({length: 301}, (_, i) => 3 * i / 300), w = state.cfW;
    plot($('cf-rule'), [{data: u.map(v => v), color: '#d5dcd6', width: 1, dash: [3, 3], endpoint: true},
      {data: u.map(v => D.shrink(v, 'hard', 1, w)), color: OW, width: 1.8, endpoint: true}, {data: u.map(v => D.shrink(v, 'soft', 1, w)), color: REF, width: 1.8, endpoint: true},
      {data: u.map(v => D.shrink(v, 'fuzzy', 1, w)), color: FZ, width: 2, endpoint: true}], {x1: 3, yMin: 0, yMax: 3, xLabel: '|d| / T', yLabel: tr('output / T', 'выход / T'), spans: [[1 - w, 1 + w, '#19755814']]});
    const mults = Array.from({length: 35}, (_, i) => 0.3 + 0.05 * i);
    const snr = cached(['cf-snr', state.cfNoise, w].join('/'), () => {
      const {clean, noisy} = D.cfNoisy(state.cfNoise);
      return {noisy: D.snrDb(noisy, clean), ...Object.fromEntries(['hard', 'soft', 'fuzzy'].map(r => [r, mults.map(m => D.snrDb(D.thresholdDenoise(noisy, r, m, w), clean))]))};
    });
    plot($('cf-snr'), [{data: snr.hard, color: OW, width: 1.8, endpoint: true}, {data: snr.soft, color: REF, width: 1.8, endpoint: true}, {data: snr.fuzzy, color: FZ, width: 2, endpoint: true}],
      {x0: 0.3, x1: 2, xLabel: tr('threshold multiplier', 'множитель порога'), yLabel: 'SNR, dB', vlines: [{x: state.cfT}], hlines: [{y: snr.noisy, color: '#9aa79f'}]});
    const wins = mults.filter((_, i) => snr.fuzzy[i] >= snr.hard[i]).length, spread = v => Math.max(...v) - Math.min(...v);
    $('cfSnrOut').textContent = tr('Fuzzy ≥ hard at ', 'Нечёткий ≥ жёсткого в ') + wins + ' / ' + mults.length + tr(' thresholds', ' порогах') + ' · ' + tr('best', 'лучший') + ': ' + tr('hard', 'жёсткий') + ' ' + f1(Math.max(...snr.hard)) + ', ' + tr('soft', 'мягкий') + ' ' + f1(Math.max(...snr.soft)) + ', ' + tr('fuzzy', 'нечёткий') + ' ' + f1(Math.max(...snr.fuzzy)) + ' dB · ' + tr('spread over T', 'разброс по T') + ': ' + f1(spread(snr.hard)) + ' / ' + f1(spread(snr.soft)) + ' / ' + f1(spread(snr.fuzzy)) + ' dB · ' + tr('grey line: noisy input', 'серая линия — зашумлённый вход');
    const {clean, noisy} = D.cfNoisy(state.cfNoise), hard = D.thresholdDenoise(noisy, 'hard', state.cfT, w), fz = D.thresholdDenoise(noisy, 'fuzzy', state.cfT, w);
    plot($('cf-denoise'), [{data: clean, color: INK, width: 1.2}, {data: hard, color: OW, width: 1.3}, {data: fz, color: FZ, width: 1.5}], {x1: 1, xLabel: 't', yLabel: tr('value', 'значение')});
    $('cfDenoiseOut').textContent = 'SNR ' + tr('noisy', 'вход') + ' ' + f1(D.snrDb(noisy, clean)) + ' · ' + tr('hard', 'жёсткий') + ' ' + f1(D.snrDb(hard, clean)) + ' · ' + tr('fuzzy', 'нечёткий') + ' ' + f1(D.snrDb(fz, clean)) + ' dB';
  }

  // ------------------------------------------------------- scale ↔ frequency
  const motherNames = {morl: 'Morlet', mexh: 'Mexican hat', gaus1: 'Gaussian 1'};
  function scaleFreqView() {
    const fs = Number(state.sfRate);
    if (state.sfSignal === 'eeg' && fs !== 128) state.sfSignal = 'chirp';
    if (state.sfSignal === 'eeg') eegLoad();
    const head = '<section class="card source"><h2>' + tr('Mother wavelet and sampling', 'Материнский вейвлет и дискретизация') + '</h2>' + buttons('sfMother', Object.entries(motherNames)) +
      '<span class="metrics">512 ' + tr('samples', 'отсчётов') + ' · Δt = 1/fs</span><div class="controls">' +
      group(tr('Sampling rate fs', 'Частота дискретизации fs'), buttons('sfRate', [['64', '64 ' + tr('Hz', 'Гц')], ['128', '128 ' + tr('Hz (EEG)', 'Гц (ЭЭГ)')], ['256', '256 ' + tr('Hz (ECG)', 'Гц (ЭКГ)')]])) +
      slider('sfMin', tr('scale_min', 'scale_min'), 2, 40) + slider('sfMax', tr('scale_max', 'scale_max'), 24, 128) +
      slider('sfCount', tr('Number of scales', 'Число масштабов'), 5, 60) + group(tr('Spacing', 'Шаг'), buttons('sfSpacing', [['linear', 'np.linspace'], ['log', 'np.logspace']])) + '</div></section>';
    const code = '<pre class="code">' + [
      'scales = np.' + (state.sfSpacing === 'log' ? 'logspace(np.log10(scale_min), np.log10(scale_max), num=' + state.sfCount + ')' : 'linspace(scale_min, scale_max, num=' + state.sfCount + ', endpoint=True)'),
      "wavelet_core = '" + state.sfMother + "'",
      'dt = 1 / fs                                   # fs = ' + fs + ' Hz',
      'coef, freqs = pywt.cwt(y, scales, wavelet_core, sampling_period=dt)',
      'f = pywt.scale2frequency(wavelet_core, scales) / dt   # = Fc / (a·dt)'].join('\n') + '</pre>';
    const why = '<section class="card"><div class="cardhead">' + icon('theory') + '<h2>' + tr('From scale to frequency', 'От масштаба к частоте') + '</h2><span class="meta">f = Fc / (a·Δt)</span></div>' +
      '<p class="desc wide">' + tr('The CWT is computed on a grid of <b>scales</b> a: the mother wavelet ψ(t) is stretched to ψ(t/a). Stretching by a divides every frequency of ψ by a. If the mother oscillates at Fc cycles per sample (its <i>central frequency</i>), the stretched wavelet oscillates at Fc / a cycles per sample, i.e. at f = Fc / (a·Δt) = Fc·fs / a hertz. That is exactly what <code>pywt.scale2frequency(wavelet, a) / dt</code> computes in the notebook. The relation is a hyperbola: equal steps in scale give large frequency steps at small scales and tiny ones at large scales.', 'CWT вычисляется на сетке <b>масштабов</b> a: материнский вейвлет ψ(t) растягивается до ψ(t/a). Растяжение в a раз делит все частоты ψ на a. Если материнский вейвлет колеблется с частотой Fc циклов на отсчёт (его <i>центральная частота</i>), то растянутый колеблется с частотой Fc / a циклов на отсчёт, т. е. f = Fc / (a·Δt) = Fc·fs / a герц. Именно это вычисляет <code>pywt.scale2frequency(wavelet, a) / dt</code> в ноутбуке. Зависимость — гипербола: равные шаги по масштабу дают крупные шаги по частоте на малых масштабах и крошечные — на больших.') + '</p>' + code + '</section>';
    const sigs = [['chirp', tr('Chirp fs/64 → fs/5', 'Чирп fs/64 → fs/5')], ['tones', tr('Tone fs/16 + burst fs/4', 'Тон fs/16 + всплеск fs/4')], ['eeg', tr('EEG O1 (128 Hz only)', 'ЭЭГ O1 (только 128 Гц)'), fs !== 128]];
    return head + why +
      '<div class="grid">' + card('sf-curve', tr('Frequency versus scale', 'Частота в зависимости от масштаба'), tr('The notebook figure: plt.plot(scales, freqs, ".-"). Each dot is one scale of the grid; the orange dot is the probe scale.', 'Рисунок из ноутбука: plt.plot(scales, freqs, ".-"). Каждая точка — один масштаб сетки; оранжевая — выбранный масштаб.'),
        {grid: true, icon: 'scales', height: 'mid', controls: slider('sfProbe', tr('Probe scale a', 'Выбранный масштаб a'), 2, 128), foot: readout('sfCurveOut')}) +
      card('sf-spacing', tr('Where the grid points land in frequency', 'Куда попадают точки сетки по частоте'), tr('Top row: the chosen scales, bottom row: the same points converted to hertz, joined by lines. With np.linspace most points crowd into low frequencies; np.logspace spaces them evenly in octaves.', 'Верхний ряд — выбранные масштабы, нижний — те же точки в герцах, соединённые линиями. С np.linspace большинство точек скапливается на низких частотах; np.logspace распределяет их равномерно по октавам.'),
        {grid: true, icon: 'spectrum', height: 'mid', foot: readout('sfSpacingOut')}) + '</div>' +
      card('sf-heat', tr('Scalogram with two axes: scale (left) and frequency (right)', 'Скейлограмма с двумя осями: масштаб (слева) и частота (справа)'), tr('Like the dual-axis figure in the notebook (ax2 = ax1.twinx() with scale2frequency as tick formatter). The left axis is uniform in scale; the right one carries round frequencies at their true, uneven positions. Power is divided by the scale so that no scale is favoured. The dashed line is the probe scale.', 'Как двухосевой рисунок в ноутбуке (ax2 = ax1.twinx() с scale2frequency в форматтере делений). Левая ось равномерна по масштабу, правая показывает круглые частоты в их истинных, неравномерных положениях. Мощность делится на масштаб, чтобы ни один масштаб не получал преимущества. Пунктир — выбранный масштаб.'),
        {height: 'xtall', icon: 'scales', controls: buttons('sfSignal', sigs), foot: '<div class="legend">' + tr('Relative power', 'Относительная мощность') + ' <span>−36 <i class="barlegend"></i> 0 dB</span></div>' + readout('sfHeatOut')}) +
      '<div class="grid">' + card('sf-atom', tr('The wavelet at the probe scale', 'Вейвлет на выбранном масштабе'), tr('ψ(t/a)/√a sampled at Δt = 1/fs. A larger scale stretches it in time.', 'ψ(t/a)/√a с шагом Δt = 1/fs. Больший масштаб растягивает его во времени.'), {grid: true, height: 'mid'}) +
        card('sf-spec', tr('Its spectrum: where the frequency comes from', 'Его спектр: откуда берётся частота'), tr('|FFT| of the sampled wavelet. The measured peak sits at Fc·fs / a. The green line uses the analytic Fc = ω₀/2π, the orange one the quantised Fc of pywt.central_frequency.', '|FFT| дискретного вейвлета. Измеренный пик находится в Fc·fs / a. Зелёная линия — аналитическая Fc = ω₀/2π, оранжевая — квантованная Fc из pywt.central_frequency.'),
          {grid: true, height: 'mid', icon: 'spectrum', foot: swatches([[tr('analytic Fc', 'аналитическая Fc'), FZ], ['pywt Fc', OW]]) + readout('sfSpecOut')}) + '</div>' +
      '<section class="card"><div class="cardhead">' + icon('theory') + '<h2>' + tr('Scale grid as a table', 'Сетка масштабов в виде таблицы') + '</h2></div><div class="table-wrap" id="sfTable"></div></section>' +
      instruction(tr('Switch fs between 64, 128 and 256 Hz: the scalogram in the scale axis does not change at all — only the frequency labels on the right are multiplied. Then switch np.linspace to np.logspace and watch the dots in “Where the grid points land” spread out evenly.', 'Переключайте fs между 64, 128 и 256 Гц: скейлограмма по оси масштабов не меняется совсем — умножаются только подписи частот справа. Затем замените np.linspace на np.logspace и посмотрите, как точки на рисунке «Куда попадают точки сетки» распределяются равномерно.')) +
      sources([doi('C. Torrence, G. P. Compo. “A Practical Guide to Wavelet Analysis.” <i>Bull. Amer. Meteor. Soc.</i> 79(1) (1998), 61–78.', '10.1175/1520-0477(1998)079<0061:APGTWA>2.0.CO;2'),
        doi('G. R. Lee, R. Gommers, F. Wasilewski, K. Wohlfahrt, A. O’Leary. “PyWavelets: A Python Package for Wavelet Analysis.” <i>Journal of Open Source Software</i> 4(36) (2019), 1237.', '10.21105/joss.01237')]);
  }
  function sfScales() {
    const lo = Math.min(state.sfMin, state.sfMax - 2), hi = state.sfMax, n = state.sfCount;
    return Array.from({length: n}, (_, i) => state.sfSpacing === 'log' ? lo * (hi / lo) ** (i / (n - 1)) : lo + (hi - lo) * i / (n - 1));
  }
  function sfSignal(fs) {
    if (state.sfSignal === 'eeg') {
      if (!eegLong) return null;
      const v = eegLong.channels['O1-G2'].slice(0, 512), m = D.mean(v);
      return v.map(x => x - m);
    }
    const N = 512, T = N / fs;
    return Array.from({length: N}, (_, i) => {
      const t = i / fs;
      if (state.sfSignal === 'tones') return Math.sin(2 * Math.PI * fs / 16 * t) + 0.9 * Math.exp(-0.5 * ((t - 0.6 * T) / (0.08 * T)) ** 2) * Math.sin(2 * Math.PI * fs / 4 * t);
      const f0 = fs / 64, f1 = fs / 5;
      return Math.sin(2 * Math.PI * (f0 * t + (f1 - f0) * t * t / (2 * T)));
    });
  }
  function drawScaleFreq() {
    const fs = Number(state.sfRate), mother = state.sfMother, Fc = centralFc[mother], hz = tr('Hz', 'Гц');
    const fOf = a => Fc.pywt * fs / a;
    const scales = sfScales(), freqs = scales.map(fOf), probe = state.sfProbe;
    plot($('sf-curve'), [{data: null, points: scales.map((a, i) => [a, freqs[i]]), color: FZ, radius: 2.8}, {data: null, points: [[probe, fOf(probe)]], color: OW, radius: 5}],
      {x0: 0, x1: 130, yMin: 0, yMax: fOf(Math.max(2, Math.min(...scales))) * 1.08, xLabel: tr('scale a', 'масштаб a'), yLabel: tr('frequency, Hz', 'частота, Гц'),
        vlines: [{x: probe, color: '#c07839'}], hlines: [{y: fOf(probe), color: '#c07839'}]});
    {
      // Connect the dots with the hyperbola itself.
      const c = $('sf-curve'), ctx = c.getContext('2d'), {width: w, height: h} = c.getBoundingClientRect();
      const left = 50, right = w - 10, top = 21, bottom = h - 34, yMax = fOf(Math.max(2, Math.min(...scales))) * 1.08;
      ctx.save(); ctx.beginPath(); ctx.rect(left, top, right - left, bottom - top); ctx.clip();
      ctx.strokeStyle = FZ; ctx.lineWidth = 1.2; ctx.beginPath();
      for (let a = Math.min(...scales); a <= Math.max(...scales); a += 0.25) { const x = left + a / 130 * (right - left), y = bottom - fOf(a) / yMax * (bottom - top); if (a === Math.min(...scales)) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke(); ctx.restore();
    }
    $('sfCurveOut').textContent = 'a = ' + probe + ' → f = ' + Fc.pywt + ' × ' + fs + ' / ' + probe + ' = ' + fOf(probe).toFixed(3) + ' ' + hz + ' · ' + tr('period', 'период') + ' ' + (probe / (Fc.pywt * fs)).toFixed(3) + ' ' + sec() + ' · ' + tr('Nyquist', 'Найквист') + ' ' + fs / 2 + ' ' + hz;
    {
      // Two parallel axes: scale (top, linear) and frequency (bottom, log), joined point by point.
      const c = $('sf-spacing'), {ctx, w, h} = surface(c), left = 20, right = w - 20, yA = 40, yF = h - 46;
      const aLo = 2, aHi = 130, fLo = fOf(aHi), fHi = fOf(aLo);
      const xa = a => left + (a - aLo) / (aHi - aLo) * (right - left), xf = f => left + Math.log(f / fLo) / Math.log(fHi / fLo) * (right - left);
      ctx.font = mono; ctx.fillStyle = '#57675c'; ctx.textBaseline = 'middle';
      ctx.textAlign = 'left'; ctx.fillText(tr('scale a (linear axis)', 'масштаб a (линейная ось)'), left, 12); ctx.fillText(tr('frequency, Hz (log axis)', 'частота, Гц (логарифмическая ось)'), left, h - 8);
      ctx.strokeStyle = '#9aa79f'; ctx.lineWidth = 1;
      for (const y of [yA, yF]) { ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke(); }
      ctx.textAlign = 'center';
      for (const a of [2, 16, 32, 48, 64, 80, 96, 112, 128]) { ctx.fillRect(xa(a), yA - 4, 1, 8); ctx.fillText(String(a), xa(a), yA - 13); }
      for (const d of [0.1, 1, 10, 100]) for (const m of [1, 2, 5]) { const f = d * m; if (f < fLo || f > fHi) continue; ctx.fillRect(xf(f), yF - 4, 1, 8); ctx.fillText(label(f), xf(f), yF + 13); }
      scales.forEach((a, i) => {
        ctx.strokeStyle = '#19755855'; ctx.beginPath(); ctx.moveTo(xa(a), yA); ctx.lineTo(xf(freqs[i]), yF); ctx.stroke();
        for (const [x, y] of [[xa(a), yA], [xf(freqs[i]), yF]]) { ctx.fillStyle = FZ; ctx.beginPath(); ctx.arc(x, y, 3, 0, 2 * Math.PI); ctx.fill(); }
      });
      ctx.strokeStyle = OW; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xa(probe), yA); ctx.lineTo(xf(fOf(probe)), yF); ctx.stroke();
      const octaves = Math.log2(Math.max(...freqs) / Math.min(...freqs)), below = freqs.filter(f => f < Math.sqrt(Math.max(...freqs) * Math.min(...freqs))).length;
      $('sfSpacingOut').textContent = scales.length + ' ' + tr('scales cover', 'масштабов покрывают') + ' ' + Math.min(...freqs).toFixed(2) + '–' + Math.max(...freqs).toFixed(2) + ' ' + hz + ' (' + octaves.toFixed(1) + ' ' + tr('octaves', 'октав') + ') · ' + below + ' ' + tr('of them lie in the lower half of the octaves', 'из них — в нижней половине октав');
    }
    const x = sfSignal(fs), heatCard = $('sf-heat');
    if (!x) { $('sfHeatOut').textContent = tr('Loading the EEG excerpt…', 'Загрузка фрагмента ЭЭГ…'); return; }
    const aMin = Math.max(2, Math.min(state.sfMin, state.sfMax - 2)), aMax = state.sfMax;
    const rows = cached(['sfcwt', state.sfSignal, fs, mother, aMax].join('/'), () => cwtPower(x, mother, aMax));
    const freq = a => fOf(a); freq.inverse = f => Fc.pywt * fs / f;
    dualHeat(heatCard, rows, {aMin, aMax, log: state.sfSpacing === 'log', freq, duration: x.length / fs, probe, xLabel: tr('Time (s)', 'Время (с)'), leftLabel: tr('scale a', 'масштаб a'), rightLabel: tr('f, Hz', 'f, Гц')});
    let best = 2, bestE = -1;
    for (let a = aMin; a <= aMax; a++) { const e = rows[a].reduce((s0, v) => s0 + v, 0) / a; if (e > bestE) { bestE = e; best = a; } }
    $('sfHeatOut').textContent = tr('Scale axis', 'Ось масштабов') + ' ' + aMin + '–' + aMax + ' ↔ ' + tr('frequency axis', 'ось частот') + ' ' + fOf(aMax).toFixed(2) + '–' + fOf(aMin).toFixed(2) + ' ' + hz + ' · ' + tr('strongest scale', 'самый мощный масштаб') + ' a = ' + best + ' ≈ ' + fOf(best).toFixed(1) + ' ' + hz;
    const {sample} = continuousMothers[mother], a = probe, radius = Math.ceil(5 * a);
    const atom = Array.from({length: 2 * radius + 1}, (_, k) => sample((k - radius) / a) / Math.sqrt(a));
    plot($('sf-atom'), [{data: atom, color: FZ, width: 1.6, endpoint: true}], {x0: -radius / fs, x1: radius / fs, xLabel: tr('Time (s)', 'Время (с)'), yLabel: 'ψ(t/a)/√a'});
    const L = 8192, padded = new Array(L).fill(0);
    atom.forEach((v, k) => { padded[k] = v; });
    const amp = spectrum(padded), fAxis = i => i * fs / L, peak = amp.indexOf(Math.max(...amp)), fMax = Math.min(fs / 2, 4 * Fc.exact * fs / a);
    const shown = amp.slice(0, Math.max(8, Math.round(fMax / fs * L)));
    plot($('sf-spec'), [{data: shown, color: '#41534a', width: 1.5}], {x1: shown.length * fs / L, yMin: 0, xLabel: tr('frequency, Hz', 'частота, Гц'), yLabel: '|Ψ|',
      vlines: [{x: Fc.exact * fs / a, color: FZ, dash: [2, 0]}, {x: Fc.pywt * fs / a, color: OW}]});
    $('sfSpecOut').textContent = tr('Measured peak', 'Измеренный пик') + ' ' + fAxis(peak).toFixed(3) + ' ' + hz + ' · ' + tr('analytic', 'аналитически') + ' ' + Fc.exact.toFixed(4) + '·fs/a = ' + (Fc.exact * fs / a).toFixed(3) + ' · pywt ' + Fc.pywt + '·fs/a = ' + (Fc.pywt * fs / a).toFixed(3) + ' ' + hz + (mother === 'gaus1' ? '' : ' · ' + tr('difference', 'разница') + ' ' + (100 * Math.abs(Fc.pywt / Fc.exact - 1)).toFixed(1) + '%');
    $('sfTable').innerHTML = '<table class="compare"><thead><tr><th>#</th><th>' + tr('scale a', 'масштаб a') + '</th><th>scale2frequency(a)</th><th>f = ·/dt, ' + hz + '</th><th>' + tr('period', 'период') + ', ' + sec() + '</th><th>Δf ' + tr('to next', 'до следующего') + ', ' + hz + '</th></tr></thead><tbody>' +
      scales.map((s0, i) => '<tr><td class="num">' + i + '</td><td class="num">' + s0.toFixed(2) + '</td><td class="num">' + (Fc.pywt / s0).toFixed(5) + '</td><td class="num">' + freqs[i].toFixed(3) + '</td><td class="num">' + (1 / freqs[i]).toFixed(3) + '</td><td class="num">' + (i < scales.length - 1 ? (freqs[i] - freqs[i + 1]).toFixed(3) : '—') + '</td></tr>').join('') + '</tbody></table>';
  }

  // -------------------------------------------------------------- wiring
  const $main = $('main');
  const pickCell = el => {
    const cell = el.closest?.('[data-excell]');
    if (!cell || location.hash !== '#image') return false;
    const [r, c] = cell.dataset.excell.split('-').map(Number);
    state.imgCell = {r, c}; drawExample();
    document.querySelector('[data-excell="' + r + '-' + c + '"]')?.focus({preventScroll: true});
    return true;
  };
  $main.addEventListener('click', e => pickCell(e.target));
  $main.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && pickCell(e.target)) e.preventDefault(); });
  $main.addEventListener('change', e => { if (e.target.id === 'bioChannel') { state.bioChannel = e.target.value; draw.biosignals(); } });

  const views = {image: imageView, medical: medicalView, biosignals: biosignalsView, crisp: crispView, scalefreq: scaleFreqView};
  const draw = {scalefreq: drawScaleFreq, image: drawImage, medical: drawMedical, biosignals: () => state.bioMode === 'ecg' ? drawECG() : drawEEG(), crisp: drawCrisp};
  const icons = {
    scalefreq: 'M4 4v16h16 M7 7q2 9 13 10 M4 9h2 M4 14h2 M18 20v-2',
    image: 'M3 4h18v16H3z M3 15l5-5 4 4 3-3 6 6 M15 8.5a1.5 1.5 0 1 0 .01 0',
    crisp: 'M2 18h5V6h5v12 M12 18l5-12 5 12',
    biosignals: 'M2 12h4l2-5 3 11 3-14 2 8h6',
    medical: 'M12 3c-5 0-8 3.5-8 8 0 3 1.5 5 3 6v4h10v-4c1.5-1 3-3 3-6 0-4.5-3-8-8-8z M12 7v6 M9 10h6'
  };
  return {pages: Object.keys(views), names, subtitles, views, draw, icons};
}
