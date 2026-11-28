import {rate, size, signal, spectrum, dft, dftExample, inverseDFT, fuzzySignal, fuzzyAnalysis, haar, cwtPower, scaleHz, hilbert, butterBandpass, Detrending, fastICA, rms} from './dsp.js';
import {stackPanel, drawStack} from './stack.js';
import {lines, stems, heat, colors, waveArt} from './charts.js';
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
  fuzzyBasis:'triangular',fuzzyNodes:32,fuzzyNoise:0.1};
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
  fuzzy:tr('Build a fuzzy partition, compute local coefficients and compare two approximation resolutions.', 'Постройте нечёткое разбиение, вычислите локальные коэффициенты и сравните два разрешения аппроксимации.'),
  scales:tr('Change the scale interval and follow the same event across both scalograms.','Меняйте диапазон масштабов и сравнивайте одно событие на двух скейлограммах.'),
  ica:tr('Separate two observed channels into statistically independent components.','Разложите два наблюдаемых канала на статистически независимые компоненты.'),
  filter:tr('Isolate a frequency band with the causal Butterworth filter from the notebook.','Выделите частотную полосу причинным фильтром Баттерворта из ноутбука.'),
  hilbert:tr('Build the analytic signal and trace its instantaneous amplitude.','Постройте аналитический сигнал и проследите за изменением его мгновенной амплитуды.'),
  detrend:tr('Fit a straight line to a drifting signal and inspect the residual.','Подберите прямую к сигналу с дрейфом и исследуйте остаток.'),
  theory:tr('Definitions, formulas, implementation limits and primary literature for every experiment.','Определения, формулы, ограничения реализации и первоисточники для каждого эксперимента.')
};}
let sourceChosen=false;
let eeg, eegError=false, cachedKey='', cachedPower, cachedPeak;
const unit = k => ({freq:hz(),dftFreq1:hz(),dftFreq2:hz(),low:hz(),high:hz(),mix:'',min:'',max:'',level:'',order:'',drift:'',depth:'',fuzzyNodes:'',fuzzyNoise:''})[k];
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
function fuzzyView() {
  const settings=buttons('fuzzyBasis',[['triangular',tr('Triangular','Треугольные')],['gaussian',tr('Gaussian','Гауссовы')]])+
    slider('fuzzyNodes',tr('Fine nodes','Узлы тонкой сетки'),8,64)+slider('fuzzyNoise',tr('Noise level','Уровень шума'),0,.5,.05);
  return '<section class="card source"><h2>'+tr('Fuzzy partition','Нечёткое разбиение')+'</h2><span class="metrics">512 '+tr('samples','отсчётов')+' · 0–2 '+sec()+'</span><div class="controls">'+settings+'</div></section>'+
    card('fuzzy-approx',tr('Direct and inverse F-transform','Прямое и обратное F-преобразование'),tr('The signal combines 3 Hz and a 6 Hz component after one second. Fine and coarse approximations use M and approximately M/2 nodes.','Сигнал содержит 3 Гц и компоненту 6 Гц после первой секунды. Тонкая и грубая аппроксимации используют M и примерно M/2 узлов.'),{tag:'F-transform',foot:legend([tr('Input with reproducible noise','Вход с воспроизводимым шумом'),tr('Fine reconstruction','Тонкая аппроксимация'),tr('Coarse reconstruction','Грубая аппроксимация')])+readout('fuzzyStats')})+
    '<div class="grid">'+card('fuzzy-basis',tr('Normalized basic functions','Нормированные базисные функции'),tr('Five evenly spaced members of the partition. At every sample, all basis functions sum to one up to numerical precision.','Пять равномерно выбранных функций разбиения. В каждом отсчёте сумма всех базисных функций равна единице с численной точностью.'),{grid:true,foot:readout('fuzzyPartition')})+
    card('fuzzy-coefficients',tr('Fuzzy coefficients','Нечёткие коэффициенты'),tr('Each coefficient is a weighted local average of the signal around its node.','Каждый коэффициент — взвешенное локальное среднее сигнала около своего узла.'),{grid:true,tag:'G[k]'})+'</div>'+
    card('fuzzy-detail',tr('Detail between two resolutions','Деталь между двумя разрешениями'),tr('Fine approximation minus coarse approximation. This is a multiresolution illustration, not the full orthogonal fuzzy-wavelet filter bank from Beg–Aamir.','Тонкая аппроксимация минус грубая. Это иллюстрация многомасштабного анализа, а не полный ортогональный банк нечётких вейвлет-фильтров Бега–Аамира.'),{foot:'<a class="stack-link" href="#theory">'+tr('Read the distinction in the theory section','Подробнее о различии в теории')+' →</a>'})+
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
function drawFuzzy() {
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
$('main').addEventListener('click',event=>{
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
render();loadEEG();
