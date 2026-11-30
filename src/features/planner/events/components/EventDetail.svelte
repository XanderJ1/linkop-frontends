<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowLeft02Icon, ArrowUpRight01Icon } from '@hugeicons/core-free-icons';
	import Countdown from './Countdown.svelte';
	import EventCover from './EventCover.svelte';
	import EventDetailHeader from './manage/EventDetailHeader.svelte';
	import EventDetailSkeleton from './manage/EventDetailSkeleton.svelte';
	import GuestList from './manage/GuestList.svelte';
	import RegistrationCard from './manage/RegistrationCard.svelte';
	import EventReminders from '../../reminders/components/EventReminders.svelte';
	import { createEventDetail } from '../services/eventDetail.svelte';
	import { isUpcoming, relativeWhen } from '../services/types';
	import { Button, EmptyState, UserAvatar } from '#lib';

	interface Props {
		eventId: string;
	}

	let { eventId }: Props = $props();

	const detail = createEventDetail();

	$effect(() => {
		detail.load(eventId);
	});

	const event = $derived(detail.event);
	const upcoming = $derived(event ? isUpcoming(event) : false);

	// Old `?edit` links: editing lives on the manage page now
	$effect(() => {
		if (detail.isHost && page.url.searchParams.has('edit')) {
			goto(`/planner/events/${eventId}/manage?edit`, { replaceState: true });
		}
	});
</script>

<svelte:head><title>{event?.eventName ?? 'Event'} · LinkOp</title></svelte:head>

{#if detail.loading}
	<EventDetailSkeleton />
{:else if !event}
	<EmptyState
		title="We can't find this event"
		description={detail.error ?? "It may have been removed, or you're not on the guest list."}
	>
		{#snippet actions()}
			<Button variant="secondary" href="/planner/events">
				<HugeiconsIcon icon={ArrowLeft02Icon} size={15} color="currentColor" strokeWidth={2} />
				Back to events
			</Button>
		{/snippet}
	</EmptyState>
{:else}
	<div class="grid gap-x-8 gap-y-6 md:grid-cols-[300px_minmax(0,1fr)] md:grid-rows-[auto_1fr]">
		<EventCover
			pictureUrl={event.pictureUrl}
			seed={event.id}
			class="aspect-square w-full animate-rise rounded-2xl"
		/>

		<div
			class="min-w-0 animate-rise space-y-6 [animation-delay:70ms] md:col-start-2 md:row-span-2 md:row-start-1"
		>
			<EventDetailHeader {event} />

			{#if detail.isHost}
				<section class="lk-card overflow-hidden">
					<p
						class="border-b border-lk-black-900/6 bg-lk-black-900/3 px-4 py-2 text-sm font-medium text-lk-black-500"
					>
						You're hosting this event
					</p>
					<div class="space-y-4 p-4">
						{#if upcoming}
							<Countdown to={event.eventStartDate} />
						{:else}
							<p class="text-sm text-lk-black-400">Wrapped {relativeWhen(event.eventStartDate)}</p>
						{/if}
						<a
							href="/planner/events/{event.id}/manage"
							class="group flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-lk-black-600 text-sm font-medium text-lk-white transition-colors hover:bg-lk-black-700"
						>
							Manage event
							<span
								class="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
							>
								<HugeiconsIcon
									icon={ArrowUpRight01Icon}
									size={14}
									color="currentColor"
									strokeWidth={2.2}
								/>
							</span>
						</a>
					</div>
				</section>
			{:else}
				<RegistrationCard {event} onchange={() => detail.load(eventId, { silent: true })} />
			{/if}

			<section>
				<h2
					class="flex items-center justify-between gap-2 border-b border-lk-black-100 pb-2 text-sm font-normal text-lk-black-500"
				>
					About event
				</h2>
				<p class="mt-3 text-base leading-relaxed whitespace-pre-line text-lk-black-600">
					{event.eventDescription}
				</p>
			</section>

			<EventReminders
				eventId={event.id}
				eventStartDate={event.eventStartDate}
				isHost={false}
				{upcoming}
			/>
		</div>

		<aside class="min-w-0 animate-rise space-y-6 [animation-delay:140ms]">
			{#if event.creator}
				<section>
					<h2
						class="flex items-center justify-between gap-2 border-b border-lk-black-100 pb-2 text-sm font-normal text-lk-black-500"
					>
						Hosted by
					</h2>
					<div class="mt-3 flex items-center gap-2.5">
						<UserAvatar
							firstName={event.creator.firstname}
							lastName={event.creator.lastname}
							photoUrl={event.creator.profilePictureUrl}
							size="xs"
							tone="grey"
						/>
						<p class="min-w-0 truncate text-sm font-medium text-lk-black-900">
							{event.creator.firstname}
						</p>
					</div>
				</section>
			{/if}

			<GuestList guests={event.guests} isHost={false} />
		</aside>
	</div>
{/if}
