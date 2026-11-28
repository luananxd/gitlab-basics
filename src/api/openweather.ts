const API_KEY = (import.meta.env.VITE_OPENWEATHER_API_KEY as string | undefined)?.trim();
const BASE_URL = 'https://api.openweathermap.org';

export async function requestOpenWeatherAPI<Data>(path: string, params: Record<string, string>): Promise<Data> {
  if (!API_KEY) {
    throw new Error('VITE_OPENWEATHER_API_KEY is missing');
  }

  const url = new URL(path, BASE_URL);
  url.search = new URLSearchParams({ ...params, appid: API_KEY }).toString();
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Invalid response: ${String(response.status)} ${response.statusText}`);
  }

  return response.json() as Promise<Data>;
}
