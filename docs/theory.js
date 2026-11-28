export function theoryPage(tr) {
  const experiment = (key, label) => '<p class="theory-experiment"><a href="#' + key + '">' + label + ' →</a></p>';
  return `<div class="theory theory-long">
    <section class="card theory-intro">
      <h2>${tr('From samples to a representation', 'От отсчётов к представлению сигнала')}</h2>
      <p>${tr('A transform replaces samples with coefficients in another basis. The Fourier basis describes frequency, wavelets describe frequency together with time, and the fuzzy transform describes local weighted averages. None of these representations is universally best: the choice depends on stationarity, the required resolution and the interpretation of the result.', 'Преобразование заменяет отсчёты коэффициентами в другом базисе. Базис Фурье описывает частоты, вейвлеты — частоты вместе со временем, а нечёткое преобразование — локальные взвешенные средние. Универсально лучшего представления нет: выбор зависит от стационарности, требуемого разрешения и интерпретации результата.')}</p>
      <p class="theory-note">${tr('Notation: $N$ is the sample count, $f_s$ the sampling rate, $n$ the sample index and $k$ the frequency-bin index. Formulas are rendered with MathJax; source links are collected in the bibliography below.', 'Обозначения: $N$ — число отсчётов, $f_s$ — частота дискретизации, $n$ — номер отсчёта, $k$ — номер частотного бина. Формулы отображаются с помощью MathJax; ссылки на источники собраны в библиографии ниже.')}</p>
    </section>

    <article class="card theory-section" id="theory-dft">
      <h2>${tr('Discrete Fourier transform (DFT)', 'Дискретное преобразование Фурье (DFT)')}</h2>
      <p>${tr('For a finite sequence $x[n]$, the DFT is its projection onto complex exponentials. The inverse transform restores the sequence exactly, up to floating-point error [1].', 'Для конечной последовательности $x[n]$ DFT — это проекция на комплексные экспоненты. Обратное преобразование восстанавливает последовательность точно, с точностью до ошибок округления [1].')}</p>
      <div class="math-block">\\[X[k]=\\sum_{n=0}^{N-1}x[n]e^{-i2\\pi kn/N},\\qquad
      x[n]=\\frac1N\\sum_{k=0}^{N-1}X[k]e^{i2\\pi kn/N}.\\]</div>
      <p>${tr('Bin $k$ corresponds to $f_k=kf_s/N$. Therefore $\\Delta f=f_s/N=1/T$: a longer observation improves frequency spacing, while increasing only the sampling rate does not. For real signals $X[N-k]=X[k]^*$, so the one-sided display contains bins $0\\leq k\\leq N/2$.', 'Бин $k$ соответствует частоте $f_k=kf_s/N$. Поэтому $\\Delta f=f_s/N=1/T$: увеличение длительности наблюдения уменьшает шаг по частоте, а само по себе увеличение частоты дискретизации — нет. Для вещественного сигнала $X[N-k]=X[k]^*$, поэтому односторонний спектр содержит бины $0\\leq k\\leq N/2$.')}</p>
      <div class="math-block">\\[\\sum_{n=0}^{N-1}|x[n]|^2=\\frac1N\\sum_{k=0}^{N-1}|X[k]|^2.\\]</div>
      <p>${tr('This is Parseval’s identity: the DFT redistributes energy but does not create it. The laboratory normalizes the one-sided amplitude by $N$, doubling interior bins; DC and Nyquist bins are not doubled.', 'Это равенство Парсеваля: DFT перераспределяет энергию, но не создаёт её. В лаборатории односторонняя амплитуда нормируется на $N$, внутренние бины удваиваются; бины нулевой частоты и Найквиста не удваиваются.')}</p>
      <h3>${tr('Leakage and windowing', 'Спектральная утечка и оконная обработка')}</h3>
      <p>${tr('A finite record implicitly applies a rectangular window. If the record does not contain an integer number of periods, energy spreads over neighboring bins. A Hann window $w[n]$ reduces sidelobes but broadens the main lobe; it changes the spectrum rather than eliminating the underlying uncertainty [2].', 'Конечная запись эквивалентна применению прямоугольного окна. Если запись содержит нецелое число периодов, энергия распределяется по соседним бинам. Окно Ханна $w[n]$ уменьшает боковые лепестки, но расширяет главный; оно изменяет спектр, а не устраняет исходную неопределённость [2].')}</p>
      <div class="math-block">\\[w_H[n]=\\frac12\\left(1-\\cos\\frac{2\\pi n}{N-1}\\right),\\qquad
      A_k=\\frac{c_k}{N\\bar w}\\left|\\sum_{n=0}^{N-1}w[n]x[n]e^{-i2\\pi kn/N}\\right|,\\]</div>
      <p>${tr('where $\\bar w=N^{-1}\\sum_nw[n]$ compensates the coherent gain, $c_k=2$ inside the band and $c_k=1$ at DC and Nyquist. FFT is an $O(N\\log N)$ algorithm for computing the same DFT, not a different transform [1].', 'где $\\bar w=N^{-1}\\sum_nw[n]$ компенсирует когерентное усиление, $c_k=2$ внутри полосы и $c_k=1$ на нулевой частоте и Найквисте. FFT — алгоритм вычисления того же DFT за $O(N\\log N)$, а не другое преобразование [1].')}</p>
      ${experiment('dft', tr('Open DFT examples', 'Открыть примеры DFT'))}
    </article>

    <article class="card theory-section" id="theory-cwt">
      <h2>${tr('Continuous wavelet transform (CWT)', 'Непрерывное вейвлет-преобразование (CWT)')}</h2>
      <p>${tr('A mother wavelet $\\psi$ is scaled by $a>0$ and translated by $b$. Unlike a Fourier exponential, it is localized in time [3, 4].', 'Материнский вейвлет $\\psi$ масштабируется параметром $a>0$ и сдвигается на $b$. В отличие от экспоненты Фурье, он локализован во времени [3, 4].')}</p>
      <div class="math-block">\\[\\psi_{a,b}(t)=\\frac1{\\sqrt a}\\psi\\!\\left(\\frac{t-b}{a}\\right),\\qquad
      W_x(a,b)=\\langle x,\\psi_{a,b}\\rangle=\\int_{-\\infty}^{\\infty}x(t)\\psi_{a,b}^*(t)\\,dt.\\]</div>
      <p>${tr('Small scales respond to rapid changes; large scales respond to slow components. The scalogram shows $|W_x(a,b)|^2$. The usual invertibility condition is $0<C_\\psi<\\infty$, where', 'Малые масштабы реагируют на быстрые изменения, большие — на медленные компоненты. Скейлограмма показывает $|W_x(a,b)|^2$. Обычное условие обратимости: $0<C_\\psi<\\infty$, где')}</p>
      <div class="math-block">\\[C_\\psi=\\int_{-\\infty}^{\\infty}\\frac{|\\widehat\\psi(\\omega)|^2}{|\\omega|}\\,d\\omega.\\]</div>
      <p>${tr('For a wavelet with angular spectral peak $\\omega_\\psi$, this laboratory uses the pseudo-frequency $f\\approx\\omega_\\psi f_s/(2\\pi a)$. It is a mapping of scale to frequency, not an instantaneous-frequency estimate. The implementation samples real-valued mothers at integer scales and extends the signal with zeros; edge coefficients, especially at large scales, are therefore less reliable. Practical CWT interpretation is discussed in [6].', 'Для вейвлета с угловой частотой спектрального пика $\\omega_\\psi$ в лаборатории используется псевдочастота $f\\approx\\omega_\\psi f_s/(2\\pi a)$. Это соответствие масштаба и частоты, а не оценка мгновенной частоты. Реализация использует вещественные материнские функции на целых масштабах и дополнение нулями; краевые коэффициенты, особенно на больших масштабах, менее надёжны. Практическая интерпретация CWT рассмотрена в [6].')}</p>
      ${experiment('explore', tr('Compare CWT and FFT', 'Сравнить CWT и FFT'))}
    </article>

    <article class="card theory-section" id="theory-dwt">
      <h2>${tr('Discrete wavelet transform and multiresolution analysis', 'Дискретное вейвлет-преобразование и многомасштабный анализ')}</h2>
      <p>${tr('The fast DWT applies low-pass $h$ and high-pass $g$ filters, then downsamples both outputs by two. Repeating this operation on the approximation produces the Mallat pyramid [4, 5].', 'Быстрое DWT применяет низкочастотный $h$ и высокочастотный $g$ фильтры, после чего прореживает оба результата вдвое. Повторение операции для аппроксимации даёт пирамиду Малла [4, 5].')}</p>
      <div class="math-block">\\[a_{j+1}[k]=\\sum_n h[n-2k]a_j[n],\\qquad
      d_{j+1}[k]=\\sum_n g[n-2k]a_j[n].\\]</div>
      <p>${tr('For an orthonormal filter bank, $g[n]=(-1)^n h[L-1-n]$ and synthesis uses the transpose filters. Each level halves the coefficient count. Nominal bands are only approximate because practical filters overlap in frequency.', 'Для ортонормированного банка фильтров $g[n]=(-1)^n h[L-1-n]$, а синтез использует транспонированные фильтры. На каждом уровне число коэффициентов уменьшается вдвое. Номинальные частотные полосы приближённы, поскольку полосы реальных фильтров перекрываются.')}</p>
      <div class="math-block">\\[a_1[k]=\\frac{x[2k]+x[2k+1]}{\\sqrt2},\\qquad
      d_1[k]=\\frac{x[2k]-x[2k+1]}{\\sqrt2}\\quad\\text{(Haar)}.\\]</div>
      <p>${tr('Haar gives exact block averages and differences; Daubechies and Symlet filters trade compact support, vanishing moments and symmetry [3]. The synchronized plots reconstruct a selected band onto the original sample grid with periodic boundaries.', 'Хаар вычисляет точные блочные суммы и разности; фильтры Добеши и симлеты по-разному сочетают компактный носитель, число нулевых моментов и симметрию [3]. Синхронные графики восстанавливают выбранную полосу на исходной сетке с периодическими граничными условиями.')}</p>
      ${experiment('stack', tr('Inspect DWT bands', 'Исследовать полосы DWT'))}
    </article>

    <article class="card theory-section" id="theory-fuzzy">
      <h2>${tr('Fuzzy transform and fuzzy wavelets', 'Нечёткое преобразование и нечёткие вейвлеты')}</h2>
      <p>${tr('The F-transform starts with a fuzzy partition: nonnegative membership functions $A_k$ localized around ordered nodes and satisfying $\\sum_kA_k(t)=1$. For equally spaced triangular functions with spacing $h$,', 'F-transform начинается с нечёткого разбиения: неотрицательные функции принадлежности $A_k$ локализованы около упорядоченных узлов и удовлетворяют условию $\\sum_kA_k(t)=1$. Для равноотстоящих треугольных функций с шагом $h$')}</p>
      <div class="math-block">\\[\\widetilde A_k(t)=\\max\\!\\left(0,1-\\frac{|t-t_k|}{h}\\right),\\qquad
      A_k(t)=\\frac{\\widetilde A_k(t)}{\\sum_j\\widetilde A_j(t)}.\\]</div>
      <p>${tr('The direct transform computes local weighted averages; the inverse transform blends them using the same partition [7]. Unlike the inverse DFT, this is generally an approximation, not exact reconstruction.', 'Прямое преобразование вычисляет локальные взвешенные средние; обратное объединяет их с помощью того же разбиения [7]. В отличие от обратного DFT, это в общем случае аппроксимация, а не точное восстановление.')}</p>
      <div class="math-block">\\[G_k=\\frac{\\int_a^b x(t)A_k(t)\\,dt}{\\int_a^bA_k(t)\\,dt},\\qquad
      x_F(t)=\\sum_{k=1}^{M}G_kA_k(t).\\]</div>
      <p>${tr('The notebook and interactive section evaluate the integrals on a uniform sample grid using trapezoidal weights. A Gaussian partition replaces the triangular membership function by $\\widetilde A_k(t)=\\exp(-(t-t_k)^2/(2\\sigma^2))$, followed by the same normalization. Increasing the node count usually reduces approximation error while retaining finer local variation.', 'В ноутбуке и интерактивной секции интегралы вычисляются на равномерной сетке с весами метода трапеций. В гауссовом разбиении треугольная функция заменяется на $\\widetilde A_k(t)=\\exp(-(t-t_k)^2/(2\\sigma^2))$ с последующей той же нормировкой. Увеличение числа узлов обычно уменьшает ошибку аппроксимации и сохраняет более мелкие локальные изменения.')}</p>
      <h3>${tr('How fuzzy wavelets extend the F-transform', 'Как нечёткие вейвлеты развивают F-transform')}</h3>
      <p>${tr('Beg and Aamir construct a multiresolution filter bank from normalized fuzzy basic functions [8]. If $D$ denotes downsampling, $f[n]=(-1)^n$ shifts the spectrum, and $\\widetilde A[n]=A[-n]$, the first-stage low- and high-pass channels are', 'Бег и Аамир строят многомасштабный банк фильтров из нормированных нечётких базисных функций [8]. Если $D$ — прореживание, $f[n]=(-1)^n$ сдвигает спектр, а $\\widetilde A[n]=A[-n]$, то низкочастотный и высокочастотный каналы первого уровня имеют вид')}</p>
      <div class="math-block">\\[x_1=D(x*\\widetilde A),\\qquad y_1=D(x*\\widetilde{Af}).\\]</div>
      <p>${tr('Further stages decompose $x_1$. This construction has additional orthogonality and synthesis conditions; it is not identical to taking two arbitrary F-transform approximations.', 'На следующих уровнях разлагается $x_1$. Эта конструкция требует дополнительных условий ортогональности и синтеза; она не тождественна двум произвольным F-transform-аппроксимациям.')}</p>
      <p class="theory-note">${tr('Scope of the demo: the interactive section implements the notebook’s direct/inverse F-transform. Its “detail between resolutions” is $x_{F,M}-x_{F,M/2}$, an educational multiresolution comparison, not the complete Beg–Aamir orthogonal fuzzy-wavelet filter bank.', 'Границы демонстрации: интерактивная секция реализует прямой и обратный F-transform из ноутбука. «Деталь между разрешениями» — это $x_{F,M}-x_{F,M/2}$, учебное сравнение масштабов, а не полный ортогональный банк нечётких вейвлет-фильтров Бега–Аамира.')}</p>
      ${experiment('fuzzy', tr('Open the fuzzy-transform experiment', 'Открыть эксперимент с F-transform'))}
    </article>

    <article class="card theory-section" id="theory-processing">
      <h2>${tr('Filtering, analytic signal and detrending', 'Фильтрация, аналитический сигнал и удаление тренда')}</h2>
      <h3>${tr('Butterworth band-pass filter', 'Полосовой фильтр Баттерворта')}</h3>
      <p>${tr('An analog low-pass Butterworth prototype of order $p$ has $|H(i\\Omega)|^2=(1+\\Omega^{2p})^{-1}$. Frequency mapping and the bilinear transform produce the digital band-pass filter. Its cutoff frequencies are half-power points; increasing the order sharpens transitions but also changes phase delay. The laboratory uses causal filtering and zero initial state, so a startup transient is visible.', 'Аналоговый низкочастотный прототип Баттерворта порядка $p$ имеет $|H(i\\Omega)|^2=(1+\\Omega^{2p})^{-1}$. Частотное преобразование и билинейное отображение дают цифровой полосовой фильтр. На частотах среза мощность падает вдвое; рост порядка делает переход круче, но меняет фазовую задержку. В лаборатории используется причинная фильтрация с нулевым начальным состоянием, поэтому виден переходный процесс.')}</p>
      <h3>${tr('Hilbert transform and envelope', 'Преобразование Гильберта и огибающая')}</h3>
      <div class="math-block">\\[z(t)=x(t)+i\\mathcal H\\{x\\}(t),\\qquad e(t)=|z(t)|.\\]</div>
      <p>${tr('The implementation doubles positive frequencies, removes negative ones and preserves DC and Nyquist. The envelope is easiest to interpret for a narrowband signal; for a wideband mixture, $|z(t)|$ need not follow every visually perceived oscillation.', 'Реализация удваивает положительные частоты, удаляет отрицательные и сохраняет нулевую частоту и Найквиста. Огибающая проще всего интерпретируется для узкополосного сигнала; для широкополосной смеси $|z(t)|$ не обязана повторять каждое визуально выделяемое изменение.')}</p>
      <h3>${tr('Least-squares linear detrending', 'Удаление линейного тренда методом наименьших квадратов')}</h3>
      <div class="math-block">\\[(\\widehat m,\\widehat b)=\\arg\\min_{m,b}\\sum_{n=0}^{N-1}(x[n]-mt_n-b)^2,\\qquad r[n]=x[n]-\\widehat mt_n-\\widehat b.\\]</div>
      <p>${tr('The residual has zero sample mean and zero fitted slope. A fitted line can also include a real slow physiological component, so detrending is a modeling choice, not a neutral preprocessing step.', 'Остаток имеет нулевое выборочное среднее и нулевой оценённый наклон. В подобранную прямую может войти и реальная медленная физиологическая компонента, поэтому удаление тренда — модельное допущение, а не нейтральный шаг предобработки.')}</p>
      ${experiment('filter', tr('Open signal-processing experiments', 'Открыть эксперименты обработки сигналов'))}
    </article>

    <article class="card theory-section" id="theory-ica">
      <h2>${tr('Independent component analysis (ICA)', 'Анализ независимых компонент (ICA)')}</h2>
      <div class="math-block">\\[\\mathbf x=\\mathbf A\\mathbf s,\\qquad \\widehat{\\mathbf s}=\\mathbf W(\\mathbf x-\\boldsymbol\\mu).\\]</div>
      <p>${tr('ICA assumes linear instantaneous mixtures of statistically independent, non-Gaussian sources. FastICA whitens observations and seeks projections with high non-Gaussianity; this lab uses a $\\tanh$ nonlinearity [9]. Sign, scale and component order remain undetermined. With two observed channels, at most two components can be estimated, and statistical independence alone does not establish a physiological origin.', 'ICA предполагает линейные мгновенные смеси статистически независимых негауссовых источников. FastICA отбеливает наблюдения и ищет проекции с высокой негауссовостью; здесь используется нелинейность $\\tanh$ [9]. Знак, масштаб и порядок компонент остаются неопределёнными. По двум каналам можно оценить не более двух компонент, а статистическая независимость сама по себе не доказывает физиологическое происхождение.')}</p>
      ${experiment('ica', tr('Open FastICA', 'Открыть FastICA'))}
    </article>

    <section class="card bibliography" id="bibliography">
      <h2>${tr('Textbooks and scientific articles', 'Учебники и научные статьи')}</h2>
      <ol>
        <li>J. W. Cooley, J. W. Tukey. “An Algorithm for the Machine Calculation of Complex Fourier Series.” <i>Mathematics of Computation</i> 19 (1965), 297–301. <a href="https://doi.org/10.1090/S0025-5718-1965-0178586-1" target="_blank" rel="noopener">doi:10.1090/S0025-5718-1965-0178586-1</a>.</li>
        <li>F. J. Harris. “On the Use of Windows for Harmonic Analysis with the Discrete Fourier Transform.” <i>Proceedings of the IEEE</i> 66(1) (1978), 51–83. <a href="https://doi.org/10.1109/PROC.1978.10837" target="_blank" rel="noopener">doi:10.1109/PROC.1978.10837</a>.</li>
        <li>I. Daubechies. <i>Ten Lectures on Wavelets</i>. SIAM, 1992. <a href="https://doi.org/10.1137/1.9781611970104" target="_blank" rel="noopener">doi:10.1137/1.9781611970104</a>.</li>
        <li>S. Mallat. <i>A Wavelet Tour of Signal Processing: The Sparse Way</i>, 3rd ed. Academic Press, 2008. <a href="https://www.sciencedirect.com/book/9780123743701/a-wavelet-tour-of-signal-processing" target="_blank" rel="noopener">${tr('Publisher page', 'Страница издателя')}</a>.</li>
        <li>S. Mallat. “A Theory for Multiresolution Signal Decomposition: The Wavelet Representation.” <i>IEEE TPAMI</i> 11(7) (1989), 674–693. <a href="https://doi.org/10.1109/34.192463" target="_blank" rel="noopener">doi:10.1109/34.192463</a>.</li>
        <li>C. Torrence, G. P. Compo. “A Practical Guide to Wavelet Analysis.” <i>Bulletin of the American Meteorological Society</i> 79(1) (1998), 61–78. <a href="https://doi.org/10.1175/1520-0477(1998)079%3C0061:APGTWA%3E2.0.CO;2" target="_blank" rel="noopener">doi:10.1175/1520-0477(1998)079&lt;0061:APGTWA&gt;2.0.CO;2</a>.</li>
        <li>I. Perfilieva. “Fuzzy Transforms: Theory and Applications.” <i>Fuzzy Sets and Systems</i> 157(8) (2006), 993–1023. <a href="https://doi.org/10.1016/j.fss.2005.11.012" target="_blank" rel="noopener">doi:10.1016/j.fss.2005.11.012</a>.</li>
        <li>I. Beg, K. M. Aamir. <i>Fuzzy Wavelets</i> (2011). <a href="https://github.com/D2718281828nis/Math-Wavelets_fundamentals/blob/main/fuzzywavelet.pdf" target="_blank" rel="noopener">${tr('Manuscript in this repository', 'Рукопись в репозитории')}</a>. ${tr('The F-transform definitions used here refer to Perfilieva [7].', 'Использованные определения F-transform восходят к работе Перфильевой [7].')}</li>
        <li>A. Hyvärinen, E. Oja. “Independent Component Analysis: Algorithms and Applications.” <i>Neural Networks</i> 13(4–5) (2000), 411–430. <a href="https://doi.org/10.1016/S0893-6080(00)00026-5" target="_blank" rel="noopener">doi:10.1016/S0893-6080(00)00026-5</a>.</li>
        <li>M. W. Frazier. <i>An Introduction to Wavelets Through Linear Algebra</i>. Springer, 1999. <a href="https://doi.org/10.1007/978-1-4612-0005-0" target="_blank" rel="noopener">doi:10.1007/978-1-4612-0005-0</a>.</li>
      </ol>
      <p>${tr('Repository sources:', 'Материалы репозитория:')} <a href="https://github.com/D2718281828nis/Math-Wavelets_fundamentals/blob/main/example%20DFT%20discrete%20Fourier%20transform.ipynb" target="_blank" rel="noopener">DFT notebook</a> · <a href="https://github.com/D2718281828nis/Math-Wavelets_fundamentals/blob/main/example%20Fuzzy%20wavelet.ipynb" target="_blank" rel="noopener">Fuzzy wavelet notebook</a> · <a href="https://github.com/D2718281828nis/Math-Wavelets_fundamentals/blob/main/wavelets-CWT-DWT-for-EEG-ECG.ipynb" target="_blank" rel="noopener">CWT/DWT notebook</a>.</p>
    </section>
  </div>`;
}
