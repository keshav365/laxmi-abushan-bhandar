const TROY_OUNCE_IN_GRAMS = 31.1034768;
// Standard Indian landed bullion factor: 6% customs duty + 3% GST (1.06 * 1.03)
const INDIA_LANDED_MULTIPLIER = 1.0918;

export const JAIPUR_BENCHMARK_INPUTS = {
  xauUsdPerOz: 3795.15,
  xagUsdPerOz: 46.3535,
  usdToInr: 93.10,
  updatedAt: '2026-12-06T05:30:00Z',
  source: 'Jaipur Morning Benchmark',
  isLive: false,
};

function roundToNearestTen(value) {
  return Math.round(value / 10) * 10;
}

function roundToWholeRupee(value) {
  return Math.round(value);
}

export function formatInr(amount) {
  const safeValue = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safeValue.toLocaleString('en-IN')}`;
}

export function formatIstTimestamp(input) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return 'Today · IST';
  }
  const datePart = date.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} · ${timePart.toUpperCase()} IST`;
}

export function calculateIndiaBullionRates({
  xauUsdPerOz,
  xagUsdPerOz,
  usdToInr,
  updatedAt = new Date().toISOString(),
  source = 'Live Spot-Linked (IST)',
  isLive = true,
}) {
  if (
    !Number.isFinite(xauUsdPerOz) ||
    xauUsdPerOz <= 0 ||
    !Number.isFinite(xagUsdPerOz) ||
    xagUsdPerOz <= 0 ||
    !Number.isFinite(usdToInr) ||
    usdToInr <= 0
  ) {
    throw new Error('Invalid bullion spot or FX rate inputs.');
  }

  const goldInrPerGram24k =
    (xauUsdPerOz * usdToInr * INDIA_LANDED_MULTIPLIER) / TROY_OUNCE_IN_GRAMS;
  const silverInrPerGram999 =
    (xagUsdPerOz * usdToInr * INDIA_LANDED_MULTIPLIER) / TROY_OUNCE_IN_GRAMS;

  const gold24kPer10g = roundToNearestTen(goldInrPerGram24k * 10);
  const gold22kPer10g = roundToNearestTen(goldInrPerGram24k * 10 * 0.9167);
  const gold18kPer10g = roundToNearestTen(goldInrPerGram24k * 10 * 0.75);

  const silver999Per1kg = roundToNearestTen(silverInrPerGram999 * 1000);
  const silver999Per10g = roundToWholeRupee(silverInrPerGram999 * 10);
  const silver925Per10g = roundToWholeRupee(silverInrPerGram999 * 10 * 0.925);

  return {
    source,
    isLive,
    updatedAt,
    updatedDisplay: formatIstTimestamp(updatedAt),
    usdToInr: Number(usdToInr.toFixed(2)),
    xauUsdPerOz: Number(xauUsdPerOz.toFixed(2)),
    xagUsdPerOz: Number(xagUsdPerOz.toFixed(2)),
    metals: {
      gold24k: {
        per10g: gold24kPer10g,
        per1g: roundToWholeRupee(gold24kPer10g / 10),
      },
      gold22k: {
        per10g: gold22kPer10g,
        per1g: roundToWholeRupee(gold22kPer10g / 10),
      },
      gold18k: {
        per10g: gold18kPer10g,
        per1g: roundToWholeRupee(gold18kPer10g / 10),
      },
      silver999: {
        per1kg: silver999Per1kg,
        per10g: silver999Per10g,
        per1g: roundToWholeRupee(silverInrPerGram999),
      },
      silver925: {
        per10g: silver925Per10g,
        per1g: roundToWholeRupee(silverInrPerGram999 * 0.925),
      },
    },
  };
}

export async function fetchLiveBullionRates(fetchImpl = globalThis.fetch, timeoutMs = 4500) {
  if (typeof fetchImpl !== 'function') {
    return calculateIndiaBullionRates(JAIPUR_BENCHMARK_INPUTS);
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timerId = controller
    ? setTimeout(() => controller.abort(), timeoutMs)
    : null;

  try {
    const fetchOptions = controller ? { signal: controller.signal } : {};
    const [xauRes, xagRes, fxRes] = await Promise.all([
      fetchImpl('https://api.gold-api.com/price/XAU', fetchOptions),
      fetchImpl('https://api.gold-api.com/price/XAG', fetchOptions),
      fetchImpl('https://open.er-api.com/v6/latest/USD', fetchOptions),
    ]);

    if (!xauRes.ok || !xagRes.ok || !fxRes.ok) {
      throw new Error('Upstream bullion feed returned non-OK status.');
    }

    const [xauJson, xagJson, fxJson] = await Promise.all([
      xauRes.json(),
      xagRes.json(),
      fxRes.json(),
    ]);

    const xauUsdPerOz = Number(xauJson?.price);
    const xagUsdPerOz = Number(xagJson?.price);
    const usdToInr = Number(fxJson?.rates?.INR);

    if (!Number.isFinite(xauUsdPerOz) || !Number.isFinite(xagUsdPerOz) || !Number.isFinite(usdToInr)) {
      throw new Error('Incomplete bullion or FX payload.');
    }

    return calculateIndiaBullionRates({
      xauUsdPerOz,
      xagUsdPerOz,
      usdToInr,
      updatedAt: xauJson?.updatedAt || new Date().toISOString(),
      source: 'Live Spot-Linked (IST)',
      isLive: true,
    });
  } catch {
    return calculateIndiaBullionRates({
      ...JAIPUR_BENCHMARK_INPUTS,
      updatedAt: new Date().toISOString(),
    });
  } finally {
    if (timerId) clearTimeout(timerId);
  }
}
