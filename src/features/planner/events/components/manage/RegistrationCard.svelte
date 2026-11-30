<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { AcceptEventStore } from '$houdini';
	import Countdown from '../Countdown.svelte';
	import RegisterModal from './RegisterModal.svelte';
	import { googleCalendarUrl } from '../../services/calendar';
	import { isUpcoming, relativeWhen, type EventSummary } from '../../services/types';
	import { session } from '#stores/session.store.svelte.js';
	import { Button, UserAvatar, runMutation } from '#lib';

	interface Props {
		event: EventSummary;
		/** Reloads the event after the viewer registers */
		onchange: () => void;
	}

	let { event, onchange }: Props = $props();

	const me = $derived(session.user);
	const myInvite = $derived(me ? event.guests.find((g) => g.userid === me.id) : undefined);
	const upcoming = $derived(isUpcoming(event));
	const going = $derived(myInvite?.status === 'ACCEPTED');
	const declined = $derived(myInvite?.status === 'DECLINED' || myInvite?.status === 'CANCELLED');

	let registerOpen = $state(false);
	let accepting = $state(false);
	const acceptStore = new AcceptEventStore();

	// Invited guests confirm in one click; people finding a public event register through the modal
	async function rsvp() {
		if (!myInvite) {
			registerOpen = true;
			return;
		}
		accepting = true;
		const outcome = await runMutation(
			() => acceptStore.mutate({ input: { eventId: event.id } }),
			(d) => d.acceptEvent,
			"Couldn't save your RSVP"
		);
		accepting = false;
		if (!outcome.ok) {
			toast.error(outcome.message);
			return;
		}
		toast.success(`You're going to ${event.eventName}`);
		onchange();
	}
</script>

<section class="lk-card overflow-hidden">
	<p
		class="border-b border-lk-black-900/6 bg-lk-black-900/3 px-4 py-2 text-sm font-medium text-lk-black-500"
	>
		{going ? "You're going" : 'Registration'}
	</p>

	<div class="space-y-4 p-4">
		{#if !upcoming}
			<p class="text-sm text-lk-black-500">
				This event wrapped {relativeWhen(event.eventStartDate)}.
			</p>
		{:else if going}
			<Countdown to={event.eventStartDate} />
			<a
				href={googleCalendarUrl(event)}
				target="_blank"
				rel="noopener noreferrer"
				class="inline-flex h-11 w-full items-center justify-center rounded-full bg-lk-black-900/6 text-sm font-medium text-lk-black-900 transition-colors hover:bg-lk-black-900/10"
			>
				Add to Google Calendar
			</a>
		{:else}
			<p class="text-sm text-lk-black-700">
				{#if declined}
					You said you can't make it. Changed your mind? You can still join.
				{:else if myInvite}
					Welcome{me ? `, ${me.firstname}` : ''}! You're invited. Let the host know you're coming.
				{:else}
					Welcome{me ? `, ${me.firstname}` : ''}! To join the event, please register below.
				{/if}
			</p>
			{#if me}
				<div class="flex min-w-0 items-center gap-2 text-sm">
					<UserAvatar
						firstName={me.firstname}
						lastName={me.lastname}
						photoUrl={me.profilePictureUrl}
						size="xs"
					/>
					<span class="shrink-0 font-medium text-lk-black-900">{me.firstname} {me.lastname}</span>
					<span class="truncate text-lk-black-400">{me.email}</span>
				</div>
			{/if}
			<Button size="lg" fullWidth loading={accepting} onclick={rsvp}>
				{myInvite ? 'One-click RSVP' : 'Register'}
			</Button>
		{/if}
	</div>
</section>

<RegisterModal
	open={registerOpen}
	{event}
	onclose={() => (registerOpen = false)}
	onregistered={onchange}
/>
