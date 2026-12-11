<script lang="ts">
	import { Button } from '#lib';
	import { acceptGuestInvitation } from '../../services/acceptGuestInvitation';
	import {
		guestAcceptanceInput,
		MAX_GUEST_NAME_LENGTH,
		type GuestInvitationLink
	} from '../../services/guestInvitation';

	interface Props {
		invitation: Exclude<GuestInvitationLink, { kind: 'account' }>;
	}
	let { invitation }: Props = $props();
	let accepting = $state(false);
	let accepted = $state(false);
	let error = $state<string | null>(null);
	let calendarUrl = $state<string | null>(null);
	let name = $state('');
	let nameError = $state<string | null>(null);
	let nameField = $state<HTMLInputElement>();
	const formId = $props.id();

	async function accept(event: SubmitEvent) {
		event.preventDefault();
		if (invitation.kind !== 'guest' || accepting || accepted) return;
		let input;
		try {
			input = guestAcceptanceInput(name, invitation.token);
		} catch (cause) {
			nameError = cause instanceof Error ? cause.message : 'Enter your name.';
			nameField?.focus();
			return;
		}
		nameError = null;
		accepting = true;
		error = null;
		const outcome = await acceptGuestInvitation(input);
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
		<form onsubmit={accept} novalidate class="space-y-5">
			<div class="space-y-2">
				<label for="{formId}-name" class="block text-sm font-medium text-lk-black-900"
					>Your name</label
				>
				<p id="{formId}-name-help" class="text-sm text-lk-black-500">
					The host will see this name on their guest list.
				</p>
				<input
					id="{formId}-name"
					name="name"
					autocomplete="name"
					bind:this={nameField}
					bind:value={name}
					disabled={accepting}
					required
					maxlength={MAX_GUEST_NAME_LENGTH}
					aria-invalid={!!nameError}
					aria-describedby={`${formId}-name-help${nameError ? ` ${formId}-name-error` : ''}`}
					oninput={() => {
						nameError = null;
						error = null;
					}}
					class="lk-input min-h-11"
				/>
				{#if nameError}<p id="{formId}-name-error" role="alert" class="text-sm text-lk-red-600">
						{nameError}
					</p>{/if}
			</div>
			{#if error}<p role="alert" class="text-sm text-lk-red-600">{error}</p>{/if}
			<Button type="submit" fullWidth loading={accepting}
				>{error ? 'Try again' : 'Accept invite'}</Button
			>
		</form>
	{/if}
</section>
