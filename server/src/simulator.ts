import { TARGET_YEAR, type Pulse } from '../../shared/types.js';

interface SimCity {
  city: string;
  country: string;
  lat: number;
  lng: number;
}

const SIM_CITIES: SimCity[] = [
  { city: 'Apia', country: 'Samoa', lat: -13.8507, lng: -171.7514 },
  { city: 'Sydney', country: 'Australia', lat: -33.8688, lng: 151.2093 },
  { city: 'Osaka', country: 'Japan', lat: 34.6937, lng: 135.5023 },
  { city: 'Taipei', country: 'Taiwan', lat: 25.033, lng: 121.5654 },
  { city: 'Jakarta', country: 'Indonesia', lat: -6.2088, lng: 106.8456 },
  { city: 'Bangkok', country: 'Thailand', lat: 13.7563, lng: 100.5018 },
  { city: 'Mumbai', country: 'India', lat: 19.076, lng: 72.8777 },
  { city: 'Nairobi', country: 'Kenya', lat: -1.2921, lng: 36.8219 },
  { city: 'Istanbul', country: 'Turkey', lat: 41.0082, lng: 28.9784 },
  { city: 'Berlin', country: 'Germany', lat: 52.52, lng: 13.405 },
  { city: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522 },
  { city: 'Lisbon', country: 'Portugal', lat: 38.7223, lng: -9.1393 },
  { city: 'Reykjavik', country: 'Iceland', lat: 64.1466, lng: -21.9426 },
  { city: 'Buenos Aires', country: 'Argentina', lat: -34.6037, lng: -58.3816 },
  { city: 'Toronto', country: 'Canada', lat: 43.6532, lng: -79.3832 },
  { city: 'Mexico City', country: 'Mexico', lat: 19.4326, lng: -99.1332 },
  { city: 'Los Angeles', country: 'United States', lat: 34.0522, lng: -118.2437 },
  { city: 'Honolulu', country: 'United States', lat: 21.3069, lng: -157.8583 },
];

const SIM_MESSAGES = [
  `Zero hour approaching. Good luck to everyone in ${TARGET_YEAR}.`,
  'Watching the meridian sweep across the ocean from here.',
  'Clean slate. Keep what matters, ship the rest.',
  `Clear night sky and a quiet room. Happy ${TARGET_YEAR}.`,
  'Signal received. Checking in from this side of the map.',
  `Less noise, more craft in ${TARGET_YEAR}.`,
  'Standing by for local midnight.',
  'Greetings to whoever is reading this two timezones ahead.',
];

let simCursor = 0;

function angularDistanceDeg(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

export function buildDemoPulseInput(nearLng?: number): Omit<Pulse, 'id' | 'timestamp'> {
  let loc: SimCity;
  if (typeof nearLng === 'number' && Number.isFinite(nearLng)) {
    const nearby = SIM_CITIES.filter((c) => angularDistanceDeg(c.lng, nearLng) <= 55);
    const pool = nearby.length > 0 ? nearby : SIM_CITIES;
    loc = pool[simCursor % pool.length];
  } else {
    loc = SIM_CITIES[simCursor % SIM_CITIES.length];
  }
  const message = SIM_MESSAGES[simCursor % SIM_MESSAGES.length];
  simCursor += 1;

  return {
    city: loc.city,
    country: loc.country,
    lat: loc.lat,
    lng: loc.lng,
    message,
    isSimulated: true,
  };
}

export function startBackgroundSimulator(
  emit: (input: Omit<Pulse, 'id' | 'timestamp'>) => void,
  intervalMs: number = 12_000
): () => void {
  const timer = setInterval(() => {
    emit(buildDemoPulseInput());
  }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
