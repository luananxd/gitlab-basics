import type { Language } from '@/types/language';

type DemoLocation = {
  id: string;
  names: Record<Language, string>;
};

const DEMO_LOCATIONS: DemoLocation[] = [
  {
    id: 'new-york',
    names: { en: 'New York', fr: 'New York', de: 'New York', ar: 'نيويورك', zh: '纽约', ru: 'Нью-Йорк' },
  },
  { id: 'london', names: { en: 'London', fr: 'Londres', de: 'London', ar: 'لندن', zh: '伦敦', ru: 'Лондон' } },
  { id: 'paris', names: { en: 'Paris', fr: 'Paris', de: 'Paris', ar: 'باريس', zh: '巴黎', ru: 'Париж' } },
  { id: 'berlin', names: { en: 'Berlin', fr: 'Berlin', de: 'Berlin', ar: 'برلين', zh: '柏林', ru: 'Берлин' } },
  { id: 'dubai', names: { en: 'Dubai', fr: 'Dubaï', de: 'Dubai', ar: 'دبي', zh: '迪拜', ru: 'Дубай' } },
  { id: 'beijing', names: { en: 'Beijing', fr: 'Pékin', de: 'Peking', ar: 'بكين', zh: '北京', ru: 'Пекин' } },
  { id: 'shanghai', names: { en: 'Shanghai', fr: 'Shanghai', de: 'Shanghai', ar: 'شنغهاي', zh: '上海', ru: 'Шанхай' } },
  { id: 'tokyo', names: { en: 'Tokyo', fr: 'Tokyo', de: 'Tokio', ar: 'طوكيو', zh: '东京', ru: 'Токио' } },
];

/**
 * Returns localized demo city suggestions without network requests.
 * Search aliases include city names in every supported language.
 *
 * @param language Language used for suggestion labels.
 * @returns Suggestions with stable identifiers and search aliases.
 */
export function getDemoLocationOptions(language: Language) {
  return DEMO_LOCATIONS.map((location) => ({
    value: location.id,
    label: location.names[language],
    search: [location.id, ...Object.values(location.names)].join(' '),
  }));
}
