import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateChildGrowthInput,
  validatePinCode,
  validateTransactionInput,
} from './validators';

test('validateTransactionInput rejects empty or negative amounts and invalid dates', () => {
  const bad = validateTransactionInput({
    amount: 0,
    category: '',
    date: '2026-02-30',
    description: '   ',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.amount);
  assert.ok(bad.errors.category);
  assert.ok(bad.errors.date);
  assert.ok(bad.errors.description);

  const good = validateTransactionInput({
    amount: 150000,
    category: 'Belanja Dapur',
    date: '2026-12-01',
    description: 'Sayur dan buah',
  });
  assert.equal(good.valid, true);
});

test('validateChildGrowthInput enforces valid child, date, weight, and height', () => {
  const bad = validateChildGrowthInput({
    childId: '',
    date: '',
    weightKg: -2,
    heightCm: 0,
  });
  assert.equal(bad.valid, false);
  assert.equal(Object.keys(bad.errors).length, 4);

  const good = validateChildGrowthInput({
    childId: 'child_1',
    date: '2026-12-01',
    weightKg: 12.5,
    heightCm: 88,
  });
  assert.equal(good.valid, true);
});

test('validatePinCode accepts 4-6 digits only', () => {
  assert.ok(validatePinCode('123'));
  assert.ok(validatePinCode('abcd'));
  assert.equal(validatePinCode('1234'), null);
  assert.equal(validatePinCode('123456'), null);
});
