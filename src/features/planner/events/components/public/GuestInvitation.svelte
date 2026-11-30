<script lang="ts">
	import { Button } from '#lib';
	import { acceptGuestInvitation } from '../../services/acceptGuestInvitation';
	import type { GuestInvitationLink } from '../../services/guestInvitation';

	interface Props {
		invitation: Exclude<GuestInvitationLink, { kind: 'account' }>;
	}
	let { invitation }: Props = $props();
	let accepting = $state(false);
	let accepted = $state(false);
	let error = $state<string | null>(null);
	let calendarUrl = $state<string | null>(null);

	async function accept() {
		if (invitation.kind !== 'guest' || accepting || accepted) return;
		accepting = true;
		error = null;
		const outcome = await acceptGuestInvitation(invitation.input);
		accepting = false;
		if (!outcome.ok) {
			error = outcome.message;
			return;
		}
		accepted = true;
		calendarUrl = outcome.calendarUrl;
	}
</script>

<section class="lk-card mx-auto max-w-md space-y-5 p-6 sm:p-8" aria-busy={accepting}>
	<h1 class="text-2xl font-semibold tracking-tight text-lk-black-900">
		{invitation.kind === 'invalid'
			? 'Check your invitation link'
			: accepted
				? "You're going!"
				: "You're invited"}
	</h1>
	{#if invitation.kind === 'invalid'}
		<p role="alert" class="text-sm text-lk-black-600">{invitation.message}</p>
	{:else if accepted}
		<p role="status" class="text-sm text-lk-black-600">
			You're on the guest list. Your attendance is confirmed.
		</p>
		{#if calendarUrl}
			<Button href={calendarUrl} fullWidth>Add to Google Calendar</Button>
		{/if}
	{:else}
		<p class="text-sm text-lk-black-600">
			Confirm your attendance using the invitation sent to your email. You don't need an account.
		</p>
		{#if error}
			<p role="alert" class="text-sm text-lk-red-600">{error}</p>
		{/if}
		<Button fullWidth loading={accepting} onclick={accept}
			>{error ? 'Try again' : 'Accept invite'}</Button
		>
	{/if}
</section>
