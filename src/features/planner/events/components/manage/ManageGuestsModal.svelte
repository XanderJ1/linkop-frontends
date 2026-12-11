<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { FindUserByEmailStore, InviteGuestStore } from '$houdini';
	import {
		inviteGuestInput,
		normalizeGuestEmail,
		normalizeGuestPhone
	} from '../../services/eventRequests';
	import { session } from '#stores/session.store.svelte.js';
	import UserPicker from './UserPicker.svelte';
	import { Modal, Button, runMutation } from '#lib';

	interface Props {
		open: boolean;
		eventId: string;
		hostId: string;
		currentGuestIds: string[];
		currentGuestEmails: string[];
		onclose: () => void;
		onsaved: () => void;
	}

	let { open, eventId, hostId, currentGuestIds, currentGuestEmails, onclose, onsaved }: Props =
		$props();

	const updateStore = new InviteGuestStore();
	const emailStore = new FindUserByEmailStore();
	let selected = $state<string[]>([]);
	let addedByEmail = $state<{ id: string; email: string; phoneNumber: string | null }[]>([]);
	let saving = $state(false);
	let email = $state('');
	let phoneNumber = $state('');
	let phoneError = $state<string | null>(null);
	let phoneField = $state<HTMLInputElement>();
	let looking = $state(false);
	let note = $state<string | null>(null);
	let noteIsError = $state(true);
	let dialogSession = 0;
	const emailInputId = $props.id();
	const invitedEmails = $derived(currentGuestEmails.map((value) => value.trim().toLowerCase()));

	$effect(() => {
		dialogSession++;
		if (open) {
			selected = [];
			addedByEmail = [];
			email = '';
			phoneNumber = '';
			phoneError = null;
			note = null;
		}
	});

	// This dialog adds guests; existing guests are removed from the guest list.
	// Lock existing guests so only new picks are sent to inviteGuest.
	const newGuestIds = $derived(selected.filter((id) => !currentGuestIds.includes(id)));
	const selectedEmails = $derived(addedByEmail.filter((guest) => selected.includes(guest.id)));

	async function addEmail(): Promise<boolean> {
		if (looking || saving) return false;
		noteIsError = true;
		const attempt = dialogSession;
		const typed = email.trim();
		const normalized = normalizeGuestEmail(typed);
		if (!normalized) {
			note = 'Enter a full email address, like jamie@example.com';
			return false;
		}
		let phone: string | null;
		try {
			phone = normalizeGuestPhone(phoneNumber);
		} catch (cause) {
			phoneError = cause instanceof Error ? cause.message : 'Check the phone number.';
			phoneField?.focus();
			return false;
		}
		if (invitedEmails.includes(normalized)) {
			note = 'This email is already invited.';
			return false;
		}
		looking = true;
		note = null;
		phoneError = null;
		try {
			const result = await emailStore.fetch({
				variables: { emails: [...new Set([typed, normalized])] },
				policy: 'NetworkOnly'
			});
			if (!open || attempt !== dialogSession) return false;
			if (result.errors?.length || !result.data?.fetchUsers) throw new Error('Email lookup failed');
			const user = result.data.fetchUsers.nodes?.[0];
			if (user?.id === hostId || normalized === session.user?.email.toLowerCase()) {
				note = 'The host is already part of this event.';
				return false;
			}
			const id = user?.id ?? `email:${normalized}`;
			if (currentGuestIds.includes(id)) {
				note = 'This guest is already invited.';
				return false;
			}
			if (!selected.includes(id)) selected = [...selected, id];
			addedByEmail = [
				...addedByEmail.filter((guest) => guest.id !== id),
				{ id, email: normalized, phoneNumber: user ? null : phone }
			];
			email = '';
			phoneNumber = '';
			if (user && phone) {
				note = 'LinkOp members use the phone number in their profile.';
				noteIsError = false;
			}
			return true;
		} catch {
			if (open && attempt === dialogSession) note = "Couldn't look that email up. Try again.";
			return false;
		} finally {
			looking = false;
		}
	}

	async function save() {
		if (saving || looking) return;
		const attempt = dialogSession;
		const invitationEventId = eventId;
		if ((email.trim() || phoneNumber.trim()) && !(await addEmail())) return;
		if (!open || attempt !== dialogSession || invitationEventId !== eventId) return;
		if (newGuestIds.length === 0) {
			onclose();
			return;
		}
		saving = true;
		const outcome = await runMutation(
			() =>
				updateStore.mutate({
					input: inviteGuestInput(invitationEventId, newGuestIds, selectedEmails)
				}),
			(d) => d.inviteGuest,
			"Couldn't update the guest list"
		);
		saving = false;
		if (!outcome.ok) {
			toast.error(outcome.message);
			return;
		}
		toast.success('Guest list updated — invites are out');
		onsaved();
		onclose();
	}
</script>

<Modal
	{open}
	onclose={() => {
		if (!saving) onclose();
	}}
	title="Who's coming?"
	description="Pick people or add an email to invite."
>
	{#if open}
		<fieldset disabled={saving || looking} class="space-y-4">
			<div class="space-y-2">
				<label for={emailInputId} class="block text-sm font-medium text-lk-black-900"
					>Invite by email</label
				>
				<div class="flex gap-2">
					<input
						id={emailInputId}
						type="email"
						autocomplete="email"
						bind:value={email}
						disabled={saving || looking}
						oninput={() => (note = null)}
						onkeydown={(event) => {
							if (event.key === 'Enter') {
								event.preventDefault();
								addEmail();
							}
						}}
						aria-invalid={!!note && noteIsError}
						aria-describedby={note ? `${emailInputId}-note` : undefined}
						placeholder="jamie@example.com"
						class="min-h-11 min-w-0 flex-1 rounded-full border border-lk-black-200 bg-lk-white px-3.5 text-base text-lk-black-900 focus:border-lk-black-500 focus:ring-lk-black-500"
					/>
				</div>
				<label for="{emailInputId}-phone" class="block text-sm font-medium text-lk-black-900"
					>Phone number <span class="font-normal text-lk-black-500">(optional)</span></label
				>
				<p id="{emailInputId}-phone-help" class="text-xs text-lk-black-500">
					For guests without a LinkOp account. Include a country code for SMS, like +233 20 123
					4567.
				</p>
				<input
					id="{emailInputId}-phone"
					type="tel"
					autocomplete="tel"
					bind:this={phoneField}
					bind:value={phoneNumber}
					disabled={saving || looking}
					aria-invalid={!!phoneError}
					aria-describedby={`${emailInputId}-phone-help${phoneError ? ` ${emailInputId}-phone-error` : ''}`}
					oninput={() => (phoneError = null)}
					onkeydown={(event) => {
						if (event.key === 'Enter') {
							event.preventDefault();
							addEmail();
						}
					}}
					class="lk-input min-h-11"
				/>
				{#if phoneError}<p
						id="{emailInputId}-phone-error"
						role="alert"
						class="text-xs text-lk-red-600"
					>
						{phoneError}
					</p>{/if}
				<Button
					variant="secondary"
					fullWidth
					size="lg"
					loading={looking}
					disabled={saving}
					onclick={addEmail}>Add guest</Button
				>
				{#if note}
					<p
						id="{emailInputId}-note"
						role="status"
						class="text-xs {noteIsError ? 'text-lk-red-600' : 'text-lk-black-500'}"
					>
						{note}
					</p>
				{/if}
			</div>
			{#if selectedEmails.length}
				<ul class="space-y-1">
					{#each selectedEmails as guest (guest.id)}
						<li class="flex items-center justify-between gap-2 text-sm">
							<span class="min-w-0 break-all"
								>{guest.email}{#if guest.phoneNumber}<span class="block text-xs text-lk-black-500"
										>{guest.phoneNumber}</span
									>{/if}</span
							>
							<button
								type="button"
								disabled={saving}
								onclick={() => (selected = selected.filter((value) => value !== guest.id))}
								aria-label="Remove {guest.email}"
								class="min-h-10 cursor-pointer px-2 text-lk-black-500 hover:text-lk-black-900"
								>Remove</button
							>
						</li>
					{/each}
				</ul>
			{/if}
			<UserPicker
				bind:selected
				exclude={[hostId]}
				locked={currentGuestIds}
				lockedEmails={invitedEmails}
			/>
		</fieldset>
	{/if}

	{#snippet footer()}
		<div class="flex w-full flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
			<Button variant="secondary" size="lg" disabled={saving} onclick={onclose}>Cancel</Button>
			<Button
				variant="primary"
				size="lg"
				loading={saving}
				disabled={looking || (newGuestIds.length === 0 && !email.trim() && !phoneNumber.trim())}
				onclick={save}
			>
				{email.trim() || phoneNumber.trim()
					? 'Invite guests'
					: newGuestIds.length > 0
						? `Invite ${newGuestIds.length}`
						: 'Invite'}
			</Button>
		</div>
	{/snippet}
</Modal>
