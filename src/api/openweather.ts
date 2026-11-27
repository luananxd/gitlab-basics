export class OpenWeatherKeyError extends Error {
  readonly reason: 'missingKey' | 'rejectedKey';

  constructor(reason: OpenWeatherKeyError['reason']) {
    super(reason);
    this.reason = reason;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export async function requestOpenWeather(
  path: string,
  params: Record<string, string>,
  signal: AbortSignal,
): Promise<unknown> {
  const key: unknown = import.meta.env.VITE_OPENWEATHER_API_KEY;
  if (typeof key !== 'string' || !key.trim()) {
    throw new OpenWeatherKeyError('missingKey');
  }

  const url = new URL(path, 'https://api.openweathermap.org');
  url.search = new URLSearchParams({ ...params, appid: key.trim() }).toString();
  const response = await fetch(url, { signal });
  if (response.status === 401) {
    throw new OpenWeatherKeyError('rejectedKey');
  }
  if (!response.ok) {
    throw new Error(`OpenWeather HTTP ${String(response.status)}`);
  }

  return response.json();
}
