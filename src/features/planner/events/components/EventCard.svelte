<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Location01Icon } from '@hugeicons/core-free-icons';
	import EventCover from './EventCover.svelte';
	import CategoryBadge from './CategoryBadge.svelte';
	import { goingCount, isUpcoming, type EventSummary } from '../services/types';
	import { Badge, UserAvatar, formatTime } from '#lib';

	interface Props {
		event: EventSummary;
		/** Shows "By …" instead of the guest count */
		showHost?: boolean;
		role?: 'hosting' | 'invited';
		index?: number;
	}

	let { event, showHost = false, role, index = 0 }: Props = $props();

	const past = $derived(!isUpcoming(event));
	const going = $derived(goingCount(event));
</script>

<a
	href="/planner/events/{event.id}"
	class="group flex animate-rise gap-4 rounded-2xl bg-lk-white p-3.5 shadow-[0_2px_10px_-2px_rgba(15,15,15,0.10)] transition-shadow duration-200 hover:shadow-[0_10px_28px_-8px_rgba(15,15,15,0.22)] sm:p-4 dark:ring-1
		dark:ring-lk-black-900/15 dark:hover:ring-lk-black-900/35"
	style="animation-delay: {Math.min(index, 8) * 40}ms"
>
	<div class="min-w-0 flex-1">
		<p class="text-sm text-lk-black-400">
			{formatTime(event.eventStartDate)}
			{#if past}<span> · Ended</span>{/if}
		</p>
		<h3 class="mt-0.5 line-clamp-2 text-lg leading-snug font-medium text-lk-black-900">
			{event.eventName}
		</h3>

		{#if showHost && event.creator}
			<p class="mt-1.5 flex items-center gap-1.5 truncate text-sm text-lk-black-400">
				<UserAvatar
					firstName={event.creator.firstname}
					lastName={event.creator.lastname}
					photoUrl={event.creator.profilePictureUrl}
					size="xs"
					tone="grey"
				/>
				<span class="truncate">By {event.creator.firstname} {event.creator.lastname}</span>
			</p>
		{/if}

		<p class="mt-1 flex items-center gap-1.5 text-sm text-lk-black-400">
			<HugeiconsIcon icon={Location01Icon} size={14} color="currentColor" strokeWidth={2} />
			<span class="truncate">{event.locationName}</span>
		</p>

		<div class="mt-2.5 flex flex-wrap items-center gap-1.5">
			{#if role}
				<Badge size="xs" variant={role === 'hosting' ? 'strong' : 'accent'}>
					{role === 'hosting' ? 'Hosting' : 'Invited'}
				</Badge>
			{/if}
			<CategoryBadge category={event.category} size="xs" />
			{#if !showHost}
				<span class="text-xs text-lk-black-400">{event.guests.length} invited · {going} going</span>
			{/if}
		</div>
	</div>

	<EventCover
		pictureUrl={event.pictureUrl}
		seed={event.id}
		class="size-22 shrink-0 rounded-lg sm:size-28"
	/>
</a>
