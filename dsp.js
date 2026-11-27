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
const continuousMothers = {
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
