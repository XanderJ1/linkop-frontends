<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowUpRight01Icon, Location01Icon } from '@hugeicons/core-free-icons';
	import EventCover from './EventCover.svelte';
	import CategoryBadge from './CategoryBadge.svelte';
	import { goingCount, guestPeople, isUpcoming, type EventSummary } from '../services/types';
	import { AvatarStack, Badge, UserAvatar, formatTime } from '#lib';

	interface Props {
		event: EventSummary & { role?: 'hosting' | 'invited' };
		/** Shows the host instead of the guest avatars */
		showHost?: boolean;
		index?: number;
	}

	let { event, showHost = false, index = 0 }: Props = $props();

	const date = $derived(new Date(event.eventStartDate));
	const past = $derived(!isUpcoming(event));
	const going = $derived(goingCount(event));
	const people = $derived(guestPeople(event));

	// "Today, At 8:00 PM" / "Tomorrow, At …" / "Sat 12 Dec, At …"
	const dateLine = $derived.by(() => {
		const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
		const days = Math.round((startOfDay(date) - startOfDay(new Date())) / 86_400_000);
		const day =
			days === 0
				? 'Today'
				: days === 1
					? 'Tomorrow'
					: date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
		return `${day}, At ${formatTime(event.eventStartDate)}`;
	});
</script>

<!-- A soft framed card: the cover sits inset, details below. On hover it lifts, the cover zooms
     and an "open" arrow slides in -->
<a
	href="/planner/events/{event.id}"
	class="group flex animate-rise flex-col rounded-3xl border-2 border-lk-white bg-lk-white p-2 shadow-[0_2px_10px_-2px_rgba(15,15,15,0.08)] transition-[translate,box-shadow,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:bg-lk-white hover:shadow-[0_18px_40px_-14px_rgba(15,15,15,0.28)] focus-visible:-translate-y-1 motion-reduce:hover:translate-y-0 dark:border-transparent dark:bg-lk-white dark:ring-1 dark:ring-lk-black-900/15 dark:hover:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.6)] dark:hover:ring-lk-black-900/35"
	style="animation-delay: {Math.min(index, 8) * 40}ms"
>
	<div class="relative overflow-hidden rounded-2xl">
		<EventCover
			pictureUrl={event.pictureUrl}
			seed={event.id}
			class="aspect-[5/4] w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
		/>
		<div class="absolute top-3 right-3 flex gap-1.5">
			{#if past}
				<Badge size="xs" class="border-transparent bg-lk-black-900/75 text-lk-white">Ended</Badge>
			{/if}
			{#if event.role}
				<Badge size="xs" variant={event.role === 'hosting' ? 'strong' : 'accent'}>
					{event.role === 'hosting' ? 'Hosting' : 'Invited'}
				</Badge>
			{/if}
		</div>
		<span
			class="absolute right-3 bottom-3 grid size-9 translate-y-2 scale-90 place-items-center rounded-full bg-lk-white text-lk-black-900 opacity-0 shadow-card-hover transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:scale-100 group-focus-visible:opacity-100"
			aria-hidden="true"
		>
			<HugeiconsIcon icon={ArrowUpRight01Icon} size={17} color="currentColor" strokeWidth={2} />
		</span>
	</div>

	<div class="flex flex-1 flex-col px-3 pt-4 pb-2">
		<p class="text-[13px] font-medium {past ? 'text-lk-black-300' : 'text-lk-red-600'}">
			{dateLine}
		</p>
		<h3 class="mt-1 line-clamp-2 text-lg leading-snug font-semibold text-lk-black-900">
			{event.eventName}
		</h3>

		<div class="min-h-2 flex-1"></div>
		<div class="mt-1.5 flex items-end justify-between gap-3">
			<div class="min-w-0">
				<p class="flex items-center gap-1.5 text-sm text-lk-black-400">
					<HugeiconsIcon icon={Location01Icon} size={14} color="currentColor" strokeWidth={2} />
					<span class="truncate">{event.locationName}</span>
				</p>
				<p class="mt-0.5 font-mono text-xs text-lk-black-500 tabular-nums">
					{going}<span class="text-lk-black-300">/{event.guests.length}</span> going
				</p>
			</div>
			<div class="shrink-0">
				{#if showHost && event.creator}
					<span class="flex items-center gap-1.5 text-xs text-lk-black-500">
						<UserAvatar
							firstName={event.creator.firstname}
							lastName={event.creator.lastname}
							photoUrl={event.creator.profilePictureUrl}
							size="sm"
							tone="grey"
						/>
						<span class="max-w-24 truncate">By {event.creator.firstname}</span>
					</span>
				{:else if people.length}
					<AvatarStack {people} />
				{:else}
					<CategoryBadge category={event.category} size="xs" />
				{/if}
			</div>
		</div>
	</div>
</a>
