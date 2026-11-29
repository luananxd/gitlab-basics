// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getCurrentCity, searchCities } from '@/api/cities';
import { requestOpenWeatherAPI } from '@/api/openweather';
import { getCurrentCoordinates } from '@/libs/geolocation';

import type { City } from '@/types/cities';

vi.mock('@/api/openweather', () => ({ requestOpenWeatherAPI: vi.fn() }));
vi.mock('@/libs/geolocation', () => ({ getCurrentCoordinates: vi.fn() }));

const paris: City = { name: 'Paris', country: 'FR', lat: 48.85, lon: 2.35 };
const london: City = { name: 'London', country: 'GB', lat: 51.5074, lon: -0.1278 };
const coordinates = { latitude: 48.85, longitude: 2.35 };
const locate = vi.mocked(getCurrentCoordinates, { partial: true });
const request = vi.mocked(requestOpenWeatherAPI);

afterEach(() => {
  vi.resetAllMocks();
});

describe('searchCities', () => {
  it('skips the search when trimming leaves fewer than three characters', async () => {
    await expect(searchCities('  Pa  ')).resolves.toEqual([]);
    expect(request).not.toHaveBeenCalled();
  });

  it('searches for the trimmed three-character query and returns the matching cities', async () => {
    request.mockResolvedValue([paris]);

    await expect(searchCities('  Par  ')).resolves.toEqual([paris]);
    expect(request).toHaveBeenCalledExactlyOnceWith('/geo/1.0/direct', { q: 'Par', limit: '5' });
  });
});

describe('getCurrentCity', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    locate.mockResolvedValue(coordinates);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the first city at the current coordinates and clears the timeout', async () => {
    const clichy: City = { name: 'Clichy', country: 'FR', lat: 48.9, lon: 2.3 };
    request.mockResolvedValue([paris, clichy]);

    await expect(getCurrentCity()).resolves.toEqual(paris);
    expect(locate).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledExactlyOnceWith('/geo/1.0/reverse', { lat: '48.85', lon: '2.35', limit: '1' });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('returns London without requesting a city when geolocation is denied', async () => {
    locate.mockRejectedValue(new Error('Permission denied'));

    await expect(getCurrentCity()).resolves.toEqual(london);
    expect(request).not.toHaveBeenCalled();
  });

  it('returns London when reverse geocoding fails', async () => {
    request.mockRejectedValue(new Error('Geocoding unavailable'));

    await expect(getCurrentCity()).resolves.toEqual(london);
    expect(request).toHaveBeenCalledOnce();
  });

  it('returns London when reverse geocoding finds no cities', async () => {
    request.mockResolvedValue([]);

    await expect(getCurrentCity()).resolves.toEqual(london);
    expect(request).toHaveBeenCalledOnce();
  });

  it('uses the same ten-second deadline while waiting for reverse geocoding', async () => {
    locate.mockImplementation(() => new Promise((resolve) => window.setTimeout(resolve, 9_999, coordinates)));
    request.mockImplementation(() => new Promise(() => {}));
    const onCity = vi.fn((city: City) => city);
    const result = getCurrentCity().then(onCity);

    await vi.advanceTimersByTimeAsync(9_999);
    expect(request).toHaveBeenCalledOnce();
    expect(onCity).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toEqual(london);
  });

  it('returns London at ten seconds without reverse geocoding late coordinates', async () => {
    locate.mockImplementation(
      () =>
        new Promise((resolve) => {
          window.setTimeout(resolve, 10_001, coordinates);
        }),
    );
    const onCity = vi.fn((city: City) => city);
    const result = getCurrentCity().then(onCity);

    await vi.advanceTimersByTimeAsync(9_999);
    expect(onCity).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toEqual(london);

    await vi.advanceTimersByTimeAsync(1);
    expect(request).not.toHaveBeenCalled();
  });
});
