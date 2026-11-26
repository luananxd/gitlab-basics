export const MEASUREMENT_SYSTEMS = {
  international: {
    temperature: 'celsius',
    windSpeed: 'meter-per-second',
    distance: 'kilometer',
  },
  imperial: {
    temperature: 'fahrenheit',
    windSpeed: 'mile-per-hour',
    distance: 'mile',
  },
} as const;
