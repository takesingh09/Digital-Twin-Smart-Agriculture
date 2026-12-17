import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateVPD, evaluateMoistureStatus, calculateBayHealthScore } from './greenhouseLogic';

test('calculateVPD returns correct Vapor Pressure Deficit values', () => {
  // At 25°C and 60% RH: SVP ≈ 3.17 kPa, VPD ≈ 3.17 * 0.40 ≈ 1.27 kPa
  const vpd = calculateVPD(25, 60);
  assert.ok(vpd >= 1.20 && vpd <= 1.35, `Expected VPD around 1.27, got ${vpd}`);

  // At 100% RH, VPD must be 0
  assert.equal(calculateVPD(22, 100), 0);
});

test('evaluateMoistureStatus correctly classifies soil moisture ranges', () => {
  assert.equal(evaluateMoistureStatus(35), 'critically_dry');
  assert.equal(evaluateMoistureStatus(43), 'low');
  assert.equal(evaluateMoistureStatus(65), 'optimal');
  assert.equal(evaluateMoistureStatus(82), 'saturated');
});

test('calculateBayHealthScore penalizes out-of-range sensor readings accurately', () => {
  const targets = {
    temp: [20, 26] as [number, number],
    humidity: [55, 75] as [number, number],
    moisture: [50, 75] as [number, number],
  };

  // Ideal conditions -> 100%
  const idealScore = calculateBayHealthScore(23, 65, 65, targets);
  assert.equal(idealScore, 100);

  // Bay 2 condition: moisture is 43% (7% below min 50%) -> score ≈ 100 - (7 * 2.5) = 82.5 -> 83
  const lowMoistureScore = calculateBayHealthScore(25.1, 58, 43, targets);
  assert.ok(lowMoistureScore < 95 && lowMoistureScore > 75);
});
