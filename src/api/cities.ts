import { isNumber, isRecord, requestOpenWeather } from './openweather';

import type { Language } from '@/types/language';

export type City = {
  name: string;
  local_names?: Partial<Record<Language, string>>;
  country: string;
  state?: string;
  lat: number;
  lon: number;
};

// Kemerovo, OpenWeather city 1503901.
export const defaultCity: City = {
  name: 'Kemerovo',
  local_names: { ru: 'Кемерово', zh: '克麦罗沃', ar: 'كيميروفو', fr: 'Kemerovo', de: 'Kemerowo' },
  country: 'RU',
  lat: 55.35417,
  lon: 86.10435,
};

function isCity(value: unknown): value is City {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.country === 'string' &&
    isNumber(value.lat) &&
    isNumber(value.lon) &&
    (value.state === undefined || typeof value.state === 'string') &&
    (value.local_names === undefined ||
      (isRecord(value.local_names) && Object.values(value.local_names).every((name) => typeof name === 'string')))
  );
}

export async function searchCities(query: string, signal: AbortSignal): Promise<City[]> {
  const q = query.trim();
  if (!q) return [];
  const data = await requestOpenWeather('/geo/1.0/direct', { q, limit: '5' }, signal);
  if (!Array.isArray(data) || !data.every(isCity)) {
    throw new Error('Invalid OpenWeather city response');
  }

  return data;
}
