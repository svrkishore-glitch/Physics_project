# PN Junction Depletion Width Simulator

Interactive 1D Silicon PN-junction depletion region simulator built with HTML5 Canvas and vanilla JavaScript, accompanied by a standalone unit-tested physics module.

- **Live Demo (GitHub Pages):** [https://svrkishore-glitch.github.io/Physics_project/](https://svrkishore-glitch.github.io/Physics_project/)

## Features

- Interactive sliders for acceptor concentration $N_a$ ($10^{14}\text{–}10^{19}\text{ cm}^{-3}$), donor concentration $N_d$ ($10^{14}\text{–}10^{19}\text{ cm}^{-3}$), and applied bias voltage $V$ ($-2.0\text{ V}$ to $+0.6\text{ V}$).
- Live calculation of built-in potential ($V_{bi}$), total depletion width ($W$), P-side extent ($x_p$), and N-side extent ($x_n$).
- Dual Canvas visualizations: spatial junction diagram with qualitative majority-carrier animation and $W$ vs doping sweep curves.

## Physics Equations & Constants (Silicon, 300 K)

$$V_{bi} = \frac{kT}{q}\ln\!\left(\frac{N_a N_d}{n_i^2}\right), \qquad W = \sqrt{\frac{2\varepsilon (N_a + N_d)(V_{bi} - V)}{q N_a N_d}}$$

$$x_p = W \frac{N_d}{N_a + N_d}, \qquad x_n = W \frac{N_a}{N_a + N_d}, \qquad N_a x_p = N_d x_n$$

| Parameter | Value | Unit |
|---|---|---|
| Elementary charge ($q$) | $1.602 \times 10^{-19}$ | $\text{C}$ |
| Silicon permittivity ($\varepsilon = \varepsilon_r \varepsilon_0$) | $1.036 \times 10^{-12}$ | $\text{F/cm}$ |
| Intrinsic carrier conc. ($n_i$ at 300 K) | $1.5 \times 10^{10}$ | $\text{cm}^{-3}$ |
| Thermal voltage ($kT/q$ at 300 K) | $0.02585$ | $\text{V}$ |

## Assumptions & Limitations

- Uses the idealized 1D **abrupt step-junction** and **full-depletion approximation** at fixed temperature ($300\text{ K}$).
- When $V_{bi} - V < 0.001\text{ V}$, the effective barrier is clamped at $0.001\text{ V}$ so $W$ stays finite; this educational model does not capture high-level injection, series resistance, bandgap narrowing above $\sim 10^{18}\text{ cm}^{-3}$, or incomplete ionization.
- Carrier animation is qualitative illustration rather than a drift-diffusion PDE solver.

## Structure & Testing

```text
Physics_project/
├── index.html                  # Primary GitHub Pages entry point
├── pn_junction_simulator.html  # Legacy filename redirecting to index.html
├── css/styles.css              # Scientific dark UI stylesheet
├── js/pnPhysics.js             # Pure UMD physics & formatting helpers
├── js/app.js                   # DOM bindings and Canvas rendering
└── tests/pnPhysics.test.mjs    # Node built-in unit tests
```

Run tests locally (requires Node.js 20+):

```bash
npm run check
npm test
```
