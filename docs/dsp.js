// Numerical methods for the browser lab. All time arguments are in seconds.
export const rate = 128;
export const size = 512;
const tau = 2 * Math.PI;
const mean = x => x.reduce((a, b) => a + b, 0) / x.length;
export const rms = x => Math.sqrt(mean(x.map(v => v * v)));

export function signal(kind, frequency, recording) {
  if (kind === 'eeg') return [...recording];
  return Array.from({length: size}, (_, i) => {
    const t = i / rate;
    if (kind === 'chirp') return Math.sin(tau * (frequency * t + 3.5 * t * t));
    const burst = Math.exp(-0.5 * ((t - 2.35) / 0.48) ** 2);
    return Math.sin(tau * frequency * t) + 0.9 * burst * Math.sin(tau * 32 * t);
  });
}

// Radix-2 FFT. All selectable windows contain a power-of-two number of samples.
function fft(re, im, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len *= 2) {
    for (let k = 0; k < len / 2; k++) {
      const phi = (inverse ? 1 : -1) * tau * k / len;
      const c = Math.cos(phi), s = Math.sin(phi);
      for (let i = k; i < n; i += len) {
        const j = i + len / 2;
        const a = re[j] * c - im[j] * s, b = re[j] * s + im[j] * c;
        re[j] = re[i] - a; im[j] = im[i] - b;
        re[i] += a; im[i] += b;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

export function spectrum(x) {
  const re = [...x], im = Array(x.length).fill(0);
  fft(re, im);
  return re.slice(0, x.length / 2 + 1).map((v, i) =>
    Math.hypot(v, im[i]) * (i === 0 || i === x.length / 2 ? 1 : 2) / x.length);
}

export function dft(x, window = 'rectangular') {
  const n = x.length;
  const weights = x.map((_, i) => window === 'hann' ? 0.5 * (1 - Math.cos(tau * i / (n - 1))) : 1);
  const windowed = x.map((v, i) => v * weights[i]);
  const re = [...windowed], im = Array(n).fill(0);
  fft(re, im);
  const gain = weights.reduce((a, b) => a + b, 0) / n;
  const last = n / 2;
  const amplitude = re.slice(0, last + 1).map((v, k) =>
    Math.hypot(v, im[k]) * (k === 0 || k === last ? 1 : 2) / (n * gain));
  const phase = re.slice(0, last + 1).map((v, k) => Math.atan2(im[k], v));
  const frequencies = amplitude.map((_, k) => k * rate / n);
  return {re, im, windowed, weights, amplitude, phase, frequencies, gain};
}

export function inverseDFT(re, im) {
  const real = [...re], imaginary = [...im];
  fft(real, imaginary, true);
  return real;
}

export function dftExample(kind, n, frequency1, frequency2) {
  return Array.from({length:n}, (_, i) => {
    const t = i / rate;
    if (kind === 'pulse') {
      const center = n / (2 * rate), width = n / (4 * rate);
      return Number(Math.abs(t - center) <= width / 2);
    }
    if (kind === 'leakage') return Math.sin(tau * 8.4 * t) + 0.5 * Math.sin(tau * 23.7 * t);
    return Math.sin(tau * frequency1 * t) + 0.5 * Math.sin(tau * frequency2 * t);
  });
}

// One fixed standard-normal realization (seed 1729). Every noisy test signal
// uses it, so the noise slider changes the amplitude but never the pattern.
let normals = [];
function fixedNoise(length) {
  if (normals.length < length) {
    let seed = 1729;
    const random = () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    normals = Array.from({length}, () => {
      const u1 = Math.max(random(), 1e-12), u2 = random();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(tau * u2);
    });
  }
  return normals;
}

export function fuzzySignal(noise = 0) {
  const n = fixedNoise(size);
  return Array.from({length:size}, (_, i) => {
    const t = 2 * i / (size - 1);
    return Math.sin(tau * 3 * t) + (t >= 1 ? 0.5 * Math.sin(tau * 6 * t) : 0) + noise * n[i];
  });
}

// Inputs of the 1-D filter-bank tab. N = 512 is a multiple of four, so the
// period-4 sequences wrap cleanly at the periodic boundary.
export function bankSignal(kind, noise = 0) {
  if (kind === 'noisy') return fuzzySignal(noise);
  const n = fixedNoise(size);
  const clean = {
    sine: i => Math.sin(tau * 6 * i / size),
    step: i => i < size / 2 ? 0 : 1,
    alternating: i => [0, 1, 0, -1][i % 4],
    shifted: i => [1, 0, -1, 0][i % 4]
  }[kind] || (() => 0);
  return Array.from({length:size}, (_, i) => clean(i) + noise * n[i]);
}

function fuzzyApproximation(x, nodes, shape) {
  const n = x.length, duration = 2, step = duration / (nodes - 1);
  const sigma = 1.5 * step;
  const basis = Array.from({length:nodes}, (_, k) => x.map((_, i) => {
    const distance = 2 * i / (n - 1) - duration * k / (nodes - 1);
    return shape === 'gaussian'
      ? Math.exp(-0.5 * (distance / sigma) ** 2)
      : Math.max(0, 1 - Math.abs(distance) / step);
  }));
  const sums = x.map((_, i) => basis.reduce((sum, row) => sum + row[i], 0));
  const normalized = basis.map(row => row.map((v, i) => sums[i] > 1e-12 ? v / sums[i] : 0));
  const weights = x.map((_, i) => i === 0 || i === n - 1 ? 0.5 : 1);
  const coefficients = normalized.map(row => {
    let numerator = 0, denominator = 0;
    for (let i = 0; i < n; i++) {
      numerator += weights[i] * x[i] * row[i];
      denominator += weights[i] * row[i];
    }
    return denominator > 1e-12 ? numerator / denominator : 0;
  });
  const approximation = x.map((_, i) =>
    coefficients.reduce((sum, value, k) => sum + value * normalized[k][i], 0));
  const partitionError = Math.max(...x.map((_, i) =>
    Math.abs(normalized.reduce((sum, row) => sum + row[i], 0) - 1)));
  return {basis:normalized, coefficients, approximation, partitionError};
}

export function fuzzyAnalysis(x, nodes, shape = 'triangular') {
  const fine = fuzzyApproximation(x, nodes, shape);
  const coarse = fuzzyApproximation(x, Math.max(4, Math.round(nodes / 2)), shape);
  const detail = fine.approximation.map((v, i) => v - coarse.approximation[i]);
  const rmse = rms(x.map((v, i) => v - fine.approximation[i]));
  return {...fine, coarse:coarse.approximation, detail, rmse};
}

export function hilbert(x) {
  const re = [...x], im = Array(x.length).fill(0);
  fft(re, im);
  for (let k = 1; k < x.length; k++) {
    const gain = k < x.length / 2 ? 2 : Number(k === x.length / 2);
    re[k] *= gain; im[k] *= gain;
  }
  fft(re, im, true);
  return {quadrature: im, envelope: re.map((v, i) => Math.hypot(v, im[i]))};
}

// Real-valued mothers sampled at integer scales, with zero extension at the edges.
// omega is the angular frequency of the mother's spectral peak at unit scale.
export const continuousMothers = {
  morl: {
    omega: 5,
    sample: u => (Math.cos(5*u) - Math.exp(-12.5)) * Math.exp(-0.5*u*u)
  },
  mexh: {
    omega: Math.SQRT2,
    sample: u => 2 / Math.sqrt(3 * Math.sqrt(Math.PI)) * (1-u*u) * Math.exp(-0.5*u*u)
  },
  gaus1: {
    omega: Math.SQRT2,
    sample: u => -2 * (2/Math.PI)**0.25 * u * Math.exp(-u*u)
  }
};
export const scaleHz = (scale, mother = 'morl') => continuousMothers[mother].omega * rate / (tau * scale);

export function cwtPower(x, mother = 'morl', maxScale = 96) {
  const {sample} = continuousMothers[mother];
  const rows = [];
  for (let a = 2; a <= maxScale; a++) {
    const radius = Math.min(Math.ceil(5 * a), x.length - 1);
    const kernel = Array.from({length: 2 * radius + 1}, (_, k) => {
      const u = (k - radius) / a;
      return sample(u) / Math.sqrt(a);
    });
    const row = [];
    for (let t = 0; t < x.length; t++) {
      let sum = 0;
      const end = Math.min(x.length - 1, t + radius);
      for (let j = Math.max(0, t - radius); j <= end; j++) sum += x[j] * kernel[j - t + radius];
      row.push(sum * sum);
    }
    rows[a] = row;
  }
  return rows;
}

export function morletPower(x, maxScale = 96) {
  return cwtPower(x, 'morl', maxScale);
}

export function haar(x, level) {
  let approximation = [...x];
  const details = [];
  for (let j = 0; j < level; j++) {
    const next = [], detail = [];
    for (let k = 0; k < approximation.length; k += 2) {
      next.push((approximation[k] + approximation[k + 1]) / Math.SQRT2);
      detail.push((approximation[k] - approximation[k + 1]) / Math.SQRT2);
    }
    approximation = next; details.push(detail);
  }
  return {approximation, details};
}

// Inverse Haar contributions on the original sample grid. A block average
// spans 2^level samples; its detail changes sign halfway through the block.
export function haarBands(x, level) {
  const {approximation, details} = haar(x, level);
  const block = 2 ** level;
  const norm = Math.sqrt(block);
  const coarse = x.map((_, i) => approximation[Math.floor(i / block)] / norm);
  const detail = x.map((_, i) => {
    const sign = i % block < block / 2 ? 1 : -1;
    return sign * details[level - 1][Math.floor(i / block)] / norm;
  });
  return {coarse, detail};
}

// Orthonormal decomposition low-pass taps in PyWavelets order.
const lowPassTaps = {
  db4: [-0.010597401785069032, 0.0328830116668852, 0.030841381835560764,
    -0.18703481171909309, -0.027983769416859854, 0.6308807679298589,
    0.7148465705529157, 0.2303778133088965],
  sym4: [-0.07576571478927333, -0.02963552764599851, 0.49761866763201545,
    0.8037387518059161, 0.29785779560527736, -0.09921954357684722,
    -0.012603967262037833, 0.0322231006040427]
};

export function discreteBands(x, level, mother = 'haar') {
  if (mother === 'haar') return haarBands(x, level);
  const low = lowPassTaps[mother];
  const high = low.map((_, i) => (i % 2 ? 1 : -1) * low[low.length-1-i]);
  // The input windows are dyadic. Wrap taps across each level's endpoints
  // using the periodization convention and the transpose filters for synthesis.
  const index = (k, tap, length) => (2*k + low.length/2 - tap + length) % length;
  let approx = x, detail;
  for (let depth = 0; depth < level; depth++) {
    const next = Array(approx.length/2).fill(0);
    detail = Array(next.length).fill(0);
    for (let k = 0; k < next.length; k++) {
      for (let i = 0; i < low.length; i++) {
        const value = approx[index(k, i, approx.length)];
        next[k] += low[i] * value;
        detail[k] += high[i] * value;
      }
    }
    approx = next;
  }

  function expand(band, taps) {
    const out = Array(2*band.length).fill(0);
    for (let k = 0; k < band.length; k++) {
      for (let i = 0; i < taps.length; i++) {
        out[index(k, i, out.length)] += taps[i] * band[k];
      }
    }
    return out;
  }
  let coarse = expand(approx, low);
  detail = expand(detail, high);
  for (let depth = 1; depth < level; depth++) {
    coarse = expand(coarse, low);
    detail = expand(detail, low);
  }
  return {coarse, detail};
}

// ---------------------------------------------------------------------------
// Fuzzy wavelets (Beg–Aamir) and ordinary wavelets on the same footing.
// A filter is {taps, start}: tap i multiplies sample 2k + start + i, with
// periodic indexing. Synthesis applies the transpose of the given filters.
// ---------------------------------------------------------------------------
const wrap = (i, n) => ((i % n) + n) % n;
const energy = v => v.reduce((s, a) => s + a * a, 0);
const fir = (taps, start) => ({taps, start});
// Spectral shift f[n] = (-1)^n applied to a filter (Beg–Aamir Definition 14).
const shifted = ({taps, start}) => fir(taps.map((v, i) => (start + i) % 2 ? -v : v), start);

// Discrete fuzzy basic function on the dyadic grid. Coarse nodes are two
// samples apart, so the half-width equals the node spacing (Fig. 1).
// Gaussian generator: sigma is half the node spacing, truncated at 4 sigma.
// Scaled so that sum(A) = sqrt(2), the DC gain of an orthonormal low-pass.
export function fuzzyGenerator(shape = 'triangular') {
  const radius = shape === 'gaussian' ? 4 : 1, raw = [];
  for (let n = -radius; n <= radius; n++)
    raw.push(shape === 'gaussian' ? Math.exp(-0.5 * n * n) : 1 - Math.abs(n) / 2);
  const sum = raw.reduce((a, b) => a + b, 0);
  return fir(raw.map(v => v * Math.SQRT2 / sum), -radius);
}

// Orthonormal scaling filters h[0..L-1] (Daubechies' convention).
const orthonormalLow = {
  haar: [Math.SQRT1_2, Math.SQRT1_2],
  db2: [1 + Math.sqrt(3), 3 + Math.sqrt(3), 3 - Math.sqrt(3), 1 - Math.sqrt(3)].map(v => v / (4 * Math.SQRT2)),
  db4: [...lowPassTaps.db4].reverse()
};

export function waveletBank(kind, shape = 'triangular') {
  if (kind === 'fuzzy') {
    // Analysis x1 = D(x * Ã), y1 = D(x * Ãf); synthesis U(x1) * A + U(y1) * Af.
    const A = fuzzyGenerator(shape), Af = shifted(A);
    return {analysis: [A, Af], synthesis: [A, Af]};
  }
  if (kind === 'legall') {
    // Biorthogonal CDF/LeGall 5/3: the synthesis scaling filter is the
    // triangular membership [1/2, 1, 1/2]; the analysis filters are its duals.
    const r = Math.SQRT2;
    return {
      analysis: [fir([-1/8, 1/4, 3/4, 1/4, -1/8].map(v => v * r), -2), fir([-1/2, 1, -1/2].map(v => v / r), 0)],
      synthesis: [fir([1/2, 1, 1/2].map(v => v / r), -1), fir([-1/8, -1/4, 3/4, -1/4, -1/8].map(v => v * r), -1)]
    };
  }
  const h = orthonormalLow[kind], L = h.length, start = 1 - L / 2;
  const low = fir(h, start), high = fir(h.map((_, i) => (i % 2 ? -1 : 1) * h[L - 1 - i]), start);
  return {analysis: [low, high], synthesis: [low, high]};
}

// Terms of one filter output before decimation: u[m] = sum_i taps[i] * x[m + start + i]
// with periodic indexing. The analysis coefficient c[k] is u[2k] (decimation
// keeps every second output). analysisStep uses these helpers, so the
// interactive diagram and the bank itself cannot disagree.
export function filterTerms(x, {taps, start}, m) {
  const n = x.length, terms = [];
  let sum = 0;
  taps.forEach((w, i) => {
    const index = wrap(m + start + i, n), product = w * x[index];
    terms.push({offset: start + i, index, x: x[index], w, product});
    sum += product;
  });
  return {terms, sum};
}
export const coefficientContributions = (x, filter, k) => filterTerms(x, filter, 2 * k);

function analysisStep(x, [low, high]) {
  const half = x.length / 2, approx = new Array(half), detail = new Array(half);
  for (let k = 0; k < half; k++) {
    approx[k] = coefficientContributions(x, low, k).sum;
    detail[k] = coefficientContributions(x, high, k).sum;
  }
  return {approx, detail};
}

function synthesisStep(approx, detail, [low, high]) {
  const n = 2 * approx.length, out = new Array(n).fill(0);
  for (let k = 0; k < approx.length; k++) {
    low.taps.forEach((v, i) => { out[wrap(2 * k + low.start + i, n)] += v * approx[k]; });
    high.taps.forEach((v, i) => { out[wrap(2 * k + high.start + i, n)] += v * detail[k]; });
  }
  return out;
}

// p-stage filter bank (Beg–Aamir Eqs. 66–75). Output {x_p, y_p, ..., y_1}.
export function filterBank(x, kind, stages, shape = 'triangular') {
  const bank = waveletBank(kind, shape), details = [], approximations = [];
  let approx = x;
  for (let j = 0; j < stages; j++) {
    const step = analysisStep(approx, bank.analysis);
    details.push(step.detail); approximations.push(step.approx); approx = step.approx;
  }
  let reconstruction = approx;
  for (let j = stages - 1; j >= 0; j--) reconstruction = synthesisStep(reconstruction, details[j], bank.synthesis);
  const coefficients = [approx, ...[...details].reverse()].flat();
  const total = energy(coefficients);
  const squares = coefficients.map(v => v * v).sort((a, b) => b - a);
  let kept = 0, count = 0;
  while (count < squares.length && kept < 0.99 * total) kept += squares[count++];
  return {
    approx, approximations, details, reconstruction, coefficients,
    error: Math.sqrt(energy(x.map((v, i) => v - reconstruction[i])) / energy(x)),
    energyRatio: total / energy(x),
    approxShare: total > 0 ? energy(approx) / total : 0,
    sparsity: count / coefficients.length
  };
}

// Inverse of filterBank for edited coefficients: details[j] belongs to level
// j + 1. Used to rebuild one level (a component D_j) or one coefficient.
export function dwtSynthesize(approx, details, kind, shape = 'triangular') {
  const bank = waveletBank(kind, shape);
  let out = approx;
  for (let j = details.length - 1; j >= 0; j--) out = synthesisStep(out, details[j], bank.synthesis);
  return out;
}

// |H(w)|^2 and |G(w)|^2 of the analysis pair on [0, pi]. For the fuzzy bank,
// low + high is the left side of Beg–Aamir Eq. (35) and should equal 2.
export function bankResponse(kind, shape = 'triangular', points = 181) {
  const {analysis} = waveletBank(kind, shape);
  const power = ({taps, start}, w) => {
    let re = 0, im = 0;
    taps.forEach((v, i) => { re += v * Math.cos(w * (start + i)); im -= v * Math.sin(w * (start + i)); });
    return re * re + im * im;
  };
  const low = [], high = [];
  for (let p = 0; p < points; p++) {
    const w = Math.PI * p / (points - 1);
    low.push(power(analysis[0], w)); high.push(power(analysis[1], w));
  }
  const sum = low.map((v, i) => v + high[i]);
  return {low, high, sum, deviation: Math.max(...sum.map(v => Math.abs(v - 2)))};
}

// Synthetic test image for the two-dimensional scheme of Fig. 5.
export function fuzzyImage(noise = 0, size = 128) {
  let seed = 4242;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  return Array.from({length: size}, (_, r) => Array.from({length: size}, (_, c) => {
    const u = (c + 0.5) / size, v = (r + 0.5) / size;
    let value = 0.25 * u;
    if (Math.hypot(u - 0.3, v - 0.3) < 0.17) value += 0.8;
    if (u > 0.58 && u < 0.86 && v > 0.16 && v < 0.44) value += 0.6;
    if (v > 0.6 && u < 0.46) value += 0.35 * Math.sin(2 * Math.PI * 9 * (u + v));
    if (v > 0.6 && u > 0.54) value += 0.35 * Math.sin(2 * Math.PI * 11 * v);
    const u1 = Math.max(random(), 1e-12), u2 = random();
    return value + noise * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }));
}

// Separable two-dimensional bank (Fig. 5): filter every row of the current
// approximation, then every column of both halves. Names follow the figure:
// append 1 for the low-pass branch and 2 for the high-pass branch.
export function filterBank2D(image, kind, stages, shape = 'triangular') {
  const bank = waveletBank(kind, shape), size = image.length;
  const mosaic = image.map(row => [...row]), rects = [];
  let m = size, prefix = 'x';
  for (let s = 0; s < stages; s++) {
    for (let r = 0; r < m; r++) {
      const {approx, detail} = analysisStep(mosaic[r].slice(0, m), bank.analysis);
      for (let c = 0; c < m / 2; c++) { mosaic[r][c] = approx[c]; mosaic[r][c + m / 2] = detail[c]; }
    }
    for (let c = 0; c < m; c++) {
      const {approx, detail} = analysisStep(mosaic.slice(0, m).map(row => row[c]), bank.analysis);
      for (let r = 0; r < m / 2; r++) { mosaic[r][c] = approx[r]; mosaic[r + m / 2][c] = detail[r]; }
    }
    const h = m / 2;
    rects.push({name: prefix + '21', x: h, y: 0, w: h, h, stage: s + 1},
      {name: prefix + '12', x: 0, y: h, w: h, h, stage: s + 1},
      {name: prefix + '22', x: h, y: h, w: h, h, stage: s + 1});
    prefix += '11'; m = h;
  }
  rects.push({name: prefix, x: 0, y: 0, w: m, h: m, stage: stages, approx: true});
  const restored = mosaic.map(row => [...row]);
  for (let s = stages - 1; s >= 0; s--) {
    const n = size >> s, h = n / 2;
    for (let c = 0; c < n; c++) {
      const column = synthesisStep(restored.slice(0, h).map(row => row[c]), restored.slice(h, n).map(row => row[c]), bank.synthesis);
      for (let r = 0; r < n; r++) restored[r][c] = column[r];
    }
    for (let r = 0; r < n; r++) {
      const row = synthesisStep(restored[r].slice(0, h), restored[r].slice(h, n), bank.synthesis);
      for (let c = 0; c < n; c++) restored[r][c] = row[c];
    }
  }
  const total = energy(mosaic.flat());
  rects.forEach(rect => {
    let e = 0;
    for (let r = rect.y; r < rect.y + rect.h; r++) for (let c = rect.x; c < rect.x + rect.w; c++) e += mosaic[r][c] ** 2;
    rect.share = e / total;
  });
  const flat = image.flat();
  return {mosaic, rects,
    error: Math.sqrt(energy(flat.map((v, i) => v - restored[Math.floor(i / size)][i % size])) / energy(flat)),
    energyRatio: total / energy(flat)};
}

// Time series in the setting of Popoola (2007): an AR(1) process with or
// without a variance break halfway through the record.
export function fuzzyTimeSeries(kind, length = 1024) {
  let seed = 2007;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  const normal = () => Math.sqrt(-2 * Math.log(Math.max(random(), 1e-12))) * Math.cos(2 * Math.PI * random());
  const x = [];
  let value = 0;
  if (kind === 'seasonal') {
    // Trend + smooth seasonal wave + a sharp spike once per 32-sample period
    // + AR(1) noise: the components separate into different Fig. 5 subbands.
    for (let t = 0; t < length; t++) {
      value = 0.5 * value + 0.25 * normal();
      x.push(0.004 * t + 0.8 * Math.sin(2 * Math.PI * t / 32) + (t % 32 === 5 ? 2 : 0) + value);
    }
    return x;
  }
  for (let t = 0; t < length + 200; t++) {
    const scale = kind === 'break' && t - 200 >= length / 2 ? 3 : 1;
    value = 0.95 * value + scale * normal();
    if (t >= 200) x.push(value);
  }
  return x;
}

// Fig. 5 applied to a time series. The series is folded into a matrix whose
// row r is the r-th block of `cols` consecutive samples. "Row" filtering then
// acts along time inside the blocks (rows are concatenated, so filters run
// across block boundaries as in the original series); "column" filtering acts
// across blocks at the same phase, i.e. on samples `cols` apart.
export const fig5Tree = {
  x: {split: 'row', children: ['x1', 'x2'], step: 0},
  x1: {split: 'col', children: ['x11', 'x12'], step: 1}, x2: {split: 'col', children: ['x21', 'x22'], step: 1},
  x11: {split: 'row', children: ['x111', 'x112'], step: 2}, x12: {step: 2}, x21: {step: 2}, x22: {step: 2},
  x111: {split: 'col', children: ['x1111', 'x1112'], step: 3}, x112: {split: 'col', children: ['x1121', 'x1122'], step: 3},
  x1111: {step: 4}, x1112: {step: 4}, x1121: {step: 4}, x1122: {step: 4}
};
export function seriesFig5(x, cols, kind, shape = 'triangular') {
  const bank = waveletBank(kind, shape);
  const fold = (v, c) => Array.from({length: v.length / c}, (_, r) => v.slice(r * c, r * c + c));
  const transpose = m => m[0].map((_, c) => m.map(row => row[c]));
  const split = {
    row: m => { const c = m[0].length, {approx, detail} = analysisStep(m.flat(), bank.analysis); return [fold(approx, c / 2), fold(detail, c / 2)]; },
    col: m => { const parts = transpose(m).map(col => analysisStep(col, bank.analysis)); return [transpose(parts.map(p => p.approx)), transpose(parts.map(p => p.detail))]; }
  };
  const merge = {
    row: (lo, hi) => fold(synthesisStep(lo.flat(), hi.flat(), bank.synthesis), 2 * lo[0].length),
    col: (lo, hi) => { const b = transpose(hi); return transpose(transpose(lo).map((col, i) => synthesisStep(col, b[i], bank.synthesis))); }
  };
  const nodes = {x: fold(x, cols)};
  for (const [name, node] of Object.entries(fig5Tree)) if (node.split) {
    const [lo, hi] = split[node.split](nodes[name]);
    nodes[node.children[0]] = lo; nodes[node.children[1]] = hi;
  }
  const leaves = Object.keys(fig5Tree).filter(name => !fig5Tree[name].split);
  const zeros = m => m.map(row => row.map(() => 0));
  // Synthesize the series from the given node matrices; every other leaf is zero.
  const synthesize = given => {
    const build = name => {
      if (given[name]) return given[name];
      const node = fig5Tree[name];
      if (!node.split) return zeros(nodes[name]);
      return merge[node.split](build(node.children[0]), build(node.children[1]));
    };
    return build('x').flat();
  };
  const energyOf = m => energy(m.flat()), total = energy(x);
  const full = synthesize(Object.fromEntries(leaves.map(name => [name, nodes[name]])));
  return {
    nodes, leaves,
    share: Object.fromEntries(Object.keys(nodes).map(name => [name, energyOf(nodes[name]) / total])),
    reconstruction: full,
    error: Math.sqrt(energy(x.map((v, i) => v - full[i])) / total),
    // Time-domain contribution of one node: only its coefficients are kept.
    component: name => synthesize({[name]: nodes[name]}),
    // Synthesis atom: a single unit coefficient in the middle of the node.
    atom: name => {
      const m = zeros(nodes[name]);
      m[Math.floor(m.length / 2)][Math.floor(m[0].length / 2)] = 1;
      return synthesize({[name]: m});
    }
  };
}

// Inverse F-transform with a fuzzy partition whose nodes are `spacing`
// samples apart; trapezoidal weights as in fuzzyApproximation above.
function fuzzySmooth(x, spacing, shape) {
  const n = x.length, last = Math.ceil((n - 1) / spacing);
  const sigma = spacing / 2, radius = shape === 'gaussian' ? 4 * sigma : spacing;
  const raw = d => shape === 'gaussian' ? (Math.abs(d) <= radius ? Math.exp(-0.5 * (d / sigma) ** 2) : 0) : Math.max(0, 1 - Math.abs(d) / spacing);
  const nodes = i => {
    const out = [];
    for (let k = Math.max(0, Math.ceil((i - radius) / spacing)); k <= Math.min(last, Math.floor((i + radius) / spacing)); k++) out.push(k);
    return out;
  };
  const sums = x.map((_, i) => nodes(i).reduce((s, k) => s + raw(i - k * spacing), 0));
  const G = Array.from({length: last + 1}, (_, k) => {
    let num = 0, den = 0;
    for (let i = Math.max(0, Math.ceil(k * spacing - radius)); i <= Math.min(n - 1, Math.floor(k * spacing + radius)); i++) {
      const w = (i === 0 || i === n - 1 ? 0.5 : 1) * raw(i - k * spacing) / sums[i];
      num += w * x[i]; den += w;
    }
    return den > 1e-12 ? num / den : 0;
  });
  return x.map((_, i) => nodes(i).reduce((s, k) => s + G[k] * raw(i - k * spacing), 0) / sums[i]);
}

// Undecimated fuzzy multiresolution analysis: s_j is the inverse F-transform
// with node spacing 2^j, d_j = s_{j-1} - s_j, so x = d_1 + ... + d_J + s_J exactly.
export function fuzzyMRA(x, levels, shape = 'triangular') {
  const details = [];
  let previous = x;
  for (let j = 1; j <= levels; j++) {
    const smooth = fuzzySmooth(x, 2 ** j, shape);
    details.push(previous.map((v, i) => v - smooth[i]));
    previous = smooth;
  }
  return {details, smooth: previous};
}

// MODWT multiresolution analysis (Percival & Walden 2000) with reflection
// boundaries, as used by Popoola. Returns time-aligned D_j and S_J.
export function modwtMRA(x, levels, kind = 'haar') {
  const h = orthonormalLow[kind].map(v => v * Math.SQRT1_2), L = h.length;
  const g = h.map((_, l) => (l % 2 ? -1 : 1) * h[L - 1 - l]);
  const y = [...x, ...[...x].reverse()], n = y.length;
  const W = [];
  let V = y;
  for (let j = 1; j <= levels; j++) {
    const step = 2 ** (j - 1), nextV = new Array(n).fill(0), w = new Array(n).fill(0);
    for (let t = 0; t < n; t++) for (let l = 0; l < L; l++) {
      const v = V[wrap(t - step * l, n)];
      nextV[t] += h[l] * v; w[t] += g[l] * v;
    }
    W.push(w); V = nextV;
  }
  const inverse = (j, v, w) => {
    const step = 2 ** (j - 1), out = new Array(n).fill(0);
    for (let t = 0; t < n; t++) for (let l = 0; l < L; l++) {
      const i = wrap(t + step * l, n);
      out[t] += h[l] * v[i] + (w ? g[l] * w[i] : 0);
    }
    return out;
  };
  const zero = new Array(n).fill(0);
  const project = (level, v, w) => {
    let out = inverse(level, v, w);
    for (let j = level - 1; j >= 1; j--) out = inverse(j, out, null);
    return out.slice(0, x.length);
  };
  const details = W.map((w, j) => project(j + 1, zero, w));
  const smooth = project(levels, V, null);
  const coefficientEnergy = W.reduce((s, w) => s + energy(w), 0) + energy(V);
  return {details, smooth, energyRatio: coefficientEnergy / energy(y)};
}

// Test for homogeneity of variance on first-level coefficients
// (Inclán & Tiao 1994; Whitcher et al. 2002; Popoola 2007, Sec. 3.3.2).
// Coefficients whose support crosses the record boundary are discarded.
export function varianceBreakTest(x, kind, shape = 'triangular') {
  const even = x.length % 2 ? x.slice(0, -1) : x, n = even.length;
  const high = waveletBank(kind, shape).analysis[1], w = [], at = [];
  for (let k = 0; k < n / 2; k++) {
    const first = 2 * k + high.start;
    if (first < 0 || first + high.taps.length > n) continue;
    w.push(high.taps.reduce((s, v, i) => s + v * even[first + i], 0));
    at.push(first + (high.taps.length - 1) / 2);
  }
  const total = energy(w), M = w.length, cumulative = [];
  let acc = 0, best = 0, where = 0;
  w.forEach((v, k) => {
    acc += v * v; cumulative.push(acc / total);
    const d = Math.abs(acc / total - (k + 1) / M);
    if (d > best) { best = d; where = k; }
  });
  return {cumulative, positions: at, statistic: Math.sqrt(M / 2) * best, critical: 1.358, change: at[where], count: M};
}

export class Detrending {
  static lineFit(x, fs = rate) {
    const tMean = (x.length - 1) / (2 * fs), yMean = mean(x);
    let cov = 0, variance = 0;
    x.forEach((v, i) => {
      const t = i / fs - tMean;
      cov += t * (v - yMean); variance += t * t;
    });
    const slope = cov / variance;
    return {slope, intercept: yMean - slope * tMean};
  }
  static trendOff(x, fs = rate) {
    const {slope, intercept} = this.lineFit(x, fs);
    const trend = x.map((_, i) => slope * i / fs + intercept);
    return {trend, residual: x.map((v, i) => v - trend[i]), slope};
  }
}

// Prewarp the cutoffs, map analog Butterworth prototype poles to a bandpass,
// then bilinear-transform and pair conjugates into real second-order sections.
export function butterBandpass(x, low, high, order, fs = rate) {
  const lo = Math.tan(Math.PI * low / fs), hi = Math.tan(Math.PI * high / fs);
  const center = Math.sqrt(lo * hi), omega = 2 * Math.atan(center);
  let result = [...x];
  for (let k = 0; k < order; k++) {
    const angle = Math.PI * (2 * k + 1 + order) / (2 * order);
    const r = (hi - lo) * Math.cos(angle) / 2, i = (hi - lo) * Math.sin(angle) / 2;
    const u = r * r - i * i - center * center, v = 2 * r * i;
    const mag = Math.hypot(u, v);
    const sr = Math.sqrt(Math.max(0, (mag + u) / 2));
    const si = (v < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (mag - u) / 2));
    for (const sign of [-1, 1]) {
      const a = r + sign * sr, b = i + sign * si;
      // Real poles (possible for a wide passband) are handled below.
      if (b <= 1e-10) continue;
      const den = (1 - a) ** 2 + b * b;
      const pr = (1 - a * a - b * b) / den, pi = 2 * b / den;
      result = section(result, -2 * pr, pr * pr + pi * pi, omega);
    }
    if (Math.abs(i) < 1e-10 && u >= 0) {
      const p = (1 + r + sr) / (1 - r - sr), q = (1 + r - sr) / (1 - r + sr);
      result = section(result, -p - q, p * q, omega);
    }
  }
  return result;
}

function section(x, a1, a2, w) {
  const gain = Math.hypot(1 + a1 * Math.cos(w) + a2 * Math.cos(2*w),
    a1 * Math.sin(w) + a2 * Math.sin(2*w)) / (2 * Math.sin(w));
  const y = [];
  for (let i = 0; i < x.length; i++) {
    y.push(gain * (x[i] - (x[i-2] ?? 0)) - a1 * (y[i-1] ?? 0) - a2 * (y[i-2] ?? 0));
  }
  return y;
}

export function fastICA(channels) {
  const [a,b] = channels.map(x => { const m = mean(x); return x.map(v => v - m); });
  const variance = x => mean(x.map(v => v*v));
  const aa = variance(a), bb = variance(b), ab = mean(a.map((v,i) => v*b[i]));
  const theta = 0.5 * Math.atan2(2 * ab, aa - bb);
  const c = Math.cos(theta), s = Math.sin(theta);
  const whiten = x => { const sd = Math.sqrt(variance(x)); return x.map(v => v / sd); };
  const u = whiten(a.map((v,i) => c*v + s*b[i]));
  const v = whiten(a.map((val,i) => -s*val + c*b[i]));
  let wx = 0.8, wy = 0.6;
  let converged = false;
  for (let step = 0; step < 200; step++) {
    let dx = 0, dy = 0, derivative = 0;
    u.forEach((p,i) => {
      const g = Math.tanh(wx*p + wy*v[i]);
      dx += p*g; dy += v[i]*g; derivative += 1-g*g;
    });
    dx -= derivative*wx; dy -= derivative*wy;
    const norm = Math.hypot(dx,dy);
    if (!norm) break;
    dx /= norm; dy /= norm;
    converged = 1 - Math.abs(dx*wx + dy*wy) < 1e-9;
    wx = dx; wy = dy;
    if (converged) break;
  }
  return {components:[u.map((p,i) => wx*p + wy*v[i]), u.map((p,i) => -wy*p + wx*v[i])], converged};
}
