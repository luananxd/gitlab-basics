import { getCurrentCoordinates } from '@/libs/geolocation';

import { requestOpenWeatherAPI } from './openweather';

import type { City } from '@/types/cities';

const DEFAULT_CITY: City = {
  name: 'London',
  country: 'GB',
  lat: 51.5074,
  lon: -0.1278,
};

export async function searchCities(query: string): Promise<City[]> {
  const q = query.trim();
  if (q.length < 3) return [];

  return requestOpenWeatherAPI<City[]>('/geo/1.0/direct', { q, limit: '5' });
}

async function findCityByLocation() {
  const { latitude, longitude } = await getCurrentCoordinates();
  const cities = await requestOpenWeatherAPI<City[]>('/geo/1.0/reverse', {
    lat: String(latitude),
    lon: String(longitude),
    limit: '1',
  });
  return cities.at(0);
}

export async function getCurrentCity(): Promise<City> {
  let timer: number | undefined;
  const timeout = new Promise<City>((resolve) => {
    timer = window.setTimeout(resolve, 10_000, DEFAULT_CITY);
  });

  try {
    return (await Promise.race([findCityByLocation(), timeout])) ?? DEFAULT_CITY;
  } catch {
    return DEFAULT_CITY;
  } finally {
    window.clearTimeout(timer);
  }
}
