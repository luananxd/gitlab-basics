export async function getCurrentCoordinates(): Promise<GeolocationCoordinates> {
  if (!('geolocation' in navigator)) {
    throw new Error('Geolocation is unavailable');
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        resolve(coords);
      },
      (error) => {
        reject(new Error(error.message, { cause: error }));
      },
    );
  });
}
