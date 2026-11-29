import { describe, expect, it } from 'vitest';

import { useMeasurementSystem } from '@/hooks/useMeasurementSystem';

describe('useMeasurementSystem', () => {
  it('defaults to international units and switches to imperial units and back', () => {
    const { measurementSystem, changeMeasurementSystem } = useMeasurementSystem();
    expect(measurementSystem.value).toBe('international');

    changeMeasurementSystem('imperial');
    expect(measurementSystem.value).toBe('imperial');

    changeMeasurementSystem('international');
    expect(measurementSystem.value).toBe('international');
  });

  it('keeps imperial units when given an unknown or empty system name', () => {
    const { measurementSystem, changeMeasurementSystem } = useMeasurementSystem();
    changeMeasurementSystem('imperial');

    changeMeasurementSystem('metric');
    expect(measurementSystem.value).toBe('imperial');

    changeMeasurementSystem('');
    expect(measurementSystem.value).toBe('imperial');
  });
});
