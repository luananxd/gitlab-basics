import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn<typeof fetch>();

async function loadClient(apiKey: string | undefined) {
  vi.stubEnv('VITE_OPENWEATHER_API_KEY', apiKey);
  vi.resetModules();
  return import('@/api/openweather');
}

describe('requestOpenWeatherAPI', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('encodes the query and trimmed API key in the HTTPS URL and returns the parsed JSON', async () => {
    const { requestOpenWeatherAPI } = await loadClient('  test-key  ');
    const cities = [{ name: 'A & B' }];
    fetchMock.mockResolvedValue(Response.json(cities));

    const result = await requestOpenWeatherAPI('/geo/1.0/direct', { q: 'A & B', limit: '5' });

    expect(result).toEqual(cities);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [input] = fetchMock.mock.calls[0];
    const url = new URL(new Request(input).url);
    expect(url.origin).toBe('https://api.openweathermap.org');
    expect(url.pathname).toBe('/geo/1.0/direct');
    expect(url.searchParams.get('q')).toBe('A & B');
    expect(url.searchParams.get('limit')).toBe('5');
    expect(url.searchParams.get('appid')).toBe('test-key');
  });

  it.each([
    { condition: 'absent', apiKey: undefined },
    { condition: 'whitespace only', apiKey: '   ' },
  ])('rejects before fetching when the API key is $condition', async ({ apiKey }) => {
    const { requestOpenWeatherAPI } = await loadClient(apiKey);

    await expect(requestOpenWeatherAPI('/data/2.5/weather', {})).rejects.toThrow(
      /^VITE_OPENWEATHER_API_KEY is missing$/,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports the HTTP status and skips JSON parsing when the server rejects the request', async () => {
    const { requestOpenWeatherAPI } = await loadClient('test-key');
    const response = new Response(null, { status: 429, statusText: 'Too Many Requests' });
    const readJson = vi.spyOn(response, 'json');
    fetchMock.mockResolvedValue(response);

    await expect(requestOpenWeatherAPI('/data/2.5/weather', {})).rejects.toThrow(
      /^Invalid response: 429 Too Many Requests$/,
    );
    expect(readJson).not.toHaveBeenCalled();
  });

  it('propagates the original network error when fetch rejects', async () => {
    const { requestOpenWeatherAPI } = await loadClient('test-key');
    const networkError = new TypeError('Connection lost');
    fetchMock.mockRejectedValue(networkError);

    await expect(requestOpenWeatherAPI('/data/2.5/weather', {})).rejects.toBe(networkError);
  });
});
