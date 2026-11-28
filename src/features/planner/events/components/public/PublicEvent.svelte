<script lang="ts">
	import EventCover from '../EventCover.svelte';
	import EventDetailHeader from '../manage/EventDetailHeader.svelte';
	import EventDetailSkeleton from '../manage/EventDetailSkeleton.svelte';
	import GuestList from '../manage/GuestList.svelte';
	import RsvpCard from './RsvpCard.svelte';
	import { createPublicEvent } from '../../services/publicEvent.svelte';
	import { EmptyState, UserAvatar } from '#lib';

	interface Props {
		eventId: string;
		mode: 'register' | 'accept';
	}

	let { eventId, mode }: Props = $props();

	const detail = createPublicEvent();

	$effect(() => {
		detail.load(eventId);
	});

	const event = $derived(detail.event);
</script>

<svelte:head><title>{event?.eventName ?? 'Event'} · LinkOp</title></svelte:head>

{#if detail.loading}
	<EventDetailSkeleton />
{:else if !event}
	<EmptyState
		title="We can't find this event"
		description={detail.error ?? 'The link may be wrong, or the event was removed.'}
	/>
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

			<RsvpCard {event} {mode} onchange={() => detail.load(eventId, { silent: true })} />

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
