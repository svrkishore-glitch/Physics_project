import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  CONSTANTS,
  computeDepletion,
  sampleDopingSweep,
  fmtCm,
  fmtSci,
} = require('../js/pnPhysics.js');

test('zero-bias symmetric silicon junction matches analytical values', () => {
  const res = computeDepletion({ naExp: 16, ndExp: 16, appliedVoltage: 0 });
  const expectedVbi = CONSTANTS.Vt * Math.log((1e16 * 1e16) / (CONSTANTS.ni ** 2));
  assert.ok(Math.abs(res.Vbi - expectedVbi) < 1e-12);
  assert.equal(res.isBarrierClamped, false);
  assert.ok(Math.abs(res.xp - res.xn) < 1e-15);
  assert.ok(Math.abs(res.xp + res.xn - res.W) < 1e-15);
  // Symmetric 1e16 Si at 300 K is ~0.415 um
  assert.ok(res.W > 3e-5 && res.W < 6e-5);
});

test('bias polarity widens W under reverse bias and narrows W under forward bias', () => {
  const rev = computeDepletion({ naExp: 16, ndExp: 16, appliedVoltage: -2.0 });
  const zero = computeDepletion({ naExp: 16, ndExp: 16, appliedVoltage: 0.0 });
  const fwd = computeDepletion({ naExp: 16, ndExp: 16, appliedVoltage: 0.4 });

  assert.ok(rev.W > zero.W);
  assert.ok(zero.W > fwd.W);
});

test('asymmetric doping satisfies charge neutrality Na*xp = Nd*xn and extends deeper into lightly doped side', () => {
  const res = computeDepletion({ naExp: 18, ndExp: 15, appliedVoltage: -1.0 });
  const lhs = res.Na * res.xp;
  const rhs = res.Nd * res.xn;
  const relErr = Math.abs(lhs - rhs) / Math.max(lhs, rhs);
  assert.ok(relErr < 1e-12);
  assert.ok(res.xp < res.xn);
});

test('forward voltage above Vbi clamps Veff cleanly without NaN or Infinity', () => {
  const res = computeDepletion({ naExp: 14, ndExp: 14, appliedVoltage: 1.5 });
  assert.equal(res.isBarrierClamped, true);
  assert.equal(res.Veff, CONSTANTS.MIN_EFF_VOLTAGE);
  assert.ok(Number.isFinite(res.W) && res.W > 0);
});

test('doping sweep decreases monotonically as doping increases and units format cleanly', () => {
  const { naSweep, ndSweep, maxW } = sampleDopingSweep({
    naExp: 16,
    ndExp: 16,
    appliedVoltage: 0,
  });
  assert.equal(naSweep.length, 201);
  assert.equal(ndSweep.length, 201);
  assert.ok(maxW > 0 && Number.isFinite(maxW));
  assert.ok(naSweep[0].W > naSweep[naSweep.length - 1].W);
  assert.match(fmtCm(5e-5), /nm$/);
  assert.match(fmtCm(5e-4), /μm$/);
  assert.match(fmtSci(1e16), /10¹⁶$/);
});
