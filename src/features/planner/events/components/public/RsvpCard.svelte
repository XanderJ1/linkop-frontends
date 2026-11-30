<script lang="ts">
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from 'svelte-sonner';
	import { AcceptEventStore } from '$houdini';
	import Countdown from '../Countdown.svelte';
	import { googleCalendarUrl } from '../../services/calendar';
	import { isUpcoming, relativeWhen, type EventSummary } from '../../services/types';
	import { auth, login } from '#stores/auth.store.svelte.js';
	import { session } from '#stores/session.store.svelte.js';
	import { Button, UserAvatar, runMutation } from '#lib';

	interface Props {
		event: EventSummary;
		/** `register`: someone found the event; `accept`: they were invited */
		mode: 'register' | 'accept';
		/** Reloads the event after the viewer confirms */
		onchange: () => void;
	}

	let { event, mode, onchange }: Props = $props();

	// Set on the way back from sign-in, so the RSVP finishes without a second click
	const CONTINUE_PARAM = 'rsvp';

	const me = $derived(session.user);
	const myGuest = $derived(me ? event.guests.find((g) => g.userid === me.id) : undefined);
	const upcoming = $derived(isUpcoming(event));
	const going = $derived(myGuest?.status === 'ACCEPTED');
	const host = $derived(event.creator?.firstname);

	let saving = $state(false);
	const acceptStore = new AcceptEventStore();

	async function rsvp() {
		// Viewing needs no account, but confirming does: sign in, then come straight back
		if (!auth.isAuthenticated) {
			login(`${page.url.pathname}?${CONTINUE_PARAM}=1`);
			return;
		}
		saving = true;
		const outcome = await runMutation(
			() => acceptStore.mutate({ input: { eventId: event.id } }),
			(d) => d.acceptEvent,
			mode === 'accept' ? "Couldn't accept the invite" : "Couldn't register you for this event"
		);
		saving = false;
		if (!outcome.ok) {
			toast.error(outcome.message);
			return;
		}
		toast.success(`You're going to ${event.eventName}`);
		onchange();
	}

	let continued = false;
	$effect(() => {
		if (continued || !me || !page.url.searchParams.has(CONTINUE_PARAM)) return;
		continued = true;
		const url = new URL(page.url.href);
		url.searchParams.delete(CONTINUE_PARAM);
		replaceState(url, {});
		if (upcoming && !going) rsvp();
	});
</script>

<section class="lk-card overflow-hidden">
	<p
		class="border-b border-lk-black-900/6 bg-lk-black-900/3 px-4 py-2 text-sm font-medium text-lk-black-500"
	>
		{#if going}
			You're going
		{:else if mode === 'accept'}
			You're invited
		{:else}
			Registration
		{/if}
	</p>

	<div class="space-y-4 p-4">
		{#if !upcoming}
			<p class="text-sm text-lk-black-500">
				This event wrapped {relativeWhen(event.eventStartDate)}.
			</p>
		{:else if going}
			<Countdown to={event.eventStartDate} />
			<div class="grid gap-2 sm:grid-cols-2">
				<a
					href={googleCalendarUrl(event)}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex h-11 items-center justify-center rounded-full bg-lk-black-900/6 text-sm font-medium text-lk-black-900 transition-colors hover:bg-lk-black-900/10"
				>
					Add to Google Calendar
				</a>
				<a
					href="/planner/events/{event.id}"
					class="inline-flex h-11 items-center justify-center rounded-full bg-lk-black-600 text-sm font-medium text-lk-white transition-colors hover:bg-lk-black-700"
				>
					Open in LinkOp
				</a>
			</div>
		{:else}
			<p class="text-sm text-lk-black-700">
				{#if mode === 'accept'}
					{host ? `${host} invited you` : "You've been invited"}{me ? `, ${me.firstname}` : ''}. Let
					them know you're coming.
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
						tone="grey"
					/>
					<span class="shrink-0 font-medium text-lk-black-900">{me.firstname} {me.lastname}</span>
					<span class="truncate text-lk-black-400">{me.email}</span>
				</div>
			{/if}
			<Button size="lg" fullWidth loading={saving} onclick={rsvp}>
				{mode === 'accept' ? 'Accept invite' : 'Register'}
			</Button>
			{#if !auth.isAuthenticated}
				<p class="text-center text-xs text-lk-black-400">
					You'll sign in or create a free LinkOp account to confirm.
				</p>
			{/if}
		{/if}
	</div>
</section>
