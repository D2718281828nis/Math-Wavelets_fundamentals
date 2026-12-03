import {rate, size, signal, spectrum, dft, dftExample, inverseDFT, fuzzySignal, bankSignal, filterTerms, coefficientContributions, dwtSynthesize, fuzzyAnalysis, filterBank, bankResponse, waveletBank, fuzzyImage, filterBank2D, fuzzyTimeSeries, seriesFig5, fig5Tree, fuzzyMRA, modwtMRA, varianceBreakTest, haar, cwtPower, scaleHz, hilbert, butterBandpass, Detrending, fastICA, rms} from './dsp.js';
import {stackPanel, drawStack} from './stack.js';
import {lines, stems, sequence, tiling, heat, bars, mosaic, matrix, colors, waveArt} from './charts.js';
import {theoryPage} from './theory.js';
import {setupClinic} from './clinic.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
let lang = params.get('lang') === 'ru' ? 'ru' : 'en';
const tr = (en,ru) => lang === 'ru' ? ru : en;
const hz = () => tr('Hz','Гц'), sec = () => tr('s','с');
const time = () => tr('Time (s)','Время (с)'), amp = () => tr('Amplitude (a.u.)','Амплитуда (усл. ед.)');
const state = {source:'tone',freq:8,channel:'Fp1-G2',level:3,min:3,max:48,low:5,high:15,order:3,
  mode:'envelope', depth:0.5, drift:0.7, mix:0.55,icaSource:'model',
  dftExample:'tones',dftFreq1:8,dftFreq2:24,dftN:512,dftWindow:'rectangular',
  fuzzyBasis:'triangular',fuzzyNodes:32,fuzzyNoise:0.1,
  fuzzyMode:'ftransform',fuzzyWavelet:'haar',fuzzyStages:2,fuzzySeries:'break',fuzzyLevels:4,
  fuzzyFlow:'seasonal',fuzzyBlock:'32',fuzzyStep:4,fuzzyNode:'x21',
  bankSignal:'noisy',bankCompare:'legall',bankK:5,bankView:'fuzzy',
  exSamples:[3,5,4,2,6,4,7,9],exSel:{j:1,k:2,part:'d'},exLevels:3,
  dwtSeries:'seasonal',dwtWavelet:'haar',dwtLevels:5,dwtRow:1,dwtT:101};
// Worked-example presets of the DWT page (8 samples, 3 Haar levels).
const exPresets={pairs:[3,5,4,2,6,4,7,9],ramp:[0,1,2,3,4,5,6,7],stepIn:[1,1,1,7,7,7,7,7],stepBetween:[1,1,1,1,7,7,7,7]};
const paths = {
  stack:'M3 5h5l2-3 3 6 2-3h6 M3 12h18 M3 19h4l2-3 3 5 3-4 2 2h4',
  explore:'M2 12h3l2-7 4 14 3-12 3 7 2-2h3', scales:'M3 8l9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  ica:'M3 5h3c5 0 6 14 11 14h4m-4-3 3 3-3 3 M3 19h3c5 0 6-14 11-14h4m-4-3 3 3-3 3',
  filter:'M3 18h4l3-12h4l3 12h4', hilbert:'M2 13q5-13 10 0t10 0 M2 8q10-10 20 0',
  detrend:'M3 18l6-8 4 4 8-10 M3 21h18', theory:'M3 4q5-1 9 2 4-3 9-2v14q-5-1-9 2-4-3-9-2z M12 6v14',
  spectrum:'M3 19v-3m4 3v-7m4 7V4m4 15V9m4 10v-5', file:'M5 3h10l4 4v14H5z M14 3v6h5 M8 13h7 M8 16h5',
  wave:'M2 13h3l2-3 2 5 3-12 3 18 2-10 2 2h3',
  dwt:'M3 4h18 M3 10h8m2 0h8 M3 16h4m2 0h4m2 0h4m2 0h4 M3 21h18'
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[name]||paths.wave)+'"/></svg>';
const pages = ['explore','dft','stack','dwt','scales','fuzzy','ica','filter','hilbert','detrend','theory'];
function page() {const name=location.hash.slice(1);return pages.includes(name)?name:'explore';}
function names() {return {
  stack:tr('Synchronized plots','Синхронные графики'),
  explore:tr('Transform explorer','Обзор преобразований'), scales:tr('Wavelet scales','Масштабы вейвлета'),
  dft:tr('Discrete Fourier transform','Дискретное преобразование Фурье'),
  fuzzy:tr('Fuzzy wavelets','Нечёткие вейвлеты'),
  dwt:tr('DWT on time series','DWT для временных рядов'),
  ica:tr('Independent components','Независимые компоненты'),filter:tr('Band-pass filter','Полосовой фильтр'),
  hilbert:tr('Hilbert envelope','Огибающая Гильберта'),detrend:tr('Detrending','Удаление тренда'),theory:tr('Theory and sources','Теория и источники'),
  ...clinic.names()
};}
function subtitles() {return {
  stack:tr('Follow a signal through the scalogram and discrete wavelet decomposition on one time axis.', 'Проследите сигнал на скейлограмме и в дискретном вейвлет-разложении на общей оси времени.'),
  explore:tr('Explore one signal in time, frequency and wavelet space.','Исследуйте один сигнал во времени, по частотам и по масштабам.'),
  dft:tr('Compare coherent tones, spectral leakage and a rectangular pulse; inspect amplitude, phase and complex coefficients.', 'Сравните когерентные гармоники, спектральную утечку и прямоугольный импульс; изучите амплитуду, фазу и комплексные коэффициенты.'),
  dwt:tr('Follow pairs of samples through the Haar pyramid, then see where every DWT coefficient of a real time series sits in time and scale.','Проследите пары отсчётов в пирамиде Хаара, а затем посмотрите, где во времени и по масштабу находится каждый коэффициент DWT реального временного ряда.'),
  fuzzy:tr('Build a fuzzy partition, run the Beg–Aamir fuzzy wavelet filter bank in one and two dimensions, decompose a time series, and compare every step with an ordinary wavelet.', 'Постройте нечёткое разбиение, примените банк нечётких вейвлет-фильтров Бега–Аамира в одном и двух измерениях, разложите временной ряд и сравните каждый шаг с обычным вейвлетом.'),
  scales:tr('Change the scale interval and follow the same event across both scalograms.','Меняйте диапазон масштабов и сравнивайте одно событие на двух скейлограммах.'),
  ica:tr('Separate two observed channels into statistically independent components.','Разложите два наблюдаемых канала на статистически независимые компоненты.'),
  filter:tr('Isolate a frequency band with the causal Butterworth filter from the notebook.','Выделите частотную полосу причинным фильтром Баттерворта из ноутбука.'),
  hilbert:tr('Build the analytic signal and trace its instantaneous amplitude.','Постройте аналитический сигнал и проследите за изменением его мгновенной амплитуды.'),
  detrend:tr('Fit a straight line to a drifting signal and inspect the residual.','Подберите прямую к сигналу с дрейфом и исследуйте остаток.'),
  theory:tr('Definitions, formulas, implementation limits and primary literature for every experiment.','Определения, формулы, ограничения реализации и первоисточники для каждого эксперимента.'),
  ...clinic.subtitles()
};}
let sourceChosen=false;
let eeg, eegError=false, cachedKey='', cachedPower, cachedPeak;
const unit = k => ({freq:hz(),dftFreq1:hz(),dftFreq2:hz(),low:hz(),high:hz(),mix:'',min:'',max:'',level:'',order:'',drift:'',depth:'',fuzzyNodes:'',fuzzyNoise:'',fuzzyStages:'',fuzzyLevels:'',fuzzyStep:'',bankK:'',exLevels:'',dwtLevels:'',dwtRow:'',dwtT:''})[k] ?? '';
function slider(key,label,min,max,step=1) {
  return '<label class="control">'+label+' <input type="range" data-value="'+key+'" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'"><output data-output="'+key+'">'+state[key]+' '+unit(key)+'</output></label>';
}
function buttons(key,options) {
  return '<div class="segments">'+options.map(([v,label,disabled])=>'<button type="button" data-key="'+key+'" data-option="'+v+'" aria-pressed="'+(state[key]===v)+'" '+(disabled?'disabled':'')+'>'+label+'</button>').join('')+'</div>';
}
function source() {
  const opts=[['tone',tr('Two-tone burst','Две гармоники')],['chirp',tr('Chirp','Чирп')],['eeg',tr('Recorded EEG','Запись ЭЭГ'),!eeg]];
  const chan=tr('EEG channel','Канал ЭЭГ');
  let picker=state.source==='eeg'?'<label class="control">'+chan+' <select id="channel">'+Object.keys(eeg.channels).map(key=>'<option '+(state.channel===key?'selected':'')+'>'+key+'</option>').join('')+'</select></label>':slider('freq',state.source==='chirp'?tr('Start frequency','Начальная частота'):tr('Base frequency','Основная частота'),2,24);
  return '<section class="card source"><h2>'+tr('Signal source','Источник сигнала')+'</h2>'+buttons('source',opts)+'<span class="metrics">128 '+hz()+' · 512 '+tr('samples','отсчётов')+' · 4 '+sec()+'</span><div class="controls">'+picker+(state.source==='eeg'?'<span class="metrics">EEG_example.edf · 20–24 '+sec()+'</span>':'')+'</div></section>';
}
function card(id,title,desc,opts={}) {
  return '<section class="card '+(opts.grid?'':'panel')+'"><div class="cardhead">'+icon(opts.icon||'wave')+'<h2>'+title+'</h2>'+(opts.tag?'<span class="meta">'+opts.tag+'</span>':'')+'</div><p class="desc">'+desc+'</p>'+(opts.controls?'<div class="controls">'+opts.controls+'</div>':'')+'<canvas role="img" aria-label="'+title+'" id="'+id+'" class="chart '+(opts.height||'')+'"></canvas>'+(opts.foot||'')+'</section>';
}
const instruction = msg => '<div class="exercise"><strong>'+tr('Try it.','Попробуйте.')+'</strong> '+msg+'</div>';
const readout = id => '<p class="readout" id="'+id+'"></p>';
function legend(labels) {
  return '<div class="legend">'+labels.map((x,i)=>'<span><i class="swatch" style="background:'+colors[i]+'"></i>'+x+'</span>').join('')+'</div>';
}
function heatLegend() {return '<div class="legend">'+tr('Relative power','Относительная мощность')+' <span>−36 <i class="barlegend"></i> 0 '+tr('dB','дБ')+'</span></div>';}
function overview() {
  return source()+card('input',tr('Input waveform','Исходный сигнал'),tr('Amplitude over the four-second analysis window.','Амплитуда сигнала в четырёхсекундном окне.'),{tag:tr('TIME DOMAIN','ВРЕМЯ'),height:'compact',foot:'<a class="stack-link" href="#stack">'+icon('stack')+tr('Open synchronized plots','Открыть синхронные графики')+' →</a>'})+
    '<div class="grid">'+card('cwt',tr('Continuous wavelet transform','Непрерывное вейвлет-преобразование'),tr('Morlet power across time and scale. Brighter regions carry more energy.','Мощность вейвлета Морле по времени и масштабу. Светлые области соответствуют большей энергии.'),{grid:true,tag:'CWT',icon:'scales',foot:heatLegend()})+
    card('fft',tr('Fourier spectrum','Спектр Фурье'),tr('Single-sided amplitude spectrum of the entire window.','Односторонний амплитудный спектр всего окна.'),{grid:true,tag:'FFT',icon:'spectrum',foot:readout('peak')})+'</div>'+
    card('dwt',tr('Discrete wavelet transform','Дискретное вейвлет-преобразование'),tr('Inspect Haar detail coefficients at one level. Each point summarizes a non-overlapping block of samples.','Изучите коэффициенты детализации Хаара на одном уровне. Каждый отсчёт соответствует отдельному блоку сигнала.'),{tag:'DWT',icon:'scales',controls:slider('level',tr('Detail level','Уровень детализации'),1,6),foot:readout('band')})+
    instruction(tr('Find the 32 Hz burst in the spectrum, then use the scalogram to locate it in time.','Найдите всплеск 32 Гц в спектре, затем определите его время по скейлограмме.'));
}
function scaleView() {
  return source()+card('fixed',tr('Reference scalogram','Опорная скейлограмма'),tr('The full range stays fixed at scales 2–96. Both figures share one power reference.','Полный диапазон зафиксирован на масштабах 2–96. Обе карты используют одну шкалу мощности.'),{icon:'scales',foot:heatLegend()})+
    card('zoom',tr('Selected scale interval','Выбранный диапазон масштабов'),tr('Small scales emphasize rapid changes. Large scales follow slower oscillations.','Малые масштабы выделяют быстрые изменения, большие — медленные колебания.'),{icon:'scales',controls:slider('min',tr('Minimum scale','Мин. масштаб'),2,state.max-1)+slider('max',tr('Maximum scale','Макс. масштаб'),state.min+1,96),foot:readout('range')})+
    instruction(tr('On the two-tone signal, raise the minimum scale above 5. Which burst disappears from the selected figure?','Для двух гармоник поднимите нижнюю границу выше 5. Какой всплеск пропадает на выбранной карте?'));
}
function filterView() {
  return source()+card('filtered',tr('Input and filtered signal','Вход и выход фильтра'),tr('Set the two cutoff frequencies and prototype order. The band-pass filter has twice that order.','Задайте две частоты среза и порядок прототипа. Порядок полосового фильтра вдвое выше.'),{tag:'Butterworth',icon:'filter',controls:slider('low',tr('Low cutoff','Нижний срез'),1,state.high-1)+slider('high',tr('High cutoff','Верхний срез'),state.low+1,63)+slider('order',tr('Order','Порядок'),1,4),foot:legend([tr('Input','Вход'),tr('Filtered','Выход')])})+
    card('filteredFFT',tr('Spectrum before and after filtering','Спектр до и после фильтрации'),tr('Compare the retained band and the attenuation outside it.','Сравните сохранённую полосу и ослабление за её пределами.'),{icon:'spectrum',foot:readout('retained')})+
    instruction(tr('Choose 25–38 Hz on the two-tone signal to isolate the short burst. Observe the startup transient and phase delay.','Выберите 25–38 Гц для двух гармоник, чтобы выделить короткий всплеск. Проследите переходный процесс и фазовую задержку.'));
}
function hilbertView() {
  return source()+card('analytic',tr('Analytic signal','Аналитический сигнал'),tr('Apply a 1 Hz amplitude modulation, then inspect the analytic magnitude or the quadrature component.','Задайте амплитудную модуляцию частотой 1 Гц и изучите модуль аналитического сигнала или его квадратурную составляющую.'),{icon:'hilbert',tag:'my_func_hilbert',height:'tall',controls:slider('depth',tr('Modulation depth','Глубина модуляции'),0,1,.05)+buttons('mode',[['envelope',tr('Envelope','Огибающая')],['quadrature',tr('Quadrature','Квадратура')]]),foot:legend([tr('Modulated input','Вход с модуляцией'),state.mode==='envelope'?tr('Envelope','Огибающая'):tr('Quadrature','Квадратура')])+readout('analyticStats')})+
    instruction(tr('Set depth to zero to examine the original waveform. Increase it to see the envelope track the amplitude modulation.','При нулевой глубине исследуйте исходный сигнал. Увеличьте глубину и проследите, как огибающая повторяет модуляцию.'));
}
function detrendView() {
  return source()+card('trend',tr('Linear trend fit','Оценка линейного тренда'),tr('Add drift in amplitude units per second. Least squares estimates the slope and intercept of the resulting signal.','Добавьте дрейф в единицах амплитуды в секунду. Метод наименьших квадратов оценивает наклон и свободный член.'),{icon:'detrend',tag:'Detrending',controls:slider('drift',tr('Added slope','Добавленный наклон'),-5,5,.1),foot:legend([tr('Input with drift','Вход с дрейфом'),tr('Fitted line','Оценка тренда')])})+
    card('residual',tr('Detrended residual','Сигнал без тренда'),tr('Subtract the fitted line from every sample.','Из каждого отсчёта вычитается значение подобранной прямой.'),{foot:readout('slope')})+instruction(tr('Change the sign of the drift. The fitted slope changes while the residual stays the same.','Измените знак дрейфа. Наклон прямой изменится, а остаток сохранится.'));
}
function icaView() {
  const model=state.icaSource==='model';
  return '<section class="card source"><h2>'+tr('Channel pair','Пара каналов')+'</h2>'+buttons('icaSource',[['model',tr('Known sources','Известные источники')],['eeg',tr('Recorded EEG','Запись ЭЭГ'),!eeg]])+'<span class="metrics">128 '+hz()+' · 4 '+sec()+'</span></section>'+
    card('mixed',model?tr('Observed mixtures','Наблюдаемые смеси'):tr('Observed EEG channels','Наблюдаемые каналы ЭЭГ'),model?tr('Mix a sinusoid and a pulse train into two sensors with different gains.','Смешайте синусоиду и последовательность импульсов в двух датчиках с разными коэффициентами.'):tr('Fp1-G2 and O1-G2 from the same four seconds of the EDF recording.','Fp1-G2 и O1-G2 за одни и те же четыре секунды записи EDF.'),{controls:model?slider('mix',tr('Mixing gain','Коэффициент смешивания'),0,1.5,.05):'',foot:legend(model?[tr('Sensor 1','Датчик 1'),tr('Sensor 2','Датчик 2')]:['Fp1-G2','O1-G2'])})+
    card('components',tr('Estimated components','Оценки компонент'),tr('FastICA whitens the channels and finds a rotation using a tanh nonlinearity. Components have unit variance.','FastICA отбеливает каналы и подбирает поворот с нелинейностью tanh. Дисперсия каждой компоненты равна единице.'),{icon:'ica',tag:'FastICA',foot:legend(['IC 1','IC 2'])+readout('fit')})+
    (model?card('originals',tr('Known source waveforms','Исходные сигналы'),tr('Compare the estimated components with the two signals before mixing. ICA may reverse sign or exchange their order.','Сравните оценки с двумя сигналами до смешивания. ICA может менять знак и порядок компонент.'),{foot:legend([tr('Sinusoid','Синусоида'),tr('Pulse train','Импульсы')])}):'')+
    instruction(model?tr('Increase the mixing gain and compare source recovery with the changing sensor traces.','Увеличьте коэффициент смешивания и сравните восстановление источников при изменении сигналов датчиков.'):tr('Interpret the estimated EEG components as statistical patterns. Their physiological origins are unknown.','Интерпретируйте оценки для ЭЭГ как статистические компоненты. Их физиологические источники неизвестны.'));
}
function dftView() {
  const tones=state.dftExample==='tones';
  const settings=buttons('dftN',[[64,'64'],[128,'128'],[256,'256'],[512,'512']])+
    buttons('dftWindow',[['rectangular',tr('Rectangular window','Прямоугольное окно')],['hann',tr('Hann window','Окно Ханна')]])+
    (tones?slider('dftFreq1',tr('First frequency','Первая частота'),1,32)+slider('dftFreq2',tr('Second frequency','Вторая частота'),2,60):'');
  const examples=[['tones',tr('Two sinusoids','Две синусоиды')],['leakage',tr('Spectral leakage','Спектральная утечка')],['pulse',tr('Rectangular pulse','Прямоугольный импульс')]];
  return '<section class="card source"><h2>'+tr('Example','Пример')+'</h2>'+buttons('dftExample',examples)+'<span class="metrics">'+state.dftN+' '+tr('samples','отсчётов')+' · '+rate+' '+hz()+'</span><div class="controls">'+settings+'</div></section>'+
    '<div class="grid">'+card('dft-input',tr('Sampled signal','Дискретный сигнал'),tr('The Hann-windowed sequence is shown alongside the input when selected.','При выборе окна Ханна рядом показана взвешенная последовательность.'),{grid:true,tag:'N = '+state.dftN,foot:legend(state.dftWindow==='hann'?[tr('Input','Вход'),tr('Windowed','С окном')]:[tr('Input','Вход')])})+
    card('dft-amplitude',tr('One-sided amplitude spectrum','Односторонний амплитудный спектр'),tr('Each stem is one DFT bin. Interior amplitudes are doubled and corrected for the window’s coherent gain.','Каждая линия — один бин DFT. Внутренние амплитуды удвоены и скорректированы на когерентное усиление окна.'),{grid:true,icon:'spectrum',tag:'DFT / FFT',foot:readout('dftPeak')})+'</div>'+
    '<div class="grid">'+card('dft-phase',tr('Phase spectrum','Фазовый спектр'),tr('Argument of each positive-frequency coefficient; negligible bins are set to zero for readability.','Аргумент коэффициентов положительных частот; для читаемости пренебрежимо малые бины обнулены.'),{grid:true,icon:'spectrum'})+
    card('dft-complex',tr('Real and imaginary parts','Вещественная и мнимая части'),tr('The complex coefficients retain phase information that an amplitude-only plot discards.','Комплексные коэффициенты сохраняют фазу, которую теряет график одной амплитуды.'),{grid:true,foot:legend(['Re X[k]','Im X[k]'])})+'</div>'+
    '<div class="exercise"><strong>'+tr('Numerical check.','Численная проверка.')+'</strong> <span id="dftStats"></span></div>'+
    instruction(tr('Select spectral leakage, then switch between rectangular and Hann windows. Compare sidelobes with the width of the main peak.','Выберите спектральную утечку и переключайте прямоугольное окно и окно Ханна. Сравните боковые лепестки и ширину главного пика.'));
}
// Fixed colours per method so that fuzzy and ordinary results read the same in every chart.
const FZ=colors[0], OW=colors[1], REF=colors[2], INK='#9aa79f';
const swatches = items => '<div class="legend">'+items.map(([x,c])=>'<span><i class="swatch" style="background:'+c+'"></i>'+x+'</span>').join('')+'</div>';
const waveletNames = () => ({haar:'Haar', db2:'Daubechies D4', db4:'Daubechies db4'});
// The 1-D bank tab can also compare with the biorthogonal 5/3 pair.
const bankNames = () => ({...waveletNames(), legall:'CDF/LeGall 5/3'});
const group = (label, html) => '<span class="control">'+label+' '+html+'</span>';
const bankSignals = () => [['sine',tr('Smooth sine','Гладкая синусоида')],['step',tr('Step','Ступенька')],['noisy',tr('Signal with noise','Сигнал с шумом')],
  ['alternating','0, 1, 0, −1, …'],['shifted',tr('Shifted: 1, 0, −1, 0, …','Сдвиг: 1, 0, −1, 0, …')]];
const sub = name => name[0]+'<sub>'+name.slice(1)+'</sub>';
// Block diagram of Beg–Aamir Fig. 5: two-stage separable analysis.
function figure5(interactive=false) {
  const leaf = name => ['x1','x2','x11','x111','x112'].includes(name)?'':'leaf';
  const label = (x,y,name,cls='') => '<g class="fnode" data-node="'+name+'" data-step="'+fig5Tree[name].step+'"'+(interactive?' tabindex="0" role="button" aria-label="'+name+'"':'')+'>'+
    '<rect class="hit" x="'+(x-4)+'" y="'+(y-10)+'" width="'+(14+5.6*(name.length-1))+'" height="20" rx="4"/>'+
    '<text x="'+x+'" y="'+(y+4)+'" class="'+cls+'">'+name[0]+'<tspan dy="3" font-size="9">'+name.slice(1)+'</tspan></text></g>';
  const box = (x,y,high) => '<rect x="'+x+'" y="'+(y-11)+'" width="58" height="22" rx="3"/><text x="'+(x+29)+'" y="'+(y+4)+'" text-anchor="middle">*Ã'+(high?'f':'')+' ↓2</text>';
  const split = (fx,fy,bx,lo,hi,ox,names) => {
    const jx=bx-14;
    return '<g class="fsplit" data-step="'+fig5Tree[names[0]].step+'"><path d="M'+fx+' '+fy+'H'+jx+'M'+jx+' '+lo+'V'+hi+'M'+jx+' '+lo+'H'+bx+'M'+jx+' '+hi+'H'+bx+'M'+(bx+58)+' '+lo+'H'+(ox-4)+'M'+(bx+58)+' '+hi+'H'+(ox-4)+'"/>'+
      box(bx,lo,false)+box(bx,hi,true)+label(ox,lo,names[0],leaf(names[0]))+label(ox,hi,names[1],leaf(names[1]))+'</g>';
  };
  return '<svg class="figure5'+(interactive?' interactive':'')+'" viewBox="0 0 660 262" role="'+(interactive?'group':'img')+'" aria-label="'+tr('Two-stage fuzzy wavelet analysis','Двухуровневый нечёткий вейвлет-анализ')+'">'+
    '<rect class="band" x="40" y="4" width="288" height="254" rx="6"/><rect class="band" x="336" y="4" width="320" height="140" rx="6"/>'+
    '<text class="cap" x="48" y="18">'+tr('Level 1 · rows','Уровень 1 · строки')+'</text><text class="cap" x="196" y="18">'+tr('columns','столбцы')+'</text>'+
    '<text class="cap" x="344" y="18">'+tr('Level 2 · rows of x₁₁','Уровень 2 · строки x₁₁')+'</text><text class="cap" x="500" y="18">'+tr('columns','столбцы')+'</text>'+
    label(10,166,'x')+split(22,166,62,116,216,140,['x1','x2'])+
    split(160,116,200,75,158,280,['x11','x12'])+split(160,216,200,198,234,280,['x21','x22'])+
    split(304,75,360,45,105,438,['x111','x112'])+split(466,45,500,30,60,580,['x1111','x1112'])+split(466,105,500,90,120,580,['x1121','x1122'])+
    '</svg>';
}
function fuzzyView() {
  const mode=state.fuzzyMode, names=waveletNames(), names5=bankNames();
  const modes=buttons('fuzzyMode',[['ftransform',tr('F-transform','F-преобразование')],['bank',tr('1-D filter bank','Банк фильтров 1-D')],['image',tr('2-D · Fig. 5','2-D · рис. 5')],['series',tr('Time series','Временные ряды')],['flow',tr('Time series · Fig. 5','Ряды · рис. 5')]]);
  const basis=buttons('fuzzyBasis',[['triangular',tr('Triangular','Треугольные')],['gaussian',tr('Gaussian','Гауссовы')]]);
  const wavelet='<span class="control">'+tr('Ordinary wavelet','Обычный вейвлет')+' '+buttons('fuzzyWavelet',Object.entries(names))+'</span>';
  const stages=slider('fuzzyStages',tr('Stages p','Уровни p'),1,4), noise=slider('fuzzyNoise',tr('Noise level','Уровень шума'),0,.5,.05);
  const settings={ftransform:basis+slider('fuzzyNodes',tr('Fine nodes','Узлы тонкой сетки'),8,64)+noise,
    bank:group(tr('Signal','Сигнал'),buttons('bankSignal',bankSignals()))+
      '<div class="compare-group">'+group(tr('Compare with','Сравнить с'),buttons('bankCompare',Object.entries(names5)))+
      '<p class="hint'+(state.bankCompare==='legall'?' active':'')+'">'+tr('5/3 keeps the triangular weights [½, 1, ½]/√2 as the approximation filter of synthesis and analyses with the dual filters, which gives exact reconstruction.','5/3 сохраняет треугольные веса [½, 1, ½]/√2 в фильтре аппроксимации при синтезе и анализирует двойственными фильтрами, что даёт точное восстановление.')+'</p></div>'+
      group(tr('Beg–Aamir generator','Генератор Бега–Аамира'),basis)+noise+slider('fuzzyStages',tr('Decomposition levels p','Уровни разложения p'),1,4)+
      slider('bankK',tr('Coefficient k (level 1)','Коэффициент k (1-й уровень)'),0,size/2-1)+
      '<button type="button" class="scenario" data-scenario="lost">'+tr('Scenario: where did the signal go?','Сценарий: куда пропал сигнал?')+'</button>',
    image:basis+wavelet+stages+noise,
    flow:buttons('fuzzyFlow',[['seasonal',tr('Trend + season + spike','Тренд + сезон + пик')],['break',tr('AR(1) with variance break','AR(1) со сменой дисперсии')],['usdrub',tr('USD/RUB weekly','USD/RUB, недели'),!rates]])+
      '<span class="control">'+tr('Block length C','Длина блока C')+' '+buttons('fuzzyBlock',[['16','16'],['32','32'],['64','64']])+'</span>'+basis+wavelet+slider('fuzzyStep',tr('Analysis step','Шаг анализа'),0,4),
    series:buttons('fuzzySeries',[['break',tr('AR(1) with variance break','AR(1) со сменой дисперсии')],['homogeneous',tr('Homogeneous AR(1)','Однородный AR(1)')],['usdrub',tr('USD/RUB weekly','USD/RUB, недели'),!rates]])+basis+wavelet+slider('fuzzyLevels',tr('Levels J','Уровни J'),1,6)}[mode];
  const metrics={ftransform:'512 '+tr('samples','отсчётов')+' · 0–2 '+sec(),bank:'N = 512 · '+tr('periodic boundary','периодическая граница'),
    image:'128 × 128 · '+tr('separable rows → columns','раздельно: строки → столбцы'),
    flow:'N = 1024 → '+1024/Number(state.fuzzyBlock)+' × '+state.fuzzyBlock+' · '+tr('rows = blocks','строки = блоки'),
    series:state.fuzzySeries==='usdrub'?'1542 '+tr('weeks','недели')+' · 1993–2023 · log':'N = 1024 · φ = 0.95'}[mode];
  const head='<section class="card source"><h2>'+tr('Fuzzy wavelets','Нечёткие вейвлеты')+'</h2>'+modes+'<span class="metrics">'+metrics+'</span><div class="controls">'+settings+'</div></section>'+
    ((mode==='series'||mode==='flow')&&ratesError?'<p class="notice">'+tr('The USD/RUB series could not be loaded.','Не удалось загрузить ряд USD/RUB.')+'</p>':'');
  const theoryLink='<a class="stack-link" href="#theory">'+tr('Read the derivation in the theory section','Вывод и условия — в разделе теории')+' →</a>';
  const fuzzyLabel=tr('Fuzzy (Beg–Aamir)','Нечёткий (Бег–Аамир)'), ordLabel=names[state.fuzzyWavelet];
  if (mode==='bank') {
  const refName=names5[state.bankCompare], legall=state.bankCompare==='legall';
  const pair=swatches([[tr('Beg–Aamir','Бег–Аамир'),FZ],[refName,OW]]);
  const flowLinks='<ul class="flow-links">'+
    '<li><a href="#scales">CWT</a>: '+tr('we compare the signal with the wave at different scales and positions. The result can be seen on the scalogram.','сравниваем сигнал с волной на разных масштабах и в разных положениях. Результат виден на скейлограмме.')+'</li>'+
    '<li><a href="#stack">'+tr('DWT and the Beg–Aamir bank','DWT и банк Бега–Аамира')+'</a>: '+tr('after filtering, we keep every second sample. At the next level, we decompose the approximation.','после фильтрации оставляем каждый второй отсчёт. На следующем уровне раскладываем аппроксимацию.')+'</li>'+
    '<li><button type="button" class="linkbtn" data-key="fuzzyMode" data-option="ftransform" data-top="1">'+tr('F-transform','F-преобразование')+'</button>: '+tr('we calculate local weighted averages. In the F-transform tab the detail is shown as the difference of two smoothings.','вычисляем локальные взвешенные средние. Во вкладке F-преобразования деталь показана как разность двух сглаживаний.')+'</li></ul>';
  return head+
    '<section class="card panel"><div class="cardhead">'+icon('filter')+'<h2>'+tr('One coefficient, step by step','Один коэффициент шаг за шагом')+'</h2><span class="meta" id="bankFlowTag"></span></div>'+
    '<div class="controls">'+group(tr('Show bank','Показать банк'),buttons('bankView',[['fuzzy',tr('Beg–Aamir','Бег–Аамир')],['ref',refName]]))+'</div>'+
    '<p class="flow-caption" id="bankCaption"></p><div class="bankflow" id="bankDiagram"></div>'+
    '<div class="table-wrap" id="bankTerms"></div><p class="readout" id="bankCheck"></p>'+flowLinks+'</section>'+
    '<div class="grid">'+card('bank-approx',tr('Level-1 approximation a₁','Аппроксимация 1-го уровня a₁'),tr('Low-pass output after ↓2 for both banks. The marked point is the coefficient k computed in the diagram.','Выход НЧ-фильтра после ↓2 для обоих банков. Отмечен коэффициент k, вычисленный на схеме.'),{grid:true,tag:'k = '+state.bankK,foot:pair+readout('bankApprox')})+
    card('bank-detail',tr('Level-1 detail d₁','Детали 1-го уровня d₁'),tr('High-pass output after ↓2 for the same input.','Выход ВЧ-фильтра после ↓2 для того же входа.'),{grid:true,tag:'k = '+state.bankK,foot:pair+readout('bankDetail')})+'</div>'+
    card('bank-segment',tr('Where did the signal go? Input and both reconstructions','Куда пропал сигнал? Вход и оба восстановления'),tr('Sixteen samples around n = 2k after the full p-level decomposition and reconstruction. The error is measured over the whole signal.','Шестнадцать отсчётов около n = 2k после полного p-уровневого разложения и восстановления. Ошибка считается по всему сигналу.'),
      {tag:'p = '+state.fuzzyStages,controls:group(tr('Same frequency, other arrangement','Та же частота, другое расположение'),buttons('bankSignal',bankSignals().slice(3))),
       foot:swatches([[tr('Input x','Вход x'),INK],[tr('x̂ Beg–Aamir','x̂ Бег–Аамир'),FZ],['x̂ '+refName,OW]])+'<p class="readout" id="bankSegmentStats" aria-live="polite"></p><div class="table-wrap" id="bankSegmentTable"></div><p class="flow-step" id="bankLoss"></p>'})+
    card('fuzzy-bank-recon',tr('Analysis and synthesis (Figs. 2–4)','Анализ и синтез (рис. 2–4)'),tr('The input passes through p stages of x<sub>l</sub> = D(x<sub>l−1</sub> ∗ Ã), y<sub>l</sub> = D(x<sub>l−1</sub> ∗ Ãf) and is rebuilt with x<sub>l−1</sub> = U(x<sub>l</sub>) ∗ A + U(y<sub>l</sub>) ∗ Af (Eqs. 66–75). The residual shows what fuzzy orthogonality neglects.','Сигнал проходит p уровней x<sub>l</sub> = D(x<sub>l−1</sub> ∗ Ã), y<sub>l</sub> = D(x<sub>l−1</sub> ∗ Ãf) и восстанавливается по формуле x<sub>l−1</sub> = U(x<sub>l</sub>) ∗ A + U(y<sub>l</sub>) ∗ Af (формулы 66–75). Остаток показывает, чем пренебрегает нечёткая ортогональность.'),{tag:'Beg–Aamir',icon:'scales',foot:swatches([[tr('Input x','Вход x'),INK],[tr('Fuzzy reconstruction x̂','Нечёткое восстановление x̂'),FZ],['x − x̂',REF]])+readout('fuzzyBankStats')})+
    '<div class="grid">'+card('fuzzy-response',tr('Fuzzy generator: condition (35)','Нечёткий генератор: условие (35)'),tr('Squared magnitude of Ã and Ãf. Theorem 1 requires |Â(ω)|² + |Â(ω+π)|² = 2; a triangular generator gives 1 + cos²ω.','Квадраты модулей Ã и Ãf. Теорема 1 требует |Â(ω)|² + |Â(ω+π)|² = 2; треугольный генератор даёт 1 + cos²ω.'),{grid:true,icon:'spectrum',tag:fuzzyLabel,foot:legend(['|Â(ω)|²','|(Af)^(ω)|²',tr('Sum (target 2)','Сумма (цель 2)')])+readout('fuzzyResponse')})+
    card('fuzzy-response-ord',legall?tr('5/3: biorthogonal analysis pair','5/3: биортогональная пара анализа'):tr('Ordinary wavelet: quadrature mirror pair','Обычный вейвлет: квадратурно-зеркальная пара'),legall?tr('A biorthogonal pair need not satisfy |H(ω)|² + |G(ω)|² = 2: exact reconstruction comes from duality with the synthesis pair, not from this sum.','Биортогональная пара не обязана удовлетворять |H(ω)|² + |G(ω)|² = 2: точность восстановления обеспечивает двойственность с парой синтеза, а не эта сумма.'):tr('An orthonormal pair satisfies |H(ω)|² + |G(ω)|² = 2 exactly, which is why its reconstruction is perfect.','Ортонормированная пара точно удовлетворяет |H(ω)|² + |G(ω)|² = 2, поэтому восстановление совершенно.'),{grid:true,icon:'spectrum',tag:refName,foot:legend(['|H(ω)|²','|G(ω)|²',tr('Sum','Сумма')])+readout('ordResponse')})+'</div>'+
    '<div class="grid">'+card('fuzzy-coef',tr('Fuzzy coefficient vector','Вектор нечётких коэффициентов'),tr('Layout [x<sub>p</sub> | y<sub>p</sub> | … | y<sub>1</sub>]. Remark 3: N/2 + … + N/2<sup>p</sup> + N/2<sup>p</sup> = N, the same count as the input.','Порядок [x<sub>p</sub> | y<sub>p</sub> | … | y<sub>1</sub>]. Замечание 3: N/2 + … + N/2<sup>p</sup> + N/2<sup>p</sup> = N, столько же, сколько отсчётов.'),{grid:true,tag:fuzzyLabel})+
    card('fuzzy-coef-ord',tr('Comparison coefficient vector','Вектор коэффициентов банка сравнения'),legall?tr('The same layout for the biorthogonal 5/3 DWT with periodization.','Тот же порядок для биортогонального DWT 5/3 с периодизацией.'):tr('The same layout for the orthonormal DWT with periodization.','Тот же порядок для ортонормированного DWT с периодизацией.'),{grid:true,tag:refName})+'</div>'+
    '<section class="card panel"><div class="cardhead">'+icon('theory')+'<h2>'+tr('Fuzzy vs ordinary wavelet: measured on this signal','Нечёткий и обычный вейвлет: измерения на этом сигнале')+'</h2><span class="meta">p = '+state.fuzzyStages+'</span></div><p class="desc">'+tr('The middle column keeps the triangular membership as the synthesis scaling filter but uses its biorthogonal dual (CDF/LeGall 5/3) for analysis, which restores exact reconstruction.','Средний столбец сохраняет треугольную функцию принадлежности как синтезирующий масштабирующий фильтр, но использует для анализа биортогональный двойственный фильтр (CDF/LeGall 5/3); это возвращает точное восстановление.')+'</p><div class="table-wrap" id="fuzzyCompare"></div>'+theoryLink+'</section>'+
    instruction(tr('Raise the noise level: the fuzzy residual grows because broadband noise reaches the mid-band where condition (35) fails, while the ordinary wavelet stays exact to ~10⁻¹⁵. Then add stages and compare the energy kept in x<sub>p</sub>.','Увеличьте шум: остаток нечёткого банка растёт, поскольку широкополосный шум попадает в середину полосы, где условие (35) нарушено, а обычный вейвлет остаётся точным до ~10⁻¹⁵. Затем добавьте уровни и сравните энергию в x<sub>p</sub>.'));
  }
  if (mode==='flow') {
    const timeUnit=state.fuzzyFlow==='usdrub'?tr('weeks','нед.'):tr('samples','отсч.');
    return head+
    '<section class="card panel"><div class="cardhead">'+icon('scales')+'<h2>'+tr('Two-stage analysis of a time series','Двухуровневый анализ временного ряда')+'</h2><span class="meta">'+tr('click a node','выберите узел')+'</span></div><p class="desc">'+tr('The series is folded into a matrix: row r holds block r of C consecutive samples. Rows are then filtered along time inside the blocks, columns across blocks at the same phase. Move the step slider to follow the series through the structure; click any node to inspect it.','Ряд сворачивается в матрицу: строка r содержит блок r из C последовательных отсчётов. Строки фильтруются по времени внутри блоков, столбцы — поперёк блоков в одной и той же фазе. Двигайте ползунок шага, чтобы проследить путь ряда по схеме; щёлкните узел, чтобы изучить его.')+'</p>'+
    figure5(true)+'<p class="flow-step" id="flowStep"></p><p class="readout" id="flowNode"></p></section>'+
    '<div class="grid">'+card('flow-matrix',tr('Selected node: fuzzy coefficients','Выбранный узел: нечёткие коэффициенты'),tr('Rows are blocks (time jumps of C), columns are positions inside a block.','Строки — блоки (скачок времени на C), столбцы — положение внутри блока.'),{grid:true,tag:tr('Fuzzy (Beg–Aamir)','Нечёткий (Бег–Аамир)')})+
    card('flow-matrix-ord',tr('Selected node: ordinary coefficients','Выбранный узел: обычные коэффициенты'),tr('Same node computed with the ordinary wavelet.','Тот же узел, вычисленный обычным вейвлетом.'),{grid:true,tag:waveletNames()[state.fuzzyWavelet]})+'</div>'+
    card('flow-series',tr('Selected node back in the time domain','Выбранный узел во временной области'),tr('Synthesis with only this node’s coefficients kept: the part of the series that travelled through this branch.','Синтез только по коэффициентам этого узла: часть ряда, прошедшая через эту ветвь.'),{tag:tr('component','компонента'),icon:'detrend',foot:swatches([[tr('Series','Ряд'),INK],[tr('Fuzzy component','Нечёткая компонента'),FZ],[waveletNames()[state.fuzzyWavelet]+' '+tr('component','компонента'),OW]])+readout('flowSeriesStats')})+
    '<div class="grid">'+card('flow-atom',tr('How the fuzzy membership shapes the node','Как функция принадлежности формирует узел'),tr('Synthesis atom of the node: one unit coefficient sent back through the structure. Fuzzy atoms are blends of triangular memberships; column branches repeat them every C '+'samples'+'.','Атом синтеза узла: единичный коэффициент, пропущенный обратно через схему. Нечёткие атомы — комбинации треугольных функций принадлежности; столбцовые ветви повторяют их через каждые C отсчётов.'),{grid:true,foot:swatches([[tr('Fuzzy atom','Нечёткий атом'),FZ],[waveletNames()[state.fuzzyWavelet]+' '+tr('atom','атом'),OW]])+readout('flowAtom')})+
    '<section class="card"><div class="cardhead">'+icon('theory')+'<h2>'+tr('Energy through the structure','Энергия по схеме')+'</h2></div><p class="desc">'+tr('Coefficient energy of every node relative to the input. Click a row to select the node.','Энергия коэффициентов каждого узла относительно входа. Щёлкните строку, чтобы выбрать узел.')+'</p><div class="table-wrap" id="flowTable"></div></section></div>'+
    instruction(tr('With the seasonal series and C = 32, select x<sub>21</sub>: the once-per-period spike is fast inside each block but identical from block to block, so all of it lands here. Switch C to 16: the spike now alternates between blocks and leaks into x<sub>12</sub> and x<sub>22</sub>. Compare the triangular fuzzy atoms with the Haar boxes.','Для сезонного ряда и C = 32 выберите x<sub>21</sub>: пик раз в период быстрый внутри блока, но одинаков от блока к блоку, поэтому весь попадает сюда. Переключите C на 16: пик чередуется между блоками и уходит в x<sub>12</sub> и x<sub>22</sub>. Сравните треугольные нечёткие атомы с прямоугольниками Хаара.'));
  }
  if (mode==='image') return head+
    '<section class="card panel"><div class="cardhead">'+icon('scales')+'<h2>'+tr('Two-stage analysis','Двухуровневый анализ')+'</h2><span class="meta">Beg–Aamir</span></div><p class="desc">'+tr('Filter every row with Ã and Ãf and decimate, then do the same for every column. Level 2 repeats the scheme on x<sub>11</sub> only; each index digit records the branch (1 = low-pass, 2 = high-pass).','Каждая строка фильтруется Ã и Ãf с прореживанием, затем то же для каждого столбца. Уровень 2 повторяет схему только для x<sub>11</sub>; каждая цифра индекса фиксирует ветвь (1 — низкие, 2 — высокие частоты).')+'</p>'+figure5()+'</section>'+
    '<div class="grid">'+card('fuzzy-mosaic',tr('Fuzzy wavelet subbands','Нечёткие вейвлет-подполосы'),tr('Approximation scaled linearly; details scaled around mid-grey per subband.','Аппроксимация — линейная шкала; детали — симметрично относительно серого в каждой подполосе.'),{grid:true,height:'square',tag:fuzzyLabel})+
    card('fuzzy-mosaic-ord',tr('Ordinary wavelet subbands','Подполосы обычного вейвлета'),tr('Same layout and scaling for the orthonormal separable DWT.','Те же расположение и масштаб для ортонормированного раздельного DWT.'),{grid:true,height:'square',tag:ordLabel})+'</div>'+
    '<div class="grid">'+card('fuzzy-image',tr('Input image','Исходное изображение'),tr('Disk, square, diagonal and horizontal stripes on a gradient, plus reproducible noise.','Круг, квадрат, диагональные и горизонтальные полосы на градиенте с воспроизводимым шумом.'),{grid:true,height:'square'})+
    '<section class="card"><div class="cardhead">'+icon('theory')+'<h2>'+tr('Energy per subband','Энергия по подполосам')+'</h2></div><p class="desc">'+tr('Share of coefficient energy in every subband and the relative reconstruction error of the full two-dimensional synthesis.','Доля энергии коэффициентов в каждой подполосе и относительная ошибка полного двумерного синтеза.')+'</p><div class="table-wrap" id="fuzzyImageTable"></div>'+theoryLink+'</section></div>'+
    instruction(tr('Vertical edges of the square appear in the x<sub>…21</sub> subbands and horizontal edges in x<sub>…12</sub>; the horizontal stripes appear only in the …12 branches. The fuzzy filters are smoother, so more energy stays in the approximation. Because condition (35) fails, the fuzzy energy ratio is below 1 and the synthesis is not exact; the 5/3 column restores it.','Вертикальные границы квадрата видны в подполосах x<sub>…21</sub>, горизонтальные — в x<sub>…12</sub>; горизонтальные полосы есть только в ветвях …12. Нечёткие фильтры глаже, поэтому в аппроксимации остаётся больше энергии. Поскольку условие (35) нарушено, отношение энергий нечёткого банка меньше 1 и синтез неточен; столбец 5/3 это исправляет.'));
  if (mode==='series') {
    const seriesLabel=tr('Fuzzy (F-transform)','Нечёткий (F-transform)');
    const unitName=state.fuzzySeries==='usdrub'?tr('weeks','нед.'):tr('samples','отсч.');
    const rows=Array.from({length:6},(_,j)=>'<div class="stack-row fuzzy-mra-row" id="fuzzy-mra-row-'+(j+1)+'"><header><h3>d<sub>'+(j+1)+'</sub></h3><small>'+tr('periods','периоды')+' ≈ '+2**(j+1)+'–'+2**(j+2)+' '+unitName+'</small></header><div class="stack-chart"><canvas class="chart" id="fuzzy-mra-'+(j+1)+'"></canvas></div></div>').join('');
    return head+
      card('fuzzy-series',tr('Series and smooth component','Ряд и гладкая компонента'),tr('Popoola decomposes a series additively, x = D<sub>1</sub> + … + D<sub>J</sub> + S<sub>J</sub>, with the undecimated MODWT. The fuzzy analogue takes inverse F-transforms s<sub>j</sub> with node spacing 2<sup>j</sup> and their differences d<sub>j</sub> = s<sub>j−1</sub> − s<sub>j</sub>; both sums restore x exactly and stay aligned in time for any length N.','Попула разлагает ряд аддитивно, x = D<sub>1</sub> + … + D<sub>J</sub> + S<sub>J</sub>, с помощью непрореженного MODWT. Нечёткий аналог использует обратные F-преобразования s<sub>j</sub> с шагом узлов 2<sup>j</sup> и их разности d<sub>j</sub> = s<sub>j−1</sub> − s<sub>j</sub>; обе суммы точно восстанавливают x и выровнены по времени при любом N.'),{tag:'Popoola · MRA',icon:'detrend',foot:swatches([[tr('Series','Ряд'),INK],[tr('Fuzzy smooth','Нечёткая гладкая')+' s<sub>J</sub>',FZ],[ordLabel+' MODWT S<sub>J</sub>',OW]])+readout('fuzzySeriesStats')})+
      '<section class="card panel"><div class="cardhead">'+icon('stack')+'<h2>'+tr('Detail components by level','Детали по уровням')+'</h2><span class="meta">'+tr('fuzzy vs MODWT','нечёткий и MODWT')+'</span></div><p class="desc">'+tr('Each row is one additive component; Popoola fits a separate fuzzy model to each and sums the forecasts.','Каждая строка — аддитивная компонента; Попула строит для каждой отдельную нечёткую модель и суммирует прогнозы.')+'</p>'+swatches([[seriesLabel+' d<sub>j</sub>',FZ],[ordLabel+' MODWT D<sub>j</sub>',OW]])+rows+'</section>'+
      '<div class="grid">'+card('fuzzy-variance',tr('Variance profile of the details','Профиль дисперсии деталей'),tr('Variance of each detail component as a share of their total. The smooth part is reported separately because a trend would dwarf every bar.','Дисперсия каждой детали как доля их суммы. Гладкая часть указана отдельно, поскольку тренд заслонил бы все столбцы.'),{grid:true,foot:swatches([[seriesLabel,FZ],[ordLabel+' MODWT',OW]])+readout('fuzzyVariance')})+
      card('fuzzy-cusum',tr('Diagnosis: variance homogeneity test','Диагностика: тест однородности дисперсии'),tr('Normalized cumulative energy P<sub>k</sub> of first-level coefficients (fuzzy: Beg–Aamir y<sub>1</sub>). Under homogeneous variance it follows the diagonal.','Нормированная накопленная энергия P<sub>k</sub> коэффициентов первого уровня (нечёткий: y<sub>1</sub> Бега–Аамира). При однородной дисперсии она идёт вдоль диагонали.'),{grid:true,foot:swatches([[tr('Fuzzy y₁','Нечёткий y₁'),FZ],[ordLabel+' d₁',OW],[tr('Homogeneous reference','Эталон однородности'),REF]])+readout('fuzzyDiagnosis')})+'</div>'+
      instruction(tr('Switch between the two AR(1) series: the test rejects homogeneity only for the variance break, and Popoola’s rule then recommends wavelet pre-processing. On USD/RUB, look where the cumulative energy jumps.','Переключайте два ряда AR(1): тест отвергает однородность только при смене дисперсии, и тогда правило Популы рекомендует вейвлет-предобработку. На USD/RUB найдите, где скачет накопленная энергия.'));
  }
  return head+
    card('fuzzy-approx',tr('Direct and inverse F-transform','Прямое и обратное F-преобразование'),tr('The signal combines 3 Hz and a 6 Hz component after one second. Fine and coarse approximations use M and approximately M/2 nodes.','Сигнал содержит 3 Гц и компоненту 6 Гц после первой секунды. Тонкая и грубая аппроксимации используют M и примерно M/2 узлов.'),{tag:'F-transform',foot:legend([tr('Input with reproducible noise','Вход с воспроизводимым шумом'),tr('Fine reconstruction','Тонкая аппроксимация'),tr('Coarse reconstruction','Грубая аппроксимация')])+readout('fuzzyStats')})+
    '<div class="grid">'+card('fuzzy-basis',tr('Normalized basic functions','Нормированные базисные функции'),tr('Five evenly spaced members of the partition. At every sample, all basis functions sum to one up to numerical precision.','Пять равномерно выбранных функций разбиения. В каждом отсчёте сумма всех базисных функций равна единице с численной точностью.'),{grid:true,foot:readout('fuzzyPartition')})+
    card('fuzzy-coefficients',tr('Fuzzy coefficients','Нечёткие коэффициенты'),tr('Each coefficient is a weighted local average of the signal around its node.','Каждый коэффициент — взвешенное локальное среднее сигнала около своего узла.'),{grid:true,tag:'G[k]'})+'</div>'+
    card('fuzzy-detail',tr('Detail between two resolutions','Деталь между двумя разрешениями'),tr('Fine approximation minus coarse approximation. This difference of approximations is a multiresolution illustration; the Beg–Aamir filter bank itself is in the “1-D filter bank” tab.','Тонкая аппроксимация минус грубая. Эта разность аппроксимаций иллюстрирует многомасштабный анализ; сам банк фильтров Бега–Аамира — во вкладке «Банк фильтров 1-D».'),{foot:'<a class="stack-link" href="#theory">'+tr('Read the distinction in the theory section','Подробнее о различии в теории')+' →</a>'})+
    instruction(tr('Reduce the node count and observe smoothing near the 6 Hz transition. Then compare triangular and Gaussian partitions at zero noise.','Уменьшите число узлов и проследите сглаживание около перехода на 6 Гц. Затем сравните треугольное и гауссово разбиения без шума.'));
}

// ---------------------------------------------------------------------------
// DWT on time series: a worked Haar pyramid and a time-scale tiling.
// ---------------------------------------------------------------------------
const subDigits = n => String(n).split('').map(d=>'₀₁₂₃₄₅₆₇₈₉'[d]).join('');
const f2 = v => {const t=v.toFixed(2); return (/^-0\.0+$/.test(t)?t.slice(1):t).replace('-','−');};
const f3 = v => {const t=v.toFixed(3); return (/^-0\.0+$/.test(t)?t.slice(1):t).replace('-','−');};
function dwtView() {
  const inputs=state.exSamples.map((v,i)=>'<label class="sample-input"><span>x['+i+']</span><input type="number" step="1" min="-99" max="99" data-sample="'+i+'" value="'+v+'" aria-label="x['+i+']"></label>').join('');
  const presets=[['pairs',tr('Example 2, 6, 4','Пример 2, 6, 4')],['ramp',tr('Ramp','Линейный рост')],['stepIn',tr('Step inside a pair','Скачок внутри пары')],['stepBetween',tr('Step between pairs','Скачок между парами')]]
    .map(([k,l])=>'<button type="button" data-preset="'+k+'" aria-pressed="'+(String(state.exSamples)===String(exPresets[k]))+'">'+l+'</button>').join('');
  const unitName=state.dwtSeries==='usdrub'?tr('weeks','нед.'):tr('samples','отсч.');
  return '<section class="card panel"><div class="cardhead">'+icon('dwt')+'<h2>'+tr('How Haar walks through a series','Как Хаар проходит по ряду')+'</h2><span class="meta">8 '+tr('samples','отсчётов')+' · '+tr('pairs, no overlap','пары без перекрытия')+'</span></div>'+
    '<p class="desc">'+tr('Haar never looks at a sample alone: x[2k] is paired with x[2k+1]. In the example 3, 5, 4, 2, 6, 4, 7, 9, the value x[3] = 2 is used together with x[2] = 4, not with its right neighbour 6. From each pair, we obtain one approximation and one detail. At the next level, Haar repeats the same operation on pairs of approximation coefficients. Pairs never overlap, so every sample has exactly one parent per level, and the bottom row shows that synthesis returns the input exactly.','Хаар никогда не смотрит на отсчёт отдельно: x[2k] образует пару с x[2k+1]. В примере 3, 5, 4, 2, 6, 4, 7, 9 значение x[3] = 2 используется вместе с x[2] = 4, а не с правым соседом 6. Из каждой пары получаются одна аппроксимация и одна деталь. На следующем уровне Хаар повторяет ту же операцию над парами коэффициентов аппроксимации. Пары не перекрываются, поэтому у каждого отсчёта ровно один «родитель» на уровне, а нижняя строка показывает, что синтез возвращает вход точно.')+'</p>'+
    '<div class="controls"><div class="sample-inputs">'+inputs+'</div><div class="segments">'+presets+'</div>'+slider('exLevels',tr('Levels','Уровни'),1,3)+'</div>'+
    '<p class="hint-line">'+tr('Click a box or press Enter on it: a sample shows the coefficients it feeds; a coefficient shows its inputs and, under the samples, the weight each sample gets in it. The selection is shared with the fuzzy pyramid below. Edit the samples to change every number.','Нажмите на блок или клавишу Enter: для отсчёта видно, в какие коэффициенты он входит; для коэффициента — его входы и, под отсчётами, вес каждого отсчёта в нём. Выбор общий с нечёткой пирамидой ниже. Измените отсчёты, и все числа пересчитаются.')+'</p>'+
    '<div class="pyramid-wrap" id="dwtPyramid" data-bank="haar"></div><p class="readout" id="dwtPyramidText" aria-live="polite"></p></section>'+
    '<section class="card panel"><div class="cardhead">'+icon('wave')+'<h2>'+tr('How the fuzzy Beg–Aamir bank walks through the same series','Как нечёткий банк Бега–Аамира проходит по тому же ряду')+'</h2><span class="meta">'+tr('triangles, overlapping','треугольники с перекрытием')+'</span></div>'+
    '<p class="desc">'+tr('The fuzzy bank does not cut the series into pairs. Each coefficient sits on an even sample x[2k] and looks at it together with both neighbours x[2k−1] and x[2k+1], weighted by the triangular membership ½, 1, ½. The approximation is (centre + mean of the neighbours)/√2, the detail is (centre − mean of the neighbours)/√2. Neighbourhoods overlap: every odd sample is shared by two coefficients. At the next level the same triangle acts on neighbouring approximation coefficients, so the averaging window grows from 3 to 7 to 15 samples. At the edges the series wraps around periodically (dashed links).','Нечёткий банк не режет ряд на пары. Каждый коэффициент стоит на чётном отсчёте x[2k] и смотрит на него вместе с обоими соседями x[2k−1] и x[2k+1] с весами треугольной функции принадлежности ½, 1, ½. Аппроксимация равна (центр + среднее соседей)/√2, деталь — (центр − среднее соседей)/√2. Окрестности перекрываются: каждый нечётный отсчёт делят два коэффициента. На следующем уровне тот же треугольник действует на соседние коэффициенты аппроксимации, и окно усреднения растёт с 3 до 7 и 15 отсчётов. На краях ряд продолжается периодически (пунктирные связи).')+'</p>'+
    '<div class="pyramid-wrap" id="dwtPyramidFuzzy" data-bank="fuzzy"></div><p class="readout" id="dwtFuzzyText" aria-live="polite"></p><p class="flow-step" id="dwtFuzzyLoss"></p></section>'+
    '<section class="card panel"><div class="cardhead">'+icon('theory')+'<h2>'+tr('One signal, two different details','Один сигнал — две разные детали')+'</h2><span class="meta">'+tr('level 1','уровень 1')+'</span></div>'+
    '<div class="pair-compare"><div id="dwtPairFig"></div><div id="dwtPairText"></div></div></section>'+
    '<section class="card source"><h2>'+tr('Apply it to a time series','Применить к временному ряду')+'</h2>'+
    buttons('dwtSeries',[['seasonal',tr('Trend + season + spike','Тренд + сезон + пик')],['break',tr('AR(1) with variance break','AR(1) со сменой дисперсии')],['usdrub',tr('USD/RUB weekly (log)','USD/RUB, недели (log)'),!rates]])+
    '<span class="metrics">N = 1024 · '+tr('periodic boundary','периодическая граница')+'</span><div class="controls">'+
    group(tr('Wavelet','Вейвлет'),buttons('dwtWavelet',Object.entries(waveletNames())))+slider('dwtLevels',tr('Levels J','Уровни J'),1,6)+'</div></section>'+
    (ratesError?'<p class="notice">'+tr('The USD/RUB series could not be loaded.','Не удалось загрузить ряд USD/RUB.')+'</p>':'')+
    '<section class="card panel"><div class="cardhead">'+icon('scales')+'<h2>'+tr('Time–scale tiling of the DWT','Мозаика DWT: время и масштаб')+'</h2><span class="meta" id="dwtTileTag"></span></div>'+
    '<p class="desc">'+tr('Each row is one level; each tile is one coefficient placed over the samples it summarizes. Level j has N/2<sup>j</sup> tiles of 2<sup>j</sup> samples, so coarse levels see longer periods with fewer, wider tiles. Green is positive, orange negative, white near zero (scaled per row). The outlined tiles all cover the time cursor.','Каждая строка — один уровень, каждая плитка — один коэффициент над отсчётами, которые он описывает. На уровне j N/2<sup>j</sup> плиток по 2<sup>j</sup> отсчётов: грубые уровни видят более длинные периоды меньшим числом широких плиток. Зелёный — положительное значение, оранжевый — отрицательное, белый — около нуля (масштаб по строке). Обведённые плитки накрывают курсор времени.')+'</p>'+
    '<div class="controls">'+slider('dwtRow',tr('Row','Строка'),1,7)+slider('dwtT',tr('Time cursor','Курсор времени'),0,1023)+'</div>'+
    '<canvas id="dwt-tiling" class="chart tiling" tabindex="0" role="img" aria-describedby="dwtTileText" aria-label="'+tr('DWT tiling. Arrow keys: left and right move by one tile, up and down change the row.','Мозаика DWT. Стрелки влево и вправо — на одну плитку, вверх и вниз — смена строки.')+'"></canvas>'+
    '<p class="readout" id="dwtTileText" aria-live="polite"></p><p class="readout" id="dwtCone"></p></section>'+
    '<div class="grid">'+card('dwt-coef',tr('One coefficient back in time','Один коэффициент во времени'),tr('Synthesis of the selected coefficient alone (its atom times its value) next to the whole level. The shaded band is the tile; the atom of a longer filter reaches beyond it.','Синтез одного выбранного коэффициента (атом, умноженный на значение) рядом со всем уровнем. Полоса — плитка; атом длинного фильтра выходит за её пределы.'),{grid:true,foot:swatches([[tr('Level component','Компонента уровня'),FZ],[tr('Selected coefficient only','Только выбранный коэффициент'),OW]])+readout('dwtCoefText')})+
    card('dwt-component',tr('Additive component of the selected row','Аддитивная компонента выбранной строки'),tr('Synthesis with all other levels set to zero. The components add up to the series: x = D<sub>1</sub> + … + D<sub>J</sub> + A<sub>J</sub>.','Синтез при обнулённых остальных уровнях. Компоненты в сумме дают ряд: x = D<sub>1</sub> + … + D<sub>J</sub> + A<sub>J</sub>.'),{grid:true,foot:readout('dwtCompText')})+'</div>'+
    card('dwt-energy',tr('Energy per level','Энергия по уровням'),tr('Share of coefficient energy in every row. For an orthonormal wavelet the shares add up to the energy of the series (Parseval).','Доля энергии коэффициентов в каждой строке. Для ортонормированного вейвлета доли в сумме дают энергию ряда (Парсеваль).'),{foot:readout('dwtEnergyText')})+
    '<a class="stack-link" href="#theory-dwt">'+tr('Formulas in the theory section','Формулы в разделе теории')+' →</a>'+
    instruction(tr('On the seasonal series, move the cursor to a spike (t = 5, 37, 69, …): it lights up d<sub>1</sub>–d<sub>2</sub> tiles at that moment only, while the 32-sample season spreads over d<sub>4</sub>–d<sub>5</sub> along the whole row. On the AR(1) series, the fine rows turn darker after t = 512, where the variance triples.','На сезонном ряду переместите курсор на пик (t = 5, 37, 69, …): он подсвечивает плитки d<sub>1</sub>–d<sub>2</sub> только в этот момент, а сезон с периодом 32 отсчёта распределяется по d<sub>4</sub>–d<sub>5</sub> вдоль всей строки. На ряду AR(1) мелкие уровни темнеют после t = 512, где дисперсия утраивается.'));
}
// Analysis pyramid of the 8-sample example for any bank, drawn from its own
// filters. Keys: s-i (sample), a-j-k / d-j-k (coefficients), r-i (synthesis).
// Coefficient (j,k) is placed over the centre of the samples it weights.
const exBanks = {haar:() => waveletBank('haar'), fuzzy:() => waveletBank('fuzzy','triangular')};
function exInputs(bank, j, k, n) {
  // Indices on level j−1 (samples for j = 1) that enter coefficient (j,k).
  const [lo,hi]=bank.analysis.reduce(([a,b],f)=>[Math.min(a,f.start),Math.max(b,f.start+f.taps.length-1)],[1e9,-1e9]);
  return Array.from({length:hi-lo+1},(_,q)=>{const raw=2*k+lo+q; return {index:((raw%n)+n)%n, wrapped:raw<0||raw>=n};});
}
// Weight of every sample in coefficient (j,k,part), from the bank applied to unit impulses.
function exWeights(kind, N, J, sel) {
  return Array.from({length:N},(_,i)=>{const e=Array(N).fill(0); e[i]=1; const r=filterBank(e,kind,J,'triangular');
    return (sel.part==='a'?r.approximations:r.details)[sel.j-1][sel.k];});
}
function pyramidSVG(kind, xs, res, sel, weights) {
  const bank=exBanks[kind](), N=xs.length, J=res.details.length, BW=62, BH=36, rowY=j=>14+j*80;
  const centre=bank.analysis[0].start+(bank.analysis[0].taps.length-1)/2;
  const cxS=i=>115+85*i, cx=(j,k)=>cxS(k*2**j+centre*(2**j-1));
  const hot=new Set(), lit=new Set();
  if (sel.j===0) {
    let fed=new Set([sel.k]);
    for (let j=1;j<=J;j++) {
      const n=N/2**(j-1), next=new Set();
      for (let k=0;k<n/2;k++) if (exInputs(bank,j,k,n).some(q=>fed.has(q.index))) {next.add(k); hot.add('a-'+j+'-'+k); hot.add('d-'+j+'-'+k); lit.add(j+'-'+k);}
      fed=next;
    }
  } else {
    lit.add(sel.j+'-'+sel.k);
    for (const q of exInputs(bank,sel.j,sel.k,N/2**(sel.j-1))) hot.add(sel.j===1?'s-'+q.index:'a-'+(sel.j-1)+'-'+q.index);
  }
  const selKey=sel.j===0?'s-'+sel.k:sel.part+'-'+sel.j+'-'+sel.k, wmax=weights?Math.max(...weights.map(Math.abs)):1;
  const box=(key,x,y,name,value,data,extra='')=>{
    const cls=key===selKey?'sel':hot.has(key)?'hot':'';
    let style='';
    if (weights&&key[0]==='s'&&key!==selKey) {const w=weights[Number(key.slice(2))]; if(Math.abs(w)>1e-12) style=' style="fill:'+(w>0?'rgba(25,117,88,':'rgba(192,120,57,')+(0.12+0.5*Math.abs(w)/wmax).toFixed(2)+')"';}
    const attrs=data?' data-pyr="'+data+'" tabindex="0" role="button" aria-pressed="'+(key===selKey)+'"':'';
    return '<g class="pbox '+key[0]+' '+cls+extra+'"'+attrs+' aria-label="'+name+' = '+f2(value)+'"><rect x="'+(x-BW/2)+'" y="'+y+'" width="'+BW+'" height="'+BH+'" rx="5"'+style+'/>'+
      '<text x="'+x+'" y="'+(y+12)+'" class="pname">'+name+'</text><text x="'+x+'" y="'+(y+28)+'" class="pval">'+f2(value)+'</text></g>';
  };
  let out='';
  for (let j=1;j<=J;j++) for (let k=0;k<N/2**j;k++) {
    const top=rowY(j), join=top-12, on=lit.has(j+'-'+k);
    for (const q of exInputs(bank,j,k,N/2**(j-1))) {
      if (q.wrapped&&!on) continue;
      const fx=j===1?cxS(q.index):cx(j-1,q.index)-34, fy=rowY(j-1)+BH;
      out+='<path class="plink'+(on?' on':'')+(q.wrapped?' wrap':'')+'" d="M'+fx+' '+fy+'L'+cx(j,k)+' '+join+'"/>';
    }
    out+='<path class="plink'+(on?' on':'')+'" d="M'+cx(j,k)+' '+join+'L'+(cx(j,k)-34)+' '+top+'M'+cx(j,k)+' '+join+'L'+(cx(j,k)+34)+' '+top+'"/>';
  }
  xs.forEach((v,i)=>{out+=box('s-'+i,cxS(i),rowY(0),'x['+i+']',v,'0-'+i+'-s');
    if (weights&&Math.abs(weights[i])>1e-12) out+='<text x="'+cxS(i)+'" y="'+(rowY(0)+BH+11)+'" class="pweight">×'+f3(weights[i])+'</text>';});
  for (let j=1;j<=J;j++) for (let k=0;k<N/2**j;k++) {
    out+=box('a-'+j+'-'+k,cx(j,k)-34,rowY(j),'a'+subDigits(j)+'['+k+']',res.approximations[j-1][k],j+'-'+k+'-a');
    out+=box('d-'+j+'-'+k,cx(j,k)+34,rowY(j),'d'+subDigits(j)+'['+k+']',res.details[j-1][k],j+'-'+k+'-d');
  }
  // Synthesis row: what the bank returns from all coefficients above.
  const ry=rowY(J+1)+6;
  out+='<line x1="70" x2="780" y1="'+(ry-14)+'" y2="'+(ry-14)+'" class="psep"/>';
  res.reconstruction.forEach((v,i)=>{out+=box('r-'+i,cxS(i),ry,'x̂['+i+']',v,'',Math.abs(v-xs[i])>1e-9?' bad':' good');});
  const labels=[tr('samples','отсчёты')].concat(Array.from({length:J},(_,j)=>tr('level','уровень')+' '+(j+1)));
  out+=labels.map((l,j)=>'<text x="4" y="'+(rowY(j)+22)+'" class="plabel">'+l+'</text>').join('')+'<text x="4" y="'+(ry+22)+'" class="plabel">'+tr('synthesis','синтез')+'</text>';
  return '<svg class="pyramid" viewBox="0 0 790 '+(ry+BH+6)+'" role="group" aria-label="'+(kind==='haar'?tr('Haar pyramid','Пирамида Хаара'):tr('Beg–Aamir pyramid','Пирамида Бега–Аамира'))+'">'+out+'</svg>';
}
// Text for the selection in one pyramid; every number comes from filterBank.
function pyramidText(kind, xs, res, sel, weights) {
  const bank=exBanks[kind](), N=xs.length, J=res.details.length, name=(p,j,k)=>p+subDigits(j)+'['+k+']', n=v=>f2(v).replace(/\.00$/,'');
  if (sel.j===0) {
    const i=sel.k, parts=[];
    let fed=new Set([i]);
    for (let j=1;j<=J;j++) {const m=N/2**(j-1), next=[];
      for (let k=0;k<m/2;k++) if (exInputs(bank,j,k,m).some(q=>fed.has(q.index))) next.push(k);
      parts.push(tr('level','уровень')+' '+j+': k = '+next.join(', ')); fed=new Set(next);}
    const role=kind==='haar'?tr('is paired with','образует пару с')+' x['+(i^1)+'] = '+n(xs[i^1]):i%2===0?tr('is the centre of a₁['+i/2+']','— центр a₁['+i/2+']'):tr('is a neighbour of two centres, x['+((i+N-1)%N)+'] and x['+((i+1)%N)+']','— сосед двух центров, x['+((i+N-1)%N)+'] и x['+((i+1)%N)+']');
    return 'x['+i+'] = '+n(xs[i])+' '+role+'. '+tr('It feeds','Он входит в')+' '+parts.join(' · ');
  }
  const {j,k}=sel, prev=j===1?xs:res.approximations[j-2], m=prev.length, inName=q=>j===1?'x['+q+']':name('a',j-1,q);
  const a=res.approximations[j-1][k], d=res.details[j-1][k], ins=exInputs(bank,j,k,m).map(q=>q.index);
  let lines;
  if (kind==='haar') {
    const [p,q]=ins;
    lines=[name('a',j,k)+' = ('+inName(p)+' + '+inName(q)+')/√2 = ('+n(prev[p])+' + '+n(prev[q])+')/√2 = '+f2(a),
      name('d',j,k)+' = ('+inName(p)+' − '+inName(q)+')/√2 = ('+n(prev[p])+' − '+n(prev[q])+')/√2 = '+f2(d)];
  } else {
    const [l,c,r]=ins, mean='('+inName(l)+' + '+inName(r)+')/2', mv='('+n(prev[l])+' + '+n(prev[r])+')/2';
    lines=[name('a',j,k)+' = ('+inName(c)+' + '+mean+')/√2 = ('+n(prev[c])+' + '+mv+')/√2 = '+f2(a),
      name('d',j,k)+' = ('+inName(c)+' − '+mean+')/√2 = ('+n(prev[c])+' − '+mv+')/√2 = '+f2(d)];
  }
  const used=weights.map((w,i)=>[i,w]).filter(([,w])=>Math.abs(w)>1e-12), total=weights.reduce((t,w)=>t+w,0);
  lines.push(tr('Weights on the samples','Веса на отсчётах')+' ('+name(sel.part,j,k)+'): '+used.map(([i,w])=>'x['+i+']·'+(w<0?'('+f3(w)+')':f3(w))).join(' + ')+' · '+used.length+' '+tr('of','из')+' '+N+' '+tr('samples','отсчётов')+' · Σw = '+f3(total)+
    (sel.part==='a'?' = (√2)'+(j>1?'^'+j:'')+' → '+tr('a weighted local average','взвешенное локальное среднее'):' → '+tr('constants cancel','константы сокращаются')));
  return lines.join('<br>');
}
// Haar pair versus the Beg–Aamir triangular neighbourhood for detail d1[k].
function pairFigure(xs, k) {
  const N=xs.length, at=i=>xs[((i%N)+N)%N], P=i=>34+40*(i+1);
  const vals=Array.from({length:N+2},(_,i)=>at(i-1)), lo=Math.min(0,...vals), hi=Math.max(0,...vals), Y=v=>132-(v-lo)/((hi-lo)||1)*104;
  const c=2*k, mean=(at(c-1)+at(c+1))/2;
  let g='<line x1="16" x2="410" y1="'+Y(0)+'" y2="'+Y(0)+'" class="axis"/>';
  g+='<rect x="'+(P(c)-16)+'" y="16" width="'+(P(c+1)-P(c)+32)+'" height="124" rx="5" class="haarpair"/>';
  for (let i=-1;i<=N;i++) {
    const ghost=i<0||i>=N, role=i===c?'centre':i===c+1||i===c-1?'nb':'';
    g+='<line x1="'+P(i)+'" x2="'+P(i)+'" y1="'+Y(0)+'" y2="'+Y(at(i))+'" class="st '+role+(ghost?' ghost':'')+'"/><circle cx="'+P(i)+'" cy="'+Y(at(i))+'" r="3.4" class="st '+role+(ghost?' ghost':'')+'"/>';
    g+='<text x="'+P(i)+'" y="160" class="tick">'+(ghost?'('+(((i%N)+N)%N)+')':i)+'</text>';
    if(Math.abs(i-c)<=1) g+='<text x="'+P(i)+'" y="'+(Y(at(i))-8)+'" class="val">'+f2(at(i)).replace(/\.00$/,'')+'</text>';
  }
  g+='<line x1="'+(P(c-1)-8)+'" x2="'+(P(c+1)+8)+'" y1="'+Y(mean)+'" y2="'+Y(mean)+'" class="meanline"/>';
  g+='<line x1="'+(P(c)+10)+'" x2="'+(P(c+1)+8)+'" y1="'+Y(at(c+1))+'" y2="'+Y(at(c+1))+'" class="haarref"/>';
  g+='<line x1="'+(P(c)-7)+'" x2="'+(P(c)-7)+'" y1="'+Y(mean)+'" y2="'+Y(at(c))+'" class="arrow ba"/>';
  g+='<line x1="'+(P(c)+7)+'" x2="'+(P(c)+7)+'" y1="'+Y(at(c+1))+'" y2="'+Y(at(c))+'" class="arrow haar"/>';
  return '<svg class="pairfig" viewBox="0 0 420 170" role="img" aria-label="'+tr('Haar pair and triangular neighbourhood','Пара Хаара и треугольная окрестность')+'">'+g+'</svg>';
}
function drawDWTExample() {
  const xs=state.exSamples, J=Math.min(3,Math.max(1,state.exLevels)), N=xs.length;
  if (state.exSel.j>J) state.exSel={j:J,k:state.exSel.k*2**(state.exSel.j-J)>>0,part:state.exSel.part};
  const sel=state.exSel;
  for (const [kind,box,textId] of [['haar','dwtPyramid','dwtPyramidText'],['fuzzy','dwtPyramidFuzzy','dwtFuzzyText']]) {
    const res=filterBank(xs,kind,J,'triangular'), weights=sel.j>0?exWeights(kind,N,J,sel):null;
    $(box).innerHTML=pyramidSVG(kind,xs,res,sel,weights);
    $(textId).innerHTML=pyramidText(kind,xs,res,sel,weights)+'<br>'+tr('Synthesis','Синтез')+': ‖x − x̂‖/‖x‖ = '+relError(res.error);
    if (kind==='fuzzy') {
      const odd=xs.map((_,i)=>i).filter(i=>i%2), even=xs.map((_,i)=>i).filter(i=>i%2===0);
      const evenOK=even.every(i=>Math.abs(res.reconstruction[i]-xs[i])<1e-9), oddBad=odd.filter(i=>Math.abs(res.reconstruction[i]-xs[i])>1e-9);
      const inner=oddBad.filter(i=>i>=2&&i<=N-3), ex=inner.length?inner[0]:oddBad[0];
      $('dwtFuzzyLoss').innerHTML=(J===1?tr('Where the information goes: with one level the even samples come back exactly'+(evenOK?'':' (here not all)')+', but every odd sample is replaced by a triangular average of the odd samples around it, x̂[n] = (x[n−2] + 2·x[n] + x[n+2])/4.','Куда уходит информация: при одном уровне чётные отсчёты возвращаются точно'+(evenOK?'':' (здесь не все)')+', а каждый нечётный отсчёт заменяется треугольным средним соседних нечётных: x̂[n] = (x[n−2] + 2·x[n] + x[n+2])/4.')+
        (ex!==undefined?' '+tr('For example','Например')+', x̂['+ex+'] = ('+f2(xs[(ex+N-2)%N])+' + 2·'+f2(xs[ex])+' + '+f2(xs[(ex+2)%N])+')/4 = '+f2(res.reconstruction[ex])+' '+tr('instead of','вместо')+' '+f2(xs[ex])+'.':''):
        tr('Where the information goes: at every level the odd positions are smoothed in the same way, so the errors add up; red boxes in the synthesis row differ from the input. Set Levels to 1 to see the rule for one level.','Куда уходит информация: на каждом уровне нечётные позиции сглаживаются так же, и ошибки накапливаются; красные блоки в строке синтеза отличаются от входа. Поставьте «Уровни» = 1, чтобы увидеть правило для одного уровня.'))+
        (J===1&&oddBad.length&&!inner.length?' '+tr('Inside the series the odd samples already equal that average (a straight line), so only the edges differ: the periodic wrap joins x['+(N-1)+'] to x[0] and creates a jump.','Внутри ряда нечётные отсчёты уже равны этому среднему (прямая), поэтому отличаются только края: периодическое продолжение соединяет x['+(N-1)+'] с x[0] и создаёт скачок.'):'')+
        (oddBad.length===0?' '+tr('With these samples nothing is lost: the odd samples already equal the triangular average of their odd neighbours (for example, a straight line).','С этими отсчётами ничего не теряется: нечётные отсчёты уже равны треугольному среднему нечётных соседей (например, на прямой).'):'');
    }
  }
  // Comparison at level 1: the pair under the selection.
  const k1=sel.j===0?sel.k>>1:sel.k*2**(sel.j-1), c=2*k1, at=i=>xs[((i%N)+N)%N];
  const haar=coefficientContributions(xs,waveletBank('haar').analysis[1],k1).sum;
  const ba=coefficientContributions(xs,waveletBank('fuzzy','triangular').analysis[1],k1).sum;
  const mean=(at(c-1)+at(c+1))/2, v=f2, n=t=>v(t).replace(/\.00$/,'');
  $('dwtPairFig').innerHTML=pairFigure(xs,k1);
  $('dwtPairText').innerHTML=
    '<p><i class="swatch" style="background:'+OW+'"></i><b>'+tr('Haar','Хаар')+'</b> · d₁['+k1+'] = (x['+c+'] − x['+(c+1)+'])/√2 = ('+n(at(c))+' − '+n(at(c+1))+')/√2 = <b>'+f3(haar)+'</b><br>'+
      tr('How different is '+n(at(c))+' from '+n(at(c+1))+'?','Насколько '+n(at(c))+' отличается от '+n(at(c+1))+'?')+'</p>'+
    '<p><i class="swatch" style="background:'+FZ+'"></i><b>'+tr('Beg–Aamir, triangular','Бег–Аамир, треугольный')+'</b> · d₁['+k1+'] = (x['+c+'] − (x['+(c-1)+'] + x['+(c+1)+'])/2)/√2 = ('+n(at(c))+' − ('+n(at(c-1))+' + '+n(at(c+1))+')/2)/√2 = <b>'+f3(ba)+'</b><br>'+
      tr('How much does '+n(at(c))+' differ from the average of its two neighbours, '+n(at(c-1))+' and '+n(at(c+1))+' (= '+n(mean)+')?','Насколько '+n(at(c))+' отличается от среднего двух соседей, '+n(at(c-1))+' и '+n(at(c+1))+' (= '+n(mean)+')?')+'</p>'+
    '<p class="pair-note">'+tr('Approximations follow the same logic','Аппроксимации устроены так же')+': '+tr('Haar','Хаар')+' a₁['+k1+'] = ('+n(at(c))+' + '+n(at(c+1))+')/√2 = '+f3(coefficientContributions(xs,waveletBank('haar').analysis[0],k1).sum)+' ('+tr('pair average','среднее пары')+' · √2), Beg–Aamir a₁['+k1+'] = ('+n(at(c))+' + '+n(mean)+')/√2 = '+f3(coefficientContributions(xs,waveletBank('fuzzy','triangular').analysis[0],k1).sum)+' ('+tr('centre and neighbour mean','центр и среднее соседей')+').</p>'+
    '<p class="pair-note">'+tr('Hence the different numbers for one signal','Отсюда разные числа для одного сигнала')+': '+f3(haar)+' '+tr('and','и')+' '+f3(ba)+'. '+
      tr('In Haar, x['+(c-1)+'] = '+n(at(c-1))+' belongs to the previous pair (x['+(c-2)+'], x['+(c-1)+']) and is never compared with '+n(at(c))+'.','У Хаара x['+(c-1)+'] = '+n(at(c-1))+' принадлежит предыдущей паре (x['+(c-2)+'], x['+(c-1)+']) и никогда не сравнивается с '+n(at(c))+'.')+
      (k1===0?' '+tr('At k = 0 the left neighbour wraps around periodically: x[−1] = x['+(N-1)+'].','При k = 0 левый сосед берётся периодически: x[−1] = x['+(N-1)+'].'):'')+
      ' <a href="#fuzzy">'+tr('Beg–Aamir bank in detail','Банк Бега–Аамира подробнее')+' →</a></p>';
}
function dwtSeries() {
  if (state.dwtSeries==='usdrub'&&rates) return rates.close.slice(-1024).map(Math.log);
  return fuzzyTimeSeries(state.dwtSeries==='usdrub'?'seasonal':state.dwtSeries);
}
function drawDWT() {
  drawDWTExample();
  const x=dwtSeries(), N=x.length, J=state.dwtLevels, kind=state.dwtWavelet, res=filterBank(x,kind,J);
  const unitName=state.dwtSeries==='usdrub'&&rates?tr('weeks','нед.'):tr('samples','отсч.');
  const row=Math.min(Math.max(state.dwtRow,1),J+1), t=Math.min(Math.max(state.dwtT,0),N-1);
  state.dwtRow=row; state.dwtT=t;
  const rs=document.querySelector('[data-value="dwtRow"]'); if(rs){rs.max=J+1; rs.value=row;}
  const rowName=r=>r<=J?'d'+subDigits(r):'a'+subDigits(J);
  const out=document.querySelector('[data-output="dwtRow"]'); if(out) out.value=rowName(row);
  const rows=[...res.details.map((d,j)=>({label:'d'+(j+1),values:d})),{label:'a'+J,values:res.approx}];
  const canvas=$('dwt-tiling'); canvas.style.height=(56+8+22+(J+1)*24)+'px';
  tiling(canvas,rows,{series:x,cursor:t,selected:row-1});
  const lev=Math.min(row,J), width=2**lev, k=Math.floor(t/width), value=rows[row-1].values[k];
  const zero=v=>v.map(()=>0), zd=res.details.map(zero);
  const only=(arr,i)=>arr.map((v,q)=>q===i?v:0);
  const single=row<=J?dwtSynthesize(zero(res.approx),zd.map((d,j)=>j===row-1?only(res.details[j],k):d),kind):dwtSynthesize(only(res.approx,k),zd,kind);
  const comp=row<=J?dwtSynthesize(zero(res.approx),zd.map((d,j)=>j===row-1?res.details[j]:d),kind):dwtSynthesize(res.approx,zd,kind);
  const from=k*width, to=(k+1)*width-1, win=Math.min(N,Math.max(32,8*width));
  const w0=Math.max(0,Math.min(N-win,Math.round((from+to)/2-win/2))), idx=Array.from({length:win},(_,i)=>w0+i);
  sequence($('dwt-coef'),[idx.map(i=>comp[i]),idx.map(i=>single[i])],tr('Sample','Отсчёт'),amp(),{labels:idx.map(String),band:[from-w0,to-w0],colors:[FZ,OW]});
  sequence($('dwt-component'),row<=J?[comp]:[x,comp],tr('Sample','Отсчёт'),amp(),{band:[from,to],colors:row<=J?[FZ]:[INK,FZ]});
  const support=single.filter(v=>Math.abs(v)>1e-12).length;
  const band=row<=J?tr('periods ≈ ','периоды ≈ ')+2**lev+'–'+2**(lev+1)+' '+unitName:tr('periods longer than ≈ ','периоды длиннее ≈ ')+2**(J+1)+' '+unitName;
  $('dwtTileTag').textContent=waveletNames()[kind]+' · J = '+J;
  $('dwtTileText').textContent=rowName(row)+'['+k+'] = '+f3(value)+' · '+tr('tile','плитка')+' t = '+from+'…'+to+' ('+width+' '+unitName+') · '+band+' · '+tr('cursor','курсор')+' t = '+t;
  $('dwtCone').textContent=tr('Coefficients covering t = ','Коэффициенты над t = ')+t+': '+rows.map((r,ri)=>{const q=Math.floor(t/2**Math.min(ri+1,J));return r.label+'['+q+'] = '+f3(r.values[q]);}).join(' · ');
  $('dwtCoefText').textContent=tr('The selected coefficient alone is non-zero on ','Один выбранный коэффициент отличен от нуля на ')+support+' '+unitName+' ('+tr('tile','плитка')+' '+width+') · max |c·ψ| = '+f3(Math.max(...single.map(Math.abs)));
  const comps=rows.map((_,ri)=>ri<J?dwtSynthesize(zero(res.approx),zd.map((d,j)=>j===ri?res.details[j]:d),kind):dwtSynthesize(res.approx,zd,kind));
  const additive=Math.max(...x.map((v,i)=>Math.abs(comps.reduce((s,c)=>s+c[i],0)-v)));
  const variance=v=>{const m=v.reduce((s,a)=>s+a,0)/v.length;return v.reduce((s,a)=>s+(a-m)**2,0)/v.length;};
  $('dwtCompText').textContent=(row<=J?'D':'A')+subDigits(lev)+': var = '+f3(variance(comp))+' ('+percent(variance(comp)/variance(x))+' '+tr('of var(x)','от var(x)')+') · max |ΣD + A − x| = '+additive.toExponential(1);
  const energies=rows.map(r=>r.values.reduce((s,v)=>s+v*v,0)), total=energies.reduce((s,v)=>s+v,0);
  $('dwt-energy').style.height='150px';
  bars($('dwt-energy'),energies.map(e=>[100*e/total]),rows.map(r=>r.label),tr('% of energy','% энергии'),{colors:[OW]});
  $('dwtEnergyText').textContent=rows.map((r,i)=>r.label+' '+percent(energies[i]/total)).join(' · ')+' · ‖c‖²/‖x‖² = '+res.energyRatio.toFixed(6);
}
// Application pages (image DWT, CT phantom, EEG/ECG, crisp vs fuzzy) live in clinic.js.
const clinic=setupClinic({state,tr,slider,buttons,card,instruction,readout,icon,swatches,group,$,rerender:()=>render()});
pages.push(...clinic.pages); Object.assign(paths, clinic.icons);
const views={...clinic.views,explore:overview,dft:dftView,stack:()=>source()+stackPanel(tr,state.source==='eeg'),scales:scaleView,dwt:dwtView,fuzzy:fuzzyView,ica:icaView,filter:filterView,hilbert:hilbertView,detrend:detrendView,theory:()=>theoryPage(tr)};
function navigation() {
  const titles=names();
  const groups=[[tr('Analysis','Анализ'),['explore','dft','stack','dwt','image','scales','scalefreq','fuzzy','crisp','ica']],[tr('Applications','Приложения'),['biosignals','medical']],[tr('Signal processing','Обработка сигналов'),['filter','hilbert','detrend']],[tr('Reference','Справка'),['theory']]];
  $('navigation').innerHTML=groups.map(([group,keys])=>'<h2>'+group+'</h2>'+keys.map(k=>'<a class="navlink" href="#'+k+'" '+(page()===k?'aria-current="page"':'')+'>'+icon(k)+titles[k]+'</a>').join('')).join('');
  $('notebook').innerHTML=icon('file')+tr('Source notebook','Исходный ноутбук')+' ↗';
  const notebookFile={dft:'example DFT discrete Fourier transform.ipynb',fuzzy:'example Fuzzy wavelet.ipynb',crisp:'example Fuzzy wavelet.ipynb',dwt:'example DWT discrete wavelet transform.ipynb',image:'example DWT discrete wavelet transform.ipynb'}[page()]||'wavelets-CWT-DWT-for-EEG-ECG.ipynb';
  $('notebook').href='https://github.com/D2718281828nis/Math-Wavelets_fundamentals/blob/main/'+encodeURI(notebookFile);
  $('toplabel').textContent=tr('Signal processing laboratory','Лаборатория обработки сигналов');
  $('en').setAttribute('aria-pressed',lang==='en');$('ru').setAttribute('aria-pressed',lang==='ru');
}
function render() {
  if (page()==='stack' && !sourceChosen && eeg) {state.source='eeg'; sourceChosen=true;}
  document.documentElement.lang=lang;navigation();
  const k=page();document.title=names()[k]+' · Wavelet Lab';
  $('main').innerHTML='<header class="hero"><canvas aria-hidden="true" id="art"></canvas><p class="eyebrow">'+tr('Wavelet laboratory','Вейвлет-лаборатория')+'</p><h1>'+names()[k]+'</h1><p>'+subtitles()[k]+'</p></header>'+
    (eegError?'<p class="notice">'+tr('The EEG excerpt could not be loaded.','Не удалось загрузить фрагмент ЭЭГ.')+' <button class="linkbtn" id="retry">'+tr('Retry','Повторить')+'</button></p>':'')+views[k]();
  if($('retry')) $('retry').onclick=loadEEG;
  draw();renderMath();
}
function renderMath() {
  if(page()==='theory' && window.MathJax?.typesetPromise)
    window.MathJax.typesetPromise([$('main')]).catch(error=>console.error('MathJax:',error));
}
function power(x, mother = 'morl') {
  const key=[state.source,state.freq,state.channel,mother].join('/');
  if(key!==cachedKey) {
    cachedPower=cwtPower(x, mother);
    cachedPeak=Math.max(...cachedPower.slice(2).map(r=>Math.max(...r)),1e-12);
    cachedKey=key;
  }
  return {rows: cachedPower, reference: cachedPeak};
}
function corr(a,b) {
  const ma=a.reduce((x,y)=>x+y)/a.length, mb=b.reduce((x,y)=>x+y)/b.length;
  const x=a.map(v=>v-ma),y=b.map(v=>v-mb);
  return Math.abs(x.reduce((sum,v,i)=>sum+v*y[i],0)/(a.length*rms(x)*rms(y)));
}
function drawICA() {
  const model=state.icaSource==='model';
  const s1=Array.from({length:size},(_,i)=>Math.sin(2*Math.PI*7*i/rate));
  const s2=s1.map((_,i)=>Number((i*3/rate)%1<.19)-.19);
  const mixed=model?[s1.map((v,i)=>v+state.mix*s2[i]),s2.map((v,i)=>v-.7*state.mix*s1[i])]:[eeg.channels['Fp1-G2'],eeg.channels['O1-G2']];
  const {components,converged}=fastICA(mixed);
  lines($('mixed'),mixed,4,time(),amp());lines($('components'),components,4,time(),tr('Standardized','Станд. ед.'));
  let summary=converged?tr('FastICA converged.','FastICA сошёлся.'):tr('Iteration limit reached.','Достигнут предел итераций.');
  if(model) {
    lines($('originals'),[s1,s2],4,time(),amp());
    const best=Math.max((corr(s1,components[0])+corr(s2,components[1]))/2,(corr(s1,components[1])+corr(s2,components[0]))/2);
    summary+=' '+tr('Mean matched |correlation|','Средний модуль корреляции после сопоставления')+' = '+best.toFixed(3);
  }
  $('fit').textContent=summary;
}
function drawDFT() {
  const n=state.dftN,x=dftExample(state.dftExample,n,state.dftFreq1,state.dftFreq2);
  const result=dft(x,state.dftWindow),duration=n/rate;
  const input=state.dftWindow==='hann'?[x,result.windowed]:[x];
  lines($('dft-input'),input,duration,time(),amp(),{includeEndpoint:false});
  stems($('dft-amplitude'),result.amplitude,rate/2,tr('Frequency (Hz)','Частота (Гц)'),amp(),{positive:true,includeEndpoint:true});
  const strongest=result.amplitude.indexOf(Math.max(...result.amplitude));
  $('dftPeak').textContent=tr('Strongest bin','Максимум спектра')+' · '+result.frequencies[strongest].toFixed(2)+' '+hz()+' · |X| = '+result.amplitude[strongest].toFixed(3);
  const threshold=Math.max(...result.amplitude)*1e-3;
  stems($('dft-phase'),result.phase.map((v,i)=>result.amplitude[i]<threshold?0:v),rate/2,tr('Frequency (Hz)','Частота (Гц)'),tr('Phase (rad)','Фаза (рад)'),{includeEndpoint:true});
  lines($('dft-complex'),[result.re.slice(0,n/2+1),result.im.slice(0,n/2+1)],rate/2,tr('Frequency (Hz)','Частота (Гц)'),tr('Coefficient','Коэффициент'),{includeEndpoint:true});
  const restored=inverseDFT(result.re,result.im);
  const reconstructionError=Math.max(...restored.map((v,i)=>Math.abs(v-result.windowed[i])));
  const timeEnergy=result.windowed.reduce((sum,v)=>sum+v*v,0);
  const frequencyEnergy=result.re.reduce((sum,v,i)=>sum+v*v+result.im[i]*result.im[i],0)/n;
  const parsevalError=Math.abs(timeEnergy-frequencyEnergy)/Math.max(timeEnergy,1e-12);
  $('dftStats').textContent='Δf = '+(rate/n).toFixed(3)+' '+hz()+' · '+tr('Nyquist','Найквист')+' = '+rate/2+' '+hz()+' · '+tr('inverse DFT max error','макс. ошибка обратного DFT')+' = '+reconstructionError.toExponential(2)+' · '+tr('Parseval relative error','отн. ошибка Парсеваля')+' = '+parsevalError.toExponential(2);
}
const percent = v => (100*v).toFixed(v < 0.001 ? 3 : 1)+'%';
const sci = v => v < 1e-3 ? v.toExponential(1) : v.toFixed(4);
function compareTable(head, rows) {
  return '<table class="compare"><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(r=>'<tr>'+r.map((c,i)=>i?'<td class="num">'+c+'</td>':'<th scope="row">'+c+'</th>').join('')+'</tr>').join('')+'</tbody></table>';
}
// Fixed-point number with a true minus sign; −0.0000 is shown as 0.0000.
const f4 = v => {const t=v.toFixed(4); return (/^-0\.0+$/.test(t)?t.slice(1):t).replace('-','−');};
const offsetLabel = o => o===0?'2k':'2k'+(o>0?'+':'−')+Math.abs(o);
const relError = e => e===0?'0 ('+tr('exact','точно')+')':e<1e-12?e.toExponential(1)+' ('+tr('≈ machine precision','≈ машинная точность')+')':(100*e).toFixed(e<0.01?3:1)+'%';
// Four-step diagram of one level-1 coefficient: input → filters → ↓2 → synthesis.
// Every number comes from filterTerms, the same routine analysisStep uses.
function bankDiagram(x, bank, k, rec, symbols, color) {
  const n=x.length, [low,high]=bank.analysis, wrapN=i=>((i%n)+n)%n;
  const span=f=>[f.start,f.start+f.taps.length-1];
  const lo=Math.min(span(low)[0],span(high)[0]), hi=Math.max(span(low)[1],span(high)[1]);
  const W=Array.from({length:hi-lo+3},(_,i)=>lo-1+i);
  const used=new Set(W.filter(o=>[low,high].some(f=>o>=f.start&&o<f.start+f.taps.length)));
  const tap=(f,o)=>o>=f.start&&o<f.start+f.taps.length?f.taps[o-f.start]:null;
  const P=W.length, px=i=>18+i*(206/(P-1)), few=P<=7;
  const svg=(body,label)=>'<svg viewBox="0 0 240 150" role="img" aria-label="'+label+'">'+body+'</svg>';
  const t=(x,y,str,cls='',anchor='middle')=>'<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+anchor+'" class="'+cls+'">'+str+'</text>';
  const stem=(x,y0,y,cls,r=2.6)=>'<line x1="'+x.toFixed(1)+'" y1="'+y0+'" x2="'+x.toFixed(1)+'" y2="'+y.toFixed(1)+'" class="'+cls+'"/><circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+r+'" class="'+cls+'"/>';
  const ticks=y=>W.map((o,i)=>t(px(i),y,o===0?'2k':(o>0?'+':'−')+Math.abs(o),o===0?'tick key':'tick')).join('');
  // 1 · input window
  const xs=W.map(o=>x[wrapN(2*k+o)]), xm=Math.max(...xs.map(Math.abs),1e-9);
  const wl=Math.max(...low.taps.map(Math.abs));
  let b1='<line x1="10" y1="74" x2="232" y2="74" class="axis"/>';
  W.forEach((o,i)=>{ if(used.has(o)) b1+='<rect x="'+(px(i)-7).toFixed(1)+'" y="16" width="14" height="116" rx="3" class="pick"/>'; });
  b1+='<polyline class="member" points="'+low.taps.map((w,i)=>px(W.indexOf(low.start+i)).toFixed(1)+','+(74-w/wl*44).toFixed(1)).join(' ')+'"/>';
  W.forEach((o,i)=>{ const y=74-xs[i]/xm*44; b1+=stem(px(i),74,y,used.has(o)?'on':'off',used.has(o)?3.2:2.4);
    if(few&&used.has(o)) b1+=t(px(i),xs[i]>=0?y-7:y+13,f4(xs[i]).replace(/0+$/,'').replace(/\.$/,''),'val'); });
  b1+=ticks(145)+t(4,10,'x[n]','lab','start')+t(236,10,'2k = '+2*k,'lab','end');
  // 2 · weights of both channels
  const wm=Math.max(...low.taps.map(Math.abs),...high.taps.map(Math.abs));
  let b2='';
  [[low,40,symbols[0]],[high,108,symbols[1]]].forEach(([f,mid,name])=>{
    b2+='<line x1="10" y1="'+mid+'" x2="232" y2="'+mid+'" class="axis"/>'+t(4,mid-26,name,'lab','start');
    W.forEach((o,i)=>{ const w=tap(f,o); if(w===null) return; const y=mid-w/wm*24;
      b2+=stem(px(i),mid,y,w>=0?'pos':'neg'); if(f.taps.length<=5) b2+=t(px(i),w>=0?y-6:y+12,f4(w).slice(0,w<0?6:5),'val'); });
  });
  b2+=ticks(145);
  // 3 · filter output at every m, decimation keeps m = 2k
  const M=Array.from({length:9},(_,i)=>i-4), mx=i=>18+i*(206/8);
  const u=[low,high].map(f=>M.map(m=>filterTerms(x,f,2*k+m).sum));
  const um=Math.max(...u.flat().map(Math.abs),1e-9);
  const sums=[coefficientContributions(x,low,k).sum,coefficientContributions(x,high,k).sum];
  let b3='';
  [[0,40,'a₁[k]'],[1,108,'d₁[k]']].forEach(([c,mid,name])=>{
    b3+='<line x1="10" y1="'+mid+'" x2="232" y2="'+mid+'" class="axis"/>'+t(4,mid-26,name+' = '+f4(sums[c]),'lab key','start');
    M.forEach((m,i)=>{ const y=mid-u[c][i]/um*22, kept=m%2===0;
      b3+=stem(mx(i),mid,y,(kept?'kept':'drop')+(m===0?' sel':''),m===0?3.6:2.6); });
  });
  b3+=M.map((m,i)=>t(mx(i),145,m===0?'2k':(m%2?'×':(m>0?'+':'−')+Math.abs(m)),m===0?'tick key':'tick')).join('');
  // 4 · one-level synthesis on the same window
  const rs=W.map(o=>rec[wrapN(2*k+o)]), rm=Math.max(xm,...rs.map(Math.abs),1e-9);
  let b4='<line x1="10" y1="74" x2="232" y2="74" class="axis"/>';
  W.forEach((o,i)=>{ b4+=stem(px(i)-2.5,74,74-xs[i]/rm*44,'off',2.4)+'<circle cx="'+(px(i)+2.5).toFixed(1)+'" cy="'+(74-rs[i]/rm*44).toFixed(1)+'" r="3.2" fill="'+color+'"/>'; });
  b4+=ticks(145)+t(4,10,'x̂[2k] = '+f4(rec[wrapN(2*k)]),'lab','start')+t(236,10,'x[2k] = '+f4(x[wrapN(2*k)]),'lab','end');
  const synth=symbols[0]==='Ã'?'U(a₁)∗A + U(d₁)∗Af':'U(a₁)∗'+symbols[0].replace('̃','')+' + U(d₁)∗'+symbols[1].replace('̃','')+' ('+tr('synthesis filters','фильтры синтеза')+')';
  const panel=(no,title,body,note)=>'<figure class="flow-panel"><figcaption><b>'+no+'</b> '+title+'</figcaption>'+body+'<p>'+note+'</p></figure>';
  return {used:[...used].sort((a,b)=>a-b), sums, W,
    html:panel(1,tr('Input samples','Входные отсчёты'),svg(b1,tr('Input samples around 2k','Входные отсчёты около 2k')),tr('Highlighted samples enter coefficient k. Dashed: low-pass weights.','Выделены отсчёты, входящие в коэффициент k. Пунктир — веса НЧ-фильтра.'))+
      panel(2,tr('Approximation and detail filters','Фильтры аппроксимации и детали'),svg(b2,tr('Filter weights','Веса фильтров')),tr('Green weights are positive, orange negative; height is the magnitude.','Зелёные веса положительны, оранжевые отрицательны; высота — модуль.'))+
      panel(3,tr('Decimation ↓2','Прореживание ↓2'),svg(b3,tr('Filter output and decimation','Выход фильтров и прореживание')),tr('Filter output at every m; ↓2 keeps even m (filled) and drops odd m (×).','Выход фильтра при каждом m; ↓2 оставляет чётные m (закрашены) и отбрасывает нечётные (×).'))+
      panel(4,tr('Reconstruction','Восстановление'),svg(b4,tr('Input and one-level reconstruction','Вход и восстановление по одному уровню')),tr('Grey: x. Coloured: x̂ = '+synth+', one level.','Серый — x, цветной — x̂ = '+synth+', один уровень.'))};
}
function drawFuzzyBank() {
  const x=bankSignal(state.bankSignal,state.fuzzyNoise), p=state.fuzzyStages, shape=state.fuzzyBasis, kind=state.bankCompare;
  const k=Math.min(state.bankK,x.length/2-1), refName=bankNames()[kind];
  const fuzzy=filterBank(x,'fuzzy',p,shape), legall=filterBank(x,'legall',p), ordinary=filterBank(x,kind,p);
  lines($('fuzzy-bank-recon'),[x,fuzzy.reconstruction,x.map((v,i)=>v-fuzzy.reconstruction[i])],2,time(),amp(),{includeEndpoint:true,colors:[INK,FZ,REF]});
  $('fuzzyBankStats').textContent=tr('Relative error ‖x − x̂‖/‖x‖','Отн. ошибка ‖x − x̂‖/‖x‖')+': '+tr('fuzzy','нечёткий')+' '+sci(fuzzy.error)+(kind==='legall'?'':' · 5/3 '+legall.error.toExponential(1))+' · '+refName+' '+ordinary.error.toExponential(1);
  // Diagram of coefficient k for the bank chosen with "Show bank".
  const showFuzzy=state.bankView==='fuzzy', viewKind=showFuzzy?'fuzzy':kind, main=showFuzzy?fuzzy:ordinary;
  const bank=waveletBank(viewKind,shape), one=filterBank(x,viewKind,1,shape);
  const symbols=showFuzzy?['Ã','Ãf']:kind==='legall'?['h̃','g̃']:['h','g'];
  const d=bankDiagram(x,bank,k,one.reconstruction,symbols,showFuzzy?FZ:OW);
  $('bankDiagram').innerHTML=d.html;
  const gen=shape==='gaussian'?tr('Gaussian','Гауссова'):tr('triangular','Треугольная');
  $('bankCaption').innerHTML=showFuzzy?(shape==='gaussian'?tr('The Gaussian membership function defines the weights of neighbouring samples.','Гауссова функция принадлежности задаёт веса соседних отсчётов.'):tr('The triangular membership function defines the weights of neighbouring samples.','Треугольная функция принадлежности задаёт веса соседних отсчётов.'))+' '+tr('After weighting and summing, you get an ordinary number.','После взвешивания и сложения получается обычное число.'):
    refName+': '+tr('the same weighted sum, but the weights are filter taps designed for exact reconstruction, not a membership function.','та же взвешенная сумма, но веса — отводы фильтра, построенного ради точного восстановления, а не функция принадлежности.');
  const [low,high]=bank.analysis, wrapN=i=>((i%x.length)+x.length)%x.length;
  const terms=[low,high].map(f=>coefficientContributions(x,f,k));
  const termAt=(c,o)=>terms[c].terms.find(t=>t.offset===o);
  const cell=(c,o,key)=>{const t=termAt(c,o);return t?f4(t[key]):'—';};
  $('bankFlowTag').textContent=(showFuzzy?tr('Beg–Aamir','Бег–Аамир')+' · '+gen.toLowerCase():refName)+' · k = '+k;
  $('bankTerms').innerHTML=compareTable(['n',tr('Position','Положение'),'x[n]',tr('weight','вес')+' '+symbols[0],tr('product','произведение'),tr('weight','вес')+' '+symbols[1],tr('product','произведение')],
    d.used.map(o=>[String(wrapN(2*k+o)),offsetLabel(o),f4(x[wrapN(2*k+o)]),cell(0,o,'w'),cell(0,o,'product'),cell(1,o,'w'),cell(1,o,'product')])
      .concat([['Σ','','','',d.sums[0]===undefined?'':'<b>a₁[k] = '+f4(d.sums[0])+'</b>','','<b>d₁[k] = '+f4(d.sums[1])+'</b>']]));
  const formula=(name,t)=>name+' = '+t.terms.map(q=>f4(q.w)+'·'+(q.x<0?'('+f4(q.x)+')':f4(q.x))).join(' + ').replace(/\+ −/g,'− ')+' = '+f4(t.sum);
  const ref1=[main.approximations[0][k],main.details[0][k]];
  const delta=Math.max(Math.abs(ref1[0]-terms[0].sum),Math.abs(ref1[1]-terms[1].sum));
  $('bankCheck').innerHTML=formula('a₁['+k+']',terms[0])+'<br>'+formula('d₁['+k+']',terms[1])+'<br>'+
    tr('Participating samples','Участвуют отсчёты')+': '+tr('approximation','аппроксимация')+' '+low.taps.length+', '+tr('detail','деталь')+' '+high.taps.length+', '+tr('together','вместе')+' '+d.used.length+' (n = '+wrapN(2*k+d.used[0])+' … '+wrapN(2*k+d.used.at(-1))+')<br>'+
    tr('Main calculation (filterBank, level 1 of p)','Основной расчёт (filterBank, 1-й уровень из p)')+': a₁ = '+f4(ref1[0])+', d₁ = '+f4(ref1[1])+' · |Δ| = '+(delta===0?'0':delta.toExponential(1))+
    ' · '+tr('one-level error','ошибка одного уровня')+' '+relError(one.error);
  // Level-1 coefficient sequences of both banks with k marked.
  const kTag='k';
  sequence($('bank-approx'),[fuzzy.approximations[0],ordinary.approximations[0]],kTag,'a₁',{highlight:[k],colors:[FZ,OW]});
  sequence($('bank-detail'),[fuzzy.details[0],ordinary.details[0]],kTag,'d₁',{highlight:[k],colors:[FZ,OW]});
  const nz=v=>v.filter(c=>Math.abs(c)>1e-12).length;
  $('bankApprox').textContent='a₁['+k+']: '+tr('Beg–Aamir','Бег–Аамир')+' '+f4(fuzzy.approximations[0][k])+' · '+refName+' '+f4(ordinary.approximations[0][k])+' · '+tr('non-zero','ненулевых')+' '+nz(fuzzy.approximations[0])+' / '+nz(ordinary.approximations[0])+' '+tr('of','из')+' '+x.length/2;
  $('bankDetail').textContent='d₁['+k+']: '+tr('Beg–Aamir','Бег–Аамир')+' '+f4(fuzzy.details[0][k])+' · '+refName+' '+f4(ordinary.details[0][k])+' · '+tr('non-zero','ненулевых')+' '+nz(fuzzy.details[0])+' / '+nz(ordinary.details[0])+' '+tr('of','из')+' '+x.length/2;
  // Segment of 16 samples around 2k after the full p-level round trip.
  const seg=Array.from({length:16},(_,i)=>wrapN(2*k-8+i));
  const pick=v=>seg.map(i=>v[i]);
  sequence($('bank-segment'),[pick(x),pick(fuzzy.reconstruction),pick(ordinary.reconstruction)],'n',amp(),{stem:true,labels:seg.map(String),highlight:[8],colors:[INK,FZ,OW]});
  $('bankSegmentStats').textContent='‖x − x̂‖₂ / ‖x‖₂: '+tr('Beg–Aamir','Бег–Аамир')+' '+relError(fuzzy.error)+' · '+refName+' '+relError(ordinary.error);
  $('bankSegmentTable').innerHTML='<table class="compare seg"><thead><tr><th>n</th>'+seg.map(i=>'<th>'+i+'</th>').join('')+'</tr></thead><tbody>'+
    [['x',x],['x̂ '+tr('B–A','Б–А'),fuzzy.reconstruction],['x̂ '+refName,ordinary.reconstruction]].map(([name,v])=>'<tr><th scope="row">'+name+'</th>'+seg.map(i=>'<td class="num">'+f4(v[i])+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const quiet=state.fuzzyNoise===0, sig=state.bankSignal;
  $('bankLoss').innerHTML=sig==='alternating'?(quiet?tr('At every position 2k the centre sample x[2k] is 0, and the neighbours x[2k−1] = −x[2k+1] enter both Beg–Aamir channels with the same weight, so their contributions cancel. Step 3 shows where the signal was: only at odd m, which ↓2 discards. Both channels yield zeros, nothing reaches the synthesis, x̂ = 0 and the error is 100%. The 5/3 detail filter weights x[2k+1] alone, so its information survives. Now switch to the shifted sequence.','В каждой позиции 2k центральный отсчёт x[2k] равен 0, а соседи x[2k−1] = −x[2k+1] входят в оба канала Бега–Аамира с одинаковым весом, поэтому их вклады взаимно уничтожаются. Шаг 3 показывает, где был сигнал: только при нечётных m, которые ↓2 отбрасывает. Оба канала дают нули, на синтез ничего не попадает, x̂ = 0, ошибка 100%. Фильтр деталей 5/3 взвешивает только x[2k+1], поэтому информация сохраняется. Теперь переключитесь на сдвинутую последовательность.'):tr('Set the noise level to 0 to see the exact cancellation: noise breaks the symmetry x[2k−1] = −x[2k+1].','Установите уровень шума 0, чтобы увидеть точное взаимное уничтожение: шум нарушает симметрию x[2k−1] = −x[2k+1].')):
    sig==='shifted'?(quiet?tr('Same frequency, one sample later: now x[2k] = ±1 sits at the centre of the membership function and its neighbours are 0. The coefficients are no longer zero, so the bank does not lose this signal. The filter bank is not shift-invariant: what survives depends on where the samples fall relative to the even grid.','Та же частота, сдвиг на один отсчёт: теперь x[2k] = ±1 стоит в центре функции принадлежности, а соседи равны 0. Коэффициенты больше не нулевые, и банк этот сигнал не теряет. Банк фильтров не инвариантен к сдвигу: что сохранится, зависит от положения отсчётов относительно чётной сетки.'):tr('Set the noise level to 0 to compare the clean sequences.','Установите уровень шума 0, чтобы сравнить чистые последовательности.')):
    tr('Press “Where did the signal go?” or choose 0, 1, 0, −1, … to see a signal that the Beg–Aamir bank loses completely.','Нажмите «Куда пропал сигнал?» или выберите 0, 1, 0, −1, …, чтобы увидеть сигнал, который банк Бега–Аамира теряет полностью.');
  const freq=tr('Frequency ω/π','Частота ω/π');
  const rf=bankResponse('fuzzy',shape), ro=bankResponse(kind);
  lines($('fuzzy-response'),[rf.low,rf.high,rf.sum],1,freq,'|·|²',{positive:true,includeEndpoint:true});
  lines($('fuzzy-response-ord'),[ro.low,ro.high,ro.sum],1,freq,'|·|²',{positive:true,includeEndpoint:true});
  $('fuzzyResponse').textContent='max |Σ − 2| = '+rf.deviation.toFixed(3)+' · min Σ = '+Math.min(...rf.sum).toFixed(3);
  $('ordResponse').textContent='max |Σ − 2| = '+(kind==='legall'?ro.deviation.toFixed(3):ro.deviation.toExponential(1));
  stems($('fuzzy-coef'),fuzzy.coefficients,size,tr('Coefficient index','Номер коэффициента'),tr('Value','Значение'),{colors:[FZ]});
  stems($('fuzzy-coef-ord'),ordinary.coefficients,size,tr('Coefficient index','Номер коэффициента'),tr('Value','Значение'),{colors:[OW]});
  const banks={fuzzy:waveletBank('fuzzy',shape),legall:waveletBank('legall'),ordinary:waveletBank(kind)};
  const atom=b=>{const t=b.synthesis[0].taps;const sym=t.every((v,i)=>Math.abs(v-t[t.length-1-i])<1e-12);
    return t.length+' '+tr('taps','отв.')+' · '+(sym?tr('symmetric','симметричный'):tr('asymmetric','несимметричный'))+' · '+(Math.min(...t)>=0?tr('non-negative','неотрицательный'):tr('sign-changing','знакопеременный'));};
  const yes=v=>v?tr('yes','да'):tr('no','нет');
  // The 5/3 column is always shown; a third column is added for an orthonormal comparison.
  const third=kind!=='legall';
  const row=(label,f,l,o)=>third?[label,f,l,o]:[label,f,l];
  $('fuzzyCompare').innerHTML=compareTable(
    row(tr('Property','Свойство'),tr('Fuzzy wavelet (Beg–Aamir)','Нечёткий вейвлет (Бег–Аамир)'),tr('Fuzzy synthesis + 5/3 dual','Нечёткий синтез + двойственный 5/3'),tr('Ordinary','Обычный')+': '+refName),
    [row(tr('Synthesis low-pass atom','Синтезирующий НЧ-атом'),atom(banks.fuzzy),atom(banks.legall),atom(banks.ordinary)),
     row(tr('Analysis = transpose of synthesis','Анализ = транспонированный синтез'),yes(true),yes(false),yes(true)),
     row(tr('Condition (35): max |Σ − 2|','Условие (35): max |Σ − 2|'),rf.deviation.toFixed(3),tr('biorthogonal','биортогональный'),ro.deviation.toExponential(1)),
     row(tr('Relative reconstruction error','Отн. ошибка восстановления'),sci(fuzzy.error),legall.error.toExponential(1),ordinary.error.toExponential(1)),
     row(tr('Energy ratio ‖c‖²/‖x‖² (Parseval = 1)','Отношение энергий ‖c‖²/‖x‖² (Парсеваль = 1)'),fuzzy.energyRatio.toFixed(4),legall.energyRatio.toFixed(4),ordinary.energyRatio.toFixed(4)),
     row(tr('Energy share in x<sub>p</sub>','Доля энергии в x<sub>p</sub>'),percent(fuzzy.approxShare),percent(legall.approxShare),percent(ordinary.approxShare)),
     row(tr('Coefficients holding 99% energy','Коэффициенты с 99% энергии'),percent(fuzzy.sparsity),percent(legall.sparsity),percent(ordinary.sparsity)),
     row(tr('Coefficient count (Remark 3)','Число коэффициентов (замечание 3)'),fuzzy.coefficients.length,legall.coefficients.length,ordinary.coefficients.length)]);
}
function drawFuzzyImage() {
  const image=fuzzyImage(state.fuzzyNoise), p=state.fuzzyStages, kind=state.fuzzyWavelet;
  const fuzzy=filterBank2D(image,'fuzzy',p,state.fuzzyBasis), legall=filterBank2D(image,'legall',p), ordinary=filterBank2D(image,kind,p);
  mosaic($('fuzzy-image'),image,[{name:'x',x:0,y:0,w:image.length,h:image.length,approx:true}]);
  mosaic($('fuzzy-mosaic'),fuzzy.mosaic,fuzzy.rects);
  mosaic($('fuzzy-mosaic-ord'),ordinary.mosaic,ordinary.rects);
  const rows=fuzzy.rects.slice().reverse().map((r,i)=>{const j=fuzzy.rects.length-1-i;
    return [sub(r.name)+' <small>'+(r.approx?tr('approximation','аппроксимация'):tr('stage','уровень')+' '+r.stage)+'</small>',percent(r.share),percent(legall.rects[j].share),percent(ordinary.rects[j].share)];});
  rows.push([tr('Relative reconstruction error','Отн. ошибка восстановления'),sci(fuzzy.error),legall.error.toExponential(1),ordinary.error.toExponential(1)],
    [tr('Energy ratio ‖c‖²/‖x‖²','Отношение энергий ‖c‖²/‖x‖²'),fuzzy.energyRatio.toFixed(4),legall.energyRatio.toFixed(4),ordinary.energyRatio.toFixed(4)]);
  $('fuzzyImageTable').innerHTML=compareTable([tr('Subband','Подполоса'),tr('Fuzzy (Beg–Aamir)','Нечёткий (Бег–Аамир)'),tr('Fuzzy synthesis + 5/3 dual','Нечёткий синтез + 5/3'),waveletNames()[kind]],rows);
}
function drawFuzzySeries() {
  const usd=state.fuzzySeries==='usdrub'&&rates;
  const x=usd?rates.close.map(Math.log):fuzzyTimeSeries(state.fuzzySeries==='usdrub'?'break':state.fuzzySeries);
  const J=state.fuzzyLevels, kind=state.fuzzyWavelet, shape=state.fuzzyBasis;
  const fuzzy=fuzzyMRA(x,J,shape), ordinary=modwtMRA(x,J,kind);
  const span=usd?rates.year.at(-1)-rates.year[0]:x.length;
  const axis=usd?{xTicks:Array.from({length:6},(_,k)=>1995+5*k).map(y=>[y-rates.year[0],String(y)])}:{};
  const xLabel=usd?tr('Year','Год'):tr('Time index t','Отсчёт t'), yLabel=usd?'log(USD/RUB)':amp();
  lines($('fuzzy-series'),[x,fuzzy.smooth,ordinary.smooth],span,xLabel,yLabel,{...axis,positive:!!usd,includeEndpoint:true,colors:[INK,FZ,OW]});
  for (let j=1;j<=6;j++) {
    const row=$('fuzzy-mra-row-'+j); row.hidden=j>J; row.classList.toggle('with-axis',j===J);
    if (j<=J) lines($('fuzzy-mra-'+j),[fuzzy.details[j-1],ordinary.details[j-1]],span,xLabel,'',{...axis,includeEndpoint:true,hideTime:j<J,colors:[FZ,OW]});
  }
  const variance=v=>{const m=v.reduce((a,b)=>a+b,0)/v.length;return v.reduce((s,a)=>s+(a-m)**2,0)/v.length;};
  const total=variance(x);
  const vf=fuzzy.details.map(variance), vo=ordinary.details.map(variance);
  const sf=vf.reduce((a,b)=>a+b,0), so=vo.reduce((a,b)=>a+b,0);
  bars($('fuzzy-variance'),vf.map((v,j)=>[100*v/sf,100*vo[j]/so]),vf.map((_,j)=>'D'+(j+1)),tr('% of detail variance','% дисперсии деталей'),{xLabel:tr('Level j','Уровень j'),colors:[FZ,OW]});
  $('fuzzyVariance').innerHTML=tr('Share of var(x)','Доля var(x)')+': '+tr('details','детали')+' '+percent(sf/total)+' / '+percent(so/total)+' · '+tr('smooth','гладкая')+' S<sub>'+J+'</sub> '+percent(variance(fuzzy.smooth)/total)+' / '+percent(variance(ordinary.smooth)/total)+' ('+tr('fuzzy / MODWT','нечёткий / MODWT')+')';
  const additive=Math.max(...x.map((v,i)=>Math.abs(fuzzy.details.reduce((s,d)=>s+d[i],0)+fuzzy.smooth[i]-v)));
  $('fuzzySeriesStats').innerHTML=tr('Fuzzy','Нечёткий')+': max |Σ d<sub>j</sub> + s<sub>J</sub> − x| = '+additive.toExponential(1)+' · MODWT: (‖W‖² + ‖V‖²) / ‖x‖² = '+ordinary.energyRatio.toFixed(6)+' · '+tr('sum of component variances / var(x)','сумма дисперсий компонент / var(x)')+': '+percent((sf+variance(fuzzy.smooth))/total)+' / '+percent((so+variance(ordinary.smooth))/total);
  const test=varianceBreakTest(x,kind), fuzzyTest=varianceBreakTest(x,'fuzzy',shape);
  const diagonal=test.cumulative.map((_,k)=>(k+1)/test.count);
  lines($('fuzzy-cusum'),[fuzzyTest.cumulative,test.cumulative,diagonal],span,xLabel,'Pₖ',{...axis,positive:true,includeEndpoint:true,colors:[FZ,OW,REF]});
  const when=k=>usd?rates.year[Math.round(k)].toFixed(1):String(Math.round(k));
  const reject=test.statistic>test.critical;
  $('fuzzyDiagnosis').innerHTML='√(M/2)·max|P<sub>k</sub> − k/M|: '+waveletNames()[kind]+' = '+test.statistic.toFixed(2)+' · '+tr('fuzzy','нечёткий')+' = '+fuzzyTest.statistic.toFixed(2)+' · '+tr('5% critical value','критическое значение 5%')+' 1.358 · '+tr('largest deviation at','макс. отклонение при')+' '+when(test.change)+'<br><strong>'+
    (reject?tr('Variance break detected → Popoola’s rule: decompose, then model each component.','Обнаружена смена дисперсии → правило Популы: разложить ряд и моделировать каждую компоненту.'):tr('Homogeneous variance → Popoola’s rule (Occam’s razor): model the raw series.','Дисперсия однородна → правило Популы (бритва Оккама): моделировать исходный ряд.'))+'</strong>';
}
const flowDefault={0:'x',1:'x2',2:'x21',3:'x112',4:'x1121'};
function flowMeaning(name, C) {
  const m={
    x:tr('the folded input series','свёрнутый входной ряд'),
    x1:tr('fuzzy local average of neighbouring samples inside each block','нечёткое локальное среднее соседних отсчётов внутри блока'),
    x2:tr('fast fluctuation inside each block (periods of 2–4 samples)','быстрые колебания внутри блока (периоды 2–4 отсчёта)'),
    x11:tr('smooth in time and from block to block','гладкая и по времени, и от блока к блоку'),
    x12:tr('smooth inside a block but changing between neighbouring blocks','гладкая внутри блока, но меняющаяся между соседними блоками'),
    x21:tr('fast inside a block yet the same in every block: a pattern with period C = '+C,'быстрая внутри блока, но одинаковая во всех блоках: структура с периодом C = '+C),
    x22:tr('fast inside a block and irregular across blocks: mostly noise','быстрая внутри блока и нерегулярная между блоками: в основном шум'),
    x111:tr('fuzzy average over about 4 samples inside each block','нечёткое среднее примерно по 4 отсчётам внутри блока'),
    x112:tr('variation at a scale of 4–8 samples inside each block','изменения на масштабе 4–8 отсчётов внутри блока'),
    x1111:tr('trend: smooth over ≥ 4 samples and ≥ 4 blocks','тренд: гладкий на ≥ 4 отсчётах и ≥ 4 блоках'),
    x1112:tr('slow change between pairs of blocks','медленное изменение между парами блоков'),
    x1121:tr('a 4–8-sample pattern repeated in every pair of blocks (period C or 2C)','структура масштаба 4–8 отсчётов, повторяющаяся в каждой паре блоков (период C или 2C)'),
    x1122:tr('4–8-sample variation that differs between block pairs','изменения масштаба 4–8 отсчётов, различные для пар блоков')};
  return m[name];
}
function flowPath(name) {
  const digits=name.slice(1).split('');
  return 'x'+digits.map((d,i)=>' →('+(i%2?tr('columns','столбцы'):tr('rows','строки'))+', '+(d==='1'?'Ã':'Ãf')+') x'+name.slice(1,i+2)).join('');
}
function drawFuzzyFlow() {
  const C=Number(state.fuzzyBlock), step=state.fuzzyStep, kind=state.fuzzyWavelet, shape=state.fuzzyBasis, R=1024/C;
  const node=fig5Tree[state.fuzzyNode].step<=step?state.fuzzyNode:flowDefault[step];
  const usd=state.fuzzyFlow==='usdrub'&&rates;
  const x=usd?rates.close.slice(-1024).map(Math.log):fuzzyTimeSeries(state.fuzzyFlow==='usdrub'?'seasonal':state.fuzzyFlow);
  const years=usd?rates.year.slice(-1024):null;
  const fuzzy=seriesFig5(x,C,'fuzzy',shape), legall=seriesFig5(x,C,'legall'), ordinary=seriesFig5(x,C,kind);
  document.querySelectorAll('.figure5.interactive [data-step]').forEach(el=>{
    const s=Number(el.dataset.step);
    el.classList.toggle('pending',s>step); el.classList.toggle('current',s===step);
    if(el.dataset.node) {el.classList.toggle('selected',el.dataset.node===node); el.setAttribute('aria-pressed',el.dataset.node===node);}
  });
  const steps=[
    tr('Step 0 · fold. The 1024 samples are cut into blocks of C = '+C+'; block r becomes row r of a '+R+' × '+C+' matrix. Moving right means moving forward in time inside a block; moving down means jumping C samples ahead.','Шаг 0 · свёртка. 1024 отсчёта режутся на блоки по C = '+C+'; блок r становится строкой r матрицы '+R+' × '+C+'. Вправо — вперёд по времени внутри блока; вниз — скачок на C отсчётов.'),
    tr('Step 1 · level 1, rows. Ã and Ãf act on neighbouring samples (spacing 1). x₁ is the fuzzy local average with triangular memberships, x₂ the local contrast; every second value is kept → '+R+' × '+C/2+'.','Шаг 1 · уровень 1, строки. Ã и Ãf действуют на соседние отсчёты (шаг 1). x₁ — нечёткое локальное среднее с треугольными функциями принадлежности, x₂ — локальный контраст; сохраняется каждое второе значение → '+R+' × '+C/2+'.'),
    tr('Step 2 · level 1, columns. The same memberships now act down the columns, on samples C = '+C+' apart. Low-pass keeps what is the same from block to block, high-pass what changes → four subbands of '+R/2+' × '+C/2+'.','Шаг 2 · уровень 1, столбцы. Те же функции принадлежности действуют вдоль столбцов, на отсчёты через C = '+C+'. НЧ сохраняет то, что одинаково от блока к блоку, ВЧ — то, что меняется → четыре подполосы '+R/2+' × '+C/2+'.'),
    tr('Step 3 · level 2, rows of x₁₁. Neighbours in x₁₁ are 2 samples apart, so each triangular membership now covers about 4 original samples per side → x₁₁₁, x₁₁₂ of '+R/2+' × '+C/4+'.','Шаг 3 · уровень 2, строки x₁₁. Соседи в x₁₁ отстоят на 2 отсчёта, поэтому каждая треугольная функция принадлежности охватывает около 4 исходных отсчётов в каждую сторону → x₁₁₁, x₁₁₂ размера '+R/2+' × '+C/4+'.'),
    tr('Step 4 · level 2, columns. Neighbours are now 2C = '+2*C+' samples apart → x₁₁₁₁ … x₁₁₂₂ of '+R/4+' × '+C/4+'. Together with x₁₂, x₂₁, x₂₂ these seven leaves hold all 1024 coefficients.','Шаг 4 · уровень 2, столбцы. Соседи отстоят на 2C = '+2*C+' отсчётов → x₁₁₁₁ … x₁₁₂₂ размера '+R/4+' × '+C/4+'. Вместе с x₁₂, x₂₁, x₂₂ эти семь листьев содержат все 1024 коэффициента.')];
  $('flowStep').innerHTML=steps[step];
  const f=fuzzy.nodes[node], o=ordinary.nodes[node];
  $('flowNode').innerHTML='<strong>'+sub(node)+'</strong> · '+f.length+' × '+f[0].length+' · '+flowMeaning(node,C)+'<br>'+tr('Path','Путь')+': '+flowPath(node)+'<br>'+tr('Energy share','Доля энергии')+': '+tr('fuzzy','нечёткий')+' '+percent(fuzzy.share[node])+' · '+waveletNames()[kind]+' '+percent(ordinary.share[node]);
  const signed=!/^x1*$/.test(node), axes={xLabel:tr('position in block →','положение в блоке →'),yLabel:tr('block','блок')};
  matrix($('flow-matrix'),f,{...axes,signed,color:FZ}); matrix($('flow-matrix-ord'),o,{...axes,signed,color:OW});
  const span=usd?years.at(-1)-years[0]:x.length;
  const axis=usd?{xTicks:Array.from({length:5},(_,k)=>2005+5*k).filter(y=>y>years[0]).map(y=>[y-years[0],String(y)])}:{};
  const xLabel=usd?tr('Year','Год'):tr('Time index t','Отсчёт t');
  const cf=fuzzy.component(node), co=ordinary.component(node);
  lines($('flow-series'),[x,cf,co],span,xLabel,usd?'log(USD/RUB)':amp(),{...axis,includeEndpoint:true,colors:[INK,FZ,OW]});
  const rel=(c)=>Math.sqrt(c.reduce((s,v)=>s+v*v,0)/x.reduce((s,v)=>s+v*v,0));
  $('flowSeriesStats').innerHTML='‖'+tr('component','компонента')+'‖/‖x‖: '+tr('fuzzy','нечёткий')+' '+percent(rel(cf))+' · '+waveletNames()[kind]+' '+percent(rel(co))+' · '+tr('all seven leaves rebuild x with error','семь листьев восстанавливают x с ошибкой')+' '+sci(fuzzy.error)+' ('+tr('fuzzy','нечёткий')+') / '+ordinary.error.toExponential(1)+' ('+waveletNames()[kind]+') / '+legall.error.toExponential(1)+' (5/3)';
  const af=fuzzy.atom(node), ao=ordinary.atom(node);
  const peak=af.reduce((b,v,i)=>Math.abs(v)>Math.abs(af[b])?i:b,0);
  const half=Math.min(512,Math.max(24,2*C+16)), from=Math.max(0,peak-half), to=Math.min(x.length,peak+half);
  const every=C*Math.max(1,Math.ceil((to-from)/(8*C)));
  const ticks=[];for(let t=Math.ceil(from/every)*every;t<to;t+=every) ticks.push([t-from,String(t)]);
  lines($('flow-atom'),[af.slice(from,to),ao.slice(from,to)],to-from-1,tr('Time index t (ticks at block starts)','Отсчёт t (метки — начала блоков)'),tr('Atom','Атом'),{includeEndpoint:true,xTicks:ticks,colors:[FZ,OW]});
  const support=a=>{const nz=a.map((v,i)=>Math.abs(v)>1e-9?i:-1).filter(i=>i>=0);return nz.length;};
  $('flowAtom').textContent=tr('Non-zero samples','Ненулевых отсчётов')+': '+tr('fuzzy','нечёткий')+' '+support(af)+' · '+waveletNames()[kind]+' '+support(ao)+' · '+tr('fuzzy atom ≥ 0','нечёткий атом ≥ 0')+': '+tr(Math.min(...af)>=-1e-12?'yes':'no',Math.min(...af)>=-1e-12?'да':'нет');
  const order=Object.keys(fig5Tree).filter(n=>fig5Tree[n].step<=step);
  $('flowTable').innerHTML=compareTable([tr('Node','Узел'),tr('Size','Размер'),tr('Fuzzy','Нечёткий'),'5/3',waveletNames()[kind]],
    order.map(n=>[sub(n)+(fig5Tree[n].split?'':' <small>'+tr('leaf','лист')+'</small>'),fuzzy.nodes[n].length+'×'+fuzzy.nodes[n][0].length,percent(fuzzy.share[n]),percent(legall.share[n]),percent(ordinary.share[n])]))
    .replace(/<tr><th scope="row">x<sub>(\d*)<\/sub>/g,(m,d)=>'<tr data-node="x'+d+'" class="'+('x'+d===node?'sel':'')+'"><th scope="row">x<sub>'+d+'</sub>');
}
function drawFuzzy() {
  if(state.fuzzyMode==='bank') return drawFuzzyBank();
  if(state.fuzzyMode==='image') return drawFuzzyImage();
  if(state.fuzzyMode==='series') return drawFuzzySeries();
  if(state.fuzzyMode==='flow') return drawFuzzyFlow();
  const x=fuzzySignal(state.fuzzyNoise),result=fuzzyAnalysis(x,state.fuzzyNodes,state.fuzzyBasis);
  lines($('fuzzy-approx'),[x,result.approximation,result.coarse],2,time(),amp(),{includeEndpoint:true});
  $('fuzzyStats').textContent='RMSE = '+result.rmse.toFixed(4)+' · M = '+state.fuzzyNodes+' · '+tr('coarse nodes','узлов грубой сетки')+' = '+Math.max(4,Math.round(state.fuzzyNodes/2));
  const indices=Array.from({length:5},(_,i)=>Math.round(i*(state.fuzzyNodes-1)/4));
  lines($('fuzzy-basis'),indices.map(i=>result.basis[i]),2,time(),tr('Membership','Принадлежность'),{positive:true,includeEndpoint:true});
  $('fuzzyPartition').textContent=tr('Partition error','Ошибка разбиения единицы')+' · max |Σ Aₖ − 1| = '+result.partitionError.toExponential(2);
  stems($('fuzzy-coefficients'),result.coefficients,state.fuzzyNodes-1,tr('Node index','Номер узла'),'G[k]',{includeEndpoint:true});
  lines($('fuzzy-detail'),[result.detail],2,time(),tr('Detail amplitude','Амплитуда детали'),{includeEndpoint:true});
}
function draw() {
  waveArt($('art'));
  const k=page();
  if(k==='theory') return;
  if(clinic.draw[k]) {clinic.draw[k]();return;}
  if(k==='dft') {drawDFT();return;}
  if(k==='fuzzy') {drawFuzzy();return;}
  if(k==='dwt') {drawDWT();return;}
  if(k==='ica') {drawICA();return;}
  const x=signal(state.source,state.freq,eeg?.channels[state.channel]);
  const specPlot=(id,series)=>lines($(id),series,rate/2,tr('Frequency (Hz)','Частота (Гц)'),amp(),{positive:true,includeEndpoint:true,fill:true});
  const heatPlot = (id, lo, hi) => {
    const {rows, reference} = power(x);
    heat($(id), rows, lo, hi, reference, time(), tr('Scale','Масштаб'));
  };
  switch(k) {
    case 'stack': {
      drawStack($('stack-panel'), x, mother => power(x, mother), state.source === 'eeg' ? eeg : null, state.channel, tr);
      break;
    }
    case 'explore': {
      lines($('input'),[x],4,time(),amp());heatPlot('cwt',2,48);
      const amps=spectrum(x);specPlot('fft',[amps]);
      const peak=amps.indexOf(Math.max(...amps))*rate/size;
      $('peak').textContent=tr('Strongest bin','Максимум спектра')+' · '+peak+' '+hz();
      lines($('dwt'),[haar(x,state.level).details.at(-1)],4,time(),tr('Coefficient','Коэффициент'));
      $('band').textContent='D'+state.level+' · '+size/2**state.level+' '+tr('coefficients','коэф.')+' · '+tr('nominal band','номинальная полоса')+' '+rate/2**(state.level+1)+'–'+rate/2**state.level+' '+hz();break;
    }
    case 'scales':
      heatPlot('fixed',2,96);heatPlot('zoom',state.min,state.max);
      $('range').textContent=tr('Selected pseudo-frequencies','Выбранные псевдочастоты')+' · '+scaleHz(state.max).toFixed(2)+'–'+scaleHz(state.min).toFixed(2)+' '+hz();break;
    case 'filter': {
      const out=butterBandpass(x,state.low,state.high,state.order);
      lines($('filtered'),[x,out],4,time(),amp());specPlot('filteredFFT',[spectrum(x),spectrum(out)]);
      $('retained').textContent=tr('Output / input RMS','СКЗ выхода / СКЗ входа')+' · '+(100*rms(out)/rms(x)).toFixed(1)+'%';break;
    }
    case 'hilbert': {
      const mod=x.map((v,i)=>v*(1+state.depth*Math.cos(2*Math.PI*i/rate)));
      const result=hilbert(mod);
      lines($('analytic'),[mod,result[state.mode]],4,time(),amp());
      $('analyticStats').textContent=tr('Peak envelope','Максимум огибающей')+' · '+Math.max(...result.envelope).toFixed(3);break;
    }
    case 'detrend': {
      const obs=x.map((v,i)=>v + state.drift*i/rate);
      const {trend,residual,slope}=Detrending.trendOff(obs);
      lines($('trend'),[obs,trend],4,time(),amp());lines($('residual'),[residual],4,time(),amp());
      $('slope').textContent=tr('Fitted slope','Оценка наклона')+' = '+slope.toFixed(3)+' · '+tr('Residual slope','Наклон остатка')+' ≈ 0';break;
    }
  }
}
function selectFlowNode(target) {
  const el=target.closest('[data-node]');
  if(!el||page()!=='fuzzy'||state.fuzzyMode!=='flow') return false;
  const name=el.dataset.node; state.fuzzyNode=name;
  if(fig5Tree[name].step>state.fuzzyStep) {
    state.fuzzyStep=fig5Tree[name].step;
    const s=document.querySelector('[data-value="fuzzyStep"]'); if(s) s.value=state.fuzzyStep;
    const o=document.querySelector('[data-output="fuzzyStep"]'); if(o) o.value=state.fuzzyStep;
  }
  requestDraw(); return true;
}
$('main').addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&event.target.matches?.('.figure5 [data-node]')&&selectFlowNode(event.target)) event.preventDefault();});
// Haar pyramid selection (click, Enter or Space); focus returns to the redrawn box.
function selectPyramid(target) {
  const el=target.closest?.('[data-pyr]'); if(!el||page()!=='dwt') return false;
  const [j,k,part]=el.dataset.pyr.split('-'), bank=el.closest('[data-bank]')?.dataset.bank; state.exSel={j:Number(j),k:Number(k),part};
  drawDWTExample(); document.querySelector('[data-bank="'+bank+'"] [data-pyr="'+el.dataset.pyr+'"]')?.focus({preventScroll:true}); return true;
}
$('main').addEventListener('keydown',event=>{
  if((event.key==='Enter'||event.key===' ')&&selectPyramid(event.target)) {event.preventDefault();return;}
  if(event.target.id!=='dwt-tiling') return;
  const J=state.dwtLevels, step=2**Math.min(state.dwtRow,J), moves={ArrowLeft:[0,-step],ArrowRight:[0,step],ArrowUp:[-1,0],ArrowDown:[1,0],Home:[0,-1e9],End:[0,1e9]}[event.key];
  if(!moves) return; event.preventDefault();
  state.dwtRow=Math.min(J+1,Math.max(1,state.dwtRow+moves[0])); state.dwtT=Math.min(1023,Math.max(0,state.dwtT+moves[1]));
  syncDWTSliders(); requestDraw();
});
function syncDWTSliders() {
  const t=document.querySelector('[data-value="dwtT"]'); if(t) t.value=state.dwtT;
  const o=document.querySelector('[data-output="dwtT"]'); if(o) o.value=state.dwtT;
}
$('main').addEventListener('pointerdown',event=>{
  const c=event.target; if(c.id!=='dwt-tiling'||!c._geo) return;
  const g=c._geo, r=c.getBoundingClientRect(), px=event.clientX-r.left, py=event.clientY-r.top;
  state.dwtT=Math.max(0,Math.min(g.N-1,Math.floor((px-g.left)/(g.right-g.left)*g.N)));
  if(py>=g.rowTop) state.dwtRow=Math.min(g.rows,Math.floor((py-g.rowTop)/g.rowH)+1);
  syncDWTSliders(); requestDraw();
});
$('main').addEventListener('click',event=>{
  if (selectFlowNode(event.target)) return;
  if (selectPyramid(event.target)) return;
  const preset=event.target.closest('[data-preset]');
  if (preset) {state.exSamples=[...exPresets[preset.dataset.preset]]; render(); document.querySelector('[data-preset="'+preset.dataset.preset+'"]').focus({preventScroll:true}); return;}
  if (event.target.closest('.stack-link')) sourceChosen=true;
  // Ready-made scenario of the 1-D bank tab: a signal the Beg–Aamir bank loses.
  if (event.target.closest('[data-scenario="lost"]')) {
    Object.assign(state,{fuzzyBasis:'triangular',fuzzyStages:1,fuzzyNoise:0,bankSignal:'alternating',bankCompare:'legall',bankView:'fuzzy'});
    render(); document.querySelector('[data-scenario="lost"]').focus({preventScroll:true});
    $('bankDiagram').closest('.card').scrollIntoView({behavior:'smooth',block:'start'}); return;
  }
  const button=event.target.closest('button[data-key]');
  if(button) {const key=button.dataset.key, option=button.dataset.option, toTop=button.dataset.top;
    if (key==='source') sourceChosen=true;
    // The same option may appear twice on a page; keep focus on the copy that was pressed.
    const query='button[data-key="'+key+'"][data-option="'+option+'"]', copy=[...document.querySelectorAll(query)].indexOf(button);
    state[key]=key==='dftN'?Number(option):option;render();
    if (toTop) window.scrollTo(0,0);
    (document.querySelectorAll(query)[copy]||document.querySelector('button[data-key="'+key+'"][aria-pressed="true"]'))?.focus({preventScroll:!toTop});}
});
$('main').addEventListener('change',event=>{if(event.target.id==='channel'){state.channel=event.target.value;draw();}});
let nextFrame;
function requestDraw(){cancelAnimationFrame(nextFrame);nextFrame=requestAnimationFrame(draw);}
$('main').addEventListener('input',event=>{
  if (event.target.dataset.sample!==undefined) {
    const v=Number(event.target.value);
    if (event.target.value!==''&&Number.isFinite(v)) {state.exSamples[Number(event.target.dataset.sample)]=Math.max(-99,Math.min(99,v)); requestDraw();}
    document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(state.exSamples)===String(exPresets[b.dataset.preset])));
    return;
  }
  const key=event.target.dataset.value;
  if(!key)return;
  if (key==='freq') sourceChosen=true;
  state[key]=Number(event.target.value);
  document.querySelector('[data-output="'+key+'"]').value=state[key]+' '+unit(key);
  for(const [a,b] of [['min','max'],['low','high']]){
    if(key===a)document.querySelector('[data-value="'+b+'"]').min=state[a]+1;
    if(key===b)document.querySelector('[data-value="'+a+'"]').max=state[b]-1;
  }
  requestDraw();
});
for(const code of ['en','ru']) $(code).onclick=()=>{
  lang=code;const url=new URL(location.href);url.searchParams.set('lang',code);history.replaceState(null,'',url);render();
};
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);$('main').focus({preventScroll:true});});
window.addEventListener('resize',requestDraw);
window.addEventListener('load',renderMath);
async function loadEEG() {
  try {
    const res=await fetch('./eeg.json');if(!res.ok)throw Error(res.status);
    eeg=await res.json();eegError=false;
  } catch {eegError=true;}
  render();
}
let rates, ratesError=false;
async function loadRates() {
  try {
    const res=await fetch('./usdrub.json');if(!res.ok)throw Error(res.status);
    rates=await res.json();ratesError=false;
  } catch {ratesError=true;}
  if(page()==='fuzzy'||page()==='dwt') render();
}
render();loadEEG();loadRates();
