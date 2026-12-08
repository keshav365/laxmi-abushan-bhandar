import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JAIPUR_BENCHMARK_INPUTS,
  calculateIndiaBullionRates,
  fetchLiveBullionRates,
  formatInr,
  formatIstTimestamp,
} from './bullion.js';

test('formatInr formats Indian currency grouping cleanly', () => {
  assert.equal(formatInr(124020), '₹1,24,020');
  assert.equal(formatInr(151480), '₹1,51,480');
  assert.equal(formatInr(1401), '₹1,401');
});

test('calculateIndiaBullionRates computes 24K, 22K, 18K gold and 999/925 silver accurately', () => {
  const rates = calculateIndiaBullionRates({
    xauUsdPerOz: 3795.15,
    xagUsdPerOz: 46.35,
    usdToInr: 93.10,
    updatedAt: '2026-12-06T12:00:00Z',
    source: 'Live Spot-Linked (IST)',
    isLive: true,
  });

  assert.equal(rates.isLive, true);
  assert.ok(rates.metals.gold24k.per10g > rates.metals.gold22k.per10g);
  assert.ok(rates.metals.gold22k.per10g > rates.metals.gold18k.per10g);
  assert.equal(rates.metals.gold24k.per1g, Math.round(rates.metals.gold24k.per10g / 10));
  assert.ok(rates.metals.silver999.per1kg > 100000);
  assert.ok(rates.metals.silver999.per10g > rates.metals.silver925.per10g);
});

test('calculateIndiaBullionRates rejects non-positive inputs', () => {
  assert.throws(() =>
    calculateIndiaBullionRates({
      xauUsdPerOz: 0,
      xagUsdPerOz: 45,
      usdToInr: 93,
    })
  );
});

test('fetchLiveBullionRates parses live API feeds when available', async () => {
  const mockFetch = async (url) => {
    if (url.includes('/price/XAU')) {
      return {
        ok: true,
        json: async () => ({ price: 3800, updatedAt: '2026-12-06T12:30:00Z' }),
      };
    }
    if (url.includes('/price/XAG')) {
      return {
        ok: true,
        json: async () => ({ price: 47 }),
      };
    }
    if (url.includes('open.er-api.com')) {
      return {
        ok: true,
        json: async () => ({ rates: { INR: 93.0 } }),
      };
    }
    return { ok: false };
  };

  const live = await fetchLiveBullionRates(mockFetch);
  assert.equal(live.isLive, true);
  assert.equal(live.source, 'Live Spot-Linked (IST)');
  assert.equal(live.xauUsdPerOz, 3800);
  assert.equal(live.usdToInr, 93);
});

test('fetchLiveBullionRates falls back cleanly to Jaipur benchmark on network error', async () => {
  const failingFetch = async () => {
    throw new Error('Network unreachable');
  };

  const fallback = await fetchLiveBullionRates(failingFetch);
  assert.equal(fallback.isLive, false);
  assert.equal(fallback.source, JAIPUR_BENCHMARK_INPUTS.source);
  assert.ok(fallback.metals.gold24k.per10g > 100000);
  assert.match(formatIstTimestamp('2026-12-06T12:00:00Z'), /IST$/);
});
