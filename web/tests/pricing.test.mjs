import test from 'node:test';
import assert from 'node:assert/strict';
import { getPricing, formatServicePrice } from '../src/lib/data/pricing.ts';
import { TILTAK } from '../src/lib/data/tiltak.ts';

test('change of use shows the exact estimate with and without VAT', () => {
  const price = formatServicePrice(getPricing('bruksendring'));
  assert.equal(price.excludingVat.replace(/\s/g, ' '), '25 000 kr');
  assert.equal(price.includingVat.replace(/\s/g, ' '), '31 250 kr');
});

test('new project choices exclude the retired catch-all service', () => {
  const available = TILTAK.filter(item => item.available && !item.hidden);
  assert.ok(available.some(item => item.slug === 'bruksendring'));
  assert.ok(!available.some(item => item.slug === 'andre'));
});
