import { assert, describe, expect, it } from 'vitest';

import { estimateSunTimes } from '@/libs/sun';

describe('estimateSunTimes', () => {
  it('places sunrise near 06:00 UTC and sunset near 18:00 UTC at the equator on the March equinox', () => {
    const { sunrise, sunset } = estimateSunTimes(Date.parse('2025-03-20T00:00Z'), 0, 0);

    assert.isDefined(sunrise);
    assert.isDefined(sunset);
    expect(sunrise.getTime()).toBeGreaterThanOrEqual(Date.parse('2025-03-20T05:55Z'));
    expect(sunrise.getTime()).toBeLessThanOrEqual(Date.parse('2025-03-20T06:15Z'));
    expect(sunset.getTime()).toBeGreaterThanOrEqual(Date.parse('2025-03-20T18:00Z'));
    expect(sunset.getTime()).toBeLessThanOrEqual(Date.parse('2025-03-20T18:20Z'));
    expect(sunrise.getTime()).toBeLessThan(sunset.getTime());
  });

  it.each([
    { period: 'polar day', midnight: '2025-06-21T00:00Z' },
    { period: 'polar night', midnight: '2025-12-21T00:00Z' },
  ])('returns neither sunrise nor sunset during the $period at 80° north', ({ midnight }) => {
    const result = estimateSunTimes(Date.parse(midnight), 80, 0);

    expect(result).toStrictEqual({ sunrise: undefined, sunset: undefined });
  });

  it('returns only sunrise within the May 17 local day in Tromsø', () => {
    const midnight = Date.parse('2025-05-16T22:00Z');
    const nextMidnight = Date.parse('2025-05-17T22:00Z');

    const { sunrise, sunset } = estimateSunTimes(midnight, 69.65, 18.96);

    assert.isDefined(sunrise);
    expect(sunrise.getTime()).toBeGreaterThanOrEqual(midnight);
    expect(sunrise.getTime()).toBeLessThan(nextMidnight);
    expect(sunset).toBeUndefined();
  });
});
