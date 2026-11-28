import { MILLISECONDS_PER_DAY } from '@/constants/dates';

const radians = Math.PI / 180;
const minute = 60_000;
// Apparent sunrise/sunset includes refraction and the radius of the solar disk.
const horizon = Math.sin(-0.833 * radians);

// NOAA solar position equations: https://gml.noaa.gov/grad/solcalc/solareqns.PDF
function solarAltitudeSine(time: number, latitude: number, longitude: number) {
  const year = new Date(time).getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const yearLength = Date.UTC(year + 1, 0, 1) - start;
  const phase = (2 * Math.PI * (time - start - MILLISECONDS_PER_DAY / 2)) / yearLength;
  const equationOfTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(phase) -
      0.032077 * Math.sin(phase) -
      0.014615 * Math.cos(2 * phase) -
      0.040849 * Math.sin(2 * phase));
  const declination =
    0.006918 -
    0.399912 * Math.cos(phase) +
    0.070257 * Math.sin(phase) -
    0.006758 * Math.cos(2 * phase) +
    0.000907 * Math.sin(2 * phase) -
    0.002697 * Math.cos(3 * phase) +
    0.00148 * Math.sin(3 * phase);
  const utcMinutes = (time % MILLISECONDS_PER_DAY) / minute;
  const hourAngle = ((utcMinutes + equationOfTime) / 4 + longitude - 180) * radians;
  return (
    Math.sin(latitude * radians) * Math.sin(declination) +
    Math.cos(latitude * radians) * Math.cos(declination) * Math.cos(hourAngle)
  );
}

/** Find each horizon crossing within this city's calendar day, including days with only one event. */
export function estimateSunTimes(midnight: number, latitude: number, longitude: number) {
  let sunrise: Date | undefined;
  let sunset: Date | undefined;
  let previous = solarAltitudeSine(midnight, latitude, longitude) - horizon;
  const end = midnight + MILLISECONDS_PER_DAY;
  for (let time = midnight + minute; time <= end; time += minute) {
    const altitude = solarAltitudeSine(time, latitude, longitude) - horizon;
    if (previous > 0 !== altitude > 0) {
      const crossing = new Date(time - minute + (minute * previous) / (previous - altitude));
      if (crossing.getTime() < end) {
        if (altitude > previous) {
          sunrise = crossing;
        } else {
          sunset = crossing;
        }
      }
    }
    previous = altitude;
  }
  return { sunrise, sunset };
}
