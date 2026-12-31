import type { City } from '@shared/types';

/** Lightweight curated catalog of ~100 major global cities spanning UTC+14 to UTC-12. */
export const CITIES: City[] = [
  // UTC+14
  { name: 'Kiritimati', country: 'Kiribati', lat: 1.8721, lng: -157.4278, utcOffset: 14, timeZones: ['Pacific/Kiritimati'] },
  // UTC+13
  { name: 'Apia', country: 'Samoa', lat: -13.8507, lng: -171.7514, utcOffset: 13, timeZones: ['Pacific/Apia'] },
  { name: 'Nukuʻalofa', country: 'Tonga', lat: -21.1394, lng: -175.2049, utcOffset: 13, timeZones: ['Pacific/Tongatapu'] },
  // UTC+12
  { name: 'Auckland', country: 'New Zealand', lat: -36.8509, lng: 174.7645, utcOffset: 12, timeZones: ['Pacific/Auckland'] },
  { name: 'Wellington', country: 'New Zealand', lat: -41.2865, lng: 174.7762, utcOffset: 12 },
  { name: 'Suva', country: 'Fiji', lat: -18.1416, lng: 178.4419, utcOffset: 12, timeZones: ['Pacific/Fiji'] },
  { name: 'Tarawa', country: 'Kiribati', lat: 1.3291, lng: 172.979, utcOffset: 12, timeZones: ['Pacific/Tarawa'] },
  // UTC+11
  { name: 'Nouméa', country: 'New Caledonia', lat: -22.2758, lng: 166.458, utcOffset: 11, timeZones: ['Pacific/Noumea'] },
  { name: 'Honiara', country: 'Solomon Islands', lat: -9.4456, lng: 159.9729, utcOffset: 11, timeZones: ['Pacific/Guadalcanal'] },
  { name: 'Port Vila', country: 'Vanuatu', lat: -17.7333, lng: 168.3273, utcOffset: 11, timeZones: ['Pacific/Efate'] },
  // UTC+10
  { name: 'Sydney', country: 'Australia', lat: -33.8688, lng: 151.2093, utcOffset: 10, timeZones: ['Australia/Sydney'] },
  { name: 'Melbourne', country: 'Australia', lat: -37.8136, lng: 144.9631, utcOffset: 10, timeZones: ['Australia/Melbourne'] },
  { name: 'Brisbane', country: 'Australia', lat: -27.4705, lng: 153.026, utcOffset: 10, timeZones: ['Australia/Brisbane'] },
  { name: 'Port Moresby', country: 'Papua New Guinea', lat: -9.4438, lng: 147.1803, utcOffset: 10, timeZones: ['Pacific/Port_Moresby'] },
  { name: 'Vladivostok', country: 'Russia', lat: 43.1155, lng: 131.8855, utcOffset: 10, timeZones: ['Asia/Vladivostok'] },
  { name: 'Hagåtña', country: 'Guam', lat: 13.4757, lng: 144.7489, utcOffset: 10, timeZones: ['Pacific/Guam'] },
  // UTC+9
  { name: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, utcOffset: 9, timeZones: ['Asia/Tokyo'] },
  { name: 'Osaka', country: 'Japan', lat: 34.6937, lng: 135.5023, utcOffset: 9 },
  { name: 'Seoul', country: 'South Korea', lat: 37.5665, lng: 126.978, utcOffset: 9, timeZones: ['Asia/Seoul'] },
  { name: 'Busan', country: 'South Korea', lat: 35.1796, lng: 129.0756, utcOffset: 9 },
  { name: 'Dili', country: 'Timor-Leste', lat: -8.5569, lng: 125.5603, utcOffset: 9, timeZones: ['Asia/Dili'] },
  // UTC+8
  { name: 'Singapore', country: 'Singapore', lat: 1.3521, lng: 103.8198, utcOffset: 8, timeZones: ['Asia/Singapore'] },
  { name: 'Hong Kong', country: 'China', lat: 22.3193, lng: 114.1694, utcOffset: 8, timeZones: ['Asia/Hong_Kong'] },
  { name: 'Shanghai', country: 'China', lat: 31.2304, lng: 121.4737, utcOffset: 8, timeZones: ['Asia/Shanghai'] },
  { name: 'Beijing', country: 'China', lat: 39.9042, lng: 116.4074, utcOffset: 8 },
  { name: 'Taipei', country: 'Taiwan', lat: 25.033, lng: 121.5654, utcOffset: 8, timeZones: ['Asia/Taipei'] },
  { name: 'Manila', country: 'Philippines', lat: 14.5995, lng: 120.9842, utcOffset: 8, timeZones: ['Asia/Manila'] },
  { name: 'Kuala Lumpur', country: 'Malaysia', lat: 3.139, lng: 101.6869, utcOffset: 8, timeZones: ['Asia/Kuala_Lumpur'] },
  { name: 'Perth', country: 'Australia', lat: -31.9505, lng: 115.8605, utcOffset: 8, timeZones: ['Australia/Perth'] },
  { name: 'Ulaanbaatar', country: 'Mongolia', lat: 47.8864, lng: 106.9057, utcOffset: 8, timeZones: ['Asia/Ulaanbaatar'] },
  // UTC+7
  { name: 'Bangkok', country: 'Thailand', lat: 13.7563, lng: 100.5018, utcOffset: 7, timeZones: ['Asia/Bangkok'] },
  { name: 'Jakarta', country: 'Indonesia', lat: -6.2088, lng: 106.8456, utcOffset: 7, timeZones: ['Asia/Jakarta'] },
  { name: 'Ho Chi Minh City', country: 'Vietnam', lat: 10.8231, lng: 106.6297, utcOffset: 7, timeZones: ['Asia/Ho_Chi_Minh'] },
  { name: 'Hanoi', country: 'Vietnam', lat: 21.0278, lng: 105.8342, utcOffset: 7 },
  { name: 'Phnom Penh', country: 'Cambodia', lat: 11.5564, lng: 104.9282, utcOffset: 7, timeZones: ['Asia/Phnom_Penh'] },
  // UTC+6
  { name: 'Dhaka', country: 'Bangladesh', lat: 23.8103, lng: 90.4125, utcOffset: 6, timeZones: ['Asia/Dhaka'] },
  { name: 'Almaty', country: 'Kazakhstan', lat: 43.222, lng: 76.8512, utcOffset: 6, timeZones: ['Asia/Almaty'] },
  { name: 'Bishkek', country: 'Kyrgyzstan', lat: 42.8746, lng: 74.5698, utcOffset: 6, timeZones: ['Asia/Bishkek'] },
  { name: 'Thimphu', country: 'Bhutan', lat: 27.4728, lng: 89.6393, utcOffset: 6, timeZones: ['Asia/Thimphu'] },
  // UTC+5 (incl. +5.5 representative hubs)
  { name: 'Mumbai', country: 'India', lat: 19.076, lng: 72.8777, utcOffset: 5.5, timeZones: ['Asia/Kolkata', 'Asia/Calcutta'] },
  { name: 'New Delhi', country: 'India', lat: 28.6139, lng: 77.209, utcOffset: 5.5 },
  { name: 'Bengaluru', country: 'India', lat: 12.9716, lng: 77.5946, utcOffset: 5.5 },
  { name: 'Karachi', country: 'Pakistan', lat: 24.8607, lng: 67.0011, utcOffset: 5, timeZones: ['Asia/Karachi'] },
  { name: 'Tashkent', country: 'Uzbekistan', lat: 41.2995, lng: 69.2401, utcOffset: 5, timeZones: ['Asia/Tashkent'] },
  { name: 'Malé', country: 'Maldives', lat: 4.1755, lng: 73.5093, utcOffset: 5, timeZones: ['Indian/Maldives'] },
  // UTC+4
  { name: 'Dubai', country: 'UAE', lat: 25.2048, lng: 55.2708, utcOffset: 4, timeZones: ['Asia/Dubai'] },
  { name: 'Abu Dhabi', country: 'UAE', lat: 24.4539, lng: 54.3773, utcOffset: 4 },
  { name: 'Muscat', country: 'Oman', lat: 23.588, lng: 58.3829, utcOffset: 4, timeZones: ['Asia/Muscat'] },
  { name: 'Baku', country: 'Azerbaijan', lat: 40.4093, lng: 49.8671, utcOffset: 4, timeZones: ['Asia/Baku'] },
  { name: 'Tbilisi', country: 'Georgia', lat: 41.7151, lng: 44.8271, utcOffset: 4, timeZones: ['Asia/Tbilisi'] },
  { name: 'Port Louis', country: 'Mauritius', lat: -20.1609, lng: 57.5012, utcOffset: 4, timeZones: ['Indian/Mauritius'] },
  // UTC+3
  { name: 'Nairobi', country: 'Kenya', lat: -1.2921, lng: 36.8219, utcOffset: 3, timeZones: ['Africa/Nairobi'] },
  { name: 'Riyadh', country: 'Saudi Arabia', lat: 24.7136, lng: 46.6753, utcOffset: 3, timeZones: ['Asia/Riyadh'] },
  { name: 'Doha', country: 'Qatar', lat: 25.2854, lng: 51.531, utcOffset: 3, timeZones: ['Asia/Qatar'] },
  { name: 'Istanbul', country: 'Turkey', lat: 41.0082, lng: 28.9784, utcOffset: 3, timeZones: ['Europe/Istanbul'] },
  { name: 'Moscow', country: 'Russia', lat: 55.7558, lng: 37.6173, utcOffset: 3, timeZones: ['Europe/Moscow'] },
  { name: 'Addis Ababa', country: 'Ethiopia', lat: 8.9806, lng: 38.7578, utcOffset: 3, timeZones: ['Africa/Addis_Ababa'] },
  { name: 'Dar es Salaam', country: 'Tanzania', lat: -6.7924, lng: 39.2083, utcOffset: 3, timeZones: ['Africa/Dar_es_Salaam'] },
  // UTC+2
  { name: 'Cairo', country: 'Egypt', lat: 30.0444, lng: 31.2357, utcOffset: 2, timeZones: ['Africa/Cairo'] },
  { name: 'Johannesburg', country: 'South Africa', lat: -26.2041, lng: 28.0473, utcOffset: 2, timeZones: ['Africa/Johannesburg'] },
  { name: 'Cape Town', country: 'South Africa', lat: -33.9249, lng: 18.4241, utcOffset: 2 },
  { name: 'Athens', country: 'Greece', lat: 37.9838, lng: 23.7275, utcOffset: 2, timeZones: ['Europe/Athens'] },
  { name: 'Helsinki', country: 'Finland', lat: 60.1699, lng: 24.9384, utcOffset: 2, timeZones: ['Europe/Helsinki'] },
  { name: 'Kyiv', country: 'Ukraine', lat: 50.4501, lng: 30.5234, utcOffset: 2, timeZones: ['Europe/Kyiv', 'Europe/Kiev'] },
  { name: 'Bucharest', country: 'Romania', lat: 44.4268, lng: 26.1025, utcOffset: 2, timeZones: ['Europe/Bucharest'] },
  // UTC+1
  { name: 'Lagos', country: 'Nigeria', lat: 6.5244, lng: 3.3792, utcOffset: 1, timeZones: ['Africa/Lagos'] },
  { name: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522, utcOffset: 1, timeZones: ['Europe/Paris'] },
  { name: 'Berlin', country: 'Germany', lat: 52.52, lng: 13.405, utcOffset: 1, timeZones: ['Europe/Berlin'] },
  { name: 'Madrid', country: 'Spain', lat: 40.4168, lng: -3.7038, utcOffset: 1, timeZones: ['Europe/Madrid'] },
  { name: 'Rome', country: 'Italy', lat: 41.9028, lng: 12.4964, utcOffset: 1, timeZones: ['Europe/Rome'] },
  { name: 'Amsterdam', country: 'Netherlands', lat: 52.3676, lng: 4.9041, utcOffset: 1, timeZones: ['Europe/Amsterdam'] },
  { name: 'Stockholm', country: 'Sweden', lat: 59.3293, lng: 18.0686, utcOffset: 1, timeZones: ['Europe/Stockholm'] },
  { name: 'Zurich', country: 'Switzerland', lat: 47.3769, lng: 8.5417, utcOffset: 1, timeZones: ['Europe/Zurich'] },
  { name: 'Algiers', country: 'Algeria', lat: 36.7538, lng: 3.0588, utcOffset: 1, timeZones: ['Africa/Algiers'] },
  // UTC+0
  { name: 'London', country: 'United Kingdom', lat: 51.5072, lng: -0.1276, utcOffset: 0, timeZones: ['Europe/London'] },
  { name: 'Dublin', country: 'Ireland', lat: 53.3498, lng: -6.2603, utcOffset: 0, timeZones: ['Europe/Dublin'] },
  { name: 'Lisbon', country: 'Portugal', lat: 38.7223, lng: -9.1393, utcOffset: 0, timeZones: ['Europe/Lisbon'] },
  { name: 'Accra', country: 'Ghana', lat: 5.6037, lng: -0.187, utcOffset: 0, timeZones: ['Africa/Accra'] },
  { name: 'Casablanca', country: 'Morocco', lat: 33.5731, lng: -7.5898, utcOffset: 0, timeZones: ['Africa/Casablanca'] },
  { name: 'Reykjavik', country: 'Iceland', lat: 64.1466, lng: -21.9426, utcOffset: 0, timeZones: ['Atlantic/Reykjavik'] },
  // UTC-1
  { name: 'Praia', country: 'Cabo Verde', lat: 14.933, lng: -23.5133, utcOffset: -1, timeZones: ['Atlantic/Cape_Verde'] },
  { name: 'Ponta Delgada', country: 'Azores', lat: 37.7412, lng: -25.6756, utcOffset: -1, timeZones: ['Atlantic/Azores'] },
  // UTC-2
  { name: 'Nuuk', country: 'Greenland', lat: 64.1814, lng: -51.6941, utcOffset: -2, timeZones: ['America/Nuuk'] },
  { name: 'Fernando de Noronha', country: 'Brazil', lat: -3.8547, lng: -32.4233, utcOffset: -2, timeZones: ['America/Noronha'] },
  // UTC-3
  { name: 'São Paulo', country: 'Brazil', lat: -23.5505, lng: -46.6333, utcOffset: -3, timeZones: ['America/Sao_Paulo'] },
  { name: 'Rio de Janeiro', country: 'Brazil', lat: -22.9068, lng: -43.1729, utcOffset: -3 },
  { name: 'Buenos Aires', country: 'Argentina', lat: -34.6037, lng: -58.3816, utcOffset: -3, timeZones: ['America/Argentina/Buenos_Aires'] },
  { name: 'Montevideo', country: 'Uruguay', lat: -34.9011, lng: -56.1645, utcOffset: -3, timeZones: ['America/Montevideo'] },
  { name: 'Santiago', country: 'Chile', lat: -33.4489, lng: -70.6693, utcOffset: -3, timeZones: ['America/Santiago'] },
  // UTC-4
  { name: 'Halifax', country: 'Canada', lat: 44.6488, lng: -63.5752, utcOffset: -4, timeZones: ['America/Halifax'] },
  { name: 'San Juan', country: 'Puerto Rico', lat: 18.4655, lng: -66.1057, utcOffset: -4, timeZones: ['America/Puerto_Rico'] },
  { name: 'Caracas', country: 'Venezuela', lat: 10.4806, lng: -66.9036, utcOffset: -4, timeZones: ['America/Caracas'] },
  { name: 'La Paz', country: 'Bolivia', lat: -16.4897, lng: -68.1193, utcOffset: -4, timeZones: ['America/La_Paz'] },
  { name: 'Santo Domingo', country: 'Dominican Republic', lat: 18.4861, lng: -69.9312, utcOffset: -4, timeZones: ['America/Santo_Domingo'] },
  // UTC-5
  { name: 'New York', country: 'United States', lat: 40.7128, lng: -74.006, utcOffset: -5, timeZones: ['America/New_York'] },
  { name: 'Toronto', country: 'Canada', lat: 43.6532, lng: -79.3832, utcOffset: -5, timeZones: ['America/Toronto'] },
  { name: 'Miami', country: 'United States', lat: 25.7617, lng: -80.1918, utcOffset: -5 },
  { name: 'Washington, D.C.', country: 'United States', lat: 38.9072, lng: -77.0369, utcOffset: -5 },
  { name: 'Montreal', country: 'Canada', lat: 45.5017, lng: -73.5673, utcOffset: -5 },
  { name: 'Bogotá', country: 'Colombia', lat: 4.711, lng: -74.0721, utcOffset: -5, timeZones: ['America/Bogota'] },
  { name: 'Lima', country: 'Peru', lat: -12.0464, lng: -77.0428, utcOffset: -5, timeZones: ['America/Lima'] },
  { name: 'Panama City', country: 'Panama', lat: 8.9824, lng: -79.5199, utcOffset: -5, timeZones: ['America/Panama'] },
  // UTC-6
  { name: 'Chicago', country: 'United States', lat: 41.8781, lng: -87.6298, utcOffset: -6, timeZones: ['America/Chicago'] },
  { name: 'Mexico City', country: 'Mexico', lat: 19.4326, lng: -99.1332, utcOffset: -6, timeZones: ['America/Mexico_City'] },
  { name: 'Austin', country: 'United States', lat: 30.2672, lng: -97.7431, utcOffset: -6 },
  { name: 'Guatemala City', country: 'Guatemala', lat: 14.6349, lng: -90.5069, utcOffset: -6, timeZones: ['America/Guatemala'] },
  { name: 'San José', country: 'Costa Rica', lat: 9.9281, lng: -84.0907, utcOffset: -6, timeZones: ['America/Costa_Rica'] },
  // UTC-7
  { name: 'Denver', country: 'United States', lat: 39.7392, lng: -104.9903, utcOffset: -7, timeZones: ['America/Denver'] },
  { name: 'Phoenix', country: 'United States', lat: 33.4484, lng: -112.074, utcOffset: -7, timeZones: ['America/Phoenix'] },
  { name: 'Calgary', country: 'Canada', lat: 51.0447, lng: -114.0719, utcOffset: -7, timeZones: ['America/Edmonton'] },
  // UTC-8
  { name: 'Los Angeles', country: 'United States', lat: 34.0522, lng: -118.2437, utcOffset: -8, timeZones: ['America/Los_Angeles'] },
  { name: 'San Francisco', country: 'United States', lat: 37.7749, lng: -122.4194, utcOffset: -8 },
  { name: 'Seattle', country: 'United States', lat: 47.6062, lng: -122.3321, utcOffset: -8 },
  { name: 'Vancouver', country: 'Canada', lat: 49.2827, lng: -123.1207, utcOffset: -8, timeZones: ['America/Vancouver'] },
  // UTC-9
  { name: 'Anchorage', country: 'United States', lat: 61.2181, lng: -149.9003, utcOffset: -9, timeZones: ['America/Anchorage'] },
  // UTC-10
  { name: 'Honolulu', country: 'United States', lat: 21.3069, lng: -157.8583, utcOffset: -10, timeZones: ['Pacific/Honolulu'] },
  { name: 'Papeete', country: 'French Polynesia', lat: -17.5516, lng: -149.5585, utcOffset: -10, timeZones: ['Pacific/Tahiti'] },
  // UTC-11
  { name: 'Pago Pago', country: 'American Samoa', lat: -14.2756, lng: -170.702, utcOffset: -11, timeZones: ['Pacific/Pago_Pago'] },
  { name: 'Alofi', country: 'Niue', lat: -19.055, lng: -169.918, utcOffset: -11, timeZones: ['Pacific/Niue'] },
  // UTC-12
  { name: 'Baker Island', country: 'US Minor Outlying', lat: 0.1936, lng: -176.4769, utcOffset: -12 },
];

export const REPRESENTATIVE_CITIES_BY_OFFSET: Record<number, string[]> = {
  14: ['Kiritimati'],
  13: ['Apia', 'Nukuʻalofa'],
  12: ['Auckland', 'Suva', 'Tarawa'],
  11: ['Nouméa', 'Honiara', 'Port Vila'],
  10: ['Sydney', 'Melbourne', 'Vladivostok'],
  9: ['Tokyo', 'Seoul', 'Dili'],
  8: ['Singapore', 'Shanghai', 'Manila'],
  7: ['Bangkok', 'Jakarta', 'Hanoi'],
  6: ['Dhaka', 'Almaty', 'Bishkek'],
  5: ['Karachi', 'Mumbai', 'Tashkent'],
  4: ['Dubai', 'Baku', 'Muscat'],
  3: ['Nairobi', 'Istanbul', 'Riyadh'],
  2: ['Cairo', 'Johannesburg', 'Athens'],
  1: ['Lagos', 'Paris', 'Berlin'],
  0: ['London', 'Lisbon', 'Accra'],
  [-1]: ['Praia', 'Azores'],
  [-2]: ['Nuuk', 'Noronha'],
  [-3]: ['São Paulo', 'Buenos Aires', 'Santiago'],
  [-4]: ['Halifax', 'San Juan', 'La Paz'],
  [-5]: ['New York', 'Toronto', 'Bogotá'],
  [-6]: ['Chicago', 'Mexico City', 'San José'],
  [-7]: ['Denver', 'Phoenix', 'Calgary'],
  [-8]: ['Los Angeles', 'Vancouver', 'Seattle'],
  [-9]: ['Anchorage'],
  [-10]: ['Honolulu', 'Papeete'],
  [-11]: ['Pago Pago', 'Niue'],
  [-12]: ['Baker Island'],
};

export function formatUtcOffset(offset: number): string {
  if (offset === 0) return 'UTC+0';
  return offset > 0 ? `UTC+${offset}` : `UTC${offset}`;
}

export function detectUserCity(): City {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const direct = CITIES.find((c) => c.timeZones?.includes(tz));
    if (direct) return direct;

    // Fallback: match by current numeric offset in hours
    const offsetHours = Math.round(-new Date().getTimezoneOffset() / 60);
    const byOffset = CITIES.find((c) => Math.round(c.utcOffset) === offsetHours);
    if (byOffset) return byOffset;
  } catch {
    // ignore Intl errors
  }
  return CITIES.find((c) => c.name === 'London') ?? CITIES[0];
}

/** Find the closest catalog city to a GPS coordinate using Haversine distance. */
export function findNearestCity(lat: number, lng: number): City {
  let best = CITIES[0];
  let bestDist = Infinity;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const lat1 = toRad(lat);

  for (const city of CITIES) {
    const dLat = toRad(city.lat - lat);
    const dLng = toRad(city.lng - lng);
    const lat2 = toRad(city.lat);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    const dist = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (dist < bestDist) {
      bestDist = dist;
      best = city;
    }
  }
  return best;
}

/**
 * Compute exact UTC offset in hours (e.g. +1 for 'Africa/Lagos', +5.5 for 'Asia/Kolkata')
 * for an IANA timezone at a given Date using built-in Intl APIs.
 */
export function getUtcOffsetForTimeZone(timeZone: string, date: Date = new Date()): number | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
    if (!tzPart) return null;
    if (tzPart === 'GMT' || tzPart === 'UTC') return 0;
    const match = /^GMT([+-])(\d{1,2})(?::(\d{2}))?$/.exec(tzPart);
    if (!match) return null;
    const sign = match[1] === '+' ? 1 : -1;
    const hours = Number(match[2]);
    const mins = match[3] ? Number(match[3]) : 0;
    return sign * (hours + mins / 60);
  } catch {
    return null;
  }
}

/** Return up to `limit` flagship cities for an integer UTC offset (+14 down to -12). */
export function getCitiesForOffset(offset: number, limit: number = 3): City[] {
  const repNames = REPRESENTATIVE_CITIES_BY_OFFSET[offset] ?? [];
  const picked: City[] = [];

  for (const name of repNames) {
    const found = CITIES.find((c) => c.name === name);
    if (found) picked.push(found);
    if (picked.length >= limit) return picked;
  }

  for (const city of CITIES) {
    if (Math.round(city.utcOffset) === offset && !picked.includes(city)) {
      picked.push(city);
      if (picked.length >= limit) break;
    }
  }
  return picked;
}

/**
 * Return up to `limit` flagship cities from the zones that have most recently
 * crossed midnight into 2027 (i.e. offsets >= activeOffset, closest to the wave first).
 */
export function getRecentlyCrossedCities(activeOffset: number, limit: number = 3): City[] {
  if (activeOffset > 14) return [];
  const startOffset = Math.min(14, Math.max(-12, Math.ceil(activeOffset)));
  const result: City[] = [];

  for (let off = startOffset; off <= 14 && result.length < limit; off += 1) {
    const cities = getCitiesForOffset(off, 1);
    for (const c of cities) {
      if (!result.includes(c)) {
        result.push(c);
        if (result.length >= limit) break;
      }
    }
  }
  return result;
}
