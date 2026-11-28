<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import type { Map as LeafletMap, Marker } from 'leaflet';
	import 'leaflet/dist/leaflet.css';

	interface Props {
		latitude: number | null;
		longitude: number | null;
		/** Can the pin be moved? Off for events whose saved pin the backend can't update */
		adjustable?: boolean;
		/** Opens already in adjust mode, e.g. when a pin was just added and needs placing */
		startAdjusting?: boolean;
	}

	let {
		latitude = $bindable(),
		longitude = $bindable(),
		adjustable = true,
		startAdjusting = false
	}: Props = $props();

	let el = $state<HTMLDivElement>();
	let map: LeafletMap | undefined;
	let marker: Marker | undefined;
	let adjusting = $state(untrack(() => startAdjusting));

	// A red teardrop pin drawn in CSS, so Leaflet needs no image files
	const PIN = `<span style="display:block;width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--lk-red-600);border:3px solid #fff;box-shadow:0 2px 6px #0000004d"></span>`;

	onMount(() => {
		if (latitude === null || longitude === null) return;
		const start: [number, number] = [latitude, longitude];
		let disposed = false;
		import('leaflet').then(({ default: L }) => {
			if (disposed || !el) return;
			map = L.map(el, {
				center: start,
				zoom: 16,
				zoomControl: false,
				dragging: false,
				scrollWheelZoom: false,
				doubleClickZoom: false,
				touchZoom: false,
				keyboard: false
			});
			L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
				maxZoom: 19,
				attribution: '&copy; OpenStreetMap'
			}).addTo(map);
			marker = L.marker(start, {
				icon: L.divIcon({ html: PIN, className: '', iconSize: [26, 26], iconAnchor: [13, 30] })
			}).addTo(map);

			const place = (lat: number, lng: number) => {
				latitude = Number(lat.toFixed(6));
				longitude = Number(lng.toFixed(6));
			};
			marker.on('dragend', () => {
				const at = marker!.getLatLng();
				place(at.lat, at.lng);
			});
			// While adjusting, a tap on the map moves the pin there
			map.on('click', (e) => {
				if (!adjusting) return;
				marker!.setLatLng(e.latlng);
				place(e.latlng.lat, e.latlng.lng);
			});
		});
		return () => {
			disposed = true;
			map?.remove();
		};
	});

	// A new place picked elsewhere recenters the map
	$effect(() => {
		if (latitude === null || longitude === null) return;
		const at: [number, number] = [latitude, longitude];
		untrack(() => {
			marker?.setLatLng(at);
			map?.setView(at, map.getZoom(), { animate: true });
		});
	});

	// Adjusting unlocks panning, zooming and dragging the pin
	$effect(() => {
		const on = adjusting;
		untrack(() => {
			if (!map || !marker) return;
			for (const handler of [
				map.dragging,
				map.scrollWheelZoom,
				map.touchZoom,
				map.doubleClickZoom
			]) {
				if (on) handler.enable();
				else handler.disable();
			}
			if (on) marker.dragging?.enable();
			else marker.dragging?.disable();
		});
	});
</script>

<!-- isolate keeps Leaflet's own z-indexes inside the map, under dropdowns and panels -->
<div
	class="relative isolate overflow-hidden rounded-2xl border border-lk-black-900/8 {adjusting
		? '[&_.leaflet-container]:cursor-grab'
		: ''}"
>
	<!-- Leaflet owns this element's classes; a dynamic class here would wipe them and blank the map -->
	<div bind:this={el} class="h-40 w-full"></div>
	{#if adjustable}
		<button
			type="button"
			onclick={() => (adjusting = !adjusting)}
			class="absolute top-3 left-3 z-[1000] cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium shadow-card backdrop-blur transition-colors
				{adjusting
				? 'bg-[var(--lk-black-900)] text-[var(--lk-white)]'
				: 'bg-[var(--lk-white)]/90 text-[var(--lk-black-900)] hover:bg-[var(--lk-white)]'}"
		>
			{adjusting ? 'Done' : 'Adjust pin'}
		</button>
	{/if}
	{#if adjusting}
		<p
			class="pointer-events-none absolute inset-x-0 bottom-0 z-[1000] bg-[var(--lk-black-900)]/60 px-3 py-1.5 text-center text-xs text-[var(--lk-white)]"
		>
			Drag the pin or tap the map to place it
		</p>
	{/if}
</div>
