// Place search runs on Photon (OpenStreetMap data, built for search-as-you-type, no API key).
// The backend keeps one location text plus coordinates, so a place is saved as "Name · Address".
const PHOTON = 'https://photon.komoot.io';
const SEPARATOR = ' · ';
const RECENT_KEY = 'linkop:recent-locations';
const RECENT_MAX = 5;

export interface Place {
	name: string;
	address: string;
	latitude: number;
	longitude: number;
}

interface PhotonFeature {
	geometry: { coordinates: [number, number] };
	properties: Record<string, string | undefined>;
}

function toPlace({ geometry, properties: p }: PhotonFeature): Place {
	const street = [p.housenumber, p.street].filter(Boolean).join(' ');
	const name = p.name ?? (street || p.city || p.country || 'Pinned location');
	const address = [street !== name ? street : '', p.district, p.city, p.state, p.country]
		.filter((part, i, all) => part && part !== name && all.indexOf(part) === i)
		.join(', ');
	const [longitude, latitude] = geometry.coordinates;
	return { name, address, latitude: round(latitude), longitude: round(longitude) };
}

const round = (n: number) => Number(n.toFixed(6));

/** Places matching what's typed; pass a signal to cancel stale searches */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
	const url = `${PHOTON}/api/?q=${encodeURIComponent(query)}&limit=5&lang=en`;
	const res = await fetch(url, { signal });
	if (!res.ok) throw new Error(`Place search failed (${res.status})`);
	const json: { features: PhotonFeature[] } = await res.json();
	return json.features.map(toPlace);
}

/** The place at a point, e.g. the device's location */
export async function placeAt(latitude: number, longitude: number): Promise<Place> {
	const res = await fetch(`${PHOTON}/reverse?lat=${latitude}&lon=${longitude}&lang=en`);
	const json: { features: PhotonFeature[] } = res.ok ? await res.json() : { features: [] };
	const found = json.features[0];
	return found
		? { ...toPlace(found), latitude: round(latitude), longitude: round(longitude) }
		: { name: 'Current location', address: '', latitude, longitude };
}

export function formatLocation(place: Pick<Place, 'name' | 'address'>) {
	return place.address ? `${place.name}${SEPARATOR}${place.address}` : place.name;
}

/** Splits a saved location back into its name and address */
export function splitLocation(text: string): { name: string; address: string } {
	const at = text.indexOf(SEPARATOR);
	return at === -1
		? { name: text, address: '' }
		: { name: text.slice(0, at), address: text.slice(at + SEPARATOR.length) };
}

/** A meeting link (Zoom, Meet, Teams…) rather than a place */
export function isVirtualLink(text: string) {
	return /^(https?:\/\/|www\.)\S+$/i.test(text.trim());
}

export function normalizeLink(text: string) {
	const link = text.trim();
	return link.startsWith('www.') ? `https://${link}` : link;
}

// Recent places live in this browser only, newest first
export function recentPlaces(): Place[] {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
		return Array.isArray(saved)
			? saved.filter(
					(p): p is Place =>
						typeof p?.name === 'string' &&
						typeof p?.latitude === 'number' &&
						typeof p?.longitude === 'number'
				)
			: [];
	} catch {
		return [];
	}
}

export function rememberPlace(place: Place) {
	try {
		const others = recentPlaces().filter((p) => formatLocation(p) !== formatLocation(place));
		localStorage.setItem(RECENT_KEY, JSON.stringify([place, ...others].slice(0, RECENT_MAX)));
	} catch {
		// Storage blocked: recents just won't show
	}
}
