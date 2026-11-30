<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Location01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons';
	import EventCover from '../../events/components/EventCover.svelte';
	import CategoryBadge from '../../events/components/CategoryBadge.svelte';
	import Countdown from '../../events/components/Countdown.svelte';
	import { goingCount, guestPeople, type EventSummary } from '../../events/services/types';
	import { AvatarStack, Badge, Button, formatTime } from '#lib';

	interface Props {
		event: EventSummary & { role: 'hosting' | 'invited' };
	}

	let { event }: Props = $props();

	const date = $derived(new Date(event.eventStartDate));
	const going = $derived(goingCount(event));
	const pending = $derived(event.guests.filter((g) => g.status === 'PENDING').length);
	const people = $derived(guestPeople(event));
	const progress = $derived(
		event.guests.length ? Math.round((going / event.guests.length) * 100) : 0
	);
</script>

<section class="grid gap-3 md:grid-cols-[8rem_minmax(0,1fr)] md:gap-6">
	<!-- The date sits on the page itself, outside the card -->
	<div class="md:py-2">
		<p class="font-mono text-xs tracking-wider text-lk-red-600 uppercase">
			{date.toLocaleDateString('en-US', { month: 'short' })}
		</p>
		<p class="font-mono text-4xl leading-none font-medium tracking-tight text-lk-black-900">
			{String(date.getDate()).padStart(2, '0')}
		</p>
		<p class="mt-1.5 text-sm text-lk-black-400">
			{date.toLocaleDateString('en-US', { weekday: 'long' })}
		</p>
		<p class="mt-4 font-mono text-sm text-lk-black-900">{formatTime(event.eventStartDate)}</p>
	</div>

	<div
		class="grid overflow-hidden rounded-4xl bg-lk-white shadow-[0_2px_12px_-4px_rgba(15,15,15,0.08)] md:grid-cols-[minmax(0,1fr)_13rem] dark:ring-1 dark:ring-lk-black-900/15"
	>
		<div class="flex min-w-0 flex-col p-5">
			<div class="flex items-start justify-between gap-3">
				<div class="min-w-0">
					<h2 class="line-clamp-2 text-2xl leading-tight font-semibold text-lk-black-900">
						{event.eventName}
					</h2>
					<p class="mt-1.5 flex items-center gap-1.5 text-sm text-lk-black-500">
						<HugeiconsIcon icon={Location01Icon} size={14} color="currentColor" strokeWidth={2} />
						<span class="truncate">{event.locationName}</span>
					</p>
				</div>
				<div class="flex shrink-0 items-center gap-1.5">
					<CategoryBadge category={event.category} size="xs" />
					<Badge size="xs" variant={event.role === 'hosting' ? 'strong' : 'default'}>
						{event.role === 'hosting' ? 'Hosting' : 'Invited'}
					</Badge>
				</div>
			</div>

			<div class="mt-4 border-t border-dashed border-lk-black-100 pt-4">
				<div class="flex items-center justify-between gap-3">
					{#if people.length}
						<AvatarStack {people} max={5} />
					{:else}
						<span class="text-sm text-lk-black-300">No guests yet</span>
					{/if}
					<span class="font-mono text-xs text-lk-black-500 tabular-nums">
						{going}/{event.guests.length} going{#if pending}
							· {pending} awaiting{/if}
					</span>
				</div>
				{#if event.guests.length}
					<div
						class="mt-2.5 h-1 overflow-hidden rounded-full bg-lk-black-100"
						role="progressbar"
						aria-label="Guests going"
						aria-valuenow={progress}
						aria-valuemin={0}
						aria-valuemax={100}
					>
						<div class="h-full bg-lk-red-600" style="width: {progress}%"></div>
					</div>
				{/if}
			</div>

			<div class="mt-4 flex flex-wrap items-center justify-between gap-3">
				<Button variant="secondary" size="sm" href="/planner/events/{event.id}">
					View event
					<HugeiconsIcon icon={ArrowRight01Icon} size={14} color="currentColor" strokeWidth={2} />
				</Button>
				<Countdown to={event.eventStartDate} />
			</div>
		</div>

		<div class="hidden p-3 md:block">
			<EventCover pictureUrl={event.pictureUrl} seed={event.id} class="h-full w-full rounded-xl" />
		</div>
	</div>
</section>
