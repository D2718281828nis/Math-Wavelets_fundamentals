// Numerical core of the application pages: fast periodic 1-D/2-D DWT,
// a brain CT phantom with traumatic lesions, a synthetic ECG, EEG band
// analysis and the crisp-versus-fuzzy experiments. No DOM access here.
import {waveletBank} from './dsp.js';

const tau = 2 * Math.PI;
const wrap = (i, n) => ((i % n) + n) % n;
export const mean = x => { let s = 0; for (const v of x) s += v; return s / x.length; };
export const energy = x => { let s = 0; for (const v of x) s += v * v; return s; };
export function median(x) {
  const s = Float64Array.from(x).sort(), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
// Robust noise level of a detail band (Donoho–Johnstone): MAD / 0.6745.
export const madSigma = x => median(Array.from(x, Math.abs)) / 0.6745;
export function rng(seed) {
  return () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
}
export function normalSource(seed) {
  const random = rng(seed);
  return () => Math.sqrt(-2 * Math.log(Math.max(random(), 1e-12))) * Math.cos(tau * random());
}

// ---------------------------------------------------------------------------
// Periodic orthonormal DWT built on the filter taps of dsp.js (same
// convention as the filter-bank pages, but with typed arrays for speed).
// ---------------------------------------------------------------------------
const banks = {};
const bank = kind => banks[kind] || (banks[kind] = waveletBank(kind));
export function analyze(x, kind) {
  const [lo, hi] = bank(kind).analysis, n = x.length, h = n / 2;
  const a = new Float64Array(h), d = new Float64Array(h);
  for (let k = 0; k < h; k++) {
    let s = 0, t = 0;
    for (let i = 0; i < lo.taps.length; i++) s += lo.taps[i] * x[wrap(2 * k + lo.start + i, n)];
    for (let i = 0; i < hi.taps.length; i++) t += hi.taps[i] * x[wrap(2 * k + hi.start + i, n)];
    a[k] = s; d[k] = t;
  }
  return {a, d};
}
export function synthesize(a, d, kind) {
  const [lo, hi] = bank(kind).synthesis, n = 2 * a.length, out = new Float64Array(n);
  for (let k = 0; k < a.length; k++) {
    for (let i = 0; i < lo.taps.length; i++) out[wrap(2 * k + lo.start + i, n)] += lo.taps[i] * a[k];
    for (let i = 0; i < hi.taps.length; i++) out[wrap(2 * k + hi.start + i, n)] += hi.taps[i] * d[k];
  }
  return out;
}
export function wavedec(x, kind, levels) {
  let a = Float64Array.from(x);
  const details = [];
  for (let j = 0; j < levels; j++) { const s = analyze(a, kind); details.push(s.d); a = s.a; }
  return {approx: a, details};
}
export function waverec(approx, details, kind) {
  let a = approx;
  for (let j = details.length - 1; j >= 0; j--) a = synthesize(a, details[j], kind);
  return a;
}
// Additive component of one level: j = 1..J for D_j, j = 0 for the approximation A_J.
export function component(dec, j, kind) {
  const zero = v => new Float64Array(v.length);
  return waverec(j === 0 ? dec.approx : zero(dec.approx), dec.details.map((d, i) => i + 1 === j ? d : zero(d)), kind);
}

// Two-dimensional separable DWT. Row pass, then column pass, on the current
// top-left m × m block. Subband names: first letter = filter along rows
// (horizontal direction), second = along columns. HL responds to vertical
// edges, LH to horizontal edges, HH to diagonal detail.
const toMatrix = img => img.map(r => Float64Array.from(r));
export function rowsPass(M, m, kind) {
  for (let r = 0; r < m; r++) { const {a, d} = analyze(M[r].subarray(0, m), kind); M[r].set(a, 0); M[r].set(d, m / 2); }
}
export function colsPass(M, m, kind) {
  const col = new Float64Array(m);
  for (let c = 0; c < m; c++) {
    for (let r = 0; r < m; r++) col[r] = M[r][c];
    const {a, d} = analyze(col, kind);
    for (let r = 0; r < m / 2; r++) { M[r][c] = a[r]; M[r + m / 2][c] = d[r]; }
  }
}
function colsInverse(M, m, kind) {
  const h = m / 2, a = new Float64Array(h), d = new Float64Array(h);
  for (let c = 0; c < m; c++) {
    for (let r = 0; r < h; r++) { a[r] = M[r][c]; d[r] = M[r + h][c]; }
    const out = synthesize(a, d, kind);
    for (let r = 0; r < m; r++) M[r][c] = out[r];
  }
}
function rowsInverse(M, m, kind) {
  for (let r = 0; r < m; r++) M[r].set(synthesize(M[r].slice(0, m / 2), M[r].slice(m / 2, m), kind), 0);
}
export function dwt2(img, kind, levels) {
  const M = toMatrix(img);
  for (let j = 0, m = M.length; j < levels; j++, m /= 2) { rowsPass(M, m, kind); colsPass(M, m, kind); }
  return M;
}
export function idwt2(C, kind, levels) {
  const M = toMatrix(C), n = M.length;
  for (let j = levels - 1; j >= 0; j--) { const m = n >> j; colsInverse(M, m, kind); rowsInverse(M, m, kind); }
  return M;
}
// Rectangles of every subband in the standard mosaic layout.
export function subbands(n, levels) {
  const out = [];
  for (let j = 1; j <= levels; j++) {
    const s = n >> j;
    out.push({name: 'HL' + j, level: j, x: s, y: 0, w: s, h: s},
      {name: 'LH' + j, level: j, x: 0, y: s, w: s, h: s},
      {name: 'HH' + j, level: j, x: s, y: s, w: s, h: s});
  }
  out.push({name: 'LL' + levels, level: levels, x: 0, y: 0, w: n >> levels, h: n >> levels, approx: true});
  return out;
}
// Partial transform for the step-by-step view: step 0 = image, odd steps
// add a row pass, even steps a column pass. Rectangles follow the steps.
export function dwt2Steps(img, kind, step) {
  const M = toMatrix(img), n = M.length, rects = [];
  let m = n;
  for (let s = 1; s <= step; s++) {
    if (s % 2) rowsPass(M, m, kind);
    else { colsPass(M, m, kind); m /= 2; }
  }
  const done = Math.floor(step / 2);
  for (let j = 1; j <= done; j++) {
    const s = n >> j;
    rects.push({name: 'HL' + j, x: s, y: 0, w: s, h: s}, {name: 'LH' + j, x: 0, y: s, w: s, h: s}, {name: 'HH' + j, x: s, y: s, w: s, h: s});
  }
  if (step % 2) {
    const j = done + 1, h = m / 2;
    rects.push({name: 'L' + j, x: 0, y: 0, w: h, h: m, approx: true}, {name: 'H' + j, x: h, y: 0, w: h, h: m});
  } else rects.push({name: step ? 'LL' + done : 'x', x: 0, y: 0, w: m, h: m, approx: true});
  return {matrix: M, rects, size: m};
}

// Worked 8 × 8 example with the averaging Haar pair a = (x+y)/2, d = (x−y)/2.
export const example8 = [
  [8, 8, 8, 8, 8, 8, 8, 8], [8, 8, 8, 8, 8, 8, 8, 8],
  [8, 8, 8, 40, 40, 40, 40, 8], [8, 8, 8, 40, 40, 40, 40, 8],
  [8, 8, 8, 40, 40, 40, 40, 8], [8, 8, 8, 40, 40, 40, 40, 8],
  [8, 90, 8, 8, 8, 8, 8, 8], [8, 8, 8, 8, 8, 8, 8, 8]];
export function example8Steps() {
  let M = example8.map(r => [...r]), L = M.map(r => r.map(() => 'x')), m = 8;
  const states = [{M, L}], ops = [];
  for (let j = 1; j <= 2; j++) {
    M = M.map(r => [...r]); L = L.map(r => [...r]);
    for (let r = 0; r < m; r++) {
      const row = M[r].slice(0, m);
      for (let k = 0; k < m / 2; k++) {
        M[r][k] = (row[2 * k] + row[2 * k + 1]) / 2; M[r][k + m / 2] = (row[2 * k] - row[2 * k + 1]) / 2;
        L[r][k] = 'L' + j; L[r][k + m / 2] = 'H' + j;
      }
    }
    states.push({M, L}); ops.push({dir: 'rows', m, level: j});
    M = M.map(r => [...r]); L = L.map(r => [...r]);
    for (let c = 0; c < m; c++) {
      const col = M.slice(0, m).map(r => r[c]);
      for (let k = 0; k < m / 2; k++) {
        M[k][c] = (col[2 * k] + col[2 * k + 1]) / 2; M[k + m / 2][c] = (col[2 * k] - col[2 * k + 1]) / 2;
        L[k][c] = L[k][c][0] + 'L' + j; L[k + m / 2][c] = L[k + m / 2][c][0] + 'H' + j;
      }
    }
    states.push({M, L}); ops.push({dir: 'cols', m, level: j});
    m /= 2;
  }
  return {states, ops};
}

// ---------------------------------------------------------------------------
// Brain CT phantom (normalised density: air 0, CSF ≈ 0.12, white matter
// 0.40, grey matter 0.47, fresh blood ≈ 0.70, bone 1). Purely synthetic.
// ---------------------------------------------------------------------------
const microbleeds = [[0.30, -0.55], [0.48, -0.30], [0.55, 0.05], [0.45, 0.35], [0.25, 0.55],
  [0.12, -0.28], [0.16, 0.25], [0.38, -0.05], [0.60, -0.15], [0.33, 0.20]];
const petechiae = (() => {
  const random = rng(77), out = [];
  while (out.length < 28) {
    const u = 0.40 + 0.15 * (2 * random() - 1), v = -0.40 + 0.11 * (2 * random() - 1);
    if (((u - 0.40) / 0.15) ** 2 + ((v + 0.40) / 0.11) ** 2 < 0.8) out.push([u, v]);
  }
  return out;
})();
function tissue(u, v, lesion) {
  const rho = Math.hypot(u / 0.78, v / 0.94);
  if (rho >= 1.04) return [0, 0, 0];
  if (rho >= 1.0) return [0.22, 0, 0];
  if (rho >= 0.93) return [1, 0, 0];
  const th = Math.atan2(v, Math.abs(u));
  let val = rho > 0.84 + 0.03 * Math.cos(13 * th) ? 0.47 : 0.40;
  if (Math.hypot((Math.abs(u) - 0.17) / 0.08, (v - 0.08) / 0.1) < 1) val = 0.46;
  if (Math.hypot((Math.abs(u) - 0.1) / 0.055, (v + 0.06) / 0.22) < 1) val = 0.12;
  if (Math.abs(u) < 0.006 && (v < -0.3 || v > 0.3)) val = 0.52;
  val += 0.008 * Math.sin(29 * u + 3) * Math.sin(31 * v);
  let les = 0;
  if (lesion === 'hematoma' && u > 0) {
    const ang = Math.atan2(v / 0.94, u / 0.78), thick = 0.15 * Math.max(0, 1 - ((ang + 0.3) / 0.5) ** 2);
    if (rho > 0.93 - thick) { val = 0.70; les = 1; }
  } else if (lesion === 'contusion') {
    if (((u - 0.40) / 0.15) ** 2 + ((v + 0.40) / 0.11) ** 2 < 1) {
      val = 0.33; les = 1;
      for (const [pu, pv] of petechiae) if (Math.hypot(u - pu, v - pv) < 0.014) val = 0.68;
    }
  } else if (lesion === 'dai') {
    for (const [pu, pv] of microbleeds) if (Math.hypot(u - pu, v - pv) < 0.011) { val = 0.78; les = 1; }
  }
  return [val, les, rho < 0.92 ? 1 : 0];
}
const phantomCache = new Map();
// Returns clean image, noisy image, lesion fraction (partial volume) and
// brain mask, each n × n. 2 × 2 supersampling gives realistic partial volume.
export function brainPhantom(lesion, noise, n = 256, seed = 2024) {
  const key = [lesion, noise, n, seed].join('/');
  if (phantomCache.has(key)) return phantomCache.get(key);
  const clean = [], fraction = [], brain = [], noisy = [], normal = normalSource(seed);
  for (let r = 0; r < n; r++) {
    const cr = new Float64Array(n), fr = new Float64Array(n), br = new Uint8Array(n), nr = new Float64Array(n);
    for (let c = 0; c < n; c++) {
      let s = 0, f = 0, b = 0;
      for (const [dr, dc] of [[-0.25, -0.25], [-0.25, 0.25], [0.25, -0.25], [0.25, 0.25]]) {
        const [val, les, inside] = tissue(2 * (c + 0.5 + dc) / n - 1, 2 * (r + 0.5 + dr) / n - 1, lesion);
        s += val; f += les; b += inside;
      }
      cr[c] = s / 4; fr[c] = f / 4; br[c] = b === 4 ? 1 : 0;
      nr[c] = cr[c] + noise * normal();
    }
    clean.push(cr); fraction.push(fr); brain.push(br); noisy.push(nr);
  }
  const out = {clean, noisy, fraction, brain, n};
  if (phantomCache.size > 24) phantomCache.clear();
  phantomCache.set(key, out);
  return out;
}

// BayesShrink soft thresholding of every detail subband (Chang–Yu–Vetterli).
export function denoise2(img, kind, levels, multiplier) {
  const C = dwt2(img, kind, levels), n = C.length;
  const hh1 = [];
  for (let r = n / 2; r < n; r++) for (let c = n / 2; c < n; c++) hh1.push(C[r][c]);
  const sigma = madSigma(hh1), thresholds = {};
  for (const b of subbands(n, levels)) {
    if (b.approx) continue;
    let e = 0;
    for (let r = b.y; r < b.y + b.h; r++) for (let c = b.x; c < b.x + b.w; c++) e += C[r][c] ** 2;
    const sx = Math.sqrt(Math.max(e / (b.w * b.h) - sigma * sigma, 0));
    let maxAbs = 0;
    for (let r = b.y; r < b.y + b.h; r++) for (let c = b.x; c < b.x + b.w; c++) maxAbs = Math.max(maxAbs, Math.abs(C[r][c]));
    const T = multiplier * (sx > 1e-9 ? sigma * sigma / sx : maxAbs);
    thresholds[b.name] = T;
    for (let r = b.y; r < b.y + b.h; r++) for (let c = b.x; c < b.x + b.w; c++) {
      const v = C[r][c]; C[r][c] = Math.sign(v) * Math.max(Math.abs(v) - T, 0);
    }
  }
  return {coeffs: C, image: idwt2(C, kind, levels), sigma, thresholds};
}
export function psnr(a, ref, mask) {
  let s = 0, k = 0;
  for (let r = 0; r < a.length; r++) for (let c = 0; c < a.length; c++) if (!mask || mask[r][c]) { s += (a[r][c] - ref[r][c]) ** 2; k++; }
  return 10 * Math.log10(1 / Math.max(s / k, 1e-12));
}
function boxBlur(M, radius) {
  const n = M.length, tmp = M.map(r => new Float64Array(n)), out = M.map(r => new Float64Array(n));
  for (let r = 0; r < n; r++) {
    let s = 0;
    for (let c = -radius; c <= radius; c++) s += M[r][wrap(c, n)];
    for (let c = 0; c < n; c++) { tmp[r][c] = s / (2 * radius + 1); s += M[r][wrap(c + radius + 1, n)] - M[r][wrap(c - radius, n)]; }
  }
  for (let c = 0; c < n; c++) {
    let s = 0;
    for (let r = -radius; r <= radius; r++) s += tmp[wrap(r, n)][c];
    for (let r = 0; r < n; r++) { out[r][c] = s / (2 * radius + 1); s += tmp[wrap(r + radius + 1, n)][c] - tmp[wrap(r - radius, n)][c]; }
  }
  return out;
}
// Local detail energy (levels 1..2) and the level-J approximation mapped back
// to the pixel grid. Approximations are divided by 2^J to return to density units.
export function waveletFeatures(C, levels) {
  const n = C.length, texture = C.map(() => new Float64Array(n)), intensity = C.map(() => new Float64Array(n));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    let e = 0;
    for (let j = 1; j <= Math.min(2, levels); j++) {
      const s = n >> j, rr = r >> j, cc = c >> j;
      e += C[rr][cc + s] ** 2 + C[rr + s][cc] ** 2 + C[rr + s][cc + s] ** 2;
    }
    texture[r][c] = e;
    intensity[r][c] = C[r >> levels][c >> levels] / 2 ** levels;
  }
  return {texture: boxBlur(texture, 3), intensity: boxBlur(intensity, 2 ** (levels - 1))};
}
// Detail energy per level inside a set of pixels (lesion), mapped to subband coordinates.
export function levelEnergy(C, levels, pixels) {
  const n = C.length, out = [];
  for (let j = 1; j <= levels; j++) {
    const s = n >> j, seen = new Set();
    let e = 0;
    for (const [r, c] of pixels) {
      const key = (r >> j) * s + (c >> j);
      if (seen.has(key)) continue;
      seen.add(key);
      const rr = r >> j, cc = c >> j;
      e += C[rr][cc + s] ** 2 + C[rr + s][cc] ** 2 + C[rr + s][cc + s] ** 2;
    }
    out.push(e / Math.max(seen.size, 1));
  }
  return out;
}
// Full analysis of one scan against an independently noisy healthy reference.
export function brainAnalysis(lesion, noise, kind, multiplier, feature, levels = 3) {
  const scan = brainPhantom(lesion, noise), ref = brainPhantom('none', noise, 256, 4048), n = scan.n;
  const den = denoise2(scan.noisy, kind, levels, multiplier), denRef = denoise2(ref.noisy, kind, levels, multiplier);
  const fs = waveletFeatures(den.coeffs, levels), fr = waveletFeatures(denRef.coeffs, levels);
  const lesionPixels = [], brainPixels = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (scan.fraction[r][c] >= 0.5) lesionPixels.push([r, c]);
    if (scan.brain[r][c]) brainPixels.push([r, c]);
  }
  const floor = median(brainPixels.map(([r, c]) => fr.texture[r][c]));
  const score = scan.clean.map(() => new Float64Array(n));
  for (const [r, c] of brainPixels) {
    score[r][c] = feature === 'intensity'
      ? Math.min(1, Math.abs(fs.intensity[r][c] - fr.intensity[r][c]) / 0.12)
      : Math.min(1, Math.max(0, (fs.texture[r][c] - fr.texture[r][c]) / (fs.texture[r][c] + fr.texture[r][c] + 2 * floor)) / 0.6);
  }
  const flagged = (r, c) => score[r][c] > 0.5;
  const hits = lesionPixels.filter(([r, c]) => flagged(r, c)).length;
  const falseArea = brainPixels.filter(([r, c]) => flagged(r, c) && scan.fraction[r][c] === 0).length;
  // Contrast-to-noise ratio of the lesion against the same pixels of the reference scan.
  const cnr = img => {
    if (!lesionPixels.length) return 0;
    const a = lesionPixels.map(([r, c]) => img[0][r][c]), b = lesionPixels.map(([r, c]) => img[1][r][c]);
    const mb = mean(b), sd = Math.sqrt(mean(b.map(v => (v - mb) ** 2)));
    return Math.abs(mean(a) - mb) / Math.max(sd, 1e-6);
  };
  const levelsScan = levelEnergy(den.coeffs, levels, lesionPixels), levelsRef = levelEnergy(denRef.coeffs, levels, lesionPixels);
  return {scan, den, score, lesionPixels, brainPixels,
    psnrNoisy: psnr(scan.noisy, scan.clean, scan.brain), psnrDenoised: psnr(den.image, scan.clean, scan.brain),
    cnrNoisy: cnr([scan.noisy, ref.noisy]), cnrDenoised: cnr([den.image, denRef.image]),
    coverage: lesionPixels.length ? hits / lesionPixels.length : 0,
    falseShare: falseArea / brainPixels.length,
    ratios: levelsScan.map((v, j) => v / Math.max(levelsRef[j], 1e-9))};
}

// Teaching images for the step-by-step page.
export function orientationImage(n = 256) {
  return Array.from({length: n}, (_, r) => Array.from({length: n}, (_, c) => {
    const top = r < n / 2, left = c < n / 2;
    if (top && left) return ((c + 3) >> 3) & 1 ? 0.9 : 0.15;
    if (top) return ((r + 3) >> 3) & 1 ? 0.9 : 0.15;
    if (left) return (((r + 3) >> 3) ^ ((c + 3) >> 3)) & 1 ? 0.9 : 0.15;
    return Math.hypot(c / n - 0.75, r / n - 0.75) < 0.17 ? 0.9 : 0.15;
  }));
}
// Keep the largest-magnitude fraction of detail coefficients; LL is always kept.
export function compress2(img, kind, levels, keep) {
  const C = dwt2(img, kind, levels), n = C.length, s = n >> levels, mags = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (r >= s || c >= s) mags.push(Math.abs(C[r][c]));
  mags.sort((a, b) => b - a);
  const count = Math.max(0, Math.round(keep * mags.length)), T = count ? mags[count - 1] : Infinity;
  // Everything above T is kept; coefficients tied at T fill the rest of the
  // budget. (Scanning ties first would spend the budget before larger ones.)
  let ties = count - mags.filter(v => v > T).length, kept = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (r >= s || c >= s) {
    const v = Math.abs(C[r][c]);
    if (v > T || (v === T && ties-- > 0)) kept++; else C[r][c] = 0;
  }
  const out = idwt2(C, kind, levels);
  let lo = Infinity, hi = -Infinity;
  for (const row of img) for (const v of row) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  let mse = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) mse += (out[r][c] - img[r][c]) ** 2;
  mse /= n * n;
  return {image: out, lo, hi, kept: kept + s * s, total: n * n, psnr: 10 * Math.log10((hi - lo) ** 2 / Math.max(mse, 1e-15))};
}

// ---------------------------------------------------------------------------
// Synthetic ECG: sum of Gaussian waves per beat (McSharry et al. 2003 style),
// with normal sinus rhythm, premature ventricular contractions or atrial
// fibrillation, plus baseline wander, 50 Hz mains and EMG noise.
// ---------------------------------------------------------------------------
export const ecgRate = 256, ecgSize = 4096;
export function ecgModel({rhythm = 'normal', hr = 72, bw = 0, pl = 0, emg = 0} = {}) {
  const fs = ecgRate, N = ecgSize, T = N / fs, random = rng(1234), normal = normalSource(99);
  const rr0 = 60 / hr, beats = [];
  let t = 0.45, k = 0;
  while (t < T - 0.35) {
    const type = rhythm === 'pvc' && k % 5 === 3 ? 'V' : 'N';
    beats.push({t, type});
    let rr;
    if (rhythm === 'af') rr = rr0 * (0.6 + 0.8 * random());
    else if (rhythm === 'pvc' && (k + 1) % 5 === 3) rr = 0.62 * rr0;
    else if (type === 'V') rr = 1.38 * rr0;
    else rr = rr0 * (1 + 0.05 * Math.sin(tau * 0.25 * t) + 0.015 * normal());
    t += rr; k++;
  }
  const clean = new Float64Array(N);
  const waves = (type, rr) => type === 'V'
    ? [[1.15, 0.02, 0.028], [-0.55, 0.085, 0.032], [-0.38, 0.33, 0.065]]
    : [[rhythm === 'af' ? 0 : 0.13, -0.17, 0.022], [-0.11, -0.033, 0.009], [1.0, 0, 0.0105], [-0.24, 0.03, 0.011], [0.29, 0.21 * Math.sqrt(rr) + 0.04, 0.045]];
  beats.forEach((b, i) => {
    const rr = i ? b.t - beats[i - 1].t : rr0;
    for (const [a, mu, sd] of waves(b.type, rr)) {
      if (!a) continue;
      const lo = Math.max(0, Math.floor((b.t + mu - 5 * sd) * fs)), hi = Math.min(N - 1, Math.ceil((b.t + mu + 5 * sd) * fs));
      for (let n = lo; n <= hi; n++) clean[n] += a * Math.exp(-0.5 * ((n / fs - b.t - mu) / sd) ** 2);
    }
  });
  if (rhythm === 'af') for (let n = 0; n < N; n++) { const s = n / fs; clean[n] += 0.045 * Math.sin(tau * 6.2 * s + 2 * Math.sin(tau * 0.4 * s)); }
  const raw = new Float64Array(N);
  for (let n = 0; n < N; n++) {
    const s = n / fs;
    raw[n] = clean[n] + bw * (0.6 * Math.sin(tau * 0.22 * s + 0.4) + 0.4 * Math.sin(tau * 0.07 * s + 1.3))
      + pl * Math.sin(tau * 50 * s) + emg * normal();
  }
  return {clean, raw, beats, fs, N};
}
// Wavelet pipeline for the ECG: A8 = baseline (removed), D1–D2 = EMG and
// mains (removed), D3–D4 soft-thresholded, D3+D4+D5 (4–32 Hz) = QRS band for detection.
export function ecgPipeline(raw, kind = 'db4', levels = 8) {
  const fs = ecgRate, dec = wavedec(raw, kind, levels);
  const comps = [component(dec, 0, kind), ...dec.details.map((_, j) => component(dec, j + 1, kind))];
  const sigma = madSigma(dec.details[0]), T = sigma * Math.sqrt(2 * Math.log(raw.length));
  const shrink = d => d.map(v => Math.sign(v) * Math.max(Math.abs(v) - T, 0));
  const zero = v => new Float64Array(v.length);
  const cleaned = waverec(zero(dec.approx), dec.details.map((d, j) => j < 2 ? zero(d) : j < 4 ? shrink(d) : d), kind);
  const qrs = comps[3].map((v, i) => v + comps[4][i] + comps[5][i]);
  // Energy envelope over 80 ms, adaptive threshold, 250 ms refractory period.
  const w = Math.round(0.08 * fs), env = new Float64Array(raw.length);
  let s = 0;
  for (let i = 0; i < raw.length; i++) { s += qrs[i] ** 2; if (i >= w) s -= qrs[i - w] ** 2; env[i] = s / w; }
  const sorted = Float64Array.from(env).sort(), threshold = 0.2 * sorted[Math.floor(0.99 * sorted.length)];
  const peaks = [];
  for (let i = 1; i < raw.length - 1; i++) {
    if (env[i] < threshold || env[i] < env[i - 1] || env[i] < env[i + 1]) continue;
    if (peaks.length && i - peaks.at(-1).env < 0.25 * fs) {
      if (env[i] > env[peaks.at(-1).env]) peaks.pop(); else continue;
    }
    peaks.push({env: i});
  }
  // Refine to the largest |ECG| sample within 120 ms before the envelope peak.
  for (const p of peaks) {
    let best = p.env;
    for (let i = Math.max(0, p.env - Math.round(0.12 * fs)); i <= p.env; i++) if (Math.abs(cleaned[i]) > Math.abs(cleaned[best])) best = i;
    p.index = best; p.t = best / fs;
    // Narrow vs wide QRS: share of D5+D6 (2–8 Hz) in the 4–32 Hz energy around the beat.
    let hi = 0, lo = 0;
    for (let i = Math.max(0, best - 26); i < Math.min(raw.length, best + 26); i++) {
      hi += comps[3][i] ** 2 + comps[4][i] ** 2; lo += comps[5][i] ** 2 + comps[6][i] ** 2;
    }
    p.wide = lo / (lo + hi);
  }
  return {dec, comps, cleaned, qrs, env, threshold, peaks, sigma, T};
}
export function matchBeats(peaks, beats, tolerance = 0.08) {
  const used = new Set();
  let tp = 0;
  for (const p of peaks) {
    const j = beats.findIndex((b, k) => !used.has(k) && Math.abs(b.t - p.t) < tolerance);
    if (j >= 0) { used.add(j); tp++; p.truth = beats[j].type; } else p.truth = null;
  }
  return {tp, fp: peaks.length - tp, fn: beats.length - tp};
}
// SNR after removing each signal's mean (the pipeline discards DC with A8).
export const snrDb = (x, ref) => {
  const mx = mean(x), mr = mean(ref);
  let s = 0, e = 0;
  for (let i = 0; i < ref.length; i++) { s += (ref[i] - mr) ** 2; e += (x[i] - mx - ref[i] + mr) ** 2; }
  return 10 * Math.log10(s / Math.max(e, 1e-15));
};

// ---------------------------------------------------------------------------
// EEG: db4 to 5 levels at 128 Hz gives the classical rhythm bands.
// ---------------------------------------------------------------------------
export const eegBands = [
  {key: 'gamma', name: 'γ', level: 1, lo: 32, hi: 64},
  {key: 'beta', name: 'β', level: 2, lo: 16, hi: 32},
  {key: 'alpha', name: 'α', level: 3, lo: 8, hi: 16},
  {key: 'theta', name: 'θ', level: 4, lo: 4, hi: 8},
  {key: 'delta', name: 'δ', level: 5, lo: 2, hi: 4},
  {key: 'slow', name: 'δ₀', level: 0, lo: 0, hi: 2}];
export function eegDecompose(x, kind = 'db4', levels = 5) {
  const centred = Array.from(x, v => v - mean(x)), dec = wavedec(centred, kind, levels);
  return {dec, bands: eegBands.map(b => ({...b, signal: component(dec, b.level, kind)}))};
}
// Relative power of δ (0–4 Hz, D5 + A5), θ, α, β, γ from coefficient energies.
export function relativePower(dec) {
  const e = j => energy(j ? dec.details[j - 1] : dec.approx);
  const parts = [e(5) + e(0), e(4), e(3), e(2), e(1)], total = parts.reduce((a, b) => a + b, 0);
  return parts.map(v => v / total);
}
// Relative band power in consecutive windows (seconds) from the additive components.
export function powerTimecourse(bands, fs, win = 1) {
  const n = bands[0].signal.length, step = Math.round(win * fs), out = [];
  for (let s = 0; s + step <= n; s += step) {
    const part = bands.map(b => { let e = 0; for (let i = s; i < s + step; i++) e += b.signal[i] ** 2; return e; });
    const total = part.reduce((a, b) => a + b, 0) || 1;
    out.push({delta: (part[4] + part[5]) / total, theta: part[3] / total, alpha: part[2] / total, beta: part[1] / total, gamma: part[0] / total});
  }
  return out;
}
// Wavelet artifact suppression: in the slow levels (D4, D5, A5 < 8 Hz)
// coefficients further than k robust SDs from the median are clipped back.
export function eegArtifact(x, k, kind = 'db4', levels = 5) {
  const m = mean(x), dec = wavedec(Array.from(x, v => v - m), kind, levels);
  let changed = 0;
  const clip = c => {
    const med = median(c), sd = median(Array.from(c, v => Math.abs(v - med))) / 0.6745, out = Float64Array.from(c);
    for (let i = 0; i < c.length; i++) if (Math.abs(c[i] - med) > k * sd) { out[i] = med + Math.sign(c[i] - med) * k * sd; changed++; }
    return out;
  };
  const details = dec.details.map((d, j) => j >= 3 ? clip(d) : d);
  const cleaned = Array.from(waverec(clip(dec.approx), details, kind), v => v + m);
  return {cleaned, changed};
}

// ---------------------------------------------------------------------------
// Crisp versus fuzzy: partitions, approximation, shift sensitivity and
// crisp (hard) versus fuzzy (membership-weighted) thresholding.
// ---------------------------------------------------------------------------
export const cfSize = 512;
export function cfSignal(shift = 0, n = cfSize) {
  return Array.from({length: n}, (_, i) => {
    const t = (i - shift) / n;
    return Math.sin(tau * 1.5 * t) + (t > 0.61 ? 0.8 : 0) + 0.6 * Math.exp(-0.5 * ((t - 0.3) / 0.025) ** 2);
  });
}
// Crisp partition: M indicator blocks; fuzzy: M triangular memberships (Ruspini).
export function crispMembership(t, M) { const k = Math.min(M - 1, Math.floor(t * M)); return Array.from({length: M}, (_, j) => j === k ? 1 : 0); }
export function fuzzyMembership(t, M) { const h = 1 / (M - 1); return Array.from({length: M}, (_, j) => Math.max(0, 1 - Math.abs(t - j * h) / h)); }
export function crispApprox(x, M) {
  const n = x.length, sums = new Float64Array(M), counts = new Float64Array(M);
  x.forEach((v, i) => { const k = Math.min(M - 1, Math.floor(i * M / n)); sums[k] += v; counts[k]++; });
  const G = Array.from(sums, (s, k) => s / counts[k]);
  return {coefficients: G, approx: x.map((_, i) => G[Math.min(M - 1, Math.floor(i * M / n))])};
}
export function fuzzyApprox(x, M) {
  const n = x.length, h = (n - 1) / (M - 1), num = new Float64Array(M), den = new Float64Array(M);
  const weights = i => { const k = Math.min(M - 2, Math.floor(i / h)), u = i / h - k; return [[k, 1 - u], [k + 1, u]]; };
  x.forEach((v, i) => { for (const [k, w] of weights(i)) { num[k] += w * v; den[k] += w; } });
  const G = Array.from(num, (s, k) => s / den[k]);
  return {coefficients: G, approx: x.map((_, i) => weights(i).reduce((s, [k, w]) => s + w * G[k], 0))};
}
export const rmse = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length);
// Donoho-style test signal: blocks plus bumps, N = 1024.
export function cfTestSignal(n = 1024) {
  const jumps = [[0.1, 1.2], [0.25, -1.6], [0.4, 1.5], [0.55, -0.9], [0.72, 1.1], [0.85, -1.3]];
  const bumps = [[0.15, 1.8, 0.006], [0.33, 1.4, 0.01], [0.48, 2.2, 0.004], [0.64, 1.2, 0.012], [0.79, 1.9, 0.006], [0.92, 1.5, 0.008]];
  return Array.from({length: n}, (_, i) => {
    const t = i / n;
    let v = 0;
    for (const [p, a] of jumps) if (t > p) v += a;
    for (const [p, a, w] of bumps) v += a / (1 + Math.abs((t - p) / w)) ** 4;
    return v;
  });
}
// Shrinkage rules: hard (crisp keep/kill), soft, and fuzzy: d · μ(|d|) with a
// Zadeh S-membership rising from T(1 − w) to T(1 + w).
export function sMembership(x, a, b) {
  if (x <= a) return 0;
  if (x >= b) return 1;
  const m = (a + b) / 2;
  return x <= m ? 2 * ((x - a) / (b - a)) ** 2 : 1 - 2 * ((x - b) / (b - a)) ** 2;
}
export function shrink(d, rule, T, w) {
  const a = Math.abs(d);
  if (rule === 'hard') return a > T ? d : 0;
  if (rule === 'soft') return Math.sign(d) * Math.max(a - T, 0);
  return d * sMembership(a, T * (1 - w), T * (1 + w));
}
export function thresholdDenoise(noisy, rule, multiplier, w, kind = 'db4', levels = 5) {
  const dec = wavedec(noisy, kind, levels), sigma = madSigma(dec.details[0]);
  const T = multiplier * sigma * Math.sqrt(2 * Math.log(noisy.length));
  return Array.from(waverec(dec.approx, dec.details.map(d => d.map(v => shrink(v, rule, T, w))), kind));
}
export function cfNoisy(sigma, n = 1024) {
  const clean = cfTestSignal(n), normal = normalSource(555);
  return {clean, noisy: clean.map(v => v + sigma * normal())};
}
