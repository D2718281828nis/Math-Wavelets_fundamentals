# Wavelets for Python

This repo provides a pure Python implementation of Continuous and Discrete Wavelet Transforms. It is engineered for simplicity and seamless integration with the scientific Python ecosystem, including NumPy, SciPy, and Matplotlib. The library is intended for use in signal processing, time-frequency analysis, and data compression applications where wavelet transforms are a fundamental analytical tool.

## Features

*   **Continuous Wavelet Transform (CWT)**: Implementation of the CWT for multi-resolution signal analysis, providing a time-frequency representation of non-stationary signals.
*   **Inverse Continuous Wavelet Transform (ICWT)**: Methodology for signal reconstruction from CWT coefficients.
*   **Discrete Wavelet Transform (DWT)**: Efficient decomposition of signals into approximation and detail coefficients for multi-resolution analysis and data sub-band coding.
*   **Inverse Discrete Wavelet Transform (IDWT)**: Perfect reconstruction of signals from their DWT coefficients.
*   **Implemented Mother Wavelets**: Includes a selection of classical mother wavelets, such as Morlet, Ricker (Mexican Hat), Paul, and Gaussian derivatives.
*   **Scientific Computing Compatibility**: Designed to operate directly on NumPy arrays and integrate smoothly with other scientific libraries.



[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Interactive wavelet laboratory · Интерактивная вейвлет-лаборатория

[English](https://d2718281828nis.github.io/Math-Wavelets_fundamentals/) · [Русский](https://d2718281828nis.github.io/Math-Wavelets_fundamentals/?lang=ru)

Compare the Fourier spectrum, Morlet scalogram and Haar detail coefficients of a two-tone burst, a chirp or recorded EEG. Explore scale limits, causal Butterworth filtering, the Hilbert envelope, linear detrending and two-channel FastICA. The EEG excerpt uses four channels from seconds 20–24 of `dataset/EEG_example.edf`, sampled at 128 Hz. The EDF omits physical units, so the plots use arbitrary amplitude units.

Сравните спектр Фурье, скейлограмму Морле и коэффициенты детализации Хаара для двух гармоник, чирпа или записи ЭЭГ. Меняйте границы масштабов, исследуйте полосовой фильтр Баттерворта, огибающую Гильберта, удаление тренда и двухканальный FastICA. Для ЭЭГ используются четыре канала из интервала 20–24 с файла `dataset/EEG_example.edf` с частотой дискретизации 128 Гц. Единицы амплитуды в EDF не указаны.

[Synchronized plots](https://d2718281828nis.github.io/Math-Wavelets_fundamentals/#stack) stack the recorded EEG, scalogram, power at a chosen scale, and reconstructed DWT detail and approximation. Select the CWT mother (Morlet, Mexican hat, or first Gaussian derivative) and the DWT mother (Haar, Daubechies 4, or Symlet 4) independently. Scrub a single time cursor, change the window between 1, 2 and 4 seconds, or show the other three EEG channels for comparison.

[Синхронные графики](https://d2718281828nis.github.io/Math-Wavelets_fundamentals/?lang=ru#stack) показывают друг под другом запись ЭЭГ, скейлограмму, мощность на выбранном масштабе, деталь и аппроксимацию DWT. Материнские вейвлеты выбираются независимо для CWT (Морле, мексиканская шляпа, первая производная гауссианы) и DWT (Хаар, Добеши 4, симлет 4). Перемещайте общий курсор, выбирайте окно в 1, 2 или 4 секунды и сравнивайте сигналы всех четырёх каналов ЭЭГ.

The static site lives in `docs/`. To run it locally, use `python3 -m http.server 8000 --directory docs` from the repository root and open port 8000 in a browser. For GitHub Pages branch publishing, select `main` and `/docs` in **Settings → Pages**.
