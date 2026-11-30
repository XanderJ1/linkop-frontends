<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Location01Icon, SquareLock02Icon, Video01Icon } from '@hugeicons/core-free-icons';
	import CategoryBadge from '../CategoryBadge.svelte';
	import { mapsUrl, relativeWhen, type EventSummary } from '../../services/types';
	import { isVirtualLink, splitLocation } from '../../services/location';
	import { Badge, formatTime } from '#lib';

	interface Props {
		event: EventSummary;
	}

	let { event }: Props = $props();

	const date = $derived(new Date(event.eventStartDate));
	const month = $derived(date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase());
	const online = $derived(isVirtualLink(event.locationName));
	const place = $derived(splitLocation(event.locationName));
	const longDate = $derived(
		date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
	);
</script>

<header>
	<div class="flex flex-wrap items-center gap-1.5">
		<CategoryBadge category={event.category} size="xs" />
		{#if event.privacy === 'PRIVATE'}
			<Badge size="xs">
				{#snippet icon()}
					<HugeiconsIcon icon={SquareLock02Icon} size={11} color="currentColor" strokeWidth={2} />
				{/snippet}
				Private
			</Badge>
		{/if}
	</div>

	<h1 class="mt-3 text-[2.5rem] leading-[1.1] font-semibold text-lk-black-900">
		{event.eventName}
	</h1>

	<div class="mt-5 space-y-3">
		<div class="flex items-center gap-3">
			<div
				class="flex size-11 shrink-0 flex-col overflow-hidden rounded-lg border border-lk-black-900/10 text-center"
				aria-hidden="true"
			>
				<span class="bg-lk-black-900/5 py-px text-[9px] font-medium text-lk-black-400">{month}</span
				>
				<span class="flex flex-1 items-center justify-center text-base leading-none font-medium">
					{date.getDate()}
				</span>
			</div>
			<div class="min-w-0">
				<p class="font-medium text-lk-black-900">{longDate}</p>
				<p class="text-sm text-lk-black-400">
					{formatTime(event.eventStartDate)}{#if new Date(event.eventEndDate) > date}
						– {date.toDateString() === new Date(event.eventEndDate).toDateString()
							? formatTime(event.eventEndDate)
							: new Date(event.eventEndDate).toLocaleString('en-US', {
									month: 'short',
									day: 'numeric',
									hour: 'numeric',
									minute: '2-digit'
								})}{/if}
					· {relativeWhen(event.eventStartDate)}
				</p>
			</div>
		</div>

		<div class="flex items-center gap-3">
			<div
				class="grid size-11 shrink-0 place-items-center rounded-lg border border-lk-black-900/10 text-lk-black-400"
				aria-hidden="true"
			>
				<HugeiconsIcon
					icon={online ? Video01Icon : Location01Icon}
					size={18}
					color="currentColor"
					strokeWidth={1.8}
				/>
			</div>
			<div class="min-w-0">
				{#if online}
					<p class="font-medium text-lk-black-900">Online event</p>
					<a
						href={event.locationName}
						target="_blank"
						rel="noopener noreferrer"
						class="block truncate text-sm text-lk-black-400 transition-colors hover:text-lk-black-900"
					>
						Join link · {event.locationName}
					</a>
				{:else}
					<p class="truncate font-medium text-lk-black-900">{place.name}</p>
					{#if place.address}
						<p class="truncate text-sm text-lk-black-400">{place.address}</p>
					{/if}
				{/if}
				{#if event.eventLocation && !online}
					<a
						href={mapsUrl(event.eventLocation)}
						target="_blank"
						rel="noopener noreferrer"
						class="text-sm text-lk-black-400 transition-colors hover:text-lk-black-900"
					>
						View on map
					</a>
				{/if}
			</div>
		</div>
	</div>
</header>
