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
  const nx = w < 360 ? 4 : 8;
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
  const max = Math.max(...data.map(Math.abs), 1e-8) * 1.12;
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
