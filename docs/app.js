import {rate, size, signal, spectrum, dft, dftExample, inverseDFT, fuzzySignal, fuzzyAnalysis, filterBank, bankResponse, waveletBank, fuzzyImage, filterBank2D, fuzzyTimeSeries, seriesFig5, fig5Tree, fuzzyMRA, modwtMRA, varianceBreakTest, haar, cwtPower, scaleHz, hilbert, butterBandpass, Detrending, fastICA, rms} from './dsp.js';
import {stackPanel, drawStack} from './stack.js';
import {lines, stems, heat, bars, mosaic, matrix, colors, waveArt} from './charts.js';
import {theoryPage} from './theory.js';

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
  fuzzyFlow:'seasonal',fuzzyBlock:'32',fuzzyStep:4,fuzzyNode:'x21'};
const paths = {
  stack:'M3 5h5l2-3 3 6 2-3h6 M3 12h18 M3 19h4l2-3 3 5 3-4 2 2h4',
  explore:'M2 12h3l2-7 4 14 3-12 3 7 2-2h3', scales:'M3 8l9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  ica:'M3 5h3c5 0 6 14 11 14h4m-4-3 3 3-3 3 M3 19h3c5 0 6-14 11-14h4m-4-3 3 3-3 3',
  filter:'M3 18h4l3-12h4l3 12h4', hilbert:'M2 13q5-13 10 0t10 0 M2 8q10-10 20 0',
  detrend:'M3 18l6-8 4 4 8-10 M3 21h18', theory:'M3 4q5-1 9 2 4-3 9-2v14q-5-1-9 2-4-3-9-2z M12 6v14',
  spectrum:'M3 19v-3m4 3v-7m4 7V4m4 15V9m4 10v-5', file:'M5 3h10l4 4v14H5z M14 3v6h5 M8 13h7 M8 16h5',
  wave:'M2 13h3l2-3 2 5 3-12 3 18 2-10 2 2h3'
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[name]||paths.wave)+'"/></svg>';
const pages = ['explore','dft','stack','scales','fuzzy','ica','filter','hilbert','detrend','theory'];
function page() {const name=location.hash.slice(1);return pages.includes(name)?name:'explore';}
function names() {return {
  stack:tr('Synchronized plots','Синхронные графики'),
  explore:tr('Transform explorer','Обзор преобразований'), scales:tr('Wavelet scales','Масштабы вейвлета'),
  dft:tr('Discrete Fourier transform','Дискретное преобразование Фурье'),
  fuzzy:tr('Fuzzy wavelets','Нечёткие вейвлеты'),
  ica:tr('Independent components','Независимые компоненты'),filter:tr('Band-pass filter','Полосовой фильтр'),
  hilbert:tr('Hilbert envelope','Огибающая Гильберта'),detrend:tr('Detrending','Удаление тренда'),theory:tr('Theory and sources','Теория и источники')
};}
function subtitles() {return {
  stack:tr('Follow a signal through the scalogram and discrete wavelet decomposition on one time axis.', 'Проследите сигнал на скейлограмме и в дискретном вейвлет-разложении на общей оси времени.'),
  explore:tr('Explore one signal in time, frequency and wavelet space.','Исследуйте один сигнал во времени, по частотам и по масштабам.'),
  dft:tr('Compare coherent tones, spectral leakage and a rectangular pulse; inspect amplitude, phase and complex coefficients.', 'Сравните когерентные гармоники, спектральную утечку и прямоугольный импульс; изучите амплитуду, фазу и комплексные коэффициенты.'),
  fuzzy:tr('Build a fuzzy partition, run the Beg–Aamir fuzzy wavelet filter bank in one and two dimensions, decompose a time series, and compare every step with an ordinary wavelet.', 'Постройте нечёткое разбиение, примените банк нечётких вейвлет-фильтров Бега–Аамира в одном и двух измерениях, разложите временной ряд и сравните каждый шаг с обычным вейвлетом.'),
  scales:tr('Change the scale interval and follow the same event across both scalograms.','Меняйте диапазон масштабов и сравнивайте одно событие на двух скейлограммах.'),
  ica:tr('Separate two observed channels into statistically independent components.','Разложите два наблюдаемых канала на статистически независимые компоненты.'),
  filter:tr('Isolate a frequency band with the causal Butterworth filter from the notebook.','Выделите частотную полосу причинным фильтром Баттерворта из ноутбука.'),
  hilbert:tr('Build the analytic signal and trace its instantaneous amplitude.','Постройте аналитический сигнал и проследите за изменением его мгновенной амплитуды.'),
  detrend:tr('Fit a straight line to a drifting signal and inspect the residual.','Подберите прямую к сигналу с дрейфом и исследуйте остаток.'),
  theory:tr('Definitions, formulas, implementation limits and primary literature for every experiment.','Определения, формулы, ограничения реализации и первоисточники для каждого эксперимента.')
};}
let sourceChosen=false;
let eeg, eegError=false, cachedKey='', cachedPower, cachedPeak;
const unit = k => ({freq:hz(),dftFreq1:hz(),dftFreq2:hz(),low:hz(),high:hz(),mix:'',min:'',max:'',level:'',order:'',drift:'',depth:'',fuzzyNodes:'',fuzzyNoise:'',fuzzyStages:'',fuzzyLevels:'',fuzzyStep:''})[k];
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
  const mode=state.fuzzyMode, names=waveletNames();
  const modes=buttons('fuzzyMode',[['ftransform',tr('F-transform','F-преобразование')],['bank',tr('1-D filter bank','Банк фильтров 1-D')],['image',tr('2-D · Fig. 5','2-D · рис. 5')],['series',tr('Time series','Временные ряды')],['flow',tr('Time series · Fig. 5','Ряды · рис. 5')]]);
  const basis=buttons('fuzzyBasis',[['triangular',tr('Triangular','Треугольные')],['gaussian',tr('Gaussian','Гауссовы')]]);
  const wavelet='<span class="control">'+tr('Ordinary wavelet','Обычный вейвлет')+' '+buttons('fuzzyWavelet',Object.entries(names))+'</span>';
  const stages=slider('fuzzyStages',tr('Stages p','Уровни p'),1,4), noise=slider('fuzzyNoise',tr('Noise level','Уровень шума'),0,.5,.05);
  const settings={ftransform:basis+slider('fuzzyNodes',tr('Fine nodes','Узлы тонкой сетки'),8,64)+noise,
    bank:basis+wavelet+stages+noise, image:basis+wavelet+stages+noise,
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
  if (mode==='bank') return head+
    card('fuzzy-bank-recon',tr('Analysis and synthesis (Figs. 2–4)','Анализ и синтез (рис. 2–4)'),tr('The input passes through p stages of x<sub>l</sub> = D(x<sub>l−1</sub> ∗ Ã), y<sub>l</sub> = D(x<sub>l−1</sub> ∗ Ãf) and is rebuilt with x<sub>l−1</sub> = U(x<sub>l</sub>) ∗ A + U(y<sub>l</sub>) ∗ Af (Eqs. 66–75). The residual shows what fuzzy orthogonality neglects.','Сигнал проходит p уровней x<sub>l</sub> = D(x<sub>l−1</sub> ∗ Ã), y<sub>l</sub> = D(x<sub>l−1</sub> ∗ Ãf) и восстанавливается по формуле x<sub>l−1</sub> = U(x<sub>l</sub>) ∗ A + U(y<sub>l</sub>) ∗ Af (формулы 66–75). Остаток показывает, чем пренебрегает нечёткая ортогональность.'),{tag:'Beg–Aamir',icon:'scales',foot:swatches([[tr('Input x','Вход x'),INK],[tr('Fuzzy reconstruction x̂','Нечёткое восстановление x̂'),FZ],['x − x̂',REF]])+readout('fuzzyBankStats')})+
    '<div class="grid">'+card('fuzzy-response',tr('Fuzzy generator: condition (35)','Нечёткий генератор: условие (35)'),tr('Squared magnitude of Ã and Ãf. Theorem 1 requires |Â(ω)|² + |Â(ω+π)|² = 2; a triangular generator gives 1 + cos²ω.','Квадраты модулей Ã и Ãf. Теорема 1 требует |Â(ω)|² + |Â(ω+π)|² = 2; треугольный генератор даёт 1 + cos²ω.'),{grid:true,icon:'spectrum',tag:fuzzyLabel,foot:legend(['|Â(ω)|²','|(Af)^(ω)|²',tr('Sum (target 2)','Сумма (цель 2)')])+readout('fuzzyResponse')})+
    card('fuzzy-response-ord',tr('Ordinary wavelet: quadrature mirror pair','Обычный вейвлет: квадратурно-зеркальная пара'),tr('An orthonormal pair satisfies |H(ω)|² + |G(ω)|² = 2 exactly, which is why its reconstruction is perfect.','Ортонормированная пара точно удовлетворяет |H(ω)|² + |G(ω)|² = 2, поэтому восстановление совершенно.'),{grid:true,icon:'spectrum',tag:ordLabel,foot:legend(['|H(ω)|²','|G(ω)|²',tr('Sum','Сумма')])+readout('ordResponse')})+'</div>'+
    '<div class="grid">'+card('fuzzy-coef',tr('Fuzzy coefficient vector','Вектор нечётких коэффициентов'),tr('Layout [x<sub>p</sub> | y<sub>p</sub> | … | y<sub>1</sub>]. Remark 3: N/2 + … + N/2<sup>p</sup> + N/2<sup>p</sup> = N, the same count as the input.','Порядок [x<sub>p</sub> | y<sub>p</sub> | … | y<sub>1</sub>]. Замечание 3: N/2 + … + N/2<sup>p</sup> + N/2<sup>p</sup> = N, столько же, сколько отсчётов.'),{grid:true,tag:fuzzyLabel})+
    card('fuzzy-coef-ord',tr('Ordinary wavelet coefficient vector','Вектор коэффициентов обычного вейвлета'),tr('The same layout for the orthonormal DWT with periodization.','Тот же порядок для ортонормированного DWT с периодизацией.'),{grid:true,tag:ordLabel})+'</div>'+
    '<section class="card panel"><div class="cardhead">'+icon('theory')+'<h2>'+tr('Fuzzy vs ordinary wavelet: measured on this signal','Нечёткий и обычный вейвлет: измерения на этом сигнале')+'</h2><span class="meta">p = '+state.fuzzyStages+'</span></div><p class="desc">'+tr('The middle column keeps the triangular membership as the synthesis scaling filter but uses its biorthogonal dual (CDF/LeGall 5/3) for analysis, which restores exact reconstruction.','Средний столбец сохраняет треугольную функцию принадлежности как синтезирующий масштабирующий фильтр, но использует для анализа биортогональный двойственный фильтр (CDF/LeGall 5/3); это возвращает точное восстановление.')+'</p><div class="table-wrap" id="fuzzyCompare"></div>'+theoryLink+'</section>'+
    instruction(tr('Raise the noise level: the fuzzy residual grows because broadband noise reaches the mid-band where condition (35) fails, while the ordinary wavelet stays exact to ~10⁻¹⁵. Then add stages and compare the energy kept in x<sub>p</sub>.','Увеличьте шум: остаток нечёткого банка растёт, поскольку широкополосный шум попадает в середину полосы, где условие (35) нарушено, а обычный вейвлет остаётся точным до ~10⁻¹⁵. Затем добавьте уровни и сравните энергию в x<sub>p</sub>.'));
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
const views={explore:overview,dft:dftView,stack:()=>source()+stackPanel(tr,state.source==='eeg'),scales:scaleView,fuzzy:fuzzyView,ica:icaView,filter:filterView,hilbert:hilbertView,detrend:detrendView,theory:()=>theoryPage(tr)};
function navigation() {
  const titles=names();
  const groups=[[tr('Analysis','Анализ'),['explore','dft','stack','scales','fuzzy','ica']],[tr('Signal processing','Обработка сигналов'),['filter','hilbert','detrend']],[tr('Reference','Справка'),['theory']]];
  $('navigation').innerHTML=groups.map(([group,keys])=>'<h2>'+group+'</h2>'+keys.map(k=>'<a class="navlink" href="#'+k+'" '+(page()===k?'aria-current="page"':'')+'>'+icon(k)+titles[k]+'</a>').join('')).join('');
  $('notebook').innerHTML=icon('file')+tr('Source notebook','Исходный ноутбук')+' ↗';
  const notebookFile={dft:'example DFT discrete Fourier transform.ipynb',fuzzy:'example Fuzzy wavelet.ipynb'}[page()]||'wavelets-CWT-DWT-for-EEG-ECG.ipynb';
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
function drawFuzzyBank() {
  const x=fuzzySignal(state.fuzzyNoise), p=state.fuzzyStages, shape=state.fuzzyBasis, kind=state.fuzzyWavelet;
  const fuzzy=filterBank(x,'fuzzy',p,shape), legall=filterBank(x,'legall',p), ordinary=filterBank(x,kind,p);
  lines($('fuzzy-bank-recon'),[x,fuzzy.reconstruction,x.map((v,i)=>v-fuzzy.reconstruction[i])],2,time(),amp(),{includeEndpoint:true,colors:[INK,FZ,REF]});
  $('fuzzyBankStats').textContent=tr('Relative error ‖x − x̂‖/‖x‖','Отн. ошибка ‖x − x̂‖/‖x‖')+': '+tr('fuzzy','нечёткий')+' '+sci(fuzzy.error)+' · 5/3 '+legall.error.toExponential(1)+' · '+waveletNames()[kind]+' '+ordinary.error.toExponential(1);
  const freq=tr('Frequency ω/π','Частота ω/π');
  const rf=bankResponse('fuzzy',shape), ro=bankResponse(kind);
  lines($('fuzzy-response'),[rf.low,rf.high,rf.sum],1,freq,'|·|²',{positive:true,includeEndpoint:true});
  lines($('fuzzy-response-ord'),[ro.low,ro.high,ro.sum],1,freq,'|·|²',{positive:true,includeEndpoint:true});
  $('fuzzyResponse').textContent='max |Σ − 2| = '+rf.deviation.toFixed(3)+' · min Σ = '+Math.min(...rf.sum).toFixed(3);
  $('ordResponse').textContent='max |Σ − 2| = '+ro.deviation.toExponential(1);
  stems($('fuzzy-coef'),fuzzy.coefficients,size,tr('Coefficient index','Номер коэффициента'),tr('Value','Значение'),{colors:[FZ]});
  stems($('fuzzy-coef-ord'),ordinary.coefficients,size,tr('Coefficient index','Номер коэффициента'),tr('Value','Значение'),{colors:[OW]});
  const banks={fuzzy:waveletBank('fuzzy',shape),legall:waveletBank('legall'),ordinary:waveletBank(kind)};
  const atom=b=>{const t=b.synthesis[0].taps;const sym=t.every((v,i)=>Math.abs(v-t[t.length-1-i])<1e-12);
    return t.length+' '+tr('taps','отв.')+' · '+(sym?tr('symmetric','симметричный'):tr('asymmetric','несимметричный'))+' · '+(Math.min(...t)>=0?tr('non-negative','неотрицательный'):tr('sign-changing','знакопеременный'));};
  const yes=v=>v?tr('yes','да'):tr('no','нет');
  $('fuzzyCompare').innerHTML=compareTable(
    [tr('Property','Свойство'),tr('Fuzzy wavelet (Beg–Aamir)','Нечёткий вейвлет (Бег–Аамир)'),tr('Fuzzy synthesis + 5/3 dual','Нечёткий синтез + двойственный 5/3'),tr('Ordinary','Обычный')+': '+waveletNames()[kind]],
    [[tr('Synthesis low-pass atom','Синтезирующий НЧ-атом'),atom(banks.fuzzy),atom(banks.legall),atom(banks.ordinary)],
     [tr('Analysis = transpose of synthesis','Анализ = транспонированный синтез'),yes(true),yes(false),yes(true)],
     [tr('Condition (35): max |Σ − 2|','Условие (35): max |Σ − 2|'),rf.deviation.toFixed(3),tr('biorthogonal','биортогональный'),ro.deviation.toExponential(1)],
     [tr('Relative reconstruction error','Отн. ошибка восстановления'),sci(fuzzy.error),legall.error.toExponential(1),ordinary.error.toExponential(1)],
     [tr('Energy ratio ‖c‖²/‖x‖² (Parseval = 1)','Отношение энергий ‖c‖²/‖x‖² (Парсеваль = 1)'),fuzzy.energyRatio.toFixed(4),legall.energyRatio.toFixed(4),ordinary.energyRatio.toFixed(4)],
     [tr('Energy share in x<sub>p</sub>','Доля энергии в x<sub>p</sub>'),percent(fuzzy.approxShare),percent(legall.approxShare),percent(ordinary.approxShare)],
     [tr('Coefficients holding 99% energy','Коэффициенты с 99% энергии'),percent(fuzzy.sparsity),percent(legall.sparsity),percent(ordinary.sparsity)],
     [tr('Coefficient count (Remark 3)','Число коэффициентов (замечание 3)'),fuzzy.coefficients.length,legall.coefficients.length,ordinary.coefficients.length]]);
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
  if(k==='dft') {drawDFT();return;}
  if(k==='fuzzy') {drawFuzzy();return;}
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
$('main').addEventListener('click',event=>{
  if (selectFlowNode(event.target)) return;
  if (event.target.closest('.stack-link')) sourceChosen=true;
  const button=event.target.closest('button[data-key]');
  if(button) {if (button.dataset.key==='source') sourceChosen=true;
    state[button.dataset.key]=button.dataset.key==='dftN'?Number(button.dataset.option):button.dataset.option;render();
    document.querySelector('button[data-key="'+button.dataset.key+'"][aria-pressed="true"]').focus({preventScroll:true});}
});
$('main').addEventListener('change',event=>{if(event.target.id==='channel'){state.channel=event.target.value;draw();}});
let nextFrame;
function requestDraw(){cancelAnimationFrame(nextFrame);nextFrame=requestAnimationFrame(draw);}
$('main').addEventListener('input',event=>{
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
  if(page()==='fuzzy') render();
}
render();loadEEG();loadRates();
