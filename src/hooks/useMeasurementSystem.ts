import { ref } from 'vue';

import type { MeasurementSystem } from '@/types/units';

export function useMeasurementSystem() {
  const measurementSystem = ref<MeasurementSystem>('international');

  const isValidMeasurementSystem = (value: string): value is MeasurementSystem => {
    if (value !== 'international' && value !== 'imperial') return false
    return true
  }

  const changeMeasurementSystem = (value: string) => {
    if (!isValidMeasurementSystem(value)) return;
    measurementSystem.value = value;
  }

  return {
    measurementSystem,
    changeMeasurementSystem
  };
}
