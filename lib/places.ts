/** Estonian towns and larger parishes with approximate centre coordinates (±2 km is enough for a
 *  "within N km" filter). Listings store the town name; a name not in this list still shows,
 *  it just isn't found by the distance filter. */
export type Place = { name: string; county: string; lat: number; lon: number }

export const PLACES: Place[] = [
  { name: 'Tallinn', county: 'Harjumaa', lat: 59.437, lon: 24.754 },
  { name: 'Tartu', county: 'Tartumaa', lat: 58.378, lon: 26.729 },
  { name: 'Narva', county: 'Ida-Virumaa', lat: 59.377, lon: 28.19 },
  { name: 'Pärnu', county: 'Pärnumaa', lat: 58.385, lon: 24.497 },
  { name: 'Kohtla-Järve', county: 'Ida-Virumaa', lat: 59.398, lon: 27.273 },
  { name: 'Viljandi', county: 'Viljandimaa', lat: 58.364, lon: 25.597 },
  { name: 'Maardu', county: 'Harjumaa', lat: 59.476, lon: 25.025 },
  { name: 'Rakvere', county: 'Lääne-Virumaa', lat: 59.346, lon: 26.355 },
  { name: 'Kuressaare', county: 'Saaremaa', lat: 58.253, lon: 22.485 },
  { name: 'Sillamäe', county: 'Ida-Virumaa', lat: 59.399, lon: 27.763 },
  { name: 'Võru', county: 'Võrumaa', lat: 57.834, lon: 27.019 },
  { name: 'Valga', county: 'Valgamaa', lat: 57.777, lon: 26.047 },
  { name: 'Jõhvi', county: 'Ida-Virumaa', lat: 59.359, lon: 27.413 },
  { name: 'Haapsalu', county: 'Läänemaa', lat: 58.943, lon: 23.541 },
  { name: 'Keila', county: 'Harjumaa', lat: 59.304, lon: 24.413 },
  { name: 'Paide', county: 'Järvamaa', lat: 58.886, lon: 25.557 },
  { name: 'Saue', county: 'Harjumaa', lat: 59.322, lon: 24.55 },
  { name: 'Elva', county: 'Tartumaa', lat: 58.222, lon: 26.421 },
  { name: 'Põlva', county: 'Põlvamaa', lat: 58.061, lon: 27.069 },
  { name: 'Tapa', county: 'Lääne-Virumaa', lat: 59.261, lon: 25.959 },
  { name: 'Jõgeva', county: 'Jõgevamaa', lat: 58.746, lon: 26.394 },
  { name: 'Rapla', county: 'Raplamaa', lat: 58.999, lon: 24.793 },
  { name: 'Türi', county: 'Järvamaa', lat: 58.808, lon: 25.432 },
  { name: 'Kärdla', county: 'Hiiumaa', lat: 58.998, lon: 22.749 },
  { name: 'Viimsi', county: 'Harjumaa', lat: 59.506, lon: 24.833 },
  { name: 'Jüri', county: 'Harjumaa', lat: 59.355, lon: 24.886 },
  { name: 'Saku', county: 'Harjumaa', lat: 59.302, lon: 24.668 },
  { name: 'Kiili', county: 'Harjumaa', lat: 59.307, lon: 24.838 },
  { name: 'Tabasalu', county: 'Harjumaa', lat: 59.43, lon: 24.548 },
  { name: 'Kose', county: 'Harjumaa', lat: 59.185, lon: 25.165 },
  { name: 'Kehra', county: 'Harjumaa', lat: 59.336, lon: 25.339 },
  { name: 'Kuusalu', county: 'Harjumaa', lat: 59.447, lon: 25.444 },
  { name: 'Loksa', county: 'Harjumaa', lat: 59.58, lon: 25.716 },
  { name: 'Paldiski', county: 'Harjumaa', lat: 59.356, lon: 24.053 },
  { name: 'Sindi', county: 'Pärnumaa', lat: 58.4, lon: 24.667 },
  { name: 'Kilingi-Nõmme', county: 'Pärnumaa', lat: 58.15, lon: 24.962 },
  { name: 'Lihula', county: 'Pärnumaa', lat: 58.684, lon: 23.845 },
  { name: 'Otepää', county: 'Valgamaa', lat: 58.058, lon: 26.496 },
  { name: 'Tõrva', county: 'Valgamaa', lat: 58.002, lon: 25.935 },
  { name: 'Kiviõli', county: 'Ida-Virumaa', lat: 59.355, lon: 26.971 },
  { name: 'Narva-Jõesuu', county: 'Ida-Virumaa', lat: 59.459, lon: 28.041 },
  { name: 'Põltsamaa', county: 'Jõgevamaa', lat: 58.652, lon: 25.97 },
  { name: 'Mustvee', county: 'Jõgevamaa', lat: 58.849, lon: 26.94 },
  { name: 'Kunda', county: 'Lääne-Virumaa', lat: 59.494, lon: 26.528 },
  { name: 'Väike-Maarja', county: 'Lääne-Virumaa', lat: 59.126, lon: 26.249 },
  { name: 'Antsla', county: 'Võrumaa', lat: 57.826, lon: 26.539 },
  { name: 'Räpina', county: 'Põlvamaa', lat: 58.098, lon: 27.464 },
  { name: 'Abja-Paluoja', county: 'Viljandimaa', lat: 58.126, lon: 25.35 },
  { name: 'Karksi-Nuia', county: 'Viljandimaa', lat: 58.103, lon: 25.565 },
  { name: 'Märjamaa', county: 'Raplamaa', lat: 58.902, lon: 24.425 },
]

const byName = new Map(PLACES.map(p => [p.name.toLocaleLowerCase('et'), p]))

/** The canonical place for a typed town name ("tartu " → Tartu), or null if unknown. */
export const findPlace = (name: string | null | undefined) => (name ? byName.get(name.trim().toLocaleLowerCase('et')) ?? null : null)

/** Great-circle distance in km. */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371, rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Place names within `km` of the centre (the centre itself included). */
export function placesWithin(center: Place, km: number): string[] {
  return PLACES.filter(p => distanceKm(center, p) <= km).map(p => p.name)
}

export const RADII = [10, 25, 50, 100] as const
