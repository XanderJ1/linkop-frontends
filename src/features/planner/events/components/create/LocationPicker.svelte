<script lang="ts">
	import { tick } from 'svelte';
	import { slide } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/svelte';
	import {
		Cancel01Icon,
		Clock01Icon,
		Gps01Icon,
		InformationCircleIcon,
		Link01Icon,
		Location01Icon,
		MapsLocation01Icon,
		UnfoldMoreIcon,
		Video01Icon
	} from '@hugeicons/core-free-icons';
	import LocationMap from './LocationMap.svelte';
	import {
		formatLocation,
		isVirtualLink,
		normalizeLink,
		placeAt,
		recentPlaces,
		rememberPlace,
		searchPlaces,
		splitLocation,
		type Place
	} from '../../services/location';

	interface Props {
		/** The saved location text: "Name · Address", or a meeting link */
		value: string;
		latitude: number | null;
		longitude: number | null;
		/** The event has no saved pin, and the backend can't add one after creation */
		pinLocked?: boolean;
		error?: string;
		/** Light text and smoky glass for dark themes */
		dark?: boolean;
		/** The form's glass row classes, so the field matches the rows around it */
		fieldClass: string;
		textClass: string;
		mutedClass: string;
	}

	let {
		value = $bindable(),
		latitude = $bindable(),
		longitude = $bindable(),
		pinLocked = false,
		error,
		dark = false,
		fieldClass,
		textClass,
		mutedClass
	}: Props = $props();

	let root = $state<HTMLDivElement>();
	let input = $state<HTMLInputElement>();
	let open = $state(false);
	let query = $state('');
	let results = $state<Place[]>([]);
	let recents = $state<Place[]>([]);
	let searching = $state(false);
	let searchFailed = $state(false);
	let locating = $state(false);
	// A pin added to a custom name opens the map ready to move it
	let placingPin = $state(false);

	// Where a new pin starts when the device won't share its location: the last place used, or Accra
	const FALLBACK = { latitude: 5.6037, longitude: -0.187 };

	const chosen = $derived(value.trim() !== '');
	const virtual = $derived(isVirtualLink(value));
	const parts = $derived(splitLocation(value));
	const typedLink = $derived(isVirtualLink(query));
	const hasPin = $derived(latitude !== null && longitude !== null);

	async function startEditing() {
		recents = recentPlaces();
		query = '';
		results = [];
		open = true;
		await tick();
		input?.focus();
	}

	function stopEditing() {
		open = false;
		query = '';
	}

	// Search as they type, waiting for a pause and dropping answers to older searches
	$effect(() => {
		const q = query.trim();
		results = [];
		searchFailed = false;
		if (!open || q.length < 2 || isVirtualLink(q)) {
			searching = false;
			return;
		}
		searching = true;
		const controller = new AbortController();
		const timer = setTimeout(async () => {
			try {
				results = await searchPlaces(q, controller.signal);
			} catch (err) {
				if (!controller.signal.aborted) searchFailed = true;
				console.warn('[location] search failed', err);
			} finally {
				if (!controller.signal.aborted) searching = false;
			}
		}, 300);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});

	function choosePlace(place: Place) {
		placingPin = false;
		value = formatLocation(place);
		if (!pinLocked) {
			latitude = place.latitude;
			longitude = place.longitude;
		}
		rememberPlace(place);
		stopEditing();
	}

	// Their own words ("Jamie's house"): kept as typed; a pin can be added after
	function chooseText() {
		value = query.trim();
		if (!pinLocked) latitude = longitude = null;
		stopEditing();
	}

	function addPin() {
		const drop = (at: { latitude: number; longitude: number }) => {
			latitude = Number(at.latitude.toFixed(6));
			longitude = Number(at.longitude.toFixed(6));
			placingPin = true;
			locating = false;
		};
		const fallback = () => drop(recentPlaces()[0] ?? FALLBACK);
		if (!('geolocation' in navigator)) return fallback();
		locating = true;
		navigator.geolocation.getCurrentPosition(({ coords }) => drop(coords), fallback, {
			enableHighAccuracy: true,
			timeout: 10_000
		});
	}

	function chooseLink() {
		value = normalizeLink(query);
		if (!pinLocked) latitude = longitude = null;
		stopEditing();
	}

	function useMyLocation() {
		if (!('geolocation' in navigator)) return;
		locating = true;
		navigator.geolocation.getCurrentPosition(
			async ({ coords }) => {
				choosePlace(await placeAt(coords.latitude, coords.longitude));
				locating = false;
			},
			() => (locating = false),
			{ enableHighAccuracy: true, timeout: 10_000 }
		);
	}

	function clear() {
		value = '';
		if (!pinLocked) latitude = longitude = null;
		startEditing();
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			e.stopPropagation();
			stopEditing();
		} else if (e.key === 'Enter') {
			e.preventDefault();
			if (typedLink) chooseLink();
			else if (results[0]) choosePlace(results[0]);
			else if (query.trim()) chooseText();
		}
	}

	// A click anywhere else closes the list
	function onpointerdown(e: PointerEvent) {
		if (open && root && !root.contains(e.target as Node)) stopEditing();
	}

	// Drops down from the field: a short slide with a slight grow, origin at the top
	function dropdown(_node: Element, { duration = 200 } = {}) {
		return {
			duration,
			easing: cubicOut,
			css: (t: number) =>
				`opacity: ${t}; transform: translateY(${(1 - t) * -6}px) scale(${0.97 + 0.03 * t}); transform-origin: top;`
		};
	}

	const pop = $derived(
		dark
			? {
					shell: 'border-lk-white/10 bg-lk-black-900/85 text-lk-white',
					input: 'text-lk-white placeholder:text-lk-white/55',
					item: 'hover:bg-lk-white/10',
					label: 'text-lk-white/60',
					muted: 'text-lk-white/65',
					divider: 'border-lk-white/10'
				}
			: {
					shell: 'border-lk-black-900/8 bg-lk-white/95 text-lk-black-900',
					input:
						'text-lk-black-900 placeholder:text-lk-black-400 dark:placeholder:text-lk-black-600',
					item: 'hover:bg-lk-black-900/5',
					label: 'text-lk-black-400 dark:text-lk-black-600',
					muted: 'text-lk-black-400 dark:text-lk-black-600',
					divider: 'border-lk-black-900/8'
				}
	);
</script>

<svelte:window {onpointerdown} />

{#snippet placeRow(place: Place, icon: IconSvgElement)}
	<button
		type="button"
		onclick={() => choosePlace(place)}
		class="flex w-full cursor-pointer items-start gap-3 rounded-xl px-3 py-2 text-left transition-colors {pop.item}"
	>
		<span class="mt-0.5 {pop.muted}">
			<HugeiconsIcon {icon} size={16} color="currentColor" strokeWidth={1.8} />
		</span>
		<span class="min-w-0">
			<span class="block truncate text-sm font-medium">{place.name}</span>
			{#if place.address}
				<span class="block truncate text-xs {pop.muted}">{place.address}</span>
			{/if}
		</span>
	</button>
{/snippet}

<div bind:this={root} class="space-y-2">
	<!-- The field is a button; the search lives in the dropdown it opens -->
	<div class="relative {open ? 'z-30' : ''}">
		<div class="{fieldClass} flex items-center gap-3 px-4 py-3 transition-colors duration-200">
			<button
				type="button"
				onclick={() => (open ? stopEditing() : startEditing())}
				aria-expanded={open}
				aria-haspopup="listbox"
				class="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
			>
				<span class="mt-0.5 {mutedClass}">
					<HugeiconsIcon
						icon={virtual ? Video01Icon : Location01Icon}
						size={18}
						color="currentColor"
						strokeWidth={1.8}
					/>
				</span>
				<span class="min-w-0">
					{#if chosen}
						<span class="block truncate text-sm font-medium {textClass}">
							{virtual ? 'Virtual event' : parts.name}
						</span>
						<span class="block truncate text-xs {mutedClass}">
							{virtual ? value : parts.address || 'Tap to change'}
						</span>
					{:else}
						<span class="block text-sm font-medium {textClass}">Add event location</span>
						<span class="block text-xs {mutedClass}">Offline location or virtual link</span>
					{/if}
				</span>
			</button>
			{#if chosen}
				<button
					type="button"
					onclick={clear}
					aria-label="Clear location"
					class="cursor-pointer rounded-full p-0.5 transition-opacity hover:opacity-70 {mutedClass}"
				>
					<HugeiconsIcon icon={Cancel01Icon} size={16} color="currentColor" strokeWidth={2} />
				</button>
			{/if}
			<button
				type="button"
				tabindex="-1"
				onclick={() => (open ? stopEditing() : startEditing())}
				aria-label={open ? 'Close location search' : 'Open location search'}
				class="cursor-pointer {mutedClass}"
			>
				<HugeiconsIcon icon={UnfoldMoreIcon} size={16} color="currentColor" strokeWidth={2} />
			</button>
		</div>

		{#if open}
			<div
				in:dropdown
				out:dropdown={{ duration: 130 }}
				class="absolute inset-x-0 top-full mt-2 overflow-hidden rounded-2xl border shadow-card-hover backdrop-blur-xl {pop.shell}"
			>
				<input
					bind:this={input}
					bind:value={query}
					{onkeydown}
					class="w-full border-0 border-b bg-transparent px-4 py-3 text-sm focus:ring-0 focus:outline-none {pop.divider} {pop.input}"
					placeholder="Enter location or virtual link"
					aria-label="Search for a location"
					aria-invalid={!!error}
					autocomplete="off"
				/>
				<div class="max-h-72 overflow-y-auto p-2">
					{#if typedLink}
						<p class="px-3 pt-1 pb-1.5 text-xs font-medium {pop.label}">Virtual</p>
						<button
							type="button"
							onclick={chooseLink}
							class="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors {pop.item}"
						>
							<span class={pop.muted}>
								<HugeiconsIcon icon={Link01Icon} size={16} color="currentColor" strokeWidth={1.8} />
							</span>
							<span class="min-w-0">
								<span class="block text-sm font-medium">Use this link</span>
								<span class="block truncate text-xs {pop.muted}">{normalizeLink(query)}</span>
							</span>
						</button>
					{:else if query.trim().length >= 2}
						<p class="px-3 pt-1 pb-1.5 text-xs font-medium {pop.label}">Suggestions</p>
						{#if searching}
							<p class="px-3 py-2 text-sm {pop.muted}">Searching…</p>
						{:else if searchFailed}
							<p class="px-3 py-2 text-sm {pop.muted}">Couldn't search places right now.</p>
						{:else if results.length === 0}
							<p class="px-3 py-2 text-sm {pop.muted}">No places found.</p>
						{/if}
						{#each results as place (formatLocation(place) + place.latitude)}
							{@render placeRow(place, Location01Icon)}
						{/each}
						<button
							type="button"
							onclick={chooseText}
							class="w-full cursor-pointer rounded-xl px-3 py-2 text-left text-sm transition-colors {pop.item}"
						>
							Use “{query.trim()}” <span class={pop.muted}>as the location</span>
						</button>
					{:else}
						{#if !pinLocked}
							<button
								type="button"
								onclick={useMyLocation}
								disabled={locating}
								class="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors disabled:opacity-60 {pop.item}"
							>
								<span class={pop.muted}>
									<HugeiconsIcon
										icon={Gps01Icon}
										size={16}
										color="currentColor"
										strokeWidth={1.8}
									/>
								</span>
								{locating ? 'Finding you…' : 'Use my current location'}
							</button>
						{/if}
						{#if recents.length}
							<p class="px-3 pt-2 pb-1.5 text-xs font-medium {pop.label}">Recent locations</p>
							{#each recents as place (formatLocation(place) + place.latitude)}
								{@render placeRow(place, Clock01Icon)}
							{/each}
						{/if}
					{/if}

					<p
						class="mt-2 flex items-start gap-2 border-t px-3 pt-2.5 pb-1 text-xs {pop.divider} {pop.muted}"
					>
						<span class="mt-px shrink-0">
							<HugeiconsIcon
								icon={InformationCircleIcon}
								size={14}
								color="currentColor"
								strokeWidth={1.8}
							/>
						</span>
						Hosting online? Paste your Zoom, Meet or Teams link above.
					</p>
				</div>
			</div>
		{/if}
	</div>

	{#if error}
		<p class="px-1 text-xs font-medium text-lk-red-600">{error}</p>
	{:else if pinLocked && chosen && !virtual}
		<p class="px-1 text-xs {mutedClass}">
			This event was saved without a map pin, so only the name can change.
		</p>
	{/if}

	{#if chosen && !virtual && hasPin}
		<!-- Slides open, so the page grows smoothly as the map appears -->
		<div class="space-y-2" transition:slide={{ duration: 380, easing: cubicOut }}>
			<LocationMap
				bind:latitude
				bind:longitude
				adjustable={!pinLocked}
				startAdjusting={placingPin}
			/>
			<!-- The exact coordinates sent with the event (used for Nearby), live while the pin moves -->
			<p
				class="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-1 text-xs {mutedClass}"
			>
				<span>Pin saved with the event</span>
				<span class="font-mono tabular-nums">
					{latitude?.toFixed(6)}, {longitude?.toFixed(6)}
				</span>
			</p>
		</div>
	{:else if chosen && !virtual && !pinLocked}
		<!-- A name of their own has no pin yet; one is optional but helps guests and Nearby -->
		<button
			transition:slide={{ duration: 300, easing: cubicOut }}
			type="button"
			onclick={addPin}
			disabled={locating}
			class="{fieldClass} flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-opacity hover:opacity-90 disabled:opacity-60"
		>
			<span class={mutedClass}>
				<HugeiconsIcon icon={MapsLocation01Icon} size={18} color="currentColor" strokeWidth={1.8} />
			</span>
			<span class="min-w-0">
				<span class="block text-sm font-medium {textClass}">
					{locating ? 'Finding you…' : 'Add a map pin'}
				</span>
				<span class="block text-xs {mutedClass}">
					Optional. Helps guests find it and shows it in Nearby.
				</span>
			</span>
		</button>
	{/if}
</div>
