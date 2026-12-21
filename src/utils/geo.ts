export interface LatLng {
  lat: number;
  lng: number;
}

const GEO_CACHE_KEY = 'leadpulse_geo_cache_v1';

// Built-in coordinates for major Indian cities, state capitals, Kerala hubs, & global hubs
const CITY_COORDS: Record<string, LatLng> = {
  // India — Metros & Tier 1
  mumbai: { lat: 19.076, lng: 72.8777 },
  bombay: { lat: 19.076, lng: 72.8777 },
  'navi mumbai': { lat: 19.033, lng: 73.0297 },
  thane: { lat: 19.2183, lng: 72.9781 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  delhi: { lat: 28.6139, lng: 77.209 },
  'new delhi': { lat: 28.6139, lng: 77.209 },
  'delhi ncr': { lat: 28.6139, lng: 77.209 },
  ncr: { lat: 28.5355, lng: 77.391 },
  noida: { lat: 28.5355, lng: 77.391 },
  gurugram: { lat: 28.4595, lng: 77.0266 },
  gurgaon: { lat: 28.4595, lng: 77.0266 },
  faridabad: { lat: 28.4089, lng: 77.3178 },
  ghaziabad: { lat: 28.6692, lng: 77.4538 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  secunderabad: { lat: 17.4399, lng: 78.4983 },
  pune: { lat: 18.5204, lng: 73.8567 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  madras: { lat: 13.0827, lng: 80.2707 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  calcutta: { lat: 22.5726, lng: 88.3639 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },

  // India — Kerala & South
  kochi: { lat: 9.9312, lng: 76.2673 },
  cochin: { lat: 9.9312, lng: 76.2673 },
  ernakulam: { lat: 9.9816, lng: 76.2999 },
  thiruvananthapuram: { lat: 8.5241, lng: 76.9366 },
  trivandrum: { lat: 8.5241, lng: 76.9366 },
  kozhikode: { lat: 11.2588, lng: 75.7804 },
  calicut: { lat: 11.2588, lng: 75.7804 },
  thrissur: { lat: 10.5276, lng: 76.2144 },
  kannur: { lat: 11.8745, lng: 75.3704 },
  kollam: { lat: 8.8932, lng: 76.6141 },
  kottayam: { lat: 9.5916, lng: 76.5222 },
  alappuzha: { lat: 9.4981, lng: 76.3388 },
  palakkad: { lat: 10.7867, lng: 76.6548 },
  malappuram: { lat: 11.051, lng: 76.0711 },
  coimbatore: { lat: 11.0168, lng: 76.9558 },
  madurai: { lat: 9.9252, lng: 78.1198 },
  trichy: { lat: 10.7905, lng: 78.7047 },
  tiruchirappalli: { lat: 10.7905, lng: 78.7047 },
  salem: { lat: 11.6643, lng: 78.146 },
  mysuru: { lat: 12.2958, lng: 76.6394 },
  mysore: { lat: 12.2958, lng: 76.6394 },
  mangaluru: { lat: 12.9141, lng: 74.856 },
  mangalore: { lat: 12.9141, lng: 74.856 },
  hubballi: { lat: 15.3647, lng: 75.124 },
  visakhapatnam: { lat: 17.6868, lng: 83.2185 },
  vizag: { lat: 17.6868, lng: 83.2185 },
  vijayawada: { lat: 16.5062, lng: 80.648 },
  warangal: { lat: 17.9689, lng: 79.5941 },

  // India — West, North & East
  jaipur: { lat: 26.9124, lng: 75.7873 },
  udaipur: { lat: 24.5854, lng: 73.7125 },
  jodhpur: { lat: 26.2389, lng: 73.0243 },
  surat: { lat: 21.1702, lng: 72.8311 },
  vadodara: { lat: 22.3072, lng: 73.1812 },
  baroda: { lat: 22.3072, lng: 73.1812 },
  rajkot: { lat: 22.3039, lng: 70.8022 },
  gandhinagar: { lat: 23.2156, lng: 72.6369 },
  indore: { lat: 22.7196, lng: 75.8577 },
  bhopal: { lat: 23.2599, lng: 77.4126 },
  nagpur: { lat: 21.1458, lng: 79.0882 },
  nashik: { lat: 19.9975, lng: 73.7898 },
  goa: { lat: 15.2993, lng: 74.124 },
  panaji: { lat: 15.4909, lng: 73.8278 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  ludhiana: { lat: 30.901, lng: 75.8573 },
  amritsar: { lat: 31.634, lng: 74.8723 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  kanpur: { lat: 26.4499, lng: 80.3319 },
  agra: { lat: 27.1767, lng: 78.0081 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
  dehradun: { lat: 30.3165, lng: 78.0322 },
  patna: { lat: 25.5941, lng: 85.1376 },
  ranchi: { lat: 23.3441, lng: 85.3096 },
  bhubaneswar: { lat: 20.2961, lng: 85.8245 },
  guwahati: { lat: 26.1445, lng: 91.7362 },
  raipur: { lat: 21.2514, lng: 81.6296 },

  // Global hubs
  dubai: { lat: 25.2048, lng: 55.2708 },
  'abu dhabi': { lat: 24.4539, lng: 54.3773 },
  riyadh: { lat: 24.7136, lng: 46.6753 },
  doha: { lat: 25.2854, lng: 51.531 },
  singapore: { lat: 1.3521, lng: 103.8198 },
  london: { lat: 51.5074, lng: -0.1278 },
  'new york': { lat: 40.7128, lng: -74.006 },
  'san francisco': { lat: 37.7749, lng: -122.4194 },
  toronto: { lat: 43.6532, lng: -79.3832 },
  sydney: { lat: -33.8688, lng: 151.2093 },
  berlin: { lat: 52.52, lng: 13.405 },
  tokyo: { lat: 35.6762, lng: 139.6503 },
};

function normalize(name: string): string {
  return name.trim().toLowerCase().replace(/[.,]/g, '').replace(/\s+/g, ' ');
}

function loadCache(): Record<string, LatLng> {
  try {
    const raw = localStorage.getItem(GEO_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LatLng>) : {};
  } catch {
    return {};
  }
}

function saveCache(cache: Record<string, LatLng>) {
  try {
    localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage errors
  }
}

export function getKnownCoordinates(location: string): LatLng | null {
  const key = normalize(location);
  if (!key || key === 'unspecified') return null;

  if (CITY_COORDS[key]) return CITY_COORDS[key];

  // Try matching city part before comma (e.g. "Kochi, Kerala")
  const firstPart = normalize(location.split(',')[0] || '');
  if (CITY_COORDS[firstPart]) return CITY_COORDS[firstPart];

  // Try partial match against known cities
  for (const [city, coords] of Object.entries(CITY_COORDS)) {
    if (city.length >= 4 && (key.includes(city) || firstPart === city)) {
      return coords;
    }
  }

  const cache = loadCache();
  if (cache[key]) return cache[key];

  return null;
}

export async function resolveLocationCoordinates(location: string): Promise<LatLng | null> {
  const known = getKnownCoordinates(location);
  if (known) return known;

  const key = normalize(location);
  if (!key || key === 'unspecified') return null;

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(location)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { lat: string; lon: string }[];
    if (!data?.[0]) return null;
    const coords: LatLng = {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
    };
    const cache = loadCache();
    cache[key] = coords;
    saveCache(cache);
    return coords;
  } catch {
    return null;
  }
}
