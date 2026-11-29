export const colors = ['#197558','#c07839','#5768aa'];
const mono = '10px ui-monospace, Consolas, monospace';
function surface(canvas) {
  const {width:w,height:h} = canvas.getBoundingClientRect();
  const pixel = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w*pixel); canvas.height = Math.round(h*pixel);
  const ctx = canvas.getContext('2d');
  ctx.scale(pixel,pixel);
  return {ctx,w,h};
}
export function waveArt(canvas) {
  const {ctx,w,h} = surface(canvas);
  for (let r = 0; r < 34; r++) {
    ctx.beginPath();
    for (let x = -1; x <= w+1; x+=2) {
      const u = x/w, d = r/34;
      const y = h*(0.18+0.77*d-0.08*u) + h*0.48*Math.exp(-13*(u-.57)**2)*Math.sin(9*u-4.4*d+0.3);
      if (x === -1) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.strokeStyle = 'rgba(55,116,75,.57)'; ctx.lineWidth = .95; ctx.stroke();
  }
}

function number(v) {
  if (Math.abs(v) >= 10 || v === 0) return v.toFixed(0);
  return String(Number(v.toPrecision(2)));
}

function frame(canvas, xEnd, yMin, yMax, xLabel, yLabel, decimals = false, opts = {}) {
  const {ctx,w,h} = surface(canvas);
  const left=46, top=21, right=w-10, bottom=h-(opts.hideTime ? 5 : 34);
  const xx = x => left + x/xEnd*(right-left);
  const yy = y => bottom - (y-yMin)/(yMax-yMin)*(bottom-top);
  ctx.font=mono; ctx.fillStyle='#57675c'; ctx.textBaseline='middle';
  ctx.fillText(yLabel, 1, 8);
  // Optional explicit ticks [[x, label], ...], e.g. calendar years.
  if (opts.xTicks) for (const [x, label] of opts.xTicks) {
    ctx.textAlign='center';
    if (!opts.hideTime) ctx.fillText(label,xx(x),bottom+10);
    ctx.beginPath(); ctx.moveTo(xx(x),top); ctx.lineTo(xx(x),bottom); ctx.strokeStyle='#e5eae3'; ctx.stroke();
  }
  const nx = opts.xTicks ? -1 : w < 360 ? 4 : 8;
  for (let k=0; k<=nx; k++) {
    const x=xEnd*k/nx;
    ctx.textAlign=k===nx?'right':k===0?'left':'center';
    const tick = x + (opts.startTime || 0);
    if (!opts.hideTime) ctx.fillText(opts.startTime !== undefined ? String(Number(tick.toFixed(3))) : decimals ? number(x) : String(Number(x.toFixed(2))),xx(x),bottom+10);
    ctx.beginPath(); ctx.moveTo(xx(x),top); ctx.lineTo(xx(x),bottom); ctx.strokeStyle='#e5eae3'; ctx.stroke();
  }
  ctx.textAlign='center'; if (!opts.hideTime) ctx.fillText(xLabel,(left+right)/2,h-6);
  ctx.textAlign='right';
  const ny = h < 100 ? 2 : 4;
  for (let k=0;k<=ny;k++) {
    const y=yMin+(yMax-yMin)*k/ny;
    ctx.fillText(number(y),left-7,yy(y));
    ctx.beginPath(); ctx.moveTo(left,yy(y));ctx.lineTo(right,yy(y));ctx.strokeStyle='#e0e7df';ctx.stroke();
  }
  return {ctx,left,right,top,bottom,xx,yy};
}
export function lines(canvas, series, xEnd, xlabel, ylabel, opts={}) {
  const max=Math.max(...series.flatMap(x=>x.map(Math.abs)),1e-8)*1.07;
  const {ctx,left,right,top,bottom,yy}=frame(canvas,xEnd,opts.positive?0:-max,max,xlabel,ylabel,true,opts);
  series.forEach((data,n) => {
    ctx.beginPath();
    data.forEach((v,i) => {
      const count = opts.includeEndpoint ? data.length-1 : data.length;
      const x=left + i/count*(right-left), y=yy(v);
      if(i===0) ctx.moveTo(x,y);
      else {
        if (opts.stepped) ctx.lineTo(x,yy(data[i-1]));
        ctx.lineTo(x,y);
      }
    });
    if (opts.stepped) ctx.lineTo(right,yy(data.at(-1)));
    ctx.lineWidth=n===0 ? 1.45 : 1.8; ctx.strokeStyle=(opts.colors||colors)[n];ctx.stroke();
    if(opts.fill && n===0) {
      ctx.lineTo(right,bottom);ctx.lineTo(left,bottom);ctx.closePath();
      const g=ctx.createLinearGradient(0,top,0,bottom);g.addColorStop(0,'#51a38f50');g.addColorStop(1,'#51a38f08');ctx.fillStyle=g;ctx.fill();
    }
  });
  return {left,right,top,bottom};
}

export function stems(canvas, data, xEnd, xLabel, yLabel, opts = {}) {
  const peak = Math.max(...data.map(Math.abs));
  const max = (peak < 1e-9 ? 1 : peak) * 1.12;
  const {ctx,left,right,bottom,yy} = frame(canvas,xEnd,opts.positive ? 0 : -max,max,xLabel,yLabel,true,opts);
  const zero = yy(0);
  const count = opts.includeEndpoint ? data.length - 1 : data.length;
  ctx.strokeStyle = (opts.colors || colors)[0];
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = 1;
  data.forEach((value, i) => {
    const x = left + i / count * (right - left), y = yy(value);
    ctx.beginPath();ctx.moveTo(x,zero);ctx.lineTo(x,y);ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,1.7,0,2*Math.PI);ctx.fill();
  });
  return {left,right,bottom};
}

// Grouped bars: groups[g][s] is the value of series s in category g.
export function bars(canvas, groups, labels, yLabel, opts = {}) {
  const {ctx,w,h} = surface(canvas);
  const left=46, top=21, right=w-10, bottom=h-34;
  const max = Math.max(...groups.flat(), 1e-8) * 1.1;
  const yy = y => bottom - y/max*(bottom-top);
  ctx.font=mono; ctx.fillStyle='#57675c'; ctx.textBaseline='middle';
  ctx.fillText(yLabel, 1, 8);
  ctx.textAlign='right';
  for (let k=0;k<=4;k++) {
    const y=max*k/4;
    ctx.fillText(number(y),left-7,yy(y));
    ctx.beginPath(); ctx.moveTo(left,yy(y)); ctx.lineTo(right,yy(y)); ctx.strokeStyle='#e0e7df'; ctx.stroke();
  }
  const slot=(right-left)/groups.length, series=groups[0].length, width=Math.min(26,slot*0.72/series);
  groups.forEach((values,g) => {
    const x0=left+slot*(g+0.5)-width*series/2;
    values.forEach((v,s) => {
      ctx.fillStyle=(opts.colors||colors)[s];
      ctx.fillRect(x0+s*width+1,yy(v),width-2,bottom-yy(v));
    });
    ctx.fillStyle='#57675c'; ctx.textAlign='center';
    ctx.fillText(labels[g],left+slot*(g+0.5),bottom+10);
  });
  if (opts.xLabel) ctx.fillText(opts.xLabel,(left+right)/2,h-6);
}

// Subband mosaic of a two-dimensional wavelet decomposition. Each rectangle
// is scaled separately: approximations linearly, details symmetrically
// around mid-grey so that positive and negative edges remain visible.
export function mosaic(canvas, data, rects) {
  const {ctx,w,h} = surface(canvas);
  const n = data.length, side = Math.min(w,h), x0 = (w-side)/2;
  const img = document.createElement('canvas'); img.width = n; img.height = n;
  const inner = img.getContext('2d'), pixels = inner.createImageData(n, n);
  for (const rect of rects) {
    let lo = Infinity, hi = -Infinity;
    for (let r=rect.y; r<rect.y+rect.h; r++) for (let c=rect.x; c<rect.x+rect.w; c++) {
      lo = Math.min(lo, data[r][c]); hi = Math.max(hi, data[r][c]);
    }
    const peak = Math.max(Math.abs(lo), Math.abs(hi), 1e-12);
    for (let r=rect.y; r<rect.y+rect.h; r++) for (let c=rect.x; c<rect.x+rect.w; c++) {
      const v = data[r][c];
      const t = rect.approx ? (v-lo)/Math.max(hi-lo,1e-12) : 0.5 + 0.5*v/peak;
      const g = Math.round(255*Math.min(1,Math.max(0,t))), o = 4*(r*n+c);
      pixels.data[o]=g; pixels.data[o+1]=g; pixels.data[o+2]=g; pixels.data[o+3]=255;
    }
  }
  inner.putImageData(pixels,0,0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img,x0,0,side,side);
  const scale = side/n;
  ctx.font = mono; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  for (const rect of rects) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x0+rect.x*scale, rect.y*scale, rect.w*scale, rect.h*scale);
    if (rect.w*scale < 38) continue;
    const label = rect.name;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(23,44,39,.78)'; ctx.fillRect(x0+rect.x*scale+3, rect.y*scale+3, tw+6, 14);
    ctx.fillStyle = '#ffffff'; ctx.fillText(label, x0+rect.x*scale+6, rect.y*scale+5);
  }
}

// Rectangular coefficient matrix (rows = blocks, columns = position in block).
// Signed data are drawn around mid-grey, approximations linearly.
export function matrix(canvas, data, opts = {}) {
  const {ctx,w,h} = surface(canvas);
  const left=46, top=8, right=w-10, bottom=h-30;
  const rows = data.length, cols = data[0].length, flat = data.flat();
  const lo = Math.min(...flat), hi = Math.max(...flat), peak = Math.max(Math.abs(lo), Math.abs(hi), 1e-12);
  const img = document.createElement('canvas'); img.width = cols; img.height = rows;
  const inner = img.getContext('2d'), pixels = inner.createImageData(cols, rows);
  flat.forEach((v, i) => {
    const t = opts.signed ? 0.5 + 0.5*v/peak : (v-lo)/Math.max(hi-lo,1e-12);
    const g = Math.round(255*Math.min(1,Math.max(0,t)));
    pixels.data.set([g,g,g,255], 4*i);
  });
  inner.putImageData(pixels,0,0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img,left,top,right-left,bottom-top);
  ctx.strokeStyle = opts.color || '#7da68d'; ctx.lineWidth = 2; ctx.strokeRect(left,top,right-left,bottom-top);
  ctx.font=mono; ctx.fillStyle='#57675c'; ctx.textBaseline='middle';
  ctx.textAlign='right'; ctx.fillText('0',left-6,top+5); ctx.fillText(String(rows-1),left-6,bottom-5);
  ctx.textAlign='center'; ctx.fillText(opts.xLabel || '', (left+right)/2, h-8);
  ctx.textAlign='left'; ctx.fillText('0',left,bottom+9); ctx.textAlign='right'; ctx.fillText(String(cols-1),right,bottom+9);
  ctx.save(); ctx.translate(10,(top+bottom)/2); ctx.rotate(-Math.PI/2); ctx.textAlign='center'; ctx.fillText(opts.yLabel || '',0,0); ctx.restore();
}

const palette = [[33,30,69],[56,79,152],[25,140,155],[122,203,154],[250,231,154]];
export function heat(canvas, rows, lo, hi, reference, xLabel, yLabel, opts = {}) {
  const {ctx,left,right,top,bottom} = frame(canvas,opts.duration ?? 4,hi,lo,xLabel,yLabel,false,opts);
  const img=document.createElement('canvas'); img.width=(opts.sampleCount ?? rows[lo].length) / 2; img.height=hi-lo+1;
  const inner=img.getContext('2d'), pixels=inner.createImageData(img.width,img.height);
  for(let a=lo;a<=hi;a++) {
    // Average adjacent powers before rendering to avoid strobing fast carriers.
    for (let i=0; i<img.width; i++) {
      const sample = (opts.firstSample ?? 0) + 2*i;
      const v = (rows[a][sample] + rows[a][sample+1]) / 2;
      const db=10*Math.log10(Math.max(v/reference,1e-12));
      const t=Math.min(1,Math.max(0,1+db/36))*4, j=Math.min(3,Math.floor(t));
      const offset=4*((a-lo)*img.width+i);
      for(let c=0;c<3;c++) pixels.data[offset+c]=palette[j][c]+(palette[j+1][c]-palette[j][c])*(t-j);
      pixels.data[offset+3]=255;
    }
  }
  inner.putImageData(pixels,0,0);
  ctx.drawImage(img,left,top,right-left,bottom-top);
  if (opts.scale !== undefined) {
    const y = top + (opts.scale - lo + 0.5) / (hi-lo+1) * (bottom-top);
    ctx.strokeStyle = 'white'; ctx.setLineDash([4,4]);
    ctx.beginPath(); ctx.moveTo(left,y); ctx.lineTo(right,y); ctx.stroke();
    ctx.setLineDash([]);
  }
  return {left,right,top,bottom};
}

// Indexed sequences on integer positions 0..L-1, e.g. a window of samples or
// all coefficients of one level. opts.labels gives the tick text per position,
// opts.highlight the positions to mark, opts.stem draws stems instead of lines.
export function sequence(canvas, series, xLabel, yLabel, opts = {}) {
  const L = series[0].length, xEnd = Math.max(L - 1, 1);
  const labels = opts.labels || series[0].map((_, i) => String(i));
  const every = Math.max(1, Math.ceil(L / (canvas.getBoundingClientRect().width < 360 ? 6 : 12)));
  const xTicks = labels.map((t, i) => [i, t]).filter(([i]) => i % every === 0 || (opts.highlight || []).includes(i));
  // An all-zero sequence (e.g. a lost signal) keeps a readable ±1 scale.
  const peak = Math.max(...series.flatMap(s => s.map(Math.abs)));
  const max = (peak < 1e-9 ? 1 : peak) * 1.15;
  const {ctx,left,right,top,bottom,xx,yy} = frame(canvas, xEnd, -max, max, xLabel, yLabel, true, {xTicks});
  const slot = (right - left) / xEnd;
  for (const h of opts.highlight || []) {
    ctx.fillStyle = '#c0783930';
    ctx.fillRect(xx(h) - Math.max(3, slot * 0.45), top, 2 * Math.max(3, slot * 0.45), bottom - top);
  }
  if (opts.band) {
    const [from, to] = opts.band, half = slot / 2;
    ctx.fillStyle = '#5768aa22';
    ctx.fillRect(xx(from) - half, top, xx(to) - xx(from) + 2 * half, bottom - top);
  }
  const zero = yy(0);
  ctx.beginPath(); ctx.moveTo(left, zero); ctx.lineTo(right, zero); ctx.strokeStyle = '#9aa79f'; ctx.stroke();
  series.forEach((data, s) => {
    const color = (opts.colors || colors)[s], dx = opts.stem ? (s - (series.length - 1) / 2) * Math.min(4, slot / (series.length + 1)) : 0;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = opts.stem ? 1.6 : 1.5;
    if (!opts.stem) {
      ctx.beginPath();
      data.forEach((v, i) => i ? ctx.lineTo(xx(i), yy(v)) : ctx.moveTo(xx(i), yy(v)));
      ctx.stroke();
    }
    data.forEach((v, i) => {
      const x = xx(i) + dx, y = yy(v), marked = (opts.highlight || []).includes(i);
      if (opts.stem) { ctx.beginPath(); ctx.moveTo(x, zero); ctx.lineTo(x, y); ctx.stroke(); }
      if (opts.stem || marked) {
        ctx.beginPath(); ctx.arc(x, y, marked ? 3.6 : 2.4, 0, 2 * Math.PI); ctx.fill();
        if (marked) { ctx.lineWidth = 1.2; ctx.strokeStyle = '#172c27'; ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = opts.stem ? 1.6 : 1.5; }
      }
    });
  });
}

// Diverging colour for u in [-1, 1]: green positive, orange negative, white zero.
function diverge(u) {
  const t = Math.min(1, Math.abs(u)) ** 0.7, c = u >= 0 ? [25, 117, 88] : [192, 120, 57];
  return 'rgb(' + c.map(v => Math.round(255 + (v - 255) * t)).join(',') + ')';
}

// DWT time-scale tiling: the series on top, then one row of tiles per level.
// Tile k of a row with n values spans samples [k N/n, (k+1) N/n). The tile
// under opts.cursor is outlined in every row; opts.selected is the active row.
// The geometry is kept on the canvas for pointer hit-testing.
export function tiling(canvas, rows, opts) {
  const {ctx, w, h} = surface(canvas);
  const s = opts.series, N = s.length, left = 40, right = w - 10, top = 6, seriesH = 56, gap = 8;
  const rowH = (h - top - seriesH - gap - 22) / rows.length;
  const xs = i => left + i / N * (right - left);
  ctx.font = mono; ctx.textBaseline = 'middle'; ctx.fillStyle = '#57675c'; ctx.textAlign = 'left';
  const lo = Math.min(...s), hi = Math.max(...s), span = hi - lo || 1;
  ctx.fillText('x', 4, top + seriesH / 2);
  ctx.beginPath();
  s.forEach((v, i) => { const y = top + seriesH - (v - lo) / span * seriesH; i ? ctx.lineTo(xs(i + 0.5), y) : ctx.moveTo(xs(i + 0.5), y); });
  ctx.strokeStyle = '#41534a'; ctx.lineWidth = 1; ctx.stroke();
  const rowTop = top + seriesH + gap;
  rows.forEach((row, r) => {
    const y0 = rowTop + r * rowH, n = row.values.length, tw = (right - left) / n;
    const m = Math.max(...row.values.map(Math.abs), 1e-12);
    row.values.forEach((v, k) => { ctx.fillStyle = diverge(v / m); ctx.fillRect(left + k * tw, y0, tw + 0.35, rowH - 2); });
    ctx.fillStyle = r === opts.selected ? '#172c27' : '#57675c';
    ctx.font = (r === opts.selected ? 'bold ' : '') + mono; ctx.fillText(row.label, 4, y0 + rowH / 2);
    const kc = Math.floor(opts.cursor / (N / n));
    ctx.lineWidth = r === opts.selected ? 2.2 : 1; ctx.strokeStyle = r === opts.selected ? '#172c27' : '#172c2790';
    ctx.strokeRect(left + kc * tw, y0 - 0.5, Math.max(tw, 2), rowH - 1);
  });
  ctx.font = mono;
  const cx = xs(opts.cursor + 0.5), bottom = rowTop + rows.length * rowH;
  ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, bottom); ctx.strokeStyle = '#b8552e'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#57675c'; ctx.textAlign = 'center';
  for (let q = 0; q <= 4; q++) { ctx.textAlign = q === 0 ? 'left' : q === 4 ? 'right' : 'center'; ctx.fillText(String(Math.round(q * N / 4)), xs(q * N / 4), bottom + 11); }
  canvas._geo = {left, right, rowTop, rowH, rows: rows.length, N};
}
