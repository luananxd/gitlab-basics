import { ref } from 'vue';

import type { MeasurementSystem } from '@/types/units';

export function useMeasurementSystem() {
  const measurementSystem = ref<MeasurementSystem>('international');

  const changeMeasurementSystem = (value: string) => {
    if (value !== 'international' && value !== 'imperial') return;

    measurementSystem.value = value;
  };

  return {
    measurementSystem,
    changeMeasurementSystem,
  };
}
