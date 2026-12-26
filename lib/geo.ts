const CENTRES: Record<string, [number, number]> = { bengaluru: [12.9716, 77.5946], mumbai: [19.076, 72.8777], delhi: [28.6139, 77.209], hyderabad: [17.385, 78.4867], chennai: [13.0827, 80.2707], pune: [18.5204, 73.8567] };
export function travelMinutes(city: string, lat: number | null, lng: number | null) {
  const from = CENTRES[city.trim().toLowerCase()];
  if (!from || lat == null || lng == null) return 0;
  const rad = Math.PI / 180;
  const h = Math.sin(((lat - from[0]) * rad) / 2) ** 2 + Math.cos(from[0] * rad) * Math.cos(lat * rad) * Math.sin(((lng - from[1]) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h)) * 2; // 2 minutes per km
}
