(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PNPhysics = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  // Silicon material constants at T = 300 K (cgs units used for doping cm^-3)
  const CONSTANTS = Object.freeze({
    q: 1.602e-19,     // Elementary charge [C]
    eps: 1.036e-12,   // Silicon permittivity eps_r * eps_0 [F/cm]
    ni: 1.5e10,       // Intrinsic carrier concentration in Si at 300 K [cm^-3]
    Vt: 0.02585,      // Thermal voltage kT/q at 300 K [V]
    MIN_EFF_VOLTAGE: 0.001 // Numerical clamp preventing non-positive sqrt argument
  });

  function supScript(n) {
    const sups = {
      '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
      '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻'
    };
    return String(n).split('').map((c) => sups[c] || c).join('');
  }

  function fmtSci(v) {
    if (!Number.isFinite(v) || v <= 0) return '0';
    const exp = Math.floor(Math.log10(v));
    const man = v / Math.pow(10, exp);
    return man.toFixed(2) + '×10' + supScript(exp);
  }

  function fmtCm(v) {
    if (!Number.isFinite(v) || v < 0) return '—';
    if (v < 1e-4) return (v * 1e7).toFixed(2) + ' nm';
    if (v < 0.1) return (v * 1e4).toFixed(2) + ' μm';
    return v.toFixed(4) + ' cm';
  }

  /**
   * Compute 1D abrupt silicon PN-junction depletion metrics under the
   * full-depletion approximation at 300 K.
   */
  function computeDepletion({ naExp = 16, ndExp = 16, appliedVoltage = 0 } = {}) {
    if (!Number.isFinite(naExp) || !Number.isFinite(ndExp) || !Number.isFinite(appliedVoltage)) {
      throw new TypeError('naExp, ndExp, and appliedVoltage must be finite numbers');
    }

    const { q, eps, ni, Vt, MIN_EFF_VOLTAGE } = CONSTANTS;
    const Na = Math.pow(10, naExp);
    const Nd = Math.pow(10, ndExp);

    const Vbi = Vt * Math.log((Na * Nd) / (ni * ni));
    const rawVeff = Vbi - appliedVoltage;
    const isBarrierClamped = rawVeff < MIN_EFF_VOLTAGE;
    const Veff = isBarrierClamped ? MIN_EFF_VOLTAGE : rawVeff;

    const W = Math.sqrt((2 * eps * (Na + Nd) * Veff) / (q * Na * Nd));
    const xp = (W * Nd) / (Na + Nd);
    const xn = (W * Na) / (Na + Nd);

    return { Na, Nd, V: appliedVoltage, Vbi, Veff, W, xp, xn, isBarrierClamped };
  }

  /**
   * Sample W vs Na (fixed Nd) and W vs Nd (fixed Na) across [minExp, maxExp].
   */
  function sampleDopingSweep({
    naExp = 16,
    ndExp = 16,
    appliedVoltage = 0,
    minExp = 14,
    maxExp = 19,
    steps = 200
  } = {}) {
    const naSweep = [];
    const ndSweep = [];
    let maxW = 0;

    for (let i = 0; i <= steps; i++) {
      const exp = minExp + (i / steps) * (maxExp - minExp);
      const pNa = computeDepletion({ naExp: exp, ndExp, appliedVoltage });
      const pNd = computeDepletion({ naExp, ndExp: exp, appliedVoltage });
      naSweep.push({ exp, N: pNa.Na, W: pNa.W });
      ndSweep.push({ exp, N: pNd.Nd, W: pNd.W });
      maxW = Math.max(maxW, pNa.W, pNd.W);
    }

    return { naSweep, ndSweep, maxW };
  }

  return {
    CONSTANTS,
    supScript,
    fmtSci,
    fmtCm,
    computeDepletion,
    sampleDopingSweep
  };
});
