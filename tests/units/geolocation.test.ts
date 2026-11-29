import { afterEach, assert, describe, expect, it, vi } from 'vitest';

import { getCurrentCoordinates } from '@/libs/geolocation';

function stubGeolocation() {
  const getCurrentPosition = vi.fn<Geolocation['getCurrentPosition']>();
  vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });
  return getCurrentPosition;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getCurrentCoordinates', () => {
  it('resolves with the coordinates object supplied by the browser', async () => {
    const getCurrentPosition = stubGeolocation();
    const coords: GeolocationCoordinates = {
      latitude: 48.85,
      longitude: 2.35,
      accuracy: 10,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON: vi.fn(),
    };

    const result = getCurrentCoordinates();
    const [onSuccess] = getCurrentPosition.mock.calls[0];
    onSuccess({ coords, timestamp: 0, toJSON: vi.fn() });

    await expect(result).resolves.toBe(coords);
    await expect(result).resolves.toMatchObject({ latitude: 48.85, longitude: 2.35 });
  });

  it('rejects with an unavailable error when the browser has no geolocation API', async () => {
    vi.stubGlobal('navigator', {});

    await expect(getCurrentCoordinates()).rejects.toThrow(/^Geolocation is unavailable$/);
  });

  it('rejects with the permission denial message and the original browser error as its cause', async () => {
    const getCurrentPosition = stubGeolocation();
    const permissionDenied: GeolocationPositionError = {
      code: 1,
      message: 'Permission denied',
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3,
    };

    const result = getCurrentCoordinates();
    const [, onError] = getCurrentPosition.mock.calls[0];
    assert(onError, 'Expected a geolocation error callback');
    onError(permissionDenied);

    await expect(result).rejects.toThrow(/^Permission denied$/);
    const error = await result.catch((reason: unknown) => reason);
    assert.instanceOf(error, Error);
    expect(error.cause).toBe(permissionDenied);
  });
});
