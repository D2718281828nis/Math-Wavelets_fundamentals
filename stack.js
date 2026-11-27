import {discreteBands, rate, scaleHz, size} from './dsp.js';
import {colors, heat, lines} from './charts.js';

const cwtChoices = {
  morl: ['Morlet', 'Морле'],
  mexh: ['Mexican hat', 'Мексиканская шляпа'],
  gaus1: ['Gaussian derivative (gaus1)', 'Производная гауссианы (gaus1)']
};
const dwtChoices = {
  haar: ['Haar', 'Хаар'],
  db4: ['Daubechies 4 (db4)', 'Добеши 4 (db4)'],
  sym4: ['Symlet 4 (sym4)', 'Симлет 4 (sym4)']
};

const stackState = {length: size, first: 0, cursor: 256, scale: 12, level: 3, allChannels: false, cwt: 'morl', dwt: 'haar'};

export function stackPanel(tr, recorded) {
  const field = (text, control) => '<label class="control">' + text + ' ' + control + '</label>';
  const range = (id, min, max, value) =>
    '<input type="range" id="stack-' + id + '" min="' + min + '" max="' + max + '" value="' + value + '">';
  function motherSelect(key, choices) {
    const options = Object.entries(choices).map(([value, label]) =>
      '<option value="' + value + '"' + (stackState[key] === value ? ' selected' : '') + '>' +
      tr(...label) + '</option>');
    return '<select id="stack-' + key + '">' + options.join('') + '</select>';
  }
  const durations = [1, 2, 4].map(seconds =>
    '<option value="' + seconds * rate + '"' + (seconds * rate === stackState.length ? ' selected' : '') + '>' +
    seconds + ' ' + tr('s', 'с') + '</option>').join('');
  return '<section class="card panel stack-panel" id="stack-panel">' +
    '<div class="cardhead"><h2>' + tr('Time-aligned signals', 'Сигналы на общей оси времени') + '</h2></div>' +
    '<p class="desc">' + tr('Move across a plot, tap it, or use the cursor slider to inspect one sample in every row.',
      'Перемещайте указатель, коснитесь графика или используйте ползунок курсора, чтобы посмотреть один отсчёт во всех рядах.') + '</p>' +
    '<div class="controls stack-settings">' +
    field(tr('Window', 'Окно'), '<select id="stack-window">' + durations + '</select>') +
    field(tr('CWT mother wavelet', 'Материнский вейвлет CWT'), motherSelect('cwt', cwtChoices)) +
    field(tr('CWT scale', 'Масштаб CWT'), range('scale', 2, 48, stackState.scale) + '<output id="stack-scale-value"></output>') +
    field(tr('DWT mother wavelet', 'Материнский вейвлет DWT'), motherSelect('dwt', dwtChoices)) +
    field(tr('DWT level', 'Уровень DWT'), range('level', 1, 6, stackState.level) + '<output id="stack-level-value"></output>') +
    (recorded ? field(tr('Show all EEG channels', 'Все каналы ЭЭГ'), '<input type="checkbox" id="stack-all"' + (stackState.allChannels ? ' checked' : '') + '>') : '') +
    '</div><div class="stack-time-controls">' +
    '<label class="control" id="stack-pan-control">' + tr('Window start','Начало окна') + range('pan', 0, size - stackState.length, stackState.first) + '<output id="stack-start-value"></output></label>' +
    field(tr('Time cursor', 'Курсор времени'), range('cursor', 0, size - 1, stackState.cursor) + '<output id="stack-time"></output>') +
    '</div><div id="stack-plots"></div><p class="caption">' +
    tr('The dashed line marks the scale used for the CWT power trace. Color is relative to the maximum CWT power for the current signal and mother wavelet. DWT detail and approximation are reconstructed on the sample grid with periodic boundaries.',
       'Пунктир отмечает масштаб выбранной кривой мощности CWT. Цвет показывает мощность относительно максимума CWT для выбранных сигнала и вейвлета. Деталь и аппроксимация DWT восстановлены на сетке отсчётов с периодическими граничными условиями.') + '</p></section>';
}

export function drawStack(panel, x, getPower, eeg, channel, tr) {
  const get = name => panel.querySelector('#stack-' + name);
  const offset = eeg?.start ?? 0;
  const seconds = tr('s', 'с');
  const stamp = i => ((offset + i / rate).toFixed(3) + ' ' + seconds).replace('.', tr('.', ','));
  const format = value => Number(value.toPrecision(4)).toLocaleString(tr('en-US','ru-RU'), {maximumSignificantDigits:4});
  const plots = get('plots');
  const cursor = get('cursor');
  let readings = [];

  function moveCursor(index) {
    const {first, length} = stackState;
    stackState.cursor = Math.max(first, Math.min(first + length - 1, Math.round(index)));
    const i = stackState.cursor;
    plots.style.setProperty('--cursor', (100 * (i-first)/length) + '%');
    cursor.value = i;
    cursor.setAttribute('aria-valuetext', stamp(i));
    get('time').textContent = stamp(i);
    for (const {output, data} of readings) output.textContent = format(data[i]);
  }

  function replot() {
    const {first, length, scale, level, cwt, dwt} = stackState;
    const {rows: powerRows, reference: powerReference} = getPower(cwt);
    const {coarse, detail} = discreteBands(x, level, dwt);
    const discreteName = tr(...dwtChoices[dwt]);
    const startTime = offset + first / rate;
    const duration = length / rate;
    const units = tr('a.u.','усл. ед.');
    const frequencyUnit = tr('Hz','Гц');
    const bounds = j => (rate / 2 ** (j + 1)) + '–' + (rate / 2 ** j) + ' ' + frequencyUnit;
    const timeLabel = eeg ? tr('Recording time (s)', 'Время записи (с)') : tr('Time (s)', 'Время (с)');
    const tracks = [{title: eeg ? channel : tr('Input waveform','Исходный сигнал'), data: x, unit: units}];
    if (eeg && stackState.allChannels) {
      for (const [name, samples] of Object.entries(eeg.channels)) {
        if (name !== channel) tracks.push({title:name, data:samples, unit:units, color:'#718a7d'});
      }
    }
    const cwtLabel = tr('Scalogram','Скейлограмма') + ' · ' + tr(...cwtChoices[cwt]);
    tracks.push(
      {title:cwtLabel, heatmap:true, unit:tr('Scale','Масштаб')},
      {title:tr('CWT power at scale ','Мощность CWT на масштабе ') + scale, data:powerRows[scale],
        unit:tr('Power (a.u.²)','Мощность (усл. ед.²)'), positive:true, color:'#38569b',
        note:'≈ ' + format(scaleHz(scale, cwt)) + ' ' + frequencyUnit},
      {title:tr('Detail','Деталь') + ' · D' + level + ' · ' + discreteName, data:detail, unit:units, stepped:dwt === 'haar', color:'#ad622e',
        note:tr('Nominal band ','Номинальная полоса ') + bounds(level)},
      {title:tr('Approximation','Аппроксимация') + ' · A' + level + ' · ' + discreteName, data:coarse, unit:units, stepped:dwt === 'haar',
        note:tr('Nominal band ','Номинальная полоса ') + '0–' + rate / 2**(level+1) + ' ' + frequencyUnit});
    const rows = tracks.map((track, n) => {
      const row = document.createElement('section');
      row.className = 'stack-row' + (track.heatmap ? ' stack-heat' : '');
      const label = track.title + (eeg && n === 0 ? ' · ' + tr('analyzed channel','анализируемый канал') : '');
      row.innerHTML = '<header><h3>' + label + '</h3>' +
        (track.note ? '<small>' + track.note + '</small>' : '') +
        (track.heatmap ? '<small class="stack-key">−36 <i class="barlegend"></i> 0 ' + tr('dB','дБ') + '</small>' : '<span class="stack-reading"></span>') +
        '</header><div class="stack-chart"><canvas class="chart" role="img"></canvas>' +
        '<div class="stack-area" aria-hidden="true"><i></i></div></div>';
      row.querySelector('canvas').setAttribute('aria-label', label);
      return row;
    });
    // Mount every row before measuring. The shared axis and scrollbar determine
    // the final canvas dimensions for the full stack.
    plots.replaceChildren(...rows);
    readings = [];
    tracks.forEach((track, n) => {
      const row = rows[n];
      const canvas = row.querySelector('canvas');
      const opts = {startTime, hideTime:n < tracks.length-1};
      const geometry = track.heatmap
        ? heat(canvas, powerRows, 2, 48, powerReference, timeLabel, track.unit,
          {...opts, duration, firstSample:first, sampleCount:length, scale})
        : lines(canvas, [track.data.slice(first, first+length)], duration, timeLabel, track.unit,
          {...opts, colors:[track.color || colors[0]], positive:track.positive, stepped:track.stepped});
      const area = row.querySelector('.stack-area');
      Object.assign(area.style, {left:geometry.left+'px', width:(geometry.right-geometry.left)+'px',
        top:geometry.top+'px', height:(geometry.bottom-geometry.top)+'px'});
      if (track.data) readings.push({output:row.querySelector('.stack-reading'), data:track.data});
    });
    cursor.min = first;
    cursor.max = first + length - 1;
    get('pan-control').hidden = length === size;
    get('pan').max = size - length;
    get('pan').value = first;
    get('pan').setAttribute('aria-valuetext',stamp(first));
    get('start-value').textContent = stamp(first);
    get('scale-value').textContent = scale;
    get('level-value').textContent = level;
    moveCursor(stackState.cursor);
  }

  function point(event) {
    const area = event.target.closest('.stack-area');
    if (!area) return;
    const rect = area.getBoundingClientRect();
    moveCursor(stackState.first + (event.clientX-rect.left)/rect.width * stackState.length);
  }

  plots.onpointermove = event => { if (event.pointerType !== 'touch' || event.buttons) point(event); };
  plots.onpointerdown = point;
  cursor.oninput = () => moveCursor(Number(cursor.value));
  get('window').onchange = event => {
    stackState.length = Number(event.target.value);
    stackState.first = Math.max(0, Math.min(size-stackState.length, stackState.cursor - stackState.length/2));
    replot();
  };
  get('pan').oninput = event => {
    const first = Number(event.target.value);
    stackState.cursor += first - stackState.first;
    stackState.first = first;
    replot();
  };
  for (const key of ['cwt', 'dwt']) {
    get(key).onchange = event => { stackState[key] = event.target.value; replot(); };
  }
  for (const key of ['scale', 'level']) {
    get(key).oninput = event => { stackState[key] = Number(event.target.value); replot(); };
  }
  if (eeg) get('all').onchange = event => { stackState.allChannels = event.target.checked; replot(); };
  replot();
}
